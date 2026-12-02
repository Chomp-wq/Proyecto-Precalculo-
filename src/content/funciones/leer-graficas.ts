/**
 * Leer la gráfica de una función: valores, soluciones de f(x) = c, dominio, rango e intersecciones.
 */
import { defineTopic, r, ans, step, fmt, graph, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  domainIv,
  ivEx,
  ivTex,
  listTex,
  randComp,
  rangeIv,
  segmentFormula,
  shapeGraph,
  solveEq,
  valueAt,
  type Comp,
  type Shape,
} from './_funciones-b';

const VARIANTS = ['valor', 'ecuacion', 'dominio-rango', 'intersecciones'] as const;
type Variant = (typeof VARIANTS)[number];

/** Descripción accesible (sin símbolos) de una función por partes. */
function altOf(shape: Shape, extra = ''): string {
  const pieces = shape.length === 1 ? 'una sola pieza' : 'dos piezas separadas';
  const open = shape.some((c) => c.openL || c.openR) ? ' Algún extremo termina en un punto abierto (un círculo vacío).' : '';
  return `Gráfica azul formada por tramos rectos, en ${pieces}, con puntos marcados en los vértices y en los extremos.${open}${extra}`;
}

/** Enteros x del dominio donde f(x) es un entero distinto de 0. */
function readableXs(shape: Shape): { x: number; y: number }[] {
  const out: { x: number; y: number }[] = [];
  for (let x = -6; x <= 6; x++) {
    const v = valueAt(shape, x);
    if (v && v.isInt() && v.n !== 0) out.push({ x, y: v.n });
  }
  return out;
}

const isVertexX = (shape: Shape, x: number): boolean => shape.some((c) => c.vs.some(([vx]) => vx === x));

/* -------------------------------------------------------------------------- */
/*  Variante 1: leer f(a)                                                      */
/* -------------------------------------------------------------------------- */

