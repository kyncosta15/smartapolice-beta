import { useEffect, useRef, useState } from 'react';
import type { VehicleSpotInfo, VehicleViewerHandle } from '@/three/vehicleViewer';
import { getVehicleIllustrationKind } from '@/utils/vehicleIllustration';
import { VehicleThumbnail } from './VehicleThumbnail';

interface Vehicle3DStageProps {
  /** Categoria cadastrada do veículo; define o modelo exibido (caminhão, carro ou moto). */
  categoria?: string;
}

/**
 * Veículo 3D do modal de detalhes. Mostra direto o modelo da categoria do veículo.
 * O Three.js só é baixado quando o modal abre; sem WebGL fica a ilustração da categoria.
 * Ao desmontar (fechar o modal) a cena é descartada e a GPU liberada.
 */
export function Vehicle3DStage({ categoria }: Vehicle3DStageProps) {
  const kind = getVehicleIllustrationKind(categoria);
  const host = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'fallback'>('loading');
  const [spot, setSpot] = useState<VehicleSpotInfo | null>(null);

  useEffect(() => {
    if (!kind) return;
    let cancelled = false;
    let viewer: VehicleViewerHandle | null = null;
    setState('loading');
    setSpot(null);
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    import('@/three/vehicleViewer')
      .then(({ mountVehicleViewer }) => {
        if (cancelled || !host.current) return;
        viewer = mountVehicleViewer(host.current, kind, { calm, onSpot: setSpot });
        setState(viewer ? 'ready' : 'fallback');
      })
      .catch(() => {
        if (!cancelled) setState('fallback');
      });
    return () => {
      cancelled = true;
      viewer?.dispose();
    };
  }, [kind]);

  // Categorias sem modelo 3D (ex.: lanchas) não exibem o palco.
  if (!kind) return null;

  return (
    <div ref={host} className="sc-stage" aria-label="Visualização 3D do veículo">
      {state !== 'ready' && (
        <div className="absolute inset-0 grid place-items-center">
          <div className={state === 'loading' ? 'animate-pulse motion-reduce:animate-none' : undefined}>
            <VehicleThumbnail category={categoria} className="h-40 w-40 bg-transparent sm:h-52 sm:w-52" />
          </div>
        </div>
      )}
      {state === 'ready' && <span className="sc-stage-hint">Arraste para girar</span>}
      {spot && (
        <div className="sc-stage-part" aria-live="polite">
          <small>{spot.name}</small>
          <b>{spot.title}</b>
          <p>{spot.text}</p>
        </div>
      )}
    </div>
  );
}
