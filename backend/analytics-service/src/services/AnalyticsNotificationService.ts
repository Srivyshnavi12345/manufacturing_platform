import axios from 'axios';

interface AnalyticsNotificationPayload {
  type: 'analytics' | 'kpi_alert' | 'performance' | 'report' | 'threshold' | 'trend';
  title: string;
  message: string;
  data?: any;
  priority: 'low' | 'medium' | 'high' | 'critical';
  userId?: string;
  roles?: string[];
  source: 'analytics-service';
}

class AnalyticsNotificationService {
  private notificationServiceUrl: string;
  
  constructor() {
    this.notificationServiceUrl = process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3006';
  }

  // Send notification to all connected clients
  async sendNotification(payload: AnalyticsNotificationPayload) {
    try {
      const response = await axios.post(`${this.notificationServiceUrl}/api/notifications/send`, {
        ...payload,
        timestamp: new Date().toISOString(),
        source: 'analytics-service'
      });
      
      console.log(`[INFO] Analytics notification sent:`, payload.title);
      return response.data;
    } catch (error) {
      console.error(`[ERROR] Failed to send analytics notification:`, error);
      return null;
    }
  }

  // Send KPI threshold alert
  async sendKpiAlert(kpiName: string, currentValue: number, threshold: number, unit: string, severity: 'low' | 'medium' | 'high' | 'critical') {
    return this.sendNotification({
      type: 'kpi_alert',
      title: '📊 KPI Alert',
      message: `${kpiName} is ${currentValue} ${unit} (Threshold: ${threshold} ${unit})`,
      data: {
        kpiName,
        currentValue,
        threshold,
        unit,
        deviation: currentValue - threshold,
        alertType: 'threshold_breach'
      },
      priority: severity,
      roles: ['manufacturing_manager', 'production_supervisor', 'quality_controller'],
      source: 'analytics-service'
    });
  }

  // Send efficiency drop alert
  async sendEfficiencyAlert(area: string, currentEfficiency: number, targetEfficiency: number) {
    const efficiencyDrop = targetEfficiency - currentEfficiency;
    return this.sendNotification({
      type: 'performance',
      title: '⚡ Efficiency Alert',
      message: `${area} efficiency dropped to ${currentEfficiency}% (${efficiencyDrop}% below target)`,
      data: {
        area,
        currentEfficiency,
        targetEfficiency,
        efficiencyDrop,
        alertType: 'efficiency_drop'
      },
      priority: efficiencyDrop > 15 ? 'high' : 'medium',
      roles: ['manufacturing_manager', 'production_supervisor'],
      source: 'analytics-service'
    });
  }

  // Send production target miss alert
  async sendProductionTargetAlert(targetProduction: number, actualProduction: number, period: string) {
    const shortfall = targetProduction - actualProduction;
    const percentage = (shortfall / targetProduction) * 100;
    
    return this.sendNotification({
      type: 'performance',
      title: '🎯 Production Target Alert',
      message: `Production target missed by ${shortfall} units (${percentage.toFixed(1)}%) for ${period}`,
      data: {
        targetProduction,
        actualProduction,
        shortfall,
        percentage,
        period,
        alertType: 'target_miss'
      },
      priority: percentage > 20 ? 'high' : 'medium',
      roles: ['manufacturing_manager', 'production_supervisor'],
      source: 'analytics-service'
    });
  }

  // Send quality rate alert
  async sendQualityRateAlert(currentRate: number, targetRate: number, area: string) {
    const qualityDrop = targetRate - currentRate;
    return this.sendNotification({
      type: 'kpi_alert',
      title: '🔍 Quality Rate Alert',
      message: `${area} quality rate at ${currentRate}% (${qualityDrop}% below target)`,
      data: {
        area,
        currentRate,
        targetRate,
        qualityDrop,
        alertType: 'quality_drop'
      },
      priority: qualityDrop > 5 ? 'high' : 'medium',
      roles: ['quality_controller', 'manufacturing_manager'],
      source: 'analytics-service'
    });
  }

