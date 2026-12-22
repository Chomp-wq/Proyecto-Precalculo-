/* Hallazgos de la auditoría 2.2 (mat0, mat1, m20, tr2, m22, m23, con2). */
import { describe, expect, it } from 'vitest';
import { canonicalAnswer, checkAnswer, describeAnswer } from '@/core/math';
import type { AnswerSpec, ExprForm } from '@/core/types';

const V = (spec: AnswerSpec, a: string) => checkAnswer(spec, a).verdict;
const expr = (e: string, form?: ExprForm): AnswerSpec => ({ kind: 'expr', expr: e, ...(form ? { form } : {}) });

describe('mat0: diferencias fuera de la zona cercana al origen', () => {
  it('rechaza un valor absoluto de más y raíces separadas', () => {
    expect(V(expr('x+5'), '|x+5|')).toBe('incorrect');
    expect(V(expr('x+5'), 'sqrt((x+5)^2)')).toBe('incorrect');
    expect(V(expr('(1/4)x + 1'), 'abs((1/4)x + 1)')).toBe('incorrect');
    expect(V(expr('sqrt(x^2-4)'), 'sqrt(x-2)sqrt(x+2)')).not.toBe('correct');
    expect(V({ kind: 'expr', expr: '(4m)/(m^2+3)', vars: ['m'] }, '4|m|/(m^2+3)')).not.toBe('correct');
  });
  it('no castiga identidades con valores grandes', () => {
    expect(V({ kind: 'expr', expr: '1', vars: ['x'] }, 'e^x e^(-x)')).toBe('correct');
    expect(V(expr('1/(sqrt(x^2+1)+x)'), 'sqrt(x^2+1)-x')).toBe('correct');
    expect(V({ kind: 'expr', expr: '(-1)^k', vars: ['k'] }, 'cos(k pi)')).toBe('correct');
  });
});

describe('mat1: la constante con subíndice', () => {
  const s: AnswerSpec = { kind: 'expr', expr: 'x^2', plusC: true };
  it.each(['x^2+C_1', 'x²+C1', 'x^2+C_2', 'x^2 + c_1', 'x^2+K_1'])('%s', (a) => expect(V(s, a)).toBe('correct'));
  it('también en funciones potenciales', () => expect(V({ kind: 'expr', expr: 'x*y', upToConstant: true }, 'x y + C_1')).toBe('correct'));
});

describe('m20 y tr2: copiar el enunciado no basta', () => {
  it.each([
    ['(x^3 - 5x^2 + 2x + 8)/(x - 2)', 'x^2 - 3x - 4', 'expanded'],
    ['(2x)^2 - 4', '4x^2 - 4', 'expanded'],
    ['(2x)^2 - 4(2x)', '4x^2 - 8x', 'expanded'],
    ['(-x)^3+2(-x)^2+3(-x)-1', '-x^3+2x^2-3x-1', 'expanded'],
    ['-3((-x)) - 3', '3x - 3', 'expanded'],
    ['2 + 5(-3t + 3)', '-15t + 17', 'simplified'],
    ['-5t + 4(-3t - 5)', '-17t - 20', 'simplified'],
    ['3(-4x - 1) + 2x', '-10x - 3', 'simplified'],
    ['-(a + 5b) + 4(-a - 2b)', '-5a - 13b', 'simplified'],
  ] as [string, string, ExprForm][])('%s no es la forma pedida', (copy, expected, form) => {
    expect(V(expr(expected, form), copy)).toBe('almost');
    expect(V(expr(expected, form), expected)).toBe('correct');
  });

  it.each([
    ['4sqrt(5)(-2 - 3sqrt(6))', '-8sqrt(5) - 12sqrt(30)'],
    ['sqrt(2)(-4 - sqrt(7))', '-4sqrt(2) - sqrt(14)'],
    ['(7 + sqrt(5))^2', '54 + 14sqrt(5)'],
  ])('%s no es un valor simplificado', (copy, exact) => {
    const value = { '-8sqrt(5) - 12sqrt(30)': -8 * Math.sqrt(5) - 12 * Math.sqrt(30), '-4sqrt(2) - sqrt(14)': -4 * Math.sqrt(2) - Math.sqrt(14), '54 + 14sqrt(5)': 54 + 14 * Math.sqrt(5) }[exact]!;
    const s: AnswerSpec = { kind: 'number', value, exact };
    expect(V(s, copy)).toBe('almost');
    expect(V(s, exact)).toBe('correct');
  });

  it('las formas factorizadas de un solo término siguen valiendo', () => {
    expect(V(expr('2x+6', 'simplified'), '2(x+3)')).toBe('correct');
    expect(V({ kind: 'number', value: (1 + Math.sqrt(5)) / 2, exact: '(1+sqrt(5))/2' }, '(1/2)(1+sqrt(5))')).toBe('correct');
  });
});

describe('m22, m23 y con2', () => {
  it('el orden de los términos no cambia la calificación del valor exacto', () => {
    const exact = '2ln(2) - (4/3)ln(8) + (4/3)ln(11)';
    const s: AnswerSpec = { kind: 'number', value: 2 * Math.log(2) - (4 / 3) * Math.log(8) + (4 / 3) * Math.log(11), exact };
    expect(V(s, '(4/3)ln(11) - (4/3)ln(8) + 2ln(2)')).toBe('correct');
    expect(V(s, 'ln(11)(4/3) + 2ln(2) - ln(8)(4/3)')).toBe('correct');
  });
  it('un exponente negativo también deja el radical abajo', () => {
    const s = expr('sqrt(x)/x', 'rationalized');
    expect(V(s, 'x^(-1/2)')).toBe('almost');
    expect(V(expr('sqrt(3)/3', 'rationalized'), '3^(-1/2)')).toBe('almost');
    expect(V(expr('sqrt(3)/3', 'rationalized'), 'sqrt(3)^(-1)')).toBe('almost');
    expect(V(s, 'sqrt(x)/x')).toBe('correct');
  });
  it('una cota diminuta se muestra como fracción y esa fracción se acepta', () => {
    const s: AnswerSpec = { kind: 'number', value: 1 / 2949120, fraction: true };
    expect(describeAnswer(s)).toBe(String.raw`$\frac{1}{2949120}$`);
    expect(canonicalAnswer(s)).toBe('1/2949120');
    expect(V(s, '1/2949120')).toBe('correct');
    expect(V(s, '1/2949000')).toBe('incorrect');
  });
});
