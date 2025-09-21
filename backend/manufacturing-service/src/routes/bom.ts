import express from 'express';
import { ManufacturingController } from '../controllers/ManufacturingController';

const router: express.Router = express.Router();
const controller = new ManufacturingController();

// BOM Routes
router.get('/', controller.getBOMs.bind(controller));
router.get('/product/:productId', (req, res) => {
    res.json({ success: true, data: [], message: 'BOM by product not implemented yet' });
});

export default router;