import { describe, expect, it } from 'vitest';
import { canonicalAnswer, checkAnswer, describeAnswer, isAnswerComplete } from '@/core/math';
import type { AnswerSpec, StudentAnswer } from '@/core/types';

const s: AnswerSpec[] = [
  // number
  { kind: 'number', value: 5 },
  { kind: 'number', value: -7 },
  { kind: 'number', value: 0 },
  { kind: 'number', value: 0.75 },
  { kind: 'number', value: 1 / 3 },
  { kind: 'number', value: 2 / 3, fraction: true },
  { kind: 'number', value: -7 / 12, fraction: true },
  { kind: 'number', value: 4, fraction: true },
  { kind: 'number', value: 22 / 7, fraction: true },
  { kind: 'number', value: 3.14159, tol: 0.01 },
  { kind: 'number', value: 1234.5678, tol: 0.001 },
  { kind: 'number', value: Math.sqrt(3) / 2, exact: 'sqrt(3)/2' },
  { kind: 'number', value: (5 * Math.PI) / 6, exact: '5pi/6' },
  { kind: 'number', value: Math.log(2) / 3, exact: 'ln(2)/3' },
  { kind: 'number', value: Math.sin(1), exact: 'sin(1)' },
  { kind: 'number', value: Math.exp(2), exact: 'e^2' },
  { kind: 'number', value: 2 * Math.sqrt(3), exact: '2sqrt(3)' },
  { kind: 'number', value: (1 + Math.sqrt(5)) / 2, exact: '(1+sqrt(5))/2' },
  { kind: 'number', value: -Math.PI / 2, exact: '-pi/2' },
  { kind: 'number', value: 3 - Math.sqrt(2), exact: '3-sqrt(2)' },
  { kind: 'number', value: Math.cbrt(5), exact: 'cbrt(5)' },
  { kind: 'number', value: 6, exact: '6' },
  { kind: 'number', value: 0.5, exact: '1/2' },
  { kind: 'number', value: 0, special: 'inf' },
  { kind: 'number', value: 0, special: '-inf' },
  { kind: 'number', value: 0, special: 'dne' },
  { kind: 'number', value: 12, unit: 'm' },
  // expr
  { kind: 'expr', expr: '3x^2-5x+2' },
  { kind: 'expr', expr: 'sin(2x)/(x+1)' },
  { kind: 'expr', expr: '(x-2)(x+3)', form: 'factored' },
  { kind: 'expr', expr: 'x^2+x-6', form: 'expanded' },
  { kind: 'expr', expr: '(x+1)/(x(x+2))', form: 'single-fraction' },
  { kind: 'expr', expr: '1/x^2', form: 'positive-exponents' },
  { kind: 'expr', expr: 'sqrt(2)/2*x', form: 'rationalized' },
  { kind: 'expr', expr: '3x+2', form: 'simplified' },
  { kind: 'expr', expr: 'x^3/3', plusC: true },
  { kind: 'expr', expr: 'ln(abs(x))', plusC: true },
  { kind: 'expr', expr: 'sin(x)', plusC: true },
  { kind: 'expr', expr: 'a*x^2/2', plusC: true, vars: ['a', 'x'] },
  { kind: 'expr', expr: 'ln(x-5)', domain: { x: [6, 10] } },
  { kind: 'expr', expr: 'sqrt(x)+1' },
  { kind: 'expr', expr: '2' },
  { kind: 'expr', expr: 'a_n+1', vars: ['a_n'] },
  // equation
  { kind: 'equation', lhs: 'y', rhs: '2x+1', form: 'explicit' },
  { kind: 'equation', lhs: 'y', rhs: '-x/2+3' },
  { kind: 'equation', lhs: '(x-1)^2+(y+2)^2', rhs: '9' },
  { kind: 'equation', lhs: 'x^2/9+y^2/4', rhs: '1' },
  // interval
  { kind: 'interval', value: '(-inf, 2] U (3, inf)' },
  { kind: 'interval', value: '[1, 4)' },
  { kind: 'interval', value: '{2}' },
  { kind: 'interval', value: 'R' },
  { kind: 'interval', value: 'vacio' },
  { kind: 'interval', value: '[-sqrt(2), pi/2)' },
  // set
  { kind: 'set', values: ['2', '-3'] },
  { kind: 'set', values: ['5'] },
  { kind: 'set', values: [] },
  { kind: 'set', values: ['1+sqrt(2)', '1-sqrt(2)'] },
  { kind: 'set', values: ['pi/6', '5pi/6'] },
  { kind: 'set', values: ['1', '1', '2', '3', '5'], ordered: true },
  { kind: 'set', values: ['a+b', 'a-b'], vars: ['a', 'b'] },
  { kind: 'set', values: ['1.4142', '-1.4142'], tol: 0.01 },
  { kind: 'set', values: ['3/4', '-1/2'] },
  // tuple / matrix
  { kind: 'tuple', values: ['3', '-1/2'] },
  { kind: 'tuple', values: ['sqrt(2)/2', 'sqrt(2)/2'], brackets: 'angle' },
  { kind: 'tuple', values: ['t', 't^2'], vars: ['t'] },
  { kind: 'matrix', rows: [['1', '2'], ['3', '4/5']] },
  { kind: 'matrix', rows: [['sqrt(2)', '0', '-1']] },
  // complex
  { kind: 'complex', re: '3', im: '-4' },
  { kind: 'complex', re: '0', im: '1' },
  { kind: 'complex', re: '0', im: '-1' },
  { kind: 'complex', re: '5', im: '0' },
  { kind: 'complex', re: '1/2', im: 'sqrt(3)/2' },
  { kind: 'complex', re: '-1/2', im: '-sqrt(3)/2' },
  { kind: 'complex', re: '2', im: '1' },
  { kind: 'complex', re: '0', im: '-3/4' },
  { kind: 'complex', re: '0.7071', im: '0.7071', tol: 0.001 },
  // choice
  { kind: 'choice', options: ['a', 'b', 'c'], correct: 2 },
  { kind: 'choice', options: ['$x^2$', { text: '$x^3$' }, { figure: { type: 'table', headers: [], rows: [], alt: '' } }], correct: 1 },
  { kind: 'multichoice', options: ['a', 'b', 'c', 'd'], correct: [0, 3] },
  { kind: 'order', items: ['uno', 'dos', 'tres', 'cuatro'] },
  // plot
  { kind: 'plot', x: [-5, 5], y: [-5, 5], mode: 'points', points: [[1, 2], [-3, 0]] },
  { kind: 'plot', x: [-5, 5], y: [-5, 5], mode: 'curve', expr: '2x-1', count: 2, connect: 'line' },
  { kind: 'plot', x: [-4, 4], y: [-4, 8], mode: 'curve', expr: 'x^2', count: 3 },
  { kind: 'plot', x: [-3, 3], y: [-3, 3], mode: 'curve', expr: '0.5x', count: 3, snap: 0.5 },
  // multi
  {
    kind: 'multi',
    parts: [
      { label: 'a', answer: { kind: 'number', value: 4 } },
      { label: 'b', answer: { kind: 'number', value: 0.5, fraction: true } },
      { label: 'c', answer: { kind: 'expr', expr: 'x+1' } },
      { label: 'd', answer: { kind: 'interval', value: '(1, 2)' } },
      { label: 'e', answer: { kind: 'set', values: [] } },
      { label: 'f', answer: { kind: 'plot', x: [-3, 3], y: [-3, 3], mode: 'curve', expr: 'x', count: 2 } },
    ],
  },
];

