import { Request, Response } from 'express';
import { Server } from 'socket.io';
import { PrismaClient } from '@prisma/client';
import { RedisClientType } from 'redis';
import { logger } from '../../../shared/src/utils/logger';

interface NotificationData {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'error' | 'success';
  userId?: string;
  userRole?: string[];
  metadata?: any;
  createdAt: Date;
  readAt?: Date;
  actionRequired?: boolean;
}

type NotificationType = 
  | 'manufacturing_order_created'
  | 'work_order_started'
  | 'work_order_completed'
  | 'stock_alert'
  | 'quality_issue'
  | 'production_delay'
  | 'system_alert'
  | 'inventory_adjustment'
  | 'user_assignment';

export class NotificationController {
  private io: Server;
  private prisma: PrismaClient;
  private redis: RedisClientType;

  constructor(io: Server, prisma: PrismaClient, redis: RedisClientType) {
    this.io = io;
    this.prisma = prisma;
    this.redis = redis;

    // Set up Socket.IO event handlers
    this.setupSocketHandlers();
  }

  private setupSocketHandlers() {
    this.io.on('connection', (socket) => {
      logger.info(`User connected: ${socket.id}`);

      // Handle user authentication and room joining
      socket.on('authenticate', async (data: { userId: string; userRole: string }) => {
        try {
          const { userId, userRole } = data;
          
          // Store user info in socket
          socket.data.userId = userId;
          socket.data.userRole = userRole;

          // Join role-based rooms
          await socket.join(`user_${userId}`);
          await socket.join(`role_${userRole}`);

          // Join global rooms based on role
          switch (userRole) {
            case 'manufacturing_manager':
              await socket.join('manufacturing_managers');
              await socket.join('production_updates');
              await socket.join('analytics_dashboard');
              break;
            case 'shop_floor_operator':
              await socket.join('operators');
              await socket.join('work_order_updates');
              break;
            case 'inventory_manager':
              await socket.join('inventory_managers');
              await socket.join('stock_alerts');
              break;
            case 'admin':
              await socket.join('administrators');
              await socket.join('system_alerts');
              break;
          }

          socket.emit('authentication_success', { userId, rooms: Array.from(socket.rooms) });
          
          // Send pending notifications
          await this.sendPendingNotifications(userId, socket);

        } catch (error) {
          logger.error('Authentication error:', error);
          socket.emit('authentication_error', { error: 'Failed to authenticate' });
        }
      });

      // Handle manual notification marking as read
      socket.on('mark_notification_read', async (notificationId: string) => {
        try {
          await this.markNotificationAsRead(notificationId, socket.data.userId);
          socket.emit('notification_marked_read', { notificationId });
        } catch (error) {
          logger.error('Mark notification read error:', error);
        }
      });

      // Handle subscription to specific work center updates
      socket.on('subscribe_work_center', async (workCenterId: string) => {
        await socket.join(`work_center_${workCenterId}`);
        socket.emit('subscribed', { channel: `work_center_${workCenterId}` });
      });

      // Handle subscription to specific manufacturing order updates
      socket.on('subscribe_manufacturing_order', async (orderId: string) => {
        await socket.join(`manufacturing_order_${orderId}`);
        socket.emit('subscribed', { channel: `manufacturing_order_${orderId}` });
      });

      socket.on('disconnect', () => {
        logger.info(`User disconnected: ${socket.id}`);
      });
    });
  }

  // Real-time notification broadcasting methods
  async broadcastManufacturingOrderUpdate(data: {
    orderId: string;
    orderNumber: string;
    status: string;
    productName: string;
    operatorId?: string;
    timestamp: Date;
  }) {
    const notification: NotificationData = {
      id: `mo_${data.orderId}_${Date.now()}`,
      type: 'manufacturing_order_created',
      title: 'Manufacturing Order Updated',
      message: `Order ${data.orderNumber} for ${data.productName} is now ${data.status}`,
      severity: 'info',
      metadata: data,
      createdAt: data.timestamp,
      actionRequired: false
    };

    // Store notification
    await this.storeNotification(notification);

    // Broadcast to relevant rooms
    this.io.to('manufacturing_managers').emit('manufacturing_order_update', data);
    this.io.to(`manufacturing_order_${data.orderId}`).emit('order_status_changed', data);

    if (data.operatorId) {
      this.io.to(`user_${data.operatorId}`).emit('work_assignment_update', data);
    }
  }

