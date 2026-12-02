/**
 * Utilidades compartidas por los temas del paquete `reales-b`:
 * modelo de intervalos (unión, intersección, formato) y unión de términos con signo.
 */
import { fmt, ex, Frac, numberline } from '@/content/kit';
import type { NumberLineSpec } from '@/core/types';

/* -------------------------------------------------------------------------- */
/*  Intervalos                                                                 */
/* -------------------------------------------------------------------------- */

/** Intervalo de la recta real. Los extremos son enteros o medios; ±Infinity nunca es cerrado. */
export interface Iv {
  lo: number;
  hi: number;
  lc: boolean;
  hc: boolean;
}

/** Valor (entero o medio) como fracción exacta. */
export const fr = (v: number): Frac => Frac.of(Math.round(v * 2), 2);

const loItem = (v: number) => (v === -Infinity ? ('-inf' as const) : fr(v));
const hiItem = (v: number) => (v === Infinity ? ('inf' as const) : fr(v));

/** Intervalo en LaTeX; un solo punto se escribe `\{c\}`. */
export function ivTex(iv: Iv): string {
  if (iv.lo === iv.hi) return fmt.set([fr(iv.lo)]);
  return fmt.interval(loItem(iv.lo), hiItem(iv.hi), iv.lc, iv.hc);
}

/** Intervalo en sintaxis del motor. */
export function ivEx(iv: Iv): string {
  if (iv.lo === iv.hi) return ex.set([fr(iv.lo)]);
  return ex.interval(loItem(iv.lo), hiItem(iv.hi), iv.lc, iv.hc);
}

/** Conjunto formado por varios trozos (ordenados) en LaTeX. */
export const setTex = (pieces: Iv[]): string => (pieces.length === 0 ? '\\varnothing' : fmt.union(...pieces.map(ivTex)));

/** Conjunto formado por varios trozos (ordenados) en sintaxis del motor. */
export const setEx = (pieces: Iv[]): string => (pieces.length === 0 ? 'vacio' : ex.union(...pieces.map(ivEx)));

/** Intersección de dos intervalos (`null` si es vacía). */
export function intersect(A: Iv, B: Iv): Iv | null {
  let lo: number;
  let lc: boolean;
  if (A.lo > B.lo) {
    lo = A.lo;
    lc = A.lc;
  } else if (B.lo > A.lo) {
    lo = B.lo;
    lc = B.lc;
  } else {
    lo = A.lo;
    lc = A.lc && B.lc;
  }
  let hi: number;
  let hc: boolean;
  if (A.hi < B.hi) {
    hi = A.hi;
    hc = A.hc;
  } else if (B.hi < A.hi) {
    hi = B.hi;
    hc = B.hc;
  } else {
    hi = A.hi;
    hc = A.hc && B.hc;
  }
  if (lo > hi || (lo === hi && !(lc && hc))) return null;
  return { lo, hi, lc, hc };
}

/** ¿Se pueden fundir dos intervalos en uno solo? (se traslapan o se tocan en un extremo incluido) */
export function connected(A: Iv, B: Iv): boolean {
  const [P, Q] = A.lo < B.lo || (A.lo === B.lo && A.lc) ? [A, B] : [B, A];
  return Q.lo < P.hi || (Q.lo === P.hi && (P.hc || Q.lc));
}

/** Unión de dos intervalos: uno o dos trozos, ordenados de izquierda a derecha. */
export function unite(A: Iv, B: Iv): Iv[] {
  const [P, Q] = A.lo < B.lo || (A.lo === B.lo && A.lc) ? [A, B] : [B, A];
  if (!connected(A, B)) return [P, Q];
  const lc = P.lo === Q.lo ? P.lc || Q.lc : P.lc;
  let hi: number;
  let hc: boolean;
  if (P.hi > Q.hi) {
    hi = P.hi;
    hc = P.hc;
  } else if (Q.hi > P.hi) {
    hi = Q.hi;
    hc = Q.hc;
  } else {
    hi = P.hi;
    hc = P.hc || Q.hc;
  }
  return [{ lo: P.lo, hi, lc, hc }];
}