describe('canonicalAnswer: checkAnswer(spec, canonical) es correct', () => {
  it('batería amplia', () => {
    expect(s.length).toBeGreaterThanOrEqual(80);
  });
  it.each(s.map((x, i) => [i, x.kind, JSON.stringify(x).slice(0, 90), x] as const))('#%i %s %s', (_i, _k, _t, spec) => {
    const c = canonicalAnswer(spec);
    const r = checkAnswer(spec, c);
    expect({ c, r }).toEqual({ c, r: { verdict: 'correct', ...(spec.kind === 'multi' ? { parts: expect.any(Array) } : {}) } });
    expect(isAnswerComplete(spec, c)).toBe(true);
    const d = describeAnswer(spec);
    expect(typeof d).toBe('string');
    expect(d.length).toBeGreaterThan(0);
  });
});

describe('canonicalAnswer: valores concretos', () => {
  it('number', () => {
    expect(canonicalAnswer({ kind: 'number', value: 5, exact: 'sqrt(25)' })).toBe('sqrt(25)');
    expect(canonicalAnswer({ kind: 'number', value: 2 / 3, fraction: true })).toBe('2/3');
    expect(canonicalAnswer({ kind: 'number', value: -7 / 12, fraction: true })).toBe('-7/12');
    expect(canonicalAnswer({ kind: 'number', value: 4, fraction: true })).toBe('4');
    expect(canonicalAnswer({ kind: 'number', value: 0.75 })).toBe('0.75');
    expect(canonicalAnswer({ kind: 'number', value: 0, special: 'dne' })).toBe('dne');
    expect(canonicalAnswer({ kind: 'number', value: 0, special: 'inf' })).toBe('inf');
    expect(canonicalAnswer({ kind: 'number', value: 0, special: '-inf' })).toBe('-inf');
    expect(canonicalAnswer({ kind: 'number', value: 1 / 3 })).toMatch(/^0\.3333/);
  });
  it('expr, equation, interval, set', () => {
    expect(canonicalAnswer({ kind: 'expr', expr: 'x^2', plusC: true })).toBe('x^2 + C');
    expect(canonicalAnswer({ kind: 'expr', expr: 'x^2' })).toBe('x^2');
    expect(canonicalAnswer({ kind: 'equation', lhs: 'y', rhs: '2x' })).toBe('y = 2x');
    expect(canonicalAnswer({ kind: 'interval', value: '[1, 2)' })).toBe('[1, 2)');
    expect(canonicalAnswer({ kind: 'set', values: ['1', '2'] })).toBe('1, 2');
    expect(canonicalAnswer({ kind: 'set', values: [] })).toEqual({ none: true });
  });
  it('tuple, matrix, choice, order', () => {
    expect(canonicalAnswer({ kind: 'tuple', values: ['1', '2'] })).toEqual(['1', '2']);
    expect(canonicalAnswer({ kind: 'matrix', rows: [['1'], ['2']] })).toEqual([['1'], ['2']]);
    expect(canonicalAnswer({ kind: 'choice', options: ['a', 'b'], correct: 1 })).toBe(1);
    expect(canonicalAnswer({ kind: 'multichoice', options: ['a', 'b'], correct: [0, 1] })).toEqual([0, 1]);
    expect(canonicalAnswer({ kind: 'order', items: ['a', 'b', 'c'] })).toEqual([0, 1, 2]);
  });
  it('complex bien formado', () => {
    expect(canonicalAnswer({ kind: 'complex', re: '3', im: '-4' })).toBe('3 - 4i');
    expect(canonicalAnswer({ kind: 'complex', re: '3', im: '4' })).toBe('3 + 4i');
    expect(canonicalAnswer({ kind: 'complex', re: '0', im: '1' })).toBe('i');
    expect(canonicalAnswer({ kind: 'complex', re: '2', im: '-1' })).toBe('2 - i');
    expect(canonicalAnswer({ kind: 'complex', re: '5', im: '0' })).toBe('5');
  });
  it('plot', () => {
    const p = canonicalAnswer({ kind: 'plot', x: [-5, 5], y: [-5, 5], mode: 'points', points: [[1, 2]] });
    expect(p).toEqual([[1, 2]]);
    const c = canonicalAnswer({ kind: 'plot', x: [-5, 5], y: [-5, 5], mode: 'curve', expr: 'x', count: 3 }) as [number, number][];
    expect(c.length).toBe(3);
    expect(new Set(c.map((q) => q.join(','))).size).toBe(3);
    for (const [x, y] of c) expect(y).toBe(x);
  });
  it('plot sin nodos suficientes lanza error descriptivo', () => {
    expect(() => canonicalAnswer({ kind: 'plot', x: [-5, 5], y: [-5, 5], mode: 'curve', expr: 'x/3+0.5', count: 2 })).toThrow(/nodos de la cuadrícula/);
    expect(() => canonicalAnswer({ kind: 'plot', x: [0, 1], y: [0, 1], mode: 'curve', expr: 'x', count: 5 })).toThrow(Error);
  });
});

