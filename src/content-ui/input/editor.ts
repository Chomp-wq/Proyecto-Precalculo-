/**
 * Lógica de edición del campo matemático: un reductor PURO sobre `{ text, cursor }`.
 *
 * El texto es lineal, en sintaxis del motor. El cursor solo se coloca en fronteras de
 * "unidades": `sqrt(`, `sin(`, `arcsen(`, `pi`, `inf`, `log_`, ` U `, `dne`… cuentan como UNA
 * unidad (se mueven y se borran de una sola vez). Las unidades se deducen siempre del texto,
 * con las mismas reglas de nombres que el analizador del motor, así que escribir `s`,`i`,`n`,`(`
 * letra por letra produce la misma unidad `sin(` que pulsar la tecla de función.
 */

export interface EditState {
  text: string;
  /** Índice entre caracteres (0 … text.length), siempre en una frontera de unidad. */
  cursor: number;
}

export type EditAction =
  /**
   * Inserta en el cursor. `caret` = posición del cursor dentro del texto insertado (por omisión al final).
   * `close` (p. ej. `)`) se inserta justo después y el cursor queda entre ambos, salvo que ya haya
   * contenido pegado al cursor (entonces solo se inserta `text`).
   */
  | { type: 'insert'; text: string; caret?: number; close?: string }
  /** Tecla a/b: lo anterior al cursor pasa a ser el numerador y el cursor queda en el denominador. */
  | { type: 'frac' }
  /** Deshacer: lo resuelve el campo (que guarda el historial); el reductor lo deja igual. */
  | { type: 'undo' }
  | { type: 'backspace' }
  | { type: 'delete' }
  | { type: 'left' }
  | { type: 'right' }
  | { type: 'home' }
  | { type: 'end' }
  | { type: 'clear' }
  /** Reemplaza todo el texto (cursor al final salvo que se indique). */
  | { type: 'set'; text: string; cursor?: number }
  /** Coloca el cursor en la frontera de unidad más cercana a `index`. */
  | { type: 'moveTo'; index: number };

/** Largo máximo del texto de un campo. */
export const MAX_LENGTH = 200;

/* ------------------------------------------------------------------ */
/*  Unidades                                                            */
/* ------------------------------------------------------------------ */

const FN_NAMES = [
  'arcsinh', 'arccosh', 'arctanh', 'arcsenh', 'arcsin', 'arccos', 'arctan', 'arcsen', 'arccot', 'arcsec', 'arccsc',
  'arctg', 'cosec', 'asinh', 'acosh', 'atanh', 'asenh', 'asen', 'asin', 'acos', 'atan', 'asec', 'acsc', 'acot', 'sinh', 'cosh',
  'tanh', 'senh', 'sqrt', 'cbrt', 'raiz', 'root', 'sin', 'sen', 'cos', 'tan', 'cot', 'sec', 'csc', 'ctg', 'exp',
  'abs', 'log', 'ln', 'tg',
];
/** Palabras que no son funciones pero se tratan como una sola unidad. */
const WORD_NAMES = [
  'infinito', 'theta', 'lambda', 'omega', 'alpha', 'gamma', 'vacio', 'beta', 'phi', 'rho', 'inf', 'dne', 'ans', 'mu', 'pi',
];
const ALL_NAMES: { name: string; fn: boolean }[] = [
  ...FN_NAMES.map((name) => ({ name, fn: true })),
  ...WORD_NAMES.map((name) => ({ name, fn: false })),
].sort((a, b) => b.name.length - a.name.length || Number(b.fn) - Number(a.fn));

export interface Unit {
  start: number;
  end: number;
  /** Texto de la unidad. */
  text: string;
  /** Nombre de función (`sin(`) o palabra reservada (`pi`, `inf`…) frente a un carácter suelto. */
  named: boolean;
}

const isLetter = (c: string | undefined): boolean => c !== undefined && /[A-Za-z]/.test(c);

function matchName(text: string, p: number): { len: number; fn: boolean } | null {
  for (const { name, fn } of ALL_NAMES) {
    const seg = text.substr(p, name.length);
    if (seg.length !== name.length) continue;
    if (fn ? seg.toLowerCase() === name : seg === name) return { len: name.length, fn };
  }
  return null;
}

/** Divide el texto en unidades de edición. */
export function unitsOf(text: string): Unit[] {
  const out: Unit[] = [];
  const n = text.length;
  let i = 0;
  const push = (start: number, end: number, named: boolean) => out.push({ start, end, text: text.slice(start, end), named });
  while (i < n) {
    const c = text[i]!;
    if (c === ' ' && text.startsWith(' U ', i)) {
      push(i, i + 3, true);
      i += 3;
    } else if (isLetter(c)) {
      const m = matchName(text, i);
      if (m) {
        let end = i + m.len;
        if (m.fn) {
          if (text[end] === '(') end++;
          else if (text.substr(i, m.len).toLowerCase() === 'log' && text[end] === '_') end++;
        }
        push(i, end, true);
        i = end;
      } else {
        // Letra con subíndice numérico (C_1, x_2): una sola unidad.
        const sub = /^_[0-9]+/.exec(text.slice(i + 1));
        const end = sub ? i + 1 + sub[0].length : i + 1;
        push(i, end, !!sub);
        i = end;
      }
    } else {
      push(i, i + 1, false);
      i++;
    }
  }
  return out;
}

