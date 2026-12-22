/**
 * Componentes tangencial y normal de la aceleración.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, diff, toExpr, NAMES } from '@/content/kit';
import type { Level, Oracle, Problem, Rng, SolutionStep } from '@/core/types';
import { BR, angTex, monoTex, monoExpr } from './_funciones-vectoriales';

const VARIANTS = ['desde-vectores', 'calcular', 'descomponer', 'rapidez-curvatura'] as const;
type Variant = (typeof VARIANTS)[number];

const V = r`\mathbf{v}`;
const A = r`\mathbf{a}`;
const AT = r`a_{T}`;
const AN = r`a_{N}`;

type I3 = [number, number, number];

/** Marcos ortonormales racionales: T = t/m y N = n/m son perpendiculares y unitarios. */
const FRAMES: { m: number; t: I3; n: I3 }[] = [
  { m: 3, t: [1, 2, 2], n: [2, 1, -2] },
  { m: 3, t: [2, -2, 1], n: [1, 2, 2] },
  { m: 5, t: [3, 4, 0], n: [-4, 3, 0] },
  { m: 5, t: [3, 4, 0], n: [0, 0, 5] },
  { m: 7, t: [2, 3, 6], n: [3, -6, 2] },
  { m: 7, t: [6, 2, -3], n: [2, 3, 6] },
  { m: 9, t: [1, 4, 8], n: [8, -4, 1] },
  { m: 9, t: [4, 7, -4], n: [1, 4, 8] },
];

const PERMS: I3[] = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
];

interface Data {
  v: I3;
  a: I3;
  speed: number;
  /** v·a */
  dot: number;
  cross: I3;
  crossNorm: number;
  aT: number;
  aN: number;
  aTvec: I3;
  aNvec: I3;
}

