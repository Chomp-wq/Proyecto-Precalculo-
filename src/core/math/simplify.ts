import { type Node, mkBin, mkCall, mkNeg, mkNum, walk } from './ast';
import { toNode } from './parser';
import { toExpr } from './print';
import { variables } from './evaluate';

/* ------------------------------------------------------------------ */
/*  Coeficientes racionales (o decimales si hubo decimales)             */
/* ------------------------------------------------------------------ */

interface Coef { n: number; d: number }

const gcd = (a: number, b: number): number => {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
};

function coef(n: number, d = 1): Coef {
  if (d < 0) { n = -n; d = -d; }
  if (Number.isInteger(n) && Number.isInteger(d) && Math.abs(n) < 2 ** 53 && d < 2 ** 53) {
    const g = gcd(n, d) || 1;
    return { n: n / g, d: d / g };
  }
  return { n: n / d, d: 1 };
}
const cMul = (a: Coef, b: Coef): Coef => coef(a.n * b.n, a.d * b.d);
const cDiv = (a: Coef, b: Coef): Coef => coef(a.n * b.d, a.d * b.n);
const cAdd = (a: Coef, b: Coef): Coef => coef(a.n * b.d + b.n * a.d, a.d * b.d);
const cIsInt = (a: Coef): boolean => a.d === 1 && Number.isInteger(a.n);
const ONE: Coef = { n: 1, d: 1 };

/** Coeficiente de un literal numérico (num, neg, a/b de literales) o null. */
function coefOf(n: Node): Coef | null {
  switch (n.k) {
    case 'num': return coef(n.v);
    case 'neg': { const c = coefOf(n.a); return c ? coef(-c.n, c.d) : null; }
    case 'bin':
      if (n.op === '/') {
        const a = coefOf(n.a);
        const b = coefOf(n.b);
        return a && b && b.n !== 0 ? cDiv(a, b) : null;
      }
      return null;
    default: return null;
  }
}

function coefNode(c: Coef): Node {
  const abs = Math.abs(c.n);
  const base: Node = c.d === 1 ? mkNum(abs) : mkBin('/', mkNum(abs), mkNum(c.d));
  return c.n < 0 ? mkNeg(base) : base;
}

/* ------------------------------------------------------------------ */
/*  Productos                                                           */
/* ------------------------------------------------------------------ */

interface Factor { base: Node; e: Coef }
interface Prod { c: Coef; fs: Factor[] }

const key = (n: Node): string => toExpr(n);

function mergeFactors(into: Factor[], f: Factor): void {
  const k = key(f.base);
  for (const g of into) {
    if (key(g.base) === k) {
      g.e = cAdd(g.e, f.e);
      return;
    }
  }
  into.push({ base: f.base, e: f.e });
}

/** Normaliza factores: |u|^par = u^par, y vuelve a juntar bases iguales. */
function canon(fs: Factor[]): Factor[] {
  const out: Factor[] = [];
  for (const f of fs) {
    let base = f.base;
    if (base.k === 'call' && base.fn === 'abs' && cIsInt(f.e) && f.e.n % 2 === 0) base = base.args[0]!;
    mergeFactors(out, { base, e: f.e });
  }
  return out.filter((f) => f.e.n !== 0);
}

/** Potencia exacta de un coeficiente racional con exponente racional, o null. */
function coefPow(b: Coef, e: Coef): Coef | null {
  if (cIsInt(e) && Math.abs(e.n) <= 40) {
    const p = Math.abs(e.n);
    const num = Math.pow(b.n, p);
    const den = Math.pow(b.d, p);
    if (!Number.isFinite(num) || Math.abs(num) > 1e15 || den > 1e15) return null;
    if (!(Number.isInteger(b.n) && Number.isInteger(b.d))) return null;
    return e.n >= 0 ? coef(num, den) : num === 0 ? null : coef(den, num);
  }
  if (Number.isInteger(e.n) && Number.isInteger(e.d) && Number.isInteger(b.n) && Number.isInteger(b.d) && b.n > 0 && e.d <= 6) {
    const rn = Math.round(Math.pow(b.n, 1 / e.d));
    const rd = Math.round(Math.pow(b.d, 1 / e.d));
    if (Math.pow(rn, e.d) === b.n && Math.pow(rd, e.d) === b.d) return coefPow(coef(rn, rd), coef(e.n));
  }
  return null;
}

