/**
 * Parábolas con vértice en el origen: foco, directriz y ecuación.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';

const VARIANTS = ['elementos', 'escribir-ecuacion', 'desde-grafica'] as const;
type Variant = (typeof VARIANTS)[number];

/** 'v': eje de simetría vertical, x² = 4py.  'h': eje horizontal, y² = 4px. */
type Orient = 'v' | 'h';

interface Par {
  o: Orient;
  /** 4p (entero distinto de cero). */
  k: number;
  p: Frac;
}

const mk = (o: Orient, k: number): Par => ({ o, k, p: Frac.of(k, 4) });

/** Variable que va al cuadrado y variable lineal. */
const sqv = (o: Orient): string => (o === 'v' ? 'x' : 'y');
const linv = (o: Orient): string => (o === 'v' ? 'y' : 'x');

const eqTex = (q: Par): string => `${sqv(q.o)}^{2} = ${fmt.coef(q.k, linv(q.o))}`;
const eqAns = (q: Par) => ans.eq(`${sqv(q.o)}^2`, ex.coef(q.k, linv(q.o)));

/** Coordenadas del foco. */
const focus = (q: Par): [Frac, Frac] => (q.o === 'v' ? [Frac.of(0), q.p] : [q.p, Frac.of(0)]);
const focusTex = (q: Par): string => fmt.point(...focus(q));
const directrixTex = (q: Par): string => `${linv(q.o)} = ${fmt.num(q.p.neg())}`;
const axisName = (o: Orient): string => (o === 'v' ? 'el eje $y$' : 'el eje $x$');
const opening = (q: Par): string =>
  q.o === 'v' ? (q.p.sign() > 0 ? 'hacia arriba' : 'hacia abajo') : q.p.sign() > 0 ? 'hacia la derecha' : 'hacia la izquierda';

/** Curva de la parábola como función implícita F(x, y) = 0 (sintaxis del motor). */
const curve = (q: Par): string => `${sqv(q.o)}^2 - (${q.k})*${linv(q.o)}`;

