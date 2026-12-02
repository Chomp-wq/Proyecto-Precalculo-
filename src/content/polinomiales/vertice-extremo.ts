/**
 * Vértice, eje de simetría y valor máximo o mínimo de una función cuadrática.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { squared, vertexTex, vertexEx, quadFromStd, quadFromVertex, opens } from './_polinomiales-a';
import type { Quad } from './_polinomiales-a';

const VARIANTS = ['desde-estandar', 'desde-vertice', 'valor-extremo', 'desde-grafica'] as const;
type Variant = (typeof VARIANTS)[number];

const TYPE_LABEL = r`La función tiene`;
const typeOptions = (up: boolean) => ans.choice(['un valor máximo', 'un valor mínimo', 'ni máximo ni mínimo'], up ? 1 : 0, { fixedOrder: true });

/** Cuadrática ax² + bx + c con vértice «limpio» según el nivel. */
function randomStd(rng: Rng, level: Level): Quad {
  for (let i = 0; i < 300; i++) {
    let a: number;
    let h: Frac;
    if (level === 1) {
      a = rng.pick([1, 1, -1]);
      h = Frac.of(rng.intNZ(-5, 5));
    } else if (level === 2) {
      a = rng.pick([1, -1, 2, -2, 3, -3, 2, -2]);
      h = Frac.of(rng.intNZ(-5, 5));
    } else {
      a = rng.pick([1, -1, 2, -2, 3, -3]);
      h = Frac.of(rng.pick([-7, -5, -3, -1, 1, 3, 5, 7]), 2);
    }
    const c = rng.intNZ(-9, 9);
    const b = h.mul(a).mul(-2).toNumber();
    const Q = quadFromStd(a, b, c);
    if (Q.k.isZero() || Math.abs(Q.k.toNumber()) > 40) continue;
    return Q;
  }
  return quadFromStd(1, -4, 1);
}

/** `f(h) = a h² + b h + c` sustituido, con los números intermedios cuando h es entero. */
function substitution(Q: Quad): string {
  const { a, b, c, h, k } = Q;
  const aTerm = a.equals(1) ? squared(h) : `${fmt.paren(a)} \\cdot ${squared(h)}`;
  const bTerm = `${fmt.signed(b)} \\cdot ${fmt.paren(h)}`;
  const head = `f(${fmt.num(h)}) = ${aTerm} ${bTerm} ${fmt.signed(c)}`;
  if (!h.isInt()) return `${head} = ${fmt.num(k)}`;
  const nums = fmt.terms([[a.mul(h).mul(h), ''], [b.mul(h), ''], [c, '']]);
  return `${head} = ${nums} = ${fmt.num(k)}`;
}

const axisOracle = (Q: Quad, part: number) => ({
  kind: 'roots' as const,
  lhs: ex.terms([[Q.a.mul(2), 'x'], [Q.b, '']]),
  rhs: '0',
  part,
});

/* -------------------------------------------------------------------------- */
/*  Variante 1: vértice y eje desde ax² + bx + c                               */
/* -------------------------------------------------------------------------- */

