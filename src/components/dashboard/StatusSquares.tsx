import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { pct } from '@/components/charts/tones';

interface StatusSquaresProps {
  data: Array<{ name: string; value: number }>;
}

const MAX_SQUARES = 60;

// Tons de azul para situações normais; vermelho apenas para o que pede atenção.
function statusTone(name: string) {
  const key = name.toUpperCase();
  if (['VENCIDA', 'NÃO RENOVADA', 'NAO RENOVADA', 'CANCELADO', 'CANCELADA'].includes(key)) return 'hsl(var(--destructive))';
  if (['ATIVA', 'VIGENTE'].includes(key)) return 'hsl(var(--primary))';
  if (['VENCENDO', 'A VENCER'].includes(key)) return 'hsl(var(--primary) / 0.5)';
  if (['AGUARDANDO EMISSÃO', 'RENOVADO', 'RENOVADA'].includes(key)) return 'hsl(var(--primary) / 0.28)';
  return 'hsl(var(--muted-foreground) / 0.4)';
}

export function StatusSquares({ data }: StatusSquaresProps) {
  const [hovered, setHovered] = useState<string | null>(null);
  const total = data.reduce((sum, item) => sum + item.value, 0);

  if (total === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">Nenhum dado disponível</p>;
  }

  const dim = (name: string) => hovered !== null && hovered !== name && 'opacity-30';

  return (
    <div className="space-y-4" onMouseLeave={() => setHovered(null)}>
      {total <= MAX_SQUARES ? (
        <div className="flex flex-wrap gap-1.5" role="img" aria-label={`${total} apólices, um quadrado por apólice`}>
          {data.flatMap((item) =>
            Array.from({ length: item.value }, (_, i) => (
              <span
                key={`${item.name}-${i}`}
                title={item.name}
                onMouseEnter={() => setHovered(item.name)}
                className={cn('size-4 rounded-[3px] transition-opacity motion-reduce:transition-none sm:size-5', dim(item.name))}
                style={{ backgroundColor: statusTone(item.name) }}
              />
            )),
          )}
        </div>
      ) : (
        <div className="flex h-5 w-full gap-0.5 overflow-hidden rounded-md" role="img" aria-label={`${total} apólices por status`}>
          {data
            .filter((item) => item.value > 0)
            .map((item) => (
              <span
                key={item.name}
                title={`${item.name}: ${item.value}`}
                onMouseEnter={() => setHovered(item.name)}
                className={cn('h-full min-w-[3px] transition-opacity motion-reduce:transition-none', dim(item.name))}
                style={{ flexGrow: item.value, flexBasis: 0, backgroundColor: statusTone(item.name) }}
              />
            ))}
        </div>
      )}

      <ul className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">
        {data.map((item) => (
          <li
            key={item.name}
            onMouseEnter={() => setHovered(item.name)}
            className={cn(
              'flex items-center justify-between gap-3 rounded-md px-2 py-1.5 text-sm transition-colors motion-reduce:transition-none',
              hovered === item.name && 'bg-muted/60',
            )}
          >
            <span className="flex min-w-0 items-center gap-2">
              <span className="size-3 shrink-0 rounded-[3px]" style={{ backgroundColor: statusTone(item.name) }} />
              <span className="truncate text-foreground">{item.name}</span>
            </span>
            <span className="shrink-0 whitespace-nowrap tabular-nums text-muted-foreground">
              <span className="font-semibold text-foreground">{item.value}</span> · {pct(item.value, total)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
