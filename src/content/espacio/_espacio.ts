/**
 * Utilidades compartidas por los temas de la unidad «espacio» (no es un tema).
 */
import { ex, fmt, gcd } from '@/content/kit';
import type { Rng } from '@/core/types';

/** Vector o punto de ℝ³. */
export type V3 = [number, number, number];

export const VARS3 = ['x', 'y', 'z'];
export const AXES = ['x', 'y', 'z'] as const;

export const vadd = (u: V3, v: V3): V3 => [u[0] + v[0], u[1] + v[1], u[2] + v[2]];
export const vsub = (u: V3, v: V3): V3 => [u[0] - v[0], u[1] - v[1], u[2] - v[2]];
export const vscale = (k: number, u: V3): V3 => [k * u[0], k * u[1], k * u[2]];
export const vdot = (u: V3, v: V3): number => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
export const vcross = (u: V3, v: V3): V3 => [
  u[1] * v[2] - u[2] * v[1] || 0,
  u[2] * v[0] - u[0] * v[2] || 0,
  u[0] * v[1] - u[1] * v[0] || 0,
];
export const vnorm2 = (u: V3): number => vdot(u, u);
export const vzero = (u: V3): boolean => u.every((c) => c === 0);
export const zeros = (u: V3): number => u.filter((c) => c === 0).length;

/** Divide entre el máximo común divisor de las componentes. */
export function vprimitive(u: V3): V3 {
  const g = gcd(gcd(u[0], u[1]), u[2]) || 1;
  return [u[0] / g || 0, u[1] / g || 0, u[2] / g || 0];
}

export const vecTex = (u: V3): string => fmt.vec(...u);
export const ptTex = (p: V3): string => fmt.point(...p);

/** Vector de componentes enteras en [lo, hi] con a lo más `maxZeros` ceros (nunca nulo). */
export function randVec(rng: Rng, lo: number, hi: number, maxZeros = 0): V3 {
  for (let i = 0; i < 100; i++) {
    const v: V3 = [rng.int(lo, hi), rng.int(lo, hi), rng.int(lo, hi)];
    if (!vzero(v) && zeros(v) <= maxZeros) return v;
  }
  return [1, 2, 1];
}

/** `ax + by + cz` en LaTeX. */
export const lhsTex = (n: V3): string => fmt.terms([[n[0], 'x'], [n[1], 'y'], [n[2], 'z']]);
/** `ax + by + cz = d` en LaTeX. */
export const planeTex = (n: V3, d: number): string => `${lhsTex(n)} = ${d}`;
/** `ax + by + cz` en sintaxis del motor. */
export const lhsExpr = (n: V3): string => ex.terms([[n[0], 'x'], [n[1], 'y'], [n[2], 'z']]);

/** `p + vt` en LaTeX. */
export const compTex = (p: number, v: number): string => fmt.terms([[p, ''], [v, 't']]);
/** `p + vt` en sintaxis del motor. */
export const compExpr = (p: number, v: number): string => ex.terms([[p, ''], [v, 't']]);

/** Ecuaciones paramétricas en un bloque `cases`. */
export function paramTex(P: V3, v: V3): string {
  const line = (i: number): string => `${AXES[i]} = ${compTex(P[i], v[i])}`;
  return String.raw`\begin{cases} ${line(0)} \\ ${line(1)} \\ ${line(2)} \end{cases}`;
}

/** Suma de productos `a·x + b·y + c·z` mostrando cada factor. */
export const dotTex = (u: V3, v: V3): string =>
  [0, 1, 2].map((i) => String.raw`${fmt.paren(u[i])}\cdot ${fmt.paren(v[i])}`).join(' + ');

/** `a^2 + b^2 + c^2` con los negativos entre paréntesis. */
export const squaresTex = (u: V3): string => u.map((c) => `${fmt.paren(c)}^{2}`).join(' + ');

/** Vectores de magnitud entera: [componentes, magnitud]. */
export const INT_NORMS: [V3, number][] = [
  [[1, 2, 2], 3],
  [[2, 3, 6], 7],
  [[3, 4, 0], 5],
  [[1, 4, 8], 9],
  [[4, 4, 7], 9],
  [[2, 6, 9], 11],
];

/** Un vector de magnitud entera con componentes permutadas y signos al azar. */
export function intNormVec(rng: Rng, pool: [V3, number][] = INT_NORMS): [V3, number] {
  const [base, m] = rng.pick(pool);
  const p = rng.shuffle(base);
  return [[p[0] * rng.sign() || 0, p[1] * rng.sign() || 0, p[2] * rng.sign() || 0], m];
}
