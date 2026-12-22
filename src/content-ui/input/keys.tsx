/** Definición de las teclas y páginas del teclado matemático. */
import type { ReactNode } from 'react';
import type { MathMode } from './editor';

export type PageId = 'num' | 'fn' | 'sym' | 'abc' | 'int';

export const PAGES: { id: PageId; label: string; aria: string }[] = [
  { id: 'num', label: '123', aria: 'Números y operaciones' },
  { id: 'fn', label: 'f(x)', aria: 'Funciones' },
  { id: 'sym', label: 'θ C', aria: 'Constantes y letras griegas' },
  { id: 'abc', label: 'abc', aria: 'Letras' },
  { id: 'int', label: '( , ]', aria: 'Intervalos y conjuntos' },
];

export type KeyTone = 'digit' | 'op' | 'fn' | 'var' | 'sym' | 'util';

export interface KeyDef {
  id: string;
  label: ReactNode;
  /** Nombre accesible. */
  aria: string;
  /** Texto que inserta en el campo (sintaxis del motor). */
  insert?: string;
  /** Posición del cursor dentro de lo insertado. */
  caret?: number;
  /** Columnas que ocupa. */
  span?: number;
  tone: KeyTone;
  /** Tras insertarla, vuelve a la página 123. */
  back?: boolean;
  /** Tecla de mayúsculas (alterna el estado). */
  shift?: boolean;
  /** Conmutador «2ª»: alterna entre las dos mitades de la página de funciones. */
  second?: boolean;
  /** Al insertar, agrega también este cierre (p. ej. `)`) y deja el cursor entre ambos. */
  close?: string;
  disabled?: boolean;
  /** Tecla a/b: en vez de insertar texto, arma la fracción. */
  frac?: boolean;
  /** Letras: se escribe en mayúscula si está activa la tecla ⇧. */
  letter?: boolean;
}

const sup = (base: ReactNode, s: ReactNode): ReactNode => (
  <span>
    {base}
    <sup>{s}</sup>
  </span>
);

const k = (id: string, label: ReactNode, insert: string, tone: KeyTone, extra: Partial<KeyDef> = {}): KeyDef => ({
  id,
  label,
  aria: typeof label === 'string' ? label : (extra.aria ?? id),
  insert,
  tone,
  ...extra,
});

const digit = (d: string): KeyDef => k(`d${d}`, d, d, 'digit');

const fnKey = (id: string, label: string, insert: string, aria?: string): KeyDef =>
  k(id, label, insert, 'fn', { back: true, aria: aria ?? label, close: ')' });

/* ------------------------------------------------------------------ */
/*  Teclas sueltas reutilizadas                                         */
/* ------------------------------------------------------------------ */

const PLUS = k('plus', '+', '+', 'op', { aria: 'más' });
const MINUS = k('minus', '−', '-', 'op', { aria: 'menos' });
const TIMES = k('times', '×', '*', 'op', { aria: 'por' });
const DIV = k('div', '÷', '/', 'op', { aria: 'entre' });
const FRAC = k('frac', 'a/b', '/', 'op', { aria: 'fracción', frac: true });
const LP = k('lp', '(', '(', 'sym', { aria: 'abre paréntesis' });
/** Paréntesis que se abre ya emparejado: `( )` con el cursor dentro. */
const LPP = k('lp', '(', '(', 'sym', { aria: 'abre paréntesis', close: ')' });
const RP = k('rp', ')', ')', 'sym', { aria: 'cierra paréntesis' });
const POW = k('pow', sup('x', 'n'), '^', 'op', { aria: 'potencia' });
const SQ = k('sq', sup('x', '2'), '^2', 'op', { aria: 'al cuadrado' });
const SQRT = k('sqrt', '√', 'sqrt(', 'fn', { aria: 'raíz cuadrada', back: true, close: ')' });
const CBRT = k('cbrt', '∛', 'cbrt(', 'fn', { aria: 'raíz cúbica', back: true, close: ')' });
const PI = k('pi', 'π', 'pi', 'sym', { aria: 'pi' });
const DOT = k('dot', '.', '.', 'digit', { aria: 'punto decimal' });
const COMMA = k('comma', ',', ',', 'sym', { aria: 'coma' });
const INF = k('inf', '∞', 'inf', 'sym', { aria: 'infinito' });
const FACT = k('fact', 'n!', '!', 'op', { aria: 'factorial' });

const variableKey = (name: string): KeyDef => {
  const m = /^([A-Za-z])_(\w+)$/.exec(name);
  if (m) {
    return k(`v-${name}`, <span>{m[1]}<sub>{m[2]}</sub></span>, name, 'var', { aria: `constante ${m[1]} ${m[2]}` });
  }
  return k(`v-${name}`, name, name, 'var', { aria: `variable ${name}` });
};

