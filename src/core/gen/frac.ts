/** Racionales exactos, inmutables y siempre normalizados (d > 0, fracción reducida). */
import { gcd } from './arith';

/** Lo que aceptan casi todas las funciones del kit. */
export type Numeric = number | Frac;

const DEC = /^[+-]?(?:\d+\.?\d*|\.\d+)$/;

function parseDecimal(text: string): Frac {
  if (!DEC.test(text)) throw new Error(`Frac.from: texto no válido "${text}"`);
  const neg = text.startsWith('-');
  const body = text.replace(/^[+-]/, '');
  const [ip = '', fp = ''] = body.split('.');
  const n = Number((ip || '0') + fp);
  const d = 10 ** fp.length;
  return Frac.of(neg ? -n : n, d);
}

/** Aproxima un decimal "largo" (p. ej. 1/3 como float) con fracciones continuas. */
function approximate(x: number): Frac {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  let h1 = 1;
  let h0 = 0;
  let k1 = 0;
  let k0 = 1;
  let b = ax;
  for (let i = 0; i < 40; i++) {
    const a = Math.floor(b);
    const h = a * h1 + h0;
    const k = a * k1 + k0;
    if (k > 1e7 || h > 1e15) break;
    h0 = h1;
    h1 = h;
    k0 = k1;
    k1 = k;
    if (Math.abs(ax - h1 / k1) <= 1e-12 * Math.max(1, ax)) return Frac.of(sign * h1, k1);
    const f = b - a;
    if (f < 1e-15) break;
    b = 1 / f;
  }
  throw new Error(`Frac.from: no se pudo convertir ${x} a fracción exacta`);
}

export class Frac {
  /** Numerador (lleva el signo). */
  readonly n: number;
  /** Denominador (siempre > 0). */
  readonly d: number;

