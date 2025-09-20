import { Request, Response } from 'express';
import { productionService } from '../services/ProductionService';

// Simple logger
const logger = {
  info: (message: string, ...args: any[]) => console.log(`[INFO] ${message}`, ...args),
  error: (message: string, ...args: any[]) => console.error(`[ERROR] ${message}`, ...args)
};

export const productionController = {
  // Work Order endpoints
  async getWorkOrders(req: Request, res: Response) {
    try {
      const { status, workCenterId, operatorId, priority } = req.query;
      const result = await productionService.getWorkOrders({
        status,
        workCenterId,
        operatorId,
        priority
      });
      
      res.json({
        success: true,
        data: result.data,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('Error getting work orders:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get work orders',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async getWorkOrder(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const result = await productionService.getWorkOrder(id);
      
      if (!result.success) {
        return res.status(404).json({
          success: false,
          error: result.error,
          message: `Work order with ID ${id} not found`
        });
      }
      
      res.json({
        success: true,
        data: result.data,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('Error getting work order:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get work order',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async updateWorkOrder(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const updates = req.body;
      
      const result = await productionService.updateWorkOrder(id, updates);
      
      if (!result.success) {
        return res.status(404).json({
          success: false,
          error: result.error,
          message: `Work order with ID ${id} not found`
        });
      }
      
      res.json({
        success: true,
        data: result.data,
        message: 'Work order updated successfully',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('Error updating work order:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update work order',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async startWorkOrder(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { operatorId } = req.body;
      
      if (!operatorId) {
        return res.status(400).json({
          success: false,
          error: 'Missing operatorId',
          message: 'Operator ID is required to start work order'
        });
      }
      
      const result = await productionService.startWorkOrder(id, operatorId);
      
      if (!result.success) {
        return res.status(404).json({
          success: false,
          error: result.error,
          message: `Work order with ID ${id} not found`
        });
      }
      
      res.json({
        success: true,
        data: result.data,
        message: 'Work order started successfully',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('Error starting work order:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to start work order',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async completeWorkOrder(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { actualQuantity } = req.body;
      
      if (actualQuantity === undefined) {
        return res.status(400).json({
          success: false,
          error: 'Missing actualQuantity',
          message: 'Actual quantity is required to complete work order'
        });
      }
      
      const result = await productionService.completeWorkOrder(id, actualQuantity);
      
      if (!result.success) {
        return res.status(404).json({
          success: false,
          error: result.error,
          message: `Work order with ID ${id} not found`
        });
      }
      
      res.json({
        success: true,
        data: result.data,
        message: 'Work order completed successfully',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('Error completing work order:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to complete work order',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  // Work Center endpoints
  async getWorkCenters(req: Request, res: Response) {
    try {
      const result = await productionService.getWorkCenters();
      
      res.json({
        success: true,
        data: result.data,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('Error getting work centers:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get work centers',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async getWorkCenter(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const result = await productionService.getWorkCenter(id);
      
      if (!result.success) {
        return res.status(404).json({
          success: false,
          error: result.error,
          message: `Work center with ID ${id} not found`
        });
      }
      
      res.json({
        success: true,
        data: result.data,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('Error getting work center:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get work center',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  // Production metrics
  async getProductionMetrics(req: Request, res: Response) {
    try {
      const { workCenterId, date, shift } = req.query;
      const result = await productionService.getProductionMetrics({
        workCenterId,
        date,
        shift
      });
      
      res.json({
        success: true,
        data: result.data,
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

  // Quality checks
  async getQualityChecks(req: Request, res: Response) {
    try {
      const { workOrderId } = req.query;
      const result = await productionService.getQualityChecks(workOrderId as string);
      
      res.json({
        success: true,
        data: result.data,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('Error getting quality checks:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get quality checks',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async createQualityCheck(req: Request, res: Response) {
    try {
      const qualityCheckData = req.body;
      const result = await productionService.createQualityCheck(qualityCheckData);
      
      res.status(201).json({
        success: true,
        data: result.data,
        message: 'Quality check created successfully',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('Error creating quality check:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to create quality check',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  // Production alerts
  async getProductionAlerts(req: Request, res: Response) {
    try {
      const result = await productionService.getProductionAlerts();
      
      res.json({
        success: true,
        data: result.data,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('Error getting production alerts:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get production alerts',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  async acknowledgeAlert(req: Request, res: Response) {
    try {
      const { alertId } = req.params;
      const { userId } = req.body;
      
      if (!userId) {
        return res.status(400).json({
          success: false,
          error: 'Missing userId',
          message: 'User ID is required to acknowledge alert'
        });
      }
      
      const result = await productionService.acknowledgeAlert(alertId, userId);
      
      if (!result.success) {
        return res.status(404).json({
          success: false,
          error: result.error,
          message: `Alert with ID ${alertId} not found`
        });
      }
      
      res.json({
        success: true,
        data: result.data,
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

  async createProductionAlert(req: Request, res: Response) {
    try {
      const alertData = req.body;
      
      // Validate required fields
      if (!alertData.type || !alertData.title || !alertData.message || !alertData.severity) {
        return res.status(400).json({
          success: false,
          error: 'Missing required fields',
          message: 'type, title, message, and severity are required'
        });
      }
      
      const result = await productionService.createProductionAlert(alertData);
      
      res.status(201).json({
        success: true,
        data: result.data,
        message: 'Production alert created and notification sent',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('Error creating production alert:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to create production alert',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  // Production plans
  async getProductionPlans(req: Request, res: Response) {
    try {
      const result = await productionService.getProductionPlans();
      
      res.json({
        success: true,
        data: result.data,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('Error getting production plans:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get production plans',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  },

  // Dashboard
  async getProductionDashboard(req: Request, res: Response) {
    try {
      const result = await productionService.getProductionDashboard();
      
      res.json({
        success: true,
        data: result.data,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      logger.error('Error getting production dashboard:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get production dashboard',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  }
};