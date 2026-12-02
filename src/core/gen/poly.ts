/** Polinomios de una variable con coeficientes racionales (inmutables). */
import { divisors, gcd, lcm, simplifySqrt } from './arith';
import { Frac, type Numeric } from './frac';
import { ex, fmt } from './fmt';

/** Lo que se puede sumar/multiplicar con un polinomio. */
export type PolyLike = Poly | Numeric;

const toPoly = (x: PolyLike): Poly => (x instanceof Poly ? x : Poly.constant(x));

export class Poly {
  /** Coeficientes en orden ASCENDENTE (índice = grado), sin ceros al final. */
  private readonly c: readonly Frac[];

  private constructor(asc: Frac[]) {
    let k = asc.length;
    while (k > 0 && asc[k - 1].isZero()) k--;
    this.c = asc.slice(0, k);
  }

  /**
   * Desde los coeficientes de mayor a menor grado.
   * @example Poly.of(1, -3, 2).toExpr() // → "x^2 - 3x + 2"
   */
  static of(...desc: Numeric[]): Poly {
    return new Poly(desc.map((x) => Frac.from(x)).reverse());
  }

  /**
   * (x − r₁)(x − r₂)… multiplicado por `lead`.
   * @example Poly.fromRoots([1, 2]).toExpr() // → "x^2 - 3x + 2"
   */
  static fromRoots(roots: readonly Numeric[], lead: Numeric = 1): Poly {
    let p = Poly.constant(lead);
    for (const r of roots) p = p.mul(new Poly([Frac.from(r).neg(), Frac.ONE]));
    return p;
  }

  /** El polinomio `x`. */
  static x(): Poly {
    return new Poly([Frac.ZERO, Frac.ONE]);
  }

  /** Constante. @example Poly.constant(5).toExpr() // → "5" */
  static constant(c: Numeric): Poly {
    return new Poly([Frac.from(c)]);
  }

  /** coef·x^grado. @example Poly.monomial(3, 2).toExpr() // → "3x^2" */
  static monomial(coef: Numeric, degree: number): Poly {
    if (!Number.isInteger(degree) || degree < 0) throw new Error(`Poly.monomial: grado no válido (${degree})`);
    const a: Frac[] = new Array(degree).fill(Frac.ZERO);
    a.push(Frac.from(coef));
    return new Poly(a);
  }

  /** Grado (el polinomio cero tiene grado −1). */
  get degree(): number {
    return this.c.length - 1;
  }

  /** Coeficiente principal (0 para el polinomio cero). */
  get lead(): Frac {
    return this.c.length ? this.c[this.c.length - 1] : Frac.ZERO;
  }

  /** Coeficiente de x^k (0 fuera de rango). @example Poly.of(1, -3, 2).coef(1).toNumber() // → -3 */
  coef(k: number): Frac {
    return this.c[k] ?? Frac.ZERO;
  }

  /** Coeficientes de mayor a menor grado (`[0]` para el polinomio cero). @example Poly.of(1, 0, -4).coefs().map(String) // → ["1", "0", "-4"] */
  coefs(): Frac[] {
    return this.c.length ? [...this.c].reverse() : [Frac.ZERO];
  }

  /** Coeficientes descendentes como números. @example Poly.of(1, 0, -4).coefNums() // → [1, 0, -4] */
  coefNums(): number[] {
    return this.coefs().map((f) => f.toNumber());
  }

  /** Suma. @example Poly.of(1, 1).add(Poly.of(1, -1)).toExpr() // → "2x" */
  add(o: PolyLike): Poly {
    const b = toPoly(o);
    const n = Math.max(this.c.length, b.c.length);
    const out: Frac[] = [];
    for (let i = 0; i < n; i++) out.push(this.coef(i).add(b.coef(i)));
    return new Poly(out);
  }

  /** Resta. @example Poly.of(1, 1).sub(1).toExpr() // → "x" */
  sub(o: PolyLike): Poly {
    return this.add(toPoly(o).neg());
  }

  /** Producto. @example Poly.of(1, 1).mul(Poly.of(1, -1)).toExpr() // → "x^2 - 1" */
  mul(o: PolyLike): Poly {
    const b = toPoly(o);
    if (this.isZero() || b.isZero()) return new Poly([]);
    const out: Frac[] = new Array(this.c.length + b.c.length - 1).fill(Frac.ZERO);
    for (let i = 0; i < this.c.length; i++) {
      for (let j = 0; j < b.c.length; j++) out[i + j] = out[i + j].add(this.c[i].mul(b.c[j]));
    }
    return new Poly(out);
  }

  /** Multiplica por un escalar. @example Poly.of(1, 2).scale(Frac.of(1, 2)).toExpr() // → "(1/2)x + 1" */
  scale(k: Numeric): Poly {
    return new Poly(this.c.map((f) => f.mul(k)));
  }

