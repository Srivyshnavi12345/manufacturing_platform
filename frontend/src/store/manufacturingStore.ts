import { create } from 'zustand';

// API Configuration
const API_BASE_URL = 'http://localhost:3002/api/manufacturing';
const USE_DUMMY_DATA = false; // Set to false to use real API

// Dynamic import to avoid circular dependency
const getAuthToken = () => {
  try {
    const authStore = localStorage.getItem('auth-storage');
    if (authStore) {
      const parsed = JSON.parse(authStore);
      return parsed?.state?.token || null;
    }
  } catch (error) {
    console.warn('Failed to get auth token:', error);
  }
  return null;
};

// API Helper function with token management
const apiCall = async (endpoint: string, options: RequestInit = {}, requiresAuth = true) => {
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...options.headers as Record<string, string>,
    };

    // Add auth token if required
    if (requiresAuth) {
      // Get token from auth store
      const token = getAuthToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers,
      ...options,
    });

    const data = await response.json();
    
    if (!response.ok) {
      return { success: false, error: data.message || data.error || 'An error occurred' };
    }
    
    return { success: true, data };
  } catch (error) {
    console.error('API Error:', error);
    return { success: false, error: 'Network error. Please check if the server is running.' };
  }
};

export interface Product {
  id: string;
  productCode: string;
  productName: string;
  productType: 'finished' | 'component';
  unitCost: number;
  onHand: number;
  minStockLevel: number;
  canBeManufactured: boolean;
}

export interface BOMLine {
  id: string;
  productId: string;
  quantity: number;
  unit: string;
}

export interface BOM {
  id: string;
  productId: string;
  productName: string;
  lines: BOMLine[];
}

export interface WorkCenter {
  id: string;
  code: string;
  name: string;
  costPerHour: number;
  capacityPerHour: number;
  currentUtilization: number;
  status: 'active' | 'maintenance' | 'idle';
}

export interface ManufacturingOrder {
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

export interface WorkOrder {
  id: string;
  workOrderNumber: string;
  manufacturingOrderId: string;
  operatorId: string;
  operatorName: string;
  operation: string;
  workCenter: string;
  status: 'pending' | 'in_progress' | 'paused' | 'completed' | 'cancelled';
  plannedDuration: string;
  actualDuration?: string;
  startTime?: string;
  endTime?: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  createdDate: string;
  updatedDate: string;
}

export interface Operator {
  id: string;
  operatorCode: string;
  fullName: string;
  email: string;
  skills: string[];
  currentWorkload: number;
  maxCapacity: number;
  status: 'available' | 'busy' | 'offline';
  assignedOrders: string[];
  shift: 'morning' | 'afternoon' | 'night';
  experience: 'junior' | 'senior' | 'expert';
}

export interface StockTransaction {
  id: string;
  date: string;
  productId: string;
  productName: string;
  type: 'in' | 'out';
  quantity: number;
  unit: string;
  reference: string;
  runningBalance: number;
}

interface ManufacturingState {
  products: Product[];
  boms: BOM[];
  workCenters: WorkCenter[];
  operators: Operator[];
  manufacturingOrders: ManufacturingOrder[];
  workOrders: WorkOrder[];
  stockTransactions: StockTransaction[];
  isLoading: boolean;
  error: string | null;
  
  // API Actions
  fetchDashboardData: () => Promise<void>;
  fetchManufacturingOrders: () => Promise<void>;
  createManufacturingOrder: (order: Omit<ManufacturingOrder, 'id' | 'moNumber' | 'createdDate' | 'updatedDate'>) => Promise<void>;
  updateManufacturingOrderStatus: (id: string, status: string) => Promise<void>;
  fetchWorkOrders: () => Promise<void>;
  fetchBOMs: () => Promise<void>;
  fetchProducts: () => Promise<void>;
  fetchWorkCenters: () => Promise<void>;
  fetchOperators: () => Promise<void>;
  fetchAvailableOperators: () => Promise<void>;
  fetchOperatorWorkOrders: (operatorId: string) => Promise<void>;
  updateWorkOrderStatusAPI: (workOrderId: string, status: string, operatorId: string) => Promise<{success: boolean; error?: string}>;
  
