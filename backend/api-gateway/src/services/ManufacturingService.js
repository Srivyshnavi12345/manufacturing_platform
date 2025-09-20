/**
 * Manufacturing Service for Production Orders, BOM, and Quality Control
 * Integrates with Supabase database and Redis caching
 */

const { createClient } = require('@supabase/supabase-js');

class ManufacturingService {
  constructor() {
    // Use existing Supabase configuration
    this.supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );
    
    console.log('🏭 Manufacturing Service initialized');
  }

  // ==============================================
  // MANUFACTURING ORDERS MANAGEMENT
  // ==============================================

  /**
   * Create new manufacturing order
   */
  async createManufacturingOrder(orderData, userId) {
    try {
      const manufacturingOrder = {
        id: `MO-${Date.now()}`,
        product_id: orderData.productId,
        product_name: orderData.productName,
        quantity_to_produce: orderData.quantity,
        quantity_produced: 0,
        status: 'planned',
        priority: orderData.priority || 'medium',
        scheduled_start: orderData.scheduledStart,
        scheduled_end: orderData.scheduledEnd,
        actual_start: null,
        actual_end: null,
        bom_id: orderData.bomId,
        responsible_user_id: userId,
        created_by: userId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        notes: orderData.notes || '',
        routing_id: orderData.routingId,
        work_center_id: orderData.workCenterId,
        total_value: orderData.totalValue || 0
      };

      const { data, error } = await this.supabase
        .from('manufacturing_orders')
        .insert([manufacturingOrder])
        .select()
        .single();

      if (error) throw error;

      // Create work orders for this manufacturing order
      if (orderData.operations && orderData.operations.length > 0) {
        await this.createWorkOrders(data.id, orderData.operations, userId);
      }

      console.log(`✅ Manufacturing order created: ${data.id}`);
      return data;
    } catch (error) {
      console.error('Error creating manufacturing order:', error);
      throw error;
    }
  }

  /**
   * Get manufacturing orders with filtering
   */
  async getManufacturingOrders(filters = {}) {
    try {
      let query = this.supabase
        .from('manufacturing_orders')
        .select(`
          *,
          work_orders (
            id, name, status, priority, assigned_operator_id,
            estimated_duration, actual_duration
          ),
          quality_inspections (
            id, status, result, inspection_date
          )
        `)
        .order('created_at', { ascending: false });

      // Apply filters
      if (filters.status) {
        query = query.eq('status', filters.status);
      }

      if (filters.priority) {
        query = query.eq('priority', filters.priority);
      }

      if (filters.responsibleUserId) {
        query = query.eq('responsible_user_id', filters.responsibleUserId);
      }

      if (filters.dateFrom) {
        query = query.gte('created_at', filters.dateFrom);
      }

      if (filters.dateTo) {
        query = query.lte('created_at', filters.dateTo);
      }

      const { data, error } = await query;
      if (error) throw error;

      return data || [];
    } catch (error) {
      console.error('Error fetching manufacturing orders:', error);
      return [];
    }
  }

  /**
   * Update manufacturing order status
   */
  async updateManufacturingOrderStatus(orderId, status, userId) {
    try {
      const updates = {
        status,
        updated_at: new Date().toISOString(),
        updated_by: userId
      };

      // Set actual start/end times based on status
      if (status === 'in_progress' && !updates.actual_start) {
        updates.actual_start = new Date().toISOString();
      } else if (status === 'completed') {
        updates.actual_end = new Date().toISOString();
        updates.quantity_produced = updates.quantity_to_produce;
      }

      const { data, error } = await this.supabase
        .from('manufacturing_orders')
        .update(updates)
        .eq('id', orderId)
        .select()
        .single();

      if (error) throw error;

      console.log(`📋 Manufacturing order ${orderId} updated to ${status}`);
      return data;
    } catch (error) {
      console.error('Error updating manufacturing order:', error);
      throw error;
    }
  }

  // ==============================================
  // WORK ORDERS MANAGEMENT
  // ==============================================

  /**
   * Create work orders for manufacturing order
   */
  async createWorkOrders(manufacturingOrderId, operations, userId) {
    try {
      const workOrders = operations.map((operation, index) => ({
        id: `WO-${manufacturingOrderId}-${index + 1}`,
        manufacturing_order_id: manufacturingOrderId,
        name: operation.name,
        description: operation.description || '',
        sequence: index + 1,
        operation_id: operation.operationId,
        work_center_id: operation.workCenterId,
        status: 'pending',
        priority: operation.priority || 'medium',
        assigned_operator_id: operation.assignedOperatorId,
        estimated_duration: operation.estimatedDuration,
        actual_duration: null,
        scheduled_start: operation.scheduledStart,
        scheduled_end: operation.scheduledEnd,
        actual_start: null,
        actual_end: null,
        created_by: userId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      }));

      const { data, error } = await this.supabase
        .from('work_orders')
        .insert(workOrders)
        .select();

      if (error) throw error;

      console.log(`✅ Created ${data.length} work orders for MO: ${manufacturingOrderId}`);
      return data;
    } catch (error) {
      console.error('Error creating work orders:', error);
      throw error;
    }
  }

  /**
   * Get work orders for operator
   */
  async getWorkOrdersForOperator(operatorId) {
    try {
      const { data, error } = await this.supabase
        .from('work_orders')
        .select(`
          *,
          manufacturing_orders (
            id, product_name, priority, status
          ),
          work_centers (
            id, name, description
          )
        `)
        .eq('assigned_operator_id', operatorId)
        .in('status', ['assigned', 'in_progress'])
        .order('priority', { ascending: false })
        .order('scheduled_start', { ascending: true });

      if (error) throw error;

      return data || [];
    } catch (error) {
      console.error('Error fetching operator work orders:', error);
      return [];
    }
  }

  /**
   * Update work order status
   */
  async updateWorkOrderStatus(workOrderId, status, operatorId) {
    try {
      const updates = {
        status,
        updated_at: new Date().toISOString()
      };

      if (status === 'in_progress') {
        updates.actual_start = new Date().toISOString();
      } else if (status === 'completed') {
        updates.actual_end = new Date().toISOString();
        
        // Calculate actual duration
        const { data: workOrder } = await this.supabase
          .from('work_orders')
          .select('actual_start')
          .eq('id', workOrderId)
          .single();

        if (workOrder && workOrder.actual_start) {
          const duration = new Date() - new Date(workOrder.actual_start);
          updates.actual_duration = Math.round(duration / (1000 * 60)); // minutes
        }
      }

      const { data, error } = await this.supabase
        .from('work_orders')
        .update(updates)
        .eq('id', workOrderId)
        .eq('assigned_operator_id', operatorId)
        .select()
        .single();

      if (error) throw error;

      console.log(`🔧 Work order ${workOrderId} updated to ${status}`);
      return data;
    } catch (error) {
      console.error('Error updating work order:', error);
      throw error;
    }
  }

  // ==============================================
  // BILL OF MATERIALS (BOM) MANAGEMENT
  // ==============================================

  /**
   * Create Bill of Materials
   */
  async createBOM(bomData, userId) {
    try {
      const bom = {
        id: `BOM-${Date.now()}`,
        product_id: bomData.productId,
        product_name: bomData.productName,
        version: bomData.version || '1.0',
        status: 'active',
        quantity: bomData.quantity || 1,
        unit_of_measure: bomData.unitOfMeasure || 'pcs',
        routing_id: bomData.routingId,
        created_by: userId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        notes: bomData.notes || ''
      };

      const { data, error } = await this.supabase
        .from('bom')
        .insert([bom])
        .select()
        .single();

      if (error) throw error;

      // Create BOM lines (components)
      if (bomData.components && bomData.components.length > 0) {
        await this.createBOMLines(data.id, bomData.components);
      }

      console.log(`📋 BOM created: ${data.id}`);
      return data;
    } catch (error) {
      console.error('Error creating BOM:', error);
      throw error;
    }
  }

  /**
   * Create BOM lines (components)
   */
  async createBOMLines(bomId, components) {
    try {
      const bomLines = components.map((component, index) => ({
        id: `${bomId}-L${index + 1}`,
        bom_id: bomId,
        product_id: component.productId,
        product_name: component.productName,
        quantity: component.quantity,
        unit_of_measure: component.unitOfMeasure || 'pcs',
        sequence: index + 1,
        component_type: component.type || 'component',
        created_at: new Date().toISOString()
      }));

      const { data, error } = await this.supabase
        .from('bom_lines')
        .insert(bomLines)
        .select();

      if (error) throw error;

      console.log(`📦 Created ${data.length} BOM lines for ${bomId}`);
      return data;
    } catch (error) {
      console.error('Error creating BOM lines:', error);
      throw error;
    }
  }

  /**
   * Get BOM with components
   */
  async getBOM(bomId) {
    try {
      const { data, error } = await this.supabase
        .from('bom')
        .select(`
          *,
          bom_lines (
            id, product_id, product_name, quantity, 
            unit_of_measure, sequence, component_type
          )
        `)
        .eq('id', bomId)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error fetching BOM:', error);
      return null;
    }
  }

  // ==============================================
  // QUALITY CONTROL
  // ==============================================

  /**
   * Create quality inspection
   */
  async createQualityInspection(inspectionData, userId) {
    try {
      const inspection = {
        id: `QI-${Date.now()}`,
        manufacturing_order_id: inspectionData.manufacturingOrderId,
        work_order_id: inspectionData.workOrderId,
        product_id: inspectionData.productId,
        batch_number: inspectionData.batchNumber,
        inspection_type: inspectionData.inspectionType || 'in_process',
        status: 'pending',
        priority: inspectionData.priority || 'medium',
        assigned_inspector_id: inspectionData.assignedInspectorId,
        scheduled_date: inspectionData.scheduledDate,
        inspection_date: null,
        result: null,
        notes: inspectionData.notes || '',
        created_by: userId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const { data, error } = await this.supabase
        .from('quality_inspections')
        .insert([inspection])
        .select()
        .single();

      if (error) throw error;

      console.log(`🔍 Quality inspection created: ${data.id}`);
      return data;
    } catch (error) {
      console.error('Error creating quality inspection:', error);
      throw error;
    }
  }

  /**
   * Update quality inspection result
   */
  async updateQualityInspectionResult(inspectionId, result, notes, inspectorId) {
    try {
      const updates = {
        status: 'completed',
        result: result, // 'pass', 'fail', 'rework'
        inspection_date: new Date().toISOString(),
        notes: notes || '',
        inspector_id: inspectorId,
        updated_at: new Date().toISOString()
      };

      const { data, error } = await this.supabase
        .from('quality_inspections')
        .update(updates)
        .eq('id', inspectionId)
        .select()
        .single();

      if (error) throw error;

      console.log(`✅ Quality inspection ${inspectionId} completed: ${result}`);
      return data;
    } catch (error) {
      console.error('Error updating quality inspection:', error);
      throw error;
    }
  }

  /**
   * Get pending quality inspections
   */
  async getPendingQualityInspections(inspectorId = null) {
    try {
      let query = this.supabase
        .from('quality_inspections')
        .select(`
          *,
          manufacturing_orders (
            id, product_name, status
          ),
          work_orders (
            id, name, status
          )
        `)
        .eq('status', 'pending')
        .order('priority', { ascending: false })
        .order('scheduled_date', { ascending: true });

      if (inspectorId) {
        query = query.eq('assigned_inspector_id', inspectorId);
      }

      const { data, error } = await query;
      if (error) throw error;

      return data || [];
    } catch (error) {
      console.error('Error fetching quality inspections:', error);
      return [];
    }
  }

  // ==============================================
  // ANALYTICS AND REPORTING
  // ==============================================

  /**
   * Get production analytics
   */
  async getProductionAnalytics(dateFrom, dateTo) {
    try {
      const { data: orders, error } = await this.supabase
        .from('manufacturing_orders')
        .select('*')
        .gte('created_at', dateFrom)
        .lte('created_at', dateTo);

      if (error) throw error;

      const analytics = {
        totalOrders: orders.length,
        completedOrders: orders.filter(o => o.status === 'completed').length,
        inProgressOrders: orders.filter(o => o.status === 'in_progress').length,
        plannedOrders: orders.filter(o => o.status === 'planned').length,
        totalQuantityProduced: orders.reduce((sum, o) => sum + (o.quantity_produced || 0), 0),
        totalQuantityPlanned: orders.reduce((sum, o) => sum + (o.quantity_to_produce || 0), 0),
        averageCompletionTime: this.calculateAverageCompletionTime(orders.filter(o => o.status === 'completed')),
        onTimeDeliveryRate: this.calculateOnTimeDeliveryRate(orders.filter(o => o.status === 'completed'))
      };

      return analytics;
    } catch (error) {
      console.error('Error fetching production analytics:', error);
      return null;
    }
  }

  /**
   * Calculate average completion time
   */
  calculateAverageCompletionTime(completedOrders) {
    if (completedOrders.length === 0) return 0;

    const totalDuration = completedOrders.reduce((sum, order) => {
      if (order.actual_start && order.actual_end) {
        const duration = new Date(order.actual_end) - new Date(order.actual_start);
        return sum + duration;
      }
      return sum;
    }, 0);

    return Math.round(totalDuration / completedOrders.length / (1000 * 60 * 60)); // hours
  }

  /**
   * Calculate on-time delivery rate
   */
  calculateOnTimeDeliveryRate(completedOrders) {
    if (completedOrders.length === 0) return 0;

    const onTimeOrders = completedOrders.filter(order => {
      if (order.scheduled_end && order.actual_end) {
        return new Date(order.actual_end) <= new Date(order.scheduled_end);
      }
      return false;
    });

    return Math.round((onTimeOrders.length / completedOrders.length) * 100);
  }
}

module.exports = ManufacturingService;