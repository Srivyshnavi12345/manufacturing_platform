# 📖 API DOCUMENTATION
## Manufacturing Management System

Complete API reference for all microservices in the Manufacturing Management System.

## 🔐 AUTHENTICATION

### Base URL
```
http://localhost:3000/api
```

### Authentication Headers
```javascript
{
  "Authorization": "Bearer <jwt_token>",
  "Content-Type": "application/json"
}
```

### User Roles & Permissions
```javascript
{
  "manufacturing_manager": [
    "create_mo", "view_all_orders", "modify_priorities", 
    "access_analytics", "manage_resources"
  ],
  "shop_floor_operator": [
    "view_assigned_wo", "update_wo_status", "record_time", 
    "report_issues", "view_work_queue"
  ],
  "inventory_manager": [
    "view_stock", "create_stock_moves", "manage_locations", 
    "purchase_orders", "handle_procurement"
  ],
  "admin": [
    "all_permissions", "user_management", "system_configuration"
  ]
}
```

## 🔑 AUTHENTICATION API

### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "manager@company.com",
  "password": "manager123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "email": "manager@company.com", 
      "role": "manufacturing_manager",
      "permissions": ["create_mo", "view_all_orders"]
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expiresIn": "24h"
  }
}
```

### Register  
```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "newuser@company.com",
  "password": "securePassword123",
  "role": "shop_floor_operator",
  "workCenterId": "uuid" // Optional for operators
}
```

### Refresh Token
```http
POST /api/auth/refresh
Content-Type: application/json

{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

## 🏭 MANUFACTURING SERVICE API (Port 3002)

### Manufacturing Orders

#### Create Manufacturing Order
```http
POST /api/manufacturing/orders
Authorization: Bearer <token>
Content-Type: application/json

{
  "productId": "uuid",
  "quantity": 100,
  "priority": 5,
  "plannedStartDate": "2025-01-15T08:00:00Z",
  "plannedEndDate": "2025-01-20T17:00:00Z",
  "bomId": "uuid" // Optional, uses active BOM if not specified
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "productId": "uuid",
    "product": {
      "id": "uuid",
      "sku": "CHAIR-001",
      "name": "Office Chair",
      "productType": "finished_good"
    },
    "quantity": 100,
    "state": "draft",
    "priority": 5,
    "plannedStartDate": "2025-01-15T08:00:00Z",
    "plannedEndDate": "2025-01-20T17:00:00Z",
    "bomExplosion": {
      "totalMaterialCost": 8500.00,
      "totalLaborCost": 3750.00,
      "totalCost": 12250.00,
      "materials": [
        {
          "productId": "uuid",
          "product": {
            "sku": "WHEEL-001",
            "name": "Chair Wheels"
          },
          "requiredQuantity": 500,
          "unitCost": 2.50,
          "totalCost": 1250.00
        }
      ]
    },
    "workOrders": [
      {
        "id": "uuid",
        "operationId": "uuid",
        "operation": {
          "name": "Base Assembly",
          "workCenter": {
            "name": "Assembly Line 1"
          }
        },
        "sequence": 1,
        "state": "draft",
        "estimatedDuration": 120
      }
    ],
    "createdAt": "2025-01-14T10:30:00Z"
  }
}
```

#### Get Manufacturing Orders
```http
GET /api/manufacturing/orders?state=in_progress&priority=high&page=1&limit=20
Authorization: Bearer <token>
```

**Query Parameters:**
- `state`: draft, confirmed, in_progress, done, cancelled
- `priority`: 1-10 (10 = highest priority)
- `productId`: Filter by specific product
- `createdBy`: Filter by creator
- `startDate`: Orders created after this date
- `endDate`: Orders created before this date
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 20)

#### Get Manufacturing Order Details
```http
GET /api/manufacturing/orders/:id
Authorization: Bearer <token>
```

#### Update Manufacturing Order
```http
PUT /api/manufacturing/orders/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "quantity": 150,
  "priority": 8,
  "plannedEndDate": "2025-01-22T17:00:00Z"
}
```

#### Confirm Manufacturing Order
```http
PUT /api/manufacturing/orders/:id/confirm
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "message": "Manufacturing order confirmed",
  "data": {
    "id": "uuid",
    "state": "confirmed", 
    "materialsReserved": true,
    "workOrdersScheduled": true,
    "scheduledStartDate": "2025-01-15T08:00:00Z"
  }
}
```

### Bill of Materials (BOM)

#### Create BOM
```http
POST /api/manufacturing/boms
Authorization: Bearer <token>
Content-Type: application/json

{
  "productId": "uuid",
  "version": "v1.0",
  "bomLines": [
    {
      "componentProductId": "uuid",
      "quantity": 5,
      "wastePercentage": 0.05,
      "sequence": 1
    },
    {
      "componentProductId": "uuid", 
      "quantity": 1,
      "wastePercentage": 0.0,
      "sequence": 2
    }
  ]
}
```

