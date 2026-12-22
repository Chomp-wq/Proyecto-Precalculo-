/**
 * Utilidades compartidas por los temas del paquete `integral-definida-a`
 * (sumatorias, áreas aproximadas, sumas de Riemann, áreas con signo, propiedades y TFC 1).
 */
import { ans, r, fmt, Frac, Poly } from '@/content/kit';
import type { NumberAnswer, Rng } from '@/core/types';

export const F = (n: number, d = 1): Frac => Frac.of(n, d);

/** ¿La fracción tiene expansión decimal finita? */
export function isTerminating(f: Frac): boolean {
  let d = f.d;
  while (d % 2 === 0) d /= 2;
  while (d % 5 === 0) d /= 5;
  return d === 1;
}

/** Respuesta numérica exacta: decimal exacto si es finito (acepta también la fracción); fracción irreducible si no. */
export function exactAns(v: Frac, unit?: string): NumberAnswer {
  const opts = unit ? { unit } : {};
  return isTerminating(v) ? ans.num(v.toNumber(), opts) : ans.frac(v, 1, opts);
}

/** Frase estándar sobre el formato de la respuesta. */
export const EXACT_NOTE = 'Escribe la respuesta como entero, decimal exacto o fracción simplificada.';

/** Quita las trampas cuyo valor coincide con la respuesta correcta o que se repiten. */
export function cleanTraps(correct: number, traps: { value: number; message: string }[]): { answer: string; message: string }[] {
  const seen = new Set<number>([correct]);
  const out: { answer: string; message: string }[] = [];
  for (const t of traps) {
    if (!Number.isFinite(t.value) || seen.has(t.value)) continue;
    seen.add(t.value);
    out.push({ answer: String(t.value), message: t.message });
  }
  return out.slice(0, 6);
}

/* -------------------------------------------------------------------------- */
/*  Sumas de potencias                                                         */
/* -------------------------------------------------------------------------- */

/** S_q(n) = suma de i^q para i = 1…n, como polinomio en n (q = 0…3). */
export const POWER_SUM: Poly[] = [
  Poly.of(1, 0),
  Poly.of(F(1, 2), F(1, 2), 0),
  Poly.of(F(1, 3), F(1, 2), F(1, 6), 0),
  Poly.of(F(1, 4), F(1, 2), F(1, 4), 0, 0),
];

/** Valor exacto de la suma de i^q para i = 1…n. */
export const powerSum = (q: number, n: number): Frac => POWER_SUM[q]!.eval(n);

/** Fórmula de la suma de i^q (LaTeX, con n simbólica). */
export const POWER_SUM_TEX: string[] = [
  r`n`,
  r`\frac{n(n+1)}{2}`,
  r`\frac{n(n+1)(2n+1)}{6}`,
  r`\left[\frac{n(n+1)}{2}\right]^{2}`,
];

/** i^q en LaTeX (q = 0 da «1»). */
export const powTex = (q: number, v = 'i'): string => (q === 0 ? '1' : q === 1 ? v : `${v}^{${q}}`);

/** i^q en sintaxis del motor (q = 0 da «1»). */
export const powEx = (q: number, v = 'k'): string => (q === 0 ? '1' : q === 1 ? v : `${v}^${q}`);

/** Cadena «fórmula con n sustituida = valor» para la suma de i^q hasta n. */
export function powerSumChain(q: number, n: number): string {
  const val = powerSum(q, n).toNumber();
  if (q === 0) return `${n}`;
  if (q === 1) return String.raw`\frac{${n} \cdot ${n + 1}}{2} = ${val}`;
  if (q === 2) return String.raw`\frac{${n} \cdot ${n + 1} \cdot ${2 * n + 1}}{6} = ${val}`;
  const half = (n * (n + 1)) / 2;
  return String.raw`\left[\frac{${n} \cdot ${n + 1}}{2}\right]^{2} = ${half}^{2} = ${val}`;
}

/** Un término c·i^p de una suma. */
export interface SumTerm {
  c: number;
  p: number;
}

