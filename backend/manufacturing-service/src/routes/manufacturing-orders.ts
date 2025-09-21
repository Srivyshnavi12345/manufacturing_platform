import express, { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { 
  manufacturingLogger, 
  ManufacturingCache,
  createManufacturingOrderSchema,
  updateManufacturingOrderStateSchema,
  paginationSchema,
  manufacturingOrderFiltersSchema,
  ManufacturingOrderState
} from '@manufacturing-system/shared';
import { BomExplosionService } from '../services/bom-explosion';
import { SchedulingService } from '../services/scheduling';

const router = express.Router();
const prisma = new PrismaClient();
const cache = new ManufacturingCache('manufacturing-service');
const bomExplosionService = new BomExplosionService();
const schedulingService = new SchedulingService();

// GET /manufacturing-orders - List manufacturing orders with filtering and pagination
router.get('/', async (req: Request, res: Response) => {
  try {
    const { page, limit, cursor } = paginationSchema.parse(req.query);
    const filters = manufacturingOrderFiltersSchema.parse(req.query);

    const whereClause: any = {};

    // Apply filters
    if (filters.state && filters.state.length > 0) {
      whereClause.state = { in: filters.state };
    }

    if (filters.priority && filters.priority.length > 0) {
      whereClause.priority = { in: filters.priority };
    }

    if (filters.created_after) {
      whereClause.created_at = { ...whereClause.created_at, gte: filters.created_after };
    }

    if (filters.created_before) {
      whereClause.created_at = { ...whereClause.created_at, lte: filters.created_before };
    }

    if (filters.assigned_operator_id) {
      whereClause.work_orders = {
        some: {
          assigned_operator_id: filters.assigned_operator_id
        }
      };
    }

    // Get total count
    const total = await prisma.manufacturingOrder.count({ where: whereClause });

    // Get manufacturing orders with related data
    const manufacturingOrders = await prisma.manufacturingOrder.findMany({
      where: whereClause,
      include: {
        product: {
          select: {
            id: true,
            sku: true,
            name: true,
            unit_of_measure: true,
            product_type: true,
            standard_cost: true
          }
        },
        bom: {
          select: {
            id: true,
            version: true,
            active: true
          }
        },
        created_by_user: {
          select: {
            id: true,
            email: true,
            role: true
          }
        },
        work_orders: {
          select: {
            id: true,
            sequence: true,
            state: true,
            estimated_duration: true,
            actual_duration: true,
            operation: {
              select: {
                id: true,
                name: true
              }
            }
          },
          orderBy: {
            sequence: 'asc'
          }
        }
      },
      orderBy: [
        { priority: 'desc' },
        { created_at: 'desc' }
      ],
      take: limit,
      skip: cursor ? undefined : (page - 1) * limit,
      cursor: cursor ? { id: cursor } : undefined
    });

    const hasNext = manufacturingOrders.length === limit;
    const nextCursor = hasNext ? manufacturingOrders[manufacturingOrders.length - 1].id : undefined;

    manufacturingLogger.info('Manufacturing orders retrieved', {
      count: manufacturingOrders.length,
      total,
      filters,
      page
    });

    res.json({
      success: true,
      data: manufacturingOrders,
      pagination: {
        page,
        limit,
        total,
        hasNext,
        hasPrev: page > 1,
        nextCursor,
        prevCursor: page > 1 ? manufacturingOrders[0]?.id : undefined
      }
    });

  } catch (error) {
    manufacturingLogger.error('Failed to retrieve manufacturing orders', {
      error: error instanceof Error ? error.message : 'Unknown error',
      query: req.query
    });

    res.status(500).json({
      success: false,
      error: 'Failed to retrieve manufacturing orders',
      message: error instanceof Error ? error.message : 'Unknown error occurred'
    });
  }
});

// POST /manufacturing-orders - Create new manufacturing order
router.post('/', async (req: Request, res: Response) => {
  try {
    const orderData = createManufacturingOrderSchema.parse(req.body);
    const userId = req.headers['x-user-id'] as string;

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
        message: 'User ID not provided'
      });
    }

    // Validate product exists
    const product = await prisma.product.findUnique({
      where: { id: orderData.product_id }
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        error: 'Product not found',
        message: 'The specified product does not exist'
      });
    }

    // Get active BOM for the product
    let bom;
    if (orderData.bom_id) {
      bom = await prisma.billOfMaterials.findUnique({
        where: { id: orderData.bom_id },
        include: { bom_lines: true }
      });
    } else {
      bom = await prisma.billOfMaterials.findFirst({
        where: {
          product_id: orderData.product_id,
          active: true
        },
        include: { bom_lines: true },
        orderBy: { created_at: 'desc' }
      });
    }

    if (!bom) {
      return res.status(404).json({
        success: false,
        error: 'BOM not found',
        message: 'No active Bill of Materials found for this product'
      });
    }

    // Perform BOM explosion to calculate material requirements
    const bomExplosion = await bomExplosionService.explodeBom(bom.id, orderData.quantity_to_produce);

    // Create manufacturing order
    const manufacturingOrder = await prisma.manufacturingOrder.create({
      data: {
        product_id: orderData.product_id,
        quantity_to_produce: orderData.quantity_to_produce,
        priority: orderData.priority,
        planned_start_date: orderData.planned_start_date,
        planned_end_date: orderData.planned_end_date,
        bom_id: bom.id,
        created_by: userId,
        total_cost: bomExplosion.total_estimated_cost,
        state: ManufacturingOrderState.DRAFT
      },
      include: {
        product: true,
        bom: {
          include: {
            bom_lines: {
              include: {
                component_product: true
              }
            }
          }
        },
        created_by_user: {
          select: {
            id: true,
            email: true,
            role: true
          }
        }
      }
    });

    // Generate work orders using scheduling service
    const workOrders = await schedulingService.generateWorkOrders(manufacturingOrder.id);

    manufacturingLogger.logManufacturingOrderCreated(
      manufacturingOrder.id,
      manufacturingOrder.product_id,
      Number(manufacturingOrder.quantity_to_produce),
      userId
    );

    res.status(201).json({
      success: true,
      data: {
        manufacturing_order: manufacturingOrder,
        material_requirements: bomExplosion.material_requirements,
        work_orders: workOrders,
        cost_breakdown: {
          material_cost: bomExplosion.total_material_cost,
          labor_cost: bomExplosion.estimated_labor_cost,
          total_cost: bomExplosion.total_estimated_cost
        }
      },
      message: 'Manufacturing order created successfully'
    });

  } catch (error) {
    manufacturingLogger.error('Failed to create manufacturing order', {
      error: error instanceof Error ? error.message : 'Unknown error',
      requestBody: req.body
    });

    if (error instanceof Error && error.message.includes('Validation')) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        message: error.message
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to create manufacturing order',
      message: 'Unable to process manufacturing order creation'
    });
  }
});

