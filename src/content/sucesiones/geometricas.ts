/**
 * Sucesiones geométricas: razón común y término n-ésimo.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, NAMES } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { F, numAns, listTex } from './_sucesiones-a';

const VARIANTS = ['razon', 'formula', 'termino-n', 'clasificar'] as const;
type Variant = (typeof VARIANTS)[number];

const DOT = r`\cdot`;

/** Término n-ésimo de la sucesión geométrica de primer término `a1` y razón `q`. */
const termAt = (a1: Frac, q: Frac, n: number): Frac => a1.mul(q.pow(n - 1));

const fracNote = (...fs: Frac[]): string => (fs.every((f) => f.isInt()) ? '' : ' Escribe la respuesta como entero o fracción simplificada.');

/** ¿La lista es geométrica (términos no nulos con cociente constante)? */
function isGeometric(xs: Frac[]): boolean {
  if (xs.some((x) => x.isZero())) return false;
  const q = xs[1].div(xs[0]);
  return xs.every((x, i) => i === 0 || x.div(xs[i - 1]).equals(q));
}
function isArithmetic(xs: Frac[]): boolean {
  const d = xs[1].sub(xs[0]);
  return xs.every((x, i) => i === 0 || x.sub(xs[i - 1]).equals(d));
}

/**
 * Primer término y razón. Con `scaled` el primer término es múltiplo de q^3 para que
 * los cuatro primeros términos sean enteros.
 */
function pickGeo(rng: Rng, level: Level, scaled = true): { a1: Frac; q: Frac } {
  let q: Frac;
  if (level === 1) q = F(rng.pick([2, 3, 4]));
  else if (level === 2) q = rng.pick([F(2), F(3), F(-2), F(-3), F(4), Frac.of(1, 2), Frac.of(1, 3), Frac.of(3, 2), Frac.of(2, 3), Frac.of(-1, 2)]);
  else q = rng.pick([Frac.of(-1, 2), Frac.of(3, 2), Frac.of(-2, 3), Frac.of(1, 2), Frac.of(-3, 2), F(-2), F(-3), Frac.of(1, 3), Frac.of(4, 3), Frac.of(-1, 3)]);
  const den = q.d;
  const m = level === 1 ? rng.int(1, 6) : rng.intNZ(-5, 6);
  const a1 = scaled || rng.bool(0.5) ? F(m * den ** 3) : F(rng.intNZ(-9, 9));
  return { a1, q };
}

/** Expresión del término general en sintaxis del motor: `3*2^(n-1)`, `-2*(-3)^(n-1)`. */
function geoExpr(a1: Frac, q: Frac): string {
  const base = q.isInt() && q.sign() > 0 ? q.toExpr() : `(${q.toExpr()})`;
  const coef = a1.equals(1) ? '' : a1.equals(-1) ? '-' : a1.isInt() ? `${a1.toExpr()}*` : `(${a1.toExpr()})*`;
  return `${coef}${base}^(n-1)`;
}

/** Base de una potencia en LaTeX: sola si es entero positivo, entre paréntesis en otro caso. */
function baseTex(q: Frac): string {
  if (q.isInt()) return q.sign() > 0 ? fmt.num(q) : `(${fmt.num(q)})`;
  return r`\left(${fmt.num(q)}\right)`;
}

/** Expresión del término general en LaTeX. */
function geoTex(a1: Frac, q: Frac, exp: string | number = 'n-1'): string {
  const base = baseTex(q);
  const coef = a1.equals(1) ? '' : a1.equals(-1) ? '-' : `${fmt.num(a1)} ${DOT} `;
  return `${coef}${exp === 1 ? base : `${base}^{${exp}}`}`;
}

/** Potencia q^k en LaTeX, con paréntesis si hace falta, sin exponente 1. */
function powTex(q: Frac, k: number): string {
  const base = baseTex(q);
  return k === 1 ? base : `${base}^{${k}}`;
}

/** Si el resultado es «razonable» (no demasiado grande ni con denominador enorme). */
const tame = (x: Frac): boolean => Math.abs(x.n) <= 20000 && x.d <= 600;

/* -------------------------------------------------------------------------- */
/*  Variante 1: razón común                                                    */
/* -------------------------------------------------------------------------- */

