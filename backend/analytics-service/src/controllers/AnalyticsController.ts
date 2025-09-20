import { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { RedisClientType } from 'redis';
import { Server } from 'socket.io';
import { logger } from '../../../shared/src/utils/logger';

export class AnalyticsController {
  private prisma: PrismaClient;
  private redis: RedisClientType;
  private io: Server;

  constructor(prisma: PrismaClient, redis: RedisClientType, io: Server) {
    this.prisma = prisma;
    this.redis = redis;
    this.io = io;
  }

  // Analytics Dashboard - Main KPI Overview (Matching UI Analytics screen)
  getAnalyticsDashboard = async (req: Request, res: Response) => {
    try {
      const { timeFrame = '30d', startDate, endDate } = req.query;

      // Calculate date range
      const { start, end } = this.calculateDateRange(timeFrame as string, startDate as string, endDate as string);

      // Parallel fetch of all analytics data
      const [
        productionKPIs,
        qualityMetrics,
        operationalEfficiency,
        costAnalysis,
        performanceTrends,
        workCenterUtilization,
        operatorProductivity,
        inventoryInsights
      ] = await Promise.all([
        this.getProductionKPIs(start, end),
        this.getQualityMetrics(start, end),
        this.getOperationalEfficiency(start, end),
        this.getCostAnalysis(start, end),
        this.getPerformanceTrends(start, end),
        this.getWorkCenterUtilization(start, end),
        this.getOperatorProductivity(start, end),
        this.getInventoryInsights(start, end)
      ]);

      const analyticsData = {
        overview: {
          timeFrame,
          dateRange: { start, end },
          lastUpdated: new Date()
        },
        kpis: {
          production: productionKPIs,
          quality: qualityMetrics,
          efficiency: operationalEfficiency,
          costs: costAnalysis
        },
        performance: {
          trends: performanceTrends,
          workCenterUtilization,
          operatorProductivity
        },
        inventory: inventoryInsights,
        alerts: await this.generateAnalyticsAlerts(start, end),
        recommendations: await this.generateRecommendations(start, end)
      };

      // Cache analytics data for 15 minutes
      await this.redis.setEx(
        `analytics:dashboard:${timeFrame}:${start.toISOString().split('T')[0]}`,
        900,
        JSON.stringify(analyticsData)
      );

      res.json({
        success: true,
        data: analyticsData
      });
    } catch (error) {
      logger.error('Get analytics dashboard error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to load analytics dashboard'
      });
    }
  };

  // Production Analytics - UI Production Performance screen
  getProductionAnalytics = async (req: Request, res: Response) => {
    try {
      const { 
        timeFrame = '30d', 
        productId, 
        workCenterId, 
        operatorId 
      } = req.query;

      const { start, end } = this.calculateDateRange(timeFrame as string);

      // Build filter conditions
      const where: any = {
        createdAt: { gte: start, lte: end }
      };

      if (productId) where.productId = productId;

      const productionData = await Promise.all([
        this.getProductionVolume(where),
        this.getProductionEfficiency(where),
        this.getProductionQuality(where),
        this.getProductionCosts(where),
        this.getProductionTimeline(where),
        this.getBottleneckAnalysis(where),
        this.getYieldAnalysis(where),
        this.getCapacityUtilization(workCenterId as string, start, end)
      ]);

      const [
        volume,
        efficiency,
        quality,
        costs,
        timeline,
        bottlenecks,
        yield,
        capacity
      ] = productionData;

      res.json({
        success: true,
        data: {
          summary: {
            totalProduced: volume.totalQuantity,
            totalOrders: volume.totalOrders,
            averageEfficiency: efficiency.average,
            qualityRate: quality.rate,
            totalCosts: costs.total
          },
          metrics: {
            volume,
            efficiency,
            quality,
            costs
          },
          analysis: {
            timeline,
            bottlenecks,
            yield,
            capacity
          },
          comparisons: await this.getProductionComparisons(where, timeFrame as string)
        }
      });
    } catch (error) {
      logger.error('Get production analytics error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get production analytics'
      });
    }
  };

  // Quality Analytics - UI Quality Performance screen
  getQualityAnalytics = async (req: Request, res: Response) => {
    try {
      const { 
        timeFrame = '30d',
        productId,
        workCenterId 
      } = req.query;

      const { start, end } = this.calculateDateRange(timeFrame as string);

      const qualityData = await this.prisma.workOrder.findMany({
        where: {
          createdAt: { gte: start, lte: end },
          state: 'done',
          ...(productId && { manufacturingOrder: { productId } }),
          ...(workCenterId && { operation: { workCenterId } })
        },
        include: {
          manufacturingOrder: {
            include: {
              product: {
                select: { name: true, sku: true }
              }
            }
          },
          operation: {
            include: {
              workCenter: {
                select: { name: true }
              }
            }
          }
        }
      });

      // Calculate quality metrics
      const totalProduced = qualityData.reduce((sum, wo) => sum + (wo.actualQuantity || 0), 0);
      const totalDefects = qualityData.reduce((sum, wo) => sum + (wo.defectQuantity || 0), 0);
      const qualityRate = totalProduced > 0 ? ((totalProduced - totalDefects) / totalProduced) * 100 : 0;

      // Group by product for detailed analysis
      const productQuality = this.groupQualityByProduct(qualityData);
      
      // Group by work center
      const workCenterQuality = this.groupQualityByWorkCenter(qualityData);

      // Calculate quality trends
      const qualityTrends = await this.calculateQualityTrends(start, end);

      // Identify quality issues
      const qualityIssues = await this.identifyQualityIssues(start, end);

      res.json({
        success: true,
        data: {
          summary: {
            totalProduced,
            totalDefects,
            qualityRate: Math.round(qualityRate * 100) / 100,
            firstPassYield: await this.calculateFirstPassYield(start, end),
            reworkRate: totalProduced > 0 ? (totalDefects / totalProduced) * 100 : 0
          },
          trends: qualityTrends,
          breakdown: {
            byProduct: productQuality,
            byWorkCenter: workCenterQuality
          },
          issues: qualityIssues,
          recommendations: await this.generateQualityRecommendations(qualityData)
        }
      });
    } catch (error) {
      logger.error('Get quality analytics error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get quality analytics'
      });
    }
  };

  // Cost Analytics - UI Cost Analysis screen
  getCostAnalytics = async (req: Request, res: Response) => {
    try {
      const {
        timeFrame = '30d',
        costType,
        departmentId
      } = req.query;

      const { start, end } = this.calculateDateRange(timeFrame as string);

      const costData = await Promise.all([
        this.getMaterialCosts(start, end),
        this.getLaborCosts(start, end),
        this.getOverheadCosts(start, end),
        this.getOperationalCosts(start, end),
        this.getCostByProduct(start, end),
        this.getCostByWorkCenter(start, end),
        this.getCostVarianceAnalysis(start, end)
      ]);

      const [
        materialCosts,
        laborCosts,
        overheadCosts,
        operationalCosts,
        productCosts,
        workCenterCosts,
        variance
      ] = costData;

      const totalCosts = materialCosts.total + laborCosts.total + overheadCosts.total + operationalCosts.total;

      res.json({
        success: true,
        data: {
          summary: {
            totalCosts: Math.round(totalCosts * 100) / 100,
            materialCosts: materialCosts.total,
            laborCosts: laborCosts.total,
            overheadCosts: overheadCosts.total,
            operationalCosts: operationalCosts.total,
            costPerUnit: await this.calculateCostPerUnit(start, end),
            budgetVariance: variance.budgetVariance
          },
          breakdown: {
            byCategory: {
              materials: materialCosts,
              labor: laborCosts,
              overhead: overheadCosts,
              operational: operationalCosts
            },
            byProduct: productCosts,
            byWorkCenter: workCenterCosts
          },
          variance: variance,
          trends: await this.getCostTrends(start, end),
          optimization: await this.getCostOptimizationSuggestions(start, end)
        }
      });
    } catch (error) {
      logger.error('Get cost analytics error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get cost analytics'
      });
    }
  };

  // Efficiency Analytics - UI Performance Metrics screen
  getEfficiencyAnalytics = async (req: Request, res: Response) => {
    try {
      const {
        timeFrame = '30d',
        metricType = 'all'
      } = req.query;

      const { start, end } = this.calculateDateRange(timeFrame as string);

      // Overall Equipment Effectiveness (OEE) calculation
      const oeeData = await this.calculateOEE(start, end);

      // Operator efficiency metrics
      const operatorEfficiency = await this.getOperatorEfficiencyMetrics(start, end);

      // Work center efficiency
      const workCenterEfficiency = await this.getWorkCenterEfficiencyMetrics(start, end);

      // Production line efficiency
      const lineEfficiency = await this.getProductionLineEfficiency(start, end);

      // Throughput analysis
      const throughputAnalysis = await this.getThroughputAnalysis(start, end);

      // Cycle time analysis
      const cycleTimeAnalysis = await this.getCycleTimeAnalysis(start, end);

      // Setup time analysis
      const setupTimeAnalysis = await this.getSetupTimeAnalysis(start, end);

      res.json({
        success: true,
        data: {
          oee: oeeData,
          efficiency: {
            operator: operatorEfficiency,
            workCenter: workCenterEfficiency,
            productionLine: lineEfficiency
          },
          performance: {
            throughput: throughputAnalysis,
            cycleTime: cycleTimeAnalysis,
            setupTime: setupTimeAnalysis
          },
          benchmarks: await this.getEfficiencyBenchmarks(),
          trends: await this.getEfficiencyTrends(start, end),
          improvements: await this.getEfficiencyImprovements(start, end)
        }
      });
    } catch (error) {
      logger.error('Get efficiency analytics error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get efficiency analytics'
      });
    }
  };

  // Generate Custom Reports - UI Custom Reports screen
  generateCustomReport = async (req: Request, res: Response) => {
    try {
      const {
        reportType,
        parameters,
        timeFrame,
        format = 'json'
      } = req.body;

      let reportData: any = {};

      switch (reportType) {
        case 'production_summary':
          reportData = await this.generateProductionSummaryReport(parameters);
          break;
        case 'quality_report':
          reportData = await this.generateQualityReport(parameters);
          break;
        case 'cost_analysis':
          reportData = await this.generateCostAnalysisReport(parameters);
          break;
        case 'efficiency_report':
          reportData = await this.generateEfficiencyReport(parameters);
          break;
        case 'inventory_valuation':
          reportData = await this.generateInventoryValuationReport(parameters);
          break;
        default:
          throw new Error('Invalid report type');
      }

      // Add metadata
      reportData.metadata = {
        reportType,
        generatedAt: new Date(),
        generatedBy: req.user?.email,
        parameters,
        timeFrame
      };

      if (format === 'pdf') {
        // Generate PDF (implementation would use a PDF library)
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${reportType}_${Date.now()}.pdf"`);
        // PDF generation logic here
        res.json({ success: true, message: 'PDF generation not implemented yet' });
      } else {
        res.json({
          success: true,
          data: reportData
        });
      }
    } catch (error) {
      logger.error('Generate custom report error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to generate custom report'
      });
    }
  };

  // Real-time Analytics Updates
  getRealtimeMetrics = async (req: Request, res: Response) => {
    try {
      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

      const realtimeData = await Promise.all([
        this.getCurrentProductionStatus(),
        this.getLiveWorkOrderStatus(),
        this.getCurrentEfficiencyMetrics(),
        this.getLiveQualityMetrics(),
        this.getCurrentInventoryAlerts(),
        this.getActiveAlerts()
      ]);

      const [
        production,
        workOrders,
        efficiency,
        quality,
        inventory,
        alerts
      ] = realtimeData;

      const metrics = {
        timestamp: now,
        production,
        workOrders,
        efficiency,
        quality,
        inventory,
        alerts,
        systemStatus: await this.getSystemHealthStatus()
      };

      // Broadcast to connected clients
      this.io.to('analytics_dashboard').emit('realtime_metrics', metrics);

      res.json({
        success: true,
        data: metrics
      });
    } catch (error) {
      logger.error('Get realtime metrics error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get realtime metrics'
      });
    }
  };

  // Helper Methods
  private calculateDateRange(timeFrame: string, startDate?: string, endDate?: string) {
    const end = endDate ? new Date(endDate) : new Date();
    let start: Date;

    if (startDate) {
      start = new Date(startDate);
    } else {
      start = new Date();
      switch (timeFrame) {
        case '7d':
          start.setDate(start.getDate() - 7);
          break;
        case '30d':
          start.setDate(start.getDate() - 30);
          break;
        case '90d':
          start.setDate(start.getDate() - 90);
          break;
        case '1y':
          start.setFullYear(start.getFullYear() - 1);
          break;
        default:
          start.setDate(start.getDate() - 30);
      }
    }

    return { start, end };
  }

  private async getProductionKPIs(start: Date, end: Date) {
    const workOrders = await this.prisma.workOrder.findMany({
      where: {
        createdAt: { gte: start, lte: end },
        state: 'done'
      }
    });

    const totalProduced = workOrders.reduce((sum, wo) => sum + (wo.actualQuantity || 0), 0);
    const totalPlanned = workOrders.reduce((sum, wo) => sum + (wo.manufacturingOrder?.quantityToProduce || 0), 0);
    const onTimeDelivery = workOrders.filter(wo => wo.actualEnd && wo.plannedEnd && wo.actualEnd <= wo.plannedEnd).length;

    return {
      totalProduced,
      totalPlanned,
      productionRate: totalPlanned > 0 ? (totalProduced / totalPlanned) * 100 : 0,
      onTimeDeliveryRate: workOrders.length > 0 ? (onTimeDelivery / workOrders.length) * 100 : 0,
      completedOrders: workOrders.length
    };
  }

  // Additional helper methods would be implemented here...
  private async getQualityMetrics(start: Date, end: Date) {
    // Implementation placeholder
    return { rate: 98.5, defects: 12, rework: 2.3 };
  }

  private async getOperationalEfficiency(start: Date, end: Date) {
    // Implementation placeholder
    return { overall: 87.2, labor: 89.5, machine: 84.8 };
  }

  private async getCostAnalysis(start: Date, end: Date) {
    // Implementation placeholder
    return { total: 125000, perUnit: 12.50, variance: -3.2 };
  }

  private async getPerformanceTrends(start: Date, end: Date) {
    // Implementation placeholder
    return { production: [], quality: [], efficiency: [] };
  }

  private async getWorkCenterUtilization(start: Date, end: Date) {
    // Implementation placeholder
    return [];
  }

  private async getOperatorProductivity(start: Date, end: Date) {
    // Implementation placeholder
    return [];
  }

  private async getInventoryInsights(start: Date, end: Date) {
    // Implementation placeholder
    return { turnover: 4.2, accuracy: 98.7, value: 500000 };
  }

  private async generateAnalyticsAlerts(start: Date, end: Date) {
    // Implementation placeholder
    return [];
  }

  private async generateRecommendations(start: Date, end: Date) {
    // Implementation placeholder
    return [];
  }

  // Many more helper methods would follow...
}