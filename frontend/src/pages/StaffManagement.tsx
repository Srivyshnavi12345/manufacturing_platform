import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { 
  Users, 
  Search, 
  Filter,
  Plus,
  Edit,
  Trash2,
  MoreVertical,
  Shield,
  UserCheck,
  UserX,
  Activity,
  Clock,
  Award,
  TrendingUp,
  Eye,
  Settings,
  Mail,
  Phone,
  MapPin,
  Calendar,
  CheckCircle,
  AlertCircle,
  Star,
  Package
} from 'lucide-react';
import { toast } from 'sonner';

// Mock staff data - in real app this would come from API
const mockStaffData = [
  {
    id: '1',
    fullName: 'Alice Admin',
    email: 'alice@manufacturing.com',
    loginId: 'alice_admin',
    userType: 'business_owner',
    status: 'active',
    lastLogin: '2025-09-21T09:00:00Z',
    createdDate: '2025-01-15',
    department: 'Administration',
    phone: '+1 (555) 123-4567',
    location: 'Main Office',
    performance: 98,
    tasksCompleted: 156,
    projects: 8,
    certifications: ['Six Sigma', 'Lean Manufacturing']
  },
  {
    id: '2',
    fullName: 'John Doe',
    email: 'john.doe@manufacturing.com',
    loginId: 'john_manager',
    userType: 'manufacturing_manager',
    status: 'active',
    lastLogin: '2025-09-21T08:30:00Z',
    createdDate: '2025-02-01',
    department: 'Manufacturing',
    phone: '+1 (555) 234-5678',
    location: 'Production Floor',
    performance: 94,
    tasksCompleted: 89,
    projects: 5,
    certifications: ['ISO 9001', 'Production Planning']
  },
  {
    id: '3',
    fullName: 'Jane Smith',
    email: 'jane.smith@manufacturing.com',
    loginId: 'jane_planner',
    userType: 'production_planner',
    status: 'active',
    lastLogin: '2025-09-21T07:45:00Z',
    createdDate: '2025-02-15',
    department: 'Planning',
    phone: '+1 (555) 345-6789',
    location: 'Planning Office',
    performance: 88,
    tasksCompleted: 73,
    projects: 4,
    certifications: ['MRP', 'Demand Planning']
  },
  {
    id: '4',
    fullName: 'Mike Johnson',
    email: 'mike.johnson@manufacturing.com',
    loginId: 'mike_operator',
    userType: 'operator',
    status: 'active',
    lastLogin: '2025-09-21T06:00:00Z',
    createdDate: '2025-03-01',
    department: 'Production',
    phone: '+1 (555) 456-7890',
    location: 'Work Station A',
    performance: 92,
    tasksCompleted: 112,
    projects: 2,
    certifications: ['Machine Operation', 'Safety Training']
  },
  {
    id: '5',
    fullName: 'Sarah Wilson',
    email: 'sarah.wilson@manufacturing.com',
    loginId: 'sarah_inventory',
    userType: 'inventory_manager',
    status: 'active',
    lastLogin: '2025-09-20T16:30:00Z',
    createdDate: '2025-03-15',
    department: 'Inventory',
    phone: '+1 (555) 567-8901',
    location: 'Warehouse',
    performance: 96,
    tasksCompleted: 64,
    projects: 3,
    certifications: ['Inventory Management', 'WMS']
  },
  {
    id: '6',
    fullName: 'David Brown',
    email: 'david.brown@manufacturing.com',
    loginId: 'david_quality',
    userType: 'quality_controller',
    status: 'inactive',
    lastLogin: '2025-09-18T15:00:00Z',
    createdDate: '2025-04-01',
    department: 'Quality',
    phone: '+1 (555) 678-9012',
    location: 'QC Lab',
    performance: 91,
    tasksCompleted: 45,
    projects: 2,
    certifications: ['Quality Control', 'Statistical Analysis']
  }
];

