/**
 * Variación directa, inversa, conjunta y combinada: escribir el modelo, hallar la constante
 * de proporcionalidad y calcular valores.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, divisors } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';

const VARIANTS = ['constante', 'modelo', 'calcular', 'tabla'] as const;
type Variant = (typeof VARIANTS)[number];

type Kind = 'directa' | 'inversa' | 'conjunta' | 'combinada' | 'cuadrado' | 'inv-cuadrado';

interface V {
  /** Letra de la variable (sintaxis del motor y LaTeX). */
  l: string;
  /** Unidad en texto plano. */
  unit: string;
}

interface Spec {
  kind: Kind;
  rel: string;
  y: V;
  xs: V[];
  k: Frac;
  kUnit?: string;
  /** [y, ...xs] de los datos conocidos y de la pregunta. */
  d1: number[];
  d2: number[];
}

/* -------------------------------------------------------------------------- */
/*  Contextos                                                                  */
/* -------------------------------------------------------------------------- */

interface DirectCtx { rel: string; y: V; x: V; ks: number[]; range: [number, number]; kUnit: string }
const DIRECTAS: DirectCtx[] = [
  { rel: r`El costo $C$ de la gasolina varía directamente con la cantidad $L$ de litros que se compra.`, y: { l: 'C', unit: 'pesos' }, x: { l: 'L', unit: 'litros' }, ks: [21, 22, 23, 24, 25, 26], range: [4, 40], kUnit: 'pesos por litro' },
  { rel: r`El pago $P$ por un trabajo varía directamente con las horas $h$ trabajadas.`, y: { l: 'P', unit: 'pesos' }, x: { l: 'h', unit: 'horas' }, ks: [70, 80, 90, 100, 120, 150], range: [3, 30], kUnit: 'pesos por hora' },
  { rel: r`La distancia $d$ que recorre un tren a rapidez constante varía directamente con el tiempo $t$.`, y: { l: 'd', unit: 'km' }, x: { l: 't', unit: 'horas' }, ks: [45, 50, 60, 70, 80, 90, 100], range: [2, 12], kUnit: 'km/h' },
  { rel: r`La fuerza $F$ necesaria para estirar un resorte varía directamente con su alargamiento $s$.`, y: { l: 'F', unit: 'N' }, x: { l: 's', unit: 'cm' }, ks: [2, 3, 4, 5, 6, 8], range: [2, 20], kUnit: 'N/cm' },
  { rel: r`La masa $m$ de un bloque de cobre varía directamente con su volumen $v$.`, y: { l: 'm', unit: 'g' }, x: { l: 'v', unit: 'cm³' }, ks: [9], range: [2, 20], kUnit: 'g/cm³' },
];

interface InvCtx { rel: string; y: V; x: V; ks: number[]; xr: [number, number]; kUnit: string }
const INVERSAS: InvCtx[] = [
  { rel: r`El tiempo $t$ que tarda un camión en hacer un recorrido fijo varía inversamente con su rapidez $v$.`, y: { l: 't', unit: 'horas' }, x: { l: 'v', unit: 'km/h' }, ks: [120, 180, 240, 360, 480, 600], xr: [20, 120], kUnit: 'km' },
  { rel: r`El número de días $d$ que tarda una cuadrilla en terminar una obra varía inversamente con el número $n$ de trabajadores.`, y: { l: 'd', unit: 'días' }, x: { l: 'n', unit: 'trabajadores' }, ks: [24, 36, 48, 60, 72, 90, 120], xr: [2, 15], kUnit: 'días-trabajador' },
  { rel: r`A temperatura constante, la presión $P$ de un gas varía inversamente con su volumen $V$.`, y: { l: 'P', unit: 'atm' }, x: { l: 'V', unit: 'L' }, ks: [24, 36, 48, 60, 72], xr: [2, 18], kUnit: 'atm·L' },
];

interface JointCtx { rel: string; y: V; a: V; b: V; ks: number[]; ar: [number, number]; br: [number, number]; kUnit?: string }
const CONJUNTAS: JointCtx[] = [
  { rel: r`El pago total $P$ de una obra varía conjuntamente con el número $w$ de trabajadores y los días $d$ trabajados.`, y: { l: 'P', unit: 'pesos' }, a: { l: 'w', unit: 'trabajadores' }, b: { l: 'd', unit: 'días' }, ks: [250, 300, 350, 400, 500], ar: [2, 8], br: [2, 9], kUnit: 'pesos por trabajador-día' },
  { rel: r`El costo $C$ de un tapete varía conjuntamente con su ancho $a$ y su largo $l$.`, y: { l: 'C', unit: 'pesos' }, a: { l: 'a', unit: 'm' }, b: { l: 'l', unit: 'm' }, ks: [80, 100, 120, 150, 200], ar: [2, 5], br: [2, 8], kUnit: 'pesos por m²' },
];

