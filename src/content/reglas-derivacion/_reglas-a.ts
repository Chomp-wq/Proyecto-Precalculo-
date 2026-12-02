/**
 * Auxiliares compartidos por los temas de «Reglas de derivación» (primera mitad).
 *
 * Álgebra mínima de «sumas de potencias»: c·x^p con c y p racionales (p puede ser negativo o
 * fraccionario). Sirve para derivar con la regla de la potencia, para mostrar la función en forma
 * de potencia o de radical/fracción, y para escribir la respuesta en sintaxis del motor.
 */
import { Frac, ex, fmt } from '@/content/kit';
import type { Rng } from '@/core/types';

export type Num = number | Frac;

/** Racional a partir de un número (o dos). */
export const fr = (n: Num, d = 1): Frac => (n instanceof Frac ? n.div(d) : Frac.of(n, d));

/** Término c·x^p. */
export interface PT {
  c: Frac;
  p: Frac;
}

export const pt = (c: Num, p: Num): PT => ({ c: fr(c), p: fr(p) });

/** Derivada del término (regla de la potencia). Si es constante, el coeficiente queda en 0. */
export const dTerm = (t: PT): PT => ({ c: t.c.mul(t.p), p: t.p.sub(1) });

/** Derivada de una suma de términos, sin los ceros. */
export const dList = (ts: PT[]): PT[] => ts.map(dTerm).filter((t) => !t.c.isZero());

/** Evalúa la suma en x = a (a racional, resultado exacto solo si las potencias son racionales). */
export function evalList(ts: PT[], a: Frac): Frac {
  let s = Frac.ZERO;
  for (const t of ts) {
    if (t.p.isInt()) s = s.add(t.c.mul(a.pow(t.p.n)));
    else {
      // exponente fraccionario: a debe ser una potencia n-ésima exacta
      const root = Math.round(Math.pow(a.toNumber(), 1 / t.p.d));
      if (Math.pow(root, t.p.d) !== a.toNumber()) throw new Error(`evalList: ${a.toLatex()} no es una potencia exacta de grado ${t.p.d}`);
      s = s.add(t.c.mul(Frac.of(root).pow(t.p.n)));
    }
  }
  return s;
}

/* -------------------------------------------------------------------------- */
/*  Forma de potencia                                                          */
/* -------------------------------------------------------------------------- */

/** `x^{p}` en LaTeX ('' si p = 0, 'x' si p = 1). */
export function powTex(p: Frac, v = 'x'): string {
  if (p.isZero()) return '';
  if (p.equals(1)) return v;
  return `${v}^{${p.toLatex()}}`;
}

/** `x^p` en sintaxis del motor. */
export function powEx(p: Frac, v = 'x'): string {
  if (p.isZero()) return '';
  if (p.equals(1)) return v;
  if (p.isInt() && p.n > 1) return `${v}^${p.n}`;
  return `${v}^(${p.toExpr()})`;
}

/** Suma de términos en LaTeX (forma de potencia). */
export const sumTex = (ts: PT[]): string => fmt.terms(ts.map((t): [Frac, string] => [t.c, powTex(t.p)]));

/** Suma de términos en sintaxis del motor (forma de potencia). */
export const sumEx = (ts: PT[]): string => ex.terms(ts.map((t): [Frac, string] => [t.c, powEx(t.p)]));

/** Un solo término en LaTeX (con su signo). */
export const termTex = (t: PT): string => sumTex([t]);

/* -------------------------------------------------------------------------- */
/*  Forma de radical / fracción                                                */
/* -------------------------------------------------------------------------- */

/** x^q (q > 0) como radical: √x, ∛(x²), x√x… */
export function xRadTex(q: Frac): string {
  if (q.isInt()) return powTex(q);
  const k = Math.floor(q.toNumber());
  const rem = q.sub(k);
  const m = rem.n;
  const n = rem.d;
  const root = n === 2 ? (m === 1 ? String.raw`\sqrt{x}` : String.raw`\sqrt{x^{${m}}}`) : m === 1 ? String.raw`\sqrt[${n}]{x}` : String.raw`\sqrt[${n}]{x^{${m}}}`;
  return k === 0 ? root : `${powTex(Frac.of(k))}${root}`;
}

export function xRadEx(q: Frac): string {
  if (q.isInt()) return powEx(q);
  const k = Math.floor(q.toNumber());
  const rem = q.sub(k);
  const m = rem.n;
  const n = rem.d;
  const xm = m === 1 ? 'x' : `x^${m}`;
  const root = n === 2 ? `sqrt(${xm})` : `root(${n}, ${xm})`;
  return k === 0 ? root : `${powEx(Frac.of(k))}*${root}`;
}

/** Término con coeficiente POSITIVO `c` y exponente p, escrito con radicales y fracciones. */
export function termRadTex(c: Frac, p: Frac): string {
  if (p.sign() >= 0) {
    const core = p.isZero() ? '' : xRadTex(p);
    return fmt.coef(c, core);
  }
  const den = xRadTex(p.neg());
  return String.raw`\frac{${c.n}}{${c.d > 1 ? c.d : ''}${den}}`;
}

export function termRadEx(c: Frac, p: Frac): string {
  if (p.sign() >= 0) {
    if (p.isZero()) return ex.num(c);
    const core = xRadEx(p);
    const cc = c.equals(1) ? '' : c.isInt() ? `${c.n}*` : `(${c.toExpr()})*`;
    return `${cc}${core}`;
  }
  const den = xRadEx(p.neg());
  return `${c.n}/(${c.d > 1 ? `${c.d}*` : ''}${den})`;
}

/** Une piezas con sus signos: `a - b + c`. */
export function joinSigned(parts: { neg: boolean; s: string }[]): string {
  return parts.map((q, i) => (i === 0 ? (q.neg ? `-${q.s}` : q.s) : `${q.neg ? '-' : '+'} ${q.s}`)).join(' ');
}

/** Suma en LaTeX con radicales y fracciones en lugar de exponentes fraccionarios o negativos. */
export function sumRadTex(ts: PT[]): string {
  return joinSigned(ts.filter((t) => !t.c.isZero()).map((t) => ({ neg: t.c.sign() < 0, s: termRadTex(t.c.abs(), t.p) })));
}

/** Lo mismo en sintaxis del motor (para el oráculo). */
export function sumRadEx(ts: PT[]): string {
  return joinSigned(ts.filter((t) => !t.c.isZero()).map((t) => ({ neg: t.c.sign() < 0, s: termRadEx(t.c.abs(), t.p) })));
}

/** ¿El término se escribe distinto en forma de radical/fracción (exponente negativo o fraccionario)? */
export const needsRad = (t: PT): boolean => t.p.sign() < 0 || !t.p.isInt();

/* -------------------------------------------------------------------------- */
/*  Lectura en voz natural / texto                                             */
/* -------------------------------------------------------------------------- */

/** ¿Alguna potencia exige x > 0 para estar definida con comodidad (exponente fraccionario)? */
export const needsPositive = (ts: PT[]): boolean => ts.some((t) => !t.p.isInt());

/** Dominio de muestreo para respuestas con raíces. */
export const POS_DOMAIN: Record<string, [number, number]> = { x: [0.2, 9] };

/* -------------------------------------------------------------------------- */
/*  Líneas de derivación término a término                                     */
/* -------------------------------------------------------------------------- */

/**
 * Bloque alineado con la derivada de cada término:
 *   (3x^{4})′ = 12x^{3}
 * `show` decide cómo escribir cada término original (potencia por omisión).
 */
export function derivAligned(ts: PT[], show: (t: PT) => string = termTex): string {
  const lines = ts.map((t) => {
    const d = dTerm(t);
    const rhs = d.c.isZero() ? '0' : termTex(d);
    return String.raw`\left(${show(t)}\right)' &= ${rhs}`;
  });
  return lines.length === 1 ? lines[0].replace('&=', '=') : String.raw`\begin{aligned} ${lines.join(String.raw` \\ `)} \end{aligned}`;
}

/* -------------------------------------------------------------------------- */
/*  Generación de sumas de potencias                                           */
/* -------------------------------------------------------------------------- */

/** Entero no nulo con signo al azar en [-max, max]. */
export const randCoef = (rng: Rng, max: number): number => rng.intNZ(-max, max);

/** Coeficiente fraccionario «amable» con signo al azar. */
export function randFracCoef(rng: Rng): Frac {
  const base = rng.pick([Frac.of(1, 2), Frac.of(3, 2), Frac.of(1, 3), Frac.of(2, 3), Frac.of(1, 4), Frac.of(3, 4), Frac.of(5, 2), Frac.of(1, 5), Frac.of(4, 3)]);
  return rng.bool() ? base : base.neg();
}

/**
 * Suma de potencias con los exponentes dados (se ordenan de mayor a menor).
 * `frac`: probabilidad de que un coeficiente sea fraccionario en lugar de entero.
 */
export function randTerms(rng: Rng, exps: readonly Num[], max: number, frac = 0): PT[] {
  const list = exps.map((e) => fr(e)).sort((a, b) => b.cmp(a));
  return list.map((p) => ({ c: rng.bool(frac) ? randFracCoef(rng) : Frac.of(randCoef(rng, max)), p }));
}

/** Aplica la derivada término a término y devuelve los términos NO nulos. */
export const derivTerms = dList;

/** Bloque alineado a partir de pares [izquierda, derecha]; con una sola fila no usa `aligned`. */
export function alignedRows(rows: [string, string][]): string {
  if (rows.length === 1) return `${rows[0][0]} = ${rows[0][1]}`;
  return String.raw`\begin{aligned} ${rows.map(([l, rr]) => `${l} &= ${rr}`).join(String.raw` \\ `)} \end{aligned}`;
}

/* -------------------------------------------------------------------------- */
/*  Álgebra de sumas de potencias (para productos)                             */
/* -------------------------------------------------------------------------- */

/** Junta términos con el mismo exponente, quita los ceros y ordena de mayor a menor exponente. */
export function ptNorm(list: PT[]): PT[] {
  const map = new Map<string, PT>();
  for (const t of list) {
    const key = t.p.toString();
    const prev = map.get(key);
    map.set(key, prev ? { c: prev.c.add(t.c), p: t.p } : { c: t.c, p: t.p });
  }
  return [...map.values()].filter((t) => !t.c.isZero()).sort((a, b) => b.p.cmp(a.p));
}

export const ptAdd = (a: PT[], b: PT[]): PT[] => ptNorm([...a, ...b]);
export const ptMul = (a: PT[], b: PT[]): PT[] => ptNorm(a.flatMap((x) => b.map((y) => ({ c: x.c.mul(y.c), p: x.p.add(y.p) }))));

/** Factor entre paréntesis si tiene varios términos o empieza con signo negativo. */
export function parTex(list: PT[], rad = false): string {
  const s = rad ? sumRadTex(list) : sumTex(list);
  const multi = list.filter((t) => !t.c.isZero()).length > 1;
  const neg = list.length > 0 && list[0].c.sign() < 0;
  return multi || neg ? String.raw`\left(${s}\right)` : s;
}

export const ptNeg = (a: PT[]): PT[] => a.map((t) => ({ c: t.c.neg(), p: t.p }));

/** Evalúa una suma de potencias enteras en un racional (si algún exponente no es entero lanza error). */
export const ptEvalInt = (ts: PT[], a: Frac): Frac => evalList(ts, a);

/** Fracción grande `\frac{num}{den}`; si el numerador es un solo término negativo, el signo va delante. */
export function bigFracTex(num: PT[], denTex: string): string {
  if (num.length === 1 && num[0].c.sign() < 0) return String.raw`-\frac{${sumTex(ptNeg(num))}}{${denTex}}`;
  return String.raw`\frac{${sumTex(num)}}{${denTex}}`;
}

/** Cierra entre paréntesis (\left \right) una expresión con varios términos o signo inicial. */
export function wrapTex(s: string): string {
  return /^-/.test(s) || /\s[+-]\s/.test(s) ? String.raw`\left(${s}\right)` : s;
}
