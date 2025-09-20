import React from 'react';
import { useAuth } from '../auth/hooks/useAuth';
import './dashboard-shared.css'; // ← Change this line

const ManufacturingDashboard = () => {
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1>Manufacturing Manager Dashboard</h1>
        <div className="user-info">
          <span>Welcome, {user?.full_name}!</span>
          <span className="user-role">Role: {user?.role_display || 'Manufacturing Manager'}</span>
          <button className="logout-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>

      <div className="dashboard-content">
        <div className="success-card">
          <h2>🎉 Login Successful!</h2>
          <p>Welcome to the Manufacturing Management System.</p>
          
          <div className="user-details">
            <h3>User Details:</h3>
            <p><strong>Name:</strong> {user?.full_name}</p>
            <p><strong>Email:</strong> {user?.email || 'N/A'}</p>
            <p><strong>Username:</strong> {user?.username}</p>
            <p><strong>Role:</strong> Manufacturing Manager</p>
          </div>

          <div className="features">
            <h3>Available Features:</h3>
            <ul>
              <li>📋 Create and manage manufacturing orders</li>
              <li>⚒️ Assign work orders to operators</li>
              <li>📊 Monitor production metrics</li>
              <li>🏭 Manage work centers and resources</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ManufacturingDashboard;
