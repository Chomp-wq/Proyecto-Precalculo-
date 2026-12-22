/** Límites que rompen los métodos directos y derivadas de funciones que crecen muy rápido. */
import { describe, expect, it } from 'vitest';
import { nDeriv, nLimit } from '@/core/math';

const lim = (f: (x: number) => number, at: number): number => nLimit(f, at);

describe('límites con cancelación fuerte', () => {
  it.each<[string, (x: number) => number, number]>([
    ['(sen(-3x)+3x)/(ln(1+x)-x+x²/2)', (x) => (Math.sin(-3 * x) + 3 * x) / (Math.log(1 + x) - x + (x * x) / 2), 13.5],
    ['(e^x-1-x-x²/2)/(arctan(-x)+x)', (x) => (Math.exp(x) - 1 - x - (x * x) / 2) / (Math.atan(-x) + x), 0.5],
    ['(e^3x-1-3x)/(e^(-x/2)-1+x/2)', (x) => (Math.exp(3 * x) - 1 - 3 * x) / (Math.exp(-x / 2) - 1 + x / 2), 36],
    ['(ln(1+x)-x+x²/2)/(e^3x-e^-3x-6x)', (x) => (Math.log(1 + x) - x + (x * x) / 2) / (Math.exp(3 * x) - Math.exp(-3 * x) - 6 * x), 1 / 27],
    ['(e^x-1-x-x²/2)/(ln(1+x)-x)', (x) => (Math.exp(x) - 1 - x - (x * x) / 2) / (Math.log(1 + x) - x), 0],
    ['(x-sen x)/x³', (x) => (x - Math.sin(x)) / x ** 3, 1 / 6],
    ['(cos x-1+x²/2)/x⁴', (x) => (Math.cos(x) - 1 + (x * x) / 2) / x ** 4, 1 / 24],
    ['(tan x-sen x)/x³', (x) => (Math.tan(x) - Math.sin(x)) / x ** 3, 1 / 2],
  ])('%s', (_, f, want) => expect(lim(f, 0)).toBeCloseTo(want, 5));
});

describe('límites en infinito con convergencia lenta', () => {
  it.each<[string, (x: number) => number, number]>([
    ['√n/(√n+3)', (n) => Math.sqrt(n) / (Math.sqrt(n) + 3), 1],
    ['1/ln(n+1)', (n) => 1 / Math.log(n + 1), 0],
    ['ln n/(ln n+5)', (n) => Math.log(n) / (Math.log(n) + 5), 1],
    ['∛n/(2∛n+1)', (n) => Math.cbrt(n) / (2 * Math.cbrt(n) + 1), 0.5],
    ['n^(3/n)/2', (n) => n ** (3 / n) / 2, 0.5],
    ['√(n²+3n)-n', (n) => Math.sqrt(n * n + 3 * n) - n, 1.5],
    ['ln n/√n', (n) => Math.log(n) / Math.sqrt(n), 0],
    ['(1+2/n)^n', (n) => (1 + 2 / n) ** n, Math.exp(2)],
  ])('%s', (_, f, want) => expect(lim(f, Infinity)).toBeCloseTo(want, 5));
});

describe('lo que no tiene límite finito sigue sin tenerlo', () => {
  it.each<[string, (x: number) => number, number]>([
    ['sen(1/x)', (x) => Math.sin(1 / x), 0],
    ['|x|/x', (x) => Math.abs(x) / x, 0],
    ['sen(ln|x|)', (x) => Math.sin(Math.log(Math.abs(x))), 0],
    ['cos x en ∞', (x) => Math.cos(x), Infinity],
    ['sen(ln x) en ∞', (x) => Math.sin(Math.log(x)), Infinity],
    ['x sen x en ∞', (x) => x * Math.sin(x), Infinity],
    ['e^(1/x)', (x) => Math.exp(1 / x), 0],
    ['1/x', (x) => 1 / x, 0],
  ])('%s', (_, f, at) => expect(lim(f, at)).toBeNaN());
  it.each<[string, (x: number) => number, number]>([
    ['ln n', (n) => Math.log(n), Infinity],
    ['√n', (n) => Math.sqrt(n), Infinity],
    ['1/x²', (x) => 1 / (x * x), 0],
  ])('%s → ∞', (_, f, at) => expect(lim(f, at)).toBe(Infinity));
  it('ln(ln n) crece sin cota: nunca se inventa un límite finito', () => {
    expect(Number.isFinite(lim((n) => Math.log(Math.log(n)), Infinity))).toBe(false);
  });
});

describe('derivada numérica', () => {
  it('función que crece rapidísimo: e^(t⁴+4t)', () => {
    const f = (t: number): number => Math.exp((t ** 3 + 4) * t);
    for (const t of [-4.5635, -3.2, 2.7, 4.1]) {
      const want = (4 * t ** 3 + 4) * f(t);
      expect(Math.abs(nDeriv(f, t) / want - 1)).toBeLessThan(1e-5);
    }
  });
  it('valor enorme con pendiente pequeña: no confunde el redondeo con derivada cero', () => {
    expect(nDeriv((x) => 1e9 + x, 1)).toBeCloseTo(1, 4);
    expect(nDeriv((x) => 1e6 + 3 * x * x, 2)).toBeCloseTo(12, 5);
  });
  it('órdenes 2 y 3', () => {
    expect(nDeriv(Math.sin, 1, 2)).toBeCloseTo(-Math.sin(1), 6);
    expect(nDeriv(Math.exp, 0.5, 3)).toBeCloseTo(Math.exp(0.5), 4);
  });
});
