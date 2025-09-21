import Redis from 'ioredis';
import { manufacturingLogger } from './logger';

// Redis client configuration
const redisConfig = {
  host: process.env.REDIS_HOST || 'complete-dragon-6720.upstash.io',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  password: process.env.REDIS_PASSWORD || 'ARpAAAImcDI5NzAyYmNmZTdhZDA0ZjIyODhiOTdjMTVmMmI3Y2RlOXAyNjcyMA',
  retryDelayOnFailover: 100,
  maxRetriesPerRequest: 3,
  lazyConnect: true,
  keepAlive: 30000,
  connectTimeout: 60000,
  commandTimeout: 5000
};

// Create Redis client instance
export const redisClient = new Redis(redisConfig);

// Redis connection event handlers
redisClient.on('connect', () => {
  manufacturingLogger.info('Redis connected successfully');
});

redisClient.on('error', (error) => {
  manufacturingLogger.error('Redis connection error', { error: error.message });
});

redisClient.on('close', () => {
  manufacturingLogger.warn('Redis connection closed');
});

redisClient.on('reconnecting', () => {
  manufacturingLogger.info('Redis reconnecting...');
});

// Manufacturing-specific cache utilities
export class ManufacturingCache {
  private client: Redis;
  private serviceName: string;

  constructor(serviceName: string) {
    this.client = redisClient;
    this.serviceName = serviceName;
  }

