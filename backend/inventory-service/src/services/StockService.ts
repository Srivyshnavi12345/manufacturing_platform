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

    return products.map(product => ({
      id: product.id,
      productId: product.id,
      productName: product.name,
      currentStock: product.onHand || 0,
      minimumStock: product.minStockLevel || 0,
      alertType: (product.onHand || 0) <= 0 ? 'out_of_stock' as const : 'low_stock' as const,
      severity: (product.onHand || 0) <= 0 ? 'high' as const : 'medium' as const,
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

  async adjustStock(adjustment: StockAdjustment) {
    // Create stock adjustment transaction
    return await this.prisma.$transaction(async (prisma) => {
      // Create stock movement record
      const movement = await prisma.stockMovement.create({
        data: {
          productId: adjustment.productId,
          warehouseId: adjustment.warehouseId,
          movementType: 'adjustment',
          quantity: adjustment.quantity,
          reason: adjustment.reason,
          notes: adjustment.notes,
          createdBy: adjustment.adjustedBy
        }
      });

      // Update product stock level
      await prisma.product.update({
        where: { id: adjustment.productId },
        data: {
          onHand: {
            increment: adjustment.quantity
          }
        }
      });

      return movement;
    });
  }

  async reserveStock(reservation: StockReservation) {
    // Implementation for stock reservation
    return await this.prisma.$transaction(async (prisma) => {
      const reservations = [];

      for (const item of reservation.items) {
        // Check available stock
        const product = await prisma.product.findUnique({
          where: { id: item.productId }
        });

        if (!product || (product.onHand || 0) < item.quantity) {
          throw new Error(`Insufficient stock for product ${item.productId}`);
        }

        // Create reservation
        const stockReservation = await prisma.stockReservation.create({
          data: {
            productId: item.productId,
            manufacturingOrderId: reservation.manufacturingOrderId,
            quantity: item.quantity,
            warehouseId: item.warehouseId,
            reservedBy: reservation.reservedBy,
            status: 'active'
          }
        });

        // Update product reserved quantity
        await prisma.product.update({
          where: { id: item.productId },
          data: {
            reserved: {
              increment: item.quantity
            }
          }
        });

        reservations.push(stockReservation);
      }

      return reservations;
    });
  }

  async releaseStockReservation(reservationId: string, userId: string) {
    return await this.prisma.$transaction(async (prisma) => {
      const reservation = await prisma.stockReservation.findUnique({
        where: { id: reservationId }
      });

      if (!reservation) {
        throw new Error('Reservation not found');
      }

      // Update reservation status
      await prisma.stockReservation.update({
        where: { id: reservationId },
        data: {
          status: 'released',
          releasedBy: userId,
          releasedAt: new Date()
        }
      });

      // Update product reserved quantity
      await prisma.product.update({
        where: { id: reservation.productId },
        data: {
          reserved: {
            decrement: reservation.quantity
          }
        }
      });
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
}