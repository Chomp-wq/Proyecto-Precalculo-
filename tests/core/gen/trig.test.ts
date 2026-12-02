import { describe, expect, it } from 'vitest';
import { degToPiFrac, Frac, SPECIAL_ANGLES, trigExact } from '../../../src/core/gen';
import type { TrigFn } from '../../../src/core/gen';
import { close, evalExpr, evalLatex } from './helpers';

describe('trigExact', () => {
  it('valores conocidos', () => {
    expect(trigExact('sin', 1, 3)).toMatchObject({ defined: true, latex: '\\frac{\\sqrt{3}}{2}', expr: 'sqrt(3)/2' });
    expect(trigExact('cos', 1, 3)).toMatchObject({ latex: '\\frac{1}{2}', expr: '1/2' });
    expect(trigExact('sin', 1, 4)).toMatchObject({ latex: '\\frac{\\sqrt{2}}{2}', expr: 'sqrt(2)/2' });
    expect(trigExact('cos', 5, 6)).toMatchObject({ latex: '-\\frac{\\sqrt{3}}{2}', expr: '-sqrt(3)/2' });
    expect(trigExact('tan', 1, 6)).toMatchObject({ latex: '\\frac{\\sqrt{3}}{3}', expr: 'sqrt(3)/3' });
    expect(trigExact('tan', 1, 3)).toMatchObject({ latex: '\\sqrt{3}', expr: 'sqrt(3)' });
    expect(trigExact('tan', 1, 4)).toMatchObject({ latex: '1', expr: '1' });
    expect(trigExact('tan', 3, 4)).toMatchObject({ latex: '-1', expr: '-1' });
    expect(trigExact('sec', 1, 4)).toMatchObject({ latex: '\\sqrt{2}', expr: 'sqrt(2)' });
    expect(trigExact('csc', 1, 6)).toMatchObject({ latex: '2', expr: '2' });
    expect(trigExact('csc', 1, 3)).toMatchObject({ latex: '\\frac{2\\sqrt{3}}{3}', expr: '2sqrt(3)/3' });
    expect(trigExact('sec', 1, 3)).toMatchObject({ latex: '2', expr: '2' });
    expect(trigExact('cot', 1, 6)).toMatchObject({ latex: '\\sqrt{3}', expr: 'sqrt(3)' });
    expect(trigExact('cot', 1, 3)).toMatchObject({ latex: '\\frac{\\sqrt{3}}{3}', expr: 'sqrt(3)/3' });
    expect(trigExact('sin', 3, 2)).toMatchObject({ latex: '-1', expr: '-1', value: -1 });
    expect(trigExact('cos', 1, 1)).toMatchObject({ latex: '-1', expr: '-1' });
    expect(trigExact('sin', 0, 1)).toMatchObject({ latex: '0', expr: '0', value: 0 });
    expect(trigExact('cos', 1, 2)).toMatchObject({ latex: '0', expr: '0' });
    expect(trigExact('sin', 7, 6)).toMatchObject({ latex: '-\\frac{1}{2}', expr: '-1/2' });
    expect(trigExact('tan', 7, 6).expr).toBe('sqrt(3)/3');
    expect(trigExact('tan', 5, 3).expr).toBe('-sqrt(3)');
  });

  it('no definidas', () => {
    for (const [fn, n, d] of [['tan', 1, 2], ['tan', 3, 2], ['sec', 1, 2], ['cot', 0, 1], ['cot', 1, 1], ['csc', 0, 1], ['csc', 2, 1]] as [TrigFn, number, number][]) {
      const r = trigExact(fn, n, d);
      expect(r.defined, `${fn}(${n}π/${d})`).toBe(false);
      expect(Number.isNaN(r.value)).toBe(true);
      expect(r.expr).toBe('dne');
    }
  });

  it('reduce ángulos fuera de [0, 2π) y fracciones sin reducir', () => {
    expect(trigExact('sin', 13, 6).expr).toBe('1/2');
    expect(trigExact('sin', -1, 6).expr).toBe('-1/2');
    expect(trigExact('cos', 2, 4).expr).toBe('0');
    expect(trigExact('sin', 2, 6).expr).toBe(trigExact('sin', 1, 3).expr);
    expect(trigExact('cos', -2, 1).expr).toBe('1');
  });

  it('ángulos no especiales lanzan Error', () => {
    expect(() => trigExact('sin', 1, 5)).toThrow();
    expect(() => trigExact('sin', 1, 12)).toThrow();
    expect(() => trigExact('sin', 1, 8)).toThrow();
  });

  it('propiedad: latex, expr y value coinciden con Math.* en todos los ángulos especiales', () => {
    const fns: TrigFn[] = ['sin', 'cos', 'tan', 'cot', 'sec', 'csc'];
    const truth = (fn: TrigFn, t: number) => {
      switch (fn) {
        case 'sin': return Math.sin(t);
        case 'cos': return Math.cos(t);
        case 'tan': return Math.tan(t);
        case 'cot': return 1 / Math.tan(t);
        case 'sec': return 1 / Math.cos(t);
        default: return 1 / Math.sin(t);
      }
    };
    for (let k = -30; k <= 30; k++) {
      for (const d of [1, 2, 3, 4, 6]) {
        const t = (k * Math.PI) / d;
        for (const fn of fns) {
          const r = trigExact(fn, k, d);
          const v = truth(fn, t);
          if (!r.defined) {
            // el valor real explota (|v| enorme) o es muy grande por redondeo
            expect(Math.abs(v)).toBeGreaterThan(1e10);
            continue;
          }
          expect(Math.abs(v), `${fn}(${k}π/${d})`).toBeLessThan(1e10);
          expect(close(r.value, v, 1e-9), `${fn}(${k}π/${d}) value`).toBe(true);
          expect(close(evalExpr(r.expr), v, 1e-9), `${fn}(${k}π/${d}) expr ${r.expr}`).toBe(true);
          expect(close(evalLatex(r.latex), v, 1e-9), `${fn}(${k}π/${d}) latex ${r.latex}`).toBe(true);
        }
      }
    }
  });

  it('identidad pitagórica sobre SPECIAL_ANGLES', () => {
    for (const a of SPECIAL_ANGLES) {
      const s = trigExact('sin', a.n, a.d).value;
      const c = trigExact('cos', a.n, a.d).value;
      expect(s * s + c * c).toBeCloseTo(1, 12);
    }
  });
});

