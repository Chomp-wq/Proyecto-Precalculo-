/**
 * TEMA EJEMPLAR — sirve de modelo para todos los demás (ver docs/GUIA_CONTENIDO.md).
 * Pendiente de una recta: calcularla a partir de dos puntos o de la gráfica, e interpretarla.
 */
import { defineTopic, r, ans, step, fmt, graph, Frac, gcd } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';

const VARIANTS = ['dos-puntos', 'desde-grafica', 'coordenada-faltante', 'horizontal-vertical'] as const;
type Variant = (typeof VARIANTS)[number];

/** Frase que interpreta una pendiente p/q (ya reducida, q > 0). */
function meaning(p: number, q: number): string {
  const verb = p > 0 ? 'sube' : 'baja';
  const rise = Math.abs(p);
  return q === 1
    ? `por cada unidad que avanzas hacia la derecha, la recta ${verb} ${rise}`
    : `por cada ${q} unidades que avanzas hacia la derecha, la recta ${verb} ${rise}`;
}

/** `\frac{dy}{dx} = reducida`, sin repetir la fracción cuando ya está reducida. */
function slopeChain(dy: number, dx: number): string {
  if (dx === 1) return `${dy}`;
  const raw = r`\frac{${dy}}{${dx}}`;
  const reduced = fmt.frac(dy, dx);
  const alreadyReduced = dx > 0 && gcd(Math.abs(dy), dx) === 1 && dx !== 1;
  return alreadyReduced ? raw : `${raw} = ${reduced}`;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: pendiente a partir de dos puntos                               */
/* -------------------------------------------------------------------------- */

function dosPuntos(rng: Rng, level: Level): Problem {
  // Nivel 1: primer cuadrante y pendiente entera. Nivel 2: cualquier cuadrante.
  // Nivel 3: coordenadas con medios, para trabajar con fracciones.
  let x1 = 1, y1 = 2, x2 = 3, y2 = 6;
  for (let i = 0; i < 200; i++) {
    const lo = level === 1 ? 0 : -8;
    x1 = rng.int(lo, 8);
    y1 = rng.int(lo, 8);
    x2 = rng.int(lo, 8);
    y2 = rng.int(lo, 8);
    if (x1 === x2 || y1 === y2) continue;
    if (level === 1 && (y2 - y1) % (x2 - x1) !== 0) continue;
    if (level >= 2 && (y2 - y1) % (x2 - x1) === 0 && rng.bool(0.7)) continue; // casi siempre fracción
    break;
  }

  const half = level === 3;
  // En el nivel 3 cada coordenada se divide entre 2 (aparecen medios); la pendiente no cambia.
  const X1 = half ? Frac.of(x1, 2) : Frac.of(x1);
  const Y1 = half ? Frac.of(y1, 2) : Frac.of(y1);
  const X2 = half ? Frac.of(x2, 2) : Frac.of(x2);
  const Y2 = half ? Frac.of(y2, 2) : Frac.of(y2);

  const dY = Y2.sub(Y1);
  const dX = X2.sub(X1);
  const m = dY.div(dX);
  const P1 = fmt.point(X1, Y1);
  const P2 = fmt.point(X2, Y2);

  return {
    variant: 'dos-puntos',
    statement: r`Calcula la pendiente de la recta que pasa por los puntos $${P1}$ y $${P2}$. Escribe tu respuesta como entero o como fracción simplificada.`,
    answer: ans.frac(m.n, m.d),
    seconds: half ? 90 : 50,
    hints: [
      r`La pendiente es el cambio en $y$ dividido entre el cambio en $x$: $m = \frac{y_2 - y_1}{x_2 - x_1}$.`,
      r`Resta en el mismo orden arriba y abajo, y ten cuidado al restar un número negativo: $a - (-b) = a + b$.`,
    ],
    solution: [
      step(
        r`Nombra los puntos: $(x_1, y_1) = ${P1}$ y $(x_2, y_2) = ${P2}$. No importa cuál elijas como primero, siempre que uses el mismo orden arriba y abajo.`,
      ),
      step(
        r`Calcula el cambio vertical: cuánto cambia $y$ al ir del primer punto al segundo.`,
        r`y_2 - y_1 = ${fmt.num(Y2)} - ${fmt.paren(Y1)} = ${fmt.num(dY)}`,
        { prompt: r`¿Cuánto vale $y_2 - y_1$?`, answer: ans.frac(dY.n, dY.d) },
      ),
      step(
        r`Calcula el cambio horizontal: cuánto cambia $x$, en el mismo orden.`,
        r`x_2 - x_1 = ${fmt.num(X2)} - ${fmt.paren(X1)} = ${fmt.num(dX)}`,
        { prompt: r`¿Cuánto vale $x_2 - x_1$?`, answer: ans.frac(dX.n, dX.d) },
      ),
      step(
        r`Divide el cambio vertical entre el horizontal y simplifica.`,
        half
          ? dX.equals(1)
            ? r`m = ${fmt.num(m)}`
            : r`m = \frac{${fmt.num(dY)}}{${fmt.num(dX)}} = ${fmt.num(m)}`
          : r`m = ${slopeChain(dY.n, dX.n)}`,
      ),
      step(r`La pendiente es $m = ${fmt.num(m)}$: ${meaning(m.n, m.d)}.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: pendiente leída de la gráfica                                  */
/* -------------------------------------------------------------------------- */

function desdeGrafica(rng: Rng, level: Level): Problem {
  // Pendiente p/q reducida; dos puntos de la cuadrícula A y B = A + (q, p).
  let p = 2, q = 1, ax = -1, ay = -2;
  for (let i = 0; i < 200; i++) {
    q = level === 1 ? 1 : rng.int(1, 4);
    p = rng.intNZ(-4, 4);
    if (gcd(Math.abs(p), q) !== 1) continue;
    ax = rng.int(-4, 4 - q);
    ay = rng.int(-4, 4);
    const by = ay + p;
    if (by < -5 || by > 5) continue;
    break;
  }
  const bx = ax + q;
  const by = ay + p;
  const m = Frac.of(p, q);
  // Recta por A con pendiente p/q, en sintaxis del motor (solo para dibujarla).
  const line = `(${p})/(${q})*(x - (${ax})) + (${ay})`;
  const showLabels = level === 1;

  return {
    variant: 'desde-grafica',
    statement: r`La gráfica muestra una recta y dos de sus puntos. ¿Cuál es la pendiente de la recta? Escribe tu respuesta como entero o como fracción simplificada.`,
    figure: graph({
      x: [-6, 6],
      y: [-6, 6],
      equalAspect: true,
      fns: [{ expr: line, color: 'azul' }],
      points: [
        { x: ax, y: ay, color: 'rojo', label: showLabels ? fmt.point(ax, ay) : undefined },
        { x: bx, y: by, color: 'rojo', label: showLabels ? fmt.point(bx, by) : undefined },
      ],
      alt: `Una recta azul en un plano cartesiano de menos seis a seis, con dos puntos rojos marcados sobre ella en cruces de la cuadrícula.`,
    }),
    answer: ans.frac(p, q),
    seconds: 45,
    hints: [
      r`Lee las coordenadas de los dos puntos marcados; cada cuadro vale una unidad.`,
      r`Cuenta cuánto sube o baja la recta (cambio vertical) y cuánto avanza hacia la derecha (cambio horizontal) al ir de un punto al otro.`,
    ],
    solution: [
      step(
        r`Lee las coordenadas de los dos puntos marcados: el de la izquierda es $${fmt.point(ax, ay)}$ y el de la derecha es $${fmt.point(bx, by)}$.`,
      ),
      step(
        r`Ve del punto izquierdo al derecho. Horizontalmente avanzas $${q}$ ${q === 1 ? 'unidad' : 'unidades'}; verticalmente ${p > 0 ? 'subes' : 'bajas'} $${Math.abs(p)}$, es decir, el cambio en $y$ es $${p}$.`,
        r`\text{cambio vertical} = ${p}, \qquad \text{cambio horizontal} = ${q}`,
        { prompt: r`¿Cuál es el cambio vertical (con signo) al ir del punto izquierdo al derecho?`, answer: ans.num(p) },
      ),
      step(
        q === 1
          ? r`Como el cambio horizontal es $1$, la pendiente es igual al cambio vertical.`
          : r`Divide el cambio vertical entre el cambio horizontal.`,
        q === 1 ? r`m = ${p}` : r`m = \frac{${p}}{${q}}`,
      ),
      step(
        r`La pendiente es $m = ${fmt.num(m)}$. Tiene sentido: la recta ${p > 0 ? 'sube de izquierda a derecha, así que la pendiente es positiva' : 'baja de izquierda a derecha, así que la pendiente es negativa'}.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: hallar una coordenada conociendo la pendiente                  */
/* -------------------------------------------------------------------------- */

function coordenadaFaltante(rng: Rng, level: Level): Problem {
  // m = p/q reducida; x2 - x1 es múltiplo de q para que k sea entero.
  const q = level === 1 ? 1 : rng.int(2, 4);
  let p = rng.intNZ(-5, 5);
  for (let i = 0; i < 50 && gcd(Math.abs(p), q) !== 1; i++) p = rng.intNZ(-5, 5);
  if (gcd(Math.abs(p), q) !== 1) p = 1;
  const x1 = rng.int(-5, 5);
  const y1 = rng.intNZ(-6, 6);
  // Con q = 1 se evita dx = ±1 para no dejar denominadores triviales («÷ 1»).
  const dx = q * rng.intNZ(-3, 3, q === 1 ? [1, -1] : []);
  const x2 = x1 + dx;
  const k = y1 + (p * dx) / q;
  const m = Frac.of(p, q);
  const mTex = fmt.num(m);

  return {
    variant: 'coordenada-faltante',
    statement: r`La recta que pasa por los puntos $${fmt.point(x1, y1)}$ y $(${x2}, k)$ tiene pendiente $m = ${mTex}$. Halla el valor de $k$.`,
    answer: ans.num(k),
    oracle: { kind: 'roots', lhs: `(k - (${y1}))/((${x2}) - (${x1}))`, rhs: m.toExpr(), var: 'k' },
    seconds: 80,
    hints: [
      r`Escribe la fórmula de la pendiente con los dos puntos y tendrás una ecuación donde la incógnita es $k$.`,
      r`Multiplica ambos lados por el denominador para despejar $k$.`,
    ],
    solution: [
      step(
        r`Sustituye los dos puntos en la fórmula de la pendiente e iguala al valor conocido.`,
        r`\frac{k - ${fmt.paren(y1)}}{${x2} - ${fmt.paren(x1)}} = ${mTex}`,
      ),
      step(
        r`Simplifica el denominador.`,
        r`\frac{k - ${fmt.paren(y1)}}{${dx}} = ${mTex}`,
        { prompt: r`¿Cuánto vale el cambio horizontal $x_2 - x_1$?`, answer: ans.num(dx) },
      ),
      step(
        r`Multiplica ambos lados por $${dx}$ para eliminar el denominador.`,
        r`k - ${fmt.paren(y1)} = ${fmt.paren(m)} \cdot ${fmt.paren(dx)} = ${(p * dx) / q}`,
      ),
      step(r`Despeja $k$.`, r`k = ${(p * dx) / q} ${fmt.signed(y1)} = ${k}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: rectas horizontales y verticales                               */
/* -------------------------------------------------------------------------- */

function horizontalVertical(rng: Rng): Problem {
  const vertical = rng.bool();
  const a = rng.int(-7, 7);
  const [b, c] = rng.distinctInts(2, -7, 7);
  const diff = c - b;
  const P1 = vertical ? fmt.point(a, b) : fmt.point(b, a);
  const P2 = vertical ? fmt.point(a, c) : fmt.point(c, a);
  // Distractor numérico: el cambio que no es cero (un error típico es darlo como pendiente).
  const tempting = Math.abs(diff) === 1 ? 2 * diff : diff;

  return {
    variant: 'horizontal-vertical',
    statement: r`¿Cuál es la pendiente de la recta que pasa por los puntos $${P1}$ y $${P2}$?`,
    answer: ans.choice([r`$0$`, r`No está definida`, r`$1$`, r`$${tempting}$`], vertical ? 1 : 0),
    seconds: 35,
    hints: [r`Calcula por separado el cambio en $y$ y el cambio en $x$. ¿Alguno de los dos es cero?`],
    solution: vertical
      ? [
          step(
            r`Los dos puntos tienen la misma coordenada $x$, así que el cambio horizontal es cero.`,
            r`x_2 - x_1 = ${a} - ${fmt.paren(a)} = 0`,
          ),
          step(
            r`La fórmula pediría dividir entre cero, y eso no se puede.`,
            r`m = \frac{${c} - ${fmt.paren(b)}}{0}`,
          ),
          step(
            r`La recta es **vertical** y su pendiente **no está definida**. (No es cero: la pendiente cero corresponde a las rectas horizontales.)`,
          ),
        ]
      : [
          step(
            r`Los dos puntos tienen la misma coordenada $y$, así que el cambio vertical es cero.`,
            r`y_2 - y_1 = ${a} - ${fmt.paren(a)} = 0`,
          ),
          step(r`Divide entre el cambio horizontal, que no es cero.`, r`m = \frac{0}{${c} - ${fmt.paren(b)}}${diff === 1 ? '' : r` = \frac{0}{${diff}}`} = 0`),
          step(r`La recta es **horizontal** y su pendiente es $0$: no sube ni baja.`),
        ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'plano/pendiente',

  lesson: {
    intro: r`La **pendiente** mide qué tan inclinada está una recta: cuánto sube o baja por cada unidad que avanzas hacia la derecha. Se calcula dividiendo el cambio vertical entre el cambio horizontal de dos puntos cualesquiera de la recta. Es la idea que más adelante, en cálculo, se convierte en la derivada.`,

    visual: {
      text: r`Mira el triángulo que se forma entre los dos puntos rojos. Su lado \naranja{horizontal} es lo que avanzas y su lado \verde{vertical} es lo que subes. La pendiente es el cociente de esos dos lados:

$$m = \frac{\verde{\text{cambio vertical}}}{\naranja{\text{cambio horizontal}}} = \frac{\verde{4}}{\naranja{2}} = 2$$

En la segunda figura compara las cuatro situaciones posibles: una recta que sube tiene pendiente positiva, una que baja la tiene negativa, una horizontal tiene pendiente cero y una vertical no tiene pendiente definida.`,
      figures: [
        {
          figure: graph({
            x: [-2, 6],
            y: [-2, 7],
            equalAspect: true,
            fns: [{ expr: '2x - 1', color: 'azul' }],
            segments: [
              { from: [1, 1], to: [3, 1], color: 'naranja', label: r`2` },
              { from: [3, 1], to: [3, 5], color: 'verde', label: r`4` },
            ],
            points: [
              { x: 1, y: 1, color: 'rojo', label: r`(1, 1)` },
              { x: 3, y: 5, color: 'rojo', label: r`(3, 5)` },
            ],
            alt: `Recta azul que pasa por los puntos uno coma uno y tres coma cinco. Entre ellos, un segmento naranja horizontal de longitud dos y un segmento verde vertical de longitud cuatro forman un triángulo rectángulo.`,
          }),
          caption: r`De $(1, 1)$ a $(3, 5)$ avanzas \naranja{2} y subes \verde{4}: la pendiente es $\frac{4}{2} = 2$.`,
        },
        {
          figure: graph({
            x: [-5, 5],
            y: [-5, 5],
            equalAspect: true,
            fns: [
              { expr: 'x + 1', color: 'verde', label: r`m > 0` },
              { expr: '-2x - 1', color: 'rojo', label: r`m < 0` },
              { expr: '-3', color: 'naranja', label: r`m = 0` },
            ],
            vlines: [{ at: 4, color: 'morado', label: r`m \text{ no definida}` }],
            alt: `Cuatro rectas: una verde que sube, una roja que baja, una naranja horizontal y una morada vertical.`,
          }),
          caption: r`Sube: positiva. Baja: negativa. Horizontal: cero. Vertical: no definida.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que caminas sobre una recta de izquierda a derecha, como si fuera una rampa. La pendiente te dice qué tan empinada está. ' +
        'Para medirla necesitas dos puntos de la recta y dos números: cuánto subiste y cuánto avanzaste. La pendiente es lo que subes dividido entre lo que avanzas. ' +
        'Si al avanzar dos pasos subes cuatro, la pendiente es cuatro entre dos, o sea, dos: subes dos por cada paso. ' +
        'Si en lugar de subir bajas, el cambio vertical es negativo y la pendiente también. ' +
        'Si la recta es plana, no subes nada: cero entre lo que avances da cero. ' +
        'Y si la recta es una pared vertical, no avanzas nada; tendrías que dividir entre cero, y eso no se puede: la pendiente no está definida. ' +
        'Recuerda el orden: primero lo vertical, después lo horizontal. Sube sobre avanza.',
      mnemonic: 'Sube sobre avanza: lo vertical va arriba, lo horizontal abajo.',
      selfTalk: '¿Cómo le explicarías a un amigo por qué una recta vertical no tiene pendiente y una horizontal tiene pendiente cero?',
    },

    reading: {
      text: r`**Definición.** La pendiente de la recta no vertical que pasa por los puntos $(x_1, y_1)$ y $(x_2, y_2)$ es

$$m = \frac{y_2 - y_1}{x_2 - x_1}, \qquad x_1 \neq x_2 .$$

El numerador es el cambio vertical (lo que cambia $y$) y el denominador es el cambio horizontal (lo que cambia $x$).

**Procedimiento.**

1. Decide cuál punto es $(x_1, y_1)$ y cuál es $(x_2, y_2)$.
2. Resta las coordenadas $y$ para obtener el numerador.
3. Resta las coordenadas $x$, **en el mismo orden**, para obtener el denominador.
4. Divide y simplifica la fracción.

**Notas.**

- El resultado no depende de qué punto llames primero: al cambiar el orden, numerador y denominador cambian ambos de signo.
- Tampoco depende de los dos puntos elegidos: en una recta la pendiente es la misma entre cualquier par de puntos.
- Si $m > 0$ la recta sube de izquierda a derecha; si $m < 0$, baja; si $m = 0$ es horizontal.
- Si $x_1 = x_2$ la recta es vertical y su pendiente no está definida, porque habría que dividir entre cero.`,
      terms: [
        { term: 'Pendiente', def: r`Cociente entre el cambio vertical y el cambio horizontal de dos puntos de una recta.` },
        { term: 'Cambio vertical', def: r`Diferencia de las coordenadas $y$ de dos puntos: $y_2 - y_1$.` },
        { term: 'Cambio horizontal', def: r`Diferencia de las coordenadas $x$ de dos puntos: $x_2 - x_1$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $m$ y observa la recta y su triángulo. Antes de cada movimiento, **predice** qué va a pasar. Luego consigue estas tres cosas: 1) una recta que suba exactamente 3 unidades por cada unidad que avanza; 2) una recta que baje; 3) una recta horizontal. ¿Qué valor de $m$ necesitaste en cada caso? ¿Existe algún valor de $m$ que ponga la recta vertical?`,
      explore: {
        params: [{ name: 'm', label: 'm', min: -4, max: 4, step: 0.5, value: 1 }],
        graph: graph({
          x: [-5, 5],
          y: [-5, 5],
          equalAspect: true,
          fns: [{ expr: 'm*x', color: 'azul' }],
          segments: [
            { from: [0, 0], to: [1, 0], color: 'naranja', label: r`1` },
            { from: [1, 0], to: [1, 'm'], color: 'verde' },
          ],
          points: [
            { x: 0, y: 0, color: 'rojo' },
            { x: 1, y: 'm', color: 'rojo' },
          ],
          alt: `Recta azul que pasa por el origen con pendiente m, con un triángulo que muestra un avance horizontal de una unidad y un cambio vertical de m unidades.`,
        }),
        readouts: [
          { label: r`Pendiente $m$`, expr: 'm', decimals: 1 },
          { label: r`Cambio vertical al avanzar 2`, expr: '2m', decimals: 1 },
        ],
        prompt: r`Al avanzar \naranja{1} unidad, la recta cambia \verde{$m$} unidades en vertical.`,
      },
    },

    formulas: [r`m = \frac{y_2 - y_1}{x_2 - x_1}`],

    mistakes: [
      {
        wrong: r`$m = \frac{x_2 - x_1}{y_2 - y_1}$`,
        right: r`$m = \frac{y_2 - y_1}{x_2 - x_1}$`,
        why: r`Se invierte el cociente. La pendiente mide cuánto **sube** la recta, así que el cambio vertical (el de $y$) va arriba.`,
      },
      {
        wrong: r`Con $(1, 2)$ y $(4, 8)$: $m = \frac{8 - 2}{1 - 4} = -2$`,
        right: r`$m = \frac{8 - 2}{4 - 1} = 2$`,
        why: r`Se restó en un orden arriba y en el orden contrario abajo, y eso cambia el signo. Usa el mismo orden en las dos restas.`,
      },
      {
        wrong: r`Con $(-3, 5)$ y $(2, -1)$: $x_2 - x_1 = 2 - 3 = -1$`,
        right: r`$x_2 - x_1 = 2 - (-3) = 5$`,
        why: r`Al restar un número negativo, el signo cambia: $a - (-b) = a + b$. Escribe los negativos entre paréntesis al sustituir.`,
      },
    ],

    realWorld: r`La inclinación de una rampa o de una carretera es una pendiente, y también la rapidez (metros por segundo) o una tarifa (pesos por kilómetro): toda «cantidad por cada unidad» es la pendiente de una recta.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] =
      level === 1 ? ['dos-puntos', 'desde-grafica', 'horizontal-vertical'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'desde-grafica':
        return desdeGrafica(rng, level);
      case 'coordenada-faltante':
        return coordenadaFaltante(rng, level);
      case 'horizontal-vertical':
        return horizontalVertical(rng);
      default:
        return dosPuntos(rng, level);
    }
  },
});
