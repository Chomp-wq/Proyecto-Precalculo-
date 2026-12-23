/**
 * Radio e intervalo de convergencia de una serie de potencias Σ cₙ (x − a)ⁿ:
 * prueba de la razón y de la raíz, y revisión de los extremos.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, numberline, Frac, gcd } from '@/content/kit';
import type { Level, Problem, Rng, SimpleAnswer } from '@/core/types';
import {
  DENS, baseTex, endConverges, endSeriesTex, fr, pCoefEx, pSumTex, radiusOf, type PSeries,
} from './_series-potencias-a';

const VARIANTS = ['radio', 'intervalo', 'factoriales', 'raiz'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Generación de series con extremos conocidos                                */
/* -------------------------------------------------------------------------- */

const absX = (a: number): string => r`\left|${baseTex(a)}\right|`;

/** `L|x − a|` sin escribir el 1. */
const limTex = (L: Frac, a: number): string => (L.equals(1) ? absX(a) : `${fmt.num(L)}\\,${absX(a)}`);

/** Serie de la familia p con radio b/k; el nivel decide la riqueza (centro, signo, fracciones). */
function pickSeries(rng: Rng, level: Level, denIds: string[], forceInteger = false, allowSigma = false): PSeries {
  const den = DENS[rng.pick(denIds)]!;
  const a = level === 1 ? 0 : rng.pick([0, 0, ...[-4, -3, -2, -1, 1, 2, 3, 4]]);
  const sigma: 1 | -1 = level === 1 && !allowSigma ? 1 : rng.sign();
  let b = 2;
  let k = 1;
  for (let i = 0; i < 100; i++) {
    if (level === 1 || forceInteger) {
      k = 1;
      b = rng.int(den.id === 'one' ? 2 : 1, 6);
    } else if (level === 2) {
      if (rng.bool(0.35)) {
        b = 1;
        k = rng.int(2, 4);
      } else {
        k = 1;
        b = rng.int(den.id === 'one' ? 2 : 1, 7);
      }
    } else {
      b = rng.int(1, 7);
      k = rng.int(1, 4);
    }
    if (gcd(b, k) !== 1) continue;
    if (b === 1 && k === 1 && den.id === 'one') continue;
    break;
  }
  if (b === 1 && k === 1 && den.id === 'one') b = 2;
  return { a, sigma, b, k, den };
}

/** Enunciado de la razón |u_{n+1}/u_n| simplificada, en LaTeX. */
function ratioLatex(s: PSeries): string {
  const q = Frac.of(s.k, s.b);
  const lead = q.equals(1) ? '' : `${fmt.num(q)}\\,`;
  const mod = absX(s.a);
  const tail = s.den.id === 'one' ? '' : String.raw` \cdot ${s.den.ratio}`;
  return `${lead}${mod}${tail}`;
}

