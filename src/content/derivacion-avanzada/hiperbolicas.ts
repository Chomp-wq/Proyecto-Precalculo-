/**
 * Funciones hiperbólicas: definición con e^x, valores exactos en ln k, identidades y derivadas.
 * (Sin funciones hiperbólicas inversas ni sech/csch/coth como objeto de estudio.)
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';

const VARIANTS = ['valor-ln', 'identidades', 'derivar', 'derivada-en-punto'] as const;
type Variant = (typeof VARIANTS)[number];

/** Valores hiperbólicos de x con e^x = t. */
function hv(t: Frac): { s: Frac; c: Frac; th: Frac } {
  const inv = Frac.ONE.div(t);
  const s = t.sub(inv).div(2);
  const c = t.add(inv).div(2);
  return { s, c, th: s.div(c) };
}

const HF = {
  senh: { tex: r`\senh`, ex: 'sinh', def: r`\frac{e^{x} - e^{-x}}{2}` },
  cosh: { tex: r`\cosh`, ex: 'cosh', def: r`\frac{e^{x} + e^{-x}}{2}` },
  tanh: { tex: r`\tanh`, ex: 'tanh', def: r`\frac{e^{x} - e^{-x}}{e^{x} + e^{-x}}` },
} as const;
type HName = keyof typeof HF;

/* -------------------------------------------------------------------------- */
/*  Variante 1: valor exacto en ± m·ln k                                       */
/* -------------------------------------------------------------------------- */

