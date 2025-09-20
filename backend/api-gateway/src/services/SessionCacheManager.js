const Redis = require('ioredis');

/**
 * Enhanced Session and Cache Manager for Manufacturing Platform
 * Uses Upstash Redis for production-ready caching
 */
class SessionCacheManager {
  constructor() {
    // Use Upstash Redis URL from environment
    this.redisAvailable = false;
    this.inMemoryCache = new Map(); // Fallback cache
    
    try {
      // Initialize Redis with Upstash connection
      const redisUrl = process.env.REDIS_URL;
      
      if (redisUrl) {
        this.redis = new Redis(redisUrl, {
          retryDelayOnFailover: 100,
          enableReadyCheck: false,
          maxRetriesPerRequest: 3,
          connectTimeout: 10000,
          lazyConnect: true,
          tls: {
            // Enable TLS for Upstash Redis
            rejectUnauthorized: false
          }
        });

        this.redis.on('connect', () => {
          console.log('✅ Upstash Redis connected for session management');
          this.redisAvailable = true;
        });

        this.redis.on('error', (err) => {
          console.warn('⚠️ Redis connection error, using in-memory fallback:', err.message);
          this.redisAvailable = false;
        });

        this.redis.on('ready', () => {
          console.log('🚀 Redis client ready');
          this.redisAvailable = true;
        });

        // Try to connect
        this.redis.connect().catch(() => {
          console.warn('⚠️ Redis connection failed, using in-memory cache as fallback');
          this.redisAvailable = false;
        });
      } else {
        console.warn('⚠️ No REDIS_URL found, using in-memory cache');
        this.redisAvailable = false;
      }
    } catch (error) {
      console.warn('⚠️ Redis initialization failed, using in-memory cache:', error.message);
      this.redisAvailable = false;
    }

    // Cache TTL settings (in seconds)
    this.ttl = {
      userSession: 24 * 60 * 60, // 24 hours
      userProfile: 30 * 60,      // 30 minutes
      dashboardMetrics: 5 * 60,  // 5 minutes
      otpToken: 10 * 60,         // 10 minutes
      refreshToken: 7 * 24 * 60 * 60, // 7 days
      rolePermissions: 60 * 60,  // 1 hour
    };

    // Cache key prefixes
    this.keys = {
      userSession: (userId) => `session:user:${userId}`,
      userProfile: (userId) => `profile:user:${userId}`,
      dashboardCache: (userId, role) => `dashboard:${role}:${userId}`,
      otpToken: (email) => `otp:${email}`,
      refreshToken: (tokenId) => `refresh:${tokenId}`,
      rolePermissions: (role) => `permissions:${role}`,
      activeUsers: 'users:active',
      failedLogins: (ip) => `failed:${ip}`,
    };

    console.log('✅ Session Cache Manager initialized with Upstash Redis support');
  }

  // Helper method to set data (Redis or in-memory)
  async _setData(key, value, ttl) {
    try {
      if (this.redisAvailable && this.redis) {
        await this.redis.setex(key, ttl, value);
        return true;
      } else {
        // In-memory fallback with expiration
        this.inMemoryCache.set(key, {
          value,
          expires: Date.now() + (ttl * 1000)
        });
        return true;
      }
    } catch (error) {
      console.error('Cache set error:', error);
      // Fallback to in-memory
      this.inMemoryCache.set(key, {
        value,
        expires: Date.now() + (ttl * 1000)
      });
      return false;
    }
  }

  // Helper method to get data (Redis or in-memory)
  async _getData(key) {
    try {
      if (this.redisAvailable && this.redis) {
        return await this.redis.get(key);
      } else {
        // In-memory fallback
        const cached = this.inMemoryCache.get(key);
        if (cached) {
          if (Date.now() > cached.expires) {
            this.inMemoryCache.delete(key);
            return null;
          }
          return cached.value;
        }
        return null;
      }
    } catch (error) {
      console.error('Cache get error:', error);
      return null;
    }
  }

  // Helper method to delete data (Redis or in-memory)
  async _deleteData(key) {
    try {
      if (this.redisAvailable && this.redis) {
        await this.redis.del(key);
      } else {
        this.inMemoryCache.delete(key);
      }
    } catch (error) {
      console.error('Cache delete error:', error);
    }
  }

