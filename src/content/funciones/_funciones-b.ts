/**
 * Utilidades compartidas por los temas leer-graficas, crecimiento-extremos y tasa-cambio-promedio
 * de la unidad «funciones» (no es un tema): gráficas por partes con vértices en la cuadrícula,
 * lectura exacta de valores, dominio, rango y curvas con extremos en puntos enteros.
 */
import { Frac, ex, fmt, graph } from '@/content/kit';
import type { ColorName, GraphFn, GraphPoint, GraphSpec, Rng } from '@/core/types';

/* -------------------------------------------------------------------------- */
/*  Gráficas por partes (poligonales)                                          */
/* -------------------------------------------------------------------------- */

/** Una pieza continua: vértices con coordenadas enteras y extremos abiertos o cerrados. */
export interface Comp {
  vs: [number, number][];
  openL: boolean;
  openR: boolean;
}
/** Una función por partes: una o más piezas separadas por huecos en el eje x. */
export type Shape = Comp[];

export const WIN_X: [number, number] = [-7, 7];
export const WIN_Y: [number, number] = [-6, 6];

/** Recta por dos vértices, en sintaxis del motor. */
export function segExpr(x0: number, y0: number, x1: number, y1: number, v = 'x'): string {
  if (y0 === y1) return `${y0}`;
  return `(${y1 - y0})/(${x1 - x0})*(${v} - (${x0})) + (${y0})`;
}

/** Fórmula (en la variable `v`) del tramo recto que contiene a x = a; null si a no está en el dominio. */
export function segmentFormula(shape: Shape, a: number, v: string): string | null {
  for (const c of shape) {
    for (let i = 0; i < c.vs.length - 1; i++) {
      const [x0, y0] = c.vs[i];
      const [x1, y1] = c.vs[i + 1];
      if (a >= x0 && a <= x1) return segExpr(x0, y0, x1, y1, v);
    }
  }
  return null;
}

export function shapeFns(shape: Shape, color: ColorName = 'azul'): GraphFn[] {
  const out: GraphFn[] = [];
  for (const c of shape) {
    for (let i = 0; i < c.vs.length - 1; i++) {
      const [x0, y0] = c.vs[i];
      const [x1, y1] = c.vs[i + 1];
      out.push({ expr: segExpr(x0, y0, x1, y1), color, domain: [x0, x1] });
    }
  }
  return out;
}

/** Puntos en los vértices (huecos en los extremos abiertos). */
export function shapePoints(shape: Shape, color: ColorName = 'azul'): GraphPoint[] {
  const out: GraphPoint[] = [];
  for (const c of shape) {
    const n = c.vs.length;
    c.vs.forEach(([x, y], i) => {
      const open = (i === 0 && c.openL) || (i === n - 1 && c.openR);
      out.push(open ? { x, y, color, open: true } : { x, y, color });
    });
  }
  return out;
}

function inDomain(shape: Shape, a: number): boolean {
  for (const c of shape) {
    const n = c.vs.length;
    const xa = c.vs[0][0];
    const xb = c.vs[n - 1][0];
    if (a < xa || a > xb) continue;
    if (a === xa && c.openL) continue;
    if (a === xb && c.openR) continue;
    return true;
  }
  return false;
}

/** f(a) exacto, o null si a no está en el dominio. */
export function valueAt(shape: Shape, a: number): Frac | null {
  if (!inDomain(shape, a)) return null;
  for (const c of shape) {
    for (let i = 0; i < c.vs.length - 1; i++) {
      const [x0, y0] = c.vs[i];
      const [x1, y1] = c.vs[i + 1];
      if (a >= x0 && a <= x1) return Frac.of(y0).add(Frac.of((y1 - y0) * (a - x0), x1 - x0));
    }
  }
  return null;
}

/** Soluciones de f(x) = c (ordenadas); null si hay un tramo horizontal justo en c. */
export function solveEq(shape: Shape, c: number): Frac[] | null {
  const out: Frac[] = [];
  for (const comp of shape) {
    for (let i = 0; i < comp.vs.length - 1; i++) {
      const [x0, y0] = comp.vs[i];
      const [x1, y1] = comp.vs[i + 1];
      if (y0 === y1) {
        if (y0 === c) return null;
        continue;
      }
      const t = Frac.of(c - y0, y1 - y0);
      if (t.cmp(0) < 0 || t.cmp(1) > 0) continue;
      const x = Frac.of(x0).add(t.mul(x1 - x0));
      if (!inDomain(shape, x.toNumber())) continue;
      if (!out.some((o) => o.equals(x))) out.push(x);
    }
  }
  return out.sort((p, q) => p.cmp(q));
}

