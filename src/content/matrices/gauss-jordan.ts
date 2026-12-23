/**
 * Eliminación de Gauss-Jordan: llevar la matriz aumentada a la forma escalonada reducida
 * y leer la solución (única, infinitas o ninguna).
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  type Mat,
  type GJResult,
  type GJStep,
  amat,
  arrowTex,
  opTex,
  gaussJordan,
  presentable,
  scrambleAdds,
  applyOp,
  sysFromMat,
  toMat,
} from './_matrices-a';

const VARIANTS = ['unica', 'infinitas', 'clasificar', 'leer-reducida'] as const;
type Variant = (typeof VARIANTS)[number];
type Kind = 'unique' | 'infinite' | 'none';

const VARS = ['x', 'y', 'z'];

/* -------------------------------------------------------------------------- */
/*  Construcción de sistemas «de atrás hacia adelante»                          */
/* -------------------------------------------------------------------------- */

interface Built {
  M: Mat; // matriz aumentada del enunciado
  T: Mat; // forma escalonada reducida objetivo
  n: number;
  f: number; // índice de la variable libre (-1 si no hay)
  kind: Kind;
  gj: GJResult;
  /** Solución única (si kind = 'unique'). */
  sol: number[];
  /** Para cada columna pivote: constante y coeficiente de la variable libre (x_c = p - a·libre). */
  piv: { col: number; p: number; a: number }[];
}

/** Matriz reducida objetivo. */
function buildT(rng: Rng, n: number, kind: Kind, f: number): { T: number[][]; sol: number[]; piv: Built['piv'] } {
  const T: number[][] = Array.from({ length: n }, () => Array.from({ length: n + 1 }, () => 0));
  const piv: Built['piv'] = [];
  let sol: number[] = [];
  if (kind === 'unique') {
    for (let i = 0; i < n; i++) T[i]![i] = 1;
    for (let t = 0; t < 100; t++) {
      sol = Array.from({ length: n }, () => rng.int(-5, 5));
      if (sol.filter((v) => v === 0).length <= 1 && sol.some((v) => v !== 0)) break;
    }
    sol.forEach((v, i) => (T[i]![n] = v));
    return { T, sol, piv };
  }
  const cols = Array.from({ length: n }, (_, i) => i).filter((i) => i !== f);
  cols.forEach((c, k) => {
    // Una fila cuyo pivote está a la derecha de la columna libre tiene 0 en esa columna.
    const a = c < f ? rng.intNZ(-3, 3) : 0;
    const p = rng.int(-6, 6);
    T[k]![c] = 1;
    T[k]![f] = a;
    T[k]![n] = p;
    piv.push({ col: c, p, a });
  });
  T[n - 1]![n] = kind === 'none' ? 1 : 0;
  return { T, sol, piv };
}

