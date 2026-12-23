/**
 * Analizador de texto enriquecido (puro, sin React ni DOM).
 * Sintaxis: párrafos, listas `- ` y `1. `, `$$…$$`, `$…$`, `**negrita**`, `*cursiva*`.
 */
import katex from 'katex';
import { katexOptions } from './katexConfig';

export type Inline =
  | { t: 'text'; text: string }
  | { t: 'math'; latex: string }
  | { t: 'bold'; children: Inline[] }
  | { t: 'italic'; children: Inline[] }
  | { t: 'color'; color: ColorMacro; children: Inline[] };

export const COLOR_MACROS = ['azul', 'rojo', 'verde', 'naranja', 'morado', 'rosa', 'cian', 'gris'] as const;
export type ColorMacro = (typeof COLOR_MACROS)[number];
const COLOR_RE = new RegExp(`^\\\\(${COLOR_MACROS.join('|')})\\{`);

/** Índice de la llave `}` que cierra la abierta justo antes de `from` (llaves equilibradas), o -1. */
function findBrace(s: string, from: number): number {
  let depth = 1;
  for (let i = from; i < s.length; i++) {
    if (s[i] === '\\') i++;
    else if (s[i] === '{') depth++;
    else if (s[i] === '}' && --depth === 0) return i;
  }
  return -1;
}

export type Block =
  | { t: 'p'; inline: Inline[] }
  | { t: 'ul'; items: Inline[][] }
  /** `start`: número del primer elemento, cuando el autor no empieza en 1. */
  | { t: 'ol'; items: Inline[][]; start?: number }
  | { t: 'math'; latex: string };

interface Ctx {
  problems: string[];
}

/** Índice del `$` de cierre (sin escapar) a partir de `from`, o -1. */
function findMathEnd(s: string, from: number): number {
  for (let i = from; i < s.length; i++) {
    if (s[i] === '\\') i++;
    else if (s[i] === '$') return i;
  }
  return -1;
}

/** Busca `delim` fuera de las zonas de matemática en línea. */
function findClose(s: string, from: number, delim: string): number {
  for (let i = from; i < s.length; i++) {
    if (s[i] === '\\') {
      i++;
    } else if (s[i] === '$') {
      const e = findMathEnd(s, i + 1);
      if (e < 0) return -1;
      i = e;
    } else if (s.startsWith(delim, i)) {
      // `*` simple no debe confundirse con el inicio de `**`.
      if (delim === '*' && s[i + 1] === '*') {
        i++;
        continue;
      }
      return i;
    }
  }
  return -1;
}

function parseInline(s: string, ctx: Ctx): Inline[] {
  const out: Inline[] = [];
  let buf = '';
  const flush = () => {
    if (buf) out.push({ t: 'text', text: buf });
    buf = '';
  };
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === '\\' && s[i + 1] === '$') {
      buf += '$';
      i += 2;
    } else if (c === '\\' && COLOR_RE.test(s.slice(i, i + 10))) {
      const name = COLOR_RE.exec(s.slice(i, i + 10))![1] as ColorMacro;
      const start = i + name.length + 2;
      const e = findBrace(s, start);
      if (e < 0) {
        ctx.problems.push(`Macro \\${name}{ sin cerrar cerca de «${s.slice(i, i + 24)}»`);
        buf += s.slice(i);
        i = s.length;
      } else {
        flush();
        out.push({ t: 'color', color: name, children: parseInline(s.slice(start, e), ctx) });
        i = e + 1;
      }
    } else if (c === '$') {
      const e = findMathEnd(s, i + 1);
      if (e < 0) {
        ctx.problems.push(`Delimitador $ sin cerrar cerca de «${s.slice(i, i + 24)}»`);
        buf += s.slice(i);
        i = s.length;
      } else {
        flush();
        out.push({ t: 'math', latex: s.slice(i + 1, e) });
        i = e + 1;
      }
    } else if (c === '*' && s[i + 1] === '*' && s[i + 2] !== undefined && s[i + 2] !== ' ') {
      const e = findClose(s, i + 2, '**');
      if (e < 0) {
        buf += '**';
        i += 2;
      } else {
        flush();
        out.push({ t: 'bold', children: parseInline(s.slice(i + 2, e), ctx) });
        i = e + 2;
      }
    } else if (c === '*' && s[i + 1] !== undefined && s[i + 1] !== ' ' && s[i + 1] !== '*') {
      const e = findClose(s, i + 1, '*');
      if (e < 0) {
        buf += c;
        i += 1;
      } else {
        flush();
        out.push({ t: 'italic', children: parseInline(s.slice(i + 1, e), ctx) });
        i = e + 1;
      }
    } else {
      buf += c;
      i += 1;
    }
  }
  flush();
  return out;
}

const UL = /^\s*-\s+(.*)$/;
const OL = /^\s*(\d+)[.)]\s+(.*)$/;