interface CombCtx { rel: string; y: V; a: V; b: V; ks: number[]; ms: number[]; bs: number[] }
const COMBINADAS: CombCtx[] = [
  { rel: r`El tiempo $t$ que tarda un grupo en pintar una pared varía directamente con el área $a$ de la pared e inversamente con el número $n$ de pintores.`, y: { l: 't', unit: 'horas' }, a: { l: 'a', unit: 'm²' }, b: { l: 'n', unit: 'pintores' }, ks: [1, 2, 3], ms: [2, 3, 4, 5, 6, 8], bs: [2, 3, 4, 5, 6] },
  { rel: r`La presión $P$ de un gas encerrado varía directamente con su temperatura $T$ e inversamente con su volumen $V$.`, y: { l: 'P', unit: 'kPa' }, a: { l: 'T', unit: 'K' }, b: { l: 'V', unit: 'L' }, ks: [2, 3, 4, 5], ms: [20, 30, 40, 50, 60], bs: [3, 4, 5, 6, 8, 10] },
];

interface SqCtx { rel: string; y: V; x: V; ks: number[]; range: [number, number] }
const CUADRADOS: SqCtx[] = [
  { rel: r`La distancia $d$ que cae un objeto desde el reposo varía directamente con el cuadrado del tiempo $t$ de caída.`, y: { l: 'd', unit: 'm' }, x: { l: 't', unit: 's' }, ks: [5], range: [2, 9] },
  { rel: r`La energía cinética $K$ de un objeto de masa fija varía directamente con el cuadrado de su rapidez $v$.`, y: { l: 'K', unit: 'J' }, x: { l: 'v', unit: 'm/s' }, ks: [2, 3, 4, 5, 6], range: [2, 12] },
];

interface InvSqCtx { rel: string; y: V; x: V }
const INV_CUADRADOS: InvSqCtx[] = [
  { rel: r`La intensidad $S$ de la luz de una lámpara varía inversamente con el cuadrado de la distancia $d$ a la lámpara.`, y: { l: 'S', unit: 'lux' }, x: { l: 'd', unit: 'm' } },
  { rel: r`La fuerza $F$ de atracción entre dos cuerpos varía inversamente con el cuadrado de la distancia $r$ que los separa.`, y: { l: 'F', unit: 'N' }, x: { l: 'r', unit: 'm' } },
];

/* -------------------------------------------------------------------------- */
/*  Generación de datos (de atrás hacia adelante)                              */
/* -------------------------------------------------------------------------- */

function makeSpec(rng: Rng, kind: Kind): Spec {
  switch (kind) {
    case 'directa': {
      const c = rng.pick(DIRECTAS);
      const k = rng.pick(c.ks);
      const [x1, x2] = rng.distinctInts(2, c.range[0], c.range[1]);
      return { kind, rel: c.rel, y: c.y, xs: [c.x], k: Frac.of(k), kUnit: c.kUnit, d1: [k * x1, x1], d2: [k * x2, x2] };
    }
    case 'inversa': {
      const c = rng.pick(INVERSAS);
      const k = rng.pick(c.ks);
      const ds = divisors(k).filter((d) => d >= c.xr[0] && d <= c.xr[1]);
      const [x1, x2] = rng.pickN(ds, 2);
      return { kind, rel: c.rel, y: c.y, xs: [c.x], k: Frac.of(k), kUnit: c.kUnit, d1: [k / x1, x1], d2: [k / x2, x2] };
    }
    case 'conjunta': {
      const c = rng.pick(CONJUNTAS);
      const k = rng.pick(c.ks);
      const a1 = rng.int(c.ar[0], c.ar[1]);
      const a2 = rng.int(c.ar[0], c.ar[1]);
      const b1 = rng.int(c.br[0], c.br[1]);
      let b2 = rng.int(c.br[0], c.br[1]);
      if (a1 === a2 && b1 === b2) b2 = b1 === c.br[1] ? b1 - 1 : b1 + 1;
      return { kind, rel: c.rel, y: c.y, xs: [c.a, c.b], k: Frac.of(k), kUnit: c.kUnit, d1: [k * a1 * b1, a1, b1], d2: [k * a2 * b2, a2, b2] };
    }
    case 'combinada': {
      const c = rng.pick(COMBINADAS);
      const k = rng.pick(c.ks);
      let b1 = 3, b2 = 4, m1 = 2, m2 = 3;
      for (let i = 0; i < 100; i++) {
        [b1, b2] = rng.pickN(c.bs, 2);
        m1 = rng.pick(c.ms);
        m2 = rng.pick(c.ms);
        const a1 = b1 * m1;
        const a2 = b2 * m2;
        if (c.a.l === 'T' && (a1 < 150 || a2 < 150)) continue;
        if (m1 === m2) continue;
        break;
      }
      return { kind, rel: c.rel, y: c.y, xs: [c.a, c.b], k: Frac.of(k), d1: [k * m1, b1 * m1, b1], d2: [k * m2, b2 * m2, b2] };
    }
    case 'cuadrado': {
      const c = rng.pick(CUADRADOS);
      const k = rng.pick(c.ks);
      const [x1, x2] = rng.distinctInts(2, c.range[0], c.range[1]);
      return { kind, rel: c.rel, y: c.y, xs: [c.x], k: Frac.of(k), d1: [k * x1 * x1, x1], d2: [k * x2 * x2, x2] };
    }
    default: {
      const c = rng.pick(INV_CUADRADOS);
      const k = rng.pick([36, 144, 400, 900]);
      const ds = divisors(k).filter((d) => d >= 2 && d * d <= k && k % (d * d) === 0);
      const [x1, x2] = rng.pickN(ds, 2);
      return { kind, rel: c.rel, y: c.y, xs: [c.x], k: Frac.of(k), d1: [k / (x1 * x1), x1], d2: [k / (x2 * x2), x2] };
    }
  }
}

