import React, { useState, useEffect } from 'react';
import { useManufacturingStore } from '@/store/manufacturingStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { 
  Settings, 
  DollarSign, 
  Clock, 
  Activity,
  Edit,
  Wrench,
  AlertTriangle,
  CheckCircle,
  Plus,
  Loader2
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { toast } from 'sonner';

const WorkCenters: React.FC = () => {
  const { workCenters, updateWorkCenter, createWorkCenter, fetchWorkCenters, isLoading } = useManufacturingStore();

  // Load work centers when component mounts
  useEffect(() => {
    console.log('🏭 Loading Work Centers...');
    fetchWorkCenters();
  }, []); // Empty dependency array to run only once on mount
  const [editingCenter, setEditingCenter] = useState<string | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    costPerHour: 0,
    capacityPerHour: 0,
    currentUtilization: 0,
    status: 'active' as 'active' | 'maintenance' | 'idle'
  });

  const addWorkCenter = () => {
    setFormData({
      code: '',
      name: '',
      costPerHour: 0,
      capacityPerHour: 0,
      currentUtilization: 0,
      status: 'active'
    });
    setEditingCenter(null);
    setIsDialogOpen(true);
  };

  const handleEdit = (center: any) => {
    setFormData({
      code: center.code,
      name: center.name,
      costPerHour: center.costPerHour,
      capacityPerHour: center.capacityPerHour,
      currentUtilization: center.currentUtilization,
      status: center.status
    });
    setEditingCenter(center.id);
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      if (editingCenter) {
        updateWorkCenter(editingCenter, formData);
        toast.success('Work center updated successfully');
      } else {
        // This is a new work center
        await createWorkCenter(formData);
        toast.success('Work center created successfully');
      }
      resetForm();
    } catch (error) {
      toast.error('Failed to save work center');
      console.error('Error:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      code: '',
      name: '',
      costPerHour: 0,
      capacityPerHour: 0,
      currentUtilization: 0,
      status: 'active'
    });
    setEditingCenter(null);
    setIsDialogOpen(false);
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      active: { 
        className: 'bg-success text-success-foreground', 
        label: 'Active',
        icon: CheckCircle
      },
      maintenance: { 
        className: 'bg-warning text-warning-foreground', 
        label: 'Maintenance',
        icon: Wrench
      },
      idle: { 
        className: 'bg-secondary text-secondary-foreground', 
        label: 'Idle',
        icon: Clock
      }
    };

    const addWorkCenter = () => {
      setFormData({
        code: '',
        name: '',
        costPerHour: 0,
        capacityPerHour: 0,
        currentUtilization: 0,
        status: 'active'
      });
      setEditingCenter(null);
      setIsDialogOpen(true);
    }

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.active;
    const IconComponent = config.icon;
    
    return (
      <Badge className={config.className}>
        <IconComponent className="w-3 h-3 mr-1" />
        {config.label}
      </Badge>
    );
  };

  const getUtilizationColor = (utilization: number) => {
    if (utilization >= 90) return 'text-destructive';
    if (utilization >= 75) return 'text-warning';
    if (utilization >= 50) return 'text-success';
    return 'text-muted-foreground';
  };

  const getUtilizationProgressColor = (utilization: number) => {
    if (utilization >= 90) return 'bg-destructive';
    if (utilization >= 75) return 'bg-warning';
    return 'bg-success';
  };

  // Calculate totals
  const totalWorkCenters = workCenters.length;
  const activeWorkCenters = workCenters.filter(wc => wc.status === 'active').length;
  const maintenanceWorkCenters = workCenters.filter(wc => wc.status === 'maintenance').length;
  const averageUtilization = Math.round(
    workCenters.reduce((sum, wc) => sum + wc.currentUtilization, 0) / workCenters.length
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Work Centers</h1>
          <p className="text-muted-foreground mt-1">Monitor and manage your production facilities</p>
        </div>
        <Dialog open={isDialogOpen && !editingCenter} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-primary to-primary-hover hover:from-primary-hover hover:to-primary" onClick={addWorkCenter}>
              <Plus className="w-4 h-4 mr-2" />
              Add Work Center
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Work Center</DialogTitle>
              <DialogDescription>
                Create a new work center for your production facility.
              </DialogDescription>
            </DialogHeader>
            
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="code">Code</Label>
                  <Input
                    id="code"
                    value={formData.code}
                    onChange={(e) => setFormData({...formData, code: e.target.value})}
                    placeholder="WC001"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="name">Name</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    placeholder="Assembly Line 1"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="costPerHour">Cost per Hour ($)</Label>
                  <Input
                    id="costPerHour"
                    type="number"
                    step="0.01"
                    value={formData.costPerHour}
                    onChange={(e) => setFormData({...formData, costPerHour: parseFloat(e.target.value)})}
                    min="0"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="capacityPerHour">Capacity/Hour</Label>
                  <Input
                    id="capacityPerHour"
                    type="number"
                    value={formData.capacityPerHour}
                    onChange={(e) => setFormData({...formData, capacityPerHour: parseInt(e.target.value)})}
                    min="0"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="utilization">Current Utilization (%)</Label>
                  <Input
                    id="utilization"
                    type="number"
                    min="0"
                    max="100"
                    value={formData.currentUtilization}
                    onChange={(e) => setFormData({...formData, currentUtilization: parseInt(e.target.value)})}
                    required
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={resetForm}>
                  Cancel
                </Button>
                <Button type="submit">
                  Create Work Center
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Centers</p>
                <p className="text-3xl font-bold text-primary">{totalWorkCenters}</p>
              </div>
              <Settings className="w-8 h-8 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active</p>
                <p className="text-3xl font-bold text-success">{activeWorkCenters}</p>
              </div>
              <CheckCircle className="w-8 h-8 text-success" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">In Maintenance</p>
                <p className="text-3xl font-bold text-warning">{maintenanceWorkCenters}</p>
              </div>
              <Wrench className="w-8 h-8 text-warning" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Avg. Utilization</p>
                <p className={`text-3xl font-bold ${getUtilizationColor(averageUtilization)}`}>
                  {averageUtilization}%
                </p>
              </div>
              <Activity className="w-8 h-8 text-primary" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Work Centers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          <div className="col-span-full flex items-center justify-center py-12">
            <div className="flex items-center space-x-2">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
              <span className="text-muted-foreground">Loading work centers...</span>
            </div>
          </div>
        ) : workCenters.length === 0 ? (
          <div className="col-span-full text-center py-12 text-muted-foreground">
            No work centers found
          </div>
        ) : (
          workCenters.map((center) => (
          <Card key={center.id} className="hover:shadow-lg transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg">{center.name}</CardTitle>
                  <p className="text-sm text-muted-foreground">{center.code}</p>
                </div>
                <div className="flex items-center gap-2">
                  {getStatusBadge(center.status)}
                  <Dialog open={isDialogOpen && editingCenter === center.id} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(center)}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Edit Work Center</DialogTitle>
                        <DialogDescription>
                          Update work center details and settings.
                        </DialogDescription>
                      </DialogHeader>
                      
                      <form onSubmit={handleSubmit} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="edit-code">Code</Label>
                            <Input
                              id="edit-code"
                              value={formData.code}
                              onChange={(e) => setFormData({...formData, code: e.target.value})}
                              required
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="name">Name</Label>
                            <Input
                              id="name"
                              value={formData.name}
                              onChange={(e) => setFormData({...formData, name: e.target.value})}
                              required
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="costPerHour">Cost per Hour ($)</Label>
                            <Input
                              id="costPerHour"
                              type="number"
                              step="0.01"
                              value={formData.costPerHour}
                              onChange={(e) => setFormData({...formData, costPerHour: parseFloat(e.target.value)})}
                              required
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="capacityPerHour">Capacity/Hour</Label>
                            <Input
                              id="capacityPerHour"
                              type="number"
                              value={formData.capacityPerHour}
                              onChange={(e) => setFormData({...formData, capacityPerHour: parseInt(e.target.value)})}
                              required
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="utilization">Current Utilization (%)</Label>
                            <Input
                              id="utilization"
                              type="number"
                              min="0"
                              max="100"
                              value={formData.currentUtilization}
                              onChange={(e) => setFormData({...formData, currentUtilization: parseInt(e.target.value)})}
                              required
                            />
                          </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-4">
                          <Button type="button" variant="outline" onClick={resetForm}>
                            Cancel
                          </Button>
                          <Button type="submit">
                            {editingCenter ? 'Update Work Center' : 'Create Work Center'}
                          </Button>
                        </div>
                      </form>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Cost Information */}
              <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                <div className="flex items-center gap-2">
                  <DollarSign className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Cost per Hour</span>
                </div>
                <span className="font-bold text-primary">${center.costPerHour}</span>
              </div>

              {/* Capacity Information */}
              <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Capacity/Hour</span>
                </div>
                <span className="font-bold">{center.capacityPerHour} units</span>
              </div>

              {/* Utilization */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Activity className="w-4 h-4 text-muted-foreground" />
                    <span className="text-sm font-medium">Utilization</span>
                  </div>
                  <span className={`font-bold ${getUtilizationColor(center.currentUtilization)}`}>
                    {center.currentUtilization}%
                  </span>
                </div>
                <div className="relative">
                  <Progress 
                    value={center.currentUtilization} 
                    className="h-2"
                  />
                  <div 
                    className={`absolute top-0 left-0 h-2 rounded-full transition-all ${getUtilizationProgressColor(center.currentUtilization)}`}
                    style={{ width: `${center.currentUtilization}%` }}
                  />
                </div>
                {center.currentUtilization >= 90 && (
                  <div className="flex items-center gap-1 text-xs text-destructive">
                    <AlertTriangle className="w-3 h-3" />
                    High utilization - consider maintenance
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))
        )}
      </div>
    </div>
  );
};

export default WorkCenters;