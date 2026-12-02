/**
 * Propiedades de los números reales: conmutativa, asociativa, distributiva,
 * de identidad y de inversos (reconocerlas, completarlas y usarlas para calcular).
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng, SimpleAnswer } from '@/core/types';

const VARIANTS = ['reconocer', 'completar', 'calculo-mental', 'falsa'] as const;
type Variant = (typeof VARIANTS)[number];

type Key =
  | 'conm-suma'
  | 'conm-prod'
  | 'aso-suma'
  | 'aso-prod'
  | 'dist'
  | 'id-suma'
  | 'id-prod'
  | 'inv-suma'
  | 'inv-prod';

const ALL: Key[] = ['conm-suma', 'conm-prod', 'aso-suma', 'aso-prod', 'dist', 'id-suma', 'id-prod', 'inv-suma', 'inv-prod'];

const NAME: Record<Key, string> = {
  'conm-suma': 'Conmutativa de la suma',
  'conm-prod': 'Conmutativa de la multiplicación',
  'aso-suma': 'Asociativa de la suma',
  'aso-prod': 'Asociativa de la multiplicación',
  dist: 'Distributiva',
  'id-suma': 'Identidad de la suma',
  'id-prod': 'Identidad de la multiplicación',
  'inv-suma': 'Inverso aditivo',
  'inv-prod': 'Inverso multiplicativo',
};

/** La regla general, con letras. */
const GENERAL: Record<Key, string> = {
  'conm-suma': r`a + b = b + a`,
  'conm-prod': r`a \cdot b = b \cdot a`,
  'aso-suma': r`(a + b) + c = a + (b + c)`,
  'aso-prod': r`(a \cdot b) \cdot c = a \cdot (b \cdot c)`,
  dist: r`a \cdot (b + c) = a \cdot b + a \cdot c`,
  'id-suma': r`a + 0 = a`,
  'id-prod': r`a \cdot 1 = a`,
  'inv-suma': r`a + (-a) = 0`,
  'inv-prod': r`a \cdot \frac{1}{a} = 1 \quad (a \neq 0)`,
};

/** Qué se observa al comparar los dos lados. */
const OBSERVE: Record<Key, string> = {
  'conm-suma': 'Los mismos sumandos aparecen en distinto orden, y no hay paréntesis que se muevan: solo cambió el **orden**.',
  'conm-prod': 'Los mismos factores aparecen en distinto orden, y no hay paréntesis que se muevan: solo cambió el **orden**.',
  'aso-suma': 'Los sumandos están en el mismo orden, pero los paréntesis cambiaron de lugar: cambió la **agrupación**.',
  'aso-prod': 'Los factores están en el mismo orden, pero los paréntesis cambiaron de lugar: cambió la **agrupación**.',
  dist: 'Un número multiplica a una suma (o resta) en un lado, y en el otro lado multiplica a cada término por separado: la multiplicación se **reparte**.',
  'id-suma': 'Se suma $0$ y el número no cambia: aparece o desaparece un $0$.',
  'id-prod': 'Se multiplica por $1$ y el número no cambia: aparece o desaparece un $1$.',
  'inv-suma': 'Se suma un número con su opuesto y el resultado es $0$.',
  'inv-prod': 'Se multiplica un número por su recíproco y el resultado es $1$.',
};

const ansOfFrac = (v: Frac): SimpleAnswer => (v.isInt() ? ans.num(v.n) : ans.frac(v));

/* -------------------------------------------------------------------------- */
/*  Números y escritura                                                        */
/* -------------------------------------------------------------------------- */

const S = (x: Frac): string => fmt.num(x);
const P = (x: Frac): string => fmt.paren(x);
/** Paréntesis (grandes si el contenido lleva fracciones). */
const G = (inner: string): string => (inner.includes('\\frac') ? `\\left(${inner}\\right)` : `(${inner})`);
/** Número en sintaxis del motor. */
const E = (x: Frac): string => `(${x.toExpr()})`;

function operand(g: Rng, level: Level): Frac {
  if (level === 1) return Frac.of(g.int(2, 9));
  if (level === 2) return Frac.of(g.intNZ(-9, 9, [1, -1]));
  if (g.bool(0.4)) return Frac.of(g.intNZ(-9, 9, [1, -1]));
  for (let i = 0; i < 30; i++) {
    const f = Frac.of(g.intNZ(-5, 5), g.int(2, 6));
    if (!f.isInt()) return f;
  }
  return Frac.of(1, 2);
}

function three(g: Rng, level: Level): [Frac, Frac, Frac] {
  for (let i = 0; i < 100; i++) {
    const [a, b, c] = [operand(g, level), operand(g, level), operand(g, level)];
    if (!a.equals(b) && !a.equals(c) && !b.equals(c)) return [a, b, c];
  }
  return [Frac.of(2), Frac.of(3), Frac.of(5)];
}

interface Eq {
  key: Key;
  lhs: string;
  rhs: string;
  vL: Frac;
  vR: Frac;
}

