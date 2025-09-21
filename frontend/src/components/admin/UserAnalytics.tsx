import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { 
  Users, 
  Activity, 
  TrendingUp, 
  Clock, 
  Target,
  Award,
  Zap,
  Eye,
  Calendar,
  BarChart3
} from 'lucide-react';

// Mock user analytics data
const userPerformanceData = [
  { 
    id: 1, 
    name: 'John Doe', 
    role: 'Manufacturing Manager', 
    tasksCompleted: 47, 
    efficiency: 94,
    loginStreak: 12,
    lastActive: '2 hours ago',
    totalHours: 168
  },
  { 
    id: 2, 
    name: 'Jane Smith', 
    role: 'Production Planner', 
    tasksCompleted: 52, 
    efficiency: 88,
    loginStreak: 8,
    lastActive: '1 hour ago',
    totalHours: 156
  },
  { 
    id: 3, 
    name: 'Mike Johnson', 
    role: 'Operator', 
    tasksCompleted: 73, 
    efficiency: 92,
    loginStreak: 15,
    lastActive: '30 mins ago',
    totalHours: 184
  },
  { 
    id: 4, 
    name: 'Sarah Wilson', 
    role: 'Inventory Manager', 
    tasksCompleted: 39, 
    efficiency: 96,
    loginStreak: 6,
    lastActive: '3 hours ago',
    totalHours: 142
  }
];

const teamStats = {
  totalUsers: 28,
  activeToday: 23,
  averageEfficiency: 92.5,
  totalTasksCompleted: 847,
  averageSessionTime: '6.2 hours',
  mostActiveRole: 'Operator'
};

const activityTrends = [
  { period: 'Morning (6-12)', users: 18, percentage: 64 },
  { period: 'Afternoon (12-18)', users: 25, percentage: 89 },
  { period: 'Evening (18-24)', users: 12, percentage: 43 },
  { period: 'Night (0-6)', users: 3, percentage: 11 }
];

