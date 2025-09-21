import { PrismaClient } from '@prisma/client';
import { RedisClientType } from 'redis';
import { Server } from 'socket.io';
import { WorkOrder, WorkOrderStatus, UserRole } from '../../../shared/src/types';
import { logger } from '../../../shared/src/utils/logger';

export class WorkOrderService {
  constructor(
    private prisma: PrismaClient,
    private redis: RedisClientType,
    private io: Server
  ) {}

  async getOperatorQueue(operatorId: string): Promise<WorkOrder[]> {
    try {
      // Get work orders assigned to the operator, ordered by priority and sequence
      const workOrders = await this.prisma.workOrder.findMany({
        where: {
          assignedOperatorId: operatorId,
          state: {
            in: ['ready', 'in_progress']
          }
        },
        include: {
          manufacturingOrder: {
            include: {
              product: true,
              bom: true
            }
          },
          operation: {
            include: {
              workCenter: true
            }
          },
          assignedOperator: true
        },
        orderBy: [
          {
            manufacturingOrder: {
              priority: 'desc'
            }
          },
          {
            sequence: 'asc'
          }
        ]
      });

      // Get material requirements for each work order
      const workOrdersWithMaterials = await Promise.all(
        workOrders.map(async (wo) => {
          const materials = await this.getMaterialRequirements(wo.id);
          return {
            ...wo,
            materialRequirements: materials,
            progressPercentage: await this.calculateWorkOrderProgress(wo.id)
          };
        })
      );

      logger.info(`Retrieved ${workOrdersWithMaterials.length} work orders for operator ${operatorId}`);
      return workOrdersWithMaterials as WorkOrder[];
    } catch (error) {
      logger.error('Error getting operator queue:', error);
      throw error;
    }
  }

  async startWorkOrder(workOrderId: string, operatorId: string): Promise<WorkOrder> {
    try {
      // Validate operator permissions and work center availability
      const workOrder = await this.prisma.workOrder.findUnique({
        where: { id: workOrderId },
        include: {
          operation: {
            include: {
              workCenter: true
            }
          },
          assignedOperator: true,
          manufacturingOrder: true
        }
      });

      if (!workOrder) {
        throw new Error('Work order not found');
      }

      if (workOrder.assignedOperatorId !== operatorId) {
        throw new Error('Work order not assigned to this operator');
      }

      if (workOrder.state !== 'ready') {
        throw new Error(`Work order cannot be started. Current state: ${workOrder.state}`);
      }

      // Check if work center is available
      const activeWorkOrders = await this.prisma.workOrder.count({
        where: {
          operation: {
            workCenterId: workOrder.operation.workCenterId
          },
          state: 'in_progress'
        }
      });

      if (activeWorkOrders >= workOrder.operation.workCenter.capacityPerHour) {
        throw new Error('Work center is at full capacity');
      }

      // Start the work order
      const updatedWorkOrder = await this.prisma.workOrder.update({
        where: { id: workOrderId },
        data: {
          state: 'in_progress',
          actualStart: new Date()
        },
        include: {
          manufacturingOrder: {
            include: {
              product: true
            }
          },
          operation: {
            include: {
              workCenter: true
            }
          },
          assignedOperator: true
        }
      });

      // Create time tracking entry
      await this.prisma.timeEntry.create({
        data: {
          workOrderId: workOrderId,
          operatorId: operatorId,
          startTime: new Date(),
          hourlyRate: 25.0 // Default rate, should come from operator profile
        }
      });

      // Reserve materials for the operation
      await this.reserveMaterials(workOrderId);

      // Update work center utilization cache
      await this.updateWorkCenterUtilization(workOrder.operation.workCenterId);

      // Broadcast real-time update
      this.io.to(`work_center_${workOrder.operation.workCenterId}`).emit('work_order_started', {
        workOrderId,
        operatorId,
        workCenterId: workOrder.operation.workCenterId,
        timestamp: new Date()
      });

      this.io.to(`operator_${operatorId}`).emit('work_order_status_changed', {
        workOrderId,
        status: 'in_progress',
        timestamp: new Date()
      });

      logger.info(`Work order ${workOrderId} started by operator ${operatorId}`);
      return updatedWorkOrder as WorkOrder;
    } catch (error) {
      logger.error('Error starting work order:', error);
      throw error;
    }
  }

