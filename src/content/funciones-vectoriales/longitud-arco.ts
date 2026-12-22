/**
 * Longitud de arco de curvas en el espacio, función longitud de arco y reparametrización.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac, diff, toExpr, isPerfectSquare } from '@/content/kit';
import type { Level, Oracle, Problem, Rng } from '@/core/types';
import { BR, angTex, radTimes } from './_funciones-vectoriales';

const VARIANTS = ['longitud', 'funcion-arco', 'reparametrizar', 'punto'] as const;
type Variant = (typeof VARIANTS)[number];

const QUADS: [number, number, number, number][] = [
  [1, 2, 2, 3],
  [2, 3, 6, 7],
  [1, 4, 8, 9],
  [4, 4, 7, 9],
  [2, 6, 9, 11],
  [6, 6, 7, 11],
];
/** (R, c, L) con R² + c² = L². */
const TRIPLES: [number, number, number][] = [
  [3, 4, 5],
  [4, 3, 5],
  [6, 8, 10],
  [8, 6, 10],
  [5, 12, 13],
  [12, 5, 13],
  [8, 15, 17],
];
/** (a, b, c) con 2b² = 3ac: la rapidez de ⟨at, bt², ct³⟩ es a + 3ct². */
const CUBICS: [number, number, number][] = [
  [3, 3, 2],
  [6, 6, 4],
  [1, 3, 6],
  [6, 3, 1],
  [2, 3, 3],
  [4, 6, 6],
  [6, 9, 9],
  [3, 6, 8],
];

interface Curve {
  tex: [string, string, string];
  expr: [string, string, string];
  /** Derivadas en LaTeX. */
  dtex: [string, string, string];
  /** Rapidez simplificada: LaTeX, sintaxis del motor. */
  speedTex: string;
  speedExpr: string;
  /** Cómo se simplifica |r'(t)|². */
  normTex: string;
}

/** Rapidez construida con la derivada simbólica (comprobación independiente). */
const rawSpeed = (c: Curve): string => `sqrt(${c.expr.map((e) => `(${toExpr(diff(e, 't'))})^2`).join(' + ')})`;

const lin = (p: number, v: number): [string, string] => [fmt.terms([[p, ''], [v, 't']]), ex.terms([[p, ''], [v, 't']])];

function line(rng: Rng): Curve & { p: number[]; v: number[]; n: number } {
  const quad = rng.pick(QUADS);
  const v = rng.shuffle([quad[0], quad[1], quad[2]]).map((x) => x * rng.sign());
  const p = [rng.int(-5, 5), rng.int(-5, 5), rng.int(-5, 5)];
  const n = quad[3];
  const comps = [0, 1, 2].map((i) => lin(p[i]!, v[i]!));
  return {
    p,
    v,
    n,
    tex: [comps[0]![0], comps[1]![0], comps[2]![0]],
    expr: [comps[0]![1], comps[1]![1], comps[2]![1]],
    dtex: [`${v[0]}`, `${v[1]}`, `${v[2]}`],
    speedTex: `${n}`,
    speedExpr: `${n}`,
    normTex: r`${v.map((x) => `${fmt.paren(x)}^{2}`).join(' + ')} = ${n * n}`,
  };
}

/** Hélice ⟨R cos kt, R sen kt, c t⟩. */
function helix(R: number, c: number, k: number): Curve & { sq: number } {
  const kt = k === 1 ? 't' : `${k}t`;
  const sq = R * R * k * k + c * c;
  const rad = radTimes(1, sq);
  return {
    sq,
    tex: [fmt.coef(R, r`\cos ${kt}`), fmt.coef(R, r`\sen ${kt}`), fmt.coef(c, 't')],
    expr: [ex.coef(R, `cos(${kt})`), ex.coef(R, `sen(${kt})`), ex.coef(c, 't')],
    dtex: [fmt.coef(-R * k, r`\sen ${kt}`), fmt.coef(R * k, r`\cos ${kt}`), `${c}`],
    speedTex: rad.tex,
    speedExpr: rad.expr,
    normTex: r`${fmt.coef(R * R * k * k, r`\sen^{2} ${kt}`)} + ${fmt.coef(R * R * k * k, r`\cos^{2} ${kt}`)} + ${c * c} = ${sq}`,
  };
}

