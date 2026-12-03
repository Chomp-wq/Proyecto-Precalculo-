/**
 * Utilidades compartidas por los temas 3D de la unidad «vectores» (no es un tema).
 */
import { ans, ex, fmt, gcd, isPerfectSquare } from '@/content/kit';
import type { NumberAnswer, Rng } from '@/core/types';

/** Vector o punto de ℝ³. */
export type V3 = [number, number, number];

export const VARS3 = ['x', 'y', 'z'];

export const vadd = (u: V3, v: V3): V3 => [u[0] + v[0], u[1] + v[1], u[2] + v[2]];
export const vsub = (u: V3, v: V3): V3 => [u[0] - v[0], u[1] - v[1], u[2] - v[2]];
export const vscale = (k: number, u: V3): V3 => [k * u[0], k * u[1], k * u[2]];
export const vdot = (u: V3, v: V3): number => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
export const vcross = (u: V3, v: V3): V3 => [
  u[1] * v[2] - u[2] * v[1],
  u[2] * v[0] - u[0] * v[2],
  u[0] * v[1] - u[1] * v[0],
];
/** Magnitud al cuadrado. */
export const vnorm2 = (u: V3): number => vdot(u, u);
export const vgcd = (u: V3): number => gcd(gcd(u[0], u[1]), u[2]);
export const vzero = (u: V3): boolean => u[0] === 0 && u[1] === 0 && u[2] === 0;
export const vcopy = (u: V3): V3 => [u[0], u[1], u[2]];

/** `\langle a, b, c \rangle` */
export const vecTex = (u: V3): string => fmt.vec(...u);
/** `(a, b, c)` */
export const ptTex = (p: V3): string => fmt.point(...p);

/** Vector de componentes enteras en [lo, hi]; con `nz` ninguna componente es 0. */
export function randV3(rng: Rng, lo: number, hi: number, nz = false): V3 {
  const pick = (): number => (nz ? rng.intNZ(lo, hi) : rng.int(lo, hi));
  return [pick(), pick(), pick()];
}

/** Longitud √n como respuesta: entero si n es cuadrado perfecto; si no, radical simplificado. */
export function lengthAnswer(n: number): NumberAnswer {
  return isPerfectSquare(n) ? ans.num(Math.sqrt(n)) : ans.exact(ex.sqrt(n));
}

/** `√n` simplificada en LaTeX (entero si n es cuadrado perfecto). */
export const lengthTex = (n: number): string => fmt.sqrt(n);

/** `\sqrt{n}` sin simplificar (para mostrar la raíz antes de simplificar); entero si n es cuadrado perfecto. */
export const rawRoot = (n: number): string => (isPerfectSquare(n) ? `${Math.sqrt(n)}` : String.raw`\sqrt{${n}}`);

/** `(x - h)^{2}` o `x^{2}` cuando h = 0 (LaTeX). */
export function shiftSqTex(v: string, h: number): string {
  return h === 0 ? `${v}^{2}` : `(${fmt.terms([[1, v], [-h, '']])})^{2}`;
}

/** `(x - h)^2` o `x^2` cuando h = 0 (sintaxis del motor). */
export function shiftSqExpr(v: string, h: number): string {
  return h === 0 ? `${v}^2` : `(${ex.terms([[1, v], [-h, '']])})^2`;
}

/** Lado izquierdo de la ecuación de una esfera con centro c, en LaTeX. */
export function sphereLhsTex(c: V3): string {
  return `${shiftSqTex('x', c[0])} + ${shiftSqTex('y', c[1])} + ${shiftSqTex('z', c[2])}`;
}

/** Lado izquierdo de la ecuación de una esfera con centro c, en sintaxis del motor. */
export function sphereLhsExpr(c: V3): string {
  return `${shiftSqExpr('x', c[0])} + ${shiftSqExpr('y', c[1])} + ${shiftSqExpr('z', c[2])}`;
}

/** `ax + by + cz` (LaTeX), sin signos a mano. */
export const planeLhsTex = (n: V3): string => fmt.terms([[n[0], 'x'], [n[1], 'y'], [n[2], 'z']]);

/** `ax + by + cz` (sintaxis del motor). */
export const planeLhsExpr = (n: V3): string => ex.terms([[n[0], 'x'], [n[1], 'y'], [n[2], 'z']]);

/** «a unidad» / «n unidades». */
export const unidades = (n: number): string => (Math.abs(n) === 1 ? `${n} unidad` : `${n} unidades`);

/** Numerador `x - x0` en LaTeX (`x` si x0 = 0). */
export const shiftTex = (v: string, p: number): string => fmt.terms([[1, v], [-p, '']]);

/** Ecuaciones paramétricas de la recta por P con dirección v, en LaTeX (bloque `cases`). */
export function paramLineTex(P: V3, v: V3): string {
  const line = (c: string, i: number): string => `${c} = ${fmt.terms([[P[i], ''], [v[i], 't']])}`;
  return String.raw`\begin{cases} ${line('x', 0)} \\ ${line('y', 1)} \\ ${line('z', 2)} \end{cases}`;
}

/** Ecuaciones simétricas de la recta por P con dirección v (componentes no nulas), en LaTeX. */
export function symLineTex(P: V3, v: V3): string {
  return (['x', 'y', 'z'] as const)
    .map((c, i) => fmt.fracRaw(shiftTex(c, P[i]), `${v[i]}`))
    .join(' = ');
}