function valorLn(rng: Rng, level: Level): Problem {
  const name: HName = rng.pick(level === 1 ? (['senh', 'cosh'] as HName[]) : (['senh', 'cosh', 'tanh'] as HName[]));
  const k = level === 1 ? rng.int(2, 4) : rng.int(2, 5);
  const m = level === 3 ? rng.pick([2, -2, 2, 3]) : level === 2 ? rng.pick([1, -1]) : 1;
  const kk = Math.abs(m) === 3 ? 2 : k;
  const t = Frac.of(kk).pow(m);
  const v = hv(t);
  const value = name === 'senh' ? v.s : name === 'cosh' ? v.c : v.th;
  const argTex = `${m === 1 ? '' : m === -1 ? '-' : m}\\ln ${kk}`;
  const argEx = `${m === 1 ? '' : m === -1 ? '-' : `${m}*`}ln(${kk})`;
  const h = HF[name];
  const eNeg = Frac.ONE.div(t);
  const numTex = fmt.num(t);
  const eNegTex = fmt.num(eNeg);
  const sub =
    name === 'senh'
      ? r`\senh x = \frac{${numTex} - ${fmt.paren(eNeg)}}{2}`
      : name === 'cosh'
        ? r`\cosh x = \frac{${numTex} + ${fmt.paren(eNeg)}}{2}`
        : r`\tanh x = \frac{${numTex} - ${fmt.paren(eNeg)}}{${numTex} + ${fmt.paren(eNeg)}}`;
  return {
    variant: 'valor-ln',
    statement: r`Calcula el valor exacto de $${h.tex}\left(${argTex}\right)$ usando la definición con exponenciales. Escribe tu respuesta como entero o como fracción simplificada.`,
    answer: ans.frac(value),
    oracle: { kind: 'value', expr: `${h.ex}(${argEx})` },
    seconds: level === 1 ? 60 : level === 2 ? 80 : 110,
    hints: [
      r`Escribe la definición con $e^{x}$ y $e^{-x}$ y usa que $e^{\ln a} = a$.`,
      m === 1 || m === -1
        ? r`Con $x = ${argTex}$: $e^{x}$ es un número sencillo y $e^{-x}$ es su recíproco.`
        : r`Con $x = ${argTex}$: $e^{x} = e^{${m}\ln ${kk}} = \left(e^{\ln ${kk}}\right)^{${m}}$.`,
    ],
    solution: [
      step(`Escribe la definición ${name === 'senh' ? 'del seno hiperbólico' : name === 'cosh' ? 'del coseno hiperbólico' : 'de la tangente hiperbólica'}.`, r`${h.tex}\,x = ${h.def}`),
      step(
        r`Calcula $e^{x}$ para $x = ${argTex}$ con $e^{\ln a} = a$${Math.abs(m) === 1 ? '' : r` y $e^{m\ln a} = a^{m}$`}.`,
        r`e^{x} = ${numTex}, \qquad e^{-x} = ${eNegTex}`,
        { prompt: r`¿Cuánto vale $e^{x}$ cuando $x = ${argTex}$?`, answer: ans.frac(t) },
      ),
      step(r`Sustituye en la definición.`, sub),
      step(r`Simplifica.`, r`${h.tex}\left(${argTex}\right) = ${fmt.num(value)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: identidades                                                    */
/* -------------------------------------------------------------------------- */

function identidades(rng: Rng, level: Level): Problem {
  const kind = rng.pick(level === 1 ? ['s->c', 'suma->resta'] : level === 2 ? ['s->c', 'c->s', 't->c', 'suma->resta', 'suma->x'] : ['t->s', 'suma->s', 'c->s', 't->c', 'suma->x']);
  const tt = rng.pick([2, 3, 4, 5]);
  const t = Frac.of(tt);
  const neg = rng.bool();
  const v = hv(neg ? Frac.ONE.div(t) : t);
  if (kind === 's->c') {
    return {
      variant: 'identidades',
      statement: r`Si $\senh x = ${fmt.num(v.s)}$, calcula $\cosh x$. Escribe tu respuesta como entero o como fracción simplificada.`,
      answer: ans.frac(v.c),
      oracle: { kind: 'value', expr: `cosh(asinh(${v.s.toExpr()}))` },
      seconds: 70,
      hints: [r`Usa la identidad $\cosh^{2}x - \senh^{2}x = 1$ para despejar $\cosh^{2}x$.`, r`Al sacar la raíz, recuerda que $\cosh x = \frac{e^{x} + e^{-x}}{2}$ es siempre positivo.`],
      solution: [
        step(r`Usa la identidad fundamental y despeja $\cosh^{2}x$.`, r`\cosh^{2}x = 1 + \senh^{2}x`),
        step(r`Sustituye $\senh x = ${fmt.num(v.s)}$.`, r`\cosh^{2}x = 1 + \left(${fmt.num(v.s)}\right)^{2} = ${fmt.num(v.c.mul(v.c))}`, {
          prompt: r`¿Cuánto vale $\cosh^{2}x$?`,
          answer: ans.frac(v.c.mul(v.c)),
        }),
        step(r`Saca la raíz. Como $\cosh x > 0$ siempre, solo vale la raíz positiva.`, r`\cosh x = ${fmt.num(v.c)}`),
      ],
    };
  }
  if (kind === 'c->s') {
    const sg = rng.bool() ? 1 : -1;
    const sv = hv(sg > 0 ? t : Frac.ONE.div(t));
    return {
      variant: 'identidades',
      statement: r`Si $\cosh x = ${fmt.num(sv.c)}$ y $x ${sg > 0 ? '>' : '<'} 0$, calcula $\senh x$. Escribe tu respuesta como entero o como fracción simplificada.`,
      answer: ans.frac(sv.s),
      oracle: { kind: 'value', expr: `sinh(${sg > 0 ? '' : '-'}acosh(${sv.c.toExpr()}))` },
      seconds: 80,
      hints: [r`Despeja $\senh^{2}x$ con $\cosh^{2}x - \senh^{2}x = 1$.`, r`El signo de $\senh x$ es el de $x$: $\senh x > 0$ si $x > 0$ y $\senh x < 0$ si $x < 0$.`],
      solution: [
        step(r`Despeja $\senh^{2}x$ de la identidad $\cosh^{2}x - \senh^{2}x = 1$.`, r`\senh^{2}x = \cosh^{2}x - 1`),
        step(r`Sustituye $\cosh x = ${fmt.num(sv.c)}$.`, r`\senh^{2}x = \left(${fmt.num(sv.c)}\right)^{2} - 1 = ${fmt.num(sv.s.mul(sv.s))}`, { prompt: r`¿Cuánto vale $\senh^{2}x$?`, answer: ans.frac(sv.s.mul(sv.s)) }),
        step(
          r`Hay dos raíces, pero $\senh$ es creciente y vale $0$ en $x = 0$: tiene el signo de $x$. Como $x ${sg > 0 ? '>' : '<'} 0$, se toma la raíz ${sg > 0 ? 'positiva' : 'negativa'}.`,
          r`\senh x = ${fmt.num(sv.s)}`,
        ),
      ],
    };
  }
  if (kind === 't->c' || kind === 't->s') {
    const wantS = kind === 't->s';
    const target = wantS ? v.s : v.c;
    const sech2 = Frac.ONE.sub(v.th.mul(v.th));
    return {
      variant: 'identidades',
      statement: r`Si $\tanh x = ${fmt.num(v.th)}$, calcula $${wantS ? r`\senh x$ (recuerda que $\tanh x = \frac{\senh x}{\cosh x}$)` : r`\cosh x$`}. Escribe tu respuesta como entero o como fracción simplificada.`,
      answer: ans.frac(target),
      oracle: { kind: 'value', expr: `${wantS ? 'sinh' : 'cosh'}(atanh(${v.th.toExpr()}))` },
      seconds: 100,
      hints: [
        r`Divide la identidad $\cosh^{2}x - \senh^{2}x = 1$ entre $\cosh^{2}x$: queda $1 - \tanh^{2}x = \frac{1}{\cosh^{2}x}$.`,
        wantS ? r`Con $\cosh x$ en mano, $\senh x = \tanh x\cdot\cosh x$.` : r`Despeja $\cosh^{2}x$ y saca la raíz positiva.`,
      ],
      solution: [
        step(r`Divide $\cosh^{2}x - \senh^{2}x = 1$ entre $\cosh^{2}x$ para relacionar $\tanh$ con $\cosh$.`, r`1 - \tanh^{2}x = \frac{1}{\cosh^{2}x}`),
        step(r`Sustituye $\tanh x = ${fmt.num(v.th)}$.`, r`\frac{1}{\cosh^{2}x} = 1 - \left(${fmt.num(v.th)}\right)^{2} = ${fmt.num(sech2)}`, { prompt: r`¿Cuánto vale $\frac{1}{\cosh^{2}x}$?`, answer: ans.frac(sech2) }),
        step(r`Invierte y saca la raíz positiva ($\cosh x > 0$).`, r`\cosh^{2}x = ${fmt.num(Frac.ONE.div(sech2))} \;\Rightarrow\; \cosh x = ${fmt.num(v.c)}`),
        ...(wantS ? [step(r`Como $\tanh x = \frac{\senh x}{\cosh x}$, multiplica por $\cosh x$.`, r`\senh x = \tanh x\cdot\cosh x = ${fmt.paren(v.th)}\cdot ${fmt.paren(v.c)} = ${fmt.num(v.s)}`)] : []),
      ],
    };
  }
  // Variantes con cosh x + senh x = e^x = k.
  const k = rng.int(2, 6);
  const kf = Frac.of(k);
  const w = hv(kf);
  const sumTex = r`\cosh x + \senh x = ${k}`;
  if (kind === 'suma->resta') {
    return {
      variant: 'identidades',
      statement: r`Si $${sumTex}$, calcula $\cosh x - \senh x$. Escribe tu respuesta como entero o como fracción simplificada.`,
      answer: ans.frac(1, k),
      oracle: { kind: 'value', expr: `cosh(ln(${k})) - sinh(ln(${k}))` },
      traps: [{ answer: `${k}`, message: r`No son iguales: $\cosh x - \senh x = e^{-x}$ es el **recíproco** de $\cosh x + \senh x = e^{x}$.` }],
      seconds: 70,
      hints: [r`Factoriza $\cosh^{2}x - \senh^{2}x = 1$ como diferencia de cuadrados.`, r`Reconoce uno de los factores: es el dato que te dieron.`],
      solution: [
        step(r`La identidad fundamental es una diferencia de cuadrados: factorízala.`, r`\left(\cosh x - \senh x\right)\left(\cosh x + \senh x\right) = \cosh^{2}x - \senh^{2}x = 1`),
        step(r`Sustituye el dato $\cosh x + \senh x = ${k}$.`, r`\left(\cosh x - \senh x\right)\cdot ${k} = 1`, { prompt: r`Despeja: ¿cuánto vale $\cosh x - \senh x$?`, answer: ans.frac(1, k) }),
        step(r`Divide entre $${k}$.`, r`\cosh x - \senh x = \frac{1}{${k}}`),
      ],
    };
  }
  if (kind === 'suma->s') {
    return {
      variant: 'identidades',
      statement: r`Si $${sumTex}$, calcula $\senh x$. Escribe tu respuesta como entero o como fracción simplificada.`,
      answer: ans.frac(w.s),
      oracle: { kind: 'value', expr: `sinh(ln(${k}))` },
      seconds: 110,
      hints: [r`Halla también $\cosh x - \senh x$ con la identidad fundamental (diferencia de cuadrados).`, r`Con las dos ecuaciones, resta una de la otra: $\left(\cosh x + \senh x\right) - \left(\cosh x - \senh x\right) = 2\senh x$.`],
      solution: [
        step(r`Con $\cosh^{2}x - \senh^{2}x = 1$ factorizada, y el dato, sale el otro factor.`, r`\cosh x - \senh x = \frac{1}{\cosh x + \senh x} = \frac{1}{${k}}`, { prompt: r`¿Cuánto vale $\cosh x - \senh x$?`, answer: ans.frac(1, k) }),
        step(r`Resta las dos expresiones: se cancela $\cosh x$ y queda $2\senh x$.`, r`2\senh x = ${k} - \frac{1}{${k}} = ${fmt.num(kf.sub(Frac.ONE.div(kf)))}`),
        step(r`Divide entre $2$.`, r`\senh x = ${fmt.num(w.s)}`),
      ],
    };
  }
  // suma->x
  return {
    variant: 'identidades',
    statement: r`Si $${sumTex}$, halla el valor exacto de $x$.`,
    answer: ans.exact(`ln(${k})`),
    oracle: { kind: 'value', expr: `ln(${k})` },
    seconds: 70,
    hints: [r`Escribe $\cosh x + \senh x$ con la definición con exponenciales y simplifica.`, r`Te queda una ecuación $e^{x} = \text{número}$: toma $\ln$.`],
    solution: [
      step(r`Suma las definiciones: $e^{-x}$ se cancela.`, r`\cosh x + \senh x = \frac{e^{x} + e^{-x}}{2} + \frac{e^{x} - e^{-x}}{2} = e^{x}`),
      step(r`Entonces el dato dice $e^{x} = ${k}$.`, r`e^{x} = ${k}`),
      step(r`Toma logaritmo natural en ambos lados.`, r`x = \ln ${k}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: derivar                                                        */
/* -------------------------------------------------------------------------- */

interface Inner {
  uTex: string;
  uEx: string;
  num: string;
  den: string;
  duEx: string;
  dom: [number, number];
}

function innerFor(rng: Rng, level: Level): Inner {
  if (level === 1) {
    const a = rng.int(2, 5);
    return { uTex: `${a}x`, uEx: `${a}x`, num: `${a}`, den: '1', duEx: `${a}`, dom: [-2, 2] };
  }
  const opts: Inner[] =
    level === 2
      ? [
          { uTex: 'x^{2}', uEx: 'x^2', num: '2x', den: '1', duEx: '2x', dom: [-2, 2] },
          { uTex: 'x^{3}', uEx: 'x^3', num: '3x^{2}', den: '1', duEx: '3x^2', dom: [-1.5, 1.5] },
          { uTex: 'e^{x}', uEx: 'e^x', num: 'e^{x}', den: '1', duEx: 'e^x', dom: [-2, 1.5] },
        ]
      : [
          { uTex: r`\sqrt{x}`, uEx: 'sqrt(x)', num: '1', den: r`2\sqrt{x}`, duEx: '1/(2sqrt(x))', dom: [0.2, 4] },
          { uTex: r`\frac{1}{x}`, uEx: '1/x', num: '-1', den: 'x^{2}', duEx: '-1/x^2', dom: [0.4, 3] },
          { uTex: 'x^{2}', uEx: 'x^2', num: '2x', den: '1', duEx: '2x', dom: [-2, 2] },
        ];
  return rng.pick(opts);
}

function chainFinal(outer: HName, g: Inner): { tex: string } {
  const u = g.uTex;
  if (outer === 'tanh') {
    const sign = g.num === '-1' ? '-' : '';
    const numer = g.num === '-1' ? '1' : g.num;
    const den = g.den === '1' ? '' : g.den;
    return { tex: `${sign}\\frac{${numer}}{${den}\\cosh^{2}\\left(${u}\\right)}` };
  }
  const od = outer === 'senh' ? r`\cosh` : r`\senh`;
  const body = `${od}\\left(${u}\\right)`;
  if (g.den === '1') return { tex: g.num === '1' ? body : g.num === '-1' ? `-${body}` : `${g.num}${body}` };
  const sign = g.num === '-1' ? '-' : '';
  const numer = g.num === '1' || g.num === '-1' ? body : `${g.num}${body}`;
  return { tex: `${sign}\\frac{${numer}}{${g.den}}` };
}

interface DEntry {
  fTex: string;
  fEx: string;
  ansEx: string;
  steps: SolutionStep[];
  hints: string[];
  dom: [number, number];
}

const D = (e: string, dom: [number, number]) => ans.expr(e, { domain: { x: dom } });

function derivEntry(rng: Rng, level: Level): DEntry {
  const pickChain = level === 1 ? rng.bool(0.8) : level === 2 ? rng.bool(0.45) : rng.bool(0.25);
  if (pickChain) {
    const outer = rng.pick(['senh', 'cosh', 'tanh'] as HName[]);
    const g = innerFor(rng, level);
    const fin = chainFinal(outer, g);
    const o = HF[outer];
    const rule =
      outer === 'senh' ? r`\left(\senh u\right)' = \cosh u\cdot u'` : outer === 'cosh' ? r`\left(\cosh u\right)' = \senh u\cdot u'` : r`\left(\tanh u\right)' = \frac{u'}{\cosh^{2}u}`;
    const fTex = `${o.tex}\\left(${g.uTex}\\right)`;
    const fEx = `${o.ex}(${g.uEx})`;
    return {
      fTex,
      fEx,
      ansEx: outer === 'tanh' ? `(${g.duEx})/cosh(${g.uEx})^2` : `(${g.duEx})*${outer === 'senh' ? 'cosh' : 'sinh'}(${g.uEx})`,
      dom: g.dom,
      hints: [
        r`Es una composición: la función de afuera es $${o.tex}$ y la de adentro es $u = ${g.uTex}$. Usa ${r`$${rule}$`}.`,
        outer === 'cosh' ? r`Cuidado: a diferencia del coseno, la derivada de $\cosh$ es $\senh$ **sin** signo menos.` : r`Calcula $u'$ por separado y sustituye en la regla.`,
      ],
      steps: [
        step(r`Identifica la función exterior ($${o.tex}$) y la interior, $u = ${g.uTex}$. Escribe la regla de la cadena.`, rule),
        step(r`Calcula $u'$.`, r`u' = ${g.den === '1' ? g.num : g.num === '-1' ? `-\\frac{1}{${g.den}}` : `\\frac{${g.num}}{${g.den}}`}`, {
          prompt: r`¿Cuánto vale $u'$ si $u = ${g.uTex}$?`,
          answer: D(g.duEx, g.dom),
        }),
        step(r`Sustituye $u$ y $u'$ en la regla.`, r`f'(x) = ${fin.tex}`),
      ],
    };
  }
  if (level === 1) {
    const p = rng.intNZ(-4, 4, [1, -1]);
    const q = rng.intNZ(-4, 4, [1, -1]);
    const fTex = fmt.terms([[p, r`\senh x`], [q, r`\cosh x`]]);
    const dTex = fmt.terms([[p, r`\cosh x`], [q, r`\senh x`]]);
    return {
      fTex,
      fEx: ex.terms([[p, 'sinh(x)'], [q, 'cosh(x)']]),
      ansEx: ex.terms([[p, 'cosh(x)'], [q, 'sinh(x)']]),
      dom: [-2, 2],
      hints: [r`Deriva cada término por separado: $\left(\senh x\right)' = \cosh x$ y $\left(\cosh x\right)' = \senh x$.`, r`Los coeficientes se quedan multiplicando; no cambian de signo.`],
      steps: [
        step(r`Deriva término por término. Las dos derivadas se «intercambian» y ninguna lleva signo menos.`, r`\left(\senh x\right)' = \cosh x, \qquad \left(\cosh x\right)' = \senh x`, {
          prompt: r`¿Cuánto vale $\left(\cosh x\right)'$?`,
          answer: D('sinh(x)', [-2, 2]),
        }),
        step(r`Aplica a cada término, dejando el coeficiente.`, r`f'(x) = ${dTex}`),
      ],
    };
  }
  if (level === 2) {
    const which = rng.pick(['x*cosh', 'x2*senh', 'e*senh', 'lncosh']);
    if (which === 'x*cosh') {
      return {
        fTex: r`x\cosh x`,
        fEx: 'x*cosh(x)',
        ansEx: 'cosh(x) + x*sinh(x)',
        dom: [-2, 2],
        hints: [r`Es un producto: $\left(uv\right)' = u'v + uv'$ con $u = x$ y $v = \cosh x$.`, r`$\left(\cosh x\right)' = \senh x$.`],
        steps: [
          step(r`Es un producto de $u = x$ y $v = \cosh x$.`, r`u' = 1, \qquad v' = \senh x`, { prompt: r`Si $v = \cosh x$, ¿cuánto vale $v'$?`, answer: D('sinh(x)', [-2, 2]) }),
          step(r`Aplica la regla del producto.`, r`f'(x) = u'v + uv' = \cosh x + x\senh x`),
        ],
      };
    }
    if (which === 'x2*senh') {
      return {
        fTex: r`x^{2}\senh x`,
        fEx: 'x^2*sinh(x)',
        ansEx: '2x*sinh(x) + x^2*cosh(x)',
        dom: [-2, 2],
        hints: [r`Es un producto: $\left(uv\right)' = u'v + uv'$ con $u = x^{2}$ y $v = \senh x$.`, r`$\left(\senh x\right)' = \cosh x$.`],
        steps: [
          step(r`Es un producto de $u = x^{2}$ y $v = \senh x$.`, r`u' = 2x, \qquad v' = \cosh x`, { prompt: r`Si $v = \senh x$, ¿cuánto vale $v'$?`, answer: D('cosh(x)', [-2, 2]) }),
          step(r`Aplica la regla del producto.`, r`f'(x) = u'v + uv' = 2x\senh x + x^{2}\cosh x`),
        ],
      };
    }
    if (which === 'e*senh') {
      return {
        fTex: r`e^{x}\senh x`,
        fEx: 'e^x*sinh(x)',
        ansEx: 'e^x*(sinh(x) + cosh(x))',
        dom: [-2, 2],
        hints: [r`Es un producto: $u = e^{x}$ y $v = \senh x$; $\left(e^{x}\right)' = e^{x}$.`, r`Saca $e^{x}$ como factor común.`],
        steps: [
          step(r`Es un producto de $u = e^{x}$ y $v = \senh x$.`, r`u' = e^{x}, \qquad v' = \cosh x`, { prompt: r`Si $v = \senh x$, ¿cuánto vale $v'$?`, answer: D('cosh(x)', [-2, 2]) }),
          step(r`Aplica la regla del producto y saca $e^{x}$ como factor común.`, r`f'(x) = e^{x}\senh x + e^{x}\cosh x = e^{x}\left(\senh x + \cosh x\right)`),
        ],
      };
    }
    return {
      fTex: r`\ln\left(\cosh x\right)`,
      fEx: 'ln(cosh(x))',
      ansEx: 'tanh(x)',
      dom: [-2, 2],
      hints: [r`Regla de la cadena con $\ln u$: $\left(\ln u\right)' = \frac{u'}{u}$, donde $u = \cosh x$.`, r`Al final aparece un cociente que ya tiene nombre.`],
      steps: [
        step(r`La función exterior es $\ln$ y la interior $u = \cosh x$, con $u' = \senh x$.`, r`\left(\ln u\right)' = \frac{u'}{u} = \frac{\senh x}{\cosh x}`, { prompt: r`¿Cuánto vale $u'$ si $u = \cosh x$?`, answer: D('sinh(x)', [-2, 2]) }),
        step(r`El cociente $\frac{\senh x}{\cosh x}$ es, por definición, $\tanh x$.`, r`f'(x) = \tanh x`),
      ],
    };
  }
  // nivel 3
  const which = rng.pick(['pow', 'sc', 'xt', 'quot', 'lnS', 'rec']);
  if (which === 'pow') {
    const n = rng.pick([2, 3, 4]);
    const dTexN = n === 2 ? '2' : `${n}`;
    return {
      fTex: `\\cosh^{${n}}x`,
      fEx: `cosh(x)^${n}`,
      ansEx: `${n}*${n === 2 ? 'cosh(x)' : `cosh(x)^${n - 1}`}*sinh(x)`,
      dom: [-1.5, 1.5],
      hints: [r`Es una potencia de una función: $\left(u^{n}\right)' = n\,u^{n-1}\,u'$ con $u = \cosh x$.`, r`$u' = \senh x$.`],
      steps: [
        step(r`Es una potencia $u^{${n}}$ con $u = \cosh x$ y $u' = \senh x$.`, r`\left(u^{${n}}\right)' = ${n}${n === 2 ? 'u' : `u^{${n - 1}}`}\,u'`, { prompt: r`Si $u = \cosh x$, ¿cuánto vale $u'$?`, answer: D('sinh(x)', [-1.5, 1.5]) }),
        step(r`Sustituye $u$ y $u'$.`, r`f'(x) = ${dTexN}${n === 2 ? r`\cosh x` : `\cosh^{${n - 1}}x`}\,\senh x`),
      ],
    };
  }
  if (which === 'sc') {
    return {
      fTex: r`\senh x\,\cosh x`,
      fEx: 'sinh(x)*cosh(x)',
      ansEx: 'cosh(x)^2 + sinh(x)^2',
      dom: [-1.5, 1.5],
      hints: [r`Es un producto: $\left(uv\right)' = u'v + uv'$ con $u = \senh x$ y $v = \cosh x$.`, r`Las derivadas se intercambian: $\cosh x$ y $\senh x$.`],
      steps: [
        step(r`Es un producto de $u = \senh x$ y $v = \cosh x$.`, r`u' = \cosh x, \qquad v' = \senh x`, { prompt: r`Si $v = \cosh x$, ¿cuánto vale $v'$?`, answer: D('sinh(x)', [-1.5, 1.5]) }),
        step(r`Aplica la regla del producto.`, r`f'(x) = \cosh x\cdot\cosh x + \senh x\cdot\senh x = \cosh^{2}x + \senh^{2}x`),
      ],
    };
  }
  if (which === 'xt') {
    return {
      fTex: r`x\tanh x`,
      fEx: 'x*tanh(x)',
      ansEx: 'tanh(x) + x/cosh(x)^2',
      dom: [-2, 2],
      hints: [r`Es un producto: $u = x$ y $v = \tanh x$.`, r`$\left(\tanh x\right)' = \frac{1}{\cosh^{2}x}$.`],
      steps: [
        step(r`Es un producto de $u = x$ y $v = \tanh x$.`, r`u' = 1, \qquad v' = \frac{1}{\cosh^{2}x}`, { prompt: r`Si $v = \tanh x$, ¿cuánto vale $v'$?`, answer: D('1/cosh(x)^2', [-2, 2]) }),
        step(r`Aplica la regla del producto.`, r`f'(x) = \tanh x + \frac{x}{\cosh^{2}x}`),
      ],
    };
  }
  if (which === 'quot') {
    return {
      fTex: r`\frac{\senh x}{x}`,
      fEx: 'sinh(x)/x',
      ansEx: '(x*cosh(x) - sinh(x))/x^2',
      dom: [0.3, 3],
      hints: [r`Es un cociente: $\left(\frac{u}{v}\right)' = \frac{u'v - uv'}{v^{2}}$ con $u = \senh x$ y $v = x$.`, r`$\left(\senh x\right)' = \cosh x$.`],
      steps: [
        step(r`Es un cociente de $u = \senh x$ entre $v = x$.`, r`u' = \cosh x, \qquad v' = 1`, { prompt: r`Si $u = \senh x$, ¿cuánto vale $u'$?`, answer: D('cosh(x)', [0.3, 3]) }),
        step(r`Aplica la regla del cociente.`, r`f'(x) = \frac{x\cosh x - \senh x}{x^{2}}`),
      ],
    };
  }
  if (which === 'lnS') {
    return {
      fTex: r`\ln\left(\senh x\right)`,
      fEx: 'ln(sinh(x))',
      ansEx: 'cosh(x)/sinh(x)',
      dom: [0.2, 4],
      hints: [r`Regla de la cadena con $\ln u$: $\left(\ln u\right)' = \frac{u'}{u}$, con $u = \senh x$ (definida para $x > 0$).`, r`$u' = \cosh x$.`],
      steps: [
        step(r`La exterior es $\ln$ y la interior $u = \senh x$ (para $x > 0$), con $u' = \cosh x$.`, r`\left(\ln u\right)' = \frac{u'}{u}`, { prompt: r`Si $u = \senh x$, ¿cuánto vale $u'$?`, answer: D('cosh(x)', [0.2, 4]) }),
        step(r`Sustituye.`, r`f'(x) = \frac{\cosh x}{\senh x}`),
      ],
    };
  }
  return {
    fTex: r`\frac{1}{\cosh x}`,
    fEx: '1/cosh(x)',
    ansEx: '-sinh(x)/cosh(x)^2',
    dom: [-2, 2],
    hints: [r`Escribe $\frac{1}{\cosh x} = \left(\cosh x\right)^{-1}$ y usa la regla de la potencia con la cadena.`, r`$\left(u^{-1}\right)' = -u^{-2}\,u'$, con $u = \cosh x$.`],
    steps: [
      step(r`Reescribe como potencia: $f = u^{-1}$ con $u = \cosh x$ y $u' = \senh x$.`, r`f'(x) = -u^{-2}\,u'`, { prompt: r`Si $u = \cosh x$, ¿cuánto vale $u'$?`, answer: D('sinh(x)', [-2, 2]) }),
      step(r`Sustituye $u$ y $u'$.`, r`f'(x) = -\frac{\senh x}{\cosh^{2}x}`),
    ],
  };
}

function derivar(rng: Rng, level: Level): Problem {
  const e = derivEntry(rng, level);
  const lead = rng.pick([r`Halla $f'(x)$ si $f(x) = ${e.fTex}$.`, r`Deriva $f(x) = ${e.fTex}$.`]);
  return {
    variant: 'derivar',
    statement: level === 3 && e.fTex.includes(r`\ln\left(\senh`) ? r`${lead} (Considera $x > 0$.)` : lead,
    answer: ans.expr(e.ansEx, { domain: { x: e.dom } }),
    oracle: { kind: 'derivative', f: e.fEx },
    seconds: level === 1 ? 50 : level === 2 ? 80 : 110,
    hints: e.hints,
    solution: e.steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: derivada en x = ± ln k                                         */
/* -------------------------------------------------------------------------- */

function derivadaEnPunto(rng: Rng, level: Level): Problem {
  const k = level === 1 ? rng.int(2, 3) : rng.int(2, 5);
  const negx = level === 3 && rng.bool();
  const t = negx ? Frac.of(1, k) : Frac.of(k);
  const v = hv(t);
  const x0Tex = negx ? `-\\ln ${k}` : `\\ln ${k}`;
  const x0Ex = negx ? `-ln(${k})` : `ln(${k})`;
  const which = rng.pick(level === 1 ? ['lin', 'tanh'] : level === 2 ? ['sc', 'lncosh', 'lin', 'ecosh'] : ['sc', 'lncosh', 'ecosh', 'tanh', 'sq']);
  let fTex: string, fEx: string, dTex: string, subTex: string, val: Frac;
  const p = rng.intNZ(-3, 3, [1, -1]);
  const q = rng.int(1, 3);
  if (which === 'lin') {
    fTex = fmt.terms([[p, r`\senh x`], [q, r`\cosh x`]]);
    fEx = `${p}*sinh(x) + ${q}*cosh(x)`;
    dTex = fmt.terms([[p, r`\cosh x`], [q, r`\senh x`]]);
    val = v.c.mul(p).add(v.s.mul(q));
    subTex = r`${p}\cdot ${fmt.paren(v.c)} + ${q}\cdot ${fmt.paren(v.s)}`;
  } else if (which === 'tanh') {
    fTex = r`\tanh x`;
    fEx = 'tanh(x)';
    dTex = r`\frac{1}{\cosh^{2}x}`;
    val = Frac.ONE.div(v.c.mul(v.c));
    subTex = r`\frac{1}{\left(${fmt.num(v.c)}\right)^{2}}`;
  } else if (which === 'sc') {
    fTex = r`\senh x\,\cosh x`;
    fEx = 'sinh(x)*cosh(x)';
    dTex = r`\cosh^{2}x + \senh^{2}x`;
    val = v.c.mul(v.c).add(v.s.mul(v.s));
    subTex = r`\left(${fmt.num(v.c)}\right)^{2} + \left(${fmt.num(v.s)}\right)^{2}`;
  } else if (which === 'lncosh') {
    fTex = r`\ln\left(\cosh x\right)`;
    fEx = 'ln(cosh(x))';
    dTex = r`\tanh x = \frac{\senh x}{\cosh x}`;
    val = v.th;
    subTex = r`\frac{${fmt.num(v.s)}}{${fmt.num(v.c)}}`;
  } else if (which === 'ecosh') {
    fTex = r`e^{x}\cosh x`;
    fEx = 'e^x*cosh(x)';
    dTex = r`e^{x}\left(\cosh x + \senh x\right)`;
    val = t.mul(v.c.add(v.s));
    subTex = r`${fmt.num(t)}\left(${fmt.num(v.c)} + ${fmt.paren(v.s)}\right)`;
  } else {
    fTex = r`\senh^{2}x`;
    fEx = 'sinh(x)^2';
    dTex = r`2\senh x\cosh x`;
    val = v.s.mul(v.c).mul(2);
    subTex = r`2\cdot ${fmt.paren(v.s)}\cdot ${fmt.paren(v.c)}`;
  }
  return {
    variant: 'derivada-en-punto',
    statement: r`Sea $f(x) = ${fTex}$. Calcula $f'\left(${x0Tex}\right)$. Escribe tu respuesta como entero o como fracción simplificada.`,
    answer: ans.frac(val),
    oracle: { kind: 'derivative', f: fEx, at: x0Ex },
    seconds: level === 1 ? 90 : 130,
    hints: [
      r`Primero deriva $f$ en general y después sustituye. Para evaluar, usa $e^{x} = ${fmt.num(t)}$ en $x = ${x0Tex}$ y la definición de $\senh$ y $\cosh$.`,
      r`$\senh\left(${x0Tex}\right) = \frac{${fmt.num(t)} - ${fmt.paren(Frac.ONE.div(t))}}{2}$ y $\cosh\left(${x0Tex}\right) = \frac{${fmt.num(t)} + ${fmt.paren(Frac.ONE.div(t))}}{2}$.`,
    ],
    solution: [
      step(r`Deriva con las reglas hiperbólicas.`, r`f'(x) = ${dTex}`),
      step(
        r`Evalúa $\senh$ y $\cosh$ en $x = ${x0Tex}$ con las definiciones: $e^{x} = ${fmt.num(t)}$ y $e^{-x} = ${fmt.num(Frac.ONE.div(t))}$.`,
        r`\senh x = ${fmt.num(v.s)}, \qquad \cosh x = ${fmt.num(v.c)}`,
        { prompt: r`¿Cuánto vale $\cosh\left(${x0Tex}\right)$?`, answer: ans.frac(v.c) },
      ),
      step(r`Sustituye y calcula.`, r`f'\left(${x0Tex}\right) = ${subTex} = ${fmt.num(val)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'derivacion-avanzada/hiperbolicas',

  lesson: {
    intro: r`Las funciones hiperbólicas se construyen con $e^{x}$ y $e^{-x}$: $\senh x = \frac{e^{x} - e^{-x}}{2}$, $\cosh x = \frac{e^{x} + e^{-x}}{2}$ y $\tanh x = \frac{\senh x}{\cosh x}$. Se parecen a las trigonométricas, pero la identidad es $\cosh^{2}x - \senh^{2}x = 1$ (con un **menos**) y las derivadas son aún más simples: $\left(\senh x\right)' = \cosh x$ y $\left(\cosh x\right)' = \senh x$, sin signos negativos.`,

    visual: {
      text: r`En la primera gráfica, \azul{$\senh x$} es impar (pasa por el origen y es simétrica respecto a él), \rojo{$\cosh x$} es par y nunca baja de $1$, y \verde{$\tanh x$} se queda entre $-1$ y $1$. En la segunda, el punto \naranja{$(\cosh t,\ \senh t)$} recorre la hipérbola $x^{2} - y^{2} = 1$ (de ahí el nombre): eso es la identidad $\cosh^{2}t - \senh^{2}t = 1$.

$$\azul{\senh x} = \frac{e^{x} - e^{-x}}{2}, \qquad \rojo{\cosh x} = \frac{e^{x} + e^{-x}}{2}, \qquad \verde{\tanh x} = \frac{\azul{\senh x}}{\rojo{\cosh x}}$$`,
      figures: [
        {
          figure: graph({
            x: [-3, 3],
            y: [-3.5, 3.5],
            fns: [
              { expr: 'sinh(x)', color: 'azul', label: r`\senh x` },
              { expr: 'cosh(x)', color: 'rojo', label: r`\cosh x` },
              { expr: 'tanh(x)', color: 'verde', label: r`\tanh x` },
            ],
            hlines: [{ at: 1, dashed: true, color: 'gris' }, { at: -1, dashed: true, color: 'gris' }],
            points: [{ x: 0, y: 1, color: 'rojo' }, { x: 0, y: 0, color: 'azul' }],
            alt: 'Tres curvas: seno hiperbólico en azul, que sube como una S estirada pasando por el origen; coseno hiperbólico en rojo, una U simétrica con mínimo uno en el eje vertical; y tangente hiperbólica en verde, que se aplana hacia uno y menos uno, marcados con rectas punteadas.',
          }),
          caption: r`\azul{$\senh$} crece sin límite y pasa por el origen; \rojo{$\cosh$} tiene mínimo $1$ en $x = 0$; \verde{$\tanh$} queda entre $-1$ y $1$.`,
        },
        {
          figure: graph({
            x: [-3, 3],
            y: [-3, 3],
            equalAspect: true,
            implicit: [{ expr: 'x^2 - y^2 - 1', color: 'azul' }],
            points: [{ x: 1.543, y: 1.175, color: 'naranja', label: r`(\cosh t,\ \senh t)` }],
            alt: 'Hipérbola equis al cuadrado menos y al cuadrado igual a uno, con dos ramas, una a la derecha y otra a la izquierda, y un punto naranja sobre la rama derecha cuyas coordenadas son coseno hiperbólico y seno hiperbólico de t.',
          }),
          caption: r`El punto \naranja{$(\cosh t, \senh t)$} siempre está en la hipérbola $x^{2} - y^{2} = 1$: por eso $\cosh^{2}t - \senh^{2}t = 1$.`,
        },
      ],
    },

    auditory: {
      script:
        'Las funciones hiperbólicas se fabrican con la exponencial. El seno hiperbólico de equis es e a la equis menos e a la menos equis, todo entre dos. El coseno hiperbólico es lo mismo, pero con un más en lugar del menos. Y la tangente hiperbólica es el seno hiperbólico entre el coseno hiperbólico. ' +
        'Se parecen a las trigonométricas, pero con una diferencia importante: la identidad lleva un menos. Coseno hiperbólico al cuadrado menos seno hiperbólico al cuadrado es igual a uno. ' +
        'Las derivadas son un buen regalo. La derivada del seno hiperbólico es el coseno hiperbólico, y la derivada del coseno hiperbólico es el seno hiperbólico. Ninguna lleva signo negativo. ' +
        'La derivada de la tangente hiperbólica es uno entre coseno hiperbólico al cuadrado. ' +
        'Un truco útil: coseno hiperbólico más seno hiperbólico es exactamente e a la equis.',
      mnemonic: 'Seno hiperbólico y coseno hiperbólico se derivan uno al otro, sin signos menos; y coseno al cuadrado menos seno al cuadrado vale uno.',
      selfTalk: '¿Qué tiene de distinta la identidad hiperbólica respecto a la trigonométrica, y por qué la derivada del coseno hiperbólico no lleva signo menos?',
    },

    reading: {
      text: r`**Definiciones.** Para todo $x \in \R$,
$$\senh x = \frac{e^{x} - e^{-x}}{2}, \qquad \cosh x = \frac{e^{x} + e^{-x}}{2}, \qquad \tanh x = \frac{\senh x}{\cosh x} = \frac{e^{x} - e^{-x}}{e^{x} + e^{-x}}.$$

**Propiedades.**

- $\senh 0 = 0$, $\cosh 0 = 1$, $\tanh 0 = 0$; $\senh$ y $\tanh$ son impares y $\cosh$ es par; $\cosh x \ge 1$ y $-1 < \tanh x < 1$.
- Identidad fundamental: $\cosh^{2}x - \senh^{2}x = 1$. Dividiendo entre $\cosh^{2}x$: $1 - \tanh^{2}x = \frac{1}{\cosh^{2}x}$.
- $\cosh x + \senh x = e^{x}$ y $\cosh x - \senh x = e^{-x}$.

**Derivadas** (con la regla de la cadena, $u = u(x)$):
$$\left(\senh u\right)' = \cosh u\cdot u', \qquad \left(\cosh u\right)' = \senh u\cdot u', \qquad \left(\tanh u\right)' = \frac{u'}{\cosh^{2}u}.$$

**Deducción.** $\frac{d}{dx}\,\frac{e^{x} - e^{-x}}{2} = \frac{e^{x} + e^{-x}}{2} = \cosh x$, y análogamente para $\cosh$. Para $\tanh$ se usa el cociente: $\frac{\cosh^{2}x - \senh^{2}x}{\cosh^{2}x} = \frac{1}{\cosh^{2}x}$.

**Procedimiento para evaluar en $x = \ln k$.**

1. Sustituye en la definición.
2. Usa $e^{\ln k} = k$ y $e^{-\ln k} = \frac{1}{k}$.
3. Simplifica la fracción.

**Notas.** La derivada de $\cosh$ **no** lleva signo menos (a diferencia de $\cos$). Se escribe también $\operatorname{sech} x = \frac{1}{\cosh x}$, de modo que $\left(\tanh x\right)' = \operatorname{sech}^{2}x$.`,
      terms: [
        { term: 'Seno hiperbólico', def: r`$\senh x = \frac{e^{x} - e^{-x}}{2}$.` },
        { term: 'Coseno hiperbólico', def: r`$\cosh x = \frac{e^{x} + e^{-x}}{2}$.` },
        { term: 'Tangente hiperbólica', def: r`$\tanh x = \frac{\senh x}{\cosh x}$; sus valores están entre $-1$ y $1$.` },
        { term: 'Catenaria', def: r`Curva $y = a\cosh\frac{x}{a}$: la forma de un cable colgante.` },
      ],
    },

    kinesthetic: {
      activity: r`Un cable que cuelga entre dos postes forma una **catenaria**, $y = a\cosh\frac{x}{a}$. Mueve el deslizador $a$ y observa la curva azul y su pendiente (en rojo). **Predice** antes: ¿qué le pasa al punto más bajo cuando $a$ crece? Después comprueba: (1) ¿dónde vale cero la pendiente roja, y qué altura tiene ahí el cable?; (2) en $x = a$ mide la pendiente: ¿cambia con $a$? (compárala con $\senh 1$); (3) ¿qué pasa con la curva cuando $a$ es grande, se parece más a una parábola ancha o a una recta?`,
      explore: {
        params: [{ name: 'a', label: 'a', min: 0.5, max: 3, step: 0.25, value: 1 }],
        graph: graph({
          x: [-4, 4],
          y: [-1, 6],
          fns: [
            { expr: 'a*cosh(x/a)', color: 'azul' },
            { expr: 'sinh(x/a)', color: 'rojo' },
          ],
          points: [{ x: 0, y: 'a', color: 'azul' }],
          alt: 'Curva azul en forma de U que es la catenaria a por coseno hiperbólico de equis entre a, con su punto más bajo marcado en el eje vertical, y curva roja con su pendiente, el seno hiperbólico de equis entre a.',
        }),
        readouts: [
          { label: r`Altura del punto más bajo: $a$`, expr: 'a', decimals: 2 },
          { label: r`Pendiente en $x = a$: $\senh 1$`, expr: 'sinh(a/a)', decimals: 3 },
          { label: r`Altura de la catenaria en $x = a$: $a\cosh 1$`, expr: 'a*cosh(1)', decimals: 3 },
        ],
        prompt: r`La curva \azul{azul} es $y = a\cosh\frac{x}{a}$ y la \rojo{roja} es su derivada, $\senh\frac{x}{a}$. Mueve $a$ y busca qué cambia y qué no.`,
      },
    },

    formulas: [
      r`\senh x = \frac{e^{x} - e^{-x}}{2}, \quad \cosh x = \frac{e^{x} + e^{-x}}{2}`,
      r`\cosh^{2}x - \senh^{2}x = 1`,
      r`\cosh x + \senh x = e^{x}`,
      r`\left(\senh x\right)' = \cosh x, \quad \left(\cosh x\right)' = \senh x`,
      r`\left(\tanh x\right)' = \frac{1}{\cosh^{2}x}`,
    ],

    mistakes: [
      {
        wrong: r`$\left(\cosh x\right)' = -\senh x$`,
        right: r`$\left(\cosh x\right)' = \senh x$`,
        why: r`Se confundió con $\left(\cos x\right)' = -\sen x$. Las derivadas hiperbólicas no llevan signo menos: $\senh$ y $\cosh$ se derivan una a la otra.`,
      },
      {
        wrong: r`$\cosh^{2}x + \senh^{2}x = 1$`,
        right: r`$\cosh^{2}x - \senh^{2}x = 1$`,
        why: r`La identidad hiperbólica tiene un **menos**. Para comprobarla, en $x = 0$: $1^{2} - 0^{2} = 1$; con el más y $x = \ln 2$ no da $1$.`,
      },
      {
        wrong: r`$\left(\tanh x\right)' = \frac{1}{\cosh x}$`,
        right: r`$\left(\tanh x\right)' = \frac{1}{\cosh^{2}x}$`,
        why: r`Falta el cuadrado: al derivar el cociente $\frac{\senh x}{\cosh x}$ el denominador queda $\cosh^{2}x$. Se escribe también $\operatorname{sech}^{2}x$.`,
      },
    ],

    realWorld: r`Un cable colgante entre dos postes (un tendido eléctrico, una cadena) adopta la forma de la catenaria $y = a\cosh\frac{x}{a}$ (invertida, también describe ciertos arcos de construcción), y $\tanh$ aparece en la velocidad de las olas según la profundidad del agua y en las redes neuronales como función de activación.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'identidades':
        return identidades(rng, level);
      case 'derivar':
        return derivar(rng, level);
      case 'derivada-en-punto':
        return derivadaEnPunto(rng, level);
      default:
        return valorLn(rng, level);
    }
  },
});
