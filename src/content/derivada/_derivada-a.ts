/**
 * Auxiliares compartidos por los temas de «La derivada» (primera mitad):
 * pendiente-tangente, definicion, funcion-derivada y recta-tangente.
 *
 * Tres familias de funciones, todas derivables POR DEFINICIÓN con álgebra de preparatoria:
 *  - 'poly': polinomios (cuadráticos y cúbicos, con coeficientes enteros o medios).
 *  - 'rat':  (m·x + n)/(x + q)   (con m = 0 es k/(x + q)).
 *  - 'sqrt': k·√(u·x + v).
 * Aquí viven: evaluación exacta, derivada exacta, texto LaTeX/motor y los pasos algebraicos
 * completos del cociente de diferencias (en un punto y en x).
 */
import { Frac, Poly, ex, fmt, r, ans, step, comb, gcd } from '@/content/kit';
import type { Rng, SolutionStep } from '@/core/types';

export type Num = number | Frac;
const F = (n: Num): Frac => (n instanceof Frac ? n : Frac.of(n));

export type Fn =
  | { kind: 'poly'; p: Poly }
  | { kind: 'rat'; m: number; n: number; q: number }
  | { kind: 'sqrt'; k: number; u: number; v: number };

export const polyFn = (p: Poly): Fn => ({ kind: 'poly', p });

/* -------------------------------------------------------------------------- */
/*  Pequeños formateadores                                                     */
/* -------------------------------------------------------------------------- */

/** `\frac{|num|}{den}` con el signo afuera (num entero ≠ 0). */
export function sFrac(num: number, den: string): string {
  return `${num < 0 ? '-' : ''}\\frac{${Math.abs(num)}}{${den}}`;
}

/** k · cuerpo, con k = ±1 sin escribir el 1. */
export function kMul(k: number, body: string): string {
  if (k === 1) return body;
  if (k === -1) return `-${body}`;
  return `${k} \\cdot ${body}`;
}

/** Texto plano (sin LaTeX) de `x + c`, `x - c` o `x`. */
const linX = (c: number): string => fmt.linear(1, c, 'x');

/** Raíz entera de un cuadrado perfecto positivo; lanza si no lo es. */
export function intSqrt(s: number): number {
  const q = Math.round(Math.sqrt(s));
  if (q * q !== s || s <= 0) throw new Error(`${s} no es un cuadrado perfecto positivo`);
  return q;
}

/* -------------------------------------------------------------------------- */
/*  La función: texto, valores y derivada exacta                               */
/* -------------------------------------------------------------------------- */

/** Cuerpo LaTeX de f(x). */
export function fnTex(fn: Fn): string {
  switch (fn.kind) {
    case 'poly':
      return fn.p.toLatex('x');
    case 'rat': {
      const den = linX(fn.q);
      if (fn.m === 0) return sFrac(fn.n, den);
      return r`\frac{${fmt.linear(fn.m, fn.n, 'x')}}{${den}}`;
    }
    case 'sqrt':
      return fmt.coef(fn.k, r`\sqrt{${fmt.linear(fn.u, fn.v, 'x')}}`);
  }
}

/** f(x) en sintaxis del motor. */
export function fnEx(fn: Fn): string {
  switch (fn.kind) {
    case 'poly':
      return fn.p.toExpr('x');
    case 'rat':
      return `(${ex.linear(fn.m, fn.n, 'x')})/(${ex.linear(1, fn.q, 'x')})`;
    case 'sqrt':
      return ex.coef(fn.k, `sqrt(${ex.linear(fn.u, fn.v, 'x')})`);
  }
}

/** f(a) exacto. En 'sqrt', ua + v debe ser cuadrado perfecto. */
export function fnAt(fn: Fn, a: Num): Frac {
  const A = F(a);
  switch (fn.kind) {
    case 'poly':
      return fn.p.eval(A);
    case 'rat':
      return A.mul(fn.m).add(fn.n).div(A.add(fn.q));
    case 'sqrt': {
      const s = A.mul(fn.u).add(fn.v);
      return Frac.of(fn.k * intSqrt(s.toNumber()));
    }
  }
}

/** f′(a) exacto. */
export function dAt(fn: Fn, a: Num): Frac {
  const A = F(a);
  switch (fn.kind) {
    case 'poly':
      return fn.p.deriv().eval(A);
    case 'rat': {
      const s = A.add(fn.q);
      return Frac.of(fn.m * fn.q - fn.n).div(s.mul(s));
    }
    case 'sqrt': {
      const q = intSqrt(A.mul(fn.u).add(fn.v).toNumber());
      return Frac.of(fn.k * fn.u, 2 * q);
    }
  }
}

