import React, { useState } from 'react';
import { FileText, Users, Building2 } from 'lucide-react';
import { IconAction } from '@/components/ui/icon-action';
import { cn } from '@/lib/utils';
import { VinculoModal } from './VinculoModal';
import type { ParsedPolicyData } from '@/utils/policyDataParser';

interface VinculoSegmentProps {
  count: number;
  onClick?: () => void;
}

export interface VinculoProps {
  pessoaFisica: VinculoSegmentProps;
  pessoaJuridica: VinculoSegmentProps;
  /** Opcional: quando fornecido, clicar em "Ver" abre um modal com a lista filtrada. */
  policies?: ParsedPolicyData[];
  className?: string;
}

interface SegmentRowProps {
  variant: 'pf' | 'pj';
  label: string;
  sublabel: string;
  Icon: React.ElementType;
  count: number;
  percent: number;
  onClick?: () => void;
}

function SegmentRow({ variant, label, sublabel, Icon, count, percent, onClick }: SegmentRowProps) {
  const pluralized = count === 1 ? 'apólice' : 'apólices';

  return (
    <li className={cn('flex items-center gap-3 py-2.5', count === 0 && 'opacity-60')}>
      <span
        aria-hidden="true"
        className={cn('h-8 w-1 shrink-0 rounded-full', variant === 'pf' ? 'bg-primary' : 'bg-primary/35')}
      />
      <span className="w-10 shrink-0 text-right text-xl font-semibold leading-none tabular-nums text-foreground">{count}</span>
      <span className="flex min-w-0 flex-1 items-center gap-2">
        <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
        <span className="min-w-0">
          <span className="block truncate text-[13px] font-medium leading-tight text-foreground">{label}</span>
          <span className="block text-[11px] leading-tight text-muted-foreground">
            {sublabel} · {pluralized}
          </span>
        </span>
      </span>
      <span className="shrink-0 text-sm font-medium tabular-nums text-muted-foreground">{Math.round(percent)}%</span>
      <IconAction icon="show" label={`Ver apólices de ${label}`} onClick={onClick} />
    </li>
  );
}

export function Vinculo({ pessoaFisica, pessoaJuridica, policies, className }: VinculoProps) {
  const [modalTipo, setModalTipo] = useState<'pf' | 'pj' | null>(null);

  const handlePf = () => {
    if (policies) setModalTipo('pf');
    else pessoaFisica.onClick?.();
  };
  const handlePj = () => {
    if (policies) setModalTipo('pj');
    else pessoaJuridica.onClick?.();
  };

  const total = pessoaFisica.count + pessoaJuridica.count;
  const pfPercent = total > 0 ? (pessoaFisica.count / total) * 100 : 0;
  const pjPercent = total > 0 ? (pessoaJuridica.count / total) * 100 : 0;

  return (
    <div
      className={cn(
        'bg-card border border-border rounded-xl p-5 sm:p-6 w-full',
        className
      )}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-7 w-7 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
            <FileText className="h-3.5 w-3.5 text-primary" />
          </div>
          <div className="min-w-0">
            <div className="text-[15px] font-medium text-foreground leading-tight">Vínculo</div>
            <div className="text-[12px] text-muted-foreground leading-tight">Distribuição por tipo de cliente</div>
          </div>
        </div>
        <div className="flex items-baseline gap-1 shrink-0">
          <span className="text-[20px] font-medium text-foreground leading-none">{total}</span>
          <span className="text-[12px] text-muted-foreground">total</span>
        </div>
      </div>

      {/* Barra de proporção */}
      <div
        className="mt-4 mb-2 flex h-2.5 w-full gap-0.5 overflow-hidden rounded-full bg-muted"
        role="img"
        aria-label={`Pessoa Física ${Math.round(pfPercent)}%, Pessoa Jurídica ${Math.round(pjPercent)}%`}
      >
        <div className="bg-primary transition-all duration-300 motion-reduce:transition-none" style={{ width: `${pfPercent}%` }} />
        <div className="bg-primary/35 transition-all duration-300 motion-reduce:transition-none" style={{ width: `${pjPercent}%` }} />
      </div>

      <ul className="divide-y divide-border">
        <SegmentRow
          variant="pf"
          label="Pessoa Física"
          sublabel="CPF"
          Icon={Users}
          count={pessoaFisica.count}
          percent={pfPercent}
          onClick={handlePf}
        />
        <SegmentRow
          variant="pj"
          label="Pessoa Jurídica"
          sublabel="CNPJ"
          Icon={Building2}
          count={pessoaJuridica.count}
          percent={pjPercent}
          onClick={handlePj}
        />
      </ul>

      {policies && (
        <VinculoModal
          open={modalTipo !== null}
          onOpenChange={(o) => !o && setModalTipo(null)}
          tipo={modalTipo ?? 'pf'}
          policies={policies}
        />
      )}
    </div>
  );
}

export default Vinculo;
