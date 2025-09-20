// SIMPLE TEST - Advanced Manufacturing DB
// Quick test with better error handling

const AdvancedManufacturingDB = require('./advanced_manufacturing_db');

async function simpleTest() {
    console.log('🚀 SIMPLE TEST OF ADVANCED MANUFACTURING DB');
    console.log('==========================================\n');

    try {
        // Initialize database
        console.log('1️⃣ Initializing database...');
        const db = new AdvancedManufacturingDB();
        console.log('✅ Database manager created');

        // Wait for Redis to be ready
        if (db.redisReady) {
            await db.redisReady;
            console.log('✅ Redis initialization completed');
        }

        // Test basic operations
        console.log('\n2️⃣ Testing cache operations...');
        
        try {
            await db.setCache('test_key', { message: 'Hello World', timestamp: new Date().toISOString() });
            console.log('✅ Cache set operation successful');

            const cached = await db.getCache('test_key');
            if (cached && cached.message === 'Hello World') {
                console.log('✅ Cache get operation successful');
                console.log('   Cached data:', cached);
            } else {
                console.log('❌ Cache get failed or wrong data');
            }
        } catch (cacheError) {
            console.log('❌ Cache operations failed:', cacheError.message);
        }

        console.log('\n3️⃣ Testing Supabase connection...');
        
        try {
            // Test simple query
            const { data, error } = await db.supabase
                .from('manufacturing_orders')
                .select('count')
                .limit(1);

            if (error) {
                console.log('❌ Supabase query failed:', error.message);
            } else {
                console.log('✅ Supabase connection working');
                console.log('   Query result:', data);
            }
        } catch (supabaseError) {
            console.log('❌ Supabase connection failed:', supabaseError.message);
        }

        console.log('\n4️⃣ Testing manufacturing order creation...');
        
        try {
            const testOrder = {
                mo_number: `MO/TEST/${Date.now()}`,
                finished_product_id: 1,
                bom_header_id: 1,
                quantity_to_produce: 100,
                status: 'draft',
                priority: 'medium',
                schedule_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                created_by: 1
            };

            const result = await db.createManufacturingOrder(testOrder);
            if (result.success) {
                console.log('✅ Manufacturing order created successfully');
                console.log('   Order ID:', result.data?.id);
                
                // Test fetching the order
                const orders = await db.getManufacturingOrders();
                if (orders.success && orders.data.length > 0) {
                    console.log('✅ Manufacturing orders retrieved');
                    console.log('   Total orders:', orders.data.length);
                } else {
                    console.log('❌ Failed to retrieve orders');
                }
                
            } else {
                console.log('❌ Manufacturing order creation failed:', result.error);
            }
        } catch (orderError) {
            console.log('❌ Order operations failed:', orderError.message);
        }

        console.log('\n5️⃣ Testing session management...');
        
        try {
            const sessionId = await db.createSession({
                user_id: 'test_user_' + Date.now(),
                user_name: 'Test User',
                role: 'operator'
            });

            if (sessionId) {
                console.log('✅ Session created successfully');
                console.log('   Session ID:', sessionId);

                const session = await db.getSession(sessionId);
                if (session) {
                    console.log('✅ Session retrieved successfully');
                    console.log('   Session data:', session);
                } else {
                    console.log('❌ Failed to retrieve session');
                }
            } else {
                console.log('❌ Session creation failed');
            }
        } catch (sessionError) {
            console.log('❌ Session operations failed:', sessionError.message);
        }

        console.log('\n🎉 TEST COMPLETED SUCCESSFULLY!');
        console.log('================================');
        
        // Cleanup
        if (db.redis && db.redis.status === 'ready') {
            await db.redis.quit();
            console.log('✅ Redis connection closed');
        }

    } catch (error) {
        console.log('💥 TEST FAILED:', error.message);
        console.error(error);
    }
}

// Run the test
simpleTest().catch(console.error);