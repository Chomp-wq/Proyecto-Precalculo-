/**
 * Regla de L’Hôpital: límites de las formas 0/0 e ∞/∞.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, Poly } from '@/content/kit';
import type { Level, Oracle, Problem, Rng, SimpleAnswer } from '@/core/types';

const VARIANTS = ['cero-cero', 'infinito-infinito', 'varias-aplicaciones', 'reconocer-forma'] as const;
type Variant = (typeof VARIANTS)[number];

type FormKind = 'cero' | 'inf' | 'none';

/** Un límite de la forma f/g con sus etapas de L’Hôpital. */
interface Spec {
  /** Cocientes sucesivos en LaTeX: [original, tras 1 aplicación, …]. El último se evalúa directamente. */
  stages: string[];
  /** Forma indeterminada de cada etapa salvo la última. */
  forms: ('cero' | 'inf')[];
  /** Forma del límite original. */
  form: FormKind;
  /** Función completa en sintaxis del motor. */
  exF: string;
  at: number | 'inf';
  atTex: string;
  side?: 'left' | 'right';
  /** Límites del numerador y del denominador (LaTeX) al sustituir. */
  num0: string;
  den0: string;
  value: Frac | 'inf' | '-inf';
  /** Texto del último paso (qué se sustituye). */
  finalText: string;
  /** Derivada del numerador en sintaxis del motor (para la pregunta guiada). */
  n1Ex?: string;
  /** Dominio de muestreo para n1Ex. */
  dom?: [number, number];
  /** Si la respuesta invertida (cociente al revés) es un error plausible. */
  trapInv?: boolean;
}

const ax = (a: number): string => fmt.coef(a, 'x');
const exAx = (a: number): string => ex.coef(a, 'x');
/** n/d sin denominadores triviales: d = 1 → n, d = −1 → −n. */
const over = (n: string, d: number): string => (d === 1 ? n : d === -1 ? (n.startsWith('-') ? n.slice(1) : `-${n}`) : r`\frac{${n}}{${d}}`);
const pw = (e: number): string => (e === 1 ? 'x' : `x^{${e}}`);
const eTx = (a: number): string => `e^{${ax(a)}}`;

const limTex = (s: Spec, q: string): string => r`\lim_{x \to ${s.atTex}} ${q}`;

function valueTex(v: Spec['value']): string {
  if (v === 'inf') return r`\infty`;
  if (v === '-inf') return r`-\infty`;
  return fmt.num(v);
}

function valueAnswer(v: Spec['value']): SimpleAnswer {
  if (v === 'inf' || v === '-inf') return ans.special(v);
  return v.isZero() ? ans.num(0) : ans.frac(v);
}

/** Pareja (a, b) de enteros no nulos y distintos entre sí según el nivel. */
function pairAB(rng: Rng, level: Level): [number, number] {
  const hi = level === 1 ? 4 : 6;
  for (let i = 0; i < 100; i++) {
    const a = level === 1 ? rng.int(1, hi) : rng.intNZ(-hi, hi);
    const b = level === 1 ? rng.int(1, hi) : rng.intNZ(-hi, hi);
    if (a !== b) return [a, b];
  }
  return [2, 3];
}

/* -------------------------------------------------------------------------- */
/*  Familias 0/0 con una aplicación                                            */
/* -------------------------------------------------------------------------- */

type Maker = (rng: Rng, level: Level) => Spec;

const zero = { form: 'cero' as const, num0: '0', den0: '0', at: 0, atTex: '0' };

const famSen: Maker = (rng, level) => {
  const [a, b] = pairAB(rng, level);
  return {
    ...zero,
    stages: [r`\frac{\sen(${ax(a)})}{${ax(b)}}`, over(fmt.coef(a, r`\cos(${ax(a)})`), b)],
    forms: ['cero'],
    exF: `sin(${exAx(a)})/(${exAx(b)})`,
    value: Frac.of(a, b),
    finalText: r`Sustituye $x = 0$: $\cos 0 = 1$.`,
    n1Ex: `(${a})*cos(${exAx(a)})`,
    trapInv: true,
  };
};

const famExp: Maker = (rng, level) => {
  const [a, b] = pairAB(rng, level);
  return {
    ...zero,
    stages: [r`\frac{${eTx(a)} - 1}{${ax(b)}}`, over(fmt.coef(a, eTx(a)), b)],
    forms: ['cero'],
    exF: `(e^(${exAx(a)}) - 1)/(${exAx(b)})`,
    value: Frac.of(a, b),
    finalText: r`Sustituye $x = 0$: $e^{0} = 1$.`,
    n1Ex: `(${a})*e^(${exAx(a)})`,
    trapInv: true,
  };
};

const famTan: Maker = (rng, level) => {
  const [a, b] = pairAB(rng, level);
  return {
    ...zero,
    stages: [r`\frac{\tan(${ax(a)})}{${ax(b)}}`, over(fmt.coef(a, r`\sec^{2}(${ax(a)})`), b)],
    forms: ['cero'],
    exF: `tan(${exAx(a)})/(${exAx(b)})`,
    value: Frac.of(a, b),
    finalText: r`Sustituye $x = 0$: $\sec 0 = 1$.`,
    n1Ex: `(${a})/cos(${exAx(a)})^2`,
    trapInv: true,
  };
};

