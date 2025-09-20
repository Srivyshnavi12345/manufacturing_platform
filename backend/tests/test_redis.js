// REDIS TEST - Upstash Redis Connection and Operations
// Verifies all Redis caching operations are working correctly

const AdvancedManufacturingDB = require('./advanced_manufacturing_db');

async function testRedisOperations() {
    console.log('🚀 TESTING UPSTASH REDIS OPERATIONS');
    console.log('=================================\n');

    let db;
    const testResults = {
        connection: false,
        basicOperations: false,
        ttlOperations: false,
        sessionCaching: false,
        dashboardCaching: false,
        bulkOperations: false
    };

    try {
        // Initialize database
        console.log('1️⃣ Initializing Redis connection...');
        db = new AdvancedManufacturingDB();
        
        // Wait for Redis to be ready
        if (db.redisReady) {
            await db.redisReady;
        }

        if (db.redis && db.redis.status === 'ready') {
            testResults.connection = true;
            console.log('✅ Redis connected to Upstash successfully');
            console.log(`   Status: ${db.redis.status}`);
        } else {
            console.log('❌ Redis not connected');
            return;
        }

        // Test 1: Basic Set/Get Operations
        console.log('\n2️⃣ Testing basic operations...');
        try {
            await db.setCache('test:basic', { message: 'Basic test', number: 42 });
            const result = await db.getCache('test:basic');
            
            if (result && result.message === 'Basic test' && result.number === 42) {
                testResults.basicOperations = true;
                console.log('✅ Basic set/get operations working');
                console.log('   Retrieved data:', result);
            } else {
                console.log('❌ Basic operations failed');
            }
        } catch (error) {
            console.log('❌ Basic operations error:', error.message);
        }

        // Test 2: TTL Operations
        console.log('\n3️⃣ Testing TTL operations...');
        try {
            await db.setCache('test:ttl', { message: 'TTL test' }, 2); // 2 second TTL
            console.log('   Set value with 2s TTL');
            
            let value = await db.getCache('test:ttl');
            if (value) {
                console.log('   ✅ Value exists immediately after set');
                
                // Wait 3 seconds
                console.log('   Waiting 3 seconds for TTL expiration...');
                await new Promise(resolve => setTimeout(resolve, 3000));
                
                value = await db.getCache('test:ttl');
                if (!value) {
                    testResults.ttlOperations = true;
                    console.log('   ✅ Value expired as expected');
                } else {
                    console.log('   ❌ Value should have expired');
                }
            } else {
                console.log('   ❌ Value not set properly');
            }
        } catch (error) {
            console.log('❌ TTL operations error:', error.message);
        }

        // Test 3: Session Caching
        console.log('\n4️⃣ Testing session caching...');
        try {
            const sessionId = await db.createSession({
                user_id: 'redis_test_user',
                username: 'Redis Tester',
                role: 'admin',
                permissions: ['read', 'write', 'delete']
            });

            if (sessionId) {
                const session = await db.getSession(sessionId);
                if (session && session.user_id === 'redis_test_user') {
                    testResults.sessionCaching = true;
                    console.log('✅ Session caching working');
                    console.log('   Session ID:', sessionId);
                    console.log('   Session data:', session);
                } else {
                    console.log('❌ Session retrieval failed');
                }
            } else {
                console.log('❌ Session creation failed');
            }
        } catch (error) {
            console.log('❌ Session caching error:', error.message);
        }

        // Test 4: Dashboard Caching Simulation
        console.log('\n5️⃣ Testing dashboard caching...');
        try {
            const dashboardData = {
                total_orders: 150,
                completed_orders: 120,
                pending_orders: 30,
                active_machines: 8,
                generated_at: new Date().toISOString(),
                source: 'database'
            };

            await db.setCache('dashboard:main', dashboardData, 300); // 5 minutes TTL
            const cached = await db.getCache('dashboard:main');
            
            if (cached && cached.total_orders === 150) {
                testResults.dashboardCaching = true;
                console.log('✅ Dashboard caching working');
                console.log('   Cached dashboard:', cached);
            } else {
                console.log('❌ Dashboard caching failed');
            }
        } catch (error) {
            console.log('❌ Dashboard caching error:', error.message);
        }

        // Test 5: Bulk Operations
        console.log('\n6️⃣ Testing bulk operations...');
        try {
            const bulkData = [];
            for (let i = 1; i <= 5; i++) {
                const key = `bulk:item:${i}`;
                const data = { id: i, name: `Item ${i}`, value: i * 10 };
                await db.setCache(key, data, 300);
                bulkData.push({ key, data });
            }

            let allFound = true;
            for (const item of bulkData) {
                const cached = await db.getCache(item.key);
                if (!cached || cached.id !== item.data.id) {
                    allFound = false;
                    break;
                }
            }

            if (allFound) {
                testResults.bulkOperations = true;
                console.log('✅ Bulk operations working');
                console.log('   All 5 items cached and retrieved successfully');
            } else {
                console.log('❌ Bulk operations failed');
            }
        } catch (error) {
            console.log('❌ Bulk operations error:', error.message);
        }

        // Performance Test
        console.log('\n7️⃣ Performance test...');
        try {
            const startTime = Date.now();
            const iterations = 10;

            for (let i = 0; i < iterations; i++) {
                await db.setCache(`perf:test:${i}`, { iteration: i, timestamp: Date.now() });
                await db.getCache(`perf:test:${i}`);
            }

            const endTime = Date.now();
            const avgTime = (endTime - startTime) / (iterations * 2); // 2 operations per iteration

            console.log(`✅ Performance test completed`);
            console.log(`   ${iterations * 2} operations in ${endTime - startTime}ms`);
            console.log(`   Average: ${avgTime.toFixed(2)}ms per operation`);
        } catch (error) {
            console.log('❌ Performance test error:', error.message);
        }

        // Test Results Summary
        console.log('\n🎯 TEST RESULTS SUMMARY');
        console.log('=======================');
        
        const passedTests = Object.values(testResults).filter(result => result).length;
        const totalTests = Object.keys(testResults).length;
        
        console.log(`✅ Passed: ${passedTests}/${totalTests} tests`);
        console.log(`📊 Success Rate: ${((passedTests / totalTests) * 100).toFixed(1)}%`);
        
        Object.entries(testResults).forEach(([test, passed]) => {
            console.log(`   ${passed ? '✅' : '❌'} ${test}`);
        });

        if (passedTests === totalTests) {
            console.log('\n🎉 ALL REDIS TESTS PASSED!');
            console.log('🚀 Upstash Redis is fully operational!');
        } else {
            console.log('\n⚠️ Some tests failed. Check configuration.');
        }

        // Cleanup
        if (db.redis && db.redis.status === 'ready') {
            await db.redis.quit();
            console.log('\n✅ Redis connection closed cleanly');
        }

    } catch (error) {
        console.log('💥 TEST SUITE FAILED:', error.message);
        console.error(error);
    }
}

// Run the Redis test suite
testRedisOperations().catch(console.error);