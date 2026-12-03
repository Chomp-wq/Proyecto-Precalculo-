/**
 * Valor esperado de un juego o experimento: E(X) = Σ x·P(X = x).
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, plural } from '@/content/kit';
import type { Level, Problem, Rng, SimpleAnswer, SolutionStep } from '@/core/types';

const VARIANTS = ['tabla', 'juego', 'precio', 'comparar'] as const;
type Variant = (typeof VARIANTS)[number];

const frac = (n: number, d = 1): Frac => Frac.of(n, d);
const T = (f: Frac): string => fmt.num(f);
const X = (f: Frac): string => `(${f.toExpr()})`;
/** Número como decimal o entero para mostrar. */
const D = (f: Frac): string => fmt.num(f.toNumber());
const SINGULAR: Record<string, string> = { pesos: 'peso', pedidos: 'pedido', puntos: 'punto' };
/** Unidad en singular si |f| = 1 (evita «1 pesos»). */
const uw = (unit: string, f: Frac): string => (f.abs().equals(1) ? SINGULAR[unit] ?? unit : unit);
const pesosOf = (v: number): string => (Math.abs(v) === 1 ? 'peso' : 'pesos');

/** ¿El racional tiene expansión decimal finita? */
const terminating = (f: Frac): boolean => {
  let d = f.d;
  while (d % 2 === 0) d /= 2;
  while (d % 5 === 0) d /= 5;
  return d === 1;
};
/** Respuesta numérica: decimal si es finito; si no, fracción simplificada. */
const numAns = (f: Frac, unit?: string): SimpleAnswer =>
  terminating(f)
    ? ans.num(f.isInt() ? f.n : f.toNumber(), unit ? { unit: uw(unit, f) } : {})
    : ans.frac(f.n, f.d, unit ? { unit: uw(unit, f) } : {});
const fracAns = (f: Frac): SimpleAnswer => ans.frac(f.n, f.d);
const sum = (xs: Frac[]): Frac => xs.reduce((a, b) => a.add(b), frac(0));

interface Out {
  label: string;
  p: Frac;
  v: number;
}

/** Suma de términos en LaTeX con signos limpios: `1.5 - 2 + 0.3`. */
function termsTex(terms: Frac[]): string {
  const show = (t: Frac): string => (terminating(t) ? D(t) : T(t));
  return terms.map((t, i) => (i === 0 ? show(t) : terminating(t) ? fmt.signed(t.toNumber()) : fmt.signed(t))).join(' ');
}

/** `v · p` en LaTeX, con paréntesis si v < 0. */
const prodTex = (v: number, p: Frac): string => `${fmt.paren(v)} \\cdot ${T(p)}`;

/** Expresión numérica del motor de Σ v·p (para oráculos). */
const sumExpr = (outs: Out[]): string => outs.map((o) => `(${o.v})*${X(o.p)}`).join(' + ');

const expectedOf = (outs: Out[]): Frac => sum(outs.map((o) => o.p.mul(o.v)));

/** Compone D en `m` partes positivas. */
function composition(rng: Rng, total: number, m: number): number[] {
  const cuts = rng.distinctInts(m - 1, 1, total - 1).sort((a, b) => a - b);
  const parts: number[] = [];
  let prev = 0;
  for (const c of [...cuts, total]) {
    parts.push(c - prev);
    prev = c;
  }
  return parts;
}

const moneyText = (v: number): string => (v > 0 ? `ganas $${v}$ ${pesosOf(v)}` : `pierdes $${-v}$ ${pesosOf(v)}`);

