/**
 * Validación de texto visible: RichText, LaTeX suelto e «higiene» (síntomas de
 * contenido mal construido: `1x`, `+ -`, `sqrt` sin barra, `undefined`…).
 */
import katex from 'katex';
import { KATEX_MACROS, katexOptions } from '@/content-ui/richtext/katexConfig';
import { parseRichText, validateLatex, validateRichText, type Block, type Inline } from '@/content-ui/richtext/parse';

/** Un hallazgo: `rule` es estable (sirve para deduplicar); `at` es el extracto concreto. */
export interface Issue {
  rule: string;
  at?: string;
}

export type HygieneLevel = 'full' | 'core';

/* -------------------------------------------------------------------------- */
/*  Utilidades                                                                 */
/* -------------------------------------------------------------------------- */

export function excerpt(s: string, index = 0, len = 44): string {
  const from = Math.max(0, index - 12);
  const cut = s.slice(from, from + len).replace(/\n/g, '↵');
  return `${from > 0 ? '…' : ''}${cut}${from + len < s.length ? '…' : ''}`;
}

/** Sustituye el contenido de `\text{…}` y similares por vacío (con llaves anidadas). */
export function stripTextCommands(latex: string): string {
  const re = /\\(?:text|textbf|textit|textrm|textsf|texttt|mathrm|mathbf|mathit|mathsf|mathtt|operatorname\*?|mbox|htmlClass)\s*\{/g;
  let out = '';
  let pos = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(latex)) !== null) {
    if (m.index < pos) continue;
    out += latex.slice(pos, m.index) + '\\text{';
    let depth = 1;
    let i = m.index + m[0].length;
    for (; i < latex.length && depth > 0; i++) {
      if (latex[i] === '\\') i++;
      else if (latex[i] === '{') depth++;
      else if (latex[i] === '}') depth--;
    }
    out += '}';
    pos = i;
    re.lastIndex = i;
  }
  return out + latex.slice(pos);
}

/** Contenido de las `n` primeras llaves que siguen a `from` (para `\frac{a}{b}`). */
function braceGroups(s: string, from: number, count: number): string[] | null {
  const groups: string[] = [];
  let i = from;
  for (let g = 0; g < count; g++) {
    while (i < s.length && /\s/.test(s[i])) i++;
    if (s[i] !== '{') return null;
    let depth = 1;
    const start = ++i;
    for (; i < s.length && depth > 0; i++) {
      if (s[i] === '\\') i++;
      else if (s[i] === '{') depth++;
      else if (s[i] === '}') depth--;
    }
    if (depth !== 0) return null;
    groups.push(s.slice(start, i - 1));
  }
  return groups;
}

/* -------------------------------------------------------------------------- */
/*  Extracción de segmentos del RichText                                       */
/* -------------------------------------------------------------------------- */

export interface Segments {
  math: string[];
  plain: string[];
}

export function segmentsOf(text: string): Segments {
  const seg: Segments = { math: [], plain: [] };
  const inl = (list: Inline[]): void => {
    for (const n of list) {
      if (n.t === 'math') seg.math.push(n.latex);
      else if (n.t === 'text') seg.plain.push(n.text);
      else inl(n.children);
    }
  };
  for (const b of parseRichText(text) as Block[]) {
    if (b.t === 'math') seg.math.push(b.latex);
    else if (b.t === 'p') inl(b.inline);
    else for (const it of b.items) inl(it);
  }
  return seg;
}

/** ¿Hay un salto de línea dentro de una fórmula `$…$` en línea? (señal de `\n`, `\neq`, `\nu` sin String.raw). */
function newlineInInlineMath(text: string): string | null {
  let i = 0;
  while (i < text.length) {
    if (text[i] === '\\') {
      i += 2;
    } else if (text.startsWith('$$', i)) {
      const e = text.indexOf('$$', i + 2);
      if (e < 0) return null;
      i = e + 2;
    } else if (text[i] === '$') {
      let j = i + 1;
      while (j < text.length && text[j] !== '$') j += text[j] === '\\' ? 2 : 1;
      const body = text.slice(i + 1, j);
      if (body.includes('\n')) return excerpt(text, i);
      i = j + 1;
    } else i++;
  }
  return null;
}

/* -------------------------------------------------------------------------- */
/*  KaTeX en modo estricto                                                     */
/* -------------------------------------------------------------------------- */

/** Avisos de modo estricto que se toleran porque nuestras macros los provocan. */
const ALLOWED_STRICT = new Set(['htmlExtension']);
const MACRO_ACCENTS = new Set(
  Object.values(KATEX_MACROS)
    .join('')
    .split('')
    .filter((c) => /[^\x00-\x7f]/.test(c)),
);