function valor(rng: Rng, level: Level): Problem {
  let shape: Shape = [];
  let picks: { x: number; y: number }[] = [];
  for (let t = 0; t < 300; t++) {
    const comp = randComp(rng, -6, 6, level === 1 ? 2 : rng.int(2, 3), -5, 5, { open: level >= 2 });
    shape = [comp];
    const cands = readableXs(shape).filter((p) => (level === 1 ? isVertexX(shape, p.x) : true));
    if (cands.length < 2) continue;
    const two = rng.pickN(cands, 2);
    if (level === 3 && two[0].y === two[1].y) continue;
    picks = two;
    break;
  }
  const [A, B] = picks;
  const dot = (p: { x: number; y: number }) => ({ x: p.x, y: p.y, color: 'rojo' as const });
  const guide = (p: { x: number; y: number }) => [
    { from: [p.x, 0] as [number, number], to: [p.x, p.y] as [number, number], color: 'naranja' as const, dashed: true },
    { from: [p.x, p.y] as [number, number], to: [0, p.y] as [number, number], color: 'verde' as const, dashed: true },
  ];
  const fig = (ps: { x: number; y: number }[], text: string) =>
    shapeGraph(shape, altOf(shape, text), { points: ps.map(dot), segments: ps.flatMap(guide) });
  const figure = shapeGraph(shape, altOf(shape));

  if (level < 3) {
    const f = segmentFormula(shape, A.x, 'x')!;
    return {
      variant: 'valor',
      statement: r`La figura muestra la gráfica de una función $f$. Halla $f(${A.x})$.`,
      figure,
      answer: ans.num(A.y),
      oracle: { kind: 'value', expr: f, at: { x: A.x } },
      seconds: 30,
      hints: [
        r`Ubica $x = ${A.x}$ en el eje horizontal y muévete en línea recta, hacia arriba o hacia abajo, hasta tocar la gráfica.`,
        r`El valor de $f(${A.x})$ es la altura (la coordenada $y$) del punto donde tocaste la gráfica.`,
      ],
      solution: [
        step(
          r`Para hallar $f(${A.x})$, parte de $x = ${A.x}$ en el eje horizontal y ${A.y > 0 ? 'sube' : 'baja'} hasta tocar la gráfica (línea \naranja{naranja}).`,
          undefined,
          undefined,
          fig([A], ' Una línea punteada naranja va del eje horizontal al punto rojo sobre la gráfica y otra verde, del punto al eje vertical.'),
        ),
        step(
          r`El punto rojo de la gráfica está sobre $x = ${A.x}$. Lee su altura en el eje vertical (línea \verde{verde}): esa altura es el valor de la función.`,
          r`f(${A.x}) = ${A.y}`,
          { prompt: r`¿Cuál es la coordenada $y$ del punto de la gráfica que está sobre $x = ${A.x}$?`, answer: ans.num(A.y) },
        ),
      ],
    };
  }

  const d = A.y - B.y;
  const fa = segmentFormula(shape, A.x, 'u')!;
  const fb = segmentFormula(shape, B.x, 'w')!;
  return {
    variant: 'valor',
    statement: r`La figura muestra la gráfica de una función $f$. Calcula $f(${A.x}) - f(${B.x})$.`,
    figure,
    answer: ans.num(d),
    oracle: { kind: 'value', expr: `(${fa}) - (${fb})`, at: { u: A.x, w: B.x } },
    seconds: 50,
    hints: [
      r`Lee por separado $f(${A.x})$ y $f(${B.x})$: sube o baja desde cada valor de $x$ hasta la gráfica.`,
      r`Resta al final los dos valores que leíste, en el orden que pide el enunciado: primero $f(${A.x})$ y después $f(${B.x})$.`,
    ],
    solution: [
      step(
        r`Lee $f(${A.x})$: desde $x = ${A.x}$ ${A.y > 0 ? 'sube' : 'baja'} hasta la gráfica y mira la altura.`,
        r`f(${A.x}) = ${A.y}`,
        { prompt: r`¿Cuánto vale $f(${A.x})$?`, answer: ans.num(A.y) },
        fig([A], ' Línea punteada del eje horizontal al punto rojo.'),
      ),
      step(
        r`Lee $f(${B.x})$ de la misma manera.`,
        r`f(${B.x}) = ${B.y}`,
        { prompt: r`¿Cuánto vale $f(${B.x})$?`, answer: ans.num(B.y) },
        fig([B], ' Línea punteada del eje horizontal al punto rojo.'),
      ),
      step(
        r`Resta en el orden pedido. Cuidado con los signos: restar un número negativo es sumar.`,
        r`f(${A.x}) - f(${B.x}) = ${A.y} - ${fmt.paren(B.y)} = ${d}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: resolver f(x) = c con la gráfica                               */
/* -------------------------------------------------------------------------- */

function ecuacion(rng: Rng, level: Level): Problem {
  let shape: Shape = [];
  let c = 0;
  let sols: Frac[] = [];
  for (let t = 0; t < 400; t++) {
    const comp = randComp(rng, -6, 6, level === 1 ? 3 : rng.int(3, 4), -5, 5, { open: level >= 2 });
    shape = [comp];
    const ys = [...new Set(comp.vs.map((v) => v[1]))].filter((y) => y !== 0);
    if (ys.length === 0) continue;
    // En el nivel 3 conviene que la recta pase por un punto abierto (que no cuenta).
    const openYs: number[] = [];
    if (comp.openL) openYs.push(comp.vs[0][1]);
    if (comp.openR) openYs.push(comp.vs[comp.vs.length - 1][1]);
    const pool = level === 3 && openYs.length ? openYs : ys;
    c = rng.pick(pool);
    const s = solveEq(shape, c);
    if (!s || s.length < 1 || s.length > 3 || s.some((q) => !q.isInt())) continue;
    if (level === 1 && s.length > 2) continue;
    if (level >= 2 && s.length < 2 && rng.bool(0.6)) continue;
    sols = s;
    break;
  }
  const xs = sols.map((q) => q.n);
  const line = { at: c, color: 'naranja' as const, dashed: true };
  const withLine = (extra = '', hi = false) =>
    shapeGraph(shape, altOf(shape, extra), {
      hlines: [line],
      points: hi ? xs.map((x) => ({ x, y: c, color: 'rojo' as const })) : [],
    });
  const openHit = level === 3 && shape[0].vs.some((v, i, a) => ((i === 0 && shape[0].openL) || (i === a.length - 1 && shape[0].openR)) && v[1] === c);
  return {
    variant: 'ecuacion',
    statement: r`La figura muestra la gráfica de una función $f$. Halla todos los valores de $x$ para los que $f(x) = ${c}$.`,
    figure: shapeGraph(shape, altOf(shape)),
    answer: ans.set(xs, { label: 'x' }),
    seconds: 45,
    hints: [
      r`$f(x) = ${c}$ significa que la altura de la gráfica es ${c}. Traza (con la vista) una línea horizontal a la altura $y = ${c}$.`,
      r`Cada punto donde esa línea toca la gráfica da una solución: lee su coordenada $x$.${shape[0].openL || shape[0].openR ? ' Un punto abierto no pertenece a la gráfica, así que no cuenta.' : ''}`,
    ],
    solution: [
      step(
        r`Que $f(x) = ${c}$ quiere decir que buscamos los puntos de la gráfica cuya altura es ${c}. Traza la línea horizontal $y = ${c}$ (naranja).`,
        r`y = ${c}`,
        undefined,
        withLine(' Una línea horizontal punteada naranja cruza la gráfica.'),
      ),
      step(
        r`Marca los puntos donde la línea toca la gráfica${openHit ? ' (si toca un punto abierto, ese no cuenta porque no pertenece a la gráfica)' : ''}. Hay ${xs.length === 1 ? 'uno' : xs.length === 2 ? 'dos' : 'tres'}.`,
        undefined,
        { prompt: r`¿En cuántos puntos de la gráfica la altura es ${c}?`, answer: ans.num(xs.length) },
        withLine(' Los puntos rojos marcan donde la línea cruza la gráfica.', true),
      ),
      step(r`Lee la coordenada $x$ de cada punto: son las soluciones.`, r`x = ${listTex(sols)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: dominio y rango                                                */
/* -------------------------------------------------------------------------- */

function dominioRango(rng: Rng, level: Level): Problem {
  let shape: Shape = [];
  for (let t = 0; t < 300; t++) {
    if (level < 3) {
      shape = [randComp(rng, -6, 6, level === 1 ? 2 : rng.int(2, 3), -5, 5, { open: level === 2, flat: level === 2 })];
    } else {
      const c1 = randComp(rng, -6, -2, 2, -5, 5, { open: true, spread: 2 });
      const end1 = c1.vs[c1.vs.length - 1][0];
      const c2 = randComp(rng, Math.max(end1 + 1, -1), 6, 2, -5, 5, { open: true, spread: 2 });
      if (c2.vs[0][0] <= end1) continue;
      shape = [c1, c2];
    }
    // Evita piezas de un solo punto y rangos triviales.
    const rg = rangeIv(shape);
    if (rg.some((v) => v.lo === v.hi)) continue;
    break;
  }
  const dom = domainIv(shape);
  const rng_ = rangeIv(shape);
  const domSegs = dom.map((v) => ({ from: [v.lo, 0] as [number, number], to: [v.hi, 0] as [number, number], color: 'naranja' as const }));
  const ranSegs = rng_.map((v) => ({ from: [0, v.lo] as [number, number], to: [0, v.hi] as [number, number], color: 'verde' as const }));
  const domainAnswer = ans.interval(ivEx(dom));
  const rangeAnswer = ans.interval(ivEx(rng_));
  const endNote = shape.some((c) => c.openL || c.openR)
    ? r` Fíjate en los extremos: un punto cerrado se incluye (corchete) y uno abierto no (paréntesis).`
    : r` Los extremos son puntos cerrados, así que se incluyen (corchete).`;
  const join = shape.length > 1 ? r` La gráfica tiene dos piezas, así que el dominio se escribe como una unión de intervalos.` : '';
  return {
    variant: 'dominio-rango',
    statement: r`La figura muestra la gráfica de una función $f$. Escribe el dominio y el rango de $f$ en notación de intervalos.`,
    figure: shapeGraph(shape, altOf(shape)),
    answer: ans.multi([
      [r`Dominio`, domainAnswer],
      [r`Rango`, rangeAnswer],
    ]),
    seconds: level === 3 ? 100 : 70,
    hints: [
      r`El dominio son los valores de $x$ donde existe la gráfica: mira de qué posición a qué posición se extiende en horizontal.`,
      r`El rango son las alturas $y$ que alcanza la gráfica: busca el punto más bajo y el más alto.${endNote}`,
    ],
    solution: [
      step(
        r`El **dominio** es la «sombra» de la gráfica sobre el eje horizontal (naranja): todos los valores de $x$ donde hay un punto de la gráfica.${join}${endNote}`,
        r`\text{Dominio} = ${ivTex(dom)}`,
        { prompt: r`¿Cuál es el dominio de $f$?`, answer: ans.interval(ivEx(dom)) },
        shapeGraph(shape, altOf(shape, ' Segmentos naranjas sobre el eje horizontal marcan el dominio.'), { segments: domSegs }),
      ),
      step(
        r`El **rango** es la «sombra» sobre el eje vertical (verde): todas las alturas que alcanza la gráfica, de la más baja a la más alta. Un extremo abierto solo excluye esa altura si ningún otro punto de la gráfica la alcanza.`,
        r`\text{Rango} = ${ivTex(rng_)}`,
        { prompt: r`¿Cuál es el rango de $f$?`, answer: ans.interval(ivEx(rng_)) },
        shapeGraph(shape, altOf(shape, ' Segmentos verdes sobre el eje vertical marcan el rango.'), { segments: ranSegs }),
      ),
      step(r`Resumen: el dominio habla de $x$ (horizontal) y el rango habla de $y$ (vertical).`, r`\text{Dom}(f) = ${ivTex(dom)}, \qquad \text{Rango}(f) = ${ivTex(rng_)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: intersecciones con los ejes                                    */
/* -------------------------------------------------------------------------- */

function intersecciones(rng: Rng, level: Level): Problem {
  let shape: Shape = [];
  let k = 0;
  let zeros: Frac[] = [];
  for (let t = 0; t < 600; t++) {
    const comp: Comp = randComp(rng, -6, 6, level === 1 ? 3 : rng.int(3, 4), -5, 5, { open: level === 3 });
    shape = [comp];
    const v0 = valueAt(shape, 0);
    if (!v0 || !v0.isInt() || v0.n === 0) continue;
    const z = solveEq(shape, 0);
    if (!z || z.length < 1 || z.length > 3 || z.some((q) => !q.isInt())) continue;
    if (level >= 2 && z.length < 2) continue;
    k = v0.n;
    zeros = z;
    break;
  }
  const xs = zeros.map((q) => q.n);
  const withPts = (which: 'y' | 'x', extra: string) =>
    shapeGraph(shape, altOf(shape, extra), {
      points: which === 'y' ? [{ x: 0, y: k, color: 'morado' }] : xs.map((x) => ({ x, y: 0, color: 'rojo' as const })),
    });
  return {
    variant: 'intersecciones',
    statement: r`La figura muestra la gráfica de una función $f$. Halla la intersección con el eje $y$ y los valores de $x$ de las intersecciones con el eje $x$.`,
    figure: shapeGraph(shape, altOf(shape)),
    answer: ans.multi([
      [r`Intersección con el eje $y$`, ans.tuple([0, k])],
      [r`Valores de $x$ de las intersecciones con el eje $x$`, ans.set(xs, { label: 'x' })],
    ]),
    seconds: 70,
    hints: [
      r`La intersección con el eje $y$ ocurre en $x = 0$: lee la altura de la gráfica sobre el origen horizontal.`,
      r`Las intersecciones con el eje $x$ son los puntos de la gráfica con altura $0$: donde la gráfica cruza o toca el eje horizontal.`,
    ],
    solution: [
      step(
        r`La intersección con el eje $y$ está en $x = 0$ (punto \morado{morado}). Sube o baja desde $x = 0$ hasta la gráfica y lee la altura: $f(0) = ${k}$.`,
        r`(0,\ f(0)) = ${fmt.point(0, k)}`,
        { prompt: r`¿Cuál es el punto donde la gráfica corta al eje $y$?`, answer: ans.tuple([0, k]) },
        withPts('y', ' Un punto morado marca donde la gráfica corta al eje vertical.'),
      ),
      step(
        r`Las intersecciones con el eje $x$ son los puntos de la gráfica con $y = 0$ (puntos \rojo{rojos}). Hay ${xs.length === 1 ? 'una' : xs.length === 2 ? 'dos' : 'tres'}.`,
        undefined,
        { prompt: r`¿En cuántos puntos corta la gráfica al eje $x$?`, answer: ans.num(xs.length) },
        withPts('x', ' Puntos rojos marcan donde la gráfica corta al eje horizontal.'),
      ),
      step(r`Lee la coordenada $x$ de cada punto rojo: son los valores de $x$ con $f(x) = 0$ (los ceros de la función).`, r`x = ${listTex(zeros)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

/** Función de ejemplo de la lección. */
const DEMO: Shape = [{ vs: [[-4, -2], [-2, 2], [0, -2], [4, 2]], openL: false, openR: true }];

export default defineTopic({
  id: 'funciones/leer-graficas',

  lesson: {
    intro: r`La gráfica de una función reúne todos los puntos $(x, f(x))$: la posición horizontal es la entrada y la altura es la salida. Con solo mirarla puedes leer el valor $f(a)$ en cualquier $x$, saber qué valores de $x$ usa la función (el **dominio**), qué alturas alcanza (el **rango**) y dónde corta a los ejes.`,

    visual: {
      text: r`En todas las figuras es la misma función. Para leer un valor, parte de $x$ en el eje horizontal y muévete en vertical (\naranja{línea naranja}) hasta tocar la gráfica; luego mira la altura en el eje vertical (\verde{línea verde}).

El \naranja{dominio} es la sombra de la gráfica sobre el eje horizontal, y el \verde{rango} es su sombra sobre el eje vertical. Un punto cerrado se incluye y un punto abierto no. Por último, los puntos \rojo{rojos} son donde la gráfica corta al eje $x$ (altura $0$) y el punto \morado{morado} es donde corta al eje $y$ (en $x = 0$).`,
      figures: [
        {
          figure: shapeGraph(DEMO, `Gráfica azul de tramos rectos. Desde el valor uno del eje horizontal baja una línea punteada naranja hasta la gráfica, y desde ese punto una línea verde llega al eje vertical.`, {
            points: [{ x: 1, y: -1, color: 'rojo' }],
            segments: [
              { from: [1, 0], to: [1, -1], color: 'naranja', dashed: true },
              { from: [1, -1], to: [0, -1], color: 'verde', dashed: true },
            ],
          }),
          caption: r`Para $f(1)$: desde $x = 1$ bajas por la \naranja{línea naranja} hasta la gráfica y lees la altura en la \verde{verde}: $f(1) = -1$.`,
        },
        {
          figure: shapeGraph(DEMO, `La misma gráfica con un segmento naranja sobre el eje horizontal, de menos cuatro a cuatro, y un segmento verde sobre el eje vertical, de menos dos a dos.`, {
            segments: [
              { from: [-4, 0], to: [4, 0], color: 'naranja' },
              { from: [0, -2], to: [0, 2], color: 'verde' },
            ],
          }),
          caption: r`\naranja{Dominio} $= [-4, 4)$: el extremo derecho es un punto abierto. \verde{Rango} $= [-2, 2]$: la altura $-2$ se alcanza en $x = -4$ y la altura $2$ en $x = -2$.`,
        },
        {
          figure: shapeGraph(DEMO, `La misma gráfica con puntos rojos donde corta al eje horizontal, en menos tres, menos uno y dos, y un punto morado donde corta al eje vertical, en cero coma menos dos.`, {
            points: [
              { x: -3, y: 0, color: 'rojo' },
              { x: -1, y: 0, color: 'rojo' },
              { x: 2, y: 0, color: 'rojo' },
              { x: 0, y: -2, color: 'morado' },
            ],
          }),
          caption: r`\rojo{Ceros}: $x = -3,\ -1,\ 2$ (donde $f(x) = 0$). \morado{Intersección con el eje $y$}: $(0, -2)$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina la gráfica como un paisaje visto de lado. Para saber cuánto vale la función en una posición, ubícate en esa posición del eje horizontal y camina en línea recta, hacia arriba o hacia abajo, hasta tocar la curva. La altura a la que llegas es el valor de la función. ' +
        'El dominio es la sombra de la gráfica sobre el eje horizontal: todas las posiciones donde la curva existe. El rango es la sombra sobre el eje vertical: todas las alturas que la curva alcanza. ' +
        'Si un extremo termina en un círculo vacío, ese punto no cuenta, y en el intervalo se escribe con paréntesis. Si el círculo está lleno, sí cuenta, y se escribe con corchete. ' +
        'Las intersecciones con el eje horizontal son los lugares donde la altura es cero. La intersección con el eje vertical es la altura que tiene la gráfica justo en la posición cero. ' +
        'Recuerda: el dominio habla de la horizontal, el rango habla de la vertical.',
      mnemonic: 'Dominio: sombra horizontal. Rango: sombra vertical. Primero la posición, luego la altura.',
      selfTalk: '¿Cómo le explicarías a alguien, sin usar fórmulas, la diferencia entre el dominio y el rango de una gráfica?',
    },

    reading: {
      text: r`**Definición.** La gráfica de una función $f$ es el conjunto de puntos $(x, f(x))$ del plano, con $x$ en el dominio de $f$. Cada valor de $x$ del dominio tiene exactamente un punto sobre él.

**Qué se lee en una gráfica.**

1. **Valor de la función.** $f(a)$ es la coordenada $y$ del punto de la gráfica que está sobre $x = a$. Si no hay ningún punto sobre $x = a$, entonces $a$ no está en el dominio.
2. **Ecuación $f(x) = c$.** Sus soluciones son las coordenadas $x$ de los puntos de la gráfica con altura $c$ (donde la recta horizontal $y = c$ corta la gráfica).
3. **Dominio.** Valores de $x$ que cubre la gráfica, de izquierda a derecha.
4. **Rango.** Valores de $y$ que alcanza la gráfica, de abajo hacia arriba.
5. **Intersecciones.** Con el eje $y$: el punto $(0, f(0))$, que existe solo si $0$ está en el dominio. Con el eje $x$: los puntos $(x, 0)$ con $f(x) = 0$; esos valores de $x$ se llaman *ceros* de $f$.

**Notas.**

- Un punto cerrado pertenece a la gráfica (corchete); un punto abierto no (paréntesis).
- Si la gráfica tiene varias piezas, el dominio y el rango pueden ser uniones de intervalos.
- Una gráfica puede tener a lo más una intersección con el eje $y$, pero varias con el eje $x$.`,
      terms: [
        { term: 'Dominio', def: r`Conjunto de valores de $x$ para los que la función está definida; en la gráfica, su proyección sobre el eje horizontal.` },
        { term: 'Rango', def: r`Conjunto de valores $f(x)$ que toma la función; en la gráfica, su proyección sobre el eje vertical.` },
        { term: 'Cero de una función', def: r`Valor de $x$ con $f(x) = 0$; es la coordenada $x$ de una intersección con el eje horizontal.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $a$ para recorrer la gráfica de $f$ y observa cómo cambia la altura $f(a)$ (línea \verde{verde}). Después sube o baja la línea \naranja{naranja} con el deslizador $c$. Tu reto: 1) deja $a$ en $0$ y anota $f(0)$; 2) elige un valor de $c$ y mueve $a$ hasta que el punto toque la línea naranja: ¿cuántas posiciones de $a$ lo consiguen?; 3) baja $c$ hasta que la línea apenas toque la gráfica y luego un poco más: ¿qué pasa con las soluciones de $f(x) = c$ y qué dice eso del rango?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -4, max: 4, step: 0.5, value: 1 },
          { name: 'c', label: 'c', min: -2, max: 6, step: 0.5, value: 2 },
        ],
        graph: graph({
          x: [-6, 6],
          y: [-4, 8],
          fns: [{ expr: 'x^2/2 - 2', color: 'azul' }],
          hlines: [{ at: 'c', color: 'naranja', dashed: true }],
          segments: [{ from: ['a', 0], to: ['a', 'a^2/2 - 2'], color: 'verde', dashed: true }],
          points: [{ x: 'a', y: 'a^2/2 - 2', color: 'rojo' }],
          alt: 'Parábola azul que abre hacia arriba con vértice en cero coma menos dos, una línea horizontal naranja a la altura c y un punto rojo sobre la curva en la posición a, con un segmento verde que lo une al eje horizontal.',
        }),
        readouts: [
          { label: r`Altura de la curva, $f(a)$`, expr: 'a^2/2 - 2', decimals: 2 },
          { label: r`Altura de la línea naranja, $c$`, expr: 'c', decimals: 1 },
        ],
        prompt: r`Mueve $a$ hasta que $f(a)$ sea igual a $c$. Fíjate en que casi siempre hay \rojo{dos} posiciones posibles, y en que si $c < -2$ no hay ninguna: la curva nunca baja de $-2$.`,
      },
    },

    formulas: [
      r`f(a) = \text{altura de la gráfica sobre } x = a`,
      r`f(x) = c \iff \text{la gráfica toca la recta horizontal } y = c`,
      r`\text{Intersección con el eje } y:\ (0,\ f(0))`,
      r`\text{Ceros de } f:\ f(x) = 0`,
    ],

    mistakes: [
      {
        wrong: r`Para hallar $f(3)$ se busca $y = 3$ en el eje vertical y se lee la $x$ de ese punto.`,
        right: r`Para hallar $f(3)$ se parte de $x = 3$ y se lee la altura $y$ del punto de la gráfica.`,
        why: r`Se intercambian los ejes. En $f(a)$ el número $a$ siempre es la entrada, es decir, la posición horizontal. La salida es la altura.`,
      },
      {
        wrong: r`Si la gráfica va de la altura $-2$ a la altura $2$, el dominio es $[-2, 2]$.`,
        right: r`Esas son las alturas, así que describen el rango: $[-2, 2]$. El dominio se lee en el eje horizontal.`,
        why: r`El dominio habla de $x$ (horizontal) y el rango de $y$ (vertical). Antes de escribir un intervalo pregúntate: ¿estoy mirando de izquierda a derecha o de abajo hacia arriba?`,
      },
      {
        wrong: r`La gráfica termina en un punto abierto en $x = 4$, y escribo el dominio como $[-4, 4]$.`,
        right: r`$[-4, 4)$`,
        why: r`Un punto abierto no pertenece a la gráfica, así que $4$ no está en el dominio. Corchete para el círculo lleno, paréntesis para el círculo vacío.`,
      },
    ],

    realWorld: r`Las gráficas de temperatura contra hora, de saldo de una cuenta contra mes o de velocidad contra tiempo se leen exactamente así: «¿cuánto valía a las 3?» es un valor, y «¿cuándo llegó a 20°?» es resolver $f(x) = c$.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'ecuacion':
        return ecuacion(rng, level);
      case 'dominio-rango':
        return dominioRango(rng, level);
      case 'intersecciones':
        return intersecciones(rng, level);
      default:
        return valor(rng, level);
    }
  },
});
