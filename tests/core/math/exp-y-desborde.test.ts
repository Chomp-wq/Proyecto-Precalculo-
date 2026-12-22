import { describe, expect, it } from 'vitest';
import { ans } from '@/content/kit';
import { checkAnswer, compile, nIntegrateInfo, nLimit, toLatex } from '@/core/math';

describe('exp(x) se escribe como potencia de e', () => {
  it('casos', () => {
    const c: [string, string][] = [
      ['exp(x) - 3', 'e^{x}-3'],
      ['2exp(-x^2)', '2e^{-x^{2}}'],
      ['exp(x)^2', '\\left(e^{x}\\right)^{2}'],
      ['x*exp(x)', 'xe^{x}'],
    ];
    for (const [a, b] of c) expect(toLatex(a), a).toBe(b);
  });
});

describe('límites en infinito de funciones que se desbordan', () => {
  const E = Math.exp;
  it('cocientes de exponenciales', () => {
    expect(nLimit((x) => (3 * E(x) + 1) / (2 * E(x) - 5), Infinity)).toBeCloseTo(1.5, 8);
    expect(nLimit((x) => (3 * E(-x) + 1) / (2 * E(-x) - 5), -Infinity)).toBeCloseTo(1.5, 8);
    expect(nLimit((x) => (E(2 * x) - 4) / (5 * E(2 * x) + E(x)), Infinity)).toBeCloseTo(0.2, 8);
    expect(nLimit((x) => (E(x) - E(-x)) / (E(x) + E(-x)), Infinity)).toBeCloseTo(1, 8);
  });
  it('no inventa límites', () => {
    expect(nLimit((x) => Math.sin(x), Infinity)).toBeNaN();
    expect(nLimit((x) => (Math.sin(x) * E(x)) / E(x), Infinity)).toBeNaN();
    expect(nLimit((x) => (x * E(x)) / E(x), Infinity)).not.toBeCloseTo(700, 0);
  });
});

describe('antiderivadas definidas lejos del origen', () => {
  it('se reconoce la constante con el dominio de la respuesta', () => {
    const s = ans.antiderivative('-arcsin(x + 4)', { domain: { x: [-4.8, -3.2] } });
    expect(checkAnswer(s, '-arcsin(x + 4) + C').verdict).toBe('correct');
    expect(checkAnswer(s, 'arccos(x + 4) + C').verdict).toBe('correct');
    expect(checkAnswer(s, '-arcsin(x + 4)').verdict).toBe('almost');
    expect(checkAnswer(s, 'arcsin(x + 4) + C').verdict).toBe('incorrect');
  });
});

describe('antiderivadas y potenciales con valores enormes o dominios angostos', () => {
  const V = (s: Parameters<typeof checkAnswer>[0], a: string): string => checkAnswer(s, a).verdict;
  it('respuestas correctas', () => {
    expect(V(ans.potential('(1/3)e^(3x)'), '(1/3)e^(3x) + C')).toBe('correct');
    expect(V(ans.potential('x^2*e^(y*z)', { vars: ['x', 'y', 'z'] }), 'x^2*e^(y*z) + C')).toBe('correct');
    expect(V(ans.antiderivative('(1/6)e^(2x^3)'), 'e^(2x^3)/6 + C')).toBe('correct');
    expect(V(ans.antiderivative('x*asin(5x) + (1/5)sqrt(1 - 25x^2)'), 'x*arcsen(5x) + sqrt(1 - 25x^2)/5 + C')).toBe('correct');
    expect(V(ans.antiderivative('ln(x - 20)'), 'ln(x - 20) + C')).toBe('correct');
  });
  it('las incorrectas siguen siéndolo', () => {
    expect(V(ans.potential('(1/3)e^(3x)'), 'e^(3x) + C')).toBe('incorrect');
    expect(V(ans.antiderivative('(1/6)e^(2x^3)'), 'e^(2x^3) + C')).toBe('incorrect');
    expect(V(ans.antiderivative('(1/9)e^(9x)'), 'e^(9x)/9')).toBe('almost');
    expect(V(ans.antiderivative('x*asin(5x) + (1/5)sqrt(1 - 25x^2)'), 'x*arcsen(5x) + C')).toBe('incorrect');
  });
});

