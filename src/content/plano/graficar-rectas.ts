/**
 * Graficar rectas: con la pendiente y la intersección, con un punto y la pendiente,
 * con las intersecciones con los ejes, y reconocer la gráfica de una ecuación.
 */
import { defineTopic, r, ans, step, fmt, graph, Frac, gcd } from '@/content/kit';
import type { Figure, Level, Problem, Rng, SolutionStep } from '@/core/types';
import { WIN6, generalForm, lineExpr, lineTex, randomSlope } from './_plano';

const VARIANTS = ['pendiente-interseccion', 'punto-pendiente', 'intersecciones', 'reconocer'] as const;
type Variant = (typeof VARIANTS)[number];

const inWin = (x: number, y: number): boolean => x >= WIN6.x[0] && x <= WIN6.x[1] && y >= WIN6.y[0] && y <= WIN6.y[1];

/** Segundo punto de la cuadrícula «subiendo p, avanzando q» desde (x0, y0): a la derecha si cabe, si no a la izquierda. */
function second(x0: number, y0: number, m: Frac): [number, number] | null {
  const p = m.n;
  const q = m.d;
  if (inWin(x0 + q, y0 + p)) return [x0 + q, y0 + p];
  if (inWin(x0 - q, y0 - p)) return [x0 - q, y0 - p];
  return null;
}

/** Figura de una recta con dos puntos marcados. */
function lineFigure(m: Frac, b: Frac, pts: [number, number][], alt: string): Figure {
  return graph({
    x: WIN6.x,
    y: WIN6.y,
    equalAspect: true,
    fns: [{ expr: lineExpr(m, b), color: 'azul' }],
    points: pts.map(([x, y]) => ({ x, y, color: 'rojo' as const, label: fmt.point(x, y) })),
    alt,
  });
}

