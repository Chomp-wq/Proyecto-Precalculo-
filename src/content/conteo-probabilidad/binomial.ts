/**
 * Probabilidad binomial: exactamente k éxitos en n ensayos independientes.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, comb, roundTo, NAMES, plural } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';

const VARIANTS = ['exactamente', 'secuencias', 'porcentaje', 'planteamiento'] as const;
type Variant = (typeof VARIANTS)[number];

const frac = (n: number, d = 1): Frac => Frac.of(n, d);
const T = (f: Frac): string => fmt.num(f);
const X = (f: Frac): string => `(${f.toExpr()})`;
const fracAns = (f: Frac) => ans.frac(f.n, f.d);
const veces = (k: number): string => (k === 1 ? '1 vez' : `${k} veces`);
const binomTex = (n: number, k: number): string => r`\binom{${n}}{${k}}`;
const powTex = (f: Frac, e: number): string => (e === 1 ? r`\left(${T(f)}\right)` : r`\left(${T(f)}\right)^{${e}}`);
/** Potencia de una letra sin exponente 1: `p^{3}` o `q`. */
const pw = (base: string, e: number): string => (e === 1 ? base : `${base}^{${e}}`);

/** Decimal exacto N / 10^places como texto, sin ceros sobrantes. */
function decStr(N: number, places: number): string {
  const s = (N / 10 ** places).toFixed(places);
  return s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s;
}

/* -------------------------------------------------------------------------- */
/*  Escenarios con probabilidad fraccionaria                                   */
/* -------------------------------------------------------------------------- */

interface Ev {
  p: Frac;
  /** Éxito en un ensayo, p. ej. «que salga un 6». */
  one: string;
  /** Frase completa para «exactamente k». */
  many: (k: number) => string;
}
interface Scenario {
  setup: (n: number) => string;
  events: [Ev, Ev];
  /** Solo para el nivel 1 (probabilidad 1/2). */
  half?: boolean;
}

const SCENARIOS: Scenario[] = [
  {
    half: true,
    setup: (n) => `Se lanza una moneda justa ${n} veces.`,
    events: [
      { p: frac(1, 2), one: 'que salga cara', many: (k) => `salgan exactamente ${plural(k, 'cara')}` },
      { p: frac(1, 2), one: 'que salga sello', many: (k) => `salgan exactamente ${plural(k, 'sello')}` },
    ],
  },
  {
    half: true,
    setup: (n) => `Un examen tiene ${n} preguntas de verdadero o falso y se contestan todas al azar.`,
    events: [
      { p: frac(1, 2), one: 'que la respuesta sea correcta', many: (k) => `se acierten exactamente ${plural(k, 'pregunta')}` },
      { p: frac(1, 2), one: 'que la respuesta sea incorrecta', many: (k) => `se fallen exactamente ${plural(k, 'pregunta')}` },
    ],
  },
  {
    setup: (n) => `Se lanza un dado justo de seis caras ${n} veces.`,
    events: [
      { p: frac(1, 6), one: 'que salga un 6', many: (k) => `salga un 6 exactamente ${veces(k)}` },
      { p: frac(5, 6), one: 'que salga un número distinto de 6', many: (k) => `salga un número distinto de 6 exactamente ${veces(k)}` },
    ],
  },
  {
    setup: (n) => `Se lanza un dado justo de seis caras ${n} veces.`,
    events: [
      { p: frac(1, 3), one: 'que el resultado sea múltiplo de 3', many: (k) => `el resultado sea múltiplo de 3 exactamente ${veces(k)}` },
      { p: frac(2, 3), one: 'que el resultado no sea múltiplo de 3', many: (k) => `el resultado no sea múltiplo de 3 exactamente ${veces(k)}` },
    ],
  },
  {
    setup: (n) => `Una ruleta tiene tres sectores iguales: dos verdes y uno rojo. Se gira ${n} veces.`,
    events: [
      { p: frac(2, 3), one: 'que caiga en verde', many: (k) => `la ruleta caiga en verde exactamente ${veces(k)}` },
      { p: frac(1, 3), one: 'que caiga en rojo', many: (k) => `la ruleta caiga en rojo exactamente ${veces(k)}` },
    ],
  },
  {
    setup: (n) => `Una bolsa tiene 3 bolas rojas y 2 azules. Se saca una bola, se anota su color y se devuelve a la bolsa; esto se repite ${n} veces.`,
    events: [
      { p: frac(3, 5), one: 'que la bola sea roja', many: (k) => `se saquen exactamente ${plural(k, 'bola roja', 'bolas rojas')}` },
      { p: frac(2, 5), one: 'que la bola sea azul', many: (k) => `se saquen exactamente ${plural(k, 'bola azul', 'bolas azules')}` },
    ],
  },
  {
    setup: (n) => `Se saca una carta de una baraja de 52 cartas, se anota su palo y se devuelve a la baraja; esto se repite ${n} veces.`,
    events: [
      { p: frac(1, 4), one: 'que la carta sea de corazones', many: (k) => `la carta sea de corazones exactamente ${veces(k)}` },
      { p: frac(3, 4), one: 'que la carta no sea de corazones', many: (k) => `la carta no sea de corazones exactamente ${veces(k)}` },
    ],
  },
  {
    setup: (n) => `Un examen tiene ${n} preguntas de opción múltiple, con 5 opciones cada una (una sola correcta), y se contestan todas al azar.`,
    events: [
      { p: frac(1, 5), one: 'que la respuesta sea correcta', many: (k) => `se acierten exactamente ${plural(k, 'pregunta')}` },
      { p: frac(4, 5), one: 'que la respuesta sea incorrecta', many: (k) => `se fallen exactamente ${plural(k, 'pregunta')}` },
    ],
  },
  {
    setup: (n) => `Una ruleta tiene cinco sectores iguales: dos azules y tres amarillos. Se gira ${n} veces.`,
    events: [
      { p: frac(2, 5), one: 'que caiga en azul', many: (k) => `la ruleta caiga en azul exactamente ${veces(k)}` },
      { p: frac(3, 5), one: 'que caiga en amarillo', many: (k) => `la ruleta caiga en amarillo exactamente ${veces(k)}` },
    ],
  },
  {
    setup: (n) => `Una persona que practica tiro con arco acierta en el blanco con probabilidad $\\frac{3}{4}$ en cada disparo, independientemente de los demás. Hace ${n} disparos.`,
    events: [
      { p: frac(3, 4), one: 'que acierte', many: (k) => `acierte exactamente ${veces(k)}` },
      { p: frac(1, 4), one: 'que falle', many: (k) => `falle exactamente ${veces(k)}` },
    ],
  },
];

