/**
 * Auxiliares compartidos de la unidad «Expresiones racionales».
 *
 * - `Lin`: factor lineal primitivo `ax + b` (a > 0, mcd(a, |b|) = 1).
 * - `Prod`: producto `k · Π factores` (opcionalmente con un factor irreducible `rest`).
 * - `reduceFraction`: lleva N/D a su forma reducida (sin factores comunes, enteros primitivos,
 *   denominador con coeficiente principal positivo).
 * - `fractionAnswer`: respuesta «numerador / denominador» (dos campos), que no se puede
 *   acertar copiando el enunciado: cada campo se compara como función con el valor reducido.
 */
import { Poly, Frac, gcd, lcm, ans, fmt, r } from '@/content/kit';
import type { AnswerSpec, Oracle, Rng, SimpleAnswer } from '@/core/types';

/* -------------------------------------------------------------------------- */
/*  Factores lineales                                                          */
/* -------------------------------------------------------------------------- */

export interface Lin {
  a: number;
  b: number;
}

export const linPoly = (f: Lin): Poly => Poly.of(f.a, f.b);
export const linTex = (f: Lin): string => linPoly(f).toLatex('x');
export const linExpr = (f: Lin): string => linPoly(f).toExpr('x');
export const linRoot = (f: Lin): Frac => Frac.of(-f.b, f.a);
export const isX = (f: Lin): boolean => f.a === 1 && f.b === 0;
export const sameLin = (f: Lin, g: Lin): boolean => f.a === g.a && f.b === g.b;

export interface LinOpts {
  /** Coeficiente máximo de x. */
  aMax: number;
  /** Cota de |b|. */
  bMax: number;
  /** Permite el factor `x` (b = 0). */
  zero?: boolean;
}

/** Factor lineal primitivo al azar. */
export function randLin(rng: Rng, o: LinOpts): Lin {
  for (let i = 0; i < 300; i++) {
    const a = o.aMax <= 1 || rng.bool(0.55) ? 1 : rng.int(2, o.aMax);
    const b = rng.int(-o.bMax, o.bMax);
    if (b === 0 && !o.zero) continue;
    if (gcd(a, Math.abs(b)) !== 1) continue;
    return { a, b };
  }
  return { a: 1, b: 1 };
}

/** `n` factores lineales distintos entre sí (y de los de `exclude`). Como son primitivos, sus raíces también son distintas. */
export function distinctLins(rng: Rng, n: number, o: LinOpts, exclude: Lin[] = []): Lin[] {
  const out: Lin[] = [];
  for (let i = 0; i < 2000 && out.length < n; i++) {
    const f = randLin(rng, o);
    if (out.some((g) => sameLin(f, g)) || exclude.some((g) => sameLin(f, g))) continue;
    out.push(f);
  }
  if (out.length < n) throw new Error('distinctLins: no hay suficientes factores distintos');
  return out;
}

/* -------------------------------------------------------------------------- */
/*  Productos k · Π (a x + b)                                                  */
/* -------------------------------------------------------------------------- */

export interface Prod {
  k: number;
  fs: Lin[];
  /** Factor extra irreducible sobre los racionales (p. ej. x² + 4), primitivo y de coeficiente principal positivo. */
  rest?: Poly | null;
}

export const prod = (k: number, fs: Lin[] = [], rest: Poly | null = null): Prod => ({ k, fs, rest });

export function prodPoly(p: Prod): Poly {
  let q = Poly.constant(p.k);
  for (const f of p.fs) q = q.mul(linPoly(f));
  if (p.rest) q = q.mul(p.rest);
  return q;
}

interface Group {
  f: Lin;
  n: number;
}

function groupLins(fs: Lin[]): Group[] {
  const gs: Group[] = [];
  for (const f of fs) {
    const g = gs.find((h) => sameLin(h.f, f));
    if (g) g.n++;
    else gs.push({ f, n: 1 });
  }
  // El factor x va primero; después, en orden de raíz creciente.
  return gs.sort((g, h) => (isX(g.f) ? -1 : isX(h.f) ? 1 : linRoot(g.f).cmp(linRoot(h.f))));
}

function render(p: Prod, sep: { open: string; close: string; pow: (n: number) => string }, toS: (f: Lin) => string, restS: (q: Poly) => string): string {
  const gs = groupLins(p.fs);
  const parts: { s: string; bare: string }[] = gs.map((g) => {
    const base = toS(g.f);
    const inner = isX(g.f) ? base : `${sep.open}${base}${sep.close}`;
    return { s: g.n === 1 ? inner : `${inner}${sep.pow(g.n)}`, bare: g.n === 1 ? base : `${inner}${sep.pow(g.n)}` };
  });
  if (p.rest) {
    const t = restS(p.rest);
    parts.push({ s: `${sep.open}${t}${sep.close}`, bare: t });
  }
  if (parts.length === 0) return `${p.k}`;
  const body = parts.map((x) => x.s).join('');
  if (parts.length === 1) {
    if (p.k === 1) return parts[0].bare;
    if (p.k === -1) return `-${body}`;
    return `${p.k}${body}`;
  }
  if (p.k === 1) return body;
  if (p.k === -1) return `-${body}`;
  return `${p.k}${body}`;
}