/** «sube p / baja p» y «avanza q» para el movimiento de pendiente m. */
function riseRun(m: Frac, backwards: boolean): string {
  const up = m.n > 0 !== backwards;
  const rise = Math.abs(m.n);
  const run = m.d;
  const dir = backwards ? 'a la izquierda' : 'a la derecha';
  return `${up ? 'sube' : 'baja'} $${rise}$ y avanza $${run}$ ${dir}`;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: y = mx + b                                                     */
/* -------------------------------------------------------------------------- */

function pendienteInterseccion(rng: Rng, level: Level): Problem {
  let m = Frac.of(2);
  let b = Frac.of(1);
  let pt: [number, number] = [1, 3];
  for (let i = 0; i < 300; i++) {
    if (level === 1) {
      m = Frac.of(rng.intNZ(-3, 3));
      b = Frac.of(rng.intNZ(-4, 4));
    } else if (level === 2) {
      m = randomSlope(rng, 4, 3);
      if (m.isInt()) continue;
      b = Frac.of(rng.intNZ(-4, 4));
    } else {
      m = randomSlope(rng, 5, 4);
      if (m.isInt()) continue;
      b = Frac.of(rng.int(-5, 5));
    }
    const s = second(0, b.toNumber(), m);
    if (!s) continue;
    pt = s;
    break;
  }
  const bn = b.toNumber();
  const back = pt[0] < 0;
  const alt = `Recta azul que pasa por los puntos rojos ${fmt.point(0, bn)} y ${fmt.point(pt[0], pt[1])}.`;

  return {
    variant: 'pendiente-interseccion',
    statement: r`Traza la gráfica de $${lineTex(m, b)}$. Marca dos puntos de la recta en la cuadrícula.`,
    answer: ans.plotLine(lineExpr(m, b), { x: WIN6.x, y: WIN6.y }),
    seconds: 60,
    hints: [
      r`En $y = mx + b$, el valor de $b$ te da el punto donde la recta cruza el eje $y$: $(0, b)$.`,
      r`Desde ese punto usa la pendiente como «cambio vertical sobre cambio horizontal» para encontrar otro punto.`,
    ],
    solution: [
      step(
        r`Compara con $y = mx + b$: la pendiente es $m = ${fmt.num(m)}$ y la intersección con el eje $y$ es $b = ${fmt.num(b)}$. El primer punto es $(0, ${fmt.num(b)})$.`,
        undefined,
        { prompt: r`¿Cuáles son las coordenadas de la intersección con el eje $y$?`, answer: ans.tuple([0, b]) },
      ),
      step(
        r`Usa la pendiente $m = ${fmt.num(m)}$ (cambio vertical entre cambio horizontal) para llegar a otro punto: desde $(0, ${fmt.num(b)})$, ${riseRun(m, back)}${back ? ' (hacia la derecha te saldrías de la cuadrícula, así que ve hacia la izquierda e invierte el cambio vertical)' : ''}.`,
        r`(0, ${fmt.num(b)}) \;\longrightarrow\; ${fmt.point(pt[0], pt[1])}`,
        { prompt: r`¿Cuáles son las coordenadas del segundo punto?`, answer: ans.tuple(pt) },
      ),
      step(r`Marca los dos puntos y traza la recta que pasa por ellos.`, undefined, undefined, lineFigure(m, b, [[0, bn], pt], alt)),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: un punto y la pendiente                                        */
/* -------------------------------------------------------------------------- */

function puntoPendiente(rng: Rng, level: Level): Problem {
  let m = Frac.of(2);
  let x1 = 1;
  let y1 = 1;
  let pt: [number, number] = [2, 3];
  for (let i = 0; i < 300; i++) {
    if (level === 1) m = Frac.of(rng.intNZ(-3, 3));
    else if (level === 2) {
      m = randomSlope(rng, 4, 3);
      if (m.isInt()) continue;
    } else {
      m = randomSlope(rng, 5, 4);
      if (m.isInt()) continue;
    }
    x1 = rng.int(-5, 5);
    y1 = rng.int(-5, 5);
    // Nivel 3: el punto está cerca de un borde y hay que avanzar hacia la izquierda.
    if (level === 3 && x1 + m.d <= WIN6.x[1] && y1 + m.n >= WIN6.y[0] && y1 + m.n <= WIN6.y[1]) continue;
    const s = second(x1, y1, m);
    if (!s) continue;
    pt = s;
    break;
  }
  const b = m.mul(-x1).add(y1);
  const back = pt[0] < x1;
  const alt = `Recta azul que pasa por los puntos rojos ${fmt.point(x1, y1)} y ${fmt.point(pt[0], pt[1])}.`;

  return {
    variant: 'punto-pendiente',
    statement: r`Traza la recta que pasa por el punto $${fmt.point(x1, y1)}$ y tiene pendiente $m = ${fmt.num(m)}$. Marca dos puntos de la recta en la cuadrícula.`,
    answer: ans.plotLine(lineExpr(m, b), { x: WIN6.x, y: WIN6.y }),
    seconds: 70,
    hints: [
      r`Empieza marcando el punto dado: la recta pasa por él.`,
      r`La pendiente es «cambio vertical sobre cambio horizontal»: el numerador es cuánto subes (o bajas, si es negativo) y el denominador cuánto avanzas hacia la derecha.`,
    ],
    solution: [
      step(r`Marca el punto dado $${fmt.point(x1, y1)}$: es el primer punto de la recta.`),
      step(
        r`La pendiente es $m = ${fmt.num(m)}$ (cambio vertical entre cambio horizontal). Desde el punto dado, ${riseRun(m, back)}${back ? ' (hacia la derecha te saldrías de la cuadrícula, así que ve hacia la izquierda e invierte el cambio vertical)' : ''}.`,
        r`${fmt.point(x1, y1)} \;\longrightarrow\; ${fmt.point(pt[0], pt[1])}`,
        { prompt: r`¿Cuáles son las coordenadas del segundo punto?`, answer: ans.tuple(pt) },
      ),
      step(r`Marca el segundo punto y traza la recta que pasa por ambos.`, undefined, undefined, lineFigure(m, b, [[x1, y1], pt], alt)),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: intersecciones con los ejes                                    */
/* -------------------------------------------------------------------------- */

function intersecciones(rng: Rng, level: Level): Problem {
  let p = 3;
  let q = 2;
  for (let i = 0; i < 200; i++) {
    if (level === 1) {
      p = rng.int(1, 6);
      q = rng.int(1, 6);
    } else {
      p = rng.intNZ(-6, 6);
      q = rng.intNZ(-6, 6);
    }
    if (p === q && level !== 1) continue;
    if (level === 3 && (Math.abs(p) < 2 || Math.abs(q) < 2 || p * q > 0)) continue;
    break;
  }
  // x/p + y/q = 1  →  q x + p y = p q
  const g = gcd(Math.abs(p), Math.abs(q));
  let A = q / g;
  let B = p / g;
  let C = (p * q) / g;
  if (A < 0) {
    A = -A;
    B = -B;
    C = -C;
  }
  const eq = level === 3 ? r`${fmt.terms([[A, 'x'], [B, 'y'], [-C, '']])} = 0` : r`${fmt.terms([[A, 'x'], [B, 'y']])} = ${C}`;
  const m = Frac.of(-A, B);
  const b = Frac.of(C, B);
  const alt = `Recta azul que cruza el eje x en ${p} y el eje y en ${q}, con puntos rojos en esas intersecciones.`;

  return {
    variant: 'intersecciones',
    statement: r`Traza la gráfica de $${eq}$ usando sus intersecciones con los ejes. Marca esos dos puntos en la cuadrícula.`,
    answer: ans.plotLine(lineExpr(m, b), { x: WIN6.x, y: WIN6.y }),
    seconds: 80,
    hints: [
      r`Para la intersección con el eje $x$ haz $y = 0$; para la intersección con el eje $y$ haz $x = 0$.`,
      r`Dos puntos bastan para trazar una recta: marca las dos intersecciones y únelas.`,
    ],
    solution: [
      step(
        r`Intersección con el eje $x$: haz $y = 0$ y despeja $x$.`,
        A === 1 ? r`x = ${C}` : r`${fmt.coef(A, 'x')} = ${C} \quad\Rightarrow\quad x = ${p}`,
        { prompt: r`¿En qué valor de $x$ cruza la recta el eje $x$?`, answer: ans.num(p) },
      ),
      step(
        r`Intersección con el eje $y$: haz $x = 0$ y despeja $y$.`,
        B === 1 ? r`y = ${C}` : r`${fmt.coef(B, 'y')} = ${C} \quad\Rightarrow\quad y = ${q}`,
        { prompt: r`¿En qué valor de $y$ cruza la recta el eje $y$?`, answer: ans.num(q) },
      ),
      step(r`Marca los puntos $${fmt.point(p, 0)}$ y $${fmt.point(0, q)}$ y traza la recta que pasa por ellos.`, undefined, undefined, lineFigure(m, b, [[p, 0], [0, q]], alt)),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: reconocer la gráfica                                           */
/* -------------------------------------------------------------------------- */

function reconocer(rng: Rng, level: Level): Problem {
  let m = Frac.of(2);
  let b = Frac.of(1);
  for (let i = 0; i < 200; i++) {
    if (level === 1) m = Frac.of(rng.intNZ(-3, 3));
    else m = randomSlope(rng, level === 2 ? 3 : 4, level === 2 ? 2 : 3);
    b = Frac.of(rng.intNZ(-4, 4));
    // Que todas las rectas candidatas crucen visiblemente la ventana.
    if (level === 2 && m.isInt()) continue;
    if (Math.abs(m.toNumber()) > 3 || Math.abs(m.toNumber()) < 0.3) continue;
    break;
  }
  const mk = (mm: Frac, bb: Frac): Figure =>
    graph({
      x: WIN6.x,
      y: WIN6.y,
      equalAspect: true,
      fns: [{ expr: lineExpr(mm, bb), color: 'azul' }],
      alt: `Recta que ${mm.sign() > 0 ? 'sube' : 'baja'} de izquierda a derecha y cruza el eje y ${bb.sign() > 0 ? 'por encima' : 'por debajo'} del origen.`,
    });
  const options = [mk(m, b), mk(m.neg(), b), mk(m, b.neg()), mk(m.neg(), b.neg())].map((figure) => ({ figure }));

  const g = generalForm(m, b);
  const given =
    level === 3
      ? r`${fmt.terms([[g.A, 'x'], [g.B, 'y']])} = ${-g.C}`
      : lineTex(m, b);
  const slopeWord = m.sign() > 0 ? 'positiva: la recta sube de izquierda a derecha' : 'negativa: la recta baja de izquierda a derecha';
  const interWord = b.sign() > 0 ? 'positiva: la recta cruza el eje $y$ por encima del origen' : 'negativa: la recta cruza el eje $y$ por debajo del origen';

  const steps: SolutionStep[] = [];
  if (level === 3) {
    steps.push(
      step(
        r`Despeja $y$ para ver la pendiente y la intersección.`,
        r`${lineTex(m, b)}`,
        { prompt: r`¿Cuál es la pendiente $m$?`, answer: ans.frac(m) },
      ),
    );
  }
  steps.push(
    step(r`La intersección con el eje $y$ es $b = ${fmt.num(b)}$, ${interWord}. Descarta las gráficas que cruzan el eje $y$ al otro lado del origen.`),
    step(r`La pendiente es $m = ${fmt.num(m)}$, ${slopeWord}. Descarta también las gráficas con la inclinación contraria.`),
    step(r`Solo queda una gráfica que cumple las dos condiciones; compruébala con un punto: $(0, ${fmt.num(b)})$ está en la recta.`),
  );

  return {
    variant: 'reconocer',
    statement: r`¿Cuál de las siguientes gráficas corresponde a la recta $${given}$?`,
    answer: ans.choice(options, 0),
    seconds: 45,
    hints: [
      r`Fíjate primero en dónde cruza la recta el eje $y$ y luego en si sube o baja de izquierda a derecha.`,
      level === 3 ? r`Despeja $y$ para leer la pendiente y la intersección. Cuidado con el signo de la pendiente.` : r`El signo de $b$ dice si cruza el eje $y$ arriba o abajo del origen; el signo de $m$ dice si sube o baja.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'plano/graficar-rectas',

  lesson: {
    intro: r`Dos puntos determinan una recta, así que graficarla es encontrar dos puntos y unirlos con una regla. Con $y = mx + b$ el primer punto es la intersección $(0, b)$ y el segundo sale de leer la pendiente como «sube tanto, avanza tanto». Con una ecuación como $Ax + By = C$ lo más rápido suele ser usar las intersecciones con los ejes.`,

    visual: {
      text: r`En la primera figura la recta es $y = \verde{\tfrac{3}{2}}x - 2$. Empieza en el punto \rojo{(0, -2)}, la intersección con el eje $y$. La pendiente $\frac{3}{2}$ se lee así: avanza \naranja{2} a la derecha y sube \verde{3}. Repite el mismo paso para encontrar más puntos.

La segunda figura usa $2x + 3y = 6$: haciendo $y = 0$ resulta $x = 3$, y haciendo $x = 0$ resulta $y = 2$. Los dos puntos \rojo{rojos} son las intersecciones y bastan para trazar la recta.

En la tercera, la pendiente es negativa, $-\frac{2}{3}$: avanza \naranja{3} y **baja** \verde{2}.`,
      figures: [
        {
          figure: graph({
            x: [-2, 7],
            y: [-4, 6],
            equalAspect: true,
            fns: [{ expr: '(3/2)x - 2', color: 'azul' }],
            segments: [
              { from: [0, -2], to: [2, -2], color: 'naranja', label: r`2` },
              { from: [2, -2], to: [2, 1], color: 'verde', label: r`3` },
              { from: [2, 1], to: [4, 1], color: 'naranja', label: r`2` },
              { from: [4, 1], to: [4, 4], color: 'verde', label: r`3` },
            ],
            points: [
              { x: 0, y: -2, color: 'rojo', label: r`(0, -2)` },
              { x: 2, y: 1, color: 'rojo' },
              { x: 4, y: 4, color: 'rojo' },
            ],
            alt: `Recta azul que cruza el eje y en menos dos. Desde cada punto rojo, un escalón con avance dos en naranja y subida tres en verde lleva al siguiente punto: cero coma menos dos, dos coma uno y cuatro coma cuatro.`,
          }),
          caption: r`Desde $(0, -2)$: avanza \naranja{2}, sube \verde{3}; repite para más puntos.`,
        },
        {
          figure: graph({
            x: [-2, 6],
            y: [-2, 4],
            equalAspect: true,
            fns: [{ expr: '-(2/3)x + 2', color: 'azul' }],
            points: [
              { x: 3, y: 0, color: 'rojo', label: r`(3, 0)` },
              { x: 0, y: 2, color: 'rojo', label: r`(0, 2)` },
            ],
            alt: `Recta azul que baja de izquierda a derecha y cruza el eje x en tres y el eje y en dos, con puntos rojos en las dos intersecciones.`,
          }),
          caption: r`$2x + 3y = 6$: las intersecciones $(3, 0)$ y $(0, 2)$ bastan para trazar la recta.`,
        },
        {
          figure: graph({
            x: [-2, 8],
            y: [-3, 5],
            equalAspect: true,
            fns: [{ expr: '-(2/3)x + 3', color: 'azul' }],
            segments: [
              { from: [0, 3], to: [3, 3], color: 'naranja', label: r`3` },
              { from: [3, 3], to: [3, 1], color: 'verde', label: r`-2` },
            ],
            points: [
              { x: 0, y: 3, color: 'rojo', label: r`(0, 3)` },
              { x: 3, y: 1, color: 'rojo', label: r`(3, 1)` },
            ],
            alt: `Recta azul que baja de izquierda a derecha, con pendiente menos dos tercios, que pasa por cero coma tres y tres coma uno. El avance de tres es naranja y la bajada de dos es verde.`,
          }),
          caption: r`Pendiente negativa $-\frac{2}{3}$: avanza \naranja{3} y baja \verde{2}.`,
        },
      ],
    },

    auditory: {
      script:
        'Para dibujar una recta solo necesitas dos puntos. Hay dos formas muy cómodas de conseguirlos. ' +
        'Si la ecuación viene en la forma de pendiente e intersección, el número que va sumando es la altura donde la recta cruza el eje vertical. Ese es tu primer punto. ' +
        'Luego mira la pendiente como una fracción: el número de arriba dice cuánto subes y el de abajo cuánto avanzas hacia la derecha. Si la pendiente es tres medios, avanzas dos y subes tres. Si es negativa, en lugar de subir, bajas. ' +
        'La otra forma sirve cuando la ecuación trae equis y ye del mismo lado. Pones cero en la ye y encuentras dónde cruza el eje horizontal. Después pones cero en la equis y encuentras dónde cruza el eje vertical. ' +
        'Marca esos dos puntos y únelos con una regla. Para estar seguro, busca un tercer punto: si no queda alineado, algo salió mal.',
      mnemonic: 'Sube sobre avanza: el numerador sube o baja, el denominador siempre avanza hacia la derecha.',
      selfTalk: 'Explica en voz alta cómo graficarías la recta y igual a menos dos tercios de equis más tres, y cómo la graficarías si te dieran dos equis más tres ye igual a doce.',
    },

    reading: {
      text: r`**Idea.** Una recta queda determinada por dos de sus puntos. Graficar es hallar dos puntos de la recta (mejor tres, para comprobar) y trazarla.

**Método 1: pendiente e intersección** (para $y = mx + b$).

1. Marca la intersección con el eje $y$, el punto $(0, b)$.
2. Escribe $m = \frac{p}{q}$ con $q > 0$. Desde $(0, b)$ avanza $q$ unidades a la derecha y sube $p$ (si $p < 0$, baja $|p|$). Marca el nuevo punto.
3. Traza la recta por los dos puntos.

**Método 2: intersecciones** (para $Ax + By = C$).

1. Haz $y = 0$ y despeja $x$: se obtiene el punto $(x, 0)$.
2. Haz $x = 0$ y despeja $y$: se obtiene el punto $(0, y)$.
3. Marca los dos puntos y traza la recta.

**Notas.**

- Con un punto $(x_1, y_1)$ y la pendiente, el procedimiento del método 1 se aplica desde ese punto.
- Una recta horizontal $y = k$ cruza el eje $y$ en $k$ y no cruza el eje $x$ (si $k \neq 0$); una vertical $x = a$ cruza el eje $x$ en $a$.
- Si la recta pasa por el origen, las dos intersecciones coinciden: necesitas otro punto.
- El método 2 es el más rápido cuando la ecuación está en forma general y sus intersecciones son números sencillos.`,
      terms: [
        { term: 'Intersección con el eje x', def: r`Punto de la recta con $y = 0$.` },
        { term: 'Intersección con el eje y', def: r`Punto de la recta con $x = 0$; en $y = mx + b$ es $(0, b)$.` },
        { term: 'Pendiente como cambio', def: r`Cuando $m = \frac{p}{q}$, por cada $q$ unidades a la derecha la recta cambia $p$ unidades en vertical.` },
      ],
    },

    kinesthetic: {
      activity: r`En papel cuadriculado grafica $y = \frac{2}{3}x - 1$ con una regla: marca $(0, -1)$ y avanza 3, sube 2, las veces que quieras. Luego grafica $3x - 2y = 6$ con sus intersecciones. **Predice** si la recta subirá o bajará y por dónde cruzará los ejes antes de dibujar, y verifica con un tercer punto. Con el deslizador, fija la subida $p$, el avance $q$ y la intersección $b$ y comprueba que el segundo punto \rojo{rojo} siempre cae sobre la recta. ¿Qué pasa si $p$ es negativo?`,
      explore: {
        params: [
          { name: 'p', label: r`\text{subida } p`, min: -4, max: 4, step: 1, value: 2 },
          { name: 'q', label: r`\text{avance } q`, min: 1, max: 4, step: 1, value: 3 },
          { name: 'b', label: r`b`, min: -4, max: 4, step: 1, value: -1 },
        ],
        graph: graph({
          x: [-8, 8],
          y: [-8, 8],
          equalAspect: true,
          fns: [{ expr: '(p/q)*x + b', color: 'azul' }],
          segments: [
            { from: [0, 'b'], to: ['q', 'b'], color: 'naranja' },
            { from: ['q', 'b'], to: ['q', 'b + p'], color: 'verde' },
          ],
          points: [
            { x: 0, y: 'b', color: 'rojo' },
            { x: 'q', y: 'b + p', color: 'rojo' },
          ],
          alt: `Recta azul con pendiente p entre q que cruza el eje y en b. Un escalón naranja de avance q y verde de subida p lleva de la intersección a un segundo punto, ambos rojos.`,
        }),
        readouts: [
          { label: r`Pendiente $\frac{p}{q}$`, expr: 'p/q', decimals: 2 },
          { label: r`Segundo punto: coordenada $y$`, expr: 'b + p', decimals: 0 },
        ],
        prompt: r`Desde el punto rojo en el eje $y$ avanza \naranja{$q$} y sube \verde{$p$} para llegar al segundo punto. Cambia $p$ a negativo y observa hacia dónde va la recta.`,
      },
    },

    formulas: [
      r`y = mx + b:\ \text{punto } (0, b),\ \text{luego } \frac{\text{sube}}{\text{avanza}} = m`,
      r`Ax + By = C:\ \left( \tfrac{C}{A}, 0 \right) \text{ y } \left( 0, \tfrac{C}{B} \right)`,
    ],

    mistakes: [
      {
        wrong: r`Para $m = \frac{2}{3}$: avanzar $2$ y subir $3$.`,
        right: r`Para $m = \frac{2}{3}$: avanzar $3$ y subir $2$.`,
        why: r`El numerador es el cambio vertical y el denominador el horizontal. Piensa «sube sobre avanza».`,
      },
      {
        wrong: r`Para $y = -\frac{3}{4}x + 1$: desde $(0, 1)$ subir $3$ y avanzar $4$.`,
        right: r`Desde $(0, 1)$ bajar $3$ y avanzar $4$, hasta $(4, -2)$.`,
        why: r`Una pendiente negativa significa que la recta baja al avanzar hacia la derecha. El signo menos se aplica al movimiento vertical.`,
      },
      {
        wrong: r`Para $y = 2x - 3$ marcar el primer punto en $(-3, 0)$.`,
        right: r`El primer punto es $(0, -3)$, sobre el eje $y$.`,
        why: r`El término independiente $b$ es la altura donde la recta cruza el eje $y$; el punto tiene $x = 0$.`,
      },
    ],

    realWorld: r`Las gráficas lineales aparecen en los reportes de costos, velocidades y tarifas; saber trazarlas rápidamente con dos puntos permite estimar un valor a simple vista antes de calcularlo.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'punto-pendiente':
        return puntoPendiente(rng, level);
      case 'intersecciones':
        return intersecciones(rng, level);
      case 'reconocer':
        return reconocer(rng, level);
      default:
        return pendienteInterseccion(rng, level);
    }
  },
});