const famLn: Maker = (rng, level) => {
  const [a, b] = pairAB(rng, level);
  const one = fmt.terms([[1, ''], [a, 'x']]);
  return {
    ...zero,
    stages: [r`\frac{\ln(${one})}{${ax(b)}}`, r`\frac{${a}}{${fmt.coef(b, `(${one})`)}}`],
    forms: ['cero'],
    exF: `ln(${ex.terms([[1, ''], [a, 'x']])})/(${exAx(b)})`,
    value: Frac.of(a, b),
    finalText: r`Sustituye $x = 0$: el paréntesis $${one}$ vale $1$.`,
    n1Ex: `(${a})/(${ex.terms([[1, ''], [a, 'x']])})`,
    dom: [-0.1, 0.1],
    trapInv: true,
  };
};

const famExpDif: Maker = (rng, level) => {
  const [a, b] = pairAB(rng, level);
  return {
    ...zero,
    stages: [r`\frac{${eTx(a)} - ${eTx(b)}}{x}`, r`\left(${fmt.terms([[a, eTx(a)], [-b, eTx(b)]])}\right)`],
    forms: ['cero'],
    exF: `(e^(${exAx(a)}) - e^(${exAx(b)}))/x`,
    value: Frac.of(a - b),
    finalText: r`Sustituye $x = 0$: las dos exponenciales valen $e^{0} = 1$.`,
    n1Ex: `(${a})*e^(${exAx(a)}) - (${b})*e^(${exAx(b)})`,
  };
};

const famPot: Maker = (rng, level) => {
  const n = level === 1 ? rng.pick([3, 4]) : rng.pick([3, 4, 5]);
  const c = level === 1 ? rng.pick([1, 2]) : rng.pick([-2, -1, 1, 2]);
  const lin = fmt.terms([[1, 'x'], [-c, '']]);
  return {
    form: 'cero',
    num0: '0',
    den0: '0',
    at: c,
    atTex: `${c}`,
    stages: [r`\frac{${fmt.terms([[1, pw(n)], [-(c ** n), '']])}}{${lin}}`, r`${n}${pw(n - 1)}`],
    forms: ['cero'],
    exF: `(x^${n} - (${c ** n}))/(x - (${c}))`,
    value: Frac.of(n * c ** (n - 1)),
    finalText: r`Sustituye $x = ${c}$: $${n}\cdot ${fmt.paren(c)}^{${n - 1}} = ${n * c ** (n - 1)}$.`,
    n1Ex: `${n}*x^${n - 1}`,
  };
};

const famSenCuad: Maker = (rng) => {
  const c = rng.intNZ(-4, 4);
  const lin = fmt.terms([[1, 'x'], [-c, '']]);
  return {
    form: 'cero',
    num0: '0',
    den0: '0',
    at: c,
    atTex: `${c}`,
    stages: [r`\frac{\sen(${lin})}{x^{2} - ${c * c}}`, r`\frac{\cos(${lin})}{2x}`],
    forms: ['cero'],
    exF: `sin(x - (${c}))/(x^2 - ${c * c})`,
    value: Frac.of(1, 2 * c),
    finalText: r`Sustituye $x = ${c}$: $\cos 0 = 1$ y $2x = ${2 * c}$.`,
    n1Ex: `cos(x - (${c}))`,
  };
};

const famRaiz: Maker = (rng) => {
  const c = rng.int(1, 5);
  return {
    ...zero,
    stages: [r`\frac{\sqrt{x + ${c * c}} - ${c}}{x}`, r`\frac{1}{2\sqrt{x + ${c * c}}}`],
    forms: ['cero'],
    exF: `(sqrt(x + ${c * c}) - ${c})/x`,
    value: Frac.of(1, 2 * c),
    finalText: r`Sustituye $x = 0$: $\sqrt{${c * c}} = ${c}$.`,
    n1Ex: `1/(2*sqrt(x + ${c * c}))`,
    dom: [0.1, 4],
  };
};

const famLog1: Maker = (rng) => {
  const b = rng.int(2, 5);
  return {
    form: 'cero',
    num0: '0',
    den0: '0',
    at: 1,
    atTex: '1',
    stages: [r`\frac{\ln x}{x^{${b}} - 1}`, r`\frac{1}{${fmt.coef(b, pw(b))}}`],
    forms: ['cero'],
    exF: `ln(x)/(x^${b} - 1)`,
    value: Frac.of(1, b),
    finalText: r`Sustituye $x = 1$: $${b}\cdot 1^{${b}} = ${b}$.`,
    n1Ex: `1/x`,
    dom: [0.5, 3],
  };
};

const famSenTan: Maker = (rng, level) => {
  const [a, b] = pairAB(rng, level);
  return {
    ...zero,
    stages: [r`\frac{\sen(${ax(a)})}{\tan(${ax(b)})}`, r`\frac{${fmt.coef(a, r`\cos(${ax(a)})`)}}{${fmt.coef(b, r`\sec^{2}(${ax(b)})`)}}`],
    forms: ['cero'],
    exF: `sin(${exAx(a)})/tan(${exAx(b)})`,
    value: Frac.of(a, b),
    finalText: r`Sustituye $x = 0$: $\cos 0 = 1$ y $\sec 0 = 1$.`,
    n1Ex: `(${a})*cos(${exAx(a)})`,
    trapInv: true,
  };
};

/* -------------------------------------------------------------------------- */
/*  Familias ∞/∞ con una aplicación                                            */
/* -------------------------------------------------------------------------- */

const infin = { form: 'inf' as const, num0: r`\infty`, den0: r`\infty`, at: 'inf' as const, atTex: r`\infty` };

const famLnPot: Maker = (rng, level) => {
  const n = level === 1 ? 1 : rng.int(1, 3);
  const b = level === 1 ? 1 : rng.int(1, 3);
  return {
    ...infin,
    stages: [r`\frac{\ln x}{${fmt.coef(b, pw(n))}}`, r`\frac{1}{${fmt.coef(b * n, pw(n))}}`],
    forms: ['inf'],
    exF: `ln(x)/(${b}*x^${n})`,
    value: Frac.ZERO,
    finalText: r`Cuando $x \to \infty$ el denominador crece sin límite, así que la fracción tiende a $0$.`,
    n1Ex: `1/x`,
    dom: [0.5, 6],
  };
};

