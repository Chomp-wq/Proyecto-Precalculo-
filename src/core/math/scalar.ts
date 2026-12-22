/* Calificación de un número escrito por el estudiante: valor + forma cerrada (anti-eco). */
import type { Verdict } from '../types';
import { type Node, walk } from './ast';
import { evalReal, variables } from './evaluate';
import { type ParseOpts, tryParse, toNode } from './parser';
import { closedFormViolation, ctxFromExact, fractionParts, isSignedInt, sameUpToOrder } from './form';

export interface ScalarTarget {
  value: number;
  /** Tolerancia absoluta; sin ella el valor debe ser exacto (1e-9 relativo). */
  tol?: number;
  /** Forma exacta (sintaxis del motor): fija qué funciones/constantes se admiten. */
  exact?: string;
  /** Entero o fracción irreducible. */
  fraction?: boolean;
}

export interface Graded {
  verdict: Verdict;
  message?: string;
}

const gcd = (a: number, b: number): number => {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
};

export const MSG_WRONG = 'Esa no es la respuesta correcta. Revisa tu procedimiento e inténtalo de nuevo.';

/** Palabras especiales: 'inf', '-inf', 'dne' (sin distinguir mayúsculas ni espacios). */
export function specialWord(text: string): 'inf' | '-inf' | 'dne' | null {
  const w = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[−–—]/g, '-')
    .replace(/\s+/g, '');
  if (/^\+?(inf|∞|infinito|infinity)$/.test(w)) return 'inf';
  if (/^-(inf|∞|infinito|infinity)$/.test(w)) return '-inf';
  if (/^(dne|noexiste|ne|noexisteellimite|ellimitenoexiste)$/.test(w)) return 'dne';
  return null;
}

/** Objetivo escalar a partir del texto de la respuesta esperada (sintaxis del motor). */
export function targetFromString(str: string, tol?: number): ScalarTarget {
  const node = toNode(str);
  let special = false;
  walk(node, (n) => { if (n.k === 'call' || n.k === 'const') special = true; });
  return { value: evalReal(node, {}), tol, exact: special ? str : undefined };
}

const isDecimalLit = (n: Node): boolean => n.k === 'num' || (n.k === 'neg' && n.a.k === 'num');

/**
 * Califica el texto `raw` contra el objetivo. Resultados: correct, almost (forma), incorrect, invalid.
 * Admite analizar en modo complejo mediante `opts` (no se usa con escalares reales).
 */
export function gradeScalar(raw: string, t: ScalarTarget, opts: ParseOpts = {}): Graded {
  const text = raw.trim();
  if (!text) return { verdict: 'invalid', message: 'Escribe tu respuesta' };
  const r = tryParse(text, opts);
  if (!r.ok) return { verdict: 'invalid', message: r.error.message };
  const node = r.node;
  if (variables(node).length > 0) return { verdict: 'invalid', message: 'Aquí solo van números, sin letras' };
  const v = evalReal(node, {});
  if (Number.isNaN(v)) return { verdict: 'invalid', message: 'Esa expresión no tiene un valor real definido' };

  let near: boolean;
  if (!Number.isFinite(v) || !Number.isFinite(t.value)) near = v === t.value;
  else if (t.tol !== undefined) near = Math.abs(v - t.value) <= t.tol + 1e-12;
  // Una fracción diminuta (1/2949120) se compara en relativo: 1e-9 absoluto dejaría pasar otra parecida.
  else near = Math.abs(v - t.value) <= 1e-9 * (t.fraction && t.value !== 0 ? Math.abs(t.value) : Math.max(1, Math.abs(t.value)));

  if (!near) {
    if (t.tol === undefined && Number.isFinite(v) && Number.isFinite(t.value)) {
      const m = /^[+-]?(\d*)\.(\d{2,})$/.exec(text.replace(/\s+/g, ''));
      if (m) {
        const d = m[2]!.length;
        if (Math.abs(v - t.value) <= 0.5 * Math.pow(10, -d) * (1 + 1e-9)) {
          return { verdict: 'almost', message: 'Tu respuesta es una aproximación; escribe el valor exacto' };
        }
      }
      if (Math.abs(v + t.value) <= 1e-9 * Math.max(1, Math.abs(t.value)) && t.value !== 0) {
        return { verdict: 'incorrect', message: 'El valor es casi ese, pero revisa el signo.' };
      }
    }
    return { verdict: 'incorrect', message: MSG_WRONG };
  }

  // Valor correcto: ahora la forma.
  let exactNode: Node | null = null;
  if (t.exact) {
    try { exactNode = toNode(t.exact); } catch { exactNode = null; }
  }
  if (exactNode) {
    if (sameUpToOrder(node, exactNode)) return { verdict: 'correct' };
    let irrational = false;
    walk(exactNode, (n) => { if (n.k === 'call' || n.k === 'const') irrational = true; });
    if (irrational && isDecimalLit(node) && !Number.isInteger(v)) {
      return { verdict: 'almost', message: 'Tu respuesta es una aproximación; escribe el valor exacto' };
    }
    const m = closedFormViolation(node, ctxFromExact(exactNode));
    if (m) return { verdict: 'almost', message: m };
    return { verdict: 'correct' };
  }
  if (t.fraction) {
    if (isSignedInt(node)) return { verdict: 'correct' };
    const f = fractionParts(node);
    if (f) {
      if (f.q === 0 || gcd(f.p, f.q) !== 1 || Math.abs(f.q) === 1) return { verdict: 'almost', message: 'Simplifica la fracción' };
      return { verdict: 'correct' };
    }
    if (isDecimalLit(node)) return { verdict: 'almost', message: 'Escribe la respuesta como fracción' };
    return { verdict: 'almost', message: 'Escribe la respuesta como una sola fracción irreducible' };
  }
  if (isDecimalLit(node)) return { verdict: 'correct' };
  const f = fractionParts(node);
  if (f) {
    if (f.q === 0 || gcd(f.p, f.q) !== 1 || Math.abs(f.q) === 1) return { verdict: 'almost', message: 'Simplifica la fracción' };
    return { verdict: 'correct' };
  }
  return { verdict: 'almost', message: 'Simplifica tu respuesta a un solo número' };
}
