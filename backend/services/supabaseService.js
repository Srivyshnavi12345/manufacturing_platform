const { createClient } = require('@supabase/supabase-js');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// Supabase configuration using your provided credentials
const supabaseUrl = process.env.SUPABASE_URL || 'https://fgnklvxmusayxcxvxkux.supabase.co';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZnbmtsdnhtdXNheXhjeHZ4a3V4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTgzNTQ5MzUsImV4cCI6MjA3MzkzMDkzNX0.ZvjembUQi-3XhcoU0AhscXx2eHzbjcrKhTEZZQyy1VI';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZnbmtsdnhtdXNheXhjeHZ4a3V4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1ODM1NDkzNSwiZXhwIjoyMDczOTMwOTM1fQ.ghzhcDRYHB6N0aQsbZMRE3JMZ9zAWjs26DFeMQQcYkM';

console.log('🏭 Manufacturing Management System - Supabase Service');
console.log('=====================================================');
console.log('Supabase URL:', supabaseUrl);
console.log('Anon Key configured:', !!supabaseAnonKey);
console.log('Service Key configured:', !!supabaseServiceKey);

// Create Supabase clients
const supabase = createClient(supabaseUrl, supabaseAnonKey);
const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

// Manufacturing Database Service Class
class ManufacturingDatabaseService {
  constructor() {
    this.client = supabase;
    this.adminClient = supabaseAdmin;
  }

  // Test connection
  async testConnection() {
    try {
      console.log('\n🔌 Testing Supabase connection...');
      
      // Test with a simple query that doesn't require specific tables
      const { data, error } = await this.adminClient
        .from('information_schema.tables')
        .select('table_name')
        .eq('table_schema', 'public')
        .limit(5);
      
      if (error) {
        console.error('❌ Connection test failed:', error.message);
        return false;
      }
      
      console.log('✅ Supabase connection successful!');
      console.log(`📊 Found ${data?.length || 0} tables in public schema`);
      
      if (data && data.length > 0) {
        console.log('📋 Existing tables:');
        data.forEach((table, index) => {
          console.log(`   ${index + 1}. ${table.table_name}`);
        });
      }
      
      return true;
    } catch (error) {
      console.error('❌ Database connection test failed:', error);
      return false;
    }
  }

  // User operations for manufacturing system
  async createUser(userData) {
    try {
      console.log('Database createUser called with:', userData);
      const { data, error } = await this.adminClient
        .from('users')
        .insert([userData])
        .select()
        .single();
      
      if (error) {
        console.error('Supabase createUser error:', error);
        throw error;
      }
      console.log('Database createUser success:', data);
      return data;
    } catch (err) {
      console.error('Database createUser exception:', err);
      throw err;
    }
  }

  async getUserByEmail(email) {
    const { data, error } = await this.adminClient
      .from('users')
      .select('*')
      .eq('email', email)
      .single();
    
    if (error && error.code !== 'PGRST116') throw error;
    return data;
  }

