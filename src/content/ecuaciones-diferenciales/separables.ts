/**
 * Ecuaciones diferenciales separables: reconocerlas, separar variables, integrar y usar
 * una condición inicial.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng, SimpleAnswer } from '@/core/types';
import { expEx, expTex } from './_ecuaciones-diferenciales-a';

const VARIANTS = ['general', 'valor-inicial', 'implicita', 'reconocer'] as const;
type Variant = (typeof VARIANTS)[number];

/** Fracción `num/den` con signo al frente (num puede ser negativo, den es texto positivo). */
function signedFrac(c: number, bodyNum: string, den: string): string {
  const a = Math.abs(c);
  const numer = a === 1 ? bodyNum : `${a}${bodyNum}`;
  return `${c < 0 ? '-' : ''}\\frac{${numer}}{${den}}`;
}

/** c·x0^p + C, omitiendo el término nulo si x0 = 0. */
function icT(c: number, x0: number, p: number): string {
  return x0 === 0 ? 'C' : fmt.terms([[c, `${fmt.paren(x0)}^{${p}}`], [1, 'C']]);
}
const eT = (n: number): string => (n === 1 ? 'e' : `e^{${n}}`);

const round3 = (v: number): number => Math.round(v * 1000) / 1000;

/* -------------------------------------------------------------------------- */
/*  Variante 1: solución general                                               */
/* -------------------------------------------------------------------------- */

interface Gen {
  ode: string;
  sep: string;
  integrated: string;
  solve: string;
  genTex: string;
  genEx: string;
  residual: string;
  domain?: Record<string, [number, number]>;
  sepNote: string;
  ask: { prompt: string; answer: SimpleAnswer };
  lost: string;
  domainNote?: string;
}

/** y' = a x^n y  →  y = C e^{a x^{n+1}/(n+1)} */
function genExpPot(rng: Rng, n: 1 | 2): Gen {
  const a = n === 1 ? rng.pick([2, 4, -2, -4, 6, -6]) : rng.pick([3, 6, -3, -6]);
  const q = a / (n + 1);
  const xp = n === 1 ? 'x' : 'x^{2}';
  const pow = `x^{${n + 1}}`;
  const exTex = fmt.coef(q, pow);
  return {
    ode: fmt.coef(a, `${xp}y`),
    sep: r`\frac{\dd y}{y} = ${fmt.coef(a, xp)}\,\dd x`,
    integrated: r`\ln|y| = ${exTex} + C_{1}`,
    solve: r`|y| = e^{C_{1}}\,e^{${exTex}} \;\Rightarrow\; y = C\,e^{${exTex}}`,
    genTex: r`y = Ce^{${exTex}}`,
    genEx: `C*e^(${ex.coef(q, `x^${n + 1}`)})`,
    residual: `y1 - (${a})*x^${n}*y`,
    sepNote: r`Divide entre $y$ (suponiendo $y \neq 0$) y multiplica por $\dd x$ para dejar la $y$ a un lado y la $x$ al otro.`,
    ask: { prompt: r`¿Cuánto vale $\displaystyle\int ${fmt.coef(a, xp)}\,\dd x$ (sin constante)?`, answer: ans.potential(ex.coef(q, `x^${n + 1}`), { vars: ['x'] }) },
    lost: r`Al dividir entre $y$ se perdió la solución constante $y = 0$, pero queda incluida al permitir $C = 0$.`,
  };
}

/** y' = k y / x  (x > 0)  →  y = C x^k */
function genPotencia(rng: Rng): Gen {
  const k = rng.pick([2, 3, 4, -2, -3]);
  return {
    ode: signedFrac(k, 'y', 'x'),
    sep: r`\frac{\dd y}{y} = ${signedFrac(k, '', 'x')}\,\dd x`.replace('\\frac{}', '\\frac{1}'),
    integrated: r`\ln|y| = ${k}\ln x + C_{1}`,
    solve: r`|y| = e^{C_{1}}\,x^{${k}} \;\Rightarrow\; y = C\,x^{${k}}`,
    genTex: r`y = Cx^{${k}}`,
    genEx: `C*x^(${k})`,
    residual: `x*y1 - (${k})*y`,
    domain: { x: [0.5, 3] },
    domainNote: r`Supón que $x > 0$.`,
    sepNote: r`Divide entre $y$ y entre $x$ (con $y \neq 0$, $x > 0$) y multiplica por $\dd x$.`,
    ask: { prompt: r`¿Cuánto vale $\displaystyle\int \frac{${k}}{x}\,\dd x$ para $x > 0$ (sin constante)?`, answer: ans.potential(`${k}*ln(x)`, { vars: ['x'], domain: { x: [0.5, 3] } }) },
    lost: r`La solución constante $y = 0$ queda incluida con $C = 0$. Como $x > 0$, $\ln|x| = \ln x$.`,
  };
}

/** y' = a(y - b)  →  y = b + C e^{ax} */
function genDesplazada(rng: Rng, expanded: boolean): Gen {
  const a = rng.pick([2, 3, -1, -2, -3, 4]);
  const b = rng.intNZ(-5, 5);
  const factored = a === 1 ? fmt.linear(1, -b, 'y') : fmt.coef(a, `(${fmt.linear(1, -b, 'y')})`);
  return {
    ode: expanded ? fmt.terms([[a, 'y'], [-a * b, '']]) : factored,
    sep: r`\frac{\dd y}{${fmt.linear(1, -b, 'y')}} = ${a}\,\dd x`,
    integrated: r`\ln\left|${fmt.linear(1, -b, 'y')}\right| = ${fmt.coef(a, 'x')} + C_{1}`,
    solve: r`${fmt.linear(1, -b, 'y')} = C\,e^{${fmt.coef(a, 'x')}} \;\Rightarrow\; y = ${fmt.terms([[b, ''], [1, `Ce^{${fmt.coef(a, 'x')}}`]])}`,
    genTex: r`y = ${fmt.terms([[b, ''], [1, `Ce^{${fmt.coef(a, 'x')}}`]])}`,
    genEx: ex.terms([[b, ''], [1, `C*${expEx(a)}`]]),
    residual: `y1 - (${a})*(y - (${b}))`,
    sepNote: expanded
      ? r`Factoriza el lado derecho: $${fmt.terms([[a, 'y'], [-a * b, '']])} = ${a === 1 ? '' : a}(${fmt.linear(1, -b, 'y')})$. Luego divide entre $${fmt.linear(1, -b, 'y')}$ (con $y \neq ${b}$) y multiplica por $\dd x$.`
      : r`Divide entre $${fmt.linear(1, -b, 'y')}$ (con $y \neq ${b}$) y multiplica por $\dd x$.`,
    ask: { prompt: r`¿Cuánto vale $\displaystyle\int \frac{\dd y}{${fmt.linear(1, -b, 'y')}}$ (sin constante)? Usa $\ln$ y valor absoluto.`, answer: ans.potential(`ln(abs(${ex.linear(1, -b, 'y')}))`, { vars: ['y'] }) },
    lost: r`Al dividir se perdió la solución constante $y = ${b}$, pero queda incluida con $C = 0$.`,
  };
}

