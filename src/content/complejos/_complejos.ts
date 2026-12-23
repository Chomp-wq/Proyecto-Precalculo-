/**
 * Utilidades compartidas por los temas de la unidad «Números complejos».
 * Un complejo con partes racionales exactas, formato y plano complejo.
 */
import { ans, ex, fmt, graph, r, step, simplifySqrt, Frac } from '@/content/kit';
import type { ComplexAnswer, GraphSpec, SolutionStep } from '@/core/types';

type N = number | Frac;
const toF = (v: N): Frac => (v instanceof Frac ? v : Frac.of(v));

/** Número complejo a + bi con partes racionales exactas. */
export class Cx {
  constructor(
    readonly re: Frac,
    readonly im: Frac,
  ) {}

  static of(re: N = 0, im: N = 0): Cx {
    return new Cx(toF(re), toF(im));
  }

  add(o: Cx): Cx {
    return new Cx(this.re.add(o.re), this.im.add(o.im));
  }
  sub(o: Cx): Cx {
    return new Cx(this.re.sub(o.re), this.im.sub(o.im));
  }
  neg(): Cx {
    return new Cx(this.re.neg(), this.im.neg());
  }
  mul(o: Cx): Cx {
    return new Cx(this.re.mul(o.re).sub(this.im.mul(o.im)), this.re.mul(o.im).add(this.im.mul(o.re)));
  }
  scale(k: N): Cx {
    return new Cx(this.re.mul(k), this.im.mul(k));
  }
  conj(): Cx {
    return new Cx(this.re, this.im.neg());
  }
  /** a² + b² */
  norm2(): Frac {
    return this.re.mul(this.re).add(this.im.mul(this.im));
  }
  div(o: Cx): Cx {
    const n = o.norm2();
    const p = this.mul(o.conj());
    return new Cx(p.re.div(n), p.im.div(n));
  }
  isReal(): boolean {
    return this.im.isZero();
  }
  equals(o: Cx): boolean {
    return this.re.equals(o.re) && this.im.equals(o.im);
  }

  /** LaTeX sin paréntesis: `3 - 2i`, `i`, `-\frac{1}{2}i`, `0`. */
  latex(): string {
    return fmt.terms([
      [this.re, ''],
      [this.im, 'i'],
    ]);
  }
  /** LaTeX entre paréntesis (para usarlo como factor). */
  paren(): string {
    return `(${this.latex()})`;
  }
  /** Sintaxis del motor. */
  expr(): string {
    return ex.terms([
      [this.re, ''],
      [this.im, 'i'],
    ]);
  }
  /** Respuesta de tipo complejo. */
  answer(): ComplexAnswer {
    return ans.complex(this.re, this.im);
  }
}

/** Atajo. */
export const cx = (re: N = 0, im: N = 0): Cx => Cx.of(re, im);

/** Potencia entera no negativa por multiplicación repetida (para comprobar). */
export function cpow(z: Cx, n: number): Cx {
  let out = Cx.of(1, 0);
  for (let k = 0; k < n; k++) out = out.mul(z);
  return out;
}

/** i^n para cualquier entero n (incluye negativos), reducido con el ciclo de 4. */
export function iPower(n: number): Cx {
  const m = ((n % 4) + 4) % 4;
  return [Cx.of(1, 0), Cx.of(0, 1), Cx.of(-1, 0), Cx.of(0, -1)][m]!;
}

/**
 * Plano complejo: eje horizontal = parte real, vertical = parte imaginaria.
 * Se le pasan los puntos, segmentos, etc. ya construidos.
 */
export function plane(spec: {
  x: [number, number];
  y: [number, number];
  points?: GraphSpec['points'];
  segments?: GraphSpec['segments'];
  labels?: GraphSpec['labels'];
  fns?: GraphSpec['fns'];
  vlines?: GraphSpec['vlines'];
  arcs?: GraphSpec['arcs'];
  alt: string;
}): GraphSpec {
  return graph({ equalAspect: true, xLabel: 'Re', yLabel: 'Im', ...spec });
}

/** LaTeX entre paréntesis, con `\left( \right)` si hay fracciones. */
export function par(z: Cx): string {
  return z.re.isInt() && z.im.isInt() ? z.paren() : `\\left(${z.latex()}\\right)`;
}

const num = (f: Frac): number => f.toNumber();

