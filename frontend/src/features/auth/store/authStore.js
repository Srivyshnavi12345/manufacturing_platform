import { mockUsers, otpStorage } from '../../../data/mockUsers';

// Simple static authentication store
export const useAuthStore = (create) => create((set, get) => ({
  // State
  user: null,
  token: null,
  isLoading: false,
  error: null,

  // Simple login with static data
  login: (credentials) => {
    set({ isLoading: true, error: null });
    
    // Find user in static data
    const user = mockUsers.find(u => 
      (u.username === credentials.loginId || u.email === credentials.loginId) && 
      u.password === credentials.password
    );
    
    if (user) {
      // Success - set user data
      const { password, ...userWithoutPassword } = user;
      set({ 
        user: userWithoutPassword, 
        token: `token_${user.id}`, 
        isLoading: false, 
        error: null 
      });
      localStorage.setItem('token', `token_${user.id}`);
      localStorage.setItem('user', JSON.stringify(userWithoutPassword));
      return { success: true, user: userWithoutPassword };
    } else {
      // Failed - set error
      set({ 
        error: 'Invalid login credentials', 
        isLoading: false 
      });
      return { success: false, error: 'Invalid login credentials' };
    }
  },

  // Simple register with static data
  register: (userData) => {
    set({ isLoading: true, error: null });
    
    // Check if user exists
    const exists = mockUsers.find(u => 
      u.email === userData.email || u.username === userData.loginId
    );
    
    if (exists) {
      set({ 
        error: 'User already exists', 
        isLoading: false 
      });
      return { success: false, error: 'User already exists' };
    }
    
    // Create new user
    const newUser = {
      id: Date.now(),
      username: userData.loginId,
      email: userData.email,
      password: userData.password,
      full_name: userData.loginId,
      user_type: 'worker',
      role_display: 'Production Worker'
    };
    
    mockUsers.push(newUser);
    const { password, ...userWithoutPassword } = newUser;
    
    set({ 
      user: userWithoutPassword, 
      token: `token_${newUser.id}`, 
      isLoading: false, 
      error: null 
    });
    
    localStorage.setItem('token', `token_${newUser.id}`);
    localStorage.setItem('user', JSON.stringify(userWithoutPassword));
    
    return { success: true, user: userWithoutPassword };
  },

  // Simple forgot password
  forgotPassword: (email) => {
    set({ isLoading: true, error: null });
    
    const user = mockUsers.find(u => u.email === email);
    if (user) {
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      otpStorage[email] = { otp, expires: Date.now() + 300000 };
      
      console.log(`🔐 OTP for ${email}: ${otp}`);
      console.log(`📱 Enter this OTP: ${otp}`);
      
      set({ isLoading: false, error: null });
      return { success: true, message: 'OTP sent to console', otp };
    } else {
      set({ error: 'Email not found', isLoading: false });
      return { success: false, error: 'Email not found' };
    }
  },

  // Simple reset password
  resetPassword: (email, otp, newPassword) => {
    set({ isLoading: true, error: null });
    
    const stored = otpStorage[email];
    if (!stored || stored.otp !== otp || Date.now() > stored.expires) {
      set({ error: 'Invalid or expired OTP', isLoading: false });
      return { success: false, error: 'Invalid or expired OTP' };
    }
    
    const user = mockUsers.find(u => u.email === email);
    if (user) {
      user.password = newPassword;
      delete otpStorage[email];
      set({ isLoading: false, error: null });
      return { success: true, message: 'Password reset successfully' };
    }
    
    set({ error: 'User not found', isLoading: false });
    return { success: false, error: 'User not found' };
  },

  // Logout
  logout: () => {
    set({ user: null, token: null, error: null });
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },

  // Initialize auth from localStorage
  initializeAuth: () => {
    const token = localStorage.getItem('token');
    const userStr = localStorage.getItem('user');
    if (token && userStr) {
      try {
        const user = JSON.parse(userStr);
        set({ token, user });
      } catch (error) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    }
  },

  clearError: () => set({ error: null })
}));

// Import create from zustand
import { create } from 'zustand';
export default useAuthStore(create);