/** f′(x) en sintaxis del motor. */
export function dEx(fn: Fn): string {
  switch (fn.kind) {
    case 'poly':
      return fn.p.deriv().toExpr('x');
    case 'rat': {
      const d = fn.m * fn.q - fn.n;
      return `${d}/(${ex.linear(1, fn.q, 'x')})^2`;
    }
    case 'sqrt': {
      const c = Frac.of(fn.k * fn.u, 2);
      const root = `sqrt(${ex.linear(fn.u, fn.v, 'x')})`;
      return c.isInt() ? `${c.n}/${root}` : `${fn.k * fn.u}/(2${root})`;
    }
  }
}

/** f′(x) en LaTeX. */
export function dTex(fn: Fn): string {
  switch (fn.kind) {
    case 'poly':
      return fn.p.deriv().toLatex('x');
    case 'rat': {
      const d = fn.m * fn.q - fn.n;
      return sFrac(d, fn.q === 0 ? 'x^{2}' : `(${linX(fn.q)})^{2}`);
    }
    case 'sqrt': {
      const c = Frac.of(fn.k * fn.u, 2);
      const root = r`\sqrt{${fmt.linear(fn.u, fn.v, 'x')}}`;
      return c.isInt() ? sFrac(c.n, root) : sFrac(fn.k * fn.u, `2${root}`);
    }
  }
}

/** Intervalo de muestreo seguro para respuestas/oráculos con raíces o polos (o undefined). */
export function safeDomain(fn: Fn): Record<string, [number, number]> | undefined {
  if (fn.kind === 'rat') return { x: [-fn.q + 0.3, -fn.q + 8] };
  if (fn.kind === 'sqrt') {
    const edge = -fn.v / fn.u;
    return fn.u > 0 ? { x: [edge + 0.3, edge + 8] } : { x: [edge - 8, edge - 0.3] };
  }
  return undefined;
}

/** ¿Está definida f en a (y, en 'sqrt', es raíz exacta)? */
export function validAt(fn: Fn, a: number): boolean {
  if (fn.kind === 'poly') return true;
  if (fn.kind === 'rat') return a + fn.q !== 0;
  const s = fn.u * a + fn.v;
  return s > 0 && Math.round(Math.sqrt(s)) ** 2 === s;
}

/** `fmt.terms` para una sustitución x = a: con a = 0 los términos con x se omiten (evita «-0»). */
const T = (a: number, list: [Num, string][]): string =>
  fmt.terms(a === 0 ? list.filter(([, body]) => body === '') : list);

/** f(x) → texto con la expresión evaluada sustituyendo x por `a` (para «f(a) = …»). */
export function substTex(fn: Fn, a: number): string {
  const A = fmt.paren(a);
  switch (fn.kind) {
    case 'poly': {
      const list: [Num, string][] = [];
      for (let k = fn.p.degree; k >= 0; k--) {
        const c = fn.p.coef(k);
        if (c.isZero()) continue;
        list.push([c, k === 0 ? '' : k === 1 ? A : `${A}^{${k}}`]);
      }
      return T(a, list);
    }
    case 'rat': {
      const nu = fn.m === 0 ? `${fn.n}` : T(a, [[fn.m, A], [fn.n, '']]);
      return r`\frac{${nu}}{${T(a, [[1, A], [fn.q, '']])}}`;
    }
    case 'sqrt':
      return fmt.coef(fn.k, r`\sqrt{${T(a, [[fn.u, A], [fn.v, '']])}}`);
  }
}

/** f′(x) con x sustituida por `a` (sin evaluar), en LaTeX. */
export function dSubstTex(fn: Fn, a: number): string {
  const A = fmt.paren(a);
  switch (fn.kind) {
    case 'poly': {
      const list: [Num, string][] = [];
      const d = fn.p.deriv();
      for (let k = d.degree; k >= 0; k--) {
        const c = d.coef(k);
        if (c.isZero()) continue;
        list.push([c, k === 0 ? '' : k === 1 ? A : `${A}^{${k}}`]);
      }
      return T(a, list);
    }
    case 'rat': {
      const d = fn.m * fn.q - fn.n;
      return sFrac(d, fn.q === 0 ? `${A}^{2}` : r`\left(${T(a, [[1, A], [fn.q, '']])}\right)^{2}`);
    }
    case 'sqrt': {
      const c = Frac.of(fn.k * fn.u, 2);
      const root = r`\sqrt{${T(a, [[fn.u, A], [fn.v, '']])}}`;
      return c.isInt() ? sFrac(c.n, root) : sFrac(fn.k * fn.u, `2${root}`);
    }
  }
}

/* -------------------------------------------------------------------------- */
/*  Polinomios de dos variables (x, h) para desarrollar f(x + h)               */
/* -------------------------------------------------------------------------- */

