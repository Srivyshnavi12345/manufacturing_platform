import { PrismaClient } from '@prisma/client';
import { RedisClientType } from 'redis';

export interface StockFilters {
  search?: string;
  category?: string;
  warehouse?: string;
  status?: string;
}

export interface StockPagination {
  page: number;
  limit: number;
  sortBy: string;
  sortOrder: 'asc' | 'desc';
}

export interface StockAdjustment {
  productId: string;
  warehouseId?: string;
  quantity: number;
  reason: string;
  notes?: string;
  adjustedBy: string;
}

export interface StockReservation {
  manufacturingOrderId: string;
  items: Array<{
    productId: string;
    quantity: number;
    warehouseId?: string;
  }>;
  reservedBy: string;
}

export interface InventoryDashboard {
  overview: {
    totalProducts: number;
    totalValue: number;
    lowStockCount: number;
    outOfStockCount: number;
  };
  recentMovements: any[];
  alerts: any[];
}

export interface StockAlert {
  id: string;
  productId: string;
  productName: string;
  currentStock: number;
  minimumStock: number;
  alertType: 'low_stock' | 'out_of_stock' | 'overstock';
  severity: 'low' | 'medium' | 'high';
  createdAt: Date;
}

export class StockService {
  private prisma: PrismaClient;
  private redis: RedisClientType;

  constructor(prisma: PrismaClient, redis: RedisClientType) {
    this.prisma = prisma;
    this.redis = redis;
  }

