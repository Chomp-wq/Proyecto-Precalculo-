/**
 * Unión e intersección de intervalos: calcularlas, expresarlas en notación de intervalos,
 * traducir condiciones con «y» / «o» y reconocer su gráfica en la recta numérica.
 */
import { defineTopic, r, ans, step, fmt } from '@/content/kit';
import type { ChoiceOption, Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  fr,
  intersect,
  ineqTex,
  ivEx,
  ivTex,
  setEx,
  setLine,
  setTex,
  setWords,
  unite,
  type Iv,
} from './_reales-b';

const VARIANTS = ['interseccion', 'union', 'y-o', 'elegir-grafica'] as const;
type Variant = (typeof VARIANTS)[number];
type Scenario = 'solape' | 'anidado' | 'disjunto' | 'toque';

const RANGE: [number, number] = [-10, 10];

/* -------------------------------------------------------------------------- */
/*  Generación de pares de intervalos                                          */
/* -------------------------------------------------------------------------- */

function makePair(rng: Rng, level: Level, scenarios: Scenario[]): { A: Iv; B: Iv; scenario: Scenario } {
  const scenario = rng.pick(scenarios);
  const halves = level === 3 && rng.bool(0.35);
  const scale = halves ? 2 : 1;
  const raw = scenario === 'toque' ? rng.distinctInts(3, -9, 9) : rng.distinctInts(4, -9, 9);
  const v = raw.sort((a, b) => a - b).map((n) => n / scale);

  // Cada intervalo se describe por sus extremos; el primero es el de más a la izquierda.
  let a: [number, number];
  let b: [number, number];
  if (scenario === 'solape') {
    a = [v[0]!, v[2]!];
    b = [v[1]!, v[3]!];
  } else if (scenario === 'anidado') {
    a = [v[0]!, v[3]!];
    b = [v[1]!, v[2]!];
  } else if (scenario === 'disjunto') {
    a = [v[0]!, v[1]!];
    b = [v[2]!, v[3]!];
  } else {
    a = [v[0]!, v[1]!];
    b = [v[1]!, v[2]!];
  }

  // Extremos infinitos (niveles 2 y 3): solo en los extremos más externos.
  const pInf = level === 1 ? 0 : level === 2 ? 0.25 : 0.45;
  const lowInf = rng.bool(pInf);
  let highInf = rng.bool(pInf);
  if (scenario === 'anidado' && lowInf && highInf) highInf = false;
  if (lowInf) a[0] = -Infinity;
  if (highInf) (scenario === 'anidado' ? a : b)[1] = Infinity;

  const mk = (e: [number, number]): Iv => ({
    lo: e[0],
    hi: e[1],
    lc: e[0] !== -Infinity && rng.bool(),
    hc: e[1] !== Infinity && rng.bool(),
  });
  const A = mk(a);
  const B = mk(b);
  return rng.bool() ? { A, B, scenario } : { A: B, B: A, scenario };
}

const interScenarios = (level: Level): Scenario[] =>
  level === 1 ? ['solape', 'anidado'] : level === 2 ? ['solape', 'solape', 'anidado', 'disjunto'] : ['solape', 'anidado', 'disjunto', 'toque', 'toque'];

const unionScenarios = (level: Level): Scenario[] =>
  level === 1 ? ['solape', 'disjunto', 'anidado'] : level === 2 ? ['solape', 'anidado', 'disjunto', 'disjunto'] : ['solape', 'anidado', 'disjunto', 'toque', 'toque'];

/* -------------------------------------------------------------------------- */
/*  Solución paso a paso                                                       */
/* -------------------------------------------------------------------------- */

const num = (v: number): string => fmt.num(fr(v));
const finite = (v: number): boolean => Number.isFinite(v);
const ask = (prompt: string, v: number) => ({ prompt, answer: ans.num(fr(v).toNumber()) });

/** Paso 1: pasar cada intervalo a desigualdad. */
function translateStep(A: Iv, B: Iv): SolutionStep {
  const ia = ineqTex(A) || r`x \in \R`;
  const ib = ineqTex(B) || r`x \in \R`;
  return step(
    r`Lee cada intervalo como una desigualdad para saber qué números incluye: el corchete incluye el extremo y el paréntesis no.`,
    r`A:\ ${ia} \qquad B:\ ${ib}`,
  );
}

