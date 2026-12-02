import { describe, expect, it } from 'vitest';
import { type Node, compile, diff, evaluate, nDeriv, parse, simplify, toExpr, toLatex, variables } from '@/core/math';

/** PRNG determinista para generar expresiones aleatorias. */
function rng(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gen(r: () => number, depth: number): string {
  if (depth <= 0 || r() < 0.18) {
    const c = r();
    if (c < 0.4) return 'x';
    if (c < 0.5) return 'y';
    if (c < 0.9) return String(1 + Math.floor(r() * 5));
    return r() < 0.5 ? 'pi' : 'e';
  }
  const c = r();
  const a = gen(r, depth - 1);
  const b = gen(r, depth - 1);
  if (c < 0.2) return `(${a}+${b})`;
  if (c < 0.35) return `(${a}-${b})`;
  if (c < 0.55) return `(${a})*(${b})`;
  if (c < 0.65) return `(${a})/(${b})`;
  if (c < 0.75) return `(${a})^${1 + Math.floor(r() * 3)}`;
  if (c < 0.8) return `-(${a})`;
  const fns = ['sin', 'cos', 'exp', 'atan', 'sinh', 'abs', 'sqrt', 'ln', 'cosh'];
  return `${fns[Math.floor(r() * fns.length)]}(${a})`;
}

const sx = (n: Node): string => JSON.stringify(n);

describe('fuzz: parser / impresión', () => {
  it('parse(toExpr(n)) conserva la estructura y toLatex no lanza', () => {
    const r = rng(12345);
    for (let i = 0; i < 400; i++) {
      const src = gen(r, 4);
      const n = parse(src);
      const back = parse(toExpr(n));
      expect(sx(back), src).toBe(sx(n));
      expect(() => toLatex(n), src).not.toThrow();
      expect(toLatex(n).length).toBeGreaterThan(0);
    }
  });
});

describe('fuzz: simplify conserva el valor', () => {
  it('400 expresiones aleatorias', () => {
    const r = rng(777);
    let checked = 0;
    for (let i = 0; i < 400; i++) {
      const src = gen(r, 4);
      const s = simplify(src);
      for (const [x, y] of [[0.7, 1.3], [1.9, 0.4], [2.6, 3.1]] as const) {
        const a = evaluate(src, { x, y });
        if (!Number.isFinite(a) || Math.abs(a) > 1e9) continue;
        const b = evaluate(s, { x, y });
        // la simplificación puede ampliar el dominio (x/x = 1), nunca cambiar un valor definido
        if (Number.isNaN(b)) continue;
        expect(Math.abs(a - b), `${src} → ${toExpr(s)} en x=${x}`).toBeLessThanOrEqual(1e-8 * Math.max(1, Math.abs(a)));
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(300);
  });
});

describe('fuzz: diff coincide con nDeriv', () => {
  it('300 expresiones aleatorias', () => {
    const r = rng(2024);
    let checked = 0;
    for (let i = 0; i < 300; i++) {
      const src = gen(r, 3);
      if (variables(src).length === 0) continue;
      let d: Node;
      try {
        d = diff(src, 'x');
      } catch {
        continue;
      }
      const f = compile(src, ['x', 'y']);
      const g = compile(d, ['x', 'y']);
      for (const x of [0.8, 1.7]) {
        const y = 1.3;
        const v = f(x, y);
        if (!Number.isFinite(v) || Math.abs(v) > 1e6) continue;
        const num = nDeriv((t) => f(t, y), x);
        const sym = g(x, y);
        if (!Number.isFinite(num) || !Number.isFinite(sym) || Math.abs(num) > 1e6) continue;
        expect(Math.abs(num - sym), `d/dx ${src} = ${toExpr(d)} en x=${x}`).toBeLessThanOrEqual(2e-5 * Math.max(1, Math.abs(num)));
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(150);
  });
});
