/**
 * Suma y resta de matrices, producto por un escalar y combinaciones de ambas;
 * también decidir si una suma está definida y hallar entradas desconocidas.
 */
import { defineTopic, r, ans, step, fmt, table, plural, Frac } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { type Mat, type Cell, pmat } from './_matrices-a';

const VARIANTS = ['suma-resta', 'escalar', 'combinacion', 'entrada-desconocida', 'tamano'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Utilidades                                                                 */
/* -------------------------------------------------------------------------- */

const F = (n: number, d = 1): Frac => Frac.of(n, d);

function randMat(rng: Rng, rows: number, cols: number, lo: number, hi: number, den = 1): Mat {
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => F(rng.int(lo, hi), den)));
}

/** Entradas de la matriz para `ans.matrix`. */
const vals = (m: Mat): Frac[][] => m;

/** `a + b` o `a - |b|` sin signos dobles. */
function sumExpr(a: Frac, b: Frac): string {
  return `${fmt.num(a)} ${b.sign() < 0 ? '-' : '+'} ${fmt.num(b.abs())}`;
}

/** Matriz de expresiones, una por posición. */
function exprMat(rows: number, cols: number, f: (i: number, j: number) => string): string {
  return pmat(Array.from({ length: rows }, (_, i) => Array.from({ length: cols }, (_, j) => f(i, j))));
}

const ordPos = (i: number, j: number): string => `fila ${i + 1}, columna ${j + 1}`;

/** Pregunta por una entrada: respuesta como fracción irreducible o entero. */
function entryAsk(m: Mat, i: number, j: number, what: string) {
  return { prompt: r`¿Cuánto vale la entrada de la ${ordPos(i, j)} de ${what}?`, answer: ans.frac(m[i]![j]!) };
}

/** `k` como coeficiente delante de una matriz (LaTeX). */
function scalarMat(k: Frac, m: Cell[][], first = true): string {
  const body = pmat(m);
  if (first) return k.equals(1) ? body : k.equals(-1) ? `-${body}` : `${fmt.num(k)}${body}`;
  const mag = k.abs();
  return `${k.sign() < 0 ? '-' : '+'} ${mag.equals(1) ? '' : fmt.num(mag)}${body}`;
}

const scaleMat = (k: Frac, m: Mat): Mat => m.map((row) => row.map((v) => v.mul(k)));
const addMat = (a: Mat, b: Mat): Mat => a.map((row, i) => row.map((v, j) => v.add(b[i]![j]!)));

