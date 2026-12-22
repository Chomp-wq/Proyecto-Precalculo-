/**
 * Utilidades compartidas por los temas concepto-edo, campos-direccionales, euler y separables.
 */
import { Frac, ex, fmt, r, diff, toExpr, evaluate } from '@/content/kit';
import type { Rng } from '@/core/types';

/* -------------------------------------------------------------------------- */
/*  Lados derechos f(x, y) de  y' = f(x, y)                                     */
/* -------------------------------------------------------------------------- */

export interface Rhs {
  /** LaTeX del lado derecho. */
  tex: string;
  /** Sintaxis del motor. */
  expr: string;
  /** Evaluación exacta. */
  f: (x: Frac, y: Frac) => Frac;
  /** LaTeX con x e y sustituidas por textos ya entre paréntesis si hace falta (`fmt.paren`). */
  at: (xs: string, ys: string) => string;
}

/** a·x + b·y + c, sustituyendo xs e ys. */
function atLin(a: number, b: number, c: number, xs: string, ys: string): string {
  let out = '';
  for (const [co, v] of [[a, xs], [b, ys]] as [number, string][]) {
    if (co === 0) continue;
    const abs = Math.abs(co);
    const piece = abs === 1 ? v : r`${abs} \cdot ${v}`;
    out += out === '' ? (co < 0 && piece !== '0' ? `-${piece}` : piece) : ` ${co < 0 ? '-' : '+'} ${piece}`;
  }
  if (c !== 0) out += ` ${c < 0 ? '-' : '+'} ${Math.abs(c)}`;
  return out;
}

/** a·x + b·y + c */
export function linRhs(a: number, b: number, c = 0): Rhs {
  return {
    tex: fmt.terms([[a, 'x'], [b, 'y'], [c, '']]),
    expr: ex.terms([[a, 'x'], [b, 'y'], [c, '']]),
    f: (x, y) => x.mul(a).add(y.mul(b)).add(c),
    at: (xs, ys) => atLin(a, b, c, xs, ys),
  };
}

const RAW: Rhs[] = [
  { tex: 'xy', expr: 'x*y', f: (x, y) => x.mul(y), at: (xs, ys) => r`${xs} \cdot ${ys}` },
  { tex: 'x^{2} - y', expr: 'x^2 - y', f: (x, y) => x.mul(x).sub(y), at: (xs, ys) => `${xs}^{2} - ${ys}` },
  { tex: 'y - x^{2}', expr: 'y - x^2', f: (x, y) => y.sub(x.mul(x)), at: (xs, ys) => `${ys} - ${xs}^{2}` },
  { tex: 'xy - y', expr: 'x*y - y', f: (x, y) => x.mul(y).sub(y), at: (xs, ys) => r`${xs} \cdot ${ys} - ${ys}` },
  { tex: 'xy + 1', expr: 'x*y + 1', f: (x, y) => x.mul(y).add(1), at: (xs, ys) => r`${xs} \cdot ${ys} + 1` },
  { tex: '2xy - x', expr: '2x*y - x', f: (x, y) => x.mul(y).mul(2).sub(x), at: (xs, ys) => r`2 \cdot ${xs} \cdot ${ys} - ${xs}` },
];
const RAW_Y2: Rhs[] = [
  { tex: 'x + y^{2}', expr: 'x + y^2', f: (x, y) => x.add(y.mul(y)), at: (xs, ys) => `${xs} + ${ys}^{2}` },
  { tex: 'y^{2} - x', expr: 'y^2 - x', f: (x, y) => y.mul(y).sub(x), at: (xs, ys) => `${ys}^{2} - ${xs}` },
  { tex: 'x^{2} + y^{2}', expr: 'x^2 + y^2', f: (x, y) => x.mul(x).add(y.mul(y)), at: (xs, ys) => `${xs}^{2} + ${ys}^{2}` },
];

