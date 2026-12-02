/**
 * Utilidades compartidas por los temas de radicales del paquete `exponentes-b`
 * (simplificar-radicales, operaciones-radicales, exponentes-racionales, racionalizar).
 *
 * Álgebra mínima de «sumas de radicales cuadráticos»: un número a + b√m + c√n… se guarda como
 * un mapa radicando-libre-de-cuadrados → coeficiente entero (el radicando 1 es la parte racional).
 */
import { r, ex, fmt, gcd, simplifySqrt } from '@/content/kit';

/** coeficiente · √radicando (radicando 1 = número entero). */
export type Term = [coef: number, rad: number];

/** Suma de radicales: radicando libre de cuadrados → coeficiente entero. */
export type SumR = Map<number, number>;

/** LaTeX de la raíz de índice `idx` de `n`. */
export function radL(n: number, idx = 2): string {
  return idx === 2 ? r`\sqrt{${n}}` : r`\sqrt[${idx}]{${n}}`;
}

/** Sintaxis del motor de la raíz de índice `idx` de `n`. */
export function radE(n: number, idx = 2): string {
  return idx === 2 ? `sqrt(${n})` : `root(${idx}, ${n})`;
}

/** Suma de términos c·√s en LaTeX, sin signos feos (`2\sqrt{3} - \sqrt{5}`). */
export function sumL(terms: Term[], idx = 2): string {
  return fmt.terms(terms.map(([c, s]) => [c, s === 1 ? '' : radL(s, idx)] as [number, string]));
}

/** Suma de términos c·√s en sintaxis del motor. */
export function sumE(terms: Term[], idx = 2): string {
  return ex.terms(terms.map(([c, s]) => [c, s === 1 ? '' : radE(s, idx)] as [number, string]));
}

/** Añade c·√rad al mapa, simplificando el radical. */
export function addTerm(m: SumR, coef: number, rad: number): void {
  const { coef: k, radicand: s } = simplifySqrt(rad);
  m.set(s, (m.get(s) ?? 0) + coef * k);
}

/** Construye una suma a partir de términos (cada radicando se simplifica). */
export function sumFrom(terms: Term[]): SumR {
  const m: SumR = new Map();
  for (const [c, s] of terms) addTerm(m, c, s);
  return m;
}

/** Producto de dos sumas de radicales. */
export function mulSum(a: SumR, b: SumR): SumR {
  const out: SumR = new Map();
  for (const [ra, ca] of a) for (const [rb, cb] of b) addTerm(out, ca * cb, ra * rb);
  return out;
}

/** Términos no nulos ordenados: primero la parte racional y luego los radicales de menor a mayor. */
export function termsOf(m: SumR): Term[] {
  return [...m.entries()]
    .filter(([, c]) => c !== 0)
    .sort((x, y) => x[0] - y[0])
    .map(([s, c]) => [c, s] as Term);
}

/** Divide numerador y denominador entre su mcd y deja el denominador positivo. */
export function reduceSumFrac(terms: Term[], den: number): { terms: Term[]; den: number } {
  let g = Math.abs(den);
  for (const [c] of terms) g = gcd(g, Math.abs(c));
  if (g === 0) g = 1;
  const sg = den < 0 ? -1 : 1;
  return { terms: terms.map(([c, s]) => [(sg * c) / g, s] as Term), den: Math.abs(den) / g };
}

/** Fracción (suma de radicales)/den en LaTeX. */
export function fracSumL(terms: Term[], den: number, idx = 2): string {
  if (den === 1) return sumL(terms, idx);
  if (terms.length === 1 && terms[0]![0] < 0) {
    const [c, s] = terms[0]!;
    return `-${fmt.fracRaw(sumL([[-c, s]], idx), `${den}`)}`;
  }
  return fmt.fracRaw(sumL(terms, idx), `${den}`);
}

/** Fracción (suma de radicales)/den en sintaxis del motor. */
export function fracSumE(terms: Term[], den: number, idx = 2): string {
  if (den === 1) return sumE(terms, idx);
  return ex.fracRaw(sumE(terms, idx), `${den}`);
}

/** Radicandos sin factores cuadrados, para fabricar ejercicios. */
export const SQFREE = [2, 3, 5, 6, 7, 10, 11, 13];

/** Monomio c·x^a·y^b en LaTeX (exponentes 0 se omiten, 1 no se escribe). */
export function monoL(coef: number, vars: [name: string, exp: number][]): string {
  const sym = vars
    .filter(([, e]) => e !== 0)
    .map(([n, e]) => (e === 1 ? n : `${n}^{${e}}`))
    .join('');
  return fmt.terms([[coef, sym]]);
}

/** Monomio c·x^a·y^b en sintaxis del motor. */
export function monoE(coef: number, vars: [name: string, exp: number][]): string {
  const sym = vars
    .filter(([, e]) => e !== 0)
    .map(([n, e]) => (e === 1 ? n : `${n}^${e}`))
    .join('*');
  return ex.terms([[coef, sym]]);
}
