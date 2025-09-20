import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { analyticsController } from './controllers/simpleAnalyticsController';

// Simple logger for now
const logger = {
  info: (message: string, ...args: any[]) => console.log(`[INFO] ${message}`, ...args),
  error: (message: string, ...args: any[]) => console.error(`[ERROR] ${message}`, ...args)
};

dotenv.config();

const app: express.Application = express();
const PORT = process.env.ANALYTICS_SERVICE_PORT || 3005;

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

// Analytics Routes
app.get('/api/kpis', analyticsController.getKPIs);
app.get('/api/production/metrics', analyticsController.getProductionMetrics);
app.get('/api/inventory/analytics', analyticsController.getInventoryAnalytics);
app.get('/api/quality/metrics', analyticsController.getQualityMetrics);
app.get('/api/financial/metrics', analyticsController.getFinancialMetrics);
app.get('/api/dashboard/:role', analyticsController.getDashboardData);
app.get('/api/realtime', analyticsController.getRealTimeMetrics);
app.get('/api/report', analyticsController.getComprehensiveReport);
app.put('/api/alerts/:alertId/acknowledge', analyticsController.acknowledgeAlert);
app.get('/api/production/trends', analyticsController.getProductionTrends);

// Monitoring and Notification Routes
app.post('/api/monitoring/run-cycle', analyticsController.runMonitoringCycle);
app.post('/api/reports/daily', analyticsController.generateDailyReport);

// Health check
app.get('/health', (_req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'analytics-service',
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
  logger.error('Analytics Service Error:', error);
  res.status(error.status || 500).json({
    success: false,
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'production' ? 'Something went wrong' : error.message
  });
});

// Start server
app.listen(PORT, () => {
  logger.info(`📊 Analytics Service running on port ${PORT}`);
  logger.info(`🔗 Health check: http://localhost:${PORT}/health`);
  logger.info(`📈 API base: http://localhost:${PORT}/api`);
});

export default app;