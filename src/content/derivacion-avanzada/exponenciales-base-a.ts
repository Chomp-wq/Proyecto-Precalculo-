/**
 * Derivadas de aˣ y log_a x: exponenciales y logaritmos de cualquier base, con regla de la cadena.
 * (La base es siempre una constante; x en la base o en ambos lados es «Derivación logarítmica».)
 */
import { defineTopic, r, ans, step, fmt, graph, table, equivalent, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { exSum } from './_derivacion-avanzada-a';

const VARIANTS = ['exponencial', 'logaritmo', 'combinada', 'en-un-punto'] as const;
type Variant = (typeof VARIANTS)[number];

const POS: Record<string, [number, number]> = { x: [0.2, 9] };
const BASES = [2, 3, 5, 10] as const;

const cEx = (c: number): string => (c === 1 ? '' : c === -1 ? '-' : `${c}*`);
const pwx = (k: number): string => (k === 0 ? '' : k === 1 ? 'x' : `x^{${k}}`);
const pwxEx = (k: number): string => (k === 0 ? '1' : k === 1 ? 'x' : `x^${k}`);
/** Potencia `base^e` sin exponentes 0 ni 1 explícitos. */
const pw = (base: number, e: number): string => (e === 0 ? '1' : e === 1 ? String(base) : `${base}^{${e}}`);
const lg = (b: number, arg: string): string => (arg === 'x' ? r`\log_{${b}} x` : r`\log_{${b}}\left(${arg}\right)`);

/** Cantidad de términos no nulos de un polinomio. */
const nTerms = (p: Poly): number => p.coefNums().filter((c) => c !== 0).length;

/** Factor que precede a la potencia: `3\cdot`, `-`, `\left(2x+1\right)`, `2x\,`… */
function frontTex(p: Poly): string {
  if (p.degree === 0) {
    const k = p.coef(0);
    return k.equals(1) ? '' : k.equals(-1) ? '-' : r`${fmt.num(k)}\cdot `;
  }
  return nTerms(p) === 1 ? r`${p.toLatex('x')}\,` : r`\left(${p.toLatex('x')}\right)`;
}

function frontEx(p: Poly): string {
  if (p.degree === 0) return cEx(p.coef(0).toNumber());
  return `(${p.toExpr('x')})*`;
}

/** Los dos errores típicos de una exponencial o logaritmo en base distinta de e. */
function trapsFor(cands: { answer: string; message: string }[], correct: string, domain?: Record<string, [number, number]>) {
  return cands.filter((t) => !equivalent(t.answer, correct, { vars: ['x'], domain }));
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: a^{g(x)}                                                       */
/* -------------------------------------------------------------------------- */

function exponencial(rng: Rng, level: Level): Problem {
  // Con exponentes cuadráticos o cúbicos se usan bases pequeñas: así los valores no se disparan.
  const a = level === 3 ? rng.pick([2, 2, 3]) : rng.pick(BASES);
  let c = 1;
  let gTex: string;
  let gEx: string;
  let P: Poly | null = null; // coeficiente polinomial: c·g'
  let special: { ansTex: string; ansEx: string; dgTex: string; dgEx: string } | null = null;
  let g = Poly.x();
  if (level === 1) {
    c = rng.pick([1, 1, 2, 3, 4, 5, -1, -2]);
  } else if (level === 2) {
    c = rng.pick([1, 1, 2, 3, -1]);
    g = rng.pick([
      () => Poly.of(rng.intNZ(-4, 4), rng.int(-3, 3)),
      () => Poly.of(1, 0, 0),
      () => Poly.of(-1, 0),
    ])();
    if (g.degree === 1 && g.coef(1).equals(1) && g.coef(0).isZero()) g = Poly.of(2, 1);
  } else {
    c = rng.pick([1, 1, 2, 3, -2]);
    g = rng.pick([
      () => Poly.of(1, rng.intNZ(-4, 4), rng.int(-3, 3)),
      () => Poly.of(rng.int(1, 2), 0, rng.int(-3, 3)),
      () => Poly.of(1, 0, 0, 0),
    ])();
  }
  gTex = g.toLatex('x');
  gEx = g.toExpr('x');
  if (level === 3 && rng.bool(0.3)) {
    // exponente trigonométrico
    const sen = rng.bool();
    gTex = sen ? r`\sen x` : r`\cos x`;
    gEx = sen ? 'sin(x)' : 'cos(x)';
    c = 1;
    special = sen
      ? { ansTex: r`\cos x\cdot ${a}^{\sen x}\ln ${a}`, ansEx: `cos(x)*${a}^(sin(x))*ln(${a})`, dgTex: r`\cos x`, dgEx: 'cos(x)' }
      : { ansTex: r`-\sen x\cdot ${a}^{\cos x}\ln ${a}`, ansEx: `-sin(x)*${a}^(cos(x))*ln(${a})`, dgTex: r`-\sen x`, dgEx: '-sin(x)' };
  } else {
    P = g.deriv().scale(c);
  }
  const fTex = r`${c === 1 ? '' : c === -1 ? '-' : `${c}\\cdot `}${a}^{${gTex}}`;
  const fEx = `${cEx(c)}${a}^(${gEx})`;
  const ansTex = special ? special.ansTex : r`${frontTex(P!)}${a}^{${gTex}}\ln ${a}`;
  const ansEx = special ? special.ansEx : `${frontEx(P!)}${a}^(${gEx})*ln(${a})`;
  const dgTex = special ? special.dgTex : g.deriv().toLatex('x');
  const dgEx = special ? special.dgEx : g.deriv().toExpr('x');
  const noLn = special ? `${special.dgEx}*${a}^(${gEx})` : `${frontEx(P!)}${a}^(${gEx})`;
  const powerRule = `x*${a}^(x - 1)`;
  const traps = trapsFor(
    [
      { answer: noLn, message: r`Falta el factor $\ln ${a}$: la derivada de $${a}^{x}$ **no** es ella misma. Eso solo pasa con $e^{x}$, porque $\ln e = 1$.` },
      { answer: powerRule, message: r`Esa es la regla de la potencia, que aplica cuando la **base** es variable y el exponente constante. Aquí la base es $${a}$ y el exponente es la variable.` },
    ],
    ansEx,
  );
  // Solo cuando el exponente es exactamente x (g' = 1) se omite el paso de derivar el exponente.
  const plainX = !special && g.degree === 1 && g.coef(1).equals(1) && g.coef(0).isZero();
  const steps: SolutionStep[] = [
    step(
      r`La base $${a}$ es **constante** y el exponente es la variable. Para $${a}^{g(x)}$ la derivada es la misma función, por $\ln ${a}$ y por la derivada del exponente, $g'(x)$${c === 1 ? '' : '; el coeficiente se queda multiplicando'}.`,
      r`\frac{d}{dx}\left[${a}^{g(x)}\right] = ${a}^{g(x)}\,\ln ${a}\cdot g'(x), \qquad g(x) = ${gTex}`,
    ),
  ];
  if (!plainX) {
    steps.push(
      step(r`Deriva el exponente.`, r`g'(x) = ${dgTex}`, { prompt: r`¿Cuánto vale $g'(x)$?`, answer: ans.expr(dgEx) }),
    );
  }
  steps.push(
    step(
      plainX
        ? r`Aquí $g(x) = x$, así que $g'(x) = 1$: la derivada es la función misma por $\ln ${a}$${c === 1 ? '' : r`, multiplicada por $${c}$`}.`
        : r`Sustituye en la fórmula${c === 1 ? '' : ` y multiplica por el coeficiente $${c}$`}.`,
      r`f'(x) = ${ansTex}`,
    ),
  );
  return {
    variant: 'exponencial',
    statement: rng.pick([r`Deriva $f(x) = ${fTex}$.`, r`Halla $f'(x)$ si $f(x) = ${fTex}$.`]),
    answer: ans.expr(ansEx),
    answerLatex: ansTex,
    oracle: { kind: 'derivative', f: fEx },
    traps,
    seconds: level === 1 ? 50 : level === 2 ? 80 : 110,
    hints: [
      r`La derivada de $${a}^{x}$ es $${a}^{x}\ln ${a}$ (no $${a}^{x}$ ni $x\cdot ${a}^{x-1}$). Con un exponente $g(x)$ se multiplica además por $g'(x)$.`,
      r`Deriva primero el exponente, $g(x) = ${gTex}$, y luego escribe: la misma potencia, por $\ln ${a}$, por $g'(x)$.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: log_b g(x)                                                     */
/* -------------------------------------------------------------------------- */

interface LogG {
  gTex: string;
  gEx: string;
  dgTex: string;
  dgEx: string;
}

function logArg(rng: Rng, level: Level): { g: LogG; c: number; poly: Poly | null } {
  if (level === 1) {
    return { g: { gTex: 'x', gEx: 'x', dgTex: '1', dgEx: '1' }, c: rng.pick([1, 1, 2, 3, 5, -1, -2]), poly: Poly.x() };
  }
  if (level === 2) {
    const poly = rng.pick([
      () => Poly.of(1, 0, rng.int(1, 6)),
      () => Poly.of(rng.int(1, 3), 0, rng.int(1, 5)),
      () => Poly.of(1, 0, 0, rng.int(1, 5)),
    ])();
    return { g: { gTex: poly.toLatex('x'), gEx: poly.toExpr('x'), dgTex: poly.deriv().toLatex('x'), dgEx: poly.deriv().toExpr('x') }, c: rng.pick([1, 1, 2, -1, 3]), poly };
  }
  const k = rng.int(2, 3);
  switch (rng.pick(['pol', 'exp', 'sen'] as const)) {
    case 'exp': {
      const m = rng.int(1, 4);
      return { g: { gTex: r`e^{x} + ${m}`, gEx: `e^x + ${m}`, dgTex: r`e^{x}`, dgEx: 'e^x' }, c: 1, poly: null };
    }
    case 'sen':
      return { g: { gTex: r`\sen(${k}x) + 2`, gEx: `sin(${k}x) + 2`, dgTex: r`${k}\cos(${k}x)`, dgEx: `${k}*cos(${k}x)` }, c: 1, poly: null };
    default: {
      const poly = Poly.of(1, rng.intNZ(-3, 3), rng.int(2, 6));
      return { g: { gTex: poly.toLatex('x'), gEx: poly.toExpr('x'), dgTex: poly.deriv().toLatex('x'), dgEx: poly.deriv().toExpr('x') }, c: rng.pick([1, 2, -1]), poly };
    }
  }
}

function logaritmo(rng: Rng, level: Level): Problem {
  const b = rng.pick(BASES);
  const { g, c, poly } = logArg(rng, level);
  const alone = g.gTex === 'x';
  const fTex = c === 1 ? lg(b, g.gTex) : fmt.coef(c, lg(b, g.gTex));
  const fEx = `${cEx(c)}log_${b}(${g.gEx})`;
  // numerador c·g'
  const numTex = poly ? poly.deriv().scale(c).toLatex('x') : g.dgTex;
  const numEx = poly ? poly.deriv().scale(c).toExpr('x') : g.dgEx;
  const denTex = alone ? r`x\ln ${b}` : r`\left(${g.gTex}\right)\ln ${b}`;
  const ansTex = r`\frac{${numTex}}{${denTex}}`;
  const ansEx = `(${numEx})/((${g.gEx})*ln(${b}))`;
  const traps = trapsFor(
    [
      { answer: `(${numEx})/(${g.gEx})`, message: r`Falta dividir entre $\ln ${b}$: $\frac{d}{dx}\log_{${b}} g = \frac{g'}{g\,\ln ${b}}$. Solo el logaritmo natural se salva de ese factor.` },
      { answer: `(${numEx})*ln(${b})/(${g.gEx})`, message: r`$\ln ${b}$ va **dividiendo**, no multiplicando: $\log_{${b}} g = \frac{\ln g}{\ln ${b}}$.` },
    ],
    ansEx,
  );
  return {
    variant: 'logaritmo',
    statement: rng.pick([r`Deriva $f(x) = ${fTex}$.`, r`Halla $f'(x)$ si $f(x) = ${fTex}$.`]),
    answer: ans.expr(ansEx),
    answerLatex: ansTex,
    oracle: { kind: 'derivative', f: fEx },
    traps,
    seconds: level === 1 ? 50 : level === 2 ? 90 : 120,
    hints: [
      r`Cambio de base: $\log_{${b}} g = \frac{\ln g}{\ln ${b}}$. Como $\ln ${b}$ es una constante, la derivada es $\frac{g'}{g}$ dividida entre $\ln ${b}$.`,
      alone
        ? r`Para $\log_{${b}} x$ la derivada es $\frac{1}{x\ln ${b}}$; el coeficiente se queda multiplicando.`
        : r`Aquí $g(x) = ${g.gTex}$: calcula $g'(x)$ y escribe $\frac{g'(x)}{g(x)\,\ln ${b}}$.`,
    ],
    solution: [
      step(
        r`Usa el cambio de base, $\log_{${b}} g = \frac{\ln g}{\ln ${b}}$. Como $\ln ${b}$ es un número, la derivada es la de $\ln g$ dividida entre $\ln ${b}$: $\frac{d}{dx}\log_{${b}} g(x) = \frac{g'(x)}{g(x)\,\ln ${b}}$${c === 1 ? '' : '. El coeficiente se queda multiplicando'}.`,
        r`f(x) = ${fTex}, \qquad g(x) = ${g.gTex}`,
      ),
      ...(alone
        ? []
        : [step(r`Deriva lo de adentro.`, r`g'(x) = ${g.dgTex}`, { prompt: r`¿Cuánto vale $g'(x)$?`, answer: ans.expr(g.dgEx) })]),
      step(
        alone ? r`Aquí $g(x) = x$ y $g'(x) = 1$.` : r`Escribe $g'$ entre $g$ por $\ln ${b}$${c === 1 ? '' : `, multiplicado por $${c}$`}.`,
        r`f'(x) = ${ansTex}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: combinaciones con producto y cociente                          */
/* -------------------------------------------------------------------------- */

interface Comb {
  fTex: string;
  fEx: string;
  ansTex: string;
  ansEx: string;
  domain?: Record<string, [number, number]>;
  hint: string;
  steps: SolutionStep[];
}

function combPotExp(n: number, a: number): Comb {
  const ansTex = n === 1 ? r`${a}^{x}\left(1 + x\ln ${a}\right)` : r`x\,${a}^{x}\left(2 + x\ln ${a}\right)`;
  return {
    fTex: r`${pwx(n)}\,${a}^{x}`,
    fEx: `x^${n}*${a}^x`,
    ansTex,
    ansEx: n === 1 ? `${a}^x*(1 + x*ln(${a}))` : `x*${a}^x*(2 + x*ln(${a}))`,
    hint: r`Es un producto: $u = ${pwx(n)}$ y $v = ${a}^{x}$. La derivada de $${a}^{x}$ es $${a}^{x}\ln ${a}$. Al final saca factor común.`,
    steps: [
      step(r`Es un producto de dos funciones: una potencia de $x$ y la exponencial.`, r`u = ${pwx(n)}, \qquad v = ${a}^{x}`),
      step(r`Deriva cada factor; la exponencial lleva $\ln ${a}$.`, r`u' = ${fmt.terms([[n, pwx(n - 1)]])}, \qquad v' = ${a}^{x}\ln ${a}`, {
        prompt: r`¿Cuánto vale $v'$?`,
        answer: ans.expr(`${a}^x*ln(${a})`),
      }),
      step(r`Aplica la regla del producto, $u'v + uv'$.`, r`f'(x) = ${fmt.terms([[n, pwx(n - 1)]])}\cdot ${a}^{x} + ${pwx(n)}\cdot ${a}^{x}\ln ${a}`),
      step(
        n === 1 ? r`Saca $${a}^{x}$ como factor común.` : r`Saca $x\,${a}^{x}$ como factor común.`,
        r`f'(x) = ${ansTex}`,
      ),
    ],
  };
}

function combExpTrig(a: number, sen: boolean): Comb {
  const tr = sen ? r`\sen x` : r`\cos x`;
  const dtr = sen ? r`\cos x` : r`-\sen x`;
  const ansTex = sen ? r`${a}^{x}\left(\ln ${a}\,\sen x + \cos x\right)` : r`${a}^{x}\left(\ln ${a}\,\cos x - \sen x\right)`;
  return {
    fTex: r`${a}^{x}${tr}`,
    fEx: `${a}^x*${sen ? 'sin' : 'cos'}(x)`,
    ansTex,
    ansEx: sen ? `${a}^x*(ln(${a})*sin(x) + cos(x))` : `${a}^x*(ln(${a})*cos(x) - sin(x))`,
    hint: r`Producto de $${a}^{x}$ y $${tr}$: $\left(${a}^{x}\right)' = ${a}^{x}\ln ${a}$ y $\left(${tr}\right)' = ${dtr}$.`,
    steps: [
      step(r`Es un producto de $u = ${a}^{x}$ y $v = ${tr}$.`, r`u = ${a}^{x}, \qquad v = ${tr}`),
      step(r`Deriva cada factor.`, r`u' = ${a}^{x}\ln ${a}, \qquad v' = ${dtr}`, { prompt: r`¿Cuánto vale $u'$?`, answer: ans.expr(`${a}^x*ln(${a})`) }),
      step(r`Aplica la regla del producto, $u'v + uv'$.`, r`f'(x) = ${a}^{x}\ln ${a}\cdot ${tr} + ${a}^{x}\cdot\left(${dtr}\right)`),
      step(r`Saca $${a}^{x}$ como factor común.`, r`f'(x) = ${ansTex}`),
    ],
  };
}

function combPotLog(n: number, b: number): Comb {
  const body = n === 1 ? '' : pwx(n - 1);
  const ansTex = r`${fmt.terms([[n, r`${body}${lg(b, 'x')}`]])} + \frac{${body || '1'}}{\ln ${b}}`;
  return {
    fTex: r`${pwx(n)}${lg(b, 'x')}`,
    fEx: `x^${n}*log_${b}(x)`,
    ansTex,
    ansEx: exSum([{ c: n, ex: n === 1 ? `log_${b}(x)` : `${pwxEx(n - 1)}*log_${b}(x)` }, { c: 1, ex: `${pwxEx(n - 1)}/ln(${b})` }]),
    domain: POS,
    hint: r`Es un producto: $u = ${pwx(n)}$ y $v = ${lg(b, 'x')}$. Recuerda que $\left(${lg(b, 'x')}\right)' = \frac{1}{x\ln ${b}}$.`,
    steps: [
      step(r`Es un producto de una potencia de $x$ y un logaritmo.`, r`u = ${pwx(n)}, \qquad v = ${lg(b, 'x')}`),
      step(r`Deriva cada factor; el logaritmo en base $${b}$ da $\frac{1}{x\ln ${b}}$.`, r`u' = ${fmt.terms([[n, pwx(n - 1)]])}, \qquad v' = \frac{1}{x\ln ${b}}`, {
        prompt: r`¿Cuánto vale $v'$?`,
        answer: ans.expr(`1/(x*ln(${b}))`, { domain: POS }),
      }),
      step(r`Aplica la regla del producto, $u'v + uv'$.`, r`f'(x) = ${fmt.terms([[n, pwx(n - 1)]])}\cdot ${lg(b, 'x')} + ${pwx(n)}\cdot\frac{1}{x\ln ${b}}`),
      step(r`Simplifica el segundo sumando: $${pwx(n)}\cdot\frac{1}{x} = ${n === 1 ? '1' : pwx(n - 1)}$.`, r`f'(x) = ${ansTex}`),
    ],
  };
}

function combQuotExp(n: number, a: number): Comb {
  const ansTex = r`\frac{${a}^{x}\left(x\ln ${a} - ${n}\right)}{${pwx(n + 1)}}`;
  return {
    fTex: r`\frac{${a}^{x}}{${pwx(n)}}`,
    fEx: `${a}^x/x^${n}`,
    ansTex,
    ansEx: `${a}^x*(x*ln(${a}) - ${n})/x^${n + 1}`,
    hint: r`Es un cociente: $u = ${a}^{x}$ arriba y $v = ${pwx(n)}$ abajo. Usa $\frac{u'v - uv'}{v^{2}}$ y saca factor común $${a}^{x}$ y $${pwx(n - 1) || '1'}$.`,
    steps: [
      step(r`Es un cociente de la exponencial entre una potencia de $x$.`, r`u = ${a}^{x}, \qquad v = ${pwx(n)}`),
      step(r`Deriva cada parte.`, r`u' = ${a}^{x}\ln ${a}, \qquad v' = ${fmt.terms([[n, pwx(n - 1)]])}`, {
        prompt: r`¿Cuánto vale $u'$?`,
        answer: ans.expr(`${a}^x*ln(${a})`),
      }),
      step(r`Aplica la regla del cociente, $\frac{u'v - uv'}{v^{2}}$.`, r`f'(x) = \frac{${a}^{x}\ln ${a}\cdot ${pwx(n)} - ${a}^{x}\cdot ${fmt.terms([[n, pwx(n - 1)]])}}{\left(${pwx(n)}\right)^{2}}`),
      step(
        n === 1
          ? r`Saca $${a}^{x}$ como factor común en el numerador; el denominador es $x^{2}$.`
          : r`Saca $${a}^{x}\,${pwx(n - 1)}$ como factor común en el numerador y simplifica con el denominador $x^{${2 * n}}$.`,
        r`f'(x) = ${ansTex}`,
      ),
    ],
  };
}

function combQuotLog(n: number, b: number): Comb {
  const ansTex = r`\frac{\frac{1}{\ln ${b}} - ${n === 1 ? '' : n}${lg(b, 'x')}}{${pwx(n + 1)}}`;
  return {
    fTex: r`\frac{${lg(b, 'x')}}{${pwx(n)}}`,
    fEx: `log_${b}(x)/x^${n}`,
    ansTex,
    ansEx: `(1/ln(${b}) - ${n === 1 ? '' : `${n}*`}log_${b}(x))/x^${n + 1}`,
    domain: POS,
    hint: r`Es un cociente: $u = ${lg(b, 'x')}$ y $v = ${pwx(n)}$. Con $u' = \frac{1}{x\ln ${b}}$, el numerador queda con ${n === 1 ? 'un término $\\frac{1}{\\ln ' + b + '}$ y otro con el logaritmo' : `$${pwx(n - 1)}$ en cada término: sácalo como factor común`}.`,
    steps: [
      step(r`Es un cociente: el logaritmo arriba y la potencia de $x$ abajo.`, r`u = ${lg(b, 'x')}, \qquad v = ${pwx(n)}`),
      step(r`Deriva cada parte.`, r`u' = \frac{1}{x\ln ${b}}, \qquad v' = ${fmt.terms([[n, pwx(n - 1)]])}`, {
        prompt: r`¿Cuánto vale $v'$?`,
        answer: ans.expr(exSum([{ c: n, ex: pwxEx(n - 1) }])),
      }),
      step(r`Aplica la regla del cociente, $\frac{u'v - uv'}{v^{2}}$.`, r`f'(x) = \frac{\frac{1}{x\ln ${b}}\cdot ${pwx(n)} - ${lg(b, 'x')}\cdot ${fmt.terms([[n, pwx(n - 1)]])}}{\left(${pwx(n)}\right)^{2}}`),
      step(
        n === 1
          ? r`Simplifica: $\frac{1}{x\ln ${b}}\cdot x = \frac{1}{\ln ${b}}$, y el denominador queda $x^{2}$.`
          : r`Simplifica: $\frac{1}{x\ln ${b}}\cdot ${pwx(n)} = \frac{${pwx(n - 1)}}{\ln ${b}}$. Saca $${pwx(n - 1)}$ como factor común y simplifica con el denominador $x^{${2 * n}}$.`,
        r`f'(x) = ${ansTex}`,
      ),
    ],
  };
}

function combPotChain(a: number, k: number): Comb {
  const ansTex = r`${a}^{${k}x}\left(1 + ${k}x\ln ${a}\right)`;
  return {
    fTex: r`x\,${a}^{${k}x}`,
    fEx: `x*${a}^(${k}x)`,
    ansTex,
    ansEx: `${a}^(${k}x)*(1 + ${k}*x*ln(${a}))`,
    hint: r`Producto de $x$ y $${a}^{${k}x}$. Para la exponencial, cadena: $${a}^{${k}x}\ln ${a}\cdot ${k}$.`,
    steps: [
      step(r`Es un producto de $u = x$ y $v = ${a}^{${k}x}$.`, r`u = x, \qquad v = ${a}^{${k}x}`),
      step(r`Deriva cada factor. Para $v$: la misma potencia, por $\ln ${a}$ y por la derivada del exponente, $${k}$.`, r`u' = 1, \qquad v' = ${k}\cdot ${a}^{${k}x}\ln ${a}`, {
        prompt: r`¿Cuánto vale $v'$?`,
        answer: ans.expr(`${k}*${a}^(${k}x)*ln(${a})`),
      }),
      step(r`Aplica la regla del producto, $u'v + uv'$.`, r`f'(x) = ${a}^{${k}x} + x\cdot ${k}\cdot ${a}^{${k}x}\ln ${a}`),
      step(r`Saca $${a}^{${k}x}$ como factor común.`, r`f'(x) = ${ansTex}`),
    ],
  };
}

function combinada(rng: Rng, level: Level): Problem {
  const a = rng.pick(BASES);
  const b = rng.pick(BASES);
  let cb: Comb;
  if (level === 1) cb = combPotExp(1, a);
  else if (level === 2) {
    cb = rng.pick([() => combPotExp(rng.int(1, 2), a), () => combExpTrig(a, rng.bool()), () => combPotLog(rng.int(1, 3), b)])();
  } else {
    cb = rng.pick([() => combQuotExp(rng.int(1, 2), a), () => combQuotLog(rng.int(1, 2), b), () => combPotChain(a, rng.int(2, 3)), () => combPotLog(rng.int(2, 3), b)])();
  }
  return {
    variant: 'combinada',
    statement: rng.pick([r`Deriva $f(x) = ${cb.fTex}$.`, r`Halla $f'(x)$ si $f(x) = ${cb.fTex}$.`]),
    answer: ans.expr(cb.ansEx, { domain: cb.domain }),
    answerLatex: cb.ansTex,
    oracle: { kind: 'derivative', f: cb.fEx },
    seconds: level === 1 ? 70 : level === 2 ? 110 : 160,
    hints: [cb.hint, r`Recuerda: $\left(a^{x}\right)' = a^{x}\ln a$ y $\left(\log_{a} x\right)' = \frac{1}{x\ln a}$.`],
    solution: cb.steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: valor exacto de la derivada en un punto                        */
/* -------------------------------------------------------------------------- */

/** `q·ln a` en LaTeX y en el motor (q racional). */
function lnMultiple(q: Frac, a: number): { tex: string; ex: string } {
  return { tex: fmt.terms([[q, r`\ln ${a}`]]), ex: q.equals(1) ? `ln(${a})` : q.equals(-1) ? `-ln(${a})` : `(${q.toExpr()})*ln(${a})` };
}

/** `q / ln b` en LaTeX y en el motor (q racional positivo). */
function overLn(q: Frac, b: number): { tex: string; ex: string } {
  const den = q.d === 1 ? r`\ln ${b}` : r`${q.d}\ln ${b}`;
  const sign = q.sign() < 0 ? '-' : '';
  return { tex: r`${sign}\frac{${Math.abs(q.n)}}{${den}}`, ex: `(${q.toExpr()})/ln(${b})` };
}

function enUnPunto(rng: Rng, level: Level): Problem {
  const a = rng.pick(BASES);
  const useLog = level === 3 || (level === 2 && rng.bool(0.4));
  if (!useLog) {
    if (level === 1) {
      const c = rng.pick([1, 2, 3, 5, -2]);
      const x0 = rng.pick([-2, -1, 2, 3]);
      const coef = Frac.of(c).mul(Frac.of(a).pow(x0));
      const v = lnMultiple(coef, a);
      const fTex = r`${c === 1 ? '' : `${c}\\cdot `}${a}^{x}`;
      return {
        variant: 'en-un-punto',
        statement: r`Si $f(x) = ${fTex}$, calcula $f'(${x0})$. Da el valor exacto (con $\ln ${a}$, sin aproximar).`,
        answer: ans.exact(v.ex),
        answerLatex: v.tex,
        oracle: { kind: 'derivative', f: `${cEx(c)}${a}^x`, at: x0 },
        seconds: 80,
        hints: [r`Primero deriva: $\frac{d}{dx}\,${a}^{x} = ${a}^{x}\ln ${a}$. Sustituye $x = ${x0}$ al final.`, r`Calcula $${pw(a, x0)}$ con cuidado${x0 < 0 ? ' (un exponente negativo es un recíproco)' : ''} y multiplícalo por el coeficiente.`],
        solution: [
          step(r`Deriva: la misma exponencial por $\ln ${a}$${c === 1 ? '' : ' (el coeficiente se queda)'}.`, r`f'(x) = ${c === 1 ? '' : `${c}\\cdot `}${a}^{x}\ln ${a}`, {
            prompt: r`¿Cuánto vale $${pw(a, x0)}$?`,
            answer: ans.frac(Frac.of(a).pow(x0)),
          }),
          step(r`Sustituye $x = ${x0}$.`, r`f'(${x0}) = ${c === 1 ? '' : `${c}\\cdot `}${pw(a, x0)}\ln ${a} = ${v.tex}`),
        ],
      };
    }
    // nivel 2: a^{kx+b} en un punto donde el exponente vale un entero pequeño
    const k = rng.intNZ(-3, 3);
    const x0 = rng.int(-1, 2);
    const m0 = rng.int(-1, 2);
    const bb = m0 - k * x0;
    const g = Poly.of(k, bb);
    const q = Frac.of(k).mul(Frac.of(a).pow(m0));
    const v = lnMultiple(q, a);
    const pre = k === 1 ? '' : k === -1 ? '-' : `${k}\\cdot `;
    const powM = m0 === 1 ? String(a) : `${a}^{${m0}}`;
    return {
      variant: 'en-un-punto',
      statement: r`Si $f(x) = ${a}^{${g.toLatex('x')}}$, calcula $f'(${x0})$. Da el valor exacto (con $\ln ${a}$, sin aproximar).`,
      answer: ans.exact(v.ex),
      answerLatex: v.tex,
      oracle: { kind: 'derivative', f: `${a}^(${g.toExpr('x')})`, at: x0 },
      seconds: 110,
      hints: [r`Cadena: $\frac{d}{dx}\,${a}^{g(x)} = ${a}^{g(x)}\ln ${a}\cdot g'(x)$. Sustituye $x = ${x0}$ al final.`, r`Calcula el exponente $g(${x0})$ y la derivada $g'(${x0}) = ${k}$.`],
      solution: [
        step(r`Deriva con la regla de la cadena: la misma potencia, por $\ln ${a}$ y por la derivada del exponente, $${k}$.`, r`f'(x) = ${fmt.coef(k, r`${a}^{${g.toLatex('x')}}\ln ${a}`)}`, {
          prompt: r`¿Cuánto vale el exponente $${g.toLatex('x')}$ cuando $x = ${x0}$?`,
          answer: ans.num(m0),
        }),
        step(r`Sustituye $x = ${x0}$: el exponente vale $${m0}$.`, r`f'(${x0}) = ${pre}${powM}\ln ${a}`),
        step(r`Calcula el coeficiente de $\ln ${a}$: $${pre}${powM} = ${fmt.num(q)}$.`, r`f'(${x0}) = ${v.tex}`),
      ],
    };
  }
  // logaritmo
  const b = rng.pick(BASES);
  if (level === 2) {
    const m = rng.int(1, 2);
    const x0 = b ** m;
    const c = rng.pick([1, 2, 3]);
    const q = Frac.of(c, x0);
    const v = overLn(q, b);
    return {
      variant: 'en-un-punto',
      statement: r`Si $f(x) = ${c === 1 ? '' : `${c}`}${lg(b, 'x')}$, calcula $f'(${x0})$. Da el valor exacto (con $\ln ${b}$, sin aproximar).`,
      answer: ans.exact(v.ex),
      answerLatex: v.tex,
      oracle: { kind: 'derivative', f: `${cEx(c)}log_${b}(x)`, at: x0 },
      seconds: 80,
      hints: [r`$\frac{d}{dx}\log_{${b}} x = \frac{1}{x\ln ${b}}$. Sustituye $x = ${x0}$ al final.`, r`El coeficiente ${c === 1 ? '(que es $1$)' : `$${c}$`} se queda multiplicando.`],
      solution: [
        step(r`Deriva con $\frac{d}{dx}\log_{${b}} x = \frac{1}{x\ln ${b}}$${c === 1 ? '' : ' (el coeficiente se queda)'}.`, r`f'(x) = ${c === 1 ? '' : `${c}\\cdot `}\frac{1}{x\ln ${b}}`, {
          prompt: r`Cuando $x = ${x0}$, el denominador $x\ln ${b}$ es un número por $\ln ${b}$. ¿Qué número es?`,
          answer: ans.num(x0),
        }),
        step(r`Sustituye $x = ${x0}$${c === 1 ? '' : r` y multiplica por el coeficiente $${c}$`}.`, r`f'(${x0}) = ${c === 1 ? '' : `${c}\\cdot `}\frac{1}{${x0}\ln ${b}} = ${v.tex}`),
      ],
    };
  }
  // nivel 3: log_b(x² + s) en x0 con x0² + s = b^m
  const m = rng.int(1, 2);
  let x0 = rng.intNZ(-3, 3);
  let s = b ** m - x0 * x0;
  for (let i = 0; i < 50 && s === 0; i++) {
    x0 = rng.intNZ(-3, 3);
    s = b ** m - x0 * x0;
  }
  const g = Poly.of(1, 0, s);
  const q = Frac.of(2 * x0, b ** m);
  const v = overLn(q, b);
  return {
    variant: 'en-un-punto',
    statement: r`Si $f(x) = ${lg(b, g.toLatex('x'))}$, calcula $f'(${x0})$. Da el valor exacto (con $\ln ${b}$, sin aproximar).`,
    answer: ans.exact(v.ex),
    answerLatex: v.tex,
    oracle: { kind: 'derivative', f: `log_${b}(${g.toExpr('x')})`, at: x0 },
    seconds: 120,
    hints: [r`$\frac{d}{dx}\log_{${b}} g = \frac{g'}{g\,\ln ${b}}$ con $g(x) = ${g.toLatex('x')}$. Sustituye $x = ${x0}$ al final.`, r`Calcula $g(${x0})$: es una potencia de $${b}$.`],
    solution: [
      step(r`Deriva con $\frac{d}{dx}\log_{${b}} g = \frac{g'}{g\,\ln ${b}}$.`, r`f'(x) = \frac{${g.deriv().toLatex('x')}}{\left(${g.toLatex('x')}\right)\ln ${b}}`, {
        prompt: r`¿Cuánto vale el argumento del logaritmo, $${g.toLatex('x')}$, cuando $x = ${x0}$?`,
        answer: ans.num(b ** m),
      }),
      step(r`Sustituye $x = ${x0}$: el numerador vale $${2 * x0}$ y $g(${x0}) = ${b ** m}$.`, r`f'(${x0}) = \frac{${2 * x0}}{${b ** m}\ln ${b}}`),
      step(r`Simplifica la fracción.`, r`f'(${x0}) = ${v.tex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'derivacion-avanzada/exponenciales-base-a',

  lesson: {
    intro: r`La derivada de $e^{x}$ es ella misma, pero las demás bases traen un factor extra: $\frac{d}{dx}a^{x} = a^{x}\ln a$ (con $a > 0$ y $a \neq 1$). Con logaritmos pasa algo parecido: $\frac{d}{dx}\log_{a} x = \frac{1}{x\ln a}$ para $x > 0$. Las dos fórmulas salen de reescribir con la base $e$: $a^{x} = e^{x\ln a}$ y $\log_{a} x = \frac{\ln x}{\ln a}$. Si el exponente o el argumento es una función $g(x)$, la regla de la cadena agrega $g'(x)$.`,

    visual: {
      text: r`Las tres curvas pasan por \rojo{$(0,1)$}, pero se inclinan distinto ahí. La tangente en ese punto tiene pendiente $\ln a$: para \azul{$2^{x}$} es $\ln 2 \approx 0.69$, para \verde{$e^{x}$} es exactamente $1$ y para \naranja{$3^{x}$} es $\ln 3 \approx 1.10$. Por eso la derivada de $a^{x}$ es la función por una constante, $\ln a$: la curva sigue siendo «proporcional a su propia pendiente», con un factor distinto según la base.

La tabla resume las cuatro reglas. En todas aparece $\ln a$: multiplica en las exponenciales y **divide** en los logaritmos.`,
      figures: [
        {
          figure: graph({
            x: [-2, 2],
            y: [-1, 5],
            fns: [
              { expr: '2^x', color: 'azul', label: r`2^{x}` },
              { expr: 'e^x', color: 'verde', label: r`e^{x}` },
              { expr: '3^x', color: 'naranja', label: r`3^{x}` },
              { expr: '1 + ln(2)*x', color: 'azul', dashed: true, domain: [-1.2, 1.5] },
              { expr: '1 + x', color: 'verde', dashed: true, domain: [-1.2, 1.5] },
              { expr: '1 + ln(3)*x', color: 'naranja', dashed: true, domain: [-1.2, 1.5] },
            ],
            points: [{ x: 0, y: 1, color: 'rojo', label: r`(0, 1)` }],
            alt: 'Tres curvas exponenciales que crecen y pasan por el punto cero coma uno: azul dos a la equis, verde e a la equis y naranja tres a la equis. Cada una tiene su recta tangente punteada en ese punto; la naranja es la más inclinada y la azul la menos inclinada.',
          }),
          caption: r`Pendientes en $(0,1)$: \azul{$\ln 2 \approx 0.69$}, \verde{$1$} y \naranja{$\ln 3 \approx 1.10$}.`,
        },
        {
          figure: table({
            headers: [r`Función`, r`Derivada`],
            rows: [
              [r`$a^{x}$`, r`$a^{x}\,\ln a$`],
              [r`$a^{g(x)}$`, r`$a^{g(x)}\,\ln a\cdot g'(x)$`],
              [r`$\log_{a} x$`, r`$\dfrac{1}{x\,\ln a}$`],
              [r`$\log_{a} g(x)$`, r`$\dfrac{g'(x)}{g(x)\,\ln a}$`],
            ],
            alt: 'Tabla con cuatro funciones y su derivada: a a la equis, a elevada a g de equis, logaritmo en base a de equis y logaritmo en base a de g de equis.',
          }),
          caption: r`El factor $\ln a$ multiplica en las exponenciales y divide en los logaritmos.`,
        },
      ],
    },

    auditory: {
      script:
        'Ya sabes que la derivada de e a la equis es ella misma. Para otra base, por ejemplo dos a la equis, hay un factor extra: el logaritmo natural de la base. La derivada de dos a la equis es dos a la equis por logaritmo natural de dos. Y en general, la derivada de a a la equis es a a la equis por logaritmo natural de a. ' +
        'Si el exponente es otra función, se aplica la regla de la cadena: la misma potencia, por logaritmo natural de a, por la derivada del exponente. ' +
        'Con logaritmos ocurre lo contrario: la derivada del logaritmo en base a de equis es uno entre equis por logaritmo natural de a. Aquí el logaritmo natural de a divide, no multiplica. ' +
        'Por qué sale así: dos a la equis es lo mismo que e elevado a equis por logaritmo natural de dos, y el logaritmo en base a es el logaritmo natural entre el logaritmo natural de a. Ese número es una constante, y por eso aparece multiplicando o dividiendo.',
      mnemonic: 'Exponencial: multiplica por ln a. Logaritmo: divide entre ln a.',
      selfTalk: '¿Por qué la derivada de e a la equis no lleva el factor logaritmo natural, pero la de dos a la equis sí?',
    },

    reading: {
      text: r`**Definición.** Para una base $a > 0$, $a \neq 1$:
$$\frac{d}{dx}\,a^{x} = a^{x}\ln a, \qquad \frac{d}{dx}\log_{a} x = \frac{1}{x\ln a}\quad (x > 0).$$
Se obtienen reescribiendo en la base $e$: $a^{x} = e^{x\ln a}$ y $\log_{a} x = \frac{\ln x}{\ln a}$, donde $\ln a$ es una constante. Con la regla de la cadena,
$$\frac{d}{dx}\,a^{g(x)} = a^{g(x)}\ln a\cdot g'(x), \qquad \frac{d}{dx}\log_{a} g(x) = \frac{g'(x)}{g(x)\,\ln a}\quad (g(x) > 0).$$

**Procedimiento.**

1. Identifica si la variable está en el **exponente** (exponencial) o en el **argumento** de un logaritmo.
2. Deriva lo de adentro, $g'(x)$.
3. Escribe la función original por $\ln a$ y por $g'(x)$ (exponencial), o $\frac{g'}{g}$ dividido entre $\ln a$ (logaritmo).
4. Si hay productos o cocientes con otras funciones, combina con las reglas del producto y del cociente.

**Notas.**

- Para $a = e$ se tiene $\ln e = 1$ y se recuperan $\left(e^{x}\right)' = e^{x}$ y $\left(\ln x\right)' = \frac{1}{x}$.
- No confundas $a^{x}$ (base constante) con $x^{n}$ (exponente constante): $\left(x^{n}\right)' = n\,x^{n-1}$ es otra regla.
- $\ln a$ es un **número** (por ejemplo $\ln 2 \approx 0.693$), no una función de $x$.`,
      terms: [
        { term: 'Cambio de base', def: r`Fórmula $\log_{a} x = \frac{\ln x}{\ln a}$, que reescribe cualquier logaritmo con el logaritmo natural.` },
        { term: 'Función exponencial de base a', def: r`Función $f(x) = a^{x}$, con $a > 0$ y $a \neq 1$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $a$ (la base) y $h$ (el punto donde se traza la tangente a $y = a^{x}$). **Predice** antes de mover: si aumentas $h$, ¿la pendiente aumenta o disminuye? Mira las lecturas: la altura $a^{h}$, la pendiente y el cociente pendiente ÷ altura. Mueve $h$ con una base fija: ¿qué le pasa a ese cociente? Cambia la base: ¿con qué número coincide el cociente? Verifícalo con una calculadora.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 1.5, max: 4, step: 0.5, value: 2 },
          { name: 'h', label: 'h', min: -1, max: 1.5, step: 0.5, value: 1 },
        ],
        graph: graph({
          x: [-2, 3],
          y: [-1, 10],
          fns: [
            { expr: 'a^x', color: 'azul' },
            { expr: 'a^h + a^h*ln(a)*(x - h)', color: 'verde' },
          ],
          points: [{ x: 'h', y: 'a^h', color: 'rojo' }],
          alt: 'Curva azul a elevada a equis, con un punto rojo y la recta verde tangente a la curva en ese punto.',
        }),
        readouts: [
          { label: r`Altura $a^{h}$`, expr: 'a^h', decimals: 3 },
          { label: r`Pendiente de la tangente $a^{h}\ln a$`, expr: 'a^h*ln(a)', decimals: 3 },
          { label: r`Pendiente ÷ altura`, expr: 'ln(a)', decimals: 3 },
        ],
        prompt: r`La recta \verde{verde} es la tangente en el punto \rojo{rojo}. El cociente pendiente ÷ altura no depende de $h$: vale $\ln a$.`,
      },
    },

    formulas: [
      r`\frac{d}{dx}\,a^{x} = a^{x}\ln a`,
      r`\frac{d}{dx}\,a^{g(x)} = a^{g(x)}\ln a\cdot g'(x)`,
      r`\frac{d}{dx}\log_{a} x = \frac{1}{x\ln a}`,
      r`\frac{d}{dx}\log_{a} g(x) = \frac{g'(x)}{g(x)\ln a}`,
      r`a^{x} = e^{x\ln a}, \qquad \log_{a} x = \frac{\ln x}{\ln a}`,
    ],

    mistakes: [
      {
        wrong: r`$\frac{d}{dx}\,3^{x} = x\cdot 3^{x-1}$`,
        right: r`$\frac{d}{dx}\,3^{x} = 3^{x}\ln 3$`,
        why: r`La regla de la potencia sirve cuando la **base** es la variable y el exponente es constante. En $3^{x}$ la variable está en el exponente.`,
      },
      {
        wrong: r`$\frac{d}{dx}\,2^{x} = 2^{x}$`,
        right: r`$\frac{d}{dx}\,2^{x} = 2^{x}\ln 2$`,
        why: r`Solo $e^{x}$ es su propia derivada, porque $\ln e = 1$. Con cualquier otra base aparece el factor $\ln a$.`,
      },
      {
        wrong: r`$\frac{d}{dx}\log_{2} x = \frac{1}{x}$`,
        right: r`$\frac{d}{dx}\log_{2} x = \frac{1}{x\ln 2}$`,
        why: r`$\log_{2} x = \frac{\ln x}{\ln 2}$ y $\ln 2$ es una constante que queda dividiendo. Solo el logaritmo natural da $\frac{1}{x}$ a secas.`,
      },
    ],

    realWorld: r`Las exponenciales de base distinta de $e$ aparecen al duplicar o triplicar en cada periodo (bacterias que se duplican cada hora: $2^{t}$); la derivada $2^{t}\ln 2$ da la rapidez de crecimiento. Los logaritmos en base $10$ y $2$ se usan en decibeles, pH y bits de información.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'logaritmo':
        return logaritmo(rng, level);
      case 'combinada':
        return combinada(rng, level);
      case 'en-un-punto':
        return enUnPunto(rng, level);
      default:
        return exponencial(rng, level);
    }
  },
});
