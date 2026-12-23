/**
 * Ecuaciones con identidades y ángulos múltiples: sen 2x = v (argumento múltiple),
 * ángulo doble, identidad pitagórica y reescritura en seno y coseno.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  VALS,
  caseSteps,
  findVal,
  fnEx,
  fnOf,
  iv,
  mergeStep,
  piList,
  refAngle,
  rv,
  setAnswer,
  solveBase,
  uniqSorted,
  unitCircle,
  valAnswer,
  type TFn,
  type TVal,
} from './_trig-analitica-b';

const VARIANTS = ['argumento-multiple', 'angulo-doble', 'pitagorica', 'reescribir'] as const;
type Variant = (typeof VARIANTS)[number];

const FORMAT = r`Escribe las soluciones exactas, en radianes y separadas por comas.`;

const union = (parts: Frac[][]): Frac[] => uniqSorted(parts.flat());

/** Valores de seno/coseno estrictamente entre −1 y 1 y distintos de 0. */
const innerSC = (): TVal[] => VALS.sen.filter((v) => Math.abs(v.num) > 1e-9 && Math.abs(v.num) < 1 - 1e-9);

/* -------------------------------------------------------------------------- */
/*  Variante 1: argumento múltiple                                             */
/* -------------------------------------------------------------------------- */

/** Argumento kx en LaTeX para dentro de una función. */
function argTex(k: Frac): string {
  if (k.d === 1) return `${k.n}x`;
  return `\\frac{x}{${k.d}}`;
}

/** `\sen 2x`, `\cos\left(\frac{x}{2}\right)`. */
function callTex(fn: TFn, k: Frac): string {
  const f = fnOf(fn, '').trim();
  return k.d === 1 ? `${f} ${argTex(k)}` : `${f}\\left(${argTex(k)}\\right)`;
}

