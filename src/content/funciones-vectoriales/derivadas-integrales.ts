/**
 * Derivadas e integrales de funciones vectoriales; vector tangente y recta tangente.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, space, Frac } from '@/content/kit';
import type { Level, Oracle, Problem, Rng, SolutionStep } from '@/core/types';
import { BR, angTex } from './_funciones-vectoriales';

const VARIANTS = ['derivada', 'tangente', 'recta-tangente', 'integral'] as const;
type Variant = (typeof VARIANTS)[number];

const RP = r`${BR}'`;

const tk = (k: number): string => (k === 1 ? 't' : `${k}t`);
const expT = (k: number): string => (k === 1 ? 'e^{t}' : `e^{${k}t}`);
const expE = (k: number): string => (k === 1 ? 'e^t' : `e^(${k}t)`);
const sen = (k: number): string => (k === 1 ? r`\sen t` : r`\sen ${k}t`);
const cos = (k: number): string => (k === 1 ? r`\cos t` : r`\cos ${k}t`);
const tpow = (n: number): string => (n === 1 ? 't' : `t^{${n}}`);
const tpowE = (n: number): string => (n === 1 ? 't' : `t^${n}`);

/* -------------------------------------------------------------------------- */
/*  Variante 1: derivar                                                        */
/* -------------------------------------------------------------------------- */

interface Comp {
  tex: string;
  expr: string;
  dtex: string;
  dexpr: string;
  rule: string;
  /** Derivada típica con el error de olvidar la regla de la cadena. */
  noChain?: string;
}

type Kind = 'pot' | 'exp' | 'sen' | 'cos' | 'ln' | 'rec' | 'cadena' | 'prod' | 'lnq' | 'raiz';

function comp(rng: Rng, kind: Kind, level: Level): Comp {
  const c = level === 1 ? rng.int(2, 6) : rng.intNZ(-5, 6, [1]);
  const k = level === 1 ? 1 : rng.int(2, 4);
  switch (kind) {
    case 'pot': {
      const n = rng.int(2, level === 1 ? 3 : 5);
      return {
        tex: fmt.coef(c, tpow(n)),
        expr: ex.coef(c, tpowE(n)),
        dtex: fmt.coef(c * n, tpow(n - 1)),
        dexpr: ex.coef(c * n, tpowE(n - 1)),
        rule: 'regla de la potencia',
      };
    }
    case 'exp':
      return {
        tex: fmt.coef(c, expT(k)),
        expr: ex.coef(c, expE(k)),
        dtex: fmt.coef(c * k, expT(k)),
        dexpr: ex.coef(c * k, expE(k)),
        rule: k === 1 ? 'la exponencial es su propia derivada' : 'exponencial con regla de la cadena',
        noChain: k === 1 ? undefined : ex.coef(c, expE(k)),
      };
    case 'sen':
      return {
        tex: fmt.coef(c, sen(k)),
        expr: ex.coef(c, `sen(${tk(k)})`),
        dtex: fmt.coef(c * k, cos(k)),
        dexpr: ex.coef(c * k, `cos(${tk(k)})`),
        rule: k === 1 ? 'la derivada del seno es el coseno' : 'seno con regla de la cadena',
        noChain: k === 1 ? undefined : ex.coef(c, `cos(${tk(k)})`),
      };
    case 'cos':
      return {
        tex: fmt.coef(c, cos(k)),
        expr: ex.coef(c, `cos(${tk(k)})`),
        dtex: fmt.coef(-c * k, sen(k)),
        dexpr: ex.coef(-c * k, `sen(${tk(k)})`),
        rule: k === 1 ? 'la derivada del coseno es menos seno' : 'coseno con regla de la cadena',
        noChain: k === 1 ? undefined : ex.coef(-c, `sen(${tk(k)})`),
      };
    case 'ln':
      return {
        tex: fmt.coef(c, r`\ln t`),
        expr: ex.coef(c, 'ln(t)'),
        dtex: r`\frac{${c}}{t}`,
        dexpr: `${c}/t`,
        rule: 'la derivada de $\\ln t$ es $1/t$',
      };
    case 'rec':
      return {
        tex: r`\frac{${c}}{t}`,
        expr: `${c}/t`,
        dtex: r`${c > 0 ? '-' : ''}\frac{${Math.abs(c)}}{t^{2}}`,
        dexpr: `${-c}/t^2`,
        rule: 'potencia de exponente $-1$',
      };
    case 'cadena': {
      const n = rng.int(3, 5);
      const a = rng.int(1, 6);
      return {
        tex: r`\left(t^{2} + ${a}\right)^{${n}}`,
        expr: `(t^2 + ${a})^${n}`,
        dtex: r`${2 * n}t\left(t^{2} + ${a}\right)^{${n - 1}}`,
        dexpr: `${2 * n}t*(t^2 + ${a})^${n - 1}`,
        rule: 'regla de la cadena',
        noChain: `${n}*(t^2 + ${a})^${n - 1}`,
      };
    }
    case 'prod': {
      const m = rng.intNZ(-4, 4);
      const inner = fmt.terms([[m, 't'], [1, '']]);
      return {
        tex: r`t\,${expT(m)}`.replace('e^{-1t}', 'e^{-t}'),
        expr: `t*${m === -1 ? 'e^(-t)' : expE(m)}`,
        dtex: r`\left(${inner}\right)${m === -1 ? 'e^{-t}' : expT(m)}`,
        dexpr: `(${ex.terms([[m, 't'], [1, '']])})*${m === -1 ? 'e^(-t)' : expE(m)}`,
        rule: 'regla del producto',
        noChain: m === 1 ? undefined : `(t + 1)*${m === -1 ? 'e^(-t)' : expE(m)}`,
      };
    }
    case 'lnq': {
      const a = rng.int(1, 9);
      return {
        tex: r`\ln\left(t^{2} + ${a}\right)`,
        expr: `ln(t^2 + ${a})`,
        dtex: r`\frac{2t}{t^{2} + ${a}}`,
        dexpr: `2t/(t^2 + ${a})`,
        rule: 'logaritmo con regla de la cadena',
        noChain: `1/(t^2 + ${a})`,
      };
    }
    default: {
      const a = rng.int(1, 9);
      return {
        tex: r`\sqrt{t^{2} + ${a}}`,
        expr: `sqrt(t^2 + ${a})`,
        dtex: r`\frac{t}{\sqrt{t^{2} + ${a}}}`,
        dexpr: `t/sqrt(t^2 + ${a})`,
        rule: 'raíz con regla de la cadena',
        noChain: `1/(2sqrt(t^2 + ${a}))`,
      };
    }
  }
}