/** Suma de monomios c·xⁱ·hʲ con coeficientes racionales. */
export class BP {
  private readonly t: Map<string, [number, number, Frac]>;
  private constructor(t: Map<string, [number, number, Frac]>) {
    this.t = t;
  }
  static of(entries: ReadonlyArray<readonly [Num, number, number]>): BP {
    const m = new Map<string, [number, number, Frac]>();
    for (const [c, i, j] of entries) {
      const key = `${i},${j}`;
      const prev = m.get(key);
      const sum = (prev ? prev[2] : Frac.ZERO).add(F(c));
      m.set(key, [i, j, sum]);
    }
    for (const [k, v] of [...m]) if (v[2].isZero()) m.delete(k);
    return new BP(m);
  }
  private list(): [Frac, number, number][] {
    return [...this.t.values()].map(([i, j, c]) => [c, i, j]);
  }
  add(o: BP): BP {
    return BP.of([...this.list(), ...o.list()]);
  }
  neg(): BP {
    return BP.of(this.list().map(([c, i, j]) => [c.neg(), i, j] as const));
  }
  sub(o: BP): BP {
    return this.add(o.neg());
  }
  mul(o: BP): BP {
    const out: [Frac, number, number][] = [];
    for (const [c1, i1, j1] of this.list())
      for (const [c2, i2, j2] of o.list()) out.push([c1.mul(c2), i1 + i2, j1 + j2]);
    return BP.of(out);
  }
  /** Solo los monomios con h (j ≥ 1). */
  onlyH(): BP {
    return BP.of(this.list().filter(([, , j]) => j >= 1));
  }
  /** Divide entre h (todos los monomios deben tener h). */
  divH(): BP {
    return BP.of(this.list().map(([c, i, j]) => [c, i, j - 1] as const));
  }
  isZero(): boolean {
    return this.t.size === 0;
  }
  private sorted(): [Frac, number, number][] {
    return this.list().sort((a, b) => b[1] + b[2] - (a[1] + a[2]) || b[1] - a[1]);
  }
  tex(): string {
    const mono = (i: number, j: number): string =>
      (i === 0 ? '' : i === 1 ? 'x' : `x^{${i}}`) + (j === 0 ? '' : j === 1 ? 'h' : `h^{${j}}`);
    return fmt.terms(this.sorted().map(([c, i, j]) => [c, mono(i, j)] as [Frac, string]));
  }
  /** Sintaxis del motor. */
  ex(): string {
    const mono = (i: number, j: number): string => {
      const parts: string[] = [];
      if (i > 0) parts.push(i === 1 ? 'x' : `x^${i}`);
      if (j > 0) parts.push(j === 1 ? 'h' : `h^${j}`);
      return parts.join('*');
    };
    return ex.terms(this.sorted().map(([c, i, j]) => [c, mono(i, j)] as [Frac, string]));
  }
}

/** f(x + h) como polinomio en x y h. */
export function shiftBP(p: Poly): BP {
  const out: [Num, number, number][] = [];
  for (let k = 0; k <= p.degree; k++) {
    const c = p.coef(k);
    if (c.isZero()) continue;
    for (let j = 0; j <= k; j++) out.push([c.mul(comb(k, j)), k - j, j]);
  }
  return BP.of(out);
}

/** f(x) como BP (solo x). */
export function baseBP(p: Poly): BP {
  const out: [Num, number, number][] = [];
  for (let k = 0; k <= p.degree; k++) if (!p.coef(k).isZero()) out.push([p.coef(k), k, 0]);
  return BP.of(out);
}

/** a·x + b·h + c como BP. */
const lin3 = (a: number, b: number, c: number): BP => BP.of([[a, 1, 0], [b, 0, 1], [c, 0, 0]]);

/** Texto `f(x + h)` sustituido sin desarrollar: c₂(x + h)² + c₁(x + h) + c₀. */
function polySubstXh(p: Poly): string {
  const list: [Num, string][] = [];
  for (let k = p.degree; k >= 0; k--) {
    const c = p.coef(k);
    if (c.isZero()) continue;
    list.push([c, k === 0 ? '' : k === 1 ? '(x + h)' : `(x + h)^{${k}}`]);
  }
  return fmt.terms(list);
}

/* -------------------------------------------------------------------------- */
/*  Pasos con h en un punto a: f′(a) = lím (f(a + h) − f(a))/h                  */
/* -------------------------------------------------------------------------- */

const DEF_POINT = (a: number): string =>
  r`f'(${a}) = \lim_{h \to 0} \frac{f(${a} + h) - f(${a})}{h}`;