function cubic(a: number, b: number, c: number): Curve {
  return {
    tex: [fmt.coef(a, 't'), fmt.coef(b, 't^{2}'), fmt.coef(c, 't^{3}')],
    expr: [ex.coef(a, 't'), ex.coef(b, 't^2'), ex.coef(c, 't^3')],
    dtex: [`${a}`, fmt.coef(2 * b, 't'), fmt.coef(3 * c, 't^{2}')],
    speedTex: fmt.terms([[a, ''], [3 * c, 't^{2}']]),
    speedExpr: ex.terms([[a, ''], [3 * c, 't^2']]),
    normTex: r`${a * a} + ${fmt.coef(4 * b * b, 't^{2}')} + ${fmt.coef(9 * c * c, 't^{4}')} = \left(${fmt.terms([[a, ''], [3 * c, 't^{2}']])}\right)^{2}`,
  };
}

function logCurve(m: number): Curve {
  return {
    tex: [fmt.coef(2 * m, 't'), fmt.coef(m, 't^{2}'), fmt.coef(m, r`\ln t`)],
    expr: [ex.coef(2 * m, 't'), ex.coef(m, 't^2'), ex.coef(m, 'ln(t)')],
    dtex: [`${2 * m}`, fmt.coef(2 * m, 't'), r`\frac{${m}}{t}`],
    speedTex: r`${fmt.coef(2 * m, 't')} + \frac{${m}}{t}`,
    speedExpr: `${2 * m}t + ${m}/t`,
    normTex: r`${4 * m * m} + ${4 * m * m}t^{2} + \frac{${m * m}}{t^{2}} = \left(${fmt.coef(2 * m, 't')} + \frac{${m}}{t}\right)^{2}`,
  };
}

