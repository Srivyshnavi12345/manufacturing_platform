import React, { useState } from 'react';
import { useManufacturingStore } from '@/store/manufacturingStore';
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

const WorkOrders: React.FC = () => {
  const { workOrders, updateWorkOrderStatus } = useManufacturingStore();
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Filter work orders
  const filteredWorkOrders = statusFilter === 'all' 
    ? workOrders 
    : workOrders.filter(wo => wo.status === statusFilter);

  const handleStatusUpdate = (id: string, newStatus: 'pending' | 'in_progress' | 'done' | 'cancelled') => {
    updateWorkOrderStatus(id, newStatus);
    
    const statusMessages = {
      pending: 'Work order set to pending',
      in_progress: 'Work order started',
      done: 'Work order completed',
      cancelled: 'Work order cancelled'
    };
    
    toast.success(statusMessages[newStatus]);
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      pending: { className: 'bg-secondary text-secondary-foreground', label: 'Pending' },
      in_progress: { className: 'bg-warning text-warning-foreground', label: 'In Progress' },
      done: { className: 'bg-success text-success-foreground', label: 'Completed' },
      cancelled: { className: 'bg-destructive text-destructive-foreground', label: 'Cancelled' }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
    
    return (
      <Badge className={config.className}>
        {config.label}
      </Badge>
    );
  };

  const formatDuration = (minutes?: number) => {
    if (!minutes) return '-';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  const getActionButtons = (workOrder: any) => {
    switch (workOrder.status) {
      case 'pending':
        return (
          <Button
            size="sm"
            onClick={() => handleStatusUpdate(workOrder.id, 'in_progress')}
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
              onClick={() => handleStatusUpdate(workOrder.id, 'pending')}
            >
              <Pause className="w-4 h-4 mr-1" />
              Pause
            </Button>
            <Button
              size="sm"
              onClick={() => handleStatusUpdate(workOrder.id, 'done')}
              className="bg-success text-success-foreground hover:bg-success/90"
            >
              <CheckCircle className="w-4 h-4 mr-1" />
              Complete
            </Button>
          </div>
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

  // Calculate summary stats
  const totalWorkOrders = workOrders.length;
  const pendingOrders = workOrders.filter(wo => wo.status === 'pending').length;
  const inProgressOrders = workOrders.filter(wo => wo.status === 'in_progress').length;
  const completedOrders = workOrders.filter(wo => wo.status === 'done').length;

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
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Work Orders</p>
                <p className="text-3xl font-bold text-primary">{totalWorkOrders}</p>
              </div>
              <Wrench className="w-8 h-8 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card className="cursor-pointer transition-all hover:scale-105" onClick={() => setStatusFilter('pending')}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Pending</p>
                <p className="text-3xl font-bold text-secondary-foreground">{pendingOrders}</p>
              </div>
              <Clock className="w-8 h-8 text-secondary-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card className="cursor-pointer transition-all hover:scale-105" onClick={() => setStatusFilter('in_progress')}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">In Progress</p>
                <p className="text-3xl font-bold text-warning">{inProgressOrders}</p>
              </div>
              <Play className="w-8 h-8 text-warning" />
            </div>
          </CardContent>
        </Card>

        <Card className="cursor-pointer transition-all hover:scale-105" onClick={() => setStatusFilter('done')}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Completed</p>
                <p className="text-3xl font-bold text-success">{completedOrders}</p>
              </div>
              <CheckCircle className="w-8 h-8 text-success" />
            </div>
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
                  filteredWorkOrders.map((workOrder) => (
                    <TableRow key={workOrder.id} className="hover:bg-muted/50">
                      <TableCell className="font-medium">{workOrder.woNumber}</TableCell>
                      <TableCell>{workOrder.operationName}</TableCell>
                      <TableCell>{workOrder.workCenterName}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <User className="w-4 h-4 text-muted-foreground" />
                          {workOrder.assignedTo}
                        </div>
                      </TableCell>
                      <TableCell>{getStatusBadge(workOrder.status)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Timer className="w-4 h-4 text-muted-foreground" />
                          {formatDuration(workOrder.plannedDurationMinutes)}
                        </div>
                      </TableCell>
                      <TableCell>
                        {workOrder.actualDurationMinutes ? (
                          <div className="flex items-center gap-2">
                            <Timer className="w-4 h-4 text-success" />
                            <span className="text-success">
                              {formatDuration(workOrder.actualDurationMinutes)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {getActionButtons(workOrder)}
                      </TableCell>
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