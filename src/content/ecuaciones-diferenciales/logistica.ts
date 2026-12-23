/**
 * Modelo logístico: dP/dt = kP(1 - P/M). Capacidad de carga, solución por fracciones parciales,
 * instante de máximo crecimiento y comportamiento a largo plazo.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { decStr, expEx, expTex } from './_ecuaciones-diferenciales-b';

const VARIANTS = ['analisis', 'solucion', 'maximo-crecimiento', 'comportamiento'] as const;
type Variant = (typeof VARIANTS)[number];

const CAPACITIES = [100, 200, 400, 500, 800, 1000, 2000];
const RATES = [10, 20, 25, 30, 40, 50]; // k = n / 100
const SCENES: { who: string; unit: string }[] = [
  { who: 'Una población de peces en un lago', unit: 'años' },
  { who: 'Una colonia de bacterias en un cultivo', unit: 'horas' },
  { who: 'Una población de venados en una reserva', unit: 'años' },
  { who: 'Una población de conejos en una isla', unit: 'años' },
];

/** Decimal del enunciado para una fracción de denominador 2^a 5^b. */
const dec = (f: Frac): string => decStr(f) ?? fmt.num(f);

interface Params {
  M: number;
  k: Frac;
  kd: string;
  scene: { who: string; unit: string };
}

function params(rng: Rng, level: Level): Params {
  const M = rng.pick(level === 1 ? [100, 200, 500, 1000] : CAPACITIES);
  const k = Frac.of(rng.pick(level === 1 ? [10, 20, 50] : RATES), 100);
  return { M, k, kd: dec(k), scene: rng.pick(SCENES) };
}

/** Elige A entero > 1 con (A + 1) | M; devuelve A y P0 = M / (A + 1). */
function pickA(rng: Rng, M: number, level: Level): { A: number; P0: number } {
  const options = (level === 1 ? [3, 4, 9] : [3, 4, 7, 9, 15, 19]).filter((a) => M % (a + 1) === 0);
  const A = options.length ? rng.pick(options) : 3;
  return { A, P0: M / (A + 1) };
}

