import { 
  AnalyticsKPI, 
  ProductionMetric, 
  InventoryAnalytics, 
  QualityMetrics, 
  FinancialMetrics, 
  DashboardData, 
  ChartData, 
  Alert 
} from '../types';
import { analyticsNotificationService } from './AnalyticsNotificationService';

class AnalyticsService {
  // Mock KPI data
  private mockKPIs: AnalyticsKPI[] = [
    {
      id: 'kpi-1',
      name: 'Overall Equipment Effectiveness',
      value: 87.5,
      unit: '%',
      trend: 'up',
      trendPercentage: 3.2,
      target: 85,
      category: 'efficiency'
    },
    {
      id: 'kpi-2',
      name: 'Production Volume',
      value: 12450,
      unit: 'units',
      trend: 'up',
      trendPercentage: 8.5,
      target: 12000,
      category: 'production'
    },
    {
      id: 'kpi-3',
      name: 'Quality Rate',
      value: 96.8,
      unit: '%',
      trend: 'stable',
      trendPercentage: 0.2,
      target: 95,
      category: 'quality'
    },
    {
      id: 'kpi-4',
      name: 'Inventory Turnover',
      value: 4.2,
      unit: 'times/year',
      trend: 'down',
      trendPercentage: -2.1,
      target: 4.5,
      category: 'inventory'
    },
    {
      id: 'kpi-5',
      name: 'Profit Margin',
      value: 18.5,
      unit: '%',
      trend: 'up',
      trendPercentage: 1.8,
      target: 18,
      category: 'financial'
    }
  ];

  // Mock production metrics
  private mockProductionMetrics: ProductionMetric[] = [
    {
      id: 'prod-1',
      date: '2025-09-21',
      shift: 'morning',
      produced: 485,
      target: 500,
      efficiency: 97.0,
      downtime: 15,
      qualityRate: 96.5,
      wastage: 2.1
    },
    {
      id: 'prod-2',
      date: '2025-09-21',
      shift: 'afternoon',
      produced: 520,
      target: 500,
      efficiency: 104.0,
      downtime: 8,
      qualityRate: 98.2,
      wastage: 1.8
    },
    {
      id: 'prod-3',
      date: '2025-09-20',
      shift: 'night',
      produced: 445,
      target: 480,
      efficiency: 92.7,
      downtime: 25,
      qualityRate: 95.8,
      wastage: 3.2
    }
  ];

  // Mock inventory analytics
  private mockInventoryAnalytics: InventoryAnalytics = {
    totalValue: 195787.5,
    turnoverRate: 4.2,
    daysOfStock: 87,
    lowStockItems: 3,
    overstockItems: 2,
    movementsByType: {
      in: 125,
      out: 89,
      transfer: 15,
      adjustment: 8
    }
  };

  // Mock quality metrics
  private mockQualityMetrics: QualityMetrics = {
    defectRate: 2.1,
    firstPassYield: 94.8,
    customerComplaints: 3,
    returnRate: 0.8,
    qualityGatesPassed: 547,
    qualityGatesFailed: 28
  };

  // Mock financial metrics
  private mockFinancialMetrics: FinancialMetrics = {
    revenue: 285000,
    cost: 232000,
    profit: 53000,
    marginPercentage: 18.6,
    costPerUnit: 18.65,
    revenuePerUnit: 22.89
  };

  // Mock alerts
  private mockAlerts: Alert[] = [
    {
      id: 'alert-1',
      type: 'critical',
      message: 'Production line 2 efficiency below 80%',
      source: 'production',
      timestamp: '2025-09-21T10:30:00Z',
      acknowledged: false
    },
    {
      id: 'alert-2',
      type: 'warning',
      message: 'Steel rod inventory below minimum threshold',
      source: 'inventory',
      timestamp: '2025-09-21T09:15:00Z',
      acknowledged: false
    },
    {
      id: 'alert-3',
      type: 'warning',
      message: 'Quality gate failure rate increasing',
      source: 'quality',
      timestamp: '2025-09-21T08:45:00Z',
      acknowledged: true
    }
  ];

  // Get all KPIs
  async getKPIs(category?: string): Promise<AnalyticsKPI[]> {
    if (category) {
      return this.mockKPIs.filter(kpi => kpi.category === category);
    }
    return this.mockKPIs;
  }

  // Get production metrics
  async getProductionMetrics(dateRange?: { startDate: string; endDate: string }): Promise<ProductionMetric[]> {
    // In real implementation, filter by date range
    return this.mockProductionMetrics;
  }

  // Get inventory analytics
  async getInventoryAnalytics(): Promise<InventoryAnalytics> {
    return this.mockInventoryAnalytics;
  }

