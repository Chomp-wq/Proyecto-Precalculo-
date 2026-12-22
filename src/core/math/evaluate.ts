import { type FnName, type Node, walk } from './ast';
import { type ParseOpts, toNode } from './parser';

/* ------------------------------------------------------------------ */
/*  Aritmética real                                                     */
/* ------------------------------------------------------------------ */

/** Potencia real: raíces impares de negativos con exponente racional p/q (q impar) son reales. */
export function realPow(a: number, b: number): number {
  if (Number.isNaN(a) || Number.isNaN(b)) return NaN;
  if (a === 0) {
    if (b === 0) return NaN;
    if (b < 0) return NaN;
    return 0;
  }
  if (a < 0 && Number.isFinite(b) && !Number.isInteger(b)) {
    for (let q = 3; q <= 99; q += 2) {
      const p = b * q;
      if (Math.abs(p - Math.round(p)) <= 1e-9 * Math.max(1, Math.abs(p))) {
        const pr = Math.round(p);
        const mag = Math.pow(-a, pr / q);
        return pr % 2 === 0 ? mag : -mag;
      }
    }
    return NaN;
  }
  return Math.pow(a, b);
}

const FACT_TABLE: number[] = (() => {
  const t = [1];
  for (let i = 1; i <= 170; i++) t.push(t[i - 1]! * i);
  return t;
})();

function factorial(x: number): number {
  if (!Number.isInteger(x) || x < 0 || x > 170) return NaN;
  return FACT_TABLE[x]!;
}

const clamp1 = (x: number): number => (Math.abs(x) > 1 && Math.abs(x) < 1 + 1e-12 ? Math.sign(x) : x);

/** Aplica una función de nombre canónico a argumentos reales. */
export function applyFn(fn: FnName, x: number, y?: number): number {
  switch (fn) {
    case 'sin': return Math.sin(x);
    case 'cos': return Math.cos(x);
    case 'tan': return Math.tan(x);
    case 'cot': { const s = Math.sin(x); return s === 0 ? NaN : Math.cos(x) / s; }
    case 'sec': { const c = Math.cos(x); return c === 0 ? NaN : 1 / c; }
    case 'csc': { const s = Math.sin(x); return s === 0 ? NaN : 1 / s; }
    case 'asin': { const v = clamp1(x); return Math.abs(v) > 1 ? NaN : Math.asin(v); }
    case 'acos': { const v = clamp1(x); return Math.abs(v) > 1 ? NaN : Math.acos(v); }
    case 'atan': return Math.atan(x);
    case 'acot': return Math.PI / 2 - Math.atan(x);
    case 'asec': { if (x === 0) return NaN; const v = clamp1(1 / x); return Math.abs(v) > 1 ? NaN : Math.acos(v); }
    case 'acsc': { if (x === 0) return NaN; const v = clamp1(1 / x); return Math.abs(v) > 1 ? NaN : Math.asin(v); }
    case 'sinh': return Math.sinh(x);
    case 'cosh': return Math.cosh(x);
    case 'tanh': return Math.tanh(x);
    case 'asinh': return Math.asinh(x);
    case 'acosh': return x < 1 - 1e-12 ? NaN : Math.acosh(Math.max(1, x));
    case 'atanh': return Math.abs(x) >= 1 ? NaN : Math.atanh(x);
    case 'exp': return Math.exp(x);
    case 'ln': return x > 0 ? Math.log(x) : NaN;
    case 'log': return x > 0 ? Math.log10(x) : NaN;
    case 'logb': {
      const b = x;
      const v = y as number;
      if (!(b > 0) || b === 1 || !(v > 0)) return NaN;
      return Math.log(v) / Math.log(b);
    }
    case 'sqrt': return x < 0 ? NaN : Math.sqrt(x);
    case 'cbrt': return Math.cbrt(x);
    case 'root': {
      const n = x;
      const v = y as number;
      if (n === 0 || Number.isNaN(n) || Number.isNaN(v)) return NaN;
      return realPow(v, 1 / n) * (v < 0 && Number.isInteger(n) && n % 2 === 0 ? NaN : 1);
    }
    case 'abs': return Math.abs(x);
    case 'floor': return Math.floor(x);
    case 'sign': return Math.sign(x);
  }
}

