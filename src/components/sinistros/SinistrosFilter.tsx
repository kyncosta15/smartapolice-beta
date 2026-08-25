import React from 'react';
import { TicketsList } from '@/components/tickets/TicketsList';
import { TicketsListV2 } from '@/components/tickets/TicketsListV2';
import { Badge } from '@/components/ui/badge';
import { useUIVersion } from '@/hooks/useUIVersion';
import { Claim, Assistance } from '@/types/claims';
import { isOpen, isClosed, isIndenizado, isNegado } from '@/hooks/useClaimsStats';

export type StatusScope = 'todos' | 'pendentes' | 'abertos' | 'finalizados' | 'indenizados' | 'negados';

interface SinistrosFilterProps {
  claims: Claim[];
  assistances: Assistance[];
  loading: boolean;
  filter?: 'sinistro' | 'assistencia' | 'todos';
  statusScope?: StatusScope;
  onViewClaim?: (id: string) => void;
  onEditClaim?: (id: string) => void;
  // Mantido para compatibilidade, mas a exclusão agora é controlada internamente pelo TicketsListV2
  onDeleteClaim?: (id: string) => void | Promise<void>;
  // Chamado após uma ou mais exclusões serem concluídas
  onItemsDeleted?: () => void;
}

export function SinistrosFilter({ 
  claims, 
  assistances, 
  loading, 
  filter = 'todos',
  statusScope = 'todos',
  onViewClaim,
  onEditClaim,
  onDeleteClaim,
  onItemsDeleted,
}: SinistrosFilterProps) {
  const uiVersion = useUIVersion('sinistros');

  // Filtrar dados RIGOROSAMENTE baseado no tipo selecionado
  const matchesScope = (status: string, statusIndenizacao?: string) => {
    if (statusScope === 'pendentes' || statusScope === 'abertos') return isOpen(status, statusIndenizacao);
    if (statusScope === 'finalizados') return isClosed(status, statusIndenizacao);
    if (statusScope === 'indenizados') return isIndenizado(status, statusIndenizacao);
    if (statusScope === 'negados') return isNegado(status, statusIndenizacao);
    return true;
  };

  const filteredClaims = (filter === 'assistencia' ? [] : claims).filter(c =>
    matchesScope(c.status, (c as any).status_indenizacao)
  );
  const filteredAssistances = (filter === 'sinistro' ? [] : assistances).filter(a =>
    matchesScope(a.status, (a as any).status_indenizacao)
  );

  const scopeLabel =
    statusScope === 'pendentes' || statusScope === 'abertos'
      ? ' pendentes'
      : statusScope === 'finalizados'
      ? ' finalizados'
      : statusScope === 'indenizados'
      ? ' indenizados'
      : statusScope === 'negados'
      ? ' negados'
      : '';

  const getFilterDescription = () => {
    switch (filter) {
      case 'sinistro':
        return `Mostrando sinistros${scopeLabel} (${filteredClaims.length} encontrados)`;
      case 'assistencia':
        return `Mostrando assistências${scopeLabel} (${filteredAssistances.length} encontradas)`;
      default:
        return `Mostrando tickets${scopeLabel} (${filteredClaims.length + filteredAssistances.length} encontrados)`;
    }
  };

  return (
    <div className="space-y-4">
      {/* Filter indicator */}
      <div className="flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          {getFilterDescription()}
        </div>
        {filter !== 'todos' && (
          <Badge variant="outline" className="text-xs">
            Filtro: {filter === 'sinistro' ? 'Sinistros' : 'Assistências'}
          </Badge>
        )}
      </div>

      {/* Lista filtrada */}
      {uiVersion.useV2 ? (
        <>
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">Lista de Tickets (V2)</h3>
            <Badge variant="secondary" className="text-xs">
              React Aria + Advanced Filtering
            </Badge>
          </div>
          <TicketsListV2
            claims={filteredClaims}
            assistances={filteredAssistances}
            loading={loading}
            onViewClaim={onViewClaim}
            onEditClaim={onEditClaim}
            onItemsDeleted={onItemsDeleted}
          />
        </>
      ) : (
        <>
          {/* V1 não suporta filtragem, então usamos V2 sempre */}
          <TicketsListV2
            claims={filteredClaims as any}
            assistances={filteredAssistances as any}
            loading={loading}
            onViewClaim={onViewClaim}
            onEditClaim={onEditClaim}
            onItemsDeleted={onItemsDeleted}
          />
        </>
      )}
    </div>
  );
}