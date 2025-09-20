import React from 'react';
import { useAuth } from '../auth/hooks/useAuth';
import './dashboard.css';

const DashboardPage = () => {
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1>Manufacturing Management Dashboard</h1>
        <div className="user-info">
          <span>Welcome, {user?.full_name}!</span>
          <span className="user-role">Role: {user?.user_type?.replace('_', ' ')}</span>
          <button className="logout-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </div>

      <div className="dashboard-content">
        <div className="success-card">
          <h2>🎉 Login Successful!</h2>
          <p>You have successfully logged into the Manufacturing Management System.</p>
          
          <div className="user-details">
            <h3>User Details:</h3>
            <p><strong>Name:</strong> {user?.full_name}</p>
            <p><strong>Email:</strong> {user?.email || 'N/A'}</p>
            <p><strong>Username:</strong> {user?.username}</p>
            <p><strong>Role:</strong> {user?.user_type?.replace('_', ' ')}</p>
          </div>

          <div className="test-credentials">
            <h3>Test Credentials:</h3>
            <ul>
              <li><strong>Manager:</strong> ravi_manager / password123</li>
              <li><strong>Operator:</strong> ajay_operator / password123</li>
              <li><strong>Inventory:</strong> suma_inventory / password123</li>
              <li><strong>Owner:</strong> kavya_owner / password123</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
