/**
 * Derivadas parciales de primer orden y su interpretación como pendientes.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, space, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';

const VARIANTS = ['derivar', 'en-un-punto', 'pendiente', 'interpretar'] as const;
type Variant = (typeof VARIANTS)[number];
type V = 'x' | 'y' | 'z';

const POS: Record<string, [number, number]> = { x: [0.5, 2.5], y: [0.5, 2.5] };
const dTex = (v: V): string => r`\dfrac{\partial f}{\partial ${v}}`;
const fsub = (v: V): string => `f_{${v}}`;
/** Las otras variables, para la frase «trata como constante…». */
const others = (v: V, all: V[]): string => fmt.list(all.filter((u) => u !== v).map((u) => `$${u}$`));
/** Derivada de cada término, un renglón por término. */
const termByTerm = (v: V, pairs: [string, string][]): string =>
  r`\begin{aligned} ${pairs.map(([t, d]) => r`\tfrac{\partial}{\partial ${v}}\left(${t}\right) &= ${d}`).join(r` \\ `)} \end{aligned}`;

/* -------------------------------------------------------------------------- */
/*  Variante 1: derivar                                                        */
/* -------------------------------------------------------------------------- */

interface Deriv {
  fTex: string;
  fEx: string;
  result: string;
  resultTex: string;
  vars: V[];
  domain?: Record<string, [number, number]>;
  rule: string;
  work: string;
  ask: { prompt: string; expr: string };
  /** Variable respecto a la que se deriva, cuando la elige el propio generador de la función. */
  wrt?: V;
}

/** a·x^m·y^n con signos limpios, en LaTeX o en sintaxis del motor. */
const monoTex = (m: number, n: number): string => `${m === 0 ? '' : m === 1 ? 'x' : `x^{${m}}`}${n === 0 ? '' : n === 1 ? 'y' : `y^{${n}}`}`;
const monoEx = (m: number, n: number): string =>
  [m === 0 ? '' : m === 1 ? 'x' : `x^${m}`, n === 0 ? '' : n === 1 ? 'y' : `y^${n}`].filter(Boolean).join('*');

function polinomio(rng: Rng, v: V): Deriv {
  const a = rng.intNZ(-6, 6);
  const m = rng.int(2, 4);
  const n = rng.int(1, 3);
  const b = rng.intNZ(-6, 6);
  const p = rng.int(2, 3);
  const c = rng.intNZ(-7, 7);
  const bOnX = rng.bool();
  const terms: [number, number, number][] = [
    [a, m, n],
    [b, bOnX ? p : 0, bOnX ? 0 : p],
    [c, bOnX ? 0 : 1, bOnX ? 1 : 0],
  ];
  const derived = terms
    .map(([k, i, j]): [number, number, number] => (v === 'x' ? [k * i, i - 1, j] : [k * j, i, j - 1]))
    .filter(([k]) => k !== 0);
  const fTex = fmt.terms(terms.map(([k, i, j]) => [k, monoTex(i, j)]));
  const result = ex.terms(derived.map(([k, i, j]) => [k, monoEx(i, j)]));
  const resultTex = fmt.terms(derived.map(([k, i, j]) => [k, monoTex(i, j)]));
  return {
    fTex,
    fEx: ex.terms(terms.map(([k, i, j]) => [k, monoEx(i, j)])),
    result,
    resultTex,
    vars: ['x', 'y'],
    rule: r`Deriva término por término con la regla de la potencia en $${v}$; los términos sin $${v}$ son constantes y dan $0$.`,
    work: termByTerm(
      v,
      terms.map(([k, i, j]): [string, string] => {
        const [c, di, dj] = v === 'x' ? [k * i, i - 1, j] : [k * j, i, j - 1];
        return [fmt.terms([[k, monoTex(i, j)]]), c === 0 ? '0' : fmt.terms([[c, monoTex(di, dj)]])];
      }),
    ),
    ask: {
      prompt: r`¿Cuál es la derivada respecto a $${v}$ del primer término, $${fmt.terms([[a, monoTex(m, n)]])}$?`,
      expr: ex.terms([v === 'x' ? [a * m, monoEx(m - 1, n)] : [a * n, monoEx(m, n - 1)]]),
    },
  };
}

