import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuthStore } from '@/store/authStore';
import { Loader2, UserPlus } from 'lucide-react';
import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { toast } from 'sonner';

const Signup: React.FC = () => {
  const { signup, isAuthenticated, user } = useAuthStore();
  const [formData, setFormData] = useState({
    loginId: '',
    email: '',
    password: '',
    confirmPassword: '',
    fullName: '',
    userType: ''
  });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (user?.userType !== 'business_owner') return <Navigate to="/app/dashboard" replace />;

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setError('');
  };

  const validateForm = () => {
    const { fullName, loginId, email, password, confirmPassword, userType } = formData;

    if (!fullName || !/^[A-Za-z\s]+$/.test(fullName) || fullName.trim().length < 3)
      return 'Full Name must be at least 3 letters only';
    
    if (!loginId || !/^[a-zA-Z0-9]{6,12}$/.test(loginId)) 
      return 'Login ID must be 6-12 alphanumeric characters';
    
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) 
      return 'Invalid email address';
    
    if (!userType) 
      return 'Please select a user role';
    
    if (!password || password.length < 8) 
      return 'Password must be at least 8 characters long';
    
    if (!/[A-Z]/.test(password)) 
      return 'Password must contain at least one uppercase letter';
    
    if (!/[a-z]/.test(password)) 
      return 'Password must contain at least one lowercase letter';
    
    if (!/[0-9]/.test(password)) 
      return 'Password must contain at least one number';
    
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) 
      return 'Password must contain at least one special character';
    
    if (password !== confirmPassword) 
      return 'Passwords do not match';

    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsLoading(true);
    try {
      const result = await signup(formData);
      if (result.success) {
        toast.success('User account created successfully');
        setFormData({
          loginId: '',
          email: '',
          password: '',
          confirmPassword: '',
          fullName: '',
          userType: ''
        });
      } else {
        setError(result.error || 'Failed to create user account');
      }
    } catch {
      setError('An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const userTypeOptions = [
    { value: 'manufacturing_manager', label: 'Manufacturing Manager' },
    { value: 'production_planner', label: 'Production Planner' },
    { value: 'operator', label: 'Operator' },
    { value: 'inventory_manager', label: 'Inventory Manager' },
    { value: 'quality_controller', label: 'Quality Controller' }
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Add New User</h1>
          <p className="text-muted-foreground mt-1">Create a new user account for your manufacturing system</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-4">
            <div className="p-2 rounded-lg bg-primary/10">
              <UserPlus className="w-8 h-8 text-primary" />
            </div>
            <div>
              <CardTitle>User Details</CardTitle>
              <CardDescription>Fill in the details to create a new user account</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="grid grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                  id="fullName"
                  type="text"
                  placeholder="John Doe (letters only)"
                  value={formData.fullName}
                  onChange={(e) => handleInputChange('fullName', e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="loginId">Login ID</Label>
                <Input
                  id="loginId"
                  type="text"
                  placeholder="6-12 alphanumeric characters"
                  value={formData.loginId}
                  onChange={(e) => handleInputChange('loginId', e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="user@example.com"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="userType">Role</Label>
                <Select 
                  value={formData.userType} 
                  onValueChange={(value) => handleInputChange('userType', value)}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select user role" />
                  </SelectTrigger>
                  <SelectContent>
                    {userTypeOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Min 8 chars, upper, lower, number, special"
                  value={formData.password}
                  onChange={(e) => handleInputChange('password', e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm Password</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="Re-enter password"
                  value={formData.confirmPassword}
                  onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="flex justify-end gap-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setFormData({
                    loginId: '',
                    email: '',
                    password: '',
                    confirmPassword: '',
                    fullName: '',
                    userType: ''
                  });
                  setError('');
                }}
              >
                Clear Form
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating User...
                  </>
                ) : (
                  <>
                    <UserPlus className="mr-2 h-4 w-4" />
                    Create User
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default Signup;
