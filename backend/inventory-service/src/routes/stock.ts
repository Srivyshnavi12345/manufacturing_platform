import express, { Router } from 'express';
import { StockService } from '../services/StockService';

const router: Router = express.Router();

export default function stockRoutes(stockService: StockService): Router {
  // GET /api/inventory/stock - Get all stock levels
  router.get('/', async (req, res) => {
    try {
      const { 
        page = 1, 
        limit = 20, 
        search, 
        category, 
        warehouse,
        status,
        sortBy = 'name',
        sortOrder = 'asc'
      } = req.query;

      const filters = {
        search: search as string,
        category: category as string,
        warehouse: warehouse as string,
        status: status as string
      };

      const pagination = {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        sortBy: sortBy as string,
        sortOrder: sortOrder as 'asc' | 'desc'
      };

      const result = await stockService.getStockLevels(filters, pagination);

      res.json({
        success: true,
        data: result.items,
        pagination: {
          page: result.page,
          limit: result.limit,
          total: result.total,
          totalPages: result.totalPages
        }
      });
    } catch (error) {
      console.error('Get stock levels error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve stock levels'
      });
    }
  });

  // GET /api/inventory/stock/dashboard - Inventory dashboard metrics
  router.get('/dashboard', async (_req, res) => {
    try {
      const dashboard = await stockService.getInventoryDashboard();
      res.json({
        success: true,
        data: dashboard
      });
    } catch (error) {
      console.error('Get inventory dashboard error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to load inventory dashboard'
      });
    }
  });

  // GET /api/inventory/stock/alerts - Stock alerts
  router.get('/alerts', async (_req, res) => {
    try {
      const alerts = await stockService.getStockAlerts();
      res.json({
        success: true,
        data: alerts
      });
    } catch (error) {
      console.error('Get stock alerts error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve stock alerts'
      });
    }
  });

  // GET /api/inventory/stock/:productId - Get stock for specific product
  router.get('/:productId', async (req, res) => {
    try {
      const { productId } = req.params;
      const stock = await stockService.getProductStock(productId);
      
      if (!stock) {
        return res.status(404).json({
          success: false,
          error: 'Product stock not found'
        });
      }

      return res.json({
        success: true,
        data: stock
      });
    } catch (error) {
      console.error('Get product stock error:', error);
      return res.status(500).json({
        success: false,
        error: 'Failed to retrieve product stock'
      });
    }
  });

  // POST /api/inventory/stock/adjust - Adjust stock levels
  router.post('/adjust', async (req, res) => {
    try {
      const { productId, warehouseId, quantity, reason, notes } = req.body;
      const userId = 'system'; // TODO: Get from auth middleware

      const adjustment = await stockService.adjustStock({
        productId,
        warehouseId,
        quantity,
        reason,
        notes,
        adjustedBy: userId
      });

      res.status(201).json({
        success: true,
        data: adjustment,
        message: 'Stock adjustment completed successfully'
      });
    } catch (error) {
      console.error('Stock adjustment error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to adjust stock'
      });
    }
  });

  // POST /api/inventory/stock/reserve - Reserve stock for manufacturing order
  router.post('/reserve', async (req, res) => {
    try {
      const { manufacturingOrderId, items } = req.body;
      const userId = 'system'; // TODO: Get from auth middleware

      const reservation = await stockService.reserveStock({
        manufacturingOrderId,
        items,
        reservedBy: userId
      });

      res.status(201).json({
        success: true,
        data: reservation,
        message: 'Stock reserved successfully'
      });
    } catch (error) {
      console.error('Stock reservation error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to reserve stock';
      res.status(400).json({
        success: false,
        error: errorMessage
      });
    }
  });

  // PUT /api/inventory/stock/release/:reservationId - Release stock reservation
  router.put('/release/:reservationId', async (req, res) => {
    try {
      const { reservationId } = req.params;
      const userId = 'system'; // TODO: Get from auth middleware

      await stockService.releaseStockReservation(reservationId, userId);

      res.json({
        success: true,
        message: 'Stock reservation released successfully'
      });
    } catch (error) {
      console.error('Release stock reservation error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to release stock reservation'
      });
    }
  });

  return router;
}