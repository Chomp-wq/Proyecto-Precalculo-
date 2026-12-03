/**
 * Utilidades compartidas por los temas del paquete `sucesiones-a`.
 * (Los archivos que empiezan con `_` no cuentan como temas.)
 */
import { ans, Frac, fmt, gcd } from '@/content/kit';
import type { NumberAnswer } from '@/core/types';

/** Entero o fracción a `Frac`. */
export const F = (n: number | Frac, d = 1): Frac => (n instanceof Frac ? n : Frac.of(n, d));

/** Respuesta numérica exacta: `ans.num` si es entero y `ans.frac` si no. */
export function numAns(f: Frac, unit?: string): NumberAnswer {
  return f.isInt() ? ans.num(f.toNumber(), unit ? { unit } : {}) : ans.frac(f, 1, unit ? { unit } : {});
}

/** `a_{3}`, `S_{10}`… */
export const sub = (name: string, i: number | string): string => `${name}_{${i}}`;

/** Lista de números en LaTeX separados por comas: `3, 5, -\frac{1}{2}`. */
export const listTex = (xs: readonly (Frac | number)[]): string => xs.map((x) => fmt.num(x)).join(', ');

/** Suma desarrollada en LaTeX con signos correctos: `3 + 5 - 7`. */
export function sumTex(xs: readonly (Frac | number)[]): string {
  return xs.map((x, i) => (i === 0 ? fmt.num(x) : fmt.signed(x))).join(' ');
}

/** Suma de números con paréntesis en los negativos: `3 + (-5) + 7`. */
export function sumParenTex(xs: readonly (Frac | number)[]): string {
  return xs.map((x) => fmt.paren(x)).join(' + ');
}

/** Suma de números como expresión del motor (para oráculos): `(3)+(-5)+(7)`. */
export function sumExpr(xs: readonly (Frac | number)[]): string {
  return xs.map((x) => `(${F(x).toExpr()})`).join('+');
}

/** Entero distinto de 0 y de ±1. */
export function intBig(rng: { intNZ(a: number, b: number, e?: number[]): number }, lo: number, hi: number): number {
  return rng.intNZ(lo, hi, [1, -1]);
}

/** ¿Es la fracción a/b irreducible? */
export const irreducible = (a: number, b: number): boolean => gcd(Math.abs(a), Math.abs(b)) === 1;

/** Ordinal en texto corto para enunciados: «el término 12». */
export const termWord = (n: number): string => `el término número ${n}`;

/** Potencia en LaTeX sin exponente 1 explícito: `pw('2', '1')` → `2`. */
export const pw = (base: string, e: string | number): string => (String(e) === '1' ? base : `${base}^{${e}}`);

/** Sustituye la variable `name` de una expresión del motor por el entero `j` (entre paréntesis). */
export function substVar(expr: string, name: string, j: number): string {
  return expr.replace(new RegExp(`\\b${name}\\b`, 'g'), `(${j})`);
}

/** Suma en sintaxis del motor de `expr` (en `name`) desde `a` hasta `b`, sin usar sumatorias. */
export function sumOfExpr(expr: string, name: string, a: number, b: number): string {
  const parts: string[] = [];
  for (let j = a; j <= b; j++) parts.push(`(${substVar(expr, name, j)})`);
  return parts.join('+');
}
