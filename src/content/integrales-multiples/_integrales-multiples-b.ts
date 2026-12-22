/**
 * Ayudas compartidas por área de superficie, integrales triples y cambio de variables:
 * valores exactos con π y radicales, y polinomios en x, y, z para integrar de forma exacta.
 */
import { r, ans, ex, fmt, Frac, gcd, lcm, simplifySqrt } from '@/content/kit';
import type { NumberAnswer } from '@/core/types';

export const F = (n: number, d = 1): Frac => Frac.of(n, d);

export interface Val {
  tex: string;
  expr: string;
}

/** Ángulo f·π con f racional. */
export const angTex = (f: Frac): string => (f.isZero() ? '0' : fmt.pi(f.n, f.d));
export const angEx = (f: Frac): string => (f.isZero() ? '0' : ex.pi(f.n, f.d));

/** Sumando c·√n. */
export type Surd = [c: Frac, n: number];

interface Norm {
  list: Surd[];
}

function normalize(terms: Surd[]): Norm {
  const acc = new Map<number, Frac>();
  for (const [c, n] of terms) {
    const s = simplifySqrt(n);
    const coef = c.mul(s.coef);
    acc.set(s.radicand, (acc.get(s.radicand) ?? F(0)).add(coef));
  }
  // Primero los radicales (de mayor a menor) y al final el entero.
  const list = [...acc.entries()]
    .filter(([, c]) => !c.isZero())
    .sort((a, b) => b[0] - a[0])
    .map(([n, c]) => [c, n] as Surd);
  // Se prefiere empezar con un término positivo: «2 - √2» y no «-√2 + 2».
  if (list.length > 1 && list[0]![0].sign() < 0) {
    const k = list.findIndex(([c]) => c.sign() > 0);
    if (k > 0) list.unshift(...list.splice(k, 1));
  }
  return { list };
}

/** Valor exacto (Σ cᵢ√nᵢ)·π^k, con k = 0 o 1, en LaTeX y en sintaxis del motor. */
export function val(terms: Surd[], withPi = false): Val {
  const { list } = normalize(terms);
  if (list.length === 0) return { tex: '0', expr: '0' };
  let den = 1;
  for (const [c] of list) den = lcm(den, c.d);
  let g = 0;
  const nums = list.map(([c]) => (c.n * den) / c.d);
  for (const k of nums) g = gcd(g, Math.abs(k));
  const inner = list.map(([, n], i) => [nums[i]! / g, n] as const);
  const piT = withPi ? r`\pi` : '';
  const piE = withPi ? 'pi' : '';

  if (inner.length === 1) {
    const [k, n] = inner[0]!;
    const top = k * g;
    const a = Math.abs(top);
    const rootT = n === 1 ? '' : r`\sqrt{${n}}`;
    const rootE = n === 1 ? '' : `sqrt(${n})`;
    const bodyT = `${piT}${piT && rootT ? r`\,` : ''}${rootT}`;
    const bodyE = [piE, rootE].filter(Boolean).join('*');
    const numT = bodyT ? `${a === 1 ? '' : a}${bodyT}` : `${a}`;
    const numE = bodyE ? (a === 1 ? bodyE : `${a}*${bodyE}`) : `${a}`;
    const sg = top < 0 ? '-' : '';
    return {
      tex: den === 1 ? `${sg}${numT}` : r`${sg}\frac{${numT}}{${den}}`,
      expr: den === 1 ? `${sg}${numE}` : `${sg}${numE.includes('*') ? `(${numE})` : numE}/${den}`,
    };
  }

  const sumT = fmt.terms(inner.map(([k, n]) => [k, n === 1 ? '' : r`\sqrt{${n}}`]));
  const sumE = ex.terms(inner.map(([k, n]) => [k, n === 1 ? '' : `sqrt(${n})`]));
  if (g === 1 && !withPi && den === 1) return { tex: sumT, expr: sumE };
  const lead = `${g === 1 ? '' : g}${piT}`;
  const topT = lead ? r`${lead}\left(${sumT}\right)` : sumT;
  const leadE = [g === 1 ? '' : `${g}`, piE].filter(Boolean).join('*');
  const topE = leadE ? `${leadE}*(${sumE})` : `(${sumE})`;
  return {
    tex: den === 1 ? topT : r`\frac{${topT}}{${den}}`,
    expr: den === 1 ? topE : `${topE}/${den}`,
  };
}

