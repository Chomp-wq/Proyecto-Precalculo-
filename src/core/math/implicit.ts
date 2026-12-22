/* Equivalencia de ecuaciones implícitas por conjunto solución: raíces sobre rectas al azar. */
import type { Node } from './ast';
import { closeEnough, makeRng, samplePoints } from './equiv';
import { compile, variables } from './evaluate';

type Fn = (...v: number[]) => number;

const LINES = 28;
const GRID = 600;
const SPAN = 10;

/** Raíces y polos de g en [lo, hi]: cambios de signo, mínimos de |g| que tocan el cero (raíces dobles) y saltos con polo. */
export function scanRoots(g: (t: number) => number, lo: number, hi: number, grid: number, offset = 0): { roots: number[]; poles: number[] } {
  const GRID = grid;
  const h = (hi - lo) / GRID;
  const ts: number[] = [];
  const vs: number[] = [];
  for (let i = 0; i <= GRID; i++) {
    const t = lo + offset + i * h;
    ts.push(t);
    vs.push(g(t));
  }
  const roots: number[] = [];
  const poles: number[] = [];
  for (let i = 0; i < GRID; i++) {
    const a = vs[i]!;
    const b = vs[i + 1]!;
    if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
    if (a === 0) { roots.push(ts[i]!); continue; }
    if (a * b < 0) {
      let lo = ts[i]!;
      let hi = ts[i + 1]!;
      let glo = a;
      for (let k = 0; k < 70; k++) {
        const mid = (lo + hi) / 2;
        const gm = g(mid);
        if (!Number.isFinite(gm)) break;
        if (gm * glo <= 0) hi = mid; else { lo = mid; glo = gm; }
      }
      const t = (lo + hi) / 2;
      const gt = g(t);
      // un polo (a/0) cambia de signo pero no se anula
      if (Number.isFinite(gt) && Math.abs(gt) <= 1e-3 * Math.max(Math.abs(a), Math.abs(b))) roots.push(t);
      else poles.push(t);
    }
  }
  // raíces dobles: mínimo local de |g| sin cambio de signo
  for (let i = 1; i < GRID; i++) {
    const p = vs[i - 1]!;
    const c = vs[i]!;
    const n = vs[i + 1]!;
    if (!Number.isFinite(p) || !Number.isFinite(c) || !Number.isFinite(n)) continue;
    if (p * c <= 0 || c * n <= 0) continue;
    if (!(Math.abs(c) <= Math.abs(p) && Math.abs(c) <= Math.abs(n))) continue;
    let lo = ts[i - 1]!;
    let hi = ts[i + 1]!;
    for (let k = 0; k < 90; k++) {
      const m1 = lo + (hi - lo) / 3;
      const m2 = hi - (hi - lo) / 3;
      if (Math.abs(g(m1)) < Math.abs(g(m2))) hi = m2; else lo = m1;
    }
    const t = (lo + hi) / 2;
    const gt = g(t);
    if (Number.isFinite(gt) && Math.abs(gt) <= 1e-9 * Math.max(Math.abs(p), Math.abs(c), Math.abs(n), 1e-300)) roots.push(t);
  }
  return { roots: roots.sort((x, y) => x - y), poles };
}

const findRoots = (g: (t: number) => number, offset: number): number[] => scanRoots(g, -SPAN, SPAN, GRID, offset).roots;

/**
 * ¿Las ecuaciones `fs = 0` y `fc = 0` (de `n ≥ 2` variables) tienen el mismo conjunto solución?
 * Se comparan las raíces de ambas sobre muchas rectas al azar; detecta también raíces dobles.
 */
