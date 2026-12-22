import { memo, useEffect, useMemo, useRef, type KeyboardEvent, type PointerEvent as RPointerEvent } from 'react';
import { clipPolyline, sampleFunction, sampleParametric, strokesToPath, type Pt } from '@/content-ui/figures/sampling';
import { formatTick, niceStep, ticksIn } from '@/content-ui/figures/ticks';
import { useWidth } from '@/content-ui/figures/useWidth';
import type { ColorName } from '@/core/types';
import { fmt, type Notable, type NotableKind, type Rect, type View } from './labModel';
import s from './lab.module.css';

export interface Curve {
  id: number;
  color: ColorName;
  kind: 'fx' | 'param' | 'polar';
  /** y = f(x). */
  f?: (x: number) => number;
  /** (x(t), y(t)) — en polar, ya convertido a cartesianas. */
  fx?: (t: number) => number;
  fy?: (t: number) => number;
  t0?: number;
  t1?: number;
}

export interface TapInfo {
  x: number;
  y: number;
  /** Color de la curva leída (si el toque cayó sobre una). */
  color?: ColorName;
  onCurve: boolean;
}

export interface Overlay {
  color: ColorName;
  f: (x: number) => number;
  deriv?: ((x: number) => number) | null;
  tangent?: { x0: number; y0: number; m: number; x1?: number; y1?: number } | null;
  area?: { a: number; b: number } | null;
  rects?: Rect[] | null;
  notables?: Notable[] | null;
}

export interface PlotViewProps {
  view: View;
  onView: (v: View) => void;
  height: number;
  curves: Curve[];
  overlay: Overlay | null;
  tap: TapInfo | null;
  onTap: (t: TapInfo | null) => void;
  /** Toque con la herramienta de tangente activa: mueve el punto de tangencia. */
  onPickX?: (x: number) => void;
  /** Avisa del ancho medido (para igualar escalas al encajar). */
  onSize?: (w: number) => void;
  alt: string;
}

const col = (c: ColorName) => `var(--c-${c})`;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Con valores enormes (xˣˣ) las coordenadas se desbordan y el SVG se llena de errores. */
const bound = (px: number) => clamp(px, -1e7, 1e7);

const MARK_PATH: Record<NotableKind, (x: number, y: number) => string> = {
  zero: (x, y) => `M${x - 5} ${y - 5}h10v10h-10z`,
  max: (x, y) => `M${x} ${y - 6.5}L${x + 6} ${y + 4.5}L${x - 6} ${y + 4.5}z`,
  min: (x, y) => `M${x} ${y + 6.5}L${x + 6} ${y - 4.5}L${x - 6} ${y - 4.5}z`,
  inflection: (x, y) => `M${x} ${y - 6.5}L${x + 6.5} ${y}L${x} ${y + 6.5}L${x - 6.5} ${y}z`,
};
const MARK_FILL: Record<NotableKind, string> = {
  zero: 'var(--surface)',
  max: 'var(--success)',
  min: 'var(--danger)',
  inflection: 'var(--c-morado)',
};

interface Ptr {
  x: number;
  y: number;
}

/**
 * Posición del puntero en las unidades del dibujo (W × H). Con letra grande la app usa zoom y las medidas
 * de pantalla (`clientX`, el rectángulo) salen escaladas.
 */
export function toLocal(e: { clientX: number; clientY: number }, r: { left: number; top: number; width: number; height: number }, W: number, H: number): Ptr {
  return { x: (e.clientX - r.left) * (r.width ? W / r.width : 1), y: (e.clientY - r.top) * (r.height ? H / r.height : 1) };
}

