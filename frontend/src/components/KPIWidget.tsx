import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { LucideIcon } from 'lucide-react';

interface KPIWidgetProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  color: 'primary' | 'success' | 'warning' | 'info' | 'destructive';
  onClick?: () => void;
}

const colorClasses = {
  primary: {
    bg: 'bg-gradient-to-br from-primary to-primary-hover',
    text: 'text-primary-foreground',
    iconBg: 'bg-primary/10',
    iconColor: 'text-primary'
  },
  success: {
    bg: 'bg-gradient-to-br from-success to-green-600',
    text: 'text-success-foreground',
    iconBg: 'bg-success/10',
    iconColor: 'text-success'
  },
  warning: {
    bg: 'bg-gradient-to-br from-warning to-orange-600',
    text: 'text-warning-foreground',
    iconBg: 'bg-warning/10',
    iconColor: 'text-warning'
  },
  info: {
    bg: 'bg-gradient-to-br from-info to-blue-600',
    text: 'text-info-foreground',
    iconBg: 'bg-info/10',
    iconColor: 'text-info'
  },
  destructive: {
    bg: 'bg-gradient-to-br from-destructive to-red-600',
    text: 'text-destructive-foreground',
    iconBg: 'bg-destructive/10',
    iconColor: 'text-destructive'
  }
};

export const KPIWidget: React.FC<KPIWidgetProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  color,
  onClick
}) => {
  const colors = colorClasses[color];

  return (
    <Card 
      className={`cursor-pointer transition-all duration-200 hover:scale-105 hover:shadow-lg border-0 ${colors.bg} ${colors.text}`}
      onClick={onClick}
    >
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium opacity-90 mb-1">{title}</p>
            <div className="flex items-baseline gap-2">
              <p className="text-3xl font-bold">{value}</p>
              {trend && (
                <span className={`text-xs px-2 py-1 rounded-full ${
                  trend.isPositive 
                    ? 'bg-green-500/20 text-green-100' 
                    : 'bg-red-500/20 text-red-100'
                }`}>
                  {trend.isPositive ? '+' : ''}{trend.value}%
                </span>
              )}
            </div>
            {subtitle && (
              <p className="text-xs opacity-75 mt-1">{subtitle}</p>
            )}
          </div>
          <div className="ml-4">
            <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
              <Icon className="w-6 h-6" />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};