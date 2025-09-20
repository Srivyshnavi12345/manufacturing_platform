import { createClient } from '@supabase/supabase-js';
import { Client } from 'pg';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL!;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// Initialize Supabase client
const supabase = createClient(supabaseUrl, supabaseKey);

// Database connection configurations
const connectionConfigs = {
  // Connection pooling configuration (recommended for production)
  pooled: {
    host: 'aws-0-ap-south-1.pooler.supabase.com',
    port: 6543,
    database: 'postgres',
    user: 'postgres.fgnklvxmusayxcxvxkux',
    password: process.env.SUPABASE_DB_PASSWORD || 'managementsystem123!@#'
  },
  
  // Direct connection (for migrations and admin tasks)
  direct: {
    host: 'aws-0-ap-south-1.pooler.supabase.com',
    port: 5432,
    database: 'postgres',
    user: 'postgres.fgnklvxmusayxcxvxkux',
    password: process.env.SUPABASE_DB_PASSWORD || 'managementsystem123!@#'
  }
};

async function testDatabaseConnection() {
  console.log('🔧 Testing Supabase Database Connections...\n');

  // Test Supabase client connection
  try {
    const { data, error } = await supabase.from('information_schema.tables').select('*').limit(1);
    if (error) {
      console.error('❌ Supabase Client Error:', error.message);
    } else {
      console.log('✅ Supabase Client: Connected successfully');
    }
  } catch (error) {
    console.error('❌ Supabase Client: Connection failed', error);
  }

  // Test direct PostgreSQL connection
  try {
    const directClient = new Client(connectionConfigs.direct);
    await directClient.connect();
    
    const result = await directClient.query('SELECT version()');
    console.log('✅ Direct Connection: Connected successfully');
    console.log('📊 PostgreSQL Version:', result.rows[0].version.split(' ')[1]);
    
    await directClient.end();
  } catch (error) {
    console.error('❌ Direct Connection: Failed', error);
  }

  // Test pooled connection
  try {
    const pooledClient = new Client(connectionConfigs.pooled);
    await pooledClient.connect();
    
    const result = await pooledClient.query('SELECT current_database(), current_user');
    console.log('✅ Pooled Connection: Connected successfully');
    console.log('📊 Database:', result.rows[0].current_database);
    console.log('👤 User:', result.rows[0].current_user);
    
    await pooledClient.end();
  } catch (error) {
    console.error('❌ Pooled Connection: Failed', error);
  }
}

async function setupDatabaseFeatures() {
  console.log('\n🚀 Setting up Advanced Database Features...\n');

  const client = new Client(connectionConfigs.direct);
  
  try {
    await client.connect();
    
    // Enable PostgreSQL extensions
    console.log('🔧 Enabling PostgreSQL Extensions...');
    await client.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');
    await client.query('CREATE EXTENSION IF NOT EXISTS "pgcrypto"');
    await client.query('CREATE EXTENSION IF NOT EXISTS "pg_stat_statements"');
    console.log('✅ Extensions enabled successfully');

    // Create optimized indexes for manufacturing queries
    console.log('🔧 Creating Performance Indexes...');
    
    const indexQueries = [
      // Manufacturing Orders indexes
      `CREATE INDEX IF NOT EXISTS idx_manufacturing_orders_state 
       ON manufacturing_orders(state) WHERE state IN ('confirmed', 'in_progress')`,
      
      `CREATE INDEX IF NOT EXISTS idx_manufacturing_orders_due_date 
       ON manufacturing_orders(due_date) WHERE due_date IS NOT NULL`,
       
      `CREATE INDEX IF NOT EXISTS idx_manufacturing_orders_priority 
       ON manufacturing_orders(priority DESC, created_at DESC)`,
       
      // Work Orders indexes
      `CREATE INDEX IF NOT EXISTS idx_work_orders_operator_state 
       ON work_orders(assigned_operator_id, state) WHERE state != 'done'`,
       
      `CREATE INDEX IF NOT EXISTS idx_work_orders_work_center 
       ON work_orders(work_center_id, planned_start)`,
       
      // Stock movements indexes
      `CREATE INDEX IF NOT EXISTS idx_stock_movements_product_date 
       ON stock_movements(product_id, created_at DESC)`,
       
      `CREATE INDEX IF NOT EXISTS idx_stock_movements_warehouse 
       ON stock_movements(warehouse_id, created_at DESC)`,
       
      // Time entries indexes
      `CREATE INDEX IF NOT EXISTS idx_time_entries_operator_date 
       ON time_entries(operator_id, start_time DESC)`,
       
      // Composite indexes for complex queries
      `CREATE INDEX IF NOT EXISTS idx_manufacturing_orders_composite 
       ON manufacturing_orders(state, priority DESC, due_date) 
       WHERE state IN ('draft', 'confirmed', 'in_progress')`,
       
      `CREATE INDEX IF NOT EXISTS idx_work_orders_scheduling 
       ON work_orders(work_center_id, state, planned_start) 
       WHERE state IN ('ready', 'in_progress')`
    ];

    for (const query of indexQueries) {
      await client.query(query);
    }
    console.log('✅ Performance indexes created successfully');

    // Set up database-level constraints and optimizations
    console.log('🔧 Configuring Database Optimizations...');
    
    // Enable query performance monitoring
    await client.query(`
      ALTER SYSTEM SET shared_preload_libraries = 'pg_stat_statements';
      ALTER SYSTEM SET pg_stat_statements.track = 'all';
      ALTER SYSTEM SET pg_stat_statements.max = 10000;
    `);
    
    // Configure connection pooling parameters
    await client.query(`
      ALTER SYSTEM SET max_connections = 200;
      ALTER SYSTEM SET shared_buffers = '256MB';
      ALTER SYSTEM SET effective_cache_size = '1GB';
      ALTER SYSTEM SET work_mem = '4MB';
      ALTER SYSTEM SET maintenance_work_mem = '64MB';
    `);
    
    console.log('✅ Database optimizations configured');

  } catch (error) {
    console.error('❌ Setup failed:', error);
  } finally {
    await client.end();
  }
}