export function sameSolutionSet(fs: Fn, fc: Fn, n: number): boolean {
  if (n < 2) return false;
  const rng = makeRng(99173);
  let informative = 0;
  for (let l = 0; l < LINES; l++) {
    const p = Array.from({ length: n }, () => (rng() * 2 - 1) * 4);
    const d = Array.from({ length: n }, () => rng() * 2 - 1);
    const norm = Math.hypot(...d) || 1;
    const dir = d.map((x) => x / norm);
    const at = (t: number): number[] => p.map((x, i) => x + t * dir[i]!);
    const offset = rng() * ((2 * SPAN) / GRID);
    const rc = findRoots((t) => fc(...at(t)), offset);
    const rs = findRoots((t) => fs(...at(t)), offset);
    if (rc.length !== rs.length) return false;
    for (let i = 0; i < rc.length; i++) if (Math.abs(rc[i]! - rs[i]!) > 1e-6 * (1 + Math.abs(rc[i]!))) return false;
    if (rc.length > 0) informative++;
  }
  return informative >= 4;
}

const ENOUGH = 40;

/** Agrega a `out` los puntos de `g = 0` que se obtienen al fijar las demás variables y despejar la de índice `at`. */
function solveAlong(g: Fn, vars: string[], at: number, domain: Record<string, [number, number]>, out: number[][]): void {
  const free = vars.filter((_, i) => i !== at);
  const [lo, hi] = domain[vars[at]!] ?? [-SPAN, SPAN];
  const h = (hi - lo) * 1e-6;
  for (const row of free.length === 0 ? [[]] : samplePoints(free, { domain }, 70)) {
    if (out.length >= ENOUGH) return;
    const p = [...row.slice(0, at), 0, ...row.slice(at)];
    const f = (t: number): number => {
      p[at] = t;
      return g(...p);
    };
    // Solo cruces de signo: en una raíz doble el punto no queda con precisión suficiente para comparar.
    for (const t of scanRoots(f, lo, hi, 160, (hi - lo) * 1.3e-4).roots) {
      if (f(t - h) * f(t + h) < 0) out.push([...p.slice(0, at), t, ...p.slice(at + 1)]);
    }
  }
}

/**
 * Puntos (en el orden de `vars`) de la curva o superficie `relation = 0`. Primero despeja `solveFor` dentro de
 * `domain`; si la curva casi no pasa por ahí, amplía el rango y despeja también las otras variables.
 */
export function pointsOnRelation(relation: Node, vars: string[], solveFor: string, domain: Record<string, [number, number]> = {}): number[][] {
  const at = vars.indexOf(solveFor);
  if (at < 0) return [];
  const g = compile(relation, vars);
  const out: number[][] = [];
  solveAlong(g, vars, at, domain, out);
  const wide = Object.fromEntries(vars.map((v) => [v, [-SPAN, SPAN] as [number, number]]));
  for (const i of [at, ...vars.keys()].filter((k, n, a) => a.indexOf(k) === n)) {
    if (out.length >= ENOUGH / 2) break;
    solveAlong(g, vars, i, wide, out);
  }
  return out;
}

const MIN_CURVE_POINTS = 8;

/** ¿Coinciden `s` y `e` en todos los puntos muestreados de `relation = 0`? Ante la duda (pocos puntos), no. */
export function equalOnRelation(
  s: Node,
  e: Node,
  relation: Node,
  opts: { vars?: string[]; solveFor?: string; domain?: Record<string, [number, number]> } = {},
): boolean {
  const vars = [...new Set([...variables(relation), ...variables(e), ...(opts.vars ?? [])])].sort();
  if (variables(s).some((v) => !vars.includes(v))) return false;
  const fs = compile(s, vars);
  const fe = compile(e, vars);
  let both = 0;
  let undef = 0;
  for (const p of pointsOnRelation(relation, vars, opts.solveFor ?? 'y', opts.domain)) {
    const ve = fe(...p);
    if (!Number.isFinite(ve) || Math.abs(ve) > 1e6) continue; // casi una tangente vertical: la comparación no es fiable
    const vs = fs(...p);
    if (!Number.isFinite(vs)) undef++;
    else if (closeEnough(vs, ve)) both++;
    else return false;
  }
  return both >= MIN_CURVE_POINTS && undef <= 0.3 * (both + undef);
}
