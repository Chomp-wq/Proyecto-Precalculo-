/**
 * Concavidad y puntos de inflexión con la segunda derivada.
 */
import { defineTopic, r, ans, step, fmt, graph, Poly } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { buildPieces, facLatex, signTable, testPoint, unionEx, unionTex, where, type Piece } from './_analisis-funciones-a';

const VARIANTS = ['intervalos', 'inflexion', 'punto-inflexion', 'racional', 'reconocer'] as const;
type Variant = (typeof VARIANTS)[number];

const eqList = (xs: number[]): string => xs.map((v) => `x = ${fmt.num(v)}`).join(r`,\ `);
const csv = (xs: number[]): string => xs.join(', ');
/** Para el oráculo: se divide entre 1000 porque el arnés descarta valores mayores que 1e12. */
const scaled = (e: string): string => `(${e})/1000`;

interface Case {
  p: Poly;
  d1: Poly;
  d2: Poly;
  /** Raíces (con multiplicidad) de f″. */
  roots: number[];
  lead: number;
}

/** Construye f a partir de f″ = lead·∏(x − rᵢ), integrando dos veces y sumando un término lineal. */
function build(roots: number[], lead: number, b: number, c: number): Case {
  const d2 = Poly.fromRoots(roots, lead);
  const p = d2.integ().integ().add(Poly.of(b, c));
  return { p, d1: p.deriv(), d2, roots, lead };
}

function twoDistinct(rng: Rng, spread: number): [number, number] {
  const u = rng.int(-spread, spread - 1);
  return [u, u + rng.int(1, 4)];
}

/** Polinomio con uno o dos puntos de inflexión según el nivel. */
function randomCase(rng: Rng, level: Level, forceTwo = false): Case {
  const b = rng.int(-4, 4);
  const c = rng.int(-6, 6);
  if (level === 1 && !forceTwo) {
    const a = rng.pick([1, 2, -1, -2]);
    return build([rng.int(-3, 3)], 6 * a, b, c);
  }
  if (level === 2 && !forceTwo && rng.bool(0.55)) {
    const a = rng.pick([1, 2, -1, -2, 3, -3]);
    return build([rng.int(-4, 4)], 6 * a, b, c);
  }
  const a = rng.pick(level === 3 ? [1, -1, 2, -2] : [1, -1]);
  return build(twoDistinct(rng, 3), 12 * a, b, c);
}

function piecesOf(cs: Case): Piece[] {
  const distinct = [...new Set(cs.roots)].sort((u, v) => u - v);
  return buildPieces(distinct, (t) => cs.d2.eval(t).sign());
}

function baseSteps(cs: Case, pieces: Piece[], tail: SolutionStep[]): SolutionStep[] {
  const { d1, d2, roots, lead } = cs;
  const first = pieces[0];
  const t0 = testPoint(first.lo, first.hi);
  return [
    step(r`Deriva dos veces: la concavidad la da el signo de $f''$.`, r`f'(x) = ${d1.toLatex('x')}, \qquad f''(x) = ${d2.toLatex('x')}`, {
      prompt: r`¿Cuál es $f''(x)$?`,
      answer: ans.expr(d2.toExpr()),
    }),
    step(r`Resuelve $f''(x) = 0$ para hallar dónde puede cambiar la concavidad.`, r`${d2.toLatex('x')} = ${facLatex(lead, roots)} = 0 \;\Rightarrow\; ${eqList(roots)}`, roots.length > 1 ? { prompt: r`¿Cuál es la mayor solución?`, answer: ans.num(roots[roots.length - 1]) } : undefined),
    step(
      r`Esos valores dividen la recta en intervalos. Evalúa $f''$ en un valor de prueba de cada uno.`,
      undefined,
      { prompt: r`¿Cuánto vale $f''(${fmt.num(t0)})$ (valor de prueba en $${fmt.interval(first.lo, first.hi)}$)?`, answer: ans.num(d2.eval(t0).toNumber()) },
      signTable({ pieces, fn: (x) => d2.eval(x), symbol: `f''`, pos: r`cóncava hacia arriba $\cup$`, neg: r`cóncava hacia abajo $\cap$`, last: r`Concavidad` }),
    ),
    ...tail,
  ];
}

