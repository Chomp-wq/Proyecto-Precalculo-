/**
 * Utilidades compartidas por los temas «parabolas», «elipses», «hiperbolas» y
 * «conicas-desplazadas» de la unidad «conicas» (este archivo no es un tema).
 */
import { fmt, ex, Frac } from '@/content/kit';

export type Num = number | Frac;

export const fr = (v: Num): Frac => (v instanceof Frac ? v : Frac.of(v));

/** Ternas pitagóricas [a, b, c] con a² + b² = c² (c ≤ 17), en las que a < b. */
export const TRIPLES: [number, number, number][] = [
  [3, 4, 5],
  [6, 8, 10],
  [5, 12, 13],
  [8, 15, 17],
];

/** `x - h` (o `x + 2`) en LaTeX; solo `x` cuando h = 0. */
export function shiftTex(v: string, h: Num): string {
  const hf = fr(h);
  return hf.isZero() ? v : fmt.terms([[1, v], [hf.neg(), '']]);
}

/** `(x - h)^{2}` en LaTeX (sin paréntesis si h = 0). */
export function sqTex(v: string, h: Num): string {
  const hf = fr(h);
  if (hf.isZero()) return `${v}^{2}`;
  const inner = shiftTex(v, hf);
  return hf.isInt() ? `(${inner})^{2}` : `\\left(${inner}\\right)^{2}`;
}

/** `x - h` en sintaxis del motor. */
export function shiftEx(v: string, h: Num): string {
  const hf = fr(h);
  return hf.isZero() ? v : ex.terms([[1, v], [hf.neg(), '']]);
}

/** `(x - h)^2` en sintaxis del motor. */
export function sqEx(v: string, h: Num): string {
  const hf = fr(h);
  return hf.isZero() ? `${v}^2` : `(${shiftEx(v, hf)})^2`;
}

/** `\frac{(x - h)^{2}}{d}` en LaTeX. */
export function fracSqTex(v: string, h: Num, d: number): string {
  return `\\frac{${sqTex(v, h)}}{${d}}`;
}

/** `(x - h)^2/d` en sintaxis del motor. */
export function fracSqEx(v: string, h: Num, d: number): string {
  return `${sqEx(v, h)}/${d}`;
}
