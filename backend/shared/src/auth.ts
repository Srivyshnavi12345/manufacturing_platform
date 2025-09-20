import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { UserRole, JwtPayload } from './types';
import { manufacturingLogger } from './logger';

// JWT configuration
const JWT_SECRET = process.env.JWT_SECRET || 'manufacturing-hackathon-jwt-secret-2025';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'manufacturing-hackathon-refresh-secret-2025';
const JWT_EXPIRY = process.env.JWT_EXPIRY || '1h';
const JWT_REFRESH_EXPIRY = process.env.JWT_REFRESH_EXPIRY || '7d';

// User permissions mapping
const ROLE_PERMISSIONS: Record<UserRole, string[]> = {
  [UserRole.MANUFACTURING_MANAGER]: [
    'create_mo',
    'view_all_orders', 
    'modify_priorities',
    'access_analytics',
    'view_dashboard',
    'assign_operators',
    'manage_work_centers'
  ],
  [UserRole.SHOP_FLOOR_OPERATOR]: [
    'view_assigned_wo',
    'update_wo_status',
    'record_time',
    'report_issues',
    'view_materials'
  ],
  [UserRole.INVENTORY_MANAGER]: [
    'view_stock',
    'create_stock_moves',
    'manage_locations',
    'purchase_orders',
    'stock_adjustments',
    'view_inventory_reports'
  ],
  [UserRole.ADMIN]: [
    'all_permissions',
    'user_management',
    'system_configuration',
    'audit_logs',
    'backup_restore'
  ]
};

export class AuthenticationService {
  // Password hashing
  static async hashPassword(password: string): Promise<string> {
    const saltRounds = parseInt(process.env.BCRYPT_ROUNDS || '12');
    return bcrypt.hash(password, saltRounds);
  }

  static async comparePassword(password: string, hashedPassword: string): Promise<boolean> {
    return bcrypt.compare(password, hashedPassword);
  }

  // JWT token generation
  static generateAccessToken(payload: Omit<JwtPayload, 'iat' | 'exp'>): string {
    const tokenPayload: JwtPayload = {
      ...payload,
      permissions: ROLE_PERMISSIONS[payload.role],
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + this.parseExpiry(JWT_EXPIRY)
    };

    manufacturingLogger.info('Access token generated', {
      user_id: payload.user_id,
      role: payload.role,
      permissions: tokenPayload.permissions.length
    });

    return jwt.sign(tokenPayload, JWT_SECRET);
  }

  static generateRefreshToken(userId: string): string {
    const payload = {
      user_id: userId,
      type: 'refresh',
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + this.parseExpiry(JWT_REFRESH_EXPIRY)
    };

    manufacturingLogger.info('Refresh token generated', { user_id: userId });
    return jwt.sign(payload, JWT_REFRESH_SECRET);
  }

  // JWT token verification
  static verifyAccessToken(token: string): JwtPayload {
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;
      manufacturingLogger.debug('Access token verified', { user_id: decoded.user_id });
      return decoded;
    } catch (error) {
      manufacturingLogger.logSecurityEvent('INVALID_ACCESS_TOKEN', 'unknown', { 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
      throw new Error('Invalid or expired access token');
    }
  }

  static verifyRefreshToken(token: string): { user_id: string; type: string } {
    try {
      const decoded = jwt.verify(token, JWT_REFRESH_SECRET) as any;
      if (decoded.type !== 'refresh') {
        throw new Error('Invalid token type');
      }
      manufacturingLogger.debug('Refresh token verified', { user_id: decoded.user_id });
      return decoded;
    } catch (error) {
      manufacturingLogger.logSecurityEvent('INVALID_REFRESH_TOKEN', 'unknown', { 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
      throw new Error('Invalid or expired refresh token');
    }
  }

  // Permission checking
  static hasPermission(userRole: UserRole, requiredPermission: string): boolean {
    const userPermissions = ROLE_PERMISSIONS[userRole];
    
    // Admin has all permissions
    if (userPermissions.includes('all_permissions')) {
      return true;
    }

    return userPermissions.includes(requiredPermission);
  }

  static hasAnyPermission(userRole: UserRole, requiredPermissions: string[]): boolean {
    return requiredPermissions.some(permission => 
      this.hasPermission(userRole, permission)
    );
  }

  static hasAllPermissions(userRole: UserRole, requiredPermissions: string[]): boolean {
    return requiredPermissions.every(permission => 
      this.hasPermission(userRole, permission)
    );
  }

  // Resource access validation
  static canAccessManufacturingOrder(userRole: UserRole, userId: string, createdBy?: string): boolean {
    if (userRole === UserRole.ADMIN || userRole === UserRole.MANUFACTURING_MANAGER) {
      return true;
    }

    if (userRole === UserRole.SHOP_FLOOR_OPERATOR && createdBy === userId) {
      return true;
    }

    return false;
  }

  static canAccessWorkOrder(userRole: UserRole, userId: string, assignedOperatorId?: string): boolean {
    if (userRole === UserRole.ADMIN || userRole === UserRole.MANUFACTURING_MANAGER) {
      return true;
    }

    if (userRole === UserRole.SHOP_FLOOR_OPERATOR && assignedOperatorId === userId) {
      return true;
    }

    return false;
  }

  static canAccessInventory(userRole: UserRole): boolean {
    return [
      UserRole.ADMIN,
      UserRole.MANUFACTURING_MANAGER,
      UserRole.INVENTORY_MANAGER
    ].includes(userRole);
  }

  // Token expiry parsing helper
  private static parseExpiry(expiry: string): number {
    const unit = expiry.slice(-1);
    const value = parseInt(expiry.slice(0, -1));

    switch (unit) {
      case 's': return value;
      case 'm': return value * 60;
      case 'h': return value * 60 * 60;
      case 'd': return value * 24 * 60 * 60;
      default: return 3600; // 1 hour default
    }
  }

  // Rate limiting helpers
  static generateRateLimitKey(identifier: string, endpoint: string): string {
    return `rate_limit:${identifier}:${endpoint}`;
  }

  // Session management
  static generateSessionId(): string {
    return jwt.sign(
      { 
        session: true, 
        timestamp: Date.now(),
        random: Math.random()
      }, 
      JWT_SECRET
    );
  }
}

// Middleware factory functions
export function createAuthMiddleware() {
  return (token: string): JwtPayload => {
    return AuthenticationService.verifyAccessToken(token);
  };
}

export function createPermissionMiddleware(requiredPermission: string) {
  return (userRole: UserRole): boolean => {
    return AuthenticationService.hasPermission(userRole, requiredPermission);
  };
}

export function createResourceAccessMiddleware() {
  return {
    manufacturingOrder: (userRole: UserRole, userId: string, createdBy?: string) =>
      AuthenticationService.canAccessManufacturingOrder(userRole, userId, createdBy),
    workOrder: (userRole: UserRole, userId: string, assignedOperatorId?: string) =>
      AuthenticationService.canAccessWorkOrder(userRole, userId, assignedOperatorId),
    inventory: (userRole: UserRole) =>
      AuthenticationService.canAccessInventory(userRole)
  };
}

// Export singleton
export { AuthenticationService };
export default AuthenticationService;