function intersectionSteps(A: Iv, B: Iv, res: Iv | null): SolutionStep[] {
  const lo = Math.max(A.lo, B.lo);
  const hi = Math.min(A.hi, B.hi);
  const out: SolutionStep[] = [translateStep(A, B)];

  out.push(
    step(
      finite(lo)
        ? r`La intersección son los números que están en $A$ **y** en $B$ a la vez. Su extremo izquierdo es el **mayor** de los dos extremos izquierdos, porque hay que estar ya dentro de los dos.`
        : r`La intersección son los números que están en $A$ **y** en $B$ a la vez. Ninguno de los dos tiene extremo izquierdo (se extienden sin fin hacia la izquierda), así que la intersección tampoco lo tiene.`,
      finite(lo)
        ? finite(A.lo) && finite(B.lo)
          ? r`\max(${num(A.lo)},\, ${num(B.lo)}) = ${num(lo)}`
          : r`\text{extremo izquierdo} = ${num(lo)}`
        : undefined,
      finite(lo) ? ask(r`¿Cuál es el mayor de los dos extremos izquierdos?`, lo) : undefined,
    ),
  );
  out.push(
    step(
      finite(hi)
        ? r`Su extremo derecho es el **menor** de los dos extremos derechos, porque hay que seguir dentro de los dos.`
        : r`Tampoco hay extremo derecho: los dos intervalos se extienden sin fin hacia la derecha.`,
      finite(hi)
        ? finite(A.hi) && finite(B.hi)
          ? r`\min(${num(A.hi)},\, ${num(B.hi)}) = ${num(hi)}`
          : r`\text{extremo derecho} = ${num(hi)}`
        : undefined,
      finite(hi) ? ask(r`¿Cuál es el menor de los dos extremos derechos?`, hi) : undefined,
    ),
  );

  if (lo > hi) {
    out.push(
      step(
        r`El extremo izquierdo ($${num(lo)}$) quedó a la derecha del derecho ($${num(hi)}$): los intervalos no se encuentran y no hay ningún número en común.`,
        r`A \cap B = \varnothing`,
      ),
    );
  } else if (lo === hi) {
    out.push(
      step(
        res
          ? r`Los dos extremos coinciden en $${num(lo)}$ y ambos intervalos lo incluyen, así que ese único número está en la intersección.`
          : r`Los dos extremos coinciden en $${num(lo)}$, pero al menos uno de los intervalos no lo incluye (paréntesis), así que ese número no está en los dos: no queda nada.`,
        r`A \cap B = ${setTex(res ? [res] : [])}`,
      ),
    );
  } else if (res) {
    const from = !finite(lo) ? '' : A.lo === B.lo ? 'el izquierdo es de los dos' : `el izquierdo es de $${A.lo > B.lo ? 'A' : 'B'}$`;
    const to = !finite(hi) ? '' : A.hi === B.hi ? 'el derecho es de los dos' : `el derecho es de $${A.hi < B.hi ? 'A' : 'B'}$`;
    const where = [from, to].filter(Boolean).join(' y ');
    out.push(
      step(
        r`Decide corchete o paréntesis en cada extremo: se incluye solo si ese número pertenece a los dos intervalos${where ? ` (${where})` : ''}. Escribe el resultado.`,
        r`A \cap B = ${ivTex(res)}`,
        undefined,
        setLine([res], RANGE, 'verde', `Recta numérica con la intersección: ${setWords([res])}.`),
      ),
    );
  }
  return out;
}

