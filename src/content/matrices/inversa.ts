/**
 * Inversa de una matriz 2×2 y 3×3 y ecuaciones matriciales AX = B.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  type FM,
  type Cell,
  pm,
  vm,
  toF,
  detF,
  minorF,
  cofF,
  cofMatrix,
  transpose,
  mulM,
  inverseF,
  detExpr,
  det2Tex,
  expandRow1Tex,
  joinTerms,
  term,
  lineEntries,
  sgn,
} from './_matrices-b';

const VARIANTS = ['inversa-2x2', 'inversa-3x3', 'ecuacion-matricial', 'valor-k'] as const;
type Variant = (typeof VARIANTS)[number];

const matAns = (m: FM) => ans.matrix(m.map((row) => row.map((v) => v.toExpr())));
const identity = (n: number): FM => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => Frac.of(i === j ? 1 : 0)));
const nonzeroCount = (m: FM): number => m.flat().filter((v) => !v.isZero()).length;

/** Prefijo `\frac{1}{D}` (omitido si D = 1, signo si D = −1). */
const invFactor = (D: Frac): string => (D.equals(1) ? '' : D.equals(-1) ? '-' : fmt.frac(1, D.toNumber()));

/* -------------------------------------------------------------------------- */
/*  Pasos de la solución: inversa 2×2 y 3×3                                    */
/* -------------------------------------------------------------------------- */

function inverseSteps2(A: FM, check: boolean): SolutionStep[] {
  const [[a, b], [c, d]] = A as [[Frac, Frac], [Frac, Frac]];
  const D = detF(A);
  const inv = inverseF(A)!;
  const swapped: FM = [[d, b.neg()], [c.neg(), a]];
  const steps: SolutionStep[] = [
    step(
      r`Calcula el determinante. Solo existe la inversa si es distinto de $0$; aquí lo es.`,
      r`\det A = ${fmt.paren(a)} \cdot ${fmt.paren(d)} - ${fmt.paren(b)} \cdot ${fmt.paren(c)} = ${fmt.num(D)}`,
      { prompt: r`¿Cuánto vale $\det A$?`, answer: ans.frac(D) },
    ),
    step(
      r`Forma la matriz auxiliar: **intercambia** los elementos de la diagonal principal y **cambia el signo** a los otros dos. Después multiplica por $\frac{1}{\det A}$.`,
      D.equals(1) ? r`A^{-1} = ${pm(inv)}` : r`A^{-1} = ${invFactor(D)}\,${pm(swapped)} = ${pm(inv)}`,
    ),
  ];
  if (check) {
    steps.push(
      step(
        r`Comprueba multiplicando: $A \cdot A^{-1}$ debe dar la matriz identidad.`,
        r`${pm(A)}${pm(inv)} = ${pm(identity(2))}`,
      ),
    );
  }
  return steps;
}

function cofactorList(A: FM): string {
  const lines: string[] = [];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      const minor = minorF(A, i, j);
      const s = sgn(i, j) === 1 ? '+' : '-';
      lines.push(r`C_{${i + 1}${j + 1}} &= ${s}\left(${det2Tex(minor)}\right) = ${fmt.num(cofF(A, i, j))}`);
    }
  }
  return r`\begin{aligned} ${lines.join(r` \\ `)} \end{aligned}`;
}

