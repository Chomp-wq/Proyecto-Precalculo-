/**
 * Construcción de expresiones (sintaxis del motor) con términos c·x^p; compartido por antiderivadas y valor inicial.
 * Empieza con «_»: no es un tema.
 */
import { Frac, Poly } from '@/content/kit';

/** Un término c·x^p (p puede ser fraccionario o negativo) o c·ln|x|. */
export interface Term {
  c: Frac;
  p: Frac;
  ln?: boolean;
}

export const fr = (n: number, d = 1): Frac => Frac.of(n, d);

/** Coeficiente (en valor absoluto) pegado a un cuerpo: 1 se omite, las fracciones van entre paréntesis. */
export function coefStr(c: Frac, body: string): string {
  const a = c.abs();
  if (body === '') return a.d === 1 ? `${a.n}` : `(${a.n}/${a.d})`;
  if (a.n === 1 && a.d === 1) return body;
  if (a.d === 1) return `${a.n}${body}`;
  return `(${a.n}/${a.d})${body}`;
}

/** Magnitud (sin signo) de un término. */
export function mag(t: Term): string {
  const a = t.c.abs();
  if (t.ln) return coefStr(a, 'ln(abs(x))');
  const { p } = t;
  if (p.d === 1) {
    if (p.n >= 0) return coefStr(a, p.n === 0 ? '' : p.n === 1 ? 'x' : `x^${p.n}`);
    const k = -p.n;
    const pw = k === 1 ? 'x' : `x^${k}`;
    return a.d === 1 ? `${a.n}/${pw}` : `${a.n}/(${a.d}${pw})`;
  }
  if (p.equals(fr(1, 2))) return coefStr(a, 'sqrt(x)');
  if (p.equals(fr(-1, 2))) return a.d === 1 ? `${a.n}/sqrt(x)` : `${a.n}/(${a.d}sqrt(x))`;
  return coefStr(a, `x^(${p.n}/${p.d})`);
}

export interface Piece {
  neg: boolean;
  mag: string;
}

export const pieceOf = (t: Term): Piece => ({ neg: t.c.sign() < 0, mag: mag(t) });

export function sumStr(ps: Piece[]): string {
  return ps.map((q, i) => (i === 0 ? `${q.neg ? '-' : ''}${q.mag}` : ` ${q.neg ? '-' : '+'} ${q.mag}`)).join('');
}

export const termsStr = (ts: Term[]): string => sumStr(ts.map(pieceOf));

/** Antiderivada término a término (sin la constante). */
export function integrate(ts: Term[]): Term[] {
  return ts.map((t) => {
    if (t.ln) throw new Error('integrate: término logarítmico');
    const q = t.p.add(1);
    if (q.isZero()) return { c: t.c, p: fr(0), ln: true };
    return { c: t.c.div(q), p: q };
  });
}

export const polyTerms = (P: Poly): Term[] => {
  const out: Term[] = [];
  for (let k = P.degree; k >= 0; k--) if (!P.coef(k).isZero()) out.push({ c: P.coef(k), p: fr(k) });
  return out;
};