  /** Opuesto. @example Poly.of(1, -2).neg().toExpr() // → "-x + 2" */
  neg(): Poly {
    return this.scale(-1);
  }

  /** Potencia entera ≥ 0. @example Poly.of(1, 1).pow(2).toExpr() // → "x^2 + 2x + 1" */
  pow(n: number): Poly {
    if (!Number.isInteger(n) || n < 0) throw new Error(`Poly.pow: el exponente debe ser un entero ≥ 0 (${n})`);
    let r = Poly.constant(1);
    for (let i = 0; i < n; i++) r = r.mul(this);
    return r;
  }

  /** Evaluación exacta (Horner). @example Poly.of(1, -3, 2).eval(3).toNumber() // → 2 */
  eval(x: Numeric): Frac {
    const fx = Frac.from(x);
    let r = Frac.ZERO;
    for (let i = this.c.length - 1; i >= 0; i--) r = r.mul(fx).add(this.c[i]);
    return r;
  }

  /** Evaluación numérica en coma flotante. @example Poly.of(1, 0, -2).evalNum(1.5) // → 0.25 */
  evalNum(x: number): number {
    let r = 0;
    for (let i = this.c.length - 1; i >= 0; i--) r = r * x + this.c[i].toNumber();
    return r;
  }

  /** ¿Se anula en x? Prefiltro decimal y verificación exacta (si desborda, se descarta). */
  private isRoot(x: Frac): boolean {
    const xv = x.toNumber();
    let val = 0;
    let scale = 0;
    for (let i = this.c.length - 1; i >= 0; i--) {
      val = val * xv + this.c[i].toNumber();
      scale = scale * Math.abs(xv) + Math.abs(this.c[i].toNumber());
    }
    if (Math.abs(val) > 1e-9 * Math.max(1, scale)) return false;
    try {
      return this.eval(x).isZero();
    } catch {
      return false;
    }
  }

  /** Derivada. @example Poly.of(1, -3, 2).deriv().toExpr() // → "2x - 3" */
  deriv(): Poly {
    return new Poly(this.c.slice(1).map((f, i) => f.mul(i + 1)));
  }

  /** Antiderivada con constante 0. @example Poly.of(3, 2).integ().toExpr() // → "(3/2)x^2 + 2x" */
  integ(): Poly {
    return new Poly([Frac.ZERO, ...this.c.map((f, i) => f.div(i + 1))]);
  }

  /** Composición this(q(x)). @example Poly.of(1, 0, 1).compose(Poly.of(1, 1)).toExpr() // → "x^2 + 2x + 2" */
  compose(q: PolyLike): Poly {
    const qq = toPoly(q);
    let r = new Poly([]);
    for (let i = this.c.length - 1; i >= 0; i--) r = r.mul(qq).add(this.c[i]);
    return r;
  }

  /**
   * División larga: this = d·q + r con grado(r) < grado(d). Error si d = 0.
   * @example Poly.of(1, 0, -1).divmod(Poly.of(1, 1)) // → { q: x - 1, r: 0 }
   */
  divmod(d: PolyLike): { q: Poly; r: Poly } {
    const dd = toPoly(d);
    if (dd.isZero()) throw new Error('Poly.divmod: división entre el polinomio cero');
    let r: Poly = this;
    const qc: Frac[] = new Array(Math.max(0, this.degree - dd.degree + 1)).fill(Frac.ZERO);
    while (!r.isZero() && r.degree >= dd.degree) {
      const k = r.degree - dd.degree;
      const f = r.lead.div(dd.lead);
      qc[k] = f;
      r = r.sub(dd.mul(Poly.monomial(f, k)));
    }
    return { q: new Poly(qc), r };
  }

  /** Igualdad exacta. */
  equals(o: PolyLike): boolean {
    const b = toPoly(o);
    return this.c.length === b.c.length && this.c.every((f, i) => f.equals(b.c[i]));
  }

  /** ¿Es el polinomio cero? */
  isZero(): boolean {
    return this.c.length === 0;
  }

  /**
   * Contenido: mcd de los coeficientes (como racional positivo: mcd de numeradores
   * entre mcm de denominadores). Para coeficientes enteros es su mcd; el cero da 0.
   * @example Poly.of(6, -9, 3).content().toNumber() // → 3
   */
  content(): Frac {
    if (this.isZero()) return Frac.ZERO;
    let g = 0;
    let l = 1;
    for (const f of this.c) {
      g = gcd(g, f.n);
      l = lcm(l, f.d);
    }
    return Frac.of(g, l);
  }

