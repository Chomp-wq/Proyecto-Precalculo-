import { describe, expect, it } from 'vitest';
import { unitsOf } from '@/content-ui/input/editor';
import leyes from '@/content/exponenciales/leyes-logaritmos';
import composicion from '@/content/trig-funciones/composicion-inversas';
import type { AnswerSpec, ExprForm, Level } from '@/core/types';
import { createRng } from '@/core/gen';
import { checkAnswer, parse, toExpr } from '@/core/math';

const v = (spec: AnswerSpec, a: string): string => checkAnswer(spec, a).verdict;
const num = (exact: string, value: number): AnswerSpec => ({ kind: 'number', value, exact });
const expr = (e: string, form?: ExprForm, vars?: string[]): AnswerSpec => ({
  kind: 'expr', expr: e, ...(form ? { form } : {}), ...(vars ? { vars } : {}),
});

describe('exp(n) vale como e^n', () => {
  const e4 = num('e^4', Math.exp(4));
  it.each(['exp(4)', 'exp(2+2) - 0', 'exp(4)*1'])('respeta las demás reglas de forma: %s', (a) => {
    expect(v(e4, a)).toBe(a === 'exp(4)' ? 'correct' : 'almost');
  });
  it.each([
    ['e^(-1)', Math.exp(-1), 'exp(-1)'],
    ['2e^3 + 1', 2 * Math.exp(3) + 1, '2exp(3) + 1'],
    ['2e^3 + 1', 2 * Math.exp(3) + 1, '1 + exp(3)*2'],
    ['e^(1/2)', Math.exp(0.5), 'exp(1/2)'],
    ['3e^(2/3)', 3 * Math.exp(2 / 3), '3exp(2/3)'],
    ['e^4/2', Math.exp(4) / 2, 'exp(4)/2'],
  ])('%s acepta %s', (exact, value, a) => {
    expect(v(num(exact, value), a)).toBe('correct');
  });
  it('no se afloja nada más', () => {
    expect(v(num('4', 4), 'exp(ln 4)')).toBe('almost');
    expect(v(e4, 'exp(2)*exp(2)')).toBe('almost');
    expect(v(e4, 'exp(2)^2')).toBe('almost');
    expect(v(e4, 'e^2*exp(2)')).toBe('almost');
    expect(v(e4, 'exp(1+3)')).toBe('almost');
    expect(v(e4, '54.59815003')).toBe('almost');
    expect(v(e4, 'exp(3)')).toBe('incorrect');
  });
  it('una suma con exp elevada a una potencia vale como con e^', () => {
    expect(v(num('(e^2+1)^2', (Math.exp(2) + 1) ** 2), '(exp(2)+1)^2')).toBe('correct');
  });
  it('en expresiones con forma', () => {
    expect(v(expr('e^x + 1', 'simplified'), 'exp(x) + 1')).toBe('correct');
    expect(v(expr('x*e^4', 'simplified'), 'x exp(4)')).toBe('correct');
  });
});

describe('asen, asenh y arc sen son las inversas', () => {
  it.each([
    ['asen(x)', 'asin(x)'], ['asenh(x)', 'asinh(x)'], ['arc sen(x)', 'asin(x)'], ['arc cos(x)', 'acos(x)'],
    ['arc tan(x)', 'atan(x)'], ['arc sen x', 'asin(x)'], ['2asen(3x)', '2asin(3x)'],
  ])('%s se lee como %s', (a, b) => {
    expect(toExpr(parse(a))).toBe(toExpr(parse(b)));
    expect(v(expr(b), a)).toBe('correct');
  });
  it('a·sen(x) sigue valiendo donde a es variable', () => {
    for (const spec of [expr('a*sin(x)'), expr('a*sin(x)', undefined, ['a', 'x'])]) {
      for (const a of ['a sen(x)', 'a·sen(x)', 'a*sen(x)', 'asen(x)', 'asin(x)']) expect([a, v(spec, a)]).toEqual([a, 'correct']);
    }
    expect(v(expr('a*sinh(x)'), 'asenh(x)')).toBe('correct');
    expect(v({ kind: 'equation', lhs: 'y', rhs: 'a*sin(x)', vars: ['a', 'x', 'y'] }, 'y = asen(x)')).toBe('correct');
  });
  it('si a·sen(x) queda «casi», no pasa a incorrecta por leerla como inversa', () => {
    const forma = expr('a*sin(2x)', 'simplified', ['a', 'x']);
    expect(v(forma, 'asen(x+x)')).toBe('almost');
    const masC: AnswerSpec = { kind: 'expr', expr: 'a*sin(x) + x', plusC: true, vars: ['a', 'x'] };
    expect(checkAnswer(masC, 'asen(x) + x')).toMatchObject({ verdict: 'almost', kind: 'missing-c' });
  });
  it('si la respuesta es la inversa, gana la inversa', () => {
    expect(v(expr('a*asin(x)'), 'a asen(x)')).toBe('correct');
    expect(v(expr('asin(a x)'), 'asen(a x)')).toBe('correct');
    expect(v(expr('sin(x)'), 'asen(x)')).toBe('incorrect');
  });
  it('el editor trata asen( como una sola pieza', () => {
    expect(unitsOf('asen(x)')[0]!.text).toBe('asen(');
    expect(unitsOf('asenh(x)')[0]!.text).toBe('asenh(');
  });
});

describe('forma algebraic', () => {
  const s: AnswerSpec = { kind: 'expr', expr: 'x^4/y^4', form: 'algebraic', domain: { x: [0.5, 5], y: [0.5, 5] } };
  it.each(['x^4/y^4', '(x/y)^4', 'x^4 y^(-4)'])('acepta %s', (a) => expect(v(s, a)).toBe('correct'));
  it.each(['4^(4log_4(x) - 4log_4(y))', 'e^(4ln(x) - 4ln(y))', 'exp(4ln(x/y))', 'x^4/y^4 + ln(x) - ln(x)', 'x^4/y^4*(sin(x)^2 + cos(x)^2)'])(
    'no acepta %s', (a) => {
      const r = checkAnswer(s, a);
      expect(r.verdict).toBe('almost');
      expect(r.message).toMatch(/operaciones algebraicas/);
    });
  it('lo que ya trae la respuesta modelo sí se admite', () => {
    expect(v(expr('x*ln(2)', 'algebraic'), 'ln(2)*x')).toBe('correct');
    expect(v(expr('x + sin(1)', 'algebraic'), 'sin(1) + x')).toBe('correct');
  });
  it('leyes de logaritmos (combinar) y composición (algebraica) no aceptan el enunciado envuelto', () => {
    for (let seed = 0; seed < 30; seed++) {
      const level = ((seed % 3) + 1) as Level;
      const a = leyes.generate(createRng(seed), { level, variant: 'combinar' });
      const wrapped = (a.oracle as { expr: string }).expr;
      expect([wrapped, checkAnswer(a.answer, wrapped).verdict]).toEqual([wrapped, 'almost']);
      const b = composicion.generate(createRng(seed), { level, variant: 'algebraica' });
      const copy = (b.oracle as { expr: string }).expr;
      expect([copy, checkAnswer(b.answer, copy).verdict]).toEqual([copy, 'almost']);
      for (const p of [a, b]) expect(checkAnswer(p.answer, (p.answer as { expr: string }).expr).verdict).toBe('correct');
    }
  });
});
