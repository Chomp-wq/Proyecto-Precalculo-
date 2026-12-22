/* Equivalencia de ecuaciones implícitas por conjunto solución: raíces sobre rectas al azar. */
import { makeRng } from './equiv';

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
