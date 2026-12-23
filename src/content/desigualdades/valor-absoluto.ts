/**
 * Desigualdades con valor absoluto: |ax + b| < c y |ax + b| > c (y sus versiones con ≤, ≥),
 * con el valor absoluto aislado a partir de una expresión, como distancias y casos especiales.
 */
import { defineTopic, r, ans, step, fmt, graph, numberline, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  ALL_RELS,
  REL_TEX,
  chain3,
  flipRel,
  ineq,
  isLess,
  isStrict,
  linChain,
  rayFor,
  setEx,
  setLine,
  setTex,
  unionSets,
  undoWord,
  type Piece,
  type Rel,
} from './_desigualdades';

const VARIANTS = ['basica', 'aislar', 'distancia', 'casos-especiales'] as const;
type Variant = (typeof VARIANTS)[number];

/** `\left|ax + b\right|` */
const absTex = (a: number, b: number): string => r`\left|${fmt.linear(a, b)}\right|`;

/* -------------------------------------------------------------------------- */
/*  Núcleo: resolver |ax + b| ⋚ c con c > 0                                    */
/* -------------------------------------------------------------------------- */

interface Basic {
  a: number;
  b: number;
  c: number;
  rel: Rel;
}

function basicParams(rng: Rng, level: Level): Basic {
  const rel = rng.pick(ALL_RELS);
  if (level === 1) return { a: 1, b: rng.intNZ(-8, 8), c: rng.int(1, 7), rel };
  if (level === 2) {
    for (let i = 0; i < 200; i++) {
      const A = rng.int(2, 5);
      const e1 = rng.int(-7, 3);
      const e2 = e1 + 2 * rng.int(1, 4);
      if ((e1 + e2) % 2 !== 0 || e1 + e2 === 0) continue;
      const b0 = (-A * (e1 + e2)) / 2;
      const c = (A * (e2 - e1)) / 2;
      const s = rng.sign();
      return { a: s * A, b: s * b0, c, rel };
    }
  }
  return { a: rng.sign() * rng.int(2, 6), b: rng.intNZ(-9, 9), c: rng.int(1, 10), rel };
}