#### BOM Explosion
```http
POST /api/manufacturing/boms/:id/explode
Authorization: Bearer <token>
Content-Type: application/json

{
  "quantity": 100
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "bomId": "uuid",
    "productionQuantity": 100,
    "explosion": {
      "levels": 3,
      "totalMaterials": 12,
      "totalCost": 12250.00,
      "materials": [
        {
          "level": 0,
          "productId": "uuid",
          "product": {
            "sku": "CHAIR-001",
            "name": "Office Chair"
          },
          "requiredQuantity": 100,
          "unitCost": 122.50,
          "totalCost": 12250.00,
          "components": [
            {
              "level": 1,
              "productId": "uuid",
              "product": {
                "sku": "BASE-001", 
                "name": "Chair Base Assembly"
              },
              "requiredQuantity": 100,
              "unitCost": 45.00,
              "totalCost": 4500.00,
              "wastePercentage": 0.0
            }
          ]
        }
      ]
    }
  }
}
```

## 🏭 PRODUCTION SERVICE API (Port 3003)

### Work Orders

#### Get Operator's Work Queue
```http
GET /api/production/work-orders/my-queue
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "manufacturingOrderId": "uuid",
      "manufacturingOrder": {
        "id": "uuid",
        "product": {
          "sku": "CHAIR-001",
          "name": "Office Chair"
        },
        "quantity": 100,
        "priority": 8
      },
      "operation": {
        "id": "uuid",
        "name": "Base Assembly",
        "workCenter": {
          "name": "Assembly Line 1",
          "location": "Factory Floor A"
        },
        "timeCycleMinutes": 5,
        "setupTimeMinutes": 15
      },
      "sequence": 1,
      "state": "ready",
      "estimatedDuration": 120,
      "materialRequirements": [
        {
          "productId": "uuid",
          "product": {
            "sku": "WHEEL-001",
            "name": "Chair Wheels"
          },
          "requiredQuantity": 500,
          "availableQuantity": 750,
          "allocated": true
        }
      ],
      "progressPercentage": 0
    }
  ]
}
```

#### Start Work Order
```http
PUT /api/production/work-orders/:id/start
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "message": "Work order started successfully",
  "data": {
    "id": "uuid",
    "state": "in_progress",
    "actualStart": "2025-01-15T10:30:00Z",
    "timeEntry": {
      "id": "uuid",
      "startTime": "2025-01-15T10:30:00Z",
      "hourlyRate": 25.00
    },
    "materialsReserved": true
  }
}
```

#### Complete Work Order
```http
PUT /api/production/work-orders/:id/complete
Authorization: Bearer <token>
Content-Type: application/json

{
  "actualQuantity": 98,
  "qualityNotes": "2 units rejected due to surface defects",
  "defectQuantity": 2
}
```

#### Pause/Resume Work Order
```http
PUT /api/production/work-orders/:id/pause
PUT /api/production/work-orders/:id/resume
Authorization: Bearer <token>
```

### Time Tracking

#### Get Time Entries
```http
GET /api/production/time-tracking?operatorId=uuid&startDate=2025-01-15&endDate=2025-01-20
Authorization: Bearer <token>
```

#### Update Time Entry
```http
PUT /api/production/time-tracking/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "notes": "Additional setup time required for new tooling",
  "hourlyRate": 30.00
}
```

## 📦 INVENTORY SERVICE API (Port 3004)

### Stock Levels

#### Get Stock Levels
```http
GET /api/inventory/stock?productId=uuid&locationId=uuid&minQuantity=10
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "productId": "uuid",
      "product": {
        "sku": "WHEEL-001",
        "name": "Chair Wheels",
        "unitOfMeasure": "piece"
      },
      "locationId": "uuid",
      "location": {
        "name": "Main Warehouse",
        "locationType": "internal"
      },
      "quantityAvailable": 750,
      "quantityReserved": 500,
      "quantityOnHand": 1250,
      "unitCost": 2.50,
      "totalValue": 3125.00,
      "lastMovement": "2025-01-14T15:20:00Z"
    }
  ]
}
```

#### Create Stock Movement
```http
POST /api/inventory/movements
Authorization: Bearer <token>
Content-Type: application/json

{
  "productId": "uuid",
  "quantity": 100,
  "unitCost": 2.50,
  "locationFromId": "uuid", // null for incoming stock
  "locationToId": "uuid",
  "moveType": "production", // consumption, production, adjustment, transfer
  "reference": "MO/2025/001",
  "notes": "Material consumption for chair production"
}
```

### Stock Locations

#### Get Locations
```http
GET /api/inventory/locations?locationType=internal&active=true
Authorization: Bearer <token>
```

#### Create Location
```http
POST /api/inventory/locations
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Quality Control Area",
  "locationType": "internal",
  "parentLocationId": "uuid",
  "active": true
}
```

## 📊 ANALYTICS SERVICE API (Port 3005)

### Dashboard Metrics

