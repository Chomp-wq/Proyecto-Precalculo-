/**
 * Funciones racionales: reunir intersecciones, asíntotas y signos para analizar e identificar la gráfica.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, numberline, Frac } from '@/content/kit';
import type { Figure, GraphSpec, Level, Problem, Rng } from '@/core/types';
import {
  fr, sortFr, divTex, specNum, specDen, specExpr, specFactoredTex, specExpandedTex, specEval, specHA,
  type RFSpec,
} from './_funciones-racionales';

const VARIANTS = ['identificar-grafica', 'grafica-a-formula', 'analisis', 'signos'] as const;
type Variant = (typeof VARIANTS)[number];
type Kind = 'A' | 'B' | 'C' | 'D';

/* -------------------------------------------------------------------------- */
/*  Funciones con ceros y polos enteros                                        */
/* -------------------------------------------------------------------------- */

/** A: 1 cero, 1 polo. B: 1 cero, 2 polos. C: 0 ceros, 2 polos. D: 2 ceros, 2 polos. */
function randSpec(rng: Rng, kind: Kind): RFSpec {
  for (let i = 0; i < 300; i++) {
    const nz = kind === 'A' || kind === 'B' ? 1 : kind === 'C' ? 0 : 2;
    const np = kind === 'A' ? 1 : 2;
    const roots = rng.distinctInts(nz + np, -5, 5, [0]);
    const zeros = roots.slice(0, nz);
    const poles = roots.slice(nz);
    if (poles.some((p) => Math.abs(p) > 4)) continue;
    const c = rng.pick(kind === 'C' ? [1, 2, 3, -1, -2, -3] : kind === 'A' ? [1, 2, 3, -1, -2, -3] : [1, 2, 3, -1, -2]);
    const s: RFSpec = { c, zeros, poles };
    const y0 = specEval(s, 0);
    if (!y0 || Math.abs(y0.toNumber()) > 6 || y0.isZero()) continue;
    return s;
  }
  return { c: 1, zeros: [1], poles: [2] };
}

/** ¿Dos funciones coinciden en varios puntos de muestra? */
function sameFunction(a: RFSpec, b: RFSpec): boolean {
  for (const k of [-5.5, -3.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5, 4.5, 6.5]) {
    const x = Frac.of(Math.round(k * 2), 2);
    const va = specEval(a, x);
    const vb = specEval(b, x);
    if (!va || !vb) return false;
    if (!va.equals(vb)) return false;
  }
  return true;
}

const validSpec = (s: RFSpec): boolean =>
  s.poles.length > 0 && new Set([...s.zeros, ...s.poles]).size === s.zeros.length + s.poles.length && s.zeros.every((z) => z !== 0) && s.poles.every((p) => p !== 0);

/** Tres funciones parecidas pero distintas (errores típicos de signo y de posición). */
function distractors(rng: Rng, s: RFSpec): RFSpec[] {
  const parity = (s.zeros.length + s.poles.length) % 2 === 0 ? 1 : -1;
  const cands: RFSpec[] = [];
  // f(−x): refleja las asíntotas verticales y los ceros
  cands.push({ c: s.c * parity, zeros: s.zeros.map((z) => -z), poles: s.poles.map((p) => -p) });
  // signo de c opuesto
  cands.push({ ...s, c: -s.c });
  // un polo con el signo cambiado
  const pi = rng.int(0, s.poles.length - 1);
  cands.push({ ...s, poles: s.poles.map((p, i) => (i === pi ? -p : p)) });
  // un cero con el signo cambiado
  if (s.zeros.length > 0) {
    const zi = rng.int(0, s.zeros.length - 1);
    cands.push({ ...s, zeros: s.zeros.map((z, i) => (i === zi ? -z : z)) });
  }
  // otra asíntota horizontal
  if (s.zeros.length === s.poles.length) cands.push({ ...s, c: s.c > 0 ? s.c + 1 : s.c - 1 });
  // cero y polo intercambiados
  if (s.zeros.length === 1 && s.poles.length === 1) cands.push({ c: s.c, zeros: [s.poles[0]], poles: [s.zeros[0]] });
  // un polo desplazado
  cands.push({ ...s, poles: s.poles.map((p, i) => (i === pi ? p + (p < 4 ? 1 : -1) : p)) });

  const out: RFSpec[] = [];
  for (const cnd of rng.shuffle(cands)) {
    if (!validSpec(cnd)) continue;
    if (sameFunction(cnd, s) || out.some((o) => sameFunction(o, cnd))) continue;
    if (cnd.poles.some((p) => Math.abs(p) > 6)) continue;
    out.push(cnd);
    if (out.length === 3) break;
  }
  return out;
}

