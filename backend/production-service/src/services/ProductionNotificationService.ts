import axios from 'axios';

interface ProductionNotificationPayload {
  type: 'production' | 'work_order' | 'quality' | 'equipment' | 'alert' | 'completion';
  title: string;
  message: string;
  data?: any;
  priority: 'low' | 'medium' | 'high' | 'critical';
  userId?: string;
  roles?: string[];
  source: 'production-service';
}

class ProductionNotificationService {
  private notificationServiceUrl: string;
  
  constructor() {
    this.notificationServiceUrl = process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3006';
  }

  // Send notification to all connected clients
  async sendNotification(payload: ProductionNotificationPayload) {
    try {
      const response = await axios.post(`${this.notificationServiceUrl}/api/notifications/send`, {
        ...payload,
        timestamp: new Date().toISOString(),
        source: 'production-service'
      });
      
      console.log(`[INFO] Production notification sent:`, payload.title);
      return response.data;
    } catch (error) {
      console.error(`[ERROR] Failed to send production notification:`, error);
      return null;
    }
  }

  // Send work order started notification
  async sendWorkOrderStarted(workOrderNumber: string, operationName: string, operatorName: string) {
    return this.sendNotification({
      type: 'work_order',
      title: '▶️ Work Order Started',
      message: `${workOrderNumber} - ${operationName} started by ${operatorName}`,
      data: {
        workOrderNumber,
        operationName,
        operatorName,
        action: 'started'
      },
      priority: 'medium',
      roles: ['manufacturing_manager', 'production_supervisor', 'operator'],
      source: 'production-service'
    });
  }

  // Send work order completed notification
  async sendWorkOrderCompleted(workOrderNumber: string, operationName: string, actualQuantity: number, unit: string) {
    return this.sendNotification({
      type: 'work_order',
      title: '✅ Work Order Completed',
      message: `${workOrderNumber} - ${operationName} completed. Produced: ${actualQuantity} ${unit}`,
      data: {
        workOrderNumber,
        operationName,
        actualQuantity,
        unit,
        action: 'completed'
      },
      priority: 'medium',
      roles: ['manufacturing_manager', 'production_supervisor', 'quality_controller'],
      source: 'production-service'
    });
  }

  // Send equipment failure alert
  async sendEquipmentAlert(workCenterName: string, alertMessage: string, severity: 'low' | 'medium' | 'high' | 'critical') {
    return this.sendNotification({
      type: 'equipment',
      title: '🚨 Equipment Alert',
      message: `${workCenterName}: ${alertMessage}`,
      data: {
        workCenterName,
        alertMessage,
        alertType: 'equipment_failure'
      },
      priority: severity,
      roles: ['manufacturing_manager', 'maintenance_technician', 'production_supervisor'],
      source: 'production-service'
    });
  }

  // Send quality check failure notification
  async sendQualityFailure(workOrderNumber: string, productName: string, failureReason: string) {
    return this.sendNotification({
      type: 'quality',
      title: '❌ Quality Check Failed',
      message: `${workOrderNumber} - ${productName}: ${failureReason}`,
      data: {
        workOrderNumber,
        productName,
        failureReason,
        action: 'quality_failure'
      },
      priority: 'high',
      roles: ['manufacturing_manager', 'quality_controller', 'production_supervisor'],
      source: 'production-service'
    });
  }

  // Send quality check passed notification
  async sendQualityPassed(workOrderNumber: string, productName: string, batchNumber?: string) {
    return this.sendNotification({
      type: 'quality',
      title: '✅ Quality Check Passed',
      message: `${workOrderNumber} - ${productName} passed quality inspection${batchNumber ? ` (Batch: ${batchNumber})` : ''}`,
      data: {
        workOrderNumber,
        productName,
        batchNumber,
        action: 'quality_passed'
      },
      priority: 'low',
      roles: ['quality_controller', 'manufacturing_manager'],
      source: 'production-service'
    });
  }