/** Valor de la suma de (Σ c·i^p) para i = 1…n. */
export function sumTo(list: SumTerm[], n: number): Frac {
  let s = F(0);
  for (const t of list) s = s.add(powerSum(t.p, n).mul(t.c));
  return s;
}

/** Valor de la suma de i = m…n (m ≥ 1). */
export const sumFromTo = (list: SumTerm[], m: number, n: number): Frac => sumTo(list, n).sub(sumTo(list, m - 1));

/** Término general en LaTeX, p. ej. `3i^{2} - 5i + 2`. */
export const termsTex = (list: SumTerm[], v = 'i'): string => fmt.terms(list.map((t) => [t.c, t.p === 0 ? '' : powTex(t.p, v)] as [number, string]));

/** Término general en sintaxis del motor. */
export const termsEx = (list: SumTerm[], v = 'k'): string => {
  const parts = list.map((t) => [t.c, t.p === 0 ? '' : powEx(t.p, v)] as [number, string]);
  return parts.map(([c, b], i) => `${i === 0 ? '' : ' + '}(${c})${b === '' ? '' : `*${b}`}`).join('');
};

/** Une productos «coef · valor» con sus signos: `3 \cdot 55 - 2 \cdot 10 + 4`. */
export function joinProducts(items: [number, string][]): string {
  return items
    .map(([c, v], i) => {
      const a = Math.abs(c);
      const body = a === 1 ? v : `${a} \\cdot ${v}`;
      if (i === 0) return c < 0 ? `-${body}` : body;
      return `${c < 0 ? '-' : '+'} ${body}`;
    })
    .join(' ');
}

/** Término simple (un solo sumando) para escribir `\sum` con o sin paréntesis. */
export function sigma(lower: string | number, upper: string | number, list: SumTerm[], v = 'i'): string {
  const body = termsTex(list, v);
  const inner = list.length === 1 && list[0]!.c > 0 ? body : String.raw`\left(${body}\right)`;
  return String.raw`\sum_{${v}=${lower}}^{${upper}} ${inner}`;
}

/* -------------------------------------------------------------------------- */
/*  Sumas de Riemann con extremos derechos                                     */
/* -------------------------------------------------------------------------- */

/**
 * Coeficientes c₀…c_p de la suma de Riemann con extremos derechos de un polinomio `f` en [a, b]
 * como polinomio en u = 1/n:  R_n = c₀ + c₁u + … + c_p u^p.  c₀ es la integral.
 */
export function rightRiemannCoefs(f: Poly, a: Frac, b: Frac): Frac[] {
  const L = b.sub(a);
  const shifted = f.compose(Poly.of(1, a)); // f(a + t)
  const p = f.degree;
  const out: Frac[] = Array.from({ length: p + 1 }, () => F(0));
  for (let q = 0; q <= p; q++) {
    const Fq = shifted.coef(q);
    if (Fq.isZero()) continue;
    const scale = Fq.mul(L.pow(q + 1));
    for (let m = 0; m <= q; m++) {
      const s = POWER_SUM[q]!.coef(q + 1 - m);
      out[m] = out[m]!.add(scale.mul(s));
    }
  }
  return out;
}

/** Suma de Riemann con extremos derechos calculada término a término (para comprobar). */
export function rightRiemann(f: Poly, a: Frac, b: Frac, n: number): Frac {
  const dx = b.sub(a).div(n);
  let s = F(0);
  for (let i = 1; i <= n; i++) s = s.add(f.eval(a.add(dx.mul(i))));
  return s.mul(dx);
}

/** Evalúa c₀ + c₁/n + … en un n concreto. */
export function evalInverse(coefs: Frac[], n: number): Frac {
  let s = F(0);
  coefs.forEach((c, m) => {
    s = s.add(c.div(F(n).pow(m)));
  });
  return s;
}

/** Elige un elemento distinto del anterior (útil para variar sin repetir). */
export function pickOther<T>(rng: Rng, items: readonly T[], not: T): T {
  const rest = items.filter((x) => x !== not);
  return rng.pick(rest);
}