/** Pasos comunes: fórmula, productos y suma. `unitWord` para la interpretación. */
function expectationSteps(outs: Out[], interpretation: string): SolutionStep[] {
  const E = expectedOf(outs);
  const terms = outs.map((o) => o.p.mul(o.v));
  // El producto más «interesante» para preguntar: el de mayor |v| con probabilidad no entera.
  const askIdx = outs.reduce((best, o, i) => (Math.abs(o.v) > Math.abs(outs[best].v) ? i : best), 0);
  return [
    step(
      r`El valor esperado es un promedio **ponderado**: multiplica cada resultado por su probabilidad y suma todo.`,
      r`E(X) = ${outs.map((o) => prodTex(o.v, o.p)).join(' + ')}`,
    ),
    step(
      r`Calcula cada producto.`,
      r`E(X) = ${termsTex(terms)}`,
      {
        prompt: r`¿Cuánto vale $${prodTex(outs[askIdx].v, outs[askIdx].p)}$?${terminating(terms[askIdx]) ? '' : ' Escribe la respuesta como fracción simplificada.'}`,
        answer: numAns(terms[askIdx]),
      },
    ),
    step(r`Suma los términos. ${interpretation}`, r`E(X) = ${D(E)}`),
  ];
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: distribución en una tabla                                      */
/* -------------------------------------------------------------------------- */

interface TablaCtx {
  intro: string;
  unit: string;
  interp: (e: string, u: string) => string;
  /** Valores consecutivos desde 0 (conteos). */
  counts?: boolean;
}

const TABLA_CTX: TablaCtx[] = [
  {
    intro: 'Un juego de feria da una ganancia neta $X$ (en pesos) con la distribución de la tabla; un valor negativo es una pérdida.',
    unit: 'pesos',
    interp: (e, u) => `En promedio, a la larga, cada partida deja una ganancia de $${e}$ ${u}.`,
  },
  {
    intro: 'El número $X$ de pedidos que recibe un taller en un día cualquiera tiene la distribución de la tabla.',
    unit: 'pedidos',
    counts: true,
    interp: (e, u) => `En promedio, el taller recibe $${e}$ ${u} por día (no tiene que ser un número entero).`,
  },
  {
    intro: 'En un concurso, el número de puntos $X$ que obtiene una persona participante tiene la distribución de la tabla; los puntos negativos son penalizaciones.',
    unit: 'puntos',
    interp: (e, u) => `En promedio, cada participante obtiene $${e}$ ${u}.`,
  },
];

function genDist(rng: Rng, level: Level, counts: boolean): { vals: number[]; cnt: number[]; D: number } {
  const m = level === 1 ? 3 : level === 2 ? 4 : rng.pick([4, 5]);
  const Dn = rng.pick(level === 1 ? [4, 5, 10] : level === 2 ? [8, 10, 20] : [10, 20]);
  for (let i = 0; i < 200; i++) {
    const cnt = composition(rng, Dn, m);
    const vals = counts
      ? Array.from({ length: m }, (_, j) => j)
      : rng.distinctInts(m, level === 1 ? 1 : level === 2 ? -10 : -20, level === 1 ? 12 : level === 2 ? 20 : 40).sort((a, b) => a - b);
    const E = sum(vals.map((v, j) => frac(cnt[j], Dn).mul(v)));
    if (E.isZero()) continue;
    if (Math.abs(E.toNumber()) > 30) continue;
    if (!counts && level >= 2 && vals[0] >= 0 && level === 3) continue; // con alguna pérdida
    return { vals, cnt, D: Dn };
  }
  return { vals: [1, 2, 3], cnt: [1, 1, 2], D: 4 };
}

function tabla(rng: Rng, level: Level): Problem {
  const ctx = rng.pick(TABLA_CTX);
  const { vals, cnt, D: Dn } = genDist(rng, level, ctx.counts === true);
  const outs: Out[] = vals.map((v, j) => ({ label: `${v}`, p: frac(cnt[j], Dn), v }));
  const E = expectedOf(outs);
  const hide = level === 3 ? rng.int(0, outs.length - 1) : -1;
  const fig = table({
    headers: [r`$x$`, ...outs.map((o) => `$${o.v}$`)],
    rows: [[r`$P(X = x)$`, ...outs.map((o, j) => (j === hide ? r`$a$` : `$${T(o.p)}$`))]],
    alt: `Tabla con los valores de X: ${outs.map((o) => o.v).join(', ')} y sus probabilidades${hide >= 0 ? ', una de ellas desconocida y marcada con la letra a' : ''}.`,
  });

  const steps: SolutionStep[] = [];
  const unit = ctx.unit;
  if (hide >= 0) {
    const others = outs.filter((_, j) => j !== hide).map((o) => o.p);
    steps.push(
      step(
        r`Las probabilidades de todos los resultados suman $1$, así que la que falta es lo que le falta a las demás para llegar a $1$.`,
        r`a = 1 - \left(${others.map((q) => T(q)).join(' + ')}\right) = 1 - ${T(sum(others))} = ${T(outs[hide].p)}`,
        { prompt: r`¿Cuánto vale la suma de las otras probabilidades?`, answer: fracAns(sum(others)) },
      ),
    );
  }
  steps.push(...expectationSteps(outs, ctx.interp(D(E), uw(ctx.unit, E))));

  const eAnswer = numAns(E, unit);
  return {
    variant: 'tabla',
    statement:
      hide >= 0
        ? r`${ctx.intro} La probabilidad marcada con $a$ no se conoce. Halla $a$ y calcula el valor esperado $E(X)$. Escribe $a$ como fracción simplificada y $E(X)$ como entero o decimal.`
        : r`${ctx.intro} Calcula el valor esperado $E(X)$. Escribe la respuesta como entero o decimal.`,
    figure: fig,
    answer: hide >= 0 ? ans.multi([[r`$a =$`, fracAns(outs[hide].p)], [r`$E(X) =$`, eAnswer]]) : eAnswer,
    oracle:
      hide >= 0
        ? [
            { kind: 'value', expr: `1 - (${outs.filter((_, j) => j !== hide).map((o) => X(o.p)).join(' + ')})`, part: 0 },
            { kind: 'value', expr: sumExpr(outs), part: 1 },
          ]
        : { kind: 'value', expr: sumExpr(outs) },
    seconds: level === 1 ? 70 : level === 2 ? 110 : 160,
    hints: [
      r`Multiplica cada valor de $X$ por su probabilidad y suma los productos: $E(X) = \sum x \cdot P(X = x)$.`,
      hide >= 0
        ? r`Primero halla $a$: todas las probabilidades de la tabla suman $1$.`
        : r`No promedies los valores sin más: los resultados no son igualmente probables, así que cada uno pesa según su probabilidad.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Dispositivos aleatorios (dado, ruleta, monedas, baraja)                    */
/* -------------------------------------------------------------------------- */

type Device = 'dado' | 'ruleta' | 'monedas' | 'baraja';

interface Group {
  label: string;
  n: number;
}
interface Setup {
  text: string;
  N: number;
  groups: Group[];
  /** Nota que explica cómo se cuentan los casos. */
  note: string;
}

const DADO_PARTS: Group[][] = [
  [{ label: 'sale 6', n: 1 }, { label: 'sale 4 o 5', n: 2 }, { label: 'sale 1, 2 o 3', n: 3 }],
  [{ label: 'sale 1', n: 1 }, { label: 'sale 2 o 3', n: 2 }, { label: 'sale 4, 5 o 6', n: 3 }],
  [{ label: 'sale 5', n: 1 }, { label: 'sale 1 o 3', n: 2 }, { label: 'sale un número par', n: 3 }],
  [{ label: 'sale 1', n: 1 }, { label: 'sale 4 o 6', n: 2 }, { label: 'sale 2, 3 o 5', n: 3 }],
];
const COLORS: [string, string][] = [
  ['rojo', 'rojos'],
  ['verde', 'verdes'],
  ['azul', 'azules'],
  ['amarillo', 'amarillos'],
];

function makeSetup(rng: Rng, device: Device, level: Level): Setup {
  switch (device) {
    case 'dado':
      return {
        text: 'Se lanza un dado justo de seis caras.',
        N: 6,
        groups: rng.pick(DADO_PARTS),
        note: 'El dado tiene 6 caras igualmente probables; cuenta cuántas cumplen cada condición.',
      };
    case 'monedas':
      return {
        text: 'Se lanzan dos monedas justas.',
        N: 4,
        groups: [
          { label: 'salen 2 caras', n: 1 },
          { label: 'sale exactamente 1 cara', n: 2 },
          { label: 'no sale ninguna cara', n: 1 },
        ],
        note: 'Los 4 resultados CC, CS, SC y SS son igualmente probables: 2 caras ocurre en 1 de ellos, exactamente 1 cara en 2 de ellos y ninguna cara en 1.',
      };
    case 'baraja':
      return {
        text: 'Se saca una carta al azar de una baraja de 52 cartas (hay 4 ases y 12 figuras: J, Q y K).',
        N: 52,
        groups: [
          { label: 'es un as', n: 4 },
          { label: 'es una figura', n: 12 },
          { label: 'es cualquier otra carta', n: 36 },
        ],
        note: 'La baraja tiene 52 cartas igualmente probables: 4 ases, 12 figuras y 36 cartas restantes.',
      };
    default: {
      const N = rng.pick([8, 10]);
      const m = level === 1 ? 2 : 3;
      const counts = composition(rng, N, m);
      const colors = rng.pickN(COLORS, m);
      const desc = fmt.list(counts.map((c, i) => `${c} ${c === 1 ? colors[i][0] : colors[i][1]}`));
      return {
        text: `Una ruleta tiene ${N} sectores iguales: ${desc}. Se gira una vez.`,
        N,
        groups: counts.map((c, i) => ({ label: `cae en ${colors[i][0]}`, n: c })),
        note: `La ruleta tiene ${N} sectores igualmente probables; cuenta cuántos hay de cada color.`,
      };
    }
  }
}

/** `n/N` y su forma reducida si es distinta. */
const probEq = (n: number, N: number): string =>
  `\\frac{${n}}{${N}}${frac(n, N).d === N ? '' : ` = ${T(frac(n, N))}`}`;

/** Línea `P(etiqueta) = n/N = reducida`. */
function probLine(g: Group, N: number): string {
  const p = frac(g.n, N);
  return `P(\\text{${g.label}}) = \\frac{${g.n}}{${N}}${p.d === N ? '' : ` = ${T(p)}`}`;
}

/** Asigna ganancias a los grupos buscando E «amable». */
function assignValues(
  rng: Rng,
  setup: Setup,
  opts: { lo: number; hi: number; mustLose: boolean; allowZero: boolean; maxD: number; maxAbsE: number },
): number[] {
  for (let i = 0; i < 2000; i++) {
    const vals = setup.groups.map(() => rng.int(opts.lo, opts.hi));
    if (!opts.allowZero && vals.some((v) => v === 0)) continue;
    if (new Set(vals).size < vals.length) continue;
    if (opts.mustLose && !vals.some((v) => v < 0)) continue;
    const E = sum(vals.map((v, j) => frac(setup.groups[j].n, setup.N).mul(v)));
    if (E.isZero() || E.d > opts.maxD || Math.abs(E.toNumber()) > opts.maxAbsE) continue;
    return vals;
  }
  // Respaldo seguro: todo valor igual a un múltiplo del total da E entero.
  return setup.groups.map((_, j) => (j === 0 ? setup.N : -Math.floor(setup.N / 4)));
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: juego (hay que calcular las probabilidades)                    */
/* -------------------------------------------------------------------------- */

function juego(rng: Rng, level: Level): Problem {
  const device: Device = level === 1 ? rng.pick(['monedas', 'ruleta']) : level === 2 ? rng.pick(['dado', 'ruleta', 'monedas']) : rng.pick(['dado', 'ruleta', 'monedas', 'baraja']);
  const setup = makeSetup(rng, device, level);
  const vals = assignValues(rng, setup, {
    lo: level === 1 ? -8 : level === 2 ? -12 : -20,
    hi: level === 1 ? 15 : level === 2 ? 30 : 60,
    mustLose: true,
    allowZero: false,
    maxD: device === 'baraja' ? 1 : 2,
    maxAbsE: 15,
  });
  const outs: Out[] = setup.groups.map((g, j) => ({ label: g.label, p: frac(g.n, setup.N), v: vals[j] }));
  const E = expectedOf(outs);
  const rules = outs.map((o) => `- Si ${o.label}, ${moneyText(o.v)}.`).join('\n');
  return {
    variant: 'juego',
    statement: r`${setup.text} Las reglas son:

${rules}

¿Cuál es la ganancia esperada por partida? Un resultado negativo significa una pérdida promedio. Escribe la respuesta como entero o decimal.`,
    answer: numAns(E, 'pesos'),
    oracle: { kind: 'value', expr: sumExpr(outs) },
    seconds: level === 1 ? 80 : level === 2 ? 120 : 160,
    calc: level === 3,
    hints: [
      r`Primero calcula la probabilidad de cada resultado (casos favorables entre casos posibles) y comprueba que sumen $1$.`,
      r`Después multiplica la ganancia de cada resultado por su probabilidad (una pérdida cuenta como ganancia negativa) y suma.`,
    ],
    solution: [
      step(
        r`${setup.note} La probabilidad de cada resultado es (casos favorables) entre (casos posibles).`,
        `\\begin{aligned}${outs.map((o, j) => probLine(setup.groups[j], setup.N)).join(' \\\\ ')}\\end{aligned}`,
        { prompt: r`¿Cuántos casos favorables tiene «${setup.groups[0].label}»?`, answer: ans.num(setup.groups[0].n) },
      ),
      step(
        r`Llama $X$ a la ganancia (negativa si pierdes): $X$ vale ${fmt.list(vals.map((v) => `$${v}$`))} según el resultado. Las probabilidades suman $1$.`,
        r`${outs.map((o) => T(o.p)).join(' + ')} = ${T(sum(outs.map((o) => o.p)))}`,
      ),
      ...expectationSteps(outs, r`En promedio, a la larga, cada partida ${E.toNumber() > 0 ? 'te deja una ganancia' : 'te deja una pérdida'} de $${D(E.abs())}$ ${pesosOf(E.abs().toNumber())}.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: precio de participación / juego justo / rifa                   */
/* -------------------------------------------------------------------------- */

const SIMPLE_EVENTS = [
  { setup: 'Se lanza un dado justo de seis caras.', cond: 'sale 6', p: frac(1, 6) },
  { setup: 'Se lanza un dado justo de seis caras.', cond: 'sale un número mayor que 4', p: frac(1, 3) },
  { setup: 'Se lanza una moneda justa.', cond: 'sale cara', p: frac(1, 2) },
  { setup: 'Se saca una carta de una baraja de 52 cartas.', cond: 'la carta es de corazones', p: frac(1, 4) },
  { setup: 'Se gira una ruleta con cinco sectores iguales, uno de ellos premiado.', cond: 'cae en el sector premiado', p: frac(1, 5) },
];

function precio(rng: Rng, level: Level): Problem {
  if (level === 1) return precioNeto(rng);
  if (level === 2) return precioJusto(rng);
  return rifa(rng);
}

function precioNeto(rng: Rng): Problem {
  const ev = rng.pick(SIMPLE_EVENTS);
  const m = rng.int(2, 8);
  const prize = ev.p.d * m;
  const Ep = frac(prize).mul(ev.p); // = m · numerador de p
  let cost = 1;
  for (let i = 0; i < 50; i++) {
    cost = rng.int(2, 14);
    if (cost !== Ep.n && Math.abs(Ep.n - cost) <= 8) break;
  }
  const net = Ep.sub(cost);
  const q = frac(1).sub(ev.p);
  return {
    variant: 'precio',
    statement: r`Pagas $${cost}$ pesos por participar en este juego. ${ev.setup} Si ${ev.cond}, recibes un premio de $${prize}$ pesos; en caso contrario, no recibes nada. ¿Cuál es tu ganancia neta esperada por partida (premio menos lo que pagaste)? Un resultado negativo es una pérdida promedio. Escribe un entero o un decimal.`,
    answer: numAns(net, 'pesos'),
    oracle: { kind: 'value', expr: `${prize}*${X(ev.p)} - ${cost}` },
    seconds: 80,
    hints: [
      r`El premio esperado es (premio) × (probabilidad de ganarlo). Después resta lo que pagaste por jugar.`,
      r`Otra forma: con probabilidad $${T(ev.p)}$ tu ganancia neta es $${prize} - ${cost}$ y con probabilidad $${T(q)}$ es $-${cost}$.`,
    ],
    solution: [
      step(
        r`Calcula la probabilidad de ganar el premio.`,
        r`P(\text{${ev.cond}}) = ${T(ev.p)}`,
      ),
      step(
        r`El premio esperado es el premio multiplicado por esa probabilidad (en el otro caso recibes $0$, que no aporta nada).`,
        r`E(\text{premio}) = ${prize} \cdot ${T(ev.p)} + 0 \cdot ${T(q)} = ${T(Ep)}`,
        { prompt: r`¿Cuánto vale el premio esperado?`, answer: numAns(Ep) },
      ),
      step(
        r`La ganancia neta es el premio menos el costo, así que su valor esperado es el premio esperado menos el costo.`,
        r`E(\text{neta}) = ${T(Ep)} - ${cost} = ${D(net)}`,
      ),
      step(r`En promedio, cada partida ${net.toNumber() > 0 ? 'te deja' : 'te cuesta'} $${D(net.abs())}$ ${pesosOf(net.abs().toNumber())}.`),
    ],
  };
}

function precioJusto(rng: Rng): Problem {
  const device: Device = rng.pick(['dado', 'ruleta']);
  const setup = makeSetup(rng, device, 2);
  const vals = assignValues(rng, setup, { lo: 0, hi: 40, mustLose: false, allowZero: true, maxD: 2, maxAbsE: 30 });
  // El premio nunca debe ser 0 en todos los resultados ni el precio justo trivial.
  const outs: Out[] = setup.groups.map((g, j) => ({ label: g.label, p: frac(g.n, setup.N), v: vals[j] }));
  const E = expectedOf(outs);
  const rules = outs.map((o) => `- Si ${o.label}, ${o.v === 0 ? 'no recibes nada' : `recibes $${o.v}$ ${pesosOf(o.v)}`}.`).join('\n');
  return {
    variant: 'precio',
    statement: r`En un juego, ${setup.text.charAt(0).toLowerCase()}${setup.text.slice(1)} Los premios son:

${rules}

Un juego es **justo** cuando la ganancia neta esperada de quien juega es $0$. ¿Cuánto debería costar participar para que el juego sea justo? Escribe la respuesta como entero o decimal.`,
    answer: numAns(E, 'pesos'),
    oracle: { kind: 'value', expr: sumExpr(outs) },
    seconds: 110,
    hints: [
      r`Si pagas $c$ pesos, tu ganancia neta esperada es (premio esperado) $- \; c$. Para que sea $0$, ¿cuánto debe valer $c$?`,
      r`Calcula el premio esperado: multiplica cada premio por su probabilidad y suma.`,
    ],
    solution: [
      step(
        r`${setup.note} Calcula la probabilidad de cada resultado.`,
        `\\begin{aligned}${outs.map((o, j) => probLine(setup.groups[j], setup.N)).join(' \\\\ ')}\\end{aligned}`,
      ),
      step(
        r`Si el costo es $c$, la ganancia neta esperada es $E(\text{premio}) - c$. El juego es justo cuando eso vale $0$, es decir, cuando $c = E(\text{premio})$.`,
        r`E(\text{premio}) - c = 0 \;\Longrightarrow\; c = E(\text{premio})`,
      ),
      ...expectationSteps(outs, r`Ese es el premio esperado, y por tanto el precio justo: **$${D(E)}$ ${pesosOf(E.toNumber())}**.`),
    ],
  };
}

function rifa(rng: Rng): Problem {
  const N = rng.pick([100, 200, 250, 500]);
  const [a1, a2] = [rng.pick([1, 2]), rng.pick([3, 4, 5, 10])];
  const [v1, v2] = [rng.pick([500, 1000, 1500, 2000]), rng.pick([50, 100, 150, 200])];
  const Ep = frac(a1 * v1 + a2 * v2, N);
  const loses = rng.bool();
  let cost = 10;
  for (let i = 0; i < 100; i++) {
    cost = loses ? Math.ceil(Ep.toNumber()) + rng.int(1, 6) : Math.floor(Ep.toNumber()) - rng.int(1, 6);
    if (cost >= 2) break;
  }
  if (cost < 2) cost = Math.ceil(Ep.toNumber()) + 3;
  const net = Ep.sub(cost);
  const netNeg = net.toNumber() < 0;
  const p1 = frac(a1, N), p2 = frac(a2, N);
  const p0 = frac(1).sub(p1).sub(p2);
  const claim = r`En promedio, cada boleto que compras te deja una pérdida.`;
  return {
    variant: 'precio',
    statement: r`Una escuela vende $${N}$ boletos de rifa a $${cost}$ pesos cada uno. Hay ${plural(a1, 'premio')} de $${v1}$ pesos y ${plural(a2, 'premio')} de $${v2}$ pesos; los demás boletos no ganan nada. Compras un boleto. Calcula tu ganancia neta esperada (premio menos el precio del boleto) y decide si la afirmación es verdadera o falsa. Escribe la ganancia como entero o decimal.

Afirmación: «${claim}»`,
    answer: ans.multi([
      [r`Ganancia neta esperada`, numAns(net, 'pesos')],
      [r`La afirmación es:`, ans.trueFalse(netNeg)],
    ]),
    oracle: { kind: 'value', expr: `${a1}/${N}*${v1} + ${a2}/${N}*${v2} - ${cost}`, part: 0 },
    seconds: 150,
    calc: true,
    hints: [
      r`La probabilidad de cada premio es (boletos con ese premio) entre $${N}$. El premio esperado es la suma de (premio × probabilidad).`,
      r`La ganancia neta esperada es el premio esperado menos $${cost}$. Si es negativa, en promedio pierdes dinero.`,
    ],
    solution: [
      step(
        r`Calcula la probabilidad de cada resultado con tu boleto: los premios ganadores y el caso sin premio (que recibe $0$).`,
        r`P(${v1}) = ${probEq(a1, N)}, \quad P(${v2}) = ${probEq(a2, N)}, \quad P(0) = ${T(p0)}`,
      ),
      step(
        r`El premio esperado es la suma de cada premio por su probabilidad.`,
        r`E(\text{premio}) = ${v1} \cdot ${T(p1)} + ${v2} \cdot ${T(p2)} + 0 \cdot ${T(p0)} = ${D(frac(a1 * v1, N))} + ${D(frac(a2 * v2, N))} = ${D(Ep)}`,
        { prompt: r`¿Cuánto vale $${v1} \cdot ${T(p1)}$?`, answer: numAns(frac(a1 * v1, N)) },
      ),
      step(
        r`Resta el precio del boleto: la ganancia neta esperada es el premio esperado menos el costo.`,
        r`E(\text{neta}) = ${D(Ep)} - ${cost} = ${D(net)}`,
      ),
      step(
        netNeg
          ? r`El resultado es negativo: en promedio pierdes $${D(net.abs())}$ ${pesosOf(net.abs().toNumber())} por boleto, así que la afirmación es **verdadera**.`
          : r`El resultado es positivo: en promedio ganas $${D(net)}$ ${pesosOf(net.toNumber())} por boleto, así que la afirmación es **falsa**.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: comparar dos juegos                                            */
/* -------------------------------------------------------------------------- */

function comparar(rng: Rng, level: Level): Problem {
  const lo = level === 2 ? -10 : -20;
  const hi = level === 2 ? 20 : 40;
  let A: Out[] = [], B: Out[] = [];
  let EA = frac(0), EB = frac(0);
  for (let i = 0; i < 500; i++) {
    const mk = (): Out[] => {
      const Dn = rng.pick([4, 5, 10]);
      const cnt = composition(rng, Dn, 3);
      const vals = rng.distinctInts(3, lo, hi).sort((a, b) => a - b);
      return vals.map((v, j) => ({ label: `${v}`, p: frac(cnt[j], Dn), v }));
    };
    A = mk();
    B = mk();
    EA = expectedOf(A);
    EB = expectedOf(B);
    if (EA.equals(EB) || Math.abs(EA.sub(EB).toNumber()) < 0.5) continue;
    if (Math.abs(EA.toNumber()) > 25 || Math.abs(EB.toNumber()) > 25) continue;
    if (level === 3) {
      // Trampa: el juego con el premio más grande NO es el de mayor valor esperado.
      const bestE = EA.cmp(EB) > 0 ? 'A' : 'B';
      const bestTop = A[2].v > B[2].v ? 'A' : A[2].v < B[2].v ? 'B' : '=';
      if (bestTop === '=' || bestTop === bestE) continue;
    }
    break;
  }
  const better = EA.cmp(EB) > 0 ? 0 : 1;
  const row = (outs: Out[], kind: 'v' | 'p'): string[] => outs.map((o) => (kind === 'v' ? `$${o.v}$` : `$${T(o.p)}$`));
  const fig = table({
    headers: ['', 'Resultado 1', 'Resultado 2', 'Resultado 3'],
    rows: [
      ['Juego A: ganancia', ...row(A, 'v')],
      ['Juego A: probabilidad', ...row(A, 'p')],
      ['Juego B: ganancia', ...row(B, 'v')],
      ['Juego B: probabilidad', ...row(B, 'p')],
    ],
    alt: `Tabla con dos juegos. Juego A: ganancias ${A.map((o) => o.v).join(', ')} con sus probabilidades. Juego B: ganancias ${B.map((o) => o.v).join(', ')} con sus probabilidades.`,
  });
  const eq = (name: string, outs: Out[], E: Frac): string =>
    r`E(${name}) = ${outs.map((o) => prodTex(o.v, o.p)).join(' + ')} = ${termsTex(outs.map((o) => o.p.mul(o.v)))} = ${D(E)}`;
  return {
    variant: 'comparar',
    statement: r`En una feria hay dos juegos. La tabla da la ganancia neta de cada resultado (en pesos; un valor negativo es una pérdida) y su probabilidad. Calcula el valor esperado de cada juego (entero o decimal) y decide cuál conviene más jugar a largo plazo.`,
    figure: fig,
    answer: ans.multi([
      [r`$E(A) =$`, numAns(EA, 'pesos')],
      [r`$E(B) =$`, numAns(EB, 'pesos')],
      [r`Conviene más:`, ans.choice(['El juego A', 'El juego B', 'Es indiferente: tienen el mismo valor esperado'], better)],
    ]),
    oracle: [
      { kind: 'value', expr: sumExpr(A), part: 0 },
      { kind: 'value', expr: sumExpr(B), part: 1 },
    ],
    seconds: 150,
    hints: [
      r`Calcula $E(X) = \sum x \cdot P(X = x)$ para cada juego por separado y compara los dos números.`,
      r`No te dejes llevar por el premio más grande: lo que importa es el promedio ponderado por las probabilidades.`,
    ],
    solution: [
      step(
        r`Valor esperado del juego A: multiplica cada ganancia por su probabilidad y suma.`,
        eq('A', A, EA),
        { prompt: r`¿Cuál es el valor esperado del juego A?`, answer: numAns(EA) },
      ),
      step(r`Haz lo mismo con el juego B.`, eq('B', B, EB)),
      step(
        r`Compara: a largo plazo conviene el juego con mayor valor esperado. ${better === 0 ? `$E(A) = ${D(EA)}$ es mayor que $E(B) = ${D(EB)}$` : `$E(B) = ${D(EB)}$ es mayor que $E(A) = ${D(EA)}$`}, así que conviene el **juego ${better === 0 ? 'A' : 'B'}**.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'conteo-probabilidad/valor-esperado',

  lesson: {
    intro: r`El **valor esperado** es el promedio que obtendrías si repitieras un juego o experimento muchísimas veces. Se calcula multiplicando cada resultado por su probabilidad y sumando: es un promedio donde los resultados más probables pesan más. Sirve para decidir si un juego conviene, qué precio es justo y cuánto esperar «en promedio».`,

    visual: {
      text: r`En la tabla cada fila es un resultado: su valor \azul{$x$}, su probabilidad \rojo{$p$} y el producto \morado{$x \cdot p$}. El valor esperado es la **suma de la columna morada**:

$$E(X) = \azul{x_1}\,\rojo{p_1} + \azul{x_2}\,\rojo{p_2} + \azul{x_3}\,\rojo{p_3}.$$

En la gráfica, cada barra roja tiene una altura igual a su probabilidad y está colocada sobre su valor. La línea \morado{morada} marca $E(X)$: es el **punto de equilibrio** de la distribución, como el punto donde se equilibraría una regla con pesos de esos tamaños sobre esos valores.`,
      figures: [
        {
          figure: table({
            headers: [r`Resultado \azul{$x$}`, r`Probabilidad \rojo{$p$}`, r`Producto \morado{$x \cdot p$}`],
            rows: [
              [r`$\azul{-3}$`, r`$\rojo{\frac{1}{2}}$`, r`$\morado{-1.5}$`],
              [r`$\azul{2}$`, r`$\rojo{\frac{2}{5}}$`, r`$\morado{0.8}$`],
              [r`$\azul{12}$`, r`$\rojo{\frac{1}{10}}$`, r`$\morado{1.2}$`],
              [r`Suma`, r`$1$`, r`$\morado{E(X) = 0.5}$`],
            ],
            alt: `Tabla de un juego con tres resultados: perder 3 pesos con probabilidad un medio, ganar 2 con probabilidad dos quintos y ganar 12 con probabilidad un décimo. Los productos son menos 1.5, 0.8 y 1.2 y su suma, el valor esperado, es 0.5.`,
          }),
          caption: r`$E(X) = \morado{-1.5} + \morado{0.8} + \morado{1.2} = \morado{0.5}$ pesos por partida. Las probabilidades suman $1$.`,
        },
        {
          figure: graph({
            x: [-5, 14],
            y: [-0.08, 0.65],
            segments: [
              { from: [-3, 0], to: [-3, 0.5], color: 'rojo' },
              { from: [2, 0], to: [2, 0.4], color: 'rojo' },
              { from: [12, 0], to: [12, 0.1], color: 'rojo' },
            ],
            points: [
              { x: -3, y: 0.5, color: 'rojo', label: r`\frac{1}{2}` },
              { x: 2, y: 0.4, color: 'rojo', label: r`\frac{2}{5}` },
              { x: 12, y: 0.1, color: 'rojo', label: r`\frac{1}{10}` },
            ],
            vlines: [{ at: 0.5, color: 'morado', label: r`E(X) = 0.5` }],
            xLabel: r`x`,
            yLabel: r`P(X = x)`,
            alt: `Gráfica de barras: una barra de altura un medio sobre menos 3, una de dos quintos sobre 2 y una de un décimo sobre 12. Una línea vertical morada en 0.5 marca el valor esperado, el punto de equilibrio.`,
          }),
          caption: r`Las barras largas están a la izquierda y la barra corta, pero muy lejana, a la derecha: se equilibran justo en \morado{0.5}.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina un juego de feria. Lo juegas una vez y puedes ganar o perder, no sabes qué pasará. Pero si lo jugaras mil veces, tu ganancia promedio por partida se acercaría a un número muy concreto. A ese número se le llama valor esperado. ' +
        'Para calcularlo, haz una lista de los resultados posibles. Junto a cada uno, anota qué tan probable es. Después multiplica cada resultado por su probabilidad y suma todo. ' +
        'Por ejemplo, la mitad de las veces pierdes tres pesos, dos de cada cinco veces ganas dos, y una de cada diez ganas doce. Pierdes uno y medio, ganas ocho décimos y ganas uno punto dos. Sumando, queda medio peso: en promedio ganas cincuenta centavos por partida. ' +
        'Fíjate en dos cosas. Primero, no es el promedio simple de los resultados, porque no todos son igual de probables. Segundo, el valor esperado no tiene que ser un resultado posible, es solo el promedio a largo plazo. ' +
        'Y si pagas por jugar, el costo se resta del premio esperado.',
      mnemonic: 'Cada resultado por su probabilidad, y todo se suma. Si pagas por jugar, resta el costo.',
      selfTalk: 'Explica con tus palabras por qué el valor esperado de un juego no es el promedio simple de sus resultados y qué significa en términos de lo que pasa a la larga.',
    },

    reading: {
      text: r`**Definición.** Sea $X$ una variable que toma los valores $x_1, x_2, \ldots, x_n$ con probabilidades $p_1, p_2, \ldots, p_n$, donde $p_i \geq 0$ y $p_1 + p_2 + \cdots + p_n = 1$. El **valor esperado** de $X$ es

$$E(X) = x_1 p_1 + x_2 p_2 + \cdots + x_n p_n = \sum_{i=1}^{n} x_i\, p_i .$$

Es un promedio de los valores de $X$ ponderado por sus probabilidades. Si el experimento se repite muchas veces, el promedio de los resultados obtenidos se acerca a $E(X)$.

**Procedimiento.**

1. Enumera todos los resultados y asigna a cada uno su valor $x_i$ (ganancia positiva, pérdida negativa).
2. Calcula la probabilidad $p_i$ de cada resultado y comprueba que sumen $1$.
3. Calcula cada producto $x_i p_i$.
4. Suma los productos.

**Notas.**

- $E(X)$ no tiene que ser un valor posible de $X$ (por ejemplo, el valor esperado del número de caras en un lanzamiento de moneda es $0.5$).
- **Ganancia neta.** Si pagas un costo $c$ por jugar y recibes un premio $G$, la ganancia neta es $G - c$ y $E(G - c) = E(G) - c$.
- Un juego es **justo** cuando la ganancia neta esperada es $0$, es decir, cuando el costo es igual al premio esperado.
- Si la ganancia esperada es positiva, el juego favorece al jugador a la larga; si es negativa, lo desfavorece. Esto describe el promedio de muchas partidas, no lo que ocurrirá en una sola.`,
      terms: [
        { term: 'Valor esperado', def: r`$E(X) = \sum x_i p_i$: promedio de los resultados ponderado por sus probabilidades.` },
        { term: 'Ganancia neta', def: r`Lo que recibes menos lo que pagaste para participar.` },
        { term: 'Juego justo', def: r`Juego cuya ganancia neta esperada es $0$.` },
      ],
    },

    kinesthetic: {
      activity: r`**Parte 1: simulación.** Juega este juego con un dado $30$ veces: si sale $6$ ganas $5$ pesos y si sale cualquier otro número pierdes $1$ peso. **Predice** primero tu ganancia total y tu ganancia promedio por partida (calcula $E(X) = 5 \cdot \frac{1}{6} + (-1) \cdot \frac{5}{6}$). Juega, anota cada resultado, calcula tu promedio real y compara. Repite con otras $30$ tiradas: ¿cambia el promedio? ¿Se acerca más al valor esperado cuando juntas las $60$ tiradas?

**Parte 2: exploración.** En la gráfica pagas $c$ pesos por jugar y, con probabilidad $0.2$ (una de cada cinco), recibes un premio $a$. Mueve $a$ y $c$ y observa la línea \morado{morada} ($E$) respecto de la línea gris ($0$). Busca valores donde el juego sea justo ($E = 0$): ¿qué relación hay entre $a$ y $c$? Predice el valor de $a$ que hace justo el juego cuando $c = 4$ y compruébalo.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 0, max: 30, step: 1, value: 10 },
          { name: 'c', label: 'c', min: 1, max: 10, step: 1, value: 3 },
        ],
        graph: graph({
          x: [-12, 32],
          y: [-0.12, 1.05],
          segments: [
            { from: ['a-c', 0], to: ['a-c', 0.2], color: 'azul' },
            { from: ['-c', 0], to: ['-c', 0.8], color: 'rojo' },
          ],
          points: [
            { x: 'a-c', y: 0.2, color: 'azul' },
            { x: '-c', y: 0.8, color: 'rojo' },
          ],
          vlines: [
            { at: '0.2*a-c', color: 'morado', label: r`E` },
            { at: 0, color: 'gris', dashed: true },
          ],
          xLabel: r`\text{ganancia neta}`,
          yLabel: r`\text{probabilidad}`,
          alt: `Dos barras: una azul de altura 0.2 sobre la ganancia a menos c, que ocurre si ganas el premio, y una roja de altura 0.8 sobre menos c, que ocurre si no ganas. Una línea vertical morada marca el valor esperado y una línea gris punteada marca cero.`,
        }),
        readouts: [
          { label: r`Si ganas el premio: $a - c$`, expr: 'a-c', decimals: 0 },
          { label: r`Si no ganas: $-c$`, expr: '-c', decimals: 0 },
          { label: r`Valor esperado $E = 0.2(a - c) + 0.8(-c)$`, expr: '0.2*(a-c)+0.8*(-c)', decimals: 2 },
        ],
        prompt: r`La barra \azul{azul} es la ganancia neta si ganas (probabilidad $0.2$) y la \rojo{roja} si no ganas (probabilidad $0.8$). La línea \morado{morada} es $E$; el juego es justo cuando coincide con la línea gris.`,
      },
    },

    formulas: [
      r`E(X) = x_1 p_1 + x_2 p_2 + \cdots + x_n p_n = \sum x_i\,p_i`,
      r`p_1 + p_2 + \cdots + p_n = 1`,
      r`E(\text{neta}) = E(\text{premio}) - \text{costo}`,
      r`\text{Juego justo: } E(\text{neta}) = 0`,
    ],

    mistakes: [
      {
        wrong: r`Resultados $-3,\ 2,\ 12$: $E = \dfrac{-3 + 2 + 12}{3} \approx 3.67$`,
        right: r`$E = (-3)\left(\frac{1}{2}\right) + 2\left(\frac{2}{5}\right) + 12\left(\frac{1}{10}\right) = 0.5$`,
        why: r`El promedio simple supone que los tres resultados son igual de probables. Aquí no lo son: cada resultado debe multiplicarse por su probabilidad.`,
      },
      {
        wrong: r`Pagas $10$ pesos; premio de $48$ con probabilidad $\frac{1}{6}$: $E = 48 \cdot \frac{1}{6} = 8$ pesos de ganancia.`,
        right: r`$E = 48 \cdot \frac{1}{6} - 10 = -2$ pesos.`,
        why: r`Los $8$ pesos son el **premio** esperado, no la ganancia. La ganancia neta es el premio menos lo que pagaste por jugar.`,
      },
      {
        wrong: r`«$E(X) = 0.5$ significa que en una partida ganarás $0.5$ pesos.»`,
        right: r`«En promedio, a la larga, ganarás $0.5$ pesos por partida.»`,
        why: r`Cada partida da uno de los resultados posibles, nunca el promedio. El valor esperado describe lo que pasa en el largo plazo, no en una sola jugada.`,
      },
    ],

    realWorld: r`Las aseguradoras fijan la prima comparándola con el costo esperado de los siniestros, los casinos y las loterías diseñan juegos con ganancia esperada negativa para quien juega, y las empresas evalúan inversiones por su ganancia esperada.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['tabla', 'juego', 'precio'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'juego':
        return juego(rng, level);
      case 'precio':
        return precio(rng, level);
      case 'comparar':
        return comparar(rng, level === 1 ? 2 : level);
      default:
        return tabla(rng, level);
    }
  },
});
