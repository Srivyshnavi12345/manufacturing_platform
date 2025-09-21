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
  currentEmail: string | null;
  login: (loginId: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signup: (userData: {
    loginId: string;
    email: string;
    password: string;
    confirmPassword: string;
    fullName: string;
    userType: string;
  }) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<boolean>;
  hasPermission: (permission: string) => boolean;
  hasRole: (roles: string[]) => boolean;
}

// Mock users for testing
const MOCK_USERS = [
  {
    id: '1',
    loginId: 'admin123',
    email: 'admin@manufacturing.com',
    password: 'Admin@123',
    fullName: 'Admin User',
    userType: 'business_owner',
    lastLogin: '2025-09-21T10:00:00Z'
  },
  {
    id: '2',
    loginId: 'manager1',
    email: 'manager@manufacturing.com',
    password: 'Manager@123',
    fullName: 'Manufacturing Manager',
    userType: 'manufacturing_manager',
    lastLogin: '2025-09-21T09:45:00Z'
  },
  {
    id: '3',
    loginId: 'planner1',
    email: 'planner@manufacturing.com',
    password: 'Planner@123',
    fullName: 'Production Planner',
    userType: 'production_planner',
    lastLogin: '2025-09-21T09:30:00Z'
  },
  {
    id: '4',
    loginId: 'operator1',
    email: 'operator@manufacturing.com',
    password: 'Operator@123',
    fullName: 'Shop Floor Operator',
    userType: 'operator',
    lastLogin: '2025-09-21T09:15:00Z'
  },
  {
    id: '5',
    loginId: 'inventory1',
    email: 'inventory@manufacturing.com',
    password: 'Inventory@123',
    fullName: 'Inventory Manager',
    userType: 'inventory_manager',
    lastLogin: '2025-09-21T09:00:00Z'
  },
  {
    id: '6',
    loginId: 'quality1',
    email: 'quality@manufacturing.com',
    password: 'Quality@123',
    fullName: 'Quality Controller',
    userType: 'quality_controller',
    lastLogin: '2025-09-21T08:45:00Z'
  }
];

// Utility function to validate JWT token format
const isValidJWTFormat = (token: string): boolean => {
  if (!token || typeof token !== 'string') return false;
  if (token === 'mock-jwt-token') return false;
  
  // JWT tokens have 3 parts separated by dots
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  
  // Each part should be base64-like (not empty)
  return parts.every(part => part.length > 0);
};

// Role permissions mapping
const ROLE_PERMISSIONS: Record<string, string[]> = {
  'business_owner': [
    'dashboard:view', 'dashboard:analytics', 'manufacturing_orders:create',
    'manufacturing_orders:read', 'manufacturing_orders:update', 'manufacturing_orders:delete',
    'work_orders:create', 'work_orders:read', 'work_orders:update', 'work_orders:assign'
  ]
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
        try {
          // Clear any existing state first
          set({ 
            user: null, 
            isAuthenticated: false, 
            token: null, 
            sessionInfo: null 
          });

          // Make real API call to backend
          const response = await fetch('http://localhost:3010/api/auth/login', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              loginId,
              password
            }),
            credentials: 'include'
          });

          const data = await response.json();

          if (response.ok && data.success) {
            // Extract user info and token from API response
            const { user, token } = data.data;
            
            // Validate token format before storing
            if (!isValidJWTFormat(token)) {
              console.error('🚨 Invalid JWT token received from server:', token);
              return { success: false, error: 'Invalid token format received' };
            }
            
            set({ 
              user: {
                id: user.id,
                loginId: user.loginId || user.email,
                email: user.email,
                fullName: user.fullName,
                userType: user.userType,
                lastLogin: user.lastLogin,
              }, 
              isAuthenticated: true, 
              token: token,
              sessionInfo: {
                activeUsers: 1,
                sessionCreated: new Date().toISOString()
              }
            });
            return { success: true };
          } else {
            return { success: false, error: data.message || 'Login failed' };
          }
        } catch (error) {
          console.error('Login error:', error);
          return { success: false, error: 'Network error occurred during login' };
        }
      },

      signup: async (userData: {
        loginId: string;
        email: string;
        password: string;
        confirmPassword: string;
        fullName: string;
        userType: string;
      }) => {
        try {
          // Validate passwords match
          if (userData.password !== userData.confirmPassword) {
            return { success: false, error: 'Passwords do not match' };
          }

          // Make API call to register endpoint
          const response = await fetch('http://localhost:3010/api/auth/register', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              loginId: userData.loginId,
              email: userData.email,
              password: userData.password,
              fullName: userData.fullName,
              userType: userData.userType
            }),
            credentials: 'include'
          });

          const data = await response.json();

          if (response.ok && data.success) {
            console.log('✅ User registered successfully:', data.data.user);
            return { success: true };
          } else {
            return { success: false, error: data.message || data.error || 'Registration failed' };
          }
        } catch (error) {
          console.error('Registration error:', error);
          return { success: false, error: 'Network error occurred during registration' };
        }
      },

      logout: async () => {
        try {
          const state = get();
          if (state.token) {
            // Make real API call to logout
            await fetch('http://localhost:3010/api/auth/logout', {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${state.token}`,
                'Content-Type': 'application/json',
              },
              credentials: 'include'
            });
          }
        } catch (error) {
          console.error('Logout API error:', error);
          // Continue with local logout even if API call fails
        } finally {
          // Always clear local state
          set({ 
            user: null, 
            isAuthenticated: false, 
            token: null, 
            currentEmail: null,
            sessionInfo: null
          });
        }
      },

      refreshSession: async () => {
        const state = get();
        
        // Check if current token is valid format
        if (state.token && !isValidJWTFormat(state.token)) {
          console.log('🧹 Invalid token detected, clearing session');
          await get().logout();
          return false;
        }
        
        if (state.sessionInfo && state.user) {
          const sessionTime = new Date(state.sessionInfo.sessionCreated).getTime();
          const now = new Date().getTime();
          if (now - sessionTime > 24 * 60 * 60 * 1000) {
            await get().logout();
            return false;
          }
          return true;
        }
        await get().logout();
        return false;
      },

      hasPermission: (permission: string) => {
        const { user } = get();
        if (!user) return false;
        const userPermissions = ROLE_PERMISSIONS[user.userType] || [];
        return userPermissions.includes(permission);
      },

      hasRole: (roles: string[]) => {
        const { user } = get();
        if (!user) return false;
        return roles.includes(user.userType);
      }
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ 
        user: state.user, 
        isAuthenticated: state.isAuthenticated, 
        token: state.token,
        sessionInfo: state.sessionInfo
      }),
      onRehydrateStorage: () => (state) => {
        // Clear invalid/mock tokens
        if (state?.token && (
          state.token === 'mock-jwt-token' || 
          !state.token.includes('.') ||  // JWT tokens have dots
          state.token.length < 20  // JWT tokens are longer
        )) {
          console.log('🧹 Clearing invalid/mock token from storage');
          useAuthStore.getState().logout();
          return;
        }

        // Check session expiry
        if (state?.sessionInfo?.sessionCreated) {
          const sessionTime = new Date(state.sessionInfo.sessionCreated).getTime();
          const now = new Date().getTime();
          if (now - sessionTime > 24 * 60 * 60 * 1000) {
            useAuthStore.getState().logout();
          }
        }
      }
    }
  )
);