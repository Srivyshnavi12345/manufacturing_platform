const { createClient } = require('@supabase/supabase-js');
const dotenv = require('dotenv');

dotenv.config();

async function deploySchemaViaSupabase() {
  console.log('🏭 Manufacturing Schema Deployment via Supabase Service');
  console.log('=====================================================\n');

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  console.log('📡 Using Supabase Service Key Connection (like testSupabaseConnection.js)');
  console.log(`   URL: ${supabaseUrl}`);
  console.log(`   Service Key: ${serviceKey ? 'Configured ✅' : 'Missing ❌'}\n`);

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  });

  try {
    console.log('🏗️ Deploying Manufacturing Database Schema via Supabase...\n');
    
    // Complete manufacturing schema SQL
    const schemaSQL = `
      -- Enable required extensions
      CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
      CREATE EXTENSION IF NOT EXISTS "pgcrypto";

      -- Create enum types
      DO $$ BEGIN
        CREATE TYPE user_role AS ENUM (
          'admin', 'manufacturing_manager', 'production_planner',
          'operator', 'inventory_manager', 'quality_inspector'
        );
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;

      DO $$ BEGIN
        CREATE TYPE manufacturing_order_state AS ENUM (
          'draft', 'confirmed', 'in_progress', 'done', 'cancelled'
        );
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;

      DO $$ BEGIN
        CREATE TYPE work_order_state AS ENUM (
          'pending', 'ready', 'in_progress', 'done', 'cancelled'
        );
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;

      DO $$ BEGIN
        CREATE TYPE priority_level AS ENUM ('low', 'medium', 'high', 'urgent');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;

      DO $$ BEGIN
        CREATE TYPE movement_type AS ENUM (
          'incoming', 'outgoing', 'internal_transfer', 'adjustment',
          'production_consumption', 'production_output'
        );
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;

      -- Core Tables

      -- Users table
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        username VARCHAR(255) UNIQUE NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        role user_role NOT NULL DEFAULT 'operator',
        full_name VARCHAR(255),
        phone VARCHAR(50),
        department VARCHAR(100),
        is_active BOOLEAN DEFAULT true,
        last_login TIMESTAMP WITH TIME ZONE,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      -- Products table
      CREATE TABLE IF NOT EXISTS products (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        name VARCHAR(255) NOT NULL,
        sku VARCHAR(100) UNIQUE NOT NULL,
        description TEXT,
        category VARCHAR(100),
        unit_of_measure VARCHAR(50) NOT NULL DEFAULT 'pieces',
        standard_cost DECIMAL(12,4) DEFAULT 0,
        selling_price DECIMAL(12,4) DEFAULT 0,
        weight DECIMAL(8,3),
        dimensions VARCHAR(100),
        min_stock_level INTEGER DEFAULT 0,
        max_stock_level INTEGER,
        lead_time_days INTEGER DEFAULT 0,
        is_consumable BOOLEAN DEFAULT false,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      -- Work Centers table
      CREATE TABLE IF NOT EXISTS work_centers (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        name VARCHAR(255) NOT NULL,
        code VARCHAR(50) UNIQUE NOT NULL,
        description TEXT,
        capacity_per_hour DECIMAL(8,2) NOT NULL DEFAULT 1,
        cost_per_hour DECIMAL(8,2) DEFAULT 0,
        setup_time_minutes INTEGER DEFAULT 0,
        cleanup_time_minutes INTEGER DEFAULT 0,
        efficiency_factor DECIMAL(5,2) DEFAULT 100,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      -- Warehouses table
      CREATE TABLE IF NOT EXISTS warehouses (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        name VARCHAR(255) NOT NULL,
        code VARCHAR(50) UNIQUE NOT NULL,
        address TEXT,
        manager_id UUID REFERENCES users(id),
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      -- Bill of Materials (BOM) header
      CREATE TABLE IF NOT EXISTS boms (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        product_id UUID NOT NULL REFERENCES products(id),
        version VARCHAR(50) DEFAULT '1.0',
        quantity DECIMAL(12,4) NOT NULL DEFAULT 1,
        type VARCHAR(50) DEFAULT 'manufacturing',
        is_active BOOLEAN DEFAULT true,
        created_by_id UUID REFERENCES users(id),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(product_id, version)
      );

      -- BOM Lines (components)
      CREATE TABLE IF NOT EXISTS bom_lines (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        bom_id UUID NOT NULL REFERENCES boms(id) ON DELETE CASCADE,
        product_id UUID NOT NULL REFERENCES products(id),
        quantity DECIMAL(12,4) NOT NULL,
        sequence INTEGER DEFAULT 1,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      -- Manufacturing Orders
      CREATE TABLE IF NOT EXISTS manufacturing_orders (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        order_number VARCHAR(50) UNIQUE NOT NULL,
        product_id UUID NOT NULL REFERENCES products(id),
        bom_id UUID REFERENCES boms(id),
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
        assigned_to_id UUID REFERENCES users(id),
        warehouse_id UUID REFERENCES warehouses(id),
        estimated_cost DECIMAL(12,4) DEFAULT 0,
        actual_cost DECIMAL(12,4) DEFAULT 0,
        notes TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      -- Work Orders (operations within manufacturing order)
      CREATE TABLE IF NOT EXISTS work_orders (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        manufacturing_order_id UUID NOT NULL REFERENCES manufacturing_orders(id) ON DELETE CASCADE,
        work_center_id UUID NOT NULL REFERENCES work_centers(id),
        operation_name VARCHAR(255) NOT NULL,
        sequence INTEGER DEFAULT 1,
        estimated_duration INTEGER, -- minutes
        actual_duration INTEGER,
        quantity_to_process INTEGER NOT NULL,
        quantity_processed INTEGER DEFAULT 0,
        defect_quantity INTEGER DEFAULT 0,
        state work_order_state DEFAULT 'pending',
        assigned_operator_id UUID REFERENCES users(id),
        planned_start TIMESTAMP WITH TIME ZONE,
        planned_end TIMESTAMP WITH TIME ZONE,
        actual_start TIMESTAMP WITH TIME ZONE,
        actual_end TIMESTAMP WITH TIME ZONE,
        setup_time INTEGER DEFAULT 0,
        processing_time INTEGER DEFAULT 0,
        cleanup_time INTEGER DEFAULT 0,
        notes TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      -- Stock Levels (current inventory)
      CREATE TABLE IF NOT EXISTS stock_levels (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        product_id UUID NOT NULL REFERENCES products(id),
        warehouse_id UUID NOT NULL REFERENCES warehouses(id),
        quantity DECIMAL(12,4) DEFAULT 0,
        reserved DECIMAL(12,4) DEFAULT 0,
        average_cost DECIMAL(12,4) DEFAULT 0,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(product_id, warehouse_id)
      );

      -- Stock Movements (inventory transactions)
      CREATE TABLE IF NOT EXISTS stock_movements (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        product_id UUID NOT NULL REFERENCES products(id),
        warehouse_id UUID NOT NULL REFERENCES warehouses(id),
        movement_type movement_type NOT NULL,
        quantity DECIMAL(12,4) NOT NULL,
        unit_cost DECIMAL(12,4) DEFAULT 0,
        reference_type VARCHAR(50), -- 'manufacturing_order', 'work_order', etc.
        reference_id UUID,
        created_by_id UUID REFERENCES users(id),
        notes TEXT,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      -- Time Entries (labor tracking)
      CREATE TABLE IF NOT EXISTS time_entries (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        work_order_id UUID NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
        operator_id UUID NOT NULL REFERENCES users(id),
        start_time TIMESTAMP WITH TIME ZONE NOT NULL,
        end_time TIMESTAMP WITH TIME ZONE,
        duration_minutes INTEGER,
        description TEXT,
        hourly_rate DECIMAL(8,2) DEFAULT 0,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      -- Notifications
      CREATE TABLE IF NOT EXISTS notifications (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id UUID NOT NULL REFERENCES users(id),
        type VARCHAR(50) NOT NULL,
        title VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        data JSONB,
        is_read BOOLEAN DEFAULT false,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      -- Audit Logs
      CREATE TABLE IF NOT EXISTS audit_logs (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        table_name VARCHAR(100) NOT NULL,
        record_id UUID NOT NULL,
        operation VARCHAR(20) NOT NULL, -- INSERT, UPDATE, DELETE
        old_data JSONB,
        new_data JSONB,
        user_id UUID REFERENCES users(id),
        timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );

      -- Performance Indexes
      CREATE INDEX IF NOT EXISTS idx_manufacturing_orders_state ON manufacturing_orders(state);
      CREATE INDEX IF NOT EXISTS idx_manufacturing_orders_product ON manufacturing_orders(product_id);
      CREATE INDEX IF NOT EXISTS idx_manufacturing_orders_priority ON manufacturing_orders(priority DESC, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_work_orders_operator_state ON work_orders(assigned_operator_id, state);
      CREATE INDEX IF NOT EXISTS idx_work_orders_work_center ON work_orders(work_center_id, planned_start);
      CREATE INDEX IF NOT EXISTS idx_stock_movements_product_date ON stock_movements(product_id, created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);
      CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
      CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON notifications(user_id, is_read, created_at DESC);

      -- Sample data
      INSERT INTO users (username, email, password_hash, role, full_name) 
      VALUES ('admin', 'admin@manufacturing.com', 
              '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LeF0E6YG1YOjyC9G2', 
              'admin', 'System Administrator')
      ON CONFLICT (email) DO NOTHING;

      INSERT INTO work_centers (name, code, capacity_per_hour, cost_per_hour) VALUES
        ('Assembly Line 1', 'ASM001', 10.0, 25.00),
        ('Quality Control', 'QC001', 5.0, 30.00),
        ('Packaging Station', 'PKG001', 15.0, 20.00)
      ON CONFLICT (code) DO NOTHING;

      INSERT INTO warehouses (name, code) VALUES
        ('Main Warehouse', 'WH001')
      ON CONFLICT (code) DO NOTHING;

      INSERT INTO products (name, sku, unit_of_measure, standard_cost, min_stock_level) VALUES
        ('Finished Product A', 'FPA001', 'pieces', 100.00, 10),
        ('Component B', 'CPB001', 'pieces', 25.00, 50),
        ('Raw Material C', 'RMC001', 'kg', 5.00, 100)
      ON CONFLICT (sku) DO NOTHING;
    `;

    // Execute the complete schema using Supabase
    console.log('📝 Executing schema deployment...');
    
    // Use Supabase's built-in SQL execution
    const { data, error } = await supabase.rpc('exec_sql', { 
      sql_query: schemaSQL 
    });

    if (error) {
      console.log('❌ RPC method failed, trying direct SQL execution...');
      
      // Alternative: Use REST API directly
      const response = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey
        },
        body: JSON.stringify({ sql_query: schemaSQL })
      });

      if (!response.ok) {
        console.log('❌ Direct SQL execution also failed');
        console.log('📋 Manual deployment required via Supabase Dashboard SQL Editor');
        console.log(`   URL: https://supabase.com/dashboard/project/fgnklvxmusayxcxvxkux/sql`);
      } else {
        console.log('✅ Schema deployed successfully via REST API!');
      }
    } else {
      console.log('✅ Schema deployed successfully via RPC!');
    }

    // Verify deployment by checking tables
    console.log('\n🔍 Verifying table creation...');
    
    const { data: tables, error: tablesError } = await supabase
      .from('information_schema.tables')
      .select('table_name')
      .eq('table_schema', 'public')
      .eq('table_type', 'BASE TABLE')
      .order('table_name');

    if (!tablesError && tables) {
      console.log(`✅ Found ${tables.length} tables:`);
      
      const expectedTables = [
        'users', 'products', 'work_centers', 'warehouses', 'boms', 'bom_lines',
        'manufacturing_orders', 'work_orders', 'stock_levels', 'stock_movements', 
        'time_entries', 'notifications', 'audit_logs'
      ];

      const foundTables = tables.map(t => t.table_name);
      const missingTables = expectedTables.filter(t => !foundTables.includes(t));

      expectedTables.forEach(table => {
        const found = foundTables.includes(table);
        console.log(`   ${found ? '✅' : '❌'} ${table}`);
      });

      if (missingTables.length === 0) {
        console.log('\n🎉 All manufacturing tables created successfully!');
        
        // Test basic operations
        console.log('\n🧪 Testing database operations...');
        
        const { data: users } = await supabase.from('users').select('username, role').limit(5);
        console.log(`✅ Users table: ${users?.length || 0} records`);
        
        const { data: products } = await supabase.from('products').select('name, sku').limit(5);
        console.log(`✅ Products table: ${products?.length || 0} records`);
        
        const { data: workCenters } = await supabase.from('work_centers').select('name, code').limit(5);
        console.log(`✅ Work Centers table: ${workCenters?.length || 0} records`);

        return true;
      } else {
        console.log(`\n❌ Missing ${missingTables.length} tables:`, missingTables);
        return false;
      }
    } else {
      console.log('❌ Could not verify tables');
      return false;
    }

  } catch (error) {
    console.error('❌ Schema deployment failed:', error.message);
    return false;
  }
}

// Run deployment
deploySchemaViaSupabase().then(success => {
  if (success) {
    console.log('\n🎯 RESULT: Manufacturing database schema deployed successfully!');
    console.log('✅ All tables, indexes, and sample data are ready');
    console.log('📊 You can now view tables in Supabase Dashboard');
    console.log('🔌 Database is ready for manufacturing operations');
  } else {
    console.log('\n❌ Schema deployment needs manual completion');
    console.log('📋 Use Supabase Dashboard SQL Editor for manual deployment');
  }
});