/** Pasos y conjunto solución de `|ax + b| ⋚ c` (c > 0). */
function absSolve({ a, b, c, rel }: Basic): { steps: SolutionStep[]; set: Piece[] } {
  const u = fmt.linear(a, b);
  const steps: SolutionStep[] = [];

  if (isLess(rel)) {
    const lo = -c - b;
    const hi = c - b;
    const e1 = Frac.of(lo, a);
    const e2 = Frac.of(hi, a);
    const closed = rel === 'le';
    const set: Piece[] = [{ lo: e1.cmp(e2) < 0 ? e1 : e2, hi: e1.cmp(e2) < 0 ? e2 : e1, loC: closed, hiC: closed }];
    steps.push(
      step(
        r`«Menor que $${c}$» significa que lo de adentro está a menos de $${c}$ ${String(c) === '1' ? 'unidad' : 'unidades'} del cero: queda **entre $-${c}$ y $${c}$**. Se plantea una sola cadena.`,
        chain3(String(-c), rel, u, rel, String(c)),
      ),
    );
    steps.push(
      step(
        `${b > 0 ? 'Resta' : 'Suma'} $${Math.abs(b)}$ en las tres partes para dejar $${fmt.coef(a, 'x')}$ solo en el centro.`,
        chain3(String(lo), rel, fmt.coef(a, 'x'), rel, String(hi)),
        { prompt: r`${b > 0 ? 'Resta' : 'Suma'} $${Math.abs(b)}$ en las tres partes de $${chain3(String(-c), rel, u, rel, String(c))}$. ¿Cuánto vale la parte izquierda?`, answer: ans.num(lo) },
      ),
    );
    if (a !== 1) {
      if (a > 0) {
        steps.push(
          step(
            r`Divide las tres partes entre $${a}$ (positivo: los símbolos no cambian).`,
            chain3(fmt.frac(lo, a), rel, 'x', rel, fmt.frac(hi, a)),
          ),
        );
      } else {
        steps.push(
          step(
            r`Divide las tres partes entre $${a}$. Es **negativo**: se invierten los dos símbolos.`,
            chain3(fmt.frac(lo, a), flipRel(rel), 'x', flipRel(rel), fmt.frac(hi, a)),
          ),
        );
        steps.push(
          step(
            r`Escribe la cadena de menor a mayor.`,
            chain3(fmt.frac(hi, a), rel, 'x', rel, fmt.frac(lo, a)),
          ),
        );
      }
    }
    steps.push(
      step(
        r`La solución es el tramo entre los dos extremos; ${closed ? 'se incluyen (corchetes)' : 'no se incluyen (paréntesis)'}.`,
        r`x \in ${setTex(set)}`,
        undefined,
        setLine(set),
      ),
    );
    return { steps, set };
  }

  // «mayor que»: dos desigualdades unidas por «o»
  const relA: Rel = isStrict(rel) ? 'lt' : 'le';
  const s1 = linChain(a, b, relA, -c);
  const s2 = linChain(a, b, rel, c);
  const p1 = [rayFor(s1.rel, s1.x0)];
  const p2 = [rayFor(s2.rel, s2.x0)];
  const set = unionSets(p1, p2);
  const ext = [s1.x0.toNumber(), s2.x0.toNumber()];
  steps.push(
    step(
      r`«Mayor que $${c}$» significa que lo de adentro está **lejos** del cero: a más de $${c}$ ${String(c) === '1' ? 'unidad' : 'unidades'}, ya sea hacia la izquierda o hacia la derecha. Se plantean **dos** desigualdades unidas por «o».`,
      r`${u} ${REL_TEX[relA]} ${-c} \quad \text{o} \quad ${u} ${REL_TEX[rel]} ${c}`,
    ),
  );
  steps.push(
    step(
      r`Resuelve la primera: ${s1.text}.`,
      s1.math,
      { prompt: r`Resuelve $${u} ${REL_TEX[relA]} ${-c}$. ¿Cuál es el extremo de su solución?`, answer: ans.frac(s1.x0) },
      setLine(p1, { extra: ext }),
    ),
  );
  steps.push(step(r`Resuelve la segunda: ${s2.text}.`, s2.math, undefined, setLine(p2, { extra: ext, color: 'rojo' })));
  steps.push(
    step(
      r`Con «o» basta cumplir una de las dos: la solución es la **unión** de las dos semirrectas.`,
      r`x \in ${setTex(set)}`,
      undefined,
      setLine(set, { extra: ext, color: 'verde' }),
    ),
  );
  return { steps, set };
}

const hintsFor = (rel: Rel): string[] => [
  isLess(rel)
    ? r`$|u| < c$ equivale a $-c < u < c$: una sola cadena, con $u$ en el centro.`
    : r`$|u| > c$ equivale a dos desigualdades separadas: $u < -c$ **o** $u > c$.`,
  r`Cuando $x$ quede despejada, recuerda que dividir entre un número negativo invierte el sentido.`,
];

/* -------------------------------------------------------------------------- */
/*  Variante 1: |ax + b| ⋚ c                                                   */
/* -------------------------------------------------------------------------- */

