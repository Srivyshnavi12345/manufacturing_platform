import express from 'express';
import { ManufacturingController } from '../controllers/manufacturingController';

const router: express.Router = express.Router();
const controller = new ManufacturingController();

// BOM Routes
router.post('/', controller.createBOM.bind(controller));
router.get('/product/:productId', controller.getBOMByProduct.bind(controller));
router.put('/:id', controller.updateBOM.bind(controller));

export default router;