function derivada(rng: Rng, level: Level): Problem {
  let kinds: Kind[];
  if (level === 1) kinds = ['pot', ...rng.pickN<Kind>(['exp', 'sen', 'cos', 'ln'], 2)];
  else if (level === 2) kinds = [...rng.pickN<Kind>(['exp', 'sen', 'cos'], 2), rng.pick<Kind>(['pot', 'ln', 'rec'])];
  else kinds = rng.pickN<Kind>(['cadena', 'prod', 'lnq', 'raiz', 'sen', 'exp'], 3);
  const comps = rng.shuffle(kinds).map((k) => comp(rng, k, level));
  const dvec = angTex(comps.map((c) => c.dtex));

  const traps: { answer: string[]; message: string }[] = [];
  if (comps.some((c) => c.noChain !== undefined)) {
    traps.push({
      answer: comps.map((c) => c.noChain ?? c.dexpr),
      message: r`Falta la derivada de la función interior (regla de la cadena o del producto) en alguna componente.`,
    });
  }

  return {
    variant: 'derivada',
    statement: r`Calcula $${RP}(t)$ si $${BR}(t) = ${angTex(comps.map((c) => c.tex))}$.`,
    answer: ans.vector(comps.map((c) => c.dexpr), { vars: ['t'] }),
    oracle: comps.map((c, i) => ({ kind: 'derivative' as const, f: c.expr, var: 't', component: i })),
    traps,
    seconds: level === 1 ? 60 : level === 2 ? 80 : 130,
    hints: [
      r`Una función vectorial se deriva componente por componente.`,
      level === 1 ? r`Repasa las derivadas básicas de cada componente.` : r`Revisa en cada componente si hay una función dentro de otra o un producto.`,
    ],
    solution: [
      step(r`Deriva componente por componente: $${RP}(t) = \langle x'(t),\ y'(t),\ z'(t)\rangle$.`),
      ...comps.map((c, i) =>
        step(
          r`Componente ${i + 1}: ${c.rule}.`,
          r`\frac{d}{dt}\left[${c.tex}\right] = ${c.dtex}`,
          i === 0 ? { prompt: r`Deriva $${c.tex}$.`, answer: ans.expr(c.dexpr, { vars: ['t'] }) } : undefined,
        ),
      ),
      step(r`Junta las tres derivadas.`, r`${RP}(t) = ${dvec}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Componentes con derivada conocida en un punto                              */
/* -------------------------------------------------------------------------- */

interface PtComp {
  tex: string;
  expr: string;
  dtex: string;
  /** Valor de la componente en a (entero). */
  value: number;
  /** Valor de la derivada en a (entero). */
  d: number;
}

/** Componente polinómica b t² + c t + e con derivada d en a. */
function poly(rng: Rng, a: number, d: number): PtComp {
  const b = rng.intNZ(-3, 3);
  const c = d - 2 * b * a;
  const e = rng.int(-4, 4);
  const terms: [number, string][] = [[b, 't^{2}'], [c, 't'], [e, '']];
  return {
    tex: fmt.terms(terms),
    expr: ex.terms([[b, 't^2'], [c, 't'], [e, '']]),
    dtex: fmt.terms([[2 * b, 't'], [c, '']]),
    value: b * a * a + c * a + e,
    d,
  };
}

/** Componente trascendente con derivada d ≠ 0 en a = 0. */
function atZero(rng: Rng, d: number): PtComp {
  const divisors = [1, 2, 3].filter((k) => d % k === 0);
  const k = rng.pick(divisors);
  const c = d / k;
  if (rng.bool()) {
    return {
      tex: fmt.coef(c, expT(k)),
      expr: ex.coef(c, expE(k)),
      dtex: fmt.coef(d, expT(k)),
      value: c,
      d,
    };
  }
  return { tex: fmt.coef(c, sen(k)), expr: ex.coef(c, `sen(${tk(k)})`), dtex: fmt.coef(d, cos(k)), value: 0, d };
}

/** Componente con derivada d ≠ 0 en a = 1. */
function atOne(rng: Rng, d: number): PtComp {
  const n = [2, 3].filter((k) => d % k === 0);
  if (n.length > 0 && rng.bool(0.6)) {
    const m = rng.pick(n);
    return { tex: fmt.coef(d / m, tpow(m)), expr: ex.coef(d / m, tpowE(m)), dtex: fmt.coef(d, tpow(m - 1)), value: d / m, d };
  }
  return { tex: fmt.coef(d, r`\ln t`), expr: ex.coef(d, 'ln(t)'), dtex: r`\frac{${d}}{t}`, value: 0, d };
}

interface PtCurve {
  a: number;
  comps: PtComp[];
}

function curveAt(rng: Rng, level: Level, ds?: number[]): PtCurve {
  if (level === 1 && !ds) {
    const a = rng.pick([1, 2, -1, 3]);
    return { a, comps: [0, 1, 2].map(() => poly(rng, a, rng.intNZ(-6, 6))) };
  }
  const a = rng.pick([0, 1]);
  const d = ds ?? [0, 1, 2].map(() => rng.intNZ(-6, 6));
  const special = a === 0 ? atZero : atOne;
  const poliIndex = rng.int(0, 2);
  return { a, comps: d.map((v, i) => (i === poliIndex ? poly(rng, a, v) : special(rng, v))) };
}

const QUADS: [number, number, number, number][] = [
  [1, 2, 2, 3],
  [2, 3, 6, 7],
  [1, 4, 8, 9],
  [4, 4, 7, 9],
  [2, 6, 9, 11],
  [6, 6, 7, 11],
  [3, 4, 12, 13],
];

function valueSteps(cur: PtCurve): SolutionStep[] {
  const d = fmt.vec(...cur.comps.map((c) => c.d));
  return [
    step(r`Deriva cada componente.`, r`${RP}(t) = ${angTex(cur.comps.map((c) => c.dtex))}`),
    step(r`Sustituye $t = ${cur.a}$ en la derivada: eso da el vector tangente en ese instante.`, r`${RP}(${cur.a}) = ${d}`, {
      prompt: r`¿Cuál es la primera componente de $${RP}(${cur.a})$?`,
      answer: ans.num(cur.comps[0]!.d),
    }),
  ];
}

function tangente(rng: Rng, level: Level): Problem {
  const quad = rng.pick(QUADS);
  const ds = level === 3 ? rng.shuffle([quad[0], quad[1], quad[2]]).map((v) => v * rng.sign()) : undefined;
  const cur = curveAt(rng, level === 1 ? 1 : 2, ds);
  const rTex = angTex(cur.comps.map((c) => c.tex));
  const d = cur.comps.map((c) => c.d);

  if (level === 3) {
    const n = quad[3];
    const unit = d.map((v) => Frac.of(v, n));
    return {
      variant: 'tangente',
      statement: r`Sea $${BR}(t) = ${rTex}$. Halla el vector tangente **unitario** $\mathbf{T}$ en $t = ${cur.a}$.`,
      answer: ans.vector(unit),
      oracle: cur.comps.map((c, i) => ({ kind: 'derivative' as const, f: `(${c.expr})/${n}`, var: 't', at: cur.a, component: i })),
      traps: [
        {
          answer: d.map(String),
          message: r`Ese es $${RP}(${cur.a})$, que no es unitario. Divídelo entre su magnitud.`,
        },
      ],
      seconds: 130,
      hints: [r`$\mathbf{T}(t) = \dfrac{${RP}(t)}{|${RP}(t)|}$. No hace falta derivar el cociente: evalúa primero en $t = ${cur.a}$.`],
      solution: [
        ...valueSteps(cur),
        step(r`Calcula la magnitud del vector tangente.`, r`|${RP}(${cur.a})| = \sqrt{${d.map((v) => `${fmt.paren(v)}^{2}`).join(' + ')}} = \sqrt{${n * n}} = ${n}`, {
          prompt: r`¿Cuál es la magnitud de $${RP}(${cur.a})$?`,
          answer: ans.num(n),
        }),
        step(r`Divide el vector tangente entre su magnitud.`, r`\mathbf{T}(${cur.a}) = ${angTex(unit.map((u) => u.toLatex()))}`),
      ],
    };
  }

  return {
    variant: 'tangente',
    statement: r`Sea $${BR}(t) = ${rTex}$. Halla el vector tangente $${RP}(${cur.a})$.`,
    answer: ans.vector(d),
    oracle: cur.comps.map((c, i) => ({ kind: 'derivative' as const, f: c.expr, var: 't', at: cur.a, component: i })),
    traps: [
      {
        answer: cur.comps.map((c) => String(c.value)),
        message: r`Sustituiste en $${BR}$, que da el **punto**. El vector tangente es la derivada evaluada en $t = ${cur.a}$.`,
      },
    ].filter((t) => t.answer.some((v, i) => Number(v) !== d[i])),
    seconds: level === 1 ? 70 : 90,
    hints: [r`Primero deriva y después sustituye $t = ${cur.a}$.`],
    solution: valueSteps(cur),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: recta tangente                                                 */
/* -------------------------------------------------------------------------- */

function rectaTangente(rng: Rng, level: Level): Problem {
  const cur = curveAt(rng, level === 1 ? 1 : 2);
  const p = cur.comps.map((c) => c.value);
  const d = cur.comps.map((c) => c.d);
  const rTex = angTex(cur.comps.map((c) => c.tex));
  const P = fmt.point(...p);
  const line = (q: number[], v: number[]): string[] => q.map((x, i) => ex.terms([[x, ''], [v[i]!, 't']]));
  const lineTex = angTex(p.map((x, i) => fmt.terms([[x, ''], [d[i]!, 't']])));

  // Nivel 3: se da el punto; hay que hallar el parámetro. Una componente debe determinar t.
  if (level === 3) {
    const a = rng.intNZ(-3, 3);
    const m = rng.intNZ(-3, 3);
    const q = rng.int(-4, 4);
    const first: PtComp = {
      tex: fmt.linear(m, q, 't'),
      expr: ex.linear(m, q, 't'),
      dtex: `${m}`,
      value: m * a + q,
      d: m,
    };
    const rest = [poly(rng, a, rng.intNZ(-6, 6)), poly(rng, a, rng.intNZ(-6, 6))];
    const idx = rng.int(0, 2);
    const comps = [...rest];
    comps.splice(idx, 0, first);
    const p3 = comps.map((c) => c.value);
    const d3 = comps.map((c) => c.d);
    const axis = ['x', 'y', 'z'][idx]!;
    const answerTex = angTex(p3.map((x, i) => fmt.terms([[x, ''], [d3[i]!, 't']])));
    return {
      variant: 'recta-tangente',
      statement: r`Halla las ecuaciones paramétricas (con parámetro $t$) de la recta tangente a la curva $${BR}(t) = ${angTex(comps.map((c) => c.tex))}$ en el punto $${fmt.point(...p3)}$.`,
      answer: ans.lineParam(line(p3, d3)),
      oracle: { kind: 'through', points: [p3, p3.map((x, i) => x + d3[i]!)].map((v) => ({ x: v[0]!, y: v[1]!, z: v[2]! })) },
      traps: [{ answer: line(d3, p3), message: r`Intercambiaste los papeles: el punto va sin $t$ y el vector tangente multiplica a $t$.` }].filter(() => p3.some((x, i) => x !== d3[i])),
      seconds: 150,
      hints: [r`Primero encuentra el valor de $t$ que da ese punto; la componente lineal te lo dice.`],
      solution: [
        step(r`Halla el parámetro con la componente lineal (la coordenada $${axis}$).`, r`${first.tex} = ${first.value} \;\Rightarrow\; t = ${a}`, {
          prompt: r`¿Para qué valor de $t$ pasa la curva por el punto?`,
          answer: ans.num(a),
        }),
        step(r`Deriva y evalúa en ese valor: es el vector director de la recta.`, r`${RP}(t) = ${angTex(comps.map((c) => c.dtex))}, \qquad ${RP}(${a}) = ${fmt.vec(...d3)}`),
        step(r`Usa el punto y el vector director.`, r`\mathbf{L}(t) = ${answerTex}`),
      ],
    };
  }

  return {
    variant: 'recta-tangente',
    statement: r`Halla las ecuaciones paramétricas (con parámetro $t$) de la recta tangente a la curva $${BR}(t) = ${rTex}$ en $t = ${cur.a}$.`,
    answer: ans.lineParam(line(p, d)),
    oracle: { kind: 'through', points: [p, p.map((x, i) => x + d[i]!)].map((v) => ({ x: v[0]!, y: v[1]!, z: v[2]! })) },
    traps: [{ answer: line(d, p), message: r`Intercambiaste los papeles: el punto va sin $t$ y el vector tangente multiplica a $t$.` }].filter(() => p.some((x, i) => x !== d[i])),
    seconds: level === 1 ? 100 : 130,
    hints: [r`Una recta necesita un punto y un vector director: usa $${BR}(${cur.a})$ y $${RP}(${cur.a})$.`],
    solution: [
      step(r`Halla el punto de tangencia sustituyendo en la curva.`, r`${BR}(${cur.a}) = ${fmt.vec(...p)}, \text{ es decir, el punto } ${P}`),
      ...valueSteps(cur),
      step(r`La recta pasa por el punto y tiene como director el vector tangente: $\mathbf{L}(t) = ${BR}(${cur.a}) + t\,${RP}(${cur.a})$.`, r`\mathbf{L}(t) = ${lineTex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: integrales                                                     */
/* -------------------------------------------------------------------------- */

interface Int {
  tex: string;
  expr: string;
  anti: string;
  value: string;
  valueTex: string;
}

const eK = (k: number): string => (k === 1 ? 'e' : `e^${k}`);
const eKt = (k: number): string => (k === 1 ? 'e' : `e^{${k}}`);

function powerInt(rng: Rng, b: number): Int {
  const n = rng.int(1, 3);
  const m = rng.intNZ(-3, 4);
  const c = m * (n + 1);
  const v = m * b ** (n + 1);
  return {
    tex: fmt.coef(c, tpow(n)),
    expr: ex.coef(c, tpowE(n)),
    anti: fmt.coef(m, tpow(n + 1)),
    value: String(v),
    valueTex: String(v),
  };
}

function constInt(rng: Rng, b: number): Int {
  const c = rng.intNZ(-6, 6);
  return { tex: `${c}`, expr: `${c}`, anti: fmt.coef(c, 't'), value: String(c * b), valueTex: String(c * b) };
}

function unitInt(rng: Rng, kind: 'exp' | 'ln' | 'atan'): Int {
  const m = rng.intNZ(-3, 4);
  if (kind === 'exp') {
    const k = rng.int(1, 3);
    return {
      tex: fmt.coef(m * k, expT(k)),
      expr: ex.coef(m * k, expE(k)),
      anti: fmt.coef(m, expT(k)),
      value: ex.terms([[m, eK(k)], [-m, '']]),
      valueTex: fmt.terms([[m, eKt(k)], [-m, '']]),
    };
  }
  if (kind === 'ln') {
    return {
      tex: r`\frac{${2 * m}t}{t^{2} + 1}`,
      expr: `${2 * m}t/(t^2 + 1)`,
      anti: fmt.coef(m, r`\ln(t^{2} + 1)`),
      value: ex.coef(m, 'ln(2)'),
      valueTex: fmt.coef(m, r`\ln 2`),
    };
  }
  const c = 4 * m;
  return {
    tex: r`\frac{${c}}{1 + t^{2}}`,
    expr: `${c}/(1 + t^2)`,
    anti: fmt.coef(c, r`\arctan t`),
    value: ex.coef(m, 'pi'),
    valueTex: fmt.pi(m),
  };
}

function trigInt(rng: Rng, kind: 'cos' | 'sen' | 'sen2'): Int {
  const m = rng.intNZ(-6, 6);
  if (kind === 'cos') return { tex: fmt.coef(m, r`\cos t`), expr: ex.coef(m, 'cos(t)'), anti: fmt.coef(m, r`\sen t`), value: String(m), valueTex: String(m) };
  if (kind === 'sen') return { tex: fmt.coef(m, r`\sen t`), expr: ex.coef(m, 'sen(t)'), anti: fmt.coef(-m, r`\cos t`), value: String(m), valueTex: String(m) };
  return { tex: fmt.coef(m, r`\sen 2t`), expr: ex.coef(m, 'sen(2t)'), anti: fmt.coef(Frac.of(-m, 2), r`\cos 2t`), value: String(m), valueTex: String(m) };
}

function definida(rng: Rng, level: Level): Problem {
  let comps: Int[];
  let upper: string;
  let upperExpr: string;
  if (level === 1) {
    const b = rng.int(1, 3);
    upper = `${b}`;
    upperExpr = `${b}`;
    comps = rng.shuffle([powerInt(rng, b), powerInt(rng, b), rng.bool() ? constInt(rng, b) : powerInt(rng, b)]);
  } else if (rng.bool()) {
    upper = '1';
    upperExpr = '1';
    const [k1, k2] = rng.pickN(['exp', 'ln', 'atan'] as const, 2);
    comps = rng.shuffle([unitInt(rng, k1!), unitInt(rng, k2!), powerInt(rng, 1)]);
  } else {
    upper = r`\pi/2`;
    upperExpr = 'pi/2';
    const [k1, k2] = rng.pickN(['cos', 'sen', 'sen2'] as const, 2);
    const c = rng.intNZ(-4, 4);
    const kc: Int = {
      tex: `${2 * c}`,
      expr: `${2 * c}`,
      anti: fmt.coef(2 * c, 't'),
      value: ex.coef(c, 'pi'),
      valueTex: fmt.pi(c),
    };
    comps = rng.shuffle([trigInt(rng, k1!), trigInt(rng, k2!), kc]);
  }
  const upTex = upperExpr === 'pi/2' ? r`\pi/2` : upper;
  const result = angTex(comps.map((c) => c.valueTex));
  return {
    variant: 'integral',
    statement: r`Calcula $\displaystyle\int_{0}^{${upTex}} ${BR}(t)\,\dd t$ si $${BR}(t) = ${angTex(comps.map((c) => c.tex))}$. Da valores exactos.`,
    answer: ans.vector(comps.map((c) => c.value)),
    oracle: comps.map((c, i) => ({ kind: 'integral' as const, f: c.expr, var: 't', a: 0, b: upperExpr, component: i })),
    seconds: level === 1 ? 90 : 140,
    hints: [
      r`Integra cada componente por separado, con los mismos límites.`,
      level === 1 ? r`Usa la regla de la potencia: $\int t^{n}\,\dd t = \frac{t^{n+1}}{n+1} + C$.` : r`No olvides evaluar en el límite inferior: en $t = 0$ no siempre da cero.`,
    ],
    solution: [
      step(r`La integral de una función vectorial es el vector de las integrales de sus componentes.`),
      ...comps.map((c, i) =>
        step(
          r`Componente ${i + 1}: halla una antiderivada y evalúa entre $0$ y $${upTex}$.`,
          r`\int_{0}^{${upTex}} ${c.tex.startsWith('-') ? r`\left(${c.tex}\right)` : c.tex}\,\dd t = \Big[${c.anti}\Big]_{0}^{${upTex}} = ${c.valueTex}`,
          i === 0 ? { prompt: r`¿Cuánto vale la integral de la primera componente?`, answer: ans.exact(c.value) } : undefined,
        ),
      ),
      step(r`Reúne los tres resultados.`, r`\int_{0}^{${upTex}} ${BR}(t)\,\dd t = ${result}`),
    ],
  };
}

interface Ivp {
  dtex: string;
  dexpr: string;
  /** Antiderivada sin constante. */
  anti: [number | Frac, string, string];
  /** Valor de la antiderivada en 0. */
  at0: number;
}

function ivpComp(rng: Rng, kind: 'pot' | 'exp' | 'cos' | 'sen' | 'ln'): Ivp {
  const m = rng.intNZ(-4, 4);
  const k = rng.int(1, 3);
  switch (kind) {
    case 'pot': {
      const n = rng.int(1, 3);
      return { dtex: fmt.coef(m * (n + 1), tpow(n)), dexpr: ex.coef(m * (n + 1), tpowE(n)), anti: [m, tpow(n + 1), tpowE(n + 1)], at0: 0 };
    }
    case 'exp':
      return { dtex: fmt.coef(m * k, expT(k)), dexpr: ex.coef(m * k, expE(k)), anti: [m, expT(k), expE(k)], at0: m };
    case 'cos':
      return { dtex: fmt.coef(m * k, cos(k)), dexpr: ex.coef(m * k, `cos(${tk(k)})`), anti: [m, sen(k), `sen(${tk(k)})`], at0: 0 };
    case 'sen':
      return { dtex: fmt.coef(m * k, sen(k)), dexpr: ex.coef(m * k, `sen(${tk(k)})`), anti: [-m, cos(k), `cos(${tk(k)})`], at0: -m };
    default:
      return { dtex: r`\frac{${2 * m}t}{t^{2} + 1}`, dexpr: `${2 * m}t/(t^2 + 1)`, anti: [m, r`\ln(t^{2} + 1)`, 'ln(t^2 + 1)'], at0: 0 };
  }
}

function valorInicial(rng: Rng): Problem {
  const kinds = rng.pickN(['exp', 'sen', 'pot', 'cos', 'ln'] as const, 3);
  if (!kinds.includes('exp') && !kinds.includes('sen')) kinds[0] = rng.pick(['exp', 'sen'] as const);
  const comps = rng.shuffle(kinds).map((k) => ivpComp(rng, k));
  const r0 = [0, 1, 2].map(() => rng.int(-6, 6));
  const consts = comps.map((c, i) => r0[i]! - c.at0);
  const full = comps.map((c, i) => ex.terms([[c.anti[0], c.anti[2]], [consts[i]!, '']]));
  const fullTex = comps.map((c, i) => fmt.terms([[c.anti[0], c.anti[1]], [consts[i]!, '']]));
  const oracle: Oracle[] = comps.map((c, i) => ({
    kind: 'ode',
    residual: `y1 - (${c.dexpr})`,
    order: 1,
    indep: 't',
    initial: [{ x: 0, order: 0, value: r0[i]! }],
    component: i,
  }));
  const noAdjust = comps.map((c, i) => ex.terms([[c.anti[0], c.anti[2]], [r0[i]!, '']]));
  const traps = noAdjust.some((v, i) => v !== full[i])
    ? [{ answer: noAdjust, message: r`La constante no es $${BR}(0)$ directamente: evalúa la antiderivada en $t = 0$ y despeja la constante.` }]
    : [];
  return {
    variant: 'integral',
    statement: r`Halla $${BR}(t)$ si $${RP}(t) = ${angTex(comps.map((c) => c.dtex))}$ y $${BR}(0) = ${fmt.vec(...r0)}$.`,
    answer: ans.vector(full, { vars: ['t'] }),
    oracle,
    traps,
    seconds: 180,
    hints: [
      r`Integra cada componente; cada una tiene su propia constante.`,
      r`Usa $${BR}(0)$ para hallar las tres constantes. Cuidado: la antiderivada no siempre vale cero en $t = 0$.`,
    ],
    solution: [
      step(
        r`Integra componente por componente. Cada una lleva su constante $C_i$.`,
        r`${BR}(t) = ${angTex(comps.map((c, i) => `${fmt.coef(c.anti[0], c.anti[1])} + C_{${i + 1}}`))}`,
      ),
      step(
        r`Evalúa en $t = 0$ e iguala a $${BR}(0)$ para despejar cada constante.`,
        r`\begin{aligned} ${comps.map((c, i) => (c.at0 === 0 ? `C_{${i + 1}} &= ${r0[i]}` : `${c.at0} + C_{${i + 1}} &= ${r0[i]} \\;\\Rightarrow\\; C_{${i + 1}} = ${consts[i]}`)).join(r` \\ `)} \end{aligned}`,
        { prompt: r`¿Cuánto vale $C_1$?`, answer: ans.num(consts[0]!) },
      ),
      step(r`Sustituye las constantes.`, r`${BR}(t) = ${angTex(fullTex)}`),
    ],
  };
}

function integral(rng: Rng, level: Level): Problem {
  return level === 3 ? valorInicial(rng) : definida(rng, level);
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'funciones-vectoriales/derivadas-integrales',

  lesson: {
    intro: r`Para **derivar o integrar** una función vectorial se trabaja componente por componente. La derivada $${RP}(t)$ es un vector **tangente** a la curva: apunta hacia donde avanza el punto. Con él se escribe la recta tangente, que es la mejor aproximación recta de la curva cerca de un punto.`,

    visual: {
      text: r`Mira la curva \morado{morada}. El punto \rojo{rojo} es $${BR}(1)$ y la flecha \naranja{naranja} es la derivada $${RP}(1)$: **toca** la curva y señala hacia donde avanza el punto.

$$${BR}(t) = \left\langle t,\ t^{2},\ t \right\rangle, \qquad \naranja{${RP}(t)} = \left\langle 1,\ 2t,\ 1 \right\rangle$$

En $t = 1$: el punto es \rojo{$(1, 1, 1)$} y la tangente es \naranja{$\langle 1, 2, 1 \rangle$}. La recta \azul{azul} punteada de la segunda figura, vista en el plano $xy$, sigue esa dirección.`,
      figures: [
        {
          figure: space({
            x: [-0.5, 2.5],
            y: [-0.5, 4],
            z: [-0.5, 2.5],
            curves: [{ x: 't', y: 't^2', z: 't', t: [0, 1.9], color: 'morado' }],
            vectors: [{ from: [1, 1, 1], to: [2, 3, 2], color: 'naranja', label: r`\mathbf{r}'(1)` }],
            points: [{ at: [1, 1, 1], color: 'rojo' }],
            alt: 'Curva morada que sube desde el origen; en el punto uno, uno, uno una flecha naranja apunta en la dirección en que avanza la curva.',
          }),
          caption: r`La flecha \naranja{$\langle 1, 2, 1 \rangle$} es tangente a la curva en el punto rojo.`,
        },
        {
          figure: graph({
            x: [-0.5, 2.5],
            y: [-0.5, 4],
            parametric: [{ x: 't', y: 't^2', t: [0, 2], color: 'morado' }],
            fns: [{ expr: '2x - 1', color: 'azul', dashed: true }],
            segments: [{ from: [1, 1], to: [2, 3], color: 'naranja', arrow: true }],
            points: [{ x: 1, y: 1, color: 'rojo', label: r`t = 1` }],
            alt: 'Vista desde arriba: una parábola morada, su recta tangente azul punteada en el punto uno, uno, y una flecha naranja sobre ella.',
          }),
          caption: r`La recta tangente comparte punto y dirección con la curva.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina un carro en una montaña rusa. En cada momento tiene una posición y también una flecha que dice hacia dónde va. Esa flecha es la derivada. ' +
        'Para sacarla no hay truco nuevo: derivas la primera parte, derivas la segunda y derivas la tercera, cada una por su lado, con las reglas que ya conoces. ' +
        'La recta tangente es el camino que seguiría el carro si de pronto se soltara de la pista y siguiera derecho: necesita dos cosas, el punto donde estás y la flecha que dice hacia dónde. ' +
        'Para integrar haces lo contrario, también parte por parte. Cada parte trae su propia constante, y se calculan con un dato de partida, por ejemplo dónde estabas al inicio. ' +
        'La idea para recordar es: todo se hace una componente a la vez.',
      mnemonic: 'Punto para estar, derivada para avanzar: con los dos armas la recta tangente.',
      selfTalk: '¿Por qué al integrar una función vectorial aparecen tres constantes en lugar de una?',
    },

    reading: {
      text: r`**Definición.** Si $${BR}(t) = \langle f(t), g(t), h(t)\rangle$ con componentes derivables, entonces
$$${RP}(t) = \lim_{h \to 0} \frac{${BR}(t+h) - ${BR}(t)}{h} = \langle f'(t), g'(t), h'(t)\rangle.$$
Si $${RP}(t) \neq \mathbf{0}$, es un **vector tangente** a la curva, y $\mathbf{T}(t) = \dfrac{${RP}(t)}{|${RP}(t)|}$ es el tangente unitario.

**Procedimiento (recta tangente en $t = a$).**

1. Calcula el punto $${BR}(a)$.
2. Calcula $${RP}(t)$ y evalúa en $a$.
3. Escribe $\mathbf{L}(s) = ${BR}(a) + s\,${RP}(a)$.

**Integrales.**

- $\int_a^b ${BR}(t)\,\dd t = \left\langle \int_a^b f,\ \int_a^b g,\ \int_a^b h \right\rangle$.
- La integral indefinida lleva una constante **vectorial** $\mathbf{C} = \langle C_1, C_2, C_3\rangle$, que se determina con una condición inicial.

**Notas.** Valen las reglas de derivación usuales en cada componente. Si $${RP}(a) = \mathbf{0}$, esta fórmula no da una recta tangente.`,
      terms: [
        { term: 'Vector tangente', def: r`Derivada $${RP}(t)$ distinta de cero; apunta en el sentido en que crece $t$.` },
        { term: 'Recta tangente', def: r`Recta que pasa por $${BR}(a)$ con director $${RP}(a)$.` },
        { term: 'Constante vectorial', def: r`Vector de constantes que aparece al integrar.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $a$ para recorrer la elipse $\langle 2\cos t,\ \sen t\rangle$. Antes de cada movimiento, **dibuja en el aire** hacia dónde apuntará la flecha tangente. Encuentra dos valores de $a$ donde la tangente sea horizontal y dos donde sea vertical. ¿Qué componente de $${RP}(a)$ vale cero en cada caso? Compruébalo derivando.`,
      explore: {
        params: [{ name: 'a', label: 'a', min: 0, max: 6.28, step: 0.314, value: 0.628 }],
        graph: graph({
          x: [-4.5, 4.5],
          y: [-3, 3],
          equalAspect: true,
          parametric: [{ x: '2*cos(t)', y: 'sin(t)', t: [0, 6.2832], color: 'morado' }],
          segments: [{ from: ['2*cos(a)', 'sin(a)'], to: ['2*cos(a) - 2*sin(a)', 'sin(a) + cos(a)'], color: 'naranja', arrow: true }],
          points: [{ x: '2*cos(a)', y: 'sin(a)', color: 'rojo' }],
          alt: 'Elipse morada con un punto rojo que se mueve y una flecha naranja tangente que sale de él.',
        }),
        readouts: [
          { label: r`Componente $x$ de la tangente`, expr: '-2*sin(a)', decimals: 2 },
          { label: r`Componente $y$ de la tangente`, expr: 'cos(a)', decimals: 2 },
        ],
        prompt: r`La flecha \naranja{naranja} es $${RP}(a) = \langle -2\sen a,\ \cos a \rangle$.`,
      },
    },

    formulas: [
      r`\mathbf{r}'(t) = \langle f'(t),\ g'(t),\ h'(t) \rangle`,
      r`\mathbf{T}(t) = \frac{\mathbf{r}'(t)}{|\mathbf{r}'(t)|}`,
      r`\mathbf{L}(s) = \mathbf{r}(a) + s\,\mathbf{r}'(a)`,
      r`\int_a^b \mathbf{r}(t)\,\dd t = \left\langle \int_a^b f,\ \int_a^b g,\ \int_a^b h \right\rangle`,
    ],

    mistakes: [
      {
        wrong: r`Dirección de la recta tangente: $${BR}(a)$`,
        right: r`Dirección de la recta tangente: $${RP}(a)$`,
        why: r`$${BR}(a)$ es el **punto**; la dirección la da la derivada. Primero se deriva y después se sustituye.`,
      },
      {
        wrong: r`$\frac{d}{dt}\langle \sen 3t,\ e^{2t},\ t \rangle = \langle \cos 3t,\ e^{2t},\ 1 \rangle$`,
        right: r`$\langle 3\cos 3t,\ 2e^{2t},\ 1 \rangle$`,
        why: r`Se olvidó la regla de la cadena: hay que multiplicar por la derivada de lo de adentro.`,
      },
      {
        wrong: r`$\int_0^{1} \langle e^{t},\ 0,\ 0 \rangle\,\dd t = \langle e,\ 0,\ 0 \rangle$`,
        right: r`$\langle e - 1,\ 0,\ 0 \rangle$`,
        why: r`Hay que restar el valor en el límite inferior: $e^{0} = 1$, no $0$.`,
      },
    ],

    realWorld: r`Un satélite o un brazo robótico usa estas derivadas para saber hacia dónde se mueve, y sus integrales para reconstruir la posición a partir de la velocidad.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'tangente':
        return tangente(rng, level);
      case 'recta-tangente':
        return rectaTangente(rng, level);
      case 'integral':
        return integral(rng, level);
      default:
        return derivada(rng, level);
    }
  },
});
