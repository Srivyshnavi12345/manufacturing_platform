import { PrismaClient } from '@prisma/client';

interface BomComponent {
  productId: string;
  quantity: number;
  unit: string;
  cost: number;
}

interface BomExplosionResult {
  materials: BomComponent[];
  totalCost: number;
  operations: any[];
  estimatedDuration: number;
}

export class BomExplosionService {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  async explodeBom(productId: string, quantity: number): Promise<BomExplosionResult> {
    // Get the BOM for this product
    const bom = await this.prisma.bom.findFirst({
      where: { 
        productId,
        isActive: true 
      },
      include: {
        components: {
          include: {
            component: {
              select: {
                id: true,
                name: true,
                sku: true,
                unit: true,
                cost: true
              }
            }
          }
        },
        operations: {
          include: {
            workCenter: {
              select: {
                name: true,
                hourlyRate: true,
                capacityPerHour: true
              }
            }
          },
          orderBy: {
            sequence: 'asc'
          }
        }
      }
    });

    if (!bom) {
      throw new Error(`No active BOM found for product ${productId}`);
    }

    // Explode materials recursively
    const materials = await this.explodeMaterials(bom.components, quantity);
    
    // Calculate total material cost
    const totalCost = materials.reduce((sum, material) => sum + (material.quantity * material.cost), 0);

    // Calculate estimated duration from operations
    const estimatedDuration = bom.operations.reduce((sum, op) => sum + op.duration, 0);

    return {
      materials,
      totalCost,
      operations: bom.operations,
      estimatedDuration
    };
  }

  private async explodeMaterials(components: any[], parentQuantity: number): Promise<BomComponent[]> {
    const materials: BomComponent[] = [];

    for (const component of components) {
      const requiredQuantity = component.quantity * parentQuantity;

      // Check if this component has its own BOM (sub-assembly)
      const subBom = await this.prisma.bom.findFirst({
        where: {
          productId: component.componentId,
          isActive: true
        },
        include: {
          components: {
            include: {
              component: true
            }
          }
        }
      });

      if (subBom && subBom.components.length > 0) {
        // Recursively explode sub-assembly
        const subMaterials = await this.explodeMaterials(subBom.components, requiredQuantity);
        materials.push(...subMaterials);
      } else {
        // Add raw material
        materials.push({
          productId: component.componentId,
          quantity: requiredQuantity,
          unit: component.component.unit,
          cost: component.component.cost
        });
      }
    }

    return this.consolidateMaterials(materials);
  }

  private consolidateMaterials(materials: BomComponent[]): BomComponent[] {
    const consolidated = new Map<string, BomComponent>();

    for (const material of materials) {
      const key = material.productId;
      
      if (consolidated.has(key)) {
        const existing = consolidated.get(key)!;
        existing.quantity += material.quantity;
      } else {
        consolidated.set(key, { ...material });
      }
    }

    return Array.from(consolidated.values());
  }

  async checkMaterialAvailability(materials: BomComponent[], warehouseId?: string): Promise<{
    material: BomComponent;
    available: number;
    shortage: number;
  }[]> {
    const availability = [];

    for (const material of materials) {
      const where: any = { productId: material.productId };
      if (warehouseId) {
        where.warehouseId = warehouseId;
      }

      const stockLevels = await this.prisma.stockLevel.findMany({ where });
      
      const totalAvailable = stockLevels.reduce((sum, stock) => 
        sum + (stock.quantity - stock.reserved), 0
      );
      
      const shortage = Math.max(0, material.quantity - totalAvailable);

      availability.push({
        material,
        available: totalAvailable,
        shortage
      });
    }

    return availability;
  }
}