/** Fronteras válidas del cursor (ordenadas, incluye 0 y text.length). */
export function boundaries(text: string): number[] {
  const b = [0];
  for (const u of unitsOf(text)) b.push(u.end);
  return b;
}

/** Frontera válida más cercana a `index` (a igual distancia, la de la derecha). */
export function snapCursor(text: string, index: number): number {
  const idx = Math.max(0, Math.min(text.length, Math.round(index)));
  let best = 0;
  let bestD = Infinity;
  for (const b of boundaries(text)) {
    const d = Math.abs(b - idx);
    if (d < bestD || (d === bestD && b > best)) {
      best = b;
      bestD = d;
    }
  }
  return best;
}

/** Como `snapCursor`, pero nunca retrocede: si cae dentro de una unidad, va a su final. */
function snapForward(text: string, index: number): number {
  const idx = Math.max(0, Math.min(text.length, index));
  for (const b of boundaries(text)) if (b >= idx) return b;
  return text.length;
}

/* ------------------------------------------------------------------ */
/*  Reductor                                                            */
/* ------------------------------------------------------------------ */

/** Paréntesis abiertos sin cerrar en `s`. */
function openDepth(s: string): number {
  let d = 0;
  for (const c of s) {
    if (c === '(') d++;
    else if (c === ')') d = Math.max(0, d - 1);
  }
  return d;
}

/** Para cada barra de `s` (por posición): `true` si abre un valor absoluto, `false` si lo cierra. */
function barRoles(s: string): Map<number, boolean> {
  const roles = new Map<number, boolean>();
  let open = 0;
  // ¿Lo anterior es algo completo (número, letra, constante, «)»)? Entonces una barra pendiente se cierra aquí.
  let operand = false;
  for (const u of unitsOf(s)) {
    if (u.text === ' ') continue;
    if (u.text === '|') {
      const opens: boolean = open === 0 || !operand;
      roles.set(u.start, opens);
      open += opens ? 1 : -1;
      operand = !opens;
    } else operand = /^(?:[0-9A-Za-z)\]}!πθφρλαβγμω∞]|[A-Za-z]_\d+|pi|inf|infinito|theta|lambda|omega|alpha|gamma|beta|phi|rho|mu|ans)$/.test(u.text);
  }
  return roles;
}

/** Dónde empieza lo que la tecla a/b toma como numerador: tras el último paréntesis o barra abiertos, coma, = o ∪. */
function groupStart(before: string): number {
  const bars = barRoles(before);
  let depth = 0;
  for (let i = before.length - 1; i >= 0; i--) {
    const c = before[i]!;
    if (c === ')' || c === ']' || c === '}' || bars.get(i) === false) depth++;
    else if (c === '(' || c === '[' || c === '{' || bars.get(i) === true) {
      if (depth === 0) return i + 1;
      depth--;
    } else if (depth === 0 && (c === ',' || c === '=')) return i + 1;
    else if (depth === 0 && before.startsWith(' U ', i)) return i + 3;
  }
  return 0;
}

/** ¿Sin paréntesis el denominador se llevaría solo una parte? (una suma, otra fracción o `sen x`). */
function needsParentheses(part: string): boolean {
  let depth = 0;
  let prev = '';
  const bars = barRoles(part);
  for (const u of unitsOf(part)) {
    const t = u.text;
    const bare = u.named && /^(a(rc)?)?(sinh?|senh?|cosh?|tanh?|cot|sec|csc|ln|log|sen)_?$/i.test(t);
    if (depth === 0 && (bare || t === '/' || t === '±' || ((t === '+' || t === '-') && /[0-9A-Za-z)\]|!πθ]$/.test(prev)))) return true;
    if (t.endsWith('(') || t === '[' || bars.get(u.start) === true) depth++;
    else if (t === ')' || t === ']' || bars.get(u.start) === false) depth--;
    if (t !== ' ') prev = t;
  }
  return false;
}

function fraction(text: string, cursor: number): EditState {
  let start = groupStart(text.slice(0, cursor));
  while (start < cursor && text[start] === ' ') start++;
  const part = text.slice(start, cursor);
  const rest = text.slice(cursor);
  // Ante la barra que cierra un valor absoluto, la fracción se arma dentro de él, igual que ante un «)».
  // (En «||», la segunda barra cierra aunque no haya nada dentro.)
  const closesBar = rest.startsWith('|')
    && (barRoles(text.slice(0, cursor + 1)).get(cursor) === false || barRoles(text.slice(0, cursor)).get(cursor - 1) === true);
  const pair = rest === '' || closesBar || /^[)\]}+\-*/^,=\s]/.test(rest);
  let next: string;
  let caret: number;
  if (!part.trim()) {
    // Sin nada antes: fracción vacía y el cursor en el numerador.
    next = text.slice(0, cursor) + (pair ? '()/()' : '/') + rest;
    caret = cursor + (pair ? 1 : 0);
  } else {
    const top = needsParentheses(part) ? `(${part})` : part;
    const head = text.slice(0, start) + top + (pair ? '/(' : '/');
    next = head + (pair ? ')' : '') + rest;
    caret = head.length;
  }
  if (next.length > MAX_LENGTH) return { text, cursor };
  return { text: next, cursor: snapForward(next, caret) };
}

