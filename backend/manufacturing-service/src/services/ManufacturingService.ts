// Manufacturing Service with Real Data for Frontend Integration

export interface ServiceResponse<T = any> {
    success: boolean;
    data?: T;
    error?: string;
    message?: string;
}

// Product Interface matching frontend expectations
interface Product {
    id: string;
    productCode: string;
    productName: string;
    productType: 'finished' | 'component';
    unitCost: number;
    onHand: number;
    minStockLevel: number;
    canBeManufactured: boolean;
}

// Manufacturing Order Interface matching frontend
interface ManufacturingOrder {
    id: string;
    moNumber: string;
    finishedProductId: string;
    finishedProductName: string;
    quantity: number;
    unit: string;
    scheduleDate: string;
    assignee: string;
    status: 'draft' | 'confirmed' | 'in_progress' | 'done' | 'cancelled';
    priority: 'low' | 'medium' | 'high' | 'urgent';
    componentStatus: 'available' | 'not_available' | 'partial';
    createdDate: string;
    updatedDate: string;
}

// BOM Interface matching frontend
interface BOM {
    id: string;
    productId: string;
    productName: string;
    lines: BOMLine[];
}

interface BOMLine {
    id: string;
    productId: string;
    quantity: number;
    unit: string;
}

// Work Center Interface
interface WorkCenter {
    id: string;
    code: string;
    name: string;
    costPerHour: number;
    capacityPerHour: number;
    currentUtilization: number;
    status: 'active' | 'maintenance' | 'idle';
}

// Operator Interface
interface Operator {
    id: string;
    operatorCode: string;
    fullName: string;
    email: string;
    skills: string[];
    currentWorkload: number; // percentage 0-100
    maxCapacity: number; // orders they can handle simultaneously
    status: 'available' | 'busy' | 'offline';
    assignedOrders: string[]; // array of order IDs
    shift: 'morning' | 'afternoon' | 'night';
    experience: 'junior' | 'senior' | 'expert';
}

// Work Order Interface
interface WorkOrder {
    id: string;
    workOrderNumber: string;
    manufacturingOrderId: string;
    operatorId: string;
    operatorName: string;
    operation: string;
    workCenter: string;
    status: 'pending' | 'in_progress' | 'paused' | 'completed' | 'cancelled';
    plannedDuration: string; // in format "2h 30m"
    actualDuration?: string;
    startTime?: string;
    endTime?: string;
    priority: 'low' | 'medium' | 'high' | 'urgent';
    createdDate: string;
    updatedDate: string;
}

// Work Order Interface
interface WorkOrder {
    id: string;
    workOrderNumber: string;
    manufacturingOrderId: string;
    operatorId: string;
    operatorName: string;
    operation: string;
    workCenter: string;
    status: 'pending' | 'in_progress' | 'paused' | 'completed' | 'cancelled';
    plannedDuration: string; // in format "2h 30m"
    actualDuration?: string;
    startTime?: string;
    endTime?: string;
    priority: 'low' | 'medium' | 'high' | 'urgent';
    createdDate: string;
    updatedDate: string;
}

class ManufacturingService {
    private products: Product[] = [
        {
            id: '1',
            productCode: 'DT001',
            productName: 'Dining Table',
            productType: 'finished',
            unitCost: 250.00,
            onHand: 5,
            minStockLevel: 2,
            canBeManufactured: true
        },
        {
            id: '2',
            productCode: 'CH001',
            productName: 'Chair',
            productType: 'finished',
            unitCost: 100.00,
            onHand: 8,
            minStockLevel: 4,
            canBeManufactured: true
        },
        {
            id: '3',
            productCode: 'WD001',
            productName: 'Wood Panel',
            productType: 'component',
            unitCost: 20.00,
            onHand: 50,
            minStockLevel: 10,
            canBeManufactured: false
        },
        {
            id: '4',
            productCode: 'SC001',
            productName: 'Screws',
            productType: 'component',
            unitCost: 0.50,
            onHand: 500,
            minStockLevel: 100,
            canBeManufactured: false
        },
        {
            id: '5',
            productCode: 'GL001',
            productName: 'Wood Glue',
            productType: 'component',
            unitCost: 15.00,
            onHand: 25,
            minStockLevel: 5,
            canBeManufactured: false
        },
        {
            id: '6',
            productCode: 'CF001',
            productName: 'Coffee Table',
            productType: 'finished',
            unitCost: 180.00,
            onHand: 3,
            minStockLevel: 2,
            canBeManufactured: true
        },
        {
            id: '7',
            productCode: 'BK001',
            productName: 'Bookshelf',
            productType: 'finished',
            unitCost: 320.00,
            onHand: 2,
            minStockLevel: 1,
            canBeManufactured: true
        }
    ];

