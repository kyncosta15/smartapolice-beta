import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { SinistrosFilter, type StatusScope } from './SinistrosFilter';
import { isOpen, isClosed, isIndenizado, isNegado } from '@/hooks/useClaimsStats';
import { TicketDetailsDrawer } from './TicketDetailsDrawer';
import { Claim, Assistance } from '@/types/claims';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, Wrench, BarChart3 } from 'lucide-react';

interface SinistrosDetailsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  filter: 'sinistro' | 'assistencia' | 'todos';
  statusScope?: StatusScope;
  claims: Claim[];
  assistances: Assistance[];
  loading: boolean;
  onDeleteClaim?: (id: string) => void;
  onDeleteAssistance?: (id: string) => void;
  onRefresh?: () => void;
}

export function SinistrosDetailsModal({
  open,
  onOpenChange,
  filter,
  statusScope = 'todos',
  claims,
  assistances,
  loading,
  onDeleteClaim,
  onDeleteAssistance,
  onRefresh,
}: SinistrosDetailsModalProps) {
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [detailsDrawerOpen, setDetailsDrawerOpen] = useState(false);

  const handleViewClaim = (id: string) => {
    setSelectedTicketId(id);
    setDetailsDrawerOpen(true);
  };

  const handleTicketUpdated = () => {
    // Atualizar dados no dashboard
    if (onRefresh) {
      onRefresh();
    }
  };

  const scopeSuffix =
    statusScope === 'abertos'
      ? ' em aberto'
      : statusScope === 'finalizados'
      ? ' finalizados'
      : statusScope === 'indenizados'
      ? ' indenizados'
      : statusScope === 'negados'
      ? ' negados'
      : '';

  const getModalTitle = () => {
    switch (filter) {
      case 'sinistro':
        return `Sinistros${scopeSuffix}`;
      case 'assistencia':
        return `Assistências${scopeSuffix}`;
      default:
        return `Todos os Registros${scopeSuffix}`;
    }
  };

  const inScope = (status: string, statusIndenizacao?: string) => {
    if (statusScope === 'abertos') return isOpen(status, statusIndenizacao);
    if (statusScope === 'finalizados') return isClosed(status, statusIndenizacao);
    if (statusScope === 'indenizados') return isIndenizado(status, statusIndenizacao);
    if (statusScope === 'negados') return isNegado(status, statusIndenizacao);
    return true;
  };

  const getModalIcon = () => {
    switch (filter) {
      case 'sinistro':
        return <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />;
      case 'assistencia':
        return <Wrench className="h-5 w-5 text-green-600 dark:text-green-400" />;
      default:
        return <BarChart3 className="h-5 w-5 text-blue-600 dark:text-blue-400" />;
    }
  };

  const getCount = () => {
    const c = claims.filter(x => inScope(x.status, (x as any).status_indenizacao)).length;
    const a = assistances.filter(x => inScope(x.status, (x as any).status_indenizacao)).length;
    switch (filter) {
      case 'sinistro':
        return c;
      case 'assistencia':
        return a;
      default:
        return c + a;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[97vw] max-w-[1500px] max-h-[93vh] p-0 gap-0 flex flex-col overflow-hidden">
        <DialogHeader className="shrink-0 border-b border-border/60 bg-muted/30 px-5 py-4">
          <DialogTitle className="flex flex-wrap items-center gap-3 text-base md:text-xl">
            {getModalIcon()}
            <span>{getModalTitle()}</span>
            <Badge variant="secondary" className="ml-auto">
              {getCount()} registro{getCount() !== 1 ? 's' : ''}
            </Badge>
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-5 py-4">
          <SinistrosFilter
            statusScope={statusScope}
            claims={claims}
            assistances={assistances}
            loading={loading}
            filter={filter}
            onViewClaim={handleViewClaim}
            onEditClaim={(id) => console.log('Edit claim:', id)}
            // Exclusões são tratadas internamente pelo TicketsListV2;
            // usamos onItemsDeleted para pedir recarga dos dados no dashboard
            onItemsDeleted={onRefresh}
          />
        </div>

      </DialogContent>

      {/* Modal de detalhes do ticket */}
      <TicketDetailsDrawer
        open={detailsDrawerOpen}
        onOpenChange={setDetailsDrawerOpen}
        ticketId={selectedTicketId}
        ticketType={filter === 'assistencia' ? 'assistencia' : 'sinistro'}
        onTicketUpdated={handleTicketUpdated}
      />
    </Dialog>
  );
}