/** Cociente de diferencias ya simplificado (como expresión de h), en LaTeX. */
export function quotientTex(fn: Fn, a: number): string {
  const A = F(a);
  switch (fn.kind) {
    case 'poly': {
      const g = fn.p.compose(Poly.of(1, a));
      return g.sub(g.coef(0)).divmod(Poly.of(1, 0)).q.toLatex('h');
    }
    case 'rat': {
      const s = a + fn.q;
      const D = fn.m * fn.q - fn.n;
      return sFrac(D, `${fmt.coef(s, r`\left(${fmt.linear(1, s, 'h')}\right)`)}`);
    }
    case 'sqrt': {
      const s = A.mul(fn.u).add(fn.v).toNumber();
      const q = intSqrt(s);
      return kMul(fn.k, r`\frac{${fn.u}}{\sqrt{${fmt.linear(fn.u, s, 'h')}} + ${q}}`);
    }
  }
}

/** Pasos completos de f′(a) con la definición en h (5 pasos). */
export function stepsPointH(fn: Fn, a: number): SolutionStep[] {
  const fA = fnAt(fn, a);
  const dA = dAt(fn, a);
  const askFa = { prompt: r`¿Cuánto vale $f(${a})$?`, answer: ans.frac(fA) };
  const first = step(
    r`Escribe la definición con $a = ${a}$ y calcula $f(${a})$ sustituyendo $x = ${a}$.`,
    r`\begin{aligned} f'(${a}) &= \lim_{h \to 0} \frac{f(${a} + h) - f(${a})}{h} \\ f(${a}) &= ${substTex(fn, a)} = ${fmt.num(fA)} \end{aligned}`,
    askFa,
  );

  if (fn.kind === 'poly') {
    const g = fn.p.compose(Poly.of(1, a));
    const f0 = g.coef(0);
    const num = g.sub(f0);
    const qh = num.divmod(Poly.of(1, 0)).q;
    const bin = r`(${fmt.linear(1, a, 'h')})`;
    const sub: [Num, string][] = [];
    for (let k = fn.p.degree; k >= 0; k--) {
      const c = fn.p.coef(k);
      if (c.isZero()) continue;
      sub.push([c, k === 0 ? '' : k === 1 ? bin : `${bin}^{${k}}`]);
    }
    return [
      first,
      step(
        r`Calcula $f(${a} + h)$: sustituye $x$ por $${a} + h$ y desarrolla.`,
        r`f(${a} + h) = ${fmt.terms(sub)} = ${g.toLatex('h')}`,
      ),
      step(
        r`Resta $f(${a}) = ${fmt.num(f0)}$ al resultado: los términos constantes se cancelan y el numerador queda con $h$ en todos sus términos.`,
        r`f(${a} + h) - f(${a}) = ${num.toLatex('h')}`,
        { prompt: r`Escribe $f(${a} + h) - f(${a})$ desarrollado y simplificado.`, answer: ans.expr(num.toExpr('h'), { form: 'expanded', vars: ['h'] }) },
      ),
      step(
        r`Divide entre $h$: saca $h$ como factor común del numerador y cancélalo (en el límite $h \to 0$ pero $h \neq 0$).`,
        r`\frac{f(${a} + h) - f(${a})}{h} = \frac{h\left(${qh.toLatex('h')}\right)}{h} = ${qh.toLatex('h')}`,
        { prompt: r`¿A qué expresión en $h$ se reduce el cociente de diferencias?`, answer: ans.expr(qh.toExpr('h'), { form: 'simplified', vars: ['h'] }) },
      ),
      step(
        r`Ahora sí puedes hacer $h \to 0$: los términos con $h$ desaparecen y queda el valor de la expresión en $h = 0$.`,
        r`f'(${a}) = \lim_{h \to 0} \left(${qh.toLatex('h')}\right) = ${fmt.num(dA)}`,
      ),
    ];
  }

  if (fn.kind === 'rat') {
    const s = a + fn.q;
    const N = fn.m * a + fn.n;
    const D = fn.m * fn.q - fn.n; // = m s − N
    const hs = fmt.linear(1, s, 'h');
    const sMul = (body: string): string => fmt.coef(s, body);
    const numAfter = fmt.linear(fn.m, N, 'h');
    const fAh = r`\frac{${numAfter}}{${hs}}`;
    const exp1 = r`\left(${numAfter}\right) \cdot ${fmt.paren(s)}`;
    const exp2 = r`${fmt.paren(N)}\left(${hs}\right)`;
    const expanded = fmt.terms([[fn.m * s, 'h'], [N * s, ''], [-N, 'h'], [-N * s, '']]);
    const den = sMul(r`\left(${hs}\right)`);
    return [
      first,
      step(
        r`Calcula $f(${a} + h)$ (sustituye y simplifica numerador y denominador) y escribe la resta $f(${a} + h) - f(${a})$ con denominador común.`,
        r`\begin{aligned} f(${a} + h) &= ${fAh} \\ f(${a} + h) - f(${a}) &= ${fAh} - ${fmt.paren(fA)} = \frac{${exp1} - ${exp2}}{${den}} \end{aligned}`,
      ),
      step(
        r`Desarrolla el numerador: los términos sin $h$ se cancelan y lo que queda es un múltiplo de $h$.`,
        r`\frac{${expanded}}{${den}} = \frac{${fmt.coef(D, 'h')}}{${den}}`,
        { prompt: r`El numerador se reduce a $c\,h$. ¿Cuánto vale $c$?`, answer: ans.num(D) },
      ),
      step(
        r`Divide entre $h$: el $h$ del numerador se cancela con el de la división.`,
        r`\frac{f(${a} + h) - f(${a})}{h} = ${sFrac(D, den)}`,
      ),
      step(
        r`Haz $h \to 0$: en el denominador, $h$ se vuelve $0$ y los dos factores quedan iguales (ambos valen $${s}$).`,
        r`f'(${a}) = ${sFrac(D, `${fmt.paren(s)} \\cdot ${fmt.paren(s)}`)} = ${fmt.num(dA)}`,
        { prompt: r`¿Cuánto vale el denominador cuando $h = 0$?`, answer: ans.num(s * s) },
      ),
    ];
  }

  // sqrt
  const s = fn.u * a + fn.v;
  const q = intSqrt(s);
  const inner = fmt.linear(fn.u, s, 'h');
  const root = r`\sqrt{${inner}}`;
  return [
    first,
    step(
      r`Calcula $f(${a} + h)$: dentro de la raíz, $${fmt.terms([[fn.u, `(${a} + h)`], [fn.v, '']])} = ${inner}$. Escribe el cociente${fn.k === 1 ? '' : ` sacando el factor $${fn.k}$`}.`,
      r`\frac{f(${a} + h) - f(${a})}{h} = ${kMul(fn.k, r`\frac{${root} - ${q}}{h}`)}`,
    ),
    step(
      r`Es una forma $0/0$ con una raíz: multiplica arriba y abajo por el conjugado $${root} + ${q}$. Arriba queda una diferencia de cuadrados.`,
      r`${kMul(fn.k, r`\frac{${root} - ${q}}{h} \cdot \frac{${root} + ${q}}{${root} + ${q}}`)} = ${kMul(fn.k, r`\frac{(${inner}) - ${q * q}}{h\left(${root} + ${q}\right)}`)} = ${kMul(fn.k, r`\frac{${fmt.coef(fn.u, 'h')}}{h\left(${root} + ${q}\right)}`)}`,
    ),
    step(
      r`Cancela $h$ (con $h \neq 0$).`,
      r`\frac{f(${a} + h) - f(${a})}{h} = ${kMul(fn.k, r`\frac{${fn.u}}{${root} + ${q}}`)}`,
    ),
    step(
      r`Haz $h \to 0$: la raíz se vuelve $\sqrt{${s}} = ${q}$ y el denominador vale $${q} + ${q}$.`,
      r`f'(${a}) = ${kMul(fn.k, r`\frac{${fn.u}}{${q} + ${q}}`)} = ${fmt.num(dA)}`,
      { prompt: r`¿Cuánto vale el denominador $\sqrt{${s}} + ${q}$?`, answer: ans.num(2 * q) },
    ),
  ];
}

