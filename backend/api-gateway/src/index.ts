import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { createProxyMiddleware } from 'http-proxy-middleware';
import dotenv from 'dotenv';
import { authMiddleware, rateLimitMiddleware, errorHandler } from './middleware';
import authSimpleRoutes from './routes/auth-simple';
import { manufacturingLogger } from '@manufacturing-system/shared';

// Load environment variables
dotenv.config({ path: '../.env' });

const app = express();
const PORT = process.env.API_GATEWAY_PORT || 3000;

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "wss:", "ws:"],
    },
  },
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
}));

// CORS configuration for manufacturing system
app.use(cors({
  origin: process.env.CORS_ORIGIN?.split(',') || ['http://localhost:3001'],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  exposedHeaders: ['X-Total-Count', 'X-Page-Count'],
  credentials: true,
  maxAge: 86400 // 24 hours
}));

// Logging middleware
app.use(morgan('combined', {
  stream: {
    write: (message: string) => {
      manufacturingLogger.info(message.trim(), { source: 'api-gateway' });
    }
  }
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting
app.use(rateLimitMiddleware);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    version: '1.0.0',
    services: {
      manufacturing: `http://localhost:${process.env.MANUFACTURING_SERVICE_PORT}`,
      production: `http://localhost:${process.env.PRODUCTION_SERVICE_PORT}`,
      inventory: `http://localhost:${process.env.INVENTORY_SERVICE_PORT}`,
      analytics: `http://localhost:${process.env.ANALYTICS_SERVICE_PORT}`,
      notification: `http://localhost:${process.env.NOTIFICATION_SERVICE_PORT}`
    }
  });
});

// Authentication endpoints (handled directly by gateway)
app.use('/api/auth', require('./routes/auth'));

// Service proxy configurations
const serviceProxies = [
  {
    path: '/api/manufacturing',
    target: `http://localhost:${process.env.MANUFACTURING_SERVICE_PORT}`,
    requireAuth: true,
    permissions: ['create_mo', 'view_all_orders', 'modify_priorities']
  },
  {
    path: '/api/production',
    target: `http://localhost:${process.env.PRODUCTION_SERVICE_PORT}`,
    requireAuth: true,
    permissions: ['view_assigned_wo', 'update_wo_status', 'record_time']
  },
  {
    path: '/api/inventory',
    target: `http://localhost:${process.env.INVENTORY_SERVICE_PORT}`,
    requireAuth: true,
    permissions: ['view_stock', 'create_stock_moves', 'manage_locations']
  },
  {
    path: '/api/analytics',
    target: `http://localhost:${process.env.ANALYTICS_SERVICE_PORT}`,
    requireAuth: true,
    permissions: ['access_analytics', 'view_dashboard']
  },
  {
    path: '/api/notifications',
    target: `http://localhost:${process.env.NOTIFICATION_SERVICE_PORT}`,
    requireAuth: true,
    permissions: []
  }
];

// Create proxy middleware for each service
serviceProxies.forEach(({ path, target, requireAuth, permissions }) => {
  const proxyMiddleware = createProxyMiddleware({
    target,
    changeOrigin: true,
    pathRewrite: {
      [`^${path}`]: '/api'
    },
    timeout: 30000,
    onError: (err, req, res) => {
      manufacturingLogger.error('Proxy error', {
        error: err.message,
        path: req.path,
        target
      });
      res.status(502).json({
        success: false,
        error: 'Service temporarily unavailable',
        message: 'Please try again later'
      });
    },
    onProxyReq: (proxyReq, req, res) => {
      // Add correlation ID for request tracing
      const correlationId = `gw-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      proxyReq.setHeader('X-Correlation-ID', correlationId);
      proxyReq.setHeader('X-Forwarded-For', req.ip);
      proxyReq.setHeader('X-Gateway-Timestamp', new Date().toISOString());

      manufacturingLogger.debug('Proxying request', {
        method: req.method,
        path: req.path,
        target,
        correlationId,
        userAgent: req.get('User-Agent')
      });
    },
    onProxyRes: (proxyRes, req, res) => {
      // Add response headers
      proxyRes.headers['X-Served-By'] = 'manufacturing-api-gateway';
      proxyRes.headers['X-Response-Time'] = Date.now().toString();
      
      manufacturingLogger.debug('Proxy response', {
        statusCode: proxyRes.statusCode,
        path: req.path,
        target,
        responseTime: `${Date.now() - req.timestamp}ms`
      });
    }
  });

  if (requireAuth) {
    // Apply authentication and authorization middleware
    app.use(path, authMiddleware, (req, res, next) => {
      // Check if user has required permissions
      if (permissions.length > 0) {
        const userPermissions = req.user?.permissions || [];
        const hasPermission = permissions.some(permission => 
          userPermissions.includes(permission) || userPermissions.includes('all_permissions')
        );

        if (!hasPermission) {
          return res.status(403).json({
            success: false,
            error: 'Insufficient permissions',
            message: `Required permissions: ${permissions.join(', ')}`
          });
        }
      }
      next();
    }, proxyMiddleware);
  } else {
    app.use(path, proxyMiddleware);
  }
});

// Catch unmatched routes
app.all('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Route not found',
    message: `The requested endpoint ${req.method} ${req.path} does not exist`
  });
});

// Global error handler
app.use(errorHandler);

// Graceful shutdown handling
process.on('SIGTERM', () => {
  manufacturingLogger.info('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  manufacturingLogger.info('SIGINT received, shutting down gracefully');
  process.exit(0);
});

// Start the server
app.listen(PORT, () => {
  manufacturingLogger.info(`🚀 API Gateway started successfully`, {
    port: PORT,
    environment: process.env.NODE_ENV,
    timestamp: new Date().toISOString(),
    services: serviceProxies.map(s => ({ path: s.path, target: s.target }))
  });
});

// Add request timing middleware
app.use((req, res, next) => {
  req.timestamp = Date.now();
  next();
});

export default app;