const HINT_SIGN = r`Donde $f''(x) > 0$ la gráfica es cóncava hacia arriba (como una taza $\cup$) y donde $f''(x) < 0$ es cóncava hacia abajo (como una tapa $\cap$).`;

/* -------------------------------------------------------------------------- */
/*  Variante 1: intervalos de concavidad                                       */
/* -------------------------------------------------------------------------- */

function intervalos(rng: Rng, level: Level): Problem {
  const cs = randomCase(rng, level);
  const pieces = piecesOf(cs);
  const up = where(pieces, 1);
  const down = where(pieces, -1);
  return {
    variant: 'intervalos',
    statement: r`Sea $f(x) = ${cs.p.toLatex('x')}$. Halla los intervalos donde la gráfica de $f$ es cóncava hacia arriba y donde es cóncava hacia abajo. Escribe intervalos abiertos (si hay varios, únelos con $\cup$).`,
    answer: ans.multi([
      [r`Cóncava hacia arriba en`, ans.interval(unionEx(up))],
      [r`Cóncava hacia abajo en`, ans.interval(unionEx(down))],
    ]),
    oracle: [
      { kind: 'sign', expr: scaled(cs.d2.toExpr()), is: '>0', part: 0 },
      { kind: 'sign', expr: scaled(cs.d2.toExpr()), is: '<0', part: 1 },
    ],
    traps: [{ answer: [unionEx(down), unionEx(up)], message: r`Están cambiados: $f'' > 0$ significa cóncava hacia **arriba** y $f'' < 0$ cóncava hacia **abajo**.` }],
    seconds: level === 1 ? 110 : 160,
    hints: [HINT_SIGN, r`Halla $f''(x)$, resuélvela igual a cero y prueba un valor en cada intervalo que queda.`],
    solution: baseSteps(cs, pieces, [
      step(r`Cóncava hacia arriba donde $f''(x) > 0$ y hacia abajo donde $f''(x) < 0$.`, r`\cup: ${unionTex(up)}; \qquad \cap: ${unionTex(down)}`),
    ]),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: números donde hay inflexión                                    */
/* -------------------------------------------------------------------------- */

function inflexion(rng: Rng, level: Level): Problem {
  const noInfl = level === 3 && rng.bool(0.35);
  if (noInfl) {
    // f″ = 12a(x − u)²: f″ = 0 en u pero la concavidad no cambia
    const a = rng.pick([1, -1, 2]);
    const u = rng.int(-3, 3);
    const cs = build([u, u], 12 * a, rng.int(-4, 4), rng.int(-5, 5));
    const upAll = a > 0;
    return {
      variant: 'inflexion',
      statement: r`Sea $f(x) = ${cs.p.toLatex('x')}$. Halla los valores de $x$ donde $f$ tiene un punto de inflexión. Si no tiene ninguno, indica que no tiene solución.`,
      answer: ans.noSolution(),
      traps: [{ answer: csv([u]), message: r`Que $f''(${u}) = 0$ no basta: la concavidad debe **cambiar** a ambos lados de $x = ${u}$. Revisa el signo de $f''$ antes y después.` }],
      seconds: 150,
      hints: [r`Un punto de inflexión necesita dos cosas: $f''(c) = 0$ (o no existe) y que $f''$ **cambie de signo** en $c$.`, r`Fíjate en el factor repetido de $f''(x)$: ¿cambia el signo al pasar por su raíz?`],
      solution: [
        step(r`Deriva dos veces.`, r`f'(x) = ${cs.d1.toLatex('x')}, \qquad f''(x) = ${cs.d2.toLatex('x')}`, { prompt: r`¿Cuál es $f''(x)$?`, answer: ans.expr(cs.d2.toExpr()) }),
        step(r`Resuelve $f''(x) = 0$.`, r`${cs.d2.toLatex('x')} = ${facLatex(cs.lead, cs.roots)} = 0 \;\Rightarrow\; x = ${u}`),
        step(
          r`Comprueba si $f''$ cambia de signo en $x = ${u}$. El factor $\left(${u === 0 ? 'x' : fmt.linear(1, -u, 'x')}\right)^{2}$ es siempre positivo (o cero), así que $f''$ tiene el mismo signo a los dos lados.`,
          r`f''(x) ${upAll ? '\\ge' : '\\le'} 0 \text{ para todo } x`,
          { prompt: r`¿El signo de $f''$ cambia al pasar por $x = ${u}$?`, answer: ans.choice([r`Sí`, r`No`, r`Depende del valor de prueba`], 1, { fixedOrder: true }) },
        ),
        step(r`La concavidad es siempre hacia ${upAll ? 'arriba' : 'abajo'}: **no hay punto de inflexión**, aunque $f''(${u}) = 0$.`),
      ],
    };
  }
  const cs = randomCase(rng, level);
  const pieces = piecesOf(cs);
  const distinct = [...new Set(cs.roots)].sort((u, v) => u - v);
  const t0 = testPoint(pieces[0].lo, pieces[0].hi);
  return {
    variant: 'inflexion',
    statement: r`Sea $f(x) = ${cs.p.toLatex('x')}$. Halla los valores de $x$ donde $f$ tiene un punto de inflexión.${level === 3 ? ' Si no tiene ninguno, indica que no tiene solución.' : ''} Si hay varios, sepáralos con comas.`,
    answer: ans.set(distinct, { label: 'x' }),
    oracle: [{ kind: 'roots', lhs: scaled(cs.d2.toExpr()) }],
    traps: [{ answer: csv(distinct.map((v) => v + 1)), message: r`Esos valores no anulan $f''$. Resuelve $f''(x) = 0$ con cuidado.` }].filter((t) => t.answer !== csv(distinct)),
    seconds: level === 1 ? 100 : 150,
    hints: [r`Un punto de inflexión es donde cambia la concavidad: ahí $f''(x) = 0$ y $f''$ cambia de signo.`, r`Resuelve $f''(x) = 0$ y comprueba, con un valor de prueba a cada lado, que el signo de $f''$ sí cambia.`],
    solution: [
      step(r`Deriva dos veces.`, r`f'(x) = ${cs.d1.toLatex('x')}, \qquad f''(x) = ${cs.d2.toLatex('x')}`, { prompt: r`¿Cuál es $f''(x)$?`, answer: ans.expr(cs.d2.toExpr()) }),
      step(r`Resuelve $f''(x) = 0$: son los candidatos a inflexión.`, r`${cs.d2.toLatex('x')} = ${facLatex(cs.lead, cs.roots)} = 0 \;\Rightarrow\; ${eqList(distinct)}`),
      step(
        r`Comprueba que $f''$ **cambia de signo** en cada candidato, evaluándola a cada lado.`,
        undefined,
        { prompt: r`¿Cuánto vale $f''(${fmt.num(t0)})$?`, answer: ans.num(cs.d2.eval(t0).toNumber()) },
        signTable({ pieces, fn: (x) => cs.d2.eval(x), symbol: `f''`, pos: r`cóncava hacia arriba $\cup$`, neg: r`cóncava hacia abajo $\cap$`, last: r`Concavidad` }),
      ),
      step(r`El signo cambia en cada valor, así que todos son puntos de inflexión.`, r`${eqList(distinct)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: punto de inflexión completo                                    */
/* -------------------------------------------------------------------------- */

function puntoInflexion(rng: Rng, level: Level): Problem {
  const two = level === 3;
  const cs = two ? randomCase(rng, 3, true) : randomCase(rng, level === 1 ? 1 : 1);
  const xs = [...new Set(cs.roots)].sort((u, v) => u - v);
  const pts = xs.map((x) => ({ x, y: cs.p.eval(x) }));
  const yTxt = (y: { isInt(): boolean; toNumber(): number }): number => y.toNumber();
  const answer = two
    ? ans.multi(pts.map((pt, i) => [i === 0 ? r`Punto de inflexión de la izquierda` : r`Punto de inflexión de la derecha`, ans.tuple([pt.x, yTxt(pt.y)], { brackets: 'paren' })]))
    : ans.tuple([pts[0].x, yTxt(pts[0].y)], { brackets: 'paren' });
  const fEx = cs.p.toExpr();
  return {
    variant: 'punto-inflexion',
    statement: r`Sea $f(x) = ${cs.p.toLatex('x')}$. Halla ${two ? 'los puntos' : 'el punto'} de inflexión de su gráfica, como ${two ? 'pares' : 'par'} ordenado${two ? 's' : ''} $(x, y)$.`,
    answer,
    oracle: two
      ? pts.map((pt, i) => ({ kind: 'value' as const, expr: fEx, at: { x: pt.x }, part: i, component: 1 }))
      : [{ kind: 'value' as const, expr: fEx, at: { x: pts[0].x }, component: 1 }],
    traps: two ? [] : [{ answer: [String(yTxt(pts[0].y)), String(pts[0].x)], message: r`Escribe primero la coordenada $x$ y luego la $y$: el punto es $(x, f(x))$.` }].filter((t) => t.answer[0] !== t.answer[1]),
    seconds: level === 1 ? 130 : 200,
    hints: [r`Halla $f''(x)$ y resuélvela igual a cero; comprueba que $f''$ cambia de signo.`, r`El punto es $(c, f(c))$: sustituye cada $c$ en la función **original**.`],
    solution: [
      step(r`Deriva dos veces.`, r`f'(x) = ${cs.d1.toLatex('x')}, \qquad f''(x) = ${cs.d2.toLatex('x')}`, { prompt: r`¿Cuál es $f''(x)$?`, answer: ans.expr(cs.d2.toExpr()) }),
      step(r`Resuelve $f''(x) = 0$. Como $f''$ cambia de signo en ${two ? 'cada solución' : 'la solución'}, hay ${two ? 'dos puntos' : 'un punto'} de inflexión.`, r`${cs.d2.toLatex('x')} = ${facLatex(cs.lead, cs.roots)} = 0 \;\Rightarrow\; ${eqList(xs)}`),
      step(
        r`Calcula la coordenada $y$ sustituyendo en $f$.`,
        pts.map((pt) => r`f(${fmt.num(pt.x)}) = ${fmt.num(pt.y)}`).join(r`, \qquad `),
        { prompt: r`¿Cuánto vale $f(${fmt.num(xs[xs.length - 1])})$?`, answer: ans.num(pts[pts.length - 1].y.toNumber()) },
      ),
      step(r`Escribe ${two ? 'los puntos' : 'el punto'}.`, pts.map((pt) => `(${fmt.num(pt.x)},\\ ${fmt.num(pt.y)})`).join(r`, \qquad `)),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: racional k/(x − h) + m·x                                       */
/* -------------------------------------------------------------------------- */

function racional(rng: Rng, level: Level): Problem {
  const k = rng.pick(level === 1 ? [1, 2, -1, -2] : [1, 2, 3, 4, -1, -2, -3]);
  const h = level === 1 ? 0 : rng.int(-3, 3);
  const m = level === 3 ? rng.int(-3, 3) : level === 2 ? rng.pick([0, 1, 2, -1]) : 0;
  const den = h === 0 ? 'x' : fmt.linear(1, -h, 'x');
  const fTex = `${k < 0 ? '-' : ''}\\frac{${Math.abs(k)}}{${den}}${m === 0 ? '' : ` ${m < 0 ? '-' : '+'} ${Math.abs(m) === 1 ? '' : Math.abs(m)}x`}`;
  const kTex = k < 0 ? '-' : '';
  const kAbs = Math.abs(k) === 1 ? '' : String(Math.abs(k));
  const posSide = k > 0 ? 'right' : 'left'; // f″ = 2k/(x−h)³ > 0 hacia la derecha si k > 0
  const hh = h;
  const up = posSide === 'right' ? fmt.interval(hh, 'inf') : fmt.interval('-inf', hh);
  const down = posSide === 'right' ? fmt.interval('-inf', hh) : fmt.interval(hh, 'inf');
  const upEx = posSide === 'right' ? `(${hh}, inf)` : `(-inf, ${hh})`;
  const downEx = posSide === 'right' ? `(-inf, ${hh})` : `(${hh}, inf)`;
  const powTex = h === 0 ? 'x' : `\\left(${den}\\right)`;
  // Mismo signo que f″ = 2k/(x − h)³ (para x ≠ h) pero sin decaer a 0 en x = ±10⁴, donde el arnés lo confundiría con 0.
  const d2Ex = `${k}*(x - (${h}))`;
  const mid = `${2 * k}`;
  const c1 = -k;
  const cTerm = `${Math.abs(c1) === 1 ? '' : Math.abs(c1)}${powTex}^{-2}`;
  const dTex = m === 0 ? `${c1 < 0 ? '-' : ''}${cTerm}` : `${m} ${c1 < 0 ? '-' : '+'} ${cTerm}`;
  const t = h + (posSide === 'right' ? 1 : -1);
  return {
    variant: 'racional',
    statement: r`Sea $f(x) = ${fTex}$. Halla los intervalos donde la gráfica de $f$ es cóncava hacia arriba y donde es cóncava hacia abajo (recuerda que $f$ no está definida en $x = ${h}$). Escribe intervalos abiertos.`,
    answer: ans.multi([
      [r`Cóncava hacia arriba en`, ans.interval(upEx)],
      [r`Cóncava hacia abajo en`, ans.interval(downEx)],
    ]),
    oracle: [
      { kind: 'sign', expr: d2Ex, is: '>0', part: 0 },
      { kind: 'sign', expr: d2Ex, is: '<0', part: 1 },
    ],
    traps: [{ answer: [downEx, upEx], message: r`Están cambiados: $f'' > 0$ es cóncava hacia **arriba** y $f'' < 0$ cóncava hacia **abajo**.` }],
    seconds: level === 1 ? 130 : 170,
    hints: [r`Escribe $f(x) = ${kTex}${kAbs}${powTex}^{-1}${m === 0 ? '' : ` ${m < 0 ? '-' : '+'} ${Math.abs(m) === 1 ? '' : Math.abs(m)}x`}$ y deriva dos veces con la regla de la potencia.`, r`Resuelve $f''(x) = 0$: ¿tiene solución? El valor $x = ${h}$ no está en el dominio, pero divide la recta en dos intervalos.`],
    solution: [
      step(r`Reescribe con exponente negativo y deriva con la regla de la potencia.`, r`f'(x) = ${dTex}`, {
        prompt: r`¿Cuál es el coeficiente de $${powTex}^{-3}$ en $f''(x)$?`,
        answer: ans.num(2 * k),
      }),
      step(r`Deriva otra vez.`, r`f''(x) = ${2 * k}${powTex}^{-3} = \frac{${mid}}{${powTex}^{3}}`),
      step(
        r`$f''(x)$ nunca vale $0$ (el numerador es la constante $${mid}$), y $x = ${h}$ no está en el dominio. Solo el signo del denominador $${powTex}^{3}$ decide: es positivo si $x > ${h}$ y negativo si $x < ${h}$.`,
        undefined,
        { prompt: r`¿Cuál es el signo de $f''(${t})$?`, answer: ans.choice([r`Positivo`, r`Negativo`, r`Cero`], (k > 0) === (t > h) ? 0 : 1, { fixedOrder: true }) },
      ),
      step(
        r`Con $f''(x) > 0$ la gráfica es cóncava hacia arriba, y con $f''(x) < 0$ hacia abajo. No hay punto de inflexión, porque $x = ${h}$ no está en el dominio.`,
        r`\cup: ${up}; \qquad \cap: ${down}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 5: reconocer la gráfica                                           */
/* -------------------------------------------------------------------------- */

function reconocer(rng: Rng, level: Level): Problem {
  const k = rng.pick([0.3, 0.4, 0.5]);
  const w = 3;
  // Rama de parábola en [0, 3]: (signo de f′, signo de f″)
  const shapes: { fp: 1 | -1; fpp: 1 | -1; expr: string }[] = [
    { fp: 1, fpp: 1, expr: `${k}*x^2 - 2` },
    { fp: 1, fpp: -1, expr: `2 - ${k}*(x - ${w})^2` },
    { fp: -1, fpp: 1, expr: `${k}*(x - ${w})^2 - 2` },
    { fp: -1, fpp: -1, expr: `2 - ${k}*x^2` },
  ];
  const target = rng.int(0, 3);
  const sh = shapes[target];
  const word1 = sh.fp > 0 ? 'creciente' : 'decreciente';
  const word2 = sh.fpp > 0 ? 'cóncava hacia arriba' : 'cóncava hacia abajo';
  const desc =
    level === 1
      ? r`$f$ es ${word1} y ${word2} en el intervalo $[0, 3]$`
      : level === 2
        ? r`$f'(x) ${sh.fp > 0 ? '>' : '<'} 0$ y $f''(x) ${sh.fpp > 0 ? '>' : '<'} 0$ en todo el intervalo abierto $(0, 3)$`
        : r`$f'(x) ${sh.fp > 0 ? '>' : '<'} 0$ y $f''(x) ${sh.fpp > 0 ? '>' : '<'} 0$ en $(0, 3)$, con $f'(1.5) = ${sh.fp > 0 ? '' : '-'}${fmt.num(Math.abs(2 * k * 1.5))}$`;
  const opts = shapes.map((s) => ({
    figure: graph({
      x: [-0.5, 3.5],
      y: [-3, 3],
      fns: [{ expr: s.expr, color: 'azul' as const, domain: [0, 3] as [number, number] }],
      alt: `Curva que ${s.fp > 0 ? 'sube' : 'baja'} de izquierda a derecha y se curva hacia ${s.fpp > 0 ? 'arriba, como una taza' : 'abajo, como una tapa'}.`,
    }),
  }));
  const kind = (s: (typeof shapes)[number]): string => `${s.fp > 0 ? 'sube' : 'baja'} y se curva hacia ${s.fpp > 0 ? 'arriba' : 'abajo'}`;
  return {
    variant: 'reconocer',
    statement: r`Una función $f$ cumple que ${desc}. ¿Cuál de las gráficas puede ser la de $f$?`,
    answer: ans.choice(opts, target, { fixedOrder: false }),
    seconds: 60,
    hints: [r`$f'$ dice si la gráfica sube ($f' > 0$) o baja ($f' < 0$). $f''$ dice cómo se curva: como una taza $\cup$ ($f'' > 0$) o como una tapa $\cap$ ($f'' < 0$).`, r`Descarta primero las gráficas que suben (o bajan) cuando no deben, y luego revisa la curvatura.`],
    solution: [
      step(r`Interpreta $f'$: ${sh.fp > 0 ? r`como $f' > 0$, la gráfica **sube** de izquierda a derecha` : r`como $f' < 0$, la gráfica **baja** de izquierda a derecha`}. Quedan dos opciones.`),
      step(r`Interpreta $f''$: ${sh.fpp > 0 ? r`como $f'' > 0$, la gráfica es **cóncava hacia arriba** (forma de taza $\cup$)` : r`como $f'' < 0$, la gráfica es **cóncava hacia abajo** (forma de tapa $\cap$)`}.`),
      step(r`La única gráfica que ${kind(sh)} es la correcta.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'analisis-funciones/concavidad',

  lesson: {
    intro: r`La segunda derivada dice **cómo se curva** la gráfica. Si $f''(x) > 0$, $f'$ crece y la gráfica es **cóncava hacia arriba** (como una taza $\cup$); si $f''(x) < 0$, es **cóncava hacia abajo** (como una tapa $\cap$). Un **punto de inflexión** es donde la concavidad cambia: ahí $f''$ cambia de signo.`,

    visual: {
      text: r`La curva es $f(x) = x^{3} - 3x^{2}$, con $f''(x) = 6x - 6$. A la izquierda de $x = 1$ el tramo \rojo{rojo} se curva como una tapa: $f'' < 0$, \rojo{cóncava hacia abajo}. A la derecha, el tramo \verde{verde} se curva como una taza: $f'' > 0$, \verde{cóncava hacia arriba}. El punto \naranja{naranja} $(1, -2)$, donde cambia el color, es el **punto de inflexión**. En la segunda gráfica, $f(x) = \frac{x^{2}}{2}$ tiene $f'' = 1 > 0$ en todos lados: siempre es cóncava hacia arriba.`,
      figures: [
        {
          figure: graph({
            x: [-1, 4],
            y: [-5, 5],
            fns: [
              { expr: 'x^3 - 3x^2', color: 'rojo', domain: [-0.9, 1] },
              { expr: 'x^3 - 3x^2', color: 'verde', domain: [1, 3.4] },
            ],
            points: [{ x: 1, y: -2, color: 'naranja', label: r`(1, -2)` }],
            alt: 'Gráfica de una cúbica. A la izquierda del punto uno coma menos dos se curva hacia abajo, en rojo; a la derecha se curva hacia arriba, en verde. El punto naranja marca el cambio.',
          }),
          caption: r`\rojo{Rojo}: $f'' < 0$ (cóncava hacia abajo). \verde{Verde}: $f'' > 0$ (cóncava hacia arriba). \naranja{Naranja}: punto de inflexión.`,
        },
        {
          figure: graph({
            x: [-3, 3],
            y: [-1, 5],
            fns: [
              { expr: 'x^2/2', color: 'verde', domain: [-2.5, 2.5] },
            ],
            points: [{ x: 0, y: 0, color: 'azul', label: r`f''(0) = 1 > 0` }],
            alt: 'Parábola abierta hacia arriba, con forma de taza, que ilustra la concavidad hacia arriba.',
          }),
          caption: r`$f(x) = \frac{x^{2}}{2}$ tiene $f''(x) = 1 > 0$ en todos lados: siempre cóncava hacia arriba, como una \verde{taza}.`,
        },
      ],
    },

    auditory: {
      script:
        'La primera derivada te dice si la gráfica sube o baja. La segunda derivada te dice cómo se curva. ' +
        'Imagina que la gráfica tiene forma de taza, abierta hacia arriba. Decimos que es cóncava hacia arriba, y en esa zona la segunda derivada es positiva. ' +
        'Si la gráfica tiene forma de tapa, abierta hacia abajo, es cóncava hacia abajo, y la segunda derivada es negativa. ' +
        'El punto donde la gráfica pasa de una forma a la otra se llama punto de inflexión. ' +
        'Para encontrarlo, primero derivas dos veces. Luego resuelves que la segunda derivada sea igual a cero. Esos valores son los candidatos. ' +
        'Pero ojo: no basta con que valga cero. Tienes que comprobar que el signo cambie de un lado al otro. Si no cambia, no hay inflexión. ' +
        'Y si piden el punto completo, sustituye en la función original para obtener la altura.',
      mnemonic: 'Segunda derivada positiva, taza; negativa, tapa.',
      selfTalk: '¿Por qué no basta que la segunda derivada valga cero para asegurar que hay un punto de inflexión?',
    },

    reading: {
      text: r`**Concavidad.** Sea $f$ dos veces derivable en un intervalo $I$.

- Si $f''(x) > 0$ en $I$, la gráfica de $f$ es **cóncava hacia arriba** en $I$ (la tangente queda por debajo de la curva).
- Si $f''(x) < 0$ en $I$, la gráfica es **cóncava hacia abajo** en $I$ (la tangente queda por encima).

**Punto de inflexión.** Es un punto $(c, f(c))$ de la gráfica donde $f$ es continua y la concavidad **cambia** a ambos lados de $c$. Necesariamente $f''(c) = 0$ o $f''(c)$ no existe.

**Procedimiento.**

1. Calcula $f'(x)$ y $f''(x)$.
2. Halla los valores donde $f''(x) = 0$ o no existe (y los valores fuera del dominio).
3. Con ellos divide la recta en intervalos y evalúa el signo de $f''$ en un valor de prueba de cada uno.
4. Concluye la concavidad. Hay inflexión en $c$ solo si el signo cambia.
5. Si piden el punto, calcula $f(c)$.

**Notas.**

- $f''(c) = 0$ no basta: $f(x) = x^{4}$ tiene $f''(0) = 0$ pero es cóncava hacia arriba a ambos lados, así que no hay inflexión.
- Un valor fuera del dominio separa intervalos, pero no es punto de inflexión.
- Los intervalos de concavidad se escriben abiertos.`,
      terms: [
        { term: 'Cóncava hacia arriba', def: r`La gráfica se curva como una taza $\cup$; ocurre donde $f''(x) > 0$.` },
        { term: 'Cóncava hacia abajo', def: r`La gráfica se curva como una tapa $\cap$; ocurre donde $f''(x) < 0$.` },
        { term: 'Punto de inflexión', def: r`Punto de la gráfica donde la concavidad cambia de sentido.` },
      ],
    },

    kinesthetic: {
      activity: r`Explora $f(x) = x^{3} - 3a\,x^{2}$, cuya segunda derivada es $f''(x) = 6x - 6a$. Con el deslizador $h$ mueve el punto \rojo{rojo} sobre la curva y observa cómo gira la recta \naranja{tangente}. **Predice**: ¿en qué valor de $h$ la tangente deja de girar hacia un lado y empieza a girar hacia el otro? Anota el signo de $f''(h)$ cuando el punto está a la izquierda y a la derecha de ese valor. Luego cambia $a$ y comprueba que el punto de inflexión está en $x = a$.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 0.5, max: 1.5, step: 0.5, value: 1 },
          { name: 'h', label: 'h', min: -1, max: 2.5, step: 0.25, value: -1 },
        ],
        graph: graph({
          x: [-1.5, 3],
          y: [-16, 16],
          fns: [
            { expr: 'x^3 - 3*a*x^2', color: 'azul' },
            { expr: '(h^3 - 3*a*h^2) + (3*h^2 - 6*a*h)*(x - h)', color: 'naranja', domain: [-1.5, 3] },
          ],
          points: [{ x: 'h', y: 'h^3 - 3*a*h^2', color: 'rojo' }],
          alt: 'Cúbica azul con un punto rojo móvil y su recta tangente naranja; la curva cambia de cóncava hacia abajo a cóncava hacia arriba en el punto de inflexión.',
        }),
        readouts: [
          { label: r`$f''(h) = 6h - 6a$`, expr: '6*h - 6*a', decimals: 2 },
          { label: r`Pendiente de la tangente $f'(h)$`, expr: '3*h^2 - 6*a*h', decimals: 2 },
        ],
        prompt: r`Mientras $f''(h) < 0$ la curva es cóncava hacia abajo (la pendiente de la \naranja{tangente} decrece); cuando $f''(h) > 0$ es cóncava hacia arriba. El cambio ocurre en $h = a$.`,
      },
    },

    formulas: [
      r`f''(x) > 0 \;\Rightarrow\; \text{cóncava hacia arriba } (\cup)`,
      r`f''(x) < 0 \;\Rightarrow\; \text{cóncava hacia abajo } (\cap)`,
      r`\text{inflexión en } c \iff f''(c) = 0 \text{ (o no existe) y } f'' \text{ cambia de signo en } c`,
    ],

    mistakes: [
      {
        wrong: r`$f(x) = x^{4}$: «$f''(0) = 0$, así que $(0, 0)$ es un punto de inflexión»`,
        right: r`$f''(x) = 12x^{2} \ge 0$: la concavidad no cambia, **no** hay inflexión.`,
        why: r`$f''(c) = 0$ solo da un candidato. Hay que comprobar que el signo de $f''$ cambie a los lados de $c$.`,
      },
      {
        wrong: r`«$f'' > 0$ significa que la función es creciente»`,
        right: r`$f'' > 0$ significa cóncava hacia arriba; que sea creciente lo dice $f' > 0$.`,
        why: r`$f'$ habla de si la gráfica sube o baja; $f''$ habla de cómo se curva. Una función puede ser decreciente y cóncava hacia arriba.`,
      },
      {
        wrong: r`$f(x) = \frac{1}{x}$: «hay un punto de inflexión en $x = 0$»`,
        right: r`No hay inflexión: $x = 0$ no está en el dominio.`,
        why: r`Aunque la concavidad cambia al pasar por $0$, un punto de inflexión debe pertenecer a la gráfica, así que $f$ debe estar definida (y ser continua) ahí.`,
      },
    ],

    realWorld: r`Un punto de inflexión marca el momento en que un crecimiento deja de acelerarse y empieza a frenarse (o al revés): por ejemplo, el día en que una epidemia o la venta de un producto pasa de crecer cada vez más rápido a crecer cada vez más lento.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'inflexion':
        return inflexion(rng, level);
      case 'punto-inflexion':
        return puntoInflexion(rng, level);
      case 'racional':
        return racional(rng, level);
      case 'reconocer':
        return reconocer(rng, level);
      default:
        return intervalos(rng, level);
    }
  },
});
