import express from 'express';
import { ManufacturingController } from '../controllers/manufacturingController';

const router: express.Router = express.Router();
const controller = new ManufacturingController();

// Manufacturing Orders Routes
router.post('/', controller.createOrder.bind(controller));
router.get('/', controller.getOrders.bind(controller));
router.put('/:id', controller.updateOrder.bind(controller));
router.delete('/:id', controller.deleteOrder.bind(controller));
router.get('/analytics', controller.getAnalytics.bind(controller));

// Manufacturing Order Status Updates with Notifications
router.post('/:id/start', controller.startOrder.bind(controller));
router.post('/:id/complete', controller.completeOrder.bind(controller));
router.post('/:id/cancel', controller.cancelOrder.bind(controller));

export default router;