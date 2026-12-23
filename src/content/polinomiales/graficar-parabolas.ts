/**
 * Graficar parábolas: vértice, intersecciones con los ejes y simetría.
 */
import { defineTopic, r, ans, step, fmt, graph, table, createRng } from '@/content/kit';
import type { ChoiceOption, GraphSpec, Level, Problem, Rng, SolutionStep } from '@/core/types';
import { vertexTex, factoredTex, quadFromRoots, quadFromVertex, quadFromStd, opens, windowFor } from './_polinomiales-a';
import type { Quad } from './_polinomiales-a';

const VARIANTS = ['factorizada', 'desde-vertice', 'estandar', 'reconocer-grafica'] as const;
type Variant = (typeof VARIANTS)[number];

interface Pick {
  Q: Quad;
  p: number;
  q: number;
  d: number;
}

/** Parábola con vértice entero (h, k) y ceros enteros p = h − d, q = h + d; todos los puntos caben en la cuadrícula. */
function pickQuad(rng: Rng, level: Level, withY: boolean, aChoices: number[]): Pick {
  for (let i = 0; i < 500; i++) {
    const a = rng.pick(aChoices);
    const h = rng.int(-4, 4);
    const d = rng.int(1, 4);
    const p = h - d;
    const q = h + d;
    if (withY && (h === 0 || p === 0 || q === 0)) continue;
    const Q = quadFromRoots(a, p, q);
    if (Math.abs(Q.k.toNumber()) > 9) continue;
    if (withY && Math.abs(Q.c.toNumber()) > 9) continue;
    if (Math.abs(p) > 8 || Math.abs(q) > 8) continue;
    return { Q, p, q, d };
  }
  return { Q: quadFromRoots(1, -1, 3), p: -1, q: 3, d: 2 };
}

type Pt = [number, number];

function keyPoints(Q: Quad, p: number, q: number, withY: boolean): Pt[] {
  const pts: Pt[] = [[Q.h.toNumber(), Q.k.toNumber()], [p, 0], [q, 0]];
  if (withY) pts.push([0, Q.c.toNumber()]);
  return pts;
}

function parabolaFigure(Q: Quad, pts: Pt[], withY: boolean, showAxis: boolean): GraphSpec {
  const win = windowFor(pts);
  const [v, p1, p2, yi] = pts;
  return graph({
    ...win,
    equalAspect: true,
    fns: [{ expr: Q.P.toExpr(), color: 'azul' }],
    vlines: showAxis ? [{ at: v[0], color: 'morado', dashed: true }] : undefined,
    points: [
      { x: v[0], y: v[1], color: 'rojo' },
      { x: p1[0], y: p1[1], color: 'verde' },
      { x: p2[0], y: p2[1], color: 'verde' },
      ...(withY && yi ? [{ x: yi[0], y: yi[1], color: 'naranja' as const }] : []),
    ],
    alt: `Parábola azul que abre ${opens(Q.a)} con el vértice marcado en rojo${showAxis ? ', su eje de simetría punteado' : ''}, las intersecciones con el eje x en verde${withY ? ' y la intersección con el eje y en naranja' : ''}.`,
  });
}

/** Enunciado común de las tres primeras variantes. */
function ask(withY: boolean): string {
  return withY
    ? r`Marca en la cuadrícula el **vértice**, las **intersecciones con el eje $x$** y la **intersección con el eje $y$**.`
    : r`Marca en la cuadrícula el **vértice** y las dos **intersecciones con el eje $x$**.`;
}

function answerPlot(pts: Pt[]) {
  return ans.plotPoints(pts, { ...windowFor(pts), snap: 1 });
}

