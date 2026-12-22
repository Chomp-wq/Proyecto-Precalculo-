/**
 * Soluciones en series de potencias alrededor de un punto ordinario (x = 0):
 * se sustituye y = Σ cₙxⁿ, se obtiene una relación de recurrencia y se calculan los coeficientes.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { f } from './_edo-segundo-orden';

const VARIANTS = ['relacion-recurrencia', 'coeficientes-recurrencia', 'solucion-serie', 'puntos-singulares'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Ecuaciones                                                                 */
/* -------------------------------------------------------------------------- */

/** lin: y'' + a·x·y' + b·y = 0 · airy: y'' − a·x·y = 0 · leg: (1 − x²)y'' − 2xy' + λy = 0. */
interface Eq {
  fam: 'lin' | 'airy' | 'leg';
  a: number;
  b: number;
  lam: number;
  lhs: string;
}

const mkLin = (a: number, b: number): Eq => ({
  fam: 'lin',
  a,
  b,
  lam: 0,
  lhs: fmt.terms([[1, "y''"], [a, "xy'"], [b, 'y']]),
});
const mkAiry = (a: number): Eq => ({ fam: 'airy', a, b: 0, lam: 0, lhs: fmt.terms([[1, "y''"], [-a, 'xy']]) });
const mkLeg = (lam: number): Eq => ({
  fam: 'leg',
  a: 0,
  b: 0,
  lam,
  lhs: fmt.terms([[1, r`\left(1 - x^{2}\right)y''`], [-2, "xy'"], [lam, 'y']]),
});

/** Coeficientes c₀..c_N dados c₀ y c₁. */
function coefs(eq: Eq, c0: Frac, c1: Frac, N: number): Frac[] {
  const c: Frac[] = [c0, c1];
  for (let m = 2; m <= N; m++) {
    if (eq.fam === 'airy') {
      // c_{n+3} = a·c_n / ((n+3)(n+2)), con c₂ = 0.
      if (m === 2) c.push(f(0));
      else c.push(c[m - 3]!.mul(eq.a).div((m) * (m - 1)));
    } else {
      const n = m - 2;
      const num = eq.fam === 'lin' ? -(eq.a * n + eq.b) : n * (n + 1) - eq.lam;
      c.push(c[n]!.mul(num).div((n + 1) * (n + 2)));
    }
  }
  return c.slice(0, N + 1);
}

/** Numerador (a·n + b)·c_n en LaTeX, sin coeficientes 1 explícitos. */
function linNum(a: number, b: number): string {
  if (a === 0) return fmt.coef(b, 'c_{n}');
  if (b === 0) return fmt.coef(a, r`n\,c_{n}`);
  return r`\left(${fmt.terms([[a, 'n'], [b, '']])}\right)c_{n}`;
}

/** Relación de recurrencia en LaTeX. */
function recTex(eq: Eq): string {
  if (eq.fam === 'airy') return r`c_{n+3} = \frac{${fmt.coef(eq.a, 'c_{n}')}}{(n+3)(n+2)}`;
  if (eq.fam === 'leg') return r`c_{n+2} = \frac{\left(n(n+1) ${fmt.signed(-eq.lam)}\right)c_{n}}{(n+1)(n+2)}`;
  return r`c_{n+2} = \frac{${linNum(-eq.a, -eq.b)}}{(n+1)(n+2)}`;
}

/** Signo y coeficiente delante de una suma (omite el 1). */
const lead = (k: number): string => (k === 1 ? '+ ' : k === -1 ? '- ' : fmt.signed(k));

