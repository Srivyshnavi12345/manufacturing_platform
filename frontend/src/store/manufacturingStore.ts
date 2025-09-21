import { create } from 'zustand';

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
  woNumber: string;
  manufacturingOrderId: string;
  operationName: string;
  workCenterId: string;
  workCenterName: string;
  plannedDurationMinutes: number;
  actualDurationMinutes?: number;
  status: 'pending' | 'in_progress' | 'done' | 'cancelled';
  assignedTo: string;
  startTime?: string;
  endTime?: string;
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
  manufacturingOrders: ManufacturingOrder[];
  workOrders: WorkOrder[];
  stockTransactions: StockTransaction[];
  
  // Actions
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
    woNumber: 'WO-000001',
    manufacturingOrderId: '1',
    operationName: 'Cut Wood',
    workCenterId: '2',
    workCenterName: 'Cutting Station',
    plannedDurationMinutes: 120,
    status: 'pending',
    assignedTo: 'Emma Davis'
  },
  {
    id: '2',
    woNumber: 'WO-000002',
    manufacturingOrderId: '2',
    operationName: 'Assembly',
    workCenterId: '1',
    workCenterName: 'Assembly Station 1',
    plannedDurationMinutes: 90,
    actualDurationMinutes: 95,
    status: 'in_progress',
    assignedTo: 'Emma Davis',
    startTime: '2024-01-13T08:00:00'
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
  manufacturingOrders: mockManufacturingOrders,
  workOrders: mockWorkOrders,
  stockTransactions: mockStockTransactions,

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
          } else if (status === 'done' && !wo.endTime) {
            updates.endTime = new Date().toISOString();
            if (wo.startTime) {
              const start = new Date(wo.startTime);
              const end = new Date();
              updates.actualDurationMinutes = Math.round((end.getTime() - start.getTime()) / 60000);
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