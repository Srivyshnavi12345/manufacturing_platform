import { Router } from 'express';
// Controllers will be imported once dependencies are installed
// import { WorkOrderController } from '../controllers/WorkOrderController';
// import { TimeTrackingController } from '../controllers/TimeTrackingController';
// import { authMiddleware } from '../../../shared/src/middleware/auth';
// import { roleGuard } from '../../../shared/src/middleware/roleGuard';

const router = Router();
// Controllers will be initialized once dependencies are installed
// const workOrderController = new WorkOrderController();
// const timeTrackingController = new TimeTrackingController();

// Shop Floor Operator Dashboard
router.get('/my-queue', 
  authMiddleware,
  roleGuard(['shop_floor_operator', 'manufacturing_manager', 'admin']),
  workOrderController.getOperatorQueue
);

// Work Order Operations
router.get('/work-orders', 
  authMiddleware,
  workOrderController.getWorkOrders
);

router.get('/work-orders/:id', 
  authMiddleware,
  workOrderController.getWorkOrderDetails
);

// Work Order Status Management - Matching UI buttons
router.put('/work-orders/:id/start', 
  authMiddleware,
  roleGuard(['shop_floor_operator', 'manufacturing_manager', 'admin']),
  workOrderController.startWorkOrder
);

router.put('/work-orders/:id/pause', 
  authMiddleware,
  roleGuard(['shop_floor_operator', 'manufacturing_manager', 'admin']),
  workOrderController.pauseWorkOrder
);

router.put('/work-orders/:id/resume', 
  authMiddleware,
  roleGuard(['shop_floor_operator', 'manufacturing_manager', 'admin']),
  workOrderController.resumeWorkOrder
);

router.put('/work-orders/:id/complete', 
  authMiddleware,
  roleGuard(['shop_floor_operator', 'manufacturing_manager', 'admin']),
  workOrderController.completeWorkOrder
);

// Comments, Issues, and Delays - Matching UI form fields
router.post('/work-orders/:id/comments', 
  authMiddleware,
  workOrderController.addComment
);

router.post('/work-orders/:id/issues', 
  authMiddleware,
  workOrderController.reportIssue
);

router.post('/work-orders/:id/delays', 
  authMiddleware,
  workOrderController.reportDelay
);

// Time Tracking - Start/Pause buttons functionality
router.get('/time-entries', 
  authMiddleware,
  timeTrackingController.getTimeEntries
);

router.post('/time-entries/start', 
  authMiddleware,
  roleGuard(['shop_floor_operator', 'manufacturing_manager', 'admin']),
  timeTrackingController.startTimer
);

router.put('/time-entries/:id/pause', 
  authMiddleware,
  roleGuard(['shop_floor_operator', 'manufacturing_manager', 'admin']),
  timeTrackingController.pauseTimer
);

router.put('/time-entries/:id/resume', 
  authMiddleware,
  roleGuard(['shop_floor_operator', 'manufacturing_manager', 'admin']),
  timeTrackingController.resumeTimer
);

router.put('/time-entries/:id/stop', 
  authMiddleware,
  roleGuard(['shop_floor_operator', 'manufacturing_manager', 'admin']),
  timeTrackingController.stopTimer
);

// Work Duration Reports
router.get('/reports/work-duration', 
  authMiddleware,
  timeTrackingController.getWorkDurationReport
);

router.get('/reports/operator-performance', 
  authMiddleware,
  roleGuard(['manufacturing_manager', 'admin']),
  timeTrackingController.getOperatorPerformanceReport
);

export default router;