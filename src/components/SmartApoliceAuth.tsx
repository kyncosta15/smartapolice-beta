import { useEffect, useRef, useState } from 'react';
import { AuthPage } from '@/components/AuthPage';
import { Link, useNavigate } from 'react-router-dom';
import { BootProgressBar } from '@/components/BootLoader';
import { useAuth } from '@/contexts/AuthContext';
import { OperationArt, type OperationArtHandle } from '@/components/brand/OperationArt';
import { BrandIcon } from '@/components/ui/brand-icon';

const line = { fill: 'none', stroke: 'currentColor', viewBox: '0 0 24 24', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

const TruckIcon = () => (
  <span aria-hidden="true" className="inline-flex size-5 shrink-0">
    <svg {...line} strokeWidth="1.5" className="h-full w-full">
      <path d="M3 6h11v10H9M14 10h4l3 3v3h-2M5 16H3V6" />
      <circle cx="7" cy="17" r="2" />
      <circle cx="17" cy="17" r="2" />
    </svg>
  </span>
);

// Cada botão leva a câmera a uma parada da cena.
const POINTS = [
  { label: 'Reduza custos', stop: 0, icon: <BrandIcon name="chart" /> },
  { label: 'Centralize documentos', stop: 2, icon: <BrandIcon name="document" /> },
  { label: 'Gerencie seus ativos', stop: 1, icon: <TruckIcon /> },
];

const pointButton =
  'group flex h-[42px] items-center gap-2 rounded-full bg-white/95 pl-[13px] pr-4 text-[13px] font-medium text-foreground shadow-[0_6px_18px_rgba(20,40,100,.1)] transition-[background-color,color,transform] duration-200 hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground max-[860px]:w-[42px] max-[860px]:justify-center max-[860px]:px-0';

/** Tela única de entrada: cena 3D ao lado e, no mesmo painel, entrar ou criar conta. */
const SmartApoliceAuth = () => {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const art = useRef<OperationArtHandle>(null);
  const [stop, setStop] = useState(0);
  const [sceneReady, setSceneReady] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (user && profile) {
      if (profile.is_admin) {
        navigate('/admin', { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    }
  }, [user, profile, navigate]);

  const showLoadingOverlay = !!user;
  const loadingMessage = !profile ? 'Carregando seu perfil...' : 'Redirecionando...';

  const togglePause = () => {
    const next = !paused;
    setPaused(next);
    art.current?.pause(next);
  };

  return (
    <div className="sc-light bg-card text-foreground">
      <main className="grid min-h-screen grid-cols-[minmax(0,1fr)] grid-rows-[auto_1fr] min-[861px]:grid-cols-[minmax(0,1.35fr)_minmax(400px,1fr)] min-[861px]:grid-rows-1">
        <OperationArt
          ref={art}
          onStopChange={setStop}
          onReady={setSceneReady}
          className="h-[300px] before:pointer-events-none before:absolute before:inset-x-0 before:top-0 before:z-[1] before:h-[100px] before:bg-gradient-to-b before:from-public-bg/95 before:from-35% before:to-transparent after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:z-[1] after:h-20 after:bg-gradient-to-b after:from-transparent after:to-public-bg/95 min-[861px]:sticky min-[861px]:top-0 min-[861px]:h-screen min-[861px]:before:h-[190px] min-[861px]:after:h-[130px]"
        >
          <p className="pointer-events-none absolute left-5 right-5 top-[18px] z-[2] text-xl font-semibold leading-[1.14] tracking-[-0.03em] min-[861px]:left-9 min-[861px]:right-9 min-[861px]:top-[34px] min-[861px]:text-[clamp(24px,2.4vw,34px)]">
            Transforme a gestão
            <br />
            da sua empresa.
          </p>
          {sceneReady && (
            <div className="absolute inset-x-3 bottom-3 z-[2] flex justify-center gap-2 min-[861px]:inset-x-9 min-[861px]:bottom-7 min-[861px]:flex-wrap min-[861px]:justify-start">
              {POINTS.map((point) => (
                <button
                  key={point.label}
                  type="button"
                  aria-pressed={point.stop === stop}
                  aria-label={point.label}
                  title={point.label}
                  onClick={() => art.current?.go(point.stop)}
                  className={pointButton}
                >
                  <span className="inline-flex text-primary group-aria-pressed:text-primary-foreground">{point.icon}</span>
                  <span className="max-[860px]:hidden">{point.label}</span>
                </button>
              ))}
              <button
                type="button"
                aria-pressed={paused}
                aria-label={paused ? 'Retomar animação' : 'Pausar animação'}
                title={paused ? 'Retomar animação' : 'Pausar animação'}
                onClick={togglePause}
                className={`${pointButton} w-[42px] justify-center !px-0 min-[861px]:ml-auto`}
              >
                <svg width="16" height="16" {...line} strokeWidth="2" aria-hidden="true">
                  <path d={paused ? 'M8 5l11 7-11 7z' : 'M9 6v12M15 6v12'} />
                </svg>
              </button>
            </div>
          )}
        </OperationArt>

        <section className="flex flex-col items-center justify-start px-6 pb-6 pt-7 min-[861px]:min-h-screen min-[861px]:justify-center min-[861px]:px-8 min-[861px]:pt-10">
          <AuthPage />
          <footer className="mt-auto flex w-full max-w-[340px] justify-between pt-7 text-xs text-muted-foreground min-[861px]:mt-7 min-[861px]:pt-0">
            <span>© {new Date().getFullYear()} RCorp</span>
            <Link to="/status" className="rounded-sm hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
              Status do sistema
            </Link>
          </footer>
        </section>
      </main>

      {/* Loading Overlay */}
      {showLoadingOverlay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="flex flex-col items-center gap-4 rounded-2xl border border-border bg-card px-8 py-6 shadow-lg">
            <BootProgressBar />
            <div className="text-center">
              <p className="text-sm font-medium text-foreground">{loadingMessage}</p>
              <p className="text-xs text-muted-foreground mt-1">Aguarde um instante...</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SmartApoliceAuth;
