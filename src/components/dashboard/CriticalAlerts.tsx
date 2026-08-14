import { AlertTriangle, CalendarClock, Receipt, Archive, ArrowRight } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/utils/currencyFormatter';
import {
  getPolicyExpirationDate,
  getTodayISODate,
  isPolicyCurrentlyVigente,
} from '@/utils/policyStatusHelpers';

interface CriticalAlertsProps {
  policies: any[];
  overdueInstallments: number;
  antigas: number;
  onSectionChange?: (section: string) => void;
}

type Severity = 'critical' | 'warning';

interface AlertItem {
  id: string;
  severity: Severity;
  icon: typeof AlertTriangle;
  title: string;
  cta: string;
  action?: () => void;
}

function daysBetweenISO(fromISO: string, toISO: string) {
  const [fy, fm, fd] = fromISO.split('-').map(Number);
  const [ty, tm, td] = toISO.split('-').map(Number);
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86400000);
}

/**
 * Seção de alertas críticos — no máximo 4 itens, ordenados por urgência.
 * Só aparece quando existe algo que exige ação.
 */
export function CriticalAlerts({ policies, overdueInstallments, antigas, onSectionChange }: CriticalAlertsProps) {
  const today = getTodayISODate();

  const expiring = policies
    .map((p) => ({ p, exp: getPolicyExpirationDate(p) }))
    .filter(({ p, exp }) => !!exp && isPolicyCurrentlyVigente(p, today) && daysBetweenISO(today, exp!) <= 30)
    .sort((a, b) => (a.exp! < b.exp! ? -1 : 1));

  const alerts: AlertItem[] = [];

  expiring.slice(0, 2).forEach(({ p, exp }) => {
    const days = daysBetweenISO(today, exp!);
    alerts.push({
      id: `exp-${p.id ?? p.name}-${exp}`,
      severity: days <= 15 ? 'critical' : 'warning',
      icon: CalendarClock,
      title: `${p.name || 'Apólice'} vence em ${days} dia${days === 1 ? '' : 's'}${
        p.monthlyAmount ? ` (${formatCurrency(p.monthlyAmount)}/mês)` : ''
      }`,
      cta: 'Contatar o segurado e iniciar a renovação',
      action: () => onSectionChange?.('policies'),
    });
  });

  if (expiring.length > 2) {
    alerts.push({
      id: 'exp-more',
      severity: 'warning',
      icon: CalendarClock,
      title: `Mais ${expiring.length - 2} apólice(s) vencendo em até 30 dias`,
      cta: 'Ver lista completa de apólices',
      action: () => onSectionChange?.('policies'),
    });
  }

  if (overdueInstallments > 0) {
    alerts.push({
      id: 'overdue',
      severity: 'critical',
      icon: Receipt,
      title: `${overdueInstallments} parcela(s) em atraso`,
      cta: 'Regularizar pagamentos para evitar suspensão',
      action: () => onSectionChange?.('policies'),
    });
  }

  if (antigas > 0) {
    alerts.push({
      id: 'antigas',
      severity: 'warning',
      icon: Archive,
      title: `${antigas} apólice(s) antigas / não renovadas`,
      cta: 'Revisar e decidir entre renovar ou arquivar',
      action: () => onSectionChange?.('policies'),
    });
  }

  if (alerts.length === 0) return null;

  return (
    <Card className="rounded-2xl border-amber-300/50 bg-amber-50/70 p-4 dark:border-amber-500/25 dark:bg-amber-500/10">
      <div className="mb-3 flex items-center gap-2">
        <AlertTriangle className="size-4 text-amber-600 dark:text-amber-400" />
        <h2 className="text-sm font-semibold text-foreground">Alertas críticos</h2>
        <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
          {alerts.length}
        </span>
      </div>

      <ul className="space-y-2">
        {alerts.slice(0, 4).map((a) => {
          const Icon = a.icon;
          const critical = a.severity === 'critical';
          return (
            <li
              key={a.id}
              className={`flex flex-col gap-2 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between ${
                critical
                  ? 'border-rose-300/60 bg-rose-50/80 dark:border-rose-500/25 dark:bg-rose-500/10'
                  : 'border-border bg-background/60'
              }`}
            >
              <div className="flex min-w-0 items-start gap-2">
                <Icon
                  className={`mt-0.5 size-4 shrink-0 ${
                    critical ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'
                  }`}
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">{a.title}</p>
                  <p className="text-xs text-muted-foreground">→ {a.cta}</p>
                </div>
              </div>
              {a.action && (
                <Button size="sm" variant="outline" className="shrink-0 self-start sm:self-auto" onClick={a.action}>
                  Ver apólices
                  <ArrowRight className="ml-1 size-3.5" />
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
