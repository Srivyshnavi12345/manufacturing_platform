import { notificationService } from './NotificationService';

export interface InventoryItem {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  category: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  totalValue: number;
  location: string;
  minStockLevel: number;
  maxStockLevel: number;
  status: 'in_stock' | 'low_stock' | 'out_of_stock' | 'overstocked';
  lastUpdated: string;
  supplier?: string;
  expiryDate?: string;
}

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  type: 'in' | 'out' | 'transfer' | 'adjustment';
  quantity: number;
  unit: string;
  fromLocation?: string;
  toLocation?: string;
  reason: string;
  reference?: string;
  userId: string;
  timestamp: string;
  unitPrice?: number;
  totalValue?: number;
}

export interface StockAlert {
  id: string;
  type: 'low_stock' | 'out_of_stock' | 'expiring_soon' | 'overstock';
  productId: string;
  productName: string;
  currentStock: number;
  threshold: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  createdAt: string;
  acknowledged: boolean;
}

export interface Warehouse {
  id: string;
  name: string;
  location: string;
  type: 'main' | 'raw_materials' | 'finished_goods' | 'wip';
  capacity: number;
  utilization: number;
  manager: string;
  status: 'active' | 'inactive' | 'maintenance';
}

class MockInventoryService {
  private inventory: InventoryItem[] = [
    {
      id: 'inv-1',
      productId: 'prod-1',
      productName: 'Steel Rod 10mm',
      sku: 'STL-ROD-10',
      category: 'Raw Materials',
      quantity: 450,
      unit: 'meters',
      unitPrice: 12.50,
      totalValue: 5625,
      location: 'Warehouse A - Bay 1',
      minStockLevel: 200,
      maxStockLevel: 1000,
      status: 'in_stock',
      lastUpdated: '2025-09-20T14:30:00Z',
      supplier: 'Steel Corp Ltd',
      expiryDate: '2026-09-20'
    },
    {
      id: 'inv-2',
      productId: 'prod-2',
      productName: 'Aluminum Sheet 2mm',
      sku: 'ALU-SHT-2',
      category: 'Raw Materials',
      quantity: 85,
      unit: 'sheets',
      unitPrice: 45.00,
      totalValue: 3825,
      location: 'Warehouse A - Bay 2',
      minStockLevel: 100,
      maxStockLevel: 500,
      status: 'low_stock',
      lastUpdated: '2025-09-20T12:15:00Z',
      supplier: 'Aluminum Pro',
      expiryDate: '2027-01-15'
    },
    {
      id: 'inv-3',
      productId: 'prod-3',
      productName: 'Hydraulic Oil',
      sku: 'HYD-OIL-20L',
      category: 'Consumables',
      quantity: 0,
      unit: 'liters',
      unitPrice: 8.75,
      totalValue: 0,
      location: 'Warehouse B - Chemical Storage',
      minStockLevel: 50,
      maxStockLevel: 300,
      status: 'out_of_stock',
      lastUpdated: '2025-09-19T16:45:00Z',
      supplier: 'Fluid Dynamics Inc',
      expiryDate: '2025-12-31'
    },
    {
      id: 'inv-4',
      productId: 'prod-4',
      productName: 'Widget A - Finished',
      sku: 'WDG-A-FIN',
      category: 'Finished Goods',
      quantity: 1250,
      unit: 'pieces',
      unitPrice: 125.00,
      totalValue: 156250,
      location: 'Warehouse C - Finished Goods',
      minStockLevel: 500,
      maxStockLevel: 2000,
      status: 'in_stock',
      lastUpdated: '2025-09-20T18:00:00Z'
    },
    {
      id: 'inv-5',
      productId: 'prod-5',
      productName: 'Bearing Set 608',
      sku: 'BRG-608-SET',
      category: 'Components',
      quantity: 1850,
      unit: 'sets',
      unitPrice: 15.25,
      totalValue: 28212.50,
      location: 'Warehouse A - Bay 3',
      minStockLevel: 500,
      maxStockLevel: 1500,
      status: 'overstocked',
      lastUpdated: '2025-09-20T10:20:00Z',
      supplier: 'Precision Bearings Co'
    }
  ];

  private stockMovements: StockMovement[] = [
    {
      id: 'mov-1',
      productId: 'prod-1',
      productName: 'Steel Rod 10mm',
      type: 'in',
      quantity: 200,
      unit: 'meters',
      toLocation: 'Warehouse A - Bay 1',
      reason: 'Purchase order received',
      reference: 'PO-2025-089',
      userId: 'user-1',
      timestamp: '2025-09-20T14:30:00Z',
      unitPrice: 12.50,
      totalValue: 2500
    },
    {
      id: 'mov-2',
      productId: 'prod-2',
      productName: 'Aluminum Sheet 2mm',
      type: 'out',
      quantity: 25,
      unit: 'sheets',
      fromLocation: 'Warehouse A - Bay 2',
      reason: 'Manufacturing order consumption',
      reference: 'MO-2025-001',
      userId: 'operator-1',
      timestamp: '2025-09-20T12:15:00Z',
      unitPrice: 45.00,
      totalValue: 1125
    },
    {
      id: 'mov-3',
      productId: 'prod-3',
      productName: 'Hydraulic Oil',
      type: 'out',
      quantity: 75,
      unit: 'liters',
      fromLocation: 'Warehouse B - Chemical Storage',
      reason: 'Machine maintenance',
      reference: 'MAINT-2025-045',
      userId: 'maintenance-1',
      timestamp: '2025-09-19T16:45:00Z',
      unitPrice: 8.75,
      totalValue: 656.25
    }
  ];

