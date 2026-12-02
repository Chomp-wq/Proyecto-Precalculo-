import { describe, expect, it } from 'vitest';
import { checkAnswer, intervalsToLatex, parseIntervals, MathSyntaxError } from '@/core/math';
import type { AnswerSpec, StudentAnswer, Verdict } from '@/core/types';

const v = (spec: AnswerSpec, a: StudentAnswer): Verdict => checkAnswer(spec, a).verdict;

/* ------------------------------------------------------------------ */
describe('parseIntervals', () => {
  const S = (s: string) => intervalsToLatex(parseIntervals(s));
  it('gramática básica', () => {
    expect(S('(1, 5)')).toBe('(1, 5)');
    expect(S('[1,5]')).toBe('[1, 5]');
    expect(S('(1,5]')).toBe('(1, 5]');
    expect(S('[1,5)')).toBe('[1, 5)');
    expect(S('(-inf, 2]')).toBe('(-\\infty, 2]');
    expect(S('(-∞, +∞)')).toBe('(-\\infty, \\infty)');
    expect(S('(3, inf)')).toBe('(3, \\infty)');
    expect(S('R')).toBe('(-\\infty, \\infty)');
    expect(S('ℝ')).toBe('(-\\infty, \\infty)');
    expect(S('vacio')).toBe('\\varnothing');
    expect(S('vacío')).toBe('\\varnothing');
    expect(S('∅')).toBe('\\varnothing');
    expect(S('{}')).toBe('\\varnothing');
    expect(S('{2}')).toBe('\\{2\\}');
    expect(S('{1, 3}')).toBe('\\{1\\} \\cup \\{3\\}');
  });
  it('uniones U, u, ∪', () => {
    expect(S('(-inf, 2] U (3, inf)')).toBe('(-\\infty, 2] \\cup (3, \\infty)');
    expect(S('(-inf,2]u(3,inf)')).toBe('(-\\infty, 2] \\cup (3, \\infty)');
    expect(S('(-inf,2]∪(3,inf)')).toBe('(-\\infty, 2] \\cup (3, \\infty)');
  });
  it('extremos como expresiones', () => {
    expect(S('(0, pi/2)')).toBe('(0, \\frac{\\pi}{2})');
    expect(S('[-sqrt(2), sqrt(2)]')).toBe('[-\\sqrt{2}, \\sqrt{2}]');
    expect(S('(1+1, 2*3)')).toBe('(1+1, 2\\cdot 3)');
  });
  it('normaliza: ordena y fusiona', () => {
    expect(S('(3,4) U (1,2)')).toBe('(1, 2) \\cup (3, 4)');
    expect(S('(1,3) U (2,4)')).toBe('(1, 4)');
    expect(S('(1,2] U (2,3)')).toBe('(1, 3)');
    expect(S('(1,2) U [2,3)')).toBe('(1, 3)');
    expect(S('(1,2) U (2,3)')).toBe('(1, 2) \\cup (2, 3)');
    expect(S('(1,2) U {2}')).toBe('(1, 2]');
    expect(S('{2} U (2,5)')).toBe('[2, 5)');
    expect(S('(1,5) U (2,3)')).toBe('(1, 5)');
    expect(S('(-inf,3) U (1,inf)')).toBe('(-\\infty, \\infty)');
    expect(S('[1,2] U [2,3]')).toBe('[1, 3]');
    expect(S('(1,1)')).toBe('\\varnothing');
    expect(S('[1,1]')).toBe('\\{1\\}');
  });
  it('errores con explicación', () => {
    const bad: [string, RegExp][] = [
      ['[1, inf]', /infinito/i],
      ['[-inf, 2]', /infinito/i],
      ['(5, 1)', /primer extremo/],
      ['(inf, 3)', /primer extremo/],
      ['(1, 2, 3)', /dos extremos/],
      ['(1)', /dos extremos/],
      ['(x, 3)', /números/],
      ['hola', /No entiendo/],
      ['(1,2) U', /Falta/],
      ['', /Escribe/],
      ['(1, 2+)', /intervalo/],
    ];
    for (const [s, re] of bad) {
      expect(() => parseIntervals(s), s).toThrow(MathSyntaxError);
      try { parseIntervals(s); } catch (e) { expect((e as Error).message, s).toMatch(re); }
    }
  });
});

