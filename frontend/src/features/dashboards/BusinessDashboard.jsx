import React from 'react';
import { useAuth } from '../auth/hooks/useAuth';
import './dashboard-shared.css'; // ← Change this line

const BusinessDashboard = () => {
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1>Business Manager Dashboard</h1>
        <div className="user-info">
          <span>Welcome, {user?.full_name}!</span>
          <span className="user-role">Role: {user?.role_display || 'Business Manager'}</span>
          <button className="logout-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>

      <div className="dashboard-content">
        <div className="success-card business-card">
          <h2>📈 Business Dashboard</h2>
          <p>Monitor overall business performance and analytics.</p>
          
          <div className="user-details">
            <h3>User Details:</h3>
            <p><strong>Name:</strong> {user?.full_name}</p>
            <p><strong>Email:</strong> {user?.email || 'N/A'}</p>
            <p><strong>Role:</strong> Business Manager</p>
          </div>

          <div className="features">
            <h3>Business Analytics:</h3>
            <ul>
              <li>📈 Production analytics</li>
              <li>📊 Performance monitoring</li>
              <li>🔍 Process traceability</li>
              <li>📋 Strategic planning</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BusinessDashboard;