/** Pasos para obtener la recurrencia (sin el cálculo numérico). */
function recSteps(eq: Eq): SolutionStep[] {
  const S = (p: string, k: string): string => r`\sum_{n=${k}}^{\infty}${p}`;
  const out: SolutionStep[] = [
    step(
      r`Propón $y = \sum_{n=0}^{\infty} c_{n}x^{n}$ y deriva término a término: cada derivada baja el exponente y multiplica por él.`,
      r`y' = \sum_{n=1}^{\infty} n\,c_{n}x^{n-1}, \qquad y'' = \sum_{n=2}^{\infty} n(n-1)\,c_{n}x^{n-2}`,
    ),
  ];
  if (eq.fam === 'lin') {
    out.push(
      step(
        r`Sustituye en la ecuación. Para que todas las sumas tengan $x^{n}$, reindexa $y''$ (cambia $n$ por $n+2$); en los otros términos, $x\,y'$ ya produce $x^{n}$.`,
        [
          r`\sum_{n=0}^{\infty}(n+2)(n+1)c_{n+2}x^{n}`,
          eq.a === 0 ? '' : r`${lead(eq.a)}\sum_{n=0}^{\infty} n\,c_{n}x^{n}`,
          eq.b === 0 ? '' : r`${lead(eq.b)}\sum_{n=0}^{\infty} c_{n}x^{n}`,
          '= 0',
        ]
          .filter((t) => t !== '')
          .join(' '),
      ),
    );
  } else if (eq.fam === 'airy') {
    out.push(
      step(
        r`Sustituye en la ecuación. Reindexa $y''$ con $n \to n+2$; en $x\,y$ el exponente queda $n+1$.`,
        r`\sum_{n=0}^{\infty}(n+2)(n+1)c_{n+2}x^{n} ${lead(-eq.a)}\sum_{n=0}^{\infty} c_{n}x^{n+1} = 0`,
      ),
      step(
        r`El término $x^{0}$ solo aparece en la primera suma: $2c_{2} = 0$. Para $x^{n+1}$ con $n \geq 0$, reindexa la primera suma otra vez (se usa $c_{n+3}$) y junta.`,
        r`c_{2} = 0, \qquad ${fmt.terms([[1, '(n+3)(n+2)c_{n+3}'], [-eq.a, 'c_{n}']])} = 0`,
      ),
    );
  } else {
    out.push(
      step(
        r`Sustituye y reparte $\left(1 - x^{2}\right)y'' = y'' - x^{2}y''$. Reindexa para que todo tenga $x^{n}$: $x^{2}y''$ da $n(n-1)c_{n}x^{n}$ y $2xy'$ da $2n\,c_{n}x^{n}$.`,
        r`\sum_{n=0}^{\infty}(n+2)(n+1)c_{n+2}x^{n} - \sum_{n=0}^{\infty} n(n-1)c_{n}x^{n} - 2\sum_{n=0}^{\infty} n\,c_{n}x^{n} ${lead(eq.lam)}\sum_{n=0}^{\infty} c_{n}x^{n} = 0`,
      ),
    );
  }
  if (eq.fam !== 'airy') {
    out.push(
      step(
        r`Todas las sumas tienen $x^{n}$: el coeficiente de cada potencia debe ser $0$ (una serie es cero solo si todos sus coeficientes lo son).`,
        eq.fam === 'lin'
          ? r`${fmt.terms([[1, '(n+2)(n+1)c_{n+2}'], [eq.a, 'n\\,c_{n}'], [eq.b, 'c_{n}']])} = 0`
          : r`(n+2)(n+1)c_{n+2} - \left(n(n-1) + 2n ${fmt.signed(-eq.lam)}\right)c_{n} = 0`,
      ),
    );
  }
  out.push(step(r`Despeja el coeficiente de mayor índice. Esta es la **relación de recurrencia** (para $n \geq 0$).`, recTex(eq)));
  return out;
}

/** Pasos del cálculo de c₂..c_N a partir de c₀ y c₁. */
function calcSteps(eq: Eq, c: Frac[], N: number): SolutionStep[] {
  const lines: string[] = [];
  const cj = (m: number): string => `c_{${m}}`;
  for (let m = 2; m <= N; m++) {
    if (eq.fam === 'airy') {
      if (m === 2) lines.push(r`c_{2} = 0`);
      else {
        const n = m - 3;
        lines.push(r`c_{${m}} = \frac{${fmt.coef(eq.a, cj(n))}}{${m}\cdot ${m - 1}} = ${fmt.frac(c[m]!.n, c[m]!.d)}`);
      }
    } else {
      const n = m - 2;
      const num = eq.fam === 'lin' ? -(eq.a * n + eq.b) : n * (n + 1) - eq.lam;
      lines.push(r`c_{${m}} = \frac{${fmt.paren(num)}\cdot ${fmt.paren(c[n]!)}}{${n + 1}\cdot ${n + 2}} = ${fmt.frac(c[m]!.n, c[m]!.d)}`.replace(/\\frac\{(-?\d+)\}\{1\}/g, '$1'));
    }
  }
  const ask2 = c[2]!;
  return [
    step(
      r`Con $c_{0}$ y $c_{1}$ libres (son $y(0)$ y $y'(0)$), la recurrencia fija todos los demás. Calcula $c_{2}, c_{3}, \dots$ sustituyendo $n = 0, 1, 2, \dots$`,
      r`\begin{aligned} ${lines.join(r` \\ `)} \end{aligned}`,
      { prompt: r`¿Cuánto vale $c_{2}$?`, answer: ans.frac(ask2.n, ask2.d) },
    ),
  ];
}

/* -------------------------------------------------------------------------- */
/*  Generación de ecuaciones por nivel                                         */
/* -------------------------------------------------------------------------- */

