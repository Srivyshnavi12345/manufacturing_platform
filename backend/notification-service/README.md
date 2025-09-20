# Notification Service - WebSocket.io Integration

## 🔔 Service Overview

The Notification Service provides **real-time bidirectional communication** for the manufacturing platform using **Socket.IO** and **WebSocket** technology. This service enables instant updates, alerts, and notifications across all manufacturing processes.

**Port:** `3006`  
**WebSocket Endpoint:** `ws://localhost:3006`  
**Health Check:** `http://localhost:3006/health`

---

## 🎯 **Why WebSocket.io is Essential for Manufacturing**

### **Real-Time Manufacturing Requirements:**

1. **⚙️ Machine Status Monitoring**
   - Equipment start/stop notifications
   - Machine error alerts
   - Maintenance reminders
   - Temperature/pressure threshold alerts

2. **👷 Operator Communications**
   - Work order status updates
   - Task assignments
   - Break notifications
   - Shift handover alerts

3. **📊 Production Monitoring**
   - Real-time production metrics
   - KPI dashboard updates
   - Target vs actual progress
   - Efficiency alerts

4. **🔍 Quality Control**
   - Quality inspection results
   - Defect notifications
   - Rework instructions
   - Approval workflows

5. **📦 Inventory Management**
   - Low stock alerts
   - Material shortage warnings
   - Incoming shipment notifications
   - Expiry date alerts

---

## 🏗️ **Architecture & Features**

### **WebSocket Rooms Structure:**
```
📡 Role-Based Rooms:
├── manufacturing_managers   # Management dashboard updates
├── shop_floor_operators     # Operator notifications
├── quality_controllers      # Quality alerts
├── inventory_managers       # Stock alerts
└── guests                   # Anonymous users

🎯 Context-Specific Rooms:
├── user_{userId}                    # Personal notifications
├── work_center_{id}                 # Work center updates
├── manufacturing_order_{id}         # Order-specific updates
└── work_order_{id}                  # Work order progress

🔄 Event Types:
├── notification                     # General alerts
├── manufacturing_order_update       # MO status changes
├── work_order_update               # WO progress updates
├── dashboard_update                # Live KPI updates
├── quality_alert                   # Quality issues
├── inventory_alert                 # Stock warnings
└── production_delay                # Delay notifications
```

---

## 📋 **Real-Time Use Cases**

### **1. 🏭 Manufacturing Order Updates**
```javascript
// When MO status changes: draft → confirmed → in_progress → done
{
  "event": "manufacturing_order_update",
  "data": {
    "orderId": "MO-2025-001",
    "status": "in_progress",
    "progress": 45,
    "estimatedCompletion": "2025-09-21T14:30:00Z",
    "timestamp": "2025-09-20T18:15:00Z"
  }
}
```

### **2. 👷 Work Order Notifications**
```javascript
// Operator completes a work order
{
  "event": "work_order_update",
  "data": {
    "workOrderId": "WO-2025-156",
    "status": "completed",
    "completedBy": "operator_123",
    "actualDuration": 95,
    "quality": "passed",
    "nextStep": "Move to packaging",
    "timestamp": "2025-09-20T18:20:00Z"
  }
}
```

### **3. 🔍 Quality Alerts**
```javascript
// Quality issue detected
{
  "event": "quality_alert",
  "data": {
    "orderId": "MO-2025-001",
    "issue": "Surface finish below standard",
    "severity": "medium",
    "inspector": "qa_inspector_45",
    "actionRequired": "Rework required",
    "timestamp": "2025-09-20T18:25:00Z"
  }
}
```

### **4. 📦 Inventory Alerts**
```javascript
// Low stock warning
{
  "event": "inventory_alert",
  "data": {
    "productId": "steel_rod_10mm",
    "currentStock": 15,
    "requiredStock": 200,
    "urgency": "high",
    "estimatedRunOut": "2025-09-21T10:00:00Z",
    "suggestedAction": "Immediate reorder required",
    "timestamp": "2025-09-20T18:30:00Z"
  }
}
```

### **5. 📊 Dashboard Updates**
```javascript
// Live KPI updates for management dashboard
{
  "event": "dashboard_update",
  "data": {
    "metrics": {
      "totalOrders": 156,
      "completedOrders": 142,
      "efficiency": 91.3,
      "onTimeDelivery": 94.8,
      "qualityRate": 97.2,
      "activeOperators": 28
    },
    "timestamp": "2025-09-20T18:35:00Z"
  }
}
```

### **6. ⚙️ Machine Status Updates**
```javascript
// Equipment status change
{
  "event": "machine_status",
  "data": {
    "machineId": "CNC_001",
    "status": "maintenance_required",
    "workCenter": "machining_center_1",
    "issue": "Tool wear detected",
    "estimatedDowntime": 30,
    "priority": "medium",
    "timestamp": "2025-09-20T18:40:00Z"
  }
}
```

---

## 🔌 **API Endpoints**

### **WebSocket Connection**
```javascript
// Frontend connection
import { io } from 'socket.io-client';

const socket = io('ws://localhost:3006', {
  auth: {
    token: 'jwt_token_here' // Optional, allows anonymous for testing
  }
});

// Listen for notifications
socket.on('notification', (data) => {
  console.log('New notification:', data);
  // Show toast notification in UI
});

// Subscribe to specific manufacturing order
socket.emit('subscribe_manufacturing_order', 'MO-2025-001');

// Listen for order updates
socket.on('manufacturing_order_update', (data) => {
  console.log('Order update:', data);
  // Update order status in UI
});
```