    private manufacturingOrders: ManufacturingOrder[] = [
        {
            id: '1',
            moNumber: 'MO001',
            finishedProductId: '1',
            finishedProductName: 'Dining Table',
            quantity: 10,
            unit: 'pcs',
            scheduleDate: '2025-09-25',
            assignee: 'John Doe',
            status: 'confirmed',
            priority: 'high',
            componentStatus: 'available',
            createdDate: '2025-09-21',
            updatedDate: '2025-09-21'
        },
        {
            id: '2',
            moNumber: 'MO002',
            finishedProductId: '2',
            finishedProductName: 'Chair',
            quantity: 20,
            unit: 'pcs',
            scheduleDate: '2025-09-26',
            assignee: 'Jane Smith',
            status: 'in_progress',
            priority: 'medium',
            componentStatus: 'available',
            createdDate: '2025-09-20',
            updatedDate: '2025-09-21'
        },
        {
            id: '3',
            moNumber: 'MO003',
            finishedProductId: '6',
            finishedProductName: 'Coffee Table',
            quantity: 5,
            unit: 'pcs',
            scheduleDate: '2025-09-27',
            assignee: 'Mike Johnson',
            status: 'draft',
            priority: 'low',
            componentStatus: 'partial',
            createdDate: '2025-09-21',
            updatedDate: '2025-09-21'
        },
        {
            id: '4',
            moNumber: 'MO004',
            finishedProductId: '7',
            finishedProductName: 'Bookshelf',
            quantity: 3,
            unit: 'pcs',
            scheduleDate: '2025-09-24',
            assignee: 'Sarah Wilson',
            status: 'done',
            priority: 'urgent',
            componentStatus: 'available',
            createdDate: '2025-09-19',
            updatedDate: '2025-09-21'
        }
    ];

    private operators: Operator[] = [
        {
            id: '1',
            operatorCode: 'OP001',
            fullName: 'John Doe',
            email: 'john.doe@manufacturing.com',
            skills: ['Assembly', 'Welding', 'Quality Control'],
            currentWorkload: 75,
            maxCapacity: 3,
            status: 'busy',
            assignedOrders: ['1'],
            shift: 'morning',
            experience: 'senior'
        },
        {
            id: '2',
            operatorCode: 'OP002',
            fullName: 'Jane Smith',
            email: 'jane.smith@manufacturing.com',
            skills: ['Cutting', 'Assembly', 'Packaging'],
            currentWorkload: 50,
            maxCapacity: 4,
            status: 'available',
            assignedOrders: ['2'],
            shift: 'morning',
            experience: 'expert'
        },
        {
            id: '3',
            operatorCode: 'OP003',
            fullName: 'Mike Johnson',
            email: 'mike.johnson@manufacturing.com',
            skills: ['Assembly', 'Testing'],
            currentWorkload: 25,
            maxCapacity: 2,
            status: 'available',
            assignedOrders: ['3'],
            shift: 'afternoon',
            experience: 'junior'
        },
        {
            id: '4',
            operatorCode: 'OP004',
            fullName: 'Sarah Wilson',
            email: 'sarah.wilson@manufacturing.com',
            skills: ['Welding', 'Quality Control', 'Assembly'],
            currentWorkload: 0,
            maxCapacity: 3,
            status: 'available',
            assignedOrders: [],
            shift: 'morning',
            experience: 'senior'
        },
        {
            id: '5',
            operatorCode: 'OP005',
            fullName: 'David Brown',
            email: 'david.brown@manufacturing.com',
            skills: ['Cutting', 'Assembly'],
            currentWorkload: 100,
            maxCapacity: 2,
            status: 'busy',
            assignedOrders: [],
            shift: 'night',
            experience: 'junior'
        }
    ];