function toProd(n: Node): Prod {
  switch (n.k) {
    case 'num': return { c: coef(n.v), fs: [] };
    case 'neg': { const p = toProd(n.a); return { c: coef(-p.c.n, p.c.d), fs: p.fs }; }
    case 'bin':
      if (n.op === '*') {
        const a = toProd(n.a);
        const b = toProd(n.b);
        const fs: Factor[] = [];
        for (const f of a.fs) mergeFactors(fs, f);
        for (const f of b.fs) mergeFactors(fs, f);
        return { c: cMul(a.c, b.c), fs: canon(fs) };
      }
      if (n.op === '/') {
        const a = toProd(n.a);
        const b = toProd(n.b);
        if (b.c.n === 0) return { c: ONE, fs: [{ base: mkBin('/', simp(n.a), simp(n.b)), e: ONE }] };
        const fs: Factor[] = [];
        for (const f of a.fs) mergeFactors(fs, f);
        for (const f of b.fs) mergeFactors(fs, { base: f.base, e: coef(-f.e.n, f.e.d) });
        return { c: cDiv(a.c, b.c), fs: canon(fs) };
      }
      if (n.op === '^') {
        const sa = simp(n.a);
        const sb = simp(n.b);
        const eb = coefOf(sb);
        const ca = coefOf(sa);
        if (eb) {
          if (eb.n === 0) return { c: ONE, fs: [] };
          if (ca) {
            const r = coefPow(ca, eb);
            if (r) return { c: r, fs: [] };
            if (ca.n === 1 && ca.d === 1) return { c: ONE, fs: [] };
          }
          // (x^a)^b con b entero
          if (!ca) {
            const inner = toProd(sa);
            if (inner.fs.length === 1 && inner.c.n === 1 && inner.c.d === 1 && cIsInt(eb)) {
              return { c: ONE, fs: canon([{ base: inner.fs[0]!.base, e: cMul(inner.fs[0]!.e, eb) }]) };
            }
            // (2x)^2 = 4x^2: se reparte la potencia entera entre los factores de un producto
            if (inner.fs.length >= 1 && cIsInt(eb) && Math.abs(eb.n) <= 12 && !(isSum(sa) || inner.fs.length === 1 && inner.c.n === 1)) {
              const cc = coefPow(inner.c, eb);
              if (cc) return { c: cc, fs: canon(inner.fs.map((f) => ({ base: f.base, e: cMul(f.e, eb) }))) };
            }
            return { c: ONE, fs: [{ base: sa, e: eb }] };
          }
        }
        if (ca && ca.n === 1 && ca.d === 1) return { c: ONE, fs: [] };
        if (ca && ca.n === 0 && eb && eb.n > 0) return { c: coef(0), fs: [] };
        return { c: ONE, fs: [{ base: mkBin('^', sa, sb), e: ONE }] };
      }
      return { c: ONE, fs: [{ base: simp(n), e: ONE }] };
    default: {
      const s = simp(n);
      if (s.k === 'num') return { c: coef(s.v), fs: [] };
      if (s.k === 'call' && (s.fn === 'sqrt' || s.fn === 'cbrt') && !coefOf(s.args[0]!)) {
        return { c: ONE, fs: [{ base: s.args[0]!, e: s.fn === 'sqrt' ? coef(1, 2) : coef(1, 3) }] };
      }
      return { c: ONE, fs: [{ base: s, e: ONE }] };
    }
  }
}

function factorNode(f: Factor): Node {
  const abs = coef(Math.abs(f.e.n), f.e.d);
  if (abs.n === 1 && abs.d === 1) return f.base;
  if (abs.n === 1 && abs.d === 2) return mkCall('sqrt', f.base);
  if (abs.n === 1 && abs.d === 3) return mkCall('cbrt', f.base);
  return mkBin('^', f.base, abs.d === 1 ? mkNum(abs.n) : mkBin('/', mkNum(abs.n), mkNum(abs.d)));
}

