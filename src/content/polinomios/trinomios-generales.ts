/**
 * Factorizar trinomios ax² + bx + c con a ≠ 1, con el método del producto «ac» y agrupación.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Poly, gcd } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  acData,
  bin,
  factExpr,
  factTex,
  groupingMath,
  lab,
  pairsMath,
  pickBins,
  pickDistractors,
  pickVar,
  rect,
  signReasoning,
  type Bins,
  type Cand,
  type Fact,
} from './_polinomios-b';

const VARIANTS = ['factorizar', 'numeros-ac', 'cual-factorizacion'] as const;
type Variant = (typeof VARIANTS)[number];

const trinomio = (b: Bins): Poly => {
  const d = acData(b.p, b.q, b.u, b.w);
  return Poly.of(d.a, d.b, d.c);
};

/* -------------------------------------------------------------------------- */
/*  Variante 1: factorizar                                                     */
/* -------------------------------------------------------------------------- */

function factorizar(rng: Rng, level: Level): Problem {
  const v = pickVar(rng, level);
  const B = pickBins(rng, level);
  const neg = level === 3 && rng.bool(0.3);
  const { p, q, u, w } = B;
  const D = acData(p, q, u, w);
  const core = trinomio(B);
  const poly = neg ? core.neg() : core;
  const fact: Fact = { c: neg ? -1 : 1, m: 0, fs: [{ p: bin(p, q) }, { p: bin(u, w) }] };
  const G = groupingMath(p, q, u, w, v);
  const L = core.toLatex(v);

  const steps = [];
  if (neg) {
    steps.push(
      step(
        r`El coeficiente de $${v}^{2}$ es negativo. Extrae $-1$ (cambia el signo de todos los términos) para trabajar con un coeficiente principal positivo.`,
        r`${poly.toLatex(v)} = -\left(${L}\right)`,
      ),
    );
  }
  steps.push(
    step(
      r`Identifica los coeficientes de $${L}$: $a = ${D.a}$, $b = ${D.b}$ y $c = ${D.c}$. Calcula $ac$: es el producto que deben tener los dos números que buscamos.`,
      r`ac = ${fmt.paren(D.a)}\cdot ${fmt.paren(D.c)} = ${D.ac}`,
      { prompt: r`¿Cuánto vale $ac$?`, answer: ans.num(D.ac) },
    ),
    step(
      r`Busca dos números cuyo producto sea $${D.ac}$ y cuya suma sea $b = ${D.b}$. ${signReasoning(D.ac, D.b)}`,
      r`${fmt.paren(D.m)}\cdot ${fmt.paren(D.n)} = ${D.ac}, \qquad ${D.m} ${fmt.signed(D.n)} = ${D.b}`,
      { prompt: r`¿Qué dos números multiplican ${D.ac} y suman ${D.b}?`, answer: ans.set([D.m, D.n]) },
    ),
    step(
      r`Parte el término de en medio, $${fmt.coef(D.b, v)}$, en la suma de esos dos números por $${v}$. El polinomio no cambia, porque $${D.m} ${fmt.signed(D.n)} = ${D.b}$.`,
      r`${L} = ${G.split}`,
    ),
    step(
      r`Agrupa de dos en dos y extrae el factor común de cada grupo. Al segundo grupo se le extrae el factor con el signo que haga que su paréntesis quede igual al del primero.`,
      r`${G.grouped} = ${G.extracted}`,
      { prompt: r`¿Qué binomio queda repetido entre paréntesis?`, answer: ans.expr(bin(u, w).toExpr(v), { form: 'simplified' }) },
    ),
    step(
      r`El binomio repetido es un factor común: extráelo. Lo que queda afuera es el otro factor. Comprueba multiplicando: $\left(${G.other}\right)\left(${G.common}\right) = ${G.split}$, que es el trinomio original.${neg ? r` No olvides el $-1$ del principio.` : ''}`,
      neg ? r`${poly.toLatex(v)} = ${factTex(fact, v)}` : r`${L} = ${factTex(fact, v)}`,
    ),
  );

  return {
    variant: 'factorizar',
    statement: r`Factoriza por completo $${poly.toLatex(v)}$. Escribe la respuesta como producto de factores.`,
    answer: ans.expr(factExpr(fact, v), { form: 'factored' }),
    answerLatex: factTex(fact, v),
    oracle: { kind: 'equiv', expr: poly.toExpr(v) },
    seconds: level === 1 ? 60 : level === 2 ? 90 : 120,
    hints: [
      neg
        ? r`Primero extrae $-1$ para que el coeficiente principal sea positivo; después multiplica $a$ por $c$.`
        : r`Multiplica $a$ por $c$ y busca dos números con ese producto cuya suma sea $b$.`,
      r`Con esos dos números parte el término de $${v}$ en dos, agrupa de dos en dos y saca factor común en cada grupo.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: los dos números del método                                     */
/* -------------------------------------------------------------------------- */

function numerosAc(rng: Rng, level: Level): Problem {
  const v = pickVar(rng, level);
  const B = pickBins(rng, level);
  const { p, q, u, w } = B;
  const D = acData(p, q, u, w);
  const L = trinomio(B).toLatex(v);

  return {
    variant: 'numeros-ac',
    statement: r`Para factorizar $${L}$ con el método del producto $ac$, busca dos números cuyo producto sea $ac$ y cuya suma sea $b$. Escribe los dos números separados por comas.`,
    answer: ans.set([D.m, D.n]),
    oracle: { kind: 'roots', lhs: `k^2 - (${D.b})*k + (${D.ac})`, rhs: '0', var: 'k' },
    seconds: level === 1 ? 45 : 70,
    hints: [
      r`Primero calcula $ac$. Los dos números deben multiplicar ese valor, no solo $c$.`,
      r`Prueba pares de factores de $${Math.abs(D.ac)}$ con los signos adecuados hasta que la suma sea $${D.b}$.`,
    ],
    solution: [
      step(
        r`Identifica $a = ${D.a}$, $b = ${D.b}$ y $c = ${D.c}$, y calcula $ac$.`,
        r`ac = ${fmt.paren(D.a)}\cdot ${fmt.paren(D.c)} = ${D.ac}`,
        { prompt: r`¿Cuánto vale $ac$?`, answer: ans.num(D.ac) },
      ),
      step(
        r`Los dos números deben multiplicar $${D.ac}$. ${signReasoning(D.ac, D.b)} Prueba los pares de factores y suma cada uno hasta llegar a $${D.b}$.`,
        pairsMath(D.ac, D.b),
      ),
      step(
        r`Los números son $${D.m}$ y $${D.n}$. Comprueba las dos condiciones. Con ellos podrías partir $${fmt.coef(D.b, v)}$ en $${fmt.terms([[D.m, v], [D.n, v]])}$ y seguir agrupando.`,
        r`${fmt.paren(D.m)}\cdot ${fmt.paren(D.n)} = ${D.ac}, \qquad ${D.m} ${fmt.signed(D.n)} = ${D.b}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: reconocer la factorización correcta                            */
/* -------------------------------------------------------------------------- */

function cualFactorizacion(rng: Rng, level: Level): Problem {
  const v = pickVar(rng, level);
  const B = pickBins(rng, level);
  const { p, q, u, w } = B;
  const target = trinomio(B);
  const prod = (a: number, b: number, c: number, d: number): { tex: string; poly: Poly } => ({
    tex: r`\left(${bin(a, b).toLatex(v)}\right)\left(${bin(c, d).toLatex(v)}\right)`,
    poly: bin(a, b).mul(bin(c, d)),
  });
  const correct = prod(p, q, u, w);
  const cands: Cand[] = [
    { ...prod(p, w, u, q), why: r`Se intercambiaron los términos constantes entre los binomios, y eso cambia los productos cruzados.` },
    { ...prod(p, -q, u, -w), why: r`Con los dos signos de las constantes cambiados, el término central sale con el signo contrario.` },
    { ...prod(p, q, u, -w), why: r`Con un solo signo cambiado, el producto de las constantes da $${fmt.num(-D(B).c)}$ en lugar de $${fmt.num(D(B).c)}$.` },
    { ...prod(p * u, q, 1, w), why: r`Los coeficientes de $${v}$ no se repartieron bien: el producto cruzado no da el término central.` },
    { ...prod(p * u, w, 1, q), why: r`Los coeficientes de $${v}$ no se repartieron bien: el producto cruzado no da el término central.` },
    { ...prod(p, q + 1, u, w), why: r`Un término constante está mal: el producto de las constantes no es $c$.` },
  ];
  const ds = pickDistractors(rng, target, correct.tex, cands);
  while (ds.length < 3) {
    const k = ds.length + 2;
    const alt = prod(p, q, u, w + k);
    if (!alt.poly.equals(target) && !ds.some((d) => d.poly.equals(alt.poly))) {
      ds.push({ ...alt, why: r`El producto de las constantes no es $c$.` });
    }
  }
  const options = [r`$${correct.tex}$`, ...ds.map((d) => r`$${d.tex}$`)];
  const L = target.toLatex(v);

  const lines = ds.map((d) => r`${d.tex} &= ${d.poly.toLatex(v)}`).join(r` \\ `);

  return {
    variant: 'cual-factorizacion',
    statement: r`¿Cuál de las siguientes es la factorización de $${L}$?`,
    answer: ans.choice(options, 0),
    seconds: 60,
    hints: [
      r`Multiplica los primeros términos de cada binomio: deben dar $${D(B).a}${v}^{2}$. Multiplica los últimos: deben dar $${fmt.num(D(B).c)}$.`,
      r`Si esas dos condiciones se cumplen en más de una opción, revisa el término central con los productos cruzados.`,
    ],
    solution: [
      step(
        r`Revisa los extremos: el producto de los primeros términos debe ser $${fmt.coef(D(B).a, `${v}^{2}`)}$ y el de los últimos, $${fmt.num(D(B).c)}$. Con eso solo no basta, porque varias opciones pueden cumplirlo.`,
      ),
      step(
        r`Calcula el término central con los productos cruzados (el de afuera más el de adentro) de la opción correcta.`,
        r`\left(${bin(p, q).toLatex(v)}\right)\left(${bin(u, w).toLatex(v)}\right) = ${fmt.terms([[D(B).a, `${v}^{2}`], [p * w, v], [q * u, v], [D(B).c, '']])} = ${L}`,
        { prompt: r`¿Cuánto vale el coeficiente de $${v}$ al sumar los productos cruzados?`, answer: ans.num(D(B).b) },
      ),
      step(
        r`Las otras opciones, al multiplicarlas, no dan el trinomio original:`,
        r`\begin{aligned} ${lines} \end{aligned}`,
      ),
    ],
  };
}

/** Coeficientes del trinomio (px + q)(ux + w). */
function D(b: Bins) {
  return acData(b.p, b.q, b.u, b.w);
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'polinomios/trinomios-generales',

  lesson: {
    intro: r`Cuando el coeficiente de $x^2$ no es $1$, ya no basta con buscar dos números que multipliquen $c$ y sumen $b$: también interviene $a$. El **método del producto $ac$** lo resuelve con un truco: parte el término de en medio en dos pedazos, y el trinomio de tres términos se convierte en uno de cuatro que se factoriza por agrupación. Factorizar así es deshacer la multiplicación de dos binomios.`,

    visual: {
      text: r`El rectángulo es la multiplicación $(2x + 1)(3x + 2)$: sus lados miden $2x + 1$ y $3x + 2$, y su área total es el trinomio. La pieza \azul{azul} es $\azul{6x^2}$; las dos piezas \verde{verdes} son $\verde{4x}$ y $\verde{3x}$, y juntas forman el término de en medio, $7x$; la pieza \rojo{roja} es $\rojo{2}$.

Fíjate en los números de las piezas verdes: $\verde{4}$ y $\verde{3}$ suman $7$ (el coeficiente de $x$) y se multiplican para dar $12$, que es justo $a \cdot c = 6 \cdot 2$. Esos son los dos números que busca el método. En la tabla, de todos los pares con producto $12$, solo uno suma $7$.`,
      figures: [
        {
          figure: graph({
            x: [-2, 7],
            y: [-1, 5.5],
            axes: false,
            grid: false,
            equalAspect: true,
            segments: [
              ...rect(0, 1.5, 4, 4, 'azul'),
              ...rect(4, 1.5, 6, 4, 'verde'),
              ...rect(0, 0, 4, 1.5, 'verde'),
              ...rect(4, 0, 6, 1.5, 'rojo'),
            ],
            labels: [
              lab(2, 2.75, r`6x^{2}`, 'azul'),
              lab(5, 2.75, r`4x`, 'verde'),
              lab(2, 0.75, r`3x`, 'verde'),
              lab(5, 0.75, r`2`, 'rojo'),
              lab(2, 4.5, r`3x`),
              lab(5, 4.5, r`2`),
              lab(-0.9, 2.75, r`2x`),
              lab(-0.9, 0.75, r`1`),
            ],
            alt: `Un rectángulo dividido en cuatro piezas. Arriba a la izquierda, una pieza azul de área seis equis cuadrada; arriba a la derecha, una pieza verde de área cuatro equis; abajo a la izquierda, otra pieza verde de área tres equis; abajo a la derecha, una pieza roja de área dos. Los lados miden dos equis más uno y tres equis más dos.`,
          }),
          caption: r`Área total: $\azul{6x^2} + \verde{4x} + \verde{3x} + \rojo{2} = 6x^2 + 7x + 2$. Las piezas verdes cumplen $4 + 3 = 7$ y $4 \cdot 3 = 6 \cdot 2$.`,
        },
        {
          figure: table({
            headers: [r`Par con producto $12$`, r`Suma`],
            rows: [
              [r`$1$ y $12$`, r`$13$`],
              [r`$2$ y $6$`, r`$8$`],
              [r`$\verde{3}$ y $\verde{4}$`, r`$\verde{7}$`],
            ],
            alt: 'Tabla con tres pares de números cuyo producto es doce y sus sumas: uno y doce suman trece, dos y seis suman ocho, tres y cuatro suman siete.',
          }),
          caption: r`Solo $3$ y $4$ suman $7$: son los números que parten $7x$ en $3x + 4x$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que tienes el trinomio seis equis cuadrada más siete equis menos tres, y quieres saber qué dos binomios se multiplicaron para formarlo. ' +
        'Cuando el número de equis cuadrada es uno, es fácil. Aquí es seis, así que usamos un truco. ' +
        'Primero multiplica el primer número por el último: seis por menos tres, menos dieciocho. ' +
        'Ahora busca dos números que multiplicados den menos dieciocho y sumados den siete, el número de en medio. Esos números son menos dos y nueve. ' +
        'Con ellos partes el término de en medio: siete equis se convierte en menos dos equis más nueve equis. ' +
        'Ya tienes cuatro términos. Los agrupas de dos en dos, sacas el factor común de cada pareja, y aparece un paréntesis repetido. ' +
        'Ese paréntesis repetido es uno de los factores, y lo que quedó afuera es el otro. ' +
        'Al final, multiplica los dos binomios para comprobar que recuperas el trinomio.',
      mnemonic: 'Multiplica los extremos, suma en el medio: parte, agrupa y saca el paréntesis repetido.',
      selfTalk:
        'Explícalo en voz alta: ¿por qué al partir el término de en medio en dos pedazos el trinomio sigue valiendo lo mismo, y por qué después aparece un paréntesis repetido?',
    },

    reading: {
      text: r`**Definición.** Un trinomio $ax^2 + bx + c$ con $a \neq 1$ (y coeficientes enteros sin factor común) se factoriza, cuando es posible, como producto de dos binomios con coeficientes enteros:

$$ax^2 + bx + c = (px + q)(ux + w), \qquad pu = a,\quad qw = c,\quad pw + qu = b.$$

**Procedimiento (método del producto $ac$).**

1. Si los tres términos tienen un factor común, extráelo primero. Si $a < 0$, extrae también $-1$.
2. Calcula $ac$.
3. Busca dos enteros $m$ y $n$ tales que $mn = ac$ y $m + n = b$.
4. Reescribe el término central: $ax^2 + bx + c = ax^2 + mx + nx + c$.
5. Agrupa los términos de dos en dos y extrae el factor común de cada grupo; debe quedar el mismo binomio en los dos.
6. Extrae ese binomio común: el resultado es el producto de los dos factores.
7. Comprueba multiplicando los binomios.

**Notas.**

- Si no existen enteros $m$ y $n$ que cumplan las dos condiciones, el trinomio no se factoriza con coeficientes enteros.
- Cuando existen, el par $\{m, n\}$ es único, pues son las raíces de $t^2 - bt + ac = 0$.
- Si $ac > 0$, $m$ y $n$ tienen el mismo signo (el de $b$). Si $ac < 0$, tienen signos distintos y el de mayor valor absoluto tiene el signo de $b$.
- El orden en que escribas $mx$ y $nx$ no importa: obtienes los mismos factores, en otro orden.`,
      terms: [
        { term: 'Trinomio', def: r`Polinomio de tres términos, como $ax^2 + bx + c$.` },
        { term: 'Método del producto ac', def: r`Procedimiento que parte el término central usando dos números con producto $ac$ y suma $b$, y factoriza por agrupación.` },
        { term: 'Factorización por agrupación', def: r`Extraer el factor común de grupos de términos hasta que aparezca un binomio común a todos.` },
      ],
    },

    kinesthetic: {
      activity: r`Usa los deslizadores para armar el producto $(ax + b)(cx + d)$ y mira el trinomio que resulta. Los números $m = ad$ y $n = bc$ son los que el método busca. 1) Pon $a = 2$, $b = 3$, $c = 3$, $d = -1$ y, **antes de leer** las lecturas, predice el trinomio; luego compáralo. 2) Comprueba que $m + n$ es el coeficiente de $x$ y que $m \cdot n = (ac)(bd)$. 3) Ahora al revés: busca valores de los deslizadores para que el trinomio sea $6x^2 + 7x - 3$. ¿Cuántos intentos necesitaste y qué te ayudó a acertar?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 1, max: 3, step: 1, value: 2 },
          { name: 'b', label: 'b', min: -4, max: 4, step: 1, value: 3 },
          { name: 'c', label: 'c', min: 1, max: 3, step: 1, value: 3 },
          { name: 'd', label: 'd', min: -4, max: 4, step: 1, value: -1 },
        ],
        graph: graph({
          x: [-6, 6],
          y: [-20, 20],
          fns: [{ expr: '(a*x + b)*(c*x + d)', color: 'azul' }],
          points: [
            { x: '-b/a', y: 0, color: 'rojo' },
            { x: '-d/c', y: 0, color: 'rojo' },
          ],
          alt: 'Parábola azul que corta el eje horizontal en dos puntos rojos, los ceros de los dos binomios.',
        }),
        readouts: [
          { label: r`Coeficiente de $x^2$: $ac$`, expr: 'a*c', decimals: 0 },
          { label: r`Coeficiente de $x$: $ad + bc$`, expr: 'a*d + b*c', decimals: 0 },
          { label: r`Término constante: $bd$`, expr: 'b*d', decimals: 0 },
          { label: r`$m = ad$`, expr: 'a*d', decimals: 0 },
          { label: r`$n = bc$`, expr: 'b*c', decimals: 0 },
        ],
        prompt: r`El trinomio es $(ac)x^2 + (ad + bc)x + bd$. Observa que $m + n$ siempre da el coeficiente de $x$ y que $m \cdot n = (ac)(bd)$.`,
      },
    },

    formulas: [
      r`(px + q)(ux + w) = pu\,x^{2} + (pw + qu)\,x + qw`,
      r`ax^{2} + bx + c = ax^{2} + mx + nx + c, \qquad mn = ac,\quad m + n = b`,
    ],

    mistakes: [
      {
        wrong: r`Para $6x^2 + 7x - 3$ busco dos números que multipliquen $-3$ y sumen $7$.`,
        right: r`Busco dos números que multipliquen $ac = -18$ y sumen $7$: son $-2$ y $9$.`,
        why: r`Con $a = 1$ basta mirar $c$, pero cuando $a \neq 1$ el producto que importa es $ac$. Calcúlalo antes de buscar los números.`,
      },
      {
        wrong: r`$6x^2 + 7x - 3 = (2x + 3)(3x + 1)$`,
        right: r`$6x^2 + 7x - 3 = (2x + 3)(3x - 1)$`,
        why: r`El producto de las constantes debe ser $c = -3$, pero $3 \cdot 1 = 3$. Multiplica siempre de vuelta: $(2x + 3)(3x + 1) = 6x^2 + 11x + 3$, que no es el trinomio.`,
      },
      {
        wrong: r`$4x^2 + 10x + 6 = (2x + 3)(2x + 2)$`,
        right: r`$4x^2 + 10x + 6 = 2(2x + 3)(x + 1)$`,
        why: r`Los tres términos tienen factor común $2$ y debió extraerse primero; por eso $(2x + 2)$ todavía se podía factorizar. Siempre empieza buscando factor común.`,
      },
    ],

    realWorld: r`Factorizar trinomios permite resolver ecuaciones cuadráticas, como hallar cuándo vuelve al suelo un objeto lanzado hacia arriba, y es la base para simplificar fracciones algebraicas.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'numeros-ac':
        return numerosAc(rng, level);
      case 'cual-factorizacion':
        return cualFactorizacion(rng, level);
      default:
        return factorizar(rng, level);
    }
  },
});
