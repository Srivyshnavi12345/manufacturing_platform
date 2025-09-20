import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { RedisClientType } from 'redis';
import { Server } from 'socket.io';
import { 
  ManufacturingOrder, 
  CreateManufacturingOrderSchema,
  UpdateManufacturingOrderSchema,
  DashboardMetrics 
} from '../../../shared/src/types';
import { BomExplosionService } from '../services/BomExplosionService';
import { SchedulingService } from '../services/SchedulingService';
import { logger } from '../../../shared/src/utils/logger';

export class ManufacturingOrderController {
  private prisma: PrismaClient;
  private redis: RedisClientType;
  private io: Server;
  private bomService: BomExplosionService;
  private schedulingService: SchedulingService;

  constructor(prisma: PrismaClient, redis: RedisClientType, io: Server) {
    this.prisma = prisma;
    this.redis = redis;
    this.io = io;
    this.bomService = new BomExplosionService(prisma, redis);
    this.schedulingService = new SchedulingService(prisma, redis);
  }

  // Dashboard Metrics - Matching UI mockup
  getDashboardMetrics = async (req: Request, res: Response) => {
    try {
      const userId = req.user?.id;
      const cacheKey = `dashboard:metrics:${userId}`;
      
      // Try cache first
      const cached = await this.redis.get(cacheKey);
      if (cached) {
        return res.json(JSON.parse(cached));
      }

      // Calculate real-time metrics
      const [
        totalOrders,
        inProgressOrders, 
        completedToday,
        delayedOrders,
        recentOrders
      ] = await Promise.all([
        this.prisma.manufacturingOrder.count(),
        this.prisma.manufacturingOrder.count({
          where: { state: 'in_progress' }
        }),
        this.prisma.manufacturingOrder.count({
          where: {
            state: 'done',
            actualEndDate: {
              gte: new Date(new Date().setHours(0, 0, 0, 0))
            }
          }
        }),
        this.prisma.manufacturingOrder.count({
          where: {
            state: { in: ['confirmed', 'in_progress'] },
            plannedEndDate: { lt: new Date() }
          }
        }),
        this.prisma.manufacturingOrder.findMany({
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: {
            product: true,
            createdBy: { select: { email: true } }
          }
        })
      ]);

      // Production KPIs
      const workOrdersInProgress = await this.prisma.workOrder.count({
        where: { state: 'in_progress' }
      });

      const totalWorkCenters = await this.prisma.workCenter.count({
        where: { active: true }
      });

      const averageUtilization = await this.calculateWorkCenterUtilization();

      const metrics: DashboardMetrics = {
        overview: {
          totalOrders,
          inProgressOrders,
          completedToday,
          delayedOrders,
          onTimeDeliveryRate: this.calculateOnTimeDelivery(totalOrders, delayedOrders)
        },
        production: {
          activeWorkOrders: workOrdersInProgress,
          totalWorkCenters,
          averageUtilization,
          dailyThroughput: completedToday
        },
        recentActivity: recentOrders.map(order => ({
          id: order.id,
          productName: order.product.name,
          quantity: order.quantityToProduce,
          state: order.state,
          priority: order.priority,
          createdBy: order.createdBy?.email,
          createdAt: order.createdAt
        }))
      };

      // Cache for 30 seconds
      await this.redis.setEx(cacheKey, 30, JSON.stringify(metrics));

      res.json({
        success: true,
        data: metrics
      });
    } catch (error) {
      logger.error('Dashboard metrics error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to load dashboard metrics'
      });
    }
  };

  // Get Orders with Filtering - Supporting UI filter options
  getOrders = async (req: Request, res: Response) => {
    try {
      const {
        state,
        priority,
        productId,
        createdBy,
        startDate,
        endDate,
        page = 1,
        limit = 20,
        search
      } = req.query;

      const skip = (Number(page) - 1) * Number(limit);
      const take = Number(limit);

      // Build dynamic filter
      const where: any = {};
      
      if (state) where.state = state;
      if (priority) where.priority = Number(priority);
      if (productId) where.productId = productId;
      if (createdBy) where.createdBy = createdBy;
      
      if (startDate || endDate) {
        where.createdAt = {};
        if (startDate) where.createdAt.gte = new Date(startDate as string);
        if (endDate) where.createdAt.lte = new Date(endDate as string);
      }

      if (search) {
        where.OR = [
          { product: { name: { contains: search, mode: 'insensitive' } } },
          { product: { sku: { contains: search, mode: 'insensitive' } } }
        ];
      }

      const [orders, totalCount] = await Promise.all([
        this.prisma.manufacturingOrder.findMany({
          where,
          skip,
          take,
          include: {
            product: true,
            bom: true,
            createdBy: { select: { id: true, email: true } },
            workOrders: {
              select: {
                id: true,
                state: true,
                sequence: true,
                operation: {
                  select: { name: true, workCenter: { select: { name: true } } }
                }
              }
            }
          },
          orderBy: [
            { priority: 'desc' },
            { createdAt: 'desc' }
          ]
        }),
        this.prisma.manufacturingOrder.count({ where })
      ]);

      // Add progress percentage and component availability
      const ordersWithDetails = await Promise.all(
        orders.map(async (order) => {
          const [progressPercentage, componentAvailability] = await Promise.all([
            this.calculateOrderProgress(order.id),
            order.bomId ? this.checkComponentAvailability(order.bomId, order.quantityToProduce) : null
          ]);

          return {
            ...order,
            progressPercentage,
            componentAvailability,
            totalCost: await this.calculateOrderCost(order.id)
          };
        })
      );

      res.json({
        success: true,
        data: {
          orders: ordersWithDetails,
          pagination: {
            page: Number(page),
            limit: Number(limit),
            totalCount,
            totalPages: Math.ceil(totalCount / Number(limit))
          }
        }
      });
    } catch (error) {
      logger.error('Get orders error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve manufacturing orders'
      });
    }
  };

  // Create Manufacturing Order with BOM Explosion
  createOrder = async (req: Request, res: Response) => {
    try {
      const validatedData = CreateManufacturingOrderSchema.parse(req.body);
      const userId = req.user?.id;

      // Validate product exists
      const product = await this.prisma.product.findUnique({
        where: { id: validatedData.productId },
        include: {
          billOfMaterials: {
            where: { active: true },
            orderBy: { createdAt: 'desc' },
            take: 1
          }
        }
      });

      if (!product) {
        return res.status(404).json({
          success: false,
          error: 'Product not found'
        });
      }

      // Use active BOM or specified BOM
      const bomId = validatedData.bomId || product.billOfMaterials[0]?.id;
      
      if (!bomId) {
        return res.status(400).json({
          success: false,
          error: 'No active BOM found for this product'
        });
      }

      // Create manufacturing order
      const manufacturingOrder = await this.prisma.manufacturingOrder.create({
        data: {
          productId: validatedData.productId,
          quantityToProduce: validatedData.quantity,
          priority: validatedData.priority || 5,
          plannedStartDate: validatedData.plannedStartDate ? new Date(validatedData.plannedStartDate) : null,
          plannedEndDate: validatedData.plannedEndDate ? new Date(validatedData.plannedEndDate) : null,
          bomId: bomId,
          createdBy: userId,
          state: 'draft'
        },
        include: {
          product: true,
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
      });

      // Perform BOM explosion
      const bomExplosion = await this.bomService.explodeBom(bomId, validatedData.quantity);

      // Generate work orders based on routing
      const workOrders = await this.generateWorkOrders(manufacturingOrder.id);

      // Calculate total cost
      const totalCost = await this.calculateOrderCost(manufacturingOrder.id);

      // Broadcast real-time update
      this.io.to('manufacturing_managers').emit('manufacturing_order_created', {
        id: manufacturingOrder.id,
        productName: product.name,
        quantity: validatedData.quantity,
        priority: validatedData.priority,
        createdBy: userId,
        timestamp: new Date()
      });

      // Clear dashboard cache
      await this.clearDashboardCache(userId);

      res.status(201).json({
        success: true,
        data: {
          ...manufacturingOrder,
          bomExplosion,
          workOrders,
          totalCost,
          estimatedDuration: await this.calculateEstimatedDuration(manufacturingOrder.id)
        }
      });
    } catch (error) {
      logger.error('Create manufacturing order error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to create manufacturing order'
      });
    }
  };

  // Confirm Order - Reserve materials and schedule work orders
  confirmOrder = async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const userId = req.user?.id;

      const order = await this.prisma.manufacturingOrder.findUnique({
        where: { id },
        include: {
          product: true,
          bom: {
            include: {
              bomLines: {
                include: {
                  componentProduct: true
                }
              }
            }
          },
          workOrders: {
            include: {
              operation: {
                include: {
                  workCenter: true
                }
              }
            }
          }
        }
      });

      if (!order) {
        return res.status(404).json({
          success: false,
          error: 'Manufacturing order not found'
        });
      }

      if (order.state !== 'draft') {
        return res.status(400).json({
          success: false,
          error: `Cannot confirm order in ${order.state} state`
        });
      }

      // Reserve materials
      const materialReservations = await this.reserveMaterials(order.id);

      // Schedule work orders
      const scheduledWorkOrders = await this.schedulingService.scheduleWorkOrders(order.id);

      // Update order state
      const confirmedOrder = await this.prisma.manufacturingOrder.update({
        where: { id },
        data: {
          state: 'confirmed',
          confirmedAt: new Date(),
          confirmedBy: userId
        }
      });

      // Notify assigned operators
      await this.notifyAssignedOperators(order.id);

      // Broadcast update
      this.io.to('manufacturing_managers').emit('manufacturing_order_confirmed', {
        id: order.id,
        productName: order.product.name,
        confirmedBy: userId,
        timestamp: new Date()
      });

      await this.clearDashboardCache(userId);

      res.json({
        success: true,
        message: 'Manufacturing order confirmed successfully',
        data: {
          ...confirmedOrder,
          materialReservations,
          scheduledWorkOrders
        }
      });
    } catch (error) {
      logger.error('Confirm order error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to confirm manufacturing order'
      });
    }
  };

  // Helper Methods
  private async calculateOrderProgress(orderId: string): Promise<number> {
    const workOrders = await this.prisma.workOrder.findMany({
      where: { manufacturingOrderId: orderId }
    });

    if (workOrders.length === 0) return 0;

    const completedOrders = workOrders.filter(wo => wo.state === 'done').length;
    return Math.round((completedOrders / workOrders.length) * 100);
  }

  private async checkComponentAvailability(bomId: string, quantity: number) {
    const bomExplosion = await this.bomService.explodeBom(bomId, quantity);
    
    const availability = await Promise.all(
      bomExplosion.materials.map(async (material) => {
        const stock = await this.prisma.stockQuant.findFirst({
          where: {
            productId: material.productId,
            location: { locationType: 'internal' }
          }
        });

        return {
          productId: material.productId,
          productName: material.product?.name,
          required: material.requiredQuantity,
          available: stock?.quantityAvailable || 0,
          sufficient: (stock?.quantityAvailable || 0) >= material.requiredQuantity
        };
      })
    );

    return availability;
  }

  private async calculateOrderCost(orderId: string): Promise<number> {
    // Implementation for cost calculation
    return 0; // Placeholder
  }

  private async generateWorkOrders(manufacturingOrderId: string) {
    // Implementation for work order generation
    return [];
  }

  private async calculateEstimatedDuration(orderId: string): Promise<number> {
    // Implementation for duration calculation
    return 0;
  }

  private async reserveMaterials(orderId: string) {
    // Implementation for material reservation
    return [];
  }

  private async notifyAssignedOperators(orderId: string) {
    // Implementation for operator notifications
  }

  private async clearDashboardCache(userId: string) {
    await this.redis.del(`dashboard:metrics:${userId}`);
  }

  private calculateOnTimeDelivery(total: number, delayed: number): number {
    if (total === 0) return 100;
    return Math.round(((total - delayed) / total) * 100);
  }

  private async calculateWorkCenterUtilization(): Promise<number> {
    // Implementation for utilization calculation
    return 85; // Placeholder
  }

  // Additional methods for update, delete, etc.
  updateOrder = async (req: Request, res: Response) => {
    // Implementation
  };

  deleteOrder = async (req: Request, res: Response) => {
    // Implementation
  };

  getOrderDetails = async (req: Request, res: Response) => {
    // Implementation
  };

  startOrder = async (req: Request, res: Response) => {
    // Implementation
  };

  completeOrder = async (req: Request, res: Response) => {
    // Implementation
  };

  cancelOrder = async (req: Request, res: Response) => {
    // Implementation
  };

  getBomExplosion = async (req: Request, res: Response) => {
    // Implementation
  };

  attachBom = async (req: Request, res: Response) => {
    // Implementation
  };

  getOrderProgress = async (req: Request, res: Response) => {
    // Implementation
  };

  getOrderDependencies = async (req: Request, res: Response) => {
    // Implementation
  };

  scheduleOrders = async (req: Request, res: Response) => {
    // Implementation
  };
}