/** Dos pasos para multiplicar z·w (enteros): distribuir y sustituir i² = −1. Omite los productos que valen cero. */
export function mulSteps(z: Cx, w: Cx, lead = ''): SolutionStep[] {
  const [a, b, c, d] = [num(z.re), num(z.im), num(w.re), num(w.im)];
  const p = fmt.paren;
  const res = z.mul(w);
  const pieces: string[] = [];
  const add = (x: number, y: number, tail: string): void => {
    if (x === 0 || y === 0) return;
    const piece = `${p(x)}\\cdot ${p(y)}${tail}`;
    pieces.push(pieces.length === 0 ? piece : `+ ${piece}`);
  };
  add(a, c, '');
  add(a, d, '\\,i');
  add(b, c, '\\,i');
  add(b, d, '\\,i^{2}');
  const text = lead
    ? r`${lead}Distribuye cada término del primer factor sobre el segundo.`
    : r`Distribuye cada término del primer factor sobre el segundo, como en el producto de binomios, y recuerda que $i\cdot i = i^2$.`;
  const first = step(text, r`${z.paren()}${w.paren()} = ${pieces.join(' ')}`);
  if (b !== 0 && d !== 0) {
    first.ask = {
      prompt: r`¿Cuánto vale $${p(b)}\cdot ${p(d)}\, i^{2}$? (recuerda que $i^2 = -1$)`,
      answer: ans.num(-b * d),
    };
  }
  return [
    first,
    step(
      r`Sustituye $i^2 = -1$ y junta por un lado los términos reales y por otro los que llevan $i$.`,
      r`= (${fmt.terms([[a * c, ''], [-b * d, '']])}) + (${fmt.terms([[a * d, ''], [b * c, '']])})\,i = ${res.latex()}`,
      { prompt: r`¿Cuál es la parte real de $${z.paren()}${w.paren()}$?`, answer: ans.num(a * c - b * d) },
    ),
  ];
}


/** (f·√s) con f racional: LaTeX del valor absoluto (sin signo) y expresión del motor con signo. */
export function radTerm(f: Frac, s: number): { abs: string; expr: string } {
  const n = Math.abs(f.n);
  const d = f.d;
  const numTex = s === 1 ? `${n}` : `${n === 1 ? '' : n}\\sqrt{${s}}`;
  const numExp = s === 1 ? `${n}` : `${n === 1 ? '' : n}sqrt(${s})`;
  return {
    abs: d === 1 ? numTex : `\\frac{${numTex}}{${d}}`,
    expr: `${f.n < 0 ? '-' : ''}${d === 1 ? numExp : `${numExp}/${d}`}`,
  };
}

/**
 * Complejo re + (imCoef·√s)·i, con imCoef racional (signo incluido) y s sin cuadrados.
 * Devuelve la respuesta y su LaTeX en la forma a + bi.
 */
export function radComplex(re: Frac, imCoef: Frac, s: number): { answer: ComplexAnswer; tex: string } {
  const t = radTerm(imCoef, s);
  const neg = imCoef.n < 0;
  const imAbs = t.abs === '1' ? 'i' : `${t.abs}i`;
  const tex = re.isZero() ? `${neg ? '-' : ''}${imAbs}` : `${fmt.num(re)} ${neg ? '-' : '+'} ${imAbs}`;
  return { answer: ans.complex(re, t.expr), tex };
}

/** LaTeX de √(−m) simplificado, con i al final: `4i`, `2\sqrt{3}i`, `\sqrt{7}i` (m > 0 entero). */
export function sqrtNegTex(m: number): string {
  const { coef, radicand } = simplifySqrt(m);
  const body = radicand === 1 ? (coef === 1 ? '' : `${coef}`) : `${coef === 1 ? '' : coef}\\sqrt{${radicand}}`;
  return `${body}i`;
}

export interface NegRoots {
  D: number;
  /** −D */
  m: number;
  /** √m = k√s */
  k: number;
  s: number;
  re: Frac;
  lo: { answer: ComplexAnswer; tex: string };
  hi: { answer: ComplexAnswer; tex: string };
  /** `a \pm bi` compacto. */
  pm: string;
}

/** Raíces complejas de ax² + bx + c = 0 con discriminante negativo (coeficientes enteros). */
export function solveNeg(a: number, b: number, c: number): NegRoots {
  const D = b * b - 4 * a * c;
  if (D >= 0) throw new Error('solveNeg: se esperaba discriminante negativo');
  const m = -D;
  const { coef: k, radicand: s } = simplifySqrt(m);
  const re = Frac.of(-b, 2 * a);
  const im = Frac.of(k, 2 * Math.abs(a));
  const t = radTerm(im, s);
  const imAbs = t.abs === '1' ? 'i' : `${t.abs}i`;
  return {
    D,
    m,
    k,
    s,
    re,
    lo: radComplex(re, im.neg(), s),
    hi: radComplex(re, im, s),
    pm: re.isZero() ? `\\pm ${imAbs}` : `${fmt.num(re)} \\pm ${imAbs}`,
  };
}