/** c (racional), opcionalmente por π. */
export const rat = (c: Frac, withPi = false): Val => val([[c, 1]], withPi);

/** Respuesta: fracción si es racional; valor exacto si lleva π o radicales. */
export function valAns(terms: Surd[], withPi = false): NumberAnswer {
  const { list } = normalize(terms);
  if (!withPi && list.every(([, n]) => n === 1)) {
    const c = list.length ? list[0]![0] : F(0);
    return ans.frac(c.n, c.d);
  }
  return ans.exact(val(terms, withPi).expr);
}

/* -------------------------------------------------------------------------- */
/*  Polinomios en x, y, z                                                      */
/* -------------------------------------------------------------------------- */

export type V3 = 'x' | 'y' | 'z';
const IDX: Record<V3, number> = { x: 0, y: 1, z: 2 };
const NAMES3: V3[] = ['x', 'y', 'z'];

export interface Mono {
  c: Frac;
  e: [number, number, number];
}
export type MP = Mono[];

export const mono = (c: number | Frac, i = 0, j = 0, k = 0): Mono => ({
  c: typeof c === 'number' ? F(c) : c,
  e: [i, j, k],
});

export function collect(p: MP): MP {
  const acc = new Map<string, Mono>();
  for (const t of p) {
    const key = t.e.join(',');
    const prev = acc.get(key);
    acc.set(key, prev ? { c: prev.c.add(t.c), e: t.e } : t);
  }
  // Grado total descendente y, dentro de él, x antes que y antes que z.
  const deg = (t: Mono) => t.e[0] + t.e[1] + t.e[2];
  return [...acc.values()]
    .filter((t) => !t.c.isZero())
    .sort((a, b) => deg(b) - deg(a) || b.e[0] - a.e[0] || b.e[1] - a.e[1]);
}

const mul = (a: MP, b: MP): MP =>
  collect(a.flatMap((s) => b.map((t) => ({ c: s.c.mul(t.c), e: [s.e[0] + t.e[0], s.e[1] + t.e[1], s.e[2] + t.e[2]] as Mono['e'] }))));

const pow = (p: MP, k: number): MP => {
  let out: MP = [mono(1)];
  for (let i = 0; i < k; i++) out = mul(out, p);
  return out;
};

export function antiderivative(p: MP, v: V3): MP {
  const i = IDX[v];
  return p.map((t) => {
    const e: Mono['e'] = [...t.e];
    e[i] += 1;
    return { c: t.c.div(e[i]), e };
  });
}

function substitute(p: MP, v: V3, q: MP): MP {
  const i = IDX[v];
  return collect(
    p.flatMap((t) => {
      const e: Mono['e'] = [...t.e];
      const k = e[i]!;
      e[i] = 0;
      return mul([{ c: t.c, e }], pow(q, k));
    }),
  );
}

/** ∫ p dv desde lo hasta hi (lo y hi son polinomios en las variables exteriores). */
export function integrate(p: MP, v: V3, lo: MP, hi: MP): MP {
  const G = antiderivative(p, v);
  return collect([...substitute(G, v, hi), ...substitute(G, v, lo).map((t) => ({ c: t.c.neg(), e: t.e }))]);
}

const power = (v: string, k: number, latex: boolean): string =>
  k === 0 ? '' : k === 1 ? v : latex ? `${v}^{${k}}` : `${v}^${k}`;

export const mpTex = (p: MP): string => {
  const q = collect(p);
  return q.length === 0 ? '0' : fmt.terms(q.map((t) => [t.c, t.e.map((k, i) => power(NAMES3[i]!, k, true)).join('')]));
};

export const mpEx = (p: MP): string => {
  const q = collect(p);
  return q.length === 0
    ? '0'
    : ex.terms(q.map((t) => [t.c, t.e.map((k, i) => power(NAMES3[i]!, k, false)).filter(Boolean).join('*')]));
};

/** Integrando listo para escribirse antes de los diferenciales. */
export const mpFactor = (p: MP): string => {
  const q = collect(p);
  if (q.length > 1) return r`\left(${mpTex(q)}\right)`;
  const s = mpTex(q);
  return s === '1' ? '' : s;
};

/** Valor de un polinomio constante. */
export const constantOf = (p: MP): Frac => collect(p)[0]?.c ?? F(0);
