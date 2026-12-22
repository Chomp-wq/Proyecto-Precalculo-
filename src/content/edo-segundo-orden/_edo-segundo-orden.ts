/**
 * Utilidades compartidas por los temas de la unidad «Ecuaciones diferenciales de segundo orden»:
 * ecuaciones homogéneas a·y'' + b·y' + c·y = 0 con coeficientes enteros, su ecuación característica,
 * su solución general y la solución de problemas de valor inicial.
 */
import { Frac, ans, ex, fmt, gcd, lcm, r, step } from '@/content/kit';
import type { Rng, SolutionStep } from '@/core/types';

export const f = (n: number, d = 1): Frac => Frac.of(n, d);

export type Kind = 'reales' | 'repetida' | 'complejas';

/** Exponente de una exponencial: LaTeX y sintaxis del motor (ya multiplicado por x). */
export interface Rate {
  ltx: string;
  ex: string;
}

/** Ecuación homogénea a·y'' + b·y' + c·y = 0 con su tipo de raíces. */
export interface Homog {
  kind: Kind;
  a: number;
  b: number;
  c: number;
  /** Raíces reales (r1 ≤ r2; iguales si es repetida). Con `irr` son solo aproximaciones. */
  r1: Frac;
  r2: Frac;
  /** Raíces complejas α ± βi (β > 0). */
  alpha: Frac;
  beta: Frac;
  /** Raíces irracionales p ± √d. */
  irr?: { p: number; d: number };
}

/* -------------------------------------------------------------------------- */
/*  Construcción                                                               */
/* -------------------------------------------------------------------------- */

/** Polinomio r² + B·r + C llevado a coeficientes enteros primitivos [a, b, c]. */
function primitive(B: Frac, C: Frac): [number, number, number] {
  const L = lcm(B.d, C.d);
  const a = L;
  const b = B.mul(L).toNumber();
  const c = C.mul(L).toNumber();
  const g = gcd(gcd(a, b), c);
  return [a / g, b / g, c / g];
}

const blank = { r1: f(0), r2: f(0), alpha: f(0), beta: f(0) };

export function mkReales(x: Frac, y: Frac): Homog {
  const [r1, r2] = x.cmp(y) <= 0 ? [x, y] : [y, x];
  const [a, b, c] = primitive(r1.add(r2).neg(), r1.mul(r2));
  return { ...blank, kind: 'reales', a, b, c, r1, r2 };
}

export function mkRepetida(x: Frac): Homog {
  const [a, b, c] = primitive(x.mul(-2), x.mul(x));
  return { ...blank, kind: 'repetida', a, b, c, r1: x, r2: x };
}

export function mkComplejas(alpha: Frac, beta: Frac): Homog {
  const [a, b, c] = primitive(alpha.mul(-2), alpha.mul(alpha).add(beta.mul(beta)));
  return { ...blank, kind: 'complejas', a, b, c, alpha, beta };
}

/** Raíces p ± √d con d no cuadrado perfecto: y'' − 2p·y' + (p² − d)·y = 0. */
export function mkIrracionales(p: number, d: number): Homog {
  const approx = Math.sqrt(d);
  return {
    ...blank,
    kind: 'reales',
    a: 1,
    b: -2 * p,
    c: p * p - d,
    r1: f(Math.round((p - approx) * 1000), 1000),
    r2: f(Math.round((p + approx) * 1000), 1000),
    irr: { p, d },
  };
}

/** Racional no nulo p/q con q en `dens` y numerador en [-m, m]. */
function randRational(rng: Rng, m: number, dens: number[]): Frac {
  return Frac.of(rng.intNZ(-m, m), rng.pick(dens));
}

