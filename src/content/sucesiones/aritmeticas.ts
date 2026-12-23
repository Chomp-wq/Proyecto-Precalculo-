/**
 * Sucesiones aritméticas: diferencia común, término n-ésimo y número de términos.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, NAMES } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { F, numAns, listTex } from './_sucesiones-a';

const VARIANTS = ['diferencia', 'formula', 'termino-n', 'numero-terminos'] as const;
type Variant = (typeof VARIANTS)[number];

const DOT = r`\cdot`;

/** Término n-ésimo de la sucesión aritmética de primer término `a1` y diferencia `d`. */
const termAt = (a1: Frac, d: Frac, n: number): Frac => a1.add(d.mul(n - 1));

/** Primer término y diferencia según el nivel (enteros; en el nivel 3, a menudo medios). */
function pickArith(rng: Rng, level: Level): { a1: Frac; d: Frac } {
  if (level === 1) return { a1: F(rng.int(1, 12)), d: F(rng.int(2, 6)) };
  if (level === 2) return { a1: F(rng.intNZ(-12, 20)), d: F(rng.intNZ(-7, 8, [1, -1])) };
  if (rng.bool(0.6)) {
    const odd = rng.pick([1, 3, 5, 7, 9]) * rng.sign();
    return { a1: Frac.of(rng.int(-20, 30), 2), d: Frac.of(odd, 2) };
  }
  return { a1: F(rng.intNZ(-15, 25)), d: F(rng.intNZ(-9, 9, [1, -1])) };
}

const fracNote = (...fs: Frac[]): string => (fs.every((f) => f.isInt()) ? '' : ' Escribe la respuesta como entero o fracción simplificada.');

/** Los primeros `count` términos separados con comas. */
const firstTerms = (a1: Frac, d: Frac, count: number): Frac[] => Array.from({ length: count }, (_, i) => termAt(a1, d, i + 1));

/* -------------------------------------------------------------------------- */
/*  Variante 1: diferencia común                                               */
/* -------------------------------------------------------------------------- */

function diferenciaDosTerminos(rng: Rng, level: Level): Problem {
  const { a1, d } = pickArith(rng, level);
  const p = rng.int(2, 6);
  const q = p + rng.int(3, 7);
  const A = termAt(a1, d, p);
  const B = termAt(a1, d, q);
  const jumps = q - p;
  const diff = B.sub(A);
  return {
    variant: 'diferencia',
    statement: r`En una sucesión aritmética, $a_{${p}} = ${fmt.num(A)}$ y $a_{${q}} = ${fmt.num(B)}$. Calcula la diferencia común $d$.${fracNote(d)}`,
    answer: numAns(d),
    oracle: { kind: 'roots', lhs: `(${A.toExpr()})+${jumps}*d`, rhs: `(${B.toExpr()})`, var: 'd' },
    seconds: 90,
    hints: [
      r`Para ir de $a_{${p}}$ a $a_{${q}}$ das varios saltos, y cada salto suma $d$. ¿Cuántos saltos son?`,
      r`Escribe $a_{${q}} = a_{${p}} + (\text{saltos}) \cdot d$ y despeja $d$.`,
    ],
    solution: [
      step(
        r`Del término $${p}$ al término $${q}$ hay $${q} - ${p} = ${jumps}$ saltos, y cada salto suma la diferencia común $d$.`,
        r`a_{${q}} = a_{${p}} + ${jumps}d`,
        { prompt: r`¿Cuántos saltos hay entre $a_{${p}}$ y $a_{${q}}$?`, answer: ans.num(jumps) },
      ),
      step(r`Sustituye los valores conocidos.`, r`${fmt.num(B)} = ${fmt.num(A)} + ${jumps}d`),
      step(
        r`Pasa $${fmt.num(A)}$ restando al otro lado para dejar solos los saltos.`,
        r`${jumps}d = ${fmt.num(B)} - ${fmt.paren(A)} = ${fmt.num(diff)}`,
        { prompt: r`¿Cuánto vale $${fmt.num(B)} - ${fmt.paren(A)}$?`, answer: numAns(diff) },
      ),
      step(r`Divide entre el número de saltos.`, r`d = \frac{${fmt.num(diff)}}{${jumps}} = ${fmt.num(d)}`),
    ],
  };
}

