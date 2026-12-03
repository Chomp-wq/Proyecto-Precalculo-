/**
 * Unión, intersección e independencia.
 * P(A ∪ B), eventos independientes y probabilidad condicional.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, gcd, lcm, NAMES } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';

const VARIANTS = ['union', 'independientes', 'condicional', 'verificar'] as const;
type Variant = (typeof VARIANTS)[number];

const frac = (n: number, d = 1): Frac => Frac.of(n, d);
/** Fracción en LaTeX (reducida). */
const T = (f: Frac): string => fmt.num(f);
/** Fracción entre paréntesis para sintaxis del motor (oráculos). */
const X = (f: Frac): string => `(${f.toExpr()})`;
/** Respuesta fraccionaria a partir de un `Frac`. */
const fracAns = (f: Frac) => ans.frac(f.n, f.d);

/* -------------------------------------------------------------------------- */
/*  Variante 1: unión                                                          */
/* -------------------------------------------------------------------------- */

const SURVEY = [
  { group: 'estudiantes', subject: 'un estudiante', a: 'practican fútbol', b: 'practican natación', both: 'practican los dos deportes', either: 'practique fútbol, natación o ambos' },
  { group: 'personas', subject: 'una persona', a: 'tienen perro', b: 'tienen gato', both: 'tienen las dos mascotas', either: 'tenga perro, gato o ambos' },
  { group: 'estudiantes', subject: 'un estudiante', a: 'hablan inglés', b: 'hablan francés', both: 'hablan los dos idiomas', either: 'hable inglés, francés o ambos' },
  { group: 'clientes', subject: 'un cliente', a: 'compraron pan', b: 'compraron leche', both: 'compraron los dos productos', either: 'haya comprado pan, leche o ambos' },
  { group: 'empleados', subject: 'un empleado', a: 'usan bicicleta', b: 'usan transporte público', both: 'usan los dos medios', either: 'use bicicleta, transporte público o ambos' },
];

const PROB_CTX = [
  { intro: 'Al elegir un hogar al azar', a: 'tenga perro', b: 'tenga gato', both: 'tenga las dos mascotas', either: 'tenga perro, gato o ambos' },
  { intro: 'Al elegir un estudiante de una preparatoria', a: 'estudie inglés', b: 'estudie francés', both: 'estudie los dos idiomas', either: 'estudie inglés, francés o ambos' },
  { intro: 'Al elegir un día del año al azar en cierta ciudad', a: 'llueva', b: 'haga viento', both: 'llueva y haga viento a la vez', either: 'llueva, haga viento o ocurran las dos cosas' },
  { intro: 'Al elegir una pieza de la producción de una fábrica', a: 'tenga defecto de pintura', b: 'tenga defecto de medida', both: 'tenga los dos defectos', either: 'tenga al menos un defecto' },
];

const DECK = [
  { a: 'sea corazón', nA: 13, b: 'sea figura (J, Q o K)', nB: 12, nAB: 3, why: 'las 3 figuras de corazones (J, Q y K)' },
  { a: 'sea carta roja', nA: 26, b: 'sea figura (J, Q o K)', nB: 12, nAB: 6, why: 'las 3 figuras de corazones y las 3 de diamantes' },
  { a: 'sea espada', nA: 13, b: 'sea as', nB: 4, nAB: 1, why: 'el as de espadas' },
  { a: 'sea carta negra', nA: 26, b: 'sea as', nB: 4, nAB: 2, why: 'el as de espadas y el as de tréboles' },
  { a: 'sea corazón', nA: 13, b: 'sea rey', nB: 4, nAB: 1, why: 'el rey de corazones' },
  { a: 'sea diamante', nA: 13, b: 'sea figura (J, Q o K)', nB: 12, nAB: 3, why: 'las 3 figuras de diamantes (J, Q y K)' },
];

/** Cuentas a, b, c (con c = intersección) sobre un total D. */
function pickCounts(rng: Rng, D: number, maxExtra: number): { a: number; b: number; c: number } {
  for (let i = 0; i < 200; i++) {
    const c = rng.int(1, 6);
    const a = c + rng.int(1, maxExtra);
    const b = c + rng.int(1, maxExtra);
    if (a + b - c <= D - 2 && a !== b) return { a, b, c };
  }
  return { a: 7, b: 5, c: 2 };
}

function union(rng: Rng, level: Level): Problem {
  if (level === 1) return unionConteos(rng);
  if (level === 2) return unionProbs(rng);
  const kind = rng.pick(['faltante', 'baraja', 'fichas'] as const);
  if (kind === 'faltante') return unionFaltante(rng);
  if (kind === 'baraja') return unionBaraja(rng);
  return unionFichas(rng);
}

function unionConteos(rng: Rng): Problem {
  const ctx = rng.pick(SURVEY);
  const N = rng.pick([20, 25, 30, 40, 50]);
  const { a, b, c } = pickCounts(rng, N, 10);
  const u = a + b - c;
  const P = frac(u, N);
  return {
    variant: 'union',
    statement: r`En un grupo de $${N}$ ${ctx.group}, $${a}$ ${ctx.a}, $${b}$ ${ctx.b} y $${c}$ ${ctx.both}. (Quienes están en los dos grupos se cuentan en cada uno de los dos primeros números.) Si se elige ${ctx.subject} al azar, ¿cuál es la probabilidad de que ${ctx.either}? Escribe la respuesta como fracción simplificada.`,
    answer: fracAns(P),
    oracle: { kind: 'value', expr: `(${a} + ${b} - ${c})/${N}` },
    seconds: 70,
    hints: [
      r`Si sumas $${a} + ${b}$, a quienes están en los dos grupos los cuentas dos veces. ¿Qué debes hacer con ellos?`,
      r`La probabilidad es (casos favorables) entre (casos posibles); los casos posibles son los $${N}$ ${ctx.group}.`,
    ],
    solution: [
      step(r`Llama $A$ al grupo de quienes ${ctx.a} y $B$ al de quienes ${ctx.b}. Quienes están en los dos aparecen en la cuenta de $A$ y en la de $B$: si solo sumaras, los contarías dos veces, así que se resta una vez la intersección.`),
      step(
        r`Cuenta cuántos ${ctx.group} están en al menos un grupo: suma y resta la intersección.`,
        r`n(A \cup B) = ${a} + ${b} - ${c} = ${u}`,
        { prompt: r`¿Cuántos ${ctx.group} están en al menos uno de los dos grupos?`, answer: ans.num(u) },
      ),
      step(r`Divide entre el total de ${ctx.group} y simplifica.`, r`P(A \cup B) = \frac{${u}}{${N}}${P.d === N ? '' : r` = ${T(P)}`}`),
    ],
  };
}