function razonDosTerminos(rng: Rng, level: Level): Problem {
  let a1 = F(1);
  let q = F(2);
  for (let i = 0; i < 50; i++) {
    ({ a1, q } = pickGeo(rng, level));
    if (q.d <= 3 && !q.isInt() ? q.d <= 2 : true) break;
  }
  const p = rng.int(1, 3);
  const k = p + 3;
  const A = termAt(a1, q, p);
  const B = termAt(a1, q, k);
  const q3 = q.pow(3);
  return {
    variant: 'razon',
    statement: r`En una sucesión geométrica, $a_{${p}} = ${fmt.num(A)}$ y $a_{${k}} = ${fmt.num(B)}$. Calcula la razón común $r$.${fracNote(q)}`,
    answer: numAns(q),
    oracle: { kind: 'roots', lhs: `(${A.toExpr()})*r^3`, rhs: `(${B.toExpr()})`, var: 'r' },
    seconds: 110,
    hints: [
      r`De $a_{${p}}$ a $a_{${k}}$ multiplicas por $r$ tres veces: $a_{${k}} = a_{${p}} \cdot r^{3}$.`,
      r`Divide para obtener $r^{3}$ y después busca qué número elevado al cubo da ese resultado.`,
    ],
    solution: [
      step(
        r`Del término $${p}$ al término $${k}$ hay $${k} - ${p} = 3$ saltos, y en cada uno multiplicas por la razón $r$.`,
        r`a_{${k}} = a_{${p}} \cdot r^{3} \;\Rightarrow\; ${fmt.num(B)} = ${fmt.num(A)} \cdot r^{3}`,
        { prompt: r`¿Cuántas veces se multiplica por $r$ al ir de $a_{${p}}$ a $a_{${k}}$?`, answer: ans.num(3) },
      ),
      step(
        r`Divide ambos lados entre $${fmt.num(A)}$ para dejar solo $r^{3}$.`,
        r`r^{3} = \frac{${fmt.num(B)}}{${fmt.num(A)}} = ${fmt.num(q3)}`,
        { prompt: r`¿Cuánto vale $r^{3}$?`, answer: numAns(q3) },
      ),
      step(
        r`Busca el número que elevado al cubo da $${fmt.num(q3)}$. Con exponente impar solo hay una posibilidad real, y conserva el signo.`,
        r`r = \sqrt[3]{${fmt.num(q3)}} = ${fmt.num(q)}`,
      ),
      step(r`Comprobación: $${fmt.num(A)} \cdot ${fmt.paren(q)}^{3} = ${fmt.num(B)}$.`),
    ],
  };
}