const famLnLin: Maker = (rng, level) => {
  let a = 1;
  let b = 2;
  for (let i = 0; i < 100; i++) {
    a = level === 3 ? rng.intNZ(-5, 5) : rng.int(1, 5);
    b = level === 3 ? rng.intNZ(-5, 5) : rng.int(1, 5);
    if (a !== b) break;
  }
  return {
    ...infin,
    stages: [
      r`\frac{${fmt.terms([[a, 'x'], [1, r`\ln x`]])}}{${fmt.terms([[b, 'x'], [-1, r`\ln x`]])}}`,
      r`\frac{${a} + \frac{1}{x}}{${b} - \frac{1}{x}}`,
    ],
    forms: ['inf'],
    exF: `((${a})*x + ln(x))/((${b})*x - ln(x))`,
    value: Frac.of(a, b),
    finalText: r`Cuando $x \to \infty$, $\frac{1}{x} \to 0$.`,
    n1Ex: `(${a}) + 1/x`,
    dom: [0.5, 6],
    trapInv: true,
  };
};

const famExpLin: Maker = (rng, level) => {
  const a = rng.int(1, 3);
  const b = level === 3 ? rng.intNZ(-4, 4) : rng.int(1, 4);
  return {
    ...infin,
    stages: [r`\frac{${eTx(a)}}{${ax(b)}}`, over(fmt.coef(a, eTx(a)), b)],
    forms: ['inf'],
    exF: `e^(${exAx(a)})/(${exAx(b)})`,
    value: b > 0 ? 'inf' : '-inf',
    finalText: r`Cuando $x \to \infty$, $e^{${ax(a)}} \to \infty$ y el denominador es la constante $${b}$: el cociente tiende a $${b > 0 ? '' : '-'}\infty$.`,
    n1Ex: `(${a})*e^(${exAx(a)})`,
  };
};

const famExpRatio: Maker = (rng, level) => {
  let a = 1;
  let c = 2;
  for (let i = 0; i < 100; i++) {
    a = level === 3 ? rng.intNZ(-5, 5) : rng.int(1, 5);
    c = level === 3 ? rng.intNZ(-5, 5) : rng.int(1, 5);
    if (a !== c) break;
  }
  const b = rng.intNZ(-5, 5);
  const d = rng.intNZ(-5, 5);
  return {
    ...infin,
    stages: [
      r`\frac{${fmt.terms([[a, 'e^{x}'], [b, '']])}}{${fmt.terms([[c, 'e^{x}'], [d, '']])}}`,
      r`\frac{${fmt.coef(a, 'e^{x}')}}{${fmt.coef(c, 'e^{x}')}}`,
    ],
    forms: ['inf'],
    // Equivalente (se divide entre e^x) y sin desbordar para x muy grande.
    exF: `((${a}) + (${b})*e^(-x))/((${c}) + (${d})*e^(-x))`,
    value: Frac.of(a, c),
    finalText: r`Cancela $e^{x}$ (nunca vale $0$): queda $${fmt.num(Frac.of(a, c))}$, que ya no depende de $x$.`,
    n1Ex: `(${a})*e^x`,
    trapInv: true,
  };
};

const famLinExp: Maker = (rng, level) => {
  const a = rng.int(1, 3);
  const b = level === 3 ? rng.intNZ(-4, 4) : rng.int(1, 4);
  return {
    ...infin,
    stages: [r`\frac{${ax(b)}}{${eTx(a)}}`, r`\frac{${b}}{${fmt.coef(a, eTx(a))}}`],
    forms: ['inf'],
    exF: `(${exAx(b)})/e^(${exAx(a)})`,
    value: Frac.ZERO,
    finalText: r`Cuando $x \to \infty$ el denominador $${fmt.coef(a, eTx(a))}$ crece sin límite y la fracción tiende a $0$.`,
    n1Ex: `${b}`,
  };
};

/* -------------------------------------------------------------------------- */
/*  Familias con varias aplicaciones                                           */
/* -------------------------------------------------------------------------- */

const famCos: Maker = (rng, level) => {
  const a = level === 1 ? rng.int(1, 3) : rng.intNZ(-4, 4);
  const b = level === 1 ? rng.int(1, 3) : rng.intNZ(-4, 4);
  return {
    ...zero,
    stages: [
      r`\frac{1 - \cos(${ax(a)})}{${fmt.coef(b, 'x^{2}')}}`,
      r`\frac{${fmt.coef(a, r`\sen(${ax(a)})`)}}{${fmt.coef(2 * b, 'x')}}`,
      r`\frac{${fmt.coef(a * a, r`\cos(${ax(a)})`)}}{${2 * b}}`,
    ],
    forms: ['cero', 'cero'],
    exF: `(1 - cos(${exAx(a)}))/(${b}*x^2)`,
    value: Frac.of(a * a, 2 * b),
    finalText: r`Sustituye $x = 0$: $\cos 0 = 1$.`,
    n1Ex: `(${a})*sin(${exAx(a)})`,
  };
};