function chain(op: '*', list: Node[]): Node {
  let r = list[0]!;
  for (let i = 1; i < list.length; i++) r = mkBin(op, r, list[i]!);
  return r;
}

/** Rango para ordenar factores como en el pizarrón: letras, radicales, exponenciales, ln, trigonométricas, paréntesis. */
function rank(f: Factor): number {
  const b = f.base;
  const frac = !cIsInt(f.e);
  switch (b.k) {
    case 'num': return 0;
    case 'var': case 'const': return frac ? 1 : 0;
    case 'call':
      switch (b.fn) {
        case 'sqrt': case 'cbrt': case 'root': return 1;
        case 'exp': return 2;
        case 'ln': case 'log': case 'logb': return 3;
        case 'abs': case 'floor': case 'sign': return 5;
        default: return 4;
      }
    case 'bin':
      if (b.op === '^') return 2;
      return frac ? 1 : 6;
    default: return 5;
  }
}

function sortFactors(fs: Factor[]): Factor[] {
  return fs
    .map((f, i) => ({ f, i, r: rank(f), k: rank(f) === 0 ? key(f.base) : '' }))
    .sort((a, b) => a.r - b.r || (a.k < b.k ? -1 : a.k > b.k ? 1 : 0) || a.i - b.i)
    .map((x) => x.f);
}

/** Arma el nodo de un producto; con `signed` el signo negativo entra en el primer factor del numerador. */
function buildProd(p: Prod, signed: boolean): Node {
  if (p.c.n === 0) return mkNum(0);
  const neg = p.c.n < 0;
  const cn = Math.abs(p.c.n);
  const sorted = sortFactors(p.fs);
  const numF = sorted.filter((f) => f.e.n > 0).map(factorNode);
  const denF = sorted.filter((f) => f.e.n < 0).map(factorNode);
  const numList: Node[] = [];
  if (cn !== 1 || numF.length === 0) numList.push(mkNum(cn));
  numList.push(...numF);
  const denList: Node[] = [];
  if (p.c.d !== 1) denList.push(mkNum(p.c.d));
  denList.push(...denF);
  if (neg && signed && denList.length === 0) numList[0] = mkNeg(numList[0]!);
  const numer = chain('*', numList);
  if (denList.length === 0) return numer;
  const frac = mkBin('/', numer, chain('*', denList));
  return neg && signed ? mkNeg(frac) : frac;
}

/* ------------------------------------------------------------------ */
/*  Sumas                                                               */
/* ------------------------------------------------------------------ */

const isSum = (n: Node): boolean => n.k === 'bin' && (n.op === '+' || n.op === '-');

/** Orden de pizarrón: polinomios de una variable por grado descendente; si abre con negativo y hay un positivo, empieza por el positivo. */
function orderTerms<T extends { c: Coef; fs: Factor[] }>(list: T[]): T[] {
  if (list.length < 2) return list;
  let names = new Set<string>();
  const mono = list.every((t) => {
    if (t.fs.length === 0) return true;
    const f = t.fs[0]!;
    if (t.fs.length !== 1 || f.base.k !== 'var' || !cIsInt(f.e) || f.e.n <= 0) return false;
    names.add(f.base.name);
    return true;
  });
  let out = list;
  if (mono && names.size === 1) {
    const deg = (t: T): number => (t.fs.length === 0 ? 0 : t.fs[0]!.e.n);
    out = list.map((t, i) => ({ t, i })).sort((a, b) => deg(b.t) - deg(a.t) || a.i - b.i).map((x) => x.t);
  }
  names = new Set();
  if (out[0]!.c.n < 0) {
    const i = out.findIndex((t) => t.c.n > 0);
    if (i > 0) out = [out[i]!, ...out.slice(0, i), ...out.slice(i + 1)];
  }
  return out;
}

