import React, { useState, useEffect } from 'react';
import { useManufacturingStore } from '@/store/manufacturingStore';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Play, 
  Pause, 
  CheckCircle, 
  Clock, 
  Wrench,
  User,
  Timer
} from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { toast } from 'sonner';

// Map frontend user to backend operator ID
const getUserOperatorId = (userId: string, fullName: string): string => {
  // For Mike Operator, return operator ID 3 (Mike Johnson)
  if (fullName?.includes('Mike') || userId === 'mike_operator') {
    return '3';
  }
  // For other operators, you can add more mappings
  if (fullName?.includes('John') || userId === 'john_operator') {
    return '1';
  }
  if (fullName?.includes('Jane') || userId === 'jane_operator') {
    return '2';
  }
  if (fullName?.includes('Sarah') || userId === 'sarah_operator') {
    return '4';
  }
  if (fullName?.includes('David') || userId === 'david_operator') {
    return '5';
  }
  // Default to operator 3 (Mike Johnson) for testing
  return '3';
};

const WorkOrders: React.FC = () => {
  const { workOrders, fetchOperatorWorkOrders, updateWorkOrderStatusAPI, isLoading } = useManufacturingStore();
  const { user } = useAuthStore();
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Fetch work orders for the current operator when component mounts
  useEffect(() => {
    if (user && user.userType === 'operator') {
      const operatorId = getUserOperatorId(user.id, user.fullName);
      console.log('Fetching work orders for operator:', operatorId, user.fullName);
      fetchOperatorWorkOrders(operatorId);
    }
  }, [user, fetchOperatorWorkOrders]);

  // Filter work orders
  const filteredWorkOrders = statusFilter === 'all' 
    ? workOrders 
    : workOrders.filter(wo => wo.status === statusFilter);

  const handleStatusUpdate = async (
    id: string,
    newStatus: 'pending' | 'in_progress' | 'paused' | 'completed' | 'cancelled'
  ) => {
    if (!user) {
      toast.error('User not authenticated');
      return;
    }

    const operatorId = getUserOperatorId(user.id, user.fullName);
    const result = await updateWorkOrderStatusAPI(id, newStatus, operatorId);
    
    if (result.success) {
      const statusMessages: Record<string, string> = {
        pending: 'Work order set to pending',
        in_progress: 'Work order started',
        paused: 'Work order paused',
        completed: 'Work order completed',
        cancelled: 'Work order cancelled'
      };
      toast.success(statusMessages[newStatus] || `Work order status updated to ${newStatus}`);
    } else {
      toast.error(result.error || 'Failed to update work order status');
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      pending: { className: 'bg-secondary text-secondary-foreground', label: 'Pending' },
      in_progress: { className: 'bg-warning text-warning-foreground', label: 'In Progress' },
      paused: { className: 'bg-muted text-muted-foreground', label: 'Paused' },
      done: { className: 'bg-success text-success-foreground', label: 'Completed' },
      cancelled: { className: 'bg-destructive text-destructive-foreground', label: 'Cancelled' }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;

    return <Badge className={config.className}>{config.label}</Badge>;
  };

  const getActionButtons = (wo: any) => {
    // Only operators assigned to this work order can act
    if (!user || user.userType !== 'operator') {
      return <span className="text-gray-500 text-sm">No actions</span>;
    }

    switch (wo.status) {
      case 'pending':
        return (
          <Button
            size="sm"
            onClick={() => handleStatusUpdate(wo.id, 'in_progress')}
            className="bg-warning text-warning-foreground hover:bg-warning/90"
          >
            <Play className="w-4 h-4 mr-1" />
            Start
          </Button>
        );
      case 'in_progress':
        return (
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleStatusUpdate(wo.id, 'paused')}
            >
              <Pause className="w-4 h-4 mr-1" />
              Pause
            </Button>
            <Button
              size="sm"
              onClick={() => handleStatusUpdate(wo.id, 'completed')}
              className="bg-success text-success-foreground hover:bg-success/90"
            >
              <CheckCircle className="w-4 h-4 mr-1" />
              Complete
            </Button>
          </div>
        );
      case 'paused':
        return (
          <Button
            size="sm"
            onClick={() => handleStatusUpdate(wo.id, 'in_progress')}
            className="bg-warning text-warning-foreground hover:bg-warning/90"
          >
            <Play className="w-4 h-4 mr-1" />
            Resume
          </Button>
        );
      case 'done':
        return (
          <Badge className="bg-success text-success-foreground">
            <CheckCircle className="w-3 h-3 mr-1" />
            Completed
          </Badge>
        );
      default:
        return null;
    }
  };

  // Summary stats
  const totalWorkOrders = workOrders.length;
  const pendingOrders = workOrders.filter(wo => wo.status === 'pending').length;
  const inProgressOrders = workOrders.filter(wo => wo.status === 'in_progress').length;
  const completedOrders = workOrders.filter(wo => wo.status === 'completed').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Work Orders</h1>
          <p className="text-muted-foreground mt-1">Monitor and manage individual work operations</p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="cursor-pointer transition-all hover:scale-105" onClick={() => setStatusFilter('all')}>
          <CardContent className="p-6 flex justify-between items-center">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Total Work Orders</p>
              <p className="text-3xl font-bold text-primary">{totalWorkOrders}</p>
            </div>
            <Wrench className="w-8 h-8 text-primary" />
          </CardContent>
        </Card>
        <Card className="cursor-pointer transition-all hover:scale-105" onClick={() => setStatusFilter('pending')}>
          <CardContent className="p-6 flex justify-between items-center">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Pending</p>
              <p className="text-3xl font-bold text-secondary-foreground">{pendingOrders}</p>
            </div>
            <Clock className="w-8 h-8 text-secondary-foreground" />
          </CardContent>
        </Card>
        <Card className="cursor-pointer transition-all hover:scale-105" onClick={() => setStatusFilter('in_progress')}>
          <CardContent className="p-6 flex justify-between items-center">
            <div>
              <p className="text-sm font-medium text-muted-foreground">In Progress</p>
              <p className="text-3xl font-bold text-warning">{inProgressOrders}</p>
            </div>
            <Play className="w-8 h-8 text-warning" />
          </CardContent>
        </Card>
        <Card className="cursor-pointer transition-all hover:scale-105" onClick={() => setStatusFilter('done')}>
          <CardContent className="p-6 flex justify-between items-center">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Completed</p>
              <p className="text-3xl font-bold text-success">{completedOrders}</p>
            </div>
            <CheckCircle className="w-8 h-8 text-success" />
          </CardContent>
        </Card>
      </div>

      {/* Filter Buttons */}
      <div className="flex gap-2">
        <Button
          variant={statusFilter === 'all' ? 'default' : 'outline'}
          onClick={() => setStatusFilter('all')}
        >
          All Orders
        </Button>
        <Button
          variant={statusFilter === 'pending' ? 'default' : 'outline'}
          onClick={() => setStatusFilter('pending')}
        >
          Pending
        </Button>
        <Button
          variant={statusFilter === 'in_progress' ? 'default' : 'outline'}
          onClick={() => setStatusFilter('in_progress')}
        >
          In Progress
        </Button>
        <Button
          variant={statusFilter === 'done' ? 'default' : 'outline'}
          onClick={() => setStatusFilter('done')}
        >
          Completed
        </Button>
      </div>

      {/* Work Orders Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wrench className="w-5 h-5" />
            Work Orders ({filteredWorkOrders.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Work Order #</TableHead>
                  <TableHead>Operation</TableHead>
                  <TableHead>Work Center</TableHead>
                  <TableHead>Assigned To</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Planned Duration</TableHead>
                  <TableHead>Actual Duration</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredWorkOrders.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                      No work orders found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredWorkOrders.map((wo) => (
                    <TableRow key={wo.id} className="hover:bg-muted/50">
                      <TableCell className="font-medium">{wo.workOrderNumber}</TableCell>
                      <TableCell>{wo.operation}</TableCell>
                      <TableCell>{wo.workCenter}</TableCell>
                      <TableCell className="flex items-center gap-2">
                        <User className="w-4 h-4 text-muted-foreground" />
                        {wo.operatorName}
                      </TableCell>
                      <TableCell>{getStatusBadge(wo.status)}</TableCell>
                      <TableCell className="flex items-center gap-2">
                        <Timer className="w-4 h-4 text-muted-foreground" />
                        {wo.plannedDuration}
                      </TableCell>
                      <TableCell>
                        {wo.actualDuration ? (
                          <div className="flex items-center gap-2">
                            <Timer className="w-4 h-4 text-success" />
                            <span className="text-success">{wo.actualDuration}</span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>{getActionButtons(wo)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default WorkOrders;
