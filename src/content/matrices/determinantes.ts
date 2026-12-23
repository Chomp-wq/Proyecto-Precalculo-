/**
 * Determinantes 2×2 y 3×3 por cofactores.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  type FM,
  type Line,
  type Cell,
  pm,
  vm,
  toF,
  detF,
  minorF,
  cofF,
  sgn,
  detExpr,
  joinTerms,
  term,
  lineEntries,
  lineName,
  expansionTex,
  sub,
} from './_matrices-b';

const VARIANTS = ['det-2x2', 'cofactor', 'det-3x3', 'incognita'] as const;
type Variant = (typeof VARIANTS)[number];

const pc = (v: Cell): string => (typeof v === 'string' ? v : fmt.paren(v));

/* -------------------------------------------------------------------------- */
/*  Variante 1: determinante 2×2                                               */
/* -------------------------------------------------------------------------- */

function det2x2(rng: Rng, level: Level): Problem {
  let m: FM = toF([[1, 2], [3, 4]]);
  for (let t = 0; t < 300; t++) {
    if (level === 1) {
      m = toF([[rng.int(1, 6), rng.int(1, 6)], [rng.int(1, 6), rng.int(1, 6)]]);
    } else if (level === 2) {
      m = toF([[rng.int(-7, 7), rng.int(-7, 7)], [rng.int(-7, 7), rng.int(-7, 7)]]);
      if (!m.flat().some((v) => v.sign() < 0)) continue;
    } else {
      const e = (): Frac => Frac.of(rng.intNZ(-6, 6), rng.pick([1, 2, 3, 4]));
      m = [[e(), e()], [e(), e()]];
      if (m.flat().filter((v) => !v.isInt()).length < 2) continue;
    }
    if (!detF(m).isZero()) break;
  }
  const [[a, b], [c, d]] = m as [[Frac, Frac], [Frac, Frac]];
  const ad = a.mul(d);
  const bc = b.mul(c);
  const D = ad.sub(bc);
  const frac = level === 3;

  return {
    variant: 'det-2x2',
    statement: r`Calcula el determinante de $A = ${pm(m)}$.${frac ? r` Escribe el resultado como entero o como fracción simplificada.` : ''}`,
    answer: ans.frac(D),
    oracle: { kind: 'value', expr: detExpr(m), at: {} },
    seconds: frac ? 90 : 40,
    hints: [
      r`En una matriz $2 \times 2$ el determinante es (producto de la diagonal principal) $-$ (producto de la otra diagonal).`,
      r`Los productos son $${fmt.paren(a)} \cdot ${fmt.paren(d)}$ y $${fmt.paren(b)} \cdot ${fmt.paren(c)}$; cuida el signo al restar.`,
    ],
    solution: [
      step(
        r`Para una matriz $2 \times 2$, el determinante es el producto de la diagonal principal ($a_{11}$ y $a_{22}$) menos el producto de la otra diagonal ($a_{12}$ y $a_{21}$).`,
        r`\det A = ${vm(m)} = ${fmt.paren(a)} \cdot ${fmt.paren(d)} - ${fmt.paren(b)} \cdot ${fmt.paren(c)}`,
      ),
      step(
        r`Calcula cada producto por separado. Si uno es negativo, déjalo entre paréntesis para no equivocarte al restar.`,
        r`${fmt.num(ad)} - ${fmt.paren(bc)}`,
        { prompt: r`¿Cuánto vale el producto de la diagonal principal, $${fmt.paren(a)} \cdot ${fmt.paren(d)}$?`, answer: ans.frac(ad) },
      ),
      step(r`Resta.`, r`\det A = ${fmt.num(ad)} - ${fmt.paren(bc)} = ${fmt.num(D)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: un cofactor de una matriz 3×3                                  */
/* -------------------------------------------------------------------------- */

function cofactor(rng: Rng, level: Level): Problem {
  let m: FM = toF([[1, 0, 2], [1, 3, 1], [0, 1, 2]]);
  let i = 0;
  let j = 0;
  for (let t = 0; t < 300; t++) {
    const lo = level === 1 ? 0 : level === 2 ? -5 : -8;
    const hi = level === 1 ? 5 : level === 2 ? 5 : 8;
    m = toF(Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => rng.int(lo, hi))));
    i = rng.int(0, 2);
    j = rng.int(0, 2);
    // Nivel 1: posiciones con signo positivo o negativo, pero sin la fila/columna del cofactor llena de ceros.
    const minor = minorF(m, i, j);
    if (detF(minor).isZero()) continue;
    // Para ver el efecto del signo, que en nivel 2 y 3 predominen posiciones con signo «−».
    if (level >= 2 && sgn(i, j) === 1 && rng.bool(0.6)) continue;
    break;
  }
  const minor = minorF(m, i, j);
  const M = detF(minor);
  const C = cofF(m, i, j);
  const s = sgn(i, j);
  const pos = `${i + 1}${j + 1}`;

  return {
    variant: 'cofactor',
    statement: r`Sea $A = ${pm(m)}$. Calcula el cofactor $C_{${pos}}$.`,
    answer: ans.num(C.toNumber()),
    oracle: { kind: 'value', expr: `${s}*(${detExpr(minor)})`, at: {} },
    seconds: 70,
    hints: [
      r`Para el cofactor $C_{${pos}}$ elimina la fila ${i + 1} y la columna ${j + 1}; lo que queda es una matriz $2 \times 2$.`,
      r`El cofactor es $(-1)^{${i + 1}+${j + 1}}$ por el determinante de esa matriz $2 \times 2$. Observa si el exponente es par o impar.`,
    ],
    solution: [
      step(
        r`Elimina la fila ${i + 1} y la columna ${j + 1} de $A$. La matriz $2 \times 2$ que queda da el menor $M_{${pos}}$.`,
        r`M_{${pos}} = ${vm(minor)}`,
      ),
      step(
        r`Calcula el determinante del menor: producto de la diagonal principal menos producto de la otra diagonal.`,
        r`M_{${pos}} = ${fmt.paren(minor[0]![0]!)} \cdot ${fmt.paren(minor[1]![1]!)} - ${fmt.paren(minor[0]![1]!)} \cdot ${fmt.paren(minor[1]![0]!)} = ${fmt.num(M)}`,
        { prompt: r`¿Cuánto vale el menor $M_{${pos}}$?`, answer: ans.num(M.toNumber()) },
      ),
      step(
        r`Ahora el signo: como $${i + 1} + ${j + 1} = ${i + j + 2}$ es ${s === 1 ? 'par' : 'impar'}, el factor $(-1)^{${i + 1}+${j + 1}}$ vale $${s === 1 ? '+1' : '-1'}$.`,
        r`C_{${pos}} = (-1)^{${i + 1}+${j + 1}}\, M_{${pos}} = (${s === 1 ? '+1' : '-1'})\cdot ${fmt.paren(M)} = ${fmt.num(C)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: determinante 3×3 por cofactores                                */
/* -------------------------------------------------------------------------- */

function det3x3(rng: Rng, level: Level): Problem {
  const lim = level === 1 ? 3 : level === 2 ? 4 : 6;
  let m: FM = toF([[1, 2, 0], [0, 1, 3], [2, 0, 1]]);
  let line: Line = { kind: 'row', idx: 0 };
  for (let t = 0; t < 500; t++) {
    const kind = rng.pick(['row', 'col'] as const);
    const idx = rng.int(0, 2);
    line = { kind, idx };
    const zeros = level === 2 ? 1 : 2;
    const zpos = rng.pickN([0, 1, 2], zeros);
    const rows: number[][] = Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => rng.intNZ(-lim, lim)));
    for (const p of zpos) {
      if (kind === 'row') rows[idx]![p] = 0;
      else rows[p]![idx] = 0;
    }
    // Entradas fuera de la línea: algún cero ocasional en nivel 2 y 3 hace el ejercicio más natural.
    m = toF(rows);
    if (detF(m).isZero()) continue;
    if (level === 3) {
      // Que la línea elegida sea claramente la mejor: ninguna otra fila ni columna con 2 ceros.
      const others = [0, 1, 2].flatMap((k) => [
        { kind: 'row' as const, idx: k },
        { kind: 'col' as const, idx: k },
      ]).filter((l) => !(l.kind === kind && l.idx === idx));
      const bad = others.some((l) => lineEntries(m, l).filter((e) => e.a.isZero()).length >= 2);
      if (bad) continue;
    }
    break;
  }
  const exp = expansionTex(m, line);
  const D = exp.total;
  const es = lineEntries(m, line);
  const nz = es.filter((e) => !e.a.isZero());
  const firstNz = nz[0]!;
  const zeroCount = es.length - nz.length;
  const where = lineName(line);
  const free = level === 3;
  const symbolic = joinTerms(
    es.map((e) => ({ neg: false, body: `${sub(e.i, e.j)} C_{${e.i + 1}${e.j + 1}}` })),
  );

  return {
    variant: 'det-3x3',
    statement: free
      ? r`Calcula el determinante de $A = ${pm(m)}$ desarrollando por cofactores a lo largo de la fila o columna que más te convenga.`
      : r`Calcula el determinante de $A = ${pm(m)}$ desarrollando por cofactores a lo largo de la ${where}.`,
    answer: ans.num(D.toNumber()),
    oracle: { kind: 'value', expr: detExpr(m), at: {} },
    seconds: level === 1 ? 90 : 150,
    hints: [
      r`Cada término es la entrada por su cofactor. Los signos de las posiciones siguen el patrón de tablero de ajedrez: $\begin{pmatrix} + & - & + \\ - & + & - \\ + & - & + \end{pmatrix}$.`,
      zeroCount > 0
        ? r`Las entradas que valen $0$ hacen que su término se anule: no necesitas calcular ese menor.`
        : r`Calcula cada menor como un determinante $2 \times 2$.`,
    ],
    solution: [
      step(
        free
          ? r`Elige la ${where}: tiene ${zeroCount === 1 ? 'un cero' : `${zeroCount} ceros`}, y cada cero elimina un cálculo. El determinante es la suma de cada entrada de esa línea multiplicada por su cofactor.`
          : r`El determinante es la suma de cada entrada de la ${where} multiplicada por su cofactor $C_{ij} = (-1)^{i+j} M_{ij}$.`,
        r`\det A = ${symbolic}`,
      ),
      step(
        r`Sustituye. Cada cofactor es el menor (el determinante que queda al quitar la fila y la columna de esa entrada) con el signo del tablero. ${zeroCount > 0 ? 'Los términos con entrada $0$ valen $0$ y se omiten.' : ''}`,
        r`\det A = ${exp.withMinors}`,
      ),
      step(
        r`Calcula cada determinante $2 \times 2$ (diagonal principal menos la otra diagonal).`,
        r`\det A = ${exp.withValues}`,
        {
          prompt: r`¿Cuánto vale el menor $M_{${firstNz.i + 1}${firstNz.j + 1}}$ (el determinante $2 \times 2$ que queda al quitar la fila ${firstNz.i + 1} y la columna ${firstNz.j + 1})?`,
          answer: ans.num(firstNz.minorVal.toNumber()),
        },
      ),
      step(r`Multiplica y suma.`, r`\det A = ${fmt.num(D)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: hallar la incógnita para que el determinante valga D            */
/* -------------------------------------------------------------------------- */

function incognita(rng: Rng, level: Level): Problem {
  if (level === 3) {
    // |k a; b k| = D  →  k² − ab = D  →  k = ±k0
    let a = 3;
    let b = 2;
    let k0 = 4;
    let D = 10;
    for (let t = 0; t < 200; t++) {
      k0 = rng.int(2, 7);
      a = rng.intNZ(-6, 6);
      b = rng.intNZ(-6, 6);
      D = k0 * k0 - a * b;
      if (D !== 0 && Math.abs(D) <= 60 && a * b !== 0) break;
    }
    const m: Cell[][] = [['k', a], [b, 'k']];
    return {
      variant: 'incognita',
      statement: r`Halla todos los valores de $k$ para los que $${vm(m)} = ${D}$.`,
      answer: ans.set([k0, -k0], { label: 'k' }),
      oracle: { kind: 'roots', lhs: detExpr(m), rhs: `${D}`, var: 'k' },
      seconds: 120,
      hints: [
        r`Desarrolla el determinante $2 \times 2$: te queda una ecuación en $k$.`,
        r`Aísla $k^2$. Una ecuación como $k^2 = c$ con $c > 0$ tiene dos soluciones.`,
      ],
      solution: [
        step(
          r`Desarrolla el determinante: diagonal principal menos la otra diagonal.`,
          r`k \cdot k - ${fmt.paren(a)} \cdot ${fmt.paren(b)} = ${D}`,
        ),
        step(
          r`Simplifica el producto numérico y pasa el término constante al otro lado.`,
          r`k^{2} ${fmt.signed(-a * b)} = ${D} \quad\Rightarrow\quad k^{2} = ${k0 * k0}`,
          { prompt: r`¿Cuánto vale $k^2$?`, answer: ans.num(k0 * k0) },
        ),
        step(
          r`Saca raíz cuadrada en los dos lados: hay dos soluciones, una positiva y una negativa.`,
          r`k = \pm ${k0}`,
        ),
      ],
    };
  }

  // Nivel 1 y 2: k aparece una sola vez → ecuación lineal.
  const lo = level === 1 ? 1 : -6;
  const hi = level === 1 ? 5 : 6;
  let rows: number[][] = [[1, 2], [3, 4]];
  let ki = 0;
  let kj = 0;
  let k0 = 2;
  let D = 0;
  for (let t = 0; t < 300; t++) {
    rows = [
      [rng.intNZ(lo, hi), rng.intNZ(lo, hi)],
      [rng.intNZ(lo, hi), rng.intNZ(lo, hi)],
    ];
    ki = rng.int(0, 1);
    kj = rng.int(0, 1);
    k0 = level === 1 ? rng.int(1, 6) : rng.intNZ(-7, 7);
    rows[ki]![kj] = k0;
    D = detF(toF(rows)).toNumber();
    if (D !== 0 && Math.abs(D) <= 40) break;
  }
  const cells: Cell[][] = rows.map((row, i) => row.map((v, j) => (i === ki && j === kj ? 'k' : v)));
  // det(k) = c0 k + r0
  const withK = (val: number): number => {
    const t = rows.map((row) => [...row]);
    t[ki]![kj] = val;
    return detF(toF(t)).toNumber();
  };
  const r0 = withK(0);
  const c0 = withK(1) - r0;
  const rhs = D - r0;
  const [[a, b], [c, d]] = cells as [[Cell, Cell], [Cell, Cell]];

  return {
    variant: 'incognita',
    statement: r`Halla el valor de $k$ para el que $${vm(cells)} = ${D}$.`,
    answer: ans.num(k0),
    oracle: { kind: 'roots', lhs: detExpr(cells), rhs: `${D}`, var: 'k' },
    seconds: 80,
    hints: [
      r`Desarrolla el determinante $2 \times 2$ y obtendrás una ecuación lineal en $k$.`,
      r`Agrupa lo que multiplica a $k$ y pasa el término sin $k$ al otro lado.`,
    ],
    solution: [
      step(
        r`Desarrolla el determinante: diagonal principal menos la otra diagonal.`,
        r`${pc(a)} \cdot ${pc(d)} - ${pc(b)} \cdot ${pc(c)} = ${D}`,
      ),
      step(
        r`Efectúa el producto numérico: queda una ecuación lineal en $k$.`,
        r`${fmt.linear(c0, r0, 'k')} = ${D}`,
        { prompt: r`Al desarrollar $${vm(cells)} = ${D}$ queda una ecuación lineal en $k$. ¿Qué número multiplica a $k$?`, answer: ans.num(c0) },
      ),
      step(
        r`Pasa el término constante al otro lado y divide entre el coeficiente de $k$.`,
        r`${fmt.coef(c0, 'k')} = ${rhs} \quad\Rightarrow\quad k = ${k0}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'matrices/determinantes',

  lesson: {
    intro: r`El **determinante** es un número que se calcula a partir de una matriz cuadrada y resume una propiedad clave de ella. Para una matriz $2 \times 2$ se obtiene con una resta de dos productos; para una $3 \times 3$ se reduce a determinantes $2 \times 2$ mediante cofactores. Más adelante lo usarás para saber si una matriz tiene inversa, resolver sistemas y calcular áreas.`,

    visual: {
      text: r`Las dos columnas de una matriz $2 \times 2$ se pueden ver como dos flechas desde el origen. En la primera figura, la columna \azul{$(2, 1)$} es la flecha azul y la columna \rojo{$(1, 3)$} es la flecha roja; juntas forman un paralelogramo.

$$\det\begin{pmatrix} \azul{2} & \rojo{1} \\ \azul{1} & \rojo{3} \end{pmatrix} = \azul{2}\cdot\rojo{3} - \rojo{1}\cdot\azul{1} = 5$$

El número $5$ es exactamente el **área del paralelogramo**. Si cambias el orden de las flechas el signo se invierte, y si las dos flechas quedan sobre una misma recta el paralelogramo se aplana y el determinante es $0$.

La segunda figura muestra el patrón de signos de los cofactores en una matriz $3 \times 3$: un tablero de ajedrez que empieza con \verde{+} arriba a la izquierda.`,
      figures: [
        {
          figure: graph({
            x: [-1, 5],
            y: [-1, 5],
            equalAspect: true,
            segments: [
              { from: [0, 0], to: [2, 1], color: 'azul', arrow: true },
              { from: [0, 0], to: [1, 3], color: 'rojo', arrow: true },
              { from: [2, 1], to: [3, 4], color: 'rojo', dashed: true },
              { from: [1, 3], to: [3, 4], color: 'azul', dashed: true },
            ],
            points: [
              { x: 2, y: 1, color: 'azul', label: r`(2, 1)` },
              { x: 1, y: 3, color: 'rojo', label: r`(1, 3)` },
            ],
            labels: [{ x: 1.5, y: 2.1, text: r`\text{área} = 5`, color: 'morado' }],
            alt: `Paralelogramo con un vértice en el origen. Una flecha azul va de cero coma cero a dos coma uno y una flecha roja va de cero coma cero a uno coma tres. Los lados punteados completan la figura hasta el punto tres coma cuatro. Su área es cinco.`,
          }),
          caption: r`Las columnas \azul{$(2,1)$} y \rojo{$(1,3)$} forman un paralelogramo de área $2\cdot 3 - 1\cdot 1 = 5$.`,
        },
        {
          figure: table({
            headers: [r`Signo de $C_{ij}$`, r`Col. 1`, r`Col. 2`, r`Col. 3`],
            rows: [
              [r`Fila 1`, r`\verde{+}`, r`\rojo{-}`, r`\verde{+}`],
              [r`Fila 2`, r`\rojo{-}`, r`\verde{+}`, r`\rojo{-}`],
              [r`Fila 3`, r`\verde{+}`, r`\rojo{-}`, r`\verde{+}`],
            ],
            alt: `Tabla de signos de tres por tres en forma de tablero: más, menos, más en la primera fila; menos, más, menos en la segunda; más, menos, más en la tercera.`,
          }),
          caption: r`El signo de la posición $(i, j)$ es $(-1)^{i+j}$: \verde{+} si $i + j$ es par y \rojo{−} si es impar.`,
        },
      ],
    },

    auditory: {
      script:
        'El determinante es un solo número que sacamos de una matriz cuadrada. En una matriz de dos por dos es muy fácil: multiplicas los dos números de la diagonal que baja de izquierda a derecha, multiplicas los dos de la otra diagonal, y restas. Primero la principal, después la otra. ' +
        'Por ejemplo, si la matriz tiene arriba dos y tres, y abajo uno y cuatro, la diagonal principal da dos por cuatro, que es ocho; la otra da tres por uno, que es tres; y ocho menos tres es cinco. ' +
        'Para una matriz de tres por tres escoges una fila o una columna y recorres sus números uno por uno. Cada número se multiplica por el determinante pequeño que queda al tapar su fila y su columna, y los signos van alternando, como un tablero de ajedrez: más, menos, más. ' +
        'Truco: elige la fila o columna que tenga más ceros, porque cada cero te ahorra un cálculo completo. ' +
        'Y recuerda que si el determinante sale cero, la matriz no tiene inversa.',
      mnemonic: 'Dos por dos: principal menos la otra. Tres por tres: elige una línea con ceros y alterna los signos como en un tablero de ajedrez.',
      selfTalk: '¿Por qué conviene desarrollar el determinante por la fila o columna con más ceros? Explícalo con un ejemplo, y di también qué significa que el determinante sea cero.',
    },

    reading: {
      text: r`**Definición.** Para una matriz cuadrada $A$, el determinante se escribe $\det A$ o $|A|$.

- Si $A = \begin{pmatrix} a & b \\ c & d \end{pmatrix}$, entonces $\det A = ad - bc$.
- El **menor** $M_{ij}$ es el determinante de la matriz que resulta al eliminar la fila $i$ y la columna $j$ de $A$.
- El **cofactor** de la entrada $a_{ij}$ es $C_{ij} = (-1)^{i+j} M_{ij}$.
- Para una matriz $3 \times 3$, desarrollando por la fila $i$: $\det A = a_{i1}C_{i1} + a_{i2}C_{i2} + a_{i3}C_{i3}$. El resultado es el mismo si se desarrolla por cualquier otra fila o por cualquier columna.

**Procedimiento (matriz $3 \times 3$).**

1. Elige una fila o columna; conviene la que tenga más ceros.
2. Para cada entrada de esa línea, escribe su signo $(-1)^{i+j}$ (tablero de ajedrez, con $+$ en la esquina superior izquierda).
3. Calcula el menor correspondiente: un determinante $2 \times 2$.
4. Suma los productos signo $\cdot$ entrada $\cdot$ menor.

**Notas.**

- Una entrada $0$ hace que su término sea $0$: no hace falta calcular ese menor.
- Si una fila o una columna es toda de ceros, $\det A = 0$.
- Intercambiar dos filas cambia el signo del determinante.
- Una matriz cuadrada tiene inversa exactamente cuando $\det A \neq 0$.`,
      terms: [
        { term: 'Determinante', def: r`Número asociado a una matriz cuadrada; en $2 \times 2$ vale $ad - bc$.` },
        { term: 'Menor', def: r`$M_{ij}$: determinante de la matriz que queda al eliminar la fila $i$ y la columna $j$.` },
        { term: 'Cofactor', def: r`$C_{ij} = (-1)^{i+j} M_{ij}$: el menor con el signo del tablero de ajedrez.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve los deslizadores $a$ y $b$: son los números de la matriz $\begin{pmatrix} a & 1 \\ 1 & b \end{pmatrix}$, y sus columnas dibujan un paralelogramo. Antes de mover, **predice** el valor del determinante $ab - 1$. Luego: 1) busca valores de $a$ y $b$ que den determinante positivo; 2) busca valores que lo hagan negativo; 3) busca valores que lo hagan $0$. ¿Qué le pasa al paralelogramo cuando el determinante es $0$? Después, en papel, inventa una matriz $3 \times 3$ con dos ceros en una fila y calcula su determinante desarrollando por esa fila.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -3, max: 4, step: 0.5, value: 2 },
          { name: 'b', label: 'b', min: -3, max: 3, step: 0.5, value: 3 },
        ],
        graph: graph({
          x: [-5, 6],
          y: [-5, 5],
          equalAspect: true,
          segments: [
            { from: [0, 0], to: ['a', 1], color: 'azul', arrow: true },
            { from: [0, 0], to: [1, 'b'], color: 'rojo', arrow: true },
            { from: ['a', 1], to: ['a + 1', '1 + b'], color: 'rojo', dashed: true },
            { from: [1, 'b'], to: ['a + 1', '1 + b'], color: 'azul', dashed: true },
          ],
          points: [
            { x: 'a', y: 1, color: 'azul' },
            { x: 1, y: 'b', color: 'rojo' },
          ],
          alt: `Paralelogramo formado por una flecha azul hacia el punto a coma uno y una flecha roja hacia el punto uno coma b. Cambia de forma al mover los deslizadores.`,
        }),
        readouts: [{ label: r`Determinante $ab - 1$`, expr: 'a*b - 1', decimals: 2 }],
        prompt: r`Mueve $a$ y $b$ para que el determinante sea $0$ y observa qué le pasa al paralelogramo. ¿Y si lo haces negativo?`,
      },
    },

    formulas: [
      r`\det\begin{pmatrix} a & b \\ c & d \end{pmatrix} = ad - bc`,
      r`C_{ij} = (-1)^{i+j} M_{ij}`,
      r`\det A = a_{i1}C_{i1} + a_{i2}C_{i2} + a_{i3}C_{i3}`,
    ],

    mistakes: [
      {
        wrong: r`$\begin{vmatrix} 2 & 3 \\ 1 & 4 \end{vmatrix} = 2\cdot 3 - 1\cdot 4 = 2$`,
        right: r`$\begin{vmatrix} 2 & 3 \\ 1 & 4 \end{vmatrix} = 2\cdot 4 - 3\cdot 1 = 5$`,
        why: r`Se multiplicaron las entradas de la misma fila en vez de las diagonales. Resta (diagonal principal) $-$ (otra diagonal): $a_{11}a_{22} - a_{12}a_{21}$.`,
      },
      {
        wrong: r`$C_{12} = M_{12}$`,
        right: r`$C_{12} = (-1)^{1+2} M_{12} = -M_{12}$`,
        why: r`Se olvidó el signo del tablero de ajedrez. Las posiciones con $i + j$ impar cambian el signo del menor.`,
      },
      {
        wrong: r`$\begin{vmatrix} 3 & -1 \\ 2 & 5 \end{vmatrix} = 15 - 2 = 13$`,
        right: r`$\begin{vmatrix} 3 & -1 \\ 2 & 5 \end{vmatrix} = 15 - (-2) = 17$`,
        why: r`Se perdió el signo de $-1$: el segundo producto es $(-1)\cdot 2 = -2$, y restar un número negativo suma. Calcula cada producto con su signo y ponlo entre paréntesis antes de restar.`,
      },
    ],

    realWorld: r`Los determinantes dan áreas y volúmenes en geometría, deciden si un sistema de ecuaciones tiene solución única y aparecen en gráficos por computadora para saber si una transformación aplasta una figura.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['det-2x2', 'cofactor', 'det-3x3', 'incognita'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'cofactor':
        return cofactor(rng, level);
      case 'det-3x3':
        return det3x3(rng, level);
      case 'incognita':
        return incognita(rng, level);
      default:
        return det2x2(rng, level);
    }
  },
});
