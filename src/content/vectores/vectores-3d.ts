/**
 * Vectores en el espacio: combinaciones lineales, magnitud, producto punto y ángulos.
 */
import { defineTopic, r, ans, step, fmt, graph, space, simplifySqrt, isPerfectSquare, roundTo } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  type V3,
  lengthAnswer,
  lengthTex,
  rawRoot,
  randV3,
  vadd,
  vdot,
  vnorm2,
  vscale,
  vsub,
  vzero,
  vecTex,
  ptTex,
} from './_vectores-b';

const VARIANTS = ['combinacion', 'magnitud', 'producto-punto', 'angulo'] as const;
type Variant = (typeof VARIANTS)[number];

const sq = (n: number): number => n * n;
const par = (n: number): string => (n < 0 ? `(${n})` : `${n}`);
const BU = r`\mathbf{u}`;
const BV = r`\mathbf{v}`;
const BW = r`\mathbf{w}`;
const NORM = (b: string): string => r`\|${b}\|`;

/** Cuaternas pitagóricas (a, b, c, d): a² + b² + c² = d². */
const QUADS: [number, number, number, number][] = [
  [1, 2, 2, 3],
  [2, 3, 6, 7],
  [1, 4, 8, 9],
  [4, 4, 7, 9],
  [2, 6, 9, 11],
  [6, 6, 7, 11],
  [2, 4, 4, 6],
];

function quadVector(rng: Rng, q: [number, number, number, number]): V3 {
  const c = rng.shuffle([q[0], q[1], q[2]]);
  return [c[0] * rng.sign(), c[1] * rng.sign(), c[2] * rng.sign()];
}

/** Texto de una suma de términos «a + b - c» a partir de números ya calculados. */
function sumLine(values: number[]): string {
  return values.map((v, i) => (i === 0 ? `${v}` : fmt.signed(v))).join(' ');
}

/** Vector no nulo. */
function nonzeroVec(rng: Rng, lo: number, hi: number, nz = false): V3 {
  for (let i = 0; i < 50; i++) {
    const v = randV3(rng, lo, hi, nz);
    if (!vzero(v)) return v;
  }
  return [1, 1, 1];
}

/** Explicación de cómo se simplifica la raíz del radicando n. */
function simplifyText(n: number): string {
  const sa = simplifySqrt(n);
  if (isPerfectSquare(n)) return r`Como $${n} = ${Math.sqrt(n)}^2$, la raíz es un entero.`;
  if (sa.coef > 1) return r`Extrae el cuadrado perfecto del radicando: $${n} = ${sq(sa.coef)} \cdot ${sa.radicand}$.`;
  return r`El radicando $${n}$ no tiene factores cuadrados, así que la raíz ya está simplificada.`;
}

