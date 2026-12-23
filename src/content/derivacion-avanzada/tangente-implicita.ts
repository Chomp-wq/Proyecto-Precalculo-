/**
 * Tangentes a curvas implícitas: recta tangente y normal en un punto, y segunda derivada implícita.
 * (La técnica de derivación implícita ya se supone conocida.)
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  curveTex, implicitOneStep, intAt, lineForms, sampleCurve, secondDerivative, secondValueOracle, slopeAtStep, type Sample,
} from './_derivacion-avanzada-a';

const VARIANTS = ['tangente', 'normal', 'segunda-derivada'] as const;
type Variant = (typeof VARIANTS)[number];

/** Curva con punto: polinomial en el nivel 1; con trascendentes a partir del 2. */
const curveFor = (rng: Rng, level: Level): Sample => sampleCurve(rng, level, level === 1 ? 'poly' : 'mix', true);

/** `y - b = m(x - a)` en LaTeX. */
function pointSlope(m: Frac, a: number, b: number): string {
  return `${fmt.terms([[1, 'y'], [-b, '']])} = ${fmt.coef(m, `\\left(${fmt.terms([[1, 'x'], [-a, '']])}\\right)`)}`;
}

/* -------------------------------------------------------------------------- */
/*  Variantes 1 y 2: tangente y normal                                         */
/* -------------------------------------------------------------------------- */

