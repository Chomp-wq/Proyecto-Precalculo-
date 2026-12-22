/* Cálculo numérico de varias variables y series: derivadas parciales, integrales iteradas, sumas. */
import type { Node } from './ast';
import { compile } from './evaluate';
import { nDeriv, nIntegrate, quadTol } from './numeric';
import { toNode } from './parser';
import { diff } from './simplify';

type Fn = (...v: number[]) => number;

/**
 * Derivada parcial (orden ≤ 3, mixtas) en un punto.
 * `f` puede ser una expresión (se deriva simbólicamente, con respaldo numérico) o una función de los valores en el orden de `vars`.
 * `wrt` lista las variables de derivación, p. ej. `['x', 'y', 'y']` para ∂³f/∂x∂y².
 */
export function nPartial(
  f: string | Node | Fn,
  vars: string[],
  point: number[] | Record<string, number>,
  wrt: string[],
): number {
  const pt = Array.isArray(point) ? point : vars.map((v) => (point as Record<string, number>)[v] ?? NaN);
  if (wrt.length === 0) {
    const g = typeof f === 'function' ? f : compile(toNode(f), vars);
    return g(...pt);
  }
  if (wrt.length > 3 || wrt.some((w) => !vars.includes(w))) return NaN;
  if (typeof f !== 'function') {
    try {
      let node = toNode(f);
      for (const w of wrt) node = diff(node, w);
      const v = compile(node, vars)(...pt);
      if (Number.isFinite(v)) return v;
    } catch {
      /* respaldo numérico */
    }
  }
  const g: Fn = typeof f === 'function' ? f : compile(toNode(f), vars);
  const rec = (order: string[], at: number[]): number => {
    if (order.length === 0) return g(...at);
    const [first, ...rest] = order;
    const i = vars.indexOf(first!);
    return nDeriv((t) => {
      const p = at.slice();
      p[i] = t;
      return rec(rest, p);
    }, at[i]!, 1);
  };
  return rec(wrt, pt);
}

export type Bound = number | ((...outer: number[]) => number);

/**
 * Integral iterada. `limits[i]` son los límites de la variable i (la 0 es la INTERIOR); pueden ser funciones
 * de las variables exteriores (i+1, …, n−1, en ese orden). `f` recibe los valores en el orden de las variables.
 * @example ∫₀¹∫₀^x f dy dx → nMultiIntegral((y, x) => f, [[0, (x) => x], [0, 1]])
 */
export function nMultiIntegral(f: Fn, limits: [Bound, Bound][]): number {
  const n = limits.length;
  if (n === 0) return NaN;
  const old = quadTol.rel;
  quadTol.rel = 1e-9;
  try {
    const rec = (i: number, outer: number[]): number => {
      const lo = typeof limits[i]![0] === 'number' ? (limits[i]![0] as number) : (limits[i]![0] as (...o: number[]) => number)(...outer);
      const hi = typeof limits[i]![1] === 'number' ? (limits[i]![1] as number) : (limits[i]![1] as (...o: number[]) => number)(...outer);
      if (Number.isNaN(lo) || Number.isNaN(hi)) return NaN;
      if (i === 0) return nIntegrate((x) => f(x, ...outer), lo, hi);
      return nIntegrate((x) => rec(i - 1, [x, ...outer]), lo, hi);
    };
    return rec(n - 1, []);
  } finally {
    quadTol.rel = old;
  }
}


/**
 * Suma Σ term(n) para n = from…to (`to` puede ser `Infinity`), con aceleración para series lentas
 * (Euler–Maclaurin con cola integral) y alternantes (promedios repetidos). `NaN` si diverge.
 */
export function nSum(term: (n: number) => number, from: number, to: number): number {
  if (!Number.isFinite(from) || Number.isNaN(to)) return NaN;
  if (Number.isFinite(to)) {
    let s = 0;
    for (let n = from; n <= to; n++) {
      const t = term(n);
      if (!Number.isFinite(t)) return NaN;
      s += t;
    }
    return s;
  }
  if (to === -Infinity) return NaN;
  // 1. suma directa mientras los términos decaen rápido
  let s = 0;
  const MAXD = 4000;
  const partial: number[] = [];
  let n = from;
  let tiny = 0;
  for (let k = 0; k < MAXD; k++, n++) {
    const t = term(n);
    if (!Number.isFinite(t)) return NaN;
    s += t;
    partial.push(s);
    if (Math.abs(t) <= 1e-17 * Math.max(1, Math.abs(s))) {
      if (++tiny >= 3) return s;
    } else tiny = 0;
  }
  // 2. no decae rápido: ¿tiende a 0?
  const tailT = Math.abs(term(n));
  if (!(tailT < 1e-2)) return NaN;
  // 2a. alternante: promedios repetidos de las sumas parciales
  let alt = true;
  for (let k = 0; k < 8; k++) if (!(term(n + k) * term(n + k + 1) < 0)) alt = false;
  if (alt) {
    let cur = partial.slice(-80);
    for (let it = 0; it < 60 && cur.length > 2; it++) cur = cur.slice(1).map((x, i) => (x + cur[i]!) / 2);
    return cur[cur.length - 1]!;
  }
  // 2b. positiva y lenta: Euler–Maclaurin con la cola integral desde N
  const N = from + 60;
  let head = 0;
  for (let m = from; m < N; m++) head += term(m);
  const tail = nIntegrate((x) => term(x), N, Infinity);
  if (!Number.isFinite(tail)) return NaN;
  const h = 1e-3 * Math.max(1, N);
  const d1 = (term(N + h) - term(N - h)) / (2 * h);
  const d3 = (term(N + 2 * h) - 2 * term(N + h) + 2 * term(N - h) - term(N - 2 * h)) / (2 * h * h * h);
  return head + tail + term(N) / 2 - d1 / 12 + d3 / 720;
}

