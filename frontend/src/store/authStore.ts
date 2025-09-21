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

          // Find matching mock user
          const mockUser = MOCK_USERS.find(u => 
            (u.loginId === loginId || u.email === loginId) && u.password === password
          );

          if (mockUser) {
            // Type assertion to ensure userType matches the expected union type
            const userType = mockUser.userType as User['userType'];
            
            set({ 
              user: {
                id: mockUser.id,
                loginId: mockUser.loginId,
                email: mockUser.email,
                fullName: mockUser.fullName,
                userType,
                lastLogin: mockUser.lastLogin,
              }, 
              isAuthenticated: true, 
              token: 'mock-jwt-token',
              sessionInfo: {
                activeUsers: MOCK_USERS.length,
                sessionCreated: new Date().toISOString()
              }
            });
            return { success: true };
          }
          return { success: false, error: 'Invalid credentials' };
        } catch (error) {
          console.error('Login error:', error);
          return { success: false, error: 'An error occurred during login' };
        }
      },

      logout: async () => {
        set({ 
          user: null, 
          isAuthenticated: false, 
          token: null, 
          currentEmail: null,
          sessionInfo: null
        });
      },

      refreshSession: async () => {
        const state = get();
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