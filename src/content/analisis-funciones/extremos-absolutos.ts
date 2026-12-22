/**
 * Extremos absolutos en un intervalo cerrado: método del intervalo cerrado
 * (evaluar f en los extremos y en los números críticos del interior, y comparar).
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep, StudentAnswer } from '@/core/types';
import { facLatex, polyFromDeriv, randomCubic, randomQuartic, type PolyCase } from './_analisis-funciones-a';

const VARIANTS = ['valores', 'puntos', 'racional', 'candidatos'] as const;
type Variant = (typeof VARIANTS)[number];

const f1 = (n: number, d = 1): Frac => Frac.of(n, d);
const csv = (xs: (number | string)[]): string => xs.join(', ');

/** Una función con su derivada y los pasos para llegar a los números críticos. */
interface Case {
  fTex: string;
  fEx: string;
  /** f′ en sintaxis del motor. */
  dfEx: string;
  evalF: (x: Frac) => Frac;
  /** Números críticos (todos), de menor a mayor. */
  crit: number[];
  /** Pasos que derivan f y hallan los números críticos. */
  derive: SolutionStep[];
  a: number;
  b: number;
  /** Texto de por qué f es continua en [a, b]. */
  continuity: string;
}

const interval = (c: Case): string => fmt.interval(c.a, c.b, true, true);

interface Cand {
  x: number;
  v: Frac;
  kind: 'extremo' | 'crítico';
}

function candidates(c: Case): { inner: number[]; outer: number[]; all: Cand[] } {
  const inner = c.crit.filter((x) => x > c.a && x < c.b);
  const outer = c.crit.filter((x) => x < c.a || x > c.b);
  const all: Cand[] = [
    { x: c.a, v: c.evalF(f1(c.a)), kind: 'extremo' },
    ...inner.map((x) => ({ x, v: c.evalF(f1(x)), kind: 'crítico' as const })),
    { x: c.b, v: c.evalF(f1(c.b)), kind: 'extremo' },
  ];
  return { inner, outer, all };
}

const best = (all: Cand[], sign: 1 | -1): Cand => all.reduce((m, c) => (c.v.sub(m.v).sign() * sign > 0 ? c : m));
const countAt = (all: Cand[], v: Frac): number => all.filter((c) => c.v.equals(v)).length;

/* -------------------------------------------------------------------------- */
/*  Funciones                                                                  */
/* -------------------------------------------------------------------------- */