/** y' = k x² y²  →  y = -3 / (k x³ + C) */
function genCuadrado(rng: Rng): Gen {
  const k = rng.pick([1, 2, 3]);
  return {
    ode: fmt.coef(k, 'x^{2}y^{2}'),
    sep: r`\frac{\dd y}{y^{2}} = ${fmt.coef(k, 'x^{2}')}\,\dd x`,
    integrated: r`-\frac{1}{y} = ${k === 1 ? '' : `\\frac{${k}}{3}`}${k === 1 ? '\\frac{x^{3}}{3}' : 'x^{3}'} + C_{1}`,
    solve: r`y = -\frac{1}{${k === 1 ? '\\frac{x^{3}}{3}' : `\\frac{${k}}{3}x^{3}`} + C_{1}} = -\frac{3}{${fmt.terms([[k, 'x^{3}'], [1, 'C']])}}`,
    genTex: r`y = -\frac{3}{${fmt.terms([[k, 'x^{3}'], [1, 'C']])}}`,
    genEx: `-3/(${ex.terms([[k, 'x^3'], [1, 'C']])})`,
    residual: `y1 - ${k}*x^2*y^2`,
    domain: { x: [0.2, 0.8] },
    sepNote: r`Divide entre $y^{2}$ (con $y \neq 0$) y multiplica por $\dd x$.`,
    ask: { prompt: r`¿Cuánto vale $\displaystyle\int \frac{\dd y}{y^{2}}$ (sin constante)?`, answer: ans.potential('-1/y', { vars: ['y'], domain: { y: [0.5, 3] } }) },
    lost: r`Se perdió la solución constante $y = 0$; aquí **no** está incluida en la fórmula (ninguna $C$ la produce).`,
  };
}

/** y' = y cos x → y = C e^{sen x};  y' = y sen x → y = C e^{-cos x} */
function genTrig(rng: Rng): Gen {
  if (rng.bool()) {
    return {
      ode: r`y\cos x`,
      sep: r`\frac{\dd y}{y} = \cos x\,\dd x`,
      integrated: r`\ln|y| = \sen x + C_{1}`,
      solve: r`|y| = e^{C_{1}}\,e^{\sen x} \;\Rightarrow\; y = C\,e^{\sen x}`,
      genTex: r`y = Ce^{\sen x}`,
      genEx: 'C*e^(sin(x))',
      residual: 'y1 - y*cos(x)',
      sepNote: r`Divide entre $y$ (con $y \neq 0$) y multiplica por $\dd x$.`,
      ask: { prompt: r`¿Cuánto vale $\displaystyle\int \cos x\,\dd x$ (sin constante)?`, answer: ans.potential('sin(x)', { vars: ['x'] }) },
      lost: r`La solución constante $y = 0$ queda incluida con $C = 0$.`,
    };
  }
  return {
    ode: r`y\sen x`,
    sep: r`\frac{\dd y}{y} = \sen x\,\dd x`,
    integrated: r`\ln|y| = -\cos x + C_{1}`,
    solve: r`|y| = e^{C_{1}}\,e^{-\cos x} \;\Rightarrow\; y = C\,e^{-\cos x}`,
    genTex: r`y = Ce^{-\cos x}`,
    genEx: 'C*e^(-cos(x))',
    residual: 'y1 - y*sin(x)',
    sepNote: r`Divide entre $y$ (con $y \neq 0$) y multiplica por $\dd x$.`,
    ask: { prompt: r`¿Cuánto vale $\displaystyle\int \sen x\,\dd x$ (sin constante)?`, answer: ans.potential('-cos(x)', { vars: ['x'] }) },
    lost: r`La solución constante $y = 0$ queda incluida con $C = 0$.`,
  };
}