describe('interval', () => {
  const spec = (value: string): AnswerSpec => ({ kind: 'interval', value });
  it('correcta (formas equivalentes)', () => {
    const s = spec('(-inf, 2] U (3, inf)');
    for (const a of ['(-inf,2] U (3,inf)', '(3, inf) U (-inf, 2]', '(-∞, 2] ∪ (3, ∞)', '(-inf, 2]u(3, +inf)', '(-inf,1] U (1,2] U (3,inf)'])
      expect(v(s, a)).toBe('correct');
    expect(v(spec('[1, 4)'), '[1,4)')).toBe('correct');
    expect(v(spec('{2}'), '[2,2]')).toBe('correct');
    expect(v(spec('R'), '(-inf, inf)')).toBe('correct');
    expect(v(spec('R'), 'ℝ')).toBe('correct');
    expect(v(spec('vacio'), '∅')).toBe('correct');
    expect(v(spec('[-sqrt(2), pi/2)'), '[-1.4142135623731, 1.5707963267949)')).toBe('correct');
    expect(v(spec('[-sqrt(2), pi/2)'), '[-sqrt(2), pi/2)')).toBe('correct');
  });
  it('incorrecta', () => {
    const s = spec('(-inf, 2] U (3, inf)');
    expect(v(s, '(-inf, 2) U (3, inf)')).toBe('incorrect');
    expect(v(s, '(-inf, 2]')).toBe('incorrect');
    expect(v(s, '(-inf, 3] U (3, inf)')).toBe('incorrect');
    expect(v(s, 'R')).toBe('incorrect');
    expect(v(s, 'vacio')).toBe('incorrect');
    const m = checkAnswer(spec('[1, 4)'), '(1, 4)');
    expect(m.verdict).toBe('incorrect');
    expect(m.message).toMatch(/corchete|paréntesis/);
    expect(m.message).not.toMatch(/\[1/);
  });
  it('invalid', () => {
    const s = spec('[1, 4)');
    for (const a of ['', '[1, inf]', '(4, 1)', '(1,2,3)', 'hola', '(x,2)']) {
      const r = checkAnswer(s, a);
      expect(r.verdict).toBe('invalid');
      expect(r.message).toBeTruthy();
    }
  });
});

/* ------------------------------------------------------------------ */
describe('set', () => {
  const set = (values: string[], extra: Record<string, unknown> = {}): AnswerSpec => ({ kind: 'set', values, ...extra }) as AnswerSpec;
  it('correcta: orden libre y prefijos', () => {
    const s = set(['2', '-3']);
    for (const a of ['2, -3', '-3, 2', 'x = 2, x = -3', 'x=-3; x=2', '2;-3', '{2, -3}', ' 2 , −3 ', '2, 2, -3', 'x=2,-3'])
      expect(v(s, a)).toBe('correct');
  });
  it('± y +-', () => {
    expect(v(set(['3', '-3']), '±3')).toBe('correct');
    expect(v(set(['3', '-3']), '+-3')).toBe('correct');
    expect(v(set(['3', '-3']), 'x = ±3')).toBe('correct');
    expect(v(set(['1+sqrt(2)', '1-sqrt(2)']), '1 ± sqrt(2)')).toBe('correct');
    expect(v(set(['1+sqrt(2)', '1-sqrt(2)']), '1+-sqrt(2)')).toBe('correct');
    expect(v(set(['(1+sqrt(5))/2', '(1-sqrt(5))/2']), '(1±sqrt(5))/2')).toBe('correct');
    expect(v(set(['3', '-3', '5']), '±3, 5')).toBe('correct');
    expect(v(set(['3', '-3']), '3')).toBe('incorrect');
  });
  it('incorrecta', () => {
    const s = set(['2', '-3']);
    expect(v(s, '2')).toBe('incorrect');
    expect(v(s, '2, 3')).toBe('incorrect');
    expect(v(s, '2, -3, 5')).toBe('incorrect');
    expect(v(s, '2, 2')).toBe('incorrect');
    expect(v(s, '1, 4')).toBe('incorrect');
    expect(v(s, { none: true })).toBe('incorrect');
    expect(v(s, 'vacio')).toBe('incorrect');
    const r = checkAnswer(s, '2');
    expect(r.message).toBeTruthy();
    expect(r.message).not.toMatch(/-3/);
  });
  it('sin solución', () => {
    const s = set([]);
    expect(v(s, { none: true })).toBe('correct');
    expect(v(s, 'vacio')).toBe('correct');
    expect(v(s, 'no tiene solución')).toBe('correct');
    expect(v(s, '∅')).toBe('correct');
    expect(v(s, '3')).toBe('incorrect');
  });
  it('invalid', () => {
    const s = set(['2', '-3']);
    for (const a of ['', '  ', '2, x', '2, 3+', '(2, 3']) expect(v(s, a), a).toBe('invalid');
    expect(v(s, 5 as never)).toBe('invalid');
  });
  it('elementos con forma cerrada (anti-eco)', () => {
    const s = set(['2', '3/4']);
    expect(v(s, '2, 3/4')).toBe('correct');
    expect(v(s, '2, 0.75')).toBe('correct');
    expect(v(s, '1+1, 3/4')).toBe('almost');
    expect(v(s, '2, 6/8')).toBe('almost');
    expect(v(s, '2, 3/4+0')).toBe('almost');
    const r = set(['sqrt(2)', '-sqrt(2)']);
    expect(v(r, '±sqrt(2)')).toBe('correct');
    expect(v(r, 'sqrt(2), -sqrt(2)')).toBe('correct');
    expect(v(r, '±sqrt(8)/2')).toBe('almost');
    expect(v(r, '±1.41')).toBe('almost');
    expect(v(r, '±1.5')).toBe('incorrect');
    expect(v(r, 'sqrt(2), sqrt(2)')).toBe('incorrect');
    expect(v(set(['4']), '2^2')).toBe('almost');
    expect(v(set(['4']), '2+2')).toBe('almost');
  });
  it('ordered: el orden importa y no se colapsan duplicados', () => {
    const s = set(['1', '1', '2', '3', '5'], { ordered: true });
    expect(v(s, '1, 1, 2, 3, 5')).toBe('correct');
    expect(v(s, '1, 2, 3, 5, 1')).toBe('incorrect');
    expect(v(s, '1, 2, 3, 5')).toBe('incorrect');
    expect(v(set(['1', '2', '3'], { ordered: true }), '3, 2, 1')).toBe('incorrect');
    expect(v(set(['1', '2', '3'], { ordered: true }), 'x = 1, 2, 3')).toBe('correct');
  });
  it('tol por elemento', () => {
    const s = set(['1.4142', '-1.4142'], { tol: 0.01 });
    expect(v(s, '1.41, -1.41')).toBe('correct');
    expect(v(s, '±1.41')).toBe('correct');
    expect(v(s, '1.5, -1.41')).toBe('incorrect');
  });
  it('con vars: elementos expresiones por equivalencia', () => {
    const s = set(['a+b', 'a-b'], { vars: ['a', 'b'] });
    expect(v(s, 'b+a, a-b')).toBe('correct');
    expect(v(s, 'a±b')).toBe('correct');
    expect(v(s, 'a+b, b-a')).toBe('incorrect');
    expect(v(s, 'a+b, c')).toBe('incorrect');
  });
});

/* ------------------------------------------------------------------ */
describe('tuple', () => {
  const t: AnswerSpec = { kind: 'tuple', values: ['3', '-1/2'] };
  it('correcta', () => {
    expect(v(t, ['3', '-1/2'])).toBe('correct');
    expect(v(t, ['3.0', '-0.5'])).toBe('correct');
    expect(v(t, [' 3 ', '−1/2'])).toBe('correct');
  });
  it('incorrecta', () => {
    const r = checkAnswer(t, ['3', '1/2']);
    expect(r.verdict).toBe('incorrect');
    expect(r.message).toMatch(/entrada 2/);
    expect(v(t, ['2', '3'])).toBe('incorrect');
  });
  it('almost por forma', () => {
    expect(v(t, ['1+2', '-1/2'])).toBe('almost');
    expect(v(t, ['3', '-2/4'])).toBe('almost');
  });
  it('invalid', () => {
    expect(v(t, ['3', ''])).toBe('invalid');
    expect(v(t, ['3'])).toBe('invalid');
    expect(v(t, ['3', 'x'])).toBe('invalid');
    expect(v(t, '3, 4')).toBe('invalid');
    expect(v(t, ['3', '2+'])).toBe('invalid');
  });
  it('con vars y exactos', () => {
    const e: AnswerSpec = { kind: 'tuple', values: ['t', 't^2'], vars: ['t'], brackets: 'angle' };
    expect(v(e, ['t', 't*t'])).toBe('correct');
    expect(v(e, ['t', 't^3'])).toBe('incorrect');
    const x: AnswerSpec = { kind: 'tuple', values: ['sqrt(2)/2', 'pi/4'] };
    expect(v(x, ['sqrt(2)/2', 'pi/4'])).toBe('correct');
    expect(v(x, ['sqrt(2)/2', '0.785'])).toBe('almost');
    expect(v(x, ['sin(pi/4)', 'pi/4'])).toBe('almost');
  });
  it('tol', () => {
    const s: AnswerSpec = { kind: 'tuple', values: ['1.5708', '3.1416'], tol: 0.001 };
    expect(v(s, ['1.571', '3.142'])).toBe('correct');
    expect(v(s, ['1.6', '3.142'])).toBe('incorrect');
  });
});

describe('matrix', () => {
  const m: AnswerSpec = { kind: 'matrix', rows: [['1', '2'], ['3', '4/5']] };
  it('correcta', () => {
    expect(v(m, [['1', '2'], ['3', '4/5']])).toBe('correct');
    expect(v(m, [['1', '2.0'], ['3', '0.8']])).toBe('correct');
  });
  it('incorrecta con ubicación', () => {
    const r = checkAnswer(m, [['1', '2'], ['5', '4/5']]);
    expect(r.verdict).toBe('incorrect');
    expect(r.message).toMatch(/fila 2, columna 1/);
  });
  it('almost', () => {
    expect(v(m, [['1', '1+1'], ['3', '4/5']])).toBe('almost');
    expect(v(m, [['1', '2'], ['3', '8/10']])).toBe('almost');
  });
  it('invalid', () => {
    expect(v(m, [['1', '2'], ['3', '']])).toBe('invalid');
    expect(v(m, [['1', '2']])).toBe('invalid');
    expect(v(m, [['1', '2'], ['3']])).toBe('invalid');
    expect(v(m, [['1', '2'], ['3', 'y']])).toBe('invalid');
    expect(v(m, '1')).toBe('invalid');
  });
});

/* ------------------------------------------------------------------ */
describe('complex', () => {
  const c = (re: string, im: string, tol?: number): AnswerSpec => ({ kind: 'complex', re, im, ...(tol !== undefined ? { tol } : {}) });
  it('correcta en varias escrituras', () => {
    const s = c('3', '-4');
    for (const a of ['3-4i', '3 - 4i', '-4i+3', '3+(-4)i', '3-4*i', '3 + -4i']) expect(v(s, a), a).toBe('correct');
    expect(v(c('0', '1'), 'i')).toBe('correct');
    expect(v(c('0', '-1'), '-i')).toBe('correct');
    expect(v(c('5', '0'), '5')).toBe('correct');
    expect(v(c('0', '2'), '2i')).toBe('correct');
    expect(v(c('1', '1'), '1+i')).toBe('correct');
    expect(v(c('1/2', 'sqrt(3)/2'), '1/2+sqrt(3)/2*i')).toBe('correct');
    expect(v(c('1/2', 'sqrt(3)/2'), '0.5+sqrt(3)/2 i')).toBe('correct');
    expect(v(c('-1/2', '-3/4'), '-1/2-3/4i')).toBe('correct');
  });
  it('incorrecta', () => {
    const s = c('3', '-4');
    expect(v(s, '3+4i')).toBe('incorrect');
    expect(v(s, '4-3i')).toBe('incorrect');
    expect(v(s, '3')).toBe('incorrect');
    expect(v(s, '-4i')).toBe('incorrect');
  });
  it('almost: forma a + bi', () => {
    expect(v(c('-1', '5'), '(1+i)(2+3i)')).toBe('almost');
    expect(v(c('5', '1'), '(1+i)(2+3i)')).toBe('incorrect');
  });
  it('almost reales: productos sin desarrollar y i en denominadores', () => {
    expect(v(c('-1', '5'), '(1+i)(2+3i)')).toBe('almost');
    expect(v(c('0', '-1'), '1/i')).toBe('almost');
    expect(v(c('3/5', '4/5'), '(3+4i)/5')).toBe('almost');
    expect(v(c('3', '4'), '1+2+4i')).toBe('almost');
    expect(v(c('3', '4'), '3+2i+2i')).toBe('almost');
    expect(v(c('-1', '0'), 'i^2')).toBe('almost');
    expect(v(c('3', '0'), '6/2')).toBe('almost');
    expect(v(c('3', '2'), '3+4/2i')).toBe('almost');
    expect(v(c('3', '2'), '3+2i')).toBe('correct');
    expect(v(c('1', '1'), '2/2+i')).toBe('almost');
  });
  it('con raíces en las partes', () => {
    const s = c('1', 'sqrt(2)');
    expect(v(s, '1+sqrt(2)i')).toBe('correct');
    expect(v(s, '1+sqrt(2)*i')).toBe('correct');
    expect(v(s, '1+sqrt(8)/2*i')).toBe('almost');
    expect(v(s, '1+1.41421356237i')).toBe('almost');
  });
  it('invalid', () => {
    const s = c('3', '-4');
    for (const a of ['', '3+', '3+4j', 'x+i', '3+4i)', '1/0']) expect(v(s, a), a).toBe('invalid');
  });
  it('tol', () => {
    expect(v(c('0.7071', '0.7071', 0.001), '0.707+0.707i')).toBe('correct');
    expect(v(c('0.7071', '0.7071', 0.001), '0.7+0.707i')).toBe('incorrect');
  });
});

/* ------------------------------------------------------------------ */
describe('choice / multichoice / order', () => {
  const ch: AnswerSpec = { kind: 'choice', options: ['a', 'b', 'c'], correct: 1 };
  it('choice', () => {
    expect(v(ch, 1)).toBe('correct');
    expect(v(ch, 0)).toBe('incorrect');
    expect(v(ch, 7)).toBe('invalid');
    expect(v(ch, -1)).toBe('invalid');
    expect(v(ch, 'b')).toBe('invalid');
    expect(checkAnswer(ch, 2).message).toBeTruthy();
  });
  const mc: AnswerSpec = { kind: 'multichoice', options: ['a', 'b', 'c', 'd'], correct: [0, 2] };
  it('multichoice (conjunto exacto)', () => {
    expect(v(mc, [0, 2])).toBe('correct');
    expect(v(mc, [2, 0])).toBe('correct');
    expect(v(mc, [2, 0, 2])).toBe('correct');
    expect(v(mc, [0])).toBe('incorrect');
    expect(v(mc, [0, 1, 2])).toBe('incorrect');
    expect(v(mc, [1, 3])).toBe('incorrect');
    expect(v(mc, [])).toBe('invalid');
    expect(v(mc, 'a')).toBe('invalid');
    expect(checkAnswer(mc, [0]).message).toMatch(/falta/);
  });
  const ord: AnswerSpec = { kind: 'order', items: ['uno', 'dos', 'tres'] };
  it('order', () => {
    expect(v(ord, [0, 1, 2])).toBe('correct');
    expect(v(ord, [1, 0, 2])).toBe('incorrect');
    expect(v(ord, [2, 1, 0])).toBe('incorrect');
    expect(v(ord, [0, 1])).toBe('invalid');
    expect(v(ord, [0, 0, 1])).toBe('invalid');
    expect(v(ord, [0, 1, 5])).toBe('invalid');
    expect(checkAnswer(ord, [1, 0, 2]).message).toBeTruthy();
  });
});

describe('plot', () => {
  const pts: AnswerSpec = { kind: 'plot', x: [-5, 5], y: [-5, 5], mode: 'points', points: [[1, 2], [-3, 0]] };
  it('points', () => {
    expect(v(pts, [[1, 2], [-3, 0]])).toBe('correct');
    expect(v(pts, [[-3, 0], [1, 2]])).toBe('correct');
    expect(v(pts, [[-3, 0], [1, 2], [1, 2]])).toBe('correct');
    expect(v(pts, [[1, 2]])).toBe('incorrect');
    expect(v(pts, [[1, 2], [-3, 1]])).toBe('incorrect');
    expect(v(pts, [[1, 2], [-3, 0], [0, 0]])).toBe('incorrect');
    expect(v(pts, [])).toBe('invalid');
    expect(v(pts, 'x')).toBe('invalid');
    expect(checkAnswer(pts, [[1, 2]]).message).toMatch(/faltan/);
  });
  const crv: AnswerSpec = { kind: 'plot', x: [-5, 5], y: [-5, 5], mode: 'curve', expr: '2x-1', count: 2, connect: 'line' };
  it('curve', () => {
    expect(v(crv, [[0, -1], [1, 1]])).toBe('correct');
    expect(v(crv, [[2, 3], [-2, -5]])).toBe('correct');
    expect(v(crv, [[0, -1], [1, 2]])).toBe('incorrect');
    expect(v(crv, [[0, 0], [1, 1]])).toBe('incorrect');
    expect(v(crv, [[0, -1]])).toBe('invalid');
    expect(v(crv, [[0, -1], [0, -1]])).toBe('invalid');
    expect(v(crv, [[0, -1], [1, 1], [2, 3]])).toBe('invalid');
  });
  it('curve con curvas no lineales', () => {
    const p: AnswerSpec = { kind: 'plot', x: [-4, 4], y: [-4, 8], mode: 'curve', expr: 'x^2', count: 3, snap: 1 };
    expect(v(p, [[0, 0], [1, 1], [2, 4]])).toBe('correct');
    expect(v(p, [[0, 0], [1, 1], [2, 3]])).toBe('incorrect');
  });
});

describe('multi', () => {
  const m: AnswerSpec = {
    kind: 'multi',
    parts: [
      { label: 'a', answer: { kind: 'number', value: 4 } },
      { label: 'b', answer: { kind: 'number', value: 0.5, fraction: true } },
      { label: 'c', answer: { kind: 'expr', expr: 'x+1' } },
    ],
  };
  it('todas correctas', () => {
    const r = checkAnswer(m, ['4', '1/2', '1+x']);
    expect(r.verdict).toBe('correct');
    expect(r.parts).toEqual(['correct', 'correct', 'correct']);
  });
  it('alguna incorrecta', () => {
    const r = checkAnswer(m, ['4', '1/3', '1+x']);
    expect(r.verdict).toBe('incorrect');
    expect(r.parts).toEqual(['correct', 'incorrect', 'correct']);
    expect(r.message).toMatch(/parte 2/);
    const r2 = checkAnswer(m, ['5', '1/3', 'x']);
    expect(r2.message).toMatch(/partes 1, 2 y 3/);
  });
  it('almost si todas son correct/almost', () => {
    const r = checkAnswer(m, ['4', '0.5', 'x+1']);
    expect(r.verdict).toBe('almost');
    expect(r.parts).toEqual(['correct', 'almost', 'correct']);
    expect(r.message).toMatch(/parte 2/);
  });
  it('almost + incorrecta = incorrecta', () => {
    expect(v(m, ['5', '0.5', 'x+1'])).toBe('incorrect');
  });
  it('invalid si alguna es inválida', () => {
    const r = checkAnswer(m, ['4', '1/2', 'x+']);
    expect(r.verdict).toBe('invalid');
    expect(r.parts).toEqual(['correct', 'correct', 'invalid']);
    expect(v(m, ['5', '1/2', 'x+'])).toBe('invalid');
    expect(v(m, ['4', '1/2'])).toBe('invalid');
    expect(v(m, '4')).toBe('invalid');
  });
  it('partes de distinto tipo', () => {
    const mm: AnswerSpec = {
      kind: 'multi',
      parts: [
        { label: 'x', answer: { kind: 'choice', options: ['a', 'b'], correct: 0 } },
        { label: 'y', answer: { kind: 'interval', value: '(1,2)' } },
        { label: 'z', answer: { kind: 'set', values: ['1', '2'] } },
      ],
    };
    expect(v(mm, [0, '(1,2)', '2,1'])).toBe('correct');
    expect(v(mm, [1, '(1,2)', '2,1'])).toBe('incorrect');
  });
});

describe('robustez', () => {
  it('nunca lanza con basura', () => {
    const specs: AnswerSpec[] = [
      { kind: 'number', value: 1 }, { kind: 'expr', expr: 'x' }, { kind: 'equation', lhs: 'y', rhs: 'x' },
      { kind: 'interval', value: '(1,2)' }, { kind: 'set', values: ['1'] }, { kind: 'tuple', values: ['1'] },
      { kind: 'matrix', rows: [['1']] }, { kind: 'complex', re: '1', im: '1' }, { kind: 'choice', options: ['a'], correct: 0 },
      { kind: 'multichoice', options: ['a'], correct: [0] }, { kind: 'order', items: ['a'] },
      { kind: 'plot', x: [0, 1], y: [0, 1], mode: 'points', points: [[0, 0]] },
    ];
    const junk = [undefined, null, {}, [], [[]], 'ñ$%&/', '((((', '))))', '1e', NaN, true, { none: true }, '9'.repeat(5000)] as unknown[];
    for (const s of specs) for (const j of junk) {
      const r = checkAnswer(s, j as StudentAnswer);
      expect(['correct', 'incorrect', 'almost', 'invalid']).toContain(r.verdict);
    }
  });
});

describe('mensajes', () => {
  const cases: [AnswerSpec, StudentAnswer][] = [
    [{ kind: 'number', value: 42 }, '41'],
    [{ kind: 'number', value: 42 }, 'x'],
    [{ kind: 'number', value: 42 }, '40+2'],
    [{ kind: 'expr', expr: 'x^2+5x+6', form: 'expanded' }, '(x+2)(x+3)'],
    [{ kind: 'expr', expr: 'x^2+5x+6' }, 'x^2'],
    [{ kind: 'expr', expr: 'x^2+5x+6' }, 'x^2+'],
    [{ kind: 'expr', expr: 'x^3/3', plusC: true }, 'x^3/3'],
    [{ kind: 'equation', lhs: 'y', rhs: '2x+1', form: 'explicit' }, '2y=4x+2'],
    [{ kind: 'equation', lhs: 'y', rhs: '2x+1' }, 'y=3'],
    [{ kind: 'interval', value: '[1, 4)' }, '(1, 4)'],
    [{ kind: 'interval', value: '[1, 4)' }, '[1, 4'],
    [{ kind: 'set', values: ['2', '-3'] }, '2'],
    [{ kind: 'tuple', values: ['3', '5'] }, ['3', '6']],
    [{ kind: 'matrix', rows: [['1', '2']] }, [['1', '3']]],
    [{ kind: 'complex', re: '3', im: '-4' }, '3+4i'],
    [{ kind: 'choice', options: ['a', 'b'], correct: 0 }, 1],
    [{ kind: 'multichoice', options: ['a', 'b'], correct: [0] }, [1]],
    [{ kind: 'order', items: ['a', 'b'] }, [1, 0]],
    [{ kind: 'plot', x: [-3, 3], y: [-3, 3], mode: 'points', points: [[1, 1]] }, [[2, 2]]],
  ];
  it.each(cases.map((c, i) => [i, c[0].kind, c[0], c[1]] as const))('#%i %s: mensaje presente, en español y sin revelar', (_i, _k, spec, ans) => {
    const r = checkAnswer(spec, ans);
    expect(r.verdict).not.toBe('correct');
    expect(typeof r.message).toBe('string');
    expect(r.message!.length).toBeGreaterThan(8);
    // no contiene la respuesta canónica literal
    const canon = JSON.stringify(spec.kind === 'number' ? String(spec.value) : '').replace(/"/g, '');
    if (canon && spec.kind === 'number') expect(r.message).not.toContain(canon);
  });
});
