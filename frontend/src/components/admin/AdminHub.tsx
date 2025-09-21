import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import UserAnalytics from './UserAnalytics';
import BackupManager from './BackupManager';
import RealTimeMonitoring from './RealTimeMonitoring';
import { 
  Users, 
  Activity, 
  BarChart3, 
  Settings,
  Shield,
  Zap,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  Clock,
  Wrench,
  Target,
  Brain,
  Bell,
  Calendar,
  Database,
  Monitor
} from 'lucide-react';
import { Progress } from '@/components/ui/progress';

// Mock data for admin features
const systemHealth = {
  uptime: '99.8%',
  responseTime: '145ms',
  activeUsers: 28,
  systemLoad: 65,
  diskSpace: 78,
  memoryUsage: 52
};

const recentActivities = [
  { id: 1, user: 'John Doe', action: 'Created Manufacturing Order MO-001', time: '2 mins ago', type: 'order' },
  { id: 2, user: 'Jane Smith', action: 'Updated Work Center WC-002', time: '5 mins ago', type: 'update' },
  { id: 3, user: 'Mike Johnson', action: 'Completed Work Order WO-001', time: '8 mins ago', type: 'completion' },
  { id: 4, user: 'Sarah Wilson', action: 'Added new product to inventory', time: '12 mins ago', type: 'inventory' },
  { id: 5, user: 'David Brown', action: 'Generated Quality Report', time: '15 mins ago', type: 'report' }
];

const userStats = [
  { role: 'Manufacturing Manager', count: 3, active: 2, efficiency: 94 },
  { role: 'Production Planner', count: 2, active: 2, efficiency: 88 },
  { role: 'Operator', count: 15, active: 12, efficiency: 92 },
  { role: 'Inventory Manager', count: 4, active: 3, efficiency: 96 },
  { role: 'Quality Controller', count: 4, active: 3, efficiency: 91 }
];

const systemAlerts = [
  { id: 1, type: 'warning', message: 'Work Center WC-003 scheduled for maintenance in 2 days', priority: 'medium' },
  { id: 2, type: 'info', message: 'New feature: Real-time inventory tracking is now available', priority: 'low' },
  { id: 3, type: 'success', message: 'System backup completed successfully', priority: 'low' },
  { id: 4, type: 'warning', message: 'High demand detected for Product P-001', priority: 'high' }
];

const optimizationSuggestions = [
  {
    id: 1,
    title: 'Optimize Work Center Utilization',
    description: 'WC-002 has 15% idle time that could be allocated to pending orders',
    impact: 'High',
    savings: '$2,400/month'
  },
  {
    id: 2,
    title: 'Reduce Setup Times',
    description: 'Implement SMED methodology in Assembly line to reduce changeover time by 40%',
    impact: 'Medium',
    savings: '$1,800/month'
  },
  {
    id: 3,
    title: 'Inventory Reorder Point Adjustment',
    description: 'Adjust reorder points for 5 components to prevent stockouts',
    impact: 'Medium',
    savings: '$1,200/month'
  }
];

