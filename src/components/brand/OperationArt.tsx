import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { OperationSceneHandle } from '@/three/operationScene';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { cn } from '@/lib/utils';

export interface OperationArtHandle {
  /** Leva a câmera até a parada indicada. */
  go: (index: number) => void;
  /** Pausa (true) ou retoma (false) a animação. */
  pause: (paused: boolean) => void;
}

interface OperationArtProps {
  className?: string;
  /** Chamado quando a câmera parte para outra parada. */
  onStopChange?: (index: number) => void;
  /** Avisado quando a cena 3D está no ar (false no fallback sem WebGL). */
  onReady?: (ready: boolean) => void;
  children?: React.ReactNode;
}

/**
 * Área da cena 3D da tela de entrada. O Three.js é baixado sob demanda; sem WebGL
 * (ou se o download falhar) fica um fundo estático com o símbolo da marca.
 * Esta cena anima sempre, inclusive com "reduzir movimento" ligado (decisão do produto,
 * válida só aqui): o controle de quem usa é o botão de pausar da tela.
 */
export const OperationArt = forwardRef<OperationArtHandle, OperationArtProps>(
  ({ className, onStopChange, onReady, children }, ref) => {
    const host = useRef<HTMLDivElement>(null);
    const scene = useRef<OperationSceneHandle | null>(null);
    const [failed, setFailed] = useState(false);
    const callbacks = useRef({ onStopChange, onReady });
    callbacks.current = { onStopChange, onReady };

    useImperativeHandle(
      ref,
      () => ({
        go: (index) => scene.current?.go(index),
        pause: (paused) => scene.current?.pause(paused),
      }),
      [],
    );

    useEffect(() => {
      let cancelled = false;
      import('@/three/operationScene')
        .then(({ mountOperationScene }) => {
          if (cancelled || !host.current) return;
          const handle = mountOperationScene(host.current, {
            onStop: (index) => callbacks.current.onStopChange?.(index),
          });
          scene.current = handle;
          setFailed(!handle);
          callbacks.current.onReady?.(!!handle);
        })
        .catch(() => {
          if (cancelled) return;
          setFailed(true);
          callbacks.current.onReady?.(false);
        });
      return () => {
        cancelled = true;
        scene.current?.dispose();
        scene.current = null;
      };
    }, []);

    return (
      <aside
        ref={host}
        className={cn('relative overflow-hidden bg-public-bg [&>canvas]:absolute [&>canvas]:inset-0 [&>canvas]:block [&>canvas]:h-full [&>canvas]:w-full [&>canvas]:cursor-grab', className)}
        aria-label="Animação 3D da operação: sede, frota, galpão e equipe"
      >
        {failed && (
          <div className="absolute inset-0 grid place-items-center" aria-hidden="true">
            <BrandLogo variant="symbol" tone="color" className="h-40 opacity-15" alt="" />
          </div>
        )}
        {children}
      </aside>
    );
  },
);
OperationArt.displayName = 'OperationArt';
