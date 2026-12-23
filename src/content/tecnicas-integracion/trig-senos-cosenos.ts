/**
 * Integrales de potencias de seno y coseno: ∫ sen^m(kx)·cos^n(kx) dx.
 * Potencia impar (separar un factor y sustituir), potencias pares (reducción de potencias),
 * integrales definidas y elección de la estrategia.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { F, LEAD_INT, antiTraps, fnEx, fnTex, powTerms, sumEx, sumTex, type Term } from './_tecnicas-integracion-a';

const VARIANTS = ['potencia-impar', 'potencias-pares', 'definida', 'elegir-estrategia'] as const;
type Variant = (typeof VARIANTS)[number];

const ONE_MINUS_U2 = Poly.of(-1, 0, 1); // 1 − u²

/** sen^m(kx)·cos^n(kx) en LaTeX (omite los exponentes cero). */
function productTex(m: number, n: number, k: number): string {
  const parts: string[] = [];
  if (m > 0) parts.push(fnTex('sen', k, m));
  if (n > 0) parts.push(fnTex('cos', k, n));
  return parts.join(r`\,`);
}

function productEx(m: number, n: number, k: number): string {
  const parts: string[] = [];
  if (m > 0) parts.push(fnEx('sen', k, m));
  if (n > 0) parts.push(fnEx('cos', k, n));
  return parts.join('*');
}

/** (1 − u²)^j en LaTeX. */
const pythTex = (j: number): string => (j === 0 ? '' : j === 1 ? r`\left(1 - u^{2}\right)` : r`\left(1 - u^{2}\right)^{${j}}`);
const uPow = (n: number): string => (n === 0 ? '' : n === 1 ? 'u' : `u^{${n}}`);

/* -------------------------------------------------------------------------- */
/*  Variante 1: una potencia impar                                             */
/* -------------------------------------------------------------------------- */

/** Pares (m, n) con exactamente una potencia impar. */
const ODD_POOL: Record<Level, [number, number][]> = {
  1: [[3, 0], [0, 3], [1, 2], [2, 1], [1, 4], [4, 1]],
  2: [[3, 2], [2, 3], [5, 0], [0, 5], [3, 4], [4, 3], [1, 4], [4, 1], [5, 2], [2, 5], [3, 2], [2, 3]],
  3: [[3, 2], [2, 3], [5, 0], [0, 5], [3, 4], [4, 3], [5, 2], [2, 5], [3, 0], [0, 3], [1, 4], [4, 1]],
};

