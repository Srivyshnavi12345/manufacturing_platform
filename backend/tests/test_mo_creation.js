// Check table structure using a simple query
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

async function checkSchema() {
    const supabase = createClient(
        process.env.SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    console.log('🔍 TESTING MANUFACTURING ORDER CREATION');
    console.log('=======================================\n');

    try {
        // Test 1: Try to create with the exact same data as our test
        const testData1 = {
            mo_number: `MO/TEST/${Date.now()}`,
            finished_product_id: 1,
            bom_header_id: 1,
            quantity_to_produce: 50,
            status: 'draft',
            priority: 'medium',
            schedule_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
            created_by: 1
        };
        
        console.log('📝 Test Data:', JSON.stringify(testData1, null, 2));
        
        const { data: result1, error: error1 } = await supabase
            .from('manufacturing_orders')
            .insert(testData1)
            .select()
            .single();
            
        if (error1) {
            console.log('❌ Test 1 Failed:', error1.message);
            console.log('   Error Code:', error1.code);
            console.log('   Error Details:', error1.details);
        } else {
            console.log('✅ Test 1 Passed:', result1.mo_number);
            
            // Clean up
            await supabase
                .from('manufacturing_orders')
                .delete()
                .eq('id', result1.id);
        }
        
        // Test 2: Try with minimal data
        console.log('\n📝 Testing with minimal data...');
        const testData2 = {
            mo_number: `MO/MINIMAL/${Date.now()}`,
            finished_product_id: 1,
            quantity_to_produce: 1,
            schedule_date: new Date().toISOString().split('T')[0],
            created_by: 1
        };
        
        const { data: result2, error: error2 } = await supabase
            .from('manufacturing_orders')
            .insert(testData2)
            .select()
            .single();
            
        if (error2) {
            console.log('❌ Test 2 Failed:', error2.message);
        } else {
            console.log('✅ Test 2 Passed:', result2.mo_number);
            
            // Clean up
            await supabase
                .from('manufacturing_orders')
                .delete()
                .eq('id', result2.id);
        }
        
        // Test 3: Try without mo_number to see if it auto-generates
        console.log('\n📝 Testing without mo_number...');
        const testData3 = {
            finished_product_id: 1,
            quantity_to_produce: 1,
            schedule_date: new Date().toISOString().split('T')[0],
            created_by: 1
        };
        
        const { data: result3, error: error3 } = await supabase
            .from('manufacturing_orders')
            .insert(testData3)
            .select()
            .single();
            
        if (error3) {
            console.log('❌ Test 3 Failed (expected):', error3.message);
            console.log('   This confirms mo_number is required');
        } else {
            console.log('✅ Test 3 Passed (unexpected):', result3.mo_number);
            
            // Clean up
            await supabase
                .from('manufacturing_orders')
                .delete()
                .eq('id', result3.id);
        }

    } catch (error) {
        console.error('❌ Unexpected error:', error.message);
    }
}

checkSchema();