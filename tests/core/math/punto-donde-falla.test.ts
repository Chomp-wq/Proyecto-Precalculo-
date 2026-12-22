import { describe, expect, it } from 'vitest';
import { checkAnswer, checkProblem } from '@/core/math';
import type { AnswerSpec } from '@/core/types';

const p = (answer: AnswerSpec) => ({ answer });

describe('en práctica, una expresión incorrecta dice en qué punto no coincide', () => {
  const spec: AnswerSpec = { kind: 'expr', expr: 'x^2+1' };
  it('con un entero pequeño y sin revelar el valor esperado', () => {
    const r = checkProblem(p(spec), '3x+1');
    expect(r).toMatchObject({ verdict: 'incorrect', message: 'Con $x = 2$ tu expresión vale $7$, y debería dar otro valor.' });
    // Las evaluaciones usan checkAnswer: ahí no cambia nada.
    expect(checkAnswer(spec, '3x+1').message).not.toContain('Con');
  });
  it('respeta el dominio y varias variables', () => {
    const r = checkProblem(p({ kind: 'expr', expr: 'sqrt(x-5)', domain: { x: [5, 20] } }), 'x^3-x');
    expect(r.message).toContain('Con $x = 5$');
    expect(checkProblem(p({ kind: 'expr', expr: 'x*y+1' }), 'x^2+y^2').message).toContain(String.raw`x = 2,\ y = 3$ tu expresión vale $13$`);
  });
  it('en varias partes señala la parte', () => {
    const answer: AnswerSpec = { kind: 'multi', parts: [{ label: 'a', answer: { kind: 'expr', expr: 'x' } }, { label: 'b', answer: spec }] };
    expect(checkProblem(p(answer), ['x', '3x+1']).message).toContain('Parte 2: Con $x = 2$');
  });
  it('no se usa con + C ni cuando hay un diagnóstico mejor', () => {
    expect(checkProblem(p({ kind: 'expr', expr: 'x^2', plusC: true }), 'x^3+C').message ?? '').not.toContain('Con $');
    expect(checkProblem(p(spec), '-x^2-1').message).not.toContain('Con $');
    expect(checkProblem({ answer: spec, traps: [{ answer: '3x+1', message: 'Del autor' }] }, '3x+1').message).toBe('Del autor');
  });
});
