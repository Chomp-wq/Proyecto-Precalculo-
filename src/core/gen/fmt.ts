/**
 * Formato LaTeX (para MOSTRAR) y sintaxis del motor (para RESPUESTAS).
 *  - `fmt.*` produce LaTeX para el enunciado, los pasos y `answerLatex`.
 *  - `ex.*`  produce texto que entiende el parser de `@/core/math` (`3x^2 - x + 5`, `-3/4`, `sqrt(2)/2`).
 * Ambos comparten semántica: mismas entradas ⇒ mismo valor numérico.
 */
import { Frac, type Numeric } from './frac';
import { radExpr, radLatex, sqrtFracParts, sqrtParts } from './radical';

/** Un elemento "mostrable": número, fracción o texto ya escrito. */
export type Item = Numeric | string;

const isFrac = (x: Numeric): x is Frac => x instanceof Frac;
const isNeg = (x: Numeric): boolean => (isFrac(x) ? x.sign() < 0 : x < 0);
const absN = (x: Numeric): Numeric => (isFrac(x) ? x.abs() : Math.abs(x));
const isZ = (x: Numeric): boolean => (isFrac(x) ? x.isZero() : x === 0);
const isOne = (x: Numeric): boolean => (isFrac(x) ? x.n === 1 && x.d === 1 : x === 1);
const isNonIntFrac = (x: Numeric): boolean => isFrac(x) && !x.isInt();

/** Decimal con hasta 6 cifras y sin ceros sobrantes. */
function decStr(x: number): string {
  if (!Number.isFinite(x)) throw new Error(`fmt: valor no finito (${x})`);
  if (Number.isInteger(x)) return String(x === 0 ? 0 : x);
  let s = x.toFixed(6).replace(/\.?0+$/, '');
  if (s === '-0' || s === '') s = '0';
  return s;
}

function toNumber(x: Numeric): number {
  return isFrac(x) ? x.toNumber() : x;
}

/** Agrupa los miles con `sep` en la parte entera de una cadena numérica (4+ dígitos). */
function group(numStr: string, sep: string): string {
  const neg = numStr.startsWith('-');
  const [ip, fp] = numStr.replace('-', '').split('.');
  const g = ip.replace(/\B(?=(\d{3})+(?!\d))/g, sep);
  return `${neg ? '-' : ''}${g}${fp !== undefined ? `.${fp}` : ''}`;
}

/** Texto con comas decimales fijas (corrige -0.00). */
function fixed(x: Numeric, places: number): string {
  if (!Number.isInteger(places) || places < 0 || places > 12) throw new Error(`dec: cifras fuera de rango (${places})`);
  const v = toNumber(x);
  const abs = Math.abs(v);
  const str = String(abs);
  const r = str.includes('e')
    ? Math.round(abs * 10 ** places) / 10 ** places
    : Number(`${Math.round(Number(`${str}e${places}`))}e-${places}`);
  const s = r.toFixed(places);
  return v < 0 && Number(s) !== 0 ? `-${s}` : s;
}

interface Style {
  /** Número a texto. */
  num(x: Numeric): string;
  /** Coeficiente positivo ≠ 1 delante de un cuerpo simbólico. */
  coefStr(abs: Numeric): string;
  /** Une coeficiente y cuerpo. */
  times(c: string, body: string): string;
}

function build(st: Style) {
  const coef = (c: Numeric, body: string): string => {
    if (body === '') return st.num(c);
    if (isZ(c)) return '0';
    const a = absN(c);
    const core = isOne(a) ? body : st.times(st.coefStr(a), body);
    return isNeg(c) ? `-${core}` : core;
  };

  const terms = (list: ReadonlyArray<readonly [Numeric, string]>): string => {
    const parts: string[] = [];
    for (const [c, body] of list) {
      if (isZ(c)) continue;
      const piece = coef(absN(c), body);
      if (parts.length === 0) parts.push(isNeg(c) ? `-${piece}` : piece);
      else parts.push(`${isNeg(c) ? '-' : '+'} ${piece}`);
    }
    return parts.length ? parts.join(' ') : '0';
  };

  const signed = (n: Numeric): string => (isNeg(n) ? `- ${st.num(absN(n))}` : `+ ${st.num(n)}`);

  return { coef, terms, signed };
}

/* -------------------------------------------------------------------------- */
/*  LaTeX                                                                      */
/* -------------------------------------------------------------------------- */

const latexNum = (x: Numeric): string => (isFrac(x) ? x.toLatex() : decStr(x));

