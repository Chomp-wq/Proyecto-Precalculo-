/**
 * Número de soluciones de un sistema lineal 2×2: consistente independiente,
 * inconsistente o consistente dependiente, e interpretación geométrica.
 */
import { defineTopic, r, ans, step, fmt, graph, Frac, gcd } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { type Lin, XY, eq2, lhsTex, sysTex, aligned, divChain, numPart } from './_sistemas-a';

const VARIANTS = ['pendientes', 'forma-estandar', 'desde-grafica', 'valor-de-k'] as const;
type Variant = (typeof VARIANTS)[number];
type Kind = 'unica' | 'ninguna' | 'infinitas';

const OPTIONS = [
  r`**Una solución**: consistente e independiente (las rectas se cortan en un punto).`,
  r`**Ninguna solución**: inconsistente (las rectas son paralelas y distintas).`,
  r`**Infinitas soluciones**: consistente y dependiente (las dos ecuaciones describen la misma recta).`,
];
const KIND_INDEX: Record<Kind, number> = { unica: 0, ninguna: 1, infinitas: 2 };
const classify = (kind: Kind) => ans.choice(OPTIONS, KIND_INDEX[kind], { fixedOrder: true });

const CONCLUSION: Record<Kind, string> = {
  unica: r`Las pendientes son distintas: las rectas no son paralelas, así que se cortan en **un solo punto**. El sistema tiene **una solución** (consistente e independiente).`,
  ninguna: r`Las pendientes son iguales pero las ordenadas al origen son distintas: las rectas son **paralelas y distintas**, nunca se cortan. El sistema **no tiene solución** (inconsistente).`,
  infinitas: r`Misma pendiente y misma ordenada al origen: las dos ecuaciones describen **la misma recta**. Todos sus puntos son soluciones: el sistema tiene **infinitas soluciones** (consistente y dependiente).`,
};

/** Recta y = m x + b. */
interface Line {
  m: Frac;
  b: Frac;
}

/** Recta en forma explícita `y = mx + b`. */
const explicitTex = (l: Line): string => `y = ${fmt.terms([[l.m, 'x'], [l.b, '']])}`;

/** Ecuación de la recta en forma estándar a x + b y = c con enteros (m = p/q, b entero), multiplicada por t. */
function standardOf(l: Line, t: number): Lin {
  const q = l.m.d;
  const p = l.m.n;
  // q y = p x + q b  →  -p x + q y = q b
  const bq = l.b.mul(q);
  if (!bq.isInt()) throw new Error('standardOf: ordenada no entera tras escalar');
  return eq2(-p * t, q * t, bq.toNumber() * t);
}

/** Pendiente y ordenada de una ecuación a x + b y = c. */
function lineOf(e: Lin): Line {
  return { m: Frac.of(-e.co[0], e.co[1]), b: Frac.of(e.k, e.co[1]) };
}

/** Pasos para comparar pendientes y ordenadas de dos rectas ya conocidas. */
function compareSteps(l1: Line, l2: Line, kind: Kind, askB = true): SolutionStep[] {
  const slopes = r`m_1 = ${fmt.num(l1.m)}, \qquad m_2 = ${fmt.num(l2.m)}`;
  if (kind === 'unica') {
    return [step(r`Compara las pendientes. ${CONCLUSION.unica}`, slopes)];
  }
  return [
    step(r`Compara las pendientes: son iguales, así que las rectas son paralelas o la misma recta.`, slopes),
    step(
      r`Compara las ordenadas al origen para decidir cuál de los dos casos es. ${CONCLUSION[kind]}`,
      r`b_1 = ${fmt.num(l1.b)}, \qquad b_2 = ${fmt.num(l2.b)}`,
      askB ? { prompt: r`¿Cuál es la ordenada al origen $b_2$ de la segunda recta?`, answer: numPart(l2.b) } : undefined,
    ),
  ];
}

/** Elige una pendiente distinta de las dadas. */
function otherSlope(rng: Rng, pool: Frac[], not: Frac): Frac {
  const opts = pool.filter((m) => !m.equals(not));
  return rng.pick(opts);
}