/** Triángulo (k = 1/2): variación conjunta con constante fraccionaria. */
function makeTriangle(rng: Rng): Spec {
  const b1 = 2 * rng.int(2, 8);
  let b2 = 2 * rng.int(2, 8);
  const h1 = rng.int(3, 12);
  const h2 = rng.int(3, 12);
  if (b1 === b2 && h1 === h2) b2 += 2;
  return {
    kind: 'conjunta',
    rel: r`El área $A$ de un triángulo varía conjuntamente con su base $b$ y su altura $h$.`,
    y: { l: 'A', unit: 'cm²' },
    xs: [{ l: 'b', unit: 'cm' }, { l: 'h', unit: 'cm' }],
    k: Frac.of(1, 2),
    d1: [(b1 * h1) / 2, b1, h1],
    d2: [(b2 * h2) / 2, b2, h2],
  };
}

/* -------------------------------------------------------------------------- */
/*  Textos y fórmulas por tipo                                                 */
/* -------------------------------------------------------------------------- */

/** Unidad en LaTeX (`cm³` se escribe como `\text{cm}^{3}`). */
const unitTex = (u: string): string => {
  const m = /^(.*?)([²³])$/.exec(u);
  return m ? r`\text{${m[1]}}^{${m[2] === '²' ? 2 : 3}}` : r`\text{${u}}`;
};

/** Singular de las unidades que se escriben con palabra. */
const SINGULAR: Record<string, string> = { pesos: 'peso', litros: 'litro', horas: 'hora', 'días': 'día', trabajadores: 'trabajador', pintores: 'pintor' };

const quant = (v: V, n: number | Frac): string =>
  r`$${v.l} = ${fmt.num(n)}\ ${unitTex(fmt.num(n) === '1' ? (SINGULAR[v.unit] ?? v.unit) : v.unit)}$`;

function given(s: Spec, d: number[]): string {
  const xs = s.xs.map((v, i) => quant(v, d[i + 1])).join(' y ');
  return `${quant(s.y, d[0])} cuando ${xs}`;
}

const TYPE_NAME: Record<Kind, string> = {
  directa: 'variación directa',
  inversa: 'variación inversa',
  conjunta: 'variación conjunta',
  combinada: 'variación combinada (directa con una cantidad e inversa con otra)',
  cuadrado: 'variación directa con el cuadrado',
  'inv-cuadrado': 'variación inversa con el cuadrado',
};

/** Modelo general en LaTeX. */
function general(s: Spec): string {
  const y = s.y.l;
  const [a, b] = s.xs.map((v) => v.l);
  switch (s.kind) {
    case 'directa': return r`${y} = k${a}`;
    case 'inversa': return r`${y} = \frac{k}{${a}}`;
    case 'conjunta': return r`${y} = k${a}${b}`;
    case 'combinada': return r`${y} = \frac{k${a}}{${b}}`;
    case 'cuadrado': return r`${y} = k${a}^{2}`;
    default: return r`${y} = \frac{k}{${a}^{2}}`;
  }
}

/** Modelo con k en LaTeX (lado derecho). */
function modelRhsTex(s: Spec, k: Frac = s.k): string {
  const [a, b] = s.xs.map((v) => v.l);
  switch (s.kind) {
    case 'directa': return fmt.coef(k, a);
    case 'inversa': return r`\frac{${fmt.num(k)}}{${a}}`;
    case 'conjunta': return fmt.coef(k, `${a}${b}`);
    case 'combinada': return r`\frac{${fmt.coef(k, a)}}{${b}}`;
    case 'cuadrado': return fmt.coef(k, `${a}^{2}`);
    default: return r`\frac{${fmt.num(k)}}{${a}^{2}}`;
  }
}

