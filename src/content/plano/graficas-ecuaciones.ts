/**
 * Gráficas de ecuaciones: intersecciones con los ejes y simetría (eje x, eje y, origen).
 * Todavía no hay funciones: se trabaja con ecuaciones en x e y.
 */
import { defineTopic, r, ans, step, fmt, graph, Frac, Poly, gcd } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { WIN6 } from './_plano';

const VARIANTS = ['intersecciones', 'intersecciones-implicita', 'simetria', 'puntos-simetricos'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Variante 1: intersecciones de y = polinomio (o recta)                      */
/* -------------------------------------------------------------------------- */

function intersecciones(rng: Rng, level: Level): Problem {
  const labelX = r`Intersecciones con el eje $x$ (valores de $x$)`;
  const labelY = r`Intersección con el eje $y$ (valor de $y$)`;

  /* --- Nivel 1: recta  Ax + By = C con intersecciones enteras --- */
  if (level === 1) {
    let p = 3, q = 2;
    for (let i = 0; i < 100; i++) {
      p = rng.intNZ(-6, 6);
      q = rng.intNZ(-6, 6);
      if (Math.abs(p) !== Math.abs(q) || rng.bool(0.2)) break;
    }
    // x/p + y/q = 1  →  q·x + p·y = p·q  (se reduce y se deja A > 0)
    const g = gcd(Math.abs(p), Math.abs(q));
    let A = q / g, B = p / g, C = (p * q) / g;
    if (A < 0) { A = -A; B = -B; C = -C; }
    const eq = r`${fmt.terms([[A, 'x'], [B, 'y']])} = ${C}`;
    return {
      variant: 'intersecciones',
      statement: r`Halla las intersecciones con los ejes de la gráfica de $${eq}$. Escribe el valor de $x$ donde cruza el eje $x$ y el valor de $y$ donde cruza el eje $y$.`,
      answer: ans.multi([
        [labelX, ans.set([p])],
        [labelY, ans.num(q)],
      ]),
      oracle: [
        { kind: 'roots', lhs: `(${A})*x + (${B})*0`, rhs: `${C}`, part: 0 },
        { kind: 'roots', lhs: `(${A})*0 + (${B})*y`, rhs: `${C}`, var: 'y', part: 1 },
      ],
      seconds: 60,
      hints: [
        r`Un punto del eje $x$ tiene $y = 0$; un punto del eje $y$ tiene $x = 0$.`,
        r`Sustituye $y = 0$ y despeja $x$; después sustituye $x = 0$ y despeja $y$.`,
      ],
      solution: [
        step(r`Los puntos del eje $x$ tienen $y = 0$. Sustituye $y = 0$ en la ecuación.`, r`${fmt.coef(A, 'x')} = ${C}`),
        step(
          r`Despeja $x$ dividiendo entre $${A}$.`,
          A === 1 ? r`x = ${C}` : r`x = \frac{${C}}{${A}} = ${p}`,
          { prompt: r`¿Cuánto vale $x$ cuando $y = 0$?`, answer: ans.num(p) },
        ),
        step(r`Los puntos del eje $y$ tienen $x = 0$. Sustituye $x = 0$ y despeja $y$.`, B === 1 ? r`y = ${C}` : r`${fmt.coef(B, 'y')} = ${C} \quad\Rightarrow\quad y = ${q}`),
        step(r`La gráfica cruza el eje $x$ en $${fmt.point(p, 0)}$ y el eje $y$ en $${fmt.point(0, q)}$.`),
      ],
    };
  }

  /* --- Niveles 2 y 3: parábola y = ax² + bx + c con raíces racionales --- */
  let poly = Poly.of(1, -5, 6);
  let roots: Frac[] = [Frac.of(2), Frac.of(3)];
  let factored = '';
  for (let i = 0; i < 200; i++) {
    if (level === 2) {
      const p = rng.intNZ(-6, 6);
      const q = rng.intNZ(-6, 6);
      if (p === q) continue;
      poly = Poly.fromRoots([p, q], 1);
      roots = [Frac.of(p), Frac.of(q)];
      factored = r`(${fmt.linear(1, -p)})(${fmt.linear(1, -q)})`;
    } else {
      const a1 = rng.pick([1, 2, 3]);
      const a2 = rng.pick([1, 2, 3]);
      const b1 = rng.intNZ(-5, 5);
      const b2 = rng.intNZ(-5, 5);
      if (a1 * a2 === 1 || Frac.of(b1, a1).equals(Frac.of(b2, a2))) continue;
      const lead = a1 * a2;
      const mid = -(a1 * b2 + a2 * b1);
      const cst = b1 * b2;
      if (gcd(gcd(lead, Math.abs(mid)), Math.abs(cst)) !== 1) continue;
      poly = Poly.of(lead, mid, cst);
      roots = [Frac.of(b1, a1), Frac.of(b2, a2)];
      factored = r`(${fmt.linear(a1, -b1)})(${fmt.linear(a2, -b2)})`;
    }
    break;
  }
  const c0 = poly.eval(0).toNumber();
  const expr = poly.toExpr('x');
  const tex = poly.toLatex('x');
  const rootTex = roots.map((f) => fmt.num(f));

  return {
    variant: 'intersecciones',
    statement: r`Halla las intersecciones con los ejes de la gráfica de $y = ${tex}$. Escribe los valores de $x$ donde cruza el eje $x$ (separados por comas) y el valor de $y$ donde cruza el eje $y$.`,
    answer: ans.multi([
      [labelX, ans.set(roots)],
      [labelY, ans.num(c0)],
    ]),
    oracle: [
      { kind: 'roots', lhs: expr, rhs: '0', part: 0 },
      { kind: 'value', expr, at: { x: 0 }, part: 1 },
    ],
    seconds: level === 2 ? 100 : 140,
    hints: [
      r`Para el eje $x$ haz $y = 0$ y resuelve la ecuación cuadrática (factoriza). Para el eje $y$ haz $x = 0$.`,
      level === 2
        ? r`Busca dos números que multiplicados den el término independiente y sumados den el coeficiente de $x$.`
        : r`Como el coeficiente de $x^2$ no es $1$, prueba los factores $(ax + b)(cx + d)$ y comprueba multiplicando.`,
    ],
    solution: [
      step(r`Los puntos del eje $x$ tienen $y = 0$: iguala la expresión a cero.`, r`0 = ${tex}`),
      step(r`Factoriza el lado derecho (puedes comprobar multiplicando los factores).`, r`${tex} = ${factored}`),
      step(
        r`Un producto es cero solo si algún factor es cero: iguala cada factor a cero y despeja.`,
        r`x = ${rootTex[0]} \quad\text{o}\quad x = ${rootTex[1]}`,
        { prompt: r`¿Cuáles son los valores de $x$ cuando $y = 0$?`, answer: ans.set(roots) },
      ),
      step(
        r`Los puntos del eje $y$ tienen $x = 0$: sustituye $x = 0$; solo sobrevive el término independiente.`,
        r`y = ${c0}`,
        { prompt: r`¿Cuánto vale $y$ cuando $x = 0$?`, answer: ans.num(c0) },
      ),
      step(
        r`La gráfica cruza el eje $x$ en $${fmt.point(roots[0], 0)}$ y $${fmt.point(roots[1], 0)}$, y el eje $y$ en $${fmt.point(0, c0)}$.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: intersecciones de ecuaciones implícitas                        */
/* -------------------------------------------------------------------------- */

function interseccionesImplicita(rng: Rng, level: Level): Problem {
  const labelX = r`Intersecciones con el eje $x$ (valores de $x$)`;
  const labelY = r`Intersecciones con el eje $y$ (valores de $y$)`;

  if (level === 3) {
    // x = (y − p)(y − q): una intersección con el eje x y dos con el eje y.
    let p = 2, q = -1;
    for (let i = 0; i < 100; i++) {
      p = rng.intNZ(-5, 5);
      q = rng.intNZ(-5, 5);
      if (p !== q) break;
    }
    const poly = Poly.fromRoots([p, q], 1);
    const c0 = p * q;
    const expr = poly.toExpr('y');
    const tex = poly.toLatex('y');
    const fac = r`(${fmt.linear(1, -p, 'y')})(${fmt.linear(1, -q, 'y')})`;
    return {
      variant: 'intersecciones-implicita',
      statement: r`Halla las intersecciones con los ejes de la gráfica de $x = ${tex}$. Escribe los valores de $x$ donde cruza el eje $x$ y los valores de $y$ donde cruza el eje $y$ (separados por comas).`,
      answer: ans.multi([
        [labelX, ans.set([c0])],
        [labelY, ans.set([p, q])],
      ]),
      oracle: [
        { kind: 'roots', lhs: 'x', rhs: poly.toExpr('y').replace(/y/g, '(0)'), part: 0 },
        { kind: 'roots', lhs: expr, rhs: '0', var: 'y', part: 1 },
      ],
      seconds: 110,
      hints: [
        r`Aquí $x$ está despejada en términos de $y$. Para el eje $x$ haz $y = 0$; para el eje $y$ haz $x = 0$.`,
        r`Al hacer $x = 0$ queda una ecuación cuadrática en $y$: factorízala.`,
      ],
      solution: [
        step(r`Eje $x$: sustituye $y = 0$; solo sobrevive el término independiente.`, r`x = ${c0}`, {
          prompt: r`¿Cuánto vale $x$ cuando $y = 0$?`,
          answer: ans.num(c0),
        }),
        step(r`Eje $y$: sustituye $x = 0$ y resuelve la ecuación en $y$.`, r`0 = ${tex}`),
        step(r`Factoriza e iguala cada factor a cero.`, r`0 = ${fac} \quad\Rightarrow\quad y = ${p} \ \text{o}\ y = ${q}`),
        step(
          r`La gráfica cruza el eje $x$ en $${fmt.point(c0, 0)}$ y el eje $y$ en $${fmt.point(0, p)}$ y $${fmt.point(0, q)}$.`,
        ),
      ],
    };
  }

  if (level === 1) {
    // x² + y² = n²: cuatro intersecciones.
    const n = rng.int(2, 9);
    return {
      variant: 'intersecciones-implicita',
      statement: r`Halla las intersecciones con los ejes de la gráfica de $x^{2} + y^{2} = ${n * n}$. Escribe los valores de $x$ donde cruza el eje $x$ y los de $y$ donde cruza el eje $y$ (separados por comas).`,
      answer: ans.multi([
        [labelX, ans.set([n, -n])],
        [labelY, ans.set([n, -n])],
      ]),
      oracle: [
        { kind: 'roots', lhs: `x^2 + 0^2`, rhs: `${n * n}`, part: 0 },
        { kind: 'roots', lhs: `0^2 + y^2`, rhs: `${n * n}`, var: 'y', part: 1 },
      ],
      seconds: 60,
      hints: [r`Con $y = 0$ queda una ecuación solo en $x$; con $x = 0$, solo en $y$.`, r`Al sacar raíz cuadrada recuerda que hay dos signos: $\pm$.`],
      solution: [
        step(r`Eje $x$: sustituye $y = 0$.`, r`x^{2} + 0^{2} = ${n * n} \quad\Rightarrow\quad x^{2} = ${n * n}`),
        step(r`Saca raíz cuadrada en ambos lados; hay dos soluciones, una positiva y otra negativa.`, r`x = ${n} \ \text{o}\ x = ${-n}`, {
          prompt: r`¿Cuál es la solución positiva para $x$?`,
          answer: ans.num(n),
        }),
        step(r`Eje $y$: sustituye $x = 0$ y procede igual.`, r`y^{2} = ${n * n} \quad\Rightarrow\quad y = ${n} \ \text{o}\ y = ${-n}`),
        step(r`Cruza el eje $x$ en $${fmt.point(n, 0)}$ y $${fmt.point(-n, 0)}$, y el eje $y$ en $${fmt.point(0, n)}$ y $${fmt.point(0, -n)}$.`),
      ],
    };
  }

  // Nivel 2: a x² + b y² = c con intersecciones enteras (x²/p² + y²/q² = 1).
  let p = 3, q = 2;
  for (let i = 0; i < 100; i++) {
    p = rng.int(1, 6);
    q = rng.int(1, 6);
    if (p !== q && (p > 1 || q > 1)) break;
  }
  const g = gcd(q * q, p * p);
  const A = (q * q) / g;
  const B = (p * p) / g;
  const C = (p * p * q * q) / g;
  const eq = r`${fmt.terms([[A, 'x^{2}'], [B, 'y^{2}']])} = ${C}`;
  return {
    variant: 'intersecciones-implicita',
    statement: r`Halla las intersecciones con los ejes de la gráfica de $${eq}$. Escribe los valores de $x$ donde cruza el eje $x$ y los de $y$ donde cruza el eje $y$ (separados por comas).`,
    answer: ans.multi([
      [labelX, ans.set([p, -p])],
      [labelY, ans.set([q, -q])],
    ]),
    oracle: [
      { kind: 'roots', lhs: `(${A})*x^2 + (${B})*0^2`, rhs: `${C}`, part: 0 },
      { kind: 'roots', lhs: `(${A})*0^2 + (${B})*y^2`, rhs: `${C}`, var: 'y', part: 1 },
    ],
    seconds: 90,
    hints: [r`Con $y = 0$ queda una ecuación solo en $x$; con $x = 0$, solo en $y$.`, r`Despeja el cuadrado y saca raíz cuadrada, sin olvidar los dos signos.`],
    solution: [
      step(
        r`Eje $x$: sustituye $y = 0$ y despeja $x^{2}$.`,
        A === 1 ? r`x^{2} = ${C}` : r`${fmt.coef(A, 'x^{2}')} = ${C} \quad\Rightarrow\quad x^{2} = \frac{${C}}{${A}} = ${p * p}`,
      ),
      step(r`Saca raíz cuadrada: hay dos soluciones.`, r`x = ${p} \ \text{o}\ x = ${-p}`, {
        prompt: r`¿Cuál es la solución positiva para $x$?`,
        answer: ans.num(p),
      }),
      step(
        r`Eje $y$: sustituye $x = 0$ y despeja $y^{2}$.`,
        B === 1 ? r`y^{2} = ${C} \quad\Rightarrow\quad y = ${q} \ \text{o}\ y = ${-q}` : r`y^{2} = \frac{${C}}{${B}} = ${q * q} \quad\Rightarrow\quad y = ${q} \ \text{o}\ y = ${-q}`,
      ),
      step(r`Cruza el eje $x$ en $${fmt.point(p, 0)}$ y $${fmt.point(-p, 0)}$, y el eje $y$ en $${fmt.point(0, q)}$ y $${fmt.point(0, -q)}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: tipo de simetría de una ecuación                               */
/* -------------------------------------------------------------------------- */

/** Término c·x^i·y^j. */
type Term = [coef: number, i: number, j: number];
interface Eq {
  lhs: Term[];
  rhs: Term[];
}

/** Cuerpo LaTeX de x^i y^j; `sx`/`sy` = -1 sustituye la variable por su opuesta (entre paréntesis). */
function body(i: number, j: number, sx = 1, sy = 1): string {
  const part = (v: string, k: number, s: number): string => {
    if (k === 0) return '';
    const base = s === -1 ? `(-${v})` : v;
    return k === 1 ? base : `${base}^{${k}}`;
  };
  return `${part('x', i, sx)}${part('y', j, sy)}`;
}

const side = (terms: Term[], sx = 1, sy = 1, flip = false): string =>
  fmt.terms(terms.map(([c, i, j]) => [flip ? c * sx ** i * sy ** j : c, body(i, j, flip ? 1 : sx, flip ? 1 : sy)] as [number, string]));

const eqTex = (e: Eq, sx = 1, sy = 1, flip = false): string => `${side(e.lhs, sx, sy, flip)} = ${side(e.rhs, sx, sy, flip)}`;

/** Multiplicador de cada término al hacer x → sx·x, y → sy·y (todos del lado «lhs − rhs»). */
function multipliers(e: Eq, sx: number, sy: number): number[] {
  return [...e.lhs, ...e.rhs].map(([, i, j]) => sx ** i * sy ** j);
}

function symmetric(e: Eq, sx: number, sy: number): boolean {
  const m = multipliers(e, sx, sy);
  return m.every((v) => v === m[0]);
}

type Template = (rng: Rng) => Eq;

const T_Y_AXIS_1: Template = (rng) => ({ lhs: [[1, 0, 1]], rhs: [[rng.intNZ(-3, 3, [1, -1]), 2, 0], [rng.intNZ(-8, 8), 0, 0]] }); // y = a x² + c
const T_X_AXIS_1: Template = (rng) => ({ lhs: [[1, 1, 0]], rhs: [[rng.intNZ(-3, 3, [1, -1]), 0, 2], [rng.intNZ(-8, 8), 0, 0]] }); // x = a y² + c
const T_ORIGIN_1: Template = (rng) => ({ lhs: [[1, 0, 1]], rhs: [[rng.intNZ(-4, 4, [1, -1]), 3, 0]] }); // y = a x³
const T_NONE_1: Template = (rng) => ({ lhs: [[1, 0, 1]], rhs: [[rng.intNZ(-3, 3, [1, -1]), 1, 0], [rng.intNZ(-8, 8), 0, 0]] }); // y = a x + c
const T_NONE_2: Template = (rng) => ({ lhs: [[1, 0, 1]], rhs: [[1, 2, 0], [rng.intNZ(-5, 5), 1, 0], [rng.intNZ(-8, 8), 0, 0]] }); // y = x² + b x + c
const T_NONE_3: Template = (rng) => ({ lhs: [[1, 0, 1]], rhs: [[1, 3, 0], [rng.intNZ(-8, 8), 0, 0]] }); // y = x³ + c
const T_ORIGIN_2: Template = (rng) => ({ lhs: [[1, 0, 1]], rhs: [[1, 3, 0], [rng.intNZ(-6, 6, [0]), 1, 0]] }); // y = x³ + a x
const T_Y_AXIS_2: Template = (rng) => ({ lhs: [[1, 0, 1]], rhs: [[1, 4, 0], [rng.intNZ(-6, 6), 2, 0]] }); // y = x⁴ + a x²
const T_ORIGIN_3: Template = (rng) => ({ lhs: [[1, 1, 1]], rhs: [[rng.intNZ(-9, 9), 0, 0]] }); // xy = k
const T_ALL_1: Template = (rng) => {
  const n = rng.int(2, 9);
  return { lhs: [[1, 2, 0], [1, 0, 2]], rhs: [[n * n, 0, 0]] }; // x² + y² = n²
};
const T_ALL_2: Template = (rng) => {
  const a = rng.int(1, 4);
  const b = rng.int(2, 5);
  return { lhs: [[a, 2, 0], [b, 0, 2]], rhs: [[rng.int(5, 40), 0, 0]] }; // a x² + b y² = c
};
const T_ALL_3: Template = (rng) => ({ lhs: [[1, 2, 0], [-rng.int(1, 4), 0, 2]], rhs: [[rng.int(2, 12), 0, 0]] }); // x² − a y² = c
const T_X_AXIS_2: Template = (rng) => ({ lhs: [[1, 0, 2]], rhs: [[1, 1, 0], [rng.intNZ(-6, 6), 0, 0]] }); // y² = x + c
const T_Y_AXIS_3: Template = (rng) => ({ lhs: [[1, 2, 1]], rhs: [[rng.intNZ(-9, 9), 0, 0]] }); // x² y = k
const T_ORIGIN_4: Template = (rng) => ({ lhs: [[1, 1, 3]], rhs: [[rng.intNZ(-9, 9), 0, 0]] }); // x y³ = k
const T_X_AXIS_3: Template = (rng) => ({ lhs: [[1, 0, 2]], rhs: [[1, 3, 0], [rng.intNZ(-6, 6, [0]), 1, 0]] }); // y² = x³ + a x
const T_NONE_4: Template = (rng) => ({ lhs: [[1, 0, 1]], rhs: [[1, 4, 0], [rng.intNZ(-4, 4), 3, 0]] }); // y = x⁴ + a x³

function simetria(rng: Rng, level: Level): Problem {
  const pool: Template[][] = [
    [T_Y_AXIS_1, T_X_AXIS_1, T_ORIGIN_1, T_NONE_1, T_Y_AXIS_1, T_X_AXIS_1, T_ORIGIN_1, T_NONE_1, T_NONE_2],
    [T_ALL_1, T_ALL_2, T_ORIGIN_2, T_Y_AXIS_2, T_ORIGIN_3, T_X_AXIS_2, T_NONE_2, T_NONE_3, T_Y_AXIS_1, T_X_AXIS_1],
    [T_ALL_3, T_Y_AXIS_3, T_ORIGIN_4, T_X_AXIS_3, T_NONE_4, T_ORIGIN_3, T_ALL_2, T_ORIGIN_2, T_Y_AXIS_2, T_NONE_3],
  ];
  const e = rng.pick(pool[level - 1])(rng);
  const symX = symmetric(e, 1, -1);
  const symY = symmetric(e, -1, 1);
  const symO = symmetric(e, -1, -1);

  const options = [r`Respecto al eje $x$`, r`Respecto al eje $y$`, r`Respecto al origen`, r`Ninguna de las anteriores`];
  const correct: number[] = [];
  if (symX) correct.push(0);
  if (symY) correct.push(1);
  if (symO) correct.push(2);
  if (correct.length === 0) correct.push(3);

  const test = (name: string, sx: number, sy: number, change: string, isSym: boolean): ReturnType<typeof step> => {
    const subst = eqTex(e, sx, sy);
    const simp = eqTex(e, sx, sy, true);
    const m = multipliers(e, sx, sy);
    const allNeg = m.every((v) => v === -1);
    const verdict = isSym
      ? allNeg
        ? r`Si multiplicas ambos lados por $-1$ recuperas la ecuación original, así que **sí** hay simetría ${name}.`
        : r`Es exactamente la ecuación original, así que **sí** hay simetría ${name}.`
      : r`No es la ecuación original (ni un múltiplo de ella), así que **no** hay simetría ${name}.`;
    return step(
      r`Simetría ${name}: ${change} y simplifica. ${verdict}`,
      r`\begin{aligned} ${subst} \\ ${simp} \end{aligned}`,
      { prompt: r`¿La ecuación que resulta es la original (o un múltiplo de ella)?`, answer: ans.trueFalse(isSym) },
    );
  };

  return {
    variant: 'simetria',
    statement: r`¿Con respecto a cuáles de estos la gráfica de $${eqTex(e)}$ es simétrica? Selecciona todas las que apliquen.`,
    answer: ans.multichoice(options, correct),
    seconds: level === 1 ? 70 : 110,
    hints: [
      r`Para el eje $x$ cambia $y$ por $-y$; para el eje $y$ cambia $x$ por $-x$; para el origen cambia ambas.`,
      r`Si al simplificar queda la misma ecuación, hay simetría. Recuerda que $(-x)^2 = x^2$ pero $(-x)^3 = -x^3$.`,
    ],
    solution: [
      test('respecto al eje $x$', 1, -1, r`sustituye $y$ por $-y$`, symX),
      test('respecto al eje $y$', -1, 1, r`sustituye $x$ por $-x$`, symY),
      test('respecto al origen', -1, -1, r`sustituye $x$ por $-x$ y $y$ por $-y$`, symO),
      step(
        correct[0] === 3
          ? r`Ninguna de las tres pruebas dio la ecuación original: la gráfica no tiene ninguna de estas simetrías.`
          : r`La gráfica es simétrica ${[symX && 'respecto al eje $x$', symY && 'respecto al eje $y$', symO && 'respecto al origen'].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' y $1')}.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: completar puntos simétricos                                    */
/* -------------------------------------------------------------------------- */

type Kind = 'x' | 'y' | 'origen' | 'ambos';

function puntosSimetricos(rng: Rng, level: Level): Problem {
  const kind: Kind = level === 1 ? rng.pick<Kind>(['x', 'y']) : level === 2 ? rng.pick<Kind>(['x', 'y', 'origen']) : 'ambos';
  const count = level === 1 ? 2 : level === 2 ? 3 : 2;
  const names = ['P', 'Q', 'R'];
  let pts: [number, number][] = [];
  let images: [number, number][][] = [];
  const mapper = (k: Kind, [x, y]: [number, number]): [number, number][] => {
    switch (k) {
      case 'x':
        return [[x, -y]];
      case 'y':
        return [[-x, y]];
      case 'origen':
        return [[-x, -y]];
      default:
        return [[x, -y], [-x, y], [-x, -y]];
    }
  };
  for (let i = 0; i < 200; i++) {
    pts = Array.from({ length: count }, (): [number, number] => [rng.intNZ(-5, 5), rng.intNZ(-5, 5)]);
    images = pts.map((p) => mapper(kind, p));
    const all = [...pts, ...images.flat()].map((p) => `${p[0]},${p[1]}`);
    if (new Set(all).size === all.length) break;
  }
  const flat = images.flat();
  const where =
    kind === 'x' ? r`al eje $x$` : kind === 'y' ? r`al eje $y$` : kind === 'origen' ? r`al origen` : r`al eje $x$ y también respecto al eje $y$`;
  const list = pts.map((p, i) => `$${names[i]}${fmt.point(p[0], p[1])}$`);
  const rule =
    kind === 'x'
      ? r`Respecto al eje $x$, el simétrico de $(a, b)$ es $(a, -b)$.`
      : kind === 'y'
        ? r`Respecto al eje $y$, el simétrico de $(a, b)$ es $(-a, b)$.`
        : kind === 'origen'
          ? r`Respecto al origen, el simétrico de $(a, b)$ es $(-a, -b)$.`
          : r`Respecto al eje $x$: $(a, -b)$. Respecto al eje $y$: $(-a, b)$. Con ambas simetrías también está $(-a, -b)$.`;

  const steps = pts.map((p, i) => {
    const imgs = images[i].map((q) => fmt.point(q[0], q[1])).join('$, $');
    return step(
      r`El punto $${names[i]}${fmt.point(p[0], p[1])}$ tiene ${images[i].length === 1 ? 'un simétrico' : 'tres simétricos'}: $${imgs}$.`,
      undefined,
      i === 0
        ? {
            prompt: r`¿Cuál es el simétrico de $${names[0]}${fmt.point(p[0], p[1])}$ ${kind === 'ambos' ? r`respecto al origen` : r`según la simetría indicada`}?`,
            answer: ans.tuple([kind === 'ambos' ? -p[0] : images[0][0][0], kind === 'ambos' ? -p[1] : images[0][0][1]]),
          }
        : undefined,
    );
  });
  steps.unshift(step(rule));
  steps.push(
    step(
      r`Marca todos esos puntos; junto con los dados, quedan así:`,
      undefined,
      undefined,
      graph({
        x: WIN6.x,
        y: WIN6.y,
        equalAspect: true,
        points: [
          ...pts.map(([x, y], i) => ({ x, y, color: 'rojo' as const, label: names[i] })),
          ...flat.map(([x, y]) => ({ x, y, color: 'azul' as const })),
        ],
        alt: `Plano cartesiano con los puntos dados en rojo y sus puntos simétricos en azul.`,
      }),
    ),
  );

  return {
    variant: 'puntos-simetricos',
    statement: r`La gráfica de una ecuación es simétrica respecto ${where} y pasa por los puntos ${list.slice(0, -1).join(', ')} y ${list[count - 1]}. Marca los demás puntos que **tienen** que estar en la gráfica por la simetría (no marques los puntos dados).`,
    figure: graph({
      x: WIN6.x,
      y: WIN6.y,
      equalAspect: true,
      points: pts.map(([x, y], i) => ({ x, y, color: 'rojo' as const, label: names[i] })),
      alt: `Plano cartesiano con los puntos dados marcados en rojo: ${list.length} puntos.`,
    }),
    answer: ans.plotPoints(flat, { x: WIN6.x, y: WIN6.y }),
    seconds: 60 + 20 * flat.length,
    hints: [
      r`Piensa en el espejo: el eje $x$ refleja de arriba hacia abajo, el eje $y$ de izquierda a derecha, y el origen gira el punto media vuelta.`,
      kind === 'ambos' ? r`Con las dos simetrías cada punto genera tres más, uno por cada cuadrante restante.` : r`Cada punto dado genera exactamente un punto simétrico.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'plano/graficas-ecuaciones',

  lesson: {
    intro: r`La gráfica de una ecuación en $x$ e $y$ es el conjunto de todos los puntos cuyas coordenadas la cumplen. Dos datos baratos de obtener te dicen mucho de su forma: **dónde cruza los ejes** (las intersecciones) y **si es un espejo de sí misma** (la simetría). Se obtienen sustituyendo, sin necesidad de trazar nada.`,

    visual: {
      text: r`En la primera figura, la parábola cruza el eje $x$ en dos puntos \verde{verdes}: ahí $y = 0$. Cruza el eje $y$ en el punto \naranja{naranja}: ahí $x = 0$. Para encontrarlos basta sustituir:

$$\verde{y = 0}: \; x^2 - 2x - 3 = 0 \;\Rightarrow\; x = -1,\ 3 \qquad \naranja{x = 0}: \; y = -3.$$

Las otras tres figuras muestran los tres espejos. Con simetría respecto al eje $y$ (segunda figura), cada punto \rojo{rojo} tiene su reflejo al otro lado del eje, a la misma altura. Respecto al eje $x$ (tercera) el reflejo queda a la misma distancia horizontal pero del otro lado del eje $x$. Respecto al origen (cuarta), el punto y su reflejo quedan en lados opuestos del origen, alineados con él.`,
      figures: [
        {
          figure: graph({
            x: [-3, 5],
            y: [-5, 5],
            equalAspect: true,
            fns: [{ expr: 'x^2 - 2x - 3', color: 'azul' }],
            points: [
              { x: -1, y: 0, color: 'verde', label: r`(-1, 0)` },
              { x: 3, y: 0, color: 'verde', label: r`(3, 0)` },
              { x: 0, y: -3, color: 'naranja', label: r`(0, -3)` },
            ],
            alt: `Parábola azul que abre hacia arriba. Cruza el eje x en menos uno y tres, con puntos verdes, y el eje y en menos tres, con un punto naranja.`,
          }),
          caption: r`Intersecciones con el eje $x$ (\verde{$y = 0$}) y con el eje $y$ (\naranja{$x = 0$}).`,
        },
        {
          figure: graph({
            x: [-5, 5],
            y: [-5, 6],
            fns: [{ expr: 'x^2 - 4', color: 'azul' }],
            segments: [{ from: [-3, 5], to: [3, 5], color: 'morado', dashed: true }],
            points: [
              { x: 3, y: 5, color: 'rojo', label: r`(3, 5)` },
              { x: -3, y: 5, color: 'rojo', label: r`(-3, 5)` },
            ],
            alt: `Parábola azul simétrica respecto al eje y. Dos puntos rojos, tres coma cinco y menos tres coma cinco, están a la misma altura a ambos lados del eje y, unidos por un segmento punteado.`,
          }),
          caption: r`Simetría respecto al eje $y$: $(a, b)$ y $(-a, b)$ están en la gráfica. Ejemplo: $y = x^2 - 4$.`,
        },
        {
          figure: graph({
            x: [-5, 6],
            y: [-4, 4],
            parametric: [{ x: 't^2 - 4', y: 't', t: [-3, 3], color: 'azul' }],
            segments: [{ from: [5, -3], to: [5, 3], color: 'morado', dashed: true }],
            points: [
              { x: 5, y: 3, color: 'rojo', label: r`(5, 3)` },
              { x: 5, y: -3, color: 'rojo', label: r`(5, -3)` },
            ],
            alt: `Parábola azul que abre hacia la derecha, simétrica respecto al eje x. Dos puntos rojos, cinco coma tres y cinco coma menos tres, están en la misma vertical a ambos lados del eje x.`,
          }),
          caption: r`Simetría respecto al eje $x$: $(a, b)$ y $(a, -b)$ están en la gráfica. Ejemplo: $x = y^2 - 4$.`,
        },
        {
          figure: graph({
            x: [-4, 4],
            y: [-5, 5],
            fns: [{ expr: 'x^3/4', color: 'azul' }],
            segments: [{ from: [-2, -2], to: [2, 2], color: 'morado', dashed: true }],
            points: [
              { x: 2, y: 2, color: 'rojo', label: r`(2, 2)` },
              { x: -2, y: -2, color: 'rojo', label: r`(-2, -2)` },
            ],
            alt: `Curva azul con forma de ese, simétrica respecto al origen. Dos puntos rojos, dos coma dos y menos dos coma menos dos, están en lados opuestos del origen, unidos por un segmento punteado que pasa por el origen.`,
          }),
          caption: r`Simetría respecto al origen: $(a, b)$ y $(-a, -b)$ están en la gráfica. Ejemplo: $y = \frac{x^3}{4}$.`,
        },
      ],
    },

    auditory: {
      script:
        'Antes de dibujar una gráfica, dos preguntas baratas te cuentan mucho. La primera: ¿dónde cruza los ejes? Si cruza el eje horizontal, la altura ahí es cero; entonces pones cero en la ye y resuelves para la equis. Si cruza el eje vertical, el desplazamiento horizontal es cero; pones cero en la equis y resuelves para la ye. ' +
        'La segunda pregunta: ¿es un espejo de sí misma? Para probar el espejo del eje horizontal, cambias ye por menos ye. Para el espejo del eje vertical, cambias equis por menos equis. Para el espejo del origen, cambias las dos. ' +
        'Si después de simplificar te queda exactamente la misma ecuación, hay simetría. Si queda distinta, no la hay. ' +
        'Fíjate: un número elevado a una potencia par no cambia con el signo, pero uno elevado a una potencia impar sí. Ahí está el secreto de casi todas las pruebas.',
      mnemonic: 'Cruce con el eje x: y vale cero. Cruce con el eje y: x vale cero. Espejo: cambia el signo y compara.',
      selfTalk: '¿Por qué al buscar dónde la gráfica cruza el eje horizontal debes poner y igual a cero? Explica también cómo decides si una ecuación es simétrica respecto al eje vertical.',
    },

    reading: {
      text: r`**Definiciones.** La gráfica de una ecuación en $x$ e $y$ es el conjunto de puntos $(x, y)$ que la satisfacen.

- Una **intersección con el eje $x$** es un punto de la gráfica con $y = 0$.
- Una **intersección con el eje $y$** es un punto de la gráfica con $x = 0$.
- La gráfica es **simétrica respecto al eje $x$** si al sustituir $y$ por $-y$ se obtiene una ecuación equivalente; **respecto al eje $y$** si al sustituir $x$ por $-x$; y **respecto al origen** si al sustituir $x$ por $-x$ y $y$ por $-y$ a la vez.

**Procedimiento.**

1. Intersecciones con el eje $x$: haz $y = 0$ y resuelve para $x$.
2. Intersecciones con el eje $y$: haz $x = 0$ y resuelve para $y$.
3. Simetrías: aplica cada sustitución, simplifica y compara con la ecuación original.

**Notas.**

- Las intersecciones son **puntos**: $(3, 0)$, no solo «3». Puede haber varias, una o ninguna.
- Al resolver $x^2 = k$ con $k > 0$ hay dos soluciones, $\pm\sqrt{k}$.
- Si la gráfica es simétrica respecto a los dos ejes, lo es también respecto al origen. Lo contrario no es cierto: $y = x^3$ es simétrica respecto al origen, pero no respecto a ninguno de los ejes.
- Una sola comprobación con un punto no demuestra una simetría: hay que sustituir variables, no números.`,
      terms: [
        { term: 'Intersección', def: r`Punto donde la gráfica corta un eje coordenado: $(a, 0)$ en el eje $x$, $(0, b)$ en el eje $y$.` },
        { term: 'Simetría', def: r`La gráfica coincide con su reflejo respecto a un eje o al origen.` },
        { term: 'Ecuación equivalente', def: r`Ecuación con exactamente los mismos puntos solución; por ejemplo, multiplicar ambos lados por $-1$ no la cambia.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve los deslizadores $b$ y $c$: la parábola es $y = (x - b)(x - c)$, así que cruza el eje $x$ en $b$ y en $c$. **Predice** primero dónde cruzará el eje $y$ y comprueba con la lectura. Luego busca: 1) valores de $b$ y $c$ para que la gráfica pase por el origen; 2) valores para que la gráfica sea simétrica respecto al eje $y$ (mira la lectura de $b + c$). ¿Qué relación tienen $b$ y $c$ cuando hay simetría?`,
      explore: {
        params: [
          { name: 'b', label: r`b`, min: -3, max: 3, step: 1, value: 1 },
          { name: 'c', label: r`c`, min: -3, max: 3, step: 1, value: -2 },
        ],
        graph: graph({
          x: [-6, 6],
          y: [-10, 10],
          fns: [{ expr: '(x - b)*(x - c)', color: 'azul' }],
          points: [
            { x: 'b', y: 0, color: 'verde' },
            { x: 'c', y: 0, color: 'verde' },
            { x: 0, y: 'b*c', color: 'naranja' },
          ],
          alt: `Parábola azul que cruza el eje x en los valores b y c, con puntos verdes, y el eje y en b por c, con un punto naranja.`,
        }),
        readouts: [
          { label: r`Intersección con el eje $y$ (el valor $b \cdot c$)`, expr: 'b*c', decimals: 0 },
          { label: r`$b + c$ (cero si hay simetría respecto al eje $y$)`, expr: 'b + c', decimals: 0 },
        ],
        prompt: r`Los puntos \verde{verdes} son las intersecciones con el eje $x$ y el punto \naranja{naranja} es la intersección con el eje $y$. Busca cuándo la parábola es simétrica respecto al eje $y$.`,
      },
    },

    formulas: [
      r`\text{Eje } x:\ y = 0 \qquad \text{Eje } y:\ x = 0`,
      r`\text{Simetría respecto al eje } x:\ y \to -y \qquad \text{eje } y:\ x \to -x \qquad \text{origen: ambas}`,
    ],

    mistakes: [
      {
        wrong: r`Para hallar la intersección con el eje $x$ de $y = x^2 - 4$ se hace $x = 0$ y se obtiene $-4$.`,
        right: r`Se hace $y = 0$: $0 = x^2 - 4$, así que $x = 2$ o $x = -2$.`,
        why: r`Se cambian los papeles de los ejes. Un punto sobre el eje $x$ tiene altura cero, o sea $y = 0$. Piensa: «en el eje $x$, la $y$ vale cero».`,
      },
      {
        wrong: r`De $x^2 + y^2 = 25$ con $y = 0$: $x^2 = 25$, así que $x = 5$.`,
        right: r`$x^2 = 25$ da $x = 5$ o $x = -5$: dos intersecciones.`,
        why: r`Al sacar raíz cuadrada de ambos lados hay dos soluciones. Escribe siempre $\pm$.`,
      },
      {
        wrong: r`$y = x^2 + x$ es simétrica respecto al eje $y$ porque $(-1)^2 = 1$.`,
        right: r`Al cambiar $x$ por $-x$ queda $y = x^2 - x$, distinta de la original: no hay simetría.`,
        why: r`Hay que sustituir **toda** la variable en **todos** los términos y comparar la ecuación completa; un término que no cambia no basta.`,
      },
    ],

    realWorld: r`Las intersecciones indican cuándo una cantidad se vuelve cero (por ejemplo, cuándo un proyectil toca el suelo), y la simetría ahorra trabajo: si sabes cómo es la mitad de una gráfica, conoces el resto, como en el diseño de puentes y antenas parabólicas.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'intersecciones-implicita':
        return interseccionesImplicita(rng, level);
      case 'simetria':
        return simetria(rng, level);
      case 'puntos-simetricos':
        return puntosSimetricos(rng, level);
      default:
        return intersecciones(rng, level);
    }
  },
});
