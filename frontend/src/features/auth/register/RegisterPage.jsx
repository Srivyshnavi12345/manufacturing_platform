import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import './register.css';

const RegisterPage = () => {
  const [formData, setFormData] = useState({
    loginId: '',
    email: '',
    password: '',
    confirmPassword: ''
  });

  const { register, isLoading, error, clearError } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    clearError();
    
    if (formData.password !== formData.confirmPassword) {
      alert('Passwords do not match');
      return;
    }

    const result = register(formData);
    
    if (result.success) {
      navigate('/worker-dashboard'); // New users default to worker role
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
        
        <div className="register-container">
          <div className="auth-card register-card">
            <h2>Sign up Page</h2>
            
            {error && <div className="error-message">{error}</div>}
            
            <form className="auth-form" onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="loginId">Enter Login Id</label>
                <input
                  type="text"
                  id="loginId"
                  name="loginId"
                  className="form-input"
                  value={formData.loginId}
                  onChange={handleChange}
                  placeholder="Username (6-12 characters)"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="email">Enter Email Id</label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  className="form-input"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Email address"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="password">Enter Password</label>
                <input
                  type="password"
                  id="password"
                  name="password"
                  className="form-input"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Password (8+ characters)"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="confirmPassword">Re-Enter Password</label>
                <input
                  type="password"
                  id="confirmPassword"
                  name="confirmPassword"
                  className="form-input"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Confirm password"
                  required
                />
              </div>

              <button type="submit" className="auth-button" disabled={isLoading}>
                {isLoading ? 'Creating Account...' : 'SIGN UP'}
              </button>
            </form>

            <div className="auth-links">
              <button 
                type="button" 
                className="auth-link" 
                onClick={() => navigate('/login')}
              >
                Already have an account? Login
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