/** `\sqrt{n}` y su simplificación, sin repetir cuando son iguales. */
function rootChain(n: number): string {
  const sa = simplifySqrt(n);
  return sa.coef === 1 && !isPerfectSquare(n) ? r`\sqrt{${n}}` : r`\sqrt{${n}} = ${lengthTex(n)}`;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: combinaciones lineales                                          */
/* -------------------------------------------------------------------------- */

function combinacion(rng: Rng, level: Level): Problem {
  const count = level === 3 ? 3 : 2;
  const names = [BU, BV, BW].slice(0, count);
  const range = level === 1 ? 3 : level === 2 ? 5 : 6;
  const vs: V3[] = names.map(() => nonzeroVec(rng, -range, range));
  let coefs: number[];
  if (level === 1) coefs = [1, rng.pick([1, -1])];
  else if (level === 2) coefs = [rng.intNZ(-4, 4, [1, -1]), rng.intNZ(-4, 4)];
  else coefs = [rng.intNZ(-3, 3), rng.intNZ(-3, 3), rng.intNZ(-3, 3)];
  const scaled = vs.map((v, i) => vscale(coefs[i], v));
  const res = scaled.reduce((acc, v) => vadd(acc, v), [0, 0, 0] as V3);
  const expr = fmt.terms(coefs.map((c, i) => [c, names[i]] as [number, string]));
  const defs = vs.map((v, i) => r`${names[i]} = ${vecTex(v)}`);
  const defText = count === 2 ? `$${defs[0]}$ y $${defs[1]}$` : `$${defs[0]}$, $${defs[1]}$ y $${defs[2]}$`;
  const trivial = coefs.every((c) => Math.abs(c) === 1);
  const askIdx = Math.max(0, coefs.findIndex((c) => Math.abs(c) !== 1));

  const comp = (i: number): string => sumLine(scaled.map((v) => v[i]));
  const steps = [];
  if (!trivial) {
    steps.push(
      step(
        r`Primero multiplica cada vector por su escalar: el escalar multiplica **cada** componente.`,
        coefs.map((c, i) => r`${fmt.coef(c, names[i])} = ${vecTex(scaled[i])}`).join(r`, \quad `),
        {
          prompt: r`¿Cuál es la primera componente de $${fmt.coef(coefs[askIdx], names[askIdx])}$?`,
          answer: ans.num(scaled[askIdx][0]),
        },
      ),
    );
  }
  steps.push(
    step(
      r`${trivial ? 'Opera' : 'Ahora suma'} componente a componente: primeras con primeras, segundas con segundas y terceras con terceras.`,
      r`${expr} = \langle ${comp(0)}, ${comp(1)}, ${comp(2)} \rangle`,
      { prompt: r`¿Cuál es la segunda componente del resultado?`, answer: ans.num(res[1]) },
    ),
    step(r`Resuelve cada suma.`, r`${expr} = ${vecTex(res)}`),
  );

  return {
    variant: 'combinacion',
    statement: r`Sean ${defText}. Calcula $${expr}$.`,
    answer: ans.vector(res),
    seconds: level === 1 ? 40 : level === 2 ? 70 : 110,
    hints: [
      r`Las operaciones se hacen componente a componente.`,
      trivial
        ? r`Suma (o resta) las primeras componentes, luego las segundas y luego las terceras.`
        : r`Multiplica primero cada vector por su escalar y después suma o resta los resultados.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: magnitud                                                        */
/* -------------------------------------------------------------------------- */

function magnitud(rng: Rng, level: Level): Problem {
  if (level === 1) {
    const v = quadVector(rng, rng.pick(QUADS));
    const n = vnorm2(v);
    return {
      variant: 'magnitud',
      statement: r`Calcula la magnitud del vector $${BV} = ${vecTex(v)}$.`,
      answer: lengthAnswer(n),
      oracle: { kind: 'value', expr: `sqrt(${sq(v[0])} + ${sq(v[1])} + ${sq(v[2])})` },
      seconds: 45,
      hints: [
        r`La magnitud es $\|${BV}\| = \sqrt{v_1^2 + v_2^2 + v_3^2}$.`,
        r`Eleva al cuadrado cada componente (un número negativo al cuadrado es positivo), suma y saca la raíz.`,
      ],
      solution: [
        step(
          r`La magnitud de un vector en el espacio es la raíz de la suma de los cuadrados de sus componentes (Pitágoras con tres términos).`,
          r`\|${BV}\| = \sqrt{v_1^{2} + v_2^{2} + v_3^{2}}`,
        ),
        step(
          r`Sustituye las componentes y eleva al cuadrado.`,
          r`\|${BV}\| = \sqrt{${fmt.paren(v[0])}^{2} + ${fmt.paren(v[1])}^{2} + ${fmt.paren(v[2])}^{2}} = \sqrt{${sq(v[0])} + ${sq(v[1])} + ${sq(v[2])}}`,
          { prompt: r`¿Cuánto vale la suma de los cuadrados?`, answer: ans.num(n) },
        ),
        step(r`Como $${n} = ${Math.sqrt(n)}^2$, la raíz es un entero.`, r`\|${BV}\| = \sqrt{${n}} = ${Math.sqrt(n)}`),
      ],
    };
  }

  if (level === 2) {
    let P: V3 = [0, 0, 0];
    let Q: V3 = [1, 2, 2];
    for (let i = 0; i < 100; i++) {
      P = randV3(rng, -5, 5);
      Q = randV3(rng, -5, 5);
      const d = vsub(Q, P);
      if (!vzero(d) && d.filter((c) => c === 0).length <= 1 && (!isPerfectSquare(vnorm2(d)) || rng.bool(0.25))) break;
    }
    const d = vsub(Q, P);
    const n = vnorm2(d);
    return {
      variant: 'magnitud',
      statement: r`Dados los puntos $P = ${ptTex(P)}$ y $Q = ${ptTex(Q)}$, halla el vector $\overrightarrow{PQ}$ y su magnitud. Si la magnitud no es entera, déjala como raíz simplificada.`,
      answer: ans.multi([
        [r`Vector $\overrightarrow{PQ}$`, ans.vector(d)],
        [r`Magnitud $\|\overrightarrow{PQ}\|$`, lengthAnswer(n)],
      ]),
      oracle: { kind: 'value', expr: `sqrt(${sq(d[0])} + ${sq(d[1])} + ${sq(d[2])})`, part: 1 },
      seconds: 80,
      hints: [
        r`El vector que va de $P$ a $Q$ se obtiene restando: $\overrightarrow{PQ} = Q - P$ (final menos inicio).`,
        r`Después aplica la fórmula de la magnitud al vector que obtuviste.`,
      ],
      solution: [
        step(
          r`El vector de $P$ a $Q$ se obtiene restando las coordenadas del punto inicial a las del punto final.`,
          r`\overrightarrow{PQ} = Q - P = \langle ${Q[0]} - ${fmt.paren(P[0])}, ${Q[1]} - ${fmt.paren(P[1])}, ${Q[2]} - ${fmt.paren(P[2])} \rangle = ${vecTex(d)}`,
          { prompt: r`¿Cuál es la primera componente de $\overrightarrow{PQ}$?`, answer: ans.num(d[0]) },
        ),
        step(
          r`La magnitud es la raíz de la suma de los cuadrados de las componentes.`,
          r`\|\overrightarrow{PQ}\| = \sqrt{${fmt.paren(d[0])}^{2} + ${fmt.paren(d[1])}^{2} + ${fmt.paren(d[2])}^{2}} = \sqrt{${n}}`,
          { prompt: r`¿Cuánto vale la suma de los cuadrados?`, answer: ans.num(n) },
        ),
        step(simplifyText(n), r`\|\overrightarrow{PQ}\| = ${lengthTex(n)}`),
      ],
    };
  }

  // nivel 3: magnitud de una combinación lineal
  let u: V3 = [1, 0, 0];
  let v: V3 = [0, 1, 0];
  let a = 2;
  let b = -1;
  let res: V3 = [2, -1, 0];
  for (let i = 0; i < 100; i++) {
    u = nonzeroVec(rng, -4, 4, true);
    v = nonzeroVec(rng, -4, 4, true);
    a = rng.intNZ(-3, 3, [1]);
    b = rng.intNZ(-3, 3);
    res = vadd(vscale(a, u), vscale(b, v));
    const n = vnorm2(res);
    if (!vzero(res) && !isPerfectSquare(n) && simplifySqrt(n).coef >= 1 && n > 5) break;
  }
  const n = vnorm2(res);
  const expr = fmt.terms([[a, BU], [b, BV]]);
  return {
    variant: 'magnitud',
    statement: r`Sean $${BU} = ${vecTex(u)}$ y $${BV} = ${vecTex(v)}$. Calcula la magnitud de $${expr}$. Si no es entera, déjala como raíz simplificada.`,
    answer: lengthAnswer(n),
    oracle: { kind: 'value', expr: `sqrt(${sq(res[0])} + ${sq(res[1])} + ${sq(res[2])})` },
    seconds: 120,
    hints: [
      r`Primero calcula el vector $${expr}$ componente a componente; después saca su magnitud.`,
      r`La magnitud de la combinación NO es la combinación de las magnitudes.`,
    ],
    solution: [
      step(
        r`Calcula el vector $${expr}$: multiplica cada vector por su escalar y suma componente a componente.`,
        r`${expr} = ${vecTex(res)}`,
        { prompt: r`¿Cuál es la primera componente de $${expr}$?`, answer: ans.num(res[0]) },
      ),
      step(
        r`Aplica la fórmula de la magnitud a ese vector.`,
        r`\|${expr}\| = \sqrt{${fmt.paren(res[0])}^{2} + ${fmt.paren(res[1])}^{2} + ${fmt.paren(res[2])}^{2}} = \sqrt{${n}}`,
        { prompt: r`¿Cuánto vale la suma de los cuadrados?`, answer: ans.num(n) },
      ),
      step(simplifyText(n), r`\|${expr}\| = ${rootChain(n)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: producto punto                                                  */
/* -------------------------------------------------------------------------- */

function productoPunto(rng: Rng, level: Level): Problem {
  const r0 = rng.next();
  const kind = level === 1 ? 'calcular' : level === 2 ? (r0 < 0.7 ? 'calcular' : 'clasificar') : r0 < 0.55 ? 'ortogonal-k' : r0 < 0.8 ? 'clasificar' : 'calcular';

  if (kind === 'calcular') {
    let u: V3 = [1, 2, 3];
    let v: V3 = [1, 1, 1];
    for (let i = 0; i < 100; i++) {
      const range = level === 1 ? 3 : level === 2 ? 5 : 7;
      u = nonzeroVec(rng, -range, range);
      v = nonzeroVec(rng, -range, range);
      const d = vdot(u, v);
      if (d !== 0 && (level === 1 || u.every((c) => c !== 0) || rng.bool(0.3))) break;
    }
    const d = vdot(u, v);
    const prods = [0, 1, 2].map((i) => u[i] * v[i]);
    return {
      variant: 'producto-punto',
      statement: r`Calcula el producto punto $${BU} \cdot ${BV}$ si $${BU} = ${vecTex(u)}$ y $${BV} = ${vecTex(v)}$.`,
      answer: ans.num(d),
      oracle: { kind: 'value', expr: `${par(u[0])}*${par(v[0])} + ${par(u[1])}*${par(v[1])} + ${par(u[2])}*${par(v[2])}` },
      seconds: level === 1 ? 35 : 60,
      hints: [
        r`El producto punto es un **número**: multiplica las componentes que ocupan la misma posición y suma los tres productos.`,
        r`$${BU} \cdot ${BV} = u_1 v_1 + u_2 v_2 + u_3 v_3$.`,
      ],
      solution: [
        step(
          r`Multiplica las componentes que ocupan la misma posición y suma los resultados. El producto punto da un número, no un vector.`,
          r`${BU} \cdot ${BV} = u_1 v_1 + u_2 v_2 + u_3 v_3`,
        ),
        step(
          r`Sustituye las componentes.`,
          r`${BU} \cdot ${BV} = ${fmt.paren(u[0])} \cdot ${fmt.paren(v[0])} + ${fmt.paren(u[1])} \cdot ${fmt.paren(v[1])} + ${fmt.paren(u[2])} \cdot ${fmt.paren(v[2])}`,
          { prompt: r`¿Cuánto vale el primer producto, $u_1 v_1$?`, answer: ans.num(prods[0]) },
        ),
        step(r`Resuelve los productos y suma.`, r`${BU} \cdot ${BV} = ${sumLine(prods)} = ${d}`),
      ],
    };
  }

  if (kind === 'clasificar') {
    const want = rng.pick(['agudo', 'recto', 'obtuso'] as const);
    let u: V3 = [1, 2, 3];
    let v: V3 = [1, 1, 1];
    for (let i = 0; i < 2000; i++) {
      u = nonzeroVec(rng, -5, 5);
      v = nonzeroVec(rng, -5, 5);
      const d = vdot(u, v);
      if (want === 'recto' && d === 0) break;
      if (want === 'agudo' && d >= 4) break;
      if (want === 'obtuso' && d <= -4) break;
    }
    const d = vdot(u, v);
    const prods = [0, 1, 2].map((i) => u[i] * v[i]);
    const idx = d > 0 ? 0 : d === 0 ? 1 : 2;
    const text =
      d > 0
        ? r`Como $${BU} \cdot ${BV} = ${d} > 0$, el coseno del ángulo es positivo y el ángulo es **agudo** (menor que $90^\circ$).`
        : d === 0
          ? r`Como $${BU} \cdot ${BV} = 0$, el coseno del ángulo es cero: el ángulo es **recto** y los vectores son ortogonales.`
          : r`Como $${BU} \cdot ${BV} = ${d} < 0$, el coseno del ángulo es negativo y el ángulo es **obtuso** (mayor que $90^\circ$).`;
    return {
      variant: 'producto-punto',
      statement: r`Sin calcular el ángulo, decide cómo es el ángulo entre $${BU} = ${vecTex(u)}$ y $${BV} = ${vecTex(v)}$.`,
      answer: ans.choice(
        [r`Agudo (menor que $90^\circ$)`, r`Recto ($90^\circ$)`, r`Obtuso (mayor que $90^\circ$)`],
        idx,
        { fixedOrder: true },
      ),
      seconds: 60,
      hints: [
        r`Calcula $${BU} \cdot ${BV}$. Como $\cos\theta = \dfrac{${BU} \cdot ${BV}}{\|${BU}\|\,\|${BV}\|}$ y las magnitudes son positivas, el signo de $\cos\theta$ es el del producto punto.`,
      ],
      solution: [
        step(
          r`Las magnitudes en el denominador de $\cos\theta$ son positivas, así que el signo del coseno (y por tanto el tipo de ángulo) lo da el producto punto.`,
        ),
        step(
          r`Calcula el producto punto.`,
          r`${BU} \cdot ${BV} = ${fmt.paren(u[0])} \cdot ${fmt.paren(v[0])} + ${fmt.paren(u[1])} \cdot ${fmt.paren(v[1])} + ${fmt.paren(u[2])} \cdot ${fmt.paren(v[2])} = ${sumLine(prods)} = ${d}`,
          { prompt: r`¿Cuánto vale $${BU} \cdot ${BV}$?`, answer: ans.num(d) },
        ),
        step(text),
      ],
    };
  }

  // ortogonal-k: hallar k para que u y v sean ortogonales
  let u: V3 = [2, 1, 1];
  let v: V3 = [1, 1, 1];
  let p = 1;
  let k = 1;
  let found = false;
  for (let i = 0; i < 3000 && !found; i++) {
    u = randV3(rng, -5, 5, true);
    v = randV3(rng, -5, 5, true);
    p = rng.int(0, 2);
    const rest = [0, 1, 2].filter((j) => j !== p).reduce((s, j) => s + u[j] * v[j], 0);
    if ((-rest) % v[p] !== 0) continue;
    k = -rest / v[p];
    if (k !== 0 && Math.abs(k) <= 8) found = true;
  }
  if (!found) {
    u = [2, 3, -1];
    v = [3, 1, 3];
    p = 1;
    k = -3; // 2·3 + k·1 + (−1)·3 = 3 + k = 0
  }
  const uk = [0, 1, 2].map((j) => (j === p ? 'k' : `${u[j]}`));
  const uTex = r`\langle ${uk.join(', ')} \rangle`;
  const known = [0, 1, 2].filter((j) => j !== p).map((j) => u[j] * v[j]);
  const knownSum = known[0] + known[1];
  const dotLine = [0, 1, 2].map((j) => (j === p ? `k \\cdot ${fmt.paren(v[j])}` : `${fmt.paren(u[j])} \\cdot ${fmt.paren(v[j])}`));
  const kTerm = fmt.coef(v[p], 'k');
  const eqLeft = fmt.terms([[v[p], 'k'], [knownSum, '']]);
  const kExpr = (j: number): string => (j === p ? `k*${par(v[j])}` : `${par(u[j])}*${par(v[j])}`);
  return {
    variant: 'producto-punto',
    statement: r`¿Para qué valor de $k$ son ortogonales los vectores $${BU} = ${uTex}$ y $${BV} = ${vecTex(v)}$?`,
    answer: ans.num(k),
    oracle: { kind: 'roots', lhs: `${kExpr(0)} + ${kExpr(1)} + ${kExpr(2)}`, rhs: '0', var: 'k' },
    seconds: 100,
    hints: [
      r`Dos vectores son ortogonales exactamente cuando su producto punto es $0$.`,
      r`Escribe $${BU} \cdot ${BV}$ en términos de $k$, iguálalo a $0$ y despeja $k$.`,
    ],
    solution: [
      step(
        r`Dos vectores son ortogonales (perpendiculares) cuando su producto punto vale $0$.`,
        r`${BU} \cdot ${BV} = 0`,
      ),
      step(
        r`Escribe el producto punto con $k$ y simplifica la parte numérica.`,
        r`${dotLine.join(' + ')} = ${eqLeft}`,
        { prompt: r`¿Cuánto suman los dos productos que no tienen $k$?`, answer: ans.num(knownSum) },
      ),
      step(
        r`Iguala a $0$ y despeja $k$.`,
        kTerm === 'k'
          ? r`${eqLeft} = 0 \quad\Longrightarrow\quad k = ${k}`
          : r`${eqLeft} = 0 \quad\Longrightarrow\quad ${kTerm} = ${-knownSum} \quad\Longrightarrow\quad k = ${k}`,
      ),
      step(
        r`Comprueba: con $k = ${k}$ el producto punto es $${[0, 1, 2].map((j) => (j === p ? `${fmt.paren(k)} \\cdot ${fmt.paren(v[j])}` : `${fmt.paren(u[j])} \\cdot ${fmt.paren(v[j])}`)).join(' + ')} = 0$.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: ángulo entre dos vectores                                       */
/* -------------------------------------------------------------------------- */

/** Pares con ángulo notable: 4(u·v)² = m·|u|²·|v|², m ∈ {0, 1, 2, 3}. */
function notablePair(rng: Rng, obtuse: boolean): { u: V3; v: V3; m: number; deg: number } {
  for (let attempt = 0; attempt < 60; attempt++) {
    const u = nonzeroVec(rng, -3, 3);
    const n1 = vnorm2(u);
    const cands: { v: V3; m: number; d: number }[] = [];
    for (let a = -4; a <= 4; a++)
      for (let b = -4; b <= 4; b++)
        for (let c = -4; c <= 4; c++) {
          const v: V3 = [a, b, c];
          if (vzero(v)) continue;
          const d = vdot(u, v);
          if (d < 0 && !obtuse) continue;
          const prod = n1 * vnorm2(v);
          for (const m of [0, 1, 2, 3]) if (4 * d * d === m * prod) cands.push({ v, m, d });
        }
    const nonRight = cands.filter((c) => c.m !== 0);
    // Casi siempre se busca un ángulo distinto de 90° (otro u si este no tiene pareja).
    if (nonRight.length === 0 && attempt < 40 && rng.bool(0.85)) continue;
    const pool = nonRight.length > 0 && (rng.bool(0.85) || cands.length === nonRight.length) ? nonRight : cands;
    if (pool.length === 0) continue;
    const pick = rng.pick(pool);
    const deg = pick.m === 0 ? 90 : pick.d > 0 ? { 1: 60, 2: 45, 3: 30 }[pick.m]! : { 1: 120, 2: 135, 3: 150 }[pick.m]!;
    return { u, v: pick.v, m: pick.m, deg };
  }
  return { u: [1, 0, 0], v: [1, 1, 0], m: 2, deg: 45 };
}

const COS_TEX: Record<number, string> = {
  0: '0',
  1: r`\frac{1}{2}`,
  2: r`\frac{\sqrt{2}}{2}`,
  3: r`\frac{\sqrt{3}}{2}`,
};

function angulo(rng: Rng, level: Level): Problem {
  const exact = level === 1 || (level === 2 && rng.bool(0.5));
  let u: V3 = [1, 2, 3];
  let v: V3 = [1, 1, 1];
  let deg = 0;
  let m = 0;
  if (exact) {
    const p = notablePair(rng, level !== 1);
    u = p.u;
    v = p.v;
    deg = p.deg;
    m = p.m;
  } else {
    for (let i = 0; i < 500; i++) {
      u = nonzeroVec(rng, -5, 5, true);
      v = nonzeroVec(rng, -5, 5, true);
      const c = vdot(u, v) / Math.sqrt(vnorm2(u) * vnorm2(v));
      if (Math.abs(c) < 0.05 || Math.abs(c) > 0.95) continue;
      if (level === 2 && c < 0) continue;
      if (level === 3 && c > 0 && rng.bool(0.6)) continue;
      break;
    }
  }
  const d = vdot(u, v);
  const n1 = vnorm2(u);
  const n2 = vnorm2(v);
  const cosVal = d / Math.sqrt(n1 * n2);
  const degExact = (Math.acos(cosVal) * 180) / Math.PI;
  const prods = [0, 1, 2].map((i) => u[i] * v[i]);

  const common = [
    step(
      r`El ángulo $\theta$ entre dos vectores no nulos cumple que su coseno es el producto punto dividido entre el producto de las magnitudes.`,
      r`\cos\theta = \frac{${BU} \cdot ${BV}}{\|${BU}\|\,\|${BV}\|}`,
    ),
    step(
      r`Calcula el producto punto.`,
      r`${BU} \cdot ${BV} = ${fmt.paren(u[0])} \cdot ${fmt.paren(v[0])} + ${fmt.paren(u[1])} \cdot ${fmt.paren(v[1])} + ${fmt.paren(u[2])} \cdot ${fmt.paren(v[2])} = ${sumLine(prods)} = ${d}`,
      { prompt: r`¿Cuánto vale $${BU} \cdot ${BV}$?`, answer: ans.num(d) },
    ),
    step(
      r`Calcula las magnitudes de los dos vectores.`,
      r`\|${BU}\| = \sqrt{${sq(u[0])} + ${sq(u[1])} + ${sq(u[2])}} = ${rootChain(n1)}, \qquad \|${BV}\| = \sqrt{${sq(v[0])} + ${sq(v[1])} + ${sq(v[2])}} = ${rootChain(n2)}`,
      { prompt: r`¿Cuánto vale $\|${BU}\|^2$?`, answer: ans.num(n1) },
    ),
  ];

  if (exact) {
    return {
      variant: 'angulo',
      statement: r`Halla el ángulo $\theta$ entre $${BU} = ${vecTex(u)}$ y $${BV} = ${vecTex(v)}$. Escribe la respuesta en grados (es un ángulo notable).`,
      answer: ans.num(deg, { unit: '°' }),
      oracle: { kind: 'value', expr: `acos(${par(d)}/(sqrt(${n1})*sqrt(${n2})))*180/pi` },
      seconds: 120,
      hints: [
        r`Usa $\cos\theta = \dfrac{${BU} \cdot ${BV}}{\|${BU}\|\,\|${BV}\|}$ y simplifica el cociente.`,
        r`El valor del coseno que obtendrás es uno de los de los ángulos especiales ($0$, $\frac{1}{2}$, $\frac{\sqrt{2}}{2}$, $\frac{\sqrt{3}}{2}$ o sus negativos).`,
      ],
      solution: [
        ...common,
        step(
          r`Sustituye y simplifica: el cociente es un valor conocido del coseno.`,
          r`\cos\theta = \frac{${d}}{${rawRoot(n1)} \cdot ${rawRoot(n2)}} = ${d < 0 ? '-' : ''}${COS_TEX[m]}`,
        ),
        step(
          r`Busca el ángulo entre $0^\circ$ y $180^\circ$ cuyo coseno vale eso.`,
          r`\theta = ${deg}^\circ`,
        ),
      ],
    };
  }

  const cosShow = fmt.dec(cosVal, 4);
  return {
    variant: 'angulo',
    statement: r`Halla el ángulo $\theta$ entre $${BU} = ${vecTex(u)}$ y $${BV} = ${vecTex(v)}$. Escribe la respuesta en grados, redondeada a un decimal.`,
    answer: ans.rounded(degExact, 1, { unit: '°' }),
    oracle: { kind: 'value', expr: `acos(${par(d)}/(sqrt(${n1})*sqrt(${n2})))*180/pi` },
    calc: true,
    seconds: 150,
    hints: [
      r`Usa $\cos\theta = \dfrac{${BU} \cdot ${BV}}{\|${BU}\|\,\|${BV}\|}$ y después el coseno inverso con la calculadora (en modo grados).`,
      r`No redondees el coseno antes de aplicar el coseno inverso: usa el valor completo de la calculadora.`,
    ],
    solution: [
      ...common,
      step(
        r`Sustituye. Con la calculadora, el cociente vale aproximadamente $${cosShow}$.`,
        r`\cos\theta = \frac{${d}}{${rawRoot(n1)} \cdot ${rawRoot(n2)}} \approx ${cosShow}`,
      ),
      step(
        r`Aplica el coseno inverso (modo grados) al cociente completo, sin redondear antes.`,
        r`\theta = \arccos\left( \frac{${d}}{\sqrt{${n1}}\,\sqrt{${n2}}} \right) \approx ${fmt.dec(roundTo(degExact, 1), 1)}^\circ`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'vectores/vectores-3d',

  lesson: {
    intro: r`Un vector en el espacio tiene tres componentes $\langle a, b, c \rangle$, y todo lo que sabes de los vectores del plano sigue valiendo con una componente más: se suman y se multiplican por escalares componente a componente, y su magnitud sale de Pitágoras con tres términos. El **producto punto** $\mathbf{u} \cdot \mathbf{v}$ mide qué tanto apuntan en la misma dirección; con él obtienes el ángulo entre dos vectores y sabes si son perpendiculares.`,

    visual: {
      text: r`En la primera figura, el vector $\mathbf{v} = \langle \naranja{2}, \verde{3}, \rojo{6} \rangle$ se descompone en tres pasos que forman una caja: \naranja{2} en $x$, \verde{3} en $y$ y \rojo{6} en $z$. Su longitud es la diagonal de esa caja:

$$\|\mathbf{v}\| = \sqrt{\naranja{2}^2 + \verde{3}^2 + \rojo{6}^2} = \sqrt{49} = 7$$

La segunda figura muestra la suma: el vector \verde{verde} empieza donde termina el \azul{azul}, y la suma \rojo{roja} va del origen al final. Cada componente de la suma es la suma de las componentes.

La tercera figura muestra el ángulo $\theta$ entre dos vectores (siempre viven en un mismo plano). Cuando $\theta$ es agudo el producto punto es positivo; si $\theta = 90^\circ$ vale cero; si es obtuso, es negativo.`,
      figures: [
        {
          figure: space({
            x: [0, 3],
            y: [0, 4],
            z: [0, 7],
            vectors: [
              { from: [0, 0, 0], to: [2, 0, 0], color: 'naranja' },
              { from: [2, 0, 0], to: [2, 3, 0], color: 'verde' },
              { from: [2, 3, 0], to: [2, 3, 6], color: 'rojo' },
              { from: [0, 0, 0], to: [2, 3, 6], color: 'azul', label: r`\mathbf{v}` },
            ],
            alt: 'Un vector azul en el espacio, del origen al punto dos, tres, seis, y los tres tramos que forman una caja: naranja de dos en x, verde de tres en y y rojo de seis hacia arriba.',
          }),
          caption: r`El vector $\mathbf{v}$ es la diagonal de la caja de aristas \naranja{2}, \verde{3} y \rojo{6}: mide $7$.`,
        },
        {
          figure: space({
            x: [0, 4],
            y: [0, 4],
            z: [0, 4],
            vectors: [
              { from: [0, 0, 0], to: [2, 1, 1], color: 'azul', label: r`\mathbf{u}` },
              { from: [2, 1, 1], to: [3, 3, 3], color: 'verde', label: r`\mathbf{v}` },
              { from: [0, 0, 0], to: [3, 3, 3], color: 'rojo', label: r`\mathbf{u} + \mathbf{v}` },
            ],
            alt: 'Dos vectores en el espacio puestos uno a continuación del otro: uno azul del origen al punto dos, uno, uno, y uno verde de ahí al punto tres, tres, tres. El vector rojo va directo del origen al punto tres, tres, tres.',
          }),
          caption: r`$\langle 2, 1, 1 \rangle + \langle 1, 2, 2 \rangle = \langle 3, 3, 3 \rangle$: la suma de vectores es la suma de componentes.`,
        },
        {
          figure: graph({
            x: [-1, 6],
            y: [-1, 5],
            equalAspect: true,
            axes: false,
            grid: false,
            segments: [
              { from: [0, 0], to: [5, 0], color: 'azul', arrow: true, label: r`\mathbf{u}` },
              { from: [0, 0], to: [2, 3.4641], color: 'verde', arrow: true, label: r`\mathbf{v}` },
            ],
            arcs: [{ cx: 0, cy: 0, r: 1.3, from: 0, to: 'pi/3', color: 'rojo', label: r`\theta` }],
            alt: 'Dos flechas que parten del mismo punto: una azul horizontal hacia la derecha y una verde inclinada hacia arriba, con un arco rojo entre ellas que marca el ángulo theta.',
          }),
          caption: r`El ángulo $\theta$ entre $\mathbf{u}$ y $\mathbf{v}$ cumple $\cos\theta = \dfrac{\mathbf{u} \cdot \mathbf{v}}{\|\mathbf{u}\|\,\|\mathbf{v}\|}$.`,
        },
      ],
    },

    auditory: {
      script:
        'En el espacio, un vector tiene tres números: cuánto avanza en cada dirección. Para sumar dos vectores, sumas las primeras componentes, luego las segundas y luego las terceras. Multiplicar por un número es estirar o encoger: todas las componentes se multiplican por ese número. ' +
        'Para saber qué tan largo es un vector, elevas al cuadrado cada componente, las sumas y sacas la raíz cuadrada. Es el teorema de Pitágoras con un sumando más. ' +
        'El producto punto de dos vectores es un solo número, no otro vector: multiplicas componente con componente y sumas los tres resultados. Si ese número es cero, los vectores son perpendiculares. Si es positivo, el ángulo entre ellos es agudo; si es negativo, es obtuso. ' +
        'Y para calcular el ángulo, divides el producto punto entre el producto de las dos longitudes. Eso te da el coseno del ángulo, y con el coseno inverso obtienes el ángulo.',
      mnemonic: 'Producto punto cero, ángulo recto.',
      selfTalk: '¿Cómo le explicarías a alguien por qué, si el producto punto de dos vectores es negativo, el ángulo entre ellos es mayor que un ángulo recto?',
    },

    reading: {
      text: r`**Definición.** Un vector en el espacio es una terna $\mathbf{v} = \langle v_1, v_2, v_3 \rangle$. Si $P$ y $Q$ son puntos, el vector de $P$ a $Q$ es $\overrightarrow{PQ} = Q - P$ (final menos inicio).

**Operaciones.** Para $\mathbf{u} = \langle u_1, u_2, u_3 \rangle$, $\mathbf{v} = \langle v_1, v_2, v_3 \rangle$ y un escalar $c$:

$$\mathbf{u} + \mathbf{v} = \langle u_1 + v_1, u_2 + v_2, u_3 + v_3 \rangle, \qquad c\,\mathbf{v} = \langle c v_1, c v_2, c v_3 \rangle.$$

**Magnitud.** $\|\mathbf{v}\| = \sqrt{v_1^2 + v_2^2 + v_3^2}$.

**Producto punto.** $\mathbf{u} \cdot \mathbf{v} = u_1 v_1 + u_2 v_2 + u_3 v_3$, que es un número. Si $\mathbf{u}$ y $\mathbf{v}$ son no nulos y $\theta \in [0^\circ, 180^\circ]$ es el ángulo entre ellos:

$$\mathbf{u} \cdot \mathbf{v} = \|\mathbf{u}\|\,\|\mathbf{v}\| \cos\theta, \qquad \cos\theta = \frac{\mathbf{u} \cdot \mathbf{v}}{\|\mathbf{u}\|\,\|\mathbf{v}\|}.$$

**Procedimiento para hallar el ángulo.**

1. Calcula $\mathbf{u} \cdot \mathbf{v}$.
2. Calcula $\|\mathbf{u}\|$ y $\|\mathbf{v}\|$.
3. Divide para obtener $\cos\theta$.
4. Aplica $\theta = \arccos(\cdot)$ (que da un valor entre $0^\circ$ y $180^\circ$).

**Notas.**

- $\mathbf{u} \cdot \mathbf{v} = 0$ si y solo si $\mathbf{u}$ y $\mathbf{v}$ son ortogonales (suponiendo ambos no nulos); si $\mathbf{u} \cdot \mathbf{v} > 0$ el ángulo es agudo y si $\mathbf{u} \cdot \mathbf{v} < 0$ es obtuso.
- El vector cero no tiene dirección: el ángulo con él no está definido.
- La magnitud de una suma no es la suma de las magnitudes: $\|\mathbf{u} + \mathbf{v}\| \neq \|\mathbf{u}\| + \|\mathbf{v}\|$ en general.`,
      terms: [
        { term: 'Componentes', def: r`Los tres números $\langle v_1, v_2, v_3 \rangle$ que dicen cuánto avanza un vector en las direcciones $x$, $y$ y $z$.` },
        { term: 'Producto punto', def: r`Número que se obtiene al sumar los productos de las componentes correspondientes de dos vectores.` },
        { term: 'Vectores ortogonales', def: r`Vectores que forman un ángulo de $90^\circ$; su producto punto es $0$.` },
      ],
    },

    kinesthetic: {
      activity: r`**Con el deslizador.** Fija $\mathbf{u} = \langle 4, 0 \rangle$ y mueve $\mathbf{v}$ (de magnitud $3$) cambiando el ángulo $a$. Antes de mover, **predice**: ¿para qué ángulo el producto punto es máximo? ¿para cuál vale cero? ¿qué signo tiene cuando el ángulo pasa de $90^\circ$? Compruébalo con las lecturas.

**Con una caja.** Toma un dado o una caja en forma de cubo y coloca una esquina como origen. La arista a lo largo de $x$ es $\mathbf{u} = \langle 1, 0, 0 \rangle$ y la diagonal de la caja es $\mathbf{v} = \langle 1, 1, 1 \rangle$. Calcula en papel el ángulo entre ambos y luego mídelo con un transportador entre la arista y la diagonal (aprieta un hilo a lo largo de la diagonal). ¿Coinciden? (Pista: debe quedar cerca de $54.7^\circ$.)`,
      explore: {
        params: [{ name: 'a', label: r`a`, min: 0, max: 180, step: 15, value: 60 }],
        graph: graph({
          x: [-4, 6],
          y: [-1, 5],
          equalAspect: true,
          segments: [
            { from: [0, 0], to: [4, 0], color: 'azul', arrow: true, label: r`\mathbf{u}` },
            { from: [0, 0], to: ['3*cos(a*pi/180)', '3*sin(a*pi/180)'], color: 'verde', arrow: true, label: r`\mathbf{v}` },
          ],
          arcs: [{ cx: 0, cy: 0, r: 1, from: 0, to: 'a*pi/180', color: 'rojo' }],
          alt: 'Una flecha azul horizontal de longitud cuatro y una flecha verde de longitud tres que gira según el ángulo a, con un arco rojo que marca el ángulo entre ellas.',
        }),
        readouts: [
          { label: r`Ángulo $\theta$ (grados)`, expr: 'a', decimals: 0 },
          { label: r`$\cos\theta$`, expr: 'cos(a*pi/180)', decimals: 3 },
          { label: r`$\mathbf{u} \cdot \mathbf{v}$`, expr: '12*cos(a*pi/180)', decimals: 2 },
        ],
        prompt: r`El producto punto es $\|\mathbf{u}\|\,\|\mathbf{v}\|\cos\theta = 4 \cdot 3 \cdot \cos\theta$. Busca el ángulo donde cambia de signo.`,
      },
    },

    formulas: [
      r`\mathbf{u} \cdot \mathbf{v} = u_1 v_1 + u_2 v_2 + u_3 v_3`,
      r`\|\mathbf{v}\| = \sqrt{v_1^2 + v_2^2 + v_3^2}`,
      r`\cos\theta = \frac{\mathbf{u} \cdot \mathbf{v}}{\|\mathbf{u}\|\,\|\mathbf{v}\|}`,
      r`\overrightarrow{PQ} = Q - P`,
    ],

    mistakes: [
      {
        wrong: r`$\langle 1, 2, 3 \rangle \cdot \langle 4, 5, 6 \rangle = \langle 4, 10, 18 \rangle$`,
        right: r`$\langle 1, 2, 3 \rangle \cdot \langle 4, 5, 6 \rangle = 4 + 10 + 18 = 32$`,
        why: r`El producto punto es un **número**: después de multiplicar componente a componente hay que sumar los tres productos.`,
      },
      {
        wrong: r`$\|\langle 2, 3, 6 \rangle\| = \sqrt{2 + 3 + 6} = \sqrt{11}$`,
        right: r`$\|\langle 2, 3, 6 \rangle\| = \sqrt{2^2 + 3^2 + 6^2} = \sqrt{49} = 7$`,
        why: r`Se olvidó elevar cada componente al cuadrado. Recuerda que es Pitágoras: primero cuadrados, luego suma y al final la raíz.`,
      },
      {
        wrong: r`$\theta = \dfrac{\mathbf{u} \cdot \mathbf{v}}{\|\mathbf{u}\|\,\|\mathbf{v}\|}$`,
        right: r`$\cos\theta = \dfrac{\mathbf{u} \cdot \mathbf{v}}{\|\mathbf{u}\|\,\|\mathbf{v}\|}$, y después $\theta = \arccos(\cdot)$`,
        why: r`El cociente es el **coseno** del ángulo, no el ángulo. Falta el último paso: el coseno inverso.`,
      },
    ],

    realWorld: r`En gráficos por computadora, la luz sobre una superficie se calcula con el producto punto entre la dirección de la luz y la perpendicular a la superficie; en física, el trabajo de una fuerza también se calcula con un producto punto.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'magnitud':
        return magnitud(rng, level);
      case 'producto-punto':
        return productoPunto(rng, level);
      case 'angulo':
        return angulo(rng, level);
      default:
        return combinacion(rng, level);
    }
  },
});
