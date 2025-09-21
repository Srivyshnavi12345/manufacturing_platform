import { z } from 'zod';
import {
  LocationType,
  MoveState,
  MoveType,
  ProductType
} from './types';

// User Validation Schemas
export const userSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  password_hash: z.string(),
  role: z.enum(['manufacturing_manager', 'shop_floor_operator', 'inventory_manager', 'admin']),
  work_center_id: z.string().uuid().optional(),
  created_at: z.date(),
  updated_at: z.date()
});

export const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
  role: z.enum(['manufacturing_manager', 'shop_floor_operator', 'inventory_manager', 'admin']),
  work_center_id: z.string().uuid().optional()
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

// Product Validation Schemas
export const productSchema = z.object({
  id: z.string().uuid(),
  sku: z.string().min(1).max(50),
  name: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  unit_of_measure: z.string().min(1).max(20),
  product_type: z.nativeEnum(ProductType),
  standard_cost: z.number().min(0),
  created_at: z.date(),
  updated_at: z.date()
});

export const createProductSchema = z.object({
  sku: z.string().min(1).max(50),
  name: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  unit_of_measure: z.string().min(1).max(20),
  product_type: z.nativeEnum(ProductType),
  standard_cost: z.number().min(0)
});

// BOM Validation Schemas
export const bomLineSchema = z.object({
  id: z.string().uuid(),
  bom_id: z.string().uuid(),
  component_product_id: z.string().uuid(),
  quantity: z.number().min(0.001),
  waste_percentage: z.number().min(0).max(100),
  sequence: z.number().min(1)
});

export const createBomLineSchema = z.object({
  component_product_id: z.string().uuid(),
  quantity: z.number().min(0.001),
  waste_percentage: z.number().min(0).max(100).default(0),
  sequence: z.number().min(1)
});

export const billOfMaterialsSchema = z.object({
  id: z.string().uuid(),
  product_id: z.string().uuid(),
  version: z.string().min(1).max(20),
  active: z.boolean(),
  bom_lines: z.array(bomLineSchema),
  created_at: z.date(),
  updated_at: z.date()
});

export const createBomSchema = z.object({
  product_id: z.string().uuid(),
  version: z.string().min(1).max(20),
  active: z.boolean().default(true),
  bom_lines: z.array(createBomLineSchema).min(1)
});

// Manufacturing Order Validation Schemas
export const manufacturingOrderSchema = z.object({
  id: z.string().uuid(),
  product_id: z.string().uuid(),
  quantity_to_produce: z.number().min(0.001),
  state: z.nativeEnum(ManufacturingOrderState),
  priority: z.number().min(1).max(10),
  planned_start_date: z.date().optional(),
  planned_end_date: z.date().optional(),
  actual_start_date: z.date().optional(),
  actual_end_date: z.date().optional(),
  bom_id: z.string().uuid(),
  created_by: z.string().uuid(),
  total_cost: z.number().min(0).optional(),
  progress_percentage: z.number().min(0).max(100).optional(),
  created_at: z.date(),
  updated_at: z.date()
});

export const createManufacturingOrderSchema = z.object({
  product_id: z.string().uuid(),
  quantity_to_produce: z.number().min(0.001),
  priority: z.number().min(1).max(10).default(5),
  planned_start_date: z.date().optional(),
  planned_end_date: z.date().optional(),
  bom_id: z.string().uuid().optional()
});

export const updateManufacturingOrderStateSchema = z.object({
  state: z.nativeEnum(ManufacturingOrderState)
});

// Work Order Validation Schemas
export const workOrderSchema = z.object({
  id: z.string().uuid(),
  manufacturing_order_id: z.string().uuid(),
  operation_id: z.string().uuid(),
  work_center_id: z.string().uuid(),
  sequence: z.number().min(1),
  state: z.nativeEnum(WorkOrderState),
  planned_start: z.date().optional(),
  planned_end: z.date().optional(),
  actual_start: z.date().optional(),
  actual_end: z.date().optional(),
  assigned_operator_id: z.string().uuid().optional(),
  estimated_duration: z.number().min(0).optional(),
  actual_duration: z.number().min(0).optional()
});

export const updateWorkOrderStatusSchema = z.object({
  state: z.nativeEnum(WorkOrderState),
  notes: z.string().max(1000).optional()
});

