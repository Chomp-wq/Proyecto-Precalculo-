/**
 * Sistemas lineales con tres variables, resueltos por eliminación.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, lcm } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  type Lin,
  XYZ,
  eq3,
  lhsTex,
  sysTex,
  aligned,
  scaleLin,
  addLin,
  evalLhs,
  solveLin,
  solutionAnswer,
  sumTex,
  numPart,
  solve2Steps,
  bestTarget2,
  divChain,
} from './_sistemas-a';

const VARIANTS = ['una-ausente', 'eliminar-misma', 'multiplicar'] as const;
type Variant = (typeof VARIANTS)[number];

const det3 = (m: number[][]): number =>
  m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
  m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
  m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);

/* -------------------------------------------------------------------------- */
/*  Generación de sistemas                                                     */
/* -------------------------------------------------------------------------- */

interface Sys {
  eqs: Lin[];
  /** Índice de la incógnita que se elimina primero. */
  t: number;
  /** Ecuación que no tiene la incógnita `t` (variante «una-ausente»). */
  missing: number | null;
}

const nz = (rng: Rng, lim: number): number => rng.intNZ(-lim, lim);

function genSystem(rng: Rng, level: Level, variant: Variant): Sys {
  const sLim = level === 1 ? 4 : level === 2 ? 6 : 8;
  const cLim = level === 1 ? 2 : 3;
  for (let attempt = 0; attempt < 2000; attempt++) {
    const sol = [nz(rng, sLim), nz(rng, sLim), nz(rng, sLim)];
    const t = rng.int(0, 2);
    const M: number[][] = [0, 1, 2].map(() => [nz(rng, cLim), nz(rng, cLim), nz(rng, cLim)]);
    let missing: number | null = null;
    if (variant === 'una-ausente') {
      missing = rng.int(0, 2);
      M[missing][t] = 0;
      const tc = level === 1 ? [1, 1] : level === 2 ? [1, 2] : [2, 3];
      const others = [0, 1, 2].filter((i) => i !== missing);
      const vals = rng.bool() ? tc : [tc[1], tc[0]];
      others.forEach((i, k) => {
        M[i][t] = rng.sign() * vals[k];
      });
    } else if (variant === 'eliminar-misma') {
      const tc = level === 1 ? [1, 1, 1] : level === 2 ? [1, 1, 2] : [1, 2, 3];
      const vals = rng.shuffle(tc);
      [0, 1, 2].forEach((i) => {
        M[i][t] = rng.sign() * vals[i];
      });
    } else {
      const base = level === 1 ? [[2, 3, 3], [3, 2, 2]] : [[2, 3, 3], [3, 2, 4], [2, 3, 5], [3, 4, 2], [3, 2, 5]];
      const vals = rng.shuffle(rng.pick(base));
      [0, 1, 2].forEach((i) => {
        M[i][t] = rng.sign() * vals[i];
      });
    }
    if (det3(M) === 0) continue;
    const eqs = M.map((row) => eq3(row[0], row[1], row[2], row[0] * sol[0] + row[1] * sol[1] + row[2] * sol[2]));
    if (eqs.some((e) => Math.abs(e.k) > 70)) continue;
    // Las dos ecuaciones reducidas deben conservar ambas incógnitas.
    const plan = planFor(eqs, t, missing);
    if (!plan) continue;
    if (variant === 'multiplicar') {
      const p = plan.pairs[0][0];
      const a = Math.abs(eqs[p].co[t]);
      const ok = plan.pairs.every(([i, j]) => {
        const b = Math.abs(eqs[i].co[t]);
        const c = Math.abs(eqs[j].co[t]);
        return b % c !== 0 && c % b !== 0;
      });
      if (!ok || a < 2) continue;
    }
    return { eqs, t, missing };
  }
  throw new Error('sistemas-3x3: no se pudo generar el sistema');
}

interface Plan {
  /** Pares de ecuaciones (índices) entre los que se elimina `t`. */
  pairs: [number, number][];
  /** Resultados de cada eliminación (ecuaciones en las otras dos incógnitas). */
  results: Lin[];
  /** Ecuación (índice) usada para hallar `t` al final. */
  back: number;
}

