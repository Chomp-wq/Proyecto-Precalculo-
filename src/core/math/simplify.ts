import {
  type Node,
  hasVars,
  mkBin,
  mkCall,
  mkConst,
  mkNeg,
  mkNum,
  mkVar,
  walk,
} from './ast';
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
const cVal = (a: Coef): number => a.n / a.d;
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
        return { c: cMul(a.c, b.c), fs: fs.filter((f) => f.e.n !== 0) };
      }
      if (n.op === '/') {
        const a = toProd(n.a);
        const b = toProd(n.b);
        if (b.c.n === 0) return { c: ONE, fs: [{ base: simp(n), e: ONE }] };
        const fs: Factor[] = [];
        for (const f of a.fs) mergeFactors(fs, f);
        for (const f of b.fs) mergeFactors(fs, { base: f.base, e: coef(-f.e.n, f.e.d) });
        return { c: cDiv(a.c, b.c), fs: fs.filter((f) => f.e.n !== 0) };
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
              return { c: ONE, fs: [{ base: inner.fs[0]!.base, e: cMul(inner.fs[0]!.e, eb) }] };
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
      return { c: ONE, fs: [{ base: s, e: ONE }] };
    }
  }
}

function factorNode(f: Factor): Node {
  const abs = coef(Math.abs(f.e.n), f.e.d);
  if (abs.n === 1 && abs.d === 1) return f.base;
  return mkBin('^', f.base, abs.d === 1 ? mkNum(abs.n) : mkBin('/', mkNum(abs.n), mkNum(abs.d)));
}

function chain(op: '*', list: Node[]): Node {
  let r = list[0]!;
  for (let i = 1; i < list.length; i++) r = mkBin(op, r, list[i]!);
  return r;
}

/** Arma el nodo de un producto; con `signed` el signo negativo entra en el primer factor del numerador. */
function buildProd(p: Prod, signed: boolean): Node {
  if (p.c.n === 0) return mkNum(0);
  const neg = p.c.n < 0;
  const cn = Math.abs(p.c.n);
  const numF = p.fs.filter((f) => f.e.n > 0).map(factorNode);
  const denF = p.fs.filter((f) => f.e.n < 0).map(factorNode);
  const numList: Node[] = [];
  if (cn !== 1 || numF.length === 0) numList.push(mkNum(cn));
  numList.push(...numF);
  const denList: Node[] = [];
  if (p.c.d !== 1) denList.push(mkNum(p.c.d));
  denList.push(...denF);
  if (neg && signed) numList[0] = mkNeg(numList[0]!);
  const numer = chain('*', numList);
  return denList.length === 0 ? numer : mkBin('/', numer, chain('*', denList));
}

/* ------------------------------------------------------------------ */
/*  Sumas                                                               */
/* ------------------------------------------------------------------ */

const isSum = (n: Node): boolean => n.k === 'bin' && (n.op === '+' || n.op === '-');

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
  const list = cst && cst.c.n !== 0 ? [...nonConst, cst] : nonConst;
  if (list.length === 0) return mkNum(0);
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
  return simp(d(node, v));
}

// Re-exportes útiles para otros módulos
export { hasVars, mkVar, mkConst };