function compuesta(rng: Rng, v: V): Deriv {
  const kind = rng.pick(['exp', 'sen', 'potencia', 'log'] as const);
  const a = rng.int(2, 5);
  const b = rng.int(2, 5);
  if (kind === 'exp') {
    const k = rng.intNZ(-4, 4, [1]);
    const uTex = fmt.terms([[k, 'xy']]);
    const u = ex.terms([[k, 'x*y']]);
    const other = v === 'x' ? 'y' : 'x';
    const du = ex.terms([[k, other]]);
    return {
      fTex: r`e^{${uTex}}`,
      fEx: `e^(${u})`,
      result: ex.terms([[k, `${other}*e^(${u})`]]),
      resultTex: r`${fmt.coef(k, other)}\,e^{${uTex}}`,
      vars: ['x', 'y'],
      rule: r`Regla de la cadena: la derivada de $e^{u}$ es $e^{u}\,u_{${v}}$, con $u = ${uTex}$ y $${other}$ constante.`,
      work: r`${fsub(v)} = e^{${uTex}} \cdot \frac{\partial}{\partial ${v}}\left(${uTex}\right) = ${fmt.coef(k, other)}\,e^{${uTex}}`,
      ask: { prompt: r`¿Cuánto vale la derivada del exponente respecto a $${v}$?`, expr: du },
    };
  }
  if (kind === 'sen') {
    const uTex = fmt.terms([[a, 'x'], [b, 'y^{2}']]);
    const u = ex.terms([[a, 'x'], [b, 'y^2']]);
    const du = v === 'x' ? `${a}` : `${2 * b}y`;
    const duTex = v === 'x' ? `${a}` : `${2 * b}y`;
    const cosine = rng.bool();
    return {
      fTex: cosine ? r`\cos\left(${uTex}\right)` : r`\sen\left(${uTex}\right)`,
      fEx: cosine ? `cos(${u})` : `sin(${u})`,
      result: cosine ? `-${du}*sin(${u})` : `${du}*cos(${u})`,
      resultTex: cosine ? r`-${duTex}\,\sen\left(${uTex}\right)` : r`${duTex}\,\cos\left(${uTex}\right)`,
      vars: ['x', 'y'],
      rule: r`Regla de la cadena: deriva la función de afuera y multiplica por la derivada de lo de adentro respecto a $${v}$.`,
      work: cosine ? r`${fsub(v)} = -\sen\left(${uTex}\right) \cdot ${duTex}` : r`${fsub(v)} = \cos\left(${uTex}\right) \cdot ${duTex}`,
      ask: { prompt: r`¿Cuánto vale la derivada de $${uTex}$ respecto a $${v}$?`, expr: du },
    };
  }
  if (kind === 'potencia') {
    const n = rng.int(3, 5);
    const uTex = fmt.terms([[a, 'x^{2}'], [b, 'y']]);
    const u = ex.terms([[a, 'x^2'], [b, 'y']]);
    const du = v === 'x' ? `${2 * a}x` : `${b}`;
    const coef = v === 'x' ? 2 * a * n : b * n;
    const factor = v === 'x' ? 'x' : '';
    return {
      fTex: r`\left(${uTex}\right)^{${n}}`,
      fEx: `(${u})^${n}`,
      result: `${coef}${factor}*(${u})^${n - 1}`,
      resultTex: r`${coef}${factor}\left(${uTex}\right)^{${n - 1}}`,
      vars: ['x', 'y'],
      rule: r`Regla de la cadena con la potencia: $n\,u^{n-1}\,u_{${v}}$, con $u = ${uTex}$.`,
      work: r`${fsub(v)} = ${n}\left(${uTex}\right)^{${n - 1}} \cdot ${du}`,
      ask: { prompt: r`¿Cuánto vale $u_{${v}}$ si $u = ${uTex}$?`, expr: du },
    };
  }
  const uTex = fmt.terms([[a, 'x^{2}'], [b, 'y^{2}']]);
  const u = ex.terms([[a, 'x^2'], [b, 'y^2']]);
  const k = v === 'x' ? 2 * a : 2 * b;
  return {
    fTex: r`\ln\left(${uTex}\right)`,
    fEx: `ln(${u})`,
    result: `${k}${v}/(${u})`,
    resultTex: r`\dfrac{${k}${v}}{${uTex}}`,
    vars: ['x', 'y'],
    domain: POS,
    rule: r`Regla de la cadena: la derivada de $\ln u$ es $\dfrac{u_{${v}}}{u}$, con $u = ${uTex}$.`,
    work: r`${fsub(v)} = \frac{\frac{\partial}{\partial ${v}}\left(${uTex}\right)}{${uTex}}`,
    ask: { prompt: r`¿Cuánto vale la derivada de $${uTex}$ respecto a $${v}$?`, expr: `${k}${v}` },
  };
}