  async broadcastWorkOrderUpdate(data: {
    workOrderId: string;
    manufacturingOrderId: string;
    operatorId: string;
    status: string;
    workCenterName: string;
    productName: string;
    timestamp: Date;
  }) {
    const notification: NotificationData = {
      id: `wo_${data.workOrderId}_${Date.now()}`,
      type: data.status === 'completed' ? 'work_order_completed' : 'work_order_started',
      title: `Work Order ${data.status.replace('_', ' ').toUpperCase()}`,
      message: `Work order for ${data.productName} at ${data.workCenterName} is ${data.status}`,
      severity: 'success',
      metadata: data,
      createdAt: data.timestamp,
      actionRequired: false
    };

    await this.storeNotification(notification);

    // Broadcast to multiple channels
    this.io.to('manufacturing_managers').emit('work_order_update', data);
    this.io.to(`user_${data.operatorId}`).emit('my_work_order_update', data);
    this.io.to(`work_center_${data.workCenterName}`).emit('work_center_activity', data);
    this.io.to('production_updates').emit('production_activity', data);
  }

  async broadcastStockAlert(data: {
    productId: string;
    productName: string;
    currentStock: number;
    minStockLevel: number;
    warehouseName: string;
    severity: 'warning' | 'error';
    timestamp: Date;
  }) {
    const notification: NotificationData = {
      id: `stock_${data.productId}_${Date.now()}`,
      type: 'stock_alert',
      title: 'Stock Level Alert',
      message: `${data.productName} is ${data.severity === 'error' ? 'out of stock' : 'running low'} at ${data.warehouseName}`,
      severity: data.severity,
      userRole: ['inventory_manager', 'manufacturing_manager', 'admin'],
      metadata: data,
      createdAt: data.timestamp,
      actionRequired: true
    };

    await this.storeNotification(notification);

    this.io.to('inventory_managers').emit('stock_alert', data);
    this.io.to('manufacturing_managers').emit('stock_alert', data);
    this.io.to('stock_alerts').emit('new_alert', data);
  }

  async broadcastQualityIssue(data: {
    workOrderId: string;
    issueType: string;
    severity: 'low' | 'medium' | 'high' | 'critical';
    description: string;
    reportedBy: string;
    productName: string;
    timestamp: Date;
  }) {
    const notification: NotificationData = {
      id: `quality_${data.workOrderId}_${Date.now()}`,
      type: 'quality_issue',
      title: 'Quality Issue Reported',
      message: `${data.severity.toUpperCase()} quality issue with ${data.productName}: ${data.issueType}`,
      severity: data.severity === 'critical' ? 'error' : 'warning',
      userRole: ['manufacturing_manager', 'admin'],
      metadata: data,
      createdAt: data.timestamp,
      actionRequired: data.severity === 'critical'
    };

    await this.storeNotification(notification);

    this.io.to('manufacturing_managers').emit('quality_issue', data);
    if (data.severity === 'critical') {
      this.io.to('administrators').emit('critical_quality_issue', data);
    }
  }

  async broadcastProductionDelay(data: {
    workOrderId: string;
    delayMinutes: number;
    reason: string;
    impact: string;
    reportedBy: string;
    timestamp: Date;
  }) {
    const notification: NotificationData = {
      id: `delay_${data.workOrderId}_${Date.now()}`,
      type: 'production_delay',
      title: 'Production Delay Reported',
      message: `Work order delayed by ${data.delayMinutes} minutes: ${data.reason}`,
      severity: data.delayMinutes > 60 ? 'error' : 'warning',
      userRole: ['manufacturing_manager', 'admin'],
      metadata: data,
      createdAt: data.timestamp,
      actionRequired: true
    };

    await this.storeNotification(notification);

    this.io.to('manufacturing_managers').emit('production_delay', data);
    this.io.to('production_updates').emit('delay_alert', data);
  }

  // Real-time dashboard metrics broadcasting
  async broadcastDashboardMetrics(metrics: any) {
    this.io.to('analytics_dashboard').emit('dashboard_metrics_update', {
      ...metrics,
      timestamp: new Date()
    });

    this.io.to('manufacturing_managers').emit('kpi_update', metrics);
  }

