/**
 * Ecuaciones lineales de primer orden y' + P(x)y = Q(x): factor integrante,
 * solución general y problema de valor inicial.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { expEx, expTex } from './_ecuaciones-diferenciales-b';

const VARIANTS = ['factor-integrante', 'solucion-general', 'valor-inicial'] as const;
type Variant = (typeof VARIANTS)[number];

const DOM = { x: [0.5, 3] as [number, number] };

/** Potencia de x en LaTeX (n ≥ 1). */
const powTex = (n: number): string => (n === 1 ? 'x' : `x^{${n}}`);
/** Potencia de x en el motor (n ≥ 1). */
const powEx = (n: number): string => (n === 1 ? 'x' : `x^${n}`);

/* -------------------------------------------------------------------------- */
/*  Ecuaciones lineales con solución conocida                                  */
/* -------------------------------------------------------------------------- */

interface Lin {
  /** Ecuación como se muestra (puede no estar en forma estándar). */
  deTex: string;
  /** Forma estándar y' + P y = Q. */
  stdTex: string;
  nonStd: boolean;
  pTex: string;
  qTex: string;
  muTex: string;
  muEx: string;
  /** ∫P dx en LaTeX. */
  intPTex: string;
  /** μQ en LaTeX. */
  muQTex: string;
  /** ∫μQ dx (sin constante). */
  intTex: string;
  intEx: string;
  /** Cómo se integra μQ. */
  how: string;
  /** Parte particular de la solución. */
  ypTex: string;
  ypEx: string;
  /** Término homogéneo 1/μ: 'exp' se multiplica (C·base), 'pow' se divide (C / base). */
  gKind: 'exp' | 'pow';
  gTex: string;
  gEx: string;
  /** Punto donde 1/μ vale 1 y valor de la parte particular allí. */
  x0: number;
  yp0: Frac;
  residual: string;
  /** Hay que restringir a x > 0. */
  positive: boolean;
}

/** Término C/μ con la constante literal `C`, en LaTeX. */
function cTermTex(l: Lin): string {
  return l.gKind === 'exp' ? `C${l.gTex}` : r`\frac{C}{${l.gTex}}`;
}

/** Solución general (C = 'C') o particular (C numérica) en LaTeX. */
function generalTex(l: Lin, C: number | 'C'): string {
  if (C === 'C') return `${l.ypTex} + ${cTermTex(l)}`;
  const abs = Math.abs(C);
  const t = l.gKind === 'exp' ? fmt.coef(abs, l.gTex) : r`\frac{${abs}}{${l.gTex}}`;
  return `${l.ypTex} ${C < 0 ? '-' : '+'} ${t}`;
}

/** Solución general o particular en sintaxis del motor. */
function generalEx(l: Lin, C: number | 'C'): string {
  if (C === 'C') return l.gKind === 'exp' ? `${l.ypEx} + C*${l.gEx}` : `${l.ypEx} + C/${l.gEx}`;
  const abs = Math.abs(C);
  const sign = C < 0 ? '-' : '+';
  const t = l.gKind === 'exp' ? (abs === 1 ? l.gEx : `${abs}*${l.gEx}`) : `${abs}/${l.gEx}`;
  return `${l.ypEx} ${sign} ${t}`;
}

type Kind = 'const' | 'exp' | 'poly' | 'power' | 'ln' | 'xexp';

