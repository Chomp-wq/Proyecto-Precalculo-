/**
 * Utilidades compartidas por los temas del paquete `tecnicas-integracion-a`
 * (partes, trigonométricas, sustitución trigonométrica y fracciones parciales lineales).
 */
import { r, ex, fmt, Frac, Poly, equivalent } from '@/content/kit';

export const F = (n: number, d = 1): Frac => Frac.of(n, d);

/** Un sumando de una antiderivada: coeficiente, LaTeX del cuerpo y sintaxis del motor del cuerpo. */
export interface Term {
  c: Frac | number;
  tex: string;
  ex: string;
}

export const sumTex = (ts: Term[]): string => fmt.terms(ts.map((t) => [t.c, t.tex] as const));
export const sumEx = (ts: Term[]): string => ex.terms(ts.map((t) => [t.c, t.ex] as const));

/** Argumento k·x en LaTeX y en el motor. */
export const argTex = (k: number | Frac): string => fmt.coef(k, 'x');
export const argEx = (k: number | Frac): string => ex.coef(k, 'x');

export type Fn = 'sen' | 'cos' | 'tan' | 'sec';
const ENGINE_FN: Record<Fn, string> = { sen: 'sin', cos: 'cos', tan: 'tan', sec: 'sec' };

/** `\sen x`, `\cos(2x)`, `\tan^{3}(2x)`. */
export function fnTex(fn: Fn, k: number = 1, pow = 1): string {
  const arg = k === 1 ? r` x` : `(${argTex(k)})`;
  return pow === 1 ? `\\${fn}${arg}` : `\\${fn}^{${pow}}${arg}`;
}

/** `sin(x)`, `cos(2x)^3`. */
export function fnEx(fn: Fn, k: number = 1, pow = 1): string {
  const base = `${ENGINE_FN[fn]}(${k === 1 ? 'x' : argEx(k)})`;
  return pow === 1 ? base : `${base}^${pow}`;
}

/** `e^{x}`, `e^{-2x}`. */
export const expTex = (k: number): string => `e^{${argTex(k)}}`;
/** `e^x`, `e^(-2x)`. */
export const expEx = (k: number): string => (k === 1 ? 'e^x' : `e^(${argEx(k)})`);

/** Potencia de x con exponente racional en LaTeX (x, x^{2}, \sqrt{x}, x^{\frac{3}{2}}). */
export function powTex(e: Frac): string {
  if (e.isZero()) return '1';
  if (e.n === 1 && e.d === 1) return 'x';
  if (e.d === 1) return `x^{${e.n}}`;
  if (e.n === 1 && e.d === 2) return r`\sqrt{x}`;
  if (e.n === 3 && e.d === 2) return r`x\sqrt{x}`;
  return r`x^{${e.toLatex()}}`;
}

/** Potencia de x con exponente racional en el motor. */
export function powEx(e: Frac): string {
  if (e.isZero()) return '1';
  if (e.n === 1 && e.d === 1) return 'x';
  if (e.d === 1) return `x^${e.n < 0 ? `(${e.n})` : e.n}`;
  if (e.n === 1 && e.d === 2) return 'sqrt(x)';
  return `x^(${e.toExpr()})`;
}

/** c·x^e en LaTeX, con exponentes negativos como fracción. */
export function monoTex(c: Frac | number, e: Frac): string {
  const cf = Frac.from(c);
  if (e.isZero()) return fmt.num(cf);
  if (e.sign() < 0) {
    const den = powTex(e.neg());
    return cf.n === 1 && cf.d === 1 ? r`\frac{1}{${den}}` : cf.n === -1 && cf.d === 1 ? r`-\frac{1}{${den}}` : r`\frac{${fmt.num(cf)}}{${den}}`;
  }
  return fmt.coef(cf, powTex(e));
}

/**
 * Términos de un polinomio p(u) evaluado en una función de x: `mk(j)` da la j-ésima potencia (j ≥ 1);
 * la potencia 0 es la constante. `scale` multiplica todos los coeficientes.
 */
export function powTerms(p: Poly, scale: Frac | number, mk: (j: number) => { tex: string; ex: string }, order: 'asc' | 'desc' = 'asc'): Term[] {
  const out: Term[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= p.degree; j++) idx.push(j);
  if (order === 'desc') idx.reverse();
  for (const j of idx) {
    const c = p.coef(j).mul(scale);
    if (c.isZero()) continue;
    out.push({ c, ...(j === 0 ? { tex: '', ex: '' } : mk(j)) });
  }
  return out;
}

/** Trampas de antiderivadas: añade «+ C», descarta las equivalentes a la correcta y las repetidas. */
export function antiTraps(correct: string, list: { expr: string; message: string }[], domain?: Record<string, [number, number]>): { answer: string; message: string }[] {
  const seen: string[] = [];
  const out: { answer: string; message: string }[] = [];
  for (const t of list) {
    if (equivalent(t.expr, correct, domain ? { domain } : {})) continue;
    if (seen.some((s) => equivalent(s, t.expr, domain ? { domain } : {}))) continue;
    seen.push(t.expr);
    out.push({ answer: `${t.expr} + C`, message: t.message });
  }
  return out.slice(0, 6);
}

/** Trampas numéricas: descarta las que valen lo mismo que la respuesta o que otra ya incluida. */
export function numTraps(correct: number, list: { value: number | string; message: string }[]): { answer: string; message: string }[] {
  const seen = new Set<string>([String(correct)]);
  const out: { answer: string; message: string }[] = [];
  for (const t of list) {
    const key = String(t.value);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ answer: key, message: t.message });
  }
  return out.slice(0, 6);
}

export const LEAD_INT = [
  (f: string) => r`Calcula $\displaystyle\int ${f}\,\dd x$.`,
  (f: string) => r`Halla $\displaystyle\int ${f}\,\dd x$.`,
  (f: string) => r`Resuelve la integral $\displaystyle\int ${f}\,\dd x$.`,
];
