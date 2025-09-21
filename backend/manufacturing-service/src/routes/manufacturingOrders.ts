import { Router } from 'express';
import { ManufacturingOrderController } from '../controllers/ManufacturingOrderController';
import { authMiddleware } from '../../../shared/src/middleware/auth';
import { roleGuard } from '../../../shared/src/middleware/roleGuard';

const router = Router();
const manufacturingOrderController = new ManufacturingOrderController();

// Dashboard Metrics - Real-time KPIs
router.get('/dashboard', 
  authMiddleware, 
  manufacturingOrderController.getDashboardMetrics
);

// Manufacturing Orders CRUD
router.get('/orders', 
  authMiddleware,
  manufacturingOrderController.getOrders
);

router.post('/orders', 
  authMiddleware,
  roleGuard(['manufacturing_manager', 'admin']),
  manufacturingOrderController.createOrder
);

router.get('/orders/:id', 
  authMiddleware,
  manufacturingOrderController.getOrderDetails
);

router.put('/orders/:id', 
  authMiddleware,
  roleGuard(['manufacturing_manager', 'admin']),
  manufacturingOrderController.updateOrder
);

router.delete('/orders/:id', 
  authMiddleware,
  roleGuard(['manufacturing_manager', 'admin']),
  manufacturingOrderController.deleteOrder
);

// State Management
router.put('/orders/:id/confirm', 
  authMiddleware,
  roleGuard(['manufacturing_manager', 'admin']),
  manufacturingOrderController.confirmOrder
);

router.put('/orders/:id/start', 
  authMiddleware,
  roleGuard(['manufacturing_manager', 'admin']),
  manufacturingOrderController.startOrder
);

router.put('/orders/:id/complete', 
  authMiddleware,
  roleGuard(['manufacturing_manager', 'admin']),
  manufacturingOrderController.completeOrder
);

router.put('/orders/:id/cancel', 
  authMiddleware,
  roleGuard(['manufacturing_manager', 'admin']),
  manufacturingOrderController.cancelOrder
);

// BOM Management
router.get('/orders/:id/bom-explosion', 
  authMiddleware,
  manufacturingOrderController.getBomExplosion
);

router.post('/orders/:id/attach-bom', 
  authMiddleware,
  roleGuard(['manufacturing_manager', 'admin']),
  manufacturingOrderController.attachBom
);

// Progress Tracking
router.get('/orders/:id/progress', 
  authMiddleware,
  manufacturingOrderController.getOrderProgress
);

// Dependencies & Planning
router.get('/orders/:id/dependencies', 
  authMiddleware,
  manufacturingOrderController.getOrderDependencies
);

router.post('/orders/schedule', 
  authMiddleware,
  roleGuard(['manufacturing_manager', 'admin']),
  manufacturingOrderController.scheduleOrders
);

export default router;