  // Legacy Actions (for compatibility)
  addManufacturingOrder: (order: Omit<ManufacturingOrder, 'id' | 'moNumber' | 'createdDate' | 'updatedDate'>) => void;
  updateManufacturingOrder: (id: string, updates: Partial<ManufacturingOrder>) => void;
  deleteManufacturingOrder: (id: string) => void;
  updateWorkOrderStatus: (id: string, status: WorkOrder['status']) => void;
  addStockTransaction: (transaction: Omit<StockTransaction, 'id' | 'runningBalance'>) => void;
  updateWorkCenter: (id: string, updates: Partial<WorkCenter>) => void;
  createWorkCenter: (workCenter: Omit<WorkCenter, 'id'>) => Promise<void>;
  
  // BOM Actions
  createBOM: (bom: { productId: string; lines: Omit<BOMLine, 'id'>[] }) => void;
  updateBOM: (id: string, updates: { productId?: string; lines?: Omit<BOMLine, 'id'>[] }) => void;
  deleteBOM: (id: string) => void;
}

// Mock data
const mockProducts: Product[] = [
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
    onHand: 1000,
    minStockLevel: 200,
    canBeManufactured: false
  },
  {
    id: '2',
    productCode: 'DR001',
    productName: 'Drawer',
    productType: 'finished',
    unitCost: 45.00,
    onHand: 12,
    minStockLevel: 5,
    canBeManufactured: true
  },
  {
    id: '3',
    productCode: 'WD001',
    productName: 'Wood Plank',
    productType: 'component',
    unitCost: 15.00,
    onHand: 100,
    minStockLevel: 20,
    canBeManufactured: false
  },
  {
    id: '4',
    productCode: 'SC001',
    productName: 'Screws',
    productType: 'component',
    unitCost: 0.10,
    onHand: 500,
    minStockLevel: 100,
    canBeManufactured: false
  }
];

const mockBOMs: BOM[] = [
  {
    id: 'BOM-00001',
    productId: '1',
    productName: 'Dining Table',
    lines: [
      { id: '1', productId: '3', quantity: 4, unit: 'pcs' },
      { id: '2', productId: '4', quantity: 16, unit: 'pcs' }
    ]
  },
  {
    id: 'BOM-00002',
    productId: '2',
    productName: 'Chair',
    lines: [
      { id: '3', productId: '3', quantity: 2, unit: 'pcs' },
      { id: '4', productId: '4', quantity: 12, unit: 'pcs' }
    ]
  }
];

const mockWorkCenters: WorkCenter[] = [
  {
    id: '1',
    code: 'WC001',
    name: 'Assembly Station 1',
    costPerHour: 25.00,
    capacityPerHour: 2,
    currentUtilization: 75,
    status: 'active'
  },
  {
    id: '2',
    code: 'WC002',
    name: 'Cutting Station',
    costPerHour: 30.00,
    capacityPerHour: 4,
    currentUtilization: 60,
    status: 'active'
  },
  {
    id: '3',
    code: 'WC003',
    name: 'Finishing Station',
    costPerHour: 20.00,
    capacityPerHour: 3,
    currentUtilization: 45,
    status: 'maintenance'
  }
];

const mockManufacturingOrders: ManufacturingOrder[] = [
  {
    id: '1',
    moNumber: 'MO-000001',
    finishedProductId: '1',
    finishedProductName: 'Dining Table',
    quantity: 5,
    unit: 'Units',
    scheduleDate: '2024-01-15',
    assignee: 'Sarah Williams',
    status: 'confirmed',
    priority: 'high',
    componentStatus: 'not_available',
    createdDate: '2024-01-10',
    updatedDate: '2024-01-10'
  },
  {
    id: '2',
    moNumber: 'MO-000002',
    finishedProductId: '2',
    finishedProductName: 'Drawer',
    quantity: 10,
    unit: 'Units',
    scheduleDate: '2024-01-20',
    assignee: 'Mike Chen',
    status: 'in_progress',
    priority: 'medium',
    componentStatus: 'available',
    createdDate: '2024-01-12',
    updatedDate: '2024-01-13'
  }
];

const mockWorkOrders: WorkOrder[] = [
  {
    id: '1',
    workOrderNumber: 'WO-000001',
    manufacturingOrderId: '1',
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
    manufacturingOrderId: '2',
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
  }
];

const mockStockTransactions: StockTransaction[] = [
  {
    id: '1',
    date: '2024-01-10',
    productId: '3',
    productName: 'Wood Plank',
    type: 'in',
    quantity: 50,
    unit: 'pcs',
    reference: 'PO-001',
    runningBalance: 150
  },
  {
    id: '2',
    date: '2024-01-12',
    productId: '3',
    productName: 'Wood Plank',
    type: 'out',
    quantity: 20,
    unit: 'pcs',
    reference: 'MO-000002',
    runningBalance: 130
  }
];

