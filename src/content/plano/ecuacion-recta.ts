/**
 * Ecuaciones de la recta: pendiente-intersección, punto-pendiente y forma general.
 */
import { defineTopic, r, ans, step, fmt, table, graph, Frac, lcm } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { addText, generalForm, generalTex, lineExpr, lineTex, pointSlopeTex, randomSlope } from './_plano';

const VARIANTS = ['pendiente-punto', 'dos-puntos', 'forma-general', 'leer-ecuacion'] as const;
type Variant = (typeof VARIANTS)[number];

/** Una fracción no entera con denominador pequeño. */
function fractionNotInt(rng: Rng, maxNum: number): Frac {
  for (let i = 0; i < 100; i++) {
    const f = Frac.of(rng.intNZ(-maxNum, maxNum), rng.int(2, 4));
    if (!f.isInt()) return f;
  }
  return Frac.of(1, 2);
}

interface LineData {
  m: Frac;
  b: Frac;
  /** Dos puntos enteros de la recta (x1 ≠ x2). */
  p1: [number, number];
  p2: [number, number];
}

/** Recta con puntos enteros según el nivel (1: m y b enteras; 2: m fraccionaria y b entera; 3: ambas fraccionarias). */
function makeLine(rng: Rng, level: Level): LineData {
  for (let i = 0; i < 300; i++) {
    if (level === 1) {
      const m = Frac.of(rng.intNZ(-4, 4));
      const b = Frac.of(rng.intNZ(-7, 7));
      const x1 = rng.int(-4, 4);
      const x2 = rng.int(-4, 4);
      if (x1 === x2) continue;
      const y = (x: number): number => m.mul(x).add(b).toNumber();
      return { m, b, p1: [x1, y(x1)], p2: [x2, y(x2)] };
    }
    if (level === 2) {
      const m = randomSlope(rng, 5, 4);
      if (m.isInt()) continue;
      const b = Frac.of(rng.intNZ(-7, 7));
      const k1 = rng.int(-3, 3);
      const k2 = rng.int(-3, 3);
      if (k1 === k2) continue;
      const x1 = k1 * m.d;
      const x2 = k2 * m.d;
      const y = (x: number): number => m.mul(x).add(b).toNumber();
      return { m, b, p1: [x1, y(x1)], p2: [x2, y(x2)] };
    }
    // Nivel 3: dos puntos enteros cualesquiera → b suele ser fracción.
    const x1 = rng.int(-6, 6);
    const x2 = rng.int(-6, 6);
    const y1 = rng.int(-6, 6);
    const y2 = rng.int(-6, 6);
    if (x1 === x2 || y1 === y2) continue;
    const m = Frac.of(y2 - y1, x2 - x1);
    if (m.isInt()) continue;
    const b = m.mul(-x1).add(y1);
    if (b.isInt() || m.d > 4 || Math.abs(m.n) > 6) continue;
    return { m, b, p1: [x1, y1], p2: [x2, y2] };
  }
  return { m: Frac.of(2), b: Frac.of(1), p1: [0, 1], p2: [1, 3] };
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: pendiente y un punto                                           */
/* -------------------------------------------------------------------------- */

function pendientePunto(rng: Rng, level: Level): Problem {
  let L = makeLine(rng, level);
  for (let i = 0; i < 100 && (L.p1[0] === 0 || L.p1[1] === 0); i++) L = makeLine(rng, level);
  const { m, b } = L;
  const [x1, y1] = L.p1;
  const mx1 = m.mul(x1);
  const mid = fmt.terms([[m, 'x'], [mx1.neg(), ''], [y1, '']]);
  const fin = fmt.terms([[m, 'x'], [b, '']]);

  return {
    variant: 'pendiente-punto',
    statement: r`Escribe, en la forma $y = mx + b$, la ecuación de la recta de pendiente $m = ${fmt.num(m)}$ que pasa por el punto $${fmt.point(x1, y1)}$.`,
    answer: ans.eq('y', lineExpr(m, b), 'explicit'),
    answerLatex: lineTex(m, b),
    seconds: level === 3 ? 140 : 90,
    hints: [
      r`Usa la forma punto-pendiente: $y - y_1 = m(x - x_1)$, con $(x_1, y_1)$ el punto dado.`,
      r`Después despeja $y$: distribuye $m$, y suma $y_1$ a ambos lados.`,
    ],
    solution: [
      step(r`Sustituye la pendiente y el punto en la forma punto-pendiente $y - y_1 = m(x - x_1)$.`, r`${pointSlopeTex(m, x1, y1)}`),
      step(
        r`Distribuye la pendiente en el paréntesis.`,
        r`${fmt.terms([[1, 'y'], [-y1, '']])} = ${fmt.terms([[m, 'x'], [mx1.neg(), '']])}`,
        { prompt: r`¿Cuánto vale $m \cdot x_1$?`, answer: ans.frac(mx1) },
      ),
      step(
        r`Despeja $y$ ${addText(y1)} a ambos lados y reduce los términos constantes.`,
        mid === fin ? r`y = ${fin}` : r`y = ${mid} = ${fin}`,
        { prompt: r`¿Cuánto vale la intersección $b$ con el eje $y$?`, answer: ans.frac(b) },
      ),
      step(r`La ecuación en forma pendiente-intersección es $${lineTex(m, b)}$. Comprueba: al sustituir $x = ${x1}$ da $y = ${y1}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: dos puntos                                                     */
/* -------------------------------------------------------------------------- */

function dosPuntos(rng: Rng, level: Level): Problem {
  let L = makeLine(rng, level);
  for (let i = 0; i < 100 && (L.p1[1] === L.p2[1] || L.p1[0] === 0 || L.p1[1] === 0); i++) L = makeLine(rng, level);
  const { m, b } = L;
  const [x1, y1] = L.p1;
  const [x2, y2] = L.p2;
  const dy = y2 - y1;
  const dx = x2 - x1;
  const mx1 = m.mul(x1);
  const mid = fmt.terms([[m, 'x'], [mx1.neg(), ''], [y1, '']]);
  const fin = fmt.terms([[m, 'x'], [b, '']]);

  return {
    variant: 'dos-puntos',
    statement: r`Halla la ecuación de la recta que pasa por los puntos $${fmt.point(x1, y1)}$ y $${fmt.point(x2, y2)}$. Escríbela en la forma $y = mx + b$.`,
    answer: ans.eq('y', lineExpr(m, b), 'explicit'),
    answerLatex: lineTex(m, b),
    seconds: level === 3 ? 150 : 110,
    hints: [
      r`Primero calcula la pendiente $m = \frac{y_2 - y_1}{x_2 - x_1}$.`,
      r`Con la pendiente y cualquiera de los dos puntos, usa $y - y_1 = m(x - x_1)$ y despeja $y$.`,
    ],
    solution: [
      step(
        r`Calcula la pendiente con los dos puntos.`,
        dx === 1 ? r`m = \frac{${y2} - ${fmt.paren(y1)}}{${x2} - ${fmt.paren(x1)}} = ${fmt.num(m)}` : r`m = \frac{${y2} - ${fmt.paren(y1)}}{${x2} - ${fmt.paren(x1)}} = \frac{${dy}}{${dx}} = ${fmt.num(m)}`,
        { prompt: r`¿Cuál es la pendiente de la recta?`, answer: ans.frac(m) },
      ),
      step(r`Elige uno de los puntos, por ejemplo $${fmt.point(x1, y1)}$, y escribe la forma punto-pendiente.`, r`${pointSlopeTex(m, x1, y1)}`),
      step(
        r`Distribuye, ${addText(y1, true)} a ambos lados y reduce los términos constantes para despejar $y$.`,
        mid === fin ? r`y = ${fin}` : r`y = ${mid} = ${fin}`,
        { prompt: r`¿Cuánto vale $b$, la intersección con el eje $y$?`, answer: ans.frac(b) },
      ),
      step(r`La ecuación es $${lineTex(m, b)}$. Comprueba con el otro punto: al sustituir $x = ${x2}$ se obtiene $y = ${y2}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: pasar a la forma general                                       */
/* -------------------------------------------------------------------------- */

function formaGeneral(rng: Rng, level: Level): Problem {
  let m = Frac.of(2);
  let b = Frac.of(1);
  let x1 = 1;
  let y1 = 3;
  for (let i = 0; i < 200; i++) {
    if (level === 1) {
      m = Frac.of(rng.intNZ(-5, 5));
      b = Frac.of(rng.intNZ(-8, 8));
    } else if (level === 2) {
      m = randomSlope(rng, 5, 4);
      b = Frac.of(rng.intNZ(-6, 6), rng.pick([1, 2, 3, 4]));
      if (m.isInt() && b.isInt()) continue;
    } else {
      m = randomSlope(rng, 5, 4);
      if (m.isInt()) continue;
      x1 = rng.intNZ(-5, 5);
      y1 = rng.intNZ(-6, 6);
      b = m.mul(-x1).add(y1);
      if (b.d > 6 || b.isZero()) continue;
    }
    break;
  }
  const g = generalForm(m, b);
  const L = lcm(m.d, b.d);
  const A0 = m.mul(L);
  const C0 = b.mul(L);
  const flipped = A0.sign() < 0;
  const unsigned = `${fmt.terms([[A0, 'x'], [-L, 'y'], [C0, '']])} = 0`;

  const given = level === 3 ? pointSlopeTex(m, x1, y1) : lineTex(m, b);
  const steps: SolutionStep[] = [];
  if (level === 3) {
    steps.push(
      step(
        r`Primero despeja $y$ para tener la forma $y = mx + b$: distribuye y reduce.`,
        r`y = ${fmt.terms([[m, 'x'], [m.mul(-x1).add(y1), '']])}`,
        { prompt: r`¿Cuánto vale $b$ al escribir la recta como $y = mx + b$?`, answer: ans.frac(b) },
      ),
    );
  }
  if (L > 1) {
    steps.push(
      step(
        r`Multiplica ambos lados por $${L}$, el mínimo común múltiplo de los denominadores, para que no queden fracciones.`,
        r`${fmt.coef(L, 'y')} = ${fmt.terms([[A0, 'x'], [C0, '']])}`,
      ),
    );
  }
  steps.push(
    step(
      r`Pasa todos los términos al lado izquierdo: resta el término en $y$ de ambos lados, de modo que el lado derecho quede en $0$.`,
      r`${unsigned}`,
      { prompt: r`En $${fmt.coef(L, 'y')} = ${fmt.terms([[A0, 'x'], [C0, '']])}$ resta $${fmt.coef(L, 'y')}$ en ambos lados. ¿Cuánto vale el coeficiente de $x$?`, answer: ans.num(A0.toNumber()) },
    ),
  );
  if (flipped) {
    steps.push(step(r`El coeficiente de $x$ salió negativo: multiplica toda la ecuación por $-1$ para que $A > 0$.`, r`${generalTex(g)}`));
  }
  steps.push(
    step(
      r`Ya no hay fracciones, $A$ es positivo y los tres números no tienen factor común. La forma general es $${generalTex(g)}$, es decir:`,
      r`A = ${g.A},\quad B = ${g.B},\quad C = ${g.C}`,
    ),
  );

  return {
    variant: 'forma-general',
    statement: r`Escribe la ecuación $${given}$ en forma general $Ax + By + C = 0$, con $A$, $B$ y $C$ enteros sin factores comunes y $A > 0$.`,
    answer: ans.multi([
      [r`$A =$`, ans.num(g.A)],
      [r`$B =$`, ans.num(g.B)],
      [r`$C =$`, ans.num(g.C)],
    ]),
    seconds: level === 1 ? 70 : 120,
    hints: [
      r`Si hay fracciones, multiplica toda la ecuación por el mínimo común múltiplo de los denominadores.`,
      r`Pasa todos los términos a un lado para que el otro sea $0$ y, si $A$ queda negativo, multiplica por $-1$.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: leer pendiente e intersección de la forma general              */
/* -------------------------------------------------------------------------- */

function leerEcuacion(rng: Rng, level: Level): Problem {
  let m = Frac.of(2);
  let b = Frac.of(1);
  for (let i = 0; i < 200; i++) {
    if (level === 1) {
      m = Frac.of(rng.intNZ(-5, 5));
      b = Frac.of(rng.intNZ(-8, 8));
    } else if (level === 2) {
      m = randomSlope(rng, 5, 4);
      b = Frac.of(rng.intNZ(-6, 6));
      if (m.isInt()) continue;
    } else {
      m = randomSlope(rng, 6, 5);
      b = fractionNotInt(rng, 9);
      if (m.isInt()) continue;
    }
    break;
  }
  const g = generalForm(m, b);
  const eq = generalTex(g);
  const rhs = fmt.terms([[-g.A, 'x'], [-g.C, '']]);
  const By = fmt.coef(g.B, 'y');

  return {
    variant: 'leer-ecuacion',
    statement: r`La recta $${eq}$ se quiere escribir en la forma $y = mx + b$. Halla su pendiente $m$ y su intersección $b$ con el eje $y$, como enteros o fracciones simplificadas.`,
    answer: ans.multi([
      [r`Pendiente $m =$`, ans.frac(m)],
      [r`Intersección $b =$`, ans.frac(b)],
    ]),
    oracle: [
      { kind: 'value', expr: `-(${g.A})/(${g.B})`, part: 0 },
      { kind: 'value', expr: `-(${g.C})/(${g.B})`, part: 1 },
    ],
    seconds: level === 1 ? 70 : 110,
    hints: [
      r`Despeja $y$: deja el término con $y$ de un lado y pasa los demás al otro, cambiándoles el signo.`,
      r`Después divide todo entre el coeficiente de $y$, incluyendo cada término.`,
    ],
    solution: [
      step(r`Deja el término en $y$ solo en el lado izquierdo; pasa los demás al derecho cambiándoles el signo.`, r`${By} = ${rhs}`),
      step(
        r`Divide ambos lados entre $${g.B}$, el coeficiente de $y$ (cada término del lado derecho se divide).`,
        r`y = ${fmt.terms([[m, 'x'], [b, '']])}`,
        { prompt: r`¿Cuánto vale el coeficiente de $x$ después de dividir?`, answer: ans.frac(m) },
      ),
      step(r`Compara con $y = mx + b$: la pendiente es $m = ${fmt.num(m)}$ y la intersección con el eje $y$ es $b = ${fmt.num(b)}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'plano/ecuacion-recta',

  lesson: {
    intro: r`Una recta se puede describir con una ecuación que solo cumplen los puntos de esa recta. Hay tres formas muy usadas: la **pendiente-intersección** ($y = mx + b$), la **punto-pendiente** ($y - y_1 = m(x - x_1)$) y la **general** ($Ax + By + C = 0$). Son la misma recta escrita de maneras distintas, y cada una es cómoda para algo diferente.`,

    visual: {
      text: r`En la primera figura la recta es $y = \verde{2}x + \rojo{1}$. El punto \rojo{rojo} es donde la recta corta al eje $y$: ahí está $\rojo{b}$. El triángulo muestra la pendiente: avanzas \naranja{1} a la derecha y subes \verde{2}, así que $m = \verde{2}$.

En la segunda figura sabemos un punto \morado{$(2, 1)$} y la pendiente \verde{$\frac{3}{2}$}. La forma punto-pendiente los usa tal cual:

$$y - \morado{1} = \verde{\tfrac{3}{2}}(x - \morado{2})$$

La tabla muestra una misma recta escrita en las tres formas.`,
      figures: [
        {
          figure: graph({
            x: [-3, 4],
            y: [-3, 6],
            equalAspect: true,
            fns: [{ expr: '2x + 1', color: 'azul' }],
            segments: [
              { from: [0, 1], to: [1, 1], color: 'naranja', label: r`1` },
              { from: [1, 1], to: [1, 3], color: 'verde', label: r`2` },
            ],
            points: [
              { x: 0, y: 1, color: 'rojo', label: r`(0, 1)` },
              { x: 1, y: 3, color: 'azul' },
            ],
            alt: `Recta azul que cruza el eje y en uno y sube dos unidades por cada unidad que avanza a la derecha. Un punto rojo marca la intersección con el eje y; un triángulo muestra avance uno y subida dos.`,
          }),
          caption: r`$y = \verde{2}x + \rojo{1}$: pendiente \verde{2}, cruza el eje $y$ en \rojo{1}.`,
        },
        {
          figure: graph({
            x: [-1, 6],
            y: [-3, 6],
            equalAspect: true,
            fns: [{ expr: '(3/2)*(x - 2) + 1', color: 'azul' }],
            points: [{ x: 2, y: 1, color: 'morado', label: r`(2, 1)` }],
            alt: `Recta azul con pendiente tres medios que pasa por el punto morado dos coma uno.`,
          }),
          caption: r`Un punto \morado{(2, 1)} y la pendiente \verde{3/2} bastan para escribir la ecuación.`,
        },
        {
          figure: table({
            headers: [r`Forma`, r`Ecuación de la misma recta`],
            rows: [
              [r`Pendiente-intersección`, r`$y = \frac{2}{3}x + 2$`],
              [r`Punto-pendiente (por $(3, 4)$)`, r`$y - 4 = \frac{2}{3}(x - 3)$`],
              [r`General`, r`$2x - 3y + 6 = 0$`],
            ],
            alt: `Tabla con tres ecuaciones de la misma recta: y igual a dos tercios de x más dos; y menos cuatro igual a dos tercios por x menos tres; y dos x menos tres y más seis igual a cero.`,
          }),
          caption: r`Tres formas, una sola recta: cualquier punto que cumple una cumple las otras.`,
        },
      ],
    },

    auditory: {
      script:
        'Una recta se puede contar de tres maneras, y cada una sirve para algo distinto. ' +
        'La primera es la forma de pendiente e intersección: ye igual a eme equis más be. La eme te dice qué tan inclinada es la recta, y la be te dice a qué altura cruza el eje vertical. Si conoces esos dos números, ya tienes la recta. ' +
        'La segunda es la forma de punto y pendiente: ye menos ye uno es igual a eme por equis menos equis uno. Úsala cuando te dan un punto cualquiera y la pendiente. Fíjate: los signos de las coordenadas del punto se invierten dentro de los paréntesis. ' +
        'La tercera es la forma general: a equis más be ye más ce igual a cero, sin fracciones. ' +
        'Si te dan dos puntos, primero calcula la pendiente, luego usa uno de los puntos y por último despeja ye. ' +
        'Y si necesitas pasar de la general a la primera, despeja ye y divide cada término entre el coeficiente de ye.',
      mnemonic: 'Punto y pendiente: los signos del punto se invierten dentro del paréntesis. Pendiente e intersección: eme es inclinación, be es la altura de cruce.',
      selfTalk: 'Te dan dos puntos de una recta. Explica en voz alta, paso a paso, cómo obtienes su ecuación y cómo comprobarías que la encontraste bien.',
    },

    reading: {
      text: r`**Formas de la ecuación de una recta no vertical.**

- **Pendiente-intersección:** $y = mx + b$, donde $m$ es la pendiente y $(0, b)$ es la intersección con el eje $y$.
- **Punto-pendiente:** $y - y_1 = m(x - x_1)$, donde $m$ es la pendiente y $(x_1, y_1)$ es un punto de la recta.
- **General:** $Ax + By + C = 0$, con $A$, $B$, $C$ enteros y $A$ y $B$ no ambos cero. Por convención, sin factores comunes y $A > 0$.

**Procedimiento (dos puntos).**

1. Calcula $m = \frac{y_2 - y_1}{x_2 - x_1}$ (con $x_1 \neq x_2$).
2. Sustituye $m$ y uno de los puntos en la forma punto-pendiente.
3. Despeja $y$ para obtener $y = mx + b$, o pasa todo al lado izquierdo para obtener la forma general.

**Notas.**

- De la forma general (con $B \neq 0$): $m = -\dfrac{A}{B}$ y $b = -\dfrac{C}{B}$.
- Una recta horizontal tiene ecuación $y = k$ (pendiente $0$). Una recta vertical tiene ecuación $x = a$ y **no** se puede escribir como $y = mx + b$, porque no tiene pendiente.
- Para pasar a la forma general con fracciones, multiplica por el mínimo común múltiplo de los denominadores.
- Para comprobar una ecuación, sustituye las coordenadas de los puntos dados: deben cumplirla.`,
      terms: [
        { term: 'Intersección con el eje y', def: r`Valor $b$ tal que $(0, b)$ está en la recta; en $y = mx + b$ es el término independiente.` },
        { term: 'Forma punto-pendiente', def: r`$y - y_1 = m(x - x_1)$: ecuación de la recta con pendiente $m$ que pasa por $(x_1, y_1)$.` },
        { term: 'Forma general', def: r`$Ax + By + C = 0$ con coeficientes enteros; sirve para cualquier recta, incluso las verticales.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve los deslizadores $m$ y $b$ para que la recta $y = mx + b$ pase por los puntos $(0, 3)$ y $(2, 7)$: primero **predice** qué valores necesitas y luego compruébalo en la gráfica. Después busca una recta que pase por $(1, -2)$ con pendiente negativa y escribe su ecuación con tus valores de $m$ y $b$. Por último elige dos puntos al azar de tu recta, calcula su pendiente a mano y confirma que coincide con $m$. ¿Qué cambia en la gráfica al mover $b$? ¿Y al mover $m$?`,
      explore: {
        params: [
          { name: 'm', label: r`m`, min: -3, max: 3, step: 0.5, value: 1 },
          { name: 'b', label: r`b`, min: -4, max: 4, step: 1, value: 1 },
        ],
        graph: graph({
          x: [-8, 8],
          y: [-8, 8],
          equalAspect: true,
          fns: [{ expr: 'm*x + b', color: 'azul' }],
          segments: [
            { from: [0, 'b'], to: [1, 'b'], color: 'naranja' },
            { from: [1, 'b'], to: [1, 'm + b'], color: 'verde' },
          ],
          points: [{ x: 0, y: 'b', color: 'rojo' }],
          alt: `Recta azul y = m x + b que se mueve con los deslizadores. Un punto rojo marca la intersección con el eje y y un triángulo naranja y verde muestra la pendiente.`,
        }),
        readouts: [
          { label: r`Pendiente $m$`, expr: 'm', decimals: 1 },
          { label: r`Intersección $b$ (el punto rojo)`, expr: 'b', decimals: 0 },
          { label: r`Valor de $y$ cuando $x = 2$`, expr: '2*m + b', decimals: 1 },
        ],
        prompt: r`El punto \rojo{rojo} es $(0, b)$. En el triángulo avanzas \naranja{1} y la recta cambia \verde{$m$} unidades. Fija una pendiente y mueve solo $b$; luego fija $b$ y mueve solo $m$.`,
      },
    },

    formulas: [
      r`y = mx + b`,
      r`y - y_1 = m(x - x_1)`,
      r`Ax + By + C = 0 \qquad m = -\frac{A}{B},\quad b = -\frac{C}{B}`,
    ],

    mistakes: [
      {
        wrong: r`Por $(1, 3)$ con $m = 2$: $y - 3 = 2(x + 1)$`,
        right: r`$y - 3 = 2(x - 1)$`,
        why: r`En la forma punto-pendiente aparece $x - x_1$: se **resta** la coordenada del punto. Solo si la coordenada es negativa, por ejemplo $x_1 = -1$, queda $x + 1$.`,
      },
      {
        wrong: r`$y - 2 = 3(x - 1) \;\Rightarrow\; y = 3x - 3$`,
        right: r`$y - 2 = 3x - 3 \;\Rightarrow\; y = 3x - 3 + 2 = 3x - 1$`,
        why: r`Al despejar $y$ hay que sumar $2$ al otro lado. Se olvida porque el $-2$ «desaparece» de la vista.`,
      },
      {
        wrong: r`De $2x + 3y - 6 = 0$ se concluye $m = \frac{2}{3}$`,
        right: r`$3y = -2x + 6 \;\Rightarrow\; y = -\frac{2}{3}x + 2$, así que $m = -\frac{2}{3}$`,
        why: r`La pendiente de la forma general es $-\frac{A}{B}$, no $\frac{A}{B}$: al pasar el término en $x$ al otro lado cambia de signo.`,
      },
    ],

    realWorld: r`Las tarifas con cuota fija y cobro por uso (un taxi, un plan de celular) y las conversiones de unidades (de grados Celsius a Fahrenheit) son ecuaciones de la forma $y = mx + b$.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'dos-puntos':
        return dosPuntos(rng, level);
      case 'forma-general':
        return formaGeneral(rng, level);
      case 'leer-ecuacion':
        return leerEcuacion(rng, level);
      default:
        return pendientePunto(rng, level);
    }
  },
});
