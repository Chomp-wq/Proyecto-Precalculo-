/**
 * Sumas aritméticas: suma de los primeros n términos de una sucesión aritmética.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, NAMES } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { F, numAns, listTex, sumTex } from './_sucesiones-a';

const VARIANTS = ['suma-formula', 'suma-lista', 'sigma', 'dato-faltante'] as const;
type Variant = (typeof VARIANTS)[number];

const DOT = r`\cdot`;

const termAt = (a1: Frac, d: Frac, n: number): Frac => a1.add(d.mul(n - 1));
/** Suma de los primeros n términos: n(a1 + an)/2. */
const seriesSum = (a1: Frac, an: Frac, n: number): Frac => a1.add(an).mul(n).div(2);
const fracNote = (...fs: Frac[]): string => (fs.every((f) => f.isInt()) ? '' : ' Escribe la respuesta como entero o fracción simplificada.');

function pickArith(rng: Rng, level: Level): { a1: Frac; d: Frac } {
  if (level === 1) return { a1: F(rng.int(1, 10)), d: F(rng.int(1, 6)) };
  if (level === 2) return { a1: F(rng.intNZ(-10, 20)), d: F(rng.intNZ(-6, 8)) };
  if (rng.bool(0.6)) {
    return { a1: Frac.of(rng.int(-20, 30), 2), d: Frac.of(rng.pick([1, 3, 5, 7]) * rng.sign(), 2) };
  }
  return { a1: F(rng.intNZ(-15, 25)), d: F(rng.intNZ(-9, 9, [1, -1])) };
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: suma de los primeros n términos                                */
/* -------------------------------------------------------------------------- */

function sumaFormula(rng: Rng, level: Level): Problem {
  let { a1, d } = pickArith(rng, level);
  const n = level === 1 ? rng.int(8, 14) : level === 2 ? rng.int(12, 30) : rng.int(15, 40);
  const useContext = level === 2 && rng.bool(0.4);
  if (useContext) {
    a1 = F(rng.int(3, 15));
    d = F(rng.int(1, 6));
  }
  const an = termAt(a1, d, n);
  const sum = seriesSum(a1, an, n);
  const pairSum = a1.add(an);
  const terms = Array.from({ length: 4 }, (_, i) => termAt(a1, d, i + 1));
  const name = rng.pick(NAMES);

  let statement: string;
  if (level === 1) {
    statement = r`Los primeros términos de una sucesión aritmética son $${listTex(terms)}, \ldots$ Calcula la suma de sus primeros $${n}$ términos.`;
  } else if (useContext) {
    const ctx = rng.pick(['filas', 'ahorro', 'correr']);
    const dv = d.toNumber();
    const a = a1.toNumber();
    if (ctx === 'filas') {
      statement = r`Un auditorio tiene $${n}$ filas. La primera fila tiene $${a}$ asientos y cada fila siguiente tiene $${dv}$ ${dv === 1 ? 'asiento' : 'asientos'} más que la anterior. ¿Cuántos asientos hay en total?`;
    } else if (ctx === 'ahorro') {
      statement = r`${name} ahorra $${a}$ pesos la primera semana y cada semana ahorra $${dv}$ ${dv === 1 ? 'peso' : 'pesos'} más que la semana anterior. ¿Cuántos pesos habrá ahorrado en total al terminar la semana $${n}$?`;
    } else {
      statement = r`${name} entrena corriendo: el primer día recorre $${a}$ kilómetros y cada día siguiente recorre $${dv}$ ${dv === 1 ? 'kilómetro' : 'kilómetros'} más que el día anterior. ¿Cuántos kilómetros habrá recorrido en total después de $${n}$ días?`;
    }
  } else {
    statement = r`Una sucesión aritmética tiene primer término $a_1 = ${fmt.num(a1)}$ y diferencia común $d = ${fmt.num(d)}$. Calcula la suma de sus primeros $${n}$ términos, $S_{${n}}$.${fracNote(sum)}`;
  }

  return {
    variant: 'suma-formula',
    statement,
    answer: numAns(sum),
    oracle: { kind: 'value', expr: `${n}*(2*(${a1.toExpr()})+(${n}-1)*(${d.toExpr()}))/2` },
    seconds: level === 1 ? 70 : 110,
    calc: level === 3,
    hints: [
      r`Usa $S_n = \dfrac{n}{2}(a_1 + a_n)$. Para eso necesitas el último término, $a_{${n}} = a_1 + (${n} - 1)d$.`,
      r`Calcula primero $a_{${n}}$, suma primero y último, y multiplica por $\frac{${n}}{2}$.`,
    ],
    solution: [
      step(
        level === 1
          ? r`Halla la diferencia común restando términos consecutivos: $d = ${fmt.num(terms[1])} - ${fmt.paren(terms[0])} = ${fmt.num(d)}$. El primer término es $a_1 = ${fmt.num(a1)}$.`
          : r`Identifica los datos: primer término $a_1 = ${fmt.num(a1)}$, diferencia común $d = ${fmt.num(d)}$ y $n = ${n}$ términos.`,
        undefined,
        level === 1 ? { prompt: r`¿Cuál es la diferencia común $d$?`, answer: numAns(d) } : undefined,
      ),
      step(
        r`Calcula el último término que se suma, $a_{${n}}$, con $a_n = a_1 + (n - 1)d$.`,
        r`a_{${n}} = ${fmt.num(a1)} + ${n - 1} ${DOT} ${fmt.paren(d)} = ${fmt.num(an)}`,
        { prompt: r`¿Cuánto vale $a_{${n}}$?`, answer: numAns(an) },
      ),
      step(
        r`Aplica la fórmula $S_n = \frac{n}{2}(a_1 + a_n)$: el promedio del primero y el último, multiplicado por el número de términos.`,
        r`S_{${n}} = \frac{${n}}{2}\left(${fmt.num(a1)} + ${fmt.paren(an)}\right) = \frac{${n}}{2} ${DOT} ${fmt.paren(pairSum)}`,
        { prompt: r`¿Cuánto vale $a_1 + a_{${n}}$?`, answer: numAns(pairSum) },
      ),
      step(r`Multiplica.`, r`S_{${n}} = ${fmt.num(sum)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: suma de una lista finita                                       */
/* -------------------------------------------------------------------------- */

function sumaLista(rng: Rng, level: Level): Problem {
  const { a1, d } = pickArith(rng, level);
  const n = level === 1 ? rng.int(10, 25) : rng.int(12, 45);
  const last = termAt(a1, d, n);
  const sum = seriesSum(a1, last, n);
  const first3 = [0, 1, 2].map((i) => termAt(a1, d, i + 1));
  const listTexStr = r`${sumTex(first3)} + \cdots ${fmt.signed(last)}`;
  const given = level === 1;
  const diff = last.sub(a1);
  const pairSum = a1.add(last);
  const oracleExpr = `${n}*(2*(${a1.toExpr()})+(${n}-1)*(${d.toExpr()}))/2`;

  return {
    variant: 'suma-lista',
    statement: given
      ? r`La suma $${listTexStr}$ tiene $${n}$ términos y es aritmética. Calcula su valor.`
      : r`Calcula la suma $${listTexStr}$, cuyos términos forman una sucesión aritmética.${fracNote(sum)}`,
    answer: numAns(sum),
    oracle: { kind: 'value', expr: oracleExpr },
    seconds: given ? 55 : 130,
    calc: level === 3,
    hints: given
      ? [r`Usa $S_n = \dfrac{n}{2}(a_1 + a_n)$ con $n = ${n}$, el primer término y el último.`]
      : [
          r`Antes de sumar necesitas saber cuántos términos hay: $n = \dfrac{a_n - a_1}{d} + 1$.`,
          r`Con $n$, el primero y el último, usa $S_n = \dfrac{n}{2}(a_1 + a_n)$.`,
        ],
    solution: given
      ? [
          step(r`Identifica el primer término $a_1 = ${fmt.num(a1)}$, el último $a_{${n}} = ${fmt.num(last)}$ y el número de términos $n = ${n}$.`),
          step(
            r`Aplica $S_n = \frac{n}{2}(a_1 + a_n)$.`,
            r`S_{${n}} = \frac{${n}}{2}\left(${fmt.num(a1)} + ${fmt.paren(last)}\right) = \frac{${n}}{2} ${DOT} ${fmt.paren(pairSum)}`,
            { prompt: r`¿Cuánto vale $a_1 + a_{${n}}$?`, answer: numAns(pairSum) },
          ),
          step(r`Multiplica.`, r`S_{${n}} = ${fmt.num(sum)}`),
        ]
      : [
          step(
            r`Los términos son aritméticos: halla la diferencia común restando términos consecutivos.`,
            r`d = ${fmt.num(first3[1])} - ${fmt.paren(first3[0])} = ${fmt.num(d)}`,
            { prompt: r`¿Cuánto vale $d$?`, answer: numAns(d) },
          ),
          step(
            r`Cuenta cuántos términos hay: los saltos de tamaño $d$ entre $a_1 = ${fmt.num(a1)}$ y el último término, $${fmt.num(last)}$, son la diferencia total entre $d$, y hay un término más que saltos.`,
            r`n = (${fmt.num(last)} - ${fmt.paren(a1)}) \div ${fmt.paren(d)} + 1 = ${fmt.num(diff)} \div ${fmt.paren(d)} + 1 = ${n - 1} + 1 = ${n}`,
            { prompt: r`¿Cuántos términos tiene la suma?`, answer: ans.num(n) },
          ),
          step(
            r`Aplica $S_n = \frac{n}{2}(a_1 + a_n)$.`,
            r`S_{${n}} = \frac{${n}}{2}\left(${fmt.num(a1)} + ${fmt.paren(last)}\right) = \frac{${n}}{2} ${DOT} ${fmt.paren(pairSum)}`,
          ),
          step(r`Multiplica.`, r`S_{${n}} = ${fmt.num(sum)}`),
        ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: suma con notación sigma                                        */
/* -------------------------------------------------------------------------- */

function sumaSigma(rng: Rng, level: Level): Problem {
  const p = level === 1 ? rng.int(1, 4) : rng.intNZ(-4, 6);
  const q = rng.intNZ(-6, 8);
  const m = level === 3 ? rng.int(3, 9) : 1;
  const b = m + (level === 1 ? rng.int(10, 19) : level === 2 ? rng.int(19, 45) : rng.int(15, 35));
  const count = b - m + 1;
  const first = F(p * m + q);
  const last = F(p * b + q);
  const sum = seriesSum(first, last, count);
  const lin = fmt.linear(p, q, 'k');
  const pairSum = first.add(last);

  return {
    variant: 'sigma',
    statement: r`Evalúa $\sum_{k=${m}}^{${b}} \left(${lin}\right)$.`,
    answer: numAns(sum),
    oracle: { kind: 'value', expr: `${count}*(2*(${p * m + q})+(${count}-1)*(${p}))/2` },
    seconds: 120,
    calc: level === 3,
    hints: [
      r`Los términos $${lin}$ para $k = ${m}, ${m + 1}, \ldots$ forman una sucesión aritmética: cada uno suma $${p}$ al anterior.`,
      r`Cuenta los términos con $${b} - ${m} + 1$, calcula el primero y el último, y usa $S = \frac{n}{2}(a_1 + a_n)$.`,
    ],
    solution: [
      step(
        r`Cada término $${lin}$ crece (o decrece) siempre en $${p}$, así que la suma es aritmética. Cuenta los términos: de $k = ${m}$ a $k = ${b}$ hay $${b} - ${m} + 1$.`,
        r`n = ${count}`,
        { prompt: r`¿Cuántos términos tiene la suma?`, answer: ans.num(count) },
      ),
      step(
        r`Calcula el primer y el último término sustituyendo $k = ${m}$ y $k = ${b}$.`,
        r`a_{\text{primero}} = ${p} ${DOT} ${m} ${fmt.signed(q)} = ${fmt.num(first)},\qquad a_{\text{último}} = ${p} ${DOT} ${b} ${fmt.signed(q)} = ${fmt.num(last)}`,
        { prompt: r`¿Cuánto vale el término con $k = ${b}$?`, answer: numAns(last) },
      ),
      step(
        r`Aplica $S = \frac{n}{2}(a_{\text{primero}} + a_{\text{último}})$.`,
        r`S = \frac{${count}}{2}\left(${fmt.num(first)} + ${fmt.paren(last)}\right) = \frac{${count}}{2} ${DOT} ${fmt.paren(pairSum)} = ${fmt.num(sum)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: dato faltante a partir de la suma                              */
/* -------------------------------------------------------------------------- */

function datoFaltante(rng: Rng, level: Level): Problem {
  const { a1, d } = pickArith(rng, 2);
  const n = rng.int(6, 20);
  const an = termAt(a1, d, n);
  const S = seriesSum(a1, an, n);
  const twoSn = S.mul(2).div(n); // = a1 + an

  if (level === 2) {
    return {
      variant: 'dato-faltante',
      statement: r`La suma de los primeros $${n}$ términos de una sucesión aritmética es $S_{${n}} = ${fmt.num(S)}$ y su primer término es $a_1 = ${fmt.num(a1)}$. ¿Cuánto vale el término $a_{${n}}$?`,
      answer: numAns(an),
      oracle: { kind: 'roots', lhs: `${n}*((${a1.toExpr()})+L)/2`, rhs: `(${S.toExpr()})`, var: 'L' },
      seconds: 90,
      hints: [
        r`Escribe $S_n = \frac{n}{2}(a_1 + a_n)$ con los datos y deja $a_{${n}}$ como incógnita.`,
        r`Multiplica ambos lados por $\frac{2}{${n}}$ para despejar $a_1 + a_{${n}}$.`,
      ],
      solution: [
        step(r`Sustituye en la fórmula de la suma.`, r`${fmt.num(S)} = \frac{${n}}{2}\left(${fmt.num(a1)} + a_{${n}}\right)`),
        step(
          r`Multiplica ambos lados por $\frac{2}{${n}}$ para dejar sola la suma entre paréntesis.`,
          r`${fmt.num(a1)} + a_{${n}} = \frac{2 ${DOT} ${fmt.paren(S)}}{${n}} = ${fmt.num(twoSn)}`,
          { prompt: r`¿Cuánto vale $a_1 + a_{${n}}$?`, answer: numAns(twoSn) },
        ),
        step(r`Resta $${fmt.num(a1)}$.`, r`a_{${n}} = ${fmt.num(twoSn)} - ${fmt.paren(a1)} = ${fmt.num(an)}`),
      ],
    };
  }

  // Nivel 3 (y nivel 1 no se usa): hallar d con a_1, n y la suma.
  const rhs = twoSn.sub(a1.mul(2)); // (n-1)d
  return {
    variant: 'dato-faltante',
    statement: r`La suma de los primeros $${n}$ términos de una sucesión aritmética es $S_{${n}} = ${fmt.num(S)}$ y su primer término es $a_1 = ${fmt.num(a1)}$. Calcula la diferencia común $d$.${fracNote(d)}`,
    answer: numAns(d),
    oracle: { kind: 'roots', lhs: `${n}*(2*(${a1.toExpr()})+(${n}-1)*d)/2`, rhs: `(${S.toExpr()})`, var: 'd' },
    seconds: 130,
    hints: [
      r`Usa la forma $S_n = \frac{n}{2}\left(2a_1 + (n - 1)d\right)$: así $d$ aparece directamente.`,
      r`Despeja el paréntesis multiplicando por $\frac{2}{${n}}$, y después $(n - 1)d$.`,
    ],
    solution: [
      step(
        r`Escribe la suma con $a_n = a_1 + (n - 1)d$ ya sustituido: $S_n = \frac{n}{2}\left(2a_1 + (n - 1)d\right)$.`,
        r`${fmt.num(S)} = \frac{${n}}{2}\left(2 ${DOT} ${fmt.paren(a1)} + ${n - 1}d\right)`,
      ),
      step(
        r`Multiplica ambos lados por $\frac{2}{${n}}$.`,
        r`2 ${DOT} ${fmt.paren(a1)} + ${n - 1}d = ${fmt.num(twoSn)}`,
        { prompt: r`¿Cuánto vale $\frac{2 ${DOT} ${fmt.paren(S)}}{${n}}$?`, answer: numAns(twoSn) },
      ),
      step(r`Pasa $${fmt.num(a1.mul(2))}$ restando.`, r`${n - 1}d = ${fmt.num(twoSn)} - ${fmt.paren(a1.mul(2))} = ${fmt.num(rhs)}`),
      step(r`Divide entre $${n - 1}$.`, r`d = \frac{${fmt.num(rhs)}}{${n - 1}} = ${fmt.num(d)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'sucesiones/series-aritmeticas',

  lesson: {
    intro: r`Sumar los términos de una sucesión aritmética no exige sumarlos uno por uno. Si sumas el primero con el último, el segundo con el penúltimo, y así, todos los pares dan lo mismo. Por eso la suma de los primeros $n$ términos es $S_n = \frac{n}{2}(a_1 + a_n)$: la cantidad de términos por el promedio del primero y el último.`,

    visual: {
      text: r`En la tabla, la suma $3 + 7 + 11 + 15 + 19$ aparece dos veces: la fila \azul{azul} en orden y la fila \naranja{naranja} al revés. Cada columna suma lo mismo, \verde{22}, y hay $5$ columnas. Entonces las dos filas juntas suman $5 \cdot 22 = 110$, y una sola vale $S = 55$.

En la gráfica, los puntos \azul{azules} son los términos y los \naranja{naranjas} son los mismos al revés. Se cruzan justo en la línea \verde{verde}, el promedio $\frac{a_1 + a_n}{2} = 11$. La suma es $n$ veces ese promedio: $5 \cdot 11 = 55$.`,
      figures: [
        {
          figure: table({
            headers: [r`Posición`, r`$1$`, r`$2$`, r`$3$`, r`$4$`, r`$5$`],
            rows: [
              [r`\azul{$S$ en orden}`, r`\azul{$3$}`, r`\azul{$7$}`, r`\azul{$11$}`, r`\azul{$15$}`, r`\azul{$19$}`],
              [r`\naranja{$S$ al revés}`, r`\naranja{$19$}`, r`\naranja{$15$}`, r`\naranja{$11$}`, r`\naranja{$7$}`, r`\naranja{$3$}`],
              [r`\verde{Suma por columna}`, r`\verde{$22$}`, r`\verde{$22$}`, r`\verde{$22$}`, r`\verde{$22$}`, r`\verde{$22$}`],
            ],
            alt: 'Tabla de cinco columnas. La primera fila tiene tres, siete, once, quince y diecinueve. La segunda fila tiene los mismos números al revés. La tercera fila muestra que cada columna suma veintidós.',
          }),
          caption: r`$2S = 5 \cdot 22 = 110$, así que $S = 55$.`,
        },
        {
          figure: graph({
            x: [0, 6],
            y: [0, 22],
            points: [
              ...[1, 2, 3, 4, 5].map((k) => ({ x: k, y: 4 * k - 1, color: 'azul' as const })),
              ...[1, 2, 3, 4, 5].map((k) => ({ x: k, y: 23 - 4 * k, color: 'naranja' as const })),
            ],
            hlines: [{ at: 11, color: 'verde', dashed: true, label: r`\text{promedio} = 11` }],
            xLabel: 'n',
            alt: 'Cinco puntos azules que suben de tres a diecinueve y cinco puntos naranjas que bajan de diecinueve a tres, sobre las posiciones uno a cinco. Se cruzan en el punto medio, sobre una recta horizontal punteada verde a la altura once.',
          }),
          caption: r`Azul: los términos. Naranja: los mismos al revés. Verde: el promedio $11$ de primero y último.`,
        },
      ],
    },

    auditory: {
      script:
        'Cuenta la historia de un niño al que le pidieron sumar los números del uno al cien. En vez de sumar uno por uno, notó algo: uno más cien es ciento uno. Dos más noventa y nueve también es ciento uno. Tres más noventa y ocho, otra vez ciento uno. Todos los pares suman lo mismo. ' +
        'Como hay cien números, hay cincuenta pares, y la suma es cincuenta veces ciento uno: cinco mil cincuenta. ' +
        'Eso funciona con cualquier sucesión aritmética, porque suben siempre lo mismo. Primero y último suman igual que segundo y penúltimo. ' +
        'La receta es: suma el primer término con el último, multiplica por la cantidad de términos y divide entre dos. Dicho de otra forma, la cantidad de términos por el promedio del primero y el último. ' +
        'Si no te dan el último término, calcúlalo primero: el primero más la diferencia, multiplicada por ene menos uno. Y si no te dicen cuántos términos hay, cuéntalos con la diferencia: resta primero a último, divide entre la diferencia y suma uno.',
      mnemonic: 'Promedio de las puntas, por la cantidad de términos.',
      selfTalk: '¿Por qué, en una sucesión aritmética, el primer término más el último da lo mismo que el segundo más el penúltimo?',
    },

    reading: {
      text: r`**Definición.** La **serie aritmética** de $n$ términos es la suma $S_n = a_1 + a_2 + \cdots + a_n$, donde $a_k = a_1 + (k - 1)d$.

**Teorema.**

$$S_n = \frac{n}{2}\,(a_1 + a_n) = \frac{n}{2}\bigl(2a_1 + (n - 1)d\bigr).$$

*Demostración.* Escribe la suma en orden y al revés y súmalas columna por columna: como $a_k + a_{n+1-k} = a_1 + a_n$ para cada $k$, se obtiene $2S_n = n(a_1 + a_n)$. La segunda forma sale de sustituir $a_n = a_1 + (n - 1)d$.

**Procedimiento.**

1. Identifica $a_1$ y la diferencia común $d$ (resta términos consecutivos).
2. Si no te lo dan, halla el número de términos con $n = \dfrac{a_n - a_1}{d} + 1$.
3. Si no te dan el último término, calcúlalo con $a_n = a_1 + (n - 1)d$.
4. Aplica $S_n = \frac{n}{2}(a_1 + a_n)$.

**Notas.**

- Caso clásico: $1 + 2 + \cdots + n = \dfrac{n(n+1)}{2}$.
- Una suma con notación sigma $\sum_{k=m}^{n}(pk + q)$ es aritmética de $n - m + 1$ términos, con primer término $p \cdot m + q$ y último $p \cdot n + q$.
- La fórmula sirve también si $d$ o los términos son negativos o fraccionarios.`,
      terms: [
        { term: 'Serie aritmética', def: r`Suma de los términos de una sucesión aritmética.` },
        { term: 'Suma parcial $S_n$', def: r`Suma de los primeros $n$ términos: $S_n = a_1 + \cdots + a_n$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $a$ (primer término) y $d$ (diferencia común). La gráfica muestra los diez primeros términos y su promedio con una línea punteada. **Predice** antes de mover: si $a = 1$ y $d = 1$, ¿cuánto suman los diez términos? Compruébalo en la lectura de $S_{10}$. Luego busca: 1) valores de $a$ y $d$ para que $S_{10} = 0$ con $d$ distinta de cero; 2) una sucesión con $S_{10} = 100$; 3) qué le pasa a la línea del promedio cuando $d$ es negativa. Comprueba una de tus respuestas a mano con $S = \frac{n}{2}(a_1 + a_n)$.`,
      explore: {
        params: [
          { name: 'a', label: 'a_1', min: -5, max: 5, step: 1, value: 1 },
          { name: 'd', label: 'd', min: -3, max: 3, step: 1, value: 1 },
        ],
        graph: graph({
          x: [0, 11],
          y: [-35, 35],
          points: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({ x: n, y: `a+${n - 1}*d`, color: 'azul' as const })),
          hlines: [{ at: 'a+4.5*d', color: 'verde', dashed: true, label: r`\text{promedio}` }],
          xLabel: 'n',
          yLabel: 'a_n',
          alt: 'Diez puntos azules alineados que representan los diez primeros términos, y una línea horizontal punteada verde a la altura del promedio entre el primero y el décimo.',
        }),
        readouts: [
          { label: r`$a_{10}$`, expr: 'a+9*d', decimals: 0 },
          { label: r`Promedio $\frac{a_1 + a_{10}}{2}$`, expr: 'a+4.5*d', decimals: 1 },
          { label: r`$S_{10}$`, expr: '5*(2*a+9*d)', decimals: 0 },
        ],
        prompt: r`La suma $S_{10}$ es $10$ veces el promedio \verde{verde}. Mueve $a$ y $d$ y comprueba que $S_{10} = 10 \cdot \text{promedio}$.`,
      },
    },

    formulas: [
      r`S_n = \frac{n}{2}\,(a_1 + a_n)`,
      r`S_n = \frac{n}{2}\bigl(2a_1 + (n - 1)d\bigr)`,
      r`a_n = a_1 + (n - 1)d`,
      r`1 + 2 + \cdots + n = \frac{n(n+1)}{2}`,
    ],

    mistakes: [
      {
        wrong: r`$3 + 7 + 11 + 15 + 19 = 5\,(3 + 19) = 110$`,
        right: r`$\frac{5}{2}(3 + 19) = 55$`,
        why: r`Se olvidó dividir entre $2$. Sumar primero y último cuenta cada término dos veces (en orden y al revés), así que el resultado se divide entre $2$.`,
      },
      {
        wrong: r`Con $a_1 = 2$, $d = 3$ y $n = 10$: $a_{10} = 2 + 10 \cdot 3 = 32$, así que $S_{10} = 5(2 + 32) = 170$`,
        right: r`$a_{10} = 2 + 9 \cdot 3 = 29$ y $S_{10} = 5(2 + 29) = 155$`,
        why: r`Al calcular el último término se usa $n - 1 = 9$ saltos, no $n$. Un error ahí se arrastra a toda la suma.`,
      },
      {
        wrong: r`$\sum_{k=3}^{10}(2k + 1)$ tiene $10$ términos`,
        right: r`Tiene $10 - 3 + 1 = 8$ términos: $7 + 9 + \cdots + 21 = \frac{8}{2}(7 + 21) = 112$`,
        why: r`Si el contador no empieza en $1$, el límite superior no es la cantidad de términos. Cuenta con $b - m + 1$.`,
      },
    ],

    realWorld: r`Sirve para sumar de golpe cantidades que crecen de manera regular: los asientos de un teatro con filas cada vez más largas, el total ahorrado cuando se aumenta el depósito cada semana o los troncos de una pila en forma de escalera.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['suma-formula', 'suma-lista', 'sigma'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'suma-lista':
        return sumaLista(rng, level);
      case 'sigma':
        return sumaSigma(rng, level);
      case 'dato-faltante':
        return datoFaltante(rng, level === 1 ? 2 : level);
      default:
        return sumaFormula(rng, level);
    }
  },
});