/** Igualdad concreta que ilustra la propiedad `key`. */
function makeEq(g: Rng, key: Key, level: Level): Eq {
  const [a, b, c] = three(g, level);
  switch (key) {
    case 'conm-suma':
      return { key, lhs: `${S(a)} + ${P(b)}`, rhs: `${S(b)} + ${P(a)}`, vL: a.add(b), vR: b.add(a) };
    case 'conm-prod':
      return { key, lhs: `${S(a)} \\cdot ${P(b)}`, rhs: `${S(b)} \\cdot ${P(a)}`, vL: a.mul(b), vR: b.mul(a) };
    case 'aso-suma':
      return { key, lhs: `${G(`${S(a)} + ${P(b)}`)} + ${P(c)}`, rhs: `${S(a)} + ${G(`${S(b)} + ${P(c)}`)}`, vL: a.add(b).add(c), vR: a.add(b.add(c)) };
    case 'aso-prod':
      return { key, lhs: `${G(`${S(a)} \\cdot ${P(b)}`)} \\cdot ${P(c)}`, rhs: `${S(a)} \\cdot ${G(`${S(b)} \\cdot ${P(c)}`)}`, vL: a.mul(b).mul(c), vR: a.mul(b.mul(c)) };
    case 'dist': {
      const minus = level >= 2 && g.bool(0.4);
      const cc = minus ? c.abs() : c;
      const left = minus ? `${S(a)} \\cdot ${G(`${S(b)} - ${P(cc)}`)}` : `${S(a)} \\cdot ${G(`${S(b)} + ${P(cc)}`)}`;
      const right = minus ? `${S(a)} \\cdot ${P(b)} - ${S(a)} \\cdot ${P(cc)}` : `${S(a)} \\cdot ${P(b)} + ${S(a)} \\cdot ${P(cc)}`;
      const v = minus ? a.mul(b.sub(cc)) : a.mul(b.add(cc));
      // En el nivel 3 a veces se lee al revés (factor común).
      return level === 3 && g.bool(0.5) ? { key, lhs: right, rhs: left, vL: v, vR: v } : { key, lhs: left, rhs: right, vL: v, vR: v };
    }
    case 'id-suma':
      return g.bool() ? { key, lhs: `${S(a)} + 0`, rhs: S(a), vL: a, vR: a } : { key, lhs: `0 + ${P(a)}`, rhs: S(a), vL: a, vR: a };
    case 'id-prod':
      return g.bool() ? { key, lhs: `${S(a)} \\cdot 1`, rhs: S(a), vL: a, vR: a } : { key, lhs: `1 \\cdot ${P(a)}`, rhs: S(a), vL: a, vR: a };
    case 'inv-suma':
      return { key, lhs: `${S(a)} + ${P(a.neg())}`, rhs: '0', vL: Frac.ZERO, vR: Frac.ZERO };
    default:
      return { key, lhs: `${S(a)} \\cdot ${P(a.inv())}`, rhs: '1', vL: Frac.ONE, vR: Frac.ONE };
  }
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: ¿qué propiedad es?                                             */
/* -------------------------------------------------------------------------- */

function reconocer(rng: Rng, level: Level): Problem {
  const pool: Key[] = level === 1 ? ALL.filter((k) => !k.startsWith('inv')) : ALL;
  const key = rng.pick(pool);
  const eq = makeEq(rng, key, level);
  const distractors = rng.shuffle(ALL.filter((k) => k !== key)).slice(0, 3);
  const options = [NAME[key], ...distractors.map((k) => NAME[k])];
  const val = eq.vL;
  return {
    variant: 'reconocer',
    statement: r`¿Qué propiedad de los números reales justifica la igualdad $${eq.lhs} = ${eq.rhs}$?`,
    answer: ans.choice(options, 0),
    seconds: 40,
    hints: [
      r`Compara los dos lados de la igualdad: ¿qué cambió y qué se quedó igual?`,
      r`Fíjate en el orden de los números, en dónde están los paréntesis y en si aparece un $0$ o un $1$.`,
    ],
    solution: [
      step(r`Compara los dos lados: ${OBSERVE[key]}`),
      step(r`Eso es la propiedad **${NAME[key].toLowerCase()}**. En general, para cualesquiera números reales:`, GENERAL[key]),
      step(
        r`Comprueba con los números de este ejercicio: los dos lados deben valer lo mismo.`,
        r`${eq.lhs} = ${fmt.num(val)} \qquad ${eq.rhs} = ${fmt.num(val)}`,
        { prompt: r`¿Cuánto vale el lado izquierdo, $${eq.lhs}$?`, answer: ansOfFrac(val) },
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: completar la igualdad                                          */
/* -------------------------------------------------------------------------- */

interface Gap {
  key: Key;
  l: (k: string) => string;
  r: (k: string) => string;
  known: 'l' | 'r';
  ans: Frac;
  eL: string;
  eR: string;
  knownVal: Frac;
}

function makeGap(g: Rng, key: Key | 'dist2', level: Level): Gap {
  const [a, b, c] = three(g, level);
  switch (key) {
    case 'conm-prod':
      return { key, l: () => `${S(a)} \\cdot ${P(b)}`, r: (k) => `${k} \\cdot ${P(a)}`, known: 'l', ans: b, eL: `${E(a)}*${E(b)}`, eR: `k*${E(a)}`, knownVal: a.mul(b) };
    case 'conm-suma':
      return { key, l: () => `${S(a)} + ${P(b)}`, r: (k) => `${S(b)} + ${k}`, known: 'l', ans: a, eL: `${E(a)}+${E(b)}`, eR: `${E(b)}+k`, knownVal: a.add(b) };
    case 'aso-suma':
      return {
        key,
        l: () => `${G(`${S(a)} + ${P(b)}`)} + ${P(c)}`,
        r: (k) => `${S(a)} + ${G(`${k} + ${P(c)}`)}`,
        known: 'l',
        ans: b,
        eL: `(${E(a)}+${E(b)})+${E(c)}`,
        eR: `${E(a)}+(k+${E(c)})`,
        knownVal: a.add(b).add(c),
      };
    case 'aso-prod':
      return {
        key,
        l: () => `${G(`${S(a)} \\cdot ${P(b)}`)} \\cdot ${P(c)}`,
        r: (k) => `${S(a)} \\cdot ${G(`${S(b)} \\cdot ${k}`)}`,
        known: 'l',
        ans: c,
        eL: `(${E(a)}*${E(b)})*${E(c)}`,
        eR: `${E(a)}*(${E(b)}*k)`,
        knownVal: a.mul(b).mul(c),
      };
    case 'dist':
      return {
        key,
        l: () => `${S(a)} \\cdot ${G(`${S(b)} + ${P(c)}`)}`,
        r: (k) => `${S(a)} \\cdot ${P(b)} + ${S(a)} \\cdot ${k}`,
        known: 'l',
        ans: c,
        eL: `${E(a)}*(${E(b)}+${E(c)})`,
        eR: `${E(a)}*${E(b)}+${E(a)}*k`,
        knownVal: a.mul(b.add(c)),
      };
    case 'dist2':
      return {
        key: 'dist',
        l: (k) => `${S(a)} \\cdot ${G(`${S(b)} + ${k}`)}`,
        r: () => `${S(a)} \\cdot ${P(b)} + ${S(a)} \\cdot ${P(c)}`,
        known: 'r',
        ans: c,
        eL: `${E(a)}*(${E(b)}+k)`,
        eR: `${E(a)}*${E(b)}+${E(a)}*${E(c)}`,
        knownVal: a.mul(b).add(a.mul(c)),
      };
    case 'inv-suma':
      return { key, l: (k) => `${S(a)} + ${k}`, r: () => '0', known: 'r', ans: a.neg(), eL: `${E(a)}+k`, eR: '0', knownVal: Frac.ZERO };
    default:
      return { key: 'inv-prod', l: (k) => `${S(a)} \\cdot ${k}`, r: () => '1', known: 'r', ans: a.inv(), eL: `${E(a)}*k`, eR: '1', knownVal: Frac.ONE };
  }
}

function completar(rng: Rng, level: Level): Problem {
  const pool: (Key | 'dist2')[] =
    level === 1
      ? ['conm-prod', 'conm-suma', 'aso-suma', 'aso-prod', 'dist']
      : level === 2
        ? ['conm-prod', 'conm-suma', 'aso-suma', 'aso-prod', 'dist', 'dist2', 'inv-suma']
        : ['aso-suma', 'aso-prod', 'dist', 'dist2', 'inv-suma', 'inv-prod', 'conm-prod'];
  const gap = makeGap(rng, rng.pick(pool), level);
  const kTex = fmt.paren(gap.ans);
  const inverse = gap.key === 'inv-suma' || gap.key === 'inv-prod';
  const knownTex = gap.known === 'l' ? gap.l('k') : gap.r('k');
  const other = gap.known === 'l' ? gap.r(kTex) : gap.l(kTex);

  const solution = [
    step(r`Reconoce la propiedad que relaciona los dos lados: es la **${NAME[gap.key].toLowerCase()}**.`, GENERAL[gap.key]),
  ];
  if (inverse) {
    solution.push(
      step(
        gap.key === 'inv-suma'
          ? r`Para que la suma dé $0$, $k$ tiene que ser el opuesto del otro sumando.`
          : r`Para que el producto dé $1$, $k$ tiene que ser el recíproco del otro factor.`,
        `k = ${fmt.num(gap.ans)}`,
      ),
    );
  } else {
    solution.push(
      step(
        r`Calcula el lado que no tiene la letra $k$.`,
        r`${knownTex} = ${fmt.num(gap.knownVal)}`,
        { prompt: r`¿Cuánto vale $${knownTex}$?`, answer: ansOfFrac(gap.knownVal) },
      ),
    );
    solution.push(
      step(
        r`Según la propiedad, el otro lado debe tener el mismo valor, y eso ocurre cuando $k$ es el número que le toca en esa posición. Compruébalo sustituyendo.`,
        r`k = ${fmt.num(gap.ans)} \quad\Rightarrow\quad ${other} = ${fmt.num(gap.knownVal)}`,
      ),
    );
  }
  return {
    variant: 'completar',
    statement: r`Halla el valor de $k$ que hace verdadera la igualdad $${gap.l('k')} = ${gap.r('k')}$.`,
    answer: ansOfFrac(gap.ans),
    oracle: { kind: 'roots', lhs: gap.eL, rhs: gap.eR, var: 'k' },
    seconds: 55,
    hints: [
      r`Reconoce qué propiedad relaciona los dos lados: ¿cambió el orden o la agrupación, se repartió una multiplicación, o aparecen inversos?`,
      r`El número que falta es el que hace que la propiedad se cumpla; puedes comprobarlo calculando los dos lados con tu valor de $k$.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: cálculo mental con propiedades                                 */
/* -------------------------------------------------------------------------- */

const SUM_TOTALS = [10, 20, 50, 100];
const PROD_PAIRS: [number, number][] = [[25, 4], [4, 25], [2, 5], [5, 2], [50, 2], [20, 5], [125, 8], [8, 125], [5, 20], [2, 50]];

function cerca(rng: Rng, level: Level): Problem {
  let a = rng.int(3, 9);
  let n = 102;
  let base = 100;
  if (level === 1) {
    base = 100;
    n = base + rng.pick([1, 2, 3, -1, -2, -3]);
  } else if (level === 2) {
    base = rng.pick([100, 200]);
    n = base + rng.pick([1, 2, -1, -2]);
  } else {
    a = rng.int(4, 14);
    [n, base] = rng.pick<[number, number]>([[19, 20], [21, 20], [29, 30], [31, 30], [39, 40], [41, 40], [49, 50], [51, 50], [59, 60], [61, 60], [399, 400], [401, 400], [998, 1000], [1002, 1000]]);
  }
  const d = Math.abs(n - base);
  const plus = n > base;
  const sign = plus ? '+' : '-';
  const total = a * n;
  const big = a * base;
  const small = a * d;
  return {
    variant: 'calculo-mental',
    statement: r`Usa la propiedad distributiva para calcular mentalmente $${a} \cdot ${n}$. Escribe el resultado.`,
    answer: ans.num(total),
    oracle: { kind: 'value', expr: `${a}*${n}` },
    seconds: 50,
    hints: [
      r`Escribe $${n}$ como una suma o resta con un número redondo: $${n} = ${base} ${sign} ${d}$.`,
      r`Reparte el $${a}$: $${a} \cdot (${base} ${sign} ${d}) = ${a} \cdot ${base} ${sign} ${a} \cdot ${d}$.`,
    ],
    solution: [
      step(
        r`Escribe $${n}$ como un número redondo más o menos una cantidad pequeña.`,
        r`${a} \cdot ${n} = ${a} \cdot (${base} ${sign} ${d})`,
      ),
      step(
        r`Aplica la propiedad distributiva: multiplica $${a}$ por cada término del paréntesis.`,
        r`${a} \cdot ${base} ${sign} ${a} \cdot ${d} = ${big} ${sign} ${small}`,
        { prompt: r`¿Cuánto vale $${a} \cdot ${base}$?`, answer: ans.num(big) },
      ),
      step(r`Suma o resta; el resultado es el producto original.`, r`${big} ${sign} ${small} = ${total}`),
    ],
  };
}

function agrupar(rng: Rng, level: Level): Problem {
  const product = level > 1 ? rng.bool() : rng.bool(0.4);
  const four = level >= 2 && rng.bool(0.6);
  const op = product ? '\\cdot' : '+';
  const opE = product ? '*' : '+';
  const pairs: [number, number][] = [];
  const fillers: number[] = [];
  const usedTotals = new Set<number>();
  const nPairs = four ? 2 : 1;
  for (let i = 0; i < nPairs; i++) {
    if (product) {
      let pr = rng.pick(PROD_PAIRS);
      for (let t = 0; t < 20 && pairs.some((q) => q[0] === pr[0]); t++) pr = rng.pick(PROD_PAIRS);
      pairs.push(pr);
    } else {
      let T = rng.pick(SUM_TOTALS);
      for (let t = 0; t < 20 && usedTotals.has(T); t++) T = rng.pick(SUM_TOTALS);
      usedTotals.add(T);
      const x = rng.int(1, T - 1);
      pairs.push([x, T - x]);
    }
  }
  if (four) {
    // Los «rellenos» de la suma: dos números que no se llevan bien con nada.
    for (let i = 0; i < 0; i++) fillers.push(0);
  }
  // Orden de aparición: el compañero queda lejos.
  const fill = product ? rng.int(3, 9) : rng.int(11, 49);
  let order: number[];
  let groups: number[][];
  if (!four) {
    order = [pairs[0][0], fill, pairs[0][1]];
    groups = [[pairs[0][0], pairs[0][1]], [fill]];
  } else {
    order = [pairs[0][0], pairs[1][0], pairs[0][1], pairs[1][1]];
    groups = [[pairs[0][0], pairs[0][1]], [pairs[1][0], pairs[1][1]]];
  }
  const comb = (xs: number[]): number => (product ? xs.reduce((s, x) => s * x, 1) : xs.reduce((s, x) => s + x, 0));
  const total = comb(order);
  const shown = order.join(` ${op} `);
  const reordered = groups.flat().join(` ${op} `);
  const g0 = comb(groups[0]);
  const g1 = comb(groups[1]);
  const grouped = groups.map((gr) => (gr.length > 1 ? `(${gr.join(` ${op} `)})` : `${gr[0]}`)).join(` ${op} `);
  const partial = groups.map((gr) => comb(gr)).join(` ${op} `);
  const expr = order.map((x) => `(${x})`).join(opE);
  return {
    variant: 'calculo-mental',
    statement: r`Calcula mentalmente $${shown}$ reordenando y agrupando con las propiedades conmutativa y asociativa. Escribe el resultado.`,
    answer: ans.num(total),
    oracle: { kind: 'value', expr },
    seconds: 45,
    hints: [
      product
        ? r`Busca dos factores cuyo producto sea fácil de calcular (por ejemplo, que den una decena o una centena).`
        : r`Busca dos sumandos que juntos den un número redondo (una decena o una centena).`,
      r`Con la propiedad conmutativa acércalos, y con la asociativa agrúpalos entre paréntesis.`,
    ],
    solution: [
      step(
        r`Con la propiedad **conmutativa** puedes cambiar el orden. Junta los números que se «llevan bien»: ${groups[0].join(` y `)}.`,
        r`${shown} = ${reordered}`,
      ),
      step(
        r`Con la propiedad **asociativa** agrupa esos números con paréntesis y calcula primero cada grupo.`,
        r`${grouped} = ${partial}`,
        { prompt: r`¿Cuánto vale $${groups[0].join(` ${op} `)}$?`, answer: ans.num(g0) },
      ),
      step(r`Termina la operación con los números ya calculados.`, r`${partial} = ${total}`),
    ].map((s, i) => (i === 2 && groups[1].length === 1 && groups.length === 2 ? s : s)),
  };
}

function factorComun(rng: Rng, level: Level): Problem {
  const minus = level === 3 && rng.bool(0.5);
  const a = level === 1 ? rng.int(2, 9) : rng.int(11, 49);
  let b: number;
  let c: number;
  let inner: number;
  if (minus) {
    inner = rng.pick([10, 50, 100]);
    c = rng.int(11, 60);
    b = c + inner;
  } else {
    inner = level === 1 ? 10 : rng.pick([10, 100]);
    b = rng.int(2, inner - 2);
    c = inner - b;
    if (b === c) {
      b -= 1;
      c += 1;
    }
  }
  const sg = minus ? '-' : '+';
  const total = a * inner;
  const expr = minus ? `${a}*${b}-${a}*${c}` : `${a}*${b}+${a}*${c}`;
  return {
    variant: 'calculo-mental',
    statement: r`Usa la propiedad distributiva «al revés» (sacando factor común) para calcular mentalmente $${a} \cdot ${b} ${sg} ${a} \cdot ${c}$. Escribe el resultado.`,
    answer: ans.num(total),
    oracle: { kind: 'value', expr },
    seconds: 50,
    hints: [
      r`En los dos términos se repite el factor $${a}$: sácalo como factor común.`,
      r`Después de sacarlo, calcula $${b} ${sg} ${c}$ dentro del paréntesis.`,
    ],
    solution: [
      step(
        r`El factor $${a}$ aparece en los dos términos; la propiedad distributiva permite sacarlo como factor común.`,
        r`${a} \cdot ${b} ${sg} ${a} \cdot ${c} = ${a} \cdot (${b} ${sg} ${c})`,
      ),
      step(
        r`Calcula lo que queda dentro del paréntesis.`,
        r`${a} \cdot (${b} ${sg} ${c}) = ${a} \cdot ${inner}`,
        { prompt: r`¿Cuánto vale $${b} ${sg} ${c}$?`, answer: ans.num(inner) },
      ),
      step(r`Multiplica.`, r`${a} \cdot ${inner} = ${total}`),
    ],
  };
}

function calculoMental(rng: Rng, level: Level): Problem {
  const kind = rng.pick(level === 1 ? ['cerca', 'agrupar'] : ['cerca', 'agrupar', 'factor']);
  if (kind === 'cerca') return cerca(rng, level);
  if (kind === 'agrupar') return agrupar(rng, level);
  return factorComun(rng, level);
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: ¿cuál es falsa?                                                */
/* -------------------------------------------------------------------------- */

interface Law {
  name: string;
  tex: (x: string, y: string, z: string) => [string, string];
  calc: (a: Frac, b: Frac, c: Frac) => [Frac, Frac];
  ok?: (a: Frac, b: Frac, c: Frac) => boolean;
}

const TRUE_LAWS: Law[] = [
  { name: 'conmutativa de la suma', tex: (x, y) => [`${x} + ${y}`, `${y} + ${x}`], calc: (a, b) => [a.add(b), b.add(a)] },
  { name: 'conmutativa de la multiplicación', tex: (x, y) => [`${x} \\cdot ${y}`, `${y} \\cdot ${x}`], calc: (a, b) => [a.mul(b), b.mul(a)] },
  { name: 'asociativa de la suma', tex: (x, y, z) => [`(${x} + ${y}) + ${z}`, `${x} + (${y} + ${z})`], calc: (a, b, c) => [a.add(b).add(c), a.add(b.add(c))] },
  { name: 'asociativa de la multiplicación', tex: (x, y, z) => [`(${x} \\cdot ${y}) \\cdot ${z}`, `${x} \\cdot (${y} \\cdot ${z})`], calc: (a, b, c) => [a.mul(b).mul(c), a.mul(b.mul(c))] },
  { name: 'distributiva', tex: (x, y, z) => [`${x} \\cdot (${y} + ${z})`, `${x} \\cdot ${y} + ${x} \\cdot ${z}`], calc: (a, b, c) => [a.mul(b.add(c)), a.mul(b).add(a.mul(c))] },
  { name: 'distributiva con resta', tex: (x, y, z) => [`${x} \\cdot (${y} - ${z})`, `${x} \\cdot ${y} - ${x} \\cdot ${z}`], calc: (a, b, c) => [a.mul(b.sub(c)), a.mul(b).sub(a.mul(c))] },
];

const FALSE_LAWS: Law[] = [
  { name: 'resta conmutativa', tex: (x, y) => [`${x} - ${y}`, `${y} - ${x}`], calc: (a, b) => [a.sub(b), b.sub(a)], ok: (a, b) => !a.equals(b) },
  { name: 'división conmutativa', tex: (x, y) => [`${x} \\div ${y}`, `${y} \\div ${x}`], calc: (a, b) => [a.div(b), b.div(a)], ok: (a, b) => !a.equals(b) },
  { name: 'resta asociativa', tex: (x, y, z) => [`(${x} - ${y}) - ${z}`, `${x} - (${y} - ${z})`], calc: (a, b, c) => [a.sub(b).sub(c), a.sub(b.sub(c))] },
  { name: 'división asociativa', tex: (x, y, z) => [`(${x} \\div ${y}) \\div ${z}`, `${x} \\div (${y} \\div ${z})`], calc: (a, b, c) => [a.div(b).div(c), a.div(b.div(c))] },
  { name: 'división sobre la suma', tex: (x, y, z) => [`${x} \\div (${y} + ${z})`, `${x} \\div ${y} + ${x} \\div ${z}`], calc: (a, b, c) => [a.div(b.add(c)), a.div(b).add(a.div(c))] },
  { name: 'suma sobre el producto', tex: (x, y, z) => [`${x} + ${y} \\cdot ${z}`, `(${x} + ${y}) \\cdot (${x} + ${z})`], calc: (a, b, c) => [a.add(b.mul(c)), a.add(b).mul(a.add(c))] },
];

function falsa(rng: Rng, level: Level): Problem {
  const bad = rng.pick(level === 1 ? FALSE_LAWS.slice(0, 2) : level === 2 ? FALSE_LAWS.slice(0, 4) : FALSE_LAWS.slice(2));
  const good = rng.pickN(level === 1 ? TRUE_LAWS.slice(0, 5) : TRUE_LAWS, 3);
  const [x, y, z] = rng.pick([['a', 'b', 'c'], ['x', 'y', 'z'], ['m', 'n', 'p']]);
  // Contraejemplo con números pequeños.
  let vals: [Frac, Frac, Frac] = [Frac.of(8), Frac.of(4), Frac.of(2)];
  let sides: [Frac, Frac] = bad.calc(...vals);
  for (let i = 0; i < 100; i++) {
    const cand: [Frac, Frac, Frac] = [Frac.of(rng.int(6, 12)), Frac.of(rng.int(2, 5)), Frac.of(rng.int(2, 4))];
    if (cand[0].equals(cand[1]) || cand[1].equals(cand[2])) continue;
    if (bad.ok && !bad.ok(...cand)) continue;
    let s: [Frac, Frac];
    try {
      s = bad.calc(...cand);
    } catch {
      continue;
    }
    if (!s[0].equals(s[1])) {
      vals = cand;
      sides = s;
      break;
    }
  }
  const [lb, rb] = bad.tex(x, y, z);
  const options = [`$${lb} = ${rb}$`, ...good.map((l) => {
    const [l1, r1] = l.tex(x, y, z);
    return `$${l1} = ${r1}$`;
  })];
  const [nl, nr] = bad.tex(vals[0].toLatex(), vals[1].toLatex(), vals[2].toLatex());
  const numLeft = nl.replace(/\(([^()]*)\)/g, '($1)');
  return {
    variant: 'falsa',
    statement: r`Sean $${x}$, $${y}$ y $${z}$ números reales (si hay divisiones, supón que los divisores no son cero). ¿Cuál de estas igualdades **no** se cumple para todos los valores de las letras?`,
    answer: ans.choice(options, 0),
    seconds: 60,
    hints: [
      r`Una propiedad debe funcionar para **cualesquiera** números. Pon números sencillos en cada igualdad y mira si los dos lados dan lo mismo.`,
      r`Recuerda cuáles operaciones sí son conmutativas y asociativas: la suma y la multiplicación. La resta y la división no.`,
    ],
    solution: [
      step(
        r`Una igualdad es una propiedad solo si se cumple para **todos** los números. Para mostrar que una falla basta un **contraejemplo**: unos valores con los que los dos lados den resultados distintos.`,
      ),
      step(
        r`Tres de las igualdades son propiedades conocidas y siempre se cumplen:

${good.map((l) => `- $${l.tex(x, y, z).join(' = ')}$ es la propiedad ${l.name}.`).join('\n')}`,
      ),
      step(
        r`La que queda es la falsa. Pruébala con $${x} = ${vals[0].toLatex()}$, $${y} = ${vals[1].toLatex()}$ y $${z} = ${vals[2].toLatex()}$:`,
        r`${numLeft} = ${sides[0].toLatex()} \qquad \text{pero} \qquad ${nr} = ${sides[1].toLatex()}`,
        { prompt: r`¿Cuánto vale $${numLeft}$?`, answer: ansOfFrac(sides[0]) },
      ),
      step(r`Los lados son distintos, así que $${lb} = ${rb}$ **no** es una propiedad.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

const rectGrid = (w: number, h: number, cut: number) => {
  const segs: { from: [number, number]; to: [number, number]; color: 'gris' }[] = [];
  for (let c = 0; c <= w; c++) segs.push({ from: [c, 0], to: [c, h], color: 'gris' });
  for (let q = 0; q <= h; q++) segs.push({ from: [0, q], to: [w, q], color: 'gris' });
  void cut;
  return segs;
};

export default defineTopic({
  id: 'reales/propiedades',

  lesson: {
    intro: r`Las propiedades de los números reales son las reglas que permiten mover, agrupar y reescribir una expresión sin cambiar su valor: sumar y multiplicar en cualquier orden, agrupar como convenga, repartir una multiplicación sobre una suma, y usar el $0$, el $1$ y los inversos para «deshacer» operaciones. Son la base de todo el álgebra.`,

    visual: {
      text: r`En la primera figura, el rectángulo tiene $3$ de alto y $\azul{4} + \naranja{2}$ de ancho. Su área se puede calcular de dos formas: con todo el ancho a la vez, o por partes, la \azul{azul} y la \naranja{naranja}:

$$3 \cdot (\azul{4} + \naranja{2}) = \azul{3 \cdot 4} + \naranja{3 \cdot 2} = 18$$

Esa es la propiedad **distributiva**: el factor $3$ se reparte entre los dos términos. La tabla resume las cinco propiedades; cada una tiene su color y lo que cambia al usarla: el orden, la agrupación, el reparto, o la aparición de un $0$ o un $1$.`,
      figures: [
        {
          figure: graph({
            x: [-0.9, 7],
            y: [0, 4.4],
            axes: false,
            grid: false,
            areas: [
              { expr: '3', from: 0, to: 4, color: 'azul' },
              { expr: '3', from: 4, to: 6, color: 'naranja' },
            ],
            segments: [...rectGrid(6, 3, 4)],
            labels: [
              { x: 2, y: 3.75, text: r`\azul{4}` },
              { x: 5, y: 3.75, text: r`\naranja{2}` },
              { x: -0.45, y: 1.5, text: r`3` },
              { x: 2, y: 1.5, text: r`\azul{3 \cdot 4}` },
              { x: 5, y: 1.5, text: r`\naranja{3 \cdot 2}` },
            ],
            alt: `Un rectángulo de tres de alto y seis de ancho dividido en una parte azul de ancho cuatro y una parte naranja de ancho dos.`,
          }),
          caption: r`Área total: $3 \cdot (\azul{4} + \naranja{2}) = 18$. Por partes: $\azul{12} + \naranja{6} = 18$.`,
        },
        {
          figure: table({
            headers: [r`Propiedad`, r`Con letras`, r`Con números`],
            rows: [
              [r`\azul{Conmutativa} (orden)`, r`$a + b = b + a$ y $a \cdot b = b \cdot a$`, r`$3 + 5 = 5 + 3$`],
              [r`\verde{Asociativa} (agrupación)`, r`$(a + b) + c = a + (b + c)$`, r`$(2 + 3) + 4 = 2 + (3 + 4)$`],
              [r`\naranja{Distributiva} (reparto)`, r`$a \cdot (b + c) = a \cdot b + a \cdot c$`, r`$2 \cdot (3 + 4) = 2 \cdot 3 + 2 \cdot 4$`],
              [r`\morado{Identidad}`, r`$a + 0 = a$ y $a \cdot 1 = a$`, r`$7 + 0 = 7$ y $7 \cdot 1 = 7$`],
              [r`\rojo{Inversos}`, r`$a + (-a) = 0$ y $a \cdot \frac{1}{a} = 1$`, r`$5 + (-5) = 0$ y $5 \cdot \frac{1}{5} = 1$`],
            ],
            alt: `Tabla con cinco propiedades de los números reales, su forma con letras y un ejemplo numérico de cada una.`,
          }),
          caption: r`Cada propiedad con su color. La resta y la división no son conmutativas ni asociativas.`,
        },
      ],
    },

    auditory: {
      script:
        'Las propiedades de los números son como las reglas de un juego de cartas: te dicen qué movimientos están permitidos. ' +
        'Primera regla: al sumar o multiplicar, el orden no importa. Tres más cinco es lo mismo que cinco más tres. Es la propiedad conmutativa. ' +
        'Segunda: la forma de agrupar tampoco importa. Si sumas tres números, da igual cuáles dos sumes primero. Es la asociativa. Ojo: en la resta y en la división el orden sí importa, así que ahí estas reglas no valen. ' +
        'Tercera, la distributiva: un número que multiplica a una suma se reparte entre los sumandos. Tres por la suma de cuatro y dos es tres por cuatro más tres por dos. ' +
        'Cuarta: el cero no cambia una suma y el uno no cambia una multiplicación. Son las identidades. ' +
        'Y quinta, los inversos: cada número tiene un opuesto que lo cancela al sumar, y cada número distinto de cero tiene un recíproco que lo cancela al multiplicar.',
      mnemonic: 'Conmuta: cambia de lugar. Asocia: cambia de paréntesis. Distribuye: reparte a todos. Identidad: no cambia nada. Inverso: lo cancela.',
      selfTalk: '¿Por qué ocho menos tres no es lo mismo que tres menos ocho? ¿Qué propiedad falla ahí?',
    },

    reading: {
      text: r`**Definición.** Para todos los números reales $a$, $b$ y $c$ se cumple:

- **Conmutativa:** $a + b = b + a$ y $a \cdot b = b \cdot a$.
- **Asociativa:** $(a + b) + c = a + (b + c)$ y $(a \cdot b) \cdot c = a \cdot (b \cdot c)$.
- **Distributiva:** $a \cdot (b + c) = a \cdot b + a \cdot c$; también $a \cdot (b - c) = a \cdot b - a \cdot c$.
- **Identidad:** $a + 0 = a$ y $a \cdot 1 = a$.
- **Inversos:** $a + (-a) = 0$ y, si $a \neq 0$, $a \cdot \frac{1}{a} = 1$.

**Procedimiento.** Para decidir qué propiedad justifica una igualdad:

1. Compara los dos lados y observa qué cambió: el orden, la agrupación, un reparto, un $0$ o un $1$ que aparece o desaparece, o un par de inversos.
2. Si cambió el orden, es la conmutativa; si cambiaron los paréntesis, la asociativa; si un factor se reparte (o se saca como factor común), la distributiva.
3. Para calcular, elige la propiedad que deje números fáciles de operar.

**Notas.**

- La resta y la división no son conmutativas ni asociativas: $8 - 3 \neq 3 - 8$ y $(8 \div 4) \div 2 \neq 8 \div (4 \div 2)$.
- La distributiva se usa en los dos sentidos: repartir y sacar factor común.
- No se puede repartir un denominador: en general $\frac{a}{b + c} \neq \frac{a}{b} + \frac{a}{c}$.
- El inverso aditivo de $a$ es $-a$; el inverso multiplicativo (recíproco) de $a \neq 0$ es $\frac{1}{a}$.`,
      terms: [
        { term: 'Conmutativa', def: r`Propiedad que dice que el orden de los sumandos o de los factores no cambia el resultado.` },
        { term: 'Asociativa', def: r`Propiedad que dice que la forma de agrupar tres sumandos o tres factores no cambia el resultado.` },
        { term: 'Distributiva', def: r`Propiedad que reparte una multiplicación sobre una suma o resta: $a \cdot (b + c) = a \cdot b + a \cdot c$.` },
        { term: 'Inverso', def: r`Número que, combinado con otro, da el elemento identidad: el opuesto $-a$ (suma, da $0$) y el recíproco $\frac{1}{a}$ (producto, da $1$).` },
      ],
    },

    kinesthetic: {
      activity: r`En papel cuadriculado dibuja un rectángulo de $3$ de alto y $7$ de ancho. **Predice**: si lo cortas en uno de ancho $5$ y otro de ancho $2$, ¿cuántos cuadritos tiene cada parte y cuántos en total? Cuéntalos y escribe la igualdad $3 \cdot (5 + 2) = 3 \cdot 5 + 3 \cdot 2$. Después mueve los deslizadores de la exploración para comprobar que las dos cuentas siempre coinciden. Por último, prueba con una calculadora que $8 - 3$ y $3 - 8$ no coinciden, y que $(16 \div 4) \div 2$ y $16 \div (4 \div 2)$ tampoco: ¿qué propiedades fallan en la resta y la división?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 1, max: 5, step: 1, value: 3 },
          { name: 'b', label: 'b', min: 1, max: 6, step: 1, value: 4 },
          { name: 'c', label: 'c', min: 1, max: 6, step: 1, value: 2 },
        ],
        graph: graph({
          x: [0, 13],
          y: [0, 6],
          areas: [
            { expr: 'a', from: 0, to: 'b', color: 'azul' },
            { expr: 'a', from: 'b', to: 'b + c', color: 'naranja' },
          ],
          segments: [
            { from: [0, 0], to: ['b + c', 0], color: 'gris' },
            { from: [0, 'a'], to: ['b + c', 'a'], color: 'gris' },
            { from: ['b', 0], to: ['b', 'a'], color: 'gris' },
          ],
          alt: `Un rectángulo de alto a y ancho b más c, dividido en una parte azul de ancho b y una parte naranja de ancho c.`,
        }),
        readouts: [
          { label: r`$a \cdot (b + c)$`, expr: 'a*(b + c)', decimals: 0 },
          { label: r`\azul{$a \cdot b$} $+$ \naranja{$a \cdot c$}`, expr: 'a*b + a*c', decimals: 0 },
        ],
        prompt: r`El rectángulo mide $a$ de alto y $b + c$ de ancho; la parte \azul{azul} tiene ancho $b$ y la \naranja{naranja} ancho $c$. Cambia $a$, $b$ y $c$: ¿las dos lecturas coinciden siempre?`,
      },
    },

    formulas: [
      r`a + b = b + a \qquad a \cdot b = b \cdot a`,
      r`(a + b) + c = a + (b + c)`,
      r`a \cdot (b + c) = a \cdot b + a \cdot c`,
      r`a + 0 = a \qquad a \cdot 1 = a`,
      r`a + (-a) = 0 \qquad a \cdot \frac{1}{a} = 1 \quad (a \neq 0)`,
    ],

    mistakes: [
      {
        wrong: r`$8 - 3 = 3 - 8$`,
        right: r`$8 - 3 = 5$ pero $3 - 8 = -5$`,
        why: r`Solo la suma y la multiplicación son conmutativas. Al restar, cambiar el orden cambia el resultado (su signo).`,
      },
      {
        wrong: r`$2 \cdot (3 + 4) = 2 \cdot 3 + 4$`,
        right: r`$2 \cdot (3 + 4) = 2 \cdot 3 + 2 \cdot 4 = 14$`,
        why: r`El factor que multiplica al paréntesis debe repartirse entre **todos** los términos de adentro, no solo el primero.`,
      },
      {
        wrong: r`$\frac{12}{2 + 4} = \frac{12}{2} + \frac{12}{4}$`,
        right: r`$\frac{12}{2 + 4} = \frac{12}{6} = 2$`,
        why: r`La distributiva reparte un factor que multiplica a una suma; no permite repartir un denominador. De hecho $\frac{12}{2} + \frac{12}{4} = 9 \neq 2$.`,
      },
    ],

    realWorld: r`Calcular mentalmente $7 \cdot 98$ como $700 - 14$, sumar una cuenta en otro orden para comprobarla o repartir una compra entre varias personas usa estas propiedades, aunque no lo notes.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'completar':
        return completar(rng, level);
      case 'calculo-mental':
        return calculoMental(rng, level);
      case 'falsa':
        return falsa(rng, level);
      default:
        return reconocer(rng, level);
    }
  },
});
