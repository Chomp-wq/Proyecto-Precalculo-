/**
 * Utilidades compartidas por los temas de superficies y teoremas integrales:
 * valores exactos de la forma q·sqrt(k)·π y vectores escritos en LaTeX.
 */
import { ans, fmt, ex, simplifySqrt, Frac } from '@/content/kit';
import type { NumberAnswer } from '@/core/types';

export interface Exact {
  tex: string;
  expr: string;
  value: number;
  answer: NumberAnswer;
  /** Frase que indica cómo escribir la respuesta. */
  format: string;
}

/** Valor exacto coef · sqrt(root) · (π si `pi`). */
export function exact(coef: Frac | number, opts: { pi?: boolean; root?: number } = {}): Exact {
  const base = typeof coef === 'number' ? Frac.of(coef) : coef;
  const root = simplifySqrt(opts.root ?? 1);
  const q = base.mul(root.coef);
  const rad = root.radicand;
  const pi = opts.pi === true && !q.isZero();
  if (q.isZero() || (!pi && rad === 1)) {
    return {
      tex: q.toLatex(),
      expr: q.toExpr(),
      value: q.toNumber(),
      answer: ans.frac(q),
      format: 'Escribe tu respuesta como entero o fracción simplificada.',
    };
  }
  const n = Math.abs(q.n);
  const sign = q.n < 0 ? '-' : '';
  const lead = n === 1 ? '' : String(n);
  const texTop = `${lead}${rad > 1 ? `\\sqrt{${rad}}` : ''}${pi ? `${rad > 1 ? '\\,' : ''}\\pi` : ''}`;
  const exTop = `${lead}${rad > 1 ? `sqrt(${rad})` : ''}${pi ? `${rad > 1 ? '*' : ''}pi` : ''}`;
  const tex = q.d === 1 ? `${sign}${texTop}` : `${sign}\\frac{${texTop}}{${q.d}}`;
  const expr = q.d === 1 ? `${sign}${exTop}` : `${sign}${exTop}/${q.d}`;
  const answer = ans.exact(expr);
  const what = pi && rad > 1 ? 'con π y la raíz' : pi ? 'con π' : 'con la raíz';
  return { tex, expr, value: answer.value, answer, format: `Da el valor exacto, ${what} (sin decimales).` };
}

/** ⟨a, b, c⟩ con componentes ya escritas en LaTeX. */
export const vtex = (...c: string[]): string => `\\left\\langle ${c.join(',\\; ')} \\right\\rangle`;

/** Suma de monomios en LaTeX. */
export const sumT = (terms: [number | Frac, string][]): string => fmt.terms(terms);
/** Suma de monomios en sintaxis del motor. */
export const sumE = (terms: [number | Frac, string][]): string => ex.terms(terms);

export const num = (n: number): string => fmt.paren(n);

/** «de» + grupo nominal, con la contracción «del». */
export const article = (noun: string): string => (noun.startsWith('el ') ? `del ${noun.slice(3)}` : `de ${noun}`);
