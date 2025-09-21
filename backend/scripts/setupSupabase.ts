import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

async function setupSupabaseDatabase() {
  console.log('🏭 Manufacturing Management System - Supabase Setup\n');
  console.log('===============================================\n');

  const supabaseUrl = process.env.SUPABASE_URL!;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

  console.log('🔧 Initializing Supabase Client...');
  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  });

  try {
    // Test connection by checking project health
    console.log('🔌 Testing connection...');
    
    // Check if we can access the database metadata
    const { data: schemas, error: schemaError } = await supabase
      .rpc('get_schemas')
      .single();

    if (schemaError) {
      console.log('❌ Schema check failed, trying alternative method...');
      
      // Try to create a simple table to test permissions
      const { error: testError } = await supabase
        .from('_test_connection')
        .select('*')
        .limit(1);

      if (testError && !testError.message.includes('does not exist')) {
        throw testError;
      }
    }

    console.log('✅ Supabase connection successful!');
    
    // Create the manufacturing database schema using SQL
    console.log('\n🏗️ Creating manufacturing database schema...');
    
    const createTablesSQL = `
      -- Enable required extensions
      CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
      CREATE EXTENSION IF NOT EXISTS "pgcrypto";

      -- Create enum types
      DO $$ BEGIN
        CREATE TYPE user_role AS ENUM (
          'admin',
          'manufacturing_manager', 
          'production_planner',
          'operator',
          'inventory_manager',
          'quality_inspector'
        );
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;

      DO $$ BEGIN
        CREATE TYPE manufacturing_order_state AS ENUM (
          'draft',
          'confirmed', 
          'in_progress',
          'done',
          'cancelled'
        );
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;

      DO $$ BEGIN
        CREATE TYPE work_order_state AS ENUM (
          'pending',
          'ready',
          'in_progress', 
          'done',
          'cancelled'
        );
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;

      DO $$ BEGIN
        CREATE TYPE priority_level AS ENUM (
          'low',
          'medium',
          'high',
          'urgent'
        );
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;

      -- Users table
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        username VARCHAR(255) UNIQUE NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        role user_role NOT NULL DEFAULT 'operator',
        full_name VARCHAR(255),
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      -- Products table
      CREATE TABLE IF NOT EXISTS products (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        name VARCHAR(255) NOT NULL,
        sku VARCHAR(100) UNIQUE NOT NULL,
        description TEXT,
        unit_of_measure VARCHAR(50) NOT NULL DEFAULT 'pieces',
        standard_cost DECIMAL(12,4) DEFAULT 0,
        min_stock_level INTEGER DEFAULT 0,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      -- Work Centers table
      CREATE TABLE IF NOT EXISTS work_centers (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        name VARCHAR(255) NOT NULL,
        code VARCHAR(50) UNIQUE NOT NULL,
        capacity_per_hour DECIMAL(8,2) NOT NULL DEFAULT 1,
        cost_per_hour DECIMAL(8,2) DEFAULT 0,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      -- Manufacturing Orders table
      CREATE TABLE IF NOT EXISTS manufacturing_orders (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        order_number VARCHAR(50) UNIQUE NOT NULL,
        product_id UUID NOT NULL REFERENCES products(id),
        quantity_to_produce INTEGER NOT NULL,
        quantity_produced INTEGER DEFAULT 0,
        state manufacturing_order_state DEFAULT 'draft',
        priority priority_level DEFAULT 'medium',
        scheduled_start TIMESTAMP WITH TIME ZONE,
        scheduled_end TIMESTAMP WITH TIME ZONE,
        actual_start TIMESTAMP WITH TIME ZONE,
        actual_end TIMESTAMP WITH TIME ZONE,
        due_date TIMESTAMP WITH TIME ZONE,
        created_by_id UUID REFERENCES users(id),
        estimated_cost DECIMAL(12,4) DEFAULT 0,
        actual_cost DECIMAL(12,4) DEFAULT 0,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      -- Create indexes for better performance
      CREATE INDEX IF NOT EXISTS idx_manufacturing_orders_state ON manufacturing_orders(state);
      CREATE INDEX IF NOT EXISTS idx_manufacturing_orders_product ON manufacturing_orders(product_id);
      CREATE INDEX IF NOT EXISTS idx_manufacturing_orders_priority ON manufacturing_orders(priority, created_at);
      CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);
      CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
      CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
      CREATE INDEX IF NOT EXISTS idx_work_centers_code ON work_centers(code);
    `;

    // Execute the SQL using Supabase RPC or direct SQL execution
    const { error: sqlError } = await supabase.rpc('exec_sql', { 
      sql_query: createTablesSQL 
    });

    if (sqlError) {
      console.log('❌ RPC method failed, trying alternative approach...');
      
      // If RPC doesn't work, we'll use the REST API approach
      const response = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey
        },
        body: JSON.stringify({ sql_query: createTablesSQL })
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
    }

    console.log('✅ Database schema created successfully!');

    // Verify tables were created
    console.log('\n📊 Verifying table creation...');
    const { data: tables, error: tablesError } = await supabase
      .from('information_schema.tables')
      .select('table_name')
      .eq('table_schema', 'public')
      .order('table_name');

    if (!tablesError && tables) {
      console.log(`✅ Found ${tables.length} tables in database:`);
      tables.forEach((table, index) => {
        console.log(`   ${index + 1}. ${table.table_name}`);
      });
    }

    console.log('\n🎉 Supabase database setup completed successfully!');
    console.log('\n📋 Access Information:');
    console.log(`   Dashboard: ${supabaseUrl.replace('https://', 'https://supabase.com/dashboard/project/')}`);
    console.log('   Table Editor: Database → Tables');
    console.log('   SQL Editor: SQL Editor → New query');
    
    console.log('\n🔧 Database Features Configured:');
    console.log('   ✅ PostgreSQL Extensions (uuid-ossp, pgcrypto)');
    console.log('   ✅ Custom Enum Types');
    console.log('   ✅ Performance Indexes'); 
    console.log('   ✅ Foreign Key Constraints');
    console.log('   ✅ Default Values & Timestamps');

  } catch (error) {
    console.error('❌ Setup failed:', error);
    console.log('\n🔧 Alternative Setup Options:');
    console.log('   1. Use Supabase Dashboard → SQL Editor');
    console.log('   2. Manual table creation via UI');
    console.log('   3. Import schema.sql file');
  }
}

setupSupabaseDatabase();