  /**
   * Raíces racionales distintas, en orden creciente (teorema de la raíz racional).
   * Error para el polinomio cero.
   * @example Poly.fromRoots([1, 1, -2]).rationalRoots().map(String) // → ["-2", "1"]
   */
  rationalRoots(): Frac[] {
    return this.rootMultiplicities().map((m) => m.root);
  }

  /**
   * Raíces racionales con su multiplicidad, en orden creciente.
   * @example Poly.fromRoots([1, 1, -2]).rootMultiplicities() // → [{root: -2, mult: 1}, {root: 1, mult: 2}]
   */
  rootMultiplicities(): { root: Frac; mult: number }[] {
    if (this.isZero()) throw new Error('Poly.rootMultiplicities: el polinomio cero se anula en todo número');
    const out: { root: Frac; mult: number }[] = [];
    let p: Poly = this;
    // Entero primitivo para la prueba de candidatos.
    const toInt = (q: Poly): Poly => {
      let l = 1;
      for (let i = 0; i <= q.degree; i++) l = lcm(l, q.coef(i).d);
      return q.scale(l);
    };
    // Raíz 0.
    let zeros = 0;
    while (p.coef(0).isZero()) {
      p = new Poly(p.c.slice(1));
      zeros++;
    }
    const found: Frac[] = [];
    if (p.degree >= 1) {
      const ip = toInt(p);
      const a0 = Math.abs(ip.coef(0).n);
      const an = Math.abs(ip.lead.n);
      const seen = new Set<string>();
      for (const pn of divisors(a0)) {
        for (const qd of divisors(an)) {
          for (const s of [1, -1]) {
            const cand = Frac.of(s * pn, qd);
            const key = cand.toExpr();
            if (seen.has(key)) continue;
            seen.add(key);
            if (ip.isRoot(cand)) found.push(cand);
          }
        }
      }
    }
    if (zeros > 0) out.push({ root: Frac.ZERO, mult: zeros });
    for (const r of found) {
      let m = 0;
      let cur = p;
      const lin = Poly.of(1, r.neg());
      for (;;) {
        const { q, r: rem } = cur.divmod(lin);
        if (!rem.isZero()) break;
        cur = q;
        m++;
      }
      out.push({ root: r, mult: m });
    }
    return out.sort((a, b) => a.root.cmp(b.root));
  }

  /** Discriminante b² − 4ac (solo grado 2; Error en otro caso). @example Poly.of(1, -3, 2).discriminant().toNumber() // → 1 */
  discriminant(): Frac {
    if (this.degree !== 2) throw new Error(`Poly.discriminant: solo para grado 2 (grado ${this.degree})`);
    const [a, b, c] = [this.coef(2), this.coef(1), this.coef(0)];
    return b.mul(b).sub(a.mul(c).mul(4));
  }

  private termList(v: string, expo: (v: string, k: number) => string, ascending: boolean): [Frac, string][] {
    const list: [Frac, string][] = [];
    for (let k = this.degree; k >= 0; k--) list.push([this.c[k], k === 0 ? '' : k === 1 ? v : expo(v, k)]);
    return ascending ? list.reverse() : list;
  }

  /**
   * LaTeX limpio, de mayor a menor grado (o al revés con `ascending`).
   * @example Poly.of(1, -3, 2).toLatex() // → "x^{2} - 3x + 2"
   * @example Poly.of(-1, 0, 1, 0).mul(1).toLatex() // → "-x^{3} + x"
   */
  toLatex(v = 'x', opts: { ascending?: boolean } = {}): string {
    return fmt.terms(this.termList(v, (s, k) => `${s}^{${k}}`, !!opts.ascending));
  }

  /**
   * Sintaxis del motor.
   * @example Poly.of(-1, 0, 0.5, 0).toExpr() // → "-x^3 + (1/2)x"
   */
  toExpr(v = 'x'): string {
    return ex.terms(this.termList(v, (s, k) => `${s}^${k}`, false));
  }

  toString(): string {
    return this.toExpr();
  }
}

/** Una raíz descrita de forma exacta. */
export interface RootDesc {
  /** LaTeX exacto. */
  latex: string;
  /** Sintaxis del motor. */
  expr: string;
  /** Valor numérico (solo raíces reales). */
  value?: number;
  /** Solo complejas: parte real en sintaxis del motor. */
  re?: string;
  /** Solo complejas: parte imaginaria (coeficiente de i) en sintaxis del motor. */
  im?: string;
}

export interface QuadraticRoots {
  kind: 'rational' | 'irrational' | 'double' | 'complex';
  /** Orden creciente (reales) o parte imaginaria negativa primero (complejas). `double` trae una sola. */
  roots: RootDesc[];
  /** Discriminante b² − 4ac. */
  discriminant: Frac;
}

