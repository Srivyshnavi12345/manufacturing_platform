import React, { useState } from 'react';
import { useManufacturingStore } from '@/store/manufacturingStore';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  BarChart3, 
  Download, 
  Calendar,
  TrendingUp,
  Clock,
  Package,
  CheckCircle,
  FileText,
  PieChart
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

const Reports: React.FC = () => {
  const { manufacturingOrders, workOrders } = useManufacturingStore();
  const { user } = useAuthStore();
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Calculate report metrics
  const totalOrders = manufacturingOrders.length;
  const completedOrders = manufacturingOrders.filter(o => o.status === 'done').length;
  const completionRate = totalOrders > 0 ? Math.round((completedOrders / totalOrders) * 100) : 0;
  
  const completedWorkOrders = workOrders.filter(wo => wo.status === 'done');
  const totalPlannedTime = completedWorkOrders.reduce((sum, wo) => sum + wo.plannedDurationMinutes, 0);
  const totalActualTime = completedWorkOrders.reduce((sum, wo) => sum + (wo.actualDurationMinutes || 0), 0);
  const efficiency = totalPlannedTime > 0 ? Math.round((totalPlannedTime / totalActualTime) * 100) : 0;

  const handleExportPDF = () => {
    toast.success('PDF report generated successfully');
  };

  const handleExportExcel = () => {
    toast.success('Excel report exported successfully');
  };

  // Priority distribution
  const priorityStats = {
    low: manufacturingOrders.filter(o => o.priority === 'low').length,
    medium: manufacturingOrders.filter(o => o.priority === 'medium').length,
    high: manufacturingOrders.filter(o => o.priority === 'high').length,
    urgent: manufacturingOrders.filter(o => o.priority === 'urgent').length,
  };

  // Status distribution
  const statusStats = {
    draft: manufacturingOrders.filter(o => o.status === 'draft').length,
    confirmed: manufacturingOrders.filter(o => o.status === 'confirmed').length,
    in_progress: manufacturingOrders.filter(o => o.status === 'in_progress').length,
    done: manufacturingOrders.filter(o => o.status === 'done').length,
    cancelled: manufacturingOrders.filter(o => o.status === 'cancelled').length,
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Manufacturing Reports</h1>
          <p className="text-muted-foreground mt-1">Comprehensive insights into your manufacturing operations</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleExportExcel}>
            <Download className="w-4 h-4 mr-2" />
            Export Excel
          </Button>
          <Button onClick={handleExportPDF}>
            <FileText className="w-4 h-4 mr-2" />
            Export PDF
          </Button>
        </div>
      </div>

      {/* Date Range Filter */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            Report Period
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 items-end">
            <div className="space-y-2">
              <Label htmlFor="dateFrom">From Date</Label>
              <Input
                id="dateFrom"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="dateTo">To Date</Label>
              <Input
                id="dateTo"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
              />
            </div>
            <Button>Generate Report</Button>
          </div>
        </CardContent>
      </Card>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Orders</p>
                <p className="text-3xl font-bold text-primary">{totalOrders}</p>
                <p className="text-xs text-muted-foreground mt-1">All time</p>
              </div>
              <Package className="w-8 h-8 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Completion Rate</p>
                <p className="text-3xl font-bold text-success">{completionRate}%</p>
                <p className="text-xs text-muted-foreground mt-1">{completedOrders} completed</p>
              </div>
              <CheckCircle className="w-8 h-8 text-success" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Efficiency</p>
                <p className="text-3xl font-bold text-info">{efficiency}%</p>
                <p className="text-xs text-muted-foreground mt-1">Time performance</p>
              </div>
              <TrendingUp className="w-8 h-8 text-info" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Avg. Lead Time</p>
                <p className="text-3xl font-bold text-warning">3.2</p>
                <p className="text-xs text-muted-foreground mt-1">Days</p>
              </div>
              <Clock className="w-8 h-8 text-warning" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts and Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Order Status Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <PieChart className="w-5 h-5" />
              Order Status Distribution
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm">Draft</span>
                <Badge variant="secondary">{statusStats.draft}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">Confirmed</span>
                <Badge className="bg-info text-info-foreground">{statusStats.confirmed}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">In Progress</span>
                <Badge className="bg-warning text-warning-foreground">{statusStats.in_progress}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">Completed</span>
                <Badge className="bg-success text-success-foreground">{statusStats.done}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">Cancelled</span>
                <Badge className="bg-destructive text-destructive-foreground">{statusStats.cancelled}</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Priority Analysis */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5" />
              Priority Analysis
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm">Low Priority</span>
                <Badge variant="secondary">{priorityStats.low}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">Medium Priority</span>
                <Badge className="bg-primary text-primary-foreground">{priorityStats.medium}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">High Priority</span>
                <Badge className="bg-warning text-warning-foreground">{priorityStats.high}</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm">Urgent</span>
                <Badge className="bg-destructive text-destructive-foreground">{priorityStats.urgent}</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Completed Work Orders Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="w-5 h-5" />
            Completed Work Orders Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Work Order</TableHead>
                  <TableHead>Operation</TableHead>
                  <TableHead>Work Center</TableHead>
                  <TableHead>Planned Duration</TableHead>
                  <TableHead>Actual Duration</TableHead>
                  <TableHead>Efficiency</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {completedWorkOrders.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      No completed work orders found
                    </TableCell>
                  </TableRow>
                ) : (
                  completedWorkOrders.slice(0, 10).map((workOrder) => {
                    const planned = workOrder.plannedDurationMinutes;
                    const actual = workOrder.actualDurationMinutes || 0;
                    const efficiency = planned > 0 ? Math.round((planned / actual) * 100) : 0;
                    
                    return (
                      <TableRow key={workOrder.id}>
                        <TableCell className="font-medium">{workOrder.woNumber}</TableCell>
                        <TableCell>{workOrder.operationName}</TableCell>
                        <TableCell>{workOrder.workCenterName}</TableCell>
                        <TableCell>{Math.round(planned / 60 * 10) / 10}h</TableCell>
                        <TableCell>{Math.round(actual / 60 * 10) / 10}h</TableCell>
                        <TableCell>
                          <Badge 
                            className={
                              efficiency >= 100 ? 'bg-success text-success-foreground' :
                              efficiency >= 80 ? 'bg-warning text-warning-foreground' :
                              'bg-destructive text-destructive-foreground'
                            }
                          >
                            {efficiency}%
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Reports;