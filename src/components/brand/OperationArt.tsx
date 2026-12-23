import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { OperationSceneHandle } from '@/three/operationScene';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { cn } from '@/lib/utils';

/** Paradas do passeio da câmera, na mesma ordem da cena. */
export const OPERATION_STOPS = [
  { kind: 'Visão geral', title: 'Sua operação em um painel' },
  { kind: 'Frota', title: 'Veículos no pátio' },
  { kind: 'Apólice', title: 'Galpão segurado' },
  { kind: 'Colaboradores', title: 'Equipe e benefícios' },
] as const;

export interface OperationArtHandle {
  go: (index: number) => void;
}

interface OperationArtProps {
  className?: string;
  /** Chamado quando a câmera muda de parada. */
  onStopChange?: (index: number) => void;
  /** Avisado quando a cena 3D está no ar (false no fallback sem WebGL). */
  onReady?: (ready: boolean) => void;
  children?: React.ReactNode;
}

/**
 * Área da cena 3D das páginas públicas. O Three.js é baixado sob demanda; sem WebGL
 * (ou se o download falhar) fica um fundo estático com o símbolo da marca.
 */
export const OperationArt = forwardRef<OperationArtHandle, OperationArtProps>(
  ({ className, onStopChange, onReady, children }, ref) => {
    const host = useRef<HTMLDivElement>(null);
    const scene = useRef<OperationSceneHandle | null>(null);
    const [failed, setFailed] = useState(false);
    const callbacks = useRef({ onStopChange, onReady });
    callbacks.current = { onStopChange, onReady };

    useImperativeHandle(ref, () => ({ go: (index) => scene.current?.go(index) }), []);

    useEffect(() => {
      let cancelled = false;
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      import('@/three/operationScene')
        .then(({ mountOperationScene }) => {
          if (cancelled || !host.current) return;
          const handle = mountOperationScene(host.current, {
            calm,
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
      <div
        ref={host}
        className={cn('relative overflow-hidden bg-public-bg [&>canvas]:absolute [&>canvas]:inset-0 [&>canvas]:block [&>canvas]:h-full [&>canvas]:w-full [&>canvas]:cursor-grab', className)}
        aria-label="Animação 3D da operação: sede, frota, galpão e equipe"
        role="img"
      >
        {failed && (
          <div className="absolute inset-0 grid place-items-center" aria-hidden="true">
            <BrandLogo variant="symbol" tone="color" className="h-40 opacity-15" alt="" />
          </div>
        )}
        {children}
      </div>
    );
  },
);
OperationArt.displayName = 'OperationArt';
