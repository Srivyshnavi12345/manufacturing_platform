import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface User {
  id: string;
  loginId: string;
  email: string;
  fullName: string;
  userType: 'business_owner' | 'manufacturing_manager' | 'production_planner' | 'operator' | 'inventory_manager' | 'quality_controller';
  avatar?: string;
  lastLogin?: string;
}

interface SessionInfo {
  activeUsers: number;
  sessionCreated: string;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  token: string | null;
  sessionInfo: SessionInfo | null;
  login: (loginId: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signup: (data: { loginId: string; email: string; password: string; confirmPassword: string; fullName: string; userType: string }) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  forgotPassword: (email: string) => Promise<{ success: boolean; error?: string }>;
  verifyOTP: (otp: string) => Promise<{ success: boolean; error?: string }>;
  resetPassword: (email: string, otp: string, newPassword: string) => Promise<{ success: boolean; error?: string }>;
  currentEmail: string | null; // Store email for password reset flow
  // New session management methods
  refreshSession: () => Promise<boolean>;
  hasPermission: (permission: string) => boolean;
  hasRole: (roles: string[]) => boolean;
  getDashboardData: () => Promise<any>;
}

// Role permissions mapping (matches backend)
const ROLE_PERMISSIONS: Record<string, string[]> = {
  'business_owner': [
    'dashboard:view', 'dashboard:analytics', 'manufacturing_orders:create',
    'manufacturing_orders:read', 'manufacturing_orders:update', 'manufacturing_orders:delete',
    'work_orders:create', 'work_orders:read', 'work_orders:update', 'work_orders:assign',
    'inventory:read', 'inventory:update', 'inventory:manage', 'users:read', 'users:manage',
    'reports:view', 'reports:generate', 'system:configure'
  ],
  'manufacturing_manager': [
    'dashboard:view', 'dashboard:analytics', 'manufacturing_orders:create',
    'manufacturing_orders:read', 'manufacturing_orders:update', 'work_orders:create',
    'work_orders:read', 'work_orders:update', 'work_orders:assign', 'inventory:read',
    'inventory:update', 'reports:view', 'reports:generate', 'quality:read', 'quality:approve'
  ],
  'quality_controller': [
    'dashboard:view', 'manufacturing_orders:read', 'work_orders:read', 'work_orders:update',
    'quality:read', 'quality:update', 'quality:approve', 'quality:reject', 'reports:view',
    'inspection:create', 'inspection:read', 'inspection:update'
  ],
  'production_planner': [
    'dashboard:view', 'manufacturing_orders:create', 'manufacturing_orders:read',
    'manufacturing_orders:update', 'work_orders:read', 'work_orders:update',
    'work_orders:assign', 'inventory:read', 'reports:view', 'schedule:create', 'schedule:update'
  ],
  'inventory_manager': [
    'dashboard:view', 'manufacturing_orders:read', 'work_orders:read', 'inventory:read',
    'inventory:update', 'inventory:manage', 'inventory:adjust', 'inventory:transfer',
    'reports:view', 'procurement:create', 'procurement:read'
  ],
  'operator': [
    'dashboard:view', 'work_orders:read', 'work_orders:update', 'work_orders:mine',
    'quality:basic', 'time_tracking:create', 'time_tracking:read'
  ]
};

// API Configuration
const API_BASE_URL = 'http://localhost:3010/api';

// API Helper function with token management
const apiCall = async (endpoint: string, options: RequestInit = {}, requiresAuth = false) => {
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...options.headers as Record<string, string>,
    };

    // Add auth token if required
    if (requiresAuth) {
      const token = useAuthStore.getState().token;
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers,
      ...options,
    });

    const data = await response.json();
    
    if (!response.ok) {
      // Handle token expiration
      if (response.status === 401 && requiresAuth) {
        useAuthStore.getState().logout();
        return { success: false, error: 'Session expired. Please login again.' };
      }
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
      sessionInfo: null,

      login: async (loginId: string, password: string) => {
        const result = await apiCall('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ loginId, password }),
        });

        if (result.success && result.data) {
          const { user, token, sessionInfo } = result.data.data;
          set({ 
            user: {
              id: user.id,
              loginId: user.loginId,
              email: user.email,
              fullName: user.fullName,
              userType: user.userType,
              lastLogin: user.lastLogin,
            }, 
            isAuthenticated: true, 
            token,
            sessionInfo: sessionInfo || null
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

        const result = await apiCall('/auth/register', {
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

        const result = await apiCall('/auth/forgot-password', {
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

        const result = await apiCall('/auth/reset-password', {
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

      logout: async () => {
        try {
          // Call logout API to clear session on server
          await apiCall('/auth/logout', {
            method: 'POST',
          }, true);
        } catch (error) {
          console.warn('Logout API call failed, clearing local session anyway');
        }
        
        // Clear local state
        set({ 
          user: null, 
          isAuthenticated: false, 
          token: null, 
          currentEmail: null,
          sessionInfo: null
        });
      },

      // Session management methods
      refreshSession: async () => {
        try {
          const result = await apiCall('/auth/profile', {
            method: 'GET',
          }, true);

          if (result.success && result.data) {
            const { user } = result.data.data;
            set({ 
              user: {
                id: user.id,
                loginId: user.email, // Fallback if loginId not available
                email: user.email,
                fullName: `${user.firstName} ${user.lastName}`,
                userType: user.role,
              }
            });
            return true;
          }
          return false;
        } catch (error) {
          console.error('Session refresh failed:', error);
          return false;
        }
      },

      // Permission checking
      hasPermission: (permission: string) => {
        const { user } = get();
        if (!user) return false;
        
        const userPermissions = ROLE_PERMISSIONS[user.userType] || [];
        return userPermissions.includes(permission);
      },

      // Role checking
      hasRole: (roles: string[]) => {
        const { user } = get();
        if (!user) return false;
        
        return roles.includes(user.userType);
      },

      // Get role-specific dashboard data
      getDashboardData: async () => {
        try {
          const result = await apiCall('/dashboard', {
            method: 'GET',
          }, true);

          if (result.success) {
            return result.data;
          }
          return null;
        } catch (error) {
          console.error('Dashboard data fetch failed:', error);
          return null;
        }
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ 
        user: state.user, 
        isAuthenticated: state.isAuthenticated, 
        token: state.token,
        sessionInfo: state.sessionInfo
      }),
    }
  )
);