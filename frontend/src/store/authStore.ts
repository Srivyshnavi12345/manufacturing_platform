import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface User {
  id: string;
  loginId: string;
  email: string;
  fullName: string;
  userType: 'business_owner' | 'manufacturing_manager' | 'production_planner' | 'operator' | 'inventory_manager';
  avatar?: string;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  login: (loginId: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signup: (data: { loginId: string; email: string; password: string; confirmPassword: string; fullName: string; userType: string }) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  forgotPassword: (email: string) => Promise<{ success: boolean; error?: string }>;
  verifyOTP: (otp: string) => Promise<{ success: boolean; error?: string }>;
}

// Mock users database
const mockUsers: (User & { password: string })[] = [
  {
    id: '1',
    loginId: 'admin001',
    email: 'admin@company.com',
    password: 'Admin@123',
    fullName: 'John Anderson',
    userType: 'business_owner',
    avatar: '/avatars/admin.jpg'
  },
  {
    id: '2',
    loginId: 'manager01',
    email: 'manager@company.com',
    password: 'Manager@123',
    fullName: 'Sarah Williams',
    userType: 'manufacturing_manager',
    avatar: '/avatars/manager.jpg'
  },
  {
    id: '3',
    loginId: 'planner01',
    email: 'planner@company.com',
    password: 'Planner@123',
    fullName: 'Mike Chen',
    userType: 'production_planner',
    avatar: '/avatars/planner.jpg'
  },
  {
    id: '4',
    loginId: 'operator01',
    email: 'operator@company.com',
    password: 'Operator@123',
    fullName: 'Emma Davis',
    userType: 'operator',
    avatar: '/avatars/operator.jpg'
  },
  {
    id: '5',
    loginId: 'inventory01',
    email: 'inventory@company.com',
    password: 'Inventory@123',
    fullName: 'Robert Johnson',
    userType: 'inventory_manager',
    avatar: '/avatars/inventory.jpg'
  }
];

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

      login: async (loginId: string, password: string) => {
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 1000));

        const user = mockUsers.find(u => u.loginId === loginId && u.password === password);
        
        if (!user) {
          return { success: false, error: 'Invalid Login ID or Password' };
        }

        const { password: _, ...userWithoutPassword } = user;
        set({ user: userWithoutPassword, isAuthenticated: true });
        return { success: true };
      },

      signup: async (data) => {
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 1000));

        // Validate login ID
        const loginIdError = validateLoginId(data.loginId);
        if (loginIdError) {
          return { success: false, error: loginIdError };
        }

        // Check if login ID is unique
        if (mockUsers.find(u => u.loginId === data.loginId)) {
          return { success: false, error: 'Login ID already exists' };
        }

        // Validate email
        const emailError = validateEmail(data.email);
        if (emailError) {
          return { success: false, error: emailError };
        }

        // Check if email is unique
        if (mockUsers.find(u => u.email === data.email)) {
          return { success: false, error: 'Email address already exists' };
        }

        // Validate password
        const passwordError = validatePassword(data.password);
        if (passwordError) {
          return { success: false, error: passwordError };
        }

        // Check password confirmation
        if (data.password !== data.confirmPassword) {
          return { success: false, error: 'Passwords do not match' };
        }

        // Create new user
        const newUser = {
          id: Date.now().toString(),
          loginId: data.loginId,
          email: data.email,
          password: data.password,
          fullName: data.fullName,
          userType: data.userType as User['userType']
        };

        mockUsers.push(newUser);
        
        const { password: _, ...userWithoutPassword } = newUser;
        set({ user: userWithoutPassword, isAuthenticated: true });
        return { success: true };
      },

      logout: () => {
        set({ user: null, isAuthenticated: false });
      },

      forgotPassword: async (email: string) => {
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 1000));

        const user = mockUsers.find(u => u.email === email);
        if (!user) {
          return { success: false, error: 'Email address not found' };
        }

        // In real app, would send OTP to email
        return { success: true };
      },

      verifyOTP: async (otp: string) => {
        // Simulate API delay
        await new Promise(resolve => setTimeout(resolve, 1000));

        // Mock OTP verification (accept "123456" as valid OTP)
        if (otp === '123456') {
          return { success: true };
        }
        
        return { success: false, error: 'Invalid OTP. Try 123456 for demo.' };
      }
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ user: state.user, isAuthenticated: state.isAuthenticated }),
    }
  )
);