// GET /manufacturing-orders/:id - Get specific manufacturing order
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const manufacturingOrder = await prisma.manufacturingOrder.findUnique({
      where: { id },
      include: {
        product: true,
        bom: {
          include: {
            bom_lines: {
              include: {
                component_product: true
              }
            }
          }
        },
        created_by_user: {
          select: {
            id: true,
            email: true,
            role: true
          }
        },
        work_orders: {
          include: {
            operation: {
              include: {
                work_center: true
              }
            },
            assigned_operator: {
              select: {
                id: true,
                email: true
              }
            },
            time_entries: true
          },
          orderBy: {
            sequence: 'asc'
          }
        },
        stock_moves: {
          include: {
            product: {
              select: {
                sku: true,
                name: true,
                unit_of_measure: true
              }
            },
            location_from: true,
            location_to: true
          }
        }
      }
    });

    if (!manufacturingOrder) {
      return res.status(404).json({
        success: false,
        error: 'Manufacturing order not found',
        message: 'The specified manufacturing order does not exist'
      });
    }

    res.json({
      success: true,
      data: manufacturingOrder
    });

  } catch (error) {
    manufacturingLogger.error('Failed to retrieve manufacturing order', {
      error: error instanceof Error ? error.message : 'Unknown error',
      orderId: req.params.id
    });

    res.status(500).json({
      success: false,
      error: 'Failed to retrieve manufacturing order',
      message: error instanceof Error ? error.message : 'Unknown error occurred'
    });
  }
});

