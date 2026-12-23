import { useEffect, useRef, useState } from 'react';
import { AuthPage } from '@/components/AuthPage';
import { Link, useNavigate } from 'react-router-dom';
import { BootProgressBar } from '@/components/BootLoader';
import { useAuth } from '@/contexts/AuthContext';
import { ClientsSocialProof } from '@/components/auth/ClientsSocialProof';
import { OperationArt, OPERATION_STOPS, type OperationArtHandle } from '@/components/brand/OperationArt';
import { cn } from '@/lib/utils';

const features = [
  'Apólices e renovações',
  'Gestão de frotas e veículos',
  'Colaboradores e benefícios',
  'Documentos centralizados',
  'Dashboards e relatórios',
];

const SmartApoliceAuthContent = () => {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const art = useRef<OperationArtHandle>(null);
  const [stop, setStop] = useState(0);
  const [sceneReady, setSceneReady] = useState(false);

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
  const current = OPERATION_STOPS[stop];

  return (
    <div className="sc-light bg-public-bg text-foreground">
      <main className="grid min-h-screen grid-cols-1 grid-rows-[auto_1fr] min-[861px]:grid-cols-2 min-[861px]:grid-rows-1">
        <OperationArt
          ref={art}
          onStopChange={setStop}
          onReady={setSceneReady}
          className="h-[300px] w-full min-[861px]:sticky min-[861px]:top-0 min-[861px]:h-screen min-[861px]:w-[calc(100%+40px)] min-[861px]:after:pointer-events-none min-[861px]:after:absolute min-[861px]:after:inset-x-0 min-[861px]:after:bottom-0 min-[861px]:after:h-[210px] min-[861px]:after:bg-gradient-to-b min-[861px]:after:from-transparent min-[861px]:after:to-public-bg"
        >
          {sceneReady && (
            <>
              <div className="absolute left-6 top-6 z-[2] hidden w-[264px] rounded-[14px] bg-white/95 px-[18px] py-4 shadow-[0_10px_30px_rgba(20,40,100,.12)] min-[861px]:block" aria-live="polite">
                <small className="block text-[10px] font-semibold uppercase tracking-[0.1em] text-primary">{current.kind}</small>
                <b className="mt-1 block text-base font-semibold tracking-[-0.01em]">{current.title}</b>
              </div>
              <div className="absolute bottom-[30px] left-10 z-[2] hidden gap-1.5 min-[861px]:flex">
                {OPERATION_STOPS.map((item, index) => (
                  <button
                    key={item.kind}
                    type="button"
                    aria-label={`Ver ${item.kind}`}
                    aria-current={index === stop}
                    onClick={() => art.current?.go(index)}
                    className="group relative h-4 w-6 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    <span className={cn('absolute inset-x-0 top-1.5 h-[3px] rounded-sm transition-colors motion-reduce:transition-none', index === stop ? 'bg-primary' : 'bg-[#c3cbe0]')} />
                  </button>
                ))}
              </div>
            </>
          )}
          <p className="pointer-events-none absolute bottom-[62px] left-10 right-20 z-[2] hidden text-[clamp(22px,2.1vw,30px)] font-semibold leading-[1.2] tracking-[-0.025em] min-[861px]:block">
            Transforme a gestão
            <br />
            da sua empresa.
          </p>
        </OperationArt>

        <section className="relative z-[1] -mt-8 flex flex-col items-center rounded-t-[32px] bg-card px-6 pb-5 pt-7 min-[861px]:mt-0 min-[861px]:rounded-l-[36px] min-[861px]:rounded-tr-none min-[861px]:px-8 min-[861px]:pb-6 min-[861px]:pt-9">
          <AuthPage />

          <div className="w-full max-w-[420px] text-center">
            <ClientsSocialProof />
            <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">{features.join(' · ')}</p>
          </div>

          <footer className="mt-5 flex flex-wrap justify-center gap-[18px] text-xs text-muted-foreground">
            <span>© {new Date().getFullYear()} RCorp</span>
            <Link to="/status" className="hover:text-foreground">Status do sistema</Link>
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

const SmartApoliceAuth = () => {
  return <SmartApoliceAuthContent />;
};

export default SmartApoliceAuth;
