/** Definición de las teclas y páginas del teclado matemático. */
import type { ReactNode } from 'react';
import type { MathMode } from './editor';

export type PageId = 'num' | 'fn' | 'abc' | 'int';

export const PAGES: { id: PageId; label: string; aria: string }[] = [
  { id: 'num', label: '123', aria: 'Números y operaciones' },
  { id: 'fn', label: 'f(x)', aria: 'Funciones' },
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
  disabled?: boolean;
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
  k(id, label, insert, 'fn', { back: true, aria: aria ?? label });

/* ------------------------------------------------------------------ */
/*  Teclas sueltas reutilizadas                                         */
/* ------------------------------------------------------------------ */

const PLUS = k('plus', '+', '+', 'op', { aria: 'más' });
const MINUS = k('minus', '−', '-', 'op', { aria: 'menos' });
const TIMES = k('times', '×', '*', 'op', { aria: 'por' });
const DIV = k('div', '÷', '/', 'op', { aria: 'entre' });
const FRAC = k('frac', 'a/b', '/', 'op', { aria: 'fracción' });
const LP = k('lp', '(', '(', 'sym', { aria: 'abre paréntesis' });
const RP = k('rp', ')', ')', 'sym', { aria: 'cierra paréntesis' });
const POW = k('pow', sup('x', 'n'), '^', 'op', { aria: 'potencia' });
const SQ = k('sq', sup('x', '2'), '^2', 'op', { aria: 'al cuadrado' });
const SQRT = k('sqrt', '√', 'sqrt(', 'fn', { aria: 'raíz cuadrada', back: true });
const PI = k('pi', 'π', 'pi', 'sym', { aria: 'pi' });
const DOT = k('dot', '.', '.', 'digit', { aria: 'punto decimal' });
const COMMA = k('comma', ',', ',', 'sym', { aria: 'coma' });
const INF = k('inf', '∞', 'inf', 'sym', { aria: 'infinito' });
const FACT = k('fact', 'n!', '!', 'op', { aria: 'factorial' });

const variableKey = (name: string): KeyDef =>
  k(`v-${name}`, name, name, 'var', { aria: `variable ${name}` });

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
  add(k('abs', '|x|', 'abs(', 'fn', { aria: 'valor absoluto', back: true }));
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
          digit('7'), digit('8'), digit('9'), DIV, LP, RP, SQRT,
          digit('4'), digit('5'), digit('6'), TIMES, POW, SQ, PI,
          digit('1'), digit('2'), digit('3'), MINUS, FRAC, s[0]!, s[1]!,
          digit('0'), DOT, COMMA, PLUS, s[2]!, s[3]!, s[4]!,
        ],
      };
    }
    case 'fn':
      return {
        cols: 7,
        keys: [
          fnKey('sin', 'sen', 'sin(', 'seno'), fnKey('cos', 'cos', 'cos(', 'coseno'), fnKey('tan', 'tan', 'tan(', 'tangente'),
          fnKey('asin', 'arcsen', 'arcsin(', 'arco seno'), fnKey('acos', 'arccos', 'arccos(', 'arco coseno'),
          fnKey('atan', 'arctan', 'arctan(', 'arco tangente'), INF,
          fnKey('ln', 'ln', 'ln(', 'logaritmo natural'), fnKey('log', 'log', 'log(', 'logaritmo base 10'),
          k('logb', <span>log<sub>a</sub></span>, 'log_', 'fn', { aria: 'logaritmo en base a', back: false }),
          k('e', 'e', 'e', 'sym', { aria: 'número e' }),
          k('exp', sup('e', 'x'), 'e^(', 'fn', { aria: 'e elevado a', back: true }),
          k('abs', '|x|', 'abs(', 'fn', { aria: 'valor absoluto', back: true }),
          k('root', <span><sup>n</sup>√</span>, 'root(', 'fn', { aria: 'raíz enésima', back: false }),
          FACT, LP, RP, COMMA, PI,
          k('dne', 'no existe', 'dne', 'sym', { aria: 'no existe', span: 2 }),
          ...slotKeys(ctx.mode, ctx.vars, ctx.extra).filter((x) => x.id !== 'e').slice(0, 2), POW, SQ, PLUS, MINUS, TIMES,
        ],
      };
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