function makeSystem(rng: Rng, level: Level, kind: Kind, opts: { f?: number } = {}): Built {
  const n = level === 1 ? 2 : 3;
  const f = kind === 'unique' ? -1 : (opts.f ?? n - 1);
  const maxAbs = level === 3 ? 12 : 9;
  const opCap = n === 2 ? 5 : level === 3 ? 10 : 8;
  for (let t = 0; t < 3000; t++) {
    const { T, sol, piv } = buildT(rng, n, kind, f);
    let M = toMat(T);
    let extra = n === 2 ? rng.int(1, 2) : level === 2 ? rng.int(3, 4) : rng.int(4, 5);
    if (kind !== 'unique') {
      // La última fila (de ceros o contradictoria) se llena con múltiplos de las filas con pivote.
      for (let k = 0; k < n - 1; k++) {
        M = applyOp(M, { t: 'add', i: n - 1, j: k, k: Frac.of(rng.pick([-2, -1, 1, 2])) });
        extra--;
      }
    }
    M = scrambleAdds(rng, M, Math.max(0, extra));
    if (level === 3) {
      if (rng.bool(0.5)) {
        const i = rng.int(0, n - 1);
        const j = (i + rng.int(1, n - 1)) % n;
        M = applyOp(M, { t: 'swap', i, j });
      }
      if (rng.bool(0.7)) {
        const i = rng.int(0, n - 1);
        M = applyOp(M, { t: 'scale', i, k: Frac.of(rng.pick([2, -2, 3])) });
      }
    }
    if (!presentable(M, n, maxAbs)) continue;
    const gj = gaussJordan(M, n);
    if (gj.kind !== kind) continue;
    if (gj.maxDen > (level === 3 ? 3 : 1)) continue;
    if (gj.maxAbs > 40) continue;
    if (gj.opCount > opCap) continue;
    if (level < 3 && gj.hasSwap) continue;
    if (level === 3 && !(gj.hasSwap || gj.hasScale || gj.maxDen > 1)) continue;
    if (level === 2 && gj.opCount < 4) continue;
    if (level === 1 && kind === 'unique' && gj.opCount < 3) continue;
    // Autocomprobación: el motor llega a la forma reducida construida.
    if (kind !== 'none') {
      const T0 = toMat(T);
      if (!gj.rref.every((row, i) => row.every((v, c) => v.equals(T0[i]![c]!)))) continue;
    }
    // Autocomprobación: la solución satisface el sistema original.
    for (const row of M) {
      if (kind === 'unique') {
        const s = row.slice(0, n).reduce((acc, v, c) => acc.add(v.mul(sol[c]!)), Frac.of(0));
        if (!s.equals(row[n]!)) throw new Error('gauss-jordan: la solución no satisface el sistema');
      } else if (kind === 'infinite') {
        for (const free of [0, 2, -3]) {
          const vals = Array.from({ length: n }, () => Frac.of(0));
          vals[f] = Frac.of(free);
          for (const pv of piv) vals[pv.col] = Frac.of(pv.p - pv.a * free);
          const s = row.slice(0, n).reduce((acc, v, c) => acc.add(v.mul(vals[c]!)), Frac.of(0));
          if (!s.equals(row[n]!)) throw new Error('gauss-jordan: la familia de soluciones no satisface el sistema');
        }
      }
    }
    return { M, T: toMat(T), n, f, kind, gj, sol, piv };
  }
  throw new Error(`gauss-jordan: no se pudo construir un sistema (nivel ${level}, ${kind})`);
}

/* -------------------------------------------------------------------------- */
/*  Pasos de la solución                                                       */
/* -------------------------------------------------------------------------- */

function stepText(s: GJStep, vars: string[]): string {
  const parts: string[] = [];
  const swap = s.ops.find((o) => o.t === 'swap');
  const scale = s.ops.find((o) => o.t === 'scale');
  const adds = s.ops.filter((o) => o.t === 'add');
  if (swap && swap.t === 'swap') {
    parts.push(r`intercambia las filas ${swap.i + 1} y ${swap.j + 1} para tener un pivote cómodo en la posición (${s.row + 1}, ${s.col + 1})`);
  }
  if (scale && scale.t === 'scale') {
    const p = scale.k.inv();
    parts.push(
      p.equals(-1)
        ? r`multiplica la fila ${s.row + 1} por $-1$ para que el pivote valga $1$`
        : r`divide la fila ${s.row + 1} entre $${fmt.num(p)}$ para que el pivote valga $1$`,
    );
  }
  if (adds.length > 0) {
    parts.push(r`usa la fila ${s.row + 1} para hacer $0$ el resto de la columna ${s.col + 1}`);
  }
  const tail = s.ops.length > 1 ? ' Las operaciones se hacen en el orden en que aparecen sobre la flecha.' : '';
  return `Columna ${s.col + 1} (la de $${vars[s.col]}$): ${parts.join(' y ')}.${tail}`;
}

/** Pasos de la reducción; el primero lleva una pregunta sobre la fila que cambia. */
function reductionSteps(b: Built, vars: string[]): SolutionStep[] {
  const out: SolutionStep[] = [];
  out.push(
    step(
      r`Escribe la matriz aumentada: una fila por ecuación, una columna por variable y, tras la barra, las constantes.`,
      amat(b.M, b.n),
    ),
  );
  b.gj.steps.forEach((s, idx) => {
    let ask: { prompt: string; answer: ReturnType<typeof ans.matrix> } | undefined;
    if (idx === 0) {
      const addOp = s.ops.find((o) => o.t === 'add');
      const row = addOp ? addOp.i : s.row;
      ask = {
        // La pregunta escribe las operaciones: la verificación no muestra el texto del paso.
        prompt: r`Aplica, en orden, ${s.ops.map((o) => `$${opTex(o)}$`).join(', ')} a la matriz aumentada del sistema. ¿Cómo queda la fila ${row + 1}?`,
        answer: ans.matrix([s.after[row]!]),
      };
    }
    out.push(step(stepText(s, vars), `${arrowTex(s.ops)} ${amat(s.after, b.n)}`, ask));
  });
  return out;
}