/** Gráfica interactiva: arrastre para mover, pellizco o rueda para acercar, toque para leer. */
export const PlotView = memo(function PlotView({ view, onView, height, curves, overlay, tap, onTap, onPickX, onSize, alt }: PlotViewProps) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const H = height;
  const svgRef = useRef<SVGSVGElement>(null);
  const viewRef = useRef(view);
  viewRef.current = view;
  const sizeRef = useRef({ W, H });
  sizeRef.current = { W, H };

  const dx = view.xmax - view.xmin;
  const dy = view.ymax - view.ymin;
  const tx = (x: number) => bound(((x - view.xmin) / dx) * W);
  const ty = (y: number) => bound(H - ((y - view.ymin) / dy) * H);

  /* ------------------------------ curvas ------------------------------ */

  const strokes = useMemo(() => {
    const win = { xMin: view.xmin, xMax: view.xmax, yMin: view.ymin, yMax: view.ymax };
    const rect = { l: -2, t: -2, r: W + 2, b: H + 2 };
    const sx = W / (view.xmax - view.xmin);
    const sy = H / (view.ymax - view.ymin);
    const toPx = (st: Pt[][]): Pt[][] => {
      const out: Pt[][] = [];
      for (const line of st) {
        const px = line.map(([x, y]) => [bound((x - view.xmin) * sx), bound(H - (y - view.ymin) * sy)] as Pt);
        for (const c of clipPolyline(px, rect)) out.push(c);
      }
      return out;
    };
    return curves.map((c) => {
      let raw: Pt[][] = [];
      if (c.kind === 'fx' && c.f) raw = sampleFunction(c.f, view.xmin, view.xmax, view.ymin, view.ymax, Math.round(clamp(W * 1.3, 240, 700)));
      else if (c.fx && c.fy) raw = sampleParametric(c.fx, c.fy, c.t0 ?? 0, c.t1 ?? 1, 900, win);
      const px = toPx(raw);
      return { c, px, d: strokesToPath(px) };
    });
  }, [curves, view, W, H]);

  const derivD = useMemo(() => {
    const f = overlay?.deriv;
    if (!f) return '';
    const raw = sampleFunction(f, view.xmin, view.xmax, view.ymin, view.ymax, Math.round(clamp(W * 1.3, 240, 700)));
    const sx = W / (view.xmax - view.xmin);
    const sy = H / (view.ymax - view.ymin);
    const out: Pt[][] = [];
    for (const line of raw) {
      const px = line.map(([x, y]) => [bound((x - view.xmin) * sx), bound(H - (y - view.ymin) * sy)] as Pt);
      for (const c of clipPolyline(px, { l: -2, t: -2, r: W + 2, b: H + 2 })) out.push(c);
    }
    return strokesToPath(out);
  }, [overlay?.deriv, view, W, H]);

  const areaD = useMemo(() => {
    if (!overlay?.area) return '';
    const { a, b } = overlay.area;
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    const n = 160;
    const sx = W / (view.xmax - view.xmin);
    const sy = H / (view.ymax - view.ymin);
    const X = (x: number) => (x - view.xmin) * sx;
    const Y = (y: number) => H - (y - view.ymin) * sy;
    const clampY = (y: number) => clamp(y, view.ymin - 10 * (view.ymax - view.ymin), view.ymax + 10 * (view.ymax - view.ymin));
    let d = '';
    let open = false;
    const flush = (xEnd: number) => {
      if (open) {
        d += `L${X(xEnd).toFixed(1)} ${Y(0).toFixed(1)}Z`;
        open = false;
      }
    };
    let lastX = lo;
    for (let i = 0; i <= n; i++) {
      const x = lo + ((hi - lo) * i) / n;
      let y = NaN;
      try { y = overlay.f(x); } catch { /* indefinido */ }
      if (!Number.isFinite(y)) {
        flush(lastX);
        continue;
      }
      if (!open) {
        d += `M${X(x).toFixed(1)} ${Y(0).toFixed(1)}`;
        open = true;
      }
      d += `L${X(x).toFixed(1)} ${Y(clampY(y)).toFixed(1)}`;
      lastX = x;
    }
    flush(lastX);
    return d;
  }, [overlay?.area, overlay?.f, view, W, H]);

  const rectsD = useMemo(() => {
    if (!overlay?.rects) return '';
    let d = '';
    for (const r of overlay.rects) {
      const x0 = tx(r.x0);
      const x1 = tx(r.x1);
      const y0 = ty(0);
      const y1 = ty(clamp(r.h, view.ymin - 5 * dy, view.ymax + 5 * dy));
      d += `M${x0.toFixed(1)} ${y0.toFixed(1)}L${x0.toFixed(1)} ${y1.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}L${x1.toFixed(1)} ${y0.toFixed(1)}Z`;
    }
    return d;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [overlay?.rects, view, W, H]);

  /* ------------------------------ ejes ------------------------------ */

  const axes = useMemo(() => {
    const xStep = niceStep(dx, clamp(Math.floor(W / 64), 3, 9));
    const yStep = niceStep(dy, clamp(Math.floor(H / 48), 3, 9));
    const xs = ticksIn(view.xmin, view.xmax, xStep);
    const ys = ticksIn(view.ymin, view.ymax, yStep);
    return { xStep, yStep, xs, ys };
  }, [view, W, H, dx, dy]);
  const axisX = clamp(tx(0), 0, W);
  const axisY = clamp(ty(0), 0, H);
  const yLabelRight = axisX < W - 40;
  const xLabelBelow = axisY < H - 18;

  /* ------------------------------ gestos ------------------------------ */

  const ptrs = useRef(new Map<number, Ptr>());
  const gesture = useRef<{
    startView: View;
    start: Ptr[];
    moved: boolean;
    t: number;
    single: boolean;
  } | null>(null);

  const local = (e: { clientX: number; clientY: number }): Ptr => {
    const { W: w, H: h } = sizeRef.current;
    return toLocal(e, svgRef.current!.getBoundingClientRect(), w, h);
  };

  const begin = () => {
    gesture.current = {
      startView: viewRef.current,
      start: [...ptrs.current.values()],
      moved: gesture.current?.moved ?? false,
      t: Date.now(),
      single: ptrs.current.size === 1,
    };
  };

  const onDown = (e: RPointerEvent<SVGSVGElement>) => {
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* sin captura */ }
    if (ptrs.current.size === 0) gesture.current = null;
    ptrs.current.set(e.pointerId, local(e));
    begin();
    if (ptrs.current.size > 1 && gesture.current) gesture.current.moved = true;
  };

  const onMove = (e: RPointerEvent<SVGSVGElement>) => {
    if (!ptrs.current.has(e.pointerId) || !gesture.current) return;
    ptrs.current.set(e.pointerId, local(e));
    const g = gesture.current;
    const { W: w, H: h } = sizeRef.current;
    const now = [...ptrs.current.values()];
    const v0 = g.startView;
    const ux = (v0.xmax - v0.xmin) / w;
    const uy = (v0.ymax - v0.ymin) / h;
    if (now.length === 1 && g.start.length === 1) {
      const ddx = now[0]!.x - g.start[0]!.x;
      const ddy = now[0]!.y - g.start[0]!.y;
      if (!g.moved && Math.hypot(ddx, ddy) < 6) return;
      g.moved = true;
      onView({ xmin: v0.xmin - ddx * ux, xmax: v0.xmax - ddx * ux, ymin: v0.ymin + ddy * uy, ymax: v0.ymax + ddy * uy });
    } else if (now.length >= 2 && g.start.length >= 2) {
      const [a0, b0] = g.start as [Ptr, Ptr];
      const [a1, b1] = now as [Ptr, Ptr];
      const d0 = Math.max(10, Math.hypot(a0.x - b0.x, a0.y - b0.y));
      const d1 = Math.max(10, Math.hypot(a1.x - b1.x, a1.y - b1.y));
      const k = d0 / d1; // >1 aleja
      const m0 = { x: (a0.x + b0.x) / 2, y: (a0.y + b0.y) / 2 };
      const m1 = { x: (a1.x + b1.x) / 2, y: (a1.y + b1.y) / 2 };
      // punto de datos bajo el centro inicial: debe quedar bajo el centro actual
      const px = v0.xmin + m0.x * ux;
      const py = v0.ymax - m0.y * uy;
      const nux = ux * k;
      const nuy = uy * k;
      const xmin = px - m1.x * nux;
      const ymax = py + m1.y * nuy;
      onView({ xmin, xmax: xmin + nux * w, ymax, ymin: ymax - nuy * h });
    }
  };

  const onUp = (e: RPointerEvent<SVGSVGElement>) => {
    const g = gesture.current;
    const wasSingle = ptrs.current.size === 1;
    const p = ptrs.current.get(e.pointerId);
    ptrs.current.delete(e.pointerId);
    if (ptrs.current.size > 0) {
      begin();
      if (gesture.current) gesture.current.moved = true;
      return;
    }
    if (g && p && wasSingle && !g.moved && Date.now() - g.t < 700) handleTap(p);
    gesture.current = null;
  };

  const onCancel = (e: RPointerEvent<SVGSVGElement>) => {
    ptrs.current.delete(e.pointerId);
    if (ptrs.current.size === 0) gesture.current = null;
    else begin();
  };

  const handleTap = (p: Ptr) => {
    const v = viewRef.current;
    const { W: w, H: h } = sizeRef.current;
    const x = v.xmin + (p.x / w) * (v.xmax - v.xmin);
    const y = v.ymax - (p.y / h) * (v.ymax - v.ymin);
    let best: { d: number; x: number; y: number; color: ColorName } | null = null;
    for (const { c, px } of strokes) {
      if (c.kind === 'fx' && c.f) {
        let fy = NaN;
        try { fy = c.f(x); } catch { /* indefinido */ }
        if (Number.isFinite(fy)) {
          const d = Math.abs(h - ((fy - v.ymin) / (v.ymax - v.ymin)) * h - p.y);
          if (d < 32 && (!best || d < best.d)) best = { d, x, y: fy, color: c.color };
        }
      } else {
        for (const line of px) {
          for (const [qx, qy] of line) {
            const d = Math.hypot(qx - p.x, qy - p.y);
            if (d < 32 && (!best || d < best.d)) {
              best = { d, x: v.xmin + (qx / w) * (v.xmax - v.xmin), y: v.ymax - (qy / h) * (v.ymax - v.ymin), color: c.color };
            }
          }
        }
      }
    }
    if (best) onTap({ x: best.x, y: best.y, color: best.color, onCurve: true });
    else onTap({ x, y, onCurve: false });
    if (onPickX) onPickX(x);
  };

  // Rueda del ratón (no pasiva, para poder evitar el desplazamiento de la página).
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const v = viewRef.current;
      const { W: w, H: h } = sizeRef.current;
      const { x: px, y: py } = toLocal(e, el.getBoundingClientRect(), w, h);
      const k = Math.exp(clamp(e.deltaY, -200, 200) * 0.0015);
      const cx = v.xmin + (px / w) * (v.xmax - v.xmin);
      const cy = v.ymax - (py / h) * (v.ymax - v.ymin);
      onView({
        xmin: cx - (cx - v.xmin) * k, xmax: cx + (v.xmax - cx) * k,
        ymin: cy - (cy - v.ymin) * k, ymax: cy + (v.ymax - cy) * k,
      });
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => el.removeEventListener('wheel', wheel);
  }, [onView]);

  const onKey = (e: KeyboardEvent<SVGSVGElement>) => {
    const v = viewRef.current;
    const wx = v.xmax - v.xmin;
    const wy = v.ymax - v.ymin;
    let n: View | null = null;
    if (e.key === 'ArrowLeft') n = { ...v, xmin: v.xmin - wx * 0.1, xmax: v.xmax - wx * 0.1 };
    else if (e.key === 'ArrowRight') n = { ...v, xmin: v.xmin + wx * 0.1, xmax: v.xmax + wx * 0.1 };
    else if (e.key === 'ArrowUp') n = { ...v, ymin: v.ymin + wy * 0.1, ymax: v.ymax + wy * 0.1 };
    else if (e.key === 'ArrowDown') n = { ...v, ymin: v.ymin - wy * 0.1, ymax: v.ymax - wy * 0.1 };
    if (n) {
      e.preventDefault();
      onView(n);
    }
  };

  /* ------------------------------ lectura ------------------------------ */

  useEffect(() => {
    onSize?.(W);
  }, [W, onSize]);

  const label = tap ? `(${fmt(tap.x, 3)}, ${fmt(tap.y, 3)})` : '';
  const labW = label.length * 6.6 + 12;
  const lx = tap ? clamp(tx(tap.x) - labW / 2, 4, W - labW - 4) : 0;
  const ly = tap ? (ty(tap.y) > 36 ? ty(tap.y) - 32 : ty(tap.y) + 12) : 0;

  const tg = overlay?.tangent;
  let tangentLine: { x1: number; y1: number; x2: number; y2: number } | null = null;
  if (tg && Number.isFinite(tg.m) && Number.isFinite(tg.y0)) {
    // Solo el tramo que se ve: con pendientes enormes los extremos de la ventana caen en el infinito.
    let xa = view.xmin;
    let xb = view.xmax;
    if (tg.m !== 0) {
      const p = tg.x0 + (view.ymin - tg.y0) / tg.m;
      const q = tg.x0 + (view.ymax - tg.y0) / tg.m;
      xa = clamp(Math.min(p, q), view.xmin, view.xmax);
      xb = clamp(Math.max(p, q), view.xmin, view.xmax);
    }
    if (xb >= xa) tangentLine = { x1: tx(xa), y1: ty(tg.y0 + tg.m * (xa - tg.x0)), x2: tx(xb), y2: ty(tg.y0 + tg.m * (xb - tg.x0)) };
  }

  return (
    <div ref={ref} className={s.plotWrap} style={{ height: H }}>
      <svg
        ref={svgRef}
        className={s.plot}
        width={W}
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={alt}
        tabIndex={0}
        data-testid="lab-plot"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onCancel}
        onKeyDown={onKey}
      >
        <defs>
          <clipPath id="lab-clip">
            <rect x={0} y={0} width={W} height={H} />
          </clipPath>
        </defs>
        {/* cuadrícula */}
        <g className={s.grid}>
          {axes.xs.map((v) => (
            <line key={`gx${v}`} x1={tx(v)} x2={tx(v)} y1={0} y2={H} />
          ))}
          {axes.ys.map((v) => (
            <line key={`gy${v}`} x1={0} x2={W} y1={ty(v)} y2={ty(v)} />
          ))}
        </g>
        {/* ejes */}
        <g className={s.axes}>
          {dy > 0 && view.ymin <= 0 && view.ymax >= 0 && <line x1={0} x2={W} y1={ty(0)} y2={ty(0)} />}
          {dx > 0 && view.xmin <= 0 && view.xmax >= 0 && <line x1={tx(0)} x2={tx(0)} y1={0} y2={H} />}
        </g>
        <g clipPath="url(#lab-clip)">
          {areaD && <path d={areaD} fill={col(overlay!.color)} fillOpacity={0.26} stroke="none" />}
          {rectsD && <path d={rectsD} fill={col(overlay!.color)} fillOpacity={0.22} stroke={col(overlay!.color)} strokeWidth={1} strokeOpacity={0.8} />}
          {derivD && <path d={derivD} fill="none" stroke={col(overlay!.color)} strokeWidth={2.2} strokeDasharray="7 5" strokeLinecap="round" />}
          {strokes.map(({ c, d }) => (
            <path key={c.id} d={d} fill="none" stroke={col(c.color)} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
          ))}
          {tangentLine && (
            <line {...tangentLine} stroke="var(--text)" strokeWidth={1.6} strokeOpacity={0.85} />
          )}
          {tg && Number.isFinite(tg.y0) && (
            <>
              <circle cx={tx(tg.x0)} cy={ty(tg.y0)} r={5.5} fill={col(overlay!.color)} stroke="var(--surface)" strokeWidth={2} />
              {tg.x1 !== undefined && tg.y1 !== undefined && Number.isFinite(tg.y1) && (
                <circle cx={tx(tg.x1)} cy={ty(tg.y1)} r={4.5} fill="var(--surface)" stroke="var(--text)" strokeWidth={2} />
              )}
            </>
          )}
          {overlay?.notables?.map((p, i) => (
            <path
              key={`${p.kind}${i}`}
              d={MARK_PATH[p.kind](tx(p.x), ty(p.y))}
              fill={MARK_FILL[p.kind]}
              stroke={p.kind === 'zero' ? 'var(--text)' : 'var(--surface)'}
              strokeWidth={p.kind === 'zero' ? 1.8 : 1.4}
            />
          ))}
        </g>
        {/* rótulos de los ejes */}
        <g className={s.ticks}>
          {axes.xs.map((v) => {
            if (Math.abs(v) < axes.xStep * 1e-6 && yLabelRight && xLabelBelow) return null;
            const txt = formatTick(v, axes.xStep);
            const hw = (txt.length * 7 + 4) / 2;
            const x = tx(v);
            // Solo se dibuja lo que cabe completo.
            if (x - hw < 1 || x + hw > W - 1) return null;
            return (
              <text key={`tx${v}`} x={x} y={xLabelBelow ? axisY + 14 : axisY - 5} textAnchor="middle">
                {txt}
              </text>
            );
          })}
          {axes.ys.map((v) => {
            if (Math.abs(v) < axes.yStep * 1e-6) return null;
            const txt = formatTick(v, axes.yStep);
            const w = txt.length * 7 + 4;
            const y = ty(v);
            if (y - 7 < 1 || y + 7 > H - 1) return null;
            if (yLabelRight ? axisX + 5 + w > W - 1 : axisX - 5 - w < 1) return null;
            return (
              <text key={`ty${v}`} x={yLabelRight ? axisX + 5 : axisX - 5} y={y + 4} textAnchor={yLabelRight ? 'start' : 'end'}>
                {txt}
              </text>
            );
          })}
          {yLabelRight && xLabelBelow && view.xmin <= 0 && view.xmax >= 0 && view.ymin <= 0 && view.ymax >= 0 && (
            <text x={axisX - 5} y={axisY + 14} textAnchor="end">0</text>
          )}
        </g>
        {/* lectura por toque */}
        {tap && (
          <g pointerEvents="none">
            <line x1={tx(tap.x)} x2={tx(tap.x)} y1={0} y2={H} className={s.cross} />
            {tap.onCurve && <circle cx={tx(tap.x)} cy={ty(tap.y)} r={5.5} fill={tap.color ? col(tap.color) : 'var(--text)'} stroke="var(--surface)" strokeWidth={2} />}
            <rect x={lx} y={ly} width={labW} height={22} rx={6} className={s.tapBox} />
            <text x={lx + labW / 2} y={ly + 15} textAnchor="middle" className={s.tapText}>{label}</text>
          </g>
        )}
      </svg>
    </div>
  );
});
