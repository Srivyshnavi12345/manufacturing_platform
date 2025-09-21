import { useAuthStore } from '@/store/authStore';
import { Navigate } from 'react-router-dom';

type RoleBasedRouteProps = {
  children: React.ReactNode;
  allowedRoles?: string[];
  requiredPermissions?: string[];
};

const RoleBasedRoute = ({ 
  children, 
  allowedRoles = [], 
  requiredPermissions = [] 
}: RoleBasedRouteProps) => {
  const { user, hasRole, hasPermission } = useAuthStore();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Check roles if specified
  if (allowedRoles.length > 0 && !hasRole(allowedRoles)) {
    // Redirect based on user role
    switch (user.userType) {
      case 'operator':
        return <Navigate to="/app/work-orders" replace />;
      case 'inventory_manager':
        return <Navigate to="/app/stock-ledger" replace />;
      case 'quality_controller':
        return <Navigate to="/app/quality-checks" replace />;
      default:
        return <Navigate to="/app/dashboard" replace />;
    }
  }

  // Check permissions if specified
  if (requiredPermissions.length > 0 && !requiredPermissions.every(hasPermission)) {
    // If user doesn't have required permissions, redirect to dashboard
    return <Navigate to="/app/dashboard" replace />;
  }

  return <>{children}</>;
};

export default RoleBasedRoute;