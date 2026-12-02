/**
 * Utilidades compartidas por los temas del paquete `polinomios-a`
 * (suma-resta, multiplicacion, productos-notables, factor-comun, trinomios-simples).
 * No es un tema: el guion bajo lo excluye del currículo.
 */
import { Poly, fmt } from '@/content/kit';
import type { GraphSegment, Rng } from '@/core/types';

/** LaTeX de un polinomio entre paréntesis. */
export const par = (p: Poly, v = 'x'): string => `(${p.toLatex(v)})`;

/** Une trozos de LaTeX como suma: los que empiezan con «-» se escriben como resta. */
export function joinSigned(parts: string[]): string {
  return parts.map((p, i) => (i === 0 ? p : p.startsWith('-') ? `- ${p.slice(1)}` : `+ ${p}`)).join(' ');
}

/** Monomio c·x^k como Poly. */
export const mono = (c: number, k: number): Poly => Poly.monomial(c, k);

/** LaTeX de un monomio c·x^k (sin ceros ni 1x). */
export const monoTex = (c: number, k: number, v = 'x'): string => mono(c, k).toLatex(v);

/** Polinomio aleatorio de grado `deg` (coeficiente principal ≠ 0; el resto, nulo con probabilidad `pZero`). */
export function randPoly(
  rng: Rng,
  deg: number,
  opts: { lo?: number; hi?: number; pZero?: number; minTerms?: number } = {},
): Poly {
  const lo = opts.lo ?? -6;
  const hi = opts.hi ?? 6;
  const pZero = opts.pZero ?? 0;
  const minTerms = opts.minTerms ?? 2;
  for (let tries = 0; tries < 100; tries++) {
    const desc: number[] = [rng.intNZ(lo, hi)];
    for (let k = deg - 1; k >= 0; k--) desc.push(rng.bool(pZero) ? 0 : rng.intNZ(lo, hi));
    if (desc.filter((c) => c !== 0).length >= minTerms) return Poly.of(...desc);
  }
  return Poly.of(1, ...Array<number>(deg).fill(1));
}

/** LaTeX de los términos de `p` en orden aleatorio (para «desordenar» un polinomio). */
export function shuffledTex(rng: Rng, p: Poly, v = 'x'): string {
  const list: [number, string][] = [];
  for (let k = p.degree; k >= 0; k--) {
    const c = p.coef(k).toNumber();
    if (c !== 0) list.push([c, k === 0 ? '' : k === 1 ? v : `${v}^{${k}}`]);
  }
  return fmt.terms(rng.shuffle(list));
}

/** Recuadro (4 segmentos) con esquina inferior izquierda (x0, y0), ancho w y alto h. */
export function box(x0: number, y0: number, w: number, h: number, color: GraphSegment['color']): GraphSegment[] {
  return [
    { from: [x0, y0], to: [x0 + w, y0], color },
    { from: [x0 + w, y0], to: [x0 + w, y0 + h], color },
    { from: [x0 + w, y0 + h], to: [x0, y0 + h], color },
    { from: [x0, y0 + h], to: [x0, y0], color },
  ];
}
