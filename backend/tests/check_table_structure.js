// Test to check actual Supabase table structure
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

async function checkTableStructure() {
    try {
        // Create Supabase client
        const supabase = createClient(
            process.env.SUPABASE_URL,
            process.env.SUPABASE_SERVICE_ROLE_KEY
        );

        console.log('🔍 CHECKING SUPABASE TABLE STRUCTURE');
        console.log('=====================================\n');

        // Check if manufacturing_orders table exists and its structure
        const { data: tableInfo, error: tableError } = await supabase
            .rpc('get_table_info', { table_name: 'manufacturing_orders' })
            .single();

        if (tableError) {
            console.log('⚠️ Cannot get table info via RPC, trying direct query...');
            
            // Try a simple select to see what fields exist
            const { data: sampleData, error: selectError } = await supabase
                .from('manufacturing_orders')
                .select('*')
                .limit(1);
                
            if (selectError) {
                console.log('❌ Manufacturing orders table error:', selectError.message);
                
                // Let's try to see what tables exist
                const { data: tables, error: tablesError } = await supabase
                    .from('information_schema.tables')
                    .select('table_name')
                    .eq('table_schema', 'public')
                    .like('table_name', '%manufactur%');
                    
                if (!tablesError && tables) {
                    console.log('📋 Available manufacturing-related tables:');
                    tables.forEach(table => console.log(`   - ${table.table_name}`));
                }
            } else {
                console.log('✅ Manufacturing orders table exists');
                if (sampleData && sampleData.length > 0) {
                    console.log('📊 Sample record structure:');
                    console.log(JSON.stringify(sampleData[0], null, 2));
                } else {
                    console.log('📊 Table is empty, checking column structure...');
                    
                    // Insert a test record to see what fields are expected
                    const testInsert = await supabase
                        .from('manufacturing_orders')
                        .insert({
                            mo_number: 'TEST001',
                            finished_product_id: 1,
                            quantity_to_produce: 1
                        })
                        .select()
                        .single();
                        
                    if (testInsert.error) {
                        console.log('❌ Insert test failed:', testInsert.error.message);
                        console.log('   This shows us the expected field structure');
                    } else {
                        console.log('✅ Insert test succeeded:', testInsert.data);
                        
                        // Clean up test record
                        await supabase
                            .from('manufacturing_orders')
                            .delete()
                            .eq('mo_number', 'TEST001');
                    }
                }
            }
        }

        // Check what schema is being used by looking at information_schema
        const { data: columns, error: columnsError } = await supabase
            .from('information_schema.columns')
            .select('column_name, data_type, is_nullable, column_default')
            .eq('table_name', 'manufacturing_orders')
            .eq('table_schema', 'public')
            .order('ordinal_position');
            
        if (!columnsError && columns && columns.length > 0) {
            console.log('\n📋 MANUFACTURING_ORDERS TABLE STRUCTURE:');
            console.log('==========================================');
            columns.forEach(col => {
                console.log(`   ${col.column_name}: ${col.data_type}${col.is_nullable === 'NO' ? ' NOT NULL' : ''}`);
            });
        }

    } catch (error) {
        console.error('❌ Error checking table structure:', error.message);
    }
}

checkTableStructure();