/* -------------------------------------------------------------------------- */
/*  Pasos con x → a: f′(a) = lím (f(x) − f(a))/(x − a)                          */
/* -------------------------------------------------------------------------- */

/** Solo polinomios y k/(x+q) (m = 0). 4 pasos. */
export function stepsPointXA(fn: Fn, a: number, lhs?: string): SolutionStep[] {
  const L = lhs ?? r`f'(${a})`;
  const fA = fnAt(fn, a);
  const dA = dAt(fn, a);
  const first = step(
    r`Escribe la definición como límite cuando $x \to ${a}$ y calcula $f(${a})$.`,
    r`\begin{aligned} ${L} &= \lim_{x \to ${a}} \frac{f(x) - f(${a})}{x - ${fmt.paren(a)}} \\ f(${a}) &= ${substTex(fn, a)} = ${fmt.num(fA)} \end{aligned}`,
    { prompt: r`¿Cuánto vale $f(${a})$?`, answer: ans.frac(fA) },
  );
  const xa = fmt.linear(1, -a, 'x');
  if (fn.kind === 'poly') {
    const num = fn.p.sub(fA);
    const Q = num.divmod(Poly.of(1, -a)).q;
    return [
      first,
      step(
        r`Calcula el numerador $f(x) - f(${a})$. Al evaluar en $x = ${a}$ se anula, así que $(${xa})$ es un factor.`,
        r`f(x) - f(${a}) = ${fn.p.toLatex('x')} - ${fmt.paren(fA)} = ${num.toLatex('x')}`,
      ),
      step(
        r`Factoriza el numerador dividiéndolo entre $(${xa})$ y cancela ese factor con el denominador (con $x \neq ${a}$).`,
        r`\frac{${num.toLatex('x')}}{${xa}} = \frac{(${xa})\left(${Q.toLatex('x')}\right)}{${xa}} = ${Q.toLatex('x')}`,
        { prompt: r`¿Qué expresión queda después de cancelar $(${xa})$?`, answer: ans.expr(Q.toExpr('x'), { form: 'simplified', vars: ['x'] }) },
      ),
      step(
        r`Evalúa el límite sustituyendo $x = ${a}$ en lo que quedó.`,
        r`${L} = \lim_{x \to ${a}} \left(${Q.toLatex('x')}\right) = ${fmt.num(dA)}`,
      ),
    ];
  }
  if (fn.kind !== 'rat' || fn.m !== 0) throw new Error('stepsPointXA: solo polinomios y k/(x + q)');
  const s = a + fn.q;
  const n = fn.n;
  const xq = linX(fn.q);
  return [
    first,
    step(
      r`Resta las fracciones con denominador común y desarrolla el numerador: $${n}\cdot ${fmt.paren(s)} - ${fmt.paren(n)}(${xq}) = ${fmt.coef(-n, `(${xa})`)}$.`,
      r`f(x) - f(${a}) = ${sFrac(n, xq)} - ${fmt.paren(Frac.of(n, s))} = \frac{${fmt.coef(-n, r`\left(${xa}\right)`)}}{${fmt.coef(s, r`\left(${xq}\right)`)}}`,
    ),
    step(
      r`Divide entre $(${xa})$: ese factor se cancela (con $x \neq ${a}$).`,
      r`\frac{f(x) - f(${a})}{x - ${fmt.paren(a)}} = ${sFrac(-n, fmt.coef(s, r`\left(${xq}\right)`))}`,
      { prompt: r`¿Cuánto vale el numerador que queda tras cancelar?`, answer: ans.num(-n) },
    ),
    step(
      r`Evalúa el límite sustituyendo $x = ${a}$: en el denominador, los dos factores valen $${s}$.`,
      r`${L} = ${sFrac(-n, `${fmt.paren(s)} \\cdot ${fmt.paren(s)}`)} = ${fmt.num(dA)}`,
    ),
  ];
}

