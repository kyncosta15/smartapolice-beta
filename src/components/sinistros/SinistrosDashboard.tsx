import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { NovoTicketModalV4 } from './NovoTicketModalV4';
import { useClaimsStats } from '@/hooks/useClaimsStats';
import { ClaimsService } from '@/services/claims';
import { useToast } from '@/hooks/use-toast';
import { SinistrosDetailsModal } from './SinistrosDetailsModal';
import type { StatusScope } from './SinistrosFilter';
import { 
  FileText, 
  CheckCircle, 
  Clock,
  Plus,
  Wrench,
  XCircle,
  AlertTriangle,
  BarChart3,
  DollarSign,
  HeartHandshake
} from 'lucide-react';
import { formatCurrency } from '@/utils/currencyFormatter';

import { Claim, Assistance } from '@/types/claims';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface SinistrosDashboardProps {
  onNavigateToList?: (scope: 'all' | 'claims' | 'assists', filter?: string, value?: string) => void;
  onNewTicket?: () => void;
}

export function SinistrosDashboard({ 
  onNavigateToList,
  onNewTicket 
}: SinistrosDashboardProps) {
  console.log('🚗 SinistrosDashboard renderizando...');
  
  const { toast } = useToast();
  
  // State for data
  const [claims, setClaims] = useState<Claim[]>([]);
  const [assistances, setAssistances] = useState<Assistance[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalFilter, setModalFilter] = useState<'sinistro' | 'assistencia' | 'todos'>('todos');
  const [modalStatusScope, setModalStatusScope] = useState<StatusScope>('todos');
  const [modalSubtipo, setModalSubtipo] = useState<string | null>(null);
  
  // Delete confirmation state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<{ id: string; type: 'claim' | 'assistance' } | null>(null);

  // Calculate KPIs using the custom hook
  const stats = useClaimsStats(claims, assistances);

  console.log('📊 Stats calculados:', stats);

  // Load data
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [claimsData, assistancesData] = await Promise.all([
        ClaimsService.getClaims({}),
        ClaimsService.getAssistances({})
      ]);
      setClaims(claimsData.data);
      setAssistances(assistancesData.data);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast({
        title: "Erro ao carregar dados",
        description: "Não foi possível carregar os dados. Tente novamente.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleTicketCreated = () => {
    loadData();
  };

  const handleDeleteClaim = async (claimId: string) => {
    setItemToDelete({ id: claimId, type: 'claim' });
    setDeleteDialogOpen(true);
  };

  const handleDeleteAssistance = async (assistanceId: string) => {
    setItemToDelete({ id: assistanceId, type: 'assistance' });
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!itemToDelete) return;

    try {
      if (itemToDelete.type === 'claim') {
        await ClaimsService.deleteClaim(itemToDelete.id);
        toast({
          title: "Sucesso",
          description: "Sinistro deletado com sucesso!",
        });
      } else {
        await ClaimsService.deleteAssistance(itemToDelete.id);
        toast({
          title: "Sucesso",
          description: "Assistência deletada com sucesso!",
        });
      }
      
      // Recarregar todos os dados
      await loadData();
    } catch (error) {
      console.error('Erro ao deletar:', error);
      toast({
        title: "Erro",
        description: `Não foi possível deletar o ${itemToDelete.type === 'claim' ? 'sinistro' : 'assistência'}`,
        variant: "destructive"
      });
    } finally {
      setDeleteDialogOpen(false);
      setItemToDelete(null);
    }
  };

  // Open modal with filter
  const openModal = (
    filter: 'sinistro' | 'assistencia' | 'todos',
    scope: StatusScope = 'todos',
    subtipo: string | null = null
  ) => {
    setModalFilter(filter);
    setModalStatusScope(scope);
    setModalSubtipo(subtipo);
    setModalOpen(true);
  };

  const modalAssistances = modalSubtipo
    ? assistances.filter(a => ((a as any).subtipo || '').toLowerCase() === modalSubtipo)
    : assistances;

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto max-w-7xl px-4 md:px-6 py-6 md:py-8 space-y-6 md:space-y-8">
        {/* Header moderno */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-2xl md:text-3xl font-bold text-foreground tracking-tight">
              Dashboard de Sinistros e Assistências
            </h1>
            <p className="text-sm md:text-base text-muted-foreground">
              Gerencie e acompanhe todos os registros em tempo real
            </p>
          </div>
          
          <div className="flex items-center gap-3">
            {/* Botão de novo registro */}
            <NovoTicketModalV4
              trigger={
                <Button 
                  size="default" 
                  className="gap-2 px-5"
                >
                  <Plus className="h-5 w-5" />
                  <span className="hidden sm:inline">Novo Registro</span>
                  <span className="sm:hidden">Novo</span>
                </Button>
              }
              onTicketCreated={handleTicketCreated}
              initialTipo="sinistro"
            />
          </div>
        </div>

        {/* Dashboard Content */}
        {renderDashboardContent()}

        {/* Modal de detalhes */}
        <SinistrosDetailsModal
          open={modalOpen}
          onOpenChange={setModalOpen}
          filter={modalFilter}
          statusScope={modalStatusScope}
          claims={claims}
          assistances={modalAssistances}
          loading={loading}
          onDeleteClaim={handleDeleteClaim}
          onDeleteAssistance={handleDeleteAssistance}
          onRefresh={loadData}
        />

        {/* Diálogo de confirmação de exclusão */}
        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
              <AlertDialogDescription>
                Tem certeza que deseja deletar este {itemToDelete?.type === 'claim' ? 'sinistro' : 'assistência'}? 
                Esta ação não pode ser desfeita e o registro será permanentemente removido do banco de dados.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction 
                onClick={confirmDelete}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Deletar
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );


  // Função para renderizar conteúdo do dashboard (reutilizada)
  function renderDashboardContent() {
    const num = (value: number) => (loading ? '…' : value);
    const cardClass = 'rounded-xl border border-border bg-card p-4 sm:p-5';
    const clickable =
      'text-left transition-colors hover:bg-muted/50 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

    const totalSinistros = stats.sinistros.total;
    const share = (value: number) => (totalSinistros > 0 ? Math.round((value / totalSinistros) * 100) : 0);

    const etapas: Array<{ label: string; value: number; scope: StatusScope; Icon: typeof Clock; tone: string; bar: string }> = [
      { label: 'Pendentes', value: stats.sinistros.abertos, scope: 'pendentes', Icon: Clock, tone: 'text-primary', bar: 'bg-primary/40' },
      { label: 'Indenizados', value: stats.sinistros.indenizados, scope: 'indenizados', Icon: CheckCircle, tone: 'text-primary', bar: 'bg-primary' },
      { label: 'Negados', value: stats.sinistros.negados, scope: 'negados', Icon: XCircle, tone: 'text-destructive', bar: 'bg-destructive' },
    ];

    const valores = [
      { label: 'Valor Avisado', value: stats.financeiro.avisado, note: `${stats.sinistros.total} sinistro(s)`, bar: 'bg-primary/35' },
      { label: 'Valor Indenizado', value: stats.financeiro.pago, note: `${stats.sinistros.indenizados} indenizado(s)`, bar: 'bg-primary' },
      { label: 'A Receber / Pendente', value: stats.financeiro.pendente, note: `${stats.sinistros.abertos} pendente(s)`, bar: 'bg-primary/60' },
    ];
    const maxValor = Math.max(...valores.map((v) => v.value || 0), 1);

    const taxa = Math.min(Math.max(stats.financeiro.taxaPagamento || 0, 0), 100);
    const ARC = Math.PI * 50;

    const grupos = [
      { titulo: 'Assistência Funeral', Icon: HeartHandshake, dados: stats.funeral, subtipo: 'funeral' as string | null, nome: 'assistências funeral' },
      { titulo: 'Outras assistências', Icon: Wrench, dados: stats.assistencias, subtipo: null as string | null, nome: 'assistências' },
    ];

    return (
      <>
        {/* Visão Geral */}
        <section aria-label="Visão Geral" className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Visão Geral</h2>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <button type="button" onClick={() => openModal('todos')} className={`${cardClass} ${clickable} flex flex-col items-start justify-start`} aria-label="Ver todos os tickets">
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                <BarChart3 className="h-4 w-4 text-primary" /> Total de Tickets
              </span>
              <span className="mt-2 block text-3xl font-semibold tabular-nums text-foreground">{num(stats.totais.tickets)}</span>
            </button>
            <div className={cardClass}>
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                <Clock className="h-4 w-4 text-primary" /> Pendentes
              </span>
              <span className="mt-2 block text-3xl font-semibold tabular-nums text-foreground">
                {num(stats.sinistros.abertos + stats.assistencias.abertos)}
              </span>
            </div>
            <div className={cardClass}>
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                <CheckCircle className="h-4 w-4 text-primary" /> Finalizados
              </span>
              <span className="mt-2 block text-3xl font-semibold tabular-nums text-foreground">
                {num(stats.sinistros.finalizados + stats.assistencias.finalizados)}
              </span>
            </div>
            <div className={cardClass}>
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                <FileText className="h-4 w-4 text-primary" /> Últimos 60 dias
              </span>
              <span className="mt-2 block text-3xl font-semibold tabular-nums text-foreground">{num(stats.totais.ultimos60d)}</span>
              <span className="text-[11px] text-muted-foreground">tickets registrados recentemente</span>
            </div>
          </div>
        </section>

        {/* Situação dos sinistros — etapas lado a lado */}
        <section aria-labelledby="sinistros" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="sinistros" className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              <AlertTriangle className="h-4 w-4" />
              Sinistros
            </h2>
            <button
              type="button"
              onClick={() => openModal('sinistro')}
              aria-label="Ver todos os sinistros"
              className="rounded-md px-2 py-1 text-sm text-muted-foreground hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Total de Sinistros: <span className="font-semibold tabular-nums text-foreground">{num(totalSinistros)}</span>
            </button>
          </div>
          <ol className="grid grid-cols-3 gap-2 sm:gap-3">
            {etapas.map(({ label, value, scope, Icon, tone, bar }, index) => (
              <li key={label} className="relative">
                <button
                  type="button"
                  onClick={() => openModal('sinistro', scope)}
                  aria-label={`Ver sinistros ${label.toLowerCase()}`}
                  className={`${cardClass} ${clickable} flex h-full w-full flex-col items-stretch justify-start !p-3 sm:!p-5`}
                >
                  <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground sm:text-xs">
                    <span className="hidden size-5 items-center justify-center rounded-full bg-muted text-[10px] font-semibold text-foreground sm:flex">
                      {index + 1}
                    </span>
                    <Icon className={`hidden h-3.5 w-3.5 shrink-0 sm:block ${tone}`} />
                    <span className="min-w-0 break-words">{label}</span>
                  </span>
                  <span className={`mt-2 block text-2xl font-semibold tabular-nums sm:text-3xl ${label === 'Negados' && value > 0 ? 'text-destructive' : 'text-foreground'}`}>
                    {num(value)}
                  </span>
                  <span className="mt-2 block h-1 w-full overflow-hidden rounded-full bg-muted">
                    <span className={`block h-full rounded-full ${bar}`} style={{ width: `${share(value)}%` }} />
                  </span>
                  <span className="mt-1 block text-[11px] tabular-nums text-muted-foreground">{share(value)}% do total</span>
                </button>
              </li>
            ))}
          </ol>
        </section>

        {/* Financeiro — barras na mesma escala + taxa de pagamento em arco */}
        <section aria-labelledby="financeiro" className="space-y-3">
          <h2 id="financeiro" className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            <DollarSign className="h-4 w-4" />
            Financeiro
          </h2>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
            <div className={`${cardClass} space-y-4 lg:col-span-2`}>
              {valores.map((v) => (
                <div key={v.label}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                    <span className="text-xs font-medium text-muted-foreground">{v.label}</span>
                    <span className="whitespace-nowrap text-base font-semibold tabular-nums text-foreground sm:text-lg">
                      {loading ? '…' : formatCurrency(v.value)}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={`h-full rounded-full transition-all duration-500 motion-reduce:transition-none ${v.bar}`}
                      style={{ width: `${Math.min(((v.value || 0) / maxValor) * 100, 100)}%` }}
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground">{v.note}</p>
                </div>
              ))}
            </div>

            <div className={`${cardClass} flex flex-col items-center justify-center text-center`}>
              <p className="text-xs font-medium text-muted-foreground">Taxa de Pagamento</p>
              <div className="relative mt-2 w-44 max-w-full">
                <svg viewBox="0 0 120 68" className="w-full" role="img" aria-label={`Taxa de pagamento ${taxa.toFixed(1)}%`}>
                  <path d="M 10 60 A 50 50 0 0 1 110 60" fill="none" stroke="hsl(var(--muted))" strokeWidth="9" strokeLinecap="round" />
                  <path
                    d="M 10 60 A 50 50 0 0 1 110 60"
                    fill="none"
                    stroke="hsl(var(--primary))"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={`${(taxa / 100) * ARC} ${ARC}`}
                    className="transition-[stroke-dasharray] duration-500 motion-reduce:transition-none"
                    opacity={taxa > 0 ? 1 : 0}
                  />
                </svg>
                <span className="absolute inset-x-0 bottom-0 text-2xl font-semibold tabular-nums text-foreground">
                  {loading ? '…' : `${stats.financeiro.taxaPagamento.toFixed(1)}%`}
                </span>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                Médio por indenização:{' '}
                <span className="whitespace-nowrap font-medium text-foreground">{formatCurrency(stats.financeiro.ticketMedio)}</span>
              </p>
            </div>
          </div>
        </section>

        {/* Assistências — blocos compactos */}
        <section aria-labelledby="assistencias" className="space-y-3">
          <h2 id="assistencias" className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            <Wrench className="h-4 w-4" />
            Assistências
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {grupos.map(({ titulo, Icon, dados, subtipo, nome }) => (
              <div key={titulo} className={`${cardClass} !p-0`}>
                <button
                  type="button"
                  onClick={() => openModal('assistencia', 'todos', subtipo)}
                  aria-label={`Ver todas as ${nome}`}
                  className={`${clickable} flex w-full items-center justify-between gap-3 rounded-t-xl p-4`}
                >
                  <span className="flex min-w-0 items-center gap-2 text-sm font-medium text-foreground">
                    <Icon className="h-4 w-4 shrink-0 text-primary" />
                    <span className="min-w-0 break-words">{titulo}</span>
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    Total <span className="ml-1 text-xl font-semibold tabular-nums text-foreground">{num(dados.total)}</span>
                  </span>
                </button>
                <div className="grid grid-cols-2 divide-x divide-border border-t border-border">
                  <button
                    type="button"
                    onClick={() => openModal('assistencia', 'pendentes', subtipo)}
                    aria-label={`Ver ${nome} pendentes`}
                    className={`${clickable} rounded-bl-xl p-3 sm:p-4`}
                  >
                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Clock className="h-3.5 w-3.5" /> Pendentes
                    </span>
                    <span className="mt-1 block text-xl font-semibold tabular-nums text-foreground">{num(dados.abertos)}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openModal('assistencia', 'finalizados', subtipo)}
                    aria-label={`Ver ${nome} finalizadas`}
                    className={`${clickable} rounded-br-xl p-3 sm:p-4`}
                  >
                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <CheckCircle className="h-3.5 w-3.5" /> Finalizadas
                    </span>
                    <span className="mt-1 block text-xl font-semibold tabular-nums text-foreground">{num(dados.finalizados)}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </>
    );
  }

}
