# Frontend Data Structure & Role-Based Functionality Analysis

## 📊 Role-Based Navigation & Access Control

### **Business Owner** (Complete Access)
- **Sidebar Access**: Dashboard, Manufacturing Orders, Work Orders, Work Centers, BOM, Stock Ledger, Reports, Profile, **Add User**
- **Greeting**: "Welcome back! Here's your manufacturing overview."
- **Unique Features**: Only role with Add User access

### **Manufacturing Manager** 
- **Sidebar Access**: Dashboard, Manufacturing Orders, Work Orders, Work Centers, BOM, Stock Ledger, Reports, Profile
- **Greeting**: "Good to see you! Monitor your production status."
- **Focus**: Production oversight, order management, analytics

### **Production Planner**
- **Sidebar Access**: Dashboard, Manufacturing Orders, Work Orders, Work Centers, BOM, Profile
- **Greeting**: "Ready to plan! Check your manufacturing schedule."
- **Focus**: Planning and scheduling manufacturing operations

### **Shop Floor Operator**
- **Sidebar Access**: Dashboard, Work Orders, Profile
- **Greeting**: "Time to work! Here are your assigned tasks."
- **Focus**: Executing work orders, time tracking, task completion

### **Inventory Manager**
- **Sidebar Access**: Dashboard, Stock Ledger, Profile
- **Greeting**: "Inventory check! Monitor your stock levels."
- **Focus**: Stock management, movements, warehouse operations

---

## 🗃️ Core Data Structures

### **Products** (mockProducts)
```typescript
interface Product {
  id: string;
  productCode: string;        // e.g., "DT001", "CH001", "WD001"
  productName: string;        // e.g., "Dining Table", "Chair", "Wood Panel"
  productType: 'finished' | 'component';
  unitCost: number;           // e.g., 250.00, 20.00, 0.50
  onHand: number;             // Current stock quantity
  minStockLevel: number;      // Minimum threshold
  canBeManufactured: boolean; // Manufacturing capability
}
```

**Sample Data**:
- Dining Table (DT001) - $250, 5 units, min 2, manufacturable
- Chair (CH001) - $100, 8 units, min 4, manufacturable  
- Wood Panel (WD001) - $20, 50 units, min 10, raw material
- Screws (SC001) - $0.50, 1000 units, min 200, raw material

### **Manufacturing Orders** (mockManufacturingOrders)
```typescript
interface ManufacturingOrder {
  id: string;
  moNumber: string;           // e.g., "MO-000001"
  finishedProductId: string;
  finishedProductName: string;
  quantity: number;
  unit: string;               // e.g., "Units"
  scheduleDate: string;       // ISO date
  assignee: string;           // Assigned person name
  status: 'draft' | 'confirmed' | 'in_progress' | 'done' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  componentStatus: 'available' | 'not_available' | 'partial';
  createdDate: string;
  updatedDate: string;
}
```

**Sample Data**:
- MO-000001: 5x Dining Tables, scheduled 2024-01-15, Sarah Williams, confirmed, high priority
- MO-000002: 10x Drawers, scheduled 2024-01-20, Mike Chen, in_progress, medium priority

### **Work Orders** (mockWorkOrders)
```typescript
interface WorkOrder {
  id: string;
  woNumber: string;           // e.g., "WO-000001"
  manufacturingOrderId: string;
  operationName: string;      // e.g., "Cut Wood", "Assembly"
  workCenterId: string;
  workCenterName: string;
  plannedDurationMinutes: number;
  actualDurationMinutes?: number;
  status: 'pending' | 'in_progress' | 'done' | 'cancelled';
  assignedTo: string;         // Operator name
  startTime?: string;
  endTime?: string;
}
```

**Sample Data**:
- WO-000001: Cut Wood operation, 120min planned, Emma Davis, pending
- WO-000002: Assembly operation, 90min planned/95min actual, Emma Davis, in_progress

### **Work Centers** (mockWorkCenters)
```typescript
interface WorkCenter {
  id: string;
  code: string;               // e.g., "WC001"
  name: string;               // e.g., "Assembly Station 1"
  costPerHour: number;        // e.g., 25.00
  capacityPerHour: number;    // e.g., 2 units
  currentUtilization: number; // e.g., 75%
  status: 'active' | 'maintenance' | 'idle';
}
```

