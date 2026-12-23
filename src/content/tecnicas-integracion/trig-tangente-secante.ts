/**
 * Integrales de potencias de tangente y secante: ∫ tan^m(kx)·sec^n(kx) dx.
 * Secante con potencia par (u = tan), tangente con potencia impar y secante impar (u = sec),
 * potencias de tangente (tan² = sec² − 1) e integrales definidas.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { F, LEAD_INT, antiTraps, fnEx, fnTex, powTerms, sumEx, sumTex, type Term } from './_tecnicas-integracion-a';

const VARIANTS = ['secante-par', 'tangente-impar', 'potencia-tangente', 'definida'] as const;
type Variant = (typeof VARIANTS)[number];

const ONE_PLUS_U2 = Poly.of(1, 0, 1); // 1 + u²
const U2_MINUS_1 = Poly.of(1, 0, -1); // u² − 1

/** Dominio de muestreo donde cos(kx) > 0 (evita las asíntotas de tan y sec). */
const domainFor = (k: number): Record<string, [number, number]> => ({ x: [0.1 / k, 1.3 / k] });

const tanSecTex = (m: number, n: number, k: number): string => {
  const parts: string[] = [];
  if (m > 0) parts.push(fnTex('tan', k, m));
  if (n > 0) parts.push(fnTex('sec', k, n));
  return parts.join(r`\,`);
};
const tanSecEx = (m: number, n: number, k: number): string => {
  const parts: string[] = [];
  if (m > 0) parts.push(fnEx('tan', k, m));
  if (n > 0) parts.push(fnEx('sec', k, n));
  return parts.join('*');
};

const uPow = (n: number): string => (n === 0 ? '' : n === 1 ? 'u' : `u^{${n}}`);
const onePlusTex = (j: number): string => (j === 0 ? '' : j === 1 ? r`\left(1 + u^{2}\right)` : r`\left(1 + u^{2}\right)^{${j}}`);
const uSqMinusTex = (j: number): string => (j === 0 ? '' : j === 1 ? r`\left(u^{2} - 1\right)` : r`\left(u^{2} - 1\right)^{${j}}`);
const tp = (e: number): string => (e === 0 ? '' : e === 1 ? r`\tan` : r`\tan^{${e}}`);
const kPref = (k: number): string => (k === 1 ? '' : r`\frac{1}{${k}}`);

/* -------------------------------------------------------------------------- */
/*  Variante 1: secante con potencia par                                       */
/* -------------------------------------------------------------------------- */

const EVEN_SEC_POOL: Record<Level, [number, number][]> = {
  1: [[1, 2], [2, 2], [3, 2], [0, 4], [1, 2], [2, 2]],
  2: [[0, 4], [1, 4], [2, 4], [3, 4], [0, 6], [4, 2], [5, 2], [1, 6], [2, 4]],
  3: [[1, 4], [2, 4], [3, 4], [0, 6], [2, 6], [3, 6], [4, 4], [1, 6], [5, 2]],
};

