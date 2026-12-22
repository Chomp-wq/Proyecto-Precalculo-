/**
 * Propiedades de la integral definida: linealidad, aditividad de intervalos (con límites invertidos)
 * y propiedades de comparación (orden, signo y cotas m(b − a) ≤ ∫ ≤ M(b − a)).
 */
import { defineTopic, r, ans, step, fmt, graph, numberline, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { F, cleanTraps, exactAns } from './_integral-definida-a';

const VARIANTS = ['linealidad', 'aditividad', 'acotar', 'conceptual'] as const;
type Variant = (typeof VARIANTS)[number];

/** `\int_u^v nombre(x) dx`. */
const I = (u: number | string, v: number | string, name = 'f'): string => String.raw`\int_{${u}}^{${v}} ${name}(x)\,dx`;

/** Polinomio de coeficientes enteros sin término constante: su derivada es la función «oculta». */
function hiddenAntiderivative(rng: Rng, level: Level): Poly {
  const c2 = rng.intNZ(-2, 2);
  const c1 = rng.intNZ(-4, 4);
  if (level === 3 && rng.bool(0.5)) return Poly.of(rng.intNZ(-1, 1), c2, c1, 0);
  return Poly.of(c2, c1, 0);
}

/** Valor de la integral oculta ∫_u^v de la derivada de G. */
const between = (G: Poly, u: number, v: number): number => G.eval(v).sub(G.eval(u)).toNumber();

/* -------------------------------------------------------------------------- */
/*  Variante 1: linealidad                                                     */
/* -------------------------------------------------------------------------- */

function linealidad(rng: Rng, level: Level): Problem {
  let a = 0;
  let b = 0;
  let G1 = Poly.of(1, 0);
  let G2 = Poly.of(1, 0);
  let A = 0;
  let B = 0;
  for (let guard = 0; guard < 200; guard++) {
    a = rng.int(0, 2);
    b = a + rng.int(2, 4);
    G1 = hiddenAntiderivative(rng, level);
    G2 = hiddenAntiderivative(rng, level);
    A = between(G1, a, b);
    B = between(G2, a, b);
    if (A !== 0 && B !== 0 && A !== B && Math.abs(A) <= 30 && Math.abs(B) <= 30) break;
  }
  const alpha = level === 1 ? rng.int(2, 4) : rng.intNZ(-4, 4, [1, -1]);
  const beta = level === 1 ? rng.intNZ(-3, 3, [1, -1]) : rng.intNZ(-5, 5, [1, -1]);
  const gamma = level === 1 ? 0 : rng.intNZ(-5, 5);
  const reversed = level === 3;
  const len = b - a;
  const base = alpha * A + beta * B + gamma * len;
  const total = reversed ? -base : base;
  const from = reversed ? b : a;
  const to = reversed ? a : b;

  const f = G1.deriv();
  const g = G2.deriv();
  const Q = f.scale(alpha).add(g.scale(beta)).add(gamma);
  const integrand = fmt.terms([[alpha, 'f(x)'], [beta, 'g(x)'], [gamma, '']]);

  const parts = [
    `${fmt.paren(alpha)} \\cdot ${fmt.paren(A)}`,
    `${fmt.paren(beta)} \\cdot ${fmt.paren(B)}`,
    ...(gamma !== 0 ? [`${fmt.paren(gamma)} \\cdot ${len}`] : []),
  ];

  const traps = cleanTraps(total, [
    ...(gamma !== 0 ? [{ value: (reversed ? -1 : 1) * (alpha * A + beta * B + gamma), message: r`La integral de la constante $${gamma}$ no es $${gamma}$: es $${gamma}\,(b - a) = ${gamma * len}$, porque $\int_a^b c\,dx = c\,(b-a)$.` }] : []),
    ...(reversed ? [{ value: base, message: r`Las integrales están escritas con los límites al revés: $\int_{${b}}^{${a}} = -\int_{${a}}^{${b}}$. Falta cambiar el signo.` }] : []),
    { value: A + B + gamma * len, message: r`Cada integral se multiplica por su coeficiente: $\int c\,f = c\int f$.` },
  ]);

  const lin = fmt.terms([[alpha, I(a, b, 'f')], [beta, I(a, b, 'g')], [gamma, gamma !== 0 ? String.raw`\int_{${a}}^{${b}} dx` : '']]);
  const steps = [
    ...(reversed
      ? [step(r`Los límites están al revés: invertirlos cambia el signo de la integral.`, r`\int_{${b}}^{${a}} \left[${integrand}\right] dx = -\int_{${a}}^{${b}} \left[${integrand}\right] dx`)]
      : []),
    step(
      r`Usa la linealidad: la integral de una suma es la suma de las integrales y los coeficientes salen de la integral.`,
      r`\int_{${a}}^{${b}} \left[${integrand}\right] dx = ${lin}`,
      gamma !== 0 ? { prompt: r`¿Cuánto vale $\int_{${a}}^{${b}} ${fmt.paren(gamma)}\,dx$?`, answer: ans.num(gamma * len) } : undefined,
    ),
    step(
      gamma !== 0 ? r`Sustituye los valores conocidos y recuerda que $\int_a^b c\,dx = c\,(b - a)$.` : r`Sustituye los valores conocidos.`,
      `${parts.join(' + ')} = ${base}`,
    ),
    ...(reversed ? [step(r`Aplica el signo del primer paso: la integral original con los límites al revés es el opuesto.`, r`\int_{${b}}^{${a}} \left[${integrand}\right] dx = ${base === 0 ? '0' : `-${fmt.paren(base)} = ${total}`}`)] : []),
  ];

  return {
    variant: 'linealidad',
    statement: r`Sean $f$ y $g$ continuas con $${I(a, b, 'f')} = ${A}$ y $${I(a, b, 'g')} = ${B}$. Calcula $\int_{${from}}^{${to}} \left[${integrand}\right] dx$.`,
    answer: ans.num(total),
    oracle: { kind: 'integral', f: Q.toExpr('x'), a: from, b: to },
    traps,
    seconds: level === 1 ? 50 : 90,
    hints: [
      r`Separa la integral en una por cada término y saca los coeficientes: $\int [c\,f + d\,g] = c\int f + d\int g$.`,
      gamma !== 0 ? r`Una constante $k$ integrada de $a$ a $b$ vale $k\,(b-a)$.` : r`Multiplica cada valor conocido por su coeficiente y suma.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: aditividad de intervalos                                       */
/* -------------------------------------------------------------------------- */

function aditividad(rng: Rng, level: Level): Problem {
  const count = level === 3 ? 4 : 3;
  let pts: number[] = [];
  let G = Poly.of(1, 0);
  let path: number[] = [];
  let known: { from: number; to: number; val: number }[] = [];
  let target = { s: 0, t: 0, val: 0 };

  for (let guard = 0; guard < 500; guard++) {
    pts = rng.distinctInts(count, level === 3 ? -2 : 0, level === 3 ? 4 : 6).sort((x, y) => x - y);
    G = hiddenAntiderivative(rng, level);
    path = level === 1 ? [...pts] : rng.shuffle(pts);
    known = [];
    for (let i = 0; i < path.length - 1; i++) {
      const forward = level === 1 ? true : rng.bool();
      const u = path[i]!;
      const v = path[i + 1]!;
      known.push(forward ? { from: u, to: v, val: between(G, u, v) } : { from: v, to: u, val: between(G, v, u) });
    }
    const forwardT = level === 1 ? true : rng.bool();
    const s = forwardT ? path[0]! : path[path.length - 1]!;
    const t = forwardT ? path[path.length - 1]! : path[0]!;
    target = { s, t, val: between(G, s, t) };
    const okVals = known.every((k) => k.val !== 0 && Math.abs(k.val) <= 40) && target.val !== 0 && Math.abs(target.val) <= 60;
    const distinct = new Set(known.map((k) => k.val)).size === known.length;
    if (okVals && distinct && !known.some((k) => k.val === target.val || k.val === -target.val)) break;
  }

  // Orden de lectura: las conocidas barajadas (excepto en el nivel 1).
  const shown = level === 1 ? known : rng.shuffle(known);
  const knownText = shown.map((k) => r`$${I(k.from, k.to)} = ${k.val}$`);
  const knownList = fmt.list(knownText);

  // Camino de s a t: nodos intermedios del recorrido.
  const nodesFromS = path[0] === target.s ? path : [...path].reverse();
  // Cada arista del camino y cómo se obtiene de las conocidas.
  const edges = nodesFromS.slice(0, -1).map((u, i) => {
    const v = nodesFromS[i + 1]!;
    const direct = known.find((k) => k.from === u && k.to === v);
    const inverse = known.find((k) => k.from === v && k.to === u);
    return { u, v, value: direct ? direct.val : -inverse!.val, flipped: !direct };
  });

  const lines = edges.map((e) =>
    e.flipped
      ? `${I(e.u, e.v)} &= -${I(e.v, e.u)} = -${fmt.paren(known.find((k) => k.from === e.v && k.to === e.u)!.val)} = ${e.value}`
      : `${I(e.u, e.v)} &= ${e.value}`,
  );
  const split = edges.map((e) => I(e.u, e.v)).join(' + ');

  const traps = cleanTraps(target.val, [
    { value: edges.reduce((s, e) => s + Math.abs(e.value), 0), message: r`Ten cuidado con el orden de los límites: $\int_{b}^{a} = -\int_{a}^{b}$. Eso cambia el signo de algunos términos.` },
    { value: known.reduce((s, k) => s + k.val, 0), message: r`No se suman todas las integrales dadas sin más: hay que usar cada una en el sentido correcto, con los límites en el mismo orden que la que pides.` },
  ]);

  const sorted = [...pts];
  const fig = numberline({
    range: [sorted[0]! - 1, sorted[sorted.length - 1]! + 1],
    points: sorted.map((x) => ({ x, label: String(x), color: 'azul' as const })),
    alt: `Recta numérica con los puntos ${sorted.join(', ')} marcados, entre los que se dan las integrales de f.`,
  });

  return {
    variant: 'aditividad',
    statement: r`Sea $f$ una función continua. Se sabe que ${knownList}. Calcula $${I(target.s, target.t)}$.`,
    figure: fig,
    answer: ans.num(target.val),
    oracle: { kind: 'integral', f: G.deriv().toExpr('x'), a: target.s, b: target.t },
    traps,
    seconds: level === 1 ? 45 : level === 2 ? 70 : 100,
    hints: [
      r`La aditividad dice que $\int_a^c f = \int_a^b f + \int_b^c f$ para cualquier orden de los puntos. Pasa por los puntos intermedios para llegar de $${target.s}$ a $${target.t}$.`,
      r`Si necesitas una integral con los límites al revés, recuerda que $\int_b^a f = -\int_a^b f$.`,
    ],
    solution: [
      step(
        r`Pasa de $${target.s}$ a $${target.t}$ por los puntos intermedios: la integral se parte en trozos con la propiedad aditiva (vale con cualquier orden de los puntos).`,
        r`${I(target.s, target.t)} = ${split}`,
      ),
      step(
        r`Obtén cada trozo de los datos. Si el dato tiene los límites al revés, la integral cambia de signo.`,
        String.raw`\begin{aligned}${lines.join(String.raw` \\ `)}\end{aligned}`,
        { prompt: r`¿Cuánto vale $${I(edges[0]!.u, edges[0]!.v)}$?`, answer: ans.num(edges[0]!.value) },
      ),
      step(r`Suma los trozos.`, `${I(target.s, target.t)} = ${edges.map((e, i) => (i === 0 ? String(e.value) : e.value < 0 ? `- ${-e.value}` : `+ ${e.value}`)).join(' ')} = ${target.val}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: acotar una integral                                            */
/* -------------------------------------------------------------------------- */

function acotar(rng: Rng, level: Level): Problem {
  let P = Poly.of(1, 0);
  let a = 0;
  let b = 0;
  let why = '';
  for (let guard = 0; guard < 100; guard++) {
    if (level === 1) {
      const m = rng.intNZ(-3, 3);
      P = Poly.of(m, rng.int(-3, 6));
      a = rng.int(0, 2);
      b = a + rng.int(2, 4);
      why = m > 0 ? r`$f$ es una recta con pendiente positiva: es creciente` : r`$f$ es una recta con pendiente negativa: es decreciente`;
    } else if (level === 2) {
      a = rng.int(0, 2);
      b = a + rng.int(2, 3);
      if (rng.bool()) {
        P = Poly.of(1, 0, rng.int(1, 5));
        why = r`la parábola abre hacia arriba y el intervalo está a la derecha del vértice $x = 0$: $f$ es creciente`;
      } else {
        P = Poly.of(-1, 0, b * b + rng.int(1, 5));
        why = r`la parábola abre hacia abajo y el intervalo está a la derecha del vértice $x = 0$: $f$ es decreciente`;
      }
    } else {
      const h = rng.int(1, 3);
      a = h - rng.int(1, 3);
      b = h + rng.int(1, 3);
      if (a === h || b === h) continue;
      if (rng.bool()) {
        const k = rng.int(1, 4);
        P = Poly.of(1, -2 * h, h * h + k);
        why = r`la parábola abre hacia arriba con vértice en $x = ${h}$, dentro del intervalo: el mínimo está en el vértice y el máximo en el extremo más alejado de él`;
      } else {
        const k = rng.int(Math.max(b - h, h - a) ** 2 + 1, Math.max(b - h, h - a) ** 2 + 5);
        P = Poly.of(-1, 2 * h, k - h * h);
        why = r`la parábola abre hacia abajo con vértice en $x = ${h}$, dentro del intervalo: el máximo está en el vértice y el mínimo en el extremo más alejado de él`;
      }
    }
    break;
  }
  const h = P.degree === 2 ? P.coef(1).neg().div(P.coef(2).mul(2)).toNumber() : null;
  const cands = [a, b, ...(h !== null && h > a && h < b ? [h] : [])];
  let xmin = cands[0]!;
  let xmax = cands[0]!;
  for (const x of cands) {
    if (P.eval(x).cmp(P.eval(xmin)) < 0) xmin = x;
    if (P.eval(x).cmp(P.eval(xmax)) > 0) xmax = x;
  }
  const m = P.eval(xmin).toNumber();
  const M = P.eval(xmax).toNumber();
  const len = b - a;

  return {
    variant: 'acotar',
    statement: r`Sea $f(x) = ${P.toLatex('x')}$ en $[${a}, ${b}]$. Usa la propiedad $m\,(b - a) \le \int_a^b f(x)\,dx \le M\,(b - a)$, donde $m$ y $M$ son el mínimo y el máximo de $f$ en $[${a}, ${b}]$, para acotar $\int_{${a}}^{${b}} f(x)\,dx$. Da la mejor cota inferior y la mejor cota superior que ella proporciona.`,
    figure: graph({
      x: [a - 1, b + 1],
      y: [Math.min(0, m) - 1, M + 2],
      fns: [{ expr: P.toExpr('x'), color: 'rojo' }],
      vlines: [{ at: a, color: 'gris', dashed: true }, { at: b, color: 'gris', dashed: true }],
      alt: `Gráfica de f entre x igual a ${a} y x igual a ${b}, con dos rectas verticales punteadas en los extremos del intervalo.`,
    }),
    answer: ans.multi([
      [r`Cota inferior`, ans.num(m * len)],
      [r`Cota superior`, ans.num(M * len)],
    ]),
    oracle: [
      { kind: 'value', expr: `(${P.toExpr('x')})*(${b}-(${a}))`, at: { x: xmin }, part: 0 },
      { kind: 'value', expr: `(${P.toExpr('x')})*(${b}-(${a}))`, at: { x: xmax }, part: 1 },
    ],
    seconds: level === 1 ? 70 : 110,
    hints: [
      r`Primero encuentra el mínimo $m$ y el máximo $M$ de $f$ en el intervalo: fíjate si $f$ sube, baja o tiene un vértice dentro.`,
      r`La longitud del intervalo es $b - a = ${len}$. Multiplica $m$ y $M$ por ella.`,
    ],
    solution: [
      step(
        r`Busca el mínimo y el máximo de $f$ en $[${a}, ${b}]$: ${why}.`,
        r`m = f(${xmin}) = ${m}, \qquad M = f(${xmax}) = ${M}`,
        { prompt: r`¿Cuánto vale el máximo $M$ de $f$ en el intervalo?`, answer: ans.num(M) },
      ),
      step(r`Calcula la longitud del intervalo.`, r`b - a = ${b} - ${fmt.paren(a)} = ${len}`),
      step(
        r`Multiplica cada extremo por la longitud: la integral queda entre las áreas de dos rectángulos, uno de altura $m$ y otro de altura $M$.`,
        r`${m * len} = ${fmt.paren(m)} \cdot ${len} \;\le\; \int_{${a}}^{${b}} f(x)\,dx \;\le\; ${fmt.paren(M)} \cdot ${len} = ${M * len}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: preguntas conceptuales                                         */
/* -------------------------------------------------------------------------- */

type Kind = 'orden' | 'signo' | 'cotas';

function conceptual(rng: Rng, level: Level): Problem {
  const kind: Kind = level === 1 ? rng.pick(['signo', 'orden']) : level === 2 ? rng.pick(['orden', 'cotas', 'signo']) : rng.pick(['orden', 'cotas', 'signo']);
  const a = rng.int(1, 4);
  const b = a + rng.int(2, 5);

  if (kind === 'orden') {
    const fBigger = rng.bool();
    const [big, small] = fBigger ? ['f', 'g'] : ['g', 'f'];
    const reversedQ = level === 3;
    const [u, v] = reversedQ ? [b, a] : [a, b];
    const ge = String.raw`\ge`;
    const le = String.raw`\le`;
    const flip = (rl: string): string => (rl === ge ? le : ge);
    // Relación verdadera de f frente a g para los límites (p, q).
    const trueRel = (p: number, q: number): string => {
      const bigVsSmall = p < q ? ge : le;
      return fBigger ? bigVsSmall : flip(bigVsSmall);
    };
    const stmt = (rl: string, p: number, q: number): string => r`$${I(p, q, 'f')} ${rl} ${I(p, q, 'g')}$`;
    const options = [
      stmt(trueRel(u, v), u, v),
      stmt(flip(trueRel(u, v)), u, v),
      stmt(trueRel(u, v), v, u),
      'No se puede comparar sin conocer las funciones.',
    ];
    return {
      variant: 'conceptual',
      statement: r`Se sabe que $${big}(x) \ge ${small}(x)$ para todo $x$ en $[${a}, ${b}]$. ¿Cuál de las afirmaciones se cumple **siempre**${reversedQ ? r` para las integrales con los límites escritos de $${b}$ a $${a}$` : ''}?`,
      answer: ans.choice(options, 0, { fixedOrder: true }),
      seconds: 60,
      hints: [
        r`Si $f \ge g$ en un intervalo, integrar de izquierda a derecha conserva la desigualdad. Si los límites están al revés, la integral cambia de signo y la desigualdad se invierte.`,
      ],
      solution: [
        step(
          r`La propiedad de comparación: si $${big}(x) \ge ${small}(x)$ en $[${a}, ${b}]$ y los límites están en orden ($${a} < ${b}$), la desigualdad se conserva al integrar.`,
          r`${I(a, b, big)} \ge ${I(a, b, small)}`,
        ),
        ...(reversedQ
          ? [
              step(
                r`Pero aquí los límites van de $${b}$ a $${a}$: al invertirlos, ambas integrales cambian de signo y la desigualdad se invierte.`,
                r`${I(b, a, big)} \le ${I(b, a, small)}`,
              ),
            ]
          : []),
        step(r`Las otras afirmaciones no se cumplen siempre: una afirma la desigualdad contraria, otra cambia el orden de los límites sin invertir la desigualdad, y comparar sí es posible sin conocer las funciones.`),
      ],
    };
  }

  if (kind === 'signo') {
    const reversed = rng.bool();
    const [u, v] = reversed ? [b, a] : [a, b];
    const nonneg = rng.bool();
    const ge = String.raw`\ge`;
    const le = String.raw`\le`;
    const holds = (nonneg ? !reversed : reversed) ? ge : le; // signo de la integral
    const options = [
      r`$${I(u, v)} ${ge} 0$`,
      r`$${I(u, v)} ${le} 0$`,
      r`$${I(u, v)} = 0$`,
      r`No se puede asegurar nada sobre su signo.`,
    ];
    return {
      variant: 'conceptual',
      statement: r`Se sabe que $f(x) ${nonneg ? ge : le} 0$ para todo $x$ en $[${a}, ${b}]$. ¿Qué se puede asegurar de $${I(u, v)}$?`,
      answer: ans.choice(options, holds === ge ? 0 : 1, { fixedOrder: true }),
      seconds: 45,
      hints: [r`Con los límites en orden (el inferior menor que el superior), una función no negativa da una integral no negativa. ¿Están en orden aquí?`],
      solution: [
        step(
          r`Con los límites en orden, ${nonneg ? 'una función no negativa da una integral no negativa' : 'una función no positiva da una integral no positiva'}.`,
          r`\int_{${a}}^{${b}} f(x)\,dx ${nonneg ? ge : le} 0`,
        ),
        step(
          reversed ? r`Aquí los límites van de $${b}$ a $${a}$, al revés: la integral cambia de signo.` : r`Aquí los límites van de $${a}$ a $${b}$, en orden.`,
          r`${I(u, v)} ${holds} 0`,
        ),
        step(r`No puede asegurarse que valga $0$ (por ejemplo, $f = ${nonneg ? '1' : '-1'}$ cumple la hipótesis y su integral no es cero), y el signo sí está determinado.`),
      ],
    };
  }

  // Cotas con números.
  let m = rng.int(-2, 4);
  let M = m + rng.int(2, 5);
  if (m === 0 && level === 1) m = 1;
  if (M <= m) M = m + 2;
  const len = b - a;
  const lo = m * len;
  const hi = M * len;
  const cand = (x: number, y: number): string => r`$${x} \le ${I(a, b)} \le ${y}$`;
  const options = [cand(lo, hi), cand(m, M), cand(m * b, M * b), cand(m * (a + b), M * (a + b))];
  return {
    variant: 'conceptual',
    statement: r`Se sabe que $${m} \le f(x) \le ${M}$ para todo $x$ en $[${a}, ${b}]$. ¿Entre qué valores se garantiza que está $${I(a, b)}$? Elige la cota más precisa que da la propiedad $m\,(b - a) \le \int_a^b f \le M\,(b - a)$.`,
    answer: ans.choice(options, 0, { fixedOrder: true }),
    seconds: 60,
    hints: [r`Si $f$ siempre está entre $m$ y $M$, la región bajo la gráfica contiene un rectángulo de altura $m$ y está contenida en uno de altura $M$. ¿Cuánto mide la base de esos rectángulos?`],
    solution: [
      step(r`La longitud del intervalo es la base de los rectángulos.`, r`b - a = ${b} - ${a} = ${len}`),
      step(
        r`Aplica $m\,(b-a) \le \int_a^b f \le M\,(b-a)$.`,
        r`${m} \cdot ${len} \le ${I(a, b)} \le ${M} \cdot ${len}`,
      ),
      step(r`Calcula.`, r`${lo} \le ${I(a, b)} \le ${hi}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'integral-definida/propiedades',

  lesson: {
    intro: r`La integral definida se comporta bien con las operaciones: la integral de una suma es la suma de las integrales, los coeficientes salen, y un intervalo se puede partir en pedazos. También conserva el orden: si una función es mayor que otra, su integral lo es. Estas propiedades permiten calcular y acotar integrales sin conocer la fórmula de la función.`,

    visual: {
      text: r`En la primera figura la región bajo $f$ entre $a$ y $b$ se parte en dos en el punto $c$: la parte \azul{azul} y la parte \naranja{naranja} suman el total, $\int_a^b = \azul{\int_a^c} + \naranja{\int_c^b}$. En la segunda, como la curva \rojo{roja} $f$ queda por encima de la \azul{azul} $g$, la región verde entre ellas tiene área positiva: $\int f \ge \int g$. En la tercera, $f$ queda atrapada entre las alturas $m = 2$ y $M = 10$: su región contiene el rectángulo \azul{azul} y cabe en el rectángulo \naranja{naranja}.

$$\int_a^b \bigl[\,k f(x) + g(x)\,\bigr]\,dx = k\int_a^b f(x)\,dx + \int_a^b g(x)\,dx$$`,
      figures: [
        {
          figure: graph({
            x: [-0.5, 6.5],
            y: [-0.5, 5.5],
            fns: [{ expr: '(x - 3)^2/3 + 1', color: 'gris' }],
            areas: [
              { expr: '(x - 3)^2/3 + 1', from: 0.5, to: 3, color: 'azul' },
              { expr: '(x - 3)^2/3 + 1', from: 3, to: 6, color: 'naranja' },
            ],
            vlines: [{ at: 3, color: 'gris', dashed: true, label: r`c` }],
            alt: 'Curva que baja y vuelve a subir. La región bajo ella está dividida por una recta vertical punteada en c: la parte izquierda es azul y la derecha es naranja.',
          }),
          caption: r`$\int_a^b f = \azul{\int_a^c f} + \naranja{\int_c^b f}$, para cualquier $c$ entre $a$ y $b$.`,
        },
        {
          figure: graph({
            x: [-0.5, 5],
            y: [-0.5, 6],
            fns: [
              { expr: 'x/2 + 3', color: 'rojo', label: r`f` },
              { expr: 'x/2 + 1', color: 'azul', label: r`g` },
            ],
            areas: [{ expr: 'x/2 + 3', expr2: 'x/2 + 1', from: 0, to: 4, color: 'verde' }],
            alt: 'Dos rectas paralelas. La recta superior, roja, es f; la inferior, azul, es g. La franja entre ellas, de cero a cuatro, está sombreada en verde.',
          }),
          caption: r`Como $f \ge g$, la franja verde tiene área $\ge 0$: $\int_0^4 f - \int_0^4 g \ge 0$.`,
        },
        {
          figure: graph({
            x: [0, 4],
            y: [-1, 12],
            fns: [{ expr: 'x^2 + 1', color: 'rojo' }],
            areas: [
              { expr: '10', from: 1, to: 3, color: 'naranja' },
              { expr: '2', from: 1, to: 3, color: 'azul' },
            ],
            alt: 'Parábola entre x igual a uno y tres, con alturas dos y diez en los extremos. Un rectángulo naranja de altura diez cubre toda la región y un rectángulo azul de altura dos queda dentro.',
          }),
          caption: r`Para $f(x) = x^{2} + 1$ en $[1, 3]$: $2 \le f \le 10$, así que $2 \cdot 2 \le \int_1^3 f \le 10 \cdot 2$.`,
        },
      ],
    },

    auditory: {
      script:
        'La integral definida se porta de forma muy ordenada, y eso nos ahorra muchísimo trabajo. ' +
        'Primero, la integral de una suma es la suma de las integrales, y si una función va multiplicada por un número, ese número sale de la integral. ' +
        'Una constante integrada sobre un intervalo da la constante por la longitud del intervalo. ' +
        'Segundo, un intervalo se puede partir. La integral de a hasta b es la integral de a hasta c más la de c hasta b, sin importar dónde esté c. ' +
        'Y si intercambias los límites, la integral cambia de signo. ' +
        'Tercero, la integral respeta el orden: si una función es mayor que otra, su integral también lo es, siempre que los límites estén en orden. ' +
        'Y si la función está atrapada entre un mínimo y un máximo, su integral queda entre el mínimo por la longitud y el máximo por la longitud.',
      mnemonic: 'Suma y saca, parte y suma, invierte y cambia el signo, compara y acota.',
      selfTalk: '¿Qué le pasa a la desigualdad entre dos integrales si cambias el orden de los límites en ambas?',
    },

    reading: {
      text: r`Sean $f$ y $g$ integrables en un intervalo que contiene a $a$, $b$ y $c$, y sea $k$ constante.

**Propiedades de orden de los límites.**

1. $\int_a^a f(x)\,dx = 0$.
2. $\int_b^a f(x)\,dx = -\int_a^b f(x)\,dx$.

**Linealidad.**

3. $\int_a^b k\,dx = k\,(b - a)$.
4. $\int_a^b [\,f(x) \pm g(x)\,]\,dx = \int_a^b f(x)\,dx \pm \int_a^b g(x)\,dx$.
5. $\int_a^b k\,f(x)\,dx = k \int_a^b f(x)\,dx$.

**Aditividad.** 6. $\int_a^c f(x)\,dx = \int_a^b f(x)\,dx + \int_b^c f(x)\,dx$, para cualesquiera $a$, $b$, $c$ en el intervalo.

**Comparación** (con $a \le b$).

7. Si $f(x) \ge 0$ en $[a, b]$, entonces $\int_a^b f \ge 0$.
8. Si $f(x) \ge g(x)$ en $[a, b]$, entonces $\int_a^b f \ge \int_a^b g$.
9. Si $m \le f(x) \le M$ en $[a, b]$, entonces $m\,(b - a) \le \int_a^b f \le M\,(b - a)$.

**Nota.** La integral de un producto **no** es el producto de las integrales.`,
      terms: [
        { term: 'Linealidad', def: r`La integral de una combinación $c\,f + d\,g$ es $c\int f + d\int g$.` },
        { term: 'Aditividad', def: r`$\int_a^c f = \int_a^b f + \int_b^c f$: un intervalo se parte en pedazos.` },
        { term: 'Cota', def: r`Número entre el que se garantiza que queda el valor de la integral, como $m\,(b-a)$ y $M\,(b-a)$.` },
      ],
    },

    kinesthetic: {
      activity: r`Aquí $f(x) = \frac{x}{2} + 1$ en $[0, 6]$ y $k f$ es esa función multiplicada por $k$. Mueve $c$ para partir el intervalo y $k$ para escalar la función. **Predice** antes de cada cambio. Luego: 1) pon $k = 1$ y mueve $c$: ¿qué pasa con la suma de las dos partes? 2) pon $k = 2$ y luego $k = -1$: ¿qué le ocurre a cada parte y a la total? 3) acerca $c$ a $5.5$: ¿qué pasa con la parte \naranja{naranja} y por qué? 4) ¿qué propiedad ves en la integral total cuando solo cambia $c$?`,
      explore: {
        params: [
          { name: 'c', label: 'c', min: 0.5, max: 5.5, step: 0.5, value: 3 },
          { name: 'k', label: 'k', min: -2, max: 2, step: 0.5, value: 1 },
        ],
        graph: graph({
          x: [-1, 7],
          y: [-9, 9],
          fns: [{ expr: 'k*(x/2 + 1)', color: 'gris' }],
          areas: [
            { expr: 'k*(x/2 + 1)', from: 0, to: 'c', color: 'azul' },
            { expr: 'k*(x/2 + 1)', from: 'c', to: 6, color: 'naranja' },
          ],
          alt: 'Recta que depende de k; la región entre la recta y el eje horizontal de cero a seis está partida en c: la parte izquierda es azul y la derecha naranja.',
        }),
        readouts: [
          { label: r`Integral de $0$ a $c$ (\azul{azul})`, expr: 'k*(c^2/4 + c)', decimals: 2 },
          { label: r`Integral de $c$ a $6$ (\naranja{naranja})`, expr: 'k*(15 - (c^2/4 + c))', decimals: 2 },
          { label: r`Integral de $0$ a $6$`, expr: 'k*15', decimals: 2 },
        ],
        prompt: r`La integral total de $0$ a $6$ no cambia al mover $c$, pero sí cuando $k$ cambia.`,
      },
    },

    formulas: [
      r`\int_b^a f(x)\,dx = -\int_a^b f(x)\,dx`,
      r`\int_a^b k\,dx = k\,(b - a)`,
      r`\int_a^b \bigl[c\,f(x) + d\,g(x)\bigr]dx = c\int_a^b f(x)\,dx + d\int_a^b g(x)\,dx`,
      r`\int_a^c f = \int_a^b f + \int_b^c f`,
      r`m \le f \le M \;\Rightarrow\; m\,(b - a) \le \int_a^b f \le M\,(b - a)`,
    ],

    mistakes: [
      {
        wrong: r`$\int_a^b f(x)\,g(x)\,dx = \int_a^b f(x)\,dx \cdot \int_a^b g(x)\,dx$`,
        right: r`No existe una propiedad así para productos.`,
        why: r`La linealidad solo cubre sumas y múltiplos constantes. Por ejemplo, con $f = g = 1$ en $[0, 2]$: $\int f g = 2$, pero $\int f \cdot \int g = 4$.`,
      },
      {
        wrong: r`Si $\int_1^4 f = 5$, entonces $\int_1^4 (f + 2)\,dx = 5 + 2 = 7$`,
        right: r`$\int_1^4 (f + 2)\,dx = 5 + 2\,(4 - 1) = 11$`,
        why: r`La integral de una constante $k$ es $k\,(b - a)$, no $k$: es el área de un rectángulo de altura $k$ y base $b - a$.`,
      },
      {
        wrong: r`$\int_5^2 f(x)\,dx = \int_2^5 f(x)\,dx$`,
        right: r`$\int_5^2 f(x)\,dx = -\int_2^5 f(x)\,dx$`,
        why: r`Al intercambiar los límites la integral cambia de signo. Escribe siempre los límites en orden antes de comparar o sumar integrales.`,
      },
    ],

    realWorld: r`Si conoces el gasto total de agua de una ciudad en cada mes, el del trimestre es la suma de los tres meses (aditividad); y si el gasto por hora nunca baja de un mínimo ni sube de un máximo, el gasto del día queda acotado entre «mínimo × 24» y «máximo × 24».`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'aditividad':
        return aditividad(rng, level);
      case 'acotar':
        return acotar(rng, level);
      case 'conceptual':
        return conceptual(rng, level);
      default:
        return linealidad(rng, level);
    }
  },
});