function expPair(m: number): Curve {
  return {
    tex: [fmt.coef(m, r`\sqrt{2}\,t`), fmt.coef(m, 'e^{t}'), fmt.coef(m, 'e^{-t}')],
    expr: [`${m === 1 ? '' : `${m}*`}sqrt(2)*t`, ex.coef(m, 'e^t'), ex.coef(m, 'e^(-t)')],
    dtex: [fmt.coef(m, r`\sqrt{2}`), fmt.coef(m, 'e^{t}'), fmt.coef(-m, 'e^{-t}')],
    speedTex: m === 1 ? r`e^{t} + e^{-t}` : r`${m}\left(e^{t} + e^{-t}\right)`,
    speedExpr: m === 1 ? 'e^t + e^(-t)' : `${m}*(e^t + e^(-t))`,
    normTex: r`${m === 1 ? '' : `${m * m}\\left(`}2 + e^{2t} + e^{-2t}${m === 1 ? '' : '\\right)'} = ${m === 1 ? '' : `${m * m}`}\left(e^{t} + e^{-t}\right)^{2}`,
  };
}

function spiral(m: number): Curve {
  const c = (body: string): string => fmt.coef(m, body);
  return {
    tex: [c(r`e^{t}\cos t`), c(r`e^{t}\sen t`), c('e^{t}')],
    expr: [ex.coef(m, 'e^t*cos(t)'), ex.coef(m, 'e^t*sen(t)'), ex.coef(m, 'e^t')],
    dtex: [c(r`e^{t}(\cos t - \sen t)`), c(r`e^{t}(\sen t + \cos t)`), c('e^{t}')],
    speedTex: r`${m === 1 ? '' : m}\sqrt{3}\,e^{t}`,
    speedExpr: `${m === 1 ? '' : `${m}*`}sqrt(3)*e^t`,
    normTex: r`${m === 1 ? '' : `${m * m}`}e^{2t}\left[(\cos t - \sen t)^{2} + (\sen t + \cos t)^{2} + 1\right] = ${3 * m * m}e^{2t}`,
  };
}

const rVec = (c: Curve): string => angTex(c.tex);

function derivSteps(c: Curve) {
  return [
    step(r`Deriva componente por componente.`, r`${BR}'(t) = ${angTex(c.dtex)}`),
    step(r`Calcula la rapidez $|${BR}'(t)|$: suma los cuadrados, simplifica y saca la raíz (lo de dentro es positivo).`, r`|${BR}'(t)|^{2} = ${c.normTex} \;\Rightarrow\; |${BR}'(t)| = ${c.speedTex}`, {
      prompt: r`¿Cuál es la rapidez $|${BR}'(t)|$?`,
      answer: ans.expr(c.speedExpr, { vars: ['t'], domain: { t: [0.2, 3] } }),
    }),
  ];
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: longitud                                                       */
/* -------------------------------------------------------------------------- */

interface Len {
  curve: Curve;
  a: string;
  aTex: string;
  b: string;
  bTex: string;
  value: string;
  valueTex: string;
  anti: string;
  trap?: { answer: string; message: string };
}

const noRoot = r`Integraste $|${BR}'(t)|^{2}$. Falta la raíz cuadrada: la longitud es $\int |${BR}'(t)|\,\dd t$.`;

function lengthCase(rng: Rng, level: Level): Len {
  const kind = level === 1 ? rng.pick(['line', 'helix'] as const) : level === 2 ? rng.pick(['cubic', 'cubic', 'helix'] as const) : rng.pick(['log', 'exp', 'spiral'] as const);
  if (kind === 'line') {
    const curve = line(rng);
    const b = rng.int(2, 6);
    return {
      curve,
      a: '0',
      aTex: '0',
      b: `${b}`,
      bTex: `${b}`,
      value: `${curve.n * b}`,
      valueTex: `${curve.n * b}`,
      anti: fmt.coef(curve.n, 't'),
      trap: { answer: `${curve.n * curve.n * b}`, message: noRoot },
    };
  }
  if (kind === 'helix') {
    let R = 3;
    let c = 4;
    let k = 1;
    if (level === 1) {
      [R, c] = rng.pick(TRIPLES);
    } else {
      for (let i = 0; i < 50; i++) {
        R = rng.int(1, 5);
        c = rng.int(1, 6);
        k = rng.int(1, 3);
        if (!isPerfectSquare(R * R * k * k + c * c)) break;
      }
    }
    const curve = helix(R, c, k);
    const m = rng.pick([1, 2, 3, 4]);
    const val = radTimes(m, curve.sq, 'pi');
    return {
      curve,
      a: '0',
      aTex: '0',
      b: ex.pi(m),
      bTex: fmt.pi(m),
      value: val.expr,
      valueTex: val.tex,
      anti: r`${curve.speedTex}\,t`,
      trap: { answer: ex.pi(curve.sq * m), message: noRoot },
    };
  }
  if (kind === 'cubic') {
    const [a, b, c] = rng.pick(CUBICS);
    const sb = rng.sign();
    const curve = cubic(a, b * sb, c);
    const lo = rng.bool(0.3) ? 1 : 0;
    const hi = lo + rng.int(1, 3);
    const v = a * (hi - lo) + c * (hi ** 3 - lo ** 3);
    const sq = Frac.of(a * a * (hi - lo)).add(Frac.of(2 * a * c * (hi ** 3 - lo ** 3))).add(Frac.of(9 * c * c * (hi ** 5 - lo ** 5), 5));
    return {
      curve,
      a: `${lo}`,
      aTex: `${lo}`,
      b: `${hi}`,
      bTex: `${hi}`,
      value: `${v}`,
      valueTex: `${v}`,
      anti: fmt.terms([[a, 't'], [c, 't^{3}']]),
      trap: { answer: sq.toExpr(), message: noRoot },
    };
  }
  if (kind === 'log') {
    const m = rng.int(1, 4);
    const b = rng.int(2, 5);
    const curve = logCurve(m);
    return {
      curve,
      a: '1',
      aTex: '1',
      b: `${b}`,
      bTex: `${b}`,
      value: ex.terms([[m * (b * b - 1), ''], [m, `ln(${b})`]]),
      valueTex: fmt.terms([[m * (b * b - 1), ''], [m, r`\ln ${b}`]]),
      anti: fmt.terms([[m, 't^{2}'], [m, r`\ln t`]]),
    };
  }
  if (kind === 'exp') {
    const m = rng.int(1, 4);
    const k = rng.int(2, 6);
    const curve = expPair(m);
    const v = Frac.of(m * (k * k - 1), k);
    return {
      curve,
      a: '0',
      aTex: '0',
      b: `ln(${k})`,
      bTex: r`\ln ${k}`,
      value: v.toExpr(),
      valueTex: v.toLatex(),
      anti: fmt.terms([[m, 'e^{t}'], [-m, 'e^{-t}']]),
    };
  }
  const m = rng.int(1, 4);
  const k = rng.int(2, 7);
  const curve = spiral(m);
  const val = radTimes(m * (k - 1), 3);
  return {
    curve,
    a: '0',
    aTex: '0',
    b: `ln(${k})`,
    bTex: r`\ln ${k}`,
    value: val.expr,
    valueTex: val.tex,
    anti: r`${m === 1 ? '' : m}\sqrt{3}\,e^{t}`,
  };
}

function longitud(rng: Rng, level: Level): Problem {
  const L = lengthCase(rng, level);
  const oracle: Oracle = { kind: 'integral', f: rawSpeed(L.curve), var: 't', a: L.a, b: L.b };
  return {
    variant: 'longitud',
    statement: r`Calcula la longitud de la curva $${BR}(t) = ${rVec(L.curve)}$ para $${L.aTex} \le t \le ${L.bTex}$. Da el valor exacto.`,
    answer: ans.exact(L.value),
    oracle,
    traps: L.trap && L.trap.answer !== L.value ? [L.trap] : [],
    seconds: level === 1 ? 90 : level === 2 ? 130 : 180,
    hints: [
      r`La longitud es $L = \int_{a}^{b} |${BR}'(t)|\,\dd t$.`,
      level === 3 ? r`Antes de integrar, busca un cuadrado perfecto (o una identidad) dentro de la raíz.` : r`Calcula la rapidez y simplifícala antes de integrar.`,
    ],
    solution: [
      ...derivSteps(L.curve),
      step(r`Integra la rapidez entre los límites.`, r`L = \int_{${L.aTex}}^{${L.bTex}} \left(${L.curve.speedTex}\right)\dd t = \Big[${L.anti}\Big]_{${L.aTex}}^{${L.bTex}} = ${L.valueTex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: función longitud de arco                                       */
/* -------------------------------------------------------------------------- */

function funcionArco(rng: Rng, level: Level): Problem {
  let curve: Curve;
  let sExpr: string;
  let sTex: string;
  if (level === 1) {
    if (rng.bool()) {
      const l = line(rng);
      curve = l;
      sExpr = ex.coef(l.n, 't');
      sTex = fmt.coef(l.n, 't');
    } else {
      const [R, c, L] = rng.pick(TRIPLES);
      curve = helix(R, c, 1);
      sExpr = ex.coef(L, 't');
      sTex = fmt.coef(L, 't');
    }
  } else if (level === 2) {
    const [a, b, c] = rng.pick(CUBICS);
    curve = cubic(a, b * rng.sign(), c);
    sExpr = ex.terms([[a, 't'], [c, 't^3']]);
    sTex = fmt.terms([[a, 't'], [c, 't^{3}']]);
  } else {
    const m = rng.int(1, 5);
    if (rng.bool()) {
      curve = expPair(m);
      sExpr = ex.terms([[m, 'e^t'], [-m, 'e^(-t)']]);
      sTex = fmt.terms([[m, 'e^{t}'], [-m, 'e^{-t}']]);
    } else {
      curve = spiral(m);
      sExpr = `${m === 1 ? '' : `${m}*`}sqrt(3)*(e^t - 1)`;
      sTex = r`${m === 1 ? '' : m}\sqrt{3}\left(e^{t} - 1\right)`;
    }
  }
  return {
    variant: 'funcion-arco',
    statement: r`Halla la función longitud de arco $s(t)$ de la curva $${BR}(t) = ${rVec(curve)}$, medida desde $t = 0$ (con $t \ge 0$).`,
    answer: ans.expr(sExpr, { vars: ['t'] }),
    oracle: { kind: 'ode', residual: `y1 - (${rawSpeed(curve)})`, order: 1, indep: 't', initial: [{ x: 0, order: 0, value: 0 }] },
    traps:
      level === 3
        ? [{ answer: curve.speedExpr, message: r`Esa es la rapidez. La longitud de arco es su integral: $s(t) = \int_{0}^{t} |${BR}'(u)|\,\dd u$.` }]
        : [],
    seconds: level === 1 ? 90 : 140,
    hints: [r`$s(t) = \int_{0}^{t} |${BR}'(u)|\,\dd u$.`, r`Simplifica la rapidez antes de integrar y no olvides restar el valor en $0$.`],
    solution: [
      ...derivSteps(curve),
      step(r`Integra desde $0$ hasta $t$ (usando $u$ como variable muda).`, r`s(t) = \int_{0}^{t} |${BR}'(u)|\,\dd u = ${sTex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: reparametrizar por longitud de arco                            */
/* -------------------------------------------------------------------------- */

function reparametrizar(rng: Rng, level: Level): Problem {
  let curve: Curve;
  let sTex: string;
  let tTex: string;
  /** t como función de s (sintaxis del motor). */
  let tExpr: string;
  let out: string[];
  let outTex: string[];

  const lineOut = (p: number[], v: number[], n: number, extra: number): void => {
    // p + (extra + s/n)·v
    out = p.map((x, i) => ex.terms([[x + extra * v[i]!, ''], [Frac.of(v[i]!, n), 's']]));
    outTex = p.map((x, i) => fmt.terms([[x + extra * v[i]!, ''], [Frac.of(v[i]!, n), 's']]));
  };
  out = [];
  outTex = [];

  if (level === 1) {
    const l = line(rng);
    curve = l;
    sTex = fmt.coef(l.n, 't');
    tTex = r`\frac{s}{${l.n}}`;
    tExpr = `(s/${l.n})`;
    lineOut(l.p, l.v, l.n, 0);
  } else if (level === 2 || rng.bool()) {
    let R: number;
    let c: number;
    let L: { tex: string; expr: string };
    if (level === 2) {
      const [a, b, n] = rng.pick(TRIPLES);
      R = a;
      c = b;
      L = { tex: `${n}`, expr: `${n}` };
    } else {
      R = rng.int(1, 4);
      c = rng.int(1, 4);
      for (let i = 0; i < 50 && isPerfectSquare(R * R + c * c); i++) c = rng.int(1, 6);
      L = radTimes(1, R * R + c * c);
    }
    curve = helix(R, c, 1);
    sTex = r`${L.tex}\,t`;
    tTex = r`\frac{s}{${L.tex}}`;
    tExpr = `(s/(${L.expr}))`;
    const arg = `s/(${L.expr})`;
    out = [ex.coef(R, `cos(${arg})`), ex.coef(R, `sen(${arg})`), `${ex.coef(c, 's')}/(${L.expr})`];
    outTex = [fmt.coef(R, r`\cos\frac{s}{${L.tex}}`), fmt.coef(R, r`\sen\frac{s}{${L.tex}}`), r`\frac{${fmt.coef(c, 's')}}{${L.tex}}`];
  } else {
    const l = line(rng);
    const n = l.n;
    curve = {
      tex: l.p.map((x, i) => fmt.terms([[x, ''], [l.v[i]!, 'e^{t}']])) as Curve['tex'],
      expr: l.p.map((x, i) => ex.terms([[x, ''], [l.v[i]!, 'e^t']])) as Curve['expr'],
      dtex: l.v.map((v) => fmt.coef(v, 'e^{t}')) as Curve['dtex'],
      speedTex: fmt.coef(n, 'e^{t}'),
      speedExpr: ex.coef(n, 'e^t'),
      normTex: r`${n * n}e^{2t}`,
    };
    sTex = r`${n}\left(e^{t} - 1\right)`;
    tTex = r`\ln\left(1 + \frac{s}{${n}}\right)`;
    tExpr = `ln(1 + s/${n})`;
    lineOut(l.p, l.v, n, 1);
  }

  const oracle: Oracle[] = curve.expr.map((e, i) => ({ kind: 'equiv', expr: e.replace(/\bt\b|(?<=\d)t\b/g, tExpr).replace(/e\^t/g, `e^(${tExpr})`), vars: ['s'], component: i }));

  return {
    variant: 'reparametrizar',
    statement: r`Reparametriza la curva $${BR}(t) = ${rVec(curve)}$ por su longitud de arco $s$, medida desde $t = 0$ en el sentido en que crece $t$. Escribe $${BR}(s)$.`,
    answer: ans.vector(out, { vars: ['s'] }),
    oracle,
    traps: [
      {
        answer: curve.expr.map((e) => e.replace(/e\^t/g, 'e^s').replace(/\bt\b|(?<=\d)t\b/g, 's')),
        message: r`Solo cambiaste la letra $t$ por $s$. Primero halla $s(t)$, despeja $t$ en función de $s$ y sustituye.`,
      },
    ],
    seconds: level === 1 ? 120 : 180,
    hints: [r`Halla $s(t) = \int_{0}^{t} |${BR}'(u)|\,\dd u$ y despeja $t$.`, r`Sustituye $t$ en función de $s$ en cada componente.`],
    solution: [
      ...derivSteps(curve),
      step(r`Integra la rapidez desde $0$ para obtener la longitud de arco.`, r`s = ${sTex}`),
      step(r`Despeja $t$ en términos de $s$.`, r`t = ${tTex}`),
      step(r`Sustituye en cada componente de $${BR}(t)$.`, r`${BR}(s) = ${angTex(outTex)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: punto a cierta distancia                                       */
/* -------------------------------------------------------------------------- */

function punto(rng: Rng, level: Level): Problem {
  let curve: Curve;
  let d: { tex: string };
  let t0: { tex: string; value: number };
  let point: string[];
  let pointTex: string[];
  let sTex: string;

  if (level === 1) {
    const l = line(rng);
    const k = rng.int(2, 6);
    curve = l;
    d = { tex: `${l.n * k}` };
    t0 = { tex: `${k}`, value: k };
    sTex = fmt.coef(l.n, 't');
    point = l.p.map((x, i) => `${x + k * l.v[i]!}`);
    pointTex = point;
  } else if (level === 2) {
    const [R, c, L] = rng.pick(TRIPLES);
    const m = rng.int(1, 6);
    curve = helix(R, c, 1);
    d = { tex: fmt.pi(L * m, 2) };
    t0 = { tex: fmt.pi(m, 2), value: (m * Math.PI) / 2 };
    sTex = fmt.coef(L, 't');
    const cs = [1, 0, -1, 0][m % 4]!;
    const sn = [0, 1, 0, -1][m % 4]!;
    point = [`${R * cs}`, `${R * sn}`, ex.pi(c * m, 2)];
    pointTex = [`${R * cs}`, `${R * sn}`, fmt.pi(c * m, 2)];
  } else {
    const [a, b, c] = rng.pick(CUBICS);
    const sb = rng.sign();
    const k = rng.int(1, 3);
    curve = cubic(a, b * sb, c);
    d = { tex: `${a * k + c * k ** 3}` };
    t0 = { tex: `${k}`, value: k };
    sTex = fmt.terms([[a, 't'], [c, 't^{3}']]);
    point = [`${a * k}`, `${b * sb * k * k}`, `${c * k ** 3}`];
    pointTex = point;
  }

  return {
    variant: 'punto',
    statement: r`Una partícula parte del punto $${BR}(0)$ y recorre la curva $${BR}(t) = ${rVec(curve)}$ en el sentido en que crece $t$. ¿En qué punto está después de recorrer una distancia de $${d.tex}$ unidades? Da valores exactos.`,
    answer: ans.tuple(point),
    oracle: curve.expr.map((e, i) => ({ kind: 'value' as const, expr: e, at: { t: t0.value }, component: i })),
    seconds: level === 1 ? 90 : 150,
    hints: [
      r`Primero halla la longitud de arco $s(t)$ desde $t = 0$.`,
      level === 3 ? r`Iguala $s(t)$ a la distancia. La ecuación es cúbica: prueba con enteros pequeños (como $s$ es creciente, solo hay una solución).` : r`Iguala $s(t)$ a la distancia, despeja $t$ y sustituye en $${BR}(t)$.`,
    ],
    solution: [
      ...derivSteps(curve),
      step(r`Integra para obtener la distancia recorrida hasta el tiempo $t$.`, r`s(t) = ${sTex}`),
      step(
        level === 3
          ? r`Iguala a la distancia pedida. Probando enteros, $t = ${t0.tex}$ cumple, y es la única solución porque $s(t)$ es creciente.`
          : r`Iguala a la distancia pedida y despeja $t$.`,
        r`${sTex} = ${d.tex} \;\Rightarrow\; t = ${t0.tex}`,
      ),
      step(r`Sustituye ese valor en la curva.`, r`${BR}\left(${t0.tex}\right) = \left(${pointTex.join(r`,\ `)}\right)`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'funciones-vectoriales/longitud-arco',

  lesson: {
    intro: r`La **longitud de arco** es lo que medirías si pudieras estirar la curva como un hilo. Se obtiene sumando la rapidez $|${BR}'(t)|$ a lo largo del tiempo. Con la función longitud de arco $s(t)$ también puedes describir la curva según la **distancia recorrida** en lugar del tiempo.`,

    visual: {
      text: r`La curva \azul{azul} se puede aproximar con segmentos \naranja{naranjas}. Cuantos más segmentos uses, más se parece la suma de sus longitudes a la longitud real; en el límite se vuelve una integral:

$$L = \int_{a}^{b} \naranja{|${BR}'(t)|}\,\dd t$$

En la segunda figura, una vuelta de hélice se «desenrolla»: queda un triángulo rectángulo con base $2\pi R$ (lo que gira) y altura $2\pi c$ (lo que sube). La hipotenusa \rojo{roja} es la longitud de la vuelta.`,
      figures: [
        {
          figure: graph({
            x: [-2.5, 2.5],
            y: [-2.5, 2.5],
            equalAspect: true,
            parametric: [{ x: '2*cos(t)', y: '2*sin(t)', t: [0, 3.14159], color: 'azul' }],
            segments: [
              { from: [2, 0], to: [1, 1.732], color: 'naranja' },
              { from: [1, 1.732], to: [-1, 1.732], color: 'naranja' },
              { from: [-1, 1.732], to: [-2, 0], color: 'naranja' },
            ],
            points: [
              { x: 2, y: 0, color: 'rojo' },
              { x: 1, y: 1.732, color: 'rojo' },
              { x: -1, y: 1.732, color: 'rojo' },
              { x: -2, y: 0, color: 'rojo' },
            ],
            alt: 'Semicircunferencia azul de radio dos con tres segmentos naranjas que la aproximan por dentro.',
          }),
          caption: r`Tres segmentos miden $6$; la semicircunferencia mide $2\pi \approx 6.28$.`,
        },
        {
          figure: graph({
            x: [-2, 22],
            y: [-2, 14],
            equalAspect: true,
            segments: [
              { from: [0, 0], to: [18.85, 0], color: 'naranja', label: r`2\pi R` },
              { from: [18.85, 0], to: [18.85, 9.42], color: 'verde', label: r`2\pi c` },
              { from: [0, 0], to: [18.85, 9.42], color: 'rojo', label: r`L` },
            ],
            alt: 'Triángulo rectángulo con base naranja, altura verde e hipotenusa roja: una vuelta de hélice desenrollada.',
          }),
          caption: r`Con $R = 3$ y $c = 1.5$: $L = 2\pi\sqrt{R^{2} + c^{2}}$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que caminas por un sendero lleno de curvas y quieres saber cuántos metros caminaste. No basta medir la distancia en línea recta entre el inicio y el final. ' +
        'Lo que haces es sumar pasito por pasito. En cada instante avanzas tanto como tu rapidez multiplicada por un tiempo muy corto, y la integral suma todos esos pedacitos. ' +
        'La rapidez es el tamaño del vector derivada: se elevan al cuadrado sus tres partes, se suman y se saca raíz. ' +
        'Si llevas un contador de metros desde el inicio, ese contador es la función longitud de arco. ' +
        'Y si despejas el tiempo en función del contador, puedes decir dónde estás después de tantos metros. Eso es reparametrizar por longitud de arco. ' +
        'En corto: longitud es la integral de la rapidez.',
      mnemonic: 'Longitud: integra la rapidez.',
      selfTalk: '¿Por qué una curva parametrizada por longitud de arco se recorre siempre con rapidez igual a uno?',
    },

    reading: {
      text: r`**Definición.** Si $${BR}'$ es continua en $[a, b]$ y la curva se recorre una sola vez, su longitud es
$$L = \int_{a}^{b} |${BR}'(t)|\,\dd t = \int_{a}^{b} \sqrt{x'(t)^{2} + y'(t)^{2} + z'(t)^{2}}\,\dd t.$$
La **función longitud de arco** desde $t = a$ es $s(t) = \int_{a}^{t} |${BR}'(u)|\,\dd u$, y cumple $s'(t) = |${BR}'(t)|$.

**Procedimiento para reparametrizar.**

1. Calcula $|${BR}'(t)|$.
2. Integra para obtener $s = s(t)$.
3. Despeja $t = t(s)$ (posible si $|${BR}'(t)| > 0$).
4. Sustituye: $${BR}(s) = ${BR}(t(s))$.

**Notas.**

- En la parametrización por longitud de arco, $\left|\dfrac{d${BR}}{ds}\right| = 1$: avanzar $1$ en $s$ es avanzar una unidad sobre la curva.
- La longitud no depende de la parametrización usada (si no se repiten tramos).
- Muchas integrales de longitud no tienen antiderivada elemental; en esos casos se aproximan numéricamente.`,
      terms: [
        { term: 'Longitud de arco', def: r`Longitud de la curva entre dos valores del parámetro.` },
        { term: 'Rapidez', def: r`Magnitud de la derivada, $|${BR}'(t)|$.` },
        { term: 'Reparametrización por arco', def: r`Descripción de la curva usando como parámetro la distancia recorrida $s$.` },
      ],
    },

    kinesthetic: {
      activity: r`Vas a «desenrollar» una vuelta de la hélice $\langle a\cos t,\ a\sen t,\ ct\rangle$. Primero **predice**: si duplicas $a$ y $c$, ¿qué le pasa a la longitud de una vuelta? Mueve los deslizadores y comprueba. Luego calcula a mano $\int_0^{2\pi} |${BR}'(t)|\,\dd t$ con los valores elegidos y compara con la lectura.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 1, max: 3, step: 0.5, value: 2 },
          { name: 'c', label: 'c', min: 0.5, max: 2, step: 0.5, value: 1 },
        ],
        graph: graph({
          x: [-2, 22],
          y: [-2, 14],
          equalAspect: true,
          segments: [
            { from: [0, 0], to: ['2*pi*a', 0], color: 'naranja' },
            { from: ['2*pi*a', 0], to: ['2*pi*a', '2*pi*c'], color: 'verde' },
            { from: [0, 0], to: ['2*pi*a', '2*pi*c'], color: 'rojo' },
          ],
          alt: 'Triángulo de la vuelta de hélice desenrollada: la base depende del radio y la altura de la subida.',
        }),
        readouts: [
          { label: r`Lo que gira $2\pi a$`, expr: '2*pi*a', decimals: 2 },
          { label: r`Lo que sube $2\pi c$`, expr: '2*pi*c', decimals: 2 },
          { label: r`Longitud $2\pi\sqrt{a^2+c^2}$`, expr: '2*pi*sqrt(a^2 + c^2)', decimals: 2 },
        ],
        prompt: r`La \rojo{hipotenusa} es la longitud de una vuelta.`,
      },
    },

    formulas: [
      r`L = \int_{a}^{b} |\mathbf{r}'(t)|\,\dd t`,
      r`s(t) = \int_{a}^{t} |\mathbf{r}'(u)|\,\dd u`,
      r`\left|\frac{d\mathbf{r}}{ds}\right| = 1`,
    ],

    mistakes: [
      {
        wrong: r`$L = \int_{a}^{b} \left(x'^{2} + y'^{2} + z'^{2}\right)\dd t$`,
        right: r`$L = \int_{a}^{b} \sqrt{x'^{2} + y'^{2} + z'^{2}}\,\dd t$`,
        why: r`Falta la raíz: la rapidez es la magnitud del vector, no su cuadrado.`,
      },
      {
        wrong: r`$\sqrt{9 + 16} = 3 + 4$`,
        right: r`$\sqrt{9 + 16} = \sqrt{25} = 5$`,
        why: r`La raíz de una suma no es la suma de las raíces. Primero suma, después saca la raíz.`,
      },
      {
        wrong: r`La longitud es la distancia entre $${BR}(a)$ y $${BR}(b)$`,
        right: r`La longitud es $\int_a^b |${BR}'(t)|\,\dd t$`,
        why: r`La distancia en línea recta solo coincide si la curva es un segmento recorrido sin regresar.`,
      },
    ],

    realWorld: r`Se usa para calcular cuánto cable lleva un resorte, cuánto material gasta una impresora 3D o la distancia real que recorre un dron.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'funcion-arco':
        return funcionArco(rng, level);
      case 'reparametrizar':
        return reparametrizar(rng, level);
      case 'punto':
        return punto(rng, level);
      default:
        return longitud(rng, level);
    }
  },
});