const latexBuilt = build({
  num: latexNum,
  coefStr: latexNum,
  times: (c, body) => (/^[0-9.]/.test(body) ? `${c} \\cdot ${body}` : `${c}${body}`),
});

function latexItem(x: Item): string {
  return typeof x === 'string' ? x : latexNum(x);
}

function latexEnd(x: Item | '-inf' | 'inf'): string {
  if (x === 'inf') return '\\infty';
  if (x === '-inf') return '-\\infty';
  return latexItem(x);
}

/** Fracción n/d reducida (con signo al frente); admite `Frac` o decimales. */
function fracLatex(n: Numeric, d: Numeric): string {
  return Frac.from(n).div(d).toLatex();
}

function piParts(n: Numeric, d: Numeric): { f: Frac; sign: string; p: number; q: number } {
  const f = Frac.from(n).div(d);
  return { f, sign: f.n < 0 ? '-' : '', p: Math.abs(f.n), q: f.d };
}

export const fmt = {
  /**
   * Número a LaTeX: enteros tal cual, decimales hasta 6 cifras sin ceros sobrantes,
   * `Frac` como fracción.
   * @example fmt.num(3.5) // → "3.5"   ·   fmt.num(Frac.of(-3, 4)) // → "-\\frac{3}{4}"
   */
  num: latexNum,

  /**
   * Encierra los negativos entre paréntesis (para sustituciones). Las fracciones
   * negativas usan `\left( \right)`.
   * @example fmt.paren(-3) // → "(-3)"   ·   fmt.paren(5) // → "5"
   */
  paren(n: Numeric): string {
    if (!isNeg(n)) return latexNum(n);
    return isNonIntFrac(n) ? `\\left(${latexNum(n)}\\right)` : `(${latexNum(n)})`;
  },

  /**
   * Número con su signo para concatenar términos.
   * @example fmt.signed(3) // → "+ 3"   ·   fmt.signed(-3) // → "- 3"
   */
  signed: latexBuilt.signed,

  /**
   * Coeficiente por cuerpo simbólico (1 y -1 se omiten, 0 da "0", cuerpo vacío da el número).
   * @example fmt.coef(-1, 'x') // → "-x"   ·   fmt.coef(Frac.of(1, 2), 'x') // → "\\frac{1}{2}x"
   */
  coef: latexBuilt.coef,

  /**
   * Suma bien formada omitiendo ceros; todo cero da "0".
   * @example fmt.terms([[3, 'x^{2}'], [-1, 'x'], [5, '']]) // → "3x^{2} - x + 5"
   */
  terms: latexBuilt.terms,

  /**
   * ax + b limpio. @example fmt.linear(-1, 0) // → "-x"   ·   fmt.linear(2, -3, 't') // → "2t - 3"
   */
  linear(a: Numeric, b: Numeric, v = 'x'): string {
    return latexBuilt.terms([[a, v], [b, '']]);
  },

  /**
   * ax² + bx + c limpio. @example fmt.quadratic(1, 0, -4) // → "x^{2} - 4"
   */
  quadratic(a: Numeric, b: Numeric, c: Numeric, v = 'x'): string {
    return latexBuilt.terms([[a, `${v}^{2}`], [b, v], [c, '']]);
  },

  /**
   * Fracción reducida con el signo al frente (entero si d divide a n).
   * @example fmt.frac(6, -8) // → "-\\frac{3}{4}"   ·   fmt.frac(6, 3) // → "2"
   */
  frac: fracLatex,

  /**
   * `\frac{num}{den}` sin tocar nada.
   * @example fmt.fracRaw('x+1', '2') // → "\\frac{x+1}{2}"
   */
  fracRaw(numLatex: string, denLatex: string): string {
    return `\\frac{${numLatex}}{${denLatex}}`;
  },

  /**
   * Raíz cuadrada simplificada (n ≥ 0 entero).
   * @example fmt.sqrt(72) // → "6\\sqrt{2}"   ·   fmt.sqrt(16) // → "4"   ·   fmt.sqrt(7) // → "\\sqrt{7}"
   */
  sqrt(n: number): string {
    const { c, s } = sqrtParts(n);
    return radLatex(c, s);
  },

  /**
   * √(n/d) racionalizada.
   * @example fmt.sqrtFrac(1, 2) // → "\\frac{\\sqrt{2}}{2}"   ·   fmt.sqrtFrac(8, 9) // → "\\frac{2\\sqrt{2}}{3}"
   */
  sqrtFrac(n: Numeric, d: Numeric): string {
    const { c, s } = sqrtFracParts(n, d);
    return radLatex(c, s);
  },

  /**
   * Múltiplo racional de π: (n/d)·π.
   * @example fmt.pi(5, 6) // → "\\frac{5\\pi}{6}"   ·   fmt.pi(-1, 2) // → "-\\frac{\\pi}{2}"   ·   fmt.pi(2) // → "2\\pi"
   */
  pi(n: Numeric, d: Numeric = 1): string {
    const { f, sign, p, q } = piParts(n, d);
    if (f.isZero()) return '0';
    const numer = `${p === 1 ? '' : p}\\pi`;
    return q === 1 ? `${sign}${numer}` : `${sign}\\frac{${numer}}{${q}}`;
  },

  /** Grados. @example fmt.deg(30) // → "30^\\circ" */
  deg(n: Numeric): string {
    return `${latexNum(n)}^\\circ`;
  },

  /** Punto o tupla. @example fmt.point(2, -3) // → "(2, -3)" */
  point(...coords: Item[]): string {
    return `(${coords.map(latexItem).join(', ')})`;
  },

  /** Vector. @example fmt.vec(1, -2, 3) // → "\\langle 1, -2, 3 \\rangle" */
  vec(...comps: Item[]): string {
    return `\\langle ${comps.map(latexItem).join(', ')} \\rangle`;
  },

  /** Conjunto. @example fmt.set([1, 2]) // → "\\{1, 2\\}"   ·   fmt.set([]) // → "\\emptyset" */
  set(items: readonly Item[]): string {
    return items.length ? `\\{${items.map(latexItem).join(', ')}\\}` : '\\emptyset';
  },

  /**
   * Intervalo; los extremos infinitos siempre llevan paréntesis.
   * @example fmt.interval('-inf', 2, false, true) // → "(-\\infty, 2]"
   */
  interval(a: Item | '-inf' | 'inf', b: Item | '-inf' | 'inf', closedA = false, closedB = false): string {
    const ca = closedA && a !== '-inf' && a !== 'inf';
    const cb = closedB && b !== '-inf' && b !== 'inf';
    return `${ca ? '[' : '('}${latexEnd(a)}, ${latexEnd(b)}${cb ? ']' : ')'}`;
  },

  /** Unión de intervalos ya escritos. @example fmt.union('(-\\infty, 1)', '(2, \\infty)') // → "(-\\infty, 1) \\cup (2, \\infty)" */
  union(...parts: string[]): string {
    return parts.join(' \\cup ');
  },

  /** Decimales fijos. @example fmt.dec(3.1, 3) // → "3.100" */
  dec(n: Numeric, places: number): string {
    return fixed(n, places);
  },

  /** Dinero. @example fmt.money(1250) // → "\\$1{,}250.00" */
  money(n: Numeric): string {
    const s = fixed(n, 2);
    return `${s.startsWith('-') ? '-' : ''}\\$${group(s.replace('-', ''), '{,}')}`;
  },

  /** Separador de miles. @example fmt.thousands(12500) // → "12{,}500" */
  thousands(n: Numeric): string {
    return group(latexNum(n), '{,}');
  },

  /**
   * Lista en español (texto): `a, b y c`.
   * @example fmt.list(['a', 'b', 'c']) // → "a, b y c"   ·   fmt.list(['a', 'b'], 'o') // → "a o b"
   */
  list(items: readonly string[], conj = 'y'): string {
    if (items.length === 0) return '';
    if (items.length === 1) return items[0];
    return `${items.slice(0, -1).join(', ')} ${conj} ${items[items.length - 1]}`;
  },
};