const famExpTaylor: Maker = (rng, level) => {
  const a = level === 1 ? rng.int(1, 3) : rng.intNZ(-4, 4);
  const b = level === 1 ? rng.int(1, 3) : rng.intNZ(-4, 4);
  return {
    ...zero,
    stages: [
      r`\frac{${fmt.terms([[1, eTx(a)], [-1, ''], [-a, 'x']])}}{${fmt.coef(b, 'x^{2}')}}`,
      r`\frac{${fmt.terms([[a, eTx(a)], [-a, '']])}}{${fmt.coef(2 * b, 'x')}}`,
      r`\frac{${fmt.coef(a * a, eTx(a))}}{${2 * b}}`,
    ],
    forms: ['cero', 'cero'],
    exF: `(e^(${exAx(a)}) - 1 - (${a})*x)/(${b}*x^2)`,
    value: Frac.of(a * a, 2 * b),
    finalText: r`Sustituye $x = 0$: $e^{0} = 1$.`,
    n1Ex: `(${a})*e^(${exAx(a)}) - (${a})`,
  };
};

const famCosh: Maker = (rng, level) => {
  const a = rng.int(1, level === 1 ? 2 : 4);
  const b = level === 3 ? rng.intNZ(-4, 4) : rng.int(1, 4);
  return {
    ...zero,
    stages: [
      r`\frac{${eTx(a)} + ${eTx(-a)} - 2}{${fmt.coef(b, 'x^{2}')}}`,
      r`\frac{${fmt.coef(a, r`\left(${eTx(a)} - ${eTx(-a)}\right)`)}}{${fmt.coef(2 * b, 'x')}}`,
      r`\frac{${fmt.coef(a * a, r`\left(${eTx(a)} + ${eTx(-a)}\right)`)}}{${2 * b}}`,
    ],
    forms: ['cero', 'cero'],
    exF: `(e^(${exAx(a)}) + e^(${exAx(-a)}) - 2)/(${b}*x^2)`,
    value: Frac.of(a * a, b),
    finalText: r`Sustituye $x = 0$: $e^{0} + e^{0} = 2$, así que el numerador vale $${a * a}\cdot 2 = ${2 * a * a}$.`,
    n1Ex: `(${a})*(e^(${exAx(a)}) - e^(${exAx(-a)}))`,
  };
};

const famCuadExp: Maker = (rng, level) => {
  const a = level === 1 ? rng.int(1, 2) : rng.int(1, 4);
  return {
    ...infin,
    stages: [r`\frac{x^{2}}{${eTx(a)}}`, r`\frac{2x}{${fmt.coef(a, eTx(a))}}`, r`\frac{2}{${fmt.coef(a * a, eTx(a))}}`],
    forms: ['inf', 'inf'],
    exF: `x^2/e^(${exAx(a)})`,
    value: Frac.ZERO,
    finalText: r`Cuando $x \to \infty$ el denominador crece sin límite y la fracción tiende a $0$.`,
    n1Ex: `2*x`,
  };
};

const famSenCub: Maker = (rng) => {
  const a = rng.pick([-3, -2, -1, 1, 2, 3]);
  return {
    ...zero,
    stages: [
      r`\frac{${ax(a)} - \sen(${ax(a)})}{x^{3}}`,
      r`\frac{${fmt.terms([[a, ''], [-a, r`\cos(${ax(a)})`]])}}{3x^{2}}`,
      r`\frac{${fmt.coef(a * a, r`\sen(${ax(a)})`)}}{6x}`,
      r`\frac{${fmt.coef(a ** 3, r`\cos(${ax(a)})`)}}{6}`,
    ],
    forms: ['cero', 'cero', 'cero'],
    exF: `((${a})*x - sin(${exAx(a)}))/x^3`,
    value: Frac.of(a ** 3, 6),
    finalText: r`Sustituye $x = 0$: $\cos 0 = 1$.`,
    n1Ex: `(${a}) - (${a})*cos(${exAx(a)})`,
  };
};

const famRacional: Maker = (rng, level) => {
  let a = 1;
  let b = 1;
  let c = 2;
  let d = 1;
  for (let i = 0; i < 100; i++) {
    a = level === 1 ? rng.int(1, 4) : rng.intNZ(-5, 5);
    c = level === 1 ? rng.int(1, 4) : rng.intNZ(-5, 5);
    b = rng.intNZ(-5, 5);
    d = rng.intNZ(-5, 5);
    if (a !== c && Frac.of(a, c).d !== 1) break;
  }
  const N = Poly.of(a, b, 0);
  const D = Poly.of(c, 0, d);
  return {
    ...infin,
    stages: [r`\frac{${N.toLatex('x')}}{${D.toLatex('x')}}`, r`\frac{${N.deriv().toLatex('x')}}{${fmt.coef(2 * c, 'x')}}`, r`\frac{${2 * a}}{${2 * c}}`],
    forms: ['inf', 'inf'],
    exF: `(${N.toExpr('x')})/(${D.toExpr('x')})`,
    value: Frac.of(a, c),
    finalText: r`Simplifica: $\frac{${2 * a}}{${2 * c}} = ${fmt.num(Frac.of(a, c))}$.`,
    n1Ex: N.deriv().toExpr('x'),
  };
};

const famExpCuad: Maker = (rng) => {
  const a = rng.int(1, 3);
  return {
    ...infin,
    stages: [r`\frac{${eTx(a)}}{x^{2}}`, r`\frac{${fmt.coef(a, eTx(a))}}{2x}`, r`\frac{${fmt.coef(a * a, eTx(a))}}{2}`],
    forms: ['inf', 'inf'],
    exF: `e^(${exAx(a)})/x^2`,
    value: 'inf',
    finalText: r`Cuando $x \to \infty$ el numerador crece sin límite y el denominador es la constante $2$: el cociente tiende a $\infty$.`,
    n1Ex: `(${a})*e^(${exAx(a)})`,
  };
};

/* -------------------------------------------------------------------------- */
/*  Familias que NO son indeterminadas                                         */
/* -------------------------------------------------------------------------- */

