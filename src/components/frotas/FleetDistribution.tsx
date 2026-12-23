import React from 'react';
import { Bike, Car, Package, Truck } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useIsMobile } from '@/hooks/use-mobile';
import { getVehicleIllustrationKind } from '@/utils/vehicleIllustration';
import { neutralTone, pct, primaryTone } from '@/components/charts/tones';

type Item = { name: string; count: number };

interface DistributionProps {
  data: Item[];
  loading?: boolean;
}

const sortDesc = (data: Item[]) => [...data].sort((a, b) => b.count - a.count);
const sum = (data: Item[]) => data.reduce((acc, i) => acc + i.count, 0);

/** Mantém os maiores e soma o restante em um único item. */
function topWithRest(data: Item[], limit: number, restLabel: string) {
  const sorted = sortDesc(data);
  const top = sorted.slice(0, limit).map((i) => ({ ...i, isRest: false }));
  const rest = sorted.slice(limit);
  if (rest.length > 0) top.push({ name: `${restLabel} (${rest.length})`, count: sum(rest), isRest: true });
  return top;
}

function Shell({ title, loading, empty, children }: { title: string; loading?: boolean; empty: boolean; children: React.ReactNode }) {
  return (
    <Card className="rounded-xl border-border/60 bg-card shadow-none">
      <CardHeader className="p-4 pb-3">
        <CardTitle className="text-sm font-medium text-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent className="p-4 pt-0">
        {loading ? (
          <div className="h-36 animate-pulse rounded-lg bg-muted motion-reduce:animate-none" />
        ) : empty ? (
          <p className="flex h-36 items-center justify-center text-sm text-muted-foreground">Nenhum dado disponível</p>
        ) : (
          children
        )}
      </CardContent>
    </Card>
  );
}

function categoryIcon(name: string) {
  const kind = getVehicleIllustrationKind(name);
  if (kind === 'truck') return Truck;
  if (kind === 'motorcycle') return Bike;
  if (kind === 'car') return Car;
  return Package;
}

/** Categoria: um bloco por tipo de veículo, com preenchimento proporcional. */
export function CategoryBlocks({ data, loading }: DistributionProps) {
  const items = sortDesc(data);
  const total = sum(items);
  return (
    <Shell title="Distribuição por Categoria" loading={loading} empty={items.length === 0}>
      <ul className="grid grid-cols-2 gap-2">
        {items.map((item) => {
          const Icon = categoryIcon(item.name);
          const share = pct(item.count, total);
          return (
            <li key={item.name} className="relative overflow-hidden rounded-lg border border-border p-3">
              <span aria-hidden="true" className="absolute inset-y-0 left-0 bg-primary/10" style={{ width: `${share}%` }} />
              <div className="relative flex items-center gap-2">
                <Icon className="h-4 w-4 shrink-0 text-primary" />
                <span className="min-w-0 break-words text-xs text-muted-foreground">{item.name}</span>
              </div>
              <div className="relative mt-2 flex items-baseline justify-between gap-2">
                <span className="text-2xl font-semibold leading-none tabular-nums text-foreground">{item.count}</span>
                <span className="text-xs tabular-nums text-muted-foreground">{share}%</span>
              </div>
            </li>
          );
        })}
      </ul>
    </Shell>
  );
}

/** Marcas: uma única barra segmentada com legenda. */
export function BrandSegmentBar({ data, loading }: DistributionProps) {
  const items = topWithRest(data, 5, 'Outras');
  const total = sum(items);
  const tone = (index: number, isRest: boolean) => (isRest ? neutralTone : primaryTone(index));
  return (
    <Shell title="Distribuição por Marcas" loading={loading} empty={items.length === 0}>
      <div className="flex h-4 w-full gap-0.5 overflow-hidden rounded-md" role="img" aria-label="Proporção de veículos por marca">
        {items.map((item, index) => (
          <span
            key={item.name}
            title={`${item.name}: ${item.count}`}
            className="h-full min-w-[3px]"
            style={{ flexGrow: item.count, flexBasis: 0, backgroundColor: tone(index, item.isRest) }}
          />
        ))}
      </div>
      <ul className="mt-3 space-y-1.5">
        {items.map((item, index) => (
          <li key={item.name} className="flex items-center justify-between gap-3 text-xs">
            <span className="flex min-w-0 items-center gap-2">
              <span className="size-2.5 shrink-0 rounded-[2px]" style={{ backgroundColor: tone(index, item.isRest) }} />
              <span className="truncate text-foreground" title={item.name}>{item.name}</span>
            </span>
            <span className="shrink-0 whitespace-nowrap tabular-nums text-muted-foreground">
              <span className="font-semibold text-foreground">{item.count}</span> · {pct(item.count, total)}%
            </span>
          </li>
        ))}
      </ul>
    </Shell>
  );
}

/** Modelos: colunas verticais dos principais. */
export function ModelColumns({ data, loading }: DistributionProps) {
  const isMobile = useIsMobile();
  const items = topWithRest(data, isMobile ? 4 : 6, 'Outros');
  const max = Math.max(...items.map((i) => i.count), 1);
  return (
    <Shell title="Distribuição por Modelos" loading={loading} empty={items.length === 0}>
      <ul className="flex items-stretch gap-2">
        {items.map((item) => (
          <li key={item.name} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
            <div className="flex h-28 w-full flex-col items-center justify-end gap-1">
              <span className="text-xs font-semibold tabular-nums text-foreground">{item.count}</span>
              <span
                className="w-full max-w-10 rounded-t-[4px]"
                style={{
                  height: `${Math.max((item.count / max) * 100, 4)}%`,
                  backgroundColor: item.isRest ? neutralTone : 'hsl(var(--primary))',
                }}
              />
            </div>
            <span className="line-clamp-3 w-full break-words text-center text-[10px] leading-tight text-muted-foreground" title={item.name}>
              {item.name}
            </span>
          </li>
        ))}
      </ul>
    </Shell>
  );
}
