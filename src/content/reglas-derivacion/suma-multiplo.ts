/**
 * Derivada de sumas y múltiplos constantes: polinomios y sumas de potencias,
 * reescribiendo radicales y cocientes simples antes de derivar.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, diff, toExpr } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  POS_DOMAIN, derivAligned, dList, dTerm, evalList, fr, needsPositive, needsRad, powEx, powTex, pt, randCoef, randFracCoef, randTerms,
  sumEx, sumRadEx, sumRadTex, sumTex, termTex, type PT,
} from './_reglas-a';

const VARIANTS = ['polinomio', 'reescribir', 'en-un-punto', 'constantes'] as const;
type Variant = (typeof VARIANTS)[number];

const f = (n: number, d = 1): Frac => Frac.of(n, d);
const LEADS = ['Deriva', 'Calcula la derivada de', 'Halla $f\'(x)$ si'] as const;

/** «Deriva f(x) = …» con varias redacciones. */
function lead(rng: Rng, fx: string, extra = ''): string {
  const k = rng.pick([0, 1, 2]);
  if (k === 0) return r`Deriva $f(x) = ${fx}$.${extra}`;
  if (k === 1) return r`Calcula la derivada de $f(x) = ${fx}$.${extra}`;
  return r`Halla $f'(x)$ si $f(x) = ${fx}$.${extra}`;
}

