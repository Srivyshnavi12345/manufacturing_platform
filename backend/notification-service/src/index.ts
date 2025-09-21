import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { Server } from 'socket.io';
import http from 'http';
import { createClient } from 'redis';
import { createAdapter } from '@socket.io/redis-adapter';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

import { logger } from '../shared/src/utils/logger';

dotenv.config();

const app = express();
const server = http.createServer(app);
const PORT = process.env.NOTIFICATION_SERVICE_PORT || 3006;

// Redis clients for adapter
const pubClient = createClient({ url: process.env.REDIS_URL });
const subClient = pubClient.duplicate();

// Initialize Socket.IO with Redis adapter
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true
  },
  adapter: createAdapter(pubClient, subClient)
});

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
  credentials: true
}));
app.use(express.json());

// Socket.IO authentication middleware
io.use((socket, next) => {
  const token = socket.handshake.auth.token;
  
  if (!token) {
    return next(new Error('Authentication error'));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
    socket.userId = decoded.user_id;
    socket.userRole = decoded.role;
    socket.workCenterId = decoded.work_center_id;
    next();
  } catch (err) {
    next(new Error('Invalid token'));
  }
});

// Socket.IO connection handling
io.on('connection', (socket) => {
  logger.info(`Client connected: ${socket.id}, User: ${socket.userId}, Role: ${socket.userRole}`);

  // Join role-based rooms
  socket.join(socket.userRole + 's'); // manufacturing_managers, shop_floor_operators, etc.
  
  // Join user-specific room
  socket.join(`user_${socket.userId}`);
  
  // Join work center room for operators
  if (socket.workCenterId && socket.userRole === 'shop_floor_operator') {
    socket.join(`work_center_${socket.workCenterId}`);
  }

  // Handle manufacturing events
  socket.on('subscribe_manufacturing_order', (moId) => {
    socket.join(`manufacturing_order_${moId}`);
    logger.info(`User ${socket.userId} subscribed to MO ${moId}`);
  });

  socket.on('subscribe_work_order', (woId) => {
    socket.join(`work_order_${woId}`);
    logger.info(`User ${socket.userId} subscribed to WO ${woId}`);
  });

  socket.on('unsubscribe_manufacturing_order', (moId) => {
    socket.leave(`manufacturing_order_${moId}`);
    logger.info(`User ${socket.userId} unsubscribed from MO ${moId}`);
  });

  socket.on('disconnect', (reason) => {
    logger.info(`Client disconnected: ${socket.id}, Reason: ${reason}`);
  });
});

// REST API for sending notifications
app.post('/api/notifications/broadcast', (req: any, res: any) => {
  const { room, event, data } = req.body;
  
  io.to(room).emit(event, data);
  logger.info(`Broadcast sent - Room: ${room}, Event: ${event}`);
  
  res.json({ success: true, message: 'Notification sent' });
});

app.post('/api/notifications/user', (req: any, res: any) => {
  const { userId, event, data } = req.body;
  
  io.to(`user_${userId}`).emit(event, data);
  logger.info(`User notification sent - User: ${userId}, Event: ${event}`);
  
  res.json({ success: true, message: 'User notification sent' });
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'notification-service',
    connectedClients: io.sockets.sockets.size,
    timestamp: new Date().toISOString()
  });
});

// Error handling
app.use((error: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error('Notification Service Error:', error);
  res.status(error.status || 500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'production' ? 'Something went wrong' : error.message
  });
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('Notification service shutting down...');
  io.close();
  await pubClient.quit();
  await subClient.quit();
  server.close();
});

// Start server
async function startServer() {
  try {
    await pubClient.connect();
    await subClient.connect();
    
    server.listen(PORT, () => {
      logger.info(`🔔 Notification Service running on port ${PORT}`);
      logger.info(`🔗 Health check: http://localhost:${PORT}/health`);
    });
  } catch (error) {
    logger.error('Failed to start notification service:', error);
    process.exit(1);
  }
}

startServer();

export { io };