  // Send inventory turnover alert
  async sendInventoryTurnoverAlert(category: string, currentTurnover: number, targetTurnover: number) {
    return this.sendNotification({
      type: 'analytics',
      title: '📦 Inventory Turnover Alert',
      message: `${category} inventory turnover at ${currentTurnover}x (Target: ${targetTurnover}x)`,
      data: {
        category,
        currentTurnover,
        targetTurnover,
        deviation: currentTurnover - targetTurnover,
        alertType: 'turnover_deviation'
      },
      priority: currentTurnover < targetTurnover * 0.7 ? 'high' : 'medium',
      roles: ['inventory_manager', 'manufacturing_manager'],
      source: 'analytics-service'
    });
  }

  // Send downtime alert
  async sendDowntimeAlert(workCenter: string, downtimeMinutes: number, reason: string) {
    return this.sendNotification({
      type: 'performance',
      title: '⏰ Downtime Alert',
      message: `${workCenter} downtime: ${downtimeMinutes} minutes (${reason})`,
      data: {
        workCenter,
        downtimeMinutes,
        reason,
        alertType: 'downtime_alert'
      },
      priority: downtimeMinutes > 60 ? 'high' : 'medium',
      roles: ['maintenance_technician', 'production_supervisor', 'manufacturing_manager'],
      source: 'analytics-service'
    });
  }

  // Send trend analysis alert
  async sendTrendAlert(metric: string, trend: 'increasing' | 'decreasing', changePercent: number, timeframe: string) {
    const trendIcon = trend === 'increasing' ? '📈' : '📉';
    return this.sendNotification({
      type: 'trend',
      title: `${trendIcon} Trend Alert`,
      message: `${metric} ${trend} by ${Math.abs(changePercent)}% over ${timeframe}`,
      data: {
        metric,
        trend,
        changePercent,
        timeframe,
        alertType: 'trend_analysis'
      },
      priority: Math.abs(changePercent) > 25 ? 'high' : 'medium',
      roles: ['manufacturing_manager', 'production_supervisor'],
      source: 'analytics-service'
    });
  }

  // Send daily report notification
  async sendDailyReport(date: string, summary: any) {
    return this.sendNotification({
      type: 'report',
      title: '📋 Daily Production Report',
      message: `Daily production report for ${date} is ready`,
      data: {
        date,
        summary,
        reportType: 'daily_production'
      },
      priority: 'low',
      roles: ['manufacturing_manager', 'production_supervisor', 'quality_controller'],
      source: 'analytics-service'
    });
  }

  // Send weekly KPI summary
  async sendWeeklyKpiSummary(weekOf: string, kpiSummary: any) {
    return this.sendNotification({
      type: 'report',
      title: '📊 Weekly KPI Summary',
      message: `Weekly KPI summary for week of ${weekOf} is available`,
      data: {
        weekOf,
        kpiSummary,
        reportType: 'weekly_kpi'
      },
      priority: 'low',
      roles: ['manufacturing_manager', 'executive'],
      source: 'analytics-service'
    });
  }

  // Send cost variance alert
  async sendCostVarianceAlert(category: string, budgetVariance: number, percentage: number) {
    const varianceType = budgetVariance > 0 ? 'over' : 'under';
    return this.sendNotification({
      type: 'analytics',
      title: '💰 Cost Variance Alert',
      message: `${category} costs ${varianceType} budget by ${Math.abs(percentage)}%`,
      data: {
        category,
        budgetVariance,
        percentage,
        varianceType,
        alertType: 'cost_variance'
      },
      priority: Math.abs(percentage) > 15 ? 'high' : 'medium',
      roles: ['manufacturing_manager', 'financial_controller'],
      source: 'analytics-service'
    });
  }

  // Test notification connection
  async testConnection() {
    try {
      const response = await axios.get(`${this.notificationServiceUrl}/health`);
      console.log(`[INFO] Analytics notification service connection test successful`);
      return response.data;
    } catch (error) {
      console.error(`[ERROR] Analytics notification service connection failed:`, error);
      return null;
    }
  }
}

export const analyticsNotificationService = new AnalyticsNotificationService();