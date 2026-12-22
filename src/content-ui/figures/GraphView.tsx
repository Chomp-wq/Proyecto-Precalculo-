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

// Caché por contenido: si el spec se vuelve a crear igual (objetos nuevos en cada render), no se reconstruye.
const CACHE = new Map<string, Built>();
const CACHE_MAX = 40;
function buildCached(spec: GraphSpec, params: Record<string, number> | undefined, width: number): Built {
  let key: string | null = null;
  try {
    key = `${width}|${params ? JSON.stringify(params) : ''}|${JSON.stringify(spec)}`;
  } catch {
    key = null;
  }
  const hit = key !== null ? CACHE.get(key) : undefined;
  if (hit) return hit;
  let built: Built;
  try {
    built = { scene: buildGraph(spec, params, width) };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.warn('[GraphView] No se pudo dibujar la figura:', msg);
    built = { error: msg };
  }
  if (key !== null && !params) {
    if (CACHE.size >= CACHE_MAX) CACHE.delete(CACHE.keys().next().value as string);
    CACHE.set(key, built);
  }
  return built;
}

/** Plano cartesiano en SVG. Nunca lanza: ante un spec inválido muestra un recuadro discreto. */
export const GraphView = memo(function GraphView({ spec, params }: GraphViewProps) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const pkey = params ? JSON.stringify(params) : '';
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const built = useMemo<Built>(() => buildCached(spec, params, width), [spec, pkey, width]);
  return (
    <div ref={ref} className={s.fig}>
      {'scene' in built ? <SceneView scene={built.scene} alt={spec.alt} /> : <FigureError message={built.error} />}
    </div>
  );
});
