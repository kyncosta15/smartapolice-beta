import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { OperationArt, OPERATION_STOPS, type OperationArtHandle } from '@/components/brand/OperationArt';
import { cn } from '@/lib/utils';

const stroke = { fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24' } as const;

// Cada cartão leva a câmera a uma parada da cena.
const VALUES = [
  { label: 'Reduza custos', stop: 0, icon: 'M3 7l6 6 4-4 8 8M15 17h6v-6' },
  { label: 'Centralize documentos', stop: 2, icon: 'M14 3H6v18h12V7zM14 3v4h4M9 12h6M9 16h6' },
  { label: 'Gerencie seus ativos', stop: 1, icon: 'M3 6h11v10H3zM14 10h4l3 3v3h-7M7 19a2 2 0 100-4 2 2 0 000 4zM17 19a2 2 0 100-4 2 2 0 000 4z' },
];

const TRUST = [
  { label: 'Sistema seguro', icon: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z' },
  { label: 'Fácil de usar', icon: 'M12 20S4 15 4 9a4 4 0 018-1 4 4 0 018 1c0 6-8 11-8 11z' },
  { label: 'Gerencie suas apólices', icon: 'M14 3H6v18h12V7zM14 3v4h4' },
];

const up = 'animate-sc-up motion-reduce:animate-none';

export const LandingPage = () => {
  const art = useRef<OperationArtHandle>(null);
  const [stop, setStop] = useState(0);
  const [sceneReady, setSceneReady] = useState(false);
  const current = OPERATION_STOPS[stop];

  return (
    <div className="sc-light relative flex min-h-screen min-h-[100svh] flex-col overflow-hidden bg-public-bg text-foreground">
      <header className="relative z-[3] flex items-center justify-between gap-4 px-[clamp(20px,4.5vw,64px)] pb-[22px] pt-4 min-[901px]:pt-[22px]">
        <BrandLogo tone="color" className="h-[23px] min-[901px]:h-[31px]" />
        <nav className="flex items-center gap-[22px] text-sm font-medium min-[901px]:rounded-full min-[901px]:bg-white/90 min-[901px]:py-1.5 min-[901px]:pl-[22px] min-[901px]:pr-1.5 min-[901px]:shadow-[0_6px_20px_rgba(20,40,100,.08)]">
          <Link to="/status" className="hidden rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary min-[901px]:inline">
            Status do sistema
          </Link>
          <Link
            to="/auth/smartapolice"
            className="inline-flex h-10 items-center rounded-full bg-primary px-5 font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-primary motion-reduce:transition-none"
          >
            Entrar
          </Link>
        </nav>
      </header>

      <OperationArt
        ref={art}
        onStopChange={setStop}
        onReady={setSceneReady}
        className={cn(
          'order-1 h-[340px] w-full min-[901px]:absolute min-[901px]:inset-y-0 min-[901px]:right-0 min-[901px]:h-auto min-[901px]:w-[64%]',
          'after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:z-[1] after:h-20 after:bg-gradient-to-b after:from-transparent after:to-public-bg min-[901px]:after:h-[230px]',
          'min-[901px]:before:pointer-events-none min-[901px]:before:absolute min-[901px]:before:inset-y-0 min-[901px]:before:left-0 min-[901px]:before:z-[1] min-[901px]:before:w-[34%] min-[901px]:before:bg-gradient-to-r min-[901px]:before:from-public-bg',
        )}
      />

      {sceneReady && (
        <div className="absolute right-[clamp(20px,4.5vw,64px)] top-[104px] z-[2] hidden w-[230px] rounded-[14px] bg-white/95 px-[18px] py-3.5 shadow-[0_10px_30px_rgba(20,40,100,.12)] min-[901px]:block" aria-live="polite">
          <small className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-primary">{current.kind}</small>
          <b className="mt-1 block text-[15px] font-semibold">{current.title}</b>
        </div>
      )}

      <main className="relative z-[2] order-2 flex w-full flex-1 flex-col justify-center px-[clamp(20px,4.5vw,64px)] pb-7 pt-1 min-[901px]:w-[min(560px,46%)] min-[901px]:pb-6 min-[901px]:pr-0 min-[901px]:pt-2">
        <p className={cn('text-xs font-semibold uppercase tracking-[0.14em] text-primary', up)}>Gestão de Ativos Inteligente</p>
        <h1 className={cn('mt-4 text-[clamp(36px,4.6vw,66px)] font-semibold leading-[1.03] tracking-[-0.035em] [animation-delay:80ms] [text-wrap:balance]', up)}>
          Transforme a gestão da sua empresa
        </h1>
        <p className={cn('mt-[18px] max-w-[420px] text-[clamp(16px,1.35vw,19px)] leading-normal text-muted-foreground [animation-delay:160ms]', up)}>
          Otimize processos, centralize documentos e acompanhe tudo em um único painel.
        </p>
        <div className={cn('mt-[30px] flex flex-wrap items-center gap-[18px] [animation-delay:240ms]', up)}>
          <Link
            to="/auth/smartapolice"
            aria-label="Entrar no painel da RCorp"
            className="group inline-flex h-[54px] items-center gap-2.5 rounded-full bg-primary px-[30px] text-base font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-primary motion-reduce:transition-none"
          >
            Entrar no painel
            <svg width="18" height="18" {...stroke} strokeWidth="1.8" className="transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none" aria-hidden="true">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </Link>
          <p className="text-xs text-muted-foreground">
            powered by <b className="font-semibold text-foreground">RCorp</b>
            <br />
            soluções corporativas inteligentes
          </p>
        </div>
      </main>

      <div className="relative z-[3] order-3 grid grid-cols-1 gap-3.5 px-[clamp(20px,4.5vw,64px)] min-[901px]:grid-cols-3">
        {VALUES.map((value, index) => {
          const active = sceneReady && value.stop === stop;
          const inner = (
            <>
              <i className={cn('grid size-10 flex-none place-items-center rounded-[11px] transition-colors motion-reduce:transition-none', active ? 'bg-primary text-primary-foreground' : 'bg-soft text-primary')}>
                <svg width="20" height="20" {...stroke} strokeWidth="1.6" aria-hidden="true">
                  <path d={value.icon} />
                </svg>
              </i>
              {value.label}
            </>
          );
          const base = cn(
            'flex items-center gap-3.5 rounded-2xl border bg-white px-5 py-[18px] text-left text-base font-semibold shadow-[0_8px_24px_rgba(20,40,100,.07)]',
            active ? 'border-primary' : 'border-transparent',
            up,
          );
          const delay = { animationDelay: `${300 + index * 80}ms` };
          return sceneReady ? (
            <button
              key={value.label}
              type="button"
              aria-pressed={active}
              onClick={() => art.current?.go(value.stop)}
              style={delay}
              className={cn(base, 'transition-[transform,border-color] duration-300 hover:-translate-y-[3px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-primary motion-reduce:transition-none motion-reduce:hover:translate-y-0')}
            >
              {inner}
            </button>
          ) : (
            <div key={value.label} style={delay} className={base}>
              {inner}
            </div>
          );
        })}
      </div>

      <footer className="relative z-[3] order-4 flex flex-wrap items-center justify-center gap-3 px-[clamp(20px,4.5vw,64px)] py-5 text-center text-xs text-muted-foreground min-[901px]:justify-between min-[901px]:text-left">
        <ul className="flex flex-wrap justify-center gap-[22px]">
          {TRUST.map((item) => (
            <li key={item.label} className="flex items-center gap-[7px]">
              <svg width="14" height="14" {...stroke} strokeWidth="1.8" className="text-primary" aria-hidden="true">
                <path d={item.icon} />
              </svg>
              {item.label}
            </li>
          ))}
          <li className="min-[901px]:hidden">
            <Link to="/status" className="underline-offset-2 hover:underline">Status do sistema</Link>
          </li>
        </ul>
        <p>© {new Date().getFullYear()} RCorp. Todos os direitos reservados.</p>
      </footer>
    </div>
  );
};
