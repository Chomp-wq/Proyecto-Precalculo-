/**
 * KIT DE GENERADORES de Dominio. Importa todo desde aquí:
 *
 *   import { createRng, Frac, Poly, fmt, ex, trigExact, NAMES } from '@/core/gen';
 *
 * - RNG con semilla:        `createRng`, `hashSeed`
 * - Enteros:                `gcd`, `lcm`, `primeFactors`, `simplifySqrt`, `comb`, …
 * - Racionales y polinomios: `Frac`, `Poly`, `quadraticRoots`
 * - Formato:                `fmt` (LaTeX, para mostrar) y `ex` (sintaxis del motor, para respuestas)
 * - Trigonometría exacta:   `trigExact`, `SPECIAL_ANGLES`, `degToPiFrac`
 * - Redacción:              `NAMES`, `plural`, `capitalize`
 */
export { createRng, hashSeed } from './rng';
export {
  gcd, lcm, isPrime, primeFactors, divisors, isPerfectSquare, simplifySqrt, simplifyRoot,
  factorial, comb, perm, roundTo, mod,
} from './arith';
export { Frac, type Numeric } from './frac';
export { Poly, quadraticRoots, type PolyLike, type QuadraticRoots, type RootDesc } from './poly';
export { fmt, ex, type Item } from './fmt';
export { trigExact, SPECIAL_ANGLES, degToPiFrac, type TrigFn } from './trig';
export { NAMES, NAMES_F, NAMES_M, plural, capitalize } from './text';
