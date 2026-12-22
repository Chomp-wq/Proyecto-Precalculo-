/**
 * Utilidades compartidas por los temas del paquete `series-potencias-b`
 * (series de Maclaurin importantes, binomial, polinomios de Taylor y aplicaciones).
 * Los archivos que empiezan con `_` no cuentan como temas.
 */
import { ans, Frac, fmt, ex, diff, toExpr } from '@/content/kit';
import type { NumberAnswer } from '@/core/types';

/** Entero o fracción a `Frac`. */
export const F = (n: number | Frac, d = 1): Frac => (n instanceof Frac ? n : Frac.of(n, d));

/** n! (n pequeño). */
export function fact(n: number): number {
  let p = 1;
  for (let i = 2; i <= n; i++) p *= i;
  return p;
}

/** Respuesta numérica exacta: `ans.num` si es entero y `ans.frac` si no. */
export function numAns(f: Frac): NumberAnswer {
  return f.isInt() ? ans.num(f.toNumber()) : ans.frac(f);
}

/* -------------------------------------------------------------------------- */
/*  Las cinco series de Maclaurin importantes                                  */
/* -------------------------------------------------------------------------- */

export type BaseKey = 'exp' | 'sen' | 'cos' | 'ln' | 'atan';
export const BASE_KEYS: BaseKey[] = ['exp', 'sen', 'cos', 'ln', 'atan'];

/** Exponente (de u) del i-ésimo término distinto de cero (i = 0, 1, 2…). */
export function basePower(key: BaseKey, i: number): number {
  switch (key) {
    case 'exp': return i;
    case 'sen': return 2 * i + 1;
    case 'cos': return 2 * i;
    case 'ln': return i + 1;
    default: return 2 * i + 1;
  }
}

/** Signo del término con exponente p. */
function baseSign(key: BaseKey, p: number): 1 | -1 {
  switch (key) {
    case 'exp': return 1;
    case 'sen':
    case 'atan': return ((p - 1) / 2) % 2 === 0 ? 1 : -1;
    case 'cos': return (p / 2) % 2 === 0 ? 1 : -1;
    default: return p % 2 === 1 ? 1 : -1; // ln(1 + u)
  }
}

/** Coeficiente de u^p en la serie de Maclaurin de la función base (p debe ser un exponente permitido). */
export function baseCoef(key: BaseKey, p: number): Frac {
  const s = baseSign(key, p);
  return key === 'exp' || key === 'sen' || key === 'cos' ? Frac.of(s, fact(p)) : Frac.of(s, p);
}

/** Un término de una serie en x: c·x^k (p es el exponente de u del que viene). */
export interface STerm {
  c: Frac;
  k: number;
  p: number;
}

/**
 * Primeros `count` términos distintos de cero de `x^s · base(a·x^m)`.
 * El coeficiente de x^(s + m·p) es baseCoef(p) · a^p.
 */
export function seriesTerms(key: BaseKey, a: Frac, m: number, count: number, s = 0): STerm[] {
  const out: STerm[] = [];
  for (let i = 0; i < count; i++) {
    const p = basePower(key, i);
    out.push({ c: baseCoef(key, p).mul(a.pow(p)), k: s + m * p, p });
  }
  return out;
}

/* -------------------------------------------------------------------------- */
/*  Formato                                                                    */
/* -------------------------------------------------------------------------- */

const monoTex = (k: number): string => (k === 0 ? '' : k === 1 ? 'x' : `x^{${k}}`);
const monoEx = (k: number): string => (k === 0 ? '' : k === 1 ? 'x' : `x^${k}`);

/** Suma de términos en potencias crecientes (LaTeX). */
export function termsTex(ts: readonly { c: Frac; k: number }[]): string {
  return fmt.terms(ts.map((t) => [t.c, monoTex(t.k)] as const));
}

/** Suma de términos en potencias crecientes (sintaxis del motor). */
export function termsEx(ts: readonly { c: Frac; k: number }[]): string {
  return ex.terms(ts.map((t) => [t.c, monoEx(t.k)] as const));
}

/** Argumento a·x^m en LaTeX (`2x`, `-x^{2}`, `\frac{1}{2}x`). */
export function argTex(a: Frac, m: number, s = 0): string {
  void s;
  return fmt.coef(a, monoTex(m));
}

/** Argumento a·x^m en sintaxis del motor. */
export function argEx(a: Frac, m: number): string {
  return ex.coef(a, monoEx(m));
}

const wrapFn = (name: string, u: string): string => (u === 'x' ? `${name} x` : `${name}(${u})`);

/** La función base evaluada en a·x^m, en LaTeX: `e^{2x}`, `\sen(x^{2})`, `\ln(1 - x)`… */
export function baseTex(key: BaseKey, a: Frac, m: number): string {
  const u = argTex(a, m);
  switch (key) {
    case 'exp': return `e^{${u}}`;
    case 'sen': return wrapFn('\\sen', u);
    case 'cos': return wrapFn('\\cos', u);
    case 'ln': return `\\ln(${fmt.terms([[1, ''], [a, monoTex(m)]])})`;
    default: return wrapFn('\\arctan', u);
  }
}

/** La función base evaluada en a·x^m, en sintaxis del motor. */
export function baseEx(key: BaseKey, a: Frac, m: number): string {
  const u = argEx(a, m);
  switch (key) {
    case 'exp': return `e^(${u})`;
    case 'sen': return `sin(${u})`;
    case 'cos': return `cos(${u})`;
    case 'ln': return `ln(${ex.terms([[1, ''], [a, monoEx(m)]])})`;
    default: return `arctan(${u})`;
  }
}

