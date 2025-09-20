import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { roleBasedNavigation } from '../../../data/mockUsers';
import './login.css';

const LoginPage = () => {
  const [formData, setFormData] = useState({
    loginId: '',
    password: ''
  });

  const { login, isLoading, error, clearError } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    clearError();
    
    const result = login(formData);
    
    if (result.success) {
      // Navigate based on user role
      const userRole = roleBasedNavigation[result.user.user_type];
      if (userRole) {
        navigate(userRole.homeRoute);
      } else {
        navigate('/worker-dashboard'); // Default fallback
      }
    }
    // Error will be displayed automatically from store
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    clearError();
  };

  return (
    <div className="auth-container">
      <div className="auth-wrapper">
        <div className="app-logo">Odoo Manufacturing</div>
        
        <div className="auth-card">
          <h2>Login Page</h2>
          
          {error && <div className="error-message">{error}</div>}
          
          <form className="auth-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="loginId">Login Id</label>
              <input
                type="text"
                id="loginId"
                name="loginId"
                className="form-input"
                value={formData.loginId}
                onChange={handleChange}
                placeholder="Enter username or email"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                type="password"
                id="password"
                name="password"
                className="form-input"
                value={formData.password}
                onChange={handleChange}
                placeholder="Enter password"
                required
              />
            </div>

            <button type="submit" className="auth-button" disabled={isLoading}>
              {isLoading ? 'Signing In...' : 'SIGN IN'}
            </button>
          </form>

          <div className="auth-links">
            <button 
              type="button" 
              className="auth-link" 
              onClick={() => navigate('/forgot-password')}
            >
              Forgot Password ?
            </button>
            <span className="auth-separator">|</span>
            <button 
              type="button" 
              className="auth-link" 
              onClick={() => navigate('/register')}
            >
              Sign Up
            </button>
          </div>


        </div>
      </div>
    </div>
  );
};

export default LoginPage;
