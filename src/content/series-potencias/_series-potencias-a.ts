/**
 * Utilidades compartidas por los temas de series de potencias (paquete A):
 * formato de series y familias de series Σ cₙ (x − a)ⁿ con comportamiento en los extremos conocido.
 */
import { Frac, fmt, ex, r } from '@/content/kit';

export const fr = (n: number, d = 1): Frac => Frac.of(n, d);

/* -------------------------------------------------------------------------- */
/*  Potencias de x o de (x − a)                                                */
/* -------------------------------------------------------------------------- */

/** Base `x` o `x - 2` / `x + 3` en LaTeX. */
export function baseTex(a: number): string {
  return a === 0 ? 'x' : `x ${fmt.signed(-a)}`;
}

/** (x − a)^k en LaTeX para `fmt.terms` ('' si k = 0). */
export function basePow(a: number, k: number | string): string {
  if (k === 0) return '';
  if (a === 0) return k === 1 ? 'x' : `x^{${k}}`;
  return k === 1 ? `(${baseTex(a)})` : `(${baseTex(a)})^{${k}}`;
}

/** (x − a)^k en sintaxis del motor para `ex.terms` ('' si k = 0). */
export function basePowEx(a: number, k: number): string {
  if (k === 0) return '';
  if (a === 0) return k === 1 ? 'x' : `x^${k}`;
  const b = `(x ${a > 0 ? '-' : '+'} ${Math.abs(a)})`;
  return k === 1 ? b : `${b}^${k}`;
}

/** Término de una suma de potencias: coeficiente y exponente. */
export interface PTerm {
  c: Frac;
  deg: number;
}

/** Suma de términos en LaTeX, con «+ ⋯» opcional. */
export function termsTex(list: PTerm[], a = 0, cdots = true): string {
  const s = fmt.terms(list.map((t) => [t.c, basePow(a, t.deg)] as [Frac, string]));
  return cdots ? `${s} + \\cdots` : s;
}

/** Suma de términos en sintaxis del motor. */
export function termsEx(list: PTerm[], a = 0): string {
  return ex.terms(list.map((t) => [t.c, basePowEx(a, t.deg)] as [Frac, string]));
}

/** Primeros `count` términos de A·ρⁿ·x^(k + m n). */
export function geoTerms(A: Frac, rho: Frac, k: number, m: number, count: number): PTerm[] {
  return Array.from({ length: count }, (_, n) => ({ c: A.mul(rho.pow(n)), deg: k + m * n }));
}

/** Convierte una serie de términos A ρⁿ en `1/(1 - u)`: texto de `u = ρ x^m`. */
export function uTex(rho: Frac, m: number, a = 0): string {
  return fmt.coef(rho, basePow(a, m).replace(/^\((.*)\)$/, '($1)'));
}

/* -------------------------------------------------------------------------- */
/*  Convergencia en los extremos de Σ εⁿ / n^q                                 */
/* -------------------------------------------------------------------------- */

/** ¿Converge Σ εⁿ · (algo comparable con 1/n^q)? ε = +1 o −1. */
export function pConverges(eps: 1 | -1, q: number): boolean {
  return eps === 1 ? q > 1 : q > 0;
}

/* -------------------------------------------------------------------------- */
/*  Familia de series con extremos conocidos                                   */
/* -------------------------------------------------------------------------- */

/** Factor g(n) que multiplica a (σ k/b)ⁿ en el coeficiente cₙ. */
export interface Den {
  id: string;
  /** Exponente p: g(n) se comporta como 1/n^p (negativo si crece). */
  p: number;
  /** Primer índice de la suma. */
  from: number;
  /** LaTeX del numerador / denominador de g (o null). */
  num: string | null;
  den: string | null;
  /** g(n) en sintaxis del motor, dado el índice. */
  g: (n: string) => string;
  /** |g(n+1)/g(n)| simplificado, en LaTeX. */
  ratio: string;
  /** Texto: por qué la serie Σ 1/g-type converge o no con ε = +1 / ε = −1. */
  pos: string;
  alt: string;
  /** LaTeX del término sin signo ni potencia (para los extremos): 1/d(n) o n. */
  endTerm: string;
}

const POS_HARM = r`es la serie armónica (o comparable con ella) y **diverge**`;
const ALT_OK = r`es alternante, con términos que decrecen hasta $0$: **converge** por la prueba de la serie alternante`;