  // Helper method for set operations (Redis or in-memory)
  async _setAdd(key, value) {
    try {
      if (this.redisAvailable && this.redis) {
        await this.redis.sadd(key, value);
      } else {
        // In-memory set simulation
        const existing = this.inMemoryCache.get(key) || { value: new Set(), expires: Date.now() + (24 * 60 * 60 * 1000) };
        if (typeof existing.value === 'string') {
          existing.value = new Set([existing.value]);
        }
        if (!(existing.value instanceof Set)) {
          existing.value = new Set();
        }
        existing.value.add(value);
        this.inMemoryCache.set(key, existing);
      }
    } catch (error) {
      console.error('Cache set add error:', error);
    }
  }

  async _setRemove(key, value) {
    try {
      if (this.redisAvailable && this.redis) {
        await this.redis.srem(key, value);
      } else {
        const existing = this.inMemoryCache.get(key);
        if (existing && existing.value instanceof Set) {
          existing.value.delete(value);
          this.inMemoryCache.set(key, existing);
        }
      }
    } catch (error) {
      console.error('Cache set remove error:', error);
    }
  }

  async _setCount(key) {
    try {
      if (this.redisAvailable && this.redis) {
        return await this.redis.scard(key);
      } else {
        const existing = this.inMemoryCache.get(key);
        if (existing && existing.value instanceof Set) {
          return existing.value.size;
        }
        return 0;
      }
    } catch (error) {
      console.error('Cache set count error:', error);
      return 0;
    }
  }

  async _setMembers(key) {
    try {
      if (this.redisAvailable && this.redis) {
        return await this.redis.smembers(key);
      } else {
        const existing = this.inMemoryCache.get(key);
        if (existing && existing.value instanceof Set) {
          return Array.from(existing.value);
        }
        return [];
      }
    } catch (error) {
      console.error('Cache set members error:', error);
      return [];
    }
  }

  async _increment(key) {
    try {
      if (this.redisAvailable && this.redis) {
        return await this.redis.incr(key);
      } else {
        const existing = this.inMemoryCache.get(key);
        const currentValue = existing ? parseInt(existing.value) || 0 : 0;
        const newValue = currentValue + 1;
        this.inMemoryCache.set(key, {
          value: newValue.toString(),
          expires: Date.now() + (15 * 60 * 1000) // 15 minutes default
        });
        return newValue;
      }
    } catch (error) {
      console.error('Cache increment error:', error);
      return 0;
    }
  }

  async _expire(key, ttl) {
    try {
      if (this.redisAvailable && this.redis) {
        await this.redis.expire(key, ttl);
      } else {
        const existing = this.inMemoryCache.get(key);
        if (existing) {
          existing.expires = Date.now() + (ttl * 1000);
          this.inMemoryCache.set(key, existing);
        }
      }
    } catch (error) {
      console.error('Cache expire error:', error);
    }
  }

  // =============================================
  // SESSION MANAGEMENT
  // =============================================

  /**
   * Create user session with caching
   */
  async createSession(user, deviceInfo = {}) {
    try {
      const sessionData = {
        userId: user.id,
        email: user.email,
        role: user.role,
        loginId: user.login_id,
        fullName: user.full_name,
        lastActivity: new Date().toISOString(),
        deviceInfo: {
          userAgent: deviceInfo.userAgent || 'Unknown',
          ip: deviceInfo.ip || 'Unknown',
          location: deviceInfo.location || 'Unknown'
        },
        createdAt: new Date().toISOString()
      };

      // Store session in Redis
      const sessionKey = this.keys.userSession(user.id);
      await this._setData(sessionKey, JSON.stringify(sessionData), this.ttl.userSession);

      // Add to active users set
      await this._setAdd(this.keys.activeUsers, user.id);

      // Cache user profile for quick access
      await this.cacheUserProfile(user);

      console.log(`📊 Session created for user: ${user.email}`);
      return sessionData;
    } catch (error) {
      console.error('Session creation error:', error);
      throw error;
    }
  }

