/**
 * Razones trigonométricas en el triángulo rectángulo: las seis razones de un ángulo agudo a partir de los lados.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, gcd, isPerfectSquare } from '@/content/kit';
import type { Figure, Level, Oracle, Problem, Rng, SimpleAnswer } from '@/core/types';
import { FN6, FN_SIDES, FN_TEX, RECIPROCAL, TRIPLES, sideRatio, triFigure, type Fn6, type Side } from './_trig-triangulos-a';

const VARIANTS = ['una-razon', 'lado-faltante', 'tres-razones', 'desde-una-razon'] as const;
type Variant = (typeof VARIANTS)[number];
type Vertex = 'A' | 'B';

const FN_NAME: Record<Fn6, string> = {
  sen: 'El seno',
  cos: 'El coseno',
  tan: 'La tangente',
  csc: 'La cosecante',
  sec: 'La secante',
  cot: 'La cotangente',
};
const SIDE_ABBR: Record<Side, string> = { op: r`\text{op}`, ad: r`\text{ad}`, hip: r`\text{hip}` };
const SIDE_WORD: Record<Side, string> = { op: 'el cateto opuesto', ad: 'el cateto adyacente', hip: 'la hipotenusa' };

/** Lados del triángulo ABC (ángulo recto en C) dados por el CUADRADO de su longitud. a = BC, b = AC, c = AB. */
interface Sq {
  a2: number;
  b2: number;
  c2: number;
}

const roleSquares = (sq: Sq, at: Vertex): Record<Side, number> =>
  at === 'A' ? { op: sq.a2, ad: sq.b2, hip: sq.c2 } : { op: sq.b2, ad: sq.a2, hip: sq.c2 };

const LETTER: Record<Vertex, Record<Side, string>> = {
  A: { op: 'a', ad: 'b', hip: 'c' },
  B: { op: 'b', ad: 'a', hip: 'c' },
};

const len = (s2: number): string => fmt.sqrt(s2);
const rawFrac = (sn: number, sd: number): string => (sd === 1 ? len(sn) : r`\frac{${len(sn)}}{${len(sd)}}`);
const sqrtExpr = (s2: number): string => ex.sqrt(s2);

/** Respuesta numérica de un lado dado por su cuadrado (entero o radical). */
function sideAnswer(s2: number): SimpleAnswer {
  return isPerfectSquare(s2) ? ans.num(Math.round(Math.sqrt(s2))) : ans.exact(sqrtExpr(s2));
}

/** Diagrama de ABC con el ángulo recto en C. */
function figure(sq: Sq, labels: { a?: string; b?: string; c?: string }, mirror: boolean, mark: Vertex | null, alt: string): Figure {
  return triFigure({
    w: Math.sqrt(sq.b2),
    h: Math.sqrt(sq.a2),
    mirror,
    sides: labels,
    vertices: true,
    marks: mark ? [{ at: mark }] : [],
    alt,
  });
}

const oracleRatio = (sn: number, sd: number, part?: number): Oracle =>
  part === undefined
    ? { kind: 'value', expr: `sqrt(${sn})/sqrt(${sd})` }
    : { kind: 'value', expr: `sqrt(${sn})/sqrt(${sd})`, part };

/* -------------------------------------------------------------------------- */
/*  Variante 1: una razón con los tres lados a la vista                        */
/* -------------------------------------------------------------------------- */

