/**
 * Factorizar trinomios x² + bx + c (coeficiente principal 1).
 */
import { defineTopic, r, ans, step, fmt, graph, table, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { box, par, shuffledTex } from './_polinomios-a';

const VARIANTS = ['factorizar', 'hallar-numeros', 'elegir-factorizacion'] as const;
type Variant = (typeof VARIANTS)[number];

/** Dos números enteros p ≠ q, ninguno cero, con p + q ≠ 0 (ni cuadrado perfecto ni diferencia de cuadrados). */
function genPair(rng: Rng, level: Level): [number, number] {
  for (let i = 0; i < 300; i++) {
    let p: number;
    let q: number;
    if (level === 1) {
      p = rng.int(1, 8);
      q = rng.int(1, 8);
    } else if (level === 2) {
      p = rng.intNZ(-9, 9);
      q = rng.intNZ(-9, 9);
    } else {
      p = rng.intNZ(-12, 12);
      q = rng.intNZ(-12, 12);
      if (Math.abs(p) < 3 && Math.abs(q) < 3) continue;
      if (p > 0 && q > 0 && rng.bool(0.75)) continue; // en el nivel 3 casi siempre hay algún signo negativo
    }
    if (p === q || p + q === 0) continue;
    if (level === 1 && p * q > 40) continue;
    return [p, q];
  }
  return [2, 3];
}

const trinomial = (p: number, q: number): Poly => Poly.of(1, p + q, p * q);

/** Pares de factores de c con el signo que exige b, junto con su suma. */
function candidatePairs(b: number, c: number): { m: number; n: number; sum: number }[] {
  const out: { m: number; n: number; sum: number }[] = [];
  const C = Math.abs(c);
  const sigma = b > 0 ? 1 : -1;
  for (let d = 1; d * d <= C; d++) {
    if (C % d !== 0) continue;
    const e = C / d;
    if (c > 0) out.push({ m: sigma * d, n: sigma * e, sum: sigma * (d + e) });
    else out.push({ m: -sigma * d, n: sigma * e, sum: sigma * (e - d) });
  }
  return out;
}

const pairLine = (pairs: { m: number; n: number; sum: number }[], p: number, q: number): string =>
  pairs
    .map((pr) => {
      const t = `${fmt.paren(pr.m)} \\text{ y } ${fmt.paren(pr.n)} \\to ${pr.sum}`;
      return (pr.m === p && pr.n === q) || (pr.m === q && pr.n === p) ? `\\verde{${t}}` : t;
    })
    .join(',\\quad ');

/** Texto del razonamiento de signos. */
function signText(b: number, c: number): string {
  if (c > 0) {
    return b > 0
      ? r`Como $c = ${c}$ es positivo, los dos números tienen el **mismo signo**; como $b = ${b}$ es positivo, los dos son **positivos**.`
      : r`Como $c = ${c}$ es positivo, los dos números tienen el **mismo signo**; como $b = ${b}$ es negativo, los dos son **negativos**.`;
  }
  return b > 0
    ? r`Como $c = ${c}$ es negativo, los números tienen **signos distintos**; como $b = ${b}$ es positivo, el de mayor valor absoluto es el positivo.`
    : r`Como $c = ${c}$ es negativo, los números tienen **signos distintos**; como $b = ${b}$ es negativo, el de mayor valor absoluto es el negativo.`;
}

/* -------------------------------------------------------------------------- */
/*  Factorizar                                                                 */
/* -------------------------------------------------------------------------- */

function factorizar(rng: Rng, level: Level): Problem {
  const [p, q] = genPair(rng, level);
  const P = trinomial(p, q);
  const b = p + q;
  const c = p * q;
  const shown = level === 3 && rng.bool(0.5) ? shuffledTex(rng, P) : P.toLatex();
  const pairs = candidatePairs(b, c);
  const f1 = Poly.of(1, p);
  const f2 = Poly.of(1, q);
  const pq = [p, q].sort((u, v) => u - v);
  return {
    variant: 'factorizar',
    statement: r`Factoriza el trinomio:

$$${shown}$$`,
    answer: ans.expr(`(${f1.toExpr()})(${f2.toExpr()})`, { form: 'factored' }),
    answerLatex: `${par(f1)}${par(f2)}`,
    oracle: { kind: 'equiv', expr: P.toExpr() },
    seconds: level === 1 ? 50 : level === 2 ? 70 : 100,
    hints: [
      r`Busca dos números que **multipliquen** $${c}$ (el término independiente) y **sumen** $${b}$ (el coeficiente de $x$).`,
      c > 0
        ? r`Como el producto es positivo, los dos números tienen el mismo signo: el de la suma.`
        : r`Como el producto es negativo, los dos números tienen signos distintos: el de mayor valor absoluto tiene el signo de la suma.`,
    ],
    solution: [
      step(
        r`El trinomio tiene la forma $x^2 + bx + c$. Identifica $b$ y $c$. La factorización será $(x + m)(x + n)$ con $m \cdot n = c$ y $m + n = b$.`,
        r`b = ${b}, \qquad c = ${c}`,
      ),
      step(
        r`${signText(b, c)} Revisa los pares de factores de $${Math.abs(c)}$ con esos signos y mira cuánto suman.`,
        pairLine(pairs, p, q),
        { prompt: r`¿Cuáles son los dos números que multiplican ${c} y suman ${b}?`, answer: ans.set(pq) },
      ),
      step(r`Escribe un factor $(x + \text{número})$ por cada número encontrado.`, `${par(f1)}${par(f2)}`),
      step(
        r`Comprueba multiplicando: el término medio es la suma de los dos números y el último es su producto.`,
        r`${par(f1)}${par(f2)} = ${P.toLatex()}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Hallar los dos números                                                     */
/* -------------------------------------------------------------------------- */

function hallarNumeros(rng: Rng, level: Level): Problem {
  const [p, q] = genPair(rng, level);
  const b = p + q;
  const c = p * q;
  const pairs = candidatePairs(b, c);
  const first = pairs[0]!;
  return {
    variant: 'hallar-numeros',
    statement: r`Halla los dos números cuyo producto es $${c}$ y cuya suma es $${b}$.`,
    answer: ans.set([p, q]),
    oracle: { kind: 'roots', lhs: `n^2 - (${b})n + (${c})`, rhs: '0', var: 'n' },
    seconds: level === 1 ? 40 : 60,
    hints: [
      r`Enumera los pares de enteros que multiplican $${c}$ y calcula la suma de cada uno.`,
      c > 0
        ? r`Producto positivo: los dos números tienen el mismo signo, el de la suma.`
        : r`Producto negativo: un número es positivo y el otro negativo.`,
    ],
    solution: [
      step(signText(b, c)),
      step(
        r`Anota los pares de factores de $${Math.abs(c)}$ con esos signos y su suma.`,
        pairLine(pairs, p, q),
        {
          prompt: r`¿Cuánto suman $${fmt.paren(first.m)}$ y $${fmt.paren(first.n)}$?`,
          answer: ans.num(first.sum),
        },
      ),
      step(
        r`El par cuya suma es $${b}$ es el buscado.`,
        r`${fmt.paren(p)} \cdot ${fmt.paren(q)} = ${c}, \qquad ${p} + ${fmt.paren(q)} = ${b}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Elegir la factorización correcta                                           */
/* -------------------------------------------------------------------------- */

function elegirFactorizacion(rng: Rng, level: Level): Problem {
  const [p, q] = genPair(rng, Math.max(level, 2) as Level);
  const P = trinomial(p, q);
  const b = p + q;
  const c = p * q;
  const mk = (m: number, n: number): { tex: string; poly: Poly } => {
    const [lo, hi] = m <= n ? [m, n] : [n, m];
    return { tex: `${par(Poly.of(1, lo))}${par(Poly.of(1, hi))}`, poly: Poly.of(1, lo).mul(Poly.of(1, hi)) };
  };
  const correct = mk(p, q);
  const others = candidatePairs(b, c).filter((pr) => !(pr.sum === b)); // mismo producto, otra suma
  const candidates = [
    mk(-p, -q), // signos cambiados
    ...others.map((pr) => mk(pr.m, pr.n)),
    mk(p, -q), // signo mal repartido
    mk(-p, q),
    mk(b, c), // usar b y c como factores
  ];
  const seen = new Set<string>([correct.tex]);
  const distractors: string[] = [];
  for (const cd of rng.shuffle(candidates)) {
    if (cd.poly.equals(P) || seen.has(cd.tex)) continue;
    seen.add(cd.tex);
    distractors.push(r`$${cd.tex}$`);
    if (distractors.length === 3) break;
  }
  return {
    variant: 'elegir-factorizacion',
    statement: r`¿Cuál es la factorización de $${P.toLatex()}$?`,
    answer: ans.choice([r`$${correct.tex}$`, ...distractors], 0),
    seconds: 45,
    hints: [
      r`Los números de los factores deben multiplicar $${c}$ **y** sumar $${b}$.`,
      r`Descarta opciones multiplicando mentalmente: el término medio de la opción debe ser $${fmt.coef(b, 'x')}$ y el último, $${c}$.`,
    ],
    solution: [
      step(r`Busca dos números con producto $${c}$ y suma $${b}$.`, r`${fmt.paren(p)} \cdot ${fmt.paren(q)} = ${c}, \qquad ${p} + ${fmt.paren(q)} = ${b}`),
      step(r`Los factores son $(x + \text{número})$ con esos números.`, correct.tex),
      step(r`Las demás opciones no cumplen alguna de las dos condiciones: o el producto no es $${c}$, o la suma no es $${b}$ (suelen tener un signo cambiado o un par de factores que no suma lo pedido).`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'polinomios/trinomios-simples',

  lesson: {
    intro: r`Un trinomio $x^2 + bx + c$ suele ser el producto de dos binomios $(x + m)(x + n)$. Al multiplicarlos, el término medio sale de **sumar** $m$ y $n$ y el último de **multiplicarlos**. Por eso, para factorizar, buscas dos números que **multipliquen $c$ y sumen $b$**.`,

    visual: {
      text: r`Piensa en el trinomio $x^2 + 5x + 6$ como piezas que se arman en un rectángulo: un cuadrado grande de área \azul{$x^2$}, dos rectángulos de área \naranja{$5x$ en total} (repartidos como $2x$ y $3x$) y seis cuadritos \verde{$6$}. El rectángulo mide $(x + 3)$ de ancho y $(x + 2)$ de alto, y los números $\rojo{2}$ y $\rojo{3}$ multiplican \verde{$6$} y suman \naranja{$5$}.

$$x^2 + \naranja{5}x + \verde{6} = (x + \rojo{2})(x + \rojo{3}) \qquad \rojo{2} + \rojo{3} = \naranja{5},\quad \rojo{2}\cdot\rojo{3} = \verde{6}$$

La segunda figura muestra cómo se busca el par para $x^2 + 7x + 12$: se listan los pares de factores de $12$ y se elige el que suma $7$. La tercera resume cómo los signos de $b$ y $c$ dicen los signos de los números.`,
      figures: [
        {
          figure: graph({
            x: [-1, 8],
            y: [-1, 7],
            axes: false,
            grid: false,
            equalAspect: true,
            segments: [
              ...box(0, 2, 4, 4, 'azul'),
              ...box(4, 2, 3, 4, 'naranja'),
              ...box(0, 0, 4, 2, 'naranja'),
              ...box(4, 0, 3, 2, 'verde'),
            ],
            labels: [
              { x: 2, y: 4, text: r`x^2`, color: 'azul' },
              { x: 5.5, y: 4, text: r`3x`, color: 'naranja' },
              { x: 2, y: 1, text: r`2x`, color: 'naranja' },
              { x: 5.5, y: 1, text: r`6`, color: 'verde' },
              { x: 2, y: 6.6, text: r`x` },
              { x: 5.5, y: 6.6, text: r`3`, color: 'rojo' },
              { x: -0.6, y: 4, text: r`x` },
              { x: -0.6, y: 1, text: r`2`, color: 'rojo' },
            ],
            alt: 'Un rectángulo armado con un cuadrado azul de área equis cuadrada, dos rectángulos naranja de áreas tres equis y dos equis, y un rectángulo verde de área seis. Sus lados miden equis más tres y equis más dos.',
          }),
          caption: r`El área $x^2 + 5x + 6$ forma un rectángulo de lados $(x + \rojo{3})$ y $(x + \rojo{2})$.`,
        },
        {
          figure: table({
            headers: [r`Pares de factores de $12$`, r`Suma`],
            rows: [
              [r`$1 \cdot 12$`, r`$13$`],
              [r`$2 \cdot 6$`, r`$8$`],
              [r`\verde{$3 \cdot 4$}`, r`\verde{$7$}  ✓`],
            ],
            alt: 'Tabla con los pares de factores de doce y sus sumas: uno y doce suman trece; dos y seis suman ocho; tres y cuatro suman siete, que es el par buscado.',
          }),
          caption: r`Para $x^2 + 7x + 12$ se necesita suma $7$: el par $3$ y $4$. Entonces $x^2 + 7x + 12 = (x + 3)(x + 4)$.`,
        },
        {
          figure: table({
            headers: [r`$c$`, r`$b$`, r`Los dos números`],
            rows: [
              [r`positivo`, r`positivo`, r`los dos **positivos**`],
              [r`positivo`, r`negativo`, r`los dos **negativos**`],
              [r`negativo`, r`positivo`, r`uno de cada signo; el **mayor** es positivo`],
              [r`negativo`, r`negativo`, r`uno de cada signo; el **mayor** es negativo`],
            ],
            alt: 'Tabla de signos: con c positivo los dos números tienen el signo de b; con c negativo tienen signos distintos y el de mayor valor absoluto tiene el signo de b.',
          }),
          caption: r`El signo de $c$ dice si los números son iguales o distintos; el de $b$, cuál manda.`,
        },
      ],
    },

    auditory: {
      script:
        'Factorizar un trinomio como equis cuadrada, más be equis, más ce, es resolver un pequeño acertijo. Buscas dos números. Los dos números tienen que cumplir dos cosas al mismo tiempo: multiplicados dan ce, el número solo del final, y sumados dan be, el número que acompaña a equis. ' +
        'Por ejemplo, equis cuadrada más cinco equis más seis. Busco dos números que multiplicados den seis y sumados den cinco. Uno por seis suma siete, no sirve. Dos por tres suma cinco, ese es. ' +
        'Entonces el trinomio es equis más dos, por equis más tres. ' +
        'Los signos te ayudan. Si el número final es positivo, los dos números son del mismo signo, y es el signo del número del medio. Si el número final es negativo, uno es positivo y el otro negativo, y el de mayor tamaño lleva el signo del número del medio. ' +
        'Siempre comprueba: multiplica los dos paréntesis y verifica que vuelves a obtener el trinomio.',
      mnemonic: 'Multiplican a ce, suman a be: el producto es el final, la suma es el medio.',
      selfTalk: 'Explica en voz alta cómo decides los signos de los dos números cuando el término independiente es negativo, y cómo compruebas tu factorización.',
    },

    reading: {
      text: r`**Definición.** Un trinomio $x^2 + bx + c$ con coeficiente principal $1$ se factoriza sobre los enteros cuando existen enteros $m$ y $n$ tales que
$$x^2 + bx + c = (x + m)(x + n), \qquad m + n = b, \quad m \cdot n = c .$$
Esto se debe a que $(x + m)(x + n) = x^2 + (m + n)x + mn$.

**Procedimiento.**

1. Si hay un factor común a todos los términos, extráelo primero.
2. Identifica $b$ y $c$.
3. Lista los pares de enteros cuyo producto es $c$ y busca el que suma $b$. Usa los signos: si $c > 0$, los dos números tienen el signo de $b$; si $c < 0$, tienen signos distintos y el de mayor valor absoluto tiene el signo de $b$.
4. Escribe $(x + m)(x + n)$.
5. Comprueba multiplicando.

**Notas.**

- Si ningún par de enteros cumple ambas condiciones, el trinomio no se factoriza con coeficientes enteros.
- Si $m = n$ se obtiene un cuadrado perfecto: $(x + m)^2$.
- Si $m = -n$, no hay término medio y es una diferencia de cuadrados.
- Los factores pueden escribirse en cualquier orden.`,
      terms: [
        { term: 'Trinomio', def: r`Polinomio de tres términos, como $x^2 - 5x + 6$.` },
        { term: 'Término independiente', def: r`El término sin variable, $c$ en $x^2 + bx + c$.` },
        { term: 'Factorización completa', def: r`Producto de factores que ya no se pueden descomponer más.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $m$ y $n$ para armar el trinomio $x^2 + bx + c$ que sale de multiplicar $(x + m)(x + n)$. **Predice** antes de mover: ¿dónde cortará la parábola al eje horizontal? Luego: 1) logra $b = 7$ y $c = 12$ y anota los valores de $m$ y $n$; 2) logra $b = -1$ y $c = -6$; 3) fija $m = 3$ y mueve $n$ a $-3$: ¿qué pasa con $b$? ¿Y con la parábola? Los puntos rojos marcan los valores de $x$ que anulan cada factor: ¿cómo se relacionan con $m$ y $n$?`,
      explore: {
        params: [
          { name: 'm', label: r`m`, min: -6, max: 6, step: 1, value: 2 },
          { name: 'n', label: r`n`, min: -6, max: 6, step: 1, value: 3 },
        ],
        graph: graph({
          x: [-10, 10],
          y: [-40, 40],
          fns: [{ expr: 'x^2 + (m + n)*x + m*n', color: 'azul' }],
          points: [
            { x: '-m', y: 0, color: 'rojo' },
            { x: '-n', y: 0, color: 'rojo' },
          ],
          alt: 'Parábola azul que abre hacia arriba, con dos puntos rojos sobre el eje horizontal en menos m y menos n, donde se anulan los factores.',
        }),
        readouts: [
          { label: r`$b = m + n$`, expr: 'm + n', decimals: 0 },
          { label: r`$c = m \cdot n$`, expr: 'm*n', decimals: 0 },
        ],
        prompt: r`La parábola \azul{$x^2 + bx + c$} con $b = m + n$ y $c = mn$ corta al eje en los puntos \rojo{$-m$ y $-n$}.`,
      },
    },

    formulas: [
      r`x^2 + bx + c = (x + m)(x + n) \quad\text{con}\quad m + n = b,\ m\,n = c`,
      r`(x + m)(x + n) = x^2 + (m + n)x + mn`,
    ],

    mistakes: [
      {
        wrong: r`$x^2 + 5x + 6 = (x + 1)(x + 6)$`,
        right: r`$x^2 + 5x + 6 = (x + 2)(x + 3)$`,
        why: r`Los números $1$ y $6$ multiplican $6$, pero suman $7$, no $5$. Debes cumplir las **dos** condiciones; comprueba la suma antes de escribir los factores.`,
      },
      {
        wrong: r`$x^2 - 5x + 6 = (x + 2)(x + 3)$`,
        right: r`$x^2 - 5x + 6 = (x - 2)(x - 3)$`,
        why: r`Si $b$ es negativo y $c$ positivo, los dos números son negativos. Multiplicar $(x + 2)(x + 3)$ da $+5x$; comprueba el signo del término medio.`,
      },
      {
        wrong: r`$x^2 + 2x - 15 = (x - 5)(x + 3)$`,
        right: r`$x^2 + 2x - 15 = (x + 5)(x - 3)$`,
        why: r`Con $c$ negativo los números tienen signos distintos, pero el de **mayor valor absoluto** debe llevar el signo de $b$: aquí $b = 2$ es positivo, así que $5$ es positivo y $-3$ es el negativo. Con $(x - 5)(x + 3)$ el término medio sería $-2x$.`,
      },
    ],

    realWorld: r`Factorizar $x^2 + bx + c$ es el paso clave para resolver ecuaciones cuadráticas sin fórmula y para hallar dónde una parábola corta al eje horizontal, por ejemplo para saber cuándo un proyectil vuelve al suelo o qué dimensiones tiene un terreno con un área dada.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['factorizar', 'hallar-numeros'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'hallar-numeros':
        return hallarNumeros(rng, level);
      case 'elegir-factorizacion':
        return elegirFactorizacion(rng, level);
      default:
        return factorizar(rng, level);
    }
  },
});