/** Último paso: unir los puntos con una curva. */
function drawStep(Q: Quad, pts: Pt[], withY: boolean): SolutionStep {
  const [v] = pts;
  return step(
    r`Marca los puntos y únelos con una curva suave que abra ${opens(Q.a)} y sea simétrica respecto de la recta $x = ${fmt.num(Q.h)}$ (no hay esquinas ni segmentos rectos).`,
    r`\text{vértice } ${fmt.point(v[0], v[1])}`,
    undefined,
    parabolaFigure(Q, pts, withY, true),
  );
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: función factorizada                                            */
/* -------------------------------------------------------------------------- */

function factorizada(rng: Rng, level: Level): Problem {
  const withY = level >= 2;
  const { Q, p, q } = pickQuad(rng, level, withY, level === 1 ? [1, -1] : [1, -1, 2, -2]);
  const pts = keyPoints(Q, p, q, withY);
  const { a, h, k } = Q;

  const steps: SolutionStep[] = [
    step(
      r`Las intersecciones con el eje $x$ son los valores donde $f(x) = 0$. Un producto es cero cuando un factor es cero; el signo del número dentro de cada factor es el contrario.`,
      r`${factoredTex(a, p, q)} = 0 \ \Rightarrow\ x = ${p}\ \text{ o }\ x = ${q}`,
      { prompt: r`¿Para qué valores de $x$ se anula $f$?`, answer: ans.set([p, q], { label: 'x' }) },
    ),
    step(
      r`El eje de simetría pasa justo a la mitad entre los dos ceros; ahí está la coordenada $x$ del vértice.`,
      r`h = \frac{${p} + ${fmt.paren(q)}}{2} = ${fmt.num(h)}`,
      { prompt: r`¿Cuánto vale $h$, el punto medio entre los ceros?`, answer: ans.frac(h) },
    ),
    step(
      r`La coordenada $y$ del vértice es $f(h)$: sustituye.`,
      r`f(${fmt.num(h)}) = ${fmt.num(k)}`,
      { prompt: r`¿Cuánto vale $f(${fmt.num(h)})$?`, answer: ans.frac(k) },
    ),
  ];
  if (withY) {
    steps.push(
      step(
        r`La intersección con el eje $y$ se obtiene con $x = 0$.`,
        r`f(0) = ${a.equals(1) ? '' : a.equals(-1) ? '-' : fmt.num(a)}(0 - ${fmt.paren(p)})(0 - ${fmt.paren(q)}) = ${fmt.num(Q.c)}`,
        { prompt: r`¿Cuánto vale $f(0)$?`, answer: ans.frac(Q.c) },
      ),
    );
  }
  steps.push(drawStep(Q, pts, withY));

  return {
    variant: 'factorizada',
    statement: r`Grafica $f(x) = ${factoredTex(a, p, q)}$. ${ask(withY)}`,
    answer: answerPlot(pts),
    answerLatex: pts.map(([x, y]) => fmt.point(x, y)).join(',\\ '),
    seconds: 90,
    hints: [
      r`Los ceros de $f$ son los valores de $x$ que hacen cero algún factor; el vértice queda a la mitad entre ellos.`,
      withY ? r`Para la intersección con el eje $y$, sustituye $x = 0$.` : r`Sustituye la $x$ del vértice en la función para hallar su altura.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: forma vértice                                                  */
/* -------------------------------------------------------------------------- */

function desdeVertice(rng: Rng, level: Level): Problem {
  const withY = level >= 2;
  const { Q, p, q, d } = pickQuad(rng, level, withY, level === 1 ? [1, -1] : [1, -1, 2, -2]);
  const { a, h, k } = Q;
  const pts = keyPoints(Q, p, q, withY);

  const steps: SolutionStep[] = [
    step(
      r`En la forma $a(x - h)^2 + k$ el vértice es $(h, k)$.`,
      r`\text{Vértice: } ${fmt.point(h, k)}`,
      { prompt: r`¿Cuáles son las coordenadas del vértice?`, answer: ans.tuple([h, k]) },
    ),
    step(
      r`Para las intersecciones con el eje $x$ iguala $f(x) = 0$ y aísla el cuadrado.`,
      r`${vertexTex(a, h, k)} = 0 \ \Rightarrow\ (x - ${fmt.paren(h)})^{2} = ${d * d}`,
      { prompt: r`¿A cuánto es igual $(x - ${fmt.paren(h)})^2$?`, answer: ans.num(d * d) },
    ),
    step(
      r`Saca raíz cuadrada en ambos lados, sin olvidar las dos raíces ($\pm$), y despeja $x$.`,
      r`x - ${fmt.paren(h)} = \pm ${d} \ \Rightarrow\ x = ${p}\ \text{ o }\ x = ${q}`,
      { prompt: r`¿Cuáles son las dos soluciones?`, answer: ans.set([p, q], { label: 'x' }) },
    ),
  ];
  if (withY) {
    steps.push(
      step(
        r`La intersección con el eje $y$ se obtiene con $x = 0$.`,
        r`f(0) = ${vertexTex(a, h, k).replace(/x/g, '0')} = ${fmt.num(Q.c)}`,
      ),
    );
  }
  steps.push(drawStep(Q, pts, withY));

  return {
    variant: 'desde-vertice',
    statement: r`Grafica $f(x) = ${vertexTex(a, h, k)}$. ${ask(withY)}`,
    answer: answerPlot(pts),
    answerLatex: pts.map(([x, y]) => fmt.point(x, y)).join(',\\ '),
    seconds: 100,
    hints: [
      r`El vértice se lee directamente de la forma $a(x - h)^2 + k$.`,
      r`Para los cortes con el eje $x$ resuelve $f(x) = 0$ despejando el cuadrado y sacando raíz.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: forma estándar                                                 */
/* -------------------------------------------------------------------------- */

function estandar(rng: Rng, level: Level): Problem {
  const { Q, p, q } = pickQuad(rng, level, true, level === 1 ? [1, -1] : [1, -1, 2, -2]);
  const { a, b, c, h, k } = Q;
  const pts = keyPoints(Q, p, q, true);

  return {
    variant: 'estandar',
    statement: r`Grafica $f(x) = ${Q.P.toLatex()}$. ${ask(true)}`,
    answer: answerPlot(pts),
    answerLatex: pts.map(([x, y]) => fmt.point(x, y)).join(',\\ '),
    seconds: 130,
    hints: [
      r`Vértice: $h = -\frac{b}{2a}$ y $k = f(h)$. Corte con el eje $y$: $f(0) = c$.`,
      r`Los cortes con el eje $x$ salen de resolver $f(x) = 0$: factoriza o usa la fórmula general.`,
    ],
    solution: [
      step(
        r`Con $a = ${fmt.num(a)}$, la parábola abre ${opens(a)}. Calcula la coordenada $x$ del vértice con $h = -\frac{b}{2a}$.`,
        r`h = -\frac{${fmt.num(b)}}{2 \cdot ${fmt.paren(a)}} = ${fmt.num(h)}`,
        { prompt: r`¿Cuánto vale $h$, la coordenada $x$ del vértice?`, answer: ans.frac(h) },
      ),
      step(
        r`La coordenada $y$ del vértice es $f(h)$.`,
        r`f(${fmt.num(h)}) = ${fmt.num(k)}`,
        { prompt: r`¿Cuánto vale $f(${fmt.num(h)})$?`, answer: ans.frac(k) },
      ),
      step(
        r`Para las intersecciones con el eje $x$ resuelve $f(x) = 0$; aquí se factoriza.`,
        r`${Q.P.toLatex()} = 0 \ \Rightarrow\ ${factoredTex(a, p, q)} = 0 \ \Rightarrow\ x = ${p}\ \text{ o }\ x = ${q}`,
        { prompt: r`¿Cuáles son los dos valores de $x$ donde $f(x) = 0$?`, answer: ans.set([p, q], { label: 'x' }) },
      ),
      step(
        r`La intersección con el eje $y$ es $f(0) = c$.`,
        r`f(0) = ${fmt.num(c)}`,
      ),
      drawStep(Q, pts, true),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: reconocer la gráfica                                           */
/* -------------------------------------------------------------------------- */

function optionFigure(Q: Quad): ChoiceOption {
  const hv = Number(Q.h.toNumber().toFixed(2));
  const kv = Number(Q.k.toNumber().toFixed(2));
  return {
    figure: graph({
      x: [-7, 7],
      y: [-9, 9],
      fns: [{ expr: Q.P.toExpr(), color: 'azul' }],
      points: [{ x: Q.h.toNumber(), y: Q.k.toNumber(), color: 'rojo' }],
      alt: `Parábola que abre ${opens(Q.a)} con vértice en (${hv}, ${kv}).`,
    }),
  };
}

function reconocer(rng: Rng, level: Level): Problem {
  for (let t = 0; t < 100; t++) {
    const cand = reconocerBuild(rng, level);
    if ([cand.main, ...cand.wrongs].every((Q) => Math.abs(Q.k.toNumber()) <= 8.5 && Math.abs(Q.h.toNumber()) <= 6)) {
      return reconocerProblem(level, cand);
    }
  }
  return reconocerProblem(level, reconocerBuild(createRng('reconocer'), 1));
}

interface Cand {
  main: Quad;
  given: string;
  wrongs: Quad[];
  why: string;
}

function reconocerBuild(rng: Rng, level: Level): Cand {
  let main: Quad;
  let given: string;
  let wrongs: Quad[];
  let why: string;

  if (level === 1) {
    // forma vértice, a = ±1
    const a = rng.pick([1, -1]);
    const h = rng.intNZ(-3, 3);
    const k = rng.intNZ(-4, 4);
    main = quadFromVertex(a, h, k);
    given = vertexTex(a, h, k);
    wrongs = [quadFromVertex(-a, h, k), quadFromVertex(a, -h, k), quadFromVertex(a, h, -k)];
    why = '';
  } else if (level === 2) {
    // forma factorizada
    let p = 1, q = 3, a = 1;
    for (let i = 0; i < 200; i++) {
      a = rng.pick([1, -1, 2, -2]);
      p = rng.intNZ(-4, 4);
      q = rng.intNZ(-4, 4);
      if (p === q || p + q === 0) continue;
      if (Math.abs(a * (p - q) * (p - q)) / 4 > 8) continue;
      break;
    }
    main = quadFromRoots(a, p, q);
    given = factoredTex(a, p, q);
    const a2 = Math.abs(a) === 1 ? 2 * a : a / Math.abs(a);
    wrongs = [quadFromRoots(-a, p, q), quadFromRoots(a, -p, -q), quadFromRoots(a2, p, q)];
    why = r`También debe cortar el eje $x$ en $x = ${p}$ y en $x = ${q}$.`;
  } else {
    // forma estándar
    let a = 1, b = 2, c = 1;
    for (let i = 0; i < 200; i++) {
      a = rng.pick([1, -1]);
      b = rng.intNZ(-6, 6);
      c = rng.intNZ(-6, 6);
      const Qt = quadFromStd(a, b, c);
      if (b % 2 !== 0 && rng.bool(0.5)) continue;
      if (Math.abs(Qt.k.toNumber()) > 8 || Math.abs(Qt.h.toNumber()) > 5) continue;
      break;
    }
    main = quadFromStd(a, b, c);
    given = main.P.toLatex();
    wrongs = [quadFromStd(-a, b, c), quadFromStd(a, -b, c), quadFromStd(a, b, -c)];
    why = '';
  }
  return { main, given, wrongs, why };
}

function reconocerProblem(level: Level, cand: Cand): Problem {
  const { main, given, wrongs, why } = cand;
  const options: ChoiceOption[] = [main, ...wrongs].map(optionFigure);
  const { a, h, k, c } = main;

  return {
    variant: 'reconocer-grafica',
    statement: r`¿Cuál de las gráficas es la de $f(x) = ${given}$?`,
    answer: ans.choice(options, 0),
    seconds: 70,
    hints: [
      r`Descarta primero las gráficas que abren en la dirección equivocada.`,
      r`Entre las que quedan, compara el vértice (y el corte con el eje $y$) con lo que dice la función.`,
    ],
    solution: [
      step(
        r`El coeficiente de $x^2$ es $a = ${fmt.num(a)}$: la parábola abre ${opens(a)}. Descarta las gráficas que abren al revés.`,
        undefined,
      ),
      step(
        level === 1
          ? r`Lee el vértice de la forma $a(x - h)^2 + k$.`
          : level === 2
            ? r`Calcula el vértice: $h$ está a la mitad entre los ceros y $k = f(h)$.`
            : r`Calcula el vértice con $h = -\frac{b}{2a}$ y $k = f(h)$.`,
        r`\text{Vértice: } ${fmt.point(h, k)}`,
        { prompt: r`¿Cuáles son las coordenadas del vértice?`, answer: ans.tuple([h, k]) },
      ),
      step(
        r`El corte con el eje $y$ es $f(0) = ${fmt.num(c)}$: la gráfica pasa por $(0, ${fmt.num(c)})$. ${why} Solo una de las gráficas cumple todo a la vez: esa es la correcta.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'polinomiales/graficar-parabolas',

  lesson: {
    intro: r`La gráfica de una función cuadrática es una parábola, y para trazarla basta con unos pocos puntos clave: el **vértice**, las **intersecciones con el eje $x$** y la **intersección con el eje $y$**. Se marcan en la cuadrícula y se unen con una curva suave y simétrica respecto del eje de la parábola.`,

    visual: {
      text: r`Mira la parábola de $f(x) = x^2 - 2x - 3$. El punto \rojo{rojo} es el vértice $(1, -4)$ y la recta \morado{morada} punteada es su eje de simetría. Los dos puntos \verde{verdes}, $(-1, 0)$ y $(3, 0)$, son donde la curva corta el eje $x$: están a la misma distancia del eje. El punto \naranja{naranja}, $(0, -3)$, es el corte con el eje $y$, y su reflejo $(2, -3)$ (gris) cae del otro lado del eje, a la misma altura: te regala un punto extra sin calcular nada.

Con esos cinco puntos ya se ve toda la forma: baja hasta el vértice y vuelve a subir de forma simétrica. La tabla resume qué calcular para cada punto.`,
      figures: [
        {
          figure: graph({
            x: [-4, 6],
            y: [-6, 6],
            equalAspect: true,
            fns: [{ expr: 'x^2-2x-3', color: 'azul' }],
            vlines: [{ at: 1, color: 'morado', dashed: true, label: r`x = 1` }],
            points: [
              { x: 1, y: -4, color: 'rojo', label: r`(1, -4)` },
              { x: -1, y: 0, color: 'verde', label: r`(-1, 0)` },
              { x: 3, y: 0, color: 'verde', label: r`(3, 0)` },
              { x: 0, y: -3, color: 'naranja', label: r`(0, -3)` },
              { x: 2, y: -3, color: 'gris', label: r`(2, -3)` },
            ],
            alt: `Parábola azul que abre hacia arriba con vértice rojo en uno coma menos cuatro, cortes verdes con el eje x en menos uno y tres, corte naranja con el eje y en menos tres, y un punto gris simétrico en dos coma menos tres. Una recta vertical punteada morada en x igual a uno es el eje de simetría.`,
          }),
          caption: r`Vértice \rojo{$(1, -4)$}, cortes con $x$ en \verde{$-1$ y $3$}, corte con $y$ en \naranja{$(0, -3)$} y su reflejo en gris.`,
        },
        {
          figure: table({
            headers: ['Punto', 'Cómo se obtiene', 'En $f(x) = x^2 - 2x - 3$'],
            rows: [
              ['Vértice', r`$h = -\frac{b}{2a}$ y $k = f(h)$`, r`$\rojo{(1, -4)}$`],
              ['Cortes con el eje $x$', r`Resolver $f(x) = 0$`, r`$\verde{(-1, 0)}$ y $\verde{(3, 0)}$`],
              ['Corte con el eje $y$', r`Calcular $f(0) = c$`, r`$\naranja{(0, -3)}$`],
              ['Punto simétrico', r`Reflejar respecto de $x = h$`, r`$(2, -3)$`],
            ],
            alt: `Tabla de cuatro filas: vértice, cortes con el eje x, corte con el eje y y punto simétrico, con la forma de obtener cada uno y su valor para x al cuadrado menos dos x menos tres.`,
          }),
          caption: r`Calcula estos cuatro tipos de puntos y la gráfica queda determinada.`,
        },
      ],
    },

    auditory: {
      script:
        'Para dibujar una parábola no necesitas muchos puntos, solo los importantes. Empieza por el vértice: su coordenada equis es menos be entre dos a, y su coordenada ye se obtiene sustituyendo. Luego busca dónde la curva cruza el eje horizontal: iguala la función a cero y resuelve; si no hay soluciones reales, la parábola no toca ese eje. Después, el cruce con el eje vertical: sustituye equis por cero y obtienes el término independiente. ' +
        'Marca esos puntos. La parábola es simétrica: cada punto a un lado del eje tiene su gemelo del otro lado, a la misma altura y a la misma distancia del eje. Úsalo para conseguir puntos extra. ' +
        'Por último, une todo con una curva suave y redondeada en el vértice, nunca con una uve de picos. Si el coeficiente de equis cuadrada es positivo, la curva abre hacia arriba; si es negativo, hacia abajo.',
      mnemonic: 'Vértice, cortes y gemelos: con tres tipos de puntos basta.',
      selfTalk: '¿Qué puntos calcularías primero para graficar una parábola y por qué sirve la simetría para ahorrar trabajo? Explícalo en voz alta con un ejemplo.',
    },

    reading: {
      text: r`**Definición.** La gráfica de $f(x) = ax^2 + bx + c$, con $a \neq 0$, es una parábola con eje de simetría vertical $x = h$. Abre hacia arriba si $a > 0$ y hacia abajo si $a < 0$.

**Puntos clave.**

- **Vértice:** $(h, k)$ con $h = -\dfrac{b}{2a}$ y $k = f(h)$.
- **Intersección con el eje $y$:** $(0, c)$, porque $f(0) = c$.
- **Intersecciones con el eje $x$:** las soluciones reales de $ax^2 + bx + c = 0$, que se hallan factorizando, con raíz cuadrada (forma vértice) o con la fórmula general $x = \dfrac{-b \pm \sqrt{b^2 - 4ac}}{2a}$.

**Procedimiento.**

1. Determina hacia dónde abre la parábola con el signo de $a$.
2. Calcula el vértice.
3. Calcula las intersecciones con los ejes.
4. Usa la simetría: si $(x_0, y_0)$ está en la gráfica, también $(2h - x_0, y_0)$.
5. Marca los puntos y une con una curva suave.

**Notas.**

- Si $b^2 - 4ac < 0$ no hay intersecciones con el eje $x$; si $b^2 - 4ac = 0$ la parábola solo toca el eje $x$ en el vértice.
- Si $a(x - p)(x - q)$ está factorizada, los ceros son $p$ y $q$ y el vértice tiene $h = \frac{p + q}{2}$.
- Si el vértice está por encima del eje $x$ y $a > 0$ (o por debajo y $a < 0$), la parábola no corta el eje $x$.`,
      terms: [
        { term: 'Parábola', def: r`Gráfica de una función cuadrática; es simétrica respecto de una recta vertical que pasa por su vértice.` },
        { term: 'Intersección con el eje x (cero)', def: r`Punto $(x, 0)$ de la gráfica; $x$ es una solución de $f(x) = 0$.` },
        { term: 'Intersección con el eje y', def: r`Punto $(0, f(0))$ donde la gráfica corta el eje vertical.` },
      ],
    },

    kinesthetic: {
      activity: r`Abre la exploración, que muestra $f(x) = s \cdot a\,(x - p)(x - q)$ con sus puntos clave. **Predice** y comprueba: 1) Mueve $p$ y $q$: ¿dónde queda el vértice respecto de los dos cortes con el eje $x$? 2) Pon $p = q$: ¿qué pasa con los cortes? 3) Cambia el signo con $s$: ¿qué puntos cambian de lugar y cuáles se quedan? 4) Cambia $a$: ¿se mueven los cortes con el eje $x$? Luego **construye** una parábola que abra hacia abajo, con cortes en $x = -2$ y $x = 4$, y anota el vértice y el corte con el eje $y$ que muestran las lecturas.`,
      explore: {
        params: [
          { name: 's', label: r`\text{signo de } a`, min: -1, max: 1, step: 2, value: 1 },
          { name: 'a', label: r`|a|`, min: 0.5, max: 1.5, step: 0.5, value: 1 },
          { name: 'p', label: r`p`, min: -3, max: 3, step: 1, value: -1 },
          { name: 'q', label: r`q`, min: -3, max: 4, step: 1, value: 3 },
        ],
        graph: graph({
          x: [-6, 6],
          y: [-19, 19],
          fns: [{ expr: 's*a*(x-p)*(x-q)', color: 'azul' }],
          vlines: [{ at: '(p+q)/2', color: 'morado', dashed: true }],
          points: [
            { x: 'p', y: 0, color: 'verde' },
            { x: 'q', y: 0, color: 'verde' },
            { x: '(p+q)/2', y: '-s*a*(p-q)^2/4', color: 'rojo' },
            { x: 0, y: 's*a*p*q', color: 'naranja' },
          ],
          alt: `Parábola azul con cortes verdes en el eje x en p y q, vértice rojo a la mitad entre ellos, corte naranja con el eje y y su eje de simetría punteado.`,
        }),
        readouts: [
          { label: r`$h = \frac{p + q}{2}$`, expr: '(p+q)/2', decimals: 1 },
          { label: r`$k = f(h)$`, expr: '-s*a*(p-q)^2/4', decimals: 2 },
          { label: r`Corte con el eje $y$: $f(0)$`, expr: 's*a*p*q', decimals: 2 },
        ],
        prompt: r`Los puntos \verde{verdes} son los ceros $p$ y $q$; el \rojo{rojo} es el vértice, siempre a la mitad entre ellos; el \naranja{naranja} es $f(0)$. Mueve los deslizadores y observa cuáles se mueven.`,
      },
    },

    formulas: [
      r`h = -\frac{b}{2a}, \qquad k = f(h)`,
      r`\text{Corte con el eje } y: (0, c)`,
      r`x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}`,
      r`(x_0, y_0) \text{ en la gráfica} \ \Rightarrow\ (2h - x_0, y_0) \text{ también}`,
    ],

    mistakes: [
      {
        wrong: r`Unir el vértice y los cortes con segmentos rectos, formando una «V»`,
        right: r`Una curva suave y redondeada en el vértice`,
        why: r`Una parábola no tiene esquinas: cerca del vértice se aplana. Marca también un par de puntos simétricos extra para guiar la curva.`,
      },
      {
        wrong: r`$f(x) = (x - 2)(x + 3)$ corta el eje $x$ en $x = -2$ y $x = 3$`,
        right: r`Corta el eje $x$ en $x = 2$ y $x = -3$`,
        why: r`Un factor $(x - r)$ vale cero cuando $x = r$: el cero tiene el signo contrario al que aparece en el factor.`,
      },
      {
        wrong: r`Para $f(x) = x^2 - 2x - 3$, el corte con el eje $y$ es $(-3, 0)$`,
        right: r`El corte con el eje $y$ es $(0, -3)$`,
        why: r`En el eje $y$ la primera coordenada es $0$. Se obtiene con $f(0) = c$, y el punto es $(0, c)$.`,
      },
    ],

    realWorld: r`Las antenas parabólicas, los arcos de los puentes y la trayectoria de un balón son parábolas; saber dónde empiezan, dónde alcanzan su punto más alto y dónde vuelven al suelo es graficar sus puntos clave.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>(level === 1 ? ['factorizada', 'desde-vertice', 'reconocer-grafica'] : [...VARIANTS]);
    switch (v) {
      case 'desde-vertice':
        return desdeVertice(rng, level);
      case 'estandar':
        return estandar(rng, level);
      case 'reconocer-grafica':
        return reconocer(rng, level);
      default:
        return factorizada(rng, level);
    }
  },
});
