/**
 * Factorización completa: elegir y combinar métodos (factor común, agrupación, trinomios,
 * diferencia de cuadrados, cubos) hasta que ningún factor se pueda descomponer más.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Poly } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  absGcd,
  acData,
  bin,
  factExpr,
  factPoly,
  factPrefixTex,
  factTex,
  groupingMath,
  pickBins,
  pickVar,
  type Fact,
  type Factor,
} from './_polinomios-b';

const VARIANTS = ['factor-comun-primero', 'cuatro-terminos', 'varias-veces', 'elegir-metodo'] as const;
type Variant = (typeof VARIANTS)[number];

type CoreKind = 'simple' | 'general' | 'dos' | 'tcp' | 'cubos';

interface Core {
  kind: CoreKind;
  fs: Factor[];
  poly: Poly;
  /** Datos para la explicación. */
  d: { p: number; q: number; u: number; w: number; sg: number };
}

const STATEMENT_TAIL = 'Usa coeficientes enteros y escribe la respuesta como producto de factores.';

/* -------------------------------------------------------------------------- */
/*  Núcleos: lo que queda después de extraer el factor común                   */
/* -------------------------------------------------------------------------- */

function makeCore(rng: Rng, kind: CoreKind, level: Level): Core {
  const mk = (fs: Factor[], d: Partial<Core['d']>): Core => ({
    kind,
    fs,
    poly: fs.reduce((acc, { p, e = 1 }) => acc.mul(p.pow(e)), Poly.constant(1)),
    d: { p: 1, q: 0, u: 1, w: 0, sg: 1, ...d },
  });
  switch (kind) {
    case 'simple': {
      for (let i = 0; i < 200; i++) {
        const q = rng.intNZ(-(level === 1 ? 6 : 9), level === 1 ? 6 : 9);
        const s = rng.intNZ(-(level === 1 ? 6 : 9), level === 1 ? 6 : 9);
        if (q === s || q + s === 0) continue;
        return mk([{ p: bin(1, q) }, { p: bin(1, s) }], { q, w: s });
      }
      return mk([{ p: bin(1, 2) }, { p: bin(1, 3) }], { q: 2, w: 3 });
    }
    case 'general': {
      const b = pickBins(rng, level);
      return mk([{ p: bin(b.p, b.q) }, { p: bin(b.u, b.w) }], b);
    }
    case 'dos': {
      for (let i = 0; i < 200; i++) {
        const A = level === 1 ? 1 : rng.int(2, 5);
        const B = rng.int(2, 9);
        if (absGcd(A, B) === 1) return mk([{ p: bin(A, -B) }, { p: bin(A, B) }], { p: A, q: B });
      }
      return mk([{ p: bin(1, -3) }, { p: bin(1, 3) }], { p: 1, q: 3 });
    }
    case 'tcp': {
      for (let i = 0; i < 200; i++) {
        const p = level === 1 ? 1 : rng.int(1, 4);
        const q = rng.int(p === 1 ? 2 : 1, 7);
        if (absGcd(p, q) !== 1) continue;
        const sg = rng.sign();
        return mk([{ p: bin(p, sg * q), e: 2 }], { p, q, sg });
      }
      return mk([{ p: bin(1, 3), e: 2 }], { p: 1, q: 3, sg: 1 });
    }
    default: {
      for (let i = 0; i < 200; i++) {
        const p = level === 3 ? rng.int(1, 3) : 1;
        const q = rng.int(2, 5);
        if (absGcd(p, q) !== 1) continue;
        const sg = rng.sign();
        const tri = Poly.of(p * p, -sg * p * q, q * q);
        return mk([{ p: bin(p, sg * q) }, { p: tri }], { p, q, sg });
      }
      return mk([{ p: bin(1, 2) }, { p: Poly.of(1, -2, 4) }], { p: 1, q: 2, sg: 1 });
    }
  }
}