function polyCase(rng: Rng, level: Level, needUnique: boolean): Case {
  for (let i = 0; i < 400; i++) {
    let pc: PolyCase;
    if (level === 1 && rng.bool(0.4)) {
      const h = rng.intNZ(-3, 3);
      const sgn = rng.pick([1, 1, -1]);
      const p = polyFromDeriv([h], 2 * sgn * rng.int(1, 2), rng.int(-4, 4))!;
      pc = { p, dp: p.deriv(), roots: [h], lead: p.deriv().lead.toNumber() };
    } else if (level === 1) pc = randomCubic(rng, 1);
    else if (level === 2) pc = randomCubic(rng, 2);
    else pc = rng.bool(0.5) ? randomQuartic(rng, 3) : randomCubic(rng, 3);
    const c0 = rng.pick(pc.roots);
    const a = c0 - rng.int(1, 4);
    const b = c0 + rng.int(1, 4);
    if (Math.abs(a) > 6 || Math.abs(b) > 6 || b - a < 3) continue;
    if (pc.roots.some((x) => x === a || x === b)) continue;
    const inner = pc.roots.filter((x) => x > a && x < b);
    if (level === 1 && inner.length !== 1) continue;
    if (level >= 2 && rng.bool(0.5) && inner.length === pc.roots.length) continue; // a menudo, un número crítico queda fuera
    const { p, dp, roots, lead } = pc;
    const all = [a, ...inner, b].map((x) => p.eval(x));
    if (all.some((v) => v.abs().toNumber() > 300)) continue;
    const cc: Case = {
      fTex: p.toLatex('x'),
      fEx: p.toExpr(),
      dfEx: dp.toExpr(),
      evalF: (x) => p.eval(x),
      crit: roots,
      a,
      b,
      continuity: r`Como $f$ es un polinomio, es continua en todo $\mathbb{R}$, y en particular en el intervalo cerrado $${fmt.interval(a, b, true, true)}$.`,
      derive: [
        step(
          r`Deriva y halla los números críticos: un polinomio es derivable en todo $\mathbb{R}$, así que basta resolver $f'(x) = 0$.`,
          r`f'(x) = ${dp.toLatex('x')} = ${facLatex(lead, roots)} \;\Rightarrow\; ${roots.map((x) => `x = ${fmt.num(x)}`).join(r`,\ `)}`,
          { prompt: r`¿Cuál es $f'(x)$?`, answer: ans.expr(dp.toExpr()) },
        ),
      ],
    };
    if (needUnique) {
      const cs = candidates(cc).all;
      const M = best(cs, 1).v;
      const m = best(cs, -1).v;
      if (countAt(cs, M) > 1 || countAt(cs, m) > 1) continue;
    }
    return cc;
  }
  const p = polyFromDeriv([-1, 1], 3, 0)!;
  return {
    fTex: p.toLatex('x'),
    fEx: p.toExpr(),
    dfEx: p.deriv().toExpr(),
    evalF: (x) => p.eval(x),
    crit: [-1, 1],
    a: -2,
    b: 3,
    continuity: r`Como $f$ es un polinomio, es continua en el intervalo cerrado $[-2, 3]$.`,
    derive: [step(r`Deriva y resuelve $f'(x) = 0$.`, r`f'(x) = 3x^{2} - 3 = 3(x - 1)(x + 1) = 0`)],
  };
}

