/**
 * Utilidades compartidas por los temas de la unidad «Números complejos».
 * Un complejo con partes racionales exactas, formato y plano complejo.
 */
import { ans, ex, fmt, graph, Frac } from '@/content/kit';
import type { ComplexAnswer, GraphSpec } from '@/core/types';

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