    private workOrders: WorkOrder[] = [
        {
            id: '1',
            workOrderNumber: 'WO-000001',
            manufacturingOrderId: '3',
            operatorId: '3',
            operatorName: 'Mike Johnson',
            operation: 'Cut Wood',
            workCenter: 'Cutting Station',
            status: 'pending',
            plannedDuration: '2h 0m',
            priority: 'medium',
            createdDate: '2025-09-21',
            updatedDate: '2025-09-21'
        },
        {
            id: '2',
            workOrderNumber: 'WO-000002',
            manufacturingOrderId: '3',
            operatorId: '3',
            operatorName: 'Mike Johnson',
            operation: 'Assembly',
            workCenter: 'Assembly Station 1',
            status: 'in_progress',
            plannedDuration: '1h 30m',
            actualDuration: '1h 35m',
            startTime: '2025-09-21T08:00:00Z',
            priority: 'medium',
            createdDate: '2025-09-20',
            updatedDate: '2025-09-21'
        },
        {
            id: '3',
            workOrderNumber: 'WO-000003',
            manufacturingOrderId: '1',
            operatorId: '1',
            operatorName: 'John Doe',
            operation: 'Quality Control',
            workCenter: 'Quality Control Station',
            status: 'completed',
            plannedDuration: '45m',
            actualDuration: '40m',
            startTime: '2025-09-20T14:00:00Z',
            endTime: '2025-09-20T14:40:00Z',
            priority: 'high',
            createdDate: '2025-09-20',
            updatedDate: '2025-09-20'
        },
        {
            id: '4',
            workOrderNumber: 'WO-000004',
            manufacturingOrderId: '2',
            operatorId: '2',
            operatorName: 'Jane Smith',
            operation: 'Packaging',
            workCenter: 'Packaging Line',
            status: 'pending',
            plannedDuration: '30m',
            priority: 'low',
            createdDate: '2025-09-21',
            updatedDate: '2025-09-21'
        }
    ];

    private boms: BOM[] = [
        {
            id: '1',
            productId: '1',
            productName: 'Dining Table',
            lines: [
                { id: '1', productId: '3', quantity: 4, unit: 'pcs' },
                { id: '2', productId: '4', quantity: 8, unit: 'pcs' },
                { id: '3', productId: '5', quantity: 1, unit: 'bottle' }
            ]
        },
        {
            id: '2',
            productId: '2',
            productName: 'Chair',
            lines: [
                { id: '4', productId: '3', quantity: 2, unit: 'pcs' },
                { id: '5', productId: '4', quantity: 4, unit: 'pcs' },
                { id: '6', productId: '5', quantity: 0.5, unit: 'bottle' }
            ]
        },
        {
            id: '3',
            productId: '6',
            productName: 'Coffee Table',
            lines: [
                { id: '7', productId: '3', quantity: 3, unit: 'pcs' },
                { id: '8', productId: '4', quantity: 6, unit: 'pcs' },
                { id: '9', productId: '5', quantity: 0.8, unit: 'bottle' }
            ]
        },
        {
            id: '4',
            productId: '7',
            productName: 'Bookshelf',
            lines: [
                { id: '10', productId: '3', quantity: 8, unit: 'pcs' },
                { id: '11', productId: '4', quantity: 16, unit: 'pcs' },
                { id: '12', productId: '5', quantity: 1.5, unit: 'bottle' }
            ]
        }
    ];

    private workCenters: WorkCenter[] = [
        {
            id: '1',
            code: 'WC001',
            name: 'Assembly Line 1',
            costPerHour: 50.00,
            capacityPerHour: 10,
            currentUtilization: 75,
            status: 'active'
        },
        {
            id: '2',
            code: 'WC002',
            name: 'Assembly Line 2',
            costPerHour: 55.00,
            capacityPerHour: 8,
            currentUtilization: 60,
            status: 'active'
        },
        {
            id: '3',
            code: 'WC003',
            name: 'Quality Control Station',
            costPerHour: 40.00,
            capacityPerHour: 15,
            currentUtilization: 45,
            status: 'active'
        },
        {
            id: '4',
            code: 'WC004',
            name: 'Packaging Line',
            costPerHour: 35.00,
            capacityPerHour: 20,
            currentUtilization: 0,
            status: 'maintenance'
        },
        {
            id: '5',
            code: 'WC005',
            name: 'Wood Processing Center',
            costPerHour: 65.00,
            capacityPerHour: 5,
            currentUtilization: 90,
            status: 'active'
        }
    ];

