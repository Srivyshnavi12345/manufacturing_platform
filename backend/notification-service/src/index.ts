import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { Server, Socket } from 'socket.io';
import http from 'http';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

// Simple logger for notification service
const logger = {
  info: (message: string, ...args: any[]) => console.log(`[INFO] ${message}`, ...args),
  error: (message: string, ...args: any[]) => console.error(`[ERROR] ${message}`, ...args),
  warn: (message: string, ...args: any[]) => console.warn(`[WARN] ${message}`, ...args)
};

dotenv.config();

// Extend Socket interface for custom properties
interface AuthenticatedSocket extends Socket {
  userId?: string;
  userRole?: string;
  workCenterId?: string;
}

const app = express();
const server = http.createServer(app);
const PORT = process.env.NOTIFICATION_SERVICE_PORT || 3006;

// Initialize Socket.IO without Redis for simplicity (can add Redis later)
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true
  }
});

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:3000",
  credentials: true
}));
app.use(express.json());

// Socket.IO authentication middleware
io.use((socket: any, next) => {
  const token = socket.handshake.auth.token;
  
  if (!token) {
    // Allow connection without auth for testing
    socket.userId = 'anonymous';
    socket.userRole = 'guest';
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret') as any;
    socket.userId = decoded.user_id;
    socket.userRole = decoded.role;
    socket.workCenterId = decoded.work_center_id;
    next();
  } catch (err) {
    // Allow connection but mark as anonymous
    socket.userId = 'anonymous';
    socket.userRole = 'guest';
    next();
  }
});

// Socket.IO connection handling
io.on('connection', (socket: any) => {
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
  socket.on('subscribe_manufacturing_order', (moId: string) => {
    socket.join(`manufacturing_order_${moId}`);
    logger.info(`User ${socket.userId} subscribed to MO ${moId}`);
  });

  socket.on('subscribe_work_order', (woId: string) => {
    socket.join(`work_order_${woId}`);
    logger.info(`User ${socket.userId} subscribed to WO ${woId}`);
  });

  socket.on('unsubscribe_manufacturing_order', (moId: string) => {
    socket.leave(`manufacturing_order_${moId}`);
    logger.info(`User ${socket.userId} unsubscribed from MO ${moId}`);
  });

  socket.on('disconnect', (reason: string) => {
    logger.info(`Client disconnected: ${socket.id}, Reason: ${reason}`);
  });
});

// REST API for sending notifications
app.post('/api/notifications/send', (req: any, res: any) => {
  try {
    const { type, title, message, data, priority, userId, roles, source } = req.body;
    
    const notification = {
      id: `notif_${Date.now()}`,
      type,
      title,
      message,
      data,
      priority: priority || 'medium',
      source: source || 'system',
      timestamp: new Date().toISOString(),
      read: false
    };

    // Send to specific user if userId provided
    if (userId && userId !== 'anonymous') {
      io.to(`user_${userId}`).emit('notification', notification);
      logger.info(`User notification sent - User: ${userId}, Title: ${title}`);
    }
    
    // Send to specific roles if roles provided
    if (roles && Array.isArray(roles)) {
      roles.forEach(role => {
        io.to(`${role}s`).emit('notification', notification);
        logger.info(`Role notification sent - Role: ${role}, Title: ${title}`);
      });
    }
    
    // If no specific user or roles, broadcast to all
    if (!userId && (!roles || roles.length === 0)) {
      io.emit('notification', notification);
      logger.info(`Broadcast notification sent - Title: ${title}`);
    }

    res.json({ 
      success: true, 
      message: 'Notification sent successfully',
      notificationId: notification.id,
      recipients: {
        userId: userId || null,
        roles: roles || [],
        broadcast: !userId && (!roles || roles.length === 0)
      }
    });
  } catch (error) {
    logger.error('Error sending notification:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to send notification',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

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
app.get('/health', (_req, res) => {
  res.json({ 
    status: 'healthy', 
    service: 'notification-service',
    connectedClients: io.sockets.sockets.size,
    timestamp: new Date().toISOString(),
    port: PORT
  });
});

// Error handling
app.use((error: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logger.error('Notification Service Error:', error);
  res.status(error.status || 500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'production' ? 'Something went wrong' : error.message
  });
});

// Start server
server.listen(PORT, () => {
  logger.info(`🔔 Notification Service running on port ${PORT}`);
  logger.info(`🔗 Health check: http://localhost:${PORT}/health`);
  logger.info(`📡 WebSocket endpoint: ws://localhost:${PORT}`);
});

export { io };