describe('SPECIAL_ANGLES / degToPiFrac', () => {
  it('lista completa y ordenada en [0, 2π)', () => {
    expect(SPECIAL_ANGLES).toHaveLength(16);
    expect(SPECIAL_ANGLES.map((a) => a.deg)).toEqual([0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330]);
    expect(SPECIAL_ANGLES[0]).toEqual({ n: 0, d: 1, deg: 0 });
    expect(SPECIAL_ANGLES[1]).toEqual({ n: 1, d: 6, deg: 30 });
    expect(SPECIAL_ANGLES[8]).toEqual({ n: 1, d: 1, deg: 180 });
    expect(SPECIAL_ANGLES[15]).toEqual({ n: 11, d: 6, deg: 330 });
    for (const a of SPECIAL_ANGLES) {
      expect(close((a.n / a.d) * 180, a.deg)).toBe(true);
      expect([1, 2, 3, 4, 6]).toContain(a.d);
    }
  });

  it('degToPiFrac', () => {
    expect(degToPiFrac(150).toExpr()).toBe('5/6');
    expect(degToPiFrac(180).toExpr()).toBe('1');
    expect(degToPiFrac(0).toExpr()).toBe('0');
    expect(degToPiFrac(-45).toExpr()).toBe('-1/4');
    expect(degToPiFrac(360).toExpr()).toBe('2');
    expect(degToPiFrac(22.5).toExpr()).toBe('1/8');
    expect(degToPiFrac(Frac.of(1, 2)).toExpr()).toBe('1/360');
  });
});