/** Paso de la solución que factoriza el núcleo (lo que queda entre paréntesis). */
function coreStep(core: Core, v: string, where: string): SolutionStep {
  const L = core.poly.toLatex(v);
  const { p, q, u, w, sg } = core.d;
  const fin = factTex({ c: 1, m: 0, fs: core.fs }, v);
  switch (core.kind) {
    case 'simple':
      return step(
        r`${where} es un trinomio con coeficiente principal $1$: busca dos números que multipliquen $c = ${q * w}$ y sumen $b = ${q + w}$.`,
        r`${L} = ${fin}`,
        { prompt: r`¿Qué dos números multiplican $${q * w}$ y suman $${q + w}$?`, answer: ans.set([q, w]) },
      );
    case 'general': {
      const D = acData(p, q, u, w);
      const G = groupingMath(p, q, u, w, v);
      return step(
        r`${where} es un trinomio con $a \neq 1$: usa el método del producto $ac$. Como $ac = ${D.ac}$ y $b = ${D.b}$, los números son $${D.m}$ y $${D.n}$; con ellos parte el término central y agrupa.`,
        r`${L} = ${G.split} = ${G.extracted} = ${fin}`,
        { prompt: r`¿Qué dos números multiplican $${D.ac}$ y suman $${D.b}$?`, answer: ans.set([D.m, D.n]) },
      );
    }
    case 'dos':
      return step(
        r`${where} es una diferencia de cuadrados: ${p === 1 ? r`$${v}^{2}$ es el cuadrado de $${v}$` : r`$${fmt.coef(p * p, `${v}^{2}`)} = (${fmt.coef(p, v)})^{2}$`} y $${q * q} = ${q}^{2}$.`,
        r`${L} = ${p === 1 ? `${v}^{2}` : `(${fmt.coef(p, v)})^{2}`} - ${q}^{2} = ${fin}`,
        { prompt: r`¿Qué número positivo elevado al cuadrado da $${q * q}$?`, answer: ans.num(q) },
      );
    case 'tcp':
      return step(
        r`${where} es un trinomio cuadrado perfecto: los extremos son $${p === 1 ? `${v}^{2}` : `(${fmt.coef(p, v)})^{2}`}$ y $${q}^{2}$, y el término central, $${fmt.coef(sg * 2 * p * q, v)}$, es $${sg > 0 ? '' : '-'}2 \cdot ${fmt.coef(p, v)} \cdot ${q}$.`,
        r`${L} = ${fin}`,
        { prompt: r`¿Qué número positivo elevado al cuadrado da $${q * q}$?`, answer: ans.num(q) },
      );
    default:
      return step(
        r`${where} es una ${sg > 0 ? 'suma' : 'diferencia'} de cubos: ${p === 1 ? r`$${v}^{3}$ es el cubo de $${v}$` : r`$${fmt.coef(p ** 3, `${v}^{3}`)} = (${fmt.coef(p, v)})^{3}$`} y $${q ** 3} = ${q}^{3}$. Aplica $a^3 ${sg > 0 ? '+' : '-'} b^3 = (a ${sg > 0 ? '+' : '-'} b)(a^2 ${sg > 0 ? '-' : '+'} ab + b^2)$.`,
        r`${L} = ${fin}`,
        { prompt: r`¿Qué número positivo elevado al cubo da $${q ** 3}$?`, answer: ans.num(q) },
      );
  }
}

const KIND_NOTE: Record<CoreKind, string> = {
  simple: 'ningún factor se puede factorizar más',
  general: 'ningún factor se puede factorizar más',
  dos: 'ningún factor se puede factorizar más',
  tcp: 'ningún factor se puede factorizar más',
  cubos: 'el trinomio $a^2 \\mp ab + b^2$ no se factoriza más (su discriminante es negativo)',
};

/* -------------------------------------------------------------------------- */
/*  Variante 1: factor común y luego otro método                               */
/* -------------------------------------------------------------------------- */

function pickContent(rng: Rng, level: Level): { c: number; m: number } {
  for (let i = 0; i < 100; i++) {
    let c: number, m: number;
    if (level === 1) {
      if (rng.bool()) { c = rng.int(2, 5); m = 0; } else { c = 1; m = 1; }
    } else if (level === 2) {
      c = rng.int(1, 6);
      m = rng.int(0, 2);
    } else {
      c = rng.int(1, 6) * (rng.bool(0.35) ? -1 : 1);
      m = rng.int(0, 2);
    }
    if (c === 1 && m === 0) continue;
    return { c, m };
  }
  return { c: 2, m: 0 };
}

