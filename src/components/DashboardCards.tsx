import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { CheckCircle, Archive, HelpCircle } from 'lucide-react';
import { BrandIcon } from '@/components/ui/brand-icon';
import { useCurrentMonthInstallments } from '@/hooks/useCurrentMonthInstallments';
import { useDashboardKpiHistory } from '@/hooks/useDashboardKpiHistory';
import { Sparkline } from '@/components/dashboard/Sparkline';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { formatCurrency } from '@/utils/currencyFormatter';

interface DashboardCardsProps {
  dashboardStats: {
    totalPolicies: number;
    expiringPolicies: number;
    duingNext30Days: number;
    duingNext60Days: number;
    totalMonthlyCost: number;
    totalInsuredValue: number;
    renovadas?: number;
    naoRenovadas?: number;
    /** Data ISO (YYYY-MM-DD) da próxima apólice a vencer — usada como fallback informativo no card "Vencendo Xd" quando o valor é 0 */
    nextExpirationDate?: string;
  };
  isLoading?: boolean;
  onSectionChange?: (section: string) => void;
}

/**
 * Pequeno ícone (?) com tooltip explicativo, usado nos KPIs do dashboard.
 * Mantém o layout enxuto e atende a11y (focus-visible + aria-label).
 */
function InfoTip({ text }: { text: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label="Mais informações"
          className="ml-auto inline-flex items-center justify-center rounded-full p-0.5 text-muted-foreground hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          onClick={(e) => e.stopPropagation()}
        >
          <HelpCircle className="size-3.5" />
        </button>
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-xs text-xs leading-relaxed">
        {text}
      </TooltipContent>
    </Tooltip>
  );
}