function parseTextChunk(chunk: string, ctx: Ctx, blocks: Block[]): void {
  for (const para of chunk.split(/\n[ \t]*\n/)) {
    const lines = para.split('\n').filter((l) => l.trim() !== '');
    let prose: string[] = [];
    let list: { kind: 'ul' | 'ol'; items: Inline[][]; start?: number } | null = null;
    const flushProse = () => {
      if (prose.length) blocks.push({ t: 'p', inline: parseInline(prose.join(' '), ctx) });
      prose = [];
    };
    const flushList = () => {
      if (list) blocks.push({ t: list.kind, items: list.items, ...(list.start === undefined ? {} : { start: list.start }) });
      list = null;
    };
    for (const line of lines) {
      const u = UL.exec(line);
      const o = u ? null : OL.exec(line);
      const m = u ?? o;
      if (m) {
        flushProse();
        const kind = u ? 'ul' : 'ol';
        if (list && list.kind !== kind) flushList();
        if (!list) list = { kind, items: [], ...(o && Number(o[1]) !== 1 ? { start: Number(o[1]) } : {}) };
        list.items.push(parseInline(o ? o[2] : m[1], ctx));
      } else if (list && /^\s{2,}\S/.test(line)) {
        // Continuación de un elemento de lista.
        const last = list.items.length - 1;
        list.items[last] = list.items[last].concat(parseInline(' ' + line.trim(), ctx));
      } else {
        flushList();
        prose.push(line.trim());
      }
    }
    flushList();
    flushProse();
  }
}

function parseWithProblems(text: string, ctx: Ctx): Block[] {
  const blocks: Block[] = [];
  const src = text.replace(/\r\n/g, '\n');
  let pos = 0;
  while (pos < src.length) {
    const start = src.indexOf('$$', pos);
    if (start < 0) {
      parseTextChunk(src.slice(pos), ctx, blocks);
      break;
    }
    const end = src.indexOf('$$', start + 2);
    if (end < 0) {
      ctx.problems.push(`Delimitador $$ sin cerrar cerca de «${src.slice(start, start + 24)}»`);
      parseTextChunk(src.slice(pos), ctx, blocks);
      break;
    }
    parseTextChunk(src.slice(pos, start), ctx, blocks);
    blocks.push({ t: 'math', latex: src.slice(start + 2, end).trim() });
    pos = end + 2;
  }
  return blocks;
}

/** Convierte texto enriquecido en bloques. Nunca lanza. */
export function parseRichText(text: string): Block[] {
  return parseWithProblems(text, { problems: [] });
}

function* mathOf(blocks: Block[]): Generator<{ latex: string; display: boolean }> {
  function* inl(list: Inline[]): Generator<{ latex: string; display: boolean }> {
    for (const n of list) {
      if (n.t === 'math') yield { latex: n.latex, display: false };
      else if (n.t === 'bold' || n.t === 'italic' || n.t === 'color') yield* inl(n.children);
    }
  }
  for (const b of blocks) {
    if (b.t === 'math') yield { latex: b.latex, display: true };
    else if (b.t === 'p') yield* inl(b.inline);
    else for (const it of b.items) yield* inl(it);
  }
}

const CONTROL = /[\x00-\x08\x09\x0b\x0c\x0d\x0e-\x1f\x7f]/;
const CONTROL_NAMES: Record<string, string> = {
  '\t': 'tabulador (¿\\t sin String.raw?)',
  '\f': 'avance de página (¿\\f sin String.raw?)',
  '\b': 'retroceso (¿\\b sin String.raw?)',
  '\v': 'tabulador vertical (¿\\v sin String.raw?)',
  '\r': 'retorno de carro (¿\\r sin String.raw?)',
};

/** Lista de problemas del texto; vacía si es válido. Pensada para el arnés de contenido en Node. */
export function validateRichText(text: string): string[] {
  const problems: string[] = [];
  if (typeof text !== 'string') return ['El texto no es una cadena'];

  // Los saltos de línea de CRLF no cuentan como control.
  const m = CONTROL.exec(text.replace(/\r\n/g, '\n'));
  if (m) {
    const ch = m[0];
    const name = CONTROL_NAMES[ch] ?? `código ${ch.charCodeAt(0)}`;
    const at = m.index;
    problems.push(`Carácter de control: ${name} cerca de «${text.slice(Math.max(0, at - 12), at + 12).replace(CONTROL, '␀')}»`);
  }
  if (/\bundefined\b/.test(text)) problems.push('Contiene la cadena «undefined»');
  if (/\bNaN\b/.test(text)) problems.push('Contiene la cadena «NaN»');
  if (/\[object Object\]/.test(text)) problems.push('Contiene «[object Object]»');
  if (/\bInfinity\b/.test(text)) problems.push('Contiene la cadena «Infinity»');

  const ctx: Ctx = { problems };
  const blocks = parseWithProblems(text, ctx);
  for (const { latex, display } of mathOf(blocks)) {
    if (latex.trim() === '') {
      problems.push('Fórmula vacía');
      continue;
    }
    try {
      katex.renderToString(latex, katexOptions({ display, throwOnError: true }));
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      problems.push(`Error de KaTeX en «${latex.slice(0, 60)}»: ${msg}`);
    }
  }
  return problems;
}

/** Valida una fórmula LaTeX suelta (para campos `math`, `formulas`, etc.). */
export function validateLatex(latex: string, display = true): string[] {
  const out: string[] = [];
  const m = CONTROL.exec(latex);
  if (m) out.push(`Carácter de control en la fórmula: ${CONTROL_NAMES[m[0]] ?? m[0].charCodeAt(0)}`);
  if (/\bundefined\b|\bNaN\b|\[object Object\]/.test(latex)) out.push('La fórmula contiene undefined/NaN/[object Object]');
  try {
    katex.renderToString(latex, katexOptions({ display, throwOnError: true }));
  } catch (e) {
    out.push(`Error de KaTeX: ${e instanceof Error ? e.message : String(e)}`);
  }
  return out;
}