interface StaffMember {
  id: string;
  fullName: string;
  email: string;
  loginId: string;
  userType: string;
  status: 'active' | 'inactive' | 'suspended';
  lastLogin: string;
  createdDate: string;
  department: string;
  phone: string;
  location: string;
  performance: number;
  tasksCompleted: number;
  projects: number;
  certifications: string[];
}

const StaffManagement: React.FC = () => {
  const [staffData, setStaffData] = useState<StaffMember[]>(mockStaffData);
  const [searchTerm, setSearchTerm] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedStaff, setSelectedStaff] = useState<Set<string>>(new Set());
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [activeTab, setActiveTab] = useState('staff');

  // Filter staff data
  const filteredStaff = staffData.filter(staff => {
    const matchesSearch = staff.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         staff.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         staff.loginId.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDepartment = departmentFilter === 'all' || staff.department === departmentFilter;
    const matchesRole = roleFilter === 'all' || staff.userType === roleFilter;
    const matchesStatus = statusFilter === 'all' || staff.status === statusFilter;
    
    return matchesSearch && matchesDepartment && matchesRole && matchesStatus;
  });

  // Analytics
  const analytics = {
    totalStaff: staffData.length,
    activeStaff: staffData.filter(s => s.status === 'active').length,
    inactiveStaff: staffData.filter(s => s.status === 'inactive').length,
    averagePerformance: Math.round(staffData.reduce((sum, s) => sum + s.performance, 0) / staffData.length),
    departments: [...new Set(staffData.map(s => s.department))].length,
    recentLogins: staffData.filter(s => {
      const lastLogin = new Date(s.lastLogin);
      const today = new Date();
      const diffTime = Math.abs(today.getTime() - lastLogin.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays <= 7;
    }).length
  };

  const getRoleBadge = (role: string) => {
    const roleConfig = {
      business_owner: { className: 'bg-purple-100 text-purple-800', label: 'Business Owner', icon: Shield },
      manufacturing_manager: { className: 'bg-blue-100 text-blue-800', label: 'Manufacturing Manager', icon: Settings },
      production_planner: { className: 'bg-green-100 text-green-800', label: 'Production Planner', icon: Calendar },
      operator: { className: 'bg-orange-100 text-orange-800', label: 'Operator', icon: Activity },
      inventory_manager: { className: 'bg-cyan-100 text-cyan-800', label: 'Inventory Manager', icon: Package },
      quality_controller: { className: 'bg-red-100 text-red-800', label: 'Quality Controller', icon: CheckCircle }
    };

    const config = roleConfig[role as keyof typeof roleConfig] || roleConfig.operator;
    const IconComponent = config.icon;
    
    return (
      <Badge className={config.className}>
        <IconComponent className="w-3 h-3 mr-1" />
        {config.label}
      </Badge>
    );
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      active: { className: 'bg-green-100 text-green-800', label: 'Active' },
      inactive: { className: 'bg-gray-100 text-gray-800', label: 'Inactive' },
      suspended: { className: 'bg-red-100 text-red-800', label: 'Suspended' }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.inactive;
    return <Badge className={config.className}>{config.label}</Badge>;
  };

  const getPerformanceColor = (performance: number) => {
    if (performance >= 95) return 'text-green-600';
    if (performance >= 85) return 'text-blue-600';
    if (performance >= 75) return 'text-yellow-600';
    return 'text-red-600';
  };

  const handleEditStaff = (staff: StaffMember) => {
    setEditingStaff({ ...staff }); // Create a copy to avoid direct mutation
    setIsEditDialogOpen(true);
  };

  const handleUpdateStaff = () => {
    if (!editingStaff) return;
    
    setStaffData(prev => prev.map(staff => 
      staff.id === editingStaff.id ? editingStaff : staff
    ));
    toast.success(`${editingStaff.fullName}'s profile updated successfully`);
    setIsEditDialogOpen(false);
    setEditingStaff(null);
  };

  const updateEditingStaff = (field: keyof StaffMember, value: string) => {
    if (!editingStaff) return;
    setEditingStaff(prev => prev ? { ...prev, [field]: value } : null);
  };

  const handleQuickRoleChange = (staffId: string, newRole: string) => {
    setStaffData(prev => prev.map(staff => 
      staff.id === staffId ? { ...staff, userType: newRole } : staff
    ));
    const staffMember = staffData.find(s => s.id === staffId);
    toast.success(`${staffMember?.fullName}'s role updated to ${newRole.replace('_', ' ')}`);
  };

  const handleStatusChange = (staffId: string, newStatus: 'active' | 'inactive' | 'suspended') => {
    setStaffData(prev => prev.map(staff => 
      staff.id === staffId ? { ...staff, status: newStatus } : staff
    ));
    const staffMember = staffData.find(s => s.id === staffId);
    toast.success(`${staffMember?.fullName} marked as ${newStatus}`);
  };

  const handleBulkAction = (action: string) => {
    const count = selectedStaff.size;
    toast.success(`Applied ${action} to ${count} staff members`);
    setSelectedStaff(new Set());
  };

  const handleSelectStaff = (staffId: string, checked: boolean) => {
    const newSelected = new Set(selectedStaff);
    if (checked) {
      newSelected.add(staffId);
    } else {
      newSelected.delete(staffId);
    }
    setSelectedStaff(newSelected);
  };

  const formatLastLogin = (lastLogin: string) => {
    const date = new Date(lastLogin);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) return 'Today';
    if (diffDays === 2) return 'Yesterday';
    if (diffDays <= 7) return `${diffDays - 1} days ago`;
    return date.toLocaleDateString();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Staff Management</h1>
          <p className="text-muted-foreground mt-1">Manage team members, roles, and permissions</p>
        </div>
        <Button className="gap-2">
          <Plus className="w-4 h-4" />
          Add Staff Member
        </Button>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="staff">Staff Directory</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="permissions">Permissions</TabsTrigger>
        </TabsList>

        {/* Staff Directory Tab */}
        <TabsContent value="staff" className="space-y-4">
          {/* Filters */}
          <div className="flex gap-4 items-center flex-wrap">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                placeholder="Search staff..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Departments</SelectItem>
                <SelectItem value="Administration">Administration</SelectItem>
                <SelectItem value="Manufacturing">Manufacturing</SelectItem>
                <SelectItem value="Planning">Planning</SelectItem>
                <SelectItem value="Production">Production</SelectItem>
                <SelectItem value="Inventory">Inventory</SelectItem>
                <SelectItem value="Quality">Quality</SelectItem>
              </SelectContent>
            </Select>

            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                <SelectItem value="business_owner">Business Owner</SelectItem>
                <SelectItem value="manufacturing_manager">Manufacturing Manager</SelectItem>
                <SelectItem value="production_planner">Production Planner</SelectItem>
                <SelectItem value="operator">Operator</SelectItem>
                <SelectItem value="inventory_manager">Inventory Manager</SelectItem>
                <SelectItem value="quality_controller">Quality Controller</SelectItem>
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Bulk Actions */}
          {selectedStaff.size > 0 && (
            <Card className="bg-primary/5 border-primary/20">
              <CardContent className="pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">
                    {selectedStaff.size} staff members selected
                  </span>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" onClick={() => handleBulkAction('activate')}>
                      <UserCheck className="w-4 h-4 mr-1" />
                      Activate
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleBulkAction('deactivate')}>
                      <UserX className="w-4 h-4 mr-1" />
                      Deactivate
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => handleBulkAction('export')}>
                      Export Selected
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Staff Table */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                Staff Directory ({filteredStaff.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">
                        <Checkbox
                          checked={selectedStaff.size === filteredStaff.length && filteredStaff.length > 0}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedStaff(new Set(filteredStaff.map(s => s.id)));
                            } else {
                              setSelectedStaff(new Set());
                            }
                          }}
                        />
                      </TableHead>
                      <TableHead>Staff Member</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Department</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Performance</TableHead>
                      <TableHead>Last Login</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredStaff.map((staff) => (
                      <TableRow key={staff.id} className="hover:bg-muted/50">
                        <TableCell>
                          <Checkbox
                            checked={selectedStaff.has(staff.id)}
                            onCheckedChange={(checked) => handleSelectStaff(staff.id, checked as boolean)}
                          />
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                              <span className="text-sm font-medium">
                                {staff.fullName.split(' ').map(n => n[0]).join('')}
                              </span>
                            </div>
                            <div>
                              <div className="font-medium">{staff.fullName}</div>
                              <div className="text-sm text-muted-foreground">{staff.email}</div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {getRoleBadge(staff.userType)}
                            <Select
                              value={staff.userType}
                              onValueChange={(value) => handleQuickRoleChange(staff.id, value)}
                            >
                              <SelectTrigger className="w-8 h-8 p-0 border-none bg-transparent hover:bg-accent">
                                <Edit className="w-3 h-3" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="business_owner">Business Owner</SelectItem>
                                <SelectItem value="manufacturing_manager">Manufacturing Manager</SelectItem>
                                <SelectItem value="production_planner">Production Planner</SelectItem>
                                <SelectItem value="operator">Operator</SelectItem>
                                <SelectItem value="inventory_manager">Inventory Manager</SelectItem>
                                <SelectItem value="quality_controller">Quality Controller</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </TableCell>
                        <TableCell>{staff.department}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {getStatusBadge(staff.status)}
                            <Select
                              value={staff.status}
                              onValueChange={(value) => handleStatusChange(staff.id, value as 'active' | 'inactive' | 'suspended')}
                            >
                              <SelectTrigger className="w-8 h-8 p-0 border-none bg-transparent hover:bg-accent">
                                <Edit className="w-3 h-3" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="active">Active</SelectItem>
                                <SelectItem value="inactive">Inactive</SelectItem>
                                <SelectItem value="suspended">Suspended</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span className={`font-medium ${getPerformanceColor(staff.performance)}`}>
                              {staff.performance}%
                            </span>
                            {staff.performance >= 95 && <Star className="w-4 h-4 text-yellow-500" />}
                          </div>
                        </TableCell>
                        <TableCell>{formatLastLogin(staff.lastLogin)}</TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="outline" size="sm">
                                <MoreVertical className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuItem onClick={() => handleEditStaff(staff)}>
                                <Edit className="w-4 h-4 mr-2" />
                                Edit Profile
                              </DropdownMenuItem>
                              <DropdownMenuItem>
                                <Eye className="w-4 h-4 mr-2" />
                                View Details
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem 
                                onClick={() => handleStatusChange(staff.id, staff.status === 'active' ? 'inactive' : 'active')}
                              >
                                {staff.status === 'active' ? (
                                  <>
                                    <UserX className="w-4 h-4 mr-2" />
                                    Deactivate
                                  </>
                                ) : (
                                  <>
                                    <UserCheck className="w-4 h-4 mr-2" />
                                    Activate
                                  </>
                                )}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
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
                <CardTitle className="text-sm font-medium">Total Staff</CardTitle>
                <Users className="h-4 w-4 text-blue-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{analytics.totalStaff}</div>
                <p className="text-xs text-muted-foreground">All team members</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Staff</CardTitle>
                <UserCheck className="h-4 w-4 text-green-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">{analytics.activeStaff}</div>
                <p className="text-xs text-muted-foreground">Currently active</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Avg Performance</CardTitle>
                <TrendingUp className="h-4 w-4 text-purple-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-purple-600">{analytics.averagePerformance}%</div>
                <p className="text-xs text-muted-foreground">Team average</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Recent Logins</CardTitle>
                <Activity className="h-4 w-4 text-orange-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-orange-600">{analytics.recentLogins}</div>
                <p className="text-xs text-muted-foreground">Last 7 days</p>
              </CardContent>
            </Card>
          </div>

          {/* Department Distribution */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Department Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {[...new Set(staffData.map(s => s.department))].map(dept => {
                    const count = staffData.filter(s => s.department === dept).length;
                    const percentage = (count / staffData.length) * 100;
                    return (
                      <div key={dept} className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span>{dept}</span>
                          <span>{count} ({percentage.toFixed(0)}%)</span>
                        </div>
                        <div className="w-full bg-secondary rounded-full h-2">
                          <div 
                            className="bg-primary h-2 rounded-full" 
                            style={{ width: `${percentage}%` }}
                          ></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Performance Overview</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">High Performers (95%+)</span>
                    <span className="font-bold text-green-600">
                      {staffData.filter(s => s.performance >= 95).length}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Good Performers (85-94%)</span>
                    <span className="font-bold text-blue-600">
                      {staffData.filter(s => s.performance >= 85 && s.performance < 95).length}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Needs Improvement (&lt;85%)</span>
                    <span className="font-bold text-yellow-600">
                      {staffData.filter(s => s.performance < 85).length}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Permissions Tab */}
        <TabsContent value="permissions" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5" />
                Role Permissions Matrix
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 text-muted-foreground">
                <Shield className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <h3 className="text-lg font-medium mb-2">Permissions Management</h3>
                <p>Configure role-based access controls and permissions for different user types.</p>
                <Button className="mt-4" variant="outline">
                  Configure Permissions
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Edit Staff Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Staff Member</DialogTitle>
            <DialogDescription>
              Update staff member information and settings
            </DialogDescription>
          </DialogHeader>
          {editingStaff && (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Full Name</Label>
                <Input 
                  value={editingStaff.fullName} 
                  onChange={(e) => updateEditingStaff('fullName', e.target.value)} 
                />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input 
                  value={editingStaff.email} 
                  onChange={(e) => updateEditingStaff('email', e.target.value)} 
                />
              </div>
              <div className="space-y-2">
                <Label>Role</Label>
                <Select 
                  value={editingStaff.userType}
                  onValueChange={(value) => updateEditingStaff('userType', value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="business_owner">Business Owner</SelectItem>
                    <SelectItem value="manufacturing_manager">Manufacturing Manager</SelectItem>
                    <SelectItem value="production_planner">Production Planner</SelectItem>
                    <SelectItem value="operator">Operator</SelectItem>
                    <SelectItem value="inventory_manager">Inventory Manager</SelectItem>
                    <SelectItem value="quality_controller">Quality Controller</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Department</Label>
                <Select
                  value={editingStaff.department}
                  onValueChange={(value) => updateEditingStaff('department', value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Administration">Administration</SelectItem>
                    <SelectItem value="Manufacturing">Manufacturing</SelectItem>
                    <SelectItem value="Planning">Planning</SelectItem>
                    <SelectItem value="Production">Production</SelectItem>
                    <SelectItem value="Inventory">Inventory</SelectItem>
                    <SelectItem value="Quality">Quality</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Phone</Label>
                <Input 
                  value={editingStaff.phone} 
                  onChange={(e) => updateEditingStaff('phone', e.target.value)} 
                />
              </div>
              <div className="space-y-2">
                <Label>Location</Label>
                <Input 
                  value={editingStaff.location} 
                  onChange={(e) => updateEditingStaff('location', e.target.value)} 
                />
              </div>
              <div className="space-y-2">
                <Label>Status</Label>
                <Select
                  value={editingStaff.status}
                  onValueChange={(value) => updateEditingStaff('status', value as 'active' | 'inactive' | 'suspended')}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                    <SelectItem value="suspended">Suspended</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Login ID</Label>
                <Input 
                  value={editingStaff.loginId} 
                  onChange={(e) => updateEditingStaff('loginId', e.target.value)} 
                />
              </div>
              <div className="col-span-2 flex justify-end gap-2">
                <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleUpdateStaff}>
                  Update Staff
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default StaffManagement;