function simpSum(n: Node): Node {
  const items: { s: 1 | -1; node: Node }[] = [];
  const collectSimplified = (x: Node, s: 1 | -1): void => {
    if (x.k === 'bin' && x.op === '+') { collectSimplified(x.a, s); collectSimplified(x.b, s); }
    else if (x.k === 'bin' && x.op === '-') { collectSimplified(x.a, s); collectSimplified(x.b, (-s) as 1 | -1); }
    else if (x.k === 'neg') collectSimplified(x.a, (-s) as 1 | -1);
    else items.push({ s, node: x });
  };
  const collectRaw = (x: Node, s: 1 | -1): void => {
    if (x.k === 'bin' && x.op === '+') { collectRaw(x.a, s); collectRaw(x.b, s); }
    else if (x.k === 'bin' && x.op === '-') { collectRaw(x.a, s); collectRaw(x.b, (-s) as 1 | -1); }
    else if (x.k === 'neg') collectRaw(x.a, (-s) as 1 | -1);
    else {
      const r = simp(x);
      if (isSum(r) || r.k === 'neg') collectSimplified(r, s);
      else items.push({ s, node: r });
    }
  };
  collectRaw(n, 1);

  interface Term { c: Coef; fs: Factor[]; k: string }
  const terms = new Map<string, Term>();
  const order: string[] = [];
  for (const it of items) {
    const p = toProd(it.node);
    const c = it.s === 1 ? p.c : coef(-p.c.n, p.c.d);
    const k = p.fs.map((f) => key(f.base) + '^' + f.e.n + '/' + f.e.d).sort().join('*');
    const t = terms.get(k);
    if (t) t.c = cAdd(t.c, c);
    else { terms.set(k, { c, fs: p.fs, k }); order.push(k); }
  }
  const nonConst = order.filter((k) => k !== '').map((k) => terms.get(k)!).filter((t) => t.c.n !== 0);
  const cst = terms.get('');
  let list = cst && cst.c.n !== 0 ? [...nonConst, cst] : nonConst;
  if (list.length === 0) return mkNum(0);
  list = orderTerms(list);
  let res = buildProd({ c: list[0]!.c, fs: list[0]!.fs }, true);
  for (let i = 1; i < list.length; i++) {
    const t = list[i]!;
    if (t.c.n < 0) res = mkBin('-', res, buildProd({ c: coef(-t.c.n, t.c.d), fs: t.fs }, false));
    else res = mkBin('+', res, buildProd(t, false));
  }
  return res;
}

/* ------------------------------------------------------------------ */
/*  Funciones                                                           */
/* ------------------------------------------------------------------ */

const isNum = (n: Node, v: number): boolean => n.k === 'num' && n.v === v;

function simpCall(n: Extract<Node, { k: 'call' }>): Node {
  const args = n.args.map(simp);
  const a = args[0]!;
  const c = mkCall(n.fn, ...args);
  const ca = coefOf(a);
  switch (n.fn) {
    case 'sqrt':
      if (ca && ca.n >= 0) { const r = coefPow(ca, coef(1, 2)); if (r) return coefNode(r); }
      return c;
    case 'cbrt':
      if (ca) { const r = coefPow(ca, coef(1, 3)); if (r) return coefNode(r); }
      return c;
    case 'abs':
      if (ca) return coefNode(coef(Math.abs(ca.n), ca.d));
      if (a.k === 'neg') return mkCall('abs', a.a);
      return c;
    case 'ln':
      if (isNum(a, 1)) return mkNum(0);
      if (a.k === 'const' && a.name === 'e') return mkNum(1);
      if (a.k === 'bin' && a.op === '^' && a.a.k === 'const' && a.a.name === 'e') return a.b;
      return c;
    case 'exp':
      if (isNum(a, 0)) return mkNum(1);
      if (a.k === 'call' && a.fn === 'ln') return a.args[0]!;
      return c;
    case 'log':
      if (isNum(a, 1)) return mkNum(0);
      if (isNum(a, 10)) return mkNum(1);
      return c;
    case 'sin': case 'tan': case 'asin': case 'atan': case 'sinh': case 'tanh': case 'asinh': case 'atanh':
      return isNum(a, 0) ? mkNum(0) : c;
    case 'cos': case 'cosh': case 'sec':
      return isNum(a, 0) ? mkNum(1) : c;
    default:
      return c;
  }
}