function reto(rng: Rng, v: V): Deriv {
  const kind = rng.pick(['cociente', 'producto', 'tres'] as const);
  if (kind === 'cociente') {
    const a = rng.int(1, 6);
    const b = rng.int(1, 6);
    const den = fmt.terms([[1, 'x'], [b, 'y']]);
    const denEx = ex.terms([[1, 'x'], [b, 'y']]);
    const numer = v === 'x' ? { k: a * b, s: 'y' } : { k: -a * b, s: 'x' };
    return {
      fTex: r`\dfrac{${fmt.coef(a, 'x')}}{${den}}`,
      fEx: `${a}x/(${denEx})`,
      result: `${ex.terms([[numer.k, numer.s]])}/(${denEx})^2`,
      resultTex: r`\dfrac{${fmt.terms([[numer.k, numer.s]])}}{\left(${den}\right)^{2}}`,
      vars: ['x', 'y'],
      domain: POS,
      rule: r`Regla del cociente, tratando ${others(v, ['x', 'y'])} como constante.`,
      work:
        v === 'x'
          ? r`f_{x} = \frac{${a}\left(${den}\right) - ${fmt.coef(a, 'x')} \cdot 1}{\left(${den}\right)^{2}}`
          : r`f_{y} = \frac{0 \cdot \left(${den}\right) - ${fmt.coef(a, 'x')} \cdot ${b}}{\left(${den}\right)^{2}}`,
      ask: { prompt: r`¿Cuál es la derivada del denominador respecto a $${v}$?`, expr: v === 'x' ? '1' : `${b}` },
    };
  }
  if (kind === 'producto') {
    const k = rng.int(2, 7);
    const expo = fmt.coef(k, 'xy');
    const e = `e^(${k}x*y)`;
    if (v === 'x') {
      return {
        fTex: r`x\,e^{${expo}}`,
        fEx: `x*${e}`,
        result: `(1 + ${k}x*y)*${e}`,
        resultTex: r`(1 + ${k}xy)\,e^{${expo}}`,
        vars: ['x', 'y'],
        rule: r`Regla del producto en $x$: hay $x$ en los dos factores ($y$ es constante).`,
        work: r`f_{x} = 1 \cdot e^{${expo}} + x \cdot ${fmt.coef(k, 'y')}\,e^{${expo}}`,
        ask: { prompt: r`¿Cuál es la derivada de $e^{${expo}}$ respecto a $x$?`, expr: `${k}y*${e}` },
      };
    }
    return {
      fTex: r`x\,e^{${expo}}`,
      fEx: `x*${e}`,
      result: `${k}x^2*${e}`,
      resultTex: r`${k}x^{2}\,e^{${expo}}`,
      vars: ['x', 'y'],
      rule: r`Al derivar en $y$, la $x$ de delante es una constante: solo se deriva la exponencial.`,
      work: r`f_{y} = x \cdot \left(${fmt.coef(k, 'x')}\,e^{${expo}}\right)`,
      ask: { prompt: r`¿Cuál es la derivada de $e^{${expo}}$ respecto a $y$?`, expr: `${k}x*${e}` },
    };
  }
  const vz = rng.pick(['x', 'y', 'z'] as const);
  const a = rng.intNZ(-5, 5);
  const e = [rng.int(1, 3), rng.int(2, 3), rng.int(1, 4)] as [number, number, number];
  const b = rng.intNZ(-5, 5);
  const names = ['x', 'y', 'z'] as const;
  const mTex = (ee: number[]): string => names.map((n, i) => (ee[i] === 0 ? '' : ee[i] === 1 ? n : `${n}^{${ee[i]}}`)).join('');
  const mEx = (ee: number[]): string => names.map((n, i) => (ee[i] === 0 ? '' : ee[i] === 1 ? n : `${n}^${ee[i]}`)).filter(Boolean).join('*');
  const second: number[] = [1, 0, 1];
  const terms: [number, number[]][] = [[a, [...e]], [b, second]];
  const idx = names.indexOf(vz);
  const derived = terms
    .map(([c, ee]): [number, number[]] => [c * ee[idx]!, ee.map((q, i) => (i === idx ? Math.max(q - 1, 0) : q))])
    .filter(([c]) => c !== 0);
  const resultTex = fmt.terms(derived.map(([c, ee]) => [c, mTex(ee)]));
  return {
    fTex: fmt.terms(terms.map(([c, ee]) => [c, mTex(ee)])),
    fEx: ex.terms(terms.map(([c, ee]) => [c, mEx(ee)])),
    result: ex.terms(derived.map(([c, ee]) => [c, mEx(ee)])),
    resultTex,
    vars: ['x', 'y', 'z'],
    wrt: vz,
    rule: r`Con tres variables se hace igual: deriva término por término respecto a $${vz}$; un término sin $${vz}$ da $0$.`,
    work: termByTerm(
      vz,
      terms.map(([c, ee]): [string, string] => {
        const k = c * ee[idx]!;
        return [fmt.terms([[c, mTex(ee)]]), k === 0 ? '0' : fmt.terms([[k, mTex(ee.map((q, i) => (i === idx ? q - 1 : q)))]])];
      }),
    ),
    ask: {
      prompt: r`¿Cuál es la derivada respecto a $${vz}$ del primer término, $${fmt.terms([[a, mTex([...e])]])}$?`,
      expr: ex.terms([[a * e[idx]!, mEx(e.map((q, i) => (i === idx ? q - 1 : q)))]]),
    },
  };
}