  private alerts: StockAlert[] = [
    {
      id: 'alert-1',
      type: 'low_stock',
      productId: 'prod-2',
      productName: 'Aluminum Sheet 2mm',
      currentStock: 85,
      threshold: 100,
      severity: 'medium',
      message: 'Stock level below minimum threshold. Reorder recommended.',
      createdAt: '2025-09-20T12:20:00Z',
      acknowledged: false
    },
    {
      id: 'alert-2',
      type: 'out_of_stock',
      productId: 'prod-3',
      productName: 'Hydraulic Oil',
      currentStock: 0,
      threshold: 50,
      severity: 'critical',
      message: 'Product completely out of stock. Immediate reorder required.',
      createdAt: '2025-09-19T16:50:00Z',
      acknowledged: false
    },
    {
      id: 'alert-3',
      type: 'expiring_soon',
      productId: 'prod-3',
      productName: 'Hydraulic Oil',
      currentStock: 0,
      threshold: 90,
      severity: 'high',
      message: 'Product expires in 3 months. Plan usage or disposal.',
      createdAt: '2025-09-20T08:00:00Z',
      acknowledged: false
    }
  ];

  private warehouses: Warehouse[] = [
    {
      id: 'wh-1',
      name: 'Main Warehouse A',
      location: 'Building A, Floor 1',
      type: 'main',
      capacity: 10000,
      utilization: 6750,
      manager: 'John Smith',
      status: 'active'
    },
    {
      id: 'wh-2',
      name: 'Raw Materials Storage',
      location: 'Building A, Floor 2',
      type: 'raw_materials',
      capacity: 5000,
      utilization: 3200,
      manager: 'Sarah Johnson',
      status: 'active'
    },
    {
      id: 'wh-3',
      name: 'Finished Goods Warehouse',
      location: 'Building C, Floor 1',
      type: 'finished_goods',
      capacity: 8000,
      utilization: 4500,
      manager: 'Mike Wilson',
      status: 'active'
    }
  ];

  async getInventoryItems(filters: any = {}): Promise<{ success: boolean; data: InventoryItem[] }> {
    let filteredInventory = [...this.inventory];

    if (filters.category) {
      filteredInventory = filteredInventory.filter(item => 
        item.category.toLowerCase().includes(filters.category.toLowerCase())
      );
    }

    if (filters.status) {
      filteredInventory = filteredInventory.filter(item => item.status === filters.status);
    }

    if (filters.location) {
      filteredInventory = filteredInventory.filter(item => 
        item.location.toLowerCase().includes(filters.location.toLowerCase())
      );
    }

    return { success: true, data: filteredInventory };
  }

  async getInventoryItem(id: string): Promise<{ success: boolean; data?: InventoryItem; error?: string }> {
    const item = this.inventory.find(item => item.id === id);
    if (!item) {
      return { success: false, error: 'Inventory item not found' };
    }
    return { success: true, data: item };
  }

  async updateStock(id: string, updates: Partial<InventoryItem>, userId: string): Promise<{ success: boolean; data?: InventoryItem; error?: string }> {
    const itemIndex = this.inventory.findIndex(item => item.id === id);
    if (itemIndex === -1) {
      return { success: false, error: 'Inventory item not found' };
    }

    const oldQuantity = this.inventory[itemIndex].quantity;
    this.inventory[itemIndex] = {
      ...this.inventory[itemIndex],
      ...updates,
      lastUpdated: new Date().toISOString()
    };

    // Update stock status based on quantity
    const item = this.inventory[itemIndex];
    if (item.quantity === 0) {
      item.status = 'out_of_stock';
    } else if (item.quantity < item.minStockLevel) {
      item.status = 'low_stock';
    } else if (item.quantity > item.maxStockLevel) {
      item.status = 'overstocked';
    } else {
      item.status = 'in_stock';
    }

    // Recalculate total value
    item.totalValue = item.quantity * item.unitPrice;

    // Create stock movement record if quantity changed
    if (updates.quantity !== undefined && updates.quantity !== oldQuantity) {
      const movement: StockMovement = {
        id: `mov-${Date.now()}`,
        productId: item.productId,
        productName: item.productName,
        type: 'adjustment',
        quantity: Math.abs(updates.quantity - oldQuantity),
        unit: item.unit,
        reason: 'Stock adjustment',
        userId,
        timestamp: new Date().toISOString(),
        unitPrice: item.unitPrice,
        totalValue: Math.abs(updates.quantity - oldQuantity) * item.unitPrice
      };

      this.stockMovements.unshift(movement);

      // Send notification for inventory update
      await notificationService.sendInventoryUpdateNotification(
        item.productName,
        oldQuantity,
        updates.quantity,
        item.unit
      );
    }

    // Send alerts based on new stock status
    if (item.status === 'out_of_stock') {
      await notificationService.sendOutOfStockAlert(item.productName, item.productId);
    } else if (item.status === 'low_stock') {
      await notificationService.sendLowStockAlert(
        item.productName,
        item.quantity,
        item.minStockLevel,
        item.productId
      );
    }

    return { success: true, data: this.inventory[itemIndex] };
  }