    // Create Manufacturing Order
    async createManufacturingOrder(orderData: any, userId: string): Promise<ServiceResponse> {
        try {
            const newOrder: ManufacturingOrder = {
                id: (this.manufacturingOrders.length + 1).toString(),
                moNumber: `MO${String(this.manufacturingOrders.length + 1).padStart(3, '0')}`,
                finishedProductId: orderData.finishedProductId,
                finishedProductName: orderData.finishedProductName,
                quantity: orderData.quantity,
                unit: orderData.unit || 'pcs',
                scheduleDate: orderData.scheduleDate,
                assignee: orderData.assignee,
                status: 'draft',
                priority: orderData.priority || 'medium',
                componentStatus: 'not_available',
                createdDate: new Date().toISOString().split('T')[0],
                updatedDate: new Date().toISOString().split('T')[0]
            };

            this.manufacturingOrders.push(newOrder);

            return {
                success: true,
                data: newOrder,
                message: 'Manufacturing order created successfully'
            };
        } catch (error) {
            return {
                success: false,
                error: 'Failed to create manufacturing order',
                message: error instanceof Error ? error.message : 'Unknown error'
            };
        }
    }

    // Get Manufacturing Orders
    async getManufacturingOrders(filters: any = {}): Promise<ServiceResponse> {
        try {
            let orders = [...this.manufacturingOrders];

            if (filters.status) {
                orders = orders.filter(order => order.status === filters.status);
            }
            if (filters.priority) {
                orders = orders.filter(order => order.priority === filters.priority);
            }

            return {
                success: true,
                data: orders,
                message: 'Manufacturing orders retrieved successfully'
            };
        } catch (error) {
            return {
                success: false,
                error: 'Failed to retrieve manufacturing orders',
                message: error instanceof Error ? error.message : 'Unknown error'
            };
        }
    }

    // Update Manufacturing Order
    async updateManufacturingOrder(id: string, updates: any, userId: string): Promise<ServiceResponse> {
        try {
            const orderIndex = this.manufacturingOrders.findIndex(order => order.id === id);
            if (orderIndex === -1) {
                return {
                    success: false,
                    error: 'Manufacturing order not found',
                    message: `Order with ID ${id} does not exist`
                };
            }

            this.manufacturingOrders[orderIndex] = {
                ...this.manufacturingOrders[orderIndex],
                ...updates,
                updatedDate: new Date().toISOString().split('T')[0]
            };

            return {
                success: true,
                data: this.manufacturingOrders[orderIndex],
                message: 'Manufacturing order updated successfully'
            };
        } catch (error) {
            return {
                success: false,
                error: 'Failed to update manufacturing order',
                message: error instanceof Error ? error.message : 'Unknown error'
            };
        }
    }

    // Delete Manufacturing Order
    async deleteManufacturingOrder(id: string): Promise<ServiceResponse> {
        try {
            const orderIndex = this.manufacturingOrders.findIndex(order => order.id === id);
            if (orderIndex === -1) {
                return {
                    success: false,
                    error: 'Manufacturing order not found',
                    message: `Order with ID ${id} does not exist`
                };
            }

            this.manufacturingOrders.splice(orderIndex, 1);

            return {
                success: true,
                message: 'Manufacturing order deleted successfully'
            };
        } catch (error) {
            return {
                success: false,
                error: 'Failed to delete manufacturing order',
                message: error instanceof Error ? error.message : 'Unknown error'
            };
        }
    }

    // Get Products
    async getProducts(): Promise<ServiceResponse> {
        try {
            return {
                success: true,
                data: this.products,
                message: 'Products retrieved successfully'
            };
        } catch (error) {
            return {
                success: false,
                error: 'Failed to retrieve products',
                message: error instanceof Error ? error.message : 'Unknown error'
            };
        }
    }

    // Get Available Operators
    async getOperators(): Promise<ServiceResponse> {
        try {
            return {
                success: true,
                data: this.operators,
                message: 'Operators retrieved successfully'
            };
        } catch (error) {
            return {
                success: false,
                error: 'Failed to retrieve operators',
                message: error instanceof Error ? error.message : 'Unknown error'
            };
        }
    }

    // Get Available Operators Only
    async getAvailableOperators(): Promise<ServiceResponse> {
        try {
            const availableOperators = this.operators.filter(operator => 
                operator.status === 'available' && 
                operator.assignedOrders.length < operator.maxCapacity
            );
            
            return {
                success: true,
                data: availableOperators,
                message: 'Available operators retrieved successfully'
            };
        } catch (error) {
            return {
                success: false,
                error: 'Failed to retrieve available operators',
                message: error instanceof Error ? error.message : 'Unknown error'
            };
        }
    }

    // Get BOMs
    async getBOMs(): Promise<ServiceResponse> {
        try {
            return {
                success: true,
                data: this.boms,
                message: 'BOMs retrieved successfully'
            };
        } catch (error) {
            return {
                success: false,
                error: 'Failed to retrieve BOMs',
                message: error instanceof Error ? error.message : 'Unknown error'
            };
        }
    }

