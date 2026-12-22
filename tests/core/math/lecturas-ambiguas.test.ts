import { describe, expect, it } from 'vitest';
import { checkAnswer } from '@/core/math';
import type { AnswerSpec, StudentAnswer } from '@/core/types';

const expr = (e: string, extra: object = {}): AnswerSpec => ({ kind: 'expr', expr: e, ...extra }) as AnswerSpec;
const V = (spec: AnswerSpec, a: StudentAnswer): string => checkAnswer(spec, a).verdict;

describe('lecturas ambiguas: casi, con aviso de paréntesis', () => {
  it('exponente fraccionario sin paréntesis', () => {
    const r = checkAnswer(expr('x^(1/2)'), 'x^1/2');
    expect(r.verdict).toBe('almost');
    expect(r.message).toMatch(/paréntesis/);
    expect(r.message).toMatch(/\$\\frac\{/);
    expect(r.message).not.toMatch(/x\^\{\\frac/);
    expect(V(expr('sqrt(x)'), 'x^1/2')).toBe('almost');
    expect(V(expr('x^(2/3)'), 'x^2/3')).toBe('almost');
  });
  it('e^2x, x^n+1', () => {
    expect(V(expr('e^(2x)'), 'e^2x')).toBe('almost');
    expect(V(expr('x^(n+1)'), 'x^n+1')).toBe('almost');
    expect(V(expr('e^(x+1)'), 'e^x+1')).toBe('almost');
  });
  it('1/2x, a/b+c, sen(x)/2x', () => {
    expect(V(expr('1/(2x)'), '1/2x')).toBe('almost');
    expect(V(expr('a/(b+c)'), 'a/b+c')).toBe('almost');
    expect(V(expr('sin(x)/(2x)'), 'sen(x)/2x')).toBe('almost');
  });
  it('numerador y denominador sin paréntesis', () => {
    expect(V(expr('(x+1)/(x-2)'), 'x+1/x-2')).toBe('almost');
    expect(V(expr('(x+1)/(x-2)'), 'x+1/(x-2)')).toBe('almost');
    expect(V(expr('(x+1)/x'), 'x+1/x')).toBe('almost');
    expect(V(expr('(x^2+3x)/(2x-5)'), 'x^2+3x/2x-5')).toBe('almost');
    expect(V({ kind: 'equation', lhs: 'y', rhs: '(x+1)/(x-2)', mode: 'explicit' } as AnswerSpec, 'y = x+1/x-2')).toBe('almost');
    // El resultado correcto no cambia, y lo que está mal de verdad sigue mal.
    expect(V(expr('x+1/x'), 'x+1/x')).toBe('correct');
    expect(V(expr('x+1/x'), '(x+1)/x')).toBe('incorrect');
    expect(V(expr('(x+1)/(x-2)'), 'x-1/x-2')).toBe('incorrect');
    expect(V(expr('(x+1)/(x-2)'), 'x+1/x+2')).toBe('incorrect');
  });
  it('number, set, tuple, equation', () => {
    expect(V({ kind: 'tuple', values: ['x^(1/2)', '1'] } as AnswerSpec, ['x^1/2', '1'])).toBe('almost');
    expect(V({ kind: 'equation', lhs: 'y', rhs: '1/(2x)', mode: 'explicit' } as AnswerSpec, 'y=1/2x')).toBe('almost');
  });
  it('sin falsos positivos', () => {
    expect(V(expr('x^2'), 'x^1/2')).toBe('incorrect');
    expect(V(expr('x^(1/2)'), 'x^(1/2)')).toBe('correct');
    expect(V(expr('x/2'), '1/2x')).toBe('correct');
    expect(V(expr('1/(2x)'), '1/x')).toBe('incorrect');
    expect(V(expr('x^(1/2)+1'), 'x^1/3')).toBe('incorrect');
    expect(V(expr('(x+1)/(x-1)'), '(x+1)/x-1')).toBe('almost');
    expect(V(expr('(x+1)/(x-1)'), '(x+1)/x+1')).toBe('incorrect');
  });
});