function simp(n: Node): Node {
  switch (n.k) {
    case 'num': case 'var': case 'const': return n;
    case 'fact': {
      const a = simp(n.a);
      if (a.k === 'num' && Number.isInteger(a.v) && a.v >= 0 && a.v <= 18) {
        let f = 1;
        for (let i = 2; i <= a.v; i++) f *= i;
        return mkNum(f);
      }
      return { k: 'fact', a };
    }
    case 'call': return simpCall(n);
    case 'neg': {
      const inner = simp(n.a);
      if (isSum(inner)) return simpSum(mkNeg(inner));
      return buildProd(toProd(mkNeg(inner)), true);
    }
    case 'bin':
      if (n.op === '+' || n.op === '-') return simpSum(n);
      return buildProd(toProd(n), true);
  }
}

/**
 * Simplificación ligera: pliega constantes racionales, quita 0 y 1, aplana sumas y productos,
 * junta términos semejantes y potencias de la misma base, y deja el coeficiente numérico al frente.
 */
export function simplify(expr: string | Node): Node {
  return simp(toNode(expr));
}

/* ------------------------------------------------------------------ */
/*  Derivada simbólica                                                  */
/* ------------------------------------------------------------------ */

const N = (v: number): Node => mkNum(v);
const add = (a: Node, b: Node): Node => mkBin('+', a, b);
const sub = (a: Node, b: Node): Node => mkBin('-', a, b);
const mul = (a: Node, b: Node): Node => mkBin('*', a, b);
const div = (a: Node, b: Node): Node => mkBin('/', a, b);
const pow = (a: Node, b: Node): Node => mkBin('^', a, b);

function dependsOn(n: Node, v: string): boolean {
  let r = false;
  walk(n, (x) => { if (x.k === 'var' && x.name === v) r = true; });
  return r;
}

function d(n: Node, v: string): Node {
  switch (n.k) {
    case 'num': case 'const': return N(0);
    case 'var': return N(n.name === v ? 1 : 0);
    case 'neg': return mkNeg(d(n.a, v));
    case 'fact': throw new Error('No se puede derivar un factorial');
    case 'bin': {
      const { a, b } = n;
      switch (n.op) {
        case '+': return add(d(a, v), d(b, v));
        case '-': return sub(d(a, v), d(b, v));
        case '*': return add(mul(d(a, v), b), mul(a, d(b, v)));
        case '/':
          if (!dependsOn(b, v)) return div(d(a, v), b);
          return div(sub(mul(d(a, v), b), mul(a, d(b, v))), pow(b, N(2)));
        case '^': {
          const da = dependsOn(a, v);
          const db = dependsOn(b, v);
          if (!db) return mul(mul(b, pow(a, sub(b, N(1)))), d(a, v));
          if (!da) return mul(mul(n, mkCall('ln', a)), d(b, v));
          return mul(n, add(mul(d(b, v), mkCall('ln', a)), div(mul(b, d(a, v)), a)));
        }
      }
    }
    // eslint-disable-next-line no-fallthrough
    case 'call': {
      const u = n.args[0]!;
      const du = (): Node => d(u, v);
      const sqr = (x: Node): Node => pow(x, N(2));
      switch (n.fn) {
        case 'sin': return mul(mkCall('cos', u), du());
        case 'cos': return mkNeg(mul(mkCall('sin', u), du()));
        case 'tan': return mul(sqr(mkCall('sec', u)), du());
        case 'cot': return mkNeg(mul(sqr(mkCall('csc', u)), du()));
        case 'sec': return mul(mul(mkCall('sec', u), mkCall('tan', u)), du());
        case 'csc': return mkNeg(mul(mul(mkCall('csc', u), mkCall('cot', u)), du()));
        case 'asin': return div(du(), mkCall('sqrt', sub(N(1), sqr(u))));
        case 'acos': return mkNeg(div(du(), mkCall('sqrt', sub(N(1), sqr(u)))));
        case 'atan': return div(du(), add(N(1), sqr(u)));
        case 'acot': return mkNeg(div(du(), add(N(1), sqr(u))));
        case 'asec': return div(du(), mul(mkCall('abs', u), mkCall('sqrt', sub(sqr(u), N(1)))));
        case 'acsc': return mkNeg(div(du(), mul(mkCall('abs', u), mkCall('sqrt', sub(sqr(u), N(1))))));
        case 'sinh': return mul(mkCall('cosh', u), du());
        case 'cosh': return mul(mkCall('sinh', u), du());
        case 'tanh': return mul(sub(N(1), sqr(mkCall('tanh', u))), du());
        case 'asinh': return div(du(), mkCall('sqrt', add(sqr(u), N(1))));
        case 'acosh': return div(du(), mkCall('sqrt', sub(sqr(u), N(1))));
        case 'atanh': return div(du(), sub(N(1), sqr(u)));
        case 'exp': return mul(n, du());
        case 'ln': return div(du(), u);
        case 'log': return div(du(), mul(u, mkCall('ln', N(10))));
        case 'sqrt': return div(du(), mul(N(2), n));
        case 'cbrt': return div(du(), mul(N(3), sqr(n)));
        case 'abs': return mul(div(u, n), du());
        case 'floor': case 'sign': return N(0);
        case 'logb': {
          const x = n.args[1]!;
          if (!dependsOn(u, v)) return div(d(x, v), mul(x, mkCall('ln', u)));
          return d(div(mkCall('ln', x), mkCall('ln', u)), v);
        }
        case 'root': {
          const x = n.args[1]!;
          return d(pow(x, div(N(1), u)), v);
        }
      }
    }
  }
}