function multiple(rng: Rng, level: Level): Problem {
  let fn: TFn = 'sen';
  let v: TVal = rv(1, 2);
  let k = Frac.of(2);
  let thetas: Frac[] = [];
  const mayBeEmpty = level === 3 && rng.bool(0.12);
  for (let i = 0; i < 200; i++) {
    fn = level === 1 ? rng.pick(['sen', 'cos'] as const) : rng.pick(['sen', 'cos', 'tan'] as const);
    k = level === 1 ? rng.pick([Frac.of(2), Frac.of(2), Frac.of(1, 2)]) : rng.pick([Frac.of(2), Frac.of(3), Frac.of(1, 2), Frac.of(2)]);
    v = rng.pick(level === 1 ? VALS[fn].filter((x) => refAngle(fn, x) !== null) : VALS[fn]);
    const base = solveBase(fn, v);
    const limit = Frac.of(2).mul(k);
    const all: Frac[] = [];
    for (let n = 0; n < Math.ceil(k.toNumber()); n++) {
      for (const b of base) {
        const t = b.add(2 * n);
        if (t.cmp(limit) < 0) all.push(t);
      }
    }
    thetas = uniqSorted(all);
    if (thetas.length === 0 && !mayBeEmpty) continue;
    if (thetas.length === 0 && !(k.d === 2 && (fn === 'sen' || fn === 'cos'))) continue;
    break;
  }
  const xs = thetas.map((t) => t.div(k));
  const F = callTex(fn, k);
  const Fe = fnEx(fn, `(${k.toExpr()})*x`);

  // Ecuación: A·F + B = C (C puede llevar √m).
  let A = 1;
  let B = 0;
  let Crat = Frac.ZERO;
  let Crad = 0;
  let m = 1;
  let form: 'direct' | 'plain' = 'plain';
  if (v.rat) {
    const vf = v.frac!;
    if (level === 1) {
      const doubled = vf.mul(2);
      if (doubled.isInt() && rng.bool(0.5)) {
        A = 2;
        Crat = doubled;
      } else {
        form = 'direct';
        Crat = vf;
      }
    } else {
      for (let i = 0; i < 50; i++) {
        A = rng.pick([2, 3, 4, -2, -3]);
        B = level === 2 && rng.bool(0.4) ? 0 : rng.intNZ(-4, 4);
        Crat = vf.mul(A).add(B);
        if (Crat.isInt()) break;
      }
      if (!Crat.isInt()) {
        A = vf.d;
        B = 0;
        Crat = vf.mul(A);
      }
    }
  } else {
    const p = v.parts!;
    m = p.m;
    if (level === 3) {
      const t = rng.pick([2, -2, 3]);
      A = p.d * t;
      Crad = t * p.s * p.c;
      B = rng.intNZ(-3, 3);
      Crat = Frac.of(B);
    } else {
      A = p.d;
      Crad = p.s * p.c;
      if (level === 1 && rng.bool(0.5)) {
        form = 'direct';
        A = 1;
        Crad = 0;
      }
    }
  }
  const rad = `\\sqrt{${m}}`;
  const lhs = form === 'direct' ? F : fmt.terms([[A, F], [B, '']]);
  const rhs = form === 'direct' ? v.tex : fmt.terms([[Crat, ''], [Crad, rad]]);
  const lhsEx = `(${A})*${Fe}+(${B})`;
  const rhsEx = form === 'direct' ? `(${v.expr})` : `(${ex.num(Crat)})+(${Crad})*sqrt(${m})`;

  const steps: SolutionStep[] = [];
  const askV = { prompt: r`¿Cuánto vale $${F}$ una vez despejada?`, answer: valAnswer(v) };
  if (form !== 'direct') {
    const Rrat = Crat.sub(B);
    const R = fmt.terms([[Rrat, ''], [Crad, rad]]);
    const dividing = Math.abs(A) !== 1;
    if (B !== 0) {
      steps.push(
        step(
          B > 0 ? r`Resta $${B}$ en ambos lados para dejar sola la parte con $${F}$.` : r`Suma $${-B}$ en ambos lados para dejar sola la parte con $${F}$.`,
          `${fmt.terms([[A, F]])} = ${R}`,
          dividing ? undefined : askV,
        ),
      );
    }
    if (dividing) {
      steps.push(step(r`Divide ambos lados entre $${A}$ para despejar $${F}$.`, r`${F} = ${v.tex}`, askV));
    }
  }
  const kv = k.toNumber();
  const lim = fmt.pi(Frac.of(2).mul(k));
  steps.push(
    step(
      r`Llama $\theta = ${argTex(k)}$ al ángulo completo: la ecuación queda $${fnOf(fn, r`\theta`)} = ${v.tex}$. Como $0 \le x < 2\pi$, el ángulo $\theta$ recorre ${kv > 1 ? `${k.n} vueltas completas` : 'solo media vuelta'}: $0 \le \theta < ${lim}$.`,
      r`0 \le \theta < ${lim}`,
      { prompt: r`Si $\theta = ${argTex(k)}$ y $0 \le x < 2\pi$, ¿hasta qué valor llega $\theta$ (sin incluirlo)? Escríbelo en radianes.`, answer: ans.exact(ex.pi(Frac.of(2).mul(k))) },
    ),
  );
  const first = caseSteps(fn, v, r`\theta`);
  steps.push(...first.steps);
  if (kv > 1) {
    steps.push(
      step(
        k.n === 2
          ? r`Esas son las soluciones de la primera vuelta. Suma $2\pi$ a cada una para obtener las de la segunda vuelta, que también cae dentro de $[0, ${lim})$.`
          : r`Esas son las soluciones de la primera vuelta. Suma $2\pi$ y $4\pi$ a cada una para obtener las de la segunda y la tercera vueltas, que también caen dentro de $[0, ${lim})$.`,
        r`\theta = ${piList(thetas)}`,
      ),
    );
  } else {
    steps.push(
      step(
        r`Como $\theta$ solo llega hasta $${lim}$ (sin incluirlo), solo sirven las soluciones menores que $${lim}$.`,
        thetas.length ? r`\theta = ${piList(thetas)}` : r`\text{ninguna sirve}`,
      ),
    );
  }
  if (thetas.length) {
    steps.push(
      step(
        kv > 1 ? r`Despeja $x$: divide cada $\theta$ entre $${k.n}$.` : r`Despeja $x$: multiplica cada $\theta$ por $${k.inv().n}$.`,
        r`x = ${kv > 1 ? r`\dfrac{\theta}{${k.n}}` : r`${k.inv().n}\theta`} = ${piList(xs)}`,
        undefined,
        unitCircle(xs),
      ),
    );
  } else {
    steps.push(step(r`Ninguna solución cabe en el intervalo: la ecuación no tiene solución en $[0, 2\pi)$.`));
  }
  return {
    variant: 'argumento-multiple',
    statement: r`Resuelve en el intervalo $[0, 2\pi)$: $${lhs} = ${rhs}$. ${FORMAT}`,
    answer: setAnswer(xs),
    oracle: thetas.length ? { kind: 'roots', lhs: lhsEx, rhs: rhsEx, var: 'x' } : undefined,
    seconds: 130,
    hints: [
      r`Despeja primero $${F}$ y resuelve como si el ángulo fuera una sola letra, $\theta = ${argTex(k)}$.`,
      kv > 1
        ? r`Como $x$ está en $[0, 2\pi)$, $\theta$ recorre más de una vuelta: busca soluciones en cada vuelta antes de dividir.`
        : r`Como $x$ está en $[0, 2\pi)$, $\theta$ solo recorre media vuelta: descarta las soluciones de $\theta$ que se pasen de $\pi$.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: ángulo doble                                                   */
/* -------------------------------------------------------------------------- */

/** Factor (p·g − r) con g la función dada. */
const factorTex = (G: string, v: TVal): string => r`\left(${fmt.terms([[v.frac!.d, G], [-v.frac!.n, '']])}\right)`;

/** Factorización de 2(g − g1)(g − g2) con raíces racionales. */
function factoredTwo(G: string, v1: TVal, v2: TVal): string {
  const scale = 2 / (v1.frac!.d * v2.frac!.d);
  return `${scale === 2 ? '2' : ''}${factorTex(G, v1)}${factorTex(G, v2)}`;
}

/** Pares de raíces racionales tales que 2·g1·g2 es entero y g1 + g2 ≠ 0. */
function pickRoots(rng: Rng, level: Level, allowZero: boolean, extraneous: boolean): [TVal, TVal] {
  const pool: TVal[] = [rv(1, 2), rv(-1, 2), rv(1), rv(-1), ...(allowZero ? [rv(0)] : [])];
  for (let i = 0; i < 300; i++) {
    const a = rng.pick(pool);
    const b = extraneous ? rng.pick([rv(2), rv(-2)]) : rng.pick(pool);
    const sum = a.frac!.add(b.frac!);
    const prod = a.frac!.mul(b.frac!).mul(2);
    if (!prod.isInt() || sum.isZero() || a.frac!.equals(b.frac!)) continue;
    return rng.bool() ? [a, b] : [b, a];
  }
  void level;
  return [rv(1, 2), rv(-1)];
}

function anguloDoble(rng: Rng, level: Level): Problem {
  const forms = level === 1 ? (['sen2-sen', 'sen2-cos'] as const) : (['sen2-sen', 'sen2-cos', 'cos2-sen', 'cos2-cos'] as const);
  const form = rng.pick(forms);

  if (form === 'sen2-sen' || form === 'sen2-cos') {
    // sen 2x = k·h(x): 2 sen x cos x = k h  ⇒  factor común h, y la otra función vale k/2.
    const h: TFn = form === 'sen2-sen' ? 'sen' : 'cos';
    const o: TFn = form === 'sen2-sen' ? 'cos' : 'sen';
    const pool = innerSC().filter((x) => (level === 1 ? x.rat : true));
    const vo = rng.pick(pool);
    const sk = vo.num > 0 ? 1 : -1;
    const kTex = vo.rat ? '' : vo.parts!.m === 2 ? r`\sqrt{2}` : r`\sqrt{3}`;
    const kEx = vo.rat ? `${sk}` : `${sk}*sqrt(${vo.parts!.m})`;
    const H = fnOf(h);
    const O = fnOf(o);
    const rhs = fmt.terms([[sk, `${kTex}${H}`]]);
    const second = vo.rat ? fmt.terms([[2, O], [-sk, '']]) : fmt.terms([[2, O], [-sk, kTex]]);
    const c1 = caseSteps(h, rv(0));
    const c2 = caseSteps(o, vo);
    const angles = union([c1.angles, c2.angles]);
    return {
      variant: 'angulo-doble',
      statement: r`Resuelve en el intervalo $[0, 2\pi)$: $\sen 2x = ${rhs}$. ${FORMAT}`,
      answer: setAnswer(angles),
      oracle: { kind: 'roots', lhs: 'sin(2*x)', rhs: `(${kEx})*${fnEx(h, 'x')}`, var: 'x' },
      seconds: 120,
      hints: [
        r`Reemplaza $\sen 2x$ por $2\sen x\cos x$ para que todo quede en términos de $x$.`,
        r`Pasa todo a un lado y saca factor común $${H}$; no lo canceles dividiendo, porque perderías soluciones.`,
      ],
      solution: [
        step(
          r`Usa la identidad del ángulo doble, $\sen 2x = 2\sen x\cos x$, para escribir todo con ángulo $x$.`,
          r`2\sen x\cos x = ${rhs}`,
        ),
        step(
          r`Pasa todo al lado izquierdo y saca $${H}$ como factor común. **No dividas** entre $${H}$: se perderían las soluciones donde vale $0$.`,
          r`${H}\left(${second}\right) = 0`,
        ),
        step(
          r`Un producto vale $0$ si algún factor vale $0$: iguala cada uno a $0$ y despeja.`,
          r`${H} = 0 \qquad \text{o} \qquad ${O} = ${vo.tex}`,
          { prompt: r`Al resolver el segundo factor, ¿cuánto vale $${O}$?`, answer: valAnswer(vo) },
        ),
        ...c1.steps,
        ...c2.steps,
        mergeStep(angles),
      ],
    };
  }

  // cos 2x + P·g = Q con g = sen x (cos 2x = 1 − 2 sen² x) o g = cos x (cos 2x = 2 cos² x − 1).
  const useSin = form === 'cos2-sen';
  const g: TFn = useSin ? 'sen' : 'cos';
  const [v1, v2] = pickRoots(rng, level, level >= 2, level === 3 && rng.bool(0.4));
  const sum = v1.frac!.add(v2.frac!);
  const prod2 = v1.frac!.mul(v2.frac!).mul(2);
  const P = useSin ? sum.mul(2).toNumber() : sum.mul(-2).toNumber();
  const Q = useSin ? prod2.add(1).toNumber() : prod2.neg().sub(1).toNumber();
  const G = fnOf(g);
  const sq = `${useSin ? r`\sen` : r`\cos`}^{2} x`;
  const lhs = fmt.terms([[1, r`\cos 2x`], [P, G]]);
  const substituted = useSin
    ? fmt.terms([[1, ''], [-2, sq], [P, G]])
    : fmt.terms([[2, sq], [-1, ''], [P, G]]);
  const arranged = useSin ? fmt.terms([[2, sq], [-P, G], [Q - 1, '']]) : fmt.terms([[2, sq], [P, G], [-(1 + Q), '']]);
  const c1 = caseSteps(g, v1);
  const c2 = caseSteps(g, v2);
  const angles = union([c1.angles, c2.angles]);
  return {
    variant: 'angulo-doble',
    statement: r`Resuelve en el intervalo $[0, 2\pi)$: $${lhs} = ${Q}$. ${FORMAT}`,
    answer: setAnswer(angles),
    oracle: { kind: 'roots', lhs: `cos(2*x)+(${P})*${fnEx(g, 'x')}`, rhs: `${Q}`, var: 'x' },
    seconds: 150,
    hints: [
      useSin
        ? r`Usa $\cos 2x = 1 - 2\sen^{2} x$ para que solo aparezca $\sen x$.`
        : r`Usa $\cos 2x = 2\cos^{2} x - 1$ para que solo aparezca $\cos x$.`,
      r`Después queda un trinomio en $${G}$: pásalo todo a un lado, factorízalo y revisa que cada valor de $${G}$ sea posible.`,
    ],
    solution: [
      step(
        useSin
          ? r`Hay un ángulo doble y un ángulo simple. Sustituye $\cos 2x = 1 - 2\sen^{2} x$ para que solo quede $\sen x$.`
          : r`Hay un ángulo doble y un ángulo simple. Sustituye $\cos 2x = 2\cos^{2} x - 1$ para que solo quede $\cos x$.`,
        `${substituted} = ${Q}`,
      ),
      step(
        r`Pasa todo a un lado (multiplicando por $-1$ si hace falta, para que el término cuadrático sea positivo) y factoriza el trinomio en $${G}$.`,
        `${arranged} = 0 \\;\\Rightarrow\\; ${factoredTwo(G, v1, v2)} = 0`,
      ),
      step(
        r`Iguala cada factor a $0$ y despeja $${G}$.`,
        r`${G} = ${v1.tex} \qquad \text{o} \qquad ${G} = ${v2.tex}`,
        { prompt: r`¿Qué valores puede tomar $${G}$? Escríbelos separados por comas.`, answer: ans.set([v1.expr, v2.expr], { label: G }) },
      ),
      ...c1.steps,
      ...c2.steps,
      ...(angles.length ? [mergeStep(angles)] : []),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: identidad pitagórica                                           */
/* -------------------------------------------------------------------------- */

function pitagorica(rng: Rng, level: Level): Problem {
  const useSin = rng.bool(); // variable: sen x (con cos²) o cos x (con sen²)
  const g: TFn = useSin ? 'sen' : 'cos';
  const sqF: TFn = useSin ? 'cos' : 'sen';
  const [v1, v2] = (() => {
    for (let i = 0; i < 300; i++) {
      const [a, b] = pickRoots(rng, level, level >= 2, level === 3 && rng.bool(0.4));
      const p1 = a.frac!.d, r1 = a.frac!.n, p2 = b.frac!.d, r2 = b.frac!.n;
      if (p1 * r2 + p2 * r1 !== 0) return [a, b] as [TVal, TVal];
    }
    return [rv(1, 2), rv(-1)] as [TVal, TVal];
  })();
  const p1 = v1.frac!.d, r1 = v1.frac!.n, p2 = v2.frac!.d, r2 = v2.frac!.n;
  const A = p1 * p2;
  const P = p1 * r2 + p2 * r1;
  const Cc = r1 * r2;
  const C = -Cc - A;
  const G = fnOf(g);
  const sqTexF = `${useSin ? r`\cos` : r`\sen`}^{2} x`;
  const sqG = `${useSin ? r`\sen` : r`\cos`}^{2} x`;
  const sides = level === 3 && rng.bool(0.5);
  const full = fmt.terms([[A, sqTexF], [P, G], [C, '']]);
  const lhs = sides ? fmt.terms([[A, sqTexF]]) : full;
  const rhs = sides ? fmt.terms([[-P, G], [-C, '']]) : '0';
  const substituted = fmt.terms([[A, r`\left(1 - ${sqG}\right)`], [P, G], [C, '']]);
  const arranged = fmt.terms([[A, sqG], [-P, G], [Cc, '']]);
  const c1 = caseSteps(g, v1);
  const c2 = caseSteps(g, v2);
  const angles = union([c1.angles, c2.angles]);
  const sqE = `${fnEx(sqF, 'x')}^2`;
  return {
    variant: 'pitagorica',
    statement: r`Resuelve en el intervalo $[0, 2\pi)$: $${lhs} = ${rhs}$. ${FORMAT}`,
    answer: setAnswer(angles),
    oracle: { kind: 'roots', lhs: `(${A})*${sqE}+(${P})*${fnEx(g, 'x')}+(${C})`, rhs: '0', var: 'x' },
    seconds: 150,
    hints: [
      useSin
        ? r`La ecuación mezcla $\cos^{2} x$ con $\sen x$. Usa $\cos^{2} x = 1 - \sen^{2} x$ para dejar una sola función.`
        : r`La ecuación mezcla $\sen^{2} x$ con $\cos x$. Usa $\sen^{2} x = 1 - \cos^{2} x$ para dejar una sola función.`,
      r`Queda un trinomio en $${G}$: ordénalo, factorízalo e iguala cada factor a $0$.`,
    ],
    solution: [
      step(
        useSin
          ? r`${sides ? 'Pasa todo a un lado y sustituye' : 'Sustituye'} $\cos^{2} x = 1 - \sen^{2} x$ (de $\sen^{2} x + \cos^{2} x = 1$) para que solo quede $\sen x$.`
          : r`${sides ? 'Pasa todo a un lado y sustituye' : 'Sustituye'} $\sen^{2} x = 1 - \cos^{2} x$ (de $\sen^{2} x + \cos^{2} x = 1$) para que solo quede $\cos x$.`,
        `${substituted} = 0`,
      ),
      step(
        r`Desarrolla, reúne términos y multiplica por $-1$ para que el término cuadrático quede positivo; después factoriza el trinomio en $${G}$.`,
        `${arranged} = 0 \\;\\Rightarrow\\; ${factorTex(G, v1)}${factorTex(G, v2)} = 0`,
      ),
      step(
        r`Iguala cada factor a $0$ y despeja $${G}$.`,
        r`${G} = ${v1.tex} \qquad \text{o} \qquad ${G} = ${v2.tex}`,
        { prompt: r`¿Qué valores puede tomar $${G}$? Escríbelos separados por comas.`, answer: ans.set([v1.expr, v2.expr], { label: G }) },
      ),
      ...c1.steps,
      ...c2.steps,
      mergeStep(angles),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: reescribir en seno y coseno                                    */
/* -------------------------------------------------------------------------- */

function reescribir(rng: Rng, level: Level): Problem {
  const forms = level === 1 ? (['tan-sen', 'cot-cos'] as const) : (['tan-sen', 'cot-cos', 'sec-tan', 'csc-cot'] as const);
  const form = rng.pick(forms);
  const ks = VALS.csc.filter((x) => Math.abs(x.num) > 1.0001 && (level === 1 ? x.rat : level === 2 ? x.den === 1 : true));
  const ke = rng.pick(ks);
  const kTex = ke.tex;
  const abs = ke.tex.startsWith('-') ? ke.tex.slice(1) : ke.tex;
  const neg = ke.num < 0;

  const lhsFn: TFn = form === 'tan-sen' ? 'tan' : form === 'cot-cos' ? 'cot' : form === 'sec-tan' ? 'sec' : 'csc';
  const rhsFn: TFn = form === 'tan-sen' ? 'sen' : form === 'cot-cos' ? 'cos' : form === 'sec-tan' ? 'tan' : 'cot';
  // Función que vale 1/k tras cancelar, y la que da el factor común (si lo hay).
  const baseFn: TFn = form === 'tan-sen' || form === 'csc-cot' ? 'cos' : 'sen';
  const bv = findVal(baseFn, 1 / ke.num)!;
  const L = fnOf(lhsFn);
  const R = `${kTex}${fnOf(rhsFn)}`;
  const BF = fnOf(baseFn);
  const common: TFn | null = form === 'tan-sen' ? 'sen' : form === 'cot-cos' ? 'cos' : null;
  const c2 = caseSteps(baseFn, bv);
  const cs = common ? caseSteps(common, rv(0)) : null;
  const angles = union([cs?.angles ?? [], c2.angles]);
  const lhsEx = form === 'tan-sen' ? 'tan(x)' : form === 'cot-cos' ? 'cos(x)/sin(x)' : form === 'sec-tan' ? '1/cos(x)' : '1/sin(x)';
  const rhsEx = `(${ke.expr})*${fnEx(rhsFn, 'x')}`;
  const bad = form === 'tan-sen' || form === 'sec-tan' ? r`\cos x \neq 0` : r`\sen x \neq 0`;
  const rewritten =
    form === 'tan-sen'
      ? r`\dfrac{\sen x}{\cos x} = ${kTex}\sen x`
      : form === 'cot-cos'
        ? r`\dfrac{\cos x}{\sen x} = ${kTex}\cos x`
        : form === 'sec-tan'
          ? r`\dfrac{1}{\cos x} = ${kTex}\cdot\dfrac{\sen x}{\cos x}`
          : r`\dfrac{1}{\sen x} = ${kTex}\cdot\dfrac{\cos x}{\sen x}`;
  const invRaw = r`\dfrac{1}{${kTex}}`;
  const inv = invRaw.replace('dfrac', 'frac') === bv.tex ? bv.tex : `${invRaw} = ${bv.tex}`;
  const oneMinus = common
    ? `${neg ? '1 + ' : '1 - '}${abs}${fnOf(common === 'sen' ? 'cos' : 'sen')}`
    : '';

  const steps: SolutionStep[] = [
    step(
      r`Escribe todo en términos de seno y coseno con las identidades $\tan x = \dfrac{\sen x}{\cos x}$, $\cot x = \dfrac{\cos x}{\sen x}$, $\sec x = \dfrac{1}{\cos x}$ y $\csc x = \dfrac{1}{\sen x}$. Anota la restricción: $${bad}$.`,
      rewritten,
    ),
  ];
  if (common) {
    steps.push(
      step(
        r`Multiplica ambos lados por ${common === 'sen' ? r`$\cos x$` : r`$\sen x$`} (que no es $0$), pasa todo a un lado y saca $${fnOf(common)}$ como factor común. No canceles $${fnOf(common)}$ dividiendo: se perderían soluciones.`,
        r`${fnOf(common)}\left(${oneMinus}\right) = 0`,
      ),
      step(
        r`Iguala cada factor a $0$ y despeja.`,
        r`${fnOf(common)} = 0 \qquad \text{o} \qquad ${BF} = ${inv}`,
        { prompt: r`Al resolver el segundo factor, ¿cuánto vale $${BF}$?`, answer: valAnswer(bv) },
      ),
      ...cs!.steps,
      ...c2.steps,
    );
  } else {
    steps.push(
      step(
        r`Multiplica ambos lados por ${baseFn === 'cos' ? r`$\sen x$` : r`$\cos x$`} (que no es $0$) para quitar el denominador común y despeja ${baseFn === 'cos' ? r`$\cos x$` : r`$\sen x$`}.`,
        form === 'sec-tan' ? r`1 = ${kTex}\sen x \;\Rightarrow\; \sen x = ${inv}` : r`1 = ${kTex}\cos x \;\Rightarrow\; \cos x = ${inv}`,
        { prompt: r`¿Cuánto vale $${BF}$?`, answer: valAnswer(bv) },
      ),
      ...c2.steps,
    );
  }
  const merged = mergeStep(angles);
  steps.push({
    ...merged,
    text: r`Reúne las soluciones y comprueba la restricción $${bad}$: ninguna la viola, así que todas son válidas.`,
  });
  return {
    variant: 'reescribir',
    statement: r`Resuelve en el intervalo $[0, 2\pi)$: $${L} = ${R}$. ${FORMAT}`,
    answer: setAnswer(angles),
    oracle: { kind: 'roots', lhs: lhsEx, rhs: rhsEx, var: 'x' },
    seconds: 140,
    hints: [
      r`Reescribe $${L}$ y $${fnOf(rhsFn)}$ con seno y coseno, y recuerda en qué valores de $x$ no están definidas.`,
      common
        ? r`Pasa todo a un lado y saca $${fnOf(common)}$ como factor común en lugar de dividir entre él.`
        : r`Multiplica por el denominador común: del lado derecho quedará solo una función multiplicada por $${kTex}$.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'trig-analitica/ecuaciones-identidades',

  lesson: {
    intro: r`Algunas ecuaciones no se resuelven a la primera: mezclan funciones distintas (como $\sen 2x = \cos x$ o $2\cos^2 x + \sen x - 1 = 0$) o tienen un ángulo múltiple (como $\sen 3x = \tfrac12$). En el primer caso una **identidad** (ángulo doble, pitagórica, recíprocas) deja una sola función y luego se factoriza; en el segundo se resuelve para el ángulo completo $kx$, **recorriendo todas las vueltas**, y se despeja $x$ al final.`,

    visual: {
      text: r`Resolver $\azul{\sen 2x} = \naranja{\tfrac12}$ es buscar dónde la curva \azul{azul} corta la recta \naranja{naranja}. La onda de $\sen 2x$ es dos veces más rápida que la de $\sen x$: en $[0, 2\pi)$ da **dos vueltas** completas, así que corta a la recta cuatro veces y hay cuatro soluciones (puntos \rojo{rojos}), no dos.

Esas cuatro soluciones salen de $\theta = 2x$ en $\verde{[0, 4\pi)}$: primero las de la vuelta uno, $\tfrac{\pi}{6}$ y $\tfrac{5\pi}{6}$; después se les suma $2\pi$ para la vuelta dos; y al final se divide entre $2$. La tabla de abajo dice qué identidad conviene en cada situación.`,
      figures: [
        {
          figure: graph({
            x: [0, 6.2832],
            y: [-1.5, 1.5],
            piTicks: true,
            fns: [{ expr: 'sin(2x)', color: 'azul', label: r`y = \sen 2x` }],
            hlines: [{ at: 0.5, color: 'naranja', label: r`y = \tfrac{1}{2}` }],
            points: [
              { x: 'pi/12', y: 0.5, color: 'rojo' },
              { x: '5pi/12', y: 0.5, color: 'rojo' },
              { x: '13pi/12', y: 0.5, color: 'rojo' },
              { x: '17pi/12', y: 0.5, color: 'rojo' },
            ],
            alt: `Curva del seno de dos equis entre cero y dos pi, que oscila dos veces, cortada por una recta horizontal a altura un medio en cuatro puntos rojos: pi doceavos, cinco pi doceavos, trece pi doceavos y diecisiete pi doceavos.`,
          }),
          caption: r`La curva \azul{$y = \sen 2x$} da dos vueltas en $[0, 2\pi)$ y corta a la recta \naranja{$y = \tfrac12$} cuatro veces: $x = \tfrac{\pi}{12}, \tfrac{5\pi}{12}, \tfrac{13\pi}{12}, \tfrac{17\pi}{12}$.`,
        },
        {
          figure: table({
            headers: [r`Si la ecuación tiene…`, r`Usa…`, r`Y luego…`],
            rows: [
              [r`$\sen 2x$ o $\cos 2x$ junto a funciones de $x$`, r`$\sen 2x = 2\sen x\cos x$ y $\cos 2x = 2\cos^2 x - 1 = 1 - 2\sen^2 x$`, r`Factorizar`],
              [r`$\sen^2 x$ junto a $\cos x$ (o $\cos^2 x$ junto a $\sen x$)`, r`$\sen^2 x + \cos^2 x = 1$`, r`Trinomio en una función`],
              [r`$\tan x$, $\cot x$, $\sec x$ o $\csc x$ mezcladas con $\sen x$ y $\cos x$`, r`Escribirlas con seno y coseno`, r`Quitar denominadores y factorizar`],
              [r`$f(kx)$ con $k = 2, 3, \tfrac12$`, r`$\theta = kx$ y sus vueltas`, r`Dividir entre $k$ al final`],
            ],
            alt: `Tabla con cuatro situaciones: ángulo doble, mezcla de cuadrados con otra función, funciones recíprocas y argumento múltiple, la herramienta para cada una y el paso siguiente.`,
          }),
          caption: r`Primero eliges la herramienta; después todo se reduce a ecuaciones básicas.`,
        },
      ],
    },

    auditory: {
      script:
        'Hay ecuaciones trigonométricas que se resisten porque mezclan funciones distintas o traen un ángulo múltiple. ' +
        'Si mezclan funciones, buscas una identidad que deje una sola. ' +
        'Con un seno de dos equis, lo cambias por dos veces seno de equis por coseno de equis. ' +
        'Con un coseno cuadrado y un seno, usas que seno cuadrado más coseno cuadrado vale uno. ' +
        'Después pasas todo a un lado, factorizas y resuelves cada factor. ' +
        'Si el ángulo es múltiple, por ejemplo seno de dos equis igual a un medio, piensa en dos equis como un ángulo nuevo, zeta. ' +
        'Como equis llega hasta dos pi, zeta llega hasta cuatro pi: da dos vueltas. ' +
        'Resuelves en la primera vuelta, sumas dos pi para la segunda, y al final divides entre dos. ' +
        'Por eso aparecen cuatro soluciones y no dos. ' +
        'Recuerda: nunca canceles una función dividiendo, porque pierdes las soluciones donde valía cero.',
      mnemonic: 'Ángulo múltiple: resuelve en todas las vueltas y divide al final.',
      selfTalk: 'Explica en voz alta por qué seno de tres equis igual a un medio tiene seis soluciones entre cero y dos pi, y no dos.',
    },

    reading: {
      text: r`**Definición.** Una ecuación con *ángulo múltiple* tiene la forma $f(kx) = c$ con $k \neq 1$. Una ecuación *que requiere identidades* mezcla funciones o ángulos distintos de forma que no puede despejarse directamente.

**Procedimiento para $f(kx) = c$ en $[0, 2\pi)$.**

1. Despeja $f(kx)$ y resuelve $f(\theta) = c$ para $\theta = kx$.
2. Como $0 \le x < 2\pi$, se tiene $0 \le \theta < 2k\pi$: busca **todas** las soluciones $\theta$ de ese intervalo (suma $2\pi$ a las de la primera vuelta las veces que haga falta; en $\tan$ y $\cot$ parte de sus dos soluciones en $[0, 2\pi)$).
3. Despeja $x = \theta / k$. Si $k = \tfrac12$, solo valen los $\theta < \pi$.

**Procedimiento con identidades.**

1. Reescribe con $\sen 2x = 2\sen x\cos x$, $\cos 2x = 2\cos^2 x - 1 = 1 - 2\sen^2 x$, $\sen^2 x + \cos^2 x = 1$ o con $\tan x = \tfrac{\sen x}{\cos x}$ (y análogas) hasta tener una sola función.
2. Pasa todo a un lado, factoriza e iguala cada factor a $0$.
3. Resuelve cada ecuación básica, descarta valores imposibles y reúne las soluciones.

**Notas.**

- Al cancelar un factor con variable se pierden soluciones: factoriza en lugar de dividir.
- Al multiplicar por una función para quitar denominadores, anota dónde vale $0$ y comprueba que las soluciones no coinciden con esos puntos.
- Con $f(kx)$ y $k$ entero hay, en general, $k$ veces más soluciones que en $f(x) = c$.`,
      terms: [
        { term: 'Ángulo múltiple', def: r`Argumento de una función trigonométrica que es un múltiplo de la variable, como $2x$, $3x$ o $\tfrac{x}{2}$.` },
        { term: 'Ángulo doble', def: r`Fórmulas $\sen 2x = 2\sen x\cos x$ y $\cos 2x = \cos^2 x - \sen^2 x$ (con sus formas equivalentes).` },
        { term: 'Identidad pitagórica', def: r`Igualdad $\sen^2 x + \cos^2 x = 1$, válida para todo $x$.` },
      ],
    },

    kinesthetic: {
      activity: r`En la exploración tienes la curva $y = \sen kx$ y una recta $y = c$. **Antes de mover nada, predice** cuántos cortes habrá si $k = 3$ y $c = \tfrac12$. Después: 1) con $c = 0.5$, pon $k = 1, 2, 3, 4$ y cuenta los cortes en cada caso; 2) escribe la regla que relaciona el número de cortes con $k$; 3) cambia $c$ a $1$ y cuenta de nuevo; 4) cambia $c$ a $0$ y cuenta de nuevo. ¿Cuántas soluciones tiene $\sen kx = c$ en $[0, 2\pi)$ cuando $|c| < 1$? ¿Y cuando $c = 1$?`,
      explore: {
        params: [
          { name: 'k', label: 'k', min: 1, max: 4, step: 1, value: 2 },
          { name: 'c', label: 'c', min: -1, max: 1, step: 0.5, value: 0.5 },
        ],
        graph: graph({
          x: [0, 6.2832],
          y: [-1.5, 1.5],
          piTicks: true,
          fns: [{ expr: 'sin(k*x)', color: 'azul' }],
          hlines: [{ at: 'c', color: 'naranja' }],
          alt: `Curva del seno de k equis entre cero y dos pi, que oscila k veces, con una recta horizontal naranja a altura c.`,
        }),
        readouts: [
          { label: r`Vueltas que da $\sen kx$ en $[0, 2\pi)$`, expr: 'k', decimals: 0 },
          { label: r`Cortes esperados si $|c| < 1$ ($2k$)`, expr: '2*k', decimals: 0 },
        ],
        prompt: r`Cada corte de la recta \naranja{naranja} con la curva \azul{azul} es una solución de $\sen kx = c$. ¿Cómo cambia el número de soluciones al aumentar $k$?`,
      },
    },

    formulas: [
      r`\sen 2x = 2\sen x\cos x \qquad \cos 2x = 2\cos^{2} x - 1 = 1 - 2\sen^{2} x`,
      r`\sen^{2} x + \cos^{2} x = 1`,
      r`f(kx) = c:\quad 0 \le x < 2\pi \;\Rightarrow\; 0 \le kx < 2k\pi`,
      r`x = \frac{\theta}{k}, \quad \theta = \theta_0,\ \theta_0 + 2\pi,\ \theta_0 + 4\pi, \dots`,
    ],

    mistakes: [
      {
        wrong: r`$\sen 2x = \tfrac12 \Rightarrow 2x = \tfrac{\pi}{6}, \tfrac{5\pi}{6} \Rightarrow x = \tfrac{\pi}{12}, \tfrac{5\pi}{12}$`,
        right: r`$x = \tfrac{\pi}{12}, \tfrac{5\pi}{12}, \tfrac{13\pi}{12}, \tfrac{17\pi}{12}$`,
        why: r`Se resolvió solo la primera vuelta de $\theta = 2x$. Como $x$ llega hasta $2\pi$, $\theta$ llega hasta $4\pi$: hay que sumar $2\pi$ a las soluciones de $\theta$ antes de dividir.`,
      },
      {
        wrong: r`$\sen 2x = \sen x \Rightarrow 2\cos x = 1$`,
        right: r`$2\sen x\cos x - \sen x = 0 \Rightarrow \sen x\,(2\cos x - 1) = 0$`,
        why: r`Dividir entre $\sen x$ elimina las soluciones $x = 0$ y $x = \pi$, donde $\sen x = 0$. Factoriza en lugar de cancelar.`,
      },
      {
        wrong: r`$\sen 2x = 2\sen x$`,
        right: r`$\sen 2x = 2\sen x\cos x$`,
        why: r`La función no es lineal: $\sen(2x)$ no es $2\sen x$. Usa siempre la identidad del ángulo doble.`,
      },
    ],

    realWorld: r`Las notas musicales con armónicos son sumas de senos de $x$, $2x$, $3x$…: encontrar cuándo una onda vale cierto nivel exige resolver ecuaciones con ángulos múltiples, y las identidades permiten reducirlas a una sola frecuencia.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'angulo-doble':
        return anguloDoble(rng, level);
      case 'pitagorica':
        return pitagorica(rng, level);
      case 'reescribir':
        return reescribir(rng, level);
      default:
        return multiple(rng, level);
    }
  },
});