/** Teclas de "ranura": variables y símbolos que dependen del campo activo. */
export function slotKeys(mode: MathMode, vars: string[] | undefined, extra: KeyDef[] = []): KeyDef[] {
  const out: KeyDef[] = [...extra];
  const seen = new Set<string>(out.map((x) => x.id));
  const add = (d: KeyDef) => {
    if (!seen.has(d.id)) {
      seen.add(d.id);
      out.push(d);
    }
  };
  const names = vars ?? (mode === 'expr' || mode === 'set' ? ['x'] : []);
  if (mode === 'equation') {
    add(k('eq', '=', '=', 'sym', { aria: 'igual' }));
    (vars ?? ['x', 'y']).forEach((v) => add(variableKey(v)));
  } else if (mode === 'complex') {
    add(variableKey('i'));
  } else if (mode === 'set') {
    add(k('pm', '±', '±', 'sym', { aria: 'más o menos' }));
    names.forEach((v) => add(variableKey(v)));
  } else {
    names.forEach((v) => add(variableKey(v)));
  }
  add(k('e', 'e', 'e', 'sym', { aria: 'número e' }));
  add(INF);
  add(k('abs', '|x|', 'abs(', 'fn', { aria: 'valor absoluto', back: true, close: ')' }));
  add(fnKey('ln', 'ln', 'ln('));
  add(FACT);
  return out;
}

/* ------------------------------------------------------------------ */
/*  Páginas                                                             */
/* ------------------------------------------------------------------ */

export interface PageLayout {
  cols: number;
  keys: KeyDef[];
}

export interface PageContext {
  mode: MathMode;
  vars?: string[];
  shift: boolean;
  /** «2ª» activa en la página de funciones. */
  second?: boolean;
  extra?: KeyDef[];
}

const LETTERS = 'abcdefghijklmnopqrstuvwxyz'.split('');