/** Enunciado de las matrices dadas. */
function givens(names: [string, Mat][]): string {
  return `$$${names.map(([n, m]) => `${n} = ${pmat(m)}`).join(r`, \qquad `)}$$`;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: suma y resta                                                   */
/* -------------------------------------------------------------------------- */

function sumaResta(rng: Rng, level: Level): Problem {
  const dims: [number, number][] = level === 1 ? [[2, 2]] : level === 2 ? [[2, 2], [2, 3], [3, 2], [3, 3]] : [[2, 3], [3, 2], [3, 3]];
  const [m, n] = rng.pick(dims);
  const frac = level === 3 && rng.bool(0.5);
  const den = frac ? rng.pick([2, 3, 4]) : 1;
  const lo = level === 1 ? 0 : -6;
  const hi = level === 1 ? 6 : level === 2 ? 6 : frac ? 9 : 9;
  let A: Mat = [];
  let B: Mat = [];
  for (let t = 0; t < 50; t++) {
    A = randMat(rng, m, n, lo, hi, den);
    B = randMat(rng, m, n, lo, hi, den);
    if (frac && !A.flat().concat(B.flat()).some((v) => !v.isInt())) continue;
    break;
  }
  const sub = level === 1 ? rng.bool(0.3) : rng.bool();
  const C = sub ? addMat(A, scaleMat(F(-1), B)) : addMat(A, B);
  const opName = sub ? 'A - B' : 'A + B';
  const pi = rng.int(0, m - 1);
  const pj = rng.int(0, n - 1);
  const entry = (i: number, j: number): string =>
    sub ? `${fmt.num(A[i]![j]!)} - ${fmt.paren(B[i]![j]!)}` : sumExpr(A[i]![j]!, B[i]![j]!);

  return {
    variant: 'suma-resta',
    statement: r`Sean

${givens([['A', A], ['B', B]])}

Calcula $${opName}$.${frac ? ' Escribe cada entrada como entero o fracción simplificada.' : ''}`,
    answer: ans.matrix(vals(C)),
    seconds: level === 1 ? 40 : level === 2 ? 60 : 90,
    hints: [
      r`Las dos matrices tienen el mismo tamaño, así que ${sub ? 'se restan' : 'se suman'} entrada por entrada: cada resultado usa las entradas de la misma posición.`,
      sub ? r`Al restar una entrada negativa, el signo cambia: $a - (-b) = a + b$.` : r`Cuida los signos al sumar entradas negativas.`,
    ],
    solution: [
      step(
        r`Las dos matrices son de tamaño $${m} \times ${n}$, así que se pueden ${sub ? 'restar' : 'sumar'}. La operación se hace **entrada por entrada**: la entrada de la ${ordPos(0, 0)} de $${opName}$ es la de $A$ ${sub ? 'menos' : 'más'} la de $B$, y así en cada posición.`,
      ),
      step(
        r`${sub ? 'Resta' : 'Suma'} las entradas que ocupan la misma posición.`,
        exprMat(m, n, entry),
        entryAsk(C, pi, pj, `$${opName}$`),
      ),
      step(r`Calcula cada entrada y escribe la matriz resultante, del mismo tamaño que $A$ y $B$.`, `${opName} = ${pmat(C)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: producto por un escalar                                        */
/* -------------------------------------------------------------------------- */

function escalar(rng: Rng, level: Level): Problem {
  const dims: [number, number][] = level === 1 ? [[2, 2]] : [[2, 2], [2, 3], [3, 2], [3, 3]];
  const [m, n] = rng.pick(dims);
  let k: Frac;
  let A: Mat = [];
  if (level === 1) {
    k = F(rng.pick([2, 3, 4]));
    A = randMat(rng, m, n, 0, 5);
  } else if (level === 2) {
    k = F(rng.pick([-1, -2, -3, 2, 3, 4, 5]));
    A = randMat(rng, m, n, -6, 6);
  } else {
    const q = rng.pick([2, 3, 4]);
    const p = rng.pick([1, 3, 5, 2, 7].filter((v) => v % q !== 0));
    k = F(rng.pick([-1, 1]) * p, q);
    A = Array.from({ length: m }, () =>
      Array.from({ length: n }, () => F(rng.bool(0.7) ? q * rng.int(-3, 3) : rng.int(-8, 8))),
    );
  }
  const C = scaleMat(k, A);
  const hasFrac = C.flat().some((v) => !v.isInt());
  const pi = rng.int(0, m - 1);
  const pj = rng.int(0, n - 1);
  const kTex = fmt.num(k);
  const kA = fmt.coef(k, 'A');
  const kPar = k.sign() < 0 ? fmt.paren(k) : kTex;
  const entry = (i: number, j: number): string => `${kPar} \\cdot ${fmt.paren(A[i]![j]!)}`;
  const note = level === 3 ? ' Escribe cada entrada como entero o fracción simplificada.' : '';

  return {
    variant: 'escalar',
    statement: r`Sea

${givens([['A', A]])}

Calcula $${kA}$.${note}`,
    answer: ans.matrix(vals(C)),
    seconds: level === 3 ? 80 : 45,
    hints: [
      r`Multiplicar una matriz por un número (escalar) es multiplicar **cada** entrada por ese número.`,
      k.sign() < 0
        ? r`Un escalar negativo cambia el signo de cada entrada: positivo por negativo da negativo, y negativo por negativo da positivo.`
        : hasFrac
          ? r`Multiplica y simplifica cada fracción; si una entrada es múltiplo del denominador, el resultado es un entero.`
          : r`Escribe el tamaño de $A$: el resultado tiene el mismo tamaño.`,
    ],
    solution: [
      step(
        r`Para multiplicar por el escalar $${kTex}$ se multiplica **cada entrada** de $A$ por $${kTex}$. El resultado tiene el mismo tamaño que $A$, que es $${m} \times ${n}$.`,
        `${kA} = ${kPar} \\cdot ${pmat(A)}`,
      ),
      step(
        r`Multiplica entrada por entrada.`,
        exprMat(m, n, entry),
        entryAsk(C, pi, pj, `$${kA}$`),
      ),
      step(r`Calcula cada producto${hasFrac ? ' y simplifica las fracciones' : ''}.`, `${kA} = ${pmat(C)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: combinación aA + bB                                            */
/* -------------------------------------------------------------------------- */

function combinacion(rng: Rng, level: Level): Problem {
  const pairs: [number, number][] =
    level === 1
      ? [[2, 1], [1, 2], [3, 1], [1, 3]]
      : level === 2
        ? [[2, -1], [-1, 2], [3, -1], [2, 3], [3, 2], [-1, 3]]
        : [[-2, 3], [3, -2], [-3, 2], [4, -3], [-2, -3], [-3, 4]];
  const [a, b] = rng.pick(pairs);
  const dims: [number, number][] = level === 1 ? [[2, 2]] : level === 2 ? [[2, 2], [2, 3], [3, 2]] : [[2, 3], [3, 2], [2, 2]];
  const [m, n] = rng.pick(dims);
  const lim = level === 1 ? 4 : 5;
  const A = randMat(rng, m, n, level === 1 ? 0 : -lim, lim);
  const B = randMat(rng, m, n, level === 1 ? 0 : -lim, lim);
  const aA = scaleMat(F(a), A);
  const bB = scaleMat(F(b), B);
  const C = addMat(aA, bB);
  const expr = fmt.terms([[a, 'A'], [b, 'B']]);
  const pi = rng.int(0, m - 1);
  const pj = rng.int(0, n - 1);

  const steps: SolutionStep[] = [];
  steps.push(
    step(
      r`Primero multiplica cada matriz por su escalar, y después suma (o resta) los resultados entrada por entrada. Todas las matrices son de tamaño $${m} \times ${n}$.`,
    ),
  );
  const parts: string[] = [];
  if (a !== 1) parts.push(`${fmt.coef(a, 'A')} = ${pmat(aA)}`);
  if (b !== 1) parts.push(`${fmt.coef(b, 'B')} = ${pmat(bB)}`);
  if (parts.length > 0) {
    steps.push(
      step(
        r`Multiplica ${a !== 1 && b !== 1 ? 'cada matriz por su escalar' : a !== 1 ? '$A$ por su escalar' : '$B$ por su escalar'}: todas las entradas se multiplican.`,
        parts.join(r`, \qquad `),
        a !== 1 ? entryAsk(aA, pi, pj, `$${fmt.coef(a, 'A')}$`) : entryAsk(bB, pi, pj, `$${fmt.coef(b, 'B')}$`),
      ),
    );
  }
  steps.push(
    step(
      r`Suma las matrices resultantes entrada por entrada.`,
      `${expr} = ${exprMat(m, n, (i, j) => sumExpr(aA[i]![j]!, bB[i]![j]!))} = ${pmat(C)}`,
    ),
  );

  return {
    variant: 'combinacion',
    statement: r`Sean

${givens([['A', A], ['B', B]])}

Calcula $${expr}$.`,
    answer: ans.matrix(vals(C)),
    seconds: level === 1 ? 70 : level === 2 ? 100 : 140,
    hints: [
      r`Primero los productos por escalar (cada entrada por el número) y después la suma o resta entrada por entrada.`,
      r`Multiplicar por un escalar negativo cambia el signo de cada entrada; sumar una matriz multiplicada por un negativo equivale a restar.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: entradas desconocidas                                          */
/* -------------------------------------------------------------------------- */

function entradaDesconocida(rng: Rng, level: Level): Problem {
  const [m, n]: [number, number] = level === 3 ? rng.pick([[2, 2], [2, 3]] as [number, number][]) : [2, 2];
  const [ka, kb]: [number, number] =
    level === 1 ? [1, 1] : level === 2 ? rng.pick([[1, 2], [2, 1], [2, -1], [1, -1], [3, 1]] as [number, number][]) : rng.pick([[2, 3], [3, -2], [2, -3], [-2, 3]] as [number, number][]);
  const names = level === 3 ? ['x', 'y', 'z'] : ['x', 'y'];
  // Posiciones distintas para las incógnitas; las dos primeras están en A y, en el nivel 3, la tercera en B.
  const positions: [number, number][] = rng.pickN(
    Array.from({ length: m * n }, (_, k) => [Math.floor(k / n), k % n] as [number, number]),
    names.length,
  );
  const values = names.map(() => rng.intNZ(-5, 5));
  const A = randMat(rng, m, n, -5, 5);
  const B = randMat(rng, m, n, -5, 5);
  const inB = names.map((_, k) => level === 3 && k === 2);
  names.forEach((_, k) => {
    const [i, j] = positions[k]!;
    (inB[k] ? B : A)[i]![j] = F(values[k]!);
  });
  const C = addMat(scaleMat(F(ka), A), scaleMat(F(kb), B));
  const dispA: Cell[][] = A.map((row) => [...row]);
  const dispB: Cell[][] = B.map((row) => [...row]);
  names.forEach((nm, k) => {
    const [i, j] = positions[k]!;
    (inB[k] ? dispB : dispA)[i]![j] = nm;
  });
  const lhs = `${scalarMat(F(ka), dispA, true)} ${scalarMat(F(kb), dispB, false)}`;
  const nameList = names.length === 2 ? `$${names[0]}$ e $${names[1]}$` : `$${names[0]}$, $${names[1]}$ y $${names[2]}$`;

  // Una ecuación por incógnita: ka·(entrada de A) + kb·(entrada de B) = entrada de C.
  const eqs = names.map((nm, k) => {
    const [i, j] = positions[k]!;
    const a = A[i]![j]!;
    const b = B[i]![j]!;
    const c = C[i]![j]!;
    const terms: [number, string][] = inB[k]
      ? [[kb, nm], [ka * a.toNumber(), '']]
      : [[ka, nm], [kb * b.toNumber(), '']];
    return { left: fmt.terms(terms), c: c.toNumber(), nm, k };
  });

  return {
    variant: 'entrada-desconocida',
    statement: r`Halla los valores de ${nameList} que cumplen

$$${lhs} = ${pmat(C)}$$

Escribe la respuesta como $(${names.join(', ')})$.`,
    answer: ans.tuple(values),
    seconds: level === 1 ? 60 : level === 2 ? 90 : 150,
    hints: [
      r`Dos matrices son iguales cuando todas sus entradas correspondientes son iguales. Cada incógnita aparece en una posición: iguala el resultado de esa posición con la entrada de la matriz de la derecha.`,
      r`Primero haz la operación en esa posición (multiplica por el escalar y suma); te queda una ecuación con una sola incógnita.`,
    ],
    solution: [
      step(
        r`Dos matrices son iguales solo si **cada entrada** coincide con la entrada de la misma posición. Cada incógnita se encuentra en una posición distinta, así que cada una da una ecuación.`,
      ),
      step(
        r`Escribe la ecuación de cada posición: lo que resulta en el lado izquierdo debe ser igual a la entrada de la matriz de la derecha.`,
        r`\begin{cases} ${eqs.map((e) => `${e.left} = ${fmt.num(e.c)}`).join(r` \\ `)} \end{cases}`,
      ),
      step(
        r`Despeja cada incógnita.`,
        eqs.map((e) => `${e.nm} = ${values[e.k]}`).join(r`, \quad `),
        { prompt: r`¿Cuánto vale $${names[0]}$?`, answer: ans.num(values[0]!) },
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 5: ¿está definida?                                                */
/* -------------------------------------------------------------------------- */

function tamano(rng: Rng, level: Level): Problem {
  const defined = rng.bool();
  const hi = level === 1 ? 3 : 4;
  let m = 2, n = 3, p = 2, q = 3;
  for (let t = 0; t < 100; t++) {
    m = rng.int(1, hi);
    n = rng.int(1, hi);
    if (m === n) continue;
    if (defined) {
      p = m;
      q = n;
    } else {
      p = rng.int(1, hi);
      q = rng.int(1, hi);
      if (p === m && q === n) continue;
    }
    break;
  }
  const exprs = level === 3 ? ['A + B', 'A - B', '2A + 3B', '3A - B'] : ['A + B', 'A - B'];
  const expr = rng.pick(exprs);
  const sz = (a: number, b: number): string => r`$${a} \times ${b}$`;
  const none = r`No está definida`;
  const options = defined ? [sz(m, n), sz(n, m), none] : [none, sz(m, n), sz(p, q)];
  return {
    variant: 'tamano',
    statement: r`La matriz $A$ es de tamaño $${m} \times ${n}$ y la matriz $B$ es de tamaño $${p} \times ${q}$. ¿Cuál es el tamaño de $${expr}$?`,
    answer: ans.choice(options, 0),
    seconds: 30,
    hints: [r`Para sumar o restar matrices, ambas deben tener exactamente el mismo número de filas y el mismo número de columnas.`],
    solution: defined
      ? [
          step(r`Compara los tamaños: filas con filas y columnas con columnas.`, r`${m} \times ${n} \quad\text{y}\quad ${p} \times ${q}`),
          step(r`Los tamaños coinciden, así que la operación está definida.`),
          step(r`El resultado conserva el tamaño: $${m} \times ${n}$ (${plural(m, 'fila')} y ${plural(n, 'columna')}).`),
        ]
      : [
          step(r`Compara los tamaños: filas con filas y columnas con columnas.`, r`${m} \times ${n} \quad\text{y}\quad ${p} \times ${q}`),
          step(r`Los tamaños son distintos, y la suma o la resta solo se definen para matrices del mismo tamaño: no hay entradas que se correspondan.`),
          step(r`Por eso $${expr}$ **no está definida**. (Multiplicar por un escalar no arregla el problema: no cambia el tamaño.)`),
        ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'matrices/operaciones',

  lesson: {
    intro: r`Una **matriz** es una tabla rectangular de números. Se pueden sumar y restar matrices del mismo tamaño, operando entrada por entrada, y se puede multiplicar una matriz por un número (escalar), que multiplica todas sus entradas. Son las primeras operaciones del álgebra de matrices.`,

    visual: {
      text: r`En la primera tabla fíjate en la posición de la fila 1, columna 2: la entrada \azul{3} de $A$ y la entrada \naranja{-1} de $B$ se combinan para dar la entrada \verde{2} de $A + B$. **Cada posición se calcula sola, con las entradas que están en el mismo lugar.** Por eso las matrices deben tener el mismo tamaño.

En la segunda tabla el escalar \morado{3} entra en **todas** las posiciones: cada entrada de $A$ se multiplica por él. La tercera tabla muestra el tamaño: la suma conserva las filas y columnas de las matrices originales.`,
      figures: [
        {
          figure: table({
            headers: [r`$A$`, r`$B$`, r`$A + B$`],
            rows: [
              [
                r`$\begin{pmatrix} 1 & \azul{3} \\ 4 & 0 \end{pmatrix}$`,
                r`$\begin{pmatrix} 2 & \naranja{-1} \\ 5 & 6 \end{pmatrix}$`,
                r`$\begin{pmatrix} 3 & \verde{2} \\ 9 & 6 \end{pmatrix}$`,
              ],
            ],
            alt: `Tabla con tres matrices de dos por dos: A, B y la suma de A y B. La entrada de la primera fila y segunda columna es tres en A, menos uno en B y dos en la suma.`,
          }),
          caption: r`Posición (1, 2): $\azul{3} + (\naranja{-1}) = \verde{2}$. Las demás posiciones se calculan igual.`,
        },
        {
          figure: table({
            headers: [r`$A$`, r`$\morado{3}A$`],
            rows: [
              [
                r`$\begin{pmatrix} 1 & -2 \\ 0 & 4 \\ 5 & 1 \end{pmatrix}$`,
                r`$\begin{pmatrix} \morado{3}\cdot 1 & \morado{3}\cdot(-2) \\ \morado{3}\cdot 0 & \morado{3}\cdot 4 \\ \morado{3}\cdot 5 & \morado{3}\cdot 1 \end{pmatrix} = \begin{pmatrix} 3 & -6 \\ 0 & 12 \\ 15 & 3 \end{pmatrix}$`,
              ],
            ],
            alt: `Una matriz de tres filas por dos columnas y su producto por el escalar tres: cada entrada queda multiplicada por tres.`,
          }),
          caption: r`El escalar \morado{3} multiplica las seis entradas; el tamaño $3 \times 2$ no cambia.`,
        },
        {
          figure: table({
            headers: [r`Tamaño de $A$`, r`Tamaño de $B$`, r`¿$A + B$ existe?`, r`Tamaño de $A + B$`],
            rows: [
              [r`$2 \times 3$`, r`$2 \times 3$`, r`Sí`, r`$2 \times 3$`],
              [r`$2 \times 3$`, r`$3 \times 2$`, r`No`, r`—`],
              [r`$3 \times 3$`, r`$3 \times 1$`, r`No`, r`—`],
            ],
            alt: `Tabla que compara tamaños de matrices. Solo cuando los dos tamaños coinciden la suma existe y tiene ese mismo tamaño.`,
          }),
          caption: r`Solo se suman matrices con **exactamente** el mismo número de filas y de columnas.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en una matriz como una hoja de cálculo con filas y columnas de números. ' +
        'Para sumar dos hojas, deben tener el mismo número de filas y de columnas. Si es así, sumas casilla con casilla: la casilla de arriba a la izquierda con su pareja de arriba a la izquierda, y así con todas. El resultado es otra hoja del mismo tamaño. ' +
        'Restar funciona igual, pero con cuidado con los signos: restar un número negativo es sumar su opuesto. ' +
        'Multiplicar por un número, que llamamos escalar, es todavía más sencillo: ese número multiplica todas las casillas, una por una. ' +
        'Y si te piden dos veces la primera matriz menos tres veces la segunda, primero multiplicas cada matriz por su número y después restas casilla con casilla. ' +
        'Si las hojas tienen tamaños distintos, la suma no existe: no hay casillas parejas.',
      mnemonic: 'Mismo tamaño, casilla con casilla; el escalar visita todas las casillas.',
      selfTalk: 'Explica con tus palabras por qué no se pueden sumar una matriz de dos filas y tres columnas con otra de tres filas y dos columnas.',
    },

    reading: {
      text: r`**Definición.** Una matriz $A$ de tamaño $m \times n$ tiene $m$ filas y $n$ columnas; su entrada de la fila $i$ y la columna $j$ se escribe $a_{ij}$. Dos matrices son **iguales** si tienen el mismo tamaño y todas sus entradas correspondientes coinciden.

**Suma y resta.** Si $A$ y $B$ son del mismo tamaño $m \times n$, se definen

$$(A + B)_{ij} = a_{ij} + b_{ij}, \qquad (A - B)_{ij} = a_{ij} - b_{ij}.$$

Si los tamaños son distintos, la suma y la resta **no están definidas**.

**Producto por un escalar.** Si $k$ es un número real, $(kA)_{ij} = k \cdot a_{ij}$: cada entrada se multiplica por $k$. El tamaño no cambia.

**Procedimiento para $aA + bB$.**

1. Verifica que $A$ y $B$ tienen el mismo tamaño.
2. Calcula $aA$ y $bB$ multiplicando cada entrada.
3. Suma las dos matrices resultantes entrada por entrada.

**Propiedades.** Para matrices del mismo tamaño y escalares $k$, $l$: $A + B = B + A$; $(A + B) + C = A + (B + C)$; $k(A + B) = kA + kB$; $(k + l)A = kA + lA$; $A - B = A + (-1)B$.`,
      terms: [
        { term: 'Matriz', def: r`Arreglo rectangular de números ordenados en filas y columnas.` },
        { term: 'Escalar', def: r`Número real que multiplica a una matriz y multiplica todas sus entradas.` },
        { term: 'Tamaño', def: r`Pareja $m \times n$: número de filas por número de columnas.` },
      ],
    },

    kinesthetic: {
      activity: r`Con lápiz y papel: 1) escribe dos matrices $A$ y $B$ de $2 \times 3$ con números enteros, positivos y negativos. 2) **Predice** el signo de cada entrada de $A + B$ y luego calcula $A + B$ y $B + A$: ¿son iguales? 3) Calcula $2(A + B)$ de dos maneras: multiplicando primero el escalar y sumando después, y al revés ($2A + 2B$). ¿Qué observas? 4) Escribe una matriz $C$ de $3 \times 2$ y trata de calcular $A + C$: ¿qué pasa y por qué? 5) Inventa un $k$ para que $kA$ tenga todas sus entradas pares.`,
    },

    formulas: [
      r`(A \pm B)_{ij} = a_{ij} \pm b_{ij}`,
      r`(kA)_{ij} = k\,a_{ij}`,
      r`A + B = B + A`,
      r`k(A + B) = kA + kB`,
    ],

    mistakes: [
      {
        wrong: r`$\begin{pmatrix} 1 & 2 \end{pmatrix} + \begin{pmatrix} 3 \\ 4 \end{pmatrix} = \begin{pmatrix} 4 & 6 \end{pmatrix}$`,
        right: r`No está definida: una es $1 \times 2$ y la otra $2 \times 1$.`,
        why: r`Solo se suman matrices del mismo tamaño. Antes de operar, compara filas con filas y columnas con columnas.`,
      },
      {
        wrong: r`$3\begin{pmatrix} 2 & 5 \\ 1 & 4 \end{pmatrix} = \begin{pmatrix} 6 & 5 \\ 1 & 4 \end{pmatrix}$`,
        right: r`$3\begin{pmatrix} 2 & 5 \\ 1 & 4 \end{pmatrix} = \begin{pmatrix} 6 & 15 \\ 3 & 12 \end{pmatrix}$`,
        why: r`El escalar multiplica **todas** las entradas, no solo la primera. Marca cada entrada al multiplicar.`,
      },
      {
        wrong: r`$3 - (-2) = 1$ al calcular $A - B$`,
        right: r`$3 - (-2) = 5$`,
        why: r`Restar un negativo equivale a sumar su opuesto. Escribe las entradas negativas de $B$ entre paréntesis al sustituir.`,
      },
    ],

    realWorld: r`Las imágenes digitales son matrices de números: sumar dos imágenes combina sus píxeles y multiplicar por un escalar cambia el brillo. También se usan para guardar tablas de datos (ventas por mes y producto) y combinarlas.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'escalar':
        return escalar(rng, level);
      case 'combinacion':
        return combinacion(rng, level);
      case 'entrada-desconocida':
        return entradaDesconocida(rng, level);
      case 'tamano':
        return tamano(rng, level);
      default:
        return sumaResta(rng, level);
    }
  },
});
