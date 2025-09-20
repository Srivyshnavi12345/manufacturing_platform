export interface WorkOrder {
  id: string;
  workOrderNumber: string;
  manufacturingOrderId: string;
  operationId: string;
  operationName: string;
  workCenterId: string;
  workCenterName: string;
  productId: string;
  productName: string;
  quantity: number;
  unit: string;
  status: 'pending' | 'ready' | 'in_progress' | 'paused' | 'completed' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  scheduledStartDate: string;
  scheduledEndDate: string;
  actualStartDate?: string;
  actualEndDate?: string;
  estimatedDuration: number; // in minutes
  actualDuration?: number;
  assignedOperator?: string;
  operatorId?: string;
  progress: number; // 0-100
  qualityCheckRequired: boolean;
  qualityCheckStatus?: 'pending' | 'passed' | 'failed';
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProductionPlan {
  id: string;
  planName: string;
  startDate: string;
  endDate: string;
  status: 'draft' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
  manufacturingOrders: string[];
  totalWorkOrders: number;
  completedWorkOrders: number;
  efficiency: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkCenter {
  id: string;
  name: string;
  code: string;
  type: 'machining' | 'assembly' | 'quality' | 'packaging' | 'maintenance';
  capacity: number;
  currentLoad: number;
  efficiency: number;
  status: 'available' | 'busy' | 'maintenance' | 'offline';
  location: string;
  operator?: string;
  operatorId?: string;
  currentWorkOrder?: string;
  nextWorkOrder?: string;
  maintenanceScheduled?: string;
  lastMaintenance: string;
  specifications: {
    maxWeight?: number;
    maxDimensions?: string;
    capabilities: string[];
  };
}

export interface ProductionMetrics {
  workCenterId: string;
  workCenterName: string;
  date: string;
  shift: 'morning' | 'afternoon' | 'night';
  plannedProduction: number;
  actualProduction: number;
  efficiency: number;
  downtime: number; // in minutes
  qualityRate: number;
  defects: number;
  rework: number;
  operatorProductivity: number;
}

export interface QualityCheck {
  id: string;
  workOrderId: string;
  productId: string;
  batchNumber?: string;
  checkType: 'incoming' | 'in_process' | 'final' | 'random';
  parameters: Array<{
    name: string;
    expectedValue: string | number;
    actualValue: string | number;
    tolerance: string;
    status: 'pass' | 'fail' | 'warning';
  }>;
  overallStatus: 'pending' | 'passed' | 'failed' | 'conditional';
  inspector: string;
  inspectionDate: string;
  notes?: string;
  images?: string[];
}

export interface ProductionAlert {
  id: string;
  type: 'quality_issue' | 'equipment_failure' | 'delay' | 'material_shortage' | 'operator_needed';
  title: string;
  message: string;
  workOrderId?: string;
  workCenterId?: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'active' | 'acknowledged' | 'resolved';
  createdAt: string;
  acknowledgedAt?: string;
  resolvedAt?: string;
  assignedTo?: string;
}

export interface ShiftReport {
  id: string;
  shift: 'morning' | 'afternoon' | 'night';
  date: string;
  supervisor: string;
  workCenters: Array<{
    workCenterId: string;
    operator: string;
    workOrdersCompleted: number;
    efficiency: number;
    issues: string[];
  }>;
  summary: {
    totalProduction: number;
    qualityRate: number;
    downtime: number;
    incidents: number;
  };
  notes?: string;
  createdAt: string;
}