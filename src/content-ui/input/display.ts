/**
 * Del texto lineal del motor a glifos amables para mostrar en el campo.
 * Cada glifo corresponde a UNA unidad de edición (ver `unitsOf`), así que el cursor
 * se coloca siempre entre glifos. El valor del campo sigue siendo el texto del motor.
 */
import { unitsOf, type MathMode } from './editor';

export interface Glyph {
  start: number;
  end: number;
  label: string;
  /** Se dibuja como exponente. */
  sup?: boolean;
  /** Se dibuja como subíndice. */
  sub?: boolean;
  /** Subíndice propio de la unidad (`C_1` → `C` con `1` abajo). */
  subLabel?: string;
  /** Función, constante o palabra (se dibuja con peso normal en vez de cursiva). */
  named?: boolean;
  /** Operador (se le da un poco de aire). */
  op?: boolean;
  /** Coma (con espacio fino detrás). */
  comma?: boolean;
}

const GREEK: Record<string, string> = {
  theta: 'θ', phi: 'φ', alpha: 'α', beta: 'β', gamma: 'γ', lambda: 'λ', mu: 'μ', rho: 'ρ', omega: 'ω',
};

const FN_LABEL: Record<string, string> = {
  sin: 'sen', sen: 'sen', asin: 'arcsen', arcsin: 'arcsen', arcsen: 'arcsen',
  sinh: 'senh', senh: 'senh', asinh: 'arcsenh', arcsinh: 'arcsenh', arcsenh: 'arcsenh',
  acos: 'arccos', arccos: 'arccos', atan: 'arctan', arctan: 'arctan', arctg: 'arctan',
  asen: 'arcsen', asenh: 'arcsenh',
  asec: 'arcsec', acsc: 'arccsc', acot: 'arccot', acosh: 'arccosh', atanh: 'arctanh',
  tg: 'tan', ctg: 'cot', cosec: 'csc', raiz: '√',
  sqrt: '√', cbrt: '∛', root: 'ⁿ√',
};

/** Etiqueta de una unidad. */
function labelOf(text: string, mode: MathMode): { label: string; named?: boolean; op?: boolean; comma?: boolean; subLabel?: string } {
  const sb = /^([A-Za-z])_([0-9]+)$/.exec(text);
  if (sb) return { label: sb[1]!, subLabel: sb[2]! };
  switch (text) {
    case '*': return { label: '·', op: true };
    case '-': return { label: '−', op: true };
    case '+': case '=': case '±': return { label: text, op: true };
    case '/': return { label: '/', op: true };
    case ',': return { label: ',', comma: true };
    case ' U ': return { label: '∪', op: true };
    case 'pi': return { label: 'π', named: true };
    case 'inf': case 'infinito': return { label: '∞', named: true };
    case 'dne': return { label: 'no existe', named: true };
    case 'vacio': return { label: '∅', named: true };
    case 'ans': return { label: 'Ans', named: true };
    case 'R':
      if (mode === 'interval') return { label: 'ℝ', named: true };
      break;
    case '_': return { label: '_' };
  }
  const g = GREEK[text];
  if (g) return { label: g };
  const hasParen = text.endsWith('(');
  const bare = (hasParen ? text.slice(0, -1) : text).toLowerCase();
  if (text === 'log_') return { label: 'log', named: true };
  if (hasParen || /^[a-z]{2,}$/.test(bare)) {
    const known = FN_LABEL[bare];
    if (hasParen || known !== undefined || /^(sin|cos|tan|cot|sec|csc|exp|abs|ln|log|cosh|tanh)$/.test(bare)) {
      return { label: (known ?? bare) + (hasParen ? '(' : ''), named: true };
    }
  }
  return { label: text };
}

const isDigitUnit = (t: string): boolean => /^[0-9.]$/.test(t);
const opensGroup = (t: string): boolean => t.endsWith('(') || t === '[' || t === '{';
const closesGroup = (t: string): boolean => t === ')' || t === ']' || t === '}';

/** Marca como exponente/subíndice el operando que sigue a `^` o a `_`. */
function markScripts(glyphs: Glyph[], texts: string[]): void {
  const n = glyphs.length;
  for (let i = 0; i < n; i++) {
    const t = texts[i]!;
    const isSup = t === '^';
    const isSub = t === '_' || t === 'log_';
    if (!isSup && !isSub) continue;
    const flag = isSup ? 'sup' : 'sub';
    if (isSup || t === '_') glyphs[i]![flag] = true;
    let j = i + 1;
    if (isSup && (texts[j] === '-' || texts[j] === '+')) glyphs[j++]![flag] = true;
    if (j >= n) continue;
    const first = texts[j]!;
    if (isDigitUnit(first)) {
      while (j < n && isDigitUnit(texts[j]!)) glyphs[j++]![flag] = true;
    } else if (opensGroup(first) && isSup) {
      let depth = 0;
      while (j < n) {
        const u = texts[j]!;
        if (opensGroup(u)) depth++;
        else if (closesGroup(u)) depth--;
        glyphs[j]![flag] = true;
        j++;
        if (depth <= 0) break;
      }
    } else if (!opensGroup(first)) {
      glyphs[j]![flag] = true;
    }
  }
}

export function glyphsOf(text: string, mode: MathMode = 'expr'): Glyph[] {
  const units = unitsOf(text);
  const glyphs: Glyph[] = units.map((u) => ({ start: u.start, end: u.end, ...labelOf(u.text, mode) }));
  markScripts(glyphs, units.map((u) => u.text));
  return glyphs;
}