/** Derivada simbólica ya simplificada. Por omisión deriva respecto de `x` (o de la única variable). */
export function diff(expr: string | Node, variable?: string): Node {
  const node = toNode(expr);
  let v = variable;
  if (!v) {
    const vs = variables(node);
    v = vs.includes('x') ? 'x' : vs[0] ?? 'x';
  }
  return pizarron(simp(d(node, v)));
}

/* ------------------------------------------------------------------ */
/*  «Pizarrón»: combina fracciones, desarrolla numeradores y cancela    */
/* ------------------------------------------------------------------ */

interface Term { c: Coef; fs: Factor[] }

const termKey = (fs: Factor[]): string => fs.map((f) => key(f.base) + '^' + f.e.n + '/' + f.e.d).sort().join('*');

class Bail extends Error {}

function combineTerms(ts: Term[]): Term[] {
  const m = new Map<string, Term>();
  for (const t of ts) {
    const k = termKey(t.fs);
    const g = m.get(k);
    if (g) g.c = cAdd(g.c, t.c);
    else m.set(k, { c: t.c, fs: t.fs });
  }
  const out = [...m.values()].filter((t) => t.c.n !== 0);
  if (out.length > 80) throw new Bail();
  return out;
}

function mulTerms(a: Term[], b: Term[]): Term[] {
  const out: Term[] = [];
  for (const x of a) {
    for (const y of b) {
      const fs: Factor[] = [];
      for (const f of x.fs) mergeFactors(fs, f);
      for (const f of y.fs) mergeFactors(fs, f);
      out.push({ c: cMul(x.c, y.c), fs: canon(fs) });
    }
  }
  return combineTerms(out);
}

function powTerms(a: Term[], k: number): Term[] {
  let r: Term[] = [{ c: ONE, fs: [] }];
  for (let i = 0; i < k; i++) r = mulTerms(r, a);
  return r;
}

/** Desarrolla un nodo en suma de términos (sumas con exponente entero positivo se expanden). */
function expandTerms(n: Node): Term[] {
  if (n.k === 'bin' && (n.op === '+' || n.op === '-')) {
    const a = expandTerms(n.a);
    const b = expandTerms(n.b).map((t) => (n.op === '-' ? { c: coef(-t.c.n, t.c.d), fs: t.fs } : t));
    return combineTerms([...a, ...b]);
  }
  if (n.k === 'neg' && isSum(n.a)) return expandTerms(n.a).map((t) => ({ c: coef(-t.c.n, t.c.d), fs: t.fs }));
  const p = toProd(n);
  let r: Term[] = [{ c: p.c, fs: [] }];
  for (const f of p.fs) {
    if (isSum(f.base) && cIsInt(f.e) && f.e.n > 0 && f.e.n <= 4) r = mulTerms(r, powTerms(expandTerms(f.base), f.e.n));
    else r = mulTerms(r, [{ c: ONE, fs: [f] }]);
  }
  return r;
}