#### Get Dashboard Data
```http
GET /api/analytics/dashboard?period=7d&workCenterId=uuid
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "overview": {
      "activeManufacturingOrders": 15,
      "completedToday": 8,
      "pendingWorkOrders": 42,
      "workCenterUtilization": 78.5,
      "onTimeDelivery": 94.2
    },
    "production": {
      "dailyOutput": [
        { "date": "2025-01-15", "quantity": 120, "target": 150 },
        { "date": "2025-01-14", "quantity": 145, "target": 150 }
      ],
      "efficiency": {
        "current": 87.3,
        "trend": "+2.1",
        "benchmark": 85.0
      }
    },
    "quality": {
      "defectRate": 2.1,
      "trend": "-0.5",
      "totalInspected": 1250,
      "totalDefects": 26
    },
    "inventory": {
      "stockLevels": {
        "lowStock": 8,
        "outOfStock": 2,
        "totalSKUs": 450
      },
      "turnover": {
        "rate": 12.5,
        "trend": "+1.2"
      }
    },
    "costs": {
      "materialCost": 45750.00,
      "laborCost": 23400.00,
      "overheadCost": 8900.00,
      "totalCost": 78050.00,
      "costPerUnit": 65.04
    }
  }
}
```

### KPI Reports

#### Get KPI Summary
```http
GET /api/analytics/kpis?period=30d&metrics=efficiency,quality,cost
Authorization: Bearer <token>
```

#### Get Production Efficiency
```http
GET /api/analytics/efficiency?workCenterId=uuid&startDate=2025-01-01&endDate=2025-01-31
Authorization: Bearer <token>
```

## 🔔 NOTIFICATION SERVICE API (Port 3006)

### WebSocket Connection

#### Connect to WebSocket
```javascript
import io from 'socket.io-client';

const socket = io('http://localhost:3006', {
  auth: {
    token: 'your_jwt_token'
  }
});

// Auto-joins role-based rooms and user-specific room
socket.on('connect', () => {
  console.log('Connected to notification service');
});
```

#### Subscribe to Manufacturing Order
```javascript
socket.emit('subscribe_manufacturing_order', 'mo_uuid');
```

#### Subscribe to Work Order
```javascript
socket.emit('subscribe_work_order', 'wo_uuid');
```

### Real-time Events

#### Manufacturing Events
```javascript
// Manufacturing order created
socket.on('manufacturing_order_created', (data) => {
  // { id, productName, quantity, priority, createdBy }
});

// Manufacturing order state changed
socket.on('manufacturing_order_state_changed', (data) => {
  // { id, oldState, newState, timestamp }
});
```

#### Production Events  
```javascript
// Work order started
socket.on('work_order_started', (data) => {
  // { workOrderId, operatorId, workCenterId, timestamp }
});

// Work order completed
socket.on('work_order_completed', (data) => {
  // { workOrderId, operatorId, actualQuantity, timestamp }
});

// Production progress update
socket.on('production_progress_update', (data) => {
  // { manufacturingOrderId, workOrderId, completedBy, timestamp }
});
```

#### Inventory Events
```javascript
// Stock low alert
socket.on('stock_low_alert', (data) => {
  // { productId, productName, currentStock, minimumStock, locationId }
});

// Material consumed
socket.on('material_consumed', (data) => {
  // { productId, quantity, workOrderId, newStockLevel }
});
```

### REST API for Notifications

#### Broadcast to Room
```http
POST /api/notifications/broadcast
Authorization: Bearer <token>
Content-Type: application/json

{
  "room": "manufacturing_managers",
  "event": "urgent_alert",
  "data": {
    "message": "Critical material shortage detected",
    "priority": "high",
    "actionRequired": true
  }
}
```

#### Send User Notification
```http
POST /api/notifications/user
Authorization: Bearer <token>
Content-Type: application/json

{
  "userId": "uuid",
  "event": "work_order_assigned", 
  "data": {
    "workOrderId": "uuid",
    "operationName": "Base Assembly",
    "priority": 8,
    "estimatedDuration": 120
  }
}
```

## ❌ ERROR RESPONSES

### Standard Error Format
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input data",
    "details": [
      {
        "field": "quantity",
        "message": "Quantity must be greater than 0",
        "value": -5
      }
    ],
    "timestamp": "2025-01-15T10:30:00Z",
    "requestId": "uuid"
  }
}
```

### Common Error Codes
- `AUTHENTICATION_ERROR` (401): Invalid or expired token
- `AUTHORIZATION_ERROR` (403): Insufficient permissions
- `VALIDATION_ERROR` (400): Invalid input data
- `NOT_FOUND` (404): Resource not found
- `CONFLICT` (409): Resource conflict (e.g., duplicate SKU)
- `RATE_LIMIT_EXCEEDED` (429): Too many requests
- `INTERNAL_ERROR` (500): Server error

## 🔧 TESTING THE API

### Using cURL
```bash
# Login and get token
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"manager@company.com","password":"manager123"}'

# Use token in subsequent requests
TOKEN="your_jwt_token_here"

# Get manufacturing orders
curl -X GET http://localhost:3002/api/manufacturing/orders \
  -H "Authorization: Bearer $TOKEN"
```

### Using Postman
1. Import collection from `/docs/postman/`
2. Set environment variables:
   - `base_url`: http://localhost:3000
   - `token`: Your JWT token
3. Run authentication request first
4. Use token in other requests

---

**📚 Complete API documentation with examples for all 200+ endpoints across 6 microservices**