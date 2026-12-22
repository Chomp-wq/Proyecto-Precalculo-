/* Construye la escena (formas en píxeles) de una GraphSpec. Pura: sin React ni DOM. */
import type { ColorName, GraphSpec } from '@/core/types';
import { bind, scalar, scopeOf } from './exprCache';
import { clipPolyline, sampleFunction, sampleParametric, strokesToPath, type Pt, type Rect } from './sampling';
import { chainSegments, makeGrid, marchingSegments } from './contours';
import { formatTick, niceStep, piLabel, piStep, piTicksIn, ticksIn } from './ticks';
import { alongCands, densify, placeLabels, pointCands, squareDir, type BoxRect, type LabelReq, type PlacedLabel } from './labels';

export type Shape =
  | {
      t: 'path';
      d: string;
      stroke?: string;
      sw?: number;
      fill?: string;
      fo?: number;
      dash?: string;
      so?: number;
      cap?: 'round' | 'butt';
    }
  | { t: 'circle'; cx: number; cy: number; r: number; fill: string; stroke: string; sw: number }
  | { t: 'text'; x: number; y: number; text: string; anchor: 'start' | 'middle' | 'end'; fill: string; tick?: boolean };

export interface Scene {
  W: number;
  H: number;
  plot: Rect;
  /** Píxeles por unidad. */
  sx: number;
  sy: number;
  xmin: number;
  xmax: number;
  ymin: number;
  ymax: number;
  shapes: Shape[];
  labels: PlacedLabel[];
  tx: (x: number) => number;
  ty: (y: number) => number;
  ix: (px: number) => number;
  iy: (py: number) => number;
}

export const colorVar = (c?: ColorName): string => `var(--c-${c ?? 'azul'})`;
const AXIS = 'var(--text-2)';
const GRID = 'var(--border)';
const SURFACE = 'var(--surface)';
const DASH = '6 5';
const MINUS = '−';

const r1 = (v: number) => Math.round(v * 10) / 10;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

export interface BuildOpts {
  /** Alto máximo relativo al ancho con equalAspect (por omisión 1.15). */
  maxRatio?: number;
}

