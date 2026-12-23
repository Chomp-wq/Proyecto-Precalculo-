/**
 * Funciones racionales: asíntota horizontal comparando los grados del numerador y del denominador.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, Poly, gcd } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { fr, lin, prod, coprime, fracTex, factoredFracTex, divTex, randPoly } from './_funciones-racionales';

const VARIANTS = ['calcular', 'clasificar', 'parametro'] as const;
type Variant = (typeof VARIANTS)[number];

/** Término dominante `a x^{n}` en LaTeX. */
function dominant(p: Poly): string {
  const n = p.degree;
  return fmt.coef(p.lead, n === 0 ? '' : n === 1 ? 'x' : `x^{${n}}`) || String(p.lead.toNumber());
}

const termWord = (n: number): string => (n === 0 ? 'una constante' : n === 1 ? 'una recta' : n === 2 ? 'un polinomio de grado 2' : `un polinomio de grado ${n}`);

interface Pair {
  N: Poly;
  D: Poly;
  /** Texto de la función como se muestra al estudiante. */
  shown: string;
  /** Texto factorizado (solo si se muestra factorizada). */
  factored?: string;
}

/** Funciones sin factores comunes con grados (n, m) dados. */
function plainPair(rng: Rng, n: number, m: number, leadMax = 5): Pair {
  let N = randPoly(rng, n, leadMax);
  let D = randPoly(rng, m, leadMax);
  for (let i = 0; i < 100 && !(coprime(N, D) && !N.lead.abs().equals(D.lead.abs())); i++) {
    N = randPoly(rng, n, leadMax);
    D = randPoly(rng, m, leadMax);
  }
  return { N, D, shown: fracTex(N, D) };
}

