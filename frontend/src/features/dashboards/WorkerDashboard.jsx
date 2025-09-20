import React from 'react';
import { useAuth } from '../auth/hooks/useAuth';
import './dashboard-shared.css'; // ← Change this line

const WorkerDashboard = () => {
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1>Production Worker Dashboard</h1>
        <div className="user-info">
          <span>Welcome, {user?.full_name}!</span>
          <span className="user-role">Role: {user?.role_display || 'Production Worker'}</span>
          <button className="logout-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>

      <div className="dashboard-content">
        <div className="success-card worker-card">
          <h2>⚒️ Worker Dashboard</h2>
          <p>Access your assigned tasks and work orders.</p>
          
          <div className="user-details">
            <h3>User Details:</h3>
            <p><strong>Name:</strong> {user?.full_name}</p>
            <p><strong>Email:</strong> {user?.email || 'N/A'}</p>
            <p><strong>Role:</strong> Production Worker</p>
          </div>

          <div className="features">
            <h3>Worker Responsibilities:</h3>
            <ul>
              <li>✅ Execute assigned work orders</li>
              <li>⏱️ Track time on operations</li>
              <li>💬 Report issues and delays</li>
              <li>📝 Update work order status</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WorkerDashboard;
