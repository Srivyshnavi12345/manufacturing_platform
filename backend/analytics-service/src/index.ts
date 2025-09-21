import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { createClient } from 'redis';

// Import services
import { DashboardService } from './services/DashboardService';
import { KpiService } from './services/KpiService';
import { logger } from '../shared/src/utils/logger';

dotenv.config();

const app = express();
const PORT = process.env.ANALYTICS_SERVICE_PORT || 3005;

// Initialize database and cache
const prisma = new PrismaClient();
const redisClient = createClient({
  url: process.env.REDIS_URL
});

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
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

// Initialize services
const dashboardService = new DashboardService(prisma, redisClient);
const kpiService = new KpiService(prisma, redisClient);

// Routes
app.get('/api/analytics/dashboard', async (req: any, res: any) => {
  try {
    const userId = req.user?.id;
    const dashboard = await dashboardService.getDashboardMetrics(userId);
    res.json(dashboard);
  } catch (error) {
    logger.error('Dashboard error:', error);
    res.status(500).json({ error: 'Failed to load dashboard' });
  }
});

app.get('/api/analytics/kpis', async (req: any, res: any) => {
  try {
    const kpis = await kpiService.getKpis();
    res.json(kpis);
  } catch (error) {
    logger.error('KPI error:', error);
    res.status(500).json({ error: 'Failed to load KPIs' });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'analytics-service',
    timestamp: new Date().toISOString()
  });
});

// Error handling
app.use((error: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error('Analytics Service Error:', error);
  res.status(error.status || 500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'production' ? 'Something went wrong' : error.message
  });
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('Analytics service shutting down...');
  await prisma.$disconnect();
  await redisClient.quit();
});

// Start server
async function startServer() {
  try {
    await redisClient.connect();
    await prisma.$connect();
    
    app.listen(PORT, () => {
      logger.info(`📊 Analytics Service running on port ${PORT}`);
      logger.info(`🔗 Health check: http://localhost:${PORT}/health`);
    });
  } catch (error) {
    logger.error('Failed to start analytics service:', error);
    process.exit(1);
  }
}

startServer();

export { prisma, redisClient };