describe('describeAnswer', () => {
  it('number', () => {
    expect(describeAnswer({ kind: 'number', value: 0.75, fraction: true })).toBe(String.raw`$\frac{3}{4}$`);
    expect(describeAnswer({ kind: 'number', value: -0.75, fraction: true })).toBe(String.raw`$-\frac{3}{4}$`);
    expect(describeAnswer({ kind: 'number', value: Math.sqrt(3) / 2, exact: 'sqrt(3)/2' })).toBe(String.raw`$\frac{\sqrt{3}}{2}$`);
    expect(describeAnswer({ kind: 'number', value: 2.5 })).toBe('$2.5$');
    expect(describeAnswer({ kind: 'number', value: 12, unit: 'm' })).toBe('$12$ m');
    expect(describeAnswer({ kind: 'number', value: 0, special: 'inf' })).toBe(String.raw`$\infty$`);
    expect(describeAnswer({ kind: 'number', value: 0, special: '-inf' })).toBe(String.raw`$-\infty$`);
    expect(describeAnswer({ kind: 'number', value: 0, special: 'dne' })).toBe('No existe');
  });
  it('expr y equation', () => {
    expect(describeAnswer({ kind: 'expr', expr: 'x^2/3', plusC: true })).toBe(String.raw`$\frac{x^{2}}{3} + C$`);
    expect(describeAnswer({ kind: 'expr', expr: 'sin(x)' })).toBe(String.raw`$\operatorname{sen}\left(x\right)$`);
    expect(describeAnswer({ kind: 'equation', lhs: 'y', rhs: '2x+1' })).toBe('$y = 2x+1$');
  });
  it('set', () => {
    expect(describeAnswer({ kind: 'set', values: ['2', '-3'], label: 'x' })).toBe(String.raw`$x = 2,\; -3$`);
    expect(describeAnswer({ kind: 'set', values: ['pi/6'], label: String.raw`\theta` })).toBe(String.raw`$\theta = \frac{\pi}{6}$`);
    expect(describeAnswer({ kind: 'set', values: ['2', '-3'] })).toBe(String.raw`$2,\; -3$`);
    expect(describeAnswer({ kind: 'set', values: [] })).toBe('No tiene solución');
    expect(describeAnswer({ kind: 'set', values: ['1', '2'], ordered: true })).toBe(String.raw`$1,\; 2$`);
  });
  it('interval', () => {
    expect(describeAnswer({ kind: 'interval', value: '(-inf, 2] U (3, inf)' })).toBe(String.raw`$(-\infty, 2] \cup (3, \infty)$`);
    expect(describeAnswer({ kind: 'interval', value: '[0, pi/2)' })).toBe(String.raw`$[0, \frac{\pi}{2})$`);
    expect(describeAnswer({ kind: 'interval', value: 'vacio' })).toBe(String.raw`$\varnothing$`);
  });
  it('tuple, matrix, complex', () => {
    expect(describeAnswer({ kind: 'tuple', values: ['1', '2'] })).toBe(String.raw`$\left(1,\ 2\right)$`);
    expect(describeAnswer({ kind: 'tuple', values: ['1', '2'], brackets: 'angle' })).toBe(String.raw`$\left\langle 1,\ 2 \right\rangle$`);
    expect(describeAnswer({ kind: 'matrix', rows: [['1', '2'], ['3', '4']] })).toBe(String.raw`$\begin{pmatrix} 1 & 2 \\ 3 & 4 \end{pmatrix}$`);
    expect(describeAnswer({ kind: 'complex', re: '3', im: '-4' })).toBe('$3-4i$');
  });
  it('choice, multichoice, order, multi', () => {
    expect(describeAnswer({ kind: 'choice', options: ['uno', { text: 'dos' }], correct: 1 })).toBe('dos');
    expect(describeAnswer({ kind: 'multichoice', options: ['a', 'b', 'c'], correct: [0, 2] })).toBe('- a\n- c');
    expect(describeAnswer({ kind: 'order', items: ['x', 'y'] })).toBe('1. x\n2. y');
    const d = describeAnswer({
      kind: 'multi',
      parts: [
        { label: 'a)', answer: { kind: 'number', value: 4 } },
        { label: 'b)', answer: { kind: 'set', values: [] } },
      ],
    });
    expect(d).toBe('- a): $4$\n- b): No tiene solución');
  });
  it('plot', () => {
    expect(describeAnswer({ kind: 'plot', x: [-5, 5], y: [-5, 5], mode: 'points', points: [[1, 2], [-3, 0]] })).toBe(String.raw`$(1, 2),\; (-3, 0)$`);
  });
});

