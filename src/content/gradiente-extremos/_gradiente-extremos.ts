/** Utilidades compartidas por los temas de «Gradiente y optimización». */
import { r, ex, fmt, Frac, simplifySqrt } from '@/content/kit';

export type Var = 'x' | 'y' | 'z';

/** Monomio c·x^i·y^j·z^k con coeficiente entero. */
export interface Term {
  c: number;
  i: number;
  j: number;
  k: number;
}
export type MPoly = Term[];

export const term = (c: number, i = 0, j = 0, k = 0): Term => ({ c, i, j, k });

export function partial(p: MPoly, v: Var): MPoly {
  const key = v === 'x' ? 'i' : v === 'y' ? 'j' : 'k';
  return p.filter((t) => t[key] > 0 && t.c !== 0).map((t) => ({ ...t, c: t.c * t[key], [key]: t[key] - 1 }));
}

export function evalP(p: MPoly, x: number, y: number, z = 0): number {
  return p.reduce((s, t) => s + t.c * x ** t.i * y ** t.j * z ** t.k, 0);
}

export function texP(p: MPoly): string {
  const pow = (v: string, n: number): string => (n === 0 ? '' : n === 1 ? v : `${v}^{${n}}`);
  return fmt.terms(p.map((t) => [t.c, pow('x', t.i) + pow('y', t.j) + pow('z', t.k)]));
}

/** Sintaxis del motor. `names` permite sustituir cada variable por una expresión. */
export function exP(p: MPoly, names: [string, string, string] = ['x', 'y', 'z']): string {
  const pow = (v: string, n: number): string => (n === 0 ? '' : n === 1 ? v : `${v}^${n}`);
  return ex.terms(
    p.map((t) => [t.c, [pow(names[0], t.i), pow(names[1], t.j), pow(names[2], t.k)].filter(Boolean).join('*')]),
  );
}

/** Vector ⟨a, b, …⟩ en LaTeX. */
export function vtex(v: (number | Frac)[]): string {
  return r`\langle ${v.map((n) => fmt.num(n)).join(', ')} \rangle`;
}

export function ptex(v: (number | Frac)[]): string {
  return `(${v.map((n) => fmt.num(n)).join(', ')})`;
}

/** coef·√n simplificado, en sintaxis del motor y en LaTeX. */
export function surd(coef: Frac | number, n: number): { expr: string; latex: string; rational: boolean; value: number } {
  const s = simplifySqrt(n);
  const c = (coef instanceof Frac ? coef : Frac.of(coef)).mul(s.coef);
  if (s.radicand === 1 || c.isZero()) {
    return { expr: c.toExpr(), latex: c.toLatex(), rational: true, value: c.toNumber() };
  }
  const sign = c.sign() < 0 ? '-' : '';
  const num = Math.abs(c.n);
  const front = num === 1 ? '' : String(num);
  const expr = `${sign}${front}sqrt(${s.radicand})${c.d === 1 ? '' : `/${c.d}`}`;
  const top = r`${front}\sqrt{${s.radicand}}`;
  const latex = c.d === 1 ? `${sign}${top}` : r`${sign}\frac{${top}}{${c.d}}`;
  return { expr, latex, rational: false, value: c.toNumber() * Math.sqrt(s.radicand) };
}
