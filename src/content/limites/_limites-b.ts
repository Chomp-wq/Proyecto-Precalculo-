/**
 * Auxiliares compartidos por los temas de «Límites» (segunda mitad):
 * infinitos, al-infinito, compresion, trigonometricos y epsilon-delta.
 */
import { Poly, r } from '@/content/kit';

/** `x - a` en LaTeX (`x`, `x - 3`, `x + 2`). */
export const linTex = (a: number): string => Poly.fromRoots([a]).toLatex('x');

/** `x - a` en sintaxis del motor. */
export const linEx = (a: number): string => Poly.fromRoots([a]).toExpr('x');

/** Factor `(x - a)^m` en LaTeX, sin paréntesis redundantes (`x`, `x^{2}`, `(x - 3)`, `(x - 3)^{2}`). */
export function factorTex(root: number, mult = 1): string {
  if (root === 0) return mult === 1 ? 'x' : `x^{${mult}}`;
  return mult === 1 ? `(${linTex(root)})` : `(${linTex(root)})^{${mult}}`;
}

/** Factor `(x - a)^m` en sintaxis del motor. */
export function factorEx(root: number, mult = 1): string {
  const base = root === 0 ? 'x' : `(${linEx(root)})`;
  return mult === 1 ? base : `${base}^${mult}`;
}

/** `\infty` o `-\infty` según el signo. */
export const infTex = (s: number): string => (s > 0 ? r`\infty` : r`-\infty`);

/** Nombre de la respuesta especial según el signo. */
export const infName = (s: number): 'inf' | '-inf' => (s > 0 ? 'inf' : '-inf');

/** Signo (+1 / -1) elevado a una potencia entera. */
export const powSign = (s: number, k: number): number => (s < 0 && k % 2 !== 0 ? -1 : 1);