// PUT /manufacturing-orders/:id/state - Update manufacturing order state
router.put('/:id/state', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { state } = updateManufacturingOrderStateSchema.parse(req.body);
    const userId = req.headers['x-user-id'] as string;

    // Get current manufacturing order
    const currentOrder = await prisma.manufacturingOrder.findUnique({
      where: { id },
      include: {
        work_orders: true
      }
    });

    if (!currentOrder) {
      return res.status(404).json({
        success: false,
        error: 'Manufacturing order not found',
        message: 'The specified manufacturing order does not exist'
      });
    }

    // Validate state transition
    const validTransitions = {
      [ManufacturingOrderState.DRAFT]: [ManufacturingOrderState.CONFIRMED, ManufacturingOrderState.CANCELLED],
      [ManufacturingOrderState.CONFIRMED]: [ManufacturingOrderState.IN_PROGRESS, ManufacturingOrderState.CANCELLED],
      [ManufacturingOrderState.IN_PROGRESS]: [ManufacturingOrderState.DONE, ManufacturingOrderState.CANCELLED],
      [ManufacturingOrderState.DONE]: [],
      [ManufacturingOrderState.CANCELLED]: []
    };

    if (!validTransitions[currentOrder.state].includes(state)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid state transition',
        message: `Cannot transition from ${currentOrder.state} to ${state}`
      });
    }

    const updateData: any = {
      state,
      updated_at: new Date()
    };

    // Set timestamps based on state
    if (state === ManufacturingOrderState.IN_PROGRESS && !currentOrder.actual_start_date) {
      updateData.actual_start_date = new Date();
    } else if (state === ManufacturingOrderState.DONE && !currentOrder.actual_end_date) {
      updateData.actual_end_date = new Date();
      updateData.progress_percentage = 100;
    }

    // Update manufacturing order
    const updatedOrder = await prisma.manufacturingOrder.update({
      where: { id },
      data: updateData,
      include: {
        product: true,
        bom: true,
        work_orders: {
          include: {
            operation: true,
            work_center: true
          }
        }
      }
    });

    manufacturingLogger.logManufacturingOrderStateChanged(
      id,
      currentOrder.state,
      state,
      userId || 'system'
    );

    res.json({
      success: true,
      data: updatedOrder,
      message: `Manufacturing order state updated to ${state}`
    });

  } catch (error) {
    manufacturingLogger.error('Failed to update manufacturing order state', {
      error: error instanceof Error ? error.message : 'Unknown error',
      orderId: req.params.id,
      requestBody: req.body
    });

    if (error instanceof Error && error.message.includes('Validation')) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        message: error.message
      });
    }

    res.status(500).json({
      success: false,
      error: 'Failed to update manufacturing order state',
      message: error instanceof Error ? error.message : 'Unknown error occurred'
    });
  }
});

// GET /manufacturing-orders/:id/material-requirements - Get material requirements for MO
router.get('/:id/material-requirements', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const manufacturingOrder = await prisma.manufacturingOrder.findUnique({
      where: { id },
      include: {
        bom: true
      }
    });

    if (!manufacturingOrder) {
      return res.status(404).json({
        success: false,
        error: 'Manufacturing order not found',
        message: 'The specified manufacturing order does not exist'
      });
    }

    // Check cache first
    const cached = await cache.getBomExplosion(
      manufacturingOrder.bom_id,
      Number(manufacturingOrder.quantity_to_produce)
    );

    let bomExplosion;
    if (cached) {
      bomExplosion = cached;
    } else {
      bomExplosion = await bomExplosionService.explodeBom(
        manufacturingOrder.bom_id,
        manufacturingOrder.quantity_to_produce
      );
      
      // Cache the result
      await cache.cacheBomExplosion(
        manufacturingOrder.bom_id,
        Number(manufacturingOrder.quantity_to_produce),
        bomExplosion
      );
    }

    res.json({
      success: true,
      data: bomExplosion
    });

  } catch (error) {
    manufacturingLogger.error('Failed to get material requirements', {
      error: error instanceof Error ? error.message : 'Unknown error',
      orderId: req.params.id
    });

    res.status(500).json({
      success: false,
      error: 'Failed to get material requirements',
      message: error instanceof Error ? error.message : 'Unknown error occurred'
    });
  }
});

export default router;