/** La función base en la variable u (para recordar la serie): `e^{u}`, `\ln(1 + u)`… */
export function baseTexU(key: BaseKey): string {
  switch (key) {
    case 'exp': return 'e^{u}';
    case 'sen': return '\\sen u';
    case 'cos': return '\\cos u';
    case 'ln': return '\\ln(1 + u)';
    default: return '\\arctan u';
  }
}

/** Un término de la serie base en `u`, con u sustituida por `uTex` (entre paréntesis si hace falta). */
function rawBody(key: BaseKey, p: number, uTex: string): string {
  if (p === 0) return '';
  const u = /^[a-z]$/.test(uTex) ? uTex : `(${uTex})`;
  const pow = p === 1 ? u : `${u}^{${p}}`;
  const fac = key === 'exp' || key === 'sen' || key === 'cos';
  const den = fac ? fact(p) : p;
  if (den === 1) return pow;
  return `\\frac{${pow}}{${fac ? `${p}!` : p}}`;
}

/**
 * Serie base escrita término a término con `u` sustituida por `uTex`, sin simplificar:
 * `1 + (-x) + \frac{(-x)^{2}}{2!} + …`. `count` términos distintos de cero.
 */
export function rawSeriesTex(key: BaseKey, uTex: string, count: number): string {
  const items: [number, string][] = [];
  for (let i = 0; i < count; i++) {
    const p = basePower(key, i);
    items.push([baseSign(key, p), rawBody(key, p, uTex)]);
  }
  return fmt.terms(items);
}

/** Un solo término (el de u^p) de la serie base, con su signo, con `u` sustituida por `uTex`. */
export function rawTermTex(key: BaseKey, p: number, uTex: string): string {
  return fmt.terms([[baseSign(key, p), rawBody(key, p, uTex)]]);
}

/** Nombre hablado de la función base. */
export const BASE_NAME: Record<BaseKey, string> = {
  exp: 'la exponencial',
  sen: 'el seno',
  cos: 'el coseno',
  ln: 'el logaritmo natural de uno más u',
  atan: 'el arco tangente',
};

/* -------------------------------------------------------------------------- */
/*  Series truncadas como arreglos (potencias crecientes)                      */
/* -------------------------------------------------------------------------- */

/** Coeficientes de x^0..x^D de `base(a·x^m)` (los demás, 0). */
export function seriesArray(key: BaseKey, a: Frac, m: number, D: number): Frac[] {
  const arr: Frac[] = Array.from({ length: D + 1 }, () => Frac.ZERO);
  for (let i = 0; i < 40; i++) {
    const p = basePower(key, i);
    if (m * p > D) break;
    arr[m * p] = baseCoef(key, p).mul(a.pow(p));
  }
  return arr;
}

/** Producto de dos series truncado al grado D. */
export function mulTrunc(A: readonly Frac[], B: readonly Frac[], D: number): Frac[] {
  const out: Frac[] = Array.from({ length: D + 1 }, () => Frac.ZERO);
  for (let i = 0; i <= D; i++) for (let j = 0; i + j <= D; j++) out[i + j] = out[i + j].add(A[i].mul(B[j]));
  return out;
}

/** Términos distintos de cero de un arreglo de coeficientes. */
export function arrayTerms(arr: readonly Frac[]): { c: Frac; k: number }[] {
  const out: { c: Frac; k: number }[] = [];
  arr.forEach((c, k) => {
    if (!c.isZero()) out.push({ c, k });
  });
  return out;
}

/* -------------------------------------------------------------------------- */
/*  Raíces racionales y dominios de validez                                    */
/* -------------------------------------------------------------------------- */

/** Raíz cuadrada exacta de una fracción no negativa, o null si no es un cuadrado racional. */
export function fracSqrt(f: Frac): Frac | null {
  const sn = Math.round(Math.sqrt(f.n));
  const sd = Math.round(Math.sqrt(f.d));
  return sn * sn === f.n && sd * sd === f.d ? Frac.of(sn, sd) : null;
}

/**
 * Conjunto de x donde la serie de `base(a·x^m)` (m = 1 o 2) coincide con la función.
 * exp, sen, cos: todo R. ln(1 + u): −1 < u ≤ 1. arctan u: |u| ≤ 1.
 */
export function validity(
  key: BaseKey,
  a: Frac,
  m: number,
): { all: true } | { all: false; r: Frac; loClosed: boolean; hiClosed: boolean } {
  if (key === 'exp' || key === 'sen' || key === 'cos') return { all: true };
  const base = a.abs().inv();
  const rad = m === 1 ? base : fracSqrt(base);
  if (rad === null || (m !== 1 && m !== 2)) throw new Error(`validity: radio no racional (a = ${a.toString()}, m = ${m})`);
  if (key === 'atan') return { all: false, r: rad, loClosed: true, hiClosed: true };
  // ln(1 + u): u = a·x^m con −1 < u ≤ 1
  if (m === 1) return a.sign() > 0 ? { all: false, r: rad, loClosed: false, hiClosed: true } : { all: false, r: rad, loClosed: true, hiClosed: false };
  return a.sign() > 0 ? { all: false, r: rad, loClosed: true, hiClosed: true } : { all: false, r: rad, loClosed: false, hiClosed: false };
}

/**
 * ¿Puede el arnés derivar `f` simbólicamente `degree` veces? (El motor rechaza expresiones de más de
 * 1000 caracteres, y las derivadas de orden alto de productos crecen rápido.) Sirve para no emitir
 * un oráculo de Taylor imposible de comprobar.
 */
export function taylorOracleOk(f: string, degree: number): boolean {
  try {
    let e = f;
    for (let k = 1; k <= degree; k++) {
      e = toExpr(diff(e, 'x'));
      if (e.length > 950) return false;
    }
    return true;
  } catch {
    return false;
  }
}
