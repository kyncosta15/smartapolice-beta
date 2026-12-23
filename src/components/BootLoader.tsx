import { BrandIcon } from '@/components/ui/brand-icon';
import { BrandLogo } from '@/components/brand/BrandLogo';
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
        <div className="animate-pulse-slow flex h-14 w-14 items-center justify-center rounded-2xl bg-soft text-primary">
          <BrandIcon name="home" className="h-7 w-7" />
        </div>
        <div className="flex items-center gap-2">
          <BrandLogo className="h-6" />
          {badge ? (
            <span className="rounded-full bg-soft px-2 py-0.5 text-[10px] font-semibold tracking-wider text-primary">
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