/** Decide qué pares se combinan; devuelve null si algún resultado perdería una incógnita. */
function planFor(eqs: Lin[], t: number, missing: number | null): Plan | null {
  const withT = [0, 1, 2].filter((i) => eqs[i].co[t] !== 0);
  let pairs: [number, number][];
  if (missing !== null) {
    pairs = [[withT[0], withT[1]]];
  } else {
    const pivot = [...withT].sort((a, b) => Math.abs(eqs[a].co[t]) - Math.abs(eqs[b].co[t]) || a - b)[0];
    const others = withT.filter((i) => i !== pivot);
    pairs = others.map((o) => [pivot, o] as [number, number]);
  }
  const rest = [0, 1, 2].filter((i) => i !== t);
  const results = pairs.map(([i, j]) => combine(eqs[i], eqs[j], t).res);
  if (results.some((res) => rest.some((k) => res.co[k] === 0))) return null;
  const back = [...withT].sort((a, b) => Math.abs(eqs[a].co[t]) - Math.abs(eqs[b].co[t]) || a - b)[0];
  return { pairs, results, back };
}

/** Escala y combina dos ecuaciones para cancelar la incógnita `t`. */
function combine(e: Lin, f: Lin, t: number) {
  const a = e.co[t];
  const b = f.co[t];
  const L = lcm(Math.abs(a), Math.abs(b));
  const m1 = L / Math.abs(a);
  const m2 = L / Math.abs(b);
  const s1 = scaleLin(e, m1);
  const s2 = scaleLin(f, m2);
  const same = a > 0 === b > 0;
  return { a, b, L, m1, m2, s1, s2, same, res: addLin(s1, s2, same ? -1 : 1) };
}

/* -------------------------------------------------------------------------- */
/*  Pasos de la solución                                                       */
/* -------------------------------------------------------------------------- */

function pairStep(eqs: Lin[], i: number, j: number, t: number, tagRes: string, lead: string): { step: SolutionStep; res: Lin } {
  const { a, b, L, m1, m2, s1, s2, same, res } = combine(eqs[i], eqs[j], t);
  const vt = XYZ[t];
  const n1 = i + 1;
  const n2 = j + 1;
  const scale =
    m1 === 1 && m2 === 1
      ? r`Los coeficientes de $${vt}$ son $${a}$ y $${b}$.`
      : m1 !== 1 && m2 !== 1
        ? r`Para igualar los coeficientes de $${vt}$ ($${a}$ y $${b}$) a $${L}$ en valor absoluto, multiplica la ecuación ${n1} por $${m1}$ y la ecuación ${n2} por $${m2}$.`
        : m1 !== 1
          ? r`Para igualar los coeficientes de $${vt}$ ($${a}$ y $${b}$), multiplica la ecuación ${n1} por $${m1}$.`
          : r`Para igualar los coeficientes de $${vt}$ ($${a}$ y $${b}$), multiplica la ecuación ${n2} por $${m2}$.`;
  const op = same
    ? r`Como los coeficientes de $${vt}$ quedan con el mismo signo, **resta** las ecuaciones.`
    : r`Como los coeficientes de $${vt}$ quedan opuestos, **suma** las ecuaciones.`;
  const sign = same ? '-' : '+';
  const rows: string[] = [];
  if (m1 !== 1 || m2 !== 1) {
    rows.push(`${lhsTex(s1, XYZ)} &= ${s1.k}`, `${lhsTex(s2, XYZ)} &= ${s2.k}`);
  }
  rows.push(
    `(${lhsTex(s1, XYZ)}) ${sign} (${lhsTex(s2, XYZ)}) &= ${s1.k} ${sign} ${fmt.paren(s2.k)}`,
    r`${lhsTex(res, XYZ)} &= ${res.k} && \text{(${tagRes})}`,
  );
  return {
    step: step(
      `${lead} ${scale} ${op}`,
      aligned(rows),
      { prompt: r`¿Cuánto vale el lado derecho de la ecuación (${tagRes})?`, answer: ans.num(res.k) },
    ),
    res,
  };
}

/** Línea `a·(X) + b·(Y) + c·t` en la sustitución hacia atrás. */
function substRow(e: Lin, vals: (Frac | null)[], t: number): string {
  const parts: string[] = [];
  e.co.forEach((c, i) => {
    if (c === 0) return;
    const mag = Math.abs(c);
    let body: string;
    if (i === t) body = fmt.coef(mag, XYZ[i]);
    else {
      const v = vals[i] as Frac;
      body = mag === 1 && !v.isZero() ? fmt.paren(v) : r`${mag} \cdot ${fmt.paren(v)}`;
    }
    if (parts.length === 0) parts.push(c < 0 ? `-${body}` : mag === 1 && i !== t ? fmt.num(vals[i] as Frac) : body);
    else parts.push(` ${c < 0 ? '-' : '+'} ${body}`);
  });
  return parts.join('');
}

