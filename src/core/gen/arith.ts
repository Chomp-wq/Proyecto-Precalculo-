/** Aritmética entera: mcd, mcm, primos, radicales, combinatoria. */

function assertInt(fn: string, n: number): void {
  if (!Number.isInteger(n)) throw new Error(`${fn}: se esperaba un entero y llegó ${n}`);
}

/**
 * Máximo común divisor (siempre ≥ 0). `gcd(0, 0) = 0`.
 * @example gcd(12, -18) // → 6
 */
export function gcd(a: number, b: number): number {
  assertInt('gcd', a);
  assertInt('gcd', b);
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a;
}

/**
 * Mínimo común múltiplo (≥ 0). `lcm(0, x) = 0`.
 * @example lcm(4, 6) // → 12
 */
export function lcm(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return Math.abs((a / gcd(a, b)) * b);
}

/**
 * ¿Es primo? (falso para enteros < 2 y no enteros).
 * @example isPrime(13) // → true
 */
export function isPrime(n: number): boolean {
  if (!Number.isInteger(n) || n < 2) return false;
  if (n < 4) return true;
  if (n % 2 === 0) return false;
  for (let i = 3; i * i <= n; i += 2) if (n % i === 0) return false;
  return true;
}

/**
 * Factorización prima como pares [primo, exponente], en orden creciente.
 * `|n| < 2` da `[]`.
 * @example primeFactors(72) // → [[2, 3], [3, 2]]
 */
export function primeFactors(n: number): [number, number][] {
  assertInt('primeFactors', n);
  let m = Math.abs(n);
  const out: [number, number][] = [];
  for (let p = 2; p * p <= m; p += p === 2 ? 1 : 2) {
    if (m % p === 0) {
      let e = 0;
      while (m % p === 0) {
        m /= p;
        e++;
      }
      out.push([p, e]);
    }
  }
  if (m > 1) out.push([m, 1]);
  return out;
}

/**
 * Divisores positivos de |n|, en orden creciente (`divisors(0) = []`).
 * @example divisors(12) // → [1, 2, 3, 4, 6, 12]
 */
export function divisors(n: number): number[] {
  assertInt('divisors', n);
  const m = Math.abs(n);
  if (m === 0) return [];
  const small: number[] = [];
  const big: number[] = [];
  for (let i = 1; i * i <= m; i++) {
    if (m % i === 0) {
      small.push(i);
      if (i * i !== m) big.push(m / i);
    }
  }
  return small.concat(big.reverse());
}

/**
 * ¿Es cuadrado perfecto? (enteros ≥ 0).
 * @example isPerfectSquare(49) // → true
 */
export function isPerfectSquare(n: number): boolean {
  if (!Number.isInteger(n) || n < 0) return false;
  const r = Math.round(Math.sqrt(n));
  return r * r === n;
}

/**
 * Extrae del radical todo lo posible: √n = coef·√radicand (n ≥ 0).
 * @example simplifySqrt(72) // → { coef: 6, radicand: 2 }
 * @example simplifySqrt(0)  // → { coef: 0, radicand: 1 }
 */
export function simplifySqrt(n: number): { coef: number; radicand: number } {
  return simplifyRoot(n, 2);
}

/**
 * Raíz de índice `index` simplificada: ⁿ√x = coef·ⁿ√radicand. Con índice impar
 * admite negativos (el signo pasa a `coef`); con índice par y n < 0 lanza Error.
 * @example simplifyRoot(54, 3)  // → { coef: 3, radicand: 2 }   (∛54 = 3∛2)
 * @example simplifyRoot(-16, 3) // → { coef: -2, radicand: 2 }
 */
export function simplifyRoot(n: number, index: number): { coef: number; radicand: number } {
  assertInt('simplifyRoot', n);
  assertInt('simplifyRoot', index);
  if (index < 2) throw new Error(`simplifyRoot: el índice debe ser ≥ 2 (llegó ${index})`);
  let sign = 1;
  if (n < 0) {
    if (index % 2 === 0) throw new Error(`simplifyRoot: raíz de índice par de un negativo (${n})`);
    sign = -1;
    n = -n;
  }
  if (n === 0) return { coef: 0, radicand: 1 };
  let coef = 1;
  let radicand = 1;
  for (const [p, e] of primeFactors(n)) {
    coef *= p ** Math.floor(e / index);
    radicand *= p ** (e % index);
  }
  return { coef: sign * coef, radicand };
}

/**
 * n! (exacto hasta 18!; lanza Error si n < 0, no es entero o n > 170).
 * @example factorial(5) // → 120
 */
export function factorial(n: number): number {
  assertInt('factorial', n);
  if (n < 0 || n > 170) throw new Error(`factorial: n fuera de rango (${n})`);
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

/**
 * Combinaciones C(n, k). Da 0 si k < 0 o k > n.
 * @example comb(5, 2) // → 10
 */
export function comb(n: number, k: number): number {
  assertInt('comb', n);
  assertInt('comb', k);
  if (n < 0) throw new Error(`comb: n negativo (${n})`);
  if (k < 0 || k > n) return 0;
  k = Math.min(k, n - k);
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return Math.round(r);
}

/**
 * Permutaciones P(n, k) = n!/(n−k)!. Da 0 si k < 0 o k > n.
 * @example perm(5, 2) // → 20
 */
export function perm(n: number, k: number): number {
  assertInt('perm', n);
  assertInt('perm', k);
  if (n < 0) throw new Error(`perm: n negativo (${n})`);
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 0; i < k; i++) r *= n - i;
  return r;
}

/**
 * Redondea a `decimals` cifras (mitades se alejan de cero; 1.005 → 1.01).
 * @example roundTo(3.14159, 2) // → 3.14
 */
export function roundTo(x: number, decimals = 0): number {
  if (!Number.isFinite(x)) return x;
  assertInt('roundTo', decimals);
  const s = Math.abs(x);
  const str = String(s);
  let r: number;
  if (str.includes('e')) {
    r = Math.round(s * 10 ** decimals) / 10 ** decimals;
  } else {
    r = Number(`${Math.round(Number(`${str}e${decimals}`))}e${-decimals}`);
  }
  return x < 0 && r !== 0 ? -r : r;
}

/**
 * Módulo que siempre da un valor en [0, |n|).
 * @example mod(-7, 3) // → 2
 */
export function mod(a: number, n: number): number {
  assertInt('mod', a);
  assertInt('mod', n);
  if (n === 0) throw new Error('mod: módulo cero');
  const m = Math.abs(n);
  return ((a % m) + m) % m;
}