/** Elige una ecuación del tipo y nivel pedidos. Nunca hay raíces nulas. */
export function pickHomog(rng: Rng, level: 1 | 2 | 3, kind: Kind, opts: { irrational?: boolean } = {}): Homog {
  if (kind === 'reales') {
    if (level === 1) {
      const [x, y] = rng.distinctInts(2, -4, 4, [0]);
      return mkReales(f(x), f(y));
    }
    if (level === 2) {
      if (rng.bool(0.45)) {
        // Un coeficiente principal distinto de 1: una raíz fraccionaria con denominador 2 o 3.
        for (let i = 0; i < 50; i++) {
          const x = randRational(rng, 5, [2, 3]);
          const y = f(rng.intNZ(-4, 4));
          if (!x.equals(y) && !x.isInt()) return mkReales(x, y);
        }
      }
      const [x, y] = rng.distinctInts(2, -6, 6, [0]);
      return mkReales(f(x), f(y));
    }
    if (opts.irrational && rng.bool(0.4)) {
      const d = rng.pick([2, 3, 5, 6, 7]);
      return mkIrracionales(rng.int(-3, 3), d);
    }
    for (let i = 0; i < 100; i++) {
      const x = randRational(rng, 5, [2, 3, 4]);
      const y = randRational(rng, 5, [1, 2, 3, 4]);
      if (!x.equals(y) && !x.isInt()) return mkReales(x, y);
    }
    return mkReales(f(1, 2), f(-3));
  }
  if (kind === 'repetida') {
    if (level === 1) return mkRepetida(f(rng.intNZ(-4, 4)));
    if (level === 2) return mkRepetida(f(rng.intNZ(-7, 7)));
    for (let i = 0; i < 100; i++) {
      const x = randRational(rng, 5, [2, 3]);
      if (!x.isInt()) return mkRepetida(x);
    }
    return mkRepetida(f(1, 2));
  }
  // complejas
  if (level === 1) {
    const alpha = rng.bool(0.5) ? f(0) : f(rng.intNZ(-2, 2));
    return mkComplejas(alpha, f(rng.int(1, 4)));
  }
  if (level === 2) {
    const alpha = rng.bool(0.12) ? f(0) : f(rng.intNZ(-3, 3));
    return mkComplejas(alpha, f(rng.int(1, 5)));
  }
  for (let i = 0; i < 100; i++) {
    const alpha = rng.bool(0.2) ? f(0) : Frac.of(rng.intNZ(-5, 5), 2);
    const beta = Frac.of(rng.int(1, 7), 2);
    if (alpha.isInt() && beta.isInt()) continue;
    return mkComplejas(alpha, beta);
  }
  return mkComplejas(f(-1, 2), f(3, 2));
}

/* -------------------------------------------------------------------------- */
/*  Exponentes y formas de la solución                                         */
/* -------------------------------------------------------------------------- */

export const rateOf = (k: Frac): Rate => ({ ltx: fmt.coef(k, 'x'), ex: ex.coef(k, 'x') });
export const eTex = (k: Rate): string => `e^{${k.ltx}}`;
export const eEx = (k: Rate): string => `e^(${k.ex})`;

function rateIrr(p: number, d: number, s: 1 | -1): Rate {
  if (p === 0) return { ltx: r`${s < 0 ? '-' : ''}\sqrt{${d}}\,x`, ex: `${s < 0 ? '-' : ''}sqrt(${d})*x` };
  return {
    ltx: r`\left(${p} ${s < 0 ? '-' : '+'} \sqrt{${d}}\right)x`,
    ex: `(${p} ${s < 0 ? '-' : '+'} sqrt(${d}))*x`,
  };
}

/** Exponentes de las exponenciales de la solución (1 para raíz repetida, 2 para dos reales). */
export function rates(h: Homog): Rate[] {
  if (h.kind === 'repetida') return [rateOf(h.r1)];
  if (h.irr) return [rateIrr(h.irr.p, h.irr.d, -1), rateIrr(h.irr.p, h.irr.d, 1)];
  return [rateOf(h.r1), rateOf(h.r2)];
}

/** Valores de las raíces reales en sintaxis del motor. */
export function rootsEx(h: Homog): string[] {
  if (h.kind === 'repetida') return [h.r1.toExpr()];
  if (h.irr) {
    const { p, d } = h.irr;
    return [p === 0 ? `-sqrt(${d})` : `${p} - sqrt(${d})`, p === 0 ? `sqrt(${d})` : `${p} + sqrt(${d})`];
  }
  return [h.r1.toExpr(), h.r2.toExpr()];
}

/** Valores de las raíces reales en LaTeX. */
export function rootsTex(h: Homog): string[] {
  if (h.kind === 'repetida') return [fmt.num(h.r1)];
  if (h.irr) {
    const { p, d } = h.irr;
    return [p === 0 ? r`-\sqrt{${d}}` : r`${p} - \sqrt{${d}}`, p === 0 ? r`\sqrt{${d}}` : r`${p} + \sqrt{${d}}`];
  }
  return [fmt.num(h.r1), fmt.num(h.r2)];
}

/** LaTeX de α ± βi (signo '+', '-' o '±'). */
export function cplxTex(alpha: Frac, beta: Frac, sign: '+' | '-' | '\\pm'): string {
  const im = fmt.coef(beta, 'i');
  if (alpha.isZero()) return sign === '-' ? `-${im}` : sign === '+' ? im : `\\pm ${im}`;
  return `${fmt.num(alpha)} ${sign} ${im}`;
}

