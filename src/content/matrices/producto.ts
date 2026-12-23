/**
 * Multiplicación de matrices: cuándo está definida, de qué tamaño es y cómo se calcula
 * (entrada por entrada, fila por columna).
 */
import { defineTopic, r, ans, step, fmt, table, plural } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { type Cell, pmat } from './_matrices-a';

const VARIANTS = ['tamano', 'definido', 'calcular', 'entrada', 'ab-ba'] as const;
type Variant = (typeof VARIANTS)[number];

type M = number[][];

/* -------------------------------------------------------------------------- */
/*  Utilidades                                                                 */
/* -------------------------------------------------------------------------- */

const randM = (rng: Rng, rows: number, cols: number, lo: number, hi: number): M =>
  Array.from({ length: rows }, () => Array.from({ length: cols }, () => rng.int(lo, hi)));

const col = (B: M, j: number): number[] => B.map((row) => row[j]!);

const dot = (a: number[], b: number[]): number => a.reduce((s, v, k) => s + v * b[k]!, 0);

function mul(A: M, B: M): M {
  return A.map((row) => B[0]!.map((_, j) => dot(row, col(B, j))));
}

/** Factor con paréntesis si es negativo. */
const cp = (v: number): string => (v < 0 ? fmt.paren(v) : `${v}`);

/** `a_1 · b_1 + a_2 · b_2 + …` */
function dotExpr(a: number[], b: number[]): string {
  return a.map((v, k) => `${cp(v)} \\cdot ${cp(b[k]!)}`).join(' + ');
}

/** Matriz de expresiones del producto en las filas indicadas. */
function expansions(A: M, B: M, rows: number[]): string {
  return pmat(rows.map((i) => B[0]!.map((_, j) => dotExpr(A[i]!, col(B, j)))));
}

const sizeTex = (a: number, b: number): string => `${a} \\times ${b}`;

/** Muestra una matriz resaltando una fila (azul) o una columna (naranja). */
function highlighted(M0: M, rowIdx: number | null, colIdx: number | null): string {
  const cells: Cell[][] = M0.map((row, i) =>
    row.map((v, j) => {
      if (rowIdx !== null && i === rowIdx) return `\\azul{${v}}`;
      if (colIdx !== null && j === colIdx) return `\\naranja{${v}}`;
      return v;
    }),
  );
  return pmat(cells);
}

function givens(names: [string, M][]): string {
  return `$$${names.map(([n, m]) => `${n} = ${pmat(m)}`).join(r`, \qquad `)}$$`;
}

const ordPos = (i: number, j: number): string => `fila ${i + 1}, columna ${j + 1}`;

/* -------------------------------------------------------------------------- */
/*  Variante 1: tamaño del producto                                            */
/* -------------------------------------------------------------------------- */

