import { describe, expect, it } from 'vitest';
import { diff, simplify, toExpr, equivalent } from '@/core/math';

/** Derivadas simbólicas: deben leerse como en el pizarrón y ser correctas. */
const CASES: [string, string][] = [
  ['x^3', '3x^2'], ['x^2', '2x'], ['5x', '5'], ['3x^4 - 2x', '12x^3 - 2'], ['x', '1'], ['7', '0'],
  ['sin(x)', 'cos(x)'], ['cos(x)', '-sin(x)'], ['tan(x)', 'sec(x)^2'], ['exp(x)', 'exp(x)'], ['ln(x)', '1/x'],
  ['sqrt(x)', '1/(2sqrt(x))'], ['1/x', '-1/x^2'], ['x^(-2)', '-2/x^3'], ['2^x', '2^x*ln(2)'],
  ['sin(2x)', '2cos(2x)'], ['cos(3x)', '-3sin(3x)'], ['exp(2x)', '2exp(2x)'], ['ln(3x)', '1/x'], ['(x^2+1)^3', '6x(x^2+1)^2'],
  ['x*exp(x)', 'exp(x) + x*exp(x)'], ['x^2*sin(x)', '2x*sin(x) + x^2*cos(x)'], ['x*ln(x)', 'ln(x) + 1'],
  ['sin(x)/x', '(x*cos(x) - sin(x))/x^2'], ['(x+1)/(x-1)', '-2/(x-1)^2'], ['exp(x^2)', '2x*exp(x^2)'],
  ['sqrt(x^2+1)', 'x/sqrt(x^2+1)'], ['ln(x^2+1)', '2x/(x^2+1)'], ['atan(x)', '1/(1+x^2)'], ['asin(x)', '1/sqrt(1-x^2)'],
  ['sinh(x)', 'cosh(x)'], ['x^x', 'x^x*(ln(x)+1)'], ['sin(x)^2', '2sin(x)cos(x)'], ['cos(x^2)', '-2x*sin(x^2)'],
  ['1/(x^2+1)', '-2x/(x^2+1)^2'], ['abs(x)', 'x/abs(x)'], ['exp(-x)', '-exp(-x)'], ['x^(1/2)', '1/(2sqrt(x))'],
  ['3/x^2', '-6/x^3'], ['2sqrt(x)', '1/sqrt(x)'], ['ln(abs(x))', '1/x'], ['sec(x)', 'sec(x)tan(x)'],
];

describe('derivadas: corrección y legibilidad', () => {
  it('hay al menos 40 casos', () => expect(CASES.length).toBeGreaterThanOrEqual(40));
  for (const [f, want] of CASES) {
    it(`d/dx ${f}`, () => {
      const d = toExpr(simplify(diff(f, 'x')));
      expect(equivalent(d, want, { vars: ['x'] }), `${d} vs ${want}`).toBe(true);
      expect(d, 'sin 1* ni ^1').not.toMatch(/(^|[^\d.])1\*|\^1(?!\d)|\+ -|\*\*/);
    });
  }
});
