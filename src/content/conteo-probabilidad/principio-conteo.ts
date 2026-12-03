/**
 * Principio fundamental de conteo: contar resultados posibles multiplicando las
 * opciones de cada etapa (con etapas dependientes y casos que se suman).
 */
import { defineTopic, r, ans, step, fmt, graph, table, NAMES } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { prodTex, prodExpr, prod, prefixProd, ORDINALS } from './_conteo-probabilidad-a';

const VARIANTS = ['elecciones', 'codigos', 'rutas', 'casos-etapas'] as const;
type Variant = (typeof VARIANTS)[number];

/** Pasos comunes: aplicar el principio de multiplicación a una lista de factores. */
function multiplyStep(factors: number[], what: string): ReturnType<typeof step>[] {
  const total = prod(factors);
  const steps: ReturnType<typeof step>[] = [];
  if (factors.length >= 3) {
    const k = 2;
    const partial = prefixProd(factors, k);
    steps.push(
      step(
        r`Por cada una de las opciones de la primera etapa hay todas las de la segunda, así que se **multiplica**. Empieza con las dos primeras etapas.`,
        r`${prodTex(factors.slice(0, k))} = ${fmt.thousands(partial)}`,
        { prompt: r`¿Cuánto es $${prodTex(factors.slice(0, k))}$?`, answer: ans.num(partial) },
      ),
    );
    steps.push(
      step(
        r`Sigue multiplicando por las opciones de las etapas que faltan.`,
        r`${prodTex(factors)} = ${fmt.thousands(total)}`,
      ),
    );
  } else {
    steps.push(
      step(
        r`Por cada una de las opciones de la primera etapa hay todas las de la segunda, así que se **multiplica**.`,
        r`${prodTex(factors)} = ${fmt.thousands(total)}`,
        { prompt: r`¿Cuánto es $${prodTex(factors)}$?`, answer: ans.num(total) },
      ),
    );
  }
  steps.push(step(r`Hay $${fmt.thousands(total)}$ ${what}.`));
  return steps;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: elecciones independientes                                      */
/* -------------------------------------------------------------------------- */

interface Stage {
  one: string;
  many: string;
}
interface Scenario {
  intro: (name: string) => string;
  noun: string;
  stages: Stage[];
}

const SCENARIOS: Scenario[] = [
  {
    intro: (name) => `${name} tiene`,
    noun: 'atuendos',
    stages: [
      { one: 'una camisa', many: 'camisas' },
      { one: 'un pantalón', many: 'pantalones' },
      { one: 'un par de zapatos', many: 'pares de zapatos' },
      { one: 'una gorra', many: 'gorras' },
    ],
  },
  {
    intro: () => `Un restaurante ofrece`,
    noun: 'comidas completas',
    stages: [
      { one: 'una entrada', many: 'entradas' },
      { one: 'un plato fuerte', many: 'platos fuertes' },
      { one: 'un postre', many: 'postres' },
      { one: 'una bebida', many: 'bebidas' },
    ],
  },
  {
    intro: () => `Una tienda ofrece`,
    noun: 'teléfonos distintos',
    stages: [
      { one: 'un modelo', many: 'modelos' },
      { one: 'un color', many: 'colores' },
      { one: 'una capacidad de almacenamiento', many: 'capacidades de almacenamiento' },
      { one: 'un tipo de funda', many: 'tipos de funda' },
    ],
  },
  {
    intro: () => `Una heladería ofrece`,
    noun: 'helados distintos',
    stages: [
      { one: 'un tamaño', many: 'tamaños' },
      { one: 'un sabor', many: 'sabores' },
      { one: 'una cobertura', many: 'coberturas' },
      { one: 'un tipo de cono', many: 'tipos de cono' },
    ],
  },
];

function elecciones(rng: Rng, level: Level): Problem {
  const sc = rng.pick(SCENARIOS);
  const k = level === 1 ? 2 : level === 2 ? 3 : 4;
  const hi = level === 1 ? 5 : level === 2 ? 6 : 5;
  const nums = Array.from({ length: k }, () => rng.int(2, hi));
  const stages = sc.stages.slice(0, k);
  const counts = stages.map((s, i) => `${nums[i]} ${s.many}`);
  const name = rng.pick(NAMES);
  const total = prod(nums);

  return {
    variant: 'elecciones',
    statement: r`${sc.intro(name)} ${fmt.list(counts)}. ¿Cuántos ${sc.noun} se pueden formar eligiendo ${fmt.list(stages.map((s) => s.one))}?`,
    answer: ans.num(total),
    oracle: { kind: 'value', expr: prodExpr(nums) },
    seconds: 30 + 15 * k,
    hints: [
      r`Cada elección es una etapa. Escribe cuántas opciones tienes en cada una.`,
      r`Las etapas no se influyen entre sí: el número total se obtiene multiplicando las opciones de todas las etapas.`,
    ],
    solution: [
      step(
        r`Identifica las etapas y cuenta las opciones de cada una: ${fmt.list(stages.map((s, i) => `${nums[i]} ${s.many}`))}.`,
      ),
      ...multiplyStep(nums, sc.noun),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: claves, placas y números (con y sin repetición)                */
/* -------------------------------------------------------------------------- */

type CodeKind = 'pin-repite' | 'pin-distintos' | 'placa' | 'numero';

function codigos(rng: Rng, level: Level): Problem {
  const kind: CodeKind =
    level === 1
      ? rng.pick(['pin-repite', 'pin-repite', 'pin-distintos'] as CodeKind[])
      : level === 2
        ? rng.pick(['placa', 'pin-distintos', 'numero'] as CodeKind[])
        : rng.pick(['placa', 'pin-distintos', 'numero', 'numero'] as CodeKind[]);

  let statement = '';
  let factors: number[] = [];
  const lines: string[] = [];

  if (kind === 'pin-repite') {
    const k = level === 1 ? rng.int(2, 3) : 4;
    factors = Array(k).fill(10);
    statement = rng.bool()
      ? r`La clave de una tarjeta tiene ${k} dígitos (del 0 al 9) y los dígitos **se pueden repetir**. ¿Cuántas claves distintas hay?`
      : r`Un candado tiene ${k} ruedas y cada una se fija de forma independiente en un dígito del 0 al 9. ¿Cuántas combinaciones distintas puede tener?`;
    factors.forEach((_, i) => lines.push(`- ${i + 1}.ª posición: $10$ opciones (cualquier dígito).`));
  } else if (kind === 'pin-distintos') {
    const k = level === 1 ? rng.int(2, 3) : level === 2 ? rng.int(3, 4) : rng.int(4, 5);
    factors = Array.from({ length: k }, (_, i) => 10 - i);
    statement = r`Una clave de ${k} dígitos (del 0 al 9) **no puede repetir** ningún dígito. ¿Cuántas claves distintas hay?`;
    factors.forEach((f, i) =>
      lines.push(
        i === 0
          ? `- 1.ª posición: $10$ opciones (cualquier dígito).`
          : `- ${i + 1}.ª posición: $${f}$ opciones (los $10$ dígitos menos los $${i}$ ya usados).`,
      ),
    );
  } else if (kind === 'placa') {
    const L = 2;
    const D = level === 2 ? rng.int(2, 3) : rng.int(2, 3);
    if (level === 2) {
      factors = [...Array(L).fill(26), ...Array(D).fill(10)];
      statement = r`Una placa tiene ${L} letras seguidas de ${D} dígitos. Se usan las $26$ letras del alfabeto y los dígitos del 0 al 9, y tanto letras como dígitos **se pueden repetir**. ¿Cuántas placas distintas hay?`;
      for (let i = 0; i < L; i++) lines.push(`- ${i + 1}.ª letra: $26$ opciones.`);
      for (let i = 0; i < D; i++) lines.push(`- ${i + 1}.º dígito: $10$ opciones.`);
    } else {
      factors = [26, 25, ...Array(D).fill(10)];
      statement = r`Una placa tiene ${L} letras seguidas de ${D} dígitos. Hay $26$ letras disponibles y los dígitos del 0 al 9. Las letras **no se pueden repetir** entre sí, pero los dígitos **sí**. ¿Cuántas placas distintas hay?`;
      lines.push(`- 1.ª letra: $26$ opciones.`);
      lines.push(`- 2.ª letra: $25$ opciones (cualquiera menos la que ya usaste).`);
      for (let i = 0; i < D; i++) lines.push(`- ${i + 1}.º dígito: $10$ opciones.`);
    }
  } else {
    const k = level === 2 ? rng.int(3, 4) : rng.int(3, 4);
    const repeat = level === 2 ? true : rng.bool(0.3);
    if (repeat) {
      factors = [9, ...Array(k - 1).fill(10)];
      statement = r`¿Cuántos números de ${k} cifras hay? La primera cifra no puede ser $0$, y las cifras **se pueden repetir**.`;
      lines.push(`- 1.ª cifra: $9$ opciones (del $1$ al $9$, porque no puede ser $0$).`);
      for (let i = 1; i < k; i++) lines.push(`- ${i + 1}.ª cifra: $10$ opciones.`);
    } else {
      factors = [9, ...Array.from({ length: k - 1 }, (_, i) => 9 - i)];
      statement = r`¿Cuántos números de ${k} cifras hay si la primera cifra no puede ser $0$ y **ninguna cifra se repite**?`;
      lines.push(`- 1.ª cifra: $9$ opciones (del $1$ al $9$, porque no puede ser $0$).`);
      for (let i = 1; i < k; i++)
        lines.push(
          i === 1
            ? `- 2.ª cifra: $9$ opciones (los $10$ dígitos menos la primera cifra; ahora el $0$ sí puede aparecer).`
            : `- ${i + 1}.ª cifra: $${factors[i]}$ opciones (los $10$ dígitos menos los $${i}$ ya usados).`,
        );
    }
  }

  const total = prod(factors);
  const hintRestr =
    kind === 'numero'
      ? r`Empieza por la posición con la restricción (la primera cifra no puede ser $0$): ahí hay menos opciones.`
      : kind === 'pin-distintos'
        ? r`Cada vez que eliges un dígito, queda uno menos disponible para la siguiente posición.`
        : r`Cuenta las opciones de cada posición por separado; aquí no hay restricciones entre posiciones.`;

  return {
    variant: 'codigos',
    statement,
    answer: ans.num(total),
    oracle: { kind: 'value', expr: prodExpr(factors) },
    seconds: 60 + 10 * factors.length,
    hints: [r`Piensa en llenar las posiciones de una en una, de izquierda a derecha.`, hintRestr],
    solution: [
      step(r`Cada posición es una etapa. Cuenta cuántas opciones tiene cada una, según lo que se permite:

${lines.join('\n')}`),
      ...multiplyStep(factors, 'posibilidades'),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: rutas entre ciudades                                           */
/* -------------------------------------------------------------------------- */

const CITIES = ['Puebla', 'Toluca', 'Oaxaca', 'Morelia', 'Tlaxcala', 'Cuernavaca', 'Querétaro', 'Pachuca', 'Xalapa', 'Colima'];

function rutas(rng: Rng, level: Level): Problem {
  const mode: 'una-via' | 'redondo-libre' | 'redondo-distinto' =
    level === 1 ? 'una-via' : level === 2 ? rng.pick(['una-via', 'redondo-libre']) : rng.pick(['redondo-libre', 'redondo-distinto']);
  const longTrip = mode === 'una-via' && level >= 2;
  const cities = rng.pickN(CITIES, longTrip ? 4 : 3);
  const [A, B, C, D] = cities;
  const lo = mode === 'redondo-distinto' ? 3 : 2;
  const n = Array.from({ length: longTrip ? 3 : 2 }, () => rng.int(lo, 5));

  let statement: string;
  let factors: number[];
  let lines: string[];
  if (mode === 'una-via') {
    const legs = longTrip
      ? `${n[0]} carreteras de ${A} a ${B}, ${n[1]} de ${B} a ${C} y ${n[2]} de ${C} a ${D}`
      : `${n[0]} carreteras de ${A} a ${B} y ${n[1]} de ${B} a ${C}`;
    statement = r`Hay ${legs}. ¿Cuántas rutas distintas hay para ir de ${A} a ${longTrip ? D : C} pasando por ${longTrip ? `${B} y ${C}` : B}?`;
    factors = n;
    lines = longTrip
      ? [`- ${A} a ${B}: $${n[0]}$ carreteras.`, `- ${B} a ${C}: $${n[1]}$ carreteras.`, `- ${C} a ${D}: $${n[2]}$ carreteras.`]
      : [`- ${A} a ${B}: $${n[0]}$ carreteras.`, `- ${B} a ${C}: $${n[1]}$ carreteras.`];
  } else if (mode === 'redondo-libre') {
    statement = r`Hay ${n[0]} carreteras de ${A} a ${B} y ${n[1]} de ${B} a ${C}. Un viaje redondo va de ${A} a ${C} pasando por ${B} y regresa de ${C} a ${A} pasando por ${B}. Para regresar se puede usar cualquier carretera, incluso la misma de ida. ¿Cuántos viajes redondos distintos hay?`;
    factors = [n[0], n[1], n[1], n[0]];
    lines = [
      `- Ida, ${A} a ${B}: $${n[0]}$ carreteras.`,
      `- Ida, ${B} a ${C}: $${n[1]}$ carreteras.`,
      `- Regreso, ${C} a ${B}: $${n[1]}$ carreteras (puedes repetir una).`,
      `- Regreso, ${B} a ${A}: $${n[0]}$ carreteras (puedes repetir una).`,
    ];
  } else {
    statement = r`Hay ${n[0]} carreteras de ${A} a ${B} y ${n[1]} de ${B} a ${C}. Un viaje redondo va de ${A} a ${C} pasando por ${B} y regresa de ${C} a ${A} pasando por ${B}, **sin repetir** ninguna carretera de ida en el regreso. ¿Cuántos viajes redondos distintos hay?`;
    factors = [n[0], n[1], n[1] - 1, n[0] - 1];
    lines = [
      `- Ida, ${A} a ${B}: $${n[0]}$ carreteras.`,
      `- Ida, ${B} a ${C}: $${n[1]}$ carreteras.`,
      `- Regreso, ${C} a ${B}: $${n[1] - 1}$ carreteras (todas menos la que usaste de ida).`,
      `- Regreso, ${B} a ${A}: $${n[0] - 1}$ carreteras (todas menos la que usaste de ida).`,
    ];
  }
  const total = prod(factors);

  return {
    variant: 'rutas',
    statement,
    answer: ans.num(total),
    oracle: { kind: 'value', expr: prodExpr(factors) },
    seconds: 60,
    hints: [
      r`Cada tramo del viaje es una etapa; cuenta cuántas carreteras puedes tomar en cada tramo.`,
      mode === 'redondo-distinto'
        ? r`En el regreso, una carretera de cada tramo ya fue usada y no puede volver a elegirse.`
        : r`Multiplica las opciones de todos los tramos, en orden.`,
    ],
    solution: [
      step(r`Divide el viaje en tramos (etapas) y cuenta las carreteras posibles en cada uno:

${lines.join('\n')}`),
      ...multiplyStep(factors, 'rutas posibles'),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: casos que se suman y etapas que se multiplican                 */
/* -------------------------------------------------------------------------- */

function casosEtapas(rng: Rng, level: Level): Problem {
  const three = level === 3;
  const comida = rng.bool();
  const a = rng.int(2, 5);
  const b = rng.int(2, 5);
  const e = rng.int(2, 4);
  const cases = three ? [a, b, e] : [a, b];
  const sumCases = cases.reduce((x, y) => x + y, 0);
  const after = three ? [rng.int(2, 4), rng.int(2, 3)] : [rng.int(2, 4)];
  const factors = [sumCases, ...after];
  const total = prod(factors);

  let statement: string;
  let caseText: string;
  let afterText: string;
  if (comida) {
    caseText = three
      ? `${a} de carne, ${b} de pescado y ${e} vegetarianos`
      : `${a} de carne y ${b} de pescado`;
    afterText = three
      ? `una bebida entre ${after[0]} y un postre entre ${after[1]}`
      : `una bebida entre ${after[0]}`;
    statement = r`En un menú hay platos fuertes: ${caseText}. Se elige **un solo** plato fuerte y además ${afterText}. ¿Cuántas comidas distintas se pueden armar?`;
  } else {
    caseText = three
      ? `${a} autobuses, ${b} trenes o ${e} vuelos`
      : `${a} autobuses o ${b} trenes`;
    afterText = three
      ? `${after[0]} hoteles, y en cada ciudad de destino ${after[1]} tours`
      : `${after[0]} hoteles`;
    statement = r`Para viajar a una ciudad puedes elegir **un solo** medio de transporte: ${caseText}. Después eliges ${three ? `un hotel entre ${after[0]} y un tour entre ${after[1]}` : `un hotel entre ${after[0]}`}. ¿Cuántos viajes distintos se pueden armar?`;
  }

  const sumTex = cases.join(' + ');
  const noun = comida ? 'comidas' : 'viajes';
  return {
    variant: 'casos-etapas',
    statement,
    answer: ans.num(total),
    oracle: { kind: 'value', expr: `(${cases.join('+')})*${prodExpr(after)}` },
    seconds: 90,
    hints: [
      r`Elegir «uno solo de varios tipos» son casos que no se combinan entre sí: sus opciones se **suman**.`,
      r`Luego las etapas siguientes (que sí se hacen todas) se **multiplican** por ese total.`,
    ],
    solution: [
      step(
        r`La primera elección es de **un solo** tipo, así que los casos no se combinan: suma las opciones de todos los casos.`,
        r`${sumTex} = ${sumCases}`,
        { prompt: r`¿Cuántas opciones hay en total en la primera elección?`, answer: ans.num(sumCases) },
      ),
      step(
        r`Las etapas siguientes se hacen todas, una después de otra, así que se multiplican las opciones de cada etapa.`,
        r`${prodTex(factors)}${after.length > 1 ? r` = ${sumCases * after[0]} \cdot ${after[1]}` : ''} = ${fmt.thousands(total)}`,
      ),
      step(r`Hay $${fmt.thousands(total)}$ ${noun} distintos. Regla: «o» entre casos exclusivos suma; «y» entre etapas multiplica.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'conteo-probabilidad/principio-conteo',

  lesson: {
    intro: r`Cuando un resultado se arma por **etapas**, no hace falta listar todas las posibilidades: basta **multiplicar** el número de opciones de cada etapa. Si eliges una camisa entre 3 y luego un pantalón entre 4, tienes $3 \cdot 4 = 12$ atuendos. Este es el principio fundamental de conteo, y es la base de todo lo demás en conteo y probabilidad.`,

    visual: {
      text: r`El diagrama de árbol muestra el principio en acción. Del punto de partida salen las \azul{2 camisas}; de cada camisa salen los \rojo{3 pantalones}. Cada camino completo, de izquierda a derecha, es un atuendo distinto, y hay uno por cada rojo al final. Como cada una de las \azul{2} ramas azules se divide en \rojo{3} ramas rojas:

$$\azul{2} \cdot \rojo{3} = 6 \text{ atuendos}$$

La tabla muestra lo mismo ordenado: \azul{2 filas} (camisas) por \rojo{3 columnas} (pantalones) dan 6 casillas, una por atuendo.`,
      figures: [
        {
          figure: graph({
            x: [-1, 10],
            y: [-5, 5],
            axes: false,
            grid: false,
            segments: [
              { from: [0, 0], to: [3.5, 2.2], color: 'azul' },
              { from: [0, 0], to: [3.5, -2.2], color: 'azul' },
              ...[3.8, 2.2, 0.6].map((y) => ({ from: [3.5, 2.2] as [number, number], to: [8, y] as [number, number], color: 'rojo' as const })),
              ...[-0.6, -2.2, -3.8].map((y) => ({ from: [3.5, -2.2] as [number, number], to: [8, y] as [number, number], color: 'rojo' as const })),
            ],
            points: [
              { x: 0, y: 0, color: 'gris' },
              { x: 3.5, y: 2.2, color: 'azul', label: r`C_1` },
              { x: 3.5, y: -2.2, color: 'azul', label: r`C_2` },
              ...[3.8, 2.2, 0.6, -0.6, -2.2, -3.8].map((y, i) => ({ x: 8, y, color: 'rojo' as const, label: `P_${(i % 3) + 1}` })),
            ],
            alt: `Diagrama de árbol: del inicio salen dos ramas azules, una por cada camisa. De cada camisa salen tres ramas rojas, una por cada pantalón. Al final hay seis puntos, uno por cada atuendo posible.`,
          }),
          caption: r`Dos ramas azules, y de cada una tres rojas: $\azul{2} \cdot \rojo{3} = 6$ caminos completos.`,
        },
        {
          figure: table({
            headers: [r`$\;$`, r`\rojo{$P_1$}`, r`\rojo{$P_2$}`, r`\rojo{$P_3$}`],
            rows: [
              [r`\azul{$C_1$}`, r`$C_1P_1$`, r`$C_1P_2$`, r`$C_1P_3$`],
              [r`\azul{$C_2$}`, r`$C_2P_1$`, r`$C_2P_2$`, r`$C_2P_3$`],
            ],
            alt: `Tabla con dos filas, una por camisa, y tres columnas, una por pantalón. Cada una de las seis casillas es un atuendo.`,
          }),
          caption: r`Filas por columnas: $\azul{2} \cdot \rojo{3} = 6$ casillas.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que vas a armar un atuendo. Tienes dos camisas y tres pantalones. ¿Cuántos atuendos distintos puedes formar? ' +
        'Toma la primera camisa: la puedes combinar con los tres pantalones, y eso da tres atuendos. Ahora toma la segunda camisa: también la puedes combinar con los tres pantalones, otros tres atuendos. ' +
        'En total, tres y tres: seis. Pero fíjate en el truco: en lugar de sumar tres más tres, multiplicaste dos por tres. ' +
        'Esa es la idea central. Cuando algo se hace por etapas, y cada opción de una etapa se puede combinar con todas las de la siguiente, se multiplica el número de opciones de cada etapa. ' +
        'Si hubiera también cuatro pares de zapatos, serían dos por tres por cuatro, o sea veinticuatro atuendos. ' +
        'Cuidado con las restricciones: si una letra no se puede repetir, la siguiente etapa tiene una opción menos. ' +
        'Y si en vez de combinar etapas escoges un solo tipo entre varios, entonces sí se suman las opciones.',
      mnemonic: 'Etapas que se hacen todas, se multiplican. Casos entre los que eliges uno solo, se suman.',
      selfTalk: 'Explica con tus palabras por qué, para armar un atuendo con camisa y pantalón, se multiplican las opciones en lugar de sumarlas.',
    },

    reading: {
      text: r`**Principio fundamental de conteo (de multiplicación).** Si un proceso consta de $k$ etapas sucesivas, y la etapa $1$ puede realizarse de $n_1$ formas, la etapa $2$ de $n_2$ formas, …, la etapa $k$ de $n_k$ formas, entonces el proceso completo puede realizarse de

$$N = n_1 \cdot n_2 \cdots n_k$$

formas distintas. Esto vale aunque las *opciones concretas* de una etapa dependan de lo que se eligió antes, siempre que el *número* de opciones de cada etapa no cambie según esas elecciones previas.

**Procedimiento.**

1. Divide el proceso en etapas (por ejemplo, llenar las posiciones de una clave de izquierda a derecha).
2. Para cada etapa, cuenta las opciones que quedan disponibles, respetando las restricciones del problema. Cuando hay una restricción (como «la primera cifra no es $0$»), conviene empezar por la etapa restringida.
3. Multiplica los números obtenidos.

**Notas.**

- Con repetición permitida, $k$ etapas con $n$ opciones cada una dan $n^k$ resultados.
- Sin repetición, cada etapa tiene una opción menos que la anterior: $n(n-1)(n-2)\cdots$.
- **Principio de suma.** Si un resultado puede obtenerse eligiendo *uno solo* de varios casos mutuamente excluyentes, con $n_1, n_2, \ldots$ opciones en cada caso, el total es $n_1 + n_2 + \cdots$. Se suman los casos y se multiplican las etapas: por ejemplo, $(n_1 + n_2) \cdot m$.
- Un diagrama de árbol sirve para comprobar el resultado en casos pequeños.`,
      terms: [
        { term: 'Etapa', def: r`Cada una de las decisiones sucesivas que forman un proceso, como elegir una prenda o llenar una posición de una clave.` },
        { term: 'Principio de multiplicación', def: r`El total de resultados de un proceso por etapas es el producto de las opciones de cada etapa.` },
        { term: 'Casos mutuamente excluyentes', def: r`Alternativas entre las que se elige solo una; sus opciones se suman.` },
      ],
    },

    kinesthetic: {
      activity: r`Toma una hoja y haz tú mismo un diagrama de árbol. **Predice** primero: tienes $2$ tipos de pan, $3$ rellenos y $2$ salsas para un sándwich; ¿cuántos sándwiches distintos crees que hay? Anota tu predicción. Ahora dibuja el árbol: una rama por cada pan, de cada una salen las ramas de los rellenos y de cada una las de las salsas. Cuenta los caminos completos y compara con el producto $2 \cdot 3 \cdot 2$. Después añade una restricción (por ejemplo, que el relleno 3 no combine con la salsa 2), vuelve a contar y descubre por qué entonces el simple producto ya no sirve sin ajustes.`,
    },

    formulas: [
      r`N = n_1 \cdot n_2 \cdots n_k`,
      r`n^k \text{ (con repetición)}`,
      r`n(n-1)(n-2)\cdots(n-k+1) \text{ (sin repetición)}`,
      r`N = n_1 + n_2 \text{ (casos excluyentes)}`,
    ],

    mistakes: [
      {
        wrong: r`Con $3$ camisas y $4$ pantalones: $3 + 4 = 7$ atuendos.`,
        right: r`$3 \cdot 4 = 12$ atuendos.`,
        why: r`Cada camisa se combina con *todos* los pantalones, no solo con uno. Cuando se hacen todas las etapas, se multiplica. Se suma solo cuando eliges uno entre casos que no se mezclan.`,
      },
      {
        wrong: r`Números de $3$ cifras: $10 \cdot 10 \cdot 10 = 1000$.`,
        right: r`$9 \cdot 10 \cdot 10 = 900$.`,
        why: r`La primera cifra no puede ser $0$ (si lo fuera, el número tendría menos cifras). Cuenta primero la posición con restricción.`,
      },
      {
        wrong: r`Clave de $3$ dígitos distintos: $10 \cdot 10 \cdot 10$.`,
        right: r`$10 \cdot 9 \cdot 8 = 720$.`,
        why: r`Si no se pueden repetir, cada dígito que eliges ya no está disponible: en cada etapa hay una opción menos.`,
      },
    ],

    realWorld: r`Los fabricantes cuentan configuraciones de producto, las empresas diseñan claves y placas con suficientes combinaciones, y la seguridad informática mide la fortaleza de una contraseña contando cuántas hay posibles.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>(level === 1 ? ['elecciones', 'codigos', 'rutas'] : [...VARIANTS]);
    switch (v) {
      case 'codigos':
        return codigos(rng, level);
      case 'rutas':
        return rutas(rng, level);
      case 'casos-etapas':
        return casosEtapas(rng, level);
      default:
        return elecciones(rng, level);
    }
  },
});

void ORDINALS;