/** Intervalo con extremos abiertos o cerrados. */
export interface Iv {
  lo: number;
  hi: number;
  cl: boolean;
  ch: boolean;
}

export function mergeIv(list: Iv[]): Iv[] {
  const s = [...list].sort((p, q) => p.lo - q.lo || Number(q.cl) - Number(p.cl));
  const out: Iv[] = [];
  for (const iv of s) {
    const last = out[out.length - 1];
    if (last && (iv.lo < last.hi || (iv.lo === last.hi && (iv.cl || last.ch)))) {
      if (iv.hi > last.hi) {
        last.hi = iv.hi;
        last.ch = iv.ch;
      } else if (iv.hi === last.hi) last.ch = last.ch || iv.ch;
    } else out.push({ ...iv });
  }
  return out;
}

export const ivEx = (list: Iv[]): string =>
  list.map((v) => (v.lo === v.hi ? `{${v.lo}}` : ex.interval(v.lo, v.hi, v.cl, v.ch))).join(' U ');
export const ivTex = (list: Iv[]): string =>
  list.map((v) => (v.lo === v.hi ? fmt.set([v.lo]) : fmt.interval(v.lo, v.hi, v.cl, v.ch))).join(' \\cup ');

export function domainIv(shape: Shape): Iv[] {
  return mergeIv(
    shape.map((c) => ({ lo: c.vs[0][0], hi: c.vs[c.vs.length - 1][0], cl: !c.openL, ch: !c.openR })),
  );
}

function compRange(c: Comp): Iv {
  const n = c.vs.length;
  const ys = c.vs.map((v) => v[1]);
  const lo = Math.min(...ys);
  const hi = Math.max(...ys);
  const attained = (v: number): boolean => {
    for (let i = 0; i < n; i++) {
      if (c.vs[i][1] !== v) continue;
      if ((i === 0 && c.openL) || (i === n - 1 && c.openR)) continue;
      return true;
    }
    for (let i = 0; i < n - 1; i++) if (c.vs[i][1] === v && c.vs[i + 1][1] === v) return true;
    return false;
  };
  return { lo, hi, cl: attained(lo), ch: attained(hi) };
}

export function rangeIv(shape: Shape): Iv[] {
  return mergeIv(shape.map(compRange));
}

/** Una pieza al azar con `nSeg` tramos rectos. */
export function randComp(
  rng: Rng,
  xlo: number,
  xhi: number,
  nSeg: number,
  ylo: number,
  yhi: number,
  opts: { open?: boolean; flat?: boolean; spread?: number } = {},
): Comp {
  const spread = opts.spread ?? 3;
  for (let t = 0; t < 300; t++) {
    const xs = rng.distinctInts(nSeg + 1, xlo, xhi).sort((a, b) => a - b);
    const ys = xs.map(() => rng.int(ylo, yhi));
    let flats = 0;
    for (let i = 0; i < nSeg; i++) if (ys[i] === ys[i + 1]) flats++;
    if (flats > (opts.flat ? 1 : 0)) continue;
    if (Math.max(...ys) - Math.min(...ys) < spread) continue;
    return {
      vs: xs.map((x, i) => [x, ys[i]] as [number, number]),
      openL: !!opts.open && rng.bool(0.5),
      openR: !!opts.open && rng.bool(0.5),
    };
  }
  return { vs: [[xlo, ylo], [Math.floor((xlo + xhi) / 2), yhi], [xhi, ylo]], openL: false, openR: false };
}

/* -------------------------------------------------------------------------- */
/*  Ventanas y figuras                                                         */
/* -------------------------------------------------------------------------- */

/** Ventana vertical entera que contiene todos los valores, con margen. */
export function niceY(ys: number[], pad = 1): [number, number] {
  let lo = Math.floor(Math.min(...ys)) - pad;
  let hi = Math.ceil(Math.max(...ys)) + pad;
  if (hi - lo < 6) {
    const extra = 6 - (hi - lo);
    lo -= Math.floor(extra / 2);
    hi += Math.ceil(extra / 2);
  }
  return [lo, hi];
}