/** Funciones factorizadas: c·Π(x − z) / Π(u x − s). */
function factoredPair(rng: Rng, n: number, m: number): Pair {
  for (let i = 0; i < 200; i++) {
    const roots = rng.distinctInts(n + m, -5, 5);
    const nf = roots.slice(0, n).map((z) => lin(z));
    const df = roots.slice(n).map((p) => lin(p));
    // Un factor del denominador (o del numerador) con coeficiente principal ≠ 1.
    const u = rng.pick([2, 3]);
    const target = rng.bool(0.6) ? df : nf;
    const k = rng.int(0, target.length - 1);
    const s = rng.intNZ(-5, 5);
    if (gcd(Math.abs(s), u) !== 1) continue;
    const fracRoot = Frac.of(s, u);
    if (roots.some((z) => fracRoot.equals(z))) continue;
    target[k] = lin(fracRoot, u);
    const c = rng.pick([1, 2, 3, -1, -2]);
    const N = prod(nf, c);
    const D = prod(df);
    if (!coprime(N, D)) continue;
    if (N.lead.abs().equals(D.lead.abs())) continue;
    return { N, D, shown: factoredFracTex(c, nf, df), factored: factoredFracTex(c, nf, df) };
  }
  const N = Poly.of(2, 1);
  const D = Poly.of(3, -1);
  return { N, D, shown: fracTex(N, D) };
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: calcular la asíntota horizontal                                */
/* -------------------------------------------------------------------------- */

function calcular(rng: Rng, level: Level): Problem {
  let pair: Pair;
  if (level === 1) {
    const m = rng.pick([1, 1, 2]);
    pair = plainPair(rng, m === 2 ? 1 : 1, m, 4);
  } else if (level === 2) {
    const [n, m] = rng.pick([
      [2, 2], [2, 2], [1, 2], [2, 3], [1, 1], [3, 3], [1, 3],
    ]);
    pair = plainPair(rng, n, m, 6);
  } else {
    const [n, m] = rng.pick([
      [2, 2], [3, 3], [1, 2], [2, 3], [3, 3], [2, 2],
    ]);
    pair = factoredPair(rng, n, m);
  }
  const { N, D } = pair;
  const n = N.degree;
  const m = D.degree;
  const ratio = N.lead.div(D.lead);
  const L = n < m ? fr(0) : ratio;
  const domN = dominant(N);
  const domD = dominant(D);

  const stepCompare =
    n < m
      ? step(
          r`Como el grado del numerador ($${n}$) es **menor** que el del denominador ($${m}$), el denominador crece mucho más rápido que el numerador y la fracción se achica hasta $0$.`,
          r`\frac{${domN}}{${domD}} \to 0 \quad \text{cuando } |x| \to \infty`,
        )
      : step(
          r`Como los grados son **iguales** ($${n}$), las potencias de $x$ se cancelan y queda el cociente de los coeficientes principales.`,
          r`\frac{${domN}}{${domD}} = ${divTex(N.lead, D.lead)}`,
        );

  return {
    variant: 'calcular',
    statement: r`Halla la asíntota horizontal de $f(x) = ${pair.shown}$. Escribe su ecuación.`,
    answer: ans.eq('y', L.toExpr(), 'explicit'),
    seconds: level === 1 ? 45 : 90,
    hints: [
      r`Compara el grado del numerador con el del denominador. ${level === 3 ? 'Si la función está factorizada, el coeficiente principal es el producto de los coeficientes de $x$ de todos los factores.' : 'Mira el término de mayor grado de cada uno.'}`,
      n < m
        ? r`El denominador tiene mayor grado: piensa a qué número se acerca la fracción cuando $x$ es enorme.`
        : r`Si los grados son iguales, la asíntota es $y = \frac{\text{coef. principal del numerador}}{\text{coef. principal del denominador}}$.`,
    ],
    solution: [
      step(
        pair.factored
          ? r`Para $|x|$ muy grande, en cada polinomio manda su término de mayor grado. Multiplica los factores para ver el término dominante del numerador y del denominador, y anota sus grados.`
          : r`Para $|x|$ muy grande, en cada polinomio manda su término de mayor grado. Identifica el grado del numerador y el del denominador.`,
        r`\text{numerador: } ${domN} \;(\text{grado } ${n}), \qquad \text{denominador: } ${domD} \;(\text{grado } ${m})`,
        { prompt: r`¿Qué grado tiene el denominador?`, answer: ans.num(m) },
      ),
      stepCompare,
      step(r`La asíntota horizontal es la recta $y = ${fmt.num(L)}$.`, r`y = ${fmt.num(L)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: clasificar según los grados                                    */
/* -------------------------------------------------------------------------- */

function clasificar(rng: Rng, level: Level): Problem {
  const caseKind = rng.pick(['menor', 'igual', 'mayor'] as const);
  let n = 1;
  let m = 1;
  if (level === 1) {
    [n, m] = caseKind === 'menor' ? [1, 2] : caseKind === 'igual' ? [1, 1] : [2, 1];
  } else {
    m = rng.int(1, level === 2 ? 3 : 4);
    n = caseKind === 'menor' ? rng.int(0, m - 1) : caseKind === 'igual' ? m : m + rng.int(1, 2);
    if (n === 0 && level === 2) n = 1;
    if (caseKind === 'menor' && m === 1) n = 0;
    if (n === 0 && m < 1) m = 1;
  }
  let pair: Pair;
  if (level === 3 && n >= 1) pair = factoredPair(rng, n, m);
  else pair = plainPair(rng, n, m, 6);
  const { N, D } = pair;
  n = N.degree;
  m = D.degree;
  const kind = n < m ? 'menor' : n === m ? 'igual' : 'mayor';
  const ratio = N.lead.div(D.lead);
  const recip = D.lead.div(N.lead);

  const optZero = r`$y = 0$`;
  const optRatio = r`$y = ${fmt.num(ratio)}$`;
  const optNone = r`No tiene asíntota horizontal`;
  const optRecip = r`$y = ${fmt.num(recip)}$`;
  const correct = kind === 'menor' ? 0 : kind === 'igual' ? 1 : 2;

  const domN = dominant(N);
  const domD = dominant(D);
  const conclusion =
    kind === 'menor'
      ? r`El denominador gana: la fracción se acerca a $0$. La asíntota horizontal es $y = 0$.`
      : kind === 'igual'
        ? r`Hay empate: la fracción se acerca al cociente de los coeficientes principales, $${divTex(N.lead, D.lead)}$. La asíntota horizontal es $y = ${fmt.num(ratio)}$.`
        : r`Gana el numerador: la fracción crece sin límite en valor absoluto y no se acerca a ningún número. No hay asíntota horizontal.`;

  return {
    variant: 'clasificar',
    statement: r`¿Cuál es la asíntota horizontal de $f(x) = ${pair.shown}$?`,
    answer: ans.choice([optZero, optRatio, optNone, optRecip], correct),
    seconds: 50,
    hints: [
      r`Compara el grado del numerador con el del denominador; eso decide el caso.`,
      r`Grado del numerador menor: $y = 0$. Grados iguales: cociente de coeficientes principales. Grado del numerador mayor: no hay asíntota horizontal.`,
    ],
    solution: [
      step(
        r`Identifica el término dominante y el grado del numerador y del denominador.`,
        r`\text{numerador: } ${domN} \;(\text{grado } ${n}), \qquad \text{denominador: } ${domD} \;(\text{grado } ${m})`,
        { prompt: r`¿Cuánto vale $n - m$ (grado del numerador menos grado del denominador)?`, answer: ans.num(n - m) },
      ),
      step(
        kind === 'menor'
          ? r`El grado del numerador es menor que el del denominador ($${n} < ${m}$).`
          : kind === 'igual'
            ? r`Los grados son iguales ($${n} = ${m}$).`
            : r`El grado del numerador es mayor que el del denominador ($${n} > ${m}$).`,
      ),
      step(conclusion),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: parámetro para una asíntota dada                               */
/* -------------------------------------------------------------------------- */

function parametro(rng: Rng, level: Level): Problem {
  const deg = level === 1 ? 1 : level === 2 ? 2 : 3;
  const inNumerator = rng.bool();
  let k = 3;
  let other = 2; // coeficiente principal del polinomio sin parámetro
  for (let i = 0; i < 100; i++) {
    k = rng.intNZ(-7, 7);
    other = rng.intNZ(level === 3 ? -6 : -5, level === 3 ? 6 : 5, [1, -1]);
    // La asíntota es k/other (numerador) o other/k (denominador): evita 1 y −1.
    if (Math.abs(k) === Math.abs(other)) continue;
    if (level >= 2 && gcd(Math.abs(k), Math.abs(other)) === 1 && rng.bool(0.4)) continue;
    break;
  }
  const t = inNumerator ? Frac.of(k, other) : Frac.of(other, k);
  // El coeficiente literal `k` se arma a mano para no depender de un número.
  const withK = (rest: string, body: string): string => `k${body}${rest}`;
  const kBody = deg === 1 ? 'x' : `x^{${deg}}`;
  const restOf = (restMax: number): string => {
    const items: [number, string][] = [];
    for (let p = deg - 1; p >= 0; p--) {
      const co = p === deg - 1 && deg > 1 && rng.bool(0.4) ? 0 : rng.int(-restMax, restMax);
      items.push([co, p === 0 ? '' : p === 1 ? 'x' : `x^{${p}}`]);
    }
    if (items.every(([co]) => co === 0)) items[items.length - 1][0] = rng.intNZ(-restMax, restMax);
    const s = fmt.terms(items);
    return s === '0' ? '' : s.startsWith('-') ? ` - ${s.slice(1)}` : ` + ${s}`;
  };
  const kPoly = withK(restOf(level === 3 ? 6 : 5), kBody);
  const otherPoly = (() => {
    const rest = restOf(level === 3 ? 6 : 5);
    return `${fmt.coef(other, kBody)}${rest}`;
  })();
  const numTex = inNumerator ? kPoly : otherPoly;
  const denTex = inNumerator ? otherPoly : kPoly;
  const tTex = fmt.num(t);

  const eqSolve = inNumerator
    ? r`\frac{k}{${other}} = ${tTex} \;\Rightarrow\; k = ${tTex} \cdot ${fmt.paren(other)} = ${k}`
    : r`\frac{${other}}{k} = ${tTex} \;\Rightarrow\; k = ${other} \div ${fmt.paren(t)} = ${k}`;

  return {
    variant: 'parametro',
    statement: r`Halla el valor de $k$ para que la gráfica de $f(x) = \dfrac{${numTex}}{${denTex}}$ tenga como asíntota horizontal la recta $y = ${tTex}$.`,
    answer: ans.num(k),
    oracle: { kind: 'roots', lhs: inNumerator ? `k/(${other})` : `(${other})/k`, rhs: t.toExpr(), var: 'k' },
    seconds: 90,
    hints: [
      r`El numerador y el denominador tienen el mismo grado, así que la asíntota horizontal es el cociente de sus coeficientes principales.`,
      r`Escribe ese cociente (donde aparece $k$) e iguálalo a $${tTex}$; después despeja $k$.`,
    ],
    solution: [
      step(
        r`Los dos polinomios tienen grado $${deg}$, así que la asíntota horizontal es $y = \dfrac{\text{coef. principal del numerador}}{\text{coef. principal del denominador}}$.`,
        r`y = ${inNumerator ? r`\frac{k}{${other}}` : r`\frac{${other}}{k}`}`,
        { prompt: inNumerator ? r`¿Cuál es el coeficiente principal del denominador?` : r`¿Cuál es el coeficiente principal del numerador?`, answer: ans.num(other) },
      ),
      step(r`Iguala ese cociente al valor pedido, $${tTex}$, y despeja $k$.`, eqSolve),
      step(r`Con $k = ${k}$ la asíntota horizontal es $y = ${tTex}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'funciones-racionales/asintotas-horizontales',

  lesson: {
    intro: r`Una **asíntota horizontal** es una recta $y = L$ a la que la gráfica se acerca cuando $x$ se hace muy grande, hacia la derecha o hacia la izquierda: describe el comportamiento a largo plazo. En una función racional se decide comparando el grado del numerador ($n$) con el del denominador ($m$): si el denominador manda, $y = 0$; si empatan, $y$ es el cociente de los coeficientes principales; si manda el numerador, no hay.`,

    visual: {
      text: r`Mira $f(x) = \dfrac{\verde{2}x^{2}}{\naranja{1}x^{2} - 1}$. Arriba y abajo hay un polinomio de grado $2$: los grados empatan. Para $x$ muy grande los términos de grado menor casi no pesan, y $f(x)$ se comporta como $\dfrac{\verde{2}x^{2}}{\naranja{1}x^{2}} = \verde{2}$. Por eso la curva se pega a la recta \verde{verde punteada} $y = 2$ en los dos extremos. Las rectas \rojo{rojas} son asíntotas verticales; no tienen nada que ver con la horizontal.

La tabla resume los tres casos posibles.`,
      figures: [
        {
          figure: graph({
            x: [-8, 8],
            y: [-5, 9],
            fns: [{ expr: '2x^2/(x^2-1)', color: 'azul' }],
            hlines: [{ at: 2, color: 'verde', dashed: true, label: r`y = 2` }],
            vlines: [
              { at: -1, color: 'rojo', dashed: true },
              { at: 1, color: 'rojo', dashed: true },
            ],
            alt: `Curva azul con una recta horizontal punteada verde en y igual a dos, a la que la curva se acerca por los dos extremos, y dos rectas verticales punteadas rojas en x igual a menos uno y a uno.`,
          }),
          caption: r`En los extremos la curva se acerca a la recta \verde{$y = 2$}; la razón es $\dfrac{\verde{2}}{\naranja{1}}$, el cociente de los coeficientes principales.`,
        },
        {
          figure: table({
            headers: ['Grados', 'Quién manda', 'Asíntota horizontal'],
            rows: [
              [r`$n < m$`, 'El denominador', r`$y = 0$`],
              [r`$n = m$`, 'Empatan', r`$y = \dfrac{a_n}{b_m}$ (coeficientes principales)`],
              [r`$n > m$`, 'El numerador', 'No hay'],
            ],
            alt: 'Tabla de tres filas: si el grado del numerador es menor, la asíntota horizontal es y igual a cero; si es igual, es el cociente de los coeficientes principales; si es mayor, no hay asíntota horizontal.',
          }),
          caption: r`$n$ es el grado del numerador, $m$ el del denominador, $a_n$ y $b_m$ sus coeficientes principales.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina una carrera entre el numerador y el denominador cuando equis se hace gigantesca. Lo que decide la carrera es el grado, es decir, la potencia más alta de equis que hay arriba y abajo. ' +
        'Si el denominador tiene mayor grado, gana el denominador: la fracción se vuelve cada vez más pequeña y se acerca a cero. Entonces la asíntota horizontal es la recta y igual a cero. ' +
        'Si el grado de arriba y el de abajo son iguales, hay empate. Las potencias de equis se cancelan y lo único que queda es el cociente de los números que acompañan a la potencia más alta, los coeficientes principales. Ese cociente es la altura de la asíntota. ' +
        'Y si gana el numerador, la fracción crece sin parar y no se acerca a ningún número: no hay asíntota horizontal. ' +
        'Una última cosa: la curva sí puede cruzar su asíntota horizontal en algún punto del medio. Lo que importa es cómo termina, muy a la derecha y muy a la izquierda.',
      mnemonic: 'Gana el de abajo, cero; empate, cociente; gana el de arriba, nada.',
      selfTalk: 'Explica por qué, cuando equis es enorme, solo importa el término de mayor grado de cada polinomio.',
    },

    reading: {
      text: r`**Definición.** La recta $y = L$ es una **asíntota horizontal** de $f$ si $f(x) \to L$ cuando $x \to \infty$ o cuando $x \to -\infty$.

**Regla.** Sea $f(x) = \dfrac{P(x)}{Q(x)}$ con $P$ de grado $n$ y coeficiente principal $a_n$, y $Q$ de grado $m$ y coeficiente principal $b_m$.

1. Si $n < m$, la asíntota horizontal es $y = 0$.
2. Si $n = m$, la asíntota horizontal es $y = \dfrac{a_n}{b_m}$.
3. Si $n > m$, no hay asíntota horizontal.

**Justificación.** Al dividir numerador y denominador entre $x^{m}$, todos los términos de la forma $\dfrac{c}{x^{k}}$ con $k > 0$ tienden a $0$ cuando $|x| \to \infty$. Solo sobreviven los cocientes de los términos dominantes.

**Notas.**

- Una función racional tiene a lo más una asíntota horizontal, y es la misma en $+\infty$ y en $-\infty$.
- La gráfica **puede** cruzar su asíntota horizontal en valores intermedios de $x$; lo que describe la asíntota es el comportamiento en los extremos. (Una asíntota vertical, en cambio, nunca se cruza.)
- Si $n = m + 1$ tampoco hay asíntota horizontal, pero hay una asíntota oblicua (tema siguiente).
- Si la función está factorizada, el coeficiente principal es el producto de los coeficientes de $x$ de todos los factores.`,
      terms: [
        { term: 'Asíntota horizontal', def: r`Recta $y = L$ a la que se acerca $f(x)$ cuando $x \to \infty$ o $x \to -\infty$.` },
        { term: 'Coeficiente principal', def: r`Coeficiente del término de mayor grado de un polinomio.` },
        { term: 'Comportamiento en los extremos', def: r`Lo que hace $f(x)$ cuando $|x|$ se hace muy grande.` },
      ],
    },

    kinesthetic: {
      activity: r`En $f(x) = \dfrac{a x^{2} + 3}{b x^{2} + 2}$ mueve $a$ y $b$. 1) Antes de moverlos, predice la altura de la asíntota si $a = 4$ y $b = 2$; luego compruébalo. 2) Elige $a$ y $b$ para que la asíntota quede en $y = 3$, y luego en $y = -2$. 3) Pon $a = 0$: el numerador deja de tener $x^{2}$. ¿Qué grado tiene ahora y dónde queda la asíntota? ¿Coincide con la regla de los grados? 4) ¿Toca la curva a la recta de la asíntota? Intenta resolver $f(x) = \frac{a}{b}$ y explica por qué casi nunca hay solución. ¿Qué pasa si $3b = 2a$?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -6, max: 6, step: 1, value: 4 },
          { name: 'b', label: 'b', min: 1, max: 4, step: 1, value: 2 },
        ],
        graph: graph({
          x: [-8, 8],
          y: [-8, 8],
          fns: [{ expr: '(a*x^2 + 3)/(b*x^2 + 2)', color: 'azul' }],
          hlines: [{ at: 'a/b', color: 'verde', dashed: true }],
          alt: `Curva azul que se aproxima por los dos lados a una recta horizontal punteada verde cuya altura depende de los deslizadores a y b.`,
        }),
        readouts: [
          { label: r`Cociente $\frac{a}{b}$ (altura de la asíntota)`, expr: 'a/b', decimals: 2 },
          { label: r`$f(8)$`, expr: '(a*64 + 3)/(b*64 + 2)', decimals: 2 },
        ],
        prompt: r`La recta \verde{punteada} está en $y = \frac{a}{b}$. Observa qué tan cerca está la curva de ella en los extremos.`,
      },
    },

    formulas: [
      r`n < m \;\Rightarrow\; y = 0`,
      r`n = m \;\Rightarrow\; y = \dfrac{a_n}{b_m}`,
      r`n > m \;\Rightarrow\; \text{no hay asíntota horizontal}`,
    ],

    mistakes: [
      {
        wrong: r`En $f(x) = \dfrac{3x + 1}{x^{2} - 4}$ la asíntota horizontal es $y = 3$.`,
        right: r`La asíntota horizontal es $y = 0$.`,
        why: r`Solo se divide entre los coeficientes principales cuando los grados son iguales. Aquí el denominador tiene mayor grado ($2 > 1$) y gana.`,
      },
      {
        wrong: r`En $f(x) = \dfrac{3x^{2} + 1}{x - 2}$ la asíntota horizontal es $y = 3$.`,
        right: r`No tiene asíntota horizontal.`,
        why: r`El numerador tiene mayor grado, así que $f(x)$ crece sin límite en valor absoluto. Dividir los coeficientes principales solo sirve si los grados empatan.`,
      },
      {
        wrong: r`La gráfica de $f(x) = \dfrac{x}{x^{2} + 1}$ no puede tocar la recta $y = 0$, porque es su asíntota.`,
        right: r`La gráfica pasa por $(0, 0)$ y la asíntota horizontal sigue siendo $y = 0$.`,
        why: r`Una asíntota horizontal describe lo que pasa cuando $|x|$ es muy grande; en valores intermedios la curva puede cortarla. Solo las asíntotas verticales no se cruzan.`,
      },
    ],

    realWorld: r`La asíntota horizontal describe el comportamiento a largo plazo: la concentración de un medicamento que se diluye en el cuerpo tiende a $0$, y el costo promedio por pieza de una fábrica se estabiliza en el costo variable cuando la producción es enorme.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'clasificar':
        return clasificar(rng, level);
      case 'parametro':
        return parametro(rng, level);
      default:
        return calcular(rng, level);
    }
  },
});
