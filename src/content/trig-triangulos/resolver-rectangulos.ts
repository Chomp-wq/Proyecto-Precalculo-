/**
 * Resolver triángulos rectángulos: lados y ángulos desconocidos, y problemas de elevación y depresión.
 */
import { defineTopic, r, ans, step, fmt, graph, table } from '@/content/kit';
import type { Figure, GraphSpec, Level, Oracle, Problem, Rng, SimpleAnswer, SolutionStep } from '@/core/types';
import { FN_SIDES, FN_TEX, fnEngine, triFigure, type Fn6, type Side } from './_trig-triangulos-a';

const VARIANTS = ['lado', 'angulo', 'resolver-triangulo', 'elevacion', 'depresion'] as const;
type Variant = (typeof VARIANTS)[number];
type Vertex = 'A' | 'B';
type BasicFn = 'sen' | 'cos' | 'tan';

const rad = (deg: number): number => (deg * Math.PI) / 180;
const deg = (x: number): number => (x * 180) / Math.PI;
const UNITS = ['cm', 'm', 'km'] as const;

/** Evita respuestas que caigan casi justo en el límite de un redondeo. */
function okRound(v: number, d: number): boolean {
  const t = v * 10 ** d;
  return Math.abs(t - Math.floor(t) - 0.5) > 0.08 && Math.abs(v) < 1e4;
}

const FN_FN: Record<BasicFn, (x: number) => number> = { sen: Math.sin, cos: Math.cos, tan: Math.tan };
const FN_WORD: Record<BasicFn, string> = { sen: 'el seno', cos: 'el coseno', tan: 'la tangente' };
const SIDE_WORD: Record<Side, string> = { op: 'el cateto opuesto', ad: 'el cateto adyacente', hip: 'la hipotenusa' };
const SIDE_SHORT: Record<Side, string> = { op: 'opuesto', ad: 'adyacente', hip: 'hipotenusa' };
const decWord = (d: number): string => (d === 1 ? 'un decimal' : 'dos decimales');
const trigFn = (fn: BasicFn, alpha: number): number => FN_FN[fn](rad(alpha));

/** Razón (seno, coseno o tangente) que relaciona dos lados, y si la incógnita va en el numerador. */
function pickFn(known: Side, unknown: Side): { fn: BasicFn; unkIsNum: boolean } {
  for (const fn of ['sen', 'cos', 'tan'] as BasicFn[]) {
    const [n, d] = FN_SIDES[fn];
    if ((n === known && d === unknown) || (n === unknown && d === known)) return { fn, unkIsNum: n === unknown };
  }
  throw new Error('par de lados inválido');
}

/** Lados (op, ad, hip) a partir de un ángulo, un lado dado y su papel. */
function sidesFrom(alpha: number, known: Side, g: number): Record<Side, number> {
  const s = Math.sin(rad(alpha));
  const c = Math.cos(rad(alpha));
  if (known === 'hip') return { op: g * s, ad: g * c, hip: g };
  if (known === 'op') return { op: g, ad: (g * c) / s, hip: g / s };
  return { op: (g * s) / c, ad: g, hip: g / c };
}

/** Letras de los lados de ABC (C recto) según el vértice del ángulo: op, ad, hip. */
const LETTER: Record<Vertex, Record<Side, 'a' | 'b' | 'c'>> = {
  A: { op: 'a', ad: 'b', hip: 'c' },
  B: { op: 'b', ad: 'a', hip: 'c' },
};

/** Figura de ABC con medidas reales (b horizontal, a vertical). */
function figABC(real: Record<Side, number>, at: Vertex, labels: Partial<Record<Side, string>>, mark: string | null, mirror: boolean, alt: string): Figure {
  const L = LETTER[at];
  const sides: { a?: string; b?: string; c?: string } = {};
  (['op', 'ad', 'hip'] as Side[]).forEach((s) => {
    if (labels[s] !== undefined) sides[L[s]] = labels[s];
  });
  const lenOf = (l: 'a' | 'b'): number => (at === 'A' ? (l === 'a' ? real.op : real.ad) : l === 'a' ? real.ad : real.op);
  return triFigure({
    w: lenOf('b'),
    h: lenOf('a'),
    mirror,
    sides,
    vertices: true,
    marks: mark ? [{ at, label: mark }] : [],
    alt,
  });
}

/* -------------------------------------------------------------------------- */
/*  Pasos genéricos: «dato → incógnita» con una razón                           */
/* -------------------------------------------------------------------------- */

interface SolveOpts {
  fn: BasicFn;
  unkIsNum: boolean;
  alpha: number;
  g: number;
  x: number;
  unit: string;
  dec: number;
  known: Side;
  unknown: Side;
  /** Frases del contexto para dato e incógnita (por omisión, los nombres de los lados). */
  words?: { known: string; unknown: string };
  gTex?: string;
}