/* -------------------------------------------------------------------------- */
/*  Figuras                                                                    */
/* -------------------------------------------------------------------------- */

const nodeLabel = (x: number | Frac, y: number | Frac): string => fmt.point(x, y);

/** Gráfica de f con sus asíntotas punteadas; con `marks` añade los puntos de intersección rotulados. */
function specGraph(s: RFSpec, marks: boolean, alt: string): GraphSpec {
  const ha = specHA(s);
  const y0 = specEval(s, 0);
  const points: NonNullable<GraphSpec['points']> = [];
  if (marks) {
    for (const z of s.zeros) points.push({ x: z, y: 0, color: 'verde', label: nodeLabel(z, 0) });
    if (y0 && Math.abs(y0.toNumber()) <= 7.5) points.push({ x: 0, y: y0.toNumber(), color: 'morado', label: nodeLabel(0, y0) });
  }
  return graph({
    x: [-8, 8],
    y: [-8, 8],
    fns: [{ expr: specExpr(s), color: 'azul' }],
    vlines: s.poles.map((p) => ({ at: p, color: 'rojo' as const, dashed: true })),
    hlines: ha !== null ? [{ at: ha, color: 'naranja' as const, dashed: true }] : [],
    points,
    alt,
  });
}

const kindFor = (rng: Rng, level: Level): Kind => (level === 1 ? 'A' : level === 2 ? rng.pick<Kind>(['B', 'C', 'B']) : rng.pick<Kind>(['D', 'D', 'B']));

const polesTex = (s: RFSpec): string => sortFr(s.poles.map((p) => fr(p))).map((p) => `x = ${fmt.num(p)}`).join(r`,\ `);

const haTex = (s: RFSpec): string => `y = ${fmt.num(fr(specHA(s) ?? 0))}`;

