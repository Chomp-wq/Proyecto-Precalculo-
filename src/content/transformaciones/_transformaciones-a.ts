/**
 * Auxiliares compartidos por los temas de transformaciones (paquete A):
 * funciones «dadas» (bases y polinomios), argumentos lineales m·x + c, construcción de
 * y = a·f(m·x + c) + k en LaTeX y en sintaxis del motor, y frases para describir movimientos.
 */
import { r, fmt, ex, Frac, Poly } from '@/content/kit';

export type Num = number | Frac;
export const fr = (v: Num): Frac => (v instanceof Frac ? v : Frac.of(v));

/** Una expresión en las dos notaciones: LaTeX para mostrar y sintaxis del motor para respuestas. */
export interface Disp {
  tex: string;
  ex: string;
}

/* -------------------------------------------------------------------------- */
/*  Argumento lineal m·x + c                                                   */
/* -------------------------------------------------------------------------- */

export interface Lin {
  m: Frac;
  c: Frac;
  /** Si es true y c ≠ 0, se muestra como m(x − h) en vez de mx + c. */
  factored: boolean;
}

export const lin = (m: Num = 1, c: Num = 0, factored = false): Lin => ({ m: fr(m), c: fr(c), factored });

/** Argumento de f(x − h). */
export const shiftLin = (h: Num): Lin => lin(1, fr(h).neg());

export function linDisp(L: Lin): Disp {
  if (L.m.equals(1) && L.c.isZero()) return { tex: 'x', ex: 'x' };
  if (L.factored && !L.c.isZero() && !L.m.equals(1)) {
    const h = L.c.neg().div(L.m);
    const sT = fmt.terms([[1, 'x'], [h.neg(), '']]);
    const sE = ex.terms([[1, 'x'], [h.neg(), '']]);
    return { tex: fmt.coef(L.m, `(${sT})`), ex: ex.coef(L.m, `(${sE})`) };
  }
  return { tex: fmt.terms([[L.m, 'x'], [L.c, '']]), ex: ex.terms([[L.m, 'x'], [L.c, '']]) };
}

/* -------------------------------------------------------------------------- */
/*  Funciones dadas                                                            */
/* -------------------------------------------------------------------------- */

export interface Fn {
  id: string;
  /** true si f(x) es una suma (hay que encerrarla entre paréntesis al multiplicarla). */
  sum: boolean;
  /** f(x) tal cual. */
  plain: Disp;
  /** f(arg) para un argumento ya escrito (cadena). */
  texAt(arg: string): string;
  exAt(arg: string): string;
  /** Sustitución especial (p. ej. √(x + c) fusiona las constantes). */
  at?(L: Lin): Disp;
  /** Punto característico de la gráfica de la función base (vértice, origen…). */
  key: [number, number];
  /** El argumento (más `off`) debe ser ≥ 0: raíz cuadrada. */
  nonneg?: boolean;
  off?: number;
}

const par = (s: string): string => (s === 'x' ? 'x' : `(${s})`);
const parT = (s: string): string => (s === 'x' ? 'x' : s.includes('\\frac') ? `\\left(${s}\\right)` : `(${s})`);

function mk(def: Omit<Fn, 'plain'>): Fn {
  return { ...def, plain: { tex: def.texAt('x'), ex: def.exAt('x') } };
}

export const SQ = mk({ id: 'sq', sum: false, key: [0, 0], texAt: (a) => `${parT(a)}^{2}`, exAt: (a) => `${par(a)}^2` });
export const CUBE = mk({ id: 'cube', sum: false, key: [0, 0], texAt: (a) => `${parT(a)}^{3}`, exAt: (a) => `${par(a)}^3` });
export const ABS = mk({ id: 'abs', sum: false, key: [0, 0], texAt: (a) => `\\left|${a}\\right|`, exAt: (a) => `abs(${a})` });
export const SQRT = mk({ id: 'sqrt', sum: false, key: [0, 0], nonneg: true, off: 0, texAt: (a) => `\\sqrt{${a}}`, exAt: (a) => `sqrt(${a})` });
export const INV = mk({ id: 'inv', sum: false, key: [0, 0], texAt: (a) => `\\frac{1}{${a}}`, exAt: (a) => (a === 'x' ? '1/x' : `1/(${a})`) });

export const BASES: Record<string, Fn> = { sq: SQ, cube: CUBE, abs: ABS, sqrt: SQRT, inv: INV };

/** Nombre en español de cada función base (para enunciados). */
export const BASE_NAME: Record<string, string> = {
  sq: 'cuadrática',
  cube: 'cúbica',
  abs: 'valor absoluto',
  sqrt: 'raíz cuadrada',
  inv: 'recíproca',
};

/** f(x) = polinomio dado (grado ≤ 3). */
export function polyFn(p: Poly): Fn {
  const build = (arg: string, T: boolean): string => {
    const P = T ? parT(arg) : par(arg);
    const list: [Frac, string][] = [];
    for (let k = p.degree; k >= 0; k--) {
      const body = k === 0 ? '' : k === 1 ? P : T ? `${P}^{${k}}` : `${P}^${k}`;
      list.push([p.coef(k), body]);
    }
    return T ? fmt.terms(list) : ex.terms(list);
  };
  const nonzero = Array.from({ length: p.degree + 1 }, (_, k) => p.coef(k)).filter((c) => !c.isZero()).length;
  return mk({
    id: 'poly',
    sum: nonzero > 1,
    key: [0, 0],
    texAt: (a) => build(a, true),
    exAt: (a) => build(a, false),
  });
}

