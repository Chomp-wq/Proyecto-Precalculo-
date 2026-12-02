import { Component, type ReactNode } from 'react';
import type { Figure } from '@/core/types';
import { GraphView } from './GraphView';
import { NumberLineView } from './NumberLineView';
import { SpaceView } from './SpaceView';
import { TableView } from './TableView';
import { FigureError } from './SceneView';
import s from './figures.module.css';

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.warn('[FigureView] No se pudo dibujar la figura:', error);
  }
  render() {
    return this.state.failed ? <FigureError /> : this.props.children;
  }
}

function Inner({ figure }: { figure: Figure }) {
  switch (figure.type) {
    case 'graph':
      return <GraphView spec={figure} />;
    case 'numberline':
      return <NumberLineView spec={figure} />;
    case 'table':
      return <TableView spec={figure} />;
    case 'space':
      return <SpaceView spec={figure} />;
    default:
      return <FigureError message="Tipo de figura desconocido" />;
  }
}

/** Despacha por `figure.type`, con un límite de errores: una figura rota nunca rompe la pantalla. */
export function FigureView({ figure, className }: { figure: Figure; className?: string }) {
  return (
    <div className={className ? `${s.fig} ${className}` : s.fig}>
      <Boundary key={figure?.type}>{figure ? <Inner figure={figure} /> : <FigureError />}</Boundary>
    </div>
  );
}
