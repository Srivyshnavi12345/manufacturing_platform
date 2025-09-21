import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { inventoryController } from './controllers/simpleInventoryController';
import { notificationService } from './services/NotificationService';

// Simple logger for now
const logger = {
  info: (message: string, ...args: any[]) => console.log(`[INFO] ${message}`, ...args),
  error: (message: string, ...args: any[]) => console.error(`[ERROR] ${message}`, ...args)
};

dotenv.config();

const app: express.Application = express();
const PORT = process.env.INVENTORY_SERVICE_PORT || 3004;

// Middleware
app.use(helmet());
app.use(cors({
  origin: [
    'http://localhost:3000',
    'http://localhost:3001', 
    'http://localhost:8080',
    'http://localhost:5173',
    'http://localhost:4173'
  ],
  credentials: true
}));

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  message: 'Too many requests from this IP'
});

app.use(limiter);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Inventory Routes
app.get('/api/inventory', inventoryController.getInventoryItems.bind(inventoryController));
app.get('/api/inventory/:id', inventoryController.getInventoryItem.bind(inventoryController));
app.put('/api/inventory/:id', inventoryController.updateInventoryItem.bind(inventoryController));

// Stock Movement Routes
app.get('/api/stock-movements', inventoryController.getStockMovements.bind(inventoryController));
app.post('/api/stock-movements', inventoryController.createStockMovement.bind(inventoryController));

// Alert Routes
app.get('/api/alerts', inventoryController.getStockAlerts.bind(inventoryController));
app.put('/api/alerts/:id/acknowledge', inventoryController.acknowledgeAlert.bind(inventoryController));

// Warehouse Routes
app.get('/api/warehouses', inventoryController.getWarehouses.bind(inventoryController));

// Analytics Routes
app.get('/api/analytics', inventoryController.getInventoryAnalytics.bind(inventoryController));

// Health check
app.get('/health', (_req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'inventory-service',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    version: '1.0.0',
    port: PORT
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Route not found',
    message: `Cannot ${req.method} ${req.originalUrl}`
  });
});

// Error handling
app.use((error: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logger.error('Inventory Service Error:', error);
  res.status(error.status || 500).json({
    success: false,
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'production' ? 'Something went wrong' : error.message
  });
});

// Start server
app.listen(PORT, async () => {
  logger.info(`📦 Inventory Service running on port ${PORT}`);
  logger.info(`🔗 Health check: http://localhost:${PORT}/health`);
  logger.info(`📊 API base: http://localhost:${PORT}/api`);
  
  // Test notification service connection
  logger.info('🔔 Testing notification service connection...');
  const notificationTest = await notificationService.testConnection();
  if (notificationTest) {
    logger.info('✅ Notification service connection successful');
    
    // Send startup notification
    await notificationService.sendNotification({
      type: 'inventory',
      title: '📦 Inventory Service Started',
      message: `Inventory service is now online and ready for operations`,
      priority: 'low',
      roles: ['manufacturing_manager', 'inventory_manager'],
      source: 'inventory-service'
    });
  } else {
    logger.error('❌ Notification service connection failed - notifications disabled');
  }
});

export default app;