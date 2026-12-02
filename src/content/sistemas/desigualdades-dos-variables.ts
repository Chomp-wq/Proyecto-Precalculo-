/**
 * Desigualdades lineales con dos variables: reconocer la región solución de una desigualdad o de un
 * sistema, decidir si un punto es solución y hallar el vértice de la región.
 */
import { defineTopic, r, ans, step, fmt, graph, table, gcd, Frac } from '@/content/kit';
import type { ChoiceOption, GraphSpec, Level, Problem, Rng, SimpleAnswer } from '@/core/types';
import {
  OP_TEX,
  boundaryLines,
  solvedForYTex,
  elimY,
  holds,
  ineqTex,
  isAbove,
  isStrict,
  lineEqTex,
  regionAreas,
  solve2,
  flipOp,
  type Ineq,
  type Op,
} from './_sistemas-b';

const VARIANTS = ['reconocer-region', 'sistema-region', 'puntos-solucion', 'vertice-region'] as const;
type Variant = (typeof VARIANTS)[number];

const WIN = { x: [-6, 6] as [number, number], y: [-6, 6] as [number, number] };
const COLOR_FEM = ['roja', 'verde', 'naranja', 'morada'];
const OPS: Op[] = ['<', '<=', '>', '>='];

/* -------------------------------------------------------------------------- */
/*  Formato                                                                    */
/* -------------------------------------------------------------------------- */

/** Desigualdad en LaTeX; con `yform` y b = 1 se muestra despejada: `y > 2x - 1`. */
function show(i: Ineq, yform: boolean): string {
  if (yform && i.b === 1) return `y ${OP_TEX[i.op]} ${fmt.terms([[-i.a, 'x'], [i.c, '']])}`;
  return ineqTex(i);
}

/** Sistema de desigualdades como llaves de LaTeX. */
function cases(list: Ineq[], yform: boolean): string {
  return `$$\\begin{cases} ${list.map((i) => show(i, yform)).join(' \\\\ ')} \\end{cases}$$`;
}

/** Punto de prueba que no está sobre la recta frontera. */
function testPoint(i: Ineq): [number, number] {
  if (i.c !== 0) return [0, 0];
  return i.a !== 0 ? [1, 0] : [0, 1];
}

/** Evaluación de un punto en una desigualdad, con veredicto. */
function evalTex(i: Ineq, x: number, y: number, yform: boolean): string {
  const ok = holds(i, x, y);
  const verdict = ok ? r`\text{verdadero}` : r`\text{falso}`;
  if (yform && i.b === 1) {
    const val = -i.a * x + i.c;
    const rhs = x === 0 ? '' : `${fmt.terms([[-i.a, `(${x})`], [i.c, '']])} = `;
    return `${y} ${OP_TEX[i.op]} ${rhs}${val} \\;\\Rightarrow\\; ${verdict}`;
  }
  const val = i.a * x + i.b * y;
  const single = (i.b === 0 && i.a === 1) || (i.a === 0 && i.b === 1);
  const lhs = (x === 0 && y === 0) || single ? '' : `${fmt.terms([[i.a, `(${x})`], [i.b, `(${y})`]])} = `;
  return `${lhs}${val} ${OP_TEX[i.op]} ${i.c} \\;\\Rightarrow\\; ${verdict}`;
}

const onLine = (i: Ineq, x: number, y: number): boolean => i.a * x + i.b * y === i.c;

/* -------------------------------------------------------------------------- */
/*  Figuras                                                                    */
/* -------------------------------------------------------------------------- */