function tamano(rng: Rng, level: Level): Problem {
  const defined = rng.bool();
  const hi = level === 1 ? 3 : 4;
  let m = 2, n = 3, p = 3, q = 2;
  for (let t = 0; t < 200; t++) {
    m = rng.int(1, hi);
    n = rng.int(1, hi);
    q = rng.int(1, hi);
    if (defined) {
      p = n;
      if (n === m || n === q) continue;
    } else {
      p = rng.int(1, hi);
      if (p === n) continue;
      // Distractores distintos entre sí.
      if (m === p && q === n) continue;
    }
    break;
  }
  const sz = (a: number, b: number): string => r`$${a} \times ${b}$`;
  const none = r`No está definido`;
  const options = defined ? [sz(m, q), none, sz(m, n), sz(n, q)] : [none, sz(m, q), sz(p, n)];
  const ask = rng.bool() || level === 1 ? 'AB' : 'BA';
  // Para BA se intercambian los papeles: BA = (p×q)(m×n).
  const [m1, n1, p1, q1] = ask === 'AB' ? [m, n, p, q] : [p, q, m, n];
  const definedNow = n1 === p1;
  const opts =
    ask === 'AB'
      ? options
      : definedNow
        ? [sz(m1, q1), none, sz(m1, n1), sz(p1, q1)]
        : [none, sz(m1, q1), sz(p1, n1)];
  // Con BA hay que revisar de nuevo que las opciones sean distintas entre sí.
  const distinct = new Set(opts).size === opts.length;
  const finalOpts = distinct ? opts : options;
  const finalAsk = distinct ? ask : 'AB';
  const [fm, fn, fp, fq] = finalAsk === 'AB' ? [m, n, p, q] : [p, q, m, n];
  const isDef = fn === fp;
  const left = finalAsk === 'AB' ? 'A' : 'B';
  const right = finalAsk === 'AB' ? 'B' : 'A';

  return {
    variant: 'tamano',
    statement: r`La matriz $A$ es de tamaño $${m} \times ${n}$ y la matriz $B$ es de tamaño $${p} \times ${q}$. ¿Cuál es el tamaño de $${finalAsk}$?`,
    answer: ans.choice(finalOpts, 0),
    seconds: 35,
    hints: [
      r`Para multiplicar $${left}$ por $${right}$, el número de **columnas** de $${left}$ debe ser igual al número de **filas** de $${right}$.`,
      isDef
        ? r`Si se puede, el resultado tiene las filas de $${left}$ y las columnas de $${right}$.`
        : r`Compara el número de columnas de $${left}$ con el de filas de $${right}$: ¿coinciden?`,
    ],
    solution: isDef
      ? [
          step(
            r`Compara las columnas de $${left}$ con las filas de $${right}$: los números de en medio deben coincidir.`,
            r`(${fm} \times \azul{${fn}})\,(\azul{${fp}} \times ${fq})`,
          ),
          step(r`Coinciden ($${fn} = ${fp}$), así que $${finalAsk}$ está definido.`),
          step(
            r`El resultado conserva las filas de $${left}$ y las columnas de $${right}$: los números de afuera.`,
            r`${sizeTex(fm, fq)}`,
          ),
        ]
      : [
          step(
            r`Compara las columnas de $${left}$ con las filas de $${right}$: los números de en medio deben coincidir.`,
            r`(${fm} \times \rojo{${fn}})\,(\rojo{${fp}} \times ${fq})`,
          ),
          step(r`No coinciden ($${fn} \neq ${fp}$): a cada fila de $${left}$ le faltan o le sobran entradas para emparejarse con una columna de $${right}$.`),
          step(r`Por eso $${finalAsk}$ **no está definido**.`),
        ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: ¿qué productos están definidos?                                */
/* -------------------------------------------------------------------------- */

function definido(rng: Rng, level: Level): Problem {
  const hi = level === 1 ? 3 : 4;
  let m = 2, n = 3, p = 3, q = 2;
  for (let t = 0; t < 300; t++) {
    const scenario = rng.int(1, 4);
    if (scenario === 1) {
      m = rng.int(1, hi); n = rng.int(1, hi); p = n; q = m;
    } else if (scenario === 2) {
      m = rng.int(1, hi); n = rng.int(1, hi); p = n; q = rng.int(1, hi);
    } else if (scenario === 3) {
      m = rng.int(1, hi); n = m; p = m; q = rng.int(1, hi);
    } else {
      m = rng.int(1, hi); n = m; p = rng.int(1, hi); q = p;
    }
    const flags = [n === p, q === m, m === n, p === q];
    if (!flags.some(Boolean)) continue;
    if (flags.every(Boolean)) continue; // todas definidas: sin gracia
    break;
  }
  const flags = [n === p, q === m, m === n, p === q];
  const count = (k: number, word: string): string => `$${k}$ ${k === 1 ? word : `${word}s`}`;
  const labels = [r`$AB$`, r`$BA$`, r`$A^2$`, r`$B^2$`];
  const correct = flags.map((f, i) => (f ? i : -1)).filter((i) => i >= 0);
  const reasons = [
    r`$AB$: $A$ tiene ${count(n, 'columna')} y $B$ tiene ${count(p, 'fila')}${n === p ? ': coinciden.' : ': no coinciden.'}`,
    r`$BA$: $B$ tiene ${count(q, 'columna')} y $A$ tiene ${count(m, 'fila')}${q === m ? ': coinciden.' : ': no coinciden.'}`,
    r`$A^2 = AA$: $A$ tiene ${count(n, 'columna')} y ${count(m, 'fila')}${m === n ? ': coinciden (es cuadrada).' : ': no coinciden (no es cuadrada).'}`,
    r`$B^2 = BB$: $B$ tiene ${count(q, 'columna')} y ${count(p, 'fila')}${p === q ? ': coinciden (es cuadrada).' : ': no coinciden (no es cuadrada).'}`,
  ];
  return {
    variant: 'definido',
    statement: r`La matriz $A$ es de tamaño $${m} \times ${n}$ y la matriz $B$ es de tamaño $${p} \times ${q}$. Selecciona todos los productos que están definidos.`,
    answer: ans.multichoice(labels, correct),
    seconds: 50,
    hints: [
      r`Un producto $XY$ está definido cuando el número de columnas de $X$ es igual al número de filas de $Y$.`,
      r`Recuerda que $A^2 = AA$ solo existe si $A$ es cuadrada.`,
    ],
    solution: [
      step(r`Un producto $XY$ está definido si las columnas de $X$ coinciden con las filas de $Y$. Revisa cada opción.`),
      step(reasons.slice(0, 2).join(' '), undefined, undefined),
      step(reasons.slice(2).join(' ')),
      step(
        r`Los productos definidos son: ${correct.map((i) => labels[i]!).join(', ')}.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: calcular AB                                                    */
/* -------------------------------------------------------------------------- */

function calcular(rng: Rng, level: Level): Problem {
  const dimsL1: [number, number, number][] = [[2, 2, 2], [2, 2, 2], [2, 2, 1], [1, 2, 2]];
  const dimsL2: [number, number, number][] = [[2, 2, 2], [2, 3, 2], [3, 2, 2], [2, 2, 3], [3, 3, 1], [1, 3, 3]];
  const dimsL3: [number, number, number][] = [[3, 3, 3], [3, 3, 3], [3, 2, 3], [2, 3, 3], [3, 3, 2]];
  const [m, n, q] = rng.pick(level === 1 ? dimsL1 : level === 2 ? dimsL2 : dimsL3);
  const lo = level === 1 ? 0 : level === 2 ? -4 : -3;
  const hi = level === 1 ? 3 : level === 2 ? 4 : 3;
  const A = randM(rng, m, n, lo, hi);
  const B = randM(rng, n, q, lo, hi);
  const C = mul(A, B);
  const rowsIdx = Array.from({ length: m }, (_, i) => i);

  const steps: SolutionStep[] = [];
  steps.push(
    step(
      r`Comprueba que el producto está definido: las columnas de $A$ deben ser tantas como las filas de $B$. Aquí ambas son $${n}$, así que $AB$ existe y es de tamaño $${m} \times ${q}$.`,
      r`(${m} \times \azul{${n}})\,(\azul{${n}} \times ${q}) \;\to\; ${sizeTex(m, q)}`,
    ),
  );
  steps.push(
    step(
      r`Cada entrada $c_{ij}$ del producto se calcula con la **fila $i$ de $A$** y la **columna $j$ de $B$**: multiplicas las entradas en parejas (la primera con la primera, la segunda con la segunda…) y sumas.`,
      r`c_{ij} = a_{i1}b_{1j} + a_{i2}b_{2j} + \cdots + a_{i${n}}b_{${n}j}`,
    ),
  );
  rowsIdx.forEach((i) => {
    steps.push(
      step(
        r`Fila ${i + 1} del producto: multiplica la fila ${i + 1} de $A$ por cada columna de $B$.`,
        `${expansions(A, B, [i])} = ${pmat([C[i]!])}`,
        i === 0
          ? {
              prompt: r`¿Cuánto vale la entrada de la ${ordPos(0, 0)} de $AB$?`,
              answer: ans.num(C[0]![0]!),
            }
          : undefined,
      ),
    );
  });
  steps.push(step(r`Junta las filas calculadas para formar el producto.`, `AB = ${pmat(C)}`));

  return {
    variant: 'calcular',
    statement: r`Sean

${givens([['A', A], ['B', B]])}

Calcula $AB$.`,
    answer: ans.matrix(C),
    seconds: level === 1 ? 60 : level === 2 ? 110 : 200,
    hints: [
      r`La entrada de la fila $i$, columna $j$ de $AB$ sale de multiplicar la fila $i$ de $A$ por la columna $j$ de $B$, entrada con entrada, y sumar.`,
      r`El resultado tiene ${plural(m, 'fila')} (como $A$) y ${plural(q, 'columna')} (como $B$). Calcula las entradas una por una, con cuidado en los signos.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: una sola entrada                                               */
/* -------------------------------------------------------------------------- */

function entrada(rng: Rng, level: Level): Problem {
  const dims: [number, number, number][] =
    level === 1 ? [[2, 2, 2]] : level === 2 ? [[2, 3, 2], [3, 3, 3], [2, 3, 3], [3, 2, 3]] : [[3, 4, 3], [2, 4, 3], [3, 4, 2], [4, 3, 3]];
  const [m, n, q] = rng.pick(dims);
  const lo = level === 1 ? 0 : -5;
  const hi = level === 1 ? 4 : 5;
  const A = randM(rng, m, n, lo, hi);
  const B = randM(rng, n, q, lo, hi);
  const i = rng.int(0, m - 1);
  const j = rng.int(0, q - 1);
  const a = A[i]!;
  const b = col(B, j);
  const value = dot(a, b);
  const products = a.map((v, k) => v * b[k]!);
  const exprNum = a.map((v, k) => `(${v})*(${b[k]})`).join(' + ');

  return {
    variant: 'entrada',
    statement: r`Sean

${givens([['A', A], ['B', B]])}

y $C = AB$. Calcula la entrada $c_{${i + 1}${j + 1}}$ (${ordPos(i, j)}) de $C$.`,
    answer: ans.num(value),
    oracle: { kind: 'value', expr: exprNum },
    seconds: level === 1 ? 35 : level === 2 ? 55 : 80,
    hints: [
      r`La entrada $c_{${i + 1}${j + 1}}$ usa solo la fila ${i + 1} de $A$ y la columna ${j + 1} de $B$.`,
      r`Multiplica en parejas (primera con primera, segunda con segunda…) y suma los productos.`,
    ],
    solution: [
      step(
        r`La entrada $c_{${i + 1}${j + 1}}$ sale de la \azul{fila ${i + 1} de $A$} y la \naranja{columna ${j + 1} de $B$}.`,
        `A = ${highlighted(A, i, null)}, \\qquad B = ${highlighted(B, null, j)}`,
      ),
      step(
        r`Multiplica las entradas en parejas, de arriba hacia abajo en la columna y de izquierda a derecha en la fila.`,
        `c_{${i + 1}${j + 1}} = ${dotExpr(a, b)}`,
        { prompt: r`¿Cuánto vale el primer producto, $${cp(a[0]!)} \cdot ${cp(b[0]!)}$?`, answer: ans.num(products[0]!) },
      ),
      step(
        r`Calcula cada producto y suma.`,
        `c_{${i + 1}${j + 1}} = ${products.map((v, k) => (k === 0 ? `${v}` : `${v < 0 ? '-' : '+'} ${Math.abs(v)}`)).join(' ')} = ${value}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 5: AB y BA                                                        */
/* -------------------------------------------------------------------------- */

function abBa(rng: Rng, level: Level): Problem {
  const lim = level === 2 ? 3 : 4;
  let A: M = [], B: M = [], AB: M = [], BA: M = [];
  for (let t = 0; t < 200; t++) {
    A = randM(rng, 2, 2, level === 2 ? 0 : -lim, lim);
    B = randM(rng, 2, 2, level === 2 ? 0 : -lim, lim);
    AB = mul(A, B);
    BA = mul(B, A);
    if (JSON.stringify(AB) === JSON.stringify(BA)) continue;
    if (A.flat().filter((v) => v === 0).length > 1 || B.flat().filter((v) => v === 0).length > 1) continue;
    if (A.flat().every((v) => v === A[0]![0]) || B.flat().every((v) => v === B[0]![0])) continue;
    break;
  }
  return {
    variant: 'ab-ba',
    statement: r`Sean

${givens([['A', A], ['B', B]])}

Calcula $AB$ y $BA$.`,
    answer: ans.multi([
      [r`$AB =$`, ans.matrix(AB).kind === 'matrix' ? ans.matrix(AB) : ans.matrix(AB)],
      [r`$BA =$`, ans.matrix(BA)],
    ]),
    seconds: level === 2 ? 120 : 150,
    hints: [
      r`Para $AB$ usa las filas de $A$ con las columnas de $B$; para $BA$, las filas de $B$ con las columnas de $A$. El orden importa.`,
      r`Cada entrada es la suma de dos productos: fila por columna.`,
    ],
    solution: [
      step(
        r`Calcula $AB$: cada entrada es una **fila de $A$** por una **columna de $B$**.`,
        `AB = ${expansions(A, B, [0, 1])} = ${pmat(AB)}`,
        { prompt: r`¿Cuánto vale la entrada de la ${ordPos(0, 0)} de $AB$?`, answer: ans.num(AB[0]![0]!) },
      ),
      step(
        r`Calcula $BA$ con los papeles invertidos: cada entrada es una **fila de $B$** por una **columna de $A$**.`,
        `BA = ${expansions(B, A, [0, 1])} = ${pmat(BA)}`,
      ),
      step(
        r`Compara: aunque ambos productos existen y son del mismo tamaño, $AB \neq BA$. La multiplicación de matrices **no es conmutativa**: el orden de los factores sí altera el producto.`,
        `AB = ${pmat(AB)} \\neq ${pmat(BA)} = BA`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'matrices/producto',

  lesson: {
    intro: r`El producto $AB$ de dos matrices **no** se hace entrada por entrada: cada entrada del resultado combina una fila de $A$ con una columna de $B$, multiplicando en parejas y sumando. Solo está definido cuando el número de columnas de $A$ es igual al número de filas de $B$, y el orden de los factores importa.`,

    visual: {
      text: r`En la primera tabla, la entrada \verde{8} del producto sale de la fila \azul{azul} de $A$ y la columna \naranja{naranja} de $B$: se multiplican las entradas en parejas y se suman. Cada entrada del resultado usa una fila completa de $A$ y una columna completa de $B$.

La segunda tabla muestra la regla de los tamaños: los números de \azul{en medio} deben ser iguales, y los de afuera dan el tamaño del resultado. La tercera tabla compara $AB$ con $BA$ para las mismas matrices: no son iguales.`,
      figures: [
        {
          figure: table({
            headers: [r`$A$`, r`$B$`, r`$AB$`],
            rows: [
              [
                r`$\begin{pmatrix} \azul{2} & \azul{3} \\ 1 & 0 \end{pmatrix}$`,
                r`$\begin{pmatrix} 4 & \naranja{1} \\ 5 & \naranja{2} \end{pmatrix}$`,
                r`$\begin{pmatrix} 23 & \verde{8} \\ 4 & 1 \end{pmatrix}$`,
              ],
            ],
            alt: `Tres matrices de dos por dos: A, B y su producto. La fila uno de A, con dos y tres, y la columna dos de B, con uno y dos, producen la entrada ocho de la primera fila y segunda columna del producto.`,
          }),
          caption: r`$c_{12} = \azul{2}\cdot\naranja{1} + \azul{3}\cdot\naranja{2} = \verde{8}$: fila 1 de $A$ por columna 2 de $B$.`,
        },
        {
          figure: table({
            headers: [r`Tamaño de $A$`, r`Tamaño de $B$`, r`¿$AB$ existe?`, r`Tamaño de $AB$`],
            rows: [
              [r`$2 \times \azul{3}$`, r`$\azul{3} \times 4$`, r`Sí`, r`$2 \times 4$`],
              [r`$3 \times \azul{1}$`, r`$\azul{1} \times 3$`, r`Sí`, r`$3 \times 3$`],
              [r`$2 \times \rojo{3}$`, r`$\rojo{2} \times 3$`, r`No`, r`—`],
            ],
            alt: `Tabla con tres parejas de tamaños. Cuando el segundo número del tamaño de A es igual al primero del tamaño de B, el producto existe y su tamaño usa los otros dos números; si no coinciden, no existe.`,
          }),
          caption: r`Los números de \azul{en medio} coinciden: el producto existe. Los de afuera son el tamaño del resultado. Si los de en medio son distintos (\rojo{3 y 2}), no existe.`,
        },
        {
          figure: table({
            headers: [r`$AB$`, r`$BA$`],
            rows: [
              [
                r`$\begin{pmatrix} 1 & 2 \\ 0 & 1 \end{pmatrix}\begin{pmatrix} 1 & 0 \\ 3 & 1 \end{pmatrix} = \begin{pmatrix} \azul{7} & 2 \\ 3 & 1 \end{pmatrix}$`,
                r`$\begin{pmatrix} 1 & 0 \\ 3 & 1 \end{pmatrix}\begin{pmatrix} 1 & 2 \\ 0 & 1 \end{pmatrix} = \begin{pmatrix} \rojo{1} & 2 \\ 3 & 7 \end{pmatrix}$`,
              ],
            ],
            alt: `Dos productos de las mismas matrices en distinto orden, con resultados diferentes: la entrada de arriba a la izquierda es siete en un caso y uno en el otro.`,
          }),
          caption: r`Mismas matrices, distinto orden: \azul{7} frente a \rojo{1} en la primera entrada. $AB \neq BA$.`,
        },
      ],
    },

    auditory: {
      script:
        'Multiplicar matrices no es multiplicar casilla con casilla. La regla es: fila por columna. ' +
        'Para llenar una casilla del resultado, tomas una fila de la primera matriz y una columna de la segunda. Las recorres a la par: multiplicas la primera con la primera, la segunda con la segunda, y así hasta el final, y sumas todos esos productos. Eso es una sola casilla. ' +
        'Antes de empezar revisa los tamaños. El número de columnas de la primera debe ser igual al número de filas de la segunda, porque si no, a una fila le sobrarían o le faltarían números para emparejarse con una columna. ' +
        'Cuando sí se puede, el resultado tiene las filas de la primera y las columnas de la segunda. ' +
        'Y ojo: el orden importa. Multiplicar a por be casi nunca da lo mismo que be por a, y a veces uno de los dos ni siquiera existe.',
      mnemonic: 'Fila por columna, de par en par y sumando; los números de en medio deben coincidir.',
      selfTalk: 'Explica en voz alta cómo obtienes una entrada del producto y cómo sabes, solo con los tamaños, si el producto existe y qué tamaño tiene.',
    },

    reading: {
      text: r`**Definición.** Sea $A$ una matriz de tamaño $m \times n$ y $B$ de tamaño $n \times q$ (el número de columnas de $A$ es igual al número de filas de $B$). Su **producto** $AB$ es la matriz de tamaño $m \times q$ cuya entrada en la fila $i$, columna $j$ es

$$c_{ij} = a_{i1}b_{1j} + a_{i2}b_{2j} + \cdots + a_{in}b_{nj} = \sum_{k=1}^{n} a_{ik}\,b_{kj}.$$

Es decir, el producto de la fila $i$ de $A$ por la columna $j$ de $B$, entrada con entrada, sumando.

**Procedimiento.**

1. Compara el número de columnas de $A$ con el de filas de $B$. Si son distintos, $AB$ **no está definido**.
2. Si coinciden, el resultado tiene las filas de $A$ y las columnas de $B$.
3. Calcula cada entrada $c_{ij}$ multiplicando la fila $i$ de $A$ por la columna $j$ de $B$.

**Notas.**

- Aunque $AB$ esté definido, $BA$ puede no estarlo: por ejemplo, con $A$ de $2 \times 3$ y $B$ de $3 \times 4$, $AB$ es de $2 \times 4$ pero $BA$ no existe.
- Incluso cuando ambos existen, en general $AB \neq BA$: el producto **no es conmutativo**.
- Una matriz solo se puede multiplicar por sí misma ($A^2 = AA$) si es cuadrada.
- Sí se cumple la asociatividad $(AB)C = A(BC)$ y la distributividad $A(B + C) = AB + AC$, siempre que los productos estén definidos.`,
      terms: [
        { term: 'Producto de matrices', def: r`Matriz $AB$ cuya entrada $c_{ij}$ es el producto de la fila $i$ de $A$ por la columna $j$ de $B$, entrada con entrada y sumando.` },
        { term: 'Matriz cuadrada', def: r`Matriz con el mismo número de filas que de columnas ($n \times n$).` },
        { term: 'Conmutatividad', def: r`Propiedad $XY = YX$. El producto de matrices en general no la cumple.` },
      ],
    },

    kinesthetic: {
      activity: r`Haz dos tarjetas con papel y lápiz: en una escribe $A = \begin{pmatrix} 2 & 3 \\ 1 & 0 \end{pmatrix}$ y en otra $B = \begin{pmatrix} 4 & 1 \\ 5 & 2 \end{pmatrix}$. 1) Con el dedo índice de una mano recorre la fila 1 de $A$ de izquierda a derecha y con el de la otra la columna 2 de $B$ de arriba hacia abajo: en cada paso multiplica las dos entradas que tocas y anota el producto; al final suma. Eso es $c_{12}$. 2) **Predice** de qué tamaño será $AB$ y calcula las cuatro entradas del mismo modo. 3) Calcula también $BA$ y compara. ¿Cambió algo? 4) Inventa una matriz $C$ de $3 \times 2$ e intenta calcular $AC$ y $CA$ con los dedos: ¿cuál sí se puede y por qué?`,
    },

    formulas: [
      r`c_{ij} = a_{i1}b_{1j} + a_{i2}b_{2j} + \cdots + a_{in}b_{nj}`,
      r`(m \times n)(n \times q) = m \times q`,
      r`AB \neq BA \ \text{en general}`,
    ],

    mistakes: [
      {
        wrong: r`$\begin{pmatrix} 1 & 2 \\ 3 & 4 \end{pmatrix}\begin{pmatrix} 5 & 6 \\ 7 & 8 \end{pmatrix} = \begin{pmatrix} 5 & 12 \\ 21 & 32 \end{pmatrix}$`,
        right: r`$\begin{pmatrix} 19 & 22 \\ 43 & 50 \end{pmatrix}$`,
        why: r`Multiplicar casilla con casilla es otra operación. En el producto de matrices cada entrada es **fila por columna** y se suman los productos: $1 \cdot 5 + 2 \cdot 7 = 19$.`,
      },
      {
        wrong: r`Si $AB$ existe, $BA$ también existe y es igual a $AB$`,
        right: r`Con $A$ de $2 \times 3$ y $B$ de $3 \times 4$, $AB$ existe pero $BA$ no`,
        why: r`El producto exige que las columnas del primer factor coincidan con las filas del segundo, y eso depende del orden. Aunque ambos existan, en general $AB \neq BA$.`,
      },
      {
        wrong: r`$(2 \times 3)(3 \times 4)$ da una matriz de $3 \times 3$`,
        right: r`$(2 \times 3)(3 \times 4)$ da una matriz de $2 \times 4$`,
        why: r`Los números de en medio ($3$ y $3$) se «consumen» al sumar los productos. El tamaño del resultado lo dan los números de afuera: las filas de $A$ y las columnas de $B$.`,
      },
    ],

    realWorld: r`Si una matriz guarda las cantidades de cada producto que vendió cada tienda y otra los precios, su producto da el ingreso de cada tienda. Los gráficos por computadora y los videojuegos usan productos de matrices para girar, escalar y mover figuras.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const pool: Variant[] = level === 1 ? ['tamano', 'definido', 'calcular', 'entrada'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>(pool);
    switch (v) {
      case 'definido':
        return definido(rng, level);
      case 'calcular':
        return calcular(rng, level);
      case 'entrada':
        return entrada(rng, level);
      case 'ab-ba':
        return abBa(rng, level === 1 ? 2 : level);
      default:
        return tamano(rng, level);
    }
  },
});
