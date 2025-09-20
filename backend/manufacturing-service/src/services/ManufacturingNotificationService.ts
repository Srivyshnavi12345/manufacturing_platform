import axios from 'axios';

interface ManufacturingNotificationPayload {
  type: 'manufacturing' | 'mo_created' | 'mo_started' | 'mo_completed' | 'mo_cancelled' | 'material_request' | 'capacity_alert';
  title: string;
  message: string;
  data?: any;
  priority: 'low' | 'medium' | 'high' | 'critical';
  userId?: string;
  roles?: string[];
  source: 'manufacturing-service';
}

class ManufacturingNotificationService {
  private notificationServiceUrl: string;
  
  constructor() {
    this.notificationServiceUrl = process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3006';
  }

  // Send notification to all connected clients
  async sendNotification(payload: ManufacturingNotificationPayload) {
    try {
      const response = await axios.post(`${this.notificationServiceUrl}/api/notifications/send`, {
        ...payload,
        timestamp: new Date().toISOString(),
        source: 'manufacturing-service'
      });
      
      console.log(`[INFO] Manufacturing notification sent:`, payload.title);
      return response.data;
    } catch (error) {
      console.error(`[ERROR] Failed to send manufacturing notification:`, error);
      return null;
    }
  }

  // Send manufacturing order created notification
  async sendMoCreated(moNumber: string, productName: string, quantity: number, priority: string) {
    return this.sendNotification({
      type: 'mo_created',
      title: '📋 Manufacturing Order Created',
      message: `${moNumber} - ${productName} (Qty: ${quantity}) - Priority: ${priority}`,
      data: {
        moNumber,
        productName,
        quantity,
        priority,
        action: 'created'
      },
      priority: priority === 'urgent' ? 'high' : 'medium',
      roles: ['manufacturing_manager', 'production_supervisor', 'production_planner'],
      source: 'manufacturing-service'
    });
  }

  // Send manufacturing order started notification
  async sendMoStarted(moNumber: string, productName: string, expectedCompletionDate: string) {
    return this.sendNotification({
      type: 'mo_started',
      title: '▶️ Manufacturing Order Started',
      message: `${moNumber} - ${productName} production started. Expected completion: ${new Date(expectedCompletionDate).toLocaleDateString()}`,
      data: {
        moNumber,
        productName,
        expectedCompletionDate,
        action: 'started'
      },
      priority: 'medium',
      roles: ['manufacturing_manager', 'production_supervisor'],
      source: 'manufacturing-service'
    });
  }

  // Send manufacturing order completed notification
  async sendMoCompleted(moNumber: string, productName: string, actualQuantity: number, plannedQuantity: number) {
    const completionRate = (actualQuantity / plannedQuantity) * 100;
    return this.sendNotification({
      type: 'mo_completed',
      title: '✅ Manufacturing Order Completed',
      message: `${moNumber} - ${productName} completed. Produced: ${actualQuantity}/${plannedQuantity} (${completionRate.toFixed(1)}%)`,
      data: {
        moNumber,
        productName,
        actualQuantity,
        plannedQuantity,
        completionRate,
        action: 'completed'
      },
      priority: completionRate < 95 ? 'medium' : 'low',
      roles: ['manufacturing_manager', 'production_supervisor', 'quality_controller'],
      source: 'manufacturing-service'
    });
  }

  // Send manufacturing order cancelled notification
  async sendMoCancelled(moNumber: string, productName: string, reason: string) {
    return this.sendNotification({
      type: 'mo_cancelled',
      title: '❌ Manufacturing Order Cancelled',
      message: `${moNumber} - ${productName} cancelled. Reason: ${reason}`,
      data: {
        moNumber,
        productName,
        reason,
        action: 'cancelled'
      },
      priority: 'high',
      roles: ['manufacturing_manager', 'production_supervisor', 'production_planner'],
      source: 'manufacturing-service'
    });
  }

  // Send material request notification
  async sendMaterialRequest(moNumber: string, materialName: string, requiredQuantity: number, requestedBy: string) {
    return this.sendNotification({
      type: 'material_request',
      title: '📦 Material Request',
      message: `${moNumber} requires ${requiredQuantity} units of ${materialName}`,
      data: {
        moNumber,
        materialName,
        requiredQuantity,
        requestedBy,
        action: 'material_request'
      },
      priority: 'medium',
      roles: ['inventory_manager', 'production_supervisor', 'procurement_manager'],
      source: 'manufacturing-service'
    });
  }