function inverseSteps3(A: FM): SolutionStep[] {
  const D = detF(A);
  const inv = inverseF(A)!;
  const C = cofMatrix(A);
  const adj = transpose(C);
  return [
    step(
      r`Calcula el determinante por cofactores (aquí, por la primera fila). Debe ser distinto de $0$ para que exista la inversa.`,
      r`\det A = ${expandRow1Tex(A)} = ${fmt.num(D)}`,
      { prompt: r`¿Cuánto vale $\det A$?`, answer: ans.frac(D) },
    ),
    step(
      r`Calcula los nueve cofactores $C_{ij} = (-1)^{i+j} M_{ij}$: el signo del tablero por el determinante $2 \times 2$ que queda al quitar la fila $i$ y la columna $j$.`,
      cofactorList(A),
      { prompt: r`¿Cuánto vale el cofactor $C_{11}$?`, answer: ans.num(C[0]![0]!.toNumber()) },
    ),
    step(
      r`Acomoda los cofactores en una matriz y **transpón** (filas por columnas): obtienes la matriz adjunta.`,
      r`\operatorname{adj}A = \begin{pmatrix} C_{ij} \end{pmatrix}^{T} = ${pm(C)}^{T} = ${pm(adj)}`,
    ),
    step(
      r`Divide la adjunta entre el determinante. (Para comprobar, $A \cdot A^{-1}$ debe dar la identidad.)`,
      D.equals(1) ? r`A^{-1} = \frac{1}{\det A}\operatorname{adj}A = ${pm(inv)}` : r`A^{-1} = \frac{1}{\det A}\operatorname{adj}A = ${invFactor(D)}\,${pm(adj)} = ${pm(inv)}`,
    ),
  ];
}

/* -------------------------------------------------------------------------- */
/*  Generadores de matrices                                                    */
/* -------------------------------------------------------------------------- */