/* -------------------------------------------------------------------------- */
/*  Pasos para la función derivada f′(x) con h (5 pasos)                        */
/* -------------------------------------------------------------------------- */

export function stepsFunctionH(fn: Fn): SolutionStep[] {
  const def = r`f'(x) = \lim_{h \to 0} \frac{f(x + h) - f(x)}{h}`;
  if (fn.kind === 'poly') {
    const p = fn.p;
    const shift = shiftBP(p);
    const base = baseBP(p);
    const numer = shift.sub(base); // solo con h
    const quo = numer.divH();
    return [
      step(
        r`Escribe la definición de la derivada y calcula $f(x + h)$: sustituye $x$ por $x + h$ y desarrolla.`,
        r`\begin{aligned} f'(x) &= \lim_{h \to 0} \frac{f(x + h) - f(x)}{h} \\ f(x + h) &= ${polySubstXh(p)} \\ &= ${shift.tex()} \end{aligned}`,
      ),
      step(
        r`Resta $f(x) = ${p.toLatex('x')}$: los términos que no llevan $h$ se cancelan, y todo el numerador queda con $h$.`,
        r`f(x + h) - f(x) = ${numer.tex()}`,
        { prompt: r`Escribe $f(x + h) - f(x)$ desarrollado y simplificado.`, answer: ans.expr(numer.ex(), { form: 'expanded', vars: ['x', 'h'] }) },
      ),
      step(
        r`Divide entre $h$: saca $h$ como factor común del numerador y cancélalo (en el límite $h \to 0$, pero $h \neq 0$).`,
        r`\frac{f(x + h) - f(x)}{h} = \frac{h\left(${quo.tex()}\right)}{h} = ${quo.tex()}`,
        { prompt: r`¿A qué expresión se reduce el cociente de diferencias?`, answer: ans.expr(quo.ex(), { form: 'simplified', vars: ['x', 'h'] }) },
      ),
      step(
        r`Haz $h \to 0$: todos los términos que llevan $h$ desaparecen.`,
        r`f'(x) = \lim_{h \to 0} \left(${quo.tex()}\right) = ${dTex(fn)}`,
      ),
    ];
  }
  if (fn.kind === 'rat') {
    const { m, n, q } = fn;
    const D = m * q - n;
    const xq = linX(q);
    const xhq = fmt.terms([[1, 'x'], [1, 'h'], [q, '']]);
    const numH = m === 0 ? `${n}` : fmt.terms([[m, 'x'], [m, 'h'], [n, '']]);
    const numX = m === 0 ? `${n}` : fmt.linear(m, n, 'x');
    const nPar = m === 0 ? fmt.paren(n) : '';
    const prod1 = lin3(m, m, n).mul(lin3(1, 0, q));
    const prod2 = lin3(m, 0, n).mul(lin3(1, 1, q));
    const Dh = fmt.coef(D, 'h');
    const wrap = (s: string): string => r`\left(${s}\right)`;
    // Denominadores: x + q (sin paréntesis si es solo x) y x + h + q.
    const xqW = q === 0 ? 'x' : wrap(xq);
    const xhqW = wrap(xhq);
    // Numerador sobre el denominador común, sin signos dobles.
    const combined =
      m === 0
        ? `${fmt.coef(n, xqW)} ${n > 0 ? '-' : '+'} ${fmt.coef(Math.abs(n), xhqW)}`
        : `${wrap(numH)}${xqW} - ${wrap(numX)}${xhqW}`;
    void nPar;
    return [
      step(
        r`Escribe la definición y calcula $f(x + h)$: sustituye $x$ por $x + h$ y simplifica.`,
        r`\begin{aligned} f'(x) &= \lim_{h \to 0} \frac{f(x + h) - f(x)}{h} \\ f(x + h) &= \frac{${numH}}{${xhq}} \end{aligned}`,
      ),
      step(
        r`Resta las dos fracciones con el denominador común $(${xhq})(${xq})$.`,
        r`f(x + h) - f(x) = \frac{${numH}}{${xhq}} - \frac{${numX}}{${xq}} = \frac{${combined}}{${xhqW}${xqW}}`,
      ),
      step(
        r`Desarrolla el numerador: casi todo se cancela y queda un múltiplo de $h$.`,
        r`${prod1.tex()} - \left(${prod2.tex()}\right) = ${Dh}`,
        { prompt: r`El numerador se reduce a $c\,h$. ¿Cuánto vale $c$?`, answer: ans.num(D) },
      ),
      step(
        r`Divide entre $h$: el factor $h$ del numerador se cancela con la división.`,
        r`\frac{f(x + h) - f(x)}{h} = ${sFrac(D, r`${xhqW}${xqW}`)}`,
      ),
      step(
        r`Haz $h \to 0$: en el denominador, $${xhq}$ pasa a ser $${xq}$, y los dos factores iguales forman un cuadrado.`,
        r`f'(x) = ${dTex(fn)}`,
      ),
    ];
  }
  // sqrt
  const { k, u, v } = fn;
  const inner = fmt.linear(u, v, 'x');
  const innerH = fmt.terms([[u, 'x'], [u, 'h'], [v, '']]);
  const rt = r`\sqrt{${inner}}`;
  const rtH = r`\sqrt{${innerH}}`;
  return [
    step(
      r`Escribe la definición y calcula $f(x + h)$: dentro de la raíz, $x$ se sustituye por $x + h$. Saca el factor ${k === 1 ? 'común' : `$${k}$`} del numerador.`,
      r`\frac{f(x + h) - f(x)}{h} = ${kMul(k, r`\frac{${rtH} - ${rt}}{h}`)}`,
    ),
    step(
      r`Es una forma $0/0$ con raíces: multiplica arriba y abajo por el conjugado $${rtH} + ${rt}$.`,
      r`${kMul(k, r`\frac{${rtH} - ${rt}}{h} \cdot \frac{${rtH} + ${rt}}{${rtH} + ${rt}}`)} = ${kMul(k, r`\frac{\left(${innerH}\right) - \left(${inner}\right)}{h\left(${rtH} + ${rt}\right)}`)}`,
    ),
    step(
      r`Simplifica el numerador (diferencia de cuadrados): queda un múltiplo de $h$, que se cancela con el $h$ del denominador.`,
      r`${kMul(k, r`\frac{${fmt.coef(u, 'h')}}{h\left(${rtH} + ${rt}\right)}`)} = ${kMul(k, r`\frac{${u}}{${rtH} + ${rt}}`)}`,
      { prompt: r`En el numerador, $(${innerH}) - (${inner})$ es igual a $c\,h$. ¿Cuánto vale $c$?`, answer: ans.num(u) },
    ),
    step(
      r`Haz $h \to 0$: $\sqrt{${innerH}}$ se vuelve $${rt}$ y el denominador es $2${rt}$.`,
      kMul(k, r`\frac{${u}}{2${rt}}`) === dTex(fn) ? r`f'(x) = ${dTex(fn)}` : r`f'(x) = ${kMul(k, r`\frac{${u}}{2${rt}}`)} = ${dTex(fn)}`,
    ),
  ];
}

