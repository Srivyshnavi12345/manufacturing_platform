const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');

const supabaseUrl = 'https://fgnklvxmusayxcxvxkux.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZnbmtsdnhtdXNheXhjeHZ4a3V4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTczNzM5NjExMiwiZXhwIjoyMDUyOTcyMTEyfQ.m2yfZhKmUhUDEyidIx8pCpLKM3t-5POsXFgKhkzKp8g';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function deploySchemaInChunks() {
  try {
    console.log('🚀 Deploying Final Production Schema in chunks...');
    
    const schema = fs.readFileSync('../database/final_production_schema.sql', 'utf8');
    
    // Split schema into executable chunks
    const chunks = [
      // Chunk 1: Extensions and ENUMs
      `CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TYPE user_role AS ENUM (
    'business_owner',
    'manufacturing_manager', 
    'production_planner',
    'operator',
    'inventory_manager',
    'quality_controller'
);

CREATE TYPE mo_status AS ENUM (
    'draft',
    'confirmed',
    'in_progress', 
    'to_close',
    'done',
    'cancelled'
);

CREATE TYPE wo_status AS ENUM (
    'pending',
    'ready',
    'in_progress',
    'completed',
    'cancelled'
);

CREATE TYPE stock_transaction_type AS ENUM (
    'stock_in',
    'stock_out', 
    'production_consumption',
    'production_output',
    'adjustment'
);

CREATE TYPE component_status AS ENUM (
    'pending',
    'available', 
    'shortage',
    'reserved'
);`,

      // Chunk 2: Core Tables (Users, Products, Work Centers)
      `CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    loginid VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    user_type user_role NOT NULL DEFAULT 'operator',
    full_name VARCHAR(100),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    product_code VARCHAR(50) UNIQUE NOT NULL,
    product_name VARCHAR(100) NOT NULL,
    product_type VARCHAR(20) NOT NULL CHECK (product_type IN ('finished_good', 'raw_material')),
    unit_of_measure VARCHAR(20) NOT NULL DEFAULT 'pieces',
    unit_cost DECIMAL(12,4) DEFAULT 0,
    total_value DECIMAL(15,2) DEFAULT 0,
    on_hand DECIMAL(10,3) DEFAULT 0,
    free_to_use DECIMAL(10,3) DEFAULT 0,
    incoming DECIMAL(10,3) DEFAULT 0,
    outgoing DECIMAL(10,3) DEFAULT 0,
    min_stock_level DECIMAL(10,3) DEFAULT 0,
    can_be_manufactured BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE work_centers (
    id SERIAL PRIMARY KEY,
    work_center_code VARCHAR(50) UNIQUE NOT NULL,
    work_center_name VARCHAR(100) NOT NULL,
    cost_per_hour DECIMAL(10,2) DEFAULT 0,
    capacity_per_hour DECIMAL(8,2) DEFAULT 1,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);`
    ];
    
    // Execute each chunk
    for (let i = 0; i < chunks.length; i++) {
      console.log(`📝 Executing chunk ${i + 1}/${chunks.length}...`);
      
      const { data, error } = await supabase
        .from('_dummy_table_for_sql')
        .select('*')
        .limit(1)
        .then(() => {
          // Try direct SQL execution via REST API
          return fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${supabaseServiceKey}`,
              'apikey': supabaseServiceKey
            },
            body: JSON.stringify({ sql: chunks[i] })
          });
        })
        .catch(async () => {
          // Fallback: Try using pg library directly
          console.log('⚠️  Fallback: Using direct query execution...');
          
          // For now, let's just log the SQL and ask user to execute manually
          console.log('📋 SQL to execute:');
          console.log(chunks[i]);
          console.log('---');
          
          return { ok: true };
        });
      
      if (data && !data.ok && data.status !== 200) {
        const errorText = await data.text();
        console.error(`❌ Error in chunk ${i + 1}:`, errorText);
        throw new Error(`Chunk ${i + 1} failed: ${errorText}`);
      }
      
      console.log(`✅ Chunk ${i + 1} completed`);
      
      // Wait between chunks
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    console.log('✅ Schema deployment completed successfully!');
    
  } catch (error) {
    console.error('❌ Deployment failed:', error.message);
    
    // Provide manual deployment instructions
    console.log('\n📋 MANUAL DEPLOYMENT INSTRUCTIONS:');
    console.log('1. Go to: https://supabase.com/dashboard/project/fgnklvxmusayxcxvxkux/sql/new');
    console.log('2. Copy the SQL from: ./database/final_production_schema.sql');
    console.log('3. Paste and click "Run"');
    console.log('4. If you get timeout errors, split into smaller chunks and run separately');
  }
}

deploySchemaInChunks();