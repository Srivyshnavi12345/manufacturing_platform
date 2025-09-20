import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface User {
  id: string;
  loginId: string;
  email: string;
  fullName: string;
  userType: 'business_owner' | 'manufacturing_manager' | 'production_planner' | 'operator' | 'inventory_manager' | 'quality_controller';
  avatar?: string;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  token: string | null;
  login: (loginId: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signup: (data: { loginId: string; email: string; password: string; confirmPassword: string; fullName: string; userType: string }) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  forgotPassword: (email: string) => Promise<{ success: boolean; error?: string }>;
  verifyOTP: (otp: string) => Promise<{ success: boolean; error?: string }>;
  resetPassword: (email: string, otp: string, newPassword: string) => Promise<{ success: boolean; error?: string }>;
  currentEmail: string | null; // Store email for password reset flow
}

// API Configuration
const API_BASE_URL = 'http://localhost:3010/api/auth';

// API Helper function
const apiCall = async (endpoint: string, options: RequestInit = {}) => {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    });

    const data = await response.json();
    
    if (!response.ok) {
      return { success: false, error: data.message || data.error || 'An error occurred' };
    }
    
    return { success: true, data };
  } catch (error) {
    console.error('API Error:', error);
    return { success: false, error: 'Network error. Please check if the server is running.' };
  }
};

// Validation functions
const validateLoginId = (loginId: string): string | null => {
  if (loginId.length < 6 || loginId.length > 12) {
    return 'Login ID must be between 6-12 characters';
  }
  return null;
};

const validateEmail = (email: string): string | null => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return 'Please enter a valid email address';
  }
  return null;
};

const validatePassword = (password: string): string | null => {
  if (password.length < 8) {
    return 'Password must be at least 8 characters long';
  }
  if (!/[a-z]/.test(password)) {
    return 'Password must contain at least one lowercase letter';
  }
  if (!/[A-Z]/.test(password)) {
    return 'Password must contain at least one uppercase letter';
  }
  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    return 'Password must contain at least one special character';
  }
  return null;
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      token: null,
      currentEmail: null,

      login: async (loginId: string, password: string) => {
        const result = await apiCall('/login', {
          method: 'POST',
          body: JSON.stringify({ loginId, password }),
        });

        if (result.success && result.data) {
          const { user, token } = result.data.data;
          set({ 
            user: {
              id: user.id,
              loginId: user.loginId,
              email: user.email,
              fullName: user.fullName,
              userType: user.userType,
            }, 
            isAuthenticated: true, 
            token 
          });
          return { success: true };
        }

        return result;
      },

      signup: async (data) => {
        // Client-side validation
        const loginIdError = validateLoginId(data.loginId);
        if (loginIdError) {
          return { success: false, error: loginIdError };
        }

        const emailError = validateEmail(data.email);
        if (emailError) {
          return { success: false, error: emailError };
        }

        const passwordError = validatePassword(data.password);
        if (passwordError) {
          return { success: false, error: passwordError };
        }

        if (data.password !== data.confirmPassword) {
          return { success: false, error: 'Passwords do not match' };
        }

        const result = await apiCall('/register', {
          method: 'POST',
          body: JSON.stringify({
            loginId: data.loginId,
            email: data.email,
            password: data.password,
            fullName: data.fullName,
            userType: data.userType,
          }),
        });

        if (result.success && result.data) {
          const { user, token } = result.data.data;
          set({ 
            user: {
              id: user.id,
              loginId: user.loginId,
              email: user.email,
              fullName: user.fullName,
              userType: user.userType,
            }, 
            isAuthenticated: true, 
            token 
          });
          return { success: true };
        }

        return result;
      },

      forgotPassword: async (email: string) => {
        const emailError = validateEmail(email);
        if (emailError) {
          return { success: false, error: emailError };
        }

        const result = await apiCall('/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email }),
        });

        if (result.success) {
          set({ currentEmail: email }); // Store email for password reset flow
        }

        return result;
      },

      verifyOTP: async (otp: string) => {
        // This is just for verification step, actual password reset happens in resetPassword
        if (!otp || otp.length !== 6) {
          return { success: false, error: 'Please enter a 6-digit OTP' };
        }
        
        // Return success to proceed to password reset step
        // The actual OTP verification happens in resetPassword
        return { success: true };
      },

      resetPassword: async (email: string, otp: string, newPassword: string) => {
        const passwordError = validatePassword(newPassword);
        if (passwordError) {
          return { success: false, error: passwordError };
        }

        const result = await apiCall('/reset-password', {
          method: 'POST',
          body: JSON.stringify({
            email,
            otp,
            newPassword,
          }),
        });

        if (result.success) {
          set({ currentEmail: null }); // Clear stored email after successful reset
        }

        return result;
      },

      logout: () => {
        set({ user: null, isAuthenticated: false, token: null, currentEmail: null });
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ 
        user: state.user, 
        isAuthenticated: state.isAuthenticated, 
        token: state.token 
      }),
    }
  )
);