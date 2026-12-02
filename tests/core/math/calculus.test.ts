import { describe, expect, it } from 'vitest';
import { compile, diff, evaluate, formatNumber, nDeriv, nIntegrate, nLimit, parse, simplify, toExpr, variables } from '@/core/math';

const rel = (a: number, b: number, tol: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(tol * Math.max(1, Math.abs(b)));

describe('formatNumber', () => {
  it('decimal limpio', () => {
    expect(formatNumber(3)).toBe('3');
    expect(formatNumber(3.5)).toBe('3.5');
    expect(formatNumber(0.1 + 0.2)).toBe('0.3');
    expect(formatNumber(1 / 3)).toBe('0.333333');
    expect(formatNumber(1 / 3, 3)).toBe('0.333');
    expect(formatNumber(2 / 3, 2)).toBe('0.67');
    expect(formatNumber(-0)).toBe('0');
    expect(formatNumber(-2.5)).toBe('-2.5');
    expect(formatNumber(100)).toBe('100');
    expect(formatNumber(1234567.891, 2)).toBe('1234567.89');
    expect(formatNumber(1e10)).toBe('10000000000');
    expect(formatNumber(0.000001)).toBe('0.000001');
    expect(formatNumber(1.0000000001, 6)).toBe('1');
  });
  it('especiales', () => {
    expect(formatNumber(Infinity)).toBe('∞');
    expect(formatNumber(-Infinity)).toBe('-∞');
    expect(formatNumber(NaN)).toBe('indefinido');
  });
  it('no usa notación exponencial para tamaños normales', () => {
    expect(formatNumber(123456789012)).not.toMatch(/e/);
    expect(formatNumber(0.00012345, 8)).toBe('0.00012345');
  });
  it('tamaños diminutos conservan cifras', () => {
    expect(Number(formatNumber(1e-9, 6))).toBeCloseTo(1e-9, 15);
  });
});

describe('simplify', () => {
  const S = (s: string) => toExpr(simplify(s));
  it.each([
    ['0+x', 'x'],
    ['x+0', 'x'],
    ['1*x', 'x'],
    ['x*1', 'x'],
    ['0*x', '0'],
    ['x*0+3', '3'],
    ['x^1', 'x'],
    ['x^0', '1'],
    ['1^x', '1'],
    ['2+3', '5'],
    ['2*3', '6'],
    ['2*3*x', '6*x'],
    ['x*2*3', '6*x'],
    ['x+x', '2*x'],
    ['2x+3x', '5*x'],
    ['x-x', '0'],
    ['x*x', 'x^2'],
    ['x*x^2', 'x^3'],
    ['x^2/x', 'x'],
    ['x/x', '1'],
    ['(x+1)*0', '0'],
    ['3/6', '1/2'],
    ['1/2+1/3', '5/6'],
    ['1/2*4', '2'],
    ['2^3', '8'],
    ['2^-1', '1/2'],
    ['4^(1/2)', '2'],
    ['sqrt(16)', '4'],
    ['sqrt(2)', 'sqrt(2)'],
    ['x*3', '3*x'],
    ['-(x+1)', '-x-1'],
    ['x-(-3)', 'x+3'],
    ['2*(x+1)', '2*(x+1)'],
    ['ln(1)', '0'],
    ['ln(e)', '1'],
    ['exp(0)', '1'],
    ['exp(ln(x))', 'x'],
    ['sin(0)+cos(0)', '1'],
    ['abs(-5)', '5'],
    ['x^2*x^-2', '1'],
    ['2x/4', 'x/2'],
    ['(x^2)^3', 'x^6'],
    ['3!', '6'],
    ['y*x+x*y', '2*y*x'],
    ['1+x+2', 'x+3'],
  ])('%s → %s', (src, out) => {
    expect(S(src)).toBe(out);
  });
  it('conserva el valor numérico', () => {
    const exprs = [
      'x^2+3x-5+2x^2', '(x+1)^2-x^2', 'x/2+x/3', '2*x*3*y/4', 'sin(x)*sin(x)+cos(x)^2', 'x*x*x/x',
      '-(x-1)-(2-x)', 'e^x*e^x', '3/(x*6)', '(2x)^2', '2x^-1*x',
    ];
    for (const e of exprs) {
      const s = simplify(e);
      for (const x of [0.7, 1.3, 2.9, -1.4]) {
        const a = evaluate(e, { x, y: 1.7 });
        const b = evaluate(s, { x, y: 1.7 });
        if (Number.isNaN(a)) expect(b).toBeNaN();
        else rel(b, a, 1e-9);
      }
    }
  });
  it('es idempotente', () => {
    for (const e of ['x+x+2*x', '3/(6x)', 'x*x^2*3', '(x+1)(x-1)+1-1']) {
      const once = toExpr(simplify(e));
      expect(toExpr(simplify(once))).toBe(once);
    }
  });
});

describe('diff verificada contra nDeriv', () => {
  // [expresión, puntos de prueba]
  const cases: [string, number[]][] = [
    ['x^3', [-2, 0.5, 3]],
    ['3x^2-5x+2', [-1, 2]],
    ['x^(1/2)', [0.5, 4]],
    ['1/x', [0.5, -2]],
    ['sqrt(x^2+1)', [-1.5, 0.3, 2]],
    ['sin(x)', [0.3, 2]],
    ['cos(2x)', [0.7, 3]],
    ['tan(x)', [0.4, -1]],
    ['cot(x)', [0.6, 2]],
    ['sec(x)', [0.4, 1]],
    ['csc(x)', [0.7, 2]],
    ['asin(x)', [0.3, -0.6]],
    ['acos(x)', [0.2, -0.5]],
    ['atan(x)', [-2, 1.5]],
    ['acot(x)', [-2, 0.5]],
    ['asec(x)', [2, 3.5]],
    ['acsc(x)', [2, -3]],
    ['sinh(x)', [0.5, -1]],
    ['cosh(x)', [0.5, -1]],
    ['tanh(x)', [0.5, -1]],
    ['asinh(x)', [0.5, -2]],
    ['acosh(x)', [1.5, 3]],
    ['atanh(x)', [0.3, -0.7]],
    ['e^x', [0, 1.2]],
    ['e^(2x)', [0.3, -1]],
    ['exp(-x^2)', [0.5, 1.5]],
    ['ln(x)', [0.5, 3]],
    ['ln(x^2+1)', [-1, 2]],
    ['log(x)', [0.5, 5]],
    ['log_2(x)', [0.7, 4]],
    ['2^x', [0.5, 2]],
    ['x^x', [0.5, 2]],
    ['x^2*sin(x)', [0.8, 2.5]],
    ['sin(x)/x', [0.8, 2.5]],
    ['(x^2+1)/(x-1)', [2, 3.5]],
    ['sin(x)^2', [0.4, 1.9]],
    ['sin(cos(x))', [0.4, 1.9]],
    ['abs(x)', [-2, 1.5]],
    ['cbrt(x)', [-2, 3]],
    ['root(4, x)', [2, 5]],
    ['x*ln(x)', [0.5, 2]],
    ['(3x+1)^5', [0.2, -0.1]],
    ['atan(x)/sqrt(x)', [0.5, 2]],
    ['e^x*cos(x)', [0.5, 1.4]],
    ['ln(sin(x))', [0.5, 2]],
    ['1/(1+x^2)', [-1, 0.6]],
    ['x^(sin(x))', [0.5, 2]],
    ['log_x(5)', []],
  ];
  const valid = cases.filter(([, pts]) => pts.length > 0);
  it('hay al menos 30 funciones', () => {
    expect(valid.length).toBeGreaterThanOrEqual(30);
  });
  it.each(valid)('d/dx %s', (src, pts) => {
    const d = diff(src);
    const f = compile(src, ['x']);
    const g = compile(d, ['x']);
    for (const x of pts) {
      const numeric = nDeriv(f, x);
      const symbolic = g(x);
      expect(Number.isFinite(symbolic)).toBe(true);
      rel(symbolic, numeric, 1e-6);
    }
  });
  it('la derivada queda simplificada', () => {
    expect(toExpr(diff('x^3'))).toBe('3*x^2');
    expect(toExpr(diff('3x^2-5x+2'))).toBe('6*x-5');
    expect(toExpr(diff('5'))).toBe('0');
    expect(toExpr(diff('x'))).toBe('1');
    expect(toExpr(diff('sin(x)'))).toBe('cos(x)');
    expect(toExpr(diff('e^x'))).toBe('e^x');
    expect(toExpr(diff('ln(x)'))).toBe('1/x');
    expect(toExpr(diff('2x+7'))).toBe('2');
  });
  it('respecto de otra variable', () => {
    expect(toExpr(diff('x^2*y^3', 'y'))).toBe('3*x^2*y^2');
    expect(evaluate(diff('x*y+y^2', 'y'), { x: 2, y: 3 })).toBe(8);
    expect(toExpr(diff('t^2', 't'))).toBe('2*t');
    expect(toExpr(diff('t^2'))).toBe('2*t');
  });
  it('derivadas de orden superior', () => {
    expect(toExpr(diff(diff('x^4')))).toBe('12*x^2');
    rel(evaluate(diff(diff('sin(x)')), { x: 1 }), -Math.sin(1), 1e-12);
  });
  it('el factorial no se deriva', () => {
    expect(() => diff('x!')).toThrow();
  });
  it('variables de la derivada no aparecen de la nada', () => {
    expect(variables(diff('x^2+3x'))).toEqual(['x']);
  });
});

describe('nDeriv', () => {
  it('orden 1, 2 y 3', () => {
    rel(nDeriv(Math.sin, 1), Math.cos(1), 1e-8);
    rel(nDeriv(Math.sin, 1, 2), -Math.sin(1), 1e-6);
    rel(nDeriv(Math.sin, 1, 3), -Math.cos(1), 1e-5);
    rel(nDeriv((x) => x ** 3, 2, 2), 12, 1e-7);
    rel(nDeriv((x) => x ** 3, 2, 3), 6, 1e-5);
    rel(nDeriv(Math.exp, 0.5), Math.exp(0.5), 1e-8);
  });
  it('cerca del borde del dominio', () => {
    rel(nDeriv(Math.log, 0.05), 20, 1e-6);
    rel(nDeriv(Math.sqrt, 0.01), 5, 1e-6);
  });
  it('no definida → NaN', () => {
    expect(nDeriv(() => NaN, 1)).toBeNaN();
    expect(nDeriv(Math.log, -1)).toBeNaN();
  });
});

describe('nIntegrate', () => {
  it('integrales propias', () => {
    rel(nIntegrate((x) => x * x, 0, 3), 9, 1e-10);
    rel(nIntegrate(Math.sin, 0, Math.PI), 2, 1e-10);
    rel(nIntegrate(Math.exp, 0, 1), Math.E - 1, 1e-10);
    rel(nIntegrate((x) => 1 / x, 1, Math.E), 1, 1e-10);
    rel(nIntegrate((x) => Math.sqrt(1 - x * x), -1, 1), Math.PI / 2, 1e-8);
    rel(nIntegrate((x) => Math.sin(10 * x) ** 2, 0, 2 * Math.PI), Math.PI, 1e-9);
  });
  it('orden inverso y vacío', () => {
    rel(nIntegrate((x) => x, 2, 0), -2, 1e-10);
    expect(nIntegrate((x) => x, 1, 1)).toBe(0);
  });
  it('impropias: límites infinitos', () => {
    rel(nIntegrate((x) => Math.exp(-x), 0, Infinity), 1, 1e-8);
    rel(nIntegrate((x) => 1 / (x * x), 1, Infinity), 1, 1e-8);
    rel(nIntegrate((x) => Math.exp(-x * x), -Infinity, Infinity), Math.sqrt(Math.PI), 1e-8);
    rel(nIntegrate((x) => Math.exp(x), -Infinity, 0), 1, 1e-8);
    rel(nIntegrate((x) => 1 / (1 + x * x), -Infinity, Infinity), Math.PI, 1e-8);
    rel(nIntegrate((x) => x * Math.exp(-x), 0, Infinity), 1, 1e-8);
  });
  it('impropias: singularidades integrables en los extremos', () => {
    rel(nIntegrate((x) => 1 / Math.sqrt(x), 0, 1), 2, 1e-7);
    rel(nIntegrate((x) => Math.log(x), 0, 1), -1, 1e-7);
    rel(nIntegrate((x) => 1 / Math.sqrt(1 - x * x), -1, 1), Math.PI, 1e-6);
  });
  it('divergentes → NaN', () => {
    expect(nIntegrate((x) => 1 / x, 1, Infinity)).toBeNaN();
    expect(nIntegrate((x) => 1 / x, 0, 1)).toBeNaN();
    expect(nIntegrate((x) => 1 / (x * x), 0, 1)).toBeNaN();
  });
  it('no definida → NaN', () => {
    expect(nIntegrate(Math.log, -1, 1)).toBeNaN();
  });
  it('discontinuidad removible en un nodo', () => {
    rel(nIntegrate((x) => (x === 0 ? NaN : Math.sin(x) / x), -1, 1), 1.8921661407343662, 1e-9);
  });
  it('compone con compile', () => {
    const f = compile('x^2*e^(-x)', ['x']);
    rel(nIntegrate(f, 0, Infinity), 2, 1e-8);
  });
});

describe('nLimit', () => {
  it('límites finitos clásicos', () => {
    rel(nLimit((x) => Math.sin(x) / x, 0), 1, 1e-7);
    rel(nLimit((x) => (1 - Math.cos(x)) / (x * x), 0), 0.5, 1e-6);
    rel(nLimit((x) => (Math.exp(x) - 1) / x, 0), 1, 1e-7);
    rel(nLimit((x) => (x * x - 1) / (x - 1), 1), 2, 1e-7);
    rel(nLimit((x) => Math.pow(1 + x, 1 / x), 0), Math.E, 1e-6);
    rel(nLimit((x) => (Math.sqrt(x + 4) - 2) / x, 0), 0.25, 1e-7);
    rel(nLimit((x) => x * x, 3), 9, 1e-9);
    rel(nLimit((x) => Math.tan(x) / x, 0), 1, 1e-6);
  });
  it('límites al infinito', () => {
    rel(nLimit((x) => (3 * x * x + 1) / (x * x - 5), Infinity), 3, 1e-6);
    rel(nLimit((x) => (2 * x + 1) / (x - 3), -Infinity), 2, 1e-6);
    rel(nLimit((x) => Math.pow(1 + 1 / x, x), Infinity), Math.E, 1e-5);
    rel(nLimit((x) => Math.exp(-x), Infinity), 0, 1e-6);
    rel(nLimit((x) => Math.atan(x), Infinity), Math.PI / 2, 1e-6);
    rel(nLimit((x) => Math.sqrt(x * x + x) - x, Infinity), 0.5, 1e-5);
  });
  it('teorema del sándwich (envolventes)', () => {
    rel(nLimit((x) => Math.sin(x) / x, Infinity), 0, 1e-5);
    rel(nLimit((x) => Math.cos(x) / x, -Infinity), 0, 1e-5);
    rel(nLimit((x) => x * Math.sin(1 / x), 0), 0, 1e-5);
    rel(nLimit((x) => x * x * Math.sin(1 / x), 0), 0, 1e-5);
    rel(nLimit((x) => Math.sin(x) / (x * x), Infinity), 0, 1e-5);
    rel(nLimit((x) => (2 * x + Math.sin(x)) / x, Infinity), 2, 1e-4);
  });
  it('pendientes grandes y cancelación', () => {
    rel(nLimit((x) => (Math.exp(100 * x) - 1) / x, 0), 100, 1e-5);
    rel(nLimit((x) => (Math.sin(x) - x) / (x * x * x), 0), -1 / 6, 1e-4);
    rel(nLimit((x) => (Math.sqrt(1 + x) - 1) / x, 0), 0.5, 1e-6);
    rel(nLimit((x) => Math.log(1 + x) / x, 0), 1, 1e-6);
    rel(nLimit((x) => (Math.pow(x, 3) - 8) / (x - 2), 2), 12, 1e-6);
    rel(nLimit((x) => Math.pow(x, x), 0, 'right'), 1, 1e-4);
    rel(nLimit((x) => x * Math.log(x), 0, 'right'), 0, 1e-6);
  });
  it('divergencia', () => {
    expect(nLimit((x) => 1 / (x * x), 0)).toBe(Infinity);
    expect(nLimit((x) => -1 / (x * x), 0)).toBe(-Infinity);
    expect(nLimit((x) => 1 / x, 0, 'right')).toBe(Infinity);
    expect(nLimit((x) => 1 / x, 0, 'left')).toBe(-Infinity);
    expect(nLimit((x) => x * x, Infinity)).toBe(Infinity);
    expect(nLimit((x) => -x * x * x, Infinity)).toBe(-Infinity);
    expect(nLimit((x) => Math.log(x), 0, 'right')).toBe(-Infinity);
    expect(nLimit((x) => Math.log(x), Infinity)).toBe(Infinity);
    expect(nLimit((x) => Math.exp(x), Infinity)).toBe(Infinity);
    expect(nLimit((x) => 1 / (x - 2) ** 2, 2)).toBe(Infinity);
  });
  it('no existe → NaN', () => {
    expect(nLimit((x) => 1 / x, 0)).toBeNaN();
    expect(nLimit((x) => Math.abs(x) / x, 0)).toBeNaN();
    expect(nLimit((x) => Math.sin(1 / x), 0)).toBeNaN();
    expect(nLimit((x) => Math.sin(x), Infinity)).toBeNaN();
    expect(nLimit(Math.sqrt, 0)).toBeNaN();
    expect(nLimit((x) => (x < 0 ? -1 : 1), 0)).toBeNaN();
  });
  it('límites laterales', () => {
    expect(nLimit((x) => Math.abs(x) / x, 0, 'right')).toBe(1);
    expect(nLimit((x) => Math.abs(x) / x, 0, 'left')).toBe(-1);
    expect(nLimit(Math.sqrt, 0, 'right')).toBeCloseTo(0, 6);
    expect(nLimit(Math.sqrt, 0, 'left')).toBeNaN();
    expect(nLimit((x) => (x < 2 ? x + 1 : x * x), 2, 'left')).toBe(3);
    expect(nLimit((x) => (x < 2 ? x + 1 : x * x), 2, 'right')).toBe(4);
    expect(nLimit((x) => (x < 2 ? x + 1 : x * x), 2)).toBeNaN();
  });
  it('compone con compile', () => {
    const f = compile('(x^2-4)/(x-2)', ['x']);
    rel(nLimit(f, 2), 4, 1e-7);
    const g = compile('sin(3x)/x', ['x']);
    rel(nLimit(g, 0), 3, 1e-6);
  });
  it('parse mantiene nodo', () => {
    expect(parse('x').k).toBe('var');
  });
});
