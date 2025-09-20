/**
 * Role-Based Access Control (RBAC) Middleware
 * Integrates with SessionCacheManager for performance
 */

const jwt = require('jsonwebtoken');
const SessionCacheManager = require('../services/SessionCacheManager');

// Initialize session cache manager
const sessionManager = new SessionCacheManager();

// Role hierarchy and permissions mapping
const ROLE_HIERARCHY = {
  'business_owner': 100,
  'manufacturing_manager': 80,
  'quality_controller': 60,
  'production_planner': 50,
  'inventory_manager': 40,
  'operator': 20
};

const ROLE_PERMISSIONS = {
  'business_owner': [
    'dashboard:view',
    'dashboard:analytics',
    'manufacturing_orders:create',
    'manufacturing_orders:read',
    'manufacturing_orders:update',
    'manufacturing_orders:delete',
    'work_orders:create',
    'work_orders:read',
    'work_orders:update',
    'work_orders:assign',
    'inventory:read',
    'inventory:update',
    'inventory:manage',
    'users:read',
    'users:manage',
    'reports:view',
    'reports:generate',
    'system:configure'
  ],
  'manufacturing_manager': [
    'dashboard:view',
    'dashboard:analytics',
    'manufacturing_orders:create',
    'manufacturing_orders:read',
    'manufacturing_orders:update',
    'work_orders:create',
    'work_orders:read',
    'work_orders:update',
    'work_orders:assign',
    'inventory:read',
    'inventory:update',
    'reports:view',
    'reports:generate',
    'quality:read',
    'quality:approve'
  ],
  'quality_controller': [
    'dashboard:view',
    'manufacturing_orders:read',
    'work_orders:read',
    'work_orders:update',
    'quality:read',
    'quality:update',
    'quality:approve',
    'quality:reject',
    'reports:view',
    'inspection:create',
    'inspection:read',
    'inspection:update'
  ],
  'production_planner': [
    'dashboard:view',
    'manufacturing_orders:create',
    'manufacturing_orders:read',
    'manufacturing_orders:update',
    'work_orders:read',
    'work_orders:update',
    'work_orders:assign',
    'inventory:read',
    'reports:view',
    'schedule:create',
    'schedule:update'
  ],
  'inventory_manager': [
    'dashboard:view',
    'manufacturing_orders:read',
    'work_orders:read',
    'inventory:read',
    'inventory:update',
    'inventory:manage',
    'inventory:adjust',
    'inventory:transfer',
    'reports:view',
    'procurement:create',
    'procurement:read'
  ],
  'operator': [
    'dashboard:view',
    'work_orders:read',
    'work_orders:update',
    'work_orders:mine',
    'quality:basic',
    'time_tracking:create',
    'time_tracking:read'
  ]
};

/**
 * JWT Authentication Middleware with Session Validation
 */
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'Access token required'
      });
    }

    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'test-jwt-secret-key-for-authentication');
    
    // Check if user session exists in cache
    const session = await sessionManager.getSession(decoded.userId);
    
    if (!session) {
      return res.status(401).json({
        success: false,
        error: 'Invalid or expired session'
      });
    }

    // Update session activity
    await sessionManager.updateSessionActivity(decoded.userId);

    // Attach user info to request
    req.user = {
      id: decoded.userId,
      email: session.email,
      role: session.role,
      loginId: session.loginId,
      fullName: session.fullName,
      session: session
    };

    next();
  } catch (error) {
    console.error('Authentication error:', error);
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        error: 'Token expired'
      });
    }
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        error: 'Invalid token'
      });
    }

    return res.status(500).json({
      success: false,
      error: 'Authentication failed'
    });
  }
};

/**
 * Role-Based Authorization Middleware
 */
const requireRole = (allowedRoles) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: 'Authentication required'
        });
      }

      const userRole = req.user.role;
      
      // Check if user role is in allowed roles
      if (!allowedRoles.includes(userRole)) {
        return res.status(403).json({
          success: false,
          error: `Access denied. Required roles: ${allowedRoles.join(', ')}`,
          userRole: userRole
        });
      }

      next();
    } catch (error) {
      console.error('Role authorization error:', error);
      return res.status(500).json({
        success: false,
        error: 'Authorization failed'
      });
    }
  };
};

/**
 * Permission-Based Authorization Middleware
 */