const isNumericBase = (b: Node): boolean => coefOf(b) !== null;

/** Exponentes enteros por átomo, o null si algún exponente no es entero no negativo. */
function monoOf(t: Term): Map<string, number> | null {
  const m = new Map<string, number>();
  for (const f of t.fs) {
    if (!cIsInt(f.e) || f.e.n < 0) return null;
    m.set(key(f.base), f.e.n);
  }
  return m;
}

function cmpMono(a: Map<string, number>, b: Map<string, number>): number {
  const ks = [...new Set([...a.keys(), ...b.keys()])].sort();
  for (const k of ks) {
    const d = (a.get(k) ?? 0) - (b.get(k) ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

/** División exacta de polinomios multivariados (orden lexicográfico); null si no divide. */
function divExact(A: Term[], B: Term[]): Term[] | null {
  if (B.length === 0) return null;
  const atoms = new Map<string, Node>();
  for (const t of [...A, ...B]) for (const f of t.fs) atoms.set(key(f.base), f.base);
  const withMono = (ts: Term[]): { c: Coef; m: Map<string, number> }[] | null => {
    const out: { c: Coef; m: Map<string, number> }[] = [];
    for (const t of ts) {
      const m = monoOf(t);
      if (!m) return null;
      out.push({ c: t.c, m });
    }
    return out;
  };
  let rem = withMono(A);
  const div = withMono(B);
  if (!rem || !div) return null;
  const lead = (x: { m: Map<string, number> }[]): number => {
    let bi = 0;
    for (let i = 1; i < x.length; i++) if (cmpMono(x[i]!.m, x[bi]!.m) > 0) bi = i;
    return bi;
  };
  const lb = div[lead(div)]!;
  const quo: { c: Coef; m: Map<string, number> }[] = [];
  for (let it = 0; it < 200 && rem.length > 0; it++) {
    const la = rem[lead(rem)]!;
    const qm = new Map<string, number>();
    for (const [k, e] of la.m) {
      const q = e - (lb.m.get(k) ?? 0);
      if (q < 0) return null;
      if (q > 0) qm.set(k, q);
    }
    for (const k of lb.m.keys()) if (!la.m.has(k)) return null;
    const qc = cDiv(la.c, lb.c);
    quo.push({ c: qc, m: qm });
    const sub: Term[] = div.map((d) => {
      const mm = new Map(d.m);
      for (const [k, e] of qm) mm.set(k, (mm.get(k) ?? 0) + e);
      return { c: cMul(d.c, qc), fs: [...mm].map(([k, e]) => ({ base: atoms.get(k) ?? mkBin('+', mkNum(0), mkNum(0)), e: coef(e) })) };
    });
    const cur: Term[] = rem.map((r) => ({ c: r.c, fs: [...r.m].map(([k, e]) => ({ base: atoms.get(k)!, e: coef(e) })) }));
    const next = combineTerms([...cur, ...sub.map((t) => ({ c: coef(-t.c.n, t.c.d), fs: t.fs }))]);
    const nm = withMono(next);
    if (!nm) return null;
    rem = nm;
  }
  if (rem.length > 0) return null;
  return quo.map((q) => ({ c: q.c, fs: [...q.m].map(([k, e]) => ({ base: atoms.get(k)!, e: coef(e) })) }));
}

function termsNode(ts: Term[]): Node {
  if (ts.length === 0) return mkNum(0);
  const list = orderTerms(ts);
  let res = buildProd(list[0]!, true);
  for (let i = 1; i < list.length; i++) {
    const t = list[i]!;
    res = t.c.n < 0 ? mkBin('-', res, buildProd({ c: coef(-t.c.n, t.c.d), fs: t.fs }, false)) : mkBin('+', res, buildProd(t, false));
  }
  return res;
}

function pizarronTry(n: Node): Node {
  const terms = expandTerms(n);
  const hasDen = terms.some((t) => t.fs.some((f) => f.e.n < 0 && !isNumericBase(f.base)));
  if (!hasDen || terms.length === 0) return n;
  // base común: el menor exponente de cada base con exponente negativo
  const bases = new Map<string, Node>();
  for (const t of terms) for (const f of t.fs) if (f.e.n < 0 && !isNumericBase(f.base)) bases.set(key(f.base), f.base);
  const shift = new Map<string, Coef>();
  for (const k of bases.keys()) {
    const exps = terms.map((t) => t.fs.find((f) => key(f.base) === k)?.e ?? coef(0));
    let m = exps[0]!;
    for (const e of exps) if (e.n * m.d < m.n * e.d) m = e;
    if (!exps.every((e) => cIsInt(cAdd(e, coef(-m.n, m.d))))) throw new Bail();
    shift.set(k, m);
  }
  let R: Term[] = [];
  for (const t of terms) {
    let acc: Term[] = [{ c: t.c, fs: [] }];
    for (const f of t.fs) {
      const m = shift.get(key(f.base));
      if (!m) { acc = mulTerms(acc, [{ c: ONE, fs: [f] }]); continue; }
      const k = cAdd(f.e, coef(-m.n, m.d));
      if (k.n === 0) continue;
      if (isSum(f.base) && k.n <= 4) acc = mulTerms(acc, powTerms(expandTerms(f.base), k.n));
      else acc = mulTerms(acc, [{ c: ONE, fs: [{ base: f.base, e: k }] }]);
    }
    // bases con desplazamiento que no aparecen en el término
    for (const [k, m] of shift) {
      if (t.fs.some((f) => key(f.base) === k)) continue;
      const e = coef(-m.n, m.d);
      const base = bases.get(k)!;
      if (e.n === 0) continue;
      if (isSum(base) && e.n <= 4) acc = mulTerms(acc, powTerms(expandTerms(base), e.n));
      else acc = mulTerms(acc, [{ c: ONE, fs: [{ base, e }] }]);
    }
    R = R.concat(acc);
  }
  R = combineTerms(R);
  if (R.some((t) => t.fs.some((f) => f.e.n < 0 && !isNumericBase(f.base)))) throw new Bail();
  // cancela factores comunes con el denominador
  const den: Factor[] = [];
  for (const [k, m] of shift) {
    let eC = coef(-m.n, m.d);
    const base = bases.get(k)!;
    if (isSum(base) && cIsInt(eC) && R.length > 0) {
      const B = expandTerms(base);
      while (eC.n > 0) {
        const q = divExact(R, B);
        if (!q) break;
        R = q;
        eC = coef(eC.n - 1, 1);
      }
    }
    if (eC.n > 0) den.push({ base, e: eC });
  }
  if (R.length === 0) return mkNum(0);
  // sin fracciones anidadas: los denominadores de los coeficientes pasan al denominador
  if (R.length > 1) {
    let L = 1;
    for (const t of R) L = (L * t.c.d) / gcd(L, t.c.d);
    if (L > 1) {
      R = R.map((t) => ({ c: cMul(t.c, coef(L)), fs: t.fs }));
      den.push({ base: mkNum(L), e: ONE });
    }
  }
  // numerador con todos los términos negativos: el signo sale de la fracción
  const flip = den.length > 0 && R.length > 1 && R.every((t) => t.c.n < 0);
  if (flip) R = R.map((t) => ({ c: coef(-t.c.n, t.c.d), fs: t.fs }));
  const numNode = termsNode(R);
  const denNode = chain('*', sortFactors(den).map((f) => factorNode(f)));
  const out = den.length === 0 ? numNode : mkBin('/', numNode, denNode);
  return simp(flip ? mkNeg(out) : out);
}

function pizarron(n: Node): Node {
  try {
    return pizarronTry(n);
  } catch (e) {
    if (e instanceof Bail) return n;
    return n;
  }
}