function solveSteps(o: SolveOpts): SolutionStep[] {
  const { fn, unkIsNum, alpha, g, x, unit, dec } = o;
  const a = `${fmt.num(alpha)}^\\circ`;
  const gt = o.gTex ?? fmt.num(g);
  const f = trigFn(fn, alpha);
  const kw = o.words?.known ?? SIDE_WORD[o.known];
  const uw = o.words?.unknown ?? SIDE_WORD[o.unknown];
  const [num, den] = FN_SIDES[fn];
  const ratioMath = unkIsNum ? r`${FN_TEX[fn]}\, ${a} = \frac{x}{${gt}}` : r`${FN_TEX[fn]}\, ${a} = \frac{${gt}}{x}`;
  return [
    step(
      o.words
        ? r`Respecto al ángulo de $${a}$: el dato (${kw}) es ${SIDE_WORD[o.known]} y la incógnita $x$ (${uw}) es ${SIDE_WORD[o.unknown]}.`
        : r`Respecto al ángulo de $${a}$: el dato es ${SIDE_WORD[o.known]} y la incógnita $x$ es ${SIDE_WORD[o.unknown]}.`,
      r`\text{${SIDE_SHORT[o.known]}} = ${gt}\ \text{${unit}}\ (\text{dato}), \qquad \text{${SIDE_SHORT[o.unknown]}} = x\ (\text{incógnita})`,
    ),
    step(
      r`La razón que relaciona ${SIDE_WORD[num]} y ${SIDE_WORD[den]} es ${FN_WORD[fn]}. Escríbela con los datos.`,
      ratioMath,
      { prompt: r`¿Cuánto vale $${FN_TEX[fn]}\, ${a}$? (redondea a cuatro decimales)`, answer: ans.rounded(f, 4) },
    ),
    step(
      unkIsNum ? r`Despeja $x$ multiplicando ambos lados por $${gt}$.` : r`Despeja $x$: la incógnita está en el denominador, así que intercámbiala con la razón.`,
      unkIsNum ? r`x = ${gt}\, ${FN_TEX[fn]}\, ${a}` : r`x = \frac{${gt}}{${FN_TEX[fn]}\, ${a}}`,
    ),
    step(
      r`Calcula con la calculadora en modo **grados** y redondea a ${decWord(dec)}.`,
      r`x \approx ${fmt.dec(x, dec)}\ \text{${unit}}`,
    ),
  ];
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: lado desconocido                                               */
/* -------------------------------------------------------------------------- */

const COMBOS_EASY: [Side, Side][] = [
  ['ad', 'op'],
  ['hip', 'op'],
  ['hip', 'ad'],
];
const COMBOS_ALL: [Side, Side][] = [...COMBOS_EASY, ['op', 'ad'], ['op', 'hip'], ['ad', 'hip']];

function lado(rng: Rng, level: Level): Problem {
  const u = rng.pick(UNITS);
  const dec = level === 1 ? 1 : 2;
  for (let tries = 0; tries < 400; tries++) {
    const alpha = level === 1 ? rng.pick([20, 25, 30, 35, 40, 50, 55, 60, 65, 70]) : level === 2 ? rng.int(18, 72) : rng.int(18, 72) + (rng.bool() ? 0.5 : 0);
    const g = level === 1 ? rng.int(5, 40) : level === 2 ? rng.int(5, 60) : rng.decimal(5, 60, 1);
    const [known, unknown] = rng.pick(level === 1 ? COMBOS_EASY : COMBOS_ALL);
    const { fn, unkIsNum } = pickFn(known, unknown);
    const real = sidesFrom(alpha, known, g);
    const x = real[unknown];
    if (!okRound(x, dec)) continue;
    const at: Vertex = level === 1 ? 'A' : rng.pick<Vertex>(['A', 'B']);
    const unitTex = r`\text{${u}}`;
    const labels: Partial<Record<Side, string>> = { [known]: r`${fmt.num(g)}\ ${unitTex}`, [unknown]: 'x' };
    const base = fnEngine(fn, `${alpha}*pi/180`);
    const oracle: Oracle = { kind: 'value', expr: unkIsNum ? `${g}*${base}` : `${g}/${base}` };

    return {
      variant: 'lado',
      statement: r`En el triángulo de la figura (el ángulo recto está en $C$), calcula la longitud $x$. Redondea a ${decWord(dec)}.`,
      figure: figABC(real, at, labels, `${fmt.num(alpha)}^\\circ`, level > 1 && rng.bool(), `Triángulo rectángulo ABC con el ángulo recto en C, un ángulo agudo marcado, un lado con su medida y otro lado marcado con equis.`),
      answer: ans.rounded(x, dec, { unit: u }),
      oracle,
      calc: true,
      seconds: level === 1 ? 75 : 100,
      hints: [
        r`Desde el ángulo marcado, nombra los lados: el dato es ${SIDE_WORD[known]} y la incógnita es ${SIDE_WORD[unknown]}. Elige la razón que usa justo esos dos lados.`,
        r`Calcula con la calculadora en modo grados y no redondees hasta el final.`,
      ],
      solution: solveSteps({ fn, unkIsNum, alpha, g, x, unit: u, dec, known, unknown }),
    };
  }
  throw new Error('lado: no se pudo generar');
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: ángulo desconocido                                             */
/* -------------------------------------------------------------------------- */

const ROLE_AT: Record<Vertex, Record<'a' | 'b' | 'c', Side>> = {
  A: { a: 'op', b: 'ad', c: 'hip' },
  B: { a: 'ad', b: 'op', c: 'hip' },
};
const INV_TEX: Record<BasicFn, string> = { sen: r`\sen^{-1}`, cos: r`\cos^{-1}`, tan: r`\tan^{-1}` };
const INV_FN: Record<BasicFn, (x: number) => number> = { sen: Math.asin, cos: Math.acos, tan: Math.atan };

function angulo(rng: Rng, level: Level): Problem {
  for (let tries = 0; tries < 500; tries++) {
    const pair: readonly ('a' | 'b' | 'c')[] = level === 1 ? ['a', 'b'] : rng.pick<('a' | 'b' | 'c')[]>([['a', 'b'], ['a', 'c'], ['b', 'c']]);
    const at: Vertex = level === 1 ? 'A' : rng.pick<Vertex>(['A', 'B']);
    const dec = 1;
    const val = (): number => (level === 3 ? rng.decimal(1.5, 12, 1) : rng.int(2, 12));
    const v1 = val();
    let v2 = val();
    const sides: Partial<Record<'a' | 'b' | 'c', number>> = {};
    if (pair.includes('c' as never)) {
      // un cateto y la hipotenusa: la hipotenusa es mayor.
      const leg = v1;
      const hyp = leg + (level === 3 ? rng.decimal(0.5, 6, 1) : rng.int(1, 6));
      const legLetter = pair[0] === 'c' ? pair[1] : pair[0];
      sides[legLetter] = leg;
      sides.c = hyp;
      v2 = hyp;
    } else {
      if (v1 === v2) continue;
      sides.a = v1;
      sides.b = v2;
    }
    // Todos los lados.
    let a = sides.a;
    let b = sides.b;
    let c = sides.c;
    if (a === undefined) a = Math.sqrt((c as number) ** 2 - (b as number) ** 2);
    if (b === undefined) b = Math.sqrt((c as number) ** 2 - (a as number) ** 2);
    if (c === undefined) c = Math.hypot(a, b);
    if (!(a > 0 && b > 0 && c > 0) || Number.isNaN(a + b + c)) continue;
    const real: Record<Side, number> = at === 'A' ? { op: a, ad: b, hip: c } : { op: b, ad: a, hip: c };
    const role = (l: 'a' | 'b' | 'c'): Side => ROLE_AT[at][l];
    const rs = pair.map(role) as Side[];
    const set = new Set(rs);
    const fn: BasicFn = set.has('op') && set.has('ad') ? 'tan' : set.has('op') ? 'sen' : 'cos';
    const [nR, dR] = FN_SIDES[fn];
    const gv = { op: real.op, ad: real.ad, hip: real.hip };
    const ratio = gv[nR] / gv[dR];
    if (fn !== 'tan' && ratio >= 0.995) continue;
    const theta = deg(INV_FN[fn](ratio));
    if (!okRound(theta, dec) || theta < 8 || theta > 82) continue;

    const labelsBy: Partial<Record<Side, string>> = {};
    for (const l of pair) labelsBy[role(l)] = fmt.num(sides[l] as number);
    const nGiven = sides[(Object.keys(sides) as ('a' | 'b' | 'c')[]).find((l) => role(l) === nR) as 'a' | 'b' | 'c'] as number;
    const dGiven = sides[(Object.keys(sides) as ('a' | 'b' | 'c')[]).find((l) => role(l) === dR) as 'a' | 'b' | 'c'] as number;

    return {
      variant: 'angulo',
      statement: r`En el triángulo de la figura (el ángulo recto está en $C$), calcula la medida del ángulo $\theta$ en grados. Redondea a ${decWord(dec)}.`,
      figure: figABC(real, at, labelsBy, r`\theta`, rng.bool(), `Triángulo rectángulo ABC con el ángulo recto en C, dos lados con su medida y un ángulo agudo marcado con theta.`),
      answer: ans.rounded(theta, dec, { unit: '°' }),
      oracle: { kind: 'value', expr: `${fn === 'tan' ? 'atan' : fn === 'sen' ? 'asin' : 'acos'}(${fmt.num(nGiven)}/${fmt.num(dGiven)})*180/pi` },
      calc: true,
      seconds: level === 1 ? 70 : 90,
      hints: [
        r`Desde $\theta$, ${SIDE_WORD[nR]} mide $${fmt.num(nGiven)}$ y ${SIDE_WORD[dR]} mide $${fmt.num(dGiven)}$: la razón que los relaciona es ${FN_WORD[fn]}.`,
        r`Para obtener el ángulo, usa la tecla $${INV_TEX[fn]}$ de la calculadora (modo grados) sobre el cociente.`,
      ],
      solution: [
        step(
          r`Desde el ángulo $\theta$, nombra los lados dados: ${SIDE_WORD[nR]} mide $${fmt.num(nGiven)}$ y ${SIDE_WORD[dR]} mide $${fmt.num(dGiven)}$.`,
          r`\text{${SIDE_SHORT[nR]}} = ${fmt.num(nGiven)}, \qquad \text{${SIDE_SHORT[dR]}} = ${fmt.num(dGiven)}`,
        ),
        step(
          r`La razón que usa esos dos lados es ${FN_WORD[fn]}: ${SIDE_WORD[nR]} entre ${SIDE_WORD[dR]}.`,
          r`${FN_TEX[fn]}\,\theta = \frac{${fmt.num(nGiven)}}{${fmt.num(dGiven)}}`,
          { prompt: r`¿Cuánto vale $\frac{${fmt.num(nGiven)}}{${fmt.num(dGiven)}}$? (redondea a cuatro decimales)`, answer: ans.rounded(ratio, 4) },
        ),
        step(
          r`Para despejar $\theta$ aplica la función inversa ($${INV_TEX[fn]}$) a ambos lados, con la calculadora en modo **grados**.`,
          r`\theta = ${INV_TEX[fn]}\left(\frac{${fmt.num(nGiven)}}{${fmt.num(dGiven)}}\right) \approx ${fmt.dec(theta, dec)}^\circ`,
        ),
      ],
    };
  }
  throw new Error('angulo: no se pudo generar');
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: resolver el triángulo completo                                 */
/* -------------------------------------------------------------------------- */

function resolverTriangulo(rng: Rng, level: Level): Problem {
  const u = rng.pick(UNITS);
  const unitTex = r`\text{${u}}`;

  if (level < 3) {
    // Dado el ángulo A y un lado (a, b o c).
    for (let tries = 0; tries < 300; tries++) {
      const alpha = level === 1 ? rng.pick([20, 25, 30, 35, 40, 50, 55, 60, 65, 70]) : rng.int(18, 72);
      const knownLetter = level === 1 ? rng.pick(['a', 'b'] as const) : rng.pick(['a', 'b', 'c'] as const);
      const g = level === 1 ? rng.int(5, 30) : rng.int(5, 50);
      const knownRole: Side = knownLetter === 'a' ? 'op' : knownLetter === 'b' ? 'ad' : 'hip';
      const real = sidesFrom(alpha, knownRole, g);
      const sideVals: Record<'a' | 'b' | 'c', number> = { a: real.op, b: real.ad, c: real.hip };
      const others = (['a', 'b', 'c'] as const).filter((l) => l !== knownLetter);
      if (!others.every((l) => okRound(sideVals[l], 1))) continue;
      const B = 90 - alpha;
      const letterRole: Record<'a' | 'b' | 'c', Side> = { a: 'op', b: 'ad', c: 'hip' };
      const labelsBy: Partial<Record<Side, string>> = { [knownRole]: r`${g}\ ${unitTex}` };

      const parts: [string, SimpleAnswer][] = [
        [r`$B$`, ans.rounded(B, 1, { unit: '°' })],
        ...others.map((l): [string, SimpleAnswer] => [r`$${l}$`, ans.rounded(sideVals[l], 1, { unit: u })]),
      ];
      const oracleOf = (l: 'a' | 'b' | 'c'): string => {
        const sA = `sin(${alpha}*pi/180)`;
        const cA = `cos(${alpha}*pi/180)`;
        const tA = `tan(${alpha}*pi/180)`;
        const table2: Record<string, string> = {
          'a>b': `${g}/${tA}`,
          'a>c': `${g}/${sA}`,
          'b>a': `${g}*${tA}`,
          'b>c': `${g}/${cA}`,
          'c>a': `${g}*${sA}`,
          'c>b': `${g}*${cA}`,
        };
        return table2[`${knownLetter}>${l}`];
      };
      const oracles: Oracle[] = [{ kind: 'value', expr: `90-${alpha}`, part: 0 }, ...others.map((l, i): Oracle => ({ kind: 'value', expr: oracleOf(l), part: i + 1 }))];

      const steps: SolutionStep[] = [
        step(r`Los dos ángulos agudos de un triángulo rectángulo suman $90^\circ$ (la suma total es $180^\circ$ y uno ya es el recto).`, r`B = 90^\circ - ${alpha}^\circ = ${fmt.deg(B)}`, {
          prompt: r`¿Cuánto mide $B$ en grados?`,
          answer: ans.num(B),
        }),
      ];
      others.forEach((l, i) => {
        const { fn, unkIsNum } = pickFn(knownRole, letterRole[l]);
        const f = trigFn(fn, alpha);
        const formula = unkIsNum ? r`${l} = ${g}\, ${FN_TEX[fn]}\, ${alpha}^\circ` : r`${l} = \frac{${g}}{${FN_TEX[fn]}\, ${alpha}^\circ}`;
        steps.push(
          step(
            r`Para el lado $${l}$ (${SIDE_WORD[letterRole[l]]} respecto a $A$) usa ${FN_WORD[fn]}, que relaciona ${SIDE_WORD[knownRole]} con ${SIDE_WORD[letterRole[l]]}.`,
            r`${formula} \approx ${fmt.dec(sideVals[l], 1)}\ ${unitTex}`,
            i === 0 ? { prompt: r`¿Cuánto vale $${FN_TEX[fn]}\, ${alpha}^\circ$? (cuatro decimales)`, answer: ans.rounded(f, 4) } : undefined,
          ),
        );
      });

      return {
        variant: 'resolver-triangulo',
        statement: r`Resuelve el triángulo rectángulo $ABC$ (ángulo recto en $C$) con $A = ${fmt.deg(alpha)}$ y $${knownLetter} = ${g}\ ${unitTex}$: halla $B$, $${others[0]}$ y $${others[1]}$. Redondea a un decimal.`,
        figure: figABC(real, 'A', labelsBy, `${alpha}^\\circ`, rng.bool(), `Triángulo rectángulo ABC con el ángulo recto en C, el ángulo A marcado y la medida de un lado.`),
        answer: ans.multi(parts),
        oracle: oracles,
        calc: true,
        seconds: 150,
        hints: [
          r`Recuerda: $a$ es el lado frente a $A$ (opuesto), $b$ es el cateto que toca a $A$ (adyacente) y $c$ es la hipotenusa.`,
          r`Cada lado desconocido sale de una razón trigonométrica distinta; el ángulo $B$ sale de $A + B = 90^\circ$.`,
        ],
        solution: steps,
      };
    }
    throw new Error('resolver-triangulo: no se pudo generar (niveles 1-2)');
  }

  // Nivel 3: dos lados dados.
  for (let tries = 0; tries < 400; tries++) {
    const givenPair = rng.pick<('a' | 'b' | 'c')[]>([['a', 'b'], ['a', 'c'], ['b', 'c']]);
    const v1 = rng.int(3, 14);
    const sides: Partial<Record<'a' | 'b' | 'c', number>> = {};
    if (givenPair.includes('c' as never)) {
      const leg = v1;
      const hyp = leg + rng.int(1, 8);
      sides[givenPair[0] === 'c' ? givenPair[1] : givenPair[0]] = leg;
      sides.c = hyp;
    } else {
      const v2 = rng.int(3, 14);
      if (v1 === v2) continue;
      sides.a = v1;
      sides.b = v2;
    }
    let a = sides.a;
    let b = sides.b;
    let c = sides.c;
    if (a === undefined) a = Math.sqrt((c as number) ** 2 - (b as number) ** 2);
    if (b === undefined) b = Math.sqrt((c as number) ** 2 - (a as number) ** 2);
    if (c === undefined) c = Math.hypot(a, b);
    const missing = (['a', 'b', 'c'] as const).find((l) => sides[l] === undefined) as 'a' | 'b' | 'c';
    const A = deg(Math.atan2(a, b));
    const B = 90 - A;
    if (!okRound(A, 1) || !okRound({ a, b, c }[missing], 1) || A < 10 || A > 80) continue;
    const real: Record<Side, number> = { op: a, ad: b, hip: c };
    const labelsBy: Partial<Record<Side, string>> = {};
    for (const l of givenPair) labelsBy[l === 'a' ? 'op' : l === 'b' ? 'ad' : 'hip'] = r`${fmt.num(sides[l] as number)}\ ${unitTex}`;
    const missVal = { a, b, c }[missing];
    const pythag =
      missing === 'c'
        ? r`c = \sqrt{a^2 + b^2} = \sqrt{${a}^2 + ${b}^2} = \sqrt{${a * a + b * b}} \approx ${fmt.dec(c, 1)}\ ${unitTex}`
        : r`${missing} = \sqrt{c^2 - ${missing === 'a' ? 'b' : 'a'}^2} = \sqrt{${fmt.num(sides.c as number)}^2 - ${fmt.num(sides[missing === 'a' ? 'b' : 'a'] as number)}^2} \approx ${fmt.dec(missVal, 1)}\ ${unitTex}`;
    // Para A usamos a (op) y b (ad) o a y c con las dadas; mostramos la razón con valores exactos de los lados dados.
    let fnA: BasicFn;
    let nA: string;
    let dA: string;
    if (sides.a !== undefined && sides.b !== undefined) {
      fnA = 'tan';
      nA = fmt.num(sides.a);
      dA = fmt.num(sides.b);
    } else if (sides.a !== undefined) {
      fnA = 'sen';
      nA = fmt.num(sides.a);
      dA = fmt.num(sides.c as number);
    } else {
      fnA = 'cos';
      nA = fmt.num(sides.b as number);
      dA = fmt.num(sides.c as number);
    }
    const ratioA = fnA === 'tan' ? (sides.a as number) / (sides.b as number) : fnA === 'sen' ? (sides.a as number) / (sides.c as number) : (sides.b as number) / (sides.c as number);

    const parts: [string, SimpleAnswer][] = [
      [r`$${missing}$`, ans.rounded(missVal, 1, { unit: u })],
      [r`$A$`, ans.rounded(A, 1, { unit: '°' })],
      [r`$B$`, ans.rounded(B, 1, { unit: '°' })],
    ];
    const invExpr = fnA === 'tan' ? 'atan' : fnA === 'sen' ? 'asin' : 'acos';
    const oracles: Oracle[] = [
      {
        kind: 'value',
        expr: missing === 'c' ? `sqrt(${a}^2+${b}^2)` : `sqrt(${missing === 'a' ? `${c}^2-${b}^2` : `${c}^2-${a}^2`})`,
        part: 0,
      },
      { kind: 'value', expr: `${invExpr}(${nA}/${dA})*180/pi`, part: 1 },
      { kind: 'value', expr: `90-${invExpr}(${nA}/${dA})*180/pi`, part: 2 },
    ];

    return {
      variant: 'resolver-triangulo',
      statement: r`Resuelve el triángulo rectángulo $ABC$ (ángulo recto en $C$) de la figura: halla el lado que falta, $A$ y $B$. Redondea a un decimal.`,
      figure: figABC(real, 'A', labelsBy, null, rng.bool(), `Triángulo rectángulo ABC con el ángulo recto en C y las medidas de dos de sus lados; faltan el tercer lado y los dos ángulos agudos.`),
      answer: ans.multi(parts),
      oracle: oracles,
      calc: true,
      seconds: 180,
      hints: [
        r`El lado que falta sale del teorema de Pitágoras: $a^2 + b^2 = c^2$.`,
        r`Para $A$ usa una razón con los dos lados dados y la función inversa; después $B = 90^\circ - A$.`,
      ],
      solution: [
        step(missing === 'c' ? r`Halla la hipotenusa con el teorema de Pitágoras.` : r`Halla el cateto que falta con el teorema de Pitágoras (despeja de $a^2 + b^2 = c^2$).`, pythag, {
          prompt: r`¿Cuánto mide el lado $${missing}$? (redondea a un decimal)`,
          answer: ans.rounded(missVal, 1),
        }),
        step(
          r`Para el ángulo $A$ usa la razón que relaciona los lados dados: ${FN_WORD[fnA]}. Aplica la función inversa con la calculadora en modo grados.`,
          r`A = ${INV_TEX[fnA]}\left(\frac{${nA}}{${dA}}\right) \approx ${fmt.dec(A, 1)}^\circ`,
          { prompt: r`¿Cuánto vale $\frac{${nA}}{${dA}}$? (cuatro decimales)`, answer: ans.rounded(ratioA, 4) },
        ),
        step(r`Los ángulos agudos suman $90^\circ$.`, r`B = 90^\circ - ${fmt.dec(A, 1)}^\circ = ${fmt.dec(B, 1)}^\circ`),
      ],
    };
  }
  throw new Error('resolver-triangulo: no se pudo generar (nivel 3)');
}

/* -------------------------------------------------------------------------- */
/*  Contextos de elevación y depresión                                         */
/* -------------------------------------------------------------------------- */

const OBJECTS: { the: string; of: string; a: string; word: string }[] = [
  { the: 'el edificio', of: 'del edificio', a: 'un edificio', word: 'altura del edificio' },
  { the: 'el árbol', of: 'del árbol', a: 'un árbol', word: 'altura del árbol' },
  { the: 'la torre', of: 'de la torre', a: 'una torre', word: 'altura de la torre' },
  { the: 'el poste', of: 'del poste', a: 'un poste', word: 'altura del poste' },
  { the: 'la antena', of: 'de la antena', a: 'una antena', word: 'altura de la antena' },
  { the: 'el asta de la bandera', of: 'del asta de la bandera', a: 'un asta de bandera', word: 'altura del asta' },
];
const LOOK_DOWN: { top: string; target: string; word: string }[] = [
  { top: 'Desde lo alto de un faro', target: 'un bote', word: 'la altura del faro' },
  { top: 'Desde la cima de un acantilado', target: 'un barco', word: 'la altura del acantilado' },
  { top: 'Desde la azotea de un edificio', target: 'un automóvil estacionado', word: 'la altura del edificio' },
  { top: 'Desde la torre de control de un aeropuerto', target: 'un camión en la pista', word: 'la altura de la torre' },
];

/** Diagrama con el ángulo de depresión (marca opcional del ángulo alterno en el suelo). */
function depressionFigure(o: { d: number; h: number; mirror: boolean; altLabel?: string; dLabel?: string; hLabel?: string; angleLabel: string; showGround?: boolean; alt: string }): GraphSpec {
  const k = 7 / Math.max(o.d, o.h * 1.4);
  const D = o.d * k;
  const H = o.h * k;
  const s = o.mirror ? -1 : 1;
  const alpha = Math.atan2(H, D);
  const ang = (p: number): number => (o.mirror ? Math.PI - p : p);
  const A: [number, number] = [-s * D, 0];
  const C: [number, number] = [0, 0];
  const B: [number, number] = [0, H];
  const rr = Math.min(1.5, 0.4 * D);
  return graph({
    x: o.mirror ? [-1.8, D + 1.8] : [-D - 1.8, 1.8],
    y: [-1.4, H + 1.5],
    axes: false,
    equalAspect: true,
    segments: [
      { from: A, to: C, color: 'azul', label: o.dLabel },
      { from: C, to: B, color: 'azul', label: o.hLabel },
      { from: B, to: A, color: 'verde', label: undefined },
      { from: B, to: [-s * (D + 0.9), H], color: 'gris', dashed: true },
    ],
    points: [
      { x: B[0], y: B[1], color: 'rojo' },
      { x: A[0], y: A[1], color: 'rojo' },
    ],
    arcs: [
      { cx: B[0], cy: B[1], r: rr, from: ang(Math.PI), to: ang(Math.PI + alpha), color: 'rojo', label: o.angleLabel },
      ...(o.altLabel ? [{ cx: A[0], cy: A[1], r: rr, from: ang(0), to: ang(alpha), color: 'rojo' as const, label: o.altLabel }] : []),
    ],
    alt: o.alt,
  });
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: ángulo de elevación                                            */
/* -------------------------------------------------------------------------- */

function elevacion(rng: Rng, level: Level): Problem {
  const obj = rng.pick(OBJECTS);
  const kind = level === 1 ? 'altura' : level === 2 ? rng.pick(['distancia', 'angulo', 'altura'] as const) : rng.pick(['altura-ojo', 'dos-puntos'] as const);

  if (kind === 'dos-puntos') {
    for (let tries = 0; tries < 300; tries++) {
      const alpha = rng.int(50, 68);
      const beta = rng.int(24, 38);
      const d = rng.int(10, 60);
      const h = d / (1 / Math.tan(rad(beta)) - 1 / Math.tan(rad(alpha)));
      if (!okRound(h, 1)) continue;
      const cb = 1 / Math.tan(rad(beta));
      const ca = 1 / Math.tan(rad(alpha));
      const x1 = h * ca;
      const x2 = h * cb;
      const k = 6.5 / x2;
      const H = h * k;
      const fig = graph({
        x: [-x2 * k - 1.6, 1.6],
        y: [-1.4, H + 1.5],
        axes: false,
        equalAspect: true,
        segments: [
          { from: [-x2 * k, 0], to: [-x1 * k, 0], color: 'naranja', label: r`${d}\ \text{m}` },
          { from: [-x1 * k, 0], to: [0, 0], color: 'azul' },
          { from: [0, 0], to: [0, H], color: 'azul', label: r`h` },
          { from: [-x1 * k, 0], to: [0, H], color: 'verde' },
          { from: [-x2 * k, 0], to: [0, H], color: 'verde' },
        ],
        points: [
          { x: -x2 * k, y: 0, color: 'rojo', label: r`Q` },
          { x: -x1 * k, y: 0, color: 'rojo', label: r`P` },
        ],
        arcs: [
          { cx: -x1 * k, cy: 0, r: 0.9, from: 0, to: rad(alpha), color: 'rojo', label: r`${alpha}^\circ` },
          { cx: -x2 * k, cy: 0, r: 1.3, from: 0, to: rad(beta), color: 'rojo', label: r`${beta}^\circ` },
        ],
        alt: `Dos observadores alineados con la base ${obj.of}. Desde el más cercano, el ángulo de elevación a la punta es mayor que desde el más lejano, y la distancia entre ellos está indicada.`,
      });
      return {
        variant: 'elevacion',
        statement: r`Desde un punto $P$ el ángulo de elevación a la punta ${obj.of} es de $${alpha}^\circ$. Al alejarte $${d}$ m en línea recta hasta un punto $Q$, el ángulo de elevación baja a $${beta}^\circ$. ¿Cuál es la ${obj.word}? Redondea a un decimal.`,
        figure: fig,
        answer: ans.rounded(h, 1, { unit: 'm' }),
        oracle: { kind: 'value', expr: `${d}/(1/tan(${beta}*pi/180)-1/tan(${alpha}*pi/180))` },
        calc: true,
        seconds: 200,
        hints: [
          r`Llama $h$ a la altura y $x$ a la distancia de $P$ a la base. Con cada triángulo rectángulo: $\tan ${alpha}^\circ = \frac{h}{x}$ y $\tan ${beta}^\circ = \frac{h}{x + ${d}}$.`,
          r`Despeja $x$ y $x + ${d}$ en cada ecuación y réstalas: la resta es la distancia entre los puntos.`,
        ],
        solution: [
          step(
            r`Hay dos triángulos rectángulos con el mismo cateto vertical $h$. Si $x$ es la distancia de $P$ a la base, la tangente de cada ángulo es $\frac{h}{\text{distancia}}$; despeja la distancia en cada uno.`,
            r`x = \frac{h}{\tan ${alpha}^\circ}, \qquad x + ${d} = \frac{h}{\tan ${beta}^\circ}`,
          ),
          step(
            r`Resta la primera ecuación a la segunda: $x$ desaparece y queda la distancia entre los puntos.`,
            r`${d} = \frac{h}{\tan ${beta}^\circ} - \frac{h}{\tan ${alpha}^\circ} = h\left(\frac{1}{\tan ${beta}^\circ} - \frac{1}{\tan ${alpha}^\circ}\right)`,
            {
              prompt: r`¿Cuánto vale $\frac{1}{\tan ${beta}^\circ} - \frac{1}{\tan ${alpha}^\circ}$? (redondea a cuatro decimales)`,
              answer: ans.rounded(cb - ca, 4),
            },
          ),
          step(r`Despeja $h$ y calcula con la calculadora en modo grados.`, r`h = \frac{${d}}{\frac{1}{\tan ${beta}^\circ} - \frac{1}{\tan ${alpha}^\circ}} \approx ${fmt.dec(h, 1)}\ \text{m}`),
        ],
      };
    }
    throw new Error('elevacion/dos-puntos: no se pudo generar');
  }

  if (kind === 'altura-ojo') {
    for (let tries = 0; tries < 300; tries++) {
      const alpha = rng.int(20, 65);
      const d = rng.int(12, 70);
      const e = rng.pick([1.5, 1.6, 1.7, 1.8]);
      const above = d * Math.tan(rad(alpha));
      const h = above + e;
      if (!okRound(h, 1) || h > 120) continue;
      const real = sidesFrom(alpha, 'ad', d);
      return {
        variant: 'elevacion',
        statement: r`Los ojos de una persona están a $${fmt.num(e)}$ m del suelo. Desde un punto a $${d}$ m de la base ${obj.of}, mira hacia su punta con un ángulo de elevación de $${alpha}^\circ$. ¿Cuál es la ${obj.word}? Redondea a un decimal.`,
        answer: ans.rounded(h, 1, { unit: 'm' }),
        oracle: { kind: 'value', expr: `${d}*tan(${alpha}*pi/180)+${e}` },
        calc: true,
        seconds: 120,
        hints: [
          r`El triángulo rectángulo se forma desde los ojos, no desde el suelo: el cateto vertical es solo la parte de la altura que queda **por encima** de los ojos.`,
          r`Calcula esa parte con la tangente y después suma la altura de los ojos.`,
        ],
        solution: [
          step(
            r`Dibuja el triángulo rectángulo con vértice en los ojos. El cateto horizontal mide $${d}$ m y el vertical, $x$, es la altura **sobre el nivel de los ojos**.`,
            r`\tan ${alpha}^\circ = \frac{x}{${d}}`,
            undefined,
            figABC(real, 'A', { ad: r`${d}\ \text{m}`, op: 'x' }, `${alpha}^\\circ`, false, `Triángulo rectángulo con el vértice en los ojos de la persona, el cateto horizontal de ${d} metros y el cateto vertical marcado con equis.`),
          ),
          step(r`Despeja $x$ y calcula.`, r`x = ${d}\, \tan ${alpha}^\circ \approx ${fmt.dec(above, 2)}\ \text{m}`, {
            prompt: r`¿Cuánto vale $${d}\tan ${alpha}^\circ$? (redondea a dos decimales)`,
            answer: ans.rounded(above, 2),
          }),
          step(r`Suma la altura de los ojos al suelo para obtener la altura total.`, r`h = x + ${fmt.num(e)} \approx ${fmt.dec(h, 1)}\ \text{m}`),
        ],
      };
    }
    throw new Error('elevacion/altura-ojo: no se pudo generar');
  }

  // altura | distancia | angulo (sin altura de los ojos)
  for (let tries = 0; tries < 300; tries++) {
    const alpha = level === 1 ? rng.pick([20, 25, 30, 35, 40, 45, 50, 55, 60]) : rng.int(18, 68);
    const d = level === 1 ? rng.int(15, 60) : rng.int(12, 80);
    const h = d * Math.tan(rad(alpha));
    if (h > 130 || h < 5) continue;
    if (kind === 'altura') {
      if (!okRound(h, 1)) continue;
      const real = sidesFrom(alpha, 'ad', d);
      return {
        variant: 'elevacion',
        statement: r`Desde un punto del suelo a $${d}$ m de la base ${obj.of}, el ángulo de elevación a su punta es de $${alpha}^\circ$. ¿Cuál es la ${obj.word}? Redondea a un decimal.`,
        figure: figABC(real, 'A', { ad: r`${d}\ \text{m}`, op: 'h' }, `${alpha}^\\circ`, rng.bool(), `Triángulo rectángulo: el observador en el suelo, la base ${obj.of} a la distancia dada y la altura marcada con h; el ángulo de elevación está marcado en el observador.`),
        answer: ans.rounded(h, 1, { unit: 'm' }),
        oracle: { kind: 'value', expr: `${d}*tan(${alpha}*pi/180)` },
        calc: true,
        seconds: 80,
        hints: [
          r`El ángulo de elevación se mide desde la horizontal hacia arriba. La distancia es el cateto adyacente y la altura es el cateto opuesto.`,
          r`Usa la tangente: $\tan\theta = \frac{\text{op}}{\text{ad}}$.`,
        ],
        solution: solveSteps({
          fn: 'tan',
          unkIsNum: true,
          alpha,
          g: d,
          x: h,
          unit: 'm',
          dec: 1,
          known: 'ad',
          unknown: 'op',
          words: { known: 'la distancia a la base', unknown: 'la altura' },
        }),
      };
    }
    if (kind === 'distancia') {
      const hh = Math.round(h);
      const dist = hh / Math.tan(rad(alpha));
      if (!okRound(dist, 1) || hh < 8) continue;
      const real = sidesFrom(alpha, 'op', hh);
      return {
        variant: 'elevacion',
        statement: r`${obj.the[0].toUpperCase()}${obj.the.slice(1)} mide $${hh}$ m de altura. Desde un punto del suelo se ve su punta con un ángulo de elevación de $${alpha}^\circ$. ¿A qué distancia de la base está ese punto? Redondea a un decimal.`,
        figure: figABC(real, 'A', { op: r`${hh}\ \text{m}`, ad: 'x' }, `${alpha}^\\circ`, rng.bool(), `Triángulo rectángulo: el observador en el suelo, la altura conocida ${obj.of} y la distancia a la base marcada con equis; el ángulo de elevación está marcado en el observador.`),
        answer: ans.rounded(dist, 1, { unit: 'm' }),
        oracle: { kind: 'value', expr: `${hh}/tan(${alpha}*pi/180)` },
        calc: true,
        seconds: 90,
        hints: [
          r`La altura es el cateto opuesto al ángulo de elevación y la distancia buscada es el cateto adyacente.`,
          r`Con la tangente, la incógnita queda en el denominador: despeja con cuidado.`,
        ],
        solution: solveSteps({
          fn: 'tan',
          unkIsNum: false,
          alpha,
          g: hh,
          x: dist,
          unit: 'm',
          dec: 1,
          known: 'op',
          unknown: 'ad',
          words: { known: 'la altura', unknown: 'la distancia a la base' },
        }),
      };
    }
    // angulo
    const hh = Math.round(h);
    const theta = deg(Math.atan(hh / d));
    if (!okRound(theta, 1) || hh < 5) continue;
    const real = { op: hh, ad: d, hip: Math.hypot(hh, d) } as Record<Side, number>;
    return {
      variant: 'elevacion',
      statement: r`${obj.the[0].toUpperCase()}${obj.the.slice(1)} mide $${hh}$ m de altura. Desde un punto del suelo a $${d}$ m de su base, ¿cuál es el ángulo de elevación a su punta? Redondea a un decimal, en grados.`,
      figure: figABC(real, 'A', { op: r`${hh}\ \text{m}`, ad: r`${d}\ \text{m}` }, r`\theta`, rng.bool(), `Triángulo rectángulo: el observador en el suelo, la altura y la distancia a la base conocidas; el ángulo de elevación theta está marcado en el observador.`),
      answer: ans.rounded(theta, 1, { unit: '°' }),
      oracle: { kind: 'value', expr: `atan(${hh}/${d})*180/pi` },
      calc: true,
      seconds: 90,
      hints: [r`Altura y distancia son los catetos opuesto y adyacente al ángulo de elevación: la razón que los relaciona es la tangente.`, r`Para despejar el ángulo usa la tecla $\tan^{-1}$ con la calculadora en modo grados.`],
      solution: [
        step(r`Desde el ángulo de elevación $\theta$, la altura es el cateto opuesto y la distancia a la base es el adyacente.`, r`\text{op} = ${hh}, \qquad \text{ad} = ${d}`),
        step(r`Escribe la tangente con esos lados.`, r`\tan\theta = \frac{${hh}}{${d}}`, { prompt: r`¿Cuánto vale $\frac{${hh}}{${d}}$? (cuatro decimales)`, answer: ans.rounded(hh / d, 4) }),
        step(r`Aplica la función inversa con la calculadora en modo **grados**.`, r`\theta = \tan^{-1}\left(\frac{${hh}}{${d}}\right) \approx ${fmt.dec(theta, 1)}^\circ`),
      ],
    };
  }
  throw new Error('elevacion: no se pudo generar');
}

/* -------------------------------------------------------------------------- */
/*  Variante 5: ángulo de depresión                                            */
/* -------------------------------------------------------------------------- */

function depresion(rng: Rng, level: Level): Problem {
  const ctx = rng.pick(LOOK_DOWN);
  const kind = level === 1 ? 'distancia' : level === 2 ? rng.pick(['altura', 'angulo', 'distancia'] as const) : 'dos-objetos';
  const mirror = rng.bool();

  if (kind === 'dos-objetos') {
    for (let tries = 0; tries < 300; tries++) {
      const alpha = rng.int(45, 68);
      const beta = rng.int(18, 36);
      const h = rng.int(20, 90);
      const dist = h / Math.tan(rad(beta)) - h / Math.tan(rad(alpha));
      if (!okRound(dist, 1)) continue;
      const x1 = h / Math.tan(rad(alpha));
      const x2 = h / Math.tan(rad(beta));
      const k = 6.5 / x2;
      const H = h * k;
      const fig = graph({
        x: [-x2 * k - 1.6, 2.4],
        y: [-1.4, H + 1.5],
        axes: false,
        equalAspect: true,
        segments: [
          { from: [-x2 * k, 0], to: [-x1 * k, 0], color: 'naranja', label: r`x` },
          { from: [-x1 * k, 0], to: [0, 0], color: 'azul' },
          { from: [0, 0], to: [0, H], color: 'azul', label: r`${h}\ \text{m}` },
          { from: [0, H], to: [-x1 * k, 0], color: 'verde' },
          { from: [0, H], to: [-x2 * k, 0], color: 'verde' },
          { from: [0, H], to: [-x2 * k - 0.8, H], color: 'gris', dashed: true },
        ],
        points: [
          { x: 0, y: H, color: 'rojo' },
          { x: -x1 * k, y: 0, color: 'rojo', label: r`P` },
          { x: -x2 * k, y: 0, color: 'rojo', label: r`Q` },
        ],
        arcs: [
          { cx: 0, cy: H, r: 1.2, from: Math.PI, to: Math.PI + rad(alpha), color: 'rojo', label: r`${alpha}^\circ` },
          { cx: 0, cy: H, r: 2.1, from: Math.PI, to: Math.PI + rad(beta), color: 'rojo', label: r`${beta}^\circ` },
        ],
        alt: `Desde lo alto de una torre se ven dos objetos alineados con su base. Los ángulos de depresión medidos desde la horizontal son distintos: el objeto más cercano se ve con un ángulo mayor.`,
      });
      return {
        variant: 'depresion',
        statement: r`${ctx.top} de $${h}$ m de altura se ven dos objetos en el suelo, alineados con la base y del mismo lado, con ángulos de depresión de $${alpha}^\circ$ y $${beta}^\circ$. ¿Qué distancia $x$ hay entre ellos? Redondea a un decimal.`,
        figure: fig,
        answer: ans.rounded(dist, 1, { unit: 'm' }),
        oracle: { kind: 'value', expr: `${h}/tan(${beta}*pi/180)-${h}/tan(${alpha}*pi/180)` },
        calc: true,
        seconds: 180,
        hints: [
          r`El ángulo de depresión se mide desde la **horizontal**, hacia abajo; es igual al ángulo de elevación desde cada objeto hasta lo alto.`,
          r`Calcula la distancia de cada objeto a la base con la tangente y resta.`,
        ],
        solution: [
          step(
            r`Por ser ángulos alternos internos entre paralelas, el ángulo de depresión es igual al ángulo que forma la visual con el suelo en cada objeto. En cada triángulo rectángulo, la altura es el cateto opuesto y la distancia a la base es el adyacente.`,
            r`\tan ${alpha}^\circ = \frac{${h}}{x_1}, \qquad \tan ${beta}^\circ = \frac{${h}}{x_2}`,
          ),
          step(r`Despeja las distancias a la base y calcula la del objeto más cercano.`, r`x_1 = \frac{${h}}{\tan ${alpha}^\circ} \approx ${fmt.dec(x1, 2)}\ \text{m}`, {
            prompt: r`¿Cuánto vale $x_1 = \frac{${h}}{\tan ${alpha}^\circ}$? (redondea a dos decimales)`,
            answer: ans.rounded(x1, 2),
          }),
          step(r`Calcula la distancia del objeto más lejano.`, r`x_2 = \frac{${h}}{\tan ${beta}^\circ} \approx ${fmt.dec(x2, 2)}\ \text{m}`),
          step(r`La distancia entre los objetos es la diferencia (sin redondear antes de restar).`, r`x = x_2 - x_1 \approx ${fmt.dec(dist, 1)}\ \text{m}`),
        ],
      };
    }
    throw new Error('depresion/dos-objetos: no se pudo generar');
  }

  for (let tries = 0; tries < 300; tries++) {
    const alpha = level === 1 ? rng.pick([20, 25, 30, 35, 40, 45, 50, 55, 60]) : rng.int(15, 70);
    const h = level === 1 ? rng.pick([20, 25, 30, 40, 45, 50, 60, 80, 100]) : rng.int(15, 120);
    const dist = h / Math.tan(rad(alpha));
    if (dist > 400) continue;
    if (kind === 'distancia') {
      if (!okRound(dist, 1)) continue;
      return {
        variant: 'depresion',
        statement: r`${ctx.top} de $${h}$ m de altura se ve ${ctx.target} con un ángulo de depresión de $${alpha}^\circ$. ¿A qué distancia horizontal de la base está? Redondea a un decimal.`,
        figure: depressionFigure({
          d: dist,
          h,
          mirror,
          angleLabel: `${alpha}^\\circ`,
          hLabel: r`${h}\ \text{m}`,
          dLabel: 'x',
          alt: `Desde lo alto de una construcción de altura conocida se ve un objeto en el suelo. El ángulo de depresión, medido desde la horizontal punteada hacia la visual, está marcado; la distancia horizontal a la base se marca con equis.`,
        }),
        answer: ans.rounded(dist, 1, { unit: 'm' }),
        oracle: { kind: 'value', expr: `${h}/tan(${alpha}*pi/180)` },
        calc: true,
        seconds: 100,
        hints: [
          r`El ángulo de depresión se mide desde la horizontal hacia abajo; es igual al ángulo de elevación desde el objeto hasta lo alto.`,
          r`En el triángulo rectángulo de la figura, la altura es el cateto opuesto a ese ángulo y la distancia buscada es el adyacente.`,
        ],
        solution: [
          step(
            r`El ángulo de depresión ($${alpha}^\circ$) se mide desde la horizontal hacia la visual. Por ser ángulos alternos internos entre paralelas, es igual al ángulo del triángulo en el objeto, así que ahí la altura es el cateto opuesto y la distancia es el adyacente.`,
            undefined,
            undefined,
            depressionFigure({
              d: dist,
              h,
              mirror,
              angleLabel: `${alpha}^\\circ`,
              altLabel: `${alpha}^\\circ`,
              hLabel: r`${h}\ \text{m}`,
              dLabel: 'x',
              alt: `La misma figura con el ángulo de depresión arriba y, igual a él, el ángulo del triángulo en el objeto, por ser alternos internos entre paralelas.`,
            }),
          ),
          ...solveSteps({
            fn: 'tan',
            unkIsNum: false,
            alpha,
            g: h,
            x: dist,
            unit: 'm',
            dec: 1,
            known: 'op',
            unknown: 'ad',
            words: { known: 'la altura', unknown: 'la distancia horizontal' },
          }).slice(1),
        ],
      };
    }
    if (kind === 'altura') {
      const d = Math.round(dist);
      const hh = d * Math.tan(rad(alpha));
      if (d < 15 || !okRound(hh, 1)) continue;
      return {
        variant: 'depresion',
        statement: r`${ctx.top} se ve ${ctx.target} con un ángulo de depresión de $${alpha}^\circ$. Si el objeto está a una distancia horizontal de $${d}$ m de la base, ¿cuál es ${ctx.word}? Redondea a un decimal.`,
        figure: depressionFigure({
          d,
          h: hh,
          mirror,
          angleLabel: `${alpha}^\\circ`,
          hLabel: 'h',
          dLabel: r`${d}\ \text{m}`,
          alt: `Desde lo alto de una construcción se ve un objeto en el suelo a la distancia horizontal indicada. El ángulo de depresión está marcado desde la horizontal punteada, y la altura se marca con h.`,
        }),
        answer: ans.rounded(hh, 1, { unit: 'm' }),
        oracle: { kind: 'value', expr: `${d}*tan(${alpha}*pi/180)` },
        calc: true,
        seconds: 100,
        hints: [
          r`El ángulo de depresión es igual al ángulo en el objeto (alternos internos): ahí la distancia es el cateto adyacente y la altura es el opuesto.`,
          r`Usa la tangente y despeja la altura.`,
        ],
        solution: [
          step(
            r`El ángulo de depresión ($${alpha}^\circ$) es igual al ángulo del triángulo en el objeto (alternos internos entre paralelas). Desde ese ángulo, la distancia $${d}$ m es el cateto adyacente y la altura $h$ es el opuesto.`,
            undefined,
            undefined,
            depressionFigure({
              d,
              h: hh,
              mirror,
              angleLabel: `${alpha}^\\circ`,
              altLabel: `${alpha}^\\circ`,
              hLabel: 'h',
              dLabel: r`${d}\ \text{m}`,
              alt: `La misma figura con el ángulo de depresión arriba y, igual a él, el ángulo del triángulo en el objeto.`,
            }),
          ),
          ...solveSteps({
            fn: 'tan',
            unkIsNum: true,
            alpha,
            g: d,
            x: hh,
            unit: 'm',
            dec: 1,
            known: 'ad',
            unknown: 'op',
            words: { known: 'la distancia horizontal', unknown: 'la altura' },
          }).slice(1),
        ],
      };
    }
    // angulo de depresión
    const d = Math.round(dist);
    const theta = deg(Math.atan(h / d));
    if (d < 15 || !okRound(theta, 1) || theta < 8) continue;
    return {
      variant: 'depresion',
      statement: r`${ctx.top} de $${h}$ m de altura se ve ${ctx.target} a $${d}$ m de la base. ¿Cuál es el ángulo de depresión de la visual? Redondea a un decimal, en grados.`,
      figure: depressionFigure({
        d,
        h,
        mirror,
        angleLabel: r`\theta`,
        hLabel: r`${h}\ \text{m}`,
        dLabel: r`${d}\ \text{m}`,
        alt: `Desde lo alto de una construcción de altura conocida se ve un objeto en el suelo a la distancia indicada. El ángulo de depresión theta se mide desde la horizontal punteada hasta la visual.`,
      }),
      answer: ans.rounded(theta, 1, { unit: '°' }),
      oracle: { kind: 'value', expr: `atan(${h}/${d})*180/pi` },
      calc: true,
      seconds: 100,
      hints: [
        r`El ángulo de depresión es igual al ángulo en el objeto (alternos internos): ahí la altura es el cateto opuesto y la distancia, el adyacente.`,
        r`Despeja el ángulo con la función inversa de la tangente.`,
      ],
      solution: [
        step(r`El ángulo de depresión $\theta$ es igual al ángulo del triángulo en el objeto (alternos internos entre paralelas). Respecto a él, la altura es el cateto opuesto y la distancia es el adyacente.`, r`\text{op} = ${h}, \qquad \text{ad} = ${d}`),
        step(r`Escribe la tangente con esos lados.`, r`\tan\theta = \frac{${h}}{${d}}`, { prompt: r`¿Cuánto vale $\frac{${h}}{${d}}$? (cuatro decimales)`, answer: ans.rounded(h / d, 4) }),
        step(r`Aplica la función inversa con la calculadora en modo **grados**.`, r`\theta = \tan^{-1}\left(\frac{${h}}{${d}}\right) \approx ${fmt.dec(theta, 1)}^\circ`),
      ],
    };
  }
  throw new Error('depresion: no se pudo generar');
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'trig-triangulos/resolver-rectangulos',

  lesson: {
    intro: r`Resolver un triángulo rectángulo es hallar todos sus lados y ángulos. Con un ángulo agudo y un lado, o con dos lados, bastan las razones trigonométricas, el teorema de Pitágoras y el hecho de que los ángulos agudos suman $90^\circ$. Así se resuelven problemas de **ángulo de elevación** (mirar hacia arriba desde la horizontal) y de **ángulo de depresión** (mirar hacia abajo desde la horizontal): alturas, distancias e inclinaciones que no se pueden medir directamente.`,

    visual: {
      text: r`En el triángulo de la primera figura el ángulo \rojo{$\theta$} es el que conoces. Desde él, el lado \verde{opuesto} está frente al ángulo, el \naranja{adyacente} lo toca y la \azul{hipotenusa} es la más larga. La regla es simple: **elige la razón que usa el lado que tienes y el lado que buscas**; la tercera tabla lo resume.

La segunda figura muestra el ángulo de elevación (de la persona en el suelo hacia la azotea) y el ángulo de depresión (de la azotea hacia la persona). Los dos miden lo mismo, porque son ángulos \rojo{alternos internos} entre la horizontal de arriba y el suelo.`,
      figures: [
        {
          figure: triFigure({
            w: 4,
            h: 3,
            sides: { a: r`\text{op}`, b: r`\text{ad}`, c: r`\text{hip}` },
            colors: { a: 'verde', b: 'naranja', c: 'azul' },
            marks: [{ at: 'A', label: r`\theta` }],
            alt: `Triángulo rectángulo con el ángulo theta en el vértice izquierdo. El cateto vertical, opuesto, es verde; el horizontal, adyacente, es naranja; y la hipotenusa es azul.`,
          }),
          caption: r`Con \rojo{$\theta$} conocido: \verde{op} $= \text{hip}\cdot\sen\theta$, \naranja{ad} $= \text{hip}\cdot\cos\theta$, \verde{op} $= \naranja{\text{ad}}\cdot\tan\theta$.`,
        },
        {
          figure: graph({
            x: [-1.6, 8],
            y: [-1.4, 5.8],
            axes: false,
            equalAspect: true,
            segments: [
              { from: [0, 0], to: [6.5, 0], color: 'gris' },
              { from: [6.5, 0], to: [6.5, 4.2], color: 'azul' },
              { from: [0, 0], to: [6.5, 4.2], color: 'verde' },
              { from: [6.5, 4.2], to: [0.2, 4.2], color: 'gris', dashed: true },
            ],
            points: [
              { x: 0, y: 0, color: 'rojo', label: r`\text{suelo}` },
              { x: 6.5, y: 4.2, color: 'rojo', label: r`\text{azotea}` },
            ],
            arcs: [
              { cx: 0, cy: 0, r: 1.5, from: 0, to: Math.atan2(4.2, 6.5), color: 'rojo', label: r`\text{elevación}` },
              { cx: 6.5, cy: 4.2, r: 1.5, from: Math.PI, to: Math.PI + Math.atan2(4.2, 6.5), color: 'rojo', label: r`\text{depresión}` },
            ],
            alt: `Una persona en el suelo mira hacia la azotea de un edificio con un ángulo de elevación medido desde el suelo. Desde la azotea, otra persona mira hacia abajo con un ángulo de depresión medido desde una horizontal punteada; los dos ángulos son iguales.`,
          }),
          caption: r`El ángulo de \rojo{elevación} y el de \rojo{depresión} son iguales: se miden siempre desde la **horizontal**.`,
        },
        {
          figure: table({
            headers: [r`Tengo`, r`Busco`, r`Razón`, r`Despejo`],
            rows: [
              [r`hipotenusa`, r`opuesto`, r`seno`, r`$x = \text{hip}\cdot\sen\theta$`],
              [r`hipotenusa`, r`adyacente`, r`coseno`, r`$x = \text{hip}\cdot\cos\theta$`],
              [r`adyacente`, r`opuesto`, r`tangente`, r`$x = \text{ad}\cdot\tan\theta$`],
              [r`opuesto`, r`hipotenusa`, r`seno`, r`$x = \frac{\text{op}}{\sen\theta}$`],
              [r`adyacente`, r`hipotenusa`, r`coseno`, r`$x = \frac{\text{ad}}{\cos\theta}$`],
              [r`opuesto`, r`adyacente`, r`tangente`, r`$x = \frac{\text{op}}{\tan\theta}$`],
            ],
            alt: `Tabla que indica qué razón trigonométrica usar según el lado que se conoce y el lado que se busca, con la fórmula para despejar la incógnita.`,
          }),
          caption: r`Si la incógnita queda en el **denominador**, se divide; si queda en el numerador, se multiplica.`,
        },
      ],
    },

    auditory: {
      script:
        'Resolver un triángulo rectángulo es encontrar todo lo que falta: lados y ángulos. Y casi siempre se hace igual. Primero, miras desde el ángulo que conoces y nombras los lados: opuesto, adyacente e hipotenusa. ' +
        'Segundo, eliges la razón que usa el lado que tienes y el lado que buscas. Si hay hipotenusa y opuesto, es el seno. Si hay hipotenusa y adyacente, es el coseno. Si hay opuesto y adyacente, es la tangente. ' +
        'Tercero, despejas la incógnita y calculas con la calculadora en modo grados. Y si lo que buscas es el ángulo, usas la función inversa. ' +
        'En los problemas de elevación y depresión, el ángulo siempre se mide desde la horizontal: hacia arriba si miras una azotea, hacia abajo si miras desde ella. Y por geometría, esos dos ángulos son iguales. ' +
        'Al final, revisa si el resultado tiene sentido: la hipotenusa debe ser el lado más largo.',
      mnemonic: 'Dato y lado buscado: ¿qué razón usa justo esos dos? Ángulo buscado: razón inversa. Siempre calculadora en grados.',
      selfTalk: 'Describe en voz alta cómo resolverías esto: un edificio se ve desde treinta metros de distancia con un ángulo de elevación de cuarenta grados. ¿Qué lado conoces, cuál buscas y qué razón eliges?',
    },

    reading: {
      text: r`**Definición.** *Resolver* un triángulo rectángulo $ABC$ (recto en $C$) es determinar las medidas de sus tres lados $a, b, c$ y de sus ángulos $A, B$, a partir de datos suficientes: un ángulo agudo y un lado, o dos lados.

**Herramientas.**

- Razones: $\sen\theta = \frac{\text{op}}{\text{hip}}$, $\cos\theta = \frac{\text{ad}}{\text{hip}}$, $\tan\theta = \frac{\text{op}}{\text{ad}}$.
- Pitágoras: $a^2 + b^2 = c^2$.
- Ángulos agudos: $A + B = 90^\circ$.
- Ángulo desde dos lados: $\theta = \sen^{-1}\frac{\text{op}}{\text{hip}}$, $\theta = \cos^{-1}\frac{\text{ad}}{\text{hip}}$ o $\theta = \tan^{-1}\frac{\text{op}}{\text{ad}}$.

**Procedimiento.**

1. Dibuja y rotula el triángulo con los datos.
2. Desde el ángulo conocido, nombra los lados (opuesto, adyacente, hipotenusa).
3. Elige la razón que relaciona el lado dado con el buscado y despeja.
4. Calcula con la calculadora en modo **grados** y redondea al final.

**Elevación y depresión.** El *ángulo de elevación* de un objeto se mide desde la horizontal hacia arriba, hasta la visual; el *ángulo de depresión* se mide desde la horizontal hacia abajo. Por ser alternos internos entre paralelas, el ángulo de depresión desde un punto alto es igual al ángulo de elevación desde el objeto hasta ese punto.

**Notas.** La hipotenusa es siempre el lado más largo. Si das la altura de los ojos de un observador, esa altura se suma al resultado.`,
      terms: [
        { term: 'Ángulo de elevación', def: r`Ángulo entre la horizontal y la visual hacia un objeto que está más arriba.` },
        { term: 'Ángulo de depresión', def: r`Ángulo entre la horizontal y la visual hacia un objeto que está más abajo.` },
        { term: 'Resolver un triángulo', def: r`Hallar todos sus lados y ángulos desconocidos a partir de los datos.` },
      ],
    },

    kinesthetic: {
      activity: r`Mide una altura sin tocarla. Elige un poste, un árbol o la pared de un edificio. Mide con pasos (o con una cinta) la distancia $d$ hasta la base y, con un inclinómetro (hay aplicaciones gratuitas, o hazlo con un transportador, un hilo y una tuerca), mide el ángulo de elevación $a$ hasta su punta. **Antes de calcular**, estima la altura a ojo. Luego calcula $d\tan a$ y suma la altura de tus ojos. Con la exploración de abajo comprueba cómo cambia la altura al mover $d$ y $a$: ¿qué pasa al duplicar la distancia? ¿y al duplicar el ángulo?`,
      explore: {
        params: [
          { name: 'a', label: r`a \text{ (elevación, grados)}`, min: 10, max: 60, step: 5, value: 35 },
          { name: 'd', label: r`d \text{ (distancia, m)}`, min: 5, max: 40, step: 5, value: 20 },
        ],
        graph: graph({
          x: [-1.5, 7.5],
          y: [-1.2, 11.5],
          axes: false,
          equalAspect: true,
          segments: [
            { from: [0, 0], to: [6, 0], color: 'naranja', label: r`d` },
            { from: [6, 0], to: [6, '6*tan(a*pi/180)'], color: 'verde', label: r`h` },
            { from: [0, 0], to: [6, '6*tan(a*pi/180)'], color: 'azul' },
          ],
          arcs: [{ cx: 0, cy: 0, r: 1.5, from: 0, to: 'a*pi/180', color: 'rojo', label: r`a` }],
          alt: `Triángulo rectángulo con el observador a la izquierda, la distancia horizontal a la base en naranja, la altura en verde y la visual en azul; el ángulo de elevación crece con el deslizador. El dibujo mantiene siempre la misma distancia.`,
        }),
        readouts: [
          { label: r`$\tan a$`, expr: 'tan(a*pi/180)', decimals: 3 },
          { label: r`Altura $h = d\tan a$ (m)`, expr: 'd*tan(a*pi/180)', decimals: 1 },
          { label: r`Visual $= d \div \cos a$ (m)`, expr: 'd/cos(a*pi/180)', decimals: 1 },
        ],
        prompt: r`El dibujo siempre usa la misma escala horizontal; lo que cambia es la altura relativa. Mira cómo $h$ crece con $d$ (proporcionalmente) y con $a$ (cada vez más rápido).`,
      },
    },

    formulas: [
      r`\sen\theta = \frac{\text{op}}{\text{hip}}, \quad \cos\theta = \frac{\text{ad}}{\text{hip}}, \quad \tan\theta = \frac{\text{op}}{\text{ad}}`,
      r`a^2 + b^2 = c^2, \qquad A + B = 90^\circ`,
      r`\theta = \sen^{-1}\frac{\text{op}}{\text{hip}}, \quad \theta = \cos^{-1}\frac{\text{ad}}{\text{hip}}, \quad \theta = \tan^{-1}\frac{\text{op}}{\text{ad}}`,
    ],

    mistakes: [
      {
        wrong: r`$\sen 30 = -0.988$`,
        right: r`$\sen 30^\circ = 0.5$`,
        why: r`La calculadora estaba en modo **radianes**. Antes de calcular con grados, comprueba que la pantalla indique «DEG»; si no, el $30$ se interpreta como $30$ rad.`,
      },
      {
        wrong: r`Con $\tan 35^\circ = \frac{x}{12}$: $x = \frac{12}{\tan 35^\circ}$`,
        right: r`$x = 12\tan 35^\circ$`,
        why: r`Se dividió cuando había que multiplicar. Si la incógnita está en el numerador de la razón, se multiplica por el denominador; si está en el denominador, se divide.`,
      },
      {
        wrong: r`Un ángulo de depresión de $20^\circ$ se mide desde la vertical`,
        right: r`Se mide desde la **horizontal**, hacia abajo`,
        why: r`Tanto la elevación como la depresión se miden desde la horizontal. Si usaras la vertical, obtendrías el ángulo complementario ($70^\circ$) y elegirías mal la razón.`,
      },
    ],

    realWorld: r`Los topógrafos miden alturas de montañas y anchos de ríos con un ángulo y una distancia; los pilotos calculan su ángulo de descenso hacia la pista; y quien instala una antena o una rampa necesita las longitudes que salen de estos mismos triángulos.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'angulo':
        return angulo(rng, level);
      case 'resolver-triangulo':
        return resolverTriangulo(rng, level);
      case 'elevacion':
        return elevacion(rng, level);
      case 'depresion':
        return depresion(rng, level);
      default:
        return lado(rng, level);
    }
  },
});