/** Resumen de características para la solución de las variantes de identificación. */
function featureSteps(s: RFSpec, finalText: string) {
  const ha = specHA(s) as number;
  const N = specNum(s);
  const D = specDen(s);
  const poles = sortFr(s.poles.map((p) => fr(p)));
  const zeros = sortFr(s.zeros.map((z) => fr(z)));
  const nHa = s.zeros.length === s.poles.length;
  return [
    step(
      r`**Asíntotas verticales.** Iguala a $0$ el denominador (no se cancela nada con el numerador).`,
      r`${D.toLatex()} = 0 \;\Rightarrow\; ${polesTex(s)}`,
      { prompt: r`¿En qué valores de $x$ hay asíntotas verticales?`, answer: ans.set(poles, { label: 'x' }) },
    ),
    step(
      nHa
        ? r`**Asíntota horizontal.** Los grados del numerador y del denominador son iguales (${s.zeros.length}), así que es el cociente de los coeficientes principales.`
        : r`**Asíntota horizontal.** El grado del numerador (${s.zeros.length}) es menor que el del denominador (${s.poles.length}), así que es $y = 0$.`,
      r`${haTex(s)}`,
      { prompt: r`¿Cuál es la asíntota horizontal?`, answer: ans.eq('y', fr(ha).toExpr(), 'explicit') },
    ),
    step(
      zeros.length
        ? r`**Intersecciones.** Con el eje $x$: ceros del numerador. Con el eje $y$: $f(0)$.`
        : r`**Intersecciones.** El numerador es una constante distinta de $0$: no corta el eje $x$. Con el eje $y$: $f(0)$.`,
      zeros.length
        ? r`${zeros.map((z) => fmt.point(z, 0)).join(r`,\ `)}\qquad f(0) = ${divTex(N.eval(0), D.eval(0))}`
        : r`f(0) = ${divTex(N.eval(0), D.eval(0))}`,
    ),
    step(finalText, undefined),
  ];
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: elegir la gráfica de una fórmula                               */
/* -------------------------------------------------------------------------- */

function identificarGrafica(rng: Rng, level: Level): Problem {
  let s = randSpec(rng, kindFor(rng, level));
  let others = distractors(rng, s);
  for (let i = 0; i < 20 && others.length < 3; i++) {
    s = randSpec(rng, kindFor(rng, level));
    others = distractors(rng, s);
  }
  const all = [s, ...others];
  const alt = 'Gráfica de una función racional con sus asíntotas dibujadas con líneas punteadas.';
  const options = all.map((spec) => ({ figure: specGraph(spec, false, alt) as Figure }));
  const shown = level === 3 ? specExpandedTex(s) : specFactoredTex(s);

  return {
    variant: 'identificar-grafica',
    statement: r`¿Cuál de las gráficas corresponde a $f(x) = ${shown}$? Las líneas punteadas son las asíntotas de cada gráfica.`,
    answer: ans.choice(options, 0),
    seconds: 100,
    hints: [
      r`Halla primero las asíntotas verticales (ceros del denominador) y la horizontal (por los grados). Descarta las gráficas que no las tengan.`,
      r`Si quedan dos, usa una intersección: calcula $f(0)$ o los ceros del numerador.`,
    ],
    solution: featureSteps(
      s,
      r`Busca la gráfica con asíntotas verticales en ${polesTex(s) ? `$${polesTex(s)}$` : ''}, asíntota horizontal $${haTex(s)}$ y las intersecciones calculadas. Las otras tienen alguna asíntota o intersección en un lugar distinto (por ejemplo, con el signo cambiado).`,
    ),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: elegir la fórmula de una gráfica                               */
/* -------------------------------------------------------------------------- */

function graficaAFormula(rng: Rng, level: Level): Problem {
  let s = randSpec(rng, kindFor(rng, level));
  let others = distractors(rng, s);
  for (let i = 0; i < 20 && others.length < 3; i++) {
    s = randSpec(rng, kindFor(rng, level));
    others = distractors(rng, s);
  }
  const texts = [s, ...others].map((spec) => r`$f(x) = ${specFactoredTex(spec)}$`);
  const poles = sortFr(s.poles.map((p) => fr(p)));
  const zeros = sortFr(s.zeros.map((z) => fr(z)));
  const y0 = specEval(s, 0) as Frac;
  const ha = specHA(s) as number;

  return {
    variant: 'grafica-a-formula',
    statement: r`¿Qué función racional tiene esta gráfica? Las líneas punteadas son sus asíntotas y los puntos marcan las intersecciones con los ejes.`,
    figure: specGraph(s, true, `Gráfica azul de una función racional con asíntotas verticales y horizontal punteadas y puntos rotulados en las intersecciones con los ejes.`),
    answer: ans.choice(texts, 0),
    seconds: 100,
    hints: [
      r`Cada asíntota vertical en $x = a$ pide un factor $(x - a)$ en el denominador; cada intersección con el eje $x$ en $x = b$ pide un factor $(x - b)$ en el numerador.`,
      r`La asíntota horizontal te dice el coeficiente principal (o $y = 0$ si el denominador tiene mayor grado). Comprueba con el punto de intersección con el eje $y$.`,
    ],
    solution: [
      step(
        r`Las asíntotas verticales dan los factores del denominador: una en $x = a$ pide el factor $(x - a)$ abajo.`,
        r`${polesTex(s)}`,
        { prompt: r`¿En qué valores de $x$ están las asíntotas verticales?`, answer: ans.set(poles, { label: 'x' }) },
      ),
      step(
        zeros.length
          ? r`Las intersecciones con el eje $x$ dan los factores del numerador: ${zeros.map((z) => `$x = ${fmt.num(z)}$`).join(', ')}.`
          : r`La gráfica no corta el eje $x$, así que el numerador no tiene ceros: es una constante.`,
        zeros.length ? r`\text{numerador con factores } ${zeros.map((z) => `(x ${fmt.signed(z.neg())})`).join('')}` : undefined,
      ),
      step(
        s.zeros.length === s.poles.length
          ? r`La asíntota horizontal es $${haTex(s)}$: como los grados son iguales, el coeficiente principal de la función es $${ha}$.`
          : r`La asíntota horizontal es $y = 0$: el denominador tiene mayor grado. Para fijar la constante, usa la intersección con el eje $y$: debe ser $f(0) = ${fmt.num(y0)}$.`,
      ),
      step(r`La función que cumple todo es $f(x) = ${specFactoredTex(s)}$. Las demás tienen alguna asíntota o intersección en otro lugar.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: análisis completo                                              */
/* -------------------------------------------------------------------------- */

function analisis(rng: Rng, level: Level): Problem {
  const kind: Kind = level === 1 ? 'A' : level === 2 ? rng.pick<Kind>(['A', 'B', 'D']) : rng.pick<Kind>(['B', 'D', 'D']);
  const s = randSpec(rng, kind);
  const N = specNum(s);
  const D = specDen(s);
  const poles = sortFr(s.poles.map((p) => fr(p)));
  const zeros = sortFr(s.zeros.map((z) => fr(z)));
  const ha = fr(specHA(s) as number);
  const y0 = specEval(s, 0) as Frac;
  const shown = level === 3 ? specExpandedTex(s) : specFactoredTex(s);
  const nHa = s.zeros.length === s.poles.length;

  const parts: [string, ReturnType<typeof ans.set> | ReturnType<typeof ans.eq> | ReturnType<typeof ans.frac>][] = [
    [r`Asíntotas verticales`, ans.set(poles, { label: 'x' })],
    [r`Asíntota horizontal`, ans.eq('y', ha.toExpr(), 'explicit')],
  ];
  const oracle: NonNullable<Problem['oracle']> = [{ kind: 'roots', lhs: D.toExpr(), rhs: '0', part: 0 }];
  if (level >= 2) {
    parts.push([r`Intersecciones con el eje $x$`, ans.set(zeros, { label: 'x' })]);
    oracle.push({ kind: 'roots', lhs: `(${N.toExpr()})/(${D.toExpr()})`, rhs: '0', part: 2 });
  }
  if (level >= 3) {
    parts.push([r`Intersección con el eje $y$: $y =$`, ans.frac(y0)]);
    oracle.push({ kind: 'value', expr: `(${N.toExpr()})/(${D.toExpr()})`, at: { x: 0 }, part: 3 });
  }

  const steps = [
    step(
      level === 3
        ? r`Factoriza el numerador y el denominador para ver los ceros y los factores que se cancelan (aquí no se cancela ninguno).`
        : r`La función ya está factorizada: lee de ahí los ceros del numerador y del denominador.`,
      r`f(x) = ${specFactoredTex(s)}`,
    ),
    step(
      r`**Asíntotas verticales:** los ceros del denominador, ya que ninguno se cancela con el numerador.`,
      r`${polesTex(s)}`,
      { prompt: r`¿En qué valores de $x$ hay asíntotas verticales?`, answer: ans.set(poles, { label: 'x' }) },
    ),
    step(
      nHa
        ? r`**Asíntota horizontal:** los grados del numerador y del denominador son iguales (${s.zeros.length}); es el cociente de los coeficientes principales.`
        : r`**Asíntota horizontal:** el grado del numerador (${s.zeros.length}) es menor que el del denominador (${s.poles.length}).`,
      haTex(s),
    ),
  ];
  if (level >= 2) {
    steps.push(
      step(
        r`**Eje $x$:** los ceros del numerador, que están en el dominio.`,
        r`${zeros.map((z) => `x = ${fmt.num(z)}`).join(r`,\ `)}`,
      ),
    );
  }
  if (level >= 3) {
    steps.push(step(r`**Eje $y$:** calcula $f(0)$.`, r`f(0) = ${divTex(N.eval(0), D.eval(0))}`));
  }

  return {
    variant: 'analisis',
    statement: r`Para $f(x) = ${shown}$, halla ${level === 1 ? 'las asíntotas' : level === 2 ? 'las asíntotas y las intersecciones con el eje $x$' : 'las asíntotas y las intersecciones con los ejes'}. Escribe la asíntota horizontal como una ecuación${level === 3 ? r` y el valor de $y$ de la intersección con el eje $y$ como entero o fracción simplificada` : ''}.`,
    answer: ans.multi(parts),
    oracle,
    seconds: level === 1 ? 70 : level === 2 ? 110 : 160,
    hints: [
      r`Las asíntotas verticales vienen de los ceros del denominador; la horizontal, de comparar los grados.`,
      level >= 2 ? r`Los ceros del numerador son las intersecciones con el eje $x$. ${level >= 3 ? 'Para el eje $y$, calcula $f(0)$.' : ''}` : r`Compara el grado del numerador con el del denominador: ¿quién manda?`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: signos                                                         */
/* -------------------------------------------------------------------------- */

function signos(rng: Rng, level: Level): Problem {
  const kind: Kind = level === 1 ? rng.pick<Kind>(['A', 'C']) : level === 2 ? 'B' : 'D';
  const s = randSpec(rng, kind);
  const ops = level === 1 ? (['gt', 'lt'] as const) : (['gt', 'lt', 'ge', 'le'] as const);
  const op = rng.pick([...ops]);
  const wantPositive = op === 'gt' || op === 'ge';
  const inclusive = op === 'ge' || op === 'le';
  const opTex = op === 'gt' ? '>' : op === 'lt' ? '<' : op === 'ge' ? r`\geq` : r`\leq`;
  const zeros = sortFr(s.zeros.map((z) => fr(z)));
  const crit = sortFr([...s.zeros, ...s.poles].map((v) => fr(v)));
  const isZero = (v: Frac): boolean => zeros.some((z) => z.equals(v));

  const edges: (Frac | '-inf' | 'inf')[] = ['-inf', ...crit, 'inf'];
  const rows: { tex: string; test: Frac; val: Frac; pos: boolean }[] = [];
  for (let i = 0; i < edges.length - 1; i++) {
    const a = edges[i];
    const b = edges[i + 1];
    const test = a === '-inf' ? (b as Frac).sub(1) : b === 'inf' ? (a as Frac).add(1) : (a as Frac).add(b as Frac).div(2);
    const val = specEval(s, test) as Frac;
    rows.push({ tex: fmt.interval(a, b), test, val, pos: val.sign() > 0 });
  }
  const pieces: { ex: string; tex: string; from: number | '-inf'; to: number | 'inf'; fc: boolean; tc: boolean }[] = [];
  for (let i = 0; i < rows.length; i++) {
    if (rows[i].pos !== wantPositive) continue;
    const a = edges[i];
    const b = edges[i + 1];
    const ca = inclusive && a !== '-inf' && isZero(a as Frac);
    const cb = inclusive && b !== 'inf' && isZero(b as Frac);
    pieces.push({
      ex: ex.interval(a, b, ca, cb),
      tex: fmt.interval(a, b, ca, cb),
      from: a === '-inf' ? '-inf' : (a as Frac).toNumber(),
      to: b === 'inf' ? 'inf' : (b as Frac).toNumber(),
      fc: ca,
      tc: cb,
    });
  }
  const lo = crit[0].toNumber() - 2;
  const hi = crit[crit.length - 1].toNumber() + 2;
  const line = numberline({
    range: [lo, hi],
    intervals: pieces.map((p) => ({ from: p.from, to: p.to, fromClosed: p.fc, toClosed: p.tc, color: 'azul' as const })),
    points: crit.map((c) => ({ x: c.toNumber(), label: fmt.num(c), open: !(inclusive && isZero(c)), color: isZero(c) ? ('verde' as const) : ('rojo' as const) })),
    alt: 'Recta numérica con los puntos críticos marcados y los intervalos donde se cumple la desigualdad resaltados.',
  });
  const critTex = crit.map((c) => fmt.num(c)).join(r`,\ `);
  const sign = (b: boolean): string => (b ? '$+$' : '$-$');

  return {
    variant: 'signos',
    statement: r`Para $f(x) = ${specFactoredTex(s)}$, ¿en qué intervalos se cumple $f(x) ${opTex} 0$? Escribe la respuesta en notación de intervalos.`,
    answer: ans.interval(ex.union(...pieces.map((p) => p.ex))),
    seconds: level === 1 ? 80 : 130,
    hints: [
      r`La función solo puede cambiar de signo en los ceros del numerador y del denominador. Márcalos en la recta numérica.`,
      inclusive
        ? r`Prueba un valor en cada intervalo. Los ceros del numerador (donde $f = 0$) sí se incluyen en la respuesta; los valores que anulan el denominador, nunca.`
        : r`Prueba un valor de cada intervalo para saber el signo de $f$. Con desigualdad estricta, los extremos no se incluyen.`,
    ],
    solution: [
      step(
        r`La función solo puede cambiar de signo en los ceros del numerador (donde $f = 0$) y en los ceros del denominador (donde no está definida). Esos puntos dividen la recta en intervalos.`,
        r`x = ${critTex}`,
        { prompt: r`¿Cuántos puntos críticos (ceros del numerador y del denominador) hay en total?`, answer: ans.num(crit.length) },
      ),
      step(
        r`Elige un valor de prueba en cada intervalo y calcula el signo de $f$ ahí. En todo el intervalo el signo es el mismo.`,
        undefined,
        undefined,
        table({
          headers: ['Intervalo', 'Valor de prueba', r`$f$ en ese valor`, 'Signo'],
          rows: rows.map((row) => [`$${row.tex}$`, `$${fmt.num(row.test)}$`, `$${fmt.num(row.val)}$`, sign(row.pos)]),
          alt: 'Tabla con cada intervalo, un valor de prueba, el valor de la función y su signo.',
        }),
      ),
      step(
        wantPositive
          ? r`Buscas $f(x) ${opTex} 0$: toma los intervalos donde el signo es $+$. ${inclusive ? 'Incluye los ceros del numerador (corchete) y deja fuera los del denominador (paréntesis).' : 'Como la desigualdad es estricta, los extremos van con paréntesis.'}`
          : r`Buscas $f(x) ${opTex} 0$: toma los intervalos donde el signo es $-$. ${inclusive ? 'Incluye los ceros del numerador (corchete) y deja fuera los del denominador (paréntesis).' : 'Como la desigualdad es estricta, los extremos van con paréntesis.'}`,
        pieces.map((p) => p.tex).join(r` \cup `),
        undefined,
        line,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'funciones-racionales/graficar',

  lesson: {
    intro: r`Para entender la gráfica de una función racional reúnes sus pistas en orden: dominio y huecos, intersecciones con los ejes, asíntotas verticales, asíntota horizontal (u oblicua) y el signo de la función entre los puntos críticos. Con eso sabes por dónde pasa la curva, a qué rectas se pega y de qué lado de cada una va, y puedes reconocer su gráfica entre varias.`,

    visual: {
      text: r`Analiza $f(x) = \dfrac{\verde{2(x - 1)(x + 3)}}{\rojo{(x + 2)(x - 3)}}$.

- Los ceros del numerador, \verde{$x = 1$ y $x = -3$}, son los cortes con el eje $x$ (puntos verdes). El corte con el eje $y$ es $f(0) = 1$.
- Los ceros del denominador, \rojo{$x = -2$ y $x = 3$}, son las asíntotas verticales (rectas rojas).
- Los grados son iguales, así que la asíntota horizontal es el cociente de los coeficientes principales: \naranja{$y = 2$}.
- El signo de $f$ cambia en cada uno de esos cuatro puntos: $+,\ -,\ +,\ -,\ +$ de izquierda a derecha.

Fíjate en que la curva cruza su asíntota horizontal \naranja{$y = 2$} en $x = -1$: eso sí se permite. Lo que la curva nunca hace es cruzar una asíntota vertical.`,
      figures: [
        {
          figure: graph({
            x: [-8, 8],
            y: [-8, 8],
            fns: [{ expr: '2(x-1)(x+3)/((x+2)(x-3))', color: 'azul' }],
            vlines: [
              { at: -2, color: 'rojo', dashed: true },
              { at: 3, color: 'rojo', dashed: true },
            ],
            hlines: [{ at: 2, color: 'naranja', dashed: true }],
            points: [
              { x: 1, y: 0, color: 'verde', label: r`(1, 0)` },
              { x: -3, y: 0, color: 'verde', label: r`(-3, 0)` },
              { x: 0, y: 1, color: 'morado', label: r`(0, 1)` },
            ],
            alt: `Curva azul con tres partes separadas por dos rectas verticales punteadas rojas en x igual a menos dos y x igual a tres, y una recta horizontal punteada naranja en y igual a dos. Puntos en los cortes con los ejes.`,
          }),
          caption: r`Las \rojo{asíntotas verticales} separan la gráfica en tres partes; la \naranja{horizontal} describe los extremos; los puntos \verde{verdes} y \morado{morado} son los cortes con los ejes.`,
        },
        {
          figure: table({
            headers: ['Paso', 'Qué haces', 'Resultado'],
            rows: [
              ['1. Dominio y huecos', 'Ceros del denominador; factores comunes', r`$x \neq -2,\ 3$; sin huecos`],
              ['2. Intersecciones', r`Ceros del numerador; $f(0)$`, r`$x = 1,\ -3$; $y = 1$`],
              ['3. Asíntotas', 'Denominador en cero; comparar grados', r`$x = -2,\ x = 3;\ y = 2$`],
              ['4. Signos', 'Un valor de prueba por intervalo', r`$+,\ -,\ +,\ -,\ +$`],
            ],
            alt: 'Tabla con los cuatro pasos para analizar una función racional y el resultado de cada uno en el ejemplo.',
          }),
          caption: r`Un orden fijo evita olvidar pistas.`,
        },
      ],
    },

    auditory: {
      script:
        'Graficar una función racional es como resolver un misterio con pistas, y conviene seguir siempre el mismo orden. ' +
        'Primera pista: el dominio. Busca dónde el denominador vale cero, porque ahí la función no existe. Si algún factor se cancela, ahí hay un hueco. ' +
        'Segunda pista: los cortes con los ejes. El numerador en cero te da los cortes con el eje horizontal, y sustituir equis por cero te da el corte con el eje vertical. ' +
        'Tercera: las asíntotas. Los ceros del denominador que sobreviven son paredes verticales que la curva nunca cruza. Para la asíntota horizontal comparas los grados de arriba y de abajo. ' +
        'Cuarta: los signos. Entre dos puntos críticos consecutivos la función conserva su signo, así que basta probar un valor en cada tramo. ' +
        'Con estas pistas ya sabes dónde está la curva y hacia dónde se dispara. Y recuerda: la curva sí puede cruzar su asíntota horizontal, pero nunca una vertical.',
      mnemonic: 'Dominio, cortes, asíntotas, signos: cuatro pistas, siempre en ese orden.',
      selfTalk: 'Explica con tus palabras qué información te da cada pista (dominio, cortes, asíntotas y signos) y cómo las combinas para saber por dónde pasa la curva.',
    },

    reading: {
      text: r`**Procedimiento para analizar $f(x) = \dfrac{P(x)}{Q(x)}$.**

1. **Factoriza** $P$ y $Q$ y simplifica. Los factores cancelados dan huecos.
2. **Dominio:** $\R$ sin los ceros de $Q$ (de la expresión original).
3. **Intersecciones:** con el eje $x$, los ceros de $P$ que están en el dominio; con el eje $y$, el punto $(0, f(0))$ si $0$ está en el dominio.
4. **Asíntotas verticales:** los ceros del denominador simplificado.
5. **Asíntota horizontal u oblicua:** compara $n = \operatorname{gr} P$ con $m = \operatorname{gr} Q$. Si $n < m$: $y = 0$. Si $n = m$: $y = \frac{a_n}{b_m}$. Si $n = m + 1$: asíntota oblicua (división). Si $n \geq m + 2$: ninguna recta.
6. **Signos:** marca en una recta numérica los ceros de $P$ y de $Q$; elige un valor de prueba en cada intervalo para conocer el signo de $f$.
7. **Traza:** une los datos; cada rama se acerca a las asíntotas según el signo.

**Notas.**

- $f$ solo puede cambiar de signo en un cero del numerador o del denominador, y solo si el factor tiene multiplicidad impar.
- La gráfica nunca cruza una asíntota vertical, pero **puede** cruzar la horizontal (o la oblicua) en valores intermedios.
- Para elegir entre varias gráficas, verifica primero las asíntotas y luego una o dos intersecciones.`,
      terms: [
        { term: 'Punto crítico', def: r`Valor de $x$ que anula el numerador o el denominador; ahí la función puede cambiar de signo.` },
        { term: 'Valor de prueba', def: r`Número elegido dentro de un intervalo para averiguar el signo de $f$ en todo ese intervalo.` },
        { term: 'Hueco', def: r`Punto que falta en la gráfica porque un factor se cancela entre el numerador y el denominador.` },
      ],
    },

    kinesthetic: {
      activity: r`En $f(x) = \dfrac{2(x - z)}{(x - p)(x - 3)}$ mueve $z$ y $p$. 1) Predice y comprueba: ¿dónde corta el eje $x$? ¿Cuáles son las asíntotas verticales? 2) Mueve $p$ a la izquierda y a la derecha de $z$ y observa cómo cambia el signo de la curva en cada tramo. 3) Haz $z = p$: ¿sigue siendo asíntota la recta punteada? ¿Qué pasó con el corte con el eje $x$? 4) Escribe en qué intervalos $f(x) > 0$ para tres configuraciones distintas y verifícalo con la curva.`,
      explore: {
        params: [
          { name: 'z', label: 'z', min: -4, max: 4, step: 1, value: 1 },
          { name: 'p', label: 'p', min: -4, max: 2, step: 1, value: -2 },
        ],
        graph: graph({
          x: [-8, 8],
          y: [-8, 8],
          fns: [{ expr: '2(x - z)/((x - p)(x - 3))', color: 'azul' }],
          vlines: [
            { at: 'p', color: 'rojo', dashed: true },
            { at: 3, color: 'rojo', dashed: true },
          ],
          points: [{ x: 'z', y: 0, color: 'verde' }],
          alt: `Curva azul con dos rectas verticales punteadas rojas, una fija en x igual a tres y otra que se mueve con el deslizador p, y un punto verde sobre el eje x en el cero del numerador.`,
        }),
        readouts: [
          { label: r`Corte con el eje $x$: $x = z$`, expr: 'z', decimals: 0 },
          { label: r`Asíntota vertical móvil: $x = p$`, expr: 'p', decimals: 0 },
        ],
        prompt: r`Las rectas \rojo{rojas} son las asíntotas verticales ($x = p$ y $x = 3$) y el punto \verde{verde} es el cero del numerador (si $z$ coincide con $p$ o con $3$, no hay corte con el eje $x$). Observa el signo de la curva a cada lado de ellos.`,
      },
    },

    formulas: [
      r`\text{Ceros de } f:\ P(x) = 0 \qquad \text{Asíntotas verticales:}\ Q(x) = 0`,
      r`n < m \Rightarrow y = 0, \qquad n = m \Rightarrow y = \dfrac{a_n}{b_m}`,
      r`\text{Intersección con el eje } y:\ (0, f(0))`,
    ],

    mistakes: [
      {
        wrong: r`Dibujo la curva atravesando la recta punteada vertical en $x = 3$.`,
        right: r`La curva se acerca a $x = 3$ por cada lado, subiendo o bajando sin límite, pero nunca la cruza.`,
        why: r`En $x = 3$ la función no está definida, así que no hay ningún punto de la gráfica sobre esa recta.`,
      },
      {
        wrong: r`La gráfica no puede tocar la asíntota horizontal $y = 2$, así que descarto esta gráfica.`,
        right: r`Una gráfica sí puede cruzar su asíntota horizontal; lo que importa es lo que hace en los extremos.`,
        why: r`La asíntota horizontal describe $f(x)$ cuando $|x|$ es muy grande, no en valores intermedios de $x$.`,
      },
      {
        wrong: r`En $f(x) = \dfrac{x}{(x - 2)^{2}}$ el signo cambia al cruzar $x = 2$.`,
        right: r`El signo no cambia en $x = 2$: $f$ es positiva (para $x > 0$) a ambos lados.`,
        why: r`Un factor con multiplicidad par no cambia de signo, porque $(x - 2)^{2}$ nunca es negativo. Por eso hay que probar un valor en cada intervalo en vez de alternar signos sin pensar.`,
      },
    ],

    realWorld: r`Las funciones racionales modelan costo promedio, concentraciones y tiempos de trabajo. Leer su gráfica (asíntotas, cortes y signos) permite predecir qué pasa a largo plazo y qué valores tienen sentido en el contexto.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'grafica-a-formula':
        return graficaAFormula(rng, level);
      case 'analisis':
        return analisis(rng, level);
      case 'signos':
        return signos(rng, level);
      default:
        return identificarGrafica(rng, level);
    }
  },
});