/** Modelo con k en sintaxis del motor (lado derecho). */
function modelRhsEx(s: Spec): string {
  const [a, b] = s.xs.map((v) => v.l);
  switch (s.kind) {
    case 'directa': return ex.coef(s.k, a);
    case 'inversa': return `${ex.num(s.k)}/${a}`;
    case 'conjunta': return ex.coef(s.k, `${a}${b}`);
    case 'combinada': return `${ex.coef(s.k, a)}/${b}`;
    case 'cuadrado': return ex.coef(s.k, `${a}^2`);
    default: return `${ex.num(s.k)}/${a}^2`;
  }
}

/** Cálculo de k en LaTeX a partir de los datos conocidos. */
function kMath(s: Spec): string {
  const [y1, a1, b1] = s.d1;
  const K = fmt.num(s.k);
  switch (s.kind) {
    case 'directa': return r`${y1} = k \cdot ${a1} \;\Rightarrow\; k = \frac{${y1}}{${a1}} = ${K}`;
    case 'inversa': return r`${y1} = \frac{k}{${a1}} \;\Rightarrow\; k = ${y1} \cdot ${a1} = ${K}`;
    case 'conjunta': return r`${y1} = k \cdot ${a1} \cdot ${b1} \;\Rightarrow\; k = \frac{${y1}}{${a1 * b1}} = ${K}`;
    case 'combinada': return r`${y1} = \frac{k \cdot ${a1}}{${b1}} \;\Rightarrow\; k = \frac{${y1} \cdot ${b1}}{${a1}} = ${K}`;
    case 'cuadrado': return r`${y1} = k \cdot ${a1}^{2} \;\Rightarrow\; k = \frac{${y1}}{${a1 * a1}} = ${K}`;
    default: return r`${y1} = \frac{k}{${a1}^{2}} \;\Rightarrow\; k = ${y1} \cdot ${a1 * a1} = ${K}`;
  }
}

/** Evaluación del modelo en los datos de la pregunta, en LaTeX. */
function evalMath(s: Spec): string {
  const [y2, a2, b2] = s.d2;
  const y = s.y.l;
  const K = fmt.num(s.k);
  switch (s.kind) {
    case 'directa': return r`${y} = ${K} \cdot ${a2} = ${y2}`;
    case 'inversa': return r`${y} = \frac{${K}}{${a2}} = ${y2}`;
    case 'conjunta': return r`${y} = ${fmt.paren(s.k)} \cdot ${a2} \cdot ${b2} = ${y2}`;
    case 'combinada': return r`${y} = \frac{${K} \cdot ${a2}}{${b2}} = ${y2}`;
    case 'cuadrado': return r`${y} = ${K} \cdot ${a2}^{2} = ${y2}`;
    default: return r`${y} = \frac{${K}}{${a2}^{2}} = ${y2}`;
  }
}

function hintsFor(kind: Kind): string[] {
  switch (kind) {
    case 'directa':
      return [r`«Varía directamente» significa $y = kx$: el cociente $y/x$ es siempre el mismo.`, r`Con los datos conocidos despeja $k$ dividiendo $y$ entre $x$.`];
    case 'inversa':
      return [r`«Varía inversamente» significa $y = \frac{k}{x}$: el producto $xy$ es siempre el mismo.`, r`Con los datos conocidos, $k$ es el producto de los dos valores.`];
    case 'conjunta':
      return [r`«Varía conjuntamente» con dos cantidades significa $z = kxy$: se multiplican las dos.`, r`Despeja $k$ dividiendo el valor de $z$ entre el producto de los otros dos.`];
    case 'combinada':
      return [r`Directa con una cantidad va en el numerador; inversa con otra va en el denominador: $y = \frac{kx}{z}$.`, r`Despeja $k$: $k = \frac{y \cdot z}{x}$.`];
    case 'cuadrado':
      return [r`«Varía directamente con el cuadrado de $x$» significa $y = kx^2$ (el cuadrado va solo en $x$).`, r`Calcula $k$ dividiendo $y$ entre $x^2$, no entre $x$.`];
    default:
      return [r`«Varía inversamente con el cuadrado de $x$» significa $y = \frac{k}{x^2}$.`, r`Calcula $k$ multiplicando $y$ por $x^2$, no por $x$.`];
  }
}

