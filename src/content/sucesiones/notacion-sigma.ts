/**
 * Sumas parciales y notación sigma: desarrollar, evaluar y escribir sumas con Σ.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { F, numAns, sumTex, pw, substVar, sumOfExpr } from './_sucesiones-a';

const VARIANTS = ['desarrollar', 'evaluar', 'escribir-sigma', 'suma-parcial'] as const;
type Variant = (typeof VARIANTS)[number];

const DOT = r`\cdot`;

/* -------------------------------------------------------------------------- */
/*  Familias de términos f(k)                                                  */
/* -------------------------------------------------------------------------- */

interface Term {
  /** f(k) en LaTeX. */
  tex: string;
  /** f(k) en sintaxis del motor, en `k`. */
  expr: string;
  /** f(j) con k sustituida por j, en LaTeX. */
  sub: (j: number) => string;
  at: (j: number) => Frac;
  /** ¿Hay que poner paréntesis a cada término al desarrollar? */
  wrap: boolean;
  /** Mayor valor razonable del límite superior. */
  maxB: number;
  /** Menor valor del límite inferior. */
  minA: number;
}

function linTerm(p: number, q: number): Term {
  return {
    tex: fmt.linear(p, q, 'k'),
    expr: `(${p})*k+(${q})`,
    sub: (j) => `${p === 1 ? '' : `${p} ${DOT} `}${j} ${fmt.signed(q)}`,
    at: (j) => F(p * j + q),
    wrap: true,
    maxB: 99,
    minA: 0,
  };
}

function sqTerm(c: number): Term {
  return {
    tex: fmt.terms([[1, 'k^{2}'], [c, '']]),
    expr: `k^2+(${c})`,
    sub: (j) => fmt.terms([[1, `${j}^{2}`], [c, '']]),
    at: (j) => F(j * j + c),
    wrap: c !== 0,
    maxB: 99,
    minA: 0,
  };
}

function powTerm(b: number): Term {
  return {
    tex: `${b}^{k}`,
    expr: `${b}^k`,
    sub: (j) => pw(String(b), j),
    at: (j) => F(b ** j),
    wrap: false,
    maxB: b === 2 ? 6 : 4,
    minA: 0,
  };
}

function altTerm(c: number): Term {
  return {
    tex: r`(-1)^{k}\left(${fmt.linear(1, c, 'k')}\right)`,
    expr: `(-1)^k*(k+(${c}))`,
    sub: (j) => r`${pw('(-1)', j)}\left(${j} ${fmt.signed(c)}\right)`,
    at: (j) => F((-1) ** j * (j + c)),
    wrap: false,
    maxB: 99,
    minA: 0,
  };
}

function teleTerm(): Term {
  return {
    tex: r`\frac{1}{k(k+1)}`,
    expr: '1/(k*(k+1))',
    sub: (j) => r`\frac{1}{${j} ${DOT} ${j + 1}}`,
    at: (j) => Frac.of(1, j * (j + 1)),
    wrap: false,
    maxB: 99,
    minA: 1,
  };
}

function pickTerm(rng: Rng, level: Level): Term {
  if (level === 1) {
    return rng.bool(0.65) ? linTerm(rng.int(1, 3), rng.intNZ(-3, 4)) : sqTerm(0);
  }
  if (level === 2) {
    const k = rng.pick(['lin', 'sq', 'pow', 'lin']);
    if (k === 'lin') return linTerm(rng.int(2, 5), rng.intNZ(-6, 6));
    if (k === 'sq') return sqTerm(rng.intNZ(-5, 5));
    return powTerm(rng.pick([2, 2, 3]));
  }
  const k = rng.pick(['alt', 'tele', 'pow', 'sq']);
  if (k === 'alt') return altTerm(rng.intNZ(-3, 3));
  if (k === 'tele') return teleTerm();
  if (k === 'pow') return powTerm(rng.pick([2, 3]));
  return sqTerm(rng.intNZ(-6, 6));
}

/** Límites de la suma según el nivel y la familia. */
function pickRange(rng: Rng, level: Level, t: Term): [number, number] {
  const len = level === 1 ? rng.int(3, 5) : rng.int(4, 6);
  let a = level === 1 ? 1 : Math.max(t.minA, rng.int(0, 3));
  if (level === 3 && t.minA === 0) a = rng.int(1, 3);
  let b = a + len - 1;
  if (b > t.maxB) {
    a = Math.max(t.minA, t.maxB - len + 1);
    b = Math.min(a + len - 1, t.maxB);
  }
  return [a, b];
}

