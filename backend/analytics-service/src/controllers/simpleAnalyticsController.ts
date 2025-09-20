import { Request, Response } from 'express';
import { analyticsService } from '../services/AnalyticsService';

// Simple logger
const logger = {
  info: (message: string, ...args: any[]) => console.log(`[INFO] ${message}`, ...args),
  error: (message: string, ...args: any[]) => console.error(`[ERROR] ${message}`, ...args)
};

export const analyticsController = {
  // Get all KPIs
  async getKPIs(req: Request, res: Response) {
    try {
      const { category } = req.query;
      const kpis = await analyticsService.getKPIs(category as string);
      
      res.json({
        success: true,
        data: kpis,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('Error getting KPIs:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get KPIs',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  // Get production metrics
  async getProductionMetrics(req: Request, res: Response) {
    try {
      const { startDate, endDate } = req.query;
      const dateRange = startDate && endDate ? { 
        startDate: startDate as string, 
        endDate: endDate as string 
      } : undefined;
      
      const metrics = await analyticsService.getProductionMetrics(dateRange);
      
      res.json({
        success: true,
        data: metrics,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('Error getting production metrics:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get production metrics',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  // Get inventory analytics
  async getInventoryAnalytics(req: Request, res: Response) {
    try {
      const analytics = await analyticsService.getInventoryAnalytics();
      
      res.json({
        success: true,
        data: analytics,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('Error getting inventory analytics:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get inventory analytics',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  // Get quality metrics
  async getQualityMetrics(req: Request, res: Response) {
    try {
      const metrics = await analyticsService.getQualityMetrics();
      
      res.json({
        success: true,
        data: metrics,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('Error getting quality metrics:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get quality metrics',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  // Get financial metrics
  async getFinancialMetrics(req: Request, res: Response) {
    try {
      const metrics = await analyticsService.getFinancialMetrics();
      
      res.json({
        success: true,
        data: metrics,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('Error getting financial metrics:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get financial metrics',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  // Get role-specific dashboard data
  async getDashboardData(req: Request, res: Response) {
    try {
      const { role } = req.params;
      
      if (!['manufacturing_manager', 'quality_controller', 'operator'].includes(role)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid role',
          message: 'Role must be one of: manufacturing_manager, quality_controller, operator'
        });
      }
      
      const dashboardData = await analyticsService.getDashboardData(role as any);
      
      res.json({
        success: true,
        data: dashboardData,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('Error getting dashboard data:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get dashboard data',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  // Get real-time metrics
  async getRealTimeMetrics(req: Request, res: Response) {
    try {
      const metrics = await analyticsService.getRealTimeMetrics();
      
      res.json({
        success: true,
        data: metrics,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('Error getting real-time metrics:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get real-time metrics',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  // Get comprehensive analytics report
  async getComprehensiveReport(req: Request, res: Response) {
    try {
      const report = await analyticsService.getComprehensiveReport();
      
      res.json({
        success: true,
        data: report,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('Error getting comprehensive report:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get comprehensive report',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  // Acknowledge alert
  async acknowledgeAlert(req: Request, res: Response) {
    try {
      const { alertId } = req.params;
      const alert = await analyticsService.acknowledgeAlert(alertId);
      
      if (!alert) {
        return res.status(404).json({
          success: false,
          error: 'Alert not found',
          message: `Alert with ID ${alertId} not found`
        });
      }
      
      res.json({
        success: true,
        data: alert,
        message: 'Alert acknowledged successfully',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('Error acknowledging alert:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to acknowledge alert',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  // Get production trends
  async getProductionTrends(req: Request, res: Response) {
    try {
      const { days } = req.query;
      const daysNum = days ? parseInt(days as string) : 30;
      
      if (isNaN(daysNum) || daysNum < 1 || daysNum > 365) {
        return res.status(400).json({
          success: false,
          error: 'Invalid days parameter',
          message: 'Days must be a number between 1 and 365'
        });
      }
      
      const trends = await analyticsService.getProductionTrends(daysNum);
      
      res.json({
        success: true,
        data: trends,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('Error getting production trends:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get production trends',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  // Run monitoring cycle (triggers notifications)
  async runMonitoringCycle(req: Request, res: Response) {
    try {
      await analyticsService.runMonitoringCycle();
      
      res.json({
        success: true,
        message: 'Analytics monitoring cycle completed successfully',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('Error running monitoring cycle:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to run monitoring cycle',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  // Generate daily report
  async generateDailyReport(req: Request, res: Response) {
    try {
      await analyticsService.generateDailyReport();
      
      res.json({
        success: true,
        message: 'Daily report generated and notification sent',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('Error generating daily report:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to generate daily report',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
};