function constValue(name: 'pi' | 'e' | 'inf' | 'i'): number {
  switch (name) {
    case 'pi': return Math.PI;
    case 'e': return Math.E;
    case 'inf': return Infinity;
    case 'i': return NaN;
  }
}

export function evalReal(n: Node, scope: Record<string, number>): number {
  switch (n.k) {
    case 'num': return n.v;
    case 'var': { const v = scope[n.name]; return typeof v === 'number' ? v : NaN; }
    case 'const': return constValue(n.name);
    case 'neg': return -evalReal(n.a, scope);
    case 'fact': return factorial(evalReal(n.a, scope));
    case 'bin': {
      const a = evalReal(n.a, scope);
      const b = evalReal(n.b, scope);
      switch (n.op) {
        case '+': return a + b;
        case '-': return a - b;
        case '*': return a * b;
        case '/': return b === 0 ? NaN : a / b;
        case '^': return realPow(a, b);
      }
    }
    // eslint-disable-next-line no-fallthrough
    case 'call': {
      const x = evalReal(n.args[0]!, scope);
      const y = n.args.length > 1 ? evalReal(n.args[1]!, scope) : undefined;
      return applyFn(n.fn, x, y);
    }
  }
}

/** Evalúa (reales). `NaN` si no está definida o el resultado no es real. */
export function evaluate(expr: string | Node, scope: Record<string, number> = {}): number {
  return evalReal(toNode(expr), scope);
}

type Fn = (v: number[]) => number;

function comp(n: Node, idx: Map<string, number>): Fn {
  switch (n.k) {
    case 'num': { const c = n.v; return () => c; }
    case 'var': {
      const i = idx.get(n.name);
      if (i === undefined) return () => NaN;
      return (v) => v[i] ?? NaN;
    }
    case 'const': { const c = constValue(n.name); return () => c; }
    case 'neg': { const a = comp(n.a, idx); return (v) => -a(v); }
    case 'fact': { const a = comp(n.a, idx); return (v) => factorial(a(v)); }
    case 'bin': {
      const a = comp(n.a, idx);
      const b = comp(n.b, idx);
      switch (n.op) {
        case '+': return (v) => a(v) + b(v);
        case '-': return (v) => a(v) - b(v);
        case '*': return (v) => a(v) * b(v);
        case '/': return (v) => { const d = b(v); return d === 0 ? NaN : a(v) / d; };
        case '^': return (v) => realPow(a(v), b(v));
      }
    }
    // eslint-disable-next-line no-fallthrough
    case 'call': {
      const fn = n.fn;
      const a = comp(n.args[0]!, idx);
      if (n.args.length > 1) {
        const b = comp(n.args[1]!, idx);
        return (v) => applyFn(fn, a(v), b(v));
      }
      switch (fn) {
        case 'sin': return (v) => Math.sin(a(v));
        case 'cos': return (v) => Math.cos(a(v));
        case 'exp': return (v) => Math.exp(a(v));
        case 'sqrt': return (v) => { const x = a(v); return x < 0 ? NaN : Math.sqrt(x); };
        default: return (v) => applyFn(fn, a(v));
      }
    }
  }
}

/** Compila una vez a un cierre rápido (sin re-parsear). Las variables que no estén en `vars` valen NaN. */
export function compile(expr: string | Node, vars: string[]): (...values: number[]) => number {
  const node = toNode(expr);
  const idx = new Map<string, number>();
  vars.forEach((v, i) => idx.set(v, i));
  const f = comp(node, idx);
  return (...values: number[]) => f(values);
}

/** Variables libres (ordenadas). */
export function variables(expr: string | Node, opts: ParseOpts = {}): string[] {
  const node = toNode(expr, opts);
  const set = new Set<string>();
  walk(node, (n) => { if (n.k === 'var') set.add(n.name); });
  return [...set].sort();
}

/* ------------------------------------------------------------------ */
/*  Complejos                                                           */
/* ------------------------------------------------------------------ */

export interface Complex { re: number; im: number }
const NAN_C: Complex = { re: NaN, im: NaN };
const cx = (re: number, im = 0): Complex => ({ re, im });
const isReal = (z: Complex): boolean => z.im === 0;

