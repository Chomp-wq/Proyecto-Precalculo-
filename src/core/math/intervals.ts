import { MathSyntaxError } from './errors';
import { evalReal, variables } from './evaluate';
import { normalizeInput, tryParse } from './parser';
import { toLatex } from './print';
import { formatNumber } from './numeric';

/** Un trozo conexo de la recta real. Un punto suelto es `lo === hi` con ambos extremos cerrados. */
export interface IntervalPiece {
  lo: number;
  hi: number;
  loClosed: boolean;
  hiClosed: boolean;
  /** LaTeX del extremo tal como se escribió (p. ej. `\frac{\pi}{2}`); opcional. */
  loTex?: string;
  hiTex?: string;
}

/** Unión normalizada (ordenada, sin solapes ni trozos adyacentes) de intervalos. Vacío = sin trozos. */
export interface IntervalSet {
  pieces: IntervalPiece[];
}

const eps = (a: number, b: number): number => 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
const same = (a: number, b: number): boolean =>
  a === b || (Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= eps(a, b));

function fail(msg: string): never {
  throw new MathSyntaxError(msg, 0);
}

function splitTop(s: string, sepTest: (c: string) => boolean): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (const c of s) {
    if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') depth--;
    if (depth === 0 && sepTest(c)) {
      out.push(cur);
      cur = '';
    } else cur += c;
  }
  out.push(cur);
  return out;
}

function endpoint(text: string): { v: number; tex: string } {
  const t = text.trim();
  if (!t) fail('Falta un extremo del intervalo');
  const r = tryParse(t);
  if (!r.ok) fail(`En el intervalo: ${r.error.message}`);
  if (variables(r.node).length > 0) fail('Los extremos del intervalo deben ser números, sin letras');
  const v = evalReal(r.node, {});
  if (Number.isNaN(v)) fail('Uno de los extremos no está definido');
  let tex: string;
  if (v === Infinity) tex = '\\infty';
  else if (v === -Infinity) tex = '-\\infty';
  else tex = toLatex(r.node);
  return { v, tex };
}

const EMPTY_RE = /^(vac[ií]o|∅|ø|\{\s*\}|conjunto\s+vac[ií]o)$/i;
const REALS_RE = /^(r|ℝ|reales|todos\s+los\s+reales)$/i;

function parsePiece(raw: string): IntervalPiece[] {
  const s = raw.trim();
  if (!s) fail('Falta un intervalo junto a la unión');
  if (EMPTY_RE.test(s)) return [];
  if (REALS_RE.test(s)) return [{ lo: -Infinity, hi: Infinity, loClosed: false, hiClosed: false, loTex: '-\\infty', hiTex: '\\infty' }];
  const first = s[0]!;
  const last = s[s.length - 1]!;
  if (first === '{' && last === '}') {
    const inner = s.slice(1, -1).trim();
    if (!inner) return [];
    return splitTop(inner, (c) => c === ',' || c === ';').map((p) => {
      const e = endpoint(p);
      if (!Number.isFinite(e.v)) fail('Un punto suelto debe ser un número');
      return { lo: e.v, hi: e.v, loClosed: true, hiClosed: true, loTex: e.tex, hiTex: e.tex };
    });
  }
  if ((first === '(' || first === '[') && (last === ')' || last === ']')) {
    const inner = s.slice(1, -1);
    const parts = splitTop(inner, (c) => c === ',');
    if (parts.length !== 2) fail('Un intervalo lleva dos extremos separados por coma, por ejemplo (1, 5]');
    const a = endpoint(parts[0]!);
    const b = endpoint(parts[1]!);
    const loClosed = first === '[';
    const hiClosed = last === ']';
    if ((loClosed && !Number.isFinite(a.v)) || (hiClosed && !Number.isFinite(b.v))) {
      fail('El infinito no es un número: ábrelo con paréntesis, por ejemplo (-∞, 2]');
    }
    if (a.v === Infinity || b.v === -Infinity) fail('El primer extremo debe ser menor que el segundo');
    if (a.v > b.v && !same(a.v, b.v)) fail('El primer extremo debe ser menor que el segundo');
    if (same(a.v, b.v)) {
      if (loClosed && hiClosed) return [{ lo: a.v, hi: a.v, loClosed: true, hiClosed: true, loTex: a.tex, hiTex: a.tex }];
      return [];
    }
    return [{ lo: a.v, hi: b.v, loClosed, hiClosed, loTex: a.tex, hiTex: b.tex }];
  }
  fail('No entiendo este intervalo. Usa, por ejemplo, (-inf, 2] U (3, 5)');
}

