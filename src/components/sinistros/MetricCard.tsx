import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MetricCardProps {
  title: string;
  value: number;
  variant: 'total' | 'aberto' | 'finalizado' | 'assistencia' | 'negado';
  icon: LucideIcon;
  onClick?: () => void;
  ariaLabel?: string;
  isLoading?: boolean;
  pulse?: boolean;
}

export function MetricCard({ 
  title, 
  value, 
  variant, 
  icon: Icon, 
  onClick,
  ariaLabel,
  isLoading = false,
  pulse = false
}: MetricCardProps) {
  const variantStyles = {
    total: {
      bg: 'bg-card',
      border: 'border-border',
      icon: 'bg-soft',
      iconColor: 'text-primary',
      valueColor: 'text-foreground dark:text-white'
    },
    aberto: {
      bg: 'bg-card',
      border: 'border-warn/30',
      icon: 'bg-warn-bg',
      iconColor: 'text-warn',
      valueColor: 'text-warn'
    },
    finalizado: {
      bg: 'bg-card',
      border: 'border-ok/30',
      icon: 'bg-ok-bg',
      iconColor: 'text-ok',
      valueColor: value === 0 ? 'text-muted-foreground' : 'text-ok'
    },
    negado: {
      bg: 'bg-card',
      border: 'border-bad/30',
      icon: 'bg-bad-bg',
      iconColor: 'text-bad',
      valueColor: value === 0 ? 'text-muted-foreground' : 'text-bad'
    },
    assistencia: {
      bg: 'bg-card',
      border: 'border-border',
      icon: 'bg-ok-bg',
      iconColor: 'text-ok',
      valueColor: 'text-foreground dark:text-white'
    },
  };

  const style = variantStyles[variant];

  if (isLoading) {
    return (
      <Card className="border border-border bg-card rounded-2xl">
        <CardContent className="p-6">
          <div className="space-y-3">
            <Skeleton className="h-5 w-24 bg-secondary dark:bg-card" />
            <Skeleton className="h-10 w-16 bg-secondary dark:bg-card" />
            <Skeleton className="h-4 w-32 bg-secondary dark:bg-card" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card 
      className={cn(
        "border rounded-2xl shadow-md transition-all duration-300",
        style.bg,
        style.border,
        onClick && "cursor-pointer hover:shadow-xl hover:-translate-y-1",
        pulse && variant === 'aberto' && "animate-pulse"
      )}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-label={ariaLabel}
      onKeyDown={(e) => {
        if (onClick && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick();
        }
      }}
    >
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className={cn("p-3 rounded-xl", style.icon)}>
            <Icon className={cn("h-6 w-6", style.iconColor)} />
          </div>
        </div>
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground">
            {title}
          </p>
          <p className={cn("text-3xl font-bold", style.valueColor)}>
            {value}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
