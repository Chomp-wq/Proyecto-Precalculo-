import { describe, expect, it } from 'vitest';
import { ans } from '@/content/kit';
import { checkAnswer, nLimit, toLatex } from '@/core/math';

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