function basica(rng: Rng, level: Level): Problem {
  const P = basicParams(rng, level);
  const { steps, set } = absSolve(P);
  return {
    variant: 'basica',
    statement: r`Resuelve $${ineq(absTex(P.a, P.b), P.rel, String(P.c))}$ y escribe la solución en notación de intervalos.`,
    answer: ans.interval(setEx(set)),
    seconds: level === 1 ? 60 : level === 2 ? 100 : 130,
    hints: hintsFor(P.rel),
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: aislar el valor absoluto primero                               */
/* -------------------------------------------------------------------------- */

function aislar(rng: Rng, level: Level): Problem {
  const P = basicParams(rng, level === 3 ? 2 : level);
  const p = level === 3 ? rng.pick([-5, -4, -3, -2, -1, 2, 3, 4, 5]) : rng.int(2, 5);
  const q = rng.intNZ(-8, 8);
  const r0 = p * P.c + q;
  // p|u| + q ⋚ r0  ⇔  |u| ⋚' c  (el sentido se invierte si p < 0)
  const rel = p > 0 ? P.rel : flipRel(P.rel);
  const body = r`\left|${fmt.linear(P.a, P.b)}\right|`;
  const lhs = fmt.terms([[p, body], [q, '']]);

  const iso = absSolve(P);
  const pre: SolutionStep[] = [
    step(
      r`Primero hay que dejar el valor absoluto **solo** en un lado: ${undoWord(q)} $${Math.abs(q)}$ en ambos lados.`,
      ineq(fmt.coef(p, body), rel, String(r0 - q)),
      { prompt: r`Para dejar solo el valor absoluto en $${ineq(lhs, rel, String(r0))}$, ${undoWord(q)} $${Math.abs(q)}$ en ambos lados. ¿Cuánto vale el lado derecho?`, answer: ans.num(r0 - q) },
    ),
    step(
      p > 0
        ? r`Divide ambos lados entre $${p}$ (positivo: el sentido no cambia).`
        : r`Divide ambos lados entre $${p}$. Es **negativo**: el sentido se invierte, $${REL_TEX[rel]}$ pasa a ser $${REL_TEX[P.rel]}$.`,
      ineq(body, P.rel, String(P.c)),
    ),
  ];

  return {
    variant: 'aislar',
    statement: r`Resuelve $${ineq(lhs, rel, String(r0))}$ y escribe la solución en notación de intervalos.`,
    answer: ans.interval(setEx(iso.set)),
    seconds: level === 1 ? 90 : level === 2 ? 120 : 160,
    hints: [
      r`Antes de plantear la cadena o las dos desigualdades, deja el valor absoluto solo: quita lo que suma o resta y lo que lo multiplica.`,
      ...(p < 0 ? [r`Al dividir entre un número negativo cambia el sentido de la desigualdad, incluso antes de abrir el valor absoluto.`] : hintsFor(P.rel).slice(0, 1)),
    ],
    solution: [...pre, ...iso.steps],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: distancias en la recta                                         */
/* -------------------------------------------------------------------------- */

function distancia(rng: Rng, level: Level): Problem {
  const rel = rng.pick(ALL_RELS);
  const half = level === 3;
  const a2 = level === 1 ? rng.intNZ(-6, 6) * 2 : half ? rng.intNZ(-13, 13) : rng.intNZ(-9, 9) * 2;
  const r2 = half ? rng.int(1, 9) : rng.int(1, 6) * 2;
  const A = Frac.of(a2, 2);
  const R = Frac.of(r2, 2);
  const dec = (f: Frac): string => fmt.num(f.toNumber());
  const unit = R.equals(1) ? 'unidad' : 'unidades';
  const phrase =
    rel === 'lt'
      ? r`están a menos de $${dec(R)}$ ${unit} de $${dec(A)}$`
      : rel === 'le'
        ? r`están a $${dec(R)}$ ${unit} o menos de $${dec(A)}$`
        : rel === 'gt'
          ? r`están a más de $${dec(R)}$ ${unit} de $${dec(A)}$`
          : r`están a $${dec(R)}$ ${unit} o más de $${dec(A)}$`;

  const inner = fmt.linear(1, A.neg().toNumber());
  const absInner = r`\left|${inner}\right|`;
  const lo = A.sub(R);
  const hi = A.add(R);
  let set: Piece[];
  if (isLess(rel)) {
    set = [{ lo, hi, loC: rel === 'le', hiC: rel === 'le' }];
  } else {
    const c = rel === 'ge';
    set = [
      { lo: '-inf', hi: lo, loC: false, hiC: c },
      { lo: hi, hi: 'inf', loC: c, hiC: false },
    ];
  }
  const sym = REL_TEX[rel];
  const steps: SolutionStep[] = [
    step(
      r`La distancia entre $x$ y $${dec(A)}$ en la recta numérica es el valor absoluto de su diferencia.`,
      A.sign() < 0 ? r`\left|x - ${fmt.paren(A.toNumber())}\right| = ${absInner}` : absInner,
    ),
    step(r`Traduce la condición con esa distancia.`, ineq(absInner, rel, dec(R))),
  ];
  if (isLess(rel)) {
    steps.push(
      step(
        r`Sin valor absoluto: lo de adentro queda entre $-${dec(R)}$ y $${dec(R)}$.`,
        chain3(`-${dec(R)}`, rel, inner, rel, dec(R)),
      ),
      step(
        `${A.sign() > 0 ? 'Suma' : 'Resta'} $${dec(A.abs())}$ en las tres partes para despejar $x$.`,
        chain3(dec(lo), rel, 'x', rel, dec(hi)),
        { prompt: r`¿Cuál es el extremo izquierdo?`, answer: ans.num(lo.toNumber()) },
      ),
    );
  } else {
    const relA: Rel = isStrict(rel) ? 'lt' : 'le';
    steps.push(
      step(
        r`Sin valor absoluto: lo de adentro queda a la izquierda de $-${dec(R)}$ **o** a la derecha de $${dec(R)}$.`,
        r`${inner} ${REL_TEX[relA]} -${dec(R)} \quad \text{o} \quad ${inner} ${sym} ${dec(R)}`,
      ),
      step(
        `${A.sign() > 0 ? 'Suma' : 'Resta'} $${dec(A.abs())}$ en ambos lados de cada desigualdad.`,
        r`x ${REL_TEX[relA]} ${dec(lo)} \quad \text{o} \quad x ${sym} ${dec(hi)}`,
        { prompt: r`¿Cuál es el extremo de la desigualdad de la izquierda?`, answer: ans.num(lo.toNumber()) },
      ),
    );
  }
  steps.push(
    step(
      isLess(rel)
        ? r`Escribe el tramo en notación de intervalos.`
        : r`Escribe la unión de los dos tramos en notación de intervalos.`,
      r`x \in ${setTex(set, true)}`,
      undefined,
      setLine(set, { decimal: true, extra: [A.toNumber()] }),
    ),
  );

  return {
    variant: 'distancia',
    statement: r`Escribe en notación de intervalos el conjunto de todos los números reales $x$ que ${phrase}.`,
    answer: ans.interval(setEx(set)),
    answerLatex: setTex(set, true),
    seconds: level === 1 ? 70 : 100,
    hints: [
      r`«Distancia entre $x$ y $a$» se escribe $|x - a|$. Empieza por plantear la desigualdad con valor absoluto.`,
      isLess(rel)
        ? r`«Menos que» (o «o menos») pide estar cerca de $${dec(A)}$: una cadena $-r < x - a < r$.`
        : r`«Más que» (o «o más») pide estar lejos de $${dec(A)}$: dos desigualdades unidas por «o».`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: casos especiales (lado derecho negativo o cero)                */
/* -------------------------------------------------------------------------- */

function casos(rng: Rng, level: Level): Problem {
  const a = level === 1 ? 1 : rng.sign() * rng.int(1, 4);
  const type = level === 1 ? rng.pick(['neg', 'neg', 'zero']) : rng.pick(['neg', 'zero', 'zero']);
  let b: number;
  let rhs: number;
  let rel: Rel = rng.pick(ALL_RELS);
  let x0 = 0;
  if (type === 'neg') {
    b = rng.intNZ(-8, 8);
    rhs = -rng.int(1, 9);
  } else {
    x0 = rng.intNZ(-6, 6);
    b = -a * x0;
    rhs = 0;
  }
  if (level === 1 && type === 'zero') rel = rng.pick<Rel>(['le', 'lt', 'ge', 'gt']);
  const u = fmt.linear(a, b);
  const expr = absTex(a, b);

  let set: Piece[];
  const steps: SolutionStep[] = [];
  if (rhs < 0) {
    const never = isLess(rel);
    set = never ? [] : [{ lo: '-inf', hi: 'inf', loC: false, hiC: false }];
    steps.push(
      step(r`Un valor absoluto es una distancia, así que **nunca es negativo**: $|u| \ge 0$ para todo $x$.`, r`${expr} \ge 0 > ${rhs}`),
      step(
        never
          ? r`Ninguna distancia puede ser menor${rel === 'le' ? ' o igual' : ''} que $${rhs}$, que es negativo. No hay solución.`
          : r`Toda distancia es mayor${rel === 'ge' ? ' o igual' : ''} que $${rhs}$, que es negativo. Se cumple para **todos** los números reales.`,
        r`x \in ${setTex(set)}`,
        undefined,
        setLine(set),
      ),
    );
  } else {
    const root = Frac.of(x0);
    const rootOnly: Piece[] = [{ lo: root, hi: root, loC: true, hiC: true }];
    steps.push(
      step(
        r`El valor absoluto vale $0$ solo cuando lo de adentro es $0$; en cualquier otro caso es positivo. Busca ese valor de $x$.`,
        r`${u} = 0 \;\Rightarrow\; x = ${x0}`,
        { prompt: r`¿Para qué valor de $x$ se anula $${u}$?`, answer: ans.num(x0) },
      ),
    );
    if (rel === 'lt') set = [];
    else if (rel === 'le') set = rootOnly;
    else if (rel === 'ge') set = [{ lo: '-inf', hi: 'inf', loC: false, hiC: false }];
    else
      set = [
        { lo: '-inf', hi: root, loC: false, hiC: false },
        { lo: root, hi: 'inf', loC: false, hiC: false },
      ];
    const why =
      rel === 'lt'
        ? r`«Menor que $0$» es imposible: el valor absoluto nunca es negativo. No hay solución.`
        : rel === 'le'
          ? r`«Menor o igual que $0$» solo se cumple cuando vale exactamente $0$: la solución es el único número $${x0}$.`
          : rel === 'ge'
            ? r`«Mayor o igual que $0$» siempre se cumple: toda distancia es mayor o igual que cero.`
            : r`«Mayor que $0$» se cumple siempre, **excepto** donde el valor absoluto vale $0$, o sea en $x = ${x0}$.`;
    steps.push(step(why, r`x \in ${setTex(set)}`, undefined, setLine(set, { extra: [x0] })));
  }

  return {
    variant: 'casos-especiales',
    statement: r`Resuelve $${ineq(expr, rel, String(rhs))}$ y escribe la solución en notación de intervalos. Si no hay solución, escribe «vacio»; si son todos los reales, escribe «R».`,
    answer: ans.interval(setEx(set)),
    seconds: 60,
    hints: [
      r`Piensa en lo que significa un valor absoluto: una distancia. ¿Puede ser negativa? ¿Cuándo vale cero?`,
      rhs === 0
        ? r`Averigua en qué punto lo de adentro vale $0$: es el único lugar donde el valor absoluto es cero.`
        : r`Compara: el valor absoluto es siempre $\ge 0$ y el otro lado es negativo.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'desigualdades/valor-absoluto',

  lesson: {
    intro: r`El valor absoluto $|u|$ es la **distancia** de $u$ al cero. Por eso $|u| < c$ pide estar cerca (a menos de $c$ unidades) y $|u| > c$ pide estar lejos (a más de $c$ unidades). Lo «cerca» es un solo tramo y lo «lejos» son dos, así que cada caso se resuelve distinto: una cadena en un caso y dos desigualdades unidas por «o» en el otro.`,

    visual: {
      text: r`Piensa en $|x - 2|$ como la distancia de $x$ al punto \naranja{2}. En la primera recta, $|x - 2| < 3$ resalta en \azul{azul} todos los números a menos de $3$ unidades del \naranja{2}: un solo tramo, de $-1$ a $5$.

$$|x - 2| < 3 \;\Longleftrightarrow\; \azul{-3 < x - 2 < 3} \;\Longleftrightarrow\; \azul{-1 < x < 5}$$

En la segunda recta, $|x - 2| \ge 3$ resalta en \rojo{rojo} los números a $3$ o más unidades del \naranja{2}: quedan **dos** tramos, uno a cada lado, y por eso la solución es una unión. En la tabla se resume la traducción de cada caso.`,
      figures: [
        {
          figure: numberline({
            range: [-4, 8],
            intervals: [{ from: -1, to: 5, color: 'azul' }],
            points: [
              { x: 2, color: 'naranja', label: r`2` },
              { x: -1, open: true, color: 'azul', label: r`-1` },
              { x: 5, open: true, color: 'azul', label: r`5` },
            ],
            alt: `Recta numérica con el punto dos marcado en naranja y un tramo azul entre menos uno y cinco, ambos extremos sin incluir. Representa los números a menos de tres unidades del dos.`,
          }),
          caption: r`$|x - 2| < 3$: los números a menos de $3$ unidades del \naranja{2}. Solución: \azul{$(-1, 5)$}.`,
        },
        {
          figure: numberline({
            range: [-4, 8],
            intervals: [
              { from: '-inf', to: -1, toClosed: true, color: 'rojo' },
              { from: 5, to: 'inf', fromClosed: true, color: 'rojo' },
            ],
            points: [
              { x: 2, color: 'naranja', label: r`2` },
              { x: -1, color: 'rojo', label: r`-1` },
              { x: 5, color: 'rojo', label: r`5` },
            ],
            alt: `Recta numérica con el punto dos marcado en naranja y dos tramos rojos: uno desde menos infinito hasta menos uno y otro desde cinco hasta infinito, con los extremos incluidos. Representa los números a tres o más unidades del dos.`,
          }),
          caption: r`$|x - 2| \ge 3$: los números a $3$ o más unidades del \naranja{2}. Solución: \rojo{$(-\infty, -1] \cup [5, \infty)$}.`,
        },
        {
          figure: table({
            headers: [r`Desigualdad (con $c > 0$)`, r`Se convierte en`, r`Solución`],
            rows: [
              [r`$|u| < c$`, r`$-c < u < c$ (una cadena)`, r`un solo tramo`],
              [r`$|u| \le c$`, r`$-c \le u \le c$`, r`un tramo con extremos incluidos`],
              [r`$|u| > c$`, r`$u < -c$ **o** $u > c$`, r`dos semirrectas`],
              [r`$|u| \ge c$`, r`$u \le -c$ **o** $u \ge c$`, r`dos semirrectas con extremos incluidos`],
            ],
            alt: `Tabla de cuatro filas. Menor que c da una cadena entre menos c y c; mayor que c da dos desigualdades unidas por o.`,
          }),
          caption: r`Menor: **cerca**, una cadena. Mayor: **lejos**, dos desigualdades con «o».`,
        },
      ],
    },

    auditory: {
      script:
        'El valor absoluto de un número es su distancia al cero, y una distancia nunca es negativa. Con esa idea, las desigualdades con valor absoluto se vuelven historias de cerca y lejos. ' +
        'Si dices que el valor absoluto de equis menos dos es menor que tres, estás diciendo que equis está a menos de tres pasos del número dos. Eso es un solo tramo: todo lo que queda entre menos uno y cinco, sin tocar los extremos. ' +
        'Si dices que es mayor que tres, equis está lejos del dos, a más de tres pasos. Y estar lejos se puede hacer por dos lados: a la izquierda de menos uno, o a la derecha de cinco. Son dos tramos. ' +
        'Para resolver, primero deja el valor absoluto solo en un lado. Después, si es menor que, escribes una sola cadena. Si es mayor que, escribes dos desigualdades unidas por la palabra o. ' +
        'Y recuerda: si el otro lado es negativo, piensa en la distancia. Ninguna distancia es menor que un negativo, y toda distancia es mayor que un negativo.',
      mnemonic: 'Menor, cerca: una cadena. Mayor, lejos: dos caminos con o.',
      selfTalk: 'Con tus palabras: ¿por qué el valor absoluto de equis menos dos menor que tres da un solo tramo, y mayor que tres da dos tramos?',
    },

    reading: {
      text: r`**Definición.** El valor absoluto de $u$ es su distancia al cero: $|u| = u$ si $u \ge 0$ y $|u| = -u$ si $u < 0$. Así, $|x - a|$ es la distancia entre $x$ y $a$.

**Equivalencias.** Para $c > 0$:

- $|u| < c \iff -c < u < c$ y $|u| \le c \iff -c \le u \le c$.
- $|u| > c \iff u < -c$ **o** $u > c$ y $|u| \ge c \iff u \le -c$ **o** $u \ge c$.

**Procedimiento** para $|ax + b| < c$ o $|ax + b| > c$.

1. Aísla el valor absoluto (resta lo que suma, divide entre lo que multiplica; si divides entre un negativo, invierte el sentido).
2. Revisa el número $c$ del otro lado (ver notas).
3. Plantea la cadena $-c < ax + b < c$ (caso «menor») o las dos desigualdades $ax + b < -c$ **o** $ax + b > c$ (caso «mayor»).
4. Resuelve para $x$ (al dividir entre un negativo, invierte los símbolos y ordena de menor a mayor).
5. Escribe el resultado como un intervalo (caso «menor») o como una unión de dos semirrectas (caso «mayor»).

**Notas.**

- Si $c < 0$: $|u| < c$ y $|u| \le c$ no tienen solución, y $|u| > c$ y $|u| \ge c$ se cumplen para todo $x$ (todo $\R$).
- Si $c = 0$: $|u| \le 0$ solo se cumple donde $u = 0$; $|u| < 0$ nunca; $|u| \ge 0$ siempre; $|u| > 0$ siempre excepto donde $u = 0$.
- $|x - a| < r$ equivale a $a - r < x < a + r$: el intervalo de centro $a$ y radio $r$.`,
      terms: [
        { term: 'Valor absoluto', def: r`Distancia de un número al cero; nunca es negativo.` },
        { term: 'Intervalo de centro $a$ y radio $r$', def: r`El conjunto $|x - a| < r$, es decir $(a - r,\ a + r)$.` },
        { term: 'Unión', def: r`Conjunto de números que están en al menos uno de los conjuntos; se escribe con $\cup$ y es lo que expresa «o».` },
      ],
    },

    kinesthetic: {
      activity: r`En una recta numérica dibujada a mano, marca el $2$. Marca varios números que estén a menos de $3$ unidades de él y otros que estén a más de $3$. ¿Qué forma tiene cada grupo: un tramo o dos? Escribe cada caso con valor absoluto. Luego usa la exploración: la V azul es $y = |x - h|$ y la recta roja es $y = r$. Los números que cumplen $|x - h| < r$ son aquellos donde la V queda **debajo** de la recta roja (el tramo verde). Predice y comprueba: ¿qué le pasa al tramo si subes $r$? ¿Y si mueves $h$? Después busca dónde la V queda **encima** de la recta roja: ¿cuántos tramos son?`,
      explore: {
        params: [
          { name: 'h', label: 'h', min: -4, max: 4, step: 1, value: 2 },
          { name: 'r', label: 'r', min: 1, max: 5, step: 0.5, value: 3 },
        ],
        graph: graph({
          x: [-10, 10],
          y: [-1, 7],
          fns: [
            { expr: 'abs(x-h)', color: 'azul' },
            { expr: 'r', color: 'rojo' },
          ],
          segments: [{ from: ['h-r', 0], to: ['h+r', 0], color: 'verde' }],
          points: [
            { x: 'h', y: 0, color: 'naranja', label: r`h` },
            { x: 'h-r', y: 0, color: 'verde', open: true, label: r`h - r` },
            { x: 'h+r', y: 0, color: 'verde', open: true, label: r`h + r` },
          ],
          alt: `Una V azul con vértice en h sobre el eje horizontal y una recta horizontal roja a altura r. El tramo verde del eje horizontal, entre h menos r y h más r, marca donde la V queda debajo de la recta roja.`,
        }),
        readouts: [
          { label: r`Extremo izquierdo $h - r$`, expr: 'h-r', decimals: 1 },
          { label: r`Extremo derecho $h + r$`, expr: 'h+r', decimals: 1 },
        ],
        prompt: r`El tramo \verde{verde} es la solución de $|x - h| < r$: son los números a menos de $r$ unidades de \naranja{$h$}. Mueve $h$ y $r$ y observa qué cambia: ¿el centro, el ancho o ambos?`,
      },
    },

    formulas: [
      r`|u| < c \iff -c < u < c`,
      r`|u| > c \iff u < -c \ \text{ o } \ u > c`,
      r`|x - a| < r \iff a - r < x < a + r`,
      r`|u| \ge 0 \ \text{ para todo } u`,
    ],

    mistakes: [
      {
        wrong: r`$|x - 2| > 3 \;\Rightarrow\; -3 < x - 2 < 3$`,
        right: r`$|x - 2| > 3 \;\Rightarrow\; x - 2 < -3 \ \text{o} \ x - 2 > 3$`,
        why: r`La cadena es solo para «menor que» (cerca). «Mayor que» significa lejos del cero, que puede ser por la izquierda o por la derecha: dos desigualdades separadas por «o».`,
      },
      {
        wrong: r`$|x + 1| + 3 < 7 \;\Rightarrow\; -7 < x + 1 + 3 < 7$`,
        right: r`$|x + 1| < 4 \;\Rightarrow\; -4 < x + 1 < 4$`,
        why: r`Antes de quitar el valor absoluto hay que aislarlo: primero se resta $3$ en ambos lados y queda $|x + 1| < 4$. El $3$ no está dentro del valor absoluto.`,
      },
      {
        wrong: r`$|x| \ge 3 \;\Rightarrow\; (-\infty, -3) \cup (3, \infty)$`,
        right: r`$|x| \ge 3 \;\Rightarrow\; (-\infty, -3] \cup [3, \infty)$`,
        why: r`Con $\ge$ o $\le$ los extremos sí son solución (la distancia puede ser exactamente $3$), así que llevan corchete. Los paréntesis son para $<$ y $>$.`,
      },
    ],

    realWorld: r`Las tolerancias de fabricación son desigualdades con valor absoluto: una pieza de $50\ \text{mm}$ con tolerancia de $0.2\ \text{mm}$ cumple $|L - 50| \le 0.2$. También describen márgenes de error en mediciones y encuestas.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const pool: Variant[] =
      level === 1
        ? ['basica', 'basica', 'basica', 'distancia', 'aislar', 'casos-especiales']
        : ['basica', 'basica', 'aislar', 'aislar', 'distancia', 'casos-especiales'];
    const v = (variant as Variant | undefined) ?? rng.pick(pool);
    switch (v) {
      case 'aislar':
        return aislar(rng, level);
      case 'distancia':
        return distancia(rng, level);
      case 'casos-especiales':
        return casos(rng, level);
      default:
        return basica(rng, level);
    }
  },
});
