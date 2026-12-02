/** Valores trigonométricos exactos de los ángulos especiales (múltiplos de π/6 y π/4). */
import { simplifySqrt } from './arith';
import { Frac, type Numeric } from './frac';
import { radExpr, radLatex } from './radical';

export type TrigFn = 'sin' | 'cos' | 'tan' | 'cot' | 'sec' | 'csc';

/** Valor exacto c·√s. */
interface Exact {
  c: Frac;
  s: number;
}

const ZERO: Exact = { c: Frac.ZERO, s: 1 };
const ONE: Exact = { c: Frac.ONE, s: 1 };

function divExact(a: Exact, b: Exact): Exact | null {
  if (b.c.isZero()) return null;
  if (a.c.isZero()) return ZERO;
  // (c1√s1)/(c2√s2) = (c1/c2)·√(s1·s2)/s2
  const { coef, radicand } = simplifySqrt(a.s * b.s);
  return { c: a.c.div(b.c).mul(coef).div(b.s), s: radicand };
}

/** sen y cos del ángulo de referencia (en unidades de π/12). */
function refValues(m: number): { sin: Exact; cos: Exact } {
  const half = Frac.of(1, 2);
  switch (m) {
    case 0:
      return { sin: ZERO, cos: ONE };
    case 2: // 30°
      return { sin: { c: half, s: 1 }, cos: { c: half, s: 3 } };
    case 3: // 45°
      return { sin: { c: half, s: 2 }, cos: { c: half, s: 2 } };
    case 4: // 60°
      return { sin: { c: half, s: 3 }, cos: { c: half, s: 1 } };
    case 6: // 90°
      return { sin: ONE, cos: ZERO };
    default:
      throw new Error('trigExact: ángulo no especial');
  }
}

const neg = (e: Exact): Exact => ({ c: e.c.neg(), s: e.s });

/**
 * Valor exacto de fn(nπ/d) para d ∈ {1, 2, 3, 4, 6} (tras reducir la fracción).
 * `value` es el decimal; si no está definida, `defined` es false, `value` es NaN,
 * `latex` es `\text{no definida}` y `expr` es `dne`.
 * @example trigExact('sin', 1, 3) // → { defined: true, value: 0.866…, latex: "\\frac{\\sqrt{3}}{2}", expr: "sqrt(3)/2" }
 * @example trigExact('tan', 1, 2) // → { defined: false, value: NaN, … }
 * @example trigExact('cos', 5, 6).expr // → "-sqrt(3)/2"
 */
export function trigExact(
  fn: TrigFn,
  n: Numeric,
  d: Numeric = 1,
): { defined: boolean; value: number; latex: string; expr: string } {
  const f = Frac.from(n).div(d);
  if (![1, 2, 3, 4, 6].includes(f.d)) throw new Error(`trigExact: el ángulo ${f.toExpr()}π no es especial (denominador ${f.d})`);
  // Unidades de π/12 en [0, 24).
  const m = ((f.mul(12).n % 24) + 24) % 24;
  let ref: number;
  let sinNeg: boolean;
  let cosNeg: boolean;
  if (m <= 6) [ref, sinNeg, cosNeg] = [m, false, false];
  else if (m <= 12) [ref, sinNeg, cosNeg] = [12 - m, false, true];
  else if (m <= 18) [ref, sinNeg, cosNeg] = [m - 12, true, true];
  else [ref, sinNeg, cosNeg] = [24 - m, true, false];
  const rv = refValues(ref);
  const sin = sinNeg ? neg(rv.sin) : rv.sin;
  const cos = cosNeg ? neg(rv.cos) : rv.cos;

  let r: Exact | null;
  switch (fn) {
    case 'sin':
      r = sin;
      break;
    case 'cos':
      r = cos;
      break;
    case 'tan':
      r = divExact(sin, cos);
      break;
    case 'cot':
      r = divExact(cos, sin);
      break;
    case 'sec':
      r = divExact(ONE, cos);
      break;
    case 'csc':
      r = divExact(ONE, sin);
      break;
    default:
      throw new Error(`trigExact: función desconocida "${String(fn)}"`);
  }
  if (!r) return { defined: false, value: NaN, latex: '\\text{no definida}', expr: 'dne' };
  return {
    defined: true,
    value: r.c.isZero() ? 0 : r.c.toNumber() * Math.sqrt(r.s),
    latex: radLatex(r.c, r.s),
    expr: radExpr(r.c, r.s),
  };
}

/** Ángulos especiales en [0, 2π): múltiplos de π/6 y de π/4, ordenados. `n/d` es la fracción de π (reducida). */
export const SPECIAL_ANGLES: ReadonlyArray<{ readonly n: number; readonly d: number; readonly deg: number }> = (() => {
  const degs = new Set<number>();
  for (let k = 0; k < 12; k++) degs.add(30 * k);
  for (let k = 0; k < 8; k++) degs.add(45 * k);
  return [...degs]
    .sort((a, b) => a - b)
    .map((deg) => {
      const f = Frac.of(deg, 180);
      return Object.freeze({ n: f.n, d: f.d, deg });
    });
})();

/**
 * Grados → fracción de π.
 * @example degToPiFrac(150).toExpr() // → "5/6"
 */
export function degToPiFrac(deg: Numeric): Frac {
  return Frac.from(deg).div(180);
}
