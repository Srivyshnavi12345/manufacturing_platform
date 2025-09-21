import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
  Loader2,
  Download,
  Upload,
  MoreVertical,
  CheckCircle,
  Clock,
  AlertCircle,
  TrendingUp,
  BarChart3,
  Users,
  Activity,
  Eye,
  RefreshCw,
  FileText,
  Settings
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
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<string | null>(null);
  const [selectedOrders, setSelectedOrders] = useState<Set<string>>(new Set());
  const [showBulkActions, setShowBulkActions] = useState(false);
  const [activeTab, setActiveTab] = useState('orders');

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
    const matchesPriority = priorityFilter === 'all' || order.priority === priorityFilter;
    return matchesSearch && matchesStatus && matchesPriority;
  });

  // Analytics data
  const analytics = {
    totalOrders: store.manufacturingOrders.length,
    confirmed: store.manufacturingOrders.filter(o => o.status === 'confirmed').length,
    inProgress: store.manufacturingOrders.filter(o => o.status === 'in_progress').length,
    completed: store.manufacturingOrders.filter(o => o.status === 'done').length,
    overdue: store.manufacturingOrders.filter(o => {
      const scheduleDate = new Date(o.scheduleDate);
      const today = new Date();
      return scheduleDate < today && o.status !== 'done';
    }).length,
    averageCompletionTime: '3.2 days',
    onTimeDelivery: '94.2%'
  };

  // Bulk operations
  const handleSelectOrder = (orderId: string, checked: boolean) => {
    const newSelected = new Set(selectedOrders);
    if (checked) {
      newSelected.add(orderId);
    } else {
      newSelected.delete(orderId);
    }
    setSelectedOrders(newSelected);
    setShowBulkActions(newSelected.size > 0);
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      const allIds = filteredOrders.map(order => order.id);
      setSelectedOrders(new Set(allIds));
      setShowBulkActions(true);
    } else {
      setSelectedOrders(new Set());
      setShowBulkActions(false);
    }
  };

  const handleBulkStatusUpdate = (newStatus: string) => {
    const count = selectedOrders.size;
    // Simulate bulk update
    toast.success(`Updated ${count} orders to ${newStatus} status`);
    setSelectedOrders(new Set());
    setShowBulkActions(false);
  };

  const handleExportOrders = () => {
    // Simulate export
    const selectedCount = selectedOrders.size;
    const exportData = selectedCount > 0 ? 
      `Exporting ${selectedCount} selected orders` : 
      `Exporting all ${filteredOrders.length} orders`;
    toast.success(`${exportData} to CSV`);
  };

  const handleRefreshData = () => {
    store.fetchManufacturingOrders();
    toast.success('Manufacturing orders refreshed');
  };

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

      {/* Tabs Interface */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <div className="flex items-center justify-between">
          <TabsList>
            <TabsTrigger value="orders">Orders</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
            <TabsTrigger value="timeline">Timeline</TabsTrigger>
          </TabsList>
          
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleRefreshData}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportOrders}>
              <Download className="w-4 h-4 mr-2" />
              Export
            </Button>
          </div>
        </div>

        {/* Orders Tab */}
        <TabsContent value="orders" className="space-y-4">
          {/* Enhanced Search and Filters */}
          <div className="flex gap-4 items-center flex-wrap">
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

            <Select value={priorityFilter} onValueChange={setPriorityFilter}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Priority</SelectItem>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="urgent">Urgent</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Bulk Actions Bar */}
          {showBulkActions && (
            <Card className="bg-primary/5 border-primary/20">
              <CardContent className="pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">
                    {selectedOrders.size} orders selected
                  </span>
                  <div className="flex gap-2">
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => handleBulkStatusUpdate('confirmed')}
                    >
                      Mark Confirmed
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => handleBulkStatusUpdate('in_progress')}
                    >
                      Start Production
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline" 
                      onClick={handleExportOrders}
                    >
                      <Download className="w-4 h-4 mr-1" />
                      Export Selected
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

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
                      <TableHead className="w-12">
                        <Checkbox
                          checked={selectedOrders.size === filteredOrders.length && filteredOrders.length > 0}
                          onCheckedChange={handleSelectAll}
                        />
                      </TableHead>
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
                    <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                      No manufacturing orders found
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredOrders.map((order) => (
                    <TableRow key={order.id} className="hover:bg-muted/50">
                      <TableCell>
                        <Checkbox
                          checked={selectedOrders.has(order.id)}
                          onCheckedChange={(checked) => handleSelectOrder(order.id, checked as boolean)}
                        />
                      </TableCell>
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
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
                <Package className="h-4 w-4 text-blue-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{analytics.totalOrders}</div>
                <p className="text-xs text-muted-foreground">All manufacturing orders</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">In Progress</CardTitle>
                <Clock className="h-4 w-4 text-orange-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-orange-600">{analytics.inProgress}</div>
                <p className="text-xs text-muted-foreground">Currently in production</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Completed</CardTitle>
                <CheckCircle className="h-4 w-4 text-green-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">{analytics.completed}</div>
                <p className="text-xs text-muted-foreground">Successfully finished</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Overdue</CardTitle>
                <AlertCircle className="h-4 w-4 text-red-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">{analytics.overdue}</div>
                <p className="text-xs text-muted-foreground">Past due date</p>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  Performance Metrics
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm">Average Completion Time</span>
                  <span className="font-bold text-blue-600">{analytics.averageCompletionTime}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">On-time Delivery Rate</span>
                  <span className="font-bold text-green-600">{analytics.onTimeDelivery}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">Production Efficiency</span>
                  <span className="font-bold text-purple-600">87%</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  Status Distribution
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Confirmed</span>
                    <span>{Math.round((analytics.confirmed / analytics.totalOrders) * 100)}%</span>
                  </div>
                  <div className="w-full bg-secondary rounded-full h-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full" 
                      style={{ width: `${(analytics.confirmed / analytics.totalOrders) * 100}%` }}
                    ></div>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>In Progress</span>
                    <span>{Math.round((analytics.inProgress / analytics.totalOrders) * 100)}%</span>
                  </div>
                  <div className="w-full bg-secondary rounded-full h-2">
                    <div 
                      className="bg-orange-600 h-2 rounded-full" 
                      style={{ width: `${(analytics.inProgress / analytics.totalOrders) * 100}%` }}
                    ></div>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Completed</span>
                    <span>{Math.round((analytics.completed / analytics.totalOrders) * 100)}%</span>
                  </div>
                  <div className="w-full bg-secondary rounded-full h-2">
                    <div 
                      className="bg-green-600 h-2 rounded-full" 
                      style={{ width: `${(analytics.completed / analytics.totalOrders) * 100}%` }}
                    ></div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Timeline Tab */}
        <TabsContent value="timeline" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-5 h-5" />
                Recent Order Activities
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {filteredOrders.slice(0, 5).map((order, index) => (
                  <div key={order.id} className="flex items-center gap-4 p-4 rounded-lg bg-muted/30">
                    <div className="flex-shrink-0">
                      {order.status === 'done' ? (
                        <CheckCircle className="w-6 h-6 text-green-500" />
                      ) : order.status === 'in_progress' ? (
                        <Clock className="w-6 h-6 text-orange-500" />
                      ) : (
                        <Package className="w-6 h-6 text-blue-500" />
                      )}
                    </div>
                    <div className="flex-1">
                      <h4 className="font-medium">{order.moNumber} - {order.finishedProductName}</h4>
                      <p className="text-sm text-muted-foreground">
                        {order.quantity} {order.unit} • Assigned to {order.assignee}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Schedule: {new Date(order.scheduleDate).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex-shrink-0">
                      {getStatusBadge(order.status)}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ManufacturingOrders;