/* -------------------------------------------------------------------------- */
/*  Generadores de funciones al azar                                            */
/* -------------------------------------------------------------------------- */

/** Polinomio aleatorio por nivel (nunca constante; f′ no es la función cero). */
export function randPoly(rng: Rng, level: 1 | 2 | 3): Poly {
  for (let i = 0; i < 100; i++) {
    let p: Poly;
    if (level === 1) {
      const a = rng.int(1, 3) * rng.sign();
      const withC = rng.bool(0.6);
      p = withC ? Poly.of(a, 0, rng.intNZ(-6, 6)) : rng.bool(0.5) ? Poly.of(a, rng.intNZ(-5, 5), 0) : Poly.of(a, 0, 0);
    } else if (level === 2) {
      p = Poly.of(rng.int(1, 3) * rng.sign(), rng.intNZ(-6, 6), rng.intNZ(-6, 6));
    } else if (rng.bool(0.6)) {
      p = Poly.of(rng.int(1, 2) * rng.sign(), rng.int(-3, 3), rng.int(-5, 5), rng.int(-5, 5));
    } else {
      const lead = Frac.of(rng.pick([1, 3, -1, -3]), 2);
      p = Poly.of(lead, rng.intNZ(-4, 4), rng.int(-4, 4));
    }
    if (p.degree >= 2) return p;
  }
  return Poly.of(1, -2, 3);
}

