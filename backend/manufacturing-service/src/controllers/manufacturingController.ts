import { Request, Response } from 'express';
import ManufacturingService from '../services/ManufacturingService';
import { JwtPayload } from '../../../shared/src/types';

interface AuthRequest extends Request {
    user?: JwtPayload;
}

export class ManufacturingController {
    private manufacturingService: ManufacturingService;

    constructor() {
        this.manufacturingService = new ManufacturingService();
    }

    // Manufacturing Orders
    async createOrder(req: AuthRequest, res: Response): Promise<void> {
        try {
            const userId = req.user?.user_id || 'anonymous';
            const result = await this.manufacturingService.createManufacturingOrder(req.body, userId);
            
            if (result.success) {
                res.status(201).json(result);
            } else {
                res.status(400).json(result);
            }
        } catch (error) {
            console.error('Error creating manufacturing order:', error);
            res.status(500).json({ success: false, error: 'Internal server error' });
        }
    }

    async getOrders(req: AuthRequest, res: Response): Promise<void> {
        try {
            const filters = {
                status: req.query.status as string,
                priority: req.query.priority as string,
                assignedTo: req.query.assignedTo as string
            };

            const result = await this.manufacturingService.getManufacturingOrders(filters);
            
            if (result.success) {
                res.json(result);
            } else {
                res.status(400).json(result);
            }
        } catch (error) {
            console.error('Error getting manufacturing orders:', error);
            res.status(500).json({ success: false, error: 'Internal server error' });
        }
    }

    async updateOrder(req: AuthRequest, res: Response): Promise<void> {
        try {
            const { id } = req.params;
            const userId = req.user?.user_id || 'anonymous';
            
            const result = await this.manufacturingService.updateManufacturingOrder(id, req.body, userId);
            
            if (result.success) {
                res.json(result);
            } else {
                res.status(400).json(result);
            }
        } catch (error) {
            console.error('Error updating manufacturing order:', error);
            res.status(500).json({ success: false, error: 'Internal server error' });
        }
    }

    async deleteOrder(req: AuthRequest, res: Response): Promise<void> {
        try {
            const { id } = req.params;
            const result = await this.manufacturingService.deleteManufacturingOrder(id);
            
            if (result.success) {
                res.json(result);
            } else {
                res.status(400).json(result);
            }
        } catch (error) {
            console.error('Error deleting manufacturing order:', error);
            res.status(500).json({ success: false, error: 'Internal server error' });
        }
    }

    async getAnalytics(req: AuthRequest, res: Response): Promise<void> {
        try {
            const dateRange = {
                startDate: req.query.startDate as string,
                endDate: req.query.endDate as string
            };

            const result = await this.manufacturingService.getProductionAnalytics(dateRange);
            
            if (result.success) {
                res.json(result);
            } else {
                res.status(400).json(result);
            }
        } catch (error) {
            console.error('Error getting analytics:', error);
            res.status(500).json({ success: false, error: 'Internal server error' });
        }
    }

    // Work Orders
    async createWorkOrder(req: AuthRequest, res: Response) {
        try {
            const userId = req.user?.user_id || 'anonymous';
            const result = await this.manufacturingService.createWorkOrder(req.body, userId);
            
            if (result.success) {
                res.status(201).json(result);
            } else {
                res.status(400).json(result);
            }
        } catch (error) {
            console.error('Error creating work order:', error);
            res.status(500).json({ success: false, error: 'Internal server error' });
        }
    }

    async getOperatorWorkOrders(req: AuthRequest, res: Response) {
        try {
            const { operatorId } = req.params;
            const result = await this.manufacturingService.getWorkOrdersForOperator(operatorId);
            
            if (result.success) {
                res.json(result);
            } else {
                res.status(400).json(result);
            }
        } catch (error) {
            console.error('Error getting operator work orders:', error);
            res.status(500).json({ success: false, error: 'Internal server error' });
        }
    }

    async updateWorkOrderStatus(req: AuthRequest, res: Response) {
        try {
            const { id } = req.params;
            const { status, timeLog } = req.body;
            const userId = req.user?.user_id || 'anonymous';

            const result = await this.manufacturingService.updateWorkOrderStatus(id, status, userId, timeLog);
            
            if (result.success) {
                res.json(result);
            } else {
                res.status(400).json(result);
            }
        } catch (error) {
            console.error('Error updating work order status:', error);
            res.status(500).json({ success: false, error: 'Internal server error' });
        }
    }