function unaRazon(rng: Rng, level: Level): Problem {
  const [p, q, h] = rng.pick(level === 1 ? TRIPLES.slice(0, 3) : TRIPLES);
  const k = level === 1 ? 1 : level === 2 ? rng.pick([1, 1, 2, 3]) : rng.pick([2, 3]);
  const [a, b] = rng.bool() ? [p * k, q * k] : [q * k, p * k];
  const c = h * k;
  const at: Vertex = level === 1 ? 'A' : rng.pick<Vertex>(['A', 'B']);
  const fn = rng.pick<Fn6>(level === 1 ? ['sen', 'cos', 'tan'] : [...FN6]);
  const sq: Sq = { a2: a * a, b2: b * b, c2: c * c };
  const rs = roleSquares(sq, at);
  const [nR, dR] = FN_SIDES[fn];
  const ratio = sideRatio(rs[nR], rs[dR]);
  const L = LETTER[at];
  const lens = { op: Math.sqrt(rs.op), ad: Math.sqrt(rs.ad), hip: Math.sqrt(rs.hip) };
  const raw = rawFrac(rs[nR], rs[dR]);
  const reduced = raw === ratio.tex;

  return {
    variant: 'una-razon',
    statement: r`En el triángulo rectángulo de la figura (el ángulo recto está en $C$), calcula $${FN_TEX[fn]}\, ${at}$. Escribe la respuesta como fracción simplificada.`,
    figure: figure(sq, { a: `${a}`, b: `${b}`, c: `${c}` }, rng.bool(), at, `Triángulo rectángulo ABC con el ángulo recto en C y las medidas de sus tres lados; el ángulo ${at} está marcado con un arco.`),
    answer: ratio.answer,
    oracle: oracleRatio(rs[nR], rs[dR]),
    seconds: level === 1 ? 40 : 60,
    hints: [
      r`${FN_NAME[fn]} se define como ${SIDE_WORD[nR]} dividido entre ${SIDE_WORD[dR]}.`,
      r`Los catetos «opuesto» y «adyacente» se nombran desde el ángulo $${at}$: el opuesto es el que está frente a él, el adyacente es el que lo toca (sin ser la hipotenusa).`,
    ],
    solution: [
      step(
        r`Mira el triángulo desde el ángulo $${at}$. El cateto opuesto es el lado $${L.op}$ (frente a $${at}$), el adyacente es el lado $${L.ad}$ y la hipotenusa es $c$ (frente al ángulo recto).`,
        r`\text{op} = ${lens.op}, \qquad \text{ad} = ${lens.ad}, \qquad \text{hip} = ${lens.hip}`,
        { prompt: r`¿Cuánto mide el cateto opuesto al ángulo $${at}$?`, answer: ans.num(lens.op) },
      ),
      step(
        r`${FN_NAME[fn]} es ${SIDE_WORD[nR]} entre ${SIDE_WORD[dR]}. Sustituye las medidas.`,
        r`${FN_TEX[fn]}\, ${at} = \frac{${SIDE_ABBR[nR]}}{${SIDE_ABBR[dR]}} = ${raw}`,
      ),
      step(
        reduced ? r`La fracción ya está simplificada.` : r`Simplifica la fracción dividiendo numerador y denominador entre su máximo común divisor.`,
        r`${FN_TEX[fn]}\, ${at} = ${ratio.tex}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: falta un lado                                                  */
/* -------------------------------------------------------------------------- */

/** Dos lados dados; devuelve los tres cuadrados y cuál falta. */
function missingSide(rng: Rng, level: Level): { sq: Sq; missing: 'a' | 'b' | 'c' } {
  const missing = rng.pick<'a' | 'b' | 'c'>(['a', 'b', 'c']);
  if (level < 3) {
    const [p, q, h] = rng.pick(TRIPLES.slice(0, level === 1 ? 3 : 5));
    const [a, b] = rng.bool() ? [p, q] : [q, p];
    return { sq: { a2: a * a, b2: b * b, c2: h * h }, missing };
  }
  for (let i = 0; i < 300; i++) {
    if (missing === 'c') {
      const a = rng.int(1, 6);
      const b = rng.int(1, 6);
      const c2 = a * a + b * b;
      if (a !== b && gcd(a, b) === 1 && !isPerfectSquare(c2)) return { sq: { a2: a * a, b2: b * b, c2 }, missing };
    } else {
      const c = rng.int(4, 9);
      const known = rng.int(1, c - 1);
      const other2 = c * c - known * known;
      if (gcd(known, c) === 1 && !isPerfectSquare(other2)) {
        return missing === 'a' ? { sq: { a2: other2, b2: known * known, c2: c * c }, missing } : { sq: { a2: known * known, b2: other2, c2: c * c }, missing };
      }
    }
  }
  return { sq: { a2: 4, b2: 9, c2: 13 }, missing: 'c' };
}

function ladoFaltante(rng: Rng, level: Level): Problem {
  const { sq, missing } = missingSide(rng, level);
  const at: Vertex = level === 1 ? 'A' : rng.pick<Vertex>(['A', 'B']);
  const fn = rng.pick<Fn6>(level === 1 ? ['sen', 'cos', 'tan'] : [...FN6]);
  const rs = roleSquares(sq, at);
  const [nR, dR] = FN_SIDES[fn];
  const ratio = sideRatio(rs[nR], rs[dR]);
  const miss2 = missing === 'a' ? sq.a2 : missing === 'b' ? sq.b2 : sq.c2;
  const labels: { a?: string; b?: string; c?: string } = {
    a: missing === 'a' ? 'x' : len(sq.a2),
    b: missing === 'b' ? 'x' : len(sq.b2),
    c: missing === 'c' ? 'x' : len(sq.c2),
  };
  const raw = rawFrac(rs[nR], rs[dR]);
  const radicalAnswer = !ratio.rational;

  // Paso de Pitágoras.
  let pyth: string;
  if (missing === 'c') {
    pyth = r`x^2 = ${len(sq.a2)}^2 + ${len(sq.b2)}^2 = ${sq.a2} + ${sq.b2} = ${sq.c2}`;
  } else {
    const knownLeg = missing === 'a' ? sq.b2 : sq.a2;
    pyth = r`x^2 = ${len(sq.c2)}^2 - ${len(knownLeg)}^2 = ${sq.c2} - ${knownLeg} = ${miss2}`;
  }

  const miss2Tex = fmt.sqrt(miss2);
  return {
    variant: 'lado-faltante',
    statement: r`En el triángulo rectángulo de la figura (ángulo recto en $C$), un lado mide $x$. Calcula $${FN_TEX[fn]}\, ${at}$. ${
      radicalAnswer ? 'Si queda un radical, deja el denominador racionalizado.' : 'Escribe la respuesta como fracción simplificada.'
    }`,
    figure: figure(sq, labels, rng.bool(), at, `Triángulo rectángulo ABC con el ángulo recto en C. Se conocen las medidas de dos lados y el tercero está marcado con equis; el ángulo ${at} está marcado con un arco.`),
    answer: ratio.answer,
    oracle: oracleRatio(rs[nR], rs[dR]),
    seconds: level === 1 ? 60 : level === 2 ? 75 : 110,
    hints: [
      r`Primero halla el lado que falta con el teorema de Pitágoras: $a^2 + b^2 = c^2$, donde $c$ es la hipotenusa.`,
      r`Ya con los tres lados, ${FN_NAME[fn].toLowerCase()} es ${SIDE_WORD[nR]} dividido entre ${SIDE_WORD[dR]}.`,
    ],
    solution: [
      step(
        missing === 'c'
          ? r`Falta la hipotenusa. Usa el teorema de Pitágoras con los dos catetos.`
          : r`Falta un cateto. Usa el teorema de Pitágoras con la hipotenusa $c$ (el lado frente al ángulo recto) y el otro cateto.`,
        r`${pyth} \;\Rightarrow\; x = ${miss2Tex}`,
        { prompt: r`¿Cuánto mide el lado $x$?`, answer: sideAnswer(miss2) },
      ),
      step(
        r`Desde el ángulo $${at}$: el cateto opuesto es $${LETTER[at].op}$, el adyacente es $${LETTER[at].ad}$ y la hipotenusa es $c$.`,
        r`\text{op} = ${len(rs.op)}, \qquad \text{ad} = ${len(rs.ad)}, \qquad \text{hip} = ${len(rs.hip)}`,
      ),
      step(
        r`${FN_NAME[fn]} es ${SIDE_WORD[nR]} entre ${SIDE_WORD[dR]}.`,
        r`${FN_TEX[fn]}\, ${at} = \frac{${SIDE_ABBR[nR]}}{${SIDE_ABBR[dR]}} = ${raw}`,
      ),
      step(
        raw === ratio.tex
          ? r`El resultado ya está simplificado y no tiene radicales en el denominador.`
          : radicalAnswer
            ? r`Simplifica y racionaliza (multiplica arriba y abajo por el radical del denominador) para no dejar raíces abajo.`
            : r`Simplifica la fracción.`,
        raw === ratio.tex ? r`${FN_TEX[fn]}\, ${at} = ${ratio.tex}` : r`${FN_TEX[fn]}\, ${at} = ${raw} = ${ratio.tex}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: seno, coseno y tangente a la vez (sin figura)                  */
/* -------------------------------------------------------------------------- */

function tresRazones(rng: Rng, level: Level): Problem {
  let a = 3;
  let b = 4;
  let c2 = 25;
  if (level < 3) {
    const [p, q, h] = rng.pick(TRIPLES.slice(0, level === 1 ? 3 : 5));
    const k = level === 1 ? 1 : rng.pick([1, 2]);
    [a, b] = rng.bool() ? [p * k, q * k] : [q * k, p * k];
    c2 = h * h * k * k;
  } else {
    for (let i = 0; i < 300; i++) {
      a = rng.int(1, 7);
      b = rng.int(1, 7);
      c2 = a * a + b * b;
      if (a !== b && gcd(a, b) === 1 && !isPerfectSquare(c2)) break;
    }
  }
  // θ es el ángulo agudo opuesto al cateto a.
  const sq: Sq = { a2: a * a, b2: b * b, c2 };
  const rs = roleSquares(sq, 'A');
  const fns: Fn6[] = ['sen', 'cos', 'tan'];
  const ratios = fns.map((f) => sideRatio(rs[FN_SIDES[f][0]], rs[FN_SIDES[f][1]]));
  const hipTex = len(c2);
  const radical = !isPerfectSquare(c2);
  const sidesGiven = level === 1;

  return {
    variant: 'tres-razones',
    statement: sidesGiven
      ? r`Un triángulo rectángulo tiene catetos de $${a}$ y $${b}$ e hipotenusa de $${hipTex}$. Sea $\theta$ el ángulo agudo opuesto al cateto de $${a}$. Calcula $\sen\theta$, $\cos\theta$ y $\tan\theta$ como fracciones simplificadas.`
      : r`Un triángulo rectángulo tiene catetos de $${a}$ y $${b}$. Sea $\theta$ el ángulo agudo opuesto al cateto de $${a}$. Calcula $\sen\theta$, $\cos\theta$ y $\tan\theta$. ${
          radical ? 'Racionaliza los denominadores.' : 'Escribe cada respuesta como fracción simplificada.'
        }`,
    answer: ans.multi(fns.map((f, i): [string, SimpleAnswer] => [r`$${FN_TEX[f]}\,\theta$`, ratios[i].answer])),
    oracle: fns.map((f, i) => oracleRatio(rs[FN_SIDES[f][0]], rs[FN_SIDES[f][1]], i)),
    seconds: level === 1 ? 70 : 100,
    hints: [
      r`Respecto a $\theta$: el cateto opuesto mide $${a}$ y el adyacente mide $${b}$. Falta la hipotenusa (si no te la dan, usa Pitágoras).`,
      r`$\sen\theta = \frac{\text{op}}{\text{hip}}$, $\cos\theta = \frac{\text{ad}}{\text{hip}}$, $\tan\theta = \frac{\text{op}}{\text{ad}}$.`,
    ],
    solution: [
      step(
        sidesGiven
          ? r`Identifica los lados desde $\theta$: opuesto $${a}$, adyacente $${b}$ e hipotenusa $${hipTex}$.`
          : r`Halla la hipotenusa con el teorema de Pitágoras: $c^2 = a^2 + b^2$.`,
        sidesGiven ? r`\text{op} = ${a}, \quad \text{ad} = ${b}, \quad \text{hip} = ${hipTex}` : r`c = \sqrt{${a}^2 + ${b}^2} = \sqrt{${c2}}${hipTex === r`\sqrt{${c2}}` ? '' : r` = ${hipTex}`}`,
        sidesGiven ? undefined : { prompt: r`¿Cuánto mide la hipotenusa?`, answer: sideAnswer(c2) },
      ),
      step(
        r`Respecto a $\theta$, el cateto opuesto es $${a}$, el adyacente es $${b}$ y la hipotenusa es $${hipTex}$. Escribe los tres cocientes.`,
        r`\sen\theta = ${rawFrac(rs.op, rs.hip)}, \quad \cos\theta = ${rawFrac(rs.ad, rs.hip)}, \quad \tan\theta = ${rawFrac(rs.op, rs.ad)}`,
      ),
      step(
        radical ? r`Simplifica y racionaliza: multiplica arriba y abajo por $${hipTex}$ donde haya radical en el denominador.` : r`Simplifica cada fracción.`,
        r`\sen\theta = ${ratios[0].tex}, \quad \cos\theta = ${ratios[1].tex}, \quad \tan\theta = ${ratios[2].tex}`,
        { prompt: r`¿Cuánto vale $\tan\theta$?`, answer: ratios[2].answer },
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: hallar una razón a partir de otra                              */
/* -------------------------------------------------------------------------- */

function desdeUnaRazon(rng: Rng, level: Level): Problem {
  const pool: readonly Fn6[] = level === 1 ? ['sen', 'cos', 'tan'] : FN6;
  for (let tries = 0; tries < 400; tries++) {
    const fn1 = rng.pick(pool);
    const fn2 = rng.pick(pool.filter((f) => f !== fn1 && f !== RECIPROCAL[fn1]));
    const [nR, dR] = FN_SIDES[fn1];
    const given: Partial<Record<Side, number>> = {};
    let n = 0;
    let d = 0;
    if (level < 3) {
      const [p, q, h] = rng.pick(TRIPLES.slice(0, level === 1 ? 3 : 5));
      const lens: Record<Side, number> = rng.bool() ? { op: p, ad: q, hip: h } : { op: q, ad: p, hip: h };
      n = lens[nR];
      d = lens[dR];
    } else if (nR === 'hip' || dR === 'hip') {
      const hip = rng.int(3, 9);
      const leg = rng.int(1, hip - 1);
      if (gcd(leg, hip) !== 1 || isPerfectSquare(hip * hip - leg * leg)) continue;
      n = nR === 'hip' ? hip : leg;
      d = dR === 'hip' ? hip : leg;
    } else {
      const p = rng.int(1, 7);
      const q = rng.int(1, 7);
      if (gcd(p, q) !== 1 || isPerfectSquare(p * p + q * q)) continue;
      n = p;
      d = q;
    }
    if (d < 2 || n === d) continue;
    given[nR] = n * n;
    given[dR] = d * d;
    const sq: Record<Side, number> = { op: given.op ?? 0, ad: given.ad ?? 0, hip: given.hip ?? 0 };
    const unknown = (['op', 'ad', 'hip'] as Side[]).find((s) => given[s] === undefined) as Side;
    if (unknown === 'hip') sq.hip = sq.op + sq.ad;
    else if (unknown === 'op') sq.op = sq.hip - sq.ad;
    else sq.ad = sq.hip - sq.op;

    const [n2, d2] = FN_SIDES[fn2];
    const ratio = sideRatio(sq[n2], sq[d2]);
    const raw = rawFrac(sq[n2], sq[d2]);
    const radical = !ratio.rational;
    const unkTex = fmt.sqrt(sq[unknown]);

    // Dibujo auxiliar para la solución: θ en A; op = a (vertical), ad = b (horizontal).
    const aux: Sq = { a2: sq.op, b2: sq.ad, c2: sq.hip };
    const auxLabels = {
      a: unknown === 'op' ? 'x' : len(sq.op),
      b: unknown === 'ad' ? 'x' : len(sq.ad),
      c: unknown === 'hip' ? 'x' : len(sq.hip),
    };
    const auxFig = triFigure({
      w: Math.sqrt(sq.ad),
      h: Math.sqrt(sq.op),
      sides: auxLabels,
      marks: [{ at: 'A', label: r`\theta` }],
      alt: `Triángulo rectángulo con el ángulo agudo theta en el vértice izquierdo; se muestran dos lados con su medida y el tercero marcado con equis.`,
    });

    let pyth: string;
    if (unknown === 'hip') pyth = r`x^2 = ${len(sq.op)}^2 + ${len(sq.ad)}^2 = ${sq.hip}`;
    else {
      const other = unknown === 'op' ? sq.ad : sq.op;
      pyth = r`x^2 = ${len(sq.hip)}^2 - ${len(other)}^2 = ${sq.hip} - ${other} = ${sq[unknown]}`;
    }

    return {
      variant: 'desde-una-razon',
      statement: r`Sea $\theta$ un ángulo agudo tal que $${FN_TEX[fn1]}\,\theta = \frac{${n}}{${d}}$. Calcula $${FN_TEX[fn2]}\,\theta$. ${
        radical ? 'Si queda un radical, deja el denominador racionalizado.' : 'Escribe la respuesta como fracción simplificada.'
      }`,
      answer: ratio.answer,
      oracle: oracleRatio(sq[n2], sq[d2]),
      seconds: level === 1 ? 80 : 110,
      hints: [
        r`Dibuja un triángulo rectángulo con un ángulo $\theta$ y asigna al lado que corresponde a cada número de la fracción: ${FN_NAME[fn1].toLowerCase()} es ${SIDE_WORD[nR]} entre ${SIDE_WORD[dR]}.`,
        r`Halla el tercer lado con el teorema de Pitágoras y escribe la razón pedida.`,
      ],
      solution: [
        step(
          r`Una razón trigonométrica es un cociente de lados. Como ${FN_NAME[fn1].toLowerCase()} es ${SIDE_WORD[nR]} entre ${SIDE_WORD[dR]}, dibuja un triángulo con ${SIDE_WORD[nR]} igual a $${n}$ y ${SIDE_WORD[dR]} igual a $${d}$.`,
          r`${FN_TEX[fn1]}\,\theta = \frac{${n}}{${d}}`,
          undefined,
          auxFig,
        ),
        step(
          unknown === 'hip'
            ? r`Falta la hipotenusa: calcúlala con el teorema de Pitágoras.`
            : r`Falta un cateto: despéjalo con el teorema de Pitágoras ($c$ es la hipotenusa).`,
          r`${pyth} \;\Rightarrow\; x = ${unkTex}`,
          { prompt: r`¿Cuánto mide el lado que falta?`, answer: sideAnswer(sq[unknown]) },
        ),
        step(
          r`Ahora ${FN_NAME[fn2].toLowerCase()} es ${SIDE_WORD[n2]} entre ${SIDE_WORD[d2]}.${radical ? ' Racionaliza si queda un radical en el denominador.' : ''}`,
          raw === ratio.tex ? r`${FN_TEX[fn2]}\,\theta = ${ratio.tex}` : r`${FN_TEX[fn2]}\,\theta = ${raw} = ${ratio.tex}`,
        ),
      ],
    };
  }
  throw new Error('desde-una-razon: no se pudo generar');
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'trig-triangulos/razones-trigonometricas',

  lesson: {
    intro: r`En un triángulo rectángulo, el cociente entre dos de sus lados depende solo del ángulo agudo que elijas, no del tamaño del triángulo. Esos cocientes son las **razones trigonométricas**: seno, coseno y tangente, y sus recíprocas cosecante, secante y cotangente. Para nombrarlas hay que mirar los lados desde el ángulo elegido: el cateto opuesto, el cateto adyacente y la hipotenusa.`,

    visual: {
      text: r`Fíjate en el ángulo \rojo{$\theta$}. El lado que está frente a él es el cateto \verde{opuesto}; el otro cateto, el que lo toca, es el \naranja{adyacente}; y el lado más largo, frente al ángulo recto, es la \azul{hipotenusa}. Las seis razones son cocientes de esos tres colores:

$$\sen\theta = \frac{\verde{\text{op}}}{\azul{\text{hip}}}, \qquad \cos\theta = \frac{\naranja{\text{ad}}}{\azul{\text{hip}}}, \qquad \tan\theta = \frac{\verde{\text{op}}}{\naranja{\text{ad}}}$$

La tabla agrega las tres recíprocas, que son las mismas razones «al revés». En el triángulo de la tercera figura, los lados miden \verde{3}, \naranja{4} y \azul{5}: de ahí salen $\sen\theta = \frac{3}{5}$, $\cos\theta = \frac{4}{5}$ y $\tan\theta = \frac{3}{4}$.`,
      figures: [
        {
          figure: triFigure({
            w: 4,
            h: 3,
            sides: { a: r`\text{op}`, b: r`\text{ad}`, c: r`\text{hip}` },
            colors: { a: 'verde', b: 'naranja', c: 'azul' },
            marks: [{ at: 'A', label: r`\theta` }],
            alt: `Triángulo rectángulo con el ángulo theta en el vértice izquierdo. El cateto vertical, opuesto a theta, es verde; el horizontal, adyacente, es naranja; y la hipotenusa es azul.`,
          }),
          caption: r`Desde \rojo{$\theta$}: \verde{opuesto} (frente al ángulo), \naranja{adyacente} (lo toca) e \azul{hipotenusa} (frente al ángulo recto).`,
        },
        {
          figure: table({
            headers: [r`Razón`, r`Definición`, r`Recíproca`, r`Definición`],
            rows: [
              [r`$\sen\theta$`, r`$\frac{\verde{\text{op}}}{\azul{\text{hip}}}$`, r`$\csc\theta$`, r`$\frac{\azul{\text{hip}}}{\verde{\text{op}}}$`],
              [r`$\cos\theta$`, r`$\frac{\naranja{\text{ad}}}{\azul{\text{hip}}}$`, r`$\sec\theta$`, r`$\frac{\azul{\text{hip}}}{\naranja{\text{ad}}}$`],
              [r`$\tan\theta$`, r`$\frac{\verde{\text{op}}}{\naranja{\text{ad}}}$`, r`$\cot\theta$`, r`$\frac{\naranja{\text{ad}}}{\verde{\text{op}}}$`],
            ],
            alt: `Tabla con las seis razones trigonométricas: seno, coseno y tangente, junto a sus recíprocas cosecante, secante y cotangente, con su definición como cociente de lados.`,
          }),
          caption: r`Cada razón y su recíproca intercambian numerador y denominador.`,
        },
        {
          figure: triFigure({
            w: 4,
            h: 3,
            sides: { a: r`3`, b: r`4`, c: r`5` },
            colors: { a: 'verde', b: 'naranja', c: 'azul' },
            marks: [{ at: 'A', label: r`\theta` }],
            alt: `Triángulo rectángulo con catetos de tres y cuatro unidades e hipotenusa de cinco; el ángulo theta está en el vértice izquierdo.`,
          }),
          caption: r`Con lados \verde{3}, \naranja{4} y \azul{5}: $\sen\theta = \frac{3}{5}$, $\cos\theta = \frac{4}{5}$, $\tan\theta = \frac{3}{4}$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que estás parado en una esquina de un triángulo rectángulo, en una de las dos esquinas con ángulo agudo. Desde ahí, cada lado tiene un papel. ' +
        'El lado que queda frente a ti es el cateto opuesto. El otro cateto, el que te toca, es el adyacente. Y el lado largo, el que está frente al ángulo recto, es la hipotenusa. ' +
        'Con esos tres nombres se arman las razones. El seno es opuesto entre hipotenusa. El coseno es adyacente entre hipotenusa. La tangente es opuesto entre adyacente. ' +
        'Y cada una tiene su recíproca, que es la misma razón al revés: la cosecante es hipotenusa entre opuesto, la secante es hipotenusa entre adyacente, y la cotangente es adyacente entre opuesto. ' +
        'Un detalle importante: los nombres dependen del ángulo desde el que mires. Si cambias de esquina, el opuesto y el adyacente se intercambian.',
      mnemonic: 'Seno: opuesto sobre hipotenusa. Coseno: adyacente sobre hipotenusa. Tangente: opuesto sobre adyacente. Las recíprocas se leen al revés.',
      selfTalk: 'Describe en voz alta un triángulo rectángulo de lados tres, cuatro y cinco: ¿cuánto vale el seno del ángulo menor y por qué cambia el opuesto si miras el otro ángulo agudo?',
    },

    reading: {
      text: r`**Definición.** Sea $\theta$ un ángulo agudo de un triángulo rectángulo. Respecto a $\theta$, el **cateto opuesto** es el lado frente a $\theta$, el **cateto adyacente** es el cateto que forma $\theta$ con la hipotenusa, y la **hipotenusa** es el lado frente al ángulo recto. Las seis razones trigonométricas de $\theta$ son

$$\sen\theta = \frac{\text{op}}{\text{hip}}, \quad \cos\theta = \frac{\text{ad}}{\text{hip}}, \quad \tan\theta = \frac{\text{op}}{\text{ad}},$$

$$\csc\theta = \frac{\text{hip}}{\text{op}}, \quad \sec\theta = \frac{\text{hip}}{\text{ad}}, \quad \cot\theta = \frac{\text{ad}}{\text{op}}.$$

**Procedimiento.**

1. Marca el ángulo y nombra los lados desde él: opuesto, adyacente e hipotenusa.
2. Si falta un lado, hállalo con el teorema de Pitágoras: $a^2 + b^2 = c^2$ ($c$ = hipotenusa).
3. Escribe la razón como cociente de lados, simplifica y, si queda un radical en el denominador, racionaliza.

**Notas.**

- Las razones dependen solo del ángulo: dos triángulos rectángulos semejantes dan los mismos valores.
- Para un ángulo agudo, $0 < \sen\theta < 1$ y $0 < \cos\theta < 1$, mientras que $\csc\theta > 1$ y $\sec\theta > 1$.
- Los dos ángulos agudos $A$ y $B$ suman $90^\circ$ y cumplen $\sen A = \cos B$ (el opuesto de uno es el adyacente del otro).`,
      terms: [
        { term: 'Cateto opuesto', def: r`Cateto que está frente al ángulo agudo considerado.` },
        { term: 'Cateto adyacente', def: r`Cateto que, junto con la hipotenusa, forma el ángulo agudo considerado.` },
        { term: 'Hipotenusa', def: r`Lado más largo de un triángulo rectángulo; está frente al ángulo recto.` },
        { term: 'Razón trigonométrica', def: r`Cociente entre dos lados de un triángulo rectángulo, determinado por el ángulo agudo elegido.` },
      ],
    },

    kinesthetic: {
      activity: r`Con el deslizador $c$ cambias el **tamaño** del triángulo (la hipotenusa) y con $a$ cambias el **ángulo** $\theta$. Primero deja $a = 30$ y mueve $c$ de 1 a 6: **predice** si el cociente opuesto$\div$hipotenusa va a cambiar y comprueba la lectura. Después deja $c$ fijo y mueve $a$: encuentra el ángulo donde $\sen\theta = \cos\theta$ y los ángulos donde $\tan\theta$ es mayor que $1$. ¿Qué descubres sobre el efecto del tamaño y del ángulo?`,
      explore: {
        params: [
          { name: 'a', label: r`a \text{ (ángulo en grados)}`, min: 15, max: 75, step: 5, value: 30 },
          { name: 'c', label: r`c \text{ (hipotenusa)}`, min: 2, max: 6, step: 1, value: 4 },
        ],
        graph: graph({
          x: [-1.2, 7],
          y: [-1.2, 7],
          axes: false,
          equalAspect: true,
          segments: [
            { from: [0, 0], to: ['c*cos(a*pi/180)', 0], color: 'naranja', label: r`\text{ad}` },
            { from: ['c*cos(a*pi/180)', 0], to: ['c*cos(a*pi/180)', 'c*sin(a*pi/180)'], color: 'verde', label: r`\text{op}` },
            { from: [0, 0], to: ['c*cos(a*pi/180)', 'c*sin(a*pi/180)'], color: 'azul', label: r`\text{hip}` },
          ],
          arcs: [{ cx: 0, cy: 0, r: 0.9, from: 0, to: 'a*pi/180', color: 'rojo', label: r`\theta` }],
          alt: `Triángulo rectángulo cuyo tamaño y ángulo cambian con los deslizadores: cateto adyacente naranja, cateto opuesto verde, hipotenusa azul y ángulo theta rojo.`,
        }),
        readouts: [
          { label: r`Cateto opuesto`, expr: 'c*sin(a*pi/180)', decimals: 2 },
          { label: r`$\sen\theta = \text{op} \div \text{hip}$`, expr: 'sin(a*pi/180)', decimals: 3 },
          { label: r`$\cos\theta = \text{ad} \div \text{hip}$`, expr: 'cos(a*pi/180)', decimals: 3 },
          { label: r`$\tan\theta = \text{op} \div \text{ad}$`, expr: 'tan(a*pi/180)', decimals: 3 },
        ],
        prompt: r`El \verde{opuesto} y el \naranja{adyacente} cambian con $c$, pero los **cocientes** no. Mueve $a$ y observa cómo cambian el seno, el coseno y la tangente.`,
      },
    },

    formulas: [
      r`\sen\theta = \frac{\text{op}}{\text{hip}}, \quad \cos\theta = \frac{\text{ad}}{\text{hip}}, \quad \tan\theta = \frac{\text{op}}{\text{ad}}`,
      r`\csc\theta = \frac{1}{\sen\theta}, \quad \sec\theta = \frac{1}{\cos\theta}, \quad \cot\theta = \frac{1}{\tan\theta}`,
      r`a^2 + b^2 = c^2`,
      r`\sen A = \cos B \quad (A + B = 90^\circ)`,
    ],

    mistakes: [
      {
        wrong: r`$\sen\theta = \frac{\text{ad}}{\text{hip}}$`,
        right: r`$\sen\theta = \frac{\text{op}}{\text{hip}}$`,
        why: r`Se confunde el seno con el coseno. El seno usa el cateto **opuesto** (frente al ángulo). Antes de escribir la razón, marca el ángulo y nombra los tres lados desde él.`,
      },
      {
        wrong: r`$\csc\theta = \frac{1}{\cos\theta}$`,
        right: r`$\csc\theta = \frac{1}{\sen\theta}$`,
        why: r`La recíproca de cada razón es la que comparte lados con ella: cosecante con seno, secante con coseno y cotangente con tangente. La letra «c» de cosecante no viene de coseno.`,
      },
      {
        wrong: r`Si $a$ es opuesto a $A$, entonces $\sen B = \frac{a}{c}$`,
        right: r`$\sen B = \frac{b}{c}$`,
        why: r`Opuesto y adyacente dependen del ángulo desde el que miras. Para $B$, el cateto opuesto es $b$; el lado $a$ es el opuesto de $A$.`,
      },
    ],

    realWorld: r`Las razones trigonométricas permiten calcular alturas y distancias que no se pueden medir directamente: la altura de un árbol por su sombra, la inclinación de una rampa o la distancia a un barco desde un faro.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'lado-faltante':
        return ladoFaltante(rng, level);
      case 'tres-razones':
        return tresRazones(rng, level);
      case 'desde-una-razon':
        return desdeUnaRazon(rng, level);
      default:
        return unaRazon(rng, level);
    }
  },
});
