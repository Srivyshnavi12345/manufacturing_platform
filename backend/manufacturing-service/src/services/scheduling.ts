import { PrismaClient } from '@prisma/client';
import { 
  ManufacturingCache,
  manufacturingLogger,
  WorkOrderState
} from '@manufacturing-system/shared';

const prisma = new PrismaClient();
const cache = new ManufacturingCache('scheduling-service');

export class SchedulingService {
  /**
   * Generate work orders for a manufacturing order based on routing operations
   */
  async generateWorkOrders(manufacturingOrderId: string): Promise<any[]> {
    try {
      const manufacturingOrder = await prisma.manufacturingOrder.findUnique({
        where: { id: manufacturingOrderId },
        include: {
          product: true,
          bom: {
            include: {
              product: true
            }
          }
        }
      });

      if (!manufacturingOrder) {
        throw new Error(`Manufacturing order not found: ${manufacturingOrderId}`);
      }

      // Get standard operations for the product type
      // In a full ERP system, this would be based on product routing
      const operations = await this.getOperationsForProduct(manufacturingOrder.product_id);

      const workOrders = [];
      let sequence = 1;

      for (const operation of operations) {
        const estimatedDuration = this.calculateEstimatedDuration(
          operation,
          Number(manufacturingOrder.quantity_to_produce)
        );

        const workOrder = await prisma.workOrder.create({
          data: {
            manufacturing_order_id: manufacturingOrderId,
            operation_id: operation.id,
            work_center_id: operation.work_center_id,
            sequence: sequence++,
            state: WorkOrderState.READY,
            estimated_duration: estimatedDuration
          },
          include: {
            operation: {
              include: {
                work_center: true
              }
            }
          }
        });

        workOrders.push(workOrder);
      }

      // Apply scheduling logic
      await this.scheduleWorkOrders(workOrders, manufacturingOrder.planned_start_date);

      manufacturingLogger.info('Work orders generated for manufacturing order', {
        manufacturingOrderId,
        workOrdersCount: workOrders.length,
        product: manufacturingOrder.product.name
      });

      return workOrders;

    } catch (error) {
      manufacturingLogger.error('Failed to generate work orders', {
        error: error instanceof Error ? error.message : 'Unknown error',
        manufacturingOrderId
      });
      throw error;
    }
  }

  /**
   * Get operations for a product (simplified routing)
   */
  private async getOperationsForProduct(productId: string): Promise<any[]> {
    // For this demo, we'll return standard operations
    // In a full system, this would be based on product routing configuration
    const operations = await prisma.operation.findMany({
      include: {
        work_center: true
      },
      orderBy: {
        id: 'asc'
      },
      take: 3 // Limit to 3 operations for demo
    });

    return operations;
  }

  /**
   * Calculate estimated duration for work order
   */
  private calculateEstimatedDuration(operation: any, quantity: number): number {
    const cycleTime = operation.time_cycle_minutes;
    const setupTime = operation.setup_time_minutes;
    const teardownTime = operation.teardown_time_minutes;
    
    // Total time = setup + (cycle time * quantity) + teardown
    const totalTime = setupTime + (cycleTime * quantity) + teardownTime;
    
    // Apply work center efficiency
    const efficiency = Number(operation.work_center.efficiency_percentage) / 100;
    const adjustedTime = Math.ceil(totalTime / efficiency);
    
    return adjustedTime;
  }

  /**
   * Schedule work orders with forward scheduling
   */
  private async scheduleWorkOrders(workOrders: any[], plannedStartDate?: Date): Promise<void> {
    const startDate = plannedStartDate || new Date();
    let currentDateTime = new Date(startDate);

    for (const workOrder of workOrders) {
      // Check work center availability
      const workCenterCapacity = await this.getWorkCenterCapacity(
        workOrder.work_center_id,
        currentDateTime
      );

      // Schedule work order
      const plannedStart = new Date(currentDateTime);
      const plannedEnd = new Date(currentDateTime.getTime() + (workOrder.estimated_duration * 60 * 1000));

      await prisma.workOrder.update({
        where: { id: workOrder.id },
        data: {
          planned_start: plannedStart,
          planned_end: plannedEnd
        }
      });

      // Update current time for next operation
      currentDateTime = plannedEnd;

      manufacturingLogger.debug('Work order scheduled', {
        workOrderId: workOrder.id,
        workCenterId: workOrder.work_center_id,
        plannedStart,
        plannedEnd,
        estimatedDuration: workOrder.estimated_duration
      });
    }
  }

  /**
   * Get work center capacity information
   */
  private async getWorkCenterCapacity(workCenterId: string, date: Date): Promise<any> {
    const dateString = date.toISOString().split('T')[0];
    
    // Check cache first
    const cached = await cache.getWorkCenterCapacity(workCenterId, dateString);
    if (cached) {
      return cached;
    }

    const workCenter = await prisma.workCenter.findUnique({
      where: { id: workCenterId },
      include: {
        work_orders: {
          where: {
            planned_start: {
              gte: new Date(date.toISOString().split('T')[0] + 'T00:00:00.000Z'),
              lt: new Date(date.toISOString().split('T')[0] + 'T23:59:59.999Z')
            },
            state: {
              not: 'cancelled'
            }
          }
        }
      }
    });

    if (!workCenter) {
      return { available: false, utilization: 0 };
    }

    const totalScheduledMinutes = workCenter.work_orders.reduce(
      (sum, wo) => sum + (wo.estimated_duration || 0), 0
    );

    const dailyCapacityMinutes = Number(workCenter.capacity_per_hour) * 8 * 60; // 8 hour day
    const utilization = (totalScheduledMinutes / dailyCapacityMinutes) * 100;

    const capacity = {
      available: utilization < 100,
      utilization,
      totalScheduledMinutes,
      dailyCapacityMinutes,
      remainingCapacity: Math.max(0, dailyCapacityMinutes - totalScheduledMinutes)
    };

    // Cache for 1 hour
    await cache.cacheWorkCenterCapacity(workCenterId, dateString, capacity);

    return capacity;
  }