function secantePar(rng: Rng, level: Level): Problem {
  const [m, n] = rng.pick(EVEN_SEC_POOL[level]);
  const k = level === 3 ? rng.pick([1, 2, 3]) : 1;
  const p = n / 2; // sec^{2p}
  const P = Poly.monomial(1, m).mul(ONE_PLUS_U2.pow(p - 1));
  const Q = P.integ();
  const mk = (j: number) => ({ tex: fnTex('tan', k, j), ex: fnEx('tan', k, j) });
  const terms: Term[] = powTerms(Q, F(1, k), mk, 'asc');
  const answerEx = sumEx(terms);
  const integrand = tanSecTex(m, n, k);
  const dom = domainFor(k);
  const tkx = fnTex('tan', k);
  const skx2 = fnTex('sec', k, 2);
  const tanPart = m === 0 ? '' : fnTex('tan', k, m);
  const secRest = p === 1 ? '' : r`\left(1 + ${fnTex('tan', k, 2)}\right)${p - 1 > 1 ? `^{${p - 1}}` : ''}`;
  const rewritten = [tanPart, secRest, skx2].filter(Boolean).join(r`\,`);
  const expandable = P.degree > 1 || p > 1;

  const solution = [
    step(
      r`La potencia de $\sec$ es par (${n}). Separa un factor $${skx2}$, que es ${k === 1 ? 'la derivada' : `(salvo el factor $${k}$) la derivada`} de $${tkx}$${p > 1 ? r`, y convierte el resto con $\sec^{2} = 1 + \tan^{2}$` : ''}.`,
      r`${integrand} = ${rewritten}`,
    ),
    step(
      r`Sustituye $u = ${tkx}$, de modo que $\dd u = ${k === 1 ? '' : k}${skx2}\,\dd x$.`,
      r`\int ${integrand}\,\dd x = ${kPref(k)}\int ${onePlusTex(p - 1)}${uPow(m)}${m === 0 && p === 1 ? '1' : ''}\,\dd u`,
      expandable ? { prompt: r`Con $u = ${tkx}$, desarrolla el polinomio $${onePlusTex(p - 1)}${uPow(m)}$ en $u$.`, answer: ans.expr(P.toExpr('u'), { form: 'expanded', vars: ['u'] }) } : undefined,
    ),
    step(
      r`Integra con la regla de la potencia.`,
      r`${kPref(k)}\int \left(${P.toLatex('u')}\right)\dd u = ${kPref(k)}\left(${Q.toLatex('u')}\right) + C`,
      { prompt: r`¿Cuál es la antiderivada de $${P.toLatex('u')}$ respecto a $u$ (sin constante)?`, answer: ans.expr(Q.toExpr('u'), { vars: ['u'] }) },
    ),
    step(r`Regresa a $x$ con $u = ${tkx}$.`, r`\int ${integrand}\,\dd x = ${sumTex(terms)} + C`),
  ];
  const noConv = sumEx(powTerms(Poly.monomial(1, m).integ(), F(1, k), mk, 'asc'));
  return {
    variant: 'secante-par',
    statement: rng.pick(LEAD_INT)(integrand),
    answer: ans.antiderivative(answerEx, { domain: dom }),
    oracle: { kind: 'antiderivative', f: tanSecEx(m, n, k) },
    seconds: level === 1 ? 90 : level === 2 ? 130 : 170,
    hints: [
      r`La potencia de $\sec$ es par: sepárale un $${skx2}$ y escribe el resto de $\sec^{2}$ como $1 + \tan^{2}$.`,
      r`Con $u = ${tkx}$ se tiene $\dd u = ${k === 1 ? '' : k}${skx2}\,\dd x$: el factor separado desaparece y queda un polinomio en $u$.`,
    ],
    solution,
    traps: antiTraps(answerEx, [
      ...(p > 1 ? [{ expr: noConv, message: r`Olvidaste convertir el resto de las potencias de $\sec$: sólo se aparta un $\sec^{2}$, y los demás $\sec^{2}$ se reemplazan por $1 + \tan^{2}$.` }] : []),
    ], dom),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: tangente impar con secante impar                               */
/* -------------------------------------------------------------------------- */

const ODD_TAN_POOL: Record<Level, [number, number][]> = {
  1: [[1, 3], [3, 1], [1, 5]],
  2: [[3, 1], [3, 3], [1, 5], [5, 1], [3, 5], [1, 3], [3, 3]],
  3: [[3, 3], [3, 5], [5, 3], [5, 1], [1, 5], [3, 1], [5, 5]],
};

function tangenteImpar(rng: Rng, level: Level): Problem {
  const [m, n] = rng.pick(ODD_TAN_POOL[level]);
  const k = level === 3 ? rng.pick([1, 2, 3]) : 1;
  const j = (m - 1) / 2;
  const P = U2_MINUS_1.pow(j).mul(Poly.monomial(1, n - 1));
  const Q = P.integ();
  const mk = (i: number) => ({ tex: fnTex('sec', k, i), ex: fnEx('sec', k, i) });
  const terms: Term[] = powTerms(Q, F(1, k), mk, 'desc');
  const answerEx = sumEx(terms);
  const integrand = tanSecTex(m, n, k);
  const dom = domainFor(k);
  const skx = fnTex('sec', k);
  const tkx = fnTex('tan', k);
  const split = [m > 1 ? fnTex('tan', k, m - 1) : '', n > 1 ? fnTex('sec', k, n - 1) : '', r`${skx}\,${tkx}`].filter(Boolean).join(r`\,`);
  const rewritten = [j > 0 ? r`\left(${fnTex('sec', k, 2)} - 1\right)${j > 1 ? `^{${j}}` : ''}` : '', n > 1 ? fnTex('sec', k, n - 1) : '', r`${skx}\,${tkx}`].filter(Boolean).join(r`\,`);
  const solution = [
    step(
      r`Las dos potencias son impares. Separa un factor $${skx}\,${tkx}$: es ${k === 1 ? 'la derivada' : `(salvo el factor $${k}$) la derivada`} de $${skx}$.`,
      r`${integrand} = ${split}`,
    ),
    step(
      r`Convierte las potencias pares restantes de $\tan$ con $\tan^{2} = \sec^{2} - 1$.`,
      r`\int ${integrand}\,\dd x = \int ${rewritten}\,\dd x`,
    ),
    step(
      r`Sustituye $u = ${skx}$, de modo que $\dd u = ${k === 1 ? '' : k}${skx}\,${tkx}\,\dd x$.`,
      r`\int ${integrand}\,\dd x = ${kPref(k)}\int ${uSqMinusTex(j)}${uPow(n - 1)}${j === 0 && n === 1 ? '1' : ''}\,\dd u`,
      { prompt: r`Con $u = ${skx}$, desarrolla el polinomio $${uSqMinusTex(j)}${uPow(n - 1)}$ en $u$.`, answer: ans.expr(P.toExpr('u'), { form: 'expanded', vars: ['u'] }) },
    ),
    step(
      r`Integra con la regla de la potencia y regresa a $x$ con $u = ${skx}$.`,
      r`\int ${integrand}\,\dd x = ${kPref(k)}\left(${Q.toLatex('u')}\right) + C = ${sumTex(terms)} + C`,
      { prompt: r`¿Cuál es la antiderivada de $${P.toLatex('u')}$ respecto a $u$ (sin constante)?`, answer: ans.expr(Q.toExpr('u'), { vars: ['u'] }) },
    ),
  ];
  const wrongSign = sumEx(powTerms(Q, F(-1, k), mk, 'desc'));
  return {
    variant: 'tangente-impar',
    statement: rng.pick(LEAD_INT)(integrand),
    answer: ans.antiderivative(answerEx, { domain: dom }),
    oracle: { kind: 'antiderivative', f: tanSecEx(m, n, k) },
    seconds: level === 1 ? 100 : level === 2 ? 140 : 190,
    hints: [
      r`Las dos potencias son impares: separa un $${skx}\,${tkx}$ (la derivada de $${skx}$) y escribe los $\tan^{2}$ restantes como $\sec^{2} - 1$.`,
      r`Con $u = ${skx}$ todo lo que queda es un polinomio en $u$.`,
    ],
    solution,
    traps: antiTraps(answerEx, [
      ...(j > 0 || n > 1 ? [{ expr: wrongSign, message: r`Revisa el signo: con $u = \sec x$, $\dd u = \sec x\tan x\,\dd x$ (sin signo menos, a diferencia del coseno).` }] : []),
    ], dom),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: potencias de la tangente                                        */
/* -------------------------------------------------------------------------- */

/** ∫ tan^n θ dθ como mapa base → coeficiente (bases: tan1…, th, lncos). */
function tanPowerMap(n: number): Map<string, Frac> {
  if (n === 0) return new Map([['th', F(1)]]);
  if (n === 1) return new Map([['lncos', F(-1)]]);
  const prev = tanPowerMap(n - 2);
  const out = new Map<string, Frac>([[`tan${n - 1}`, F(1, n - 1)]]);
  for (const [key, c] of prev) out.set(key, (out.get(key) ?? F(0)).sub(c));
  return out;
}

function tanPowerTerms(n: number, k: number): Term[] {
  const mapN = tanPowerMap(n);
  const out: Term[] = [];
  const keys = [...mapN.keys()].sort((a, b) => {
    const rank = (s: string): number => (s.startsWith('tan') ? 100 + Number(s.slice(3)) : s === 'th' ? 1 : 0);
    return rank(b) - rank(a);
  });
  for (const key of keys) {
    const c = mapN.get(key)!;
    if (c.isZero()) continue;
    if (key === 'th') out.push({ c, tex: 'x', ex: 'x' });
    else if (key === 'lncos') out.push({ c: c.div(k), tex: k === 1 ? r`\ln\left|\cos x\right|` : r`\ln\left|\cos(${k}x)\right|`, ex: `ln(abs(cos(${k === 1 ? 'x' : `${k}x`})))` });
    else {
      const j = Number(key.slice(3));
      out.push({ c: c.div(k), tex: fnTex('tan', k, j), ex: fnEx('tan', k, j) });
    }
  }
  return out;
}

function potenciaTangente(rng: Rng, level: Level): Problem {
  const n = rng.pick(level === 1 ? [2, 2, 3] : level === 2 ? [2, 3, 4, 5, 3] : [4, 5, 6, 5, 4]);
  const k = level === 3 ? rng.pick([1, 1, 2, 3]) : 1;
  const terms = tanPowerTerms(n, k);
  const answerEx = sumEx(terms);
  const integrand = fnTex('tan', k, n);
  const dom = domainFor(k);
  // Resultado en θ (sin el factor 1/k)
  const mapN = tanPowerMap(n);
  const thetaTerms = [...mapN.entries()]
    .sort((a, b) => {
      const rank = (s: string): number => (s.startsWith('tan') ? 100 + Number(s.slice(3)) : s === 'th' ? 1 : 0);
      return rank(b[0]) - rank(a[0]);
    })
    .filter(([, c]) => !c.isZero())
    .map(([key, c]) => {
      if (key === 'th') return [c, r`\theta`] as const;
      if (key === 'lncos') return [c, r`\ln\left|\cos\theta\right|`] as const;
      const j = Number(key.slice(3));
      return [c, j === 1 ? r`\tan\theta` : r`\tan^{${j}}\theta`] as const;
    });
  const arg = k === 1 ? 'x' : r`\theta`;
  const tn2 = n - 2 === 0 ? '' : n - 2 === 1 ? r`\tan ${arg}` : r`\tan^{${n - 2}} ${arg}`;
  const tn1 = n - 1 === 1 ? r`\tan ${arg}` : r`\tan^{${n - 1}} ${arg}`;
  const solution = [
    ...(k > 1
      ? [step(r`Haz el cambio de variable $\theta = ${k}x$, $\dd\theta = ${k}\,\dd x$, para trabajar con $\tan\theta$.`, r`\int ${integrand}\,\dd x = \frac{1}{${k}}\int \tan^{${n}}\theta\,\dd\theta`)]
      : []),
    step(
      r`Aparta dos factores de $\tan$ y cambia uno de ellos con $\tan^{2} = \sec^{2} - 1$: así una parte queda lista para $u = \tan${k === 1 ? ' x' : r`\,\theta`}$ y la otra es la misma integral con exponente menor.`,
      r`\int \tan^{${n}} ${arg}\,\dd ${k === 1 ? 'x' : r`\theta`} = \int ${tn2}\sec^{2} ${arg}\,\dd ${k === 1 ? 'x' : r`\theta`} - \int ${tn2 === '' ? '1' : tn2}\,\dd ${k === 1 ? 'x' : r`\theta`}`,
    ),
    step(
      r`La primera integral es $\int ${uPow(n - 2) || '1'}\,\dd u$ con $u = \tan ${arg}$. Repite el procedimiento con la segunda hasta llegar a ${n % 2 === 0 ? r`$\int \tan^{2}$ o $\int 1$` : r`$\int \tan$`}.`,
      r`\int \tan^{${n}} ${arg}\,\dd ${k === 1 ? 'x' : r`\theta`} = ${n === 2 ? tn1 : r`\frac{${tn1}}{${n - 1}}`} - \int ${tn2 === '' ? '1' : tn2}\,\dd ${k === 1 ? 'x' : r`\theta`}`,
      n % 2 === 0
        ? { prompt: r`¿Cuánto vale $\int \tan^{2} x\,\dd x$ (sin constante)? Usa $\tan^{2} = \sec^{2} - 1$.`, answer: ans.expr('tan(x) - x', { vars: ['x'], domain: { x: [0.1, 1.3] } }) }
        : { prompt: r`¿Cuánto vale $\int \tan x\,\dd x$ (sin constante)? Recuerda que es $\ln\left|\sec x\right|$, o bien $-\ln\left|\cos x\right|$.`, answer: ans.expr('-ln(abs(cos(x)))', { vars: ['x'], domain: { x: [0.1, 1.3] } }) },
    ),
    step(
      k === 1 ? r`Junta todo, con la constante.` : r`Junta todo y regresa a $x$ (con $\theta = ${k}x$ y el factor $\frac{1}{${k}}$).`,
      k === 1
        ? r`\int ${integrand}\,\dd x = ${sumTex(terms)} + C`
        : r`\int ${integrand}\,\dd x = \frac{1}{${k}}\left(${fmt.terms(thetaTerms)}\right) + C = ${sumTex(terms)} + C`,
    ),
  ];
  const noLog = sumEx(terms.map((t) => (t.ex.startsWith('ln') ? { ...t, c: Frac.from(t.c).neg() } : t)));
  return {
    variant: 'potencia-tangente',
    statement: rng.pick(LEAD_INT)(integrand),
    answer: ans.antiderivative(answerEx, { domain: dom }),
    oracle: { kind: 'antiderivative', f: fnEx('tan', k, n) },
    seconds: level === 1 ? 90 : level === 2 ? 130 : 180,
    hints: [
      r`Escribe $\tan^{${n}} = ${tp(n - 2)}\left(\sec^{2} - 1\right)$ y separa en dos integrales.`,
      r`La integral con $\sec^{2}$ se resuelve con $u = \tan$; la otra es la misma forma con exponente $${n - 2}$: repite hasta llegar a ${n % 2 === 0 ? r`$\int\tan^{2}$` : r`$\int\tan$`}.`,
    ],
    solution,
    traps: antiTraps(answerEx, terms.some((t) => t.ex.startsWith('ln')) ? [{ expr: noLog, message: r`Revisa el signo del logaritmo: $\int \tan x\,\dd x = -\ln\left|\cos x\right| = \ln\left|\sec x\right|$.` }] : [], dom),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: integrales definidas                                           */
/* -------------------------------------------------------------------------- */

function definida(rng: Rng, level: Level): Problem {
  const kindPool = level === 1 ? ['tan', 'tan', 'sec'] : level === 2 ? ['tan', 'sec', 'sec', 'pow'] : ['sec', 'pow', 'pow', 'tan'];
  const kind = rng.pick(kindPool);
  if (kind === 'tan') return definidaTan(rng, level);
  if (kind === 'sec') return definidaSec(rng, level);
  return definidaPotencia(rng, level);
}

/** ∫_0^{π/4} tan^m sec^{2p} dx con u = tan x (0 → 1). */
function definidaTan(rng: Rng, level: Level): Problem {
  const pool = level === 1 ? ([[1, 2], [2, 2], [3, 2]] as [number, number][]) : ([[0, 4], [1, 4], [2, 4], [3, 4], [4, 2], [1, 6], [2, 4]] as [number, number][]);
  const [m, n] = rng.pick(pool);
  const p = n / 2;
  const P = Poly.monomial(1, m).mul(ONE_PLUS_U2.pow(p - 1));
  const Q = P.integ();
  const val = Q.eval(1).sub(Q.eval(0));
  const integrand = tanSecTex(m, n, 1);
  const solution = [
    step(
      r`La potencia de $\sec$ es par: aparta un $\sec^{2}x$${p > 1 ? r` y convierte el resto con $\sec^{2} = 1 + \tan^{2}$` : ''}. Sustituye $u = \tan x$, $\dd u = \sec^{2}x\,\dd x$.`,
      r`${integrand} = ${[m > 0 ? fnTex('tan', 1, m) : '', p > 1 ? r`\left(1 + \tan^{2}x\right)${p > 2 ? `^{${p - 1}}` : ''}` : '', r`\sec^{2}x`].filter(Boolean).join(r`\,`)}`,
    ),
    step(
      r`**Cambia los límites**: si $x = 0$, $u = \tan 0 = 0$; si $x = \frac{\pi}{4}$, $u = \tan\frac{\pi}{4} = 1$.`,
      r`\int_{0}^{\pi/4} ${integrand}\,\dd x = \int_{0}^{1} ${onePlusTex(p - 1)}${uPow(m)}${m === 0 && p === 1 ? '1' : ''}\,\dd u`,
      { prompt: r`¿Cuánto vale $\tan\frac{\pi}{4}$?`, answer: ans.num(1) },
    ),
    step(
      r`Integra el polinomio y evalúa en los nuevos límites.`,
      r`\left[${Q.toLatex('u')}\right]_{0}^{1} = ${fmt.num(Q.eval(1))} - 0 = ${fmt.num(val)}`,
    ),
  ];
  return {
    variant: 'definida',
    statement: r`Calcula $\displaystyle\int_{0}^{\pi/4} ${integrand}\,\dd x$. Escribe tu respuesta como entero o como fracción simplificada.`,
    answer: ans.frac(val),
    oracle: { kind: 'integral', f: tanSecEx(m, n, 1), a: 0, b: 'pi/4' },
    seconds: 110,
    hints: [r`Usa $u = \tan x$ y cambia los límites: $\tan 0 = 0$ y $\tan\frac{\pi}{4} = 1$.`, r`Ya no hace falta regresar a $x$: evalúa el polinomio en $u = 1$ y $u = 0$.`],
    solution,
  };
}

/** ∫_0^{π/3} tan^m sec^n dx con m, n impares y u = sec x (1 → 2). */
function definidaSec(rng: Rng, level: Level): Problem {
  const pool = level === 1 ? ([[1, 3], [3, 1]] as [number, number][]) : ([[3, 1], [1, 3], [3, 3], [1, 5], [5, 1]] as [number, number][]);
  const [m, n] = rng.pick(pool);
  const j = (m - 1) / 2;
  const P = U2_MINUS_1.pow(j).mul(Poly.monomial(1, n - 1));
  const Q = P.integ();
  const val = Q.eval(2).sub(Q.eval(1));
  const integrand = tanSecTex(m, n, 1);
  const solution = [
    step(
      r`Las dos potencias son impares: aparta un $\sec x\tan x$ y convierte los $\tan^{2}$ restantes con $\tan^{2} = \sec^{2} - 1$. Sustituye $u = \sec x$, $\dd u = \sec x\tan x\,\dd x$.`,
      r`${integrand} = ${[j > 0 ? r`\left(\sec^{2}x - 1\right)${j > 1 ? `^{${j}}` : ''}` : '', n > 1 ? fnTex('sec', 1, n - 1) : '', r`\sec x\,\tan x`].filter(Boolean).join(r`\,`)}`,
    ),
    step(
      r`**Cambia los límites**: si $x = 0$, $u = \sec 0 = 1$; si $x = \frac{\pi}{3}$, $u = \sec\frac{\pi}{3} = 2$.`,
      r`\int_{0}^{\pi/3} ${integrand}\,\dd x = \int_{1}^{2} ${uSqMinusTex(j)}${uPow(n - 1)}${j === 0 && n === 1 ? '1' : ''}\,\dd u`,
      { prompt: r`¿Cuánto vale $\sec\frac{\pi}{3}$?`, answer: ans.num(2) },
    ),
    step(
      r`Integra el polinomio y evalúa en los nuevos límites.`,
      r`\left[${Q.toLatex('u')}\right]_{1}^{2} = ${fmt.num(Q.eval(2))} - ${fmt.paren(Q.eval(1))} = ${fmt.num(val)}`,
    ),
  ];
  return {
    variant: 'definida',
    statement: r`Calcula $\displaystyle\int_{0}^{\pi/3} ${integrand}\,\dd x$. Escribe tu respuesta como entero o como fracción simplificada.`,
    answer: ans.frac(val),
    oracle: { kind: 'integral', f: tanSecEx(m, n, 1), a: 0, b: 'pi/3' },
    seconds: 130,
    hints: [r`Usa $u = \sec x$ y cambia los límites: $\sec 0 = 1$ y $\sec\frac{\pi}{3} = 2$.`, r`El polinomio en $u$ se obtiene con $\tan^{2} = \sec^{2} - 1 = u^{2} - 1$.`],
    solution,
  };
}

/** ∫_0^{π/4} tan^n dx. */
function definidaPotencia(rng: Rng, level: Level): Problem {
  const n = rng.pick(level === 2 ? [2, 3] : [2, 3, 4, 5]);
  // Valor: T_n(π/4) − T_n(0) con tan = 1, θ = π/4, ln|cos| = −½ ln 2
  const mapN = tanPowerMap(n);
  let rat = F(0);
  let piC = F(0);
  let lnC = F(0);
  for (const [key, c] of mapN) {
    if (key === 'th') piC = piC.add(c.div(4));
    else if (key === 'lncos') lnC = lnC.add(c.mul(F(-1, 2)));
    else rat = rat.add(c);
  }
  const fin: Term[] = [
    { c: rat, tex: '', ex: '' },
    { c: piC, tex: r`\pi`, ex: 'pi' },
    { c: lnC, tex: r`\ln 2`, ex: 'ln(2)' },
  ];
  const answerEx = sumEx(fin);
  const antiTexTerms = [...mapN.entries()]
    .sort((a, b) => {
      const rank = (s: string): number => (s.startsWith('tan') ? 100 + Number(s.slice(3)) : s === 'th' ? 1 : 0);
      return rank(b[0]) - rank(a[0]);
    })
    .filter(([, c]) => !c.isZero())
    .map(([key, c]) => {
      if (key === 'th') return [c, 'x'] as const;
      if (key === 'lncos') return [c, r`\ln\left|\cos x\right|`] as const;
      const j = Number(key.slice(3));
      return [c, j === 1 ? r`\tan x` : r`\tan^{${j}}x`] as const;
    });
  const solution = [
    step(
      r`Primero encuentra una antiderivada de $\tan^{${n}}x$ escribiendo $\tan^{${n}} = ${tp(n - 2)}\left(\sec^{2} - 1\right)$ y repitiendo hasta llegar a ${n % 2 === 0 ? r`$\int\tan^{2}x\,\dd x = \tan x - x$` : r`$\int\tan x\,\dd x = -\ln\left|\cos x\right|$`}.`,
      r`\int \tan^{${n}}x\,\dd x = ${fmt.terms(antiTexTerms)}`,
    ),
    step(
      r`Evalúa en $x = \frac{\pi}{4}$ (donde $\tan = 1$${n % 2 === 1 ? r` y $\cos = \frac{\sqrt{2}}{2}$, así que $\ln\left|\cos\right| = -\frac{1}{2}\ln 2$` : ''}) y en $x = 0$ (donde todo vale $0$).`,
      r`\left[\ ${fmt.terms(antiTexTerms)}\ \right]_{0}^{\pi/4} = ${sumTex(fin)}`,
      { prompt: r`¿Cuánto vale $\tan\frac{\pi}{4}$?`, answer: ans.num(1) },
    ),
  ];
  return {
    variant: 'definida',
    statement: r`Calcula el valor exacto de $\displaystyle\int_{0}^{\pi/4} \tan^{${n}}x\,\dd x$.`,
    answer: ans.exact(answerEx),
    oracle: { kind: 'integral', f: `tan(x)^${n}`, a: 0, b: 'pi/4' },
    seconds: 130,
    hints: [r`Reduce con $\tan^{2} = \sec^{2} - 1$ para obtener una antiderivada y luego evalúa en $\frac{\pi}{4}$ y en $0$.`, r`En $x = \frac{\pi}{4}$: $\tan = 1$ y $\cos = \frac{\sqrt{2}}{2}$.`],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                        */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'tecnicas-integracion/trig-tangente-secante',

  lesson: {
    intro: r`Para integrar $\int \tan^{m}x\,\sec^{n}x\,\dd x$ se aprovechan dos derivadas: $\left(\tan x\right)' = \sec^{2}x$ y $\left(\sec x\right)' = \sec x\tan x$. Si la potencia de $\sec$ es par se aparta un $\sec^{2}x$ y se sustituye $u = \tan x$; si la de $\tan$ es impar (y hay $\sec$) se aparta un $\sec x\tan x$ y se sustituye $u = \sec x$. Todo lo demás se convierte con $\tan^{2} + 1 = \sec^{2}$.`,

    visual: {
      text: r`El triángulo rectángulo de la primera figura explica la identidad que lo mueve todo: con cateto \naranja{$1$}, cateto \verde{$\tan x$} e hipotenusa \azul{$\sec x$}, el teorema de Pitágoras da \naranja{$1$}$^{2}$ + \verde{$\tan^{2}x$} = \azul{$\sec^{2}x$}. De ahí salen los dos cambios: $\sec^{2} = 1 + \tan^{2}$ y $\tan^{2} = \sec^{2} - 1$.

La tabla resume qué hacer en cada caso.`,
      figures: [
        {
          figure: graph({
            x: [-0.3, 1.6],
            y: [-0.3, 1.1],
            axes: false,
            grid: false,
            equalAspect: true,
            segments: [
              { from: [0, 0], to: [1, 0], color: 'naranja', label: r`1` },
              { from: [1, 0], to: [1, 0.75], color: 'verde', label: r`\tan x` },
              { from: [0, 0], to: [1, 0.75], color: 'azul', label: r`\sec x` },
            ],
            arcs: [{ cx: 0, cy: 0, r: 0.3, from: 0, to: 'atan(0.75)', color: 'rojo', label: r`x` }],
            alt: 'Triángulo rectángulo con cateto horizontal de longitud uno en naranja, cateto vertical igual a la tangente de equis en verde e hipotenusa igual a la secante de equis en azul; el ángulo equis está marcado en el vértice izquierdo.',
          }),
          caption: r`\naranja{$1$}$^{2}$ + \verde{$\tan^{2}x$} = \azul{$\sec^{2}x$}`,
        },
        {
          figure: table({
            headers: [r`Integrando`, r`Aparta`, r`Sustituye`],
            rows: [
              [r`$\sec$ con potencia **par**`, r`$\sec^{2}x$`, r`$u = \tan x$, $\dd u = \sec^{2}x\,\dd x$`],
              [r`$\tan$ con potencia **impar** (y $\sec$)`, r`$\sec x\tan x$`, r`$u = \sec x$, $\dd u = \sec x\tan x\,\dd x$`],
              [r`Solo $\tan^{n}x$`, r`$\tan^{n-2}x\,\sec^{2}x$`, r`$u = \tan x$ y repite con $\tan^{n-2}$`],
            ],
            alt: 'Tabla de tres filas: secante con potencia par, tangente con potencia impar y solo potencias de tangente, con lo que se aparta y la sustitución en cada caso.',
          }),
          caption: r`Aparta la derivada de $u$ y convierte lo demás con $\tan^{2} + 1 = \sec^{2}$.`,
        },
      ],
    },

    auditory: {
      script:
        'Para integrar tangente y secante hay que recordar dos derivadas. La derivada de la tangente es secante cuadrada, y la derivada de la secante es secante por tangente. ' +
        'Con eso hay dos jugadas. Si la secante tiene exponente par, apartas una secante cuadrada, que es la derivada de la tangente, y todas las demás secantes cuadradas las conviertes en uno más tangente cuadrada. Entonces sustituyes u igual a tangente, y queda un polinomio. ' +
        'Si la tangente tiene exponente impar y también hay secante, apartas una secante por tangente, que es la derivada de la secante. Las tangentes cuadradas que sobran las conviertes en secante cuadrada menos uno, y sustituyes u igual a secante. ' +
        'Y si solo hay una potencia de tangente, escribes tangente a la n como tangente a la n menos dos por secante cuadrada menos uno. Una parte es de la forma u por du, y la otra es la misma integral con un exponente menor. ' +
        'Todo se apoya en una identidad: uno más tangente cuadrada es igual a secante cuadrada.',
      mnemonic: 'Secante par: u es la tangente. Tangente impar: u es la secante.',
      selfTalk: '¿Cómo le explicarías en voz alta por qué, cuando la tangente tiene exponente impar, conviene apartar un factor de secante por tangente?',
    },

    reading: {
      text: r`**Identidades y derivadas.** $\tan^{2}\theta + 1 = \sec^{2}\theta$, $\ \left(\tan\theta\right)' = \sec^{2}\theta$, $\ \left(\sec\theta\right)' = \sec\theta\tan\theta$. Además $\int\tan x\,\dd x = \ln\left|\sec x\right| + C$ y $\int\sec x\,\dd x = \ln\left|\sec x + \tan x\right| + C$.

**Casos para $\int \tan^{m}x\,\sec^{n}x\,\dd x$.**

1. **$n$ par, $n = 2p \geq 2$.** Escribe $\sec^{2p}x = \left(1 + \tan^{2}x\right)^{p-1}\sec^{2}x$ y sustituye $u = \tan x$:
$$\int u^{m}\left(1 + u^{2}\right)^{p-1}\dd u .$$
2. **$m$ impar, $m = 2j+1$, y $n \geq 1$.** Escribe $\tan^{2j+1}x\,\sec^{n}x = \left(\sec^{2}x - 1\right)^{j}\sec^{n-1}x\,\left(\sec x\tan x\right)$ y sustituye $u = \sec x$:
$$\int \left(u^{2} - 1\right)^{j}u^{n-1}\,\dd u .$$
3. **Solo $\tan^{n}x$.** $\int \tan^{n}x\,\dd x = \frac{\tan^{n-1}x}{n-1} - \int \tan^{n-2}x\,\dd x$ (por $\tan^{2} = \sec^{2} - 1$).

Con $kx$ en lugar de $x$ aparece el factor $\frac{1}{k}$.

**Integrales definidas.** Al sustituir, cambia los límites a los valores de $u$ ($\tan\frac{\pi}{4} = 1$, $\sec\frac{\pi}{3} = 2$).

**Notas.**

- Las integrales con $m$ par y $n$ impar (como $\int\sec^{3}x\,\dd x$) necesitan integración por partes; por ejemplo $\int\sec^{3}x\,\dd x = \frac{1}{2}\left(\sec x\tan x + \ln\left|\sec x + \tan x\right|\right) + C$.
- Dos respuestas con $u = \tan x$ o $u = \sec x$ pueden diferir por una constante.`,
      terms: [
        { term: 'Identidad pitagórica', def: r`$\tan^{2}\theta + 1 = \sec^{2}\theta$, que cambia potencias pares de $\tan$ por $\sec$ y viceversa.` },
        { term: 'Secante', def: r`$\sec\theta = \frac{1}{\cos\theta}$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $b$ y mira la región \azul{azul} bajo la curva $\sec^{2}x$ entre $0$ y $b$. **Predice** antes de mover: ¿qué valor numérico tendrá el área cuando $b = 1$? Compara con la lectura de $\tan b$: coinciden siempre, porque $\left(\tan x\right)' = \sec^{2}x$. Luego en papel, calcula $\int \tan^{3}x\,\sec^{2}x\,\dd x$ con $u = \tan x$ y $\int \tan x\,\sec^{3}x\,\dd x$ con $u = \sec x$, y deriva tus resultados para comprobarlos.`,
      explore: {
        params: [{ name: 'b', label: 'b', min: 0.2, max: 1.3, step: 0.1, value: 0.8 }],
        graph: graph({
          x: [-0.1, 1.45],
          y: [-0.5, 15],
          fns: [{ expr: 'sec(x)^2', color: 'azul', label: r`\sec^{2}x`, domain: [0, 1.4] }],
          areas: [{ expr: 'sec(x)^2', from: 0, to: 'b', color: 'azul' }],
          vlines: [{ at: 'b', color: 'rojo', dashed: true }],
          alt: 'La curva secante cuadrada de equis, que crece rápidamente hacia la derecha, con el área bajo ella sombreada en azul entre cero y b.',
        }),
        readouts: [
          { label: r`Área azul $=\int_0^{b}\sec^{2}x\,\dd x$ (= $\tan b$)`, expr: 'tan(b)', decimals: 3 },
          { label: r`Altura $\sec^{2}b$`, expr: 'sec(b)^2', decimals: 3 },
        ],
        prompt: r`El área \azul{azul} siempre coincide con $\tan b$: por eso $u = \tan x$ cierra la integral cuando aparece $\sec^{2}x\,\dd x$.`,
      },
    },

    formulas: [
      r`\tan^{2}x + 1 = \sec^{2}x`,
      r`\left(\tan x\right)' = \sec^{2}x, \qquad \left(\sec x\right)' = \sec x\tan x`,
      r`\int \tan x\,\dd x = \ln\left|\sec x\right| + C, \qquad \int \sec x\,\dd x = \ln\left|\sec x + \tan x\right| + C`,
      r`\int \tan^{n}x\,\dd x = \frac{\tan^{n-1}x}{n-1} - \int \tan^{n-2}x\,\dd x`,
    ],

    mistakes: [
      {
        wrong: r`$\int \tan^{2}x\,\dd x = \frac{\tan^{3}x}{3} + C$`,
        right: r`$\int \tan^{2}x\,\dd x = \tan x - x + C$`,
        why: r`La regla de la potencia solo vale cuando aparece la derivada de la base (aquí faltaría un $\sec^{2}x$). Usa $\tan^{2} = \sec^{2} - 1$.`,
      },
      {
        wrong: r`$\int \tan^{2}x\,\sec^{4}x\,\dd x = \int u^{2}\sec^{2}x\,\dd u$ con $u = \tan x$`,
        right: r`$\int \tan^{2}x\,\left(1 + \tan^{2}x\right)\sec^{2}x\,\dd x = \int u^{2}\left(1 + u^{2}\right)\dd u$`,
        why: r`Después de apartar un $\sec^{2}x$ (que se vuelve $\dd u$), los $\sec^{2}x$ restantes deben escribirse como $1 + \tan^{2}x$: no puede quedar $x$ dentro de una integral en $u$.`,
      },
      {
        wrong: r`$\int \tan x\,\dd x = \ln\left|\cos x\right| + C$`,
        right: r`$\int \tan x\,\dd x = -\ln\left|\cos x\right| + C = \ln\left|\sec x\right| + C$`,
        why: r`Con $u = \cos x$, $\dd u = -\sen x\,\dd x$: el signo menos de la derivada pasa a la integral.`,
      },
    ],

    realWorld: r`La secante y la tangente aparecen en la longitud de arco de curvas y en el cálculo de la longitud de un cable colgante o de una trayectoria; sus potencias surgen al integrar esas longitudes.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'tangente-impar':
        return tangenteImpar(rng, level);
      case 'potencia-tangente':
        return potenciaTangente(rng, level);
      case 'definida':
        return definida(rng, level);
      default:
        return secantePar(rng, level);
    }
  },
});