function unionProbs(rng: Rng): Problem {
  const ctx = rng.pick(PROB_CTX);
  const D = rng.pick([10, 12, 15, 20, 24, 30, 36, 40]);
  const { a, b, c } = pickCounts(rng, D, Math.floor(D / 3));
  const pa = frac(a, D), pb = frac(b, D), pc = frac(c, D);
  const P = frac(a + b - c, D);
  return {
    variant: 'union',
    statement: r`${ctx.intro}, la probabilidad de que ${ctx.a} es $${T(pa)}$, la de que ${ctx.b} es $${T(pb)}$ y la de que ${ctx.both} es $${T(pc)}$. ¿Cuál es la probabilidad de que ${ctx.either}? Escribe la respuesta como fracción simplificada.`,
    answer: fracAns(P),
    oracle: { kind: 'value', expr: `${X(pa)} + ${X(pb)} - ${X(pc)}` },
    seconds: 90,
    hints: [
      r`Llama $A$ y $B$ a los dos eventos. «O» corresponde a la unión: $P(A \cup B) = P(A) + P(B) - P(A \cap B)$.`,
      r`Para sumar y restar fracciones, llévalas a un denominador común.`,
    ],
    solution: [
      step(
        r`Traduce los datos: $A$ es que ${ctx.a}, $B$ es que ${ctx.b}, y «los dos a la vez» es la intersección.`,
        r`P(A) = ${T(pa)}, \quad P(B) = ${T(pb)}, \quad P(A \cap B) = ${T(pc)}`,
      ),
      step(
        r`Usa la fórmula de la unión. Se resta la intersección porque ese caso ya está dentro de $P(A)$ y de $P(B)$ y se contaría dos veces.`,
        r`P(A \cup B) = P(A) + P(B) - P(A \cap B) = ${T(pa)} + ${T(pb)} - ${T(pc)}`,
      ),
      step(
        r`Pasa todo al denominador $${D}$ y opera los numeradores.`,
        r`P(A \cup B) = \frac{${a} + ${b} - ${c}}{${D}} = \frac{${a + b - c}}{${D}}`,
        { prompt: r`¿Cuánto vale $${a} + ${b} - ${c}$?`, answer: ans.num(a + b - c) },
      ),
      step(r`Simplifica la fracción.`, r`P(A \cup B) = ${T(P)}`),
    ],
  };
}

function unionFaltante(rng: Rng): Problem {
  const D = rng.pick([12, 15, 20, 24, 30, 36, 40]);
  const { a, b, c } = pickCounts(rng, D, Math.floor(D / 3));
  const pa = frac(a, D), pb = frac(b, D), pu = frac(a + b - c, D), pc = frac(c, D);
  return {
    variant: 'union',
    statement: r`Para dos eventos $A$ y $B$ se sabe que $P(A) = ${T(pa)}$, $P(B) = ${T(pb)}$ y $P(A \cup B) = ${T(pu)}$. Calcula $P(A \cap B)$. Escribe la respuesta como fracción simplificada.`,
    answer: fracAns(pc),
    oracle: { kind: 'value', expr: `${X(pa)} + ${X(pb)} - ${X(pu)}` },
    seconds: 100,
    hints: [
      r`Parte de $P(A \cup B) = P(A) + P(B) - P(A \cap B)$ y despeja la intersección.`,
      r`Tras despejar, $P(A \cap B) = P(A) + P(B) - P(A \cup B)$. Usa un denominador común.`,
    ],
    solution: [
      step(r`Escribe la fórmula de la unión.`, r`P(A \cup B) = P(A) + P(B) - P(A \cap B)`),
      step(
        r`Despeja la incógnita: suma $P(A \cap B)$ en los dos lados y resta $P(A \cup B)$.`,
        r`P(A \cap B) = P(A) + P(B) - P(A \cup B)`,
      ),
      step(
        r`Sustituye con denominador común $${D}$.`,
        r`P(A \cap B) = ${T(pa)} + ${T(pb)} - ${T(pu)} = \frac{${a} + ${b} - ${a + b - c}}{${D}}`,
        { prompt: r`¿Cuánto vale $${a} + ${b} - ${a + b - c}$?`, answer: ans.num(c) },
      ),
      step(r`Simplifica.`, r`P(A \cap B) = \frac{${c}}{${D}}${pc.d === D ? '' : r` = ${T(pc)}`}`),
    ],
  };
}

function unionBaraja(rng: Rng): Problem {
  const e = rng.pick(DECK);
  const u = e.nA + e.nB - e.nAB;
  const P = frac(u, 52);
  return {
    variant: 'union',
    statement: r`Se elige una carta al azar de una baraja de $52$ cartas (cuatro palos de $13$ cartas cada uno: corazones y diamantes son rojos; tréboles y espadas, negros; hay $12$ figuras, que son J, Q y K). ¿Cuál es la probabilidad de que la carta ${e.a} o ${e.b}? Escribe la respuesta como fracción simplificada.`,
    answer: fracAns(P),
    oracle: { kind: 'value', expr: `(${e.nA} + ${e.nB} - ${e.nAB})/52` },
    seconds: 90,
    hints: [
      r`Llama $A$ y $B$ a los dos eventos y cuenta cuántas cartas cumplen cada uno.`,
      r`Algunas cartas cumplen los dos eventos a la vez. Cuéntalas aparte para no sumarlas dos veces.`,
    ],
    solution: [
      step(
        r`Cuenta las cartas de cada evento y las que cumplen los dos. Las que están en los dos eventos son ${e.why}.`,
        r`n(A) = ${e.nA}, \quad n(B) = ${e.nB}, \quad n(A \cap B) = ${e.nAB}`,
      ),
      step(
        r`Aplica la fórmula de la unión con probabilidades, todas sobre $52$ cartas.`,
        r`P(A \cup B) = \frac{${e.nA}}{52} + \frac{${e.nB}}{52} - \frac{${e.nAB}}{52}`,
      ),
      step(
        r`Opera los numeradores.`,
        r`P(A \cup B) = \frac{${e.nA} + ${e.nB} - ${e.nAB}}{52} = \frac{${u}}{52}`,
        { prompt: r`¿Cuántas cartas cumplen al menos uno de los dos eventos?`, answer: ans.num(u) },
      ),
      step(r`Simplifica.`, r`P(A \cup B) = ${T(P)}`),
    ],
  };
}