function pickEq(rng: Rng, level: Level): Eq {
  if (level === 1) {
    const t = rng.pick(['pot', 'pot', 'xy']);
    if (t === 'pot') return mkLin(0, rng.intNZ(-4, 4));
    return mkLin(rng.pick([1, 2]), 0);
  }
  if (level === 2) {
    const t = rng.pick(['xy', 'xy', 'airy', 'leg']);
    if (t === 'xy') return mkLin(rng.intNZ(-3, 3), rng.int(-3, 3));
    if (t === 'airy') return mkAiry(rng.intNZ(-3, 3));
    return mkLeg(rng.pick([2, 6, 12]));
  }
  const t = rng.pick(['xy', 'airy', 'leg', 'leg']);
  if (t === 'xy') return mkLin(rng.intNZ(-3, 3), rng.intNZ(-3, 3));
  if (t === 'airy') return mkAiry(rng.intNZ(-3, 3));
  return mkLeg(rng.pick([2, 6, 12, 20, 4, 3, 5]));
}

/** Valores iniciales (c₀, c₁) pequeños y no nulos. */
function pickInit(rng: Rng): [Frac, Frac] {
  return [f(rng.intNZ(-4, 4)), f(rng.intNZ(-4, 4))];
}

const initTxt = (c0: Frac, c1: Frac): string => r`y(0) = ${fmt.num(c0)},\; y'(0) = ${fmt.num(c1)}`;

/* -------------------------------------------------------------------------- */
/*  Variante 1: relación de recurrencia                                        */
/* -------------------------------------------------------------------------- */

