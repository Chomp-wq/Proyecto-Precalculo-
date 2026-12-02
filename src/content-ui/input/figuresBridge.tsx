/**
 * Puente con `@/content-ui/figures` (`PlotInput`, `FigureView`), que se desarrolla por separado.
 * Se carga de forma diferida y solo si el módulo existe, así la entrada de respuestas funciona
 * (y se compila) aunque las figuras aún no estén listas.
 */
import { lazy, Suspense, type ComponentType } from 'react';
import type { Figure, PlotAnswer } from '@/core/types';

export interface PlotInputProps {
  spec: PlotAnswer;
  value: [number, number][];
  onChange: (v: [number, number][]) => void;
  disabled?: boolean;
}
export interface FigureViewProps {
  figure: Figure;
}

interface FiguresModule {
  PlotInput?: ComponentType<PlotInputProps>;
  FigureView?: ComponentType<FigureViewProps>;
}

const loaders = import.meta.glob<FiguresModule>('/src/content-ui/figures/index.ts');
const load = Object.values(loaders)[0];

function Missing({ what }: { what: string }) {
  return (
    <div role="status" style={{ padding: 16, color: 'var(--text-2)', border: '1px dashed var(--border)', borderRadius: 12 }}>
      {what} no disponible por ahora.
    </div>
  );
}

const LazyPlot = load
  ? lazy<ComponentType<PlotInputProps>>(async () => {
      const m = await load();
      return { default: m.PlotInput ?? (() => <Missing what="La gráfica" />) };
    })
  : null;
const LazyFigure = load
  ? lazy<ComponentType<FigureViewProps>>(async () => {
      const m = await load();
      return { default: m.FigureView ?? (() => <Missing what="La figura" />) };
    })
  : null;

const fallback = <div role="status" style={{ minHeight: 120, color: 'var(--text-2)' }}>Cargando…</div>;

export function PlotInputBridge(props: PlotInputProps) {
  if (!LazyPlot) return <Missing what="La gráfica" />;
  return (
    <Suspense fallback={fallback}>
      <LazyPlot {...props} />
    </Suspense>
  );
}

export function FigureBridge(props: FigureViewProps) {
  if (!LazyFigure) return <Missing what="La figura" />;
  return (
    <Suspense fallback={fallback}>
      <LazyFigure {...props} />
    </Suspense>
  );
}
