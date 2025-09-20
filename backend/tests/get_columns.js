// Get detailed column information
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

async function getColumnInfo() {
    const supabase = createClient(
        process.env.SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    const { data: columns, error } = await supabase
        .from('information_schema.columns')
        .select('column_name, data_type, is_nullable, column_default')
        .eq('table_name', 'manufacturing_orders')
        .eq('table_schema', 'public')
        .order('ordinal_position');
        
    if (!error && columns) {
        console.log('📋 MANUFACTURING_ORDERS COLUMNS:');
        console.log('=================================');
        columns.forEach(col => {
            console.log(`   ${col.column_name}: ${col.data_type}${col.is_nullable === 'NO' ? ' NOT NULL' : ''}`);
        });
    } else {
        console.log('Error:', error);
    }
}

getColumnInfo();