  /**
   * Get user session from cache
   */
  async getSession(userId) {
    try {
      const sessionKey = this.keys.userSession(userId);
      const sessionData = await this._getData(sessionKey);
      
      if (sessionData) {
        const session = JSON.parse(sessionData);
        
        // Update last activity
        session.lastActivity = new Date().toISOString();
        await this._setData(sessionKey, JSON.stringify(session), this.ttl.userSession);
        
        return session;
      }
      
      return null;
    } catch (error) {
      console.error('Get session error:', error);
      return null;
    }
  }

  /**
   * Update session activity
   */
  async updateSessionActivity(userId) {
    try {
      const session = await this.getSession(userId);
      if (session) {
        session.lastActivity = new Date().toISOString();
        const sessionKey = this.keys.userSession(userId);
        await this._setData(sessionKey, JSON.stringify(session), this.ttl.userSession);
      }
    } catch (error) {
      console.error('Update session activity error:', error);
    }
  }

  /**
   * Destroy user session
   */
  async destroySession(userId) {
    try {
      const sessionKey = this.keys.userSession(userId);
      await this._deleteData(sessionKey);
      await this._setRemove(this.keys.activeUsers, userId);
      
      // Clear user-related caches
      await this.clearUserCaches(userId);
      
      console.log(`🗑️ Session destroyed for user: ${userId}`);
    } catch (error) {
      console.error('Destroy session error:', error);
    }
  }

  // =============================================
  // USER PROFILE CACHING
  // =============================================

  /**
   * Cache user profile data
   */
  async cacheUserProfile(user) {
    try {
      const profileData = {
        id: user.id,
        email: user.email,
        loginId: user.login_id,
        fullName: user.full_name,
        role: user.role,
        avatar: user.avatar,
        isActive: user.is_active,
        createdAt: user.created_at,
        lastLogin: new Date().toISOString()
      };

      const profileKey = this.keys.userProfile(user.id);
      await this._setData(profileKey, JSON.stringify(profileData), this.ttl.userProfile);
      
      return profileData;
    } catch (error) {
      console.error('Cache user profile error:', error);
      return null;
    }
  }

  /**
   * Get cached user profile
   */
  async getCachedUserProfile(userId) {
    try {
      const profileKey = this.keys.userProfile(userId);
      const profileData = await this._getData(profileKey);
      return profileData ? JSON.parse(profileData) : null;
    } catch (error) {
      console.error('Get cached user profile error:', error);
      return null;
    }
  }

  // =============================================
  // OTP TOKEN MANAGEMENT
  // =============================================

