import express from 'express';
import { ManufacturingController } from '../controllers/ManufacturingController';

const router: express.Router = express.Router();
const controller = new ManufacturingController();

// Manufacturing Orders Routes
router.post('/', controller.createOrder.bind(controller));
router.get('/', controller.getOrders.bind(controller));
router.put('/:id', controller.updateOrder.bind(controller));
router.delete('/:id', controller.deleteOrder.bind(controller));
router.get('/analytics', controller.getAnalytics.bind(controller));

export default router;