/** Función racional (mx + n)/(x + q) por nivel. */
export function randRat(rng: Rng, level: 1 | 2 | 3): Fn {
  for (let i = 0; i < 100; i++) {
    let fn: Fn;
    if (level <= 2) {
      const q = level === 1 ? 0 : rng.int(-4, 4);
      fn = { kind: 'rat', m: 0, n: rng.intNZ(-6, 6), q };
    } else {
      fn = { kind: 'rat', m: rng.pick([1, 2, 3, -1, -2]), n: rng.intNZ(-5, 5), q: rng.intNZ(-4, 4) };
    }
    if (fn.kind === 'rat' && fn.m * fn.q - fn.n !== 0) return fn;
  }
  return { kind: 'rat', m: 0, n: 2, q: 1 };
}

/** Enteros a en [lo, hi] donde u·a + v es cuadrado perfecto positivo (hasta 4²). */
export function sqrtPoints(fn: Fn, lo: number, hi: number): number[] {
  if (fn.kind !== 'sqrt') return [];
  const out: number[] = [];
  for (let a = lo; a <= hi; a++) {
    const s = fn.u * a + fn.v;
    if (s > 0 && s <= 16 && Math.round(Math.sqrt(s)) ** 2 === s) out.push(a);
  }
  return out;
}

/** Función con raíz k√(ux + v) por nivel (siempre con al menos un punto «limpio» en [-4, 10]). */
export function randSqrt(rng: Rng, level: 1 | 2 | 3): Fn {
  for (let i = 0; i < 200; i++) {
    let fn: Fn;
    if (level === 1) fn = { kind: 'sqrt', k: 1, u: 1, v: rng.pick([0, 0, 1, 2, 3, -1, -2]) };
    else if (level === 2) fn = { kind: 'sqrt', k: rng.pick([1, 1, 2, -1, 3]), u: 1, v: rng.int(-3, 5) };
    else fn = { kind: 'sqrt', k: rng.pick([1, 2, -1, -2, 3]), u: rng.pick([1, 2, 3, -1, -2]), v: rng.int(-5, 8) };
    if (sqrtPoints(fn, -4, 10).length >= 2) return fn;
  }
  return { kind: 'sqrt', k: 1, u: 1, v: 0 };
}

/** Un punto a (entero) donde la función esté definida y, en 'sqrt', ua + v sea cuadrado perfecto. */
export function pickPoint(rng: Rng, fn: Fn, opts: { nonzero?: boolean; range?: [number, number]; nonzeroDeriv?: boolean } = {}): number {
  const [lo, hi] = opts.range ?? [-3, 3];
  if (fn.kind === 'sqrt') {
    let cands = sqrtPoints(fn, lo - 3, hi + 6).filter((a) => !(opts.nonzero && a === 0));
    if (cands.length === 0) cands = sqrtPoints(fn, -4, 10);
    return cands.length ? rng.pick(cands) : 1;
  }
  for (let i = 0; i < 100; i++) {
    const a = rng.int(lo, hi);
    if (opts.nonzero && a === 0) continue;
    if (!validAt(fn, a)) continue;
    if (fn.kind === 'rat' && (Math.abs(a + fn.q) > 5 || Math.abs(a + fn.q) < 2)) continue;
    if (opts.nonzeroDeriv && dAt(fn, a).isZero()) continue;
    return a;
  }
  return 1;
}

/** Máximo común divisor de numerador y denominador es 1 (útil para comprobaciones). */
export const isReduced = (f: Frac): boolean => gcd(Math.abs(f.n), f.d) === 1;