/** Argumento de seno o coseno: `2x`, o entre paréntesis si es fracción. */
export function trigArg(beta: Frac): string {
  return beta.isInt() ? fmt.coef(beta, 'x') : r`\left(${fmt.coef(beta, 'x')}\right)`;
}

/** Suma de términos c·cuerpo en sintaxis del motor (coeficientes siempre con `*`). */
export function exSum(list: ReadonlyArray<readonly [Frac | number, string]>): string {
  let out = '';
  for (const [c0, body] of list) {
    const c = c0 instanceof Frac ? c0 : f(c0);
    if (c.isZero()) continue;
    const abs = c.abs();
    const piece = body === '' ? abs.toExpr() : abs.equals(1) ? body : `${abs.isInt() ? abs.toExpr() : `(${abs.toExpr()})`}*${body}`;
    out += out === '' ? (c.sign() < 0 ? `-${piece}` : piece) : ` ${c.sign() < 0 ? '-' : '+'} ${piece}`;
  }
  return out === '' ? '0' : out;
}

/** Lado derecho de «y = …» con constantes arbitrarias. */
export function generalForm(h: Homog): { ltx: string; ex: string } {
  if (h.kind === 'reales') {
    const [k1, k2] = rates(h);
    return { ltx: `C_{1}${eTex(k1)} + C_{2}${eTex(k2)}`, ex: `C_1*${eEx(k1)} + C_2*${eEx(k2)}` };
  }
  if (h.kind === 'repetida') {
    const [k] = rates(h);
    return { ltx: r`\left(C_{1} + C_{2}x\right)${eTex(k)}`, ex: `(C_1 + C_2*x)*${eEx(k)}` };
  }
  const arg = trigArg(h.beta);
  const argEx = ex.coef(h.beta, 'x');
  const osc = r`C_{1}\cos ${arg} + C_{2}\sen ${arg}`;
  const oscEx = `C_1*cos(${argEx}) + C_2*sin(${argEx})`;
  if (h.alpha.isZero()) return { ltx: osc, ex: oscEx };
  const k = rateOf(h.alpha);
  return { ltx: r`${eTex(k)}\left(${osc}\right)`, ex: `${eEx(k)}*(${oscEx})` };
}

/** Solución con constantes C1 y C2 ya conocidas. */
export function particularForm(h: Homog, C1: Frac, C2: Frac): { ltx: string; ex: string } {
  if (h.kind === 'reales') {
    const [k1, k2] = rates(h);
    return { ltx: fmt.terms([[C1, eTex(k1)], [C2, eTex(k2)]]), ex: exSum([[C1, eEx(k1)], [C2, eEx(k2)]]) };
  }
  if (h.kind === 'repetida') {
    const [k] = rates(h);
    const poly = C2.isZero() ? fmt.num(C1) : C1.isZero() ? fmt.coef(C2, 'x') : fmt.terms([[C1, ''], [C2, 'x']]);
    const polyEx = exSum([[C1, ''], [C2, 'x']]);
    if (C2.isZero()) return { ltx: fmt.coef(C1, eTex(k)), ex: exSum([[C1, eEx(k)]]) };
    if (C1.isZero()) return { ltx: r`${fmt.coef(C2, 'x')}${eTex(k)}`, ex: exSum([[C2, `x*${eEx(k)}`]]) };
    return { ltx: r`\left(${poly}\right)${eTex(k)}`, ex: `(${polyEx})*${eEx(k)}` };
  }
  const arg = trigArg(h.beta);
  const argEx = ex.coef(h.beta, 'x');
  const osc = fmt.terms([[C1, r`\cos ${arg}`], [C2, r`\sen ${arg}`]]);
  const oscEx = exSum([[C1, `cos(${argEx})`], [C2, `sin(${argEx})`]]);
  if (h.alpha.isZero()) return { ltx: osc, ex: oscEx };
  const k = rateOf(h.alpha);
  return { ltx: r`${eTex(k)}\left(${osc}\right)`, ex: `${eEx(k)}*(${oscEx})` };
}

/** y(0) y y'(0) de la solución con constantes C1 y C2 (no vale para irracionales). */
export function initialValues(h: Homog, C1: Frac, C2: Frac): { y0: Frac; v0: Frac } {
  if (h.kind === 'reales') return { y0: C1.add(C2), v0: h.r1.mul(C1).add(h.r2.mul(C2)) };
  if (h.kind === 'repetida') return { y0: C1, v0: h.r1.mul(C1).add(C2) };
  return { y0: C1, v0: h.alpha.mul(C1).add(h.beta.mul(C2)) };
}

/* -------------------------------------------------------------------------- */
/*  Enunciados y soluciones comunes                                            */
/* -------------------------------------------------------------------------- */

