import React, { useState } from 'react';
import { useAuthStore } from '@/store/authStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { 
  User, 
  Mail, 
  IdCard, 
  Shield,
  Edit,
  Save,
  X
} from 'lucide-react';
import { toast } from 'sonner';

const Profile: React.FC = () => {
  const { user } = useAuthStore();
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    fullName: user?.fullName || '',
    email: user?.email || '',
    loginId: user?.loginId || ''
  });

  const handleSave = () => {
    // In a real app, this would make an API call to update the user profile
    toast.success('Profile updated successfully');
    setIsEditing(false);
  };

  const handleCancel = () => {
    setFormData({
      fullName: user?.fullName || '',
      email: user?.email || '',
      loginId: user?.loginId || ''
    });
    setIsEditing(false);
  };

  const getRoleDisplayName = (userType: string) => {
    switch (userType) {
      case 'business_owner': return 'Business Owner';
      case 'manufacturing_manager': return 'Manufacturing Manager';
      case 'production_planner': return 'Production Planner';
      case 'operator': return 'Operator';
      case 'inventory_manager': return 'Inventory Manager';
      default: return userType;
    }
  };

  const getRoleBadgeColor = (userType: string) => {
    switch (userType) {
      case 'business_owner': return 'bg-primary text-primary-foreground';
      case 'manufacturing_manager': return 'bg-success text-success-foreground';
      case 'production_planner': return 'bg-info text-info-foreground';
      case 'operator': return 'bg-warning text-warning-foreground';
      case 'inventory_manager': return 'bg-secondary text-secondary-foreground';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Profile Settings</h1>
          <p className="text-muted-foreground mt-1">Manage your account information and preferences</p>
        </div>
        
        {!isEditing ? (
          <Button onClick={() => setIsEditing(true)} className="gap-2">
            <Edit className="w-4 h-4" />
            Edit Profile
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button variant="outline" onClick={handleCancel} className="gap-2">
              <X className="w-4 h-4" />
              Cancel
            </Button>
            <Button onClick={handleSave} className="gap-2">
              <Save className="w-4 h-4" />
              Save Changes
            </Button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Overview */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader className="text-center">
              <div className="flex justify-center mb-4">
                <Avatar className="w-24 h-24">
                  <AvatarFallback className="text-2xl bg-primary text-primary-foreground">
                    {user?.fullName ? getInitials(user.fullName) : 'U'}
                  </AvatarFallback>
                </Avatar>
              </div>
              <CardTitle className="text-xl">{user?.fullName}</CardTitle>
              <div className="flex justify-center mt-2">
                <Badge className={getRoleBadgeColor(user?.userType || '')}>
                  <Shield className="w-3 h-3 mr-1" />
                  {getRoleDisplayName(user?.userType || '')}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                <Mail className="w-5 h-5 text-primary" />
                <div>
                  <p className="text-sm font-medium">Email</p>
                  <p className="text-sm text-muted-foreground">{user?.email}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
                <IdCard className="w-5 h-5 text-primary" />
                <div>
                  <p className="text-sm font-medium">Login ID</p>
                  <p className="text-sm text-muted-foreground">{user?.loginId}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Profile Details */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="w-5 h-5" />
                Personal Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="fullName">Full Name</Label>
                  {isEditing ? (
                    <Input
                      id="fullName"
                      value={formData.fullName}
                      onChange={(e) => setFormData({...formData, fullName: e.target.value})}
                      placeholder="Enter your full name"
                    />
                  ) : (
                    <div className="p-3 bg-muted rounded-lg">
                      <p className="text-sm">{user?.fullName}</p>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  {isEditing ? (
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({...formData, email: e.target.value})}
                      placeholder="Enter your email"
                    />
                  ) : (
                    <div className="p-3 bg-muted rounded-lg">
                      <p className="text-sm">{user?.email}</p>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="loginId">Login ID</Label>
                  {isEditing ? (
                    <Input
                      id="loginId"
                      value={formData.loginId}
                      onChange={(e) => setFormData({...formData, loginId: e.target.value})}
                      placeholder="Enter your login ID"
                    />
                  ) : (
                    <div className="p-3 bg-muted rounded-lg">
                      <p className="text-sm">{user?.loginId}</p>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label>Role</Label>
                  <div className="p-3 bg-muted rounded-lg">
                    <Badge className={getRoleBadgeColor(user?.userType || '')}>
                      <Shield className="w-3 h-3 mr-1" />
                      {getRoleDisplayName(user?.userType || '')}
                    </Badge>
                  </div>
                </div>
              </div>

              {isEditing && (
                <div className="pt-4 border-t border-border">
                  <p className="text-sm text-muted-foreground mb-4">
                    <strong>Note:</strong> Some changes may require administrator approval. Your role cannot be changed from this interface.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Account Statistics */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Account Statistics</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center p-4 bg-muted rounded-lg">
                  <p className="text-2xl font-bold text-primary">42</p>
                  <p className="text-sm text-muted-foreground">Orders Processed</p>
                </div>
                <div className="text-center p-4 bg-muted rounded-lg">
                  <p className="text-2xl font-bold text-success">15</p>
                  <p className="text-sm text-muted-foreground">Days Active</p>
                </div>
                <div className="text-center p-4 bg-muted rounded-lg">
                  <p className="text-2xl font-bold text-info">98%</p>
                  <p className="text-sm text-muted-foreground">Task Completion</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Profile;