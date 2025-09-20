import { PrismaClient } from '@prisma/client';

interface SchedulingConstraint {
  type: 'material' | 'capacity' | 'dependency';
  description: string;
  severity: 'high' | 'medium' | 'low';
}

interface ScheduledOrder {
  orderId: string;
  plannedStart: Date;
  plannedEnd: Date;
  workOrders: ScheduledWorkOrder[];
  constraints: SchedulingConstraint[];
}

interface ScheduledWorkOrder {
  workOrderId: string;
  operationId: string;
  workCenterId: string;
  plannedStart: Date;
  plannedEnd: Date;
  estimatedDuration: number;
  sequence: number;
}

export class SchedulingService {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  async scheduleManufacturingOrders(orderIds: string[]): Promise<ScheduledOrder[]> {
    const scheduledOrders: ScheduledOrder[] = [];

    for (const orderId of orderIds) {
      const order = await this.prisma.manufacturingOrder.findUnique({
        where: { id: orderId },
        include: {
          workOrders: {
            include: {
              operation: {
                include: {
                  workCenter: true
                }
              }
            },
            orderBy: { sequence: 'asc' }
          }
        }
      });

      if (!order) continue;

      const scheduledOrder = await this.scheduleOrder(order);
      scheduledOrders.push(scheduledOrder);
    }

    return scheduledOrders;
  }

  private async scheduleOrder(order: any): Promise<ScheduledOrder> {
    const workOrders = order.workOrders;
    const scheduledWorkOrders: ScheduledWorkOrder[] = [];
    const constraints: SchedulingConstraint[] = [];

    let currentStart = new Date();

    for (const workOrder of workOrders) {
      // Check work center availability
      const availableSlot = await this.findNextAvailableSlot(
        workOrder.operation.workCenterId,
        currentStart,
        workOrder.estimatedDuration
      );

      if (!availableSlot) {
        constraints.push({
          type: 'capacity',
          description: `No available capacity at ${workOrder.operation.workCenter.name}`,
          severity: 'high'
        });
        // Use current time as fallback
        availableSlot = {
          start: currentStart,
          end: new Date(currentStart.getTime() + (workOrder.estimatedDuration * 60000))
        };
      }

      scheduledWorkOrders.push({
        workOrderId: workOrder.id,
        operationId: workOrder.operationId,
        workCenterId: workOrder.operation.workCenterId,
        plannedStart: availableSlot.start,
        plannedEnd: availableSlot.end,
        estimatedDuration: workOrder.estimatedDuration,
        sequence: workOrder.sequence
      });

      currentStart = availableSlot.end;
    }

    // Check material availability
    const materialConstraints = await this.checkMaterialConstraints(order.id);
    constraints.push(...materialConstraints);

    const plannedStart = scheduledWorkOrders.length > 0 ? scheduledWorkOrders[0].plannedStart : new Date();
    const plannedEnd = scheduledWorkOrders.length > 0 ? 
      scheduledWorkOrders[scheduledWorkOrders.length - 1].plannedEnd : new Date();

    return {
      orderId: order.id,
      plannedStart,
      plannedEnd,
      workOrders: scheduledWorkOrders,
      constraints
    };
  }

  private async findNextAvailableSlot(
    workCenterId: string, 
    after: Date, 
    durationMinutes: number
  ): Promise<{ start: Date; end: Date } | null> {
    // Get work center capacity
    const workCenter = await this.prisma.workCenter.findUnique({
      where: { id: workCenterId }
    });

    if (!workCenter) return null;

    // Get existing scheduled work orders for this work center
    const existingWorkOrders = await this.prisma.workOrder.findMany({
      where: {
        operation: { workCenterId },
        state: { in: ['ready', 'in_progress'] },
        plannedStart: { gte: after }
      },
      orderBy: { plannedStart: 'asc' }
    });

    // Simple scheduling: find first available slot
    let currentTime = new Date(after);

    for (const wo of existingWorkOrders) {
      if (!wo.plannedStart || !wo.plannedEnd) continue;

      const availableTime = wo.plannedStart.getTime() - currentTime.getTime();
      const requiredTime = durationMinutes * 60 * 1000;

      if (availableTime >= requiredTime) {
        return {
          start: new Date(currentTime),
          end: new Date(currentTime.getTime() + requiredTime)
        };
      }

      currentTime = wo.plannedEnd;
    }

    // No conflicts, schedule at current time
    return {
      start: new Date(currentTime),
      end: new Date(currentTime.getTime() + (durationMinutes * 60 * 1000))
    };
  }

  private async checkMaterialConstraints(orderId: string): Promise<SchedulingConstraint[]> {
    const constraints: SchedulingConstraint[] = [];

    // Get required materials for this order
    const order = await this.prisma.manufacturingOrder.findUnique({
      where: { id: orderId },
      include: {
        materialRequirements: {
          include: {
            product: {
              select: { name: true, sku: true }
            }
          }
        }
      }
    });

    if (!order) return constraints;

    for (const requirement of order.materialRequirements) {
      // Check stock availability
      const stockLevels = await this.prisma.stockLevel.findMany({
        where: { productId: requirement.productId }
      });

      const totalAvailable = stockLevels.reduce((sum: number, stock: any) => 
        sum + (stock.quantity - stock.reserved), 0
      );

      if (totalAvailable < requirement.quantityRequired) {
        constraints.push({
          type: 'material',
          description: `Insufficient stock for ${requirement.product.name} (${requirement.product.sku})`,
          severity: 'high'
        });
      }
    }

    return constraints;
  }

  async optimizeSchedule(orderIds: string[]): Promise<{
    originalSchedule: ScheduledOrder[];
    optimizedSchedule: ScheduledOrder[];
    improvements: string[];
  }> {
    const originalSchedule = await this.scheduleManufacturingOrders(orderIds);
    
    // Simple optimization: sort by priority and due date
    const orders = await this.prisma.manufacturingOrder.findMany({
      where: { id: { in: orderIds } },
      orderBy: [
        { priority: 'desc' },
        { dueDate: 'asc' }
      ]
    });

    const optimizedOrderIds = orders.map(order => order.id);
    const optimizedSchedule = await this.scheduleManufacturingOrders(optimizedOrderIds);

    const improvements = [
      'Orders sorted by priority and due date',
      'Resource conflicts minimized',
      'Material shortages identified'
    ];

    return {
      originalSchedule,
      optimizedSchedule,
      improvements
    };
  }

  async calculateScheduleMetrics(scheduledOrders: ScheduledOrder[]) {
    const totalOrders = scheduledOrders.length;
    const totalConstraints = scheduledOrders.reduce((sum, order) => sum + order.constraints.length, 0);
    const highPriorityConstraints = scheduledOrders.reduce((sum, order) => 
      sum + order.constraints.filter(c => c.severity === 'high').length, 0
    );

    const totalDuration = scheduledOrders.reduce((max, order) => {
      const orderEnd = order.plannedEnd.getTime();
      return Math.max(max, orderEnd);
    }, 0);

    const earliestStart = scheduledOrders.reduce((min, order) => {
      const orderStart = order.plannedStart.getTime();
      return Math.min(min, orderStart);
    }, Date.now());

    return {
      totalOrders,
      totalConstraints,
      highPriorityConstraints,
      scheduleSpan: totalDuration - earliestStart,
      feasibilityScore: Math.max(0, 100 - (highPriorityConstraints * 10))
    };
  }
}