function noIndet(rng: Rng, level: Level): Spec {
  const kind = level === 1 ? rng.pick(['c1', 'c2']) : level === 2 ? rng.pick(['c1', 'c2', 'c3']) : rng.pick(['c2', 'c3', 'c3']);
  if (kind === 'c1') {
    for (let i = 0; i < 100; i++) {
      const c = rng.int(-3, 3);
      const p = rng.intNZ(-5, 5);
      const q = rng.int(-4, 4);
      const nv = c * c + p;
      const dv = c + q;
      if (nv === 0 || dv === 0) continue;
      return {
        form: 'none',
        stages: [r`\frac{${fmt.terms([[1, 'x^{2}'], [p, '']])}}{${fmt.terms([[1, 'x'], [q, '']])}}`],
        forms: [],
        exF: `(x^2 + (${p}))/(x + (${q}))`,
        at: c,
        atTex: `${c}`,
        num0: `${nv}`,
        den0: `${dv}`,
        value: Frac.of(nv, dv),
        finalText: r`Sustituye $x = ${c}$ directamente: el numerador vale $${nv}$ y el denominador $${dv}$, así que el cociente es $${fmt.num(Frac.of(nv, dv))}$.`,
      };
    }
  }
  if (kind === 'c2') {
    const p = rng.intNZ(-4, 4);
    const q = rng.intNZ(-4, 4);
    return {
      form: 'none',
      stages: [r`\frac{${fmt.terms([[1, r`\sen x`], [p, '']])}}{${fmt.terms([[1, 'x'], [q, '']])}}`],
      forms: [],
      exF: `(sin(x) + (${p}))/(x + (${q}))`,
      at: 0,
      atTex: '0',
      num0: `${p}`,
      den0: `${q}`,
      value: Frac.of(p, q),
      finalText: r`Sustituye $x = 0$ directamente: $\sen 0 = 0$, así que el numerador vale $${p}$, el denominador $${q}$ y el cociente es $${fmt.num(Frac.of(p, q))}$.`,
    };
  }
  // c3: numerador → b ≠ 0 y denominador → 0 por un lado.
  const a = rng.intNZ(-4, 4);
  const b = rng.intNZ(-4, 4);
  const right = rng.bool();
  const positive = (b > 0) === right;
  return {
    form: 'none',
    stages: [r`\frac{${fmt.terms([[a, 'x'], [b, '']])}}{x}`],
    forms: [],
    exF: `((${a})*x + (${b}))/x`,
    at: 0,
    atTex: right ? '0^{+}' : '0^{-}',
    side: right ? 'right' : 'left',
    num0: `${b}`,
    den0: right ? '0^{+}' : '0^{-}',
    value: positive ? 'inf' : '-inf',
    finalText: r`El numerador tiende a $${b}$ y el denominador tiende a $0$ por valores ${right ? 'positivos' : 'negativos'}: el cociente se hace cada vez más grande en valor absoluto, con signo ${positive ? 'positivo' : 'negativo'}. El límite es $${positive ? '' : '-'}\infty$.`,
  };
}

/* -------------------------------------------------------------------------- */
/*  Construcción de problemas                                                  */
/* -------------------------------------------------------------------------- */

const FORM_LABEL = { cero: r`$\frac{0}{0}$`, inf: r`$\frac{\infty}{\infty}$`, none: r`Ninguna: no es indeterminada` } as const;
const FORM_OPTIONS = [FORM_LABEL.cero, FORM_LABEL.inf, FORM_LABEL.none];
const formAnswer = (f: FormKind) => ans.choice(FORM_OPTIONS, f === 'cero' ? 0 : f === 'inf' ? 1 : 2);

function limitOracle(s: Spec, part?: number): Oracle {
  const o: Oracle = { kind: 'limit', f: s.exF, at: s.at === 'inf' ? 'inf' : s.at, ...(s.side ? { side: s.side } : {}) };
  return part === undefined ? o : { ...o, part };
}

const ENDING = 'Si el límite es infinito, escribe inf o -inf.';

function formText(s: Spec): string {
  return s.form === 'cero'
    ? r`Al acercarse $x$ a $${s.atTex}$, el numerador tiende a $0$ y el denominador también: es de la forma $\frac{0}{0}$, así que se puede usar la regla de L’Hôpital.`
    : r`Al acercarse $x$ a $${s.atTex}$, el numerador y el denominador tienden a $\infty$ o a $-\infty$ (crecen sin límite en valor absoluto): es de la forma $\frac{\infty}{\infty}$, así que se puede usar la regla de L’Hôpital.`;
}

function solutionSteps(s: Spec): Problem['solution'] {
  const last = s.stages.length - 1;
  const steps: Problem['solution'] = [
    step(formText(s), r`\lim_{x \to ${s.atTex}} (\text{numerador}) = ${s.num0}, \qquad \lim_{x \to ${s.atTex}} (\text{denominador}) = ${s.den0}`, {
      prompt: r`¿Qué forma indeterminada tiene este límite al sustituir?`,
      answer: formAnswer(s.form),
    }),
  ];
  for (let i = 0; i < last; i++) {
    const form = s.forms[i];
    steps.push(
      step(
        i === 0
          ? r`Aplica L’Hôpital: deriva el numerador y el denominador **por separado** (no es la regla del cociente).`
          : r`El nuevo límite sigue siendo de la forma ${form === 'cero' ? r`$\frac{0}{0}$` : r`$\frac{\infty}{\infty}$`}, así que aplica la regla otra vez.`,
        r`${limTex(s, s.stages[i])} = ${limTex(s, s.stages[i + 1])}`,
        i === 0 && s.n1Ex
          ? {
              prompt: r`¿Cuánto vale la derivada del numerador?`,
              answer: ans.expr(s.n1Ex, s.dom ? { domain: { x: s.dom } } : {}),
            }
          : undefined,
      ),
    );
  }
  steps.push(step(s.finalText, r`${limTex(s, s.stages[last])} = ${valueTex(s.value)}`));
  return steps;
}