/** Texto de una expresión «constante − coef·libre» en LaTeX y en sintaxis del motor. */
function affine(p: number, a: number, free: string): { tex: string; expr: string } {
  return {
    tex: fmt.terms([[p, ''], [-a, free]]),
    expr: ex.terms([[p, ''], [-a, free]]),
  };
}

function finalStep(b: Built, vars: string[]): SolutionStep {
  if (b.kind === 'unique') {
    return step(
      r`En cada fila queda un $1$ en la diagonal y ceros en las demás columnas: la última columna es la solución.`,
      `(${vars.join(', ')}) = (${b.sol.join(', ')})`,
    );
  }
  if (b.kind === 'infinite') {
    const free = vars[b.f]!;
    const eqs = b.piv.map((pv) => `${vars[pv.col]} = ${affine(pv.p, pv.a, free).tex}`);
    return step(
      r`La columna de $${free}$ no tiene pivote: $${free}$ es una **variable libre** (puede valer cualquier número). Despeja cada variable con pivote en su fila.`,
      r`${eqs.join(r`, \quad `)}, \quad ${free}\ \text{libre}`,
    );
  }
  const bad = b.gj.rref.find((row) => row.slice(0, b.n).every((v) => v.isZero()) && !row[b.n]!.isZero())!;
  return step(
    r`Una fila quedó con ceros en todas las columnas de variables y una constante distinta de cero: esa fila dice $0 = ${fmt.num(bad[b.n]!)}$, que es imposible. El sistema **no tiene solución**.`,
    r`0 = ${fmt.num(bad[b.n]!)}`,
  );
}

/* -------------------------------------------------------------------------- */
/*  Variantes                                                                  */
/* -------------------------------------------------------------------------- */

function unica(rng: Rng, level: Level): Problem {
  const b = makeSystem(rng, level, 'unique');
  const vars = VARS.slice(0, b.n);
  const tuple = `(${vars.join(', ')})`;
  const solution = [...reductionSteps(b, vars), finalStep(b, vars)];
  return {
    variant: 'unica',
    statement: r`Resuelve el sistema llevando su matriz aumentada a la forma escalonada reducida.

$$${sysFromMat(b.M, vars)}$$

Escribe la solución como $${tuple}$.`,
    answer: ans.tuple(b.sol),
    seconds: b.n === 2 ? 90 : level === 2 ? 150 : 200,
    hints: [
      r`Escribe la matriz aumentada y trabaja columna por columna: primero un $1$ en la posición del pivote y después ceros arriba y abajo de él.`,
      r`Para hacer cero una entrada, resta (o suma) a su fila un múltiplo de la fila del pivote. Cuando termines, cada fila dirá directamente el valor de una variable.`,
    ],
    solution,
  };
}

function infinitas(rng: Rng, level: Level): Problem {
  const f = level === 1 ? 1 : level === 2 ? 2 : rng.pick([1, 2]);
  const b = makeSystem(rng, level, 'infinite', { f });
  const vars = VARS.slice(0, b.n);
  const free = vars[f]!;
  const others = b.piv.map((pv) => vars[pv.col]!);
  const sols = b.piv.map((pv) => affine(pv.p, pv.a, free));
  const solution = [...reductionSteps(b, vars), finalStep(b, vars)];
  solution.push(
    step(
      r`Comprueba con un valor: si $${free} = 1$, las variables valen ${others.map((o, i) => `$${o} = ${b.piv[i]!.p - b.piv[i]!.a}$`).join(' y ')}; al sustituir en cualquier ecuación del enunciado se cumple.`,
    ),
  );
  const answer =
    b.piv.length === 1
      ? ans.expr(sols[0]!.expr, { vars: [free] })
      : ans.multi(others.map((o, i) => [r`$${o} =$`, ans.expr(sols[i]!.expr, { vars: [free] })] as [string, ReturnType<typeof ans.expr>]));
  return {
    variant: 'infinitas',
    statement: r`Resuelve el sistema llevando su matriz aumentada a la forma escalonada reducida.

$$${sysFromMat(b.M, vars)}$$

Toma $${free}$ como variable libre y escribe ${others.length === 1 ? `$${others[0]}$` : others.map((o) => `$${o}$`).join(' y ')} en términos de $${free}$.`,
    answer,
    seconds: b.n === 2 ? 100 : 180,
    hints: [
      r`Reduce hasta que cada columna con pivote tenga un $1$ y ceros en el resto. Una fila de ceros se puede ignorar.`,
      r`La columna que se queda sin pivote corresponde a la variable libre $${free}$. Despeja cada variable con pivote de su fila y deja la libre como parámetro.`,
    ],
    solution,
  };
}

