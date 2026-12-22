/**
 * Utilidades compartidas por los temas de la unidad «funciones-vectoriales» (no es un tema).
 */
import { Frac, ex, fmt, isPerfectSquare } from '@/content/kit';

export const r = String.raw;

/** `\mathbf{r}` */
export const BR = r`\mathbf{r}`;

/** `\left\langle a, b, c \right\rangle` a partir de componentes ya escritas en LaTeX. */
export const angTex = (comps: readonly string[]): string => r`\left\langle ${comps.join(r`,\ `)} \right\rangle`;

/** Vector de ℝ³ con componentes racionales exactas. */
export type F3 = [Frac, Frac, Frac];

export const f3 = (a: number, b: number, c: number): F3 => [Frac.of(a), Frac.of(b), Frac.of(c)];
export const vAdd = (u: F3, v: F3): F3 => [u[0].add(v[0]), u[1].add(v[1]), u[2].add(v[2])];
export const vSub = (u: F3, v: F3): F3 => [u[0].sub(v[0]), u[1].sub(v[1]), u[2].sub(v[2])];
export const vScale = (k: Frac | number, u: F3): F3 => [u[0].mul(k), u[1].mul(k), u[2].mul(k)];
export const vDot = (u: F3, v: F3): Frac => u[0].mul(v[0]).add(u[1].mul(v[1])).add(u[2].mul(v[2]));
export const vCross = (u: F3, v: F3): F3 => [
  u[1].mul(v[2]).sub(u[2].mul(v[1])),
  u[2].mul(v[0]).sub(u[0].mul(v[2])),
  u[0].mul(v[1]).sub(u[1].mul(v[0])),
];
export const vNorm2 = (u: F3): Frac => vDot(u, u);
export const vTex = (u: F3): string => angTex(u.map((c) => fmt.num(c)));
export const vExpr = (u: F3): string[] => u.map((c) => c.toExpr());

/** Raíz cuadrada de un racional cuadrado perfecto (lanza si no lo es). */
export function exactRoot(q: Frac): Frac {
  if (!isPerfectSquare(q.n) || !isPerfectSquare(q.d)) throw new Error(`exactRoot: ${q.toExpr()} no es un cuadrado perfecto`);
  return Frac.of(Math.round(Math.sqrt(q.n)), Math.round(Math.sqrt(q.d)));
}

/** `(a)^2 + (b)^2 + (c)^2` en LaTeX, con paréntesis en los negativos. */
export const sumSqTex = (u: F3): string => u.map((c) => `${fmt.paren(c)}^{2}`).join(' + ');

/** `√n · π^p` como sintaxis del motor y LaTeX, con coeficiente entero k (n entero positivo). */
export function radTimes(k: Frac | number, n: number, factor: '' | 'pi' = ''): { expr: string; tex: string } {
  let coef = 1;
  let rad = n;
  for (let d = Math.floor(Math.sqrt(n)); d > 1; d--) {
    if (n % (d * d) === 0) {
      coef = d;
      rad = n / (d * d);
      break;
    }
  }
  const c = Frac.from(k).mul(coef);
  const num = Math.abs(c.n);
  const sign = c.n < 0 ? '-' : '';
  const radE = rad === 1 ? '' : `sqrt(${rad})`;
  const radT = rad === 1 ? '' : r`\sqrt{${rad}}`;
  const piT = factor === 'pi' ? r`\pi` : '';
  const bodyE = [radE, factor].filter(Boolean).join('*');
  const bodyT = `${radT}${radT && piT ? r`\,` : ''}${piT}`;
  const headE = bodyE === '' ? `${num}` : num === 1 ? bodyE : `${num}*${bodyE}`;
  const headT = bodyT === '' ? `${num}` : num === 1 ? bodyT : `${num}${bodyT}`;
  return {
    expr: c.d === 1 ? `${sign}${headE}` : `${sign}${headE}/${c.d}`,
    tex: c.d === 1 ? `${sign}${headT}` : `${sign}\\frac{${headT}}{${c.d}}`,
  };
}

/** Monomio `c·t^n` en LaTeX y en sintaxis del motor (n ≥ 0). */
export const monoTex = (c: Frac | number, n: number, v = 't'): string =>
  fmt.coef(c, n === 0 ? '' : n === 1 ? v : `${v}^{${n}}`);
export const monoExpr = (c: Frac | number, n: number, v = 't'): string =>
  ex.coef(c, n === 0 ? '' : n === 1 ? v : `${v}^${n}`);
