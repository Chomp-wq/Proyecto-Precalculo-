import { describe, expect, it } from 'vitest';
import { compile, evaluate, evaluateComplex, parse } from '@/core/math';

const close = (a: number, b: number, eps = 1e-12) => expect(Math.abs(a - b)).toBeLessThanOrEqual(eps * Math.max(1, Math.abs(b)));

describe('evaluate', () => {
  it('aritmética y precedencia', () => {
    expect(evaluate('1+2*3')).toBe(7);
    expect(evaluate('(1+2)*3')).toBe(9);
    expect(evaluate('2^3^2')).toBe(512);
    expect(evaluate('-2^2')).toBe(-4);
    expect(evaluate('(-2)^2')).toBe(4);
    expect(evaluate('2^-2')).toBe(0.25);
    expect(evaluate('1/2x', { x: 4 })).toBe(2);
    expect(evaluate('10/4')).toBe(2.5);
    expect(evaluate('5!')).toBe(120);
    expect(evaluate('0!')).toBe(1);
    expect(evaluate('3!^2')).toBe(36);
    expect(evaluate('2^3!')).toBe(64);
  });
  it('constantes', () => {
    close(evaluate('pi'), Math.PI);
    close(evaluate('e'), Math.E);
    expect(evaluate('inf')).toBe(Infinity);
    expect(evaluate('-inf')).toBe(-Infinity);
    close(evaluate('3e^x', { x: 1 }), 3 * Math.E);
    expect(evaluate('1/inf')).toBe(0);
  });
  it('variables y ámbito', () => {
    expect(evaluate('x^2+y', { x: 3, y: 1 })).toBe(10);
    expect(evaluate('x_1+x_2', { x_1: 1, x_2: 2 })).toBe(3);
    expect(evaluate('theta', { theta: 2 })).toBe(2);
    expect(evaluate('x')).toBeNaN();
    expect(evaluate('x+y', { x: 1 })).toBeNaN();
  });
  it('funciones trigonométricas, alias y potencias', () => {
    close(evaluate('sin(pi/6)'), 0.5);
    close(evaluate('sen(pi/6)'), 0.5);
    close(evaluate('cos(pi/3)'), 0.5);
    close(evaluate('tan(pi/4)'), 1);
    close(evaluate('cot(pi/4)'), 1);
    close(evaluate('sec(0)'), 1);
    close(evaluate('csc(pi/2)'), 1);
    close(evaluate('sin^2(x)+cos^2(x)', { x: 0.7 }), 1);
    close(evaluate('arcsin(1)'), Math.PI / 2);
    close(evaluate('acos(0)'), Math.PI / 2);
    close(evaluate('arctan(1)'), Math.PI / 4);
    close(evaluate('acot(1)'), Math.PI / 4);
    close(evaluate('asec(2)'), Math.PI / 3);
    close(evaluate('acsc(2)'), Math.PI / 6);
    close(evaluate('sinh(1)'), Math.sinh(1));
    close(evaluate('acosh(2)'), Math.acosh(2));
    close(evaluate('atanh(0.5)'), Math.atanh(0.5));
    close(evaluate('asinh(1)'), Math.asinh(1));
  });
  it('logaritmos y raíces', () => {
    close(evaluate('ln(e^3)'), 3);
    close(evaluate('log(1000)'), 3);
    close(evaluate('log_2(8)'), 3);
    close(evaluate('log_(3)(81)'), 4);
    close(evaluate('log_b(x)', { b: 5, x: 125 }), 3);
    close(evaluate('sqrt(16)'), 4);
    close(evaluate('cbrt(-27)'), -3);
    close(evaluate('root(4, 81)'), 3);
    close(evaluate('root(3, -8)'), -2);
    expect(evaluate('root(2, -4)')).toBeNaN();
    close(evaluate('abs(-3)'), 3);
    close(evaluate('|2-5|'), 3);
    close(evaluate('exp(2)'), Math.exp(2));
  });
  it('NaN si no está definida o no es real', () => {
    expect(evaluate('sqrt(-1)')).toBeNaN();
    expect(evaluate('ln(0)')).toBeNaN();
    expect(evaluate('ln(-2)')).toBeNaN();
    expect(evaluate('1/0')).toBeNaN();
    expect(evaluate('0^0')).toBeNaN();
    expect(evaluate('asin(2)')).toBeNaN();
    expect(evaluate('(-8)^0.5')).toBeNaN();
    expect(evaluate('log_1(5)')).toBeNaN();
    expect(evaluate('(-2)!')).toBeNaN();
    expect(evaluate('cot(0)')).toBeNaN();
  });
  it('potencias fraccionarias de negativos: raíces impares reales', () => {
    close(evaluate('(-8)^(1/3)'), -2);
    close(evaluate('(-8)^(2/3)'), 4);
    expect(evaluate('(-4)^(1/2)')).toBeNaN();
    close(evaluate('(-1)^3'), -1);
  });
  it('lanza MathSyntaxError con texto inválido', () => {
    expect(() => evaluate('2+')).toThrow();
  });
  it('acepta nodos', () => {
    expect(evaluate(parse('x+1'), { x: 1 })).toBe(2);
  });
});

