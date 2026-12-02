import { describe, expect, it } from 'vitest';
import { compareExpr, equivalent } from '@/core/math';

describe('equivalencia: sí equivalentes', () => {
  it.each([
    ['x^2-1', '(x-1)(x+1)'],
    ['2x+2', '2(x+1)'],
    ['(x+1)^2', 'x^2+2x+1'],
    ['x*x', 'x^2'],
    ['1/x', 'x^-1'],
    ['sqrt(x)', 'x^(1/2)'],
    ['cbrt(x)', 'x^(1/3)'],
    ['x/2', '0.5x'],
    ['(x^2-4)/(x-2)', 'x+2'],
    ['1-sin(x)^2', 'cos(x)^2'],
    ['sin(2x)', '2sin(x)cos(x)'],
    ['cos(2x)', 'cos(x)^2-sin(x)^2'],
    ['cos(2x)', '1-2sin(x)^2'],
    ['tan(x)', 'sin(x)/cos(x)'],
    ['sec(x)', '1/cos(x)'],
    ['1+tan(x)^2', 'sec(x)^2'],
    ['1+cot(x)^2', 'csc(x)^2'],
    ['sin(x+y)', 'sin(x)cos(y)+cos(x)sin(y)'],
    ['sin(pi/2-x)', 'cos(x)'],
    ['ln(x^2)', '2ln(x)'],
    ['ln(x*y)', 'ln(x)+ln(y)'],
    ['ln(x/y)', 'ln(x)-ln(y)'],
    ['log_2(x)', 'ln(x)/ln(2)'],
    ['log(x)', 'ln(x)/ln(10)'],
    ['e^(2x)', '(e^x)^2'],
    ['e^(x+1)', 'e*e^x'],
    ['2^x*2^x', '4^x'],
    ['sqrt(x^2)', 'abs(x)'],
    ['|x|', 'sqrt(x^2)'],
    ['sqrt(12)', '2sqrt(3)'],
    ['1/sqrt(2)', 'sqrt(2)/2'],
    ['x^2-4x+4', '(x-2)^2'],
    ['(a+b)^2', 'a^2+2ab+b^2'],
    ['xy+x', 'x(y+1)'],
    ['n!/(n-1)!', 'n'],
    ['3/4+1/6', '11/12'],
    ['(x+1)/(x^2-1)', '1/(x-1)'],
  ])('%s ≡ %s', (a, b) => {
    expect(equivalent(a, b)).toBe(true);
  });
});

describe('equivalencia: identidades con variables declaradas', () => {
  it.each([
    ['sin(x)^2+cos(x)^2', '1', undefined],
    ['cosh(x)^2-sinh(x)^2', '1', undefined],
    ['atan(x)+acot(x)', 'pi/2', undefined],
    ['asin(x)+acos(x)', 'pi/2', [-1, 1]],
    ['exp(ln(x))', 'x', [0.1, 5]],
    ['ln(exp(x))', 'x', undefined],
    ['log_3(3^x)', 'x', undefined],
  ] as [string, string, [number, number] | undefined][])('%s ≡ %s', (a, b, dom) => {
    expect(equivalent(a, b, { vars: ['x'], ...(dom ? { domain: { x: dom } } : {}) })).toBe(true);
  });
  it('sin^2 + cos^2 no vale 2', () => {
    expect(equivalent('sin(x)^2+cos(x)^2', '2', { vars: ['x'] })).toBe(false);
  });
});

describe('equivalencia: parecidas pero NO equivalentes', () => {
  it.each([
    ['(x+1)^2', 'x^2+1'],
    ['x^2+x^2', 'x^4'],
    ['sin(x)^2', 'sin(x^2)'],
    ['sin(2x)', '2sin(x)'],
    ['cos(2x)', '2cos(x)'],
    ['ln(x+y)', 'ln(x)+ln(y)'],
    ['ln(x^2)', 'ln(x)^2'],
    ['sqrt(x^2)', 'x'],
    ['sqrt(x+y)', 'sqrt(x)+sqrt(y)'],
    ['e^(x+1)', 'e^x+1'],
    ['1/(x+y)', '1/x+1/y'],
    ['x^2', 'x^3'],
    ['x^2-1', '(x-1)^2'],
    ['tan(x)', 'sin(x)'],
    ['sin(x)', 'cos(x)'],
    ['2^x', 'x^2'],
    ['log_2(x)', 'log_3(x)'],
    ['x/(x+1)', 'x/x+1'],
    ['1/2x', '1/(2x)'],
    ['x+1.000001', 'x+1'],
    ['pi', '3.14'],
    ['(x^2-4)/(x-2)', 'x-2'],
    ['3/4+1/6', '3/10'],
  ])('%s ≢ %s', (a, b) => {
    expect(equivalent(a, b)).toBe(false);
  });
});

