import { Request, Response } from 'express';
import { mockInventoryService } from '../services/InventoryService';

interface AuthRequest extends Request {
    user?: {
        id: string;
        email: string;
        role: string;
        permissions?: string[];
    };
}

export class SimpleInventoryController {
    // Get all inventory items with optional filters
    async getInventoryItems(req: AuthRequest, res: Response) {
        try {
            const filters = {
                category: req.query.category as string,
                status: req.query.status as string,
                location: req.query.location as string
            };

            const result = await mockInventoryService.getInventoryItems(filters);
            
            if (result.success) {
                res.json(result);
            } else {
                res.status(400).json(result);
            }
        } catch (error) {
            console.error('Error getting inventory items:', error);
            res.status(500).json({ success: false, error: 'Internal server error' });
        }
    }

    // Get single inventory item
    async getInventoryItem(req: AuthRequest, res: Response) {
        try {
            const { id } = req.params;
            const result = await mockInventoryService.getInventoryItem(id);
            
            if (result.success) {
                res.json(result);
            } else {
                res.status(404).json(result);
            }
        } catch (error) {
            console.error('Error getting inventory item:', error);
            res.status(500).json({ success: false, error: 'Internal server error' });
        }
    }

    // Update inventory item
    async updateInventoryItem(req: AuthRequest, res: Response) {
        try {
            const { id } = req.params;
            const userId = req.user?.id || 'anonymous';
            
            const result = await mockInventoryService.updateStock(id, req.body, userId);
            
            if (result.success) {
                res.json(result);
            } else {
                res.status(400).json(result);
            }
        } catch (error) {
            console.error('Error updating inventory item:', error);
            res.status(500).json({ success: false, error: 'Internal server error' });
        }
    }

    // Get stock movements
    async getStockMovements(req: AuthRequest, res: Response) {
        try {
            const filters = {
                productId: req.query.productId as string,
                type: req.query.type as string,
                startDate: req.query.startDate as string,
                endDate: req.query.endDate as string
            };

            const result = await mockInventoryService.getStockMovements(filters);
            
            if (result.success) {
                res.json(result);
            } else {
                res.status(400).json(result);
            }
        } catch (error) {
            console.error('Error getting stock movements:', error);
            res.status(500).json({ success: false, error: 'Internal server error' });
        }
    }

    // Create stock movement
    async createStockMovement(req: AuthRequest, res: Response) {
        try {
            const userId = req.user?.id || 'anonymous';
            const movementData = {
                ...req.body,
                userId
            };

            const result = await mockInventoryService.createStockMovement(movementData);
            
            if (result.success) {
                res.status(201).json(result);
            } else {
                res.status(400).json(result);
            }
        } catch (error) {
            console.error('Error creating stock movement:', error);
            res.status(500).json({ success: false, error: 'Internal server error' });
        }
    }

    // Get stock alerts
    async getStockAlerts(req: AuthRequest, res: Response) {
        try {
            const result = await mockInventoryService.getStockAlerts();
            
            if (result.success) {
                res.json(result);
            } else {
                res.status(400).json(result);
            }
        } catch (error) {
            console.error('Error getting stock alerts:', error);
            res.status(500).json({ success: false, error: 'Internal server error' });
        }
    }

    // Acknowledge stock alert
    async acknowledgeAlert(req: AuthRequest, res: Response) {
        try {
            const { id } = req.params;
            const userId = req.user?.id || 'anonymous';
            
            const result = await mockInventoryService.acknowledgeAlert(id, userId);
            
            if (result.success) {
                res.json(result);
            } else {
                res.status(404).json(result);
            }
        } catch (error) {
            console.error('Error acknowledging alert:', error);
            res.status(500).json({ success: false, error: 'Internal server error' });
        }
    }

    // Get warehouses
    async getWarehouses(req: AuthRequest, res: Response) {
        try {
            const result = await mockInventoryService.getWarehouses();
            
            if (result.success) {
                res.json(result);
            } else {
                res.status(400).json(result);
            }
        } catch (error) {
            console.error('Error getting warehouses:', error);
            res.status(500).json({ success: false, error: 'Internal server error' });
        }
    }

    // Get inventory analytics
    async getInventoryAnalytics(req: AuthRequest, res: Response) {
        try {
            const result = await mockInventoryService.getInventoryAnalytics();
            
            if (result.success) {
                res.json(result);
            } else {
                res.status(400).json(result);
            }
        } catch (error) {
            console.error('Error getting inventory analytics:', error);
            res.status(500).json({ success: false, error: 'Internal server error' });
        }
    }
}

export const inventoryController = new SimpleInventoryController();