const INT_SLOPES = [-3, -2, -1, 1, 2, 3].map((n) => Frac.of(n));
const FRAC_SLOPES = [Frac.of(1, 2), Frac.of(-1, 2), Frac.of(3, 2), Frac.of(-3, 2), Frac.of(1, 3), Frac.of(-2, 3), Frac.of(2, 3), Frac.of(-1, 3)];

/* -------------------------------------------------------------------------- */
/*  Variante 1: ecuaciones con pendiente y ordenada                            */
/* -------------------------------------------------------------------------- */

function pendientes(rng: Rng, level: Level): Problem {
  const kind: Kind = rng.pick<Kind>(level === 1 ? ['unica', 'ninguna', 'unica', 'ninguna'] : ['unica', 'ninguna', 'infinitas']);
  const pool = level === 3 ? [...INT_SLOPES, ...FRAC_SLOPES] : INT_SLOPES;
  const m1 = rng.pick(pool);
  const b1 = Frac.of(rng.intNZ(-6, 6));
  const l1: Line = { m: m1, b: b1 };
  let l2: Line;
  if (kind === 'unica') l2 = { m: otherSlope(rng, pool, m1), b: Frac.of(rng.int(-6, 6)) };
  else if (kind === 'ninguna') l2 = { m: m1, b: Frac.of(rng.intNZ(-6, 6, [b1.toNumber()])) };
  else l2 = { m: m1, b: b1 };

  const explicit2 = level === 1;
  // Con una ecuación en forma estándar hay que despejar y.
  const t = rng.pick([-3, -2, 2, 3, -1]);
  const e2 = explicit2 ? null : standardOf(l2, level === 3 ? t : rng.pick([-1, 1, 2, -2]));
  const rows = [`${explicitTex(l1).replace('y =', 'y &=')}`, explicit2 ? explicitTex(l2).replace('y =', 'y &=') : `${lhsTex(e2!, XY)} &= ${e2!.k}`];

  const steps: SolutionStep[] = [];
  if (explicit2) {
    steps.push(
      step(
        r`Las dos ecuaciones están en la forma $y = mx + b$: la pendiente $m$ es el coeficiente de $x$ y $b$ es la ordenada al origen.`,
        aligned([r`m_1 &= ${fmt.num(l1.m)}, \quad b_1 = ${fmt.num(l1.b)}`, r`m_2 &= ${fmt.num(l2.m)}, \quad b_2 = ${fmt.num(l2.b)}`]),
        { prompt: r`¿Cuál es la pendiente $m_2$ de la segunda ecuación?`, answer: numPart(l2.m) },
      ),
    );
  } else {
    const c = e2!.co[1];
    steps.push(
      step(
        r`La ecuación 2 no está en la forma $y = mx + b$. Despeja $y$: pasa el término de $x$ al otro lado${c === 1 ? '' : ` y divide todo entre $${c}$`}, para poder leer su pendiente y su ordenada.`,
        aligned([`${lhsTex(e2!, XY)} &= ${e2!.k}`, `${explicitTex(l2).replace('y =', 'y &=')}`]),
        { prompt: r`¿Cuál es la pendiente de la ecuación 2 despejada?`, answer: numPart(l2.m) },
      ),
    );
  }
  steps.push(...compareSteps(l1, l2, kind));

  const sys = r`\left\{\begin{aligned} ${rows[0]} && \text{(1)} \\ ${rows[1]} && \text{(2)} \end{aligned}\right.`;
  return {
    variant: 'pendientes',
    statement: r`Sin resolver el sistema, decide cuántas soluciones tiene.

$$${sys}$$`,
    answer: classify(kind),
    seconds: level === 1 ? 40 : 75,
    hints: [
      r`Compara las pendientes de las dos rectas. Si son distintas, las rectas se cruzan.`,
      explicit2
        ? r`Si las pendientes son iguales, mira las ordenadas al origen: iguales significa la misma recta; distintas, rectas paralelas.`
        : r`Despeja $y$ en la ecuación que no lo está, para leer su pendiente y su ordenada al origen. Si las pendientes son iguales, compara también las ordenadas.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: ambas ecuaciones en forma estándar                             */
/* -------------------------------------------------------------------------- */

function formaEstandar(rng: Rng, level: Level): Problem {
  const kind = rng.pick<Kind>(['unica', 'ninguna', 'infinitas']);
  const lim = level === 1 ? 4 : 6;
  let e1: Lin = eq2(1, 1, 1);
  let e2: Lin = eq2(1, -1, 0);
  for (let i = 0; i < 200; i++) {
    const A = rng.intNZ(-lim, lim);
    const B = rng.intNZ(-lim, lim);
    const C = rng.intNZ(-8, 8);
    if (gcd(Math.abs(A), Math.abs(B)) !== 1 && level === 1) continue;
    if (kind === 'unica') {
      const A2 = rng.intNZ(-lim, lim);
      const B2 = rng.intNZ(-lim, lim);
      if (A * B2 - A2 * B === 0) continue;
      // Nivel 3: ecuaciones que casi lo parecen (misma pareja de coeficientes salvo un signo o un valor).
      e1 = eq2(A, B, C);
      e2 = eq2(A2, B2, rng.int(-8, 8));
    } else {
      const mult: [number, number] =
        level === 1 ? rng.pick<[number, number]>([[1, 2], [1, 3], [2, 1], [1, -1], [1, -2]]) : rng.pick<[number, number]>([[2, 3], [3, 2], [2, -3], [-2, 3], [1, -3], [3, -1], [2, -1], [-2, 1], [-3, 2]]);
      const [u, v] = mult;
      if (u === v) continue;
      const C2 = kind === 'infinitas' ? C : rng.intNZ(-8, 8, [C]);
      e1 = eq2(u * A, u * B, u * C);
      e2 = eq2(v * A, v * B, v * C2);
    }
    break;
  }
  const l1 = lineOf(e1);
  const l2 = lineOf(e2);
  // Tipo real calculado a partir de las rectas (verificación interna).
  const real: Kind = !l1.m.equals(l2.m) ? 'unica' : l1.b.equals(l2.b) ? 'infinitas' : 'ninguna';
  if (real !== kind) throw new Error(`formaEstandar: tipo ${kind} pero las rectas son ${real}`);

  const steps: SolutionStep[] = [
    step(
      r`Despeja $y$ en la ecuación 1 para leer su pendiente y su ordenada al origen: pasa $${fmt.terms([[e1.co[0], 'x']])}$ al otro lado${e1.co[1] === 1 ? '' : ` y divide entre $${e1.co[1]}$`}.`,
      aligned([`${lhsTex(e1, XY)} &= ${e1.k}`, `${explicitTex(l1).replace('y =', 'y &=')}`]),
      { prompt: r`¿Cuál es la pendiente de la ecuación 1?`, answer: numPart(l1.m) },
    ),
    step(
      r`Haz lo mismo con la ecuación 2.`,
      aligned([`${lhsTex(e2, XY)} &= ${e2.k}`, `${explicitTex(l2).replace('y =', 'y &=')}`]),
      { prompt: r`¿Cuál es la pendiente de la ecuación 2?`, answer: numPart(l2.m) },
    ),
    ...compareSteps(l1, l2, kind),
  ];
  return {
    variant: 'forma-estandar',
    statement: r`Clasifica el sistema según su número de soluciones, sin resolverlo.

$$${sysTex([e1, e2], XY)}$$`,
    answer: classify(kind),
    seconds: level === 1 ? 70 : 100,
    hints: [
      r`Despeja $y$ en las dos ecuaciones: así lees la pendiente y la ordenada al origen de cada recta.`,
      r`Pendientes distintas: una solución. Pendientes iguales: compara las ordenadas al origen.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: a partir de una gráfica                                        */
/* -------------------------------------------------------------------------- */

const lineExpr = (l: Line): string => `(${l.m.toExpr()})*x + (${l.b.toExpr()})`;

function desdeGrafica(rng: Rng, level: Level): Problem {
  const kind = rng.pick<Kind>(['unica', 'ninguna', 'infinitas']);
  const pool = level === 1 ? INT_SLOPES : [...INT_SLOPES, ...FRAC_SLOPES.filter((m) => m.d === 2)];
  let l1: Line = { m: Frac.of(1), b: Frac.of(0) };
  let l2: Line = l1;
  for (let i = 0; i < 300; i++) {
    const m1 = rng.pick(pool);
    const b1 = Frac.of(rng.int(-3, 3));
    l1 = { m: m1, b: b1 };
    if (kind === 'unica') {
      l2 = { m: otherSlope(rng, pool, m1), b: Frac.of(rng.int(-3, 3)) };
      const xs = l2.b.sub(l1.b).div(l1.m.sub(l2.m));
      const ys = l1.m.mul(xs).add(l1.b);
      if (Math.abs(xs.toNumber()) > 4.5 || Math.abs(ys.toNumber()) > 5) continue;
    } else if (kind === 'ninguna') {
      const b2 = rng.int(-4, 4);
      if (Math.abs(b2 - b1.toNumber()) < 2) continue;
      l2 = { m: m1, b: Frac.of(b2) };
    } else {
      l2 = l1;
    }
    // Las rectas deben verse bien en la ventana.
    const vis = (l: Line): boolean => [-4, 4].every((x) => Math.abs(l.m.toNumber() * x + l.b.toNumber()) <= 6.2) || Math.abs(l.m.toNumber()) <= 1;
    if (!vis(l1) || !vis(l2)) continue;
    break;
  }
  const mixed = level === 3;
  const t = rng.pick([-2, -1, 2, 3]);
  const e2 = standardOf(l2, t);
  const fig = graph({
    x: [-6, 6],
    y: [-6, 6],
    equalAspect: true,
    fns: mixed
      ? [{ expr: lineExpr(l1), color: 'azul', label: r`(1)` }]
      : [
          { expr: lineExpr(l1), color: 'azul', label: r`(1)` },
          { expr: lineExpr(l2), color: 'rojo', dashed: kind === 'infinitas', label: r`(2)` },
        ],
    alt: mixed
      ? `Una recta azul en el plano, de menos seis a seis en cada eje.`
      : kind === 'unica'
        ? `Dos rectas, una azul y una roja, con pendientes distintas, que se cruzan en un punto.`
        : kind === 'ninguna'
          ? `Dos rectas, una azul y una roja, paralelas: tienen la misma inclinación y no se tocan.`
          : `Una recta azul y una recta roja punteada que están exactamente una sobre la otra: son la misma recta.`,
  });

  const steps: SolutionStep[] = [];
  if (mixed) {
    steps.push(
      step(
        r`Lee la recta azul de la gráfica: cruza el eje $y$ en $${fmt.num(l1.b)}$ y por cada ${l1.m.d} ${l1.m.d === 1 ? 'unidad' : 'unidades'} que avanza hacia la derecha ${l1.m.n > 0 ? 'sube' : 'baja'} ${Math.abs(l1.m.n)}.`,
        r`m_1 = ${fmt.num(l1.m)}, \qquad b_1 = ${fmt.num(l1.b)}`,
        { prompt: r`¿Cuál es la pendiente de la recta azul?`, answer: numPart(l1.m) },
      ),
      step(
        r`Despeja $y$ en la ecuación de la otra recta para leer su pendiente y su ordenada.`,
        aligned([`${lhsTex(e2, XY)} &= ${e2.k}`, `${explicitTex(l2).replace('y =', 'y &=')}`]),
      ),
      ...compareSteps(l1, l2, kind),
    );
  } else {
    steps.push(
      step(
        r`Lee la recta azul: cruza el eje $y$ en $${fmt.num(l1.b)}$ y por cada ${l1.m.d} ${l1.m.d === 1 ? 'unidad' : 'unidades'} que avanza hacia la derecha ${l1.m.n > 0 ? 'sube' : 'baja'} ${Math.abs(l1.m.n)}.`,
        r`m_1 = ${fmt.num(l1.m)}, \qquad b_1 = ${fmt.num(l1.b)}`,
        { prompt: r`¿Cuál es la pendiente de la recta azul?`, answer: numPart(l1.m) },
      ),
      step(
        r`Haz lo mismo con la recta roja.`,
        r`m_2 = ${fmt.num(l2.m)}, \qquad b_2 = ${fmt.num(l2.b)}`,
        { prompt: r`¿Cuál es la ordenada al origen de la recta roja?`, answer: numPart(l2.b) },
      ),
      ...compareSteps(l1, l2, kind, false),
    );
  }
  return {
    variant: 'desde-grafica',
    statement: mixed
      ? r`La gráfica muestra la recta de la ecuación 1 de un sistema. La ecuación 2 es $${lhsTex(e2, XY)} = ${e2.k}$. ¿Cuántas soluciones tiene el sistema?`
      : r`La gráfica muestra las dos rectas de un sistema de ecuaciones. ¿Cuántas soluciones tiene el sistema?`,
    figure: fig,
    answer: classify(kind),
    seconds: mixed ? 90 : 45,
    hints: [
      mixed
        ? r`Lee la pendiente de la recta dibujada y calcula la de la ecuación despejando $y$; después compáralas.`
        : r`Observa si las rectas se cruzan, son paralelas o una está encima de la otra.`,
      r`Para distinguir «paralelas» de «la misma recta», compara por dónde cruza cada una el eje $y$.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: valor del parámetro k                                          */
/* -------------------------------------------------------------------------- */

function valorDeK(rng: Rng, level: Level): Problem {
  const kind: Kind = level === 1 ? 'infinitas' : rng.bool() ? 'infinitas' : 'ninguna';
  const j = rng.int(0, 1); // posición de k en la ecuación 2 (0: coeficiente de x, 1: de y)
  let q = 1;
  let p = 2;
  let a1 = 0, b1 = 0, c1 = 0, a2 = 0, b2 = 0, c2 = 0;
  let k = Frac.of(1);
  for (let i = 0; i < 400; i++) {
    if (level === 3) {
      q = rng.pick([2, 3]);
      p = rng.intNZ(-5, 5);
      if (gcd(Math.abs(p), q) !== 1) continue;
    } else {
      q = 1;
      p = rng.pick([-3, -2, 2, 3, 4]);
    }
    const free = rng.intNZ(-6, 6);
    const beta = rng.intNZ(-4, 4);
    const gamma = rng.intNZ(-5, 5);
    const delta = kind === 'ninguna' ? rng.intNZ(-4, 4) : 0;
    if (j === 0) {
      a1 = free;
      b1 = q * beta;
      k = Frac.of(p * a1, q);
      b2 = p * beta;
    } else {
      b1 = free;
      a1 = q * beta;
      k = Frac.of(p * b1, q);
      a2 = p * beta;
    }
    c1 = q * gamma;
    c2 = p * gamma + delta;
    if (level === 3 && k.isInt()) continue;
    if (c2 === 0 || Math.abs(c1) < 1) continue;
    break;
  }
  const lam = Frac.of(p, q);
  const eq2Tex = j === 0 ? `${fmt.terms([[1, 'kx'], [b2, 'y']])} &= ${c2}` : `${fmt.terms([[a2, 'x'], [1, 'ky']])} &= ${c2}`;
  const e1: Lin = eq2(a1, b1, c1);
  const sys = r`\left\{\begin{aligned} ${lhsTex(e1, XY)} &= ${c1} \\ ${eq2Tex} \end{aligned}\right.`;
  const want = kind === 'infinitas' ? 'tenga infinitas soluciones' : 'no tenga solución';

  const condLeft = j === 0 ? r`${a1} \cdot ${fmt.paren(b2)}` : r`${fmt.paren(a1)} \cdot k`;
  const condRight = j === 0 ? r`k \cdot ${fmt.paren(b1)}` : r`${fmt.paren(a2)} \cdot ${fmt.paren(b1)}`;
  const prodLeft = j === 0 ? a1 * b2 : a2 * b1;
  const kEq = j === 0 ? `${fmt.terms([[b1, 'k']])} &= ${prodLeft}` : `${fmt.terms([[a1, 'k']])} &= ${prodLeft}`;
  const coefK = j === 0 ? b1 : a1;
  const lam1 = `${fmt.paren(lam)} \\left( ${lhsTex(e1, XY)} \\right) &= ${fmt.paren(lam)} \\cdot ${fmt.paren(c1)}`;
  const e2k = j === 0 ? `${fmt.terms([[k, 'x'], [b2, 'y']])}` : `${fmt.terms([[a2, 'x'], [k, 'y']])}`;
  const need = lam.mul(c1);
  if (!need.isInt()) throw new Error('valorDeK: constante no entera');
  const steps: SolutionStep[] = [
    step(
      r`Un sistema sin solución única tiene rectas con la **misma pendiente**. Con las pendientes $-\frac{a_1}{b_1}$ y $-\frac{a_2}{b_2}$, igualarlas equivale a que los coeficientes sean proporcionales: $a_1 b_2 = a_2 b_1$. Sustituye los coeficientes.`,
      `${condLeft} = ${condRight}`,
    ),
    step(
      r`Reduce y despeja $k$.`,
      aligned([kEq, `k &= ${divChain(prodLeft, coefK)}`]),
      { prompt: r`¿Cuánto vale $k$?`, answer: numPart(k) },
    ),
    step(
      kind === 'infinitas'
        ? r`Falta comprobar las constantes. Con $k = ${fmt.num(k)}$, el lado izquierdo de la ecuación 2 es $${fmt.num(lam)}$ veces el de la ecuación 1; entonces el lado derecho debería ser $${fmt.num(lam)} \cdot ${fmt.paren(c1)} = ${need.toNumber()}$, y la ecuación 2 dice $${c2}$. Coinciden: es la misma recta, **infinitas soluciones**.`
        : r`Falta comprobar las constantes. Con $k = ${fmt.num(k)}$, el lado izquierdo de la ecuación 2 es $${fmt.num(lam)}$ veces el de la ecuación 1; si fuera la misma recta, el lado derecho sería $${fmt.num(lam)} \cdot ${fmt.paren(c1)} = ${need.toNumber()}$, pero la ecuación 2 dice $${c2}$. Son rectas paralelas distintas: **sin solución**.`,
      aligned([lam1, `${e2k} &= ${c2}`]),
    ),
  ];
  const lhsOracle = j === 0 ? `(${a1})*(${b2}) - k*(${b1})` : `(${a1})*k - (${a2})*(${b1})`;
  return {
    variant: 'valor-de-k',
    statement: r`Halla el valor de $k$ para que el sistema ${want}.

$$${sys}$$`,
    answer: numPart(k),
    oracle: { kind: 'roots', lhs: lhsOracle, rhs: '0', var: 'k' },
    seconds: level === 3 ? 150 : 100,
    hints: [
      r`Las rectas deben tener la misma pendiente: los coeficientes de las dos ecuaciones deben ser proporcionales ($a_1 b_2 = a_2 b_1$).`,
      kind === 'infinitas'
        ? r`Con ese valor de $k$, comprueba que las constantes también guardan la misma proporción: así las rectas coinciden.`
        : r`Con ese valor de $k$, las constantes no guardan la misma proporción: así las rectas son paralelas y distintas.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'sistemas/clasificar-sistemas',

  lesson: {
    intro: r`Un sistema de dos ecuaciones lineales no siempre tiene una única solución. Como cada ecuación es una recta, hay tres posibilidades: las rectas **se cortan** en un punto (una solución), son **paralelas** (ninguna solución) o **son la misma recta** (infinitas soluciones). Saber cuál ocurre te dice qué esperar antes de resolver y cómo interpretar un resultado extraño.`,

    visual: {
      text: r`Mira las tres figuras. En la primera, la recta \azul{azul} y la recta \rojo{roja} tienen distinta inclinación y se cruzan en el punto \verde{verde}: **una solución**. En la segunda, las dos rectas tienen la misma inclinación pero están separadas: nunca se tocan y **no hay solución**. En la tercera, la recta \rojo{roja} punteada va justo encima de la \azul{azul}: es la misma recta y **todos sus puntos son soluciones**.

Para decidirlo sin dibujar, mira la pendiente $m$ y la ordenada al origen $b$ de cada recta:
- $m$ distintas: se cortan.
- $m$ iguales y $b$ distintas: paralelas.
- $m$ iguales y $b$ iguales: coinciden.`,
      figures: [
        {
          figure: graph({
            x: [-4, 6],
            y: [-3, 7],
            equalAspect: true,
            fns: [
              { expr: '2x - 1', color: 'azul' },
              { expr: '-x + 5', color: 'rojo' },
            ],
            points: [{ x: 2, y: 3, color: 'verde', label: r`(2, 3)` }],
            alt: `Dos rectas con distinta inclinación, una azul y una roja, que se cruzan en el punto verde dos coma tres.`,
          }),
          caption: r`Pendientes distintas ($\azul{2}$ y $\rojo{-1}$): se cortan en un punto. Una solución: **consistente e independiente**.`,
        },
        {
          figure: graph({
            x: [-4, 6],
            y: [-3, 7],
            equalAspect: true,
            fns: [
              { expr: '2x - 1', color: 'azul' },
              { expr: '2x + 2', color: 'rojo' },
            ],
            alt: `Dos rectas paralelas, una azul y una roja encima, con la misma inclinación y sin puntos en común.`,
          }),
          caption: r`Misma pendiente ($2$) y ordenadas distintas ($\azul{-1}$ y $\rojo{2}$): paralelas. Ninguna solución: **inconsistente**.`,
        },
        {
          figure: graph({
            x: [-4, 6],
            y: [-3, 7],
            equalAspect: true,
            fns: [
              { expr: '2x - 1', color: 'azul' },
              { expr: '2x - 1', color: 'rojo', dashed: true },
            ],
            alt: `Una recta azul y una recta roja punteada dibujadas exactamente una sobre la otra: son la misma recta.`,
          }),
          caption: r`Misma pendiente y misma ordenada: la misma recta. Infinitas soluciones: **consistente y dependiente**.`,
        },
      ],
    },

    auditory: {
      script:
        'Cuando resuelves un sistema de dos ecuaciones lineales, cada ecuación es una recta, y la solución es donde las rectas se encuentran. Y dos rectas en un plano solo pueden hacer tres cosas. ' +
        'Primera: cruzarse. Si tienen distinta inclinación, se cruzan en un solo punto, y el sistema tiene una única solución. ' +
        'Segunda: ser paralelas. Tienen la misma inclinación pero están separadas, como las vías de un tren, y nunca se encuentran. Entonces no hay solución, y decimos que el sistema es inconsistente. ' +
        'Tercera: ser la misma recta. Tienen la misma inclinación y además pasan por los mismos puntos. Entonces cada punto de la recta es solución, hay infinitas, y decimos que el sistema es dependiente. ' +
        'Para saber cuál de las tres ocurre, despeja ye en las dos ecuaciones y compara. Primero las pendientes: si son distintas, se cruzan. Si son iguales, compara dónde cortan al eje vertical.',
      mnemonic: 'Pendientes distintas: se cruzan. Pendientes iguales: o paralelas, o la misma recta; la ordenada decide.',
      selfTalk: '¿Cómo le explicarías a alguien por qué dos rectas paralelas distintas dan un sistema sin solución?',
    },

    reading: {
      text: r`**Definición.** Un sistema de ecuaciones es **consistente** si tiene al menos una solución e **inconsistente** si no tiene ninguna. Un sistema consistente es **independiente** si la solución es única y **dependiente** si tiene infinitas soluciones.

**Interpretación geométrica.** Cada ecuación lineal $ax + by = c$ (con $a$ y $b$ no ambos cero) representa una recta. Para el sistema
$$\begin{cases} a_1 x + b_1 y = c_1 \\ a_2 x + b_2 y = c_2 \end{cases}$$
hay tres casos:

1. Las rectas se cortan en un punto: **una solución** (consistente e independiente).
2. Las rectas son paralelas y distintas: **ninguna solución** (inconsistente).
3. Las rectas coinciden: **infinitas soluciones** (consistente y dependiente).

**Procedimiento.**

1. Despeja $y$ en cada ecuación: $y = mx + b$ (si el coeficiente de $y$ no es cero).
2. Compara las pendientes: si $m_1 \neq m_2$, hay una única solución.
3. Si $m_1 = m_2$, compara las ordenadas: $b_1 \neq b_2$ no hay solución; $b_1 = b_2$ hay infinitas.

**Notas.**

- Si $a_1 b_2 - a_2 b_1 \neq 0$ el sistema tiene una única solución; si es $0$, las rectas son paralelas o coinciden.
- Al resolver por eliminación o sustitución, el sistema avisa: si llegas a una igualdad falsa como $0 = 5$, es inconsistente; si llegas a una siempre cierta como $0 = 0$, es dependiente.
- Una recta vertical ($x = c$) no tiene pendiente; si aparece, compara directamente: otra vertical es paralela o coincide, y una no vertical la corta.`,
      terms: [
        { term: 'Consistente', def: r`Sistema con al menos una solución.` },
        { term: 'Inconsistente', def: r`Sistema sin solución: sus rectas son paralelas y distintas.` },
        { term: 'Independiente', def: r`Sistema consistente con una única solución.` },
        { term: 'Dependiente', def: r`Sistema consistente con infinitas soluciones: sus ecuaciones describen la misma recta.` },
      ],
    },

    kinesthetic: {
      activity: r`La recta azul es $y = 2x + 1$. Mueve $k$ (la pendiente de la recta roja $y = kx + b$) y $b$ (su ordenada). **Predice** antes de cada cambio. Consigue las tres situaciones: (1) rectas que se cruzan; (2) rectas paralelas distintas; (3) rectas que coinciden. Para cada una anota los valores de $k$ y $b$ y mira las lecturas de abajo: ¿qué valor tienen $k - 2$ y $b - 1$ en cada caso? Después descubre la regla: ¿qué debe cumplirse para que **no** haya una única solución?`,
      explore: {
        params: [
          { name: 'k', label: 'k', min: -2, max: 5, step: 1, value: 0 },
          { name: 'b', label: 'b', min: -3, max: 5, step: 1, value: 3 },
        ],
        graph: graph({
          x: [-5, 5],
          y: [-6, 8],
          fns: [
            { expr: '2x + 1', color: 'azul' },
            { expr: 'k*x + b', color: 'rojo' },
          ],
          alt: `Una recta azul fija con pendiente dos y una recta roja cuya pendiente y ordenada cambian con los deslizadores.`,
        }),
        readouts: [
          { label: r`Diferencia de pendientes $k - 2$`, expr: 'k - 2', decimals: 0 },
          { label: r`Diferencia de ordenadas $b - 1$`, expr: 'b - 1', decimals: 0 },
        ],
        prompt: r`Si $k - 2 \neq 0$, las rectas se cruzan. Si $k - 2 = 0$, mira $b - 1$: ¿paralelas o la misma recta?`,
      },
    },

    formulas: [
      r`y = mx + b \quad (m \text{ pendiente},\ b \text{ ordenada al origen})`,
      r`m_1 \neq m_2 \;\Rightarrow\; \text{una solución}`,
      r`m_1 = m_2,\ b_1 \neq b_2 \;\Rightarrow\; \text{ninguna solución}`,
      r`m_1 = m_2,\ b_1 = b_2 \;\Rightarrow\; \text{infinitas soluciones}`,
    ],

    mistakes: [
      {
        wrong: r`«Las rectas $y = 2x + 1$ y $y = 2x + 4$ tienen la misma pendiente, así que son la misma recta y hay infinitas soluciones.»`,
        right: r`Misma pendiente y ordenadas distintas ($1 \neq 4$): son paralelas y el sistema no tiene solución.`,
        why: r`La misma pendiente no basta para que coincidan. Después de comparar pendientes, compara siempre las ordenadas al origen.`,
      },
      {
        wrong: r`«$2x + 3y = 6$ y $4x + 6y = 15$ son proporcionales, así que hay infinitas soluciones.»`,
        right: r`Los coeficientes de $x$ y $y$ son proporcionales (factor $2$), pero las constantes no: $2 \cdot 6 = 12 \neq 15$. Son paralelas distintas: sin solución.`,
        why: r`Para que las ecuaciones sean la misma recta, **los tres** números ($a$, $b$ y $c$) deben guardar la misma proporción, no solo los coeficientes.`,
      },
      {
        wrong: r`«Un sistema sin solución es un error mío, tengo que volver a hacer las cuentas.»`,
        right: r`Un resultado como $0 = 5$ al eliminar es una respuesta válida: el sistema es inconsistente.`,
        why: r`Si eliminar hace desaparecer las dos incógnitas y queda una igualdad falsa, no hay un par que cumpla las dos ecuaciones. Si queda una igualdad cierta ($0 = 0$), hay infinitas soluciones.`,
      },
    ],

    realWorld: r`Dos planes de celular con la misma tarifa por minuto pero cuotas fijas distintas nunca costarán lo mismo (rectas paralelas); dos planes con tarifas distintas siempre se igualan en algún punto. Reconocerlo ahorra cálculos.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'forma-estandar':
        return formaEstandar(rng, level);
      case 'desde-grafica':
        return desdeGrafica(rng, level);
      case 'valor-de-k':
        return valorDeK(rng, level);
      default:
        return pendientes(rng, level);
    }
  },
});