function buildMain(s: Spec, variant: string, level: Level, tail = ENDING): Problem {
  const traps: Problem['traps'] = [];
  if (s.trapInv && s.value instanceof Frac && !s.value.isZero() && !s.value.inv().equals(s.value)) {
    traps.push({
      answer: s.value.inv().toExpr(),
      message: r`Parece que dividiste al revés: el numerador original va **arriba**. El límite es $\frac{N'}{D'}$, con la derivada del numerador entre la derivada del denominador.`,
    });
  }
  return {
    variant,
    statement: r`Calcula $${limTex(s, s.stages[0])}$. ${s.value instanceof Frac && !s.value.isZero() ? 'Escribe la respuesta como entero o como fracción simplificada. ' : ''}${tail}`,
    answer: valueAnswer(s.value),
    oracle: limitOracle(s),
    seconds: 50 + 40 * (s.stages.length - 1) + (level - 1) * 15,
    hints: [
      s.form === 'cero'
        ? r`Sustituye primero: el numerador y el denominador valen $0$. Como es $\frac{0}{0}$, puedes derivar el numerador y el denominador por separado.`
        : r`Cuando $x \to \infty$ numerador y denominador crecen sin límite en valor absoluto: $\frac{\infty}{\infty}$. Deriva el numerador y el denominador por separado.`,
      s.stages.length > 2
        ? r`Después de derivar, vuelve a sustituir: si otra vez sale una forma indeterminada, aplica la regla de nuevo.`
        : r`Después de derivar, sustituye en el nuevo cociente (o simplifícalo antes si ayuda).`,
    ],
    solution: solutionSteps(s),
    traps: traps.length ? traps : undefined,
  };
}

/* -------------------------------------------------------------------------- */
/*  Selección de familias por nivel                                            */
/* -------------------------------------------------------------------------- */

const CERO_POR_NIVEL: Record<Level, Maker[]> = {
  1: [famSen, famExp, famPot],
  2: [famSen, famExp, famTan, famLn, famExpDif, famPot, famSenCuad, famRaiz],
  3: [famLn, famExpDif, famSenCuad, famRaiz, famLog1, famSenTan, famTan],
};
const INF_POR_NIVEL: Record<Level, Maker[]> = {
  1: [famLnPot, famExpLin, famLinExp],
  2: [famLnPot, famLnLin, famExpLin, famExpRatio, famLinExp],
  3: [famLnLin, famExpRatio, famExpLin, famLinExp, famLnPot],
};
const VARIAS_POR_NIVEL: Record<Level, Maker[]> = {
  1: [famCos, famCuadExp],
  2: [famCos, famExpTaylor, famCosh, famCuadExp, famRacional],
  3: [famExpTaylor, famCosh, famSenCub, famRacional, famExpCuad, famCos],
};