  // API Endpoints for notification management
  getNotifications = async (req: Request, res: Response) => {
    try {
      const userId = req.user?.id;
      const { unreadOnly = false, limit = 20, offset = 0 } = req.query;

      const cacheKey = `notifications:${userId}:${unreadOnly}:${limit}:${offset}`;
      const cached = await this.redis.get(cacheKey);
      
      if (cached) {
        return res.json({
          success: true,
          data: JSON.parse(cached),
          cached: true
        });
      }

      // Get notifications from database or Redis store
      const notifications = await this.getStoredNotifications(
        userId!,
        unreadOnly === 'true',
        parseInt(limit as string),
        parseInt(offset as string)
      );

      // Cache for 5 minutes
      await this.redis.setEx(cacheKey, 300, JSON.stringify(notifications));

      res.json({
        success: true,
        data: notifications
      });
    } catch (error) {
      logger.error('Get notifications error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get notifications'
      });
    }
  };

  markAllAsRead = async (req: Request, res: Response) => {
    try {
      const userId = req.user?.id;
      
      await this.markAllNotificationsAsRead(userId!);
      
      this.io.to(`user_${userId}`).emit('all_notifications_read');

      res.json({
        success: true,
        message: 'All notifications marked as read'
      });
    } catch (error) {
      logger.error('Mark all as read error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to mark notifications as read'
      });
    }
  };

  // Helper methods
  private async storeNotification(notification: NotificationData) {
    const key = `notification:${notification.id}`;
    await this.redis.setEx(key, 86400 * 7, JSON.stringify(notification)); // 7 days TTL

    // Add to user's notification list if specific user
    if (notification.userId) {
      await this.redis.lPush(`user_notifications:${notification.userId}`, notification.id);
      await this.redis.expire(`user_notifications:${notification.userId}`, 86400 * 7);
    }

    // Add to role-based notification lists
    if (notification.userRole) {
      for (const role of notification.userRole) {
        await this.redis.lPush(`role_notifications:${role}`, notification.id);
        await this.redis.expire(`role_notifications:${role}`, 86400 * 7);
      }
    }
  }

  private async sendPendingNotifications(userId: string, socket: any) {
    const notifications = await this.getStoredNotifications(userId, true, 10);
    
    for (const notification of notifications) {
      socket.emit('notification', notification);
    }
  }

  private async getStoredNotifications(
    userId: string, 
    unreadOnly: boolean, 
    limit: number, 
    offset: number = 0
  ): Promise<NotificationData[]> {
    const userNotifications = await this.redis.lRange(`user_notifications:${userId}`, offset, offset + limit - 1);
    
    const notifications: NotificationData[] = [];
    
    for (const notificationId of userNotifications) {
      const notificationData = await this.redis.get(`notification:${notificationId}`);
      if (notificationData) {
        const notification = JSON.parse(notificationData) as NotificationData;
        if (!unreadOnly || !notification.readAt) {
          notifications.push(notification);
        }
      }
    }

    return notifications.slice(0, limit);
  }

  private async markNotificationAsRead(notificationId: string, userId: string) {
    const key = `notification:${notificationId}`;
    const notificationData = await this.redis.get(key);
    
    if (notificationData) {
      const notification = JSON.parse(notificationData) as NotificationData;
      notification.readAt = new Date();
      
      await this.redis.setEx(key, 86400 * 7, JSON.stringify(notification));
    }
  }

  private async markAllNotificationsAsRead(userId: string) {
    const userNotifications = await this.redis.lRange(`user_notifications:${userId}`, 0, -1);
    
    for (const notificationId of userNotifications) {
      await this.markNotificationAsRead(notificationId, userId);
    }
  }

  // System health monitoring
  getSystemHealth = async (req: Request, res: Response) => {
    try {
      const health = {
        socketConnections: this.io.engine.clientsCount,
        redisConnected: this.redis.isReady,
        uptime: process.uptime(),
        memoryUsage: process.memoryUsage(),
        timestamp: new Date()
      };

      res.json({
        success: true,
        data: health
      });
    } catch (error) {
      logger.error('Get system health error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get system health'
      });
    }
  };
}