import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import './forgot-password.css';

const ForgotPasswordPage = () => {
  const [step, setStep] = useState('email'); // 'email', 'otp', 'newPassword'
  const [formData, setFormData] = useState({
    email: '',
    otp: '',
    newPassword: '',
    confirmPassword: ''
  });

  const [message, setMessage] = useState('');
  const [countdown, setCountdown] = useState(0);
  const { forgotPassword, resetPassword, isLoading, error } = useAuth();
  const navigate = useNavigate();

  // Start countdown for resend OTP
  const startCountdown = () => {
    setCountdown(60);
    const timer = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    try {
      await forgotPassword(formData.email);
      setMessage('OTP has been sent to your email address. Please check your console for the OTP.');
      setStep('otp');
      startCountdown();
    } catch (error) {
      console.error('Forgot password failed:', error);
    }
  };

  const handleOTPSubmit = async (e) => {
    e.preventDefault();
    if (formData.otp.length !== 6) {
      setMessage('Please enter a valid 6-digit OTP');
      return;
    }
    setMessage('');
    setStep('newPassword');
  };

  const handlePasswordReset = async (e) => {
    e.preventDefault();
    
    if (formData.newPassword !== formData.confirmPassword) {
      setMessage('Passwords do not match');
      return;
    }

    if (formData.newPassword.length < 8) {
      setMessage('Password must be at least 8 characters long');
      return;
    }

    try {
      await resetPassword(formData.email, formData.otp, formData.newPassword);
      setMessage('Password reset successfully! Redirecting to login...');
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (error) {
      console.error('Password reset failed:', error);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setMessage('');
  };

  const handleResendOTP = async () => {
    if (countdown > 0) return;
    
    try {
      await forgotPassword(formData.email);
      setMessage('New OTP sent to your email address');
      startCountdown();
    } catch (error) {
      console.error('Resend OTP failed:', error);
    }
  };

  const handleBackToLogin = () => {
    navigate('/login');
  };

  return (
    <div className="auth-container">
      <div className="auth-wrapper">
        <div className="app-logo">App Logo</div>
        
        <div className="forgot-password-container">
          <div className="auth-card forgot-password-card">
            <h2>Forgot Password</h2>
            
            {error && <div className="error-message">{error}</div>}
            {message && <div className="success-message">{message}</div>}

            {/* Email Step */}
            {step === 'email' && (
              <form className="auth-form" onSubmit={handleEmailSubmit}>
                <div className="form-group">
                  <label htmlFor="email">Enter Email Address</label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    className="form-input"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Enter your registered email"
                    required
                  />
                </div>

                <button type="submit" className="auth-button" disabled={isLoading}>
                  {isLoading ? <div className="loading-spinner"></div> : 'SEND OTP'}
                </button>
              </form>
            )}

            {/* OTP Step */}
            {step === 'otp' && (
              <form className="auth-form" onSubmit={handleOTPSubmit}>
                <div className="form-group">
                  <label htmlFor="otp">Enter OTP</label>
                  <input
                    type="text"
                    id="otp"
                    name="otp"
                    className="form-input otp-input"
                    value={formData.otp}
                    onChange={handleChange}
                    placeholder="000000"
                    maxLength="6"
                    required
                  />
                  <div className="otp-info">
                    Check your email for the 6-digit OTP code
                  </div>
                </div>

                <button type="submit" className="auth-button" disabled={isLoading}>
                  {isLoading ? <div className="loading-spinner"></div> : 'VERIFY OTP'}
                </button>

                <div className="otp-resend">
                  <button 
                    type="button" 
                    onClick={handleResendOTP} 
                    disabled={isLoading || countdown > 0}
                    className="resend-button"
                  >
                    {countdown > 0 ? `Resend OTP in ${countdown}s` : 'Resend OTP'}
                  </button>
                </div>
              </form>
            )}

            {/* New Password Step */}
            {step === 'newPassword' && (
              <form className="auth-form" onSubmit={handlePasswordReset}>
                <div className="form-group">
                  <label htmlFor="newPassword">New Password</label>
                  <input
                    type="password"
                    id="newPassword"
                    name="newPassword"
                    className="form-input"
                    value={formData.newPassword}
                    onChange={handleChange}
                    placeholder="Enter new password"
                    required
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="confirmPassword">Confirm Password</label>
                  <input
                    type="password"
                    id="confirmPassword"
                    name="confirmPassword"
                    className="form-input"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Confirm new password"
                    required
                  />
                </div>

                <button type="submit" className="auth-button" disabled={isLoading}>
                  {isLoading ? <div className="loading-spinner"></div> : 'RESET PASSWORD'}
                </button>
              </form>
            )}

            <div className="auth-links">
              <button 
                type="button" 
                className="auth-link" 
                onClick={handleBackToLogin}
              >
                Back to Login
              </button>
            </div>
          </div>

          {/* Steps Indicator */}
          <div className="steps-indicator">
            <div className="step-container">
              <div className={`step ${step === 'email' ? 'active' : step !== 'email' ? 'completed' : ''}`}>
                <div className="step-circle">1</div>
                <div className="step-label">Enter Email</div>
              </div>
              
              <div className="step-line"></div>
              
              <div className={`step ${step === 'otp' ? 'active' : step === 'newPassword' ? 'completed' : ''}`}>
                <div className="step-circle">2</div>
                <div className="step-label">Verify OTP</div>
              </div>
              
              <div className="step-line"></div>
              
              <div className={`step ${step === 'newPassword' ? 'active' : ''}`}>
                <div className="step-circle">3</div>
                <div className="step-label">New Password</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
