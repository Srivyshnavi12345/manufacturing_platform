export interface AnalyticsKPI {
  id: string;
  name: string;
  value: number;
  unit: string;
  trend: 'up' | 'down' | 'stable';
  trendPercentage: number;
  target?: number;
  category: 'production' | 'inventory' | 'quality' | 'efficiency' | 'financial';
}

export interface ProductionMetric {
  id: string;
  date: string;
  shift: 'morning' | 'afternoon' | 'night';
  produced: number;
  target: number;
  efficiency: number;
  downtime: number;
  qualityRate: number;
  wastage: number;
}

export interface InventoryAnalytics {
  totalValue: number;
  turnoverRate: number;
  daysOfStock: number;
  lowStockItems: number;
  overstockItems: number;
  movementsByType: {
    in: number;
    out: number;
    transfer: number;
    adjustment: number;
  };
}

export interface QualityMetrics {
  defectRate: number;
  firstPassYield: number;
  customerComplaints: number;
  returnRate: number;
  qualityGatesPassed: number;
  qualityGatesFailed: number;
}

export interface FinancialMetrics {
  revenue: number;
  cost: number;
  profit: number;
  marginPercentage: number;
  costPerUnit: number;
  revenuePerUnit: number;
}

export interface DashboardData {
  role: 'manufacturing_manager' | 'quality_controller' | 'operator';
  kpis: AnalyticsKPI[];
  charts: ChartData[];
  alerts: Alert[];
  summary: {
    totalProduction: number;
    efficiency: number;
    qualityRate: number;
    alerts: number;
  };
}

export interface ChartData {
  id: string;
  title: string;
  type: 'line' | 'bar' | 'pie' | 'gauge' | 'area';
  data: any[];
  config: {
    xAxis?: string;
    yAxis?: string;
    timeRange?: string;
  };
}

export interface Alert {
  id: string;
  type: 'critical' | 'warning' | 'info';
  message: string;
  source: 'production' | 'inventory' | 'quality' | 'maintenance';
  timestamp: string;
  acknowledged: boolean;
}