const UserAnalytics: React.FC = () => {
  const [selectedTimeframe, setSelectedTimeframe] = useState('week');

  const getEfficiencyColor = (efficiency: number) => {
    if (efficiency >= 90) return 'text-green-600';
    if (efficiency >= 80) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getEfficiencyBadge = (efficiency: number) => {
    if (efficiency >= 90) return <Badge className="bg-green-100 text-green-800">Excellent</Badge>;
    if (efficiency >= 80) return <Badge className="bg-yellow-100 text-yellow-800">Good</Badge>;
    return <Badge variant="destructive">Needs Improvement</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Team Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Users</p>
                <p className="text-2xl font-bold">{teamStats.totalUsers}</p>
              </div>
              <Users className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Today</p>
                <p className="text-2xl font-bold text-green-600">{teamStats.activeToday}</p>
              </div>
              <Activity className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Avg Efficiency</p>
                <p className="text-2xl font-bold text-blue-600">{teamStats.averageEfficiency}%</p>
              </div>
              <Target className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Tasks Done</p>
                <p className="text-2xl font-bold text-purple-600">{teamStats.totalTasksCompleted}</p>
              </div>
              <Award className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Avg Session</p>
                <p className="text-2xl font-bold text-orange-600">{teamStats.averageSessionTime}</p>
              </div>
              <Clock className="h-8 w-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Top Role</p>
                <p className="text-sm font-bold text-indigo-600">{teamStats.mostActiveRole}</p>
              </div>
              <Zap className="h-8 w-8 text-indigo-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="performance" className="space-y-4">
        <div className="flex items-center justify-between">
          <TabsList>
            <TabsTrigger value="performance">User Performance</TabsTrigger>
            <TabsTrigger value="activity">Activity Patterns</TabsTrigger>
            <TabsTrigger value="insights">AI Insights</TabsTrigger>
          </TabsList>

          <div className="flex gap-2">
            <Button 
              variant={selectedTimeframe === 'day' ? 'default' : 'outline'} 
              size="sm"
              onClick={() => setSelectedTimeframe('day')}
            >
              Day
            </Button>
            <Button 
              variant={selectedTimeframe === 'week' ? 'default' : 'outline'} 
              size="sm"
              onClick={() => setSelectedTimeframe('week')}
            >
              Week
            </Button>
            <Button 
              variant={selectedTimeframe === 'month' ? 'default' : 'outline'} 
              size="sm"
              onClick={() => setSelectedTimeframe('month')}
            >
              Month
            </Button>
          </div>
        </div>

        {/* User Performance Tab */}
        <TabsContent value="performance">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="w-5 h-5" />
                Individual Performance Metrics
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {userPerformanceData.map((user) => (
                  <div key={user.id} className="border rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium">{user.name}</h4>
                        <p className="text-sm text-muted-foreground">{user.role}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {getEfficiencyBadge(user.efficiency)}
                        <span className="text-sm text-muted-foreground">Last active: {user.lastActive}</span>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Tasks Completed</p>
                        <p className="text-lg font-bold text-blue-600">{user.tasksCompleted}</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Efficiency</p>
                        <p className={`text-lg font-bold ${getEfficiencyColor(user.efficiency)}`}>
                          {user.efficiency}%
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Login Streak</p>
                        <p className="text-lg font-bold text-green-600">{user.loginStreak} days</p>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Total Hours</p>
                        <p className="text-lg font-bold text-purple-600">{user.totalHours}h</p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Overall Performance</span>
                        <span className="font-medium">{user.efficiency}%</span>
                      </div>
                      <Progress value={user.efficiency} className="h-2" />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Activity Patterns Tab */}
        <TabsContent value="activity">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="w-5 h-5" />
                  Activity by Time of Day
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {activityTrends.map((trend, index) => (
                    <div key={index} className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>{trend.period}</span>
                        <span className="font-medium">{trend.users} users ({trend.percentage}%)</span>
                      </div>
                      <Progress value={trend.percentage} className="h-3" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  Weekly Trends
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">User Engagement</span>
                    <span className="font-bold text-green-600">+12%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Task Completion Rate</span>
                    <span className="font-bold text-blue-600">94.2%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Average Session Length</span>
                    <span className="font-bold text-purple-600">+8%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">System Utilization</span>
                    <span className="font-bold text-orange-600">87%</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* AI Insights Tab */}
        <TabsContent value="insights">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="w-5 h-5" />
                AI-Powered User Insights
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="border rounded-lg p-4 bg-blue-50 border-blue-200">
                  <h4 className="font-medium text-blue-900">High Performer Identified</h4>
                  <p className="text-sm text-blue-700 mt-1">
                    Sarah Wilson consistently maintains 96% efficiency. Consider her for team lead role.
                  </p>
                </div>
                
                <div className="border rounded-lg p-4 bg-yellow-50 border-yellow-200">
                  <h4 className="font-medium text-yellow-900">Training Opportunity</h4>
                  <p className="text-sm text-yellow-700 mt-1">
                    3 operators show declining efficiency trends. Recommend skills refresher training.
                  </p>
                </div>
                
                <div className="border rounded-lg p-4 bg-green-50 border-green-200">
                  <h4 className="font-medium text-green-900">Optimal Scheduling</h4>
                  <p className="text-sm text-green-700 mt-1">
                    Peak activity occurs 12-18:00. Schedule important tasks during this window for 23% better completion rates.
                  </p>
                </div>
                
                <div className="border rounded-lg p-4 bg-purple-50 border-purple-200">
                  <h4 className="font-medium text-purple-900">Team Collaboration</h4>
                  <p className="text-sm text-purple-700 mt-1">
                    Cross-functional team efficiency increased by 15% when Manufacturing Managers collaborate with Production Planners.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default UserAnalytics;