function diferencia(rng: Rng, level: Level): Problem {
  if (level === 3 && rng.bool(0.5)) return diferenciaDosTerminos(rng, level);
  const { a1, d } = pickArith(rng, level);
  const count = level === 1 ? 4 : rng.int(4, 5);
  const terms = firstTerms(a1, d, count);
  const pairs = [0, 1, 2].map((i) => r`${fmt.num(terms[i + 1])} - ${fmt.paren(terms[i])} = ${fmt.num(d)}`).join(r`,\quad `);
  return {
    variant: 'diferencia',
    statement: r`Los números $${listTex(terms)}, \ldots$ forman una sucesión aritmética. ¿Cuál es la diferencia común $d$?${fracNote(d, ...terms)}`,
    answer: numAns(d),
    oracle: { kind: 'roots', lhs: `(${terms[0].toExpr()})+d`, rhs: `(${terms[1].toExpr()})`, var: 'd' },
    seconds: level === 1 ? 30 : 50,
    hints: [
      r`En una sucesión aritmética se suma siempre lo mismo para pasar de un término al siguiente. Resta cada término menos el anterior.`,
      d.sign() < 0 ? r`Los términos van disminuyendo, así que la diferencia es negativa.` : r`Resta siempre el término de la izquierda al de la derecha, no al revés.`,
    ],
    solution: [
      step(
        r`Calcula la diferencia entre cada término y el anterior (el siguiente menos el anterior). Si todas coinciden, la sucesión es aritmética.`,
        pairs,
        { prompt: r`¿Cuánto vale $${fmt.num(terms[1])} - ${fmt.paren(terms[0])}$?`, answer: numAns(d) },
      ),
      step(r`Las diferencias son iguales, así que la diferencia común es $d = ${fmt.num(d)}$. ${d.sign() > 0 ? 'Como es positiva, la sucesión crece.' : 'Como es negativa, la sucesión decrece.'}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: fórmula del término general                                    */
/* -------------------------------------------------------------------------- */

function formula(rng: Rng, level: Level): Problem {
  const { a1, d } = pickArith(rng, level);
  const c = a1.sub(d); // a_n = d n + (a1 - d)
  const answerExpr = ex.linear(d, c, 'n');
  const oracle = { kind: 'equiv' as const, expr: `(${a1.toExpr()})+(n-1)*(${d.toExpr()})` };
  const lin = fmt.linear(d, c, 'n');

  if (level === 3) {
    const p = rng.int(2, 5);
    const q = p + rng.int(3, 6);
    const A = termAt(a1, d, p);
    const B = termAt(a1, d, q);
    const jumps = q - p;
    const cc = A.sub(d.mul(p));
    return {
      variant: 'formula',
      statement: r`En una sucesión aritmética, $a_{${p}} = ${fmt.num(A)}$ y $a_{${q}} = ${fmt.num(B)}$. Halla una fórmula para el término general $a_n$ en términos de $n$.`,
      answer: ans.expr(answerExpr),
      oracle,
      seconds: 140,
      hints: [
        r`Primero halla la diferencia común: entre $a_{${p}}$ y $a_{${q}}$ hay $${jumps}$ saltos iguales.`,
        r`Usa $a_n = a_{${p}} + (n - ${p})d$ y simplifica.`,
      ],
      solution: [
        step(
          r`Entre $a_{${p}}$ y $a_{${q}}$ hay $${jumps}$ saltos de tamaño $d$, así que $${jumps}d = ${fmt.num(B)} - ${fmt.paren(A)}$.`,
          r`d = \frac{${fmt.num(B.sub(A))}}{${jumps}} = ${fmt.num(d)}`,
          { prompt: r`¿Cuánto vale la diferencia común $d$?`, answer: numAns(d) },
        ),
        step(
          r`Parte del término que conoces, $a_{${p}}$, y suma $d$ las $n - ${p}$ veces que haga falta.`,
          r`a_{n} = ${fmt.num(A)} + (n - ${p})\,${fmt.paren(d)}`,
        ),
        step(
          r`Reparte, junta los números sueltos y escribe la fórmula en la forma $dn + c$.`,
          r`a_{n} = ${lin}`,
          { prompt: r`¿Cuánto vale el término independiente $c = ${fmt.num(A)} - ${p}\,${fmt.paren(d)}$?`, answer: numAns(cc) },
        ),
        step(r`Comprueba con $n = ${q}$: la fórmula debe dar $${fmt.num(B)}$.`, r`a_{${q}} = ${fmt.num(d)} ${DOT} ${q} ${fmt.signed(c)} = ${fmt.num(B)}`),
      ],
    };
  }

  const given = level === 2;
  const terms = firstTerms(a1, d, 4);
  return {
    variant: 'formula',
    statement: given
      ? r`Una sucesión aritmética tiene primer término $a_1 = ${fmt.num(a1)}$ y diferencia común $d = ${fmt.num(d)}$. Halla una fórmula para el término general $a_n$ en términos de $n$.`
      : r`Halla una fórmula para el término general $a_n$ de la sucesión aritmética $${listTex(terms)}, \ldots$ Escríbela en términos de $n$.`,
    answer: ans.expr(answerExpr),
    oracle,
    seconds: given ? 90 : 70,
    hints: [
      r`En una sucesión aritmética, $a_n = a_1 + (n - 1)d$: empiezas en $a_1$ y sumas $d$ en $n - 1$ ocasiones.`,
      r`Sustituye $a_1$ y $d$ y simplifica la expresión hasta la forma $dn + c$.`,
    ],
    solution: [
      step(
        given ? r`Identifica los datos: $a_1 = ${fmt.num(a1)}$ y $d = ${fmt.num(d)}$.` : r`Halla la diferencia común restando cada término al siguiente, y toma el primer término.`,
        given ? undefined : r`d = ${fmt.num(terms[1])} - ${fmt.paren(terms[0])} = ${fmt.num(d)},\qquad a_1 = ${fmt.num(a1)}`,
        given ? undefined : { prompt: r`¿Cuál es la diferencia común?`, answer: numAns(d) },
      ),
      step(
        r`Para llegar al término $n$ desde el primero das $n - 1$ saltos de tamaño $d$. Sustituye en la fórmula general.`,
        r`a_{n} = ${fmt.num(a1)} + (n - 1)\,${fmt.paren(d)}`,
      ),
      step(
        r`Reparte $${fmt.paren(d)}$ entre $n - 1$ y junta los números sueltos.`,
        r`a_{n} = ${fmt.coef(d, 'n')} ${fmt.signed(d.neg())} ${fmt.signed(a1)} = ${lin}`,
        { prompt: r`¿Cuánto vale el término independiente, $${fmt.num(a1)} - ${fmt.paren(d)}$?`, answer: numAns(c) },
      ),
      step(r`Comprueba con $n = 1$: debe dar $a_1 = ${fmt.num(a1)}$.`, r`a_{1} = ${fmt.num(d)} ${DOT} 1 ${fmt.signed(c)} = ${fmt.num(a1)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: calcular un término lejano                                     */
/* -------------------------------------------------------------------------- */

function terminoN(rng: Rng, level: Level): Problem {
  const { a1, d } = pickArith(rng, level);

  if (level === 3) {
    const p = rng.int(2, 6);
    const q = p + rng.int(3, 6);
    const n = q + rng.int(8, 25);
    const A = termAt(a1, d, p);
    const B = termAt(a1, d, q);
    const an = termAt(a1, d, n);
    const jumps = q - p;
    const extra = n - q;
    const prod = d.mul(extra);
    return {
      variant: 'termino-n',
      statement: r`En una sucesión aritmética, $a_{${p}} = ${fmt.num(A)}$ y $a_{${q}} = ${fmt.num(B)}$. Calcula $a_{${n}}$.${fracNote(an)}`,
      answer: numAns(an),
      oracle: { kind: 'value', expr: `(${B.toExpr()})+${extra}*(${d.toExpr()})` },
      seconds: 140,
      hints: [
        r`Primero halla $d$: de $a_{${p}}$ a $a_{${q}}$ hay $${jumps}$ saltos iguales.`,
        r`Luego parte de $a_{${q}}$ y suma $d$ los saltos que haya hasta $a_{${n}}$: $a_{${n}} = a_{${q}} + (${n} - ${q})d$.`,
      ],
      solution: [
        step(
          r`De $a_{${p}}$ a $a_{${q}}$ hay $${jumps}$ saltos de tamaño $d$.`,
          r`d = \frac{${fmt.num(B)} - ${fmt.paren(A)}}{${jumps}} = ${fmt.num(d)}`,
          { prompt: r`¿Cuánto vale $d$?`, answer: numAns(d) },
        ),
        step(
          r`De $a_{${q}}$ a $a_{${n}}$ hay $${n} - ${q} = ${extra}$ saltos más.`,
          r`a_{${n}} = a_{${q}} + ${extra}d = ${fmt.num(B)} + ${extra} ${DOT} ${fmt.paren(d)}`,
          { prompt: r`¿Cuánto vale $${extra} ${DOT} ${fmt.paren(d)}$?`, answer: numAns(prod) },
        ),
        step(r`Calcula.`, r`a_{${n}} = ${fmt.num(B)} ${fmt.signed(prod)} = ${fmt.num(an)}`),
      ],
    };
  }

  const fromList = level === 1;
  const n = level === 1 ? rng.int(10, 16) : rng.int(15, 40);
  const an = termAt(a1, d, n);
  const prod = d.mul(n - 1);
  const terms = firstTerms(a1, d, 4);
  return {
    variant: 'termino-n',
    statement: fromList
      ? r`Los números $${listTex(terms)}, \ldots$ forman una sucesión aritmética. ¿Cuánto vale $a_{${n}}$?`
      : r`Una sucesión aritmética tiene $a_1 = ${fmt.num(a1)}$ y diferencia común $d = ${fmt.num(d)}$. Calcula $a_{${n}}$.`,
    answer: numAns(an),
    oracle: { kind: 'value', expr: `(${a1.toExpr()})+(${n}-1)*(${d.toExpr()})` },
    seconds: 60,
    hints: [
      r`Para llegar al término $${n}$ desde el primero das $${n} - 1$ saltos. Cada salto suma $d$.`,
      r`Usa $a_n = a_1 + (n - 1)d$ con $n = ${n}$.`,
    ],
    solution: [
      step(
        fromList ? r`Halla la diferencia común restando términos consecutivos y toma $a_1$.` : r`Identifica los datos: $a_1 = ${fmt.num(a1)}$ y $d = ${fmt.num(d)}$.`,
        fromList ? r`d = ${fmt.num(terms[1])} - ${fmt.paren(terms[0])} = ${fmt.num(d)},\qquad a_1 = ${fmt.num(a1)}` : undefined,
        fromList ? { prompt: r`¿Cuál es la diferencia común?`, answer: numAns(d) } : undefined,
      ),
      step(
        r`Sustituye en $a_n = a_1 + (n - 1)d$. Desde $a_1$ hasta $a_{${n}}$ hay $${n} - 1 = ${n - 1}$ saltos.`,
        r`a_{${n}} = ${fmt.num(a1)} + ${n - 1} ${DOT} ${fmt.paren(d)}`,
        { prompt: r`¿Cuánto vale $${n - 1} ${DOT} ${fmt.paren(d)}$?`, answer: numAns(prod) },
      ),
      step(r`Calcula.`, r`a_{${n}} = ${fmt.num(a1)} ${fmt.signed(prod)} = ${fmt.num(an)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: número de términos                                             */
/* -------------------------------------------------------------------------- */

type Ctx = 'filas' | 'semanas' | 'pilas';

function numeroTerminos(rng: Rng, level: Level): Problem {
  let a1 = F(1);
  let d = F(2);
  let n = 10;
  for (let i = 0; i < 80; i++) {
    ({ a1, d } = pickArith(rng, level));
    n = level === 1 ? rng.int(6, 14) : rng.int(8, 30);
    // En contexto (nivel 2) conviene que todo sea positivo y entero.
    if (level === 2 && (a1.sign() <= 0 || termAt(a1, d, n).sign() <= 0 || !d.isInt() || d.sign() === 0)) continue;
    break;
  }
  if (level === 2 && (a1.sign() <= 0 || termAt(a1, d, n).sign() <= 0)) {
    a1 = F(rng.int(3, 15));
    d = F(rng.int(2, 8));
  }
  const last = termAt(a1, d, n);
  const diff = last.sub(a1);
  const quot = diff.div(d);
  const terms = firstTerms(a1, d, 4);
  const oracle = { kind: 'roots' as const, lhs: `(${a1.toExpr()})+(n-1)*(${d.toExpr()})`, rhs: `(${last.toExpr()})`, var: 'n' };

  let statement: string;
  let ctx: string | null = null;
  if (level === 1) {
    statement = r`¿Cuántos términos tiene la sucesión aritmética $${listTex(terms)}, \ldots, ${fmt.num(last)}$?`;
  } else if (level === 2) {
    const kind: Ctx = d.sign() < 0 ? 'pilas' : rng.pick<Ctx>(['filas', 'semanas']);
    const name = rng.pick(NAMES);
    const dd = d.abs().toNumber();
    const count = (k: number, word: string): string => `$${k}$ ${k === 1 ? word : `${word}s`}`;
    if (kind === 'filas') {
      ctx = 'filas';
      statement = r`La primera fila de un auditorio tiene ${count(a1.toNumber(), 'asiento')} y cada fila siguiente tiene ${count(dd, 'asiento')} más que la anterior. Si la última fila tiene ${count(last.toNumber(), 'asiento')}, ¿cuántas filas hay?`;
    } else if (kind === 'semanas') {
      ctx = 'semanas';
      statement = r`${name} ahorra ${count(a1.toNumber(), 'peso')} la primera semana y cada semana ahorra ${count(dd, 'peso')} más que la anterior. ¿En qué semana ahorrará ${count(last.toNumber(), 'peso')}?`;
    } else {
      ctx = 'pilas';
      statement = r`En una exhibición, la primera pila tiene ${count(a1.toNumber(), 'lata')} y cada pila siguiente tiene ${count(dd, 'lata')} menos que la anterior. Si la última pila tiene ${count(last.toNumber(), 'lata')}, ¿cuántas pilas hay?`;
    }
  } else {
    statement = r`¿Cuántos términos tiene la sucesión aritmética $${listTex(terms)}, \ldots, ${fmt.num(last)}$?`;
  }

  return {
    variant: 'numero-terminos',
    statement,
    answer: ans.num(n),
    oracle,
    seconds: level === 1 ? 60 : 100,
    hints: [
      r`Identifica el primer término $a_1$, la diferencia común $d$ y el último término. Plantea $a_n = a_1 + (n - 1)d$ igualado al último término.`,
      r`Despeja $n - 1$ y no olvides sumar $1$ al final: el primer término también cuenta.`,
    ],
    solution: [
      step(
        ctx
          ? r`Los datos forman una sucesión aritmética: el primer término es $a_1 = ${fmt.num(a1)}$, la diferencia común es $d = ${fmt.num(d)}$ (${d.sign() > 0 ? 'lo que aumenta en cada paso' : 'negativa, porque cada paso disminuye'}) y el último término es $${fmt.num(last)}$.`
          : r`Identifica $a_1 = ${fmt.num(a1)}$ y la diferencia común $d = ${fmt.num(terms[1])} - ${fmt.paren(terms[0])} = ${fmt.num(d)}$. El último término es $${fmt.num(last)}$.`,
        undefined,
        level === 2 && ctx ? undefined : { prompt: r`¿Cuál es la diferencia común?`, answer: numAns(d) },
      ),
      step(
        r`Iguala la fórmula $a_n = a_1 + (n - 1)d$ al último término.`,
        r`${fmt.num(a1)} + (n - 1)\,${fmt.paren(d)} = ${fmt.num(last)}`,
      ),
      step(
        r`Resta $${fmt.num(a1)}$ en ambos lados y luego divide entre $${fmt.num(d)}$.`,
        r`(n - 1)\,${fmt.paren(d)} = ${fmt.num(diff)} \;\Rightarrow\; n - 1 = \frac{${fmt.num(diff)}}{${fmt.num(d)}} = ${fmt.num(quot)}`,
        { prompt: r`¿Cuánto vale $n - 1$?`, answer: numAns(quot) },
      ),
      step(r`Suma $1$: el primer término también cuenta.`, r`n = ${fmt.num(quot)} + 1 = ${n}`),
      step(
        r`${ctx === 'semanas' ? `Será en la semana $${n}$` : ctx === 'filas' ? `Hay $${n}$ filas` : ctx === 'pilas' ? `Hay $${n}$ pilas` : `Hay $${n}$ términos`}. Comprobación: $a_{${n}} = ${fmt.num(a1)} + ${n - 1} ${DOT} ${fmt.paren(d)} = ${fmt.num(last)}$.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'sucesiones/aritmeticas',

  lesson: {
    intro: r`Una sucesión es **aritmética** cuando cada término se obtiene sumando siempre el mismo número al anterior. Ese número es la **diferencia común** $d$. Por ejemplo, $5, 8, 11, 14, \ldots$ suma $3$ cada vez. Su término general es $a_n = a_1 + (n - 1)d$: empiezas en el primero y das $n - 1$ saltos de tamaño $d$.`,

    visual: {
      text: r`Los puntos de la primera figura son los términos de $5, 8, 11, 14, \ldots$ Entre un punto y el siguiente siempre subes lo mismo: el segmento \verde{verde} mide la diferencia común $d = 3$. Por eso todos los puntos quedan alineados sobre una recta: una sucesión aritmética es una función lineal vista solo en los enteros, y $d$ es su pendiente.

En la tabla, el primer término \azul{$a_1$} aparece en todas las filas y la cantidad de saltos \rojo{$n - 1$} multiplica a \verde{$d$}: el término $n$ lleva siempre un salto menos que su posición.`,
      figures: [
        {
          figure: graph({
            x: [0, 6],
            y: [0, 18],
            points: [1, 2, 3, 4, 5].map((n) => ({ x: n, y: 3 * n + 2, color: 'azul' as const, label: String(3 * n + 2) })),
            segments: [1, 2, 3, 4].flatMap((n) => [
              { from: [n, 3 * n + 2] as [number, number], to: [n + 1, 3 * n + 2] as [number, number], color: 'naranja' as const },
              { from: [n + 1, 3 * n + 2] as [number, number], to: [n + 1, 3 * n + 5] as [number, number], color: 'verde' as const },
            ]),
            xLabel: 'n',
            yLabel: 'a_n',
            alt: 'Cinco puntos azules con alturas cinco, ocho, once, catorce y diecisiete sobre las posiciones uno a cinco. Entre cada par de puntos hay un escalón: un tramo horizontal naranja de longitud uno y uno vertical verde de longitud tres. Los puntos quedan sobre una recta.',
          }),
          caption: r`Cada escalón avanza \naranja{1} en $n$ y sube \verde{3}: la diferencia común es $d = 3$.`,
        },
        {
          figure: table({
            headers: [r`Posición $n$`, r`Cálculo`, r`Término $a_n$`],
            rows: [
              [r`$1$`, r`\azul{$a_1$} $+ \rojo{0} \cdot \verde{d}$`, r`$5$`],
              [r`$2$`, r`\azul{$a_1$} $+ \rojo{1} \cdot \verde{d}$`, r`$5 + 3 = 8$`],
              [r`$3$`, r`\azul{$a_1$} $+ \rojo{2} \cdot \verde{d}$`, r`$5 + 6 = 11$`],
              [r`$n$`, r`\azul{$a_1$} $+ \rojo{(n-1)} \cdot \verde{d}$`, r`$5 + 3(n-1)$`],
            ],
            alt: 'Tabla con las posiciones uno, dos, tres y n. El término de cada posición es el primer término más la cantidad de saltos, que es una unidad menos que la posición, multiplicada por la diferencia común.',
          }),
          caption: r`La posición $n$ lleva \rojo{$n - 1$} saltos de tamaño \verde{$d$}.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que subes una escalera donde todos los escalones miden lo mismo. Cada paso te eleva la misma altura. Eso es una sucesión aritmética: para pasar de un término al siguiente siempre sumas el mismo número, y a ese número se le llama diferencia común. ' +
        'Para encontrarla, resta un término menos el anterior. Si los resultados coinciden, la sucesión es aritmética. Si los términos bajan, la diferencia es negativa. ' +
        'Y si quieres llegar lejos, por ejemplo al término número cien, no necesitas escribir los noventa y nueve anteriores. Empiezas en el primer término y das noventa y nueve pasos de tamaño d: o sea, el primero más noventa y nueve veces la diferencia. ' +
        'Fíjate bien: para llegar al término número ene das ene menos uno pasos, no ene. Al primer término todavía no has dado ningún paso. ' +
        'Y para saber cuántos términos hay, haz el camino contrario: resta el primero al último, divide entre la diferencia y suma uno, porque el primer término también cuenta.',
      mnemonic: 'Para llegar al término ene, das ene menos uno pasos.',
      selfTalk: '¿Por qué para llegar al término número diez solo das nueve saltos, y cómo lo explicarías con una escalera?',
    },

    reading: {
      text: r`**Definición.** Una sucesión $a_1, a_2, a_3, \ldots$ es **aritmética** si existe un número $d$, llamado **diferencia común**, tal que

$$a_{n+1} - a_n = d \quad \text{para todo } n \ge 1 .$$

Si $d > 0$ la sucesión crece, si $d < 0$ decrece y si $d = 0$ es constante.

**Término general.** $a_n = a_1 + (n - 1)d$. Más en general, para cualesquiera posiciones $m$ y $n$: $a_n = a_m + (n - m)d$. Escrita como $a_n = dn + (a_1 - d)$, es una función lineal de $n$ con pendiente $d$.

**Procedimiento.**

1. Para hallar $d$: resta dos términos consecutivos ($a_{n+1} - a_n$), o con dos términos cualesquiera, $d = \dfrac{a_q - a_p}{q - p}$ para $p \neq q$.
2. Para hallar $a_n$: sustituye $a_1$, $d$ y $n$ en $a_n = a_1 + (n - 1)d$.
3. Para hallar el número de términos de una sucesión finita con último término $L$: resuelve $a_1 + (n - 1)d = L$, es decir, $n = \dfrac{L - a_1}{d} + 1$.

**Notas.**

- Para que $n$ tenga sentido debe resultar un entero positivo; si no lo es, ese número no es un término de la sucesión.
- Se resta siempre «siguiente menos anterior»: $a_{n+1} - a_n$.
- La diferencia puede ser una fracción o un decimal.`,
      terms: [
        { term: 'Sucesión aritmética', def: r`Sucesión en la que cada término es el anterior más una cantidad fija.` },
        { term: 'Diferencia común', def: r`El número fijo $d = a_{n+1} - a_n$ que se suma en cada paso.` },
        { term: 'Término general', def: r`Fórmula $a_n = a_1 + (n - 1)d$ que da cualquier término por su posición.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $a$ (el primer término) y $d$ (la diferencia común) y mira cómo cambian los ocho primeros términos. **Predice** antes de mover: si $a = 2$ y $d = 3$, ¿cuánto vale el décimo término? Compruébalo con la lectura. Luego logra tres cosas: 1) una sucesión que baje de dos en dos; 2) una cuyo décimo término sea $20$; 3) una que sea constante. ¿Qué valor de $d$ usaste en cada caso? Fíjate en cómo se alinean los puntos.`,
      explore: {
        params: [
          { name: 'a', label: 'a_1', min: -5, max: 5, step: 1, value: 2 },
          { name: 'd', label: 'd', min: -3, max: 3, step: 1, value: 3 },
        ],
        graph: graph({
          x: [0, 9],
          y: [-30, 30],
          points: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ x: n, y: `a+${n - 1}*d`, color: 'azul' as const })),
          segments: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ from: [n, 0] as [number, string | number], to: [n, `a+${n - 1}*d`] as [number, string | number], color: 'azul' as const, dashed: true })),
          xLabel: 'n',
          yLabel: 'a_n',
          alt: 'Ocho puntos azules sobre las posiciones uno a ocho, con altura a más n menos uno por d; quedan alineados y cada uno tiene un segmento punteado hasta el eje horizontal.',
        }),
        readouts: [
          { label: r`Primer término $a_1$`, expr: 'a', decimals: 0 },
          { label: r`$a_5$`, expr: 'a+4*d', decimals: 0 },
          { label: r`$a_{10}$`, expr: 'a+9*d', decimals: 0 },
        ],
        prompt: r`Cada punto \azul{azul} es un término $a_n = a_1 + (n - 1)d$. Mueve $a$ y $d$ y observa cómo $d$ controla la inclinación de la fila de puntos.`,
      },
    },

    formulas: [
      r`d = a_{n+1} - a_n`,
      r`a_n = a_1 + (n - 1)d`,
      r`a_n = a_m + (n - m)d`,
      r`n = \frac{a_n - a_1}{d} + 1`,
    ],

    mistakes: [
      {
        wrong: r`Con $a_1 = 3$ y $d = 4$: $a_5 = 3 + 5 \cdot 4 = 23$`,
        right: r`$a_5 = 3 + 4 \cdot 4 = 19$`,
        why: r`Para llegar al término $5$ solo das $4$ saltos, porque el primer término ya está en su lugar. Usa $n - 1$, no $n$.`,
      },
      {
        wrong: r`En $13, 9, 5, 1$: $d = 13 - 9 = 4$`,
        right: r`$d = 9 - 13 = -4$`,
        why: r`La diferencia es «siguiente menos anterior». Si la sucesión decrece, $d$ es negativa; comprueba el signo mirando si los términos suben o bajan.`,
      },
      {
        wrong: r`En $3, 7, \ldots, 39$: $n = \dfrac{39 - 3}{4} = 9$ términos`,
        right: r`$n = \dfrac{39 - 3}{4} + 1 = 10$ términos`,
        why: r`El cociente cuenta los saltos, no los términos. Hay un término más que saltos, porque el primero también cuenta.`,
      },
    ],

    realWorld: r`Una tarifa de taxi con cuota fija, las filas de asientos de un teatro que aumentan de manera regular o un plan de ahorro que suma lo mismo cada semana son sucesiones aritméticas.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'formula':
        return formula(rng, level);
      case 'termino-n':
        return terminoN(rng, level);
      case 'numero-terminos':
        return numeroTerminos(rng, level);
      default:
        return diferencia(rng, level);
    }
  },
});