export function DashboardCards({ dashboardStats, isLoading = false, onSectionChange }: DashboardCardsProps) {
  const [expiringPeriod, setExpiringPeriod] = useState<30 | 60>(30);
  
  // Hook para buscar parcelas do mês atual
  const { data: currentMonthData, isLoading: isLoadingInstallments } = useCurrentMonthInstallments();
  
  // Histórico mensal (6m) para sparklines + variação % nos KPIs principais
  const { data: kpiHistory } = useDashboardKpiHistory(6);

  // Sempre usar valores calculados a partir das parcelas (evita "média")
  const valorMensalReal = currentMonthData.totalMesAtual;
  const valorAnualReal = currentMonthData.totalAnualReal;

  const formatDatePtBrSafe = (isoDate?: string) => {
    if (!isoDate) return '';
    const d = String(isoDate).slice(0, 10);
    const [y, m, day] = d.split('-');
    if (!y || !m || !day) return d;
    return `${day}/${m}/${y}`;
  };
  
  // Formatar mês vigente para exibição
  const mesAtual = new Date().toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '');
  
  // Loading skeleton component
  const CardSkeleton = () => (
    <Card className="p-5">
      <div className="animate-pulse motion-reduce:animate-none">
        <div className="mb-3 h-3 w-28 rounded bg-track" />
        <div className="mb-2 h-8 w-24 rounded bg-track" />
        <div className="h-3 w-32 rounded bg-track" />
      </div>
    </Card>
  );

  // Insights executivos (derivados, apenas apresentação)
  const vigentes = dashboardStats.renovadas ?? 0;
  const antigas = dashboardStats.naoRenovadas ?? 0;
  const pctVigentes = dashboardStats.totalPolicies > 0
    ? Math.round((vigentes / dashboardStats.totalPolicies) * 100)
    : 0;
  const premioMedioPorApolice = vigentes > 0 ? (valorMensalReal || 0) / vigentes : 0;
  const mediaMensalAnual = (valorAnualReal || 0) / 12;

  // First row cards - white background
  const firstRowCards = [
    {
      id: 'total',
      title: 'Total de Apólices',
      value: dashboardStats.totalPolicies.toString(),
      subtitle: 'Apólices gerenciadas',
      insight: `${vigentes} vigentes (${pctVigentes}%) · ${antigas} antigas`,
      brandIcon: 'document' as const,
      clickable: true,
      infoTooltip: 'Total de apólices cadastradas no sistema, considerando todos os status (vigentes, vencidas, etc.). Clique para ver a listagem completa.',
      sparkline: kpiHistory?.totalPolicies,
      // Para "total de apólices" subir é bom (não inverter cor)
      sparklineInvertColor: false,
    },
    {
      id: 'premium',
      title: `Prêmio ${mesAtual.charAt(0).toUpperCase() + mesAtual.slice(1)}`,
      value: formatCurrency(valorMensalReal || 0),
      subtitle: isLoadingInstallments ? 'Calculando…' : 'Prêmio do mês corrente',
      insight: `Média por apólice vigente: ${formatCurrency(premioMedioPorApolice)}`,
      brandIcon: 'chart' as const,
      infoTooltip: 'Prêmio total com vencimento no mês corrente.',
      sparkline: kpiHistory?.monthlyPremium,
      // Prêmio subindo = mais custo para o cliente; conservadoramente neutro (não inverter)
      sparklineInvertColor: false,
    },
    {
      id: 'coverage',
      title: 'Custo anual',
      value: formatCurrency(valorAnualReal || 0),
      subtitle: 'Projeção 12 meses',
      insight: `Equivale a ${formatCurrency(mediaMensalAnual)} por mês`,
      brandIcon: 'protection' as const,
      infoTooltip: 'Custo total das apólices ativas projetado para os próximos 12 meses.',
      sparkline: kpiHistory?.annualCost,
      sparklineInvertColor: false,
    }
  ];


  // Second row cards - gradient background
  const secondRowCards = [
    {
      id: 'renovadas',
      title: 'Vigente',
      value: (dashboardStats.renovadas ?? 0).toString(),
      subtitle: 'Apólices ativas',
      icon: CheckCircle,
      tone: 'bg-ok-bg text-ok'
    },
    {
      id: 'nao_renovadas',
      title: 'Antigas',
      value: (dashboardStats.naoRenovadas ?? 0).toString(),
      subtitle: 'Apólices antigas',
      icon: Archive,
      tone: 'bg-bad-bg text-bad'
    }
  ];

  if (isLoading) {
    return (
      <div className="space-y-3.5">
        {/* First row skeletons */}
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
        {/* Second row skeletons */}
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  const kpiCardClass =
    'p-5 transition-[transform,box-shadow] duration-300 hover:-translate-y-[3px] hover:shadow-[0_12px_28px_rgba(20,40,100,.09)] motion-reduce:transition-none motion-reduce:hover:translate-y-0';
  const expiringCount = expiringPeriod === 30 ? dashboardStats.duingNext30Days : dashboardStats.duingNext60Days;

  return (
    <div>
      {/* Dashboard Title */}
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.025em] text-foreground">Dashboard de Apólices</h1>
          <p className="mt-1 text-sm text-muted-foreground">Visão executiva das apólices e métricas da empresa</p>
        </div>
      </div>

      {/* First Row: Total, Premium, Coverage */}
      <div className="mb-3.5 grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3 [&>*:last-child]:md:col-span-2 [&>*:last-child]:xl:col-span-1">
        <TooltipProvider>
          {firstRowCards.map((card: any) => {
            const hasInstallmentsTip = card.id === 'premium' && card.tooltipData && card.tooltipData.length > 0;
            const body = (
              <Card
                key={card.id}
                className={`${kpiCardClass} ${card.clickable ? 'cursor-pointer' : hasInstallmentsTip ? 'cursor-help' : ''}`}
                onClick={() => card.clickable && onSectionChange?.('policies')}
              >
                <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <BrandIcon name={card.brandIcon} className="size-[19px]" />
                  {card.title}
                  {card.infoTooltip && <InfoTip text={card.infoTooltip} />}
                </p>
                <p className="mt-2.5 whitespace-nowrap text-[28px] font-semibold leading-tight tracking-[-0.03em] text-foreground sm:text-[32px]">
                  {card.value}
                </p>
                <div className="mt-1 flex items-center justify-between gap-2">
                  <p className="truncate text-sm text-muted-foreground">{card.subtitle}</p>
                  {card.sparkline && (
                    <Sparkline
                      data={card.sparkline.points}
                      deltaPct={card.sparkline.deltaPct}
                      deltaStatus={card.sparkline.deltaStatus}
                      invertColor={card.sparklineInvertColor}
                    />
                  )}
                </div>
                {card.insight && (
                  <p className="mt-3.5 border-t border-border pt-2.5 text-xs text-muted-foreground">{card.insight}</p>
                )}
              </Card>
            );

            if (!hasInstallmentsTip) return body;

            // Card de prêmio: tooltip com as parcelas do mês
            return (
              <Tooltip key={card.id}>
                <TooltipTrigger asChild>{body}</TooltipTrigger>
                <TooltipContent className="max-w-xs p-3 bg-popover text-popover-foreground border shadow-lg">
                  <div className="space-y-2">
                    <p className="font-semibold text-sm">Parcelas do mês:</p>
                    {card.tooltipData.slice(0, 5).map((parcela: any, idx: number) => (
                      <div key={idx} className="flex items-center justify-between text-xs gap-4">
                        <div className="min-w-0">
                          <div className="truncate max-w-[160px]">{parcela.numero_apolice || 'Apólice'}</div>
                          {parcela.data_vencimento && (
                            <div className="text-[11px] text-muted-foreground">{formatDatePtBrSafe(parcela.data_vencimento)}</div>
                          )}
                        </div>
                        <span className="font-medium whitespace-nowrap">{formatCurrency(parcela.valor)}</span>
                      </div>
                    ))}
                    {card.tooltipData.length > 5 && (
                      <p className="text-xs text-muted-foreground">+{card.tooltipData.length - 5} parcela(s)</p>
                    )}
                  </div>
                </TooltipContent>
              </Tooltip>
            );
          })}
        </TooltipProvider>
      </div>

      {/* Second Row: situação das apólices */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3 [&>*:last-child]:md:col-span-2 [&>*:last-child]:xl:col-span-1">
        {secondRowCards.map((card) => (
          <Card key={card.id} className={`${kpiCardClass} flex items-center gap-3.5`}>
            <span className={`grid size-11 flex-none place-items-center rounded-xl ${card.tone}`}>
              <card.icon className="size-[19px]" strokeWidth={1.5} />
            </span>
            <div className="min-w-0">
              <small className="block text-xs text-muted-foreground">{card.title}</small>
              <p className="text-[28px] font-semibold leading-[1.1] tracking-[-0.03em] text-foreground">{card.value}</p>
              <small className="block text-xs text-muted-foreground">{card.subtitle}</small>
            </div>
          </Card>
        ))}

        {/* Card Vencendo com seletor 30/60 dias */}
        <Card className={`${kpiCardClass} flex items-center gap-3.5`}>
          <span className="grid size-11 flex-none place-items-center rounded-xl bg-warn-bg text-warn">
            <BrandIcon name="time" className="size-[19px]" />
          </span>
          <div className="min-w-0 flex-1">
            <small className="block text-xs text-muted-foreground">Vencendo {expiringPeriod}d</small>
            <p className="text-[28px] font-semibold leading-[1.1] tracking-[-0.03em] text-foreground">{expiringCount}</p>
            {expiringCount === 0 && dashboardStats.nextExpirationDate ? (
              // Fallback útil: se não há nada vencendo no período, mostra a próxima apólice a vencer
              <small className="block text-xs text-muted-foreground">
                Próximo vencimento: <span className="font-semibold text-foreground">{formatDatePtBrSafe(dashboardStats.nextExpirationDate)}</span>
              </small>
            ) : (
              <small className="block text-xs text-muted-foreground">Próximos {expiringPeriod} dias</small>
            )}
          </div>
          <span className="inline-flex self-start rounded-full bg-track p-[3px]" role="group" aria-label="Período de vencimento">
            {([30, 60] as const).map((days) => (
              <button
                key={days}
                type="button"
                aria-pressed={expiringPeriod === days}
                onClick={() => setExpiringPeriod(days)}
                className={`rounded-full px-[9px] py-[3px] text-[11px] font-semibold transition-colors motion-reduce:transition-none ${
                  expiringPeriod === days ? 'bg-card text-foreground' : 'text-muted-foreground'
                }`}
              >
                {days}d
              </button>
            ))}
          </span>
        </Card>
      </div>
    </div>
  );
}