    // Get Work Centers
    async getWorkCenters(): Promise<ServiceResponse> {
        try {
            return {
                success: true,
                data: this.workCenters,
                message: 'Work centers retrieved successfully'
            };
        } catch (error) {
            return {
                success: false,
                error: 'Failed to retrieve work centers',
                message: error instanceof Error ? error.message : 'Unknown error'
            };
        }
    }

    // Get Production Analytics
    async getProductionAnalytics(): Promise<ServiceResponse> {
        try {
            const totalOrders = this.manufacturingOrders.length;
            const completedOrders = this.manufacturingOrders.filter(order => order.status === 'done').length;
            const inProgressOrders = this.manufacturingOrders.filter(order => order.status === 'in_progress').length;
            const completionRate = totalOrders > 0 ? (completedOrders / totalOrders) * 100 : 0;

            const analytics = {
                totalOrders,
                completedOrders,
                inProgressOrders,
                completionRate: Math.round(completionRate * 100) / 100,
                totalWorkCenters: this.workCenters.length,
                activeWorkCenters: this.workCenters.filter(wc => wc.status === 'active').length,
                averageUtilization: this.workCenters.reduce((sum, wc) => sum + wc.currentUtilization, 0) / this.workCenters.length
            };

            return {
                success: true,
                data: analytics,
                message: 'Production analytics retrieved successfully'
            };
        } catch (error) {
            return {
                success: false,
                error: 'Failed to retrieve analytics',
                message: error instanceof Error ? error.message : 'Unknown error'
            };
        }
    }

    // Get Work Orders for a specific operator
    async getOperatorWorkOrders(operatorId: string): Promise<ServiceResponse> {
        try {
            const operatorWorkOrders = this.workOrders.filter(wo => wo.operatorId === operatorId);
            
            return {
                success: true,
                data: operatorWorkOrders,
                message: `Work orders for operator ${operatorId} retrieved successfully`
            };
        } catch (error) {
            return {
                success: false,
                error: 'Failed to retrieve operator work orders',
                message: error instanceof Error ? error.message : 'Unknown error'
            };
        }
    }

    // Get all work orders
    async getAllWorkOrders(): Promise<ServiceResponse> {
        try {
            return {
                success: true,
                data: this.workOrders,
                message: 'All work orders retrieved successfully'
            };
        } catch (error) {
            return {
                success: false,
                error: 'Failed to retrieve work orders',
                message: error instanceof Error ? error.message : 'Unknown error'
            };
        }
    }

    // Update work order status
    async updateWorkOrderStatus(workOrderId: string, status: string, operatorId: string): Promise<ServiceResponse> {
        try {
            const workOrderIndex = this.workOrders.findIndex(wo => wo.id === workOrderId);
            
            if (workOrderIndex === -1) {
                return {
                    success: false,
                    error: 'Work order not found',
                    message: `Work order with ID ${workOrderId} does not exist`
                };
            }

            // Check if operator owns this work order
            if (this.workOrders[workOrderIndex].operatorId !== operatorId) {
                return {
                    success: false,
                    error: 'Unauthorized',
                    message: 'You can only update your own work orders'
                };
            }

            const currentTime = new Date().toISOString();
            this.workOrders[workOrderIndex].status = status as any;
            this.workOrders[workOrderIndex].updatedDate = currentTime.split('T')[0];

            // Set start/end times based on status
            if (status === 'in_progress' && !this.workOrders[workOrderIndex].startTime) {
                this.workOrders[workOrderIndex].startTime = currentTime;
            } else if (status === 'completed' && !this.workOrders[workOrderIndex].endTime) {
                this.workOrders[workOrderIndex].endTime = currentTime;
                
                // Calculate actual duration if both start and end times exist
                if (this.workOrders[workOrderIndex].startTime) {
                    const start = new Date(this.workOrders[workOrderIndex].startTime!);
                    const end = new Date(currentTime);
                    const durationMs = end.getTime() - start.getTime();
                    const hours = Math.floor(durationMs / (1000 * 60 * 60));
                    const minutes = Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60));
                    this.workOrders[workOrderIndex].actualDuration = `${hours}h ${minutes}m`;
                }
            }

            return {
                success: true,
                data: this.workOrders[workOrderIndex],
                message: 'Work order status updated successfully'
            };
        } catch (error) {
            return {
                success: false,
                error: 'Failed to update work order status',
                message: error instanceof Error ? error.message : 'Unknown error'
            };
        }
    }
}

export default ManufacturingService;