/**
 * Utilidades compartidas por los temas de la unidad «plano» (no es un tema).
 */
import { Frac, ex, fmt, gcd, lcm } from '@/content/kit';
import type { Numeric } from '@/content/kit';

/** Ventana estándar de las respuestas gráficas (cuadrícula de −6 a 6). */
export const WIN6 = { x: [-6, 6] as [number, number], y: [-6, 6] as [number, number] };

/** «1 unidad» / «3 unidades» (acepta 2.5 → «2.5 unidades»). */
export function units(n: number): string {
  const a = Math.abs(n);
  return a === 1 ? '1 unidad' : `${fmt.num(a)} unidades`;
}

/** `y = mx + b` en LaTeX (sin signos a mano). */
export function lineTex(m: Numeric, b: Numeric, lhs = 'y'): string {
  return `${lhs} = ${fmt.terms([[m, 'x'], [b, '']])}`;
}

/** `mx + b` en sintaxis del motor. */
export function lineExpr(m: Numeric, b: Numeric): string {
  return ex.terms([[m, 'x'], [b, '']]);
}

export interface General {
  A: number;
  B: number;
  C: number;
}

/**
 * Forma general Ax + By + C = 0 de la recta y = mx + b, con A, B, C enteros sin factor
 * común y el primer coeficiente no nulo positivo.
 */
export function generalForm(m: Frac, b: Frac): General {
  const L = lcm(m.d, b.d);
  let A = (m.n * L) / m.d;
  let B = -L;
  let C = (b.n * L) / b.d;
  const g = gcd(gcd(A, B), C) || 1;
  A /= g;
  B /= g;
  C /= g;
  const lead = A !== 0 ? A : B;
  if (lead < 0) {
    A = -A;
    B = -B;
    C = -C;
  }
  return { A: A + 0, B: B + 0, C: C + 0 };
}

/** `Ax + By + C = 0` en LaTeX. */
export function generalTex(g: General): string {
  return `${fmt.terms([[g.A, 'x'], [g.B, 'y'], [g.C, '']])} = 0`;
}

/** Lado izquierdo de `Ax + By + C = 0` en sintaxis del motor. */
export function generalExpr(g: General): string {
  return ex.terms([[g.A, 'x'], [g.B, 'y'], [g.C, '']]);
}

/** Pendiente racional p/q reducida (q > 0) con p ≠ 0. */
export function randomSlope(
  rng: { int(a: number, b: number): number; intNZ(a: number, b: number, e?: number[]): number },
  maxNum: number,
  maxDen: number,
): Frac {
  for (let i = 0; i < 100; i++) {
    const p = rng.intNZ(-maxNum, maxNum);
    const q = rng.int(1, maxDen);
    if (gcd(Math.abs(p), q) === 1) return Frac.of(p, q);
  }
  return Frac.of(1, 1);
}

/** Frase «sube/baja» para una pendiente p/q reducida. */
export function slopeMeaning(m: Frac): string {
  const verb = m.n > 0 ? 'sube' : 'baja';
  const rise = Math.abs(m.n);
  return m.d === 1
    ? `por cada unidad que avanzas a la derecha, la recta ${verb} ${rise}`
    : `por cada ${m.d} unidades que avanzas a la derecha, la recta ${verb} ${rise}`;
}

/** `m(x - x1)` en LaTeX sin «1(…)» ni «+ -». */
export function slopeTimes(m: Frac, inner: string): string {
  if (m.equals(1)) return `(${inner})`;
  if (m.equals(-1)) return `-(${inner})`;
  return `${fmt.num(m)}(${inner})`;
}

/** `y - y1 = m(x - x1)` en LaTeX. */
export function pointSlopeTex(m: Frac, x1: number, y1: number): string {
  return `${fmt.terms([[1, 'y'], [-y1, '']])} = ${slopeTimes(m, fmt.terms([[1, 'x'], [-x1, '']]))}`;
}

/** «sumando 3» / «restando 3» según el signo (en imperativo si `cmd`). */
export function addText(v: number, cmd = false): string {
  if (cmd) return v >= 0 ? `suma $${v}$` : `resta $${-v}$`;
  return v >= 0 ? `sumando $${v}$` : `restando $${-v}$`;
}
