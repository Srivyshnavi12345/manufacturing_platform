import { 
  WorkOrder, 
  ProductionPlan, 
  WorkCenter, 
  ProductionMetrics, 
  QualityCheck, 
  ProductionAlert, 
  ShiftReport 
} from '../types';
import { productionNotificationService } from './ProductionNotificationService';

class ProductionService {
  private workOrders: WorkOrder[] = [
    {
      id: 'wo-1',
      workOrderNumber: 'WO-2025-001',
      manufacturingOrderId: 'mo-1',
      operationId: 'op-1',
      operationName: 'Machining - Steel Rod Cutting',
      workCenterId: 'wc-1',
      workCenterName: 'CNC Machine 1',
      productId: 'prod-1',
      productName: 'Steel Rod 10mm',
      quantity: 100,
      unit: 'pieces',
      status: 'in_progress',
      priority: 'high',
      scheduledStartDate: '2025-09-21T08:00:00Z',
      scheduledEndDate: '2025-09-21T12:00:00Z',
      actualStartDate: '2025-09-21T08:15:00Z',
      estimatedDuration: 240,
      actualDuration: 180,
      assignedOperator: 'John Smith',
      operatorId: 'op-001',
      progress: 75,
      qualityCheckRequired: true,
      qualityCheckStatus: 'pending',
      notes: 'Material prepped and ready for machining',
      createdAt: '2025-09-20T16:00:00Z',
      updatedAt: '2025-09-21T10:30:00Z'
    },
    {
      id: 'wo-2',
      workOrderNumber: 'WO-2025-002',
      manufacturingOrderId: 'mo-1',
      operationId: 'op-2',
      operationName: 'Assembly - Widget A',
      workCenterId: 'wc-2',
      workCenterName: 'Assembly Line 1',
      productId: 'prod-4',
      productName: 'Widget A - Finished',
      quantity: 50,
      unit: 'pieces',
      status: 'ready',
      priority: 'medium',
      scheduledStartDate: '2025-09-21T13:00:00Z',
      scheduledEndDate: '2025-09-21T17:00:00Z',
      estimatedDuration: 240,
      assignedOperator: 'Sarah Johnson',
      operatorId: 'op-002',
      progress: 0,
      qualityCheckRequired: true,
      notes: 'Waiting for machining operation to complete',
      createdAt: '2025-09-20T16:30:00Z',
      updatedAt: '2025-09-21T07:00:00Z'
    },
    {
      id: 'wo-3',
      workOrderNumber: 'WO-2025-003',
      manufacturingOrderId: 'mo-2',
      operationId: 'op-3',
      operationName: 'Quality Control - Final Inspection',
      workCenterId: 'wc-3',
      workCenterName: 'Quality Station 1',
      productId: 'prod-4',
      productName: 'Widget A - Finished',
      quantity: 25,
      unit: 'pieces',
      status: 'completed',
      priority: 'high',
      scheduledStartDate: '2025-09-20T14:00:00Z',
      scheduledEndDate: '2025-09-20T16:00:00Z',
      actualStartDate: '2025-09-20T14:05:00Z',
      actualEndDate: '2025-09-20T15:45:00Z',
      estimatedDuration: 120,
      actualDuration: 100,
      assignedOperator: 'Mike Wilson',
      operatorId: 'op-003',
      progress: 100,
      qualityCheckRequired: true,
      qualityCheckStatus: 'passed',
      notes: 'All units passed final inspection',
      createdAt: '2025-09-20T12:00:00Z',
      updatedAt: '2025-09-20T15:45:00Z'
    }
  ];

  private productionPlans: ProductionPlan[] = [
    {
      id: 'plan-1',
      planName: 'Week 38 Production Plan',
      startDate: '2025-09-21T00:00:00Z',
      endDate: '2025-09-27T23:59:59Z',
      status: 'in_progress',
      manufacturingOrders: ['mo-1', 'mo-2', 'mo-3'],
      totalWorkOrders: 12,
      completedWorkOrders: 4,
      efficiency: 87.5,
      createdBy: 'Production Manager',
      createdAt: '2025-09-18T10:00:00Z',
      updatedAt: '2025-09-21T08:00:00Z'
    }
  ];