const AdminHub: React.FC = () => {
  const [activeTab, setActiveTab] = useState('overview');

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'order': return <Calendar className="w-4 h-4 text-blue-500" />;
      case 'update': return <Settings className="w-4 h-4 text-yellow-500" />;
      case 'completion': return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'inventory': return <Database className="w-4 h-4 text-purple-500" />;
      case 'report': return <BarChart3 className="w-4 h-4 text-orange-500" />;
      default: return <Activity className="w-4 h-4 text-gray-500" />;
    }
  };

  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'warning': return <AlertCircle className="w-4 h-4 text-yellow-500" />;
      case 'success': return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'info': return <Bell className="w-4 h-4 text-blue-500" />;
      default: return <AlertCircle className="w-4 h-4 text-gray-500" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Admin Hub Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Shield className="w-6 h-6 text-primary" />
            Admin Control Center
          </h2>
          <p className="text-muted-foreground">Advanced system management and monitoring</p>
        </div>
        <Button className="gap-2">
          <Monitor className="w-4 h-4" />
          Real-time Monitor
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-7">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="users">Users</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="optimization">AI Optimization</TabsTrigger>
          <TabsTrigger value="backup">Data Mgmt</TabsTrigger>
          <TabsTrigger value="user-analytics">User Analytics</TabsTrigger>
          <TabsTrigger value="monitoring">Real-time</TabsTrigger>
        </TabsList>

        {/* System Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          {/* System Health */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">System Health</CardTitle>
                <Zap className="h-4 w-4 text-green-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">{systemHealth.uptime}</div>
                <p className="text-xs text-muted-foreground">Uptime (Last 30 days)</p>
                <div className="mt-2 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Response Time</span>
                    <span className="font-medium">{systemHealth.responseTime}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Active Users</span>
                    <span className="font-medium">{systemHealth.activeUsers}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Resource Usage</CardTitle>
                <Activity className="h-4 w-4 text-blue-500" />
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>CPU Load</span>
                    <span className="font-medium">{systemHealth.systemLoad}%</span>
                  </div>
                  <Progress value={systemHealth.systemLoad} className="h-2" />
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Memory</span>
                    <span className="font-medium">{systemHealth.memoryUsage}%</span>
                  </div>
                  <Progress value={systemHealth.memoryUsage} className="h-2" />
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Disk Space</span>
                    <span className="font-medium">{systemHealth.diskSpace}%</span>
                  </div>
                  <Progress value={systemHealth.diskSpace} className="h-2" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">System Alerts</CardTitle>
                <Bell className="h-4 w-4 text-yellow-500" />
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {systemAlerts.slice(0, 3).map((alert) => (
                    <div key={alert.id} className="flex items-start gap-2 p-2 rounded-md bg-muted/50">
                      {getAlertIcon(alert.type)}
                      <div className="flex-1">
                        <p className="text-xs">{alert.message}</p>
                        <Badge variant="outline" className="mt-1 text-xs">
                          {alert.priority}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Activities */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="w-5 h-5" />
                Real-time Activity Feed
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {recentActivities.map((activity) => (
                  <div key={activity.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors">
                    {getActivityIcon(activity.type)}
                    <div className="flex-1">
                      <p className="text-sm font-medium">{activity.action}</p>
                      <p className="text-xs text-muted-foreground">by {activity.user}</p>
                    </div>
                    <span className="text-xs text-muted-foreground">{activity.time}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* User Management Tab */}
        <TabsContent value="users" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                User Statistics by Role
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {userStats.map((stat, index) => (
                  <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                    <div className="flex-1">
                      <h4 className="font-medium">{stat.role}</h4>
                      <div className="flex items-center gap-4 mt-1">
                        <span className="text-sm text-muted-foreground">
                          {stat.active}/{stat.count} active
                        </span>
                        <span className="text-sm text-muted-foreground">
                          {stat.efficiency}% efficiency
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge variant={stat.efficiency > 90 ? 'default' : 'secondary'}>
                        {stat.efficiency}%
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Advanced Analytics Tab */}
        <TabsContent value="analytics" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  Production Trends
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Orders This Week</span>
                    <span className="font-bold text-green-600">+15%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Efficiency Rate</span>
                    <span className="font-bold text-blue-600">92.5%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">On-time Delivery</span>
                    <span className="font-bold text-green-600">96.2%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Quality Score</span>
                    <span className="font-bold text-purple-600">98.5%</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="w-5 h-5" />
                  Performance Metrics
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Overall Equipment Effectiveness</span>
                      <span className="font-medium">87%</span>
                    </div>
                    <Progress value={87} className="h-2" />
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Resource Utilization</span>
                      <span className="font-medium">82%</span>
                    </div>
                    <Progress value={82} className="h-2" />
                  </div>
                  <div>
                    <div className="flex justify-between text-sm mb-1">
                      <span>Cost Efficiency</span>
                      <span className="font-medium">91%</span>
                    </div>
                    <Progress value={91} className="h-2" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* AI Optimization Tab */}
        <TabsContent value="optimization" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="w-5 h-5" />
                AI-Powered Optimization Suggestions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {optimizationSuggestions.map((suggestion) => (
                  <div key={suggestion.id} className="border rounded-lg p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h4 className="font-medium">{suggestion.title}</h4>
                        <p className="text-sm text-muted-foreground mt-1">
                          {suggestion.description}
                        </p>
                      </div>
                      <Badge variant={suggestion.impact === 'High' ? 'default' : 'secondary'}>
                        {suggestion.impact} Impact
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-green-600">
                        Potential Savings: {suggestion.savings}
                      </span>
                      <Button size="sm" variant="outline">
                        Implement
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Data Management Tab */}
        <TabsContent value="backup" className="space-y-6">
          <BackupManager />
        </TabsContent>

        {/* User Analytics Tab */}
        <TabsContent value="user-analytics" className="space-y-6">
          <UserAnalytics />
        </TabsContent>

        {/* Real-time Monitoring Tab */}
        <TabsContent value="monitoring" className="space-y-6">
          <RealTimeMonitoring />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminHub;