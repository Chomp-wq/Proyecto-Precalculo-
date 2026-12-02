/**
 * Utilidades compartidas por los temas `transformaciones-b` (composición, descomposición,
 * uno a uno, inversa y gráfica de la inversa).
 *
 * Una función `Fn` sabe escribirse en LaTeX (para mostrar), en sintaxis del motor (para respuestas
 * y oráculos) y evaluarse de forma exacta con `Frac`.
 */
import { Frac, Poly, fmt, ex, isPerfectSquare } from '@/content/kit';

/* -------------------------------------------------------------------------- */
/*  Ayudas de texto                                                            */
/* -------------------------------------------------------------------------- */

/** ¿Hay un `+` o `-` fuera de llaves y paréntesis (o el texto empieza con signo)? */
export function hasTopSum(raw: string): boolean {
  const s = raw.split('\\left|').join('(').split('\\right|').join(')');
  if (s.startsWith('-')) return true;
  let depth = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '(' || c === '{' || c === '[') depth++;
    else if (c === ')' || c === '}' || c === ']') depth--;
    else if (depth === 0 && i > 0 && (c === '+' || c === '-')) return true;
  }
  return false;
}

/** Paréntesis (grandes si hay fracciones). */
export function parenTex(s: string): string {
  return s.includes('\\frac') ? `\\left(${s}\\right)` : `(${s})`;
}

/** Base de una potencia: sin paréntesis solo si es una letra o un entero positivo. */
export function baseTex(s: string): string {
  if (/^([a-z]|\d+)$/.test(s) || isGrouped(s)) return s;
  return parenTex(s);
}

/** ¿`s` es un único grupo `\left( … \right)`? */
export function isGrouped(s: string): boolean {
  if (!s.startsWith('\\left(') || !s.endsWith('\\right)')) return false;
  let depth = 0;
  const re = /\\left\(|\\right\)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s)) !== null) {
    depth += m[0] === '\\left(' ? 1 : -1;
    if (depth === 0 && m.index + m[0].length < s.length) return false;
  }
  return depth === 0;
}

/** Envuelve en paréntesis una expresión del motor salvo que sea un átomo. */
export function wrapEx(s: string): string {
  return /^([A-Za-z]|\d+(\.\d+)?)$/.test(s) ? s : `(${s})`;
}

/** Si `s` es exactamente `\frac{1}{D}`, devuelve D. */
export function unitFracDen(s: string): string | null {
  const m = /^\\frac\{1\}\{(.+)\}$/.exec(s);
  if (!m) return null;
  let depth = 0;
  for (const ch of m[1]) {
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth < 0) return null;
    }
  }
  return depth === 0 ? m[1] : null;
}

/** `a·arg + b` en LaTeX, con los paréntesis que hagan falta. */
export function affTex(a: number | Frac, b: number | Frac, arg: string): string {
  const aOne = a instanceof Frac ? a.equals(1) : a === 1;
  const body = aOne ? arg : arg === '0' ? '(0)' : hasTopSum(arg) ? parenTex(arg) : arg;
  return fmt.terms([[a, body], [b, '']]);
}

/** `a·arg + b` en sintaxis del motor. */
export function affEx(a: number | Frac, b: number | Frac, arg: string): string {
  return ex.terms([[a, wrapEx(arg)], [b, '']]);
}

/* -------------------------------------------------------------------------- */
/*  Funciones                                                                  */
/* -------------------------------------------------------------------------- */

export interface Fn {
  /** LaTeX de la función evaluada en `arg` (LaTeX). */
  tex(arg: string): string;
  /** Sintaxis del motor de la función evaluada en `arg` (sintaxis del motor). */
  ex(arg: string): string;
  /** Valor exacto, o `null` si no está definida o no es racional. */
  ev(v: Frac): Frac | null;
  poly?: Poly;
}

/** Función polinomial. */
export function polyFn(p: Poly): Fn {
  return {
    poly: p,
    tex(arg) {
      if (p.degree === 1) {
        const den = unitFracDen(arg);
        const a = p.coef(1);
        const b = p.coef(0);
        if (den !== null && a.isInt()) {
          const mag = Math.abs(a.n);
          const head = `${a.n < 0 ? '-' : ''}\\frac{${mag}}{${den}}`;
          return b.isZero() ? head : `${head} ${fmt.signed(b)}`;
        }
      }
      const items: [Frac, string][] = [];
      for (let k = p.degree; k >= 0; k--) {
        const c = p.coef(k);
        if (c.isZero()) continue;
        let body = '';
        if (k === 1) body = arg === '0' ? '(0)' : hasTopSum(arg) ? parenTex(arg) : arg;
        else if (k >= 2) body = `${arg === '0' ? '(0)' : baseTex(arg)}^{${k}}`;
        items.push([c, body]);
      }
      return fmt.terms(items.length ? items : [[0, '']]);
    },
    ex(arg) {
      const w = wrapEx(arg);
      const items: [Frac, string][] = [];
      for (let k = p.degree; k >= 0; k--) {
        const c = p.coef(k);
        if (c.isZero()) continue;
        items.push([c, k === 0 ? '' : k === 1 ? w : `${w}^${k}`]);
      }
      return ex.terms(items.length ? items : [[0, '']]);
    },
    ev: (v) => p.eval(v),
  };
}