  /**
   * Reschedule work orders based on priority changes
   */
  async rescheduleWorkOrders(manufacturingOrderId: string): Promise<void> {
    try {
      const workOrders = await prisma.workOrder.findMany({
        where: { 
          manufacturing_order_id: manufacturingOrderId,
          state: { in: ['ready', 'in_progress'] }
        },
        include: {
          manufacturing_order: true,
          operation: {
            include: {
              work_center: true
            }
          }
        },
        orderBy: { sequence: 'asc' }
      });

      if (workOrders.length === 0) {
        return;
      }

      const manufacturingOrder = workOrders[0].manufacturing_order;
      let currentDateTime = manufacturingOrder.planned_start_date || new Date();

      for (const workOrder of workOrders) {
        if (workOrder.state === 'in_progress') {
          // Don't reschedule work orders that are already in progress
          continue;
        }

        const plannedStart = new Date(currentDateTime);
        const plannedEnd = new Date(currentDateTime.getTime() + (workOrder.estimated_duration! * 60 * 1000));

        await prisma.workOrder.update({
          where: { id: workOrder.id },
          data: {
            planned_start: plannedStart,
            planned_end: plannedEnd
          }
        });

        currentDateTime = plannedEnd;
      }

      manufacturingLogger.info('Work orders rescheduled', {
        manufacturingOrderId,
        workOrdersCount: workOrders.length
      });

    } catch (error) {
      manufacturingLogger.error('Failed to reschedule work orders', {
        error: error instanceof Error ? error.message : 'Unknown error',
        manufacturingOrderId
      });
      throw error;
    }
  }

  /**
   * Calculate manufacturing order completion percentage
   */
  async calculateProgress(manufacturingOrderId: string): Promise<number> {
    try {
      const workOrders = await prisma.workOrder.findMany({
        where: { manufacturing_order_id: manufacturingOrderId },
        select: {
          state: true,
          estimated_duration: true
        }
      });

      if (workOrders.length === 0) {
        return 0;
      }

      let totalEstimatedTime = 0;
      let completedTime = 0;

      for (const workOrder of workOrders) {
        const estimatedTime = workOrder.estimated_duration || 0;
        totalEstimatedTime += estimatedTime;

        if (workOrder.state === 'done') {
          completedTime += estimatedTime;
        } else if (workOrder.state === 'in_progress') {
          // Assume 50% completion for in-progress work orders
          completedTime += estimatedTime * 0.5;
        }
      }

      const progress = totalEstimatedTime > 0 ? (completedTime / totalEstimatedTime) * 100 : 0;
      
      // Update manufacturing order progress
      await prisma.manufacturingOrder.update({
        where: { id: manufacturingOrderId },
        data: { progress_percentage: Math.round(progress) }
      });

      return Math.round(progress);

    } catch (error) {
      manufacturingLogger.error('Failed to calculate progress', {
        error: error instanceof Error ? error.message : 'Unknown error',
        manufacturingOrderId
      });
      return 0;
    }
  }

  /**
   * Get work center utilization report
   */
  async getWorkCenterUtilization(workCenterId: string, startDate: Date, endDate: Date): Promise<any> {
    try {
      const workOrders = await prisma.workOrder.findMany({
        where: {
          work_center_id: workCenterId,
          planned_start: {
            gte: startDate,
            lte: endDate
          },
          state: { not: 'cancelled' }
        },
        include: {
          manufacturing_order: {
            include: {
              product: {
                select: {
                  name: true,
                  sku: true
                }
              }
            }
          },
          operation: true
        }
      });

      const workCenter = await prisma.workCenter.findUnique({
        where: { id: workCenterId }
      });

      if (!workCenter) {
        throw new Error(`Work center not found: ${workCenterId}`);
      }

      const totalScheduledMinutes = workOrders.reduce(
        (sum, wo) => sum + (wo.estimated_duration || 0), 0
      );

      const daysDiff = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
      const totalCapacityMinutes = Number(workCenter.capacity_per_hour) * 8 * 60 * daysDiff;
      const utilization = (totalScheduledMinutes / totalCapacityMinutes) * 100;

      return {
        work_center: workCenter,
        period: {
          start_date: startDate,
          end_date: endDate,
          days: daysDiff
        },
        utilization: {
          percentage: Math.round(utilization),
          scheduled_minutes: totalScheduledMinutes,
          capacity_minutes: totalCapacityMinutes,
          idle_minutes: Math.max(0, totalCapacityMinutes - totalScheduledMinutes)
        },
        work_orders: workOrders
      };

    } catch (error) {
      manufacturingLogger.error('Failed to get work center utilization', {
        error: error instanceof Error ? error.message : 'Unknown error',
        workCenterId,
        startDate,
        endDate
      });
      throw error;
    }
  }
}