/** Elige 4p: nivel 1, p entero positivo; nivel 2, p entero; nivel 3, p con medios. */
function pickK(rng: Rng, level: Level): number {
  if (level === 1) return 4 * rng.int(1, 4);
  if (level === 2) return 4 * rng.intNZ(-6, 6);
  return 2 * rng.pick([-7, -5, -3, -1, 1, 3, 5, 7]);
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: foco y directriz a partir de la ecuación                       */
/* -------------------------------------------------------------------------- */

function elementos(rng: Rng, level: Level): Problem {
  const o: Orient = rng.pick(['v', 'h']);
  const s = sqv(o);
  const l = linv(o);
  let k = pickK(rng, level);
  // Nivel 3: la mitad de las veces la ecuación viene despejada, como y = a x².
  let given = r`${eqTex(mk(o, k))}`;
  let rewrite = false;
  if (level === 3 && rng.bool(0.5)) {
    k = rng.intNZ(-12, 12);
    given = `${l} = ${fmt.coef(Frac.of(1, k), `${s}^{2}`)}`;
    rewrite = true;
  }
  const q = mk(o, k);

  const solution = [
    ...(rewrite
      ? [
          step(
            k === 1
              ? r`Primero escribe la ecuación en la forma $${s}^{2} = 4p${l}$: basta intercambiar los lados, porque $${s}^{2}$ ya tiene coeficiente $1$.`
              : r`Primero escribe la ecuación en la forma $${s}^{2} = 4p${l}$: multiplica ambos lados por $${k}$ para dejar $${s}^{2}$ solo.`,
            r`${eqTex(q)}`,
          ),
        ]
      : []),
    step(
      r`La variable que está al cuadrado es $${s}$, así que el eje de simetría es ${axisName(o)} y la ecuación tiene la forma $${s}^{2} = 4p${l}$. El vértice es el origen.`,
    ),
    step(
      r`Iguala el coeficiente de $${l}$ con $4p$ y despeja $p$.`,
      r`4p = ${k} \quad\Rightarrow\quad p = \frac{${k}}{4}${fmt.num(q.p) === r`\frac{${k}}{4}` ? '' : r` = ${fmt.num(q.p)}`}`,
      { prompt: r`¿Cuánto vale $p$?`, answer: ans.frac(q.p) },
    ),
    step(
      r`El foco está sobre el eje de simetría, a $|p|$ unidades del vértice. Como $p ${q.p.sign() > 0 ? '> 0' : '< 0'}$, la parábola abre ${opening(q)} y el foco está de ese lado.`,
      r`F = ${focusTex(q)}`,
    ),
    step(
      r`La directriz es la recta perpendicular al eje que está a la misma distancia del vértice, pero del lado contrario: $${l} = -p$.`,
      r`${directrixTex(q)}`,
    ),
  ];

  return {
    variant: 'elementos',
    statement: r`Una parábola con vértice en el origen tiene la ecuación $${given}$. Halla su foco y su directriz.`,
    answer: ans.multi([
      [r`Foco`, ans.tuple([...focus(q)])],
      [r`Directriz`, ans.eq(l, ex.num(q.p.neg()), 'explicit')],
    ]),
    answerLatex: r`F = ${focusTex(q)}, \quad ${directrixTex(q)}`,
    seconds: level === 3 ? 110 : 70,
    hints: [
      rewrite
        ? r`Despeja $${s}^{2}$ para llegar a la forma $${s}^{2} = 4p${l}$ y compara.`
        : r`Compara con $${s}^{2} = 4p${l}$: el número que multiplica a $${l}$ es $4p$.`,
      r`El foco es $${o === 'v' ? '(0, p)' : '(p, 0)'}$ y la directriz es $${l} = -p$.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: escribir la ecuación                                           */
/* -------------------------------------------------------------------------- */

type Mode = 'foco' | 'directriz' | 'punto';

function escribirEcuacion(rng: Rng, level: Level): Problem {
  const o: Orient = rng.pick(['v', 'h']);
  const s = sqv(o);
  const l = linv(o);
  const mode: Mode =
    level === 1 ? 'foco' : level === 2 ? rng.pick(['foco', 'directriz'] as Mode[]) : rng.pick(['punto', 'punto', 'foco', 'directriz'] as Mode[]);

  if (mode === 'punto') {
    // Punto (a, b) con a = coordenada de la variable al cuadrado, b = la de la variable lineal: a² = k·b.
    let a = 4, b = 2, k = 8;
    for (let i = 0; i < 300; i++) {
      a = rng.intNZ(-8, 8);
      b = rng.intNZ(-8, 8);
      if (Math.abs(b) === 1 || (a * a) % b !== 0) continue;
      k = (a * a) / b;
      if (Math.abs(k) > 16 || Math.abs(k) === 1) continue;
      if (k % 4 === 0 && rng.bool(0.5)) continue; // favorece p fraccionario
      break;
    }
    const q = mk(o, k);
    const [x0, y0] = o === 'v' ? [a, b] : [b, a];
    const sq = a; // coordenada de la variable al cuadrado
    const li = b; // coordenada de la variable lineal
    return {
      variant: 'escribir-ecuacion',
      statement: r`Una parábola tiene su vértice en el origen, su eje de simetría es ${axisName(o)} y pasa por el punto $${fmt.point(x0, y0)}$. Escribe su ecuación.`,
      answer: eqAns(q),
      answerLatex: eqTex(q),
      seconds: 110,
      hints: [
        r`Con el vértice en el origen y eje de simetría ${axisName(o)}, la ecuación tiene la forma $${s}^{2} = 4p${l}$.`,
        r`Sustituye las coordenadas del punto en esa forma: la única incógnita es $4p$.`,
      ],
      solution: [
        step(r`El vértice está en el origen y el eje de simetría es ${axisName(o)}, así que la ecuación tiene la forma $${s}^{2} = 4p${l}$.`),
        step(
          r`El punto $${fmt.point(x0, y0)}$ está en la parábola, así que sus coordenadas cumplen la ecuación. Sustitúyelas.`,
          r`${fmt.paren(sq)}^{2} = 4p \cdot ${fmt.paren(li)}`,
        ),
        step(
          r`Despeja $4p$: divide ambos lados entre $${li}$.`,
          r`4p = \frac{${sq * sq}}{${li}} = ${k}`,
          { prompt: r`¿Cuánto vale $4p$?`, answer: ans.num(k) },
        ),
        step(r`Sustituye $4p = ${k}$ en la forma de la ecuación.`, eqTex(q)),
      ],
    };
  }

  // Foco o directriz dados (p entero o con medios).
  const q = mk(o, pickK(rng, level));
  const [fx, fy] = focus(q);
  const given =
    mode === 'foco'
      ? r`foco $F${fmt.point(fx, fy)}$`
      : r`directriz $${directrixTex(q)}$`;
  const readP =
    mode === 'foco'
      ? r`El foco $${fmt.point(fx, fy)}$ está sobre ${axisName(o)}: el eje de simetría es ${axisName(o)}, así que la ecuación tiene la forma $${s}^{2} = 4p${l}$. En esa forma el foco es $${o === 'v' ? '(0, p)' : '(p, 0)'}$, de modo que $p$ es la coordenada del foco que no es cero.`
      : r`La directriz $${directrixTex(q)}$ es una recta ${o === 'v' ? 'horizontal, así que el eje de simetría es vertical (el eje $y$)' : 'vertical, así que el eje de simetría es horizontal (el eje $x$)'} y la ecuación tiene la forma $${s}^{2} = 4p${l}$. En esa forma la directriz es $${l} = -p$, de modo que $p$ es el opuesto del número de la directriz.`;
  const pMath = mode === 'foco' ? r`p = ${fmt.num(q.p)}` : r`-p = ${fmt.num(q.p.neg())} \quad\Rightarrow\quad p = ${fmt.num(q.p)}`;

  return {
    variant: 'escribir-ecuacion',
    statement: r`Escribe la ecuación de la parábola con vértice en el origen y ${given}.`,
    answer: eqAns(q),
    answerLatex: eqTex(q),
    seconds: level === 1 ? 55 : 80,
    hints: [
      mode === 'foco'
        ? r`Fíjate en qué eje está el foco: eso decide si la ecuación es $x^2 = 4py$ o $y^2 = 4px$.`
        : r`La directriz es perpendicular al eje de simetría: ¿qué ecuación de directriz tienes, $x = c$ o $y = c$?`,
      r`${mode === 'foco' ? 'El foco' : 'La directriz'} te da $p$; después calcula $4p$ y sustituye.`,
    ],
    solution: [
      step(readP, pMath, { prompt: r`¿Cuánto vale $p$?`, answer: ans.frac(q.p) }),
      step(
        r`Calcula $4p$.`,
        r`4p = 4 \cdot ${fmt.paren(q.p)} = ${q.k}`,
        { prompt: r`¿Cuánto vale $4p$?`, answer: ans.num(q.k) },
      ),
      step(r`Sustituye en $${s}^{2} = 4p${l}$.`, eqTex(q)),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: ecuación a partir de la gráfica                                */
/* -------------------------------------------------------------------------- */

function desdeGrafica(rng: Rng, level: Level): Problem {
  const o: Orient = rng.pick(['v', 'h']);
  const s = sqv(o);
  const l = linv(o);
  const base = { x: [-8, 8] as [number, number], y: [-8, 8] as [number, number], equalAspect: true };

  if (level === 3) {
    // Un punto de la cuadrícula sobre la parábola: a² = k·b.
    let a = 2, b = 2, k = 2;
    for (let i = 0; i < 400; i++) {
      a = rng.intNZ(-8, 8);
      b = rng.intNZ(-8, 8);
      if (Math.abs(b) === 1 || (a * a) % b !== 0) continue;
      k = (a * a) / b;
      if (Math.abs(k) > 12 || Math.abs(k) === 1) continue;
      break;
    }
    const q = mk(o, k);
    const [x0, y0] = o === 'v' ? [a, b] : [b, a];
    return {
      variant: 'desde-grafica',
      statement: r`La figura muestra una parábola con vértice en el origen y uno de sus puntos. Cada cuadro mide una unidad. Escribe su ecuación.`,
      figure: graph({
        ...base,
        implicit: [{ expr: curve(q), color: 'azul' }],
        points: [{ x: x0, y: y0, color: 'rojo', label: fmt.point(x0, y0) }],
        alt: `Una parábola azul con vértice en el origen que abre ${opening(q)}, con un punto rojo marcado sobre ella en una intersección de la cuadrícula.`,
      }),
      answer: eqAns(q),
      answerLatex: eqTex(q),
      seconds: 110,
      hints: [
        r`La parábola abre ${opening(q)}: su eje de simetría es ${axisName(o)}, así que la ecuación es $${s}^{2} = 4p${l}$.`,
        r`Sustituye las coordenadas del punto marcado y despeja $4p$.`,
      ],
      solution: [
        step(r`La parábola tiene su vértice en el origen y abre ${opening(q)}, así que su eje de simetría es ${axisName(o)} y la ecuación tiene la forma $${s}^{2} = 4p${l}$.`),
        step(
          r`Lee el punto marcado, $${fmt.point(x0, y0)}$, y sustitúyelo en la ecuación.`,
          r`${fmt.paren(a)}^{2} = 4p \cdot ${fmt.paren(b)}`,
        ),
        step(
          r`Despeja $4p$.`,
          r`4p = \frac{${a * a}}{${b}} = ${k}`,
          { prompt: r`¿Cuánto vale $4p$?`, answer: ans.num(k) },
        ),
        step(r`Escribe la ecuación.`, eqTex(q)),
      ],
    };
  }

  // Niveles 1 y 2: foco y/o directriz sobre la cuadrícula (p entero).
  const pAbs = rng.int(1, level === 1 ? 4 : 5);
  const k = 4 * pAbs * (level === 1 ? 1 : rng.sign());
  const q = mk(o, k);
  const [fx, fy] = focus(q);
  const dirLine = (labelled: boolean) =>
    o === 'v'
      ? { hlines: [{ at: -q.p.toNumber(), color: 'verde' as const, dashed: true, label: labelled ? directrixTex(q) : undefined }] }
      : { vlines: [{ at: -q.p.toNumber(), color: 'verde' as const, dashed: true, label: labelled ? directrixTex(q) : undefined }] };
  // Nivel 1: foco con coordenadas y directriz. Nivel 2: solo el foco, o solo la directriz, sin rótulos.
  const shows: 'ambos' | 'foco' | 'directriz' = level === 1 ? 'ambos' : rng.pick(['foco', 'directriz'] as const);
  const fig = graph({
    ...base,
    implicit: [{ expr: curve(q), color: 'azul' }],
    ...(shows !== 'directriz'
      ? { points: [{ x: fx.toNumber(), y: fy.toNumber(), color: 'rojo' as const, label: level === 1 ? `F${focusTex(q)}` : undefined }] }
      : {}),
    ...(shows !== 'foco' ? dirLine(level === 1) : {}),
    alt:
      shows === 'ambos'
        ? `Una parábola azul con vértice en el origen que abre ${opening(q)}, con su foco marcado con un punto rojo rotulado con sus coordenadas y su directriz como una recta verde punteada.`
        : shows === 'foco'
          ? `Una parábola azul con vértice en el origen que abre ${opening(q)}, con su foco marcado con un punto rojo en una intersección de la cuadrícula.`
          : `Una parábola azul con vértice en el origen que abre ${opening(q)}, con su directriz dibujada como una recta verde punteada.`,
  });
  const fromFocus = shows !== 'directriz';

  return {
    variant: 'desde-grafica',
    statement: r`La figura muestra una parábola con vértice en el origen y ${shows === 'ambos' ? 'su foco y su directriz' : fromFocus ? 'su foco' : 'su directriz'}. Cada cuadro mide una unidad. Escribe la ecuación de la parábola.`,
    figure: fig,
    answer: eqAns(q),
    answerLatex: eqTex(q),
    seconds: 75,
    hints: [
      r`La parábola abre ${opening(q)}: su eje de simetría es ${axisName(o)}, así que la ecuación es $${s}^{2} = 4p${l}$.`,
      fromFocus
        ? r`Lee la coordenada del foco que no es cero: ese número es $p$ (con su signo).`
        : r`Lee en qué número cruza la directriz al eje: ese número es $-p$.`,
    ],
    solution: [
      step(r`La parábola tiene su vértice en el origen y abre ${opening(q)}, así que su eje de simetría es ${axisName(o)} y la ecuación tiene la forma $${s}^{2} = 4p${l}$.`),
      step(
        fromFocus
          ? r`Lee el foco en la cuadrícula: $F = ${focusTex(q)}$. En esta forma el foco es $${o === 'v' ? '(0, p)' : '(p, 0)'}$, así que $p$ es la coordenada que no es cero.`
          : r`Lee la directriz en la cuadrícula: $${directrixTex(q)}$. En esta forma la directriz es $${l} = -p$, así que $p$ es su opuesto.`,
        r`p = ${fmt.num(q.p)}`,
        { prompt: r`¿Cuánto vale $p$?`, answer: ans.num(q.p.toNumber()) },
      ),
      step(r`Calcula $4p$ y sustituye en la ecuación.`, r`4p = ${k} \quad\Rightarrow\quad ${eqTex(q)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'conicas/parabolas',

  lesson: {
    intro: r`Una **parábola** es el conjunto de puntos que están a la misma distancia de un punto fijo, el **foco**, y de una recta fija, la **directriz**. Con el vértice en el origen su ecuación es $x^2 = 4py$ o $y^2 = 4px$, y el número $p$ te dice dónde quedan el foco y la directriz. Por eso las antenas parabólicas concentran la señal en un solo punto y los faros de un auto la proyectan en haz paralelo.`,

    visual: {
      text: r`La \azul{curva azul} es la parábola $\azul{x^2 = 8y}$ y su vértice es el origen. El \rojo{punto rojo} es el foco $\rojo{F(0, 2)}$ y la \verde{recta verde} es la directriz $\verde{y = -2}$: los dos están a $p = 2$ unidades del vértice, uno a cada lado.

Mira los dos segmentos \naranja{naranjas}: unen el punto $P(4, 2)$ de la parábola con el foco y con la directriz. Miden lo mismo, \naranja{4} y \naranja{4}. Eso define a la parábola: **cada uno de sus puntos está a igual distancia del foco que de la directriz**.

En la segunda figura compara las cuatro orientaciones. La parábola siempre abre hacia el lado donde está el foco: si $p > 0$, hacia arriba o hacia la derecha; si $p < 0$, hacia abajo o hacia la izquierda.`,
      figures: [
        {
          figure: graph({
            x: [-8, 8],
            y: [-4, 8],
            equalAspect: true,
            implicit: [{ expr: 'x^2 - 8y', color: 'azul' }],
            hlines: [{ at: -2, color: 'verde', dashed: true, label: r`y = -2` }],
            segments: [
              { from: [4, 2], to: [0, 2], color: 'naranja', label: r`4` },
              { from: [4, 2], to: [4, -2], color: 'naranja', label: r`4` },
            ],
            points: [
              { x: 0, y: 2, color: 'rojo', label: r`F(0, 2)` },
              { x: 4, y: 2, color: 'morado', label: r`P(4, 2)` },
              { x: 0, y: 0, color: 'gris', label: r`V` },
            ],
            alt: `Una parábola azul que abre hacia arriba con vértice en el origen. Su foco, un punto rojo, está en cero coma dos y su directriz es la recta verde punteada de ecuación y igual a menos dos. Dos segmentos naranjas de longitud cuatro unen un punto de la parábola con el foco y con la directriz.`,
          }),
          caption: r`$x^2 = 4py$ con $p = 2$: el punto $P$ está a \naranja{4} del \rojo{foco} y a \naranja{4} de la \verde{directriz}.`,
        },
        {
          figure: graph({
            x: [-6, 6],
            y: [-6, 6],
            equalAspect: true,
            implicit: [
              { expr: 'x^2 - 4y', color: 'azul', label: r`x^2 = 4y` },
              { expr: 'x^2 + 4y', color: 'rojo', label: r`x^2 = -4y` },
              { expr: 'y^2 - 4x', color: 'verde', label: r`y^2 = 4x` },
              { expr: 'y^2 + 4x', color: 'naranja', label: r`y^2 = -4x` },
            ],
            alt: `Cuatro parábolas con vértice en el origen: una azul que abre hacia arriba, una roja hacia abajo, una verde hacia la derecha y una naranja hacia la izquierda.`,
          }),
          caption: r`Si la variable al cuadrado es $x$, abre hacia arriba o abajo; si es $y$, hacia la derecha o izquierda.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en una antena parabólica. La señal llega, rebota en la curva y se junta en un solo punto: el foco. Esa es la gran idea de la parábola. ' +
        'Se define con un punto, el foco, y una recta, la directriz: cada punto de la parábola está igual de lejos de los dos. ' +
        'Cuando el vértice está en el origen, la ecuación es equis al cuadrado igual a cuatro pe ye, si abre hacia arriba o hacia abajo. ' +
        'Y es ye al cuadrado igual a cuatro pe equis, si abre hacia la derecha o hacia la izquierda. ' +
        'El número pe es la distancia del vértice al foco, y la directriz queda a pe unidades del lado contrario. ' +
        'Si pe es positivo, abre hacia arriba o hacia la derecha; si es negativo, hacia abajo o hacia la izquierda. ' +
        'Para encontrar pe, divide entre cuatro el número que acompaña a la otra variable. ' +
        'Por ejemplo, equis al cuadrado igual a doce ye: pe vale tres, el foco está tres unidades arriba del origen y la directriz tres abajo.',
      mnemonic: 'El número que acompaña a la variable lineal es cuatro pe: divídelo entre cuatro y tendrás la distancia al foco.',
      selfTalk: '¿Cómo le explicarías a alguien, sin usar fórmulas, por qué el foco de una parábola que abre hacia arriba queda arriba del vértice y la directriz abajo?',
    },

    reading: {
      text: r`**Definición.** Una parábola es el conjunto de puntos del plano que equidistan de un punto fijo $F$ (el **foco**) y de una recta fija $d$ (la **directriz**) que no pasa por $F$. El punto de la parábola más cercano a la directriz es el **vértice**, que queda a la mitad entre el foco y la directriz; la recta que pasa por el foco y es perpendicular a la directriz es el **eje de simetría**.

Con el vértice en el origen y $p \neq 0$ la distancia dirigida del vértice al foco:

- Eje de simetría vertical: $x^2 = 4py$, foco $F(0, p)$, directriz $y = -p$. Abre hacia arriba si $p > 0$ y hacia abajo si $p < 0$.
- Eje de simetría horizontal: $y^2 = 4px$, foco $F(p, 0)$, directriz $x = -p$. Abre hacia la derecha si $p > 0$ y hacia la izquierda si $p < 0$.

**Procedimiento.**

1. Identifica qué variable está al cuadrado: $x^2$ indica eje vertical y $y^2$ indica eje horizontal.
2. Iguala el coeficiente de la variable lineal con $4p$ y despeja $p$ (con su signo).
3. El foco está sobre el eje de simetría, a $p$ unidades del origen. La directriz es la recta perpendicular al eje que pasa por $-p$.
4. Para escribir la ecuación a partir de un dato (foco, directriz o un punto), decide la orientación, halla $p$ y sustituye en $x^2 = 4py$ o $y^2 = 4px$.

**Notas.**

- Si la ecuación viene como $y = ax^2$ con $a \neq 0$, equivale a $x^2 = \frac{1}{a}\,y$, de modo que $4p = \frac{1}{a}$.
- La cuerda que pasa por el foco y es perpendicular al eje de simetría (el *ancho focal*) mide $|4p|$. Sus extremos son $(\pm 2p,\ p)$ en el caso vertical y $(p,\ \pm 2p)$ en el horizontal; sirven para dibujar la curva.
- Cuanto mayor es $|p|$, más abierta es la parábola.`,
      terms: [
        { term: 'Foco', def: r`Punto fijo de la parábola, sobre el eje de simetría, a $|p|$ unidades del vértice.` },
        { term: 'Directriz', def: r`Recta fija perpendicular al eje de simetría, a $|p|$ unidades del vértice y del lado contrario al foco.` },
        { term: 'Vértice', def: r`Punto de la parábola que está en el eje de simetría; en este tema es el origen.` },
        { term: 'Eje de simetría', def: r`Recta que pasa por el foco y el vértice; divide la parábola en dos mitades iguales.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $p$ y observa cómo se mueven el foco rojo, la directriz verde y la parábola azul. Antes de cada movimiento, **predice** qué va a pasar. Luego: 1) pon $p$ en $1.5$ y anota la ordenada del foco y la ecuación de la directriz; 2) lleva $p$ a valores negativos: ¿hacia dónde abre ahora la parábola y de qué lado quedan el foco y la directriz?; 3) compara el ancho en el foco (el segmento naranja) para $p = 0.5$ y $p = 4.5$: ¿qué relación ves con $|4p|$? Después, en papel, dibuja $y^2 = 8x$: calcula $p$, marca el foco y la directriz, y ubica los dos puntos a $2p$ del foco, arriba y abajo. ¿Qué cambió respecto a $x^2 = 8y$?`,
      explore: {
        params: [{ name: 'p', label: 'p', min: -4.5, max: 4.5, step: 1, value: 1.5 }],
        graph: graph({
          x: [-10, 10],
          y: [-7, 7],
          equalAspect: true,
          implicit: [{ expr: 'x^2 - 4*p*y', color: 'azul' }],
          hlines: [{ at: '-p', color: 'verde', dashed: true }],
          segments: [{ from: ['-2*p', 'p'], to: ['2*p', 'p'], color: 'naranja' }],
          points: [
            { x: 0, y: 'p', color: 'rojo', label: r`F` },
            { x: 0, y: 0, color: 'gris' },
          ],
          alt: `Parábola azul con vértice en el origen y ecuación x al cuadrado igual a cuatro p y. Un punto rojo marca el foco, una recta verde punteada es la directriz y un segmento naranja horizontal pasa por el foco y une dos puntos de la parábola.`,
        }),
        readouts: [
          { label: r`Ordenada del foco $p$`, expr: 'p', decimals: 1 },
          { label: r`Directriz $y =$`, expr: '-p', decimals: 1 },
          { label: r`Ancho en el foco $|4p|$`, expr: 'abs(4*p)', decimals: 1 },
        ],
        prompt: r`El \rojo{foco} está en $(0, p)$ y la \verde{directriz} es $y = -p$. El segmento \naranja{naranja} es el ancho de la parábola a la altura del foco.`,
      },
    },

    formulas: [
      r`x^{2} = 4py \qquad F(0, p) \qquad y = -p`,
      r`y^{2} = 4px \qquad F(p, 0) \qquad x = -p`,
      r`p = \frac{\text{coeficiente de la variable lineal}}{4}`,
    ],

    mistakes: [
      {
        wrong: r`En $x^2 = 12y$: foco $(0, 12)$`,
        right: r`$4p = 12 \Rightarrow p = 3$, foco $(0, 3)$`,
        why: r`El número que acompaña a $y$ es $4p$, no $p$. Divídelo entre $4$ antes de ubicar el foco.`,
      },
      {
        wrong: r`En $y^2 = 8x$: foco $(0, 2)$`,
        right: r`foco $(2, 0)$`,
        why: r`El foco queda sobre el eje de simetría. Si $y$ está al cuadrado, la parábola abre a los lados y el foco está en el eje $x$; la coordenada $p$ va primero.`,
      },
      {
        wrong: r`En $x^2 = 8y$: directriz $y = 2$`,
        right: r`directriz $y = -2$`,
        why: r`La directriz está del lado contrario al foco: si el foco es $(0, p)$, la directriz es $y = -p$. Un dibujo rápido evita el error.`,
      },
    ],

    realWorld: r`Las antenas parabólicas y los espejos de los telescopios reflectores concentran todo lo que llega paralelo al eje en el foco; los faros de un auto hacen lo inverso. También la trayectoria de un balón lanzado (sin considerar el aire) es una parábola.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'escribir-ecuacion':
        return escribirEcuacion(rng, level);
      case 'desde-grafica':
        return desdeGrafica(rng, level);
      default:
        return elementos(rng, level);
    }
  },
});