/**
 * Pendientes «de libro» que dependen de x y de y. Con `allowY2` se incluyen las que tienen y².
 * (Para Euler se usan sin y², así los números no crecen sin control.)
 */
export function rhsPool(level: 1 | 2 | 3, allowY2 = true): Rhs[] {
  const out: Rhs[] = [];
  if (level === 1) {
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [2, 1], [2, -1], [1, 2], [-2, 1], [1, -2], [3, -1]]) out.push(linRhs(a, b));
    return out;
  }
  for (const a of [1, 2, 3, -1, -2]) for (const b of [1, -1, 2, -2]) out.push(linRhs(a, b));
  out.push(RAW[0], RAW[1], RAW[2]);
  if (allowY2) out.push(RAW_Y2[0], RAW_Y2[1]);
  if (level === 3) {
    out.push(RAW[3], RAW[4], RAW[5], linRhs(2, -3), linRhs(-1, 2, 1), linRhs(1, 1, -2));
    if (allowY2) out.push(RAW_Y2[2]);
  }
  return out;
}

/** Elige una f(x, y) del nivel dado. */
export function pickRhs(rng: Rng, level: 1 | 2 | 3, allowY2 = true): Rhs {
  return rng.pick(rhsPool(level, allowY2));
}

/* -------------------------------------------------------------------------- */
/*  Comprobación numérica independiente de soluciones de EDO                    */
/* -------------------------------------------------------------------------- */

/** Renombra y, y1, y2 (que el evaluador podría leer como productos) a u, v, w. */
export function toWork(s: string): string {
  return s.replace(/\by2\b/g, '(w)').replace(/\by1\b/g, '(v)').replace(/\by\b/g, '(u)');
}

/**
 * Residuo de una EDO en una función dada: sustituye y, y1 (y′) y y2 (y″) en `residual`.
 * Devuelve el máximo |residuo| en varios puntos `xs` (NaN si no se pudo evaluar).
 */
export function maxResidual(residual: string, fExpr: string, xs: number[]): number {
  const d1 = toExpr(diff(fExpr, 'x'));
  const d2 = toExpr(diff(d1, 'x'));
  let worst = 0;
  for (const x of xs) {
    const scope = { x, u: evaluate(fExpr, { x }), v: evaluate(d1, { x }), w: evaluate(d2, { x }) };
    const v = Math.abs(evaluate(toWork(residual), scope));
    if (!Number.isFinite(v)) return NaN;
    worst = Math.max(worst, v);
  }
  return worst;
}

/** `true` si `fExpr` satisface la EDO `residual = 0` en todos los puntos. */
export function solves(residual: string, fExpr: string, xs: number[] = [0.5, 1, 1.5, 2, 2.5]): boolean {
  const m = maxResidual(residual, fExpr, xs);
  return Number.isFinite(m) && m < 1e-7;
}

/** Valor de f(x) (sintaxis del motor) en un punto. */
export function valueAt(fExpr: string, x: number): number {
  return evaluate(fExpr, { x });
}

/** `e^{k x}` en LaTeX con exponente limpio. */
export function expTex(k: Frac | number, v = 'x'): string {
  const kf = k instanceof Frac ? k : Frac.of(k);
  if (kf.equals(1)) return `e^{${v}}`;
  if (kf.equals(-1)) return `e^{-${v}}`;
  if (kf.isInt()) return `e^{${kf.n}${v}}`;
  return `e^{${kf.toLatex()}${v}}`;
}

/** `e^(k x)` en sintaxis del motor. */
export function expEx(k: Frac | number, v = 'x'): string {
  const kf = k instanceof Frac ? k : Frac.of(k);
  if (kf.equals(1)) return `e^${v}`;
  if (kf.equals(-1)) return `e^(-${v})`;
  if (kf.isInt()) return `e^(${kf.n}${v})`;
  return `e^((${kf.toExpr()})${v})`;
}

