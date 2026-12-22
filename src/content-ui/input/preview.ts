/**
 * Vista previa en LaTeX de lo que el estudiante escribió, tal como lo entiende el motor.
 * Nunca lanza: devuelve `empty`, `ok` (con el LaTeX) o `error` (con un mensaje para mostrar).
 */
import { parseSetText, toLatex, tryParse } from '@/core/math';
import type { MathMode } from './editor';

export type PreviewResult =
  | { kind: 'empty' }
  | { kind: 'ok'; latex: string }
  | { kind: 'error'; message: string };

class PreviewError extends Error {}

const fail = (msg: string): never => {
  throw new PreviewError(msg);
};

/** Parte `s` por `isSep` solo fuera de paréntesis, corchetes y llaves. */
function splitTop(s: string, isSep: (c: string) => boolean): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (const c of s) {
    if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') depth = Math.max(0, depth - 1);
    if (depth === 0 && isSep(c)) {
      out.push(cur);
      cur = '';
    } else cur += c;
  }
  out.push(cur);
  return out;
}

function exprLatex(text: string, complex = false): string {
  const t = text.trim();
  if (t === 'dne') return '\\text{no existe}';
  const r = tryParse(t, { complex });
  if (!r.ok) return fail(r.error.message);
  return toLatex(r.node, { complex });
}

/** Una expresión que puede llevar `±` (solo en listas de soluciones). */
function pmLatex(text: string): string {
  const parts = splitTop(text, (c) => c === '±');
  if (parts.length === 1) return exprLatex(text);
  const first = parts[0]!.trim();
  const pieces: string[] = [];
  parts.forEach((p, i) => {
    if (!p.trim()) {
      if (i === 0) return;
      fail('Falta un valor después de ±');
    }
    pieces.push(exprLatex(p));
  });
  return (first ? pieces[0]! + '\\pm ' + pieces.slice(1).join('\\pm ') : '\\pm ' + pieces.join('\\pm '));
}

function equationLatex(text: string): string {
  const sides = text.split('=');
  if (sides.length === 1) return exprLatex(text);
  if (sides.length > 2) return fail('Una ecuación lleva un solo signo =');
  const [l, r] = sides as [string, string];
  if (!l.trim() || !r.trim()) return fail('Falta un lado de la ecuación');
  return `${exprLatex(l)} = ${exprLatex(r)}`;
}

function setLatex(text: string): string {
  // Lo mismo que entiende la calificación: «vacío», ∅ y las llaves de alrededor.
  const parsed = parseSetText(text);
  if ('none' in parsed) return '\\varnothing';
  const t = text.trim();
  const braces = t.startsWith('{') && t.endsWith('}');
  const items = splitTop(braces ? t.slice(1, -1) : t, (c) => c === ',' || c === ';');
  const list = items
    .map((it, i) => {
      if (!it.trim()) return fail(i === items.length - 1 ? 'Falta un valor después de la coma' : 'Hay una coma de más');
      return pmLatex(it);
    })
    .join(',\\ ');
  return braces ? `\\left\\{${list}\\right\\}` : list;
}

function endpointLatex(text: string): string {
  if (!text.trim()) return fail('Falta un extremo del intervalo');
  return exprLatex(text);
}

function intervalPieceLatex(raw: string): string {
  const s = raw.trim();
  if (!s) return fail('Falta un intervalo junto a la unión ∪');
  if (s === 'R') return '\\mathbb{R}';
  if (/^(vac[ií]o|∅|ø)$/i.test(s)) return '\\varnothing';
  const first = s[0]!;
  const last = s[s.length - 1]!;
  if (first === '{') {
    if (last !== '}') return fail('Falta cerrar la llave }');
    const inner = s.slice(1, -1).trim();
    if (!inner) return '\\varnothing';
    return '\\left\\{' + splitTop(inner, (c) => c === ',').map(endpointLatex).join(',\\ ') + '\\right\\}';
  }
  if (first === '(' || first === '[') {
    if (last !== ')' && last !== ']') return fail('Falta cerrar el intervalo con ) o ]');
    const inner = s.slice(1, -1);
    const ends = splitTop(inner, (c) => c === ',');
    if (ends.length !== 2) return fail('Un intervalo lleva dos extremos separados por una coma, por ejemplo (1, 5]');
    const open = first === '(' ? '(' : '[';
    const close = last === ')' ? ')' : ']';
    return `${open}${endpointLatex(ends[0]!)},\\ ${endpointLatex(ends[1]!)}${close}`;
  }
  return fail('Escribe el intervalo entre paréntesis o corchetes, por ejemplo (1, 5]');
}

function intervalLatex(text: string): string {
  return splitTop(text, (c) => c === 'U' || c === 'u' || c === '∪').map(intervalPieceLatex).join(' \\cup ');
}

export function previewOf(text: string, mode: MathMode = 'expr'): PreviewResult {
  if (!text.trim()) return { kind: 'empty' };
  try {
    switch (mode) {
      case 'equation': return { kind: 'ok', latex: equationLatex(text) };
      case 'set': return { kind: 'ok', latex: setLatex(text) };
      case 'interval': return { kind: 'ok', latex: intervalLatex(text) };
      case 'complex': return { kind: 'ok', latex: exprLatex(text, true) };
      default: return { kind: 'ok', latex: exprLatex(text) };
    }
  } catch (e) {
    if (e instanceof PreviewError) return { kind: 'error', message: e.message };
    return { kind: 'error', message: 'No se pudo interpretar lo que escribiste' };
  }
}
