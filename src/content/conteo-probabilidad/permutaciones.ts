/**
 * Permutaciones: ordenar todos los elementos, ordenar k de n, permutaciones con
 * elementos repetidos y ordenaciones con restricciones sencillas.
 */
import { defineTopic, r, ans, step, fmt, table, NAMES, factorial, perm } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { prodTex } from './_conteo-probabilidad-a';

const VARIANTS = ['ordenar-todos', 'elegir-ordenar', 'repetidos', 'restricciones'] as const;
type Variant = (typeof VARIANTS)[number];

/** Factores descendentes n, n-1, …, n-k+1. */
function falling(n: number, k: number): number[] {
  return Array.from({ length: k }, (_, i) => n - i);
}

/** Expresión del motor `n*(n-1)*…*(n-k+1)`. */
function fallingExpr(n: number, k: number): string {
  return falling(n, k).join('*');
}

/** Dos o más nombres distintos. */
function people(rng: Rng, n: number): string[] {
  return rng.pickN(NAMES, n);
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: ordenar todos los elementos (n!)                               */
/* -------------------------------------------------------------------------- */

interface OrderScenario {
  make: (n: number) => string;
}

const ORDER_SCENARIOS: OrderScenario[] = [
  { make: (n) => `${n} amigos se forman en una fila para una fotografía. ¿De cuántas formas distintas pueden acomodarse?` },
  { make: (n) => `Se acomodan ${n} libros distintos en una repisa, uno junto a otro. ¿De cuántas formas se pueden ordenar?` },
  { make: (n) => `Una lista de reproducción tiene ${n} canciones distintas y se reproducen todas, una vez cada una. ¿Cuántos órdenes de reproducción distintos hay?` },
  { make: (n) => `${n} corredores terminan una carrera y no hay empates. ¿Cuántos órdenes de llegada son posibles?` },
  { make: (n) => `${n} estudiantes exponen su proyecto, uno por uno. ¿Cuántos órdenes de exposición distintos hay?` },
];

function ordenarTodos(rng: Rng, level: Level): Problem {
  const n = level === 1 ? rng.int(3, 5) : level === 2 ? rng.int(5, 7) : rng.int(8, 10);
  const total = factorial(n);
  const fs = falling(n, n);
  const sc = rng.pick(ORDER_SCENARIOS);

  const partialK = 3;
  const partial = fs.slice(0, partialK).reduce((a, b) => a * b, 1);

  return {
    variant: 'ordenar-todos',
    statement: sc.make(n),
    answer: ans.num(total),
    oracle: { kind: 'value', expr: `${n}!` },
    seconds: 30 + 10 * n,
    hints: [
      r`Llena los lugares uno por uno: ¿cuántos elementos puedes poner en el primer lugar? ¿Y cuántos quedan para el segundo?`,
      r`Cada lugar tiene una opción menos que el anterior; el último lugar solo tiene una.`,
    ],
    solution: [
      step(
        r`El orden importa y se usan todos los elementos. Llena los lugares de uno en uno: para el primero hay $${n}$ opciones, para el segundo quedan $${n - 1}$, y así hasta el último lugar, donde solo queda $1$.`,
        r`${prodTex(fs)}`,
      ),
      n >= 5
        ? step(
            r`Multiplica las opciones de cada lugar (principio de multiplicación). Empieza con las tres primeras.`,
            r`${prodTex(fs.slice(0, partialK))} = ${partial}`,
            { prompt: r`¿Cuánto es $${prodTex(fs.slice(0, partialK))}$?`, answer: ans.num(partial) },
          )
        : step(
            r`Multiplica las opciones de cada lugar (principio de multiplicación).`,
            r`${prodTex(fs)} = ${total}`,
            { prompt: r`¿Cuánto es $${prodTex(fs)}$?`, answer: ans.num(total) },
          ),
      step(
        r`Este producto se llama **$${n}$ factorial** y se escribe $${n}!$. Ordenar $${n}$ elementos distintos se puede hacer de $${n}! = ${fmt.thousands(total)}$ formas.`,
        r`${n}! = ${prodTex(fs)} = ${fmt.thousands(total)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: elegir k de n y ordenarlos, P(n, k)                            */
/* -------------------------------------------------------------------------- */

const ROLES = ['presidente', 'secretario', 'tesorero', 'vocal', 'suplente'];

function elegirOrdenar(rng: Rng, level: Level): Problem {
  let n: number;
  let k: number;
  if (level === 1) {
    n = rng.int(5, 7);
    k = rng.int(2, 3);
  } else if (level === 2) {
    n = rng.int(8, 12);
    k = rng.int(3, 4);
  } else {
    n = rng.int(10, 15);
    k = rng.int(4, 5);
  }
  const total = perm(n, k);
  const fs = falling(n, k);

  // Con probabilidad moderada, ejercicio de cálculo directo de P(n, k).
  const direct = level <= 2 && rng.bool(level === 1 ? 0.4 : 0.25);

  if (direct) {
    const nums = fs.slice(0, k);
    return {
      variant: 'elegir-ordenar',
      statement: r`Calcula $P(${n}, ${k}) = \dfrac{${n}!}{${n - k}!}$.`,
      answer: ans.num(total),
      oracle: { kind: 'value', expr: `${n}!/${n - k}!` },
      seconds: 60,
      hints: [
        r`Escribe $${n}!$ como producto y observa que $${n - k}!$ ya aparece al final de ese producto: se cancela.`,
        r`Solo quedan los $${k}$ primeros factores de $${n}!$.`,
      ],
      solution: [
        step(
          r`Desarrolla el numerador hasta que aparezca el denominador, y cancela $${n - k}!$ arriba y abajo.`,
          r`\frac{${n}!}{${n - k}!} = \frac{${prodTex(nums)} \cdot ${n - k}!}{${n - k}!} = ${prodTex(nums)}`,
        ),
        step(
          r`Multiplica los $${k}$ factores que quedan.`,
          r`${prodTex(nums)} = ${fmt.thousands(total)}`,
          { prompt: r`¿Cuánto es $${prodTex(nums)}$?`, answer: ans.num(total) },
        ),
        step(r`Por lo tanto $P(${n}, ${k}) = ${fmt.thousands(total)}$.`),
      ],
    };
  }

  const kind = rng.pick(['podio', 'mesa', 'clave', 'sillas'] as const);
  let statement = '';
  if (kind === 'podio') {
    statement = `En una carrera compiten ${n} corredores y no hay empates. ¿De cuántas formas distintas pueden ocupar los ${k} primeros lugares?`;
  } else if (kind === 'mesa') {
    const roles = ROLES.slice(0, k);
    statement = `Un club tiene ${n} miembros y entre ellos se eligen ${fmt.list(roles.map((x) => `un ${x}`))}. Una persona no puede tener dos cargos. ¿De cuántas formas puede formarse esta mesa directiva?`;
  } else if (kind === 'clave') {
    statement = `Con ${n} letras distintas se forman claves de ${k} letras, sin repetir ninguna letra dentro de una clave. ¿Cuántas claves distintas se pueden formar?`;
  } else {
    statement = `${n} invitados llegan a una fiesta y ${k} de ellos se sientan en ${k} sillas numeradas, una por silla. ¿De cuántas formas se pueden ocupar las sillas?`;
  }

  return {
    variant: 'elegir-ordenar',
    statement,
    answer: ans.num(total),
    oracle: { kind: 'value', expr: fallingExpr(n, k) },
    seconds: 45 + 10 * k,
    hints: [
      r`El orden importa (cambiar quién ocupa cada posición da un resultado distinto), así que llena las ${k} posiciones una por una.`,
      r`Cada vez que usas un elemento, queda uno menos para la siguiente posición.`,
    ],
    solution: [
      step(
        r`El orden importa y solo se usan $${k}$ de los $${n}$ elementos. Para la primera posición hay $${n}$ opciones; para la segunda quedan $${n - 1}$; y así hasta la posición $${k}$, que tiene $${n - k + 1}$ opciones.`,
        r`${prodTex(fs)}`,
        { prompt: r`¿Cuántas opciones quedan para la última posición (la número $${k}$)?`, answer: ans.num(n - k + 1) },
      ),
      step(
        r`Multiplica las opciones de cada posición (principio de multiplicación).`,
        r`${prodTex(fs)} = ${fmt.thousands(total)}`,
      ),
      step(
        r`Este número es la cantidad de **permutaciones** de $${n}$ elementos tomados de $${k}$ en $${k}$.`,
        r`P(${n}, ${k}) = \frac{${n}!}{${n - k}!} = ${fmt.thousands(total)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: permutaciones con elementos repetidos                          */
/* -------------------------------------------------------------------------- */

/** Palabras sin acentos (para contar letras) agrupadas por nivel. */
const WORDS_L1 = ['CASA', 'MAMA', 'PAPA', 'SOLO', 'AMAR', 'OSO', 'NENE', 'TATA', 'DADO', 'COCO', 'LILA', 'BOBO', 'PIPA', 'ANA'];
const WORDS_L2 = ['PAPAYA', 'BANANA', 'CEREZA', 'CASCADA', 'REPETIR', 'ALAMEDA', 'SALSA', 'ABANICO', 'TOMATE', 'CALZADA'];
const WORDS_L3 = ['MISSISSIPPI', 'ABRACADABRA', 'MATEMATICAS', 'ESTADISTICA', 'CARRETERA', 'ESTUDIANTES', 'CARACOLES', 'PAPALOTE'];

/** Multiplicidades de las letras de una palabra, en orden de aparición. */
function letterCounts(word: string): { letter: string; count: number }[] {
  const order: string[] = [];
  const m = new Map<string, number>();
  for (const ch of word) {
    if (!m.has(ch)) order.push(ch);
    m.set(ch, (m.get(ch) ?? 0) + 1);
  }
  return order.map((letter) => ({ letter, count: m.get(letter) ?? 0 }));
}

/** Producto de factoriales en LaTeX: `3! \cdot 2!` (omite los 1!). */
function factProd(counts: number[]): string {
  return counts
    .filter((c) => c > 1)
    .map((c) => `${c}!`)
    .join(' \\cdot ');
}

function repetidos(rng: Rng, level: Level): Problem {
  const useWord = level === 1 ? rng.bool(0.7) : level === 2 ? rng.bool(0.5) : rng.bool(0.6);
  let n: number;
  let multiplicities: number[];
  let statement: string;
  let describe: string;

  if (useWord) {
    const pool = level === 1 ? WORDS_L1 : level === 2 ? WORDS_L2 : WORDS_L3;
    const word = rng.pick(pool);
    const lc = letterCounts(word);
    n = word.length;
    multiplicities = lc.map((x) => x.count);
    statement = `¿Cuántas ordenaciones distintas de las letras de la palabra ${word} se pueden formar? Cuenta todas las ordenaciones, aunque no formen una palabra con sentido.`;
    const rep = lc.filter((x) => x.count > 1);
    describe = `La palabra tiene $${n}$ letras. ${fmt.list(rep.map((x) => `la letra $${x.letter}$ aparece $${x.count}$ veces`))}${rep.length < lc.length ? '; las demás letras aparecen una sola vez' : ''}.`;
  } else {
    const rojo = level === 1 ? rng.int(2, 3) : rng.int(2, 4);
    const azul = level === 1 ? 1 : rng.int(1, 3);
    const verde = level === 3 ? rng.int(2, 3) : level === 2 ? rng.pick([0, 2]) : 0;
    const parts: { name: string; count: number }[] = [
      { name: rojo === 1 ? 'rojo' : 'rojos', count: rojo },
      { name: azul === 1 ? 'azul' : 'azules', count: azul },
      ...(verde > 0 ? [{ name: 'verdes', count: verde }] : []),
    ];
    n = rojo + azul + verde;
    multiplicities = parts.map((p) => p.count);
    statement = `Se colocan en una tira ${n} focos en fila: ${fmt.list(parts.map((p) => `${p.count} ${p.name}`))}. Los focos del mismo color son idénticos. ¿Cuántos patrones de colores distintos se pueden formar?`;
    describe = `Hay $${n}$ focos en total: ${fmt.list(parts.map((p) => `$${p.count}$ ${p.name}`))}.`;
  }

  const total = factorial(n) / multiplicities.reduce((a, b) => a * factorial(b), 1);
  const denom = multiplicities.reduce((a, b) => a * factorial(b), 1);
  const dTex = factProd(multiplicities);
  const denomExpr = multiplicities.map((c) => `${c}!`).join('*');
  const repeated = multiplicities.filter((c) => c > 1);

  return {
    variant: 'repetidos',
    statement,
    answer: ans.num(total),
    oracle: { kind: 'value', expr: `${n}!/(${denomExpr})` },
    seconds: 60 + 5 * n,
    hints: [
      r`Si todos fueran distintos habría $${n}!$ ordenaciones, pero al intercambiar elementos idénticos el orden no cambia.`,
      r`Divide $${n}!$ entre el factorial de cuántas veces se repite cada elemento.`,
    ],
    solution: [
      step(r`Cuenta cuántos elementos hay y cuántas veces se repite cada uno. ${describe}`),
      step(
        repeated.length === 1
          ? r`Si todos los elementos fueran distintos habría $${n}!$ ordenaciones. Pero intercambiar entre sí los $${repeated[0]}$ elementos idénticos no produce un orden nuevo: cada ordenación se contó $${repeated[0]}!$ veces. Se divide entre $${repeated[0]}!$.`
          : r`Si todos los elementos fueran distintos habría $${n}!$ ordenaciones. Pero intercambiar entre sí elementos idénticos no produce un orden nuevo: cada grupo de elementos idénticos hace que se cuente de más, tantas veces como el factorial de su tamaño. Se divide entre el factorial de cada grupo.`,
        r`\frac{${n}!}{${dTex}}`,
      ),
      step(
        r`Calcula el denominador: el producto de los factoriales de las repeticiones.`,
        r`${dTex} = ${fmt.thousands(denom)}`,
        { prompt: r`¿Cuánto vale $${dTex}$?`, answer: ans.num(denom) },
      ),
      step(
        r`Divide el factorial de $${n}$ entre ese denominador.`,
        r`\frac{${fmt.thousands(factorial(n))}}{${fmt.thousands(denom)}} = ${fmt.thousands(total)}`,
      ),
      step(r`Hay $${fmt.thousands(total)}$ ordenaciones distintas.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: ordenaciones con restricciones                                 */
/* -------------------------------------------------------------------------- */

type Restr = 'primero' | 'juntos2' | 'extremos' | 'juntos3' | 'no-juntos';

function restricciones(rng: Rng, level: Level): Problem {
  const kind: Restr =
    level === 1
      ? 'primero'
      : level === 2
        ? rng.pick(['juntos2', 'extremos', 'primero'] as Restr[])
        : rng.pick(['juntos3', 'no-juntos', 'extremos', 'juntos2'] as Restr[]);
  const n = level === 1 ? rng.int(4, 5) : level === 2 ? rng.int(5, 6) : rng.int(6, 8);
  const names = people(rng, n);
  const [A, B, C] = names;
  const total = factorial(n);

  let statement = '';
  let answerVal = 0;
  let expr = '';
  const steps: ReturnType<typeof step>[] = [];
  let hints: string[] = [];

  if (kind === 'primero') {
    answerVal = factorial(n - 1);
    expr = `${n - 1}!`;
    statement = `${fmt.list(names)} se forman en una fila. ${A} siempre debe ir al principio de la fila. ¿De cuántas formas distintas pueden formarse?`;
    hints = [
      r`El primer lugar ya está decidido: solo hay una forma de llenarlo.`,
      r`Falta ordenar a los demás en los lugares restantes.`,
    ];
    steps.push(
      step(
        r`Empieza por el lugar con restricción: el primero debe ocuparlo ${A}, así que tiene $1$ opción.`,
      ),
      step(
        r`Las otras $${n - 1}$ personas se ordenan libremente en los $${n - 1}$ lugares que quedan.`,
        r`1 \cdot ${n - 1}! = ${prodTex(falling(n - 1, n - 1))} = ${fmt.thousands(answerVal)}`,
        { prompt: r`¿Cuánto vale $${n - 1}!$?`, answer: ans.num(answerVal) },
      ),
    );
  } else if (kind === 'juntos2') {
    answerVal = 2 * factorial(n - 1);
    expr = `2*${n - 1}!`;
    statement = `${fmt.list(names)} se forman en una fila. ${A} y ${B} quieren quedar juntos, uno al lado del otro (en cualquier orden). ¿De cuántas formas distintas puede formarse la fila?`;
    hints = [
      r`Piensa en ${A} y ${B} como un solo bloque que se mueve junto por la fila.`,
      r`Cuenta cuántos «elementos» hay ahora que ordenar, y luego de cuántas formas se acomodan ${A} y ${B} dentro del bloque.`,
    ];
    steps.push(
      step(
        r`Une a ${A} y ${B} en un solo bloque. Ahora hay $${n - 1}$ elementos que ordenar: el bloque y las otras $${n - 2}$ personas.`,
        r`${n - 1}! = ${fmt.thousands(factorial(n - 1))}`,
        { prompt: r`¿De cuántas formas se ordenan esos $${n - 1}$ elementos?`, answer: ans.num(factorial(n - 1)) },
      ),
      step(
        r`Dentro del bloque, ${A} y ${B} pueden ir en $2! = 2$ órdenes (${A} primero o ${B} primero).`,
        r`2! = 2`,
      ),
      step(
        r`Por el principio de multiplicación, se multiplican ambas cantidades.`,
        r`2 \cdot ${n - 1}! = 2 \cdot ${fmt.thousands(factorial(n - 1))} = ${fmt.thousands(answerVal)}`,
      ),
    );
  } else if (kind === 'extremos') {
    answerVal = 2 * factorial(n - 2);
    expr = `2*${n - 2}!`;
    statement = `${fmt.list(names)} se forman en una fila. ${A} y ${B} deben ocupar los dos extremos de la fila (uno al principio y el otro al final, en cualquier orden). ¿De cuántas formas distintas puede formarse la fila?`;
    hints = [
      r`Primero decide cómo se reparten ${A} y ${B} los dos extremos.`,
      r`Después ordena a las demás personas en los lugares del centro.`,
    ];
    steps.push(
      step(
        r`Coloca primero a ${A} y ${B} en los extremos: ${A} al principio y ${B} al final, o al revés.`,
        r`2! = 2`,
      ),
      step(
        r`Las otras $${n - 2}$ personas se ordenan libremente en los $${n - 2}$ lugares del centro.`,
        r`${n - 2}! = ${fmt.thousands(factorial(n - 2))}`,
        { prompt: r`¿Cuánto vale $${n - 2}!$?`, answer: ans.num(factorial(n - 2)) },
      ),
      step(
        r`Multiplica las dos etapas.`,
        r`2 \cdot ${n - 2}! = 2 \cdot ${fmt.thousands(factorial(n - 2))} = ${fmt.thousands(answerVal)}`,
      ),
    );
  } else if (kind === 'juntos3') {
    answerVal = 6 * factorial(n - 2);
    expr = `3!*${n - 2}!`;
    statement = `${fmt.list(names)} se forman en una fila. ${A}, ${B} y ${C} quieren quedar juntos, uno al lado del otro (en cualquier orden entre ellos). ¿De cuántas formas distintas puede formarse la fila?`;
    hints = [
      r`Piensa en las tres personas como un solo bloque.`,
      r`Ordena primero el bloque con las demás personas; después ordena a los tres dentro del bloque.`,
    ];
    steps.push(
      step(
        r`Une a ${A}, ${B} y ${C} en un solo bloque. Ahora hay $${n - 2}$ elementos que ordenar: el bloque y las otras $${n - 3}$ personas.`,
        r`${n - 2}! = ${fmt.thousands(factorial(n - 2))}`,
        { prompt: r`¿Cuánto vale $${n - 2}!$?`, answer: ans.num(factorial(n - 2)) },
      ),
      step(
        r`Dentro del bloque, las tres personas se ordenan de $3! = 6$ formas.`,
        r`3! = 3 \cdot 2 \cdot 1 = 6`,
      ),
      step(
        r`Multiplica ambas cantidades.`,
        r`3! \cdot ${n - 2}! = 6 \cdot ${fmt.thousands(factorial(n - 2))} = ${fmt.thousands(answerVal)}`,
      ),
    );
  } else {
    const juntas = 2 * factorial(n - 1);
    answerVal = total - juntas;
    expr = `${n}! - 2*${n - 1}!`;
    statement = `${fmt.list(names)} se forman en una fila. ${A} y ${B} **no** deben quedar juntos (uno al lado del otro). ¿De cuántas formas distintas puede formarse la fila?`;
    hints = [
      r`Es más fácil contar todas las filas posibles y restar las que **sí** tienen juntos a ${A} y ${B}.`,
      r`Para contar las filas con ${A} y ${B} juntos, trátalos como un solo bloque.`,
    ];
    steps.push(
      step(
        r`Cuenta todas las filas posibles, sin restricción.`,
        r`${n}! = ${fmt.thousands(total)}`,
      ),
      step(
        r`Cuenta las filas en que ${A} y ${B} sí quedan juntos: se forma un bloque ($${n - 1}$ elementos) y dentro del bloque hay $2$ órdenes.`,
        r`2 \cdot ${n - 1}! = ${fmt.thousands(juntas)}`,
        { prompt: r`¿Cuántas filas tienen a ${A} y ${B} juntos?`, answer: ans.num(juntas) },
      ),
      step(
        r`Las filas buscadas son todas menos las que tienen a ${A} y ${B} juntos.`,
        r`${fmt.thousands(total)} - ${fmt.thousands(juntas)} = ${fmt.thousands(answerVal)}`,
      ),
    );
  }

  steps.push(step(r`Hay $${fmt.thousands(answerVal)}$ formas distintas.`));

  return {
    variant: 'restricciones',
    statement,
    answer: ans.num(answerVal),
    oracle: { kind: 'value', expr },
    seconds: 90,
    hints,
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'conteo-probabilidad/permutaciones',

  lesson: {
    intro: r`Una **permutación** es una ordenación: una lista en la que el orden importa. Ordenar $n$ elementos distintos se puede hacer de $n!$ formas, y ordenar solo $k$ de ellos, de $P(n,k) = \frac{n!}{(n-k)!}$ formas. Cuando algunos elementos son idénticos, hay menos ordenaciones distintas y se divide entre las repeticiones.`,

    visual: {
      text: r`Mira la primera tabla: son las $6$ ordenaciones de las letras A, B y C. Hay \azul{3} opciones para el primer lugar, \rojo{2} para el segundo y \verde{1} para el tercero, y eso da $\azul{3} \cdot \rojo{2} \cdot \verde{1} = 3! = 6$.

La segunda tabla muestra qué pasa cuando hay letras repetidas. Si distingues las dos A (A₁ y A₂) hay $3! = 6$ ordenaciones, pero cada par del mismo color se ve exactamente igual cuando las A son idénticas: las \azul{dos azules} dan AAB, las \rojo{dos rojas} dan ABA y las \verde{dos verdes} dan BAA. Por eso se divide entre $2!$:

$$\frac{3!}{\naranja{2!}} = \frac{6}{\naranja{2}} = 3$$`,
      figures: [
        {
          figure: table({
            headers: [r`\azul{1.er lugar}`, r`\rojo{2.º lugar}`, r`\verde{3.er lugar}`],
            rows: [
              [r`\azul{A}`, r`\rojo{B}`, r`\verde{C}`],
              [r`\azul{A}`, r`\rojo{C}`, r`\verde{B}`],
              [r`\azul{B}`, r`\rojo{A}`, r`\verde{C}`],
              [r`\azul{B}`, r`\rojo{C}`, r`\verde{A}`],
              [r`\azul{C}`, r`\rojo{A}`, r`\verde{B}`],
              [r`\azul{C}`, r`\rojo{B}`, r`\verde{A}`],
            ],
            alt: `Tabla con las seis ordenaciones de las letras A, B y C. Hay tres letras posibles en el primer lugar y, para cada una, dos en el segundo.`,
          }),
          caption: r`Seis filas: $\azul{3} \cdot \rojo{2} \cdot \verde{1} = 6$.`,
        },
        {
          figure: table({
            headers: [r`Con A₁ y A₂ distintas`, r`Con A idénticas`],
            rows: [
              [r`\azul{A₁ A₂ B}`, r`\azul{A A B}`],
              [r`\azul{A₂ A₁ B}`, r`\azul{A A B}`],
              [r`\rojo{A₁ B A₂}`, r`\rojo{A B A}`],
              [r`\rojo{A₂ B A₁}`, r`\rojo{A B A}`],
              [r`\verde{B A₁ A₂}`, r`\verde{B A A}`],
              [r`\verde{B A₂ A₁}`, r`\verde{B A A}`],
            ],
            alt: `Tabla de seis filas con las ordenaciones de A, A y B. Las filas se agrupan de dos en dos: cada par de ordenaciones con las A distinguidas se convierte en la misma ordenación cuando las A son idénticas, de modo que quedan solo tres.`,
          }),
          caption: r`Los pares del mismo color colapsan en una sola ordenación: $6 \div 2 = 3$.`,
        },
      ],
    },

    auditory: {
      script:
        'Una permutación es una forma de ordenar cosas, y lo importante es que el orden cuenta. No es lo mismo que Ana llegue primera y Beto segundo, a que Beto llegue primero y Ana segunda. ' +
        'Imagina que tres amigos se forman en una fila. Para el primer lugar puedes escoger a cualquiera de los tres. Una vez colocado, para el segundo lugar quedan dos. Y para el último lugar solo queda uno. Tres por dos por uno son seis maneras de formarlos. A ese producto se le llama tres factorial. ' +
        'Si ordenas todos los elementos, el resultado es el factorial de la cantidad que tengas: cinco elementos, cinco factorial, o sea ciento veinte. ' +
        'Si solo ordenas algunos, por ejemplo los tres primeros lugares de una carrera de diez corredores, multiplicas solo tres factores: diez por nueve por ocho. ' +
        'Y si hay elementos idénticos, como las letras de la palabra mamá, cuenta menos, porque cambiar de lugar dos letras iguales no produce una ordenación nueva. Entonces divides entre el factorial de cada repetición. ' +
        'Antes de contar, pregúntate siempre: ¿importa el orden?',
      mnemonic: 'Orden importa: multiplica una opción menos cada vez. Elementos repetidos: divide entre el factorial de cada repetición.',
      selfTalk: 'Explica con tus palabras por qué, al ordenar las letras de una palabra con letras repetidas, hay que dividir entre el factorial de cuántas veces se repite cada letra.',
    },

    reading: {
      text: r`**Definición.** Una **permutación** de un conjunto de elementos es una ordenación de ellos en la que importa el orden. El **factorial** de un entero $n \geq 1$ es $n! = n \cdot (n-1) \cdots 2 \cdot 1$, y por convención $0! = 1$.

- Las permutaciones de $n$ elementos distintos tomados todos a la vez son $n!$.
- Las permutaciones de $n$ elementos distintos tomados de $k$ en $k$ (con $0 \leq k \leq n$) son
$$P(n,k) = n(n-1)(n-2)\cdots(n-k+1) = \frac{n!}{(n-k)!}.$$
- Si entre $n$ elementos hay $n_1$ idénticos de un tipo, $n_2$ de otro, …, $n_r$ de otro, con $n_1 + \cdots + n_r = n$, las ordenaciones distinguibles son
$$\frac{n!}{n_1!\, n_2! \cdots n_r!}.$$

**Procedimiento.**

1. Decide si el orden importa (si no, se trata de otra técnica) y si hay elementos idénticos.
2. Llena las posiciones una por una con el principio de multiplicación, o usa la fórmula que corresponda.
3. Si hay restricciones, cuenta primero la posición restringida, o trata a los elementos que deben ir juntos como un solo bloque y multiplica por las ordenaciones internas del bloque.

**Notas.**

- Sin repetición cada posición tiene una opción menos que la anterior.
- $P(n, n) = n!$ y $P(n, 1) = n$.
- Si en una restricción los elementos de un bloque pueden ordenarse de varias formas dentro de él, se multiplica por esas ordenaciones.
- El factorial crece muy rápido: $10! = 3\,628\,800$.`,
      terms: [
        { term: 'Permutación', def: r`Ordenación de elementos en la que el orden importa.` },
        { term: 'Factorial', def: r`El producto $n! = n \cdot (n-1) \cdots 2 \cdot 1$, con $0! = 1$.` },
        { term: r`$P(n,k)$`, def: r`Número de formas de ordenar $k$ elementos elegidos de entre $n$ distintos: $\frac{n!}{(n-k)!}$.` },
      ],
    },

    kinesthetic: {
      activity: r`Consigue cuatro objetos distintos (por ejemplo, cuatro monedas de diferente valor o cuatro tarjetas con letras). **Predice** cuántas filas distintas se pueden formar con ellos y anótalo. Ahora forma todas las filas de forma ordenada, sin repetir ninguna, y llévalas anotadas. Compara con $4!$. Después reemplaza dos de las tarjetas por dos idénticas y vuelve a contar las filas distintas: ¿cuántas quedan? ¿Entre qué número tuviste que dividir el total anterior? Para terminar, elige solo tres de las cuatro tarjetas distintas y cuenta las filas de tres: compáralas con $4 \cdot 3 \cdot 2$.`,
    },

    formulas: [
      r`n! = n(n-1)(n-2)\cdots 2 \cdot 1`,
      r`P(n,k) = \frac{n!}{(n-k)!}`,
      r`\frac{n!}{n_1!\, n_2! \cdots n_r!}`,
    ],

    mistakes: [
      {
        wrong: r`Ordenar $4$ libros distintos: $4 + 3 + 2 + 1 = 10$ formas.`,
        right: r`$4! = 4 \cdot 3 \cdot 2 \cdot 1 = 24$ formas.`,
        why: r`Cada elección se combina con todas las anteriores, así que se **multiplica**, no se suma.`,
      },
      {
        wrong: r`Letras de MAMA: $4! = 24$ ordenaciones.`,
        right: r`$\frac{4!}{2!\,2!} = 6$ ordenaciones.`,
        why: r`Las dos M y las dos A son idénticas: intercambiarlas no cambia la palabra. Divide entre $2!$ por cada letra repetida.`,
      },
      {
        wrong: r`$P(10, 3) = \frac{10!}{3!} = 604\,800$`,
        right: r`$P(10, 3) = \frac{10!}{7!} = 10 \cdot 9 \cdot 8 = 720$`,
        why: r`El denominador es $(n-k)!$, no $k!$. Fíjate en que solo quedan tres factores: los que corresponden a los tres lugares.`,
      },
    ],

    realWorld: r`Las permutaciones cuentan órdenes de llegada, calendarios de partidos, claves sin repetir caracteres y la cantidad de secuencias posibles de ADN o de letras; son la base de la seguridad de muchas contraseñas.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'elegir-ordenar':
        return elegirOrdenar(rng, level);
      case 'repetidos':
        return repetidos(rng, level);
      case 'restricciones':
        return restricciones(rng, level);
      default:
        return ordenarTodos(rng, level);
    }
  },
});