function cmul(a: Complex, b: Complex): Complex {
  return cx(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
}
function cdiv(a: Complex, b: Complex): Complex {
  const d = b.re * b.re + b.im * b.im;
  if (d === 0) return NAN_C;
  return cx((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
}
function cexp(z: Complex): Complex {
  const m = Math.exp(z.re);
  return cx(m * Math.cos(z.im), m * Math.sin(z.im));
}
function cln(z: Complex): Complex {
  const m = Math.hypot(z.re, z.im);
  if (m === 0) return NAN_C;
  return cx(Math.log(m), Math.atan2(z.im, z.re));
}
function csqrt(z: Complex): Complex {
  const m = Math.hypot(z.re, z.im);
  const re = Math.sqrt((m + z.re) / 2);
  const im = Math.sqrt(Math.max(0, (m - z.re) / 2));
  return cx(re, z.im < 0 ? -im : im);
}
function cpow(a: Complex, b: Complex): Complex {
  if (isReal(b) && Number.isInteger(b.re) && Math.abs(b.re) <= 64) {
    let e = Math.abs(b.re);
    let base = a;
    let r = cx(1);
    while (e > 0) {
      if (e & 1) r = cmul(r, base);
      base = cmul(base, base);
      e >>= 1;
    }
    return b.re < 0 ? cdiv(cx(1), r) : r;
  }
  if (a.re === 0 && a.im === 0) return b.re > 0 ? cx(0) : NAN_C;
  return cexp(cmul(b, cln(a)));
}

function cfn(fn: FnName, z: Complex, w?: Complex): Complex {
  switch (fn) {
    case 'sqrt': return csqrt(z);
    case 'exp': return cexp(z);
    case 'ln': return cln(z);
    case 'log': { const l = cln(z); return cx(l.re / Math.LN10, l.im / Math.LN10); }
    case 'abs': return cx(Math.hypot(z.re, z.im));
    case 'sin': return cx(Math.sin(z.re) * Math.cosh(z.im), Math.cos(z.re) * Math.sinh(z.im));
    case 'cos': return cx(Math.cos(z.re) * Math.cosh(z.im), -Math.sin(z.re) * Math.sinh(z.im));
    case 'tan': return cdiv(cfn('sin', z), cfn('cos', z));
    case 'sinh': return cx(Math.sinh(z.re) * Math.cos(z.im), Math.cosh(z.re) * Math.sin(z.im));
    case 'cosh': return cx(Math.cosh(z.re) * Math.cos(z.im), Math.sinh(z.re) * Math.sin(z.im));
    case 'cbrt': return cpow(z, cx(1 / 3));
    case 'logb': { const l = cln(w!); const b = cln(z); return cdiv(l, b); }
    case 'root': return cpow(w!, cdiv(cx(1), z));
    default:
      if (isReal(z) && (w === undefined || isReal(w))) {
        const r = applyFn(fn, z.re, w?.re);
        return Number.isNaN(r) ? NAN_C : cx(r);
      }
      return NAN_C;
  }
}

function evalComplex(n: Node, scope: Record<string, number>): Complex {
  switch (n.k) {
    case 'num': return cx(n.v);
    case 'var': {
      const v = scope[n.name];
      if (typeof v === 'number') return cx(v);
      if (n.name === 'i') return cx(0, 1);
      return NAN_C;
    }
    case 'const':
      return n.name === 'i' ? cx(0, 1) : cx(constValue(n.name));
    case 'neg': { const a = evalComplex(n.a, scope); return cx(-a.re, -a.im); }
    case 'fact': { const a = evalComplex(n.a, scope); return isReal(a) ? cx(factorial(a.re)) : NAN_C; }
    case 'bin': {
      const a = evalComplex(n.a, scope);
      const b = evalComplex(n.b, scope);
      switch (n.op) {
        case '+': return cx(a.re + b.re, a.im + b.im);
        case '-': return cx(a.re - b.re, a.im - b.im);
        case '*': return cmul(a, b);
        case '/': return cdiv(a, b);
        case '^': return cpow(a, b);
      }
    }
    // eslint-disable-next-line no-fallthrough
    case 'call': {
      const a = evalComplex(n.args[0]!, scope);
      const b = n.args.length > 1 ? evalComplex(n.args[1]!, scope) : undefined;
      return cfn(n.fn, a, b);
    }
  }
}

/** Evalúa con aritmética compleja. Si se pasa texto, `i` es la unidad imaginaria. */
export function evaluateComplex(expr: string | Node, scope: Record<string, number> = {}): Complex {
  const node = toNode(expr, { complex: true });
  return evalComplex(node, scope);
}