function razon(rng: Rng, level: Level): Problem {
  if (level === 3 && rng.bool(0.5)) return razonDosTerminos(rng, level);
  const { a1, q } = pickGeo(rng, level);
  const terms = Array.from({ length: 4 }, (_, i) => termAt(a1, q, i + 1));
  const quots = [0, 1, 2].map((i) => r`${fmt.num(terms[i + 1])} \div ${fmt.paren(terms[i])} = ${fmt.num(q)}`).join(r`,\quad `);
  const behavior =
    q.sign() < 0
      ? 'Como la razón es negativa, los signos se alternan.'
      : q.abs().cmp(1) > 0
        ? 'Como la razón es mayor que $1$, los términos crecen.'
        : 'Como la razón está entre $0$ y $1$, los términos se acercan a cero.';
  return {
    variant: 'razon',
    statement: r`Los números $${listTex(terms)}, \ldots$ forman una sucesión geométrica. ¿Cuál es la razón común $r$?${fracNote(q)}`,
    answer: numAns(q),
    oracle: { kind: 'roots', lhs: `(${terms[0].toExpr()})*r`, rhs: `(${terms[1].toExpr()})`, var: 'r' },
    seconds: level === 1 ? 30 : 60,
    hints: [
      r`En una sucesión geométrica cada término es el anterior multiplicado por la misma razón $r$, así que $r = \dfrac{a_{n+1}}{a_n}$.`,
      r`Divide el segundo término entre el primero y comprueba con otra pareja de términos consecutivos.`,
    ],
    solution: [
      step(
        r`Divide cada término entre el anterior (el siguiente entre el anterior). Si todos los cocientes coinciden, la sucesión es geométrica.`,
        quots,
        { prompt: r`¿Cuánto vale $${fmt.num(terms[1])} \div ${fmt.paren(terms[0])}$?`, answer: numAns(q) },
      ),
      step(r`Los cocientes son iguales, así que la razón común es $r = ${fmt.num(q)}$. ${behavior}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: fórmula del término general                                    */
/* -------------------------------------------------------------------------- */

function formula(rng: Rng, level: Level): Problem {
  const { a1, q } = pickGeo(rng, level);
  const answerExpr = geoExpr(a1, q);
  const oracle = { kind: 'equiv' as const, expr: `(${a1.toExpr()})*(${q.toExpr()})^(n-1)` };
  const terms = Array.from({ length: 4 }, (_, i) => termAt(a1, q, i + 1));
  const general = geoTex(a1, q);
  const given = level === 2;

  if (level === 3) {
    const p = rng.int(2, 4);
    const k = p + 3;
    const A = termAt(a1, q, p);
    const B = termAt(a1, q, k);
    return {
      variant: 'formula',
      statement: r`En una sucesión geométrica, $a_{${p}} = ${fmt.num(A)}$ y $a_{${k}} = ${fmt.num(B)}$. Halla una fórmula para el término general $a_n$ en términos de $n$.`,
      answer: ans.expr(answerExpr),
      oracle,
      seconds: 150,
      hints: [
        r`Primero halla la razón: de $a_{${p}}$ a $a_{${k}}$ multiplicas por $r$ tres veces, así que $r^{3} = \frac{a_{${k}}}{a_{${p}}}$.`,
        r`Con $r$ puedes retroceder hasta $a_1$, o usar $a_n = a_{${p}} \cdot r^{\,n - ${p}}$.`,
      ],
      solution: [
        step(
          r`Entre $a_{${p}}$ y $a_{${k}}$ hay tres saltos: $r^{3} = \frac{${fmt.num(B)}}{${fmt.num(A)}} = ${fmt.num(q.pow(3))}$.`,
          r`r = \sqrt[3]{${fmt.num(q.pow(3))}} = ${fmt.num(q)}`,
          { prompt: r`¿Cuánto vale la razón $r$?`, answer: numAns(q) },
        ),
        step(
          r`Retrocede de $a_{${p}}$ hasta el primer término dividiendo entre $r$ ${p - 1} ${p - 1 === 1 ? 'vez' : 'veces'}.`,
          r`a_1 = \frac{${fmt.num(A)}}{${powTex(q, p - 1)}} = ${fmt.num(a1)}`,
          { prompt: r`¿Cuánto vale $a_1$?`, answer: numAns(a1) },
        ),
        step(r`Sustituye en $a_n = a_1 \cdot r^{n-1}$.`, r`a_{n} = ${general}`),
        step(r`Comprueba con $n = ${p}$: $${geoTex(a1, q, p - 1)} = ${fmt.num(A)}$.`),
      ],
    };
  }

  return {
    variant: 'formula',
    statement: given
      ? r`Una sucesión geométrica tiene primer término $a_1 = ${fmt.num(a1)}$ y razón común $r = ${fmt.num(q)}$. Escribe una fórmula para el término general $a_n$ en términos de $n$.`
      : r`Halla una fórmula para el término general $a_n$ de la sucesión geométrica $${listTex(terms)}, \ldots$ Escríbela en términos de $n$.`,
    answer: ans.expr(answerExpr),
    oracle,
    seconds: given ? 70 : 90,
    hints: [
      r`En una sucesión geométrica, $a_n = a_1 \cdot r^{n-1}$: empiezas en $a_1$ y multiplicas por $r$ en $n - 1$ ocasiones.`,
      r`Identifica $a_1$ y $r$ y sustitúyelos. Si $r$ es negativa o fracción, ponla entre paréntesis.`,
    ],
    solution: [
      step(
        given ? r`Identifica los datos: $a_1 = ${fmt.num(a1)}$ y $r = ${fmt.num(q)}$.` : r`Halla la razón dividiendo cada término entre el anterior y toma el primer término.`,
        given ? undefined : r`r = ${fmt.num(terms[1])} \div ${fmt.paren(terms[0])} = ${fmt.num(q)},\qquad a_1 = ${fmt.num(a1)}`,
        given ? undefined : { prompt: r`¿Cuál es la razón común?`, answer: numAns(q) },
      ),
      step(r`Sustituye en la fórmula $a_n = a_1 \cdot r^{n-1}$. El exponente es $n - 1$ porque al primer término todavía no lo has multiplicado.`, r`a_{n} = ${general}`),
      step(
        r`Comprueba con $n = 2$: debe dar $${fmt.num(terms[1])}$.`,
        geoTex(a1, q, 1) === fmt.num(terms[1]) ? r`a_{2} = ${fmt.num(terms[1])}` : r`a_{2} = ${geoTex(a1, q, 1)} = ${fmt.num(terms[1])}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: calcular un término                                            */
/* -------------------------------------------------------------------------- */

function terminoN(rng: Rng, level: Level): Problem {
  let a1 = F(1);
  let q = F(2);
  let n = 6;
  let an = F(1);
  const wantCtx = level === 2 && rng.bool(0.5);
  for (let i = 0; i < 100; i++) {
    ({ a1, q } = pickGeo(rng, level, level < 3));
    if (wantCtx) {
      a1 = a1.abs();
      if (a1.cmp(2) < 0) continue;
      if (!(q.isInt() && q.sign() > 0) && !q.equals(Frac.of(1, 2))) continue;
    }
    n = level === 1 ? rng.int(5, 8) : level === 2 ? rng.int(5, 9) : rng.int(6, 9);
    an = termAt(a1, q, n);
    if (tame(an) && an.abs().toNumber() >= 1 / 600) break;
  }
  const power = q.pow(n - 1);
  const terms = Array.from({ length: 4 }, (_, i) => termAt(a1, q, i + 1));
  const useContext = wantCtx && (q.isInt() || q.equals(Frac.of(1, 2)));

  if (level === 3 && q.isInt()) {
    // Dos términos separados por tres saltos.
    const p = rng.int(2, 3);
    const k = p + 3;
    const A = termAt(a1, q, p);
    const B = termAt(a1, q, k);
    const target = k + rng.int(2, 4);
    const res = termAt(a1, q, target);
    const extra = target - k;
    const qe = q.pow(extra);
    if (tame(res)) {
      return {
        variant: 'termino-n',
        statement: r`En una sucesión geométrica, $a_{${p}} = ${fmt.num(A)}$ y $a_{${k}} = ${fmt.num(B)}$. Calcula $a_{${target}}$.${fracNote(res)}`,
        answer: numAns(res),
        oracle: { kind: 'value', expr: `(${B.toExpr()})*(${q.toExpr()})^${extra}` },
        seconds: 150,
        hints: [
          r`Primero halla $r$: de $a_{${p}}$ a $a_{${k}}$ hay tres saltos, así que $r^{3} = \frac{a_{${k}}}{a_{${p}}}$.`,
          r`Después, de $a_{${k}}$ a $a_{${target}}$ multiplica por $r$ ${extra} ${extra === 1 ? 'vez' : 'veces'}: $a_{${target}} = a_{${k}} \cdot r^{${extra}}$.`,
        ],
        solution: [
          step(
            r`De $a_{${p}}$ a $a_{${k}}$ hay tres saltos: $r^{3} = \frac{${fmt.num(B)}}{${fmt.num(A)}} = ${fmt.num(q.pow(3))}$.`,
            r`r = \sqrt[3]{${fmt.num(q.pow(3))}} = ${fmt.num(q)}`,
            { prompt: r`¿Cuánto vale la razón $r$?`, answer: numAns(q) },
          ),
          step(
            r`De $a_{${k}}$ a $a_{${target}}$ hay $${target} - ${k} = ${extra}$ ${extra === 1 ? 'salto' : 'saltos'} más.`,
            r`a_{${target}} = a_{${k}} \cdot r^{${extra}} = ${fmt.num(B)} \cdot ${powTex(q, extra)}`,
            { prompt: r`¿Cuánto vale $r^{${extra}}$?`, answer: numAns(qe) },
          ),
          step(r`Multiplica.`, r`a_{${target}} = ${fmt.num(B)} \cdot ${fmt.paren(qe)} = ${fmt.num(res)}`),
        ],
      };
    }
  }

  const fromList = level === 1;
  let statement: string;
  if (fromList) {
    statement = r`Los números $${listTex(terms)}, \ldots$ forman una sucesión geométrica. ¿Cuánto vale $a_{${n}}$?`;
  } else if (useContext && q.isInt()) {
    const name = rng.pick(NAMES);
    statement = rng.bool()
      ? r`El día $1$, ${name} le manda un mensaje a $${a1.toNumber()}$ personas. Cada día siguiente, el número de personas que reciben el mensaje se multiplica por $${q.toNumber()}$. ¿Cuántas personas reciben el mensaje el día $${n}$?`
      : r`Un cultivo tiene $${a1.toNumber()}$ bacterias el día $1$ y la cantidad se multiplica por $${q.toNumber()}$ cada día. ¿Cuántas bacterias hay el día $${n}$?`;
  } else if (useContext) {
    statement = r`Una pelota alcanza $${a1.toNumber()}$ centímetros de altura en su primer rebote, y en cada rebote siguiente alcanza la mitad de la altura del anterior. ¿Qué altura alcanza en el rebote número $${n}$?${fracNote(an)}`;
  } else {
    statement = r`Una sucesión geométrica tiene $a_1 = ${fmt.num(a1)}$ y razón común $r = ${fmt.num(q)}$. Calcula $a_{${n}}$.${fracNote(an)}`;
  }

  return {
    variant: 'termino-n',
    statement,
    answer: numAns(an),
    oracle: { kind: 'value', expr: `(${a1.toExpr()})*(${q.toExpr()})^(${n}-1)` },
    seconds: 80,
    hints: [
      r`Para llegar al término $${n}$ desde el primero multiplicas por $r$ en $${n} - 1 = ${n - 1}$ ocasiones: $a_n = a_1 \cdot r^{n-1}$.`,
      q.sign() < 0 ? r`Cuidado con el signo: una potencia par de un número negativo es positiva y una impar es negativa.` : r`Calcula primero la potencia de $r$ y luego multiplica por $a_1$.`,
    ],
    solution: [
      step(
        fromList ? r`Halla la razón dividiendo términos consecutivos y toma $a_1$.` : r`Identifica los datos: $a_1 = ${fmt.num(a1)}$ y $r = ${fmt.num(q)}$.`,
        fromList ? r`r = ${fmt.num(terms[1])} \div ${fmt.paren(terms[0])} = ${fmt.num(q)},\qquad a_1 = ${fmt.num(a1)}` : undefined,
        fromList ? { prompt: r`¿Cuál es la razón común?`, answer: numAns(q) } : undefined,
      ),
      step(
        r`Sustituye en $a_n = a_1 \cdot r^{n-1}$ con $n = ${n}$: son $${n - 1}$ multiplicaciones por $r$.`,
        r`a_{${n}} = ${fmt.num(a1)} \cdot ${powTex(q, n - 1)}`,
        { prompt: r`¿Cuánto vale ${`$${powTex(q, n - 1)}$`}?`, answer: numAns(power) },
      ),
      step(r`Multiplica.`, r`a_{${n}} = ${fmt.num(a1)} \cdot ${fmt.paren(power)} = ${fmt.num(an)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: clasificar                                                     */
/* -------------------------------------------------------------------------- */

const CLASSES = ['Aritmética', 'Geométrica', 'Ni aritmética ni geométrica'];

function clasificar(rng: Rng, level: Level): Problem {
  const kind = rng.pick(['arit', 'geo', 'geo', 'ninguna']);
  let terms: Frac[] = [];
  for (let i = 0; i < 60; i++) {
    if (kind === 'arit') {
      const a1 = F(rng.intNZ(-8, 12));
      const d = F(rng.intNZ(-6, 7, [0]));
      terms = Array.from({ length: 4 }, (_, j) => a1.add(d.mul(j)));
    } else if (kind === 'geo') {
      const { a1, q } = pickGeo(rng, level === 1 ? 2 : level);
      terms = Array.from({ length: 4 }, (_, j) => termAt(a1, q, j + 1));
    } else {
      const t = rng.int(0, 4);
      const c = rng.intNZ(-3, 4);
      const b = rng.int(2, 4);
      if (t === 0) terms = [1, 2, 3, 4].map((n) => F(n * n + c));
      else if (t === 1) terms = [1, 2, 3, 4].map((n) => F((n * (n + 1)) / 2 + (c > 0 ? 0 : c)));
      else if (t === 2) terms = [F(c + 4), F(c + 5), F(2 * c + 9), F(3 * c + 14)];
      else if (t === 3) {
        const x = F(rng.int(2, 5));
        terms = [x, x.mul(b), x.mul(b * b), x.mul(b * b).add(F(c))]; // se rompe en el cuarto
      } else terms = [1, 2, 3, 4].map((n) => F(b ** n + n));
    }
    const geo = isGeometric(terms);
    const ar = isArithmetic(terms);
    if (kind === 'arit' && ar && !geo) break;
    if (kind === 'geo' && geo && !ar && terms.every((x) => Math.abs(x.n) < 3000)) break;
    if (kind === 'ninguna' && !geo && !ar && new Set(terms.map((x) => x.toExpr())).size === 4) break;
  }
  const correct = kind === 'arit' ? 0 : kind === 'geo' ? 1 : 2;
  const diffs = [0, 1, 2].map((i) => terms[i + 1].sub(terms[i]));
  const quots = terms.slice(0, 3).every((x) => !x.isZero()) ? [0, 1, 2].map((i) => terms[i + 1].div(terms[i])) : [];
  const diffTex = r`${fmt.num(terms[1])} - ${fmt.paren(terms[0])} = ${fmt.num(diffs[0])},\quad ${fmt.num(terms[2])} - ${fmt.paren(terms[1])} = ${fmt.num(diffs[1])},\quad ${fmt.num(terms[3])} - ${fmt.paren(terms[2])} = ${fmt.num(diffs[2])}`;
  const quotTex = quots.length
    ? [0, 1, 2].map((i) => r`${fmt.num(terms[i + 1])} \div ${fmt.paren(terms[i])} = ${fmt.num(quots[i])}`).join(r`,\quad `)
    : '';

  const solution =
    kind === 'arit'
      ? [
          step(r`Compara las diferencias entre términos consecutivos (siguiente menos anterior).`, diffTex, {
            prompt: r`¿Cuánto vale $${fmt.num(terms[1])} - ${fmt.paren(terms[0])}$?`,
            answer: numAns(diffs[0]),
          }),
          step(r`Las diferencias son todas iguales, así que se suma siempre lo mismo: la sucesión es **aritmética**, con $d = ${fmt.num(diffs[0])}$. (Los cocientes no son constantes, así que no es geométrica.)`),
        ]
      : kind === 'geo'
        ? [
            step(r`Compara los cocientes entre términos consecutivos (siguiente entre anterior).`, quotTex, {
              prompt: r`¿Cuánto vale $${fmt.num(terms[1])} \div ${fmt.paren(terms[0])}$?`,
              answer: numAns(quots[0]),
            }),
            step(r`Los cocientes son todos iguales, así que se multiplica siempre por lo mismo: la sucesión es **geométrica**, con $r = ${fmt.num(quots[0])}$. (Las diferencias no son constantes, así que no es aritmética.)`),
          ]
        : [
            step(r`Prueba primero las diferencias entre términos consecutivos.`, diffTex, {
              prompt: r`¿Cuánto vale $${fmt.num(terms[1])} - ${fmt.paren(terms[0])}$?`,
              answer: numAns(diffs[0]),
            }),
            quots.length
              ? step(r`Las diferencias no son todas iguales, así que no es aritmética. Prueba ahora los cocientes.`, quotTex)
              : step(r`Las diferencias no son todas iguales, así que no es aritmética. Hay un término cero, así que tampoco hay una razón constante.`),
            step(r`Tampoco los cocientes coinciden: no se suma ni se multiplica siempre lo mismo. La sucesión **no es aritmética ni geométrica**.`),
          ];

  return {
    variant: 'clasificar',
    statement: r`Clasifica la sucesión $${listTex(terms)}, \ldots$ (suponiendo que sigue el patrón de los términos mostrados).`,
    answer: ans.choice(CLASSES, correct, { fixedOrder: true }),
    seconds: 50,
    hints: [
      r`Una sucesión aritmética suma siempre lo mismo; una geométrica multiplica siempre por lo mismo. Calcula diferencias y cocientes consecutivos.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'sucesiones/geometricas',

  lesson: {
    intro: r`Una sucesión es **geométrica** cuando cada término se obtiene multiplicando el anterior por un mismo número, la **razón común** $r$. Por ejemplo, $3, 6, 12, 24, \ldots$ multiplica por $2$ cada vez. Su término general es $a_n = a_1 \cdot r^{n-1}$. Describe crecimientos y decaimientos por porcentaje: poblaciones, dinero con interés, medicamentos en la sangre.`,

    visual: {
      text: r`Los puntos \azul{azules} son los términos de $3, 6, 12, 24, 48$. Cada marca \naranja{$\times 2$} indica que se multiplica por la razón $r = 2$. A diferencia de una sucesión aritmética, los puntos no quedan sobre una recta: se disparan siguiendo una curva exponencial, la línea punteada.

En la tabla se comparan las dos familias. En la aritmética se \verde{suma} $d$ y la fórmula usa $(n - 1)\,d$; en la geométrica se \rojo{multiplica} por $r$ y el exponente $n - 1$ cuenta cuántas veces.`,
      figures: [
        {
          figure: graph({
            x: [0, 6],
            y: [0, 56],
            fns: [{ expr: '1.5*2^x', color: 'gris', dashed: true, domain: [0.8, 5.3] }],
            points: [1, 2, 3, 4, 5].map((n) => ({ x: n, y: 3 * 2 ** (n - 1), color: 'azul' as const, label: String(3 * 2 ** (n - 1)) })),
            labels: [
              { x: 1.5, y: 3 * 2 ** 1 + 6, text: r`\naranja{\times 2}` },
              { x: 2.5, y: 3 * 2 ** 2 + 6, text: r`\naranja{\times 2}` },
              { x: 3.5, y: 3 * 2 ** 3 + 6, text: r`\naranja{\times 2}` },
              { x: 4.5, y: 3 * 2 ** 4 + 6, text: r`\naranja{\times 2}` },
            ],
            xLabel: 'n',
            yLabel: 'a_n',
            alt: 'Cinco puntos azules con alturas tres, seis, doce, veinticuatro y cuarenta y ocho sobre las posiciones uno a cinco. Entre cada par hay una marca por dos. Los puntos siguen una curva punteada que sube cada vez más rápido.',
          }),
          caption: r`Cada paso multiplica por \naranja{2}: $a_n = 3 \cdot 2^{n-1}$.`,
        },
        {
          figure: table({
            headers: [r``, r`Aritmética`, r`Geométrica`],
            rows: [
              [r`Ejemplo`, r`$3, 5, 7, 9, \ldots$`, r`$3, 6, 12, 24, \ldots$`],
              [r`Cómo avanza`, r`\verde{se suma} $d = 2$`, r`\rojo{se multiplica} por $r = 2$`],
              [r`Término general`, r`$a_1 + (n-1)\,\verde{d}$`, r`$a_1 \cdot \rojo{r}^{\,n-1}$`],
              [r`Su gráfica`, r`puntos en una recta`, r`puntos en una curva exponencial`],
            ],
            alt: 'Tabla que compara una sucesión aritmética con una geométrica: en la primera se suma una diferencia común y los puntos quedan alineados; en la segunda se multiplica por una razón común y los puntos siguen una curva exponencial.',
          }),
          caption: r`Sumar da una recta; multiplicar da una curva exponencial.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en una cadena de mensajes. El primer día lo recibe una persona. Cada persona se lo manda a dos más, así que el segundo día lo reciben dos, el tercero cuatro, luego ocho, dieciséis. Eso es una sucesión geométrica: en cada paso no sumas, multiplicas, siempre por el mismo número. A ese número se le llama razón común. ' +
        'Para encontrar la razón, divide cada término entre el anterior. Si el cociente sale igual todas las veces, la sucesión es geométrica. Con un primer término positivo, si la razón es mayor que uno, los términos crecen. Si es una fracción entre cero y uno, se achican. Y si es negativa, los signos se alternan. ' +
        'Para llegar al término número ene, empiezas en el primer término y multiplicas por la razón ene menos uno veces. Fíjate: ene menos uno, no ene, porque el primer término todavía no ha sido multiplicado. Eso es la razón elevada a ene menos uno. ' +
        'Y recuerda: en una aritmética se suma y la gráfica es una recta; en una geométrica se multiplica y es una curva.',
      mnemonic: 'Aritmética suma, geométrica multiplica; el exponente siempre es ene menos uno.',
      selfTalk: '¿Cómo explicarías con un ejemplo por qué en una sucesión geométrica el exponente es ene menos uno y no ene?',
    },

    reading: {
      text: r`**Definición.** Una sucesión $a_1, a_2, a_3, \ldots$ es **geométrica** si existe un número $r \neq 0$, la **razón común**, tal que

$$a_{n+1} = r \cdot a_n \quad \text{para todo } n \ge 1 .$$

Si $a_1 \neq 0$, ningún término es cero y $r = \dfrac{a_{n+1}}{a_n}$.

**Término general.** $a_n = a_1 \cdot r^{\,n-1}$. En general, $a_n = a_m \cdot r^{\,n-m}$ para posiciones $m$ y $n$.

**Procedimiento.**

1. Para hallar $r$: divide dos términos consecutivos, $r = \dfrac{a_{n+1}}{a_n}$, y comprueba que otro par da el mismo cociente.
2. Con dos términos $a_p$ y $a_q$ ($p < q$): $r^{\,q-p} = \dfrac{a_q}{a_p}$. Si $q - p$ es impar hay una sola razón real; si es par pueden ser $\pm$ la misma raíz y hace falta un dato extra (por ejemplo, el signo).
3. Para hallar $a_n$: sustituye $a_1$, $r$ y $n$ en $a_n = a_1\, r^{\,n-1}$.

**Notas.**

- Si $r > 1$ y $a_1 > 0$ los términos crecen; si $0 < r < 1$ decrecen hacia $0$; si $r < 0$ los signos se alternan; si $r = 1$ la sucesión es constante.
- Una sucesión no nula no es a la vez aritmética y geométrica, salvo que sea constante.
- Potencia de base negativa: $(-2)^4 = 16$ pero $-2^4 = -16$.`,
      terms: [
        { term: 'Sucesión geométrica', def: r`Sucesión en la que cada término es el anterior multiplicado por una constante.` },
        { term: 'Razón común', def: r`El cociente constante $r = a_{n+1}/a_n$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $a$ (primer término) y $r$ (razón) y observa los seis primeros términos. **Predice** antes de mover: con $a = 2$ y $r = 2$, ¿cuánto vale $a_6$? Compruébalo en la lectura. Luego logra tres cosas: 1) términos que se achican hacia cero; 2) términos que se alternan arriba y abajo del eje; 3) términos que no cambian. ¿Qué valor de $r$ usaste en cada caso? Compara con la sucesión aritmética: ¿qué forma tiene el patrón de puntos ahora?`,
      explore: {
        params: [
          { name: 'a', label: 'a_1', min: 1, max: 3, step: 1, value: 2 },
          { name: 'q', label: 'r', min: -2, max: 2, step: 0.5, value: 2 },
        ],
        graph: graph({
          x: [0, 7],
          y: [-100, 100],
          points: [1, 2, 3, 4, 5, 6].map((n) => ({ x: n, y: n === 1 ? 'a' : `a*q^${n - 1}`, color: 'azul' as const })),
          segments: [1, 2, 3, 4, 5, 6].map((n) => ({ from: [n, 0] as [number, string | number], to: [n, n === 1 ? 'a' : `a*q^${n - 1}`] as [number, string | number], color: 'azul' as const, dashed: true })),
          xLabel: 'n',
          yLabel: 'a_n',
          alt: 'Seis puntos azules sobre las posiciones uno a seis, con altura a por r elevada a n menos uno; cada uno tiene un segmento punteado hasta el eje horizontal.',
        }),
        readouts: [
          { label: r`$a_2$`, expr: 'a*q', decimals: 2 },
          { label: r`$a_4$`, expr: 'a*q^3', decimals: 2 },
          { label: r`$a_6$`, expr: 'a*q^5', decimals: 2 },
        ],
        prompt: r`Cada punto \azul{azul} es un término $a_n = a_1 \cdot r^{n-1}$. Mueve $a$ y $r$: observa qué hace $r$ cuando es mayor que $1$, cuando está entre $0$ y $1$ y cuando es negativa.`,
      },
    },

    formulas: [
      r`r = \frac{a_{n+1}}{a_n}`,
      r`a_n = a_1 \cdot r^{\,n-1}`,
      r`a_n = a_m \cdot r^{\,n-m}`,
    ],

    mistakes: [
      {
        wrong: r`Con $a_1 = 3$ y $r = 2$: $a_5 = 3 \cdot 2^{5} = 96$`,
        right: r`$a_5 = 3 \cdot 2^{4} = 48$`,
        why: r`El exponente es $n - 1$, no $n$: para llegar al quinto término multiplicas por $r$ cuatro veces.`,
      },
      {
        wrong: r`En $2, 6, 18, \ldots$: $r = 6 - 2 = 4$`,
        right: r`$r = \dfrac{6}{2} = 3$`,
        why: r`La razón se obtiene **dividiendo** términos consecutivos. Restar da la diferencia de una sucesión aritmética, que aquí no es constante ($4$ y luego $12$).`,
      },
      {
        wrong: r`Con $r = -2$: $(-2)^{4} = -16$`,
        right: r`$(-2)^{4} = 16$`,
        why: r`Una potencia par de un número negativo es positiva. El signo menos solo queda fuera si no hay paréntesis: $-2^{4} = -16$. Con razón negativa, usa siempre paréntesis.`,
      },
    ],

    realWorld: r`El crecimiento de una población, el valor de una inversión con interés compuesto, la altura de los rebotes de una pelota y la cantidad de medicamento que queda en la sangre cada hora son sucesiones geométricas.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'formula':
        return formula(rng, level);
      case 'termino-n':
        return terminoN(rng, level);
      case 'clasificar':
        return clasificar(rng, level);
      default:
        return razon(rng, level);
    }
  },
});
