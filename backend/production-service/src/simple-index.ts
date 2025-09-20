import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { productionController } from './controllers/productionController';

// Simple logger for now
const logger = {
  info: (message: string, ...args: any[]) => console.log(`[INFO] ${message}`, ...args),
  error: (message: string, ...args: any[]) => console.error(`[ERROR] ${message}`, ...args)
};

dotenv.config();

const app: express.Application = express();
const PORT = process.env.PRODUCTION_SERVICE_PORT || 3007;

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

// Work Order Routes
app.get('/api/work-orders', productionController.getWorkOrders);
app.get('/api/work-orders/:id', productionController.getWorkOrder);
app.put('/api/work-orders/:id', productionController.updateWorkOrder);
app.post('/api/work-orders/:id/start', productionController.startWorkOrder);
app.post('/api/work-orders/:id/complete', productionController.completeWorkOrder);

// Work Center Routes
app.get('/api/work-centers', productionController.getWorkCenters);
app.get('/api/work-centers/:id', productionController.getWorkCenter);

// Production Metrics Routes
app.get('/api/metrics', productionController.getProductionMetrics);

// Quality Check Routes
app.get('/api/quality-checks', productionController.getQualityChecks);
app.post('/api/quality-checks', productionController.createQualityCheck);

// Production Alert Routes
app.get('/api/alerts', productionController.getProductionAlerts);
app.post('/api/alerts', productionController.createProductionAlert);
app.put('/api/alerts/:alertId/acknowledge', productionController.acknowledgeAlert);

// Production Plan Routes
app.get('/api/production-plans', productionController.getProductionPlans);

// Dashboard Route
app.get('/api/dashboard', productionController.getProductionDashboard);

// Health check
app.get('/health', (_req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'production-service',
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
  logger.error('Production Service Error:', error);
  res.status(error.status || 500).json({
    success: false,
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'production' ? 'Something went wrong' : error.message
  });
});

// Start server
app.listen(PORT, () => {
  logger.info(`🏭 Production Service running on port ${PORT}`);
  logger.info(`🔗 Health check: http://localhost:${PORT}/health`);
  logger.info(`⚙️ API base: http://localhost:${PORT}/api`);
});

export default app;