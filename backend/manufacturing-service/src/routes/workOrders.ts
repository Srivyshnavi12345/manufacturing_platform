import express from 'express';
import { ManufacturingController } from '../controllers/manufacturingController';

const router: express.Router = express.Router();
const controller = new ManufacturingController();

// Work Orders Routes
router.post('/', controller.createWorkOrder.bind(controller));
router.get('/operator/:operatorId', controller.getOperatorWorkOrders.bind(controller));
router.put('/:id/status', controller.updateWorkOrderStatus.bind(controller));
router.get('/analytics', controller.getWorkOrderAnalytics.bind(controller));

export default router;