import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { createClient } from 'redis';
import { Server } from 'socket.io';
import http from 'http';

// Import routes
import workOrderRoutes from './routes/workOrders';
import timeTrackingRoutes from './routes/timeTracking';
import operationsRoutes from './routes/operations';

// Import services
import { WorkOrderService } from './services/WorkOrderService';
import { TimeTrackingService } from './services/TimeTrackingService';
import { logger } from '../shared/src/utils/logger';

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    methods: ["GET", "POST", "PUT", "DELETE"]
  }
});

const PORT = process.env.PRODUCTION_SERVICE_PORT || 3003;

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
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // limit each IP to 1000 requests per windowMs
  message: 'Too many requests from this IP'
});

app.use(limiter);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Initialize services
const workOrderService = new WorkOrderService(prisma, redisClient, io);
const timeTrackingService = new TimeTrackingService(prisma, redisClient, io);

// Routes
app.use('/api/production/work-orders', workOrderRoutes(workOrderService));
app.use('/api/production/time-tracking', timeTrackingRoutes(timeTrackingService));
app.use('/api/production/operations', operationsRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'production-service',
    timestamp: new Date().toISOString()
  });
});

// Socket.IO for real-time updates
io.on('connection', (socket) => {
  logger.info(`Production service client connected: ${socket.id}`);
  
  socket.on('join_work_center', (workCenterId) => {
    socket.join(`work_center_${workCenterId}`);
    logger.info(`Client ${socket.id} joined work center ${workCenterId}`);
  });

  socket.on('join_operator_queue', (operatorId) => {
    socket.join(`operator_${operatorId}`);
    logger.info(`Client ${socket.id} joined operator queue ${operatorId}`);
  });

  socket.on('disconnect', () => {
    logger.info(`Production service client disconnected: ${socket.id}`);
  });
});

// Error handling
app.use((error: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error('Production Service Error:', error);
  res.status(error.status || 500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'production' ? 'Something went wrong' : error.message
  });
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('Production service shutting down...');
  await prisma.$disconnect();
  await redisClient.quit();
  server.close();
});

// Start server
async function startServer() {
  try {
    await redisClient.connect();
    await prisma.$connect();
    
    server.listen(PORT, () => {
      logger.info(`🏭 Production Service running on port ${PORT}`);
      logger.info(`🔗 Health check: http://localhost:${PORT}/health`);
    });
  } catch (error) {
    logger.error('Failed to start production service:', error);
    process.exit(1);
  }
}

startServer();

export { io, prisma, redisClient };