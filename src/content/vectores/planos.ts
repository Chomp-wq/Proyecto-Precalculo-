/**
 * Planos en el espacio: ecuación a partir de un punto y un vector normal, o de tres puntos.
 */
import { defineTopic, r, ans, step, fmt, graph, space } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  type V3,
  VARS3,
  paramLineTex,
  planeLhsExpr,
  planeLhsTex,
  ptTex,
  randV3,
  shiftTex,
  symLineTex,
  vcross,
  vdot,
  vecTex,
  vgcd,
  vscale,
  vsub,
  vzero,
} from './_vectores-b';

const VARIANTS = ['punto-normal', 'tres-puntos', 'perpendicular-recta', 'punto-en-plano'] as const;
type Variant = (typeof VARIANTS)[number];

const BN = r`\mathbf{n}`;
const AXES = ['x', 'y', 'z'] as const;
const par = (n: number): string => (n < 0 ? `(${n})` : `${n}`);

/** Texto de una suma «a + b - c» a partir de números ya calculados. */
function sumLine(values: number[]): string {
  return values.map((v, i) => (i === 0 ? `${v}` : fmt.signed(v))).join(' ');
}

/** Respuesta: `ax + by + cz = d` con equivalencia implícita (cualquier múltiplo). */
function planeAnswer(n: V3, d: number) {
  return ans.eq(planeLhsExpr(n), `${d}`, 'implicit', VARS3);
}

/** Vector normal no nulo, con a lo más `maxZeros` componentes nulas. */
function normalVec(rng: Rng, lo: number, hi: number, maxZeros: number): V3 {
  for (let i = 0; i < 100; i++) {
    const n = randV3(rng, lo, hi);
    if (!vzero(n) && n.filter((c) => c === 0).length <= maxZeros) return n;
  }
  return [1, 2, 3];
}

