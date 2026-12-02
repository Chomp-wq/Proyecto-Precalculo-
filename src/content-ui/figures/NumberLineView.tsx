import { memo, useMemo } from 'react';
import type { NumberLineSpec } from '@/core/types';
import { buildNumberLine } from './numberLine';
import { FigureError, SceneView } from './SceneView';
import { useWidth } from './useWidth';
import s from './figures.module.css';

/** Recta numérica con intervalos (extremos abiertos/cerrados, flechas en el infinito) y puntos. */
export const NumberLineView = memo(function NumberLineView({ spec }: { spec: NumberLineSpec }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const built = useMemo<{ scene: ReturnType<typeof buildNumberLine> } | { error: string }>(() => {
    try {
      return { scene: buildNumberLine(spec, width) };
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      console.warn('[NumberLineView] No se pudo dibujar la figura:', msg);
      return { error: msg };
    }
  }, [spec, width]);
  return (
    <div ref={ref} className={s.fig}>
      {'scene' in built ? <SceneView scene={built.scene} alt={spec.alt} /> : <FigureError message={built.error} />}
    </div>
  );
});
