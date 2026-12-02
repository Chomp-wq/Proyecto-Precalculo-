/**
 * Auxiliares compartidos por los temas de «Funciones cuadráticas y polinomiales» (primera mitad).
 * No es un tema.
 */
import { Frac, Poly, ex, fmt } from '@/content/kit';
import type { Numeric } from '@/content/kit';

/** Racional a partir de un número (o dos). */
export const fr = (n: Numeric, d = 1): Frac => (n instanceof Frac ? n.div(d) : Frac.of(n, d));

/** `(x - h)^{2}` en LaTeX (sin paréntesis si h = 0; `\left…\right` si h es fraccionario). */
export function sqTex(h: Numeric, v = 'x'): string {
  const hf = fr(h);
  if (hf.isZero()) return `${v}^{2}`;
  const inner = fmt.terms([[1, v], [hf.neg(), '']]);
  return hf.isInt() ? `(${inner})^{2}` : `\\left(${inner}\\right)^{2}`;
}

/** `(x - h)^2` en sintaxis del motor. */
export function sqEx(h: Numeric, v = 'x'): string {
  const hf = fr(h);
  return hf.isZero() ? `${v}^2` : `(${ex.terms([[1, v], [hf.neg(), '']])})^2`;
}

/** `a(x - h)^2 + k` en LaTeX. */
export function vertexTex(a: Numeric, h: Numeric, k: Numeric, v = 'x'): string {
  return fmt.terms([[a, sqTex(h, v)], [k, '']]);
}

/** `a(x - h)^2 + k` en sintaxis del motor. */
export function vertexEx(a: Numeric, h: Numeric, k: Numeric, v = 'x'): string {
  return ex.terms([[a, sqEx(h, v)], [k, '']]);
}

/** Una función cuadrática con todas sus formas. */
export interface Quad {
  a: Frac;
  b: Frac;
  c: Frac;
  /** Vértice (h, k). */
  h: Frac;
  k: Frac;
  P: Poly;
}

/** Cuadrática a partir de su vértice: a(x - h)^2 + k. */
export function quadFromVertex(a: Numeric, h: Numeric, k: Numeric): Quad {
  const af = fr(a), hf = fr(h), kf = fr(k);
  const P = Poly.fromRoots([hf, hf], af).add(kf);
  return { a: af, b: P.coef(1), c: P.coef(0), h: hf, k: kf, P };
}

/** Cuadrática a partir de ax² + bx + c. */
export function quadFromStd(a: Numeric, b: Numeric, c: Numeric): Quad {
  const af = fr(a), bf = fr(b), cf = fr(c);
  const P = Poly.of(af, bf, cf);
  const h = bf.neg().div(af.mul(2));
  return { a: af, b: bf, c: cf, h, k: P.eval(h), P };
}

/** Cuadrática con ceros p y q: a(x - p)(x - q). */
export function quadFromRoots(a: Numeric, p: Numeric, q: Numeric): Quad {
  const P = Poly.fromRoots([p, q], a);
  const af = fr(a);
  const h = fr(p).add(q).div(2);
  return { a: af, b: P.coef(1), c: P.coef(0), h, k: P.eval(h), P };
}

/** `a(x - p)(x - q)` en LaTeX. */
export function factoredTex(a: Numeric, p: Numeric, q: Numeric): string {
  const f = (r: Numeric): string => (fr(r).isZero() ? 'x' : `(${fmt.terms([[1, 'x'], [fr(r).neg(), '']])})`);
  const body = `${f(p)}${f(q)}`;
  return fmt.terms([[a, body]]);
}

/** `a(x - p)(x - q)` en sintaxis del motor. */
export function factoredEx(a: Numeric, p: Numeric, q: Numeric): string {
  const f = (r: Numeric): string => (fr(r).isZero() ? 'x' : `(${ex.terms([[1, 'x'], [fr(r).neg(), '']])})`);
  return ex.terms([[a, `${f(p)}${f(q)}`]]);
}

/** «hacia arriba» / «hacia abajo» según el signo de a. */
export const opens = (a: Numeric): string => (fr(a).sign() > 0 ? 'hacia arriba' : 'hacia abajo');

/** Ventana cuadrada [-M, M] (M ≥ 6) que contiene todos los puntos con un margen de una unidad. */
export function windowFor(points: readonly (readonly [number, number])[]): { x: [number, number]; y: [number, number] } {
  const big = Math.max(0, ...points.flatMap(([x, y]) => [Math.abs(x), Math.abs(y)]));
  const M = Math.min(12, Math.max(6, Math.ceil(big) + 1));
  return { x: [-M, M], y: [-M, M] };
}

/** `v^{2}` con paréntesis cuando hacen falta: `3^{2}`, `(-3)^{2}`, `\left(\frac{3}{2}\right)^{2}`. */
export function squared(v: Numeric): string {
  const f = fr(v);
  if (f.isInt()) return f.sign() < 0 ? `(${f.n})^{2}` : `${f.n}^{2}`;
  return `\\left(${f.toLatex()}\\right)^{2}`;
}

/** Texto de un número con signo para frases: «3», «-2». */
export const nstr = (n: Numeric): string => fmt.num(n);
