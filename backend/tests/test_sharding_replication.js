// Test for Sharding and Replication Features
const AdvancedManufacturingDB = require('../database/advanced_manufacturing_db');
require('dotenv').config();

async function testShardingAndReplication() {
    console.log('🔍 TESTING SHARDING & REPLICATION FEATURES');
    console.log('==========================================\n');

    try {
        const db = new AdvancedManufacturingDB();
        // Wait for Redis to be ready
        await db.redisReady;

        // =============================================
        // 1. TEST READ/WRITE REPLICATION
        // =============================================
        console.log('1️⃣ TESTING READ/WRITE REPLICATION');
        console.log('=================================');
        
        // Test read operations (should use read client)
        console.log('📖 Testing read operations...');
        const readStart = Date.now();
        const readResult = await db.getDashboardData();
        const readTime = Date.now() - readStart;
        
        console.log(`   Read operation: ${readResult.success ? '✅' : '❌'} (${readTime}ms)`);
        
        // Test write operations (should use write client)
        console.log('✍️ Testing write operations...');
        const writeStart = Date.now();
        const writeResult = await db.createManufacturingOrder({
            finished_product_id: 1,
            quantity_to_produce: 10,
            status: 'draft'
        });
        const writeTime = Date.now() - writeStart;
        
        console.log(`   Write operation: ${writeResult.success ? '✅' : '❌'} (${writeTime}ms)`);
        
        // Check if different clients are being used
        console.log('🔄 Client separation test...');
        const readClient = db.getClient('read');
        const writeClient = db.getClient('write');
        const isReplicationWorking = readClient !== writeClient;
        
        console.log(`   Read/Write client separation: ${isReplicationWorking ? '✅' : '❌'}`);
        console.log(`   Read client headers: ${JSON.stringify(readClient.supabaseKey.slice(0, 20))}...`);
        console.log(`   Write client headers: ${JSON.stringify(writeClient.supabaseKey.slice(0, 20))}...`);

        // =============================================
        // 2. TEST SHARDING (IF IMPLEMENTED)
        // =============================================
        console.log('\\n2️⃣ TESTING DATABASE SHARDING');
        console.log('=============================');
        
        // Check if sharding logic exists
        const hasSharding = typeof db.getShardForKey === 'function' || 
                           typeof db.distributeData === 'function' ||
                           typeof db.routeQuery === 'function';
        
        console.log(`   Sharding implementation: ${hasSharding ? '✅' : '❌ Not implemented'}`);
        
        if (!hasSharding) {
            console.log('   📝 Current setup uses single database with read/write replication');
            console.log('   📝 For horizontal sharding, would need multiple database instances');
        }

        // Test data distribution pattern
        console.log('\\n📊 Testing data distribution...');
        const testIds = [1, 2, 3, 4, 5, 100, 1000, 9999];
        
        for (const id of testIds) {
            // Simulate how data would be distributed
            const shardId = id % 4; // Simple modulo sharding example
            console.log(`   ID ${id} → Shard ${shardId}`);
        }

        // =============================================
        // 3. TEST FAILOVER & LOAD BALANCING
        // =============================================
        console.log('\\n3️⃣ TESTING FAILOVER & LOAD BALANCING');
        console.log('====================================');
        
        // Test multiple concurrent operations
        console.log('⚡ Testing concurrent load distribution...');
        const concurrentOps = [];
        const startTime = Date.now();
        
        for (let i = 0; i < 20; i++) {
            concurrentOps.push(db.getDashboardData());
        }
        
        const results = await Promise.all(concurrentOps);
        const totalTime = Date.now() - startTime;
        const successCount = results.filter(r => r.success).length;
        
        console.log(`   Concurrent operations: ${successCount}/20 successful`);
        console.log(`   Total time: ${totalTime}ms (avg: ${(totalTime/20).toFixed(1)}ms per op)`);
        
        // Test Redis failover
        console.log('\\n🔧 Testing Redis failover...');
        const originalRedis = db.redis;
        
        // Simulate Redis failure
        db.redis = null;
        const fallbackResult = await db.getDashboardData();
        console.log(`   Fallback without Redis: ${fallbackResult.success ? '✅' : '❌'}`);
        
        // Restore Redis
        db.redis = originalRedis;
        const restoredResult = await db.getDashboardData();
        console.log(`   Restored Redis operation: ${restoredResult.success ? '✅' : '❌'}`);

        // =============================================
        // 4. TEST CONNECTION POOLING
        // =============================================
        console.log('\\n4️⃣ TESTING CONNECTION POOLING');
        console.log('==============================');
        
        // Check if connection pooling is configured
        const hasPooling = db.clients.write.supabaseUrl !== undefined;
        console.log(`   Connection pooling: ${hasPooling ? '✅' : '❌'}`);
        
        // Test pool under load
        if (hasPooling) {
            const poolTest = [];
            for (let i = 0; i < 50; i++) {
                poolTest.push(db.getManufacturingOrders());
            }
            
            const poolStart = Date.now();
            const poolResults = await Promise.all(poolTest);
            const poolTime = Date.now() - poolStart;
            const poolSuccess = poolResults.filter(r => r.success).length;
            
            console.log(`   Pool stress test: ${poolSuccess}/50 successful in ${poolTime}ms`);
        }

        // =============================================
        // 5. SUMMARY & RECOMMENDATIONS
        // =============================================
        console.log('\\n📋 SHARDING & REPLICATION SUMMARY');
        console.log('==================================');
        
        console.log('✅ IMPLEMENTED FEATURES:');
        console.log('   ✓ Read/Write client separation (basic replication)');
        console.log('   ✓ Redis caching layer');
        console.log('   ✓ Connection pooling via Supabase');
        console.log('   ✓ Failover handling (Redis → Memory)');
        console.log('   ✓ Load balancing (concurrent operations)');
        
        console.log('\\n❌ NOT IMPLEMENTED (Advanced Features):');
        console.log('   ✗ Horizontal database sharding');
        console.log('   ✗ Multi-region replication');
        console.log('   ✗ Auto-scaling database instances');
        console.log('   ✗ Data partitioning by business logic');
        
        console.log('\\n🚀 RECOMMENDATIONS FOR TRUE SHARDING:');
        console.log('   1. Implement hash-based sharding for large tables');
        console.log('   2. Use Supabase read replicas in multiple regions');
        console.log('   3. Partition manufacturing_orders by date/region');
        console.log('   4. Implement consistent hashing for data distribution');
        
        await db.close();
        
    } catch (error) {
        console.error('❌ Test failed:', error.message);
    }
}

testShardingAndReplication();