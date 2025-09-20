# Manufacturing Service API Documentation

## Base URL
```
http://localhost:3002
```

## Authentication
Include JWT token in header (when authentication is enabled):
```
Authorization: Bearer <token>
```

---

## 🏭 Manufacturing Orders API

### Get All Manufacturing Orders
**GET** `/api/manufacturing-orders`

**Query Parameters:**
- `status` (optional): Filter by status (draft, pending, in_progress, completed, cancelled)
- `priority` (optional): Filter by priority (low, medium, high)
- `assignedTo` (optional): Filter by assigned user ID

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "1",
      "product_id": "prod-1",
      "quantity": 100,
      "priority": "high",
      "status": "pending",
      "deadline": "2025-10-01",
      "created_at": "2025-09-20T18:00:00Z",
      "products": {
        "name": "Widget A",
        "sku": "WA-001"
      }
    }
  ]
}
```

### Create Manufacturing Order
**POST** `/api/manufacturing-orders`

**Request Body:**
```json
{
  "productId": "prod-123",
  "quantity": 200,
  "priority": "high",
  "deadline": "2025-10-15"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "generated-id",
    "productId": "prod-123",
    "quantity": 200,
    "priority": "high",
    "deadline": "2025-10-15",
    "status": "draft",
    "created_by": "user-id",
    "created_at": "2025-09-20T18:06:00Z"
  }
}
```

### Update Manufacturing Order
**PUT** `/api/manufacturing-orders/:id`

**Request Body:**
```json
{
  "status": "in_progress",
  "priority": "medium",
  "notes": "Updated priority due to resource availability"
}
```

### Delete Manufacturing Order
**DELETE** `/api/manufacturing-orders/:id`

**Response:**
```json
{
  "success": true,
  "message": "Manufacturing order {id} deleted successfully"
}
```

### Get Production Analytics
**GET** `/api/manufacturing-orders/analytics`

**Query Parameters:**
- `startDate` (optional): Start date for analytics (ISO string)
- `endDate` (optional): End date for analytics (ISO string)

**Response:**
```json
{
  "success": true,
  "data": {
    "totalOrders": 156,
    "completedOrders": 128,
    "pendingOrders": 28,
    "completionRate": "82.05",
    "onTimeDeliveryRate": "94.53",
    "averageCompletionTime": 5
  }
}
```

---

## 👷 Work Orders API

### Create Work Order
**POST** `/api/work-orders`

**Request Body:**
```json
{
  "manufacturingOrderId": "mo-123",
  "operationName": "Assembly",
  "assignedTo": "user-456",
  "estimatedDuration": 120
}
```

### Get Work Orders for Operator
**GET** `/api/work-orders/operator/:operatorId`

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "wo-1",
      "manufacturing_order_id": "mo-1",
      "operation_name": "Assembly",
      "assigned_to": "user-456",
      "status": "pending",
      "estimated_duration": 120,
      "created_at": "2025-09-20T10:00:00Z",
      "manufacturing_orders": {
        "id": "mo-1",
        "quantity": 100,
        "priority": "high",
        "deadline": "2025-10-01",
        "products": {
          "name": "Widget A",
          "sku": "WA-001"
        }
      }
    }
  ]
}
```

### Update Work Order Status
**PUT** `/api/work-orders/:id/status`

**Request Body:**
```json
{
  "status": "in_progress",
  "timeLog": {
    "duration": 95
  }
}
```

**Status Options:**
- `pending` - Not started
- `in_progress` - Currently being worked on
- `completed` - Finished
- `on_hold` - Temporarily paused

### Get Work Order Analytics
**GET** `/api/work-orders/analytics`

**Query Parameters:**
- `operatorId` (optional): Get analytics for specific operator

**Response:**
```json
{
  "success": true,
  "data": {
    "totalWorkOrders": 45,
    "completedWorkOrders": 38,
    "pendingWorkOrders": 5,
    "inProgressWorkOrders": 2,
    "averageCompletionTime": 3.2
  }
}
```

---

## 📋 Bill of Materials (BOM) API

### Create BOM Entry
**POST** `/api/bom`

**Request Body:**
```json
{
  "productId": "prod-123",
  "componentId": "comp-456",
  "quantityRequired": 2,
  "unit": "pieces"
}
```

