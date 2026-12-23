/**
 * Modelar con sistemas lineales: plantear y resolver problemas verbales con dos incógnitas.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, NAMES, plural } from '@/content/kit';
import type { Level, Problem, Rng, SimpleAnswer, SolutionStep } from '@/core/types';
import { type Lin, XY, eq2, solveLin, solutionAnswer, solve2Steps, bestTarget2 } from './_sistemas-a';

const VARIANTS = ['cantidades-y-valor', 'porcentajes', 'movimiento', 'relaciones'] as const;
type Variant = (typeof VARIANTS)[number];

/** Dinero para usar dentro de una fórmula: `\$12{,}500`. */
const mon = (n: number): string => r`\$${fmt.thousands(n)}`;
/** Dinero listo para un texto: `$\$12{,}500$`. */
const monT = (n: number): string => r`$${mon(n)}$`;

interface Ask {
  prompt: string;
  answer: SimpleAnswer;
}

interface Plan {
  variant: Variant;
  statement: string;
  define: string;
  eq1: { text: string; math: string; ask?: Ask };
  eq2: { text: string; math: string; ask?: Ask };
  e1: Lin;
  e2: Lin;
  labels: string[];
  units: (string | undefined)[];
  conclusion: string;
  hints: string[];
  seconds: number;
  calc?: boolean;
}

/** `c(v)` sin multiplicar por 1. */
const tm = (c: number, v: number): string => (c === 1 ? `${v}` : `${c}(${v})`);

const MODEL_HINT =r`Define una incógnita para cada cantidad que te piden y escribe una ecuación por cada dato del problema.`;

