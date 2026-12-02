import { describe, expect, it } from 'vitest';
import { createRng, Frac } from '../../../src/core/gen';

const F = Frac.of;

describe('Frac', () => {
  it('normaliza signo y reduce', () => {
    expect(F(6, -8).n).toBe(-3);
    expect(F(6, -8).d).toBe(4);
    expect(F(-6, -8).toExpr()).toBe('3/4');
    expect(F(0, -5).toExpr()).toBe('0');
    expect(Object.is(F(0, -5).n, 0)).toBe(true);
    expect(F(10, 5).isInt()).toBe(true);
    expect(() => F(1, 0)).toThrow();
    expect(() => F(0.5, 1)).toThrow(/Frac.from/);
  });

  it('from: números, textos y Frac', () => {
    expect(Frac.from('3/4').toExpr()).toBe('3/4');
    expect(Frac.from('-2').toExpr()).toBe('-2');
    expect(Frac.from(' -3 / 6 ').toExpr()).toBe('-1/2');
    expect(Frac.from(0.25).toExpr()).toBe('1/4');
    expect(Frac.from(-0.75).toExpr()).toBe('-3/4');
    expect(Frac.from('0.125').toExpr()).toBe('1/8');
    expect(Frac.from('1.5/3').toExpr()).toBe('1/2');
    expect(Frac.from(1 / 3).toExpr()).toBe('1/3');
    expect(Frac.from(0.1 + 0.2).toExpr()).toBe('3/10');
    expect(Frac.from(7).toExpr()).toBe('7');
    const f = F(1, 2);
    expect(Frac.from(f)).toBe(f);
    expect(Frac.from(1e-7).toExpr()).toBe('1/10000000');
    expect(() => Frac.from('abc')).toThrow();
    expect(() => Frac.from('1/2/3')).toThrow();
    expect(() => Frac.from('1/0')).toThrow();
    expect(() => Frac.from(NaN)).toThrow();
    expect(() => Frac.from(Infinity)).toThrow();
  });

  it('operaciones básicas', () => {
    expect(F(1, 2).add(F(1, 3)).toExpr()).toBe('5/6');
    expect(F(1, 2).add(F(-1, 2)).toExpr()).toBe('0');
    expect(F(1, 2).sub(F(1, 3)).toExpr()).toBe('1/6');
    expect(F(1, 2).sub(1).toExpr()).toBe('-1/2');
    expect(F(2, 3).mul(F(3, 4)).toExpr()).toBe('1/2');
    expect(F(-2, 3).mul(F(-3, 2)).toExpr()).toBe('1');
    expect(F(2, 3).mul(0).toExpr()).toBe('0');
    expect(F(1, 2).div(F(1, 4)).toExpr()).toBe('2');
    expect(F(1, 2).div(-2).toExpr()).toBe('-1/4');
    expect(F(3, 4).neg().toExpr()).toBe('-3/4');
    expect(F(-2, 3).inv().toExpr()).toBe('-3/2');
    expect(F(-3, 4).abs().toExpr()).toBe('3/4');
  });

  it('acepta números donde se espera Frac', () => {
    expect(F(1, 2).add(0.25).toExpr()).toBe('3/4');
    expect(F(1, 2).mul(4).toExpr()).toBe('2');
    expect(F(1, 2).equals(0.5)).toBe(true);
    expect(F(1, 2).cmp(0.75)).toBeLessThan(0);
  });

  it('división entre cero e inverso de cero lanzan Error', () => {
    expect(() => F(1, 2).div(0)).toThrow(/cero/);
    expect(() => F(1, 2).div(F(0))).toThrow();
    expect(() => F(0).inv()).toThrow();
    expect(() => F(0).pow(-1)).toThrow();
  });

  it('pow', () => {
    expect(F(2, 3).pow(2).toExpr()).toBe('4/9');
    expect(F(2, 3).pow(-2).toExpr()).toBe('9/4');
    expect(F(-2, 3).pow(3).toExpr()).toBe('-8/27');
    expect(F(5, 7).pow(0).toExpr()).toBe('1');
    expect(F(0).pow(0).toExpr()).toBe('1');
    expect(F(0).pow(3).toExpr()).toBe('0');
    expect(() => F(1, 2).pow(0.5)).toThrow();
  });

  it('sign / cmp / equals / isZero', () => {
    expect(F(-1, 2).sign()).toBe(-1);
    expect(F(0).sign()).toBe(0);
    expect(F(1, 2).sign()).toBe(1);
    expect(F(1, 3).cmp(F(1, 2))).toBe(-1);
    expect(F(1, 2).cmp(F(2, 4))).toBe(0);
    expect(F(-1, 2).cmp(F(-1, 3))).toBe(-1);
    expect(F(2, 4).equals(F(1, 2))).toBe(true);
    expect(F(1, 2).equals(F(1, 3))).toBe(false);
    expect(F(0).isZero()).toBe(true);
    expect(F(1, 2).isZero()).toBe(false);
  });

  it('toNumber / toLatex / toExpr', () => {
    expect(F(1, 4).toNumber()).toBe(0.25);
    expect(F(3, 4).toLatex()).toBe('\\frac{3}{4}');
    expect(F(-3, 4).toLatex()).toBe('-\\frac{3}{4}');
    expect(F(5).toLatex()).toBe('5');
    expect(F(-5).toLatex()).toBe('-5');
    expect(F(0).toLatex()).toBe('0');
    expect(F(3, 4).toExpr()).toBe('3/4');
    expect(F(-3, 4).toExpr()).toBe('-3/4');
    expect(F(5).toExpr()).toBe('5');
    expect(`${F(1, 2)}`).toBe('1/2');
  });

  it('detecta desborde en lugar de dar basura', () => {
    expect(() => F(2 ** 40).mul(F(2 ** 40))).toThrow(/desborde/);
  });

  it('propiedades aleatorias (200 casos)', () => {
    const r = createRng('frac-props');
    const rf = () => F(r.int(-20, 20), r.intNZ(-12, 12));
    for (let i = 0; i < 200; i++) {
      const a = rf();
      const b = rf();
      const c = rf();
      expect(a.add(b).toNumber()).toBeCloseTo(a.toNumber() + b.toNumber(), 9);
      expect(a.mul(b).toNumber()).toBeCloseTo(a.toNumber() * b.toNumber(), 9);
      expect(a.add(b).sub(b).equals(a)).toBe(true);
      expect(a.mul(b.add(c)).equals(a.mul(b).add(a.mul(c)))).toBe(true);
      if (!b.isZero()) expect(a.div(b).mul(b).equals(a)).toBe(true);
      expect(a.d).toBeGreaterThan(0);
    }
  });
});
