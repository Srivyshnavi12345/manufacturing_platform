import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ManufacturingOrder, useManufacturingStore } from '@/store/manufacturingStore';
import {
  CalendarDays,
  Package,
  Search,
  Filter,
  Plus,
  Edit,
  Trash2,
  Loader2
} from 'lucide-react';
import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';

interface MOFormData {
  finishedProductId: string;
  finishedProductName: string;
  quantity: number;
  unit: string;
  scheduleDate: string;
  assignee: string;
  status: 'draft' | 'confirmed' | 'in_progress' | 'done' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  componentStatus: 'available' | 'not_available' | 'partial';
}

const ManufacturingOrders: React.FC = () => {
  const store = useManufacturingStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<string | null>(null);

  // Load manufacturing orders when component mounts
  useEffect(() => {
    console.log('🏭 Loading Manufacturing Orders...');
    store.fetchManufacturingOrders();
    store.fetchProducts(); // Also load products for the form
    store.fetchAvailableOperators(); // Load available operators for assignment
  }, []); // Empty dependency array to run only once on mount

  const [formData, setFormData] = useState<MOFormData>({
    finishedProductId: '',
    finishedProductName: '',
    quantity: 1,
    unit: 'Units',
    scheduleDate: '',
    assignee: '',
    status: 'draft',
    priority: 'medium',
    componentStatus: 'not_available'
  });

  // Filter orders
  const filteredOrders = store.manufacturingOrders.filter(order => {
    const matchesSearch = order.moNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         order.finishedProductName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         order.assignee.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleInputChange = (field: keyof MOFormData, value: string | number) => {
    if (field === 'finishedProductId') {
      const product = store.products.find(p => p.id === value);
      if (product) {
        setFormData(prev => ({
          ...prev,
          finishedProductId: product.id,
          finishedProductName: product.productName
        }));
        return;
      }
    }
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (editingOrder) {
      store.updateManufacturingOrder(editingOrder, formData);
      toast.success('Manufacturing order updated successfully');
    } else {
      store.addManufacturingOrder(formData);
      toast.success('Manufacturing order created successfully');
    }
    
    resetForm();
  };

  const resetForm = () => {
    setFormData({
      finishedProductId: '',
      finishedProductName: '',
      quantity: 1,
      unit: 'Units',
      scheduleDate: '',
      assignee: '',
      status: 'draft',
      priority: 'medium',
      componentStatus: 'not_available'
    });
    setEditingOrder(null);
    setIsDialogOpen(false);
  };

  const canEditOrder = (status: ManufacturingOrder['status']) => {
    return status !== 'done';
  };

  const canDeleteOrder = (status: ManufacturingOrder['status']) => {
    return status === 'draft' || status === 'in_progress' || status === 'cancelled';
  };

  const handleEdit = (order: ManufacturingOrder) => {
    if (!canEditOrder(order.status)) {
      toast.error(`Cannot edit order ${order.moNumber} because it is in ${order.status} status`);
      return;
    }

    setFormData({
      finishedProductId: order.finishedProductId,
      finishedProductName: order.finishedProductName,
      quantity: order.quantity,
      unit: order.unit,
      scheduleDate: order.scheduleDate,
      assignee: order.assignee,
      status: order.status,
      priority: order.priority,
      componentStatus: order.componentStatus
    });
    setEditingOrder(order.id);
    setIsDialogOpen(true);
  };

  const handleDelete = (order: ManufacturingOrder) => {
    if (order.status === 'done' || order.status === 'confirmed') {
      toast.error(`Cannot delete order ${order.moNumber} because it is in ${order.status} status`);
      return;
    }

    if (confirm('Are you sure you want to delete this manufacturing order?')) {
      store.deleteManufacturingOrder(order.id);
      toast.success('Manufacturing order deleted successfully');
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      draft: { className: 'bg-secondary text-secondary-foreground', label: 'Draft' },
      confirmed: { className: 'bg-info text-info-foreground', label: 'Confirmed' },
      in_progress: { className: 'bg-warning text-warning-foreground', label: 'In Progress' },
      done: { className: 'bg-success text-success-foreground', label: 'Done' },
      cancelled: { className: 'bg-destructive text-destructive-foreground', label: 'Cancelled' }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.draft;
    return <Badge className={config.className}>{config.label}</Badge>;
  };

  const getPriorityBadge = (priority: string) => {
    const priorityConfig = {
      low: { className: 'bg-secondary text-secondary-foreground', label: 'Low' },
      medium: { className: 'bg-primary text-primary-foreground', label: 'Medium' },
      high: { className: 'bg-warning text-warning-foreground', label: 'High' },
      urgent: { className: 'bg-destructive text-destructive-foreground', label: 'Urgent' }
    };

    const config = priorityConfig[priority as keyof typeof priorityConfig] || priorityConfig.medium;
    return <Badge className={config.className}>{config.label}</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Manufacturing Orders</h1>
          <p className="text-muted-foreground mt-1">Manage your production orders from start to finish</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-primary to-primary-hover hover:from-primary-hover hover:to-primary">
              <Plus className="w-4 h-4 mr-2" />
              New Order
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {editingOrder ? 'Edit Manufacturing Order' : 'Create New Manufacturing Order'}
              </DialogTitle>
              <DialogDescription>
                Fill in the details to {editingOrder ? 'update' : 'create'} a manufacturing order.
              </DialogDescription>
            </DialogHeader>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="product">Product</Label>
                  <Select
                    value={formData.finishedProductId}
                    onValueChange={(value) => handleInputChange('finishedProductId', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select product" />
                    </SelectTrigger>
                    <SelectContent>
                      {store.products.filter(p => p.canBeManufactured).map((product) => (
                        <SelectItem key={product.id} value={product.id}>
                          {product.productName} ({product.productCode})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="quantity">Quantity</Label>
                  <Input
                    id="quantity"
                    type="number"
                    min="1"
                    value={formData.quantity}
                    onChange={(e) => handleInputChange('quantity', parseInt(e.target.value))}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="scheduleDate">Schedule Date</Label>
                  <Input
                    id="scheduleDate"
                    type="date"
                    value={formData.scheduleDate}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={(e) => {
                      const selectedDate = new Date(e.target.value);
                      const today = new Date();
                      today.setHours(0, 0, 0, 0);
                      
                      if (selectedDate < today) {
                        toast.error("Cannot select past dates");
                        return;
                      }
                      handleInputChange('scheduleDate', e.target.value);
                    }}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="assignee">Operator Assignment</Label>
                  <Select 
                    value={formData.assignee} 
                    onValueChange={(value) => handleInputChange('assignee', value)}
                  >
                    <SelectTrigger id="assignee">
                      <SelectValue placeholder="Select an available operator" />
                    </SelectTrigger>
                    <SelectContent>
                      {store.operators.map((operator) => (
                        <SelectItem key={operator.id} value={operator.fullName}>
                          <div className="flex items-center justify-between w-full">
                            <span>{operator.fullName}</span>
                            <div className="flex items-center gap-2 ml-2">
                              <Badge variant="outline" className="text-xs">
                                {operator.operatorCode}
                              </Badge>
                              <Badge 
                                variant={operator.status === 'available' ? 'default' : 'secondary'}
                                className="text-xs"
                              >
                                {operator.currentWorkload}% load
                              </Badge>
                            </div>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="status">Status</Label>
                  <Select 
                    onValueChange={(value) => handleInputChange('status', value)}
                    value={formData.status}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="confirmed">Confirmed</SelectItem>
                      <SelectItem value="in_progress">In Progress</SelectItem>
                      <SelectItem value="done">Done</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="priority">Priority</Label>
                  <Select
                    value={formData.priority}
                    onValueChange={(value) => handleInputChange('priority', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select priority" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="urgent">Urgent</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={resetForm}>
                  Cancel
                </Button>
                <Button type="submit" className="bg-gradient-to-r from-primary to-primary-hover">
                  {editingOrder ? 'Update Order' : 'Create Order'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <div className="flex gap-4 items-center">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
          <Input
            placeholder="Search orders..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="confirmed">Confirmed</SelectItem>
            <SelectItem value="in_progress">In Progress</SelectItem>
            <SelectItem value="done">Done</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Orders Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="w-5 h-5" />
            Manufacturing Orders ({filteredOrders.length})
          </CardTitle>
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
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {store.isLoading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8">
                      <div className="flex items-center justify-center space-x-2">
                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                        <span className="text-muted-foreground">Loading manufacturing orders...</span>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : filteredOrders.length === 0 ? (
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
                        <div className="flex gap-2">
                          <div className="relative group">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEdit(order)}
                              className={`${!canEditOrder(order.status) ? 'opacity-50 cursor-not-allowed' : ''}`}
                              disabled={!canEditOrder(order.status)}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            {!canEditOrder(order.status) && (
                              <div className="hidden group-hover:block absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-black text-white text-xs rounded whitespace-nowrap">
                                Cannot edit completed orders
                              </div>
                            )}
                          </div>
                          <div className="relative group">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDelete(order)}
                              className={`text-destructive hover:text-destructive ${
                                !canDeleteOrder(order.status) ? 'opacity-50 cursor-not-allowed' : ''
                              }`}
                              disabled={!canDeleteOrder(order.status)}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                            {!canDeleteOrder(order.status) && (
                              <div className="hidden group-hover:block absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-black text-white text-xs rounded whitespace-nowrap">
                                Cannot delete orders in {order.status} status
                              </div>
                            )}
                          </div>
                        </div>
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

export default ManufacturingOrders;
