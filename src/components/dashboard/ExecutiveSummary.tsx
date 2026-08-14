import { Sparkles, TrendingUp, TrendingDown, AlertTriangle, Lightbulb } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { formatCurrency } from '@/utils/currencyFormatter';

interface ExecutiveSummaryProps {
  totalPolicies: number;
  vigentes: number;
  antigas: number;
  expiring30: number;
  monthlyPremium: number;
  premiumDeltaPct: number | null;
  nextExpirationDate?: string;
  overdueInstallments: number;
}

function formatDatePtBrSafe(isoDate?: string) {
  if (!isoDate) return '';
  const [y, m, d] = String(isoDate).slice(0, 10).split('-');
  return y && m && d ? `${d}/${m}/${y}` : String(isoDate);
}

/**
 * Banner de resumo executivo — 3 linhas: performance, atenção e recomendação.
 * Todos os números vêm de dados reais do portfólio (sem mock).
 */
export function ExecutiveSummary({
  totalPolicies,
  vigentes,
  antigas,
  expiring30,
  monthlyPremium,
  premiumDeltaPct,
  nextExpirationDate,
  overdueInstallments,
}: ExecutiveSummaryProps) {
  const hasDelta = premiumDeltaPct !== null && Number.isFinite(premiumDeltaPct);
  const deltaUp = hasDelta && (premiumDeltaPct as number) >= 0;
  const deltaLabel = hasDelta
    ? `${deltaUp ? '+' : ''}${(premiumDeltaPct as number).toFixed(1)}%`
    : null;

  const currentMonth = new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  const attention: string[] = [];
  if (expiring30 > 0) {
    attention.push(`${expiring30} apólice${expiring30 > 1 ? 's vencem' : ' vence'} nos próximos 30 dias`);
  } else if (nextExpirationDate) {
    attention.push(`próximo vencimento em ${formatDatePtBrSafe(nextExpirationDate)}`);
  }
  if (overdueInstallments > 0) attention.push(`${overdueInstallments} parcela(s) em atraso`);
  if (antigas > 0) attention.push(`${antigas} apólice(s) antigas sem renovação`);

  const recommendation =
    expiring30 > 0
      ? 'Priorize o contato de renovação com os segurados que vencem no mês.'
      : overdueInstallments > 0
        ? 'Regularize as parcelas em atraso para evitar suspensão de cobertura.'
        : antigas > 0
          ? 'Revise as apólices antigas e decida entre renovar ou arquivar.'
          : 'Portfólio saudável — mantenha o acompanhamento mensal das renovações.';

  return (
    <Card className="border-primary/20 bg-primary/5 dark:bg-primary/10 rounded-2xl p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
          <Sparkles className="size-4" />
        </span>
        <div className="min-w-0 space-y-1.5 text-sm">
          <p className="font-semibold text-foreground">
            Resumo executivo · <span className="capitalize">{currentMonth}</span>
          </p>

          <p className="flex flex-wrap items-center gap-x-1.5 text-muted-foreground">
            {hasDelta ? (
              deltaUp ? (
                <TrendingUp className="size-4 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <TrendingDown className="size-4 text-rose-600 dark:text-rose-400" />
              )
            ) : null}
            <span>
              Prêmio do mês <strong className="text-foreground">{formatCurrency(monthlyPremium || 0)}</strong>
              {deltaLabel && (
                <>
                  {' '}
                  <span className={deltaUp ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
                    ({deltaLabel} vs. mês anterior)
                  </span>
                </>
              )}
              . {vigentes} de {totalPolicies} apólices vigentes.
            </span>
          </p>

          <p className="flex flex-wrap items-center gap-x-1.5 text-muted-foreground">
            <AlertTriangle className="size-4 text-amber-500" />
            <span>
              <strong className="text-foreground">Atenção:</strong>{' '}
              {attention.length > 0 ? attention.join(' · ') : 'nenhum ponto crítico no momento.'}
            </span>
          </p>

          <p className="flex flex-wrap items-center gap-x-1.5 text-muted-foreground">
            <Lightbulb className="size-4 text-primary" />
            <span>
              <strong className="text-foreground">Recomendação:</strong> {recommendation}
            </span>
          </p>
        </div>
      </div>
    </Card>
  );
}
