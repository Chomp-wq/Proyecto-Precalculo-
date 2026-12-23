/**
 * Derivadas de funciones logarítmicas (logaritmo natural): d/dx ln g(x) = g'(x)/g(x),
 * usando las leyes de los logaritmos para simplificar antes y combinando con producto y cociente.
 * (Sin base distinta de e: eso es «Derivadas de aˣ y log_a x»; sin tomar logaritmos de y.)
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { exSum } from './_derivacion-avanzada-a';

const VARIANTS = ['ln-compuesta', 'leyes-primero', 'con-producto', 'en-un-punto'] as const;
type Variant = (typeof VARIANTS)[number];

/** Dominio de muestreo para respuestas que contienen ln x. */
const POS: Record<string, [number, number]> = { x: [0.2, 9] };

const isX = (p: Poly): boolean => p.degree === 1 && p.coef(1).equals(1) && p.coef(0).isZero();
const lnTex = (p: Poly): string => (isX(p) ? r`\ln x` : r`\ln\left(${p.toLatex('x')}\right)`);
const lnEx = (p: Poly): string => `ln(${p.toExpr('x')})`;
const kx = (k: number): string => (k === 1 ? 'x' : `${k}x`);
const pwx = (k: number): string => (k === 0 ? '' : k === 1 ? 'x' : `x^{${k}}`);
const pwxEx = (k: number): string => (k === 0 ? '1' : k === 1 ? 'x' : `x^${k}`);
const cEx = (c: number): string => (c === 1 ? '' : c === -1 ? '-' : `${c}*`);

/* -------------------------------------------------------------------------- */
/*  Variante 1: ln de una función                                              */
/* -------------------------------------------------------------------------- */

interface LnCase {
  c: number;
  gTex: string;
  gEx: string;
  dgTex: string;
  dgEx: string;
  /** f(x) en LaTeX y en el motor. */
  fTex: string;
  fEx: string;
  numTex: string;
  numEx: string;
}

function polyCase(g: Poly, c: number): LnCase {
  const dg = g.deriv();
  const num = dg.scale(c);
  const inner = r`\ln\left(${g.toLatex('x')}\right)`;
  return {
    c,
    gTex: g.toLatex('x'),
    gEx: `(${g.toExpr('x')})`,
    dgTex: dg.toLatex('x'),
    dgEx: dg.toExpr('x'),
    fTex: c === 1 ? inner : fmt.coef(c, inner),
    fEx: `${cEx(c)}ln(${g.toExpr('x')})`,
    numTex: num.toLatex('x'),
    numEx: num.toExpr('x'),
  };
}

function fnCase(gTex: string, gEx: string, dgTex: string, dgEx: string): LnCase {
  return { c: 1, gTex, gEx: `(${gEx})`, dgTex, dgEx, fTex: r`\ln\left(${gTex}\right)`, fEx: `ln(${gEx})`, numTex: dgTex, numEx: dgEx };
}

function lnCase(rng: Rng, level: Level): LnCase {
  if (level === 1) {
    if (rng.bool(0.55)) {
      const a = rng.intNZ(-5, 5);
      const b = rng.intNZ(-9, 9);
      return polyCase(Poly.of(a, b), rng.pick([1, 1, 2, 3, -2]));
    }
    return polyCase(Poly.of(1, 0, rng.int(1, 9)), rng.pick([1, 1, 2, 3]));
  }
  if (level === 2) {
    const k = rng.int(1, 3);
    switch (rng.pick(['cuad', 'cuad', 'trig', 'exp', 'cub'] as const)) {
      case 'cuad': {
        if (rng.bool()) {
          const b = rng.int(-4, 4);
          const c0 = Math.ceil((b * b) / 4) + rng.int(1, 4);
          return polyCase(Poly.of(1, b, c0), rng.pick([1, 2, -1, 3]));
        }
        return polyCase(Poly.of(rng.int(1, 4), 0, rng.int(1, 6)), rng.pick([1, 1, 2, -1]));
      }
      case 'trig':
        return rng.bool()
          ? fnCase(r`\sen(${kx(k)})`, `sin(${kx(k)})`, k === 1 ? r`\cos x` : r`${k}\cos(${kx(k)})`, k === 1 ? 'cos(x)' : `${k}*cos(${kx(k)})`)
          : fnCase(r`\cos(${kx(k)})`, `cos(${kx(k)})`, k === 1 ? r`-\sen x` : r`-${k}\sen(${kx(k)})`, k === 1 ? '-sin(x)' : `-${k}*sin(${kx(k)})`);
      case 'exp': {
        const m = rng.int(1, 5);
        return k === 1
          ? fnCase(r`e^{x} + ${m}`, `e^x + ${m}`, r`e^{x}`, 'e^x')
          : fnCase(r`e^{${k}x} + ${m}`, `e^(${k}x) + ${m}`, r`${k}e^{${k}x}`, `${k}*e^(${k}x)`);
      }
      default:
        return polyCase(Poly.of(1, 0, 0, rng.int(1, 8)), 1);
    }
  }
  const k = rng.int(2, 3);
  switch (rng.pick(['sen', 'exp', 'mix', 'cos'] as const)) {
    case 'sen':
      return fnCase(r`\sen(${kx(k)}) + 2`, `sin(${kx(k)}) + 2`, r`${k}\cos(${kx(k)})`, `${k}*cos(${kx(k)})`);
    case 'cos':
      return fnCase(r`\cos(${kx(k)}) + 2`, `cos(${kx(k)}) + 2`, r`-${k}\sen(${kx(k)})`, `-${k}*sin(${kx(k)})`);
    case 'exp': {
      const m = rng.int(1, 4);
      const mt = m === 1 ? '' : String(m);
      return fnCase(r`e^{${k}x} + ${mt}x^{2}`, `e^(${k}x) + ${mt === '' ? '' : mt + '*'}x^2`, r`${k}e^{${k}x} + ${2 * m}x`, `${k}*e^(${k}x) + ${2 * m}x`);
    }
    default:
      return fnCase(r`x^{2} + e^{x}`, 'x^2 + e^x', r`2x + e^{x}`, '2x + e^x');
  }
}

