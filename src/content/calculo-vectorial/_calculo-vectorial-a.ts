/**
 * Utilidades compartidas por los temas de cálculo vectorial (paquete A):
 * polinomios en x, y, z, vectores en LaTeX y valores exactos con raíz o π.
 */
import { Frac, Poly, ex, fmt, simplifySqrt } from '@/content/kit';
import type { Rng } from '@/core/types';

export interface Term {
  c: number;
  /** Exponentes de x, y, z. */
  e: [number, number, number];
}
export type MP = Term[];
export const AXES = ['x', 'y', 'z'] as const;
export type Axis = (typeof AXES)[number];

export const m = (c: number, i = 0, j = 0, k = 0): Term => ({ c, e: [i, j, k] });

/** Suma términos semejantes y quita los nulos. */
export function clean(...ps: MP[]): MP {
  const out: MP = [];
  for (const t of ps.flat()) {
    const same = out.find((u) => u.e.join() === t.e.join());
    if (same) same.c += t.c;
    else out.push({ c: t.c, e: [...t.e] });
  }
  return out.filter((t) => t.c !== 0);
}

export const neg = (p: MP): MP => p.map((t) => ({ c: -t.c, e: t.e }));
export const sub = (a: MP, b: MP): MP => clean(a, neg(b));

/** Derivada parcial respecto a la variable `v` (0 = x, 1 = y, 2 = z). */
export function pd(p: MP, v: number): MP {
  return clean(
    p
      .filter((t) => t.e[v] > 0)
      .map((t) => {
        const e: [number, number, number] = [...t.e];
        e[v] -= 1;
        return { c: t.c * t.e[v], e };
      }),
  );
}

export function evalP(p: MP, x = 0, y = 0, z = 0): number {
  return p.reduce((s, t) => s + t.c * x ** t.e[0] * y ** t.e[1] * z ** t.e[2], 0);
}

function monoTex(e: number[]): string {
  return AXES.map((v, i) => (e[i] === 0 ? '' : e[i] === 1 ? v : `${v}^{${e[i]}}`)).join('');
}

function monoEx(e: number[]): string {
  return AXES.map((v, i) => (e[i] === 0 ? '' : e[i] === 1 ? v : `${v}^${e[i]}`))
    .filter((s) => s !== '')
    .join('*');
}

export const texP = (p: MP): string => (p.length ? fmt.terms(p.map((t) => [t.c, monoTex(t.e)])) : '0');
export const exP = (p: MP): string => (p.length ? ex.terms(p.map((t) => [t.c, monoEx(t.e)])) : '0');

/** Sustituye x, y, z por polinomios en t. */
export function compose(p: MP, comps: Poly[]): Poly {
  let out = Poly.constant(0);
  for (const t of p) {
    let term = Poly.constant(t.c);
    t.e.forEach((k, i) => {
      if (k > 0) term = term.mul(comps[i].pow(k));
    });
    out = out.add(term);
  }
  return out;
}

export const defInt = (p: Poly, a: number, b: number): Frac => p.integ().eval(b).sub(p.integ().eval(a));

/** ⟨a, b, …⟩ con componentes ya en LaTeX. */
export const vtex = (comps: string[]): string => r`\left\langle ${comps.join(r`,\; `)} \right\rangle`;
const r = String.raw;

/** (k)·π^pi·√rad en LaTeX. */
export function valTex(k: Frac, rad = 1, pi = 0): string {
  const sym = `${pi === 0 ? '' : pi === 1 ? r`\pi` : r`\pi^{${pi}}`}${rad !== 1 ? r`\sqrt{${rad}}` : ''}`;
  if (sym === '') return k.toLatex();
  if (k.isZero()) return '0';
  const n = Math.abs(k.n);
  const sign = k.n < 0 ? '-' : '';
  const num = `${n === 1 ? '' : n}${sym}`;
  return k.d === 1 ? `${sign}${num}` : r`${sign}\frac{${num}}{${k.d}}`;
}

/** Lo mismo en sintaxis del motor. */
export function valEx(k: Frac, rad = 1, pi = 0): string {
  const parts = [pi === 0 ? '' : pi === 1 ? 'pi' : `pi^${pi}`, rad !== 1 ? `sqrt(${rad})` : ''].filter((s) => s !== '');
  if (!parts.length) return k.toExpr();
  if (k.isZero()) return '0';
  const n = Math.abs(k.n);
  const sign = k.n < 0 ? '-' : '';
  const num = `${n === 1 ? '' : `${n}*`}${parts.join('*')}`;
  return k.d === 1 ? `${sign}${num}` : `${sign}${num}/${k.d}`;
}

/** Sustituye las variables x, y, z de una expresión del motor SIN funciones por otras expresiones. */
export function subst(expr: string, by: Partial<Record<Axis, string>>): string {
  return expr.replace(/[xyz]/g, (v) => {
    const s = by[v as Axis];
    return s === undefined ? v : `(${s})`;
  });
}

export const rootOf = (n: number): { coef: number; radicand: number } => simplifySqrt(n);

/** Término aleatorio con coeficiente no nulo en [-max, max]. */
export const rc = (rng: Rng, max = 5): number => rng.intNZ(-max, max);
