import React from 'react';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
  BarChart3,
  FileText,
  Calculator,
  Settings,
  FileSpreadsheet,
} from 'lucide-react';

interface SinistrosNavProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  className?: string;
}

const menuItems = [
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
  { id: 'importar', label: 'Importar Planilha', icon: FileSpreadsheet },
  { id: 'crlv', label: 'CRLV', icon: FileText },
  { id: 'relatorios', label: 'Relatórios', icon: Calculator },
  { id: 'config', label: 'Configurações', icon: Settings },
];

export function SinistrosNav({ activeTab, onTabChange, className }: SinistrosNavProps) {
  return (
    <TooltipProvider delayDuration={150}>
      <nav
        aria-label="Navegação de sinistros"
        className={cn(
          'inline-flex items-center gap-1 rounded-xl border border-border bg-card/60 p-1 shadow-sm',
          className
        )}
      >
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <Tooltip key={item.id}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-label={item.label}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => onTabChange(item.id)}
                  className={cn(
                    'flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className={cn('hidden', isActive && 'lg:inline')}>{item.label}</span>
                </button>
              </TooltipTrigger>
              <TooltipContent side="bottom">{item.label}</TooltipContent>
            </Tooltip>
          );
        })}
      </nav>
    </TooltipProvider>
  );
}
