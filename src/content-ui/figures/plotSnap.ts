/* Ajuste a la cuadrícula y utilidades de PlotInput. Funciones puras. */
import { clean } from './ticks';

export type XY = [number, number];

/** Ajusta v al nodo múltiplo de `snap` más cercano, dentro de [lo, hi]. */
export function snapValue(v: number, snap: number, lo: number, hi: number): number {
  const s = snap > 0 ? snap : 1;
  const eps = 1e-9;
  const kmin = Math.ceil(lo / s - eps);
  const kmax = Math.floor(hi / s + eps);
  if (kmax < kmin) return clean(Math.max(lo, Math.min(hi, v)));
  const k = Math.max(kmin, Math.min(kmax, Math.round(v / s)));
  return clean(k * s);
}

export function snapPoint(x: number, y: number, snap: number, xr: [number, number], yr: [number, number]): XY {
  return [snapValue(x, snap, xr[0], xr[1]), snapValue(y, snap, yr[0], yr[1])];
}

export const samePoint = (a: XY, b: XY): boolean => Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9;

/** Índice del punto existente más cercano al toque (píxeles) dentro de `radius`, o -1. */
export function hitPoint(points: XY[], px: number, py: number, tx: (x: number) => number, ty: (y: number) => number, radius: number): number {
  let best = -1;
  let bd = radius;
  points.forEach((p, i) => {
    const d = Math.hypot(tx(p[0]) - px, ty(p[1]) - py);
    if (d <= bd) {
      bd = d;
      best = i;
    }
  });
  return best;
}

export interface TapResult {
  points: XY[];
  /** 'added' | 'removed' | 'full' | 'duplicate' | 'outside' */
  action: 'added' | 'removed' | 'full' | 'duplicate' | 'outside';
}

/** Aplica un toque (en píxeles) a la lista de puntos. */
export function applyTap(opts: {
  points: XY[];
  px: number;
  py: number;
  tx: (x: number) => number;
  ty: (y: number) => number;
  ix: (px: number) => number;
  iy: (py: number) => number;
  snap: number;
  xr: [number, number];
  yr: [number, number];
  max: number;
  hitRadius: number;
  inside: (px: number, py: number) => boolean;
}): TapResult {
  const { points } = opts;
  const hit = hitPoint(points, opts.px, opts.py, opts.tx, opts.ty, opts.hitRadius);
  if (hit >= 0) return { points: points.filter((_, i) => i !== hit), action: 'removed' };
  if (!opts.inside(opts.px, opts.py)) return { points, action: 'outside' };
  const node = snapPoint(opts.ix(opts.px), opts.iy(opts.py), opts.snap, opts.xr, opts.yr);
  if (points.some((p) => samePoint(p, node))) return { points, action: 'duplicate' };
  if (points.length >= opts.max) return { points, action: 'full' };
  return { points: [...points, node], action: 'added' };
}