/** a x + b. */
export const lin = (a: number | Frac, b: number | Frac): Fn => polyFn(Poly.of(a, b));
/** x^n. */
export const pow = (n: number): Fn => polyFn(Poly.monomial(1, n));

function exactSqrt(v: Frac): Frac | null {
  if (v.sign() < 0) return null;
  if (!isPerfectSquare(v.n) || !isPerfectSquare(v.d)) return null;
  return Frac.of(Math.round(Math.sqrt(v.n)), Math.round(Math.sqrt(v.d)));
}

/** √(a x + b). */
export function sqrtAff(a: number | Frac = 1, b: number | Frac = 0): Fn {
  const A = Frac.from(a);
  const B = Frac.from(b);
  return {
    tex: (arg) => `\\sqrt{${affTex(a, b, arg)}}`,
    ex: (arg) => `sqrt(${affEx(a, b, arg)})`,
    ev: (v) => exactSqrt(A.mul(v).add(B)),
  };
}

/** c / (a x + b). */
export function recipAff(c: number | Frac = 1, a: number | Frac = 1, b: number | Frac = 0): Fn {
  const C = Frac.from(c);
  const A = Frac.from(a);
  const B = Frac.from(b);
  return {
    tex: (arg) => `\\frac{${fmt.num(c)}}{${affTex(a, b, arg)}}`,
    ex: (arg) => `(${ex.num(c)})/(${affEx(a, b, arg)})`,
    ev(v) {
      const d = A.mul(v).add(B);
      return d.isZero() ? null : C.div(d);
    },
  };
}

/** |a x + b|. */
export function absAff(a: number | Frac = 1, b: number | Frac = 0): Fn {
  const A = Frac.from(a);
  const B = Frac.from(b);
  return {
    tex: (arg) => `\\left|${affTex(a, b, arg)}\\right|`,
    ex: (arg) => `abs(${affEx(a, b, arg)})`,
    ev: (v) => A.mul(v).add(B).abs(),
  };
}

/** Evalúa f(v) con enteros: devuelve un entero o `null`. */
export function evInt(f: Fn, v: number): number | null {
  const y = f.ev(Frac.of(v));
  return y !== null && y.isInt() ? y.n : null;
}

/* -------------------------------------------------------------------------- */
/*  Intervalos numéricos (para dominios y rangos con verificación)             */
/* -------------------------------------------------------------------------- */

export interface Piece {
  lo: number;
  hi: number;
  loClosed: boolean;
  hiClosed: boolean;
}

export const piece = (lo: number, hi: number, loClosed = false, hiClosed = false): Piece => ({
  lo,
  hi,
  loClosed,
  hiClosed,
});

const endTex = (v: number): string => (v === Infinity ? 'inf' : v === -Infinity ? '-inf' : String(v));

/** Notación de la respuesta (`(-inf, 2] U (3, inf)`). */
export function piecesEx(ps: Piece[]): string {
  return ex.union(...ps.map((p) => ex.interval(endTex(p.lo) as never, endTex(p.hi) as never, p.loClosed, p.hiClosed)));
}

/** LaTeX del intervalo o unión de intervalos. */
export function piecesTex(ps: Piece[]): string {
  return fmt.union(...ps.map((p) => fmt.interval(endTex(p.lo) as never, endTex(p.hi) as never, p.loClosed, p.hiClosed)));
}

/** ¿x está en la unión? */
export function inPieces(ps: Piece[], x: number): boolean {
  return ps.some((p) => (x > p.lo || (p.loClosed && x === p.lo)) && (x < p.hi || (p.hiClosed && x === p.hi)));
}

/** Composición de funciones: outer(inner(x)). */
export function compose(outer: Fn, inner: Fn): Fn {
  return {
    tex: (arg) => outer.tex(inner.tex(arg)),
    ex: (arg) => outer.ex(inner.ex(arg)),
    ev(v) {
      const w = inner.ev(v);
      return w === null ? null : outer.ev(w);
    },
  };
}
