/** Utilidades internas para escribir c·√s con c racional (compartidas por fmt, ex, trig y poly). */
import { simplifySqrt } from './arith';
import { Frac, type Numeric } from './frac';

/** LaTeX de c·√s: `\frac{2\sqrt{3}}{3}`, `-\sqrt{2}`; con s = 1 es solo c. */
export function radLatex(c: Frac, s: number): string {
  if (c.isZero()) return '0';
  if (s === 1) return c.toLatex();
  const p = Math.abs(c.n);
  const numer = `${p === 1 ? '' : p}\\sqrt{${s}}`;
  const sign = c.n < 0 ? '-' : '';
  return c.d === 1 ? `${sign}${numer}` : `${sign}\\frac{${numer}}{${c.d}}`;
}

/** Sintaxis del motor de c·√s: `2sqrt(3)/3`, `-sqrt(2)`; con s = 1 es solo c. */
export function radExpr(c: Frac, s: number): string {
  if (c.isZero()) return '0';
  if (s === 1) return c.toExpr();
  const p = Math.abs(c.n);
  const numer = `${p === 1 ? '' : p}sqrt(${s})`;
  const sign = c.n < 0 ? '-' : '';
  return c.d === 1 ? `${sign}${numer}` : `${sign}${numer}/${c.d}`;
}

/** √(n/d) racionalizada como c·√s (n/d ≥ 0). */
export function sqrtFracParts(n: Numeric, d: Numeric): { c: Frac; s: number } {
  const f = Frac.from(n).div(d);
  if (f.sign() < 0) throw new Error('sqrt: argumento negativo');
  const { coef, radicand } = simplifySqrt(f.n * f.d);
  return { c: Frac.of(coef, f.d), s: radicand };
}

/** √n simplificada como c·√s. */
export function sqrtParts(n: Numeric): { c: Frac; s: number } {
  return sqrtFracParts(n, 1);
}
