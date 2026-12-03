/**
 * Combinaciones: contar selecciones en las que el orden no importa, calcular
 * C(n, k), contar por grupos y distinguir entre permutación y combinación.
 */
import { defineTopic, r, ans, step, fmt, table, factorial, comb, perm } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { prodTex } from './_conteo-probabilidad-a';

const VARIANTS = ['seleccion', 'calcular', 'por-grupos', 'orden-o-no'] as const;
type Variant = (typeof VARIANTS)[number];

/** Factores descendentes n, n-1, …, n-k+1. */
function falling(n: number, k: number): number[] {
  return Array.from({ length: k }, (_, i) => n - i);
}

/** `\binom{n}{k}` en LaTeX. */
function binom(n: number, k: number): string {
  return r`\binom{${n}}{${k}}`;
}

/** Expresión del motor para C(n, k) con factoriales. */
function combExpr(n: number, k: number): string {
  return `${n}!/(${k}!*${n - k}!)`;
}

/** Expresión del motor para P(n, k) con factoriales. */
function permExpr(n: number, k: number): string {
  return `${n}!/${n - k}!`;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: elegir un grupo (el orden no importa)                          */
/* -------------------------------------------------------------------------- */

function seleccion(rng: Rng, level: Level): Problem {
  const kind = rng.pick(['comite', 'equipo', 'pizza', 'libros', 'saludos', 'torneo', 'loteria'] as const);
  let n: number;
  let k: number;
  if (level === 1) {
    n = rng.int(4, 8);
    k = rng.int(2, 3);
  } else if (level === 2) {
    n = rng.int(8, 13);
    k = rng.int(3, 5);
  } else {
    n = rng.int(14, 24);
    k = rng.int(4, 5);
  }
  if (kind === 'saludos' || kind === 'torneo') {
    k = 2;
    n = level === 1 ? rng.int(4, 8) : level === 2 ? rng.int(8, 14) : rng.int(15, 30);
  }
  if (kind === 'loteria') {
    k = level === 3 ? rng.int(5, 6) : 4;
    n = level === 1 ? 6 : level === 2 ? rng.int(10, 16) : rng.int(20, 30);
    if (level === 1) k = 4; // C(6, 4) = 15
  }
  if (n - k < 2) n = k + 2;

  const total = comb(n, k);
  let statement = '';
  switch (kind) {
    case 'comite':
      statement = `De un grupo de ${n} personas se elige un comité de ${k} integrantes, todos con el mismo cargo. ¿Cuántos comités distintos se pueden formar?`;
      break;
    case 'equipo':
      statement = `Un entrenador tiene ${n} jugadores disponibles y debe escoger ${k} para un torneo. No importa en qué orden se anoten. ¿De cuántas formas puede elegirlos?`;
      break;
    case 'pizza':
      statement = `Una pizzería ofrece ${n} ingredientes distintos. Una pizza lleva ${k} ingredientes diferentes, sin importar el orden en que se coloquen. ¿Cuántas pizzas distintas se pueden armar?`;
      break;
    case 'libros':
      statement = `Tienes ${n} libros distintos y te llevarás ${k} de vacaciones. ¿De cuántas formas puedes escoger los libros que te llevas?`;
      break;
    case 'saludos':
      statement = `En una reunión hay ${n} personas y cada par de personas se saluda de mano exactamente una vez. ¿Cuántos saludos de mano hay en total?`;
      break;
    case 'torneo':
      statement = `En un torneo de ajedrez juegan ${n} participantes y cada uno juega exactamente una partida contra cada uno de los demás. ¿Cuántas partidas se juegan en total?`;
      break;
    default:
      statement = `En un juego de lotería se eligen ${k} números distintos de entre ${n} (del 1 al ${n}) y no importa el orden en que salgan. ¿Cuántos boletos distintos puede haber?`;
  }

  const pair = k === 2 && (kind === 'saludos' || kind === 'torneo');
  const fs = falling(n, k);
  const p = perm(n, k);
  const kf = factorial(k);

  const hint1 = pair
    ? r`Cada saludo (o partida) es un par de personas: el par $\{A, B\}$ es el mismo que $\{B, A\}$.`
    : r`Como el orden no importa, cuenta primero como si importara y luego elimina las repeticiones.`;

  return {
    variant: 'seleccion',
    statement,
    answer: ans.num(total),
    oracle: { kind: 'value', expr: combExpr(n, k) },
    seconds: 60 + 10 * k,
    hints: [hint1, r`Cada grupo de $${k}$ elementos se puede ordenar de $${k}!$ formas; divide entre ese número.`],
    solution: [
      step(
        pair
          ? r`Cada ${kind === 'saludos' ? 'saludo' : 'partida'} es un grupo de $2$ personas y el orden no importa: es una **combinación**. Primero cuenta las parejas ordenadas (primero una persona, luego otra).`
          : r`El orden no importa: solo interesa **qué** $${k}$ elementos se eligen, no en qué orden. Es una **combinación**. Primero cuenta como si el orden sí importara (permutaciones de $${n}$ tomados de $${k}$ en $${k}$).`,
        r`P(${n}, ${k}) = ${prodTex(fs)} = ${fmt.thousands(p)}`,
        { prompt: r`¿Cuánto vale $P(${n}, ${k}) = ${prodTex(fs)}$?`, answer: ans.num(p) },
      ),
      step(
        r`Así, cada grupo de $${k}$ elementos se contó $${k}! = ${kf}$ veces, una por cada orden en que se pueden acomodar. Para contar cada grupo una sola vez, divide entre $${k}!$.`,
        r`\frac{${fmt.thousands(p)}}{${kf}} = ${fmt.thousands(total)}`,
        { prompt: r`¿De cuántas formas se pueden ordenar $${k}$ elementos distintos ($${k}!$)?`, answer: ans.num(kf) },
      ),
      step(
        r`Hay $${fmt.thousands(total)}$ posibilidades. En símbolos:`,
        r`${binom(n, k)} = \frac{${n}!}{${k}!\,${n - k}!} = ${fmt.thousands(total)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: calcular C(n, k)                                               */
/* -------------------------------------------------------------------------- */

function calcular(rng: Rng, level: Level): Problem {
  let n: number;
  let k: number;
  if (level === 1) {
    n = rng.int(5, 9);
    k = rng.int(2, 3);
  } else if (level === 2) {
    n = rng.int(9, 14);
    k = rng.int(3, 5);
    if (rng.bool(0.3)) k = n - rng.int(2, 3);
  } else {
    n = rng.int(14, 25);
    k = n - rng.int(2, 5);
  }
  if (n - k < 2 && k < 2) k = 2;
  const total = comb(n, k);
  const m = Math.min(k, n - k);
  const useSym = k > n - k;
  const fs = falling(n, m);
  const p = perm(n, m);
  const mf = factorial(m);

  const steps = [];
  if (useSym) {
    steps.push(
      step(
        r`Como $${k}$ está cerca de $${n}$, conviene usar la simetría $\binom{n}{k} = \binom{n}{n-k}$: elegir los $${k}$ que se quedan equivale a elegir los $${n - k}$ que se descartan.`,
        r`${binom(n, k)} = ${binom(n, n - k)}`,
      ),
    );
  }
  steps.push(
    step(
      r`Escribe la fórmula con el factorial desarrollado hasta cancelar: arriba solo quedan los $${m}$ primeros factores de $${n}!$.`,
      r`${binom(n, m)} = \frac{${n}!}{${m}!\,${n - m}!} = \frac{${prodTex(fs)}}{${m}!}`,
    ),
    step(
      r`Calcula el numerador y el denominador.`,
      r`\frac{${fmt.thousands(p)}}{${mf}}`,
      { prompt: r`¿Cuánto vale el numerador $${prodTex(fs)}$?`, answer: ans.num(p) },
    ),
    step(r`Divide.`, r`${binom(n, k)} = ${fmt.thousands(total)}`),
  );

  return {
    variant: 'calcular',
    statement: r`Calcula $${binom(n, k)}$.`,
    answer: ans.num(total),
    oracle: { kind: 'value', expr: combExpr(n, k) },
    seconds: 60,
    hints: [
      r`$\binom{n}{k} = \dfrac{n!}{k!\,(n-k)!}$. No hace falta desarrollar todo $${n}!$: puedes cancelar.`,
      useSym
        ? r`Usa $\binom{n}{k} = \binom{n}{n-k}$ para trabajar con el número más pequeño: $${n - k}$.`
        : r`Cancela $${n - k}!$ del numerador con el del denominador.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: elegir de varios grupos                                        */
/* -------------------------------------------------------------------------- */

interface GroupScenario {
  ask: (a: number, b: number, i: number, j: number) => string;
  atLeast: (a: number, b: number, k: number) => string;
}

const GROUP_SCENARIOS: GroupScenario[] = [
  {
    ask: (a, b, i, j) =>
      `Un club tiene ${a} estudiantes de primer año y ${b} de segundo año. Se forma una comisión con exactamente ${i} de primer año y ${j} de segundo año. ¿Cuántas comisiones distintas se pueden formar?`,
    atLeast: (a, b, k) =>
      `Un club tiene ${a} estudiantes de primer año y ${b} de segundo año. Se forma una comisión de ${k} estudiantes que incluya **al menos uno** de primer año. ¿Cuántas comisiones distintas se pueden formar?`,
  },
  {
    ask: (a, b, i, j) =>
      `En una repisa hay ${a} libros distintos de matemáticas y ${b} libros distintos de física. Te llevas ${i} de matemáticas y ${j} de física. ¿De cuántas formas puedes elegir los libros?`,
    atLeast: (a, b, k) =>
      `En una repisa hay ${a} libros distintos de matemáticas y ${b} libros distintos de física. Te llevas ${k} libros y quieres que **al menos uno** sea de matemáticas. ¿De cuántas formas puedes elegirlos?`,
  },
  {
    ask: (a, b, i, j) =>
      `Una bolsa contiene ${a} canicas rojas y ${b} canicas azules, todas distinguibles entre sí. Se sacan ${i} de las rojas y ${j} de las azules. ¿De cuántas formas distintas puede ser el grupo de canicas sacadas?`,
    atLeast: (a, b, k) =>
      `Una bolsa contiene ${a} canicas rojas y ${b} canicas azules, todas distinguibles entre sí. Se sacan ${k} canicas y se pide que **al menos una** sea roja. ¿De cuántos grupos distintos puede tratarse?`,
  },
];

function porGrupos(rng: Rng, level: Level): Problem {
  const sc = rng.pick(GROUP_SCENARIOS);

  if (level === 3 && rng.bool(0.5)) {
    // Al menos uno: complemento.
    const b = rng.int(4, 8);
    const a = rng.int(3, 7);
    const k = rng.int(3, Math.min(5, b));
    const totalAll = comb(a + b, k);
    const none = comb(b, k);
    const total = totalAll - none;
    return {
      variant: 'por-grupos',
      statement: sc.atLeast(a, b, k),
      answer: ans.num(total),
      oracle: { kind: 'value', expr: `${combExpr(a + b, k)} - ${combExpr(b, k)}` },
      seconds: 120,
      hints: [
        r`«Al menos uno» incluye muchos casos. Es más corto contar todos los grupos y restar los que **no** cumplen.`,
        r`El único caso que no cumple es el que no tiene ningún elemento del primer tipo: todos salen del segundo.`,
      ],
      solution: [
        step(
          r`Cuenta todos los grupos posibles de $${k}$ elementos, sin restricción, entre los $${a + b}$ que hay.`,
          r`${binom(a + b, k)} = ${fmt.thousands(totalAll)}`,
          { prompt: r`¿Cuánto vale $${binom(a + b, k)}$?`, answer: ans.num(totalAll) },
        ),
        step(
          r`Cuenta los grupos que **no** tienen ninguno del primer tipo: los $${k}$ salen de los $${b}$ del segundo tipo.`,
          r`${binom(b, k)} = ${fmt.thousands(none)}`,
        ),
        step(
          r`Los grupos con al menos uno del primer tipo son todos menos los que no tienen ninguno.`,
          r`${fmt.thousands(totalAll)} - ${fmt.thousands(none)} = ${fmt.thousands(total)}`,
        ),
      ],
    };
  }

  const i = level === 1 ? 1 : rng.int(2, 3);
  const j = level === 1 ? 2 : rng.int(2, 3);
  const a = level === 1 ? rng.int(3, 5) : level === 2 ? rng.int(4, 7) : rng.int(5, 9);
  const b = level === 1 ? rng.int(3, 5) : level === 2 ? rng.int(4, 7) : rng.int(5, 9);
  const ca = comb(a, i);
  const cb = comb(b, j);
  const total = ca * cb;

  return {
    variant: 'por-grupos',
    statement: sc.ask(a, b, i, j),
    answer: ans.num(total),
    oracle: { kind: 'value', expr: `${combExpr(a, i)}*${combExpr(b, j)}` },
    seconds: 100,
    hints: [
      r`Divide la elección en dos etapas: primero eliges del primer grupo y después del segundo.`,
      r`Dentro de cada etapa el orden no importa (combinación); entre etapas se multiplica.`,
    ],
    solution: [
      step(
        r`Etapa 1: elige $${i}$ ${i === 1 ? 'elemento' : 'elementos'} del primer grupo, que tiene $${a}$. El orden no importa.`,
        r`${binom(a, i)} = ${ca}`,
        { prompt: r`¿Cuánto vale $${binom(a, i)}$?`, answer: ans.num(ca) },
      ),
      step(
        r`Etapa 2: elige $${j}$ elementos del segundo grupo, que tiene $${b}$.`,
        r`${binom(b, j)} = ${cb}`,
      ),
      step(
        r`Las dos etapas se hacen, así que se multiplican (principio de multiplicación).`,
        r`${ca} \cdot ${cb} = ${fmt.thousands(total)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: ¿importa el orden? (clasificar y comparar C con P)             */
/* -------------------------------------------------------------------------- */

const NO_ORDER = [
  'Elegir 3 amigos, de entre 8, para ir a un concierto.',
  'Escoger 4 ingredientes, de entre 9, para una pizza.',
  'Seleccionar 5 cartas de una baraja para formar una mano.',
  'Formar un comité de 3 personas a partir de un grupo de 10.',
  'Elegir 2 postres, de entre 6, para llevar a casa.',
  'Escoger 6 números en un boleto de lotería.',
  'Elegir 4 libros, de entre 12, para regalar a un amigo.',
];

const ORDER = [
  'Asignar los cargos de presidente, secretario y tesorero entre 8 candidatos.',
  'Acomodar 5 libros distintos en una repisa.',
  'Formar una clave de 4 dígitos distintos.',
  'Repartir el primero, segundo y tercer lugar de una carrera entre 10 corredores.',
  'Decidir el orden en que 6 estudiantes expondrán su proyecto.',
  'Formar una fila con 5 personas para una foto.',
  'Armar una palabra de 4 letras distintas con 9 letras disponibles.',
];

function ordenONo(rng: Rng, level: Level): Problem {
  if (level === 1) {
    const nYes = rng.int(1, 3);
    const yes = rng.pickN(NO_ORDER, nYes);
    const no = rng.pickN(ORDER, 4 - nYes);
    const items = rng.shuffle([...yes.map((t) => ({ t, ok: true })), ...no.map((t) => ({ t, ok: false }))]);
    const correct = items.map((x, i) => (x.ok ? i : -1)).filter((i) => i >= 0);
    return {
      variant: 'orden-o-no',
      statement: `Selecciona **todas** las situaciones en las que **el orden NO importa**, es decir, las que se cuentan con combinaciones.`,
      answer: ans.multichoice(
        items.map((x) => x.t),
        correct,
      ),
      seconds: 60,
      hints: [
        r`Pregúntate: si cambio el orden de los elementos elegidos, ¿obtengo un resultado distinto o es el mismo?`,
        r`Si hay cargos, lugares o posiciones distintas, el orden importa.`,
      ],
      solution: [
        step(
          r`Para decidir, cambia de lugar a dos de los elementos elegidos. Si el resultado cambia (otro cargo, otra posición, otra clave), el orden **importa** y se usan permutaciones. Si el resultado es el mismo grupo, el orden **no** importa y se usan combinaciones.`,
        ),
        step(
          r`Clasifica cada situación:

${items.map((x) => `- ${x.t} → ${x.ok ? '**no** importa el orden (combinación).' : 'importa el orden (permutación).'}`).join('\n')}`,
        ),
      ],
    };
  }

  // Niveles 2 y 3: calcular la combinación y la permutación del mismo conjunto.
  const n = level === 2 ? rng.int(6, 9) : rng.int(10, 14);
  const k = level === 2 ? 3 : rng.int(3, 4);
  const c = comb(n, k);
  const p = perm(n, k);
  const kf = factorial(k);
  const sc = rng.pick(['concurso', 'club', 'carrera'] as const);
  let statement = '';
  let labelC = '';
  let labelP = '';
  if (sc === 'concurso') {
    statement = `En un concurso participan ${n} personas. Calcula de cuántas formas se puede (a) elegir a ${k} finalistas, sin ordenarlos, y (b) otorgar ${k} premios distintos (1.er, 2.º${k >= 3 ? ', 3.er' : ''}${k >= 4 ? ' y 4.º' : ''} lugar), uno a cada persona.`;
    labelC = 'Elegir finalistas';
    labelP = 'Otorgar premios distintos';
  } else if (sc === 'club') {
    statement = `Un club tiene ${n} miembros. Calcula de cuántas formas se puede (a) formar un comité de ${k} personas, todas con el mismo cargo, y (b) elegir ${k} personas para ${k} cargos distintos, un cargo por persona.`;
    labelC = 'Comité';
    labelP = 'Cargos distintos';
  } else {
    statement = `${n} corredores llegan a la meta. Calcula de cuántas formas puede ser (a) el grupo de ${k} corredores que se clasifica a la siguiente ronda, sin importar el orden, y (b) el podio de los ${k} primeros lugares, en orden.`;
    labelC = 'Clasificados (sin orden)';
    labelP = 'Primeros lugares (en orden)';
  }

  return {
    variant: 'orden-o-no',
    statement,
    answer: ans.multi([
      [labelC, ans.num(c)],
      [labelP, ans.num(p)],
    ]),
    oracle: { kind: 'value', expr: permExpr(n, k), part: 1 },
    seconds: 110,
    hints: [
      r`En (a) el orden no importa: es una combinación. En (b) el orden sí importa: es una permutación.`,
      r`La combinación se obtiene de la permutación dividiendo entre $${k}!$, porque cada grupo se puede ordenar de $${k}!$ formas.`,
    ],
    solution: [
      step(
        r`En (b) importa el orden (cada lugar es distinto): es una permutación de $${n}$ elementos tomados de $${k}$ en $${k}$.`,
        r`P(${n}, ${k}) = ${prodTex(falling(n, k))} = ${fmt.thousands(p)}`,
        { prompt: r`¿Cuánto vale $P(${n}, ${k})$?`, answer: ans.num(p) },
      ),
      step(
        r`En (a) no importa el orden: cada grupo de $${k}$ personas aparece $${k}! = ${kf}$ veces en las permutaciones, así que se divide entre $${k}!$.`,
        r`${binom(n, k)} = \frac{P(${n}, ${k})}{${k}!} = \frac{${fmt.thousands(p)}}{${kf}} = ${fmt.thousands(c)}`,
      ),
      step(
        r`Observa que $${fmt.thousands(c)} < ${fmt.thousands(p)}$: al ignorar el orden, siempre hay menos posibilidades que cuando el orden importa (para $k \geq 2$).`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'conteo-probabilidad/combinaciones',

  lesson: {
    intro: r`Una **combinación** es una selección en la que el orden no importa: solo cuenta qué elementos se eligen. Elegir $k$ de $n$ elementos distintos se puede hacer de $\binom{n}{k} = \frac{n!}{k!\,(n-k)!}$ formas, que es el número de permutaciones dividido entre las $k!$ formas de ordenar cada grupo. La pregunta clave antes de contar es siempre: ¿importa el orden?`,

    visual: {
      text: r`La primera tabla muestra todas las formas de elegir $3$ letras de las $4$ letras A, B, C y D. Cada fila es un \azul{grupo} distinto (una combinación), y a su derecha aparecen las $6$ ordenaciones que ese mismo grupo produce como permutación. En total hay $4 \cdot 6 = 24$ permutaciones, pero solo $4$ grupos distintos:

$$\binom{4}{3} = \frac{\rojo{24}}{\verde{6}} = 4$$

El \rojo{24} son las permutaciones $P(4,3)$ y el \verde{6} es $3!$, las formas de ordenar un grupo.

La segunda tabla es la fila de $n = 5$ del triángulo de Pascal: $\binom{5}{k}$ para $k = 0, 1, \ldots, 5$. Fíjate en la simetría: los valores del mismo color coinciden, porque elegir $k$ elementos para llevarlos es lo mismo que elegir los $5 - k$ que se quedan.`,
      figures: [
        {
          figure: table({
            headers: [r`Grupo (combinación)`, r`Ordenaciones del grupo (permutaciones)`],
            rows: [
              [r`\azul{ABC}`, r`ABC, ACB, BAC, BCA, CAB, CBA`],
              [r`\rojo{ABD}`, r`ABD, ADB, BAD, BDA, DAB, DBA`],
              [r`\verde{ACD}`, r`ACD, ADC, CAD, CDA, DAC, DCA`],
              [r`\naranja{BCD}`, r`BCD, BDC, CBD, CDB, DBC, DCB`],
            ],
            alt: `Tabla con cuatro grupos de tres letras elegidas de A, B, C y D. A la derecha de cada grupo aparecen las seis ordenaciones de ese grupo, para un total de veinticuatro permutaciones y cuatro combinaciones.`,
          }),
          caption: r`$4$ grupos $\times$ $6$ órdenes $= 24$ permutaciones; por eso $\binom{4}{3} = 24 \div 6 = 4$.`,
        },
        {
          figure: table({
            headers: [r`$k$`, r`$0$`, r`$1$`, r`$2$`, r`$3$`, r`$4$`, r`$5$`],
            rows: [[r`$\binom{5}{k}$`, r`\azul{1}`, r`\rojo{5}`, r`\verde{10}`, r`\verde{10}`, r`\rojo{5}`, r`\azul{1}`]],
            alt: `Tabla con los valores de combinaciones de cinco elementos: uno, cinco, diez, diez, cinco y uno. Los valores simétricos tienen el mismo color.`,
          }),
          caption: r`Simetría: $\binom{5}{k} = \binom{5}{5-k}$.`,
        },
      ],
    },

    auditory: {
      script:
        'Una combinación es una selección donde el orden no importa. Piensa en elegir a tres amigos de un grupo de cuatro para ir al cine. Da igual si dices primero a Ana, luego a Beto y luego a Carla, o al revés: el grupo es el mismo. ' +
        'Para contar, hay un truco. Primero cuenta como si el orden sí importara. Con cuatro amigos y tres lugares, serían cuatro por tres por dos, veinticuatro maneras. ' +
        'Pero cada grupo de tres amigos se contó muchas veces: se puede ordenar de seis maneras distintas, que es tres factorial. Entonces divides veinticuatro entre seis y obtienes cuatro grupos. Y es lógico: quedarte con tres de cuatro es lo mismo que dejar fuera a uno de los cuatro. ' +
        'Para decidir: si cambiar el orden da un resultado distinto, como en cargos o lugares de una carrera, el orden importa y usas permutaciones. Si no cambia nada, como en un comité o en los ingredientes de una pizza, usas combinaciones.',
      mnemonic: 'Combinación: «¿quiénes?». Permutación: «¿quién en qué lugar?».',
      selfTalk: 'Explica con tus palabras por qué elegir tres personas de un grupo da menos posibilidades que repartirles tres cargos distintos.',
    },

    reading: {
      text: r`**Definición.** Una **combinación** de $n$ elementos distintos tomados de $k$ en $k$ es una selección de $k$ de ellos en la que **no** importa el orden. Su número se denota $\binom{n}{k}$ o $C(n,k)$ y vale, para $0 \leq k \leq n$,

$$\binom{n}{k} = \frac{n!}{k!\,(n-k)!} = \frac{P(n,k)}{k!}.$$

**Procedimiento.**

1. Decide si el orden importa. Si importa, usa permutaciones; si no, combinaciones.
2. Identifica $n$ (cuántos elementos hay) y $k$ (cuántos eliges).
3. Calcula $\frac{n(n-1)\cdots(n-k+1)}{k!}$, cancelando factores comunes.
4. Si la selección se hace por grupos independientes, calcula las combinaciones de cada grupo y **multiplica**. Si la condición es «al menos uno», conviene restar del total las selecciones que no cumplen.

**Notas.**

- Simetría: $\binom{n}{k} = \binom{n}{n-k}$. Úsala para trabajar con el número más pequeño.
- $\binom{n}{0} = \binom{n}{n} = 1$ y $\binom{n}{1} = n$.
- Para $k \geq 2$, $\binom{n}{k} < P(n,k)$: ignorar el orden reduce las posibilidades.
- Las combinaciones no cuentan elementos repetidos: cada elemento se elige a lo más una vez.`,
      terms: [
        { term: 'Combinación', def: r`Selección de elementos en la que no importa el orden.` },
        { term: r`$\binom{n}{k}$`, def: r`Número de combinaciones de $n$ elementos tomados de $k$ en $k$: $\frac{n!}{k!(n-k)!}$.` },
        { term: 'Simetría', def: r`La igualdad $\binom{n}{k} = \binom{n}{n-k}$.` },
      ],
    },

    kinesthetic: {
      activity: r`Consigue $5$ tarjetas con las letras A, B, C, D y E. **Predice** cuántos grupos distintos de $2$ tarjetas se pueden hacer y anótalo. Ahora haz todos los grupos de forma ordenada, sin repetir ninguno, y cuéntalos: ¿cuántos son? Después anota cuántos serían si el orden importara (primera tarjeta, segunda tarjeta) y compara los dos números: ¿entre qué número tienes que dividir? Repite con grupos de $3$ tarjetas: ¿cuántos hay? ¿Qué relación observas entre la cantidad de grupos de $2$ y de $3$ tarjetas, y por qué?`,
    },

    formulas: [
      r`\binom{n}{k} = \frac{n!}{k!\,(n-k)!}`,
      r`\binom{n}{k} = \frac{P(n,k)}{k!}`,
      r`\binom{n}{k} = \binom{n}{n-k}`,
      r`\binom{n}{0} = \binom{n}{n} = 1`,
    ],

    mistakes: [
      {
        wrong: r`Comité de $3$ de $8$ personas: $8 \cdot 7 \cdot 6 = 336$.`,
        right: r`$\frac{8 \cdot 7 \cdot 6}{3!} = 56$.`,
        why: r`$8 \cdot 7 \cdot 6$ cuenta los grupos en cada orden posible. Como en un comité no importa el orden, cada grupo se contó $3! = 6$ veces: hay que dividir.`,
      },
      {
        wrong: r`Presidente, secretario y tesorero entre $8$: $\binom{8}{3} = 56$.`,
        right: r`$P(8,3) = 8 \cdot 7 \cdot 6 = 336$.`,
        why: r`Los cargos son distintos, así que cambiar quién ocupa cada uno da otra mesa directiva: el orden importa. Pregúntate siempre si intercambiar dos elementos da un resultado diferente.`,
      },
      {
        wrong: r`$\binom{n}{k} = \frac{n!}{k!} \cdot (n-k)!$`,
        right: r`$\binom{n}{k} = \frac{n!}{k!\,(n-k)!}$`,
        why: r`Los dos factoriales $k!$ y $(n-k)!$ van **multiplicados en el denominador**, no uno arriba y otro abajo.`,
      },
    ],

    realWorld: r`Las combinaciones cuentan manos de cartas, boletos de lotería, equipos que pueden formarse y muestras de una población; son la base de las probabilidades de muchos juegos y de la estadística.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'calcular':
        return calcular(rng, level);
      case 'por-grupos':
        return porGrupos(rng, level);
      case 'orden-o-no':
        return ordenONo(rng, level);
      default:
        return seleccion(rng, level);
    }
  },
});
