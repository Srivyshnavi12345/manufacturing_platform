// Temporary mock ManufacturingService for development
import { manufacturingNotificationService } from './ManufacturingNotificationService';

export interface ServiceResponse<T = any> {
    success: boolean;
    data?: T;
    error?: string;
    message?: string;
}

class ManufacturingService {
    async createManufacturingOrder(orderData: any, userId: string): Promise<ServiceResponse> {
        // Mock response for now
        const newOrder = {
            id: Math.random().toString(36).substr(2, 9),
            ...orderData,
            status: 'draft',
            created_by: userId,
            created_at: new Date().toISOString()
        };

        // Send notification for manufacturing order creation
        await manufacturingNotificationService.sendMoCreated(
            `MO-${newOrder.id}`,
            orderData.product_name || 'Unknown Product',
            orderData.quantity || 0,
            orderData.priority || 'normal'
        );

        return {
            success: true,
            data: newOrder
        };
    }

    async getManufacturingOrders(filters: any = {}): Promise<ServiceResponse> {
        return {
            success: true,
            data: [
                {
                    id: '1',
                    product_id: 'prod-1',
                    quantity: 100,
                    priority: 'high',
                    status: 'pending',
                    deadline: '2025-10-01',
                    created_at: '2025-09-20T18:00:00Z',
                    products: { name: 'Widget A', sku: 'WA-001' }
                },
                {
                    id: '2',
                    product_id: 'prod-2',
                    quantity: 50,
                    priority: 'medium',
                    status: 'in_progress',
                    deadline: '2025-09-25',
                    created_at: '2025-09-19T14:00:00Z',
                    products: { name: 'Widget B', sku: 'WB-002' }
                }
            ]
        };
    }

    async updateManufacturingOrder(orderId: string, updates: any, userId: string): Promise<ServiceResponse> {
        return {
            success: true,
            data: {
                id: orderId,
                ...updates,
                updated_by: userId,
                updated_at: new Date().toISOString()
            }
        };
    }

    async deleteManufacturingOrder(orderId: string): Promise<ServiceResponse> {
        return {
            success: true,
            message: `Manufacturing order ${orderId} deleted successfully`
        };
    }

    async startManufacturingOrder(orderId: string, startData: any): Promise<ServiceResponse> {
        // Send notification for manufacturing order start
        await manufacturingNotificationService.sendMoStarted(
            `MO-${orderId}`,
            startData.product_name || 'Unknown Product',
            startData.expected_completion_date || new Date().toISOString()
        );

        return {
            success: true,
            data: {
                id: orderId,
                status: 'in_progress',
                started_at: new Date().toISOString(),
                ...startData
            }
        };
    }

    async completeManufacturingOrder(orderId: string, completionData: any): Promise<ServiceResponse> {
        // Send notification for manufacturing order completion
        await manufacturingNotificationService.sendMoCompleted(
            `MO-${orderId}`,
            completionData.product_name || 'Unknown Product',
            completionData.actual_quantity || 0,
            completionData.planned_quantity || 0
        );

        return {
            success: true,
            data: {
                id: orderId,
                status: 'completed',
                completed_at: new Date().toISOString(),
                ...completionData
            }
        };
    }

    async cancelManufacturingOrder(orderId: string, cancellationData: any): Promise<ServiceResponse> {
        // Send notification for manufacturing order cancellation
        await manufacturingNotificationService.sendMoCancelled(
            `MO-${orderId}`,
            cancellationData.product_name || 'Unknown Product',
            cancellationData.reason || 'No reason provided'
        );

        return {
            success: true,
            data: {
                id: orderId,
                status: 'cancelled',
                cancelled_at: new Date().toISOString(),
                ...cancellationData
            }
        };
    }

    async getProductionAnalytics(dateRange: any = {}): Promise<ServiceResponse> {
        return {
            success: true,
            data: {
                totalOrders: 156,
                completedOrders: 128,
                pendingOrders: 28,
                completionRate: '82.05',
                onTimeDeliveryRate: '94.53',
                averageCompletionTime: 5
            }
        };
    }

    // Work Orders
    async createWorkOrder(workOrderData: any, userId: string): Promise<ServiceResponse> {
        return {
            success: true,
            data: {
                id: Math.random().toString(36).substr(2, 9),
                ...workOrderData,
                status: 'pending',
                created_by: userId,
                created_at: new Date().toISOString()
            }
        };
    }

