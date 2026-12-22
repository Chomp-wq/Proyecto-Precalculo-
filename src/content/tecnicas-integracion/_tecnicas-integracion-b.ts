/**
 * Ayudas compartidas por los temas del paquete `tecnicas-integracion-b`.
 * Términos de antiderivadas con coeficiente racional, en LaTeX y en sintaxis del motor.
 */
import { r, fmt, ex, Frac } from '@/content/kit';

export type Num = number | Frac;

/** Un sumando `c · cuerpo` de una antiderivada: el cuerpo se da en LaTeX y en sintaxis del motor. */
export interface Term {
  c: Num;
  tex: string;
  ex: string;
}

export const termsTex = (ts: Term[]): string => fmt.terms(ts.map((t) => [t.c, t.tex] as [Num, string]));
export const termsEx = (ts: Term[]): string => ex.terms(ts.map((t) => [t.c, t.ex] as [Num, string]));

/** `c·ln|x − a|`. */
export const lnAbs = (c: Num, a: Num): Term => ({
  c,
  tex: r`\ln\left|${fmt.linear(1, typeof a === 'number' ? -a : Frac.from(a).neg())}\right|`,
  ex: `ln(abs(${ex.linear(1, typeof a === 'number' ? -a : Frac.from(a).neg())}))`,
});

/** `c·ln(cuadrático)`: el argumento es siempre positivo. */
export const lnPos = (c: Num, argTex: string, argEx: string): Term => ({
  c,
  tex: r`\ln\left(${argTex}\right)`,
  ex: `ln(${argEx})`,
});

/** `c·arctan(arg)`. */
export const arctan = (c: Num, argTex: string, argEx: string): Term => ({
  c,
  tex: /^[a-z]$/.test(argTex) ? r`\arctan ${argTex}` : r`\arctan\left(${argTex}\right)`,
  ex: `atan(${argEx})`,
});

/** `x ↦ x / c` en LaTeX y en el motor. */
export const overC = (c: number): { tex: string; ex: string } =>
  c === 1 ? { tex: 'x', ex: 'x' } : { tex: r`\frac{x}{${c}}`, ex: `x/${c}` };

/** Coeficiente que acompaña a una integral: omite el 1 y escribe `-` para −1. */
export const lead = (c: Num): string => {
  const f = Frac.from(c);
  if (f.equals(1)) return '';
  if (f.equals(-1)) return '-';
  return fmt.num(f);
};

/** Factor lineal `(x - a)` en LaTeX. */
export const linFactor = (a: Num): string => `(${fmt.linear(1, typeof a === 'number' ? -a : Frac.from(a).neg())})`;