export function buildGraph(spec: GraphSpec, params: Record<string, number> | undefined, width: number, opts: BuildOpts = {}): Scene {
  const [xmin, xmax] = spec.x ?? [NaN, NaN];
  const [ymin, ymax] = spec.y ?? [NaN, NaN];
  if (![xmin, xmax, ymin, ymax].every(Number.isFinite) || !(xmax > xmin) || !(ymax > ymin)) {
    throw new Error('Ventana de la gráfica inválida');
  }
  const showAxes = spec.axes !== false;
  const showGrid = spec.grid ?? showAxes;
  const scope = scopeOf(params);
  const dx = xmax - xmin;
  const dy = ymax - ymin;
  width = Math.max(160, Math.round(width));

  // Dónde caen los ejes y cuánto margen piden las marcas
  const axisYval = clamp(0, ymin, ymax);
  const axisXval = clamp(0, xmin, xmax);
  const xAxisBottom = showAxes && !(ymin < 0 && ymax > 0) && axisYval === ymin;
  const yAxisLeft = showAxes && !(xmin < 0 && xmax > 0) && axisXval === xmin;
  const pad = {
    l: showAxes ? (yAxisLeft ? 34 : 10) : 6,
    r: showAxes ? 18 : 6,
    t: showAxes ? 14 : 6,
    b: showAxes ? (xAxisBottom ? 24 : 10) : 6,
  };

  const availW = width - pad.l - pad.r;
  let plotW = availW;
  let plotH: number;
  let ox = pad.l;
  if (spec.equalAspect) {
    let s = availW / dx;
    const maxH = (opts.maxRatio ?? 1.15) * width - pad.t - pad.b;
    plotH = dy * s;
    if (plotH > maxH) {
      s = maxH / dy;
      plotH = maxH;
      plotW = dx * s;
      ox = pad.l + (availW - plotW) / 2;
    }
    plotH = Math.max(plotH, 100);
  } else {
    plotH = width * 0.75 - pad.t - pad.b;
  }
  const H = Math.round(plotH + pad.t + pad.b);
  const sx = plotW / dx;
  const sy = plotH / dy;
  const plot: Rect = { l: ox, t: pad.t, r: ox + plotW, b: pad.t + plotH };
  const tx = (x: number) => plot.l + (x - xmin) * sx;
  const ty = (y: number) => plot.b - (y - ymin) * sy;
  const ix = (px: number) => xmin + (px - plot.l) / sx;
  const iy = (py: number) => ymin + (plot.b - py) / sy;

  const shapes: Shape[] = [];
  const reqs: LabelReq[] = [];
  const boxes: (BoxRect & { wt: number })[] = [];
  const curvePts: Pt[] = [];
  const tickBoxes: { sh: Shape; box: BoxRect }[] = [];
  const pointObstacle = (px: number, py: number, r = 8) => boxes.push({ l: px - r, r: px + r, t: py - r, b: py + r, wt: 3 });
  const clipR: Rect = plot;
  const toPx = (strokes: Pt[][]): Pt[][] => {
    const out: Pt[][] = [];
    for (const s of strokes) {
      const px = s.map(([x, y]) => [tx(x), ty(y)] as Pt);
      for (const c of clipPolyline(px, clipR)) out.push(c);
    }
    return out;
  };
  /** Trazo visible más largo (para rotular una curva). */
  const longest = (strokes: Pt[][]): Pt[] => {
    let best: Pt[] = [];
    for (const st of strokes) if (st.length > best.length) best = st;
    return best;
  };
  /** Cualquier trazo dibujado es obstáculo para los rótulos. */
  const strokeObstacles = (strokes: Pt[][]) => {
    for (const st of strokes) densify(st, 4, curvePts);
  };
  const curveLabel = (id: string, latex: string, strokes: Pt[][], color: string) => {
    const path = longest(strokes);
    // solo tramos con margen respecto al borde, para que el rótulo quepa
    const inner = path.filter((p) => p[0] > plot.l + 8 && p[0] < plot.r - 8 && p[1] > plot.t + 8 && p[1] < plot.b - 8);
    const use = inner.length > 4 ? inner : path;
    const cands = alongCands(use);
    if (cands.length) reqs.push({ id, latex, color, cands, order: 5 });
  };
  const dashOf = (d?: boolean) => (d ? DASH : undefined);

  // --- Cuadrícula y marcas -------------------------------------------------
  const xTarget = clamp(Math.floor(plotW / 54), 3, 10);
  const yTarget = clamp(Math.floor(plotH / 42), 3, 10);
  let xStep: number;
  let yStep: number;
  if (spec.equalAspect) {
    const t = clamp(Math.floor(Math.max(plotW, plotH) / 50), 3, 10);
    xStep = yStep = niceStep(Math.max(dx, dy), t);
    if (dx / xStep < 2) xStep = yStep = niceStep(Math.min(dx, dy), 4);
  } else {
    xStep = niceStep(dx, xTarget);
    yStep = niceStep(dy, yTarget);
  }
  const usePi = !!spec.piTicks;
  const piS = usePi ? piStep(dx, xTarget) : 1;
  const xTicks: { v: number; label: string }[] = usePi
    ? piTicksIn(xmin, xmax, piS).map((t) => ({ v: t.value, label: piLabel(t.k, piS) }))
    : ticksIn(xmin, xmax, xStep).map((v) => ({ v, label: formatTick(v, xStep) }));
  const yTicks = ticksIn(ymin, ymax, yStep).map((v) => ({ v, label: formatTick(v, yStep) }));

  if (showGrid) {
    let d = '';
    for (const t of xTicks) d += `M${r1(tx(t.v))} ${r1(plot.t)}V${r1(plot.b)}`;
    for (const t of yTicks) d += `M${r1(plot.l)} ${r1(ty(t.v))}H${r1(plot.r)}`;
    if (d) shapes.push({ t: 'path', d, stroke: GRID, sw: 1, so: 0.9, cap: 'butt' });
  }

  // --- Áreas (bajo ejes y curvas) -------------------------------------------
  for (const a of spec.areas ?? []) {
    const f1 = bind(a.expr, ['x'], scope);
    const f2 = a.expr2 ? bind(a.expr2, ['x'], scope) : () => 0;
    const from = Math.max(scalar(a.from, params), xmin);
    const to = Math.min(scalar(a.to, params), xmax);
    if (!(to > from)) continue;
    const n = 160;
    const lim = 0;
    const pieces: { x: number; a: number; b: number }[][] = [[]];
    for (let i = 0; i <= n; i++) {
      const x = from + ((to - from) * i) / n;
      const u = f1(x);
      const v = f2(x);
      if (Number.isFinite(u) && Number.isFinite(v)) {
        pieces[pieces.length - 1].push({ x, a: clamp(u, ymin - lim, ymax + lim), b: clamp(v, ymin - lim, ymax + lim) });
      } else if (pieces[pieces.length - 1].length) pieces.push([]);
    }
    let d = '';
    for (const pc of pieces) {
      if (pc.length < 2) continue;
      d += `M${r1(tx(pc[0].x))} ${r1(ty(pc[0].a))}`;
      for (let i = 1; i < pc.length; i++) d += `L${r1(tx(pc[i].x))} ${r1(ty(pc[i].a))}`;
      for (let i = pc.length - 1; i >= 0; i--) d += `L${r1(tx(pc[i].x))} ${r1(ty(pc[i].b))}`;
      d += 'Z';
    }
    if (d) shapes.push({ t: 'path', d, fill: colorVar(a.color), fo: 0.22, stroke: 'none' });
  }

  // --- Campos y curvas de nivel (bajo los ejes) -----------------------------
  if (spec.contours) {
    const c = spec.contours;
    const f = bind(c.expr, ['x', 'y'], scope);
    const g = makeGrid(f, xmin, xmax, ymin, ymax, 110, 110);
    const col = colorVar(c.color);
    const levelLabels: Pt[] = [];
    c.levels.forEach((lv, idx) => {
      const lines = chainSegments(marchingSegments(g, lv));
      const px = lines.flatMap((l) => toPx([l]));
      const d = strokesToPath(px);
      if (d) shapes.push({ t: 'path', d, stroke: col, sw: 1.8, so: c.levels.length > 1 ? 0.55 + (0.45 * (idx + 1)) / c.levels.length : 1 });
      // rótulo del nivel sobre el trazo más largo
      let best: Pt[] | null = null;
      for (const l of px) if (!best || l.length > best.length) best = l;
      if (best && best.length > 12) {
        // Busca, desde el centro del trazo, un punto lejos de los ejes (y de sus números), de los bordes y de rótulos previos.
        const axPx = tx(axisXval);
        const ayPx = ty(axisYval);
        const okAt = (q: Pt) =>
          Math.abs(q[0] - axPx) > 22 && Math.abs(q[1] - ayPx) > 18 && q[0] > 16 && q[0] < plotW - 16 && q[1] > 12 && q[1] < plotH - 12 &&
          !levelLabels.some((o) => Math.abs(o[0] - q[0]) < 26 && Math.abs(o[1] - q[1]) < 14);
        const mid = Math.floor(best.length / 2);
        let p = best[mid];
        for (let k = 0; k < best.length; k++) {
          const cand = best[mid + (k % 2 ? -1 : 1) * Math.ceil(k / 2)];
          if (cand && okAt(cand)) {
            p = cand;
            break;
          }
        }
        if (!okAt(p)) return;
        levelLabels.push(p);
        shapes.push({ t: 'text', x: r1(p[0]), y: r1(p[1] + 4), text: formatTick(lv, 1e-6).replace(/(\.\d*?)0+$/, '$1'), anchor: 'middle', fill: col, tick: true });
      }
    });
  }
  if (spec.slopeField) {
    const f = bind(spec.slopeField.expr, ['x', 'y'], scope);
    const ni = 15;
    const cw = plotW / ni;
    const nj = Math.max(4, Math.round(plotH / cw));
    const ch = plotH / nj;
    const half = 0.4 * Math.min(cw, ch);
    let d = '';
    for (let j = 0; j < nj; j++) {
      for (let i = 0; i < ni; i++) {
        const px = plot.l + (i + 0.5) * cw;
        const py = plot.t + (j + 0.5) * ch;
        const m = f(ix(px), iy(py));
        if (!Number.isFinite(m)) continue;
        const ang = Math.atan2(m * sy, sx); // y de datos hacia arriba
        const ux = Math.cos(ang) * half;
        const uy = -Math.sin(ang) * half;
        d += `M${r1(px - ux)} ${r1(py - uy)}L${r1(px + ux)} ${r1(py + uy)}`;
      }
    }
    shapes.push({ t: 'path', d, stroke: colorVar(spec.slopeField.color ?? 'gris'), sw: 1.8, so: 0.6, cap: 'round' });
  }
  if (spec.vectorField) {
    const vf = spec.vectorField;
    const fp = bind(vf.p, ['x', 'y'], scope);
    const fq = bind(vf.q, ['x', 'y'], scope);
    const ni = 11;
    const cw = plotW / ni;
    const nj = Math.max(4, Math.round(plotH / cw));
    const ch = plotH / nj;
    const cell = Math.min(cw, ch);
    const vecs: { px: number; py: number; vx: number; vy: number; m: number }[] = [];
    let mmax = 0;
    for (let j = 0; j < nj; j++) {
      for (let i = 0; i < ni; i++) {
        const px = plot.l + (i + 0.5) * cw;
        const py = plot.t + (j + 0.5) * ch;
        const x = ix(px);
        const y = iy(py);
        const p = fp(x, y);
        const q = fq(x, y);
        if (!Number.isFinite(p) || !Number.isFinite(q)) continue;
        const vx = p * sx;
        const vy = -q * sy;
        const m = Math.hypot(vx, vy);
        if (m < 1e-9) continue;
        mmax = Math.max(mmax, m);
        vecs.push({ px, py, vx, vy, m });
      }
    }
    let shaft = '';
    let heads = '';
    for (const v of vecs) {
      const len = cell * 0.9 * (0.3 + 0.7 * (v.m / mmax));
      const ux = v.vx / v.m;
      const uy = v.vy / v.m;
      const x0 = v.px - (ux * len) / 2;
      const y0 = v.py - (uy * len) / 2;
      const x1 = v.px + (ux * len) / 2;
      const y1 = v.py + (uy * len) / 2;
      const hl = Math.min(7, len * 0.5);
      shaft += `M${r1(x0)} ${r1(y0)}L${r1(x1 - ux * hl * 0.6)} ${r1(y1 - uy * hl * 0.6)}`;
      heads += arrowHead(x1, y1, ux, uy, hl, hl * 0.42);
    }
    const col = colorVar(vf.color ?? 'cian');
    shapes.push({ t: 'path', d: shaft, stroke: col, sw: 1.6, cap: 'round' });
    shapes.push({ t: 'path', d: heads, fill: col, stroke: col, sw: 0.5 });
  }

  // --- Ejes ---------------------------------------------------------------
  if (showAxes) {
    const ay = ty(axisYval);
    const ax = tx(axisXval);
    let d = `M${r1(plot.l)} ${r1(ay)}H${r1(plot.r - 6)}M${r1(ax)} ${r1(plot.b)}V${r1(plot.t + 6)}`;
    // marcas pequeñas
    for (const t of xTicks) d += `M${r1(tx(t.v))} ${r1(ay - 3)}v6`;
    for (const t of yTicks) d += `M${r1(ax - 3)} ${r1(ty(t.v))}h6`;
    shapes.push({ t: 'path', d, stroke: AXIS, sw: 1.5, cap: 'butt' });
    shapes.push({
      t: 'path',
      d: arrowHead(plot.r, ay, 1, 0, 10, 4) + arrowHead(ax, plot.t, 0, -1, 10, 4),
      fill: AXIS,
      stroke: AXIS,
      sw: 0.5,
    });
    boxes.push({ l: plot.l, r: plot.r, t: ay - 3, b: ay + 3, wt: 1.5 }, { l: ax - 3, r: ax + 3, t: plot.t, b: plot.b, wt: 1.5 });
    // números
    const xBelow = !(ay > plot.b - 20 && !xAxisBottom);
    const yLeft = !(ax - plot.l < 30 && !yAxisLeft);
    const originInside = xmin <= 0 && xmax >= 0 && ymin <= 0 && ymax >= 0;
    for (const t of xTicks) {
      if (originInside && Math.abs(t.v) < 1e-9) continue;
      const px = tx(t.v);
      shapes.push({ t: 'text', x: r1(px), y: r1(xBelow ? ay + 16 : ay - 8), text: t.label, anchor: 'middle', fill: 'var(--text-2)', tick: true });
    }
    for (const t of yTicks) {
      if (originInside && Math.abs(t.v) < 1e-9) continue;
      const py = ty(t.v);
      shapes.push({ t: 'text', x: r1(yLeft ? ax - 7 : ax + 7), y: r1(py + 4), text: t.label, anchor: yLeft ? 'end' : 'start', fill: 'var(--text-2)', tick: true });
    }
    for (const sh of shapes) {
      if (sh.t === 'text' && sh.tick) {
        const w = sh.text.length * 6.4;
        const l = sh.anchor === 'middle' ? sh.x - w / 2 : sh.anchor === 'end' ? sh.x - w : sh.x;
        const box = { l, r: l + w, t: sh.y - 10, b: sh.y + 3 };
        boxes.push({ ...box, wt: 2 });
        tickBoxes.push({ sh, box });
      }
    }
    if (originInside) {
      shapes.push({ t: 'text', x: r1(yLeft ? ax - 7 : ax + 7), y: r1(xBelow ? ay + 16 : ay - 8), text: '0', anchor: yLeft ? 'end' : 'start', fill: 'var(--text-2)', tick: true });
    }
    if (spec.xLabel) reqs.push({ id: 'xl', latex: spec.xLabel, cands: [{ ax: plot.r - 4, ay, ux: -1, uy: -1, gap: 6 }], clamp: true, order: 0, color: 'var(--text-2)' });
    if (spec.yLabel) reqs.push({ id: 'yl', latex: spec.yLabel, cands: [{ ax: ax + 8, ay: plot.t + 4, ux: 1, uy: 0, gap: 4 }], clamp: true, order: 0, color: 'var(--text-2)' });
  }

  // --- Curvas ---------------------------------------------------------------
  (spec.implicit ?? []).forEach((c, i) => {
    const f = bind(c.expr, ['x', 'y'], scope);
    const g = makeGrid(f, xmin, xmax, ymin, ymax, 120, 120);
    const px = toPx(chainSegments(marchingSegments(g, 0)));
    shapes.push({ t: 'path', d: strokesToPath(px), stroke: colorVar(c.color), sw: 2.4, dash: dashOf(c.dashed) });
    strokeObstacles(px);
    if (c.label) curveLabel(`im${i}`, c.label, px, colorVar(c.color));
  });
  (spec.fns ?? []).forEach((fn, i) => {
    const g = bind(fn.expr, ['x'], scope);
    let a = xmin;
    let b = xmax;
    if (fn.domain) {
      a = Math.max(a, fn.domain[0]);
      b = Math.min(b, fn.domain[1]);
    }
    if (!(b > a)) return;
    const n = clamp(Math.round((500 * (b - a)) / dx), 80, 500);
    const px = toPx(sampleFunction(g, a, b, ymin, ymax, n));
    shapes.push({ t: 'path', d: strokesToPath(px), stroke: colorVar(fn.color), sw: 2.4, dash: dashOf(fn.dashed) });
    strokeObstacles(px);
    if (fn.label) curveLabel(`fn${i}`, fn.label, px, colorVar(fn.color));
  });
  (spec.parametric ?? []).forEach((c, i) => {
    const fx = bind(c.x, ['t'], scope);
    const fy = bind(c.y, ['t'], scope);
    const px = toPx(sampleParametric(fx, fy, c.t[0], c.t[1], 700, { xMin: xmin, xMax: xmax, yMin: ymin, yMax: ymax }));
    shapes.push({ t: 'path', d: strokesToPath(px), stroke: colorVar(c.color), sw: 2.4, dash: dashOf(c.dashed) });
    strokeObstacles(px);
    if (c.label) curveLabel(`pa${i}`, c.label, px, colorVar(c.color));
  });
  (spec.polar ?? []).forEach((c, i) => {
    const fr = bind(c.r, ['theta'], scope);
    const fx = (t: number) => fr(t) * Math.cos(t);
    const fy = (t: number) => fr(t) * Math.sin(t);
    const px = toPx(sampleParametric(fx, fy, c.theta[0], c.theta[1], 900, { xMin: xmin, xMax: xmax, yMin: ymin, yMax: ymax }));
    shapes.push({ t: 'path', d: strokesToPath(px), stroke: colorVar(c.color), sw: 2.4 });
    strokeObstacles(px);
    if (c.label) curveLabel(`po${i}`, c.label, px, colorVar(c.color));
  });

  // --- Rectas verticales/horizontales ------------------------------------------
  (spec.vlines ?? []).forEach((l, i) => {
    const x = scalar(l.at, params);
    if (!Number.isFinite(x) || x < xmin || x > xmax) return;
    const px = r1(tx(x));
    shapes.push({ t: 'path', d: `M${px} ${r1(plot.t)}V${r1(plot.b)}`, stroke: colorVar(l.color), sw: 2, dash: dashOf(l.dashed), cap: 'butt' });
    const vline: Pt[] = [[px, plot.t], [px, plot.b]];
    densify(vline, 4, curvePts);
    if (l.label) reqs.push({ id: `vl${i}`, latex: l.label, color: colorVar(l.color), order: 4, cands: alongCands(vline, [[1, 0], [-1, 0], [1, -1], [-1, -1], [1, 1], [-1, 1]], 0.06, 4) });
  });
  (spec.hlines ?? []).forEach((l, i) => {
    const y = scalar(l.at, params);
    if (!Number.isFinite(y) || y < ymin || y > ymax) return;
    const py = r1(ty(y));
    shapes.push({ t: 'path', d: `M${r1(plot.l)} ${py}H${r1(plot.r)}`, stroke: colorVar(l.color), sw: 2, dash: dashOf(l.dashed), cap: 'butt' });
    const hline: Pt[] = [[plot.l, py], [plot.r, py]];
    densify(hline, 4, curvePts);
    if (l.label) reqs.push({ id: `hl${i}`, latex: l.label, color: colorVar(l.color), order: 4, cands: alongCands(hline, [[0, -1], [0, 1], [-1, -1], [-1, 1], [1, -1], [1, 1]], 0.9, 4) });
  });

  // --- Segmentos y vectores --------------------------------------------------------
  (spec.segments ?? []).forEach((s, i) => {
    const x0 = tx(scalar(s.from[0], params));
    const y0 = ty(scalar(s.from[1], params));
    const x1 = tx(scalar(s.to[0], params));
    const y1 = ty(scalar(s.to[1], params));
    if (![x0, y0, x1, y1].every(Number.isFinite)) return;
    const len = Math.hypot(x1 - x0, y1 - y0);
    const col = colorVar(s.color);
    if (len > 0.5) {
      const ux = (x1 - x0) / len;
      const uy = (y1 - y0) / len;
      const cut = s.arrow ? Math.min(7, len / 2) : 0;
      shapes.push({ t: 'path', d: `M${r1(x0)} ${r1(y0)}L${r1(x1 - ux * cut)} ${r1(y1 - uy * cut)}`, stroke: col, sw: 2.4, dash: dashOf(s.dashed), cap: s.dashed ? 'butt' : 'round' });
      densify([[x0, y0], [x1, y1]], 4, curvePts);
      if (s.arrow) shapes.push({ t: 'path', d: arrowHead(x1, y1, ux, uy, Math.min(11, len * 0.6), 4.5), fill: col, stroke: col, sw: 0.5 });
      if (s.label) {
        let nx = -uy;
        let ny = ux;
        if (ny > 0 || (ny === 0 && nx < 0)) {
          nx = -nx;
          ny = -ny;
        }
        const d1 = squareDir(nx, ny);
        const cands = [];
        for (const f of [0.5, 0.35, 0.65, 0.2, 0.8]) {
          const ax = x0 + (x1 - x0) * f;
          const ay = y0 + (y1 - y0) * f;
          for (const sg of [1, -1]) cands.push({ ax, ay, ux: d1[0] * sg, uy: d1[1] * sg, gap: 4, bias: Math.abs(f - 0.5) * 2 + (sg < 0 ? 0.3 : 0) });
        }
        reqs.push({ id: `sg${i}`, latex: s.label, color: col, order: 3, cands });
      }
    }
  });

  // --- Arcos de ángulo -------------------------------------------------------------
  (spec.arcs ?? []).forEach((a, i) => {
    const from = scalar(a.from, params);
    const to = scalar(a.to, params);
    if (![from, to].every(Number.isFinite)) return;
    const pts: Pt[] = [];
    const n = 48;
    for (let k = 0; k <= n; k++) {
      const th = from + ((to - from) * k) / n;
      pts.push([tx(a.cx + a.r * Math.cos(th)), ty(a.cy + a.r * Math.sin(th))]);
    }
    shapes.push({ t: 'path', d: strokesToPath([pts]), stroke: colorVar(a.color), sw: 2 });
    densify(pts, 4, curvePts);
    if (a.label) {
      const mid = (from + to) / 2;
      const rr = a.r * 1.0;
      const px = tx(a.cx + rr * Math.cos(mid));
      const py = ty(a.cy + rr * Math.sin(mid));
      const d1 = squareDir(Math.cos(mid), -Math.sin(mid));
      reqs.push({ id: `ar${i}`, latex: a.label, color: colorVar(a.color), order: 3, cands: pointCands(px, py, [d1]) });
    }
  });

  // --- Puntos y rótulos libres -----------------------------------------------------
  (spec.points ?? []).forEach((p, i) => {
    const x = scalar(p.x, params);
    const y = scalar(p.y, params);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const px = tx(x);
    const py = ty(y);
    if (px < plot.l - 6 || px > plot.r + 6 || py < plot.t - 6 || py > plot.b + 6) return;
    const col = colorVar(p.color);
    shapes.push({ t: 'circle', cx: r1(px), cy: r1(py), r: p.open ? 4.5 : 4.8, fill: p.open ? SURFACE : col, stroke: col, sw: 2 });
    pointObstacle(px, py, 7);
    if (p.label) reqs.push({ id: `pt${i}`, latex: p.label, color: col, order: 2, cands: pointCands(px, py) });
  });
  // los puntos de segmentos con flecha no son obstáculos; los extremos sí
  (spec.labels ?? []).forEach((l, i) => {
    const x = scalar(l.x, params);
    const y = scalar(l.y, params);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    reqs.push({ id: `lb${i}`, latex: l.text, color: colorVar(l.color), order: 1, clamp: true, cands: [{ ax: tx(x), ay: ty(y), ux: 0, uy: 0, gap: 0 }] });
  });

  const labels = placeLabels(reqs, width, H, { pts: curvePts, boxes });
  // El rótulo manda: si tapa el número de una marca, se oculta ese número.
  const hidden = new Set<Shape>();
  for (const tb of tickBoxes) {
    for (const l of labels) {
      const w = Math.min(tb.box.r, l.box.r) - Math.max(tb.box.l, l.box.l);
      const h = Math.min(tb.box.b, l.box.b) - Math.max(tb.box.t, l.box.t);
      if (w > 2 && h > 2) {
        hidden.add(tb.sh);
        break;
      }
    }
  }
  if (hidden.size) {
    for (let k = shapes.length - 1; k >= 0; k--) if (hidden.has(shapes[k])) shapes.splice(k, 1);
  }
  return { W: width, H, plot, sx, sy, xmin, xmax, ymin, ymax, shapes, labels, tx, ty, ix, iy };
}

/** Triángulo de punta (x, y) apuntando en la dirección unitaria (ux, uy). */
export function arrowHead(x: number, y: number, ux: number, uy: number, len: number, half: number): string {
  const bx = x - ux * len;
  const by = y - uy * len;
  const nx = -uy * half;
  const ny = ux * half;
  return `M${r1(x)} ${r1(y)}L${r1(bx + nx)} ${r1(by + ny)}L${r1(bx - nx)} ${r1(by - ny)}Z`;
}

export { MINUS };