  // Get quality metrics
  async getQualityMetrics(): Promise<QualityMetrics> {
    return this.mockQualityMetrics;
  }

  // Get financial metrics
  async getFinancialMetrics(): Promise<FinancialMetrics> {
    return this.mockFinancialMetrics;
  }

  // Get role-specific dashboard data
  async getDashboardData(role: 'manufacturing_manager' | 'quality_controller' | 'operator'): Promise<DashboardData> {
    let kpis: AnalyticsKPI[];
    let charts: ChartData[];
    
    switch (role) {
      case 'manufacturing_manager':
        kpis = this.mockKPIs; // All KPIs
        charts = [
          {
            id: 'chart-1',
            title: 'Production Volume Trend',
            type: 'line',
            data: [
              { date: '2025-09-17', value: 11800 },
              { date: '2025-09-18', value: 12100 },
              { date: '2025-09-19', value: 11950 },
              { date: '2025-09-20', value: 12300 },
              { date: '2025-09-21', value: 12450 }
            ],
            config: { xAxis: 'date', yAxis: 'value', timeRange: '7d' }
          },
          {
            id: 'chart-2',
            title: 'KPI Performance',
            type: 'gauge',
            data: [
              { name: 'OEE', value: 87.5, target: 85 },
              { name: 'Quality Rate', value: 96.8, target: 95 },
              { name: 'Efficiency', value: 94.2, target: 90 }
            ],
            config: {}
          }
        ];
        break;

      case 'quality_controller':
        kpis = this.mockKPIs.filter(kpi => kpi.category === 'quality');
        charts = [
          {
            id: 'chart-3',
            title: 'Quality Metrics',
            type: 'bar',
            data: [
              { metric: 'First Pass Yield', value: 94.8 },
              { metric: 'Defect Rate', value: 2.1 },
              { metric: 'Return Rate', value: 0.8 }
            ],
            config: { xAxis: 'metric', yAxis: 'value' }
          }
        ];
        break;

      case 'operator':
        kpis = this.mockKPIs.filter(kpi => kpi.category === 'production' || kpi.category === 'efficiency');
        charts = [
          {
            id: 'chart-4',
            title: 'Shift Performance',
            type: 'bar',
            data: [
              { shift: 'Morning', efficiency: 97.0, produced: 485 },
              { shift: 'Afternoon', efficiency: 104.0, produced: 520 },
              { shift: 'Night', efficiency: 92.7, produced: 445 }
            ],
            config: { xAxis: 'shift', yAxis: 'efficiency' }
          }
        ];
        break;

      default:
        kpis = [];
        charts = [];
    }

    return {
      role,
      kpis,
      charts,
      alerts: this.mockAlerts.filter(alert => !alert.acknowledged),
      summary: {
        totalProduction: 12450,
        efficiency: 87.5,
        qualityRate: 96.8,
        alerts: this.mockAlerts.filter(alert => !alert.acknowledged).length
      }
    };
  }

  // Get real-time metrics (simulated)
  async getRealTimeMetrics(): Promise<{
    currentProduction: number;
    efficiency: number;
    activeAlerts: number;
    machineStatus: { total: number; running: number; stopped: number; maintenance: number };
  }> {
    return {
      currentProduction: 1250,
      efficiency: 87.5,
      activeAlerts: 2,
      machineStatus: {
        total: 12,
        running: 10,
        stopped: 1,
        maintenance: 1
      }
    };
  }

  // Get comprehensive analytics report
  async getComprehensiveReport(): Promise<{
    kpis: AnalyticsKPI[];
    production: ProductionMetric[];
    inventory: InventoryAnalytics;
    quality: QualityMetrics;
    financial: FinancialMetrics;
    alerts: Alert[];
    timestamp: string;
  }> {
    return {
      kpis: this.mockKPIs,
      production: this.mockProductionMetrics,
      inventory: this.mockInventoryAnalytics,
      quality: this.mockQualityMetrics,
      financial: this.mockFinancialMetrics,
      alerts: this.mockAlerts,
      timestamp: new Date().toISOString()
    };
  }

  // Acknowledge alert
  async acknowledgeAlert(alertId: string): Promise<Alert | null> {
    const alertIndex = this.mockAlerts.findIndex(alert => alert.id === alertId);
    if (alertIndex !== -1) {
      this.mockAlerts[alertIndex].acknowledged = true;
      return this.mockAlerts[alertIndex];
    }
    return null;
  }