  async getStockLevels(filters: StockFilters, pagination: StockPagination) {
    const { page, limit, sortBy, sortOrder } = pagination;
    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {
      isActive: true
    };

    if (filters.search) {
      where.OR = [
        { name: { contains: filters.search, mode: 'insensitive' } },
        { sku: { contains: filters.search, mode: 'insensitive' } }
      ];
    }

    if (filters.category) {
      where.categoryId = filters.category;
    }

    // Add stock status filtering logic here based on your schema
    
    const [items, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          category: true,
          stockLevels: {
            include: {
              warehouse: true
            }
          }
        }
      }),
      this.prisma.product.count({ where })
    ]);

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }

  async getInventoryDashboard(): Promise<InventoryDashboard> {
    const cacheKey = 'inventory:dashboard';
    
    // Try cache first
    const cached = await this.redis.get(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }

    // Calculate dashboard metrics
    const [
      totalProducts,
      totalValue,
      lowStockProducts,
      outOfStockProducts,
      recentMovements
    ] = await Promise.all([
      this.prisma.product.count({ where: { isActive: true } }),
      this.calculateTotalInventoryValue(),
      this.getLowStockCount(),
      this.getOutOfStockCount(),
      this.getRecentStockMovements(10)
    ]);

    const alerts = await this.getStockAlerts();

    const dashboard: InventoryDashboard = {
      overview: {
        totalProducts,
        totalValue,
        lowStockCount: lowStockProducts,
        outOfStockCount: outOfStockProducts
      },
      recentMovements,
      alerts: alerts.slice(0, 5)
    };

    // Cache for 5 minutes
    await this.redis.setEx(cacheKey, 300, JSON.stringify(dashboard));

    return dashboard;
  }

  async getStockAlerts(): Promise<StockAlert[]> {
    // Implementation for getting stock alerts
    // This would query your products and compare current stock vs minimum stock
    const products = await this.prisma.product.findMany({
      where: {
        isActive: true,
        OR: [
          { onHand: { lte: { minStockLevel: true } } }, // Low stock
          { onHand: { lte: 0 } } // Out of stock
        ]
      },
      include: {
        stockLevels: true
      }
    });

    interface ProductAlertSource {
      id: string;
      name: string;
      onHand?: number;
      minStockLevel?: number;
    }

    type AlertType = 'low_stock' | 'out_of_stock';
    type Severity = 'medium' | 'high';

    interface MappedStockAlert {
      id: string;
      productId: string;
      productName: string;
      currentStock: number;
      minimumStock: number;
      alertType: AlertType;
      severity: Severity;
      createdAt: Date;
    }

    return (products as ProductAlertSource[]).map((product: ProductAlertSource): MappedStockAlert => ({
      id: product.id,
      productId: product.id,
      productName: product.name,
      currentStock: product.onHand || 0,
      minimumStock: product.minStockLevel || 0,
      alertType: (product.onHand || 0) <= 0 ? 'out_of_stock' : 'low_stock',
      severity: (product.onHand || 0) <= 0 ? 'high' : 'medium',
      createdAt: new Date()
    }));
  }

  async getProductStock(productId: string) {
    return await this.prisma.product.findUnique({
      where: { id: productId },
      include: {
        stockLevels: {
          include: {
            warehouse: true
          }
        },
        stockMovements: {
          take: 10,
          orderBy: { createdAt: 'desc' }
        }
      }
    });
  }


  private async calculateTotalInventoryValue(): Promise<number> {
    const result = await this.prisma.product.aggregate({
      _sum: {
        totalValue: true
      },
      where: {
        isActive: true
      }
    });

    return result._sum.totalValue || 0;
  }

  private async getLowStockCount(): Promise<number> {
    return await this.prisma.product.count({
      where: {
        isActive: true,
        onHand: {
          lte: this.prisma.product.fields.minStockLevel
        }
      }
    });
  }

  private async getOutOfStockCount(): Promise<number> {
    return await this.prisma.product.count({
      where: {
        isActive: true,
        onHand: {
          lte: 0
        }
      }
    });
  }

  private async getRecentStockMovements(limit: number) {
    return await this.prisma.stockMovement.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            sku: true
          }
        },
        warehouse: {
          select: {
            id: true,
            name: true
          }
        },
        createdByUser: {
          select: {
            id: true,
            email: true
          }
        }
      }
    });
  }

  // Stock adjustment method
  async adjustStock(adjustment: StockAdjustment) {
    try {
      // Create stock movement record
      const stockMovement = await this.prisma.stockMovement.create({
        data: {
          productId: adjustment.productId,
          warehouseId: adjustment.warehouseId || 'default-warehouse',
          movementType: adjustment.quantity > 0 ? 'IN' : 'OUT',
          quantity: Math.abs(adjustment.quantity),
          reference: `ADJ-${Date.now()}`,
          notes: `${adjustment.reason}${adjustment.notes ? ` - ${adjustment.notes}` : ''}`,
          createdBy: adjustment.adjustedBy
        },
        include: {
          product: true,
          warehouse: true
        }
      });

      // Update product stock levels
      await this.prisma.product.update({
        where: { id: adjustment.productId },
        data: {
          onHand: {
            increment: adjustment.quantity
          },
          available: {
            increment: adjustment.quantity
          }
        }
      });

      return stockMovement;
    } catch (error) {
      console.error('Stock adjustment error:', error);
      throw new Error('Failed to adjust stock');
    }
  }

  // Stock reservation method
  async reserveStock(reservation: StockReservation) {
    try {
      const reservationRecord = await this.prisma.stockReservation.create({
        data: {
          manufacturingOrderId: reservation.manufacturingOrderId,
          status: 'ACTIVE',
          reservedBy: reservation.reservedBy,
          items: {
            create: reservation.items.map(item => ({
              productId: item.productId,
              quantity: item.quantity,
              warehouseId: item.warehouseId || 'default-warehouse'
            }))
          }
        },
        include: {
          items: {
            include: {
              product: true,
              warehouse: true
            }
          }
        }
      });

      // Update available quantities
      for (const item of reservation.items) {
        await this.prisma.product.update({
          where: { id: item.productId },
          data: {
            available: {
              decrement: item.quantity
            }
          }
        });
      }

      return reservationRecord;
    } catch (error) {
      console.error('Stock reservation error:', error);
      throw new Error('Failed to reserve stock');
    }
  }

  // Release stock reservation method
  async releaseStockReservation(reservationId: string, userId: string) {
    try {
      const reservation = await this.prisma.stockReservation.findUnique({
        where: { id: reservationId },
        include: { items: true }
      });

      if (!reservation) {
        throw new Error('Reservation not found');
      }

      if (reservation.status !== 'ACTIVE') {
        throw new Error('Reservation is not active');
      }

      // Update reservation status
      await this.prisma.stockReservation.update({
        where: { id: reservationId },
        data: {
          status: 'RELEASED',
          releasedAt: new Date(),
          releasedBy: userId
        }
      });

      // Restore available quantities
      for (const item of reservation.items) {
        await this.prisma.product.update({
          where: { id: item.productId },
          data: {
            available: {
              increment: item.quantity
            }
          }
        });
      }

      return { success: true, message: 'Stock reservation released successfully' };
    } catch (error) {
      console.error('Release stock reservation error:', error);
      throw new Error('Failed to release stock reservation');
    }
  }
}