function recta(rng: Rng, level: Level, kind: 'tangente' | 'normal'): Problem {
  const s = curveFor(rng, level);
  const { a, b, an } = s;
  const m = s.m!;
  const nv = intAt(an.N, a, b)!;
  const dv = intAt(an.D, a, b)!;
  const mn = Frac.of(dv, nv); // pendiente de la normal: F_y / F_x = −1/m
  const used = kind === 'tangente' ? m : mn;
  const L = lineForms(used, a, b);
  const other = lineForms(kind === 'tangente' ? mn : m, a, b);
  const signed = lineForms(kind === 'tangente' ? m.neg() : m.inv(), a, b);
  const cands = [
    {
      answer: `y = ${other.ex}`,
      message:
        kind === 'tangente'
          ? r`Esa es la recta **normal**. La tangente tiene pendiente $\frac{dy}{dx}$ en el punto, sin invertir ni cambiar de signo.`
          : r`Esa es la recta **tangente**. La normal es perpendicular: su pendiente es $-\frac{1}{m}$.`,
    },
    {
      answer: `y = ${signed.ex}`,
      message:
        kind === 'tangente'
          ? r`Revisa el signo de la pendiente: es $\frac{dy}{dx}$ evaluada en el punto, no su opuesto.`
          : r`Para la normal hay que invertir **y** cambiar el signo: $-\frac{1}{m}$.`,
    },
  ].filter((t) => !(t.answer === `y = ${L.ex}`));
  // La pendiente se pregunta en el paso donde se calcula, no después de escribirla.
  const slope = slopeAtStep(s);
  if (kind === 'tangente') slope.ask = { prompt: r`¿Cuánto vale $\frac{dy}{dx}$, la pendiente de la tangente, en $${fmt.point(a, b)}$?`, answer: ans.frac(m) };
  const slopeSteps = [implicitOneStep(s), slope];
  const normalStep =
    kind === 'normal'
      ? [
          step(
            r`La normal es perpendicular a la tangente: su pendiente es el opuesto del recíproco, $-\frac{1}{m}$.`,
            m.abs().equals(1) ? r`m_{\text{normal}} = ${fmt.num(mn)}` : r`m_{\text{normal}} = -\frac{1}{${fmt.paren(m)}} = ${fmt.num(mn)}`,
            { prompt: r`¿Cuánto vale la pendiente de la normal?`, answer: ans.frac(mn) },
          ),
        ]
      : [];
  return {
    variant: kind,
    statement: r`Halla la ecuación de la recta ${kind} a la curva $${curveTex(s.curve)}$ en el punto $${fmt.point(a, b)}$. Escribe la respuesta en la forma $y = mx + k$.`,
    answer: ans.eq('y', L.ex, 'explicit'),
    answerLatex: `y = ${L.tex}`,
    oracle:
      kind === 'tangente'
        ? { kind: 'tangent', implicit: s.an.Fex, at: { x: a, y: b } }
        : { kind: 'through', points: [{ x: a, y: b }, { x: a + nv, y: b + dv }] },
    traps: cands,
    seconds: level === 1 ? 150 : level === 2 ? 200 : 260,
    hints: [
      r`La pendiente de la tangente es $\frac{dy}{dx}$ **en el punto**: obtén $\frac{dy}{dx}$ con derivación implícita y sustituye $x = ${a}$ y $y = ${b}$.`,
      kind === 'tangente'
        ? r`Con el punto $${fmt.point(a, b)}$ y la pendiente $m$, usa $${fmt.terms([[1, 'y'], [-b, '']])} = m\left(${fmt.terms([[1, 'x'], [-a, '']])}\right)$ y despeja $y$.`
        : r`La normal pasa por el mismo punto, pero su pendiente es $-\frac{1}{m}$. Después usa la forma punto-pendiente y despeja $y$.`,
    ],
    solution: [
      ...slopeSteps,
      ...normalStep,
      step(
        r`Escribe la ecuación con la forma punto-pendiente: la recta ${kind} pasa por $${fmt.point(a, b)}$ y tiene pendiente $${fmt.num(used)}$.`,
        pointSlope(used, a, b),
      ),
      step(r`Despeja $y$ para dejar la ecuación en la forma $y = mx + k$.`, `y = ${L.tex}`, {
        prompt: r`Al despejar $y$, ¿cuánto vale el término independiente $k$?`,
        answer: ans.frac(Frac.of(b).sub(used.mul(a))),
      }),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: segunda derivada                                               */
/* -------------------------------------------------------------------------- */

function segunda(rng: Rng, level: Level): Problem {
  // Se descartan las curvas cuyo resultado queda con fracciones enormes.
  const maxDen = level === 1 ? 64 : level === 2 ? 256 : 800;
  let s = sampleCurve(rng, level, 'poly', true);
  let sec = secondDerivative(s);
  for (let i = 0; i < 300 && (sec.value.d > maxDen || Math.abs(sec.value.n) > 4000); i++) {
    s = sampleCurve(rng, level, 'poly', true);
    sec = secondDerivative(s);
  }
  const { a, b, an } = s;
  return {
    variant: 'segunda-derivada',
    statement: r`Para la curva $${curveTex(s.curve)}$, que pasa por $${fmt.point(a, b)}$, halla $\frac{d^{2}y}{dx^{2}}$ en ese punto. Escribe tu respuesta como entero o como fracción simplificada.`,
    answer: ans.frac(sec.value),
    oracle: secondValueOracle(an, a, b),
    seconds: level === 1 ? 200 : level === 2 ? 260 : 320,
    hints: [
      r`Primero halla $y' = \frac{dy}{dx}$ con derivación implícita. Después deriva esa expresión **otra vez** respecto a $x$.`,
      r`Al derivar $y'$ (que es un cociente $\frac{u}{v}$) usa la regla del cociente, y recuerda que cada $y$ que derives deja otro $y'$. Al final sustituye $x = ${a}$, $y = ${b}$ y el valor de $y'$.`,
    ],
    solution: [implicitOneStep(s), slopeAtStep(s), ...sec.steps],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'derivacion-avanzada/tangente-implicita',

  lesson: {
    intro: r`La recta tangente a una curva definida implícitamente se halla igual que en una función explícita: su pendiente es la derivada en el punto. La diferencia es que $\frac{dy}{dx}$ sale de la derivación implícita y depende de $x$ **y** de $y$, así que se evalúa con las dos coordenadas del punto. Con la pendiente y el punto, la forma punto-pendiente da la ecuación. Si derivas una vez más (con cuidado, porque $y'$ también depende de $x$) obtienes la segunda derivada $y''$.`,

    visual: {
      text: r`La elipse \azul{$x^{2}+4y^{2}=20$} pasa por el punto \rojo{$(2,2)$}. Derivando implícitamente, $\frac{dy}{dx} = -\frac{x}{4y}$, y en ese punto vale $-\frac{2}{8} = -\frac{1}{4}$: la recta \verde{tangente} baja un cuarto por cada unidad que avanza. La recta \naranja{normal} es perpendicular a la tangente en el mismo punto, así que su pendiente es el recíproco con signo opuesto, $4$.

La tabla de la segunda figura resume la receta: derivar, despejar, evaluar en el punto y escribir la recta. La pendiente solo se calcula **al final**, con las dos coordenadas del punto.`,
      figures: [
        {
          figure: graph({
            x: [-6, 6],
            y: [-5, 5],
            equalAspect: true,
            implicit: [{ expr: 'x^2 + 4y^2 - 20', color: 'azul' }],
            fns: [
              { expr: '-x/4 + 5/2', color: 'verde' },
              { expr: '4x - 6', color: 'naranja', dashed: true },
            ],
            points: [{ x: 2, y: 2, color: 'rojo', label: r`(2, 2)` }],
            alt: 'Una elipse azul más ancha que alta, centrada en el origen. En el punto dos coma dos, marcado en rojo, una recta verde la toca y baja suavemente; una recta naranja punteada, mucho más inclinada, es perpendicular a la verde en ese punto.',
          }),
          caption: r`En $(2,2)$: la tangente \verde{verde} tiene pendiente $-\frac{1}{4}$ y la normal \naranja{naranja}, $4$.`,
        },
        {
          figure: table({
            headers: [r`Paso`, r`En el ejemplo $x^{2}+4y^{2}=20$, punto $(2,2)$`],
            rows: [
              [r`1. Derivar ambos lados`, r`$2x + 8y\,y' = 0$`],
              [r`2. Despejar $y'$`, r`$y' = -\dfrac{x}{4y}$`],
              [r`3. Evaluar en el punto`, r`$m = -\dfrac{2}{8} = -\dfrac{1}{4}$`],
              [r`4. Punto-pendiente`, r`$y - 2 = -\dfrac{1}{4}\left(x - 2\right)$`],
              [r`5. Despejar $y$`, r`$y = -\dfrac{1}{4}x + \dfrac{5}{2}$`],
            ],
            alt: 'Tabla de cinco pasos para hallar la tangente a la elipse en el punto dos coma dos: derivar, despejar, evaluar, usar punto-pendiente y despejar y.',
          }),
          caption: r`Cinco pasos: derivar, despejar $y'$, evaluar en el punto, punto-pendiente y despejar $y$.`,
        },
      ],
    },

    auditory: {
      script:
        'Para hallar la recta tangente a una curva implícita, primero necesitas la pendiente, y la pendiente es la derivada en ese punto. Así que empiezas igual que siempre: derivas los dos lados de la ecuación respecto a equis, recordando que cada y deja un factor y prima, y despejas y prima. ' +
        'Lo importante viene después. La derivada que obtienes suele llevar equis y y a la vez, así que no es un número todavía. Para convertirla en la pendiente, sustituyes las dos coordenadas del punto. ' +
        'Ya con la pendiente y el punto, usas la forma punto pendiente: y menos la coordenada y del punto es igual a la pendiente por equis menos la coordenada equis del punto. Despejas y, y listo. ' +
        'Si te piden la normal, usas el mismo punto pero con la pendiente perpendicular: la inversa de la pendiente, con el signo cambiado. ' +
        'Y para la segunda derivada, derivas otra vez la expresión de y prima, sin olvidar que cada y que derives deja otro y prima.',
      mnemonic: 'Primero deriva, después sustituye el punto, al final escribe la recta.',
      selfTalk: '¿Por qué en una curva implícita necesitas las dos coordenadas del punto para calcular la pendiente, y no solo la coordenada equis?',
    },

    reading: {
      text: r`**Definición.** Sea $P=(a,b)$ un punto de una curva definida implícitamente por una ecuación en $x$ y $y$, en el que $\frac{dy}{dx}$ existe. La **recta tangente** en $P$ es la recta que pasa por $P$ con pendiente
$$m = \left.\frac{dy}{dx}\right|_{(a,\,b)},$$
y la **recta normal** es la perpendicular a la tangente por $P$; su pendiente es $-\frac{1}{m}$ si $m \neq 0$.

**Procedimiento (tangente).**

1. Comprueba que el punto cumple la ecuación.
2. Deriva implícitamente y despeja $\frac{dy}{dx}$.
3. Sustituye $x = a$ y $y = b$ para obtener $m$.
4. Escribe $y - b = m\,(x - a)$ y, si se pide, despeja $y$.

**Segunda derivada.** Si $y' = \frac{u}{v}$ con $u$ y $v$ funciones de $x$ y $y$, entonces
$$y'' = \frac{u'\,v - u\,v'}{v^{2}},$$
donde $u'$ y $v'$ se obtienen derivando respecto a $x$ (cada $y$ deja un factor $y'$). En un punto, se sustituyen $x$, $y$ y el valor de $y'$ ya calculado.

**Notas.**

- Si el denominador de $y'$ es $0$ en $P$ y el numerador no, la tangente es **vertical**: su ecuación es $x = a$. Si $m = 0$, la tangente es horizontal y la normal es vertical.
- El valor de $y'$ en un punto depende de la coordenada $y$ de ese punto: dos puntos con el mismo $x$ pueden tener pendientes distintas.
- Es útil dejar $y''$ para el final: primero hay que tener $y'$.`,
      terms: [
        { term: 'Recta tangente', def: r`Recta por el punto $(a,b)$ de la curva con pendiente $\frac{dy}{dx}$ evaluada en ese punto.` },
        { term: 'Recta normal', def: r`Recta perpendicular a la tangente en el punto de tangencia; su pendiente es $-\frac{1}{m}$.` },
        { term: 'Segunda derivada implícita', def: r`$y''=\frac{d}{dx}\left[y'\right]$, que se obtiene derivando de nuevo la expresión de $y'$ y sustituyendo después $y'$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $a$ para recorrer la mitad superior de la elipse $x^{2}+4y^{2}=20$ con el punto rojo; la recta verde es la tangente en ese punto. **Predice** antes de mover: ¿en qué posición la tangente será horizontal? ¿Qué pasa con la pendiente al acercarte a los extremos de la derecha o de la izquierda? Compara tus predicciones con la lectura de la pendiente $-\frac{x}{4y}$. Después elige un valor de $a$, calcula a mano la pendiente con $-\frac{x}{4y}$ y confirma que coincide con la lectura.`,
      explore: {
        params: [{ name: 'a', label: 'a', min: -4, max: 4, step: 0.5, value: 2 }],
        graph: graph({
          x: [-6, 6],
          y: [-4, 4],
          equalAspect: true,
          implicit: [{ expr: 'x^2 + 4y^2 - 20', color: 'azul' }],
          fns: [{ expr: '-a/(2*sqrt(20 - a^2))*(x - a) + sqrt(20 - a^2)/2', color: 'verde' }],
          points: [{ x: 'a', y: 'sqrt(20 - a^2)/2', color: 'rojo' }],
          alt: 'Una elipse azul centrada en el origen con un punto rojo en su mitad superior y la recta verde tangente a la elipse en ese punto.',
        }),
        readouts: [
          { label: r`Coordenada $x$ del punto`, expr: 'a', decimals: 2 },
          { label: r`Coordenada $y$ del punto`, expr: 'sqrt(20 - a^2)/2', decimals: 3 },
          { label: r`Pendiente $-\frac{x}{4y}$`, expr: '-a/(2*sqrt(20 - a^2))', decimals: 3 },
        ],
        prompt: r`La recta \verde{verde} es la tangente en el punto \rojo{rojo}. ¿Para qué valor de $a$ es horizontal? ¿En qué lado de la elipse baja y en cuál sube?`,
      },
    },

    formulas: [
      r`m = \left.\frac{dy}{dx}\right|_{(a,\,b)}`,
      r`y - b = m\,(x - a)`,
      r`m_{\text{normal}} = -\frac{1}{m} \quad (m \neq 0)`,
      r`y' = \frac{u}{v} \;\Rightarrow\; y'' = \frac{u'\,v - u\,v'}{v^{2}}`,
    ],

    mistakes: [
      {
        wrong: r`$y' = -\frac{x}{4y}$, así que la tangente en $(2,2)$ es $y - 2 = -\frac{x}{4y}\,(x-2)$`,
        right: r`$m = -\frac{2}{4\cdot 2} = -\frac{1}{4}$ y $y - 2 = -\frac{1}{4}\,(x - 2)$`,
        why: r`La pendiente de una recta es un **número**. Antes de usar la forma punto-pendiente sustituye las dos coordenadas del punto en $\frac{dy}{dx}$.`,
      },
      {
        wrong: r`La normal tiene pendiente $-m$.`,
        right: r`La normal tiene pendiente $-\frac{1}{m}$.`,
        why: r`Dos rectas perpendiculares tienen pendientes cuyo **producto** es $-1$. Con $m = \frac{1}{4}$, la normal es $-4$, no $-\frac{1}{4}$.`,
      },
      {
        wrong: r`Si $y' = -\frac{x}{y}$, entonces $y'' = -\frac{1}{y}$`,
        right: r`$y'' = -\frac{y - x\,y'}{y^{2}}$`,
        why: r`En el cociente, $y$ también depende de $x$: al derivarlo aparece $y'$. Tratar a $y$ como constante da un resultado incorrecto.`,
      },
    ],

    realWorld: r`Las curvas implícitas describen órbitas, lentes y piezas mecánicas. La tangente da la dirección del movimiento en cada punto y la normal, la dirección perpendicular a la superficie, que decide cómo rebota un rayo de luz.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'normal':
        return recta(rng, level, 'normal');
      case 'segunda-derivada':
        return segunda(rng, level);
      default:
        return recta(rng, level, 'tangente');
    }
  },
});
