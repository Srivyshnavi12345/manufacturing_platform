// Manufacturing Domain Types
export interface User {
  id: string;
  email: string;
  password_hash: string;
  role: UserRole;
  work_center_id?: string;
  created_at: Date;
  updated_at: Date;
  isActive: boolean;
}

// Enums for use in schemas and runtime
export enum UserRoleEnum {
  MANUFACTURING_MANAGER = 'manufacturing_manager',
  SHOP_FLOOR_OPERATOR = 'shop_floor_operator', 
  INVENTORY_MANAGER = 'inventory_manager',
  ADMIN = 'admin'
}

export enum ManufacturingOrderStateEnum {
  DRAFT = 'draft',
  CONFIRMED = 'confirmed', 
  IN_PROGRESS = 'in_progress',
  DONE = 'done',
  CANCELLED = 'cancelled'
}

export enum WorkOrderStateEnum {
  PENDING = 'pending',
  READY = 'ready',
  IN_PROGRESS = 'in_progress',
  DONE = 'done',
  CANCELLED = 'cancelled'
}

// Type aliases for interfaces
export type UserRole = 'manufacturing_manager' | 'shop_floor_operator' | 'inventory_manager' | 'admin';
export type ManufacturingOrderState = 'draft' | 'confirmed' | 'in_progress' | 'done' | 'cancelled';
export type WorkOrderState = 'pending' | 'ready' | 'in_progress' | 'done' | 'cancelled';