function lnCompuesta(rng: Rng, level: Level): Problem {
  const k = lnCase(rng, level);
  const lead = rng.pick([r`Deriva $f(x) = ${k.fTex}$.`, r`Halla $f'(x)$ si $f(x) = ${k.fTex}$.`]);
  const solution: SolutionStep[] = [
    step(
      r`La función de **afuera** es el logaritmo natural y la de **adentro** es $g(x) = ${k.gTex}$. Para $\ln g(x)$ la derivada es $\frac{g'(x)}{g(x)}$${k.c === 1 ? '' : ', y el coeficiente se queda multiplicando'}.`,
      r`f(x) = ${k.fTex}`,
    ),
    step(r`Deriva lo de adentro.`, r`g'(x) = ${k.dgTex}`, {
      prompt: r`¿Cuánto vale $g'(x)$?`,
      answer: ans.expr(k.dgEx),
    }),
    step(
      r`Escribe la derivada de lo de adentro entre lo de adentro.`,
      k.c === 1 ? r`f'(x) = \frac{g'(x)}{g(x)} = \frac{${k.numTex}}{${k.gTex}}` : r`f'(x) = ${fmt.paren(k.c)}\cdot\frac{${k.dgTex}}{${k.gTex}} = \frac{${k.numTex}}{${k.gTex}}`,
    ),
  ];
  return {
    variant: 'ln-compuesta',
    statement: lead,
    answer: ans.expr(`(${k.numEx})/${k.gEx}`),
    answerLatex: r`\frac{${k.numTex}}{${k.gTex}}`,
    oracle: { kind: 'derivative', f: k.fEx },
    seconds: level === 1 ? 60 : level === 2 ? 90 : 120,
    hints: [
      r`La derivada de $\ln g(x)$ es $\frac{g'(x)}{g(x)}$: la derivada de lo de adentro, dividida entre lo de adentro.`,
      r`Aquí lo de adentro es $g(x) = ${k.gTex}$. Calcula $g'(x)$ y colócala en el numerador.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: leyes de los logaritmos primero                                */
/* -------------------------------------------------------------------------- */

interface Fac {
  p: Poly;
  e: Frac;
}

const baseTex = (p: Poly): string => (isX(p) ? 'x' : r`\left(${p.toLatex('x')}\right)`);
const baseEx = (p: Poly): string => (isX(p) ? 'x' : `(${p.toExpr('x')})`);
const half = Frac.of(1, 2);

function facTex(f: Fac, alone = false): string {
  const a = f.e.abs();
  if (a.equals(half)) return r`\sqrt{${f.p.toLatex('x')}}`;
  if (a.equals(1)) return alone ? f.p.toLatex('x') : baseTex(f.p);
  return `${baseTex(f.p)}^{${a.n}}`;
}

function facEx(f: Fac): string {
  const a = f.e.abs();
  if (a.equals(half)) return `sqrt(${f.p.toExpr('x')})`;
  return a.equals(1) ? baseEx(f.p) : `${baseEx(f.p)}^${a.n}`;
}

function factors(rng: Rng, level: Level): Fac[] {
  const lin = (): Poly => Poly.of(1, rng.intNZ(-5, 5));
  const quad = (): Poly => Poly.of(1, 0, rng.int(1, 6));
  const X = Poly.x();
  if (level === 1) {
    const a = rng.int(2, 4);
    const c = rng.int(1, 3);
    return [{ p: X, e: Frac.of(a) }, { p: lin(), e: Frac.of(rng.bool() ? c : -c) }];
  }
  const pool: Poly[] = [X, lin(), quad()];
  if (level === 2) {
    const two = rng.pickN(pool, 2);
    const e0 = rng.int(1, 3);
    const e1 = rng.int(1, 3);
    return [{ p: two[0]!, e: Frac.of(e0) }, { p: two[1]!, e: Frac.of(rng.bool() ? e1 : -e1) }];
  }
  return [
    { p: X, e: Frac.of(rng.int(1, 4)) },
    { p: lin(), e: Frac.of(-rng.int(1, 3)) },
    { p: quad(), e: rng.bool(0.6) ? half : Frac.of(rng.int(1, 3)) },
  ];
}

function leyesPrimero(rng: Rng, level: Level): Problem {
  let fs: Fac[] = [];
  for (let i = 0; i < 50; i++) {
    fs = factors(rng, level);
    const distinct = fs.every((f, i2) => fs.findIndex((g) => g.p.equals(f.p)) === i2);
    if (distinct && fs.some((f) => f.e.sign() > 0)) break;
  }
  const num = fs.filter((f) => f.e.sign() > 0);
  const den = fs.filter((f) => f.e.sign() < 0);
  const numTex = num.map((f) => facTex(f, num.length === 1)).join('');
  const arg = den.length ? r`\frac{${numTex}}{${den.map((f) => facTex(f, den.length === 1)).join('')}}` : numTex;
  const fTex = r`\ln\left(${arg}\right)`;
  const fEx = `ln(${num.map(facEx).join('*')}${den.length ? `/(${den.map(facEx).join('*')})` : ''})`;
  const expanded = fmt.terms(fs.map((f): [Frac, string] => [f.e, lnTex(f.p)]));
  const terms = fs.map((f) => {
    const nump = f.p.deriv().scale(f.e.abs());
    return {
      f,
      neg: f.e.sign() < 0,
      tex: r`\frac{${nump.toLatex('x')}}{${f.p.toLatex('x')}}`,
      ex: `(${nump.toExpr('x')})/(${f.p.toExpr('x')})`,
      coefTex: fmt.terms([[f.e, lnTex(f.p)]]),
    };
  });
  const sumTex = fmt.terms(terms.map((t): [number, string] => [t.neg ? -1 : 1, t.tex]));
  const sumEx = terms.map((t, i) => (i === 0 ? (t.neg ? `-${t.ex}` : t.ex) : `${t.neg ? '-' : '+'} ${t.ex}`)).join(' ');
  const first = terms[0]!;
  const laws = [
    num.length > 1 || den.length > 1 ? 'la de la **suma** (producto)' : '',
    den.length > 0 ? 'la de la **resta** (cociente)' : '',
    fs.some((f) => !f.e.equals(1) && !f.e.equals(-1)) ? 'la **potencia** (el exponente baja)' : '',
  ].filter(Boolean);
  return {
    variant: 'leyes-primero',
    statement: r`Usa las leyes de los logaritmos para simplificar antes de derivar, y halla $f'(x)$ si $f(x) = ${fTex}$.`,
    answer: ans.expr(sumEx),
    answerLatex: sumTex,
    oracle: { kind: 'derivative', f: fEx },
    seconds: level === 1 ? 90 : level === 2 ? 130 : 180,
    hints: [
      r`Antes de derivar, separa el logaritmo: $\ln(ab) = \ln a + \ln b$, $\ln\frac{a}{b} = \ln a - \ln b$ y $\ln a^{n} = n\ln a$.`,
      r`Después deriva cada término con $\frac{d}{dx}\ln u = \frac{u'}{u}$. No hace falta juntar las fracciones.`,
    ],
    solution: [
      step(
        r`Aplica las leyes de los logaritmos para convertir la expresión en una suma de términos sencillos${laws.length ? `: ${laws.join(', ')}` : ''}. Derivarla así es mucho más corto que derivar el logaritmo completo.`,
        r`f(x) = ${expanded}`,
      ),
      step(
        r`Deriva cada término con $\frac{d}{dx}\ln u = \frac{u'}{u}$; el coeficiente se queda multiplicando.`,
        `\\begin{aligned} ${terms.map((t) => `\\frac{d}{dx}\\left[${t.coefTex}\\right] &= ${t.neg ? '-' : ''}${t.tex}`).join(' \\\\ ')} \\end{aligned}`,
        { prompt: r`¿Cuál es la derivada del primer término, $\frac{d}{dx}\left[${first.coefTex}\right]$?`, answer: ans.expr(first.neg ? `-${first.ex}` : first.ex) },
      ),
      step(r`Suma las derivadas de los términos.`, r`f'(x) = ${sumTex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: ln combinado con producto, cociente y potencia                 */
/* -------------------------------------------------------------------------- */

interface ProdCase {
  fTex: string;
  fEx: string;
  ansTex: string;
  ansEx: string;
  domain?: Record<string, [number, number]>;
  hint: string;
  steps: SolutionStep[];
}

function prodA(n: number, c: number): ProdCase {
  const uTex = fmt.terms([[c, pwx(n)]]);
  const duTex = fmt.terms([[c * n, pwx(n - 1)]]);
  const ansTex = fmt.terms([[c * n, r`${pwx(n - 1)}\ln x`], [c, pwx(n - 1)]]);
  const ansEx = exSum([{ c: c * n, ex: `${pwxEx(n - 1)}*ln(x)` }, { c, ex: pwxEx(n - 1) }]);
  return {
    fTex: fmt.terms([[c, r`${pwx(n)}\ln x`]]),
    fEx: `${cEx(c)}x^${n}*ln(x)`,
    ansTex,
    ansEx,
    domain: POS,
    hint: r`Es un producto: $u = ${uTex}$ y $v = \ln x$. Usa $u'v + uv'$ con $\left(\ln x\right)' = \frac{1}{x}$.`,
    steps: [
      step(r`Es un producto de dos funciones: la potencia de $x$ y el logaritmo.`, r`u = ${uTex}, \qquad v = \ln x`),
      step(r`Deriva cada factor: $u$ con la regla de la potencia y $v = \ln x$ da $\frac{1}{x}$.`, r`u' = ${duTex}, \qquad v' = \frac{1}{x}`, {
        prompt: r`¿Cuánto vale $u'$?`,
        answer: ans.expr(exSum([{ c: c * n, ex: pwxEx(n - 1) }])),
      }),
      step(r`Aplica la regla del producto, $u'v + uv'$.`, c < 0
        ? r`f'(x) = \left(${duTex}\right)\ln x + \left(${uTex}\right)\cdot\frac{1}{x}`
        : r`f'(x) = ${duTex}\cdot\ln x + ${uTex}\cdot\frac{1}{x}`),
      step(r`Simplifica: $x^{${n}}\cdot\frac{1}{x} = ${pwx(n - 1)}$.`, r`f'(x) = ${ansTex}`),
    ],
  };
}

function prodB(n: number): ProdCase {
  const ansTex = r`\frac{1 - ${n === 1 ? '' : n}\ln x}{x^{${n + 1}}}`;
  return {
    fTex: r`\frac{\ln x}{${pwx(n)}}`,
    fEx: `ln(x)/x^${n}`,
    ansTex,
    ansEx: `(1 - ${n === 1 ? '' : `${n}*`}ln(x))/x^${n + 1}`,
    domain: POS,
    hint: n === 1
      ? r`Es un cociente: $u = \ln x$ arriba y $v = x$ abajo. Usa $\frac{u'v - uv'}{v^{2}}$ y simplifica.`
      : r`Es un cociente: $u = \ln x$ arriba y $v = ${pwx(n)}$ abajo. Usa $\frac{u'v - uv'}{v^{2}}$ y al final saca factor común ${n === 2 ? '$x$' : `$${pwx(n - 1)}$`} en el numerador.`,
    steps: [
      step(r`Es un cociente: el logaritmo arriba y la potencia de $x$ abajo.`, r`u = \ln x, \qquad v = ${pwx(n)}`),
      step(r`Deriva cada parte.`, r`u' = \frac{1}{x}, \qquad v' = ${fmt.terms([[n, pwx(n - 1)]])}`, { prompt: r`¿Cuánto vale $v'$?`, answer: ans.expr(exSum([{ c: n, ex: pwxEx(n - 1) }])) }),
      step(r`Aplica la regla del cociente, $\frac{u'v - uv'}{v^{2}}$.`, r`f'(x) = \frac{\frac{1}{x}\cdot ${pwx(n)} - \ln x\cdot ${fmt.terms([[n, pwx(n - 1)]])}}{\left(${pwx(n)}\right)^{2}}`),
      step(
        n === 1
          ? r`Simplifica: $\frac{1}{x}\cdot x = 1$, y el denominador queda $x^{2}$.`
          : r`Simplifica: $\frac{1}{x}\cdot ${pwx(n)} = ${pwx(n - 1)}$. En el numerador saca factor común $${pwx(n - 1)}$ y simplifica con el denominador $x^{${2 * n}}$.`,
        r`f'(x) = ${ansTex}`,
      ),
    ],
  };
}

function prodC(n: number): ProdCase {
  const lnPow = n === 2 ? r`\ln x` : r`\left(\ln x\right)^{${n - 1}}`;
  const ansTex = r`\frac{${n}${lnPow}}{x}`;
  return {
    fTex: r`\left(\ln x\right)^{${n}}`,
    fEx: `ln(x)^${n}`,
    ansTex,
    ansEx: n === 2 ? '2*ln(x)/x' : `${n}*ln(x)^${n - 1}/x`,
    domain: POS,
    hint: r`Es una potencia de $\ln x$: regla de la cadena. Baja el exponente, réstale $1$ y multiplica por la derivada de $\ln x$, que es $\frac{1}{x}$.`,
    steps: [
      step(r`Es una potencia de una función: lo de afuera es la potencia y lo de adentro es $u = \ln x$.`, r`f(x) = u^{${n}}, \qquad u = \ln x`),
      step(r`Deriva lo de adentro.`, r`u' = \frac{1}{x}`, { prompt: r`¿Cuánto vale $u'$?`, answer: ans.expr('1/x', { domain: POS }) }),
      step(r`Regla de la cadena para potencias: $n\,u^{n-1}\,u'$.`, r`f'(x) = ${n}${lnPow}\cdot\frac{1}{x} = ${ansTex}`),
    ],
  };
}

function prodD(n: number, c0: number): ProdCase {
  const gTex = r`x^{2} + ${c0}`;
  const lnPart = fmt.terms([[n, r`${pwx(n - 1)}\ln\left(${gTex}\right)`]]);
  const ansTex = r`${lnPart} + \frac{2x^{${n + 1}}}{${gTex}}`;
  return {
    fTex: r`${pwx(n)}\ln\left(${gTex}\right)`,
    fEx: `x^${n}*ln(x^2 + ${c0})`,
    ansTex,
    ansEx: exSum([
      { c: n, ex: n === 1 ? `ln(x^2 + ${c0})` : `${pwxEx(n - 1)}*ln(x^2 + ${c0})` },
      { c: 2, ex: `x^${n + 1}/(x^2 + ${c0})` },
    ]),
    hint: r`Producto de $${pwx(n)}$ y $\ln\left(${gTex}\right)$. Para el segundo factor usa $\frac{g'}{g}$ con $g = ${gTex}$.`,
    steps: [
      step(r`Es un producto: $u = ${pwx(n)}$ y $v = \ln\left(${gTex}\right)$.`, r`u = ${pwx(n)}, \qquad v = \ln\left(${gTex}\right)`),
      step(r`Deriva $v$ con la regla de la cadena para logaritmos: derivada de lo de adentro entre lo de adentro.`, r`u' = ${fmt.terms([[n, pwx(n - 1)]])}, \qquad v' = \frac{2x}{${gTex}}`, {
        prompt: r`¿Cuánto vale $v'$?`,
        answer: ans.expr(`2x/(x^2 + ${c0})`),
      }),
      step(r`Aplica la regla del producto, $u'v + uv'$.`, r`f'(x) = ${lnPart} + ${pwx(n)}\cdot\frac{2x}{${gTex}}`),
      step(r`Multiplica en el segundo sumando: $${pwx(n)}\cdot 2x = 2x^{${n + 1}}$.`, r`f'(x) = ${ansTex}`),
    ],
  };
}

function prodE(kind: 'exp' | 'sen'): ProdCase {
  if (kind === 'exp') {
    return {
      fTex: r`e^{x}\ln x`,
      fEx: 'e^x*ln(x)',
      ansTex: r`e^{x}\ln x + \frac{e^{x}}{x}`,
      ansEx: 'e^x*ln(x) + e^x/x',
      domain: POS,
      hint: r`Producto de $e^{x}$ y $\ln x$: ambas derivadas las conoces. $\left(e^{x}\right)' = e^{x}$ y $\left(\ln x\right)' = \frac{1}{x}$.`,
      steps: [
        step(r`Es un producto de $u = e^{x}$ y $v = \ln x$.`, r`u = e^{x}, \qquad v = \ln x`),
        step(r`Deriva cada factor.`, r`u' = e^{x}, \qquad v' = \frac{1}{x}`, { prompt: r`¿Cuánto vale $v'$?`, answer: ans.expr('1/x', { domain: POS }) }),
        step(r`Aplica la regla del producto, $u'v + uv'$.`, r`f'(x) = e^{x}\ln x + e^{x}\cdot\frac{1}{x} = e^{x}\ln x + \frac{e^{x}}{x}`),
      ],
    };
  }
  return {
    fTex: r`\ln x\,\sen x`,
    fEx: 'ln(x)*sin(x)',
    ansTex: r`\frac{\sen x}{x} + \ln x\,\cos x`,
    ansEx: 'sin(x)/x + ln(x)*cos(x)',
    domain: POS,
    hint: r`Producto de $\ln x$ y $\sen x$: $\left(\ln x\right)' = \frac{1}{x}$ y $\left(\sen x\right)' = \cos x$.`,
    steps: [
      step(r`Es un producto de $u = \ln x$ y $v = \sen x$.`, r`u = \ln x, \qquad v = \sen x`),
      step(r`Deriva cada factor.`, r`u' = \frac{1}{x}, \qquad v' = \cos x`, { prompt: r`¿Cuánto vale $u'$?`, answer: ans.expr('1/x', { domain: POS }) }),
      step(r`Aplica la regla del producto, $u'v + uv'$.`, r`f'(x) = \frac{1}{x}\sen x + \ln x\cos x = \frac{\sen x}{x} + \ln x\,\cos x`),
    ],
  };
}

function prodF(c: number): ProdCase {
  const inner = r`x\ln x - x`;
  return {
    fTex: c === 1 ? inner : r`${c}\left(${inner}\right)`,
    fEx: `${cEx(c)}(x*ln(x) - x)`,
    ansTex: fmt.terms([[c, r`\ln x`]]),
    ansEx: `${cEx(c)}ln(x)`,
    domain: POS,
    hint: r`Deriva $x\ln x$ con la regla del producto y resta la derivada de $x$. ¡Mira cuánto se simplifica!`,
    steps: [
      step(r`Deriva $x\ln x$ con la regla del producto, con $u = x$ y $v = \ln x$.`, r`\frac{d}{dx}\left[x\ln x\right] = 1\cdot\ln x + x\cdot\frac{1}{x} = \ln x + 1`, {
        prompt: r`¿Cuánto vale $\frac{d}{dx}\left[x\ln x\right]$?`,
        answer: ans.expr('ln(x) + 1', { domain: POS }),
      }),
      step(r`Resta la derivada de $x$, que es $1$: el $1$ del producto se cancela.`, r`\frac{d}{dx}\left[x\ln x - x\right] = \ln x + 1 - 1 = \ln x`),
      ...(c === 1 ? [] : [step(r`El factor $${c}$ se queda multiplicando.`, r`f'(x) = ${c}\ln x`)]),
    ],
  };
}

function conProducto(rng: Rng, level: Level): Problem {
  let pc: ProdCase;
  if (level === 1) {
    pc = rng.bool(0.6) ? prodA(rng.int(2, 3), 1) : prodC(2);
  } else if (level === 2) {
    pc = rng.pick([
      () => prodA(rng.int(2, 3), rng.pick([2, 3, 4, -2])),
      () => prodB(rng.int(1, 2)),
      () => prodC(rng.int(2, 3)),
      () => prodF(rng.pick([1, 1, 2, 3])),
    ])();
  } else {
    pc = rng.pick([() => prodD(rng.int(1, 3), rng.int(1, 5)), () => prodE('exp'), () => prodE('sen'), () => prodB(3), () => prodA(rng.int(3, 4), rng.pick([-3, 3, 5]))])();
  }
  return {
    variant: 'con-producto',
    statement: rng.pick([r`Deriva $f(x) = ${pc.fTex}$.`, r`Halla $f'(x)$ si $f(x) = ${pc.fTex}$.`]),
    answer: ans.expr(pc.ansEx, { domain: pc.domain }),
    answerLatex: pc.ansTex,
    oracle: { kind: 'derivative', f: pc.fEx },
    seconds: level === 1 ? 80 : level === 2 ? 120 : 170,
    hints: [pc.hint, r`Recuerda que $\frac{d}{dx}\ln x = \frac{1}{x}$ y, si dentro hay una función $g$, $\frac{d}{dx}\ln g = \frac{g'}{g}$.`],
    solution: pc.steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: valor de la derivada en un punto                               */
/* -------------------------------------------------------------------------- */

function enUnPunto(rng: Rng, level: Level): Problem {
  if (level === 3 && rng.bool(0.4)) {
    // x^n ln x en x = e: f'(e) = (n + 1)e^{n−1}
    const n = rng.int(2, 3);
    const value = n === 2 ? '3*e' : `${n + 1}*e^${n - 1}`;
    const pe = n === 2 ? 'e' : `e^{${n - 1}}`;
    const valueTex = r`${n + 1}${pe}`;
    return {
      variant: 'en-un-punto',
      statement: r`Si $f(x) = ${pwx(n)}\ln x$, calcula $f'(e)$. Da el valor exacto (usa $e$, no una aproximación decimal).`,
      answer: ans.exact(value),
      answerLatex: valueTex,
      oracle: { kind: 'derivative', f: `x^${n}*ln(x)`, at: Math.E },
      seconds: 120,
      hints: [r`Primero deriva con la regla del producto y después sustituye $x = e$.`, r`Recuerda que $\ln e = 1$.`],
      solution: [
        step(r`Deriva con la regla del producto, con $u = ${pwx(n)}$ y $v = \ln x$.`, r`f'(x) = ${n}${pwx(n - 1)}\ln x + ${pwx(n - 1)}`, { prompt: r`¿Cuánto vale $f'(x)$?`, answer: ans.expr(`${n}*${pwxEx(n - 1)}*ln(x) + ${pwxEx(n - 1)}`, { domain: POS }) }),
        step(r`Sustituye $x = e$ y usa $\ln e = 1$.`, r`f'(e) = ${n}${pe}\cdot 1 + ${pe}`),
        step(r`Suma los términos semejantes.`, r`f'(e) = ${valueTex}`),
      ],
    };
  }
  let g: Poly;
  let c = 1;
  let x0: number;
  g = Poly.of(1, 1);
  x0 = 1;
  if (level === 1) {
    for (let i = 0; i < 200; i++) {
      g = Poly.of(rng.intNZ(-5, 5), rng.intNZ(-9, 9));
      x0 = rng.int(-3, 4);
      if (g.eval(x0).sign() > 0) break;
    }
  } else {
    for (let i = 0; i < 200; i++) {
      g = rng.bool()
        ? Poly.of(1, rng.int(-4, 4), rng.int(2, 8))
        : Poly.of(rng.int(1, 3), 0, rng.int(1, 6));
      c = rng.pick([1, 2, 3, -1, -2]);
      x0 = rng.intNZ(-4, 4);
      if (g.eval(x0).sign() > 0 && !g.deriv().eval(x0).isZero()) break;
    }
  }
  const dg = g.deriv();
  const value = dg.eval(x0).mul(c).div(g.eval(x0));
  const fTex = c === 1 ? r`\ln\left(${g.toLatex('x')}\right)` : fmt.coef(c, r`\ln\left(${g.toLatex('x')}\right)`);
  return {
    variant: 'en-un-punto',
    statement: r`Si $f(x) = ${fTex}$, calcula $f'(${x0})$. Escribe tu respuesta como entero o como fracción simplificada.`,
    answer: ans.frac(value),
    oracle: { kind: 'derivative', f: `${cEx(c)}ln(${g.toExpr('x')})`, at: x0 },
    seconds: level === 1 ? 70 : 100,
    hints: [
      r`Deriva primero: $\frac{d}{dx}\ln g(x) = \frac{g'(x)}{g(x)}$. Sustituye el valor de $x$ solo al final.`,
      r`Con $g(x) = ${g.toLatex('x')}$, calcula $g(${x0})$ y $g'(${x0})$ y arma el cociente${c === 1 ? '' : `; no olvides el factor ${c}`}.`,
    ],
    solution: [
      step(r`Deriva con $\frac{d}{dx}\ln g = \frac{g'}{g}$${c === 1 ? '' : ' (el coeficiente se queda multiplicando)'}.`, r`f'(x) = ${c === 1 ? '' : `${fmt.paren(c)}\\cdot `}\frac{${dg.toLatex('x')}}{${g.toLatex('x')}}`, {
        prompt: r`Si $g(x) = ${g.toLatex('x')}$ es lo de dentro del logaritmo, ¿cuánto vale $g'(x)$?`,
        answer: ans.expr(dg.toExpr('x')),
      }),
      step(r`Evalúa $g$ y $g'$ en $x = ${x0}$.`, r`g(${x0}) = ${fmt.num(g.eval(x0))}, \qquad g'(${x0}) = ${fmt.num(dg.eval(x0))}`, {
        prompt: r`Si $g(x) = ${g.toLatex('x')}$, ¿cuánto vale $g(${x0})$?`,
        answer: ans.frac(g.eval(x0)),
      }),
      step(r`Sustituye en la derivada y simplifica.`, g.eval(x0).equals(1)
          ? r`f'(${x0}) = ${c === 1 ? '' : `${fmt.paren(c)}\\cdot `}${fmt.paren(dg.eval(x0).toNumber())} = ${fmt.num(value)}`
          : r`f'(${x0}) = ${c === 1 ? '' : `${fmt.paren(c)}\\cdot `}\frac{${fmt.num(dg.eval(x0))}}{${fmt.num(g.eval(x0))}} = ${fmt.num(value)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'derivacion-avanzada/logaritmicas',

  lesson: {
    intro: r`La derivada del logaritmo natural es sorprendentemente simple: $\frac{d}{dx}\ln x = \frac{1}{x}$ para $x > 0$. Con la regla de la cadena, si dentro hay una función $g(x)$, la derivada es $\frac{g'(x)}{g(x)}$: la derivada de lo de adentro entre lo de adentro. Y antes de derivar conviene usar las leyes de los logaritmos: convierten productos, cocientes y potencias en sumas y restas, que son mucho más fáciles de derivar.`,

    visual: {
      text: r`La curva \azul{$y = \ln x$} sube cada vez más despacio. La recta \verde{verde} es su tangente en $x = 2$ y su pendiente es $\frac{1}{2}$: justo el valor de la curva \rojo{roja} $y = \frac{1}{x}$ en $x = 2$. Eso es lo que dice $\frac{d}{dx}\ln x = \frac{1}{x}$: la altura de la roja es la pendiente de la azul. Cerca de $x = 0$ la azul es muy empinada (pendiente grande), y lejos del origen casi se aplana.

La tabla muestra cómo las leyes convierten el logaritmo en sumas **antes** de derivar; cada sumando se deriva con $\frac{g'}{g}$ y el resultado se escribe en \verde{verde}.`,
      figures: [
        {
          figure: graph({
            x: [-0.5, 6],
            y: [-3, 3],
            fns: [
              { expr: 'ln(x)', color: 'azul', label: r`\ln x` },
              { expr: '1/x', color: 'rojo', label: r`\frac{1}{x}`, domain: [0.25, 6] },
              { expr: 'ln(2) + (x - 2)/2', color: 'verde', domain: [0.3, 5.5] },
            ],
            points: [
              { x: 2, y: 'ln(2)', color: 'azul' },
              { x: 2, y: 0.5, color: 'rojo', label: r`\frac{1}{2}` },
            ],
            vlines: [{ at: 2, dashed: true, color: 'gris' }],
            alt: 'Gráfica de la curva azul logaritmo natural de equis, que crece lentamente, y de la curva roja uno entre equis, que decrece. En equis igual a dos hay una recta verde tangente a la azul y un punto rojo en la curva roja a la altura un medio, que es la pendiente de la tangente.',
          }),
          caption: r`En $x = 2$: pendiente de \azul{$\ln x$} $= \frac{1}{2} =$ altura de \rojo{$\frac{1}{x}$}.`,
        },
        {
          figure: table({
            headers: [r`Ley`, r`Antes de derivar`, r`Derivada`],
            rows: [
              [r`Producto`, r`$\ln\left(x^{3}(x+1)\right) = 3\ln x + \ln(x+1)$`, r`$\verde{\frac{3}{x} + \frac{1}{x+1}}$`],
              [r`Cociente`, r`$\ln\frac{x}{x+1} = \ln x - \ln(x+1)$`, r`$\verde{\frac{1}{x} - \frac{1}{x+1}}$`],
              [r`Potencia`, r`$\ln\sqrt{x} = \frac{1}{2}\ln x$`, r`$\verde{\frac{1}{2x}}$`],
            ],
            alt: 'Tabla con tres leyes de los logaritmos: producto, cociente y potencia. Para cada una muestra un logaritmo, su versión expandida y su derivada.',
          }),
          caption: r`Primero las leyes, después $\frac{d}{dx}\ln u = \frac{u'}{u}$ en cada término.`,
        },
      ],
    },

    auditory: {
      script:
        'La derivada del logaritmo natural de equis es uno entre equis. Es de las derivadas más cortas que vas a aprender. Y si dentro del logaritmo hay otra función, aplicas la regla de la cadena: la derivada es la derivada de lo de adentro, dividida entre lo de adentro. ' +
        'Por ejemplo, el logaritmo natural de equis al cuadrado más uno. Lo de adentro es equis al cuadrado más uno, y su derivada es dos equis. Entonces el resultado es dos equis entre equis al cuadrado más uno. ' +
        'Ahora, un truco que ahorra mucho trabajo: antes de derivar, usa las leyes de los logaritmos. El logaritmo de un producto es la suma de los logaritmos. El de un cociente es la resta. Y un exponente baja multiplicando. ' +
        'Así, el logaritmo de equis al cubo por equis más uno se convierte en tres veces el logaritmo de equis, más el logaritmo de equis más uno. Y cada sumando se deriva en un paso.',
      mnemonic: 'Derivada de lo de adentro, entre lo de adentro; y antes, las leyes.',
      selfTalk: '¿Por qué conviene aplicar las leyes de los logaritmos antes de derivar un logaritmo de un producto o de un cociente?',
    },

    reading: {
      text: r`**Definición.** Para $x > 0$, $\frac{d}{dx}\ln x = \frac{1}{x}$. Si $g$ es derivable y $g(x) > 0$, la regla de la cadena da
$$\frac{d}{dx}\ln g(x) = \frac{g'(x)}{g(x)}.$$
Para $x \neq 0$ también vale $\frac{d}{dx}\ln|x| = \frac{1}{x}$, y en general $\frac{d}{dx}\ln|g(x)| = \frac{g'(x)}{g(x)}$.

**Procedimiento.**

1. Si el argumento del logaritmo es un producto, un cociente o una potencia, aplica primero las leyes: $\ln(ab) = \ln a + \ln b$, $\ln\frac{a}{b} = \ln a - \ln b$, $\ln a^{n} = n\ln a$.
2. Deriva cada término con $\frac{d}{dx}\ln u = \frac{u'}{u}$; los coeficientes se quedan multiplicando.
3. Si el logaritmo aparece multiplicado o dividido por otra función, usa la regla del producto o del cociente, con $\left(\ln x\right)' = \frac{1}{x}$.

**Notas.**

- Las leyes no sirven para sumas: $\ln(a + b)$ **no** es $\ln a + \ln b$. Se deriva directamente con $\frac{g'}{g}$.
- $\ln(kx) = \ln k + \ln x$, así que su derivada es $\frac{1}{x}$ para cualquier constante $k > 0$.
- Las leyes cambian el dominio de la expresión (por ejemplo $\ln x^{2}$ y $2\ln x$ no coinciden en $x < 0$), pero para $x$ donde ambas están definidas dan la misma derivada.`,
      terms: [
        { term: 'Logaritmo natural', def: r`Logaritmo de base $e$, escrito $\ln x$. Está definido para $x > 0$.` },
        { term: 'Leyes de los logaritmos', def: r`Reglas que convierten un logaritmo de producto, cociente o potencia en sumas, restas y múltiplos de logaritmos.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $a$ para cambiar el punto donde se traza la tangente a $y = \ln(kx)$. **Predice** antes de mover: si $a$ aumenta, ¿la pendiente aumenta o disminuye? Compara con la lectura $\frac{1}{a}$. Después cambia $k$ sin mover $a$: la curva sube o baja, pero ¿cambia la pendiente de la tangente? Explica por qué usando $\ln(kx) = \ln k + \ln x$.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 0.5, max: 5, step: 0.5, value: 2 },
          { name: 'k', label: 'k', min: 1, max: 4, step: 1, value: 1 },
        ],
        graph: graph({
          x: [-0.5, 6],
          y: [-3, 4],
          fns: [
            { expr: 'ln(k*x)', color: 'azul' },
            { expr: 'ln(k*a) + (x - a)/a', color: 'verde', domain: [0.1, 6] },
          ],
          points: [{ x: 'a', y: 'ln(k*a)', color: 'rojo' }],
          alt: 'Curva azul logaritmo natural de k por equis y una recta verde tangente en un punto rojo cuya abscisa se controla con el deslizador a.',
        }),
        readouts: [
          { label: r`Pendiente de la tangente $\frac{1}{a}$`, expr: '1/a', decimals: 3 },
          { label: r`Altura del punto $\ln(ka)$`, expr: 'ln(k*a)', decimals: 3 },
        ],
        prompt: r`La recta \verde{verde} es la tangente a \azul{$\ln(kx)$} en el punto \rojo{rojo}. Cambia $k$: la curva se desplaza, pero la pendiente solo depende de $a$.`,
      },
    },

    formulas: [
      r`\frac{d}{dx}\ln x = \frac{1}{x} \quad (x > 0)`,
      r`\frac{d}{dx}\ln g(x) = \frac{g'(x)}{g(x)}`,
      r`\frac{d}{dx}\ln|x| = \frac{1}{x} \quad (x \neq 0)`,
      r`\ln(ab) = \ln a + \ln b, \quad \ln\frac{a}{b} = \ln a - \ln b, \quad \ln a^{n} = n\ln a`,
    ],

    mistakes: [
      {
        wrong: r`$\frac{d}{dx}\ln\left(x^{2}+1\right) = \frac{1}{x^{2}+1}$`,
        right: r`$\frac{d}{dx}\ln\left(x^{2}+1\right) = \frac{2x}{x^{2}+1}$`,
        why: r`Falta la derivada de lo de adentro. Con $\ln g$ la derivada es $\frac{g'}{g}$: el numerador es $g'$, no $1$.`,
      },
      {
        wrong: r`$\frac{d}{dx}\ln(3x) = \frac{1}{3x}$`,
        right: r`$\frac{d}{dx}\ln(3x) = \frac{3}{3x} = \frac{1}{x}$`,
        why: r`$g(x) = 3x$ tiene $g'(x) = 3$. También puedes escribir $\ln(3x) = \ln 3 + \ln x$, y $\ln 3$ es una constante.`,
      },
      {
        wrong: r`$\ln(x+1) = \ln x + \ln 1$, así que su derivada es $\frac{1}{x}$`,
        right: r`$\frac{d}{dx}\ln(x+1) = \frac{1}{x+1}$`,
        why: r`La ley $\ln(ab) = \ln a + \ln b$ es para **productos**, no para sumas. Con $x + 1$ en el argumento se deriva directamente $\frac{g'}{g}$.`,
      },
    ],

    realWorld: r`El logaritmo natural mide cambios relativos: $\frac{d}{dx}\ln f = \frac{f'}{f}$ es la razón de crecimiento porcentual. Así se calcula la tasa de crecimiento de una población o de una inversión.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'leyes-primero':
        return leyesPrimero(rng, level);
      case 'con-producto':
        return conProducto(rng, level);
      case 'en-un-punto':
        return enUnPunto(rng, level);
      default:
        return lnCompuesta(rng, level);
    }
  },
});