const OPTIONS = [r`Tiene una única solución`, r`No tiene solución`, r`Tiene infinitas soluciones`];

function clasificar(rng: Rng, level: Level): Problem {
  const kind = rng.pick<Kind>(['unique', 'none', 'infinite']);
  const b = makeSystem(rng, level, kind, { f: b2f(rng, level) });
  const vars = VARS.slice(0, b.n);
  const solution = [...reductionSteps(b, vars)];
  if (kind === 'unique') {
    solution.push(
      step(
        r`Hay un pivote en cada columna de variables y ninguna fila contradictoria: la solución es **única**.`,
        `${vars.map((v, i) => `${v} = ${b.sol[i]}`).join(r`, \quad `)}`,
      ),
    );
  } else if (kind === 'infinite') {
    const free = vars[b.f]!;
    solution.push(
      step(
        r`No hay filas contradictorias, pero la columna de $${free}$ no tiene pivote: $${free}$ es libre y cada valor que le des produce una solución distinta. Hay **infinitas** soluciones.`,
      ),
    );
  } else {
    solution.push(finalStep(b, vars));
  }
  return {
    variant: 'clasificar',
    statement: r`Lleva la matriz aumentada del sistema a la forma escalonada reducida y decide cuántas soluciones tiene.

$$${sysFromMat(b.M, vars)}$$`,
    answer: ans.choice(OPTIONS, kind === 'unique' ? 0 : kind === 'none' ? 1 : 2, { fixedOrder: true }),
    seconds: b.n === 2 ? 90 : 170,
    hints: [
      r`Reduce la matriz con operaciones de fila. Después busca: ¿hay una fila de la forma $(0\ \ 0\ \ 0 \mid c)$ con $c \neq 0$? ¿Falta un pivote en alguna columna de variables?`,
      r`Fila contradictoria: sin solución. Sin contradicción y con pivote en todas las columnas de variables: solución única. Sin contradicción y con alguna columna sin pivote: infinitas soluciones.`,
    ],
    solution,
  };
}

function b2f(rng: Rng, level: Level): number {
  return level === 1 ? 1 : rng.pick([1, 2]);
}