export function prodTex(p: Prod): string {
  return render(p, { open: '(', close: ')', pow: (n) => `^{${n}}` }, linTex, (q) => q.toLatex('x'));
}

export function prodExpr(p: Prod): string {
  return render(p, { open: '(', close: ')', pow: (n) => `^${n}` }, linExpr, (q) => q.toExpr('x'));
}

/** Producto con los factores en el orden dado (sin agrupar ni reordenar): útil cuando el orden importa visualmente. */
export function prodTexOrdered(p: Prod, order: Lin[]): string {
  const asked = order.length === p.fs.length && !p.rest;
  if (!asked || order.length === 0) return prodTex(p);
  const parts = order.map((f) => (isX(f) ? 'x' : `(${linTex(f)})`));
  if (parts.length === 1 && p.k === 1) return linTex(order[0]);
  const lead = p.k === 1 ? '' : p.k === -1 ? '-' : `${p.k}`;
  return lead + parts.join('');
}

/** Mínimo común múltiplo de productos (k = mcm de |k|, cada factor con su máxima multiplicidad). */
export function lcmProd(ds: Prod[]): Prod {
  let k = 1;
  const need: Group[] = [];
  for (const d of ds) {
    k = lcm(k, Math.abs(d.k));
    for (const g of groupLins(d.fs)) {
      const h = need.find((x) => sameLin(x.f, g.f));
      if (h) h.n = Math.max(h.n, g.n);
      else need.push({ f: g.f, n: g.n });
    }
  }
  const fs: Lin[] = [];
  for (const g of need) for (let i = 0; i < g.n; i++) fs.push(g.f);
  return { k, fs };
}

/** Lo que falta multiplicar a `d` para llegar a `l` (se supone que d divide a l). */
export function missingProd(l: Prod, d: Prod): Prod {
  const left = [...l.fs];
  for (const f of d.fs) {
    const i = left.findIndex((g) => sameLin(g, f));
    if (i >= 0) left.splice(i, 1);
  }
  return { k: l.k / Math.abs(d.k), fs: left };
}

/* -------------------------------------------------------------------------- */
/*  Polinomios: reducción y factorización                                      */
/* -------------------------------------------------------------------------- */

function polyGcd(a: Poly, b: Poly): Poly {
  let x = a;
  let y = b;
  while (!y.isZero()) {
    const { r: rem } = x.divmod(y);
    x = y;
    y = rem;
  }
  return x;
}

function toPrimitiveInts(n: Poly, d: Poly): { n: Poly; d: Poly } {
  let l = 1;
  for (const p of [n, d]) for (let i = 0; i <= p.degree; i++) l = lcm(l, p.coef(i).d);
  let nn = n.scale(l);
  let dd = d.scale(l);
  const c = gcd(nn.content().n, dd.content().n);
  if (c > 1) {
    nn = nn.scale(Frac.of(1, c));
    dd = dd.scale(Frac.of(1, c));
  }
  if (dd.lead.sign() < 0) {
    nn = nn.neg();
    dd = dd.neg();
  }
  return { n: nn, d: dd };
}

/** Forma reducida de N/D: sin factores comunes (tampoco numéricos), enteros y D con coeficiente principal positivo. */
export function reduceFraction(n: Poly, d: Poly): { n: Poly; d: Poly } {
  if (n.isZero() || d.isZero()) throw new Error('reduceFraction: numerador o denominador nulo');
  const g = polyGcd(n, d);
  return toPrimitiveInts(n.divmod(g).q, d.divmod(g).q);
}

/** Factoriza un polinomio de coeficientes enteros en k · Π(ax + b) · resto irreducible. */
export function factorPoly(p: Poly): Prod {
  let q = p;
  const fs: Lin[] = [];
  if (p.degree >= 1) {
    for (const { root, mult } of p.rootMultiplicities()) {
      const f: Lin = { a: root.d, b: -root.n };
      for (let i = 0; i < mult; i++) {
        q = q.divmod(linPoly(f)).q;
        fs.push(f);
      }
    }
  }
  if (q.degree <= 0) return { k: q.coef(0).toNumber(), fs, rest: null };
  const c = q.content().n * q.lead.sign();
  return { k: c, fs, rest: q.scale(Frac.of(1, c)) };
}

