/**
 * Fórmulas de sumatorias: linealidad de Σ y las fórmulas de Σ1, Σi, Σi² y Σi³.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  POWER_SUM_TEX, cleanTraps, exactAns, joinProducts, powTex, powerSum, powerSumChain, sigma, sumFromTo, sumTo, termsEx, termsTex, POWER_SUM,
  type SumTerm,
} from './_integral-definida-a';

const VARIANTS = ['una-potencia', 'combinada', 'desde-m', 'forma-cerrada'] as const;
type Variant = (typeof VARIANTS)[number];

/** Términos c·i^p con las potencias dadas (de mayor a menor); el coeficiente principal es positivo. */
function randTerms(rng: Rng, powers: number[], k: number): SumTerm[] {
  return powers.map((p, idx) => ({ p, c: idx === 0 ? rng.int(1, k) : rng.intNZ(-k, k) }));
}

/** `\sum_{i=1}^{n} i^p` con límite superior dado. */
const sumPow = (p: number, upper: string | number): string => String.raw`\sum_{i=1}^{${upper}} ${powTex(p)}`;

/** Cadena «a·V₂ + b·V₁ + c·n = total» de la suma de 1 a n. */
function chainTo(list: SumTerm[], n: number): string {
  const items = list.map((t) => [t.c, String(powerSum(t.p, n).toNumber())] as [number, string]);
  return `${joinProducts(items)} = ${sumTo(list, n).toNumber()}`;
}

