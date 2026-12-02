import { useMemo, useRef, useState } from 'react';
import type { GraphSpec, PlotAnswer } from '@/core/types';
import { buildGraph, type Scene } from './graphScene';
import { applyTap, type XY } from './plotSnap';
import { clipPolyline, type Pt } from './sampling';
import { FigureError, SceneView } from './SceneView';
import { useWidth } from './useWidth';
import { clean } from './ticks';
import s from './figures.module.css';

export interface PlotInputProps {
  spec: PlotAnswer;
  value: [number, number][];
  onChange: (v: [number, number][]) => void;
  disabled?: boolean;
}

const MAX_POINTS = 12;
const fmtNum = (v: number) => String(clean(v));
const vis = (v: number) => fmtNum(v).replace('-', '−');

/** Respuesta gráfica: el estudiante toca nodos de la cuadrícula para colocar o quitar puntos. */
export function PlotInput({ spec, value, onChange, disabled }: PlotInputProps) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [msg, setMsg] = useState('');
  const down = useRef<{ id: number; x: number; y: number } | null>(null);
  const snap = spec.snap && spec.snap > 0 ? spec.snap : 1;
  const cap = spec.mode === 'curve' ? Math.max(1, spec.count ?? 2) : MAX_POINTS;

  const built = useMemo(() => {
    try {
      const bg = spec.background;
      const g: GraphSpec = {
        ...(bg ?? {}),
        type: 'graph',
        x: spec.x,
        y: spec.y,
        axes: bg?.axes ?? true,
        grid: bg?.grid ?? true,
        alt: bg?.alt ?? 'Cuadrícula para colocar puntos',
      };
      return { scene: buildGraph(g, undefined, width) as Scene, alt: g.alt };
    } catch (e) {
      const m = e instanceof Error ? e.message : String(e);
      console.warn('[PlotInput] No se pudo dibujar la figura:', m);
      return { error: m };
    }
  }, [spec, width]);

  if ('error' in built) {
    return (
      <div ref={ref}>
        <FigureError message={built.error} />
      </div>
    );
  }
  const { scene } = built;
  const { plot } = scene;
  const nodePx = Math.min(snap * scene.sx, snap * scene.sy);

  const toScene = (e: { clientX: number; clientY: number; currentTarget: Element }): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    const k = r.width > 0 ? scene.W / r.width : 1;
    return [(e.clientX - r.left) * k, (e.clientY - r.top) * k];
  };
  const tap = (px: number, py: number) => {
    const res = applyTap({
      points: value,
      px,
      py,
      tx: scene.tx,
      ty: scene.ty,
      ix: scene.ix,
      iy: scene.iy,
      snap,
      xr: spec.x,
      yr: spec.y,
      max: cap,
      hitRadius: Math.max(12, Math.min(24, nodePx * 0.5)),
      inside: (x, y) => x >= plot.l - 14 && x <= plot.r + 14 && y >= plot.t - 14 && y <= plot.b + 14,
    });
    if (res.action === 'full') {
      setMsg(spec.mode === 'curve' ? `Ya colocaste ${cap} puntos. Toca uno para quitarlo.` : `Máximo ${MAX_POINTS} puntos. Toca uno para quitarlo.`);
      return;
    }
    setMsg('');
    if (res.action === 'added' || res.action === 'removed') onChange(res.points);
  };

  const handlers = disabled
    ? {}
    : {
        onPointerDown: (e: React.PointerEvent<SVGSVGElement>) => {
          down.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
        },
        onPointerUp: (e: React.PointerEvent<SVGSVGElement>) => {
          const d = down.current;
          down.current = null;
          if (!d || d.id !== e.pointerId) return;
          if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12) return;
          const [px, py] = toScene(e);
          tap(px, py);
        },
        onPointerCancel: () => {
          down.current = null;
        },
      };

  // Nodos de ayuda
  let dots = '';
  if (nodePx >= 13) {
    const nx = Math.round((spec.x[1] - spec.x[0]) / snap);
    const ny = Math.round((spec.y[1] - spec.y[0]) / snap);
    if ((nx + 1) * (ny + 1) <= 1600) {
      const x0 = Math.ceil(spec.x[0] / snap - 1e-9) * snap;
      const y0 = Math.ceil(spec.y[0] / snap - 1e-9) * snap;
      for (let x = x0; x <= spec.x[1] + 1e-9; x += snap) {
        for (let y = y0; y <= spec.y[1] + 1e-9; y += snap) {
          dots += `M${(scene.tx(x) - 1.6).toFixed(1)} ${scene.ty(y).toFixed(1)}a1.6 1.6 0 1 0 3.2 0a1.6 1.6 0 1 0 -3.2 0`;
        }
      }
    }
  }
  // Recta por los dos primeros puntos
  let linePath = '';
  if (spec.mode === 'curve' && spec.connect === 'line' && value.length >= 2) {
    const [a, b] = value;
    const ax = scene.tx(a[0]);
    const ay = scene.ty(a[1]);
    const bx = scene.tx(b[0]);
    const by = scene.ty(b[1]);
    const L = 4000;
    const len = Math.hypot(bx - ax, by - ay) || 1;
    const ux = (bx - ax) / len;
    const uy = (by - ay) / len;
    const seg: Pt[] = [[ax - ux * L, ay - uy * L], [ax + ux * L, ay + uy * L]];
    for (const c of clipPolyline(seg, plot)) linePath += `M${c[0][0].toFixed(1)} ${c[0][1].toFixed(1)}L${c[1][0].toFixed(1)} ${c[1][1].toFixed(1)}`;
  }

  const overlay = (
    <g>
      {dots && <path d={dots} fill="var(--text-2)" fillOpacity={0.5} />}
      {linePath && <path d={linePath} fill="none" stroke="var(--primary)" strokeWidth={2.6} strokeLinecap="round" />}
      {value.map((p, i) => (
        <g key={i}>
          <circle cx={scene.tx(p[0])} cy={scene.ty(p[1])} r={8.5} fill="var(--primary)" stroke="var(--surface)" strokeWidth={2.5} />
        </g>
      ))}
    </g>
  );

  const status =
    spec.mode === 'curve' ? `${value.length} de ${cap} puntos` : value.length === 1 ? '1 punto' : `${value.length} puntos`;
  const hint = spec.mode === 'curve' ? 'Toca la cuadrícula para colocar un punto; toca un punto para quitarlo.' : 'Toca la cuadrícula para marcar puntos; toca un punto para quitarlo.';

  return (
    <div ref={ref} className={s.fig}>
      <SceneView
        scene={scene}
        alt={`${built.alt}. ${hint}`}
        overlay={overlay}
        svgProps={handlers}
        svgClassName={disabled ? `${s.plotSvg} ${s.plotOff}` : s.plotSvg}
      />
      <ul className={s.chips} aria-label="Puntos colocados">
        {value.length === 0 && (
          <li className={s.chipHint} style={{ listStyle: 'none' }}>
            {disabled ? 'Sin puntos' : hint}
          </li>
        )}
        {value.map((p, i) => (
          <li key={`${p[0]},${p[1]}`}>
            {disabled ? (
              <span className={s.chip}>
                ({vis(p[0])}, {vis(p[1])})
              </span>
            ) : (
              <button
                type="button"
                className={s.chip}
                aria-label={`Quitar el punto (${fmtNum(p[0])}, ${fmtNum(p[1])})`}
                onClick={() => {
                  setMsg('');
                  onChange(value.filter((_, j) => j !== i));
                }}
              >
                ({vis(p[0])}, {vis(p[1])}) <span aria-hidden="true">×</span>
              </button>
            )}
          </li>
        ))}
      </ul>
      <div className={s.plotBar}>
        <span className={s.chipHint} aria-live="polite">
          {msg || status}
        </span>
        <button
          type="button"
          className={s.btn}
          disabled={disabled || value.length === 0}
          onClick={() => {
            setMsg('');
            onChange([]);
          }}
        >
          Borrar todo
        </button>
      </div>
    </div>
  );
}