  private workCenters: WorkCenter[] = [
    {
      id: 'wc-1',
      name: 'CNC Machine 1',
      code: 'CNC-001',
      type: 'machining',
      capacity: 8,
      currentLoad: 6,
      efficiency: 92.5,
      status: 'busy',
      location: 'Shop Floor - Bay A',
      operator: 'John Smith',
      operatorId: 'op-001',
      currentWorkOrder: 'wo-1',
      nextWorkOrder: 'wo-4',
      lastMaintenance: '2025-09-15T18:00:00Z',
      specifications: {
        maxWeight: 500,
        maxDimensions: '1000x500x300mm',
        capabilities: ['turning', 'milling', 'drilling']
      }
    },
    {
      id: 'wc-2',
      name: 'Assembly Line 1',
      code: 'ASM-001',
      type: 'assembly',
      capacity: 12,
      currentLoad: 3,
      efficiency: 95.2,
      status: 'available',
      location: 'Shop Floor - Bay B',
      operator: 'Sarah Johnson',
      operatorId: 'op-002',
      nextWorkOrder: 'wo-2',
      lastMaintenance: '2025-09-10T20:00:00Z',
      specifications: {
        capabilities: ['manual_assembly', 'pneumatic_tools', 'testing']
      }
    },
    {
      id: 'wc-3',
      name: 'Quality Station 1',
      code: 'QC-001',
      type: 'quality',
      capacity: 4,
      currentLoad: 1,
      efficiency: 98.8,
      status: 'available',
      location: 'Quality Lab',
      operator: 'Mike Wilson',
      operatorId: 'op-003',
      lastMaintenance: '2025-09-12T16:00:00Z',
      specifications: {
        capabilities: ['dimensional_inspection', 'surface_finish', 'functional_testing']
      }
    }
  ];

  private productionMetrics: ProductionMetrics[] = [
    {
      workCenterId: 'wc-1',
      workCenterName: 'CNC Machine 1',
      date: '2025-09-21',
      shift: 'morning',
      plannedProduction: 100,
      actualProduction: 95,
      efficiency: 95.0,
      downtime: 30,
      qualityRate: 98.9,
      defects: 1,
      rework: 0,
      operatorProductivity: 92.5
    },
    {
      workCenterId: 'wc-2',
      workCenterName: 'Assembly Line 1',
      date: '2025-09-21',
      shift: 'morning',
      plannedProduction: 60,
      actualProduction: 58,
      efficiency: 96.7,
      downtime: 15,
      qualityRate: 100.0,
      defects: 0,
      rework: 0,
      operatorProductivity: 96.7
    }
  ];

  private qualityChecks: QualityCheck[] = [
    {
      id: 'qc-1',
      workOrderId: 'wo-1',
      productId: 'prod-1',
      batchNumber: 'BATCH-2025-001',
      checkType: 'in_process',
      parameters: [
        {
          name: 'Diameter',
          expectedValue: 10.0,
          actualValue: 10.02,
          tolerance: '±0.05mm',
          status: 'pass'
        },
        {
          name: 'Length',
          expectedValue: 100.0,
          actualValue: 99.98,
          tolerance: '±0.1mm',
          status: 'pass'
        },
        {
          name: 'Surface Finish',
          expectedValue: 'Ra 3.2',
          actualValue: 'Ra 2.8',
          tolerance: 'Ra ≤ 3.2',
          status: 'pass'
        }
      ],
      overallStatus: 'passed',
      inspector: 'Mike Wilson',
      inspectionDate: '2025-09-21T10:30:00Z',
      notes: 'All parameters within specification'
    }
  ];

  private productionAlerts: ProductionAlert[] = [
    {
      id: 'alert-1',
      type: 'equipment_failure',
      title: 'CNC Machine 2 Coolant System',
      message: 'Coolant system pressure low. Machine stopped for safety.',
      workCenterId: 'wc-2',
      severity: 'high',
      status: 'active',
      createdAt: '2025-09-21T09:45:00Z',
      assignedTo: 'Maintenance Team'
    },
    {
      id: 'alert-2',
      type: 'delay',
      title: 'Work Order Behind Schedule',
      message: 'WO-2025-001 is 30 minutes behind scheduled completion',
      workOrderId: 'wo-1',
      workCenterId: 'wc-1',
      severity: 'medium',
      status: 'acknowledged',
      createdAt: '2025-09-21T10:00:00Z',
      acknowledgedAt: '2025-09-21T10:05:00Z',
      assignedTo: 'John Smith'
    }
  ];

  // Work Order methods
  async getWorkOrders(filters: any = {}): Promise<{ success: boolean; data: WorkOrder[] }> {
    let filtered = [...this.workOrders];

    if (filters.status) {
      filtered = filtered.filter(wo => wo.status === filters.status);
    }

    if (filters.workCenterId) {
      filtered = filtered.filter(wo => wo.workCenterId === filters.workCenterId);
    }

    if (filters.operatorId) {
      filtered = filtered.filter(wo => wo.operatorId === filters.operatorId);
    }

    if (filters.priority) {
      filtered = filtered.filter(wo => wo.priority === filters.priority);
    }

    return { success: true, data: filtered };
  }