/** `\sum_{k=a}^{b}` y el término, entre paréntesis si es una suma o resta. */
const sigma = (a: number, b: number, tex: string, wrap = false): string =>
  wrap ? r`\sum_{k=${a}}^{${b}} \left(${tex}\right)` : r`\sum_{k=${a}}^{${b}} ${tex}`;

function rangeWords(a: number, b: number): string {
  return `desde $k = ${a}$ hasta $k = ${b}$`;
}

/** Los términos desarrollados, cada uno entre paréntesis si hace falta. */
function expandedLine(term: Term, a: number, b: number): string {
  const parts: string[] = [];
  for (let j = a; j <= b; j++) parts.push(term.wrap ? r`\left(${term.sub(j)}\right)` : term.sub(j));
  return parts.join(' + ');
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: desarrollar                                                    */
/* -------------------------------------------------------------------------- */

function desarrollar(rng: Rng, level: Level): Problem {
  const term = pickTerm(rng, level);
  const [a, b] = pickRange(rng, level, term);
  const vals = Array.from({ length: b - a + 1 }, (_, i) => term.at(a + i));
  const count = vals.length;
  const mid = Math.min(a + 1, b);
  return {
    variant: 'desarrollar',
    statement: r`Desarrolla la suma $${sigma(a, b, term.tex, term.wrap)}$: escribe, en orden y separados por comas, los ${count} números que se suman (sin sumarlos).`,
    answer: ans.set(
      vals.map((v) => v.toExpr()),
      { ordered: true },
    ),
    seconds: 25 * count,
    hints: [
      r`El contador $k$ empieza en $${a}$ y sube de uno en uno hasta $${b}$. En cada vuelta sustituye $k$ en la regla $${term.tex}$.`,
      r`Con $k = ${mid}$ la regla da $${term.sub(mid)} = ${fmt.num(term.at(mid))}$. Haz lo mismo con cada valor de $k$.`,
    ],
    solution: [
      step(
        r`La suma tiene un término por cada valor de $k$ ${rangeWords(a, b)}: son $${b} - ${a} + 1 = ${count}$ términos. Sustituye $k$ en la regla en cada vuelta.`,
        r`${sigma(a, b, term.tex, term.wrap)} = ${expandedLine(term, a, b)}`,
        { prompt: r`¿Cuántos términos tiene la suma?`, answer: ans.num(count) },
      ),
      step(
        r`Calcula cada término por separado, respetando los signos. Esos son los números que se suman, en orden.`,
        vals.map((v) => fmt.num(v)).join(', '),
        { prompt: r`¿Cuánto vale el término con $k = ${mid}$?`, answer: numAns(term.at(mid)) },
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: evaluar                                                        */
/* -------------------------------------------------------------------------- */

function evaluar(rng: Rng, level: Level): Problem {
  const term = pickTerm(rng, level);
  const [a, b] = pickRange(rng, level, term);
  const vals = Array.from({ length: b - a + 1 }, (_, i) => term.at(a + i));
  const total = vals.reduce((s, v) => s.add(v), Frac.of(0));
  const count = vals.length;
  const pick = a + Math.min(2, count - 1);
  const partial = vals.slice(0, count - 1).reduce((s, v) => s.add(v), Frac.of(0));
  return {
    variant: 'evaluar',
    statement: r`Evalúa $${sigma(a, b, term.tex, term.wrap)}$.${total.isInt() ? '' : ' Escribe la respuesta como fracción simplificada.'}`,
    answer: numAns(total),
    oracle: { kind: 'value', expr: sumOfExpr(term.expr, 'k', a, b) },
    seconds: 30 * count,
    hints: [
      r`Primero desarrolla: sustituye $k = ${a}, ${a + 1}, \ldots, ${b}$ en $${term.tex}$ y escribe cada término.`,
      count > 3 ? r`Suma los términos al final, de dos en dos, para no perder ningún signo.` : r`Calcula cada término y suma con cuidado los signos.`,
    ],
    solution: [
      step(
        r`Desarrolla la suma: cada valor de $k$ ${rangeWords(a, b)} produce un término.`,
        r`${sigma(a, b, term.tex, term.wrap)} = ${expandedLine(term, a, b)}`,
      ),
      step(
        r`Calcula cada término.`,
        r`= ${sumTex(vals)}`,
        { prompt: r`¿Cuánto vale el término con $k = ${pick}$?`, answer: numAns(term.at(pick)) },
      ),
      step(
        r`Suma de izquierda a derecha; antes de llegar al último término llevas $${fmt.num(partial)}$.`,
        r`${sumTex(vals)} = ${fmt.num(total)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: escribir con notación sigma                                    */
/* -------------------------------------------------------------------------- */

interface Pattern {
  tex: string;
  /** ¿Es suma o resta (necesita paréntesis dentro del sigma)? */
  wrap?: boolean;
  expr: string;
  at: (k: number) => number;
  /** Cómo reconocer el patrón. */
  clue: string;
  /** Ecuación para hallar n a partir del último término. */
  solveN: (last: number, n: number) => string;
}

function pickPattern(rng: Rng, level: Level): Pattern {
  if (level === 1) {
    const p = rng.int(2, 4);
    const q = rng.intNZ(-2, 3);
    return linPattern(p, q);
  }
  const kind = rng.pick(level === 2 ? ['lin', 'sq', 'lin'] : ['alt', 'geo', 'sq']);
  if (kind === 'lin') return linPattern(rng.int(2, 6), rng.intNZ(-5, 5));
  if (kind === 'sq') {
    const c = level === 2 ? rng.pick([0, 0, 1, -1, 2, -2, 3]) : rng.pick([1, -1, 2, -2, 3, -3, 4]);
    return {
      tex: fmt.terms([[1, 'k^{2}'], [c, '']]),
      expr: ex.terms([[1, 'k^2'], [c, '']]),
      wrap: c !== 0,
      at: (k) => k * k + c,
      clue: c === 0
        ? r`Los números son cuadrados perfectos: $1^{2}, 2^{2}, 3^{2}, \ldots$`
        : r`Al restar ${fmt.num(c)} a cada término salen los cuadrados perfectos $1, 4, 9, \ldots$, así que cada término es $k^{2} ${fmt.signed(c)}$.`,
      solveN: (last, n) => r`k^{2} ${fmt.signed(c)} = ${last} \;\Rightarrow\; k^{2} = ${last - c} \;\Rightarrow\; k = ${n}`,
    };
  }
  if (kind === 'alt') {
    const p = rng.int(1, 4);
    return {
      tex: r`(-1)^{k+1} ${fmt.coef(p, 'k')}`,
      expr: `(-1)^(k+1)*${p === 1 ? 'k' : `${p}k`}`,
      at: (k) => (-1) ** (k + 1) * p * k,
      clue: r`Los signos se alternan empezando con $+$, y los tamaños $${p}, ${2 * p}, ${3 * p}, \ldots$ son $${fmt.coef(p, 'k')}$. Para que $k = 1$ dé signo positivo se usa $(-1)^{k+1}$.`,
      solveN: (last, n) => r`${fmt.coef(p, 'k')} = ${Math.abs(last)} \;\Rightarrow\; k = ${n}`,
    };
  }
  const b = rng.pick([2, 3]);
  const c = rng.int(2, 5);
  return {
    tex: `${c} ${DOT} ${b}^{k-1}`,
    expr: `${c}*${b}^(k-1)`,
    at: (k) => c * b ** (k - 1),
    clue: r`Cada término es $${b}$ veces el anterior: es una potencia de $${b}$ multiplicada por el primer término $${c}$, con exponente $k - 1$ porque el primero no lleva factor $${b}$.`,
    solveN: (last, n) => r`${c} ${DOT} ${b}^{k-1} = ${last} \;\Rightarrow\; ${b}^{k-1} = ${last / c} \;\Rightarrow\; k - 1 = ${n - 1} \;\Rightarrow\; k = ${n}`,
  };
}

function linPattern(p: number, q: number): Pattern {
  return {
    tex: fmt.linear(p, q, 'k'),
    expr: ex.linear(p, q, 'k'),
    wrap: true,
    at: (k) => p * k + q,
    clue: r`Los términos suben siempre $${p}$: la regla es $${p}k$ más un ajuste. Con $k = 1$ la regla debe dar el primer término, y eso fija el ajuste: $${fmt.linear(p, q, 'k')}$.`,
    solveN: (last, n) => r`${fmt.linear(p, q, 'k')} = ${last} \;\Rightarrow\; k = ${n}`,
  };
}

function escribirSigma(rng: Rng, level: Level): Problem {
  const pat = pickPattern(rng, level);
  const n = level === 1 ? rng.int(4, 5) : level === 2 ? rng.int(7, 11) : rng.int(5, 8);
  const all = Array.from({ length: n }, (_, i) => pat.at(i + 1));
  const showAll = level === 1;
  const shown = showAll ? all : all.slice(0, 4);
  const last = all[n - 1];
  const listTex = showAll ? sumTex(all) : r`${sumTex(shown)} + \cdots ${fmt.signed(last)}`;
  return {
    variant: 'escribir-sigma',
    statement: r`Escribe la suma $${listTex}$ con notación sigma empezando en $k = 1$, es decir, como $\sum_{k=1}^{n} f(k)$. Da el término general $f(k)$ y el límite superior $n$.`,
    answer: ans.multi([
      [r`Término general $f(k)$`, ans.expr(pat.expr)],
      [r`Límite superior $n$`, ans.num(n)],
    ]),
    seconds: level === 1 ? 70 : 110,
    hints: [
      r`Busca primero cómo cambia cada término respecto al anterior: ¿se suma lo mismo, se multiplica por lo mismo, se alternan los signos?`,
      showAll
        ? r`El límite superior es la cantidad de términos que se suman.`
        : r`Una vez que tengas $f(k)$, resuelve $f(k) = ${last}$ (el último término) para saber en qué valor de $k$ termina la suma.`,
    ],
    solution: [
      step(r`Reconoce el patrón de los términos. ${pat.clue}`, r`f(k) = ${pat.tex}`, {
        prompt: r`Con tu regla, ¿cuánto vale el término con $k = 3$?`,
        answer: ans.num(pat.at(3)),
      }),
      step(r`Comprueba la regla con los primeros términos: $k = 1$ da $${fmt.num(all[0])}$ y $k = 2$ da $${fmt.num(all[1])}$, que coinciden con los de la suma.`),
      showAll
        ? step(r`Cuenta los términos de la suma: hay $${n}$, así que el contador llega hasta $k = ${n}$.`, sigma(1, n, pat.tex, pat.wrap))
        : step(
            r`Para hallar el límite superior, busca el valor de $k$ para el cual la regla da el último término, $${fmt.num(last)}$.`,
            pat.solveN(last, n),
          ),
      step(r`Escribe el resultado.`, r`${listTex} = ${sigma(1, n, pat.tex, pat.wrap)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: sumas parciales                                                */
/* -------------------------------------------------------------------------- */

function sumaParcial(rng: Rng, level: Level): Problem {
  if (level === 1) {
    const m = rng.int(4, 7);
    const prev = rng.int(8, 40);
    const am = rng.int(2, 12);
    const cur = prev + am;
    return {
      variant: 'suma-parcial',
      statement: r`Para una sucesión se sabe que la suma de sus primeros $${m - 1}$ términos es $S_{${m - 1}} = ${prev}$ y la de sus primeros $${m}$ términos es $S_{${m}} = ${cur}$. ¿Cuánto vale el término $a_{${m}}$?`,
      answer: ans.num(am),
      oracle: { kind: 'value', expr: `${cur}-${prev}` },
      seconds: 40,
      hints: [
        r`$S_{${m}}$ es $a_1 + a_2 + \cdots + a_{${m}}$ y $S_{${m - 1}}$ es la misma suma pero sin el último término.`,
        r`¿Qué queda al quitarle una suma a la otra?`,
      ],
      solution: [
        step(
          r`$S_{${m}} = a_1 + \cdots + a_{${m - 1}} + a_{${m}}$ y $S_{${m - 1}} = a_1 + \cdots + a_{${m - 1}}$. Todo es igual salvo el último término.`,
          r`S_{${m}} = S_{${m - 1}} + a_{${m}}`,
        ),
        step(r`Despeja $a_{${m}}$ restando las dos sumas parciales.`, r`a_{${m}} = S_{${m}} - S_{${m - 1}} = ${cur} - ${prev} = ${am}`),
      ],
    };
  }

  type Form = { tex: string; expr: string; at: (n: number) => Frac; show: (k: number) => string };
  let form: Form;
  if (level === 2 || rng.bool(0.4)) {
    const p = rng.int(1, 3);
    const q = rng.intNZ(-4, 6);
    const lin = (qq: number, v: string) => (qq === 1 ? ` + ${v}` : qq === -1 ? ` - ${v}` : qq > 0 ? ` + ${qq} ${DOT} ${v}` : ` - ${-qq} ${DOT} ${v}`);
    form = {
      tex: fmt.terms([[p, 'n^{2}'], [q, 'n']]),
      expr: `(${p})*n^2+(${q})*n`,
      at: (n) => F(p * n * n + q * n),
      show: (k) => `${p === 1 ? '' : `${p} ${DOT} `}${k}^{2}${lin(q, String(k))}`,
    };
  } else if (rng.bool()) {
    form = {
      tex: r`2^{n} - 1`,
      expr: '2^n-1',
      at: (n) => F(2 ** n - 1),
      show: (k) => r`2^{${k}} - 1`,
    };
  } else {
    form = {
      tex: r`\frac{n}{n+1}`,
      expr: 'n/(n+1)',
      at: (n) => Frac.of(n, n + 1),
      show: (k) => r`\frac{${k}}{${k} + 1}`,
    };
  }
  const k = level === 2 ? rng.int(4, 9) : rng.int(3, 7);
  const sk = form.at(k);
  const sp = form.at(k - 1);
  const ak = sk.sub(sp);
  const frac = !ak.isInt();
  return {
    variant: 'suma-parcial',
    statement: r`La suma de los primeros $n$ términos de una sucesión es $S_n = ${form.tex}$. Calcula el término $a_{${k}}$.${frac ? ' Escribe la respuesta como fracción simplificada.' : ''}`,
    answer: numAns(ak),
    oracle: { kind: 'value', expr: `${substVar(form.expr, 'n', k)}-(${substVar(form.expr, 'n', k - 1)})` },
    seconds: 80,
    hints: [
      r`$S_{${k}}$ suma los primeros $${k}$ términos y $S_{${k - 1}}$ los primeros $${k - 1}$. ¿Qué término los distingue?`,
      r`Calcula $S_{${k}}$ y $S_{${k - 1}}$ sustituyendo $n$ en la fórmula, y réstalos.`,
    ],
    solution: [
      step(
        r`$S_{${k}} = a_1 + \cdots + a_{${k}}$ y $S_{${k - 1}} = a_1 + \cdots + a_{${k - 1}}$: la diferencia es justo el término $a_{${k}}$.`,
        r`a_{${k}} = S_{${k}} - S_{${k - 1}}`,
      ),
      step(r`Calcula $S_{${k}}$ sustituyendo $n = ${k}$.`, r`S_{${k}} = ${form.show(k)} = ${fmt.num(sk)}`, {
        prompt: r`¿Cuánto vale $S_{${k}}$?`,
        answer: numAns(sk),
      }),
      step(r`Calcula $S_{${k - 1}}$ sustituyendo $n = ${k - 1}$.`, r`S_{${k - 1}} = ${form.show(k - 1)} = ${fmt.num(sp)}`),
      step(r`Resta.`, r`a_{${k}} = ${fmt.num(sk)} - ${fmt.paren(sp)} = ${fmt.num(ak)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'sucesiones/notacion-sigma',

  lesson: {
    intro: r`La **notación sigma** es una forma compacta de escribir una suma larga: $\sum_{k=1}^{4}(2k+1)$ significa «suma los valores de $2k+1$ cuando $k$ vale $1, 2, 3$ y $4$». La letra $k$ es un contador que recorre los enteros desde el límite inferior hasta el superior, y la regla a la derecha dice qué sumar en cada vuelta. Una **suma parcial** es lo que llevas acumulado tras sumar los primeros términos.`,

    visual: {
      text: r`Cada columna de la tabla es una vuelta del contador \verde{$k$}. La fila \azul{azul} es la regla $2k + 1$ evaluada en cada vuelta, y la fila \rojo{roja} es la suma acumulada: cada número se obtiene sumando el término nuevo al total anterior. El último total, $24$, es el valor de toda la suma $\sum_{k=1}^{4}(2k+1)$.

En la gráfica, las barras \azul{azules} son los términos y los puntos \rojo{rojos} son las sumas parciales: observa cómo el total crece más rápido que cada término.`,
      figures: [
        {
          figure: table({
            headers: [r`Vuelta $k$`, r`$1$`, r`$2$`, r`$3$`, r`$4$`],
            rows: [
              [r`\azul{Término $2k+1$}`, r`\azul{$3$}`, r`\azul{$5$}`, r`\azul{$7$}`, r`\azul{$9$}`],
              [r`\rojo{Suma acumulada}`, r`\rojo{$3$}`, r`\rojo{$3 + 5 = 8$}`, r`\rojo{$8 + 7 = 15$}`, r`\rojo{$15 + 9 = 24$}`],
            ],
            alt: 'Tabla con cuatro vueltas del contador. Los términos son tres, cinco, siete y nueve. Las sumas acumuladas son tres, ocho, quince y veinticuatro.',
          }),
          caption: r`$\sum_{k=1}^{4}(2k+1) = 3 + 5 + 7 + 9 = 24$.`,
        },
        {
          figure: graph({
            x: [0, 5],
            y: [0, 26],
            points: [
              ...[1, 2, 3, 4].map((k) => ({ x: k, y: 2 * k + 1, color: 'azul' as const })),
              ...[3, 8, 15, 24].map((s, i) => ({ x: i + 1, y: s, color: 'rojo' as const, label: String(s) })),
            ],
            segments: [1, 2, 3, 4].map((k) => ({ from: [k, 0] as [number, number], to: [k, 2 * k + 1] as [number, number], color: 'azul' as const })),
            xLabel: 'k',
            alt: 'Cuatro barras azules de alturas tres, cinco, siete y nueve, y cuatro puntos rojos de alturas tres, ocho, quince y veinticuatro que muestran las sumas parciales.',
          }),
          caption: r`Barras \azul{azules}: los términos. Puntos \rojo{rojos}: las sumas parciales $3, 8, 15, 24$.`,
        },
      ],
    },

    auditory: {
      script:
        'Sigma es una letra griega, la ese mayúscula, y en matemáticas significa: suma todo esto. Es una instrucción compacta. ' +
        'Debajo de la sigma escribes dónde empieza el contador, por ejemplo, ka igual a uno. Arriba escribes dónde termina, por ejemplo, cuatro. Y a la derecha va la regla que dice qué sumar en cada vuelta. ' +
        'Piensa en una máquina de contar. Empieza con ka valiendo uno, calcula la regla y anota el resultado. Luego sube ka una unidad, calcula otra vez y anota. Se detiene cuando ka llega al número de arriba. Al final, sumas todo lo anotado. ' +
        'Cuenta bien las vueltas: si el contador va de dos a cinco, son cuatro vueltas, no tres. ' +
        'Y si la regla no depende de ka, por ejemplo, sumar siempre tres, entonces sumas ese tres tantas veces como vueltas haya. ' +
        'Una suma parcial es lo que llevas acumulado hasta cierta vuelta: la suma de los primeros términos. Y el término número ene es la diferencia entre dos sumas parciales consecutivas.',
      mnemonic: 'Abajo empiezo, arriba termino, a la derecha la regla que sumo.',
      selfTalk: '¿Cómo le explicarías a alguien cuántos términos tiene una suma que va de ka igual a tres hasta ka igual a diez, y por qué no son siete?',
    },

    reading: {
      text: r`**Definición.** Dados una sucesión $a_k$ y enteros $m \le n$, la notación sigma se define como

$$\sum_{k=m}^{n} a_k = a_m + a_{m+1} + \cdots + a_n .$$

El entero $m$ es el **límite inferior**, $n$ el **límite superior**, $k$ el **índice** y $a_k$ el **término general**. La suma tiene $n - m + 1$ términos. La **suma parcial** $S_n = a_1 + a_2 + \cdots + a_n$ es la suma de los primeros $n$ términos.

**Procedimiento para evaluar $\sum_{k=m}^{n} f(k)$.**

1. Escribe los valores de $k$: $m, m+1, \ldots, n$.
2. Sustituye cada valor de $k$ en $f(k)$ y calcula cada término.
3. Suma los términos.

**Procedimiento para escribir una suma con sigma.** Halla una regla $f(k)$ que dé cada término al sustituir $k = 1, 2, \ldots$; después halla el valor de $k$ que da el último término, que será el límite superior.

**Notas.**

- El nombre del índice no importa: $\sum_{k=1}^{4} k = \sum_{j=1}^{4} j$.
- Si $f(k) = c$ es constante, $\sum_{k=m}^{n} c = (n - m + 1)\,c$.
- Relación entre sumas parciales y términos: $a_n = S_n - S_{n-1}$ para $n \ge 2$.`,
      terms: [
        { term: 'Notación sigma', def: r`Símbolo $\sum$ que abrevia una suma de términos que siguen una regla.` },
        { term: 'Índice', def: r`Variable (aquí $k$) que recorre los enteros del límite inferior al superior.` },
        { term: 'Suma parcial', def: r`Suma de los primeros $n$ términos de una sucesión: $S_n = a_1 + \cdots + a_n$.` },
      ],
    },

    kinesthetic: {
      activity: r`En la gráfica, cada punto es un término de la suma $\sum_{k=1}^{5}(pk + q)$. **Predice** antes de mover: si dejas $p = 1$ y $q = 0$, ¿cuánto vale la suma? Compruébalo con la lectura. Luego haz tres pruebas: 1) consigue que la suma valga $0$ con $p$ y $q$ distintos de cero; 2) encuentra valores de $p$ y $q$ con suma $40$; 3) fija $p = 0$ y explica por qué la suma es cinco veces $q$. Por último, desarrolla a mano la suma que armaste y confirma el valor.`,
      explore: {
        params: [
          { name: 'p', label: 'p', min: -3, max: 3, step: 1, value: 1 },
          { name: 'q', label: 'q', min: -5, max: 5, step: 1, value: 0 },
        ],
        graph: graph({
          x: [0, 6],
          y: [-22, 22],
          points: [1, 2, 3, 4, 5].map((k) => ({ x: k, y: `p*${k}+q`, color: 'azul' as const })),
          segments: [1, 2, 3, 4, 5].map((k) => ({ from: [k, 0] as [number, string | number], to: [k, `p*${k}+q`] as [number, string | number], color: 'azul' as const, dashed: true })),
          xLabel: 'k',
          alt: 'Cinco puntos azules sobre los valores de k de uno a cinco, con altura p por k más q; cada uno tiene un segmento punteado hasta el eje horizontal.',
        }),
        readouts: [
          { label: r`Primer término $p + q$`, expr: 'p+q', decimals: 0 },
          { label: r`$S_3$ (tres primeros)`, expr: '6p+3q', decimals: 0 },
          { label: r`Suma completa $\sum_{k=1}^{5}(pk+q)$`, expr: '15p+5q', decimals: 0 },
        ],
        prompt: r`Los puntos \azul{azules} son los términos $pk + q$. Mueve $p$ y $q$ y observa cuánto cambia la suma.`,
      },
    },

    formulas: [
      r`\sum_{k=m}^{n} a_k = a_m + a_{m+1} + \cdots + a_n`,
      r`\text{Número de términos} = n - m + 1`,
      r`\sum_{k=m}^{n} c = (n - m + 1)\,c`,
      r`a_n = S_n - S_{n-1}`,
    ],

    mistakes: [
      {
        wrong: r`$\sum_{k=2}^{5} k$ tiene $5$ términos`,
        right: r`Tiene $5 - 2 + 1 = 4$ términos: $2 + 3 + 4 + 5$`,
        why: r`Se confunde el límite superior con la cantidad de términos. Si empiezas en $k = 2$, no cuentas el $1$. Usa $n - m + 1$.`,
      },
      {
        wrong: r`$\sum_{k=1}^{3} k^{2} = (1 + 2 + 3)^{2} = 36$`,
        right: r`$\sum_{k=1}^{3} k^{2} = 1 + 4 + 9 = 14$`,
        why: r`El exponente pertenece al término, no a la suma completa. Eleva cada $k$ al cuadrado y luego suma.`,
      },
      {
        wrong: r`$\sum_{k=1}^{4} 3 = 3$`,
        right: r`$\sum_{k=1}^{4} 3 = 3 + 3 + 3 + 3 = 12$`,
        why: r`Aunque la regla no use $k$, se suma una vez por cada vuelta del contador. Son $4$ vueltas, así que el $3$ aparece $4$ veces.`,
      },
    ],

    realWorld: r`Un ahorro de una cantidad distinta cada mes, el total de peldaños de una escalera de bloques o los pagos acumulados de un préstamo se calculan con sumas que la notación sigma resume en una línea.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['desarrollar', 'evaluar', 'escribir-sigma', 'suma-parcial'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'desarrollar':
        return desarrollar(rng, level);
      case 'escribir-sigma':
        return escribirSigma(rng, level);
      case 'suma-parcial':
        return sumaParcial(rng, level);
      default:
        return evaluar(rng, level);
    }
  },
});