**Sample Data**:
- WC001: Assembly Station 1, $25/hr, 2 units/hr, 75% utilization, active
- WC002: Cutting Station, $30/hr, 4 units/hr, 60% utilization, active
- WC003: Finishing Station, $20/hr, 3 units/hr, 45% utilization, maintenance

### **Bill of Materials** (mockBOMs)
```typescript
interface BOM {
  id: string;                 // e.g., "BOM-00001"
  productId: string;          // Finished product ID
  productName: string;        // Finished product name
  lines: BOMLine[];           // Component requirements
}

interface BOMLine {
  id: string;
  productId: string;          // Component product ID
  quantity: number;           // Required quantity
  unit: string;               // Unit of measure
}
```

**Sample Data**:
- BOM-00001: Dining Table = 4x Wood Panel + 16x Screws
- BOM-00002: Chair = 2x Wood Panel + 12x Screws

### **Stock Transactions** (mockStockTransactions)
```typescript
interface StockTransaction {
  id: string;
  date: string;               // Transaction date
  productId: string;
  productName: string;
  type: 'in' | 'out';        // Stock movement direction
  quantity: number;
  unit: string;
  reference: string;          // e.g., "PO-001", "MO-001"
  runningBalance: number;     // Stock level after transaction
}
```

---

## 📈 Dashboard KPIs & Analytics

### **KPI Widgets** (All Roles See These)
- **Total Orders**: Count of all manufacturing orders
- **Confirmed**: Orders ready for production
- **In Progress**: Currently executing orders
- **Completed**: Finished orders
- **Overdue**: Past schedule date, not done

### **Role-Specific Dashboard Features**

#### **Business Owner & Manufacturing Manager**
- Full manufacturing orders table with filters
- All status badges and priority indicators
- Complete analytics access
- Order creation capabilities

#### **Production Planner**
- Manufacturing orders view
- Work center utilization
- Scheduling focus

#### **Shop Floor Operator**
- Assigned work orders only
- Timer functionality for tasks
- Status update buttons (Start, Pause, Complete)
- Real-time task tracking

#### **Inventory Manager**
- Stock level monitoring
- Low stock alerts
- Inventory movements
- Warehouse operations

---

## 🔧 Functional Operations by Role

### **Business Owner**
- **CRUD Operations**: Full access to all entities
- **User Management**: Add/edit/delete users
- **System Configuration**: All settings access
- **Reports**: Generate all types of reports (PDF, Excel)
- **Analytics**: Complete business intelligence

### **Manufacturing Manager**
- **Manufacturing Orders**: Create, read, update, delete
- **Work Orders**: Assign, monitor, modify
- **Work Centers**: Manage capacity and scheduling
- **BOMs**: Create and modify product structures
- **Reports**: Production and efficiency reports

### **Production Planner**
- **Manufacturing Orders**: Create and schedule
- **Work Orders**: Plan and assign
- **Work Centers**: Monitor utilization
- **BOMs**: View and plan requirements

### **Shop Floor Operator**
- **Work Orders**: View assigned tasks only
- **Time Tracking**: Start/stop/pause operations
- **Status Updates**: Mark tasks as complete
- **Material Requests**: Request components

### **Inventory Manager**
- **Stock Movements**: Record in/out transactions
- **Inventory Adjustments**: Correct stock levels
- **Alerts**: Monitor low stock warnings
- **Warehouse Operations**: Manage locations

---

## 🎯 Backend Implementation Strategy

Based on this analysis, the backend should provide:

1. **Role-Based Data Filtering**: Each API endpoint should return data appropriate to user role
2. **Granular Permissions**: Different CRUD permissions per role per entity
3. **Real-Time Updates**: WebSocket connections for live status updates
4. **Audit Trails**: Track all changes with user attribution
5. **Reporting Engine**: Generate role-appropriate reports
6. **Dashboard Aggregations**: Calculated KPIs based on role scope

The frontend is well-structured with clear role separation and data models. The backend needs to match this structure while providing secure, role-appropriate data access.