function reconocer(rng: Rng, level: Level): Problem {
  const kind: FormKind = rng.pick(['cero', 'inf', 'none']);
  const s: Spec =
    kind === 'cero'
      ? rng.pick(CERO_POR_NIVEL[level])(rng, level)
      : kind === 'inf'
        ? rng.pick(INF_POR_NIVEL[level])(rng, level)
        : noIndet(rng, level);
  const last = s.stages.length - 1;
  const direct = s.form === 'none';
  const steps: Problem['solution'] = [
    step(
      r`Sustituye ${s.at === 'inf' ? r`$x \to \infty$` : s.side ? r`$x \to ${s.atTex}$` : r`$x = ${s.atTex}$`} en el numerador y en el denominador **por separado**.`,
      r`\lim_{x \to ${s.atTex}} (\text{numerador}) = ${s.num0}, \qquad \lim_{x \to ${s.atTex}} (\text{denominador}) = ${s.den0}`,
    ),
    step(
      direct
        ? r`El numerador no tiende a $0$ y el denominador no crece sin límite: el límite **no es indeterminado**. L’Hôpital no se aplica (derivar aquí daría un resultado equivocado); se calcula directamente.`
        : formText(s),
      undefined,
      { prompt: r`¿Qué forma tiene el límite?`, answer: formAnswer(s.form) },
    ),
  ];
  if (direct) steps.push(step(s.finalText, r`${limTex(s, s.stages[0])} = ${valueTex(s.value)}`));
  else {
    steps.push(
      step(
        r`Aplica L’Hôpital${last > 1 ? ' (las veces que haga falta)' : ''}: deriva el numerador y el denominador por separado.`,
        s.stages.map((q) => limTex(s, q)).join(' = '),
      ),
      step(s.finalText, r`${limTex(s, s.stages[last])} = ${valueTex(s.value)}`),
    );
  }
  return {
    variant: 'reconocer-forma',
    statement: r`Considera el límite $${limTex(s, s.stages[0])}$. Indica qué forma toma al sustituir y calcula su valor. ${s.value instanceof Frac && !s.value.isZero() ? 'Escribe el valor como entero o como fracción simplificada. ' : ''}${ENDING}`,
    answer: ans.multi([
      [r`Forma`, formAnswer(s.form)],
      [r`Valor del límite`, valueAnswer(s.value)],
    ]),
    oracle: limitOracle(s, 1),
    seconds: 80 + 20 * last,
    hints: [
      r`Sustituye el valor al que tiende $x$ en el numerador y en el denominador por separado: ¿qué tienden a valer?`,
      r`Solo si sale $\frac{0}{0}$ o $\frac{\infty}{\infty}$ se puede usar L’Hôpital. Si no, calcula el límite directamente.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

const MAPEO_ESTATICO = table({
  headers: [r`$x$`, r`$\dfrac{\sen(3x)}{2x}$`],
  rows: [
    [r`$0.1$`, r`$1.4776$`],
    [r`$0.01$`, r`$1.4998$`],
    [r`$0.001$`, r`$1.5000$`],
  ],
  alt: 'Tabla con tres valores de x que se acercan a cero y el valor del cociente seno de tres equis entre dos equis, que se acerca a uno punto cinco.',
});

export default defineTopic({
  id: 'analisis-funciones/lhopital',

  lesson: {
    intro: r`Hay límites que, al sustituir, dan $\frac{0}{0}$ o $\frac{\infty}{\infty}$: formas **indeterminadas**, que no tienen valor por sí solas. La **regla de L’Hôpital** dice que, en esos casos, puedes derivar el numerador y el denominador por separado y calcular el límite del nuevo cociente. Compara las rapideces con que cada parte llega a cero (o a infinito), y eso lo mide la derivada.`,

    visual: {
      text: r`Mira las dos funciones cerca de $x = 0$: la curva \azul{$\sen(3x)$} y la recta \naranja{$2x$}. Las dos valen $0$ en el origen, así que el cociente da $\frac{0}{0}$. Pero cerca del origen cada una se parece a su recta tangente, y lo que las distingue es la pendiente: \azul{3} contra \naranja{2}.

$$\lim_{x\to 0}\frac{\azul{\sen(3x)}}{\naranja{2x}} = \lim_{x\to 0}\frac{\azul{3\cos(3x)}}{\naranja{2}} = \frac{\azul{3}}{\naranja{2}}$$

La segunda figura dibuja el cociente: tiene un «hueco» en $x = 0$, pero se acerca a $\verde{\frac{3}{2}}$ desde ambos lados. La tabla confirma que los valores se acercan a $1.5$.`,
      figures: [
        {
          figure: graph({
            x: [-1.2, 1.2],
            y: [-3, 3],
            fns: [
              { expr: 'sin(3x)', color: 'azul', label: r`\sen(3x)` },
              { expr: '2x', color: 'naranja', label: r`2x` },
            ],
            points: [{ x: 0, y: 0, color: 'rojo' }],
            alt: `Una onda seno azul con pendiente tres en el origen y una recta naranja con pendiente dos, cruzándose en el origen donde ambas valen cero.`,
          }),
          caption: r`En el origen ambas valen $0$ ($\frac{0}{0}$); sus pendientes son \azul{3} y \naranja{2}.`,
        },
        {
          figure: graph({
            x: [-3, 3],
            y: [-1, 3],
            fns: [{ expr: 'sin(3x)/(2x)', color: 'verde', label: r`\frac{\sen(3x)}{2x}` }],
            points: [{ x: 0, y: 1.5, color: 'verde', open: true, label: r`\frac{3}{2}` }],
            alt: `Curva verde del cociente seno de tres equis entre dos equis: una campana oscilante que se acerca al valor uno punto cinco al aproximarse a x igual a cero, donde tiene un punto hueco.`,
          }),
          caption: r`El cociente no está definido en $x = 0$, pero se acerca a \verde{$\frac{3}{2}$}: ese es el límite.`,
        },
        {
          figure: MAPEO_ESTATICO,
          caption: r`Al acercar $x$ a $0$, los valores del cociente se acercan a $1.5$.`,
        },
      ],
    },

    auditory: {
      script:
        'A veces un límite te deja con una duda. Al sustituir, el numerador se va a cero y el denominador también: cero entre cero. O los dos se van al infinito: infinito entre infinito. Esas formas no tienen valor por sí solas; hay que investigar más. ' +
        'La regla de L’Hôpital te da un atajo. Si el cociente tiene una de esas dos formas, puedes derivar el numerador por un lado y el denominador por el otro, y calcular el límite del nuevo cociente. Ojo: no es la regla del cociente. Se deriva cada parte por separado. ' +
        'Piensa en dos corredores que salen juntos desde el cero. Lo que importa no es dónde están, sino qué tan rápido va cada uno, y eso lo mide la derivada. ' +
        'Si el nuevo cociente vuelve a dar cero entre cero, repites la regla. Y antes de usarla, verifica siempre la forma: si el numerador no se va a cero ni a infinito, la regla no aplica y te daría una respuesta equivocada.',
      mnemonic: 'Cero entre cero o infinito entre infinito: deriva arriba, deriva abajo, y vuelve a mirar el límite.',
      selfTalk: '¿Por qué hay que comprobar la forma del límite antes de derivar? Explica con tus palabras qué pasaría si derivas un cociente que no es indeterminado.',
    },

    reading: {
      text: r`**Regla de L’Hôpital.** Sean $f$ y $g$ derivables cerca de $a$ (salvo quizá en $a$), con $g'(x) \neq 0$ cerca de $a$. Si

$$\lim_{x\to a} f(x) = 0 \ \text{ y } \ \lim_{x\to a} g(x) = 0 \qquad \text{o bien} \qquad \lim_{x\to a} f(x) = \pm\infty \ \text{ y } \ \lim_{x\to a} g(x) = \pm\infty,$$

entonces

$$\lim_{x\to a}\frac{f(x)}{g(x)} = \lim_{x\to a}\frac{f'(x)}{g'(x)},$$

siempre que el límite de la derecha exista o sea $\pm\infty$. Vale también para $x \to \pm\infty$ y para límites laterales.

**Procedimiento.**

1. Sustituye y comprueba que la forma es $\frac{0}{0}$ o $\frac{\infty}{\infty}$.
2. Deriva el numerador y el denominador **por separado**.
3. Calcula el límite del nuevo cociente. Si otra vez es indeterminado, repite desde el paso 2.

**Notas.**

- No es la regla del cociente: no se deriva $\frac{f}{g}$, sino $f$ y $g$ por separado.
- Si la forma no es indeterminada, la regla **no** aplica y puede dar un resultado falso.
- Si $\lim \frac{f'}{g'}$ no existe, no se concluye nada sobre $\lim \frac{f}{g}$.`,
      terms: [
        { term: 'Forma indeterminada', def: r`Límite que, al sustituir, da $\frac{0}{0}$ o $\frac{\infty}{\infty}$ (entre otras): su valor no se decide por la forma.` },
        { term: 'Regla de L’Hôpital', def: r`Igualdad $\lim \frac{f}{g} = \lim \frac{f'}{g'}$ válida en las formas $\frac{0}{0}$ y $\frac{\infty}{\infty}$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $a$ y $b$ para comparar $\sen(ax)$ (azul) con $bx$ (naranja) cerca del origen. Antes de cada cambio, **predice** el valor al que se acerca el cociente verde en $x = 0$ usando las pendientes. Comprueba con el punto hueco: ¿coincide con $\frac{a}{b}$? Prueba $a = b$ y luego $a = 2b$ (por ejemplo, $a = 4$, $b = 2$). ¿Qué relación notas siempre entre las pendientes y el límite?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 1, max: 4, step: 1, value: 3 },
          { name: 'b', label: 'b', min: 1, max: 4, step: 1, value: 2 },
        ],
        graph: graph({
          x: [-2, 2],
          y: [-4, 4],
          fns: [
            { expr: 'sin(a*x)', color: 'azul', label: r`\sen(ax)` },
            { expr: 'b*x', color: 'naranja', label: r`bx` },
            { expr: 'sin(a*x)/(b*x)', color: 'verde', label: r`\frac{\sen(ax)}{bx}` },
          ],
          points: [{ x: 0, y: 'a/b', color: 'verde', open: true }],
          alt: `Tres curvas: una onda seno azul, una recta naranja que pasa por el origen y el cociente verde entre ambas, con un punto hueco en el eje vertical a la altura a entre b.`,
        }),
        readouts: [
          { label: r`Pendiente de \azul{$\sen(ax)$} en $0$ ($=a$)`, expr: 'a', decimals: 0 },
          { label: r`Pendiente de \naranja{$bx$} ($=b$)`, expr: 'b', decimals: 0 },
          { label: r`Límite del cociente ($\frac{a}{b}$)`, expr: 'a/b', decimals: 2 },
        ],
        prompt: r`El punto hueco \verde{verde} está a la altura $\frac{a}{b}$: el límite es la razón de las pendientes en el origen.`,
      },
    },

    formulas: [
      r`\lim_{x\to a}\frac{f(x)}{g(x)} = \lim_{x\to a}\frac{f'(x)}{g'(x)} \quad \text{si la forma es } \frac{0}{0} \text{ o } \frac{\infty}{\infty}`,
      r`\frac{f}{g} \;\longrightarrow\; \frac{f'}{g'} \quad (\text{no } \left(\tfrac{f}{g}\right)')`,
    ],

    mistakes: [
      {
        wrong: r`$\lim_{x\to a}\frac{f(x)}{g(x)} = \lim_{x\to a}\left(\frac{f(x)}{g(x)}\right)'$ (derivar el cociente)`,
        right: r`$\lim_{x\to a}\frac{f(x)}{g(x)} = \lim_{x\to a}\frac{f'(x)}{g'(x)}$`,
        why: r`L’Hôpital **no** es la regla del cociente. Se deriva el numerador y el denominador por separado y se vuelve a formar el cociente.`,
      },
      {
        wrong: r`$\lim_{x\to 1}\frac{x^{2}+1}{x+1} = \lim_{x\to 1}\frac{2x}{1} = 2$`,
        right: r`$\lim_{x\to 1}\frac{x^{2}+1}{x+1} = \frac{2}{2} = 1$`,
        why: r`Al sustituir sale $\frac{2}{2}$, que no es indeterminado. L’Hôpital solo se usa con $\frac{0}{0}$ o $\frac{\infty}{\infty}$; si no, se obtiene un número falso. Verifica siempre la forma primero.`,
      },
      {
        wrong: r`$\lim_{x\to 0}\frac{1-\cos x}{x^{2}} = \lim_{x\to 0}\frac{\sen x}{2x}$ y «ya terminé: da $\frac{0}{0}$»`,
        right: r`$\lim_{x\to 0}\frac{\sen x}{2x} = \lim_{x\to 0}\frac{\cos x}{2} = \frac{1}{2}$`,
        why: r`Si después de derivar sigue saliendo una forma indeterminada, se aplica la regla otra vez. Se repite hasta que el cociente se pueda evaluar.`,
      },
    ],

    realWorld: r`Sirve para comparar qué tan rápido crecen funciones: un logaritmo, una potencia y una exponencial. Así se decide, por ejemplo, qué algoritmo escala mejor cuando los datos se hacen enormes.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'infinito-infinito':
        return buildMain(rng.pick(INF_POR_NIVEL[level])(rng, level), 'infinito-infinito', level);
      case 'varias-aplicaciones':
        return buildMain(rng.pick(VARIAS_POR_NIVEL[level])(rng, level), 'varias-aplicaciones', level);
      case 'reconocer-forma':
        return reconocer(rng, level);
      default:
        return buildMain(rng.pick(CERO_POR_NIVEL[level])(rng, level), 'cero-cero', level);
    }
  },
});