/** a·y'' + b·y' + c·y (LaTeX). `v` es el nombre de la función. */
export const odeLhs = (a: number, b: number, c: number, v = 'y'): string =>
  fmt.terms([[a, `${v}''`], [b, `${v}'`], [c, v]]);

/** a·r² + b·r + c (LaTeX). */
export const charLhs = (a: number, b: number, c: number): string => fmt.terms([[a, 'r^{2}'], [b, 'r'], [c, '']]);

/** Residual de la ecuación a·y'' + b·y' + c·y − g (sintaxis del motor para `oracle` y `ans.odeGeneral`). */
export const residual = (a: number, b: number, c: number, g = ''): string =>
  `(${a})*y2 + (${b})*y1 + (${c})*y${g ? ` - (${g})` : ''}`;

export const discriminant = (h: Homog): number => h.b * h.b - 4 * h.a * h.c;

/**
 * Pasos que llevan de la ecuación a las raíces de la ecuación característica:
 * ecuación característica, discriminante (con pregunta) y fórmula general.
 */
export function charSteps(h: Homog): SolutionStep[] {
  const D = discriminant(h);
  const { a, b, c } = h;
  const sub = r`\Delta = b^{2} - 4ac = ${fmt.paren(b)}^{2} - 4 \cdot ${fmt.paren(a)} \cdot ${fmt.paren(c)} = ${D}`;
  const twoA = 2 * a;
  const head = r`r = \frac{-b \pm \sqrt{\Delta}}{2a} = \frac{${b === 0 ? '0' : fmt.num(-b)} \pm \sqrt{${D}}}{${twoA}}`;
  const out: SolutionStep[] = [
    step(
      r`Prueba con $y = e^{rx}$: entonces $y' = re^{rx}$ y $y'' = r^{2}e^{rx}$. Al sustituir, $e^{rx}$ es un factor común que nunca vale $0$, así que puedes dividirlo y queda la **ecuación característica**.`,
      r`${charLhs(a, b, c)} = 0`,
    ),
    step(r`Calcula el discriminante $\Delta = b^{2} - 4ac$, que decide qué tipo de raíces hay.`, sub, {
      prompt: r`¿Cuánto vale el discriminante $\Delta = b^{2} - 4ac$?`,
      answer: ans.num(D),
    }),
  ];
  if (h.kind === 'reales') {
    const [t1, t2] = rootsTex(h);
    out.push(
      step(
        h.irr
          ? r`Como $\Delta > 0$ y no es cuadrado perfecto, hay dos raíces reales distintas e irracionales. Aplica la fórmula general y simplifica el radical.`
          : r`Como $\Delta > 0$, hay dos raíces reales distintas. Aplica la fórmula general.`,
        h.irr
          ? r`${head} = ${h.irr.p === 0 ? '' : h.irr.p}\pm \sqrt{${h.irr.d}}`
          : r`${head} \;\Rightarrow\; r_{1} = ${t1}, \quad r_{2} = ${t2}`,
      ),
    );
  } else if (h.kind === 'repetida') {
    out.push(
      step(
        r`Como $\Delta = 0$, hay una sola raíz real, repetida (de multiplicidad $2$).`,
        r`r = \frac{-b}{2a} = \frac{${b === 0 ? '0' : fmt.num(-b)}}{${twoA}} = ${fmt.num(h.r1)}`,
      ),
    );
  } else {
    out.push(
      step(
        r`Como $\Delta < 0$, las raíces son complejas conjugadas: $\sqrt{${D}} = ${fmt.sqrt(-D)}\,i$. Aplica la fórmula y separa la parte real de la imaginaria.`,
        r`${head} = ${cplxTex(h.alpha, h.beta, '\\pm')}`,
      ),
    );
  }
  return out;
}

/** Plantilla para el texto de «la ecuación» en enunciados: `$a y'' + b y' + c y = 0$`. */
export const odeEq = (h: Homog, v = 'y'): string => `${odeLhs(h.a, h.b, h.c, v)} = 0`;

/** Explicación breve de la forma de la solución general según el tipo. */
export function formExplanation(h: Homog): string {
  if (h.kind === 'reales') {
    return r`Dos raíces reales distintas $r_{1}$ y $r_{2}$ dan las soluciones independientes $e^{r_{1}x}$ y $e^{r_{2}x}$.`;
  }
  if (h.kind === 'repetida') {
    return r`Con una raíz repetida $r$, una solución es $e^{rx}$ y la segunda, independiente, es $xe^{rx}$.`;
  }
  return r`Con raíces $\alpha \pm \beta i$, las soluciones reales independientes son $e^{\alpha x}\cos \beta x$ y $e^{\alpha x}\sen \beta x$.`;
}