    async getWorkOrdersForOperator(operatorId: string): Promise<ServiceResponse> {
        return {
            success: true,
            data: [
                {
                    id: 'wo-1',
                    manufacturing_order_id: 'mo-1',
                    operation_name: 'Assembly',
                    assigned_to: operatorId,
                    status: 'pending',
                    estimated_duration: 120,
                    created_at: '2025-09-20T10:00:00Z',
                    manufacturing_orders: {
                        id: 'mo-1',
                        quantity: 100,
                        priority: 'high',
                        deadline: '2025-10-01',
                        products: { name: 'Widget A', sku: 'WA-001' }
                    }
                }
            ]
        };
    }

    async updateWorkOrderStatus(workOrderId: string, status: string, userId: string, timeLog?: any): Promise<ServiceResponse> {
        return {
            success: true,
            data: {
                id: workOrderId,
                status,
                updated_by: userId,
                updated_at: new Date().toISOString(),
                ...(status === 'in_progress' && { started_at: new Date().toISOString() }),
                ...(status === 'completed' && { completed_at: new Date().toISOString() }),
                ...(timeLog && { actual_duration: timeLog.duration })
            }
        };
    }

    async getWorkOrderAnalytics(operatorId?: string): Promise<ServiceResponse> {
        return {
            success: true,
            data: {
                totalWorkOrders: 45,
                completedWorkOrders: 38,
                pendingWorkOrders: 5,
                inProgressWorkOrders: 2,
                averageCompletionTime: 3.2
            }
        };
    }

    // BOM Management
    async createBOM(bomData: any, userId: string): Promise<ServiceResponse> {
        return {
            success: true,
            data: {
                id: Math.random().toString(36).substr(2, 9),
                ...bomData,
                created_by: userId,
                created_at: new Date().toISOString()
            }
        };
    }

    async getBOMByProduct(productId: string): Promise<ServiceResponse> {
        return {
            success: true,
            data: [
                {
                    id: 'bom-1',
                    product_id: productId,
                    component_id: 'comp-1',
                    quantity_required: 2,
                    unit: 'pieces',
                    products: { name: 'Component A', sku: 'CA-001', unit_price: 15.50 },
                    main_product: { name: 'Widget A', sku: 'WA-001' }
                },
                {
                    id: 'bom-2',
                    product_id: productId,
                    component_id: 'comp-2',
                    quantity_required: 1,
                    unit: 'pieces',
                    products: { name: 'Component B', sku: 'CB-002', unit_price: 25.00 },
                    main_product: { name: 'Widget A', sku: 'WA-001' }
                }
            ]
        };
    }

    async updateBOM(bomId: string, updates: any, userId: string): Promise<ServiceResponse> {
        return {
            success: true,
            data: {
                id: bomId,
                ...updates,
                updated_by: userId,
                updated_at: new Date().toISOString()
            }
        };
    }

    // Quality Control
    async createQualityInspection(inspectionData: any, userId: string): Promise<ServiceResponse> {
        return {
            success: true,
            data: {
                id: Math.random().toString(36).substr(2, 9),
                ...inspectionData,
                status: 'pending',
                created_by: userId,
                created_at: new Date().toISOString()
            }
        };
    }

    async updateQualityInspection(inspectionId: string, result: string, notes: string, userId: string): Promise<ServiceResponse> {
        return {
            success: true,
            data: {
                id: inspectionId,
                result,
                notes,
                status: 'completed',
                completed_at: new Date().toISOString(),
                updated_by: userId,
                updated_at: new Date().toISOString()
            }
        };
    }

    async getQualityInspections(filters: any = {}): Promise<ServiceResponse> {
        return {
            success: true,
            data: [
                {
                    id: 'qi-1',
                    manufacturing_order_id: 'mo-1',
                    inspector_id: 'user-1',
                    inspection_type: 'visual',
                    status: 'completed',
                    result: 'passed',
                    notes: 'All quality checks passed',
                    created_at: '2025-09-20T15:00:00Z',
                    manufacturing_orders: {
                        id: 'mo-1',
                        quantity: 100,
                        products: { name: 'Widget A', sku: 'WA-001' }
                    },
                    inspector: {
                        first_name: 'John',
                        last_name: 'Doe',
                        email: 'john.doe@example.com'
                    }
                }
            ]
        };
    }
}

export default ManufacturingService;