function relacion(rng: Rng, level: Level): Problem {
  const eq = pickEq(rng, level);
  const correct = recTex(eq);
  let wrong: string[];
  if (eq.fam === 'airy') {
    wrong = [
      r`c_{n+3} = \frac{${fmt.coef(-eq.a, 'c_{n}')}}{(n+3)(n+2)}`,
      r`c_{n+2} = \frac{${fmt.coef(eq.a, 'c_{n}')}}{(n+2)(n+1)}`,
      r`c_{n+3} = \frac{${fmt.coef(eq.a, 'c_{n}')}}{n+3}`,
    ];
  } else if (eq.fam === 'leg') {
    wrong = [
      r`c_{n+2} = \frac{\left(n(n+1) ${fmt.signed(eq.lam)}\right)c_{n}}{(n+1)(n+2)}`,
      r`c_{n+2} = \frac{\left(n(n-1) ${fmt.signed(-eq.lam)}\right)c_{n}}{(n+1)(n+2)}`,
      r`c_{n+2} = \frac{\left(n(n+1) ${fmt.signed(-eq.lam)}\right)c_{n}}{n(n-1)}`,
    ];
  } else {
    wrong = [
      r`c_{n+2} = \frac{${linNum(eq.a, eq.b)}}{(n+1)(n+2)}`,
      r`c_{n+2} = \frac{${linNum(-eq.a, -eq.b)}}{n(n+1)}`,
      eq.a !== 0
        ? r`c_{n+2} = \frac{${r`\left(${fmt.terms([[-eq.a, 'n'], [-eq.a - eq.b, '']])}\right)c_{n}`}}{(n+1)(n+2)}`
        : r`c_{n+2} = \frac{${fmt.coef(-eq.b, 'c_{n}')}}{n+2}`,
    ];
  }
  const options = [correct, ...wrong].map((t) => `$${t}$`);
  return {
    variant: 'relacion-recurrencia',
    statement: r`Al sustituir $y = \sum_{n=0}^{\infty} c_{n}x^{n}$ en $${eq.lhs} = 0$ e igualar a cero el coeficiente de $x^{n}$, ¿qué relación de recurrencia cumplen los coeficientes?`,
    answer: ans.choice(options, 0),
    seconds: level === 1 ? 120 : 180,
    hints: [
      r`Deriva $y$ término a término y reindexa para que todas las sumas tengan $x^{n}$: en $y''$, $n \to n+2$ (de ahí salen $(n+2)(n+1)c_{n+2}$).`,
      eq.fam === 'airy'
        ? r`El término $x\,y$ tiene exponente $n+1$: al igualar $x^{n+1}$ intervienen $c_{n+3}$ y $c_{n}$.`
        : r`El coeficiente de $x^{n}$ suma $(n+2)(n+1)c_{n+2}$ y los términos con $c_{n}$; despeja $c_{n+2}$.`,
    ],
    solution: recSteps(eq),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: valor de un coeficiente                                        */
/* -------------------------------------------------------------------------- */

function pickN(rng: Rng, level: Level, eq: Eq): number {
  if (eq.fam === 'airy') return level === 1 ? 3 : level === 2 ? rng.pick([3, 4]) : rng.pick([6, 7]);
  return level === 1 ? rng.pick([2, 3]) : level === 2 ? rng.pick([4, 5]) : rng.pick([5, 6]);
}

function coeficientes(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 400; i++) {
    const eq = pickEq(rng, level);
    const [c0, c1] = pickInit(rng);
    const N = pickN(rng, level, eq);
    const c = coefs(eq, c0, c1, N);
    const cN = c[N]!;
    if (cN.n === 0 || Math.abs(cN.n) > 400 || cN.d > 800) continue;
    return {
      variant: 'coeficientes-recurrencia',
      statement: r`La solución de $${eq.lhs} = 0$ con $${initTxt(c0, c1)}$ se escribe como $y = \sum_{n=0}^{\infty} c_{n}x^{n}$. Calcula $c_{${N}}$.`,
      answer: ans.frac(cN.n, cN.d),
      seconds: level === 1 ? 120 : level === 2 ? 180 : 240,
      hints: [
        r`$c_{0} = y(0)$ y $c_{1} = y'(0)$. Obtén la relación de recurrencia sustituyendo la serie, y úsala desde $n = 0$ hasta llegar a $c_{${N}}$.`,
        eq.fam === 'airy'
          ? r`Aquí los coeficientes se relacionan de tres en tres: $c_{n+3}$ con $c_{n}$, y además $c_{2} = 0$.`
          : r`La recurrencia salta de dos en dos: los pares dependen de $c_{0}$ y los impares de $c_{1}$.`,
      ],
      solution: [
        ...recSteps(eq),
        step(r`Los dos primeros coeficientes vienen de las condiciones iniciales: $y(0) = c_{0}$ y $y'(0) = c_{1}$.`, r`c_{0} = ${fmt.num(c0)}, \qquad c_{1} = ${fmt.num(c1)}`),
        ...calcSteps(eq, c, N),
        step(r`El coeficiente pedido es el último que calculaste.`, r`c_{${N}} = ${fmt.frac(cN.n, cN.d)}`),
      ],
    };
  }
  return coeficientes(rng, level);
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: solución en serie (polinomio de Taylor de la solución)         */
/* -------------------------------------------------------------------------- */

function polyTex(c: Frac[]): string {
  return fmt.terms(c.map((v, k) => [v, k === 0 ? '' : k === 1 ? 'x' : `x^{${k}}`] as [Frac, string]));
}
function polyEx(c: Frac[]): string {
  return ex.terms(c.map((v, k) => [v, k === 0 ? '' : k === 1 ? 'x' : `x^${k}`] as [Frac, string]));
}

function serie(rng: Rng, level: Level): Problem {
  // Con cierta frecuencia se usan casos con forma cerrada para tener oráculo de Taylor.
  const closed = rng.bool(0.6);
  let eq: Eq;
  let c0 = f(1);
  let c1 = f(1);
  let oracleF: string | undefined;
  if (closed && rng.bool(0.6)) {
    const w = rng.int(1, level === 3 ? 3 : 2);
    const hyper = rng.bool(0.4);
    eq = mkLin(0, hyper ? -w * w : w * w);
    c0 = f(rng.intNZ(-3, 3));
    c1 = f(w * rng.intNZ(-2, 2));
    const s1 = `(${c1.n}/${w * c1.d})`;
    oracleF = hyper
      ? `${c0.n}/${c0.d}*cosh(${w}x) + ${s1}*sinh(${w}x)`
      : `${c0.n}/${c0.d}*cos(${w}x) + ${s1}*sin(${w}x)`;
    if (c1.n === 0) oracleF = hyper ? `${c0.n}/${c0.d}*cosh(${w}x)` : `${c0.n}/${c0.d}*cos(${w}x)`;
  } else if (closed) {
    const a = rng.intNZ(-2, 2);
    eq = mkLin(a, a);
    c0 = f(rng.intNZ(-4, 4));
    c1 = f(0);
    oracleF = `${c0.n}*e^(${-a}*x^2/2)`;
  } else {
    eq = pickEq(rng, level);
    [c0, c1] = pickInit(rng);
  }
  const N = level === 1 ? 3 : level === 2 ? 4 : 5;
  const c = coefs(eq, c0, c1, N);
  if (c.some((v) => Math.abs(v.n) > 600 || v.d > 2000)) return serie(rng, level);
  return {
    variant: 'solucion-serie',
    statement: r`Halla los términos hasta $x^{${N}}$ de la solución en serie de potencias de $${eq.lhs} = 0$ con $${initTxt(c0, c1)}$. Escribe el polinomio $c_{0} + c_{1}x + \dots + c_{${N}}x^{${N}}$.`,
    answer: ans.expr(polyEx(c)),
    ...(oracleF ? { oracle: { kind: 'taylor' as const, f: oracleF, at: 0, degree: N } } : {}),
    seconds: level === 1 ? 150 : level === 2 ? 220 : 280,
    hints: [
      r`Sustituye $y = \sum c_{n}x^{n}$ para obtener la recurrencia; $c_{0} = y(0)$ y $c_{1} = y'(0)$.`,
      r`Calcula los coeficientes uno a uno hasta $c_{${N}}$ y escríbelos como el polinomio $\sum_{n=0}^{${N}} c_{n}x^{n}$ (si algún coeficiente es $0$, ese término no aparece).`,
    ],
    solution: [
      ...recSteps(eq),
      step(r`Los dos primeros coeficientes vienen de las condiciones iniciales.`, r`c_{0} = ${fmt.num(c0)}, \qquad c_{1} = ${fmt.num(c1)}`),
      ...calcSteps(eq, c, N),
      step(r`Arma el polinomio con los coeficientes (omite los que valen $0$).`, r`y \approx ${polyTex(c)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: puntos singulares y radio garantizado                          */
/* -------------------------------------------------------------------------- */

function singulares(rng: Rng, level: Level): Problem {
  if (level < 3) {
    const lead = level === 1 ? 1 : rng.pick([1, 2, 3]);
    let p = rng.intNZ(-6, 6);
    let q = -p;
    if (level === 2) q = rng.intNZ(-6, 6, [p]);
    else {
      p = Math.abs(p);
      q = -p;
    }
    const s = p + q;
    const prod = p * q;
    const P2 = fmt.terms([[lead, 'x^{2}'], [-lead * s, 'x'], [lead * prod, '']]);
    const P1 = rng.pick([r`x`, r`2x`, '']);
    return {
      variant: 'puntos-singulares',
      statement: r`Halla los puntos singulares de $\left(${P2}\right)y'' + ${P1}y' + y = 0$, es decir, los valores de $x$ donde el coeficiente de $y''$ se anula.`,
      answer: ans.set([p, q], { label: 'x' }),
      oracle: { kind: 'roots', lhs: ex.terms([[lead, 'x^2'], [-lead * s, 'x'], [lead * prod, '']]), rhs: '0', var: 'x' },
      seconds: 90,
      hints: [
        r`Un punto $x_{0}$ es **ordinario** si el coeficiente de $y''$ no vale $0$ ahí, y **singular** si $P_{2}(x_{0}) = 0$.`,
        r`Iguala a $0$ el coeficiente de $y''$ y resuelve la ecuación cuadrática.`,
      ],
      solution: [
        step(r`Los puntos singulares son los ceros del coeficiente de $y''$, $P_{2}(x) = ${P2}$.`, r`${P2} = 0`),
        step(r`Resuelve la cuadrática (factoriza o usa la fórmula general).`, r`${lead === 1 ? '' : lead}\left(x ${fmt.signed(-p)}\right)\left(x ${fmt.signed(-q)}\right) = 0`, {
          prompt: r`¿Cuánto vale la suma de los dos puntos singulares?`,
          answer: ans.num(s),
        }),
        step(r`En cualquier otro valor de $x$ el coeficiente de $y''$ no es cero: son puntos ordinarios y ahí existen soluciones en serie de potencias.`, r`x = ${p}, \quad x = ${q}`),
      ],
    };
  }
  // Nivel 3: (x − p)² + m²: puntos singulares p ± mi; radio garantizado desde 0 = √(p² + m²).
  const [p, m] = rng.pick([[3, 4], [4, 3], [5, 12], [6, 8], [8, 6], [0, 5], [0, 3], [0, 7]]) as [number, number];
  const pp = p * rng.sign();
  const c0 = pp * pp + m * m;
  const P2 = fmt.terms([[1, 'x^{2}'], [-2 * pp, 'x'], [c0, '']]);
  const R = Math.round(Math.sqrt(c0));
  const square = pp === 0 ? r`x^{2} + ${m * m} = 0` : r`\left(x ${fmt.signed(-pp)}\right)^{2} + ${m * m} = 0`;
  const roots = pp === 0 ? r`x = \pm ${m}i` : r`x = ${pp} \pm ${m}i`;
  return {
    variant: 'puntos-singulares',
    statement: r`Considera $\left(${P2}\right)y'' + y' + y = 0$. Los puntos singulares pueden ser complejos. ¿Cuál es el radio de convergencia mínimo que garantiza el teorema para soluciones en serie de potencias alrededor de $x = 0$?`,
    answer: ans.num(R),
    oracle: { kind: 'value', expr: `sqrt(${c0})` },
    seconds: 200,
    hints: [
      r`El teorema garantiza que la serie alrededor de $x_{0}$ converge al menos hasta la distancia (en el plano complejo) al punto singular más cercano.`,
      r`Los puntos singulares son los ceros de $${P2}$: completa el cuadrado o usa la fórmula general; las raíces complejas también cuentan.`,
    ],
    solution: [
      step(r`Los puntos singulares son los ceros del coeficiente de $y''$. Completa el cuadrado.`, square),
      step(r`Despeja $x$: la raíz cuadrada de $-${m * m}$ es imaginaria.`, roots, {
        prompt: r`¿Cuánto vale la parte imaginaria (sin el signo) de las raíces?`,
        answer: ans.num(m),
      }),
      step(r`La distancia de $x = 0$ a cada raíz es su módulo (las dos están a la misma distancia).`, r`\rho = \sqrt{${pp * pp} + ${m * m}} = \sqrt{${c0}} = ${R}`),
      step(r`Por tanto, el teorema garantiza convergencia al menos para $|x| < ${R}$ (la serie puede converger en un intervalo mayor).`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'edo-segundo-orden/soluciones-series',

  lesson: {
    intro: r`Muchas ecuaciones lineales no tienen soluciones con funciones elementales (por ejemplo $y'' - xy = 0$). Cuando los coeficientes son polinomios, se busca la solución como una **serie de potencias** $y = \sum_{n=0}^{\infty} c_{n}x^{n}$: se sustituye en la ecuación, se agrupan potencias iguales y se obtiene una **relación de recurrencia** que calcula todos los $c_{n}$ a partir de los dos primeros, $c_{0} = y(0)$ y $c_{1} = y'(0)$.`,

    visual: {
      text: r`En la primera figura, la curva \azul{azul} es la solución de $y'' + y = 0$ con $y(0) = 1$ y $y'(0) = 0$, es decir $\cos x$. Las demás son sumas parciales de su serie, con colores que van de menos a más términos: la \verde{verde} usa $1 - \frac{x^{2}}{2}$, la \naranja{naranja} agrega $\frac{x^{4}}{24}$ y la \morado{morada} agrega $-\frac{x^{6}}{720}$. Cuantos más términos, más se pega a la curva \azul{azul}, primero cerca de $x = 0$.

La tabla resume el método en cuatro pasos, cada uno con su color.`,
      figures: [
        {
          figure: graph({
            x: [-4, 4],
            y: [-2, 2],
            fns: [
              { expr: 'cos(x)', color: 'azul', label: r`\cos x` },
              { expr: '1 - x^2/2', color: 'verde', label: r`n \leq 2` },
              { expr: '1 - x^2/2 + x^4/24', color: 'naranja', label: r`n \leq 4` },
              { expr: '1 - x^2/2 + x^4/24 - x^6/720', color: 'morado', label: r`n \leq 6` },
            ],
            alt: `La curva azul del coseno y tres polinomios que se parecen cada vez más a ella cerca del cero conforme se agregan términos.`,
          }),
          caption: r`Sumas parciales de la serie de $\cos x$, solución de $y'' + y = 0$.`,
        },
        {
          figure: table({
            headers: [r`Paso`, r`Qué haces`, r`En $y'' + y = 0$`],
            rows: [
              [r`\azul{1. Proponer}`, r`\azul{$y = \sum c_{n}x^{n}$, y derivar término a término}`, r`\azul{$y'' = \sum (n+2)(n+1)c_{n+2}x^{n}$}`],
              [r`\verde{2. Sustituir}`, r`\verde{Reindexar para que todo tenga $x^{n}$}`, r`\verde{$\sum \left[(n+2)(n+1)c_{n+2} + c_{n}\right]x^{n} = 0$}`],
              [r`\naranja{3. Recurrencia}`, r`\naranja{Cada coeficiente entre corchetes vale $0$}`, r`\naranja{$c_{n+2} = -\dfrac{c_{n}}{(n+1)(n+2)}$}`],
              [r`\morado{4. Calcular}`, r`\morado{Partir de $c_{0}$, $c_{1}$ y subir de índice}`, r`\morado{$c_{2} = -\frac{c_{0}}{2},\; c_{4} = \frac{c_{0}}{24},\dots$}`],
            ],
            alt: `Tabla de cuatro pasos para resolver una ecuación con series de potencias: proponer la serie, sustituir y reindexar, obtener la relación de recurrencia y calcular los coeficientes, ilustrados con la ecuación y segunda más y igual a cero.`,
          }),
          caption: r`El método, paso a paso, aplicado a $y'' + y = 0$.`,
        },
      ],
    },

    auditory: {
      script:
        'Hay ecuaciones diferenciales que no se pueden resolver con funciones conocidas. Para esas, se prueba una idea distinta: suponer que la solución es un polinomio infinito, con coeficientes que todavía no conocemos. ' +
        'Se sustituye ese polinomio infinito en la ecuación y se derivan los términos uno por uno. Después se ordena todo para que cada suma hable de la misma potencia. ' +
        'Como una suma infinita solo vale cero cuando cada uno de sus coeficientes vale cero, el coeficiente de cada potencia debe anularse. Eso produce una regla que se llama relación de recurrencia: te dice cómo calcular cada coeficiente a partir de los anteriores. ' +
        'Solo quedan libres los dos primeros, y son justo el valor de la función y de su derivada en el origen. Con ellos, vas subiendo coeficiente tras coeficiente. ' +
        'Esto funciona cerca de un punto ordinario, es decir, donde el coeficiente de la segunda derivada no se anula, y la serie converge al menos hasta el punto singular más cercano.',
      mnemonic: 'Proponer, sustituir, reindexar, igualar a cero, despejar el índice mayor, y calcular desde los dos primeros.',
      selfTalk: 'Explica en voz alta por qué los coeficientes de cada potencia deben ser cero y qué dos datos dejan libres a los demás.',
    },

    reading: {
      text: r`**Punto ordinario y singular.** Para $P_{2}(x)\,y'' + P_{1}(x)\,y' + P_{0}(x)\,y = 0$ con $P_{i}$ polinomios, $x_{0}$ es un **punto ordinario** si $P_{2}(x_{0}) \neq 0$ y **singular** si $P_{2}(x_{0}) = 0$.

**Teorema.** Si $x_{0}$ es ordinario, existen dos soluciones linealmente independientes de la forma $y = \sum_{n=0}^{\infty} c_{n}(x - x_{0})^{n}$, y su radio de convergencia es al menos la distancia de $x_{0}$ al punto singular más cercano (en el plano complejo).

**Método** (con $x_{0} = 0$).

1. Propón $y = \sum_{n=0}^{\infty} c_{n}x^{n}$, con $y' = \sum_{n=1}^{\infty} n c_{n}x^{n-1}$ y $y'' = \sum_{n=2}^{\infty} n(n-1)c_{n}x^{n-2}$.
2. Sustituye y **reindexa** cada suma para que todas tengan $x^{n}$ (por ejemplo, en $y''$ cambia $n$ por $n+2$ y obtienes $(n+2)(n+1)c_{n+2}x^{n}$).
3. Iguala a $0$ el coeficiente total de cada $x^{n}$: es la **relación de recurrencia**.
4. Calcula los $c_{n}$ a partir de $c_{0}$ y $c_{1}$, que quedan como constantes arbitrarias (o $y(0)$ y $y'(0)$).

**Ejemplo.** En $y'' + y = 0$: $(n+2)(n+1)c_{n+2} + c_{n} = 0$, es decir $c_{n+2} = -\frac{c_{n}}{(n+1)(n+2)}$. Con $c_{0}$ y $c_{1}$: $y = c_{0}\left(1 - \frac{x^{2}}{2!} + \frac{x^{4}}{4!} - \cdots\right) + c_{1}\left(x - \frac{x^{3}}{3!} + \cdots\right) = c_{0}\cos x + c_{1}\sen x$.

**Notas.**

- Al reindexar, cuida que los límites inferiores coincidan; los primeros términos que sobran se escriben aparte.
- En $y'' - xy = 0$ la recurrencia relaciona $c_{n+3}$ con $c_{n}$ y además $c_{2} = 0$.
- Si la recurrencia se anula desde cierto punto, la serie es un polinomio (por ejemplo, los polinomios de Legendre).`,
      terms: [
        { term: 'Relación de recurrencia', def: r`Fórmula que da $c_{n+2}$ (o $c_{n+3}$) en función de coeficientes anteriores; sale de igualar a cero el coeficiente de cada potencia.` },
        { term: 'Punto ordinario', def: r`Valor $x_{0}$ donde el coeficiente de $y''$ no se anula; ahí existen soluciones en serie de potencias.` },
        { term: 'Punto singular', def: r`Valor $x_{0}$ donde el coeficiente de $y''$ vale $0$; puede impedir una solución en serie de potencias.` },
        { term: 'Reindexar', def: r`Cambiar el índice de una suma (por ejemplo $n \to n + 2$) para que todas las sumas tengan la misma potencia de $x$.` },
      ],
    },

    kinesthetic: {
      activity: r`Para $y'' + y = 0$, la solución con $y(0) = a$ y $y'(0) = b$ es $a\cos x + b\sen x$. La curva \naranja{naranja} es la suma parcial hasta $x^{5}$ que sale de la recurrencia, y la \azul{punteada azul} es la solución exacta. **Predice** qué pasará cuando muevas $a$ y $b$: ¿cambia qué tan bien se parecen las dos curvas? Prueba varios valores y luego mira qué sucede lejos del origen, en los extremos de la gráfica. Usa las lecturas para comprobar que $c_{2} = -\frac{a}{2}$ y $c_{3} = -\frac{b}{6}$ (la recurrencia con $n = 0$ y $n = 1$).`,
      explore: {
        params: [
          { name: 'a', label: r`a = y(0)`, min: -3, max: 3, step: 0.5, value: 1 },
          { name: 'b', label: r`b = y'(0)`, min: -3, max: 3, step: 0.5, value: 1 },
        ],
        graph: graph({
          x: [-3.5, 3.5],
          y: [-8, 8],
          fns: [
            { expr: 'a*cos(x) + b*sin(x)', color: 'azul', dashed: true },
            { expr: 'a*(1 - x^2/2 + x^4/24) + b*(x - x^3/6 + x^5/120)', color: 'naranja' },
          ],
          alt: `Una curva azul punteada que es la solución exacta y una curva naranja que es su polinomio de grado cinco; coinciden cerca del cero y se separan hacia los extremos.`,
        }),
        readouts: [
          { label: r`$c_{2} = -\frac{a}{2}$`, expr: '-a/2', decimals: 2 },
          { label: r`$c_{3} = -\frac{b}{6}$`, expr: '-b/6', decimals: 2 },
          { label: r`Diferencia en $x = 3$ (exacta $-$ polinomio)`, expr: 'a*cos(3) + b*sin(3) - (a*(1 - 4.5 + 81/24) + b*(3 - 4.5 + 243/120))', decimals: 2 },
        ],
        prompt: r`Curva \naranja{naranja}: suma parcial hasta $x^{5}$. Curva \azul{azul punteada}: solución exacta $a\cos x + b\sen x$.`,
      },
    },

    formulas: [
      r`y = \sum_{n=0}^{\infty} c_{n}x^{n}, \quad c_{0} = y(0), \; c_{1} = y'(0)`,
      r`y'' = \sum_{n=0}^{\infty}(n+2)(n+1)\,c_{n+2}\,x^{n}`,
      r`y'' + y = 0 \;\Rightarrow\; c_{n+2} = -\frac{c_{n}}{(n+1)(n+2)}`,
    ],

    mistakes: [
      {
        wrong: r`En $y'' + y = 0$: $c_{n+2} = -\dfrac{c_{n}}{n(n-1)}$`,
        right: r`$c_{n+2} = -\dfrac{c_{n}}{(n+1)(n+2)}$`,
        why: r`Al reindexar $y''$ con $n \to n+2$, el factor $n(n-1)$ se vuelve $(n+2)(n+1)$. Dejarlo sin cambiar produciría divisiones entre $0$ desde $n = 0$.`,
      },
      {
        wrong: r`En $y'' - xy = 0$: $c_{n+2} = \dfrac{c_{n}}{(n+2)(n+1)}$`,
        right: r`$c_{2} = 0$ y $c_{n+3} = \dfrac{c_{n}}{(n+3)(n+2)}$`,
        why: r`El factor $x$ sube el exponente en uno: $x\,c_{n}x^{n} = c_{n}x^{n+1}$. Hay que igualar la potencia $x^{n+1}$, que viene de $c_{n+3}$; y la potencia $x^{0}$ da $2c_{2} = 0$.`,
      },
      {
        wrong: r`Como $c_{0}$ y $c_{1}$ no se determinan, la ecuación está mal planteada`,
        right: r`$c_{0}$ y $c_{1}$ son las dos constantes arbitrarias de una ecuación de segundo orden`,
        why: r`Una ecuación de segundo orden tiene dos constantes libres. Aquí son $y(0) = c_{0}$ y $y'(0) = c_{1}$; todo lo demás queda fijado por la recurrencia.`,
      },
    ],

    realWorld: r`Las ecuaciones de Airy (óptica y mecánica cuántica), de Legendre (campos gravitacional y eléctrico) y de Bessel (ondas en un tambor) se resuelven con series de potencias; calculadoras y software usan esas series para evaluar funciones especiales.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'coeficientes-recurrencia':
        return coeficientes(rng, level);
      case 'solucion-serie':
        return serie(rng, level);
      case 'puntos-singulares':
        return singulares(rng, level);
      default:
        return relacion(rng, level);
    }
  },
});