function build(p: Plan): Problem {
  const sol = solveLin([p.e1, p.e2]);
  if (!sol || !sol.every((v) => v.isInt() && v.sign() > 0)) {
    throw new Error(`problemas-sistemas: solución no entera positiva (${sol?.map((v) => v.toExpr()).join(', ')})`);
  }
  const { steps: solve } = solve2Steps(p.e1, p.e2, bestTarget2(p.e1, p.e2), XY, ['1', '2'], { check: false });
  const steps: SolutionStep[] = [
    step(p.define),
    step(p.eq1.text, p.eq1.math, p.eq1.ask),
    step(p.eq2.text, p.eq2.math, p.eq2.ask),
    ...solve,
    step(p.conclusion),
  ];
  const { answer, oracle } = solutionAnswer([p.e1, p.e2], sol, p.labels, p.units);
  const out: Problem = {
    variant: p.variant,
    statement: p.statement,
    answer,
    oracle,
    seconds: p.seconds,
    hints: p.hints,
    solution: steps,
  };
  if (p.calc) out.calc = true;
  return out;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: cantidades y valor                                             */
/* -------------------------------------------------------------------------- */

const SPOTS = ['cine', 'teatro', 'museo', 'zoológico', 'estadio'];
const TICKETS: [string, string][] = [
  ['adulto', 'niño'],
  ['general', 'estudiante'],
  ['adulto', 'menor de edad'],
];
const MIXES: [string, string][] = [
  ['almendras', 'cacahuates'],
  ['café de altura', 'café de la casa'],
  ['arroz integral', 'arroz blanco'],
  ['nueces', 'pasas'],
];
const COIN_PAIRS: [number, number][] = [[1, 5], [2, 5], [5, 10], [2, 10], [5, 20], [10, 20], [10, 50]];
const SHOP: [string, string][] = [
  ['cuaderno', 'pluma'],
  ['refresco', 'torta'],
  ['taco', 'agua'],
  ['manzana', 'naranja'],
];

function boletos(rng: Rng, level: Level): Problem {
  const [lo, hi] = level === 1 ? [5, 25] : level === 2 ? [20, 120] : [60, 300];
  const x0 = rng.int(lo, hi);
  let y0 = rng.int(lo, hi);
  if (y0 === x0) y0 += 3;
  const p1 = level === 1 ? rng.pick([30, 40, 50, 60]) : 5 * rng.int(8, level === 2 ? 28 : 40);
  const p2 = level === 1 ? rng.pick([10, 20, 30].filter((v) => v < p1)) : 5 * rng.int(3, p1 / 5 - 3);
  const [t1, t2] = rng.pick(TICKETS);
  const lugar = rng.pick(SPOTS);
  const n = x0 + y0;
  const T = p1 * x0 + p2 * y0;
  const e1 = eq2(1, 1, n);
  const e2 = eq2(p1, p2, T);
  return build({
    variant: 'cantidades-y-valor',
    statement: r`En el ${lugar} se vendieron ${n} boletos en total. El boleto de ${t1} cuesta ${monT(p1)} y el de ${t2}, ${monT(p2)}. Si se recaudaron ${monT(T)}, ¿cuántos boletos de cada tipo se vendieron?`,
    define: r`Sea $x$ el número de boletos de ${t1} y $y$ el número de boletos de ${t2}.`,
    eq1: {
      text: r`Ecuación 1: entre los dos tipos suman ${n} boletos.`,
      math: `x + y = ${n}`,
    },
    eq2: {
      text: r`Ecuación 2: cada boleto de ${t1} aporta ${monT(p1)} y cada uno de ${t2}, ${monT(p2)}; juntos recaudan ${monT(T)}.`,
      math: `${fmt.terms([[p1, 'x'], [p2, 'y']])} = ${T}`,
      ask: { prompt: r`¿Cuánto dinero aportan los boletos de ${t2} si vendieron $y$ de ellos?`, answer: ans.expr(ex.coef(p2, 'y'), { form: 'simplified' }) },
    },
    e1,
    e2,
    labels: [`Boletos de ${t1}`, `Boletos de ${t2}`],
    units: ['boletos', 'boletos'],
    conclusion: r`Se vendieron $${x0}$ boletos de ${t1} y $${y0}$ de ${t2}. Comprobación: $${x0} + ${y0} = ${n}$ y $${p1}(${x0}) + ${p2}(${y0}) = ${T}$.`,
    hints: [MODEL_HINT, r`Una ecuación cuenta los boletos ($x + y$); la otra suma el dinero (precio por cantidad de cada tipo).`],
    seconds: level === 1 ? 110 : 160,
    calc: level === 3,
  });
}

function mezcla(rng: Rng, level: Level): Problem {
  const [lo, hi] = level === 1 ? [2, 12] : level === 2 ? [5, 40] : [10, 80];
  const x0 = rng.int(lo, hi);
  let y0 = rng.int(lo, hi);
  if (y0 === x0) y0 += 2;
  const p1 = 10 * rng.int(level === 1 ? 5 : 6, level === 1 ? 12 : 20);
  const p2 = 10 * rng.int(3, p1 / 10 - 2);
  const [a, b] = rng.pick(MIXES);
  const N = x0 + y0;
  const T = p1 * x0 + p2 * y0;
  const e1 = eq2(1, 1, N);
  const e2 = eq2(p1, p2, T);
  return build({
    variant: 'cantidades-y-valor',
    statement: r`Una tienda mezcla ${a} (${monT(p1)} el kilogramo) con ${b} (${monT(p2)} el kilogramo) para preparar ${N} kg de mezcla. Si esa mezcla cuesta ${monT(T)} en total, ¿cuántos kilogramos de cada producto se usan?`,
    define: r`Sea $x$ los kilogramos de ${a} y $y$ los kilogramos de ${b}.`,
    eq1: { text: r`Ecuación 1: entre los dos suman ${N} kg.`, math: `x + y = ${N}` },
    eq2: {
      text: r`Ecuación 2: el costo de cada producto es su precio por kilogramo multiplicado por los kilogramos, y los dos costos suman ${monT(T)}.`,
      math: `${fmt.terms([[p1, 'x'], [p2, 'y']])} = ${T}`,
      ask: { prompt: r`¿Cuál es el costo de los kilogramos de ${b}, en términos de $y$?`, answer: ans.expr(ex.coef(p2, 'y'), { form: 'simplified' }) },
    },
    e1,
    e2,
    labels: [`Kilogramos de ${a}`, `Kilogramos de ${b}`],
    units: ['kg', 'kg'],
    conclusion: r`Se usan $${x0}$ kg de ${a} y $${y0}$ kg de ${b}. Comprobación: $${x0} + ${y0} = ${N}$ y $${p1}(${x0}) + ${p2}(${y0}) = ${T}$.`,
    hints: [MODEL_HINT, r`Una ecuación suma los kilogramos; la otra suma los costos (precio por kilogramo por cantidad).`],
    seconds: level === 1 ? 120 : 170,
    calc: level === 3,
  });
}

function monedas(rng: Rng, level: Level): Problem {
  const [a, b] = rng.pick(COIN_PAIRS);
  const [lo, hi] = level === 1 ? [4, 15] : level === 2 ? [10, 40] : [25, 90];
  const x0 = rng.int(lo, hi);
  let y0 = rng.int(lo, hi);
  if (y0 === x0) y0 += 2;
  const N = x0 + y0;
  const T = a * x0 + b * y0;
  const e1 = eq2(1, 1, N);
  const e2 = eq2(a, b, T);
  const name = rng.pick(NAMES);
  return build({
    variant: 'cantidades-y-valor',
    statement: r`En la alcancía de ${name} hay ${N} monedas, unas de ${monT(a)} y otras de ${monT(b)}, que suman ${monT(T)}. ¿Cuántas monedas hay de cada valor?`,
    define: r`Sea $x$ el número de monedas de ${monT(a)} y $y$ el número de monedas de ${monT(b)}.`,
    eq1: { text: r`Ecuación 1: en total hay ${N} monedas.`, math: `x + y = ${N}` },
    eq2: {
      text: r`Ecuación 2: cada moneda aporta su valor, así que el dinero total es el valor de cada moneda por su cantidad, sumado.`,
      math: `${fmt.terms([[a, 'x'], [b, 'y']])} = ${T}`,
      ask: { prompt: r`¿Cuánto dinero suman las monedas de ${monT(b)}, en términos de $y$?`, answer: ans.expr(ex.coef(b, 'y'), { form: 'simplified' }) },
    },
    e1,
    e2,
    labels: [`Monedas de ${plural(a, 'peso')}`, `Monedas de ${plural(b, 'peso')}`],
    units: ['monedas', 'monedas'],
    conclusion: r`Hay $${x0}$ monedas de ${monT(a)} y $${y0}$ de ${monT(b)}. Comprobación: $${x0} + ${y0} = ${N}$ y $${a}(${x0}) + ${b}(${y0}) = ${T}$.`,
    hints: [MODEL_HINT, r`Una ecuación cuenta monedas; la otra suma pesos (valor de cada moneda por cuántas hay).`],
    seconds: level === 1 ? 90 : 140,
  });
}

function compras(rng: Rng, level: Level): Problem {
  const [A, B] = rng.pick(SHOP);
  const hi = level === 2 ? 4 : 6;
  for (let i = 0; i < 300; i++) {
    const px = rng.int(level === 2 ? 4 : 5, level === 2 ? 25 : 40);
    const py = rng.int(2, level === 2 ? 20 : 30);
    if (px === py) continue;
    const a1 = rng.int(1, hi);
    const b1 = rng.int(1, hi);
    const a2 = rng.int(1, hi);
    const b2 = rng.int(1, hi);
    if (a1 * b2 - a2 * b1 === 0) continue;
    if (a1 === a2 && b1 === b2) continue;
    const c1 = a1 * px + b1 * py;
    const c2 = a2 * px + b2 * py;
    const [n1, n2] = rng.pickN(NAMES, 2);
    return build({
      variant: 'cantidades-y-valor',
      statement: r`${n1} compró ${plural(a1, A)} y ${plural(b1, B)} y pagó ${monT(c1)}. ${n2} compró ${plural(a2, A)} y ${plural(b2, B)} y pagó ${monT(c2)}. ¿Cuánto cuesta cada ${A} y cada ${B}?`,
      define: r`Sea $x$ el precio de un ${A} y $y$ el precio de un ${B}, en pesos.`,
      eq1: { text: r`Ecuación 1: la compra de ${n1}.`, math: `${fmt.terms([[a1, 'x'], [b1, 'y']])} = ${c1}`, ask: { prompt: r`¿Cuánto cuestan ${plural(b1, B)} en términos de $y$?`, answer: ans.expr(ex.coef(b1, 'y'), { form: 'simplified' }) } },
      eq2: { text: r`Ecuación 2: la compra de ${n2}.`, math: `${fmt.terms([[a2, 'x'], [b2, 'y']])} = ${c2}` },
      e1: eq2(a1, b1, c1),
      e2: eq2(a2, b2, c2),
      labels: [`Precio de cada ${A}`, `Precio de cada ${B}`],
      units: ['pesos', 'pesos'],
      conclusion: r`Un ${A} cuesta ${monT(px)} y un ${B}, ${monT(py)}. Comprobación: $${tm(a1, px)} + ${tm(b1, py)} = ${c1}$ y $${tm(a2, px)} + ${tm(b2, py)} = ${c2}$.`,
      hints: [MODEL_HINT, r`Cada compra da una ecuación: (cantidad de cada artículo) por (su precio), sumado, es igual a lo que se pagó.`],
      seconds: level === 2 ? 130 : 170,
    });
  }
  throw new Error('compras: no se pudo generar');
}

function cantidadesYValor(rng: Rng, level: Level): Problem {
  const ctx = rng.pick(level === 1 ? ['boletos', 'monedas', 'mezcla'] : ['boletos', 'mezcla', 'monedas', 'compras', 'compras']);
  if (ctx === 'boletos') return boletos(rng, level);
  if (ctx === 'mezcla') return mezcla(rng, level);
  if (ctx === 'monedas') return monedas(rng, level);
  return compras(rng, level);
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: porcentajes (inversiones y mezclas)                            */
/* -------------------------------------------------------------------------- */

const pct = (n: number): string => String(n / 100);

function inversion(rng: Rng, level: Level): Problem {
  const unit = level === 1 ? 1000 : 500;
  const x0 = unit * rng.int(2, level === 1 ? 10 : 20);
  let y0 = unit * rng.int(2, level === 1 ? 10 : 20);
  if (y0 === x0) y0 += unit;
  let r1 = rng.int(2, 8);
  let r2 = rng.int(r1 + 1, 10);
  if (level === 3) {
    r1 = rng.int(2, 8);
    r2 = rng.int(r1 + 1, 12);
  }
  const T = x0 + y0;
  const I = (r1 * x0 + r2 * y0) / 100;
  const name = rng.pick(NAMES);
  const e1 = eq2(1, 1, T);
  const e2 = eq2(r1, r2, 100 * I);
  return build({
    variant: 'porcentajes',
    statement: r`${name} invirtió ${monT(T)} en dos cuentas: una paga ${r1} % de interés anual y la otra, ${r2} %. Al cabo de un año recibió ${monT(I)} de intereses en total. ¿Cuánto invirtió en cada cuenta?`,
    define: r`Sea $x$ el dinero invertido al ${r1} % y $y$ el dinero invertido al ${r2} %, en pesos.`,
    eq1: { text: r`Ecuación 1: entre las dos cuentas suman ${monT(T)}.`, math: `x + y = ${T}` },
    eq2: {
      text: r`Ecuación 2: el interés de cada cuenta es su tasa (en forma decimal) por el dinero invertido. Los dos intereses suman ${monT(I)}. Para quitar los decimales multiplica todo por $100$.`,
      math: r`\begin{aligned} ${pct(r1)}x + ${pct(r2)}y &= ${I} \\ ${r1}x + ${r2}y &= ${100 * I} \end{aligned}`,
      ask: { prompt: r`¿Cuánto vale ${r2} % escrito como decimal?`, answer: ans.num(r2 / 100) },
    },
    e1,
    e2,
    labels: [`Dinero invertido al ${r1} %`, `Dinero invertido al ${r2} %`],
    units: ['pesos', 'pesos'],
    conclusion: r`Invirtió ${monT(x0)} al ${r1} % y ${monT(y0)} al ${r2} %. Comprobación: $${fmt.thousands(x0)} + ${fmt.thousands(y0)} = ${fmt.thousands(T)}$ y $${pct(r1)}(${x0}) + ${pct(r2)}(${y0}) = ${I}$.`,
    hints: [MODEL_HINT, r`El interés de una cuenta es la tasa (como decimal) por el dinero invertido: por ejemplo, ${r1} % de $x$ es $${pct(r1)}x$.`],
    seconds: 180,
    calc: true,
  });
}

function concentracion(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 400; i++) {
    const x0 = rng.int(2, level === 1 ? 10 : 20);
    const y0 = rng.int(2, level === 1 ? 10 : 20);
    if (x0 === y0) continue;
    const p1 = 5 * rng.int(2, 10);
    const p2 = 5 * rng.int(2, 18);
    if (p2 <= p1) continue;
    const num = p1 * x0 + p2 * y0;
    const T = x0 + y0;
    if (num % T !== 0) continue;
    const p = num / T;
    if (p <= p1 || p >= p2) continue;
    const [sust, unidad] = rng.pick<[string, string]>([
      ['de ácido', 'litros'],
      ['de alcohol', 'litros'],
      ['de jugo concentrado', 'litros'],
    ]);
    const e1 = eq2(1, 1, T);
    const e2 = eq2(p1, p2, p * T);
    return build({
      variant: 'porcentajes',
      statement: r`¿Cuántos litros de una solución ${sust} al ${p1} % y cuántos de otra al ${p2} % se deben mezclar para obtener ${T} litros de solución al ${p} %?`,
      define: r`Sea $x$ los litros de la solución al ${p1} % y $y$ los litros de la solución al ${p2} %.`,
      eq1: { text: r`Ecuación 1: la mezcla final tiene ${T} litros.`, math: `x + y = ${T}` },
      eq2: {
        text: r`Ecuación 2: la cantidad de sustancia pura de la mezcla es la suma de la que aporta cada solución: ${p1} % de $x$ más ${p2} % de $y$ es ${p} % de ${T}. Multiplica por $100$ para quitar los decimales.`,
        math: r`\begin{aligned} ${pct(p1)}x + ${pct(p2)}y &= ${pct(p)}(${T}) \\ ${p1}x + ${p2}y &= ${p * T} \end{aligned}`,
        ask: { prompt: r`¿Cuánto vale ${p} % de ${T}?`, answer: ans.num((p * T) / 100) },
      },
      e1,
      e2,
      labels: [`Litros al ${p1} %`, `Litros al ${p2} %`],
      units: [unidad, unidad],
      conclusion: r`Se mezclan $${x0}$ litros al ${p1} % con $${y0}$ litros al ${p2} %. Comprobación: $${x0} + ${y0} = ${T}$ y $${p1}(${x0}) + ${p2}(${y0}) = ${p * T}$, que es ${p} % de ${T} multiplicado por $100$.`,
      hints: [MODEL_HINT, r`Una ecuación suma los litros. La otra suma la sustancia pura: cada solución aporta su porcentaje (como decimal) por sus litros, y el total es ${p} % de ${T}.`],
      seconds: 180,
      calc: true,
    });
  }
  throw new Error('concentracion: no se pudo generar');
}

function porcentajes(rng: Rng, level: Level): Problem {
  return rng.bool() ? inversion(rng, level) : concentracion(rng, level);
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: movimiento con corriente o viento                              */
/* -------------------------------------------------------------------------- */

interface MovCtx {
  who: string;
  ida: string;
  vuelta: string;
  medio: string;
  medioDe: string;
  fuerza: string;
  fuerzaDe: string;
  tranquilo: string;
  xr: [number, number];
  yr: [number, number];
}

const MOV: MovCtx[] = [
  { who: 'un bote', ida: 'río abajo', vuelta: 'río arriba', medio: 'el bote', medioDe: 'del bote', fuerza: 'la corriente', fuerzaDe: 'de la corriente', tranquilo: 'en aguas tranquilas', xr: [10, 30], yr: [2, 6] },
  { who: 'una avioneta', ida: 'con el viento a favor', vuelta: 'con el viento en contra', medio: 'la avioneta', medioDe: 'de la avioneta', fuerza: 'el viento', fuerzaDe: 'del viento', tranquilo: 'sin viento', xr: [120, 280], yr: [20, 60] },
  { who: 'un ciclista', ida: 'con el viento a favor', vuelta: 'con el viento en contra', medio: 'el ciclista', medioDe: 'del ciclista', fuerza: 'el viento', fuerzaDe: 'del viento', tranquilo: 'sin viento', xr: [14, 30], yr: [2, 6] },
];

function movimiento(rng: Rng, level: Level): Problem {
  const ctx = rng.pick(MOV);
  const round = level < 3;
  for (let i = 0; i < 800; i++) {
    const x0 = rng.int(ctx.xr[0], ctx.xr[1]);
    const y0 = rng.int(ctx.yr[0], ctx.yr[1]);
    const s1 = x0 + y0;
    const s2 = x0 - y0;
    let t1: number, t2: number;
    if (round) {
      const g = gcdInt(s1, s2);
      const m = rng.int(1, level === 1 ? 1 : 2);
      t1 = (s2 / g) * m;
      t2 = (s1 / g) * m;
      if (t1 < 2 || t2 > 9) continue;
    } else {
      t1 = rng.int(2, 6);
      t2 = rng.int(2, 6);
    }
    const d1 = s1 * t1;
    const d2 = s2 * t2;
    const e1 = eq2(1, 1, s1);
    const e2 = eq2(1, -1, s2);
    const horas = (n: number): string => plural(n, 'hora');
    const statement = round
      ? r`${cap(ctx.who)} recorre ${d1} km ${ctx.ida} en ${horas(t1)} y el viaje de regreso, ${ctx.vuelta}, le toma ${horas(t2)}. Si las rapideces son constantes, ¿cuál es la rapidez ${ctx.medioDe} ${ctx.tranquilo} y cuál la rapidez ${ctx.fuerzaDe}?`
      : r`${cap(ctx.who)} recorre ${d1} km ${ctx.ida} en ${horas(t1)} y ${d2} km ${ctx.vuelta} en ${horas(t2)}. Si las rapideces son constantes, ¿cuál es la rapidez ${ctx.medioDe} ${ctx.tranquilo} y cuál la rapidez ${ctx.fuerzaDe}?`;
    return build({
      variant: 'movimiento',
      statement,
      define: r`Sea $x$ la rapidez ${ctx.medioDe} ${ctx.tranquilo} y $y$ la rapidez ${ctx.fuerzaDe}, ambas en km/h.`,
      eq1: {
        text: r`Ecuación 1: ${ctx.ida}, la rapidez ${ctx.fuerzaDe} se suma a la rapidez ${ctx.medioDe}, así que avanza a $x + y$. Como distancia = rapidez · tiempo, $(x + y)\cdot ${t1} = ${d1}$; al dividir entre $${t1}$:`,
        math: r`\begin{aligned} (x + y)\cdot ${t1} &= ${d1} \\ x + y &= ${s1} \end{aligned}`,
        ask: { prompt: r`¿A cuántos km/h avanza ${ctx.ida}?`, answer: ans.num(s1, { unit: 'km/h' }) },
      },
      eq2: {
        text: r`Ecuación 2: ${ctx.vuelta}, la rapidez ${ctx.fuerzaDe} se resta, así que avanza a $x - y$. Entonces $(x - y)\cdot ${t2} = ${d2}$; al dividir entre $${t2}$:`,
        math: r`\begin{aligned} (x - y)\cdot ${t2} &= ${d2} \\ x - y &= ${s2} \end{aligned}`,
      },
      e1,
      e2,
      labels: [`Rapidez ${ctx.medioDe} ${ctx.tranquilo}`, `Rapidez ${ctx.fuerzaDe}`],
      units: ['km/h', 'km/h'],
      conclusion: r`${cap(ctx.medio)} va a $${x0}$ km/h ${ctx.tranquilo} y ${ctx.fuerza} va a $${y0}$ km/h. Comprobación: $(${x0} + ${y0})\cdot ${t1} = ${d1}$ y $(${x0} - ${y0})\cdot ${t2} = ${d2}$.`,
      hints: [MODEL_HINT, r`${cap(ctx.fuerza)} ayuda en un sentido y estorba en el otro: la rapidez resultante es $x + y$ en un sentido y $x - y$ en el otro. Recuerda que rapidez = distancia ÷ tiempo.`],
      seconds: 150,
    });
  }
  throw new Error('movimiento: no se pudo generar');
}

const cap = (s: string): string => s[0].toUpperCase() + s.slice(1);
function gcdInt(a: number, b: number): number {
  return b === 0 ? a : gcdInt(b, a % b);
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: relaciones entre números, medidas y edades                     */
/* -------------------------------------------------------------------------- */

function relaciones(rng: Rng, level: Level): Problem {
  const ctx = rng.pick(level === 1 ? ['numeros'] : ['numeros', 'rectangulo', 'edades']);
  if (ctx === 'numeros') return numeros(rng, level);
  if (ctx === 'rectangulo') return rectangulo(rng, level);
  return edades(rng, level);
}

function numeros(rng: Rng, level: Level): Problem {
  const lim = level === 1 ? 20 : 40;
  const x0 = rng.int(4, lim);
  let y0 = rng.int(2, lim);
  if (y0 === x0) y0 += 1;
  if (level === 1) {
    const [a, b] = x0 > y0 ? [x0, y0] : [y0, x0];
    return build({
      variant: 'relaciones',
      statement: r`La suma de dos números es ${a + b} y su diferencia es ${a - b}. ¿Cuáles son los números?`,
      define: r`Sea $x$ el número mayor y $y$ el número menor.`,
      eq1: { text: r`Ecuación 1: su suma es ${a + b}.`, math: `x + y = ${a + b}` },
      eq2: { text: r`Ecuación 2: la diferencia (mayor menos menor) es ${a - b}.`, math: `x - y = ${a - b}` },
      e1: eq2(1, 1, a + b),
      e2: eq2(1, -1, a - b),
      labels: ['Número mayor', 'Número menor'],
      units: [undefined, undefined],
      conclusion: r`Los números son $${a}$ y $${b}$. Comprobación: $${a} + ${b} = ${a + b}$ y $${a} - ${b} = ${a - b}$.`,
      hints: [MODEL_HINT, r`«Suma» y «diferencia» dan dos ecuaciones: una con $x + y$ y otra con $x - y$.`],
      seconds: 70,
    });
  }
  // Nivel 2 y 3: una relación de «veces» o combinaciones lineales.
  const k = rng.int(2, 4);
  const mayor = k * y0 + (level === 3 ? rng.int(1, 6) * rng.sign() : 0);
  if (mayor <= y0) return numeros(rng, level);
  const c = mayor - k * y0; // x = k y + c
  const S = mayor + y0;
  const veces = k === 2 ? 'el doble' : k === 3 ? 'el triple' : 'el cuádruple';
  const rel =
    c === 0
      ? r`El número mayor es ${veces} del menor.`
      : r`El número mayor es ${plural(Math.abs(c), 'unidad', 'unidades')} ${c > 0 ? 'más' : 'menos'} que ${veces} del menor.`;
  return build({
    variant: 'relaciones',
    statement: r`La suma de dos números es ${S}. ${rel} ¿Cuáles son los números?`,
    define: r`Sea $x$ el número mayor y $y$ el número menor.`,
    eq1: { text: r`Ecuación 1: la suma es ${S}.`, math: `x + y = ${S}` },
    eq2: {
      text: r`Ecuación 2: $x$ es ${veces} de $y$${c === 0 ? '' : c > 0 ? `, más ${c}` : `, menos ${-c}`}. Pasa todo lo que lleva letra al lado izquierdo.`,
      math: r`\begin{aligned} x &= ${fmt.terms([[k, 'y'], [c, '']])} \\ ${fmt.terms([[1, 'x'], [-k, 'y']])} &= ${c} \end{aligned}`,
      ask: { prompt: r`¿Qué coeficiente tiene $y$ en la ecuación 2 ya ordenada?`, answer: ans.num(-k) },
    },
    e1: eq2(1, 1, S),
    e2: eq2(1, -k, c),
    labels: ['Número mayor', 'Número menor'],
    units: [undefined, undefined],
    conclusion: r`Los números son $${mayor}$ y $${y0}$. Comprobación: $${mayor} + ${y0} = ${S}$ y $${mayor} = ${k}(${y0})${fmt.signed(c)}$.`,
    hints: [MODEL_HINT, r`«${veces} de $y$» se escribe $${k}y$. Después acomoda la ecuación con las dos letras a la izquierda.`],
    seconds: 130,
  });
}

function rectangulo(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 300; i++) {
    const w = rng.int(3, level === 2 ? 18 : 30); // ancho
    const k = rng.int(2, 3);
    const c = level === 2 ? 0 : rng.int(1, 8) * rng.sign();
    const l = k * w + c;
    if (l <= w || l <= 0) continue;
    const P = 2 * (l + w);
    const rel = c === 0 ? `${k === 2 ? 'el doble' : 'el triple'} del ancho` : c > 0 ? `${c} cm más que ${k === 2 ? 'el doble' : 'el triple'} del ancho` : `${-c} cm menos que ${k === 2 ? 'el doble' : 'el triple'} del ancho`;
    return build({
      variant: 'relaciones',
      statement: r`El perímetro de un rectángulo mide ${P} cm y su largo mide ${rel}. ¿Cuáles son sus dimensiones?`,
      define: r`Sea $x$ el largo y $y$ el ancho del rectángulo, en cm.`,
      eq1: {
        text: r`Ecuación 1: el perímetro es dos veces el largo más dos veces el ancho.`,
        math: r`\begin{aligned} 2x + 2y &= ${P} \\ x + y &= ${P / 2} \end{aligned}`,
        ask: { prompt: r`¿Cuánto vale $x + y$ (la mitad del perímetro)?`, answer: ans.num(P / 2) },
      },
      eq2: {
        text: r`Ecuación 2: el largo es ${rel}. Pasa $y$ al lado izquierdo.`,
        math: r`\begin{aligned} x &= ${fmt.terms([[k, 'y'], [c, '']])} \\ ${fmt.terms([[1, 'x'], [-k, 'y']])} &= ${c} \end{aligned}`,
      },
      e1: eq2(1, 1, P / 2),
      e2: eq2(1, -k, c),
      labels: ['Largo', 'Ancho'],
      units: ['cm', 'cm'],
      conclusion: r`El largo mide $${l}$ cm y el ancho $${w}$ cm. Comprobación: $2(${l}) + 2(${w}) = ${P}$ y $${l} = ${k}(${w})${fmt.signed(c)}$.`,
      hints: [MODEL_HINT, r`El perímetro de un rectángulo es $2x + 2y$ (dos largos y dos anchos); puedes dividir toda la ecuación entre $2$.`],
      seconds: 140,
    });
  }
  throw new Error('rectangulo: no se pudo generar');
}

function edades(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 400; i++) {
    const y0 = rng.int(6, 16); // hijo
    const x0 = y0 + rng.int(18, 32); // padre
    const n = rng.int(2, level === 2 ? 6 : 10);
    // Dentro de n años: x + n = k (y + n)  con k entero
    if ((x0 + n) % (y0 + n) !== 0) continue;
    const k = (x0 + n) / (y0 + n);
    if (k < 2 || k > 5) continue;
    const S = x0 + y0;
    const c = (k - 1) * n;
    return build({
      variant: 'relaciones',
      statement: r`La suma de las edades de un padre y su hijo es ${S} años. Dentro de ${n} años, la edad del padre será ${k === 2 ? 'el doble' : k === 3 ? 'el triple' : k === 4 ? 'el cuádruple' : 'cinco veces'} de la de su hijo. ¿Cuántos años tiene cada uno ahora?`,
      define: r`Sea $x$ la edad actual del padre y $y$ la edad actual del hijo.`,
      eq1: { text: r`Ecuación 1: la suma de las edades actuales es ${S}.`, math: `x + y = ${S}` },
      eq2: {
        text: r`Ecuación 2: dentro de ${n} años las edades serán $x + ${n}$ y $y + ${n}$, y la primera será ${k} veces la segunda. Distribuye y ordena las letras a la izquierda.`,
        math: r`\begin{aligned} x + ${n} &= ${k}(y + ${n}) \\ x + ${n} &= ${k}y + ${k * n} \\ ${fmt.terms([[1, 'x'], [-k, 'y']])} &= ${c} \end{aligned}`,
        ask: { prompt: r`¿Cuánto vale ${k}(${n})?`, answer: ans.num(k * n) },
      },
      e1: eq2(1, 1, S),
      e2: eq2(1, -k, c),
      labels: ['Edad actual del padre', 'Edad actual del hijo'],
      units: ['años', 'años'],
      conclusion: r`El padre tiene $${x0}$ años y su hijo $${y0}$. Comprobación: $${x0} + ${y0} = ${S}$ y dentro de ${n} años tendrán $${x0 + n}$ y $${y0 + n}$, y $${x0 + n} = ${k}(${y0 + n})$.`,
      hints: [MODEL_HINT, r`«Dentro de ${n} años» significa sumar ${n} a **cada** edad actual, no solo a una.`],
      seconds: 170,
    });
  }
  throw new Error('edades: no se pudo generar');
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'sistemas/problemas-sistemas',

  lesson: {
    intro: r`Cuando un problema pide **dos cantidades** y da **dos datos** que las relacionan, conviene traducirlo a un sistema de dos ecuaciones: una incógnita por cada cantidad desconocida y una ecuación por cada dato. Resolver el sistema es la parte mecánica; lo que más importa es el planteamiento. Con la práctica, reconocerás patrones que se repiten: totales, precios, porcentajes y rapideces.`,

    visual: {
      text: r`Un problema típico: en un cine se vendieron \azul{20 boletos} en total, unos de adulto ($\$8$) y otros de niño ($\$5$), y se recaudaron \rojo{$\$130$}. Cada dato es una recta:

$$\azul{x + y = 20} \qquad \rojo{8x + 5y = 130}$$

donde $x$ son los boletos de adulto y $y$ los de niño. La recta \azul{azul} reúne todas las combinaciones que suman 20 boletos; la \rojo{roja}, las que recaudan $\$130$. Solo el punto \verde{verde} cumple las dos condiciones: **10 boletos de adulto y 10 de niño**.

La tabla organiza el planteamiento: una fila por cada tipo, una columna por cada dato.`,
      figures: [
        {
          figure: graph({
            x: [0, 20],
            y: [0, 26],
            fns: [
              { expr: '20 - x', color: 'azul', label: r`x + y = 20` },
              { expr: '(130 - 8x)/5', color: 'rojo', label: r`8x + 5y = 130` },
            ],
            points: [{ x: 10, y: 10, color: 'verde', label: r`(10, 10)` }],
            xLabel: r`x`,
            yLabel: r`y`,
            alt: `Dos rectas, una azul de boletos totales y una roja de dinero recaudado, que se cruzan en el punto verde diez coma diez.`,
          }),
          caption: r`Cada dato del problema es una recta; la respuesta es el punto \verde{$(10, 10)$} donde se cruzan.`,
        },
        {
          figure: table({
            headers: [r`Tipo`, r`Cantidad`, r`Dinero que aporta`],
            rows: [
              [r`Adulto`, r`$\azul{x}$`, r`$\rojo{8x}$`],
              [r`Niño`, r`$\azul{y}$`, r`$\rojo{5y}$`],
              [r`**Total**`, r`$\azul{x + y = 20}$`, r`$\rojo{8x + 5y = 130}$`],
            ],
            alt: `Tabla de tres filas: boletos de adulto, de niño y el total, con la cantidad de boletos y el dinero que aporta cada tipo.`,
          }),
          caption: r`La columna \azul{«Cantidad»} da la primera ecuación y la columna \rojo{«Dinero»} da la segunda.`,
        },
      ],
    },

    auditory: {
      script:
        'Para resolver un problema con palabras usando un sistema, piensa como detective. Primero, pregúntate qué te piden: si te piden dos cantidades, necesitas dos incógnitas. Ponles nombre: equis para la primera, ye para la segunda, y escribe con palabras qué significa cada una. ' +
        'Segundo, busca los datos. Casi siempre hay un dato de cuántos, por ejemplo, el total de boletos, y un dato de cuánto valen, por ejemplo, el dinero recaudado. Cada dato se convierte en una ecuación. ' +
        'La ecuación de cuántos suele ser sencilla: equis más ye es igual al total. La ecuación de valor multiplica cada cantidad por su precio y suma. ' +
        'Tercero, resuelve el sistema por sustitución o por eliminación. ' +
        'Y cuarto, lo más olvidado: responde con una frase y comprueba en el problema original. Pregúntate si el resultado tiene sentido. No puede haber boletos negativos ni medio boleto.',
      mnemonic: 'Incógnitas, datos, ecuaciones, resolver, comprobar.',
      selfTalk: '¿Cuáles son las dos cantidades que busca el problema y cuáles son los dos datos que dan una ecuación cada uno?',
    },

    reading: {
      text: r`**Idea.** Un problema con dos cantidades desconocidas se modela con un sistema lineal $2 \times 2$: se asigna una incógnita a cada cantidad y se traduce cada dato del enunciado a una ecuación.

**Procedimiento.**

1. **Define las incógnitas** con una frase: «sea $x$ = …, $y$ = …», incluyendo unidades.
2. **Traduce cada dato a una ecuación.** Patrones frecuentes:
   - Total de objetos: $x + y = N$.
   - Valor: precio por cantidad, sumado: $p_1 x + p_2 y = V$.
   - Porcentajes: $r_1 x + r_2 y = $ total, con $r$ en forma decimal (o multiplicando por $100$).
   - Movimiento: distancia $=$ rapidez $\times$ tiempo; con corriente o viento, las rapideces se suman $(x + y)$ o se restan $(x - y)$.
3. **Resuelve** el sistema por sustitución o eliminación.
4. **Responde** con una frase y unidades.
5. **Comprueba** en el enunciado, no solo en tus ecuaciones.

**Notas.**

- Escribe qué representa cada incógnita antes de plantear: es el error más común no hacerlo.
- Las respuestas deben tener sentido en el contexto (cantidades no negativas, enteros si cuentan objetos).
- Si manejas decimales o porcentajes, multiplicar la ecuación completa por $10$ o $100$ evita errores y da coeficientes enteros.
- Las unidades de todos los términos de una ecuación deben ser las mismas.`,
      terms: [
        { term: 'Incógnita', def: r`Cantidad desconocida a la que se asigna una letra.` },
        { term: 'Modelo', def: r`Conjunto de ecuaciones que traduce las condiciones de un problema.` },
        { term: 'Tasa de interés', def: r`Porcentaje del dinero invertido que se recibe como interés por periodo; en las ecuaciones se usa como decimal.` },
      ],
    },

    kinesthetic: {
      activity: r`Tienes 20 boletos de cine para repartir entre adultos ($\$8$ cada uno) y niños ($\$5$ cada uno). Mueve el deslizador $a$ (boletos de adulto): el punto \verde{verde} recorre la recta de los 20 boletos y la lectura te dice cuánto dinero se recauda. **Predice** antes de mover: si cada adulto aporta $\$3$ más que un niño, ¿cuánto sube el ingreso por cada boleto de adulto extra? Ahora busca el valor de $a$ que recaude exactamente $\$130$. ¿Coincide con el punto donde se cruzan las rectas? Después cambia mentalmente $\$130$ por otro total y piensa cómo cambiaría la recta roja.`,
      explore: {
        params: [{ name: 'a', label: 'a', min: 0, max: 20, step: 1, value: 4 }],
        graph: graph({
          x: [0, 20],
          y: [0, 26],
          fns: [
            { expr: '20 - x', color: 'azul' },
            { expr: '(130 - 8x)/5', color: 'rojo' },
          ],
          points: [{ x: 'a', y: '20 - a', color: 'verde' }],
          alt: `Dos rectas, una azul de total de boletos y una roja de dinero recaudado igual a ciento treinta, y un punto verde que se mueve sobre la recta azul según el deslizador.`,
        }),
        readouts: [
          { label: r`Boletos de niño ($20 - a$)`, expr: '20 - a', decimals: 0 },
          { label: r`Dinero recaudado con $a$ boletos de adulto`, expr: '8*a + 5*(20 - a)', decimals: 0 },
        ],
        prompt: r`El punto \verde{verde} siempre suma 20 boletos. Busca la $a$ para la que el dinero recaudado sea $130$: ahí el punto toca la recta \rojo{roja}.`,
      },
    },

    formulas: [
      r`\begin{cases} x + y = N \\ p_1 x + p_2 y = V \end{cases}`,
      r`\text{interés} = \text{tasa (decimal)} \times \text{capital}`,
      r`\text{distancia} = \text{rapidez} \times \text{tiempo}`,
    ],

    mistakes: [
      {
        wrong: r`«El total es 130 pesos: $x + y = 130$.»`,
        right: r`$x + y = 20$ (boletos) y $8x + 5y = 130$ (pesos)`,
        why: r`Mezclaste unidades: $x + y$ cuenta boletos, no dinero. Antes de escribir una ecuación pregunta qué cuenta cada término y verifica que todos los términos tengan la misma unidad.`,
      },
      {
        wrong: r`«5 % de interés: $5x$.»`,
        right: r`$0.05x$ (o multiplica toda la ecuación por $100$)`,
        why: r`Un porcentaje se usa como decimal ($5\,\% = 0.05$). Si usas $5x$ también debes multiplicar por $100$ el otro lado de la ecuación.`,
      },
      {
        wrong: r`«Con la corriente a favor la rapidez es $x$ y en contra $y$.»`,
        right: r`A favor: $x + y$; en contra: $x - y$ (con $x$ la rapidez del bote y $y$ la de la corriente).`,
        why: r`$x$ y $y$ son rapideces de dos cosas distintas (bote y corriente); la rapidez que se observa en cada sentido es una **combinación** de ambas: se suman o se restan.`,
      },
    ],

    realWorld: r`Cada vez que pasas por caja con dos tipos de producto, que mezclas ingredientes o que comparas dos inversiones estás frente a un sistema: dos cantidades desconocidas y dos datos que las ligan.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'porcentajes':
        return porcentajes(rng, level);
      case 'movimiento':
        return movimiento(rng, level);
      case 'relaciones':
        return relaciones(rng, level);
      default:
        return cantidadesYValor(rng, level);
    }
  },
});

