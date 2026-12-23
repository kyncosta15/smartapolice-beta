import { AlertTriangle, CalendarClock, Archive } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/utils/currencyFormatter';
import {
  getPolicyExpirationDate,
  getTodayISODate,
  isPolicyCurrentlyVigente,
} from '@/utils/policyStatusHelpers';

interface CriticalAlertsProps {
  policies: any[];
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
export function CriticalAlerts({ policies, antigas, onSectionChange }: CriticalAlertsProps) {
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
    <section aria-label="Alertas críticos" className="space-y-2">
      {alerts.slice(0, 4).map((a, index) => {
        const Icon = a.icon;
        const critical = a.severity === 'critical';
        return (
          <div
            key={a.id}
            className={`flex flex-wrap items-center gap-3.5 rounded-[14px] px-3.5 py-3 ${critical ? 'bg-bad-bg' : 'bg-warn-bg'}`}
          >
            <Icon className={`size-[19px] shrink-0 ${critical ? 'text-bad' : 'text-warn'}`} strokeWidth={1.5} />
            <p className="min-w-[180px] flex-1 text-sm text-foreground">
              <b className="block font-semibold">
                {index === 0 ? `Alertas críticos (${alerts.length}) · ` : ''}
                {a.title}
              </b>
              <small className="text-xs text-muted-foreground">{a.cta}</small>
            </p>
            {a.action && (
              <Button size="sm" className="h-9 shrink-0 px-4" onClick={a.action}>
                Ver apólices
              </Button>
            )}
          </div>
        );
      })}
    </section>
  );
}
