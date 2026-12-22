import { describe, expect, it } from 'vitest';
import { checkAnswer, checkProblem, diagnoseWrong } from '@/core/math';
import { ans } from '@/content/kit';
import type { AnswerSpec, StudentAnswer } from '@/core/types';

const v = (spec: AnswerSpec, a: StudentAnswer): string => checkAnswer(spec, a).verdict;

describe('single-fraction-expanded', () => {
  const spec = ans.expr('(x^2 + 2x + 3)/(x - 1)^2', { form: 'single-fraction-expanded' });
  it('acepta numerador desarrollado y denominador factorizado o potencia', () => {
    expect(v(spec, '(x^2 + 2x + 3)/(x - 1)^2')).toBe('correct');
    expect(v(spec, '(x^2 + 2x + 3)/(x^2 - 2x + 1)')).toBe('correct');
  });
  it('detecta numerador sin desarrollar, términos semejantes y varias fracciones', () => {
    expect(v(spec, '(x(x + 2) + 3)/(x - 1)^2')).toBe('almost');
    expect(v(spec, '(x^2 + x + x + 3)/(x - 1)^2')).toBe('almost');
    expect(v(spec, 'x^2/(x-1)^2 + (2x+3)/(x-1)^2')).toBe('almost');
    expect(v(spec, '(x^2 + 2x + 4)/(x - 1)^2')).toBe('incorrect');
  });
  it('detecta factor común', () => {
    const s2 = ans.expr('(x + 1)/(x + 2)', { form: 'single-fraction-expanded' });
    expect(v(s2, '(x^2 + 2x + 1)/(x^2 + 3x + 2)')).toBe('almost');
  });
});

describe('upToConstant (potencial)', () => {
  const spec = ans.potential('x^2*y + sin(z)', { vars: ['x', 'y', 'z'] });
  it('acepta constante global, con o sin C', () => {
    expect(v(spec, 'x^2*y + sin(z)')).toBe('correct');
    expect(v(spec, 'x^2*y + sin(z) + 7')).toBe('correct');
    expect(v(spec, 'x^2*y + sin(z) + C')).toBe('correct');
    expect(v(spec, 'x^2 y + sen(z) - 3/2')).toBe('correct');
  });
  it('rechaza diferencias que dependen de alguna variable', () => {
    expect(v(spec, 'x^2*y + sin(z) + y')).toBe('incorrect');
    expect(v(spec, 'x^2*y + sin(z) + z')).toBe('incorrect');
    expect(v(spec, 'x^2*y')).toBe('incorrect');
    expect(v(spec, 'x^2*y + sin(z) + C*x')).toBe('incorrect');
  });
});

describe('EDO general', () => {
  const o1 = ans.odeGeneral('C*exp(2x)', 'y1 - 2y', 1);
  const o2 = ans.odeGeneral('C_1*exp(x) + C_2*exp(-x)', 'y2 - y', 2);
  it('primer orden', () => {
    expect(v(o1, 'C*e^(2x)')).toBe('correct');
    expect(v(o1, 'y = 5K e^(2x)')).toBe('correct');
    expect(v(o1, 'e^(2x)')).toBe('almost');
    expect(v(o1, 'C e^(3x)')).toBe('incorrect');
    expect(v(o1, 'C e^(2x) + 1')).toBe('incorrect');
  });
  it('segundo orden: dos constantes independientes', () => {
    expect(v(o2, 'C1 e^x + C2 e^(-x)')).toBe('correct');
    expect(v(o2, 'A cosh(x) + B sinh(x)')).toBe('correct');
    expect(v(o2, 'C_1 e^x')).toBe('almost');
    expect(v(o2, '(C_1 + C_2) e^x')).toBe('almost');
    expect(v(o2, 'C_1 e^x + C_2 e^(2x)')).toBe('incorrect');
  });
  it('EDO con coeficiente variable y dominio', () => {
    const s = ans.odeGeneral('C*x', 'x*y1 - y', 1);
    expect(v(s, 'C x')).toBe('correct');
    const t = ans.odeGeneral('C/x', 'x*y1 + y', 1, { domain: { x: [0.5, 4] } });
    expect(v(t, 'K/x')).toBe('correct');
    const u = ans.odeGeneral('ln(x) + C', 'x*y1 - 1', 1);
    expect(v(u, 'ln|x| + C')).toBe('correct');
  });
});