interface Pick {
  sc: Scenario;
  ev: Ev;
  n: number;
  k: number;
}

/** Elige escenario, evento, n y k con números de tamaño razonable. */
function pickScenario(rng: Rng, level: Level, opts: { noHalf?: boolean } = {}): Pick {
  const limit = level === 1 ? 100 : level === 2 ? 20000 : 300000;
  for (let i = 0; i < 300; i++) {
    const pool = SCENARIOS.filter((s) => (level === 1 ? s.half === true : opts.noHalf ? !s.half : !s.half));
    const sc = rng.pick(pool);
    const ev = rng.pick(sc.events);
    const n = level === 1 ? rng.int(3, 5) : level === 2 ? rng.int(4, 6) : rng.int(5, 7);
    const k = rng.int(2, n - 1);
    if (ev.p.d ** n > limit) continue;
    return { sc, ev, n, k };
  }
  const sc = SCENARIOS[0];
  return { sc, ev: sc.events[0], n: 4, k: 2 };
}

function binomP(n: number, k: number, p: Frac): { q: Frac; C: number; pk: Frac; qk: Frac; P: Frac } {
  const q = frac(1).sub(p);
  const C = comb(n, k);
  const pk = p.pow(k);
  const qk = q.pow(n - k);
  return { q, C, pk, qk, P: frac(C).mul(pk).mul(qk) };
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: exactamente k éxitos                                           */
/* -------------------------------------------------------------------------- */

function exactamente(rng: Rng, level: Level): Problem {
  const { sc, ev, n, k } = pickScenario(rng, level);
  const p = ev.p;
  const { q, C, pk, qk, P } = binomP(n, k, p);
  const num = C * pk.n * qk.n;
  const den = pk.d * qk.d;
  return {
    variant: 'exactamente',
    statement: r`${sc.setup(n)} Los ensayos son independientes. ¿Cuál es la probabilidad de que ${ev.many(k)}? Escribe la respuesta como fracción simplificada.`,
    answer: fracAns(P),
    oracle: { kind: 'value', expr: `${C} * ${X(p)}^${k} * ${X(q)}^${n - k}` },
    seconds: level === 1 ? 70 : level === 2 ? 110 : 150,
    hints: [
      r`Cada ensayo tiene dos resultados: éxito (${ev.one}) con probabilidad $p = ${T(p)}$ y fracaso con $q = 1 - p$. Usa $P(X = k) = \binom{n}{k} p^k q^{n-k}$.`,
      r`$\binom{${n}}{${k}}$ cuenta de cuántas formas se reparten los ${k} éxitos entre los ${n} ensayos; después multiplica por la probabilidad de una de esas formas.`,
    ],
    solution: [
      step(
        r`Define «éxito» como ${ev.one}. Identifica $n$ (ensayos), $k$ (éxitos buscados), $p$ y $q = 1 - p$.`,
        r`n = ${n}, \quad k = ${k}, \quad p = ${T(p)}, \quad q = 1 - ${T(p)} = ${T(q)}`,
      ),
      step(
        r`Los ensayos son independientes, con dos resultados y $p$ constante, así que aplica la fórmula binomial: $\binom{n}{k}$ cuenta las formas de ubicar los éxitos, y cada una tiene probabilidad $p^k q^{n-k}$.`,
        r`P(X = ${k}) = ${binomTex(n, k)} ${powTex(p, k)} ${powTex(q, n - k)}`,
      ),
      step(
        r`Calcula el coeficiente binomial: $\dfrac{${n}!}{${k}!\,${n - k}!}$.`,
        r`${binomTex(n, k)} = ${C}`,
        { prompt: r`¿Cuánto vale $\binom{${n}}{${k}}$?`, answer: ans.num(C) },
      ),
      step(
        n - k === 1 ? r`Calcula la potencia de $p$ (el factor de $q$ ya está calculado).` : r`Calcula las dos potencias.`,
        n - k === 1 ? r`${powTex(p, k)} = ${T(pk)}` : r`${powTex(p, k)} = ${T(pk)}, \qquad ${powTex(q, n - k)} = ${T(qk)}`,
      ),
      step(
        r`Multiplica los tres factores y simplifica.`,
        r`P(X = ${k}) = ${C} \cdot ${T(pk)} \cdot ${T(qk)} = \frac{${num}}{${den}}${P.n === num ? '' : r` = ${T(P)}`}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: secuencias (el porqué del coeficiente)                         */
/* -------------------------------------------------------------------------- */

function secuencias(rng: Rng, level: Level): Problem {
  const lv: Level = level;
  const { sc, ev, n, k } = pickScenario(rng, lv);
  const p = ev.p;
  const { q, C, pk, qk, P } = binomP(n, k, p);
  const one = pk.mul(qk);
  return {
    variant: 'secuencias',
    statement: r`${sc.setup(n)} Los ensayos son independientes. Llama «éxito» a ${ev.one} en un ensayo. Una *secuencia* es el orden en que aparecen éxitos y fracasos (por ejemplo, éxito en los primeros ${k} ensayos y fracaso en los demás). Considera las secuencias con exactamente ${k} éxitos en los ${n} ensayos. Escribe las probabilidades como fracciones simplificadas.`,
    answer: ans.multi([
      [r`Número de secuencias distintas con exactamente $${k}$ éxitos`, ans.num(C)],
      [r`Probabilidad de una secuencia concreta`, fracAns(one)],
      [r`Probabilidad de exactamente $${k}$ éxitos`, fracAns(P)],
    ]),
    oracle: [
      { kind: 'value', expr: `${C}`, part: 0 },
      { kind: 'value', expr: `${X(p)}^${k} * ${X(q)}^${n - k}`, part: 1 },
      { kind: 'value', expr: `${C} * ${X(p)}^${k} * ${X(q)}^${n - k}`, part: 2 },
    ],
    seconds: level === 1 ? 100 : 150,
    hints: [
      r`Para contar secuencias, decide en cuáles de los ${n} ensayos ocurren los ${k} éxitos: es una combinación.`,
      r`Cada secuencia con ${k} éxitos y ${n - k} fracasos tiene la misma probabilidad: multiplica $p$ ${veces(k)} y $q$ ${veces(n - k)}. La respuesta final es (número de secuencias) × (probabilidad de cada una).`,
    ],
    solution: [
      step(
        r`Elegir una secuencia es elegir en cuáles de los ${n} ensayos ocurren los ${k} éxitos (el orden de elección no importa). Eso se cuenta con una combinación.`,
        r`\text{secuencias} = ${binomTex(n, k)} = ${C}`,
        { prompt: r`¿Cuánto vale $\binom{${n}}{${k}}$?`, answer: ans.num(C) },
      ),
      step(
        r`Cada secuencia tiene ${plural(k, 'éxito')} (cada uno con probabilidad $p = ${T(p)}$) y ${plural(n - k, 'fracaso')} (cada uno con $q = ${T(q)}$). Como los ensayos son independientes, se multiplican.`,
        r`${powTex(p, k)} ${powTex(q, n - k)} = ${T(pk)} \cdot ${T(qk)} = ${T(one)}`,
      ),
      step(
        r`Las secuencias son casos distintos que no pueden ocurrir a la vez, así que sus probabilidades se suman; como todas valen lo mismo, basta multiplicar.`,
        r`P(X = ${k}) = ${C} \cdot ${T(one)} = ${T(P)}`,
        { prompt: r`¿Cuál es la probabilidad de exactamente ${k} éxitos?`, answer: fracAns(P) },
      ),
    ],
  };
}

/** Decimal entre paréntesis elevado a e (sin exponente 1). */
const dpow = (d: string, e: number): string => (e === 1 ? `(${d})` : `(${d})^{${e}}`);

/* -------------------------------------------------------------------------- */
/*  Variante 3: porcentaje y redondeo                                          */
/* -------------------------------------------------------------------------- */

interface PctCtx {
  ps: number[]; // en décimas: 5 = 50 %
  text: (name: string, pc: number, n: number, k: number) => string;
  /** Qué es «éxito», para el paso 1. */
  success: string;
}

const PCT_CTX: PctCtx[] = [
  {
    ps: [5, 6, 7, 8, 9],
    success: 'que se enceste el tiro',
    text: (name, pc, n, k) => `${name} encesta el ${pc} % de sus tiros libres, y cada tiro es independiente de los demás. Si lanza ${n} tiros libres, ¿cuál es la probabilidad de que enceste exactamente ${k}?`,
  },
  {
    ps: [6, 7, 8, 9],
    success: 'que la semilla germine',
    text: (_n, pc, n, k) => `Cada semilla de cierto paquete germina con probabilidad del ${pc} %, de forma independiente. Si se siembran ${n} semillas, ¿cuál es la probabilidad de que germinen exactamente ${k}?`,
  },
  {
    ps: [1, 2, 3],
    success: 'que la pieza sea defectuosa',
    text: (_n, pc, n, k) => `Una máquina produce piezas y cada una sale defectuosa el ${pc} % de las veces, de forma independiente. Si se revisan ${n} piezas, ¿cuál es la probabilidad de que exactamente ${k} sean defectuosas?`,
  },
  {
    ps: [2, 3, 4],
    success: 'que el correo sea spam',
    text: (_n, pc, n, k) => `El ${pc} % de los correos que recibe una cuenta es spam, y puedes suponer que cada correo es independiente de los demás. Si llegan ${n} correos, ¿cuál es la probabilidad de que exactamente ${k} sean spam?`,
  },
  {
    ps: [5, 6, 7, 8],
    success: 'que el medicamento funcione en el paciente',
    text: (_n, pc, n, k) => `Un medicamento funciona en el ${pc} % de los pacientes, de forma independiente. Si se administra a ${n} pacientes, ¿cuál es la probabilidad de que funcione en exactamente ${k}?`,
  },
];

function porcentaje(rng: Rng, level: Level): Problem {
  const ctx = rng.pick(PCT_CTX);
  const name = rng.pick(NAMES);
  let a = 7, n = 6, k = 4, Nn = 0;
  for (let i = 0; i < 200; i++) {
    a = rng.pick(ctx.ps);
    n = level === 3 ? 6 : rng.int(4, 5);
    k = rng.int(2, n - 1);
    Nn = comb(n, k) * a ** k * (10 - a) ** (n - k);
    if (Nn / 10 ** n >= 0.02) break;
  }
  const b = 10 - a;
  const C = comb(n, k);
  const exact = Nn / 10 ** n;
  const pDec = decStr(a, 1);
  const qDec = decStr(b, 1);
  const pkS = decStr(a ** k, k);
  const qkS = decStr(b ** (n - k), n - k);
  const exactS = decStr(Nn, n);
  const rounded = roundTo(exact, 3);
  return {
    variant: 'porcentaje',
    statement: r`${ctx.text(name, a * 10, n, k)} Redondea a tres decimales.`,
    answer: ans.rounded(exact, 3),
    oracle: { kind: 'value', expr: `${C} * (${a}/10)^${k} * (${b}/10)^${n - k}` },
    seconds: 150,
    calc: true,
    hints: [
      r`Convierte el porcentaje a probabilidad: $${a * 10}\ \% = ${pDec}$. El fracaso tiene probabilidad $q = 1 - p$.`,
      r`Usa $P(X = k) = \binom{n}{k} p^k q^{n-k}$ y redondea solo al final.`,
    ],
    solution: [
      step(
        r`Define «éxito» como ${ctx.success}. Convierte el porcentaje a decimal para obtener $p$ y calcula $q = 1 - p$.`,
        r`n = ${n}, \quad k = ${k}, \quad p = ${pDec}, \quad q = 1 - ${pDec} = ${qDec}`,
      ),
      step(
        r`Los ensayos son independientes y solo tienen dos resultados, así que aplica la fórmula binomial.`,
        r`P(X = ${k}) = ${binomTex(n, k)} ${dpow(pDec, k)} ${dpow(qDec, n - k)}`,
      ),
      step(
        r`Calcula el coeficiente binomial.`,
        r`${binomTex(n, k)} = ${C}`,
        { prompt: r`¿Cuánto vale $\binom{${n}}{${k}}$?`, answer: ans.num(C) },
      ),
      step(
        r`Calcula las potencias.`,
        n - k === 1 ? r`${dpow(pDec, k)} = ${pkS}` : r`${dpow(pDec, k)} = ${pkS}, \qquad ${dpow(qDec, n - k)} = ${qkS}`,
      ),
      step(
        r`Multiplica los tres factores y redondea a tres decimales al final.`,
        r`P(X = ${k}) = ${C} \cdot ${pkS} \cdot ${qkS} = ${exactS} \approx ${decStr(Math.round(rounded * 1000), 3)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: planteamiento (reconocer la expresión correcta)                */
/* -------------------------------------------------------------------------- */

function planteamiento(rng: Rng, level: Level): Problem {
  let pick: Pick = pickScenario(rng, level === 1 ? 2 : level, { noHalf: true });
  for (let i = 0; i < 50 && pick.n === 2 * pick.k; i++) pick = pickScenario(rng, level === 1 ? 2 : level, { noHalf: true });
  const { sc, ev, n, k } = pick;
  const p = ev.p;
  const q = frac(1).sub(p);
  const C = comb(n, k);
  const pn = p.toNumber(), qn = q.toNumber();

  const body = (c: string, pe: number | null, qe: number | null): string => {
    const parts = [c];
    if (pe !== null) parts.push(powTex(p, pe));
    if (qe !== null) parts.push(powTex(q, qe));
    return `$${parts.join(' ')}$`;
  };
  const correct = { text: body(binomTex(n, k), k, n - k), v: C * pn ** k * qn ** (n - k) };
  const cands = [
    { text: body('', k, n - k), v: pn ** k * qn ** (n - k) }, // sin coeficiente
    { text: body(binomTex(n, k), n - k, k), v: C * pn ** (n - k) * qn ** k }, // exponentes cambiados
    { text: body(binomTex(n, k), k, null), v: C * pn ** k }, // sin fracasos
    { text: body(binomTex(n, k), n, null), v: C * pn ** n }, // todo con p
    { text: r`$${binomTex(n, k)}\left[${powTex(p, k)} + ${powTex(q, n - k)}\right]$`, v: C * (pn ** k + qn ** (n - k)) }, // suma
  ];
  const good = rng.shuffle(cands.filter((c) => Math.abs(c.v - correct.v) > 1e-12)).slice(0, 3);
  const options = [correct.text, ...good.map((c) => c.text)];
  return {
    variant: 'planteamiento',
    statement: r`${sc.setup(n)} Los ensayos son independientes. ¿Cuál de las siguientes expresiones da la probabilidad de que ${ev.many(k)}?`,
    answer: ans.choice(options, 0),
    seconds: 70,
    hints: [
      r`Identifica $n$, $k$, $p$ (probabilidad de éxito, que es ${ev.one}) y $q = 1 - p$. Los exponentes de $p$ y de $q$ deben sumar $n$.`,
      r`Falta contar de cuántas formas se ubican los éxitos entre los ensayos: un coeficiente binomial.`,
    ],
    solution: [
      step(
        r`Define «éxito» como ${ev.one}; así $p = ${T(p)}$. El fracaso tiene probabilidad $q = 1 - p$. Hay $n = ${n}$ ensayos y buscas $k = ${k}$ éxitos.`,
        r`p = ${T(p)}, \quad q = ${T(q)}, \quad n = ${n}, \quad k = ${k}`,
        { prompt: r`Llama «éxito» a ${ev.one}, y $p$ a su probabilidad. ¿Cuánto vale $q = 1 - p$?`, answer: fracAns(q) },
      ),
      step(
        r`Cada secuencia con ${plural(k, 'éxito')} y ${plural(n - k, 'fracaso')} tiene probabilidad $${pw('p', k)} ${pw('q', n - k)}$: los éxitos van con $p$, los fracasos con $q$ y los exponentes suman $${n}$.`,
      ),
      step(
        r`Hay $\binom{${n}}{${k}}$ secuencias distintas, y se suman (son casos que no pueden ocurrir a la vez), así que se multiplica por ese coeficiente.`,
        r`P(X = ${k}) = ${binomTex(n, k)} ${powTex(p, k)} ${powTex(q, n - k)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'conteo-probabilidad/binomial',

  lesson: {
    intro: r`Cuando repites **el mismo ensayo** $n$ veces, con solo dos resultados posibles (éxito o fracaso), la misma probabilidad de éxito $p$ en cada intento y sin que un intento influya en otro, la probabilidad de obtener **exactamente $k$ éxitos** es $\binom{n}{k}\,p^k\,q^{n-k}$, donde $q = 1 - p$. Sirve para lanzamientos de moneda, controles de calidad, encuestas y exámenes contestados al azar.`,

    visual: {
      text: r`Piensa en $4$ lanzamientos de moneda y en el evento «exactamente $2$ caras». Cada secuencia se escribe con \azul{É} (éxito, probabilidad $\azul{p}$) y \rojo{F} (fracaso, probabilidad $\rojo{q}$). En la tabla ves **las $6$ secuencias** posibles: todas tienen la misma probabilidad $\azul{p}^2\rojo{q}^2$. Hay $\morado{6}$ porque eso es $\morado{\binom{4}{2}}$: las formas de elegir en cuáles $2$ de los $4$ lanzamientos van los éxitos.

$$P(X = k) = \morado{\binom{n}{k}}\;\azul{p^{k}}\;\rojo{q^{\,n-k}}$$

La gráfica de barras muestra la probabilidad de cada número de caras; la barra \morado{morada} es la de exactamente $2$.`,
      figures: [
        {
          figure: table({
            headers: ['Secuencia', 'Probabilidad'],
            rows: [
              [r`\azul{É}\azul{É}\rojo{F}\rojo{F}`, r`$\azul{p}\cdot\azul{p}\cdot\rojo{q}\cdot\rojo{q} = \azul{p^2}\rojo{q^2}$`],
              [r`\azul{É}\rojo{F}\azul{É}\rojo{F}`, r`$\azul{p^2}\rojo{q^2}$`],
              [r`\azul{É}\rojo{F}\rojo{F}\azul{É}`, r`$\azul{p^2}\rojo{q^2}$`],
              [r`\rojo{F}\azul{É}\azul{É}\rojo{F}`, r`$\azul{p^2}\rojo{q^2}$`],
              [r`\rojo{F}\azul{É}\rojo{F}\azul{É}`, r`$\azul{p^2}\rojo{q^2}$`],
              [r`\rojo{F}\rojo{F}\azul{É}\azul{É}`, r`$\azul{p^2}\rojo{q^2}$`],
            ],
            alt: `Tabla con las seis secuencias de cuatro ensayos que tienen exactamente dos éxitos. Cada una tiene probabilidad p al cuadrado por q al cuadrado.`,
          }),
          caption: r`Seis secuencias, cada una con probabilidad $\azul{p^2}\rojo{q^2}$: $P(X = 2) = \morado{6}\,\azul{p^2}\rojo{q^2}$. Con $p = q = \frac{1}{2}$: $6 \cdot \frac{1}{16} = \frac{3}{8}$.`,
        },
        {
          figure: graph({
            x: [-0.7, 4.7],
            y: [-0.07, 0.45],
            segments: [
              { from: [0, 0], to: [0, 0.0625], color: 'azul' },
              { from: [1, 0], to: [1, 0.25], color: 'azul' },
              { from: [2, 0], to: [2, 0.375], color: 'morado' },
              { from: [3, 0], to: [3, 0.25], color: 'azul' },
              { from: [4, 0], to: [4, 0.0625], color: 'azul' },
            ],
            points: [
              { x: 0, y: 0.0625, color: 'azul' },
              { x: 1, y: 0.25, color: 'azul' },
              { x: 2, y: 0.375, color: 'morado', label: r`\frac{6}{16}` },
              { x: 3, y: 0.25, color: 'azul' },
              { x: 4, y: 0.0625, color: 'azul' },
            ],
            xLabel: r`\text{número de caras } k`,
            yLabel: r`P(X = k)`,
            alt: `Gráfica de barras de la probabilidad de obtener cero a cuatro caras en cuatro lanzamientos de una moneda justa: 1 dieciseisavo, 4, 6, 4 y 1 dieciseisavos. La barra más alta, la de dos caras, está en morado.`,
          }),
          caption: r`Probabilidades $\frac{1}{16}, \frac{4}{16}, \frac{6}{16}, \frac{4}{16}, \frac{1}{16}$ para $k = 0, 1, 2, 3, 4$. La suma es $1$.`,
        },
      ],
    },

    auditory: {
      script:
        'Lanzas una moneda cuatro veces. ¿Cuál es la probabilidad de que salgan exactamente dos caras? ' +
        'Primero, piensa en una sola forma de lograrlo: cara, cara, sello, sello. Como cada lanzamiento no influye en los demás, se multiplican las probabilidades: un medio, por un medio, por un medio, por un medio. Eso da un dieciseisavo. ' +
        'Pero esa es solo una manera. Las dos caras podrían salir en el primero y el tercero, o en el segundo y el cuarto, y así. ¿Cuántas maneras hay? Es elegir cuáles dos de los cuatro lanzamientos serán cara: son seis. ' +
        'Todas las maneras tienen la misma probabilidad y no pueden ocurrir a la vez, así que las sumas: seis veces un dieciseisavo, o sea, tres octavos. ' +
        'Esa es la fórmula binomial: el número de maneras de elegir dónde van los éxitos, por la probabilidad de éxito elevada al número de éxitos, por la probabilidad de fracaso elevada al número de fracasos. ' +
        'Y siempre comprueba que los exponentes sumen el número total de ensayos.',
      mnemonic: 'Cuántas formas, por la probabilidad de éxito para cada éxito, por la de fracaso para cada fracaso; los exponentes suman el total de ensayos.',
      selfTalk: 'Explica con tus palabras por qué, en la fórmula binomial, hay que multiplicar por el número de formas de elegir en cuáles ensayos ocurren los éxitos.',
    },

    reading: {
      text: r`**Condiciones.** Hay un **experimento binomial** cuando: (1) se repite el mismo ensayo $n$ veces, con $n$ fijo; (2) cada ensayo tiene solo dos resultados, «éxito» y «fracaso»; (3) la probabilidad de éxito $p$ es la misma en todos los ensayos; y (4) los ensayos son independientes.

**Fórmula.** Sea $X$ el número de éxitos en los $n$ ensayos y $q = 1 - p$. Para $k = 0, 1, \ldots, n$,

$$P(X = k) = \binom{n}{k}\, p^{k}\, q^{\,n-k}, \qquad \binom{n}{k} = \frac{n!}{k!\,(n-k)!}.$$

**Por qué funciona.** Una secuencia concreta con $k$ éxitos y $n - k$ fracasos tiene probabilidad $p^k q^{n-k}$ (ensayos independientes). Hay $\binom{n}{k}$ secuencias así (las formas de elegir las $k$ posiciones de los éxitos) y son casos mutuamente excluyentes, por lo que sus probabilidades se suman.

**Procedimiento.**

1. Define qué es «éxito» y comprueba las cuatro condiciones.
2. Identifica $n$, $k$, $p$ y calcula $q = 1 - p$.
3. Calcula $\binom{n}{k}$, $p^k$ y $q^{n-k}$.
4. Multiplica los tres factores y simplifica.

**Notas.**

- Los exponentes cumplen $k + (n - k) = n$.
- $P(X = 0) = q^n$ y $P(X = n) = p^n$, porque $\binom{n}{0} = \binom{n}{n} = 1$.
- Las probabilidades de $k = 0, \ldots, n$ suman $1$, porque $\sum_{k=0}^{n}\binom{n}{k}p^k q^{n-k} = (p + q)^n = 1$ (teorema del binomio).
- Si se saca **sin reemplazo** de una población pequeña, los ensayos no son independientes y esta fórmula no aplica.`,
      terms: [
        { term: 'Ensayo independiente', def: r`Intento cuyo resultado no cambia las probabilidades de los demás intentos.` },
        { term: 'Éxito y fracaso', def: r`Los dos resultados posibles de un ensayo; «éxito» es el que se está contando, con probabilidad $p$, y «fracaso» tiene probabilidad $q = 1 - p$.` },
        { term: 'Coeficiente binomial', def: r`$\binom{n}{k}$: número de formas de elegir en cuáles $k$ de los $n$ ensayos ocurren los éxitos.` },
      ],
    },

    kinesthetic: {
      activity: r`**Parte 1: experimento.** Lanza $4$ monedas a la vez (o la misma $4$ veces) y anota cuántas caras salen. Repite $20$ veces y haz una tabla de frecuencias para $0, 1, 2, 3$ y $4$ caras. **Predice** antes qué número de caras será el más frecuente y cuántas veces esperas obtener exactamente $2$ (usa $\frac{6}{16} \cdot 20 = 7.5$). Compara con lo que obtuviste.

**Parte 2: exploración.** En la gráfica, el deslizador $p$ cambia la probabilidad de éxito en $4$ ensayos. Antes de moverlo, predice dónde estará la barra más alta si $p = 0.8$. Luego busca: ¿para qué $p$ las barras son simétricas? ¿Qué pasa con la barra de $k = 0$ cuando $p$ crece? ¿La suma de las cinco barras cambia alguna vez?`,
      explore: {
        params: [{ name: 'p', label: 'p', min: 0.1, max: 0.9, step: 0.1, value: 0.5 }],
        graph: graph({
          x: [-0.7, 4.7],
          y: [-0.1, 0.75],
          segments: [
            { from: [0, 0], to: [0, '(1-p)^4'], color: 'azul' },
            { from: [1, 0], to: [1, '4*p*(1-p)^3'], color: 'azul' },
            { from: [2, 0], to: [2, '6*p^2*(1-p)^2'], color: 'morado' },
            { from: [3, 0], to: [3, '4*p^3*(1-p)'], color: 'azul' },
            { from: [4, 0], to: [4, 'p^4'], color: 'azul' },
          ],
          points: [
            { x: 0, y: '(1-p)^4', color: 'azul' },
            { x: 1, y: '4*p*(1-p)^3', color: 'azul' },
            { x: 2, y: '6*p^2*(1-p)^2', color: 'morado' },
            { x: 3, y: '4*p^3*(1-p)', color: 'azul' },
            { x: 4, y: 'p^4', color: 'azul' },
          ],
          labels: [0, 1, 2, 3, 4].map((k) => ({ x: k, y: -0.05, text: `${k}`, color: 'gris' as const })),
          alt: `Gráfica de barras de la distribución del número de éxitos en cuatro ensayos, de cero a cuatro, para la probabilidad de éxito p que elijas. La barra de dos éxitos está en morado.`,
        }),
        readouts: [
          { label: r`$P(X = 2) = 6p^2q^2$`, expr: '6*p^2*(1-p)^2', decimals: 3 },
          { label: r`$P(X = 0) = q^4$`, expr: '(1-p)^4', decimals: 3 },
          { label: r`Suma de las cinco barras`, expr: '(1-p)^4+4*p*(1-p)^3+6*p^2*(1-p)^2+4*p^3*(1-p)+p^4', decimals: 3 },
        ],
        prompt: r`Cada barra es $P(X = k)$ para $k = 0, \ldots, 4$ éxitos en $4$ ensayos. Mueve $p$ y observa cómo se desplazan las barras; la \morado{morada} es $k = 2$.`,
      },
    },

    formulas: [
      r`P(X = k) = \binom{n}{k}\,p^{k}\,q^{\,n-k}, \quad q = 1 - p`,
      r`\binom{n}{k} = \dfrac{n!}{k!\,(n-k)!}`,
      r`P(X = 0) = q^{n}, \quad P(X = n) = p^{n}`,
    ],

    mistakes: [
      {
        wrong: r`Exactamente $2$ caras en $4$ lanzamientos: $\left(\frac{1}{2}\right)^2\left(\frac{1}{2}\right)^2 = \frac{1}{16}$.`,
        right: r`$\binom{4}{2}\left(\frac{1}{2}\right)^2\left(\frac{1}{2}\right)^2 = 6 \cdot \frac{1}{16} = \frac{3}{8}$.`,
        why: r`Eso es la probabilidad de **una** secuencia concreta (cara, cara, sello, sello). Las dos caras pueden caer en cualquier par de lanzamientos; multiplica por $\binom{n}{k}$.`,
      },
      {
        wrong: r`$\binom{5}{2}\,p^{2}\,q^{2}$`,
        right: r`$\binom{5}{2}\,p^{2}\,q^{3}$`,
        why: r`Los exponentes de $p$ y de $q$ deben sumar el número de ensayos: $2 + 3 = 5$. Hay $n - k$ fracasos, no $k$.`,
      },
      {
        wrong: r`$\binom{4}{2}\left(\frac{1}{3}\right)^2 + \left(\frac{2}{3}\right)^2$`,
        right: r`$\binom{4}{2}\left(\frac{1}{3}\right)^2\left(\frac{2}{3}\right)^2$`,
        why: r`Los éxitos **y** los fracasos tienen que ocurrir todos, y los ensayos son independientes: se multiplican las probabilidades, no se suman.`,
      },
    ],

    realWorld: r`Se usa para estimar cuántas piezas defectuosas aparecen en un lote, cuántos pacientes responden a un tratamiento o qué tan probable es aprobar un examen de opción múltiple contestado al azar.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['exactamente', 'secuencias'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'secuencias':
        return secuencias(rng, level);
      case 'porcentaje':
        return porcentaje(rng, level);
      case 'planteamiento':
        return planteamiento(rng, level);
      default:
        return exactamente(rng, level);
    }
  },
});
