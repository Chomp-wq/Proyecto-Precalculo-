/**
 * Utilidades compartidas por los temas de `aplicaciones-derivada`.
 * (Los archivos que empiezan con `_` no cuentan como temas.)
 */
import { fmt, Frac, Poly, r } from '@/content/kit';

/** Sustituye `val` en un polinomio mostrando cada término: `3(2)^{3} - 12(2)^{2} + 9`. */
export function substTex(p: Poly, val: number | string, v = 'x'): string {
  const body = (k: number): string => (k === 0 ? '' : k === 1 ? `(${val})` : `(${val})^{${k}}`);
  const items: [number | Frac, string][] = [];
  for (let k = p.degree; k >= 0; k--) {
    const c = p.coef(k);
    if (!c.isZero()) items.push([c, body(k)]);
  }
  void v;
  return items.length ? fmt.terms(items) : '0';
}

/** `c / π` en LaTeX (c > 0). */
export function overPiTex(c: Frac): string {
  return c.d === 1 ? r`\frac{${c.n}}{\pi}` : r`\frac{${c.n}}{${c.d}\pi}`;
}

/** `c / π` en sintaxis del motor (c > 0). */
export function overPiEx(c: Frac): string {
  return c.d === 1 ? `${c.n}/pi` : `${c.n}/(${c.d}pi)`;
}

/** Unidad de longitud con su potencia en texto plano: `cm²`, `m³`. */
export function pow(unit: string, k: 1 | 2 | 3): string {
  return k === 1 ? unit : `${unit}${k === 2 ? '²' : '³'}`;
}

/** Unidad de longitud con su potencia en LaTeX: `\text{cm}^{2}`. */
export function powTex(unit: string, k: 1 | 2 | 3): string {
  return k === 1 ? r`\text{${unit}}` : r`\text{${unit}}^{${k}}`;
}