/** Gráfica estándar de una función por partes. */
export function shapeGraph(shape: Shape, alt: string, extra: Partial<Omit<GraphSpec, 'type'>> = {}): GraphSpec {
  const { fns, points, ...rest } = extra;
  return graph({
    x: WIN_X,
    y: WIN_Y,
    fns: [...shapeFns(shape), ...(fns ?? [])],
    points: [...shapePoints(shape), ...(points ?? [])],
    alt,
    ...rest,
  });
}

/** Texto «x = a» o «x = a y x = b» para las soluciones de una ecuación. */
export function listTex(vals: Frac[]): string {
  return fmt.list(vals.map((v) => fmt.num(v)));
}

/* -------------------------------------------------------------------------- */
/*  Curvas con tramos monótonos conocidos (crecimiento y extremos)             */
/* -------------------------------------------------------------------------- */

/** Tramo en el que la función es estrictamente creciente (+1) o decreciente (−1). */
export interface Piece {
  lo: number;
  hi: number;
  dir: 1 | -1;
}
export interface Turn {
  x: number;
  y: number;
  type: 'max' | 'min';
}
export interface Curve {
  fns: GraphFn[];
  points: GraphPoint[];
  /** Puntos extra que marcan los extremos locales (solo en curvas suaves; en las poligonales ya están en `points`). */
  turnPts: GraphPoint[];
  pieces: Piece[];
  turns: Turn[];
  /** Vértices donde la gráfica cambia de inclinación sin cambiar de sentido. */
  bends: number[];
  /** Ventana vertical que contiene la curva. */
  y: [number, number];
  /** Extremos del dominio (la gráfica solo existe entre ellos). */
  ends: [number, number];
}

const dirWord = (d: 1 | -1): string => (d === 1 ? 'creciente' : 'decreciente');
export { dirWord };

/** Poligonal en zigzag con `nTurns` cambios de sentido (y, a veces, un vértice que NO cambia el sentido). */
export function zigzag(rng: Rng, nTurns: number, bendProb: number): Curve {
  for (let t = 0; t < 400; t++) {
    const n = nTurns + 2;
    const xs = rng.distinctInts(n, -6, 6).sort((a, b) => a - b);
    let dir: 1 | -1 = rng.bool() ? 1 : -1;
    const ys = [rng.int(-4, 4)];
    let ok = true;
    const dirs: (1 | -1)[] = [];
    for (let i = 0; i < n - 1; i++) {
      const y = ys[i] + dir * rng.int(2, 5);
      if (y < -5 || y > 5) {
        ok = false;
        break;
      }
      ys.push(y);
      dirs.push(dir);
      dir = (dir === 1 ? -1 : 1) as 1 | -1;
    }
    if (!ok) continue;
    const pieces: Piece[] = [];
    const turns: Turn[] = [];
    const bends: number[] = [];
    const vs: [number, number][] = [];
    for (let i = 0; i < n - 1; i++) {
      pieces.push({ lo: xs[i], hi: xs[i + 1], dir: dirs[i] });
      vs.push([xs[i], ys[i]]);
      // vértice intermedio que no cambia el sentido
      const gap = xs[i + 1] - xs[i];
      const dy = ys[i + 1] - ys[i];
      if (gap >= 2 && Math.abs(dy) >= 2 && rng.bool(bendProb)) {
        // El vértice debe cambiar de verdad la inclinación (no quedar alineado con sus vecinos).
        for (let q = 0; q < 30; q++) {
          const bx = xs[i] + rng.int(1, gap - 1);
          const by = ys[i] + rng.int(1, Math.abs(dy) - 1) * dirs[i];
          if ((by - ys[i]) * (xs[i + 1] - bx) === (ys[i + 1] - by) * (bx - xs[i])) continue;
          vs.push([bx, by]);
          bends.push(bx);
          break;
        }
      }
    }
    vs.push([xs[n - 1], ys[n - 1]]);
    for (let i = 1; i < n - 1; i++) turns.push({ x: xs[i], y: ys[i], type: dirs[i - 1] === 1 ? 'max' : 'min' });
    const shape: Shape = [{ vs, openL: false, openR: false }];
    return {
      fns: shapeFns(shape),
      points: shapePoints(shape),
      turnPts: [],
      pieces,
      turns,
      bends,
      y: niceY(ys),
      ends: [xs[0], xs[n - 1]],
    };
  }
  throw new Error('zigzag: no se pudo generar la curva');
}

