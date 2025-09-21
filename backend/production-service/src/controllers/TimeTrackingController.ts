import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { RedisClientType } from 'redis';
import { Server } from 'socket.io';
import { TimeEntry } from '../../../shared/src/types';
import { logger } from '../../../shared/src/utils/logger';

export class TimeTrackingController {
  private prisma: PrismaClient;
  private redis: RedisClientType;
  private io: Server;

  constructor(prisma: PrismaClient, redis: RedisClientType, io: Server) {
    this.prisma = prisma;
    this.redis = redis;
    this.io = io;
  }

  // Get time entries for a work order
  getTimeEntries = async (req: Request, res: Response) => {
    try {
      const { workOrderId } = req.params;
      const operatorId = req.user?.id;

      const timeEntries = await this.prisma.timeEntry.findMany({
        where: {
          workOrderId,
          operatorId
        },
        orderBy: { startTime: 'desc' },
        include: {
          operator: {
            select: {
              id: true,
              email: true
            }
          },
          workOrder: {
            include: {
              operation: {
                include: {
                  workCenter: {
                    select: {
                      name: true
                    }
                  }
                }
              },
              manufacturingOrder: {
                include: {
                  product: {
                    select: {
                      name: true,
                      sku: true
                    }
                  }
                }
              }
            }
          }
        }
      });

      // Calculate summary statistics
      const summary = {
        totalEntries: timeEntries.length,
        totalDuration: timeEntries.reduce((sum, entry) => sum + (entry.durationMinutes || 0), 0),
        totalCost: timeEntries.reduce((sum, entry) => sum + (entry.totalCost || 0), 0),
        activeEntry: timeEntries.find(entry => !entry.endTime),
        averageHourlyRate: timeEntries.length > 0 
          ? timeEntries.reduce((sum, entry) => sum + entry.hourlyRate, 0) / timeEntries.length 
          : 0
      };

      res.json({
        success: true,
        data: {
          timeEntries,
          summary
        }
      });
    } catch (error) {
      logger.error('Get time entries error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get time entries'
      });
    }
  };

  // Get operator's daily time tracking
  getDailyTimeTracking = async (req: Request, res: Response) => {
    try {
      const operatorId = req.user?.id;
      const { date = new Date().toISOString().split('T')[0] } = req.query;

      const startOfDay = new Date(`${date}T00:00:00.000Z`);
      const endOfDay = new Date(`${date}T23:59:59.999Z`);

      const timeEntries = await this.prisma.timeEntry.findMany({
        where: {
          operatorId,
          startTime: {
            gte: startOfDay,
            lte: endOfDay
          }
        },
        include: {
          workOrder: {
            include: {
              operation: {
                include: {
                  workCenter: {
                    select: {
                      name: true,
                      location: true
                    }
                  }
                }
              },
              manufacturingOrder: {
                include: {
                  product: {
                    select: {
                      name: true,
                      sku: true
                    }
                  }
                }
              }
            }
          }
        },
        orderBy: { startTime: 'asc' }
      });

      // Calculate daily summary
      const totalWorkedMinutes = timeEntries.reduce((sum, entry) => {
        if (entry.endTime) {
          return sum + (entry.durationMinutes || 0);
        } else {
          // For active entries, calculate current duration
          const currentDuration = Math.round((new Date().getTime() - entry.startTime.getTime()) / (1000 * 60));
          return sum + currentDuration;
        }
      }, 0);

      const totalEarnings = timeEntries.reduce((sum, entry) => {
        if (entry.endTime) {
          return sum + (entry.totalCost || 0);
        } else {
          // For active entries, calculate current cost
          const currentDuration = Math.round((new Date().getTime() - entry.startTime.getTime()) / (1000 * 60));
          const currentCost = currentDuration * (entry.hourlyRate / 60);
          return sum + currentCost;
        }
      }, 0);

      const activeEntry = timeEntries.find(entry => !entry.endTime);

      // Group by work order for better visualization
      const workOrderGroups = timeEntries.reduce((groups: any, entry) => {
        const woId = entry.workOrderId;
        if (!groups[woId]) {
          groups[woId] = {
            workOrder: entry.workOrder,
            entries: [],
            totalDuration: 0,
            totalCost: 0
          };
        }
        groups[woId].entries.push(entry);
        groups[woId].totalDuration += entry.durationMinutes || 0;
        groups[woId].totalCost += entry.totalCost || 0;
        return groups;
      }, {});

      res.json({
        success: true,
        data: {
          date,
          timeEntries,
          workOrderGroups: Object.values(workOrderGroups),
          summary: {
            totalWorkedMinutes,
            totalWorkedHours: Math.round(totalWorkedMinutes / 60 * 100) / 100,
            totalEarnings,
            entriesCount: timeEntries.length,
            activeEntry,
            efficiency: await this.calculateDailyEfficiency(operatorId!, date as string)
          }
        }
      });
    } catch (error) {
      logger.error('Get daily time tracking error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get daily time tracking'
      });
    }
  };

  // Get operator's weekly time summary
  getWeeklyTimeSummary = async (req: Request, res: Response) => {
    try {
      const operatorId = req.user?.id;
      const { startDate } = req.query;

      let weekStart: Date;
      if (startDate) {
        weekStart = new Date(startDate as string);
      } else {
        // Get current week's Monday
        const today = new Date();
        const dayOfWeek = today.getDay();
        const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
        weekStart = new Date(today);
        weekStart.setDate(today.getDate() + mondayOffset);
        weekStart.setHours(0, 0, 0, 0);
      }

      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 6);
      weekEnd.setHours(23, 59, 59, 999);

      // Get all time entries for the week
      const timeEntries = await this.prisma.timeEntry.findMany({
        where: {
          operatorId,
          startTime: {
            gte: weekStart,
            lte: weekEnd
          }
        },
        include: {
          workOrder: {
            include: {
              operation: {
                include: {
                  workCenter: {
                    select: { name: true }
                  }
                }
              },
              manufacturingOrder: {
                include: {
                  product: {
                    select: { name: true, sku: true }
                  }
                }
              }
            }
          }
        },
        orderBy: { startTime: 'asc' }
      });

      // Group by day
      const dailySummary = [];
      for (let i = 0; i < 7; i++) {
        const currentDate = new Date(weekStart);
        currentDate.setDate(weekStart.getDate() + i);
        
        const dayStart = new Date(currentDate);
        dayStart.setHours(0, 0, 0, 0);
        
        const dayEnd = new Date(currentDate);
        dayEnd.setHours(23, 59, 59, 999);

        const dayEntries = timeEntries.filter(entry => 
          entry.startTime >= dayStart && entry.startTime <= dayEnd
        );

        const totalMinutes = dayEntries.reduce((sum, entry) => sum + (entry.durationMinutes || 0), 0);
        const totalEarnings = dayEntries.reduce((sum, entry) => sum + (entry.totalCost || 0), 0);

        dailySummary.push({
          date: currentDate.toISOString().split('T')[0],
          dayName: currentDate.toLocaleDateString('en-US', { weekday: 'long' }),
          totalMinutes,
          totalHours: Math.round(totalMinutes / 60 * 100) / 100,
          totalEarnings,
          entriesCount: dayEntries.length,
          workOrders: [...new Set(dayEntries.map(entry => entry.workOrder.id))].length
        });
      }

      // Calculate weekly totals
      const weeklyTotals = {
        totalMinutes: timeEntries.reduce((sum, entry) => sum + (entry.durationMinutes || 0), 0),
        totalEarnings: timeEntries.reduce((sum, entry) => sum + (entry.totalCost || 0), 0),
        totalEntries: timeEntries.length,
        uniqueWorkOrders: [...new Set(timeEntries.map(entry => entry.workOrder.id))].length,
        averageHoursPerDay: 0,
        efficiency: await this.calculateWeeklyEfficiency(operatorId!, weekStart, weekEnd)
      };

      weeklyTotals.averageHoursPerDay = Math.round((weeklyTotals.totalMinutes / 60 / 7) * 100) / 100;

      res.json({
        success: true,
        data: {
          weekStart: weekStart.toISOString().split('T')[0],
          weekEnd: weekEnd.toISOString().split('T')[0],
          dailySummary,
          weeklyTotals,
          timeEntries
        }
      });
    } catch (error) {
      logger.error('Get weekly time summary error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get weekly time summary'
      });
    }
  };

  // Get current active time entry
  getActiveTimeEntry = async (req: Request, res: Response) => {
    try {
      const operatorId = req.user?.id;

      const activeEntry = await this.prisma.timeEntry.findFirst({
        where: {
          operatorId,
          endTime: null
        },
        include: {
          workOrder: {
            include: {
              operation: {
                include: {
                  workCenter: {
                    select: { name: true, location: true }
                  }
                }
              },
              manufacturingOrder: {
                include: {
                  product: {
                    select: { name: true, sku: true }
                  }
                }
              }
            }
          }
        },
        orderBy: { startTime: 'desc' }
      });

      if (activeEntry) {
        const currentDuration = Math.round((new Date().getTime() - activeEntry.startTime.getTime()) / (1000 * 60));
        const currentCost = currentDuration * (activeEntry.hourlyRate / 60);

        res.json({
          success: true,
          data: {
            ...activeEntry,
            currentDuration,
            currentCost,
            currentHours: Math.round(currentDuration / 60 * 100) / 100
          }
        });
      } else {
        res.json({
          success: true,
          data: null,
          message: 'No active time entry found'
        });
      }
    } catch (error) {
      logger.error('Get active time entry error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get active time entry'
      });
    }
  };

  // Update time entry notes
  updateTimeEntryNotes = async (req: Request, res: Response) => {
    try {
      const { id } = req.params;
      const operatorId = req.user?.id;
      const { notes } = req.body;

      // Verify ownership
      const timeEntry = await this.prisma.timeEntry.findUnique({
        where: { id }
      });

      if (!timeEntry || timeEntry.operatorId !== operatorId) {
        return res.status(404).json({
          success: false,
          error: 'Time entry not found or not owned by you'
        });
      }

      const updatedEntry = await this.prisma.timeEntry.update({
        where: { id },
        data: { notes }
      });

      res.json({
        success: true,
        message: 'Time entry notes updated',
        data: updatedEntry
      });
    } catch (error) {
      logger.error('Update time entry notes error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update time entry notes'
      });
    }
  };

  // Get time tracking analytics for managers
  getTimeTrackingAnalytics = async (req: Request, res: Response) => {
    try {
      const { 
        startDate, 
        endDate, 
        workCenterId, 
        operatorId 
      } = req.query;

      const where: any = {};

      if (startDate && endDate) {
        where.startTime = {
          gte: new Date(startDate as string),
          lte: new Date(endDate as string)
        };
      }

      if (operatorId) {
        where.operatorId = operatorId;
      }

      if (workCenterId) {
        where.workOrder = {
          operation: {
            workCenterId
          }
        };
      }

      const timeEntries = await this.prisma.timeEntry.findMany({
        where,
        include: {
          operator: {
            select: { email: true }
          },
          workOrder: {
            include: {
              operation: {
                include: {
                  workCenter: {
                    select: { name: true }
                  }
                }
              },
              manufacturingOrder: {
                include: {
                  product: {
                    select: { name: true, sku: true }
                  }
                }
              }
            }
          }
        }
      });

      // Calculate analytics
      const analytics = {
        totalEntries: timeEntries.length,
        totalHours: timeEntries.reduce((sum, entry) => sum + ((entry.durationMinutes || 0) / 60), 0),
        totalCost: timeEntries.reduce((sum, entry) => sum + (entry.totalCost || 0), 0),
        averageHourlyRate: timeEntries.length > 0 
          ? timeEntries.reduce((sum, entry) => sum + entry.hourlyRate, 0) / timeEntries.length 
          : 0,
        
        // Group by operator
        byOperator: this.groupTimeEntriesByOperator(timeEntries),
        
        // Group by work center
        byWorkCenter: this.groupTimeEntriesByWorkCenter(timeEntries),
        
        // Group by product
        byProduct: this.groupTimeEntriesByProduct(timeEntries),
        
        // Efficiency metrics
        efficiency: await this.calculatePeriodEfficiency(timeEntries)
      };

      res.json({
        success: true,
        data: analytics
      });
    } catch (error) {
      logger.error('Get time tracking analytics error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get time tracking analytics'
      });
    }
  };

  // Helper methods
  private async calculateDailyEfficiency(operatorId: string, date: string): Promise<number> {
    // Calculate efficiency based on estimated vs actual time
    const startOfDay = new Date(`${date}T00:00:00.000Z`);
    const endOfDay = new Date(`${date}T23:59:59.999Z`);

    const workOrders = await this.prisma.workOrder.findMany({
      where: {
        assignedOperatorId: operatorId,
        state: 'done',
        actualEnd: {
          gte: startOfDay,
          lte: endOfDay
        }
      }
    });

    if (workOrders.length === 0) return 0;

    const totalEstimated = workOrders.reduce((sum, wo) => sum + wo.estimatedDuration, 0);
    const totalActual = workOrders.reduce((sum, wo) => sum + (wo.actualDuration || 0), 0);

    return totalActual > 0 ? Math.round((totalEstimated / totalActual) * 100) : 0;
  }

  private async calculateWeeklyEfficiency(operatorId: string, weekStart: Date, weekEnd: Date): Promise<number> {
    const workOrders = await this.prisma.workOrder.findMany({
      where: {
        assignedOperatorId: operatorId,
        state: 'done',
        actualEnd: {
          gte: weekStart,
          lte: weekEnd
        }
      }
    });

    if (workOrders.length === 0) return 0;

    const totalEstimated = workOrders.reduce((sum, wo) => sum + wo.estimatedDuration, 0);
    const totalActual = workOrders.reduce((sum, wo) => sum + (wo.actualDuration || 0), 0);

    return totalActual > 0 ? Math.round((totalEstimated / totalActual) * 100) : 0;
  }

  private async calculatePeriodEfficiency(timeEntries: any[]): Promise<number> {
    if (timeEntries.length === 0) return 0;

    // Get work orders for these time entries
    const workOrderIds = [...new Set(timeEntries.map(entry => entry.workOrderId))];
    
    const workOrders = await this.prisma.workOrder.findMany({
      where: {
        id: { in: workOrderIds },
        state: 'done'
      }
    });

    if (workOrders.length === 0) return 0;

    const totalEstimated = workOrders.reduce((sum, wo) => sum + wo.estimatedDuration, 0);
    const totalActual = workOrders.reduce((sum, wo) => sum + (wo.actualDuration || 0), 0);

    return totalActual > 0 ? Math.round((totalEstimated / totalActual) * 100) : 0;
  }

  private groupTimeEntriesByOperator(timeEntries: any[]) {
    return timeEntries.reduce((groups: any, entry) => {
      const email = entry.operator.email;
      if (!groups[email]) {
        groups[email] = {
          email,
          totalHours: 0,
          totalCost: 0,
          entriesCount: 0
        };
      }
      groups[email].totalHours += (entry.durationMinutes || 0) / 60;
      groups[email].totalCost += entry.totalCost || 0;
      groups[email].entriesCount += 1;
      return groups;
    }, {});
  }

  private groupTimeEntriesByWorkCenter(timeEntries: any[]) {
    return timeEntries.reduce((groups: any, entry) => {
      const workCenter = entry.workOrder.operation.workCenter.name;
      if (!groups[workCenter]) {
        groups[workCenter] = {
          name: workCenter,
          totalHours: 0,
          totalCost: 0,
          entriesCount: 0
        };
      }
      groups[workCenter].totalHours += (entry.durationMinutes || 0) / 60;
      groups[workCenter].totalCost += entry.totalCost || 0;
      groups[workCenter].entriesCount += 1;
      return groups;
    }, {});
  }

  private groupTimeEntriesByProduct(timeEntries: any[]) {
    return timeEntries.reduce((groups: any, entry) => {
      const product = entry.workOrder.manufacturingOrder.product;
      const key = `${product.sku} - ${product.name}`;
      if (!groups[key]) {
        groups[key] = {
          sku: product.sku,
          name: product.name,
          totalHours: 0,
          totalCost: 0,
          entriesCount: 0
        };
      }
      groups[key].totalHours += (entry.durationMinutes || 0) / 60;
      groups[key].totalCost += entry.totalCost || 0;
      groups[key].entriesCount += 1;
      return groups;
    }, {});
  }
}