  // Dashboard metrics caching (30 seconds TTL)
  async cacheDashboardMetrics(userId: string, metrics: any): Promise<void> {
    const key = `dashboard:metrics:${userId}`;
    const ttl = parseInt(process.env.CACHE_TTL_DASHBOARD || '30');
    
    try {
      await this.client.setex(key, ttl, JSON.stringify(metrics));
      manufacturingLogger.logCacheHit(key, this.serviceName);
    } catch (error) {
      manufacturingLogger.error('Failed to cache dashboard metrics', { 
        key, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
    }
  }

  async getDashboardMetrics(userId: string): Promise<any | null> {
    const key = `dashboard:metrics:${userId}`;
    
    try {
      const cached = await this.client.get(key);
      if (cached) {
        manufacturingLogger.logCacheHit(key, this.serviceName);
        return JSON.parse(cached);
      } else {
        manufacturingLogger.logCacheMiss(key, this.serviceName);
        return null;
      }
    } catch (error) {
      manufacturingLogger.error('Failed to get cached dashboard metrics', { 
        key, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
      return null;
    }
  }

  // BOM explosion caching (5 minutes TTL)
  async cacheBomExplosion(bomId: string, quantity: number, explosion: any): Promise<void> {
    const key = `bom:explosion:${bomId}:${quantity}`;
    const ttl = parseInt(process.env.CACHE_TTL_BOM_EXPLOSION || '300');
    
    try {
      await this.client.setex(key, ttl, JSON.stringify(explosion));
      manufacturingLogger.info('BOM explosion cached', { key, ttl });
    } catch (error) {
      manufacturingLogger.error('Failed to cache BOM explosion', { 
        key, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
    }
  }

  async getBomExplosion(bomId: string, quantity: number): Promise<any | null> {
    const key = `bom:explosion:${bomId}:${quantity}`;
    
    try {
      const cached = await this.client.get(key);
      if (cached) {
        manufacturingLogger.logCacheHit(key, this.serviceName);
        return JSON.parse(cached);
      } else {
        manufacturingLogger.logCacheMiss(key, this.serviceName);
        return null;
      }
    } catch (error) {
      manufacturingLogger.error('Failed to get cached BOM explosion', { 
        key, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
      return null;
    }
  }

  // Work center capacity caching (1 hour TTL)
  async cacheWorkCenterCapacity(workCenterId: string, date: string, capacity: any): Promise<void> {
    const key = `work_center:capacity:${workCenterId}:${date}`;
    const ttl = parseInt(process.env.CACHE_TTL_WORK_CENTER || '3600');
    
    try {
      await this.client.setex(key, ttl, JSON.stringify(capacity));
      manufacturingLogger.info('Work center capacity cached', { key, ttl });
    } catch (error) {
      manufacturingLogger.error('Failed to cache work center capacity', { 
        key, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
    }
  }

  async getWorkCenterCapacity(workCenterId: string, date: string): Promise<any | null> {
    const key = `work_center:capacity:${workCenterId}:${date}`;
    
    try {
      const cached = await this.client.get(key);
      if (cached) {
        manufacturingLogger.logCacheHit(key, this.serviceName);
        return JSON.parse(cached);
      } else {
        manufacturingLogger.logCacheMiss(key, this.serviceName);
        return null;
      }
    } catch (error) {
      manufacturingLogger.error('Failed to get cached work center capacity', { 
        key, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
      return null;
    }
  }

  // Stock levels caching (real-time with write-through)
  async cacheStockLevel(productId: string, locationId: string, quantity: number): Promise<void> {
    const key = `stock:levels:${productId}:${locationId}`;
    
    try {
      await this.client.set(key, quantity.toString());
      manufacturingLogger.info('Stock level cached', { key, quantity });
    } catch (error) {
      manufacturingLogger.error('Failed to cache stock level', { 
        key, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
    }
  }

  async getStockLevel(productId: string, locationId: string): Promise<number | null> {
    const key = `stock:levels:${productId}:${locationId}`;
    
    try {
      const cached = await this.client.get(key);
      if (cached !== null) {
        manufacturingLogger.logCacheHit(key, this.serviceName);
        return parseFloat(cached);
      } else {
        manufacturingLogger.logCacheMiss(key, this.serviceName);
        return null;
      }
    } catch (error) {
      manufacturingLogger.error('Failed to get cached stock level', { 
        key, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
      return null;
    }
  }

  // User session caching (24 hours TTL)
  async cacheUserSession(userId: string, sessionData: any): Promise<void> {
    const key = `user:session:${userId}`;
    const ttl = parseInt(process.env.CACHE_TTL_USER_SESSION || '86400');
    
    try {
      await this.client.setex(key, ttl, JSON.stringify(sessionData));
      manufacturingLogger.info('User session cached', { userId, ttl });
    } catch (error) {
      manufacturingLogger.error('Failed to cache user session', { 
        key, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
    }
  }

  async getUserSession(userId: string): Promise<any | null> {
    const key = `user:session:${userId}`;
    
    try {
      const cached = await this.client.get(key);
      if (cached) {
        manufacturingLogger.logCacheHit(key, this.serviceName);
        return JSON.parse(cached);
      } else {
        manufacturingLogger.logCacheMiss(key, this.serviceName);
        return null;
      }
    } catch (error) {
      manufacturingLogger.error('Failed to get cached user session', { 
        key, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
      return null;
    }
  }

  // Cache invalidation methods
  async invalidateDashboardMetrics(userId: string): Promise<void> {
    const pattern = `dashboard:metrics:${userId}*`;
    await this.invalidatePattern(pattern);
  }

  async invalidateBomExplosions(bomId: string): Promise<void> {
    const pattern = `bom:explosion:${bomId}:*`;
    await this.invalidatePattern(pattern);
  }

  async invalidateWorkCenterCapacity(workCenterId: string): Promise<void> {
    const pattern = `work_center:capacity:${workCenterId}:*`;
    await this.invalidatePattern(pattern);
  }

  async invalidateStockLevel(productId: string): Promise<void> {
    const pattern = `stock:levels:${productId}:*`;
    await this.invalidatePattern(pattern);
  }

  private async invalidatePattern(pattern: string): Promise<void> {
    try {
      const keys = await this.client.keys(pattern);
      if (keys.length > 0) {
        await this.client.del(...keys);
        manufacturingLogger.info('Cache invalidated', { pattern, keysCount: keys.length });
      }
    } catch (error) {
      manufacturingLogger.error('Failed to invalidate cache pattern', { 
        pattern, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
    }
  }

  // Generic cache operations
  async set(key: string, value: any, ttl?: number): Promise<void> {
    try {
      const serialized = JSON.stringify(value);
      if (ttl) {
        await this.client.setex(key, ttl, serialized);
      } else {
        await this.client.set(key, serialized);
      }
    } catch (error) {
      manufacturingLogger.error('Failed to set cache key', { 
        key, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
    }
  }

  async get(key: string): Promise<any | null> {
    try {
      const cached = await this.client.get(key);
      return cached ? JSON.parse(cached) : null;
    } catch (error) {
      manufacturingLogger.error('Failed to get cache key', { 
        key, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
      return null;
    }
  }

  async delete(key: string): Promise<void> {
    try {
      await this.client.del(key);
    } catch (error) {
      manufacturingLogger.error('Failed to delete cache key', { 
        key, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
    }
  }

  // Health check
  async isHealthy(): Promise<boolean> {
    try {
      await this.client.ping();
      return true;
    } catch (error) {
      manufacturingLogger.error('Redis health check failed', { 
        error: error instanceof Error ? error.message : 'Unknown error' 
      });
      return false;
    }
  }
}

// Export default cache instance
export default ManufacturingCache;