export function strictIssues(latex: string, display = false): Issue[] {
  const out: Issue[] = [];
  const bare = stripTextCommands(latex);
  const opts = {
    ...katexOptions({ display, throwOnError: true }),
    strict: (code: string, msg: string) => {
      if (ALLOWED_STRICT.has(code)) return 'ignore' as const;
      if (code === 'unicodeTextInMathMode') {
        const ch = /"(.)"/.exec(msg)?.[1];
        // Letra acentuada que solo viene de una macro (p. ej. `\lim` → «lím»): se tolera.
        if (ch && MACRO_ACCENTS.has(ch) && !bare.includes(ch)) return 'ignore' as const;
        out.push({
          rule: `Letra acentuada «${ch ?? '?'}» en modo matemático: escríbela dentro de \\text{…}`,
          at: excerpt(latex),
        });
        return 'ignore' as const;
      }
      out.push({ rule: `KaTeX (modo estricto): ${msg}`, at: excerpt(latex) });
      return 'ignore' as const;
    },
  };
  try {
    katex.renderToString(latex, opts);
  } catch {
    // Los errores de sintaxis los informa `validateRichText` / `validateLatex`.
  }
  return out;
}

/** Convierte los mensajes de `parse.ts` en hallazgos estables (extractos entre «» aparte). */
function fromMessages(msgs: string[]): Issue[] {
  return msgs.map((m) => {
    if (/^Contiene /.test(m)) return { rule: m };
    const at = /«([^»]*)»/.exec(m)?.[1];
    return { rule: m.replace(/«[^»]*»/g, '«…»').replace(/\s+/g, ' '), at };
  });
}

/* -------------------------------------------------------------------------- */
/*  Higiene                                                                    */
/* -------------------------------------------------------------------------- */

/** Palabras de comandos LaTeX que, sin barra invertida, delatan un `String.raw` olvidado. */
const COMMAND_WORDS = new Set(
  (
    'frac sqrt cdot left right infty theta alpha beta times text quad approx operatorname mathbb circ langle rangle ' +
    'lim int sum sen sin cos tan cot sec csc log ln pi pm leq geq neq cup cap to dots'
  ).split(' '),
);

