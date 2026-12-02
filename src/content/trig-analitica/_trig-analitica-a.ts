/**
 * Auxiliares compartidos por los temas de trig-analitica (paquete A):
 * escritura LaTeX / sintaxis del motor de las funciones trigonométricas, aritmética exacta
 * en Q(√2, √3) (para valores exactos de múltiplos de 15°) y ternas pitagóricas.
 */
import { r, Frac, fmt, ex, lcm } from '@/content/kit';

/* -------------------------------------------------------------------------- */
/*  Funciones trigonométricas: escritura                                       */
/* -------------------------------------------------------------------------- */

export type Fn = 'sin' | 'cos' | 'tan' | 'cot' | 'sec' | 'csc';

/** Nombre LaTeX (se muestra «sen»). */
export const FN_TEX: Record<Fn, string> = {
  sin: r`\sen`,
  cos: r`\cos`,
  tan: r`\tan`,
  cot: r`\cot`,
  sec: r`\sec`,
  csc: r`\csc`,
};

/** Exponentes (a, b) de sen^a · cos^b que valen cada función. */
export const FN_VEC: Record<Fn, [number, number]> = {
  sin: [1, 0],
  cos: [0, 1],
  tan: [1, -1],
  cot: [-1, 1],
  sec: [0, -1],
  csc: [-1, 0],
};

/** ¿El argumento cabe sin paréntesis (un símbolo, una letra griega o grados)? */
const isSimpleArg = (arg: string): boolean => /^(\\[A-Za-z]+|[A-Za-z0-9]|\d+(\.\d+)?\^\\circ)$/.test(arg);

/**
 * `\sen x`, `\cos^{2} x`, `\sen(2x)`, `\tan\left(\frac{\pi}{8}\right)`.
 * @param pow exponente de la función (no del argumento)
 */
export function fnTex(f: Fn, arg: string, pow = 1): string {
  const head = pow === 1 ? FN_TEX[f] : `${FN_TEX[f]}^{${pow}}`;
  if (isSimpleArg(arg)) return `${head} ${arg}`;
  return arg.includes('\\frac') ? `${head}\\left(${arg}\\right)` : `${head}(${arg})`;
}

/** `sin(x)`, `cos(x)^2` en sintaxis del motor. */
export function fnEx(f: Fn, arg: string, pow = 1): string {
  return pow === 1 ? `${f}(${arg})` : `${f}(${arg})^${pow}`;
}

/** sen^a x cos^b x como producto/cociente en LaTeX (a, b enteros; sin simplificar nada más). */
export function sinCosTex(a: number, b: number, arg = 'x'): string {
  const num: string[] = [];
  const den: string[] = [];
  if (a > 0) num.push(fnTex('sin', arg, a));
  if (a < 0) den.push(fnTex('sin', arg, -a));
  if (b > 0) num.push(fnTex('cos', arg, b));
  if (b < 0) den.push(fnTex('cos', arg, -b));
  const n = num.length ? num.join(' ') : '1';
  return den.length ? `\\frac{${n}}{${den.join(' ')}}` : n;
}

/* -------------------------------------------------------------------------- */
/*  Aritmética exacta en Q(√2, √3)                                             */
/* -------------------------------------------------------------------------- */

const F0 = Frac.ZERO;

/**
 * Número a + b√2 + c√3 + d√6 con a, b, c, d racionales (inmutable).
 * Contiene sen, cos y tan de todos los múltiplos de 15°.
 */
export class Alg {
  constructor(
    readonly a: Frac = F0,
    readonly b: Frac = F0,
    readonly c: Frac = F0,
    readonly d: Frac = F0,
  ) {}

  static of(a: number | Frac = 0, b: number | Frac = 0, c: number | Frac = 0, d: number | Frac = 0): Alg {
    const f = (v: number | Frac): Frac => (v instanceof Frac ? v : Frac.of(v));
    return new Alg(f(a), f(b), f(c), f(d));
  }

  static readonly ZERO = Alg.of(0);
  static readonly ONE = Alg.of(1);