function build(rng: Rng, level: Level, variant: Variant): Problem {
  const { eqs, t, missing } = genSystem(rng, level, variant);
  const plan = planFor(eqs, t, missing);
  if (!plan) throw new Error('sistemas-3x3: plan inválido');
  const sol = solveLin(eqs);
  if (!sol) throw new Error('sistemas-3x3: sistema singular');
  const vt = XYZ[t];
  const rest = [0, 1, 2].filter((i) => i !== t);
  const [u, v] = rest;
  const steps: SolutionStep[] = [];

  // 1) Eliminar `t` (una o dos veces).
  const reduced: { lin: Lin; id: string }[] = [];
  if (missing !== null) {
    const [i, j] = plan.pairs[0];
    const lead = r`La ecuación ${missing + 1} no tiene $${vt}$, así que basta eliminar $${vt}$ entre las otras dos: las ecuaciones ${i + 1} y ${j + 1}.`;
    const out = pairStep(eqs, i, j, t, 'A', lead);
    steps.push(out.step);
    reduced.push({ lin: out.res, id: 'A' });
    const m = eqs[missing];
    // Se conserva con sus tres coeficientes (el de la incógnita ausente es 0); el paso 2 toma u y v.
    reduced.push({ lin: { co: [...m.co], k: m.k }, id: String(missing + 1) });
  } else {
    plan.pairs.forEach(([i, j], idx) => {
      const lead =
        idx === 0
          ? r`Para pasar de tres incógnitas a dos, elimina $${vt}$ entre las ecuaciones ${i + 1} y ${j + 1}.`
          : r`Elimina $${vt}$ otra vez, ahora entre las ecuaciones ${i + 1} y ${j + 1}. Es importante que sea la **misma** incógnita.`;
      const tag = idx === 0 ? 'A' : 'B';
      const out = pairStep(eqs, i, j, t, tag, lead);
      steps.push(out.step);
      reduced.push({ lin: out.res, id: tag });
    });
  }

  // 2) Resolver el sistema 2×2 en (u, v).
  const L2: Lin[] = reduced.map(({ lin }) => ({ co: [lin.co[u], lin.co[v]], k: lin.k }));
  const names2 = [XYZ[u], XYZ[v]];
  const intro2 = steps.length;
  const solved = solve2Steps(L2[0], L2[1], bestTarget2(L2[0], L2[1]), names2, [reduced[0].id, reduced[1].id], { check: false });
  steps.push(...solved.steps);
  if (intro2 === steps.length) throw new Error('sistemas-3x3: faltan pasos');
  const uVal = solved.sol[0];
  const vVal = solved.sol[1];

  // 3) Sustituir hacia atrás para hallar `t`.
  const b = plan.back;
  const eb = eqs[b];
  const vals: (Frac | null)[] = [null, null, null];
  vals[u] = uVal;
  vals[v] = vVal;
  const known = rest.reduce((s, k) => s.add((vals[k] as Frac).mul(eb.co[k])), Frac.of(0));
  const cT = eb.co[t];
  const rhs = Frac.of(eb.k).sub(known);
  const tVal = rhs.div(cT);
  const rows = [
    `${substRow(eb, vals, t)} &= ${eb.k}`,
    `${fmt.terms([[eb.co[0] === 0 || t !== 0 ? 0 : cT, ''], [0, '']]) === '0' ? '' : ''}`,
  ].filter(Boolean);
  rows.length = 1;
  rows.push(`${fmt.terms([[cT, vt], [known, '']])} &= ${eb.k}`);
  rows.push(`${fmt.coef(cT, vt)} &= ${fmt.num(rhs)}`);
  if (cT !== 1) rows.push(`${vt} &= ${rhs.isInt() ? divChain(rhs.toNumber(), cT) : fmt.num(tVal)}`);
  const dedup = rows.filter((row, i) => i === 0 || row !== rows[i - 1]);
  steps.push(
    step(
      r`Ya tienes $${XYZ[u]} = ${fmt.num(uVal)}$ y $${XYZ[v]} = ${fmt.num(vVal)}$. Sustituye ambos en la ecuación ${b + 1} (la que tiene el coeficiente más sencillo de $${vt}$) y despeja $${vt}$.`,
      aligned(dedup),
      { prompt: r`¿Cuánto vale $${vt}$?`, answer: numPart(tVal) },
    ),
  );

  const found: Frac[] = [Frac.of(0), Frac.of(0), Frac.of(0)];
  found[u] = uVal;
  found[v] = vVal;
  found[t] = tVal;
  if (!found.every((f, i) => f.equals(sol[i]))) throw new Error('sistemas-3x3: pasos inconsistentes');

  // 4) Comprobar en una ecuación que no se usó para sustituir.
  const c = [0, 1, 2].find((i) => i !== b) as number;
  if (!evalLhs(eqs[c], found).equals(eqs[c].k)) throw new Error('sistemas-3x3: no verifica');
  steps.push(
    step(
      r`La solución es la terna $(x, y, z) = (${fmt.num(found[0])}, ${fmt.num(found[1])}, ${fmt.num(found[2])})$. Compruébala en la ecuación ${c + 1}, que no usaste para sustituir: debe cumplirse (y debería cumplirse en las tres).`,
      `${sumTex(eqs[c].co.map((co, i): [number, Frac] => [co, found[i]]))} = ${eqs[c].k}`,
    ),
  );

  const { answer, oracle } = solutionAnswer(eqs, found, [r`$x =$`, r`$y =$`, r`$z =$`]);
  const hint1 =
    missing !== null
      ? r`Una de las ecuaciones no tiene $${vt}$. Elimina $${vt}$ entre las otras dos y obtendrás un sistema $2 \times 2$ junto con esa ecuación.`
      : r`Elige una incógnita y elimínala **dos veces** (entre dos pares distintos de ecuaciones) para quedarte con un sistema de dos ecuaciones con dos incógnitas.`;
  return {
    variant,
    statement: r`Resuelve el sistema por **eliminación**. Escribe $x$, $y$ y $z$ como números enteros.

$$${sysTex(eqs, XYZ)}$$`,
    answer,
    oracle,
    seconds: variant === 'una-ausente' ? 170 : 240,
    hints: [hint1, r`Con las dos incógnitas que quedan, resuelve el sistema $2 \times 2$; luego sustituye en una ecuación original para hallar la tercera.`],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'sistemas/sistemas-3x3',

  lesson: {
    intro: r`Un sistema de tres ecuaciones con tres incógnitas pide una terna $(x, y, z)$ que cumpla las tres ecuaciones a la vez. Se resuelve por **eliminación** en cascada: primero eliminas una incógnita entre dos pares de ecuaciones, lo que deja un sistema $2 \times 2$ que ya sabes resolver; después regresas para hallar la incógnita eliminada. Es la misma idea que con dos ecuaciones, aplicada dos veces.`,

    visual: {
      text: r`Cada ecuación del sistema $\azul{x + y + z = 6}$, $\rojo{2x - y + z = 3}$, $\verde{x + 2y - z = 2}$ es un plano en el espacio. Como es difícil dibujar planos, fija $z$ en un valor y mira lo que queda en el plano $xy$: tres rectas.

En la primera figura, con $z = 1$, las tres rectas se cruzan de dos en dos pero nunca las tres en el mismo punto: ese valor de $z$ no es solución. En la segunda, con $z = 3$, las tres rectas pasan exactamente por $(1, 2)$: la solución es $(x, y, z) = (1, 2, 3)$.

La tabla resume el método: elimina la **misma** incógnita dos veces, resuelve el sistema $2 \times 2$ y regresa.`,
      figures: [
        {
          figure: graph({
            x: [-3, 8],
            y: [-4, 8],
            fns: [
              { expr: '5 - x', color: 'azul' },
              { expr: '2x - 2', color: 'rojo' },
              { expr: '(3 - x)/2', color: 'verde' },
            ],
            alt: `Tres rectas, una azul, una roja y una verde, que se cruzan de dos en dos en puntos distintos sin coincidir las tres en un mismo punto.`,
          }),
          caption: r`Con $z = 1$ las tres rectas no se cruzan en un solo punto: $z = 1$ no es la solución.`,
        },
        {
          figure: graph({
            x: [-3, 8],
            y: [-4, 8],
            fns: [
              { expr: '3 - x', color: 'azul' },
              { expr: '2x', color: 'rojo' },
              { expr: '(5 - x)/2', color: 'verde' },
            ],
            points: [{ x: 1, y: 2, color: 'naranja', label: r`(1, 2)` }],
            alt: `Tres rectas, una azul, una roja y una verde, que pasan las tres por el punto naranja uno coma dos.`,
          }),
          caption: r`Con $z = 3$ las tres rectas se cortan en \naranja{$(1, 2)$}: la solución es $(1, 2, 3)$.`,
        },
        {
          figure: table({
            headers: [r`Paso`, r`Qué haces`],
            rows: [
              ['1', r`Elige una incógnita fácil de eliminar.`],
              ['2', r`Elimínala entre las ecuaciones 1 y 2, y otra vez entre 1 y 3.`],
              ['3', r`Resuelve el sistema $2 \times 2$ resultante.`],
              ['4', r`Sustituye en una ecuación original para hallar la incógnita eliminada.`],
              ['5', r`Comprueba la terna en las tres ecuaciones.`],
            ],
            alt: `Tabla con los cinco pasos del método de eliminación para tres incógnitas.`,
          }),
          caption: r`Siempre se elimina la **misma** incógnita en los dos pares.`,
        },
      ],
    },

    auditory: {
      script:
        'Tres ecuaciones con tres incógnitas suenan a mucho trabajo, pero la idea es sencilla: reducir el problema a uno que ya sabes resolver. ' +
        'Primero eliges una incógnita para desaparecer, por ejemplo, zeta. Tomas dos ecuaciones y las combinas, sumando o restando, para que zeta se cancele. Te queda una ecuación nueva con solo equis y ye. ' +
        'Ahora tomas otro par de ecuaciones, distinto del anterior, y haces lo mismo: otra vez desaparece zeta. Es muy importante eliminar la misma incógnita las dos veces. Así obtienes una segunda ecuación con solo equis y ye. ' +
        'Con esas dos ecuaciones tienes un sistema de dos por dos. Lo resuelves como ya sabes, y encuentras equis y ye. ' +
        'Por último, regresas a una de las ecuaciones originales, pones los valores de equis y ye, y despejas zeta. ' +
        'Y como siempre, antes de terminar, comprueba tu terna en las tres ecuaciones.',
      mnemonic: 'Elimina la misma dos veces, resuelve el dos por dos, regresa por la tercera.',
      selfTalk: '¿Por qué hay que eliminar la misma incógnita en los dos pares de ecuaciones? ¿Qué pasaría si eliminaras equis en uno y zeta en el otro?',
    },

    reading: {
      text: r`**Definición.** Un sistema lineal $3 \times 3$ es un conjunto de tres ecuaciones lineales en $x$, $y$, $z$:
$$\begin{cases} a_1 x + b_1 y + c_1 z = d_1 \\ a_2 x + b_2 y + c_2 z = d_2 \\ a_3 x + b_3 y + c_3 z = d_3 \end{cases}$$
Una **solución** es una terna ordenada $(x, y, z)$ que satisface las tres ecuaciones. Geométricamente cada ecuación es un plano; si hay solución única, los tres planos se cortan en un solo punto.

**Procedimiento (eliminación).**

1. Elige una incógnita que sea fácil de eliminar (coeficientes pequeños o iguales); digamos $z$.
2. Elimina $z$ entre dos ecuaciones (multiplicando si hace falta y sumando o restando). Resulta una ecuación con $x$ y $y$.
3. Elimina $z$ otra vez entre un par **distinto** de ecuaciones. Resulta una segunda ecuación con $x$ y $y$.
4. Resuelve el sistema $2 \times 2$ en $x$ y $y$.
5. Sustituye $x$ y $y$ en una ecuación original y despeja $z$.
6. Comprueba la terna en las tres ecuaciones.

**Notas.**

- Si una ecuación ya no contiene alguna incógnita, elimina esa incógnita entre las otras dos: la tercera ecuación ya sirve como segunda ecuación del sistema $2 \times 2$.
- Siempre elimina la **misma** incógnita en los dos pares; si no, las ecuaciones resultantes no comparten variables y no forman un sistema $2 \times 2$.
- Al multiplicar una ecuación, multiplica todos sus términos, incluido el lado derecho.
- Si al eliminar aparece una igualdad falsa como $0 = 5$, el sistema no tiene solución; si aparece $0 = 0$, tiene infinitas. Estos casos se estudian con más detalle en el tema de eliminación de Gauss-Jordan.`,
      terms: [
        { term: 'Terna ordenada', def: r`Lista de tres valores $(x, y, z)$ en ese orden; es la forma de escribir la solución.` },
        { term: r`Sistema $3 \times 3$`, def: r`Sistema de tres ecuaciones lineales con tres incógnitas.` },
        { term: 'Eliminación en cascada', def: r`Eliminar una incógnita para reducir el sistema $3 \times 3$ a uno $2 \times 2$, y luego resolverlo.` },
      ],
    },

    kinesthetic: {
      activity: r`Las tres rectas del plano son lo que queda de los tres planos del sistema cuando fijas $z = c$. Mueve el deslizador $c$ y observa las tres lecturas (la altura $y$ de cada recta cuando $x = 1$). **Predice** primero: ¿para qué valor de $c$ crees que las tres rectas se cortarán en un mismo punto? Luego muévelo hasta que las tres lecturas sean iguales y las tres rectas se crucen en un solo punto. Anota $c$ y las coordenadas del cruce: ¡esa es la solución $(x, y, z)$! Compruébala sustituyendo en las tres ecuaciones.`,
      explore: {
        params: [{ name: 'c', label: 'z = c', min: -1, max: 6, step: 1, value: 1 }],
        graph: graph({
          x: [-3, 8],
          y: [-4, 8],
          fns: [
            { expr: '6 - c - x', color: 'azul' },
            { expr: '2x + c - 3', color: 'rojo' },
            { expr: '(2 + c - x)/2', color: 'verde' },
          ],
          alt: `Tres rectas de colores azul, roja y verde que cambian al mover el deslizador del valor de zeta. Solo con un valor de zeta pasan las tres por el mismo punto.`,
        }),
        readouts: [
          { label: r`Recta \azul{azul} en $x = 1$`, expr: '5 - c', decimals: 1 },
          { label: r`Recta \rojo{roja} en $x = 1$`, expr: 'c - 1', decimals: 1 },
          { label: r`Recta \verde{verde} en $x = 1$`, expr: '(1 + c)/2', decimals: 1 },
        ],
        prompt: r`Fija $z = c$ en el sistema $x + y + z = 6$, $2x - y + z = 3$, $x + 2y - z = 2$. Busca el valor de $c$ en el que las tres rectas coinciden en un punto.`,
      },
    },

    formulas: [
      r`\begin{cases} a_1 x + b_1 y + c_1 z = d_1 \\ a_2 x + b_2 y + c_2 z = d_2 \\ a_3 x + b_3 y + c_3 z = d_3 \end{cases}`,
      r`\text{Eliminar la misma incógnita entre dos pares} \;\Rightarrow\; \text{sistema } 2 \times 2`,
    ],

    mistakes: [
      {
        wrong: r`Eliminas $x$ entre las ecuaciones 1 y 2, pero eliminas $z$ entre las ecuaciones 1 y 3.`,
        right: r`Elimina la **misma** incógnita en los dos pares (por ejemplo $z$ en ambos).`,
        why: r`Si eliminas incógnitas distintas, las dos ecuaciones nuevas tienen variables distintas y no se pueden resolver juntas como un sistema $2 \times 2$.`,
      },
      {
        wrong: r`Al multiplicar $x - y + 2z = 5$ por $3$ escribes $3x - 3y + 6z = 5$.`,
        right: r`$3x - 3y + 6z = 15$`,
        why: r`Multiplicar una ecuación es multiplicar **todos** sus términos, incluido el lado derecho. Si olvidas uno, ya no es la misma ecuación.`,
      },
      {
        wrong: r`Resuelves el sistema $2 \times 2$, encuentras $x = 1$ y $y = 2$, y respondes «la solución es $(1, 2)$».`,
        right: r`Falta $z$: sustituye en una ecuación original para obtener $z = 3$ y responde $(1, 2, 3)$.`,
        why: r`Un sistema de tres incógnitas tiene una terna como solución. Al terminar el sistema $2 \times 2$ solo conoces dos de las tres incógnitas.`,
      },
    ],

    realWorld: r`Cuando tres cantidades dependen entre sí, como las proporciones de tres ingredientes que deben cumplir tres requisitos de nutrientes, o las corrientes en una red de circuitos, aparece un sistema de tres ecuaciones con tres incógnitas.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    return build(rng, level, v);
  },
});