  private constructor(n: number, d: number) {
    if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d)) {
      throw new Error('Frac: desborde de enteros (números demasiado grandes)');
    }
    this.n = n === 0 ? 0 : n;
    this.d = d;
  }

  static readonly ZERO: Frac = new Frac(0, 1);
  static readonly ONE: Frac = new Frac(1, 1);

  /**
   * Fracción n/d reducida y con denominador positivo. Lanza Error si d = 0
   * o si n o d no son enteros (para decimales usa `Frac.from`).
   * @example Frac.of(6, -8).toExpr() // → "-3/4"
   */
  static of(n: number, d = 1): Frac {
    if (!Number.isInteger(n) || !Number.isInteger(d)) {
      throw new Error(`Frac.of: numerador y denominador deben ser enteros (${n}/${d}); usa Frac.from para decimales`);
    }
    if (d === 0) throw new Error('Frac.of: denominador cero');
    const g = gcd(n, d) || 1;
    const s = d < 0 ? -1 : 1;
    return new Frac((s * n) / g, (s * d) / g);
  }

  /**
   * Convierte un número, un texto ("3/4", "-2", "0.25", "1.5/2") o una `Frac`.
   * @example Frac.from('3/4').toLatex() // → "\\frac{3}{4}"
   * @example Frac.from(0.25).toExpr()   // → "1/4"
   */
  static from(x: number | string | Frac): Frac {
    if (x instanceof Frac) return x;
    if (typeof x === 'number') {
      if (!Number.isFinite(x)) throw new Error(`Frac.from: valor no finito (${x})`);
      if (Number.isInteger(x)) return Frac.of(x, 1);
      const s = String(x);
      const dec = s.includes('e') ? '' : (s.split('.')[1] ?? '');
      if (dec.length > 0 && dec.length <= 9) return parseDecimal(s);
      return approximate(x);
    }
    const parts = x.split('/');
    if (parts.length > 2) throw new Error(`Frac.from: texto no válido "${x}"`);
    const num = parseDecimal(parts[0].trim());
    if (parts.length === 1) return num;
    return num.div(parseDecimal(parts[1].trim()));
  }

  /** Suma. @example Frac.of(1, 2).add(Frac.of(1, 3)).toExpr() // → "5/6" */
  add(o: Numeric): Frac {
    const b = Frac.from(o);
    const g = gcd(this.d, b.d);
    return Frac.of(this.n * (b.d / g) + b.n * (this.d / g), this.d * (b.d / g));
  }

  /** Resta. @example Frac.of(1, 2).sub(1).toExpr() // → "-1/2" */
  sub(o: Numeric): Frac {
    return this.add(Frac.from(o).neg());
  }

  /** Producto. @example Frac.of(2, 3).mul(Frac.of(3, 4)).toExpr() // → "1/2" */
  mul(o: Numeric): Frac {
    const b = Frac.from(o);
    const g1 = gcd(this.n, b.d) || 1;
    const g2 = gcd(b.n, this.d) || 1;
    return Frac.of((this.n / g1) * (b.n / g2), (this.d / g2) * (b.d / g1));
  }

  /** Cociente (Error si el divisor es 0). @example Frac.of(1, 2).div(Frac.of(1, 4)).toExpr() // → "2" */
  div(o: Numeric): Frac {
    const b = Frac.from(o);
    if (b.n === 0) throw new Error('Frac.div: división entre cero');
    return this.mul(b.inv());
  }

  /** Opuesto. @example Frac.of(3, 4).neg().toExpr() // → "-3/4" */
  neg(): Frac {
    return new Frac(-this.n, this.d);
  }

  /** Inverso multiplicativo (Error si es 0). @example Frac.of(-2, 3).inv().toExpr() // → "-3/2" */
  inv(): Frac {
    if (this.n === 0) throw new Error('Frac.inv: inverso de cero');
    return this.n < 0 ? new Frac(-this.d, -this.n) : new Frac(this.d, this.n);
  }

  /** Potencia entera (admite negativas; 0^0 = 1). @example Frac.of(2, 3).pow(-2).toExpr() // → "9/4" */
  pow(k: number): Frac {
    if (!Number.isInteger(k)) throw new Error(`Frac.pow: el exponente debe ser entero (${k})`);
    if (k === 0) return Frac.ONE;
    if (k < 0) return this.inv().pow(-k);
    return new Frac(this.n ** k, this.d ** k);
  }

  /** Valor absoluto. @example Frac.of(-1, 2).abs().toExpr() // → "1/2" */
  abs(): Frac {
    return this.n < 0 ? this.neg() : this;
  }

  /** Signo: -1, 0 o 1. @example Frac.of(-1, 2).sign() // → -1 */
  sign(): -1 | 0 | 1 {
    return this.n < 0 ? -1 : this.n > 0 ? 1 : 0;
  }

  /** Compara: negativo si this < o, 0 si iguales, positivo si this > o. */
  cmp(o: Numeric): number {
    const b = Frac.from(o);
    const l = this.n * b.d;
    const r = b.n * this.d;
    return l < r ? -1 : l > r ? 1 : 0;
  }

  /** Igualdad exacta. @example Frac.of(2, 4).equals(0.5) // → true */
  equals(o: Numeric): boolean {
    const b = Frac.from(o);
    return this.n === b.n && this.d === b.d;
  }

  /** ¿Es un entero? @example Frac.of(4, 2).isInt() // → true */
  isInt(): boolean {
    return this.d === 1;
  }

  /** ¿Es cero? */
  isZero(): boolean {
    return this.n === 0;
  }

  /** Valor decimal (aproximado). @example Frac.of(1, 4).toNumber() // → 0.25 */
  toNumber(): number {
    return this.n / this.d;
  }

  /** LaTeX: `\frac{3}{4}`, `-\frac{3}{4}`, `5`. */
  toLatex(): string {
    if (this.d === 1) return String(this.n);
    return `${this.n < 0 ? '-' : ''}\\frac{${Math.abs(this.n)}}{${this.d}}`;
  }

  /** Sintaxis del motor: `3/4`, `-3/4`, `5`. */
  toExpr(): string {
    return this.d === 1 ? String(this.n) : `${this.n}/${this.d}`;
  }

  toString(): string {
    return this.toExpr();
  }
}
