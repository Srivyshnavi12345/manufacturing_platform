// Advanced Manufacturing Database with Redis Integration
// Uses environment variables and implements full caching strategy

require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');
const Redis = require('ioredis');

// =============================================
// 1. ENVIRONMENT-BASED CONNECTION MANAGER
// =============================================
class AdvancedManufacturingDB {
    constructor() {
        // Initialize Supabase clients using environment variables
        this.supabaseConfig = {
            url: process.env.SUPABASE_URL,
            anonKey: process.env.SUPABASE_ANON_KEY,
            serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
            // Multi-region configuration
            regions: {
                primary: process.env.SUPABASE_URL,
                replica_us_west: process.env.SUPABASE_REPLICA_US_WEST || process.env.SUPABASE_URL,
                replica_eu: process.env.SUPABASE_REPLICA_EU || process.env.SUPABASE_URL,
                replica_asia: process.env.SUPABASE_REPLICA_ASIA || process.env.SUPABASE_URL
            }
        };

        // Validate required environment variables
        this.validateEnvironment();

        // Sharding configuration
        this.shardConfig = {
            enabled: process.env.SHARDING_ENABLED === 'true' || false,
            shardCount: parseInt(process.env.SHARD_COUNT) || 4,
            strategy: process.env.SHARD_STRATEGY || 'hash' // 'hash', 'range', 'directory'
        };

        // Create specialized Supabase clients with sharding support
        this.initializeClients();

        // Initialize Redis for caching and session management
        this.redisReady = this.initializeRedis();

        // Connection and performance metrics
        this.metrics = {
            supabaseRequests: { read: 0, write: 0, errors: 0 },
            redisOperations: { hits: 0, misses: 0, sets: 0, errors: 0 },
            performance: { avgResponseTime: 0, totalRequests: 0 },
            sharding: { shardDistribution: {}, crossShardQueries: 0 },
            replication: { failovers: 0, regionLatency: {} }
        };

        // Cache TTL settings from environment
        this.cacheTTL = {
            dashboard: parseInt(process.env.CACHE_TTL_DASHBOARD) || 30,
            bomExplosion: parseInt(process.env.CACHE_TTL_BOM_EXPLOSION) || 300,
            workCenter: parseInt(process.env.CACHE_TTL_WORK_CENTER) || 3600,
            userSession: parseInt(process.env.CACHE_TTL_USER_SESSION) || 86400
        };

        console.log('✅ Advanced Manufacturing DB initialized with Redis caching');
    }

    // =============================================
    // SHARDING & REPLICATION INITIALIZATION
    // =============================================
    
    initializeClients() {
        const regions = Object.keys(this.supabaseConfig.regions);
        this.clients = {};
        this.regionClients = {};
        
        // Initialize clients for each region
        regions.forEach(region => {
            const regionUrl = this.supabaseConfig.regions[region];
            
            this.regionClients[region] = {
                write: createClient(regionUrl, this.supabaseConfig.serviceKey, {
                    db: { schema: 'public' },
                    auth: { autoRefreshToken: false, persistSession: false },
                    global: { headers: { 'x-client-info': `manufacturing-write-${region}` } }
                }),
                read: createClient(regionUrl, this.supabaseConfig.anonKey, {
                    db: { schema: 'public' },
                    auth: { autoRefreshToken: false, persistSession: false },
                    global: { headers: { 'x-client-info': `manufacturing-read-${region}` } }
                })
            };
        });

        // Set primary clients (backward compatibility)
        this.clients.write = this.regionClients.primary.write;
        this.clients.read = this.regionClients.primary.read;

        // Initialize shards if sharding is enabled
        if (this.shardConfig.enabled) {
            this.initializeShards();
        }

        console.log(`✅ Initialized clients for ${regions.length} regions`);
        if (this.shardConfig.enabled) {
            console.log(`✅ Sharding enabled with ${this.shardConfig.shardCount} shards`);
        }
    }

