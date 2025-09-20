import React from 'react';
import { useAuth } from '../auth/hooks/useAuth';
import './dashboard-shared.css'; // ← Change this line

const InventoryDashboard = () => {
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1>Inventory Manager Dashboard</h1>
        <div className="user-info">
          <span>Welcome, {user?.full_name}!</span>
          <span className="user-role">Role: {user?.role_display || 'Inventory Manager'}</span>
          <button className="logout-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>

      <div className="dashboard-content">
        <div className="success-card inventory-card">
          <h2>📦 Inventory Dashboard</h2>
          <p>Manage stock levels and inventory movements.</p>
          
          <div className="user-details">
            <h3>User Details:</h3>
            <p><strong>Name:</strong> {user?.full_name}</p>
            <p><strong>Email:</strong> {user?.email || 'N/A'}</p>
            <p><strong>Role:</strong> Inventory Manager</p>
          </div>

          <div className="features">
            <h3>Inventory Responsibilities:</h3>
            <ul>
              <li>📦 Monitor stock levels</li>
              <li>📖 Maintain stock ledger</li>
              <li>⚠️ Handle low stock alerts</li>
              <li>📊 Generate inventory reports</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InventoryDashboard;
