import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './features/auth/hooks/useAuth';
import { roleBasedNavigation } from './data/mockUsers';

// Auth Pages
import LoginPage from './features/auth/login/LoginPage';
import RegisterPage from './features/auth/register/Registerpage';
import ForgotPasswordPage from './features/auth/forgot-password/ForgotPasswordPage';

// Role-based Dashboards
import ManufacturingDashboard from './features/dashboards/ManufacturingDashboard';
import WorkerDashboard from './features/dashboards/WorkerDashboard';
import InventoryDashboard from './features/dashboards/InventoryDashboard';
import BusinessDashboard from './features/dashboards/BusinessDashboard';

// Global Styles
import './shared/styles/auth-common.css';
import './App.css';

function App() {
  const { initializeAuth } = useAuth();

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  return (
    <Router>
      <div className="App">
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          
          {/* Protected Role-based Routes */}
          <Route path="/manufacturing-dashboard" element={
            <ProtectedRoute allowedRoles={['manufacturing_manager']}>
              <ManufacturingDashboard />
            </ProtectedRoute>
          } />
          
          <Route path="/worker-dashboard" element={
            <ProtectedRoute allowedRoles={['worker']}>
              <WorkerDashboard />
            </ProtectedRoute>
          } />
          
          <Route path="/inventory-dashboard" element={
            <ProtectedRoute allowedRoles={['inventory_manager']}>
              <InventoryDashboard />
            </ProtectedRoute>
          } />
          
          <Route path="/business-dashboard" element={
            <ProtectedRoute allowedRoles={['business_manager']}>
              <BusinessDashboard />
            </ProtectedRoute>
          } />
          
          {/* Default Route - Redirect based on user role */}
          <Route path="/" element={<RoleBasedRedirect />} />
          <Route path="*" element={<RoleBasedRedirect />} />
        </Routes>
      </div>
    </Router>
  );
}

// Protected Route Component with Role Check
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.user_type)) {
    // Redirect to user's appropriate dashboard
    const userRole = roleBasedNavigation[user?.user_type];
    return <Navigate to={userRole?.homeRoute || '/login'} replace />;
  }

  return children;
};

// Role-based Redirect Component
const RoleBasedRedirect = () => {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const userRole = roleBasedNavigation[user?.user_type];
  return <Navigate to={userRole?.homeRoute || '/login'} replace />;
};

export default App;