// Manufacturing Order Types
export interface ManufacturingOrder {
  id: string;
  orderNumber: string;
  productId: string;
  quantityToProduce: number;
  priority: number;
  state: ManufacturingOrderState;
  dueDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateManufacturingOrderRequest {
  productId: string;
  quantityToProduce: number;
  priority?: number;
  dueDate?: string;
  bomId?: string;
}

// Dashboard Types
export interface DashboardMetrics {
  productionMetrics: {
    totalOrders: number;
    completedOrders: number;
    inProgressOrders: number;
    overdueOrders: number;
  };
  efficiency: {
    overall: number;
    thisWeek: number;
    target: number;
  };
  quality: {
    rate: number;
    defects: number;
    firstPassYield: number;
  };
  inventory: {
    lowStock: number;
    outOfStock: number;
    totalValue: number;
  };
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  description: string;
  unit_of_measure: string;
  product_type: ProductType;
  standard_cost: number;
  created_at: Date;
  updated_at: Date;
  unit: string;
  cost: number;
  minStockLevel: number;
  isActive: boolean;
}

export enum ProductType {
  RAW_MATERIAL = 'raw_material',
  SEMI_FINISHED = 'semi_finished',
  FINISHED_GOOD = 'finished_good'
}

export interface BillOfMaterials {
  id: string;
  product_id: string;
  version: string;
  active: boolean;
  bom_lines: BomLine[];
  created_at: Date;
  updated_at: Date;
}

export interface BomLine {
  id: string;
  bom_id: string;
  component_product_id: string;
  quantity: number;
  waste_percentage: number;
  sequence: number;
  component_product?: Product;
}

export interface ManufacturingOrder {
  id: string;
  product_id: string;
  quantity_to_produce: number;
  state: ManufacturingOrderState;
  priority: number;
  planned_start_date?: Date;
  planned_end_date?: Date;
  actual_start_date?: Date;
  actual_end_date?: Date;
  bom_id: string;
  created_by: string;
  total_cost?: number;
  progress_percentage?: number;
  product?: Product;
  bom?: BillOfMaterials;
  work_orders?: WorkOrder[];
  created_at: Date;
  updated_at: Date;
}
export interface WorkCenter {
  id: string;
  name: string;
  description: string;
  capacity_per_hour: number;
  cost_per_hour: number;
  efficiency_percentage: number;
  location: string;
  active: boolean;
}

export interface Operation {
  id: string;
  name: string;
  work_center_id: string;
  time_cycle_minutes: number;
  setup_time_minutes: number;
  teardown_time_minutes: number;
  work_center?: WorkCenter;
}

export interface WorkOrder {
  id: string;
  manufacturing_order_id: string;
  operation_id: string;
  work_center_id: string;
  sequence: number;
  state: WorkOrderState;
  planned_start?: Date;
  planned_end?: Date;
  actual_start?: Date;
  actual_end?: Date;
  assigned_operator_id?: string;
  estimated_duration?: number;
  actual_duration?: number;
  operation?: Operation;
  assigned_operator?: User;
  time_entries?: TimeEntry[];
}

export interface StockLocation {
  id: string;
  name: string;
  location_type: LocationType;
  active: boolean;
}

export enum LocationType {
  INTERNAL = 'internal',
  SUPPLIER = 'supplier',
  CUSTOMER = 'customer',
  INVENTORY = 'inventory'
}

export interface StockMove {
  id: string;
  product_id: string;
  quantity: number;
  unit_cost: number;
  location_from_id: string;
  location_to_id: string;
  manufacturing_order_id?: string;
  work_order_id?: string;
  move_type: MoveType;
  state: MoveState;
  timestamp: Date;
  product?: Product;
}

export enum MoveType {
  CONSUMPTION = 'consumption',
  PRODUCTION = 'production',
  ADJUSTMENT = 'adjustment'
}

export enum MoveState {
  DRAFT = 'draft',
  DONE = 'done',
  CANCELLED = 'cancelled'
}

export interface StockQuant {
  id: string;
  product_id: string;
  location_id: string;
  quantity_available: number;
  quantity_reserved: number;
  unit_cost: number;
  lot_id?: string;
  product?: Product;
  location?: StockLocation;
}

export interface TimeEntry {
  id: string;
  work_order_id: string;
  operator_id: string;
  start_time: Date;
  end_time?: Date;
  duration_minutes?: number;
  hourly_rate: number;
  total_cost?: number;
  notes?: string;
  operator?: User;
}

// API Request/Response Types
export interface CreateManufacturingOrderRequest {
  product_id: string;
  quantity_to_produce: number;
  priority?: number;
  planned_start_date?: Date;
  planned_end_date?: Date;
}

export interface UpdateWorkOrderStatusRequest {
  state: WorkOrderState;
  notes?: string;
}

export interface MaterialRequirement {
  product_id: string;
  product_name: string;
  required_quantity: number;
  available_quantity: number;
  unit_cost: number;
  total_cost: number;
}

export interface BomExplosionResult {
  material_requirements: MaterialRequirement[];
  total_material_cost: number;
  estimated_labor_cost: number;
  total_estimated_cost: number;
}

// Dashboard Analytics Types
export interface DashboardMetrics {
  total_active_orders: number;
  orders_in_progress: number;
  completed_today: number;
  efficiency_percentage: number;
  total_production_cost: number;
  work_center_utilization: WorkCenterUtilization[];
  recent_activities: RecentActivity[];
}

export interface WorkCenterUtilization {
  work_center_id: string;
  work_center_name: string;
  utilization_percentage: number;
  active_work_orders: number;
}

export interface RecentActivity {
  id: string;
  type: ActivityType;
  description: string;
  user_name: string;
  timestamp: Date;
}

export enum ActivityType {
  MO_CREATED = 'mo_created',
  WO_STARTED = 'wo_started',
  WO_COMPLETED = 'wo_completed',
  MATERIAL_CONSUMED = 'material_consumed',
  QUALITY_ISSUE = 'quality_issue'
}

// WebSocket Event Types
export interface SocketEvent {
  type: string;
  payload: any;
  timestamp: Date;
  user_id?: string;
}

export enum SocketEventType {
  MANUFACTURING_ORDER_CREATED = 'manufacturing_order_created',
  MANUFACTURING_ORDER_UPDATED = 'manufacturing_order_updated',
  WORK_ORDER_STARTED = 'work_order_started',
  WORK_ORDER_COMPLETED = 'work_order_completed',
  MATERIAL_CONSUMED = 'material_consumed',
  STOCK_ALERT = 'stock_alert',
  DASHBOARD_METRICS_UPDATED = 'dashboard_metrics_updated'
}

// JWT Token Types
export interface JwtPayload {
  user_id: string;
  email: string;
  role: UserRole;
  permissions: string[];
  work_center_id?: string;
  iat: number;
  exp: number;
}

// Service Communication Types
export interface ServiceResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
  cursor?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    hasNext: boolean;
    hasPrev: boolean;
    nextCursor?: string;
    prevCursor?: string;
  };
}

// Filter Types
export interface ManufacturingOrderFilters {
  state?: ManufacturingOrderState[];
  priority?: number[];
  created_after?: Date;
  created_before?: Date;
  assigned_operator_id?: string;
}

export interface WorkOrderFilters {
  state?: WorkOrderState[];
  work_center_id?: string;
  assigned_operator_id?: string;
  planned_start_after?: Date;
  planned_start_before?: Date;
}

export interface TimeEntry {
  id: string;
  workOrderId: string;
  operatorId: string;
  startTime: Date;
  endTime?: Date;
  durationMinutes?: number;
  hourlyRate: number;
  totalCost?: number;
  notes?: string;
}