/** Cúbica con un máximo local y un mínimo local en puntos enteros. */
export function cubicCurve(rng: Rng): Curve {
  let p = 0;
  let q = 2;
  let m = 0;
  let M = 3;
  for (let t = 0; t < 200; t++) {
    p = rng.int(-3, 3);
    q = rng.int(-3, 3);
    if (Math.abs(p - q) < 2 || Math.abs(p - q) > 4) continue;
    break;
  }
  m = rng.int(-3, 0);
  M = m + rng.int(2, 4);
  // u = (x - q)/(p - q): f(q) = m (mínimo), f(p) = M (máximo)
  const num = (v: number): string => `(${v})`;
  const u = `((x - ${num(q)})/(${p - q}))`;
  const expr = `${num(m)} + (${M - m})*(3*${u}^2 - 2*${u}^3)`;
  const f = (x: number): number => {
    const uu = (x - q) / (p - q);
    return m + (M - m) * (3 * uu * uu - 2 * uu * uu * uu);
  };
  const a = Math.min(p, q) - 1;
  const b = Math.max(p, q) + 1;
  const lo = Math.min(p, q);
  const hi = Math.max(p, q);
  // dirección entre los extremos: sube si el mínimo está a la izquierda
  const mid: 1 | -1 = q < p ? 1 : -1;
  const pieces: Piece[] = [
    { lo: a, hi: lo, dir: (-mid) as 1 | -1 },
    { lo, hi, dir: mid },
    { lo: hi, hi: b, dir: (-mid) as 1 | -1 },
  ];
  const ys: number[] = [];
  for (let i = 0; i <= 60; i++) ys.push(f(a + ((b - a) * i) / 60));
  return {
    fns: [{ expr, color: 'azul', domain: [a, b] }],
    points: [
      { x: a, y: f(a), color: 'azul' },
      { x: b, y: f(b), color: 'azul' },
    ],
    turnPts: [
      { x: p, y: M, color: 'azul' },
      { x: q, y: m, color: 'azul' },
    ],
    pieces,
    turns: [
      { x: p, y: M, type: 'max' },
      { x: q, y: m, type: 'min' },
    ].sort((s, t) => s.x - t.x) as Turn[],
    bends: [],
    y: niceY(ys),
    ends: [a, b],
  };
}

/** Parábola s(x − h)² + k con vértice entero. */
export function parabCurve(rng: Rng): Curve {
  const s = rng.pick([1, -1, 2, -2]);
  const w = Math.abs(s) === 1 ? 3 : 2;
  const h = rng.int(-2, 2);
  const k = rng.int(-3, 3);
  const f = (x: number): number => s * (x - h) * (x - h) + k;
  const expr = `(${s})*(x - (${h}))^2 + (${k})`;
  const ys = [f(h - w), f(h), f(h + w)];
  const type: 'max' | 'min' = s > 0 ? 'min' : 'max';
  return {
    fns: [{ expr, color: 'azul', domain: [h - w, h + w] }],
    points: [
      { x: h - w, y: f(h - w), color: 'azul' },
      { x: h + w, y: f(h + w), color: 'azul' },
    ],
    turnPts: [{ x: h, y: k, color: 'azul' }],
    pieces: [
      { lo: h - w, hi: h, dir: s > 0 ? -1 : 1 },
      { lo: h, hi: h + w, dir: s > 0 ? 1 : -1 },
    ],
    turns: [{ x: h, y: k, type }],
    bends: [],
    y: niceY(ys),
    ends: [h - w, h + w],
  };
}

/** ¿La función es estrictamente creciente (dir = 1) o decreciente (dir = −1) en todo (a, b)? */
export function monotoneOn(c: Curve, a: number, b: number, dir: 1 | -1): boolean {
  return c.pieces.some((p) => p.dir === dir && p.lo <= a && b <= p.hi);
}

/** Unión de los intervalos abiertos de los tramos con la dirección dada. */
export function pieceIntervals(c: Curve, dir: 1 | -1): { ex: string; tex: string } {
  const ivs: Iv[] = c.pieces.filter((p) => p.dir === dir).map((p) => ({ lo: p.lo, hi: p.hi, cl: false, ch: false }));
  return { ex: ivEx(ivs), tex: ivTex(ivs) };
}

/** Gráfica de una curva. */
export function curveGraph(c: Curve, alt: string, extra: Partial<Omit<GraphSpec, 'type'>> = {}): GraphSpec {
  return graph({ x: WIN_X, y: c.y, fns: c.fns, points: c.points, alt, ...extra });
}
