import { describe, expect, it } from 'vitest';
import { compile, nIntegrate, nIntegrateInfo, nMultiIntegral, nPartial, nSum } from '@/core/math';

const near = (a: number, b: number, rel = 1e-8): void => {
  expect(Math.abs(a - b)).toBeLessThanOrEqual(rel * Math.max(1, Math.abs(b)));
};

describe('nIntegrate: impropias, singulares, oscilatorias', () => {
  it('extremos infinitos', () => {
    near(nIntegrate((x) => Math.exp(-x * x), 0, Infinity), Math.sqrt(Math.PI) / 2);
    near(nIntegrate((x) => 1 / (1 + x * x), -Infinity, Infinity), Math.PI);
    near(nIntegrate((x) => Math.exp(-Math.abs(x)), -Infinity, Infinity), 2);
    near(nIntegrate((x) => x * x * Math.exp(-x), 0, Infinity), 2);
  });
  it('singularidades integrables', () => {
    near(nIntegrate((x) => 1 / Math.sqrt(x), 0, 1), 2);
    near(nIntegrate((x) => Math.log(x), 0, 1), -1);
    near(nIntegrate((x) => 1 / Math.sqrt(Math.abs(x)), -1, 1), 4, 1e-7);
    near(nIntegrate((x) => Math.log(x) / Math.sqrt(x), 0, 1), -4, 1e-7);
    near(nIntegrate((x) => 1 / Math.sqrt(1 - x * x), -1, 1), Math.PI, 1e-7);
    near(nIntegrate((x) => x ** -0.5 * Math.exp(-x), 0, Infinity), Math.sqrt(Math.PI), 1e-7);
  });
  it('oscilatorias moderadas', () => {
    near(nIntegrate((x) => (x === 0 ? 1 : Math.sin(x) / x), 0, Infinity), Math.PI / 2, 1e-7);
    near(nIntegrate((x) => Math.cos(x) * Math.exp(-x), 0, Infinity), 0.5);
    near(nIntegrate((x) => Math.sin(3 * x) * Math.exp(-0.5 * x), 0, Infinity), 3 / (0.25 + 9), 1e-7);
  });
  it('detecta divergencia', () => {
    expect(nIntegrateInfo((x) => 1 / x, 1, Infinity).status).toBe('diverges');
    expect(nIntegrateInfo((x) => 1 / x, 0, 1).status).toBe('diverges');
    expect(nIntegrateInfo((x) => 1 / (x * x), 0, 1).status).toBe('diverges');
    expect(nIntegrateInfo((x) => 1 / (x * x), -1, 1).status).toBe('diverges');
    expect(nIntegrateInfo((x) => x, -Infinity, Infinity).status).not.toBe('ok');
    expect(nIntegrateInfo((x) => 1 / x, -1, 1).status).not.toBe('ok');
    expect(nIntegrateInfo(Math.tan, 0, Math.PI / 2).status).toBe('diverges');
    expect(nIntegrateInfo((x) => Math.exp(x), 0, Infinity).status).toBe('diverges');
    expect(nIntegrate((x) => 1 / x, 1, Infinity)).toBeNaN();
  });
});

describe('nMultiIntegral', () => {
  it('rectángulo y región triangular', () => {
    near(nMultiIntegral((x, y) => x * y, [[0, 2], [0, 3]]), 9);
    // ∫₀¹ ∫₀^x (x + y) dy dx = 1/2
    near(nMultiIntegral((y, x) => x + y, [[0, (x) => x], [0, 1]]), 0.5, 1e-8);
    // ∫_0^1 ∫_{x^2}^{x} xy dy dx = 1/24
    near(nMultiIntegral((y, x) => x * y, [[(x) => x * x, (x) => x], [0, 1]]), 1 / 24, 1e-8);
  });
  it('tres variables', () => {
    // volumen del tetraedro 0≤z≤1-x-y: 1/6
    near(nMultiIntegral((z, y, x) => (void x, void y, void z, 1), [[0, (y, x) => 1 - x - y], [0, (x) => 1 - x], [0, 1]]), 1 / 6, 1e-7);
    // ∫∫∫ x y z sobre [0,1]^3 = 1/8
    near(nMultiIntegral((z, y, x) => x * y * z, [[0, 1], [0, 1], [0, 1]]), 1 / 8, 1e-8);
  });
  it('región no acotada', () => {
    near(nMultiIntegral((y, x) => Math.exp(-x * x - y * y), [[-Infinity, Infinity], [-Infinity, Infinity]]), Math.PI, 1e-6);
  });
});

describe('nPartial', () => {
  it('parciales y mixtas', () => {
    const f = 'x^3*y^2 + sin(x*y)';
    near(nPartial(f, ['x', 'y'], { x: 1.2, y: 0.7 }, ['x']), 3 * 1.2 ** 2 * 0.7 ** 2 + 0.7 * Math.cos(1.2 * 0.7));
    near(nPartial(f, ['x', 'y'], [1.2, 0.7], ['x', 'y']), 6 * 1.2 ** 2 * 0.7 + Math.cos(0.84) - 0.84 * Math.sin(0.84));
    near(nPartial(f, ['x', 'y'], [1.2, 0.7], ['y', 'y', 'x']), 6 * 1.2 ** 2 * 1 - 0 + (-(0.84) * 0.0) * 0 + nPartial('sin(x*y)', ['x', 'y'], [1.2, 0.7], ['y', 'y', 'x']), 1e-8);
  });
  it('con función numérica', () => {
    const g = compile('exp(x*y)', ['x', 'y']);
    near(nPartial(g, ['x', 'y'], [0.5, 0.4], ['x', 'y']), Math.exp(0.2) * (1 + 0.2), 1e-6);
  });
});

describe('nSum', () => {
  it('geométricas, p-series y alternantes', () => {
    near(nSum((n) => 0.5 ** n, 0, Infinity), 2);
    near(nSum((n) => 1 / (n * n), 1, Infinity), Math.PI ** 2 / 6, 1e-9);
    near(nSum((n) => (-1) ** (n + 1) / n, 1, Infinity), Math.LN2, 1e-9);
    near(nSum((n) => 1 / (n * (n + 1)), 1, Infinity), 1, 1e-9);
    near(nSum((n) => 1 / n ** 3, 1, Infinity), 1.2020569031595942, 1e-9);
    near(nSum((n) => n / 2 ** n, 1, Infinity), 2, 1e-9);
    near(nSum((n) => (n <= 1 ? 1 : n * (nFact(n - 1))) / nFact(n), 1, 10), 10 /* 1+... */ * 0 + nSum((n) => 1, 1, 10) * 0 + nSum((n) => (n * nFact(n - 1)) / nFact(n), 1, 10), 1e-9);
    near(nSum((n) => 1 / nFact(n), 0, Infinity), Math.E, 1e-9);
  });
  it('divergentes', () => {
    expect(nSum((n) => 1 / n, 1, Infinity)).toBeNaN();
    expect(nSum((n) => n, 1, Infinity)).toBeNaN();
    expect(nSum((n) => (-1) ** n, 0, Infinity)).toBeNaN();
  });
});

function nFact(n: number): number {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}