/** Pasos comunes: tipo de variación, hallar k, (modelo), (evaluar). */
function stepsFor(s: Spec, upTo: 'k' | 'modelo' | 'calcular'): SolutionStep[] {
  const out: SolutionStep[] = [
    step(
      r`El enunciado describe una **${TYPE_NAME[s.kind]}**. Escribe el modelo general, donde $k$ es la constante de proporcionalidad.`,
      general(s),
    ),
    step(
      r`Sustituye el par de datos conocido (${given(s, s.d1)}) y despeja $k$.`,
      kMath(s),
      { prompt: r`¿Cuánto vale $k$?`, answer: s.k.isInt() ? ans.num(s.k.toNumber()) : ans.frac(s.k.n, s.k.d) },
    ),
  ];
  if (upTo === 'k') return out;
  out.push(step(r`Escribe el modelo de esta situación sustituyendo el valor de $k$.`, r`${s.y.l} = ${modelRhsTex(s)}`));
  if (upTo === 'modelo') return out;
  out.push(
    step(
      r`Sustituye los nuevos valores (${s.xs.map((v, i) => quant(v, s.d2[i + 1])).join(' y ')}) en el modelo.`,
      evalMath(s),
    ),
  );
  return out;
}

const kindsByLevel = (level: Level): Kind[] =>
  level === 1 ? ['directa', 'inversa'] : level === 2 ? ['directa', 'inversa', 'conjunta'] : ['combinada', 'cuadrado', 'inv-cuadrado', 'conjunta'];

