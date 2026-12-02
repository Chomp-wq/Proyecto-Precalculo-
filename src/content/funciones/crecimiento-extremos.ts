/**
 * Crecimiento, decrecimiento y extremos locales: se leen en la gráfica.
 */
import { defineTopic, r, ans, step, fmt, graph } from '@/content/kit';
import type { GraphFn, Level, Problem, Rng } from '@/core/types';
import {
  WIN_X,
  cubicCurve,
  curveGraph,
  dirWord,
  monotoneOn,
  parabCurve,
  pieceIntervals,
  zigzag,
  type Curve,
  type Turn,
} from './_funciones-b';

const VARIANTS = ['intervalos', 'extremos', 'afirmaciones'] as const;
type Variant = (typeof VARIANTS)[number];

/** Curva según el nivel: 1 = un solo cambio de sentido; 2 = dos; 3 = tres (con vértices que no cambian el sentido). */
function pickCurve(rng: Rng, level: Level): Curve {
  if (level === 1) return rng.bool(0.6) ? parabCurve(rng) : zigzag(rng, 1, 0);
  if (level === 2) return rng.bool(0.6) ? cubicCurve(rng) : zigzag(rng, 2, 0.3);
  return zigzag(rng, 3, 0.7);
}

const altCurve = (c: Curve, extra = ''): string =>
  `Gráfica azul de una función definida entre dos puntos extremos. La gráfica sube y baja, con ${c.turns.length === 1 ? 'un solo cambio de sentido' : c.turns.length === 2 ? 'dos cambios de sentido' : 'tres cambios de sentido'}.${extra}`;

/** La curva dividida en tramos de colores: verde donde crece, rojo donde decrece. */
function coloredFns(c: Curve): GraphFn[] {
  const out: GraphFn[] = [];
  for (const fn of c.fns) {
    const [d0, d1] = fn.domain ?? [WIN_X[0], WIN_X[1]];
    for (const p of c.pieces) {
      const lo = Math.max(d0, p.lo);
      const hi = Math.min(d1, p.hi);
      if (lo < hi) out.push({ ...fn, domain: [lo, hi], color: p.dir === 1 ? 'verde' : 'rojo' });
    }
  }
  return out;
}

const turnColor = (t: Turn): 'naranja' | 'morado' => (t.type === 'max' ? 'naranja' : 'morado');

/** Figura con los cambios de sentido marcados (y, si `colored`, los tramos en colores). */
function marked(c: Curve, alt: string, colored: boolean) {
  return graph({
    x: WIN_X,
    y: c.y,
    fns: colored ? coloredFns(c) : c.fns,
    points: [...c.points, ...c.turns.map((t) => ({ x: t.x, y: t.y, color: turnColor(t) }))],
    vlines: c.turns.map((t) => ({ at: t.x, color: turnColor(t), dashed: true })),
    alt,
  });
}

const TYPE_OPTIONS = ['Máximo local', 'Mínimo local', 'Ninguno de los dos'];

const xsTex = (c: Curve): string => fmt.list(c.turns.map((t) => `${t.x}`));

/* -------------------------------------------------------------------------- */
/*  Variante 1: intervalos de crecimiento y decrecimiento                      */
/* -------------------------------------------------------------------------- */

