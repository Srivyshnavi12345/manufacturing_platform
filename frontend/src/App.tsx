import { Layout } from "@/components/Layout";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuthStore } from "@/store/authStore";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import Features from "./pages/Features";
import About from "./pages/About";
import Contact from "./pages/Contact";

// Authentication Pages
import ForgotPassword from "./pages/ForgotPassword";
import Login from "./pages/Login";
import Signup from "./pages/Signup";

// Protected App Pages (Manufacturing System)
import BOM from "./pages/BOM";
import Dashboard from "./pages/Dashboard";
import ManufacturingOrders from "./pages/ManufacturingOrders";
import Profile from "./pages/Profile";
import Reports from "./pages/Reports";
import StaffManagement from "./pages/StaffManagement";
import StockLedger from "./pages/StockLedger";
import WorkCenters from "./pages/WorkCenters";
import WorkOrders from "./pages/WorkOrders";

// Marketing/Landing Pages
import LandingPage from "./pages/LandingPage"; // Create this

// Error Pages
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

import RoleBasedRoute from '@/components/RoleBasedRoute';

// Protected Route Component for App Pages
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated } = useAuthStore();
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />;
};

// Public Route Component (redirects authenticated users to dashboard)
const PublicRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, user } = useAuthStore();
  
  // If not authenticated, show the requested public route
  if (!isAuthenticated) return <>{children}</>;

  // If authenticated, redirect to role-specific page
  switch (user?.userType) {
    case 'operator':
      return <Navigate to="/app/work-orders" replace />;
    case 'inventory_manager':
      return <Navigate to="/app/stock-ledger" replace />;
    case 'quality_controller':
      return <Navigate to="/app/quality-checks" replace />;
    default:
      return <Navigate to="/app/dashboard" replace />;
  }
};

const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
};

const App = () => {
  useEffect(() => {
    const initSession = async () => {
      const { refreshSession } = useAuthStore.getState();
      await refreshSession();
    };
    initSession();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            <Route
              path="/app"
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/app/dashboard" replace />} />
              
              {/* Dashboard - accessible by all but with different views */}
              <Route path="dashboard" element={<Dashboard />} />
              
              {/* Manufacturing Orders - restricted by role */}
              <Route path="manufacturing-orders" element={
                <RoleBasedRoute allowedRoles={['business_owner', 'manufacturing_manager', 'production_planner']}>
                  <ManufacturingOrders key="manufacturing-orders" />
                </RoleBasedRoute>
              } />
              
              {/* Work Orders - operators and managers */}
              <Route path="work-orders" element={
                <RoleBasedRoute allowedRoles={['business_owner', 'manufacturing_manager', 'operator']}>
                  <WorkOrders />
                </RoleBasedRoute>
              } />
              
              {/* Work Centers - managers only */}
              <Route path="work-centers" element={
                <RoleBasedRoute allowedRoles={['business_owner', 'manufacturing_manager']}>
                  <WorkCenters />
                </RoleBasedRoute>
              } />
              
              {/* BOM - managers and planners */}
              <Route path="bom" element={
                <RoleBasedRoute allowedRoles={['business_owner', 'manufacturing_manager', 'production_planner']}>
                  <BOM key="bom" />
                </RoleBasedRoute>
              } />
              
              {/* Stock Ledger - inventory managers and manufacturing managers */}
              <Route path="stock-ledger" element={
                <RoleBasedRoute allowedRoles={['business_owner', 'inventory_manager', 'manufacturing_manager']}>
                  <StockLedger />
                </RoleBasedRoute>
              } />
              
              {/* Reports - accessible by managers and business owners */}
              <Route path="reports" element={
                <RoleBasedRoute allowedRoles={['business_owner', 'manufacturing_manager']}>
                  <Reports />
                </RoleBasedRoute>
              } />
              
              {/* Staff Management - business owners only */}
              <Route path="staff" element={
                <RoleBasedRoute allowedRoles={['business_owner']}>
                  <StaffManagement />
                </RoleBasedRoute>
              } />
              
              {/* Profile - accessible by all authenticated users */}
              <Route path="profile" element={<Profile />} />
              
              {/* Signup - restricted to business owners */}
              <Route path="signup" element={
                <RoleBasedRoute allowedRoles={['business_owner']}>
                  <Signup />
                </RoleBasedRoute>
              } />
            </Route>

            <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
            <Route path="/forgot-password" element={<PublicRoute><ForgotPassword /></PublicRoute>} />
            <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
            <Route path="/forgot-password" element={<PublicRoute><ForgotPassword /></PublicRoute>} />
            <Route path="/" element={<LandingPage />} />
            <Route path="/features" element={<Features />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/" element={<LandingPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