function unionFichas(rng: Rng): Problem {
  let N = 30, m1 = 4, m2 = 6;
  for (let i = 0; i < 100; i++) {
    N = rng.int(20, 60);
    [m1, m2] = rng.pickN([2, 3, 4, 5, 6, 7, 8, 9], 2);
    if (m1 > m2) [m1, m2] = [m2, m1];
    if (m2 % m1 === 0) continue;
    if (Math.floor(N / lcm(m1, m2)) < 1) continue;
    break;
  }
  const L = lcm(m1, m2);
  const nA = Math.floor(N / m1), nB = Math.floor(N / m2), nAB = Math.floor(N / L);
  const u = nA + nB - nAB;
  const P = frac(u, N);
  return {
    variant: 'union',
    statement: r`Una urna contiene fichas numeradas del $1$ al $${N}$. Se saca una ficha al azar. ¿Cuál es la probabilidad de que su número sea múltiplo de $${m1}$ o múltiplo de $${m2}$? Escribe la respuesta como fracción simplificada.`,
    answer: fracAns(P),
    oracle: { kind: 'value', expr: `(${nA} + ${nB} - ${nAB})/${N}` },
    seconds: 110,
    hints: [
      r`Cuenta por separado los múltiplos de $${m1}$ y los de $${m2}$; después piensa qué números se contaron en las dos listas.`,
      r`Un número es múltiplo de $${m1}$ y de $${m2}$ a la vez si y solo si es múltiplo de su mínimo común múltiplo.`,
    ],
    solution: [
      step(
        r`Los múltiplos de $${m1}$ hasta $${N}$ son $${m1}, ${2 * m1}, \ldots$; hay $\lfloor ${N}/${m1} \rfloor$ de ellos.`,
        r`n(A) = ${nA}`,
        { prompt: r`¿Cuántos múltiplos de $${m1}$ hay entre $1$ y $${N}$?`, answer: ans.num(nA) },
      ),
      step(r`Igual con los múltiplos de $${m2}$.`, r`n(B) = \lfloor ${N}/${m2} \rfloor = ${nB}`),
      step(
        r`Un número en ambas listas es múltiplo de $${m1}$ y de $${m2}$, es decir, múltiplo de $\text{mcm}(${m1}, ${m2}) = ${L}$.`,
        r`n(A \cap B) = \lfloor ${N}/${L} \rfloor = ${nAB}`,
        { prompt: r`¿Cuántos múltiplos de $${L}$ hay entre $1$ y $${N}$?`, answer: ans.num(nAB) },
      ),
      step(
        r`Aplica la fórmula de la unión y simplifica.`,
        r`P(A \cup B) = \frac{${nA} + ${nB} - ${nAB}}{${N}} = \frac{${u}}{${N}}${P.d === N ? '' : r` = ${T(P)}`}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: independientes                                                 */
/* -------------------------------------------------------------------------- */

interface Device {
  action: string;
  events: { text: string; p: Frac }[];
}

const COIN: Device = {
  action: 'se lanza una moneda justa',
  events: [
    { text: 'salga cara', p: frac(1, 2) },
    { text: 'salga sello', p: frac(1, 2) },
  ],
};
const DIE: Device = {
  action: 'se lanza un dado justo de seis caras',
  events: [
    { text: 'el dado marque un número par', p: frac(1, 2) },
    { text: 'el dado marque un múltiplo de 3', p: frac(1, 3) },
    { text: 'el dado marque un número mayor que 4', p: frac(1, 3) },
    { text: 'el dado marque 6', p: frac(1, 6) },
    { text: 'el dado marque un número distinto de 6', p: frac(5, 6) },
  ],
};
const SPINNER: Device = {
  action: 'se gira una ruleta con ocho sectores iguales numerados del 1 al 8',
  events: [
    { text: 'la ruleta se detenga en un número mayor que 5', p: frac(3, 8) },
    { text: 'la ruleta se detenga en un múltiplo de 4', p: frac(1, 4) },
    { text: 'la ruleta se detenga en un número impar', p: frac(1, 2) },
    { text: 'la ruleta se detenga en el 7', p: frac(1, 8) },
  ],
};

const TASKS = [
  'resolver un problema de matemáticas',
  'encestar un tiro libre',
  'acertar en el blanco con un dardo',
  'armar un rompecabezas en menos de diez minutos',
];

const PROBS_LOW = [frac(1, 2), frac(1, 3), frac(2, 3), frac(1, 4), frac(3, 4), frac(1, 5), frac(2, 5), frac(3, 5), frac(4, 5)];
const PROBS_ALL = [...PROBS_LOW, frac(1, 6), frac(5, 6), frac(3, 10), frac(7, 10), frac(9, 10)];

function independientes(rng: Rng, level: Level): Problem {
  if (level === 1) return independientesAparatos(rng);
  return independientesPersonas(rng, level);
}

function independientesAparatos(rng: Rng): Problem {
  const [d1, d2] = rng.pickN([COIN, DIE, SPINNER], 2);
  // La moneda va primero cuando aparece, para que la redacción fluya.
  const first = d1 === COIN || d2 !== COIN ? d1 : d2;
  const second = first === d1 ? d2 : d1;
  const e1 = rng.pick(first.events);
  const e2 = rng.pick(second.events);
  const P = e1.p.mul(e2.p);
  return {
    variant: 'independientes',
    statement: r`En un experimento ${first.action} y ${second.action}. Los dos resultados son independientes. ¿Cuál es la probabilidad de que ${e1.text} y ${e2.text}? Escribe la respuesta como fracción simplificada.`,
    answer: fracAns(P),
    oracle: { kind: 'value', expr: `${X(e1.p)} * ${X(e2.p)}` },
    seconds: 50,
    hints: [
      r`Como los resultados no se influyen, la probabilidad de que ocurran los dos es el producto de las probabilidades.`,
      r`Calcula primero cada probabilidad por separado (casos favorables entre casos posibles de ese aparato).`,
    ],
    solution: [
      step(
        r`Calcula la probabilidad de cada evento por separado. Llama $A$ al primero (que ${e1.text}) y $B$ al segundo (que ${e2.text}).`,
        r`P(A) = ${T(e1.p)}, \quad P(B) = ${T(e2.p)}`,
      ),
      step(
        r`Los eventos son independientes, así que $P(A \cap B) = P(A) \cdot P(B)$: se multiplican las probabilidades.`,
        r`P(A \cap B) = ${T(e1.p)} \cdot ${T(e2.p)}`,
      ),
      step(r`Multiplica numeradores y denominadores, y simplifica.`, r`P(A \cap B) = ${T(P)}`),
    ],
  };
}

type IndKind = 'ambos' | 'ninguno' | 'al-menos-uno' | 'exactamente-uno' | 'todos';

function independientesPersonas(rng: Rng, level: Level): Problem {
  const kind: IndKind =
    level === 2 ? rng.pick(['ambos', 'ninguno'] as const) : rng.pick(['al-menos-uno', 'exactamente-uno', 'al-menos-uno', 'todos'] as const);
  const n = level === 3 && (kind === 'al-menos-uno' || kind === 'todos') && rng.bool(0.5) ? 3 : 2;
  const names = rng.pickN(NAMES, n);
  const pool = level === 2 ? PROBS_LOW : PROBS_ALL;
  const ps = rng.pickN(pool, n);
  const task = rng.pick(TASKS);
  const qs = ps.map((p) => frac(1).sub(p));

  const probsText =
    n === 2
      ? r`la probabilidad de que ${names[0]} lo logre es $${T(ps[0])}$ y la de que ${names[1]} lo logre es $${T(ps[1])}$`
      : r`la probabilidad de que ${names[0]} lo logre es $${T(ps[0])}$, la de ${names[1]} es $${T(ps[1])}$ y la de ${names[2]} es $${T(ps[2])}$`;
  const who = n === 2 ? 'los dos' : 'los tres';
  const askText: Record<IndKind, string> = {
    ambos: 'ambos lo logren',
    ninguno: 'ninguno de los dos lo logre',
    'al-menos-uno': n === 2 ? 'al menos uno de los dos lo logre' : 'al menos uno de los tres lo logre',
    'exactamente-uno': 'exactamente uno de los dos lo logre',
    todos: `${who} lo logren`,
  };
  const prod = (xs: Frac[]): Frac => xs.reduce((a, b) => a.mul(b), frac(1));
  const prodTex = (xs: Frac[]): string => xs.map((x) => (x.isInt() ? T(x) : T(x))).join(r` \cdot `);

  let P: Frac;
  let oracleExpr: string;
  let solution: Problem['solution'];
  const nameList = n === 2 ? `${names[0]} y ${names[1]}` : `${names[0]}, ${names[1]} y ${names[2]}`;
  const intro = step(
    r`Llama $A_i$ al evento «la persona $i$ lo logra». Como intentan cada quien por su cuenta, los eventos son independientes y las probabilidades se multiplican.`,
  );

  if (kind === 'ambos' || kind === 'todos') {
    P = prod(ps);
    oracleExpr = ps.map(X).join(' * ');
    const den = ps.reduce((a, p) => a * p.d, 1);
    solution = [
      intro,
      step(
        r`Multiplica las probabilidades de que cada una de las personas lo logre.`,
        r`P = ${prodTex(ps)}`,
      ),
      step(
        r`Multiplica numeradores entre sí y denominadores entre sí.`,
        r`P = \frac{${ps.map((p) => p.n).join(r` \cdot `)}}{${ps.map((p) => p.d).join(r` \cdot `)}} = \frac{${ps.reduce((a, p) => a * p.n, 1)}}{${den}}`,
        { prompt: r`¿Cuánto vale el producto de los denominadores?`, answer: ans.num(den) },
      ),
      step(r`Simplifica.`, r`P = ${T(P)}`),
    ];
  } else if (kind === 'ninguno') {
    P = prod(qs);
    oracleExpr = qs.map(X).join(' * ');
    solution = [
      intro,
      step(
        r`«No lo logra» es el complemento de «lo logra»: su probabilidad es $1$ menos la de lograrlo.`,
        r`P(\text{no}) = ${qs.map((q, i) => r`1 - ${T(ps[i])} = ${T(q)}`).join(', \\quad ')}`,
        { prompt: r`¿Cuál es la probabilidad de que ${names[0]} no lo logre?`, answer: fracAns(qs[0]) },
      ),
      step(r`Los dos fallos son independientes: se multiplican.`, r`P = ${prodTex(qs)}`),
      step(r`Simplifica.`, r`P = ${T(P)}`),
    ];
  } else if (kind === 'al-menos-uno') {
    const none = prod(qs);
    P = frac(1).sub(none);
    oracleExpr = `1 - ${qs.map(X).join(' * ')}`;
    solution = [
      intro,
      step(
        r`«Al menos uno» es lo contrario de «ninguno». Es más fácil calcular «ninguno» y restar de $1$.`,
        r`P(\text{al menos uno}) = 1 - P(\text{ninguno})`,
      ),
      step(
        r`Calcula $P(\text{ninguno})$: cada quien falla con probabilidad $1 - p$, y los fallos son independientes.`,
        r`P(\text{ninguno}) = ${prodTex(qs)} = ${T(none)}`,
        { prompt: r`¿Cuál es la probabilidad de que ninguno lo logre?`, answer: fracAns(none) },
      ),
      step(r`Resta de $1$.`, r`P(\text{al menos uno}) = 1 - ${T(none)} = ${T(P)}`),
    ];
  } else {
    // exactamente uno (dos personas)
    const c1 = ps[0].mul(qs[1]);
    const c2 = qs[0].mul(ps[1]);
    P = c1.add(c2);
    oracleExpr = `${X(ps[0])} * ${X(qs[1])} + ${X(qs[0])} * ${X(ps[1])}`;
    solution = [
      intro,
      step(
        r`Hay dos casos que no pueden ocurrir a la vez: lo logra ${names[0]} y no ${names[1]}, o lo logra ${names[1]} y no ${names[0]}. Se calcula cada caso y se suman.`,
      ),
      step(
        r`Caso 1: ${names[0]} sí y ${names[1]} no. Caso 2: ${names[0]} no y ${names[1]} sí.`,
        r`\text{Caso 1: } ${T(ps[0])} \cdot ${T(qs[1])} = ${T(c1)}, \qquad \text{Caso 2: } ${T(qs[0])} \cdot ${T(ps[1])} = ${T(c2)}`,
        { prompt: r`¿Cuál es la probabilidad del caso 1 (${names[0]} sí y ${names[1]} no)?`, answer: fracAns(c1) },
      ),
      step(r`Suma los dos casos.`, r`P = ${T(c1)} + ${T(c2)} = ${T(P)}`),
    ];
  }

  return {
    variant: 'independientes',
    statement: r`${nameList} intentan, cada quien por su cuenta, ${task}; sus intentos son independientes. Se sabe que ${probsText}. ¿Cuál es la probabilidad de que ${askText[kind]}? Escribe la respuesta como fracción simplificada.`,
    answer: fracAns(P),
    oracle: { kind: 'value', expr: oracleExpr },
    seconds: level === 2 ? 80 : 130,
    hints:
      kind === 'ambos' || kind === 'todos'
        ? [r`Para eventos independientes, $P(A \cap B) = P(A) \cdot P(B)$. Extiende la idea a todas las personas.`]
        : kind === 'ninguno'
          ? [r`Primero calcula la probabilidad de que cada persona NO lo logre (complemento), y luego multiplica.`]
          : kind === 'al-menos-uno'
            ? [r`Es más corto calcular el complemento: la probabilidad de que ninguno lo logre. Luego resta de $1$.`]
            : [r`Separa en dos casos que no se traslapan y suma sus probabilidades. En cada caso multiplica (son independientes).`],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: condicional                                                    */
/* -------------------------------------------------------------------------- */

interface Cat {
  short: string;
  /** Forma indicativa («aprobó el examen»), para «si se sabe que…». */
  ind: string;
  /** Forma subjuntiva («haya aprobado el examen»), para «la probabilidad de que…». */
  sub: string;
}
interface CondCtx {
  group: string;
  subject: string;
  rows: [Cat, Cat];
  cols: [Cat, Cat];
}

const COND_CTX: CondCtx[] = [
  {
    group: 'estudiantes de un curso',
    subject: 'un estudiante',
    rows: [
      { short: 'Aprobó', ind: 'aprobó el examen', sub: 'haya aprobado el examen' },
      { short: 'Reprobó', ind: 'reprobó el examen', sub: 'haya reprobado el examen' },
    ],
    cols: [
      { short: 'Con guía', ind: 'estudió con la guía', sub: 'haya estudiado con la guía' },
      { short: 'Sin guía', ind: 'no estudió con la guía', sub: 'no haya estudiado con la guía' },
    ],
  },
  {
    group: 'empleados de una empresa',
    subject: 'un empleado',
    rows: [
      { short: 'Auto', ind: 'va al trabajo en auto', sub: 'vaya al trabajo en auto' },
      { short: 'Transporte público', ind: 'va al trabajo en transporte público', sub: 'vaya al trabajo en transporte público' },
    ],
    cols: [
      { short: 'Cerca', ind: 'vive a menos de 10 km del trabajo', sub: 'viva a menos de 10 km del trabajo' },
      { short: 'Lejos', ind: 'vive a 10 km o más del trabajo', sub: 'viva a 10 km o más del trabajo' },
    ],
  },
  {
    group: 'personas encuestadas',
    subject: 'una persona',
    rows: [
      { short: 'Con suscripción', ind: 'tiene suscripción de música', sub: 'tenga suscripción de música' },
      { short: 'Sin suscripción', ind: 'no tiene suscripción de música', sub: 'no tenga suscripción de música' },
    ],
    cols: [
      { short: 'Menor de 30', ind: 'es menor de 30 años', sub: 'sea menor de 30 años' },
      { short: '30 o más', ind: 'tiene 30 años o más', sub: 'tenga 30 años o más' },
    ],
  },
  {
    group: 'piezas fabricadas en un día',
    subject: 'una pieza',
    rows: [
      { short: 'Defectuosa', ind: 'salió defectuosa', sub: 'haya salido defectuosa' },
      { short: 'Sin defectos', ind: 'salió sin defectos', sub: 'haya salido sin defectos' },
    ],
    cols: [
      { short: 'Máquina 1', ind: 'la fabricó la máquina 1', sub: 'la haya fabricado la máquina 1' },
      { short: 'Máquina 2', ind: 'la fabricó la máquina 2', sub: 'la haya fabricado la máquina 2' },
    ],
  },
];

function condicional(rng: Rng, level: Level): Problem {
  if (level === 3) {
    const k = rng.pick(['tabla', 'conjunta', 'multiplicacion'] as const);
    if (k === 'conjunta') return condConjunta(rng);
    if (k === 'multiplicacion') return condMultiplicacion(rng);
    return condTabla(rng, level);
  }
  return condTabla(rng, level);
}

function condTabla(rng: Rng, level: Level): Problem {
  const ctx = rng.pick(COND_CTX);
  const lo = level === 1 ? 3 : 4;
  const hi = level === 1 ? 20 : 40;
  let a = 0, b = 0, c = 0, d = 0;
  for (let i = 0; i < 100; i++) {
    a = rng.int(lo, hi);
    b = rng.int(lo, hi);
    c = rng.int(lo, hi);
    d = rng.int(lo, hi);
    break;
  }
  // cells[i][j]: fila i (A / no A), columna j (B / no B)
  const cells = [
    [a, b],
    [c, d],
  ];
  const rowTot = [a + b, c + d];
  const colTot = [a + c, b + d];
  const N = a + b + c + d;

  // Condición y objetivo: en dimensiones distintas.
  const condIsCol = level === 1 ? true : rng.bool();
  const condIdx = level === 1 ? 0 : rng.int(0, 1);
  const tgtIdx = level === 1 ? rng.int(0, 1) : rng.int(0, 1);
  const cond = condIsCol ? ctx.cols[condIdx] : ctx.rows[condIdx];
  const tgt = condIsCol ? ctx.rows[tgtIdx] : ctx.cols[tgtIdx];
  const num = condIsCol ? cells[tgtIdx][condIdx] : cells[condIdx][tgtIdx];
  const den = condIsCol ? colTot[condIdx] : rowTot[condIdx];
  const P = frac(num, den);
  const lineWord = condIsCol ? 'columna' : 'fila';

  const showTotals = level === 1;
  const fig = table({
    headers: showTotals ? ['', ctx.cols[0].short, ctx.cols[1].short, 'Total'] : ['', ctx.cols[0].short, ctx.cols[1].short],
    rows: showTotals
      ? [
          [ctx.rows[0].short, `${a}`, `${b}`, `${rowTot[0]}`],
          [ctx.rows[1].short, `${c}`, `${d}`, `${rowTot[1]}`],
          ['Total', `${colTot[0]}`, `${colTot[1]}`, `${N}`],
        ]
      : [
          [ctx.rows[0].short, `${a}`, `${b}`],
          [ctx.rows[1].short, `${c}`, `${d}`],
        ],
    alt: `Tabla de doble entrada con ${N} ${ctx.group}. Filas: ${ctx.rows[0].short} y ${ctx.rows[1].short}. Columnas: ${ctx.cols[0].short} y ${ctx.cols[1].short}. Las cuatro casillas valen ${a}, ${b}, ${c} y ${d}.`,
  });

  return {
    variant: 'condicional',
    statement: r`La tabla reparte a ${N} ${ctx.group}. Se elige ${ctx.subject} al azar. Si se sabe que ${cond.ind}, ¿cuál es la probabilidad de que ${tgt.sub}? Escribe la respuesta como fracción simplificada.`,
    figure: fig,
    answer: fracAns(P),
    oracle: { kind: 'value', expr: `(${num}/${N})/(${den}/${N})` },
    seconds: level === 1 ? 60 : 90,
    hints: [
      r`Como ya sabes que ${cond.ind}, solo importa esa ${lineWord} de la tabla: ahí está el nuevo total.`,
      r`$P(A \mid B) = \dfrac{\text{casos que cumplen A y B}}{\text{casos que cumplen B}}$.`,
    ],
    solution: [
      step(
        r`La condición «${cond.ind}» reduce el universo: ahora solo cuenta la ${lineWord} «${cond.short}». Suma sus casillas para obtener el nuevo total.`,
        condIsCol
          ? r`n(B) = ${cells[0][condIdx]} + ${cells[1][condIdx]} = ${den}`
          : r`n(B) = ${cells[condIdx][0]} + ${cells[condIdx][1]} = ${den}`,
        { prompt: r`¿Cuál es el nuevo total, es decir, cuántos casos hay en la ${lineWord} «${cond.short}»?`, answer: ans.num(den) },
      ),
      step(
        r`De esa ${lineWord}, cuenta los que además cumplen lo que se pide («${tgt.short}»): es la casilla donde se cruzan.`,
        r`n(A \cap B) = ${num}`,
      ),
      step(
        r`Divide. Es lo mismo que $\frac{P(A \cap B)}{P(B)}$, porque el total $${N}$ se cancela.`,
        r`P(A \mid B) = \frac{P(A \cap B)}{P(B)} = \frac{${num}/${N}}{${den}/${N}} = \frac{${num}}{${den}}${P.n === num ? '' : r` = ${T(P)}`}`,
      ),
    ],
  };
}

/** Elige A = renglón y B = columna de un contexto, con los textos para enunciar. */
function pickAB(rng: Rng): { ctx: CondCtx; A: Cat; B: Cat } {
  const ctx = rng.pick(COND_CTX);
  return { ctx, A: rng.pick(ctx.rows), B: rng.pick(ctx.cols) };
}

function condConjunta(rng: Rng): Problem {
  const { ctx, A, B } = pickAB(rng);
  const D = rng.pick([20, 24, 30, 36, 40, 60]);
  let b = 8, c = 3;
  for (let i = 0; i < 100; i++) {
    b = rng.int(6, Math.floor(D * 0.7));
    c = rng.int(2, b - 2);
    if (gcd(c, b) === 1 || rng.bool(0.3)) break;
  }
  const pB = frac(b, D), pAB = frac(c, D);
  const P = frac(c, b);
  return {
    variant: 'condicional',
    statement: r`Se elige ${ctx.subject} al azar. La probabilidad de que ${B.sub} es $${T(pB)}$, y la de que ${B.sub} y ${A.sub} a la vez es $${T(pAB)}$. Si se sabe que ${B.ind}, ¿cuál es la probabilidad de que ${A.sub}? Escribe la respuesta como fracción simplificada.`,
    answer: fracAns(P),
    oracle: { kind: 'value', expr: `${X(pAB)} / ${X(pB)}` },
    seconds: 100,
    hints: [
      r`Llama $B$ a la condición y $A$ a lo que se pide. Usa $P(A \mid B) = \dfrac{P(A \cap B)}{P(B)}$.`,
      r`Dividir entre una fracción es multiplicar por su inversa. Al final, simplifica.`,
    ],
    solution: [
      step(
        r`Identifica los datos. La condición es $B$ (${B.ind}) y lo que se pide es $A$ (${A.sub}).`,
        r`P(B) = ${T(pB)}, \qquad P(A \cap B) = ${T(pAB)}`,
      ),
      step(
        r`Usa la definición de probabilidad condicional: divide la probabilidad de la intersección entre la probabilidad de la condición, que es positiva.`,
        r`P(A \mid B) = \frac{P(A \cap B)}{P(B)} = \frac{${T(pAB)}}{${T(pB)}}`,
      ),
      step(
        r`Divide: multiplica por el inverso del denominador.`,
        r`P(A \mid B) = ${T(pAB)} \cdot ${T(pB.inv())}`,
        { prompt: r`¿Cuánto vale $${T(pAB)} \cdot ${T(pB.inv())}$?`, answer: fracAns(P) },
      ),
      step(r`El resultado ya está simplificado.`, r`P(A \mid B) = ${T(P)}`),
    ],
  };
}

function condMultiplicacion(rng: Rng): Problem {
  const { ctx, A, B } = pickAB(rng);
  const pool = [frac(1, 2), frac(1, 3), frac(2, 3), frac(1, 4), frac(3, 4), frac(1, 5), frac(2, 5), frac(3, 5), frac(4, 5), frac(1, 10), frac(3, 10)];
  const [pB, pAgB] = rng.pickN(pool, 2);
  const P = pB.mul(pAgB);
  return {
    variant: 'condicional',
    statement: r`Se elige ${ctx.subject} al azar. La probabilidad de que ${B.sub} es $${T(pB)}$. Si ${B.ind}, la probabilidad de que ${A.sub} es $${T(pAgB)}$. ¿Cuál es la probabilidad de que ${B.sub} y ${A.sub} a la vez? Escribe la respuesta como fracción simplificada.`,
    answer: fracAns(P),
    oracle: { kind: 'value', expr: `${X(pB)} * ${X(pAgB)}` },
    seconds: 80,
    hints: [
      r`De $P(A \mid B) = \dfrac{P(A \cap B)}{P(B)}$ se despeja $P(A \cap B) = P(B) \cdot P(A \mid B)$.`,
    ],
    solution: [
      step(
        r`Identifica: $B$ es la condición (${B.ind}), $A$ es lo que se pide (${A.sub}). Te dan $P(B)$ y $P(A \mid B)$, y piden $P(A \cap B)$.`,
        r`P(B) = ${T(pB)}, \qquad P(A \mid B) = ${T(pAgB)}`,
      ),
      step(
        r`Despeja la intersección en la definición de probabilidad condicional (regla del producto): primero ocurre $B$ y, dado eso, ocurre $A$.`,
        r`P(A \cap B) = P(B) \cdot P(A \mid B)`,
      ),
      step(
        r`Sustituye y multiplica.`,
        r`P(A \cap B) = ${T(pB)} \cdot ${T(pAgB)} = ${T(P)}`,
        { prompt: r`¿Cuánto vale el denominador del producto antes de simplificar?`, answer: ans.num(pB.d * pAgB.d) },
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: verificar independencia                                        */
/* -------------------------------------------------------------------------- */

function verificar(rng: Rng, level: Level): Problem {
  const wantIndep = rng.bool();
  let D = 20, a = 10, b = 4, c = 2;
  let found = false;
  for (let i = 0; i < 400 && !found; i++) {
    D = rng.pick([12, 16, 20, 24, 30, 36, 40]);
    a = rng.int(3, D - 3);
    b = rng.int(3, D - 3);
    if (a === b) continue;
    const lowC = Math.max(1, a + b - D + 1);
    const highC = Math.min(a, b) - 1;
    if (highC < lowC) continue;
    if (wantIndep) {
      if ((a * b) % D !== 0) continue;
      c = (a * b) / D;
      if (c >= lowC && c <= highC) found = true;
    } else {
      c = rng.int(lowC, highC);
      if (c * D !== a * b && Math.abs(c * D - a * b) <= D * 2) found = true;
    }
  }
  if (!found) {
    // Ejemplos seguros.
    D = 20;
    if (wantIndep) { a = 10; b = 4; c = 2; } else { a = 10; b = 8; c = 5; }
  }
  const independent = c * D === a * b;
  const pa = frac(a, D), pb = frac(b, D), pc = frac(c, D);
  const prod = pa.mul(pb);
  const yesNo = ans.trueFalse(independent);

  if (level === 3) {
    const pu = frac(a + b - c, D);
    return {
      variant: 'verificar',
      statement: r`Para dos eventos $A$ y $B$ se sabe que $P(A) = ${T(pa)}$, $P(B) = ${T(pb)}$ y $P(A \cup B) = ${T(pu)}$. Calcula $P(A \cap B)$ y $P(A) \cdot P(B)$ y decide si la afirmación «$A$ y $B$ son independientes» es verdadera o falsa. Escribe las fracciones simplificadas.`,
      answer: ans.multi([
        [r`$P(A \cap B) =$`, fracAns(pc)],
        [r`$P(A) \cdot P(B) =$`, fracAns(prod)],
        [r`$A$ y $B$ son independientes:`, yesNo],
      ]),
      oracle: [
        { kind: 'value', expr: `${X(pa)} + ${X(pb)} - ${X(pu)}`, part: 0 },
        { kind: 'value', expr: `${X(pa)} * ${X(pb)}`, part: 1 },
      ],
      seconds: 150,
      hints: [
        r`Despeja la intersección de $P(A \cup B) = P(A) + P(B) - P(A \cap B)$.`,
        r`Dos eventos son independientes exactamente cuando $P(A \cap B)$ es igual a $P(A) \cdot P(B)$.`,
      ],
      solution: [
        step(
          r`Obtén la intersección despejándola de la fórmula de la unión.`,
          r`P(A \cap B) = P(A) + P(B) - P(A \cup B) = ${T(pa)} + ${T(pb)} - ${T(pu)} = ${T(pc)}`,
          { prompt: r`¿Cuánto vale $P(A \cap B)$?`, answer: fracAns(pc) },
        ),
        step(r`Calcula el producto de las probabilidades individuales.`, r`P(A) \cdot P(B) = ${T(pa)} \cdot ${T(pb)} = ${T(prod)}`),
        step(
          r`Compara. Son independientes solo si $P(A \cap B) = P(A) \cdot P(B)$.`,
          independent
            ? r`${T(pc)} = ${T(prod)} \;\Rightarrow\; \text{independientes}`
            : r`${T(pc)} \neq ${T(prod)} \;\Rightarrow\; \text{no independientes}`,
        ),
      ],
    };
  }

  return {
    variant: 'verificar',
    statement: r`Para dos eventos $A$ y $B$ se sabe que $P(A) = ${T(pa)}$, $P(B) = ${T(pb)}$ y $P(A \cap B) = ${T(pc)}$. Calcula $P(A) \cdot P(B)$ y decide si la afirmación «$A$ y $B$ son independientes» es verdadera o falsa. Escribe la fracción simplificada.`,
    answer: ans.multi([
      [r`$P(A) \cdot P(B) =$`, fracAns(prod)],
      [r`$A$ y $B$ son independientes:`, yesNo],
    ]),
    oracle: { kind: 'value', expr: `${X(pa)} * ${X(pb)}`, part: 0 },
    seconds: 70,
    hints: [
      r`Dos eventos son independientes exactamente cuando $P(A \cap B) = P(A) \cdot P(B)$.`,
      r`Multiplica las dos probabilidades individuales y compara el resultado con el dato de la intersección (en forma simplificada).`,
    ],
    solution: [
      step(
        r`Calcula el producto de las probabilidades individuales.`,
        r`P(A) \cdot P(B) = ${T(pa)} \cdot ${T(pb)} = ${T(prod)}`,
        { prompt: r`¿Cuánto vale $P(A) \cdot P(B)$?`, answer: fracAns(prod) },
      ),
      step(
        r`Compara con la probabilidad de la intersección que te dieron.`,
        independent ? r`P(A \cap B) = ${T(pc)} = ${T(prod)}` : r`P(A \cap B) = ${T(pc)} \neq ${T(prod)}`,
      ),
      step(
        independent
          ? r`Coinciden, así que $A$ y $B$ **sí son independientes**: saber que ocurre uno no cambia la probabilidad del otro.`
          : r`No coinciden, así que $A$ y $B$ **no son independientes**: saber que ocurre uno sí cambia la probabilidad del otro.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'conteo-probabilidad/union-interseccion',

  lesson: {
    intro: r`Muchas preguntas de probabilidad combinan dos eventos: que ocurra $A$ **o** $B$ (unión), que ocurran **ambos** (intersección), o que ocurra $A$ **sabiendo que** ya ocurrió $B$ (condicional). La unión exige no contar dos veces lo que está en los dos eventos. Y cuando un evento no influye en el otro, son **independientes** y sus probabilidades se multiplican.`,

    visual: {
      text: r`En el diagrama de Venn, el círculo \azul{azul} es el evento $A$ (practicar fútbol) y el \rojo{rojo} es $B$ (practicar natación). La zona \morado{morada}, donde se traslapan, es la intersección $A \cap B$. Si sumas lo que hay dentro del círculo azul y dentro del rojo, la zona morada entra **dos veces**; por eso la unión se calcula
$$P(A \cup B) = \azul{P(A)} + \rojo{P(B)} - \morado{P(A \cap B)}.$$
En la tabla, la probabilidad condicional se ve como una **restricción**: si sabes que ocurrió $B$, solo miras la columna roja y preguntas qué fracción de ella es morada.`,
      figures: [
        {
          figure: graph({
            x: [-4, 4],
            y: [-3.2, 3.2],
            equalAspect: true,
            axes: false,
            grid: false,
            implicit: [
              { expr: '(x+1)^2+y^2-4', color: 'azul' },
              { expr: '(x-1)^2+y^2-4', color: 'rojo' },
            ],
            areas: [
              { expr: 'sqrt(4-(x-1)^2)', expr2: '-sqrt(4-(x-1)^2)', from: -1, to: 0, color: 'morado' },
              { expr: 'sqrt(4-(x+1)^2)', expr2: '-sqrt(4-(x+1)^2)', from: 0, to: 1, color: 'morado' },
            ],
            labels: [
              { x: -2, y: 0, text: r`7`, color: 'azul' },
              { x: 0, y: 0, text: r`5`, color: 'morado' },
              { x: 2, y: 0, text: r`4`, color: 'rojo' },
              { x: -2.3, y: 2.6, text: r`A`, color: 'azul' },
              { x: 2.3, y: 2.6, text: r`B`, color: 'rojo' },
              { x: 3, y: -2.7, text: r`\text{ninguno: } 4`, color: 'gris' },
            ],
            alt: `Diagrama de Venn de un grupo de veinte personas. Un círculo azul, A, tiene doce personas en total: siete solo en A y cinco en la zona de traslape, que está en morado. Un círculo rojo, B, tiene nueve en total: cuatro solo en B. Fuera de los dos círculos hay cuatro personas.`,
          }),
          caption: r`Unión: $\azul{7} + \morado{5} + \rojo{4} = 16$ personas, o bien $\azul{12} + \rojo{9} - \morado{5} = 16$. Entre $20$: $P(A \cup B) = \frac{16}{20} = \frac{4}{5}$.`,
        },
        {
          figure: table({
            headers: ['', r`\rojo{Natación}`, 'No natación', 'Total'],
            rows: [
              [r`Fútbol`, r`\morado{5}`, '7', '12'],
              [r`No fútbol`, r`\rojo{4}`, '4', '8'],
              [r`Total`, r`\rojo{9}`, '11', '20'],
            ],
            alt: `Tabla de doble entrada con veinte personas. Fútbol y natación: cinco; fútbol y no natación: siete; no fútbol y natación: cuatro; ninguno: cuatro. Totales: doce en fútbol, ocho sin fútbol, nueve en natación y once sin natación.`,
          }),
          caption: r`Sabiendo que practica natación, solo miras la columna \rojo{natación} ($\rojo{9}$ personas); de ellas, $\morado{5}$ practican fútbol: $P(\text{fútbol} \mid \text{natación}) = \frac{\morado{5}}{\rojo{9}}$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina un grupo de veinte personas. Doce practican fútbol y nueve practican natación. ¿Cuántas practican al menos uno de los dos deportes? ' +
        'Si sumas doce más nueve, te salen veintiuno, que es más que el grupo entero. ¿Qué pasó? Las personas que practican los dos deportes se contaron dos veces. Son cinco. ' +
        'Entonces se las quitas una vez: doce más nueve menos cinco, dieciséis. Esa es la regla de la unión: suma las dos probabilidades y resta la probabilidad de que ocurran juntos. ' +
        'Ahora, si dos eventos no se influyen, como una moneda y un dado, son independientes. En ese caso, la probabilidad de que ocurran los dos es simplemente la multiplicación de las probabilidades. ' +
        'Por último, la probabilidad condicional. Si ya sabes que alguien practica natación, tu mundo se reduce a esas nueve personas. De ellas, cinco practican fútbol. Entonces la probabilidad es cinco entre nueve. ' +
        'Fíjate: en la condicional, el denominador es el grupo que ya conoces.',
      mnemonic: 'Unión: sumo y quito lo repetido. Independientes: multiplico. Condicional: divido entre lo que ya sé.',
      selfTalk: 'Explica con tus palabras por qué, al sumar las probabilidades de dos eventos, hay que restar la probabilidad de que ocurran los dos.',
    },

    reading: {
      text: r`**Unión.** Para dos eventos $A$ y $B$ de un mismo espacio muestral,

$$P(A \cup B) = P(A) + P(B) - P(A \cap B).$$

$A \cup B$ es el evento «ocurre $A$, ocurre $B$ o ocurren ambos». Si $A$ y $B$ son **mutuamente excluyentes** ($A \cap B = \varnothing$), entonces $P(A \cap B) = 0$ y $P(A \cup B) = P(A) + P(B)$.

**Probabilidad condicional.** Si $P(B) > 0$, la probabilidad de $A$ dado $B$ es

$$P(A \mid B) = \frac{P(A \cap B)}{P(B)}.$$

De aquí se obtiene la **regla del producto**: $P(A \cap B) = P(B) \cdot P(A \mid B)$.

**Independencia.** Los eventos $A$ y $B$ son independientes si saber que ocurrió uno no cambia la probabilidad del otro, es decir, $P(A \mid B) = P(A)$. De forma equivalente,

$$P(A \cap B) = P(A) \cdot P(B).$$

**Procedimiento.**

1. Identifica los eventos $A$ y $B$ y los datos que te dan: $P(A)$, $P(B)$, $P(A \cap B)$ o una tabla de conteos.
2. Si piden «$A$ o $B$», aplica la fórmula de la unión. Si piden «$A$ y $B$» con eventos independientes, multiplica.
3. Si piden «$A$ dado $B$», restringe el universo a $B$: divide entre $P(B)$ (o entre el total de la fila o columna de $B$).
4. Para «al menos uno», suele ser más corto restar de $1$ la probabilidad de «ninguno».

**Notas.**

- Excluyentes e independientes **no** son lo mismo: si $P(A) > 0$ y $P(B) > 0$ y son excluyentes, $P(A \cap B) = 0 \neq P(A) P(B)$, así que son dependientes.
- En general $P(A \mid B) \neq P(B \mid A)$.`,
      terms: [
        { term: 'Intersección', def: r`$A \cap B$: el evento en que ocurren $A$ y $B$ a la vez.` },
        { term: 'Eventos independientes', def: r`Eventos tales que $P(A \cap B) = P(A) \cdot P(B)$; ocurrir uno no cambia la probabilidad del otro.` },
        { term: 'Probabilidad condicional', def: r`$P(A \mid B) = \dfrac{P(A \cap B)}{P(B)}$: probabilidad de $A$ sabiendo que ocurrió $B$.` },
        { term: 'Mutuamente excluyentes', def: r`Eventos que no pueden ocurrir a la vez: $P(A \cap B) = 0$.` },
      ],
    },

    kinesthetic: {
      activity: r`**Parte 1: el cuadrado de probabilidad.** En la exploración, el cuadrado completo representa todos los resultados posibles (área $1$). El evento $A$ es la franja \azul{azul} vertical de ancho $a$ y el evento $B$ es la franja \rojo{roja} horizontal de alto $b$. Antes de mover los deslizadores, **predice** qué área tendrá la zona donde se cruzan. Muévelos y compara con la lectura de $P(A \cap B)$. ¿Qué relación encuentras con $a$ y $b$? ¿Cómo cambia $P(A \cup B)$ y por qué siempre es menor que $a + b$?

**Parte 2: experimento.** Lanza una moneda y un dado $30$ veces y anota cuántas veces sale «cara» **y** un número mayor que $4$. Predice primero cuántas veces esperas ($\frac{1}{2} \cdot \frac{1}{3} \cdot 30 = 5$), cuenta y compara. Repite con «cara **o** mayor que $4$» usando la fórmula de la unión.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 0.1, max: 0.9, step: 0.1, value: 0.5 },
          { name: 'b', label: 'b', min: 0.1, max: 0.9, step: 0.1, value: 0.4 },
        ],
        graph: graph({
          x: [-0.15, 1.4],
          y: [-0.15, 1.3],
          equalAspect: true,
          grid: false,
          areas: [
            { expr: '1', expr2: '0', from: 0, to: 'a', color: 'azul' },
            { expr: 'b', expr2: '0', from: 0, to: 1, color: 'rojo' },
          ],
          segments: [
            { from: [0, 0], to: [1, 0], color: 'gris' },
            { from: [1, 0], to: [1, 1], color: 'gris' },
            { from: [1, 1], to: [0, 1], color: 'gris' },
            { from: [0, 1], to: [0, 0], color: 'gris' },
          ],
          labels: [
            { x: 'a/2', y: 1.1, text: r`A`, color: 'azul' },
            { x: 1.12, y: 'b/2', text: r`B`, color: 'rojo' },
          ],
          alt: `Un cuadrado de lado uno. Una franja azul vertical de ancho a, que representa el evento A, y una franja roja horizontal de altura b, que representa el evento B. Donde se cruzan, el rectángulo mide a por b.`,
        }),
        readouts: [
          { label: r`$P(A) = a$`, expr: 'a', decimals: 2 },
          { label: r`$P(B) = b$`, expr: 'b', decimals: 2 },
          { label: r`$P(A \cap B)$ (área del cruce)`, expr: 'a*b', decimals: 2 },
          { label: r`$P(A \cup B)$`, expr: 'a+b-a*b', decimals: 2 },
        ],
        prompt: r`La franja \azul{azul} mide $a$ de ancho y la \rojo{roja} mide $b$ de alto. Mueve $a$ y $b$ y observa el área del cruce y la de la unión.`,
      },
    },

    formulas: [
      r`P(A \cup B) = P(A) + P(B) - P(A \cap B)`,
      r`P(A \cap B) = P(A)\,P(B) \quad \text{(independientes)}`,
      r`P(A \mid B) = \dfrac{P(A \cap B)}{P(B)}, \quad P(B) > 0`,
      r`P(A \cap B) = P(B)\,P(A \mid B)`,
    ],

    mistakes: [
      {
        wrong: r`Con $P(A) = 0.7$, $P(B) = 0.6$ y $P(A \cap B) = 0.4$: $P(A \cup B) = 0.7 + 0.6 = 1.3$.`,
        right: r`$P(A \cup B) = 0.7 + 0.6 - 0.4 = 0.9$.`,
        why: r`Se olvidó restar la intersección, que se contó en $P(A)$ y en $P(B)$. Una probabilidad nunca pasa de $1$: si te sale mayor, revisa.`,
      },
      {
        wrong: r`Si $A$ y $B$ son mutuamente excluyentes, entonces son independientes.`,
        right: r`Si $P(A) > 0$ y $P(B) > 0$ y son excluyentes, son **dependientes**.`,
        why: r`Excluyentes significa $P(A \cap B) = 0$; independientes significa $P(A \cap B) = P(A)P(B) > 0$. Si ocurre $A$, ya sabes que $B$ no puede ocurrir: eso es mucha influencia.`,
      },
      {
        wrong: r`$P(A \mid B) = \dfrac{P(A \cap B)}{P(A)}$`,
        right: r`$P(A \mid B) = \dfrac{P(A \cap B)}{P(B)}$`,
        why: r`Se divide entre la probabilidad de la **condición** (lo que ya sabes), porque ese es el nuevo universo. Lo que va después de la barra es lo que va en el denominador.`,
      },
    ],

    realWorld: r`Las aseguradoras y los médicos usan la probabilidad condicional (por ejemplo, la probabilidad de tener una enfermedad dado un resultado de prueba), y los ingenieros usan la independencia para calcular la confiabilidad de sistemas con varias piezas.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'independientes':
        return independientes(rng, level);
      case 'condicional':
        return condicional(rng, level);
      case 'verificar':
        return verificar(rng, level);
      default:
        return union(rng, level);
    }
  },
});