function general(rng: Rng, level: Level): Problem {
  const g: Gen =
    level === 1
      ? rng.pick([() => genExpPot(rng, 1), () => genDesplazada(rng, false)])()
      : level === 2
        ? rng.pick([() => genExpPot(rng, 1), () => genPotencia(rng), () => genDesplazada(rng, true), () => genExpPot(rng, 2)])()
        : rng.pick([() => genCuadrado(rng), () => genTrig(rng), () => genExpPot(rng, 2), () => genDesplazada(rng, true), () => genPotencia(rng)])();
  return {
    variant: 'general',
    statement: r`Halla la solución general de la ecuación diferencial $y' = ${g.ode}$.${g.domainNote ? ` ${g.domainNote}` : ''} Escribe $y$ en función de $x$ y usa $C$ para la constante.`,
    answer: ans.odeGeneral(g.genEx, g.residual, 1, g.domain ? { domain: g.domain } : {}),
    oracle: { kind: 'ode', residual: g.residual, order: 1 },
    seconds: level === 1 ? 90 : level === 2 ? 130 : 170,
    hints: [
      r`Escribe $y' = \dfrac{\dd y}{\dd x}$ y pasa todo lo que lleva $y$ al lado de $\dd y$ y todo lo que lleva $x$ al lado de $\dd x$.`,
      r`Integra cada lado y no olvides **una** constante $C$. Despeja $y$ con la exponencial al final.`,
    ],
    solution: [
      step(g.sepNote, g.sep),
      step(r`Integra cada lado (una sola constante $C_{1}$, del lado de $x$).`, g.integrated, g.ask),
      step(r`Despeja $y$ aplicando la exponencial y agrupando las constantes en una sola $C$.`, g.solve),
      step(r`La solución general es $${g.genTex}$ con $C$ una constante arbitraria. ${g.lost}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: problema de valor inicial                                      */
/* -------------------------------------------------------------------------- */

interface Ivp {
  ode: string;
  sep: string;
  integrated: string;
  /** Ecuación para la constante tras aplicar la condición (LaTeX). */
  icEq: string;
  /** Valor de la constante (LaTeX) y respuesta de la pregunta intermedia. */
  cVal: string;
  cAsk: SimpleAnswer;
  /** Solución particular. */
  solTex: string;
  solEx: string;
  residual: string;
  x0: number;
  y0Tex: string;
  y0: number;
  domain?: Record<string, [number, number]>;
  note?: string;
  /** Texto del paso de despeje (opcional). */
  solveNote?: string;
}

/** y' = a x y,  y(x0) = y0 →  y = y0 e^{(a/2)(x² - x0²)} */
function ivpExpPot(rng: Rng, level: Level): Ivp {
  const a = rng.pick([2, 4, -2, -4]);
  const x0 = level === 1 ? 0 : rng.pick([0, 1, -1]);
  const y0 = rng.pick([1, 2, 3, 5, -1, -2]);
  const q = a / 2;
  const cExpr = x0 === 0 ? String(y0) : ex.coef(y0, `e^(${-q * x0 * x0})`);
  return {
    ode: fmt.coef(a, 'xy'),
    sep: r`\frac{\dd y}{y} = ${fmt.coef(a, 'x')}\,\dd x`,
    integrated: r`\ln|y| = ${fmt.coef(q, 'x^{2}')} + C_{1} \;\Rightarrow\; y = Ce^{${fmt.coef(q, 'x^{2}')}}`,
    icEq: x0 === 0 ? r`${y0} = C\,e^{0} = C` : r`${y0} = C\,${eT(q * x0 * x0)}`,
    cVal: x0 === 0 ? `${y0}` : r`${fmt.coef(y0, eT(-q * x0 * x0))}`,
    cAsk: ans.expr(cExpr, { vars: [] }),
    solTex: r`y = ${fmt.coef(y0, `e^{${fmt.terms([[q, 'x^{2}'], [-q * x0 * x0, '']])}}`)}`,
    solEx: ex.coef(y0, `e^(${ex.terms([[q, 'x^2'], [-q * x0 * x0, '']])})`),
    residual: `y1 - (${a})*x*y`,
    x0,
    y0,
    y0Tex: String(y0),
  };
}

/** y' = k y / x,  y(x0) = c x0^k →  y = c x^k  (x > 0) */
function ivpPotencia(rng: Rng, level: Level): Ivp {
  const k = rng.pick([2, 3, 4]);
  const x0 = level === 2 ? 1 : rng.pick([1, 2]);
  const c = rng.pick([2, 3, -1, -2, 4]);
  const y0 = c * x0 ** k;
  return {
    ode: signedFrac(1, `${k}y`, 'x'),
    sep: r`\frac{\dd y}{y} = \frac{${k}}{x}\,\dd x`,
    integrated: r`\ln|y| = ${k}\ln x + C_{1} \;\Rightarrow\; y = Cx^{${k}}`,
    icEq: r`${y0} = C\cdot ${x0}^{${k}} = ${x0 ** k}\,C`,
    cVal: `${c}`,
    cAsk: ans.num(c),
    solTex: r`y = ${fmt.coef(c, `x^{${k}}`)}`,
    solEx: ex.coef(c, `x^${k}`),
    residual: `x*y1 - ${k}*y`,
    x0,
    y0,
    y0Tex: String(y0),
    domain: { x: [0.5, 3] },
    note: r`Supón $x > 0$.`,
  };
}

/** y' = a(y - b),  y(0) = y0 →  y = b + (y0 - b) e^{ax} */
function ivpDesplazada(rng: Rng, expanded: boolean): Ivp {
  const a = rng.pick([1, 2, 3, -1, -2]);
  const b = rng.intNZ(-4, 4);
  let y0 = rng.int(-5, 6);
  if (y0 === b) y0 = b + rng.pick([2, 3, -2]);
  const C = y0 - b;
  const factored = a === 1 ? fmt.linear(1, -b, 'y') : fmt.coef(a, `(${fmt.linear(1, -b, 'y')})`);
  return {
    ode: expanded ? fmt.terms([[a, 'y'], [-a * b, '']]) : factored,
    sep: r`\frac{\dd y}{${fmt.linear(1, -b, 'y')}} = ${a}\,\dd x`,
    integrated: r`\ln\left|${fmt.linear(1, -b, 'y')}\right| = ${fmt.coef(a, 'x')} + C_{1} \;\Rightarrow\; y = ${fmt.terms([[b, ''], [1, `Ce^{${fmt.coef(a, 'x')}}`]])}`,
    icEq: r`${y0} = ${fmt.terms([[b, ''], [1, 'C']])}`,
    cVal: `${C}`,
    cAsk: ans.num(C),
    solTex: r`y = ${fmt.terms([[b, ''], [C, expTex(a)]])}`,
    solEx: ex.terms([[b, ''], [C, expEx(a)]]),
    residual: `y1 - (${a})*(y - (${b}))`,
    x0: 0,
    y0,
    y0Tex: String(y0),
    solveNote: expanded ? r`Primero factoriza el lado derecho: $${fmt.terms([[a, 'y'], [-a * b, '']])} = ${a === 1 ? '' : a}(${fmt.linear(1, -b, 'y')})$. ` : '',
  };
}

/** y' = c x / y,  y(x0) = y0 > 0 →  y = sqrt(c x² + K) */
function ivpRaiz(rng: Rng, level: Level): Ivp {
  for (let i = 0; i < 100; i++) {
    const c = rng.pick(level === 2 ? [1, 2, -1, 3] : [1, 2, -1, -2, 3]);
    const x0 = level === 2 ? 0 : rng.pick([1, -1, 2, -2]);
    const y0 = rng.int(1, 5);
    const K = y0 * y0 - c * x0 * x0;
    if (K <= 0) continue;
    const w = c < 0 ? Math.floor(0.9 * Math.sqrt(K / -c) * 100) / 100 : 3;
    return {
      ode: signedFrac(c, 'x', 'y'),
      sep: r`y\,\dd y = ${fmt.coef(c, 'x')}\,\dd x`,
      integrated: r`\frac{y^{2}}{2} = ${signedFrac(c, 'x^{2}', '2')} + C_{1} \;\Rightarrow\; y^{2} = ${fmt.terms([[c, 'x^{2}'], [1, 'C']])}`,
      icEq: x0 === 0 ? r`${y0}^{2} = C` : r`${y0}^{2} = ${icT(c, x0, 2)}`,
      cVal: `${K}`,
      cAsk: ans.num(K),
      solTex: r`y = \sqrt{${fmt.terms([[c, 'x^{2}'], [K, '']])}}`,
      solEx: `sqrt(${ex.terms([[c, 'x^2'], [K, '']])})`,
      residual: `y*y1 - (${c})*x`,
      x0,
      y0,
      y0Tex: String(y0),
      domain: { x: [-w, w] },
      note: r`Toma la raíz positiva, pues $y(${x0}) = ${y0} > 0$.`,
    };
  }
  throw new Error('ivpRaiz: sin parámetros válidos');
}

/** y' = 3m x² y²,  y(0) = 1/p →  y = 1 / (p - m x³) */
function ivpCuadrado(rng: Rng): Ivp {
  const m = rng.pick([1, 2]);
  const p = rng.pick([2, 3, 4, 5]);
  const w = Math.floor(0.8 * Math.cbrt(p / m) * 100) / 100;
  return {
    ode: fmt.coef(3 * m, 'x^{2}y^{2}'),
    sep: r`\frac{\dd y}{y^{2}} = ${fmt.coef(3 * m, 'x^{2}')}\,\dd x`,
    integrated: r`-\frac{1}{y} = ${fmt.coef(m, 'x^{3}')} + C \;\Rightarrow\; y = -\frac{1}{${fmt.terms([[m, 'x^{3}'], [1, 'C']])}}`,
    icEq: r`\frac{1}{${p}} = -\frac{1}{C} \;\Rightarrow\; C = -${p}`,
    cVal: `-${p}`,
    cAsk: ans.num(-p),
    solTex: r`y = \frac{1}{${fmt.terms([[1, `${p}`.replace(/^/, '')], [-m, 'x^{3}']])}}`,
    solEx: `1/(${ex.terms([[p, ''], [-m, 'x^3']])})`,
    residual: `y1 - ${3 * m}*x^2*y^2`,
    x0: 0,
    y0: 1 / p,
    y0Tex: String(fmt.frac(1, p)),
    domain: { x: [-1, w] },
    note: r`(Es válida donde $${p} - ${m === 1 ? '' : m}x^{3} \neq 0$.)`,
  };
}

/** y' = y sen x, y(0) = y0 →  y = y0 e^{1 - cos x} */
function ivpTrig(rng: Rng): Ivp {
  const y0 = rng.pick([1, 2, 3, -1, -2]);
  return {
    ode: r`y\sen x`,
    sep: r`\frac{\dd y}{y} = \sen x\,\dd x`,
    integrated: r`\ln|y| = -\cos x + C_{1} \;\Rightarrow\; y = Ce^{-\cos x}`,
    icEq: r`${y0} = C\,e^{-\cos 0} = C\,e^{-1}`,
    cVal: r`${fmt.coef(y0, 'e')}`,
    cAsk: ans.expr(ex.coef(y0, 'e')),
    solTex: r`y = ${fmt.coef(y0, 'e^{1 - \\cos x}')}`,
    solEx: ex.coef(y0, 'e^(1 - cos(x))'),
    residual: 'y1 - y*sin(x)',
    x0: 0,
    y0,
    y0Tex: String(y0),
  };
}

/** y' = 2x√y, y(0) = y0² →  y = (x²/2 + y0)² */
function ivpRadical(rng: Rng): Ivp {
  const s = rng.pick([1, 2, 3, 4]);
  return {
    ode: r`2x\sqrt{y}`,
    sep: r`\frac{\dd y}{\sqrt{y}} = 2x\,\dd x`,
    integrated: r`2\sqrt{y} = x^{2} + C_{1} \;\Rightarrow\; \sqrt{y} = \frac{x^{2}}{2} + C`,
    icEq: r`\sqrt{${s * s}} = \frac{0^{2}}{2} + C \;\Rightarrow\; ${s} = C`,
    cVal: `${s}`,
    cAsk: ans.num(s),
    solTex: r`y = \left(\frac{x^{2}}{2} + ${s}\right)^{2}`,
    solEx: `(x^2/2 + ${s})^2`,
    residual: 'y1 - 2*x*sqrt(y)',
    x0: 0,
    y0: s * s,
    y0Tex: String(s * s),
    note: r`Se usa $\sqrt{y} \ge 0$.`,
  };
}

function valorInicial(rng: Rng, level: Level): Problem {
  const iv: Ivp =
    level === 1
      ? rng.pick([() => ivpExpPot(rng, 1), () => ivpDesplazada(rng, false)])()
      : level === 2
        ? rng.pick([() => ivpExpPot(rng, 2), () => ivpPotencia(rng, 2), () => ivpDesplazada(rng, true), () => ivpRaiz(rng, 2)])()
        : rng.pick([() => ivpRaiz(rng, 3), () => ivpCuadrado(rng), () => ivpTrig(rng), () => ivpRadical(rng), () => ivpPotencia(rng, 3)])();
  const solRhs = iv.solTex.replace(/^y = /, '');
  return {
    variant: 'valor-inicial',
    statement: r`Resuelve el problema de valor inicial $y' = ${iv.ode}, \quad y(${iv.x0}) = ${iv.y0Tex}$.${iv.note && !/^(Toma|Se usa|\()/.test(iv.note) ? ` ${iv.note}` : ''} Escribe $y$ en función de $x$.`,
    answer: ans.expr(iv.solEx, iv.domain ? { vars: ['x'], domain: iv.domain } : { vars: ['x'] }),
    oracle: { kind: 'ode', residual: iv.residual, order: 1, initial: [{ x: iv.x0, order: 0, value: iv.y0 }] },
    seconds: level === 1 ? 100 : level === 2 ? 150 : 200,
    hints: [
      r`Separa variables, integra y despeja $y$ **antes** de usar la condición inicial. Después sustituye $x = ${iv.x0}$ y $y = ${iv.y0Tex}$ para hallar la constante.`,
      r`Una sola constante de integración basta; la condición inicial la fija.`,
    ],
    solution: [
      step(r`${iv.solveNote ?? ''}Separa variables: lo de $y$ con $\dd y$ y lo de $x$ con $\dd x$.`, iv.sep),
      step(r`Integra ambos lados y despeja $y$ (una constante de integración).${iv.note && iv.note.startsWith('Se usa') ? '' : ''}`, iv.integrated),
      step(r`Aplica la condición inicial $y(${iv.x0}) = ${iv.y0Tex}$ para hallar $C$.`, `${iv.icEq} \\;\\Rightarrow\\; C = ${iv.cVal}`, { prompt: r`¿Cuánto vale $C$?`, answer: iv.cAsk }),
      step(r`Sustituye $C$ en la solución general.${iv.note && (iv.note.startsWith('Toma') || iv.note.startsWith('(')) ? ` ${iv.note}` : ''}`, iv.solTex),
      step(r`La solución del problema es $y = ${solRhs}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: solución en forma implícita                                    */
/* -------------------------------------------------------------------------- */

interface Imp {
  ode: string;
  sep: string;
  integrated: string;
  icEq: string;
  K: number;
  lhs: string;
  rhs: string;
  relTex: string;
  x0: number;
  y0: number;
  /** y(x) en la rama que pasa por el punto inicial. */
  yAt: (x: number) => number;
  /** Valor de y donde la pendiente no está definida. */
  sing?: number;
  askInt: { prompt: string; answer: SimpleAnswer };
}

function impCuadrado(rng: Rng, level: Level): Imp {
  for (let i = 0; i < 100; i++) {
    const c = rng.pick([1, 2, -1, -4, 4, 3]);
    const x0 = level === 2 ? 0 : rng.pick([0, 1, -1, 2, 3]);
    const y0 = rng.intNZ(-5, 5);
    const K = y0 * y0 - c * x0 * x0;
    if (K === 0) continue;
    const sg = Math.sign(y0);
    return {
      ode: signedFrac(c, 'x', 'y'),
      sep: r`y\,\dd y = ${fmt.coef(c, 'x')}\,\dd x`,
      integrated: r`\frac{y^{2}}{2} = ${signedFrac(c, 'x^{2}', '2')} + C_{1} \;\Rightarrow\; y^{2} = ${fmt.terms([[c, 'x^{2}'], [1, 'C']])}`,
      icEq: r`${fmt.paren(y0)}^{2} = ${icT(c, x0, 2)} \;\Rightarrow\; C = ${K}`,
      K,
      lhs: 'y^2',
      rhs: ex.terms([[c, 'x^2'], [K, '']]),
      relTex: r`y^{2} = ${fmt.terms([[c, 'x^{2}'], [K, '']])}`,
      x0,
      y0,
      yAt: (x) => sg * Math.sqrt(c * x * x + K),
      askInt: { prompt: r`¿Cuánto vale $\displaystyle\int y\,\dd y$ (sin constante)?`, answer: ans.potential('y^2/2', { vars: ['y'] }) },
    };
  }
  throw new Error('impCuadrado');
}

function impShift(rng: Rng): Imp {
  for (let i = 0; i < 100; i++) {
    const c = rng.pick([1, 2, 3, -1]);
    const x0 = rng.pick([0, 0, 1, -1]);
    const y0 = rng.int(-5, 5);
    if (y0 === -1) continue;
    const K = (y0 + 1) ** 2 - c * x0 * x0;
    if (K === 0) continue;
    const sg = Math.sign(y0 + 1);
    return {
      ode: signedFrac(c, 'x', 'y + 1'),
      sep: r`(y + 1)\,\dd y = ${fmt.coef(c, 'x')}\,\dd x`,
      integrated: r`\frac{(y + 1)^{2}}{2} = ${signedFrac(c, 'x^{2}', '2')} + C_{1} \;\Rightarrow\; (y + 1)^{2} = ${fmt.terms([[c, 'x^{2}'], [1, 'C']])}`,
      icEq: r`(${y0} + 1)^{2} = ${icT(c, x0, 2)} \;\Rightarrow\; C = ${K}`,
      K,
      lhs: '(y + 1)^2',
      rhs: ex.terms([[c, 'x^2'], [K, '']]),
      relTex: r`(y + 1)^{2} = ${fmt.terms([[c, 'x^{2}'], [K, '']])}`,
      x0,
      y0,
      yAt: (x) => -1 + sg * Math.sqrt(c * x * x + K),
      sing: -1,
      askInt: { prompt: r`¿Cuánto vale $\displaystyle\int (y + 1)\,\dd y$ (sin constante)? Cualquier forma que difiera en una constante sirve.`, answer: ans.potential('(y+1)^2/2', { vars: ['y'] }) },
    };
  }
  throw new Error('impShift');
}

function impCubo(rng: Rng): Imp {
  const c = rng.pick([1, 2, 3]);
  const x0 = rng.pick([0, 1, -1, 2]);
  const y0 = rng.pick([1, 2, -1, -2, 3]);
  const K = y0 ** 3 - c * x0 ** 3;
  return {
    ode: r`\frac{${c === 1 ? '' : c}x^{2}}{y^{2}}`,
    sep: r`y^{2}\,\dd y = ${fmt.coef(c, 'x^{2}')}\,\dd x`,
    integrated: r`\frac{y^{3}}{3} = ${signedFrac(c, 'x^{3}', '3')} + C_{1} \;\Rightarrow\; y^{3} = ${fmt.terms([[c, 'x^{3}'], [1, 'C']])}`,
    icEq: r`${fmt.paren(y0)}^{3} = ${icT(c, x0, 3)} \;\Rightarrow\; C = ${K}`,
    K,
    lhs: 'y^3',
    rhs: ex.terms([[c, 'x^3'], [K, '']]),
    relTex: r`y^{3} = ${fmt.terms([[c, 'x^{3}'], [K, '']])}`,
    x0,
    y0,
    yAt: (x) => Math.cbrt(c * x ** 3 + K),
    askInt: { prompt: r`¿Cuánto vale $\displaystyle\int y^{2}\,\dd y$ (sin constante)?`, answer: ans.potential('y^3/3', { vars: ['y'] }) },
  };
}

function impExp(rng: Rng): Imp {
  for (let i = 0; i < 50; i++) {
    const y0 = rng.pick([2, 3, 4, -2, -3]);
    const K = y0 * y0 - 2;
    return {
      ode: r`\frac{e^{x}}{y}`,
      sep: r`y\,\dd y = e^{x}\,\dd x`,
      integrated: r`\frac{y^{2}}{2} = e^{x} + C_{1} \;\Rightarrow\; y^{2} = 2e^{x} + C`,
      icEq: r`${fmt.paren(y0)}^{2} = 2e^{0} + C = 2 + C \;\Rightarrow\; C = ${K}`,
      K,
      lhs: 'y^2',
      rhs: `2e^x + ${K}`,
      relTex: r`y^{2} = 2e^{x} + ${K}`,
      x0: 0,
      y0,
      yAt: (x) => Math.sign(y0) * Math.sqrt(2 * Math.exp(x) + K),
      askInt: { prompt: r`¿Cuánto vale $\displaystyle\int y\,\dd y$ (sin constante)?`, answer: ans.potential('y^2/2', { vars: ['y'] }) },
    };
  }
  throw new Error('impExp');
}

function implicita(rng: Rng, level: Level): Problem {
  const m: Imp =
    level === 1
      ? impCuadrado(rng, 2)
      : level === 2
        ? rng.pick([() => impCuadrado(rng, 2), () => impShift(rng)])()
        : rng.pick([() => impCuadrado(rng, 3), () => impCubo(rng), () => impExp(rng), () => impShift(rng)])();
  // Puntos extra de la curva, para el oráculo.
  const pts: Record<string, number>[] = [{ x: m.x0, y: m.y0 }];
  for (const dx of [1, -1, 0.5, 2, -2]) {
    const x = m.x0 + dx;
    const y = m.yAt(x);
    if (Number.isFinite(y) && Math.abs(y - (m.sing ?? 0)) > 0.2) pts.push({ x, y });
    if (pts.length >= 3) break;
  }
  return {
    variant: 'implicita',
    statement: r`Resuelve el problema de valor inicial $y' = ${m.ode}, \quad y(${m.x0}) = ${m.y0}$. Deja la solución en forma implícita, sin despejar $y$: escribe una ecuación que relacione $x$ e $y$.`,
    answer: ans.eq(m.lhs, m.rhs),
    oracle: { kind: 'through', points: pts },
    seconds: level === 1 ? 110 : level === 2 ? 150 : 190,
    hints: [
      r`Separa variables: deja todo lo de $y$ con $\dd y$ y todo lo de $x$ con $\dd x$. Integra y **no despejes** $y$; usa la condición inicial para hallar $C$.`,
      r`Después de integrar puedes multiplicar por una constante para quitar fracciones; solo cuida que la constante quede bien definida.`,
    ],
    solution: [
      step(r`Separa variables.`, m.sep),
      step(r`Integra ambos lados (una constante $C_{1}$).`, m.integrated, m.askInt),
      step(r`Usa la condición inicial $y(${m.x0}) = ${m.y0}$ para hallar $C$.`, m.icEq),
      step(r`Sustituye $C$. La solución queda en forma implícita (sin despejar $y$).`, m.relTex),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: reconocer ecuaciones separables y la forma separada            */
/* -------------------------------------------------------------------------- */

interface Cand {
  tex: string;
  f: (x: number, y: number) => number;
  /** LaTeX del producto g(x)·h(y) si es separable. */
  factored?: string;
}

const SEPARABLE: Cand[] = [
  { tex: 'xy', f: (x, y) => x * y, factored: 'x \\cdot y' },
  { tex: 'x^{2}y', f: (x, y) => x * x * y, factored: 'x^{2} \\cdot y' },
  { tex: 'xy^{2}', f: (x, y) => x * y * y, factored: 'x \\cdot y^{2}' },
  { tex: String.raw`\frac{x}{y}`, f: (x, y) => x / y, factored: String.raw`x \cdot \frac{1}{y}` },
  { tex: String.raw`y\cos x`, f: (x, y) => y * Math.cos(x), factored: String.raw`\cos x \cdot y` },
  { tex: 'e^{x + y}', f: (x, y) => Math.exp(x + y), factored: 'e^{x} \\cdot e^{y}' },
  { tex: 'xy + x', f: (x, y) => x * y + x, factored: 'x \\cdot (y + 1)' },
  { tex: 'xy - 2x + y - 2', f: (x, y) => x * y - 2 * x + y - 2, factored: '(x + 1) \\cdot (y - 2)' },
  { tex: String.raw`\frac{y + 1}{x}`, f: (x, y) => (y + 1) / x, factored: String.raw`\frac{1}{x} \cdot (y + 1)` },
  { tex: String.raw`x e^{-y}`, f: (x, y) => x * Math.exp(-y), factored: 'x \\cdot e^{-y}' },
  { tex: 'y^{2} + x^{2}y^{2}', f: (x, y) => y * y + x * x * y * y, factored: '(1 + x^{2}) \\cdot y^{2}' },
];

const NONSEP: Cand[] = [
  { tex: 'x + y', f: (x, y) => x + y },
  { tex: 'x - y^{2}', f: (x, y) => x - y * y },
  { tex: 'x^{2} + y', f: (x, y) => x * x + y },
  { tex: 'xy + 1', f: (x, y) => x * y + 1 },
  { tex: 'x^{2} + y^{2}', f: (x, y) => x * x + y * y },
  { tex: String.raw`\sen(x + y)`, f: (x, y) => Math.sin(x + y) },
  { tex: String.raw`y + \sen x`, f: (x, y) => y + Math.sin(x) },
  { tex: '(x + y)^{2}', f: (x, y) => (x + y) ** 2 },
  { tex: String.raw`\frac{x + y}{x}`, f: (x, y) => (x + y) / x },
  { tex: 'x + e^{y}', f: (x, y) => x + Math.exp(y) },
];

/** g(x)h(y) cumple f(1,1)f(2,2) = f(1,2)f(2,1); si no se cumple, no es separable. */
function crossGap(c: Cand): { a: number; b: number } {
  return { a: c.f(1, 1) * c.f(2, 2), b: c.f(1, 2) * c.f(2, 1) };
}

function reconocerClasificar(rng: Rng, level: Level): Problem {
  const easy = level === 1;
  const sepPool = easy ? SEPARABLE.slice(0, 6) : SEPARABLE;
  for (let i = 0; i < 100; i++) {
    const good = rng.pick(sepPool);
    const bad = rng.pickN(NONSEP, 3);
    if (bad.some((b) => Math.abs(crossGap(b).a - crossGap(b).b) < 1e-6)) continue;
    const probe = bad.find((b) => Number.isInteger(crossGap(b).a) && Number.isInteger(crossGap(b).b));
    if (!probe) continue;
    const options = [good, ...bad].map((c) => r`$y' = ${c.tex}$`);
    const lines = bad.map((b) => {
      const { a, b: bb } = crossGap(b);
      return r`- $y' = ${b.tex}$: $f(1,1)\,f(2,2) = ${fmt.num(round3(a))}$ pero $f(1,2)\,f(2,1) = ${fmt.num(round3(bb))}$. No coinciden: **no** es separable.`;
    });
    return {
      variant: 'reconocer',
      statement: r`¿Cuál de estas ecuaciones diferenciales es separable?`,
      answer: ans.choice(options, 0),
      seconds: 60,
      hints: [
        r`Es separable si el lado derecho se puede escribir como un producto $g(x)\,h(y)$: una parte que solo depende de $x$ por otra que solo depende de $y$.`,
        r`Una suma como $x + y$ no se puede factorizar así; busca la que sí se factoriza (aunque haya que desarrollar o agrupar).`,
      ],
      solution: [
        step(r`Una ecuación $y' = f(x, y)$ es separable si $f(x, y) = g(x)\,h(y)$. Hay que ver cuál de los lados derechos se factoriza así.`),
        step(
          r`La ecuación $y' = ${good.tex}$ sí lo es: se escribe como producto de una función de $x$ por una de $y$.`,
          r`${good.tex} = ${good.factored}`,
        ),
        step(r`Para descartar las otras puedes usar que, si $f = g(x)\,h(y)$, entonces $f(1,1)\,f(2,2) = g(1)h(1)g(2)h(2) = f(1,2)\,f(2,1)$. Si esa igualdad falla, no es separable:${'\n\n'}${lines.join('\n')}`, undefined, {
          // Se pregunta por una opción descartada, con su función escrita: la correcta no se delata.
          prompt: r`Toma $f(x, y) = ${probe.tex}$, el lado derecho de una de las opciones. ¿Cuánto vale $f(1,1)\,f(2,2) - f(1,2)\,f(2,1)$?`,
          answer: ans.num(crossGap(probe).a - crossGap(probe).b),
        }),
      ],
    };
  }
  throw new Error('reconocer: sin candidatos');
}

interface GH {
  g: string;
  gdx: string;
  h: string;
  hTex: string;
}

const G_LIST: GH['g'][] = ['x', 'x^{2}', '2x', 'e^{x}', String.raw`\cos x`, String.raw`\sen x`];
const H_LIST = ['y', 'y^{2}', 'y + 1', 'y - 2', 'y^{3}'];

function reconocerSeparar(rng: Rng): Problem {
  const g = rng.pick(G_LIST);
  const h = rng.pick(H_LIST);
  const prod = `${g.startsWith('\\') || /[+-]/.test(g) ? `(${g})` : g}${h.includes(' ') ? `(${h})` : h}`.replace(/(\d)(?=\\)/, '$1 ');
  const correct = r`$\dfrac{\dd y}{${h}} = ${g}\,\dd x$`;
  const options = [
    correct,
    r`$${h}\,\dd y = ${g}\,\dd x$`,
    r`$\dfrac{\dd y}{${g}} = ${h}\,\dd x$`,
    r`$\dfrac{\dd y}{${h}} = \dfrac{\dd x}{${g}}$`,
  ];
  return {
    variant: 'reconocer',
    statement: r`Al separar variables en la ecuación $y' = ${prod}$ (con $${h} \neq 0$), ¿qué igualdad queda lista para integrar?`,
    answer: ans.choice(options, 0),
    seconds: 50,
    hints: [
      r`Escribe $y' = \dfrac{\dd y}{\dd x}$. Quieres que todo lo de $y$ quede junto a $\dd y$ y todo lo de $x$ junto a $\dd x$.`,
      r`Para pasar $${h}$ al otro lado, **divide** entre $${h}$: el factor que multiplicaba a $\dd x$ pasa dividiendo al lado de $\dd y$.`,
    ],
    solution: [
      step(r`Escribe la derivada como cociente de diferenciales.`, r`\frac{\dd y}{\dd x} = ${prod}`),
      step(r`Divide ambos lados entre $${h}$ (para que lo de $y$ pase junto a $\dd y$) y multiplica por $\dd x$.`, r`\frac{\dd y}{${h}} = ${g}\,\dd x`),
      step(r`Es la primera opción: a la izquierda solo hay $y$ y $\dd y$; a la derecha solo $x$ y $\dd x$. Ahora cada lado se puede integrar por separado.`),
    ],
  };
}

function reconocer(rng: Rng, level: Level): Problem {
  return rng.bool(level === 1 ? 0.5 : 0.55) ? reconocerClasificar(rng, level) : reconocerSeparar(rng);
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'ecuaciones-diferenciales/separables',

  lesson: {
    intro: r`Una ecuación diferencial es **separable** cuando se puede escribir $y' = g(x)\,h(y)$: una parte que solo depende de $x$ por otra que solo depende de $y$. Entonces se pasan los términos de $y$ junto a $\dd y$ y los de $x$ junto a $\dd x$, y cada lado se integra por separado. Es la técnica más directa para resolver una ecuación diferencial a mano.`,

    visual: {
      text: r`Resolvamos $y' = xy$. Se agrupa la \azul{$y$} con $\dd y$ y la \verde{$x$} con $\dd x$: $\azul{\dfrac{\dd y}{y}} = \verde{x\,\dd x}$. Al integrar cada lado y despejar sale $y = Ce^{x^{2}/2}$, una **familia** de curvas: la \azul{azul} es $C = 1$ y la \naranja{naranja} es $C = -1$. La recta \verde{verde} $y = 0$ también es solución (se obtiene con $C = 0$). La condición inicial $y(0) = 1$ elige una sola curva, la que pasa por el punto \rojo{rojo}.

La tabla resume el procedimiento: separar, integrar, despejar y aplicar la condición inicial.`,
      figures: [
        {
          figure: graph({
            x: [-2, 2],
            y: [-4, 4],
            slopeField: { expr: 'x*y', color: 'gris' },
            fns: [
              { expr: 'e^(x^2/2)', color: 'azul' },
              { expr: '-e^(x^2/2)', color: 'naranja' },
            ],
            hlines: [{ at: 0, color: 'verde' }],
            points: [{ x: 0, y: 1, color: 'rojo', label: r`(0, 1)` }],
            alt: `Campo de pendientes de y prima igual a x por y. Una curva azul con forma de valle pasa por el punto cero coma uno, una curva naranja simétrica queda debajo del eje horizontal y una recta verde horizontal coincide con el eje x.`,
          }),
          caption: r`Soluciones de $y' = xy$: $y = Ce^{x^{2}/2}$ con \azul{$C = 1$}, \naranja{$C = -1$} y \verde{$C = 0$}. El punto \rojo{rojo} fija $C = 1$.`,
        },
        {
          figure: table({
            headers: [r`Paso`, r`Qué haces`, r`Resultado`],
            rows: [
              ['1', r`Separa variables`, r`$\azul{\dfrac{\dd y}{y}} = \verde{x\,\dd x}$`],
              ['2', r`Integra cada lado`, r`$\azul{\ln|y|} = \verde{\dfrac{x^{2}}{2}} + C_{1}$`],
              ['3', r`Despeja $y$`, r`$y = Ce^{x^{2}/2}$`],
              ['4', r`Aplica $y(0) = 1$`, r`$C = 1$, $\;y = e^{x^{2}/2}$`],
            ],
            alt: `Tabla con los cuatro pasos para resolver una ecuación separable: separar variables, integrar, despejar y usar la condición inicial.`,
          }),
          caption: r`Lo de \azul{$y$} se queda a la izquierda y lo de \verde{$x$} a la derecha.`,
        },
      ],
    },

    auditory: {
      script:
        'Una ecuación diferencial separable es como una fiesta donde los invitados de dos grupos están mezclados y tú los separas. De un lado pones todo lo que tiene que ver con ye, y del otro todo lo que tiene que ver con equis. ' +
        'Se puede hacer cuando el lado derecho de la ecuación es un producto: una parte que solo depende de equis, multiplicada por una parte que solo depende de ye. ' +
        'Entonces divides entre la parte de ye, multiplicas por de equis, y obtienes de ye sobre algo de ye, igual a algo de equis por de equis. ' +
        'Ahora cada lado se integra por su cuenta, como una integral cualquiera, y solo agregas una constante, en el lado de equis. ' +
        'Después despejas ye. Si queda un logaritmo, aplicas la exponencial y juntas las constantes en una sola. ' +
        'Por último, si te dan una condición inicial, sustituyes ese punto para averiguar cuánto vale la constante. ' +
        'Ten presente que al dividir entre la parte de ye puedes perder soluciones constantes: revísalas aparte.',
      mnemonic: 'Separa, integra, despeja y usa el punto: lo de ye con de ye, lo de equis con de equis.',
      selfTalk: '¿Cómo sabes que una ecuación es separable y qué haces, paso por paso, para resolverla con una condición inicial?',
    },

    reading: {
      text: r`**Definición.** Una ecuación diferencial de primer orden es **separable** si puede escribirse como
$$\frac{\dd y}{\dd x} = g(x)\,h(y).$$

**Procedimiento.**

1. Verifica que el lado derecho es un producto $g(x)\,h(y)$ (factoriza si hace falta).
2. Si $h(y) \neq 0$, separa variables: $\dfrac{\dd y}{h(y)} = g(x)\,\dd x$.
3. Integra ambos lados: $\displaystyle\int \frac{\dd y}{h(y)} = \int g(x)\,\dd x + C$. Se usa **una** constante.
4. Despeja $y$ si es posible. Con logaritmos: $\ln|y| = F(x) + C_{1} \Rightarrow y = Ce^{F(x)}$, con $C = \pm e^{C_{1}}$.
5. Si hay condición inicial $y(x_{0}) = y_{0}$, sustitúyela para hallar $C$.
6. Revisa las **soluciones constantes**: si $h(y_{1}) = 0$, la recta $y = y_{1}$ es solución, aunque la separación pudo haberla perdido.

**Notas.**

- La solución puede quedar en forma **implícita** (una ecuación en $x$ e $y$), por ejemplo $y^{2} = x^{2} + K$, cuando no conviene despejar.
- Al despejar, conserva el signo que indica la condición inicial (por ejemplo $y = +\sqrt{\cdot}$ si $y(x_{0}) > 0$).
- Una suma como $x + y$ no es un producto: $y' = x + y$ **no** es separable.
- La solución es válida en un intervalo que contiene a $x_{0}$ y donde no se anulan los denominadores.`,
      terms: [
        { term: 'Ecuación separable', def: r`Ecuación $y' = g(x)\,h(y)$ en la que se pueden separar las variables.` },
        { term: 'Solución general', def: r`Familia de soluciones con una constante arbitraria $C$.` },
        { term: 'Solución particular', def: r`La solución de la familia que cumple una condición inicial dada.` },
        { term: 'Solución constante', def: r`Solución $y = y_{1}$ con $h(y_{1}) = 0$; puede perderse al dividir entre $h(y)$.` },
      ],
    },

    kinesthetic: {
      activity: r`Explora la ecuación $y' = axy$: la gráfica muestra la solución $y = c\,e^{a x^{2}/2}$ de $y' = axy$ (el campo de pendientes está de fondo). Mueve $c$ y $a$. **Predice** antes de mover: 1) con $a > 0$, ¿cómo se abren las curvas lejos del eje $y$? 2) ¿y con $a < 0$? 3) Deja $a = 1$ y busca el valor de $c$ para que la curva pase por $(0, 2)$; la lectura $y(0)$ te lo confirma. 4) ¿Qué curva obtienes con $c = 0$? Ahora separa variables en $y' = axy$ en tu cuaderno y comprueba que obtienes esta familia.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -2, max: 2, step: 1, value: 1 },
          { name: 'c', label: 'c', min: -2, max: 2, step: 0.5, value: 1 },
        ],
        graph: graph({
          x: [-2, 2],
          y: [-4, 4],
          slopeField: { expr: 'a*x*y', color: 'gris' },
          fns: [{ expr: 'c*e^(a*x^2/2)', color: 'azul' }],
          points: [{ x: 0, y: 'c', color: 'rojo' }],
          alt: `Campo de pendientes de y prima igual a a por x por y, con una curva azul que es una solución y un punto rojo en el eje vertical a la altura c.`,
        }),
        readouts: [
          { label: r`$y(0) = c$`, expr: 'c', decimals: 1 },
          { label: r`$y(1)$`, expr: 'c*e^(a/2)', decimals: 2 },
        ],
        prompt: r`La curva \azul{azul} es $y = c\,e^{ax^{2}/2}$; el punto \rojo{rojo} es $(0, c)$. Cambia $c$ para pasar por otro punto sin cambiar la ecuación.`,
      },
    },

    formulas: [
      r`\frac{\dd y}{\dd x} = g(x)\,h(y) \;\Longrightarrow\; \int \frac{\dd y}{h(y)} = \int g(x)\,\dd x + C`,
      r`\ln|y| = F(x) + C_{1} \;\Longrightarrow\; y = Ce^{F(x)}`,
      r`h(y_{1}) = 0 \;\Longrightarrow\; y = y_{1} \text{ es solución constante}`,
    ],

    mistakes: [
      {
        wrong: r`$\ln|y| = x^{2} + C \;\Rightarrow\; y = e^{x^{2}} + C$`,
        right: r`$y = Ce^{x^{2}}$`,
        why: r`La constante está dentro del exponente: $e^{x^{2} + C} = e^{x^{2}}\,e^{C}$, y $e^{C}$ es otra constante que multiplica. Aplicar la exponencial no se reparte sobre una suma.`,
      },
      {
        wrong: r`Integrar $\int \dd y = \int x\,y\,\dd x$ sin separar, tratando $y$ como constante: $y = \frac{x^{2}}{2}\,y + C$.`,
        right: r`Primero separar: $\dfrac{\dd y}{y} = x\,\dd x$, y luego integrar cada lado.`,
        why: r`$y$ depende de $x$, así que no es una constante y no se puede sacar de la integral. Solo se integra cuando de cada lado solo queda una variable.`,
      },
      {
        wrong: r`Dejar la solución como $\ln|y| = \dfrac{x^{2}}{2}$, sin $+ C$.`,
        right: r`$\ln|y| = \dfrac{x^{2}}{2} + C_{1}$`,
        why: r`Sin la constante solo obtienes una curva y pierdes la familia. Además, la condición inicial no se podría cumplir en general: la constante es la que la ajusta.`,
      },
    ],

    realWorld: r`Muchos modelos son separables: el crecimiento de una población, la desintegración de una sustancia radiactiva, el enfriamiento de un objeto o el vaciado de un tanque. Separar variables permite pasar de la ley de cambio a la fórmula de la cantidad.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'valor-inicial':
        return valorInicial(rng, level);
      case 'implicita':
        return implicita(rng, level);
      case 'reconocer':
        return reconocer(rng, level);
      default:
        return general(rng, level);
    }
  },
});

void Frac;