/** Descripción accesible de una región. */
function describe(ineqs: Ineq[]): string {
  const lines = ineqs.map((i, k) => `${i.b === 0 ? 'vertical' : i.a === 0 ? 'horizontal' : ''} ${COLOR_FEM[k]} ${isStrict(i.op) ? 'punteada' : 'continua'}`.replace(/\s+/g, ' ').trim());
  const where = ineqs.map((i, k) => {
    const c = COLOR_FEM[k];
    if (i.b === 0) return `a la ${(i.a > 0 ? i.op === '>' || i.op === '>=' : i.op === '<' || i.op === '<=') ? 'derecha' : 'izquierda'} de la recta ${c}`;
    return `${isAbove(i) ? 'por encima' : 'por debajo'} de la recta ${c}`;
  });
  const n = ineqs.length;
  return `Plano cartesiano con ${n === 1 ? 'una recta' : `${n} rectas`} (${lines.join(', ')}). La región azul sombreada queda ${where.join(' y ')}.`;
}

function regionFigure(ineqs: Ineq[], extra: Partial<GraphSpec> = {}): GraphSpec {
  const { fns, vlines } = boundaryLines(ineqs);
  return graph({
    x: WIN.x,
    y: WIN.y,
    fns,
    vlines,
    areas: regionAreas(ineqs, WIN),
    alt: describe(ineqs),
    ...extra,
  });
}

/* -------------------------------------------------------------------------- */
/*  Generación de rectas y sistemas                                            */
/* -------------------------------------------------------------------------- */

/** Recta ax + by = c que pasa por (p, q); en el nivel 1, y despejada (b = 1). */
function lineThrough(rng: Rng, level: Level, p: number, q: number): { a: number; b: number; c: number } {
  if (level === 1) {
    const m = rng.intNZ(-3, 3);
    return { a: -m, b: 1, c: q - m * p };
  }
  const lim = level === 2 ? 4 : 5;
  for (let i = 0; i < 100; i++) {
    const a = rng.intNZ(-lim, lim);
    let b = rng.intNZ(-lim, lim);
    if (level === 3 && rng.bool(0.7)) b = -Math.abs(b);
    if (level === 2 && rng.bool(0.5)) b = Math.abs(b);
    if (gcd(Math.abs(a), Math.abs(b)) !== 1) continue;
    if (Math.abs(a) === Math.abs(b) && level === 2 && rng.bool(0.5)) continue;
    return { a, b, c: a * p + b * q };
  }
  return { a: 1, b: 1, c: p + q };
}

interface Sys {
  ineqs: Ineq[];
  p: number;
  q: number;
}

/** Dos rectas que se cortan en (p, q) entero, con desigualdades al azar. */
function randomSystem(rng: Rng, level: Level): Sys {
  for (let i = 0; i < 300; i++) {
    const p = rng.int(-3, 3);
    const q = rng.int(-3, 3);
    const l1 = lineThrough(rng, level, p, q);
    const l2 = lineThrough(rng, level, p, q);
    if (l1.a * l2.b - l2.a * l1.b === 0) continue;
    if (Math.abs(l1.c) > 20 || Math.abs(l2.c) > 20) continue;
    return { ineqs: [{ ...l1, op: rng.pick(OPS) }, { ...l2, op: rng.pick(OPS) }], p, q };
  }
  return { ineqs: [{ a: 1, b: 1, c: 2, op: '<=' }, { a: -1, b: 1, c: 0, op: '>' }], p: 1, q: 1 };
}

/** Una tercera restricción paralela a un eje. */
function axisIneq(rng: Rng): Ineq {
  const k = rng.int(-3, 3);
  const op = rng.pick(OPS);
  return rng.bool() ? { a: 1, b: 0, c: k, op } : { a: 0, b: 1, c: k, op };
}

/** Voltea el sentido de las desigualdades cuyo bit está en `mask`. */
const flipMask = (list: Ineq[], mask: number): Ineq[] => list.map((i, k) => (mask & (1 << k) ? { ...i, op: flipOp(i.op) } : i));

/* -------------------------------------------------------------------------- */
/*  Pasos de «frontera y punto de prueba»                                      */
/* -------------------------------------------------------------------------- */