/** Lee la solución de una matriz que ya está en forma reducida. */
function leerReducida(rng: Rng, level: Level): Problem {
  const kind: Kind = level === 1 ? rng.pick<Kind>(['unique', 'infinite']) : rng.pick<Kind>(['unique', 'infinite', 'infinite']);
  const n = level === 1 ? 2 : 3;
  const f = kind === 'unique' ? -1 : level === 3 ? rng.pick([1, 2]) : n - 1;
  const { T, sol, piv } = buildT(rng, n, kind, f);
  const vars = VARS.slice(0, n);
  const M = toMat(T);
  const mathM = amat(M, n);
  if (kind === 'unique') {
    return {
      variant: 'leer-reducida',
      statement: r`La matriz aumentada de un sistema, ya en forma escalonada reducida, es

$$${mathM}$$

Escribe la solución como $(${vars.join(', ')})$.`,
      answer: ans.tuple(sol),
      seconds: 30,
      hints: [r`Cada fila es una ecuación: lee los coeficientes (un $1$ y ceros) y la constante que está tras la barra.`],
      solution: [
        step(r`Cada fila se lee como una ecuación; como cada fila tiene un solo coeficiente distinto de cero (un $1$), esa ecuación dice cuánto vale una variable.`, mathM),
        step(
          r`Escribe cada ecuación.`,
          vars.map((v, i) => `${v} = ${sol[i]}`).join(r`, \quad `),
          { prompt: r`¿Cuánto vale $${vars[0]}$?`, answer: ans.num(sol[0]!) },
        ),
        step(r`La solución es el punto $(${sol.join(', ')})$.`),
      ],
    };
  }
  const free = vars[f]!;
  const others = piv.map((pv) => vars[pv.col]!);
  const sols = piv.map((pv) => affine(pv.p, pv.a, free));
  const answer =
    piv.length === 1
      ? ans.expr(sols[0]!.expr, { vars: [free] })
      : ans.multi(others.map((o, i) => [r`$${o} =$`, ans.expr(sols[i]!.expr, { vars: [free] })] as [string, ReturnType<typeof ans.expr>]));
  const rowEq = piv.map((pv, i) => `${fmt.terms(vars.map((v, c) => [T[i]![c]!, v] as [number, string]))} = ${fmt.num(T[i]![n]!)}`);
  return {
    variant: 'leer-reducida',
    statement: r`La matriz aumentada de un sistema, ya en forma escalonada reducida, es

$$${mathM}$$

Toma $${free}$ como variable libre y escribe ${others.map((o) => `$${o}$`).join(' y ')} en términos de $${free}$.`,
    answer,
    seconds: 60,
    hints: [
      r`Convierte cada fila no nula en una ecuación. La última fila, con puros ceros, no aporta nada.`,
      r`Despeja la variable que tiene el $1$ en cada ecuación y deja los demás términos al otro lado.`,
    ],
    solution: [
      step(r`Convierte cada fila no nula en una ecuación (la fila de ceros se omite).`, `\\begin{cases} ${rowEq.join(r` \\ `)} \\end{cases}`),
      step(
        r`La columna de $${free}$ no tiene pivote, así que $${free}$ es libre. Despeja la variable con pivote de cada ecuación pasando al otro lado el término con $${free}$ (cambia de signo).`,
        piv.map((pv, i) => `${others[i]} = ${sols[i]!.tex}`).join(r`, \quad `),
        { prompt: r`¿Cuál es el coeficiente de $${free}$ en el lado derecho de la primera ecuación despejada?`, answer: ans.num(-piv[0]!.a) },
      ),
      step(r`Esa es la solución general: cada valor de $${free}$ da una solución distinta.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'matrices/gauss-jordan',

  lesson: {
    intro: r`La **eliminación de Gauss-Jordan** resuelve un sistema lineal usando solo operaciones de fila sobre su matriz aumentada, hasta llegar a la **forma escalonada reducida**: un $1$ en cada pivote y ceros en el resto de su columna. En esa forma el sistema se lee solo: la solución aparece a simple vista, y también se nota si no existe o si hay infinitas.`,

    visual: {
      text: r`En la primera figura sigue el recorrido de la matriz aumentada de un sistema. Cada paso trabaja una columna: el \azul{pivote} se convierte en $1$ y todo lo demás en esa columna se hace $0$. Al final queda la matriz identidad a la izquierda de la barra y la \verde{solución} a la derecha.

La segunda figura muestra las tres situaciones posibles con dos ecuaciones: dos rectas que se cruzan en un punto (solución única), dos rectas paralelas distintas (ninguna solución) y dos rectas que coinciden (infinitas soluciones). En la matriz reducida eso se ve como una fila \rojo{contradictoria} $(0\ \ 0 \mid 1)$ o como una fila \naranja{de ceros}.`,
      figures: [
        {
          figure: table({
            headers: [r`Paso`, r`Matriz aumentada`, r`Operación`],
            rows: [
              [r`Inicio`, r`$\left(\begin{array}{cc|c} \azul{1} & 2 & 5 \\ 3 & 1 & 5 \end{array}\right)$`, r`El pivote de la columna 1 ya vale $1$.`],
              [r`1`, r`$\left(\begin{array}{cc|c} \azul{1} & 2 & 5 \\ \rojo{0} & -5 & -10 \end{array}\right)$`, r`$F_2 \to F_2 - 3F_1$`],
              [r`2`, r`$\left(\begin{array}{cc|c} 1 & 2 & 5 \\ 0 & \azul{1} & 2 \end{array}\right)$`, r`$F_2 \to -\frac{1}{5}F_2$`],
              [r`3`, r`$\left(\begin{array}{cc|c} 1 & \rojo{0} & \verde{1} \\ 0 & 1 & \verde{2} \end{array}\right)$`, r`$F_1 \to F_1 - 2F_2$`],
            ],
            alt: `Tabla con cuatro matrices aumentadas consecutivas. Se hace cero la entrada bajo el primer pivote, se convierte el segundo pivote en uno y se hace cero la entrada sobre él. La matriz final tiene unos en la diagonal y las soluciones uno y dos en la última columna.`,
          }),
          caption: r`El \azul{pivote} vale $1$, los \rojo{ceros} limpian su columna y, al final, la última columna es la \verde{solución}: $x = 1$, $y = 2$.`,
        },
        {
          figure: graph({
            x: [-2, 6],
            y: [-2, 6],
            equalAspect: true,
            fns: [
              { expr: '5 - 2x', color: 'azul', label: r`\text{se cruzan}` },
              { expr: 'x', color: 'verde' },
              { expr: 'x + 3', color: 'rojo', label: r`\text{paralelas}` },
            ],
            points: [{ x: 5 / 3, y: 5 / 3, color: 'naranja' }],
            alt: `Tres rectas: una azul que baja, una verde que sube con pendiente uno y una roja paralela a la verde pero más arriba. La azul cruza a la verde en un solo punto; la verde y la roja nunca se cruzan.`,
          }),
          caption: r`Las rectas \azul{azul} y \verde{verde} se cruzan en un punto (una solución). La \verde{verde} y la \rojo{roja} son paralelas (ninguna). Si dos rectas coinciden, hay infinitas soluciones.`,
        },
      ],
    },

    auditory: {
      script:
        'Resolver un sistema con Gauss-Jordan es como ordenar un salón columna por columna. ' +
        'Empiezas con la tabla de números del sistema. En la primera columna buscas un número que sirva de pivote y lo conviertes en uno, dividiendo toda su fila. ' +
        'Después usas esa fila para volver cero todos los demás números de la columna: a cada fila le restas el múltiplo justo de la fila del pivote. ' +
        'Pasas a la segunda columna y haces lo mismo, y luego a la tercera. ' +
        'Cuando terminas, a la izquierda de la barra queda una diagonal de unos con ceros alrededor, y la última columna te dice directamente cuánto vale cada variable. ' +
        'A veces el final es distinto. Si aparece una fila con puros ceros antes de la barra y un número distinto de cero después, la ecuación dice que cero es igual a ese número, y eso es imposible: no hay solución. ' +
        'Si no hay ninguna fila así y una variable se queda sin pivote, puede valer cualquier cosa, y entonces hay infinitas soluciones.',
      mnemonic: 'Un pivote por columna: lo vuelves uno y apagas el resto de la columna.',
      selfTalk: 'Explica en voz alta cómo reconoces, mirando la matriz reducida, si el sistema tiene una solución, ninguna o infinitas.',
    },

    reading: {
      text: r`**Definición.** Una matriz está en **forma escalonada reducida** si: (1) las filas formadas solo por ceros están al final; (2) el primer elemento distinto de cero de cada fila (el **pivote**) es $1$ y cada pivote está a la derecha del de la fila anterior; (3) cada pivote es el único elemento distinto de cero de su columna.

**Procedimiento (Gauss-Jordan).** Para $j = 1, 2, \dots$ en las columnas de las variables:

1. Si no hay pivote posible en la columna (todo cero desde la fila actual hacia abajo), pasa a la siguiente columna.
2. Si hace falta, intercambia filas para que el pivote quede en la fila actual.
3. Multiplica la fila del pivote por el inverso del pivote para que valga $1$.
4. Suma a cada otra fila un múltiplo de la fila del pivote para que el resto de la columna sea $0$.
5. Avanza a la fila y columna siguientes.

**Lectura de la solución.**

- Si hay un pivote en cada columna de variables y ninguna fila de la forma $(0 \cdots 0 \mid c)$ con $c \neq 0$, la solución es **única**: la última columna.
- Si alguna fila es $(0 \cdots 0 \mid c)$ con $c \neq 0$, el sistema es **inconsistente**: no tiene solución.
- Si no hay filas contradictorias y alguna columna de variable no tiene pivote, esa variable es **libre** y el sistema tiene **infinitas soluciones**: se despeja cada variable pivote en términos de las libres.

**Notas.** Las operaciones elementales no cambian el conjunto solución, así que el resultado final es equivalente al sistema original. La forma escalonada reducida de una matriz es única.`,
      terms: [
        { term: 'Pivote', def: r`Primer elemento distinto de cero de una fila; en la forma reducida vale $1$ y es el único distinto de cero en su columna.` },
        { term: 'Variable libre', def: r`Variable cuya columna no tiene pivote; puede tomar cualquier valor y las demás se expresan en términos de ella.` },
        { term: 'Sistema inconsistente', def: r`Sistema sin solución; su matriz reducida tiene una fila $(0 \cdots 0 \mid c)$ con $c \neq 0$.` },
      ],
    },

    kinesthetic: {
      activity: r`Cada sistema de dos ecuaciones es un par de rectas. Aquí la recta \azul{azul} es $x + y = 4$ y la \rojo{roja} es $ax + y = b$. Mueve $a$ y $b$ y **predice** antes de cada movimiento si las rectas se cruzarán, serán paralelas o coincidirán. Después resta la fila 1 de la fila 2 ($F_2 \to F_2 - F_1$): la nueva fila 2 es $(a - 1,\ 0 \mid b - 4)$, y los indicadores te la muestran. Busca: 1) un par $(a, b)$ con una sola solución; 2) uno sin solución; 3) uno con infinitas. ¿Qué valores de $a - 1$ y $b - 4$ tuvo cada caso?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -2, max: 4, step: 1, value: 2 },
          { name: 'b', label: 'b', min: 0, max: 8, step: 1, value: 5 },
        ],
        graph: graph({
          x: [-4, 8],
          y: [-4, 10],
          equalAspect: true,
          fns: [{ expr: '4 - x', color: 'azul' }],
          implicit: [{ expr: 'a*x + y - b', color: 'rojo' }],
          alt: `Una recta azul fija, equis más ye igual a cuatro, y una recta roja, a por equis más ye igual a be, que cambia con los deslizadores a y be.`,
        }),
        readouts: [
          { label: r`Coeficiente de $x$ en la nueva fila 2: $a - 1$`, expr: 'a - 1', decimals: 0 },
          { label: r`Constante de la nueva fila 2: $b - 4$`, expr: 'b - 4', decimals: 0 },
        ],
        prompt: r`Si $a - 1 \neq 0$ la nueva fila 2 da $x$ directamente: solución única. Si $a - 1 = 0$, todo depende de $b - 4$: ¿cero (infinitas) o distinto de cero (ninguna)?`,
      },
    },

    formulas: [
      r`\left(\begin{array}{ccc|c} 1 & 0 & 0 & p \\ 0 & 1 & 0 & q \\ 0 & 0 & 1 & s \end{array}\right) \Rightarrow x = p,\ y = q,\ z = s`,
      r`(0\ \ 0\ \ 0 \mid c),\ c \neq 0 \Rightarrow \text{sin solución}`,
      r`\text{columna sin pivote} \Rightarrow \text{variable libre (infinitas soluciones)}`,
    ],

    mistakes: [
      {
        wrong: r`Al ver la fila $(0\ \ 0\ \ 0 \mid 5)$ concluir que hay infinitas soluciones porque «salió una fila de ceros»`,
        right: r`$(0\ \ 0\ \ 0 \mid 5)$ significa $0 = 5$: el sistema no tiene solución`,
        why: r`Una fila de ceros completa, con $0$ también tras la barra, no aporta información (da pie a variables libres). Pero si la constante es distinta de cero, la ecuación es una contradicción.`,
      },
      {
        wrong: r`Con $F_2 \to F_2 - 3F_1$, restar $3$ solo a la primera entrada de la fila 2`,
        right: r`Restar $3$ veces cada entrada de la fila 1 a la entrada correspondiente de la fila 2, incluida la constante`,
        why: r`La operación afecta a toda la fila. Si te saltas una entrada, la matriz deja de representar un sistema equivalente. Calcula la fila nueva completa antes de escribirla.`,
      },
      {
        wrong: r`Hacer el pivote igual a $1$ multiplicando solo el pivote, sin tocar el resto de la fila`,
        right: r`Dividir (o multiplicar) la fila completa, constante incluida`,
        why: r`Multiplicar una fila por un número equivale a multiplicar toda la ecuación por ese número. Cambiar una sola entrada altera el sistema.`,
      },
    ],

    realWorld: r`Es el método que usan las computadoras para resolver sistemas grandes: balances de reacciones químicas, flujos de tráfico o de corriente en una red y ajustes de modelos con muchas variables.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'infinitas':
        return infinitas(rng, level);
      case 'clasificar':
        return clasificar(rng, level);
      case 'leer-reducida':
        return leerReducida(rng, level);
      default:
        return unica(rng, level);
    }
  },
});