export const useManufacturingStore = create<ManufacturingState>((set, get) => ({
  products: mockProducts,
  boms: mockBOMs,
  workCenters: mockWorkCenters,
  operators: [], // Will be populated from API
  manufacturingOrders: mockManufacturingOrders,
  workOrders: mockWorkOrders,
  stockTransactions: mockStockTransactions,
  isLoading: true,
  error: null,

  // API Methods
  fetchDashboardData: async () => {
    set({ isLoading: true, error: null });
    
    // DUMMY DATA MODE - for testing frontend flows
    if (USE_DUMMY_DATA) {
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 300));
      
      console.log('🎭 USING DUMMY DASHBOARD DATA');
      set({ isLoading: false });
      return;
    }
    
    // REAL API MODE
    try {
      const result = await apiCall('/analytics');
      if (result.success) {
        // Update dashboard data
        console.log('Dashboard data:', result.data);
        set({ isLoading: false });
      } else {
        set({ error: result.error, isLoading: false });
      }
    } catch (error) {
      set({ error: 'Failed to fetch dashboard data', isLoading: false });
    }
  },

  fetchManufacturingOrders: async () => {
    set({ isLoading: true, error: null });
    
    // DUMMY DATA MODE - for testing frontend flows
    if (USE_DUMMY_DATA) {
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 500));
      
      console.log('🎭 USING DUMMY MANUFACTURING ORDERS DATA');
      set({ 
        manufacturingOrders: mockManufacturingOrders, 
        isLoading: false 
      });
      return;
    }
    
    // REAL API MODE
    try {
      const result = await apiCall('/orders');
      console.log('🔍 Raw API Response for orders:', result);
      
      // Handle nested response structure: {success: true, data: {success: true, data: []}}
      const ordersData = result.success && result.data && result.data.success && result.data.data && result.data.data.data
        ? result.data.data.data 
        : [];
      
      console.log('📦 Orders data from API:', ordersData);
      
      if (Array.isArray(ordersData)) {
        // Transform backend data to frontend format
        const orders = ordersData.map((order: any) => ({
          id: order.id,
          moNumber: order.moNumber || `MO-${order.id.slice(-6)}`,
          finishedProductId: order.finishedProductId,
          finishedProductName: order.finishedProductName || 'Unknown Product',
          quantity: order.quantity,
          unit: order.unit || 'pcs',
          scheduleDate: order.scheduleDate,
          assignee: order.assignee || 'Unassigned',
          status: order.status || 'draft',
          priority: order.priority || 'medium',
          componentStatus: order.componentStatus || 'available',
          createdDate: order.createdDate || order.createdAt,
          updatedDate: order.updatedDate || order.updatedAt
        }));
        
        console.log('✨ Transformed orders:', orders);
        set({ manufacturingOrders: orders, isLoading: false });
      } else {
        console.error('❌ API response structure issue - not an array:', ordersData);
        set({ error: 'Invalid response structure - data is not an array', isLoading: false });
      }
    } catch (error) {
      console.error('❌ API call failed:', error);
      set({ error: 'Failed to fetch manufacturing orders', isLoading: false });
    }
  },

  createManufacturingOrder: async (orderData) => {
    set({ isLoading: true, error: null });
    try {
      const result = await apiCall('/orders', {
        method: 'POST',
        body: JSON.stringify({
          productId: orderData.finishedProductId,
          quantityToProduce: orderData.quantity,
          priority: orderData.priority,
          dueDate: orderData.scheduleDate
        })
      });
      
      if (result.success) {
        // Refresh orders list
        get().fetchManufacturingOrders();
      } else {
        set({ error: result.error, isLoading: false });
      }
    } catch (error) {
      set({ error: 'Failed to create manufacturing order', isLoading: false });
    }
  },

  updateManufacturingOrderStatus: async (id, status) => {
    set({ isLoading: true, error: null });
    try {
      const result = await apiCall(`/orders/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status })
      });
      
      if (result.success) {
        // Refresh orders list
        get().fetchManufacturingOrders();
      } else {
        set({ error: result.error, isLoading: false });
      }
    } catch (error) {
      set({ error: 'Failed to update order status', isLoading: false });
    }
  },

  fetchWorkOrders: async () => {
    set({ isLoading: true, error: null });
    try {
      const result = await apiCall('/work-orders/my-tasks');
      if (result.success && result.data) {
        // Transform work orders data
        const workOrders = result.data.map((wo: any) => ({
          id: wo.id,
          woNumber: wo.workOrderNumber || `WO-${wo.id.slice(-6)}`,
          manufacturingOrderId: wo.manufacturingOrderId,
          operationName: wo.operationName || 'Assembly',
          workCenterId: wo.workCenterId,
          workCenterName: wo.workCenter?.name || 'Work Center',
          plannedDurationMinutes: wo.estimatedDuration || 60,
          actualDurationMinutes: wo.actualDuration,
          status: wo.state || 'pending',
          assignedTo: wo.assignedOperator || 'Unassigned',
          startTime: wo.startTime,
          endTime: wo.endTime
        }));
        set({ workOrders, isLoading: false });
      } else {
        set({ error: result.error, isLoading: false });
      }
    } catch (error) {
      set({ error: 'Failed to fetch work orders', isLoading: false });
    }
  },

  fetchBOMs: async () => {
    set({ isLoading: true, error: null });
    try {
      const result = await apiCall('/boms');
      console.log('🔍 Raw API Response for BOMs:', result);
      
      // Handle nested response structure: {success: true, data: {success: true, data: []}}
      const bomsData = result.success && result.data && result.data.success && result.data.data && result.data.data.data
        ? result.data.data.data 
        : [];
      
      console.log('📦 BOMs data from API:', bomsData);
      
      if (Array.isArray(bomsData)) {
        // Transform BOM data
        set({ boms: bomsData, isLoading: false });
      } else {
        console.error('❌ BOMs API response issue - not an array:', bomsData);
        set({ error: 'Invalid response structure - data is not an array', isLoading: false });
      }
    } catch (error) {
      console.error('❌ BOMs API call failed:', error);
      set({ error: 'Failed to fetch BOMs', isLoading: false });
    }
  },

  fetchProducts: async () => {
    set({ isLoading: true, error: null });
    try {
      const result = await apiCall('/products');
      console.log('🔍 Raw API Response for products:', result);
      
      // Handle nested response structure: {success: true, data: {success: true, data: []}}
      const productsData = result.success && result.data && result.data.success && result.data.data && result.data.data.data
        ? result.data.data.data 
        : [];
      
      console.log('📦 Products data from API:', productsData);
      
      if (Array.isArray(productsData)) {
        // Transform product data
        const products = productsData.map((product: any) => ({
          id: product.id,
          productCode: product.productCode,
          productName: product.productName,
          productType: product.productType,
          unitCost: product.unitCost,
          onHand: product.onHand,
          minStockLevel: product.minStockLevel,
          canBeManufactured: product.canBeManufactured
        }));
        
        console.log('✨ Transformed products:', products);
        set({ products, isLoading: false });
      } else {
        console.error('❌ Products API response issue - not an array:', productsData);
        set({ error: 'Invalid response structure - data is not an array', isLoading: false });
      }
    } catch (error) {
      console.error('❌ Products API call failed:', error);
      set({ error: 'Failed to fetch products', isLoading: false });
    }
  },

  fetchWorkCenters: async () => {
    set({ isLoading: true, error: null });
    try {
      const result = await apiCall('/work-centers');
      console.log('🔍 Raw API Response for work centers:', result);
      
      // Handle nested response structure: {success: true, data: {success: true, data: []}}
      const workCentersData = result.success && result.data && result.data.success && result.data.data && result.data.data.data
        ? result.data.data.data 
        : [];
      
      console.log('📦 Work centers data from API:', workCentersData);
      
      if (Array.isArray(workCentersData)) {
        // Transform work center data
        const workCenters = workCentersData.map((wc: any) => ({
          id: wc.id,
          code: wc.code,
          name: wc.name,
          costPerHour: wc.costPerHour,
          capacityPerHour: wc.capacityPerHour,
          currentUtilization: wc.currentUtilization,
          status: wc.status
        }));
        
        console.log('✨ Transformed work centers:', workCenters);
        set({ workCenters, isLoading: false });
      } else {
        console.error('❌ Work centers API response issue - not an array:', workCentersData);
        set({ error: 'Invalid response structure - data is not an array', isLoading: false });
      }
    } catch (error) {
      console.error('❌ Work centers API call failed:', error);
      set({ error: 'Failed to fetch work centers', isLoading: false });
    }
  },

  fetchOperators: async () => {
    set({ isLoading: true, error: null });
    try {
      const result = await apiCall('/operators');
      console.log('🔍 Raw API Response for operators:', result);
      
      // Handle response structure: {success: true, data: {success: true, data: []}}
      const operatorsData = result.success && result.data && result.data.data
        ? result.data.data 
        : [];
      
      console.log('📦 Operators data from API:', operatorsData);
      
      if (Array.isArray(operatorsData)) {
        // Transform operator data
        const operators = operatorsData.map((op: any) => ({
          id: op.id,
          operatorCode: op.operatorCode,
          fullName: op.fullName,
          email: op.email,
          skills: op.skills,
          currentWorkload: op.currentWorkload,
          maxCapacity: op.maxCapacity,
          status: op.status,
          assignedOrders: op.assignedOrders,
          shift: op.shift,
          experience: op.experience
        }));
        
        console.log('✨ Transformed operators:', operators);
        set({ operators, isLoading: false });
      } else {
        console.error('❌ Operators API response issue - not an array:', operatorsData);
        set({ error: 'Invalid response structure - data is not an array', isLoading: false });
      }
    } catch (error) {
      console.error('❌ Operators API call failed:', error);
      set({ error: 'Failed to fetch operators', isLoading: false });
    }
  },

  fetchAvailableOperators: async () => {
    set({ isLoading: true, error: null });
    try {
      const result = await apiCall('/operators/available');
      console.log('🔍 Raw API Response for available operators:', result);
      
      // Handle response structure: {success: true, data: {success: true, data: []}}
      const operatorsData = result.success && result.data && result.data.data
        ? result.data.data 
        : [];
      
      console.log('📦 Available operators data from API:', operatorsData);
      
      if (Array.isArray(operatorsData)) {
        // Transform operator data and update the operators list with availability info
        const availableOperators = operatorsData.map((op: any) => ({
          id: op.id,
          operatorCode: op.operatorCode,
          fullName: op.fullName,
          email: op.email,
          skills: op.skills,
          currentWorkload: op.currentWorkload,
          maxCapacity: op.maxCapacity,
          status: op.status,
          assignedOrders: op.assignedOrders,
          shift: op.shift,
          experience: op.experience
        }));
        
        console.log('✨ Available operators:', availableOperators);
        set({ operators: availableOperators, isLoading: false });
      } else {
        console.error('❌ Available operators API response issue - not an array:', operatorsData);
        set({ error: 'Invalid response structure - data is not an array', isLoading: false });
      }
    } catch (error) {
      console.error('❌ Available operators API call failed:', error);
      set({ error: 'Failed to fetch available operators', isLoading: false });
    }
  },

  fetchOperatorWorkOrders: async (operatorId: string) => {
    set({ isLoading: true, error: null });
    try {
      const result = await apiCall(`/work-orders/operator/${operatorId}`);
      console.log('🔍 Raw API Response for operator work orders:', result);
      
      // Handle response structure: {success: true, data: {success: true, data: []}}
      const workOrdersData = result.success && result.data && result.data.data
        ? result.data.data 
        : [];
      
      console.log('📦 Work orders data from API:', workOrdersData);
      
      if (Array.isArray(workOrdersData)) {
        // Transform work order data
        const workOrders = workOrdersData.map((wo: any) => ({
          id: wo.id,
          workOrderNumber: wo.workOrderNumber,
          manufacturingOrderId: wo.manufacturingOrderId,
          operatorId: wo.operatorId,
          operatorName: wo.operatorName,
          operation: wo.operation,
          workCenter: wo.workCenter,
          status: wo.status,
          plannedDuration: wo.plannedDuration,
          actualDuration: wo.actualDuration,
          startTime: wo.startTime,
          endTime: wo.endTime,
          priority: wo.priority,
          createdDate: wo.createdDate,
          updatedDate: wo.updatedDate
        }));
        
        console.log('✨ Operator work orders:', workOrders);
        set({ workOrders, isLoading: false });
      } else {
        console.error('❌ Work orders API response issue - not an array:', workOrdersData);
        set({ error: 'Invalid response structure - data is not an array', isLoading: false });
      }
    } catch (error) {
      console.error('❌ Work orders API call failed:', error);
      set({ error: 'Failed to fetch work orders', isLoading: false });
    }
  },

  updateWorkOrderStatusAPI: async (workOrderId: string, status: string, operatorId: string) => {
    try {
      const result = await apiCall(`/work-orders/${workOrderId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status, operatorId })
      });
      
      if (result.success) {
        // Update local state
        set(state => ({
          workOrders: state.workOrders.map(wo => 
            wo.id === workOrderId 
              ? { ...wo, status: status as any, updatedDate: new Date().toISOString().split('T')[0] }
              : wo
          )
        }));
        return { success: true };
      } else {
        return { success: false, error: result.error };
      }
    } catch (error) {
      console.error('❌ Update work order status failed:', error);
      return { success: false, error: 'Failed to update work order status' };
    }
  },

  // Legacy Actions (for compatibility)
  addManufacturingOrder: (orderData) => {
    const newOrder: ManufacturingOrder = {
      ...orderData,
      id: Date.now().toString(),
      moNumber: `MO-${String(Date.now()).slice(-6)}`,
      createdDate: new Date().toISOString().split('T')[0],
      updatedDate: new Date().toISOString().split('T')[0]
    };

    set(state => ({
      manufacturingOrders: [...state.manufacturingOrders, newOrder]
    }));
  },

  updateManufacturingOrder: (id, updates) => {
    set(state => ({
      manufacturingOrders: state.manufacturingOrders.map(order =>
        order.id === id
          ? { ...order, ...updates, updatedDate: new Date().toISOString().split('T')[0] }
          : order
      )
    }));
  },

  deleteManufacturingOrder: (id) => {
    set(state => ({
      manufacturingOrders: state.manufacturingOrders.filter(order => order.id !== id)
    }));
  },

  updateWorkOrderStatus: (id, status) => {
    set(state => ({
      workOrders: state.workOrders.map(wo => {
        if (wo.id === id) {
          const updates: Partial<WorkOrder> = { status };
          
          if (status === 'in_progress' && !wo.startTime) {
            updates.startTime = new Date().toISOString();
          } else if (status === 'completed' && !wo.endTime) {
            updates.endTime = new Date().toISOString();
            if (wo.startTime) {
              const start = new Date(wo.startTime);
              const end = new Date();
              const durationMs = end.getTime() - start.getTime();
              const hours = Math.floor(durationMs / (1000 * 60 * 60));
              const minutes = Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60));
              updates.actualDuration = `${hours}h ${minutes}m`;
            }
          }
          
          return { ...wo, ...updates };
        }
        return wo;
      })
    }));
  },

  addStockTransaction: (transactionData) => {
    const state = get();
    const product = state.products.find(p => p.id === transactionData.productId);
    const lastTransaction = state.stockTransactions
      .filter(t => t.productId === transactionData.productId)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];
    
    const currentBalance = lastTransaction ? lastTransaction.runningBalance : (product?.onHand || 0);
    const newBalance = transactionData.type === 'in' 
      ? currentBalance + transactionData.quantity
      : currentBalance - transactionData.quantity;

    const newTransaction: StockTransaction = {
      ...transactionData,
      id: Date.now().toString(),
      runningBalance: newBalance
    };

    set(state => ({
      stockTransactions: [...state.stockTransactions, newTransaction]
    }));
  },

  updateWorkCenter: (id, updates) => {
    set(state => ({
      workCenters: state.workCenters.map(wc =>
        wc.id === id ? { ...wc, ...updates } : wc
      )
    }));
  },
  createWorkCenter: async (workCenter) => {
    set(state => ({
      workCenters: [
        ...state.workCenters,
        {
          ...workCenter,
          id: Math.random().toString(36).slice(2, 11)
        }
      ]
    }));
  },

  createBOM: (bomData) => {
    const product = get().products.find(p => p.id === bomData.productId);
    if (!product) return;

    const newBOM: BOM = {
      id: `BOM-${String(Date.now()).slice(-6)}`,
      productId: bomData.productId,
      productName: product.productName,
      lines: bomData.lines.map(line => ({
        ...line,
        id: Math.random().toString(36).slice(2, 11)
      }))
    };

    set(state => ({
      boms: [...state.boms, newBOM]
    }));
  },

  updateBOM: (id, updates) => {
    set(state => ({
      boms: state.boms.map(bom => {
        if (bom.id !== id) return bom;

        const updatedBOM = { ...bom };
        
        if (updates.productId) {
          const product = state.products.find(p => p.id === updates.productId);
          if (product) {
            updatedBOM.productId = updates.productId;
            updatedBOM.productName = product.productName;
          }
        }

        if (updates.lines) {
          updatedBOM.lines = updates.lines.map(line => ({
            ...line,
            id: Math.random().toString(36).slice(2, 11)
          }));
        }

        return updatedBOM;
      })
    }));
  },

  deleteBOM: (id) => {
    set(state => ({
      boms: state.boms.filter(bom => bom.id !== id)
    }));
  }
}));

// Set up auth token getter after authStore is available
// Auth token is now handled by getAuthToken function at the top