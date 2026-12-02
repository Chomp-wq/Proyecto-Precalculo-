/**
 * Forma vértice de una función cuadrática: completar el cuadrado para pasar de
 * f(x) = ax² + bx + c a f(x) = a(x − h)² + k.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { sqTex, squared, vertexTex, vertexEx, quadFromVertex } from './_polinomiales-a';

const VARIANTS = ['completar-cuadrado', 'termino-faltante', 'desde-vertice-punto', 'expandir'] as const;
type Variant = (typeof VARIANTS)[number];

/** `a(inner)` sin «1(…)»: a = 1 → `(inner)`, a = -1 → `-(inner)`. */
function scaled(a: number | Frac, inner: string): string {
  const af = a instanceof Frac ? a : Frac.of(a);
  if (af.equals(1)) return `(${inner})`;
  if (af.equals(-1)) return `-(${inner})`;
  return `${fmt.num(af)}(${inner})`;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: completar el cuadrado                                          */
/* -------------------------------------------------------------------------- */

function completarCuadrado(rng: Rng, level: Level): Problem {
  let a = 1;
  let h = Frac.of(1);
  let c = 1;
  let k = Frac.of(1);
  for (let i = 0; i < 200; i++) {
    if (level === 1) {
      a = 1;
      h = Frac.of(rng.intNZ(-6, 6));
    } else if (level === 2) {
      a = rng.pick([-1, 2, -2, 3, -3, 2, -2]);
      h = Frac.of(rng.intNZ(-4, 4));
    } else {
      a = rng.pick([1, -1, 2, -2, 3, -3]);
      h = Frac.of(rng.pick([-7, -5, -3, -1, 1, 3, 5, 7]), 2);
    }
    c = rng.intNZ(-9, 9);
    k = Frac.of(c).sub(h.mul(h).mul(a));
    if (k.isZero() || Math.abs(k.toNumber()) > 60) continue;
    break;
  }
  const b = h.mul(a).mul(-2).toNumber(); // entero por construcción
  const P = Poly.of(a, b, c);
  const aOne = a === 1;
  const bq = Frac.of(b, a); // coeficiente de x dentro del paréntesis
  const half = bq.div(2); // = −h
  const h2 = half.mul(half);
  const ah2 = h2.mul(a);
  const inner0 = fmt.terms([[1, 'x^{2}'], [bq, 'x']]);
  const inner1 = fmt.terms([[1, 'x^{2}'], [bq, 'x'], [h2, ''], [h2.neg(), '']]);

  const steps = [
    aOne
      ? step(
          r`Agrupa los términos que tienen $x$ y deja la constante aparte. Aquí $a = 1$, así que no hace falta sacar factor común.`,
          r`f(x) = (${inner0}) ${fmt.signed(c)}`,
        )
      : step(
          r`Saca el coeficiente principal $a = ${a}$ como factor común, **solo** de los dos términos con $x$. La constante se queda fuera.`,
          r`f(x) = ${scaled(a, inner0)} ${fmt.signed(c)}`,
          { prompt: r`¿Qué número queda multiplicando a $x$ dentro del paréntesis?`, answer: ans.frac(bq) },
        ),
    step(
      r`Toma la **mitad** del coeficiente de $x$ y elévala al cuadrado: ese es el número que completa un cuadrado perfecto.`,
      r`\left(\frac{${fmt.num(bq)}}{2}\right)^{2} = ${squared(half)} = ${fmt.num(h2)}`,
      { prompt: r`¿Cuánto vale la mitad del coeficiente de $x$ dentro del paréntesis?`, answer: ans.frac(half) },
    ),
    step(
      r`Suma y resta ese número dentro del paréntesis. El valor de la expresión no cambia (sumaste y restaste lo mismo), pero ya puedes formar un cuadrado perfecto.`,
      aOne
        ? r`f(x) = (${inner1}) ${fmt.signed(c)}`
        : r`f(x) = ${scaled(a, inner1)} ${fmt.signed(c)}`,
    ),
    step(
      aOne
        ? r`Los tres primeros términos son el cuadrado perfecto $${sqTex(h)}$. El número que restaste queda fuera del paréntesis.`
        : r`Los tres primeros términos son el cuadrado perfecto $${sqTex(h)}$. El número que restaste estaba dentro del paréntesis, así que al sacarlo queda **multiplicado por $a = ${a}$**: fuera del paréntesis aparece $${fmt.num(ah2.neg())}$ y no $${fmt.num(h2.neg())}$.`,
      r`f(x) = ${fmt.terms([[a, sqTex(h)], [ah2.neg(), ''], [c, '']])}`,
    ),
    step(
      h.sign() < 0
        ? r`Junta las constantes para obtener $k$. Como $x + ${fmt.num(h.neg())} = x - ${fmt.paren(h)}$, el valor de $h$ es $${fmt.num(h)}$.`
        : r`Junta las constantes para obtener $k$ y lee $a$, $h$ y $k$.`,
      r`f(x) = ${vertexTex(a, h, k)} \quad\Rightarrow\quad a = ${a},\ h = ${fmt.num(h)},\ k = ${fmt.num(k)}`,
      { prompt: r`¿Cuánto vale la constante $k$ al juntar los dos números fuera del paréntesis?`, answer: ans.frac(k) },
    ),
  ];

  return {
    variant: 'completar-cuadrado',
    statement: r`Completa el cuadrado para escribir $f(x) = ${P.toLatex()}$ en la forma $f(x) = a(x - h)^2 + k$. Halla $a$, $h$ y $k$ (si alguno es fracción, escríbela simplificada).`,
    answer: ans.multi([
      [r`$a =$`, ans.frac(a)],
      [r`$h =$`, ans.frac(h)],
      [r`$k =$`, ans.frac(k)],
    ]),
    answerLatex: r`f(x) = ${vertexTex(a, h, k)}`,
    oracle: [
      { kind: 'roots', lhs: ex.terms([[2 * a, 'x'], [b, '']]), rhs: '0', part: 1 },
      { kind: 'value', expr: P.toExpr(), at: { x: h.toNumber() }, part: 2 },
    ],
    seconds: level === 1 ? 70 : level === 2 ? 100 : 130,
    hints: aOne
      ? [
          r`El número que completa el cuadrado es el cuadrado de la mitad del coeficiente de $x$.`,
          r`Lo que sumas dentro del paréntesis, lo restas fuera. Después, $h$ tiene el signo contrario al que aparece en $(x \pm \dots)^2$.`,
        ]
      : [
          r`Saca $a$ como factor común solo de los términos con $x$ y completa el cuadrado dentro del paréntesis.`,
          r`Lo que sumas y restas dentro del paréntesis sale multiplicado por $a$: réstalo ya multiplicado.`,
        ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: el número que completa el cuadrado                             */
/* -------------------------------------------------------------------------- */

function terminoFaltante(rng: Rng, level: Level): Problem {
  const b = level === 1 ? 2 * rng.intNZ(-6, 6) : rng.intNZ(-11, 11);
  const half = Frac.of(b, 2);
  const sq = half.mul(half);
  const expr = fmt.terms([[1, 'x^{2}'], [b, 'x']]);
  const full = fmt.terms([[1, 'x^{2}'], [b, 'x'], [sq, '']]);
  const odd = b % 2 !== 0;
  const note = odd ? r` Como $b$ es impar, el resultado es una fracción: escríbela simplificada.` : '';

  const steps = [
    step(r`El coeficiente de $x$ es $b = ${b}$.`),
    step(
      r`Toma la mitad de $b$.`,
      half.isInt() ? r`\frac{b}{2} = \frac{${b}}{2} = ${fmt.num(half)}` : r`\frac{b}{2} = \frac{${b}}{2}`,
      { prompt: r`¿Cuánto vale la mitad de $${b}$?`, answer: ans.frac(half) },
    ),
    step(
      r`Elévala al cuadrado: ese es el número que se suma.`,
      r`\left(\frac{b}{2}\right)^{2} = ${squared(half)} = ${fmt.num(sq)}`,
    ),
    step(
      r`Comprueba que ahora el trinomio es el cuadrado de un binomio: el signo del binomio es el de $b$.`,
      r`${full} = ${sqTex(half.neg())}`,
    ),
  ];

  if (level < 3) {
    return {
      variant: 'termino-faltante',
      statement: r`¿Qué número debes sumar a $${expr}$ para obtener un trinomio cuadrado perfecto?${note}`,
      answer: ans.frac(sq),
      oracle: { kind: 'value', expr: `(${ex.paren(b)}/2)^2` },
      seconds: 40,
      hints: [r`Un trinomio cuadrado perfecto tiene la forma $x^2 + bx + \left(\frac{b}{2}\right)^2$.`],
      solution: steps,
    };
  }
  return {
    variant: 'termino-faltante',
    statement: r`Al sumar un número a $${expr}$ se obtiene un trinomio cuadrado perfecto, igual a $(x + p)^2$. Halla ese número y el valor de $p$. Escribe las fracciones simplificadas.`,
    answer: ans.multi([
      [r`Número que se suma`, ans.frac(sq)],
      [r`$p =$`, ans.frac(half)],
    ]),
    oracle: [
      { kind: 'value', expr: `(${ex.paren(b)}/2)^2`, part: 0 },
      { kind: 'value', expr: `${ex.paren(b)}/2`, part: 1 },
    ],
    seconds: 70,
    hints: [
      r`El número que se suma es el cuadrado de la mitad del coeficiente de $x$.`,
      r`En $(x + p)^2 = x^2 + 2px + p^2$, el coeficiente de $x$ es $2p$.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: forma vértice a partir del vértice y de un punto               */
/* -------------------------------------------------------------------------- */

function desdeVerticePunto(rng: Rng, level: Level): Problem {
  let a = Frac.of(1);
  let dx = 1;
  if (level === 1) {
    a = Frac.of(rng.pick([1, -1, 2, -2]));
    dx = rng.pick([1, 2]) * rng.sign();
  } else if (level === 2) {
    a = Frac.of(rng.pick([1, -1, 2, -2, 3, -3]) * 1);
    dx = rng.intNZ(-3, 3);
  } else {
    const [p, q] = rng.pick([[1, 2], [3, 2], [1, 3], [2, 3]]);
    a = Frac.of(p * rng.sign(), q);
    dx = q * rng.sign();
  }
  const h = rng.intNZ(-5, 5);
  const k = rng.intNZ(-6, 6);
  const x0 = h + dx;
  const dx2 = dx * dx;
  const y0 = a.mul(dx2).add(k).toNumber();
  const Q = quadFromVertex(a, h, k);

  return {
    variant: 'desde-vertice-punto',
    statement: r`Una parábola tiene su vértice en $${fmt.point(h, k)}$ y pasa por el punto $${fmt.point(x0, y0)}$. Escribe su función en la forma $f(x) = a(x - h)^2 + k$.`,
    answer: ans.expr(vertexEx(a, h, k)),
    answerLatex: r`f(x) = ${vertexTex(a, h, k)}`,
    oracle: { kind: 'equiv', expr: Q.P.toExpr() },
    seconds: 90,
    hints: [
      r`Sustituye el vértice $(h, k)$ en $a(x - h)^2 + k$: solo queda por hallar $a$.`,
      r`El otro punto está en la parábola: sustituye su $x$ y su $y$ y despeja $a$.`,
    ],
    solution: [
      step(
        r`El vértice es $(h, k) = ${fmt.point(h, k)}$. Sustitúyelo en la forma vértice; el coeficiente $a$ todavía no se conoce.`,
        r`f(x) = a${sqTex(h)} ${fmt.signed(k)}`,
      ),
      step(
        r`El punto $${fmt.point(x0, y0)}$ está en la parábola, así que $f(${x0}) = ${y0}$. Sustituye $x = ${x0}$ y $f(x) = ${y0}$.`,
        r`${y0} = a\left(${x0} - ${fmt.paren(h)}\right)^{2} ${fmt.signed(k)} = ${fmt.coef(dx2, 'a')} ${fmt.signed(k)}`,
        { prompt: r`¿Cuánto vale $(${x0} - ${fmt.paren(h)})^2$?`, answer: ans.num(dx2) },
      ),
      step(
        dx2 === 1
          ? r`Despeja $a$: resta $k$ en ambos lados.`
          : r`Despeja $a$: resta $k$ en ambos lados y divide entre $${dx2}$.`,
        dx2 === 1
          ? r`a = ${y0} - ${fmt.paren(k)} = ${fmt.num(a)}`
          : r`a = \frac{${y0} - ${fmt.paren(k)}}{${dx2}} = ${fmt.num(a)}`,
        { prompt: r`¿Cuánto vale $a$?`, answer: ans.frac(a) },
      ),
      step(r`Escribe la función con los tres valores.`, r`f(x) = ${vertexTex(a, h, k)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: de la forma vértice a la forma estándar                        */
/* -------------------------------------------------------------------------- */

function expandir(rng: Rng, level: Level): Problem {
  let a: number;
  let h: Frac;
  if (level === 1) {
    a = 1;
    h = Frac.of(rng.intNZ(-5, 5));
  } else if (level === 2) {
    a = rng.pick([-1, 2, -2, 3, -3]);
    h = Frac.of(rng.intNZ(-5, 5));
  } else {
    a = rng.pick([1, -1, 2, -2]);
    h = Frac.of(rng.pick([-5, -3, -1, 1, 3, 5]), 2);
  }
  const k = rng.intNZ(-8, 8);
  const Q = quadFromVertex(a, h, k);
  const binom = Poly.fromRoots([h, h]);
  const scaledP = binom.scale(a);

  const steps = [
    step(
      r`Desarrolla el binomio al cuadrado con $(x - h)^2 = x^2 - 2hx + h^2$.`,
      r`${sqTex(h)} = ${binom.toLatex()}`,
      { prompt: r`¿Cuál es el coeficiente de $x$ en el desarrollo?`, answer: ans.frac(binom.coef(1)) },
    ),
  ];
  if (a !== 1) {
    steps.push(
      step(
        r`Multiplica **todos** los términos del desarrollo por $a = ${a}$.`,
        r`${scaled(a, binom.toLatex())} = ${scaledP.toLatex()}`,
      ),
    );
  }
  steps.push(
    step(
      r`Suma la constante $k = ${k}$ al término constante y escribe el resultado en la forma $ax^2 + bx + c$.`,
      r`f(x) = ${Q.P.toLatex()}`,
    ),
  );

  return {
    variant: 'expandir',
    statement: r`Desarrolla $f(x) = ${vertexTex(a, h, k)}$ y escribe el resultado en la forma $f(x) = ax^2 + bx + c$.`,
    answer: ans.expr(Q.P.toExpr(), { form: 'expanded' }),
    answerLatex: r`f(x) = ${Q.P.toLatex()}`,
    oracle: { kind: 'equiv', expr: vertexEx(a, h, k) },
    seconds: 70,
    hints: [
      r`Primero desarrolla solo el binomio al cuadrado; después multiplica por $a$ y al final suma $k$.`,
      a !== 1 ? r`No olvides multiplicar por $a$ también el término constante del desarrollo.` : r`Cuida el signo del término de en medio: $-2h$.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'polinomiales/forma-vertice',

  lesson: {
    intro: r`Toda función cuadrática $f(x) = ax^2 + bx + c$ se puede reescribir como $f(x) = a(x - h)^2 + k$ **completando el cuadrado**. Esa forma, llamada forma vértice, muestra de un vistazo dónde está el vértice $(h, k)$ de la parábola y hacia dónde abre. Es la misma técnica que da origen a la fórmula general.`,

    visual: {
      text: r`La curva gris punteada es la parábola básica $y = x^2$, con vértice en el origen. La curva azul es la misma parábola desplazada: se movió \naranja{2} unidades a la derecha y \verde{3} hacia abajo, y su vértice rojo quedó en $(2, -3)$. Eso es exactamente lo que dice su ecuación:

$$f(x) = (x - \naranja{2})^2 \verde{- 3}$$

El número que va dentro del paréntesis (con el signo contrario) manda la parábola de lado, y el que va fuera la sube o la baja. La tabla de abajo muestra cómo se llega a esa forma desde $x^2 - 6x + 5$: la mitad del coeficiente de $x$ (en \naranja{naranja}) es la que aparece dentro del paréntesis, y su cuadrado (en \rojo{rojo}) se suma y se resta.`,
      figures: [
        {
          figure: graph({
            x: [-3, 7],
            y: [-5, 7],
            equalAspect: true,
            fns: [
              { expr: 'x^2', color: 'gris', dashed: true },
              { expr: '(x-2)^2-3', color: 'azul' },
            ],
            segments: [
              { from: [0, 0], to: [2, 0], color: 'naranja', label: r`2` },
              { from: [2, 0], to: [2, -3], color: 'verde', label: r`3` },
            ],
            points: [{ x: 2, y: -3, color: 'rojo', label: r`(2, -3)` }],
            alt: `Dos parábolas iguales que abren hacia arriba: una gris punteada con vértice en el origen y otra azul con vértice en dos coma menos tres. Un segmento naranja horizontal de longitud dos y uno verde vertical de longitud tres muestran el desplazamiento.`,
          }),
          caption: r`De $y = x^2$ a $y = (x - \naranja{2})^2 \verde{- 3}$: dos a la derecha, tres hacia abajo. El vértice rojo está en $(2, -3)$.`,
        },
        {
          figure: table({
            headers: ['Paso', 'Qué haces', 'Resultado'],
            rows: [
              ['1', r`Mira el coeficiente de $x$ en $x^2 - 6x + 5$`, r`$-6$`],
              ['2', r`Toma su mitad`, r`$\naranja{-3}$`],
              ['3', r`Elévala al cuadrado`, r`$\rojo{9}$`],
              ['4', r`Suma y resta ese número`, r`$x^2 - 6x + \rojo{9} - \rojo{9} + 5$`],
              ['5', r`Agrupa el cuadrado perfecto`, r`$(x \naranja{- 3})^2 - 4$`],
            ],
            alt: `Tabla de cinco pasos para completar el cuadrado de x al cuadrado menos seis x más cinco, que termina en x menos tres, todo al cuadrado, menos cuatro.`,
          }),
          caption: r`Completar el cuadrado de $x^2 - 6x + 5$ da $(x - 3)^2 - 4$: vértice en $(3, -4)$.`,
        },
      ],
    },

    auditory: {
      script:
        'Toda parábola tiene un punto especial: su vértice, el punto más alto o el más bajo. La forma vértice lo deja a la vista. Se escribe así: a por, abre paréntesis, equis menos hache, cierra paréntesis, al cuadrado, más ka. El vértice es el punto de coordenadas hache y ka. ' +
        'Fíjate en el signo: dentro del paréntesis va equis menos hache. Si ves equis más tres, la hache vale menos tres. ' +
        'Para llegar ahí desde equis cuadrada más be equis más ce, completamos el cuadrado. Primero, saca como factor común la a de los términos con equis. Segundo, toma la mitad del número que acompaña a equis y elévala al cuadrado. Tercero, suma y resta ese número dentro del paréntesis: no cambias nada, porque sumaste y restaste lo mismo. Cuarto, agrupa el cuadrado perfecto. Y quinto, lo que restaste sale del paréntesis multiplicado por la a. Ese resto, junto con la constante, es ka.',
      mnemonic: 'Mitad, cuadrado, sumo y resto: el vértice queda expuesto.',
      selfTalk: '¿Por qué sumar y restar el mismo número no cambia la función, y qué consigues al hacerlo? Explícalo en voz alta con un ejemplo.',
    },

    reading: {
      text: r`**Definición.** La **forma vértice** de una función cuadrática es

$$f(x) = a(x - h)^2 + k, \qquad a \neq 0 .$$

Su gráfica es una parábola con vértice $(h, k)$ y eje de simetría $x = h$; abre hacia arriba si $a > 0$ y hacia abajo si $a < 0$.

**Procedimiento (completar el cuadrado).** Para pasar de $f(x) = ax^2 + bx + c$ a la forma vértice:

1. Saca $a$ como factor común de los términos con $x$: $f(x) = a\left(x^2 + \frac{b}{a}x\right) + c$.
2. Calcula $\left(\frac{b}{2a}\right)^2$, el cuadrado de la mitad del coeficiente de $x$ dentro del paréntesis.
3. Suma y resta ese número dentro del paréntesis.
4. Agrupa el trinomio cuadrado perfecto: $x^2 + \frac{b}{a}x + \left(\frac{b}{2a}\right)^2 = \left(x + \frac{b}{2a}\right)^2$.
5. Saca el número que restaste, **multiplicado por $a$**, y júntalo con $c$. Esa constante es $k$.

**Notas.**

- Siempre resulta $h = -\dfrac{b}{2a}$ y $k = c - \dfrac{b^2}{4a}$.
- El signo de $h$ es el contrario al que aparece en el paréntesis: $(x + 3)^2$ corresponde a $h = -3$.
- Si $a = 1$ el paso 1 no hace falta.
- Se puede comprobar el resultado desarrollando $a(x - h)^2 + k$: debe regresar $ax^2 + bx + c$.`,
      terms: [
        { term: 'Forma vértice', def: r`Expresión $f(x) = a(x - h)^2 + k$ de una función cuadrática; muestra el vértice $(h, k)$.` },
        { term: 'Completar el cuadrado', def: r`Sumar y restar $\left(\frac{b}{2}\right)^2$ para formar un trinomio cuadrado perfecto.` },
        { term: 'Trinomio cuadrado perfecto', def: r`Trinomio de la forma $x^2 + 2px + p^2$, igual a $(x + p)^2$.` },
      ],
    },

    kinesthetic: {
      activity: r`Abre la exploración y mueve **un solo** deslizador a la vez, prediciendo antes qué hará la parábola. 1) Cambia $h$: ¿hacia dónde se mueve el vértice y cuánto? 2) Cambia $k$. 3) Pon $a$ en $2$ y luego en $-1$: ¿qué le pasa a la abertura y a la dirección? Después, **construye tú** la parábola con vértice en $(-3, 1)$ que abre hacia abajo. Fíjate en las lecturas $b$ y $c$: son los coeficientes que tendría la función si la escribieras como $ax^2 + bx + c$. ¿Qué ocurre con ellos cuando $h = 0$? ¿Y qué pasa si pones $a = 0$?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -3, max: 3, step: 0.5, value: 1 },
          { name: 'h', label: 'h', min: -4, max: 4, step: 1, value: 2 },
          { name: 'k', label: 'k', min: -4, max: 4, step: 1, value: -3 },
        ],
        graph: graph({
          x: [-8, 8],
          y: [-8, 8],
          equalAspect: true,
          fns: [{ expr: 'a*(x-h)^2+k', color: 'azul' }],
          segments: [
            { from: [0, 0], to: ['h', 0], color: 'naranja' },
            { from: ['h', 0], to: ['h', 'k'], color: 'verde' },
          ],
          points: [{ x: 'h', y: 'k', color: 'rojo' }],
          alt: `Parábola azul con vértice rojo en el punto h coma k. Un segmento naranja horizontal va del origen a h y uno verde vertical va de ahí al vértice.`,
        }),
        readouts: [
          { label: r`Vértice: $h$`, expr: 'h', decimals: 1 },
          { label: r`Vértice: $k$`, expr: 'k', decimals: 1 },
          { label: r`$b = -2ah$`, expr: '-2*a*h', decimals: 1 },
          { label: r`$c = ah^2 + k$`, expr: 'a*h^2+k', decimals: 1 },
        ],
        prompt: r`El segmento \naranja{naranja} mide $h$ y el \verde{verde} mide $k$: juntos llevan el origen hasta el vértice rojo $(h, k)$. Cambia $a$ para voltear y ensanchar la parábola.`,
      },
    },

    formulas: [
      r`f(x) = a(x - h)^2 + k`,
      r`x^2 + bx + \left(\frac{b}{2}\right)^2 = \left(x + \frac{b}{2}\right)^2`,
      r`h = -\frac{b}{2a}, \qquad k = c - \frac{b^2}{4a}`,
    ],

    mistakes: [
      {
        wrong: r`$f(x) = (x + 3)^2 - 2$ tiene vértice $(3, -2)$`,
        right: r`Vértice $(-3, -2)$`,
        why: r`La forma es $(x - h)^2$, así que $x + 3 = x - (-3)$ y $h = -3$. El signo de $h$ es el contrario al que se ve dentro del paréntesis.`,
      },
      {
        wrong: r`$2x^2 + 12x + 5 = 2(x + 3)^2 + 5 - 9 = 2(x + 3)^2 - 4$`,
        right: r`$2x^2 + 12x + 5 = 2(x + 3)^2 + 5 - 18 = 2(x + 3)^2 - 13$`,
        why: r`El $9$ que sumaste dentro del paréntesis queda multiplicado por $a = 2$. Compruébalo desarrollando: $2(x + 3)^2$ ya incluye $18$ de más.`,
      },
      {
        wrong: r`$x^2 + 6x + 1 = (x + 3)^2 + 1$`,
        right: r`$x^2 + 6x + 1 = (x + 3)^2 - 8$`,
        why: r`Para formar el cuadrado perfecto sumaste $9$; hay que restarlo para no cambiar la función: $1 - 9 = -8$.`,
      },
    ],

    realWorld: r`El vértice de una parábola da la altura máxima de un balón lanzado o el punto más bajo de un cable colgante; con la forma vértice esos datos se leen directamente de la ecuación, sin calcular nada más.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v =
      (variant as Variant | undefined) ??
      rng.pick<Variant>(['completar-cuadrado', 'completar-cuadrado', 'termino-faltante', 'desde-vertice-punto', 'expandir']);
    switch (v) {
      case 'termino-faltante':
        return terminoFaltante(rng, level);
      case 'desde-vertice-punto':
        return desdeVerticePunto(rng, level);
      case 'expandir':
        return expandir(rng, level);
      default:
        return completarCuadrado(rng, level);
    }
  },
});