const PLACEHOLDERS: [RegExp, string][] = [
  [/\bundefined\b/, 'undefined'],
  [/\bNaN\b/, 'NaN'],
  [/-?\bInfinity\b/, 'Infinity'],
  [/\[object\b/, '[object …]'],
  [/\bnull\b/, 'null'],
];

/** Reglas sobre una fórmula (un segmento matemático). */
function mathHygiene(latex: string, out: Issue[]): void {
  const mt = stripTextCommands(latex);
  const rules: [RegExp, string][] = [
    [/\+\s*-/, 'signo doble «+ -»: usa fmt.terms / fmt.signed'],
    [/-\s*-/, 'signo doble «- -»: usa fmt.paren / fmt.signed'],
    [/\+\s*\+/, 'signo doble «+ +»'],
    [/-\s*\+/, 'signo doble «- +»'],
    // (no dentro de subíndices: `b_{1j}`, `a_{1k}` son índices, no coeficientes)
    [/(?<![\d.\w\\^_])(?<!_\{[^{}]*)1(?=[a-zA-Z]|\\(?:pi|theta|alpha|beta|sqrt|sen|cos|tan|ln|log|lim)(?![a-zA-Z]))/, 'coeficiente 1 explícito (p. ej. «1x»): usa fmt.coef / fmt.terms'],
    [/(?<![\d.\w\\^_])0(?=[a-zA-Z])/, 'término con coeficiente 0 (p. ej. «0x»)'],
    [/(?<![\w.])-0(?![\d.])/, '«-0» suelto'],
    [/\\[dt]?frac\s*\{\s*\}/, '«\\frac{}{…}» con numerador vacío'],
    [/[^\s]\s*=\s*[,;.](?!\d)/, 'igualdad sin lado derecho («= ,»): el generador dejó una expresión vacía'],
  ];
  for (const [re, rule] of rules) {
    const m = re.exec(mt);
    if (m) out.push({ rule, at: excerpt(mt, m.index) });
  }
  // Exponente 1 explícito (salvo el límite superior de \int_0^1, \sum_{k=1}^1, |_0^1…).
  const ex = /\^\s*(?:\{\s*1\s*\}|1(?!\d))/g;
  let em: RegExpExecArray | null;
  while ((em = ex.exec(mt)) !== null) {
    if (/_(?:\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\}|[^\s{}^])\s*$/.test(mt.slice(0, em.index))) continue;
    out.push({ rule: 'exponente 1 explícito (p. ej. «x^{1}»)', at: excerpt(mt, em.index) });
    break;
  }
  // \frac{…}{1} y \frac{…}{} (denominador 1 o vacío).
  const fr = /\\[dt]?frac(?![a-zA-Z])/g;
  let fm: RegExpExecArray | null;
  while ((fm = fr.exec(mt)) !== null) {
    const g = braceGroups(mt, fm.index + fm[0].length, 2);
    if (!g) continue;
    if (g[1].trim() === '1') out.push({ rule: 'fracción con denominador 1 («\\frac{…}{1}»)', at: excerpt(mt, fm.index) });
    else if (g[1].trim() === '') out.push({ rule: '«\\frac{…}{}» con denominador vacío', at: excerpt(mt, fm.index) });
    else if (g[0].trim() === '') out.push({ rule: '«\\frac{}{…}» con numerador vacío', at: excerpt(mt, fm.index) });
  }
  // Comandos sin barra invertida.
  const noCmd = mt.replace(/\\[A-Za-z]+/g, ' ').replace(/\\./g, ' ');
  const tw = /[A-Za-z]+/g;
  let tm: RegExpExecArray | null;
  while ((tm = tw.exec(noCmd)) !== null) {
    if (COMMAND_WORDS.has(tm[0])) {
      out.push({
        rule: `«${tm[0]}» sin barra invertida en una fórmula (¿falta \\${tm[0]} o usar String.raw?)`,
        at: excerpt(mt, mt.indexOf(tm[0])),
      });
      break;
    }
  }
}

/** Higiene de un texto (RichText o LaTeX). `core` omite las reglas de signos y coeficientes. */
export function hygiene(text: string, kind: 'rich' | 'latex', level: HygieneLevel = 'full'): Issue[] {
  const out: Issue[] = [];
  for (const [re, name] of PLACEHOLDERS) {
    const m = re.exec(text);
    if (m) out.push({ rule: `contiene «${name}»`, at: excerpt(text, m.index) });
  }
  const dec = /\d+\.\d{7,}/.exec(text);
  if (dec) out.push({ rule: 'decimal con 7 o más cifras (ruido de coma flotante)', at: dec[0] });

  const math = kind === 'latex' ? [text] : segmentsOf(text).math;
  for (const seg of math) {
    if (level === 'full') {
      mathHygiene(seg, out);
    } else {
      const sub: Issue[] = [];
      mathHygiene(seg, sub);
      out.push(...sub.filter((i) => i.rule.includes('sin barra invertida')));
    }
  }
  if (kind === 'rich') {
    const gap = /[^$\s]\s*=\s*\$\s*[,;.](?!\d)/.exec(text); // `$=$` suelto es el símbolo, no un hueco
    if (gap) out.push({ rule: 'igualdad sin lado derecho («= $,»): el generador dejó una expresión vacía', at: excerpt(text, gap.index) });
    const nl = newlineInInlineMath(text);
    if (nl) out.push({ rule: 'salto de línea dentro de una fórmula en línea (¿\\n, \\neq o \\nu sin String.raw?)', at: nl });
  }
  return out;
}

/* -------------------------------------------------------------------------- */
/*  API pública                                                                */
/* -------------------------------------------------------------------------- */

/** Todo lo que está mal en un RichText (sintaxis, KaTeX estricto e higiene). */
export function richIssues(text: string, level: HygieneLevel = 'full'): Issue[] {
  if (typeof text !== 'string') return [{ rule: 'no es una cadena de texto' }];
  const out = fromMessages(validateRichText(text));
  const seg = segmentsOf(text);
  const blocks = parseRichText(text);
  // KaTeX estricto, con el modo (en línea / destacado) correcto.
  for (const b of blocks) if (b.t === 'math' && b.latex.trim()) out.push(...strictIssues(b.latex, true));
  const inlineMath = seg.math.filter((m) => !blocks.some((b) => b.t === 'math' && b.latex === m));
  for (const m of inlineMath) if (m.trim()) out.push(...strictIssues(m, false));
  out.push(...hygiene(text, 'rich', level).filter((i) => !/«(undefined|NaN|Infinity|\[object …\])»/.test(i.rule)));
  return out;
}

/** Todo lo que está mal en un fragmento LaTeX suelto (sin `$`). */
export function latexIssues(latex: string, level: HygieneLevel = 'full'): Issue[] {
  if (typeof latex !== 'string') return [{ rule: 'no es una cadena de texto' }];
  if (latex.trim() === '') return [{ rule: 'fórmula vacía' }];
  const out = fromMessages(validateLatex(latex, true));
  if (latex.includes('$')) out.push({ rule: 'contiene «$»: aquí va LaTeX puro, sin delimitadores', at: excerpt(latex, latex.indexOf('$')) });
  out.push(...strictIssues(latex, true));
  out.push(...hygiene(latex, 'latex', level).filter((i) => !/«(undefined|NaN|\[object …\])»/.test(i.rule)));
  return out;
}
