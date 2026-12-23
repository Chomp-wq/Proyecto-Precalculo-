/**
 * Distancia y punto medio: ubicar puntos en el plano, distancia entre dos puntos y punto medio.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac, simplifySqrt, isPerfectSquare } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { WIN6, units } from './_plano';

const VARIANTS = ['ubicar', 'distancia', 'punto-medio', 'extremo-faltante'] as const;
type Variant = (typeof VARIANTS)[number];

const LETTERS = ['A', 'B', 'C', 'D', 'P', 'Q', 'R', 'S'];

/** Cuadrante (1 a 4) de un punto fuera de los ejes; 0 si está sobre un eje. */
function quadrant(x: number, y: number): number {
  if (x === 0 || y === 0) return 0;
  if (x > 0) return y > 0 ? 1 : 4;
  return y > 0 ? 2 : 3;
}

const QUADRANT_NAME = ['', 'I', 'II', 'III', 'IV'];

/** Cómo llegar a (x, y) desde el origen. */
function route(x: number, y: number): string {
  const h = x === 0 ? '' : `${x > 0 ? 'avanza' : 'retrocede'} ${units(x)} ${x > 0 ? 'a la derecha' : 'a la izquierda'}`;
  const v = y === 0 ? '' : `${y > 0 ? 'sube' : 'baja'} ${units(y)}`;
  if (h && v) return `Desde el origen ${h} y luego ${v}.`;
  if (h) return `Como $y = 0$, el punto está sobre el eje $x$: desde el origen ${h}.`;
  return `Como $x = 0$, el punto está sobre el eje $y$: desde el origen ${v}.`;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: ubicar puntos                                                  */
/* -------------------------------------------------------------------------- */

function ubicar(rng: Rng, level: Level): Problem {
  const half = level === 3;
  const count = level === 1 ? 2 : 3;
  const names = rng.pickN(LETTERS, count);
  let pts: [number, number][] = [];
  for (let i = 0; i < 200; i++) {
    const c = (): number => (half ? rng.int(-10, 10) / 2 : rng.int(-5, 5));
    pts = Array.from({ length: count }, (): [number, number] => [c(), c()]);
    const keys = new Set(pts.map((p) => `${p[0]},${p[1]}`));
    if (keys.size !== count) continue;
    if (level === 1) {
      // Dos puntos en cuadrantes distintos, sin tocar los ejes.
      const qs = pts.map(([x, y]) => quadrant(x, y));
      if (qs.some((q) => q === 0) || qs[0] === qs[1]) continue;
    } else {
      // Un punto sobre un eje y los demás fuera de los ejes.
      const onAxis = pts.filter(([x, y]) => x === 0 || y === 0).length;
      if (onAxis !== 1) continue;
      if (pts.some(([x, y]) => x === 0 && y === 0)) continue;
      if (half && !pts.some(([x, y]) => !Number.isInteger(x) || !Number.isInteger(y))) continue;
    }
    break;
  }
  const label = (i: number): string => `${names[i]}${fmt.point(pts[i][0], pts[i][1])}`;
  const list = pts.map((_, i) => `$${label(i)}$`);
  const statement = r`Marca en el plano cartesiano los puntos ${list.slice(0, -1).join(', ')} y ${list[count - 1]}.`;

  const firstQ = pts.findIndex(([x, y]) => quadrant(x, y) > 0);
  const steps = pts.map(([x, y], i) => {
    const q = quadrant(x, y);
    const where =
      q > 0
        ? ` Como $x$ es ${x > 0 ? 'positiva' : 'negativa'} y $y$ es ${y > 0 ? 'positiva' : 'negativa'}, el punto cae en el cuadrante ${QUADRANT_NAME[q]}.`
        : '';
    return step(
      r`Punto $${names[i]}$: la primera coordenada $x = ${fmt.num(x)}$ es el movimiento horizontal y la segunda, $y = ${fmt.num(y)}$, el vertical. ${route(x, y)}${where}`,
      undefined,
      i === firstQ
        ? { prompt: r`¿En qué cuadrante cae $${names[i]}$? Escribe su número (I = 1, II = 2, III = 3, IV = 4).`, answer: ans.num(q) }
        : undefined,
    );
  });
  steps.push(
    step(
      r`Marca cada punto en el lugar al que llegaste. Quedan así:`,
      undefined,
      undefined,
      graph({
        x: WIN6.x,
        y: WIN6.y,
        equalAspect: true,
        points: pts.map(([x, y], i) => ({ x, y, color: 'rojo', label: names[i] })),
        alt: `Plano cartesiano con ${count} puntos rojos marcados: ${names.join(', ')}.`,
      }),
    ),
  );

  return {
    variant: 'ubicar',
    statement,
    answer: ans.plotPoints(pts, { x: WIN6.x, y: WIN6.y, snap: half ? 0.5 : 1 }),
    seconds: 40,
    hints: [
      r`En un par ordenado $(x, y)$ la primera coordenada es horizontal y la segunda es vertical.`,
      r`$x$ positiva: a la derecha; $x$ negativa: a la izquierda. $y$ positiva: hacia arriba; $y$ negativa: hacia abajo.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: distancia entre dos puntos                                     */
/* -------------------------------------------------------------------------- */

function distancia(rng: Rng, level: Level): Problem {
  let x1 = 0, y1 = 0, x2 = 3, y2 = 4;
  for (let i = 0; i < 400; i++) {
    const lim = level === 3 ? 10 : 8;
    x1 = rng.int(-lim, lim);
    y1 = rng.int(-lim, lim);
    if (level === 1) {
      const [a, b] = rng.pick([[3, 4], [4, 3], [6, 8], [8, 6], [5, 12], [12, 5]]);
      x2 = x1 + a * rng.sign();
      y2 = y1 + b * rng.sign();
      if (Math.abs(x2) > 9 || Math.abs(y2) > 9) continue;
      break;
    }
    x2 = rng.int(-lim, lim);
    y2 = rng.int(-lim, lim);
    const n = (x2 - x1) ** 2 + (y2 - y1) ** 2;
    if (x1 === x2 || y1 === y2 || isPerfectSquare(n)) continue;
    if (level === 3 && simplifySqrt(n).coef === 1) continue;
    if (level === 2 && simplifySqrt(n).coef > 1 && rng.bool(0.5)) continue; // en el nivel 2 casi siempre ya viene simplificado
    break;
  }
  const dx = x2 - x1;
  const dy = y2 - y1;
  const n = dx * dx + dy * dy;
  const { coef, radicand } = simplifySqrt(n);
  const perfect = isPerfectSquare(n);
  const root = Math.round(Math.sqrt(n));
  const P1 = fmt.point(x1, y1);
  const P2 = fmt.point(x2, y2);
  const exact = perfect ? String(root) : ex.sqrt(n);

  const finalStep = perfect
    ? step(r`El número bajo la raíz es un cuadrado perfecto, así que la distancia es un entero.`, r`d = \sqrt{${n}} = ${root}`)
    : coef > 1
      ? step(
          r`Simplifica el radical sacando el factor cuadrado más grande: $${n} = ${coef * coef} \cdot ${radicand}$.`,
          r`d = \sqrt{${n}} = \sqrt{${coef * coef} \cdot ${radicand}} = ${fmt.sqrt(n)}`,
        )
      : step(
          r`El número bajo la raíz no tiene factores cuadrados, así que el radical ya está simplificado.`,
          r`d = \sqrt{${n}}`,
        );

  return {
    variant: 'distancia',
    statement: r`Calcula la distancia entre los puntos $A${P1}$ y $B${P2}$. Escribe la respuesta exacta y simplificada (con radical si hace falta).`,
    answer: ans.exact(exact),
    oracle: { kind: 'value', expr: `sqrt(((${x2}) - (${x1}))^2 + ((${y2}) - (${y1}))^2)` },
    seconds: level === 1 ? 60 : 90,
    hints: [
      r`La distancia es la hipotenusa de un triángulo rectángulo cuyos catetos son el cambio en $x$ y el cambio en $y$.`,
      r`$d = \sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}$. Cuida los signos al restar números negativos.`,
    ],
    solution: [
      step(r`Nombra las coordenadas: $(x_1, y_1) = ${P1}$ y $(x_2, y_2) = ${P2}$.`),
      step(
        r`Sustituye en la fórmula de la distancia, que sale del teorema de Pitágoras.`,
        r`d = \sqrt{(${x2} - ${fmt.paren(x1)})^{2} + (${y2} - ${fmt.paren(y1)})^{2}}`,
      ),
      step(
        r`Resta las coordenadas para obtener los dos catetos.`,
        r`d = \sqrt{${fmt.paren(dx)}^{2} + ${fmt.paren(dy)}^{2}}`,
        { prompt: r`¿Cuánto vale $x_2 - x_1$?`, answer: ans.num(dx) },
      ),
      step(
        r`Eleva cada cateto al cuadrado (el signo desaparece) y suma.`,
        r`d = \sqrt{${dx * dx} + ${dy * dy}} = \sqrt{${n}}`,
        { prompt: r`¿Cuánto vale $(x_2 - x_1)^2 + (y_2 - y_1)^2$?`, answer: ans.num(n) },
      ),
      finalStep,
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: punto medio                                                    */
/* -------------------------------------------------------------------------- */

function puntoMedio(rng: Rng, level: Level): Problem {
  const dec = level === 3; // nivel 3: coordenadas decimales (medios), el resultado puede traer cuartos
  let a: [Frac, Frac] = [Frac.of(0), Frac.of(0)];
  let b: [Frac, Frac] = [Frac.of(2), Frac.of(2)];
  for (let i = 0; i < 300; i++) {
    const c = (): Frac => (dec ? Frac.of(rng.int(-19, 19), 2) : Frac.of(rng.int(-9, 9)));
    a = [c(), c()];
    b = [c(), c()];
    if (a[0].equals(b[0]) || a[1].equals(b[1])) continue;
    const sx = a[0].add(b[0]);
    const sy = a[1].add(b[1]);
    if (level === 1 && !(sx.isInt() && sy.isInt() && sx.n % 2 === 0 && sy.n % 2 === 0)) continue;
    if (level === 2 && sx.isInt() && sy.isInt() && sx.n % 2 === 0 && sy.n % 2 === 0) continue;
    if (dec && [a[0], a[1], b[0], b[1]].filter((f) => !f.isInt()).length < 2) continue;
    break;
  }
  const mx = a[0].add(b[0]).div(2);
  const my = a[1].add(b[1]).div(2);
  // En el nivel 3 todo se muestra en decimales (2.5, -0.75); en los demás, enteros y fracciones.
  const show = (f: Frac): string => (dec ? fmt.num(f.toNumber()) : fmt.num(f));
  const showParen = (f: Frac): string => (dec ? fmt.paren(f.toNumber()) : fmt.paren(f));
  const P1 = fmt.point(...a.map(show));
  const P2 = fmt.point(...b.map(show));
  const sumX = a[0].add(b[0]);
  const sumY = a[1].add(b[1]);
  const askAns = (f: Frac) => (dec ? ans.num(f.toNumber()) : ans.frac(f));

  return {
    variant: 'punto-medio',
    statement: dec
      ? r`Halla el punto medio del segmento que une $A${P1}$ y $B${P2}$. Escribe cada coordenada como número decimal.`
      : r`Halla el punto medio del segmento que une $A${P1}$ y $B${P2}$. Escribe cada coordenada como entero o como fracción simplificada.`,
    answer: ans.tuple([mx, my]),
    seconds: dec ? 100 : 60,
    hints: [
      r`El punto medio tiene como coordenadas el promedio de las $x$ y el promedio de las $y$.`,
      r`$M = \left( \frac{x_1 + x_2}{2}, \frac{y_1 + y_2}{2} \right)$. Suma con cuidado los signos.`,
    ],
    solution: [
      step(r`Nombra las coordenadas: $(x_1, y_1) = ${P1}$ y $(x_2, y_2) = ${P2}$.`),
      step(
        r`Calcula la coordenada $x$ del punto medio: el promedio de las dos coordenadas $x$.`,
        r`x_M = \frac{${show(a[0])} + ${showParen(b[0])}}{2} = \frac{${show(sumX)}}{2} = ${show(mx)}`,
        { prompt: r`¿Cuánto vale $x_M$, la coordenada $x$ del punto medio?`, answer: askAns(mx) },
      ),
      step(
        r`Haz lo mismo con las coordenadas $y$.`,
        r`y_M = \frac{${show(a[1])} + ${showParen(b[1])}}{2} = \frac{${show(sumY)}}{2} = ${show(my)}`,
        { prompt: r`¿Cuánto vale $y_M$, la coordenada $y$ del punto medio?`, answer: askAns(my) },
      ),
      step(r`El punto medio es $M = ${fmt.point(show(mx), show(my))}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: extremo faltante a partir del punto medio                      */
/* -------------------------------------------------------------------------- */

function extremoFaltante(rng: Rng, level: Level): Problem {
  let a: [number, number] = [0, 0];
  let m: [Frac, Frac] = [Frac.of(1), Frac.of(1)];
  let b: [Frac, Frac] = [Frac.of(2), Frac.of(2)];
  for (let i = 0; i < 300; i++) {
    a = [rng.int(-8, 8), rng.int(-8, 8)];
    const mc = (): Frac => (level === 3 ? Frac.of(rng.int(-14, 14), 2) : Frac.of(rng.int(-7, 7)));
    m = [mc(), mc()];
    b = [m[0].mul(2).sub(a[0]), m[1].mul(2).sub(a[1])];
    if (b[0].equals(a[0]) && b[1].equals(a[1])) continue;
    if (Math.abs(b[0].toNumber()) > 12 || Math.abs(b[1].toNumber()) > 12) continue;
    if (level === 3 && m[0].isInt() && m[1].isInt()) continue;
    if (b[0].isZero() || b[1].isZero()) continue;
    break;
  }
  const A = fmt.point(a[0], a[1]);
  const M = fmt.point(m[0], m[1]);
  const twoMx = m[0].mul(2);
  const twoMy = m[1].mul(2);

  return {
    variant: 'extremo-faltante',
    statement: r`El punto $M${M}$ es el punto medio del segmento $AB$. Si $A${A}$, halla las coordenadas de $B$.`,
    answer: ans.tuple([b[0], b[1]]),
    seconds: 90,
    hints: [
      r`Llama $B = (x_B, y_B)$ y escribe que el promedio de $x_A$ y $x_B$ es $x_M$ (y lo mismo con $y$).`,
      r`Multiplica por $2$ para quitar el denominador y despeja la coordenada que falta.`,
    ],
    solution: [
      step(
        r`Llama $B = (x_B, y_B)$. Como $M$ es el punto medio, cada coordenada de $M$ es el promedio de las de $A$ y $B$.`,
        r`\frac{${a[0]} + x_B}{2} = ${fmt.num(m[0])}, \qquad \frac{${a[1]} + y_B}{2} = ${fmt.num(m[1])}`,
      ),
      step(
        r`Multiplica por $2$ ambos lados de cada ecuación para quitar el denominador.`,
        r`${a[0]} + x_B = ${fmt.num(twoMx)}, \qquad ${a[1]} + y_B = ${fmt.num(twoMy)}`,
        { prompt: r`¿Cuánto vale $2 x_M$?`, answer: ans.frac(twoMx) },
      ),
      step(
        r`Despeja $x_B$ y $y_B$ restando la coordenada de $A$.`,
        r`x_B = ${fmt.num(twoMx)} - ${fmt.paren(a[0])} = ${fmt.num(b[0])}, \qquad y_B = ${fmt.num(twoMy)} - ${fmt.paren(a[1])} = ${fmt.num(b[1])}`,
      ),
      step(r`Entonces $B = ${fmt.point(b[0], b[1])}$. Comprueba: el promedio de las $x$ es $${fmt.num(m[0])}$ y el de las $y$ es $${fmt.num(m[1])}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'plano/puntos-distancia',

  lesson: {
    intro: r`Cada punto del plano se describe con un par ordenado $(x, y)$: cuánto te mueves en horizontal y cuánto en vertical a partir del origen. Con las coordenadas de dos puntos puedes calcular qué tan lejos están uno del otro (la distancia) y dónde queda el punto exactamente a la mitad del camino (el punto medio). Son las dos herramientas básicas de la geometría analítica.`,

    visual: {
      text: r`Mira el triángulo de la primera figura. Los puntos \rojo{A} y \rojo{B} son los extremos. Para ir de uno al otro avanzas un tramo \naranja{horizontal} y luego un tramo \verde{vertical}: forman los catetos de un triángulo rectángulo, y el segmento \azul{azul} que une los puntos es la hipotenusa. Por Pitágoras:

$$d = \sqrt{(\naranja{x_2 - x_1})^2 + (\verde{y_2 - y_1})^2} = \sqrt{\naranja{3}^2 + \verde{4}^2} = \azul{5}$$

En la segunda figura, el punto \morado{M} está justo en el centro del segmento: su coordenada $x$ es el promedio de las $x$ de los extremos y su coordenada $y$ es el promedio de las $y$.`,
      figures: [
        {
          figure: graph({
            x: [-1, 7],
            y: [-1, 7],
            equalAspect: true,
            segments: [
              { from: [1, 1], to: [4, 1], color: 'naranja', label: r`3` },
              { from: [4, 1], to: [4, 5], color: 'verde', label: r`4` },
              { from: [1, 1], to: [4, 5], color: 'azul', label: r`d = 5` },
            ],
            points: [
              { x: 1, y: 1, color: 'rojo', label: r`A(1, 1)` },
              { x: 4, y: 5, color: 'rojo', label: r`B(4, 5)` },
            ],
            alt: `Triángulo rectángulo con vértices en los puntos uno coma uno, cuatro coma uno y cuatro coma cinco. El cateto horizontal mide tres, el vertical cuatro y la hipotenusa, que une los puntos A y B, mide cinco.`,
          }),
          caption: r`Catetos \naranja{3} y \verde{4}: la distancia entre $A$ y $B$ es $\sqrt{9 + 16} = \azul{5}$.`,
        },
        {
          figure: graph({
            x: [-5, 7],
            y: [-1, 7],
            equalAspect: true,
            segments: [{ from: [-3, 1], to: [5, 5], color: 'azul' }],
            points: [
              { x: -3, y: 1, color: 'rojo', label: r`A(-3, 1)` },
              { x: 5, y: 5, color: 'rojo', label: r`B(5, 5)` },
              { x: 1, y: 3, color: 'morado', label: r`M(1, 3)` },
            ],
            alt: `Segmento azul entre los puntos menos tres coma uno y cinco coma cinco, con su punto medio marcado en morado en uno coma tres.`,
          }),
          caption: r`$M = \left( \frac{-3 + 5}{2}, \frac{1 + 5}{2} \right) = \morado{(1, 3)}$: el promedio de las $x$ y el promedio de las $y$.`,
        },
      ],
    },

    auditory: {
      script:
        'Todo punto del plano se describe con dos números. El primero te dice cuánto te mueves hacia los lados desde el centro; el segundo, cuánto subes o bajas. Primero el de lado, luego el de altura. ' +
        'Ahora, ¿qué tan lejos están dos puntos? Imagina que caminas de uno al otro en forma de escuadra: primero de lado y después hacia arriba. Se forma un triángulo con un ángulo recto, y la distancia directa es la hipotenusa. Aquí entra Pitágoras. ' +
        'Calcula cuánto cambió cada coordenada, eleva al cuadrado esos dos cambios, súmalos y saca la raíz cuadrada. Por ejemplo, tres de lado y cuatro hacia arriba dan raíz de veinticinco, o sea, cinco. ' +
        'El punto medio es todavía más sencillo: es un promedio. Suma las coordenadas de lado y divide entre dos; suma las de altura y divide entre dos. ' +
        'La distancia eleva al cuadrado y saca raíz. El punto medio, solo promedia.',
      mnemonic: 'Distancia: Pitágoras con los cambios. Punto medio: promedio de cada coordenada.',
      selfTalk: '¿Por qué da lo mismo restar las coordenadas en cualquier orden al calcular la distancia? ¿Y por qué en el punto medio las coordenadas se suman en lugar de restarse?',
    },

    reading: {
      text: r`**Definición.** Sean $P_1 = (x_1, y_1)$ y $P_2 = (x_2, y_2)$ dos puntos del plano.

- La **distancia** entre ellos es
$$d(P_1, P_2) = \sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}.$$
- Su **punto medio** es
$$M = \left( \frac{x_1 + x_2}{2}, \frac{y_1 + y_2}{2} \right).$$

La fórmula de la distancia es el teorema de Pitágoras aplicado al triángulo rectángulo de catetos $|x_2 - x_1|$ y $|y_2 - y_1|$.

**Procedimiento (distancia).**

1. Calcula $x_2 - x_1$ y $y_2 - y_1$ (los negativos entre paréntesis al sustituir).
2. Eleva cada diferencia al cuadrado y súmalas.
3. Saca la raíz cuadrada y simplifica el radical si es posible.

**Notas.**

- El orden de los puntos no importa: $(x_2 - x_1)^2 = (x_1 - x_2)^2$.
- $d \geq 0$, y $d = 0$ solo si los dos puntos coinciden.
- Los cuadrantes se numeran I, II, III y IV en sentido contrario a las manecillas del reloj; los puntos sobre los ejes no pertenecen a ningún cuadrante.
- Si conoces el punto medio y un extremo, puedes hallar el otro extremo despejando en las fórmulas del punto medio.`,
      terms: [
        { term: 'Par ordenado', def: r`Pareja $(x, y)$ que ubica un punto: $x$ es la coordenada horizontal y $y$ la vertical.` },
        { term: 'Distancia entre puntos', def: r`Longitud del segmento que los une: $\sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}$.` },
        { term: 'Punto medio', def: r`Punto del segmento que está a igual distancia de ambos extremos; sus coordenadas son los promedios de las de los extremos.` },
      ],
    },

    kinesthetic: {
      activity: r`En papel cuadriculado dibuja unos ejes y marca dos puntos $A$ y $B$ de tu elección. Con una regla, mide cuánto separa a los puntos en horizontal y en vertical, contando cuadros, y calcula la distancia con la fórmula. Luego mide con la regla el segmento $AB$ y compara. Para el punto medio, dobla (o mide) el segmento por la mitad y comprueba que sus coordenadas son los promedios. Después usa el deslizador: mueve $B$ y **predice** la distancia antes de leerla. ¿Cuándo es un número entero?`,
      explore: {
        params: [
          { name: 'p', label: r`x_B`, min: -5, max: 5, step: 1, value: 3 },
          { name: 'q', label: r`y_B`, min: -5, max: 5, step: 1, value: 2 },
        ],
        graph: graph({
          x: [-6, 6],
          y: [-6, 6],
          equalAspect: true,
          segments: [
            { from: [-3, -2], to: ['p', -2], color: 'naranja' },
            { from: ['p', -2], to: ['p', 'q'], color: 'verde' },
            { from: [-3, -2], to: ['p', 'q'], color: 'azul' },
          ],
          points: [
            { x: -3, y: -2, color: 'rojo', label: r`A(-3, -2)` },
            { x: 'p', y: 'q', color: 'rojo', label: r`B` },
            { x: '(p - 3)/2', y: '(q - 2)/2', color: 'morado', label: r`M` },
          ],
          alt: `El punto fijo A en menos tres coma menos dos y un punto B que se mueve con los deslizadores. Un segmento azul los une, con catetos naranja y verde, y un punto morado marca el punto medio.`,
        }),
        readouts: [
          { label: r`Distancia $AB$`, expr: 'sqrt((p + 3)^2 + (q + 2)^2)', decimals: 2 },
          { label: r`Punto medio, coordenada $x$`, expr: '(p - 3)/2', decimals: 1 },
          { label: r`Punto medio, coordenada $y$`, expr: '(q - 2)/2', decimals: 1 },
        ],
        prompt: r`Mueve $B$. Los catetos \naranja{horizontal} y \verde{vertical} cambian; la distancia es la hipotenusa \azul{azul}. Busca posiciones de $B$ donde la distancia sea un entero y el punto medio \morado{M} caiga en un nodo de la cuadrícula.`,
      },
    },

    formulas: [
      r`d = \sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}`,
      r`M = \left( \frac{x_1 + x_2}{2}, \frac{y_1 + y_2}{2} \right)`,
    ],

    mistakes: [
      {
        wrong: r`$\sqrt{3^2 + 4^2} = 3 + 4 = 7$`,
        right: r`$\sqrt{3^2 + 4^2} = \sqrt{9 + 16} = \sqrt{25} = 5$`,
        why: r`La raíz de una suma no es la suma de las raíces. Primero eleva al cuadrado, suma, y solo al final saca la raíz de todo el resultado.`,
      },
      {
        wrong: r`Para $(1, 3)$ y $(5, 7)$: $M = \left( \frac{5 - 1}{2}, \frac{7 - 3}{2} \right) = (2, 2)$`,
        right: r`$M = \left( \frac{1 + 5}{2}, \frac{3 + 7}{2} \right) = (3, 5)$`,
        why: r`El punto medio es un promedio, así que se **suman** las coordenadas. Restar mide cuánto se separan los puntos, no dónde está el centro.`,
      },
      {
        wrong: r`Con $(-2, 5)$ y $(4, -1)$: $x_2 - x_1 = 4 - 2 = 2$`,
        right: r`$x_2 - x_1 = 4 - (-2) = 6$`,
        why: r`Al restar un número negativo el signo cambia: $a - (-b) = a + b$. Escribe los negativos entre paréntesis al sustituir.`,
      },
    ],

    realWorld: r`Los mapas y el GPS calculan distancias entre coordenadas todo el tiempo, y los videojuegos usan la misma fórmula para saber si dos objetos chocan o qué tan lejos está un enemigo.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'distancia':
        return distancia(rng, level);
      case 'punto-medio':
        return puntoMedio(rng, level);
      case 'extremo-faltante':
        return extremoFaltante(rng, level);
      default:
        return ubicar(rng, level);
    }
  },
});
