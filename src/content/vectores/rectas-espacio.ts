/**
 * Rectas en el espacio: ecuaciones paramétricas y simétricas.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, space, table } from '@/content/kit';
import type { Level, Problem, Rng, SimpleAnswer } from '@/core/types';
import { type V3, ptTex, randV3, vecTex, vzero } from './_vectores-b';

const VARIANTS = ['parametricas', 'dos-puntos', 'simetricas', 'leer-recta'] as const;
type Variant = (typeof VARIANTS)[number];

const VAR = ['x', 'y', 'z'] as const;
const BV = r`\mathbf{v}`;

/** Vector con las tres componentes distintas de cero. */
function dirVec(rng: Rng, lo: number, hi: number, noUnit = false): V3 {
  for (let i = 0; i < 200; i++) {
    const v = randV3(rng, lo, hi, true);
    if (!vzero(v) && (!noUnit || v.every((c) => Math.abs(c) !== 1))) return v;
  }
  return [2, 3, 4];
}

/** Sistema de ecuaciones paramétricas en LaTeX (bloque). */
function paramTex(P: V3, v: V3): string {
  const line = (i: number): string => `${VAR[i]} = ${fmt.terms([[P[i], ''], [v[i], 't']])}`;
  return r`\begin{cases} ${line(0)} \\ ${line(1)} \\ ${line(2)} \end{cases}`;
}

/** Ecuaciones paramétricas como respuesta (tres campos). */
function paramAnswer(P: V3, v: V3) {
  return ans.multi(
    VAR.map(
      (c, i) =>
        [r`$${c}(t) =$`, ans.expr(ex.terms([[P[i], ''], [v[i], 't']]), { vars: ['t'] })] as [string, SimpleAnswer],
    ),
  );
}

/** Numerador `x - x0` en LaTeX. */
const numTex = (i: number, p: number): string => fmt.terms([[1, VAR[i]], [-p, '']]);
/** Numerador `x - x0` en sintaxis del motor. */
const numExpr = (i: number, p: number): string => ex.terms([[1, VAR[i]], [-p, '']]);

/** Cociente `(x - x0)/a` en LaTeX. */
const quotTex = (i: number, p: number, d: number): string => fmt.fracRaw(numTex(i, p), `${d}`);
/** Cociente `(x - x0)/(a)` en sintaxis del motor. */
const quotExpr = (i: number, p: number, d: number): string => `(${numExpr(i, p)})/(${d})`;

/** Forma simétrica completa en LaTeX. */
function symTex(P: V3, v: V3): string {
  return [0, 1, 2].map((i) => quotTex(i, P[i], v[i])).join(' = ');
}

/** Respuesta de la forma simétrica: dos igualdades. */
function symAnswer(P: V3, v: V3) {
  return ans.multi([
    [r`Primera igualdad (entre $x$ y $y$)`, ans.eq(quotExpr(0, P[0], v[0]), quotExpr(1, P[1], v[1]), 'implicit')],
    [r`Segunda igualdad (entre $y$ y $z$)`, ans.eq(quotExpr(1, P[1], v[1]), quotExpr(2, P[2], v[2]), 'implicit')],
  ]);
}

