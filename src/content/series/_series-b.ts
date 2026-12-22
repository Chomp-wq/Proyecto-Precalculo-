/**
 * Utilidades compartidas por los temas del paquete `series-b`
 * (comparación, alternantes, absoluta/condicional, razón/raíz y estrategia).
 * (Los archivos que empiezan con `_` no cuentan como temas.)
 */
import { ans, ex, fmt, r, Frac } from '@/content/kit';
import type { ChoiceAnswer, NumberAnswer } from '@/core/types';

/** Entero o fracción a `Frac`. */
export const F = (n: number | Frac, d = 1): Frac => (n instanceof Frac ? n : Frac.of(n, d));

/** Respuesta numérica exacta racional (entero o fracción irreducible). */
export const fracAns = (f: Frac): NumberAnswer => ans.frac(f);

/** `\sum_{n=n0}^{\infty} término` */
export const sumTex = (term: string, from = 1): string => r`\sum_{n=${from}}^{\infty} ${term}`;

/** «Converge» / «Diverge» / «No se puede decidir» (en este orden fijo; la tercera nunca es la correcta). */
export const convDiv = (converges: boolean): ChoiceAnswer =>
  ans.choice(['Converge', 'Diverge', 'No se puede decidir'], converges ? 0 : 1, { fixedOrder: true });

/** Una potencia de n con exponente racional, en LaTeX (`n`, `n^{2}`, `\sqrt{n}`, `n^{\frac{3}{2}}`). */
export function nPowTex(e: Frac): string {
  if (e.isZero()) return '';
  if (e.equals(1)) return 'n';
  if (e.isInt()) return `n^{${e.n}}`;
  if (e.equals(Frac.of(1, 2))) return r`\sqrt{n}`;
  return r`n^{\frac{${e.n}}{${e.d}}}`;
}

/** Una potencia de n con exponente racional, en sintaxis del motor. */
export function nPowEx(e: Frac): string {
  if (e.isZero()) return '';
  if (e.equals(1)) return 'n';
  if (e.isInt()) return `n^${e.n}`;
  return `n^(${e.n}/${e.d})`;
}

/** Término `c · n^e`. */
export interface PT {
  c: number;
  e: Frac;
}

/** Suma de términos `c n^e` en LaTeX, con signos correctos. */
export const polyTex = (ts: PT[]): string => fmt.terms(ts.map((t) => [t.c, nPowTex(t.e)] as [number, string]));

/** Suma de términos `c n^e` en sintaxis del motor. */
export const polyEx = (ts: PT[]): string => ex.terms(ts.map((t) => [t.c, nPowEx(t.e)] as [number, string]));

/** `\frac{num}{den}` con textos ya formados. */
export const fr = (num: string, den: string): string => r`\frac{${num}}{${den}}`;