### **REST API for Backend Services**

#### **Send Broadcast Notification**
```bash
POST http://localhost:3006/api/notifications/broadcast
Content-Type: application/json

{
  "room": "manufacturing_managers",
  "event": "notification",
  "data": {
    "title": "Production Alert",
    "message": "Line 3 has exceeded target by 15%",
    "priority": "medium",
    "timestamp": "2025-09-20T18:45:00Z"
  }
}
```

#### **Send User-Specific Notification**
```bash
POST http://localhost:3006/api/notifications/user
Content-Type: application/json

{
  "userId": "operator_123",
  "event": "notification",
  "data": {
    "title": "Work Order Assignment",
    "message": "New work order WO-2025-157 assigned to you",
    "priority": "high",
    "actionUrl": "/work-orders/WO-2025-157"
  }
}
```

---

## 🚀 **Frontend Integration Examples**

### **React Hook for Notifications**
```javascript
import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

export const useNotifications = (token) => {
  const [socket, setSocket] = useState(null);
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    const newSocket = io('ws://localhost:3006', {
      auth: { token }
    });

    // Listen for all notification types
    newSocket.on('notification', (data) => {
      setNotifications(prev => [data, ...prev].slice(0, 50)); // Keep last 50
    });

    newSocket.on('manufacturing_order_update', (data) => {
      // Update order status in real-time
      console.log('MO Update:', data);
    });

    setSocket(newSocket);

    return () => newSocket.close();
  }, [token]);

  return { socket, notifications };
};
```

### **Dashboard Real-Time Updates**
```javascript
export const Dashboard = () => {
  const { socket } = useNotifications(userToken);
  const [metrics, setMetrics] = useState({});

  useEffect(() => {
    if (socket) {
      socket.on('dashboard_update', (data) => {
        setMetrics(data.metrics);
      });
    }
  }, [socket]);

  return (
    <div>
      <KPIWidget value={metrics.efficiency} label="Efficiency" />
      <KPIWidget value={metrics.onTimeDelivery} label="On-Time Delivery" />
      <KPIWidget value={metrics.qualityRate} label="Quality Rate" />
    </div>
  );
};
```

---

## ⚡ **Performance & Scalability**

### **Current Setup:**
- **Single Server Mode**: No Redis adapter (simplified for development)
- **Anonymous Access**: Allows testing without authentication
- **In-Memory Rooms**: Fast local room management
- **Auto-Reconnection**: Built-in connection resilience

### **Production Enhancements:**
```javascript
// Add Redis adapter for horizontal scaling
import { createAdapter } from '@socket.io/redis-adapter';
import { createClient } from 'redis';

const pubClient = createClient({ url: process.env.REDIS_URL });
const subClient = pubClient.duplicate();
io.adapter(createAdapter(pubClient, subClient));
```

---

## 🛠️ **Integration with Manufacturing Service**

### **Example: Send Notification When Order Created**
```javascript
// In manufacturing controller
import axios from 'axios';

async createOrder(req, res) {
  const result = await this.manufacturingService.createManufacturingOrder(req.body);
  
  if (result.success) {
    // Send real-time notification
    await axios.post('http://localhost:3006/api/notifications/broadcast', {
      room: 'manufacturing_managers',
      event: 'notification',
      data: {
        title: 'New Manufacturing Order',
        message: `Order ${result.data.id} created for ${result.data.quantity} units`,
        priority: 'medium'
      }
    });
    
    res.status(201).json(result);
  }
}
```

---

## 🔧 **Testing WebSocket Functionality**

### **Using Browser Developer Tools**
```javascript
// Open browser console and connect
const socket = io('ws://localhost:3006');

// Listen for connection
socket.on('connect', () => {
  console.log('Connected:', socket.id);
});

// Subscribe to manufacturing orders
socket.emit('subscribe_manufacturing_order', 'MO-2025-001');

// Listen for updates
socket.on('manufacturing_order_update', (data) => {
  console.log('Order update received:', data);
});
```

### **Testing with Postman (REST API)**
```json
POST http://localhost:3006/api/notifications/broadcast
{
  "room": "guests",
  "event": "notification",
  "data": {
    "title": "Test Notification",
    "message": "This is a test message",
    "timestamp": "2025-09-20T18:50:00Z"
  }
}
```

---

## 📊 **Monitoring & Health**

### **Health Check Response**
```json
{
  "status": "healthy",
  "service": "notification-service",
  "connectedClients": 12,
  "timestamp": "2025-09-20T18:55:00Z",
  "port": 3006
}
```

### **Key Metrics to Monitor**
- Connected clients count
- Message delivery rate
- Room subscription counts
- Connection errors
- Memory usage

---

## 🎯 **Manufacturing-Specific Benefits**

✅ **Instant Communication** - No polling, immediate updates  
✅ **Role-Based Targeting** - Send alerts only to relevant users  
✅ **Production Efficiency** - Real-time bottleneck identification  
✅ **Quality Assurance** - Immediate defect notifications  
✅ **Inventory Management** - Proactive stock management  
✅ **Operator Coordination** - Seamless shift handovers  
✅ **Management Visibility** - Live production dashboards  
✅ **Emergency Alerts** - Critical issue escalation  

The notification service transforms the manufacturing platform from a traditional request-response system into a **real-time, event-driven manufacturing ecosystem** where every stakeholder stays informed and coordinated.

---

*Service Status: ✅ Active on Port 3006*  
*Last Updated: September 20, 2025*