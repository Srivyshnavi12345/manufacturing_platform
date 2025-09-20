import express from 'express';
import { ManufacturingController } from '../controllers/manufacturingController';

const router: express.Router = express.Router();
const controller = new ManufacturingController();

// Quality Inspection Routes
router.post('/', controller.createQualityInspection.bind(controller));
router.put('/:id', controller.updateQualityInspection.bind(controller));
router.get('/', controller.getQualityInspections.bind(controller));

export default router;