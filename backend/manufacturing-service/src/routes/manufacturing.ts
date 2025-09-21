import express from 'express';
import { ManufacturingController } from '../controllers/ManufacturingController';
import ManufacturingService from '../services/ManufacturingService';

const router: express.Router = express.Router();
const controller = new ManufacturingController();
const manufacturingService = new ManufacturingService();

// Manufacturing Orders
router.post('/orders', controller.createOrder.bind(controller));
router.get('/orders', controller.getOrders.bind(controller));
router.put('/orders/:id', controller.updateOrder.bind(controller));
router.delete('/orders/:id', controller.deleteOrder.bind(controller));

// Products
router.get('/products', controller.getProducts.bind(controller));

// Operators - Direct implementation
router.get('/operators', async (req, res) => {
    try {
        const result = await manufacturingService.getOperators();
        res.json(result);
    } catch (error) {
        console.error('Error getting operators:', error);
        res.status(500).json({ success: false, error: 'Internal server error' });
    }
});

router.get('/operators/available', async (req, res) => {
    try {
        const result = await manufacturingService.getAvailableOperators();
        res.json(result);
    } catch (error) {
        console.error('Error getting available operators:', error);
        res.status(500).json({ success: false, error: 'Internal server error' });
    }
});

// Work Orders - Direct implementation
router.get('/work-orders', async (req, res) => {
    try {
        const result = await manufacturingService.getAllWorkOrders();
        res.json(result);
    } catch (error) {
        console.error('Error getting work orders:', error);
        res.status(500).json({ success: false, error: 'Internal server error' });
    }
});

router.get('/work-orders/operator/:operatorId', async (req, res) => {
    try {
        const { operatorId } = req.params;
        const result = await manufacturingService.getOperatorWorkOrders(operatorId);
        res.json(result);
    } catch (error) {
        console.error('Error getting operator work orders:', error);
        res.status(500).json({ success: false, error: 'Internal server error' });
    }
});

router.put('/work-orders/:id/status', async (req, res) => {
    try {
        const { id } = req.params;
        const { status, operatorId } = req.body;
        const result = await manufacturingService.updateWorkOrderStatus(id, status, operatorId);
        res.json(result);
    } catch (error) {
        console.error('Error updating work order status:', error);
        res.status(500).json({ success: false, error: 'Internal server error' });
    }
});

// BOMs
router.get('/boms', controller.getBOMs.bind(controller));

// Work Centers
router.get('/work-centers', controller.getWorkCenters.bind(controller));

// Analytics
router.get('/analytics', controller.getAnalytics.bind(controller));

// Health Check
router.get('/health', controller.healthCheck.bind(controller));

export default router;