    initializeShards() {
        this.shards = {};
        
        for (let i = 0; i < this.shardConfig.shardCount; i++) {
            const shardUrl = process.env[`SHARD_${i}_URL`] || this.supabaseConfig.url;
            const shardKey = process.env[`SHARD_${i}_KEY`] || this.supabaseConfig.serviceKey;
            
            this.shards[i] = {
                write: createClient(shardUrl, shardKey, {
                    db: { schema: 'public' },
                    auth: { autoRefreshToken: false, persistSession: false },
                    global: { headers: { 'x-client-info': `shard-${i}-write` } }
                }),
                read: createClient(shardUrl, this.supabaseConfig.anonKey, {
                    db: { schema: 'public' },
                    auth: { autoRefreshToken: false, persistSession: false },
                    global: { headers: { 'x-client-info': `shard-${i}-read` } }
                })
            };
        }
    }

    // =============================================
    // SHARDING LOGIC
    // =============================================
    
    getShardForKey(key, table = 'manufacturing_orders') {
        if (!this.shardConfig.enabled) return 0;
        
        switch (this.shardConfig.strategy) {
            case 'hash':
                return this.hashSharding(key);
            case 'range':
                return this.rangeSharding(key, table);
            case 'directory':
                return this.directorySharding(key, table);
            default:
                return 0;
        }
    }

    hashSharding(key) {
        // Simple hash-based sharding
        const hash = this.simpleHash(key.toString());
        const shard = hash % this.shardConfig.shardCount;
        
        // Track shard distribution for metrics
        if (!this.metrics.sharding.shardDistribution[shard]) {
            this.metrics.sharding.shardDistribution[shard] = 0;
        }
        this.metrics.sharding.shardDistribution[shard]++;
        
        return shard;
    }

    rangeSharding(key, table) {
        // Range-based sharding (e.g., by date for manufacturing_orders)
        if (table === 'manufacturing_orders' && key.includes('/')) {
            const year = key.split('/')[1];
            const yearNum = parseInt(year) || new Date().getFullYear();
            return yearNum % this.shardConfig.shardCount;
        }
        return this.hashSharding(key);
    }

    directorySharding(key, table) {
        // Directory-based sharding (lookup table)
        // For now, fallback to hash
        return this.hashSharding(key);
    }

    simpleHash(str) {
        let hash = 0;
        for (let i = 0; i < str.length; i++) {
            const char = str.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32-bit integer
        }
        return Math.abs(hash);
    }

    // =============================================
    // REGION SELECTION & FAILOVER
    // =============================================
    
    async getBestRegion(operation = 'read') {
        // Simple region selection based on latency (can be enhanced)
        const regions = Object.keys(this.supabaseConfig.regions);
        
        // For now, prefer primary, but can add latency-based selection
        for (const region of ['primary', ...regions.filter(r => r !== 'primary')]) {
            try {
                const client = this.regionClients[region]?.[operation];
                if (client) {
                    // Test connection with a simple query
                    const startTime = Date.now();
                    const { error } = await client.from('users').select('count').limit(1).single();
                    const latency = Date.now() - startTime;
                    
                    this.metrics.replication.regionLatency[region] = latency;
                    
                    if (!error || error.code === 'PGRST116') { // No rows is OK
                        return region;
                    }
                }
            } catch (error) {
                console.warn(`Region ${region} unavailable:`, error.message);
                this.metrics.replication.failovers++;
            }
        }
        
        return 'primary'; // Fallback
    }

    // Add convenient access to Supabase client
    get supabase() {
        return this.getClient('read');
    }

    // Add convenient cache methods
    async setCache(key, data, ttl = 300) {
        return await this.cacheSet(key, data, ttl);
    }

    async getCache(key) {
        return await this.cacheGet(key);
    }