/** Exponentes enteros distintos al azar (ordenados al construir los términos). */
function pickExps(rng: Rng, pool: number[], n: number): number[] {
  return rng.pickN(pool, n);
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: polinomios                                                     */
/* -------------------------------------------------------------------------- */

function randomPoly(rng: Rng, level: Level): PT[] {
  for (let i = 0; i < 100; i++) {
    let exps: number[];
    let max: number;
    let frac = 0;
    if (level === 1) {
      exps = pickExps(rng, [4, 3, 2, 1], rng.int(2, 3));
      if (rng.bool(0.6)) exps.push(0);
      max = 9;
    } else if (level === 2) {
      exps = pickExps(rng, [6, 5, 4, 3, 2, 1], rng.int(3, 4));
      if (rng.bool(0.5)) exps.push(0);
      max = 12;
    } else {
      exps = pickExps(rng, [7, 6, 5, 4, 3, 2, 1], rng.int(3, 4));
      if (rng.bool(0.7)) exps.push(0);
      max = 9;
      frac = 0.5;
    }
    const ts = randTerms(rng, exps, max, frac);
    // al menos 2 términos con derivada no nula y algún coeficiente distinto de ±1
    if (dList(ts).length >= 2) return ts;
  }
  return randTerms(rng, [3, 2, 1], 5);
}

function polinomio(rng: Rng, level: Level): Problem {
  const ts = randomPoly(rng, level);
  const d = dList(ts);
  const lead0 = ts.find((t) => t.p.sign() > 0 && t.p.n > 1) ?? ts[0];
  const hasConst = ts.some((t) => t.p.isZero());
  const dl = dTerm(lead0);
  return {
    variant: 'polinomio',
    statement: lead(rng, sumTex(ts)),
    answer: ans.expr(sumEx(d)),
    oracle: { kind: 'derivative', f: sumEx(ts) },
    seconds: level === 1 ? 40 : level === 2 ? 70 : 100,
    hints: [
      r`Deriva cada término por separado: el coeficiente se queda multiplicando y a la potencia le aplicas $\frac{d}{dx}x^{n} = n\,x^{n-1}$.`,
      hasConst ? r`La derivada de un número solo (una constante) es $0$.` : r`Los términos con $x$ a la primera potencia, como $5x$, se derivan a $5$.`,
    ],
    solution: [
      step(
        r`La derivada de una suma es la suma de las derivadas, y un coeficiente constante sale multiplicando. Así que se deriva término a término con la regla de la potencia.${hasConst ? ' La derivada de una constante es 0.' : ''}`,
        r`(g + h)' = g' + h' \qquad (c\,g)' = c\,g'`,
      ),
      step(r`Deriva cada término.`, derivAligned(ts), {
        prompt: r`¿Cuál es la derivada de $${termTex(lead0)}$?`,
        answer: ans.expr(sumEx([dl]), {}),
      }),
      step(r`Junta los resultados, quitando los términos que valen cero.`, r`f'(x) = ${sumTex(d)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: reescribir radicales y cocientes simples                       */
/* -------------------------------------------------------------------------- */

/** Términos con radicales o fracciones, más un término polinomial. */
function radicalTerms(rng: Rng, level: Level): PT[] {
  for (let i = 0; i < 100; i++) {
    let radPool: Frac[];
    let polyPool: number[];
    let nRad: number;
    let max = 9;
    let frac = 0;
    if (level === 1) {
      radPool = [f(1, 2), f(-1), f(-2), f(-3)];
      polyPool = [3, 2, 1];
      nRad = 1;
    } else if (level === 2) {
      radPool = [f(1, 2), f(1, 3), f(-1), f(-2), f(-3), f(-4), f(2, 3), f(-1, 2)];
      polyPool = [4, 3, 2, 1, 0];
      nRad = 2;
      max = 8;
    } else {
      radPool = [f(1, 2), f(1, 3), f(2, 3), f(3, 4), f(-1, 2), f(-2), f(-3), f(-5), f(3, 2), f(-3, 2), f(-2, 3), f(1, 4)];
      polyPool = [3, 2, 1, 0];
      nRad = rng.int(2, 3);
      max = 8;
      frac = 0.35;
    }
    const exps = [...rng.pickN(radPool, nRad), ...rng.pickN(polyPool, level === 3 ? 1 : 1).map((n) => f(n))];
    // exponentes distintos
    if (new Set(exps.map((e) => e.toString())).size !== exps.length) continue;
    const ts = randTerms(rng, exps, max, frac);
    // los términos radicales deben ser ≥ 1 y los polinomiales no triviales
    if (ts.filter(needsRad).length < nRad) continue;
    if (dList(ts).length < 2) continue;
    return ts;
  }
  return [pt(3, f(1, 2)), pt(2, 2)];
}

/** Cociente de un polinomio entre un monomio: (a x^m + …)/(d x^k). */
function monomialQuotient(rng: Rng, level: Level): { num: PT[]; k: number; d: number; simplified: PT[] } {
  for (let i = 0; i < 100; i++) {
    const k = rng.int(1, 3);
    const d = level === 3 ? rng.pick([2, 3, 4, 5]) : 1;
    const count = rng.int(2, 3);
    // exponentes del numerador: casi siempre mayores que k; alguno puede dar exponente negativo
    const exps = rng.pickN([1, 2, 3, 4, 5, 6, 7], count);
    const num = randTerms(rng, exps, 9, 0);
    const simplified = num.map((t) => ({ c: t.c.div(d), p: t.p.sub(k) }));
    if (dList(simplified).length < 2) continue;
    return { num, k, d, simplified };
  }
  return { num: [pt(1, 5), pt(2, 3)], k: 2, d: 1, simplified: [pt(1, 3), pt(2, 1)] };
}

/** `\frac{a x^m}{den} - \frac{b x^n}{den} + …` con los signos fuera de las fracciones. */
function splitFractions(num: PT[], denTex: string): string {
  return num
    .map((t, i) => {
      const body = r`\frac{${termTex({ c: t.c.abs(), p: t.p })}}{${denTex}}`;
      return i === 0 ? (t.c.sign() < 0 ? `-${body}` : body) : `${t.c.sign() < 0 ? '-' : '+'} ${body}`;
    })
    .join(' ');
}

function reescribir(rng: Rng, level: Level): Problem {
  const useQuotient = level >= 2 && rng.bool(level === 2 ? 0.4 : 0.45);
  if (!useQuotient) {
    const ts = radicalTerms(rng, level);
    const d = dList(ts);
    const firstRad = ts.find(needsRad)!;
    const shown = sumRadTex(ts);
    const asPower = sumTex(ts);
    const rewrite = ts.filter(needsRad);
    return {
      variant: 'reescribir',
      statement: lead(rng, shown),
      answer: ans.expr(sumEx(d), { domain: needsPositive(ts) ? POS_DOMAIN : undefined }),
      oracle: { kind: 'derivative', f: sumRadEx(ts) },
      seconds: level === 1 ? 55 : level === 2 ? 90 : 120,
      hints: [
        r`Primero reescribe cada radical y cada fracción como potencia de $x$: $\sqrt[n]{x^{m}} = x^{m/n}$ y $\frac{c}{x^{k}} = c\,x^{-k}$.`,
        r`Con todo escrito como potencias, deriva término a término: baja el exponente multiplicando y réstale 1. Escribe los exponentes fraccionarios entre paréntesis, por ejemplo x^(1/2).`,
      ],
      solution: [
        step(
          r`La regla de la potencia necesita potencias de $x$. Reescribe ${rewrite.length === 1 ? 'el radical o la fracción' : 'los radicales y las fracciones'}: $\sqrt[n]{x^{m}} = x^{m/n}$ y $\frac{1}{x^{k}} = x^{-k}$.`,
          r`f(x) = ${shown} = ${asPower}`,
          { prompt: r`¿Con qué exponente se escribe el término $${sumRadTex([{ c: f(1), p: firstRad.p }])}$ como potencia de $x$?`, answer: ans.frac(firstRad.p) },
        ),
        step(r`Deriva término a término: el coeficiente se queda y la potencia baja un grado.`, derivAligned(ts)),
        step(r`Junta los resultados.`, r`f'(x) = ${sumTex(d)}`),
        step(r`Si lo prefieres, escribe la respuesta otra vez con radicales y fracciones (es equivalente).`, r`f'(x) = ${sumRadTex(d)}`),
      ],
    };
  }
  const { num, k, d: den, simplified } = monomialQuotient(rng, level);
  const d = dList(simplified);
  const denTex = fmt.coef(den, powTex(f(k)));
  const denEx = den === 1 ? powEx(f(k)) : `${den}*${powEx(f(k))}`;
  const first = simplified[0];
  return {
    variant: 'reescribir',
    statement: lead(rng, r`\frac{${sumTex(num)}}{${denTex}}`, r` Considera $x \neq 0$.`),
    answer: ans.expr(sumEx(d)),
    oracle: { kind: 'derivative', f: `(${sumEx(num)})/(${denEx})` },
    seconds: level === 2 ? 100 : 130,
    hints: [
      r`No hace falta una regla nueva: divide cada término del numerador entre el denominador y simplifica con $\frac{x^{m}}{x^{k}} = x^{m-k}$.`,
      r`Cuando el exponente queda negativo o cero, es normal: $x^{0} = 1$ y $x^{-n} = \frac{1}{x^{n}}$. Después deriva término a término.`,
    ],
    solution: [
      step(
        r`Reparte el denominador entre los términos del numerador y simplifica cada uno con $\frac{x^{m}}{x^{k}} = x^{m-k}$${den === 1 ? '' : ` (los coeficientes se dividen entre ${den})`}.`,
        r`f(x) = ${splitFractions(num, denTex)} = ${sumTex(simplified)}`,
        { prompt: r`¿Cuál es el exponente de $x$ en el término de mayor grado después de simplificar? (si desaparece la $x$, escribe 0)`, answer: ans.frac(first.p) },
      ),
      step(r`Deriva término a término.`, derivAligned(simplified)),
      step(r`Junta los resultados.`, r`f'(x) = ${sumTex(d)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: valor de la derivada en un punto                               */
/* -------------------------------------------------------------------------- */

function enUnPunto(rng: Rng, level: Level): Problem {
  let ts: PT[] = [];
  let a = 2;
  for (let i = 0; i < 100; i++) {
    if (level === 1) {
      ts = randTerms(rng, [...pickExps(rng, [3, 2, 1], rng.int(2, 3)), ...(rng.bool(0.5) ? [0] : [])], 7, 0);
      a = rng.pick([1, 2, 3, -1, -2]);
    } else if (level === 2) {
      ts = randTerms(rng, [...pickExps(rng, [5, 4, 3, 2, 1], rng.int(3, 4)), ...(rng.bool(0.5) ? [0] : [])], 9, 0);
      a = rng.intNZ(-3, 3);
    } else {
      // un término con raíz o con denominador, evaluado en un cuadrado perfecto
      const radical = rng.pick([f(1, 2), f(-1, 2), f(3, 2), f(-1), f(-2)]);
      const poly = pickExps(rng, [3, 2, 1, 0], 2).map((n) => f(n));
      ts = randTerms(rng, [radical, ...poly], 6, 0.25);
      a = radical.isInt() ? rng.pick([2, 3, -2, 4]) : rng.pick([4, 9, 16]);
    }
    if (dList(ts).length >= 2 && !(Math.abs(a) === 1 && level > 1)) break;
  }
  const d = dList(ts);
  const A = f(a);
  const value = evalList(d, A);
  const shown = level === 3 ? sumRadTex(ts) : sumTex(ts);
  const dExpr = toExpr(diff(sumEx(ts), 'x'));
  const lead0 = d[0];
  // valor de cada término de f' en a
  const parts = d.map((t) => evalList([t], A));
  return {
    variant: 'en-un-punto',
    statement: r`Si $f(x) = ${shown}$, calcula $f'(${a})$. Escribe tu respuesta como entero o como fracción simplificada.`,
    answer: ans.frac(value),
    oracle: { kind: 'value', expr: dExpr, at: { x: a } },
    seconds: level === 1 ? 55 : level === 2 ? 85 : 130,
    hints: [
      r`Primero encuentra $f'(x)$ derivando término a término; sustituye $x = ${a}$ hasta el final.`,
      r`Al sustituir un número negativo, escríbelo entre paréntesis: $(-2)^{3} = -8$, pero $-2^{3}$ no es lo mismo.`,
    ],
    solution: [
      step(
        r`Deriva término a término${level === 3 ? ' (reescribe antes los radicales y las fracciones como potencias)' : ''}.`,
        r`f'(x) = ${sumTex(d)}`,
        { prompt: r`¿Cuál es el coeficiente del término ${powTex(lead0.p) ? r`con $${powTex(lead0.p)}$` : 'constante'} en $f'(x)$?`, answer: ans.frac(lead0.c) },
      ),
      step(
        r`Sustituye $x = ${a}$ en cada término de $f'(x)$.`,
        r`f'(${a}) = ${fmt.terms(d.map((t): [Frac, string] => [t.c, t.p.isZero() ? '' : powTex(t.p, fmt.paren(a))]))}`,
      ),
      step(r`Calcula cada término${level === 3 ? ' (un exponente fraccionario es una raíz, y un exponente negativo invierte la base)' : ''} y suma.`, r`f'(${a}) = ${parts.map((v, i) => (i === 0 ? fmt.num(v) : v.sign() < 0 ? `- ${fmt.num(v.abs())}` : `+ ${fmt.num(v)}`)).join(' ')} = ${fmt.num(value)}`, {
        prompt: r`¿Cuánto vale el primer término de $f'(${a})$?`,
        answer: ans.frac(parts[0]),
      }),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: constantes (π, raíces, potencias de números)                   */
/* -------------------------------------------------------------------------- */

interface K {
  tex: string;
  ex: string;
}
const CONSTS: K[] = [
  { tex: String.raw`\pi`, ex: 'pi' },
  { tex: String.raw`\sqrt{2}`, ex: 'sqrt(2)' },
  { tex: String.raw`\sqrt{3}`, ex: 'sqrt(3)' },
  { tex: String.raw`\sqrt{5}`, ex: 'sqrt(5)' },
  { tex: String.raw`\pi^{2}`, ex: 'pi^2' },
];

/** c · K · x^p (K opcional). */
interface CT {
  c: Frac;
  k?: K;
  p: Frac;
}

const ctBodyTex = (t: CT): string => `${t.k ? t.k.tex + (/[a-z]$/.test(t.k.tex) && !t.p.isZero() ? " " : "") : ""}${powTex(t.p)}`;
const ctBodyEx = (t: CT): string => [t.k ? t.k.ex : '', powEx(t.p)].filter(Boolean).join('*');
const ctTex = (ts: CT[]): string => fmt.terms(ts.map((t): [Frac, string] => [t.c, ctBodyTex(t)]));
const ctEx = (ts: CT[]): string => ex.terms(ts.map((t): [Frac, string] => [t.c, ctBodyEx(t)]));
const dCT = (t: CT): CT => ({ c: t.c.mul(t.p), k: t.k, p: t.p.sub(1) });
const dCTs = (ts: CT[]): CT[] => ts.map(dCT).filter((t) => !t.c.isZero());

function constantes(rng: Rng, level: Level): Problem {
  let ts: CT[] = [];
  for (let i = 0; i < 100; i++) {
    const nVar = level === 1 ? 2 : rng.int(2, 3);
    const exps = pickExps(rng, level === 1 ? [3, 2, 1] : [5, 4, 3, 2, 1], nVar).sort((x, y) => y - x);
    const nK = level === 1 ? 0 : level === 2 ? 1 : 2;
    const kIdx = new Set(rng.pickN([...exps.keys()], Math.min(nK, exps.length)));
    const ks = rng.pickN(CONSTS, 3);
    ts = exps.map((e, j) => ({ c: f(randCoef(rng, level === 3 ? 4 : 7)), k: kIdx.has(j) ? ks[j % ks.length] : undefined, p: f(e) }));
    // término constante puro (una constante, con coeficiente)
    const kc = rng.pick(CONSTS.filter((c) => !ts.some((t) => t.k === c)));
    ts.push({ c: f(rng.pick([1, 1, 2, -1, -3])), k: kc, p: f(0) });
    if (new Set(ts.filter((t) => t.k).map((t) => t.k!.tex)).size === ts.filter((t) => t.k).length) break;
  }
  const d = dCTs(ts);
  const withK = ts.find((t) => t.k && !t.p.isZero());
  const constTerm = ts.find((t) => t.p.isZero())!;
  const target = withK ?? ts[0];
  const needsPi = ts.some((t) => t.k && t.k.ex.startsWith('pi'));
  const mention = [needsPi ? r`Escribe $\pi$ como pi.` : '', ts.some((t) => t.k && t.k.ex.startsWith('sqrt')) ? r`Escribe las raíces como sqrt(…).` : ''].filter(Boolean).join(' ');
  const noteK = ts.filter((t) => t.k).map((t) => `$${t.k!.tex}$`);
  return {
    variant: 'constantes',
    statement: lead(rng, ctTex(ts), mention ? ` ${mention}` : ''),
    answer: ans.expr(ctEx(d)),
    oracle: { kind: 'derivative', f: ctEx(ts) },
    seconds: level === 1 ? 50 : 80,
    hints: [
      r`Los números como $\pi$, $\sqrt{2}$ o $\pi^{2}$ son constantes: no cambian con $x$. Se comportan como cualquier otro coeficiente.`,
      r`Un término que es solo una constante, como $${ctTex([{ ...constTerm }])}$, se deriva a $0$.`,
    ],
    solution: [
      step(
        r`Reconoce las constantes: ${noteK.join(', ')} ${noteK.length === 1 ? 'es un número fijo' : 'son números fijos'}, no ${noteK.length === 1 ? 'una variable' : 'variables'}. Cada uno se trata como un coeficiente, y un término que es solo una constante vale $0$ al derivarlo.`,
      ),
      step(
        r`Deriva cada término con la regla de la potencia, dejando intactos los coeficientes constantes.`,
        r`\begin{aligned} ${ts
          .map((t) => {
            const dd = dCT(t);
            return r`\left(${ctTex([t])}\right)' &= ${dd.c.isZero() ? '0' : ctTex([dd])}`;
          })
          .join(String.raw` \\ `)} \end{aligned}`,
        { prompt: r`¿Cuál es la derivada de $${ctTex([target])}$?${target.k && target.k.ex.startsWith("pi") ? r` (escribe $\pi$ como pi)` : ""}`, answer: ans.expr(ctEx([dCT(target)])) },
      ),
      step(r`Junta los resultados, sin los términos nulos.`, r`f'(x) = ${ctTex(d)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'reglas-derivacion/suma-multiplo',

  lesson: {
    intro: r`Cuando una función es una suma de varios términos, se deriva **término a término**: la derivada de una suma es la suma de las derivadas, y un número que multiplica a una función sale tal cual, $\frac{d}{dx}\left[c\,g(x)\right] = c\,g'(x)$. Con la regla de la potencia ya puedes derivar cualquier polinomio y, al reescribir raíces y fracciones sencillas como potencias, también sumas con radicales. La derivada de una constante es cero.`,

    visual: {
      text: r`En la tabla, cada término de $f(x) = 4x^{3} - 2x^{2} + 5x - 7$ se deriva por separado: el \azul{coeficiente} se queda y la potencia baja un grado, mientras que la \rojo{constante} $-7$ desaparece porque su derivada es $0$.

En la gráfica, la curva \azul{azul} es $f(x) = x^{3} - 3x$ y la \rojo{roja} es $f'(x) = 3x^{2} - 3$. Observa que donde la azul tiene tangente horizontal ($x = -1$ y $x = 1$), la roja cruza el eje: vale $0$.`,
      figures: [
        {
          figure: table({
            headers: [r`Término de $f$`, r`Su derivada`],
            rows: [
              [r`$\azul{4}x^{3}$`, r`$\azul{4}\cdot 3x^{2} = 12x^{2}$`],
              [r`$\azul{-2}x^{2}$`, r`$\azul{-2}\cdot 2x = -4x$`],
              [r`$\azul{5}x$`, r`$\azul{5}\cdot 1 = 5$`],
              [r`$\rojo{-7}$`, r`$\rojo{0}$`],
            ],
            alt: 'Tabla que deriva por separado cada término del polinomio cuatro equis al cubo menos dos equis al cuadrado más cinco equis menos siete. La constante menos siete se convierte en cero.',
          }),
          caption: r`Cada término se deriva solo; la constante $-7$ se vuelve $0$.`,
        },
        {
          figure: graph({
            x: [-2.5, 2.5],
            y: [-5, 6],
            fns: [
              { expr: 'x^3 - 3x', color: 'azul', label: r`f(x)` },
              { expr: '3x^2 - 3', color: 'rojo', label: r`f'(x)` },
            ],
            points: [
              { x: -1, y: 2, color: 'azul' },
              { x: 1, y: -2, color: 'azul' },
              { x: -1, y: 0, color: 'rojo' },
              { x: 1, y: 0, color: 'rojo' },
            ],
            alt: 'Curva azul con una cresta en menos uno coma dos y un valle en uno coma menos dos, y curva roja, su derivada, que corta el eje horizontal justo en menos uno y en uno.',
          }),
          caption: r`Donde $f$ (azul) tiene tangente horizontal, $f'$ (roja) vale $0$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que una función es una mochila con varias cosas dentro, sumadas una tras otra. Para derivarla no hace falta abrir todo a la vez: se deriva cada cosa por separado y al final se juntan los resultados. ' +
        'Es lo que llamamos derivar término a término. Si tienes tres equis al cuadrado, más cinco equis, menos siete, derivas tres equis al cuadrado y te queda seis equis. Derivas cinco equis y te queda cinco. Y el menos siete, que es solo un número, no cambia nunca, así que su derivada es cero. ' +
        'La derivada total es seis equis más cinco. ' +
        'Dos ideas para llevarte. Primera: el número que multiplica se queda, solo derivas la parte de equis. Segunda: una constante sola desaparece. ' +
        'Y si ves una raíz o una fracción con equis abajo, primero la reescribes como potencia y luego derivas.',
      mnemonic: 'Término a término: el número que multiplica se queda, la constante sola desaparece.',
      selfTalk: '¿Cómo le explicarías en voz alta a alguien por qué la derivada de siete es cero, aunque siete no sea cero?',
    },

    reading: {
      text: r`**Propiedades de la derivada.** Si $f$ y $g$ son derivables y $c$ es una constante, entonces

$$\left(f + g\right)' = f' + g', \qquad \left(f - g\right)' = f' - g', \qquad \left(c\,f\right)' = c\,f', \qquad \frac{d}{dx}(c) = 0.$$

Junto con la regla de la potencia, esto permite derivar cualquier polinomio término a término:

$$\frac{d}{dx}\left(a_{n}x^{n} + \cdots + a_{1}x + a_{0}\right) = n\,a_{n}x^{n-1} + \cdots + a_{1}.$$

**Procedimiento.**

1. Si hay radicales o cocientes simples, reescribe cada término como potencia de $x$: $\sqrt[n]{x^{m}} = x^{m/n}$, $\frac{c}{x^{k}} = c\,x^{-k}$ y $\frac{a x^{m} + b x^{n}}{x^{k}} = a x^{m-k} + b x^{n-k}$.
2. Deriva cada término: conserva el coeficiente y aplica la regla de la potencia.
3. Los términos constantes dan $0$ y desaparecen.
4. Junta los resultados y simplifica.

**Notas.**

- Los números como $\pi$, $\sqrt{2}$ o $\pi^{2}$ son constantes: se tratan como coeficientes.
- Al reescribir un cociente, la función solo coincide con la reescrita donde está definida ($x \neq 0$).`,
      terms: [
        { term: 'Derivar término a término', def: r`Derivar por separado cada sumando de una suma y sumar los resultados.` },
        { term: 'Múltiplo constante', def: r`Número fijo $c$ que multiplica a una función: $(c\,f)' = c\,f'$.` },
        { term: 'Constante', def: r`Número que no depende de $x$; su derivada es $0$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve los deslizadores de $f(x) = a x^{2} + b x + c$ y mira la curva azul $f$ y su derivada roja $f'(x) = 2a x + b$. **Predice** antes de mover: ¿qué le pasa a la curva roja si cambias $c$? Compruébalo. Luego busca valores de $a$ y $b$ que hagan $f'(1) = 5$. ¿Tu curva azul cambia si sumas la misma cantidad a $c$? ¿Por qué la roja no se entera?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -2, max: 2, step: 0.5, value: 1 },
          { name: 'b', label: 'b', min: -3, max: 3, step: 1, value: 1 },
          { name: 'c', label: 'c', min: -4, max: 4, step: 1, value: 2 },
        ],
        graph: graph({
          x: [-3, 3],
          y: [-10, 10],
          fns: [
            { expr: 'a*x^2 + b*x + c', color: 'azul', label: r`f(x)` },
            { expr: '2*a*x + b', color: 'rojo', label: r`f'(x)` },
          ],
          alt: 'Parábola azul con coeficientes ajustables y su derivada, una recta roja. Al cambiar el término constante la parábola sube o baja, pero la recta roja no se mueve.',
        }),
        readouts: [
          { label: r`Derivada $f'(1) = 2a + b$`, expr: '2*a + b', decimals: 1 },
          { label: r`Constante $c$ (no aparece en $f'$)`, expr: 'c', decimals: 0 },
        ],
        prompt: r`Mueve $c$: la parábola \azul{azul} sube o baja, pero la recta \rojo{roja} no cambia. Mueve $a$ y $b$ y observa cómo cambia $f'$.`,
      },
    },

    formulas: [
      r`(f + g)' = f' + g'`,
      r`(c\,f)' = c\,f'`,
      r`\frac{d}{dx}(c) = 0`,
      r`\frac{d}{dx}\left(a x^{n}\right) = a\,n\,x^{n-1}`,
    ],

    mistakes: [
      {
        wrong: r`$\dfrac{d}{dx}\,(7) = 7$`,
        right: r`$\dfrac{d}{dx}\,(7) = 0$`,
        why: r`Una constante no cambia cuando $x$ cambia, así que su razón de cambio es $0$. Solo desaparece cuando está sola; un coeficiente como el $7$ de $7x$ sí se queda.`,
      },
      {
        wrong: r`$\left(3x^{4}\right)' = 4x^{3}$`,
        right: r`$\left(3x^{4}\right)' = 3\cdot 4x^{3} = 12x^{3}$`,
        why: r`El coeficiente no se pierde: se queda multiplicando. $\left(c\,f\right)' = c\,f'$.`,
      },
      {
        wrong: r`$\left(\dfrac{5}{x^{2}}\right)' = \dfrac{0}{2x} = 0$`,
        right: r`$\left(5x^{-2}\right)' = -10x^{-3} = -\dfrac{10}{x^{3}}$`,
        why: r`No se deriva «arriba» y «abajo» por separado. Reescribe la fracción como potencia, $\frac{5}{x^{2}} = 5x^{-2}$, y luego aplica la regla.`,
      },
    ],

    realWorld: r`Si la altura de una pelota es $h(t) = -4.9t^{2} + 20t + 1.5$, su velocidad es $h'(t) = -9.8t + 20$: el $1.5$ (la altura inicial) desaparece al derivar, porque la velocidad no depende de desde dónde se lanza.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'reescribir':
        return reescribir(rng, level);
      case 'en-un-punto':
        return enUnPunto(rng, level);
      case 'constantes':
        return constantes(rng, level);
      default:
        return polinomio(rng, level);
    }
  },
});
