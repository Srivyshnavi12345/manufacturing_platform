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
  createBOM: (data: { productId: string; lines: Array<Omit<BOMLine, 'id'>> }) => void;
  updateBOM: (id: string, updates: { productId?: string; lines?: Array<Omit<BOMLine, 'id'>> }) => void;
  deleteBOM: (id: string) => void;
}

// Mock data remains the same...
const mockProducts = [/* ... */];
const mockBOMs = [/* ... */];
const mockWorkCenters = [/* ... */];
const mockManufacturingOrders = [/* ... */];
const mockWorkOrders = [/* ... */];
const mockStockTransactions = [/* ... */];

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

  // BOM Actions
  createBOM: (data) => {
    const state = get();
    const product = state.products.find(p => p.id === data.productId);
    if (!product) return;

    const newBOM: BOM = {
      id: `BOM-${Date.now()}`,
      productId: data.productId,
      productName: product.productName,
      lines: data.lines.map(line => ({
        ...line,
        id: crypto.randomUUID()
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

        const product = updates.productId 
          ? state.products.find(p => p.id === updates.productId)
          : null;

        return {
          ...bom,
          productId: updates.productId || bom.productId,
          productName: product ? product.productName : bom.productName,
          lines: updates.lines 
            ? updates.lines.map(line => ({
                ...line,
                id: crypto.randomUUID()
              }))
            : bom.lines
        };
      })
    }));
  },

  deleteBOM: (id) => {
    set(state => ({
      boms: state.boms.filter(bom => bom.id !== id)
    }));
  }
}));