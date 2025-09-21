import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { 
  Activity, 
  AlertCircle, 
  CheckCircle, 
  Clock, 
  TrendingUp, 
  TrendingDown,
  Zap,
  Wifi,
  WifiOff,
  Bell,
  BellRing,
  Monitor,
  Cpu,
  HardDrive,
  MemoryStick,
  Thermometer,
  Signal,
  Play,
  Pause,
  Square
} from 'lucide-react';

interface LiveMetric {
  id: string;
  name: string;
  value: number;
  unit: string;
  status: 'good' | 'warning' | 'critical';
  trend: 'up' | 'down' | 'stable';
  lastUpdate: Date;
}

interface SystemAlert {
  id: string;
  type: 'info' | 'warning' | 'error' | 'success';
  message: string;
  timestamp: Date;
  acknowledged: boolean;
  priority: 'low' | 'medium' | 'high';
}

const RealTimeMonitoring: React.FC = () => {
  const [isConnected, setIsConnected] = useState(true);
  const [liveMetrics, setLiveMetrics] = useState<LiveMetric[]>([]);
  const [alerts, setAlerts] = useState<SystemAlert[]>([]);
  const [isMonitoring, setIsMonitoring] = useState(true);

  // Simulate real-time data updates
  useEffect(() => {
    const interval = setInterval(() => {
      if (isMonitoring) {
        updateLiveMetrics();
        generateRandomAlert();
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [isMonitoring]);

  // Initialize data
  useEffect(() => {
    initializeData();
  }, []);

  const initializeData = () => {
    const initialMetrics: LiveMetric[] = [
      {
        id: '1',
        name: 'Production Rate',
        value: 85.2,
        unit: 'units/hr',
        status: 'good',
        trend: 'up',
        lastUpdate: new Date()
      },
      {
        id: '2',
        name: 'Equipment Efficiency',
        value: 92.1,
        unit: '%',
        status: 'good',
        trend: 'stable',
        lastUpdate: new Date()
      },
      {
        id: '3',
        name: 'Energy Consumption',
        value: 78.5,
        unit: 'kW',
        status: 'warning',
        trend: 'up',
        lastUpdate: new Date()
      },
      {
        id: '4',
        name: 'Temperature',
        value: 72.3,
        unit: '°C',
        status: 'good',
        trend: 'stable',
        lastUpdate: new Date()
      },
      {
        id: '5',
        name: 'Quality Score',
        value: 96.8,
        unit: '%',
        status: 'good',
        trend: 'up',
        lastUpdate: new Date()
      },
      {
        id: '6',
        name: 'Downtime',
        value: 2.1,
        unit: 'min',
        status: 'critical',
        trend: 'down',
        lastUpdate: new Date()
      }
    ];

    const initialAlerts: SystemAlert[] = [
      {
        id: '1',
        type: 'warning',
        message: 'Work Center 3 approaching maintenance threshold',
        timestamp: new Date(),
        acknowledged: false,
        priority: 'medium'
      },
      {
        id: '2',
        type: 'info',
        message: 'Production target exceeded by 5% this hour',
        timestamp: new Date(Date.now() - 300000),
        acknowledged: true,
        priority: 'low'
      }
    ];

    setLiveMetrics(initialMetrics);
    setAlerts(initialAlerts);
  };

  const updateLiveMetrics = () => {
    setLiveMetrics(prev => 
      prev.map(metric => ({
        ...metric,
        value: metric.value + (Math.random() - 0.5) * 5,
        trend: Math.random() > 0.5 ? 'up' : Math.random() > 0.25 ? 'down' : 'stable',
        status: metric.value > 90 ? 'good' : metric.value > 70 ? 'warning' : 'critical',
        lastUpdate: new Date()
      }))
    );
  };

  const generateRandomAlert = () => {
    if (Math.random() > 0.8) { // 20% chance to generate an alert
      const alertTypes = ['info', 'warning', 'error', 'success'] as const;
      const priorities = ['low', 'medium', 'high'] as const;
      const messages = [
        'Machine M-001 completed maintenance cycle',
        'Quality check detected minor deviation in batch B-123',
        'New production order MO-456 assigned to Work Center 2',
        'Energy efficiency improved by 3% this shift',
        'Operator shift change notification',
        'Material shortage detected for component C-789'
      ];

      const newAlert: SystemAlert = {
        id: Date.now().toString(),
        type: alertTypes[Math.floor(Math.random() * alertTypes.length)],
        message: messages[Math.floor(Math.random() * messages.length)],
        timestamp: new Date(),
        acknowledged: false,
        priority: priorities[Math.floor(Math.random() * priorities.length)]
      };

      setAlerts(prev => [newAlert, ...prev.slice(0, 9)]); // Keep only 10 recent alerts
    }
  };

  const acknowledgeAlert = (alertId: string) => {
    setAlerts(prev => 
      prev.map(alert => 
        alert.id === alertId ? { ...alert, acknowledged: true } : alert
      )
    );
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'good': return <CheckCircle className="w-4 h-4 text-green-600" />;
      case 'warning': return <AlertCircle className="w-4 h-4 text-yellow-600" />;
      case 'critical': return <AlertCircle className="w-4 h-4 text-red-600" />;
      default: return <Activity className="w-4 h-4 text-gray-600" />;
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up': return <TrendingUp className="w-3 h-3 text-green-600" />;
      case 'down': return <TrendingDown className="w-3 h-3 text-red-600" />;
      default: return <Activity className="w-3 h-3 text-gray-600" />;
    }
  };

  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'error': return <AlertCircle className="w-4 h-4 text-red-600" />;
      case 'warning': return <AlertCircle className="w-4 h-4 text-yellow-600" />;
      case 'success': return <CheckCircle className="w-4 h-4 text-green-600" />;
      default: return <Bell className="w-4 h-4 text-blue-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'good': return 'text-green-600 bg-green-50';
      case 'warning': return 'text-yellow-600 bg-yellow-50';
      case 'critical': return 'text-red-600 bg-red-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  return (
    <div className="space-y-6">
      {/* Connection Status and Controls */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="flex items-center gap-2">
              <Monitor className="w-5 h-5" />
              Real-Time Performance Monitoring
            </CardTitle>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                {isConnected ? (
                  <>
                    <Wifi className="w-4 h-4 text-green-600" />
                    <span className="text-sm text-green-600">Connected</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="w-4 h-4 text-red-600" />
                    <span className="text-sm text-red-600">Disconnected</span>
                  </>
                )}
              </div>
              <Button
                variant={isMonitoring ? "default" : "outline"}
                size="sm"
                onClick={() => setIsMonitoring(!isMonitoring)}
              >
                {isMonitoring ? (
                  <>
                    <Pause className="w-4 h-4 mr-2" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 mr-2" />
                    Resume
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Live Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {liveMetrics.map((metric) => (
          <Card key={metric.id} className="relative">
            <CardHeader className="pb-2">
              <div className="flex justify-between items-start">
                <CardTitle className="text-sm font-medium">{metric.name}</CardTitle>
                <div className="flex items-center gap-1">
                  {getStatusIcon(metric.status)}
                  {getTrendIcon(metric.trend)}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="text-2xl font-bold">
                  {metric.value.toFixed(1)}
                  <span className="text-sm text-muted-foreground ml-1">{metric.unit}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <Badge className={getStatusColor(metric.status)}>
                    {metric.status.toUpperCase()}
                  </Badge>
                  <span className="text-muted-foreground">
                    {metric.lastUpdate.toLocaleTimeString()}
                  </span>
                </div>
                {metric.status === 'good' && (
                  <Progress value={Math.min(metric.value, 100)} className="h-2" />
                )}
              </div>
            </CardContent>
            {isMonitoring && (
              <div className="absolute top-2 right-2">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              </div>
            )}
          </Card>
        ))}
      </div>

      {/* System Health Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Cpu className="w-5 h-5" />
              System Performance
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>CPU Usage</span>
                <span>65%</span>
              </div>
              <Progress value={65} className="h-2" />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Memory Usage</span>
                <span>78%</span>
              </div>
              <Progress value={78} className="h-2" />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Disk Space</span>
                <span>45%</span>
              </div>
              <Progress value={45} className="h-2" />
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Network I/O</span>
                <span>32%</span>
              </div>
              <Progress value={32} className="h-2" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="w-5 h-5" />
              Live Alerts
              {alerts.filter(a => !a.acknowledged).length > 0 && (
                <Badge variant="destructive" className="ml-2">
                  {alerts.filter(a => !a.acknowledged).length}
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {alerts.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No alerts at this time
                </p>
              ) : (
                alerts.map((alert) => (
                  <div 
                    key={alert.id} 
                    className={`flex items-start gap-3 p-3 rounded-lg border ${
                      alert.acknowledged 
                        ? 'bg-gray-50 border-gray-200' 
                        : 'bg-white border-l-4 border-l-blue-500'
                    }`}
                  >
                    <div className="flex-shrink-0">
                      {getAlertIcon(alert.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm ${alert.acknowledged ? 'text-gray-600' : 'text-gray-900'}`}>
                        {alert.message}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-gray-500">
                          {alert.timestamp.toLocaleTimeString()}
                        </span>
                        <Badge 
                          variant={alert.priority === 'high' ? 'destructive' : 
                                  alert.priority === 'medium' ? 'default' : 'secondary'}
                          className="text-xs"
                        >
                          {alert.priority}
                        </Badge>
                      </div>
                    </div>
                    {!alert.acknowledged && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => acknowledgeAlert(alert.id)}
                        className="text-xs"
                      >
                        Ack
                      </Button>
                    )}
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Equipment Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="w-5 h-5" />
            Equipment Status Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {['WC-001', 'WC-002', 'WC-003', 'WC-004', 'WC-005'].map((workCenter, index) => (
              <div key={workCenter} className="text-center p-4 border rounded-lg">
                <div className="text-lg font-semibold">{workCenter}</div>
                <div className={`text-sm ${
                  index % 3 === 0 ? 'text-green-600' : 
                  index % 3 === 1 ? 'text-yellow-600' : 'text-red-600'
                }`}>
                  {index % 3 === 0 ? 'Operational' : 
                   index % 3 === 1 ? 'Maintenance' : 'Offline'}
                </div>
                <div className="mt-2">
                  <div className={`w-3 h-3 rounded-full mx-auto ${
                    index % 3 === 0 ? 'bg-green-500 animate-pulse' : 
                    index % 3 === 1 ? 'bg-yellow-500' : 'bg-red-500'
                  }`}></div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default RealTimeMonitoring;