  async completeWorkOrder(workOrderId: string, operatorId: string, data: {
    actualQuantity: number;
    qualityNotes?: string;
    defectQuantity?: number;
  }): Promise<WorkOrder> {
    try {
      const workOrder = await this.prisma.workOrder.findUnique({
        where: { id: workOrderId },
        include: {
          operation: {
            include: {
              workCenter: true
            }
          },
          manufacturingOrder: {
            include: {
              product: true
            }
          },
          assignedOperator: true
        }
      });

      if (!workOrder) {
        throw new Error('Work order not found');
      }

      if (workOrder.assignedOperatorId !== operatorId) {
        throw new Error('Work order not assigned to this operator');
      }

      if (workOrder.state !== 'in_progress') {
        throw new Error(`Work order cannot be completed. Current state: ${workOrder.state}`);
      }

      const now = new Date();

      // Complete the work order
      const updatedWorkOrder = await this.prisma.workOrder.update({
        where: { id: workOrderId },
        data: {
          state: 'done',
          actualEnd: now,
          actualDuration: workOrder.actualStart 
            ? Math.round((now.getTime() - workOrder.actualStart.getTime()) / (1000 * 60))
            : workOrder.estimatedDuration
        },
        include: {
          manufacturingOrder: {
            include: {
              product: true
            }
          },
          operation: {
            include: {
              workCenter: true
            }
          },
          assignedOperator: true
        }
      });

      // Complete time tracking entry
      const activeTimeEntry = await this.prisma.timeEntry.findFirst({
        where: {
          workOrderId: workOrderId,
          operatorId: operatorId,
          endTime: null
        }
      });

      if (activeTimeEntry) {
        const duration = Math.round((now.getTime() - activeTimeEntry.startTime.getTime()) / (1000 * 60));
        await this.prisma.timeEntry.update({
          where: { id: activeTimeEntry.id },
          data: {
            endTime: now,
            durationMinutes: duration,
            totalCost: duration * (activeTimeEntry.hourlyRate / 60)
          }
        });
      }

      // Move finished goods to appropriate stock location
      await this.moveFinishedGoods(workOrderId, data.actualQuantity);

      // Check if this triggers the next operation
      await this.triggerNextOperation(workOrder.manufacturingOrderId, workOrder.sequence);

      // Update manufacturing order progress
      await this.updateManufacturingOrderProgress(workOrder.manufacturingOrderId);

      // Update work center utilization
      await this.updateWorkCenterUtilization(workOrder.operation.workCenterId);

      // Broadcast completion notification
      this.io.to(`work_center_${workOrder.operation.workCenterId}`).emit('work_order_completed', {
        workOrderId,
        operatorId,
        actualQuantity: data.actualQuantity,
        timestamp: now
      });

      this.io.to('manufacturing_managers').emit('production_progress_update', {
        manufacturingOrderId: workOrder.manufacturingOrderId,
        workOrderId,
        completedBy: operatorId,
        timestamp: now
      });

      logger.info(`Work order ${workOrderId} completed by operator ${operatorId}`);
      return updatedWorkOrder as WorkOrder;
    } catch (error) {
      logger.error('Error completing work order:', error);
      throw error;
    }
  }

  private async getMaterialRequirements(workOrderId: string) {
    // Get BOM components for the work order
    const workOrder = await this.prisma.workOrder.findUnique({
      where: { id: workOrderId },
      include: {
        manufacturingOrder: {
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

    if (!workOrder?.manufacturingOrder.bom) {
      return [];
    }

    const materials = workOrder.manufacturingOrder.bom.bomLines.map(line => ({
      productId: line.componentProductId,
      product: line.componentProduct,
      requiredQuantity: line.quantity * workOrder.manufacturingOrder.quantityToProduce,
      availableQuantity: 0, // TODO: Get from stock
      allocated: true
    }));

    return materials;
  }

  private async calculateWorkOrderProgress(workOrderId: string): Promise<number> {
    const workOrder = await this.prisma.workOrder.findUnique({
      where: { id: workOrderId }
    });

    if (!workOrder) return 0;

    switch (workOrder.state) {
      case 'ready': return 0;
      case 'in_progress': return 50;
      case 'done': return 100;
      case 'cancelled': return 0;
      default: return 0;
    }
  }

  private async reserveMaterials(workOrderId: string): Promise<void> {
    // TODO: Implement material reservation logic
    logger.info(`Reserving materials for work order ${workOrderId}`);
  }

  private async moveFinishedGoods(workOrderId: string, quantity: number): Promise<void> {
    // TODO: Implement finished goods movement
    logger.info(`Moving ${quantity} finished goods for work order ${workOrderId}`);
  }

  private async triggerNextOperation(manufacturingOrderId: string, currentSequence: number): Promise<void> {
    // Find the next work order in sequence
    const nextWorkOrder = await this.prisma.workOrder.findFirst({
      where: {
        manufacturingOrderId: manufacturingOrderId,
        sequence: currentSequence + 1,
        state: 'draft'
      }
    });

    if (nextWorkOrder) {
      await this.prisma.workOrder.update({
        where: { id: nextWorkOrder.id },
        data: { state: 'ready' }
      });

      logger.info(`Triggered next operation: Work Order ${nextWorkOrder.id}`);
    }
  }

  private async updateManufacturingOrderProgress(manufacturingOrderId: string): Promise<void> {
    const workOrders = await this.prisma.workOrder.findMany({
      where: { manufacturingOrderId }
    });

    const completedOrders = workOrders.filter(wo => wo.state === 'done').length;
    const progressPercentage = (completedOrders / workOrders.length) * 100;

    // Check if all work orders are completed
    if (progressPercentage === 100) {
      await this.prisma.manufacturingOrder.update({
        where: { id: manufacturingOrderId },
        data: { 
          state: 'done',
          actualEndDate: new Date()
        }
      });
    }

    logger.info(`Manufacturing Order ${manufacturingOrderId} progress: ${progressPercentage}%`);
  }

  private async updateWorkCenterUtilization(workCenterId: string): Promise<void> {
    const cacheKey = `work_center:utilization:${workCenterId}`;
    
    const activeWorkOrders = await this.prisma.workOrder.count({
      where: {
        operation: {
          workCenterId: workCenterId
        },
        state: 'in_progress'
      }
    });

    const workCenter = await this.prisma.workCenter.findUnique({
      where: { id: workCenterId }
    });

    if (workCenter) {
      const utilization = (activeWorkOrders / workCenter.capacityPerHour) * 100;
      await this.redis.setEx(cacheKey, 300, JSON.stringify({ // 5 minute cache
        workCenterId,
        activeWorkOrders,
        capacity: workCenter.capacityPerHour,
        utilizationPercentage: utilization,
        lastUpdated: new Date()
      }));
    }
  }
}