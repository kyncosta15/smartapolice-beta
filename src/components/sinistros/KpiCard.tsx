import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface KpiCardProps {
  title: string;
  value: number;
  subtitle: string;
  icon: LucideIcon;
  variant: 'total' | 'open' | 'closed' | 'recent';
  size?: 'large' | 'small';
  onClick?: () => void;
  ariaLabel?: string;
  className?: string;
}

const variantStyles = {
  total: 'bg-background border-border',
  open: 'bg-soft border-border',
  closed: 'bg-soft border-border',
  recent: 'bg-soft border-border'
};

const iconColors = {
  total: 'text-muted-foreground',
  open: 'text-warn',
  closed: 'text-ok',
  recent: 'text-primary'
};

export function KpiCard({ 
  title, 
  value, 
  subtitle, 
  icon: Icon, 
  variant, 
  size = 'small',
  onClick,
  ariaLabel,
  className 
}: KpiCardProps) {
  const isClickable = !!onClick;
  
  return (
    <Card 
      className={cn(
        'rounded-2xl shadow-sm transition-all duration-200',
        variantStyles[variant],
        isClickable && 'cursor-pointer hover:shadow-md hover:ring-1 hover:ring-black/5 dark:hover:ring-white/10',
        size === 'large' && 'xl:col-span-3',
        className
      )}
      onClick={onClick}
      role={isClickable ? 'button' : undefined}
      tabIndex={isClickable ? 0 : undefined}
      aria-label={ariaLabel || `${title}: ${value} ${subtitle}`}
      onKeyDown={(e) => {
        if (isClickable && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onClick?.();
        }
      }}
    >
      <CardContent className={cn(
        'p-4',
        size === 'large' && 'p-6'
      )}>
        <div className="flex items-center justify-between mb-3">
          <h3 className={cn(
            'font-medium text-foreground/80',
            size === 'large' ? 'text-lg' : 'text-sm'
          )}>
            {title}
          </h3>
          <Icon className={cn(
            iconColors[variant],
            size === 'large' ? 'h-6 w-6' : 'h-5 w-5'
          )} />
        </div>
        
        <div className="space-y-1">
          <div className={cn(
            'font-bold text-foreground',
            size === 'large' ? 'text-4xl' : 'text-2xl'
          )}>
            {value.toLocaleString('pt-BR')}
          </div>
          <p className={cn(
            'text-muted-foreground',
            size === 'large' ? 'text-base' : 'text-xs'
          )}>
            {subtitle}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}