describe('compareExpr: dominios y detalle', () => {
  it('estudiante definido en menos dominio: coincide donde ambas están pero no es equal', () => {
    // esperada sqrt(x^2) (definida en todo R); estudiante sqrt(x)^2 solo en x ≥ 0 ⇒ coincide donde ambas, dominio menor
    const r = compareExpr('sqrt(x)^2', 'abs(x)');
    expect(r.agreeWhereBothDefined).toBe(true);
    expect(r.studentUndefinedShare).toBeGreaterThan(0.3);
    expect(r.equal).toBe(false);
  });
  it('ln(x^2) vs 2ln(x) con dominio completo: dominio menor', () => {
    const r = compareExpr('2ln(x)', 'ln(x^2)');
    expect(r.agreeWhereBothDefined).toBe(true);
    expect(r.studentUndefinedShare).toBeGreaterThan(0.3);
    expect(r.equal).toBe(false);
  });
  it('con domain explícito sí son equivalentes', () => {
    const r = compareExpr('2ln(x)', 'ln(x^2)', { domain: { x: [0.5, 5] } });
    expect(r.equal).toBe(true);
    expect(r.studentUndefinedShare).toBe(0);
  });
  it('domain que evita los polos', () => {
    expect(equivalent('1/(x-1)', '1/(x-1)', { domain: { x: [2, 5] } })).toBe(true);
    expect(equivalent('sqrt(x-5)', 'sqrt(x-5)', { domain: { x: [5, 9] } })).toBe(true);
  });
  it('esperada con dominio restringido por sí misma (raíz de x-5)', () => {
    expect(equivalent('sqrt(x-5)', 'sqrt(x-5)')).toBe(true);
    expect(equivalent('sqrt(x-5)+1', 'sqrt(x-5)')).toBe(false);
  });
  it('variables desconocidas', () => {
    const r = compareExpr('x+y', 'x+1');
    expect(r.unknownVars).toEqual(['y']);
    expect(r.equal).toBe(false);
    expect(compareExpr('x+y', 'x+1', { vars: ['y'] }).unknownVars).toEqual([]);
  });
  it('variables n, k, m se muestrean como enteros', () => {
    expect(equivalent('n!*(n+1)', '(n+1)!')).toBe(true);
    expect(equivalent('(-1)^n', 'cos(pi*n)')).toBe(true);
    expect(equivalent('(-1)^k', '1')).toBe(false);
    expect(equivalent('n(n+1)/2', '(n^2+n)/2')).toBe(true);
  });
  it('integerVars personalizadas', () => {
    expect(equivalent('(-1)^j', 'cos(pi*j)', { integerVars: ['j'] })).toBe(true);
    expect(equivalent('(-1)^j', 'cos(pi*j)')).toBe(false);
  });
  it('sin variables: compara valores', () => {
    expect(equivalent('sqrt(2)/2', '1/sqrt(2)')).toBe(true);
    expect(equivalent('sqrt(2)/2', '0.7')).toBe(false);
    expect(equivalent('2^3', '8')).toBe(true);
  });
  it('multivariable', () => {
    expect(equivalent('x^2-y^2', '(x-y)(x+y)')).toBe(true);
    expect(equivalent('x^2-y^2', '(x-y)^2')).toBe(false);
    expect(equivalent('sin(x)cos(y)', '(sin(x+y)+sin(x-y))/2')).toBe(true);
  });
  it('es determinista', () => {
    const a = compareExpr('x^2+1', 'x^2+1.0000001');
    const b = compareExpr('x^2+1', 'x^2+1.0000001');
    expect(a).toEqual(b);
  });
  it('expresiones inválidas no son equivalentes', () => {
    expect(equivalent('x+', 'x')).toBe(false);
  });
  it('esperada nunca definida', () => {
    const r = compareExpr('x', 'sqrt(-1-x^2)');
    expect(r.equal).toBe(false);
    expect(r.studentUndefinedShare).toBe(1);
  });
  it('tolerancia relativa: valores grandes', () => {
    expect(equivalent('1.0*x^8', 'x^8')).toBe(true);
    expect(equivalent('x^8*(1+0.00000001)', 'x^8')).toBe(true);
    expect(equivalent('x^8*(1+0.0001)', 'x^8')).toBe(false);
  });
});