/* -------------------------------------------------------------------------- */
/*  Sintaxis del motor                                                         */
/* -------------------------------------------------------------------------- */

const exNum = (x: Numeric): string => (isFrac(x) ? x.toExpr() : decStr(x));

const exBuilt = build({
  num: exNum,
  coefStr: (a) => (isNonIntFrac(a) ? `(${exNum(a)})` : exNum(a)),
  times: (c, body) => (/^[0-9.]/.test(body) ? `${c}*${body}` : `${c}${body}`),
});

function exItem(x: Item): string {
  return typeof x === 'string' ? x : exNum(x);
}

function exEnd(x: Item | '-inf' | 'inf'): string {
  return typeof x === 'string' ? x : exNum(x);
}

/** Envuelve en paréntesis salvo que sea un átomo (letras, dígitos, punto). */
function wrap(s: string): string {
  return /^[\w.]+$/.test(s) ? s : `(${s})`;
}

export const ex = {
  /** Número en sintaxis del motor. @example ex.num(Frac.of(-3, 4)) // → "-3/4"   ·   ex.num(2.5) // → "2.5" */
  num: exNum,

  /**
   * Paréntesis para sustituir: encierra negativos y fracciones no enteras.
   * @example ex.paren(-3) // → "(-3)"   ·   ex.paren(Frac.of(1, 2)) // → "(1/2)"
   */
  paren(n: Numeric): string {
    return isNeg(n) || isNonIntFrac(n) ? `(${exNum(n)})` : exNum(n);
  },

  /** @example ex.signed(-3) // → "- 3" */
  signed: exBuilt.signed,

  /**
   * Coeficiente por cuerpo; los coeficientes fraccionarios llevan paréntesis.
   * @example ex.coef(Frac.of(1, 2), 'x') // → "(1/2)x"   ·   ex.coef(-1, 'x') // → "-x"
   */
  coef: exBuilt.coef,

  /**
   * Suma bien formada omitiendo ceros.
   * @example ex.terms([[3, 'x^2'], [-1, 'x'], [5, '']]) // → "3x^2 - x + 5"
   */
  terms: exBuilt.terms,

  /** @example ex.linear(2, -3) // → "2x - 3" */
  linear(a: Numeric, b: Numeric, v = 'x'): string {
    return exBuilt.terms([[a, v], [b, '']]);
  },

  /** @example ex.quadratic(1, 0, -4) // → "x^2 - 4" */
  quadratic(a: Numeric, b: Numeric, c: Numeric, v = 'x'): string {
    return exBuilt.terms([[a, `${v}^2`], [b, v], [c, '']]);
  },

  /** Fracción reducida. @example ex.frac(6, -8) // → "-3/4"   ·   ex.frac(6, 3) // → "2" */
  frac(n: Numeric, d: Numeric): string {
    return Frac.from(n).div(d).toExpr();
  },

  /** `(num)/(den)` (paréntesis solo si hacen falta). @example ex.fracRaw('x+1', '2') // → "(x+1)/2" */
  fracRaw(num: string, den: string): string {
    return `${wrap(num)}/${wrap(den)}`;
  },

  /** @example ex.sqrt(72) // → "6sqrt(2)"   ·   ex.sqrt(16) // → "4" */
  sqrt(n: number): string {
    const { c, s } = sqrtParts(n);
    return radExpr(c, s);
  },

  /** @example ex.sqrtFrac(1, 2) // → "sqrt(2)/2" */
  sqrtFrac(n: Numeric, d: Numeric): string {
    const { c, s } = sqrtFracParts(n, d);
    return radExpr(c, s);
  },

  /** @example ex.pi(5, 6) // → "5pi/6"   ·   ex.pi(-1, 2) // → "-pi/2"   ·   ex.pi(2) // → "2pi" */
  pi(n: Numeric, d: Numeric = 1): string {
    const { f, sign, p, q } = piParts(n, d);
    if (f.isZero()) return '0';
    const numer = `${p === 1 ? '' : p}pi`;
    return q === 1 ? `${sign}${numer}` : `${sign}${numer}/${q}`;
  },

  /** @example ex.point(2, -3) // → "(2, -3)" */
  point(...coords: Item[]): string {
    return `(${coords.map(exItem).join(', ')})`;
  },

  /** @example ex.set([1, 2]) // → "{1, 2}" */
  set(items: readonly Item[]): string {
    return `{${items.map(exItem).join(', ')}}`;
  },

  /** Intervalo con la notación de `IntervalAnswer`. @example ex.interval('-inf', 2, false, true) // → "(-inf, 2]" */
  interval(a: Item | '-inf' | 'inf', b: Item | '-inf' | 'inf', closedA = false, closedB = false): string {
    const ca = closedA && a !== '-inf' && a !== 'inf';
    const cb = closedB && b !== '-inf' && b !== 'inf';
    return `${ca ? '[' : '('}${exEnd(a)}, ${exEnd(b)}${cb ? ']' : ')'}`;
  },

  /** @example ex.union('(-inf, 1)', '(2, inf)') // → "(-inf, 1) U (2, inf)" */
  union(...parts: string[]): string {
    return parts.join(' U ');
  },

  /** Decimales fijos. @example ex.dec(3.1, 3) // → "3.100" */
  dec(n: Numeric, places: number): string {
    return fixed(n, places);
  },
};