describe('integrales impropias', () => {
  const INF = Infinity;
  const info = (f: string, a: number, b: number) => {
    const g = compile(f, ['x']);
    return nIntegrateInfo((x) => g(x), a, b);
  };
  const OK: [string, number, number, number][] = [
    ['1/sqrt(x)', 0, 1, 2],
    ['1/sqrt(x - 2)', 2, 6, 4],
    ['1/sqrt(4 - x)', 0, 4, 4],
    ['1/sqrt(1 - x^2)', 0, 1, Math.PI / 2],
    ['1/sqrt(1 - x^2)', -1, 1, Math.PI],
    ['ln(x)/sqrt(x)', 0, 1, -4],
    ['x^(-0.9)', 0, 1, 10],
    ['1/sqrt(abs(x - 1))', 0, 10, 8],
    ['1/cbrt(x - 1)^2', 0, 9, 9],
    ['1/cbrt(3x - 1)', 0, 3, 1.5],
    ['1/x^1.1', 1, INF, 10],
    ['x^(-3/2)', 4, INF, 1],
    ['1/(x*ln(x)^2)', 2, INF, 1 / Math.LN2],
    ['ln(x)/x^2', 1, INF, 1],
    ['1/(sqrt(x)*(1 + x))', 0, INF, Math.PI],
    ['x^2*e^(-x)', 0, INF, 2],
    ['e^(x)', -INF, 1, Math.E],
    ['1/(x^2 + 4x + 13)', -INF, INF, Math.PI / 3],
    ['e^(-x)*cos(x)', 0, INF, 0.5],
    ['sin(x)/x', 1, INF, 0.6247132564277136],
  ];
  it.each(OK)('∫ %s de %s a %s = %s', (f, a, b, v) => {
    const r = info(f, a, b);
    expect(r.status).toBe('ok');
    expect(Math.abs(r.value - v)).toBeLessThan(1e-6 * (1 + Math.abs(v)));
  });
  const BAD: [string, number, number][] = [
    ['1/x', 0, 1], ['1/x^2', 0, 1], ['1/x', 1, INF], ['1/sqrt(x)', 1, INF], ['1/(x*ln(x))', 2, INF], ['1/(1 - x)', 0, 1], ['1/(x - 1)^2', 0, 3],
    ['1/(x - 1)', 0, 3], ['1/x^2', -1, 1], ['1/x', -1, 1], ['cos(x)', 0, INF], ['sin(x)', 0, INF], ['x/(x^2 + 1)', 0, INF], ['x', -INF, INF], ['1/(1 + e^(-x))', 0, INF],
    ['sec(x)^2', 0, Math.PI / 2], ['1/((x - 1)*(x - 3))', 0, 2], ['1/x^0.99', 1, INF], ['1/(3x - 1)^2', 0, 1], ['ln(x)/x', 1, INF],
  ];
  it.each(BAD)('∫ %s de %s a %s no converge', (f, a, b) => {
    expect(info(f, a, b).status).not.toBe('ok');
  });
});

describe('menos delante de un producto', () => {
  it('no lleva paréntesis de más', () => {
    expect(toLatex('-(3*sin(x))')).toBe(String.raw`-3\operatorname{sen}\left(x\right)`);
    expect(toLatex('-(2x*(x+1))')).toBe(String.raw`-2x\left(x+1\right)`);
  });
  it('los conserva donde hacen falta', () => {
    expect(toLatex('-(x+1)')).toBe(String.raw`-\left(x+1\right)`);
    expect(toLatex('2*(-(3*x))')).toContain(String.raw`\left(-3x\right)`);
    expect(toLatex('-((-2)*x)')).toBe(String.raw`-\left(-2x\right)`);
  });
});
