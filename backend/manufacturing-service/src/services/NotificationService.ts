import axios from 'axios';

interface NotificationData {
  type: 'manufacturing_order' | 'work_order' | 'quality' | 'inventory';
  action: 'created' | 'updated' | 'completed' | 'cancelled' | 'delayed' | 'alert';
  title: string;
  message: string;
  data?: any;
  priority?: 'low' | 'medium' | 'high' | 'critical';
}

class NotificationService {
  private baseUrl: string;

  constructor() {
    this.baseUrl = process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3006';
  }

  /**
   * Send notification to all users in a specific role
   */
  async sendToRole(role: string, notification: NotificationData): Promise<void> {
    try {
      await axios.post(`${this.baseUrl}/api/notifications/broadcast`, {
        room: `${role}s`, // manufacturing_managers, shop_floor_operators, etc.
        event: 'notification',
        data: {
          ...notification,
          timestamp: new Date().toISOString(),
          id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
        }
      });
    } catch (error) {
      console.error('Failed to send role notification:', error);
    }
  }

  /**
   * Send notification to specific user
   */
  async sendToUser(userId: string, notification: NotificationData): Promise<void> {
    try {
      await axios.post(`${this.baseUrl}/api/notifications/user`, {
        userId,
        event: 'notification',
        data: {
          ...notification,
          timestamp: new Date().toISOString(),
          id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
        }
      });
    } catch (error) {
      console.error('Failed to send user notification:', error);
    }
  }

  /**
   * Send real-time update to manufacturing order subscribers
   */
  async sendManufacturingOrderUpdate(orderId: string, update: any): Promise<void> {
    try {
      await axios.post(`${this.baseUrl}/api/notifications/broadcast`, {
        room: `manufacturing_order_${orderId}`,
        event: 'manufacturing_order_update',
        data: {
          orderId,
          update,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Failed to send MO update:', error);
    }
  }

  /**
   * Send real-time update to work order subscribers
   */
  async sendWorkOrderUpdate(workOrderId: string, update: any): Promise<void> {
    try {
      await axios.post(`${this.baseUrl}/api/notifications/broadcast`, {
        room: `work_order_${workOrderId}`,
        event: 'work_order_update',
        data: {
          workOrderId,
          update,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Failed to send WO update:', error);
    }
  }

  /**
   * Send production delay alert
   */
  async sendProductionDelayAlert(orderId: string, delay: { reason: string; estimatedDelay: number }): Promise<void> {
    const notification: NotificationData = {
      type: 'manufacturing_order',
      action: 'delayed',
      title: 'Production Delay Alert',
      message: `Manufacturing Order ${orderId} is delayed: ${delay.reason}`,
      data: { orderId, delay },
      priority: 'high'
    };

    // Notify manufacturing managers
    await this.sendToRole('manufacturing_manager', notification);
    
    // Send real-time update to MO subscribers
    await this.sendManufacturingOrderUpdate(orderId, {
      type: 'delay_alert',
      delay
    });
  }

  /**
   * Send quality alert
   */
  async sendQualityAlert(orderId: string, qualityIssue: { type: string; description: string }): Promise<void> {
    const notification: NotificationData = {
      type: 'quality',
      action: 'alert',
      title: 'Quality Alert',
      message: `Quality issue detected in MO ${orderId}: ${qualityIssue.description}`,
      data: { orderId, qualityIssue },
      priority: 'critical'
    };

    // Notify quality controllers and manufacturing managers
    await this.sendToRole('quality_controller', notification);
    await this.sendToRole('manufacturing_manager', notification);
  }

  /**
   * Send work order completion notification
   */
  async sendWorkOrderCompletion(workOrderId: string, operatorId: string, manufacturingOrderId: string): Promise<void> {
    const notification: NotificationData = {
      type: 'work_order',
      action: 'completed',
      title: 'Work Order Completed',
      message: `Work Order ${workOrderId} has been completed`,
      data: { workOrderId, operatorId, manufacturingOrderId },
      priority: 'medium'
    };

    // Notify manufacturing managers
    await this.sendToRole('manufacturing_manager', notification);
    
    // Send real-time update
    await this.sendWorkOrderUpdate(workOrderId, {
      type: 'status_change',
      status: 'completed',
      completedBy: operatorId,
      completedAt: new Date().toISOString()
    });
  }

  /**
   * Send inventory shortage alert
   */
  async sendInventoryShortageAlert(productId: string, currentStock: number, requiredStock: number): Promise<void> {
    const notification: NotificationData = {
      type: 'inventory',
      action: 'alert',
      title: 'Inventory Shortage',
      message: `Low stock alert: Product ${productId} has ${currentStock} units, ${requiredStock} required`,
      data: { productId, currentStock, requiredStock },
      priority: 'high'
    };

    // Notify inventory managers and manufacturing managers
    await this.sendToRole('inventory_manager', notification);
    await this.sendToRole('manufacturing_manager', notification);
  }

  /**
   * Send dashboard metric updates
   */
  async sendDashboardUpdate(metrics: any): Promise<void> {
    try {
      await axios.post(`${this.baseUrl}/api/notifications/broadcast`, {
        room: 'manufacturing_managers',
        event: 'dashboard_update',
        data: {
          metrics,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Failed to send dashboard update:', error);
    }
  }
}

export const notificationService = new NotificationService();