function randomSquare(rng: Rng, n: 2 | 3, lim: number, dets: number[], minNonzero: number): FM {
  let m: FM = identity(n);
  for (let t = 0; t < 2000; t++) {
    m = toF(Array.from({ length: n }, () => Array.from({ length: n }, () => rng.int(-lim, lim))));
    const D = detF(m).toNumber();
    if (!dets.includes(D)) continue;
    if (nonzeroCount(m) < minNonzero) continue;
    if (m.flat().every((v) => v.sign() >= 0) && rng.bool(0.5)) continue; // algún negativo, casi siempre
    return m;
  }
  return m;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: inversa 2×2                                                    */
/* -------------------------------------------------------------------------- */

function inversa2x2(rng: Rng, level: Level): Problem {
  const dets = level === 1 ? [1, -1] : level === 2 ? [2, 3, -2, -3] : [2, 3, 4, 5, -2, -3, -4, -5, 6, 7, -6, -7];
  const A = randomSquare(rng, 2, level === 1 ? 4 : level === 2 ? 5 : 7, dets, 3);
  const inv = inverseF(A)!;
  const D = detF(A);
  return {
    variant: 'inversa-2x2',
    statement: r`Halla la inversa de $A = ${pm(A)}$. Escribe cada entrada como entero o como fracción simplificada.`,
    answer: matAns(inv),
    seconds: level === 1 ? 60 : 100,
    hints: [
      r`Para $\begin{pmatrix} a & b \\ c & d \end{pmatrix}$ la inversa es $\frac{1}{ad - bc}\begin{pmatrix} d & -b \\ -c & a \end{pmatrix}$.`,
      D.abs().equals(1)
        ? r`Aquí el determinante es $${fmt.num(D)}$, así que dividir entre él solo puede cambiar signos.`
        : r`Divide cada una de las cuatro entradas entre el determinante y simplifica las fracciones.`,
    ],
    solution: inverseSteps2(A, true),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: inversa 3×3                                                    */
/* -------------------------------------------------------------------------- */

function inversa3x3(rng: Rng, level: Level): Problem {
  const dets = level === 3 ? [2, -2, 3, -3] : [1, -1];
  const A = randomSquare(rng, 3, level === 3 ? 3 : 2, dets, level === 3 ? 6 : 5);
  const inv = inverseF(A)!;
  const D = detF(A);
  return {
    variant: 'inversa-3x3',
    statement: r`Halla la inversa de $A = ${pm(A)}$. Escribe cada entrada como entero o como fracción simplificada.`,
    answer: matAns(inv),
    seconds: 240,
    hints: [
      r`Calcula $\det A$ y los nueve cofactores $C_{ij}$. La inversa es $\frac{1}{\det A}$ por la **transpuesta** de la matriz de cofactores.`,
      D.abs().equals(1)
        ? r`El determinante es $${fmt.num(D)}$: la inversa tiene entradas enteras.`
        : r`Cada entrada de la adjunta se divide entre $\det A = ${fmt.num(D)}$; simplifica las fracciones.`,
    ],
    solution: inverseSteps3(A),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: ecuación matricial AX = B                                      */
/* -------------------------------------------------------------------------- */

function ecuacionMatricial(rng: Rng, level: Level): Problem {
  const n = level === 3 ? 3 : 2;
  const A =
    level === 1
      ? randomSquare(rng, 2, 4, [1, -1], 3)
      : level === 2
        ? randomSquare(rng, 2, 5, [1, -1, 2, -2, 3, -3], 3)
        : randomSquare(rng, 3, 2, [1, -1], 6);
  const cols = level === 2 ? 2 : 1;
  let X: FM = [];
  let B: FM = [];
  for (let t = 0; t < 200; t++) {
    X = toF(Array.from({ length: n }, () => Array.from({ length: cols }, () => rng.int(-4, 4))));
    B = mulM(A, X);
    // X no trivial (no toda nula) y B con entradas razonables.
    if (X.flat().filter((v) => v.isZero()).length > 1) continue;
    if (B.flat().some((v) => v.abs().cmp(30) > 0)) continue;
    break;
  }
  const inv = inverseF(A)!;
  const steps: SolutionStep[] = [
    step(
      r`Como $\det A \neq 0$, $A$ tiene inversa. Multiplica **por la izquierda** los dos lados por $A^{-1}$ (el orden importa) y usa $A^{-1}A = I$.`,
      r`A X = B \;\Rightarrow\; A^{-1}A X = A^{-1}B \;\Rightarrow\; X = A^{-1}B`,
    ),
    ...(n === 2 ? inverseSteps2(A, false) : inverseSteps3(A)),
    step(
      r`Multiplica $A^{-1}$ por $B$, en ese orden: cada entrada es la fila de $A^{-1}$ por la columna de $B$.`,
      r`X = ${pm(inv)}${pm(B)} = ${pm(X)}`,
      { prompt: r`¿Cuánto vale la primera entrada de $X$ (fila 1, columna 1)?`, answer: ans.num(X[0]![0]!.toNumber()) },
    ),
  ];
  return {
    variant: 'ecuacion-matricial',
    statement: r`Resuelve la ecuación matricial $AX = B$ para $X$, con $A = ${pm(A)}$ y $B = ${pm(B)}$.`,
    answer: matAns(X),
    seconds: n === 3 ? 300 : 150,
    hints: [
      r`Despeja $X$ multiplicando por $A^{-1}$ **por la izquierda**: $X = A^{-1}B$.`,
      r`Primero halla $A^{-1}$; después multiplica $A^{-1}$ por $B$ (no $B$ por $A^{-1}$).`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: valor de k para el que no existe la inversa                    */
/* -------------------------------------------------------------------------- */

function valorK(rng: Rng, level: Level): Problem {
  const n = level === 3 ? 3 : 2;
  const lim = level === 2 ? 5 : 3;
  let rows: number[][] = [];
  let ki = 0;
  let kj = 0;
  let k0 = Frac.of(1);
  let r0 = Frac.of(0);
  let c0 = Frac.of(1);
  const detWith = (val: number): Frac => {
    const t = rows.map((row) => [...row]);
    t[ki]![kj] = val;
    return detF(toF(t));
  };
  for (let t = 0; t < 1000; t++) {
    rows = Array.from({ length: n }, () => Array.from({ length: n }, () => rng.intNZ(-lim, lim)));
    ki = rng.int(0, n - 1);
    kj = rng.int(0, n - 1);
    rows[ki]![kj] = 0;
    r0 = detWith(0);
    c0 = detWith(1).sub(r0);
    if (c0.isZero() || r0.isZero()) continue;
    k0 = r0.neg().div(c0);
    if (k0.isZero() || k0.abs().cmp(12) > 0) continue;
    if (level === 3 ? k0.isInt() || k0.d > 4 : !k0.isInt()) continue;
    break;
  }
  const cells: Cell[][] = rows.map((row, i) => row.map((v, j) => (i === ki && j === kj ? 'k' : v)));
  const A = toF(rows);
  const ask = ans.num(c0.toNumber());
  const steps: SolutionStep[] = [
    step(
      r`Una matriz cuadrada tiene inversa si y solo si su determinante es distinto de $0$. Entonces **no** tiene inversa cuando $\det A = 0$: calcula el determinante en términos de $k$ e iguálalo a $0$.`,
    ),
  ];
  if (n === 2) {
    const [[a, b], [c, d]] = cells as [[Cell, Cell], [Cell, Cell]];
    const pc = (v: Cell): string => (typeof v === 'string' ? v : fmt.paren(v));
    steps.push(
      step(
        r`Desarrolla el determinante $2 \times 2$ y simplifica: queda una ecuación lineal en $k$.`,
        r`\det A = ${pc(a)} \cdot ${pc(d)} - ${pc(b)} \cdot ${pc(c)} = ${fmt.linear(c0, r0, 'k')} = 0`,
        { prompt: r`¿Qué número multiplica a $k$ en $\det A$?`, answer: ask },
      ),
    );
  } else {
    // Se desarrolla por la fila que contiene a k: los menores de esa fila no dependen de k.
    const es = lineEntries(A, { kind: 'row', idx: ki });
    const parts = es
      .filter((e) => e.j === kj || !e.a.isZero())
      .map((e) => (e.j === kj ? term(e.s, `k \\cdot ${vm(e.minor)}`) : term(e.coef, vm(e.minor))));
    steps.push(
      step(
        r`Desarrolla por cofactores a lo largo de la fila ${ki + 1} (la que contiene a $k$). Los menores de esa fila no incluyen a $k$.`,
        r`\det A = ${joinTerms(parts)}`,
      ),
      step(
        r`Calcula cada determinante $2 \times 2$ y simplifica: queda una ecuación lineal en $k$.`,
        r`\det A = ${fmt.linear(c0, r0, 'k')} = 0`,
        { prompt: r`¿Qué número multiplica a $k$ en $\det A$?`, answer: ask },
      ),
    );
  }
  steps.push(
    step(
      r`Despeja $k$: pasa el término constante al otro lado y divide entre el coeficiente de $k$.`,
      r`${fmt.coef(c0, 'k')} = ${fmt.num(r0.neg())} \;\Rightarrow\; k = ${fmt.num(k0)}`,
    ),
  );
  return {
    variant: 'valor-k',
    statement: r`Halla el valor de $k$ para el que la matriz $A = ${pm(cells)}$ **no** tiene inversa.${level === 3 ? r` Escribe $k$ como fracción simplificada.` : ''}`,
    answer: level === 3 ? ans.frac(k0) : ans.num(k0.toNumber()),
    oracle: { kind: 'roots', lhs: detExpr(cells), rhs: '0', var: 'k' },
    seconds: n === 3 ? 180 : 90,
    hints: [
      r`Una matriz no tiene inversa cuando su determinante vale $0$.`,
      r`Escribe $\det A$ en términos de $k$; como $k$ aparece una sola vez, queda una ecuación lineal.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'matrices/inversa',

  lesson: {
    intro: r`La **inversa** de una matriz cuadrada $A$ es la matriz $A^{-1}$ que «deshace» lo que hace $A$: cumple $A A^{-1} = A^{-1}A = I$. Solo existe si $\det A \neq 0$. Con ella se resuelven ecuaciones matriciales: si $AX = B$, entonces $X = A^{-1}B$, igual que en números despejas dividiendo, pero aquí multiplicas por la inversa.`,

    visual: {
      text: r`Piensa en la matriz $A = \begin{pmatrix} 2 & 1 \\ 1 & 1 \end{pmatrix}$ como una máquina que transforma el plano. En la primera figura, el cuadrado unitario \azul{azul} se convierte en el paralelogramo \rojo{rojo}. La inversa $A^{-1}$ es la máquina que regresa cada punto rojo a su lugar original.

Si el determinante fuera $0$, el paralelogramo se aplastaría sobre una recta: dos puntos distintos caerían en el mismo sitio y ya no se podría «regresar». Por eso sin determinante distinto de cero no hay inversa.

La segunda figura resume cómo se obtiene la inversa $2 \times 2$: los elementos de la diagonal principal \verde{se intercambian} y los de la otra diagonal \naranja{cambian de signo}; todo se divide entre el determinante.`,
      figures: [
        {
          figure: graph({
            x: [-1, 4],
            y: [-1, 3],
            equalAspect: true,
            segments: [
              { from: [0, 0], to: [1, 0], color: 'azul' },
              { from: [1, 0], to: [1, 1], color: 'azul' },
              { from: [1, 1], to: [0, 1], color: 'azul' },
              { from: [0, 1], to: [0, 0], color: 'azul' },
              { from: [0, 0], to: [2, 1], color: 'rojo' },
              { from: [2, 1], to: [3, 2], color: 'rojo' },
              { from: [3, 2], to: [1, 1], color: 'rojo' },
              { from: [1, 1], to: [0, 0], color: 'rojo' },
            ],
            points: [
              { x: 2, y: 1, color: 'rojo', label: r`(2, 1)` },
              { x: 3, y: 2, color: 'rojo', label: r`(3, 2)` },
              { x: 1, y: 1, color: 'azul', label: r`(1, 1)` },
            ],
            alt: `Un cuadrado unitario azul con un vértice en el origen y un paralelogramo rojo con vértices en cero coma cero, dos coma uno, tres coma dos y uno coma uno: la imagen del cuadrado bajo la matriz.`,
          }),
          caption: r`$A$ lleva el cuadrado \azul{azul} al paralelogramo \rojo{rojo} (misma área, pues $\det A = 1$). $A^{-1}$ lo regresa al cuadrado.`,
        },
        {
          figure: table({
            headers: [r`Paso`, r`Qué se hace`, r`Ejemplo`],
            rows: [
              [r`1`, r`Calcula $\det A = ad - bc$`, r`$3\cdot 5 - 2\cdot 4 = 7$`],
              [r`2`, r`\verde{Intercambia} $a$ y $d$`, r`$\begin{pmatrix} \verde{5} & 2 \\ 4 & \verde{3} \end{pmatrix}$`],
              [r`3`, r`\naranja{Cambia el signo} de $b$ y $c$`, r`$\begin{pmatrix} 5 & \naranja{-2} \\ \naranja{-4} & 3 \end{pmatrix}$`],
              [r`4`, r`Divide entre $\det A$`, r`$A^{-1} = \frac{1}{7}\begin{pmatrix} 5 & -2 \\ -4 & 3 \end{pmatrix}$`],
            ],
            alt: `Tabla con los cuatro pasos para invertir una matriz de dos por dos, aplicados a la matriz con filas tres, dos y cuatro, cinco: determinante siete, intercambiar la diagonal principal, cambiar de signo los otros dos elementos y dividir entre siete.`,
          }),
          caption: r`Ejemplo con $A = \begin{pmatrix} 3 & 2 \\ 4 & 5 \end{pmatrix}$.`,
        },
      ],
    },

    auditory: {
      script:
        'La inversa de una matriz es la que deshace lo que la matriz hizo. Si multiplicas una matriz por su inversa, obtienes la matriz identidad, que es el equivalente al número uno. ' +
        'Pero ojo: solo existe cuando el determinante es distinto de cero. Si el determinante es cero, la matriz aplasta el plano y ya no hay forma de regresar. ' +
        'En una matriz de dos por dos el procedimiento es corto. Primero calculas el determinante. Después, en la diagonal principal intercambias los dos números de lugar, y a los otros dos les cambias el signo. Por último divides todo entre el determinante. ' +
        'En una matriz de tres por tres calculas los nueve cofactores, los acomodas en una matriz, la transpones, es decir, cambias filas por columnas, y divides entre el determinante. ' +
        'Para resolver una ecuación en la que la matriz A multiplica a la incógnita X, multiplicas por la inversa de A por la izquierda, de ambos lados. Siempre por la izquierda: el orden sí importa.',
      mnemonic: 'En dos por dos: intercambia la diagonal, cambia el signo de la otra y divide entre el determinante. La inversa siempre se multiplica por el mismo lado en los dos miembros.',
      selfTalk: '¿Por qué una matriz con determinante cero no puede tener inversa? Explícalo con tus palabras, y di por qué al despejar X hay que multiplicar por la izquierda.',
    },

    reading: {
      text: r`**Definición.** Una matriz cuadrada $A$ de orden $n$ es **invertible** si existe una matriz $A^{-1}$ tal que $A A^{-1} = A^{-1} A = I_n$. Existe si y solo si $\det A \neq 0$, y entonces es única.

**Matriz $2 \times 2$.** Si $A = \begin{pmatrix} a & b \\ c & d \end{pmatrix}$ y $ad - bc \neq 0$:

$$A^{-1} = \frac{1}{ad - bc}\begin{pmatrix} d & -b \\ -c & a \end{pmatrix}.$$

**Matriz $3 \times 3$ (método de la adjunta).**

1. Calcula $\det A$; si es $0$, no hay inversa.
2. Calcula la matriz de cofactores $C = (C_{ij})$, con $C_{ij} = (-1)^{i+j}M_{ij}$.
3. Transpón: $\operatorname{adj}A = C^{T}$.
4. Entonces $A^{-1} = \dfrac{1}{\det A}\operatorname{adj}A$.

**Ecuaciones matriciales.** Si $A$ es invertible y $AX = B$, multiplicando por la izquierda por $A^{-1}$ se obtiene $X = A^{-1}B$.

**Notas.**

- La comprobación es $A A^{-1} = I$.
- El producto de matrices no es conmutativo: $A^{-1}B$ y $BA^{-1}$ en general son distintas, y si la ecuación es $XA = B$ la solución es $X = BA^{-1}$.
- Si $\det A = \pm 1$ y las entradas de $A$ son enteras, las de $A^{-1}$ también lo son.`,
      terms: [
        { term: 'Matriz identidad', def: r`$I$: tiene unos en la diagonal principal y ceros en las demás posiciones; cumple $AI = IA = A$.` },
        { term: 'Matriz invertible', def: r`Matriz cuadrada con determinante distinto de cero; tiene inversa.` },
        { term: 'Adjunta', def: r`$\operatorname{adj}A$: la transpuesta de la matriz de cofactores de $A$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $a$ en la matriz $\begin{pmatrix} a & 1 \\ 1 & 1 \end{pmatrix}$ y mira cómo cambia el paralelogramo, que es la imagen del cuadrado unitario. Antes de mover, predice: ¿para qué valor de $a$ se aplastará sobre una recta? Compruébalo y calcula el determinante $a - 1$ en ese valor. Después, en papel: elige $a = 2$ y halla la inversa con la fórmula; multiplica $A$ por tu resultado y verifica que obtienes la identidad. ¿Qué pasa si intentas la fórmula con el valor que aplasta el paralelogramo?`,
      explore: {
        params: [{ name: 'a', label: 'a', min: -2, max: 4, step: 0.5, value: 2 }],
        graph: graph({
          x: [-3, 6],
          y: [-1, 3],
          equalAspect: true,
          segments: [
            { from: [0, 0], to: [1, 0], color: 'azul' },
            { from: [1, 0], to: [1, 1], color: 'azul' },
            { from: [1, 1], to: [0, 1], color: 'azul' },
            { from: [0, 1], to: [0, 0], color: 'azul' },
            { from: [0, 0], to: ['a', 1], color: 'rojo' },
            { from: ['a', 1], to: ['a + 1', 2], color: 'rojo' },
            { from: ['a + 1', 2], to: [1, 1], color: 'rojo' },
            { from: [1, 1], to: [0, 0], color: 'rojo' },
          ],
          alt: `Cuadrado unitario azul y paralelogramo rojo con vértices en cero coma cero, a coma uno, a más uno coma dos y uno coma uno. Cuando a vale uno el paralelogramo se aplasta sobre una recta.`,
        }),
        readouts: [{ label: r`Determinante $a - 1$`, expr: 'a - 1', decimals: 1 }],
        prompt: r`Encuentra el valor de $a$ que aplasta el paralelogramo sobre una recta. ¿Cuánto vale entonces el determinante?`,
      },
    },

    formulas: [
      r`A A^{-1} = A^{-1} A = I`,
      r`\begin{pmatrix} a & b \\ c & d \end{pmatrix}^{-1} = \frac{1}{ad - bc}\begin{pmatrix} d & -b \\ -c & a \end{pmatrix}`,
      r`A^{-1} = \frac{1}{\det A}\operatorname{adj}A, \quad \operatorname{adj}A = C^{T}`,
      r`AX = B \;\Rightarrow\; X = A^{-1}B`,
    ],

    mistakes: [
      {
        wrong: r`$\begin{pmatrix} 3 & 2 \\ 4 & 5 \end{pmatrix}^{-1} = \begin{pmatrix} \frac{1}{3} & \frac{1}{2} \\ \frac{1}{4} & \frac{1}{5} \end{pmatrix}$`,
        right: r`$\frac{1}{7}\begin{pmatrix} 5 & -2 \\ -4 & 3 \end{pmatrix}$`,
        why: r`La inversa de una matriz no se obtiene invirtiendo cada entrada. Usa la fórmula con el determinante, o el método de la adjunta.`,
      },
      {
        wrong: r`$A^{-1} = \frac{1}{ad - bc}\begin{pmatrix} d & b \\ c & a \end{pmatrix}$`,
        right: r`$A^{-1} = \frac{1}{ad - bc}\begin{pmatrix} d & -b \\ -c & a \end{pmatrix}$`,
        why: r`Se olvidó cambiar el signo de $b$ y $c$. Comprueba siempre multiplicando $A A^{-1}$: si no sale la identidad, revisa los signos.`,
      },
      {
        wrong: r`De $AX = B$ se obtiene $X = BA^{-1}$`,
        right: r`$X = A^{-1}B$`,
        why: r`El producto de matrices no es conmutativo. Como $A$ multiplica a $X$ por la izquierda, $A^{-1}$ también se multiplica por la izquierda de $B$.`,
      },
    ],

    realWorld: r`Las inversas se usan para resolver muchos sistemas de ecuaciones con la misma matriz de coeficientes, para deshacer transformaciones en gráficos por computadora y para cifrar y descifrar mensajes con matrices.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['inversa-2x2', 'ecuacion-matricial'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'inversa-3x3':
        return inversa3x3(rng, level);
      case 'ecuacion-matricial':
        return ecuacionMatricial(rng, level);
      case 'valor-k':
        return valorK(rng, level);
      default:
        return inversa2x2(rng, level);
    }
  },
});