export function pageLayout(page: PageId, ctx: PageContext): PageLayout {
  switch (page) {
    case 'num': {
      const s = slotKeys(ctx.mode, ctx.vars, ctx.extra);
      return {
        cols: 7,
        keys: [
          digit('7'), digit('8'), digit('9'), DIV, LPP, RP, SQRT,
          digit('4'), digit('5'), digit('6'), TIMES, POW, SQ, PI,
          digit('1'), digit('2'), digit('3'), MINUS, FRAC, s[0]!, s[1]!,
          digit('0'), DOT, COMMA, PLUS, s[2]!, s[3]!, s[4]!,
        ],
      };
    }
    case 'fn': {
      const SECOND = k('second', '2ª', '', 'util', { second: true, aria: 'segunda página de funciones' });
      if (ctx.second) {
        return {
          cols: 7,
          keys: [
            fnKey('asec', 'arcsec', 'arcsec(', 'arco secante'), fnKey('acsc', 'arccsc', 'arccsc(', 'arco cosecante'),
            fnKey('acot', 'arccot', 'arccot(', 'arco cotangente'), fnKey('asinh', 'arcsenh', 'arcsinh(', 'arco seno hiperbólico'),
            fnKey('acosh', 'arccosh', 'arccosh(', 'arco coseno hiperbólico'), fnKey('atanh', 'arctanh', 'arctanh(', 'arco tangente hiperbólica'),
            SECOND,
            fnKey('exp', 'exp', 'exp(', 'exponencial'), fnKey('ln', 'ln', 'ln(', 'logaritmo natural'), fnKey('log', 'log', 'log(', 'logaritmo base 10'),
            k('logb', <span>log<sub>a</sub></span>, 'log_', 'fn', { aria: 'logaritmo en base a', back: true }),
            k('root', <span><sup>n</sup>√</span>, 'root(', 'fn', { aria: 'raíz enésima', back: true, close: ')' }),
            LPP, RP,
            POW, SQ, PLUS, MINUS, TIMES, DIV, FRAC,
            digit('2'), COMMA, PI, k('e', 'e', 'e', 'sym', { aria: 'número e' }), INF,
            k('dne', 'no existe', 'dne', 'sym', { aria: 'no existe', span: 2 }),
          ],
        };
      }
      return {
        cols: 7,
        keys: [
          fnKey('sin', 'sen', 'sin(', 'seno'), fnKey('cos', 'cos', 'cos(', 'coseno'), fnKey('tan', 'tan', 'tan(', 'tangente'),
          fnKey('sec', 'sec', 'sec(', 'secante'), fnKey('csc', 'csc', 'csc(', 'cosecante'), fnKey('cot', 'cot', 'cot(', 'cotangente'),
          SECOND,
          fnKey('asin', 'arcsen', 'arcsin(', 'arco seno'), fnKey('acos', 'arccos', 'arccos(', 'arco coseno'),
          fnKey('atan', 'arctan', 'arctan(', 'arco tangente'),
          fnKey('sinh', 'senh', 'sinh(', 'seno hiperbólico'), fnKey('cosh', 'cosh', 'cosh(', 'coseno hiperbólico'),
          fnKey('tanh', 'tanh', 'tanh(', 'tangente hiperbólica'), INF,
          fnKey('ln', 'ln', 'ln(', 'logaritmo natural'), fnKey('log', 'log', 'log(', 'logaritmo base 10'),
          k('logb', <span>log<sub>a</sub></span>, 'log_', 'fn', { aria: 'logaritmo en base a', back: true }),
          k('e', 'e', 'e', 'sym', { aria: 'número e' }),
          k('exp', sup('e', 'x'), 'e^(', 'fn', { aria: 'e elevado a', back: true, close: ')' }),
          k('abs', '|x|', 'abs(', 'fn', { aria: 'valor absoluto', back: true, close: ')' }),
          FACT,
          SQRT, CBRT, k('root', <span><sup>n</sup>√</span>, 'root(', 'fn', { aria: 'raíz enésima', back: true, close: ')' }),
          PI, COMMA,
          k('dne', 'no existe', 'dne', 'sym', { aria: 'no existe', span: 2 }),
        ],
      };
    }
    case 'sym': {
      const sub = (c: string, n: string, aria: string) =>
        k(`c${n}`, <span>{c}<sub>{n}</sub></span>, `${c}_${n}`, 'sym', { aria });
      return {
        cols: 7,
        keys: [
          k('capC', 'C', 'C', 'sym', { aria: 'constante C' }), sub('C', '1', 'constante C uno'), sub('C', '2', 'constante C dos'),
          k('theta', 'θ', 'θ', 'sym', { aria: 'theta' }), k('phi', 'φ', 'φ', 'sym', { aria: 'fi' }),
          k('rho', 'ρ', 'ρ', 'sym', { aria: 'ro' }), k('lambda', 'λ', 'λ', 'sym', { aria: 'lambda' }),
          k('alpha', 'α', 'α', 'sym', { aria: 'alfa' }), k('beta', 'β', 'β', 'sym', { aria: 'beta' }),
          k('gamma', 'γ', 'γ', 'sym', { aria: 'gamma' }), k('mu', 'μ', 'μ', 'sym', { aria: 'mu' }),
          k('omega', 'ω', 'ω', 'sym', { aria: 'omega' }), PI, k('e', 'e', 'e', 'sym', { aria: 'número e' }),
          variableKey('x'), variableKey('y'), variableKey('z'), variableKey('t'), variableKey('u'), variableKey('v'), variableKey('r'),
          INF, LPP, RP, COMMA, k('eq', '=', '=', 'sym', { aria: 'igual', disabled: ctx.mode !== 'equation' }),
          k('sub', '_', '_', 'sym', { aria: 'subíndice' }), SQRT,
        ],
      };
    }
    case 'abc': {
      const up = ctx.shift;
      return {
        cols: 8,
        keys: [
          ...LETTERS.map((c) => k(`l-${c}`, up ? c.toUpperCase() : c, c, 'sym', { letter: true, aria: `letra ${c}` })),
          k('theta', 'θ', 'θ', 'sym', { aria: 'theta' }),
          k('shift', '⇧', '', 'util', { shift: true, aria: 'mayúsculas' }),
          k('eq', '=', '=', 'sym', { aria: 'igual', disabled: ctx.mode !== 'equation' }),
          COMMA,
          k('capC', 'C', 'C', 'sym', { aria: 'constante C' }),
          PI,
        ],
      };
    }
    case 'int':
      return {
        cols: 7,
        keys: [
          digit('7'), digit('8'), digit('9'), LP, RP, k('lb', '[', '[', 'sym', { aria: 'abre corchete' }), k('rb', ']', ']', 'sym', { aria: 'cierra corchete' }),
          digit('4'), digit('5'), digit('6'), COMMA, INF, k('ninf', '−∞', '-inf', 'sym', { aria: 'menos infinito' }), k('union', '∪', ' U ', 'sym', { aria: 'unión' }),
          digit('1'), digit('2'), digit('3'), k('lbr', '{', '{', 'sym', { aria: 'abre llave' }), k('rbr', '}', '}', 'sym', { aria: 'cierra llave' }), k('reals', 'ℝ', 'R', 'sym', { aria: 'reales' }), k('empty', '∅', 'vacio', 'sym', { aria: 'conjunto vacío' }),
          digit('0'), DOT, MINUS, k('pm', '±', '±', 'sym', { aria: 'más o menos' }), PI, SQRT, FRAC,
        ],
      };
  }
}

/** Página con la que se abre el teclado según el tipo de campo. */
export function initialPage(mode: MathMode): PageId {
  return mode === 'interval' ? 'int' : 'num';
}
