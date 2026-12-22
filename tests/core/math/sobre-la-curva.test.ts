import { describe, expect, it } from 'vitest';
import { ans } from '@/content/kit';
import { checkAnswer } from '@/core/math';
import type { AnswerSpec } from '@/core/types';

const V = (spec: AnswerSpec, a: string): string => checkAnswer(spec, a).verdict;

describe('derivación implícita: igualdad sobre la curva', () => {
  it('hipérbola xy = 5', () => {
    const s = ans.implicit('-y/x', 'x*y - 5');
    for (const a of ['-y/x', '-5/x^2', '-y^2/5', '-(y^2)/(x*y)']) expect(V(s, a), a).toBe('correct');
    for (const a of ['y/x', '5/x^2', '-x/y', '-5/x', '-5/y^2', '-y/x + 1']) expect(V(s, a), a).toBe('incorrect');
    // Sin la relación, la forma despejada no se puede reconocer.
    expect(V(ans.expr('-y/x', { vars: ['x', 'y'] }), '-5/x^2')).toBe('incorrect');
  });
  it('círculo: y″ se puede simplificar con la ecuación', () => {
    const s = ans.implicit('-(y^2 + x^2)/y^3', 'x^2 + y^2 - 25');
    for (const a of ['-25/y^3', '-(x^2+y^2)/y^3', '-1/y - x^2/y^3']) expect(V(s, a), a).toBe('correct');
    for (const a of ['25/y^3', '-25/x^3', '-5/y^3', '-25/y^2']) expect(V(s, a), a).toBe('incorrect');
    // Una sola rama no basta: sqrt(25 - x^2) solo vale para y > 0.
    expect(V(ans.implicit('-x/y', 'x^2 + y^2 - 25'), '-x/sqrt(25 - x^2)')).toBe('incorrect');
  });
  it('curvas trascendentes, con dominio', () => {
    const s = ans.implicit('-y/(x + 1/e^(x*y))', 'e^(x*y) + y - 2', { domain: { x: [-2, 2], y: [-2, 4] } });
    expect(V(s, '-y*e^(x*y)/(x*e^(x*y) + 1)')).toBe('correct');
    expect(V(s, '-y*(2 - y)/(x*(2 - y) + 1)')).toBe('correct');
    expect(V(s, '-y*(2 - y)/(x*(2 - y) - 1)')).toBe('incorrect');
  });
  it('superficies: ∂z/∂x', () => {
    const s = ans.implicit('-x/z', 'x^2 + y^2 + z^2 - 9', { solveFor: 'z', vars: ['x', 'y', 'z'] });
    expect(V(s, '-x/z')).toBe('correct');
    expect(V(s, '-x*z/(9 - x^2 - y^2)')).toBe('correct');
    expect(V(s, '-y/z')).toBe('incorrect');
  });
  it('ante la duda no acepta', () => {
    expect(V(ans.implicit('-x/y', 'x^2 + y^2 + 1'), '-5*x/y')).toBe('incorrect'); // curva vacía
    expect(V(ans.implicit('-y/x', 'x*y - 5'), '-w/x')).not.toBe('correct');
  });
  it('es rápida', () => {
    const s = ans.implicit('-x/z', 'x^2 + y^2 + z^2 - 9', { solveFor: 'z', vars: ['x', 'y', 'z'] });
    // La mejor de cinco respuestas: así no depende de lo ocupada que esté la máquina.
    const times = [0, 1, 2, 3, 4].map((i) => {
      const t = performance.now();
      checkAnswer(s, `-y/z + ${i}`);
      return performance.now() - t;
    });
    expect(Math.min(...times)).toBeLessThan(150);
  });
});