/** f(x) = √(x + c0). */
export function sqrtShiftFn(c0: number): Fn {
  const inner = (a: string, T: boolean): string => (c0 === 0 ? a : T ? `${a} ${fmt.signed(c0)}` : `${a} ${ex.signed(c0)}`);
  return mk({
    id: 'sqrtShift',
    sum: false,
    key: [-c0, 0],
    nonneg: true,
    off: c0,
    texAt: (a) => `\\sqrt{${inner(a, true)}}`,
    exAt: (a) => `sqrt(${inner(a, false)})`,
    at: (L) => {
      const d = linDisp(lin(L.m, L.c.add(c0)));
      return { tex: `\\sqrt{${d.tex}}`, ex: `sqrt(${d.ex})` };
    },
  });
}

/** f(L) en las dos notaciones. */
export function fnAt(fn: Fn, L: Lin): Disp {
  if (fn.at) return fn.at(L);
  const d = linDisp(L);
  return { tex: fn.texAt(d.tex), ex: fn.exAt(d.ex) };
}

/** y = a·f(m·x + c) + k, escrito de forma limpia. La recíproca solo admite `a` entero. */
export function curve(fn: Fn, a: Num, L: Lin, k: Num): Disp {
  const A = fr(a);
  const K = fr(k);
  if (fn.id === 'inv') {
    const d = linDisp(L);
    const sign = A.sign() < 0 ? '-' : '';
    const bodyT = `${sign}\\frac{${fmt.num(A.abs())}}{${d.tex}}`;
    const bodyE = d.ex === 'x' ? `${ex.num(A)}/x` : `${ex.num(A)}/(${d.ex})`;
    return {
      tex: K.isZero() ? bodyT : `${bodyT} ${fmt.signed(K)}`,
      ex: K.isZero() ? bodyE : `${bodyE} ${ex.signed(K)}`,
    };
  }
  const f = fnAt(fn, L);
  const wrap = fn.sum && !A.equals(1);
  return {
    tex: fmt.terms([[A, wrap ? `(${f.tex})` : f.tex], [K, '']]),
    ex: ex.terms([[A, wrap ? `(${f.ex})` : f.ex], [K, '']]),
  };
}

/** Ventana de muestreo para respuestas con raíz cuadrada (la expresión solo existe donde el radicando es ≥ 0). */
export function sampleDomain(fn: Fn, L: Lin): Record<string, [number, number]> | undefined {
  if (!fn.nonneg) return undefined;
  const m = L.m.toNumber();
  const x0 = -(L.c.toNumber() + (fn.off ?? 0)) / m;
  return { x: m > 0 ? [x0 + 0.05, x0 + 10] : [x0 - 10, x0 - 0.05] };
}

/** Expresión de referencia (con todo entre paréntesis) para los oráculos `equiv`: independiente de los embellecimientos. */
export function rawCurve(fn: Fn, a: Num, L: Lin, k: Num): string {
  const arg = `(${ex.num(L.m)})*x + (${ex.num(L.c)})`;
  return `(${ex.num(fr(a))})*(${fn.exAt(`(${arg})`)}) + (${ex.num(fr(k))})`;
}

/** Función con parámetros (deslizadores) para explorar: a·f(b(x − h)) + k con los parámetros que se usen. */
export function paramCurve(fn: Fn, use: { a?: boolean; b?: boolean; h?: boolean; k?: boolean }): string {
  let arg = 'x';
  if (use.h) arg = '(x - h)';
  if (use.b) arg = use.h ? 'b*(x - h)' : 'b*x';
  const f = fn.exAt(arg);
  if (fn.id === 'inv') {
    const num = use.a ? 'a' : '1';
    return `${num}/(${arg})${use.k ? ' + k' : ''}`;
  }
  return `${use.a ? `a*(${f})` : f}${use.k ? ' + k' : ''}`;
}

/* -------------------------------------------------------------------------- */
/*  Frases                                                                     */
/* -------------------------------------------------------------------------- */

/** «3 unidades» (con el número en LaTeX). */
export function units(v: Num): string {
  const a = fr(v).abs();
  return r`$${fmt.num(a)}$ ${a.cmp(1) <= 0 ? 'unidad' : 'unidades'}`;
}

/** «3 unidades a la derecha» (h > 0) o «a la izquierda» (h < 0). */
export function dirH(h: Num): string {
  return `${units(h)} ${fr(h).sign() > 0 ? 'a la derecha' : 'a la izquierda'}`;
}

/** «2 unidades hacia arriba» (k > 0) o «hacia abajo» (k < 0). */
export function dirV(k: Num): string {
  return `${units(k)} ${fr(k).sign() > 0 ? 'hacia arriba' : 'hacia abajo'}`;
}

/** Nombre de la función con su fórmula, p. ej. `f(x) = \sqrt{x}`. */
export const fDef = (fn: Fn, name = 'f'): string => `${name}(x) = ${fn.plain.tex}`;