export const DENS: Record<string, Den> = {
  one: {
    id: 'one', p: 0, from: 0, num: null, den: null, g: () => '1', ratio: '1',
    pos: r`sus términos valen $1$ y no tienden a $0$: **diverge** por la prueba de la divergencia`,
    alt: r`sus términos no tienden a $0$ (valen $\pm 1$): **diverge** por la prueba de la divergencia`,
    endTerm: '1',
  },
  n: {
    id: 'n', p: 1, from: 1, num: null, den: 'n', g: (n) => `1/(${n})`, ratio: r`\frac{n}{n+1}`,
    pos: POS_HARM, alt: ALT_OK, endTerm: r`\frac{1}{n}`,
  },
  n2: {
    id: 'n2', p: 2, from: 1, num: null, den: 'n^{2}', g: (n) => `1/(${n})^2`, ratio: r`\frac{n^{2}}{(n+1)^{2}}`,
    pos: r`es una serie $p$ con $p = 2 > 1$: **converge**`,
    alt: r`converge absolutamente, porque la serie de valores absolutos es una serie $p$ con $p = 2 > 1$`,
    endTerm: r`\frac{1}{n^{2}}`,
  },
  sqrt: {
    id: 'sqrt', p: 0.5, from: 1, num: null, den: r`\sqrt{n}`, g: (n) => `1/sqrt(${n})`, ratio: r`\sqrt{\frac{n}{n+1}}`,
    pos: r`es una serie $p$ con $p = \tfrac{1}{2} \le 1$: **diverge**`, alt: ALT_OK, endTerm: r`\frac{1}{\sqrt{n}}`,
  },
  n1: {
    id: 'n1', p: 1, from: 0, num: null, den: 'n+1', g: (n) => `1/((${n})+1)`, ratio: r`\frac{n+1}{n+2}`,
    pos: r`es la serie armónica con el índice desplazado: **diverge**`, alt: ALT_OK, endTerm: r`\frac{1}{n+1}`,
  },
  n21: {
    id: 'n21', p: 1, from: 0, num: null, den: '2n+1', g: (n) => `1/(2*(${n})+1)`, ratio: r`\frac{2n+1}{2n+3}`,
    pos: r`se compara en el límite con la serie armónica $\sum \frac{1}{n}$: **diverge**`, alt: ALT_OK, endTerm: r`\frac{1}{2n+1}`,
  },
  n1sq: {
    id: 'n1sq', p: 2, from: 0, num: null, den: '(n+1)^{2}', g: (n) => `1/((${n})+1)^2`, ratio: r`\frac{(n+1)^{2}}{(n+2)^{2}}`,
    pos: r`es una serie $p$ con $p = 2 > 1$ (con el índice desplazado): **converge**`,
    alt: r`converge absolutamente, porque la serie de valores absolutos es una serie $p$ con $p = 2$`,
    endTerm: r`\frac{1}{(n+1)^{2}}`,
  },
  n2p1: {
    id: 'n2p1', p: 2, from: 0, num: null, den: 'n^{2}+1', g: (n) => `1/((${n})^2+1)`, ratio: r`\frac{n^{2}+1}{(n+1)^{2}+1}`,
    pos: r`se compara con la serie $p$ $\sum \frac{1}{n^{2}}$ ($p = 2 > 1$): **converge**`,
    alt: r`converge absolutamente, porque la serie de valores absolutos se compara con $\sum \frac{1}{n^{2}}$`,
    endTerm: r`\frac{1}{n^{2}+1}`,
  },
  numn: {
    id: 'numn', p: -1, from: 1, num: 'n', den: null, g: (n) => `(${n})`, ratio: r`\frac{n+1}{n}`,
    pos: r`sus términos crecen y no tienden a $0$: **diverge** por la prueba de la divergencia`,
    alt: r`sus términos no tienden a $0$ (su valor absoluto es $n$): **diverge** por la prueba de la divergencia`,
    endTerm: 'n',
  },
  numn1: {
    id: 'numn1', p: -1, from: 0, num: '(n+1)', den: null, g: (n) => `((${n})+1)`, ratio: r`\frac{n+2}{n+1}`,
    pos: r`sus términos crecen y no tienden a $0$: **diverge** por la prueba de la divergencia`,
    alt: r`sus términos no tienden a $0$ (su valor absoluto es $n+1$): **diverge** por la prueba de la divergencia`,
    endTerm: '(n+1)',
  },
};

/** Serie Σ σⁿ (k/b)ⁿ g(n) (x − a)ⁿ. Radio R = b/k. */
export interface PSeries {
  a: number;
  sigma: 1 | -1;
  /** R = b / k (b, k enteros positivos y primos entre sí). */
  b: number;
  k: number;
  den: Den;
}

export const radiusOf = (s: PSeries): Frac => Frac.of(s.b, s.k);

/** Coeficiente cₙ en sintaxis del motor (para el oráculo), dado el índice como texto. */
export function pCoefEx(s: PSeries, n: string): string {
  const parts: string[] = [];
  if (s.sigma === -1) parts.push(`(-1)^(${n})`);
  if (s.k !== 1 || s.b !== 1) parts.push(`(${s.k}/${s.b})^(${n})`);
  parts.push(s.den.g(n));
  return parts.join('*');
}

/** Término general (con la potencia de x − a) en LaTeX. */
export function pTermTex(s: PSeries): string {
  const num: string[] = [];
  if (s.den.num) num.push(s.den.num);
  if (s.sigma === -1) num.push(r`(-1)^{n}`);
  if (s.k > 1) num.push(`${s.k}^{n}`);
  num.push(s.a === 0 ? 'x^{n}' : `(${baseTex(s.a)})^{n}`);
  const den: string[] = [];
  if (s.b > 1) den.push(`${s.b}^{n}`);
  if (s.den.den) den.push(s.b > 1 && s.den.den.includes("+") && !s.den.den.startsWith("(") ? `(${s.den.den})` : s.den.den);
  const top = num.join(' ');
  return den.length ? r`\frac{${top}}{${den.join(' ')}}` : top;
}

export const pSumTex = (s: PSeries): string => r`\sum_{n=${s.den.from}}^{\infty} ${pTermTex(s)}`;

/** Convergencia en el extremo derecho (z = +1) o izquierdo (z = −1). */
export function endConverges(s: PSeries, z: 1 | -1): boolean {
  return pConverges((s.sigma * z) as 1 | -1, s.den.p);
}

/** Serie numérica que queda al sustituir el extremo (ε = σ z), en LaTeX. */
export function endSeriesTex(den: Den, eps: 1 | -1): string {
  const head = r`\sum_{n=${den.from}}^{\infty}`;
  if (den.num || den.id === 'one') {
    return eps === 1 ? r`${head} ${den.endTerm}` : r`${head} (-1)^{n}${den.endTerm === '1' ? '' : ` ${den.endTerm}`}`;
  }
  return eps === 1 ? r`${head} ${den.endTerm}` : r`${head} (-1)^{n} ${den.endTerm}`;
}

/** Texto (LaTeX) del número a (± R) como extremo. */
export const endpointTex = (x: Frac): string => fmt.num(x);
