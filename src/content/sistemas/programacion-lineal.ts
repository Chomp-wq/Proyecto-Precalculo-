/**
 * Programación lineal: maximizar o minimizar una función objetivo evaluándola en los vértices de la
 * región factible (dada en una figura, por desigualdades o por un problema verbal).
 */
import { defineTopic, r, ans, step, fmt, graph, table, gcd, NAMES, plural } from '@/content/kit';
import type { GraphSpec, Level, Problem, Rng } from '@/core/types';
import { boundaryExpr, convexHull, elimY, ineqTex, polygonIneqs, regionAreas, type Ineq, type Pt } from './_sistemas-b';

const VARIANTS = ['vertices-dados', 'maximizar', 'minimizar', 'problema-verbal'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Datos de un problema con dos restricciones                                 */
/* -------------------------------------------------------------------------- */

interface LP {
  a1: number;
  b1: number;
  c1: number;
  a2: number;
  b2: number;
  c2: number;
  /** Cortes con los ejes: recta 1 en (X1, 0) y (0, Y1); recta 2 en (X2, 0) y (0, Y2). Siempre X1 < X2 y Y2 < Y1. */
  X1: number;
  Y1: number;
  X2: number;
  Y2: number;
  /** Cruce de las dos rectas. */
  px: number;
  py: number;
}

/** Dos rectas que se cruzan en el primer cuadrante con vértices enteros. */
function genLP(rng: Rng, kind: 'max' | 'min', level: Level): LP {
  const A = level === 1 ? 3 : level === 2 ? 5 : 6;
  const P = level === 1 ? 5 : level === 2 ? 8 : 9;
  for (let t = 0; t < 4000; t++) {
    const [a1, b1, a2, b2] = [rng.int(1, A), rng.int(1, A), rng.int(1, A), rng.int(1, A)];
    const px = rng.int(1, P);
    const py = rng.int(1, P);
    const c1 = a1 * px + b1 * py;
    const c2 = a2 * px + b2 * py;
    if (a1 * b2 - a2 * b1 === 0) continue;
    if (gcd(gcd(a1, b1), c1) !== 1 || gcd(gcd(a2, b2), c2) !== 1) continue;
    if (c1 > 70 || c2 > 70) continue;
    if (!(c1 / a1 < c2 / a2) || !(c2 / b2 < c1 / b1)) continue; // se cruzan dentro del cuadrante
    // Vértices sobre los ejes enteros.
    if (kind === 'max' && !(Number.isInteger(c1 / a1) && Number.isInteger(c2 / b2))) continue;
    if (kind === 'min' && !(Number.isInteger(c1 / b1) && Number.isInteger(c2 / a2))) continue;
    return { a1, b1, c1, a2, b2, c2, X1: c1 / a1, Y1: c1 / b1, X2: c2 / a2, Y2: c2 / b2, px, py };
  }
  // Respaldo (no debería usarse): x + 2y ≤ 8, 3x + y ≤ 9.
  return { a1: 3, b1: 1, c1: 9, a2: 1, b2: 2, c2: 8, X1: 3, Y1: 9, X2: 8, Y2: 4, px: 2, py: 3 };
}

/** Vértices de la región según el tipo: [vértice en el eje x, cruce, vértice en el eje y] (y el origen para máximos). */
function lpVertices(lp: LP, kind: 'max' | 'min'): Pt[] {
  return kind === 'max'
    ? [[0, 0], [lp.X1, 0], [lp.px, lp.py], [0, lp.Y2]]
    : [[lp.X2, 0], [lp.px, lp.py], [0, lp.Y1]];
}

/** Elige coeficientes de la función objetivo con un óptimo único entre los vértices. */
function pickObjective(rng: Rng, verts: Pt[], kind: 'max' | 'min', hi: number, allowNeg = false, prefer?: Pt): { m: number; n: number; best: Pt } {
  const want = prefer && rng.bool(0.6) ? prefer : undefined;
  for (let t = 0; t < 400; t++) {
    const m = allowNeg ? rng.intNZ(-hi, hi) : rng.int(1, hi);
    const n = allowNeg ? rng.intNZ(-hi, hi) : rng.int(1, hi);
    const vals = verts.map(([x, y]) => m * x + n * y);
    const bestVal = kind === 'max' ? Math.max(...vals) : Math.min(...vals);
    if (vals.filter((v) => v === bestVal).length !== 1) continue;
    const best = verts[vals.indexOf(bestVal)];
    if (want && t < 300 && (best[0] !== want[0] || best[1] !== want[1])) continue;
    // El óptimo no debe ser el origen (en un máximo con coeficientes positivos es imposible, pero por si acaso).
    if (best[0] === 0 && best[1] === 0) continue;
    return { m, n, best };
  }
  return { m: 2, n: 1, best: verts[1] };
}

const zOf = (m: number, n: number, [x, y]: Pt): number => m * x + n * y;
const zTex = (m: number, n: number): string => `z = ${fmt.terms([[m, 'x'], [n, 'y']])}`;
const zEval = (m: number, n: number, [x, y]: Pt): string => `${fmt.terms([[m, `(${x})`], [n, `(${y})`]])} = ${zOf(m, n, [x, y])}`;

/* -------------------------------------------------------------------------- */
/*  Figuras                                                                    */
/* -------------------------------------------------------------------------- */

function lpIneqs(lp: LP, kind: 'max' | 'min'): Ineq[] {
  const op = kind === 'max' ? '<=' : '>=';
  return [
    { a: lp.a1, b: lp.b1, c: lp.c1, op },
    { a: lp.a2, b: lp.b2, c: lp.c2, op },
    { a: 1, b: 0, c: 0, op: '>=' },
    { a: 0, b: 1, c: 0, op: '>=' },
  ];
}

function lpFigure(lp: LP, kind: 'max' | 'min', verts: Pt[], labels: boolean): GraphSpec {
  const ineqs = lpIneqs(lp, kind);
  const xw = Math.max(...verts.map((v) => v[0])) + 2;
  const yw = Math.max(...verts.map((v) => v[1])) + 2;
  const win = { x: [-1, xw] as [number, number], y: [-1, yw] as [number, number] };
  return graph({
    x: win.x,
    y: win.y,
    fns: [
      { expr: boundaryExpr(ineqs[0]), color: 'rojo' },
      { expr: boundaryExpr(ineqs[1]), color: 'verde' },
    ],
    areas: regionAreas(ineqs, win),
    points: verts.map(([x, y]) => ({ x, y, color: 'morado' as const, label: labels ? fmt.point(x, y) : undefined })),
    alt: `Región factible sombreada de azul, ${kind === 'max' ? 'un polígono limitado por los ejes y dos rectas' : 'una región abierta hacia arriba y a la derecha, limitada por los ejes y dos rectas'}. Sus vértices están marcados en morado.`,
  });
}

/* -------------------------------------------------------------------------- */
/*  Enunciado en forma de restricciones                                        */
/* -------------------------------------------------------------------------- */

function constraintsTex(lp: LP, kind: 'max' | 'min'): string {
  const [i1, i2] = lpIneqs(lp, kind);
  return String.raw`$$\begin{cases} ${ineqTex(i1)} \\ ${ineqTex(i2)} \\ x \geq 0, \; y \geq 0 \end{cases}$$`;
}

/** Pasos comunes de maximizar / minimizar con restricciones dadas por desigualdades. */
function optimizeSteps(lp: LP, kind: 'max' | 'min', m: number, n: number, best: Pt, intro: string) {
  const verts = lpVertices(lp, kind);
  const word = kind === 'max' ? 'máximo' : 'mínimo';
  const e = elimY(lp.a1, lp.b1, lp.c1, lp.a2, lp.b2, lp.c2);
  const how =
    e.u === 1 && e.v === 1
      ? r`Los términos en $y$ son opuestos: **suma** las ecuaciones.`
      : e.u === 1 && e.v === -1
        ? r`Los términos en $y$ son iguales: **resta** la segunda ecuación de la primera.`
        : r`Para eliminar $y$, multiplica ${[e.u !== 1 ? r`la primera ecuación por $${e.u}$` : '', e.v !== 1 ? r`la segunda por $${fmt.paren(e.v)}$` : ''].filter(Boolean).join(' y ')} y suma.`;
  const useFirst = lp.b1 <= lp.b2;
  const base = useFirst ? { a: lp.a1, b: lp.b1, c: lp.c1 } : { a: lp.a2, b: lp.b2, c: lp.c2 };
  const yPart = base.b === 1 ? '' : r`${fmt.coef(base.b, 'y')} = ${base.c - base.a * lp.px} \;\Rightarrow\; `;
  const eq1 = `${fmt.terms([[lp.a1, 'x'], [lp.b1, 'y']])} = ${lp.c1}`;
  const eq2 = `${fmt.terms([[lp.a2, 'x'], [lp.b2, 'y']])} = ${lp.c2}`;

  const F = { X1: fmt.frac(lp.c1, lp.a1), X2: fmt.frac(lp.c2, lp.a2), Y1: fmt.frac(lp.c1, lp.b1), Y2: fmt.frac(lp.c2, lp.b2) };
  const axisText =
    kind === 'max'
      ? r`Una está en el origen. Sobre el eje $x$ ($y = 0$), la primera recta corta en $x = ${F.X1}$ y la segunda en $x = ${F.X2}$; la región termina en el menor, $(${F.X1}, 0)$. Sobre el eje $y$ ($x = 0$) cortan en $y = ${F.Y1}$ y en $y = ${F.Y2}$; la región termina en $(0, ${F.Y2})$. El otro corte de cada eje queda fuera, porque no cumple la otra restricción.`
      : r`Sobre el eje $x$ ($y = 0$), la primera recta corta en $x = ${F.X1}$ y la segunda en $x = ${F.X2}$; como hay que cumplir **ambas** desigualdades con $\geq$, la región empieza en el mayor, $(${F.X2}, 0)$. Sobre el eje $y$ ($x = 0$) cortan en $y = ${F.Y1}$ y en $y = ${F.Y2}$; la región empieza en $(0, ${F.Y1})$.`;

  return [
    step(intro + ' ' + axisText, kind === 'max' ? String.raw`(0, 0), \quad (${lp.X1}, 0), \quad (0, ${lp.Y2})` : String.raw`(${F.X2}, 0), \quad (0, ${F.Y1})`, {
      prompt: kind === 'max' ? r`¿En qué valor de $x$ corta al eje $x$ la restricción que limita la región?` : r`¿En qué valor de $x$ empieza la región sobre el eje $x$?`,
      answer: ans.num(kind === 'max' ? lp.X1 : lp.X2),
    }, lpFigure(lp, kind, verts, false)),
    step(
      r`El tercer vértice es donde se cruzan las dos rectas frontera. Resuelve el sistema ${r`$\begin{cases} ${eq1} \\ ${eq2} \end{cases}$`}. ${how}`,
      r`${fmt.coef(e.cx, 'x')} = ${e.rx} \;\Rightarrow\; x = ${lp.px}, \qquad ${fmt.terms([[base.a, `(${lp.px})`], [base.b, 'y']])} = ${base.c} \;\Rightarrow\; ${yPart}y = ${lp.py}`,
      { prompt: r`¿Cuánto vale $x$ en el cruce de las dos rectas?`, answer: ans.num(lp.px) },
    ),
    step(
      r`Evalúa la función objetivo $${zTex(m, n)}$ en cada vértice.`,
      verts.map((v) => `z${fmt.point(v[0], v[1])} = ${zEval(m, n, v)}`).join(String.raw` \qquad `),
      { prompt: r`¿Cuánto vale $z$ en el cruce $${fmt.point(lp.px, lp.py)}$?`, answer: ans.num(zOf(m, n, [lp.px, lp.py])) },
    ),
    step(
      r`El valor ${word} es el ${kind === 'max' ? 'mayor' : 'menor'} de esos números. Se alcanza en el vértice $${fmt.point(best[0], best[1])}$.`,
      r`z_{\text{${word}}} = ${zOf(m, n, best)} \quad \text{en} \quad ${fmt.point(best[0], best[1])}`,
    ),
  ];
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: vértices dados en la figura                                    */
/* -------------------------------------------------------------------------- */

function verticesDados(rng: Rng, level: Level): Problem {
  const want = level === 1 ? [3, 4] : level === 2 ? [4] : [4, 5];
  let poly: Pt[] = [[1, 1], [6, 1], [5, 5], [1, 4]];
  for (let t = 0; t < 600; t++) {
    const cnt = rng.int(want[0] + 1, want[want.length - 1] + 3);
    const pts = Array.from({ length: cnt }, () => [rng.int(0, 8), rng.int(0, 8)] as Pt);
    const hull = convexHull(pts);
    if (!want.includes(hull.length)) continue;
    const area = Math.abs(hull.reduce((s, p, i) => s + (p[0] * hull[(i + 1) % hull.length][1] - hull[(i + 1) % hull.length][0] * p[1]), 0)) / 2;
    if (area < 10) continue;
    poly = hull;
    break;
  }
  // Orden: comienza por el vértice más abajo y a la izquierda.
  const start = poly.reduce((bi, p, i) => (p[1] < poly[bi][1] || (p[1] === poly[bi][1] && p[0] < poly[bi][0]) ? i : bi), 0);
  poly = [...poly.slice(start), ...poly.slice(0, start)];
  const labels = ['A', 'B', 'C', 'D', 'E'];
  const kind: 'max' | 'min' = level === 1 ? 'max' : rng.bool() ? 'max' : 'min';
  const { m, n, best } = pickObjective(rng, poly, kind, level === 1 ? 5 : 8, level === 3);
  const word = kind === 'max' ? 'máximo' : 'mínimo';
  const bestIdx = poly.findIndex((p) => p[0] === best[0] && p[1] === best[1]);
  const win = { x: [-1, 10] as [number, number], y: [-1, 10] as [number, number] };
  const figure = graph({
    x: win.x,
    y: win.y,
    areas: regionAreas(polygonIneqs(poly), win),
    segments: poly.map((p, i) => ({ from: p, to: poly[(i + 1) % poly.length], color: 'rojo' as const })),
    points: poly.map(([x, y], i) => ({ x, y, color: 'morado' as const, label: `${labels[i]}${fmt.point(x, y)}` })),
    alt: `Un polígono sombreado de azul con ${poly.length} vértices marcados en morado: ${poly.map(([x, y], i) => `${labels[i]} en ${x} coma ${y}`).join('; ')}.`,
  });
  const vals = poly.map((p) => zOf(m, n, p));

  return {
    variant: 'vertices-dados',
    statement: r`La región factible de un problema de programación lineal es el polígono de la figura. Halla el valor ${word} de la función objetivo $${zTex(m, n)}$ sobre esa región y el vértice donde se alcanza.`,
    figure,
    answer: ans.multi([
      [r`Valor ${word} de $z$`, ans.num(vals[bestIdx])],
      [r`Vértice donde se alcanza`, ans.tuple([best[0], best[1]])],
    ]),
    answerLatex: r`z = ${vals[bestIdx]} \text{ en } ${fmt.point(best[0], best[1])}`,
    oracle: { kind: 'value', expr: `${m}*x + ${n}*y`, at: { x: best[0], y: best[1] }, part: 0 },
    seconds: 80 + 15 * poly.length,
    hints: [
      r`El ${word} de una función lineal sobre un polígono siempre se alcanza en un vértice: no hace falta probar otros puntos.`,
      r`Lee las coordenadas de cada vértice, sustitúyelas en $${zTex(m, n)}$ y compara los resultados.`,
    ],
    solution: [
      step(r`Lee las coordenadas de los vértices en la figura: ${poly.map(([x, y], i) => `$${labels[i]}${fmt.point(x, y)}$`).join(', ')}.`),
      step(
        r`El ${word} de $${zTex(m, n)}$ se alcanza en un vértice. Evalúa $z$ en todos.`,
        poly.map((p, i) => `${labels[i]}:\\; ${zEval(m, n, p)}`).join(String.raw` \qquad `),
        { prompt: r`¿Cuánto vale $z$ en el vértice $${labels[1]}${fmt.point(poly[1][0], poly[1][1])}$?`, answer: ans.num(vals[1]) },
      ),
      step(
        r`El ${kind === 'max' ? 'mayor' : 'menor'} valor es $${vals[bestIdx]}$, que se obtiene en el vértice $${labels[bestIdx]}${fmt.point(best[0], best[1])}$.`,
        r`z_{\text{${word}}} = ${vals[bestIdx]} \quad \text{en} \quad ${fmt.point(best[0], best[1])}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variantes 2 y 3: maximizar / minimizar con desigualdades                   */
/* -------------------------------------------------------------------------- */

function optimizar(rng: Rng, level: Level, kind: 'max' | 'min'): Problem {
  const lp = genLP(rng, kind, level);
  const verts = lpVertices(lp, kind);
  const { m, n, best } = pickObjective(rng, verts, kind, level === 1 ? 5 : 9, false, [lp.px, lp.py]);
  const word = kind === 'max' ? 'máximo' : 'mínimo';
  return {
    variant: kind === 'max' ? 'maximizar' : 'minimizar',
    statement: r`Considera la región factible definida por

${constraintsTex(lp, kind)}

Halla el valor ${word} de $${zTex(m, n)}$ sobre esa región y el punto donde se alcanza.`,
    answer: ans.multi([
      [r`Valor ${word} de $z$`, ans.num(zOf(m, n, best))],
      [r`Punto donde se alcanza`, ans.tuple([best[0], best[1]])],
    ]),
    answerLatex: r`z = ${zOf(m, n, best)} \text{ en } ${fmt.point(best[0], best[1])}`,
    oracle: { kind: 'value', expr: `${m}*x + ${n}*y`, at: { x: best[0], y: best[1] }, part: 0 },
    seconds: level === 1 ? 150 : 210,
    hints: [
      r`Los candidatos son los vértices de la región: los cortes con los ejes que cumplen **las dos** desigualdades y el punto donde se cruzan las dos rectas.`,
      r`Evalúa $${zTex(m, n)}$ en cada vértice y quédate con el ${kind === 'max' ? 'mayor' : 'menor'} valor.`,
    ],
    solution: optimizeSteps(lp, kind, m, n, best, r`La región factible es la zona sombreada de la figura; sus vértices son sus esquinas.`),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: problema verbal                                                */
/* -------------------------------------------------------------------------- */

/** Producto con su singular y plural, y recurso con su singular y plural. */
interface MaxCtx {
  a: [string, string];
  b: [string, string];
  r1: [string, string];
  r2: [string, string];
  place: string;
}

const MAX_CTX: MaxCtx[] = [
  { a: ['mesa', 'mesas'], b: ['silla', 'sillas'], r1: ['hora de carpintería', 'horas de carpintería'], r2: ['hora de acabado', 'horas de acabado'], place: 'Un taller de muebles' },
  { a: ['pastel', 'pasteles'], b: ['pan', 'panes'], r1: ['minuto de horno', 'minutos de horno'], r2: ['minuto de amasado', 'minutos de amasado'], place: 'Una panadería' },
  { a: ['camisa', 'camisas'], b: ['pantalón', 'pantalones'], r1: ['metro de tela', 'metros de tela'], r2: ['hora de costura', 'horas de costura'], place: 'Un taller de ropa' },
];

/** «1 hora de acabado» / «3 horas de acabado». */
const qty = (n: number, t: [string, string]): string => `${n} ${n === 1 ? t[0] : t[1]}`;

function problemaVerbal(rng: Rng, level: Level): Problem {
  const kind: 'max' | 'min' = level === 3 && rng.bool() ? 'min' : 'max';
  const lp = genLP(rng, kind, level === 1 ? 1 : 2);
  const verts = lpVertices(lp, kind);
  const { m, n, best } = pickObjective(rng, verts, kind, level === 1 ? 5 : 9, false, [lp.px, lp.py]);
  const who = rng.pick(NAMES);
  const unitName = 'pesos';

  let statement: string;
  let modelVars: string;
  let labelA: string;
  let labelB: string;
  let labelZ: string;
  let closing: string;
  const [bx, by] = best;
  const word2 = kind === 'max' ? 'ganancia' : 'costo';
  if (kind === 'max') {
    const c = rng.pick(MAX_CTX);
    modelVars = r`$x$ = número de ${c.a[1]} y $y$ = número de ${c.b[1]}`;
    statement = r`${c.place} produce ${c.a[1]} y ${c.b[1]}. Cada ${c.a[0]} necesita ${qty(lp.a1, c.r1)} y ${qty(lp.a2, c.r2)}; cada ${c.b[0]} necesita ${qty(lp.b1, c.r1)} y ${qty(lp.b2, c.r2)}. Hay ${qty(lp.c1, c.r1)} y ${qty(lp.c2, c.r2)} disponibles. La ganancia es de ${qty(m, ['peso', 'pesos'])} por cada ${c.a[0]} y de ${qty(n, ['peso', 'pesos'])} por cada ${c.b[0]}. ¿Cuántas unidades de cada producto conviene producir para obtener la ganancia máxima y cuál es esa ganancia?`;
    labelA = r`Número de ${c.a[1]}`;
    labelB = r`Número de ${c.b[1]}`;
    labelZ = 'Ganancia máxima';
    closing = r`Conviene producir ${bx} ${bx === 1 ? c.a[0] : c.a[1]} y ${by} ${by === 1 ? c.b[0] : c.b[1]}, con una ganancia máxima de $${zOf(m, n, best)}$ pesos.`;
  } else {
    modelVars = r`$x$ = kilogramos del alimento A y $y$ = kilogramos del alimento B`;
    statement = r`${who} prepara una mezcla con dos alimentos. Cada kilogramo de A aporta ${plural(lp.a1, 'unidad', 'unidades')} de proteína y ${lp.a2} de vitaminas; cada kilogramo de B aporta ${lp.b1} de proteína y ${lp.b2} de vitaminas. La mezcla debe tener al menos ${lp.c1} unidades de proteína y al menos ${lp.c2} de vitaminas. El kilogramo de A cuesta ${qty(m, ['peso', 'pesos'])} y el de B, ${qty(n, ['peso', 'pesos'])}. ¿Cuántos kilogramos de cada alimento minimizan el costo y cuál es ese costo mínimo?`;
    labelA = 'Kilogramos de A';
    labelB = 'Kilogramos de B';
    labelZ = 'Costo mínimo';
    closing = r`Conviene usar ${bx} kg de A y ${by} kg de B, con un costo mínimo de $${zOf(m, n, best)}$ pesos.`;
  }
  const [i1, i2] = lpIneqs(lp, kind);
  const model = String.raw`\begin{cases} ${ineqTex(i1)} \\ ${ineqTex(i2)} \\ x \geq 0, \; y \geq 0 \end{cases} \qquad ${zTex(m, n)}`;
  const opt = optimizeSteps(lp, kind, m, n, best, r`La región factible es la zona sombreada de la figura; sus vértices son sus esquinas.`);

  return {
    variant: 'problema-verbal',
    statement,
    answer: ans.multi([
      [labelA, ans.num(bx)],
      [labelB, ans.num(by)],
      [labelZ, ans.num(zOf(m, n, best), { unit: unitName })],
    ]),
    answerLatex: r`x = ${bx}, \; y = ${by}, \; z = ${zOf(m, n, best)}`,
    oracle: { kind: 'value', expr: `${m}*x + ${n}*y`, at: { x: bx, y: by }, part: 2 },
    seconds: 240,
    calc: true,
    hints: [
      r`Define $x$ y $y$, escribe una desigualdad por cada recurso (o requisito) y la función que quieres optimizar.`,
      r`Después sigue el método de los vértices: halla las esquinas de la región factible y evalúa la función objetivo en cada una.`,
    ],
    solution: [
      step(
        r`**Modelo.** Sea ${modelVars}. Cada restricción sale de un recurso${kind === 'max' ? ' (no puedes usar más de lo disponible: $\\leq$)' : ' (debes alcanzar al menos el mínimo: $\\geq$)'}, y no puedes producir cantidades negativas. Se quiere ${kind === 'max' ? 'maximizar' : 'minimizar'} $z$ = ${word2}.`,
        model,
      ),
      ...opt,
      step(closing),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

const LESSON_LP: Ineq[] = [
  { a: 1, b: 2, c: 8, op: '<=' },
  { a: 3, b: 1, c: 9, op: '<=' },
  { a: 1, b: 0, c: 0, op: '>=' },
  { a: 0, b: 1, c: 0, op: '>=' },
];
const LESSON_WIN = { x: [-1, 7] as [number, number], y: [-1, 7] as [number, number] };

export default defineTopic({
  id: 'sistemas/programacion-lineal',

  lesson: {
    intro: r`La **programación lineal** busca el mejor valor (el mayor o el menor) de una cantidad, como una ganancia o un costo, cuando hay límites en los recursos. Los límites son desigualdades y definen una región llamada **región factible**. Lo importante es que el mejor valor siempre aparece en un **vértice** de esa región, así que basta evaluar la función en las esquinas y comparar.`,

    visual: {
      text: r`Cada desigualdad corta el plano; la zona donde todas se cumplen es la \azul{región factible}. Sus esquinas, en \morado{morado}, son los vértices. En el ejemplo, las restricciones son $\rojo{x + 2y \leq 8}$, $\verde{3x + y \leq 9}$, $x \geq 0$ y $y \geq 0$, y queremos el máximo de $z = 4x + 3y$.

En la segunda figura aparecen rectas de igual valor de $z$ (\naranja{$z = 12$}, \verde{$z = 17$} y \rojo{$z = 20$}). Todas tienen la misma inclinación y se van alejando del origen al crecer $z$. La última que todavía toca la región lo hace en una **esquina**: el punto $(2, 3)$ con $z = 17$. La recta \rojo{$z = 20$} ya no toca la región.`,
      figures: [
        {
          figure: graph({
            x: LESSON_WIN.x,
            y: LESSON_WIN.y,
            fns: [
              { expr: '(8 - x)/2', color: 'rojo' },
              { expr: '9 - 3x', color: 'verde' },
            ],
            areas: regionAreas(LESSON_LP, LESSON_WIN),
            points: [
              { x: 0, y: 0, color: 'morado', label: r`(0, 0)` },
              { x: 3, y: 0, color: 'morado', label: r`(3, 0)` },
              { x: 2, y: 3, color: 'morado', label: r`(2, 3)` },
              { x: 0, y: 4, color: 'morado', label: r`(0, 4)` },
            ],
            alt: `Región factible sombreada de azul, un cuadrilátero con vértices en cero coma cero, tres coma cero, dos coma tres y cero coma cuatro, limitado por una recta roja y una recta verde.`,
          }),
          caption: r`Región factible con sus cuatro vértices. En $(2, 3)$ se cruzan $\rojo{x + 2y = 8}$ y $\verde{3x + y = 9}$.`,
        },
        {
          figure: graph({
            x: LESSON_WIN.x,
            y: LESSON_WIN.y,
            areas: regionAreas(LESSON_LP, LESSON_WIN),
            fns: [
              { expr: '(12 - 4x)/3', color: 'naranja', dashed: true },
              { expr: '(17 - 4x)/3', color: 'verde' },
              { expr: '(20 - 4x)/3', color: 'rojo', dashed: true },
            ],
            points: [{ x: 2, y: 3, color: 'morado', label: r`(2, 3)` }],
            alt: `La misma región factible con tres rectas paralelas de igual valor de z: la naranja pasa por el interior, la verde toca solo el vértice dos coma tres y la roja queda fuera de la región.`,
          }),
          caption: r`Las rectas $4x + 3y = z$ son paralelas. La verde ($z = 17$) es la última que toca la región, justo en el vértice $(2, 3)$.`,
        },
        {
          figure: table({
            headers: [r`Vértice`, r`$z = 4x + 3y$`],
            rows: [
              [r`$(0, 0)$`, r`$0$`],
              [r`$(3, 0)$`, r`$12$`],
              [r`$(2, 3)$`, r`$17$`],
              [r`$(0, 4)$`, r`$12$`],
            ],
            alt: `Tabla con el valor de z en cada vértice: cero en el origen, doce en tres coma cero, diecisiete en dos coma tres y doce en cero coma cuatro. El máximo es diecisiete.`,
          }),
          caption: r`Evaluar $z$ en cada vértice basta: el máximo es $17$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que tienes un taller con tiempo y materiales limitados, y quieres ganar lo más posible. Cada límite es una desigualdad, y todos juntos dibujan una zona del plano que se llama región factible: las combinaciones que sí puedes producir. ' +
        'Ahora viene lo importante. Si lo que quieres maximizar es una expresión lineal, como cuatro equis más tres ye, la mejor combinación nunca está en medio de la región. Está siempre en una esquina. ' +
        'Piensa en una regla inclinada que se desliza sobre la zona, alejándose del origen. La última vez que toca la región, la toca en una esquina. ' +
        'Por eso el método es sencillo. Primero, encuentra las esquinas, resolviendo las rectas de dos en dos. Segundo, sustituye cada esquina en la función. Tercero, compara: el número más grande es el máximo, y el más chico es el mínimo. ' +
        'Y al final, contesta lo que te preguntan: el valor, y dónde ocurre.',
      mnemonic: 'Esquinas, evalúo, comparo: el mejor siempre está en un vértice.',
      selfTalk: '¿Por qué basta con probar las esquinas de la región factible y no todos los demás puntos?',
    },

    reading: {
      text: r`**Definición.** Un problema de **programación lineal** consiste en maximizar o minimizar una **función objetivo** lineal $z = mx + ny$ sujeta a **restricciones**: desigualdades lineales en $x$ y $y$ (casi siempre con $x \geq 0$, $y \geq 0$). El conjunto de puntos que cumplen todas las restricciones es la **región factible**.

**Teorema fundamental.** Si la región factible es un polígono (acotada), la función objetivo alcanza su máximo y su mínimo en **vértices** de la región. Si la región es no acotada, un máximo o un mínimo, cuando existe, también se alcanza en un vértice.

**Procedimiento (método de los vértices).**

1. Define las variables y escribe la función objetivo y las restricciones.
2. Dibuja la región factible.
3. Halla los vértices: cortes con los ejes que cumplan **todas** las restricciones y cruces de dos rectas frontera (resolviendo el sistema 2×2).
4. Evalúa $z$ en cada vértice.
5. El mayor valor es el máximo; el menor, el mínimo. Responde con el valor **y** con el punto donde ocurre.

**Notas.**

- Si dos vértices vecinos dan el mismo valor óptimo, también lo dan todos los puntos del lado que los une: hay infinitas soluciones óptimas.
- Con coeficientes de costo positivos y restricciones $\geq$, la región no está acotada hacia arriba, pero el mínimo existe y está en un vértice; el máximo no existe.
- Si las restricciones se contradicen, la región factible es vacía y el problema no tiene solución.
- Un corte con un eje solo es vértice si cumple las demás restricciones.`,
      terms: [
        { term: 'Función objetivo', def: r`La expresión lineal $z = mx + ny$ que se quiere maximizar o minimizar.` },
        { term: 'Restricciones', def: r`Desigualdades lineales que limitan los valores de $x$ y $y$.` },
        { term: 'Región factible', def: r`Conjunto de puntos que cumplen todas las restricciones a la vez.` },
        { term: 'Vértice', def: r`Esquina de la región factible: cruce de dos rectas frontera.` },
      ],
    },

    kinesthetic: {
      activity: r`En la exploración, la región factible de la lección está fija y la recta punteada es $mx + 3y = k$. **Predice** antes de mover: 1) con $m = 4$, sube $k$ poco a poco hasta que la recta apenas toque la región. ¿En qué punto la toca por última vez y cuánto vale $k$ ahí? 2) Cambia $m$ a $1$ y repite: ¿cambió el vértice? 3) Mira las lecturas de $z$ en cada vértice y busca el valor de $m$ para el que **dos vértices empatan en el valor máximo**. ¿Qué tienen en común la inclinación de la recta y el lado de la región que une esos vértices?`,
      explore: {
        params: [
          { name: 'm', label: 'm', min: 0, max: 6, step: 0.5, value: 4 },
          { name: 'k', label: 'k', min: 0, max: 24, step: 1, value: 12 },
        ],
        graph: graph({
          x: LESSON_WIN.x,
          y: LESSON_WIN.y,
          areas: regionAreas(LESSON_LP, LESSON_WIN),
          fns: [{ expr: '(k - m*x)/3', color: 'rojo', dashed: true }],
          points: [
            { x: 0, y: 0, color: 'morado' },
            { x: 3, y: 0, color: 'morado' },
            { x: 2, y: 3, color: 'morado' },
            { x: 0, y: 4, color: 'morado' },
          ],
          alt: `La región factible de la lección con sus cuatro vértices y una recta roja punteada de ecuación m por x más tres por y igual a k, que se mueve con los deslizadores.`,
        }),
        readouts: [
          { label: r`$z$ en $(0, 0)$`, expr: '0', decimals: 0 },
          { label: r`$z$ en $(3, 0)$`, expr: '3*m', decimals: 1 },
          { label: r`$z$ en $(2, 3)$`, expr: '2*m + 9', decimals: 0 },
          { label: r`$z$ en $(0, 4)$`, expr: '12', decimals: 0 },
        ],
        prompt: r`Para $z = mx + 3y$, el valor máximo es el **mayor** de las cuatro lecturas. Observa qué vértice gana cuando cambias $m$.`,
      },
    },

    formulas: [
      r`z = mx + ny \quad \text{(función objetivo)}`,
      r`\text{máximo o mínimo de } z \text{ en un vértice de la región factible}`,
    ],

    mistakes: [
      {
        wrong: r`«El vértice más lejano del origen es el máximo; no hace falta calcular los demás.»`,
        right: r`Evalúa $z$ en **todos** los vértices y compara.`,
        why: r`Lo que decide el óptimo es la inclinación de la función objetivo, no la distancia al origen. Con otros coeficientes, otro vértice gana.`,
      },
      {
        wrong: r`Responder «el máximo es $(2, 3)$».`,
        right: r`El máximo de $z$ es $17$, y se alcanza en $(2, 3)$.`,
        why: r`El punto dice **dónde** ocurre el óptimo; el valor óptimo es el número $z$ en ese punto. Revisa qué te pide el problema y responde con ambos si hace falta.`,
      },
      {
        wrong: r`Tomar como vértices todos los cortes con los ejes de las dos rectas, incluso los que quedan fuera de la región.`,
        right: r`Conserva solo los cortes que cumplen **todas** las desigualdades.`,
        why: r`Un punto de una recta frontera solo es vértice si pertenece a la región factible. Comprueba cada candidato en las demás restricciones.`,
      },
    ],

    realWorld: r`Empresas de manufactura, aerolíneas y hospitales usan programación lineal para decidir cuánto producir, cómo asignar personal o cómo mezclar ingredientes al menor costo con los recursos que tienen.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'maximizar':
        return optimizar(rng, level, 'max');
      case 'minimizar':
        return optimizar(rng, level, 'min');
      case 'problema-verbal':
        return problemaVerbal(rng, level);
      default:
        return verticesDados(rng, level);
    }
  },
});