function unionSteps(A: Iv, B: Iv, res: Iv[]): SolutionStep[] {
  const one = res.length === 1;
  const out: SolutionStep[] = [translateStep(A, B)];

  out.push(
    step(
      r`La unión son los números que están en $A$ **o** en $B$. Antes de escribirla, mira si los dos intervalos se pueden fundir en uno: lo hacen si se traslapan o si se tocan en un extremo que al menos uno de los dos incluye.`,
      undefined,
      { prompt: r`¿Los dos intervalos se traslapan o se tocan en un extremo incluido?`, answer: ans.trueFalse(one) },
    ),
  );

  if (one) {
    const piece = res[0]!;
    const askV = finite(piece.lo) ? ask(r`¿Cuál es el menor de los dos extremos izquierdos?`, piece.lo) : finite(piece.hi) ? ask(r`¿Cuál es el mayor de los dos extremos derechos?`, piece.hi) : undefined;
    out.push(
      step(
        r`Como forman un solo trozo, el extremo izquierdo es el **menor** de los izquierdos y el derecho es el **mayor** de los derechos. Cada extremo lleva corchete si algún intervalo que llega hasta ahí lo incluye.`,
        piece.lo === -Infinity || piece.hi === Infinity
          ? r`A \cup B = ${ivTex(piece)}`
          : r`\min(${num(A.lo)},\, ${num(B.lo)}) = ${num(piece.lo)}, \qquad \max(${num(A.hi)},\, ${num(B.hi)}) = ${num(piece.hi)}`,
        askV,
      ),
    );
    out.push(
      step(
        r`Escribe la unión como un solo intervalo.`,
        r`A \cup B = ${ivTex(piece)}`,
        undefined,
        setLine(res, RANGE, 'morado', `Recta numérica con la unión: ${setWords(res)}.`),
      ),
    );
  } else {
    const [P, Q] = res as [Iv, Iv];
    const gapTouch = P.hi === Q.lo;
    out.push(
      step(
        gapTouch
          ? r`Los intervalos se tocan en $${num(P.hi)}$, pero ninguno incluye ese número: queda un hueco en ese punto y no se pueden fundir.`
          : r`Entre los dos intervalos queda un espacio vacío, así que no se pueden fundir en uno solo.`,
      ),
    );
    out.push(
      step(
        r`La unión se escribe con el símbolo $\cup$, de izquierda a derecha.`,
        r`A \cup B = ${setTex(res)}`,
        undefined,
        setLine(res, RANGE, 'morado', `Recta numérica con la unión: ${setWords(res)}.`),
      ),
    );
  }
  return out;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: intersección                                                   */
/* -------------------------------------------------------------------------- */

function interseccion(rng: Rng, level: Level): Problem {
  const { A, B } = makePair(rng, level, interScenarios(level));
  const res = intersect(A, B);
  const note = level >= 2 ? r` Si no tienen ningún número en común, escribe vacio.` : '';
  return {
    variant: 'interseccion',
    statement: r`Sean $A = ${ivTex(A)}$ y $B = ${ivTex(B)}$. Calcula $A \cap B$ y escríbela en notación de intervalos.${note}`,
    answer: ans.interval(setEx(res ? [res] : [])),
    answerLatex: setTex(res ? [res] : []),
    seconds: level === 1 ? 45 : 70,
    hints: [
      r`Dibuja los dos intervalos en la recta numérica, uno encima del otro. La intersección es la parte que cubren los dos a la vez.`,
      r`El extremo izquierdo es el mayor de los dos izquierdos y el derecho es el menor de los dos derechos. Un extremo lleva corchete solo si pertenece a los dos intervalos.`,
    ],
    solution: intersectionSteps(A, B, res),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: unión                                                          */
/* -------------------------------------------------------------------------- */

function union(rng: Rng, level: Level): Problem {
  const { A, B } = makePair(rng, level, unionScenarios(level));
  const res = unite(A, B);
  const note = level === 3 ? r` Si resulta toda la recta, escribe R.` : '';
  return {
    variant: 'union',
    statement: r`Sean $A = ${ivTex(A)}$ y $B = ${ivTex(B)}$. Calcula $A \cup B$ y escríbela en notación de intervalos.${note}`,
    answer: ans.interval(setEx(res)),
    answerLatex: setTex(res),
    seconds: level === 1 ? 45 : 70,
    hints: [
      r`Dibuja los dos intervalos en la recta numérica. La unión es todo lo que cubre alguno de los dos.`,
      res.length === 1
        ? r`Mira si los intervalos se encuentran: si es así, se funden en uno solo, que empieza en el menor de los extremos izquierdos y termina en el mayor de los derechos.`
        : r`Mira si los intervalos se encuentran. Si queda un hueco entre ellos, la unión tiene dos trozos y se escribe con $\cup$.`,
    ],
    solution: unionSteps(A, B, res),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: condiciones con «y» / «o»                                      */
/* -------------------------------------------------------------------------- */

interface Cond {
  iv: Iv;
  tex: string;
}

function ray(side: 'lt' | 'le' | 'gt' | 'ge', c: number): Cond {
  switch (side) {
    case 'lt':
      return { iv: { lo: -Infinity, hi: c, lc: false, hc: false }, tex: `x < ${c}` };
    case 'le':
      return { iv: { lo: -Infinity, hi: c, lc: false, hc: true }, tex: `x \\le ${c}` };
    case 'gt':
      return { iv: { lo: c, hi: Infinity, lc: false, hc: false }, tex: `x > ${c}` };
    default:
      return { iv: { lo: c, hi: Infinity, lc: true, hc: false }, tex: `x \\ge ${c}` };
  }
}

function yO(rng: Rng, level: Level): Problem {
  const SIDES = ['lt', 'le', 'gt', 'ge'] as const;
  let c1: Cond = ray('lt', 0);
  let c2: Cond = ray('gt', 1);
  let andOp = true;
  let res: Iv[] = [];
  for (let i = 0; i < 300; i++) {
    andOp = level === 1 ? true : rng.bool();
    let s1 = rng.pick(SIDES);
    let s2 = rng.pick(SIDES);
    if (level === 1 && rng.bool(0.7)) {
      // Una cota inferior y una superior (la intersección es un intervalo acotado).
      s1 = rng.pick(['gt', 'ge'] as const);
      s2 = rng.pick(['lt', 'le'] as const);
    }
    const a = rng.int(-8, 8);
    let b = rng.int(-8, 8);
    if (level === 3 && rng.bool(0.3)) b = a;
    if (a === b && level < 3) continue;
    if (level === 1 && s1[0] === 'g' && s2[0] === 'l' && a >= b) continue;
    c1 = ray(s1, a);
    c2 = ray(s2, b);
    if (c1.tex === c2.tex) continue;
    if (andOp) {
      const x = intersect(c1.iv, c2.iv);
      res = x ? [x] : [];
      if (level < 3 && res.length === 0) continue;
    } else {
      res = unite(c1.iv, c2.iv);
      if (level < 3 && res.length === 1 && res[0]!.lo === -Infinity && res[0]!.hi === Infinity) continue;
    }
    break;
  }
  if (rng.bool()) [c1, c2] = [c2, c1];
  const A = c1.iv;
  const B = c2.iv;
  const word = andOp ? 'y' : 'o';
  const ask1 = (c: Cond) => ({ prompt: r`¿Qué intervalo representa $${c.tex}$?`, answer: ans.interval(ivEx(c.iv)) });
  const note = level === 3 ? r` Si ningún número cumple, escribe vacio; si los cumplen todos, escribe R.` : '';

  const body = andOp ? intersectionSteps(A, B, res[0] ?? null) : unionSteps(A, B, res);
  const solution: SolutionStep[] = [
    step(
      r`Traduce cada condición a un intervalo (llama $A$ al de la primera y $B$ al de la segunda). Una desigualdad estricta no incluye el extremo y una con «igual» sí.`,
      r`${c1.tex} \;\to\; A = ${ivTex(A)} \qquad ${c2.tex} \;\to\; B = ${ivTex(B)}`,
      ask1(c1),
    ),
    step(
      andOp
        ? r`La palabra **y** pide cumplir las dos condiciones a la vez: es la **intersección** $A \cap B$.`
        : r`La palabra **o** pide cumplir al menos una de las condiciones: es la **unión** $A \cup B$.`,
    ),
    ...body.slice(1),
  ];

  return {
    variant: 'y-o',
    statement: andOp
      ? r`Escribe en notación de intervalos todos los números $x$ que cumplen las dos condiciones a la vez: $${c1.tex}$ **y** $${c2.tex}$.${note}`
      : r`Escribe en notación de intervalos todos los números $x$ que cumplen al menos una de las condiciones: $${c1.tex}$ **o** $${c2.tex}$.${note}`,
    answer: ans.interval(setEx(res)),
    answerLatex: setTex(res),
    seconds: 75,
    hints: [
      r`Primero pasa cada desigualdad a un intervalo y dibújalos en la recta numérica. «${word}» ${andOp ? 'pide lo que tienen en común' : 'pide todo lo que cubre alguno de los dos'}.`,
      andOp
        ? r`Mira dónde se encuentran los dos intervalos: esa zona es la respuesta.`
        : r`Júntalos: si se encuentran forman un solo intervalo; si no, la respuesta tiene dos trozos.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: elegir la gráfica                                              */
/* -------------------------------------------------------------------------- */

const key = (pieces: Iv[]): string => setEx(pieces);

function elegirGrafica(rng: Rng, level: Level): Problem {
  for (let attempt = 0; attempt < 200; attempt++) {
    const isInter = rng.bool();
    const { A, B } = makePair(rng, level, isInter ? interScenarios(level).filter((s) => s !== 'disjunto' && s !== 'toque') : unionScenarios(level));
    const iv = intersect(A, B);
    const correct: Iv[] = isInter ? (iv ? [iv] : []) : unite(A, B);
    const other: Iv[] = isInter ? unite(A, B) : iv ? [iv] : [];
    if (correct.length === 0 || correct.some((p) => p.lo === p.hi)) continue;

    // Candidatos a distractor: otra operación, A, B y cambios de corchete en un extremo.
    const flips: Iv[][] = [];
    correct.forEach((p, idx) => {
      if (finite(p.lo)) flips.push(correct.map((q, j) => (j === idx ? { ...q, lc: !q.lc } : q)));
      if (finite(p.hi)) flips.push(correct.map((q, j) => (j === idx ? { ...q, hc: !q.hc } : q)));
    });
    const pool: Iv[][] = [other, ...rng.shuffle([[A], [B], ...flips])];
    const seen = new Set<string>([key(correct)]);
    const picked: Iv[][] = [];
    for (const cand of pool) {
      if (cand.length === 0) continue;
      const k = key(cand);
      if (seen.has(k)) continue;
      seen.add(k);
      picked.push(cand);
      if (picked.length === 3) break;
    }
    if (picked.length < 3) continue;

    const COLOR = 'azul';
    const fig = (pieces: Iv[]): ChoiceOption => ({
      figure: setLine(pieces, RANGE, COLOR, `Recta numérica con ${setWords(pieces)}.`),
    });
    const op = isInter ? r`A \cap B` : r`A \cup B`;
    return {
      variant: 'elegir-grafica',
      statement: r`Sean $A = ${ivTex(A)}$ y $B = ${ivTex(B)}$. ¿Cuál de las gráficas representa $${op}$?`,
      answer: ans.choice([fig(correct), ...picked.map(fig)], 0),
      seconds: 60,
      hints: [
        r`Calcula primero $${op}$ con los extremos, sin mirar las gráficas, y después busca la que coincide: extremos y también círculos llenos (corchete) o vacíos (paréntesis).`,
        isInter
          ? r`La intersección es solo la parte que cubren los dos intervalos a la vez.`
          : r`La unión es todo lo que cubre alguno de los dos intervalos.`,
      ],
      solution: isInter ? intersectionSteps(A, B, iv) : unionSteps(A, B, correct),
    };
  }
  throw new Error('elegir-grafica: no se pudo generar un ejercicio válido');
}

/* -------------------------------------------------------------------------- */
/*  Lección                                                                    */
/* -------------------------------------------------------------------------- */

const A0: Iv = { lo: -2, hi: 3, lc: true, hc: true };
const B0: Iv = { lo: 1, hi: 6, lc: false, hc: true };

export default defineTopic({
  id: 'reales/union-interseccion',

  lesson: {
    intro: r`Dos intervalos se pueden combinar de dos maneras. La **unión** junta todos los números que están en uno, en el otro o en ambos. La **intersección** conserva solo los números que están en los dos a la vez. Con la recta numérica se ve de inmediato, y es la herramienta que usarás para resolver desigualdades con «y» y con «o».`,

    visual: {
      text: r`Mira los dos intervalos de ejemplo: $A = [-2, 3]$ en \azul{azul} y $B = (1, 6]$ en \rojo{rojo}. Primero se dibujan por separado; después se combinan.

La \verde{intersección} es la zona donde se encuentran los dos colores: empieza en el mayor de los extremos izquierdos y termina en el menor de los derechos, así que $A \cap B = \verde{(1, 3]}$. El $1$ lleva paréntesis porque $B$ no lo incluye; el $3$ lleva corchete porque está en los dos.

La \morado{unión} es todo lo que quedó pintado de cualquier color: $A \cup B = \morado{[-2, 6]}$. En la última figura los intervalos no se encuentran: queda un hueco y la unión se escribe en dos trozos.`,
      figures: [
        {
          figure: setLine([A0], [-6, 8], 'azul', 'Recta numérica con el intervalo azul desde menos 2 hasta 3, ambos extremos incluidos.'),
          caption: r`$A = [-2, 3]$ (azul): círculos llenos en los dos extremos.`,
        },
        {
          figure: setLine([B0], [-6, 8], 'rojo', 'Recta numérica con el intervalo rojo desde 1 sin incluir hasta 6 incluido.'),
          caption: r`$B = (1, 6]$ (rojo): círculo vacío en el $1$ y lleno en el $6$.`,
        },
        {
          figure: setLine([{ lo: 1, hi: 3, lc: false, hc: true }], [-6, 8], 'verde', 'Recta numérica con la intersección en verde: desde 1 sin incluir hasta 3 incluido.'),
          caption: r`\verde{Intersección}: lo que cubren los dos a la vez, $A \cap B = (1, 3]$.`,
        },
        {
          figure: setLine([{ lo: -2, hi: 6, lc: true, hc: true }], [-6, 8], 'morado', 'Recta numérica con la unión en morado: desde menos 2 hasta 6, ambos incluidos.'),
          caption: r`\morado{Unión}: todo lo que cubre alguno, $A \cup B = [-2, 6]$.`,
        },
        {
          figure: setLine(
            [
              { lo: -5, hi: -2, lc: false, hc: false },
              { lo: 1, hi: 4, lc: true, hc: false },
            ],
            [-6, 6],
            'morado',
            'Recta numérica con dos trozos morados separados: uno de menos 5 a menos 2, sin incluir los extremos, y otro de 1 incluido a 4 sin incluir.',
          ),
          caption: r`Si hay un hueco, la unión tiene dos trozos: $(-5, -2) \cup [1, 4)$. Su intersección sería vacía.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en dos grupos de amigos. Unir los grupos es juntar a todos los que están en uno, en el otro o en los dos. Intersectarlos es quedarte solo con quienes están en los dos grupos a la vez. ' +
        'Con intervalos pasa lo mismo, pero sobre la recta numérica. Pinta el primer intervalo de azul y el segundo de rojo. La unión es todo lo que quedó pintado, de cualquier color. La intersección es solo donde se mezclan los dos colores. ' +
        'Para la intersección, el extremo izquierdo es el más grande de los dos extremos izquierdos, y el derecho es el más pequeño de los dos derechos. Si el izquierdo cae más a la derecha que el derecho, no hay nada en común: el conjunto vacío. ' +
        'Cuidado con los extremos: un corchete se conserva solo si ese número está en los dos intervalos. ' +
        'Para la unión, si los intervalos se encuentran, se funden en uno solo. Si queda un hueco entre ellos, la respuesta tiene dos trozos.',
      mnemonic: 'La «y» pide lo que está en los dos: intersección. La «o» pide lo que está en alguno: unión.',
      selfTalk: '¿Por qué dos intervalos separados tienen una intersección vacía, pero su unión sí tiene números?',
    },

    reading: {
      text: r`**Definición.** Sean $A$ y $B$ dos conjuntos de números reales.

$$A \cap B = \{x \mid x \in A \ \text{y}\ x \in B\}, \qquad A \cup B = \{x \mid x \in A \ \text{o}\ x \in B\}.$$

La primera es la **intersección** y la segunda es la **unión**. En español, «y» corresponde a la intersección y «o» (inclusiva) a la unión.

**Procedimiento para la intersección.**

1. Escribe cada intervalo como desigualdad o dibújalo en la recta numérica.
2. El extremo izquierdo es el **mayor** de los dos extremos izquierdos; el derecho es el **menor** de los dos extremos derechos.
3. Si el izquierdo es mayor que el derecho, $A \cap B = \varnothing$. Si coinciden, queda el punto $\{c\}$ solo cuando los dos intervalos lo incluyen.
4. Un extremo lleva corchete únicamente si pertenece a $A$ y a $B$.

**Procedimiento para la unión.**

1. Revisa si los intervalos se traslapan o se tocan en un extremo que al menos uno incluye.
2. Si es así, la unión es un solo intervalo: del **menor** extremo izquierdo al **mayor** extremo derecho. Cada extremo lleva corchete si algún intervalo que llega hasta él lo incluye.
3. Si no, la unión son dos trozos, escritos de izquierda a derecha y separados por $\cup$.

**Notas.**

- El infinito nunca lleva corchete: $[3, \infty]$ es incorrecto; lo correcto es $[3, \infty)$.
- $(1, 3) \cup (3, 5)$ **no** es $(1, 5)$: el $3$ no pertenece a ninguno de los dos.
- Si un intervalo contiene al otro, la intersección es el más chico y la unión es el más grande.
- Siempre se cumple $A \cap B \subseteq A \cup B$.`,
      terms: [
        { term: 'Unión', def: r`$A \cup B$: números que están en $A$, en $B$ o en ambos.` },
        { term: 'Intersección', def: r`$A \cap B$: números que están en $A$ y en $B$ a la vez.` },
        { term: 'Conjunto vacío', def: r`$\varnothing$: conjunto sin ningún elemento; es el resultado cuando dos conjuntos no tienen nada en común.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve los deslizadores $a$, $b$, $c$ y $d$: el intervalo \azul{$A = [a, b]$} está arriba, el \rojo{$B = [c, d]$} debajo, y más abajo aparecen su \verde{intersección} y su \morado{unión}. Antes de mover, **predice** qué pasará. Luego busca: 1) una posición donde $B$ esté totalmente dentro de $A$: ¿cómo son entonces la intersección y la unión?; 2) una donde $A$ y $B$ casi no se encimen (cada uno con su extremo interior en 2 y en 3): ¿qué le pasa a la intersección?; 3) una donde la unión sea más larga que cada intervalo. Después, con lápiz y papel, dibuja $A = (-3, -1)$ y $B = [2, 5]$: ¿qué pasa ahora con la intersección y con la unión?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -8, max: 2, step: 1, value: -5 },
          { name: 'b', label: 'b', min: 3, max: 8, step: 1, value: 4 },
          { name: 'c', label: 'c', min: -8, max: 2, step: 1, value: -2 },
          { name: 'd', label: 'd', min: 3, max: 8, step: 1, value: 7 },
        ],
        graph: {
          type: 'graph',
          x: [-11, 10],
          y: [-1, 4.6],
          axes: false,
          grid: false,
          segments: [
            { from: [-10, 0], to: [10, 0], color: 'gris' },
            { from: ['a', 3.5], to: ['b', 3.5], color: 'azul' },
            { from: ['c', 2.5], to: ['d', 2.5], color: 'rojo' },
            { from: ['(a + c + abs(a - c))/2', 1.5], to: ['(b + d - abs(b - d))/2', 1.5], color: 'verde' },
            { from: ['(a + c - abs(a - c))/2', 0.5], to: ['(b + d + abs(b - d))/2', 0.5], color: 'morado' },
          ],
          points: [
            { x: 'a', y: 3.5, color: 'azul' },
            { x: 'b', y: 3.5, color: 'azul' },
            { x: 'c', y: 2.5, color: 'rojo' },
            { x: 'd', y: 2.5, color: 'rojo' },
            { x: '(a + c + abs(a - c))/2', y: 1.5, color: 'verde' },
            { x: '(b + d - abs(b - d))/2', y: 1.5, color: 'verde' },
            { x: '(a + c - abs(a - c))/2', y: 0.5, color: 'morado' },
            { x: '(b + d + abs(b - d))/2', y: 0.5, color: 'morado' },
          ],
          labels: [
            { x: -10.2, y: 3.5, text: r`A`, color: 'azul' },
            { x: -10.2, y: 2.5, text: r`B`, color: 'rojo' },
            { x: -10.2, y: 1.5, text: r`\cap`, color: 'verde' },
            { x: -10.2, y: 0.5, text: r`\cup`, color: 'morado' },
            { x: -8, y: -0.6, text: r`-8` },
            { x: -4, y: -0.6, text: r`-4` },
            { x: 0, y: -0.6, text: r`0` },
            { x: 4, y: -0.6, text: r`4` },
            { x: 8, y: -0.6, text: r`8` },
          ],
          alt: 'Cuatro segmentos horizontales uno debajo de otro sobre una recta numérica: el intervalo azul A, el intervalo rojo B, en verde la parte que comparten y en morado todo lo que cubren juntos.',
        },
        readouts: [
          { label: r`Intersección: extremo izquierdo`, expr: '(a + c + abs(a - c))/2', decimals: 0 },
          { label: r`Intersección: extremo derecho`, expr: '(b + d - abs(b - d))/2', decimals: 0 },
          { label: r`Unión: extremo izquierdo`, expr: '(a + c - abs(a - c))/2', decimals: 0 },
          { label: r`Unión: extremo derecho`, expr: '(b + d + abs(b - d))/2', decimals: 0 },
        ],
        prompt: r`La \verde{intersección} usa el **mayor** de los extremos izquierdos y el **menor** de los derechos; la \morado{unión}, el **menor** de los izquierdos y el **mayor** de los derechos.`,
      },
    },

    formulas: [
      r`A \cap B = \{x \mid x \in A \ \text{y}\ x \in B\}`,
      r`A \cup B = \{x \mid x \in A \ \text{o}\ x \in B\}`,
      r`[a, b] \cap [c, d] = [\max(a, c),\, \min(b, d)] \quad \text{si } \max(a, c) \le \min(b, d)`,
    ],

    mistakes: [
      {
        wrong: r`$(1, 3) \cup (3, 5) = (1, 5)$`,
        right: r`$(1, 3) \cup (3, 5)$ no se puede escribir como un solo intervalo`,
        why: r`El $3$ no está en ninguno de los dos intervalos, así que queda un hueco. Para fundir dos intervalos que se tocan, al menos uno debe incluir el extremo común.`,
      },
      {
        wrong: r`$[1, 5] \cap [3, 8] = [1, 8]$`,
        right: r`$[1, 5] \cap [3, 8] = [3, 5]$`,
        why: r`Eso es lo que da la unión. La intersección usa el **mayor** de los extremos izquierdos y el **menor** de los derechos: solo vale lo que está en los dos.`,
      },
      {
        wrong: r`$(-\infty, 2] \cap [5, \infty) = [5, 2]$`,
        right: r`$(-\infty, 2] \cap [5, \infty) = \varnothing$`,
        why: r`Un intervalo siempre va del menor al mayor. Si el extremo izquierdo resulta mayor que el derecho, los intervalos no se encuentran y no hay números en común.`,
      },
    ],

    realWorld: r`Cada vez que filtras con «y» o con «o» usas esta idea: una tarifa para personas mayores de 11 años **y** menores de 18 es una intersección de condiciones, y «lunes **o** martes» es una unión.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'union':
        return union(rng, level);
      case 'y-o':
        return yO(rng, level);
      case 'elegir-grafica':
        return elegirGrafica(rng, level);
      default:
        return interseccion(rng, level);
    }
  },
});