function factorComunPrimero(rng: Rng, level: Level): Problem {
  const v = pickVar(rng, level);
  const kinds: CoreKind[] =
    level === 1 ? ['simple', 'dos'] : level === 2 ? ['simple', 'general', 'dos', 'tcp'] : ['simple', 'general', 'dos', 'tcp', 'cubos'];
  const core = makeCore(rng, rng.pick(kinds), level);
  const { c, m } = pickContent(rng, level);
  const fact: Fact = { c, m, fs: core.fs };
  const poly = factPoly(fact);
  const pre = factPrefixTex(fact, v);
  const gcfTex = Math.abs(c) === 1 && m === 0 ? String(c) : pre;
  const gcfExpr = Math.abs(c) === 1 && m === 0 ? String(c) : pre.replace(/\^\{(\d+)\}/g, '^$1');
  const coreL = core.poly.toLatex(v);

  return {
    variant: 'factor-comun-primero',
    statement: r`Factoriza por completo $${poly.toLatex(v)}$. ${STATEMENT_TAIL}`,
    answer: ans.expr(factExpr(fact, v), { form: 'factored' }),
    answerLatex: factTex(fact, v),
    oracle: { kind: 'equiv', expr: poly.toExpr(v) },
    seconds: level === 1 ? 75 : level === 2 ? 110 : 150,
    hints: [
      r`Antes de aplicar cualquier fórmula, busca el factor común de todos los términos${c < 0 ? ': como el primer término es negativo, extrae también el signo' : ''}.`,
      r`Después de extraerlo, mira lo que queda entre paréntesis y pregúntate qué método le corresponde: ¿cuántos términos tiene?`,
    ],
    solution: [
      step(
        r`Busca el factor común máximo: el mayor número que divide a todos los coeficientes${m > 0 ? r`, por la menor potencia de $${v}$ que está en todos los términos` : ''}.${c < 0 ? ' Como el primer término es negativo, extrae también el signo.' : ''}`,
        r`\text{factor común} = ${gcfTex}`,
        { prompt: r`¿Cuál es el factor común máximo?`, answer: ans.expr(gcfExpr, { form: 'simplified' }) },
      ),
      step(
        r`Divide cada término entre el factor común y escribe el resultado entre paréntesis.`,
        r`${poly.toLatex(v)} = ${pre}\left(${coreL}\right)`,
      ),
      coreStep(core, v, 'Lo que queda entre paréntesis'),
      step(
        r`Junta el factor común con los factores nuevos. Revisa que ya no se pueda factorizar nada más: ${KIND_NOTE[core.kind]}.`,
        r`${poly.toLatex(v)} = ${factTex(fact, v)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: cuatro términos (agrupación)                                   */
/* -------------------------------------------------------------------------- */

function cuatroTerminos(rng: Rng, level: Level): Problem {
  const v = pickVar(rng, level);
  let p = 1, q = 2, rr = 1, s = 3, twice = false;
  for (let i = 0; i < 300; i++) {
    twice = false;
    if (level === 1) {
      p = 1;
      rr = 1;
      q = rng.intNZ(-6, 6);
      s = rng.int(1, 6);
    } else {
      p = rng.int(1, 3);
      rr = rng.int(1, 3);
      q = rng.intNZ(-6, 6);
      s = rng.int(1, 8);
      if (level === 3 && rng.bool(0.5)) {
        // r x² + s = u²x² − t²: se factoriza otra vez como diferencia de cuadrados
        const uu = rng.int(1, 3);
        const tt = rng.int(2, 5);
        if (absGcd(uu, tt) !== 1) continue;
        rr = uu * uu;
        s = -tt * tt;
        twice = true;
      }
    }
    if (absGcd(p, q) !== 1 || absGcd(rr, s) !== 1) continue;
    break;
  }
  const first = bin(p, q);
  const second = Poly.of(rr, 0, s);
  const poly = first.mul(second);
  let fs: Factor[] = [{ p: first }, { p: second }];
  let uRoot = 0;
  let tRoot = 0;
  if (twice) {
    uRoot = Math.round(Math.sqrt(rr));
    tRoot = Math.round(Math.sqrt(-s));
    fs = [{ p: first }, { p: bin(uRoot, -tRoot) }, { p: bin(uRoot, tRoot) }];
  }
  const fact: Fact = { c: 1, m: 0, fs };
  const B = first.toLatex(v);
  const common = r`\left(${B}\right)`;
  const grouped = r`\left(${fmt.terms([[p * rr, `${v}^{3}`], [q * rr, `${v}^{2}`]])}\right) + \left(${fmt.terms([[p * s, v], [q * s, '']])}\right)`;
  const extracted = fmt.terms([
    [rr, r`${v}^{2}${common}`],
    [s, common],
  ]);

  const steps: SolutionStep[] = [
    step(
      r`Hay cuatro términos y no hay un factor común a todos. Agrupa los dos primeros y los dos últimos.`,
      grouped,
    ),
    step(
      r`Extrae el factor común de cada grupo, cuidando que dentro del paréntesis quede el mismo binomio.`,
      r`${grouped} = ${extracted}`,
      { prompt: r`¿Cuál es el factor común de los dos primeros términos?`, answer: ans.expr(Poly.monomial(rr, 2).toExpr(v), { form: 'simplified' }) },
    ),
    step(
      r`Extrae el binomio $${B}$, que es común a los dos grupos.`,
      r`${extracted} = ${common}\left(${second.toLatex(v)}\right)`,
    ),
  ];
  if (twice) {
    steps.push(
      step(
        r`Revisa el segundo factor: $${second.toLatex(v)}$ es una diferencia de cuadrados, $${uRoot === 1 ? `${v}^{2}` : `(${fmt.coef(uRoot, v)})^{2}`} - ${tRoot}^{2}$, y se factoriza otra vez.`,
        r`${poly.toLatex(v)} = ${factTex(fact, v)}`,
        { prompt: r`¿Qué número positivo elevado al cuadrado da $${tRoot * tRoot}$?`, answer: ans.num(tRoot) },
      ),
    );
  } else {
    steps.push(
      step(
        r`Revisa los factores: $${B}$ es lineal y $${second.toLatex(v)}$ es una suma de términos positivos (no es diferencia de cuadrados), así que ya no se pueden factorizar con coeficientes enteros.`,
        r`${poly.toLatex(v)} = ${factTex(fact, v)}`,
      ),
    );
  }

  return {
    variant: 'cuatro-terminos',
    statement: r`Factoriza por completo $${poly.toLatex(v)}$. ${STATEMENT_TAIL}`,
    answer: ans.expr(factExpr(fact, v), { form: 'factored' }),
    answerLatex: factTex(fact, v),
    oracle: { kind: 'equiv', expr: poly.toExpr(v) },
    seconds: level === 1 ? 80 : 120,
    hints: [
      r`Con cuatro términos, agrupa de dos en dos y extrae el factor común de cada pareja: debe aparecer el mismo binomio en las dos.`,
      twice
        ? r`Cuando termines de agrupar, revisa si alguno de los factores se puede factorizar otra vez.`
        : r`Si en un grupo queda un signo menos delante, extrae el factor con ese signo para que el binomio coincida.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: varias factorizaciones seguidas                                */
/* -------------------------------------------------------------------------- */

function variasVeces(rng: Rng, level: Level): Problem {
  const v = pickVar(rng, level);
  const sextic = level === 3 && rng.bool(0.5);

  if (sextic) {
    const w = rng.int(1, 3);
    const poly = Poly.of(1, 0, 0, 0, 0, 0, -(w ** 6));
    const fs: Factor[] = [
      { p: bin(1, -w) },
      { p: bin(1, w) },
      { p: Poly.of(1, w, w * w) },
      { p: Poly.of(1, -w, w * w) },
    ];
    const fact: Fact = { c: 1, m: 0, fs };
    if (!factPoly(fact).equals(poly)) throw new Error('varias-veces: la factorización no coincide');
    const c3 = w ** 3;
    return {
      variant: 'varias-veces',
      statement: r`Factoriza por completo $${poly.toLatex(v)}$. ${STATEMENT_TAIL}`,
      answer: ans.expr(factExpr(fact, v), { form: 'factored' }),
      answerLatex: factTex(fact, v),
      oracle: { kind: 'equiv', expr: poly.toExpr(v) },
      seconds: 180,
      hints: [
        r`Escribe $${v}^{6}$ como $(${v}^{3})^{2}$: así puedes empezar con una diferencia de cuadrados.`,
        r`Cada uno de los dos factores que salen es una suma o una diferencia de cubos.`,
      ],
      solution: [
        step(
          r`La expresión es una diferencia de cuadrados: $${v}^{6} = (${v}^{3})^{2}$ y $${w ** 6} = ${c3}^{2}$.`,
          r`${poly.toLatex(v)} = (${v}^{3})^{2} - ${c3}^{2}`,
          { prompt: r`¿Qué número positivo elevado al cuadrado da $${w ** 6}$?`, answer: ans.num(c3) },
        ),
        step(
          r`Aplica $a^2 - b^2 = (a - b)(a + b)$ con $a = ${v}^{3}$ y $b = ${c3}$.`,
          r`\left(${v}^{3} - ${c3}\right)\left(${v}^{3} + ${c3}\right)`,
        ),
        step(
          r`Cada factor es una diferencia o una suma de cubos, porque $${c3} = ${w}^{3}$. Factoriza los dos con las fórmulas de cubos.`,
          r`\begin{aligned} ${v}^{3} - ${c3} &= \left(${bin(1, -w).toLatex(v)}\right)\left(${Poly.of(1, w, w * w).toLatex(v)}\right) \\ ${v}^{3} + ${c3} &= \left(${bin(1, w).toLatex(v)}\right)\left(${Poly.of(1, -w, w * w).toLatex(v)}\right) \end{aligned}`,
          { prompt: r`¿Cuánto vale el último término del trinomio de cada factor, $b^2$?`, answer: ans.num(w * w) },
        ),
        step(
          r`Junta los cuatro factores. Los trinomios no se factorizan más: su discriminante es $${-3 * w * w}$, negativo.`,
          r`${poly.toLatex(v)} = ${factTex(fact, v)}`,
        ),
      ],
    };
  }

  // u⁴x⁴ − w⁴  =  (ux − w)(ux + w)(u²x² + w²)
  let u = 1;
  let w = 2;
  for (let i = 0; i < 100; i++) {
    u = level === 1 ? 1 : rng.int(1, 2);
    w = level === 1 ? rng.int(2, 3) : rng.int(1, 3);
    if (absGcd(u, w) === 1 && !(u === 1 && w === 1 && level === 1)) break;
  }
  const poly = Poly.of(u ** 4, 0, 0, 0, -(w ** 4));
  const fs: Factor[] = [{ p: bin(u, -w) }, { p: bin(u, w) }, { p: Poly.of(u * u, 0, w * w) }];
  const fact: Fact = { c: 1, m: 0, fs };
  if (!factPoly(fact).equals(poly)) throw new Error('varias-veces: la factorización no coincide');
  const a2 = Poly.monomial(u * u, 2);
  const sqU = u === 1 ? `${v}^{2}` : `${fmt.coef(u * u, v + '^{2}')}`;

  return {
    variant: 'varias-veces',
    statement: r`Factoriza por completo $${poly.toLatex(v)}$. ${STATEMENT_TAIL}`,
    answer: ans.expr(factExpr(fact, v), { form: 'factored' }),
    answerLatex: factTex(fact, v),
    oracle: { kind: 'equiv', expr: poly.toExpr(v) },
    seconds: level === 1 ? 90 : 120,
    hints: [
      r`Escribe la expresión como una diferencia de cuadrados: $${poly.toLatex(v)} = (\ldots)^{2} - (\ldots)^{2}$.`,
      r`Después de aplicar la fórmula, revisa cada factor: uno de ellos vuelve a ser diferencia de cuadrados.`,
    ],
    solution: [
      step(
        r`Es una diferencia de cuadrados: $${fmt.coef(u ** 4, `${v}^{4}`)} = (${sqU})^{2}$ y $${w ** 4} = ${w * w}^{2}$.`,
        r`${poly.toLatex(v)} = (${sqU})^{2} - ${w * w}^{2}`,
        { prompt: r`¿Qué expresión elevada al cuadrado da $${fmt.coef(u ** 4, `${v}^{4}`)}$?`, answer: ans.expr(a2.toExpr(v), { form: 'simplified' }) },
      ),
      step(
        r`Aplica $a^2 - b^2 = (a - b)(a + b)$ con $a = ${sqU}$ y $b = ${w * w}$.`,
        r`\left(${sqU} - ${w * w}\right)\left(${sqU} + ${w * w}\right)`,
      ),
      step(
        r`Revisa cada factor. El primero, $${sqU} - ${w * w}$, vuelve a ser una diferencia de cuadrados: $${u === 1 ? `${v}^{2}` : `(${fmt.coef(u, v)})^{2}`} - ${w}^{2}$. El segundo, $${sqU} + ${w * w}$, es una suma de cuadrados y no se factoriza.`,
        r`${sqU} - ${w * w} = \left(${bin(u, -w).toLatex(v)}\right)\left(${bin(u, w).toLatex(v)}\right)`,
        {
          prompt: r`¿Cómo se factoriza $${sqU} - ${w * w}$?`,
          answer: ans.expr(`(${bin(u, -w).toExpr(v)})(${bin(u, w).toExpr(v)})`, { form: 'factored' }),
        },
      ),
      step(
        r`Junta todos los factores: ya ninguno se puede factorizar más.`,
        r`${poly.toLatex(v)} = ${factTex(fact, v)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: elegir el método                                               */
/* -------------------------------------------------------------------------- */

const METHODS = {
  A: 'Extraer el factor común',
  B: 'Aplicar la diferencia de cuadrados',
  C: 'Aplicar la fórmula del trinomio cuadrado perfecto',
  D: r`Buscar dos números de producto $ac$ y suma $b$ para partir el término central`,
  E: 'Aplicar la fórmula de suma o diferencia de cubos',
  F: 'Agrupar los términos de dos en dos',
} as const;
type MethodKey = keyof typeof METHODS;

/** Para cada método correcto, los distractores permitidos (los que nunca podrían ser el primer paso). */
const ALLOWED: Record<MethodKey, MethodKey[]> = {
  A: ['B', 'C', 'D', 'E', 'F'],
  B: ['A', 'C', 'E', 'F'],
  C: ['A', 'B', 'E', 'F'],
  D: ['A', 'B', 'C', 'E'],
  E: ['A', 'B', 'C', 'D', 'F'],
  F: ['A', 'B', 'C', 'D', 'E'],
};

function elegirMetodo(rng: Rng, level: Level): Problem {
  const v = pickVar(rng, level);
  const types: ('gcf' | 'dos' | 'tcp' | 'tri' | 'cubos' | 'grupo')[] =
    level === 1 ? ['gcf', 'dos', 'tri', 'tcp'] : level === 2 ? ['gcf', 'dos', 'tri', 'tcp', 'cubos', 'grupo'] : ['gcf', 'gcf', 'tri', 'cubos', 'grupo', 'dos'];
  const type = rng.pick(types);

  let poly: Poly;
  let correct: MethodKey;
  let why: string;
  let gcfFact: Fact | null = null;

  if (type === 'gcf') {
    const kinds: CoreKind[] = level === 1 ? ['simple', 'dos'] : ['simple', 'general', 'dos', 'tcp', 'cubos'];
    const core = makeCore(rng, rng.pick(kinds), level);
    const { c, m } = pickContent(rng, level === 3 ? 2 : level);
    gcfFact = { c: Math.abs(c), m, fs: core.fs };
    if (gcfFact.c === 1 && m === 0) gcfFact.c = 2;
    poly = factPoly(gcfFact);
    correct = 'A';
    why = r`Siempre se empieza por el factor común. Después, lo que queda entre paréntesis se factoriza con otro método.`;
  } else if (type === 'dos') {
    const core = makeCore(rng, 'dos', level);
    poly = core.poly;
    correct = 'B';
    why = r`No hay factor común, y son dos términos que se restan y ambos son cuadrados perfectos: diferencia de cuadrados.`;
  } else if (type === 'tcp') {
    const core = makeCore(rng, 'tcp', level);
    poly = core.poly;
    correct = 'C';
    why = r`No hay factor común; los extremos son cuadrados perfectos y el término central es el doble del producto de sus raíces: trinomio cuadrado perfecto.`;
  } else if (type === 'tri') {
    const core = makeCore(rng, level === 1 ? 'simple' : rng.pick(['simple', 'general'] as CoreKind[]), level);
    poly = core.poly;
    correct = 'D';
    why = r`No hay factor común y no es un cuadrado perfecto: es un trinomio $ax^2 + bx + c$ y se factoriza con dos números de producto $ac$ y suma $b$.`;
  } else if (type === 'cubos') {
    const core = makeCore(rng, 'cubos', level);
    poly = core.poly;
    correct = 'E';
    why = r`No hay factor común y los dos términos son cubos perfectos: suma o diferencia de cubos.`;
  } else {
    // cuatro términos sin factor común (grupo)
    const p = rng.int(1, 3);
    const q = rng.intNZ(-5, 5);
    let rr = rng.int(1, 3);
    let s = rng.int(1, 6);
    for (let i = 0; i < 50 && (absGcd(p, q) !== 1 || absGcd(rr, s) !== 1); i++) {
      rr = rng.int(1, 3);
      s = rng.int(1, 6);
    }
    poly = bin(p, q).mul(Poly.of(rr, 0, s));
    correct = 'F';
    why = r`No hay factor común y hay cuatro términos: se agrupan de dos en dos.`;
  }

  const nTerms = poly.coefNums().filter((x) => x !== 0).length;
  const keys = [correct, ...rng.pickN(ALLOWED[correct], 3)];
  const options = keys.map((k) => METHODS[k]);
  const gcfExprStr = gcfFact ? factExpr({ c: gcfFact.c, m: gcfFact.m, fs: [] }, v) : '';

  const steps: SolutionStep[] = [];
  if (gcfFact) {
    steps.push(
      step(
        r`Antes de aplicar cualquier fórmula, busca el factor común de todos los términos: aquí es $${factPrefixTex(gcfFact, v)}$.`,
        r`${poly.toLatex(v)} = ${factPrefixTex(gcfFact, v)}\left(${factPoly({ c: 1, m: 0, fs: gcfFact.fs }).toLatex(v)}\right)`,
        { prompt: r`¿Cuál es el factor común máximo?`, answer: ans.expr(gcfExprStr, { form: 'simplified' }) },
      ),
    );
  } else {
    steps.push(
      step(
        r`Antes de aplicar cualquier fórmula, busca factor común. Aquí los coeficientes no tienen un divisor común mayor que $1$ y la variable no aparece en todos los términos: no hay factor común que extraer.`,
      ),
    );
  }
  steps.push(
    step(
      r`Cuenta los términos de la expresión${gcfFact ? ' original' : ''} y observa su forma.`,
      undefined,
      { prompt: r`¿Cuántos términos tiene $${poly.toLatex(v)}$?`, answer: ans.num(nTerms) },
    ),
    step(why + r` El primer paso que corresponde es: **${METHODS[correct]}**.`),
  );

  return {
    variant: 'elegir-metodo',
    statement: r`Para factorizar por completo $${poly.toLatex(v)}$, ¿qué método debes aplicar **primero**?`,
    answer: ans.choice(options, 0),
    seconds: 50,
    hints: [r`Piensa en el orden: primero se busca el factor común; después se mira cuántos términos hay y qué forma tienen.`],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'polinomios/factorizacion-completa',

  lesson: {
    intro: r`**Factorizar por completo** es seguir descomponiendo hasta que ningún factor se pueda factorizar más. No existe una fórmula única: se elige el método según lo que veas, y casi siempre en este orden. Primero, el factor común. Después, según el número de términos: dos (diferencia de cuadrados o cubos), tres (trinomio) o cuatro (agrupación). Al final, revisa cada factor, por si todavía se puede descomponer.`,

    visual: {
      text: r`La tabla es una ruta de decisión: recórrela de arriba abajo con cada polinomio. En la gráfica, el polinomio $2x^3 - 2x$ se factoriza como $2\rojo{x}(\verde{x - 1})(\morado{x + 1})$. Cada factor lineal marca un lugar donde la curva cruza el eje horizontal: el punto \rojo{rojo} en $x = 0$ viene del factor $\rojo{x}$, el \verde{verde} en $x = 1$ viene de $\verde{x - 1}$ y el \morado{morado} en $x = -1$ viene de $\morado{x + 1}$. Si un factor todavía se puede descomponer, la factorización no está completa.`,
      figures: [
        {
          figure: table({
            headers: [r`Paso`, r`Qué miras`, r`Qué haces`],
            rows: [
              [r`\azul{1}`, r`¿Hay factor común?`, r`Extráelo (con signo $-$ si el primer término es negativo).`],
              [r`\azul{2}`, r`Dos términos`, r`$a^2 - b^2$: diferencia de cuadrados. $a^3 \pm b^3$: fórmulas de cubos.`],
              [r`\azul{3}`, r`Tres términos`, r`¿Cuadrado perfecto? Si no, producto $ac$ y agrupación.`],
              [r`\azul{4}`, r`Cuatro términos`, r`Agrupa de dos en dos.`],
              [r`\azul{5}`, r`Cada factor nuevo`, r`Revisa si se puede factorizar más. Repite.`],
            ],
            alt: 'Tabla de cinco pasos para factorizar: buscar factor común, y según tengan dos, tres o cuatro términos, usar diferencia de cuadrados o cubos, trinomios o agrupación; al final revisar cada factor.',
          }),
          caption: r`Ruta de decisión para factorizar por completo.`,
        },
        {
          figure: graph({
            x: [-2.5, 2.5],
            y: [-4, 4],
            fns: [{ expr: '2x^3 - 2x', color: 'azul' }],
            points: [
              { x: 0, y: 0, color: 'rojo', label: r`(0, 0)` },
              { x: 1, y: 0, color: 'verde', label: r`(1, 0)` },
              { x: -1, y: 0, color: 'morado', label: r`(-1, 0)` },
            ],
            alt: 'Gráfica azul de una curva cúbica que cruza el eje horizontal en tres puntos: menos uno (morado), cero (rojo) y uno (verde).',
          }),
          caption: r`$2x^3 - 2x = 2\rojo{x}(\verde{x - 1})(\morado{x + 1})$: tres factores lineales, tres cruces con el eje.`,
        },
      ],
    },

    auditory: {
      script:
        'Factorizar por completo es como desarmar un juguete: no te detienes hasta que cada pieza ya no se pueda separar más. ' +
        'La clave es seguir siempre el mismo orden. Primero, pregunta si todos los términos comparten algo, un número o una equis. Si es así, sácalo, y desde ese momento trabajas con lo que queda dentro del paréntesis. ' +
        'Después cuenta los términos. Si son dos y se restan, piensa en diferencia de cuadrados, o en cubos si hay potencias de tres. Si son tres, revisa si es un cuadrado perfecto; y si no, usa el método del producto de los extremos. Si son cuatro, agrupa de dos en dos. ' +
        'Y lo más importante: cuando termines, mira cada factor y pregúntate si todavía se puede descomponer. Por ejemplo, equis a la cuarta menos dieciséis se factoriza una vez, y uno de los factores, equis cuadrada menos cuatro, se vuelve a factorizar. ' +
        'Al final, multiplica todo para comprobar.',
      mnemonic: 'Primero el común, luego cuenta los términos, y al final revisa cada factor.',
      selfTalk:
        'Explícalo en voz alta: ¿en qué orden revisas un polinomio para factorizarlo, y cómo sabes que ya terminaste?',
    },

    reading: {
      text: r`**Definición.** Un polinomio con coeficientes enteros está **factorizado por completo** cuando está escrito como producto de factores que ya no se pueden descomponer en polinomios de menor grado con coeficientes enteros (se admite un factor numérico o monomial al frente).

**Procedimiento.**

1. **Factor común.** Extrae el máximo factor común de todos los términos. Si el primer término es negativo, extrae también el signo $-$.
2. **Cuenta los términos del polinomio que queda:**
   - Dos términos: $a^2 - b^2 = (a - b)(a + b)$; $a^3 + b^3 = (a + b)(a^2 - ab + b^2)$; $a^3 - b^3 = (a - b)(a^2 + ab + b^2)$.
   - Tres términos: si es cuadrado perfecto, $a^2 \pm 2ab + b^2 = (a \pm b)^2$; si no, método del producto $ac$ (o tanteo).
   - Cuatro términos: agrupación de dos en dos.
3. **Revisa cada factor** y repite el procedimiento si todavía se puede factorizar.
4. **Comprueba** multiplicando los factores.

**Notas.**

- La suma de cuadrados $a^2 + b^2$ no se factoriza con números reales.
- Una diferencia de cuadrados puede aparecer dos veces: $x^4 - 16 = (x^2 - 4)(x^2 + 4) = (x - 2)(x + 2)(x^2 + 4)$.
- $x^6 - 64$ es una diferencia de cuadrados y también de cubos; conviene empezar por la diferencia de cuadrados y luego aplicar cubos.
- Un trinomio puede no ser factorizable con enteros; entonces se deja como está.`,
      terms: [
        { term: 'Factorización completa', def: r`Producto de factores que ya no se pueden descomponer más con coeficientes enteros.` },
        { term: 'Factor común', def: r`Número o expresión que divide a todos los términos de un polinomio.` },
        { term: 'Agrupación', def: r`Método para polinomios de cuatro términos: se extrae el factor común de cada pareja hasta que aparece un binomio común.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve los deslizadores para armar el polinomio $(x - a)(x - b)(x - c)$ y mira cómo cambian los coeficientes de su forma desarrollada. 1) Con $a = 1$, $b = -2$ y $c = 3$, anota los tres coeficientes y escribe el polinomio desarrollado; luego **predice** el polinomio que saldrá con $a = 0$, $b = 2$ y $c = -2$ y compruébalo. 2) Reto al revés: encuentra valores de $a$, $b$ y $c$ para que el polinomio sea $x^3 - 4x$ y escríbelo factorizado. ¿Qué te dicen los cruces con el eje sobre los factores? 3) En papel, factoriza por completo $3x^3 - 12x$ y comprueba que sus cruces con el eje coinciden con tus factores.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -3, max: 3, step: 1, value: 1 },
          { name: 'b', label: 'b', min: -3, max: 3, step: 1, value: -2 },
          { name: 'c', label: 'c', min: -3, max: 3, step: 1, value: 3 },
        ],
        graph: graph({
          x: [-5, 5],
          y: [-30, 30],
          fns: [{ expr: '(x - a)*(x - b)*(x - c)', color: 'azul' }],
          points: [
            { x: 'a', y: 0, color: 'rojo' },
            { x: 'b', y: 0, color: 'verde' },
            { x: 'c', y: 0, color: 'morado' },
          ],
          alt: 'Curva cúbica azul que cruza el eje horizontal en tres puntos marcados, los valores de a, b y c.',
        }),
        readouts: [
          { label: r`Coeficiente de $x^2$`, expr: '-(a + b + c)', decimals: 0 },
          { label: r`Coeficiente de $x$`, expr: 'a*b + a*c + b*c', decimals: 0 },
          { label: r`Término constante`, expr: '-a*b*c', decimals: 0 },
        ],
        prompt: r`El polinomio es $x^3 + (\text{coef. de } x^2)x^2 + (\text{coef. de } x)x + \text{constante}$. Cada cruce con el eje corresponde a un factor $(x - \text{raíz})$.`,
      },
    },

    formulas: [
      r`a^{2} - b^{2} = (a - b)(a + b)`,
      r`a^{2} \pm 2ab + b^{2} = (a \pm b)^{2}`,
      r`a^{3} \pm b^{3} = (a \pm b)(a^{2} \mp ab + b^{2})`,
      r`ax^{2} + bx + c = ax^{2} + mx + nx + c, \quad mn = ac,\ m + n = b`,
    ],

    mistakes: [
      {
        wrong: r`$2x^3 - 8x = 2x(x^2 - 4)$`,
        right: r`$2x^3 - 8x = 2x(x - 2)(x + 2)$`,
        why: r`Después de extraer el factor común, el paréntesis todavía se puede factorizar: $x^2 - 4$ es una diferencia de cuadrados. Revisa siempre cada factor.`,
      },
      {
        wrong: r`$3x^2 - 12 = (3x - 6)(x + 2)$`,
        right: r`$3x^2 - 12 = 3(x - 2)(x + 2)$`,
        why: r`Aunque el producto es correcto, $(3x - 6)$ todavía tiene factor común $3$. Empezar por extraer el factor común evita factorizaciones incompletas.`,
      },
      {
        wrong: r`$x^4 - 16 = (x^2 - 4)(x^2 + 4)$`,
        right: r`$x^4 - 16 = (x - 2)(x + 2)(x^2 + 4)$`,
        why: r`El factor $x^2 - 4$ es otra diferencia de cuadrados. En cambio, $x^2 + 4$ es una suma de cuadrados y ahí te detienes.`,
      },
    ],

    realWorld: r`Factorizar por completo es el paso previo para simplificar fracciones algebraicas, resolver ecuaciones polinomiales (cada factor da una raíz) y entender dónde una función cruza el eje.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] =
      level === 1 ? ['factor-comun-primero', 'cuatro-terminos', 'elegir-metodo'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'cuatro-terminos':
        return cuatroTerminos(rng, level);
      case 'varias-veces':
        return variasVeces(rng, level);
      case 'elegir-metodo':
        return elegirMetodo(rng, level);
      default:
        return factorComunPrimero(rng, level);
    }
  },
});