  add(o: Alg): Alg {
    return new Alg(this.a.add(o.a), this.b.add(o.b), this.c.add(o.c), this.d.add(o.d));
  }
  sub(o: Alg): Alg {
    return this.add(o.neg());
  }
  neg(): Alg {
    return new Alg(this.a.neg(), this.b.neg(), this.c.neg(), this.d.neg());
  }
  scale(k: number | Frac): Alg {
    return new Alg(this.a.mul(k), this.b.mul(k), this.c.mul(k), this.d.mul(k));
  }
  mul(o: Alg): Alg {
    const [a0, a2, a3, a6] = [this.a, this.b, this.c, this.d];
    const [b0, b2, b3, b6] = [o.a, o.b, o.c, o.d];
    const rat = a0.mul(b0).add(a2.mul(b2).mul(2)).add(a3.mul(b3).mul(3)).add(a6.mul(b6).mul(6));
    const s2 = a0.mul(b2).add(a2.mul(b0)).add(a3.mul(b6).add(a6.mul(b3)).mul(3));
    const s3 = a0.mul(b3).add(a3.mul(b0)).add(a2.mul(b6).add(a6.mul(b2)).mul(2));
    const s6 = a0.mul(b6).add(a6.mul(b0)).add(a2.mul(b3)).add(a3.mul(b2));
    return new Alg(rat, s2, s3, s6);
  }
  /** Inverso multiplicativo (racionalizando con conjugados). */
  inv(): Alg {
    if (this.isZero()) throw new Error('Alg.inv: división entre cero');
    const conj2 = new Alg(this.a, this.b.neg(), this.c, this.d.neg()); // √2 → −√2
    const p = this.mul(conj2); // en Q(√3): e + f√3
    const e = p.a;
    const f = p.c;
    const norm = e.mul(e).sub(f.mul(f).mul(3));
    const conj3 = new Alg(e, F0, f.neg(), F0);
    return conj2.mul(conj3).scale(norm.inv());
  }
  div(o: Alg): Alg {
    return this.mul(o.inv());
  }
  isZero(): boolean {
    return this.a.isZero() && this.b.isZero() && this.c.isZero() && this.d.isZero();
  }
  equals(o: Alg): boolean {
    return this.sub(o).isZero();
  }
  toNumber(): number {
    return (
      this.a.toNumber() +
      this.b.toNumber() * Math.SQRT2 +
      this.c.toNumber() * Math.sqrt(3) +
      this.d.toNumber() * Math.sqrt(6)
    );
  }

  /** Términos [coeficiente entero, radical] sobre el denominador común `den`. */
  private parts(): { den: number; terms: [number, number][] } {
    const cs = [this.a, this.b, this.c, this.d];
    const den = cs.reduce((acc, q) => lcm(acc, q.d), 1);
    // Orden de escritura: entero, √6, √3, √2.
    const order = [0, 3, 2, 1];
    const terms = order.map((i) => [cs[i]!.mul(den).n, i] as [number, number]).filter(([c]) => c !== 0);
    // Los términos positivos van primero (√2 − √6 y no −√6 + √2).
    terms.sort((p, q) => Number(q[0] > 0) - Number(p[0] > 0));
    return { den, terms };
  }

  /** LaTeX: `\frac{\sqrt{6}+\sqrt{2}}{4}`, `2 + \sqrt{3}`, `-\frac{\sqrt{3}}{2}`. */
  toLatex(): string {
    const { den, terms } = this.parts();
    if (terms.length === 0) return '0';
    const allNeg = terms.every(([c]) => c < 0);
    const rads = ['', r`\sqrt{2}`, r`\sqrt{3}`, r`\sqrt{6}`];
    const list = terms.map(([c, i]) => [allNeg && den > 1 ? -c : c, rads[i]!] as [number, string]);
    const num = fmt.terms(list);
    if (den === 1) return num;
    const frac = `\\frac{${num}}{${den}}`;
    return allNeg ? `-${frac}` : frac;
  }

  /** Sintaxis del motor: `(sqrt(6) + sqrt(2))/4`, `2 + sqrt(3)`, `-sqrt(3)/2`. */
  toExpr(): string {
    const { den, terms } = this.parts();
    if (terms.length === 0) return '0';
    const allNeg = terms.every(([c]) => c < 0);
    const rads = ['', 'sqrt(2)', 'sqrt(3)', 'sqrt(6)'];
    const list = terms.map(([c, i]) => [allNeg && den > 1 ? -c : c, rads[i]!] as [number, string]);
    const num = ex.terms(list);
    if (den === 1) return num;
    const frac = list.length === 1 ? `${num}/${den}` : `(${num})/${den}`;
    return allNeg ? `-${frac}` : frac;
  }
}