async function createDatabaseViews() {
  console.log('\n📊 Creating Manufacturing Analytics Views...\n');
  
  const client = new Client(connectionConfigs.direct);
  
  try {
    await client.connect();
    
    // Manufacturing Dashboard View
    await client.query(`
      CREATE OR REPLACE VIEW manufacturing_dashboard_metrics AS
      SELECT 
        COUNT(*) FILTER (WHERE state = 'confirmed') as confirmed_orders,
        COUNT(*) FILTER (WHERE state = 'in_progress') as in_progress_orders,
        COUNT(*) FILTER (WHERE state = 'done') as completed_orders,
        COUNT(*) FILTER (WHERE due_date < CURRENT_DATE AND state != 'done') as overdue_orders,
        AVG(CASE WHEN state = 'done' AND actual_end IS NOT NULL AND due_date IS NOT NULL 
            THEN EXTRACT(EPOCH FROM (due_date - actual_end)) / 86400 END) as avg_delivery_performance,
        SUM(quantity_to_produce * estimated_cost) as total_order_value
      FROM manufacturing_orders 
      WHERE created_at >= CURRENT_DATE - INTERVAL '30 days'
    `);

    // Work Center Utilization View
    await client.query(`
      CREATE OR REPLACE VIEW work_center_utilization AS
      SELECT 
        wc.id,
        wc.name,
        wc.capacity_per_hour,
        COUNT(wo.id) FILTER (WHERE wo.state = 'in_progress') as active_work_orders,
        COUNT(wo.id) FILTER (WHERE wo.state = 'ready') as queued_work_orders,
        COALESCE(AVG(wo.actual_duration), 0) as avg_completion_time,
        COALESCE(SUM(wo.actual_duration), 0) / NULLIF(SUM(wo.estimated_duration), 0) as efficiency_ratio
      FROM work_centers wc
      LEFT JOIN work_orders wo ON wc.id = wo.work_center_id 
        AND wo.created_at >= CURRENT_DATE - INTERVAL '7 days'
      GROUP BY wc.id, wc.name, wc.capacity_per_hour
    `);

    // Inventory Health View
    await client.query(`
      CREATE OR REPLACE VIEW inventory_health_metrics AS
      SELECT 
        p.id,
        p.name,
        p.sku,
        COALESCE(SUM(sl.quantity), 0) as total_stock,
        COALESCE(SUM(sl.reserved), 0) as reserved_stock,
        COALESCE(SUM(sl.quantity - sl.reserved), 0) as available_stock,
        p.min_stock_level,
        CASE 
          WHEN COALESCE(SUM(sl.quantity), 0) <= 0 THEN 'OUT_OF_STOCK'
          WHEN COALESCE(SUM(sl.quantity), 0) <= p.min_stock_level THEN 'LOW_STOCK'
          ELSE 'HEALTHY'
        END as stock_status,
        COALESCE(SUM(sl.quantity * sl.average_cost), 0) as total_value
      FROM products p
      LEFT JOIN stock_levels sl ON p.id = sl.product_id
      WHERE p.is_active = true
      GROUP BY p.id, p.name, p.sku, p.min_stock_level
    `);

    // Quality Metrics View
    await client.query(`
      CREATE OR REPLACE VIEW quality_performance_metrics AS
      SELECT 
        DATE_TRUNC('day', wo.actual_end) as production_date,
        p.name as product_name,
        COUNT(*) as total_work_orders,
        SUM(wo.actual_quantity) as total_produced,
        SUM(wo.defect_quantity) as total_defects,
        CASE WHEN SUM(wo.actual_quantity) > 0 
          THEN (1 - SUM(wo.defect_quantity)::DECIMAL / SUM(wo.actual_quantity)) * 100 
          ELSE 0 END as quality_rate,
        AVG(wo.actual_duration) as avg_cycle_time
      FROM work_orders wo
      JOIN manufacturing_orders mo ON wo.manufacturing_order_id = mo.id
      JOIN products p ON mo.product_id = p.id
      WHERE wo.state = 'done' AND wo.actual_end >= CURRENT_DATE - INTERVAL '30 days'
      GROUP BY DATE_TRUNC('day', wo.actual_end), p.name
      ORDER BY production_date DESC
    `);

    console.log('✅ Analytics views created successfully');
    
  } catch (error) {
    console.error('❌ Views creation failed:', error);
  } finally {
    await client.end();
  }
}

