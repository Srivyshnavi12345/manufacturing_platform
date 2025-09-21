import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { RedisClientType } from 'redis';
import { Server } from 'socket.io';
import { StockMovement, InventoryAdjustment } from '../../../shared/src/types';
import { logger } from '../../../shared/src/utils/logger';

export class InventoryController {
  private prisma: PrismaClient;
  private redis: RedisClientType;
  private io: Server;

  constructor(prisma: PrismaClient, redis: RedisClientType, io: Server) {
    this.prisma = prisma;
    this.redis = redis;
    this.io = io;
  }

  // Inventory Dashboard - UI Overview screen
  getInventoryDashboard = async (req: Request, res: Response) => {
    try {
      const userId = req.user?.id;
      
      // Get real-time inventory metrics
      const [
        totalProducts,
        lowStockCount,
        outOfStockCount,
        recentMovements,
        pendingReceipts,
        totalValue,
        topMovingProducts,
        stockAlerts
      ] = await Promise.all([
        this.prisma.product.count({ where: { isActive: true } }),
        this.getProductsBelowMinStock(),
        this.getOutOfStockProducts(),
        this.getRecentStockMovements(10),
        this.getPendingReceiptCount(),
        this.calculateTotalInventoryValue(),
        this.getTopMovingProducts(5),
        this.getStockAlerts()
      ]);

      // Current stock levels by category
      const stockByCategory = await this.getStockByCategory();
      
      // Inventory aging analysis
      const agingAnalysis = await this.getInventoryAging();

      // Warehouse utilization
      const warehouseUtilization = await this.getWarehouseUtilization();

      const dashboardData = {
        overview: {
          totalProducts,
          lowStockCount,
          outOfStockCount,
          totalValue: Math.round(totalValue * 100) / 100,
          pendingReceipts,
          stockAccuracy: await this.calculateStockAccuracy()
        },
        recentActivity: {
          movements: recentMovements,
          alerts: stockAlerts.slice(0, 5)
        },
        analytics: {
          stockByCategory,
          topMovingProducts,
          agingAnalysis,
          warehouseUtilization
        },
        alerts: {
          lowStock: lowStockCount,
          outOfStock: outOfStockCount,
          expired: await this.getExpiredProductsCount(),
          nearExpiry: await this.getNearExpiryProductsCount()
        }
      };

      // Cache dashboard data for 5 minutes
      await this.redis.setEx(
        `inventory:dashboard:${userId}`,
        300,
        JSON.stringify(dashboardData)
      );

      res.json({
        success: true,
        data: dashboardData,
        timestamp: new Date()
      });
    } catch (error) {
      logger.error('Get inventory dashboard error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to load inventory dashboard'
      });
    }
  };

  // Stock Levels - UI Stock Management screen
  getStockLevels = async (req: Request, res: Response) => {
    try {
      const { 
        category, 
        warehouse, 
        status, 
        search,
        page = '1',
        limit = '20',
        sortBy = 'name',
        sortOrder = 'asc'
      } = req.query;

      const pageNum = parseInt(page as string);
      const limitNum = parseInt(limit as string);
      const skip = (pageNum - 1) * limitNum;

      // Build filter conditions
      const where: any = { isActive: true };

      if (category) {
        where.categoryId = category;
      }

      if (search) {
        where.OR = [
          { name: { contains: search as string, mode: 'insensitive' } },
          { sku: { contains: search as string, mode: 'insensitive' } },
          { description: { contains: search as string, mode: 'insensitive' } }
        ];
      }

      // Stock status filtering
      let stockWhere: any = {};
      if (warehouse) {
        stockWhere.warehouseId = warehouse;
      }

      if (status) {
        switch (status) {
          case 'in_stock':
            stockWhere.quantity = { gt: 0 };
            break;
          case 'low_stock':
            // Will be filtered in application logic
            break;
          case 'out_of_stock':
            stockWhere.quantity = { lte: 0 };
            break;
        }
      }

      const products = await this.prisma.product.findMany({
        where,
        include: {
          category: {
            select: { name: true, id: true }
          },
          stockLevels: {
            where: stockWhere,
            include: {
              warehouse: {
                select: {
                  id: true,
                  name: true,
                  location: true
                }
              }
            }
          },
          stockMovements: {
            orderBy: { createdAt: 'desc' },
            take: 3,
            include: {
              createdBy: {
                select: { email: true }
              }
            }
          }
        },
        skip,
        take: limitNum,
        orderBy: { [sortBy as string]: sortOrder }
      });

      // Apply low stock filtering if needed
      let filteredProducts = products;
      if (status === 'low_stock') {
        filteredProducts = products.filter(product => 
          this.isProductLowStock(product)
        );
      }

      // Enrich with additional data
      const enrichedProducts = filteredProducts.map(product => {
        const totalStock = product.stockLevels.reduce(
          (sum, stock) => sum + stock.quantity, 
          0
        );

        const availableStock = product.stockLevels.reduce(
          (sum, stock) => sum + (stock.quantity - stock.reserved),
          0
        );

        const averageCost = product.stockLevels.reduce(
          (sum, stock, _, arr) => sum + (stock.averageCost / arr.length),
          0
        );

        return {
          ...product,
          totalStock,
          availableStock,
          reservedStock: totalStock - availableStock,
          averageCost: Math.round(averageCost * 100) / 100,
          totalValue: Math.round(totalStock * averageCost * 100) / 100,
          stockStatus: this.getStockStatus(product),
          lastMovement: product.stockMovements[0] || null,
          turnoverRate: this.calculateTurnoverRate(product.id) // Will be implemented
        };
      });

      const total = await this.prisma.product.count({ where });

      res.json({
        success: true,
        data: {
          products: enrichedProducts,
          pagination: {
            page: pageNum,
            limit: limitNum,
            total,
            pages: Math.ceil(total / limitNum)
          },
          filters: {
            category,
            warehouse,
            status,
            search
          }
        }
      });
    } catch (error) {
      logger.error('Get stock levels error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get stock levels'
      });
    }
  };

  // Stock Movements - UI Transaction History
  getStockMovements = async (req: Request, res: Response) => {
    try {
      const {
        productId,
        warehouseId,
        movementType,
        startDate,
        endDate,
        page = '1',
        limit = '20'
      } = req.query;

      const pageNum = parseInt(page as string);
      const limitNum = parseInt(limit as string);
      const skip = (pageNum - 1) * limitNum;

      const where: any = {};

      if (productId) where.productId = productId;
      if (warehouseId) where.warehouseId = warehouseId;
      if (movementType) where.movementType = movementType;

      if (startDate && endDate) {
        where.createdAt = {
          gte: new Date(startDate as string),
          lte: new Date(endDate as string)
        };
      }

      const movements = await this.prisma.stockMovement.findMany({
        where,
        include: {
          product: {
            select: {
              id: true,
              name: true,
              sku: true,
              unit: true
            }
          },
          warehouse: {
            select: {
              id: true,
              name: true,
              location: true
            }
          },
          createdBy: {
            select: {
              email: true
            }
          },
          manufacturingOrder: {
            select: {
              id: true,
              orderNumber: true
            }
          },
          workOrder: {
            select: {
              id: true,
              operation: {
                select: {
                  name: true
                }
              }
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limitNum
      });

      const total = await this.prisma.stockMovement.count({ where });

      // Add running balance calculation
      const movementsWithBalance = await Promise.all(
        movements.map(async (movement, index) => {
          const runningBalance = await this.calculateRunningBalance(
            movement.productId,
            movement.warehouseId,
            movement.createdAt
          );

          return {
            ...movement,
            runningBalance,
            impactDescription: this.getMovementImpactDescription(movement.movementType),
            relatedDocument: this.getRelatedDocumentInfo(movement)
          };
        })
      );

      res.json({
        success: true,
        data: {
          movements: movementsWithBalance,
          pagination: {
            page: pageNum,
            limit: limitNum,
            total,
            pages: Math.ceil(total / limitNum)
          },
          summary: {
            totalMovements: total,
            totalIn: movements.filter(m => m.quantity > 0).length,
            totalOut: movements.filter(m => m.quantity < 0).length,
            dateRange: { startDate, endDate }
          }
        }
      });
    } catch (error) {
      logger.error('Get stock movements error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get stock movements'
      });
    }
  };

  // Manual Stock Adjustment - UI Stock Adjustment form
  adjustStock = async (req: Request, res: Response) => {
    try {
      const userId = req.user?.id;
      const {
        productId,
        warehouseId,
        adjustmentType,
        quantity,
        reason,
        notes,
        costAdjustment,
        reference
      } = req.body;

      // Validation
      if (!productId || !warehouseId || !adjustmentType || !quantity) {
        return res.status(400).json({
          success: false,
          error: 'Missing required fields'
        });
      }

      if (quantity === 0) {
        return res.status(400).json({
          success: false,
          error: 'Adjustment quantity cannot be zero'
        });
      }

      // Get current stock level
      const stockLevel = await this.prisma.stockLevel.findUnique({
        where: {
          productId_warehouseId: {
            productId,
            warehouseId
          }
        },
        include: {
          product: {
            select: { name: true, sku: true }
          },
          warehouse: {
            select: { name: true }
          }
        }
      });

      if (!stockLevel) {
        return res.status(404).json({
          success: false,
          error: 'Stock level not found'
        });
      }

      // Calculate new quantity based on adjustment type
      let newQuantity: number;
      let movementQuantity: number;

      switch (adjustmentType) {
        case 'set':
          newQuantity = quantity;
          movementQuantity = quantity - stockLevel.quantity;
          break;
        case 'increase':
          newQuantity = stockLevel.quantity + quantity;
          movementQuantity = quantity;
          break;
        case 'decrease':
          newQuantity = stockLevel.quantity - quantity;
          movementQuantity = -quantity;
          break;
        default:
          return res.status(400).json({
            success: false,
            error: 'Invalid adjustment type'
          });
      }

      // Prevent negative stock unless explicitly allowed
      if (newQuantity < 0) {
        return res.status(400).json({
          success: false,
          error: 'Adjustment would result in negative stock'
        });
      }

      // Create adjustment record and update stock level in transaction
      const adjustment = await this.prisma.$transaction(async (tx) => {
        // Create stock movement record
        const movement = await tx.stockMovement.create({
          data: {
            productId,
            warehouseId,
            movementType: 'adjustment',
            quantity: movementQuantity,
            referenceId: reference,
            notes: `${reason}: ${notes || ''}`,
            createdById: userId!,
            unitCost: costAdjustment || stockLevel.averageCost
          }
        });

        // Update stock level
        const updatedStockLevel = await tx.stockLevel.update({
          where: {
            productId_warehouseId: {
              productId,
              warehouseId
            }
          },
          data: {
            quantity: newQuantity,
            averageCost: costAdjustment || stockLevel.averageCost,
            lastUpdated: new Date()
          }
        });

        // Create inventory adjustment record
        const adjustment = await tx.inventoryAdjustment.create({
          data: {
            productId,
            warehouseId,
            adjustmentType,
            previousQuantity: stockLevel.quantity,
            newQuantity,
            adjustmentQuantity: movementQuantity,
            reason,
            notes,
            reference,
            createdById: userId!,
            stockMovementId: movement.id
          }
        });

        return {
          adjustment,
          movement,
          updatedStockLevel
        };
      });

      // Real-time notification
      this.io.to('inventory_managers').emit('stock_adjusted', {
        productName: stockLevel.product.name,
        productSku: stockLevel.product.sku,
        warehouseName: stockLevel.warehouse.name,
        previousQuantity: stockLevel.quantity,
        newQuantity,
        adjustmentQuantity: movementQuantity,
        reason,
        adjustedBy: req.user?.email,
        timestamp: new Date()
      });

      res.json({
        success: true,
        message: 'Stock adjusted successfully',
        data: {
          adjustment: adjustment.adjustment,
          movement: adjustment.movement,
          stockLevel: adjustment.updatedStockLevel,
          impact: {
            previousQuantity: stockLevel.quantity,
            newQuantity,
            change: movementQuantity
          }
        }
      });
    } catch (error) {
      logger.error('Adjust stock error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to adjust stock'
      });
    }
  };

  // Stock Alerts - UI Alerts management
  getStockAlerts = async (req: Request, res: Response) => {
    try {
      const { severity, status, warehouseId } = req.query;

      let alerts = await this.generateStockAlerts();

      // Apply filters
      if (severity) {
        alerts = alerts.filter(alert => alert.severity === severity);
      }

      if (status) {
        alerts = alerts.filter(alert => alert.status === status);
      }

      if (warehouseId) {
        alerts = alerts.filter(alert => 
          alert.warehouseId === warehouseId
        );
      }

      // Sort by severity and created date
      alerts.sort((a, b) => {
        const severityOrder = { 'critical': 3, 'high': 2, 'medium': 1, 'low': 0 };
        const severityDiff = severityOrder[b.severity as keyof typeof severityOrder] - 
                           severityOrder[a.severity as keyof typeof severityOrder];
        
        if (severityDiff !== 0) return severityDiff;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });

      const summary = {
        total: alerts.length,
        critical: alerts.filter(a => a.severity === 'critical').length,
        high: alerts.filter(a => a.severity === 'high').length,
        medium: alerts.filter(a => a.severity === 'medium').length,
        low: alerts.filter(a => a.severity === 'low').length,
        unread: alerts.filter(a => a.status === 'unread').length
      };

      res.json({
        success: true,
        data: {
          alerts,
          summary
        }
      });
    } catch (error) {
      logger.error('Get stock alerts error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get stock alerts'
      });
    }
  };

  // Helper Methods
  private async getProductsBelowMinStock(): Promise<number> {
    const products = await this.prisma.product.findMany({
      include: {
        stockLevels: true
      },
      where: {
        isActive: true,
        minStockLevel: { gt: 0 }
      }
    });

    return products.filter(product => {
      const totalStock = product.stockLevels.reduce((sum, stock) => sum + stock.quantity, 0);
      return totalStock <= product.minStockLevel;
    }).length;
  }

  private async getOutOfStockProducts(): Promise<number> {
    const products = await this.prisma.product.findMany({
      include: {
        stockLevels: true
      },
      where: { isActive: true }
    });

    return products.filter(product => {
      const totalStock = product.stockLevels.reduce((sum, stock) => sum + stock.quantity, 0);
      return totalStock <= 0;
    }).length;
  }

  private async getRecentStockMovements(limit: number) {
    return this.prisma.stockMovement.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        product: {
          select: { name: true, sku: true }
        },
        warehouse: {
          select: { name: true }
        },
        createdBy: {
          select: { email: true }
        }
      }
    });
  }

  private async getPendingReceiptCount(): Promise<number> {
    // Implementation for pending receipts count
    return 0; // Placeholder
  }

  private async calculateTotalInventoryValue(): Promise<number> {
    const stockLevels = await this.prisma.stockLevel.findMany({
      include: {
        product: {
          select: { isActive: true }
        }
      },
      where: {
        product: { isActive: true }
      }
    });

    return stockLevels.reduce((total, stock) => {
      return total + (stock.quantity * stock.averageCost);
    }, 0);
  }

  private async getTopMovingProducts(limit: number) {
    // Implementation for top moving products
    return []; // Placeholder
  }

  private async generateStockAlerts() {
    // Implementation for generating stock alerts
    return []; // Placeholder
  }

  private async getStockByCategory() {
    // Implementation for stock by category
    return {}; // Placeholder
  }

  private async getInventoryAging() {
    // Implementation for inventory aging
    return {}; // Placeholder
  }

  private async getWarehouseUtilization() {
    // Implementation for warehouse utilization
    return {}; // Placeholder
  }

  private async calculateStockAccuracy(): Promise<number> {
    // Implementation for stock accuracy calculation
    return 98.5; // Placeholder
  }

  private async getExpiredProductsCount(): Promise<number> {
    // Implementation for expired products
    return 0; // Placeholder
  }

  private async getNearExpiryProductsCount(): Promise<number> {
    // Implementation for near expiry products
    return 0; // Placeholder
  }

  private isProductLowStock(product: any): boolean {
    const totalStock = product.stockLevels.reduce((sum: number, stock: any) => sum + stock.quantity, 0);
    return totalStock <= product.minStockLevel && product.minStockLevel > 0;
  }

  private getStockStatus(product: any): string {
    const totalStock = product.stockLevels.reduce((sum: number, stock: any) => sum + stock.quantity, 0);
    
    if (totalStock <= 0) return 'out_of_stock';
    if (totalStock <= product.minStockLevel && product.minStockLevel > 0) return 'low_stock';
    return 'in_stock';
  }

  private async calculateTurnoverRate(productId: string): Promise<number> {
    // Implementation for turnover rate calculation
    return 0; // Placeholder
  }

  private async calculateRunningBalance(productId: string, warehouseId: string, asOfDate: Date): Promise<number> {
    const movements = await this.prisma.stockMovement.findMany({
      where: {
        productId,
        warehouseId,
        createdAt: { lte: asOfDate }
      },
      orderBy: { createdAt: 'asc' }
    });

    return movements.reduce((balance, movement) => balance + movement.quantity, 0);
  }

  private getMovementImpactDescription(movementType: string): string {
    const descriptions: Record<string, string> = {
      'receipt': 'Stock received',
      'shipment': 'Stock shipped',
      'production': 'Used in production',
      'adjustment': 'Manual adjustment',
      'transfer': 'Warehouse transfer',
      'return': 'Stock returned'
    };

    return descriptions[movementType] || 'Stock movement';
  }

  private getRelatedDocumentInfo(movement: any) {
    if (movement.manufacturingOrder) {
      return {
        type: 'Manufacturing Order',
        id: movement.manufacturingOrder.id,
        number: movement.manufacturingOrder.orderNumber
      };
    }

    if (movement.workOrder) {
      return {
        type: 'Work Order',
        id: movement.workOrder.id,
        operation: movement.workOrder.operation.name
      };
    }

    return null;
  }
}