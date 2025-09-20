import React from 'react';
import { useAuth } from '../auth/hooks/useAuth';
import './dashboard-layout.css';

const DashboardLayout = ({ children, user, navigationItems, roleColor }) => {
  const { logout } = useAuth();

  const handleLogout = () => {
    logout();
  };

  return (
    <div className="dashboard-layout" style={{ '--role-color': roleColor }}>
      <div className="dashboard-header">
        <div className="header-left">
          <h1 className="company-logo">Odoo Manufacturing</h1>
        </div>
        
        <div className="header-center">
          <nav className="main-navigation">
            {navigationItems.map((item, index) => (
              <a key={index} href={item.path} className="nav-item">
                <span className="nav-icon">{item.icon}</span>
                <span className="nav-label">{item.label}</span>
              </a>
            ))}
          </nav>
        </div>

        <div className="header-right">
          <div className="user-profile">
            <img 
              src={user?.avatar || `https://ui-avatars.com/api/?name=${user?.full_name}&background=7b4397&color=fff`} 
              alt={user?.full_name}
              className="user-avatar"
            />
            <div className="user-info">
              <span className="user-name">{user?.full_name}</span>
              <span className="user-role">{user?.role_display}</span>
            </div>
            <button className="logout-btn" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </div>

      <main className="dashboard-main">
        {children}
      </main>
    </div>
  );
};

export default DashboardLayout;