function intervalos(rng: Rng, level: Level): Problem {
  const c = pickCurve(rng, level);
  const inc = pieceIntervals(c, 1);
  const dec = pieceIntervals(c, -1);
  const turnXs = c.turns.map((t) => t.x);
  const bendNote = c.bends.length
    ? r` Ojo: en ${fmt.list(c.bends.map((b) => `$x = ${b}$`))} hay un vértice, pero la gráfica sigue en el mismo sentido, así que ahí **no** cambia de crecer a decrecer.`
    : '';
  return {
    variant: 'intervalos',
    statement: r`La figura muestra la gráfica de una función $f$. Escribe en notación de intervalos (con paréntesis, sin incluir los extremos) los valores de $x$ donde $f$ es creciente y donde es decreciente. Si hay más de un intervalo, únelos con $\cup$.`,
    figure: curveGraph(c, altCurve(c)),
    answer: ans.multi([
      [r`Creciente en`, ans.interval(inc.ex)],
      [r`Decreciente en`, ans.interval(dec.ex)],
    ]),
    seconds: level === 3 ? 100 : 70,
    hints: [
      r`Recorre la gráfica de izquierda a derecha. Donde sube, la función crece; donde baja, decrece. Los intervalos se escriben con valores de $x$, no de $y$.`,
      r`Busca los puntos donde la gráfica cambia de subir a bajar (o al revés): esos valores de $x$ separan los intervalos.${level === 3 ? ' No todo vértice es un cambio de sentido.' : ''}`,
    ],
    solution: [
      step(
        r`Recorre la gráfica de izquierda a derecha y localiza los valores de $x$ donde cambia de sentido (de subir a bajar o de bajar a subir). Esos valores separan los intervalos.${bendNote}`,
        r`x = ${xsTex(c)}`,
        { prompt: r`¿En qué valores de $x$ cambia la gráfica de sentido?`, answer: ans.set(turnXs, { label: 'x' }) },
        marked(c, altCurve(c, ' Líneas punteadas verticales marcan los puntos donde cambia de sentido.'), false),
      ),
      step(
        r`Entre esos valores decide, tramo por tramo, si la gráfica sube (la función **crece**, tramo \verde{verde}) o baja (**decrece**, tramo \rojo{rojo}).`,
        r`\text{Crece: } ${inc.tex}`,
        { prompt: r`¿En qué intervalo(s) es creciente $f$?`, answer: ans.interval(inc.ex) },
        marked(c, altCurve(c, ' Los tramos que suben están en verde y los que bajan, en rojo.'), true),
      ),
      step(
        r`El resto de los tramos es decreciente. Los extremos de los intervalos son valores de $x$, y se escriben con paréntesis porque en ellos la gráfica cambia de sentido.`,
        r`\text{Decrece: } ${dec.tex}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: extremos locales                                               */
/* -------------------------------------------------------------------------- */

function extremos(rng: Rng, level: Level): Problem {
  const c = pickCurve(rng, level);
  const maxs = c.turns.filter((t) => t.type === 'max');
  const mins = c.turns.filter((t) => t.type === 'min');
  const fig = (extra: string) => marked(c, altCurve(c, extra), true);
  const hintBase = r`Un **máximo local** es una cima: la gráfica sube y luego baja. Un **mínimo local** es un valle: baja y luego sube.`;

  if (c.turns.length === 1) {
    const t = c.turns[0];
    const kind = t.type === 'max' ? 'máximo' : 'mínimo';
    return {
      variant: 'extremos',
      statement: r`La gráfica de la figura tiene un único extremo local. Indica si es un máximo local o un mínimo local, y da las coordenadas del punto.`,
      figure: curveGraph(c, altCurve(c)),
      answer: ans.multi([
        [r`Tipo de extremo local`, ans.choice(TYPE_OPTIONS, t.type === 'max' ? 0 : 1, { fixedOrder: true })],
        [r`Punto $(x, y)$`, ans.tuple([t.x, t.y])],
      ]),
      seconds: 50,
      hints: [hintBase, r`Lee las coordenadas del punto donde la gráfica cambia de sentido: primero $x$ (horizontal), luego $y$ (vertical).`],
      solution: [
        step(
          r`Recorre la gráfica de izquierda a derecha. Primero ${t.type === 'max' ? r`sube (tramo \verde{verde}) y después baja (tramo \rojo{rojo})` : r`baja (tramo \rojo{rojo}) y después sube (tramo \verde{verde})`}.`,
          undefined,
          undefined,
          fig(' Los tramos que suben están en verde y los que bajan, en rojo; una línea punteada marca el punto donde cambia de sentido.'),
        ),
        step(
          r`Como ${t.type === 'max' ? 'sube y luego baja' : 'baja y luego sube'}, el punto de cambio es ${t.type === 'max' ? 'una cima: un **máximo local**' : 'un valle: un **mínimo local**'}.`,
          undefined,
          { prompt: r`¿Es un máximo local o un mínimo local?`, answer: ans.choice(TYPE_OPTIONS, t.type === 'max' ? 0 : 1, { fixedOrder: true }) },
        ),
        step(r`Lee sus coordenadas en la cuadrícula: ocurre en $x = ${t.x}$ y la gráfica vale $y = ${t.y}$ ahí.`, r`\text{${kind} local en } ${fmt.point(t.x, t.y)}`),
      ],
    };
  }

  if (level === 2) {
    const M = maxs[0];
    const m = mins[0];
    return {
      variant: 'extremos',
      statement: r`La gráfica de la figura tiene un máximo local y un mínimo local. Da las coordenadas de cada uno.`,
      figure: curveGraph(c, altCurve(c)),
      answer: ans.multi([
        [r`Máximo local $(x, y)$`, ans.tuple([M.x, M.y])],
        [r`Mínimo local $(x, y)$`, ans.tuple([m.x, m.y])],
      ]),
      seconds: 70,
      hints: [hintBase, r`Lee primero $x$ (horizontal) y después $y$ (vertical) de cada punto de cambio de sentido.`],
      solution: [
        step(
          r`Recorre la gráfica de izquierda a derecha y marca los dos puntos donde cambia de sentido.`,
          undefined,
          undefined,
          fig(' Líneas punteadas verticales marcan los dos puntos de cambio de sentido.'),
        ),
        step(
          r`El máximo local (cima, naranja) es el punto donde la gráfica pasa de subir a bajar.`,
          r`\text{Máximo local: } ${fmt.point(M.x, M.y)}`,
          { prompt: r`¿Cuáles son las coordenadas del máximo local?`, answer: ans.tuple([M.x, M.y]) },
        ),
        step(
          r`El mínimo local (valle, morado) es el punto donde pasa de bajar a subir.`,
          r`\text{Mínimo local: } ${fmt.point(m.x, m.y)}`,
          { prompt: r`¿Cuáles son las coordenadas del mínimo local?`, answer: ans.tuple([m.x, m.y]) },
        ),
      ],
    };
  }

  const xsMax = maxs.map((t) => t.x);
  const xsMin = mins.map((t) => t.x);
  return {
    variant: 'extremos',
    statement: r`La figura muestra la gráfica de una función $f$. Halla los valores de $x$ donde $f$ tiene máximos locales y los valores de $x$ donde tiene mínimos locales.`,
    figure: curveGraph(c, altCurve(c)),
    answer: ans.multi([
      [r`Máximos locales en`, ans.set(xsMax, { label: 'x' })],
      [r`Mínimos locales en`, ans.set(xsMin, { label: 'x' })],
    ]),
    seconds: 80,
    hints: [hintBase, r`Un vértice donde la gráfica sigue subiendo (o sigue bajando) no es un extremo: solo cuentan los puntos donde cambia de sentido.`],
    solution: [
      step(
        r`Recorre la gráfica y localiza dónde cambia de sentido. Hay ${c.turns.length} cambios.${c.bends.length ? r` Los vértices en ${fmt.list(c.bends.map((b) => `$x = ${b}$`))} solo cambian la inclinación, no el sentido: no cuentan.` : ''}`,
        r`x = ${xsTex(c)}`,
        { prompt: r`¿En cuántos puntos cambia la gráfica de sentido?`, answer: ans.num(c.turns.length) },
        fig(' Líneas punteadas verticales marcan los puntos de cambio de sentido.'),
      ),
      step(
        r`Donde pasa de subir a bajar hay un **máximo local** (naranja).`,
        r`\text{Máximos: } x = ${fmt.list(xsMax.map(String))}`,
        { prompt: r`¿En qué valores de $x$ hay máximos locales?`, answer: ans.set(xsMax, { label: 'x' }) },
      ),
      step(
        r`Donde pasa de bajar a subir hay un **mínimo local** (morado).`,
        r`\text{Mínimos: } x = ${fmt.list(xsMin.map(String))}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: elegir la afirmación verdadera                                 */
/* -------------------------------------------------------------------------- */

type Claim =
  | { kind: 'mono'; dir: 1 | -1; a: number; b: number; why: string }
  | { kind: 'ext'; type: 'max' | 'min'; x: number; why: string };

const claimTex = (k: Claim): string =>
  k.kind === 'mono'
    ? r`$f$ es ${dirWord(k.dir)} en $${fmt.interval(k.a, k.b)}$`
    : r`$f$ tiene un ${k.type === 'max' ? 'máximo' : 'mínimo'} local en $x = ${k.x}$`;

const isTrue = (c: Curve, k: Claim): boolean =>
  k.kind === 'mono' ? monotoneOn(c, k.a, k.b, k.dir) : c.turns.some((t) => t.x === k.x && t.type === k.type);

function afirmaciones(rng: Rng, level: Level): Problem {
  const c = pickCurve(rng, level);
  const trues: Claim[] = [];
  const falses: Claim[] = [];
  for (const p of c.pieces) {
    trues.push({ kind: 'mono', dir: p.dir, a: p.lo, b: p.hi, why: r`En $${fmt.interval(p.lo, p.hi)}$ la gráfica ${p.dir === 1 ? 'sube' : 'baja'} de principio a fin.` });
    falses.push({
      kind: 'mono',
      dir: (-p.dir) as 1 | -1,
      a: p.lo,
      b: p.hi,
      why: r`En $${fmt.interval(p.lo, p.hi)}$ la gráfica ${p.dir === 1 ? 'sube' : 'baja'}, así que la función es ${dirWord(p.dir)}, no ${dirWord((-p.dir) as 1 | -1)}.`,
    });
  }
  for (const t of c.turns) {
    trues.push({ kind: 'ext', type: t.type, x: t.x, why: r`En $x = ${t.x}$ la gráfica ${t.type === 'max' ? 'pasa de subir a bajar' : 'pasa de bajar a subir'}.` });
    falses.push({
      kind: 'ext',
      type: t.type === 'max' ? 'min' : 'max',
      x: t.x,
      why: r`En $x = ${t.x}$ la gráfica ${t.type === 'max' ? 'pasa de subir a bajar' : 'pasa de bajar a subir'}: es un ${t.type === 'max' ? 'máximo' : 'mínimo'} local, no un ${t.type === 'max' ? 'mínimo' : 'máximo'}.`,
    });
  }
  for (let i = 0; i + 1 < c.pieces.length; i++) {
    const p = c.pieces[i];
    const q = c.pieces[i + 1];
    for (const d of [1, -1] as const) {
      falses.push({
        kind: 'mono',
        dir: d,
        a: p.lo,
        b: q.hi,
        why: r`El intervalo $${fmt.interval(p.lo, q.hi)}$ contiene el cambio de sentido en $x = ${p.hi}$: la gráfica sube en una parte y baja en otra, así que no es ${dirWord(d)} en todo él.`,
      });
    }
  }
  for (const b of c.bends) {
    for (const type of ['max', 'min'] as const) {
      falses.push({
        kind: 'ext',
        type,
        x: b,
        why: r`En $x = ${b}$ hay un vértice, pero la gráfica sigue en el mismo sentido (no cambia de subir a bajar ni al revés), así que no es un extremo.`,
      });
    }
  }
  const good = rng.pick(trues);
  const bad: Claim[] = [];
  const pool = rng.shuffle(falses.filter((k) => !isTrue(c, k) && claimTex(k) !== claimTex(good)));
  // Conviene mezclar afirmaciones de crecimiento y de extremos.
  for (const k of pool) {
    if (bad.length >= 3) break;
    if (bad.some((b) => claimTex(b) === claimTex(k))) continue;
    bad.push(k);
  }
  const options = [good, ...bad].map(claimTex);
  return {
    variant: 'afirmaciones',
    statement: r`La figura muestra la gráfica de una función $f$. ¿Cuál de las siguientes afirmaciones es verdadera?`,
    figure: curveGraph(c, altCurve(c)),
    answer: ans.choice(options, 0),
    seconds: 60,
    hints: [
      r`Revisa las opciones una por una contra la gráfica, recorriéndola de izquierda a derecha.`,
      r`Para que $f$ sea creciente (o decreciente) en un intervalo, la gráfica debe subir (o bajar) en TODO el intervalo, sin cambiar de sentido dentro de él.`,
    ],
    solution: [
      step(
        r`Recorre la gráfica de izquierda a derecha y marca dónde sube (\verde{verde}), dónde baja (\rojo{rojo}) y dónde cambia de sentido.`,
        undefined,
        undefined,
        marked(c, altCurve(c, ' Los tramos que suben están en verde y los que bajan, en rojo; líneas punteadas marcan los cambios de sentido.'), true),
      ),
      step(r`La afirmación verdadera es la que dice que ${claimTex(good)}. ${good.why}`),
      step(r`Las demás son falsas. ${bad.map((k) => `${claimTex(k)}: ${k.why}`).join(' ')}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

/** Función de ejemplo: sube, baja y vuelve a subir. */
const DEMO_VS: [number, number][] = [[-5, -3], [-3, 2], [1, -2], [5, 3]];
const demoFns = (): GraphFn[] =>
  DEMO_VS.slice(0, -1).map(([x0, y0], i) => {
    const [x1, y1] = DEMO_VS[i + 1];
    const m = (y1 - y0) / (x1 - x0);
    return { expr: `(${y1 - y0})/(${x1 - x0})*(x - (${x0})) + (${y0})`, color: m > 0 ? ('verde' as const) : ('rojo' as const), domain: [x0, x1] as [number, number] };
  });

export default defineTopic({
  id: 'funciones/crecimiento-extremos',

  lesson: {
    intro: r`Al recorrer la gráfica de izquierda a derecha, la función puede subir o bajar. Donde sube es **creciente** y donde baja es **decreciente**. Los puntos donde cambia de sentido son **extremos locales**: una cima es un máximo local y un valle es un mínimo local. Esta lectura es la base de la optimización en cálculo.`,

    visual: {
      text: r`Recorre la gráfica de izquierda a derecha, como si caminaras sobre ella. Los tramos \verde{verdes} suben: ahí la función es creciente. Los tramos \rojo{rojos} bajan: ahí es decreciente.

El punto \naranja{naranja} es una cima, un máximo local; el punto \morado{morado} es un valle, un mínimo local. Los intervalos de crecimiento se escriben con los valores de $x$ de los extremos de cada tramo, nunca con alturas.

En la segunda figura hay un vértice que solo cambia la inclinación: la gráfica sigue subiendo, así que no hay extremo ahí.`,
      figures: [
        {
          figure: graph({
            x: WIN_X,
            y: [-5, 5],
            fns: demoFns(),
            points: [
              { x: -5, y: -3, color: 'azul' },
              { x: 5, y: 3, color: 'azul' },
              { x: -3, y: 2, color: 'naranja' },
              { x: 1, y: -2, color: 'morado' },
            ],
            vlines: [
              { at: -3, color: 'naranja', dashed: true },
              { at: 1, color: 'morado', dashed: true },
            ],
            alt: 'Gráfica que sube en verde hasta un punto naranja en menos tres coma dos, baja en rojo hasta un punto morado en uno coma menos dos, y vuelve a subir en verde.',
          }),
          caption: r`\verde{Crece} en $(-5, -3)$ y en $(1, 5)$. \rojo{Decrece} en $(-3, 1)$. \naranja{Máximo local} en $x = -3$; \morado{mínimo local} en $x = 1$.`,
        },
        {
          figure: graph({
            x: WIN_X,
            y: [-5, 5],
            fns: [
              { expr: '(2)/(4)*(x - (-4)) + (-3)', color: 'verde', domain: [-4, 0] },
              { expr: '(4)/(2)*(x - (0)) + (-1)', color: 'verde', domain: [0, 2] },
              { expr: '(-2)/(3)*(x - (2)) + (3)', color: 'rojo', domain: [2, 5] },
            ],
            points: [
              { x: -4, y: -3, color: 'azul' },
              { x: 0, y: -1, color: 'gris' },
              { x: 2, y: 3, color: 'naranja' },
              { x: 5, y: 1, color: 'azul' },
            ],
            alt: 'Gráfica que sube en verde con un vértice gris en cero coma menos uno donde se inclina más, llega a un punto naranja en dos coma tres y luego baja en rojo.',
          }),
          caption: r`En $x = 0$ (punto gris) la gráfica se inclina más, pero sigue subiendo: no es un extremo. El único máximo local está en $x = 2$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que caminas sobre la gráfica de izquierda a derecha, como si fuera una montaña. Cuando vas subiendo, la función es creciente. Cuando vas bajando, es decreciente. ' +
        'El punto donde dejas de subir y empiezas a bajar es una cima, y se llama máximo local. El punto donde dejas de bajar y empiezas a subir es el fondo de un valle, y se llama mínimo local. ' +
        'Para decir dónde crece o decrece la función, solo usas la posición horizontal, es decir, los valores de equis, nunca las alturas. Por eso escribes intervalos con paréntesis, desde donde empieza el tramo hasta donde termina. ' +
        'Y cuidado: un cambio de inclinación no es lo mismo que un cambio de sentido. Si sigues subiendo, aunque ahora subas más rápido, no hay cima ni valle. ' +
        'Se llaman locales porque solo son los más altos o los más bajos en su vecindario, no necesariamente en toda la gráfica.',
      mnemonic: 'Camina de izquierda a derecha: subes, crece; bajas, decrece. Cima, máximo; valle, mínimo.',
      selfTalk: '¿Cómo reconoces, recorriendo una gráfica, la diferencia entre un máximo local y un vértice donde solo cambia la inclinación?',
    },

    reading: {
      text: r`**Definiciones.** Sea $f$ una función e $I$ un intervalo contenido en su dominio.

- $f$ es **creciente** en $I$ si para $x_1 < x_2$ en $I$ se cumple $f(x_1) < f(x_2)$.
- $f$ es **decreciente** en $I$ si para $x_1 < x_2$ en $I$ se cumple $f(x_1) > f(x_2)$.
- $f$ tiene un **máximo local** en $c$ si $f(c) \ge f(x)$ para todo $x$ en algún intervalo abierto que contiene a $c$; el valor $f(c)$ es el valor máximo local.
- $f$ tiene un **mínimo local** en $c$ si $f(c) \le f(x)$ para todo $x$ en algún intervalo abierto que contiene a $c$.

**Procedimiento para leer una gráfica.**

1. Recorre la gráfica de izquierda a derecha y marca los valores de $x$ donde cambia de sentido.
2. Entre esos valores, anota si la gráfica sube (creciente) o baja (decreciente).
3. Escribe los intervalos con valores de $x$.
4. Un máximo local es un cambio de subir a bajar; un mínimo local, de bajar a subir. Da su posición $x$ y su valor $f(x)$.

**Notas.**

- Los intervalos de crecimiento y decrecimiento son conjuntos de valores de $x$, no de $y$.
- Un vértice donde la gráfica sigue en el mismo sentido no es un extremo local.
- En este curso los extremos locales se buscan en el interior de la gráfica, donde puede cambiar de sentido a ambos lados.`,
      terms: [
        { term: 'Función creciente', def: r`Función cuya gráfica sube al recorrerla de izquierda a derecha: a mayor $x$, mayor $f(x)$.` },
        { term: 'Máximo local', def: r`Punto donde la gráfica pasa de subir a bajar; su altura es la mayor en un entorno de ese punto.` },
        { term: 'Mínimo local', def: r`Punto donde la gráfica pasa de bajar a subir; su altura es la menor en un entorno de ese punto.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $a$ en la gráfica de $f(x) = \frac{x^3}{3} - ax$ y recorre cada curva con el dedo de izquierda a derecha. Para cada valor de $a$ contesta: ¿dónde sube y dónde baja?, ¿hay una cima (punto \naranja{naranja}) y un valle (punto \morado{morado})? Prueba con $a = 0$: ¿hay algún extremo local? Después sube $a$ poco a poco y observa cómo se separan la cima y el valle. ¿Qué relación ves entre $a$ y las posiciones de los extremos?`,
      explore: {
        params: [{ name: 'a', label: 'a', min: 0, max: 4, step: 0.5, value: 2 }],
        graph: graph({
          x: [-5, 5],
          y: [-8, 8],
          fns: [{ expr: 'x^3/3 - a*x', color: 'azul' }],
          points: [
            { x: '-sqrt(a)', y: '2*a*sqrt(a)/3', color: 'naranja' },
            { x: 'sqrt(a)', y: '-2*a*sqrt(a)/3', color: 'morado' },
          ],
          alt: 'Curva azul con forma de ese tumbada. Para valores positivos del deslizador tiene una cima en un punto naranja a la izquierda y un valle en un punto morado a la derecha.',
        }),
        readouts: [
          { label: r`Posición de la cima (naranja), $x$`, expr: '-sqrt(a)', decimals: 2 },
          { label: r`Posición del valle (morado), $x$`, expr: 'sqrt(a)', decimals: 2 },
        ],
        prompt: r`Con $a = 0$ los dos puntos se juntan en el origen y la curva solo sube: no hay extremos. Al aumentar $a$, la cima y el valle se separan. ¿Entre cuáles valores de $x$ baja la curva?`,
      },
    },

    formulas: [
      r`x_1 < x_2 \Rightarrow f(x_1) < f(x_2) \quad (\text{creciente})`,
      r`x_1 < x_2 \Rightarrow f(x_1) > f(x_2) \quad (\text{decreciente})`,
      r`\text{máximo local en } c:\ f(c) \ge f(x)\ \text{cerca de } c`,
      r`\text{mínimo local en } c:\ f(c) \le f(x)\ \text{cerca de } c`,
    ],

    mistakes: [
      {
        wrong: r`La función es creciente en $(-2, 3)$, porque ahí la gráfica llega de la altura $-2$ a la altura $3$.`,
        right: r`Creciente en el intervalo de valores de $x$ donde la gráfica sube, por ejemplo $(-5, -3)$.`,
        why: r`Los intervalos de crecimiento hablan de $x$ (posición horizontal), no de alturas. Pregúntate: ¿de qué $x$ a qué $x$ sube la gráfica?`,
      },
      {
        wrong: r`El máximo local es $2$ (o «ocurre en $y = 2$»).`,
        right: r`El máximo local ocurre en $x = -3$ y su valor es $f(-3) = 2$, es decir, en el punto $(-3, 2)$.`,
        why: r`Un extremo tiene dos datos: *dónde* ocurre ($x$) y *cuánto vale* ($y$). Lee con cuidado qué te piden.`,
      },
      {
        wrong: r`Cada vértice de la gráfica es un máximo o un mínimo local.`,
        right: r`Solo es extremo local el vértice donde la gráfica cambia de sentido.`,
        why: r`Si la gráfica sigue subiendo (o sigue bajando) a ambos lados, solo cambió la inclinación. Un extremo exige pasar de subir a bajar o de bajar a subir.`,
      },
    ],

    realWorld: r`Los máximos y mínimos locales aparecen cuando se estudia el mejor momento para vender, el punto de mayor ganancia o la altura máxima de un lanzamiento: se lee en la gráfica dónde la cantidad pasa de aumentar a disminuir.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'extremos':
        return extremos(rng, level);
      case 'afirmaciones':
        return afirmaciones(rng, level);
      default:
        return intervalos(rng, level);
    }
  },
});