  async getStockMovements(filters: any = {}): Promise<{ success: boolean; data: StockMovement[] }> {
    let movements = [...this.stockMovements];

    if (filters.productId) {
      movements = movements.filter(mov => mov.productId === filters.productId);
    }

    if (filters.type) {
      movements = movements.filter(mov => mov.type === filters.type);
    }

    if (filters.startDate) {
      movements = movements.filter(mov => mov.timestamp >= filters.startDate);
    }

    if (filters.endDate) {
      movements = movements.filter(mov => mov.timestamp <= filters.endDate);
    }

    return { success: true, data: movements };
  }

  async createStockMovement(movement: Omit<StockMovement, 'id' | 'timestamp'>): Promise<{ success: boolean; data: StockMovement }> {
    const newMovement: StockMovement = {
      ...movement,
      id: `mov-${Date.now()}`,
      timestamp: new Date().toISOString()
    };

    this.stockMovements.unshift(newMovement);

    // Update inventory based on movement
    const itemIndex = this.inventory.findIndex(item => item.productId === movement.productId);
    if (itemIndex !== -1) {
      const item = this.inventory[itemIndex];
      
      if (movement.type === 'in') {
        item.quantity += movement.quantity;
      } else if (movement.type === 'out') {
        item.quantity = Math.max(0, item.quantity - movement.quantity);
      }

      // Update status and total value
      if (item.quantity === 0) {
        item.status = 'out_of_stock';
      } else if (item.quantity < item.minStockLevel) {
        item.status = 'low_stock';
      } else {
        item.status = 'in_stock';
      }
      
      item.totalValue = item.quantity * item.unitPrice;
      item.lastUpdated = new Date().toISOString();

      // Send notifications for stock alerts
      if (item.status === 'out_of_stock') {
        await notificationService.sendOutOfStockAlert(item.productName, item.productId);
      } else if (item.status === 'low_stock') {
        await notificationService.sendLowStockAlert(
          item.productName,
          item.quantity,
          item.minStockLevel,
          item.productId
        );
      }
    }

    // Send stock movement notification
    await notificationService.sendStockMovementNotification(
      newMovement.productName,
      newMovement.type,
      newMovement.quantity,
      newMovement.unit,
      newMovement.toLocation || newMovement.fromLocation
    );

    return { success: true, data: newMovement };
  }

  async getStockAlerts(): Promise<{ success: boolean; data: StockAlert[] }> {
    return { success: true, data: this.alerts };
  }

  async acknowledgeAlert(alertId: string, userId: string): Promise<{ success: boolean; data?: StockAlert; error?: string }> {
    const alertIndex = this.alerts.findIndex(alert => alert.id === alertId);
    if (alertIndex === -1) {
      return { success: false, error: 'Alert not found' };
    }

    this.alerts[alertIndex].acknowledged = true;
    return { success: true, data: this.alerts[alertIndex] };
  }

  async getWarehouses(): Promise<{ success: boolean; data: Warehouse[] }> {
    return { success: true, data: this.warehouses };
  }

  async getInventoryAnalytics(): Promise<{ success: boolean; data: any }> {
    const totalItems = this.inventory.length;
    const totalValue = this.inventory.reduce((sum, item) => sum + item.totalValue, 0);
    const lowStockItems = this.inventory.filter(item => item.status === 'low_stock').length;
    const outOfStockItems = this.inventory.filter(item => item.status === 'out_of_stock').length;
    const overstockedItems = this.inventory.filter(item => item.status === 'overstocked').length;

    const categoryBreakdown = this.inventory.reduce((acc, item) => {
      acc[item.category] = (acc[item.category] || 0) + item.totalValue;
      return acc;
    }, {} as Record<string, number>);

    return {
      success: true,
      data: {
        totalItems,
        totalValue,
        lowStockItems,
        outOfStockItems,
        overstockedItems,
        categoryBreakdown,
        topValueItems: this.inventory
          .sort((a, b) => b.totalValue - a.totalValue)
          .slice(0, 5),
        recentMovements: this.stockMovements.slice(0, 10)
      }
    };
  }
}

export const mockInventoryService = new MockInventoryService();