    async getWorkOrderAnalytics(req: AuthRequest, res: Response) {
        try {
            const operatorId = req.query.operatorId as string;
            const result = await this.manufacturingService.getWorkOrderAnalytics(operatorId);
            
            if (result.success) {
                res.json(result);
            } else {
                res.status(400).json(result);
            }
        } catch (error) {
            console.error('Error getting work order analytics:', error);
            res.status(500).json({ success: false, error: 'Internal server error' });
        }
    }

    // BOM Management
    async createBOM(req: AuthRequest, res: Response) {
        try {
            const userId = req.user?.user_id || 'anonymous';
            const result = await this.manufacturingService.createBOM(req.body, userId);
            
            if (result.success) {
                res.status(201).json(result);
            } else {
                res.status(400).json(result);
            }
        } catch (error) {
            console.error('Error creating BOM:', error);
            res.status(500).json({ success: false, error: 'Internal server error' });
        }
    }

    async getBOMByProduct(req: AuthRequest, res: Response) {
        try {
            const { productId } = req.params;
            const result = await this.manufacturingService.getBOMByProduct(productId);
            
            if (result.success) {
                res.json(result);
            } else {
                res.status(400).json(result);
            }
        } catch (error) {
            console.error('Error getting BOM by product:', error);
            res.status(500).json({ success: false, error: 'Internal server error' });
        }
    }

    async updateBOM(req: AuthRequest, res: Response) {
        try {
            const { id } = req.params;
            const userId = req.user?.user_id || 'anonymous';
            
            const result = await this.manufacturingService.updateBOM(id, req.body, userId);
            
            if (result.success) {
                res.json(result);
            } else {
                res.status(400).json(result);
            }
        } catch (error) {
            console.error('Error updating BOM:', error);
            res.status(500).json({ success: false, error: 'Internal server error' });
        }
    }

    // Quality Control
    async createQualityInspection(req: AuthRequest, res: Response) {
        try {
            const userId = req.user?.user_id || 'anonymous';
            const result = await this.manufacturingService.createQualityInspection(req.body, userId);
            
            if (result.success) {
                res.status(201).json(result);
            } else {
                res.status(400).json(result);
            }
        } catch (error) {
            console.error('Error creating quality inspection:', error);
            res.status(500).json({ success: false, error: 'Internal server error' });
        }
    }

    async updateQualityInspection(req: AuthRequest, res: Response) {
        try {
            const { id } = req.params;
            const { result, notes } = req.body;
            const userId = req.user?.user_id || 'anonymous';

            const updateResult = await this.manufacturingService.updateQualityInspection(id, result, notes, userId);
            
            if (updateResult.success) {
                res.json(updateResult);
            } else {
                res.status(400).json(updateResult);
            }
        } catch (error) {
            console.error('Error updating quality inspection:', error);
            res.status(500).json({ success: false, error: 'Internal server error' });
        }
    }

    async getQualityInspections(req: AuthRequest, res: Response) {
        try {
            const filters = {
                status: req.query.status as string,
                inspectorId: req.query.inspectorId as string,
                result: req.query.result as string
            };

            const result = await this.manufacturingService.getQualityInspections(filters);
            
            if (result.success) {
                res.json(result);
            } else {
                res.status(400).json(result);
            }
        } catch (error) {
            console.error('Error getting quality inspections:', error);
            res.status(500).json({ success: false, error: 'Internal server error' });
        }
    }

    // Manufacturing Order Status Updates with Notifications
    async startOrder(req: AuthRequest, res: Response) {
        try {
            const { id } = req.params;
            const result = await this.manufacturingService.startManufacturingOrder(id, req.body);
            
            if (result.success) {
                res.json(result);
            } else {
                res.status(400).json(result);
            }
        } catch (error) {
            console.error('Error starting manufacturing order:', error);
            res.status(500).json({ success: false, error: 'Internal server error' });
        }
    }

    async completeOrder(req: AuthRequest, res: Response) {
        try {
            const { id } = req.params;
            const result = await this.manufacturingService.completeManufacturingOrder(id, req.body);
            
            if (result.success) {
                res.json(result);
            } else {
                res.status(400).json(result);
            }
        } catch (error) {
            console.error('Error completing manufacturing order:', error);
            res.status(500).json({ success: false, error: 'Internal server error' });
        }
    }

    async cancelOrder(req: AuthRequest, res: Response) {
        try {
            const { id } = req.params;
            const result = await this.manufacturingService.cancelManufacturingOrder(id, req.body);
            
            if (result.success) {
                res.json(result);
            } else {
                res.status(400).json(result);
            }
        } catch (error) {
            console.error('Error cancelling manufacturing order:', error);
            res.status(500).json({ success: false, error: 'Internal server error' });
        }
    }
}