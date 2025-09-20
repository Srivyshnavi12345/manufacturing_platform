import useAuthStore from '../store/authStore';

export const useAuth = () => {
  const store = useAuthStore();
  
  return {
    user: store.user,
    token: store.token,
    isLoading: store.isLoading,
    error: store.error,
    isAuthenticated: !!store.user,
    login: store.login,
    register: store.register,
    forgotPassword: store.forgotPassword,
    resetPassword: store.resetPassword,
    logout: store.logout,
    initializeAuth: store.initializeAuth,
    clearError: store.clearError
  };
};