/** Normaliza: ordena y fusiona trozos solapados o adyacentes que comparten un extremo incluido. */
export function normalizeIntervals(pieces: IntervalPiece[]): IntervalSet {
  const sorted = pieces
    .map((p) => ({ ...p }))
    .sort((a, b) => (same(a.lo, b.lo) ? (a.loClosed === b.loClosed ? 0 : a.loClosed ? -1 : 1) : a.lo - b.lo));
  const out: IntervalPiece[] = [];
  for (const p of sorted) {
    const cur = out[out.length - 1];
    if (!cur) { out.push(p); continue; }
    const touching = same(p.lo, cur.hi);
    const overlap = p.lo < cur.hi && !touching;
    if (overlap || (touching && (cur.hiClosed || p.loClosed))) {
      if (same(p.hi, cur.hi)) cur.hiClosed = cur.hiClosed || p.hiClosed;
      else if (p.hi > cur.hi) { cur.hi = p.hi; cur.hiClosed = p.hiClosed; cur.hiTex = p.hiTex; }
    } else out.push(p);
  }
  return { pieces: out };
}

/** Analiza `(-inf, 2] U (3, inf)`, `{1, 2}`, `R`, `vacio`… Lanza `MathSyntaxError` con un mensaje claro. */
export function parseIntervals(input: string): IntervalSet {
  const s = normalizeInput(String(input)).trim();
  if (!s) fail('Escribe un intervalo');
  if (EMPTY_RE.test(s)) return { pieces: [] };
  if (REALS_RE.test(s)) return normalizeIntervals(parsePiece(s));
  const parts = splitTop(s, (c) => c === 'U' || c === 'u' || c === '∪');
  const pieces: IntervalPiece[] = [];
  for (const p of parts) pieces.push(...parsePiece(p));
  return normalizeIntervals(pieces);
}

export function intervalsEqual(a: IntervalSet, b: IntervalSet): boolean {
  if (a.pieces.length !== b.pieces.length) return false;
  return a.pieces.every((p, i) => {
    const q = b.pieces[i]!;
    return same(p.lo, q.lo) && same(p.hi, q.hi) && p.loClosed === q.loClosed && p.hiClosed === q.hiClosed;
  });
}

/** ¿Tienen los mismos extremos (sin importar si son abiertos o cerrados)? */
export function intervalsSameEndpoints(a: IntervalSet, b: IntervalSet): boolean {
  if (a.pieces.length !== b.pieces.length) return false;
  return a.pieces.every((p, i) => same(p.lo, b.pieces[i]!.lo) && same(p.hi, b.pieces[i]!.hi));
}

function endTex(v: number, tex: string | undefined): string {
  if (v === Infinity) return '\\infty';
  if (v === -Infinity) return '-\\infty';
  return tex ?? formatNumber(v, 6);
}

/** LaTeX de la unión, p. ej. `(-\infty, 2] \cup (3, \infty)`. */
export function intervalsToLatex(set: IntervalSet): string {
  if (set.pieces.length === 0) return '\\varnothing';
  return set.pieces
    .map((p) => {
      if (p.lo === p.hi) return `\\{${endTex(p.lo, p.loTex)}\\}`;
      return `${p.loClosed ? '[' : '('}${endTex(p.lo, p.loTex)}, ${endTex(p.hi, p.hiTex)}${p.hiClosed ? ']' : ')'}`;
    })
    .join(' \\cup ');
}