  /**
   * Store OTP token with expiration
   */
  async storeOTP(email, otp, purpose = 'password_reset') {
    try {
      const otpData = {
        email,
        otp,
        purpose,
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + this.ttl.otpToken * 1000).toISOString()
      };

      const otpKey = this.keys.otpToken(email);
      await this._setData(otpKey, JSON.stringify(otpData), this.ttl.otpToken);
      
      console.log(`🔑 OTP stored for ${email}, expires in ${this.ttl.otpToken / 60} minutes`);
      return otpData;
    } catch (error) {
      console.error('Store OTP error:', error);
      throw error;
    }
  }

  /**
   * Verify and consume OTP token
   */
  async verifyOTP(email, providedOTP) {
    try {
      const otpKey = this.keys.otpToken(email);
      const otpData = await this._getData(otpKey);
      
      if (!otpData) {
        return { valid: false, error: 'OTP not found or expired' };
      }

      const otp = JSON.parse(otpData);
      
      if (otp.otp !== providedOTP) {
        return { valid: false, error: 'Invalid OTP code' };
      }

      // OTP is valid, delete it (one-time use)
      await this._deleteData(otpKey);
      
      console.log(`✅ OTP verified and consumed for ${email}`);
      return { valid: true, purpose: otp.purpose };
    } catch (error) {
      console.error('Verify OTP error:', error);
      return { valid: false, error: 'OTP verification failed' };
    }
  }

  // =============================================
  // DASHBOARD CACHING
  // =============================================

  /**
   * Cache dashboard metrics by role
   */
  async cacheDashboardMetrics(userId, role, metrics) {
    try {
      const cacheKey = this.keys.dashboardCache(userId, role);
      const cacheData = {
        ...metrics,
        cachedAt: new Date().toISOString(),
        userId,
        role
      };

      await this._setData(cacheKey, JSON.stringify(cacheData), this.ttl.dashboardMetrics);
      console.log(`📊 Dashboard metrics cached for ${role}: ${userId}`);
    } catch (error) {
      console.error('Cache dashboard metrics error:', error);
    }
  }

  /**
   * Get cached dashboard metrics
   */
  async getCachedDashboardMetrics(userId, role) {
    try {
      const cacheKey = this.keys.dashboardCache(userId, role);
      const cachedData = await this._getData(cacheKey);
      return cachedData ? JSON.parse(cachedData) : null;
    } catch (error) {
      console.error('Get cached dashboard metrics error:', error);
      return null;
    }
  }

  // =============================================
  // ROLE PERMISSIONS CACHING
  // =============================================

  /**
   * Cache role permissions
   */
  async cacheRolePermissions(role, permissions) {
    try {
      const permKey = this.keys.rolePermissions(role);
      await this._setData(permKey, JSON.stringify(permissions), this.ttl.rolePermissions);
    } catch (error) {
      console.error('Cache role permissions error:', error);
    }
  }

  /**
   * Get cached role permissions
   */
  async getCachedRolePermissions(role) {
    try {
      const permKey = this.keys.rolePermissions(role);
      const permissions = await this._getData(permKey);
      return permissions ? JSON.parse(permissions) : null;
    } catch (error) {
      console.error('Get cached role permissions error:', error);
      return null;
    }
  }

  // =============================================
  // SECURITY FEATURES
  // =============================================

  /**
   * Track failed login attempts
   */
  async trackFailedLogin(ip) {
    try {
      const failKey = this.keys.failedLogins(ip);
      const attempts = await this._increment(failKey);
      
      if (attempts === 1) {
        // Set expiration for first attempt
        await this._expire(failKey, 15 * 60); // 15 minutes
      }
      
      return attempts;
    } catch (error) {
      console.error('Track failed login error:', error);
      return 0;
    }
  }

  /**
   * Check if IP is blocked due to failed attempts
   */
  async isIPBlocked(ip) {
    try {
      const failKey = this.keys.failedLogins(ip);
      const attempts = await this._getData(failKey);
      return parseInt(attempts || 0) >= 5; // Block after 5 failed attempts
    } catch (error) {
      console.error('Check IP blocked error:', error);
      return false;
    }
  }

  /**
   * Clear failed login attempts (successful login)
   */
  async clearFailedAttempts(ip) {
    try {
      const failKey = this.keys.failedLogins(ip);
      await this._deleteData(failKey);
    } catch (error) {
      console.error('Clear failed attempts error:', error);
    }
  }

  // =============================================
  // ACTIVE USERS MANAGEMENT
  // =============================================

  /**
   * Get active users count
   */
  async getActiveUsersCount() {
    try {
      return await this._setCount(this.keys.activeUsers);
    } catch (error) {
      console.error('Get active users count error:', error);
      return 0;
    }
  }

  /**
   * Get all active user IDs
   */
  async getActiveUsers() {
    try {
      return await this._setMembers(this.keys.activeUsers);
    } catch (error) {
      console.error('Get active users error:', error);
      return [];
    }
  }

  // =============================================
  // CLEANUP UTILITIES
  // =============================================

  /**
   * Clear all user-related caches
   */
  async clearUserCaches(userId) {
    try {
      const user = await this.getCachedUserProfile(userId);
      if (user) {
        // Clear specific user caches
        await Promise.all([
          this._deleteData(this.keys.userProfile(userId)),
          this._deleteData(this.keys.dashboardCache(userId, user.role)),
          this._deleteData(this.keys.otpToken(user.email))
        ]);
      }
    } catch (error) {
      console.error('Clear user caches error:', error);
    }
  }

  /**
   * Health check for Redis connection
   */
  async healthCheck() {
    try {
      const result = await this.redis.ping();
      return {
        redis: result === 'PONG',
        activeUsers: await this.getActiveUsersCount(),
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      return {
        redis: false,
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }
}

module.exports = SessionCacheManager;