/** Radicales de una suma: ¿cuántos términos tiene la forma exacta? */
export const algTerms = (v: Alg): number => [v.a, v.b, v.c, v.d].filter((q) => !q.isZero()).length;

/* -------------------------------------------------------------------------- */
/*  Valores exactos de sen, cos y tan en múltiplos de 15°                      */
/* -------------------------------------------------------------------------- */

const S2 = Alg.of(0, 1);
const S3 = Alg.of(0, 0, 1);
const S6 = Alg.of(0, 0, 0, 1);
const HALF = Alg.of(Frac.of(1, 2));

/** sen y cos de 0°, 15°, …, 90° (primer cuadrante). */
const FIRST_QUADRANT: { sin: Alg; cos: Alg }[] = [
  { sin: Alg.ZERO, cos: Alg.ONE }, // 0
  { sin: S6.sub(S2).scale(Frac.of(1, 4)), cos: S6.add(S2).scale(Frac.of(1, 4)) }, // 15
  { sin: HALF, cos: S3.scale(Frac.of(1, 2)) }, // 30
  { sin: S2.scale(Frac.of(1, 2)), cos: S2.scale(Frac.of(1, 2)) }, // 45
  { sin: S3.scale(Frac.of(1, 2)), cos: HALF }, // 60
  { sin: S6.add(S2).scale(Frac.of(1, 4)), cos: S6.sub(S2).scale(Frac.of(1, 4)) }, // 75
  { sin: Alg.ONE, cos: Alg.ZERO }, // 90
];

/** sen y cos de un múltiplo de 15° (cualquier entero de grados múltiplo de 15). */
export function sinCosDeg(deg: number): { sin: Alg; cos: Alg } {
  if (deg % 15 !== 0) throw new Error(`sinCosDeg: ${deg}° no es múltiplo de 15°`);
  const m = ((deg % 360) + 360) % 360;
  const q = Math.floor(m / 90);
  const k = (m - 90 * q) / 15; // 0…5
  const ref = FIRST_QUADRANT[k]!;
  // Reducción: rotar q cuartos de vuelta.
  let { sin, cos } = ref;
  for (let i = 0; i < q; i++) [sin, cos] = [cos, sin.neg()];
  return { sin, cos };
}

export const sinDeg = (deg: number): Alg => sinCosDeg(deg).sin;
export const cosDeg = (deg: number): Alg => sinCosDeg(deg).cos;
/** tan de un múltiplo de 15°, o `null` si no está definida. */
export function tanDeg(deg: number): Alg | null {
  const { sin, cos } = sinCosDeg(deg);
  return cos.isZero() ? null : sin.div(cos);
}

/** Ángulo en grados → LaTeX (`75^\circ`). */
export const degTex = (d: number): string => `${d}^\\circ`;
/** Ángulo en grados → LaTeX en radianes (`\frac{5\pi}{12}`), usando fracción reducida de π. */
export const radTex = (d: number): string => fmt.pi(Frac.of(d, 180).n, Frac.of(d, 180).d);
/** Ángulo en grados → sintaxis del motor en radianes (`5pi/12`). */
export const radEx = (d: number): string => ex.pi(Frac.of(d, 180).n, Frac.of(d, 180).d);

/* -------------------------------------------------------------------------- */
/*  Ternas pitagóricas y cuadrantes                                            */
/* -------------------------------------------------------------------------- */

/** (a, b, h) con a² + b² = h². */
export const TRIPLES: ReadonlyArray<readonly [number, number, number]> = [
  [3, 4, 5],
  [4, 3, 5],
  [5, 12, 13],
  [12, 5, 13],
  [8, 15, 17],
  [15, 8, 17],
  [7, 24, 25],
  [24, 7, 25],
  [20, 21, 29],
  [21, 20, 29],
];

export type Quadrant = 1 | 2 | 3 | 4;
export const ROMAN: Record<Quadrant, string> = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV' };
/** Signos (cos, sen) por cuadrante. */
export const QUAD_SIGNS: Record<Quadrant, { cos: 1 | -1; sin: 1 | -1 }> = {
  1: { cos: 1, sin: 1 },
  2: { cos: -1, sin: 1 },
  3: { cos: -1, sin: -1 },
  4: { cos: 1, sin: -1 },
};