    // Add convenient manufacturing order methods
    async createManufacturingOrder(orderData) {
        try {
            // Generate a unique MO number if not provided
            const moNumber = orderData.mo_number || `MO/${new Date().getFullYear()}/${String(Date.now()).slice(-6)}`;
            
            const insertData = {
                mo_number: moNumber,
                finished_product_id: orderData.finished_product_id || 1,
                bom_header_id: orderData.bom_header_id || 1,
                quantity_to_produce: orderData.quantity_to_produce || orderData.quantity || 1,
                status: orderData.status || 'draft',
                priority: orderData.priority || 'medium',
                schedule_date: orderData.schedule_date || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                created_by: orderData.created_by || 1,
                created_at: new Date().toISOString()
            };

            const { data, error } = await this.getClient('write')
                .from('manufacturing_orders')
                .insert(insertData)
                .select()
                .single();

            if (error) {
                return { success: false, error: error.message };
            }

            // Invalidate relevant caches
            await this.cacheDel('dashboard:main');

            return { success: true, data };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    async getManufacturingOrders() {
        try {
            const { data, error } = await this.getClient('read')
                .from('manufacturing_orders')
                .select('*')
                .order('created_at', { ascending: false })
                .limit(10);

            if (error) {
                return { success: false, error: error.message };
            }

            return { success: true, data };
        } catch (error) {
            return { success: false, error: error.message };
        }
    }

    // Add session management methods
    async createSession(sessionData) {
        const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const sessionInfo = {
            ...sessionData,
            session_id: sessionId,
            created_at: new Date().toISOString(),
            last_activity: new Date().toISOString()
        };

        const success = await this.setCache(sessionId, sessionInfo, this.cacheTTL.userSession);
        return success ? sessionId : null;
    }

    async getSession(sessionId) {
        return await this.getCache(sessionId);
    }

    validateEnvironment() {
        const required = [
            'SUPABASE_URL', 
            'SUPABASE_ANON_KEY', 
            'SUPABASE_SERVICE_ROLE_KEY', 
            'REDIS_URL'
        ];

        const missing = required.filter(key => !process.env[key]);
        if (missing.length > 0) {
            throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
        }
    }

    async initializeRedis() {
        try {
            console.log('🔄 Connecting to Upstash Redis...');
            
            // Create Redis client with Upstash configuration
            this.redis = new Redis(process.env.REDIS_URL, {
                retryDelayOnFailover: 100,
                enableReadyCheck: true,
                maxRetriesPerRequest: 3,
                lazyConnect: true,
                connectTimeout: 10000,
                commandTimeout: 5000,
                enableOfflineQueue: false,
                tls: {} // Enable TLS for rediss:// protocol
            });

            // Test connection
            await this.redis.connect();
            const pong = await this.redis.ping();
            
            if (pong === 'PONG') {
                console.log('✅ Redis connected successfully to Upstash');
                
                // Test basic operations
                await this.redis.set('connection_test', 'success');
                const testValue = await this.redis.get('connection_test');
                
                if (testValue === 'success') {
                    console.log('✅ Redis operations working correctly');
                    await this.redis.del('connection_test');
                } else {
                    console.log('⚠️ Redis operations may have issues');
                }
            }

            // Set up error handlers
            this.redis.on('error', (error) => {
                console.log('❌ Redis connection error:', error.message);
            });

            this.redis.on('connect', () => {
                console.log('🔌 Redis connected');
            });

            this.redis.on('disconnect', () => {
                console.log('🔌 Redis disconnected');
            });

        } catch (error) {
            console.log('❌ Redis initialization failed:', error.message);
            console.log('⚠️ Using in-memory cache as fallback');
            
            // Fallback to in-memory cache
            this.redis = null;
            this.memoryCache = new Map();
            this.cacheTimeouts = new Map();
            console.log('✅ In-memory cache initialized');
        }
    }

    // Get appropriate Supabase client with sharding and region support
    async getClientAdvanced(operation = 'read', key = null, table = null, region = null) {
        let selectedShard = 0;
        let selectedRegion = region || 'primary';
        
        // Determine shard if sharding is enabled and key is provided
        if (this.shardConfig.enabled && key) {
            selectedShard = this.getShardForKey(key, table);
            
            // Use shard-specific client if available
            if (this.shards && this.shards[selectedShard]) {
                this.metrics.supabaseRequests[operation]++;
                return this.shards[selectedShard][operation];
            }
        }
        
        // Determine best region for the operation
        if (!region && this.regionClients) {
            try {
                selectedRegion = await this.getBestRegion(operation);
            } catch (error) {
                selectedRegion = 'primary';
            }
        }
        
        // Get client from selected region
        const client = this.regionClients?.[selectedRegion]?.[operation] || this.clients[operation];
        
        if (!client) {
            console.error(`No client available for operation: ${operation}, region: ${selectedRegion}`);
            // Fallback to primary
            this.metrics.supabaseRequests[operation]++;
            return this.clients[operation];
        }
        
        this.metrics.supabaseRequests[operation]++;
        return client;
    }

    // Simple client getter (backward compatibility)
    getClient(operation = 'read') {
        const client = operation === 'write' ? this.clients.write : this.clients.read;
        this.metrics.supabaseRequests[operation]++;
        return client;
    }

    // =============================================
    // 2. REDIS CACHING OPERATIONS
    // =============================================

    // Generic cache operations (with fallback to memory)
    async cacheGet(key) {
        if (this.redis) {
            try {
                const cached = await this.redis.get(key);
                if (cached) {
                    this.metrics.redisOperations.hits++;
                    return JSON.parse(cached);
                } else {
                    this.metrics.redisOperations.misses++;
                    return null;
                }
            } catch (error) {
                console.error('Cache GET error:', error);
                this.metrics.redisOperations.errors++;
                return null;
            }
        } else if (this.memoryCache) {
            // Fallback to memory cache
            const cached = this.memoryCache.get(key);
            if (cached) {
                this.metrics.redisOperations.hits++;
                return cached;
            } else {
                this.metrics.redisOperations.misses++;
                return null;
            }
        }
        return null;
    }

    async cacheSet(key, data, ttl = 300) {
        if (this.redis) {
            try {
                await this.redis.setex(key, ttl, JSON.stringify(data));
                this.metrics.redisOperations.sets++;
                return true;
            } catch (error) {
                console.error('Cache SET error:', error);
                this.metrics.redisOperations.errors++;
                return false;
            }
        } else if (this.memoryCache) {
            // Fallback to memory cache with TTL
            this.memoryCache.set(key, data);
            this.metrics.redisOperations.sets++;
            
            // Set timeout for TTL
            if (this.cacheTimeouts.has(key)) {
                clearTimeout(this.cacheTimeouts.get(key));
            }
            
            const timeout = setTimeout(() => {
                this.memoryCache.delete(key);
                this.cacheTimeouts.delete(key);
            }, ttl * 1000);
            
            this.cacheTimeouts.set(key, timeout);
            return true;
        }
        return false;
    }

    async cacheDel(key) {
        if (this.redis) {
            try {
                await this.redis.del(key);
                return true;
            } catch (error) {
                console.error('Cache DEL error:', error);
                return false;
            }
        } else if (this.memoryCache) {
            this.memoryCache.delete(key);
            if (this.cacheTimeouts.has(key)) {
                clearTimeout(this.cacheTimeouts.get(key));
                this.cacheTimeouts.delete(key);
            }
            return true;
        }
        return false;
    }

    // Invalidate related cache keys
    async invalidateCache(pattern) {
        if (!this.redis) return;

        try {
            const keys = await this.redis.keys(pattern);
            if (keys.length > 0) {
                await this.redis.del(...keys);
                console.log(`🗑️ Invalidated ${keys.length} cache keys matching: ${pattern}`);
            }
        } catch (error) {
            console.error('Cache invalidation error:', error);
        }
    }

    // =============================================
    // 3. CACHED MANUFACTURING OPERATIONS
    // =============================================

    // Get dashboard data with caching
    async getDashboardData() {
        const startTime = Date.now();
        const cacheKey = 'dashboard:main';
        
        try {
            // Try cache first
            let dashboard = await this.cacheGet(cacheKey);
            if (dashboard) {
                console.log('📊 Dashboard data from cache');
                return { ...dashboard, source: 'cache' };
            }

            // Fetch from database
            const [moStats, stockStats, woStats] = await Promise.all([
                this.getClient('read')
                    .from('manufacturing_orders')
                    .select('status, estimated_cost, schedule_date, created_at')
                    .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()),
                
                this.getClient('read')
                    .from('products')
                    .select('on_hand, min_stock_level, is_active, total_value')
                    .eq('is_active', true),
                
                this.getClient('read')
                    .from('work_orders')
                    .select('status, created_at')
                    .gte('created_at', new Date().toISOString().split('T')[0])
            ]);

            const moData = moStats.data || [];
            const stockData = stockStats.data || [];
            const woData = woStats.data || [];

            dashboard = {
                confirmed_orders: moData.filter(mo => mo.status === 'confirmed').length,
                in_progress_orders: moData.filter(mo => mo.status === 'in_progress').length,
                completed_orders: moData.filter(mo => mo.status === 'done').length,
                overdue_orders: moData.filter(mo => 
                    new Date(mo.schedule_date) < new Date() && 
                    !['done', 'cancelled'].includes(mo.status)
                ).length,
                active_order_value: moData
                    .filter(mo => ['confirmed', 'in_progress'].includes(mo.status))
                    .reduce((sum, mo) => sum + (mo.estimated_cost || 0), 0),
                low_stock_items: stockData.filter(p => p.on_hand <= p.min_stock_level).length,
                total_inventory_value: stockData.reduce((sum, p) => sum + (p.total_value || 0), 0),
                active_work_orders: woData.filter(wo => wo.status === 'in_progress').length,
                queued_work_orders: woData.filter(wo => wo.status === 'ready').length,
                generated_at: new Date().toISOString(),
                source: 'database'
            };

            // Cache the result
            await this.cacheSet(cacheKey, dashboard, this.cacheTTL.dashboard);
            
            const responseTime = Date.now() - startTime;
            this.updatePerformanceMetrics(responseTime);

            return dashboard;

        } catch (error) {
            this.metrics.supabaseRequests.errors++;
            throw error;
        }
    }

    // Get manufacturing order with caching
    async getManufacturingOrder(moId) {
        const cacheKey = `mo:${moId}`;
        
        try {
            // Try cache first
            let mo = await this.cacheGet(cacheKey);
            if (mo) {
                return { ...mo, source: 'cache' };
            }

            // Fetch from database with related data
            const { data, error } = await this.getClient('read')
                .from('manufacturing_orders')
                .select(`
                    *,
                    products:finished_product_id(*),
                    bom_headers:bom_header_id(*),
                    work_orders(*),
                    mo_component_requirements(
                        *,
                        products:component_product_id(*)
                    ),
                    created_by_user:created_by(loginid, full_name),
                    assignee_user:assignee(loginid, full_name)
                `)
                .eq('id', moId)
                .single();

            if (error) throw error;

            mo = { ...data, source: 'database' };
            
            // Cache for 5 minutes (manufacturing orders change frequently)
            await this.cacheSet(cacheKey, mo, 300);

            return mo;

        } catch (error) {
            this.metrics.supabaseRequests.errors++;
            throw error;
        }
    }

    // BOM explosion with caching
    async getBOMExplosion(bomHeaderId) {
        const cacheKey = `bom:explosion:${bomHeaderId}`;
        
        try {
            let bomExplosion = await this.cacheGet(cacheKey);
            if (bomExplosion) {
                return { ...bomExplosion, source: 'cache' };
            }

            const { data, error } = await this.getClient('read')
                .from('bom_headers')
                .select(`
                    *,
                    finished_product:finished_product_id(*),
                    bom_lines(
                        *,
                        component_product:component_product_id(*)
                    )
                `)
                .eq('id', bomHeaderId)
                .single();

            if (error) throw error;

            bomExplosion = { ...data, source: 'database' };
            
            // Cache BOM explosion for longer (doesn't change often)
            await this.cacheSet(cacheKey, bomExplosion, this.cacheTTL.bomExplosion);

            return bomExplosion;

        } catch (error) {
            this.metrics.supabaseRequests.errors++;
            throw error;
        }
    }

    // =============================================
    // 4. WRITE OPERATIONS WITH CACHE INVALIDATION
    // =============================================

    async createManufacturingOrder(orderData, userId = null) {
        const startTime = Date.now();
        
        try {
            // Generate a unique MO number if not provided
            const moNumber = orderData.mo_number || `MO/${new Date().getFullYear()}/${String(Date.now()).slice(-6)}`;
            
            // Prepare insert data with required fields
            const insertData = {
                mo_number: moNumber,
                finished_product_id: orderData.finished_product_id || 1,
                bom_header_id: orderData.bom_header_id || 1,
                quantity_to_produce: orderData.quantity_to_produce || orderData.quantity || 1,
                status: orderData.status || 'draft',
                priority: orderData.priority || 'medium',
                schedule_date: orderData.schedule_date || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                created_by: userId || orderData.created_by || 1,
                created_at: new Date().toISOString()
            };

            // Use advanced client selection for sharding
            const client = await this.getClientAdvanced('write', moNumber, 'manufacturing_orders');
            
            // Create MO in database (with potential sharding)
            const { data: mo, error: moError } = await client
                .from('manufacturing_orders')
                .insert(insertData)
                .select()
                .single();

            if (moError) {
                throw moError;
            }

            if (moError) throw moError;

            // Get BOM components and create requirements
            const { data: bomComponents, error: bomError } = await this.getClient('read')
                .from('bom_lines')
                .select(`
                    component_product_id,
                    quantity_required,
                    products:component_product_id (product_code, on_hand)
                `)
                .eq('bom_header_id', orderData.bom_header_id);

            if (!bomError && bomComponents) {
                const componentRequirements = bomComponents.map(comp => ({
                    manufacturing_order_id: mo.id,
                    component_product_id: comp.component_product_id,
                    required_quantity: comp.quantity_required * orderData.quantity_to_produce,
                    status: comp.products.on_hand >= (comp.quantity_required * orderData.quantity_to_produce) ? 'available' : 'shortage'
                }));

                await this.getClient('write')
                    .from('mo_component_requirements')
                    .insert(componentRequirements);
            }

            // Create default work order
            await this.getClient('write')
                .from('work_orders')
                .insert({
                    wo_number: `WO/${orderData.mo_number}/001`,
                    manufacturing_order_id: mo.id,
                    operation_name: 'Production Operation',
                    work_center_id: 1,
                    quantity_to_process: orderData.quantity_to_produce,
                    planned_duration_minutes: 120
                });

            // Invalidate related caches
            await Promise.all([
                this.invalidateCache('dashboard:*'),
                this.invalidateCache('mo:*'),
                this.invalidateCache('wo:*')
            ]);

            const responseTime = Date.now() - startTime;
            this.updatePerformanceMetrics(responseTime);

            return { success: true, mo_id: mo.id, mo_number: mo.mo_number };

        } catch (error) {
            this.metrics.supabaseRequests.errors++;
            throw error;
        }
    }

    async updateManufacturingOrder(moId, updates, userId) {
        try {
            // Get current MO for optimistic locking
            const { data: currentMO, error: fetchError } = await this.getClient('read')
                .from('manufacturing_orders')
                .select('*')
                .eq('id', moId)
                .single();

            if (fetchError) throw fetchError;

            // Business validation
            if (currentMO.status === 'done' && updates.status !== 'done') {
                throw new Error('Cannot modify completed manufacturing order');
            }

            // Update with optimistic locking
            const { data: updatedMO, error: updateError } = await this.getClient('write')
                .from('manufacturing_orders')
                .update({
                    ...updates,
                    updated_at: new Date().toISOString()
                })
                .eq('id', moId)
                .eq('updated_at', currentMO.updated_at)
                .select()
                .single();

            if (updateError || !updatedMO) {
                throw new Error('Manufacturing Order was modified by another user. Please refresh and try again.');
            }

            // Invalidate caches
            await Promise.all([
                this.cacheDel(`mo:${moId}`),
                this.invalidateCache('dashboard:*')
            ]);

            return updatedMO;

        } catch (error) {
            this.metrics.supabaseRequests.errors++;
            throw error;
        }
    }

    // =============================================
    // 5. PERFORMANCE MONITORING
    // =============================================

    updatePerformanceMetrics(responseTime) {
        this.metrics.performance.totalRequests++;
        this.metrics.performance.avgResponseTime = 
            (this.metrics.performance.avgResponseTime * (this.metrics.performance.totalRequests - 1) + responseTime) / 
            this.metrics.performance.totalRequests;
    }

    getMetrics() {
        return {
            ...this.metrics,
            cacheHitRate: this.metrics.redisOperations.hits > 0 ? 
                (this.metrics.redisOperations.hits / (this.metrics.redisOperations.hits + this.metrics.redisOperations.misses) * 100).toFixed(2) + '%' : 
                '0%',
            redisStatus: this.redis ? 'connected' : 'disconnected',
            sharding: {
                enabled: this.shardConfig.enabled,
                shardCount: this.shardConfig.shardCount,
                strategy: this.shardConfig.strategy,
                distribution: this.metrics.sharding.shardDistribution,
                crossShardQueries: this.metrics.sharding.crossShardQueries
            },
            replication: {
                regions: Object.keys(this.supabaseConfig.regions).length,
                failovers: this.metrics.replication.failovers,
                regionLatency: this.metrics.replication.regionLatency
            }
        };
    }

    // Close all connections
    async close() {
        try {
            // Close Redis connection
            if (this.redis) {
                await this.redis.quit();
            }
            
            // Close all region clients
            if (this.regionClients) {
                for (const region in this.regionClients) {
                    // Supabase clients don't need explicit closing
                    this.regionClients[region] = null;
                }
            }
            
            // Close shard clients
            if (this.shards) {
                for (const shard in this.shards) {
                    this.shards[shard] = null;
                }
            }
            
            console.log('✅ Database connections closed cleanly');
        } catch (error) {
            console.error('❌ Error closing connections:', error.message);
        }
    }

    // =============================================
    // 6. SESSION MANAGEMENT WITH REDIS
    // =============================================

    async createUserSession(userId, sessionData) {
        const sessionId = `session:${userId}:${Date.now()}`;
        const sessionInfo = {
            userId,
            ...sessionData,
            createdAt: new Date().toISOString(),
            lastActivity: new Date().toISOString()
        };

        await this.cacheSet(sessionId, sessionInfo, this.cacheTTL.userSession);
        return sessionId;
    }

    async getUserSession(sessionId) {
        return await this.cacheGet(sessionId);
    }

    async updateSessionActivity(sessionId) {
        const session = await this.cacheGet(sessionId);
        if (session) {
            session.lastActivity = new Date().toISOString();
            await this.cacheSet(sessionId, session, this.cacheTTL.userSession);
        }
    }

    async deleteUserSession(sessionId) {
        await this.cacheDel(sessionId);
    }

    // =============================================
    // 7. CLEANUP AND SHUTDOWN
    // =============================================

    async shutdown() {
        console.log('🛑 Shutting down Advanced Manufacturing DB...');
        
        if (this.redis) {
            try {
                await this.redis.quit();
                console.log('✅ Redis connection closed');
            } catch (error) {
                console.log('⚠️ Redis cleanup had issues:', error.message);
            }
        }
        
        if (this.memoryCache) {
            this.memoryCache.clear();
            this.cacheTimeouts.forEach(timeout => clearTimeout(timeout));
            this.cacheTimeouts.clear();
            console.log('✅ Memory cache cleared');
        }
        
        console.log('✅ Advanced Manufacturing DB shutdown complete');
    }
}

module.exports = AdvancedManufacturingDB;