/** Construye una ecuación lineal del tipo pedido. `intYp` obliga a que y_p(x0) sea entero. */
function build(rng: Rng, level: Level, kind: Kind, intYp: boolean): Lin {
  switch (kind) {
    case 'const': {
      // y' + a y = c  →  y = c/a + C e^{-ax}
      const a = rng.pick([2, 3, 4, 5]);
      let c = a * rng.intNZ(-4, 4);
      if (!intYp && level >= 2 && rng.bool(0.5)) c = rng.intNZ(-9, 9);
      const yp = Frac.of(c, a);
      const de = r`y' + ${fmt.coef(a, 'y')} = ${c}`;
      return {
        deTex: de,
        stdTex: de,
        nonStd: false,
        pTex: `${a}`,
        qTex: `${c}`,
        muTex: expTex(a, 'x'),
        muEx: expEx(a, 'x'),
        intPTex: fmt.coef(a, 'x'),
        muQTex: fmt.coef(c, expTex(a, 'x')),
        intTex: fmt.coef(yp, expTex(a, 'x')),
        intEx: ex.coef(yp, expEx(a, 'x')),
        how: r`Es la integral de una exponencial: $\int e^{${a}x}\,dx = \frac{1}{${a}}e^{${a}x}$, multiplicada por $${c}$.`,
        ypTex: fmt.num(yp),
        ypEx: ex.num(yp),
        gKind: 'exp',
        gTex: expTex(-a, 'x'),
        gEx: expEx(-a, 'x'),
        x0: 0,
        yp0: yp,
        residual: `y1 + ${a}*y - (${c})`,
        positive: false,
      };
    }
    case 'exp': {
      // y' + a y = c e^{bx}  →  y = c/(a+b) e^{bx} + C e^{-ax}
      let a = 1, b = 1, c = 1;
      for (let i = 0; i < 100; i++) {
        a = rng.pick([1, 2, 3]);
        b = rng.pick([-2, -1, 1, 2, 3]);
        if (a + b === 0) continue;
        const m = level === 1 || intYp ? rng.intNZ(-3, 3) : rng.intNZ(-6, 6);
        c = level === 1 || intYp ? m * (a + b) : m;
        if (c === 0 || Math.abs(c) > 12) continue;
        break;
      }
      const s = a + b;
      const m = Frac.of(c, s);
      const de = r`y' + ${fmt.coef(a, 'y')} = ${fmt.coef(c, expTex(b, 'x'))}`;
      return {
        deTex: de,
        stdTex: de,
        nonStd: false,
        pTex: `${a}`,
        qTex: fmt.coef(c, expTex(b, 'x')),
        muTex: expTex(a, 'x'),
        muEx: expEx(a, 'x'),
        intPTex: fmt.coef(a, 'x'),
        muQTex: fmt.coef(c, expTex(s, 'x')),
        intTex: fmt.coef(m, expTex(s, 'x')),
        intEx: ex.coef(m, expEx(s, 'x')),
        how: r`Al multiplicar exponenciales se suman los exponentes, y $\int ${expTex(s, 'x')}\,dx = ${fmt.coef(Frac.of(1, s), expTex(s, 'x'))}$.`,
        ypTex: fmt.coef(m, expTex(b, 'x')),
        ypEx: ex.coef(m, expEx(b, 'x')),
        gKind: 'exp',
        gTex: expTex(-a, 'x'),
        gEx: expEx(-a, 'x'),
        x0: 0,
        yp0: m,
        residual: `y1 + ${a}*y - (${c})*e^(${b}*x)`,
        positive: false,
      };
    }
    case 'poly': {
      // y' + a y = p x + q  →  y = u x + v + C e^{-ax},  p = a u,  q = u + a v
      const a = rng.pick(level === 2 ? [1, 2, 3] : [1, 2]);
      const u = rng.intNZ(-3, 3);
      const v = rng.int(-3, 3);
      const p = a * u;
      const q = u + a * v;
      const lin = fmt.linear(p, q, 'x');
      const de = r`y' + ${fmt.coef(a, 'y')} = ${lin}`;
      const eax = expTex(a, 'x');
      return {
        deTex: de,
        stdTex: de,
        nonStd: false,
        pTex: `${a}`,
        qTex: lin,
        muTex: eax,
        muEx: expEx(a, 'x'),
        intPTex: fmt.coef(a, 'x'),
        muQTex: r`${eax}\left(${lin}\right)`,
        intTex: r`${eax}\left(${fmt.linear(u, v, 'x')}\right)`,
        intEx: `${expEx(a, 'x')}*(${ex.linear(u, v, 'x')})`,
        how: r`Se integra por partes con $u = ${lin}$ y $dv = ${eax}\,dx$.`,
        ypTex: fmt.linear(u, v, 'x'),
        ypEx: ex.linear(u, v, 'x'),
        gKind: 'exp',
        gTex: expTex(-a, 'x'),
        gEx: expEx(-a, 'x'),
        x0: 0,
        yp0: Frac.of(v),
        residual: `y1 + ${a}*y - (${p}*x + (${q}))`,
        positive: false,
      };
    }
    case 'power': {
      // y' + (k/x) y = c x^m  (x > 0)  →  y = c/(k+m+1) x^{m+1} + C x^{-k}
      const k = rng.pick([1, 2, 3]);
      const m = rng.pick([0, 1, 2]);
      const d = k + m + 1;
      let c = d * rng.intNZ(-2, 2);
      if (level === 3 && !intYp) c = rng.intNZ(-6, 6);
      const yc = Frac.of(c, d);
      const nonStd = level === 3;
      const qTex = m === 0 ? `${c}` : fmt.coef(c, powTex(m));
      const stdTex = r`y' + ${k === 1 ? r`\frac{y}{x}` : r`\frac{${k}}{x}y`} = ${qTex}`;
      const nonTex = r`${fmt.terms([[1, "xy'"], [k, 'y']])} = ${fmt.coef(c, powTex(m + 1))}`;
      return {
        deTex: nonStd ? nonTex : stdTex,
        stdTex,
        nonStd,
        pTex: r`\frac{${k}}{x}`,
        qTex,
        muTex: powTex(k),
        muEx: powEx(k),
        intPTex: fmt.coef(k, r`\ln x`),
        muQTex: fmt.coef(c, powTex(k + m)),
        intTex: fmt.coef(yc, powTex(d)),
        intEx: ex.coef(yc, powEx(d)),
        how: r`Es una potencia: $\int ${powTex(k + m)}\,dx = \frac{x^{${d}}}{${d}}$.`,
        ypTex: fmt.coef(yc, powTex(m + 1)),
        ypEx: ex.coef(yc, powEx(m + 1)),
        gKind: 'pow',
        gTex: powTex(k),
        gEx: powEx(k),
        x0: 1,
        yp0: yc,
        residual: m === 0 ? `y1 + (${k}/x)*y - (${c})` : `y1 + (${k}/x)*y - (${c})*${powEx(m)}`,
        positive: true,
      };
    }
    case 'ln': {
      // y' + (k/x) y = ln x  (x > 0)  →  y = x ln x/(k+1) - x/(k+1)^2 + C x^{-k}
      const k = rng.pick([1, 2]);
      const d = k + 1;
      const stdTex = r`y' + ${k === 1 ? r`\frac{y}{x}` : r`\frac{${k}}{x}y`} = \ln x`;
      return {
        deTex: stdTex,
        stdTex,
        nonStd: false,
        pTex: r`\frac{${k}}{x}`,
        qTex: r`\ln x`,
        muTex: powTex(k),
        muEx: powEx(k),
        intPTex: fmt.coef(k, r`\ln x`),
        muQTex: r`${powTex(k)}\ln x`,
        intTex: r`\frac{x^{${d}}}{${d}}\ln x - \frac{x^{${d}}}{${d * d}}`,
        intEx: `x^${d}*ln(x)/${d} - x^${d}/${d * d}`,
        how: r`Se integra por partes con $u = \ln x$ y $dv = ${powTex(k)}\,dx$.`,
        ypTex: r`\frac{x}{${d}}\ln x - \frac{x}{${d * d}}`,
        ypEx: `x*ln(x)/${d} - x/${d * d}`,
        gKind: 'pow',
        gTex: powTex(k),
        gEx: powEx(k),
        x0: 1,
        yp0: Frac.of(-1, d * d),
        residual: `y1 + (${k}/x)*y - ln(x)`,
        positive: true,
      };
    }
    default: {
      // y' + a y = x e^{-ax}  →  y = x^2/2 e^{-ax} + C e^{-ax}
      const a = rng.pick([1, 2, 3]);
      const de = r`y' + ${fmt.coef(a, 'y')} = x${expTex(-a, 'x')}`;
      return {
        deTex: de,
        stdTex: de,
        nonStd: false,
        pTex: `${a}`,
        qTex: r`x${expTex(-a, 'x')}`,
        muTex: expTex(a, 'x'),
        muEx: expEx(a, 'x'),
        intPTex: fmt.coef(a, 'x'),
        muQTex: 'x',
        intTex: r`\frac{x^{2}}{2}`,
        intEx: 'x^2/2',
        how: r`Al multiplicar por $${expTex(a, 'x')}$ se cancelan las exponenciales y queda $\int x\,dx$.`,
        ypTex: r`\frac{x^{2}}{2}${expTex(-a, 'x')}`,
        ypEx: `x^2/2*${expEx(-a, 'x')}`,
        gKind: 'exp',
        gTex: expTex(-a, 'x'),
        gEx: expEx(-a, 'x'),
        x0: 0,
        yp0: Frac.of(0),
        residual: `y1 + ${a}*y - x*${expEx(-a, 'x')}`,
        positive: false,
      };
    }
  }
}