function desdeEstandar(rng: Rng, level: Level): Problem {
  const Q = randomStd(rng, level);
  const { a, b, c, h, k } = Q;
  const up = a.sign() > 0;
  return {
    variant: 'desde-estandar',
    statement: r`Halla el vértice y el eje de simetría de la parábola $f(x) = ${Q.P.toLatex()}$. Si alguna coordenada es fracción, escríbela simplificada.`,
    answer: ans.multi([
      [r`Vértice`, ans.tuple([h, k])],
      [r`Eje de simetría: $x =$`, ans.frac(h)],
    ]),
    answerLatex: r`${fmt.point(h, k)}, \quad x = ${fmt.num(h)}`,
    oracle: axisOracle(Q, 1),
    seconds: level === 1 ? 60 : 90,
    hints: [
      r`La coordenada $x$ del vértice es $h = -\dfrac{b}{2a}$. Cuida el signo de $b$.`,
      r`Para la coordenada $y$, sustituye el valor de $h$ en la función: $k = f(h)$.`,
    ],
    solution: [
      step(
        r`Identifica los coeficientes de $f(x) = ax^2 + bx + c$.`,
        r`a = ${fmt.num(a)},\quad b = ${fmt.num(b)},\quad c = ${fmt.num(c)}`,
      ),
      step(
        r`La coordenada $x$ del vértice es $h = -\frac{b}{2a}$. Esa misma $h$ es el eje de simetría $x = h$.`,
        r`h = -\frac{${fmt.num(b)}}{2 \cdot ${fmt.paren(a)}} = ${fmt.num(h)}`,
        { prompt: r`¿Cuánto vale $h = -\frac{b}{2a}$?`, answer: ans.frac(h) },
      ),
      step(
        r`La coordenada $y$ es el valor de la función en $h$: sustituye $x = ${fmt.num(h)}$.`,
        substitution(Q),
        { prompt: r`¿Cuánto vale $f(${fmt.num(h)})$?`, answer: ans.frac(k) },
      ),
      step(
        r`El vértice es $(h, k)$ y el eje de simetría es la recta vertical $x = h$. Como $a ${up ? '>' : '<'} 0$, la parábola abre ${opens(a)}.`,
        r`\text{Vértice: } ${fmt.point(h, k)}, \qquad \text{eje: } x = ${fmt.num(h)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: vértice y eje desde la forma vértice                           */
/* -------------------------------------------------------------------------- */

function desdeVertice(rng: Rng, level: Level): Problem {
  let a: Frac;
  let h: Frac;
  let k: Frac;
  if (level === 1) {
    a = Frac.of(rng.pick([1, -1]));
    h = Frac.of(rng.intNZ(-6, 6));
    k = Frac.of(rng.intNZ(-8, 8));
  } else if (level === 2) {
    a = Frac.of(rng.pick([1, -1, 2, -2, 3, -3, 4, -4]));
    h = Frac.of(rng.intNZ(-7, 7));
    k = Frac.of(rng.intNZ(-9, 9));
  } else {
    const [p, q] = rng.pick([[1, 2], [3, 2], [1, 3], [2, 3], [3, 4]]);
    a = Frac.of(p * rng.sign(), q);
    h = rng.bool(0.5) ? Frac.of(rng.pick([-5, -3, -1, 1, 3, 5]), 2) : Frac.of(rng.intNZ(-6, 6));
    k = rng.bool(0.5) ? Frac.of(rng.pick([-5, -3, -1, 1, 3, 5]), 2) : Frac.of(rng.intNZ(-6, 6));
  }
  const up = a.sign() > 0;
  const form = vertexTex(a, h, k);
  const hNeg = h.sign() < 0;
  const Q = quadFromVertex(a, h, k);

  return {
    variant: 'desde-vertice',
    statement: r`Halla el vértice y el eje de simetría de $f(x) = ${form}$.`,
    answer: ans.multi([
      [r`Vértice`, ans.tuple([h, k])],
      [r`Eje de simetría: $x =$`, ans.frac(h)],
    ]),
    answerLatex: r`${fmt.point(h, k)}, \quad x = ${fmt.num(h)}`,
    oracle: axisOracle(Q, 1),
    seconds: 40,
    hints: [
      r`Compara con $f(x) = a(x - h)^2 + k$: el vértice es $(h, k)$.`,
      hNeg ? r`Si dentro del paréntesis ves $x + n$, recuerda que $x + n = x - (-n)$, así que $h = -n$.` : r`Fíjate en el signo que tiene $h$ dentro del paréntesis: la forma es $(x - h)$.`,
    ],
    solution: [
      step(
        hNeg
          ? r`Compara con la forma vértice $a(x - h)^2 + k$. Como $x + ${fmt.num(h.neg())} = x - ${fmt.paren(h)}$, entonces $h = ${fmt.num(h)}$.`
          : r`Compara con la forma vértice $a(x - h)^2 + k$ para leer $h$ y $k$.`,
        r`a = ${fmt.num(a)},\quad h = ${fmt.num(h)},\quad k = ${fmt.num(k)}`,
        { prompt: r`¿Cuánto vale $h$?`, answer: ans.frac(h) },
      ),
      step(r`El vértice es el punto $(h, k)$.`, r`\text{Vértice: } ${fmt.point(h, k)}`),
      step(
        r`El eje de simetría es la recta vertical que pasa por el vértice, $x = h$. Como $a ${up ? '>' : '<'} 0$, la parábola abre ${opens(a)}.`,
        r`x = ${fmt.num(h)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: valor máximo o mínimo                                          */
/* -------------------------------------------------------------------------- */

function valorExtremo(rng: Rng, level: Level): Problem {
  const Q = randomStd(rng, level);
  const { a, h, k } = Q;
  const up = a.sign() > 0;
  const word = up ? 'mínimo' : 'máximo';

  return {
    variant: 'valor-extremo',
    statement: r`La función $f(x) = ${Q.P.toLatex()}$ tiene un valor máximo o un valor mínimo. Indica cuál de los dos es, cuánto vale y en qué valor de $x$ se alcanza. Si hace falta, escribe fracciones simplificadas.`,
    answer: ans.multi([
      [TYPE_LABEL, typeOptions(up)],
      [r`Valor extremo`, ans.frac(k)],
      [r`Se alcanza en $x =$`, ans.frac(h)],
    ]),
    answerLatex: r`\text{${word}} = ${fmt.num(k)}\ \text{en}\ x = ${fmt.num(h)}`,
    oracle: [
      { kind: 'value', expr: Q.P.toExpr(), at: { x: h.toNumber() }, part: 1 },
      axisOracle(Q, 2),
    ],
    seconds: level === 1 ? 60 : 90,
    hints: [
      r`El signo de $a$ dice hacia dónde abre la parábola; el valor extremo está en el vértice.`,
      r`Halla $h = -\frac{b}{2a}$ y calcula $f(h)$: ese número es el valor máximo o mínimo.`,
    ],
    solution: [
      step(
        r`Mira el signo del coeficiente de $x^2$, $a = ${fmt.num(a)}$. Si $a > 0$ abre hacia arriba y el vértice es el punto más bajo; si $a < 0$ abre hacia abajo y el vértice es el más alto.`,
        r`a ${up ? '>' : '<'} 0 \ \Rightarrow\ \text{abre ${opens(a)}}`,
      ),
      step(
        r`El extremo se alcanza en el vértice, en $x = h = -\frac{b}{2a}$.`,
        r`h = -\frac{${fmt.num(Q.b)}}{2 \cdot ${fmt.paren(a)}} = ${fmt.num(h)}`,
        { prompt: r`¿En qué valor de $x$ está el vértice?`, answer: ans.frac(h) },
      ),
      step(r`El valor extremo es $f(h)$: sustituye.`, substitution(Q), {
        prompt: r`¿Cuánto vale $f(${fmt.num(h)})$?`,
        answer: ans.frac(k),
      }),
      step(
        r`Como la parábola abre ${opens(a)}, el vértice es el punto más ${up ? 'bajo' : 'alto'}: la función tiene un valor **${word}**.`,
        r`\text{${word}} = ${fmt.num(k)}\ \text{en}\ x = ${fmt.num(h)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: leer el vértice en una gráfica                                 */
/* -------------------------------------------------------------------------- */

function desdeGrafica(rng: Rng, level: Level): Problem {
  const aF = level === 1 ? Frac.of(rng.pick([1, -1])) : level === 2 ? Frac.of(rng.pick([1, -1, 2, -2])) : Frac.of(rng.pick([1, -1]), 2);
  const a = aF.toNumber();
  const h = rng.intNZ(-4, 4);
  const k = rng.intNZ(-5, 5);
  const up = a > 0;
  const word = up ? 'mínimo' : 'máximo';
  const expr = vertexEx(aF, h, k);
  const base = {
    x: [-8, 8] as [number, number],
    y: [-8, 8] as [number, number],
    equalAspect: true,
  };
  const withType = level >= 2;

  const parts: Parameters<typeof ans.multi>[0] = [
    [r`Vértice`, ans.tuple([h, k])],
    [r`Eje de simetría: $x =$`, ans.frac(h)],
  ];
  if (withType) parts.push([TYPE_LABEL, typeOptions(up)]);

  return {
    variant: 'desde-grafica',
    statement: withType
      ? r`La gráfica muestra una parábola. Indica su vértice, su eje de simetría y si la función tiene un valor máximo o mínimo.`
      : r`La gráfica muestra una parábola. Indica las coordenadas de su vértice y la ecuación de su eje de simetría.`,
    figure: graph({
      ...base,
      fns: [{ expr, color: 'azul' }],
      alt: `Una parábola azul que abre ${opens(aF)} en un plano cartesiano de menos ocho a ocho.`,
    }),
    answer: ans.multi(parts),
    answerLatex: r`${fmt.point(h, k)}, \quad x = ${h}${withType ? r`, \quad \text{${word}}` : ''}`,
    seconds: 45,
    hints: [
      r`El vértice es el punto donde la parábola cambia de dirección: el más ${up ? 'bajo' : 'alto'} de la curva.`,
      r`El eje de simetría es la recta vertical que pasa por el vértice; su ecuación es $x = h$.`,
    ],
    solution: [
      step(
        r`Busca el punto donde la parábola deja de bajar y empieza a subir (o al revés): ese es el vértice. Lee sus coordenadas en la cuadrícula.`,
        r`\text{Vértice: } ${fmt.point(h, k)}`,
        { prompt: r`¿Cuáles son las coordenadas del vértice?`, answer: ans.tuple([h, k]) },
      ),
      step(
        r`El eje de simetría es la recta vertical que pasa por el vértice, así que su ecuación usa la coordenada $x$ del vértice.`,
        r`x = ${h}`,
        undefined,
        graph({
          ...base,
          fns: [{ expr, color: 'azul' }],
          vlines: [{ at: h, color: 'morado', dashed: true, label: r`x = ${h}` }],
          points: [{ x: h, y: k, color: 'rojo' }],
          alt: `La misma parábola con su vértice marcado en rojo y una recta vertical punteada morada que pasa por él.`,
        }),
      ),
      ...(withType
        ? [
            step(
              r`La parábola abre ${opens(aF)}, así que el vértice es el punto más ${up ? 'bajo' : 'alto'}: la función tiene un valor **${word}**, que es $${k}$.`,
            ),
          ]
        : []),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'polinomiales/vertice-extremo',

  lesson: {
    intro: r`El **vértice** es el punto donde una parábola cambia de dirección: es el más bajo si abre hacia arriba y el más alto si abre hacia abajo. La recta vertical que pasa por él es el **eje de simetría**, y la coordenada $y$ del vértice es el **valor mínimo o máximo** de la función. Con $f(x) = ax^2 + bx + c$ se calculan con $h = -\frac{b}{2a}$ y $k = f(h)$.`,

    visual: {
      text: r`En la primera gráfica, $f(x) = x^2 - 4x + 1$ abre hacia arriba. El punto \rojo{rojo} es el vértice $(2, -3)$: el más bajo de la curva. La recta punteada \morado{morada} es el eje de simetría $x = 2$; los dos puntos \verde{verdes}, $(0, 1)$ y $(4, 1)$, están a la misma distancia del eje y a la misma altura: eso es la simetría. La línea \naranja{naranja} marca el valor mínimo, $y = -3$.

En la segunda, $g(x) = -x^2 + 2x + 3$ abre hacia abajo, así que su vértice $(1, 4)$ es el punto más alto: el valor es un máximo.

$$h = -\frac{b}{2a} \quad\text{(eje } x = \morado{h}\text{)}, \qquad k = f(h) \quad\text{(vértice }(\rojo{h}, \rojo{k})\text{)}$$`,
      figures: [
        {
          figure: graph({
            x: [-3, 7],
            y: [-5, 7],
            equalAspect: true,
            fns: [{ expr: 'x^2-4x+1', color: 'azul' }],
            vlines: [{ at: 2, color: 'morado', dashed: true, label: r`x = 2` }],
            hlines: [{ at: -3, color: 'naranja', dashed: true, label: r`\text{mínimo} = -3` }],
            segments: [{ from: [0, 1], to: [4, 1], color: 'verde', dashed: true }],
            points: [
              { x: 2, y: -3, color: 'rojo', label: r`(2, -3)` },
              { x: 0, y: 1, color: 'verde' },
              { x: 4, y: 1, color: 'verde' },
            ],
            alt: `Parábola azul que abre hacia arriba con vértice rojo en dos coma menos tres, eje de simetría vertical punteado en x igual a dos y una línea horizontal naranja en y igual a menos tres. Dos puntos verdes simétricos en cero coma uno y cuatro coma uno.`,
          }),
          caption: r`Abre hacia arriba: el vértice \rojo{$(2, -3)$} es el punto más bajo; el eje \morado{$x = 2$} reparte la parábola en dos mitades iguales.`,
        },
        {
          figure: graph({
            x: [-4, 6],
            y: [-3, 6],
            equalAspect: true,
            fns: [{ expr: '-x^2+2x+3', color: 'azul' }],
            vlines: [{ at: 1, color: 'morado', dashed: true, label: r`x = 1` }],
            hlines: [{ at: 4, color: 'naranja', dashed: true, label: r`\text{máximo} = 4` }],
            points: [
              { x: 1, y: 4, color: 'rojo', label: r`(1, 4)` },
              { x: -1, y: 0, color: 'verde' },
              { x: 3, y: 0, color: 'verde' },
            ],
            alt: `Parábola azul que abre hacia abajo con vértice rojo en uno coma cuatro, eje de simetría vertical punteado en x igual a uno y una línea horizontal naranja en y igual a cuatro. Dos puntos verdes simétricos en menos uno coma cero y tres coma cero.`,
          }),
          caption: r`Abre hacia abajo: el vértice \rojo{$(1, 4)$} es el punto más alto y el valor máximo es \naranja{$4$}.`,
        },
      ],
    },

    auditory: {
      script:
        'El vértice de una parábola es su punto de giro: el lugar más bajo si abre hacia arriba, o el más alto si abre hacia abajo. Para encontrarlo, primero buscamos la coordenada equis. Tomas el número que acompaña a equis, le cambias el signo y lo divides entre el doble del coeficiente de equis cuadrada. Eso te da hache, y la recta vertical que pasa por ahí es el eje de simetría: si doblaras la hoja por esa recta, las dos mitades de la parábola coincidirían. ' +
        'Después, para la coordenada ye, sustituyes ese valor de equis en la función. Eso te da ka. El vértice es el punto hache coma ka. ' +
        'Por último, mira el signo del coeficiente de equis cuadrada. Si es positivo, la parábola sonríe y ka es el valor mínimo. Si es negativo, la parábola está triste y ka es el valor máximo. ' +
        'Recuerda: menos be entre dos a, y luego sustituye.',
      mnemonic: 'Menos be entre dos a; sustituyo y ya está: ese es el vértice, ahí se va a quedar.',
      selfTalk: '¿Por qué una parábola que sonríe tiene un valor mínimo pero no un máximo? Explícalo con tus palabras y di dónde se alcanza.',
    },

    reading: {
      text: r`**Definición.** Sea $f(x) = ax^2 + bx + c$ con $a \neq 0$. El **vértice** de su gráfica es el punto $(h, k)$ con

$$h = -\frac{b}{2a}, \qquad k = f(h) .$$

La recta vertical $x = h$ es el **eje de simetría**: para todo $t$, $f(h + t) = f(h - t)$.

**Valor extremo.** Si $a > 0$, la parábola abre hacia arriba y $f$ tiene un **valor mínimo** $k$, que se alcanza en $x = h$. Si $a < 0$, abre hacia abajo y $f$ tiene un **valor máximo** $k$, que se alcanza en $x = h$.

**Procedimiento.**

1. Identifica $a$, $b$ y $c$.
2. Calcula $h = -\frac{b}{2a}$; esa es la ecuación del eje, $x = h$.
3. Calcula $k = f(h)$ sustituyendo.
4. Escribe el vértice $(h, k)$ y, según el signo de $a$, di si $k$ es un mínimo o un máximo.

**Notas.**

- Si la función está en forma vértice, $f(x) = a(x - h)^2 + k$, el vértice se lee directamente: $(h, k)$.
- El vértice **no** es $(h, c)$: $c$ es la ordenada al origen, es decir, $f(0)$.
- El conjunto de valores que toma $f$ es $[k, \infty)$ si $a > 0$ y $(-\infty, k]$ si $a < 0$.`,
      terms: [
        { term: 'Vértice', def: r`Punto $(h, k)$ de la parábola donde cambia de dirección; es su punto más bajo o más alto.` },
        { term: 'Eje de simetría', def: r`Recta vertical $x = h$ que pasa por el vértice y divide la parábola en dos mitades iguales.` },
        { term: 'Valor máximo o mínimo', def: r`La coordenada $k$ del vértice: el mayor valor de $f$ si $a < 0$ o el menor si $a > 0$.` },
      ],
    },

    kinesthetic: {
      activity: r`Abre la exploración. Empieza con la parábola que abre hacia arriba, $|a| = 1$, $b = -4$ y $c = 1$. **Predice** primero y comprueba después: 1) ¿qué le pasa al vértice y al eje si cambias $b$ a $4$? 2) ¿y si subes $c$? 3) Cambia el signo de $a$: ¿el vértice se vuelve máximo o mínimo? Después haz lo siguiente: consigue una parábola cuyo eje de simetría sea $x = 1$ y cuyo valor máximo sea $5$. Anota qué valores de $s$, $|a|$, $b$ y $c$ usaste y verifica con $h = -\frac{b}{2a}$ en las lecturas.`,
      explore: {
        params: [
          { name: 's', label: r`\text{signo de } a`, min: -1, max: 1, step: 2, value: 1 },
          { name: 'a', label: r`|a|`, min: 1, max: 3, step: 1, value: 1 },
          { name: 'b', label: r`b`, min: -4, max: 4, step: 1, value: -4 },
          { name: 'c', label: r`c`, min: -4, max: 4, step: 1, value: 1 },
        ],
        graph: graph({
          x: [-8, 8],
          y: [-10, 10],
          fns: [{ expr: 's*a*x^2+b*x+c', color: 'azul' }],
          vlines: [{ at: '-b/(2*s*a)', color: 'morado', dashed: true }],
          hlines: [{ at: 'c-b^2/(4*s*a)', color: 'naranja', dashed: true }],
          points: [{ x: '-b/(2*s*a)', y: 'c-b^2/(4*s*a)', color: 'rojo' }],
          alt: `Parábola azul f de x igual a s por a por x al cuadrado más b x más c, con su vértice rojo, su eje de simetría vertical punteado morado y una línea horizontal naranja a la altura del vértice.`,
        }),
        readouts: [
          { label: r`$a = s \cdot |a|$`, expr: 's*a', decimals: 0 },
          { label: r`$h = -\frac{b}{2a}$`, expr: '-b/(2*s*a)', decimals: 2 },
          { label: r`$k = f(h)$`, expr: 'c-b^2/(4*s*a)', decimals: 2 },
        ],
        prompt: r`El eje \morado{morado} pasa por $x = h$; la línea \naranja{naranja} está a la altura $k$ del vértice \rojo{rojo}. Cambia $b$ y mira cuál de los dos se mueve; luego cambia $c$.`,
      },
    },

    formulas: [
      r`h = -\frac{b}{2a}`,
      r`k = f(h) = c - \frac{b^2}{4a}`,
      r`\text{Eje de simetría: } x = h`,
    ],

    mistakes: [
      {
        wrong: r`$f(x) = 2x^2 - 8x + 3$: $h = \dfrac{b}{2a} = \dfrac{-8}{4} = -2$`,
        right: r`$h = -\dfrac{b}{2a} = -\dfrac{-8}{4} = 2$`,
        why: r`Se olvida el signo menos de la fórmula. Escribe siempre $h = -\frac{b}{2a}$ y sustituye $b$ con su signo: el vértice de $x^2 - 6x$ está en $x = +3$, no en $-3$.`,
      },
      {
        wrong: r`Para $f(x) = 2x^2 - 8x + 3$ el vértice es $(2, 3)$`,
        right: r`$k = f(2) = 8 - 16 + 3 = -5$, vértice $(2, -5)$`,
        why: r`El número $c = 3$ es $f(0)$, donde la parábola corta el eje $y$, no la coordenada $y$ del vértice. Para $k$ hay que sustituir $h$ en la función.`,
      },
      {
        wrong: r`$f(x) = -x^2 + 4$ tiene un valor mínimo de $4$`,
        right: r`$f(x) = -x^2 + 4$ tiene un valor **máximo** de $4$`,
        why: r`Como $a = -1 < 0$ la parábola abre hacia abajo y el vértice es el punto más alto. Mira siempre el signo de $a$ antes de decir máximo o mínimo.`,
      },
    ],

    realWorld: r`La altura máxima que alcanza un balón, la ganancia máxima de un negocio o el área máxima de un terreno se calculan como el vértice de una parábola.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['desde-estandar', 'desde-vertice', 'desde-grafica'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'desde-vertice':
        return desdeVertice(rng, level);
      case 'valor-extremo':
        return valorExtremo(rng, level);
      case 'desde-grafica':
        return desdeGrafica(rng, level);
      default:
        return desdeEstandar(rng, level);
    }
  },
});