  async getUserById(id) {
    const { data, error } = await this.adminClient
      .from('users')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error && error.code !== 'PGRST116') throw error;
    return data;
  }

  // Manufacturing Order operations
  async createManufacturingOrder(orderData) {
    const { data, error } = await this.adminClient
      .from('manufacturing_orders')
      .insert([orderData])
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  async getManufacturingOrders(filters = {}) {
    let query = this.adminClient
      .from('manufacturing_orders')
      .select(`
        *,
        product:products(*),
        created_by:users(id, username, full_name),
        work_orders(*)
      `);
    
    // Apply filters
    if (filters.state) query = query.eq('state', filters.state);
    if (filters.priority) query = query.eq('priority', filters.priority);
    if (filters.created_by_id) query = query.eq('created_by_id', filters.created_by_id);
    
    query = query.order('created_at', { ascending: false });
    
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  }

  async getManufacturingOrderById(orderId) {
    const { data, error } = await this.adminClient
      .from('manufacturing_orders')
      .select(`
        *,
        product:products(*),
        bom:boms(*),
        created_by:users(id, username, full_name),
        work_orders(
          *,
          work_center:work_centers(*),
          assigned_operator:users(id, username, full_name)
        )
      `)
      .eq('id', orderId)
      .single();
    
    if (error && error.code !== 'PGRST116') throw error;
    return data;
  }

  // Product operations
  async createProduct(productData) {
    const { data, error } = await this.adminClient
      .from('products')
      .insert([productData])
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  async getProducts(filters = {}) {
    let query = this.adminClient.from('products').select('*');
    
    if (filters.is_active !== undefined) query = query.eq('is_active', filters.is_active);
    if (filters.category) query = query.eq('category', filters.category);
    
    query = query.order('name');
    
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  }

  // Work Order operations
  async createWorkOrder(workOrderData) {
    const { data, error } = await this.adminClient
      .from('work_orders')
      .insert([workOrderData])
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  async getWorkOrders(filters = {}) {
    let query = this.adminClient
      .from('work_orders')
      .select(`
        *,
        manufacturing_order:manufacturing_orders(*),
        work_center:work_centers(*),
        assigned_operator:users(id, username, full_name)
      `);
    
    if (filters.state) query = query.eq('state', filters.state);
    if (filters.assigned_operator_id) query = query.eq('assigned_operator_id', filters.assigned_operator_id);
    if (filters.work_center_id) query = query.eq('work_center_id', filters.work_center_id);
    
    query = query.order('planned_start');
    
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  }

  // Work Center operations
  async getWorkCenters(activeOnly = true) {
    let query = this.adminClient.from('work_centers').select('*');
    
    if (activeOnly) query = query.eq('is_active', true);
    query = query.order('name');
    
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  }

  // Inventory operations
  async getStockLevels(productId = null) {
    let query = this.adminClient
      .from('stock_levels')
      .select(`
        *,
        product:products(*),
        warehouse:warehouses(*)
      `);
    
    if (productId) query = query.eq('product_id', productId);
    
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  }

  async createStockMovement(movementData) {
    const { data, error } = await this.adminClient
      .from('stock_movements')
      .insert([movementData])
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  // Dashboard analytics
  async getDashboardMetrics() {
    try {
      const { data, error } = await this.adminClient
        .from('manufacturing_dashboard_metrics')
        .select('*')
        .single();
      
      if (error) throw error;
      return data;
    } catch (error) {
      // If view doesn't exist, calculate manually
      console.log('Analytics view not found, calculating manually...');
      return await this.calculateDashboardMetrics();
    }
  }

  async calculateDashboardMetrics() {
    const { data: orders, error } = await this.adminClient
      .from('manufacturing_orders')
      .select('state, quantity_to_produce, estimated_cost, due_date, actual_end')
      .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString());

    if (error) throw error;

    const metrics = {
      confirmed_orders: orders?.filter(o => o.state === 'confirmed').length || 0,
      in_progress_orders: orders?.filter(o => o.state === 'in_progress').length || 0,
      completed_orders: orders?.filter(o => o.state === 'done').length || 0,
      overdue_orders: orders?.filter(o => 
        o.due_date && new Date(o.due_date) < new Date() && o.state !== 'done'
      ).length || 0,
      total_order_value: orders?.reduce((sum, o) => 
        sum + (o.quantity_to_produce * (o.estimated_cost || 0)), 0
      ) || 0
    };

    return metrics;
  }

  // Generic operations
  async findById(table, id) {
    const { data, error } = await this.adminClient
      .from(table)
      .select('*')
      .eq('id', id)
      .single();
    
    if (error && error.code !== 'PGRST116') throw error;
    return data;
  }

  async findMany(table, filters = {}, options = {}) {
    let query = this.adminClient.from(table).select('*');
    
    // Apply filters
    Object.entries(filters).forEach(([key, value]) => {
      query = query.eq(key, value);
    });
    
    // Apply options
    if (options.limit) query = query.limit(options.limit);
    if (options.orderBy) {
      query = query.order(options.orderBy, { ascending: options.ascending || false });
    }
    
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  }

  async create(table, data) {
    const { data: result, error } = await this.adminClient
      .from(table)
      .insert([data])
      .select()
      .single();
    
    if (error) throw error;
    return result;
  }

  async update(table, id, updates) {
    const { data, error } = await this.adminClient
      .from(table)
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  async delete(table, id) {
    const { data, error } = await this.adminClient
      .from(table)
      .delete()
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }

  // Real-time subscriptions for manufacturing updates
  subscribeToManufacturingOrders(callback) {
    return this.client
      .channel('manufacturing_orders_channel')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'manufacturing_orders' }, 
        callback
      )
      .subscribe();
  }

  subscribeToWorkOrders(callback) {
    return this.client
      .channel('work_orders_channel')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'work_orders' }, 
        callback
      )
      .subscribe();
  }
}

// Create database service instance
const manufacturingDb = new ManufacturingDatabaseService();

// Test connection on startup
manufacturingDb.testConnection().then(success => {
  if (success) {
    console.log('\n✅ Manufacturing Database Service initialized successfully!');
    console.log('📊 Ready for manufacturing operations');
  } else {
    console.log('\n❌ Manufacturing Database Service initialization failed');
  }
});

module.exports = { 
  manufacturingDb, 
  supabase, 
  supabaseAdmin,
  ManufacturingDatabaseService 
};