describe('tuple match', () => {
  it('parallel / same-direction', () => {
    const d = ans.direction([1, -2, 3]);
    expect(v(d, ['2', '-4', '6'])).toBe('correct');
    expect(v(d, ['-1', '2', '-3'])).toBe('correct');
    expect(v(d, ['1', '2', '3'])).toBe('incorrect');
    expect(v(d, ['0', '0', '0'])).toBe('incorrect');
    const s = ans.direction([1, -2, 3], { match: 'same-direction' });
    expect(v(s, ['3', '-6', '9'])).toBe('correct');
    expect(v(s, ['-1', '2', '-3'])).toBe('incorrect');
  });
  it('line', () => {
    const l = ans.lineParam(['1 + 2t', '-t', '3 + t']);
    expect(v(l, ['1 + 2t', '-t', '3 + t'])).toBe('correct');
    expect(v(l, ['3 + 4t', '-1 - 2t', '4 + 2t'])).toBe('correct'); // t -> 2t + 1
    expect(v(l, ['1 - 2t', 't', '3 - t'])).toBe('correct');
    expect(v(l, ['1 + 2t', '-t', '4 + t'])).toBe('incorrect');
    expect(v(l, ['2 + 2t', '-t', '3 + t'])).toBe('incorrect');
    expect(v(l, ['1 + 2t^2', '-t', '3 + t'])).toBe('incorrect');
  });
});

describe('ecuaciones implícitas por conjunto solución', () => {
  const t0 = performance.now();
  it('acepta equivalentes', () => {
    expect(v(ans.eq('x^2 + y^2', '9'), 'sqrt(x^2+y^2) = 3')).toBe('correct');
    expect(v(ans.eq('y', '2x'), 'y/x = 2')).toBe('correct');
    expect(v(ans.eq('y', '2x'), '(y - 2x)(x^2 + 1) = 0')).toBe('correct');
  });
  it('rechaza ensanchados', () => {
    expect(v(ans.eq('y', '2x'), '(y - 2x)(x - 1) = 0')).toBe('incorrect');
    expect(v(ans.eq('y', '2x'), '(y - 2x)(x - 1)^2 = 0')).toBe('incorrect');
    expect(v(ans.eq('x^2 + y^2', '9'), 'x^2 + y^2 = 4')).toBe('incorrect');
  });
  it('es rápido', () => {
    // La mejor de tres corridas: así no depende de lo ocupada que esté la máquina.
    const run = (): number => {
      const t = performance.now();
      checkAnswer(ans.eq('y', '2x'), '(y - 2x)(x - 1)^2 = 0');
      checkAnswer(ans.eq('x^2 + y^2', '9'), 'sqrt(x^2+y^2) = 3');
      return (performance.now() - t) / 2;
    };
    expect(Math.min(run(), run(), run())).toBeLessThan(30);
    void t0;
  });
});

describe('diagnóstico y trampas', () => {
  it('mensajes específicos', () => {
    expect(diagnoseWrong(ans.expr('x^2 + 3x'), '-x^2 - 3x')).toMatch(/signo/);
    expect(diagnoseWrong(ans.expr('x^2 + 3x'), '2x^2 + 6x')).toMatch(/factor/);
    expect(diagnoseWrong(ans.expr('x^2 + 3x'), 'x^2 + 3x + 4')).toMatch(/constante/);
    expect(diagnoseWrong(ans.expr('x + 1'), '1/(x+1)')).toMatch(/recíproco/);
    expect(diagnoseWrong(ans.expr('2x'), 'x^2')).toBeNull();
    expect(diagnoseWrong(ans.antiderivative('x^3/3'), 'x^2')).toMatch(/derivada/);
    expect(diagnoseWrong(ans.expr('2x'), 'x^2')).toBeNull();
    expect(diagnoseWrong(ans.expr('2x'), 'x^2', { derivative: true })).toMatch(/antiderivada/);
    expect(diagnoseWrong(ans.tuple([1, 2]), ['2', '1'])).toMatch(/intercambiaste/);
    expect(diagnoseWrong(ans.interval('(-inf, 2]'), '(2, inf)')).toMatch(/complemento/);
    expect(diagnoseWrong(ans.set([1, 2, 3]), '1, 2')).toMatch(/faltan/);
    expect(diagnoseWrong(ans.set([1, 2]), '1, 2, 3')).toMatch(/sobra/);
    expect(diagnoseWrong(ans.num(4), '0.25')).toMatch(/recíproco/);
    expect(diagnoseWrong(ans.expr('sin(x)'), 'sin(pi x/180)')).toMatch(/grados/);
  });
  it('checkProblem usa las trampas y conserva el veredicto', () => {
    const p = { answer: ans.num(12), traps: [{ answer: '7', message: 'Sumaste en lugar de multiplicar.' }] };
    expect(checkProblem(p, '7')).toMatchObject({ verdict: 'incorrect', message: 'Sumaste en lugar de multiplicar.' });
    expect(checkProblem(p, '12').verdict).toBe('correct');
    expect(checkProblem(p, '5').verdict).toBe('incorrect');
    const q = { answer: ans.expr('x^2 + 1'), traps: [{ answer: '2x', message: 'Derivaste.' }] };
    expect(checkProblem(q, '2*x')).toMatchObject({ message: 'Derivaste.' });
    const m = { answer: ans.interval('[1, 3)'), traps: [{ answer: '(1, 3]', message: 'Cierres al revés.' }] };
    expect(checkProblem(m, '(1,3]').message).toBe('Cierres al revés.');
  });
});
