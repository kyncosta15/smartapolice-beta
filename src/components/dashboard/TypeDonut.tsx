import React, { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { primaryTone, pct } from '@/components/charts/tones';

interface TypeDonutProps {
  data: Array<{ name: string; value: number }>;
  formatValue: (value: number) => string;
}

const R = 50;
const C = 2 * Math.PI * R;

export function TypeDonut({ data, formatValue }: TypeDonutProps) {
  const sorted = useMemo(() => [...data].sort((a, b) => b.value - a.value), [data]);
  const total = useMemo(() => sorted.reduce((acc, i) => acc + (i.value || 0), 0), [sorted]);
  const [hovered, setHovered] = useState<number | null>(null);
  const current = sorted[hovered ?? 0];

  const gap = sorted.filter((i) => i.value > 0).length > 1 ? 1.5 : 0;
  let offset = 0;
  const segments = sorted.map((item, index) => {
    const length = total > 0 ? (item.value / total) * C : 0;
    const seg = { index, length, offset };
    offset += length;
    return seg;
  });

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center" onMouseLeave={() => setHovered(null)}>
      <div className="relative size-44 shrink-0">
        <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden="true">
          <circle cx="60" cy="60" r={R} fill="none" stroke="hsl(var(--muted))" strokeWidth="8" />
          {segments.map(({ index, length, offset: start }) =>
            length <= 0 ? null : (
              <circle
                key={sorted[index].name}
                cx="60"
                cy="60"
                r={R}
                fill="none"
                stroke={primaryTone(index)}
                strokeWidth={hovered === index ? 13 : 8}
                strokeDasharray={`${Math.max(length - gap, 0.5)} ${C}`}
                strokeDashoffset={-start}
                opacity={hovered !== null && hovered !== index ? 0.35 : 1}
                className="cursor-pointer transition-[stroke-width,opacity] duration-200 motion-reduce:transition-none"
                onMouseEnter={() => setHovered(index)}
                onClick={() => setHovered(index)}
              />
            ),
          )}
        </svg>
        {current && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-9 text-center" aria-live="polite">
            <span className="text-2xl font-semibold leading-none tabular-nums text-foreground">{pct(current.value, total)}%</span>
            <span className="mt-1.5 line-clamp-2 break-words text-xs leading-tight text-muted-foreground">{current.name}</span>
          </div>
        )}
      </div>

      <ul className="w-full min-w-0 flex-1 space-y-1">
        {sorted.map((item, index) => (
          <li key={item.name}>
            <button
              type="button"
              onMouseEnter={() => setHovered(index)}
              onFocus={() => setHovered(index)}
              onBlur={() => setHovered(null)}
              onClick={() => setHovered(index)}
              aria-pressed={hovered === index}
              className={cn(
                'flex w-full items-center justify-between gap-3 rounded-md px-2 py-1.5 text-left text-xs transition-colors motion-reduce:transition-none',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                hovered === index ? 'bg-primary/10' : 'hover:bg-muted/60',
              )}
            >
              <span className="flex min-w-0 items-center gap-2">
                <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: primaryTone(index) }} />
                <span className="truncate text-foreground">{item.name}</span>
              </span>
              <span className="shrink-0 whitespace-nowrap tabular-nums text-muted-foreground">
                <span className="font-medium text-foreground">{formatValue(item.value)}</span> · {pct(item.value, total)}%
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
