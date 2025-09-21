import { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import { AuthenticationService, JwtPayload, manufacturingLogger } from '@manufacturing-system/shared';

// Extend Express Request type to include user information
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
      timestamp?: number;
    }
  }
}

// Authentication middleware
export const authMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
        message: 'Please provide a valid Bearer token'
      });
    }

    const token = authHeader.substring(7);
    
    try {
      const decoded = AuthenticationService.verifyAccessToken(token);
      req.user = decoded;
      
      manufacturingLogger.debug('Request authenticated', {
        userId: decoded.user_id,
        role: decoded.role,
        path: req.path,
        method: req.method
      });
      
      next();
    } catch (error) {
      manufacturingLogger.logSecurityEvent('AUTHENTICATION_FAILED', 'unknown', {
        path: req.path,
        method: req.method,
        userAgent: req.get('User-Agent'),
        ip: req.ip,
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      return res.status(401).json({
        success: false,
        error: 'Invalid token',
        message: 'Your session has expired. Please login again.'
      });
    }
  } catch (error) {
    manufacturingLogger.error('Authentication middleware error', {
      error: error instanceof Error ? error.message : 'Unknown error',
      path: req.path
    });

    return res.status(500).json({
      success: false,
      error: 'Authentication service unavailable',
      message: 'Please try again later'
    });
  }
};

// Rate limiting middleware with different limits per user type
export const rateLimitMiddleware = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 minutes
  max: (req) => {
    // Different limits based on user role
    const authHeader = req.headers.authorization;
    if (authHeader) {
      try {
        const token = authHeader.substring(7);
        const decoded = jwt.decode(token) as JwtPayload;
        
        switch (decoded?.role) {
          case 'admin':
            return 200; // Higher limit for admins
          case 'manufacturing_manager':
            return 150; // Higher limit for managers
          case 'shop_floor_operator':
            return 100; // Standard limit for operators
          case 'inventory_manager':
            return 120; // Slightly higher for inventory operations
          default:
            return 50; // Lower limit for unauthenticated requests
        }
      } catch (error) {
        return 50; // Default for invalid tokens
      }
    }
    return 50; // Default for unauthenticated requests
  },
  message: {
    success: false,
    error: 'Too many requests',
    message: 'Rate limit exceeded. Please try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    // Use user ID if authenticated, otherwise IP address
    const authHeader = req.headers.authorization;
    if (authHeader) {
      try {
        const token = authHeader.substring(7);
        const decoded = jwt.decode(token) as JwtPayload;
        return decoded?.user_id || req.ip;
      } catch (error) {
        return req.ip;
      }
    }
    return req.ip;
  },
  onLimitReached: (req, res, options) => {
    manufacturingLogger.logSecurityEvent('RATE_LIMIT_EXCEEDED', req.user?.user_id || 'anonymous', {
      ip: req.ip,
      path: req.path,
      method: req.method,
      userAgent: req.get('User-Agent'),
      limit: options.max
    });
  }
});

// Error handling middleware
export const errorHandler = (error: any, req: Request, res: Response, next: NextFunction) => {
  manufacturingLogger.error('Unhandled error in API Gateway', {
    error: error.message,
    stack: error.stack,
    path: req.path,
    method: req.method,
    userId: req.user?.user_id,
    body: req.body,
    query: req.query,
    params: req.params
  });

  // Don't expose internal errors in production
  const isDevelopment = process.env.NODE_ENV === 'development';
  
  if (error.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      message: isDevelopment ? error.message : 'Invalid request data',
      details: isDevelopment ? error.details : undefined
    });
  }

  if (error.name === 'UnauthorizedError') {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized',
      message: 'Authentication required'
    });
  }

  if (error.name === 'ForbiddenError') {
    return res.status(403).json({
      success: false,
      error: 'Forbidden',
      message: 'Insufficient permissions'
    });
  }

  if (error.code === 'ECONNREFUSED') {
    return res.status(503).json({
      success: false,
      error: 'Service unavailable',
      message: 'The requested service is temporarily unavailable'
    });
  }

  if (error.code === 'TIMEOUT') {
    return res.status(504).json({
      success: false,
      error: 'Gateway timeout',
      message: 'The request took too long to process'
    });
  }

  // Generic server error
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: isDevelopment ? error.message : 'Something went wrong on our end'
  });
};

// CORS preflight handler
export const corsPreflightHandler = (req: Request, res: Response, next: NextFunction) => {
  if (req.method === 'OPTIONS') {
    res.header('Access-Control-Allow-Origin', process.env.CORS_ORIGIN || '*');
    res.header('Access-Control-Allow-Methods', 'GET,PUT,POST,DELETE,PATCH,OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, Content-Length, X-Requested-With');
    res.header('Access-Control-Max-Age', '86400'); // 24 hours
    return res.sendStatus(204);
  }
  next();
};

// Request validation middleware factory
export const validateRequest = (schema: any) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      // Validate request body
      if (schema.body) {
        req.body = schema.body.parse(req.body);
      }
      
      // Validate query parameters
      if (schema.query) {
        req.query = schema.query.parse(req.query);
      }
      
      // Validate path parameters
      if (schema.params) {
        req.params = schema.params.parse(req.params);
      }
      
      next();
    } catch (error: any) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        message: 'Invalid request data',
        details: error.issues || error.message
      });
    }
  };
};

// Permission checking middleware factory
export const requirePermissions = (permissions: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
        message: 'Please login to access this resource'
      });
    }

    const userPermissions = req.user.permissions || [];
    const hasAllPermissions = userPermissions.includes('all_permissions');
    const hasRequiredPermission = permissions.some(permission => 
      userPermissions.includes(permission)
    );

    if (!hasAllPermissions && !hasRequiredPermission) {
      manufacturingLogger.logSecurityEvent('INSUFFICIENT_PERMISSIONS', req.user.user_id, {
        requiredPermissions: permissions,
        userPermissions: userPermissions,
        path: req.path,
        method: req.method
      });

      return res.status(403).json({
        success: false,
        error: 'Insufficient permissions',
        message: `This action requires one of: ${permissions.join(', ')}`
      });
    }

    next();
  };
};

// Service health check middleware
export const serviceHealthCheck = (serviceName: string, serviceUrl: string) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const healthCheckUrl = `${serviceUrl}/health`;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout

      const response = await fetch(healthCheckUrl, {
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`Service ${serviceName} returned ${response.status}`);
      }

      next();
    } catch (error) {
      manufacturingLogger.error(`Service ${serviceName} health check failed`, {
        error: error instanceof Error ? error.message : 'Unknown error',
        serviceUrl
      });

      return res.status(503).json({
        success: false,
        error: 'Service unavailable',
        message: `The ${serviceName} service is currently unavailable`
      });
    }
  };
};