/* -------------------------------------------------------------------------- */
/*  Respuestas                                                                 */
/* -------------------------------------------------------------------------- */

export const fracTex = (n: string, d: string): string => r`\frac{${n}}{${d}}`;

/** Texto estándar que acompaña a las respuestas «numerador / denominador». */
export const FORMAT_NOTE =
  'Escribe el numerador y el denominador del resultado: sin factores comunes (tampoco numéricos), con coeficientes enteros y con el coeficiente principal del denominador positivo.';

export interface FractionAnswer {
  answer: SimpleAnswer | AnswerSpec;
  latex: string;
  nExpr: string;
  dExpr: string;
  numTex: string;
  denTex: string;
  n: Poly;
  d: Poly;
}

/** Respuesta de dos campos para N/D (se reduce primero). */
export function fractionAnswer(nIn: Poly, dIn: Poly): FractionAnswer {
  const { n, d } = reduceFraction(nIn, dIn);
  // Sin factores lineales, se muestra el polinomio tal cual (sin sacar un contenido o un signo que estorban).
  const showFactored = (q: Poly): Prod => {
    const f = factorPoly(q);
    return f.fs.length === 0 && q.degree > 0 ? prod(1, [], q) : f;
  };
  const fn = showFactored(n);
  const fd = showFactored(d);
  const nExpr = prodExpr(fn);
  const dExpr = prodExpr(fd);
  return {
    answer: ans.multi([
      // 'algebraic': no vale copiar el enunciado multiplicado (o dividido) por el otro campo.
      [r`Numerador:`, ans.expr(nExpr, { form: 'algebraic' })],
      [r`Denominador:`, ans.expr(dExpr, { form: 'algebraic' })],
    ]),
    latex: fracTex(prodTex(fn), prodTex(fd)),
    nExpr,
    dExpr,
    numTex: prodTex(fn),
    denTex: prodTex(fd),
    n,
    d,
  };
}

/**
 * Oráculos de una respuesta «numerador / denominador»: el numerador es la expresión original
 * por el denominador respuesta, y el denominador es el numerador respuesta entre la original.
 * `partOffset` desplaza los índices cuando hay más campos antes.
 */
export function fractionOracles(origExpr: string, nExpr: string, dExpr: string, partOffset = 0): Oracle[] {
  return [
    { kind: 'equiv', expr: `(${origExpr})*(${dExpr})`, part: partOffset },
    { kind: 'equiv', expr: `(${nExpr})/(${origExpr})`, part: partOffset + 1 },
  ];
}

/** `x ≠ …` en LaTeX para una lista de valores excluidos (ordenados). */
export function exclTex(values: Frac[]): string {
  const vs = sortedUnique(values);
  return vs.map((v) => r`x \neq ${fmt.num(v)}`).join(r`,\ `);
}

export function sortedUnique(values: Frac[]): Frac[] {
  const out: Frac[] = [];
  for (const v of [...values].sort((a, b) => a.cmp(b))) if (!out.some((w) => w.equals(v))) out.push(v);
  return out;
}

/** Lista de valores en LaTeX: `-3, 2 y 5`. */
export function valuesTex(values: Frac[]): string {
  return fmt.list(sortedUnique(values).map((v) => fmt.num(v)));
}

/** Raíces (distintas, ordenadas) de una lista de factores lineales. */
export function rootsOf(fs: Lin[]): Frac[] {
  return sortedUnique(fs.map(linRoot));
}

/** Mezcla un arreglo de forma determinista. */
export function shuffled<T>(rng: Rng, xs: T[]): T[] {
  return rng.shuffle(xs);
}

/** Factores en el orden dado, con los de cada grupo pintados del color indicado (`verde`, `naranja`, …). */
export function coloredFactors(k: number, order: Lin[], groups: { lins: Lin[]; color: string }[] = []): string {
  if (order.length === 0) return `${k}`;
  const paint = (f: Lin, t: string): string => {
    const g = groups.find((h) => h.lins.some((l) => sameLin(l, f)));
    return g ? `\\${g.color}{${t}}` : t;
  };
  if (order.length === 1 && k === 1) return paint(order[0], linTex(order[0]));
  const parts = order.map((f) => paint(f, isX(f) ? 'x' : `(${linTex(f)})`));
  const lead = k === 1 ? '' : k === -1 ? '-' : `${k}`;
  return lead + parts.join('');
}

/** ¿N/D ya está reducida (sin factores comunes, ni siquiera numéricos)? Polinomios de coeficientes enteros. */
export function isReduced(n: Poly, d: Poly): boolean {
  if (n.isZero()) return false;
  if (polyGcd(n, d).degree > 0) return false;
  return gcd(n.content().n, d.content().n) === 1;
}