/** Pasos que llevan de un punto y una normal a la ecuación del plano. */
function planeSteps(P: V3, n: V3, opts: { reduced?: string; point?: string } = {}): SolutionStep[] {
  const pn = opts.point ?? 'P_0';
  const zeroNote = n.some((c) => c === 0) ? ' Los términos con coeficiente $0$ desaparecen.' : '';
  const d = vdot(n, P);
  const shifted = fmt.terms(n.map((c, i) => [c, P[i] === 0 ? AXES[i] : `(${shiftTex(AXES[i], P[i])})`] as [number, string]));
  const prods = [0, 1, 2].map((i) => n[i] * P[i]);
  const steps: SolutionStep[] = [
    step(
      r`Un punto $(x, y, z)$ está en el plano si el vector que va de $${pn}$ a él es perpendicular a la normal: su producto punto con $\mathbf{n}$ es $0$.`,
      r`\mathbf{n} \cdot \langle x - x_0,\, y - y_0,\, z - z_0 \rangle = 0`,
    ),
    step(
      r`Sustituye $${pn} = ${ptTex(P)}$ y $\mathbf{n} = ${vecTex(n)}$.${zeroNote}`,
      r`${shifted} = 0`,
    ),
    step(
      r`Desarrolla y pasa la constante al otro lado: queda $ax + by + cz = d$, con $d = \mathbf{n} \cdot ${pn}$.`,
      r`d = ${fmt.paren(n[0])} \cdot ${fmt.paren(P[0])} + ${fmt.paren(n[1])} \cdot ${fmt.paren(P[1])} + ${fmt.paren(n[2])} \cdot ${fmt.paren(P[2])} = ${sumLine(prods)} = ${d}`,
      { prompt: r`¿Cuánto vale $d = \mathbf{n} \cdot ${pn}$?`, answer: ans.num(d) },
    ),
    step(
      opts.reduced
        ? r`Escribe la ecuación del plano. ${opts.reduced}`
        : r`Escribe la ecuación del plano: los coeficientes de $x$, $y$ y $z$ son las componentes de la normal.`,
      r`${planeLhsTex(n)} = ${d}`,
    ),
  ];
  return steps;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: punto y vector normal                                           */
/* -------------------------------------------------------------------------- */

function puntoNormal(rng: Rng, level: Level): Problem {
  if (level === 3) {
    // Plano mediador del segmento AB: pasa por el punto medio y es perpendicular a AB.
    const M: V3 = randV3(rng, -4, 4);
    const e = normalVec(rng, -3, 3, 1);
    const A: V3 = [M[0] - e[0], M[1] - e[1], M[2] - e[2]];
    const B: V3 = [M[0] + e[0], M[1] + e[1], M[2] + e[2]];
    const n = vscale(2, e);
    const d = vdot(e, M);
    return {
      variant: 'punto-normal',
      statement: r`Escribe la ecuación del plano que es perpendicular al segmento $AB$ y pasa por su punto medio, con $A = ${ptTex(A)}$ y $B = ${ptTex(B)}$.`,
      answer: planeAnswer(e, d),
      seconds: 150,
      hints: [
        r`Un vector normal del plano es el que va de $A$ a $B$ (perpendicular al plano). El punto por el que pasa es el punto medio de $AB$.`,
        r`Con el punto medio y el vector normal, usa $a(x - x_0) + b(y - y_0) + c(z - z_0) = 0$.`,
      ],
      solution: [
        step(
          r`El plano debe pasar por el punto medio $M$ de $AB$: se promedian las coordenadas.`,
          r`M = ${ptTex(M)}`,
          { prompt: r`¿Cuál es la coordenada $x$ del punto medio?`, answer: ans.num(M[0]) },
        ),
        step(
          r`El plano es perpendicular a $AB$, así que $\overrightarrow{AB} = B - A$ es un vector normal.`,
          r`\mathbf{n} = \overrightarrow{AB} = ${vecTex(n)}`,
          { prompt: r`¿Cuál es la primera componente de $\overrightarrow{AB}$?`, answer: ans.num(n[0]) },
        ),
        ...planeSteps(M, n, { point: 'M' }),
        step(
          r`Todos los coeficientes tienen el factor común $2$; al dividir entre $2$ la ecuación sigue describiendo el mismo plano y es más simple.`,
          r`${planeLhsTex(e)} = ${d}`,
        ),
      ],
    };
  }
  const P: V3 = level === 1 ? randV3(rng, 0, 4) : randV3(rng, -5, 5);
  const n: V3 = level === 1 ? [rng.int(1, 4), rng.int(1, 4), rng.int(1, 4)] : normalVec(rng, -5, 5, rng.bool(0.3) ? 1 : 0);
  const d = vdot(n, P);
  return {
    variant: 'punto-normal',
    statement: r`Escribe la ecuación del plano que pasa por el punto $P_0 = ${ptTex(P)}$ y tiene vector normal $${BN} = ${vecTex(n)}$.`,
    answer: planeAnswer(n, d),
    seconds: level === 1 ? 70 : 90,
    hints: [
      r`Un punto $(x, y, z)$ está en el plano cuando $\mathbf{n} \cdot \langle x - x_0, y - y_0, z - z_0 \rangle = 0$.`,
      r`Desarrolla: la ecuación queda $ax + by + cz = d$, con $(a, b, c)$ la normal y $d = \mathbf{n} \cdot P_0$.`,
    ],
    solution: planeSteps(P, n),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: plano por tres puntos                                           */
/* -------------------------------------------------------------------------- */

function tresPuntos(rng: Rng, level: Level): Problem {
  const lo = level === 1 ? 0 : -4;
  const hi = level === 1 ? 4 : level === 2 ? 4 : 5;
  let P: V3 = [0, 0, 0];
  let Q: V3 = [1, 0, 0];
  let R: V3 = [0, 1, 0];
  let n0: V3 = [0, 0, 1];
  for (let i = 0; i < 3000; i++) {
    P = randV3(rng, lo, hi);
    Q = randV3(rng, lo, hi);
    R = randV3(rng, lo, hi);
    n0 = vcross(vsub(Q, P), vsub(R, P));
    if (vzero(n0)) continue;
    if (vsub(Q, P).some((c) => c === 0) || vsub(R, P).some((c) => c === 0)) continue;
    const mx = Math.max(...n0.map(Math.abs));
    const g = vgcd(n0);
    if (level === 1 && (mx > 10 || g !== 1)) continue;
    if (level === 2 && (mx > 20 || g !== 1)) continue;
    if (level === 3 && (mx > 36 || (g === 1 && rng.bool(0.6)))) continue;
    break;
  }
  const u = vsub(Q, P);
  const v = vsub(R, P);
  const g = vgcd(n0);
  const n = vscale(1 / g, n0);
  const d = vdot(n, P);
  const t = (a: number, b: number, c: number, e: number): string =>
    `${fmt.paren(u[a])} \\cdot ${fmt.paren(v[b])} - ${fmt.paren(u[c])} \\cdot ${fmt.paren(v[e])} = ${sumLine([u[a] * v[b], -(u[c] * v[e])])}`;
  const steps: SolutionStep[] = [
    step(
      r`Dos vectores contenidos en el plano son $\overrightarrow{PQ}$ y $\overrightarrow{PR}$ (final menos inicio). Su producto cruz será perpendicular al plano.`,
      r`\overrightarrow{PQ} = ${vecTex(u)}, \qquad \overrightarrow{PR} = ${vecTex(v)}`,
      { prompt: r`¿Cuál es la primera componente de $\overrightarrow{PQ}$?`, answer: ans.num(u[0]) },
    ),
    step(
      r`Calcula la normal como producto cruz de esos dos vectores.`,
      r`\begin{aligned} n_1 &= ${t(1, 2, 2, 1)} = ${n0[0]} \\ n_2 &= ${t(2, 0, 0, 2)} = ${n0[1]} \\ n_3 &= ${t(0, 1, 1, 0)} = ${n0[2]} \end{aligned}`,
      { prompt: r`Con $\mathbf{n} = \overrightarrow{PQ} \times \overrightarrow{PR}$, ¿cuánto vale su primera componente, $n_1$?`, answer: ans.num(n0[0]) },
    ),
  ];
  if (g > 1) {
    steps.push(
      step(
        r`Todas las componentes son múltiplos de $${g}$. Divide entre $${g}$: la normal sigue apuntando en la misma dirección y los números quedan más pequeños.`,
        r`\mathbf{n} = ${vecTex(n)}`,
      ),
    );
  }
  steps.push(
    step(
      r`Usa $P$ como punto del plano: $d = \mathbf{n} \cdot P$.`,
      r`d = ${fmt.paren(n[0])} \cdot ${fmt.paren(P[0])} + ${fmt.paren(n[1])} \cdot ${fmt.paren(P[1])} + ${fmt.paren(n[2])} \cdot ${fmt.paren(P[2])} = ${sumLine([n[0] * P[0], n[1] * P[1], n[2] * P[2]])} = ${d}`,
      { prompt: r`¿Cuánto vale $d = \mathbf{n} \cdot P$?`, answer: ans.num(d) },
    ),
    step(
      r`La ecuación del plano es $ax + by + cz = d$ con la normal en los coeficientes.`,
      r`${planeLhsTex(n)} = ${d}`,
    ),
    step(
      r`Comprueba con $Q = ${ptTex(Q)}$: debe satisfacer la ecuación.`,
      r`${fmt.paren(n[0])} \cdot ${fmt.paren(Q[0])} + ${fmt.paren(n[1])} \cdot ${fmt.paren(Q[1])} + ${fmt.paren(n[2])} \cdot ${fmt.paren(Q[2])} = ${vdot(n, Q)} = ${d} \quad \checkmark`,
    ),
  );
  return {
    variant: 'tres-puntos',
    statement: r`Escribe la ecuación del plano que pasa por los puntos $P = ${ptTex(P)}$, $Q = ${ptTex(Q)}$ y $R = ${ptTex(R)}$.`,
    answer: planeAnswer(n, d),
    seconds: level === 1 ? 150 : 200,
    hints: [
      r`Forma dos vectores dentro del plano restando puntos, por ejemplo $\overrightarrow{PQ}$ y $\overrightarrow{PR}$. Su producto cruz es un vector normal.`,
      r`Con la normal $(a, b, c)$ y el punto $P$, la ecuación es $ax + by + cz = d$ con $d = \mathbf{n} \cdot P$.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: plano perpendicular a una recta                                 */
/* -------------------------------------------------------------------------- */

function perpendicularRecta(rng: Rng, level: Level): Problem {
  const P: V3 = level === 1 ? randV3(rng, 0, 4) : randV3(rng, -5, 5);
  if (level === 3) {
    // La recta pasa por A y B
    let A: V3 = [0, 0, 0];
    let B: V3 = [1, 2, 3];
    for (let i = 0; i < 100; i++) {
      A = randV3(rng, -4, 4);
      B = randV3(rng, -4, 4);
      const d = vsub(B, A);
      if (!vzero(d) && Math.max(...d.map(Math.abs)) <= 8 && vgcd(d) === 1) break;
    }
    const n = vsub(B, A);
    const d = vdot(n, P);
    return {
      variant: 'perpendicular-recta',
      statement: r`Escribe la ecuación del plano que pasa por $P_0 = ${ptTex(P)}$ y es perpendicular a la recta que pasa por $A = ${ptTex(A)}$ y $B = ${ptTex(B)}$.`,
      answer: planeAnswer(n, d),
      seconds: 120,
      hints: [
        r`Si una recta es perpendicular a un plano, su vector director es un vector normal del plano.`,
        r`El vector director de la recta que pasa por $A$ y $B$ es $B - A$.`,
      ],
      solution: [
        step(
          r`Una recta perpendicular al plano tiene la dirección de su normal, así que $\overrightarrow{AB} = B - A$ sirve como vector normal.`,
          r`\mathbf{n} = \overrightarrow{AB} = ${vecTex(n)}`,
          { prompt: r`¿Cuál es la primera componente de $\overrightarrow{AB}$?`, answer: ans.num(n[0]) },
        ),
        ...planeSteps(P, n),
      ],
    };
  }

  // La recta se da por paramétricas (nivel 1) o simétricas (nivel 2)
  const useSym = level === 2;
  let v: V3 = [1, 2, 3];
  for (let i = 0; i < 100; i++) {
    v = level === 1 ? [rng.int(1, 4), rng.int(1, 4), rng.int(1, 4)] : (randV3(rng, -4, 4, true) as V3);
    if (!useSym || v.every((c) => Math.abs(c) !== 1)) break;
  }
  const L: V3 = randV3(rng, -4, 4);
  const d = vdot(v, P);
  const lineTex = useSym ? symLineTex(L, v) : paramLineTex(L, v);
  return {
    variant: 'perpendicular-recta',
    statement: r`Escribe la ecuación del plano que pasa por $P_0 = ${ptTex(P)}$ y es perpendicular a la recta
$$${lineTex}$$`,
    answer: planeAnswer(v, d),
    seconds: 90,
    hints: [
      r`Si una recta es perpendicular a un plano, su vector director es un vector normal del plano.`,
      useSym
        ? r`En las ecuaciones simétricas, el vector director está formado por los denominadores.`
        : r`En las ecuaciones paramétricas, el vector director está formado por los coeficientes de $t$.`,
    ],
    solution: [
      step(
        useSym
          ? r`La recta es perpendicular al plano, así que su vector director es un vector normal del plano. En la forma simétrica, el vector director son los denominadores.`
          : r`La recta es perpendicular al plano, así que su vector director es un vector normal del plano. En las paramétricas, el vector director son los coeficientes de $t$.`,
        r`\mathbf{n} = ${vecTex(v)}`,
        { prompt: r`¿Cuál es la segunda componente del vector normal?`, answer: ans.num(v[1]) },
      ),
      ...planeSteps(P, v),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: ¿qué valor hace que un punto esté en el plano?                  */
/* -------------------------------------------------------------------------- */

function puntoEnPlano(rng: Rng, level: Level): Problem {
  const pos = rng.int(0, 2);
  const k0 = level === 1 ? rng.intNZ(-4, 4) : rng.intNZ(-6, 6);
  let n: V3 = [1, 2, 3];
  let Q: V3 = [0, 0, 0];
  for (let i = 0; i < 100; i++) {
    n = level === 1 ? [rng.intNZ(1, 4), rng.intNZ(1, 4), rng.intNZ(1, 4)] : (randV3(rng, -5, 5, true) as V3);
    Q = randV3(rng, -4, 4, true);
    Q[pos] = k0;
    if (Math.abs(n[pos]) !== 1 || level === 1) break;
  }
  const coords = [0, 1, 2].map((i) => (i === pos ? 'k' : `${Q[i]}`));
  const Qk = r`(${coords.join(', ')})`;
  const d = vdot(n, Q);
  const nExpr = (i: number): string => (i === pos ? `${par(n[i])}*k` : `${par(n[i] * Q[i])}`);
  const others = [0, 1, 2].filter((i) => i !== pos);
  const known = others.reduce((s, i) => s + n[i] * Q[i], 0);
  const lhs = [0, 1, 2]
    .map((i) => (i === pos ? (n[i] === 1 ? 'k' : `${fmt.paren(n[i])} \\cdot k`) : `${fmt.paren(n[i])} \\cdot ${fmt.paren(Q[i])}`))
    .join(' + ');
  const simplified = fmt.terms([[n[pos], 'k'], [known, '']]);
  const useEq = level <= 2;
  const P0: V3 = randV3(rng, -4, 4);
  // En el nivel 3 el plano se da por un punto y una normal: d = n · P0 y Q se elige sobre el plano.
  let QQ: V3 = Q;
  let dd = d;
  if (!useEq) {
    for (let i = 0; i < 200; i++) {
      // Se busca un punto del plano con la coordenada `pos` entera y las otras elegidas al azar
      const base = randV3(rng, -4, 4);
      const rest = [0, 1, 2].filter((j) => j !== pos).reduce((s, j) => s + n[j] * base[j], 0);
      const dTry = vdot(n, P0);
      const num = dTry - rest;
      if (num % n[pos] === 0 && Math.abs(num / n[pos]) <= 8 && num / n[pos] !== 0) {
        base[pos] = num / n[pos];
        QQ = base;
        dd = dTry;
        break;
      }
    }
  }
  const kAns = useEq ? k0 : QQ[pos];
  if (useEq) {
    return {
      variant: 'punto-en-plano',
      statement: r`El punto $Q = ${Qk}$ pertenece al plano $${planeLhsTex(n)} = ${d}$. Halla el valor de $k$.`,
      answer: ans.num(kAns),
      oracle: { kind: 'roots', lhs: `${nExpr(0)} + ${nExpr(1)} + ${nExpr(2)}`, rhs: `${d}`, var: 'k' },
      seconds: 70,
      hints: [
        r`Un punto pertenece al plano si sus coordenadas satisfacen la ecuación. Sustituye $x$, $y$ y $z$ por las coordenadas de $Q$.`,
        r`Te queda una ecuación lineal en $k$.`,
      ],
      solution: [
        step(
          r`Sustituye las coordenadas de $Q$ en la ecuación del plano: el punto está en el plano solo si la igualdad se cumple.`,
          r`${lhs} = ${d}`,
        ),
        step(
          r`Calcula los productos conocidos y reúne los términos numéricos.`,
          r`${simplified} = ${d}`,
          { prompt: r`¿Cuánto suman los términos que no tienen $k$?`, answer: ans.num(known) },
        ),
        step(
          r`Pasa la constante al otro lado y despeja $k$.`,
          r`${fmt.coef(n[pos], 'k')} = ${d - known} \quad\Longrightarrow\quad k = ${kAns}`,
        ),
      ],
    };
  }
  // nivel 3: plano dado por un punto y su normal
  const coords3 = [0, 1, 2].map((i) => (i === pos ? 'k' : `${QQ[i]}`));
  const Q3 = r`(${coords3.join(', ')})`;
  const diff = [0, 1, 2]
    .map((i) => (i === pos ? `${fmt.paren(n[i])} \\cdot ${P0[i] === 0 ? 'k' : `(${shiftTex('k', P0[i])})`}` : `${fmt.paren(n[i])} \\cdot ${fmt.paren(QQ[i] - P0[i])}`))
    .join(' + ');
  const others3 = [0, 1, 2].filter((i) => i !== pos);
  const known3 = others3.reduce((s, i) => s + n[i] * (QQ[i] - P0[i]), 0);
  const nExpr3 = (i: number): string => `${par(n[i])}*(${i === pos ? 'k' : `${QQ[i]}`} - (${P0[i]}))`;
  return {
    variant: 'punto-en-plano',
    statement: r`El plano que pasa por $P_0 = ${ptTex(P0)}$ y tiene vector normal $${BN} = ${vecTex(n)}$ contiene al punto $Q = ${Q3}$. Halla el valor de $k$.`,
    answer: ans.num(kAns),
    oracle: { kind: 'roots', lhs: `${nExpr3(0)} + ${nExpr3(1)} + ${nExpr3(2)}`, rhs: '0', var: 'k' },
    seconds: 110,
    hints: [
      r`Si $Q$ está en el plano, el vector $\overrightarrow{P_0 Q}$ es perpendicular a la normal: $\mathbf{n} \cdot \overrightarrow{P_0 Q} = 0$.`,
      r`Escribe $\overrightarrow{P_0 Q}$ (con $k$ en una componente), haz el producto punto con $\mathbf{n}$ e iguala a $0$.`,
    ],
    solution: [
      step(
        r`Si $Q$ está en el plano, el vector $\overrightarrow{P_0 Q}$ está contenido en el plano y es perpendicular a $\mathbf{n}$: su producto punto es $0$.`,
        r`\mathbf{n} \cdot \overrightarrow{P_0 Q} = 0`,
      ),
      step(
        r`Escribe $\overrightarrow{P_0 Q} = Q - P_0$ (con $k$ en una componente) y haz el producto punto.`,
        r`${diff} = 0`,
        { prompt: r`¿Cuánto suman los términos que no tienen $k$?`, answer: ans.num(known3) },
      ),
      step(
        r`Reúne los términos y despeja $k$.`,
        r`${fmt.terms([[n[pos], 'k'], [-n[pos] * P0[pos] + known3, '']])} = 0 \quad\Longrightarrow\quad k = ${kAns}`,
      ),
      step(
        r`Comprueba con la ecuación del plano $${planeLhsTex(n)} = ${dd}$: con $k = ${kAns}$ se cumple.`,
        r`${[0, 1, 2].map((i) => `${fmt.paren(n[i])} \\cdot ${fmt.paren(i === pos ? kAns : QQ[i])}`).join(' + ')} = ${dd}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'vectores/planos',

  lesson: {
    intro: r`Un plano en el espacio queda determinado por un punto y por un vector **normal**, que es perpendicular a él. Un punto $(x, y, z)$ está en el plano justo cuando el vector que lo une con el punto dado es perpendicular a la normal; escrito con coordenadas, eso da una ecuación $ax + by + cz = d$ cuyos coeficientes son la normal. Si en lugar de la normal tienes tres puntos, el producto cruz la calcula.`,

    visual: {
      text: r`En la primera figura, el plano $2x + y + z = 6$ (superficie celeste) pasa por el punto $\rojo{P_0 = (1, 1, 3)}$. Los vectores $\azul{\mathbf{u}}$ y $\verde{\mathbf{v}}$ están dentro del plano, y la flecha \naranja{naranja} es la normal: sale perpendicular a ambos y vale $\mathbf{u} \times \mathbf{v} = \naranja{\langle 2, 1, 1 \rangle}$. Fíjate que esos números son justo los coeficientes de la ecuación:

$$\naranja{2}x + \naranja{1}y + \naranja{1}z = 6$$

El 6 sale de evaluar $\naranja{\mathbf{n}} \cdot P_0 = 2 \cdot 1 + 1 \cdot 1 + 1 \cdot 3$.

La segunda figura muestra el plano que pasa por tres puntos: dos vectores entre ellos generan el plano y su producto cruz da la normal, aquí $\langle 1, 1, 1 \rangle$ (después de simplificar).`,
      figures: [
        {
          figure: space({
            x: [0, 3],
            y: [0, 3],
            z: [0, 6],
            surfaces: [{ expr: '6 - 2*x - y', color: 'cian' }],
            vectors: [
              { from: [1, 1, 3], to: [2, 1, 1], color: 'azul', label: r`\mathbf{u}` },
              { from: [1, 1, 3], to: [1, 2, 2], color: 'verde', label: r`\mathbf{v}` },
              { from: [1, 1, 3], to: [3, 2, 4], color: 'naranja', label: r`\mathbf{n}` },
            ],
            points: [{ at: [1, 1, 3], label: r`P_0`, color: 'rojo' }],
            alt: 'Un plano inclinado en el espacio. Desde un punto rojo del plano salen dos flechas, una azul y una verde, que quedan sobre el plano, y una flecha naranja que sale perpendicular al plano: la normal.',
          }),
          caption: r`La normal $\naranja{\mathbf{n} = \langle 2, 1, 1 \rangle}$ es perpendicular a todo vector del plano, y sus componentes son los coeficientes de la ecuación.`,
        },
        {
          figure: space({
            x: [0, 4.5],
            y: [0, 4.5],
            z: [0, 4.5],
            surfaces: [{ expr: '3 - x - y', color: 'cian' }],
            vectors: [
              { from: [3, 0, 0], to: [0, 3, 0], color: 'azul', label: r`\overrightarrow{AB}` },
              { from: [3, 0, 0], to: [0, 0, 3], color: 'verde', label: r`\overrightarrow{AC}` },
              { from: [1, 1, 1], to: [2, 2, 2], color: 'naranja', label: r`\mathbf{n}` },
            ],
            points: [
              { at: [3, 0, 0], label: r`A`, color: 'rojo' },
              { at: [0, 3, 0], label: r`B`, color: 'rojo' },
              { at: [0, 0, 3], label: r`C`, color: 'rojo' },
            ],
            alt: 'Un plano que corta los tres ejes en los puntos A, B y C, marcados en rojo. Dos flechas, una azul de A a B y una verde de A a C, están sobre el plano; una flecha naranja es la normal.',
          }),
          caption: r`Por $A$, $B$ y $C$: $\overrightarrow{AB} \times \overrightarrow{AC}$ es paralelo a $\langle 1, 1, 1 \rangle$, y el plano es $x + y + z = 3$.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en una mesa perfectamente plana y en un palito clavado en ella, derecho, formando un ángulo recto con la superficie. Ese palito es el vector normal. Para describir la mesa te bastan dos cosas: un punto de ella y la dirección del palito. ' +
        'Un punto cualquiera está sobre la mesa si la flecha que va del punto que conoces hasta él es perpendicular al palito. Y dos vectores son perpendiculares cuando su producto punto vale cero. Escribiendo eso con coordenadas y desarrollando, aparece una ecuación con equis, ye y zeta, igualada a un número. ' +
        'Lo más cómodo es que los números delante de equis, ye y zeta son justamente las componentes del vector normal. El número del lado derecho se obtiene multiplicando la normal por el punto conocido. ' +
        'Si en lugar del palito te dan tres puntos, restas para obtener dos flechas que descansan sobre el plano, y su producto cruz te regala el palito.',
      mnemonic: 'Normal en los coeficientes; el número de la derecha sale de normal punto el punto.',
      selfTalk: '¿Cómo harías para encontrar la ecuación de un plano si solo te dan tres puntos? Explica qué papel juega el producto cruz.',
    },

    reading: {
      text: r`**Definición.** El plano que pasa por $P_0 = (x_0, y_0, z_0)$ con vector normal $\mathbf{n} = \langle a, b, c \rangle \neq \mathbf{0}$ es el conjunto de puntos $(x, y, z)$ tales que $\mathbf{n} \cdot \langle x - x_0, y - y_0, z - z_0 \rangle = 0$, es decir,

$$a(x - x_0) + b(y - y_0) + c(z - z_0) = 0 \quad\Longleftrightarrow\quad ax + by + cz = d, \qquad d = ax_0 + by_0 + cz_0.$$

**Procedimiento con punto y normal.**

1. Identifica $P_0$ y $\mathbf{n}$.
2. Calcula $d = \mathbf{n} \cdot P_0$.
3. Escribe $ax + by + cz = d$.

**Procedimiento con tres puntos $P$, $Q$, $R$ (no alineados).**

1. Obtén $\overrightarrow{PQ} = Q - P$ y $\overrightarrow{PR} = R - P$.
2. Calcula $\mathbf{n} = \overrightarrow{PQ} \times \overrightarrow{PR}$.
3. Procede como en el caso anterior con $P$ (o $Q$ o $R$) como punto.

**Notas.**

- La ecuación no es única: cualquier múltiplo no nulo de $(a, b, c, d)$ describe el mismo plano.
- Una recta es perpendicular al plano si su vector director es paralelo a $\mathbf{n}$.
- Si falta una variable, por ejemplo $b = 0$, el plano es paralelo a ese eje ($y$).
- Para tres puntos alineados, $\overrightarrow{PQ} \times \overrightarrow{PR} = \mathbf{0}$ y no queda determinado un único plano.`,
      terms: [
        { term: 'Vector normal', def: r`Vector perpendicular a todos los vectores contenidos en el plano.` },
        { term: 'Ecuación escalar del plano', def: r`Ecuación $ax + by + cz = d$ cuyos coeficientes forman un vector normal.` },
        { term: 'Puntos alineados', def: r`Puntos que están sobre una misma recta; no determinan un plano único.` },
      ],
    },

    kinesthetic: {
      activity: r`**Con una hoja y un lápiz.** Apoya una hoja sobre la mesa (es un plano) y sostén un lápiz derecho, perpendicular a ella: el lápiz es la normal. Inclina la hoja y mantén el lápiz perpendicular: ¿cómo cambian los números $(a, b, c)$ de la normal? Ahora marca tres puntos sobre la hoja con tu dedo, une el primero con cada uno de los otros dos con flechas imaginarias y comprueba que el lápiz es perpendicular a esas dos flechas.

**Con el deslizador.** La figura corta el plano $ax + y + z = 6$ con el piso $z = h$: la sección es una recta en el plano $xy$. **Predice** antes de mover: si subes $h$, ¿la recta se desplaza hacia arriba o hacia abajo? ¿Cambia su inclinación? ¿Y si cambias $a$? ¿Por qué las secciones a distintas alturas son paralelas?`,
      explore: {
        params: [
          { name: 'a', label: r`a`, min: 1, max: 4, step: 1, value: 2 },
          { name: 'h', label: r`h`, min: 0, max: 6, step: 1, value: 2 },
        ],
        graph: graph({
          x: [-4, 6],
          y: [-6, 10],
          equalAspect: true,
          fns: [
            { expr: '6 - a*x', color: 'gris', dashed: true, label: r`h = 0` },
            { expr: '6 - h - a*x', color: 'azul' },
          ],
          alt: 'Plano xy visto desde arriba. Una recta gris punteada es la sección del plano a la altura cero y una recta azul paralela es la sección a la altura h; cambian al mover los deslizadores.',
        }),
        readouts: [
          { label: r`Pendiente de la sección`, expr: '-a', decimals: 0 },
          { label: r`Ordenada al origen ($y$ con $x = 0$)`, expr: '6 - h', decimals: 0 },
        ],
        prompt: r`La recta \azul{azul} es la intersección del plano $ax + y + z = 6$ con el plano $z = h$, es decir, $ax + y = 6 - h$. La punteada corresponde a $h = 0$.`,
      },
    },

    formulas: [
      r`a(x - x_0) + b(y - y_0) + c(z - z_0) = 0`,
      r`ax + by + cz = d, \qquad d = \mathbf{n} \cdot P_0`,
      r`\mathbf{n} = \overrightarrow{PQ} \times \overrightarrow{PR}`,
    ],

    mistakes: [
      {
        wrong: r`Por $(1, -2, 3)$ con $\mathbf{n} = \langle 2, -1, 4 \rangle$: $2(x + 1) - (y - 2) + 4(z + 3) = 0$`,
        right: r`$2(x - 1) - (y + 2) + 4(z - 3) = 0$`,
        why: r`En cada paréntesis se **resta** la coordenada del punto: $y - (-2) = y + 2$. Copiar las coordenadas con su signo invierte los signos.`,
      },
      {
        wrong: r`Por tres puntos, usar $\mathbf{n} = \overrightarrow{PQ}$ como normal`,
        right: r`$\mathbf{n} = \overrightarrow{PQ} \times \overrightarrow{PR}$`,
        why: r`$\overrightarrow{PQ}$ está **dentro** del plano, no es perpendicular a él. La normal es perpendicular a dos vectores del plano a la vez, y eso lo da el producto cruz.`,
      },
      {
        wrong: r`Por $(1, -2, 3)$ con $\mathbf{n} = \langle 2, -1, 4 \rangle$: $2x - y + 4z = 0$`,
        right: r`$2x - y + 4z = 16$`,
        why: r`El lado derecho es $d = \mathbf{n} \cdot P_0 = 2 + 2 + 12 = 16$, no $0$. El plano pasa por el origen solo cuando $d = 0$.`,
      },
    ],

    realWorld: r`En gráficos 3D la orientación de cada cara de un modelo se guarda con su vector normal, que decide cómo rebota la luz; en arquitectura y en ingeniería, los techos, rampas y paredes inclinadas se describen con ecuaciones de planos.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'tres-puntos':
        return tresPuntos(rng, level);
      case 'perpendicular-recta':
        return perpendicularRecta(rng, level);
      case 'punto-en-plano':
        return puntoEnPlano(rng, level);
      default:
        return puntoNormal(rng, level);
    }
  },
});

