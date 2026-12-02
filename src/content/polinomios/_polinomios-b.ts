/**
 * Utilidades compartidas por los temas de factorización del paquete «polinomios-b» (no es un tema).
 */
import { Poly, fmt, gcd, r } from '@/content/kit';
import type { GraphLabel, GraphSegment, Level, Rng } from '@/core/types';

/** Variable del ejercicio: casi siempre x; en los niveles altos a veces otra letra. */
export function pickVar(rng: Rng, level: Level): string {
  if (level === 1) return 'x';
  return rng.bool(level === 2 ? 0.12 : 0.3) ? rng.pick(['y', 'z', 't']) : 'x';
}

/** Binomio px + q como polinomio. */
export const bin = (p: number, q: number): Poly => Poly.of(p, q);

export const absGcd = (a: number, b: number): number => gcd(Math.abs(a), Math.abs(b));

/* -------------------------------------------------------------------------- */
/*  Factorizaciones: c · v^m · Π (polinomio)^e                                 */
/* -------------------------------------------------------------------------- */

export interface Factor {
  p: Poly;
  e?: number;
}

export interface Fact {
  /** Factor numérico (puede ser negativo). */
  c: number;
  /** Potencia de la variable que se extrae. */
  m: number;
  fs: Factor[];
}

/** Polinomio desarrollado de una factorización. */
export function factPoly(f: Fact): Poly {
  let out = Poly.constant(f.c);
  if (f.m > 0) out = out.mul(Poly.monomial(1, f.m));
  for (const { p, e = 1 } of f.fs) out = out.mul(p.pow(e));
  return out;
}

function prefix(c: number, m: number, v: string, latex: boolean): string {
  const k = c === 1 ? '' : c === -1 ? '-' : String(c);
  const mono = m === 0 ? '' : m === 1 ? v : latex ? `${v}^{${m}}` : `${v}^${m}`;
  return k + mono;
}

/** Prefijo (número y potencia de la variable) de una factorización, en LaTeX. */
export const factPrefixTex = (f: Fact, v: string): string => prefix(f.c, f.m, v, true);

/** Factorización en LaTeX: `2x(x - 3)(x + 3)`. */
export function factTex(f: Fact, v: string): string {
  return (
    prefix(f.c, f.m, v, true) +
    f.fs.map(({ p, e = 1 }) => `(${p.toLatex(v)})${e > 1 ? `^{${e}}` : ''}`).join('')
  );
}

/** Factorización en sintaxis del motor: `2x(x - 3)(x + 3)`. */
export function factExpr(f: Fact, v: string): string {
  return (
    prefix(f.c, f.m, v, false) +
    f.fs.map(({ p, e = 1 }) => `(${p.toExpr(v)})${e > 1 ? `^${e}` : ''}`).join('')
  );
}

/* -------------------------------------------------------------------------- */
/*  Método del producto «ac»                                                   */
/* -------------------------------------------------------------------------- */

/** Datos del trinomio (px + q)(ux + w) = a x² + b x + c, con m = pw y n = qu (los dos números del método). */
export function acData(p: number, q: number, u: number, w: number) {
  return { a: p * u, b: p * w + q * u, c: q * w, ac: p * u * q * w, m: p * w, n: q * u };
}

/** Cadena de igualdades de la factorización por agrupación del trinomio (px + q)(ux + w). */
export function groupingMath(p: number, q: number, u: number, w: number, v: string) {
  const { a, c, m, n } = acData(p, q, u, w);
  const common = bin(u, w).toLatex(v);
  const other = bin(p, q).toLatex(v);
  return {
    split: fmt.terms([[a, `${v}^{2}`], [m, v], [n, v], [c, '']]),
    grouped: r`\left(${fmt.terms([[a, `${v}^{2}`], [m, v]])}\right) + \left(${fmt.terms([[n, v], [c, '']])}\right)`,
    extracted: fmt.terms([
      [p, r`${v}\left(${common}\right)`],
      [q, r`\left(${common}\right)`],
    ]),
    final: r`\left(${other}\right)\left(${common}\right)`,
    common,
    other,
  };
}

/**
 * Pares de números con producto `ac` que se prueban (en orden) hasta llegar al que suma `b`,
 * en LaTeX. Si la lista es larga, se abrevia.
 */
export function pairsMath(ac: number, b: number): string {
  const A = Math.abs(ac);
  const items: string[] = [];
  for (let d = 1; d * d <= A; d++) {
    if (A % d !== 0) continue;
    const e = A / d;
    const [x, y]: [number, number] = ac > 0 ? (b > 0 ? [d, e] : [-d, -e]) : b > 0 ? [-d, e] : [d, -e];
    const sum = x + y;
    const hit = sum === b;
    items.push(r`${fmt.paren(x)}\text{ y }${fmt.paren(y)} \to ${sum}${hit ? r`\ \checkmark` : ''}`);
    if (hit) break;
  }
  const shown = items.length <= 5 ? items : [...items.slice(0, 2), r`\dots`, ...items.slice(-2)];
  return shown.join(r";\quad ");
}

/** Frase que explica los signos de los dos números del método del producto. */
export function signReasoning(ac: number, b: number): string {
  return ac > 0
    ? r`Como $ac$ es positivo, los dos números tienen el mismo signo; y como $b$ es ${b > 0 ? 'positivo' : 'negativo'}, los dos son ${b > 0 ? 'positivos' : 'negativos'}.`
    : r`Como $ac$ es negativo, los números tienen signos distintos, y el de mayor valor absoluto lleva el signo de $b$.`;
}

/* -------------------------------------------------------------------------- */
/*  Opción múltiple con distractores verificados                               */
/* -------------------------------------------------------------------------- */

export interface Cand {
  tex: string;
  poly: Poly;
  why: string;
}

/** Elige hasta `n` distractores cuyo desarrollo sea distinto del objetivo y entre sí. */
export function pickDistractors(rng: Rng, target: Poly, correctTex: string, cands: Cand[], n = 3): Cand[] {
  const seen: Poly[] = [target];
  const out: Cand[] = [];
  for (const c of rng.shuffle(cands)) {
    if (c.tex === correctTex || seen.some((s) => s.equals(c.poly))) continue;
    seen.push(c.poly);
    out.push(c);
    if (out.length === n) break;
  }
  return out;
}

/* -------------------------------------------------------------------------- */
/*  Figuras de áreas                                                           */
/* -------------------------------------------------------------------------- */

type Col = 'azul' | 'rojo' | 'verde' | 'naranja' | 'morado' | 'gris';

/** Contorno de un rectángulo con segmentos. */
export function rect(x0: number, y0: number, x1: number, y1: number, color: Col, dashed = false): GraphSegment[] {
  return [
    { from: [x0, y0], to: [x1, y0], color, dashed },
    { from: [x1, y0], to: [x1, y1], color, dashed },
    { from: [x1, y1], to: [x0, y1], color, dashed },
    { from: [x0, y1], to: [x0, y0], color, dashed },
  ];
}

export const lab = (x: number, y: number, text: string, color?: Col): GraphLabel => ({ x, y, text, color });