function pickKind(rng: Rng, level: Level): Kind {
  if (level === 1) return rng.pick(['const', 'exp', 'exp']);
  if (level === 2) return rng.pick(['exp', 'poly', 'power', 'const']);
  return rng.pick(['power', 'ln', 'xexp', 'poly', 'exp']);
}

/** Pasos comunes de la solución (forma estándar, μ, producto, integral, despeje). */
function commonSteps(l: Lin) {
  const dom = l.positive ? { domain: DOM } : {};
  const ident = r`P(x) = ${l.pTex}, \qquad Q(x) = ${l.qTex}`;
  return [
    step(
      l.nonStd
        ? r`Divide entre el coeficiente de $y'$ (con $x > 0$) para dejar la forma estándar $y' + P(x)y = Q(x)$ e identificar $P$ y $Q$.`
        : r`La ecuación ya está en forma estándar $y' + P(x)y = Q(x)$${l.positive ? r` (para $x > 0$)` : ''}. Identifica $P$ y $Q$.`,
      l.nonStd ? r`${l.stdTex} \;\Rightarrow\; ${ident}` : ident,
    ),
    step(
      r`Calcula el factor integrante $\mu(x) = e^{\int P\,dx}$ (sin constante de integración).${l.positive ? r` Como $x > 0$, $e^{k\ln x} = x^{k}$.` : ''}`,
      r`\mu(x) = e^{\int ${l.pTex}\,dx} = e^{${l.intPTex}}${`e^{${l.intPTex}}` === l.muTex ? '' : ` = ${l.muTex}`}`,
      { prompt: r`¿Cuánto vale $\mu(x)$?`, answer: ans.expr(l.muEx, { ...dom }) },
    ),
    step(
      r`Multiplica la ecuación por $\mu$: el lado izquierdo se convierte en la derivada de un producto, $(\mu y)' = \mu y' + \mu' y$, porque $\mu' = P\mu$.`,
      r`\left(${l.muTex}\,y\right)' = ${l.muQTex}`,
    ),
    step(
      r`Integra ambos lados. ${l.how}`,
      r`${l.muTex}\,y = ${l.intTex} + C`,
      { prompt: r`¿Cuál es $\int \mu Q\,dx$? (sin la constante $C$)`, answer: ans.expr(l.intEx, { ...dom }) },
    ),
    step(
      r`Divide entre $\mu$ (la constante $C$ también) para despejar $y$.`,
      r`y = ${generalTex(l, 'C')}`,
    ),
  ];
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: factor integrante                                              */
/* -------------------------------------------------------------------------- */

type PKind = 'cte' | 'lineal' | 'inversa' | 'racional' | 'coseno';

function factorIntegrante(rng: Rng, level: Level): Problem {
  const pk: PKind = rng.pick(
    level === 1 ? ['cte', 'cte', 'lineal'] : level === 2 ? ['cte', 'lineal', 'inversa'] : ['inversa', 'racional', 'coseno', 'lineal', 'cte'],
  );
  const qs: [number, string][] = [[1, 'x'], [1, 'x^{2}'], [3, ''], [1, 'e^{-x}'], [2, 'x']];
  const [qc, qt] = rng.pick(qs);
  const qStd = fmt.terms([[qc, qt]]);
  let pTex = '', stdTex = '', deTex = '', intP = '', intPEx = '', muTex = '', muEx = '', dmuTex = '', expl = '';
  let positive = false;

  if (pk === 'cte') {
    const a = rng.pick(level === 1 ? [2, 3, 4, -1, -2, -3] : [2, 3, 5, -2, -3, -4]);
    const dd = level === 3 ? rng.pick([2, 3]) : 1;
    pTex = `${a}`;
    stdTex = r`${fmt.terms([[1, "y'"], [a, 'y']])} = ${qStd}`;
    deTex = dd === 1 ? stdTex : r`${fmt.terms([[dd, "y'"], [dd * a, 'y']])} = ${fmt.terms([[dd * qc, qt]])}`;
    intP = fmt.coef(a, 'x');
    intPEx = ex.coef(a, 'x');
    muTex = expTex(a, 'x');
    muEx = expEx(a, 'x');
    dmuTex = fmt.coef(a, expTex(a, 'x'));
    expl = r`$\int ${a}\,dx = ${intP}$`;
  } else if (pk === 'lineal') {
    const a = rng.pick(level === 1 ? [2, 4, -2] : [2, 4, 6, -2, -4, 3]);
    const half = Frac.of(a, 2);
    pTex = fmt.coef(a, 'x');
    stdTex = r`${fmt.terms([[1, "y'"], [a, 'xy']])} = ${qStd}`;
    deTex = stdTex;
    intP = fmt.coef(half, 'x^{2}');
    intPEx = ex.coef(half, 'x^2');
    muTex = `e^{${intP}}`;
    muEx = `e^(${intPEx})`;
    dmuTex = r`${fmt.coef(a, 'x')}\,${muTex}`;
    expl = r`$\int ${pTex}\,dx = ${intP}$`;
  } else if (pk === 'inversa') {
    const k = rng.pick(level === 2 ? [1, 2, 3, 4] : [2, 3, 4, 5]);
    const m = rng.pick([1, 2]);
    positive = true;
    pTex = r`\frac{${k}}{x}`;
    stdTex = r`y' + \frac{${k}}{x}y = ${fmt.coef(qc, powTex(m))}`;
    deTex = level === 3 ? r`${fmt.terms([[1, "xy'"], [k, 'y']])} = ${fmt.coef(qc, powTex(m + 1))}` : stdTex;
    intP = fmt.coef(k, r`\ln x`);
    intPEx = ex.coef(k, 'ln(x)');
    muTex = powTex(k);
    muEx = powEx(k);
    dmuTex = r`${fmt.coef(k, powTex(k - 1))} = \frac{${k}}{x}\,${powTex(k)}`;
    expl = r`$\int \frac{${k}}{x}\,dx = ${intP}$ (con $x > 0$)`;
  } else if (pk === 'racional') {
    pTex = r`\frac{2x}{1 + x^{2}}`;
    stdTex = r`y' + \frac{2x}{1 + x^{2}}y = \frac{x}{1 + x^{2}}`;
    deTex = r`\left(1 + x^{2}\right)y' + 2xy = x`;
    intP = r`\ln\left(1 + x^{2}\right)`;
    intPEx = 'ln(1 + x^2)';
    muTex = r`1 + x^{2}`;
    muEx = '1 + x^2';
    dmuTex = r`2x = \frac{2x}{1 + x^{2}}\left(1 + x^{2}\right)`;
    expl = r`$\int \frac{2x}{1 + x^{2}}\,dx = \ln\left(1 + x^{2}\right)$ (el numerador es la derivada del denominador)`;
  } else {
    pTex = r`\cos x`;
    stdTex = r`y' + y\cos x = ${qStd}`;
    deTex = stdTex;
    intP = r`\sen x`;
    intPEx = 'sin(x)';
    muTex = r`e^{\sen x}`;
    muEx = 'e^(sin(x))';
    dmuTex = r`\cos x\,e^{\sen x}`;
    expl = r`$\int \cos x\,dx = \sen x$`;
  }
  const nonStd = deTex !== stdTex;
  const dom = positive ? { domain: DOM } : {};
  const cond = positive ? r` Considera $x > 0$.` : '';

  return {
    variant: 'factor-integrante',
    statement: r`Para resolver $${deTex}$ con el método del factor integrante, halla $\mu(x)$ usando constante de integración igual a $0$.${cond}`,
    answer: ans.expr(muEx, { ...dom }),
    seconds: level === 3 ? 120 : 80,
    hints: [
      nonStd ? r`Primero divide entre el coeficiente de $y'$ para llegar a $y' + P(x)y = Q(x)$.` : r`Identifica $P(x)$, el coeficiente de $y$ cuando $y'$ tiene coeficiente $1$.`,
      r`El factor integrante es $\mu = e^{\int P\,dx}$. Integra $P$ primero (sin $+C$) y luego aplica la exponencial.`,
    ],
    solution: [
      step(
        nonStd
          ? r`Divide entre el coeficiente de $y'$ para llegar a la forma estándar $y' + P(x)y = Q(x)$ e identifica $P$.`
          : r`La ecuación ya tiene la forma $y' + P(x)y = Q(x)$; identifica $P$.`,
        nonStd ? r`${stdTex} \;\Rightarrow\; P(x) = ${pTex}` : r`P(x) = ${pTex}`,
      ),
      step(
        r`Integra $P$ (sin constante): ${expl}.`,
        r`\int P\,dx = ${intP}`,
        { prompt: r`¿Cuánto vale $\int P\,dx$? (sin constante)`, answer: ans.expr(intPEx, { ...dom }) },
      ),
      step(
        r`Aplica la exponencial: $\mu = e^{\int P\,dx}$.${positive ? r` Como $x > 0$, $e^{k\ln x} = x^{k}$.` : ''}`,
        r`\mu(x) = e^{${intP}}${`e^{${intP}}` === muTex ? '' : ` = ${muTex}`}`,
      ),
      step(
        r`Comprueba que funciona: un factor integrante cumple $\mu' = P\,\mu$.`,
        r`\mu'(x) = ${dmuTex} = \left(${pTex}\right)\mu`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: solución general                                               */
/* -------------------------------------------------------------------------- */

function solucionGeneral(rng: Rng, level: Level): Problem {
  const kind = pickKind(rng, level);
  const l = build(rng, level, kind, false);
  const dom = l.positive ? { domain: DOM } : {};
  const cond = l.positive ? r` (para $x > 0$)` : '';
  return {
    variant: 'solucion-general',
    statement: r`Halla la solución general de $${l.deTex}$${cond}. Escríbela en la forma $y = \dots$ con una constante arbitraria $C$.`,
    answer: ans.odeGeneral(generalEx(l, 'C'), l.residual, 1, { ...dom }),
    oracle: { kind: 'ode', residual: l.residual, order: 1 },
    seconds: level === 1 ? 130 : 200,
    hints: [
      l.nonStd ? r`Divide entre el coeficiente de $y'$ para obtener $y' + P(x)y = Q(x)$ y luego calcula $\mu = e^{\int P\,dx}$.` : r`Identifica $P(x)$ y calcula $\mu = e^{\int P\,dx}$.`,
      r`Multiplica por $\mu$: queda $(\mu y)' = \mu Q$. Integra y recuerda dividir también la constante $C$ entre $\mu$.`,
    ],
    solution: commonSteps(l),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: problema de valor inicial                                      */
/* -------------------------------------------------------------------------- */

function valorInicial(rng: Rng, level: Level): Problem {
  const kind = pickKind(rng, level);
  const l = build(rng, level, kind, level < 3);
  const dom = l.positive ? { domain: DOM } : {};
  const C = rng.intNZ(-4, 4);
  const y0 = l.yp0.add(C);
  const y0Tex = fmt.num(y0);
  const cond = l.positive ? r` en $x > 0$` : '';
  const solution = [
    ...commonSteps(l),
    step(
      r`Usa la condición inicial $y(${l.x0}) = ${y0Tex}$. En $x = ${l.x0}$ el factor $\frac{1}{\mu}$ vale $1$, así que $y(${l.x0}) = y_p(${l.x0}) + C$.`,
      r`${y0Tex} = ${fmt.num(l.yp0)} + C \;\Rightarrow\; C = ${C}`,
      { prompt: r`¿Cuánto vale $C$?`, answer: ans.num(C) },
    ),
    step(r`Sustituye $C$ en la solución general.`, r`y = ${generalTex(l, C)}`),
  ];
  return {
    variant: 'valor-inicial',
    statement: r`Resuelve el problema de valor inicial $${l.deTex}$, $y(${l.x0}) = ${y0Tex}$${cond}.`,
    answer: ans.expr(generalEx(l, C), { ...dom }),
    oracle: { kind: 'ode', residual: l.residual, order: 1, initial: [{ x: l.x0, order: 0, value: y0.toNumber() }] },
    seconds: level === 1 ? 150 : 230,
    hints: [
      r`Primero halla la solución general con el factor integrante $\mu = e^{\int P\,dx}$ y después usa $y(${l.x0}) = ${y0Tex}$ para fijar $C$.`,
      r`Al sustituir $x = ${l.x0}$, recuerda que $e^{0} = 1$ y $1^{n} = 1$.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'ecuaciones-diferenciales/lineales-primer-orden',

  lesson: {
    intro: r`Una ecuación **lineal de primer orden** tiene la forma $y' + P(x)y = Q(x)$. No siempre es separable, pero tiene un truco: multiplicas por un **factor integrante** $\mu(x)$ que convierte el lado izquierdo en la derivada de un producto, $(\mu y)'$. Entonces basta integrar y despejar.`,

    visual: {
      text: r`La primera gráfica muestra las soluciones de $y' + y = x$. Todas son de la forma
$$y = \verde{x - 1} + \rojo{C\,e^{-x}}.$$
La recta \verde{verde} es la parte particular; el término \rojo{rojo} se apaga al crecer $x$, así que todas las curvas \azul{azules} terminan pegadas a la recta verde. Cambiar $C$ solo cambia dónde empieza la curva.

La tabla resume el camino para $y' + 2y = e^{x}$: el factor integrante \naranja{$\mu$} se calcula desde $P$, y al multiplicar, lo de la izquierda se vuelve una sola derivada.`,
      figures: [
        {
          figure: graph({
            x: [-1, 5],
            y: [-3, 6],
            slopeField: { expr: 'x - y', color: 'gris' },
            fns: [
              { expr: 'x - 1 - 2*e^(-x)', color: 'azul' },
              { expr: 'x - 1 + e^(-x)', color: 'azul' },
              { expr: 'x - 1 + 3*e^(-x)', color: 'azul' },
              { expr: 'x - 1', color: 'verde', dashed: true, label: 'x - 1' },
            ],
            alt: `Campo de pendientes y tres curvas azules que se acercan a la recta verde punteada y igual x menos uno al avanzar hacia la derecha.`,
          }),
          caption: r`Soluciones de $y' + y = x$: \azul{curvas} $y = x - 1 + Ce^{-x}$ que se acercan a la recta \verde{$y = x - 1$}.`,
        },
        {
          figure: table({
            headers: [r`Paso`, r`Qué haces`, r`Con $y' + 2y = e^{x}$`],
            rows: [
              [r`1`, r`Identifica $P$ y $Q$`, r`$P = 2,\ Q = e^{x}$`],
              [r`2`, r`Factor integrante $\naranja{\mu} = e^{\int P\,dx}$`, r`$\naranja{\mu = e^{2x}}$`],
              [r`3`, r`Multiplica: $(\naranja{\mu} y)' = \naranja{\mu} Q$`, r`$\left(e^{2x}y\right)' = e^{3x}$`],
              [r`4`, r`Integra ambos lados`, r`$e^{2x}y = \frac{1}{3}e^{3x} + C$`],
              [r`5`, r`Divide entre $\naranja{\mu}$`, r`$y = \frac{1}{3}e^{x} + Ce^{-2x}$`],
            ],
            alt: `Tabla con los cinco pasos del método del factor integrante aplicado a y prima más dos y igual a e a la x.`,
          }),
          caption: r`Los cinco pasos del método, con el factor integrante en \naranja{naranja}.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que quieres derivar un producto de dos funciones: la derivada del primero por el segundo, más el primero por la derivada del segundo. Una ecuación lineal de primer orden casi tiene esa forma, pero le falta algo. El truco es multiplicarla por una función especial, llamada factor integrante, que la convierte exactamente en la derivada de un producto. ' +
        'Para encontrarla, primero te aseguras de que la ecuación esté escrita con la derivada sola, sin ningún coeficiente delante. Luego miras la función que acompaña a la incógnita, la integras, y elevas el número e a ese resultado. Ese es el factor integrante. ' +
        'Al multiplicar por él, el lado izquierdo es la derivada del factor por la solución. Integras los dos lados, y no olvidas la constante. Por último divides todo, constante incluida, entre el factor integrante, y la solución queda despejada.',
      mnemonic: 'Integra la que acompaña a y, eleva e a eso, multiplica, integra, y divide todo entre el factor.',
      selfTalk: '¿Por qué, al multiplicar por el factor integrante, el lado izquierdo se vuelve la derivada de un producto? Explícalo con tus palabras.',
    },

    reading: {
      text: r`**Definición.** Una ecuación diferencial lineal de primer orden en $y$ es una de la forma

$$y' + P(x)\,y = Q(x),$$

con $P$ y $Q$ continuas en un intervalo.

**Factor integrante.** La función $\mu(x) = e^{\int P(x)\,dx}$ cumple $\mu' = P\mu$, de modo que

$$(\mu y)' = \mu y' + \mu' y = \mu\left(y' + Py\right) = \mu\,Q.$$

**Procedimiento.**

1. Escribe la ecuación en forma estándar (el coeficiente de $y'$ debe ser $1$; si no, divide) e identifica $P$ y $Q$.
2. Calcula $\mu(x) = e^{\int P\,dx}$, usando constante de integración $0$.
3. Multiplica la ecuación por $\mu$: queda $(\mu y)' = \mu Q$.
4. Integra: $\mu y = \int \mu Q\,dx + C$.
5. Despeja: $y = \frac{1}{\mu}\left(\int \mu Q\,dx + C\right)$.
6. Si hay condición inicial, sustitúyela para hallar $C$.

**Notas.**

- La constante $C$ se divide junto con el resto en el paso 5.
- Si $P = \frac{k}{x}$, entonces $\int P\,dx = k\ln|x|$ y $\mu = |x|^{k}$; para $x > 0$ es $x^{k}$.
- Cualquier otra constante en $\int P\,dx$ solo multiplica a $\mu$ por un número y da la misma solución.
- Si $Q = 0$ la ecuación es homogénea y también separable: $y = Ce^{-\int P\,dx}$.`,
      terms: [
        { term: 'Forma estándar', def: r`$y' + P(x)y = Q(x)$, con coeficiente $1$ en $y'$.` },
        { term: 'Factor integrante', def: r`Función $\mu(x) = e^{\int P(x)\,dx}$ que vuelve $(\mu y)'$ el lado izquierdo.` },
        { term: 'Solución general', def: r`Familia de todas las soluciones, con una constante arbitraria $C$.` },
      ],
    },

    kinesthetic: {
      activity: r`Resuelve a mano $y' + 2y = 6$ con el factor integrante y luego comprueba con la exploración. 1) Escribe $P$ y $Q$ y calcula $\mu$. 2) Multiplica, integra y despeja: deberías obtener una constante más un término con $e^{-2x}$. 3) En la exploración pon $a = 2$ y $b = 6$ y mueve $c$: ¿hacia dónde van todas las curvas? 4) Predice qué pasará con ese valor final si $a$ cambia a $3$, y verifícalo. 5) Elige $c$ para que la solución sea constante.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 0.5, max: 4, step: 0.5, value: 2 },
          { name: 'b', label: 'b', min: 0, max: 6, step: 1, value: 6 },
          { name: 'c', label: 'c', min: -5, max: 10, step: 1, value: 0 },
        ],
        graph: graph({
          x: [0, 6],
          y: [-6, 14],
          fns: [{ expr: 'b/a + (c - b/a)*e^(-a*x)', color: 'azul' }],
          hlines: [{ at: 'b/a', color: 'verde', dashed: true }],
          points: [{ x: 0, y: 'c', color: 'rojo' }],
          alt: `Curva azul que parte del valor inicial y se acerca a una recta horizontal verde punteada que es la parte constante de la solución.`,
        }),
        readouts: [
          { label: r`Valor límite $\frac{b}{a}$`, expr: 'b/a', decimals: 2 },
          { label: r`Constante $C = y(0) - \frac{b}{a}$`, expr: 'c - b/a', decimals: 2 },
        ],
        prompt: r`La curva \azul{azul} es la solución de $y' + ay = b$ con $y(0) = c$: $y = \verde{\frac{b}{a}} + Ce^{-ax}$. Observa hacia qué valor \verde{verde} se acerca y qué cambia al mover cada deslizador.`,
      },
    },

    formulas: [
      r`y' + P(x)\,y = Q(x)`,
      r`\mu(x) = e^{\int P(x)\,dx}`,
      r`(\mu y)' = \mu\,Q`,
      r`y = \frac{1}{\mu}\left(\int \mu\,Q\,dx + C\right)`,
    ],

    mistakes: [
      {
        wrong: r`En $x\,y' + 2y = x^{2}$ tomar $P = 2$`,
        right: r`Dividir entre $x$: $y' + \frac{2}{x}y = x$, así que $P = \frac{2}{x}$`,
        why: r`El método exige coeficiente $1$ en $y'$. Si no lo divides, $P$ y $Q$ salen mal y el factor integrante no sirve.`,
      },
      {
        wrong: r`$y = e^{-2x}\cdot\frac{e^{3x}}{3} + C$`,
        right: r`$y = e^{-2x}\left(\frac{e^{3x}}{3} + C\right) = \frac{e^{x}}{3} + Ce^{-2x}$`,
        why: r`Al despejar, toda la expresión $\int \mu Q\,dx + C$ se divide entre $\mu$, incluida la constante.`,
      },
      {
        wrong: r`$\mu = \int P\,dx$ (por ejemplo, $\mu = 2x$ para $P = 2$)`,
        right: r`$\mu = e^{\int P\,dx} = e^{2x}$`,
        why: r`El factor integrante es la exponencial de la integral de $P$. Comprueba con $\mu' = P\mu$: con $e^{2x}$ funciona; con $2x$ no.`,
      },
    ],

    realWorld: r`Esta ecuación aparece en circuitos con resistencia e inductancia, en mezclas cuya entrada cambia con el tiempo y en la caída de un objeto con resistencia del aire: siempre que algo se acerca a un estado de equilibrio mientras algo externo lo empuja.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'solucion-general':
        return solucionGeneral(rng, level);
      case 'valor-inicial':
        return valorInicial(rng, level);
      default:
        return factorIntegrante(rng, level);
    }
  },
});
