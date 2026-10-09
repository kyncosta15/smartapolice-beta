import { BrandIcon } from '@/components/ui/brand-icon';
import { cn } from '@/lib/utils';

/**
 * Barra que cresce de ~3% a ~93% enquanto o app termina de bootar.
 * Substitui os antigos spinners/pontos pulantes nas telas de carregamento.
 */
export function BootProgressBar({ className }: { className?: string }) {
  return (
    <div
      className={cn('h-1 w-64 max-w-full overflow-hidden rounded-full bg-muted', className)}
      role="progressbar"
      aria-label="Carregando"
    >
      <div className="boot-bar-fill h-full rounded-full bg-primary">
        <div className="boot-bar-sheen h-full w-1/3 bg-primary-foreground/30" />
      </div>
    </div>
  );
}

interface BootLoaderProps {
  label?: string;
  hint?: string;
  badge?: string | null;
  className?: string;
}

/**
 * Tela de carregamento inicial.
 * Substitui o antigo escudo pulsante: usa o ícone "home" do sidebar e a
 * barra crescente (BootProgressBar).
 */
export function BootLoader({
  label = 'Carregando',
  hint,
  badge = 'BETA',
  className,
}: BootLoaderProps) {
  return (
    <div
      className={cn(
        'flex min-h-screen flex-col items-center justify-center gap-7 bg-background px-6 text-foreground',
        className,
      )}
    >
      <div className="flex flex-col items-center gap-3.5">
        <div className="animate-pulse-slow flex h-14 w-14 items-center justify-center rounded-xl border border-border bg-primary/5 text-primary">
          <BrandIcon name="home" className="h-7 w-7" />
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-baseline text-xl font-semibold tracking-tight">
            <span className="text-foreground">Smart</span>
            <span className="text-primary">Control</span>
          </div>
          {badge ? (
            <span className="rounded bg-destructive px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-destructive-foreground">
              {badge}
            </span>
          ) : null}
        </div>
      </div>

      <BootProgressBar />

      <div className="space-y-1 text-center">
        <p className="text-sm font-medium text-foreground">{label}</p>
        {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      </div>
    </div>
  );
}

export default BootLoader;
