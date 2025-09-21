import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import RealTimeMonitoring from './RealTimeMonitoring';
import { 
  TrendingUp, 
  Target, 
  Award, 
  Brain,
  Zap,
  DollarSign,
  Clock,
  Users,
  AlertCircle,
  CheckCircle,
  BarChart3,
  LineChart,
  PieChart,
  Activity,
  Lightbulb,
  Rocket,
  Star,
  Trophy,
  ThumbsUp,
  Maximize,
  Monitor
} from 'lucide-react';

interface ManagementMetric {
  id: string;
  title: string;
  value: string | number;
  change: number;
  trend: 'up' | 'down' | 'stable';
  target?: number;
  unit?: string;
  category: 'efficiency' | 'quality' | 'cost' | 'time';
}

interface OptimizationSuggestion {
  id: string;
  title: string;
  description: string;
  impact: 'high' | 'medium' | 'low';
  savings: string;
  effort: 'low' | 'medium' | 'high';
  category: string;
  points: number;
}

interface PerformanceGoal {
  id: string;
  title: string;
  current: number;
  target: number;
  deadline: string;
  priority: 'high' | 'medium' | 'low';
  points: number;
}

const ManagementDashboard: React.FC = () => {
  const [activeView, setActiveView] = useState('overview');
  const [totalPoints, setTotalPoints] = useState(0);

  // Management Metrics Data
  const managementMetrics: ManagementMetric[] = [
    {
      id: '1',
      title: 'Overall Equipment Effectiveness (OEE)',
      value: 87.5,
      change: 5.2,
      trend: 'up',
      target: 85,
      unit: '%',
      category: 'efficiency'
    },
    {
      id: '2',
      title: 'First Pass Yield',
      value: 94.2,
      change: 2.1,
      trend: 'up',
      target: 90,
      unit: '%',
      category: 'quality'
    },
    {
      id: '3',
      title: 'Cost Per Unit',
      value: 12.45,
      change: -8.3,
      trend: 'down',
      target: 15,
      unit: '$',
      category: 'cost'
    },
    {
      id: '4',
      title: 'Average Lead Time',
      value: 3.2,
      change: -15.8,
      trend: 'down',
      target: 4,
      unit: 'days',
      category: 'time'
    }
  ];

  // AI-Powered Optimization Suggestions
  const optimizationSuggestions: OptimizationSuggestion[] = [
    {
      id: '1',
      title: 'Implement Predictive Maintenance',
      description: 'Use IoT sensors to predict equipment failures before they occur, reducing downtime by 35%',
      impact: 'high',
      savings: '$15,000/month',
      effort: 'medium',
      category: 'Equipment',
      points: 250
    },
    {
      id: '2',
      title: 'Optimize Production Scheduling',
      description: 'AI-driven scheduling can reduce setup times by 25% and increase throughput by 12%',
      impact: 'high',
      savings: '$8,500/month',
      effort: 'low',
      category: 'Operations',
      points: 200
    },
    {
      id: '3',
      title: 'Lean Manufacturing Implementation',
      description: 'Eliminate waste in material flow and reduce inventory holding costs by 30%',
      impact: 'medium',
      savings: '$6,200/month',
      effort: 'high',
      category: 'Process',
      points: 180
    },
    {
      id: '4',
      title: 'Quality Control Automation',
      description: 'Implement automated quality checks to reduce defects by 40% and inspection time by 60%',
      impact: 'high',
      savings: '$9,800/month',
      effort: 'medium',
      category: 'Quality',
      points: 220
    }
  ];

  // Performance Goals
  const performanceGoals: PerformanceGoal[] = [
    {
      id: '1',
      title: 'Reduce Manufacturing Lead Time to 2.5 days',
      current: 3.2,
      target: 2.5,
      deadline: '2025-12-31',
      priority: 'high',
      points: 300
    },
    {
      id: '2',
      title: 'Achieve 95% OEE',
      current: 87.5,
      target: 95,
      deadline: '2025-11-30',
      priority: 'high',
      points: 400
    },
    {
      id: '3',
      title: 'Reduce Cost Per Unit to $10',
      current: 12.45,
      target: 10,
      deadline: '2026-03-31',
      priority: 'medium',
      points: 350
    }
  ];

  // Calculate total available points
  useEffect(() => {
    const suggestionPoints = optimizationSuggestions.reduce((sum, suggestion) => sum + suggestion.points, 0);
    const goalPoints = performanceGoals.reduce((sum, goal) => sum + goal.points, 0);
    setTotalPoints(suggestionPoints + goalPoints);
  }, []);

  const getMetricColor = (category: string) => {
    switch (category) {
      case 'efficiency': return 'text-blue-600';
      case 'quality': return 'text-green-600';
      case 'cost': return 'text-purple-600';
      case 'time': return 'text-orange-600';
      default: return 'text-gray-600';
    }
  };

  const getImpactBadge = (impact: string) => {
    const config = {
      high: { color: 'bg-red-100 text-red-800', icon: <Rocket className="w-3 h-3" /> },
      medium: { color: 'bg-yellow-100 text-yellow-800', icon: <Zap className="w-3 h-3" /> },
      low: { color: 'bg-green-100 text-green-800', icon: <ThumbsUp className="w-3 h-3" /> }
    };
    
    return (
      <Badge className={`${config[impact as keyof typeof config].color} flex items-center gap-1`}>
        {config[impact as keyof typeof config].icon}
        {impact.toUpperCase()}
      </Badge>
    );
  };

  const getProgressPercentage = (current: number, target: number) => {
    return Math.min((current / target) * 100, 100);
  };

  return (
    <div className="space-y-6">
      {/* Header with Points System */}
      <Card className="bg-gradient-to-r from-purple-600 to-blue-600 text-white">
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-2xl font-bold flex items-center gap-2">
                <Trophy className="w-6 h-6" />
                Management Excellence Dashboard
              </CardTitle>
              <p className="text-purple-100 mt-2">
                Optimize operations and earn points for achieving excellence
              </p>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold flex items-center gap-2">
                <Star className="w-8 h-8 text-yellow-300" />
                {totalPoints.toLocaleString()}
              </div>
              <p className="text-purple-100">Available Points</p>
            </div>
          </div>
        </CardHeader>
      </Card>

      <Tabs value={activeView} onValueChange={setActiveView} className="space-y-4">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="metrics">Metrics</TabsTrigger>
          <TabsTrigger value="optimization">Optimization</TabsTrigger>
          <TabsTrigger value="goals">Goals</TabsTrigger>
          <TabsTrigger value="monitoring">Live Monitor</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Key Performance Indicators */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {managementMetrics.map((metric) => (
              <Card key={metric.id} className="relative overflow-hidden">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className={`text-sm font-medium ${getMetricColor(metric.category)}`}>
                      {metric.title}
                    </CardTitle>
                    {metric.trend === 'up' ? (
                      <TrendingUp className="w-4 h-4 text-green-600" />
                    ) : metric.trend === 'down' ? (
                      <TrendingUp className="w-4 h-4 text-red-600 rotate-180" />
                    ) : (
                      <Activity className="w-4 h-4 text-gray-600" />
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="text-2xl font-bold">
                      {typeof metric.value === 'number' ? metric.value.toFixed(1) : metric.value}
                      {metric.unit && <span className="text-sm text-muted-foreground ml-1">{metric.unit}</span>}
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className={`${metric.change > 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {metric.change > 0 ? '+' : ''}{metric.change.toFixed(1)}%
                      </span>
                      {metric.target && (
                        <span className="text-muted-foreground">
                          Target: {metric.target}{metric.unit}
                        </span>
                      )}
                    </div>
                    {metric.target && (
                      <Progress 
                        value={getProgressPercentage(Number(metric.value), metric.target)} 
                        className="h-2"
                      />
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Quick Insights */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Brain className="w-5 h-5 text-purple-600" />
                  AI Insights
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg">
                  <Lightbulb className="w-5 h-5 text-blue-600 mt-0.5" />
                  <div>
                    <p className="font-medium text-blue-900">Peak Performance Detected</p>
                    <p className="text-sm text-blue-700">Your OEE is 2.5% above target. Consider this the baseline for other work centers.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 bg-yellow-50 rounded-lg">
                  <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />
                  <div>
                    <p className="font-medium text-yellow-900">Optimization Opportunity</p>
                    <p className="text-sm text-yellow-700">Work Center 3 has 18% idle time that could boost overall productivity.</p>
                  </div>
                </div>
                <div className="flex items-start gap-3 p-3 bg-green-50 rounded-lg">
                  <CheckCircle className="w-5 h-5 text-green-600 mt-0.5" />
                  <div>
                    <p className="font-medium text-green-900">Cost Reduction Success</p>
                    <p className="text-sm text-green-700">Material optimization saved $4,200 this month vs. target of $3,000.</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="w-5 h-5 text-green-600" />
                  Performance Targets
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {performanceGoals.slice(0, 3).map((goal) => (
                  <div key={goal.id} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-medium text-sm">{goal.title}</span>
                      <Badge className="bg-yellow-100 text-yellow-800">
                        <Star className="w-3 h-3 mr-1" />
                        {goal.points} pts
                      </Badge>
                    </div>
                    <Progress value={getProgressPercentage(goal.current, goal.target)} className="h-2" />
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>Current: {goal.current}</span>
                      <span>Target: {goal.target}</span>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="metrics" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Detailed Metrics */}
            <Card>
              <CardHeader>
                <CardTitle>Efficiency Metrics</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {managementMetrics.filter(m => m.category === 'efficiency').map((metric) => (
                  <div key={metric.id} className="flex justify-between items-center p-3 border rounded-lg">
                    <div>
                      <p className="font-medium">{metric.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {metric.change > 0 ? '+' : ''}{metric.change}% from last period
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold">{metric.value}{metric.unit}</p>
                      {metric.target && (
                        <p className="text-sm text-muted-foreground">Target: {metric.target}{metric.unit}</p>
                      )}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Quality & Cost Metrics</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {managementMetrics.filter(m => m.category === 'quality' || m.category === 'cost').map((metric) => (
                  <div key={metric.id} className="flex justify-between items-center p-3 border rounded-lg">
                    <div>
                      <p className="font-medium">{metric.title}</p>
                      <p className="text-sm text-muted-foreground">
                        {metric.change > 0 ? '+' : ''}{metric.change}% from last period
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold">{metric.value}{metric.unit}</p>
                      {metric.target && (
                        <p className="text-sm text-muted-foreground">Target: {metric.target}{metric.unit}</p>
                      )}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="optimization" className="space-y-6">
          <div className="grid gap-4">
            {optimizationSuggestions.map((suggestion) => (
              <Card key={suggestion.id} className="hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-semibold text-lg">{suggestion.title}</h3>
                        {getImpactBadge(suggestion.impact)}
                        <Badge className="bg-purple-100 text-purple-800">
                          {suggestion.category}
                        </Badge>
                      </div>
                      <p className="text-muted-foreground mb-3">{suggestion.description}</p>
                      <div className="flex items-center gap-4 text-sm">
                        <span className="flex items-center gap-1">
                          <DollarSign className="w-4 h-4 text-green-600" />
                          <strong>{suggestion.savings}</strong> savings
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-4 h-4 text-blue-600" />
                          <strong>{suggestion.effort}</strong> effort
                        </span>
                      </div>
                    </div>
                    <div className="text-right ml-4">
                      <div className="flex items-center gap-1 text-yellow-600 font-bold text-lg">
                        <Star className="w-5 h-5" />
                        {suggestion.points}
                      </div>
                      <p className="text-xs text-muted-foreground">points</p>
                      <Button className="mt-2" size="sm">
                        Implement
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="goals" className="space-y-6">
          <div className="grid gap-4">
            {performanceGoals.map((goal) => (
              <Card key={goal.id}>
                <CardContent className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-semibold text-lg">{goal.title}</h3>
                        <Badge variant={goal.priority === 'high' ? 'destructive' : goal.priority === 'medium' ? 'default' : 'secondary'}>
                          {goal.priority.toUpperCase()} PRIORITY
                        </Badge>
                      </div>
                      <div className="space-y-3">
                        <Progress value={getProgressPercentage(goal.current, goal.target)} className="h-3" />
                        <div className="flex justify-between items-center text-sm">
                          <span>Progress: {goal.current} / {goal.target}</span>
                          <span>Deadline: {new Date(goal.deadline).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right ml-4">
                      <div className="flex items-center gap-1 text-yellow-600 font-bold text-xl">
                        <Trophy className="w-6 h-6" />
                        {goal.points}
                      </div>
                      <p className="text-xs text-muted-foreground">reward points</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="monitoring" className="space-y-6">
          <RealTimeMonitoring />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ManagementDashboard;