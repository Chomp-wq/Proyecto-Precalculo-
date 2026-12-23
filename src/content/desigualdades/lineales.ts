/**
 * Desigualdades lineales y compuestas: resolver ax + b ⋚ cx + d, desigualdades dobles
 * c < ax + b ≤ d y compuestas con «y» / «o», y escribir la solución como intervalo.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, gcd } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  ALL_RELS,
  REL_TEX,
  flipRel,
  ineq,
  intersectSets,
  numWord,
  isAllReals,
  isLess,
  rayFor,
  setEx,
  setLine,
  setTex,
  solveLinear,
  unionSets,
  type Piece,
  type Rel,
} from './_desigualdades';

const VARIANTS = ['una-desigualdad', 'doble', 'compuesta', 'leer-recta'] as const;
type Variant = (typeof VARIANTS)[number];

const ARROW = r` \;\Rightarrow\; `;

/** «Resta 3» / «Suma 3» según el signo del término que se quiere eliminar. */
const undo = (v: Frac | number): string => (Frac.from(v).sign() > 0 ? 'Resta' : 'Suma');

/* -------------------------------------------------------------------------- */
/*  Variante 1: una desigualdad lineal                                         */
/* -------------------------------------------------------------------------- */

function unaDesigualdad(rng: Rng, level: Level): Problem {
  const rel = rng.pick(ALL_RELS);
  type Form = 'simple' | 'ambos' | 'parentesis' | 'fracciones';
  const form: Form = level === 1 ? 'simple' : level === 2 ? rng.pick<Form>(['simple', 'ambos', 'ambos']) : rng.pick<Form>(['parentesis', 'fracciones']);

  // Lados tal como se muestran en el enunciado.
  let lhs0 = '';
  let rhs0 = '';
  // Forma ya simplificada: a x + b ⋚ c x + d (enteros).
  let a = 0;
  let b = 0;
  let c = 0;
  let d = 0;
  let pre: { text: string } | null = null;

  if (form === 'simple') {
    a = level === 1 ? rng.int(2, 5) : rng.sign() * rng.int(2, 6);
    b = rng.intNZ(-9, 9);
    const x0 = rng.intNZ(-6, 6);
    d = a * x0 + b;
    lhs0 = fmt.linear(a, b);
    rhs0 = fmt.num(d);
  } else if (form === 'ambos') {
    let k = 0;
    for (let i = 0; i < 100; i++) {
      c = rng.intNZ(-5, 5);
      k = rng.sign() * rng.int(2, 5);
      a = c + k;
      if (a !== 0) break;
    }
    b = rng.intNZ(-9, 9);
    const x0 = rng.intNZ(-6, 6);
    d = b + k * x0;
    lhs0 = fmt.linear(a, b);
    rhs0 = fmt.linear(c, d);
  } else if (form === 'parentesis') {
    let q = 1;
    let p = 2;
    for (let i = 0; i < 300; i++) {
      p = rng.sign() * rng.int(2, 5);
      q = rng.intNZ(-6, 6);
      c = rng.intNZ(-4, 4);
      d = rng.int(-12, 12);
      const k = p - c;
      if (k === 0) continue;
      const x0 = Frac.of(d - p * q, k);
      if (x0.isZero() || x0.d > 4) continue;
      break;
    }
    a = p;
    b = p * q;
    lhs0 = fmt.coef(p, `(${fmt.linear(1, q)})`);
    rhs0 = fmt.linear(c, d);
    pre = { text: r`Distribuye $${p}$ en el paréntesis para quitarlo.` };
  } else {
    // fracciones: (p/m) x + B ⋚ (c/m) x + D, se multiplica por m
    let m = 2;
    let p = 1;
    let B = 1;
    let D = 0;
    let cc = 0;
    for (let i = 0; i < 400; i++) {
      m = rng.pick([2, 3, 4, 5]);
      p = rng.intNZ(-7, 7);
      cc = rng.bool(0.6) ? rng.intNZ(-7, 7) : 0;
      B = rng.intNZ(-6, 6);
      D = rng.int(-8, 8);
      if (gcd(Math.abs(p), m) !== 1 || (cc !== 0 && gcd(Math.abs(cc), m) !== 1) || p === cc) continue;
      const x0 = Frac.of(m * (D - B), p - cc);
      if (x0.isZero() || x0.d > 3) continue;
      break;
    }
    a = p;
    b = m * B;
    c = cc;
    d = m * D;
    lhs0 = fmt.linear(Frac.of(p, m), B);
    rhs0 = fmt.terms([[Frac.of(cc, m), 'x'], [D, '']]);
    pre = {
      text: r`Los denominadores son todos $${m}$: multiplica **ambos lados** por $${m}$ (positivo, así que el sentido no cambia) para quitarlos.`,
    };
  }

  const L1 = fmt.linear(a, b);
  const R1 = fmt.linear(c, d);
  const k = a - c;
  const sol = solveLinear(k, b, rel, d);
  const set = [rayFor(sol.rel, sol.x0)];

  const steps = [];
  if (pre) steps.push(step(pre.text, ineq(L1, rel, R1)));
  if (c !== 0) {
    steps.push(
      step(
        r`Reúne los términos con $x$ a la izquierda: ${undo(c).toLowerCase()} $${fmt.coef(Math.abs(c), 'x')}$ en ambos lados.`,
        ineq(fmt.linear(k, b), rel, fmt.num(d)),
      ),
    );
  }
  if (b !== 0) {
    steps.push(
      step(
        r`Pasa el término constante a la derecha: ${undo(b).toLowerCase()} $${Math.abs(b)}$ en ambos lados.`,
        ineq(fmt.coef(k, 'x'), rel, fmt.num(sol.rhs)),
        { prompt: r`Si en $${ineq(fmt.linear(k, b), rel, fmt.num(d))}$ pasas el término constante a la derecha, ¿cuánto vale el lado derecho?`, answer: ans.num(sol.rhs.toNumber()) },
      ),
    );
  }
  if (k !== 1) {
    steps.push(
      step(
        k > 0
          ? r`Divide ambos lados entre $${k}$. Es positivo, así que el sentido de la desigualdad no cambia.`
          : r`Divide ambos lados entre $${k}$. Es **negativo**, así que el sentido se invierte: $${REL_TEX[rel]}$ pasa a ser $${REL_TEX[sol.rel]}$.`,
        ineq('x', sol.rel, fmt.num(sol.x0)),
      ),
    );
  }
  const closed = sol.rel === 'le' || sol.rel === 'ge';
  steps.push(
    step(
      r`Escribe la solución como intervalo: el extremo $${fmt.num(sol.x0)}$ ${closed ? 'se incluye (corchete)' : 'no se incluye (paréntesis)'} y el lado del infinito siempre lleva paréntesis.`,
      r`x \in ${setTex(set)}`,
      undefined,
      setLine(set),
    ),
  );

  return {
    variant: 'una-desigualdad',
    statement: r`Resuelve la desigualdad $${ineq(lhs0, rel, rhs0)}$ y escribe la solución en notación de intervalos.`,
    answer: ans.interval(setEx(set)),
    seconds: level === 1 ? 50 : level === 2 ? 90 : 130,
    hints: [
      c !== 0
        ? r`Reúne los términos con $x$ en un lado y los números en el otro, como en una ecuación.`
        : r`Despeja $x$ como en una ecuación: primero lo que suma o resta, después lo que multiplica o divide.`,
      k < 0
        ? r`Al final vas a dividir entre un número negativo: ¿qué le pasa entonces al símbolo de la desigualdad?`
        : r`Recuerda: $<$ y $>$ dejan el extremo fuera (paréntesis); $\le$ y $\ge$ lo incluyen (corchete).`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: desigualdad doble                                              */
/* -------------------------------------------------------------------------- */

function doble(rng: Rng, level: Level): Problem {
  let a = 1;
  let b = 0;
  let m = 1;
  let lo = 0;
  let hi = 0;
  const r1: Rel = rng.pick<Rel>(['lt', 'le']);
  const r2: Rel = rng.pick<Rel>(['lt', 'le']);

  for (let i = 0; i < 500; i++) {
    if (level === 3) {
      m = rng.pick([2, 3, 4]);
      a = rng.sign() * rng.int(1, 5);
      b = rng.intNZ(-8, 8);
      lo = rng.int(-8, 6);
      hi = lo + rng.int(2, 8);
      const e1 = Frac.of(m * lo - b, a);
      const e2 = Frac.of(m * hi - b, a);
      if (e1.d > 3 || e2.d > 3) continue;
      if (e1.equals(e2)) continue;
      break;
    }
    m = 1;
    a = level === 1 ? rng.int(1, 3) : rng.sign() * rng.int(2, 5);
    b = rng.intNZ(-9, 9);
    const L = rng.int(-7, 5);
    const R = L + rng.int(2, 7);
    lo = a > 0 ? a * L + b : a * R + b;
    hi = a > 0 ? a * R + b : a * L + b;
    break;
  }

  const expr = m === 1 ? fmt.linear(a, b) : r`\frac{${fmt.linear(a, b)}}{${m}}`;
  const chain = (x: string, y: string, z: string, ra: Rel, rb: Rel) => `${x} ${REL_TEX[ra]} ${y} ${REL_TEX[rb]} ${z}`;
  const statement = chain(String(lo), expr, String(hi), r1, r2);

  const u1 = m * lo - b;
  const u2 = m * hi - b;
  const e1 = Frac.of(u1, a);
  const e2 = Frac.of(u2, a);
  const piece: Piece =
    a > 0
      ? { lo: e1, hi: e2, loC: r1 === 'le', hiC: r2 === 'le' }
      : { lo: e2, hi: e1, loC: r2 === 'le', hiC: r1 === 'le' };
  const set = [piece];

  const steps = [];
  steps.push(
    step(
      r`Es una desigualdad doble: la expresión con $x$ está en el centro. Lo que hagas a un lado se lo haces a los **tres** a la vez, hasta dejar $x$ sola en medio.`,
    ),
  );
  if (m > 1) {
    steps.push(
      step(
        r`Multiplica las tres partes por $${m}$ (positivo, los símbolos no cambian) para quitar el denominador.`,
        chain(String(m * lo), fmt.linear(a, b), String(m * hi), r1, r2),
      ),
    );
  }
  if (b !== 0) {
    steps.push(
      step(
        r`${undo(b)} $${Math.abs(b)}$ en las tres partes.`,
        chain(String(u1), fmt.coef(a, 'x'), String(u2), r1, r2),
        { prompt: r`${undo(b)} $${Math.abs(b)}$ en las tres partes de $${chain(String(u1 + b), fmt.linear(a, b), String(u2 + b), r1, r2)}$. ¿Cuánto vale la parte izquierda?`, answer: ans.num(u1) },
      ),
    );
  }
  if (a !== 1) {
    if (a > 0) {
      steps.push(
        step(
          r`Divide las tres partes entre $${a}$. Es positivo: los símbolos no cambian.`,
          chain(fmt.frac(u1, a), 'x', fmt.frac(u2, a), r1, r2),
        ),
      );
    } else {
      steps.push(
        step(
          r`Divide las tres partes entre $${a}$. Es **negativo**: los dos símbolos se invierten.`,
          chain(fmt.frac(u1, a), 'x', fmt.frac(u2, a), flipRel(r1), flipRel(r2)),
        ),
      );
      steps.push(
        step(
          r`Reescribe la cadena de menor a mayor (léela de derecha a izquierda): el número menor va a la izquierda.`,
          chain(fmt.frac(u2, a), 'x', fmt.frac(u1, a), r2, r1),
        ),
      );
    }
  }
  steps.push(
    step(
      r`Los extremos son los números de los lados; se incluyen solo donde el símbolo es $\le$.`,
      r`x \in ${setTex(set)}`,
      undefined,
      setLine(set),
    ),
  );

  return {
    variant: 'doble',
    statement: r`Resuelve la desigualdad doble $${statement}$ y escribe la solución en notación de intervalos.`,
    answer: ans.interval(setEx(set)),
    seconds: level === 1 ? 60 : level === 2 ? 100 : 140,
    hints: [
      r`Opera en las tres partes a la vez, hasta que $x$ quede sola en el centro.`,
      a < 0
        ? r`Al dividir entre un número negativo se invierten los dos símbolos; al final ordena los números de menor a mayor.`
        : r`Cuando $x$ quede sola en el centro, los números de los lados son los extremos del intervalo.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: desigualdades compuestas con «y» / «o»                         */
/* -------------------------------------------------------------------------- */

interface Simple {
  a: number;
  b: number;
  d: number;
  rel: Rel;
  x0: Frac;
  relx: Rel;
}

function makeSimple(rng: Rng, level: Level): Simple {
  for (let i = 0; i < 300; i++) {
    const a = level === 1 ? rng.int(1, 3) : rng.sign() * (level === 2 ? rng.int(1, 4) : rng.int(2, 5));
    const b = rng.intNZ(-8, 8);
    let d: number;
    let x0: Frac;
    if (level < 3) {
      const t = rng.intNZ(-6, 6);
      d = a * t + b;
      x0 = Frac.of(t);
    } else {
      d = rng.int(-9, 9);
      x0 = Frac.of(d - b, a);
      if (x0.d > 3 || x0.isZero()) continue;
    }
    const relx = rng.pick(ALL_RELS);
    return { a, b, d, rel: a > 0 ? relx : flipRel(relx), x0, relx };
  }
  return { a: 2, b: 1, d: 5, rel: 'lt', x0: Frac.of(2), relx: 'lt' };
}

const simpleTex = (s: Simple): string => ineq(fmt.linear(s.a, s.b), s.rel, String(s.d));

function simpleChain(s: Simple): { math: string; text: string } {
  const rhs = s.d - s.b;
  const parts = [simpleTex(s)];
  if (s.b !== 0) parts.push(ineq(fmt.coef(s.a, 'x'), s.rel, String(rhs)));
  if (s.a !== 1) parts.push(ineq('x', s.relx, fmt.num(s.x0)));
  const bits: string[] = [];
  if (s.b !== 0) bits.push(`${undo(s.b).toLowerCase()} $${Math.abs(s.b)}$`);
  if (s.a !== 1) {
    bits.push(
      s.a > 0
        ? r`divide entre $${s.a}$`
        : r`divide entre $${s.a}$ e **invierte el sentido** (es negativo)`,
    );
  }
  return { math: parts.join(ARROW), text: bits.join(' y luego ') };
}

function compuesta(rng: Rng, level: Level): Problem {
  const wantDegenerate = level === 3 && rng.bool(0.35);
  let s1 = makeSimple(rng, level);
  let s2 = makeSimple(rng, level);
  let conn: 'y' | 'o' = 'y';
  let res: Piece[] = [];
  for (let i = 0; i < 400; i++) {
    s1 = makeSimple(rng, level);
    s2 = makeSimple(rng, level);
    conn = rng.bool() ? 'y' : 'o';
    const p1 = [rayFor(s1.relx, s1.x0)];
    const p2 = [rayFor(s2.relx, s2.x0)];
    res = conn === 'y' ? intersectSets(p1, p2) : unionSets(p1, p2);
    const degenerate = res.length === 0 || isAllReals(res);
    if (s1.x0.equals(s2.x0)) continue;
    if (degenerate !== wantDegenerate) continue;
    if (level === 1 && isLess(s1.relx) === isLess(s2.relx)) continue;
    break;
  }
  const p1 = [rayFor(s1.relx, s1.x0)];
  const p2 = [rayFor(s2.relx, s2.x0)];
  const ext = [s1.x0.toNumber(), s2.x0.toNumber()];
  const c1 = simpleChain(s1);
  const c2 = simpleChain(s2);
  const isAnd = conn === 'y';

  const fmtNote = level === 3 ? ' Si no hay solución escribe «vacio»; si son todos los reales, escribe «R».' : '';
  const statement = isAnd
    ? r`Encuentra los valores de $x$ que cumplen $${simpleTex(s1)}$ **y** también $${simpleTex(s2)}$. Escribe la solución en notación de intervalos.${fmtNote}`
    : r`Encuentra los valores de $x$ que cumplen $${simpleTex(s1)}$ **o** $${simpleTex(s2)}$ (basta con que se cumpla una de las dos). Escribe la solución en notación de intervalos.${fmtNote}`;

  const combine = isAnd
    ? r`${setTex(p1)} \cap ${setTex(p2)} = ${setTex(res)}`
    : r`${setTex(p1)} \cup ${setTex(p2)} = ${setTex(res)}`;
  const verdict =
    res.length === 0
      ? ' Los dos conjuntos no tienen ningún número en común, así que la solución es el conjunto vacío.'
      : isAllReals(res)
        ? ' Los dos tramos juntos cubren toda la recta.'
        : '';

  return {
    variant: 'compuesta',
    statement,
    answer: ans.interval(setEx(res)),
    seconds: level === 1 ? 80 : level === 2 ? 110 : 150,
    hints: [
      r`Resuelve cada desigualdad por separado y dibuja las dos soluciones en la misma recta numérica.`,
      isAnd
        ? r`«**y**» pide los números que están en las dos soluciones a la vez: la intersección.`
        : r`«**o**» pide los números que están en al menos una de las dos soluciones: la unión.`,
    ],
    solution: [
      step(
        r`Resuelve la primera desigualdad: ${c1.text}.`,
        c1.math,
        { prompt: r`¿Cuál es el extremo de la solución de la primera desigualdad?`, answer: ans.frac(s1.x0) },
        setLine(p1, { extra: ext }),
      ),
      step(
        r`Resuelve la segunda desigualdad: ${c2.text}.`,
        c2.math,
        undefined,
        setLine(p2, { extra: ext, color: 'rojo' }),
      ),
      step(
        isAnd
          ? r`Con «**y**» se piden los números que cumplen las dos a la vez: la **intersección** de las dos soluciones.${verdict}`
          : r`Con «**o**» basta con cumplir una de las dos: la **unión** de las dos soluciones.${verdict}`,
        combine,
        undefined,
        setLine(res, { extra: ext, color: 'verde' }),
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: leer la solución en la recta numérica                          */
/* -------------------------------------------------------------------------- */

function leerRecta(rng: Rng, level: Level): Problem {
  let set: Piece[];
  const half = (k: number) => Frac.of(k, 2);
  if (level === 1) {
    set = [rayFor(rng.pick(ALL_RELS), Frac.of(rng.intNZ(-6, 6)))];
  } else if (level === 2) {
    if (rng.bool(0.3)) {
      set = [rayFor(rng.pick(ALL_RELS), Frac.of(rng.intNZ(-6, 6)))];
    } else {
      const lo = rng.int(-7, 4);
      const hi = lo + rng.int(2, 7);
      set = [{ lo: Frac.of(lo), hi: Frac.of(hi), loC: rng.bool(), hiC: rng.bool() }];
    }
  } else if (rng.bool()) {
    const p = rng.int(-6, 2);
    const q = p + rng.int(2, 6);
    set = [
      { lo: '-inf', hi: Frac.of(p), loC: false, hiC: rng.bool() },
      { lo: Frac.of(q), hi: 'inf', loC: rng.bool(), hiC: false },
    ];
  } else {
    const lo = rng.int(-13, 4);
    const hi = lo + rng.int(3, 11);
    set = [{ lo: half(lo), hi: half(hi), loC: rng.bool(), hiC: rng.bool() }];
  }

  const figure = setLine(set, {
    alt: `Recta numérica con resaltado ${set
      .map((p) => {
        const lo = p.lo === '-inf' ? 'una flecha hacia la izquierda' : `un círculo ${p.loC ? 'lleno' : 'vacío'} en ${numWord(p.lo as Frac)}`;
        const hi = p.hi === 'inf' ? 'una flecha hacia la derecha' : `un círculo ${p.hiC ? 'lleno' : 'vacío'} en ${numWord(p.hi as Frac)}`;
        return `un tramo que empieza en ${lo} y termina en ${hi}`;
      })
      .join(' y otro ')}.`,
  });
  const first = set[0]!;
  const firstFinite = (first.lo === '-inf' ? first.hi : first.lo) as Frac;
  const two = set.length === 2;

  return {
    variant: 'leer-recta',
    statement: r`La parte resaltada de la recta numérica es la solución de una desigualdad. Escríbela en notación de intervalos.`,
    figure,
    answer: ans.interval(setEx(set)),
    seconds: 40,
    hints: [
      r`Un círculo lleno significa que el número sí está incluido (corchete); uno vacío, que no (paréntesis).`,
      r`Una flecha que sigue hacia un lado se escribe con $\infty$ o $-\infty$, y siempre con paréntesis.`,
    ],
    solution: [
      step(
        r`Localiza los extremos de lo resaltado. ${two ? 'Hay dos tramos separados, así que la respuesta será una unión.' : ''}`.trim(),
        undefined,
        {
          prompt: r`¿Cuál es el primer extremo finito, de izquierda a derecha?`,
          answer: ans.frac(firstFinite),
        },
      ),
      step(
        r`Mira cada extremo: círculo **lleno** = incluido, se escribe con corchete; círculo **vacío** = no incluido, con paréntesis. Una flecha hacia un lado es $\pm\infty$ y lleva paréntesis.`,
      ),
      step(r`Escribe cada tramo de izquierda a derecha${two ? r` y únelos con $\cup$` : ''}.`, setTex(set)),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'desigualdades/lineales',

  lesson: {
    intro: r`Una **desigualdad lineal** compara dos expresiones de primer grado con $<$, $\le$, $>$ o $\ge$, y su solución no es un número sino todo un conjunto de números. Se resuelve como una ecuación lineal, con una sola regla nueva: **al multiplicar o dividir por un número negativo, el sentido de la desigualdad se invierte**. La solución se escribe como un intervalo.`,

    visual: {
      text: r`Mira la primera recta: el \azul{tramo azul} es el conjunto de **todos** los números que hacen verdadera la desigualdad. Resolver es ir despejando hasta que la $x$ quede sola y el extremo del tramo aparezca:

$$-2x + 3 < 7 \;\Rightarrow\; -2x < 4 \;\Rightarrow\; x > \azul{-2}$$

El círculo **vacío** en $-2$ dice que ese número no cuenta (por eso el intervalo lleva paréntesis); un círculo **lleno** diría que sí cuenta (corchete). La flecha indica que el tramo sigue sin fin. En la tabla se ve cuándo se invierte el símbolo, y en la tercera recta, una desigualdad doble.`,
      figures: [
        {
          figure: setLine([rayFor('gt', Frac.of(-2))]),
          caption: r`Solución de $-2x + 3 < 7$: \azul{todos los números mayores que $-2$}, es decir, $(-2, \infty)$. Al dividir entre $-2$ el símbolo $<$ se volvió $>$.`,
        },
        {
          figure: table({
            headers: [r`Desigualdad`, r`Operación`, r`Resultado`],
            rows: [
              [r`$2 < 5$`, r`sumar $4$`, r`$6 < 9$ (igual)`],
              [r`$2 < 5$`, r`multiplicar por $3$`, r`$6 < 15$ (igual)`],
              [r`$2 < 5$`, r`multiplicar por $-3$`, r`$-6 > -15$ (se invierte)`],
              [r`$2 < 5$`, r`dividir entre $-1$`, r`$-2 > -5$ (se invierte)`],
            ],
            alt: `Tabla con cuatro operaciones aplicadas a dos es menor que cinco. Sumar o multiplicar por un número positivo conserva el sentido; multiplicar o dividir por un número negativo lo invierte.`,
          }),
          caption: r`Sumar, restar o multiplicar por un positivo conserva el sentido. Multiplicar o dividir por un **negativo** lo invierte.`,
        },
        {
          figure: setLine([{ lo: Frac.of(-1), hi: Frac.of(4), loC: true, hiC: false }], { color: 'verde' }),
          caption: r`Desigualdad doble $-1 \le x < 4$: el tramo \verde{verde} incluye el $-1$ (círculo lleno) y deja fuera el $4$ (círculo vacío): $[-1, 4)$.`,
        },
      ],
    },

    auditory: {
      script:
        'Resolver una desigualdad lineal es casi igual que resolver una ecuación. Despejas la incógnita sumando, restando, multiplicando o dividiendo en los dos lados. ' +
        'La diferencia es que el resultado no es un solo número, sino un montón de números: todos los que vuelven verdadera la desigualdad. ' +
        'Y hay una regla de oro. Si multiplicas o divides por un número negativo, el sentido se voltea. ' +
        'Piénsalo con dos y cinco: dos es menor que cinco. Pero si les cambias el signo, menos dos es mayor que menos cinco, porque queda más a la derecha en la recta. ' +
        'Por eso, cada vez que dividas entre un negativo, voltea el símbolo. ' +
        'Al final describes la solución con un intervalo. Si el extremo cuenta, usas corchete; si no cuenta, paréntesis. El infinito siempre lleva paréntesis, porque nunca se alcanza. ' +
        'En una desigualdad doble trabajas en las tres partes a la vez, y si divides entre un negativo, volteas los dos símbolos y reordenas de menor a mayor.',
      mnemonic: 'Dividir o multiplicar por un negativo da la vuelta al símbolo.',
      selfTalk: 'Explica con tus palabras, usando un ejemplo con números, por qué al dividir entre un número negativo el sentido de la desigualdad se invierte.',
    },

    reading: {
      text: r`**Definición.** Una desigualdad lineal en $x$ es la que puede escribirse como $ax + b < c$ (o con $\le$, $>$, $\ge$) con $a \neq 0$. Su **solución** es el conjunto de todos los números reales que la hacen verdadera; se expresa con intervalos.

**Propiedades.** Para números reales $p$, $q$ y $c$:

- Si $p < q$, entonces $p + c < q + c$ y $p - c < q - c$.
- Si $p < q$ y $c > 0$, entonces $pc < qc$.
- Si $p < q$ y $c < 0$, entonces $pc > qc$ (el sentido se invierte).

Lo mismo vale para $\le$, $>$ y $\ge$.

**Procedimiento.**

1. Simplifica cada lado: distribuye y, si hay fracciones, multiplica por su común denominador (positivo).
2. Reúne los términos con $x$ en un lado y los constantes en el otro.
3. Divide entre el coeficiente de $x$; si es negativo, invierte el sentido.
4. Escribe la solución en intervalos: corchete si el extremo se incluye ($\le$, $\ge$), paréntesis si no ($<$, $>$), y siempre paréntesis junto a $\pm\infty$.

**Desigualdades dobles y compuestas.**

- $c < ax + b \le d$ se resuelve operando en las tres partes a la vez. Si se divide entre un negativo, se invierten ambos símbolos y se reordena de menor a mayor.
- Con «**y**», la solución es la **intersección** de las dos soluciones; con «**o**», su **unión**.

**Notas.** Si al simplificar desaparece la $x$ queda una afirmación numérica: si es verdadera, la solución es todo $\R$, es decir $(-\infty, \infty)$; si es falsa, no hay solución ($\varnothing$).`,
      terms: [
        { term: 'Intervalo', def: r`Conjunto de números entre dos extremos. $[a, b)$ incluye $a$ pero no $b$; los extremos infinitos siempre llevan paréntesis.` },
        { term: 'Intersección', def: r`Números que están en **los dos** conjuntos a la vez; es lo que expresa «y».` },
        { term: 'Unión', def: r`Números que están en **al menos uno** de los conjuntos; es lo que expresa «o» y se escribe con $\cup$.` },
      ],
    },

    kinesthetic: {
      activity: r`Primero, a mano: escribe $2 < 5$ y ubica ambos números en una recta numérica. Multiplica los dos por $3$ y vuelve a ubicarlos; luego multiplícalos por $-3$. ¿Quedó cada número en el mismo lado que antes? Anota qué símbolo hace falta en cada caso. Después usa la exploración: la recta azul es $y = a(x - h)$ y la solución de $a(x - h) < 0$ son las $x$ donde la recta queda **por debajo** del eje horizontal. Predice antes de mover: con $a$ positivo, ¿la solución queda a la izquierda o a la derecha de $h$? ¿Y con $a$ negativo? ¿Qué pasa con $a = 0$?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -3, max: 3, step: 1, value: 2 },
          { name: 'h', label: 'h', min: -4, max: 4, step: 1, value: 1 },
        ],
        graph: graph({
          x: [-8, 8],
          y: [-8, 8],
          fns: [{ expr: 'a*(x-h)', color: 'azul' }],
          points: [{ x: 'h', y: 0, color: 'rojo', open: true, label: r`h` }],
          alt: `Recta azul que cruza el eje horizontal en el punto h, marcado con un círculo rojo vacío. Su inclinación depende del deslizador a.`,
        }),
        readouts: [
          { label: r`Valor de $a(x-h)$ en $x = h + 1$`, expr: 'a', decimals: 0 },
          { label: r`Valor de $a(x-h)$ en $x = h - 1$`, expr: '-a', decimals: 0 },
        ],
        prompt: r`Fíjate en los dos valores de la derecha: uno está por debajo del eje (es negativo) y el otro por encima. ¿De qué lado de \rojo{$h$} queda la parte de la recta que está por debajo del eje cuando $a > 0$? ¿Y cuando $a < 0$?`,
      },
    },

    formulas: [
      r`p < q \;\Rightarrow\; p + c < q + c`,
      r`c > 0:\; p < q \;\Rightarrow\; pc < qc`,
      r`c < 0:\; p < q \;\Rightarrow\; pc > qc`,
      r`x \le k \iff x \in (-\infty, k]`,
    ],

    mistakes: [
      {
        wrong: r`$-2x < 6 \;\Rightarrow\; x < -3$`,
        right: r`$-2x < 6 \;\Rightarrow\; x > -3$`,
        why: r`Se dividió entre $-2$ sin invertir el símbolo. Cada vez que multipliques o dividas por un negativo, cambia $<$ por $>$ (y $\le$ por $\ge$). Compruébalo con un número: $x = -4$ da $-2(-4) = 8$, que no es menor que $6$.`,
      },
      {
        wrong: r`$x \ge 3 \;\Rightarrow\; (3, \infty)$`,
        right: r`$x \ge 3 \;\Rightarrow\; [3, \infty)$`,
        why: r`Con $\ge$ o $\le$ el extremo sí es solución, así que lleva corchete. Solo $<$ y $>$ usan paréntesis; el infinito siempre lleva paréntesis.`,
      },
      {
        wrong: r`$1 < -2x \le 6 \;\Rightarrow\; -\tfrac{1}{2} < x \le -3$`,
        right: r`$1 < -2x \le 6 \;\Rightarrow\; -3 \le x < -\tfrac{1}{2}$`,
        why: r`Dividir entre $-2$ invierte **los dos** símbolos, y al final el número menor debe quedar a la izquierda. Lee siempre la cadena resultante: $-3 \le x < -\tfrac{1}{2}$ dice que $x$ va de $-3$ a $-\tfrac{1}{2}$.`,
      },
    ],

    realWorld: r`Los presupuestos, los límites de velocidad y las tolerancias de fabricación son desigualdades: «gastar a lo más $\$500$», «pesar entre $48$ y $52$ gramos». Resolverlas dice cuántas opciones tienes dentro del límite.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const pool: Variant[] =
      level === 1
        ? ['una-desigualdad', 'una-desigualdad', 'doble', 'compuesta', 'leer-recta']
        : ['una-desigualdad', 'una-desigualdad', 'doble', 'doble', 'compuesta', 'compuesta', 'leer-recta'];
    const v = (variant as Variant | undefined) ?? rng.pick(pool);
    switch (v) {
      case 'doble':
        return doble(rng, level);
      case 'compuesta':
        return compuesta(rng, level);
      case 'leer-recta':
        return leerRecta(rng, level);
      default:
        return unaDesigualdad(rng, level);
    }
  },
});