function derivar(rng: Rng, level: Level): Problem {
  let v: V = rng.pick(['x', 'y'] as const);
  let d: Deriv;
  if (level === 1) d = polinomio(rng, v);
  else if (level === 2) d = compuesta(rng, v);
  else {
    d = reto(rng, v);
    v = d.wrt ?? v;
  }
  const args = d.vars.join(', ');
  return {
    variant: 'derivar',
    statement: r`Sea $f(${args}) = ${d.fTex}$. Halla $${dTex(v)}$.`,
    answer: ans.expr(d.result, { vars: d.vars, ...(d.domain ? { domain: d.domain } : {}) }),
    oracle: { kind: 'partial', f: d.fEx, wrt: [v] },
    answerLatex: d.resultTex,
    seconds: level === 1 ? 50 : level === 2 ? 80 : 110,
    hints: [r`Deriva respecto a $${v}$ como en una variable, tratando ${others(v, d.vars)} como ${d.vars.length > 2 ? 'números fijos' : 'un número fijo'}.`],
    solution: [
      step(r`Para hallar $${dTex(v)}$, trata ${others(v, d.vars)} como constante${d.vars.length > 2 ? 's' : ''}.`),
      step(d.rule, d.work, { prompt: d.ask.prompt, answer: ans.expr(d.ask.expr, { vars: d.vars }) }),
      step(r`Resultado, ordenado.`, r`${dTex(v)} = ${d.resultTex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: parcial en un punto                                            */
/* -------------------------------------------------------------------------- */

function enUnPunto(rng: Rng, level: Level): Problem {
  const v: V = rng.pick(['x', 'y'] as const);
  const other = v === 'x' ? 'y' : 'x';
  let fTex = '';
  let fEx = '';
  let formula = '';
  let value = Frac.of(1);
  let p = 1;
  let q = 1;
  if (level === 1) {
    for (let i = 0; i < 50; i++) {
      const a = rng.intNZ(-4, 4);
      const b = rng.intNZ(-5, 5);
      const c = rng.intNZ(-5, 5);
      p = rng.intNZ(-3, 3);
      q = rng.intNZ(-3, 3);
      fTex = fmt.terms([[a, 'x^{2}y'], [b, 'y^{2}'], [c, 'x']]);
      fEx = ex.terms([[a, 'x^2*y'], [b, 'y^2'], [c, 'x']]);
      formula = v === 'x' ? fmt.terms([[2 * a, 'xy'], [c, '']]) : fmt.terms([[a, 'x^{2}'], [2 * b, 'y']]);
      value = Frac.of(v === 'x' ? 2 * a * p * q + c : a * p * p + 2 * b * q);
      if (!value.isZero()) break;
    }
  } else if (level === 2) {
    if (rng.bool()) {
      // e^(xy - pq): en el punto la exponencial vale 1
      p = rng.intNZ(-4, 4);
      q = rng.intNZ(-4, 4);
      const k = rng.int(1, 4);
      const pq = p * q;
      const expo = fmt.terms([[1, 'xy'], [-pq, '']]);
      const eEx = `e^(${ex.terms([[1, 'x*y'], [-pq, '']])})`;
      fTex = r`${fmt.coef(k, 'x')}\,e^{${expo}}`;
      fEx = `${k}x*${eEx}`;
      formula = v === 'x' ? r`${k === 1 ? '' : k}(1 + xy)\,e^{${expo}}` : r`${fmt.coef(k, 'x^{2}')}\,e^{${expo}}`;
      value = Frac.of(v === 'x' ? k * (1 + pq) : k * p * p);
    } else {
      for (let i = 0; i < 50; i++) {
        const a = rng.int(1, 4);
        const b = rng.int(1, 4);
        p = rng.intNZ(-4, 4);
        q = rng.intNZ(-4, 4);
        const inner = a * p * p + b * q * q;
        fTex = r`\ln\left(${fmt.terms([[a, 'x^{2}'], [b, 'y^{2}']])}\right)`;
        fEx = `ln(${ex.terms([[a, 'x^2'], [b, 'y^2']])})`;
        const k = v === 'x' ? 2 * a : 2 * b;
        formula = r`\dfrac{${k}${v}}{${fmt.terms([[a, 'x^{2}'], [b, 'y^{2}']])}}`;
        value = Frac.of(k * (v === 'x' ? p : q), inner);
        if (inner > 1) break;
      }
    }
  } else {
    if (rng.bool()) {
      const [a0, b0, c] = rng.pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [7, 24, 25], [9, 12, 15]] as const);
      const swap = rng.bool();
      p = (swap ? b0 : a0) * rng.sign();
      q = (swap ? a0 : b0) * rng.sign();
      const k = rng.int(1, 5);
      fTex = fmt.coef(k, r`\sqrt{x^{2} + y^{2}}`);
      fEx = `${k}sqrt(x^2 + y^2)`;
      formula = r`\dfrac{${fmt.coef(k, v)}}{\sqrt{x^{2} + y^{2}}}`;
      value = Frac.of(k * (v === 'x' ? p : q), c);
    } else {
      for (let i = 0; i < 80; i++) {
        const a = rng.int(1, 5);
        const b = rng.int(1, 4);
        p = rng.intNZ(-5, 5);
        q = rng.intNZ(-5, 5);
        const den = p + b * q;
        fTex = r`\dfrac{${fmt.coef(a, 'x')}}{${fmt.terms([[1, 'x'], [b, 'y']])}}`;
        fEx = `${a}x/(${ex.terms([[1, 'x'], [b, 'y']])})`;
        formula = v === 'x' ? r`\dfrac{${fmt.coef(a * b, 'y')}}{\left(${fmt.terms([[1, 'x'], [b, 'y']])}\right)^{2}}` : r`\dfrac{${fmt.coef(-a * b, 'x')}}{\left(${fmt.terms([[1, 'x'], [b, 'y']])}\right)^{2}}`;
        if (den !== 0) {
          value = Frac.of(v === 'x' ? a * b * q : -a * b * p, den * den);
          if (Math.abs(den) > 1) break;
        }
      }
    }
  }
  return {
    variant: 'en-un-punto',
    statement: r`Sea $f(x, y) = ${fTex}$. Calcula $${fsub(v)}${fmt.point(p, q)}$ y escribe el resultado como entero o fracción simplificada.`,
    answer: ans.frac(value),
    oracle: { kind: 'partial', f: fEx, wrt: [v], at: { x: p, y: q } },
    seconds: level === 1 ? 60 : level === 2 ? 90 : 110,
    hints: [r`Primero deriva respecto a $${v}$ (con $${other}$ constante) y solo después sustituye el punto.`],
    solution: [
      step(r`Deriva respecto a $${v}$ tratando $${other}$ como constante. No sustituyas todavía: si fijas $${v}$ antes de derivar, pierdes la función.`, r`${fsub(v)}(x, y) = ${formula}`),
      step(r`Ahora sustituye $x = ${p}$, $y = ${q}$. El resultado es la rapidez con que cambia $f$ si avanzas desde el punto en la dirección de $${v}$.`, r`${fsub(v)}${fmt.point(p, q)} = ${fmt.num(value)}`, {
        prompt: r`¿Cuánto vale $${fsub(v)}${fmt.point(p, q)}$?`,
        answer: ans.frac(value),
      }),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: la parcial como pendiente de una curva de la superficie        */
/* -------------------------------------------------------------------------- */

function pendiente(rng: Rng, level: Level): Problem {
  const v: V = rng.pick(['x', 'y'] as const);
  const other = v === 'x' ? 'y' : 'x';
  let fTex = '';
  let fEx = '';
  let formula = '';
  let value = Frac.of(1);
  let p = 1;
  let q = 1;
  let z = 1;
  let zBox: [number, number] = [0, 10];
  let half = 3;
  if (level === 1) {
    const C = rng.int(10, 20);
    const a = rng.int(1, 3);
    const b = rng.int(1, 3);
    p = rng.intNZ(-2, 2);
    q = rng.intNZ(-2, 2);
    const sgn = rng.sign();
    fTex = fmt.terms([[C, ''], [-a, 'x^{2}'], [-b, 'y^{2}']]);
    fEx = ex.terms([[C, ''], [-a, 'x^2'], [-b, 'y^2']]);
    if (sgn < 0) {
      fTex = fmt.terms([[a, 'x^{2}'], [b, 'y^{2}'], [C, '']]);
      fEx = ex.terms([[a, 'x^2'], [b, 'y^2'], [C, '']]);
    }
    const s = sgn < 0 ? 1 : -1;
    formula = fmt.coef(2 * s * (v === 'x' ? a : b), v);
    value = Frac.of(2 * s * (v === 'x' ? a * p : b * q));
    z = C + s * (a * p * p + b * q * q);
    zBox = s < 0 ? [C - 9 * (a + b), C + 2] : [0, C + 9 * (a + b) + 2];
  } else if (level === 2) {
    for (let i = 0; i < 50; i++) {
      const a = rng.intNZ(-3, 3);
      const b = rng.intNZ(-4, 4);
      const c = rng.intNZ(-3, 3);
      p = rng.intNZ(-2, 2);
      q = rng.intNZ(-2, 2);
      fTex = fmt.terms([[a, 'x^{2}'], [b, 'xy'], [c, 'y^{2}']]);
      fEx = ex.terms([[a, 'x^2'], [b, 'x*y'], [c, 'y^2']]);
      formula = v === 'x' ? fmt.terms([[2 * a, 'x'], [b, 'y']]) : fmt.terms([[b, 'x'], [2 * c, 'y']]);
      value = Frac.of(v === 'x' ? 2 * a * p + b * q : b * p + 2 * c * q);
      z = a * p * p + b * p * q + c * q * q;
      const top = 9 * (Math.abs(a) + Math.abs(b) + Math.abs(c));
      zBox = [-top, top];
      if (!value.isZero()) break;
    }
  } else {
    const [a, b, h, R2] = rng.pick([
      [1, 2, 2, 9], [2, 3, 6, 49], [4, 4, 7, 81], [2, 6, 9, 121], [3, 4, 12, 169], [1, 4, 8, 81],
    ] as const);
    const swap = rng.bool();
    p = (swap ? b : a) * rng.sign();
    q = (swap ? a : b) * rng.sign();
    fTex = r`\sqrt{${R2} - x^{2} - y^{2}}`;
    fEx = `sqrt(${R2} - x^2 - y^2)`;
    formula = r`\dfrac{-${v}}{\sqrt{${R2} - x^{2} - y^{2}}}`;
    z = h;
    value = Frac.of(-(v === 'x' ? p : q), h);
    half = Math.sqrt(R2);
    zBox = [0, Math.sqrt(R2) + 1];
  }
  const planeValue = v === 'x' ? q : p;
  const along = v === 'x' ? { x: 't', y: `${q}` } : { x: `${p}`, y: 't' };
  // Sustitución simultánea: las fórmulas de arriba no tienen funciones cuyo nombre lleve x o y.
  const zAlong = fEx.replace(/[xy]/g, (name) => `(${name === 'x' ? along.x : along.y})`);
  const figure = space({
    x: [-half, half],
    y: [-half, half],
    z: zBox,
    surfaces: [{ expr: fEx, color: 'azul' }],
    curves: [{ x: along.x, y: along.y, z: zAlong, t: [-half, half], color: 'rojo' }],
    points: [{ at: [p, q, z], label: r`P`, color: 'naranja' }],
    alt: `Superficie z igual a f con una curva roja que resulta de cortarla con el plano ${other} igual a ${planeValue}, y el punto P marcado sobre la curva.`,
  });
  return {
    variant: 'pendiente',
    statement: r`El plano $${other} = ${planeValue}$ corta la superficie $z = ${fTex}$ en una curva. Halla la pendiente de la recta tangente a esa curva en el punto $(${p}, ${q}, ${z})$. Escribe el resultado como entero o fracción simplificada.`,
    figure,
    answer: ans.frac(value),
    oracle: { kind: 'partial', f: fEx, wrt: [v], at: { x: p, y: q } },
    seconds: level === 3 ? 120 : 80,
    hints: [r`Sobre ese plano $${other}$ no cambia, así que la curva solo depende de $${v}$. La pendiente de su tangente es una derivada parcial.`],
    solution: [
      step(r`En el plano $${other} = ${planeValue}$ la única variable es $${v}$, por lo que la pendiente es la parcial $${fsub(v)}$ en el punto.`, r`m = ${fsub(v)}${fmt.point(p, q)}`),
      step(r`Deriva respecto a $${v}$ con $${other}$ constante.`, r`${fsub(v)}(x, y) = ${formula}`),
      step(r`Evalúa en $${fmt.point(p, q)}$.`, r`m = ${fmt.num(value)}`, { prompt: r`¿Cuánto vale la pendiente?`, answer: ans.frac(value) }),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: interpretar                                                    */
/* -------------------------------------------------------------------------- */

interface Context {
  f: string;
  intro: string;
  quantity: string;
  unit: string;
  per: string;
  xName: string;
  yName: string;
}

const CONTEXTS: Context[] = [
  { f: 'T', intro: r`$T(x, y)$ es la temperatura (en °C) en el punto $(x, y)$ de una placa, con $x$ e $y$ en centímetros`, quantity: 'la temperatura', unit: '°C', per: 'centímetro', xName: r`donde crece $x$`, yName: r`donde crece $y$` },
  { f: 'h', intro: r`$h(x, y)$ es la altitud (en metros) de un terreno, con $x$ hacia el este e $y$ hacia el norte, en kilómetros`, quantity: 'la altitud', unit: 'metros', per: 'kilómetro', xName: 'el este', yName: 'el norte' },
  { f: 'P', intro: r`$P(x, y)$ es la presión (en hPa) en un punto de un mapa, con $x$ e $y$ en kilómetros`, quantity: 'la presión', unit: 'hPa', per: 'kilómetro', xName: r`donde crece $x$`, yName: r`donde crece $y$` },
];

const change = (c: Context, n: number): string => `${c.quantity} ${n > 0 ? 'aumenta' : 'disminuye'} aproximadamente ${Math.abs(n)} ${c.unit} por ${c.per}`;
const moving = (c: Context, v: V, n: number): string => {
  const name = v === 'x' ? c.xName : c.yName;
  const fixed = v === 'x' ? 'y' : 'x';
  return `Al avanzar desde el punto hacia ${name}, sin cambiar $${fixed}$, ${change(c, n)}.`;
};

function significado(rng: Rng): Problem {
  const c = rng.pick(CONTEXTS);
  const v: V = rng.pick(['x', 'y'] as const);
  const o: V = v === 'x' ? 'y' : 'x';
  const p = rng.int(1, 6);
  const q = rng.int(1, 6);
  const n = rng.intNZ(-9, 9, [1, -1]);
  const correct = moving(c, v, n);
  const options = [
    correct,
    moving(c, v, -n),
    moving(c, o, n),
    `En el punto, ${c.quantity} vale ${n} ${c.unit}.`,
  ];
  return {
    variant: 'interpretar',
    statement: r`${c.intro}. Si $${c.f}_{${v}}(${p}, ${q}) = ${n}$, ¿qué significa?`,
    answer: ans.choice(options, 0),
    seconds: 45,
    hints: [r`La parcial respecto a $${v}$ es la razón de cambio cuando solo se mueve $${v}$. Fíjate en su signo.`],
    solution: [
      step(r`Una derivada parcial mide cómo cambia la función cuando solo cambia una variable: aquí $${v}$, con $${o}$ fija.`),
      step(r`El signo de $${n}$ es ${n > 0 ? 'positivo' : 'negativo'}: la función ${n > 0 ? 'crece' : 'decrece'} al avanzar. El tamaño, $${Math.abs(n)}$, es cuánto por cada ${c.per}.`),
      step(correct),
    ],
  };
}

function calculaEInterpreta(rng: Rng): Problem {
  const c = rng.pick(CONTEXTS);
  const v: V = rng.pick(['x', 'y'] as const);
  const o: V = v === 'x' ? 'y' : 'x';
  let a = 1, b = 2, d = 1, p = 1, q = 1, fx = 3, fy = 5, val = 104, base = 100;
  for (let i = 0; i < 80; i++) {
    a = rng.intNZ(-3, 3);
    b = rng.intNZ(-3, 3);
    d = rng.intNZ(-3, 3);
    p = rng.int(1, 3);
    q = rng.int(1, 3);
    base = c.unit === 'hPa' ? rng.pick([990, 1000, 1010]) : rng.pick([60, 80, 100]);
    fx = 2 * a * p + d * q;
    fy = 2 * b * q + d * p;
    val = base + a * p * p + b * q * q + d * p * q;
    if (Math.abs(fx) > 1 && Math.abs(fy) > 1 && Math.abs(fx) !== Math.abs(fy)) break;
  }
  const fTex = fmt.terms([[base, ''], [a, 'x^{2}'], [b, 'y^{2}'], [d, 'xy']]);
  const mine = v === 'x' ? fx : fy;
  const theirs = v === 'x' ? fy : fx;
  const formula = v === 'x' ? fmt.terms([[2 * a, 'x'], [d, 'y']]) : fmt.terms([[d, 'x'], [2 * b, 'y']]);
  const correct = moving(c, v, mine);
  const options = [correct, moving(c, v, -mine), moving(c, v, theirs), `En el punto, ${c.quantity} cambia ${val} ${c.unit} por ${c.per}.`];
  return {
    variant: 'interpretar',
    statement: r`${c.intro}, y $${c.f}(x, y) = ${fTex}$. ¿Cuál afirmación describe lo que pasa en $(${p}, ${q})$ al avanzar solo en la dirección de $${v}$?`,
    answer: ans.choice(options, 0),
    seconds: 80,
    hints: [r`Calcula $${c.f}_{${v}}$ y evalúala en $(${p}, ${q})$. Su signo te dice si sube o baja.`],
    solution: [
      step(r`Deriva respecto a $${v}$ con $${o}$ constante.`, r`${c.f}_{${v}} = ${formula}`),
      step(r`Evalúa en el punto.`, r`${c.f}_{${v}}(${p}, ${q}) = ${mine}`, { prompt: r`¿Cuánto vale $${c.f}_{${v}}(${p}, ${q})$?`, answer: ans.num(mine) }),
      step(correct),
    ],
  };
}

interface Field {
  expr: string;
  levels: number[];
  alt: string;
  points: [number, number][];
  signs: (p: number, q: number) => [number, number];
}

const FIELDS: Field[] = [
  { expr: 'x^2 + y^2', levels: [1, 4, 9], alt: 'Circunferencias concéntricas centradas en el origen: la de nivel 1 tiene radio 1, la de nivel 4 radio 2 y la de nivel 9 radio 3.', points: [[1, 1], [-1, 1], [-1, -1], [1, -1], [2, 1], [-2, -1]], signs: (p, q) => [p, q] },
  { expr: '-x^2 - y^2', levels: [-9, -4, -1], alt: 'Circunferencias concéntricas centradas en el origen: la de nivel -1 tiene radio 1, la de nivel -4 radio 2 y la de nivel -9 radio 3.', points: [[1, 1], [-1, 1], [-1, -1], [1, -1], [2, -1], [-1, 2]], signs: (p, q) => [-p, -q] },
  { expr: 'x*y', levels: [-4, -1, 1, 4], alt: 'Hipérbolas con los ejes como asíntotas: el nivel 1 pasa por (1, 1) y por (-1, -1); el nivel -1 pasa por (-1, 1) y por (1, -1).', points: [[1, 1], [-1, 1], [-1, -1], [1, -1], [2, 2], [-2, 2]], signs: (p, q) => [q, p] },
  { expr: 'x + 2y', levels: [-4, -2, 0, 2, 4], alt: 'Rectas paralelas: la de nivel 0 pasa por el origen, la de nivel 2 por (2, 0) y (0, 1), y la de nivel -2 por (-2, 0) y (0, -1).', points: [[1, 1], [-2, 1], [2, -1], [0, 0]], signs: () => [1, 1] },
  { expr: 'x - 2y', levels: [-4, -2, 0, 2, 4], alt: 'Rectas paralelas: la de nivel 0 pasa por el origen, la de nivel 2 por (2, 0) y (0, -1), y la de nivel -2 por (-2, 0) y (0, 1).', points: [[1, 1], [-2, 1], [2, -1], [0, 0]], signs: () => [1, -1] },
  { expr: '-x + y/2', levels: [-2, -1, 0, 1, 2], alt: 'Rectas paralelas: la de nivel 0 pasa por el origen, la de nivel 1 por (-1, 0) y (0, 2), y la de nivel -1 por (1, 0) y (0, -2).', points: [[1, 1], [-1, 1], [1, -1], [0, 0]], signs: () => [-1, 1] },
  { expr: '-x - y', levels: [-4, -2, 0, 2, 4], alt: 'Rectas paralelas: la de nivel 0 pasa por el origen, la de nivel 2 por (-2, 0) y (0, -2), y la de nivel -2 por (2, 0) y (0, 2).', points: [[1, 1], [-1, 1], [1, -1], [0, 0]], signs: () => [-1, -1] },
];

const SIGN_TEXT: [number, number][] = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const signOption = ([sx, sy]: [number, number]): string => r`$f_{x} ${sx > 0 ? '>' : '<'} 0$ y $f_{y} ${sy > 0 ? '>' : '<'} 0$`;

function signosMapa(rng: Rng): Problem {
  const f = rng.pick(FIELDS);
  const [p, q] = rng.pick(f.points);
  const [a, b] = f.signs(p, q);
  const sx = Math.sign(a);
  const sy = Math.sign(b);
  const correct = SIGN_TEXT.findIndex(([u, w]) => u === sx && w === sy);
  return {
    variant: 'interpretar',
    statement: r`El mapa de contorno muestra curvas de nivel de $f$ con sus valores. ¿Qué signos tienen las derivadas parciales en el punto $P${fmt.point(p, q)}$?`,
    figure: graph({
      x: [-4.5, 4.5],
      y: [-3.5, 3.5],
      equalAspect: true,
      contours: { expr: f.expr, levels: f.levels, color: 'azul' },
      points: [{ x: p, y: q, label: r`P`, color: 'rojo' }],
      alt: `${f.alt} El punto P está en ${fmt.point(p, q)}.`,
    }),
    answer: ans.choice(SIGN_TEXT.map(signOption), correct, { fixedOrder: true }),
    seconds: 60,
    hints: [r`Desde $P$ camina hacia la derecha: ¿pasas a niveles mayores o menores? Luego camina hacia arriba.`],
    solution: [
      step(r`Para el signo de $f_{x}$, avanza desde $P$ hacia la derecha (con $y$ fija) y observa los niveles: ${sx > 0 ? 'aumentan' : 'disminuyen'}.`, r`f_{x}(P) ${sx > 0 ? '>' : '<'} 0`),
      step(r`Para $f_{y}$, avanza hacia arriba (con $x$ fija): los niveles ${sy > 0 ? 'aumentan' : 'disminuyen'}.`, r`f_{y}(P) ${sy > 0 ? '>' : '<'} 0`),
      step(r`Por tanto: ${signOption([sx, sy])}.`),
    ],
  };
}

function interpretar(rng: Rng, level: Level): Problem {
  if (level === 1) return significado(rng);
  if (level === 2) return calculaEInterpreta(rng);
  return signosMapa(rng);
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'derivadas-parciales/parciales',

  lesson: {
    intro: r`Una **derivada parcial** mide cómo cambia una función de varias variables cuando **solo una** de ellas cambia y las demás se quedan fijas. Se calcula derivando como en una variable, tratando las otras como números. Geométricamente es la **pendiente** de la superficie $z = f(x, y)$ en la dirección de un eje.`,

    visual: {
      text: r`Toma $f(x, y) = 9 - x^{2} - y^{2}$ y corta la superficie con el plano $y = 1$. Queda la curva \rojo{roja} $z = 8 - x^{2}$, en la que solo cambia $x$. Su pendiente en $x = 1$ es la parcial $\rojo{f_{x}(1, 1) = -2}$.

Si en cambio cortas con el plano $x = 1$, obtienes la curva \verde{verde} $z = 8 - y^{2}$, y su pendiente en $y = 1$ es $\verde{f_{y}(1, 1) = -2}$. En la segunda figura se ve el corte rojo de frente, con su recta tangente \naranja{naranja}.`,
      figures: [
        {
          figure: space({
            x: [-3, 3],
            y: [-3, 3],
            z: [0, 10],
            surfaces: [{ expr: '9 - x^2 - y^2', color: 'azul' }],
            curves: [
              { x: 't', y: '1', z: '8 - t^2', t: [-2.8, 2.8], color: 'rojo' },
              { x: '1', y: 't', z: '8 - t^2', t: [-2.8, 2.8], color: 'verde' },
            ],
            points: [{ at: [1, 1, 7], label: r`P`, color: 'naranja' }],
            alt: 'Cúpula en forma de paraboloide con dos curvas que se cruzan en el punto P: una roja en la dirección de x y una verde en la dirección de y.',
          }),
          caption: r`Las dos curvas que pasan por $P(1, 1, 7)$: una con $y$ fija y otra con $x$ fija.`,
        },
        {
          figure: graph({
            x: [-4, 4],
            y: [-1, 11],
            fns: [
              { expr: '8 - x^2', color: 'rojo', label: r`z = f(x, 1)` },
              { expr: '7 - 2(x - 1)', color: 'naranja' },
            ],
            points: [{ x: 1, y: 7, color: 'naranja' }],
            xLabel: r`x`,
            yLabel: r`z`,
            alt: 'Parábola roja que abre hacia abajo con su recta tangente naranja en el punto de abscisa uno, que baja con pendiente menos dos.',
          }),
          caption: r`La tangente \naranja{naranja} tiene pendiente $-2 = f_{x}(1, 1)$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que estás sobre una colina y quieres saber qué tan empinada es. La respuesta depende de hacia dónde caminas. ' +
        'La derivada parcial respecto a equis te dice la pendiente si caminas solo en la dirección de equis, sin cambiar tu posición en ye. La parcial respecto a ye es lo mismo, pero caminando en la dirección de ye. ' +
        'Para calcularla no necesitas reglas nuevas: derivas como siempre y finges que las otras variables son números. Si derivas respecto a equis, la ye es como un cinco: si multiplica, se queda multiplicando; si está sola, su derivada es cero. ' +
        'Por ejemplo, la parcial de equis por ye al cuadrado respecto a equis es ye al cuadrado, y respecto a ye es dos equis ye. ' +
        'Y si te piden el valor en un punto, primero deriva y después sustituye. Nunca al revés. Positiva significa subida y negativa, bajada.',
      mnemonic: 'Una se mueve, las demás se congelan.',
      selfTalk: '¿Qué significa que la parcial respecto a equis sea positiva y la parcial respecto a ye sea negativa en el mismo punto?',
    },

    reading: {
      text: r`**Definición.** La derivada parcial de $f$ respecto a $x$ en $(a, b)$ es

$$f_{x}(a, b) = \lim_{h \to 0} \frac{f(a + h, b) - f(a, b)}{h},$$

si el límite existe; para $f_{y}(a, b)$ se incrementa la segunda variable. Otras notaciones: $\dfrac{\partial f}{\partial x}$ y $\dfrac{\partial z}{\partial x}$.

**Procedimiento.**

1. Identifica la variable respecto a la que derivas.
2. Trata las demás variables como constantes.
3. Aplica las reglas de derivación de una variable (suma, producto, cociente, cadena).
4. Si piden un valor, sustituye el punto **al final**.

**Notas.**

- $f_{x}(a, b)$ es la pendiente de la tangente a la curva $z = f(x, b)$ en $x = a$; $f_{y}(a, b)$, la de $z = f(a, y)$ en $y = b$.
- Como razón de cambio, sus unidades son unidades de $f$ por unidad de la variable.
- Con tres variables hay tres parciales, calculadas de la misma manera.`,
      terms: [
        { term: 'Derivada parcial', def: r`Derivada respecto a una variable manteniendo las demás constantes.` },
        { term: 'Traza', def: r`Curva que resulta de cortar una superficie con un plano, por ejemplo $y = b$.` },
      ],
    },

    kinesthetic: {
      activity: r`La curva es el corte de $f(x, y) = 9 - x^{2} - y^{2}$ con el plano $y = b$, y la recta \naranja{naranja} es su tangente en $x = a$. **Predice** antes de mover: ¿qué signo tendrá $f_{x}$ si $a < 0$? Comprueba con las lecturas. Luego mueve $b$: ¿cambia la pendiente de la tangente? Explica por qué, mirando la fórmula de $f_{x}$, y decide para qué punto se anulan las dos parciales a la vez.`,
      explore: {
        params: [
          { name: 'a', min: -2, max: 2, step: 0.25, value: 1 },
          { name: 'b', min: -2, max: 2, step: 0.25, value: 1 },
        ],
        graph: graph({
          x: [-4, 4],
          y: [-4, 14],
          fns: [
            { expr: '9 - x^2 - b^2', color: 'rojo' },
            { expr: '9 - a^2 - b^2 - 2a*(x - a)', color: 'naranja' },
          ],
          points: [{ x: 'a', y: '9 - a^2 - b^2', color: 'naranja' }],
          xLabel: r`x`,
          yLabel: r`z`,
          alt: 'Parábola roja que abre hacia abajo, cuya altura depende de b, con su recta tangente en el punto de abscisa a.',
        }),
        readouts: [
          { label: r`$f_{x}(a, b) = -2a$`, expr: '-2a', decimals: 2 },
          { label: r`$f_{y}(a, b) = -2b$`, expr: '-2b', decimals: 2 },
          { label: r`Altura $f(a, b)$`, expr: '9 - a^2 - b^2', decimals: 3 },
        ],
        prompt: r`Encuentra $a$ para que la tangente quede horizontal.`,
      },
    },

    formulas: [
      r`f_{x}(a, b) = \lim_{h \to 0} \dfrac{f(a + h, b) - f(a, b)}{h}`,
      r`f_{y}(a, b) = \lim_{h \to 0} \dfrac{f(a, b + h) - f(a, b)}{h}`,
    ],

    mistakes: [
      {
        wrong: r`$\dfrac{\partial}{\partial x}\left(x^{2}y^{3}\right) = 2x \cdot 3y^{2}$`,
        right: r`$\dfrac{\partial}{\partial x}\left(x^{2}y^{3}\right) = 2xy^{3}$`,
        why: r`Al derivar en $x$, $y^{3}$ es una constante que solo multiplica; no se deriva.`,
      },
      {
        wrong: r`Para $f_{x}(1, 2)$: sustituir primero $x = 1$, $y = 2$ y derivar el número, que da $0$`,
        right: r`Derivar primero respecto a $x$ y después sustituir el punto.`,
        why: r`La derivada se toma de la función, no de su valor en un punto.`,
      },
      {
        wrong: r`$\dfrac{\partial}{\partial x}\left(e^{xy}\right) = e^{xy}$`,
        right: r`$\dfrac{\partial}{\partial x}\left(e^{xy}\right) = y\,e^{xy}$`,
        why: r`Falta la derivada de lo de adentro, $xy$, que respecto a $x$ es $y$.`,
      },
    ],

    realWorld: r`En economía, la parcial de la producción respecto al trabajo dice cuánto produce una hora más manteniendo fijo el capital; en meteorología, cuánto cambia la temperatura al avanzar un kilómetro hacia el norte.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'en-un-punto':
        return enUnPunto(rng, level);
      case 'pendiente':
        return pendiente(rng, level);
      case 'interpretar':
        return interpretar(rng, level);
      default:
        return derivar(rng, level);
    }
  },
});