const dot = (u: I3, w: I3): number => u[0] * w[0] + u[1] * w[1] + u[2] * w[2];
const cross = (u: I3, w: I3): I3 => [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
const vec = (u: I3): string => fmt.vec(...u);
const sq = (u: I3): string => u.map((x) => `${fmt.paren(x)}^{2}`).join(' + ');

/** v = s·t, a = α·t + β·n (con aN > 0 y aT ≠ 0). `even` hace pares las entradas de a. */
function frameData(rng: Rng, level: Level, even = false): Data {
  const pool = level === 1 ? FRAMES.filter((f) => f.m <= 5) : level === 2 ? FRAMES.filter((f) => f.m <= 7) : FRAMES;
  const f = rng.pick(pool);
  const perm = rng.pick(PERMS);
  const signs: I3 = [rng.sign(), rng.sign(), rng.sign()];
  const arrange = (u: I3): I3 => perm.map((p, i) => u[p]! * signs[i]!) as I3;
  const t = arrange(f.t);
  const n = arrange(f.n);
  const s = rng.int(1, level === 1 ? 2 : 3);
  const mult = even ? 2 : 1;
  const alpha = mult * rng.intNZ(-3, 3);
  const beta = mult * rng.int(1, 3);
  const v = t.map((x) => s * x) as I3;
  const a = t.map((x, i) => alpha * x + beta * n[i]!) as I3;
  const c = cross(v, a);
  return {
    v,
    a,
    speed: s * f.m,
    dot: dot(v, a),
    cross: c,
    crossNorm: s * f.m * beta * f.m,
    aT: alpha * f.m,
    aN: beta * f.m,
    aTvec: t.map((x) => alpha * x) as I3,
    aNvec: n.map((x) => beta * x) as I3,
  };
}

/* -------------------------------------------------------------------------- */
/*  Oráculos a partir de las expresiones                                       */
/* -------------------------------------------------------------------------- */

/** Expresiones de a_T y a_N como v·a/|v| y |v×a|/|v|, con v y a derivadas de `comps`. */
function oracleExprs(v: string[], a: string[]): { aT: string; aN: string } {
  const n = `sqrt(${v.map((x) => `(${x})^2`).join(' + ')})`;
  const d = v.map((x, i) => `(${x})*(${a[i]})`).join(' + ');
  const c = [0, 1, 2].map((i) => {
    const j = (i + 1) % 3;
    const k = (i + 2) % 3;
    return `((${v[j]})*(${a[k]}) - (${v[k]})*(${a[j]}))^2`;
  });
  return { aT: `(${d})/${n}`, aN: `sqrt(${c.join(' + ')})/${n}` };
}

/* -------------------------------------------------------------------------- */
/*  Pasos comunes                                                              */
/* -------------------------------------------------------------------------- */

function atStep(d: Data): SolutionStep {
  return step(
    r`La componente tangencial es la proyección de $${A}$ sobre la dirección de $${V}$: $${AT} = \dfrac{${V} \cdot ${A}}{|${V}|}$. Aquí $|${V}| = \sqrt{${sq(d.v)}} = ${d.speed}$ y $${V} \cdot ${A} = ${d.dot}$.`,
    r`${AT} = \frac{${d.dot}}{${d.speed}} = ${d.aT}`,
    { prompt: r`¿Cuánto vale $${V} \cdot ${A}$?`, answer: ans.num(d.dot) },
  );
}

function anStep(d: Data): SolutionStep {
  return step(
    r`La componente normal es $${AN} = \dfrac{|${V} \times ${A}|}{|${V}|}$. El producto cruz es $${V} \times ${A} = ${vec(d.cross)}$, de magnitud $${d.crossNorm}$. Siempre es no negativa.`,
    r`${AN} = \frac{${d.crossNorm}}{${d.speed}} = ${d.aN}`,
    { prompt: r`Calcula $|${V} \times ${A}|$.`, answer: ans.num(d.crossNorm) },
  );
}

const checkStep = (d: Data): SolutionStep =>
  step(
    r`Comprobación: como las dos componentes son perpendiculares, $${AT}^{2} + ${AN}^{2} = |${A}|^{2}$.`,
    r`(${d.aT})^{2} + ${d.aN}^{2} = ${d.aT ** 2 + d.aN ** 2} = ${sq(d.a)}`,
  );

const atAnTraps = (d: Data): { answer: string[]; message: string }[] => {
  const t: { answer: string[]; message: string }[] = [];
  if (d.aT !== d.aN) t.push({ answer: [`${d.aN}`, `${d.aT}`], message: r`Intercambiaste las componentes: $${AT}$ usa el producto punto y $${AN}$ el producto cruz.` });
  if (d.speed !== 1) t.push({ answer: [`${d.dot}`, `${d.crossNorm}`], message: r`Falta dividir entre la rapidez $|${V}|$.` });
  return t;
};

const atAnAnswer = (aT: number, aN: number) =>
  ans.multi([
    [r`$${AT}$`, ans.num(aT)],
    [r`$${AN}$`, ans.num(aN)],
  ]);

/* -------------------------------------------------------------------------- */
/*  Variante 1: v y a dadas                                                    */
/* -------------------------------------------------------------------------- */

function desdeVectores(rng: Rng, level: Level): Problem {
  const d = frameData(rng, level);
  const E = oracleExprs(d.v.map(String), d.a.map(String));
  return {
    variant: 'desde-vectores',
    statement: r`En cierto instante, una partícula tiene velocidad $${V} = ${vec(d.v)}$ y aceleración $${A} = ${vec(d.a)}$. Halla las componentes tangencial $${AT}$ y normal $${AN}$ de la aceleración.`,
    answer: atAnAnswer(d.aT, d.aN),
    oracle: [
      { kind: 'value', expr: E.aT, at: {}, part: 0 },
      { kind: 'value', expr: E.aN, at: {}, part: 1 },
    ],
    traps: atAnTraps(d),
    seconds: level === 1 ? 110 : 150,
    hints: [r`$${AT} = \dfrac{${V} \cdot ${A}}{|${V}|}$ y $${AN} = \dfrac{|${V} \times ${A}|}{|${V}|}$.`, r`Comprueba al final que $${AT}^{2} + ${AN}^{2} = |${A}|^{2}$.`],
    solution: [atStep(d), anStep(d), checkStep(d)],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: a partir de la posición                                        */
/* -------------------------------------------------------------------------- */

interface Motion {
  tex: string[];
  expr: string[];
  vTex: string[];
  aTex: string[];
  data: Data;
  t0: { tex: string; value: number };
}

function quadraticMotion(rng: Rng, level: Level): Motion {
  const d = frameData(rng, level, true);
  const t0 = level === 1 ? 0 : rng.pick([1, -1]);
  const lin = d.v.map((v, i) => v - d.a[i]! * t0);
  return {
    tex: d.a.map((a, i) => fmt.terms([[a / 2, 't^{2}'], [lin[i]!, 't']])),
    expr: d.a.map((a, i) => ex.terms([[a / 2, 't^2'], [lin[i]!, 't']])),
    vTex: d.a.map((a, i) => fmt.linear(a, lin[i]!, 't')),
    aTex: d.a.map(String),
    data: d,
    t0: { tex: `${t0}`, value: t0 },
  };
}

/** k⟨±3t, ±3t², ±2t³⟩: |v| = 3k(1 + 2t²), a_T = 12kt y a_N = 6k (según los signos). */
function cubicMotion(rng: Rng): Motion {
  const k = rng.int(1, 2);
  const t = rng.pick([1, -1, 2, -2]);
  const perm = rng.pick(PERMS);
  const signs: I3 = [rng.sign(), rng.sign(), rng.sign()];
  const base = [
    { c: 3 * k, n: 1 },
    { c: 3 * k, n: 2 },
    { c: 2 * k, n: 3 },
  ];
  const parts = perm.map((p, i) => ({ c: base[p]!.c * signs[i]!, n: base[p]!.n }));
  const v = parts.map((p) => p.c * p.n * t ** (p.n - 1)) as I3;
  const a = parts.map((p) => (p.n === 1 ? 0 : p.c * p.n * (p.n - 1) * t ** (p.n - 2))) as I3;
  const speed = 3 * k * (1 + 2 * t * t);
  const aT = dot(v, a) / speed;
  const c = cross(v, a);
  const crossNorm = Math.round(Math.sqrt(dot(c, c)));
  return {
    tex: parts.map((p) => monoTex(p.c, p.n)),
    expr: parts.map((p) => monoExpr(p.c, p.n)),
    vTex: parts.map((p) => monoTex(p.c * p.n, p.n - 1)),
    aTex: parts.map((p) => (p.n === 1 ? '0' : monoTex(p.c * p.n * (p.n - 1), p.n - 2))),
    data: { v, a, speed, dot: dot(v, a), cross: c, crossNorm, aT, aN: crossNorm / speed, aTvec: [0, 0, 0], aNvec: [0, 0, 0] },
    t0: { tex: `${t}`, value: t },
  };
}

function motionSteps(m: Motion): SolutionStep[] {
  const d = m.data;
  return [
    step(r`Deriva para obtener la velocidad y la aceleración.`, r`${V}(t) = ${angTex(m.vTex)}, \qquad ${A}(t) = ${angTex(m.aTex)}`),
    step(r`Evalúa ambas en $t = ${m.t0.tex}$.`, r`${V} = ${vec(d.v)}, \qquad ${A} = ${vec(d.a)}`, {
      prompt: r`Escribe la velocidad en $t = ${m.t0.tex}$.`,
      answer: ans.vector(d.v),
    }),
  ];
}

const oracleFromMotion = (m: Motion): { aT: string; aN: string } => {
  const v = m.expr.map((e) => toExpr(diff(e, 't')));
  const a = v.map((e) => toExpr(diff(e, 't')));
  return oracleExprs(v, a);
};

function calcular(rng: Rng, level: Level): Problem {
  const m = level === 3 ? cubicMotion(rng) : quadraticMotion(rng, level);
  const d = m.data;
  const E = oracleFromMotion(m);
  const at = { t: m.t0.value };
  const oracle: Oracle[] = [
    { kind: 'value', expr: E.aT, at, part: 0 },
    { kind: 'value', expr: E.aN, at, part: 1 },
  ];
  return {
    variant: 'calcular',
    statement: r`La posición de una partícula es $${BR}(t) = ${angTex(m.tex)}$. Halla $${AT}$ y $${AN}$ en $t = ${m.t0.tex}$.`,
    answer: atAnAnswer(d.aT, d.aN),
    oracle,
    traps: atAnTraps(d),
    seconds: level === 1 ? 150 : 200,
    hints: [r`Primero calcula $${V}(t) = ${BR}'(t)$ y $${A}(t) = ${BR}''(t)$, y evalúa en el instante pedido.`, r`Después usa $${AT} = \dfrac{${V} \cdot ${A}}{|${V}|}$ y $${AN} = \dfrac{|${V} \times ${A}|}{|${V}|}$.`],
    solution: [...motionSteps(m), atStep(d), anStep(d)],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: descomponer en vectores                                        */
/* -------------------------------------------------------------------------- */

function descomponer(rng: Rng, level: Level): Problem {
  const m = level === 3 ? quadraticMotion(rng, 3) : null;
  const d = m ? m.data : frameData(rng, level);
  const given = m
    ? r`La posición de una partícula es $${BR}(t) = ${angTex(m.tex)}$. En $t = ${m.t0.tex}$, escribe`
    : r`En cierto instante $${V} = ${vec(d.v)}$ y $${A} = ${vec(d.a)}$. Escribe`;
  const oracle: Oracle[] = [];
  const speed2 = dot(d.v, d.v);
  for (let i = 0; i < 3; i++) {
    const proj = `(${d.v.map((x, j) => `(${x})*(${d.a[j]})`).join(' + ')})/${speed2}*(${d.v[i]})`;
    oracle.push({ kind: 'value', expr: proj, at: {}, part: 0, component: i });
    oracle.push({ kind: 'value', expr: `(${d.a[i]}) - ${proj}`, at: {}, part: 1, component: i });
  }
  const k = d.dot / speed2;
  const steps: SolutionStep[] = [
    ...(m ? motionSteps(m) : []),
    step(
      r`La parte tangencial es la proyección de $${A}$ sobre $${V}$: $${A}_{T} = \dfrac{${V} \cdot ${A}}{|${V}|^{2}}\,${V}$, con $${V} \cdot ${A} = ${d.dot}$ y $|${V}|^{2} = ${speed2}$.`,
      r`${A}_{T} = ${fmt.frac(d.dot, speed2)}\,${vec(d.v)} = ${vec(d.aTvec)}`,
      { prompt: r`¿Cuánto vale $\dfrac{${V} \cdot ${A}}{|${V}|^{2}}$?`, answer: ans.frac(d.dot, speed2) },
    ),
    step(
      r`La parte normal es lo que sobra: resta la parte tangencial a la aceleración. Es perpendicular a $${V}$.`,
      r`${A}_{N} = ${A} - ${A}_{T} = ${vec(d.a)} - ${vec(d.aTvec)} = ${vec(d.aNvec)}`,
    ),
  ];
  return {
    variant: 'descomponer',
    statement: r`${given} la aceleración como $${A} = ${A}_{T} + ${A}_{N}$, con $${A}_{T}$ paralelo a la velocidad y $${A}_{N}$ perpendicular a ella.`,
    answer: ans.multi([
      [r`$${A}_{T}$`, ans.vector(d.aTvec)],
      [r`$${A}_{N}$`, ans.vector(d.aNvec)],
    ]),
    oracle,
    traps:
      Number.isInteger(k) && k !== 1
        ? [{ answer: [d.v.map(String), d.a.map((x, i) => `${x - d.v[i]!}`)], message: r`La proyección lleva el factor $\dfrac{${V} \cdot ${A}}{|${V}|^{2}}$ multiplicando a $${V}$.` }]
        : [],
    seconds: level === 3 ? 220 : 160,
    hints: [r`La proyección de $${A}$ sobre $${V}$ es $\dfrac{${V} \cdot ${A}}{|${V}|^{2}}\,${V}$.`, r`La parte normal es $${A} - ${A}_{T}$.`],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: rapidez y curvatura                                            */
/* -------------------------------------------------------------------------- */

const vehicles = ['un auto', 'una moto', 'un camión', 'una bicicleta', 'un tren'];

function rapidezCurvatura(rng: Rng, level: Level): Problem {
  const name = rng.pick(NAMES);
  const veh = rng.pick(vehicles);
  let v1 = 10;
  let R = 20;
  let m = 1;
  let t1 = 2;
  let c0 = 8;
  let quad = false;
  for (let i = 0; i < 100; i++) {
    t1 = rng.int(1, 5);
    quad = level >= 2 && rng.bool(0.5);
    m = level === 1 ? rng.int(1, 4) : rng.intNZ(-3, 4);
    c0 = rng.int(4, 20);
    v1 = quad ? c0 + m * t1 * t1 : c0 + m * t1;
    // Valores verosímiles para un vehículo: rapidez hasta 30 m/s y componentes de a lo más 10 m/s².
    if (v1 <= 0 || v1 > 30 || Math.abs(quad ? 2 * m * t1 : m) > 10) continue;
    const divisors: number[] = [];
    for (let d = 10; d <= 400; d++) if ((v1 * v1) % d === 0 && v1 * v1 <= 10 * d) divisors.push(d);
    if (divisors.length === 0) continue;
    R = rng.pick(divisors);
    break;
  }
  const aT = quad ? 2 * m * t1 : m;
  const aN = (v1 * v1) / R;
  const speedTex = fmt.terms([[c0, ''], [m, quad ? 't^{2}' : 't']]);
  const speedExpr = ex.terms([[c0, ''], [m, quad ? 't^2' : 't']]);
  const curve = level === 1 ? r`una curva circular de radio $${R}\ \text{m}$` : r`una curva cuya curvatura en ese punto es $\kappa = \dfrac{1}{${R}}\ \text{m}^{-1}$`;
  const askNorm = level === 3;
  const norm2 = aT * aT + aN * aN;
  const parts: [string, ReturnType<typeof ans.num>][] = [
    [r`$${AT}$`, ans.num(aT, { unit: 'm/s²' })],
    [r`$${AN}$`, ans.num(aN, { unit: 'm/s²' })],
  ];
  const magExact = ex.sqrt(norm2);
  if (askNorm) parts.push([r`$|${A}|$`, ans.exact(magExact, { unit: 'm/s²' })]);
  const oracle: Oracle[] = [
    { kind: 'derivative', f: speedExpr, var: 't', at: t1, part: 0 },
    { kind: 'value', expr: `(${speedExpr})^2/${R}`, at: { t: t1 }, part: 1 },
  ];
  if (askNorm) oracle.push({ kind: 'value', expr: `sqrt((${aT})^2 + (${aN})^2)`, at: {}, part: 2 });
  return {
    variant: 'rapidez-curvatura',
    statement: r`${name} conduce ${veh} por ${curve}. Su rapidez, en metros por segundo, es $v(t) = ${speedTex}$. En $t = ${t1}\ \text{s}$, halla $${AT}$ y $${AN}$${askNorm ? r`, y la magnitud $|${A}|$ de la aceleración (valor exacto)` : ''}.`,
    answer: ans.multi(parts),
    oracle,
    traps: aN !== v1 / R && !askNorm ? [{ answer: [`${aT}`, ex.frac(v1, R)], message: r`La componente normal es $\kappa v^{2}$: la rapidez va **al cuadrado**.` }] : [],
    seconds: askNorm ? 150 : 110,
    hints: [r`La componente tangencial es el cambio de la rapidez: $${AT} = v'(t)$.`, r`La componente normal es $${AN} = \kappa v^{2}$, con $\kappa = 1/R$ en un círculo de radio $R$.`],
    solution: [
      step(r`La parte tangencial mide cómo cambia la rapidez: deriva $v(t)$.`, r`${AT} = v'(t) = ${quad ? fmt.coef(2 * m, 't') : m} \;\Rightarrow\; ${AT}(${t1}) = ${aT}`, {
        prompt: r`¿Cuánto vale $v'(${t1})$?`,
        answer: ans.num(aT),
      }),
      step(r`Calcula la rapidez en ese instante.`, r`v(${t1}) = ${v1}`, { prompt: r`¿Cuál es la rapidez en $t = ${t1}$?`, answer: ans.num(v1) }),
      step(
        r`La parte normal depende de la curvatura y del cuadrado de la rapidez.`,
        r`${AN} = \kappa\,v^{2} = \frac{${v1}^{2}}{${R}} = ${aN}`,
      ),
      ...(askNorm
        ? [step(r`Las dos componentes son perpendiculares, así que la magnitud sale del teorema de Pitágoras.`, r`|${A}| = \sqrt{${AT}^{2} + ${AN}^{2}} = \sqrt{${aT * aT} + ${aN * aN}} = ${fmt.sqrt(norm2)}`)]
        : []),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'funciones-vectoriales/componentes-aceleracion',

  lesson: {
    intro: r`La aceleración de un móvil se puede separar en dos partes perpendiculares. La **tangencial** $${AT}$ dice cuánto cambia la **rapidez**; la **normal** $${AN}$ dice cuánto cambia la **dirección**. Así sabes si algo está acelerando, frenando o dando vuelta, y con qué intensidad.`,

    visual: {
      text: r`Un punto recorre la curva \morado{morada}. Su aceleración \rojo{roja} se descompone en dos flechas: la \azul{azul}, $\azul{${A}_{T}}$, va en la dirección del movimiento; la \verde{verde}, $\verde{${A}_{N}}$, es perpendicular y apunta hacia el lado donde dobla la curva.

$$\rojo{${A}} = \azul{a_T\,\mathbf{T}} + \verde{a_N\,\mathbf{N}}, \qquad \rojo{|${A}|^{2}} = \azul{a_T^{2}} + \verde{a_N^{2}}$$

En la tabla mira qué le pasa al movimiento según qué componente es cero.`,
      figures: [
        {
          figure: graph({
            x: [-1, 4],
            y: [-1, 5],
            equalAspect: true,
            parametric: [{ x: 't', y: 't^2/2', t: [0, 2.8], color: 'morado' }],
            segments: [
              { from: [1, 0.5], to: [1.5, 1], color: 'azul', arrow: true, label: r`\mathbf{a}_T` },
              { from: [1, 0.5], to: [0.5, 1], color: 'verde', arrow: true, label: r`\mathbf{a}_N` },
              { from: [1, 0.5], to: [1, 1.5], color: 'rojo', arrow: true, label: r`\mathbf{a}` },
              { from: [1.5, 1], to: [1, 1.5], color: 'gris', dashed: true },
              { from: [0.5, 1], to: [1, 1.5], color: 'gris', dashed: true },
            ],
            points: [{ x: 1, y: 0.5, color: 'morado' }],
            alt: 'Parábola morada con una aceleración roja vertical descompuesta en una flecha azul tangente y una flecha verde perpendicular.',
          }),
          caption: r`Para $${BR} = \langle t, t^{2}/2 \rangle$ en $t = 1$: $\azul{${A}_T} + \verde{${A}_N} = \rojo{\langle 0, 1 \rangle}$.`,
        },
        {
          figure: table({
            headers: [r`Caso`, r`Qué ocurre`],
            rows: [
              [r`$a_T > 0$`, r`aumenta la rapidez`],
              [r`$a_T < 0$`, r`disminuye la rapidez`],
              [r`$a_T = 0$`, r`rapidez momentáneamente sin cambio`],
              [r`$a_N = 0$`, r`no está cambiando de dirección`],
            ],
            alt: 'Tabla que relaciona el signo de la componente tangencial y el valor de la normal con lo que hace el móvil.',
          }),
          caption: r`$a_N$ nunca es negativa.`,
        },
      ],
    },

    auditory: {
      script:
        'Vas sentado en un coche. Cuando pisas el acelerador, sientes que te hundes hacia atrás: eso es la parte tangencial, la que cambia qué tan rápido vas. Cuando pisas el freno, te vas hacia adelante: también es tangencial, pero en sentido contrario. ' +
        'Cuando tomas una curva sientes que te empujan hacia un lado: eso es la parte normal, la que cambia la dirección. ' +
        'La parte normal crece con el cuadrado de la rapidez y con lo cerrada que sea la curva: al doble de rapidez, cuatro veces más empujón. ' +
        'Para calcularlas necesitas la velocidad y la aceleración. El producto punto, entre la rapidez, da la tangencial. El producto cruz, entre la rapidez, da la normal. ' +
        'Las dos partes forman un ángulo recto, así que puedes comprobar con Pitágoras.',
      mnemonic: 'Punto para la tangencial, cruz para la normal; las dos, entre la rapidez.',
      selfTalk: '¿Qué sentirías en un auto que da vuelta sin cambiar su velocímetro, y cuál componente es cero?',
    },

    reading: {
      text: r`**Descomposición.** Si $${V} \neq \mathbf{0}$ y $\mathbf{N}$ está definido, $${A} = a_T\,\mathbf{T} + a_N\,\mathbf{N}$, con
$$a_T = \frac{d v}{dt} = \frac{${V} \cdot ${A}}{|${V}|}, \qquad a_N = \kappa v^{2} = \frac{|${V} \times ${A}|}{|${V}|},$$
donde $v = |${V}|$ es la rapidez.

**Procedimiento.**

1. Calcula $${V} = ${BR}'$ y $${A} = ${BR}''$ en el instante pedido.
2. Obtén $a_T$ con el producto punto y $a_N$ con el producto cruz.
3. Comprueba que $a_T^{2} + a_N^{2} = |${A}|^{2}$; con eso también $a_N = \sqrt{|${A}|^{2} - a_T^{2}}$.

**Vectores.** $${A}_T = \dfrac{${V} \cdot ${A}}{|${V}|^{2}}\,${V}$ y $${A}_N = ${A} - ${A}_T$.

**Notas.** $a_T$ puede ser negativa (el móvil frena); $a_N \ge 0$ siempre. No existe componente en la dirección del binormal.`,
      terms: [
        { term: 'Componente tangencial', def: r`Parte de la aceleración en la dirección de $\mathbf{T}$; es la derivada de la rapidez.` },
        { term: 'Componente normal', def: r`Parte de la aceleración en la dirección de $\mathbf{N}$; vale $\kappa v^{2}$.` },
      ],
    },

    kinesthetic: {
      activity: r`La velocidad apunta en la dirección $\langle 4, 3\rangle$. Mueve las componentes $p$ y $q$ de la aceleración. Antes de cada cambio **predice** si el móvil acelera o frena y hacia dónde dobla. Luego encuentra: 1) una aceleración con $a_T = 0$; 2) una con $a_N = 0$; 3) una que frene y doble a la vez. Verifica una de ellas con $a_T = \dfrac{${V}\cdot${A}}{|${V}|}$.`,
      explore: {
        params: [
          { name: 'p', label: 'p', min: -4, max: 4, step: 0.5, value: 1 },
          { name: 'q', label: 'q', min: -4, max: 4, step: 0.5, value: 3 },
        ],
        graph: graph({
          x: [-6, 6],
          y: [-6, 6],
          equalAspect: true,
          segments: [
            { from: [0, 0], to: [4, 3], color: 'gris', arrow: true },
            { from: [0, 0], to: ['(0.8p + 0.6q)*0.8', '(0.8p + 0.6q)*0.6'], color: 'azul', arrow: true },
            { from: [0, 0], to: ['p - (0.8p + 0.6q)*0.8', 'q - (0.8p + 0.6q)*0.6'], color: 'verde', arrow: true },
            { from: [0, 0], to: ['p', 'q'], color: 'rojo', arrow: true },
          ],
          alt: 'Velocidad gris fija, aceleración roja que se mueve y sus partes azul, sobre la velocidad, y verde, perpendicular.',
        }),
        readouts: [
          { label: r`$a_T$`, expr: '0.8p + 0.6q', decimals: 2 },
          { label: r`$a_N$`, expr: 'abs(0.8q - 0.6p)', decimals: 2 },
        ],
        prompt: r`La flecha \rojo{roja} es la suma de la \azul{azul} y la \verde{verde}.`,
      },
    },

    formulas: [
      r`a_T = \frac{\mathbf{v} \cdot \mathbf{a}}{|\mathbf{v}|} = \frac{dv}{dt}`,
      r`a_N = \frac{|\mathbf{v} \times \mathbf{a}|}{|\mathbf{v}|} = \kappa v^{2}`,
      r`|\mathbf{a}|^{2} = a_T^{2} + a_N^{2}`,
    ],

    mistakes: [
      {
        wrong: r`$a_T = |${A}|$`,
        right: r`$a_T = \dfrac{${V} \cdot ${A}}{|${V}|}$`,
        why: r`Solo la parte de la aceleración que va en la dirección del movimiento cambia la rapidez.`,
      },
      {
        wrong: r`Rapidez constante implica $${A} = \mathbf{0}$`,
        right: r`Implica $a_T = 0$; puede haber $a_N \neq 0$`,
        why: r`En una curva la dirección cambia, y eso es aceleración.`,
      },
      {
        wrong: r`$a_N = \kappa v$`,
        right: r`$a_N = \kappa v^{2}$`,
        why: r`Al doble de rapidez la aceleración normal se cuadruplica.`,
      },
    ],

    realWorld: r`Al diseñar curvas de carreteras se limita la aceleración normal para que los vehículos no derrapen, y las pistas de frenado dependen de la tangencial.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'calcular':
        return calcular(rng, level);
      case 'descomponer':
        return descomponer(rng, level);
      case 'rapidez-curvatura':
        return rapidezCurvatura(rng, level);
      default:
        return desdeVectores(rng, level);
    }
  },
});