describe('isAnswerComplete', () => {
  const c = (spec: AnswerSpec, a: StudentAnswer | undefined) => isAnswerComplete(spec, a);
  it('texto', () => {
    for (const k of [{ kind: 'number', value: 1 }, { kind: 'expr', expr: 'x' }, { kind: 'interval', value: 'R' }, { kind: 'complex', re: '1', im: '1' }, { kind: 'equation', lhs: 'y', rhs: 'x' }] as AnswerSpec[]) {
      expect(c(k, undefined)).toBe(false);
      expect(c(k, '')).toBe(false);
      expect(c(k, '   ')).toBe(false);
      expect(c(k, '1')).toBe(true);
    }
  });
  it('set', () => {
    const sp: AnswerSpec = { kind: 'set', values: ['1'] };
    expect(c(sp, '')).toBe(false);
    expect(c(sp, '1')).toBe(true);
    expect(c(sp, { none: true })).toBe(true);
    expect(c(sp, [])).toBe(false);
  });
  it('tuple y matrix', () => {
    const t: AnswerSpec = { kind: 'tuple', values: ['1', '2'] };
    expect(c(t, ['1', ''])).toBe(false);
    expect(c(t, ['1'])).toBe(false);
    expect(c(t, ['1', '2'])).toBe(true);
    const m: AnswerSpec = { kind: 'matrix', rows: [['1', '2'], ['3', '4']] };
    expect(c(m, [['1', '2'], ['3', '']])).toBe(false);
    expect(c(m, [['1', '2']])).toBe(false);
    expect(c(m, [['1', '2'], ['3', '4']])).toBe(true);
  });
  it('selección, orden y puntos', () => {
    expect(c({ kind: 'choice', options: ['a', 'b'], correct: 0 }, 0)).toBe(true);
    expect(c({ kind: 'choice', options: ['a', 'b'], correct: 0 }, undefined)).toBe(false);
    expect(c({ kind: 'choice', options: ['a', 'b'], correct: 0 }, 5)).toBe(false);
    expect(c({ kind: 'multichoice', options: ['a', 'b'], correct: [0] }, [])).toBe(false);
    expect(c({ kind: 'multichoice', options: ['a', 'b'], correct: [0] }, [1])).toBe(true);
    expect(c({ kind: 'order', items: ['a', 'b'] }, [1])).toBe(false);
    expect(c({ kind: 'order', items: ['a', 'b'] }, [1, 0])).toBe(true);
    const crv: AnswerSpec = { kind: 'plot', x: [-5, 5], y: [-5, 5], mode: 'curve', expr: 'x', count: 2 };
    expect(c(crv, [[0, 0]])).toBe(false);
    expect(c(crv, [[0, 0], [1, 1]])).toBe(true);
    const pts: AnswerSpec = { kind: 'plot', x: [-5, 5], y: [-5, 5], mode: 'points', points: [[0, 0], [1, 1]] };
    expect(c(pts, [])).toBe(false);
    expect(c(pts, [[0, 0]])).toBe(true);
  });
  it('multi', () => {
    const m: AnswerSpec = { kind: 'multi', parts: [{ label: 'a', answer: { kind: 'number', value: 1 } }, { label: 'b', answer: { kind: 'choice', options: ['x', 'y'], correct: 0 } }] };
    expect(c(m, ['1'])).toBe(false);
    expect(c(m, ['1', undefined as never])).toBe(false);
    expect(c(m, ['', 0])).toBe(false);
    expect(c(m, ['1', 0])).toBe(true);
  });
});
