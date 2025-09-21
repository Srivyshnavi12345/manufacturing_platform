import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { RedisClientType } from 'redis';
import { Server } from 'socket.io';
import { 
  WorkOrder, 
  WorkOrderStatus,
  StartWorkOrderRequest,
  CompleteWorkOrderRequest 
} from '../../../shared/src/types';
import { logger } from '../../../shared/src/utils/logger';

export class WorkOrderController {
  private prisma: PrismaClient;
  private redis: RedisClientType;
  private io: Server;

  constructor(prisma: PrismaClient, redis: RedisClientType, io: Server) {
    this.prisma = prisma;
    this.redis = redis;
    this.io = io;
  }

  // Operator Dashboard - My Queue (Matching UI mockup)
  getOperatorQueue = async (req: Request, res: Response) => {
    try {
      const operatorId = req.user?.id;
      const { status, priority, workCenter } = req.query;

      // Build filter for assigned work orders
      const where: any = {
        assignedOperatorId: operatorId,
        state: { in: ['ready', 'in_progress'] }
      };

      if (status) where.state = status;
      if (workCenter) where.operation = { workCenter: { name: workCenter } };

      const workOrders = await this.prisma.workOrder.findMany({
        where,
        include: {
          manufacturingOrder: {
            include: {
              product: {
                select: {
                  id: true,
                  sku: true,
                  name: true,
                  description: true
                }
              }
            }
          },
          operation: {
            include: {
              workCenter: {
                select: {
                  id: true,
                  name: true,
                  location: true,
                  capacityPerHour: true
                }
              }
            }
          },
          assignedOperator: {
            select: {
              id: true,
              email: true
            }
          },
          timeEntries: {
            where: { endTime: null },
            select: {
              id: true,
              startTime: true,
              hourlyRate: true
            }
          }
        },
        orderBy: [
          { manufacturingOrder: { priority: 'desc' } },
          { sequence: 'asc' },
          { plannedStart: 'asc' }
        ]
      });

      // Add material requirements and real-time status
      const workOrdersWithDetails = await Promise.all(
        workOrders.map(async (wo) => {
          const [materialRequirements, comments, issues] = await Promise.all([
            this.getMaterialRequirements(wo.id),
            this.getWorkOrderComments(wo.id),
            this.getWorkOrderIssues(wo.id)
          ]);

          return {
            ...wo,
            materialRequirements,
            recentComments: comments.slice(0, 3),
            activeIssues: issues.filter(issue => issue.status === 'open'),
            estimatedDuration: wo.estimatedDuration,
            actualDuration: this.calculateActualDuration(wo),
            canStart: await this.canStartWorkOrder(wo.id),
            progressPercentage: this.calculateWorkOrderProgress(wo.state)
          };
        })
      );

      res.json({
        success: true,
        data: {
          workOrders: workOrdersWithDetails,
          summary: {
            total: workOrdersWithDetails.length,
            ready: workOrdersWithDetails.filter(wo => wo.state === 'ready').length,
            inProgress: workOrdersWithDetails.filter(wo => wo.state === 'in_progress').length,
            highPriority: workOrdersWithDetails.filter(wo => wo.manufacturingOrder.priority >= 8).length
          }
        }
      });
    } catch (error) {
      logger.error('Get operator queue error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to load operator queue'
      });
    }
  };

  // Start Work Order - UI "Start" button functionality
  startWorkOrder = async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const operatorId = req.user?.id;
      const { notes } = req.body;

      const workOrder = await this.prisma.workOrder.findUnique({
        where: { id },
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
        return res.status(404).json({
          success: false,
          error: 'Work order not found'
        });
      }

      // Validation checks
      if (workOrder.assignedOperatorId !== operatorId) {
        return res.status(403).json({
          success: false,
          error: 'Work order not assigned to you'
        });
      }

      if (workOrder.state !== 'ready') {
        return res.status(400).json({
          success: false,
          error: `Cannot start work order in ${workOrder.state} state`
        });
      }

      // Check work center capacity
      const activeWorkOrders = await this.prisma.workOrder.count({
        where: {
          operation: { workCenterId: workOrder.operation.workCenterId },
          state: 'in_progress'
        }
      });

      if (activeWorkOrders >= workOrder.operation.workCenter.capacityPerHour) {
        return res.status(400).json({
          success: false,
          error: 'Work center is at full capacity'
        });
      }

      const now = new Date();

      // Start the work order
      const updatedWorkOrder = await this.prisma.workOrder.update({
        where: { id },
        data: {
          state: 'in_progress',
          actualStart: now
        }
      });

      // Create time tracking entry
      const timeEntry = await this.prisma.timeEntry.create({
        data: {
          workOrderId: id,
          operatorId: operatorId!,
          startTime: now,
          hourlyRate: 25.0, // Should come from operator profile
          notes: notes || `Started work order for ${workOrder.manufacturingOrder.product.name}`
        }
      });

      // Reserve materials if needed
      await this.reserveWorkOrderMaterials(id);

      // Update work center utilization cache
      await this.updateWorkCenterUtilization(workOrder.operation.workCenterId);

      // Real-time notifications
      this.io.to(`work_center_${workOrder.operation.workCenterId}`).emit('work_order_started', {
        workOrderId: id,
        operatorId,
        workCenterName: workOrder.operation.workCenter.name,
        productName: workOrder.manufacturingOrder.product.name,
        timestamp: now
      });

      this.io.to('manufacturing_managers').emit('production_update', {
        type: 'work_order_started',
        workOrderId: id,
        manufacturingOrderId: workOrder.manufacturingOrderId,
        operatorId,
        timestamp: now
      });

      res.json({
        success: true,
        message: 'Work order started successfully',
        data: {
          workOrder: updatedWorkOrder,
          timeEntry,
          estimatedCompletion: new Date(now.getTime() + (workOrder.estimatedDuration * 60000))
        }
      });
    } catch (error) {
      logger.error('Start work order error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to start work order'
      });
    }
  };

  // Pause Work Order - UI "Pause" button functionality
  pauseWorkOrder = async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const operatorId = req.user?.id;
      const { reason } = req.body;

      const workOrder = await this.prisma.workOrder.findUnique({
        where: { id },
        include: {
          timeEntries: {
            where: { endTime: null, operatorId },
            orderBy: { startTime: 'desc' },
            take: 1
          }
        }
      });

      if (!workOrder || workOrder.assignedOperatorId !== operatorId) {
        return res.status(404).json({
          success: false,
          error: 'Work order not found or not assigned to you'
        });
      }

      if (workOrder.state !== 'in_progress') {
        return res.status(400).json({
          success: false,
          error: 'Work order is not in progress'
        });
      }

      const now = new Date();

      // Pause the active time entry
      if (workOrder.timeEntries.length > 0) {
        const activeTimeEntry = workOrder.timeEntries[0];
        const duration = Math.round((now.getTime() - activeTimeEntry.startTime.getTime()) / (1000 * 60));
        
        await this.prisma.timeEntry.update({
          where: { id: activeTimeEntry.id },
          data: {
            endTime: now,
            durationMinutes: duration,
            totalCost: duration * (activeTimeEntry.hourlyRate / 60),
            notes: `${activeTimeEntry.notes} | Paused: ${reason || 'No reason provided'}`
          }
        });
      }

      // Update work order state
      const updatedWorkOrder = await this.prisma.workOrder.update({
        where: { id },
        data: {
          state: 'paused'
        }
      });

      // Real-time notification
      this.io.to(`operator_${operatorId}`).emit('work_order_paused', {
        workOrderId: id,
        reason,
        timestamp: now
      });

      res.json({
        success: true,
        message: 'Work order paused successfully',
        data: updatedWorkOrder
      });
    } catch (error) {
      logger.error('Pause work order error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to pause work order'
      });
    }
  };

  // Resume Work Order - UI "Resume" button functionality
  resumeWorkOrder = async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const operatorId = req.user?.id;

      const workOrder = await this.prisma.workOrder.findUnique({
        where: { id }
      });

      if (!workOrder || workOrder.assignedOperatorId !== operatorId) {
        return res.status(404).json({
          success: false,
          error: 'Work order not found or not assigned to you'
        });
      }

      if (workOrder.state !== 'paused') {
        return res.status(400).json({
          success: false,
          error: 'Work order is not paused'
        });
      }

      const now = new Date();

      // Resume work order
      const updatedWorkOrder = await this.prisma.workOrder.update({
        where: { id },
        data: {
          state: 'in_progress'
        }
      });

      // Create new time entry for resumed work
      const timeEntry = await this.prisma.timeEntry.create({
        data: {
          workOrderId: id,
          operatorId: operatorId!,
          startTime: now,
          hourlyRate: 25.0,
          notes: 'Work resumed'
        }
      });

      // Real-time notification
      this.io.to(`operator_${operatorId}`).emit('work_order_resumed', {
        workOrderId: id,
        timestamp: now
      });

      res.json({
        success: true,
        message: 'Work order resumed successfully',
        data: {
          workOrder: updatedWorkOrder,
          timeEntry
        }
      });
    } catch (error) {
      logger.error('Resume work order error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to resume work order'
      });
    }
  };

  // Complete Work Order - UI "Complete" button functionality
  completeWorkOrder = async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const operatorId = req.user?.id;
      const { 
        actualQuantity, 
        qualityNotes, 
        defectQuantity = 0,
        completionNotes 
      } = req.body;

      const workOrder = await this.prisma.workOrder.findUnique({
        where: { id },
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
          timeEntries: {
            where: { endTime: null, operatorId },
            orderBy: { startTime: 'desc' },
            take: 1
          }
        }
      });

      if (!workOrder || workOrder.assignedOperatorId !== operatorId) {
        return res.status(404).json({
          success: false,
          error: 'Work order not found or not assigned to you'
        });
      }

      if (!['in_progress', 'paused'].includes(workOrder.state)) {
        return res.status(400).json({
          success: false,
          error: `Cannot complete work order in ${workOrder.state} state`
        });
      }

      const now = new Date();

      // Complete active time entry
      if (workOrder.timeEntries.length > 0) {
        const activeTimeEntry = workOrder.timeEntries[0];
        const duration = Math.round((now.getTime() - activeTimeEntry.startTime.getTime()) / (1000 * 60));
        
        await this.prisma.timeEntry.update({
          where: { id: activeTimeEntry.id },
          data: {
            endTime: now,
            durationMinutes: duration,
            totalCost: duration * (activeTimeEntry.hourlyRate / 60),
            notes: `${activeTimeEntry.notes} | Completed`
          }
        });
      }

      // Calculate total actual duration
      const totalDuration = await this.calculateTotalWorkOrderDuration(id);

      // Complete work order
      const completedWorkOrder = await this.prisma.workOrder.update({
        where: { id },
        data: {
          state: 'done',
          actualEnd: now,
          actualDuration: totalDuration,
          actualQuantity: actualQuantity || workOrder.manufacturingOrder.quantityToProduce,
          qualityNotes,
          defectQuantity,
          completionNotes
        }
      });

      // Move finished goods to stock
      await this.moveFinishedGoods(id, actualQuantity || workOrder.manufacturingOrder.quantityToProduce);

      // Check if this triggers next operation
      await this.triggerNextOperation(workOrder.manufacturingOrderId, workOrder.sequence);

      // Update manufacturing order progress
      await this.updateManufacturingOrderProgress(workOrder.manufacturingOrderId);

      // Real-time notifications
      this.io.to('manufacturing_managers').emit('work_order_completed', {
        workOrderId: id,
        manufacturingOrderId: workOrder.manufacturingOrderId,
        operatorId,
        productName: workOrder.manufacturingOrder.product.name,
        actualQuantity: actualQuantity || workOrder.manufacturingOrder.quantityToProduce,
        defectQuantity,
        efficiency: Math.round((workOrder.estimatedDuration / totalDuration) * 100),
        timestamp: now
      });

      res.json({
        success: true,
        message: 'Work order completed successfully',
        data: {
          workOrder: completedWorkOrder,
          efficiency: Math.round((workOrder.estimatedDuration / totalDuration) * 100),
          nextWorkOrder: await this.getNextWorkOrder(workOrder.manufacturingOrderId, workOrder.sequence)
        }
      });
    } catch (error) {
      logger.error('Complete work order error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to complete work order'
      });
    }
  };

  // Add Comment - UI comment form functionality
  addComment = async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const operatorId = req.user?.id;
      const { comment, type = 'general' } = req.body;

      if (!comment?.trim()) {
        return res.status(400).json({
          success: false,
          error: 'Comment cannot be empty'
        });
      }

      const workOrderComment = await this.prisma.workOrderComment.create({
        data: {
          workOrderId: id,
          userId: operatorId!,
          comment: comment.trim(),
          type,
          createdAt: new Date()
        },
        include: {
          user: {
            select: { email: true }
          }
        }
      });

      // Real-time notification
      this.io.to('manufacturing_managers').emit('work_order_comment_added', {
        workOrderId: id,
        comment: workOrderComment.comment,
        author: workOrderComment.user.email,
        type,
        timestamp: new Date()
      });

      res.json({
        success: true,
        message: 'Comment added successfully',
        data: workOrderComment
      });
    } catch (error) {
      logger.error('Add comment error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to add comment'
      });
    }
  };

  // Report Issue - UI issue reporting functionality
  reportIssue = async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const operatorId = req.user?.id;
      const { 
        issueType, 
        description, 
        severity = 'medium',
        affectsProduction = false 
      } = req.body;

      const issue = await this.prisma.workOrderIssue.create({
        data: {
          workOrderId: id,
          reportedById: operatorId!,
          issueType,
          description,
          severity,
          affectsProduction,
          status: 'open',
          reportedAt: new Date()
        },
        include: {
          reportedBy: {
            select: { email: true }
          }
        }
      });

      // Auto-pause work order if critical issue
      if (severity === 'critical' && affectsProduction) {
        await this.prisma.workOrder.update({
          where: { id },
          data: { state: 'paused' }
        });
      }

      // Real-time notification to managers
      this.io.to('manufacturing_managers').emit('work_order_issue_reported', {
        workOrderId: id,
        issueType,
        severity,
        description,
        reportedBy: issue.reportedBy.email,
        affectsProduction,
        timestamp: new Date()
      });

      res.json({
        success: true,
        message: 'Issue reported successfully',
        data: issue
      });
    } catch (error) {
      logger.error('Report issue error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to report issue'
      });
    }
  };

  // Report Delay - UI delay reporting functionality
  reportDelay = async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const operatorId = req.user?.id;
      const { 
        delayType, 
        estimatedDelay, 
        reason, 
        impact 
      } = req.body;

      const delay = await this.prisma.workOrderDelay.create({
        data: {
          workOrderId: id,
          reportedById: operatorId!,
          delayType,
          estimatedDelayMinutes: estimatedDelay,
          reason,
          impact,
          reportedAt: new Date()
        }
      });

      // Update work order planned end time
      const workOrder = await this.prisma.workOrder.findUnique({ where: { id } });
      if (workOrder?.plannedEnd) {
        await this.prisma.workOrder.update({
          where: { id },
          data: {
            plannedEnd: new Date(workOrder.plannedEnd.getTime() + (estimatedDelay * 60000))
          }
        });
      }

      // Real-time notification
      this.io.to('manufacturing_managers').emit('work_order_delay_reported', {
        workOrderId: id,
        delayType,
        estimatedDelay,
        reason,
        impact,
        timestamp: new Date()
      });

      res.json({
        success: true,
        message: 'Delay reported successfully',
        data: delay
      });
    } catch (error) {
      logger.error('Report delay error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to report delay'
      });
    }
  };

  // Helper Methods
  private async getMaterialRequirements(workOrderId: string) {
    // Implementation for getting material requirements
    return [];
  }

  private async getWorkOrderComments(workOrderId: string) {
    return this.prisma.workOrderComment.findMany({
      where: { workOrderId },
      include: { user: { select: { email: true } } },
      orderBy: { createdAt: 'desc' },
      take: 10
    });
  }

  private async getWorkOrderIssues(workOrderId: string) {
    return this.prisma.workOrderIssue.findMany({
      where: { workOrderId },
      include: { reportedBy: { select: { email: true } } },
      orderBy: { reportedAt: 'desc' }
    });
  }

  private calculateActualDuration(workOrder: any): number {
    if (workOrder.timeEntries.length > 0) {
      const activeEntry = workOrder.timeEntries[0];
      return Math.round((new Date().getTime() - activeEntry.startTime.getTime()) / (1000 * 60));
    }
    return 0;
  }

  private calculateWorkOrderProgress(state: string): number {
    const progressMap: Record<string, number> = {
      'draft': 0,
      'ready': 0,
      'in_progress': 50,
      'paused': 50,
      'done': 100,
      'cancelled': 0
    };
    return progressMap[state] || 0;
  }

  private async canStartWorkOrder(workOrderId: string): Promise<boolean> {
    // Check if materials are available, work center is free, etc.
    return true; // Simplified
  }

  private async reserveWorkOrderMaterials(workOrderId: string) {
    // Implementation for material reservation
  }

  private async updateWorkCenterUtilization(workCenterId: string) {
    // Implementation for updating utilization cache
  }

  private async moveFinishedGoods(workOrderId: string, quantity: number) {
    // Implementation for moving finished goods to stock
  }

  private async triggerNextOperation(manufacturingOrderId: string, currentSequence: number) {
    // Implementation for triggering next operation
  }

  private async updateManufacturingOrderProgress(manufacturingOrderId: string) {
    // Implementation for updating MO progress
  }

  private async calculateTotalWorkOrderDuration(workOrderId: string): Promise<number> {
    const timeEntries = await this.prisma.timeEntry.findMany({
      where: { workOrderId }
    });
    
    return timeEntries.reduce((total, entry) => total + (entry.durationMinutes || 0), 0);
  }

  private async getNextWorkOrder(manufacturingOrderId: string, currentSequence: number) {
    return this.prisma.workOrder.findFirst({
      where: {
        manufacturingOrderId,
        sequence: currentSequence + 1
      },
      include: {
        operation: {
          include: {
            workCenter: true
          }
        }
      }
    });
  }

  // Additional methods
  getWorkOrders = async (req: Request, res: Response) => {
    // Implementation
  };

  getWorkOrderDetails = async (req: Request, res: Response) => {
    // Implementation
  };
}