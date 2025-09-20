import axios from 'axios';

interface NotificationPayload {
  type: 'inventory' | 'stock_movement' | 'alert' | 'low_stock' | 'out_of_stock' | 'restock';
  title: string;
  message: string;
  data?: any;
  priority: 'low' | 'medium' | 'high' | 'critical';
  userId?: string;
  roles?: string[];
  source: 'inventory-service';
}

class NotificationService {
  private notificationServiceUrl: string;
  
  constructor() {
    this.notificationServiceUrl = process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3006';
  }

  // Send notification to all connected clients
  async sendNotification(payload: NotificationPayload) {
    try {
      const response = await axios.post(`${this.notificationServiceUrl}/api/notifications/send`, {
        ...payload,
        timestamp: new Date().toISOString(),
        source: 'inventory-service'
      });
      
      console.log(`[INFO] Notification sent successfully:`, payload.title);
      return response.data;
    } catch (error) {
      console.error(`[ERROR] Failed to send notification:`, error);
      // Don't throw error to avoid breaking inventory operations
      return null;
    }
  }

  // Send role-specific notification
  async sendRoleNotification(roles: string[], payload: Omit<NotificationPayload, 'roles'>) {
    return this.sendNotification({
      ...payload,
      roles
    });
  }

  // Send low stock alert
  async sendLowStockAlert(productName: string, currentStock: number, minStock: number, productId: string) {
    return this.sendNotification({
      type: 'low_stock',
      title: '⚠️ Low Stock Alert',
      message: `${productName} is running low. Current: ${currentStock}, Minimum: ${minStock}`,
      data: {
        productId,
        productName,
        currentStock,
        minStock,
        alertType: 'low_stock'
      },
      priority: 'high',
      roles: ['manufacturing_manager', 'inventory_manager', 'operator'],
      source: 'inventory-service'
    });
  }

  // Send out of stock alert
  async sendOutOfStockAlert(productName: string, productId: string) {
    return this.sendNotification({
      type: 'out_of_stock',
      title: '🚨 Out of Stock - Critical',
      message: `${productName} is completely out of stock. Immediate action required!`,
      data: {
        productId,
        productName,
        currentStock: 0,
        alertType: 'out_of_stock'
      },
      priority: 'critical',
      roles: ['manufacturing_manager', 'inventory_manager', 'procurement_manager'],
      source: 'inventory-service'
    });
  }

  // Send stock movement notification
  async sendStockMovementNotification(
    productName: string, 
    movementType: string, 
    quantity: number, 
    unit: string,
    location?: string
  ) {
    const typeEmojis = {
      'in': '📦',
      'out': '📤',
      'transfer': '🔄',
      'adjustment': '⚖️'
    };

    return this.sendNotification({
      type: 'stock_movement',
      title: `${typeEmojis[movementType as keyof typeof typeEmojis] || '📊'} Stock Movement`,
      message: `${productName}: ${movementType.toUpperCase()} ${quantity} ${unit}${location ? ` at ${location}` : ''}`,
      data: {
        productName,
        movementType,
        quantity,
        unit,
        location
      },
      priority: 'medium',
      roles: ['inventory_manager', 'operator'],
      source: 'inventory-service'
    });
  }

  // Send restock recommendation
  async sendRestockRecommendation(productName: string, recommendedQuantity: number, unit: string, productId: string) {
    return this.sendNotification({
      type: 'restock',
      title: '💡 Restock Recommendation',
      message: `Consider restocking ${productName}. Recommended quantity: ${recommendedQuantity} ${unit}`,
      data: {
        productId,
        productName,
        recommendedQuantity,
        unit,
        alertType: 'restock_recommendation'
      },
      priority: 'medium',
      roles: ['procurement_manager', 'inventory_manager'],
      source: 'inventory-service'
    });
  }

  // Send inventory update notification
  async sendInventoryUpdateNotification(productName: string, oldQuantity: number, newQuantity: number, unit: string) {
    const change = newQuantity - oldQuantity;
    const changeType = change > 0 ? 'increased' : 'decreased';
    const emoji = change > 0 ? '📈' : '📉';

    return this.sendNotification({
      type: 'inventory',
      title: `${emoji} Inventory Updated`,
      message: `${productName} ${changeType} from ${oldQuantity} to ${newQuantity} ${unit}`,
      data: {
        productName,
        oldQuantity,
        newQuantity,
        change,
        unit
      },
      priority: 'low',
      roles: ['inventory_manager'],
      source: 'inventory-service'
    });
  }

  // Send bulk alert for multiple low stock items
  async sendBulkLowStockAlert(lowStockItems: Array<{productName: string, currentStock: number, minStock: number}>) {
    return this.sendNotification({
      type: 'alert',
      title: '⚠️ Multiple Low Stock Items',
      message: `${lowStockItems.length} items are below minimum stock levels`,
      data: {
        items: lowStockItems,
        count: lowStockItems.length,
        alertType: 'bulk_low_stock'
      },
      priority: 'high',
      roles: ['manufacturing_manager', 'inventory_manager'],
      source: 'inventory-service'
    });
  }

  // Test notification connection
  async testConnection() {
    try {
      const response = await axios.get(`${this.notificationServiceUrl}/health`);
      console.log(`[INFO] Notification service connection test successful`);
      return response.data;
    } catch (error) {
      console.error(`[ERROR] Notification service connection failed:`, error);
      return null;
    }
  }
}

export const notificationService = new NotificationService();