  // Send capacity shortage alert
  async sendCapacityAlert(workCenter: string, requiredCapacity: number, availableCapacity: number, moNumber: string) {
    const shortfall = requiredCapacity - availableCapacity;
    return this.sendNotification({
      type: 'capacity_alert',
      title: '⚠️ Capacity Shortage',
      message: `${workCenter} capacity shortage: Need ${requiredCapacity}, Available ${availableCapacity} (${moNumber})`,
      data: {
        workCenter,
        requiredCapacity,
        availableCapacity,
        shortfall,
        moNumber,
        alertType: 'capacity_shortage'
      },
      priority: 'high',
      roles: ['manufacturing_manager', 'production_supervisor', 'production_planner'],
      source: 'manufacturing-service'
    });
  }

  // Send BOM update notification
  async sendBomUpdate(productName: string, bomVersion: string, updatedBy: string) {
    return this.sendNotification({
      type: 'manufacturing',
      title: '📝 BOM Updated',
      message: `${productName} BOM updated to version ${bomVersion} by ${updatedBy}`,
      data: {
        productName,
        bomVersion,
        updatedBy,
        action: 'bom_update'
      },
      priority: 'low',
      roles: ['manufacturing_manager', 'production_planner', 'quality_controller'],
      source: 'manufacturing-service'
    });
  }

  // Send production schedule change notification
  async sendScheduleChange(moNumber: string, originalDate: string, newDate: string, reason: string) {
    return this.sendNotification({
      type: 'manufacturing',
      title: '📅 Schedule Change',
      message: `${moNumber} rescheduled from ${new Date(originalDate).toLocaleDateString()} to ${new Date(newDate).toLocaleDateString()}. Reason: ${reason}`,
      data: {
        moNumber,
        originalDate,
        newDate,
        reason,
        action: 'schedule_change'
      },
      priority: 'medium',
      roles: ['manufacturing_manager', 'production_supervisor', 'production_planner'],
      source: 'manufacturing-service'
    });
  }

  // Send priority change notification
  async sendPriorityChange(moNumber: string, oldPriority: string, newPriority: string, changedBy: string) {
    return this.sendNotification({
      type: 'manufacturing',
      title: '🔄 Priority Change',
      message: `${moNumber} priority changed from ${oldPriority} to ${newPriority} by ${changedBy}`,
      data: {
        moNumber,
        oldPriority,
        newPriority,
        changedBy,
        action: 'priority_change'
      },
      priority: newPriority === 'urgent' ? 'high' : 'medium',
      roles: ['manufacturing_manager', 'production_supervisor'],
      source: 'manufacturing-service'
    });
  }

  // Send lot tracking notification
  async sendLotTracking(moNumber: string, lotNumber: string, productName: string, quantity: number, action: 'created' | 'consumed' | 'moved') {
    const actionIcon = action === 'created' ? '🏭' : action === 'consumed' ? '📤' : '🔄';
    return this.sendNotification({
      type: 'manufacturing',
      title: `${actionIcon} Lot ${action.charAt(0).toUpperCase() + action.slice(1)}`,
      message: `Lot ${lotNumber} - ${productName} (${quantity} units) ${action} for ${moNumber}`,
      data: {
        moNumber,
        lotNumber,
        productName,
        quantity,
        action
      },
      priority: 'low',
      roles: ['quality_controller', 'production_supervisor'],
      source: 'manufacturing-service'
    });
  }

  // Send resource allocation notification
  async sendResourceAllocation(moNumber: string, resourceType: string, resourceName: string, allocatedBy: string) {
    return this.sendNotification({
      type: 'manufacturing',
      title: '🔧 Resource Allocated',
      message: `${resourceType} ${resourceName} allocated to ${moNumber} by ${allocatedBy}`,
      data: {
        moNumber,
        resourceType,
        resourceName,
        allocatedBy,
        action: 'resource_allocation'
      },
      priority: 'low',
      roles: ['production_supervisor', 'resource_manager'],
      source: 'manufacturing-service'
    });
  }

  // Test notification connection
  async testConnection() {
    try {
      const response = await axios.get(`${this.notificationServiceUrl}/health`);
      console.log(`[INFO] Manufacturing notification service connection test successful`);
      return response.data;
    } catch (error) {
      console.error(`[ERROR] Manufacturing notification service connection failed:`, error);
      return null;
    }
  }
}

export const manufacturingNotificationService = new ManufacturingNotificationService();