describe('compile', () => {
  it('devuelve cierres rápidos y correctos', () => {
    const f = compile('x^2+y', ['x', 'y']);
    expect(f(3, 1)).toBe(10);
    expect(f(0, 0)).toBe(0);
    const g = compile('sin(x)*cos(x)', ['x']);
    close(g(1), Math.sin(1) * Math.cos(1));
  });
  it('variables fuera de la lista valen NaN', () => {
    expect(compile('x+z', ['x'])(1)).toBeNaN();
    expect(compile('x', ['x'])()).toBeNaN();
  });
  it('no re-parsea: es rápido', () => {
    const f = compile('sin(x)^2+cos(x)^2+sqrt(abs(x))', ['x']);
    const t0 = performance.now();
    let s = 0;
    for (let i = 0; i < 200000; i++) s += f(i * 0.001);
    expect(performance.now() - t0).toBeLessThan(500);
    expect(Number.isFinite(s)).toBe(true);
  });
  it('coincide con evaluate', () => {
    const exprs = ['x^3-2x+1', 'ln(x)/x', 'e^(-x^2)', 'abs(x-1)+x!', 'log_2(x)+root(3,x)', 'atan(x)+acot(x)'];
    for (const e of exprs) {
      const f = compile(e, ['x']);
      for (const x of [0.5, 1, 2, 3.7]) {
        const a = f(x);
        const b = evaluate(e, { x });
        if (Number.isNaN(a)) expect(b).toBeNaN();
        else close(a, b);
      }
    }
  });
});

describe('evaluateComplex', () => {
  it('unidad imaginaria', () => {
    expect(evaluateComplex('i^2')).toEqual({ re: -1, im: 0 });
    expect(evaluateComplex('(1+i)(1-i)')).toEqual({ re: 2, im: 0 });
    expect(evaluateComplex('3+4i')).toEqual({ re: 3, im: 4 });
  });
  it('división y potencias', () => {
    const z = evaluateComplex('(1+i)/(1-i)');
    close(z.re, 0);
    close(z.im, 1);
    const w = evaluateComplex('(2+i)^3');
    close(w.re, 2);
    close(w.im, 11);
  });
  it('funciones', () => {
    const z = evaluateComplex('sqrt(-4)');
    close(z.re, 0);
    close(z.im, 2);
    const e = evaluateComplex('e^(i*pi)');
    close(e.re, -1);
    close(e.im, 0, 1e-12);
    const a = evaluateComplex('abs(3+4i)');
    close(a.re, 5);
    expect(a.im).toBe(0);
  });
  it('variables reales en el ámbito', () => {
    expect(evaluateComplex('x+2i', { x: 1 })).toEqual({ re: 1, im: 2 });
  });
  it('indefinidos → NaN', () => {
    expect(evaluateComplex('1/0').re).toBeNaN();
    expect(evaluateComplex('y').re).toBeNaN();
  });
  it('acepta nodos con i como variable', () => {
    expect(evaluateComplex(parse('2i'))).toEqual({ re: 0, im: 2 });
  });
});