/** f(x) = x + m²/x en [a, b] con 0 < a < m < b, o f(x) = x/(x² + m²) en un intervalo con ±m cerca. */
function racionalCase(rng: Rng, level: Level): Case {
  const typeA = level === 1 ? true : rng.bool(0.5);
  if (typeA) {
    const m = rng.pick(level === 1 ? [2, 3] : [2, 3, 4]);
    const a = rng.int(1, m - 1);
    const b = m + rng.int(1, level === 1 ? 2 : 4);
    const m2 = m * m;
    return {
      fTex: r`x + \frac{${m2}}{x}`,
      fEx: `x + ${m2}/x`,
      dfEx: `1 - ${m2}/x^2`,
      evalF: (x) => x.add(f1(m2).div(x)),
      crit: [m],
      a,
      b,
      continuity: r`$f$ es continua en todos los reales salvo en $x = 0$, y $0$ no pertenece al intervalo $${fmt.interval(a, b, true, true)}$. Por lo tanto es continua en él.`,
      derive: [
        step(
          r`Deriva (escribe $\frac{${m2}}{x} = ${m2}x^{-1}$) y halla los números críticos. $f'$ no existe en $x = 0$, pero $0$ no está en el intervalo ni en el dominio.`,
          r`f'(x) = 1 - \frac{${m2}}{x^{2}} = \frac{x^{2} - ${m2}}{x^{2}} = 0 \;\Rightarrow\; x^{2} = ${m2} \;\Rightarrow\; x = \pm ${m}`,
          { prompt: r`¿Cuál es el número crítico **positivo**?`, answer: ans.num(m) },
        ),
      ],
    };
  }
  const m = rng.pick([1, 2, 3]);
  const m2 = m * m;
  const a = rng.pick([0, 0, -1, -2]) as number;
  const b = m + rng.int(1, 3);
  return {
    fTex: r`\frac{x}{x^{2} + ${m2}}`,
    fEx: `x/(x^2 + ${m2})`,
    dfEx: `(${m2} - x^2)/(x^2 + ${m2})^2`,
    evalF: (x) => x.div(x.mul(x).add(m2)),
    crit: [-m, m],
    a,
    b,
    continuity: r`El denominador $x^{2} + ${m2}$ nunca es cero, así que $f$ es continua en todo $\mathbb{R}$ y, en particular, en el intervalo $${fmt.interval(a, b, true, true)}$.`,
    derive: [
      step(
        r`Deriva con la regla del cociente. El denominador nunca se anula, así que $f'$ existe siempre y los números críticos son las soluciones de $f'(x) = 0$.`,
        r`f'(x) = \frac{\left(x^{2} + ${m2}\right) - x\cdot 2x}{\left(x^{2} + ${m2}\right)^{2}} = \frac{${m2} - x^{2}}{\left(x^{2} + ${m2}\right)^{2}} = 0 \;\Rightarrow\; x = \pm ${m}`,
        { prompt: r`¿Cuál es el numerador de $f'(x)$ simplificado?`, answer: ans.expr(`${m2} - x^2`, { form: 'expanded' }) },
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Pasos comunes                                                              */
/* -------------------------------------------------------------------------- */

function listFigure(c: Case, all: Cand[]) {
  return table({
    headers: [r`$x$`, r`Qué es`, r`$f(x)$`],
    rows: all.map((q) => [`$${fmt.num(q.x)}$`, q.kind === 'extremo' ? r`extremo del intervalo` : r`número crítico dentro`, `$${fmt.num(q.v)}$`]),
    alt: 'Tabla con los valores de equis que se evalúan, si son extremos del intervalo o números críticos, y el valor de la función en cada uno.',
  });
}

function methodSteps(c: Case, final: SolutionStep): SolutionStep[] {
  const { inner, outer, all } = candidates(c);
  const iv = interval(c);
  const mid = inner[0];
  const outTxt = outer.length
    ? r` ${outer.length === 1 ? 'El número crítico' : 'Los números críticos'} $${outer.map((x) => fmt.num(x)).join(',\\ ')}$ ${outer.length === 1 ? 'queda fuera' : 'quedan fuera'} del intervalo y se descarta${outer.length === 1 ? '' : 'n'}.`
    : '';
  const edgeCrit = c.crit.filter((x) => x === c.a || x === c.b);
  const edgeTxt = edgeCrit.length ? r` El número crítico $${edgeCrit.map((x) => fmt.num(x)).join(',\\ ')}$ coincide con un extremo del intervalo: no está dentro, pero ese extremo se evalúa de todos modos.` : '';
  return [
    step(r`${c.continuity} Por el teorema del valor extremo, $f$ tiene máximo y mínimo absolutos en $${iv}$, y se buscan entre los extremos del intervalo y los números críticos de su interior.`),
    ...c.derive,
    step(
      r`Quédate con los números críticos que están **dentro** del intervalo $(${c.a}, ${c.b})$.${outTxt}${edgeTxt}`,
      inner.length ? r`\text{dentro: } ${inner.map((x) => `x = ${fmt.num(x)}`).join(r`,\ `)}` : r`\text{ninguno dentro}`,
      { prompt: r`¿Cuántos números críticos están dentro del intervalo $(${c.a}, ${c.b})$?`, answer: ans.num(inner.length) },
    ),
    step(
      r`Evalúa $f$ en los dos extremos y en cada número crítico de adentro.`,
      all.map((q) => `f(${fmt.num(q.x)}) = ${fmt.num(q.v)}`).join(r`,\quad `),
      { prompt: r`¿Cuánto vale $f(${fmt.num(mid)})$?`, answer: ans.frac(c.evalF(f1(mid))) },
      listFigure(c, all),
    ),
    final,
  ];
}

const stmt = (c: Case, ask: string): string => r`Sea $f(x) = ${c.fTex}$ en el intervalo $${interval(c)}$. ${ask}`;

/* -------------------------------------------------------------------------- */
/*  Variantes                                                                  */
/* -------------------------------------------------------------------------- */

function valores(rng: Rng, level: Level): Problem {
  const c = level === 3 && rng.bool(0.4) ? racionalCase(rng, level) : level === 2 && rng.bool(0.15) ? racionalCase(rng, level) : polyCase(rng, level, false);
  const { all } = candidates(c);
  const M = best(all, 1);
  const m = best(all, -1);
  const num = (v: Frac) => (v.isInt() ? ans.num(v.toNumber()) : ans.frac(v));
  const traps: { answer: StudentAnswer; message: string }[] = [];
  const interior = all.filter((q) => q.kind === 'crítico');
  if (interior.length && (M.kind === 'extremo' || m.kind === 'extremo')) {
    const vals = interior.map((q) => q.v);
    const bM = vals.reduce((p, q) => (q.cmp(p) > 0 ? q : p));
    const bm = vals.reduce((p, q) => (q.cmp(p) < 0 ? q : p));
    if (!(bM.equals(M.v) && bm.equals(m.v))) {
      traps.push({
        answer: [bM.toExpr(), bm.toExpr()],
        message: r`Solo evaluaste los números críticos. El máximo o el mínimo absoluto también puede estar en un **extremo del intervalo**: evalúa $f(${c.a})$ y $f(${c.b})$ también.`,
      });
    }
  }
  return {
    variant: 'valores',
    statement: stmt(c, r`Halla el valor máximo absoluto y el valor mínimo absoluto de $f$ en ese intervalo. Escribe cada valor como entero o fracción simplificada.`),
    answer: ans.multi([
      [r`Máximo absoluto`, num(M.v)],
      [r`Mínimo absoluto`, num(m.v)],
    ]),
    oracle: [
      { kind: 'value', expr: c.fEx, at: { x: M.x }, part: 0 },
      { kind: 'value', expr: c.fEx, at: { x: m.x }, part: 1 },
    ],
    traps,
    seconds: level === 1 ? 120 : level === 2 ? 170 : 220,
    hints: [
      r`Método del intervalo cerrado: calcula $f$ en los dos extremos del intervalo y en los números críticos que están dentro; el mayor valor es el máximo y el menor es el mínimo.`,
      r`Halla los números críticos resolviendo $f'(x) = 0$, y descarta los que no estén dentro de $(${c.a}, ${c.b})$.`,
    ],
    solution: methodSteps(
      c,
      step(
        r`Compara los valores: el mayor es el máximo absoluto y el menor es el mínimo absoluto (se alcanzan en $x = ${fmt.num(M.x)}$ y en $x = ${fmt.num(m.x)}$).`,
        r`\text{máximo absoluto} = ${fmt.num(M.v)}, \qquad \text{mínimo absoluto} = ${fmt.num(m.v)}`,
      ),
    ),
  };
}

function puntos(rng: Rng, level: Level): Problem {
  const c = level === 3 && rng.bool(0.3) ? uniqueRacional(rng, level) : polyCase(rng, level, true);
  const { all } = candidates(c);
  const M = best(all, 1);
  const m = best(all, -1);
  return {
    variant: 'puntos',
    statement: stmt(c, r`Halla el punto donde $f$ alcanza su máximo absoluto y el punto donde alcanza su mínimo absoluto. Escribe cada punto como $(x, y)$.`),
    answer: ans.multi([
      [r`Máximo absoluto en`, ans.tuple([M.x, M.v.isInt() ? M.v.toNumber() : M.v], { brackets: 'paren' })],
      [r`Mínimo absoluto en`, ans.tuple([m.x, m.v.isInt() ? m.v.toNumber() : m.v], { brackets: 'paren' })],
    ]),
    oracle: [
      { kind: 'value', expr: c.fEx, at: { x: M.x }, part: 0, component: 1 },
      { kind: 'value', expr: c.fEx, at: { x: m.x }, part: 1, component: 1 },
    ],
    traps:
      M.x === M.v.toNumber() && m.x === m.v.toNumber()
        ? []
        : [
            {
              answer: [[String(M.v.toNumber()), String(M.x)], [String(m.v.toNumber()), String(m.x)]],
              message: r`Cuidado con el orden: el punto se escribe $(x, y)$, con primero el valor de $x$ y después el valor de $f(x)$.`,
            },
          ],
    seconds: level === 1 ? 130 : level === 2 ? 180 : 230,
    hints: [
      r`Evalúa $f$ en los extremos y en los números críticos del interior. El punto del máximo es $(x, f(x))$ con el mayor valor de $f$.`,
      r`Un número crítico fuera del intervalo $(${c.a}, ${c.b})$ no se considera.`,
    ],
    solution: methodSteps(
      c,
      step(
        r`El mayor valor de $f$ es $${fmt.num(M.v)}$ (en $x = ${fmt.num(M.x)}$) y el menor es $${fmt.num(m.v)}$ (en $x = ${fmt.num(m.x)}$). Escribe cada uno como punto $(x, y)$.`,
        r`\text{máximo absoluto: } ${fmt.point(M.x, M.v)}, \qquad \text{mínimo absoluto: } ${fmt.point(m.x, m.v)}`,
      ),
    ),
  };
}

/** Racional con máximo y mínimo únicos. */
function uniqueRacional(rng: Rng, level: Level): Case {
  for (let i = 0; i < 60; i++) {
    const c = racionalCase(rng, level);
    const cs = candidates(c).all;
    if (countAt(cs, best(cs, 1).v) === 1 && countAt(cs, best(cs, -1).v) === 1) return c;
  }
  return polyCase(rng, level, true);
}

function racional(rng: Rng, level: Level): Problem {
  const c = racionalCase(rng, level);
  const { all } = candidates(c);
  const M = best(all, 1);
  const m = best(all, -1);
  const num = (v: Frac) => (v.isInt() ? ans.num(v.toNumber()) : ans.frac(v));
  return {
    variant: 'racional',
    statement: stmt(c, r`Halla el valor máximo absoluto y el valor mínimo absoluto de $f$ en ese intervalo. Escribe cada valor como entero o fracción simplificada.`),
    answer: ans.multi([
      [r`Máximo absoluto`, num(M.v)],
      [r`Mínimo absoluto`, num(m.v)],
    ]),
    oracle: [
      { kind: 'value', expr: c.fEx, at: { x: M.x }, part: 0 },
      { kind: 'value', expr: c.fEx, at: { x: m.x }, part: 1 },
    ],
    traps: [],
    seconds: 200,
    hints: [
      r`Deriva con la regla del cociente (o con la regla de la potencia, si escribes $\frac{k}{x} = kx^{-1}$) y halla dónde $f'(x) = 0$.`,
      r`Evalúa $f$ en los extremos del intervalo y en los números críticos que estén dentro; compara, usando fracciones exactas.`,
    ],
    solution: methodSteps(
      c,
      step(
        r`Compara los valores: el mayor es el máximo absoluto y el menor es el mínimo absoluto.`,
        r`\text{máximo absoluto} = ${fmt.num(M.v)}, \qquad \text{mínimo absoluto} = ${fmt.num(m.v)}`,
      ),
    ),
  };
}

function candidatos(rng: Rng, level: Level): Problem {
  let c = polyCase(rng, level, false);
  // En el nivel 3 casi siempre hay un número crítico fuera del intervalo.
  for (let i = 0; i < 40 && level >= 2 && candidates(c).outer.length === 0; i++) c = polyCase(rng, level, false);
  const { inner, outer } = candidates(c);
  const set = [c.a, ...inner, c.b];
  const traps: { answer: StudentAnswer; message: string }[] = [
    { answer: csv(inner), message: r`También se evalúa $f$ en los **extremos** del intervalo, $x = ${c.a}$ y $x = ${c.b}$: el máximo o el mínimo pueden estar ahí.` },
  ];
  if (outer.length) {
    traps.push({
      answer: csv([...set, ...outer]),
      message: r`Un número crítico que queda fuera de $${interval(c)}$ no se evalúa: solo cuentan los que están dentro del intervalo.`,
    });
  }
  const dfEx = c.dfEx;
  return {
    variant: 'candidatos',
    statement: r`Para hallar el máximo y el mínimo absolutos de $f(x) = ${c.fTex}$ en el intervalo $${interval(c)}$ con el método del intervalo cerrado, ¿en qué valores de $x$ hay que evaluar $f$? Escribe todos, separados por comas.`,
    answer: ans.set(set, { label: 'x' }),
    oracle: { kind: 'roots', lhs: `(x - (${c.a}))*(x - (${c.b}))*(${dfEx})` },
    traps,
    seconds: level === 1 ? 90 : 120,
    hints: [
      r`Los candidatos son los dos extremos del intervalo y los números críticos de $f$ que estén **dentro** de él.`,
      r`Halla los números críticos resolviendo $f'(x) = 0$ y revisa cuáles cumplen $${c.a} < x < ${c.b}$.`,
    ],
    solution: [
      ...c.derive,
      step(
        r`Revisa cuáles números críticos están dentro del intervalo $(${c.a}, ${c.b})$.${outer.length ? r` Los que quedan fuera no se evalúan.` : ''}`,
        inner.length ? r`\text{dentro: } ${inner.map((x) => `x = ${fmt.num(x)}`).join(r`,\ `)}` : r`\text{ninguno dentro}`,
        { prompt: r`¿Cuántos números críticos están dentro del intervalo $(${c.a}, ${c.b})$?`, answer: ans.num(inner.length) },
      ),
      step(r`Agrega los dos extremos del intervalo: siempre se evalúan, porque el máximo o el mínimo pueden estar ahí. Hay que evaluar $f$ en estos valores.`, r`${[c.a, ...inner, c.b].map((x) => `x = ${fmt.num(x)}`).join(r`,\ `)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'analisis-funciones/extremos-absolutos',

  lesson: {
    intro: r`Si $f$ es continua en un intervalo cerrado $[a, b]$, el **teorema del valor extremo** garantiza que $f$ alcanza un máximo absoluto y un mínimo absoluto. El **método del intervalo cerrado** los encuentra: evalúas $f$ en los extremos del intervalo y en los números críticos que están dentro, y comparas. El mayor valor es el máximo absoluto y el menor, el mínimo absoluto.`,

    visual: {
      text: r`La curva \azul{azul} es $f(x) = x^{3} - 3x^{2} - 9x$ en el intervalo $[-2, 6]$. Los candidatos son los dos \naranja{extremos del intervalo} y los \verde{números críticos de adentro}. Al comparar la altura de cada candidato, el punto más alto es el \rojo{máximo absoluto} y el más bajo es el \rojo{mínimo absoluto}. Fíjate que el máximo ocurre en un **extremo** del intervalo, no en un número crítico: por eso no basta con mirar $f'(x) = 0$. En la tabla, el número crítico $x = -1$ también es candidato, pero su altura no gana.`,
      figures: [
        {
          figure: graph({
            x: [-3, 7],
            y: [-35, 60],
            fns: [{ expr: 'x^3 - 3x^2 - 9x', color: 'azul', domain: [-2, 6] }],
            points: [
              { x: -2, y: -2, color: 'naranja', label: r`(-2,\,-2)` },
              { x: -1, y: 5, color: 'verde', label: r`(-1,\,5)` },
              { x: 3, y: -27, color: 'rojo', label: r`\text{mín. absoluto}` },
              { x: 6, y: 54, color: 'rojo', label: r`\text{máx. absoluto}` },
            ],
            vlines: [
              { at: -2, color: 'naranja', dashed: true },
              { at: 6, color: 'naranja', dashed: true },
            ],
            alt: 'Gráfica de una cúbica entre equis igual a menos dos y equis igual a seis. Sube hasta equis igual a menos uno, baja hasta un mínimo en equis igual a tres y sube hasta el extremo derecho, que es el punto más alto. Hay puntos marcados en los extremos del intervalo y en los dos números críticos.',
          }),
          caption: r`Máximo absoluto en el extremo $x = 6$ (valor $54$); mínimo absoluto en el número crítico $x = 3$ (valor $-27$).`,
        },
        {
          figure: table({
            headers: [r`Candidato $x$`, r`Qué es`, r`$f(x)$`],
            rows: [
              [r`$-2$`, r`\naranja{extremo}`, r`$-2$`],
              [r`$-1$`, r`\verde{número crítico}`, r`$5$`],
              [r`$3$`, r`\verde{número crítico}`, r`$-27$ (el menor)`],
              [r`$6$`, r`\naranja{extremo}`, r`$54$ (el mayor)`],
            ],
            alt: 'Tabla de cuatro candidatos: menos dos, menos uno, tres y seis, con los valores de la función menos dos, cinco, menos veintisiete y cincuenta y cuatro.',
          }),
          caption: r`Se evalúan los cuatro candidatos y se compara: el mayor es $54$ y el menor es $-27$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que recorres un sendero que empieza en un punto fijo y termina en otro punto fijo, y quieres saber cuál es el lugar más alto y el más bajo de todo el recorrido. Eso es buscar el máximo y el mínimo absolutos en un intervalo cerrado. ' +
        'Si la función es continua, siempre existen. Y para encontrarlos hay un método de cuatro pasos. ' +
        'Primero, derivas y encuentras los números críticos. Segundo, te quedas solo con los que caen dentro del intervalo. ' +
        'Tercero, evalúas la función en esos números críticos y también en los dos extremos del intervalo. ' +
        'Cuarto, comparas todos los resultados: el más grande es el máximo absoluto, y el más pequeño es el mínimo absoluto. ' +
        'Dos cuidados importantes. No olvides los extremos del intervalo, porque ahí puede estar el máximo o el mínimo. Y no evalúes los números críticos que quedaron fuera del intervalo. ' +
        'La respuesta final es un valor de la función, la altura.',
      mnemonic: 'Extremos más críticos de adentro: evalúa todos y compara.',
      selfTalk: '¿Por qué hay que evaluar los extremos del intervalo aunque la derivada ahí no valga cero, y por qué se ignoran los números críticos que quedan fuera?',
    },

    reading: {
      text: r`**Teorema del valor extremo.** Si $f$ es continua en el intervalo cerrado $[a, b]$, entonces existen $c_1, c_2 \in [a, b]$ tales que $f(c_1) \le f(x) \le f(c_2)$ para todo $x \in [a, b]$. Así, $f(c_1)$ es el mínimo absoluto y $f(c_2)$ el máximo absoluto.

**Método del intervalo cerrado.**

1. Comprueba que $f$ es continua en $[a, b]$.
2. Halla los números críticos de $f$ en el intervalo abierto $(a, b)$.
3. Calcula $f(a)$, $f(b)$ y el valor de $f$ en cada número crítico de $(a, b)$.
4. El mayor de esos valores es el **máximo absoluto**; el menor es el **mínimo absoluto**.

**Notas.**

- Los números críticos fuera de $(a, b)$ no se evalúan.
- El máximo (o el mínimo) puede alcanzarse en más de un punto si hay empates.
- Sin continuidad o sin intervalo cerrado, el teorema no garantiza nada: $f(x) = x$ en $(0, 1)$ no tiene máximo ni mínimo.
- No hace falta decidir si un número crítico es máximo o mínimo local: solo se comparan los valores.
- Se pide a menudo el *valor* del extremo, que es una altura $f(x)$, o el *punto* $(x, f(x))$ donde ocurre.`,
      terms: [
        { term: 'Máximo absoluto', def: r`El mayor valor que toma $f$ en el intervalo: $f(c) \ge f(x)$ para todo $x$ del intervalo.` },
        { term: 'Mínimo absoluto', def: r`El menor valor que toma $f$ en el intervalo: $f(c) \le f(x)$ para todo $x$ del intervalo.` },
        { term: 'Intervalo cerrado', def: r`Intervalo $[a, b]$ que incluye sus dos extremos.` },
      ],
    },

    kinesthetic: {
      activity: r`En la gráfica de $f(x) = x^{3} - 3x^{2} - 9x$, el intervalo empieza en $x = -2$ y termina en $x = b$, que tú mueves. **Predice** primero: si $b = 2$, ¿cuál candidato crees que da el máximo absoluto? Luego mueve $b$ de $0$ a $6$ y observa las lecturas de $f$ en los candidatos. Anota el valor de $b$ donde el número crítico $x = 3$ deja de estar fuera del intervalo y empieza a competir, y el valor de $b$ donde el extremo derecho pasa a ser el máximo. ¿Qué candidato gana cuando $b = 6$?`,
      explore: {
        params: [{ name: 'b', label: 'b', min: 0, max: 6, step: 1, value: 2 }],
        graph: graph({
          x: [-3, 7],
          y: [-35, 60],
          fns: [{ expr: 'x^3 - 3x^2 - 9x', color: 'azul' }],
          points: [
            { x: -2, y: -2, color: 'naranja' },
            { x: -1, y: 5, color: 'verde' },
            { x: 3, y: -27, color: 'verde' },
            { x: 'b', y: 'b^3 - 3b^2 - 9b', color: 'rojo' },
          ],
          vlines: [
            { at: -2, color: 'naranja', dashed: true },
            { at: 'b', color: 'rojo', dashed: true },
          ],
          alt: 'Gráfica de una cúbica en azul con dos rectas verticales punteadas: una fija en equis igual a menos dos y otra móvil en equis igual a be. Puntos de colores marcan los extremos del intervalo y los números críticos.',
        }),
        readouts: [
          { label: r`$f(-2)$ (extremo izquierdo)`, expr: '-8 - 12 + 18', decimals: 0 },
          { label: r`$f(-1)$ (número crítico)`, expr: '5', decimals: 0 },
          { label: r`$f(3)$ (número crítico; solo cuenta si $b > 3$)`, expr: '-27', decimals: 0 },
          { label: r`$f(b)$ (extremo derecho)`, expr: 'b^3 - 3b^2 - 9b', decimals: 0 },
        ],
        prompt: r`Mueve $b$ y compara las cuatro lecturas. Recuerda: el número crítico \verde{$x = 3$} solo entra en la comparación cuando está dentro del intervalo, es decir, si $b > 3$.`,
      },
    },

    formulas: [
      r`\text{máx. absoluto} = \max\{\,f(a),\ f(b),\ f(c_1),\dots,f(c_k)\,\}`,
      r`\text{mín. absoluto} = \min\{\,f(a),\ f(b),\ f(c_1),\dots,f(c_k)\,\}`,
      r`c_i \text{ número crítico de } f \text{ con } a < c_i < b`,
    ],

    mistakes: [
      {
        wrong: r`$f(x) = x^{3} - 3x^{2} - 9x$ en $[-2, 6]$: «solo evalúo en $x = -1$ y $x = 3$»`,
        right: r`Evalúa también $f(-2)$ y $f(6)$: el máximo absoluto es $f(6) = 54$.`,
        why: r`Los extremos del intervalo son candidatos aunque $f'$ no valga cero ahí. Un máximo absoluto puede estar en un extremo.`,
      },
      {
        wrong: r`En $[0, 2]$ evalúo $f$ en $x = 3$ porque $f'(3) = 0$`,
        right: r`$x = 3$ no está en $[0, 2]$: no se evalúa.`,
        why: r`Solo cuentan los números críticos dentro del intervalo. Fuera de él, $f$ ni siquiera está en consideración.`,
      },
      {
        wrong: r`«El máximo absoluto es $x = 6$»`,
        right: r`El máximo absoluto es $54$, y se alcanza en $x = 6$.`,
        why: r`El máximo es un valor de $f$ (una altura). El $x$ solo indica dónde ocurre.`,
      },
    ],

    realWorld: r`Para saber la mayor y la menor temperatura de un día, la máxima altura de un balón durante un tiro o el menor costo entre dos fechas, se analiza una función en un intervalo cerrado: se comparan los valores en los extremos y en los puntos donde la razón de cambio es cero.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'puntos':
        return puntos(rng, level);
      case 'racional':
        return racional(rng, level);
      case 'candidatos':
        return candidatos(rng, level);
      default:
        return valores(rng, level);
    }
  },
});