const requirePermission = (requiredPermissions) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: 'Authentication required'
        });
      }

      const userRole = req.user.role;
      
      // Get cached permissions or use default
      let userPermissions = await sessionManager.getCachedRolePermissions(userRole);
      
      if (!userPermissions) {
        userPermissions = ROLE_PERMISSIONS[userRole] || [];
        await sessionManager.cacheRolePermissions(userRole, userPermissions);
      }

      // Convert to array if single permission provided
      const permsToCheck = Array.isArray(requiredPermissions) ? requiredPermissions : [requiredPermissions];
      
      // Check if user has all required permissions
      const hasAllPermissions = permsToCheck.every(permission => 
        userPermissions.includes(permission)
      );

      if (!hasAllPermissions) {
        return res.status(403).json({
          success: false,
          error: `Missing required permissions: ${permsToCheck.join(', ')}`,
          userRole: userRole,
          userPermissions: userPermissions
        });
      }

      next();
    } catch (error) {
      console.error('Permission authorization error:', error);
      return res.status(500).json({
        success: false,
        error: 'Permission check failed'
      });
    }
  };
};

/**
 * Role Hierarchy Middleware (check if user role is at least minimum level)
 */
const requireMinimumRole = (minimumRole) => {
  return (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: 'Authentication required'
        });
      }

      const userRole = req.user.role;
      const userLevel = ROLE_HIERARCHY[userRole] || 0;
      const requiredLevel = ROLE_HIERARCHY[minimumRole] || 0;

      if (userLevel < requiredLevel) {
        return res.status(403).json({
          success: false,
          error: `Insufficient role level. Required: ${minimumRole}, Current: ${userRole}`
        });
      }

      next();
    } catch (error) {
      console.error('Role hierarchy error:', error);
      return res.status(500).json({
        success: false,
        error: 'Role hierarchy check failed'
      });
    }
  };
};

/**
 * Resource Ownership Middleware (check if user owns the resource)
 */
const requireOwnership = (resourceUserIdField = 'createdBy') => {
  return (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          error: 'Authentication required'
        });
      }

      // Skip ownership check for high-level roles
      const userRole = req.user.role;
      if (['business_owner', 'manufacturing_manager'].includes(userRole)) {
        return next();
      }

      // Check resource ownership (this would typically involve database lookup)
      // For now, we'll add the user ID to the request for downstream validation
      req.ownershipCheck = {
        userId: req.user.id,
        resourceUserIdField: resourceUserIdField
      };

      next();
    } catch (error) {
      console.error('Ownership check error:', error);
      return res.status(500).json({
        success: false,
        error: 'Ownership check failed'
      });
    }
  };
};

/**
 * IP Rate Limiting Middleware
 */
const rateLimitByIP = async (req, res, next) => {
  try {
    const clientIP = req.ip || req.connection.remoteAddress;
    
    // Check if IP is blocked
    const isBlocked = await sessionManager.isIPBlocked(clientIP);
    
    if (isBlocked) {
      return res.status(429).json({
        success: false,
        error: 'Too many failed attempts. Please try again later.'
      });
    }

    next();
  } catch (error) {
    console.error('Rate limit check error:', error);
    next(); // Continue on error to avoid blocking legitimate users
  }
};

/**
 * Role-specific dashboard data filter
 */
const filterDashboardData = (req, res, next) => {
  req.dashboardFilters = {
    role: req.user.role,
    userId: req.user.id,
    permissions: ROLE_PERMISSIONS[req.user.role] || []
  };
  next();
};

// Convenience middleware combinations
const authMiddleware = [authenticateToken];
const adminOnly = [authenticateToken, requireRole(['business_owner'])];
const managerOrAbove = [authenticateToken, requireMinimumRole('manufacturing_manager')];
const operatorAccess = [authenticateToken, requireRole(['operator', 'manufacturing_manager', 'business_owner'])];
const qualityAccess = [authenticateToken, requireRole(['quality_controller', 'manufacturing_manager', 'business_owner'])];
const inventoryAccess = [authenticateToken, requireRole(['inventory_manager', 'manufacturing_manager', 'business_owner'])];

module.exports = {
  // Core middleware
  authenticateToken,
  requireRole,
  requirePermission,
  requireMinimumRole,
  requireOwnership,
  rateLimitByIP,
  filterDashboardData,
  
  // Convenience combinations
  authMiddleware,
  adminOnly,
  managerOrAbove,
  operatorAccess,
  qualityAccess,
  inventoryAccess,
  
  // Role and permission data
  ROLE_HIERARCHY,
  ROLE_PERMISSIONS,
  
  // Session manager instance
  sessionManager
};