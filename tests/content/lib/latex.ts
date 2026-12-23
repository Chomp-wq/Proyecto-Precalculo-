/**
 * LaTeX sencillo → sintaxis que teclearía quien estudia. Solo para las reglas del arnés (copiar el enunciado,
 * teclear la respuesta mostrada, valores de deslizadores). Devuelve `null` si hay algo que no sabe convertir:
 * preferimos no revisar a inventar una entrada.
 */

const SYMBOLS: Record<string, string> = {
  pi: ' pi ', theta: ' theta ', alpha: ' alpha ', beta: ' beta ', infty: ' inf ', cdot: ' * ', times: ' * ', div: ' / ',
  pm: ' ± ', cup: ' U ', varnothing: ' vacio ', emptyset: ' vacio ',
  sin: ' sin', sen: ' sin', cos: ' cos', tan: ' tan', cot: ' cot', sec: ' sec', csc: ' csc', ln: ' ln', log: ' log',
  arcsin: ' asin', arcsen: ' asin', arccos: ' acos', arctan: ' atan', sinh: ' sinh', senh: ' sinh', cosh: ' cosh', tanh: ' tanh',
  langle: ' < ', rangle: ' > ', lbrace: ' { ', rbrace: ' } ',
};
const OPERATORS: Record<string, string> = { sen: 'sin', sin: 'sin', arcsen: 'asin', arccos: 'acos', arctan: 'atan', senh: 'sinh', arccot: 'acot', arcsec: 'asec', arccsc: 'acsc' };
const SPACING = /\\[,;:! ]|\\(?:quad|qquad|left\.|right\.|displaystyle|limits)(?![a-zA-Z])|~/g;

/** Índice justo después de la llave que cierra la abierta en `open`, o -1. */
function closing(s: string, open: number): number {
  let depth = 0;
  for (let i = open; i < s.length; i++) {
    if (s[i] === '\\') i++;
    else if (s[i] === '{') depth++;
    else if (s[i] === '}' && --depth === 0) return i + 1;
  }
  return -1;
}

/** Argumento de un comando: `{…}` o el siguiente carácter. */
function arg(s: string, i: number): [string, number] | null {
  while (s[i] === ' ') i++;
  if (s[i] === '{') {
    const end = closing(s, i);
    return end < 0 ? null : [s.slice(i + 1, end - 1), end];
  }
  const m = /^(\\[a-zA-Z]+|[^\s\\{}])/.exec(s.slice(i));
  return m ? [m[0], i + m[0].length] : null;
}

function convert(s: string): string | null {
  let out = '';
  for (let i = 0; i < s.length; ) {
    const c = s[i];
    if (c === '\\') {
      const name = /^\\([a-zA-Z]+|.)/.exec(s.slice(i))?.[1] ?? '';
      i += name.length + 1;
      if (name === 'left' || name === 'right') continue;
      if (name === '{' || name === '}') out += name;
      else if (name === 'frac' || name === 'dfrac' || name === 'tfrac') {
        const a = arg(s, i);
        const b = a && arg(s, a[1]);
        if (!a || !b) return null;
        const num = convert(a[0]);
        const den = convert(b[0]);
        if (num === null || den === null) return null;
        out += `((${num})/(${den}))`;
        i = b[1];
      } else if (name === 'sqrt') {
        const idx = /^\s*\[([^\]]*)\]/.exec(s.slice(i));
        if (idx) i += idx[0].length;
        const a = arg(s, i);
        const body = a && convert(a[0]);
        if (!a || body === null) return null;
        const n = idx?.[1].trim();
        out += !n || n === '2' ? ` sqrt(${body})` : n === '3' ? ` cbrt(${body})` : ` (${body})^(1/(${n}))`;
        i = a[1];
      } else if (name === 'operatorname') {
        const a = arg(s, i);
        const fn = a && OPERATORS[a[0].trim()];
        if (!a || !fn) return null;
        out += ` ${fn}`;
        i = a[1];
      } else if (/^(azul|rojo|verde|naranja|morado|rosa|cian|gris|mathrm|boldsymbol|mathbf)$/.test(name)) {
        const a = arg(s, i);
        const body = a && convert(a[0]);
        if (!a || body === null) return null;
        out += body;
        i = a[1];
      } else if (name === 'mathbb') {
        const a = arg(s, i);
        if (a?.[0] !== 'R') return null;
        out += ' R ';
        i = a[1];
      } else if (SYMBOLS[name] !== undefined) out += SYMBOLS[name];
      else return null;
    } else if (c === '^') {
      const a = arg(s, i + 1);
      const body = a && convert(a[0]);
      if (!a || body === null) return null;
      out += /^\w$/.test(body) ? `^${body}` : `^(${body})`;
      i = a[1];
    } else if (c === '_' || c === '&' || c === '$') return null;
    else if (c === '{') {
      const end = closing(s, i);
      const body = end < 0 ? null : convert(s.slice(i + 1, end - 1));
      if (body === null) return null;
      // `{,}` (coma de millares o decimal) se queda como está; una llave de agrupación no se escribe.
      out += body;
      i = end;
    } else {
      out += c;
      i++;
    }
  }
  return out;
}

/** `|x|` → `abs(x)` (solo sin anidar). */
function bars(s: string): string | null {
  const parts = s.split('|');
  if (parts.length % 2 === 0) return null;
  return parts.map((p, i) => (i % 2 ? ` abs(${p})` : p)).join('');
}

export function latexToInput(latex: string): string | null {
  const clean = latex.replace(SPACING, ' ').replace(/\\lvert|\\rvert|\\vert/g, '|').replace(/−/g, '-');
  const out = convert(clean);
  if (out === null) return null;
  const s = bars(out);
  return s === null ? null : s.replace(/\s+/g, ' ').trim();
}
