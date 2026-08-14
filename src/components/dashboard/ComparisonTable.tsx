import { ArrowDownRight, ArrowUpRight, Minus, TableProperties } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { useDashboardKpiHistory } from '@/hooks/useDashboardKpiHistory';
import { formatCurrency } from '@/utils/currencyFormatter';

function monthLabel(iso?: string) {
  if (!iso) return '—';
  const [y, m] = iso.slice(0, 10).split('-').map(Number);
  return new Date(y, (m || 1) - 1, 1)
    .toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' })
    .replace('.', '');
}

function Variation({ current, previous }: { current?: number; previous?: number }) {
  if (previous === undefined || current === undefined || previous === 0) {
    return <span className="text-muted-foreground">—</span>;
  }
  const pct = ((current - previous) / previous) * 100;
  const rounded = Math.round(pct * 10) / 10;
  const Icon = rounded > 0 ? ArrowUpRight : rounded < 0 ? ArrowDownRight : Minus;
  const cls =
    rounded === 0
      ? 'text-muted-foreground'
      : rounded > 0
        ? 'text-emerald-600 dark:text-emerald-400'
        : 'text-rose-600 dark:text-rose-400';
  return (
    <span className={`inline-flex items-center gap-0.5 font-medium ${cls}`}>
      <Icon className="size-3.5" />
      {rounded > 0 ? '+' : ''}
      {rounded.toFixed(rounded % 1 === 0 ? 0 : 1)}%
    </span>
  );
}

/**
 * Tabela comparativa: mês atual x mês anterior x variação x YoY.
 * Alimentada pela RPC `get_dashboard_kpi_history` (dados reais).
 */
export function ComparisonTable() {
  const { data } = useDashboardKpiHistory(13);
  const rows = data?.rows ?? [];

  if (rows.length < 2) return null;

  const last = rows[rows.length - 1];
  const prev = rows[rows.length - 2];
  const yoy = rows.length >= 13 ? rows[rows.length - 13] : undefined;

  const annual = (idx: number) =>
    rows.slice(Math.max(0, idx - 11), idx + 1).reduce((acc, r) => acc + (Number(r.monthly_premium) || 0), 0);

  const lines = [
    {
      label: 'Prêmio mensal',
      current: Number(last.monthly_premium) || 0,
      previous: Number(prev.monthly_premium) || 0,
      yoy: yoy ? Number(yoy.monthly_premium) || 0 : undefined,
      format: (v?: number) => (v === undefined ? '—' : formatCurrency(v)),
    },
    {
      label: 'Apólices ativas',
      current: Number(last.total_policies) || 0,
      previous: Number(prev.total_policies) || 0,
      yoy: yoy ? Number(yoy.total_policies) || 0 : undefined,
      format: (v?: number) => (v === undefined ? '—' : String(v)),
    },
    {
      label: 'Custo acumulado (12m)',
      current: annual(rows.length - 1),
      previous: annual(rows.length - 2),
      yoy: yoy ? annual(rows.length - 13) : undefined,
      format: (v?: number) => (v === undefined ? '—' : formatCurrency(v)),
    },
  ];

  return (
    <Card className="rounded-2xl p-4">
      <div className="mb-3 flex items-center gap-2">
        <TableProperties className="size-4 text-muted-foreground" />
        <h2 className="text-sm font-semibold text-foreground">Comparativo de períodos</h2>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="py-2 pr-4 font-medium">Métrica</th>
              <th className="py-2 pr-4 font-medium capitalize">{monthLabel(last.month_start)}</th>
              <th className="py-2 pr-4 font-medium capitalize">{monthLabel(prev.month_start)}</th>
              <th className="py-2 pr-4 font-medium">Variação</th>
              <th className="py-2 font-medium">YoY</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l) => (
              <tr key={l.label} className="border-b border-border/60 last:border-0">
                <td className="py-2.5 pr-4 text-muted-foreground">{l.label}</td>
                <td className="py-2.5 pr-4 font-semibold text-foreground">{l.format(l.current)}</td>
                <td className="py-2.5 pr-4 text-foreground/80">{l.format(l.previous)}</td>
                <td className="py-2.5 pr-4">
                  <Variation current={l.current} previous={l.previous} />
                </td>
                <td className="py-2.5">
                  <Variation current={l.current} previous={l.yoy} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