  // Get production trends
  async getProductionTrends(days: number = 30): Promise<{
    daily: { date: string; production: number; efficiency: number }[];
    weekly: { week: string; avgProduction: number; avgEfficiency: number }[];
  }> {
    // Mock trend data
    const daily = [];
    const weekly = [];
    
    for (let i = days; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      daily.push({
        date: date.toISOString().split('T')[0],
        production: Math.floor(Math.random() * 1000) + 11000,
        efficiency: Math.floor(Math.random() * 20) + 80
      });
    }

    for (let i = 4; i >= 0; i--) {
      const weekStart = new Date();
      weekStart.setDate(weekStart.getDate() - (i * 7));
      weekly.push({
        week: `Week ${52 - i}`,
        avgProduction: Math.floor(Math.random() * 2000) + 80000,
        avgEfficiency: Math.floor(Math.random() * 15) + 82
      });
    }

    return { daily, weekly };
  }

  // Monitoring and notification methods
  async checkKpiThresholds(): Promise<void> {
    for (const kpi of this.mockKPIs) {
      // Check if KPI is below target by significant margin
      if (kpi.target && kpi.value < kpi.target * 0.9) {
        const shortfall = kpi.target - kpi.value;
        const percentageBelow = ((shortfall / kpi.target) * 100);
        
        await analyticsNotificationService.sendKpiAlert(
          kpi.name,
          kpi.value,
          kpi.target,
          kpi.unit,
          percentageBelow > 15 ? 'high' : 'medium'
        );
      }
    }
  }

  async checkProductionEfficiency(): Promise<void> {
    const recentMetrics = this.mockProductionMetrics.slice(-3); // Last 3 entries
    const avgEfficiency = recentMetrics.reduce((acc, metric) => acc + metric.efficiency, 0) / recentMetrics.length;
    
    if (avgEfficiency < 90) {
      await analyticsNotificationService.sendEfficiencyAlert(
        'Production Floor',
        avgEfficiency,
        95
      );
    }
  }

  async checkQualityThresholds(): Promise<void> {
    const recentMetrics = this.mockProductionMetrics.slice(-3);
    const avgQuality = recentMetrics.reduce((acc, metric) => acc + metric.qualityRate, 0) / recentMetrics.length;
    
    if (avgQuality < 95) {
      await analyticsNotificationService.sendQualityRateAlert(
        avgQuality,
        98,
        'Production Floor'
      );
    }
  }

  async checkProductionTargets(): Promise<void> {
    const todayMetrics = this.mockProductionMetrics.filter(metric => 
      metric.date === new Date().toISOString().split('T')[0]
    );
    
    const totalProduced = todayMetrics.reduce((acc, metric) => acc + metric.produced, 0);
    const totalTarget = todayMetrics.reduce((acc, metric) => acc + metric.target, 0);
    
    if (totalProduced < totalTarget * 0.85) {
      await analyticsNotificationService.sendProductionTargetAlert(
        totalTarget,
        totalProduced,
        'today'
      );
    }
  }

  async monitorDowntime(): Promise<void> {
    const recentMetrics = this.mockProductionMetrics.slice(-2); // Last 2 shifts
    const highDowntime = recentMetrics.filter(metric => metric.downtime > 30);
    
    for (const metric of highDowntime) {
      await analyticsNotificationService.sendDowntimeAlert(
        `Production Line ${metric.shift}`,
        metric.downtime,
        'Equipment maintenance required'
      );
    }
  }

  async generateDailyReport(): Promise<void> {
    const today = new Date().toISOString().split('T')[0];
    const todayMetrics = this.mockProductionMetrics.filter(metric => metric.date === today);
    
    const summary = {
      totalProduced: todayMetrics.reduce((acc, metric) => acc + metric.produced, 0),
      avgEfficiency: todayMetrics.reduce((acc, metric) => acc + metric.efficiency, 0) / todayMetrics.length,
      avgQuality: todayMetrics.reduce((acc, metric) => acc + metric.qualityRate, 0) / todayMetrics.length,
      totalDowntime: todayMetrics.reduce((acc, metric) => acc + metric.downtime, 0)
    };
    
    await analyticsNotificationService.sendDailyReport(today, summary);
  }

  // Run all monitoring checks
  async runMonitoringCycle(): Promise<void> {
    try {
      await Promise.all([
        this.checkKpiThresholds(),
        this.checkProductionEfficiency(),
        this.checkQualityThresholds(),
        this.checkProductionTargets(),
        this.monitorDowntime()
      ]);
      
      console.log('[INFO] Analytics monitoring cycle completed');
    } catch (error) {
      console.error('[ERROR] Analytics monitoring cycle failed:', error);
    }
  }
}

export const analyticsService = new AnalyticsService();