  // Send production delay alert
  async sendProductionDelay(workOrderNumber: string, delayMinutes: number, reason: string) {
    return this.sendNotification({
      type: 'alert',
      title: '⏰ Production Delay',
      message: `${workOrderNumber} delayed by ${delayMinutes} minutes: ${reason}`,
      data: {
        workOrderNumber,
        delayMinutes,
        reason,
        alertType: 'production_delay'
      },
      priority: delayMinutes > 60 ? 'high' : 'medium',
      roles: ['manufacturing_manager', 'production_supervisor'],
      source: 'production-service'
    });
  }

  // Send work center efficiency alert
  async sendEfficiencyAlert(workCenterName: string, currentEfficiency: number, targetEfficiency: number) {
    const efficiencyDiff = targetEfficiency - currentEfficiency;
    return this.sendNotification({
      type: 'alert',
      title: '📊 Efficiency Alert',
      message: `${workCenterName} efficiency at ${currentEfficiency}% (${efficiencyDiff}% below target)`,
      data: {
        workCenterName,
        currentEfficiency,
        targetEfficiency,
        efficiencyDiff,
        alertType: 'efficiency_low'
      },
      priority: efficiencyDiff > 15 ? 'high' : 'medium',
      roles: ['manufacturing_manager', 'production_supervisor', 'operator'],
      source: 'production-service'
    });
  }

  // Send material shortage notification
  async sendMaterialShortage(workOrderNumber: string, materialName: string, requiredQuantity: number, availableQuantity: number) {
    return this.sendNotification({
      type: 'alert',
      title: '📦 Material Shortage',
      message: `${workOrderNumber} - Insufficient ${materialName}. Need: ${requiredQuantity}, Available: ${availableQuantity}`,
      data: {
        workOrderNumber,
        materialName,
        requiredQuantity,
        availableQuantity,
        shortage: requiredQuantity - availableQuantity,
        alertType: 'material_shortage'
      },
      priority: 'high',
      roles: ['manufacturing_manager', 'inventory_manager', 'production_supervisor'],
      source: 'production-service'
    });
  }

  // Send operator needed alert
  async sendOperatorNeeded(workCenterName: string, workOrderNumber: string, skillRequired?: string) {
    return this.sendNotification({
      type: 'alert',
      title: '👷 Operator Needed',
      message: `${workCenterName} requires operator for ${workOrderNumber}${skillRequired ? ` (Skill: ${skillRequired})` : ''}`,
      data: {
        workCenterName,
        workOrderNumber,
        skillRequired,
        alertType: 'operator_needed'
      },
      priority: 'medium',
      roles: ['production_supervisor', 'manufacturing_manager', 'operator'],
      source: 'production-service'
    });
  }

  // Send maintenance scheduled notification
  async sendMaintenanceScheduled(workCenterName: string, scheduledTime: string, estimatedDuration: number) {
    return this.sendNotification({
      type: 'equipment',
      title: '🔧 Maintenance Scheduled',
      message: `${workCenterName} maintenance scheduled for ${scheduledTime} (${estimatedDuration} minutes)`,
      data: {
        workCenterName,
        scheduledTime,
        estimatedDuration,
        action: 'maintenance_scheduled'
      },
      priority: 'low',
      roles: ['maintenance_technician', 'production_supervisor', 'manufacturing_manager'],
      source: 'production-service'
    });
  }

  // Send shift handover notification
  async sendShiftHandover(fromShift: string, toShift: string, activeWorkOrders: number, pendingIssues: number) {
    return this.sendNotification({
      type: 'production',
      title: '🔄 Shift Handover',
      message: `Handover from ${fromShift} to ${toShift}. Active WOs: ${activeWorkOrders}, Pending Issues: ${pendingIssues}`,
      data: {
        fromShift,
        toShift,
        activeWorkOrders,
        pendingIssues,
        action: 'shift_handover'
      },
      priority: pendingIssues > 0 ? 'medium' : 'low',
      roles: ['production_supervisor', 'manufacturing_manager', 'operator'],
      source: 'production-service'
    });
  }

  // Test notification connection
  async testConnection() {
    try {
      const response = await axios.get(`${this.notificationServiceUrl}/health`);
      console.log(`[INFO] Production notification service connection test successful`);
      return response.data;
    } catch (error) {
      console.error(`[ERROR] Production notification service connection failed:`, error);
      return null;
    }
  }
}

export const productionNotificationService = new ProductionNotificationService();