  async getWorkOrder(id: string): Promise<{ success: boolean; data?: WorkOrder; error?: string }> {
    const workOrder = this.workOrders.find(wo => wo.id === id);
    if (!workOrder) {
      return { success: false, error: 'Work order not found' };
    }
    return { success: true, data: workOrder };
  }

  async updateWorkOrder(id: string, updates: Partial<WorkOrder>): Promise<{ success: boolean; data?: WorkOrder; error?: string }> {
    const index = this.workOrders.findIndex(wo => wo.id === id);
    if (index === -1) {
      return { success: false, error: 'Work order not found' };
    }

    this.workOrders[index] = {
      ...this.workOrders[index],
      ...updates,
      updatedAt: new Date().toISOString()
    };

    return { success: true, data: this.workOrders[index] };
  }

  async startWorkOrder(id: string, operatorId: string): Promise<{ success: boolean; data?: WorkOrder; error?: string }> {
    const index = this.workOrders.findIndex(wo => wo.id === id);
    if (index === -1) {
      return { success: false, error: 'Work order not found' };
    }

    this.workOrders[index] = {
      ...this.workOrders[index],
      status: 'in_progress',
      actualStartDate: new Date().toISOString(),
      operatorId,
      updatedAt: new Date().toISOString()
    };

    // Send notification for work order started
    const workOrder = this.workOrders[index];
    await productionNotificationService.sendWorkOrderStarted(
      workOrder.workOrderNumber,
      workOrder.operationName,
      operatorId // In a real system, you'd resolve operator name from ID
    );

    return { success: true, data: this.workOrders[index] };
  }

  async completeWorkOrder(id: string, actualQuantity: number): Promise<{ success: boolean; data?: WorkOrder; error?: string }> {
    const index = this.workOrders.findIndex(wo => wo.id === id);
    if (index === -1) {
      return { success: false, error: 'Work order not found' };
    }

    const startTime = new Date(this.workOrders[index].actualStartDate || this.workOrders[index].scheduledStartDate);
    const endTime = new Date();
    const actualDuration = Math.floor((endTime.getTime() - startTime.getTime()) / (1000 * 60));

    this.workOrders[index] = {
      ...this.workOrders[index],
      status: 'completed',
      actualEndDate: endTime.toISOString(),
      actualDuration,
      quantity: actualQuantity,
      progress: 100,
      updatedAt: new Date().toISOString()
    };

    // Send notification for work order completed
    const workOrder = this.workOrders[index];
    await productionNotificationService.sendWorkOrderCompleted(
      workOrder.workOrderNumber,
      workOrder.operationName,
      actualQuantity,
      workOrder.unit
    );

    return { success: true, data: this.workOrders[index] };
  }

  // Work Center methods
  async getWorkCenters(): Promise<{ success: boolean; data: WorkCenter[] }> {
    return { success: true, data: this.workCenters };
  }

  async getWorkCenter(id: string): Promise<{ success: boolean; data?: WorkCenter; error?: string }> {
    const workCenter = this.workCenters.find(wc => wc.id === id);
    if (!workCenter) {
      return { success: false, error: 'Work center not found' };
    }
    return { success: true, data: workCenter };
  }

  // Production metrics
  async getProductionMetrics(filters: any = {}): Promise<{ success: boolean; data: ProductionMetrics[] }> {
    let filtered = [...this.productionMetrics];

    if (filters.workCenterId) {
      filtered = filtered.filter(pm => pm.workCenterId === filters.workCenterId);
    }

    if (filters.date) {
      filtered = filtered.filter(pm => pm.date === filters.date);
    }

    if (filters.shift) {
      filtered = filtered.filter(pm => pm.shift === filters.shift);
    }

    return { success: true, data: filtered };
  }

  // Quality checks
  async getQualityChecks(workOrderId?: string): Promise<{ success: boolean; data: QualityCheck[] }> {
    let filtered = [...this.qualityChecks];

    if (workOrderId) {
      filtered = filtered.filter(qc => qc.workOrderId === workOrderId);
    }

    return { success: true, data: filtered };
  }

  async createQualityCheck(qualityCheck: Omit<QualityCheck, 'id' | 'inspectionDate'>): Promise<{ success: boolean; data: QualityCheck }> {
    const newQualityCheck: QualityCheck = {
      ...qualityCheck,
      id: `qc-${Date.now()}`,
      inspectionDate: new Date().toISOString()
    };

    this.qualityChecks.push(newQualityCheck);

    // Send notification based on quality check result
    const workOrder = this.workOrders.find(wo => wo.id === qualityCheck.workOrderId);
    if (workOrder) {
      if (newQualityCheck.overallStatus === 'passed') {
        await productionNotificationService.sendQualityPassed(
          workOrder.workOrderNumber,
          workOrder.productName,
          newQualityCheck.batchNumber
        );
      } else if (newQualityCheck.overallStatus === 'failed') {
        const failedParams = newQualityCheck.parameters.filter((p: any) => p.status === 'fail');
        const failureReason = failedParams.map((p: any) => `${p.name}: ${p.actualValue} (Expected: ${p.expectedValue})`).join(', ');
        await productionNotificationService.sendQualityFailure(
          workOrder.workOrderNumber,
          workOrder.productName,
          failureReason
        );
      }
    }

    return { success: true, data: newQualityCheck };
  }