/** Estado inicial para un texto: cursor al final. */
export const initialEdit = (text = ''): EditState => ({ text, cursor: text.length });

export function reduce(state: EditState, action: EditAction): EditState {
  const text = state.text;
  const cursor = snapForward(text, state.cursor);
  switch (action.type) {
    case 'undo':
      return { text, cursor };
    case 'frac':
      return fraction(text, cursor);
    case 'insert': {
      const ins = action.text;
      if (!ins) return { text, cursor };
      // Cerrar un paréntesis que ya estaba emparejado: solo se salta.
      if (ins === ')' && text[cursor] === ')' && openDepth(text.slice(0, cursor)) > 0) {
        return { text, cursor: cursor + 1 };
      }
      const rest = text.slice(cursor);
      const pair = action.close !== undefined && (rest === '' || /^[)\]}+\-*/^,=\s]/.test(rest));
      const close = pair ? action.close! : '';
      if (text.length + ins.length + close.length > MAX_LENGTH) return { text, cursor };
      if (close) {
        const next = text.slice(0, cursor) + ins + close + rest;
        return { text: next, cursor: snapForward(next, cursor + ins.length) };
      }
      const next = text.slice(0, cursor) + ins + text.slice(cursor);
      const caret = Math.max(0, Math.min(ins.length, action.caret ?? ins.length));
      return { text: next, cursor: snapForward(next, cursor + caret) };
    }
    case 'backspace': {
      if (cursor === 0) return { text, cursor };
      const prev = boundaries(text).filter((b) => b < cursor).pop() ?? 0;
      // Al borrar un «(» o «sin(» recién emparejado, se va también su «)» vacío.
      const dropClose = text[cursor - 1] === '(' && text[cursor] === ')' ? 1 : 0;
      const next = text.slice(0, prev) + text.slice(cursor + dropClose);
      return { text: next, cursor: snapForward(next, prev) };
    }
    case 'delete': {
      if (cursor >= text.length) return { text, cursor };
      const nxt = boundaries(text).find((b) => b > cursor) ?? text.length;
      const next = text.slice(0, cursor) + text.slice(nxt);
      return { text: next, cursor: snapForward(next, cursor) };
    }
    case 'left': {
      const prev = boundaries(text).filter((b) => b < cursor).pop();
      return { text, cursor: prev ?? 0 };
    }
    case 'right': {
      const nxt = boundaries(text).find((b) => b > cursor);
      return { text, cursor: nxt ?? text.length };
    }
    case 'home':
      return { text, cursor: 0 };
    case 'end':
      return { text, cursor: text.length };
    case 'clear':
      return { text: '', cursor: 0 };
    case 'set': {
      const t = action.text.slice(0, MAX_LENGTH);
      return { text: t, cursor: snapCursor(t, action.cursor ?? t.length) };
    }
    case 'moveTo':
      return { text, cursor: snapCursor(text, action.index) };
  }
}

/* ------------------------------------------------------------------ */
/*  Teclado físico                                                      */
/* ------------------------------------------------------------------ */

export type MathMode = 'expr' | 'equation' | 'interval' | 'set' | 'complex';

const ALLOWED = /^[0-9A-Za-z+\-*/^()[\]{}|.,!_±πθφρλαβγμω∞√]$/;

/**
 * Traduce una tecla del teclado físico al texto que se inserta, o `null` si no se admite.
 * Se filtran los caracteres que el motor no entiende; `=` solo en modo ecuación.
 */
export function charForKey(key: string, mode: MathMode = 'expr'): string | null {
  if (key.length !== 1) return null;
  if (key === '×' || key === '·' || key === '⋅') return '*';
  if (key === '÷') return '/';
  if (key === '−' || key === '–') return '-';
  if (key === '=') return mode === 'equation' ? '=' : null;
  if (key === 'U' && (mode === 'interval' || mode === 'set')) return ' U ';
  if (key === '√') return 'sqrt(';
  if (key === '∞') return 'inf';
  if (key === 'π') return 'pi';
  if (!ALLOWED.test(key)) return null;
  return key;
}

/** Acción de edición para una tecla del teclado físico (sin Enter), o `null` si no corresponde. */
export function actionForKey(key: string, mode: MathMode = 'expr'): EditAction | null {
  switch (key) {
    case 'Backspace': return { type: 'backspace' };
    case 'Delete': return { type: 'delete' };
    case 'ArrowLeft': return { type: 'left' };
    case 'ArrowRight': return { type: 'right' };
    case 'Home': return { type: 'home' };
    case 'End': return { type: 'end' };
  }
  const ch = charForKey(key, mode);
  return ch === null ? null : { type: 'insert', text: ch };
}