### Get BOM for Product
**GET** `/api/bom/product/:productId`

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "bom-1",
      "product_id": "prod-1",
      "component_id": "comp-1",
      "quantity_required": 2,
      "unit": "pieces",
      "products": {
        "name": "Component A",
        "sku": "CA-001",
        "unit_price": 15.50
      },
      "main_product": {
        "name": "Widget A",
        "sku": "WA-001"
      }
    }
  ]
}
```

### Update BOM Entry
**PUT** `/api/bom/:id`

**Request Body:**
```json
{
  "quantityRequired": 3,
  "unit": "pieces",
  "notes": "Updated quantity based on new specifications"
}
```

---

## 🔍 Quality Control API

### Create Quality Inspection
**POST** `/api/quality`

**Request Body:**
```json
{
  "manufacturingOrderId": "mo-123",
  "inspectorId": "user-789",
  "inspectionType": "visual",
  "notes": "Initial quality check"
}
```

### Update Quality Inspection
**PUT** `/api/quality/:id`

**Request Body:**
```json
{
  "result": "passed",
  "notes": "All quality checks passed successfully"
}
```

**Result Options:**
- `passed` - Quality check successful
- `failed` - Quality issues found
- `conditional` - Passed with minor issues

### Get Quality Inspections
**GET** `/api/quality`

**Query Parameters:**
- `status` (optional): Filter by status (pending, completed)
- `inspectorId` (optional): Filter by inspector ID
- `result` (optional): Filter by result (passed, failed, conditional)

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "qi-1",
      "manufacturing_order_id": "mo-1",
      "inspector_id": "user-1",
      "inspection_type": "visual",
      "status": "completed",
      "result": "passed",
      "notes": "All quality checks passed",
      "created_at": "2025-09-20T15:00:00Z",
      "manufacturing_orders": {
        "id": "mo-1",
        "quantity": 100,
        "products": {
          "name": "Widget A",
          "sku": "WA-001"
        }
      },
      "inspector": {
        "first_name": "John",
        "last_name": "Doe",
        "email": "john.doe@example.com"
      }
    }
  ]
}
```

---

## 🏥 Health Check API

### Service Health Check
**GET** `/health`

**Response:**
```json
{
  "status": "healthy",
  "service": "manufacturing-service",
  "timestamp": "2025-09-20T18:05:10.983Z",
  "version": "1.0.0",
  "port": 3002
}
```

---

## ❌ Error Responses

All endpoints return consistent error responses:

**Format:**
```json
{
  "success": false,
  "error": "Error type",
  "message": "Detailed error description"
}
```

**Common HTTP Status Codes:**
- `200` - Success
- `201` - Created successfully
- `400` - Bad request (validation errors)
- `401` - Unauthorized (missing/invalid token)
- `403` - Forbidden (insufficient permissions)
- `404` - Resource not found
- `500` - Internal server error

**Example Error Response:**
```json
{
  "success": false,
  "error": "Validation Error",
  "message": "Product ID is required"
}
```

---

## 🧪 Testing Examples

### Using cURL
```bash
# Get all manufacturing orders
curl -X GET http://localhost:3002/api/manufacturing-orders

# Create manufacturing order
curl -X POST http://localhost:3002/api/manufacturing-orders \
  -H "Content-Type: application/json" \
  -d '{
    "productId": "prod-123",
    "quantity": 100,
    "priority": "high",
    "deadline": "2025-10-15"
  }'

# Get work orders for operator
curl -X GET http://localhost:3002/api/work-orders/operator/user123

# Update work order status
curl -X PUT http://localhost:3002/api/work-orders/wo-123/status \
  -H "Content-Type: application/json" \
  -d '{
    "status": "completed",
    "timeLog": {"duration": 90}
  }'
```

### Using PowerShell
```powershell
# Get manufacturing orders
Invoke-RestMethod -Uri "http://localhost:3002/api/manufacturing-orders" -Method GET

# Create manufacturing order
$body = @{
    productId = "prod-123"
    quantity = 200
    priority = "high"
    deadline = "2025-10-15"
} | ConvertTo-Json

Invoke-RestMethod -Uri "http://localhost:3002/api/manufacturing-orders" -Method POST -Body $body -ContentType "application/json"
```

---

## 📱 Frontend Integration

### React Fetch Example
```javascript
// Get manufacturing orders
const getManufacturingOrders = async () => {
  try {
    const response = await fetch('http://localhost:3002/api/manufacturing-orders');
    const data = await response.json();
    if (data.success) {
      return data.data;
    }
  } catch (error) {
    console.error('Error fetching orders:', error);
  }
};

// Create manufacturing order
const createOrder = async (orderData) => {
  try {
    const response = await fetch('http://localhost:3002/api/manufacturing-orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        // 'Authorization': `Bearer ${token}` // When auth is enabled
      },
      body: JSON.stringify(orderData)
    });
    const result = await response.json();
    return result;
  } catch (error) {
    console.error('Error creating order:', error);
  }
};
```

---

*Last Updated: September 20, 2025*  
*API Version: 1.0.0*