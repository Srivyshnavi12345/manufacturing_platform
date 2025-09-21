import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { createClient } from 'redis';

// Import routes
import stockRoutes from './routes/stock';
import locationsRoutes from './routes/locations';
import movementsRoutes from './routes/movements';

// Import services
import { StockService } from './services/StockService';
import { MaterialPlanningService } from './services/MaterialPlanningService';
import { logger } from '../shared/src/utils/logger';

dotenv.config();

const app = express();
const PORT = process.env.INVENTORY_SERVICE_PORT || 3004;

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
const stockService = new StockService(prisma, redisClient);
const materialPlanningService = new MaterialPlanningService(prisma, redisClient);

// Routes
app.use('/api/inventory/stock', stockRoutes(stockService));
app.use('/api/inventory/locations', locationsRoutes);
app.use('/api/inventory/movements', movementsRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'inventory-service',
    timestamp: new Date().toISOString()
  });
});

// Error handling
app.use((error: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error('Inventory Service Error:', error);
  res.status(error.status || 500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'production' ? 'Something went wrong' : error.message
  });
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('Inventory service shutting down...');
  await prisma.$disconnect();
  await redisClient.quit();
});

// Start server
async function startServer() {
  try {
    await redisClient.connect();
    await prisma.$connect();
    
    app.listen(PORT, () => {
      logger.info(`📦 Inventory Service running on port ${PORT}`);
      logger.info(`🔗 Health check: http://localhost:${PORT}/health`);
    });
  } catch (error) {
    logger.error('Failed to start inventory service:', error);
    process.exit(1);
  }
}

startServer();

export { prisma, redisClient };