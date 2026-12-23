import React from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar, ShieldCheck, ArrowRight } from 'lucide-react';
import { FrotaKPIs } from '@/hooks/useFrotasData';

interface FrotasKPICardsProps {
  kpis: FrotaKPIs;
  loading: boolean;
  hasData?: boolean;
  onResolveSemSeguro?: () => void;
  onViewVencimento?: () => void;
}

const MAX_SQUARES = 100;

export function FrotasKPICards({
  kpis,
  loading,
  hasData = true,
  onResolveSemSeguro,
  onViewVencimento,
}: FrotasKPICardsProps) {
  const showSkeleton = loading || !hasData;

  if (showSkeleton) {
    return (
      <div className="mb-4 md:mb-6">
        <div className="mb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground/70">
          Categorias de Frotas
        </div>
        <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-3">
          <Card className="min-h-[168px] animate-pulse rounded-xl border-border/60 bg-card p-4 shadow-none motion-reduce:animate-none lg:col-span-2">
            <div className="mb-4 h-4 w-32 rounded bg-muted" />
            <div className="mb-3 h-10 w-24 rounded bg-muted" />
            <div className="h-16 w-full rounded bg-muted" />
          </Card>
          <Card className="min-h-[168px] animate-pulse rounded-xl border-border/60 bg-card p-4 shadow-none motion-reduce:animate-none">
            <div className="mb-4 h-4 w-24 rounded bg-muted" />
            <div className="mb-3 h-10 w-20 rounded bg-muted" />
            <div className="h-2 w-full rounded bg-muted" />
          </Card>
        </div>
      </div>
    );
  }

  const safe = {
    totalVeiculos: kpis?.totalVeiculos ?? 0,
    semSeguro: kpis?.semSeguro ?? 0,
    veiculosSegurados: kpis?.veiculosSegurados ?? 0,
    proximoVencimento: kpis?.proximoVencimento ?? 0,
  };

  const total = safe.totalVeiculos || 1;
  const pctSegurados = Math.round((safe.veiculosSegurados / total) * 100);
  const pctSemSeguro = Math.max(0, 100 - pctSegurados);

  // Um quadrado por veículo; acima de 100 veículos, cada quadrado representa 1% da frota.
  const perVehicle = safe.totalVeiculos <= MAX_SQUARES;
  const squareCount = perVehicle ? safe.totalVeiculos : MAX_SQUARES;
  const redSquares = perVehicle
    ? Math.min(safe.semSeguro, squareCount)
    : safe.semSeguro > 0
      ? Math.max(1, Math.round((safe.semSeguro / total) * MAX_SQUARES))
      : 0;
  const blueSquares = perVehicle
    ? Math.min(safe.veiculosSegurados, squareCount - redSquares)
    : Math.min(Math.round((safe.veiculosSegurados / total) * MAX_SQUARES), squareCount - redSquares);

  return (
    <div className="mb-4 md:mb-6">
      <div className="mb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground/70">
        Categorias de Frotas
      </div>

      <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-3">
        {/* Cobertura da frota */}
        <Card className="rounded-xl border-border/60 bg-card p-4 shadow-none sm:p-5 lg:col-span-2">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10">
              <ShieldCheck className="h-4 w-4 text-primary" />
            </div>
            <h3 className="text-sm font-medium text-foreground">Cobertura da frota</h3>
          </div>

          <div className="mt-4 flex flex-col gap-5 sm:flex-row sm:items-start sm:gap-6">
            <div className="shrink-0 sm:w-52">
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-bold leading-none tracking-tight tabular-nums text-foreground">
                  {pctSegurados}%
                </span>
                <span className="text-xs text-muted-foreground">segurado</span>
              </div>

              <dl className="mt-4 space-y-1.5 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Total de Veículos</dt>
                  <dd className="font-semibold tabular-nums text-foreground">{safe.totalVeiculos}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="flex items-center gap-2 text-muted-foreground">
                    <span className="size-2.5 rounded-[2px] bg-primary" />
                    Veículos Segurados
                  </dt>
                  <dd className="font-semibold tabular-nums text-foreground">{safe.veiculosSegurados}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="flex items-center gap-2 text-muted-foreground">
                    <span className="size-2.5 rounded-[2px] bg-destructive" />
                    Sem Seguro
                  </dt>
                  <dd className={`font-semibold tabular-nums ${safe.semSeguro > 0 ? 'text-destructive' : 'text-foreground'}`}>
                    {safe.semSeguro}
                    <span className="ml-1 text-xs font-normal text-muted-foreground">({pctSemSeguro}%)</span>
                  </dd>
                </div>
              </dl>

              {safe.semSeguro > 0 && onResolveSemSeguro ? (
                <Button size="sm" variant="destructive" onClick={onResolveSemSeguro} className="mt-4 h-8 w-full text-xs">
                  Resolver agora
                  <ArrowRight className="ml-1 h-3 w-3" />
                </Button>
              ) : safe.semSeguro === 0 ? (
                <p className="mt-4 text-xs text-muted-foreground">Tudo regularizado</p>
              ) : null}
            </div>

            <div className="min-w-0 flex-1">
              {squareCount > 0 ? (
                <div
                  className="flex flex-wrap gap-1"
                  role="img"
                  aria-label={`${safe.veiculosSegurados} veículos segurados e ${safe.semSeguro} sem seguro, de ${safe.totalVeiculos}`}
                >
                  {Array.from({ length: squareCount }, (_, i) => (
                    <span
                      key={i}
                      className={`size-3 rounded-[2px] sm:size-3.5 ${
                        i < blueSquares ? 'bg-primary' : i < blueSquares + redSquares ? 'bg-destructive' : 'bg-muted'
                      }`}
                    />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Nenhum veículo cadastrado</p>
              )}
              <p className="mt-2 text-[11px] text-muted-foreground">
                {perVehicle ? 'Cada quadrado representa um veículo' : 'Cada quadrado representa 1% da frota'}
              </p>
            </div>
          </div>
        </Card>

        {/* Próximo Vencimento */}
        <Card
          className="flex min-h-[140px] cursor-pointer flex-col justify-between rounded-xl border-border/60 bg-card p-4 shadow-none transition-colors hover:bg-muted/40 motion-reduce:transition-none sm:p-5"
          onClick={onViewVencimento}
        >
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10">
              <Calendar className="h-4 w-4 text-primary" />
            </div>
            <h3 className="text-sm font-medium text-foreground">Próximo Vencimento</h3>
          </div>

          <div>
            <div className="mb-1 flex items-baseline gap-2">
              <span className="text-4xl font-bold leading-none tracking-tight tabular-nums text-foreground">
                {safe.proximoVencimento}
              </span>
              <span className="text-xs text-muted-foreground">em 30 dias</span>
            </div>
            <p className="text-xs text-muted-foreground">
              {safe.proximoVencimento > 0 ? 'Acompanhe as renovações' : 'Sem vencimentos próximos'}
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
