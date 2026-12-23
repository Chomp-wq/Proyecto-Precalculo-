/**
 * Matriz aumentada y operaciones elementales de fila:
 * pasar de un sistema a su matriz aumentada (y de vuelta) y aplicar operaciones de fila.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  type Mat,
  type RowOp,
  amat,
  pmat,
  eqLine,
  sysTex,
  opTex,
  applyOp,
  toMat,
  toNums,
} from './_matrices-a';

const VARIANTS = ['sistema-a-matriz', 'matriz-a-ecuacion', 'operacion-fila', 'hallar-multiplo'] as const;
type Variant = (typeof VARIANTS)[number];

const ordinal = (i: number): string => ['primera', 'segunda', 'tercera'][i]!;

/* -------------------------------------------------------------------------- */
/*  Variante 1: del sistema a la matriz aumentada                              */
/* -------------------------------------------------------------------------- */

function sistemaAMatriz(rng: Rng, level: Level): Problem {
  const n = level === 1 ? 2 : 3;
  const vars = ['x', 'y', 'z'].slice(0, n);
  let A: number[][] = [];
  let b: number[] = [];
  for (let t = 0; t < 400; t++) {
    const lim = level === 1 ? 4 : 5;
    A = Array.from({ length: n }, () => Array.from({ length: n }, () => rng.int(-lim, lim)));
    b = Array.from({ length: n }, () => rng.int(-9, 9));
    if (b.every((v) => v === 0)) continue;
    const zeros = A.flat().filter((v) => v === 0).length;
    if (level === 1) {
      if (zeros > 0) continue;
    } else {
      if (zeros < 1 || zeros > 2) continue;
      if (A.some((row) => row.filter((v) => v !== 0).length < 2)) continue;
    }
    if (!A.flat().some((v) => Math.abs(v) === 1)) continue;
    if (!A.flat().some((v) => v < 0)) continue;
    break;
  }

  const normal = A.map((row, i) => eqLine(row, vars, b[i]!));
  const disp = [...normal];
  let movedRow = -1;
  let movedVar = -1;
  let shuffleRow = -1;
  if (level === 3) {
    movedRow = rng.int(0, n - 1);
    const nz = vars.map((_, k) => k).filter((k) => A[movedRow]![k] !== 0);
    movedVar = rng.pick(nz);
    const left = vars.map((v, k) => [A[movedRow]![k]!, v] as [number, string]).filter((_, k) => k !== movedVar);
    const right = fmt.terms([[-A[movedRow]![movedVar]!, vars[movedVar]!], [b[movedRow]!, '']]);
    disp[movedRow] = `${fmt.terms(left)} = ${right}`;
    shuffleRow = (movedRow + rng.int(1, n - 1)) % n;
    const rev = vars.map((v, k) => [A[shuffleRow]![k]!, v] as [number, string]).reverse();
    disp[shuffleRow] = `${fmt.terms(rev)} = ${fmt.num(b[shuffleRow]!)}`;
  }

  const rows = A.map((row, i) => [...row, b[i]!]);
  const hasZero = A.flat().some((v) => v === 0);
  const hasUnit = A.flat().some((v) => Math.abs(v) === 1);
  const pickRow = Math.max(0, A.findIndex((row) => row.some((v) => v === 0)));
  const varList = vars.map((v) => `$${v}$`).join(', ');

  const notes: string[] = [];
  if (hasZero) notes.push(r`Si una variable no aparece en una ecuación, su coeficiente es $0$.`);
  if (hasUnit) notes.push(r`Una variable sin número delante tiene coeficiente $1$, y $-${vars[0]}$ tiene coeficiente $-1$.`);

  const solution = [];
  if (level === 3) {
    solution.push(
      step(
        r`Antes de leer los coeficientes, deja cada ecuación en orden: las variables a la izquierda, en el orden $${vars.join(', ')}$, y la constante a la derecha. Pasar un término al otro lado cambia su signo.`,
        sysTex(normal),
      ),
    );
  }
  solution.push(
    step(
      r`Cada ecuación se convierte en una **fila**: se escriben los coeficientes de $${vars.join(', ')}$, en ese orden, y después de la barra, la constante. ${notes.join(' ')}`.trim(),
    ),
  );
  solution.push(
    step(
      r`Lee la ecuación ${pickRow + 1}, $${normal[pickRow]}$: sus coeficientes, en orden, y su constante forman la fila ${pickRow + 1}.`,
      amat([rows[pickRow]!], n),
      { prompt: r`Escribe la fila ${pickRow + 1} de la matriz aumentada.`, answer: ans.matrix([rows[pickRow]!]) },
    ),
  );
  solution.push(step(r`Haz lo mismo con las demás ecuaciones y apila las filas.`, amat(rows, n)));

  const hints = [
    r`Cada ecuación es una fila y cada variable (${varList}) es una columna; la última columna guarda las constantes.`,
  ];
  if (level === 3) hints.push(r`Primero ordena cada ecuación: variables a la izquierda en el orden $${vars.join(', ')}$ y constante a la derecha.`);
  else if (hasZero) hints.push(r`Si una variable no aparece en una ecuación, escribe $0$ en su columna.`);
  else hints.push(r`Una variable sin número delante tiene coeficiente $1$; cuida el signo de cada coeficiente.`);

  return {
    variant: 'sistema-a-matriz',
    statement: r`Escribe la matriz aumentada del sistema

$$${sysTex(disp)}$$`,
    answer: ans.matrix(rows),
    seconds: level === 1 ? 40 : level === 2 ? 60 : 90,
    hints,
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: de la matriz a una ecuación                                    */
/* -------------------------------------------------------------------------- */

function matrizAEcuacion(rng: Rng, level: Level): Problem {
  const n = level === 1 ? 2 : 3;
  const vars = n === 2 ? rng.pick([['x', 'y'], ['u', 'v']]) : rng.pick([['x', 'y', 'z'], ['a', 'b', 'c'], ['u', 'v', 'w']]);
  let M: number[][] = [];
  let k = 0;
  for (let t = 0; t < 400; t++) {
    const lim = level === 1 ? 5 : 6;
    M = Array.from({ length: n }, () => Array.from({ length: n + 1 }, () => rng.int(-lim, lim)));
    if (M.some((row) => row.slice(0, n).every((v) => v === 0))) continue;
    k = rng.int(0, n - 1);
    const row = M[k]!;
    const zeros = row.slice(0, n).filter((v) => v === 0).length;
    if (level === 1) {
      if (row.some((v) => v === 0)) continue;
    } else {
      if (zeros < 1 || zeros > n - 1) continue;
      if (level === 3 && !row.slice(0, n).some((v) => v < 0)) continue;
    }
    if (row[n] === 0) continue;
    if (!row.slice(0, n).some((v) => Math.abs(v) > 1)) continue;
    break;
  }
  const row = M[k]!;
  const coefs = row.slice(0, n);
  const c = row[n]!;
  const lhsTex = fmt.terms(coefs.map((v, i) => [v, vars[i]!] as [number, string]));
  const lhsEx = ex.terms(coefs.map((v, i) => [v, vars[i]!] as [number, string]));
  const first = coefs.findIndex((v) => v !== 0);
  const askIdx = coefs.findIndex((v, i) => i !== first && v !== 0);
  const askVar = vars[askIdx >= 0 ? askIdx : first]!;
  const askCoef = coefs[askIdx >= 0 ? askIdx : first]!;
  const hasZero = coefs.some((v) => v === 0);

  return {
    variant: 'matriz-a-ecuacion',
    statement: r`La matriz aumentada

$$${amat(M, n)}$$

representa un sistema en las variables $${vars.join(', ')}$. Escribe la ecuación que corresponde a la fila ${k + 1}.`,
    answer: ans.eq(lhsEx, `${c}`, 'implicit', vars),
    seconds: 45,
    hints: [
      r`Las columnas, de izquierda a derecha, son los coeficientes de $${vars.join(', ')}$; la última columna (después de la barra) es lo que va a la derecha del signo igual.`,
      hasZero
        ? r`Un coeficiente $0$ significa que esa variable no aparece en la ecuación.`
        : r`Multiplica cada entrada por su variable y suma los términos.`,
    ],
    solution: [
      step(r`Lee la fila ${k + 1}: las primeras ${n} entradas son coeficientes y la última, después de la barra, es la constante.`, amat([row], n)),
      step(
        r`Empareja cada coeficiente con su variable, en orden, y pon la constante a la derecha del igual.`,
        `${coefs.map((v, i) => `${fmt.paren(v)} \\cdot ${vars[i]}`).join(' + ')} = ${fmt.num(c)}`,
        { prompt: r`¿Qué coeficiente tiene $${askVar}$ en la ecuación de la fila ${k + 1}?`, answer: ans.num(askCoef) },
      ),
      step(
        r`Simplifica: omite los términos con coeficiente $0$ y escribe $1$ o $-1$ como $${vars[first]}$ o $-${vars[first]}$.`,
        `${lhsTex} = ${fmt.num(c)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Operaciones de fila                                                        */
/* -------------------------------------------------------------------------- */

/** Frase que explica qué hace una operación. */
function opMeaning(op: RowOp): string {
  const i = op.i + 1;
  if (op.t === 'swap') return r`La operación $${opTex(op)}$ intercambia la fila ${i} con la fila ${op.j + 1}.`;
  if (op.t === 'scale') {
    return r`La operación $${opTex(op)}$ multiplica cada entrada de la fila ${i} por $${fmt.num(op.k)}$ (el número debe ser distinto de cero).`;
  }
  return r`La operación $${opTex(op)}$ le suma a la fila ${i} el producto de $${fmt.num(op.k)}$ por la fila ${op.j + 1}. La fila ${op.j + 1} no cambia.`;
}

/** Paso que calcula la nueva fila de una operación `add` o `scale` sobre la matriz actual. */
function rowComputeStep(cur: Mat, op: RowOp, withAsk: boolean) {
  const next = applyOp(cur, op);
  const ri = cur[op.i]!;
  const nr = next[op.i]!;
  let math: string;
  let text: string;
  if (op.t === 'scale') {
    text = r`Multiplica cada entrada de la fila ${op.i + 1}, incluida la constante, por $${fmt.num(op.k)}$.`;
    math = `${fmt.paren(op.k)} \\cdot ${pmat([ri])} = ${pmat([nr])}`;
  } else if (op.t === 'add') {
    const rj = cur[op.j]!;
    const neg = op.k.sign() < 0;
    const mag = op.k.abs();
    const times = mag.equals(1) ? '' : `${fmt.num(mag)} \\cdot `;
    const amount = mag.equals(1) ? 'la entrada' : `$${fmt.num(mag)}$ veces la entrada`;
    text = r`Calcula la nueva fila ${op.i + 1}: a cada entrada de la fila ${op.i + 1} ${neg ? 'réstale' : 'súmale'} ${amount} correspondiente de la fila ${op.j + 1}, incluida la constante.`;
    math = `${pmat([ri])} ${neg ? '-' : '+'} ${times}${pmat([rj])} = ${pmat([nr])}`;
  } else {
    text = r`Intercambia las filas.`;
    math = pmat([nr]);
  }
  return {
    next,
    st: step(
      text,
      math,
      withAsk ? { prompt: r`¿Cómo queda la fila ${op.i + 1} después de la operación?`, answer: ans.matrix([toNums(nr)]) } : undefined,
    ),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: aplicar una operación de fila                                  */
/* -------------------------------------------------------------------------- */

function operacionFila(rng: Rng, level: Level): Problem {
  const n = level === 1 ? 2 : 3; // variables
  const rows = n;
  const lim = level === 1 ? 4 : 5;
  const randRow = (mult = 1): number[] => {
    const m = mult === 1 ? lim : 3;
    for (let t = 0; t < 100; t++) {
      const row = Array.from({ length: n + 1 }, () => mult * rng.int(-m, m));
      if (row.slice(0, n).some((v) => v !== 0)) return row;
    }
    return Array.from({ length: n + 1 }, () => mult);
  };

  let ops: RowOp[] = [];
  let M: number[][] = [];
  const mode: 'swap' | 'scale' | 'add' | 'frac-scale' | 'frac-add' | 'double' =
    level === 1
      ? rng.pick(['add', 'add', 'scale', 'swap'] as const)
      : level === 2
        ? rng.pick(['add', 'add', 'scale', 'swap'] as const)
        : rng.pick(['frac-scale', 'frac-add', 'double'] as const);

  for (let t = 0; t < 200; t++) {
    M = Array.from({ length: rows }, () => randRow());
    ops = [];
    if (mode === 'swap') {
      const i = rng.int(0, rows - 1);
      const j = (i + rng.int(1, rows - 1)) % rows;
      ops = [{ t: 'swap', i: Math.min(i, j), j: Math.max(i, j) }];
      if (M[i]!.join() === M[j]!.join()) continue;
    } else if (mode === 'scale') {
      const i = rng.int(0, rows - 1);
      const k = rng.pick(level === 1 ? [2, 3, -1, -2] : [2, 3, 4, -1, -2, -3]);
      ops = [{ t: 'scale', i, k: Frac.of(k) }];
    } else if (mode === 'add') {
      const i = rng.int(0, rows - 1);
      const j = (i + rng.int(1, rows - 1)) % rows;
      const k = rng.pick(level === 1 ? [-3, -2, -1, 1, 2, 3] : [-4, -3, -2, -1, 1, 2, 3, 4]);
      ops = [{ t: 'add', i, j, k: Frac.of(k) }];
    } else if (mode === 'frac-scale') {
      const q = rng.pick([2, 3]);
      const i = rng.int(0, rows - 1);
      M[i] = randRow(q);
      const num = rng.pick([1, -1, 2]);
      const k = q === 2 ? Frac.of(rng.pick([1, -1]), 2) : Frac.of(num, 3);
      ops = [{ t: 'scale', i, k }];
    } else if (mode === 'frac-add') {
      const q = rng.pick([2, 3]);
      const j = rng.int(0, rows - 1);
      const i = (j + rng.int(1, rows - 1)) % rows;
      M[j] = randRow(q);
      const k = Frac.of(rng.pick([1, -1, 2, -2].filter((v) => !(q === 2 && Math.abs(v) === 2))), q);
      ops = [{ t: 'add', i, j, k }];
    } else {
      const j = rng.int(0, rows - 1);
      const others = [0, 1, 2].filter((v) => v !== j);
      const ks = rng.shuffle([-3, -2, -1, 1, 2, 3]).slice(0, 2);
      ops = others.map((i, idx) => ({ t: 'add', i, j, k: Frac.of(ks[idx]!) }) as RowOp);
    }
    // Resultado con entradas razonables.
    const res = ops.reduce(applyOp, toMat(M));
    if (res.every((row) => row.every((v) => v.isInt() && Math.abs(v.n) <= 24))) break;
  }

  const M0 = toMat(M);
  const result = ops.reduce(applyOp, M0);
  const opsList = ops.map((o) => `$${opTex(o)}$`);
  const statement =
    ops.length === 1
      ? r`Aplica la operación elemental de fila ${opsList[0]} a la matriz aumentada

$$${amat(M, n)}$$

Escribe la matriz que resulta.`
      : r`Aplica, en este orden, las operaciones ${opsList.join(' y ')} a la matriz aumentada

$$${amat(M, n)}$$

Escribe la matriz que resulta.`;

  const solution = [];
  solution.push(
    step(ops.map(opMeaning).join(' '), ops.map(opTex).join(r`, \quad `)),
  );
  let cur = M0;
  ops.forEach((op, idx) => {
    if (op.t === 'swap') return;
    const { next, st } = rowComputeStep(cur, op, idx === 0);
    cur = next;
    solution.push(st);
  });
  if (ops[0]!.t === 'swap') cur = applyOp(cur, ops[0]!);
  solution.push(
    step(
      ops.length === 1 && ops[0]!.t !== 'swap'
        ? r`Escribe la nueva fila en su lugar; las demás filas quedan igual.`
        : ops[0]!.t === 'swap'
          ? r`Las demás filas quedan igual. La matriz resultante es:`
          : r`Las filas que no se tocaron quedan igual. La matriz resultante es:`,
      amat(result, n),
    ),
  );

  const kinds = ops.map((o) => o.t);
  return {
    variant: 'operacion-fila',
    statement,
    answer: ans.matrix(result.map(toNums)),
    solution,
    seconds: level === 3 ? 120 : level === 2 ? 75 : 50,
    hints: [
      kinds.includes('add')
        ? r`La fila que se modifica es la que aparece a la izquierda de la flecha; la fila que se usa no cambia. Trabaja entrada por entrada, sin olvidar la constante.`
        : kinds.includes('scale')
          ? r`Multiplica cada entrada de esa fila, incluida la última, por el número indicado. Las otras filas no cambian.`
          : r`Intercambiar filas solo cambia el orden: copia cada fila completa en su nueva posición.`,
      kinds.includes('swap')
        ? r`Comprueba al final que ninguna entrada cambió de valor: solo cambió de lugar.`
        : r`Revisa los signos: sumar un múltiplo negativo equivale a restar, y multiplicar por un número negativo cambia el signo de cada entrada.`,
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: ¿qué múltiplo hace cero una entrada?                           */
/* -------------------------------------------------------------------------- */

function hallarMultiplo(rng: Rng, level: Level): Problem {
  const n = level === 1 ? 2 : 3;
  const rows = n;
  let M: number[][] = [];
  let i = 1;
  let j = 0;
  let c = 0;
  let a = 0; // entrada a anular
  let p = 1; // pivote
  for (let t = 0; t < 400; t++) {
    j = rng.int(0, rows - 1);
    i = (j + rng.int(1, rows - 1)) % rows;
    c = level === 3 ? rng.int(0, 1) : 0;
    if (level === 1) {
      p = 1;
      a = rng.intNZ(-6, 6);
    } else if (level === 2) {
      p = rng.pick([1, -1, 2, -2, 3]);
      a = p * rng.intNZ(-4, 4);
    } else {
      p = rng.pick([2, 3, 4, -2, -3, 5]);
      a = rng.intNZ(-8, 8);
      if (a % p === 0) continue;
    }
    M = Array.from({ length: rows }, () => Array.from({ length: n + 1 }, () => rng.int(-5, 5)));
    M[j]![c] = p;
    M[i]![c] = a;
    if (M.some((row) => row.slice(0, n).every((v) => v === 0))) continue;
    break;
  }
  const k = Frac.of(-a, p);
  const colName = c === 0 ? 'primera' : 'segunda';

  return {
    variant: 'hallar-multiplo',
    statement: r`En la matriz aumentada

$$${amat(M, n)}$$

se aplica la operación $F_${i + 1} \to F_${i + 1} + kF_${j + 1}$ para que la entrada de la fila ${i + 1}, ${colName} columna, se convierta en $0$. ¿Cuánto vale $k$? Escribe un entero o una fracción simplificada.`,
    answer: ans.frac(k),
    oracle: { kind: 'value', expr: `-(${a})/(${p})` },
    seconds: level === 3 ? 70 : 45,
    hints: [
      r`La nueva entrada es la entrada actual más $k$ por la entrada de la fila ${j + 1} en esa misma columna. Iguálala a $0$.`,
      r`Despeja $k$: es el opuesto de la entrada que quieres anular, dividido entre la entrada que usas como pivote.`,
    ],
    solution: [
      step(
        r`Después de la operación, la entrada de la fila ${i + 1}, ${colName} columna, es la actual más $k$ veces la de la fila ${j + 1}. Para que valga $0$:`,
        `${a} + k \\cdot ${fmt.paren(p)} = 0`,
      ),
      step(
        r`Pasa el $${fmt.num(a)}$ al otro lado cambiándole el signo.`,
        `k \\cdot ${fmt.paren(p)} = ${fmt.num(-a)}`,
        { prompt: r`¿A cuánto debe ser igual $k \cdot ${fmt.paren(p)}$?`, answer: ans.num(-a) },
      ),
      p === 1
        ? step(r`El pivote es $1$, así que $k$ es directamente ese valor.`, r`k = ${fmt.num(k)}`)
        : step(
            r`Divide entre $${fmt.num(p)}$ y simplifica.`,
            r`k = \frac{${fmt.num(-a)}}{${fmt.num(p)}} = ${fmt.num(k)}`,
          ),
      step(
        r`Comprueba: la nueva entrada es $${a} + ${fmt.paren(k)} \cdot ${fmt.paren(p)} = 0$.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'matrices/matriz-aumentada',

  lesson: {
    intro: r`Un sistema de ecuaciones lineales se puede escribir de forma compacta con una **matriz aumentada**: una tabla con los coeficientes de cada variable y, al final, las constantes. Las **operaciones elementales de fila** transforman esa tabla sin cambiar las soluciones del sistema, y son la herramienta para resolverlo de manera ordenada.`,

    visual: {
      text: r`Observa la primera tabla: cada ecuación es una **fila** y cada variable es una **columna**, con el mismo color en la ecuación y en la matriz: los coeficientes de \azul{x} van en la primera columna, los de \rojo{y} en la segunda, los de \verde{z} en la tercera y las constantes \naranja{del lado derecho} en la última, separada por una barra. Fíjate en la segunda ecuación: como no tiene $y$, su casilla vale $0$.

La segunda tabla resume los tres movimientos permitidos con filas. La figura de la gráfica muestra por qué son permitidos: al sumar la fila 1 a la fila 2, la recta roja se convierte en la recta verde, pero las tres rectas siguen cruzándose en el mismo punto.`,
      figures: [
        {
          figure: table({
            headers: [r`Ecuación`, r`\azul{x}`, r`\rojo{y}`, r`\verde{z}`, r`\naranja{constante}`],
            rows: [
              [r`$2\azul{x} - \rojo{y} + 3\verde{z} = \naranja{7}$`, r`$\azul{2}$`, r`$\rojo{-1}$`, r`$\verde{3}$`, r`$\naranja{7}$`],
              [r`$\azul{x} + 2\verde{z} = \naranja{5}$`, r`$\azul{1}$`, r`$\rojo{0}$`, r`$\verde{2}$`, r`$\naranja{5}$`],
              [r`$-\azul{x} + 4\rojo{y} - \verde{z} = \naranja{0}$`, r`$\azul{-1}$`, r`$\rojo{4}$`, r`$\verde{-1}$`, r`$\naranja{0}$`],
            ],
            alt: `Tabla con tres ecuaciones y, a su derecha, los coeficientes de equis, ye, zeta y la constante de cada una. La segunda ecuación no tiene ye, así que su coeficiente es cero.`,
          }),
          caption: r`Cada fila es una ecuación; las columnas son \azul{x}, \rojo{y}, \verde{z} y la constante. Las filas son $(2,\,-1,\,3 \mid 7)$, $(1,\,0,\,2 \mid 5)$ y $(-1,\,4,\,-1 \mid 0)$.`,
        },
        {
          figure: table({
            headers: [r`Operación`, r`Se escribe`, r`Qué hace`],
            rows: [
              [r`Intercambiar`, r`$\naranja{F_1} \leftrightarrow \morado{F_2}$`, r`Cambia de lugar dos filas.`],
              [r`Multiplicar`, r`$\naranja{F_2} \to 3\naranja{F_2}$`, r`Multiplica toda la fila por un número distinto de cero.`],
              [r`Sumar un múltiplo`, r`$\naranja{F_2} \to \naranja{F_2} - 2\morado{F_1}$`, r`A una fila le suma un múltiplo de otra; la \morado{fila que se usa} no cambia.`],
            ],
            alt: `Tabla con las tres operaciones elementales de fila: intercambiar dos filas, multiplicar una fila por un número distinto de cero y sumar a una fila un múltiplo de otra.`,
          }),
          caption: r`Las tres operaciones elementales. La fila \naranja{naranja} es la que cambia; la fila \morado{morada} solo se usa de apoyo.`,
        },
        {
          figure: graph({
            x: [-2, 5],
            y: [-2, 6],
            equalAspect: true,
            fns: [
              { expr: '3 - x', color: 'azul', label: r`x + y = 3` },
              { expr: '2x', color: 'rojo', label: r`2x - y = 0` },
            ],
            vlines: [{ at: 1, color: 'verde', label: r`3x = 3` }],
            points: [{ x: 1, y: 2, color: 'naranja', label: r`(1, 2)` }],
            alt: `Tres rectas que se cruzan en el punto uno coma dos: una azul que baja, una roja que sube y una verde vertical en equis igual a uno.`,
          }),
          caption: r`Sumar la fila 1 a la fila 2 convierte la recta \rojo{roja} en la \verde{verde}, y las tres pasan por el punto \naranja{$(1, 2)$}: la solución no cambia.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que tienes un sistema de ecuaciones y te cansas de escribir las letras una y otra vez. La matriz aumentada es la versión abreviada: una tabla donde cada fila es una ecuación y cada columna pertenece a una variable. ' +
        'La primera columna guarda los números que acompañan a la equis, la segunda los de la ye, la tercera los de la zeta, y la última, separada por una barra, guarda los números que están después del igual. ' +
        'Cuidado con dos detalles. Si una variable no aparece en una ecuación, su casilla vale cero. Y si aparece sin número delante, su casilla vale uno. ' +
        'Con la tabla lista, puedes hacer tres movimientos permitidos: intercambiar dos filas, multiplicar una fila entera por un número distinto de cero, o sumarle a una fila un múltiplo de otra. ' +
        'Son permitidos porque no cambian las soluciones: es lo mismo que reordenar ecuaciones, escalarlas o combinarlas. ' +
        'Lo que nunca puedes hacer es multiplicar una fila por cero, porque borrarías una ecuación completa.',
      mnemonic: 'Una fila por ecuación, una columna por variable, y la barra guarda las constantes.',
      selfTalk: '¿Por qué intercambiar filas, escalarlas o sumar un múltiplo de otra no cambia las soluciones, y por qué multiplicar una fila por cero sí las puede cambiar?',
    },

    reading: {
      text: r`**Definición.** Dado un sistema de $m$ ecuaciones lineales con $n$ variables $x_1, \dots, x_n$, su **matriz aumentada** es la matriz de $m$ filas y $n + 1$ columnas cuya fila $i$ contiene los coeficientes de la ecuación $i$ seguidos de su constante:

$$\left(\begin{array}{cccc|c} a_{11} & a_{12} & \cdots & a_{1,n} & b_1 \\ \vdots & \vdots & & \vdots & \vdots \\ a_{m1} & a_{m2} & \cdots & a_{mn} & b_m \end{array}\right)$$

**Procedimiento para escribirla.**

1. Deja cada ecuación en la forma $a_1x_1 + \dots + a_nx_n = b$, con las variables en el mismo orden.
2. Escribe los coeficientes de cada ecuación como una fila y, tras la barra, la constante.
3. Si una variable no aparece, su coeficiente es $0$; si aparece sin número, es $1$ (o $-1$ si va precedida de un signo menos).

**Operaciones elementales de fila.** Son tres: intercambiar dos filas ($F_i \leftrightarrow F_j$); multiplicar una fila por una constante $c \neq 0$ ($F_i \to cF_i$); y sumar a una fila un múltiplo de otra ($F_i \to F_i + cF_j$, con $i \neq j$). Se aplican a **todas** las entradas de la fila, incluida la constante.

**Notas.**

- Dos matrices aumentadas relacionadas por operaciones elementales de fila son **equivalentes por filas** y representan sistemas con exactamente las mismas soluciones.
- Cada operación es reversible, por eso no se pierde información. Multiplicar por $c = 0$ no es reversible y no está permitido.`,
      terms: [
        { term: 'Matriz aumentada', def: r`Matriz formada por los coeficientes de un sistema lineal y una última columna con sus constantes.` },
        { term: 'Operación elemental de fila', def: r`Intercambiar dos filas, multiplicar una fila por un número distinto de cero o sumar a una fila un múltiplo de otra.` },
        { term: 'Matrices equivalentes por filas', def: r`Matrices que se obtienen una de otra mediante operaciones elementales de fila; sus sistemas tienen las mismas soluciones.` },
      ],
    },

    kinesthetic: {
      activity: r`Tienes el sistema $x + y = 3$ y $2x - y = 0$, con matriz aumentada de filas $(1, 1 \mid 3)$ y $(2, -1 \mid 0)$. Mueve el deslizador $k$: la fila 2 se reemplaza por $F_2 + kF_1$ y la recta roja es la nueva segunda ecuación. **Predice** primero qué pasará con la recta roja y con el punto donde se cruzan. Luego consigue: 1) que la recta roja quede vertical; 2) que quede horizontal; 3) la recta original ($k = 0$). Anota en cada caso la fila 2 resultante. ¿Qué observas sobre el punto de cruce cuando cambias $k$?`,
      explore: {
        params: [{ name: 'k', label: 'k', min: -3, max: 3, step: 1, value: 0 }],
        graph: graph({
          x: [-3, 6],
          y: [-3, 7],
          equalAspect: true,
          fns: [{ expr: '3 - x', color: 'azul' }],
          implicit: [{ expr: '(2 + k)*x + (k - 1)*y - 3*k', color: 'rojo' }],
          points: [{ x: 1, y: 2, color: 'naranja', label: r`(1, 2)` }],
          alt: `Una recta azul fija, equis más ye igual a tres, y una recta roja que cambia con el deslizador k pero siempre pasa por el punto uno coma dos.`,
        }),
        readouts: [
          { label: r`Coeficiente de $x$ en la fila 2`, expr: '2 + k', decimals: 0 },
          { label: r`Coeficiente de $y$ en la fila 2`, expr: 'k - 1', decimals: 0 },
          { label: r`Constante de la fila 2`, expr: '3*k', decimals: 0 },
        ],
        prompt: r`La recta \azul{azul} es la fila 1 y no cambia. La recta \rojo{roja} es $F_2 + kF_1$. ¿Qué punto nunca se mueve?`,
      },
    },

    formulas: [
      r`F_i \leftrightarrow F_j`,
      r`F_i \to cF_i \qquad (c \neq 0)`,
      r`F_i \to F_i + cF_j \qquad (i \neq j)`,
      r`\left(\begin{array}{cc|c} a_1 & b_1 & c_1 \\ a_2 & b_2 & c_2 \end{array}\right) \;\Leftrightarrow\; \begin{cases} a_1x + b_1y = c_1 \\ a_2x + b_2y = c_2 \end{cases}`,
    ],

    mistakes: [
      {
        wrong: r`$x + 2z = 5$ se escribe como la fila $(1,\, 2 \mid 5)$`,
        right: r`$x + 2z = 5$ se escribe como $(1,\, 0,\, 2 \mid 5)$`,
        why: r`Si una variable falta, su columna no desaparece: lleva un $0$. Sin ese cero, el $2$ quedaría bajo la columna de $y$ en lugar de la de $z$.`,
      },
      {
        wrong: r`$2x - y + 3z = 7$ se escribe como $(2,\, 1,\, 3 \mid 7)$`,
        right: r`$2x - y + 3z = 7$ se escribe como $(2,\, -1,\, 3 \mid 7)$`,
        why: r`El signo pertenece al coeficiente: $-y$ es $-1 \cdot y$. Lee cada término con el signo que tiene a su izquierda.`,
      },
      {
        wrong: r`Con $F_2 \to F_2 - 2F_1$ solo se modifica la primera entrada de la fila 2`,
        right: r`Se modifican todas las entradas de la fila 2, incluida la constante`,
        why: r`La operación es una combinación de ecuaciones completas. Si olvidas actualizar alguna entrada, la matriz ya no representa un sistema con las mismas soluciones.`,
      },
    ],

    realWorld: r`Los programas que resuelven redes eléctricas, balances de reacciones químicas o modelos de economía guardan sus sistemas como matrices aumentadas y los reducen con estas mismas operaciones de fila.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'matriz-a-ecuacion':
        return matrizAEcuacion(rng, level);
      case 'operacion-fila':
        return operacionFila(rng, level);
      case 'hallar-multiplo':
        return hallarMultiplo(rng, level);
      default:
        return sistemaAMatriz(rng, level);
    }
  },
});