/** ¿Pertenece x al intervalo? (para comprobaciones) */
export const contains = (iv: Iv, x: number): boolean =>
  (x > iv.lo || (x === iv.lo && iv.lc)) && (x < iv.hi || (x === iv.hi && iv.hc));

/** Desigualdad en `x` equivalente al intervalo, en LaTeX (`-2 \le x < 5`, `x > 3`). Vacía si es todo ℝ. */
export function ineqTex(iv: Iv, v = 'x'): string {
  const lo = iv.lo === -Infinity;
  const hi = iv.hi === Infinity;
  if (lo && hi) return '';
  if (lo) return `${v} ${iv.hc ? '\\le' : '<'} ${fmt.num(fr(iv.hi))}`;
  if (hi) return `${v} ${iv.lc ? '\\ge' : '>'} ${fmt.num(fr(iv.lo))}`;
  return `${fmt.num(fr(iv.lo))} ${iv.lc ? '\\le' : '<'} ${v} ${iv.hc ? '\\le' : '<'} ${fmt.num(fr(iv.hi))}`;
}

/** Recta numérica que dibuja un conjunto de trozos (los puntos sueltos se marcan como puntos). */
export function setLine(
  pieces: Iv[],
  range: [number, number],
  color: 'azul' | 'rojo' | 'verde' | 'morado' | 'naranja',
  alt: string,
): NumberLineSpec {
  return numberline({
    range,
    intervals: pieces
      .filter((p) => p.lo !== p.hi)
      .map((p) => ({
        from: p.lo === -Infinity ? ('-inf' as const) : p.lo,
        to: p.hi === Infinity ? ('inf' as const) : p.hi,
        fromClosed: p.lc,
        toClosed: p.hc,
        color,
      })),
    points: pieces.filter((p) => p.lo === p.hi).map((p) => ({ x: p.lo, color })),
    alt,
  });
}

const numWord = (v: number): string => (v < 0 ? `menos ${Math.abs(v)}` : `${v}`);

/** Descripción hablada de un conjunto de trozos (para el texto alternativo de una figura). */
export function setWords(pieces: Iv[]): string {
  if (pieces.length === 0) return 'ningún número';
  return pieces
    .map((p) => {
      if (p.lo === p.hi) return `el punto ${numWord(p.lo)}`;
      const from = p.lo === -Infinity ? 'desde el infinito negativo' : `desde ${numWord(p.lo)} (${p.lc ? 'incluido' : 'sin incluir'})`;
      const to = p.hi === Infinity ? 'hasta el infinito' : `hasta ${numWord(p.hi)} (${p.hc ? 'incluido' : 'sin incluir'})`;
      return `${from} ${to}`;
    })
    .join(' y ');
}

/* -------------------------------------------------------------------------- */
/*  Términos con signo                                                         */
/* -------------------------------------------------------------------------- */

export interface Token {
  /** El término se resta. */
  neg: boolean;
  /** Texto del término SIN su signo. */
  text: string;
}

/** Parte literal de un monomio: variables con su exponente, p. ej. `[['x', 2], ['y', 1]]`. */
export type Mono = [string, number][];

/** Parte literal en LaTeX (`x^{2}y`). */
export const monoTex = (m: Mono): string => m.map(([v, e]) => (e === 1 ? v : `${v}^{${e}}`)).join('');

/** Parte literal en sintaxis del motor (`x^2*y`). */
export const monoEx = (m: Mono): string => m.map(([v, e]) => (e === 1 ? v : `${v}^${e}`)).join('*');

/** Une términos con su signo: `a - b + c` (el primero lleva el signo pegado). */
export function joinTokens(tokens: Token[]): string {
  return tokens
    .map((t, i) => (i === 0 ? `${t.neg ? '-' : ''}${t.text}` : ` ${t.neg ? '-' : '+'} ${t.text}`))
    .join('');
}
