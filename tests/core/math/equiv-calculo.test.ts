import { describe, expect, it } from 'vitest';
import { equivalent, tryParse, parse, evaluate } from '@/core/math';

const T: [string, string][] = [
  ['sin(x)^2 + cos(x)^2', '1'], ['2sin(x)cos(x)', 'sin(2x)'], ['cos(x)^2 - sin(x)^2', 'cos(2x)'], ['1 + tan(x)^2', 'sec(x)^2'],
  ['ln(x^2)', '2ln(abs(x))'], ['ln(x*y)', 'ln(x)+ln(y)'], ['exp(x)*exp(2)', 'exp(x+2)'], ['(x^2-1)/(x-1)', 'x+1'],
  ['sqrt(x^2)', 'abs(x)'], ['x^(1/2)', 'sqrt(x)'], ['e^(2x)', 'exp(2x)'], ['sinh(x)', '(exp(x)-exp(-x))/2'],
  ['cosh(x)^2 - sinh(x)^2', '1'], ['atan(x)+atan(1/x)', 'pi/2*x/abs(x)'], ['1/(1-x)', '-1/(x-1)'], ['(x+1)^3', 'x^3+3x^2+3x+1'],
  ['x*exp(x) + exp(x)', '(x+1)exp(x)'], ['2x*sin(x)+x^2*cos(x)', 'x*(2sin(x)+x*cos(x))'], ['log_2(8)', '3'], ['ln(1/x)', '-ln(x)'],
  ['sin(x)/cos(x)', 'tan(x)'], ['(x^3-8)/(x-2)', 'x^2+2x+4'], ['sec(x)', '1/cos(x)'], ['cot(x)', 'cos(x)/sin(x)'],
  ['(1-cos(2x))/2', 'sin(x)^2'], ['sin(x+pi/2)', 'cos(x)'], ['arctan(x)', 'atan(x)'], ['sen(x)', 'sin(x)'],
  ['ln(x)/ln(10)', 'log_10(x)'], ['x/(x^2+1) + 1/(x^2+1)', '(x+1)/(x^2+1)'],
];
const F: [string, string][] = [
  ['sin(x)', 'cos(x)'], ['x^2', 'x^3'], ['sqrt(x^2)', 'x'], ['exp(x+1)', 'exp(x)+1'], ['1/(x+1)', '1/x+1'],
  ['sin(2x)', '2sin(x)'], ['(x+1)^2', 'x^2+1'], ['tan(x)', 'sin(x)'], ['cos(x)^2', 'cos(x^2)'], ['x^(1/3)', 'sqrt(x)'],
  ['exp(x)', 'exp(-x)'], ['ln(x+1)', 'ln(x)+1'], ['x*exp(x)', 'exp(x)'], ['atan(x)', 'asin(x)'], ['2^x', 'x^2'],
  ['sin(x)+0.001', 'sin(x)'], ['x^2+1e-6x', 'x^2'], ['1/x', '-1/x'], ['abs(x)', 'x'],
  ['sinh(x)', 'cosh(x)'], ['log_2(x)', 'ln(x)'], ['sec(x)', 'cos(x)'], ['(x^2-1)/(x-1)', 'x-1'], ['exp(2x)', 'exp(x)^3'],
  ['sin(x)^2', 'sin(x^2)'], ['x^x', 'x^2'], ['ln(x)^2', '2ln(x)'], ['1-x', 'x-1'], ['cos(x)', 'sin(x)'], ['x^3', '3x'], ['x/(x+1)', '1/(x+1)'],
];

describe('equivalencias de cálculo (60+)', () => {
  it('suficientes casos', () => expect(T.length + F.length).toBeGreaterThanOrEqual(60));
  for (const [a, b] of T) it(`${a} ≡ ${b}`, () => expect(equivalent(a, b, { vars: ['x', 'y'] })).toBe(true));
  for (const [a, b] of F) it(`${a} ≢ ${b}`, () => expect(equivalent(a, b, { vars: ['x'] })).toBe(false));
});

describe('formas de entrada del estudiante', () => {
  const val = (s: string, x: number): number => evaluate(parse(s), { x });
  const cases: [string, number, number][] = [
    ['e^-x', 1, Math.exp(-1)], ['sec^2(x)', 0.5, 1 / Math.cos(0.5) ** 2], ['x^1/2', 4, 2], ['1/2x', 4, 2], ['sen²(x)', 0.5, Math.sin(0.5) ** 2],
    ['√(1-x²)', 0.5, Math.sqrt(0.75)], ['cosh(x)', 1, Math.cosh(1)], ['log_3(x)', 9, 2], ['floor(x)', 2.7, 2], ['piso(x)', -0.5, -1], ['sgn(x)', -3, -1],
    ['sign(x)', 4, 1], ['ln|x|', -2, Math.log(2)], ['x₂', 0, NaN],
  ];
  for (const [s, x, want] of cases) {
    it(s, () => {
      const p = tryParse(s);
      if (Number.isNaN(want)) return expect(p).toBeDefined();
      expect(p, s).toBeDefined();
      const got = val(s, x);
      expect(got).toBeCloseTo(want, 8);
    });
  }
});

describe('muestreo adaptativo en dominios estrechos', () => {
  it('sqrt(x-5)*ln(9-x)', () => {
    expect(equivalent('sqrt(x-5)*ln(9-x)', 'sqrt(x-5)*(ln(9-x))', { vars: ['x'] })).toBe(true);
    expect(equivalent('sqrt(x-5)*ln(9-x)', 'sqrt(x-5)*ln(8-x)', { vars: ['x'] })).toBe(false);
  });
  it('asin(x/50)', () => {
    expect(equivalent('asin(x/50)', 'arcsin(x/50)', { vars: ['x'] })).toBe(true);
    expect(equivalent('asin(x/50)', 'asin(x/40)', { vars: ['x'] })).toBe(false);
  });
  it('acosh(x)', () => {
    expect(equivalent('acosh(x)', 'ln(x+sqrt(x^2-1))', { vars: ['x'] })).toBe(true);
    expect(equivalent('acosh(x)', 'ln(x+sqrt(x^2+1))', { vars: ['x'] })).toBe(false);
  });
});