/** Pasos que construyen ecuaciones paramétricas a partir de punto y vector director. */
function paramSteps(P: V3, v: V3) {
  return [
    step(
      r`Una recta que pasa por $P_0 = (x_0, y_0, z_0)$ con vector director $\mathbf{v} = \langle a, b, c \rangle$ se recorre sumando múltiplos de $\mathbf{v}$ a $P_0$: cada coordenada cambia a un ritmo constante.`,
      r`x = x_0 + at, \qquad y = y_0 + bt, \qquad z = z_0 + ct`,
    ),
    step(
      r`Sustituye $P_0 = ${ptTex(P)}$ y $\mathbf{v} = ${vecTex(v)}$.`,
      paramTex(P, v),
      { prompt: r`¿Cuál es el coeficiente de $t$ en la ecuación de $y$?`, answer: ans.num(v[1]) },
    ),
  ];
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: punto y vector director                                         */
/* -------------------------------------------------------------------------- */

function parametricas(rng: Rng, level: Level): Problem {
  if (level === 3) {
    // Recta paralela a otra dada
    const P1: V3 = randV3(rng, -4, 4);
    const d = dirVec(rng, -4, 4);
    const P: V3 = randV3(rng, -5, 5);
    return {
      variant: 'parametricas',
      statement: r`La recta $\ell$ tiene ecuaciones paramétricas
$$${paramTex(P1, d)}$$
Escribe ecuaciones paramétricas (con parámetro $t$) de la recta que pasa por $P = ${ptTex(P)}$ y es paralela a $\ell$.`,
      answer: paramAnswer(P, d),
      seconds: 100,
      hints: [
        r`Dos rectas paralelas tienen el mismo vector director (o uno proporcional). En las ecuaciones de $\ell$, el vector director son los coeficientes de $t$.`,
        r`Usa $P$ como punto base: $x = x_0 + at$, $y = y_0 + bt$, $z = z_0 + ct$.`,
      ],
      solution: [
        step(
          r`Las rectas paralelas comparten dirección. El vector director de $\ell$ está formado por los coeficientes de $t$.`,
          r`\mathbf{v} = ${vecTex(d)}`,
          { prompt: r`¿Cuál es la primera componente del vector director de $\ell$?`, answer: ans.num(d[0]) },
        ),
        ...paramSteps(P, d),
      ],
    };
  }
  const P: V3 = level === 1 ? randV3(rng, 0, 5) : randV3(rng, -5, 5);
  const v: V3 = level === 1 ? dirVec(rng, 1, 4) : dirVec(rng, -4, 4);
  return {
    variant: 'parametricas',
    statement: r`Escribe ecuaciones paramétricas (con parámetro $t$) de la recta que pasa por el punto $P = ${ptTex(P)}$ y tiene vector director $${BV} = ${vecTex(v)}$.`,
    answer: paramAnswer(P, v),
    seconds: level === 1 ? 50 : 70,
    hints: [
      r`Usa $P$ como punto base y los componentes de $${BV}$ como coeficientes de $t$.`,
      r`$x = x_0 + at$, $y = y_0 + bt$, $z = z_0 + ct$.`,
    ],
    solution: paramSteps(P, v),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: recta por dos puntos                                            */
/* -------------------------------------------------------------------------- */

function dosPuntos(rng: Rng, level: Level): Problem {
  if (level === 3) {
    // t = 0 en el punto medio y t = 1 en B
    let M: V3 = [0, 0, 0];
    let e: V3 = [1, 1, 1];
    M = randV3(rng, -4, 4);
    e = dirVec(rng, -3, 3);
    const A: V3 = [M[0] - e[0], M[1] - e[1], M[2] - e[2]];
    const B: V3 = [M[0] + e[0], M[1] + e[1], M[2] + e[2]];
    return {
      variant: 'dos-puntos',
      statement: r`Escribe ecuaciones paramétricas de la recta que pasa por $A = ${ptTex(A)}$ y $B = ${ptTex(B)}$, de modo que $t = 0$ corresponda al **punto medio** del segmento $AB$ y $t = 1$ corresponda a $B$.`,
      answer: paramAnswer(M, e),
      seconds: 130,
      hints: [
        r`Si en $t = 0$ estás en el punto medio $M$, ese es tu punto base. ¿Qué vector te lleva de $M$ a $B$?`,
        r`El vector director es $\overrightarrow{MB} = B - M$ (final menos inicio).`,
      ],
      solution: [
        step(
          r`El punto base es el punto medio $M$ de $AB$: se promedian las coordenadas.`,
          r`M = ${ptTex(M)}`,
          { prompt: r`¿Cuál es la coordenada $x$ del punto medio?`, answer: ans.num(M[0]) },
        ),
        step(
          r`Como $t = 1$ debe dar $B$, el vector director es el que va de $M$ a $B$: final menos inicio.`,
          r`\mathbf{v} = \overrightarrow{MB} = B - M = ${vecTex(e)}`,
          { prompt: r`¿Cuál es la primera componente de $\overrightarrow{MB}$?`, answer: ans.num(e[0]) },
        ),
        step(r`Escribe las ecuaciones con $M$ y $\mathbf{v}$.`, paramTex(M, e)),
        step(
          r`Comprueba: con $t = 1$ obtienes $B$ y con $t = -1$ obtienes $A$.`,
          r`t = 1 \Rightarrow ${ptTex(B)}, \qquad t = -1 \Rightarrow ${ptTex(A)}`,
        ),
      ],
    };
  }
  let A: V3 = [0, 0, 0];
  let B: V3 = [1, 1, 1];
  for (let i = 0; i < 100; i++) {
    A = level === 1 ? randV3(rng, 0, 4) : randV3(rng, -5, 5);
    B = level === 1 ? randV3(rng, 0, 6) : randV3(rng, -5, 5);
    const d: V3 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
    if (d.every((c) => c !== 0) && (level !== 1 || d.every((c) => c > 0))) break;
  }
  const d: V3 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
  return {
    variant: 'dos-puntos',
    statement: r`Escribe ecuaciones paramétricas de la recta que pasa por $A = ${ptTex(A)}$ y $B = ${ptTex(B)}$, de modo que $t = 0$ corresponda a $A$ y $t = 1$ corresponda a $B$.`,
    answer: paramAnswer(A, d),
    seconds: level === 1 ? 70 : 90,
    hints: [
      r`El punto base es $A$ (el que corresponde a $t = 0$). El vector director es el que va de $A$ a $B$.`,
      r`El vector de $A$ a $B$ se obtiene restando: $B - A$.`,
    ],
    solution: [
      step(
        r`Como $t = 0$ debe dar $A$ y $t = 1$ debe dar $B$, el punto base es $A$ y el vector director es el que va de $A$ a $B$ (final menos inicio).`,
        r`\mathbf{v} = \overrightarrow{AB} = B - A = ${vecTex(d)}`,
        { prompt: r`¿Cuál es la primera componente de $\overrightarrow{AB}$?`, answer: ans.num(d[0]) },
      ),
      step(
        r`Escribe las ecuaciones con $P_0 = A = ${ptTex(A)}$ y $\mathbf{v} = ${vecTex(d)}$.`,
        paramTex(A, d),
        { prompt: r`¿Cuál es el coeficiente de $t$ en la ecuación de $z$?`, answer: ans.num(d[2]) },
      ),
      step(
        r`Comprueba: con $t = 1$ debes obtener $B$.`,
        r`t = 1 \Rightarrow (${fmt.terms([[A[0], ''], [d[0], '']])}, ${fmt.terms([[A[1], ''], [d[1], '']])}, ${fmt.terms([[A[2], ''], [d[2], '']])}) = ${ptTex(B)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: ecuaciones simétricas                                           */
/* -------------------------------------------------------------------------- */

const SYM_GEN = r`\frac{x - x_0}{a} = \frac{y - y_0}{b} = \frac{z - z_0}{c}`;

function simetricas(rng: Rng, level: Level): Problem {
  const symNote = r`Da dos igualdades: una entre $x$ y $y$, y otra entre $y$ y $z$.`;

  if (level === 1) {
    const P: V3 = randV3(rng, -3, 5);
    const v: V3 = dirVec(rng, 2, 4, true);
    return {
      variant: 'simetricas',
      statement: r`Escribe las ecuaciones simétricas de la recta que pasa por $P = ${ptTex(P)}$ con vector director $${BV} = ${vecTex(v)}$. ${symNote}`,
      answer: symAnswer(P, v),
      seconds: 70,
      hints: [
        r`La forma simétrica es $${SYM_GEN}$: en cada cociente, el numerador es «variable menos coordenada de $P$» y el denominador es la componente de $${BV}$.`,
      ],
      solution: [
        step(r`La forma simétrica iguala los tres cocientes que resultan de despejar $t$ en las ecuaciones paramétricas.`, SYM_GEN),
        step(
          r`Sustituye $P_0 = ${ptTex(P)}$ y $\mathbf{v} = ${vecTex(v)}$. Recuerda que $x - (-2) = x + 2$.`,
          symTex(P, v),
          { prompt: r`¿Qué número va en el denominador de la fracción de $y$?`, answer: ans.num(v[1]) },
        ),
        step(r`Escribe las dos igualdades pedidas.`, `${quotTex(0, P[0], v[0])} = ${quotTex(1, P[1], v[1])}, \\qquad ${quotTex(1, P[1], v[1])} = ${quotTex(2, P[2], v[2])}`),
      ],
    };
  }

  if (level === 2) {
    const P: V3 = randV3(rng, -5, 5);
    const v: V3 = dirVec(rng, -4, 4, true);
    return {
      variant: 'simetricas',
      statement: r`Una recta tiene ecuaciones paramétricas
$$${paramTex(P, v)}$$
Escríbela en forma simétrica. ${symNote}`,
      answer: symAnswer(P, v),
      seconds: 100,
      hints: [
        r`Despeja $t$ en cada una de las tres ecuaciones y iguala los resultados.`,
        r`Si $x = x_0 + at$, entonces $t = \dfrac{x - x_0}{a}$.`,
      ],
      solution: [
        step(
          r`Identifica el punto base y el vector director: los términos sin $t$ forman el punto y los coeficientes de $t$ forman el vector.`,
          r`P_0 = ${ptTex(P)}, \qquad \mathbf{v} = ${vecTex(v)}`,
          { prompt: r`¿Cuál es el coeficiente de $t$ en la ecuación de $x$?`, answer: ans.num(v[0]) },
        ),
        step(
          r`Despeja $t$ en cada ecuación: resta el término constante y divide entre el coeficiente de $t$.`,
          [0, 1, 2].map((i) => `t = ${quotTex(i, P[i], v[i])}`).join(r`, \qquad `),
        ),
        step(
          r`Como el valor de $t$ es el mismo en las tres, los tres cocientes son iguales.`,
          symTex(P, v),
        ),
        step(r`Escribe las dos igualdades pedidas.`, `${quotTex(0, P[0], v[0])} = ${quotTex(1, P[1], v[1])}, \\qquad ${quotTex(1, P[1], v[1])} = ${quotTex(2, P[2], v[2])}`),
      ],
    };
  }

  // nivel 3: por dos puntos
  let A: V3 = [0, 0, 0];
  let B: V3 = [1, 1, 1];
  for (let i = 0; i < 100; i++) {
    A = randV3(rng, -5, 5);
    B = randV3(rng, -5, 5);
    if (A.every((c, k) => Math.abs(c - B[k]) >= 2)) break;
  }
  const d: V3 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
  return {
    variant: 'simetricas',
    statement: r`Escribe las ecuaciones simétricas de la recta que pasa por $A = ${ptTex(A)}$ y $B = ${ptTex(B)}$, usando $A$ como punto base y $\overrightarrow{AB}$ como vector director. ${symNote}`,
    answer: symAnswer(A, d),
    seconds: 120,
    hints: [
      r`Primero obtén el vector director: $\overrightarrow{AB} = B - A$.`,
      r`Después usa $${SYM_GEN}$ con $(x_0, y_0, z_0) = A$.`,
    ],
    solution: [
      step(
        r`El vector director es el que va de $A$ a $B$: final menos inicio.`,
        r`\mathbf{v} = B - A = ${vecTex(d)}`,
        { prompt: r`¿Cuál es la segunda componente de $\overrightarrow{AB}$?`, answer: ans.num(d[1]) },
      ),
      step(
        r`Usa $A = ${ptTex(A)}$ como punto base en la forma simétrica.`,
        symTex(A, d),
      ),
      step(r`Escribe las dos igualdades pedidas.`, `${quotTex(0, A[0], d[0])} = ${quotTex(1, A[1], d[1])}, \\qquad ${quotTex(1, A[1], d[1])} = ${quotTex(2, A[2], d[2])}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: leer e interpretar una recta                                    */
/* -------------------------------------------------------------------------- */

function leerRecta(rng: Rng, level: Level): Problem {
  const kinds = level === 1 ? ['leer-simetricas', 'punto-parametro'] : level === 2 ? ['leer-simetricas', 'punto-parametro', 'pertenece'] : ['pertenece', 'interseccion-plano', 'interseccion-plano'];
  const kind = rng.pick(kinds);

  if (kind === 'leer-simetricas') {
    const P: V3 = level === 1 ? randV3(rng, -3, 5) : randV3(rng, -5, 5);
    const v: V3 = level === 1 ? dirVec(rng, 2, 4, true) : dirVec(rng, -4, 4, true);
    return {
      variant: 'leer-recta',
      statement: r`Una recta tiene ecuaciones simétricas
$$${symTex(P, v)}$$
Escribe el punto que aparece en los numeradores y el vector director formado por los denominadores.`,
      answer: ans.multi([
        [r`Punto $(x_0, y_0, z_0)$`, ans.tuple(P)],
        [r`Vector director $\langle a, b, c \rangle$`, ans.vector(v)],
      ]),
      seconds: 60,
      hints: [
        r`Compara con $${SYM_GEN}$. Los denominadores son las componentes de $\mathbf{v}$.`,
        r`En los numeradores aparece «variable menos coordenada»: cambia el signo para leer la coordenada del punto.`,
      ],
      solution: [
        step(r`Compara con la forma general de las ecuaciones simétricas.`, SYM_GEN),
        step(
          r`Los denominadores son las componentes del vector director.`,
          r`\mathbf{v} = ${vecTex(v)}`,
          { prompt: r`¿Cuál es la segunda componente del vector director?`, answer: ans.num(v[1]) },
        ),
        step(
          r`Los numeradores son «variable menos coordenada del punto», así que la coordenada es el número con el signo cambiado (si no hay número, la coordenada es $0$).`,
          r`P_0 = ${ptTex(P)}`,
        ),
      ],
    };
  }

  const P: V3 = level === 1 ? randV3(rng, 0, 5) : randV3(rng, -5, 5);
  const v: V3 = level === 1 ? dirVec(rng, 1, 3) : dirVec(rng, -4, 4);

  if (kind === 'punto-parametro') {
    const t0 = level === 1 ? rng.int(2, 3) : rng.intNZ(-3, 3, [1]);
    const Q: V3 = [P[0] + v[0] * t0, P[1] + v[1] * t0, P[2] + v[2] * t0];
    return {
      variant: 'leer-recta',
      statement: r`Una recta tiene ecuaciones paramétricas
$$${paramTex(P, v)}$$
¿Qué punto de la recta corresponde a $t = ${t0}$?`,
      answer: ans.tuple(Q),
      seconds: 50,
      hints: [r`Sustituye $t = ${t0}$ en cada una de las tres ecuaciones.`],
      solution: [
        step(r`Cada ecuación da una coordenada del punto. Sustituye el valor del parámetro en las tres.`),
        step(
          r`Evalúa con $t = ${t0}$.`,
          r`x = ${fmt.terms([[P[0], ''], [v[0], `${fmt.paren(t0)}`]])} = ${Q[0]}, \quad y = ${fmt.terms([[P[1], ''], [v[1], `${fmt.paren(t0)}`]])} = ${Q[1]}, \quad z = ${fmt.terms([[P[2], ''], [v[2], `${fmt.paren(t0)}`]])} = ${Q[2]}`,
          { prompt: r`¿Cuánto vale $x$ cuando $t = ${t0}$?`, answer: ans.num(Q[0]) },
        ),
        step(r`El punto es $${ptTex(Q)}$.`),
      ],
    };
  }

  if (kind === 'pertenece') {
    const t0 = rng.intNZ(-3, 3, [1]);
    const Q: V3 = [P[0] + v[0] * t0, P[1] + v[1] * t0, P[2] + v[2] * t0];
    const k = Q[2];
    return {
      variant: 'leer-recta',
      statement: r`Una recta tiene ecuaciones paramétricas
$$${paramTex(P, v)}$$
El punto $Q = (${Q[0]}, ${Q[1]}, k)$ está sobre la recta. Halla $k$.`,
      answer: ans.num(k),
      oracle: { kind: 'value', expr: `${P[2]} + (${v[2]})*(${t0})` },
      seconds: 90,
      hints: [
        r`Si $Q$ está sobre la recta, existe un valor de $t$ que da sus tres coordenadas a la vez.`,
        r`Usa la coordenada $x$ de $Q$ para hallar $t$ y luego sustituye ese $t$ en la ecuación de $z$.`,
      ],
      solution: [
        step(
          r`$Q$ está en la recta si un mismo valor de $t$ produce sus tres coordenadas. Empieza con la ecuación de $x$, donde ya conoces la coordenada, y despeja $t$.`,
          r`${fmt.terms([[P[0], ''], [v[0], 't']])} = ${Q[0]} \;\Rightarrow\; t = ${t0}`,
          { prompt: r`¿Qué valor de $t$ produce el punto $Q$?`, answer: ans.num(t0) },
        ),
        step(
          r`Comprueba con la ecuación de $y$: con $t = ${t0}$ debe dar $${Q[1]}$.`,
          r`y = ${fmt.terms([[P[1], ''], [v[1], fmt.paren(t0)]])} = ${Q[1]} \quad \checkmark`,
        ),
        step(
          r`Sustituye $t = ${t0}$ en la ecuación de $z$ para obtener $k$.`,
          r`k = z = ${fmt.terms([[P[2], ''], [v[2], fmt.paren(t0)]])} = ${k}`,
        ),
      ],
    };
  }

  // interseccion-plano
  const planes = [
    { name: 'xy', idx: 2 },
    { name: 'xz', idx: 1 },
    { name: 'yz', idx: 0 },
  ];
  const pl = rng.pick(planes);
  const t0 = rng.intNZ(-3, 3, [1]);
  const P2: V3 = [...P] as V3;
  P2[pl.idx] = -v[pl.idx] * t0;
  const Q: V3 = [P2[0] + v[0] * t0, P2[1] + v[1] * t0, P2[2] + v[2] * t0];
  const c = VAR[pl.idx];
  return {
    variant: 'leer-recta',
    statement: r`Una recta tiene ecuaciones paramétricas
$$${paramTex(P2, v)}$$
¿En qué punto corta la recta al plano $${pl.name}$?`,
    answer: ans.tuple(Q),
    seconds: 100,
    hints: [
      r`Los puntos del plano $${pl.name}$ cumplen $${c} = 0$. ¿Para qué valor de $t$ ocurre eso en la ecuación de $${c}$?`,
      r`Cuando tengas $t$, sustitúyelo en las otras dos ecuaciones.`,
    ],
    solution: [
      step(
        r`Un punto está en el plano $${pl.name}$ cuando $${c} = 0$. Iguala a cero la ecuación de $${c}$ y despeja $t$.`,
        r`${fmt.terms([[P2[pl.idx], ''], [v[pl.idx], 't']])} = 0 \;\Rightarrow\; t = ${t0}`,
        { prompt: r`¿Para qué valor de $t$ se cumple $${c} = 0$?`, answer: ans.num(t0) },
      ),
      step(
        r`Sustituye $t = ${t0}$ en las tres ecuaciones para obtener el punto.`,
        [0, 1, 2]
          .map((i) => `${VAR[i]} = ${fmt.terms([[P2[i], ''], [v[i], fmt.paren(t0)]])} = ${Q[i]}`)
          .join(r`, \quad `),
      ),
      step(r`La recta corta al plano $${pl.name}$ en $${ptTex(Q)}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'vectores/rectas-espacio',

  lesson: {
    intro: r`Una recta en el espacio queda determinada por un punto $P_0$ y una dirección $\mathbf{v}$. Si la recorres con un parámetro $t$, cada coordenada cambia a un ritmo constante: $x = x_0 + at$, $y = y_0 + bt$, $z = z_0 + ct$. Son las ecuaciones **paramétricas**. Despejando $t$ de las tres y igualando obtienes las ecuaciones **simétricas**. En el espacio una recta necesita dos ecuaciones (o un parámetro), no una sola como en el plano.`,

    visual: {
      text: r`En la primera figura, la recta pasa por el punto $\rojo{P_0 = (1, 1, 0)}$ y avanza en la dirección del vector $\naranja{\mathbf{v} = \langle 2, 3, 4 \rangle}$. Para cada valor de $t$ caminas $t$ veces ese vector desde $P_0$:

$$x = \rojo{1} + \naranja{2}t, \qquad y = \rojo{1} + \naranja{3}t, \qquad z = \rojo{0} + \naranja{4}t$$

Los números en \rojo{rojo} son el punto de partida y los \naranja{naranja}, el vector director. Fíjate que con $t = 0$ estás en $P_0$ y con $t = 1$ llegas al extremo de la flecha.

La tabla de la segunda figura muestra varios puntos de la misma recta. Si despejas $t$ en las tres ecuaciones obtienes la forma simétrica:

$$\frac{x - \rojo{1}}{\naranja{2}} = \frac{y - \rojo{1}}{\naranja{3}} = \frac{z}{\naranja{4}}$$`,
      figures: [
        {
          figure: space({
            x: [0, 4],
            y: [0, 5],
            z: [-2, 6],
            curves: [{ x: '1 + 2*t', y: '1 + 3*t', z: '4*t', t: [-0.3, 1.3], color: 'azul' }],
            vectors: [{ from: [1, 1, 0], to: [3, 4, 4], color: 'naranja', label: r`\mathbf{v}` }],
            points: [
              { at: [1, 1, 0], label: r`P_0`, color: 'rojo' },
              { at: [3, 4, 4], label: r`t = 1`, color: 'rojo' },
            ],
            alt: 'Una recta azul en el espacio que pasa por el punto rojo P cero, con una flecha naranja que parte de ese punto y marca la dirección de la recta; otro punto rojo señala el valor t igual a uno.',
          }),
          caption: r`La recta pasa por $\rojo{P_0}$ con dirección $\naranja{\mathbf{v}}$: sumar $t\,\mathbf{v}$ a $P_0$ recorre toda la recta.`,
        },
        {
          figure: table({
            headers: [r`$t$`, r`$x = 1 + 2t$`, r`$y = 1 + 3t$`, r`$z = 4t$`, r`Punto`],
            rows: [
              [r`$-1$`, r`$-1$`, r`$-2$`, r`$-4$`, r`$(-1, -2, -4)$`],
              [r`$0$`, r`$1$`, r`$1$`, r`$0$`, r`$(1, 1, 0)$`],
              [r`$1$`, r`$3$`, r`$4$`, r`$4$`, r`$(3, 4, 4)$`],
              [r`$2$`, r`$5$`, r`$7$`, r`$8$`, r`$(5, 7, 8)$`],
            ],
            alt: 'Tabla con cuatro valores del parámetro t y las coordenadas del punto de la recta que corresponde a cada uno.',
          }),
          caption: r`Cada valor de $t$ da un punto distinto de la misma recta.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina un dron que despega de un punto y vuela en línea recta con velocidad constante. Su posición depende del tiempo, y a ese tiempo lo llamamos te. En cada dirección, la posición es la de salida más la velocidad en esa dirección multiplicada por te. Esas tres fórmulas, una para equis, una para ye y una para zeta, son las ecuaciones paramétricas de la recta. ' +
        'Los números de salida forman el punto, y las velocidades forman el vector director. Si te dan dos puntos, el vector director es el segundo menos el primero: final menos inicial. ' +
        'Ahora, si en cada fórmula despejas te, restando la posición de salida y dividiendo entre la velocidad, obtienes tres expresiones que valen lo mismo. Igualarlas te da las ecuaciones simétricas. ' +
        'Dos detalles: el punto de salida puede ser cualquier punto de la recta, y el vector director puede ser cualquier múltiplo de otro. Por eso una misma recta tiene muchas ecuaciones correctas.',
      mnemonic: 'Punto de salida más te por la dirección.',
      selfTalk: '¿Por qué una misma recta se puede escribir con infinitas ecuaciones paramétricas distintas? Explícalo con el ejemplo del dron.',
    },

    reading: {
      text: r`**Definición.** La recta que pasa por $P_0 = (x_0, y_0, z_0)$ con vector director $\mathbf{v} = \langle a, b, c \rangle \neq \mathbf{0}$ es el conjunto de puntos $P$ tales que $\overrightarrow{P_0 P} = t\,\mathbf{v}$ para algún número real $t$.

**Ecuación vectorial y paramétricas.**

$$\langle x, y, z \rangle = \langle x_0, y_0, z_0 \rangle + t\,\langle a, b, c \rangle, \qquad \begin{cases} x = x_0 + at \\ y = y_0 + bt \\ z = z_0 + ct \end{cases} \quad t \in \mathbb{R}.$$

**Ecuaciones simétricas.** Si $a$, $b$ y $c$ son todos distintos de cero, al despejar $t$ en cada ecuación e igualar:

$$\frac{x - x_0}{a} = \frac{y - y_0}{b} = \frac{z - z_0}{c}.$$

**Procedimiento (recta por dos puntos).**

1. Calcula el vector director $\mathbf{v} = \overrightarrow{AB} = B - A$.
2. Elige un punto de la recta como base (por ejemplo, $A$).
3. Escribe las paramétricas (o las simétricas) con ese punto y ese vector.

**Notas.**

- La representación no es única: puede usarse cualquier punto de la recta y cualquier múltiplo no nulo de $\mathbf{v}$.
- Si una componente es cero, por ejemplo $c = 0$, no se divide entre cero: la forma simétrica queda $\dfrac{x - x_0}{a} = \dfrac{y - y_0}{b}$ junto con $z = z_0$.
- Dos rectas son paralelas si sus vectores directores son proporcionales.`,
      terms: [
        { term: 'Vector director', def: r`Vector $\mathbf{v}$ paralelo a la recta; indica su dirección.` },
        { term: 'Parámetro', def: r`Variable $t$ que, al tomar valores reales, recorre todos los puntos de la recta.` },
        { term: 'Ecuaciones simétricas', def: r`Igualdad de los tres cocientes $\frac{x - x_0}{a} = \frac{y - y_0}{b} = \frac{z - z_0}{c}$ (con $a, b, c \neq 0$).` },
      ],
    },

    kinesthetic: {
      activity: r`**Un lápiz como recta.** Sostén un lápiz en el aire: dos puntos de la recta son sus extremos $A$ y $B$. Imagina que tu escritorio es el origen y asígnales coordenadas en centímetros (a lo largo, a lo ancho y de altura). Calcula $B - A$ y escribe las ecuaciones paramétricas con $t = 0$ en $A$ y $t = 1$ en $B$. Comprueba con $t = 0.5$: ¿obtienes el punto medio del lápiz?

**Con el deslizador.** La figura muestra la sombra de la recta sobre el piso (el plano $xy$). Antes de mover, **predice**: si $a$ crece, ¿hacia dónde se inclina la sombra? ¿Qué pasa si $a$ y $b$ cambian de signo a la vez? Luego mueve $c$: ¿cambia la sombra? ¿qué cambia en la lectura de la altura $z$?`,
      explore: {
        params: [
          { name: 'a', label: r`a`, min: -3, max: 3, step: 0.5, value: 2 },
          { name: 'b', label: r`b`, min: -3, max: 3, step: 0.5, value: 1 },
          { name: 'c', label: r`c`, min: -3, max: 3, step: 0.5, value: 1 },
          { name: 'p', label: r`t`, min: -2, max: 2, step: 0.5, value: 1 },
        ],
        graph: graph2d(),
        readouts: [
          { label: r`$x$ en ese $t$`, expr: '1 + a*p', decimals: 1 },
          { label: r`$y$ en ese $t$`, expr: '2 + b*p', decimals: 1 },
          { label: r`$z$ en ese $t$ (altura)`, expr: '3 + c*p', decimals: 1 },
        ],
        prompt: r`La curva \azul{azul} es la sombra sobre el piso de la recta $x = 1 + at$, $y = 2 + bt$, $z = 3 + ct$; el punto \rojo{rojo} es el que corresponde al valor de $t$ del deslizador.`,
      },
    },

    formulas: [
      r`\begin{cases} x = x_0 + at \\ y = y_0 + bt \\ z = z_0 + ct \end{cases}`,
      r`\frac{x - x_0}{a} = \frac{y - y_0}{b} = \frac{z - z_0}{c}`,
      r`\mathbf{v} = \overrightarrow{AB} = B - A`,
    ],

    mistakes: [
      {
        wrong: r`Punto $(1, -3, 2)$ y $\mathbf{v} = \langle 2, 4, -1 \rangle$: $\dfrac{x + 1}{2} = \dfrac{y - 3}{4} = \dfrac{z + 2}{-1}$`,
        right: r`$\dfrac{x - 1}{2} = \dfrac{y + 3}{4} = \dfrac{z - 2}{-1}$`,
        why: r`En el numerador se **resta** la coordenada del punto: $y - (-3) = y + 3$. No cambies el signo de las coordenadas al copiarlas.`,
      },
      {
        wrong: r`Por $A = (1, 2, 3)$ y $B = (4, 0, 5)$: $x = 1 + 4t,\ y = 2 + 0t,\ z = 3 + 5t$`,
        right: r`$\mathbf{v} = B - A = \langle 3, -2, 2 \rangle$, así que $x = 1 + 3t,\ y = 2 - 2t,\ z = 3 + 2t$`,
        why: r`Se usaron las coordenadas de $B$ como vector director. El vector director es la **diferencia** $B - A$, no un punto.`,
      },
      {
        wrong: r`Con $\mathbf{v} = \langle 3, 0, 2 \rangle$: $\dfrac{x - 2}{3} = \dfrac{y - 1}{0} = \dfrac{z}{2}$`,
        right: r`$\dfrac{x - 2}{3} = \dfrac{z}{2}, \quad y = 1$`,
        why: r`No se puede dividir entre cero. Si una componente del vector director es $0$, esa coordenada es constante y se escribe aparte.`,
      },
    ],

    realWorld: r`Las trayectorias rectas de drones, aviones y proyectiles se describen con ecuaciones paramétricas, y en gráficos por computadora los «rayos de luz» que se trazan desde la cámara son rectas en el espacio.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'dos-puntos':
        return dosPuntos(rng, level);
      case 'simetricas':
        return simetricas(rng, level);
      case 'leer-recta':
        return leerRecta(rng, level);
      default:
        return parametricas(rng, level);
    }
  },
});

/** Sombra de la recta (x, y) = (1 + at, 2 + bt) en el plano xy, para la exploración. */
function graph2d() {
  return graph({
    x: [-7, 9],
    y: [-6, 10],
    equalAspect: true,
    parametric: [{ x: '1 + a*t', y: '2 + b*t', t: [-2, 2], color: 'azul' }],
    points: [
      { x: 1, y: 2, color: 'gris', label: r`P_0` },
      { x: '1 + a*p', y: '2 + b*p', color: 'rojo' },
    ],
    alt: 'Plano xy con una curva azul que es la sombra de la recta sobre el piso, el punto gris de partida y un punto rojo que se mueve sobre la sombra según el valor de t.',
  });
}