/** Linealidad: Σ(a i² + b i + c) = a Σ i² + b Σ i + c Σ 1. */
function splitTex(list: SumTerm[], upper: string | number): string {
  const parts = list.map((t) => [t.c, sumPow(t.p, upper)] as [number, string]);
  return fmt.terms(parts);
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: una sola potencia con coeficiente                              */
/* -------------------------------------------------------------------------- */

function unaPotencia(rng: Rng, level: Level): Problem {
  const p = rng.pick([1, 2, 3]);
  const c = level === 1 ? 1 : level === 2 ? rng.intNZ(-6, 6, [1, -1]) : rng.intNZ(-9, 9, [1, -1]);
  const n = level === 1 ? rng.int(4, 10) : level === 2 ? rng.int(8, 20) : rng.int(15, 30);
  const list: SumTerm[] = [{ c, p }];
  const S = powerSum(p, n).toNumber();
  const total = c * S;
  const formula = POWER_SUM_TEX[p]!;

  const subst = step(
    r`Aplica la fórmula $\sum_{i=1}^{n} ${powTex(p)} = ${formula}$ con $n = ${n}$.`,
    r`${sumPow(p, n)} = ${powerSumChain(p, n)}`,
    { prompt: r`¿Cuánto vale $${sumPow(p, n)}$?`, answer: ans.num(S) },
  );
  const solution =
    c === 1
      ? [
          step(r`Es la suma de una sola potencia de $i$, de $1$ a $n = ${n}$: hay una fórmula para ella.`, r`\sum_{i=1}^{n} ${powTex(p)} = ${formula}`),
          subst,
        ]
      : [
          step(
            r`Una constante que multiplica puede salir de la sumatoria.`,
            r`${sigma(1, n, list)} = ${c} \sum_{i=1}^{${n}} ${powTex(p)}`,
          ),
          subst,
          step(r`Multiplica por la constante que sacaste.`, r`${c} \cdot ${fmt.paren(S)} = ${total}`),
        ];

  const traps = cleanTraps(total, [
    { value: S, message: r`Olvidaste multiplicar por la constante $${c}$ que salió de la sumatoria.` },
    ...(p === 2 ? [{ value: c * powerSum(1, n).toNumber() ** 2, message: r`Elevaste al cuadrado la suma de los enteros, pero $\sum i^{2} \neq \left(\sum i\right)^{2}$. Usa la fórmula con $2n+1$.` }] : []),
    ...(p === 3 ? [{ value: c * powerSum(1, n).toNumber(), message: r`Esa es la fórmula de $\sum i$. Para $\sum i^{3}$ hay que elevar al cuadrado.` }] : []),
    ...(p === 1 ? [{ value: c * n * n, message: r`$\sum i$ no es $n^{2}$: la fórmula es $\frac{n(n+1)}{2}$.` }] : []),
  ]);

  return {
    variant: 'una-potencia',
    statement: r`Evalúa $${sigma(1, n, list)}$.`,
    answer: ans.num(total),
    oracle: { kind: 'sum', term: termsEx(list), var: 'k', from: 1, to: n },
    traps,
    seconds: level === 1 ? 45 : 70,
    hints: [
      r`Hay una fórmula para $\sum_{i=1}^{n} ${powTex(p)}$: $${formula}$.${c === 1 ? '' : r` Saca la constante $${c}$ de la sumatoria antes de usarla.`}`,
      r`Sustituye $n = ${n}$ y calcula con cuidado el orden de las operaciones.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: combinación de potencias y constante                           */
/* -------------------------------------------------------------------------- */

function combinada(rng: Rng, level: Level): Problem {
  const sets: number[][] =
    level === 1 ? [[1, 0], [2, 0]] : level === 2 ? [[2, 1], [2, 0], [3, 1], [2, 1, 0], [3, 0]] : [[3, 2, 1], [3, 2, 0], [3, 1, 0], [2, 1, 0], [3, 2]];
  const k = level === 1 ? 5 : level === 2 ? 6 : 9;
  const list = randTerms(rng, rng.pick(sets), k);
  const n = level === 1 ? rng.int(5, 10) : level === 2 ? rng.int(8, 18) : rng.int(10, 24);
  const total = sumTo(list, n).toNumber();
  const first = list[0]!;
  const constant = list.find((t) => t.p === 0);

  const traps = cleanTraps(total, [
    ...(constant
      ? [{
          value: total - constant.c * n + constant.c,
          message: r`La suma de una constante $c$ repetida $n$ veces es $c \cdot n$, no $c$: $\sum_{i=1}^{n} ${constant.c} = ${constant.c} \cdot n$.`,
        }]
      : []),
    { value: total - sumTo([first], n).toNumber(), message: r`Se te pasó un sumando: reparte la sumatoria entre TODOS los términos, cada uno con su fórmula.` },
  ]);

  return {
    variant: 'combinada',
    statement: r`Evalúa $${sigma(1, n, list)}$.`,
    answer: ans.num(total),
    oracle: { kind: 'sum', term: termsEx(list), var: 'k', from: 1, to: n },
    traps,
    seconds: level === 1 ? 70 : level === 2 ? 110 : 150,
    hints: [
      r`La sumatoria de una suma es la suma de las sumatorias, y las constantes salen: separa $${termsTex(list)}$ en una sumatoria por cada término.`,
      r`Fórmulas útiles: $\sum 1 = n$, $\sum i = \frac{n(n+1)}{2}$, $\sum i^{2} = \frac{n(n+1)(2n+1)}{6}$, $\sum i^{3} = \left[\frac{n(n+1)}{2}\right]^{2}$.`,
    ],
    solution: [
      step(
        r`Usa la linealidad: la sumatoria se reparte entre los términos y las constantes salen de ella.`,
        r`${sigma(1, n, list)} = ${splitTex(list, n)}`,
      ),
      step(
        r`Calcula cada sumatoria con su fórmula, con $n = ${n}$.`,
        list.map((t) => r`${sumPow(t.p, n)} = ${t.p === 0 ? String(n) : powerSumChain(t.p, n)}`).join(r`, \qquad `),
        { prompt: r`¿Cuánto vale $${sumPow(first.p, n)}$?`, answer: ans.num(powerSum(first.p, n).toNumber()) },
      ),
      step(r`Multiplica cada resultado por su coeficiente y suma.`, chainTo(list, n)),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: la suma no empieza en 1                                        */
/* -------------------------------------------------------------------------- */

function desdeM(rng: Rng, level: Level): Problem {
  const list: SumTerm[] =
    level === 1
      ? [{ c: rng.pick([1, 1, 2, 3]), p: rng.pick([1, 2]) }]
      : randTerms(rng, rng.pick(level === 2 ? [[2, 1], [2, 0], [3, 0], [1, 0], [2]] : [[3, 2, 1], [3, 1, 0], [3, 2], [2, 1, 0]]), level === 2 ? 5 : 7);
  const m = level === 1 ? rng.int(2, 4) : level === 2 ? rng.int(2, 6) : rng.int(3, 8);
  const n = m + (level === 1 ? rng.int(4, 9) : level === 2 ? rng.int(6, 14) : rng.int(8, 16));
  const upTo = sumTo(list, n);
  const before = sumTo(list, m - 1);
  const total = upTo.sub(before).toNumber();
  const lastOmitted = m - 1;

  const traps = cleanTraps(total, [
    { value: upTo.toNumber(), message: r`Esa es la suma desde $i = 1$. Faltó restar los términos de $i = 1$ hasta $i = ${lastOmitted}$, que no forman parte de la suma.` },
    { value: upTo.sub(sumTo(list, m)).toNumber(), message: r`Restaste de más: el término $i = ${m}$ SÍ está en la suma. Se restan solo los de $i = 1$ hasta $i = ${lastOmitted}$.` },
  ]);

  const skipped = Array.from({ length: lastOmitted }, (_, j) => j + 1);
  const skippedTerms = skipped.map((j) => sumTo(list, j).sub(sumTo(list, j - 1)).toNumber());

  return {
    variant: 'desde-m',
    statement: r`Evalúa $${sigma(m, n, list)}$.`,
    answer: ans.num(total),
    oracle: { kind: 'sum', term: termsEx(list), var: 'k', from: m, to: n },
    traps,
    seconds: level === 1 ? 80 : level === 2 ? 120 : 160,
    hints: [
      r`Las fórmulas empiezan en $i = 1$. Escribe la suma como la de $i = 1$ hasta $${n}$ menos la de $i = 1$ hasta $${lastOmitted}$.`,
      r`Los términos que sobran son $i = ${skipped.join(', ')}$: ¡son pocos! Puedes calcularlos con la misma fórmula o sumándolos a mano.`,
    ],
    solution: [
      step(
        r`Las fórmulas parten de $i = 1$, así que a la suma de $1$ a $${n}$ le quitamos los términos que no están en la nuestra (de $1$ a $${lastOmitted}$).`,
        r`${sigma(m, n, list)} = ${sigma(1, n, list)} - ${sigma(1, lastOmitted, list)}`,
      ),
      step(
        r`Calcula la suma de $1$ a $${n}$ con las fórmulas.`,
        r`${sigma(1, n, list)} = ${chainTo(list, n)}`,
        { prompt: r`¿Cuánto vale $${sigma(1, n, list)}$?`, answer: ans.num(upTo.toNumber()) },
      ),
      step(
        r`Calcula la suma de los términos que sobran (${lastOmitted === 1 ? 'solo uno' : `${lastOmitted} términos`}).`,
        r`${sigma(1, lastOmitted, list)} = ${skippedTerms.map((v, i) => (i === 0 ? String(v) : v < 0 ? `- ${-v}` : `+ ${v}`)).join(' ')} = ${before.toNumber()}`,
      ),
      step(r`Resta.`, r`${upTo.toNumber()} - ${fmt.paren(before.toNumber())} = ${total}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: forma cerrada en n                                             */
/* -------------------------------------------------------------------------- */

function formaCerrada(rng: Rng, level: Level): Problem {
  const sets: number[][] =
    level === 1 ? [[1, 0], [1], [0]] : level === 2 ? [[2, 1], [2, 0], [2, 1, 0], [1, 0]] : [[3, 1], [3, 2], [3, 2, 1], [3, 1, 0], [2, 1, 0]];
  let list: SumTerm[] = [];
  for (let i = 0; i < 50; i++) {
    list = randTerms(rng, rng.pick(sets), level === 1 ? 5 : level === 2 ? 6 : 8);
    if (list.length >= 2 || list[0]!.p >= 2) break;
  }
  // La respuesta como polinomio en n.
  let poly = POWER_SUM[0]!.scale(0);
  for (const t of list) poly = poly.add(POWER_SUM[t.p]!.scale(t.c));
  // Comprobación defensiva: la forma cerrada coincide con la suma directa.
  for (const n0 of [1, 4, 7]) {
    if (!poly.eval(n0).equals(sumTo(list, n0))) throw new Error('forma-cerrada: el polinomio no coincide con la suma directa');
  }
  const oracleExpr = list
    .map((t) => {
      const base = ['n', '(n*(n+1)/2)', '(n*(n+1)*(2*n+1)/6)', '((n*(n+1)/2)^2)'][t.p]!;
      return `(${t.c})*${base}`;
    })
    .join(' + ');

  return {
    variant: 'forma-cerrada',
    statement: r`Escribe $${sigma(1, 'n', list)}$ como una expresión en $n$, sin sumatoria.`,
    answer: ans.expr(poly.toExpr('n')),
    oracle: { kind: 'equiv', expr: oracleExpr, vars: ['n'] },
    seconds: level === 1 ? 70 : level === 2 ? 120 : 170,
    hints: [
      r`Reparte la sumatoria entre los términos y saca las constantes. Cada pieza tiene fórmula: $\sum 1 = n$, $\sum i = \frac{n(n+1)}{2}$, $\sum i^{2} = \frac{n(n+1)(2n+1)}{6}$, $\sum i^{3} = \left[\frac{n(n+1)}{2}\right]^{2}$.`,
      r`Al final puedes dejar la expresión como la obtengas o desarrollarla: cualquier forma equivalente es válida.`,
    ],
    solution: [
      step(
        r`Reparte la sumatoria entre los términos y saca las constantes.`,
        r`${sigma(1, 'n', list)} = ${splitTex(list, 'n')}`,
      ),
      step(
        r`Sustituye cada sumatoria por su fórmula (con $n$ sin número, porque queremos una expresión en $n$).`,
        joinProducts(list.map((t) => [t.c, t.p === 0 ? 'n' : POWER_SUM_TEX[t.p]!] as [number, string])),
      ),
      step(
        r`Desarrolla y reúne los términos semejantes.`,
        r`${poly.toLatex('n')}`,
        { prompt: r`¿Cuál es el coeficiente del término de mayor grado (grado ${poly.degree})?`, answer: exactAns(poly.lead) },
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'integral-definida/sumatorias',

  lesson: {
    intro: r`Una **sumatoria** $\sum$ es una suma larga escrita en una sola línea. Sumar $1 + 2 + \dots + n$, o los cuadrados o los cubos, tiene fórmulas cerradas que evitan sumar término por término. Las usarás para calcular áreas exactas bajo una curva con sumas de Riemann.`,

    visual: {
      text: r`Cada barra \azul{azul} tiene ancho $1$ y altura $i$, así que su área es $i$: todas juntas suman $1 + 2 + 3 + 4 + 5$. Compáralas con el triángulo bajo la recta \naranja{naranja} $y = x$, que mide $\frac{n^2}{2}$, y con las puntas que sobresalen, medio cuadro por barra:

$$\sum_{i=1}^{n} i = \azul{\frac{n^2}{2}} + \naranja{\frac{n}{2}} = \frac{n(n+1)}{2}$$

En la tabla mira cómo crecen las tres sumas. Fíjate en que cada número de la última columna es el cuadrado del de la segunda: $\sum i^3 = \left(\sum i\right)^2$.`,
      figures: [
        {
          figure: graph({
            x: [0, 6],
            y: [0, 6],
            equalAspect: true,
            fns: [{ expr: 'x', color: 'naranja', dashed: true }],
            areas: [1, 2, 3, 4, 5].map((i) => ({ expr: String(i), from: i - 1, to: i, color: 'azul' as const })),
            alt: 'Cinco barras azules de ancho uno y alturas uno, dos, tres, cuatro y cinco forman una escalera. Una recta naranja punteada pasa por las esquinas superiores derechas de las barras.',
          }),
          caption: r`Las barras suman $1+2+3+4+5 = 15$. El triángulo de la recta mide $\frac{25}{2}$ y las cinco puntas suman $\frac{5}{2}$: $\frac{25}{2} + \frac{5}{2} = 15 = \frac{5 \cdot 6}{2}$.`,
        },
        {
          figure: table({
            headers: [r`$n$`, r`$\sum_{i=1}^{n} i$`, r`$\sum_{i=1}^{n} i^{2}$`, r`$\sum_{i=1}^{n} i^{3}$`],
            rows: [1, 2, 3, 4, 5, 6].map((n) => [String(n), String(powerSum(1, n).toNumber()), String(powerSum(2, n).toNumber()), String(powerSum(3, n).toNumber())]),
            alt: 'Tabla con n de uno a seis y las sumas de los enteros, de sus cuadrados y de sus cubos: uno, tres, seis, diez, quince y veintiuno; uno, cinco, catorce, treinta, cincuenta y cinco y noventa y uno; uno, nueve, treinta y seis, cien, doscientos veinticinco y cuatrocientos cuarenta y uno.',
          }),
          caption: r`Comprueba con $n = 4$: $\frac{4 \cdot 5}{2} = 10$, $\frac{4 \cdot 5 \cdot 9}{6} = 30$ y $10^{2} = 100$.`,
        },
      ],
    },

    auditory: {
      script:
        'Una sumatoria es solo una suma muy larga escrita de forma corta. Para sumar los primeros números enteros, hasta ene, hay un truco famoso de Gauss: junta el primero con el último, el segundo con el penúltimo, y así sucesivamente. ' +
        'Cada pareja suma lo mismo, y hay la mitad de parejas que de números. Por eso la suma vale ene por ene más uno, entre dos. ' +
        'Para los cuadrados, la fórmula es ene, por ene más uno, por dos ene más uno, todo entre seis. ' +
        'Y para los cubos pasa algo bonito: la suma es el cuadrado de la suma de los enteros. ' +
        'Si sumas una constante ene veces, el resultado es la constante por ene. ' +
        'Además, dos reglas te ahorran trabajo: las constantes salen de la sumatoria, y la sumatoria de una suma se reparte entre los sumandos. ' +
        'Si la suma no empieza en uno, calcula hasta el final y réstale lo que sobra al principio.',
      mnemonic: 'Cubos, cuadrado de enteros; cuadrados, con dos ene más uno entre seis.',
      selfTalk: '¿Cómo calcularías la suma de los cuadrados del cinco al diez usando solo las fórmulas que empiezan en uno?',
    },

    reading: {
      text: r`**Definición.** La notación sigma $\sum_{i=m}^{n} a_i$ representa la suma $a_m + a_{m+1} + \dots + a_n$, con $m \le n$ enteros.

**Propiedades.** Para constantes $c$ y $d$:

- $\sum_{i=1}^{n} c = cn$
- $\sum_{i=1}^{n} c\,a_i = c \sum_{i=1}^{n} a_i$
- $\sum_{i=1}^{n} (a_i \pm b_i) = \sum_{i=1}^{n} a_i \pm \sum_{i=1}^{n} b_i$

**Fórmulas.** Para todo entero $n \ge 1$:

$$\sum_{i=1}^{n} i = \frac{n(n+1)}{2}, \qquad \sum_{i=1}^{n} i^{2} = \frac{n(n+1)(2n+1)}{6}, \qquad \sum_{i=1}^{n} i^{3} = \left[\frac{n(n+1)}{2}\right]^{2}.$$

**Procedimiento.**

1. Separa la sumatoria en una por cada término y saca las constantes.
2. Sustituye cada una por su fórmula.
3. Sustituye $n$ (o déjala simbólica si se pide una expresión) y simplifica.

**Notas.**

- Si el índice no empieza en $1$: $\sum_{i=m}^{n} a_i = \sum_{i=1}^{n} a_i - \sum_{i=1}^{m-1} a_i$.
- $\sum i^{2} \neq \left(\sum i\right)^{2}$: el cuadrado de la suma solo coincide con la suma de cubos.`,
      terms: [
        { term: 'Sumatoria', def: r`Suma de varios términos escrita con $\sum$, con un índice que recorre los enteros del límite inferior al superior.` },
        { term: 'Índice', def: r`La variable (por ejemplo $i$) que toma los valores enteros sucesivos dentro de la sumatoria.` },
        { term: 'Linealidad', def: r`Las constantes salen de la sumatoria y la sumatoria de una suma es la suma de las sumatorias.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $n$ y mira las tres sumas en vivo. Primero **predice** y luego comprueba: 1) calcula a mano $\sum_{i=1}^{10} i$ con la fórmula y verifícalo con $n = 10$; 2) duplica $n$ de $5$ a $10$ y de $10$ a $20$: ¿por cuánto se multiplica cada suma? 3) fíjate en los cocientes de abajo: ¿hacia qué número se acercan $\frac{\sum i}{n^{2}}$, $\frac{\sum i^{2}}{n^{3}}$ y $\frac{\sum i^{3}}{n^{4}}$ cuando $n$ crece? Ese descubrimiento es la clave de las sumas de Riemann.`,
      explore: {
        params: [{ name: 'n', label: 'n', min: 1, max: 20, step: 1, value: 5 }],
        graph: graph({
          x: [0, 22],
          y: [0, 230],
          fns: [{ expr: 'x*(x+1)/2', color: 'azul' }],
          points: [{ x: 'n', y: 'n*(n+1)/2', color: 'rojo' }],
          alt: 'Parábola azul que muestra cómo crece la suma de los primeros n enteros, con un punto rojo en el valor elegido de n.',
        }),
        readouts: [
          { label: r`$\sum_{i=1}^{n} i$`, expr: 'n*(n+1)/2', decimals: 0 },
          { label: r`$\sum_{i=1}^{n} i^{2}$`, expr: 'n*(n+1)*(2*n+1)/6', decimals: 0 },
          { label: r`$\sum_{i=1}^{n} i^{3}$`, expr: '(n*(n+1)/2)^2', decimals: 0 },
          { label: r`$\sum i \,/\, n^{2}$`, expr: 'n*(n+1)/2/n^2', decimals: 3 },
          { label: r`$\sum i^{2} \,/\, n^{3}$`, expr: 'n*(n+1)*(2*n+1)/6/n^3', decimals: 3 },
          { label: r`$\sum i^{3} \,/\, n^{4}$`, expr: '(n*(n+1)/2)^2/n^4', decimals: 3 },
        ],
        prompt: r`El punto \rojo{rojo} marca $\sum_{i=1}^{n} i$ sobre la parábola \azul{azul} $\frac{x(x+1)}{2}$. Sube $n$ hasta $20$ y observa los tres cocientes.`,
      },
    },

    formulas: [
      r`\sum_{i=1}^{n} c = cn`,
      r`\sum_{i=1}^{n} i = \frac{n(n+1)}{2}`,
      r`\sum_{i=1}^{n} i^{2} = \frac{n(n+1)(2n+1)}{6}`,
      r`\sum_{i=1}^{n} i^{3} = \left[\frac{n(n+1)}{2}\right]^{2}`,
      r`\sum_{i=1}^{n} (c\,a_i + d\,b_i) = c\sum_{i=1}^{n} a_i + d\sum_{i=1}^{n} b_i`,
    ],

    mistakes: [
      {
        wrong: r`$\sum_{i=1}^{10} 3 = 3$`,
        right: r`$\sum_{i=1}^{10} 3 = 3 \cdot 10 = 30$`,
        why: r`Una constante dentro de la sumatoria se suma una vez por cada valor del índice: $n$ veces. La fórmula es $\sum_{i=1}^{n} c = cn$.`,
      },
      {
        wrong: r`$\sum_{i=1}^{n} i^{2} = \left[\frac{n(n+1)}{2}\right]^{2}$`,
        right: r`$\sum_{i=1}^{n} i^{2} = \frac{n(n+1)(2n+1)}{6}$`,
        why: r`El cuadrado de la suma de enteros es la fórmula de la suma de **cubos**. Con $n = 3$: $1 + 4 + 9 = 14$, pero $\left(1+2+3\right)^{2} = 36$.`,
      },
      {
        wrong: r`$\sum_{i=3}^{n} i = \frac{n(n+1)}{2}$`,
        right: r`$\sum_{i=3}^{n} i = \frac{n(n+1)}{2} - (1 + 2)$`,
        why: r`Las fórmulas suponen que la suma empieza en $i = 1$. Si empieza en $m$, resta los términos de $1$ a $m-1$.`,
      },
    ],

    realWorld: r`Contar cuántas naranjas hay en una pirámide apilada o cuántos apretones de mano ocurren en una reunión son sumas de este tipo; en cálculo, sirven para convertir una suma de áreas de rectángulos en una expresión que puedes llevar al límite.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'combinada':
        return combinada(rng, level);
      case 'desde-m':
        return desdeM(rng, level);
      case 'forma-cerrada':
        return formaCerrada(rng, level);
      default:
        return unaPotencia(rng, level);
    }
  },
});
