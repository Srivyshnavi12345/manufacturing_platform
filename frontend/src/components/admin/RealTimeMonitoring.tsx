import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { 
  Monitor, 
  Cpu, 
  HardDrive, 
  Wifi, 
  Activity,
  AlertTriangle,
  CheckCircle,
  Zap,
  Thermometer,
  Network,
  Server,
  Eye
} from 'lucide-react';

// Mock real-time system data
const systemMetrics = {
  cpu: { usage: 45, temperature: 62, cores: 8 },
  memory: { used: 6.2, total: 16, percentage: 39 },
  disk: { used: 245, total: 512, percentage: 48 },
  network: { download: 125.4, upload: 89.2, latency: 12 },
  services: [
    { name: 'Manufacturing Service', status: 'online', port: 3002, uptime: '99.9%' },
    { name: 'Inventory Service', status: 'online', port: 3003, uptime: '99.8%' },
    { name: 'Analytics Service', status: 'online', port: 3004, uptime: '99.7%' },
    { name: 'API Gateway', status: 'online', port: 3001, uptime: '99.9%' },
    { name: 'Production Service', status: 'warning', port: 3005, uptime: '98.2%' },
    { name: 'Notification Service', status: 'online', port: 3006, uptime: '99.5%' }
  ]
};

const activeConnections = [
  { user: 'John Doe', ip: '192.168.1.45', location: 'Manufacturing Floor', device: 'Desktop', since: '09:15 AM' },
  { user: 'Jane Smith', ip: '192.168.1.67', location: 'Planning Office', device: 'Laptop', since: '08:30 AM' },
  { user: 'Mike Johnson', ip: '192.168.1.89', location: 'Work Station A', device: 'Tablet', since: '07:45 AM' },
  { user: 'Sarah Wilson', ip: '192.168.1.23', location: 'Inventory Room', device: 'Mobile', since: '09:00 AM' }
];

const systemAlerts = [
  { 
    id: 1, 
    level: 'warning', 
    message: 'Production Service response time increased by 15%', 
    time: '2 mins ago',
    component: 'Production Service'
  },
  { 
    id: 2, 
    level: 'info', 
    message: 'Backup completed successfully', 
    time: '5 mins ago',
    component: 'Backup System'
  },
  { 
    id: 3, 
    level: 'success', 
    message: 'Database optimization completed', 
    time: '12 mins ago',
    component: 'Database'
  }
];

const RealTimeMonitoring: React.FC = () => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isLive, setIsLive] = useState(true);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'online':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      case 'offline':
        return <AlertTriangle className="w-4 h-4 text-red-500" />;
      default:
        return <CheckCircle className="w-4 h-4 text-gray-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'online':
        return <Badge className="bg-green-100 text-green-800">Online</Badge>;
      case 'warning':
        return <Badge className="bg-yellow-100 text-yellow-800">Warning</Badge>;
      case 'offline':
        return <Badge variant="destructive">Offline</Badge>;
      default:
        return <Badge variant="secondary">Unknown</Badge>;
    }
  };

  const getAlertIcon = (level: string) => {
    switch (level) {
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      case 'success':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'info':
        return <Eye className="w-4 h-4 text-blue-500" />;
      default:
        return <AlertTriangle className="w-4 h-4 text-gray-500" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header with Live Status */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Monitor className="w-6 h-6 text-primary" />
            Real-time System Monitor
          </h2>
          <Badge className="bg-green-100 text-green-800 flex items-center gap-1">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            Live
          </Badge>
        </div>
        <div className="text-sm text-muted-foreground">
          Last updated: {currentTime.toLocaleTimeString()}
        </div>
      </div>

      {/* System Resource Monitoring */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">CPU Usage</CardTitle>
            <Cpu className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{systemMetrics.cpu.usage}%</div>
            <Progress value={systemMetrics.cpu.usage} className="mt-2" />
            <div className="flex justify-between text-xs text-muted-foreground mt-2">
              <span>{systemMetrics.cpu.cores} cores</span>
              <span>{systemMetrics.cpu.temperature}°C</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Memory</CardTitle>
            <HardDrive className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{systemMetrics.memory.percentage}%</div>
            <Progress value={systemMetrics.memory.percentage} className="mt-2" />
            <div className="text-xs text-muted-foreground mt-2">
              {systemMetrics.memory.used}GB / {systemMetrics.memory.total}GB
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Disk Space</CardTitle>
            <Server className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{systemMetrics.disk.percentage}%</div>
            <Progress value={systemMetrics.disk.percentage} className="mt-2" />
            <div className="text-xs text-muted-foreground mt-2">
              {systemMetrics.disk.used}GB / {systemMetrics.disk.total}GB
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Network</CardTitle>
            <Network className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{systemMetrics.network.latency}ms</div>
            <div className="text-xs text-muted-foreground mt-2 space-y-1">
              <div>↓ {systemMetrics.network.download} MB/s</div>
              <div>↑ {systemMetrics.network.upload} MB/s</div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Service Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Server className="w-5 h-5" />
              Service Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {systemMetrics.services.map((service, index) => (
                <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                  <div className="flex items-center gap-3">
                    {getStatusIcon(service.status)}
                    <div>
                      <h4 className="font-medium">{service.name}</h4>
                      <p className="text-xs text-muted-foreground">Port: {service.port}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">{service.uptime}</span>
                    {getStatusBadge(service.status)}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Active Connections */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Wifi className="w-5 h-5" />
              Active Connections
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {activeConnections.map((connection, index) => (
                <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                  <div>
                    <h4 className="font-medium">{connection.user}</h4>
                    <div className="text-xs text-muted-foreground space-y-1">
                      <div>{connection.ip} • {connection.location}</div>
                      <div>{connection.device} • Since {connection.since}</div>
                    </div>
                  </div>
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Real-time Alerts */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="w-5 h-5" />
            Real-time System Alerts
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {systemAlerts.map((alert) => (
              <div key={alert.id} className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                {getAlertIcon(alert.level)}
                <div className="flex-1">
                  <p className="text-sm font-medium">{alert.message}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-muted-foreground">{alert.component}</span>
                    <span className="text-xs text-muted-foreground">•</span>
                    <span className="text-xs text-muted-foreground">{alert.time}</span>
                  </div>
                </div>
                <Button size="sm" variant="outline">
                  View
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default RealTimeMonitoring;