function pickSpec(rng: Rng, level: Level): Spec {
  const kind = rng.pick(kindsByLevel(level));
  if (kind === 'conjunta' && level === 3 && rng.bool(0.5)) return makeTriangle(rng);
  return makeSpec(rng, kind);
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: hallar la constante                                            */
/* -------------------------------------------------------------------------- */

function constante(rng: Rng, level: Level): Problem {
  const s = pickSpec(rng, level);
  const kIsInt = s.k.isInt();
  const valExpr: Record<Kind, string> = {
    directa: `${s.d1[0]}/${s.d1[1]}`,
    inversa: `${s.d1[0]}*${s.d1[1]}`,
    conjunta: `${s.d1[0]}/(${s.d1[1]}*${s.d1[2]})`,
    combinada: `${s.d1[0]}*${s.d1[2]}/${s.d1[1]}`,
    cuadrado: `${s.d1[0]}/${s.d1[1]}^2`,
    'inv-cuadrado': `${s.d1[0]}*${s.d1[1]}^2`,
  };
  return {
    variant: 'constante',
    statement: r`${s.rel} Se sabe que ${given(s, s.d1)}. Calcula la constante de proporcionalidad $k$.`,
    answer: kIsInt ? ans.num(s.k.toNumber()) : ans.frac(s.k.n, s.k.d),
    oracle: { kind: 'value', expr: valExpr[s.kind] },
    seconds: level === 1 ? 60 : 90,
    hints: hintsFor(s.kind),
    solution: [...stepsFor(s, 'k'), step(r`La constante de proporcionalidad es $k = ${fmt.num(s.k)}$${s.kUnit ? ` (${s.kUnit})` : ''}.`)],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: escribir el modelo                                             */
/* -------------------------------------------------------------------------- */

function modelo(rng: Rng, level: Level): Problem {
  const s = pickSpec(rng, level);
  return {
    variant: 'modelo',
    statement: r`${s.rel} Se sabe que ${given(s, s.d1)}. Escribe la ecuación de variación, con el valor de $k$ ya calculado, que expresa $${s.y.l}$ en términos de ${s.xs.map((v) => `$${v.l}$`).join(' y ')}.`,
    answer: ans.eq(s.y.l, modelRhsEx(s), 'explicit'),
    answerLatex: r`${s.y.l} = ${modelRhsTex(s)}`,
    seconds: level === 1 ? 80 : 110,
    hints: hintsFor(s.kind),
    solution: stepsFor(s, 'modelo'),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: calcular un valor                                              */
/* -------------------------------------------------------------------------- */

function calcular(rng: Rng, level: Level): Problem {
  const s = pickSpec(rng, level);
  const at: Record<string, number> = {};
  s.xs.forEach((v, i) => {
    at[v.l] = s.d2[i + 1];
  });
  return {
    variant: 'calcular',
    statement: r`${s.rel} Se sabe que ${given(s, s.d1)}. ¿Cuánto vale $${s.y.l}$ cuando ${s.xs.map((v, i) => quant(v, s.d2[i + 1])).join(' y ')}?`,
    answer: ans.num(s.d2[0], { unit: s.y.unit }),
    oracle: { kind: 'value', expr: modelRhsEx(s), at },
    seconds: level === 1 ? 80 : 120,
    hints: hintsFor(s.kind),
    solution: [...stepsFor(s, 'calcular'), step(r`Respuesta: $${s.y.l} = ${s.d2[0]}\ ${unitTex(s.y.unit)}$.`)],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: reconocer el tipo a partir de una tabla                        */
/* -------------------------------------------------------------------------- */

function tabla(rng: Rng, level: Level): Problem {
  type T = 'directa' | 'inversa' | 'ninguna';
  const kind: T = level === 1 ? rng.pick(['directa', 'inversa'] as const) : rng.pick(['directa', 'inversa', 'ninguna'] as const);
  let xs: number[] = [];
  let ys: number[] = [];
  let desc = '';
  if (kind === 'directa') {
    const k = rng.int(2, 9);
    xs = rng.distinctInts(4, 2, 10).sort((p, q) => p - q);
    ys = xs.map((x) => k * x);
    desc = r`$y = ${k}x$`;
  } else if (kind === 'inversa') {
    const k = rng.pick([12, 24, 36, 48, 60]);
    xs = rng.pickN(divisors(k).filter((d) => d >= 2 && d <= 12), 4).sort((p, q) => p - q);
    ys = xs.map((x) => k / x);
    desc = r`$xy = ${k}$`;
  } else if (rng.bool(0.6)) {
    const a = rng.int(2, 5);
    const b = rng.intNZ(-6, 6);
    xs = rng.distinctInts(4, 2, 9).sort((p, q) => p - q);
    ys = xs.map((x) => a * x + b);
    desc = r`$y = ${fmt.linear(a, b)}$`;
  } else {
    xs = rng.distinctInts(4, 2, 9).sort((p, q) => p - q);
    const c = rng.int(1, 4);
    ys = xs.map((x) => x * x + c);
    desc = r`$y = ${fmt.quadratic(1, 0, c)}$`;
  }
  const ratios = xs.map((x, i) => fmt.frac(ys[i], x));
  const prods = xs.map((x, i) => x * ys[i]);
  const cons = kind === 'directa' ? 0 : kind === 'inversa' ? 1 : 2;
  return {
    variant: 'tabla',
    statement: r`La tabla muestra algunos valores de dos cantidades $x$ e $y$. ¿Qué tipo de relación hay entre ellas?`,
    figure: table({
      headers: [r`$x$`, ...xs.map((x) => `$${x}$`)],
      rows: [[r`$y$`, ...ys.map((y) => `$${y}$`)]],
      alt: `Tabla con los valores de x: ${xs.join(', ')} y los valores correspondientes de y: ${ys.join(', ')}.`,
    }),
    answer: ans.choice([r`Variación directa ($y = kx$)`, r`Variación inversa ($y = \frac{k}{x}$)`, r`Ninguna de las dos`], cons, { fixedOrder: true }),
    seconds: 70,
    hints: [
      r`Si es directa, el cociente $\frac{y}{x}$ es el mismo en todas las columnas. Si es inversa, el producto $xy$ es el mismo.`,
      r`Calcula $\frac{y}{x}$ y $xy$ para al menos tres columnas y compara los resultados.`,
    ],
    solution: [
      step(
        r`Si la variación es **directa**, $y = kx$ y entonces el cociente $\frac{y}{x}$ debe ser constante. Calcúlalo en cada columna.`,
        ratios
          .map((q, i) => {
            const raw = r`\frac{${ys[i]}}{${xs[i]}}`;
            return raw === q ? raw : r`${raw} = ${q}`;
          })
          .join(r` \;;\; `),
        { prompt: r`¿Cuánto vale $\frac{y}{x}$ en la primera columna? Escríbelo simplificado.`, answer: ans.frac(ys[0], xs[0]) },
      ),
      step(
        r`Si la variación es **inversa**, $y = \frac{k}{x}$ y entonces el producto $xy$ debe ser constante. Calcúlalo en cada columna.`,
        xs.map((x, i) => r`${x} \cdot ${ys[i]} = ${prods[i]}`).join(r` \;;\; `),
      ),
      step(
        kind === 'directa'
          ? r`El cociente $\frac{y}{x}$ es constante (siempre $${ratios[0]}$) y el producto no: es **variación directa**, ${desc}.`
          : kind === 'inversa'
            ? r`El producto $xy$ es constante (siempre $${prods[0]}$) y el cociente no: es **variación inversa**, ${desc}.`
            : r`Ni el cociente $\frac{y}{x}$ ni el producto $xy$ son constantes: **no es** variación directa ni inversa (aquí ${desc}).`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'ecuaciones/variacion',

  lesson: {
    intro: r`Muchas cantidades están ligadas por una constante: el costo crece proporcionalmente con los litros, y el tiempo de un viaje disminuye cuando aumenta la rapidez. En la **variación directa**, $y = kx$; en la **inversa**, $y = \frac{k}{x}$; en la **conjunta**, $z = kxy$. El número $k$ (constante de proporcionalidad) se calcula con un par de datos y luego sirve para predecir cualquier otro valor.`,

    visual: {
      text: r`La recta \azul{azul} es una variación directa, $y = \azul{2}x$: al duplicar $x$, también se duplica $y$, y la gráfica es una recta que pasa por el origen. La curva \naranja{naranja} es una variación inversa, $y = \naranja{\frac{6}{x}}$: al duplicar $x$, $y$ se reduce a la mitad, y la gráfica baja acercándose al eje sin tocarlo.

Fíjate en los puntos: sobre la recta azul, $\frac{y}{x}$ siempre da $\azul{2}$. Sobre la curva naranja, el producto $x \cdot y$ siempre da $\naranja{6}$. Esa es la forma de reconocer cada tipo: **cociente constante** (directa) o **producto constante** (inversa).`,
      figures: [
        {
          figure: graph({
            x: [0, 7],
            y: [0, 7],
            equalAspect: true,
            fns: [
              { expr: '2x', color: 'azul', domain: [0, 3.5], label: r`y = 2x` },
              { expr: '6/x', color: 'naranja', domain: [0.85, 7], label: r`y = \frac{6}{x}` },
            ],
            points: [
              { x: 1, y: 2, color: 'azul' },
              { x: 2, y: 4, color: 'azul' },
              { x: 3, y: 6, color: 'azul' },
              { x: 1, y: 6, color: 'naranja' },
              { x: 2, y: 3, color: 'naranja' },
              { x: 3, y: 2, color: 'naranja' },
              { x: 6, y: 1, color: 'naranja' },
            ],
            alt: `En el primer cuadrante, una recta azul que sube desde el origen y una curva naranja que baja. Sobre la recta hay puntos con y igual a dos veces x; sobre la curva, puntos con x por y igual a seis.`,
          }),
          caption: r`Directa (\azul{azul}): $y/x = 2$ siempre. Inversa (\naranja{naranja}): $x \cdot y = 6$ siempre.`,
        },
        {
          figure: table({
            headers: [r`Tipo`, r`Modelo`, r`Cómo reconocerlo`],
            rows: [
              [r`Directa`, r`$y = kx$`, r`$\frac{y}{x}$ es constante`],
              [r`Inversa`, r`$y = \frac{k}{x}$`, r`$x \cdot y$ es constante`],
              [r`Conjunta`, r`$z = kxy$`, r`$\frac{z}{xy}$ es constante`],
              [r`Combinada`, r`$y = \frac{kx}{z}$`, r`$\frac{y \cdot z}{x}$ es constante`],
            ],
            alt: `Tabla con cuatro tipos de variación: directa, inversa, conjunta y combinada; su modelo y la cantidad que permanece constante.`,
          }),
          caption: r`En todos los casos $k$ es la **constante de proporcionalidad**.`,
        },
      ],
    },

    auditory: {
      script:
        'Cuando dos cantidades están relacionadas por una constante, decimos que varían de forma proporcional. ' +
        'Si una crece y la otra crece en la misma proporción, es variación directa: si compras el doble de litros de gasolina, pagas el doble. La fórmula es ye igual a ka por equis. ' +
        'Si una crece y la otra disminuye, es variación inversa: si vas al doble de rapidez, tardas la mitad del tiempo. La fórmula es ye igual a ka entre equis. ' +
        'Y si una cantidad depende del producto de otras dos, es variación conjunta: ye igual a ka por equis por zeta. ' +
        'En todos los casos, ka es la constante de proporcionalidad. ' +
        'Para encontrarla, usas un par de datos que ya conoces, sustituyes y despejas. ' +
        'Una vez que tienes ka, escribes el modelo completo y lo usas para calcular lo que te pidan. ' +
        'Un truco: en la directa, el cociente siempre es el mismo; en la inversa, el producto siempre es el mismo.',
      mnemonic: 'Directa: cociente constante, y = kx. Inversa: producto constante, y = k/x.',
      selfTalk: 'Piensa en un viaje: ¿por qué decimos que el tiempo varía inversamente con la rapidez, y qué se mantiene constante?',
    },

    reading: {
      text: r`**Definiciones.** Sea $k \neq 0$ una constante, llamada constante de proporcionalidad.

- $y$ **varía directamente** con $x$ si $y = kx$.
- $y$ **varía inversamente** con $x$ si $y = \dfrac{k}{x}$ (con $x \neq 0$).
- $z$ **varía conjuntamente** con $x$ y $y$ si $z = kxy$.
- **Variación combinada:** por ejemplo, si $y$ varía directamente con $x$ e inversamente con $z$, entonces $y = \dfrac{kx}{z}$.
- «Varía con el cuadrado de $x$» significa $y = kx^2$ (directa) o $y = \dfrac{k}{x^2}$ (inversa).

**Procedimiento.**

1. Identifica el tipo de variación y escribe el modelo general con $k$.
2. Sustituye un conjunto de valores conocidos y **despeja $k$**.
3. Escribe el modelo con el valor de $k$.
4. Sustituye los valores nuevos para calcular lo que se pide.

**Notas.**

- En una directa, $\frac{y}{x} = k$ es constante; en una inversa, $xy = k$ es constante.
- La gráfica de una variación directa es una recta por el origen; la de una inversa (con $x>0$) es una curva que decrece.
- El texto del enunciado indica el modelo: «directamente» pone la variable en el numerador, «inversamente» en el denominador.`,
      terms: [
        { term: 'Constante de proporcionalidad', def: r`El número $k$ que aparece en el modelo de variación; se obtiene con un par de datos.` },
        { term: 'Variación directa', def: r`Relación $y = kx$: al aumentar $x$, $y$ aumenta en la misma proporción.` },
        { term: 'Variación inversa', def: r`Relación $y = \frac{k}{x}$: al aumentar $x$, $y$ disminuye en proporción inversa.` },
        { term: 'Variación conjunta', def: r`Relación $z = kxy$: $z$ es proporcional al producto de dos cantidades.` },
      ],
    },

    kinesthetic: {
      activity: r`Las dos curvas comparten la constante $k$: la recta \azul{azul} es $y = kx$ y la curva \naranja{naranja} es $y = \frac{k}{x}$. Mueve $k$ y observa los puntos de $x = 2$. **Predice** antes de cada movimiento: si $k$ se duplica, ¿qué pasa con cada valor? Después, con $k = 4$, calcula a mano $y$ para $x = 1, 2, 4$ en las dos relaciones y verifica con la gráfica. Finalmente completa: en la recta azul, ¿qué cantidad se mantiene igual en todos sus puntos? ¿Y en la curva naranja?`,
      explore: {
        params: [{ name: 'k', label: r`k`, min: 1, max: 6, step: 1, value: 2 }],
        graph: graph({
          x: [0, 7],
          y: [0, 14],
          fns: [
            { expr: 'k*x', color: 'azul' },
            { expr: 'k/x', color: 'naranja', domain: [0.2, 7] },
          ],
          points: [
            { x: 2, y: '2k', color: 'azul' },
            { x: 2, y: 'k/2', color: 'naranja' },
          ],
          alt: `Una recta azul que sale del origen y una curva naranja decreciente, ambas dependen de k. Dos puntos marcan el valor de cada una en equis igual a dos.`,
        }),
        readouts: [
          { label: r`Directa: $y$ cuando $x = 2$`, expr: '2k', decimals: 1 },
          { label: r`Inversa: $y$ cuando $x = 2$`, expr: 'k/2', decimals: 1 },
        ],
        prompt: r`La recta \azul{azul} es $y = kx$ y la curva \naranja{naranja} es $y = \frac{k}{x}$. Observa cómo cambia cada valor en $x = 2$ cuando mueves $k$.`,
      },
    },

    formulas: [
      r`y = kx \quad (\text{directa}), \qquad y = \frac{k}{x} \quad (\text{inversa})`,
      r`z = kxy \quad (\text{conjunta}), \qquad y = \frac{kx}{z} \quad (\text{combinada})`,
      r`\text{directa: } k = \frac{y}{x}, \qquad \text{inversa: } k = xy`,
    ],

    mistakes: [
      {
        wrong: r`«$y$ varía inversamente con $x$, $y = 6$ cuando $x = 4$» $\Rightarrow\; k = \frac{6}{4}$`,
        right: r`$k = xy = 4 \cdot 6 = 24$, y el modelo es $y = \frac{24}{x}$.`,
        why: r`En la variación inversa el modelo es $y = \frac{k}{x}$, así que $k = x \cdot y$. Dividir es el método de la variación directa.`,
      },
      {
        wrong: r`«$z$ varía conjuntamente con $x$ y $y$» $\Rightarrow\; z = k(x + y)$`,
        right: r`$z = kxy$`,
        why: r`«Conjuntamente» significa que $z$ es proporcional al **producto** de las otras cantidades, no a su suma.`,
      },
      {
        wrong: r`«$y$ varía directamente con el cuadrado de $x$» $\Rightarrow\; y = kx$`,
        right: r`$y = kx^2$, y $k = \frac{y}{x^2}$.`,
        why: r`El «cuadrado» forma parte del modelo: hay que elevar $x$ al cuadrado también al calcular $k$ (dividir entre $x^2$, no entre $x$).`,
      },
    ],

    realWorld: r`Lo usas cuando pagas por litro o por hora (directa), cuando divides una tarea entre más personas para terminarla antes (inversa) y en leyes físicas como la de gravitación o la intensidad de la luz (inversa con el cuadrado de la distancia).`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'modelo':
        return modelo(rng, level);
      case 'calcular':
        return calcular(rng, level);
      case 'tabla':
        return tabla(rng, level);
      default:
        return constante(rng, level);
    }
  },
});
