import { describe, expect, it } from 'vitest';
import {
  comb, divisors, factorial, gcd, isPerfectSquare, isPrime, lcm, mod, perm, primeFactors, roundTo,
  simplifyRoot, simplifySqrt,
} from '../../../src/core/gen';

describe('aritmética entera', () => {
  it('gcd / lcm', () => {
    expect(gcd(12, 18)).toBe(6);
    expect(gcd(-12, 18)).toBe(6);
    expect(gcd(0, 5)).toBe(5);
    expect(gcd(0, 0)).toBe(0);
    expect(gcd(7, 13)).toBe(1);
    expect(lcm(4, 6)).toBe(12);
    expect(lcm(-4, 6)).toBe(12);
    expect(lcm(0, 6)).toBe(0);
    expect(() => gcd(1.5, 2)).toThrow();
  });

  it('isPrime', () => {
    const primes = [2, 3, 5, 7, 11, 13, 97, 7919];
    primes.forEach((p) => expect(isPrime(p)).toBe(true));
    [-3, 0, 1, 4, 9, 91, 7917, 2.5].forEach((n) => expect(isPrime(n)).toBe(false));
  });

  it('primeFactors y divisors', () => {
    expect(primeFactors(72)).toEqual([[2, 3], [3, 2]]);
    expect(primeFactors(97)).toEqual([[97, 1]]);
    expect(primeFactors(1)).toEqual([]);
    expect(primeFactors(0)).toEqual([]);
    expect(primeFactors(-12)).toEqual([[2, 2], [3, 1]]);
    expect(divisors(12)).toEqual([1, 2, 3, 4, 6, 12]);
    expect(divisors(36)).toEqual([1, 2, 3, 4, 6, 9, 12, 18, 36]);
    expect(divisors(-6)).toEqual([1, 2, 3, 6]);
    expect(divisors(1)).toEqual([1]);
    expect(divisors(0)).toEqual([]);
  });

  it('propiedad: producto de factores primos = n', () => {
    for (let n = 2; n < 500; n++) {
      expect(primeFactors(n).reduce((a, [p, e]) => a * p ** e, 1)).toBe(n);
    }
  });

  it('isPerfectSquare', () => {
    [0, 1, 4, 49, 144, 10000].forEach((n) => expect(isPerfectSquare(n)).toBe(true));
    [2, 3, 50, -4, 2.25].forEach((n) => expect(isPerfectSquare(n)).toBe(false));
  });

  it('simplifySqrt / simplifyRoot', () => {
    expect(simplifySqrt(72)).toEqual({ coef: 6, radicand: 2 });
    expect(simplifySqrt(16)).toEqual({ coef: 4, radicand: 1 });
    expect(simplifySqrt(7)).toEqual({ coef: 1, radicand: 7 });
    expect(simplifySqrt(0)).toEqual({ coef: 0, radicand: 1 });
    expect(simplifySqrt(1)).toEqual({ coef: 1, radicand: 1 });
    expect(simplifySqrt(50)).toEqual({ coef: 5, radicand: 2 });
    expect(() => simplifySqrt(-4)).toThrow();
    expect(simplifyRoot(54, 3)).toEqual({ coef: 3, radicand: 2 });
    expect(simplifyRoot(-16, 3)).toEqual({ coef: -2, radicand: 2 });
    expect(simplifyRoot(32, 5)).toEqual({ coef: 2, radicand: 1 });
    expect(simplifyRoot(48, 4)).toEqual({ coef: 2, radicand: 3 });
    expect(() => simplifyRoot(-16, 4)).toThrow();
    expect(() => simplifyRoot(8, 1)).toThrow();
  });

  it('propiedad: coef·√radicand = √n', () => {
    for (let n = 0; n < 400; n++) {
      const { coef, radicand } = simplifySqrt(n);
      expect(coef * Math.sqrt(radicand)).toBeCloseTo(Math.sqrt(n), 9);
      // radicando libre de cuadrados
      for (const [, e] of primeFactors(radicand)) expect(e).toBe(1);
    }
  });

  it('factorial / comb / perm', () => {
    expect(factorial(0)).toBe(1);
    expect(factorial(5)).toBe(120);
    expect(factorial(10)).toBe(3628800);
    expect(() => factorial(-1)).toThrow();
    expect(() => factorial(171)).toThrow();
    expect(comb(5, 2)).toBe(10);
    expect(comb(5, 0)).toBe(1);
    expect(comb(5, 5)).toBe(1);
    expect(comb(5, 6)).toBe(0);
    expect(comb(5, -1)).toBe(0);
    expect(comb(30, 15)).toBe(155117520);
    expect(perm(5, 2)).toBe(20);
    expect(perm(5, 0)).toBe(1);
    expect(perm(5, 5)).toBe(120);
    expect(perm(3, 4)).toBe(0);
    for (let n = 0; n < 12; n++) for (let k = 0; k <= n; k++) expect(comb(n, k)).toBe(comb(n, n - k));
  });

  it('roundTo', () => {
    expect(roundTo(3.14159, 2)).toBe(3.14);
    expect(roundTo(1.005, 2)).toBe(1.01);
    expect(roundTo(-1.005, 2)).toBe(-1.01);
    expect(roundTo(2.5)).toBe(3);
    expect(roundTo(-2.5)).toBe(-3);
    expect(roundTo(1234, -2)).toBe(1200);
    expect(roundTo(1e-9, 3)).toBe(0);
    expect(roundTo(-0.0001, 2)).toBe(0);
    expect(Object.is(roundTo(-0.0001, 2), -0)).toBe(false);
    expect(roundTo(0.1 + 0.2, 10)).toBe(0.3);
  });

  it('mod siempre ≥ 0', () => {
    expect(mod(-7, 3)).toBe(2);
    expect(mod(7, 3)).toBe(1);
    expect(mod(6, 3)).toBe(0);
    expect(mod(-6, 3)).toBe(0);
    expect(mod(-1, 360)).toBe(359);
    expect(() => mod(1, 0)).toThrow();
  });
});