/**
 * Raíces exactas de ax² + bx + c = 0 (a ≠ 0) con radicales simplificados y fracciones reducidas.
 * @example quadraticRoots(1, 1, -1).roots[1] // → { latex: "\\frac{-1 + \\sqrt{5}}{2}", expr: "(-1 + sqrt(5))/2", value: 0.618… }
 * @example quadraticRoots(1, -2, 5).roots.map(r => r.expr) // → ["1 - 2i", "1 + 2i"]
 */
export function quadraticRoots(a: Numeric, b: Numeric, c: Numeric): QuadraticRoots {
  const fa = Frac.from(a);
  const fb = Frac.from(b);
  const fc = Frac.from(c);
  if (fa.isZero()) throw new Error('quadraticRoots: a no puede ser 0');
  const disc = fb.mul(fb).sub(fa.mul(fc).mul(4));
  const rootOf = (f: Frac): RootDesc => ({ latex: f.toLatex(), expr: f.toExpr(), value: f.toNumber() });

  if (disc.isZero()) {
    return { kind: 'double', roots: [rootOf(fb.neg().div(fa.mul(2)))], discriminant: disc };
  }
  // Enteros equivalentes (mismas raíces): A, B, C.
  const l = lcm(lcm(fa.d, fb.d), fc.d);
  let [A, B, C] = [fa.mul(l).n, fb.mul(l).n, fc.mul(l).n];
  const g0 = gcd(gcd(A, B), C);
  [A, B, C] = [A / g0, B / g0, C / g0];
  const D = B * B - 4 * A * C;
  const { coef: k, radicand: s } = simplifySqrt(Math.abs(D));

  if (D > 0 && s === 1) {
    const r1 = Frac.of(-B - k, 2 * A);
    const r2 = Frac.of(-B + k, 2 * A);
    const [lo, hi] = r1.cmp(r2) < 0 ? [r1, r2] : [r2, r1];
    return { kind: 'rational', roots: [rootOf(lo), rootOf(hi)], discriminant: disc };
  }

  if (D > 0) {
    // (p ± k√s)/den con p, k, den enteros y fracción reducida.
    const g = gcd(gcd(B, k), 2 * A);
    let p = -B / g;
    const kk = k / g;
    let den = (2 * A) / g;
    if (den < 0) {
      p = -p;
      den = -den;
    }
    const mk = (sg: 1 | -1): RootDesc => {
      const numL = fmt.terms([[p, ''], [sg * kk, `\\sqrt{${s}}`]]);
      const numE = ex.terms([[p, ''], [sg * kk, `sqrt(${s})`]]);
      const value = (p + sg * kk * Math.sqrt(s)) / den;
      if (den === 1) return { latex: numL, expr: numE, value };
      return {
        latex: `\\frac{${numL}}{${den}}`,
        expr: p === 0 ? `${numE}/${den}` : `(${numE})/${den}`,
        value,
      };
    };
    return { kind: 'irrational', roots: [mk(-1), mk(1)], discriminant: disc };
  }

  // D < 0: complejas.
  const re = Frac.of(-B, 2 * A);
  if (s === 1) {
    const im = Frac.of(k, 2 * Math.abs(A));
    const mk = (sg: 1 | -1): RootDesc => ({
      latex: fmt.terms([[re, ''], [im.mul(sg), 'i']]),
      expr: ex.terms([[re, ''], [im.mul(sg), 'i']]),
      re: re.toExpr(),
      im: im.mul(sg).toExpr(),
    });
    return { kind: 'complex', roots: [mk(-1), mk(1)], discriminant: disc };
  }
  const g = gcd(gcd(B, k), 2 * A);
  let p = -B / g;
  const kk = k / g;
  let den = (2 * A) / g;
  if (den < 0) {
    p = -p;
    den = -den;
  }
  const mk = (sg: 1 | -1): RootDesc => {
    const numL = fmt.terms([[p, ''], [sg * kk, `\\sqrt{${s}}i`]]);
    const numE = ex.terms([[p, ''], [sg * kk, `sqrt(${s})i`]]);
    const imc = Frac.of(sg * kk, den);
    const imExpr = `${imc.n < 0 ? '-' : ''}${Math.abs(imc.n) === 1 ? '' : Math.abs(imc.n)}sqrt(${s})${imc.d === 1 ? '' : `/${imc.d}`}`;
    return {
      latex: den === 1 ? numL : `\\frac{${numL}}{${den}}`,
      expr: den === 1 ? numE : p === 0 ? `${numE}/${den}` : `(${numE})/${den}`,
      re: Frac.of(p, den).toExpr(),
      im: imExpr,
    };
  };
  return { kind: 'complex', roots: [mk(-1), mk(1)], discriminant: disc };
}
