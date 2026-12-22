/**
 * Ayudas compartidas por los temas de `aplicaciones-integral` (paquete A):
 * integrales de polinomios con aritmética exacta, notación LaTeX de integrales y ventanas de figuras.
 */
import { r, fmt, Frac, Poly } from '@/content/kit';

export type Num = number | Frac;

/** Integral definida exacta de un polinomio en [a, b]. */
export function defInt(p: Poly, a: Num, b: Num): Frac {
  const F = p.integ();
  return F.eval(b).sub(F.eval(a));
}

/** Límite de integración en LaTeX (número, fracción o texto ya escrito). */
function lim(z: Num | string): string {
  return typeof z === 'string' ? z : fmt.num(z);
}

/** `\int_a^b cuerpo \, dv` (el cuerpo debe venir ya entre paréntesis si es una suma). */
export function intTex(body: string, a: Num | string, b: Num | string, v = 'x'): string {
  return r`\int_{${lim(a)}}^{${lim(b)}} ${body} \dd ${v}`;
}

/** Cuerpo de una integral: lo envuelve en paréntesis grandes solo si es una suma o resta. */
export function bodyTex(poly: Poly, v = 'x'): string {
  const t = poly.toLatex(v);
  const multi = /[+-]/.test(t.replace(/^-/, ''));
  return multi ? r`\left( ${t} \right)` : t;
}

/** `[ F ]_a^b`. */
export function bracketTex(F: string, a: Num | string, b: Num | string): string {
  return r`\left[ ${F} \right]_{${lim(a)}}^{${lim(b)}}`;
}

/** Factor lineal `(x - r)`, o `x` si r = 0. */
export function rootFactor(root: number, v = 'x'): string {
  return root === 0 ? v : `(${v} ${fmt.signed(-root)})`;
}

/** `lead (x - r1)(x - r2)…` con el coeficiente principal bien escrito. */
export function factoredTex(lead: number, roots: number[], v = 'x'): string {
  const prefix = lead === 1 ? '' : lead === -1 ? '-' : fmt.num(lead);
  return prefix + roots.map((q) => rootFactor(q, v)).join('');
}

/** Igual que `factoredTex` pero en sintaxis del motor. */
export function factoredExpr(lead: number, roots: number[], v = 'x'): string {
  const factors = roots.map((q) => (q === 0 ? v : `(${v} ${q < 0 ? '+' : '-'} ${Math.abs(q)})`)).join('*');
  return lead === 1 ? factors : `${lead}*${factors}`;
}

/** Ventana vertical [lo, hi] (enteros) que contiene a todas las funciones en [x0, x1], con holgura. */
export function yWindow(fns: ((x: number) => number)[], x0: number, x1: number, includeZero = true): [number, number] {
  let lo = includeZero ? 0 : Infinity;
  let hi = includeZero ? 0 : -Infinity;
  const n = 240;
  for (const f of fns) {
    for (let i = 0; i <= n; i++) {
      const y = f(x0 + ((x1 - x0) * i) / n);
      if (y < lo) lo = y;
      if (y > hi) hi = y;
    }
  }
  const pad = Math.max(1, Math.round(0.12 * (hi - lo)));
  return [Math.floor(lo - pad), Math.ceil(hi + pad)];
}

/** Función numérica de un polinomio. */
export const fnOf = (p: Poly) => (x: number) => p.evalNum(x);

/** Palabra «unidad» para el enunciado del área. */
export const AREA_UNIT = 'u²';
export const VOL_UNIT = 'u³';

/** Mínimo y máximo (aproximados por muestreo fino) de una función en [a, b]. */
export function rangeOn(f: (x: number) => number, a: number, b: number): { min: number; max: number } {
  let min = Infinity;
  let max = -Infinity;
  const n = 600;
  for (let i = 0; i <= n; i++) {
    const y = f(a + ((b - a) * i) / n);
    if (y < min) min = y;
    if (y > max) max = y;
  }
  return { min, max };
}
