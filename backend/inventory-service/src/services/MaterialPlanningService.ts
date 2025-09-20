import { PrismaClient } from '@prisma/client';
import { RedisClientType } from 'redis';

export interface MaterialRequirement {
  productId: string;
  productName: string;
  requiredQuantity: number;
  availableQuantity: number;
  shortfallQuantity: number;
  unitCost: number;
  totalCost: number;
}

export interface MRPCalculation {
  manufacturingOrderId: string;
  totalMaterialCost: number;
  requirements: MaterialRequirement[];
  shortfalls: MaterialRequirement[];
  canProduce: boolean;
}

export class MaterialPlanningService {
  private prisma: PrismaClient;
  private redis: RedisClientType;

  constructor(prisma: PrismaClient, redis: RedisClientType) {
    this.prisma = prisma;
    this.redis = redis;
  }

  async calculateMaterialRequirements(manufacturingOrderId: string): Promise<MRPCalculation> {
    const manufacturingOrder = await this.prisma.manufacturingOrder.findUnique({
      where: { id: manufacturingOrderId },
      include: {
        product: {
          include: {
            bom: {
              include: {
                bomLines: {
                  include: {
                    componentProduct: true
                  }
                }
              }
            }
          }
        }
      }
    });

    if (!manufacturingOrder) {
      throw new Error('Manufacturing order not found');
    }

    const bom = manufacturingOrder.product.bom;
    if (!bom) {
      throw new Error('No BOM found for this product');
    }

    const requirements: MaterialRequirement[] = [];
    const shortfalls: MaterialRequirement[] = [];
    let totalMaterialCost = 0;
    let canProduce = true;

    for (const bomLine of bom.bomLines) {
      const requiredQuantity = bomLine.quantity * manufacturingOrder.quantityToProduce;
      const availableQuantity = bomLine.componentProduct.onHand || 0;
      const shortfallQuantity = Math.max(0, requiredQuantity - availableQuantity);
      const unitCost = bomLine.componentProduct.unitCost || 0;
      const totalCost = requiredQuantity * unitCost;

      const requirement: MaterialRequirement = {
        productId: bomLine.componentProduct.id,
        productName: bomLine.componentProduct.name,
        requiredQuantity,
        availableQuantity,
        shortfallQuantity,
        unitCost,
        totalCost
      };

      requirements.push(requirement);
      totalMaterialCost += totalCost;

      if (shortfallQuantity > 0) {
        shortfalls.push(requirement);
        canProduce = false;
      }
    }

    return {
      manufacturingOrderId,
      totalMaterialCost,
      requirements,
      shortfalls,
      canProduce
    };
  }

  async calculateGrossMaterialRequirements(manufacturingOrders: string[]): Promise<Map<string, number>> {
    const grossRequirements = new Map<string, number>();

    for (const orderId of manufacturingOrders) {
      const mrp = await this.calculateMaterialRequirements(orderId);
      
      for (const requirement of mrp.requirements) {
        const currentQty = grossRequirements.get(requirement.productId) || 0;
        grossRequirements.set(requirement.productId, currentQty + requirement.requiredQuantity);
      }
    }

    return grossRequirements;
  }

  async generatePurchaseRequisitions() {
    // Find all manufacturing orders that need materials
    const ordersWithShortfalls = await this.prisma.manufacturingOrder.findMany({
      where: {
        state: { in: ['confirmed', 'in_progress'] },
        componentStatus: 'shortage'
      },
      include: {
        product: {
          include: {
            bom: {
              include: {
                bomLines: {
                  include: {
                    componentProduct: true
                  }
                }
              }
            }
          }
        }
      }
    });

    const purchaseRequisitions = new Map<string, number>();

    for (const order of ordersWithShortfalls) {
      const mrp = await this.calculateMaterialRequirements(order.id);
      
      for (const shortfall of mrp.shortfalls) {
        const currentQty = purchaseRequisitions.get(shortfall.productId) || 0;
        purchaseRequisitions.set(shortfall.productId, currentQty + shortfall.shortfallQuantity);
      }
    }

    return Array.from(purchaseRequisitions.entries()).map(([productId, quantity]) => ({
      productId,
      quantity,
      priority: 'high',
      reason: 'manufacturing_shortage'
    }));
  }

  async updateComponentAvailability(manufacturingOrderId: string) {
    const mrp = await this.calculateMaterialRequirements(manufacturingOrderId);
    
    await this.prisma.manufacturingOrder.update({
      where: { id: manufacturingOrderId },
      data: {
        componentStatus: mrp.canProduce ? 'available' : 'shortage',
        componentAvailability: mrp.canProduce,
        estimatedCost: mrp.totalMaterialCost
      }
    });

    return mrp;
  }

  async getInventoryTurnoverAnalysis() {
    // Calculate inventory turnover for each product
    const products = await this.prisma.product.findMany({
      where: { isActive: true },
      include: {
        stockMovements: {
          where: {
            createdAt: {
              gte: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000) // Last year
            },
            movementType: 'production_consumption'
          }
        }
      }
    });

    return products.map(product => {
      const totalConsumed = product.stockMovements.reduce((sum, movement) => 
        sum + Math.abs(movement.quantity), 0
      );
      const averageInventory = product.onHand || 0;
      const turnoverRate = averageInventory > 0 ? totalConsumed / averageInventory : 0;

      return {
        productId: product.id,
        productName: product.name,
        currentStock: product.onHand,
        totalConsumed,
        turnoverRate,
        classification: this.classifyInventoryMovement(turnoverRate)
      };
    });
  }

  private classifyInventoryMovement(turnoverRate: number): string {
    if (turnoverRate > 12) return 'fast_moving';
    if (turnoverRate > 4) return 'medium_moving';
    if (turnoverRate > 1) return 'slow_moving';
    return 'dead_stock';
  }
}