/** Lado derecho de la ecuación en forma factorizada o desarrollada. */
function rhsTex(p: Params, expanded: boolean): string {
  if (!expanded) return r`${p.kd}\,P\left(1 - \frac{P}{${p.M}}\right)`;
  const b = p.k.div(p.M);
  return fmt.terms([[Number(p.kd), 'P'], [-Number(dec(b)), 'P^{2}']]);
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: análisis de la ecuación                                        */
/* -------------------------------------------------------------------------- */

function analisis(rng: Rng, level: Level): Problem {
  let p = params(rng, level);
  // Evita coeficientes con demasiadas cifras decimales (p. ej. 0.0003125).
  for (let i = 0; i < 50 && dec(p.k.div(p.M)).replace(/\D/g, '').length > 5; i++) p = params(rng, level);
  const { M, k } = p;
  const expanded = level >= 2;
  const b = k.div(M);
  const kM4 = k.mul(M).div(4);
  const wantRate = level === 3;
  const eq = rhsTex(p, expanded);

  const solution = expanded
    ? [
        step(
          r`Saca factor común $P$ y reescribe para que aparezca la forma $kP\left(1 - \frac{P}{M}\right)$: el coeficiente de $P^{2}$ es $\frac{k}{M}$.`,
          r`${eq} = ${p.kd}\,P\left(1 - \frac{${dec(b)}}{${p.kd}}\,P\right)`,
        ),
        step(
          r`Compara: $\frac{1}{M} = \frac{${dec(b)}}{${p.kd}}$, así que $M = \frac{${p.kd}}{${dec(b)}}$.`,
          r`M = \frac{${p.kd}}{${dec(b)}} = ${M}`,
          { prompt: r`¿Cuánto vale la capacidad de carga $M$?`, answer: ans.num(M) },
        ),
      ]
    : [
        step(
          r`Compara con el modelo logístico $\frac{dP}{dt} = kP\left(1 - \frac{P}{M}\right)$: el número que divide a $P$ dentro del paréntesis es la capacidad de carga.`,
          r`k = ${p.kd}, \qquad M = ${M}`,
          { prompt: r`¿Cuánto vale la capacidad de carga $M$?`, answer: ans.num(M) },
        ),
      ];
  solution.push(
    step(
      r`La rapidez $\frac{dP}{dt}$ como función de $P$ es una parábola que abre hacia abajo con ceros en $P = 0$ y $P = ${M}$. Su máximo está en el punto medio de los ceros.`,
      r`P = \frac{0 + ${M}}{2} = ${M / 2}`,
      { prompt: r`¿En qué valor de $P$ es máxima la rapidez de crecimiento?`, answer: ans.num(M / 2) },
    ),
  );
  if (wantRate) {
    solution.push(
      step(
        r`Evalúa la rapidez en $P = ${M / 2}$: ahí $1 - \frac{P}{M} = \frac{1}{2}$.`,
        r`\left.\frac{dP}{dt}\right|_{\max} = ${p.kd}\cdot ${M / 2}\cdot\frac{1}{2} = ${fmt.num(kM4)}`,
      ),
    );
  }

  const parts: [string, ReturnType<typeof ans.num>][] = [
    [r`Capacidad de carga $M$`, ans.num(M)],
    wantRate
      ? [r`Rapidez de crecimiento máxima ($\frac{dP}{dt}$)`, ans.num(kM4.toNumber())]
      : [r`Valor de $P$ con crecimiento más rápido`, ans.num(M / 2)],
  ];
  return {
    variant: 'analisis',
    statement: r`${p.scene.who} crece según $\frac{dP}{dt} = ${eq}$, con $t$ en ${p.scene.unit}. ${
      wantRate ? r`Halla la capacidad de carga y la rapidez de crecimiento máxima (individuos por unidad de tiempo).` : r`Halla la capacidad de carga y el tamaño de población con el que crece más rápido.`
    }`,
    answer: ans.multi(parts),
    oracle: [
      { kind: 'roots', lhs: `P*(${p.kd} - (${b.toExpr()})*P)`, rhs: '0', var: 'P', part: 0 },
      wantRate
        ? { kind: 'value', expr: `${p.kd}*(${M}/2)*(1 - 1/2)`, part: 1 }
        : { kind: 'value', expr: `${M}/2`, part: 1 },
    ],
    seconds: wantRate ? 110 : 80,
    hints: [
      expanded
        ? r`Escribe el lado derecho como $kP\left(1 - \frac{P}{M}\right)$: saca factor común $kP$ y compara con la forma del modelo.`
        : r`El modelo logístico es $kP\left(1 - \frac{P}{M}\right)$: $M$ es el número que divide a $P$ dentro del paréntesis.`,
      r`La rapidez $\frac{dP}{dt}$ es una parábola en $P$ con ceros en $0$ y en $M$; su máximo queda justo entre los dos.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: resolver el problema de valor inicial                          */
/* -------------------------------------------------------------------------- */

function solucion(rng: Rng, level: Level): Problem {
  const p = params(rng, level);
  const { M, k } = p;
  let A = Frac.of(3);
  let P0 = M / 4;
  if (level === 3 && rng.bool(0.35)) {
    const j = rng.pick([1, 2, 4]);
    P0 = (M * (j + 1)) / j;
    A = Frac.of(-1, j + 1);
  } else {
    const pa = pickA(rng, M, level);
    A = Frac.of(pa.A);
    P0 = pa.P0;
  }
  const expanded = level === 3;
  const eq = rhsTex(p, expanded);
  const kt = expTex(k.neg(), 't', true);
  const denTex = fmt.terms([[1, ''], [A, kt]]);
  const denEx = ex.terms([[1, ''], [A, expEx(k.neg(), 't', true)]]);
  const kOverM = k.div(M);

  const solution = [
    step(
      expanded
        ? r`Reescribe el lado derecho como $kP\left(1 - \frac{P}{M}\right)$ (saca factor común $${p.kd}P$) para identificar $k = ${p.kd}$ y $M = ${M}$.`
        : r`Identifica $k = ${p.kd}$ y $M = ${M}$. Como $kP\left(1 - \frac{P}{M}\right) = \frac{k}{M}\,P\,(M - P)$, la ecuación es separable.`,
      r`\frac{dP}{dt} = ${fmt.frac(kOverM.n, kOverM.d)}\,P\,(${M} - P)`,
    ),
    step(
      r`Separa las variables (con $P \neq 0$ y $P \neq ${M}$).`,
      r`\int \frac{dP}{P\,(${M} - P)} = \int ${fmt.frac(kOverM.n, kOverM.d)}\,dt`,
    ),
    step(
      r`Descompón en fracciones parciales: $\frac{1}{P(${M} - P)} = \frac{a}{P} + \frac{a}{${M} - P}$ con la misma constante $a$.`,
      r`\frac{1}{P\,(${M} - P)} = \frac{1}{${M}}\left(\frac{1}{P} + \frac{1}{${M} - P}\right)`,
      { prompt: r`Si $\frac{1}{P(${M} - P)} = \frac{a}{P} + \frac{a}{${M} - P}$, ¿cuánto vale $a$? Escríbelo como fracción.`, answer: ans.frac(1, M) },
    ),
    step(
      r`Integra ($\int\frac{dP}{${M} - P} = -\ln|${M} - P|$), multiplica por $${M}$ y aplica la exponencial; las constantes se juntan en $C$.`,
      r`\ln\left|\frac{P}{${M} - P}\right| = ${p.kd}\,t + C_1 \;\Rightarrow\; \frac{P}{${M} - P} = C\,e^{${p.kd}t}`,
    ),
    step(
      r`Despeja $P$: pasa $(${M} - P)$ multiplicando, junta los términos con $P$ y divide entre $C\,e^{${p.kd}t}$. Con $A = \frac{1}{C}$ queda la forma estándar.`,
      r`P(t) = \frac{${M}}{1 + A\,${kt}}`,
    ),
    step(
      r`Usa $P(0) = ${P0}$: en $t = 0$ la exponencial vale $1$, así que $${P0} = \frac{${M}}{1 + A}$.`,
      r`A = \frac{${M} - ${P0}}{${P0}} = ${fmt.num(A)}`,
      { prompt: r`En $P(t) = \frac{${M}}{1 + A\,${kt}}$, con $P(0) = ${P0}$, ¿cuánto vale $A$?`, answer: ans.frac(A.n, A.d) },
    ),
    step(r`Sustituye $A$.`, r`P(t) = \frac{${M}}{${denTex}}`),
  ];

  return {
    variant: 'solucion',
    statement: r`${p.scene.who} crece según el modelo logístico $\frac{dP}{dt} = ${eq}$, con $t$ en ${p.scene.unit}. Si al inicio hay $${P0}$ individuos, halla $P(t)$.`,
    answer: ans.expr(`${M}/(${denEx})`, { vars: ['t'] }),
    oracle: { kind: 'ode', residual: `y1 - (${k.toExpr()})*y*(1 - y/${M})`, order: 1, indep: 't', initial: [{ x: 0, order: 0, value: P0 }] },
    seconds: 200,
    hints: [
      r`Escribe $kP\left(1 - \frac{P}{M}\right)$ como $\frac{k}{M}P(M - P)$, separa variables y usa fracciones parciales para $\frac{1}{P(M - P)}$.`,
      r`La solución tiene la forma $P(t) = \frac{M}{1 + Ae^{-kt}}$; evalúa en $t = 0$ para hallar $A$.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: instante de crecimiento máximo                                 */
/* -------------------------------------------------------------------------- */

function maximoCrecimiento(rng: Rng, level: Level): Problem {
  const p = params(rng, level);
  const { M, k } = p;
  const { A, P0 } = pickA(rng, M, level === 1 ? 1 : 2);
  const kInv = k.inv();
  const exact = `${kInv.toExpr()}*ln(${A})`;
  const value = Math.log(A) / k.toNumber();
  const eq = rhsTex(p, level === 3);
  const tTex = fmt.coef(kInv, `\\ln ${A}`);

  return {
    variant: 'maximo-crecimiento',
    statement: r`${p.scene.who} crece según $\frac{dP}{dt} = ${eq}$, con $t$ en ${p.scene.unit}. Al inicio hay $${P0}$ individuos. ¿En qué instante $t$ crece más rápido la población? Da el valor exacto.`,
    answer: ans.exact(exact),
    oracle: { kind: 'value', expr: exact },
    seconds: 170,
    hints: [
      r`La rapidez de crecimiento es máxima cuando $P = \frac{M}{2}$. Necesitas $P(t)$ para saber cuándo se alcanza.`,
      r`Usa $P(t) = \frac{M}{1 + Ae^{-kt}}$ con $A = \frac{M - P_0}{P_0}$ e iguala a $\frac{M}{2}$.`,
    ],
    solution: [
      step(
        r`Identifica $k = ${p.kd}$ y $M = ${M}$. La rapidez $\frac{dP}{dt}$ es una parábola en $P$ con ceros en $0$ y $${M}$, así que es máxima en el punto medio.`,
        r`P = \frac{${M}}{2} = ${M / 2}`,
        { prompt: r`¿Con qué valor de $P$ crece más rápido la población?`, answer: ans.num(M / 2) },
      ),
      step(
        r`Recuerda la solución del modelo, $P(t) = \frac{M}{1 + Ae^{-kt}}$, y calcula $A$ con $P(0) = ${P0}$.`,
        r`A = \frac{${M} - ${P0}}{${P0}} = ${A}`,
        { prompt: r`En $P(t) = \frac{M}{1 + Ae^{-kt}}$, con $M = ${M}$ y $P(0) = ${P0}$, ¿cuánto vale $A$?`, answer: ans.num(A) },
      ),
      step(
        r`Iguala $P(t) = \frac{${M}}{2}$: el denominador debe valer $2$.`,
        r`\frac{${M}}{1 + ${A}\,${expTex(k.neg(), 't', true)}} = \frac{${M}}{2} \;\Rightarrow\; ${A}\,${expTex(k.neg(), 't', true)} = 1`,
      ),
      step(
        r`Despeja $t$: $${expTex(k.neg(), 't', true)} = \frac{1}{${A}}$; toma logaritmo natural.`,
        r`t = \frac{\ln ${A}}{${p.kd}} = ${tTex} \approx ${value.toFixed(2)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: comportamiento a largo plazo                                   */
/* -------------------------------------------------------------------------- */

function comportamiento(rng: Rng, level: Level): Problem {
  const p = params(rng, level);
  const { M, k } = p;
  type Case = 'abajo' | 'arriba' | 'igual' | 'cero';
  const cases: Case[] = level === 1 ? ['abajo', 'abajo', 'arriba'] : level === 2 ? ['abajo', 'arriba'] : ['abajo', 'arriba', 'igual', 'cero'];
  const c = rng.pick(cases);
  let P0 = M / 4;
  if (c === 'abajo') P0 = rng.pick([M / 10, M / 5, M / 4, M / 2, (3 * M) / 4]);
  if (c === 'arriba') P0 = rng.pick([(3 * M) / 2, 2 * M, (5 * M) / 4]);
  if (c === 'igual') P0 = M;
  if (c === 'cero') P0 = 0;
  const limit = c === 'cero' ? 0 : M;
  const options = [
    r`Aumenta y se acerca a $${M}$.`,
    r`Disminuye y se acerca a $${M}$.`,
    r`Permanece constante en $${M}$.`,
    r`Permanece constante en $0$.`,
  ];
  const correct = c === 'abajo' ? 0 : c === 'arriba' ? 1 : c === 'igual' ? 2 : 3;
  const eq = rhsTex(p, level === 3);
  const figure =
    level === 1
      ? graph({
          x: [0, 20],
          y: [0, Math.round(2.2 * M)],
          slopeField: { expr: `(${k.toExpr()})*y*(1 - y/${M})`, color: 'gris' },
          points: [{ x: 0, y: P0, color: 'rojo', label: `P_0` }],
          hlines: [{ at: M, color: 'verde', dashed: true }],
          xLabel: 't',
          yLabel: 'P',
          alt: `Campo de pendientes del modelo logístico con una recta horizontal punteada en la capacidad de carga y un punto rojo que marca la población inicial.`,
        })
      : undefined;

  const reason =
    c === 'abajo'
      ? r`Como $0 < P < ${M}$, el factor $1 - \frac{P}{${M}}$ es positivo y $\frac{dP}{dt} > 0$: la población aumenta, pero al acercarse a $${M}$ el factor tiende a $0$ y el crecimiento se frena.`
      : c === 'arriba'
        ? r`Como $P > ${M}$, el factor $1 - \frac{P}{${M}}$ es negativo y $\frac{dP}{dt} < 0$: la población disminuye, y al acercarse a $${M}$ se frena.`
        : c === 'igual'
          ? r`Con $P = ${M}$ el factor $1 - \frac{P}{${M}}$ vale $0$, así que $\frac{dP}{dt} = 0$: $P = ${M}$ es una solución de equilibrio y la población no cambia.`
          : r`Con $P = 0$ se anula el factor $P$, así que $\frac{dP}{dt} = 0$: $P = 0$ es una solución de equilibrio y sin población inicial nunca habrá crecimiento.`;

  return {
    variant: 'comportamiento',
    statement: r`${p.scene.who} crece según $\frac{dP}{dt} = ${eq}$, con $t$ en ${p.scene.unit}. Si $P(0) = ${P0}$, ¿qué valor tiene $\lim_{t\to\infty} P(t)$ y qué hace la población con el tiempo?`,
    figure,
    answer: ans.multi([
      [r`$\displaystyle\lim_{t\to\infty} P(t)$`, ans.num(limit)],
      [r`La población...`, ans.choice(options, correct)],
    ]),
    oracle:
      c === 'cero'
        ? undefined
        : { kind: 'limit', f: `${M}/(1 + ((${M} - ${P0})/${P0})*e^(-(${k.toExpr()})*t))`, var: 't', at: 'inf', part: 0 },
    seconds: 80,
    hints: [
      r`Busca las soluciones de equilibrio: valores de $P$ con $\frac{dP}{dt} = 0$. Luego revisa el signo de $\frac{dP}{dt}$ en la región donde está $P(0)$.`,
      r`Si $\frac{dP}{dt} > 0$ la población crece; si es negativa, decrece.`,
    ],
    solution: [
      step(
        r`Los equilibrios son los valores de $P$ donde $\frac{dP}{dt} = 0$: aquí $P = 0$ y $P = ${M}$.`,
        r`P\left(1 - \frac{P}{${M}}\right) = 0 \;\Rightarrow\; P = 0 \ \text{o}\ P = ${M}`,
      ),
      step(reason),
      step(
        c === 'cero'
          ? r`Entonces $P(t) = 0$ para todo $t$ y el límite es $0$.`
          : c === 'igual'
            ? r`Entonces $P(t) = ${M}$ para todo $t$ y el límite es $${M}$.`
            : r`Cualquier población inicial positiva se acerca a la capacidad de carga: el límite es $${M}$.`,
        r`\lim_{t\to\infty} P(t) = ${limit}`,
        { prompt: r`¿Cuánto vale el límite?`, answer: ans.num(limit) },
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'ecuaciones-diferenciales/logistica',

  lesson: {
    intro: r`El crecimiento exponencial no puede durar para siempre: los recursos se agotan. El **modelo logístico** lo corrige: la población crece casi exponencialmente cuando es pequeña y se frena al acercarse a un máximo sostenible $M$, la capacidad de carga. Se resuelve con variables separables y fracciones parciales, y su gráfica tiene forma de S.`,

    visual: {
      text: r`En la primera gráfica, las curvas \azul{azules} son soluciones de $\frac{dP}{dt} = 0.5P\left(1 - \frac{P}{100}\right)$ con distintas poblaciones iniciales. Todas se acercan a la recta \rojo{roja} punteada $P = M = 100$, la capacidad de carga: las que empiezan abajo suben y la que empieza arriba baja. La recta \verde{verde} marca $P = \frac{M}{2}$, donde la curva cambia de curvarse hacia arriba a curvarse hacia abajo.

$$P(t) = \frac{\rojo{M}}{1 + A\,e^{-kt}}$$

La segunda gráfica muestra la rapidez $\frac{dP}{dt}$ en función de $P$: una parábola que abre hacia abajo. Vale $0$ en $P = 0$ y en \rojo{$P = M$}, y es máxima justo en medio, en \verde{$P = \frac{M}{2}$}: ahí la población crece más rápido.`,
      figures: [
        {
          figure: graph({
            x: [0, 20],
            y: [0, 150],
            slopeField: { expr: '0.5*y*(1 - y/100)', color: 'gris' },
            fns: [
              { expr: '100/(1 + 9*e^(-0.5*x))', color: 'azul' },
              { expr: '100/(1 + 1*e^(-0.5*x))', color: 'azul' },
              { expr: '100/(1 - (1/3)*e^(-0.5*x))', color: 'azul' },
            ],
            hlines: [
              { at: 100, color: 'rojo', dashed: true, label: 'M' },
              { at: 50, color: 'verde', dashed: true, label: 'M/2' },
            ],
            xLabel: 't',
            yLabel: 'P',
            alt: `Campo de pendientes con tres curvas azules en forma de S o decreciente que se acercan a una recta roja punteada a la altura cien. Una recta verde punteada marca la altura cincuenta.`,
          }),
          caption: r`Todas las soluciones con $P_0 > 0$ se acercan a \rojo{$M$}; las curvas en S cambian de concavidad en \verde{$\frac{M}{2}$}.`,
        },
        {
          figure: graph({
            x: [-10, 115],
            y: [-4, 15],
            fns: [{ expr: '0.5*x*(1 - x/100)', color: 'azul', label: `dP/dt` }],
            points: [
              { x: 0, y: 0, color: 'rojo' },
              { x: 100, y: 0, color: 'rojo', label: 'M' },
              { x: 50, y: 12.5, color: 'verde', label: 'M/2' },
            ],
            vlines: [{ at: 50, color: 'verde', dashed: true }],
            xLabel: 'P',
            yLabel: 'dP/dt',
            alt: `Parábola azul que abre hacia abajo, con ceros en cero y en cien, y vértice marcado en verde sobre la población cincuenta.`,
          }),
          caption: r`La rapidez de crecimiento es máxima en \verde{$P = \frac{M}{2}$} y vale $\frac{kM}{4}$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina una pecera con peces. Al principio hay mucho espacio y comida, y los peces se reproducen cada vez más rápido. Pero la pecera es finita. Cuando se llena, el crecimiento se frena. Ese tope se llama capacidad de carga. ' +
        'El modelo logístico dice que la rapidez de crecimiento es proporcional a la población y, a la vez, a qué tanto espacio queda. Si la población es pequeña, queda casi todo el espacio y crece casi como una exponencial. Si se acerca al tope, el espacio que queda se acaba y el crecimiento casi se detiene. ' +
        'Por eso la gráfica tiene forma de letra ese. El momento en que la población crece más rápido es cuando llega a la mitad de la capacidad de carga. ' +
        'Si la población empieza por encima del tope, baja hacia él. Y si empieza en cero, se queda en cero para siempre.',
      mnemonic: 'Crece más rápido en la mitad del tope; a la larga, toda población que empieza en algo positivo va al tope.',
      selfTalk: '¿Por qué la rapidez de crecimiento es mayor justo a la mitad de la capacidad de carga y no cerca del tope? Explícalo en voz alta.',
    },

    reading: {
      text: r`**Definición.** El modelo logístico para una población $P(t)$ es

$$\frac{dP}{dt} = kP\left(1 - \frac{P}{M}\right), \qquad k > 0,\ M > 0,$$

donde $k$ es la tasa de crecimiento con recursos abundantes y $M$ es la **capacidad de carga**.

**Solución.** Como $kP\left(1 - \frac{P}{M}\right) = \frac{k}{M}P(M - P)$, la ecuación es separable. Con $\frac{1}{P(M - P)} = \frac{1}{M}\left(\frac{1}{P} + \frac{1}{M - P}\right)$ se obtiene, para $P(0) = P_0 \neq 0$,

$$P(t) = \frac{M}{1 + A\,e^{-kt}}, \qquad A = \frac{M - P_0}{P_0}.$$

**Procedimiento para analizar.**

1. Pon la ecuación en la forma $kP\left(1 - \frac{P}{M}\right)$ e identifica $k$ y $M$. Si viene como $aP - bP^{2}$, entonces $k = a$ y $M = \frac{a}{b}$.
2. Los equilibrios son $P = 0$ (inestable) y $P = M$ (estable).
3. Si $0 < P_0 < M$, $P$ crece hacia $M$; si $P_0 > M$, decrece hacia $M$. En ambos casos $\lim_{t\to\infty}P(t) = M$.
4. La rapidez es máxima en $P = \frac{M}{2}$ y vale $\frac{kM}{4}$. Si $0 < P_0 < \frac{M}{2}$, eso ocurre en $t = \frac{\ln A}{k}$.

**Notas.**

- La solución es válida mientras $P \neq 0$ y $P \neq M$; $P \equiv 0$ y $P \equiv M$ son soluciones constantes.
- Si $P_0 > M$, entonces $A$ es negativo ($-1 < A < 0$) y la gráfica no tiene punto de inflexión.`,
      terms: [
        { term: 'Capacidad de carga', def: r`Población máxima que el medio puede sostener; es la constante $M$ del modelo.` },
        { term: 'Solución de equilibrio', def: r`Solución constante: aquí $P = 0$ y $P = M$, donde $\frac{dP}{dt} = 0$.` },
        { term: 'Curva logística', def: r`Gráfica en forma de S de $P(t) = \frac{M}{1 + Ae^{-kt}}$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve los deslizadores de la exploración. 1) Fija $k$ y $P_0$ y cambia $M$: ¿hacia dónde se acerca la curva siempre? 2) Pon $P_0$ por encima de $M$ y describe la curva. 3) Sube $k$ y observa qué se acelera. 4) Busca la altura de la curva donde pasa de ir cada vez más rápido a ir cada vez más lento: compárala con la recta verde, que marca $\frac{M}{2}$. 5) Pon $P_0$ casi en $0$: ¿cuánto tarda la curva en despegar?`,
      explore: {
        params: [
          { name: 'm', label: 'M', min: 50, max: 150, step: 10, value: 100 },
          { name: 'k', label: 'k', min: 0.1, max: 1, step: 0.1, value: 0.5 },
          { name: 'p', label: 'P_0', min: 5, max: 150, step: 5, value: 10 },
        ],
        graph: graph({
          x: [0, 20],
          y: [0, 160],
          fns: [{ expr: 'm/(1 + ((m - p)/p)*e^(-k*x))', color: 'azul' }],
          hlines: [
            { at: 'm', color: 'rojo', dashed: true },
            { at: 'm/2', color: 'verde', dashed: true },
          ],
          points: [{ x: 0, y: 'p', color: 'naranja' }],
          xLabel: 't',
          yLabel: 'P',
          alt: `Curva azul logística que parte de la población inicial y se acerca a una recta roja punteada que marca la capacidad de carga; una recta verde punteada marca la mitad.`,
        }),
        readouts: [
          { label: r`Capacidad de carga $M$`, expr: 'm', decimals: 0 },
          { label: r`Rapidez máxima $\frac{kM}{4}$`, expr: 'k*m/4', decimals: 2 },
          { label: r`$A = \frac{M - P_0}{P_0}$`, expr: '(m - p)/p', decimals: 2 },
        ],
        prompt: r`La curva \azul{azul} es $P(t) = \frac{M}{1 + Ae^{-kt}}$. Compara su altura final con la recta \rojo{roja} y la altura del cambio de concavidad con la recta \verde{verde}.`,
      },
    },

    formulas: [
      r`\frac{dP}{dt} = kP\left(1 - \frac{P}{M}\right)`,
      r`P(t) = \frac{M}{1 + A\,e^{-kt}}, \qquad A = \frac{M - P_0}{P_0}`,
      r`\frac{dP}{dt} = aP - bP^{2} \;\Rightarrow\; k = a,\ M = \frac{a}{b}`,
      r`\text{Crecimiento máximo: } P = \frac{M}{2},\quad t = \frac{\ln A}{k},\quad \frac{dP}{dt} = \frac{kM}{4}`,
    ],

    mistakes: [
      {
        wrong: r`En $\frac{dP}{dt} = 0.2P - 0.0004P^{2}$: $M = 0.0004$`,
        right: r`$M = \frac{0.2}{0.0004} = 500$`,
        why: r`El número que acompaña a $P^{2}$ es $\frac{k}{M}$, no $M$. Factoriza $0.2P\left(1 - \frac{P}{500}\right)$ para verlo.`,
      },
      {
        wrong: r`$P(t) = \frac{M}{1 + P_0 e^{-kt}}$`,
        right: r`$P(t) = \frac{M}{1 + A e^{-kt}}, \quad A = \frac{M - P_0}{P_0}$`,
        why: r`En $t = 0$ debe cumplirse $P(0) = \frac{M}{1 + A} = P_0$, y eso obliga a $A = \frac{M - P_0}{P_0}$. Comprueba siempre con $t = 0$.`,
      },
      {
        wrong: r`«La población crece más rápido cuando llega a $M$»`,
        right: r`Crece más rápido en $P = \frac{M}{2}$`,
        why: r`En $P = M$ el factor $1 - \frac{P}{M}$ vale $0$ y el crecimiento se detiene. La rapidez $kP\left(1 - \frac{P}{M}\right)$ es una parábola con máximo en el punto medio de sus ceros.`,
      },
    ],

    realWorld: r`El modelo logístico describe poblaciones de animales y cultivos de bacterias, y también la propagación de epidemias, de rumores o de una nueva tecnología: crecen lento, aceleran y finalmente se saturan.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'solucion':
        return solucion(rng, level);
      case 'maximo-crecimiento':
        return maximoCrecimiento(rng, level);
      case 'comportamiento':
        return comportamiento(rng, level);
      default:
        return analisis(rng, level);
    }
  },
});