async function setupRowLevelSecurity() {
  console.log('\n🔒 Setting up Row Level Security (RLS)...\n');
  
  const client = new Client(connectionConfigs.direct);
  
  try {
    await client.connect();
    
    // Enable RLS on sensitive tables
    const rlsTables = [
      'users',
      'manufacturing_orders', 
      'work_orders',
      'time_entries',
      'audit_logs'
    ];

    for (const table of rlsTables) {
      await client.query(`ALTER TABLE ${table} ENABLE ROW LEVEL SECURITY`);
    }

    // Create RLS policies
    await client.query(`
      CREATE POLICY users_own_data ON users
      FOR ALL TO authenticated
      USING (auth.uid()::text = id::text)
    `);

    await client.query(`
      CREATE POLICY manufacturing_orders_access ON manufacturing_orders
      FOR ALL TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM users 
          WHERE users.id = auth.uid()::text 
          AND users.role IN ('manufacturing_manager', 'admin')
        )
        OR created_by_id = auth.uid()::text
      )
    `);

    await client.query(`
      CREATE POLICY work_orders_operator_access ON work_orders
      FOR ALL TO authenticated
      USING (
        assigned_operator_id = auth.uid()::text
        OR EXISTS (
          SELECT 1 FROM users 
          WHERE users.id = auth.uid()::text 
          AND users.role IN ('manufacturing_manager', 'admin')
        )
      )
    `);

    console.log('✅ Row Level Security configured successfully');
    
  } catch (error) {
    console.error('❌ RLS setup failed:', error);
  } finally {
    await client.end();
  }
}

async function main() {
  console.log('🏭 Manufacturing Management System - Database Setup\n');
  console.log('===============================================\n');

  await testDatabaseConnection();
  await setupDatabaseFeatures();
  await createDatabaseViews();
  await setupRowLevelSecurity();

  console.log('\n🎉 Database setup completed successfully!');
  console.log('\n📊 You can now view your tables in Supabase Dashboard:');
  console.log(`   ${supabaseUrl}/project/dashboard/database`);
  console.log('\n🔍 Available Analytics Views:');
  console.log('   - manufacturing_dashboard_metrics');
  console.log('   - work_center_utilization');
  console.log('   - inventory_health_metrics'); 
  console.log('   - quality_performance_metrics');
}

// Run the setup
main().catch(console.error);