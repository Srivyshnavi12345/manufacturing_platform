import { Request, Response } from 'express';
import ManufacturingService from '../services/ManufacturingService';

interface AuthRequest extends Request {
    user?: { user_id: string; role: string };
}

export class ManufacturingController {
    private manufacturingService: ManufacturingService;

    constructor() {
        this.manufacturingService = new ManufacturingService();
    }

    // Create Manufacturing Order
    async createOrder(req: Request, res: Response): Promise<void> {
        try {
            const orderData = req.body;
            const newOrder = await this.manufacturingService.createManufacturingOrder(orderData);
            res.status(201).json({
                success: true,
                data: newOrder,
                message: 'Manufacturing order created successfully'
            });
        } catch (error) {
            console.error('Error creating manufacturing order:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to create manufacturing order',
                message: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    // Get Manufacturing Orders
    async getOrders(req: Request, res: Response): Promise<void> {
        try {
            const { status, priority, product_id } = req.query;
            const filters = {
                status: status as string,
                priority: priority as string,
                product_id: product_id as string
            };
            
            const orders = await this.manufacturingService.getManufacturingOrders(filters);
            res.status(200).json({
                success: true,
                data: orders,
                message: 'Manufacturing orders retrieved successfully'
            });
        } catch (error) {
            console.error('Error getting manufacturing orders:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to retrieve manufacturing orders',
                message: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    // Update Manufacturing Order
    async updateOrder(req: Request, res: Response): Promise<void> {
        try {
            const { id } = req.params;
            const updateData = req.body;
            const updatedOrder = await this.manufacturingService.updateManufacturingOrder(id, updateData);
            
            if (!updatedOrder) {
                res.status(404).json({
                    success: false,
                    error: 'Manufacturing order not found',
                    message: `Order with ID ${id} does not exist`
                });
                return;
            }

            res.status(200).json({
                success: true,
                data: updatedOrder,
                message: 'Manufacturing order updated successfully'
            });
        } catch (error) {
            console.error('Error updating manufacturing order:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to update manufacturing order',
                message: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    // Delete Manufacturing Order
    async deleteOrder(req: Request, res: Response): Promise<void> {
        try {
            const { id } = req.params;
            const deleted = await this.manufacturingService.deleteManufacturingOrder(id);
            
            if (!deleted) {
                res.status(404).json({
                    success: false,
                    error: 'Manufacturing order not found',
                    message: `Order with ID ${id} does not exist`
                });
                return;
            }

            res.status(200).json({
                success: true,
                message: 'Manufacturing order deleted successfully'
            });
        } catch (error) {
            console.error('Error deleting manufacturing order:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to delete manufacturing order',
                message: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    // Get Products
    async getProducts(req: Request, res: Response): Promise<void> {
        try {
            const products = await this.manufacturingService.getProducts();
            res.status(200).json({
                success: true,
                data: products,
                message: 'Products retrieved successfully'
            });
        } catch (error) {
            console.error('Error getting products:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to retrieve products',
                message: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    // Get BOMs
    async getBOMs(req: Request, res: Response): Promise<void> {
        try {
            const boms = await this.manufacturingService.getBOMs();
            res.status(200).json({
                success: true,
                data: boms,
                message: 'BOMs retrieved successfully'
            });
        } catch (error) {
            console.error('Error getting BOMs:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to retrieve BOMs',
                message: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    // Get Work Centers
    async getWorkCenters(req: Request, res: Response): Promise<void> {
        try {
            const workCenters = await this.manufacturingService.getWorkCenters();
            res.status(200).json({
                success: true,
                data: workCenters,
                message: 'Work centers retrieved successfully'
            });
        } catch (error) {
            console.error('Error getting work centers:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to retrieve work centers',
                message: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    // Get Analytics
    async getAnalytics(req: Request, res: Response): Promise<void> {
        try {
            const analytics = await this.manufacturingService.getProductionAnalytics();
            res.status(200).json({
                success: true,
                data: analytics,
                message: 'Production analytics retrieved successfully'
            });
        } catch (error) {
            console.error('Error getting analytics:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to retrieve analytics',
                message: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }

    // Health Check
    async healthCheck(req: Request, res: Response): Promise<void> {
        try {
            res.status(200).json({
                success: true,
                service: 'manufacturing-controller',
                status: 'healthy',
                timestamp: new Date().toISOString()
            });
        } catch (error) {
            console.error('Health check failed:', error);
            res.status(503).json({
                success: false,
                service: 'manufacturing-controller',
                status: 'unhealthy',
                timestamp: new Date().toISOString(),
                error: error instanceof Error ? error.message : 'Unknown error'
            });
        }
    }
}