export const assignOperatorSchema = z.object({
  assigned_operator_id: z.string().uuid()
});

// Stock Management Validation Schemas
export const stockLocationSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(100),
  location_type: z.nativeEnum(LocationType),
  active: z.boolean()
});

export const createStockLocationSchema = z.object({
  name: z.string().min(1).max(100),
  location_type: z.nativeEnum(LocationType),
  active: z.boolean().default(true)
});

export const stockMoveSchema = z.object({
  id: z.string().uuid(),
  product_id: z.string().uuid(),
  quantity: z.number(),
  unit_cost: z.number().min(0),
  location_from_id: z.string().uuid(),
  location_to_id: z.string().uuid(),
  manufacturing_order_id: z.string().uuid().optional(),
  work_order_id: z.string().uuid().optional(),
  move_type: z.nativeEnum(MoveType),
  state: z.nativeEnum(MoveState),
  timestamp: z.date()
});

export const createStockMoveSchema = z.object({
  product_id: z.string().uuid(),
  quantity: z.number(),
  unit_cost: z.number().min(0),
  location_from_id: z.string().uuid(),
  location_to_id: z.string().uuid(),
  manufacturing_order_id: z.string().uuid().optional(),
  work_order_id: z.string().uuid().optional(),
  move_type: z.nativeEnum(MoveType)
});

// Time Entry Validation Schemas
export const timeEntrySchema = z.object({
  id: z.string().uuid(),
  work_order_id: z.string().uuid(),
  operator_id: z.string().uuid(),
  start_time: z.date(),
  end_time: z.date().optional(),
  duration_minutes: z.number().min(0).optional(),
  hourly_rate: z.number().min(0),
  total_cost: z.number().min(0).optional(),
  notes: z.string().max(1000).optional()
});

export const createTimeEntrySchema = z.object({
  work_order_id: z.string().uuid(),
  operator_id: z.string().uuid(),
  start_time: z.date(),
  hourly_rate: z.number().min(0),
  notes: z.string().max(1000).optional()
});

export const updateTimeEntrySchema = z.object({
  end_time: z.date(),
  notes: z.string().max(1000).optional()
});

// Pagination and Filtering Schemas
export const paginationSchema = z.object({
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(20),
  cursor: z.string().optional()
});

export const manufacturingOrderFiltersSchema = z.object({
  state: z.array(z.nativeEnum(ManufacturingOrderState)).optional(),
  priority: z.array(z.number().min(1).max(10)).optional(),
  created_after: z.date().optional(),
  created_before: z.date().optional(),
  assigned_operator_id: z.string().uuid().optional()
});

export const workOrderFiltersSchema = z.object({
  state: z.array(z.nativeEnum(WorkOrderState)).optional(),
  work_center_id: z.string().uuid().optional(),
  assigned_operator_id: z.string().uuid().optional(),
  planned_start_after: z.date().optional(),
  planned_start_before: z.date().optional()
});

// API Response Schemas
export const serviceResponseSchema = z.object({
  success: z.boolean(),
  data: z.any().optional(),
  error: z.string().optional(),
  message: z.string().optional()
});

export const paginatedResponseSchema = z.object({
  data: z.array(z.any()),
  pagination: z.object({
    page: z.number(),
    limit: z.number(),
    total: z.number(),
    hasNext: z.boolean(),
    hasPrev: z.boolean(),
    nextCursor: z.string().optional(),
    prevCursor: z.string().optional()
  })
});

// JWT Payload Schema
export const jwtPayloadSchema = z.object({
  user_id: z.string().uuid(),
  email: z.string().email(),
  role: z.enum(['manufacturing_manager', 'shop_floor_operator', 'inventory_manager', 'admin']),
  permissions: z.array(z.string()),
  work_center_id: z.string().uuid().optional(),
  iat: z.number(),
  exp: z.number()
});

// Export validation helper functions
export type ValidationSchema = z.ZodSchema<any>;

export function validateRequest<T>(schema: z.ZodSchema<T>, data: any): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new Error(`Validation error: ${result.error.message}`);
  }
  return result.data;
}

export function createValidationMiddleware<T>(schema: z.ZodSchema<T>) {
  return (data: any): T => {
    return validateRequest(schema, data);
  };
}