function endpointStep(s: PSeries, z: 1 | -1, R: Frac): ReturnType<typeof step> {
  const eps = (s.sigma * z) as 1 | -1;
  const x = fr(s.a).add(z === 1 ? R : R.neg());
  const reason = eps === 1 ? s.den.pos : s.den.alt;
  const conv = endConverges(s, z);
  const q = Frac.of(s.k, s.b);
  const bx = s.a === 0 ? 'x' : `(${baseTex(s.a)})`;
  const factor = q.equals(1) ? bx : r`${fmt.num(q)}${bx}`;
  return step(
    r`Sustituye $x = ${fmt.num(x)}$. Entonces $${factor} = ${z === 1 ? '1' : '-1'}$, así que ${z === 1 ? 'esa potencia vale $1$' : r`esa potencia vale $(-1)^{n}$`}${s.sigma === -1 ? r` (y se multiplica por el factor $(-1)^{n}$ del término)` : ''}, y queda una serie numérica: ${reason}. ${conv ? 'La serie **converge** en este extremo: se incluye.' : 'La serie **diverge** en este extremo: se excluye.'}`,
    endSeriesTex(s.den, eps),
  );
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: radio (prueba de la razón)                                     */
/* -------------------------------------------------------------------------- */

function radio(rng: Rng, level: Level): Problem {
  const s = pickSeries(rng, level, level === 1 ? ['one', 'n', 'n2', 'numn'] : Object.keys(DENS), level === 1);
  const R = radiusOf(s);
  const L = R.inv();
  const sum = pSumTex(s);
  return {
    variant: 'radio',
    statement: r`Halla el radio de convergencia de la serie de potencias $${sum}$. Escribe el radio como entero o como fracción simplificada.`,
    answer: ans.frac(R),
    oracle: { kind: 'power-series', coef: pCoefEx(s, 'n'), center: s.a, from: s.den.from },
    seconds: level === 1 ? 70 : 100,
    hints: [
      r`Aplica la prueba de la razón: calcula $\left|\frac{u_{n+1}}{u_n}\right|$, simplifica y toma el límite cuando $n \to \infty$.`,
      r`El límite queda como un número por $|x - a|$. La serie converge cuando ese producto es menor que $1$.`,
    ],
    solution: [
      step(
        r`Llama $u_n$ al término general y forma el cociente de dos términos consecutivos; así se cancelan casi todos los factores.`,
        r`\left|\frac{u_{n+1}}{u_n}\right| = ${ratioLatex(s)}`,
      ),
      step(
        s.den.id === 'one'
          ? r`Ya no depende de $n$, así que el límite es el mismo número.`
          : r`El factor $${s.den.ratio}$ tiende a $1$ (numerador y denominador crecen igual), así que solo queda el número que multiplica a $|x - a|$.`,
        r`\lim_{n \to \infty} \left|\frac{u_{n+1}}{u_n}\right| = ${limTex(L, s.a)}`,
        { prompt: r`¿Qué número multiplica a $${absX(s.a)}$ en el límite?`, answer: ans.frac(L) },
      ),
      step(
        r`La serie converge cuando ese límite es menor que $1$. Despeja $|x - a|$: el número que queda es el radio.`,
        r`${limTex(L, s.a)} < 1 \iff ${absX(s.a)} < ${fmt.num(R)}`,
      ),
      step(r`El radio de convergencia es $R = ${fmt.num(R)}$ (la serie está centrada en $a = ${s.a}$).`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: intervalo de convergencia                                      */
/* -------------------------------------------------------------------------- */

function intervalo(rng: Rng, level: Level): Problem {
  const ids = level === 1 ? ['one', 'n', 'n2', 'n1'] : Object.keys(DENS);
  const s = pickSeries(rng, level, ids, level === 1, true);
  const R = radiusOf(s);
  const lo = fr(s.a).sub(R);
  const hi = fr(s.a).add(R);
  const lc = endConverges(s, -1);
  const hc = endConverges(s, 1);
  const L = R.inv();
  return {
    variant: 'intervalo',
    statement: r`Halla el intervalo de convergencia de la serie $${pSumTex(s)}$. Escríbelo en notación de intervalos, por ejemplo $(-1, 3]$.`,
    answer: ans.interval(ex.interval(lo, hi, lc, hc)),
    oracle: { kind: 'power-series', coef: pCoefEx(s, 'n'), center: s.a, from: s.den.from },
    seconds: 150,
    hints: [
      r`Primero halla el radio con la prueba de la razón; el intervalo abierto es $(a - R,\ a + R)$.`,
      r`La prueba de la razón no dice nada en los extremos: sustituye cada uno en la serie y decide, con otra prueba, si la serie numérica converge.`,
    ],
    solution: [
      step(
        r`Prueba de la razón con el término general $u_n$.`,
        r`\left|\frac{u_{n+1}}{u_n}\right| = ${ratioLatex(s)} \;\longrightarrow\; ${limTex(L, s.a)}`,
      ),
      step(
        r`Converge si $${limTex(L, s.a)} < 1$, es decir, si $|${baseTex(s.a)}| < ${fmt.num(R)}$. El radio es $R = ${fmt.num(R)}$ y el intervalo abierto es $(a - R,\ a + R)$.`,
        fmt.interval(lo, hi),
        { prompt: r`¿Cuál es el extremo izquierdo del intervalo abierto?`, answer: ans.frac(lo) },
      ),
      endpointStep(s, 1, R),
      endpointStep(s, -1, R),
      step(
        r`Reúne el intervalo abierto con los extremos que sí convergen.`,
        `${fmt.interval(lo, hi, lc, hc)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: radio con factoriales                                          */
/* -------------------------------------------------------------------------- */

interface FactItem {
  /** Término general, con (x − a)ⁿ. */
  tex: string;
  coef: string;
  from: number;
  /** |u_{n+1}/u_n| ya simplificado (LaTeX) y su límite. */
  ratio: string;
  limit: string;
  /** Qué pasa con el límite. */
  why: string;
  R: Frac | 'inf';
  /** Pregunta intermedia. */
  ask: { prompt: string; answer: SimpleAnswer };
}

function factItem(rng: Rng, level: Level, a: number): FactItem {
  const B = baseTex(a);
  const X = a === 0 ? 'x' : `(${B})`;
  const mod = absX(a);
  const kinds = level === 1 ? ['exp', 'fact'] : level === 2 ? ['exp', 'fact', 'simp', 'simp'] : ['simp', 'central', 'inversa', 'triple', 'doble', 'exp'];
  const kind = rng.pick(kinds);
  switch (kind) {
    case 'exp': {
      const k = level === 1 ? 1 : rng.int(1, 4);
      const kt = k === 1 ? '' : `${k}^{n}`;
      return {
        tex: r`\frac{${kt}${X}^{n}}{n!}`,
        coef: `${k}^(n)/(n)!`,
        from: 0,
        ratio: r`\frac{${k === 1 ? '' : `${k}`}${mod}}{n+1}`,
        limit: '0',
        why: r`Para cualquier $x$ fijo, $\frac{${k === 1 ? '' : `${k}`}${mod}}{n+1} \to 0 < 1$.`,
        R: 'inf',
        ask: { prompt: r`Para un $x$ fijo, ¿a qué número tiende el cociente cuando $n \to \infty$?`, answer: ans.num(0) },
      };
    }
    case 'fact': {
      const b = level === 1 ? 1 : rng.int(2, 4);
      return {
        tex: b === 1 ? r`n!\,${X}^{n}` : r`\frac{n!\,${X}^{n}}{${b}^{n}}`,
        coef: b === 1 ? '(n)!' : `(n)!/${b}^(n)`,
        from: 0,
        ratio: b === 1 ? r`(n+1)${mod}` : r`\frac{(n+1)${mod}}{${b}}`,
        limit: r`\infty`,
        why: r`Si $x \neq ${a}$, el factor $n+1$ crece sin límite y el cociente tiende a $\infty > 1$; solo converge en $x = ${a}$.`,
        R: fr(0),
        ask: { prompt: r`Si $x \neq ${a}$, ¿a qué tiende el cociente? (escribe inf si crece sin límite)`, answer: ans.special('inf') },
      };
    }
    case 'simp': {
      const j = rng.int(1, 2);
      const b = rng.int(2, 5);
      const num = j === 1 ? '(n+1)!' : '(n+2)!';
      return {
        tex: r`\frac{${num}}{n!\,${b}^{n}}${X}^{n}`,
        coef: `(n+${j})!/((n)!*${b}^(n))`,
        from: 0,
        ratio: r`\frac{n+${j + 1}}{n+1}\cdot\frac{${mod}}{${b}}`,
        limit: r`\frac{1}{${b}}${mod}`,
        why: r`El factor $\frac{n+${j + 1}}{n+1}$ tiende a $1$, así que el límite es $\frac{1}{${b}}${mod}$.`,
        R: fr(b),
        ask: { prompt: r`¿Qué número multiplica a $${mod}$ en el límite?`, answer: ans.frac(1, b) },
      };
    }
    case 'central':
      return {
        tex: r`\frac{(2n)!}{(n!)^{2}}${X}^{n}`,
        coef: '(2*n)!/((n)!)^2',
        from: 0,
        ratio: r`\frac{2(2n+1)}{n+1}${mod}`,
        limit: r`4${mod}`,
        why: r`$\frac{2(2n+1)}{n+1} = \frac{4n+2}{n+1} \to 4$.`,
        R: fr(1, 4),
        ask: { prompt: r`¿A qué número tiende $\frac{2(2n+1)}{n+1}$ cuando $n \to \infty$?`, answer: ans.num(4) },
      };
    case 'inversa':
      return {
        tex: r`\frac{(n!)^{2}}{(2n)!}${X}^{n}`,
        coef: '((n)!)^2/(2*n)!',
        from: 0,
        ratio: r`\frac{n+1}{2(2n+1)}${mod}`,
        limit: r`\frac{1}{4}${mod}`,
        why: r`$\frac{n+1}{2(2n+1)} = \frac{n+1}{4n+2} \to \frac{1}{4}$.`,
        R: fr(4),
        ask: { prompt: r`¿A qué número tiende $\frac{n+1}{2(2n+1)}$ cuando $n \to \infty$?`, answer: ans.frac(1, 4) },
      };
    case 'triple':
      return {
        tex: r`\frac{(3n)!}{(n!)^{3}}${X}^{n}`,
        coef: '(3*n)!/((n)!)^3',
        from: 0,
        ratio: r`\frac{3(3n+2)(3n+1)}{(n+1)^{2}}${mod}`,
        limit: r`27${mod}`,
        why: r`$\frac{3(3n+2)(3n+1)}{(n+1)^{2}} = \frac{27n^{2} + 27n + 6}{n^{2} + 2n + 1} \to 27$.`,
        R: fr(1, 27),
        ask: { prompt: r`¿A qué número tiende $\frac{3(3n+2)(3n+1)}{(n+1)^{2}}$ cuando $n \to \infty$?`, answer: ans.num(27) },
      };
    default:
      return {
        tex: r`\frac{${X}^{n}}{(2n)!}`,
        coef: '1/(2*n)!',
        from: 0,
        ratio: r`\frac{${mod}}{(2n+2)(2n+1)}`,
        limit: '0',
        why: r`Para cualquier $x$ fijo, el denominador $(2n+2)(2n+1)$ crece sin límite y el cociente tiende a $0 < 1$.`,
        R: 'inf',
        ask: { prompt: r`Para un $x$ fijo, ¿a qué número tiende el cociente cuando $n \to \infty$?`, answer: ans.num(0) },
      };
  }
}

function factoriales(rng: Rng, level: Level): Problem {
  const a = level === 1 ? 0 : rng.pick([0, 0, -3, -2, -1, 1, 2, 3]);
  const it = factItem(rng, level, a);
  const infinite = it.R === 'inf';
  const R = it.R === 'inf' ? null : it.R;
  const answer = infinite ? ans.special('inf') : R!.isZero() ? ans.num(0) : ans.frac(R!);
  const finalText = infinite
    ? r`El límite es menor que $1$ para todo $x$, así que la serie converge siempre: $R = \infty$ y el intervalo de convergencia es $(-\infty, \infty)$.`
    : R!.isZero()
      ? r`La serie solo converge en el centro $x = ${a}$ (donde todos los términos con $n \ge 1$ valen $0$): $R = 0$.`
      : r`Converge si $\lim < 1$, es decir, si $|x - ${fmt.paren(a)}| < ${fmt.num(R!)}$: $R = ${fmt.num(R!)}$.`;
  return {
    variant: 'factoriales',
    statement: r`Halla el radio de convergencia de la serie $\displaystyle\sum_{n=0}^{\infty} ${it.tex}$. Si el radio es infinito, escribe **inf**; si la serie solo converge en su centro, escribe $0$.`,
    answer,
    oracle: { kind: 'power-series', coef: it.coef, center: a, from: it.from },
    seconds: 100,
    hints: [
      r`Usa la prueba de la razón y simplifica los factoriales: $(n+1)! = (n+1)\,n!$.`,
      r`Un cociente que tiende a $0$ da radio infinito; uno que crece sin límite (para $x \neq a$) da radio $0$; uno que tiende a un número por $|x - a|$ da un radio finito.`,
    ],
    solution: [
      step(
        r`Forma $\left|\frac{u_{n+1}}{u_n}\right|$ y simplifica los factoriales y las potencias.`,
        r`\left|\frac{u_{n+1}}{u_n}\right| = ${it.ratio}`,
      ),
      step(r`Toma el límite cuando $n \to \infty$. ${it.why}`, r`\lim_{n \to \infty} \left|\frac{u_{n+1}}{u_n}\right| = ${it.limit}`, {
        prompt: it.ask.prompt,
        answer: it.ask.answer,
      }),
      step(finalText),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: prueba de la raíz                                              */
/* -------------------------------------------------------------------------- */

function raiz(rng: Rng, level: Level): Problem {
  const a = level === 2 ? rng.pick([0, -2, 1, 2, 3]) : rng.pick([-3, -2, -1, 1, 2, 3, 4]);
  const k = rng.int(2, 4);
  const kind = rng.pick(['A', 'B'] as const);
  const R = kind === 'A' ? fr(k) : fr(1, k);
  const X = a === 0 ? 'x' : `(${baseTex(a)})`;
  const mod = absX(a);
  const base = kind === 'A' ? r`\frac{n}{${k}n+1}` : r`\frac{${k}n}{n+1}`;
  const coef = kind === 'A' ? `(n/(${k}*n+1))^(n)` : `(${k}*n/(n+1))^(n)`;
  const L = R.inv();
  const sum = r`\sum_{n=1}^{\infty} \left(${base}\right)^{n} ${X}^{n}`;
  const lo = fr(a).sub(R);
  const hi = fr(a).add(R);
  const interval = level === 3;
  const limitEnd = kind === 'A' ? r`e^{-1/${k}}` : r`e^{-1}`;
  const endTerm = kind === 'A' ? r`\left(\frac{${k}n}{${k}n+1}\right)^{n}` : r`\left(\frac{n}{n+1}\right)^{n}`;
  const steps = [
    step(
      r`Usa la prueba de la raíz: $\sqrt[n]{|u_n|}$ elimina el exponente $n$ del término general.`,
      r`\sqrt[n]{|u_n|} = ${base}\,${mod}`,
    ),
    step(
      kind === 'A'
        ? r`Cuando $n \to \infty$, $\frac{n}{${k}n+1} \to \frac{1}{${k}}$ (el término dominante es $${k}n$).`
        : r`Cuando $n \to \infty$, $\frac{${k}n}{n+1} \to ${k}$ (el término dominante en el denominador es $n$).`,
      r`\lim_{n \to \infty} \sqrt[n]{|u_n|} = ${limTex(L, a)}`,
      { prompt: r`¿Qué número multiplica a $${mod}$ en el límite?`, answer: ans.frac(L) },
    ),
    step(
      r`La serie converge si ese límite es menor que $1$.`,
      r`${limTex(L, a)} < 1 \iff ${mod} < ${fmt.num(R)}`,
    ),
  ];
  if (!interval) {
    steps.push(step(r`El radio de convergencia es $R = ${fmt.num(R)}$.`));
  } else {
    steps.push(
      step(
        r`El intervalo abierto es $(a - R,\ a + R)$ con centro $a = ${a}$.`,
        fmt.interval(lo, hi),
        { prompt: r`¿Cuál es el extremo derecho del intervalo abierto?`, answer: ans.frac(hi) },
      ),
      step(
        r`En cualquiera de los dos extremos, $|x - a| = ${fmt.num(R)}$ y el valor absoluto del término general es $${endTerm}$, que tiende a $${limitEnd} \neq 0$ (por el límite $\left(1 + \frac{1}{m}\right)^{m} \to e$). Los términos no tienden a $0$: la serie **diverge** en ambos extremos.`,
        fmt.interval(lo, hi),
      ),
    );
  }
  return {
    variant: 'raiz',
    statement: interval
      ? r`Halla el intervalo de convergencia de la serie $${sum}$. Escríbelo en notación de intervalos.`
      : r`Halla el radio de convergencia de la serie $${sum}$. Escribe el radio como entero o como fracción simplificada.`,
    answer: interval ? ans.interval(ex.interval(lo, hi)) : ans.frac(R),
    oracle: { kind: 'power-series', coef, center: a, from: 1 },
    seconds: interval ? 150 : 100,
    hints: [
      r`Como todo el término está elevado a la $n$, la prueba de la raíz es más cómoda que la de la razón: $\sqrt[n]{|u_n|}$.`,
      interval
        ? r`Para los extremos, calcula a qué tiende el valor absoluto del término general cuando $|x - a| = R$.`
        : r`Calcula $\lim \sqrt[n]{|u_n|}$; es un número por $|x - a|$ y debe ser menor que $1$.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

const partial = (n: number): string => `1 + ${Array.from({ length: n }, (_, i) => `x^${i + 1}`).join(' + ')}`;
const ptl = (n: number): string => {
  const u = '((x-a)/b)';
  return `1 + ${Array.from({ length: n }, (_, i) => `${u}^${i + 1}`).join(' + ')}`;
};

export default defineTopic({
  id: 'series-potencias/radio-intervalo',

  lesson: {
    intro: r`Una **serie de potencias** es un polinomio con infinitos términos: $\sum c_n (x-a)^n$. Para cada valor de $x$ puede converger o divergir, y los valores donde converge siempre forman un intervalo centrado en $a$. Su semiancho es el **radio de convergencia** $R$; se calcula con la prueba de la razón o de la raíz, y los dos extremos se revisan aparte.`,

    visual: {
      text: r`Mira la recta numérica: el punto \rojo{rojo} es el **centro** $\rojo{a}$ y la franja \azul{azul} es el conjunto de valores de $x$ donde la serie converge. La distancia del centro a cada borde es el **radio** $\azul{R}$:

$$|x - \rojo{a}| < \azul{R}$$

Los extremos pueden estar dentro (punto lleno) o fuera (punto vacío): hay que revisarlos uno por uno. En la gráfica, la serie geométrica $1 + x + x^{2} + \cdots$ tiene centro $0$ y radio $1$: entre las rayas rojas, las sumas parciales (verde y naranja) se pegan a la curva azul $\frac{1}{1-x}$; fuera de ellas se separan cada vez más.`,
      figures: [
        {
          figure: numberline({
            range: [-4, 8],
            intervals: [{ from: -1, to: 5, fromClosed: false, toClosed: true, color: 'azul' }],
            points: [
              { x: 2, label: 'a', color: 'rojo' },
              { x: -1, label: 'a - R', open: true, color: 'azul' },
              { x: 5, label: 'a + R', color: 'azul' },
            ],
            alt: `Recta numérica de menos cuatro a ocho con una franja azul desde menos uno, con punto vacío, hasta cinco, con punto lleno, y el centro, dos, marcado en rojo.`,
          }),
          caption: r`Centro $a = 2$ y radio $R = 3$. El extremo $-1$ queda fuera y el $5$ queda dentro: el intervalo es $(-1, 5]$.`,
        },
        {
          figure: graph({
            x: [-2, 1.8],
            y: [-2, 8],
            fns: [
              { expr: '1/(1-x)', color: 'azul', label: r`\frac{1}{1-x}` },
              { expr: partial(3), color: 'verde' },
              { expr: partial(7), color: 'naranja' },
            ],
            vlines: [
              { at: -1, color: 'rojo', dashed: true },
              { at: 1, color: 'rojo', dashed: true },
            ],
            alt: `Curva azul de uno entre uno menos equis con una asíntota en equis igual a uno, y dos polinomios, verde y naranja, que se pegan a la curva entre las rayas rojas de menos uno y uno y se separan fuera de ellas.`,
          }),
          caption: r`Entre $-1$ y $1$ las sumas parciales se acercan a la curva \azul{azul}; fuera del intervalo de convergencia se alejan.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en una serie de potencias como un polinomio que nunca termina. Si le das un valor a equis, a veces la suma se estabiliza en un número y a veces se dispara. ' +
        'Lo notable es que los valores buenos siempre forman un intervalo, centrado en un punto al que llamamos el centro. La distancia del centro hasta cada borde se llama radio de convergencia. ' +
        'Dentro del radio, la serie converge; fuera del radio, diverge. ' +
        'Para encontrar el radio usamos la prueba de la razón: divides un término entre el anterior, tomas el límite cuando ene crece, y exiges que ese límite sea menor que uno. ' +
        'De ahí sale una desigualdad con valor absoluto, y de ella, el radio. ' +
        'Pero ojo: justo en los dos bordes la prueba no decide nada, porque el límite vale uno. Allí tienes que sustituir cada extremo en la serie y revisarlo por separado. ' +
        'En un borde puede converger, en el otro divergir, o pasar lo mismo en los dos.',
      mnemonic: 'Primero la razón, luego los bordes.',
      selfTalk: '¿Por qué la prueba de la razón te da el radio pero no te dice qué pasa justo en los dos extremos? ¿Cómo lo averiguas?',
    },

    reading: {
      text: r`**Definición.** Una serie de potencias centrada en $a$ es una serie de la forma $\sum_{n=0}^{\infty} c_n (x-a)^n$. Para cada $x$ es una serie numérica que puede converger o diverger.

**Teorema.** Para toda serie de potencias ocurre exactamente una de estas tres cosas:

- converge solo en $x = a$ ($R = 0$);
- converge para todo $x$ ($R = \infty$);
- existe $R > 0$ tal que converge (absolutamente) si $|x - a| < R$ y diverge si $|x - a| > R$.

El conjunto de convergencia es un intervalo con centro $a$; con $|x-a| = R$ puede ser abierto, cerrado o semiabierto.

**Procedimiento.**

1. Aplica la prueba de la razón a $u_n = c_n(x-a)^n$ (o la de la raíz si hay potencias $n$-ésimas): calcula $L(x) = \lim \left|\frac{u_{n+1}}{u_n}\right|$.
2. Resuelve $L(x) < 1$ para obtener $|x - a| < R$.
3. Escribe el intervalo abierto $(a - R,\ a + R)$.
4. Sustituye $x = a - R$ y $x = a + R$ y decide cada serie numérica con otra prueba (divergencia, serie $p$, alternante, comparación).
5. Incluye en el intervalo solo los extremos donde converge.

**Notas.** Si el límite existe, $R = \lim \left|\frac{c_n}{c_{n+1}}\right|$ y, por la prueba de la raíz, $R = \dfrac{1}{\lim \sqrt[n]{|c_n|}}$. Con factoriales, el límite suele dar $R = \infty$ o $R = 0$.`,
      terms: [
        { term: 'Centro', def: r`El número $a$ de la serie $\sum c_n (x-a)^n$: el punto alrededor del cual se construye el intervalo de convergencia.` },
        { term: 'Radio de convergencia', def: r`El número $R$ tal que la serie converge si $|x - a| < R$ y diverge si $|x - a| > R$.` },
        { term: 'Intervalo de convergencia', def: r`El conjunto de valores de $x$ donde la serie converge, incluyendo los extremos que cumplan.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve los deslizadores $a$ y $b$. La serie geométrica $\sum \left(\frac{x-a}{b}\right)^{n}$ tiene centro $a$ y radio $b$. **Antes de mover**, predice entre qué valores de $x$ se pegarán las sumas parciales a la curva azul. Luego comprueba: 1) deja $a = 0$ y duplica $b$; 2) deja $b$ fijo y mueve $a$; 3) busca una combinación para que el intervalo abierto sea $(-1, 5)$. ¿Qué valores de $a$ y $b$ necesitaste? ¿Qué pasa con las curvas verde y naranja justo fuera de las rayas?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -3, max: 3, step: 0.5, value: 0 },
          { name: 'b', label: 'b', min: 1, max: 4, step: 0.5, value: 2 },
        ],
        graph: graph({
          x: [-9, 9],
          y: [-4, 8],
          fns: [
            { expr: 'b/(b-(x-a))', color: 'azul' },
            { expr: ptl(3), color: 'verde' },
            { expr: ptl(8), color: 'naranja' },
          ],
          vlines: [
            { at: 'a-b', color: 'rojo', dashed: true },
            { at: 'a+b', color: 'rojo', dashed: true },
          ],
          points: [{ x: 'a', y: 0, color: 'rojo' }],
          alt: `Curva azul con asíntota vertical, dos polinomios que la aproximan y dos rayas rojas que marcan los extremos del intervalo de convergencia, alrededor de un centro rojo sobre el eje.`,
        }),
        readouts: [
          { label: r`Radio $R$`, expr: 'b', decimals: 1 },
          { label: r`Extremo izquierdo $a - R$`, expr: 'a-b', decimals: 1 },
          { label: r`Extremo derecho $a + R$`, expr: 'a+b', decimals: 1 },
        ],
        prompt: r`Las sumas parciales (\verde{verde}, \naranja{naranja}) se parecen a la curva \azul{azul} solo entre las rayas rojas.`,
      },
    },

    formulas: [
      r`\sum_{n=0}^{\infty} c_n (x-a)^n`,
      r`|x - a| < R \iff a - R < x < a + R`,
      r`R = \lim_{n \to \infty} \left|\frac{c_n}{c_{n+1}}\right|`,
      r`R = \frac{1}{\lim_{n \to \infty} \sqrt[n]{|c_n|}}`,
    ],

    mistakes: [
      {
        wrong: r`Si $\left|\frac{c_{n+1}}{c_n}\right| \to 2$, entonces $R = 2$.`,
        right: r`Si $\left|\frac{c_{n+1}}{c_n}\right| \to 2$, entonces $R = \frac{1}{2}$.`,
        why: r`La serie converge cuando $L\,|x-a| < 1$, es decir, $|x - a| < \frac{1}{L}$. El radio es el **inverso** del límite del cociente $\frac{c_{n+1}}{c_n}$ (o el límite de $\frac{c_n}{c_{n+1}}$).`,
      },
      {
        wrong: r`Como $R = 2$, la serie $\sum \frac{x^{n}}{n\,2^{n}}$ converge en $(-2, 2)$.`,
        right: r`Converge en $[-2, 2)$: en $x = -2$ queda $\sum \frac{(-1)^{n}}{n}$, que converge.`,
        why: r`La prueba de la razón no dice nada cuando el límite vale $1$, que es lo que pasa en los extremos. Hay que sustituir $x = a - R$ y $x = a + R$ y estudiar cada serie numérica.`,
      },
      {
        wrong: r`Para $\sum \frac{(x-3)^{n}}{2^{n}}$ el intervalo es $(-2, 2)$.`,
        right: r`El intervalo es $(1, 5)$.`,
        why: r`El radio es $2$, pero el centro es $a = 3$, no $0$. El intervalo abierto es $(a - R,\ a + R) = (3 - 2,\ 3 + 2)$.`,
      },
    ],

    realWorld: r`El radio de convergencia dice para qué valores de $x$ puede usarse una serie en lugar de la función que representa. Esa es la base de cómo se calculan funciones como $e^{x}$ o $\operatorname{sen} x$ en una calculadora y de cómo se resuelven ecuaciones diferenciales con series.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['radio', 'intervalo', 'factoriales'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'intervalo':
        return intervalo(rng, level);
      case 'factoriales':
        return factoriales(rng, level);
      case 'raiz':
        return raiz(rng, level === 1 ? 2 : level);
      default:
        return radio(rng, level);
    }
  },
});