  // Production alerts
  async getProductionAlerts(): Promise<{ success: boolean; data: ProductionAlert[] }> {
    return { success: true, data: this.productionAlerts };
  }

  async acknowledgeAlert(alertId: string, userId: string): Promise<{ success: boolean; data?: ProductionAlert; error?: string }> {
    const index = this.productionAlerts.findIndex(alert => alert.id === alertId);
    if (index === -1) {
      return { success: false, error: 'Alert not found' };
    }

    this.productionAlerts[index] = {
      ...this.productionAlerts[index],
      status: 'acknowledged',
      acknowledgedAt: new Date().toISOString(),
      assignedTo: userId
    };

    return { success: true, data: this.productionAlerts[index] };
  }

  async createProductionAlert(alert: Omit<ProductionAlert, 'id' | 'createdAt' | 'status'>): Promise<{ success: boolean; data: ProductionAlert }> {
    const newAlert: ProductionAlert = {
      ...alert,
      id: `alert-${Date.now()}`,
      status: 'active',
      createdAt: new Date().toISOString()
    };

    this.productionAlerts.push(newAlert);

    // Send appropriate notification based on alert type
    const workCenter = alert.workCenterId ? this.workCenters.find(wc => wc.id === alert.workCenterId) : null;
    const workOrder = alert.workOrderId ? this.workOrders.find(wo => wo.id === alert.workOrderId) : null;

    switch (alert.type) {
      case 'equipment_failure':
        if (workCenter) {
          await productionNotificationService.sendEquipmentAlert(
            workCenter.name,
            alert.message,
            alert.severity
          );
        }
        break;
      case 'delay':
        if (workOrder) {
          await productionNotificationService.sendProductionDelay(
            workOrder.workOrderNumber,
            30, // Default delay in minutes
            alert.message
          );
        }
        break;
      case 'material_shortage':
        if (workOrder) {
          await productionNotificationService.sendMaterialShortage(
            workOrder.workOrderNumber,
            'Material Name', // In real system, this would be extracted from the alert
            100, // Required quantity
            20   // Available quantity
          );
        }
        break;
      case 'operator_needed':
        if (workCenter && workOrder) {
          await productionNotificationService.sendOperatorNeeded(
            workCenter.name,
            workOrder.workOrderNumber
          );
        }
        break;
    }

    return { success: true, data: newAlert };
  }

  // Production plans
  async getProductionPlans(): Promise<{ success: boolean; data: ProductionPlan[] }> {
    return { success: true, data: this.productionPlans };
  }

  // Dashboard data
  async getProductionDashboard(): Promise<{ success: boolean; data: any }> {
    const activeWorkOrders = this.workOrders.filter(wo => wo.status === 'in_progress');
    const completedToday = this.workOrders.filter(wo => 
      wo.status === 'completed' && 
      wo.actualEndDate && 
      new Date(wo.actualEndDate).toDateString() === new Date().toDateString()
    );

    const dashboard = {
      overview: {
        activeWorkOrders: activeWorkOrders.length,
        completedToday: completedToday.length,
        totalWorkCenters: this.workCenters.length,
        availableWorkCenters: this.workCenters.filter(wc => wc.status === 'available').length,
        activeAlerts: this.productionAlerts.filter(alert => alert.status === 'active').length
      },
      workCenterStatus: this.workCenters.map(wc => ({
        id: wc.id,
        name: wc.name,
        status: wc.status,
        efficiency: wc.efficiency,
        currentLoad: wc.currentLoad,
        capacity: wc.capacity,
        utilization: (wc.currentLoad / wc.capacity) * 100
      })),
      recentCompletions: completedToday.slice(0, 5),
      activeAlerts: this.productionAlerts.filter(alert => alert.status === 'active').slice(0, 3),
      productionMetrics: {
        totalEfficiency: this.productionMetrics.reduce((acc, pm) => acc + pm.efficiency, 0) / this.productionMetrics.length,
        totalDowntime: this.productionMetrics.reduce((acc, pm) => acc + pm.downtime, 0),
        qualityRate: this.productionMetrics.reduce((acc, pm) => acc + pm.qualityRate, 0) / this.productionMetrics.length
      }
    };

    return { success: true, data: dashboard };
  }
}

export const productionService = new ProductionService();