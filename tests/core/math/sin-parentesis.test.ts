import { describe, expect, it } from 'vitest';
import { checkAnswer, toExpr, tryParse } from '@/core/math';
import { previewOf } from '@/content-ui/input/preview';

const read = (s: string): string => {
  const r = tryParse(s);
  return r.ok ? toExpr(r.node) : `ERROR ${r.error.message}`;
};

describe('funciones sin paréntesis, como en el cuaderno', () => {
  it.each([
    ['sen x', 'sin(x)'],
    ['sin x', 'sin(x)'],
    ['senx', 'sin(x)'],
    ['lnx', 'ln(x)'],
    ['2sen x', '2*sin(x)'],
    ['sen 2x', 'sin(2*x)'],
    ['sen²x', 'sin(x)^2'],
    ['sen^2 x', 'sin(x)^2'],
    ['sen^2 2x', 'sin(2*x)^2'],
    ['cos x', 'cos(x)'],
    ['ln x', 'ln(x)'],
    ['log x', 'log(x)'],
    ['log₂ x', 'log_2(x)'],
    ['log_2x', 'log_2(x)'],
    ['ln x^2', 'ln(x^2)'],
    ['sen x cos x', 'sin(x)*cos(x)'],
    ['sen x + 1', 'sin(x)+1'],
    ['1-cos x', '1-cos(x)'],
    ['sen(x)/2', 'sin(x)/2'],
    ['sen x/cos x', 'sin(x)/cos(x)'],
    ['sen x*cos x', 'sin(x)*cos(x)'],
    ['(sen x)/2', 'sin(x)/2'],
    ['1/sen x', '1/sin(x)'],
    ['x ln x - x', 'x*ln(x)-x'],
    ['sen -x', 'sin(-x)'],
    ['sen 2πx', 'sin(2*pi*x)'],
    ['|sen x|', 'abs(sin(x))'],
    ['e^x sen x', 'e^x*sin(x)'],
    ['sen x e^x', 'sin(x)*e^x'],
    ['ln e^x', 'ln(e^x)'],
    ['e^sen x', 'e^sin(x)'],
    ['ln sen x', 'ln(sin(x))'],
    ['arcsen x + C', 'asin(x)+C'],
  ])('%s se lee como %s', (input, expected) => {
    expect(read(input)).toBe(expected);
  });

  it.each([
    ['sen x/2', '¿sen(x)/2 o sen(x/2)?'],
    ['sin x·y', '¿sen(x)·y o sen(x·y)?'],
    ['ln x/x', '¿ln(x)/x o ln(x/x)?'],
    ['sen pi/2', '¿sen(pi)/2 o sen(pi/2)?'],
    ['sen 2(x+1)', '¿sen(2)(x+1) o sen(2(x+1))?'],
    ['sen x 2', '¿sen(x)·2 o sen(x·2)?'],
  ])('%s es ambiguo: muestra las dos lecturas', (input, both) => {
    const r = tryParse(input);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.message).toBe(`Pon paréntesis para que se entienda: ${both}`);
    expect(checkAnswer({ kind: 'expr', expr: 'sin(x)' }, input).verdict).toBe('invalid');
  });

  it('la vista previa muestra lo mismo que se califica', () => {
    expect(previewOf('2sen²x')).toEqual(previewOf('2sen(x)^2'));
    expect(previewOf('sen x/2').kind).toBe('error');
    expect(checkAnswer({ kind: 'expr', expr: '2*sin(x)*cos(x)' }, '2sen x cos x').verdict).toBe('correct');
  });
});
