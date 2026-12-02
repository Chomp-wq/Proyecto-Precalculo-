import { memo, useMemo } from 'react';
import type { GraphSpec } from '@/core/types';
import { buildGraph, type Scene } from './graphScene';
import { FigureError, SceneView } from './SceneView';
import { useWidth } from './useWidth';
import s from './figures.module.css';

export interface GraphViewProps {
  spec: GraphSpec;
  /** Valores de los parámetros de una exploración (las expresiones pueden usarlos). */
  params?: Record<string, number>;
}

type Built = { scene: Scene } | { error: string };

/** Plano cartesiano en SVG. Nunca lanza: ante un spec inválido muestra un recuadro discreto. */
export const GraphView = memo(function GraphView({ spec, params }: GraphViewProps) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const pkey = params ? JSON.stringify(params) : '';
  const built = useMemo<Built>(() => {
    try {
      return { scene: buildGraph(spec, params, width) };
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      console.warn('[GraphView] No se pudo dibujar la figura:', msg);
      return { error: msg };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec, pkey, width]);
  return (
    <div ref={ref} className={s.fig}>
      {'scene' in built ? <SceneView scene={built.scene} alt={spec.alt} /> : <FigureError message={built.error} />}
    </div>
  );
});