function potenciaImpar(rng: Rng, level: Level): Problem {
  const [m, n] = rng.pick(ODD_POOL[level]);
  const k = level === 3 ? rng.pick([2, 3, 4]) : 1;
  const sinOdd = m % 2 === 1;
  const j = ((sinOdd ? m : n) - 1) / 2; // (1 − u²)^j
  const other = sinOdd ? n : m; // exponente par de la otra función
  const P = ONE_MINUS_U2.pow(j).mul(Poly.monomial(1, other));
  const Q = P.integ();
  const uName = sinOdd ? 'cos' : 'sen';
  const scale = sinOdd ? F(-1, k) : F(1, k);
  const mk = (jj: number) => ({ tex: fnTex(uName, k, jj), ex: fnEx(uName, k, jj) });
  const terms: Term[] = powTerms(Q, scale, mk, 'asc');
  const answerEx = sumEx(terms);
  const integrand = productTex(m, n, k);
  const f = productEx(m, n, k);
  const kx = k === 1 ? 'x' : `${k}x`;
  const uDef = sinOdd ? r`u = ${fnTex('cos', k)}` : r`u = ${fnTex('sen', k)}`;
  const duDef = sinOdd ? r`\dd u = -${k === 1 ? '' : k}${fnTex('sen', k)}\,\dd x` : r`\dd u = ${k === 1 ? '' : k}${fnTex('cos', k)}\,\dd x`;
  const keep = sinOdd ? fnTex('sen', k) : fnTex('cos', k);
  const oddPow = sinOdd ? m : n;
  const oddFn = sinOdd ? 'sen' : 'cos';
  const evenFn = sinOdd ? 'cos' : 'sen';
  const evenFnTex = (e: number): string => (e === 0 ? '' : fnTex(evenFn, k, e));
  const pref = sinOdd ? (k === 1 ? '-' : r`-\frac{1}{${k}}`) : k === 1 ? '' : r`\frac{1}{${k}}`;
  const sep = oddPow === 1 ? '' : fnTex(oddFn, k, oddPow - 1);
  const afterSep = [sep, evenFnTex(other)].filter(Boolean).join(r`\,`);
  const rewritten = [j === 0 ? '' : r`\left(1 - ${sinOdd ? fnTex('cos', k, 2) : fnTex('sen', k, 2)}\right)${j > 1 ? `^{${j}}` : ''}`, evenFnTex(other)].filter(Boolean).join(r`\,`);

  const solution = [
    step(
      r`${sinOdd ? 'El exponente de $\\sen$' : 'El exponente de $\\cos$'} es impar (${oddPow}) y el otro es par. Separa un factor $${keep}$ para formar el diferencial de la sustitución.`,
      r`${integrand} = ${afterSep === '' ? '' : afterSep + r`\,`}${keep}`,
    ),
    ...(j > 0
      ? [
          step(
            r`Con la identidad $${sinOdd ? r`\sen^{2}\theta = 1 - \cos^{2}\theta` : r`\cos^{2}\theta = 1 - \sen^{2}\theta`}$ escribe las potencias pares restantes de ${sinOdd ? '$\\sen$' : '$\\cos$'} en términos de ${sinOdd ? '$\\cos$' : '$\\sen$'}.`,
            r`\int ${integrand}\,\dd x = \int ${rewritten}\,${keep}\,\dd x`,
          ),
        ]
      : []),
    step(
      r`Sustituye $${uDef}$, de modo que $${duDef}$${k === 1 && sinOdd ? '' : r`, es decir, $${keep}\,\dd x = ${sinOdd ? '-' : ''}${k === 1 ? '' : r`\frac{1}{${k}}`}\dd u$`}.`,
      r`\int ${integrand}\,\dd x = ${pref}\int ${pythTex(j)}${uPow(other)}${j === 0 && other === 0 ? '1' : ''}\,\dd u`,
      j > 0
        ? { prompt: r`Con $${sinOdd ? r`u = ${fnTex('cos', k)}` : r`u = ${fnTex('sen', k)}`}$, desarrolla el polinomio $${pythTex(j)}${uPow(other)}$ en $u$.`, answer: ans.expr(P.toExpr('u'), { form: 'expanded', vars: ['u'] }) }
        : undefined,
    ),
    step(
      r`Integra el polinomio en $u$ con la regla de la potencia.`,
      r`${pref}\int \left(${P.toLatex('u')}\right)\dd u = ${pref}\left(${Q.toLatex('u')}\right) + C`,
      { prompt: r`¿Cuál es la antiderivada de $${P.toLatex('u')}$ respecto a $u$ (sin constante)?`, answer: ans.expr(Q.toExpr('u'), { vars: ['u'] }) },
    ),
    step(
      r`Regresa a $x$ sustituyendo $u = ${fnTex(uName, k)}$ y distribuye el factor.`,
      r`\int ${integrand}\,\dd x = ${sumTex(terms)} + C`,
    ),
  ];

  const flipped = sumEx(powTerms(Q, scale.neg(), mk, 'asc'));
  const noK = sumEx(powTerms(Q, scale.mul(k), mk, 'asc'));
  return {
    variant: 'potencia-impar',
    statement: rng.pick(LEAD_INT)(integrand),
    answer: ans.antiderivative(answerEx),
    oracle: { kind: 'antiderivative', f },
    seconds: level === 1 ? 90 : level === 2 ? 130 : 170,
    hints: [
      r`Una potencia es impar: sepárale un factor $${keep}$ y convierte las potencias pares restantes con $\sen^{2} + \cos^{2} = 1$.`,
      r`Después sustituye $${uDef}$: ${sinOdd ? r`$\dd u = -${k === 1 ? '' : k}\sen${k === 1 ? ' x' : `(${kx})`}\,\dd x$` : r`$\dd u = ${k === 1 ? '' : k}\cos${k === 1 ? ' x' : `(${kx})`}\,\dd x$`}.`,
    ],
    solution,
    traps: antiTraps(answerEx, [
      { expr: flipped, message: sinOdd ? r`Cuida el signo: con $u = \cos x$, $\dd u = -\sen x\,\dd x$, así que aparece un signo menos.` : r`Revisa el signo al regresar a $x$.` },
      ...(k > 1 ? [{ expr: noK, message: r`Falta dividir entre $${k}$: al sustituir $u = ${fnTex(uName, k)}$ el diferencial lleva el factor $${k}$.` }] : []),
    ]),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: potencias pares (reducción de potencias)                       */
/* -------------------------------------------------------------------------- */

interface EvenCase {
  id: string;
  m: number;
  n: number;
  /** Desarrollo en cosenos de múltiplos de θ: [coeficiente, múltiplo] (múltiplo 0 = constante). */
  expand: [Frac, number][];
  /** Pasos de reducción en texto. */
  how: string;
}

const EVEN_CASES: EvenCase[] = [
  { id: 'sen2', m: 2, n: 0, expand: [[F(1, 2), 0], [F(-1, 2), 2]], how: r`Usa $\sen^{2}\theta = \frac{1 - \cos 2\theta}{2}$.` },
  { id: 'cos2', m: 0, n: 2, expand: [[F(1, 2), 0], [F(1, 2), 2]], how: r`Usa $\cos^{2}\theta = \frac{1 + \cos 2\theta}{2}$.` },
  { id: 'sen4', m: 4, n: 0, expand: [[F(3, 8), 0], [F(-1, 2), 2], [F(1, 8), 4]], how: r`Escribe $\sen^{4}\theta = \left(\sen^{2}\theta\right)^{2} = \left(\frac{1 - \cos 2\theta}{2}\right)^{2}$, desarrolla y vuelve a reducir $\cos^{2} 2\theta = \frac{1 + \cos 4\theta}{2}$.` },
  { id: 'cos4', m: 0, n: 4, expand: [[F(3, 8), 0], [F(1, 2), 2], [F(1, 8), 4]], how: r`Escribe $\cos^{4}\theta = \left(\cos^{2}\theta\right)^{2} = \left(\frac{1 + \cos 2\theta}{2}\right)^{2}$, desarrolla y vuelve a reducir $\cos^{2} 2\theta = \frac{1 + \cos 4\theta}{2}$.` },
  { id: 'sen2cos2', m: 2, n: 2, expand: [[F(1, 8), 0], [F(-1, 8), 4]], how: r`Usa $\sen\theta\cos\theta = \frac{\sen 2\theta}{2}$, así que $\sen^{2}\theta\cos^{2}\theta = \frac{\sen^{2} 2\theta}{4}$, y reduce $\sen^{2} 2\theta = \frac{1 - \cos 4\theta}{2}$.` },
];

function potenciasPares(rng: Rng, level: Level): Problem {
  const pool = level === 1 ? EVEN_CASES.slice(0, 2) : level === 2 ? EVEN_CASES : EVEN_CASES.slice(2);
  const cs = rng.pick(pool);
  const k = level === 1 ? 1 : level === 2 ? (cs.m + cs.n === 2 ? rng.pick([1, 2, 3]) : 1) : rng.pick([1, 2, 3]);
  const mult = level === 3 ? rng.pick([1, 2, 4, 8]) : 1;
  const { m, n } = cs;
  const base = productTex(m, n, k);
  const integrand = mult === 1 ? base : r`${mult}${base}`;
  const f = `${mult === 1 ? '' : `${mult}*`}${productEx(m, n, k)}`;
  // Desarrollo: θ = kx
  const expTerms: { c: Frac; tex: string }[] = cs.expand.map(([c, mu]) => ({ c: c.mul(mult), tex: mu === 0 ? '' : fnTex('cos', mu * k) }));
  const expandTex = fmt.terms(expTerms.map((t) => [t.c, t.tex] as const));
  // Antiderivada: (1/k)·[c0·kx + Σ c·sen(μ k x)/μ]
  const terms: Term[] = [];
  for (const [c, mu] of cs.expand) {
    if (mu === 0) terms.push({ c: c.mul(mult), tex: 'x', ex: 'x' });
    else terms.push({ c: c.mul(mult).div(mu * k), tex: fnTex('sen', mu * k), ex: fnEx('sen', mu * k) });
  }
  const answerEx = sumEx(terms);
  const firstSin = cs.expand.find(([, mu]) => mu !== 0)!;
  const arg = firstSin[1] * k;
  const integTerms = fmt.terms(
    cs.expand.map(([c, mu]) => (mu === 0 ? ([c.mul(mult), 'x'] as const) : ([c.mul(mult).div(mu * k), fnTex('sen', mu * k)] as const))),
  );
  const thetaNote = k === 1 ? '' : r` (aquí $\theta = ${k}x$)`;

  const solution = [
    step(
      r`Las dos potencias son pares: no se puede separar un factor. Hay que **reducir las potencias** con las fórmulas del ángulo doble${thetaNote}. ${cs.how}`,
      r`${base} = ${fmt.terms(cs.expand.map(([c, mu]) => [c, mu === 0 ? '' : fnTex('cos', mu * k)] as const))}`,
    ),
    step(
      r`Ahora el integrando es una suma de cosenos de múltiplos de $x$ ${mult === 1 ? '' : `(se multiplica todo por $${mult}$) `}y se integra término a término.`,
      r`\int ${integrand}\,\dd x = \int \left(${expandTex}\right)\dd x`,
    ),
    step(
      r`Recuerda $\int \cos(ax)\,\dd x = \frac{\sen(ax)}{a}$ y $\int c\,\dd x = c\,x$: ${arg === 1 ? '' : r`el coeficiente de cada seno se divide entre su frecuencia.`}`,
      r`\int ${integrand}\,\dd x = ${integTerms} + C`,
      {
        prompt: r`¿Cuánto vale $\int \cos(${arg === 1 ? '' : arg}x)\,\dd x$ (sin constante)?`,
        answer: ans.expr(arg === 1 ? 'sin(x)' : `sin(${arg}x)/${arg}`, { vars: ['x'] }),
      },
    ),
  ];
  const wrongSign = sumEx(cs.expand.map(([c, mu]) => (mu === 0 ? { c: c.mul(mult), tex: '', ex: 'x' } : { c: c.mul(mult).div(mu * k).neg(), tex: '', ex: fnEx('sen', mu * k) })));
  const noFreq = sumEx(cs.expand.map(([c, mu]) => (mu === 0 ? { c: c.mul(mult), tex: '', ex: 'x' } : { c: c.mul(mult), tex: '', ex: fnEx('sen', mu * k) })));
  return {
    variant: 'potencias-pares',
    statement: rng.pick(LEAD_INT)(integrand),
    answer: ans.antiderivative(answerEx),
    oracle: { kind: 'antiderivative', f },
    seconds: level === 1 ? 80 : level === 2 ? 130 : 180,
    hints: [
      r`Como las potencias son pares, reduce el grado con $\sen^{2}\theta = \frac{1 - \cos 2\theta}{2}$ y $\cos^{2}\theta = \frac{1 + \cos 2\theta}{2}$ (y vuelve a aplicarlas si queda un cuadrado).`,
      r`Después integra cada coseno: al integrar $\cos(ax)$ aparece el factor $\frac{1}{a}$.`,
    ],
    solution,
    traps: antiTraps(answerEx, [
      { expr: wrongSign, message: r`Cuida el signo de los términos con seno: depende de si la potencia es de $\sen$ o de $\cos$.` },
      { expr: noFreq, message: r`Al integrar $\cos(ax)$ debes dividir entre $a$: el seno de un ángulo múltiplo lleva el factor $\frac{1}{a}$.` },
    ]),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: integrales definidas                                           */
/* -------------------------------------------------------------------------- */

function definida(rng: Rng, level: Level): Problem {
  const odd = level === 1 ? rng.bool(0.6) : rng.bool(0.55);
  if (odd) return definidaImpar(rng, level);
  return definidaPar(rng, level);
}

function definidaImpar(rng: Rng, level: Level): Problem {
  const pool: [number, number][] =
    level === 1 ? [[3, 0], [0, 3], [1, 2], [2, 1]] : level === 2 ? [[3, 0], [0, 3], [5, 0], [3, 2], [2, 3], [1, 4], [4, 1], [0, 5]] : [[3, 2], [2, 3], [5, 2], [2, 5], [3, 4], [4, 3], [5, 0], [1, 4], [4, 1]];
  const [m, n] = rng.pick(pool);
  const sinOdd = m % 2 === 1;
  // Límite superior: π/2 siempre; π solo con sen^m (n = 0, m impar), pues cos impar sobre [0, π] da 0.
  const wide = sinOdd && n === 0 && level >= 2 && rng.bool(0.4);
  const j = ((sinOdd ? m : n) - 1) / 2;
  const other = sinOdd ? n : m;
  const P = ONE_MINUS_U2.pow(j).mul(Poly.monomial(1, other));
  const Q = P.integ();
  const lo = sinOdd ? 1 : 0; // u en x = 0
  const hi = sinOdd ? (wide ? -1 : 0) : 1; // u en el límite superior
  const val = sinOdd ? Q.eval(lo).sub(Q.eval(hi)) : Q.eval(hi).sub(Q.eval(lo)); // ∫ P du con el signo ya aplicado
  const integrand = productTex(m, n, 1);
  const upperTex = wide ? r`\pi` : r`\frac{\pi}{2}`;
  const upperEx = wide ? 'pi' : 'pi/2';
  const uName = sinOdd ? 'cos' : 'sen';
  const keep = sinOdd ? r`\sen x` : r`\cos x`;
  const uDef = sinOdd ? r`u = \cos x,\quad \dd u = -\sen x\,\dd x` : r`u = \sen x,\quad \dd u = \cos x\,\dd x`;
  const evenOther = other === 0 ? '' : fnTex(sinOdd ? 'cos' : 'sen', 1, other);
  const rewritten = [j === 0 ? '' : r`\left(1 - ${fnTex(uName, 1, 2)}\right)${j > 1 ? `^{${j}}` : ''}`, evenOther].filter(Boolean).join(r`\,`);
  const loLbl = lo;
  const hiLbl = hi;
  const solution = [
    step(
      r`Una de las potencias es impar: sepárale un factor $${keep}$${j > 0 ? r` y convierte el resto con la identidad pitagórica` : ''}.`,
      r`\int_{0}^{${upperTex}} ${integrand}\,\dd x = \int_{0}^{${upperTex}} ${rewritten === '' ? '' : rewritten + r`\,`}${keep}\,\dd x`,
    ),
    step(
      r`Sustituye $${uDef}$ y **cambia los límites**: cuando $x = 0$, $u = ${loLbl}$; cuando $x = ${upperTex}$, $u = ${hiLbl}$.`,
      sinOdd
        ? r`\int_{${loLbl}}^{${hiLbl}} -${pythTex(j)}${uPow(other)}\,\dd u = \int_{${hiLbl}}^{${loLbl}} ${pythTex(j)}${uPow(other)}${j === 0 && other === 0 ? '1' : ''}\,\dd u`
        : r`\int_{${loLbl}}^{${hiLbl}} ${pythTex(j)}${uPow(other)}${j === 0 && other === 0 ? '1' : ''}\,\dd u`,
      { prompt: r`Si $u = ${sinOdd ? r`\cos x` : r`\sen x`}$, ¿cuánto vale $u$ cuando $x = ${upperTex}$?`, answer: ans.num(hi) },
    ),
    step(
      r`Integra el polinomio en $u$ y evalúa en los nuevos límites (no hace falta regresar a $x$).`,
      sinOdd
        ? r`\left[${Q.toLatex('u')}\right]_{${hiLbl}}^{${loLbl}} = ${fmt.num(Q.eval(lo))} - ${fmt.paren(Q.eval(hi))} = ${fmt.num(val)}`
        : r`\left[${Q.toLatex('u')}\right]_{${loLbl}}^{${hiLbl}} = ${fmt.num(Q.eval(hi))} - ${fmt.paren(Q.eval(lo))} = ${fmt.num(val)}`,
    ),
  ];
  return {
    variant: 'definida',
    statement: r`Calcula $\displaystyle\int_{0}^{${upperTex}} ${integrand}\,\dd x$. Escribe tu respuesta como entero o como fracción simplificada.`,
    answer: ans.frac(val),
    oracle: { kind: 'integral', f: productEx(m, n, 1), a: 0, b: upperEx },
    seconds: level === 1 ? 90 : 140,
    hints: [
      r`Hay una potencia impar: sepárale un factor y sustituye $u = ${sinOdd ? r`\cos x` : r`\sen x`}$.`,
      r`Al sustituir cambia los límites: evalúa $u$ en $x = 0$ y en $x = ${upperTex}$ y ya no regreses a $x$.`,
    ],
    solution,
  };
}

function definidaPar(rng: Rng, level: Level): Problem {
  // Potencias pares: Wallis en [0, π/2]; sen^n también en [0, π] (se duplica)
  type C = { m: number; n: number };
  const pool: C[] =
    level === 1 ? [{ m: 2, n: 0 }, { m: 0, n: 2 }] : level === 2 ? [{ m: 2, n: 0 }, { m: 0, n: 2 }, { m: 4, n: 0 }, { m: 0, n: 4 }] : [{ m: 4, n: 0 }, { m: 0, n: 4 }, { m: 2, n: 2 }, { m: 2, n: 0 }, { m: 0, n: 4 }];
  const c = rng.pick(pool);
  const wide = level >= 2 && rng.bool(0.4); // [0, π]: vale para sen²ⁿ, cos²ⁿ y sen²cos²
  const cs = EVEN_CASES.find((e) => e.m === c.m && e.n === c.n)!;
  const upperTex = wide ? r`\pi` : r`\frac{\pi}{2}`;
  const upperEx = wide ? 'pi' : 'pi/2';
  // La antiderivada es (c0)x + Σ senos de múltiplos enteros de π (en π/2 y π valen 0, pues múltiplos pares de θ).
  const c0 = cs.expand.find(([, mu]) => mu === 0)![0];
  const value = c0.mul(wide ? F(1) : F(1, 2)); // coeficiente de π
  const integrand = productTex(c.m, c.n, 1);
  const base = fmt.terms(cs.expand.map(([cc, mu]) => [cc, mu === 0 ? '' : fnTex('cos', mu)] as const));
  const anti = fmt.terms(cs.expand.map(([cc, mu]) => (mu === 0 ? ([cc, 'x'] as const) : ([cc.div(mu), fnTex('sen', mu)] as const))));
  const lastMu = Math.max(...cs.expand.map(([, mu]) => mu));
  const solution = [
    step(
      r`Las dos potencias son pares: reduce con las fórmulas del ángulo doble. ${cs.how}`,
      r`${integrand} = ${base}`,
    ),
    step(
      r`Integra término a término y evalúa entre $0$ y $${upperTex}$.`,
      r`\left[${anti}\right]_{0}^{${upperTex}}`,
      { prompt: r`¿Cuánto vale $\sen(${lastMu === 2 ? (wide ? r`2\pi` : r`\pi`) : wide ? r`4\pi` : r`2\pi`})$?`, answer: ans.num(0) },
    ),
    step(
      r`En los límites, $\sen$ de un múltiplo entero de $\pi$ vale $0$ y solo queda el término con $x$.`,
      r`\int_{0}^{${upperTex}} ${integrand}\,\dd x = ${fmt.coef(c0, 'x')}\Big|_{0}^{${upperTex}} = ${fmt.coef(value, r`\pi`)}`,
    ),
  ];
  return {
    variant: 'definida',
    statement: r`Calcula el valor exacto de $\displaystyle\int_{0}^{${upperTex}} ${integrand}\,\dd x$.`,
    answer: ans.exact(ex.coef(value, 'pi')),
    oracle: { kind: 'integral', f: productEx(c.m, c.n, 1), a: 0, b: upperEx },
    seconds: level === 1 ? 80 : 130,
    hints: [
      r`Reduce las potencias con $\sen^{2}\theta = \frac{1 - \cos 2\theta}{2}$ y $\cos^{2}\theta = \frac{1 + \cos 2\theta}{2}$.`,
      r`Al evaluar, los senos de múltiplos de $\pi$ valen $0$: solo sobrevive el término con $x$.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: elegir la estrategia                                            */
/* -------------------------------------------------------------------------- */

function elegirEstrategia(rng: Rng, level: Level): Problem {
  const pool: [number, number][] = [
    [3, 2], [2, 3], [5, 2], [2, 5], [3, 0], [0, 3], [4, 0], [0, 4], [2, 2], [4, 2], [2, 4], [1, 2], [2, 1], [3, 4], [4, 3], [1, 4], [4, 1], [6, 0], [0, 6], [5, 0], [0, 5],
  ];
  const easy = pool.filter(([m, n]) => m + n <= 5);
  const [m, n] = rng.pick(level === 1 ? easy : pool);
  const integrand = productTex(m, n, 1);
  const sinOdd = m % 2 === 1;
  const cosOdd = n % 2 === 1;
  const options = [
    r`Separar un factor $\sen x$ y sustituir $u = \cos x$ (usando $\sen^{2} = 1 - \cos^{2}$ en lo demás)`,
    r`Separar un factor $\cos x$ y sustituir $u = \sen x$ (usando $\cos^{2} = 1 - \sen^{2}$ en lo demás)`,
    r`Reducir las potencias con $\sen^{2}x = \frac{1 - \cos 2x}{2}$ y $\cos^{2}x = \frac{1 + \cos 2x}{2}$`,
    r`Integrar cada factor por separado con la regla de la potencia y multiplicar los resultados`,
  ];
  const correct = sinOdd ? 0 : cosOdd ? 1 : 2;
  const why = sinOdd
    ? r`El exponente de $\sen$ ($${m}$) es impar y el de $\cos$ ($${n}$) es par.`
    : cosOdd
      ? r`El exponente de $\cos$ ($${n}$) es impar y el de $\sen$ ($${m}$) es par.`
      : r`Los dos exponentes ($${m}$ y $${n}$) son pares.`;
  const j = sinOdd ? (m - 1) / 2 : cosOdd ? (n - 1) / 2 : 0;
  const pythFn = (fn: 'sen' | 'cos'): string => (j === 0 ? '' : r`\left(1 - ${fnTex(fn, 1, 2)}\right)${j > 1 ? `^{${j}}` : ''}`);
  const result = sinOdd
    ? [pythFn('cos'), n > 0 ? fnTex('cos', 1, n) : '', r`\sen x`].filter(Boolean).join(r`\,`)
    : cosOdd
      ? [m > 0 ? fnTex('sen', 1, m) : '', pythFn('sen'), r`\cos x`].filter(Boolean).join(r`\,`)
      : '';
  const solution = [
    step(r`Fíjate en la **paridad** de los exponentes. ${why}`),
    step(
      sinOdd
        ? r`Con una potencia impar de $\sen$ se aparta un $\sen x$ y se sustituye $u = \cos x$, porque $\dd u = -\sen x\,\dd x$.`
        : cosOdd
          ? r`Con una potencia impar de $\cos$ se aparta un $\cos x$ y se sustituye $u = \sen x$, porque $\dd u = \cos x\,\dd x$.`
          : r`Si los dos exponentes son pares no hay factor que apartar; se reducen las potencias con las fórmulas del ángulo doble hasta tener cosenos de ángulos múltiplos.`,
      sinOdd || cosOdd ? r`\int ${integrand}\,\dd x = \int ${result}\,\dd x` : undefined,
    ),
    step(r`La última opción es un error frecuente: la integral de un producto **no** es el producto de las integrales.`),
  ];
  return {
    variant: 'elegir-estrategia',
    statement: r`¿Cuál es la estrategia adecuada para calcular $\displaystyle\int ${integrand}\,\dd x$?`,
    answer: ans.choice(options, correct),
    seconds: 40,
    hints: [r`Mira si algún exponente es impar. Si uno lo es, sepárale un factor; si los dos son pares, reduce las potencias.`],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                        */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'tecnicas-integracion/trig-senos-cosenos',

  lesson: {
    intro: r`Para integrar $\int \sen^{m}x\,\cos^{n}x\,\dd x$ la estrategia depende de la **paridad** de los exponentes. Si alguno es impar, se aparta un factor y se sustituye $u$ por la otra función (la que tiene exponente par). Si los dos son pares, se reducen las potencias con las fórmulas del ángulo doble hasta tener cosenos de ángulos múltiplos, que se integran directo.`,

    visual: {
      text: r`La tabla resume la decisión: mira primero cuál exponente es impar. La gráfica explica por qué funciona la reducción de potencias: \azul{$\sen^{2}x$} y \rojo{$\cos^{2}x$} oscilan alrededor de la línea \verde{$y = \frac{1}{2}$}, por eso $\sen^{2}x = \verde{\tfrac{1}{2}} - \tfrac{1}{2}\cos 2x$ y $\cos^{2}x = \verde{\tfrac{1}{2}} + \tfrac{1}{2}\cos 2x$: una constante más una onda que se integra sin problema, y la constante aporta el término \verde{$\tfrac{x}{2}$}.`,
      figures: [
        {
          figure: table({
            headers: [r`Exponentes`, r`Qué hacer`, r`Ejemplo`],
            rows: [
              [r`$\sen$ impar`, r`Aparta un $\sen x$, usa $\sen^{2} = 1 - \cos^{2}$, $u = \cos x$`, r`$\int \sen^{3}x\cos^{2}x\,\dd x$`],
              [r`$\cos$ impar`, r`Aparta un $\cos x$, usa $\cos^{2} = 1 - \sen^{2}$, $u = \sen x$`, r`$\int \sen^{2}x\cos^{3}x\,\dd x$`],
              [r`Los dos pares`, r`Reduce con $\sen^{2} = \frac{1 - \cos 2x}{2}$ y $\cos^{2} = \frac{1 + \cos 2x}{2}$`, r`$\int \sen^{4}x\,\dd x$`],
            ],
            alt: 'Tabla con tres casos: seno impar, coseno impar y ambos pares, cada uno con la acción a realizar y un ejemplo.',
          }),
          caption: r`Primero la paridad; después la técnica.`,
        },
        {
          figure: graph({
            x: [-0.3, 6.6],
            y: [-0.2, 1.25],
            piTicks: true,
            fns: [
              { expr: 'sin(x)^2', color: 'azul', label: r`\sen^{2}x` },
              { expr: 'cos(x)^2', color: 'rojo', label: r`\cos^{2}x` },
            ],
            hlines: [{ at: 0.5, color: 'verde', dashed: true, label: r`y = \tfrac{1}{2}` }],
            alt: 'Las curvas de seno al cuadrado y coseno al cuadrado oscilan entre cero y uno, cruzándose en la altura un medio; una línea punteada verde marca esa altura.',
          }),
          caption: r`Ambas oscilan alrededor de \verde{$\frac{1}{2}$}: su valor promedio es un medio.`,
        },
      ],
    },

    auditory: {
      script:
        'Cuando integras potencias de seno y coseno, lo primero que haces es mirar los exponentes y preguntarte cuál es impar. ' +
        'Si el exponente del seno es impar, separas un seno, conviertes los senos que sobran en cosenos con la identidad de Pitágoras, y sustituyes u igual al coseno. ' +
        'Si el que es impar es el del coseno, haces lo contrario: separas un coseno y sustituyes u igual al seno. ' +
        'Por qué funciona: el factor que separaste es justo la derivada de u, salvo el signo, y todo lo demás queda como un polinomio en u. ' +
        'Y si los dos exponentes son pares, no hay nada que separar. Entonces usas las fórmulas del ángulo mitad: el seno al cuadrado es un medio menos un medio del coseno de dos equis, y el coseno al cuadrado es un medio más un medio del coseno de dos equis. ' +
        'Repites hasta que solo queden cosenos de ángulos múltiplos, que se integran fácil.',
      mnemonic: 'Impar: aparta uno y sustituye. Pares: reduce la potencia.',
      selfTalk: '¿Cómo le explicarías en voz alta por qué, si el exponente del seno es impar, la sustitución correcta es u igual al coseno?',
    },

    reading: {
      text: r`**Objetivo.** Calcular $\int \sen^{m}(kx)\,\cos^{n}(kx)\,\dd x$ con $m, n \geq 0$ enteros.

**Casos.**

1. **$m$ impar.** Escribe $\sen^{m}\theta = \left(1 - \cos^{2}\theta\right)^{\frac{m-1}{2}}\sen\theta$ y sustituye $u = \cos\theta$, $\dd u = -\sen\theta\,\dd\theta$. La integral se vuelve $-\int \left(1 - u^{2}\right)^{\frac{m-1}{2}} u^{n}\,\dd u$, un polinomio.
2. **$n$ impar.** Escribe $\cos^{n}\theta = \left(1 - \sen^{2}\theta\right)^{\frac{n-1}{2}}\cos\theta$ y sustituye $u = \sen\theta$, $\dd u = \cos\theta\,\dd\theta$.
3. **$m$ y $n$ pares.** Reduce con $\sen^{2}\theta = \frac{1 - \cos 2\theta}{2}$, $\cos^{2}\theta = \frac{1 + \cos 2\theta}{2}$ y $\sen\theta\cos\theta = \frac{\sen 2\theta}{2}$ (repítelas hasta que no queden potencias).

Con $\theta = kx$ aparece además el factor $\frac{1}{k}$ de la regla de la cadena.

**Integrales definidas.** Si sustituyes, cambia los límites a los valores de $u$ y ya no regreses a $x$.

**Notas.**

- Si los dos exponentes son impares, sirve cualquiera de las dos sustituciones (conviene apartar el de menor exponente).
- $\int_0^{\pi/2}\sen^{2}x\,\dd x = \int_0^{\pi/2}\cos^{2}x\,\dd x = \frac{\pi}{4}$.
- El resultado puede tener varias formas equivalentes (por ejemplo, con $\sen 2x$ o con $\sen x\cos x$).`,
      terms: [
        { term: 'Identidad pitagórica', def: r`$\sen^{2}\theta + \cos^{2}\theta = 1$; permite cambiar una potencia par de una función por la otra.` },
        { term: 'Reducción de potencias', def: r`Fórmulas $\sen^{2}\theta = \frac{1 - \cos 2\theta}{2}$ y $\cos^{2}\theta = \frac{1 + \cos 2\theta}{2}$ que bajan el exponente a cambio de duplicar el ángulo.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $k$ y observa \azul{$\sen^{2}(kx)$} y la curva \verde{$F(x) = \frac{x}{2} - \frac{\sen(2kx)}{4k}$}, que es su antiderivada. **Predice** primero: si $k$ crece, ¿\verde{$F$} sigue la misma tendencia general (una recta de pendiente $\frac{1}{2}$ con rizos)? ¿Cuántos «escalones» aparecen en el intervalo? Comprueba que \verde{$F$} es casi plana justo donde \azul{$\sen^{2}$} vale $0$ y sube más rápido donde vale $1$. Después, en papel, integra $\sen^{3}x\cos^{2}x$ con $u = \cos x$ y deriva tu resultado para verificar.`,
      explore: {
        params: [{ name: 'k', label: 'k', min: 1, max: 4, step: 1, value: 1 }],
        graph: graph({
          x: [-0.3, 6.6],
          y: [-0.6, 3.6],
          piTicks: true,
          fns: [
            { expr: 'sin(k*x)^2', color: 'azul', label: r`\sen^{2}(kx)` },
            { expr: 'x/2 - sin(2*k*x)/(4*k)', color: 'verde', label: r`F` },
          ],
          alt: 'La curva azul de seno cuadrado de k por equis y, en verde, su antiderivada, que sube como una recta de pendiente un medio con pequeños rizos.',
        }),
        readouts: [
          { label: r`Valor promedio de $\sen^{2}(kx)$`, expr: '0.5', decimals: 1 },
          { label: r`$F(2\pi) = \pi$ (siempre)`, expr: '2*pi/2 - sin(4*pi*k)/(4*k)', decimals: 3 },
        ],
        prompt: r`La curva \verde{$F$} sube con pendiente promedio $\frac{1}{2}$: es el término $\frac{x}{2}$ de la reducción de potencias.`,
      },
    },

    formulas: [
      r`\sen^{2}\theta = \frac{1 - \cos 2\theta}{2}, \qquad \cos^{2}\theta = \frac{1 + \cos 2\theta}{2}`,
      r`\int \sen^{m}x\cos^{n}x\,\dd x:\ m \text{ impar} \Rightarrow u = \cos x;\ \ n \text{ impar} \Rightarrow u = \sen x`,
      r`\int \sen^{2}x\,\dd x = \frac{x}{2} - \frac{\sen 2x}{4} + C`,
      r`\int \cos^{2}x\,\dd x = \frac{x}{2} + \frac{\sen 2x}{4} + C`,
    ],

    mistakes: [
      {
        wrong: r`$\int \sen^{2}x\,\dd x = \frac{\sen^{3}x}{3} + C$`,
        right: r`$\int \sen^{2}x\,\dd x = \frac{x}{2} - \frac{\sen 2x}{4} + C$`,
        why: r`La regla de la potencia solo sirve cuando aparece $\dd u$ de la base: $\int u^{n}\,\dd u$. Aquí no está $\cos x\,\dd x$; hay que reducir la potencia con el ángulo doble.`,
      },
      {
        wrong: r`$\int \sen^{3}x\,\dd x = \int \left(1 - \cos^{2}x\right)\dd x$`,
        right: r`$\int \sen^{3}x\,\dd x = \int \left(1 - \cos^{2}x\right)\sen x\,\dd x$`,
        why: r`Al convertir $\sen^{2}x$ debes conservar el factor $\sen x$ que apartaste: es el que forma $\dd u = -\sen x\,\dd x$ en la sustitución.`,
      },
      {
        wrong: r`$\int \sen x\cos^{2}x\,\dd x = \frac{\cos^{3}x}{3} + C$`,
        right: r`$\int \sen x\cos^{2}x\,\dd x = -\frac{\cos^{3}x}{3} + C$`,
        why: r`Con $u = \cos x$, $\dd u = -\sen x\,\dd x$: el signo menos de la derivada pasa a la integral. Deriva el resultado para comprobar.`,
      },
    ],

    realWorld: r`Las potencias de seno y coseno aparecen al calcular el valor eficaz (RMS) de una corriente alterna y la energía de una onda: por ejemplo, el valor medio de $\sen^{2}$ es $\frac{1}{2}$.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'potencias-pares':
        return potenciasPares(rng, level);
      case 'definida':
        return definida(rng, level);
      case 'elegir-estrategia':
        return elegirEstrategia(rng, level);
      default:
        return potenciaImpar(rng, level);
    }
  },
});