function boundaryStep(i: Ineq, yform: boolean, askFirst: boolean) {
  const [tx, ty] = testPoint(i);
  const ok = holds(i, tx, ty);
  const strict = isStrict(i.op);
  const eq = i.b === 1 && yform ? `y = ${fmt.terms([[-i.a, 'x'], [i.c, '']])}` : lineEqTex(i.a, i.b, i.c);
  return step(
    r`En $${show(i, yform)}$ la **frontera** es la recta $${eq}$. Se dibuja ${strict ? '**punteada**, porque con $' + (i.op === '<' ? '<' : '>') + '$ los puntos de la recta no son solución' : '**sólida**, porque con $' + OP_TEX[i.op] + '$ los puntos de la recta sí son solución'}. Para elegir el lado, prueba el punto $${fmt.point(tx, ty)}$, que no está sobre la recta: ${ok ? 'cumple la desigualdad, así que se sombrea el lado que lo contiene.' : 'no la cumple, así que se sombrea el lado contrario.'}`,
    evalTex(i, tx, ty, yform),
    askFirst
      ? { prompt: r`¿El punto $${fmt.point(tx, ty)}$ cumple $${show(i, yform)}$?`, answer: ans.trueFalse(ok) as SimpleAnswer }
      : undefined,
  );
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: reconocer la región de una desigualdad                         */
/* -------------------------------------------------------------------------- */

function reconocerRegion(rng: Rng, level: Level): Problem {
  const p = rng.int(-3, 3);
  const q = rng.int(-3, 3);
  const line = lineThrough(rng, level, p, q);
  const op = rng.pick(OPS);
  const yform = level === 1;
  const given: Ineq = { ...line, op };
  const opts = OPS.map((o) => ({ ...line, op: o }) as Ineq);
  const options: ChoiceOption[] = opts.map((i) => ({ figure: regionFigure([i]) }));
  const correct = OPS.indexOf(op);
  const strict = isStrict(op);
  const below = !isAbove(given);

  return {
    variant: 'reconocer-region',
    statement: r`¿Cuál de las gráficas muestra la solución de $${show(given, yform)}$? La zona azul es la región sombreada.`,
    answer: ans.choice(options, correct),
    seconds: 70,
    hints: [
      r`La recta frontera es $${lineEqTex(line.a, line.b, line.c)}$. ¿Debe ser punteada o sólida según el símbolo?`,
      r`Elige un punto que no esté sobre la recta (el origen, si se puede) y comprueba si cumple la desigualdad.`,
    ],
    solution: [
      step(
        r`La frontera se obtiene cambiando el símbolo por $=$. El símbolo $${OP_TEX[op]}$ ${strict ? 'es estricto: la recta **no** forma parte de la solución, así que va punteada' : 'incluye la igualdad: la recta **sí** forma parte de la solución, así que va sólida'}.`,
        yform ? `y = ${fmt.terms([[-line.a, 'x'], [line.c, '']])}` : lineEqTex(line.a, line.b, line.c),
        { prompt: r`¿La recta frontera se dibuja punteada?`, answer: ans.trueFalse(strict) },
      ),
      boundaryStep(given, yform, true),
      step(
        r`Otra forma de verlo: al despejar $y$ la desigualdad queda así${line.b < 0 ? ' (como dividimos entre un número **negativo**, el sentido se invierte)' : ''}. Indica que se sombrea la zona ${below ? '**debajo**' : '**encima**'} de la recta.`,
        solvedForYTex(given),
      ),
      step(r`La gráfica correcta tiene la recta ${strict ? 'punteada' : 'sólida'} y la zona ${below ? 'de abajo' : 'de arriba'} sombreada.`, undefined, undefined, regionFigure([given])),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: región de un sistema                                           */
/* -------------------------------------------------------------------------- */

function sistemaRegion(rng: Rng, level: Level): Problem {
  let ineqs: Ineq[] = [];
  let wrong: number[] = [];
  const n = level === 3 ? 3 : 2;
  for (let t = 0; t < 200; t++) {
    const s = randomSystem(rng, level === 3 ? 2 : level);
    ineqs = n === 3 ? [...s.ineqs, axisIneq(rng)] : s.ineqs;
    if (regionAreas(ineqs, WIN).length === 0) continue;
    const masks: number[] = [];
    for (let m = 1; m < 1 << n; m++) if (regionAreas(flipMask(ineqs, m), WIN).length > 0) masks.push(m);
    if (masks.length < 3) continue;
    wrong = rng.pickN(masks, 3);
    break;
  }
  const yform = level === 1;
  const options: ChoiceOption[] = [ineqs, ...wrong.map((m) => flipMask(ineqs, m))].map((l) => ({ figure: regionFigure(l) }));

  return {
    variant: 'sistema-region',
    statement: r`¿Cuál de las gráficas muestra la solución del sistema? La zona azul es la región sombreada.

${cases(ineqs, yform)}`,
    answer: ans.choice(options, 0),
    seconds: n === 3 ? 140 : 100,
    hints: [
      r`Resuelve una desigualdad a la vez: dibuja su frontera (¿punteada o sólida?) y decide qué lado se sombrea con un punto de prueba.`,
      r`La solución del sistema es la zona donde **todos** los sombreados se traslapan.`,
    ],
    solution: [
      ...ineqs.map((i, k) => boundaryStep(i, yform, k === 0)),
      step(
        r`La solución del sistema es la zona donde se cumplen **todas** las desigualdades a la vez, es decir, donde se traslapan los sombreados.`,
        undefined,
        undefined,
        regionFigure(ineqs),
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: ¿qué puntos son solución?                                      */
/* -------------------------------------------------------------------------- */

const LETTERS = ['A', 'B', 'C', 'D', 'E'];

function puntosSolucion(rng: Rng, level: Level): Problem {
  const yform = level === 1;
  let ineqs: Ineq[] = [];
  let pts: [number, number][] = [];
  let ok: boolean[] = [];
  const nPts = level === 3 ? 5 : 4;
  for (let t = 0; t < 600; t++) {
    const s = randomSystem(rng, level === 3 ? 2 : level);
    ineqs = level === 3 && rng.bool(0.5) ? [...s.ineqs, axisIneq(rng)] : s.ineqs;
    pts = [];
    if (level === 3) pts.push([s.p, s.q]); // el vértice: sobre dos fronteras
    while (pts.length < nPts) {
      const pt: [number, number] = [rng.int(-5, 5), rng.int(-5, 5)];
      if (pts.some((u) => u[0] === pt[0] && u[1] === pt[1])) continue;
      if (level < 3 && ineqs.some((i) => onLine(i, pt[0], pt[1]))) continue;
      pts.push(pt);
    }
    if (level === 3) pts = rng.shuffle(pts);
    ok = pts.map(([x, y]) => ineqs.every((i) => holds(i, x, y)));
    const good = ok.filter(Boolean).length;
    if (good >= 1 && good <= nPts - 1 && good <= 3) break;
  }
  const options = pts.map(([x, y], k) => r`$${LETTERS[k]}${fmt.point(x, y)}$`);
  const correct = ok.flatMap((b, k) => (b ? [k] : []));

  const steps = pts.map(([x, y], k) => {
    const lines = ineqs.map((i) => `${show(i, yform)} : & \\; ${evalTex(i, x, y, yform)}`);
    const all = ok[k];
    return step(
      r`${k === 0 ? 'Un punto es solución del sistema solo si cumple **todas** las desigualdades. Sustituye cada punto. ' : ''}Punto $${LETTERS[k]}${fmt.point(x, y)}$: ${all ? 'cumple todas' : 'falla al menos una'}.`,
      `\\begin{aligned} ${lines.join(' \\\\ ')} \\end{aligned}`,
      k === 1 ? { prompt: r`¿El punto $${LETTERS[k]}${fmt.point(x, y)}$ es solución del sistema?`, answer: ans.trueFalse(all) as SimpleAnswer } : undefined,
    );
  });

  return {
    variant: 'puntos-solucion',
    statement: r`Selecciona **todos** los puntos que son solución del sistema.

${cases(ineqs, yform)}`,
    answer: ans.multichoice(options, correct),
    seconds: 110,
    hints: [
      r`Sustituye las coordenadas de cada punto en **cada** desigualdad. Un solo «falso» basta para descartarlo.`,
      r`Si un punto cae justo sobre una recta frontera, solo cuenta como solución cuando la desigualdad incluye la igualdad ($\leq$ o $\geq$).`,
    ],
    solution: [
      ...steps,
      step(
        r`Los puntos que cumplen todas las desigualdades son: **${correct.map((k) => LETTERS[k]).join(', ')}**.`,
        undefined,
        undefined,
        graph({
          x: WIN.x,
          y: WIN.y,
          ...boundaryLines(ineqs),
          areas: regionAreas(ineqs, WIN),
          points: pts.map(([x, y], k) => ({ x, y, color: ok[k] ? ('verde' as const) : ('rojo' as const), label: LETTERS[k] })),
          alt: `Región solución sombreada en azul con los puntos ${LETTERS.slice(0, nPts).join(', ')}; los verdes están dentro de la región y los rojos fuera.`,
        }),
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: vértice de la región                                           */
/* -------------------------------------------------------------------------- */

function verticeRegion(rng: Rng, level: Level): Problem {
  const yform = level === 1;
  let s = randomSystem(rng, level);
  for (let t = 0; t < 100; t++) {
    s = randomSystem(rng, level);
    if (level === 1 || s.ineqs.every((i) => i.b !== 0)) break;
  }
  const [i1, i2] = s.ineqs;
  const { p, q } = s;
  const e = elimY(i1.a, i1.b, i1.c, i2.a, i2.b, i2.c);
  const sol = solve2(i1.a, i1.b, i1.c, i2.a, i2.b, i2.c) as [Frac, Frac];
  const open = isStrict(i1.op) || isStrict(i2.op);
  const how =
    e.u === 1 && e.v === 1
      ? r`Los términos en $y$ son opuestos: **suma** las ecuaciones.`
      : e.u === 1 && e.v === -1
        ? r`Los términos en $y$ son iguales: **resta** la segunda ecuación de la primera.`
        : r`Para eliminar $y$, multiplica ${[e.u !== 1 ? r`la primera ecuación por $${e.u}$` : '', e.v !== 1 ? r`la segunda por $${fmt.paren(e.v)}$` : ''].filter(Boolean).join(' y ')} y suma.`;
  // Ecuación para hallar y: la de menor |b|.
  const useFirst = Math.abs(i1.b) <= Math.abs(i2.b);
  const base = useFirst ? i1 : i2;
  const yEq = r`${fmt.terms([[base.a, `(${p})`], [base.b, 'y']])} = ${base.c} \;\Rightarrow\; ${base.b === 1 ? '' : r`${fmt.coef(base.b, 'y')} = ${base.c - base.a * p} \;\Rightarrow\; `}y = ${q}`;
  const eqs = [i1, i2].map((i) => (yform && i.b === 1 ? `y = ${fmt.terms([[-i.a, 'x'], [i.c, '']])}` : lineEqTex(i.a, i.b, i.c)));

  return {
    variant: 'vertice-region',
    statement: r`La región solución de este sistema tiene un vértice: el punto donde se cortan las dos rectas frontera. Halla ese punto.

${cases(s.ineqs, yform)}`,
    answer: ans.tuple([sol[0], sol[1]]),
    seconds: 120,
    hints: [
      r`Cambia cada símbolo de desigualdad por $=$ para obtener las dos rectas frontera.`,
      r`Resuelve el sistema de esas dos ecuaciones por eliminación o por sustitución.`,
    ],
    solution: [
      step(r`El vértice está sobre las dos fronteras. Cambia cada desigualdad por una igualdad para obtener las rectas.`, `${eqs[0]} \\qquad ${eqs[1]}`),
      step(
        r`${how}`,
        r`${fmt.coef(e.cx, 'x')} = ${e.rx} \;\Rightarrow\; x = ${p}`,
        { prompt: r`¿Cuánto vale $x$ en el vértice?`, answer: ans.num(p) },
      ),
      step(r`Sustituye $x = ${p}$ en una de las ecuaciones para hallar $y$.`, yEq, { prompt: r`¿Cuánto vale $y$ en el vértice?`, answer: ans.num(q) }),
      step(
        r`El vértice es $${fmt.point(p, q)}$. ${open ? 'Como al menos una desigualdad es estricta, el vértice **no** pertenece a la región (se marca con un punto abierto).' : 'Como las dos desigualdades incluyen la igualdad, el vértice **sí** pertenece a la región.'}`,
        undefined,
        undefined,
        regionFigure(s.ineqs, { points: [{ x: p, y: q, color: 'rojo', open }] }),
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

const LESSON_REGION = regionAreas(
  [
    { a: 1, b: 1, c: 4, op: '<=' },
    { a: -1, b: 1, c: -2, op: '>' },
  ],
  { x: [-4, 8], y: [-4, 7] },
);

export default defineTopic({
  id: 'sistemas/desigualdades-dos-variables',

  lesson: {
    intro: r`Una desigualdad con dos variables, como $y > x + 1$, no tiene una sola solución sino una **región** completa del plano: todos los puntos $(x, y)$ que la vuelven verdadera. Para graficarla dibujas su recta frontera, decides si la frontera cuenta como solución y sombreas el lado correcto usando un punto de prueba. Un sistema de desigualdades se resuelve sombreando cada una y quedándote con la zona donde todas se cumplen a la vez.`,

    visual: {
      text: r`La recta \rojo{frontera} divide el plano en dos mitades. Una mitad cumple la desigualdad y la otra no. En la primera figura, \azul{la zona azul} es la solución de $y > x + 1$: el punto \verde{verde} $(-2, 3)$ está dentro y cumple $3 > -1$; el punto \rojo{rojo} $(0, 0)$ está fuera y no cumple $0 > 1$. La recta va **punteada** porque $>$ no incluye la igualdad.

En la segunda figura hay dos desigualdades. Cada recta aporta su propio sombreado y la solución del sistema es la parte donde se **traslapan**. La recta \rojo{roja} es sólida (incluye la frontera) y la \verde{verde} es punteada. El vértice $(3, 1)$ se marca con un punto abierto porque no cumple la desigualdad estricta.`,
      figures: [
        {
          figure: graph({
            x: [-6, 6],
            y: [-4, 7],
            fns: [{ expr: 'x + 1', color: 'rojo', dashed: true }],
            areas: regionAreas([{ a: -1, b: 1, c: 1, op: '>' }], { x: [-6, 6], y: [-4, 7] }),
            points: [
              { x: -2, y: 3, color: 'verde', label: r`(-2, 3)` },
              { x: 0, y: 0, color: 'rojo', label: r`(0, 0)` },
            ],
            alt: `Una recta punteada roja con pendiente uno que pasa por cero coma uno. La región azul sombreada queda por encima de la recta. El punto verde menos dos coma tres está dentro de la región y el punto rojo origen está fuera.`,
          }),
          caption: r`$y > x + 1$: recta punteada y zona de \azul{arriba} sombreada. $(0, 0)$ no cumple; $(-2, 3)$ sí.`,
        },
        {
          figure: graph({
            x: [-4, 8],
            y: [-4, 7],
            fns: [
              { expr: '-x + 4', color: 'rojo' },
              { expr: 'x - 2', color: 'verde', dashed: true },
            ],
            areas: LESSON_REGION,
            points: [{ x: 3, y: 1, color: 'morado', open: true, label: r`(3, 1)` }],
            alt: `Dos rectas que se cortan en tres coma uno: la roja, continua, con pendiente negativa, y la verde, punteada, con pendiente positiva. La región azul está debajo de la roja y encima de la verde, abierta hacia la izquierda.`,
          }),
          caption: r`Sistema $\rojo{y \leq -x + 4}$ y $\verde{y > x - 2}$: la solución es la zona azul donde ambos sombreados se traslapan.`,
        },
        {
          figure: table({
            headers: [r`Símbolo`, r`Recta frontera`, r`¿Los puntos de la recta son solución?`],
            rows: [
              [r`$<$ o $>$`, 'Punteada', 'No'],
              [r`$\leq$ o $\geq$`, 'Sólida', 'Sí'],
            ],
            alt: `Tabla: con menor o mayor la recta va punteada y sus puntos no son solución; con menor o igual o mayor o igual la recta va sólida y sus puntos sí son solución.`,
          }),
          caption: r`El símbolo decide cómo se dibuja la frontera.`,
        },
      ],
    },

    auditory: {
      script:
        'Cuando una desigualdad tiene dos variables, la solución no es un número, es una zona entera del plano. ' +
        'Imagina que la recta frontera es una cerca que divide un terreno en dos mitades. Todos los puntos de una mitad cumplen la desigualdad, y los de la otra no. ' +
        'Para saber cuál mitad es, haces una prueba: eliges un punto que no esté sobre la cerca, casi siempre el origen, lo sustituyes, y miras si sale verdadero. Si es verdadero, sombreas el lado donde está ese punto; si no, el lado contrario. ' +
        'Además tienes que decidir cómo dibujar la cerca. Si el símbolo es menor o mayor, sin igual, la cerca es punteada: sus puntos no cuentan. Si es menor o igual, o mayor o igual, la cerca es continua y sí cuenta. ' +
        'Con un sistema, haces esto con cada desigualdad y te quedas con la zona donde todos los sombreados se encuentran.',
      mnemonic: 'Con igual, línea sólida; sin igual, punteada. Prueba un punto y sombrea su lado si funciona.',
      selfTalk: '¿Cómo decides qué lado de la recta sombrear, y por qué conviene elegir el origen como punto de prueba cuando se puede?',
    },

    reading: {
      text: r`**Definición.** Una desigualdad lineal con dos variables es una expresión de la forma $ax + by < c$ (o con $>$, $\leq$, $\geq$), con $a$ y $b$ no ambos cero. Su **conjunto solución** es el conjunto de pares $(x, y)$ que la hacen verdadera; geométricamente, un **semiplano**.

**Procedimiento para una desigualdad.**

1. Reemplaza el símbolo por $=$ y traza la recta frontera $ax + by = c$.
2. Dibújala **punteada** si el símbolo es $<$ o $>$ (la frontera no es solución) y **sólida** si es $\leq$ o $\geq$ (sí lo es).
3. Elige un **punto de prueba** que no esté sobre la recta, preferentemente $(0, 0)$.
4. Sustituye el punto. Si la desigualdad resulta verdadera, sombrea el semiplano que lo contiene; si resulta falsa, sombrea el otro.

**Sistemas.** La solución de un sistema de desigualdades es la **intersección** de las regiones de cada una: los puntos que cumplen todas a la vez. Sus esquinas (vértices) se hallan resolviendo el sistema de las dos rectas frontera que se cruzan en ellas.

**Notas.**

- Al despejar $y$ y dividir entre un número negativo, el sentido de la desigualdad se invierte: $-2y > 6$ equivale a $y < -3$.
- Si $y$ queda despejada, $y >$ significa sombrear **encima** de la recta e $y <$, **debajo**.
- Si la recta pasa por el origen, no uses $(0, 0)$ como punto de prueba.
- Un vértice solo pertenece a la región si todas las desigualdades que se cruzan en él incluyen la igualdad.
- Un sistema puede no tener solución (regiones que no se traslapan).`,
      terms: [
        { term: 'Semiplano', def: r`Cada una de las dos mitades en que una recta divide al plano.` },
        { term: 'Recta frontera', def: r`Recta $ax + by = c$ que separa la región solución del resto del plano.` },
        { term: 'Punto de prueba', def: r`Punto que no está sobre la frontera y que se sustituye para decidir qué lado se sombrea.` },
        { term: 'Vértice', def: r`Esquina de la región solución: punto donde se cruzan dos rectas frontera.` },
      ],
    },

    kinesthetic: {
      activity: r`Antes de tocar la exploración, **dibuja a mano** la región de $y \geq x - 1$ y elige un punto de prueba. Luego, en la exploración, mueve los deslizadores para formar esa misma región ($m = 1$, $k = -1$) y comprueba tu dibujo. Después: 1) cambia $k$ y observa hacia dónde se mueve la frontera; 2) cambia $m$ y observa cómo gira; 3) busca valores de $m$ y $k$ para los que el punto rojo $(2, 1)$ quede **justo sobre la frontera**. ¿Qué número muestra la lectura cuando el punto está en la frontera? ¿Y cuando está dentro de la región?`,
      explore: {
        params: [
          { name: 'm', label: 'm', min: -1, max: 1, step: 0.5, value: 1 },
          { name: 'k', label: 'k', min: -3, max: 3, step: 1, value: -1 },
        ],
        graph: graph({
          x: [-5, 5],
          y: [-8, 8],
          fns: [{ expr: 'm*x + k', color: 'rojo' }],
          areas: [{ expr: 'm*x + k', expr2: '8', from: -5, to: 5, color: 'azul' }],
          points: [{ x: 2, y: 1, color: 'rojo', label: r`(2, 1)` }],
          alt: `Una recta roja de pendiente m y ordenada k, con la región azul sombreada por encima de ella, y un punto rojo en dos coma uno.`,
        }),
        readouts: [{ label: r`En $(2, 1)$: $y - (mx + k)$`, expr: '1 - (2*m + k)', decimals: 1 }],
        prompt: r`El punto \rojo{(2, 1)} cumple $y \geq mx + k$ cuando la lectura es **cero o positiva**: está en la zona \azul{azul} o sobre la recta.`,
      },
    },

    formulas: [
      r`ax + by \;\leq\; c \quad\Rightarrow\quad \text{frontera: } ax + by = c`,
      r`< \text{ o } > \;\Rightarrow\; \text{recta punteada}; \qquad \leq \text{ o } \geq \;\Rightarrow\; \text{recta sólida}`,
      r`\text{Si } b < 0: \; ax + by < c \;\Leftrightarrow\; y > \tfrac{c - ax}{b}`,
    ],

    mistakes: [
      {
        wrong: r`$-2y > 6 \;\Rightarrow\; y > -3$`,
        right: r`$-2y > 6 \;\Rightarrow\; y < -3$`,
        why: r`Al dividir una desigualdad entre un número **negativo**, el sentido se invierte. Si no estás seguro, comprueba con un punto de prueba: es más confiable que recordar la regla.`,
      },
      {
        wrong: r`Dibujar con línea continua la gráfica de $y > 2x$.`,
        right: r`Dibujarla **punteada**.`,
        why: r`El símbolo $>$ no incluye la igualdad, así que los puntos de la recta no son solución. Solo $\leq$ y $\geq$ llevan línea sólida.`,
      },
      {
        wrong: r`Usar $(0, 0)$ como punto de prueba de $x + y \geq 0$ y concluir que «el origen está en la región, la sombreo sin más».`,
        right: r`El origen está **sobre** la frontera; prueba otro punto, como $(1, 0)$: $1 \geq 0$ es verdadero.`,
        why: r`Un punto sobre la recta siempre da una igualdad y no te dice nada sobre qué lado sombrear. Elige un punto que no esté en la frontera.`,
      },
    ],

    realWorld: r`Las desigualdades con dos variables describen límites reales: un presupuesto («lo que gasto en A más lo que gasto en B no pasa de $1000$»), horas de trabajo disponibles o tolerancias de fabricación. La región solución muestra todas las combinaciones posibles.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'sistema-region':
        return sistemaRegion(rng, level);
      case 'puntos-solucion':
        return puntosSolucion(rng, level);
      case 'vertice-region':
        return verticeRegion(rng, level);
      default:
        return reconocerRegion(rng, level);
    }
  },
});
