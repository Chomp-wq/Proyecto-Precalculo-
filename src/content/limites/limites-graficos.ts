/**
 * Límites a partir de la gráfica: límite, límites laterales y valor de la función en un punto.
 * Las figuras se construyen con los mismos datos que las respuestas.
 */
import { defineTopic, r, ans, step, fmt, graph, Poly } from '@/content/kit';
import type { GraphSpec, Level, Problem, Rng, SimpleAnswer, SolutionStep } from '@/core/types';
import { branch, f, limTex, pieceExpr, DNE_NOTE } from './_limites-a';

const VARIANTS = ['limite-valor', 'laterales', 'asintota', 'donde-existe'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Escena: una función por tramos con algo especial en x = a                  */
/* -------------------------------------------------------------------------- */

type Kind = 'cont' | 'hole' | 'desp' | 'undef' | 'izq' | 'der' | 'otro';

interface Scene {
  a: number;
  L1: number;
  L2: number;
  kind: Kind;
  fa: number | null;
  P1: Poly;
  P2: Poly;
}

const inBounds = (P: Poly, from: number, to: number): boolean => {
  for (let i = 0; i <= 12; i++) {
    const y = P.evalNum(from + ((to - from) * i) / 12);
    if (Math.abs(y) > 5.5) return false;
  }
  return true;
};

function makeScene(rng: Rng, level: Level): Scene {
  for (let i = 0; i < 300; i++) {
    const a = rng.int(-3, 3);
    const exists = rng.bool(level === 1 ? 0.65 : 0.5);
    const L1 = rng.int(-3, 3);
    const L2 = exists ? L1 : L1 + rng.pick([-4, -3, -2, 2, 3, 4]);
    if (Math.abs(L2) > 4) continue;
    const slopes = level === 1 ? [f(0), f(1), f(-1)] : [f(0), f(1), f(-1), f(1, 2), f(-1, 2)];
    const curvs = level === 3 ? [f(0), f(1, 4), f(-1, 4), f(1, 2), f(-1, 2)] : [f(0)];
    const P1 = branch(L1, a, rng.pick(slopes), rng.pick(curvs));
    const P2 = branch(L2, a, rng.pick(slopes), rng.pick(curvs));
    if (!inBounds(P1, a - 3, a) || !inBounds(P2, a, a + 3)) continue;
    const kind: Kind = exists
      ? rng.pick<Kind>(level === 1 ? ['cont', 'hole', 'desp'] : ['cont', 'hole', 'desp', 'hole'])
      : rng.pick<Kind>(level === 1 ? ['undef', 'izq', 'der'] : ['undef', 'izq', 'der', 'otro']);
    let fa: number | null = null;
    if (kind === 'cont' || kind === 'izq') fa = L1;
    else if (kind === 'der') fa = L2;
    else if (kind === 'desp' || kind === 'otro') {
      const cands = [-4, -3, -2, -1, 0, 1, 2, 3, 4].filter((v) => Math.abs(v - L1) >= 2 && Math.abs(v - L2) >= 2);
      if (cands.length === 0) continue;
      fa = rng.pick(cands);
    }
    return { a, L1, L2, kind, fa, P1, P2 };
  }
  throw new Error('limites-graficos: no se pudo generar la escena');
}

function sceneGraph(s: Scene): GraphSpec {
  const { a, L1, L2, fa } = s;
  const pts: NonNullable<GraphSpec['points']> = [];
  const filledLeft = fa !== null && fa === L1;
  const filledRight = fa !== null && fa === L2;
  if (L1 === L2) {
    if (filledLeft) pts.push({ x: a, y: L1, color: 'azul' });
    else pts.push({ x: a, y: L1, color: 'azul', open: true });
  } else {
    pts.push({ x: a, y: L1, color: 'azul', open: !filledLeft });
    pts.push({ x: a, y: L2, color: 'azul', open: !filledRight });
  }
  if (fa !== null && !filledLeft && !filledRight) pts.push({ x: a, y: fa, color: 'azul' });
  const where: Record<Kind, string> = {
    cont: 'un punto relleno donde los tramos se unen',
    hole: 'un hueco (punto abierto) donde los tramos se encuentran',
    desp: 'un hueco y, aparte, un punto relleno en otra altura',
    undef: 'dos huecos (puntos abiertos) en alturas distintas',
    izq: 'un salto: un punto relleno y un hueco en alturas distintas',
    der: 'un salto: un punto relleno y un hueco en alturas distintas',
    otro: 'un salto con dos huecos y un punto relleno en una tercera altura',
  };
  return graph({
    x: [-6, 6],
    y: [-6, 6],
    equalAspect: true,
    grid: true,
    fns: [
      { expr: s.P1.toExpr(), color: 'azul', domain: [a - 3, a] },
      { expr: s.P2.toExpr(), color: 'azul', domain: [a, a + 3] },
    ],
    points: pts,
    alt: `Gráfica azul de una función formada por un tramo a la izquierda y otro a la derecha de x igual a ${a}. En ese valor hay ${where[s.kind]}.`,
  });
}

const sideTex = (a: number, side: '-' | '+' | ''): string => limTex('x', a, 'f(x)', side);

/** Texto sobre cómo termina un tramo (punto abierto o relleno). */
const endText = (open: boolean): string =>
  open
    ? r`El tramo termina en un punto abierto: la curva llega a esa altura aunque no toque ese punto.`
    : r`El tramo termina en un punto relleno.`;

function faStep(s: Scene): SolutionStep {
  const { a, fa } = s;
  return step(
    fa === null
      ? r`Para $f(${a})$ busca un punto **relleno** sobre $x = ${a}$. No hay ninguno, así que la función no está definida ahí y se escribe **dne**.`
      : r`Para $f(${a})$ busca el punto **relleno** sobre $x = ${a}$: está a la altura $${fa}$. No tiene por qué coincidir con el límite.`,
    fa === null ? r`f(${a})\ \text{no está definida}` : r`f(${a}) = ${fa}`,
  );
}

/* -------------------------------------------------------------------------- */
/*  Variantes 1 y 2: límite y valor / límites laterales                        */
/* -------------------------------------------------------------------------- */

function leerEscena(rng: Rng, level: Level, laterales: boolean): Problem {
  const s = makeScene(rng, level);
  const { a, L1, L2, fa } = s;
  const exists = L1 === L2;
  const leftOpen = !(fa !== null && fa === L1);
  const rightOpen = !(fa !== null && fa === L2);
  const limAnswer: SimpleAnswer = exists ? ans.num(L1) : ans.special('dne');
  const full = pieceExpr(s.P1.toExpr(), s.P2.toExpr(), a);

  const leftStep = step(
    r`Ubica $x = ${a}$ y sigue la curva desde la **izquierda**, acercándote a ese valor. ¿A qué altura llegas? ${endText(leftOpen)}`,
    r`${sideTex(a, '-')} = ${L1}`,
    { prompt: r`¿A qué altura llega la curva por la izquierda de $x = ${a}$?`, answer: ans.num(L1) },
  );
  const rightStep = step(
    r`Ahora sigue la curva desde la **derecha**. ${endText(rightOpen)}`,
    r`${sideTex(a, '+')} = ${L2}`,
    { prompt: r`¿A qué altura llega la curva por la derecha de $x = ${a}$?`, answer: ans.num(L2) },
  );
  const compareStep = step(
    exists
      ? r`Los dos tramos llegan a la misma altura, $${L1}$, así que el límite existe y vale $${L1}$. No importa lo que ocurra en el punto $x = ${a}$.`
      : r`Los tramos llegan a alturas distintas ($${L1} \neq ${L2}$), así que el límite no existe.`,
    exists ? r`${sideTex(a, '')} = ${L1}` : r`${sideTex(a, '')}\ \text{no existe}`,
  );

  if (laterales) {
    return {
      variant: 'laterales',
      statement: r`La gráfica muestra una función $f$. Halla los límites laterales y el límite en $x = ${a}$. ${DNE_NOTE}`,
      figure: sceneGraph(s),
      answer: ans.multi([
        [r`$${sideTex(a, '-')} =$`, ans.num(L1)],
        [r`$${sideTex(a, '+')} =$`, ans.num(L2)],
        [r`$${sideTex(a, '')} =$`, limAnswer],
      ]),
      oracle: [
        { kind: 'limit', f: s.P1.toExpr(), at: a, side: 'left', part: 0 },
        { kind: 'limit', f: s.P2.toExpr(), at: a, side: 'right', part: 1 },
        { kind: 'limit', f: full, at: a, part: 2 },
      ],
      seconds: 50,
      hints: [
        r`Para el límite por la izquierda, recorre la curva con el dedo desde la izquierda hasta $x = ${a}$ y lee la altura a la que llegas. Haz lo mismo desde la derecha.`,
        r`El límite en $x = ${a}$ existe solo si los dos límites laterales son iguales.`,
      ],
      solution: [leftStep, rightStep, compareStep],
    };
  }

  return {
    variant: 'limite-valor',
    statement: r`La gráfica muestra una función $f$. Halla el límite y el valor de la función en $x = ${a}$. Si algo no existe o no está definido, escribe **dne**.`,
    figure: sceneGraph(s),
    answer: ans.multi([
      [r`$${sideTex(a, '')} =$`, limAnswer],
      [r`$f(${a}) =$`, fa === null ? ans.special('dne') : ans.num(fa)],
    ]),
    oracle: [{ kind: 'limit', f: full, at: a, part: 0 }],
    seconds: 55,
    hints: [
      r`El límite se lee en las alturas a las que **llega** la curva desde cada lado, no en el punto que esté marcado en $x = ${a}$.`,
      r`El valor $f(${a})$ sí se lee en el punto **relleno** de $x = ${a}$ (si lo hay).`,
    ],
    solution: [leftStep, rightStep, compareStep, faStep(s)],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: asíntota vertical                                              */
/* -------------------------------------------------------------------------- */

function asintota(rng: Rng, level: Level): Problem {
  const a = rng.int(-2, 2);
  const k = rng.pick([1, 2]) * rng.sign();
  const c = level === 3 ? rng.intNZ(-2, 2) : 0;
  const types: ('par' | 'lado' | 'ambos')[] = level === 1 ? ['par'] : level === 2 ? ['par', 'lado'] : ['par', 'lado', 'ambos'];
  const type = rng.pick(types);
  // 'par': k/(x-a)^2 (mismo lado a ambos lados); 'lado' y 'ambos': k/(x-a) (lados opuestos).
  const even = type === 'par';
  const body = even ? `${k}/(x - (${a}))^2` : `${k}/(x - (${a}))`;
  const expr = c === 0 ? body : `${body} + (${c})`;
  const side = rng.pick(['-', '+'] as const);
  const spec: SimpleAnswer = (() => {
    if (type === 'ambos') return ans.special('dne');
    if (type === 'par') return ans.special(k > 0 ? 'inf' : '-inf');
    const pos = side === '+' ? k > 0 : k < 0; // k/(x-a): por la derecha tiene el signo de k, por la izquierda el opuesto
    return ans.special(pos ? 'inf' : '-inf');
  })();
  const lsign = even ? k > 0 : k < 0; // dirección por la izquierda
  const rsign = k > 0; // dirección por la derecha
  const dir = (up: boolean): string => (up ? 'sube sin cota' : 'baja sin cota');
  const word = (up: boolean): string => (up ? 'inf' : '-inf');
  const lim = type === 'lado' ? sideTex(a, side) : sideTex(a, '');
  const g = graph({
    x: [-6, 6],
    y: [-6, 6],
    equalAspect: true,
    grid: true,
    fns: [
      { expr, color: 'azul', domain: [-6, a - 0.05] },
      { expr, color: 'azul', domain: [a + 0.05, 6] },
    ],
    vlines: [{ at: a, color: 'rojo', dashed: true }],
    alt: even
      ? `Gráfica azul con una asíntota vertical punteada en x igual a ${a}. A los dos lados de la asíntota la curva se va hacia el mismo extremo, ${k > 0 ? 'hacia arriba' : 'hacia abajo'}.`
      : `Gráfica azul con una asíntota vertical punteada en x igual a ${a}. A un lado de la asíntota la curva se va hacia arriba y al otro lado hacia abajo.`,
  });
  return {
    variant: 'asintota',
    statement: r`La gráfica de $f$ tiene una asíntota vertical (línea punteada) en $x = ${a}$. Halla $${lim}$. Escribe **inf** si la gráfica sube sin cota, **-inf** si baja sin cota, y **dne** si el límite no existe.`,
    figure: g,
    answer: spec,
    oracle: {
      kind: 'limit',
      f: expr,
      at: a,
      ...(type === 'lado' ? { side: side === '+' ? ('right' as const) : ('left' as const) } : {}),
    },
    seconds: 45,
    hints: [
      r`Acércate a la línea punteada por la izquierda y luego por la derecha. ¿La curva sube o baja sin detenerse?`,
      r`Si los dos lados se van hacia el mismo extremo, el límite es **inf** o **-inf**; si uno sube y el otro baja, no existe.`,
    ],
    solution: [
      step(
        r`Por la **izquierda** de $x = ${a}$, la curva ${dir(lsign)}.`,
        r`${sideTex(a, '-')} = ${lsign ? r`\infty` : r`-\infty`}`,
        { prompt: r`¿Qué escribirías para el límite por la izquierda (inf o -inf)?`, answer: ans.special(lsign ? 'inf' : '-inf') },
      ),
      step(
        r`Por la **derecha** de $x = ${a}$, la curva ${dir(rsign)}.`,
        r`${sideTex(a, '+')} = ${rsign ? r`\infty` : r`-\infty`}`,
        { prompt: r`¿Qué escribirías para el límite por la derecha (inf o -inf)?`, answer: ans.special(rsign ? 'inf' : '-inf') },
      ),
      step(
        type === 'ambos'
          ? r`Un lado sube y el otro baja: no se acercan al mismo extremo, así que el límite no existe.`
          : type === 'par'
            ? r`Los dos lados van al mismo extremo, así que el límite es ${word(lsign) === 'inf' ? r`$\infty$` : r`$-\infty$`}: los valores ${lsign ? 'crecen' : 'decrecen'} sin cota. (Se escribe así para describir ese comportamiento; no es un número real.)`
            : r`Se pide solo el límite por la ${side === '+' ? 'derecha' : 'izquierda'}: es ${(side === '+' ? rsign : lsign) ? r`$\infty$` : r`$-\infty$`}.`,
        type === 'ambos' ? r`${lim}\ \text{no existe}` : r`${lim} = ${(side === '+' && type === 'lado' ? rsign : lsign) ? r`\infty` : r`-\infty`}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: ¿en cuáles valores existe el límite?                           */
/* -------------------------------------------------------------------------- */

type Beh = 'hueco' | 'salto' | 'cont' | 'desp';

function dondeExiste(rng: Rng, level: Level): Problem {
  const n = level === 3 ? 4 : 3;
  for (let attempt = 0; attempt < 300; attempt++) {
    // Posiciones separadas 2 o 3 unidades.
    const gaps = Array.from({ length: n - 1 }, () => rng.pick([2, 3]));
    const span = gaps.reduce((u, v) => u + v, 0);
    const p0 = rng.int(-5, 5 - span);
    const xs = [p0];
    gaps.forEach((gp) => xs.push(xs[xs.length - 1] + gp));
    const behs: Beh[] = Array.from({ length: n }, () => rng.pick<Beh>(['hueco', 'salto', 'cont', 'desp']));
    const jumps = behs.filter((b) => b === 'salto').length;
    if (jumps === 0 || jumps === n) continue;
    const L: number[] = [];
    const R: number[] = [];
    for (let i = 0; i < n; i++) {
      const l = rng.int(-3, 3);
      L.push(l);
      R.push(behs[i] === 'salto' ? l + rng.pick([-4, -3, -2, 2, 3, 4]) : l);
    }
    if (R.some((v) => Math.abs(v) > 4)) continue;
    // Tramos: exterior izquierdo, interiores y exterior derecho.
    const lenL = xs[0] + 6;
    const lenR = 6 - xs[n - 1];
    const sL = rng.pick([f(0), f(1, 2), f(-1, 2)]);
    const sR = rng.pick([f(0), f(1, 2), f(-1, 2)]);
    const fns: NonNullable<GraphSpec['fns']> = [];
    const polys: { P: Poly; from: number; to: number }[] = [];
    polys.push({ P: branch(L[0], xs[0], sL), from: -6, to: xs[0] });
    for (let i = 0; i < n - 1; i++) {
      const d = xs[i + 1] - xs[i];
      polys.push({ P: branch(R[i], xs[i], f(L[i + 1] - R[i], d)), from: xs[i], to: xs[i + 1] });
    }
    polys.push({ P: branch(R[n - 1], xs[n - 1], sR), from: xs[n - 1], to: 6 });
    void lenL;
    void lenR;
    if (polys.some((q) => !inBounds(q.P, q.from, q.to))) continue;
    for (const q of polys) fns.push({ expr: q.P.toExpr(), color: 'azul', domain: [q.from, q.to] });

    const pts: NonNullable<GraphSpec['points']> = [];
    const faList: (number | null)[] = [];
    for (let i = 0; i < n; i++) {
      const b = behs[i];
      let fa: number | null = null;
      if (b === 'cont') fa = L[i];
      else if (b === 'desp') {
        const cands = [-4, -3, -2, -1, 0, 1, 2, 3, 4].filter((v) => Math.abs(v - L[i]) >= 2);
        fa = rng.pick(cands);
      } else if (b === 'salto') {
        fa = rng.pick<number | null>([null, L[i], R[i]]);
      }
      faList.push(fa);
      if (L[i] === R[i]) {
        pts.push({ x: xs[i], y: L[i], color: 'azul', open: b !== 'cont' });
      } else {
        pts.push({ x: xs[i], y: L[i], color: 'azul', open: fa !== L[i] });
        pts.push({ x: xs[i], y: R[i], color: 'azul', open: fa !== R[i] });
      }
      if (b === 'desp' && fa !== null) pts.push({ x: xs[i], y: fa, color: 'azul' });
    }
    const correct = behs.map((b, i) => (b === 'salto' ? -1 : i)).filter((i) => i >= 0);
    const options = xs.map((x) => r`$x = ${x}$`);

    return {
      variant: 'donde-existe',
      statement: r`La gráfica muestra una función $f$. ¿En cuáles de los siguientes valores de $x$ existe el límite $\lim_{x \to c} f(x)$? Selecciona todos los que apliquen.`,
      figure: graph({
        x: [-6, 6],
        y: [-6, 6],
        equalAspect: true,
        grid: true,
        fns,
        points: pts,
        alt: `Gráfica azul de una función por tramos con ${n} lugares especiales, en x igual a ${xs.join(', ')}. En unos los tramos se unen, con hueco o sin él, y en otros hay un salto.`,
      }),
      answer: ans.multichoice(options, correct),
      seconds: 60,
      hints: [
        r`En cada valor de $x$ compara la altura a la que llega la curva por la izquierda con la altura a la que llega por la derecha.`,
        r`Un hueco o un punto aparte no impiden que exista el límite; un salto sí.`,
      ],
      solution: xs.map((x, i) => {
        const same = L[i] === R[i];
        return step(
          same
            ? r`En $x = ${x}$ la curva llega a la altura $${L[i]}$ por los dos lados: el límite existe${faList[i] === null ? ' (aunque haya un hueco)' : faList[i] !== L[i] ? ' (aunque la función valga otra cosa en ese punto)' : ''}.`
            : r`En $x = ${x}$ la curva llega a la altura $${L[i]}$ por la izquierda y a la altura $${R[i]}$ por la derecha: hay un salto y el límite no existe.`,
          same ? r`\lim_{x \to ${x}} f(x) = ${L[i]}` : r`${L[i]} \neq ${R[i]}`,
          { prompt: r`¿Existe el límite en $x = ${x}$?`, answer: ans.trueFalse(same) },
        );
      }),
    };
  }
  throw new Error('limites-graficos: no se pudo generar donde-existe');
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'limites/limites-graficos',

  lesson: {
    intro: r`En una gráfica puedes **ver** un límite: para conocer $\lim_{x \to a} f(x)$ te acercas a $x = a$ siguiendo la curva, primero desde la izquierda y luego desde la derecha, y lees la altura a la que llegas. Cuenta la altura a la que **llega** la curva, no si en $x = a$ hay un punto. Así se distinguen tres cosas que suelen confundirse: el límite por la izquierda, el límite por la derecha y el valor $f(a)$.`,

    visual: {
      text: r`En la primera gráfica, el tramo \naranja{naranja} llega por la izquierda a la altura \naranja{3} y el tramo \verde{verde} llega por la derecha también a \verde{3}: los dos coinciden, así que el límite en $x = 2$ existe y vale $3$. El punto \rojo{rojo} (relleno) está en la altura $1$: es el valor $f(2)$, que no tiene que ver con el límite. El círculo vacío es un **hueco**: la curva llega ahí pero no lo toca.

En la segunda gráfica los tramos llegan a alturas distintas: \naranja{1} por la izquierda y \verde{4} por la derecha. Hay un **salto** y el límite no existe. En la tercera, la curva se dispara hacia arriba junto a la línea punteada: ahí el límite es $\infty$.`,
      figures: [
        {
          figure: graph({
            x: [-2, 6],
            y: [-1, 6],
            equalAspect: true,
            grid: true,
            fns: [
              { expr: '3 + (x - 2)', color: 'naranja', domain: [-1, 2] },
              { expr: '3 - (x - 2)/2', color: 'verde', domain: [2, 5] },
            ],
            points: [
              { x: 2, y: 3, color: 'azul', open: true },
              { x: 2, y: 1, color: 'rojo' },
            ],
            alt: `Dos tramos, uno naranja a la izquierda y otro verde a la derecha de x igual a dos, que llegan a la misma altura, tres, con un hueco; aparte hay un punto rojo relleno en la altura uno.`,
          }),
          caption: r`$\lim_{x \to 2^{-}} f(x) = \naranja{3}$ y $\lim_{x \to 2^{+}} f(x) = \verde{3}$, así que $\lim_{x \to 2} f(x) = 3$. Pero $f(2) = \rojo{1}$.`,
        },
        {
          figure: graph({
            x: [-2, 6],
            y: [-1, 6],
            equalAspect: true,
            grid: true,
            fns: [
              { expr: '1 + (x - 2)/2', color: 'naranja', domain: [-1, 2] },
              { expr: '4 + (x - 2)/2', color: 'verde', domain: [2, 5] },
            ],
            points: [
              { x: 2, y: 1, color: 'azul', open: true },
              { x: 2, y: 4, color: 'rojo' },
            ],
            alt: `Un tramo naranja a la izquierda que termina en un hueco en la altura uno, y un tramo verde a la derecha que empieza en un punto relleno rojo en la altura cuatro. La gráfica da un salto en x igual a dos.`,
          }),
          caption: r`$\lim_{x \to 2^{-}} f(x) = \naranja{1}$ y $\lim_{x \to 2^{+}} f(x) = \verde{4}$. Son distintos: $\lim_{x \to 2} f(x)$ no existe.`,
        },
        {
          figure: graph({
            x: [-2, 6],
            y: [-1, 6],
            equalAspect: true,
            grid: true,
            fns: [
              { expr: '1/(x - 2)^2', color: 'azul', domain: [-2, 1.8] },
              { expr: '1/(x - 2)^2', color: 'azul', domain: [2.2, 6] },
            ],
            vlines: [{ at: 2, color: 'rojo', dashed: true }],
            alt: `Curva azul con una asíntota vertical punteada roja en x igual a dos. A ambos lados de la asíntota la curva sube sin cota.`,
          }),
          caption: r`Junto a la \rojo{asíntota} la gráfica sube sin parar por ambos lados: $\lim_{x \to 2} f(x) = \infty$ (no es un número, la gráfica diverge).`,
        },
      ],
    },

    auditory: {
      script:
        'Para leer un límite en una gráfica, imagina que recorres la curva con el dedo. Primero ponte lejos, a la izquierda de la zona que te interesa, y avanza hacia ella. Fíjate en la altura a la que vas llegando. Esa altura es el límite por la izquierda. ' +
        'Después repite desde la derecha, avanzando hacia el mismo lugar. Esa altura es el límite por la derecha. ' +
        'Si las dos alturas son iguales, ese es el límite. Si son distintas, hay un salto y el límite no existe. ' +
        'Presta atención a un detalle: el círculo vacío significa que la curva llega hasta ahí pero no toca ese punto, y no impide que exista el límite. ' +
        'Además, el valor de la función es otra pregunta. Se lee en el punto relleno, si lo hay. Puede ser distinto del límite, o no existir. ' +
        'Y si la curva se dispara hacia arriba junto a una línea punteada, decimos que el límite es infinito.',
      mnemonic: 'Recorre la curva con el dedo por los dos lados: el límite es la altura a la que llegas, no el punto donde estás parado.',
      selfTalk: 'Explica cómo distinguirías, mirando una gráfica, entre el límite en un punto y el valor de la función en ese mismo punto.',
    },

    reading: {
      text: r`**Definición.** El límite por la izquierda, $\lim_{x \to a^{-}} f(x) = L$, es la altura a la que se acerca la gráfica cuando $x \to a$ con $x < a$. El límite por la derecha, $\lim_{x \to a^{+}} f(x) = L$, es análogo con $x > a$. El límite $\lim_{x \to a} f(x)$ existe si y solo si ambos límites laterales existen y son iguales:

$$\lim_{x \to a} f(x) = L \iff \lim_{x \to a^{-}} f(x) = L \ \text{ y } \ \lim_{x \to a^{+}} f(x) = L .$$

**Procedimiento para leer una gráfica en $x = a$.**

1. Localiza $x = a$ en el eje horizontal.
2. Sigue la curva desde la izquierda y lee la altura a la que llega: es $\lim_{x \to a^{-}} f(x)$.
3. Sigue la curva desde la derecha y lee la altura a la que llega: es $\lim_{x \to a^{+}} f(x)$.
4. Compara. Si coinciden, ese es el límite; si no, el límite no existe.
5. Para $f(a)$, busca el punto **relleno** sobre $x = a$. Si no hay ninguno, $f(a)$ no está definida.

**Notas.**

- Un círculo vacío indica que la curva llega a esa altura sin tocar el punto; uno relleno indica que el punto pertenece a la gráfica.
- El límite y $f(a)$ son independientes: pueden ser iguales, distintos, o $f(a)$ puede no existir. Si coinciden, se dice que la función es continua en $a$.
- Si la gráfica sube (o baja) sin cota al acercarse a $a$, se escribe $\lim_{x \to a} f(x) = \infty$ (o $-\infty$). Esto describe un comportamiento, no es un número real.`,
      terms: [
        { term: 'Límite lateral', def: r`Altura a la que se acerca la gráfica cuando $x$ se aproxima a $a$ solo por la izquierda ($a^{-}$) o solo por la derecha ($a^{+}$).` },
        { term: 'Salto', def: r`Punto donde los límites laterales existen pero son distintos; el límite no existe.` },
        { term: 'Hueco', def: r`Punto abierto de la gráfica: la curva llega a esa altura pero la función no vale eso ahí.` },
      ],
    },

    kinesthetic: {
      activity: r`Usa la exploración: el tramo \naranja{izquierdo} llega a la altura $p$, el tramo \verde{derecho} llega a la altura $q$, y el punto \rojo{rojo} marca $f(2) = v$. **1)** Antes de mover nada, predice: ¿qué debe cumplirse para que el límite en $x = 2$ exista? Comprueba tu predicción. **2)** Deja $p = 2$ y mueve $q$ hasta que los dos tramos se junten; luego mueve $v$ y observa que el límite no cambia. **3)** Consigue un salto de tamaño $3$ y anota cuánto valen los dos límites laterales. **4)** Coloca el punto rojo exactamente en la altura del límite: ¿qué nombre tendría esa situación?`,
      explore: {
        params: [
          { name: 'p', label: 'p', min: -3, max: 3, step: 1, value: 1 },
          { name: 'q', label: 'q', min: -3, max: 3, step: 1, value: 3 },
          { name: 'v', label: 'v', min: -4, max: 4, step: 1, value: -2 },
        ],
        graph: graph({
          x: [-2, 6],
          y: [-5, 5],
          grid: true,
          fns: [
            { expr: 'p + 0.5*(x - 2)', color: 'naranja', domain: [-1, 2] },
            { expr: 'q - 0.5*(x - 2)', color: 'verde', domain: [2, 5] },
          ],
          points: [
            { x: 2, y: 'p', color: 'naranja', open: true },
            { x: 2, y: 'q', color: 'verde', open: true },
            { x: 2, y: 'v', color: 'rojo' },
          ],
          alt: `Un tramo naranja a la izquierda de x igual a dos que termina en la altura p, un tramo verde a la derecha que empieza en la altura q, y un punto rojo en la altura v sobre x igual a dos.`,
        }),
        readouts: [
          { label: r`Límite por la izquierda`, expr: 'p', decimals: 0 },
          { label: r`Límite por la derecha`, expr: 'q', decimals: 0 },
          { label: r`Tamaño del salto $q - p$`, expr: 'q - p', decimals: 0 },
          { label: r`Valor $f(2)$`, expr: 'v', decimals: 0 },
        ],
        prompt: r`Cuando el tamaño del salto vale $0$, el límite existe. Observa que mover \rojo{$v$} nunca cambia los límites.`,
      },
    },

    formulas: [
      r`\lim_{x \to a} f(x) = L \iff \lim_{x \to a^{-}} f(x) = L \ \text{ y } \ \lim_{x \to a^{+}} f(x) = L`,
      r`\lim_{x \to a^{-}} f(x) \neq \lim_{x \to a^{+}} f(x) \implies \lim_{x \to a} f(x)\ \text{no existe}`,
    ],

    mistakes: [
      {
        wrong: r`Hay un círculo vacío en $x = 2$ a la altura $3$ y un punto relleno a la altura $1$, así que $\lim_{x \to 2} f(x) = 1$.`,
        right: r`$\lim_{x \to 2} f(x) = 3$ y $f(2) = 1$`,
        why: r`Se confunde el valor de la función con el límite. El límite es la altura a la que **llega** la curva desde los lados (aquí $3$); el punto relleno solo dice cuánto vale $f(2)$.`,
      },
      {
        wrong: r`Hay un hueco en $x = 2$, así que el límite no existe.`,
        right: r`Si los dos lados llegan a la misma altura, el límite existe aunque haya un hueco.`,
        why: r`El hueco dice que $f(2)$ no está definida, pero el límite solo compara lo que pasa a los lados. Revisa siempre las dos alturas.`,
      },
      {
        wrong: r`La gráfica da un salto en $x = 2$ y el punto relleno está en la altura $4$, así que $\lim_{x \to 2} f(x) = 4$.`,
        right: r`Los límites laterales son $1$ y $4$: el límite no existe.`,
        why: r`Con un salto, los dos lados llegan a alturas distintas y ningún valor puede ser «el» límite. El punto relleno no arregla eso.`,
      },
    ],

    realWorld: r`Una tarifa de estacionamiento que sube de golpe al cumplirse una hora produce una gráfica con salto: los límites laterales son el precio justo antes y justo después, y el «límite» en ese instante no existe.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'laterales':
        return leerEscena(rng, level, true);
      case 'asintota':
        return asintota(rng, level);
      case 'donde-existe':
        return dondeExiste(rng, level);
      default:
        return leerEscena(rng, level, false);
    }
  },
});
