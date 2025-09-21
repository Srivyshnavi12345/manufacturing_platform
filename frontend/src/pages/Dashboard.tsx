import React, { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';
import { useManufacturingStore } from '@/store/manufacturingStore';
import { KPIWidget } from '@/components/KPIWidget';
import ManagementDashboard from '@/components/ManagementDashboard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Package, 
  Clock, 
  CheckCircle, 
  AlertTriangle, 
  TrendingUp,
  Filter,
  Plus,
  BarChart3,
  Settings
} from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

const Dashboard: React.FC = () => {
  const { user } = useAuthStore();
  const { 
    manufacturingOrders, 
    fetchDashboardData, 
    fetchManufacturingOrders, 
    fetchProducts,
    fetchBOMs,
    fetchWorkCenters
  } = useManufacturingStore();
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<string>('operations');

  // Load data when component mounts
  useEffect(() => {
    const loadData = async () => {
      console.log('🚀 Loading dashboard data from Manufacturing Service...');
      try {
        await Promise.all([
          fetchDashboardData(),
          fetchManufacturingOrders(), 
          fetchProducts(),
          fetchBOMs(),
          fetchWorkCenters()
        ]);
        console.log('✅ Data loaded successfully');
      } catch (error) {
        console.error('❌ Failed to load data:', error);
      }
    };
    loadData();
  }, [fetchDashboardData, fetchManufacturingOrders, fetchProducts, fetchBOMs, fetchWorkCenters]);

  // Calculate KPIs
  const totalOrders = manufacturingOrders.length;
  const confirmedOrders = manufacturingOrders.filter(o => o.status === 'confirmed').length;
  const inProgressOrders = manufacturingOrders.filter(o => o.status === 'in_progress').length;
  const doneOrders = manufacturingOrders.filter(o => o.status === 'done').length;
  const overdueOrders = manufacturingOrders.filter(o => {
    const scheduleDate = new Date(o.scheduleDate);
    const today = new Date();
    return scheduleDate < today && o.status !== 'done';
  }).length;

  // Filter orders based on status
  const filteredOrders = statusFilter === 'all' 
    ? manufacturingOrders 
    : manufacturingOrders.filter(order => order.status === statusFilter);

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      draft: { variant: 'secondary' as const, label: 'Draft' },
      confirmed: { variant: 'default' as const, label: 'Confirmed' },
      in_progress: { variant: 'secondary' as const, label: 'In Progress' },
      done: { variant: 'default' as const, label: 'Done' },
      cancelled: { variant: 'destructive' as const, label: 'Cancelled' }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.draft;
    
    return (
      <Badge 
        variant={config.variant}
        className={
          status === 'confirmed' ? 'bg-info text-info-foreground' :
          status === 'in_progress' ? 'bg-warning text-warning-foreground' :
          status === 'done' ? 'bg-success text-success-foreground' :
          status === 'cancelled' ? 'bg-destructive text-destructive-foreground' :
          ''
        }
      >
        {config.label}
      </Badge>
    );
  };

  const getPriorityBadge = (priority: string) => {
    const priorityConfig = {
      low: { variant: 'secondary' as const, label: 'Low' },
      medium: { variant: 'default' as const, label: 'Medium' },
      high: { variant: 'default' as const, label: 'High' },
      urgent: { variant: 'destructive' as const, label: 'Urgent' }
    };

    const config = priorityConfig[priority as keyof typeof priorityConfig] || priorityConfig.medium;
    
    return (
      <Badge 
        variant={config.variant}
        className={
          priority === 'high' ? 'bg-warning text-warning-foreground' :
          priority === 'urgent' ? 'bg-destructive text-destructive-foreground' :
          ''
        }
      >
        {config.label}
      </Badge>
    );
  };

  const getRoleBasedGreeting = () => {
    const greetings = {
      business_owner: 'Welcome back! Here\'s your manufacturing overview.',
      manufacturing_manager: 'Good to see you! Monitor your production status.',
      production_planner: 'Ready to plan! Check your manufacturing schedule.',
      operator: 'Time to work! Here are your assigned tasks.',
      inventory_manager: 'Inventory check! Monitor your stock levels.'
    };
    
    return greetings[user?.userType as keyof typeof greetings] || 'Welcome to Manufacturing Hub!';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            Welcome back, {user?.fullName?.split(' ')[0]}!
          </h1>
          <p className="text-muted-foreground mt-1">
            {getRoleBasedGreeting()}
          </p>
        </div>
        {/* <Button className="bg-gradient-to-r from-primary to-primary-hover hover:from-primary-hover hover:to-primary">
          <Plus className="w-4 h-4 mr-2" />
          New Order
        </Button> */}
      </div>

      {/* Dashboard Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="operations" className="flex items-center gap-2">
            <Package className="w-4 h-4" />
            Operations
          </TabsTrigger>
          <TabsTrigger value="management" className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4" />
            Management Dashboard
          </TabsTrigger>
        </TabsList>

        <TabsContent value="operations" className="space-y-6">
          {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        <KPIWidget
          title="Total Orders"
          value={totalOrders}
          icon={Package}
          color="primary"
          onClick={() => setStatusFilter('all')}
        />
        <KPIWidget
          title="Confirmed"
          value={confirmedOrders}
          icon={CheckCircle}
          color="info"
          onClick={() => setStatusFilter('confirmed')}
        />
        <KPIWidget
          title="In Progress"
          value={inProgressOrders}
          icon={Clock}
          color="warning"
          onClick={() => setStatusFilter('in_progress')}
        />
        <KPIWidget
          title="Completed"
          value={doneOrders}
          icon={CheckCircle}
          color="success"
          onClick={() => setStatusFilter('done')}
        />
        <KPIWidget
          title="Overdue"
          value={overdueOrders}
          icon={AlertTriangle}
          color="destructive"
          onClick={() => setStatusFilter('all')}
        />
      </div>

      {/* Manufacturing Orders Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-xl">Manufacturing Orders</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                {statusFilter === 'all' ? 'All orders' : `Filtered by: ${statusFilter}`}
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                variant={statusFilter === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setStatusFilter('all')}
              >
                All
              </Button>
              <Button
                variant={statusFilter === 'confirmed' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setStatusFilter('confirmed')}
              >
                Confirmed
              </Button>
              <Button
                variant={statusFilter === 'in_progress' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setStatusFilter('in_progress')}
              >
                In Progress
              </Button>
              <Button
                variant={statusFilter === 'done' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setStatusFilter('done')}
              >
                Done
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Order #</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Schedule Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Assignee</TableHead>
                  <TableHead>Component Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredOrders.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                      No manufacturing orders found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredOrders.map((order) => (
                    <TableRow key={order.id} className="hover:bg-muted/50">
                      <TableCell className="font-medium">{order.moNumber}</TableCell>
                      <TableCell>{order.finishedProductName}</TableCell>
                      <TableCell>{order.quantity} {order.unit}</TableCell>
                      <TableCell>{new Date(order.scheduleDate).toLocaleDateString()}</TableCell>
                      <TableCell>{getStatusBadge(order.status)}</TableCell>
                      <TableCell>{getPriorityBadge(order.priority)}</TableCell>
                      <TableCell>{order.assignee}</TableCell>
                      <TableCell>
                        <Badge 
                          variant={order.componentStatus === 'available' ? 'default' : 'destructive'}
                          className={
                            order.componentStatus === 'available' 
                              ? 'bg-success text-success-foreground' 
                              : order.componentStatus === 'partial'
                              ? 'bg-warning text-warning-foreground'
                              : 'bg-destructive text-destructive-foreground'
                          }
                        >
                          {order.componentStatus === 'available' ? 'Available' : 
                           order.componentStatus === 'partial' ? 'Partial' : 'Not Available'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats for Role-Based View */}
      {user?.userType === 'business_owner' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <TrendingUp className="w-4 h-4" />
                Production Efficiency
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-success">87%</div>
              <p className="text-xs text-muted-foreground">+5% from last month</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Average Lead Time
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-info">3.2 days</div>
              <p className="text-xs text-muted-foreground">-0.5 days improved</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                Quality Rate
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-success">98.5%</div>
              <p className="text-xs text-muted-foreground">Exceeds target</p>
            </CardContent>
          </Card>
        </div>
      )}
        </TabsContent>

        <TabsContent value="management" className="space-y-6">
          <ManagementDashboard />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Dashboard;