import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { manufacturingLogger, ManufacturingCache } from '@manufacturing-system/shared';

// Import routes
import manufacturingOrderRoutes from './routes/manufacturing-orders';
import bomRoutes from './routes/bom';
import productRoutes from './routes/products';

// Load environment variables
dotenv.config({ path: '../.env' });

const app = express();
const PORT = process.env.MANUFACTURING_SERVICE_PORT || 3002;
const prisma = new PrismaClient();
const cache = new ManufacturingCache('manufacturing-service');

// Middleware
app.use(helmet());
app.use(cors());
app.use(morgan('combined', {
  stream: {
    write: (message: string) => {
      manufacturingLogger.info(message.trim(), { service: 'manufacturing-service' });
    }
  }
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', async (req, res) => {
  try {
    // Check database connection
    await prisma.$queryRaw`SELECT 1`;
    
    // Check cache connection
    const cacheHealthy = await cache.isHealthy();

    res.json({
      status: 'healthy',
      service: 'manufacturing-service',
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      database: 'connected',
      cache: cacheHealthy ? 'connected' : 'disconnected',
      uptime: process.uptime()
    });
  } catch (error) {
    manufacturingLogger.error('Health check failed', {
      error: error instanceof Error ? error.message : 'Unknown error'
    });

    res.status(503).json({
      status: 'unhealthy',
      service: 'manufacturing-service',
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// API Routes
app.use('/api/manufacturing-orders', manufacturingOrderRoutes);
app.use('/api/bom', bomRoutes);
app.use('/api/products', productRoutes);

// Error handling middleware
app.use((error: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  manufacturingLogger.error('Unhandled error in Manufacturing Service', {
    error: error.message,
    stack: error.stack,
    path: req.path,
    method: req.method
  });

  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: 'Something went wrong in the manufacturing service'
  });
});

// 404 handler
app.all('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Route not found',
    message: `The endpoint ${req.method} ${req.path} does not exist`
  });
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  manufacturingLogger.info('SIGTERM received, shutting down Manufacturing Service gracefully');
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGINT', async () => {
  manufacturingLogger.info('SIGINT received, shutting down Manufacturing Service gracefully');
  await prisma.$disconnect();
  process.exit(0);
});

// Start server
app.listen(PORT, () => {
  manufacturingLogger.info(`🏭 Manufacturing Service started successfully`, {
    port: PORT,
    environment: process.env.NODE_ENV,
    timestamp: new Date().toISOString()
  });
});

export default app;