/**
 * Definición precisa de límite (ε–δ), con funciones lineales:
 * hallar δ para un ε dado y comprender la definición.
 */
import { defineTopic, r, ans, step, fmt, graph, Frac, Poly, gcd } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { linEx, linTex } from './_limites-b';

const VARIANTS = ['delta-lineal', 'desde-grafica', 'delta-menor', 'ordenar-prueba'] as const;
type Variant = (typeof VARIANTS)[number];

const EPS = r`\varepsilon`;
const DEL = r`\delta`;

/* -------------------------------------------------------------------------- */
/*  Modelo: f(x) = m x + b cerca de a, con L = f(a)                            */
/* -------------------------------------------------------------------------- */

interface LinFn {
  m: Frac;
  a: number;
  b: number;
  L: number;
}

const mkFn = (m: Frac, a: number, b: number): LinFn => ({ m, a, b, L: m.mul(a).add(b).toNumber() });

/** f(x) = m x + b en LaTeX. */
const fTex = (f: LinFn): string => fmt.linear(f.m, f.b, 'x');

/** Expresión de f en el motor. */
const fEx = (f: LinFn): string => `(${f.m.toExpr()})*x + (${f.b})`;

/** `f(x) - L` en LaTeX (`f(x) - 7`, `f(x) + 3`). */
const fMinusL = (f: LinFn): string => fmt.terms([[1, 'f(x)'], [-f.L, '']]);

/** `|x - a|` en LaTeX (`|x - 3|`, `|x + 2|`). */
const absX = (a: number): string => (a === 0 ? '|x|' : `|${linTex(a)}|`);

/** Número decimal para mostrar (sin ruido de coma flotante). */
const dec = (n: number, d = 4): number => Number(n.toFixed(d));

/** Una función lineal según el nivel (con a ≠ 0 para que x − a no se reduzca a x). */
function randLin(rng: Rng, level: Level): LinFn {
  if (level === 1) {
    const m = rng.int(2, 5);
    return mkFn(Frac.of(m), rng.intNZ(-4, 4), rng.intNZ(-6, 6));
  }
  if (level === 2) {
    const m = rng.intNZ(-7, 7, [-1, 1]);
    return mkFn(Frac.of(m), rng.intNZ(-6, 6), rng.intNZ(-9, 9));
  }
  const q = rng.pick([2, 3, 4, 5]);
  let p = rng.int(1, 7);
  for (let i = 0; i < 20 && (gcd(p, q) !== 1 || p === q); i++) p = rng.int(1, 7);
  if (gcd(p, q) !== 1 || p === q) p = 1;
  const m = Frac.of(p * rng.sign(), q);
  // a múltiplo de q: así L = m·a + b es entero.
  const a = q * rng.intNZ(-3, 3);
  return mkFn(m, a, rng.intNZ(-8, 8));
}

/** ε como racional (numerador, denominador) según el nivel; no es múltiplo trivial de m. */
function randEps(rng: Rng, level: Level, m: Frac): { eps: Frac; shown: number } {
  const am = m.abs();
  for (let i = 0; i < 200; i++) {
    let n: number;
    let d: number;
    if (level === 1) {
      d = 1;
      n = am.toNumber() * rng.int(1, 3);
    } else if (level === 2) {
      d = rng.pick([1, 10, 10]);
      n = d === 1 ? rng.int(1, 6) : rng.pick([1, 2, 3, 4, 5, 6, 7, 8, 9, 12, 15]);
    } else {
      d = 100;
      n = rng.pick([1, 2, 3, 4, 5, 6, 8, 12, 15, 24, 25, 30]);
    }
    const eps = Frac.of(n, d);
    const delta = eps.div(am);
    if (level === 1 && delta.isInt() && delta.toNumber() > 3) continue;
    if (delta.equals(1)) continue; // evita δ = 1 (confunde con δ = ε)
    return { eps, shown: dec(n / d) };
  }
  return { eps: Frac.of(1), shown: 1 };
}

const delta0 = (eps: Frac, m: Frac): Frac => eps.div(m.abs());

/* -------------------------------------------------------------------------- */
/*  Variante 1: hallar δ                                                       */
/* -------------------------------------------------------------------------- */

function deltaLineal(rng: Rng, level: Level): Problem {
  const f = randLin(rng, level);
  const { eps, shown } = randEps(rng, level, f.m);
  const am = f.m.abs();
  const del = delta0(eps, f.m);
  const a = f.a;
  const aTex = fmt.num(a);
  const diff = Poly.of(f.m, f.b - f.L); // m x + (b − L) = m x − m a
  const fact = fmt.coef(f.m, `(${linTex(a)})`);
  const epsTxt = fmt.num(shown);
  const delTex = fmt.num(del);
  const quot = am.isInt() ? r`\frac{${epsTxt}}{${fmt.num(am)}}` : r`${epsTxt} \div ${fmt.paren(am)}`;

  const steps: SolutionStep[] = [
    step(
      r`Lo que debe cumplirse es $|${fMinusL(f)}| < ${epsTxt}$. Empieza escribiendo la distancia $|${fMinusL(f)}|$ en términos de $${absX(f.a)}$, porque es esa la distancia que controla $${DEL}$.`,
    ),
    step(
      r`Sustituye $f(x)$ y factoriza. Como $${f.L} = f(${aTex})$, el término $${fmt.num(f.b - f.L)}$ es justo $-${fmt.paren(f.m)} \cdot ${fmt.paren(a)}$, y aparece el factor $${linTex(a)}$.`,
      r`|${fMinusL(f)}| = \left|${fTex(f)} - ${fmt.paren(f.L)}\right| = \left|${diff.toLatex()}\right| = \left|${fact}\right| = ${fmt.coef(am, absX(a))}`,
      { prompt: r`¿Qué número multiplica a $${absX(a)}$ al final? (el valor absoluto de la pendiente)`, answer: am.isInt() ? ans.num(am.toNumber()) : ans.frac(am.n, am.d) },
    ),
    step(
      r`Exige que esa distancia sea menor que $${epsTxt}$ y despeja $${absX(f.a)}$: se divide entre $${fmt.num(am)}$.`,
      r`${fmt.coef(am, absX(a))} < ${epsTxt} \iff ${absX(a)} < ${quot}`,
    ),
    step(
      r`Por tanto, si $${absX(f.a)} < ${quot}$, se cumple $|${fMinusL(f)}| < ${epsTxt}$. El mayor $${DEL}$ que sirve es ese cociente.`,
      r`${DEL} = \frac{${EPS}}{|m|} = ${quot} = ${delTex}`,
    ),
  ];

  return {
    variant: 'delta-lineal',
    statement: r`Sea $f(x) = ${fTex(f)}$, con $\lim_{x \to ${aTex}} f(x) = ${f.L}$. Para $${EPS} = ${epsTxt}$, halla el **mayor** $${DEL} > 0$ tal que $0 < ${absX(a)} < ${DEL}$ garantiza $\left|${fMinusL(f)}\right| < ${epsTxt}$. Escribe $${DEL}$ como entero o fracción simplificada.`,
    answer: del.isInt() ? ans.num(del.toNumber()) : ans.frac(del.n, del.d),
    oracle: { kind: 'value', expr: `(${eps.toExpr()})/abs(${f.m.toExpr()})` },
    seconds: level === 1 ? 70 : level === 2 ? 100 : 130,
    hints: [
      r`Calcula $|${fMinusL(f)}|$ y factoriza para que aparezca $${absX(a)}$. En una recta, $|f(x) - f(a)| = |m| \cdot |x - a|$.`,
      r`Pide que $${fmt.coef(am, absX(a))}$ sea menor que $${epsTxt}$ y despeja $${absX(a)}$.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: δ leído en la gráfica                                          */
/* -------------------------------------------------------------------------- */

const GRAPH_SLOPES: Record<Level, [number, number][]> = {
  1: [[1, 1], [2, 1]],
  2: [[1, 1], [2, 1], [3, 1], [1, 2]],
  3: [[1, 2], [3, 2], [1, 4], [3, 4], [5, 4], [3, 1]],
};

function desdeGrafica(rng: Rng, level: Level): Problem {
  let m = Frac.of(2);
  let del = Frac.of(1);
  let eps = Frac.of(2);
  for (let i = 0; i < 200; i++) {
    const [p, q] = rng.pick(GRAPH_SLOPES[level]);
    m = Frac.of(p * (level === 1 ? 1 : rng.sign()), q);
    del = Frac.of(rng.pick(level === 3 ? [1, 2, 3, 3] : [1, 2, 3]), level === 3 && rng.bool(0.4) ? 2 : 1);
    eps = m.abs().mul(del);
    if (m.abs().equals(1) && del.equals(1)) continue;
    if (eps.toNumber() > 6 || eps.toNumber() < 1) continue;
    break;
  }
  const a = rng.int(-3, 3);
  const L = rng.int(-3, 3);
  const f: LinFn = { m, a, b: 0, L };
  const lineExpr = `(${m.toExpr()})*(x - (${a})) + (${L})`;
  const epsN = dec(eps.toNumber());
  const epsTxt = fmt.num(epsN);
  const aTex = fmt.num(a);
  const hi = L + epsN;
  const lo = L - epsN;
  // x donde la recta alcanza y = L + ε.
  const xHi = m.sign() > 0 ? Frac.of(a).add(del) : Frac.of(a).sub(del);
  const xLo = m.sign() > 0 ? Frac.of(a).sub(del) : Frac.of(a).add(del);

  return {
    variant: 'desde-grafica',
    statement: r`La gráfica muestra una recta $f$ que pasa por $${fmt.point(a, L)}$, de modo que $\lim_{x \to ${aTex}} f(x) = ${L}$. Las rectas punteadas marcan $y = ${fmt.num(dec(lo))}$ y $y = ${fmt.num(dec(hi))}$, es decir, $|${fMinusL(f)}| < ${epsTxt}$. Halla el **mayor** $${DEL} > 0$ tal que $0 < ${absX(a)} < ${DEL}$ garantiza que $f(x)$ quede entre esas rectas. Escribe $${DEL}$ como entero o fracción simplificada.`,
    figure: graph({
      x: [a - 6, a + 6],
      y: [L - 8, L + 8],
      fns: [{ expr: lineExpr, color: 'azul' }],
      hlines: [
        { at: dec(hi), color: 'naranja', dashed: true },
        { at: dec(lo), color: 'naranja', dashed: true },
      ],
      points: [{ x: a, y: L, color: 'rojo', label: fmt.point(a, L) }],
      alt: `Una recta azul que pasa por el punto rojo ${a} coma ${L}, y dos rectas horizontales punteadas naranjas, una arriba y otra abajo del punto, a la misma distancia de él.`,
    }),
    answer: del.isInt() ? ans.num(del.toNumber()) : ans.frac(del.n, del.d),
    oracle: { kind: 'value', expr: `(${eps.toExpr()})/abs(${m.toExpr()})` },
    seconds: 70,
    hints: [
      r`Busca en qué punto la recta azul corta a cada recta naranja. La distancia horizontal desde $x = ${aTex}$ hasta esos cortes es lo que puede valer $${DEL}$.`,
      r`Como $f$ es una recta, la distancia es la misma por los dos lados de $${aTex}$.`,
    ],
    solution: [
      step(
        r`Se quiere que, para $x$ cerca de $${aTex}$, la recta azul quede dentro de la banda entre las rectas naranjas $y = ${fmt.num(dec(lo))}$ y $y = ${fmt.num(dec(hi))}$. Hay que ver hasta dónde puede alejarse $x$ de $${aTex}$ sin que la recta salga de la banda.`,
      ),
      step(
        r`La recta ${m.sign() > 0 ? 'sube' : 'baja'} de izquierda a derecha, así que ${m.sign() > 0 ? 'toca la recta de arriba a la derecha de' : 'toca la recta de arriba a la izquierda de'} $${aTex}$. Lee en la gráfica la coordenada $x$ de ese corte.`,
        r`f(x) = ${fmt.num(dec(hi))} \quad \text{en} \quad x = ${fmt.num(xHi)}`,
        { prompt: r`¿En qué valor de $x$ la recta alcanza la altura $y = ${fmt.num(dec(hi))}$?`, answer: xHi.isInt() ? ans.num(xHi.toNumber()) : ans.frac(xHi.n, xHi.d) },
      ),
      step(
        r`Por el otro lado ocurre lo mismo: la recta toca $y = ${fmt.num(dec(lo))}$ en $x = ${fmt.num(xLo)}$. Las dos distancias a $${aTex}$ son iguales.`,
        r`\left|${fmt.num(xHi)} - ${fmt.paren(a)}\right| = \left|${fmt.num(xLo)} - ${fmt.paren(a)}\right| = ${fmt.num(del)}`,
      ),
      step(
        r`Mientras $0 < ${absX(a)} < ${fmt.num(del)}$, la recta queda dentro de la banda. El mayor valor es:`,
        r`${DEL} = ${fmt.num(del)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: otros valores de δ que también sirven                          */
/* -------------------------------------------------------------------------- */

function deltaMenor(rng: Rng, level: Level): Problem {
  const f = randLin(rng, level === 1 ? 1 : level);
  const { eps, shown } = randEps(rng, level === 3 ? 2 : level, f.m);
  const d0 = delta0(eps, f.m);
  const smallPool = [Frac.of(1, 4), Frac.of(1, 3), Frac.of(1, 2), Frac.of(2, 3), Frac.of(3, 4), Frac.of(1)];
  const bigPool = [Frac.of(5, 4), Frac.of(3, 2), Frac.of(2), Frac.of(3)];
  const small = rng.pickN(smallPool, 2);
  const big = rng.pickN(bigPool, 2);
  const mults = [...small, ...big];
  const options = mults.map((k) => r`$${DEL} = ${fmt.num(d0.mul(k))}$`);
  const correct = mults.map((k, i) => (k.cmp(1) <= 0 ? i : -1)).filter((i) => i >= 0);
  const aTex = fmt.num(f.a);
  const epsTxt = fmt.num(shown);

  return {
    variant: 'delta-menor',
    statement: r`Sea $f(x) = ${fTex(f)}$, con $\lim_{x \to ${aTex}} f(x) = ${f.L}$. Para $${EPS} = ${epsTxt}$, el mayor $${DEL}$ que cumple «$0 < ${absX(f.a)} < ${DEL}$ implica $\left|${fMinusL(f)}\right| < ${epsTxt}$» es $${DEL}_0 = ${fmt.num(d0)}$. Selecciona **todos** los valores de $${DEL}$ que también garantizan esa implicación.`,
    answer: ans.multichoice(options, correct),
    seconds: 60,
    hints: [
      r`Si $${absX(f.a)}$ es menor que un número pequeño, también es menor que uno más grande. ¿Qué pasa con los valores de $${DEL}$ menores que $${DEL}_0$?`,
      r`Para un $${DEL}$ mayor que $${DEL}_0$, busca un $x$ con $${DEL}_0 \le ${absX(f.a)} < ${DEL}$: en ese $x$ la distancia $|${fMinusL(f)}|$ ya no es menor que $${epsTxt}$.`,
    ],
    solution: [
      step(
        r`Si $${DEL} \le ${DEL}_0$: cuando $0 < ${absX(f.a)} < ${DEL}$ también se tiene $${absX(f.a)} < ${DEL}_0$, y para $${DEL}_0$ ya se sabe que funciona. Entonces **todo** $${DEL}$ menor o igual que $${fmt.num(d0)}$ sirve.`,
        r`${DEL} \le ${fmt.num(d0)} \;\Longrightarrow\; \text{sí sirve}`,
      ),
      step(
        r`Si $${DEL} > ${DEL}_0$: el punto $x = ${aTex} + ${fmt.paren(d0)}$ cumple $0 < ${absX(f.a)} < ${DEL}$, pero ahí $|${fMinusL(f)}| = ${fmt.num(f.m.abs())} \cdot ${fmt.paren(d0)} = ${epsTxt}$, que **no** es menor que $${epsTxt}$. No sirve.`,
        r`${DEL} > ${fmt.num(d0)} \;\Longrightarrow\; \text{no sirve}`,
      ),
      step(
        r`Por tanto, entre las opciones sirven exactamente las que cumplen $${DEL} \le ${fmt.num(d0)}$.`,
        undefined,
        { prompt: r`¿Sirve $${DEL} = ${fmt.num(d0.mul(big[0]!))}$?`, answer: ans.trueFalse(false) },
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: ordenar la prueba                                              */
/* -------------------------------------------------------------------------- */

function ordenarPrueba(rng: Rng, level: Level): Problem {
  const mAbs = rng.int(2, level === 1 ? 5 : 9);
  const m = level === 1 ? mAbs : mAbs * rng.sign();
  const f = mkFn(Frac.of(m), rng.intNZ(-5, 5), rng.intNZ(-8, 8));
  const aTex = fmt.num(f.a);
  const diff = Poly.of(m, f.b - f.L);
  const am = mAbs;

  const items = [
    r`Sea $${EPS} > 0$. Elegimos $${DEL} = \dfrac{${EPS}}{${am}}$.`,
    r`Supongamos que $0 < ${absX(f.a)} < ${DEL}$.`,
    r`Entonces $|${fMinusL(f)}| = \left|${fTex(f)} - ${fmt.paren(f.L)}\right| = \left|${diff.toLatex()}\right| = ${am}\,${absX(f.a)}$.`,
    r`Como $${absX(f.a)} < ${DEL} = \dfrac{${EPS}}{${am}}$, resulta $${am}\,${absX(f.a)} < ${EPS}$.`,
    r`Por tanto $|${fMinusL(f)}| < ${EPS}$: se cumple la definición de $\lim_{x \to ${aTex}} f(x) = ${f.L}$.`,
  ];

  return {
    variant: 'ordenar-prueba',
    statement: r`Estos son los pasos de una demostración de que $\lim_{x \to ${aTex}} \left(${fTex(f)}\right) = ${f.L}$ con la definición $\varepsilon$–$\delta$. Ordénalos de principio a fin.`,
    answer: ans.order(items),
    seconds: 80,
    hints: [
      r`Una prueba $\varepsilon$–$\delta$ empieza dando $\varepsilon$ y eligiendo $\delta$, luego supone que $x$ está a menos de $\delta$ de ${aTex === '0' ? 'cero' : `$${aTex}$`} y termina con $|${fMinusL(f)}| < \varepsilon$.`,
      r`Un paso solo puede usar lo que ya se escribió antes: ¿cuál presenta $\delta$ y cuál lo usa?`,
    ],
    solution: [
      step(r`Una demostración con la definición sigue un guion fijo: primero se elige $${DEL}$ en función de $${EPS}$, después se supone que $x$ cumple $0 < ${absX(f.a)} < ${DEL}$ y se llega a $|${fMinusL(f)}| < ${EPS}$.`),
      step(r`Primero se da $${EPS}$ y se elige $${DEL}$; luego se supone que $x$ está a menos de $${DEL}$ de $${aTex}$ (y distinto de $${aTex}$). No se puede suponer algo sobre $${DEL}$ antes de haberlo definido.`, undefined, {
        prompt: r`¿Cuál es la elección de $${DEL}$ en esta prueba? Escríbela en función de $\varepsilon$ como número: ¿entre qué número se divide $\varepsilon$?`,
        answer: ans.num(am),
      }),
      step(r`Con esa suposición se calcula $|${fMinusL(f)}|$ y se obtiene un múltiplo de $${absX(f.a)}$; luego se usa que $${absX(f.a)} < ${DEL}$ para llegar a $< ${EPS}$; y se concluye.`, r`|${fMinusL(f)}| = ${am}\,${absX(f.a)} < ${am}\,${DEL} = ${EPS}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'limites/epsilon-delta',

  lesson: {
    intro: r`Decir que $\lim_{x \to a} f(x) = L$ es una **promesa**: no importa qué tan estrecha sea la banda de error $\varepsilon$ alrededor de $L$, siempre existe una distancia $\delta$ alrededor de $a$ tal que, si $x$ está a menos de $\delta$ de $a$ (y $x \neq a$), entonces $f(x)$ cae dentro de la banda. Para una recta de pendiente $m$, la distancia que sirve es $\delta = \dfrac{\varepsilon}{|m|}$.`,

    visual: {
      text: r`Mira la recta \azul{azul} $f(x) = 2x - 1$ cerca de $a = 2$, donde vale $L = 3$. La banda \naranja{naranja} es la tolerancia: $|f(x) - 3| < \varepsilon$ con $\varepsilon = 2$, es decir, $1 < y < 5$. Las rectas \verde{verdes} marcan hasta dónde puede alejarse $x$ de $2$: de $1$ a $3$, o sea $\delta = 1$. La parte \morado{morada} de la recta, la que corresponde a $|x - 2| < \delta$, queda dentro de la banda:

$$\delta = \frac{\varepsilon}{|m|} = \frac{2}{2} = 1$$

En la segunda figura la tolerancia es más estricta, $\varepsilon = 1$ (banda $2 < y < 4$), y por eso $\delta$ también se reduce a la mitad: $\delta = \frac{1}{2}$. **Menos error permitido exige estar más cerca de $a$.**`,
      figures: [
        {
          figure: graph({
            x: [-1, 5],
            y: [-2, 7],
            fns: [
              { expr: '2x-1', color: 'azul' },
              { expr: '2x-1', color: 'morado', domain: [1, 3] },
            ],
            hlines: [
              { at: 1, color: 'naranja', dashed: true },
              { at: 5, color: 'naranja', dashed: true },
            ],
            vlines: [
              { at: 1, color: 'verde', dashed: true },
              { at: 3, color: 'verde', dashed: true },
            ],
            points: [{ x: 2, y: 3, color: 'rojo', label: r`(2, 3)` }],
            alt: `Recta azul que pasa por el punto rojo dos coma tres. Dos rectas horizontales punteadas naranjas en y igual a uno y y igual a cinco forman una banda; dos rectas verticales punteadas verdes en x igual a uno y x igual a tres marcan la distancia delta. El tramo morado de la recta entre x igual a uno y x igual a tres queda dentro de la banda.`,
          }),
          caption: r`$\varepsilon = 2$: la banda \naranja{$1 < y < 5$} se respeta si $x$ está entre \verde{$1$ y $3$}, es decir, $\delta = 1$.`,
        },
        {
          figure: graph({
            x: [-1, 5],
            y: [-2, 7],
            fns: [
              { expr: '2x-1', color: 'azul' },
              { expr: '2x-1', color: 'morado', domain: [1.5, 2.5] },
            ],
            hlines: [
              { at: 2, color: 'naranja', dashed: true },
              { at: 4, color: 'naranja', dashed: true },
            ],
            vlines: [
              { at: 1.5, color: 'verde', dashed: true },
              { at: 2.5, color: 'verde', dashed: true },
            ],
            points: [{ x: 2, y: 3, color: 'rojo', label: r`(2, 3)` }],
            alt: `La misma recta azul con una banda naranja más angosta, entre y igual a dos y y igual a cuatro, y dos rectas verticales verdes más cercanas entre sí, en x igual a uno punto cinco y x igual a dos punto cinco.`,
          }),
          caption: r`$\varepsilon = 1$: ahora basta $|x - 2| < \dfrac{1}{2}$, así que $\delta = \dfrac{1}{2}$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que alguien te reta con un juego. Te dice: quiero que la función se acerque a su límite con un error menor que épsilon. Épsilon es la tolerancia, el error máximo que él acepta. Tu trabajo es responder con una distancia, que llamamos delta: si equis está a menos de delta del punto, entonces la función ya está dentro de la tolerancia. ' +
        'Decir que el límite existe es decir que ganas siempre, sin importar qué tan pequeño sea épsilon. Si el reto se hace más estricto, tu delta se hace más pequeño. ' +
        'Para una recta es fácil. Si la recta sube tres unidades por cada unidad que avanzas, un error de épsilon en el eje vertical equivale a un error de épsilon entre tres en el eje horizontal. Así que delta es épsilon dividido entre el valor absoluto de la pendiente. ' +
        'Y si un delta funciona, cualquier delta más pequeño también.',
      mnemonic: 'Épsilon es la tolerancia; delta es mi respuesta. Si la pendiente es grande, mi delta es pequeño.',
      selfTalk: '¿Por qué, si un delta funciona para cierto épsilon, cualquier delta más pequeño también funciona? Y, ¿por qué un épsilon más pequeño exige un delta más pequeño?',
    },

    reading: {
      text: r`**Definición.** Sea $f$ definida en un intervalo abierto que contiene a $a$ (excepto, quizá, en $a$). Se dice que $\lim_{x \to a} f(x) = L$ si
$$\text{para todo } \varepsilon > 0 \text{ existe } \delta > 0 \text{ tal que } 0 < |x - a| < \delta \;\Longrightarrow\; |f(x) - L| < \varepsilon.$$

**Funciones lineales.** Si $f(x) = mx + b$ con $m \neq 0$ y $L = f(a) = ma + b$, entonces
$$|f(x) - L| = |mx - ma| = |m|\,|x - a|.$$
Por tanto $|f(x) - L| < \varepsilon$ equivale a $|x - a| < \dfrac{\varepsilon}{|m|}$, y el mayor $\delta$ que sirve es $\delta = \dfrac{\varepsilon}{|m|}$.

**Procedimiento** para hallar $\delta$:

1. Escribe $|f(x) - L|$ y sustituye $f$.
2. Factoriza hasta que aparezca $|x - a|$ multiplicado por una constante $C$.
3. Impón $C\,|x - a| < \varepsilon$ y despeja: $|x - a| < \dfrac{\varepsilon}{C}$.
4. Elige $\delta = \dfrac{\varepsilon}{C}$.

**Notas.**

- La condición $0 < |x - a|$ excluye a $x = a$: al límite no le importa el valor de $f$ en $a$.
- $\delta$ depende de $\varepsilon$ (y de $f$ y $a$): si $\varepsilon$ se reduce, $\delta$ debe reducirse.
- Si un $\delta$ funciona, **todo** $\delta' \le \delta$ también funciona.`,
      terms: [
        { term: 'ε (épsilon)', def: r`Tolerancia o error máximo permitido en los valores de $f$: se exige $|f(x) - L| < \varepsilon$.` },
        { term: 'δ (delta)', def: r`Distancia máxima a $a$ que se permite a $x$ para garantizar la tolerancia $\varepsilon$: se exige $0 < |x - a| < \delta$.` },
      ],
    },

    kinesthetic: {
      activity: r`Explora la recta $f(x) = mx$ en $a = 0$ (donde $L = 0$). La banda es $|f(x)| < \varepsilon$ (rectas \naranja{naranjas}) y $\delta$ marca $x$ entre $-\delta$ y $\delta$ (el tramo \morado{morado}). Pon $m = 2$ y $\varepsilon = 2$. 1) **Predice** el mayor $\delta$ y mueve $\delta$ hasta que el tramo morado justo toque la banda. 2) Reduce $\varepsilon$ a la mitad: ¿qué le pasa a ese $\delta$? 3) Aumenta $m$: ¿$\delta$ crece o se achica? 4) Comprueba con la lectura que $\frac{\varepsilon}{m}$ coincide con lo que encontraste.`,
      explore: {
        params: [
          { name: 'm', label: 'm', min: 0.5, max: 3, step: 0.5, value: 2 },
          { name: 'p', label: r`\varepsilon`, min: 0.5, max: 4, step: 0.5, value: 2 },
          { name: 'd', label: r`\delta`, min: 0.25, max: 3, step: 0.25, value: 0.5 },
        ],
        graph: graph({
          x: [-5, 5],
          y: [-10, 10],
          fns: [{ expr: 'm*x', color: 'azul' }],
          hlines: [
            { at: 'p', color: 'naranja', dashed: true },
            { at: '-p', color: 'naranja', dashed: true },
          ],
          segments: [{ from: ['-d', '-m*d'], to: ['d', 'm*d'], color: 'morado' }],
          points: [{ x: 0, y: 0, color: 'rojo' }],
          alt: `Recta azul que pasa por el origen con pendiente m, entre dos rectas horizontales punteadas naranjas a alturas p y menos p. Un tramo morado de la recta cubre desde x igual a menos d hasta x igual a d.`,
        }),
        readouts: [
          { label: r`Mayor $\delta$ posible: $\dfrac{\varepsilon}{m}$`, expr: 'p/m', decimals: 3 },
          { label: r`Altura del tramo morado en sus extremos: $m\,\delta$`, expr: 'm*d', decimals: 3 },
          { label: r`$m\,\delta - \varepsilon$ (si es $\le 0$, tu $\delta$ sirve)`, expr: 'm*d-p', decimals: 3 },
        ],
        prompt: r`Tu $\delta$ sirve cuando los extremos del tramo \morado{morado} no pasan de las rectas \naranja{naranjas}, es decir, cuando $m\,\delta \le \varepsilon$.`,
      },
    },

    formulas: [
      r`\lim_{x \to a} f(x) = L \iff \forall \varepsilon > 0\; \exists \delta > 0:\; 0 < |x - a| < \delta \Rightarrow |f(x) - L| < \varepsilon`,
      r`f(x) = mx + b: \quad |f(x) - f(a)| = |m|\,|x - a|`,
      r`\delta = \frac{\varepsilon}{|m|}`,
    ],

    mistakes: [
      {
        wrong: r`Con $f(x) = 4x + 1$ y $\varepsilon = 2$: $\delta = 2 \cdot 4 = 8$`,
        right: r`$\delta = \dfrac{2}{4} = \dfrac{1}{2}$`,
        why: r`Hay que **dividir**. Si la recta es empinada ($|m|$ grande), un pequeño movimiento en $x$ produce un cambio grande en $f$, así que $\delta$ debe ser pequeño.`,
      },
      {
        wrong: r`«Con $\varepsilon = 1$ sirve $\delta = \frac{1}{2}$, así que con $\varepsilon = 0.1$ también sirve $\frac{1}{2}$»`,
        right: r`Con $\varepsilon = 0.1$ hay que achicar $\delta$ (en $f(x) = 2x + 1$, $\delta = 0.05$)`,
        why: r`$\delta$ depende de $\varepsilon$: una tolerancia más estricta exige estar más cerca de $a$. Un mismo $\delta$ no sirve para todos los $\varepsilon$.`,
      },
      {
        wrong: r`«El mayor $\delta$ que sirve es $\frac{1}{2}$, así que $\delta = \frac{1}{4}$ ya no sirve»`,
        right: r`$\delta = \frac{1}{4}$ también sirve`,
        why: r`Si $|x - a| < \frac{1}{4}$ entonces también $|x - a| < \frac{1}{2}$, y para $\frac{1}{2}$ ya se cumple la condición. Todo $\delta$ menor que uno válido es válido.`,
      },
    ],

    realWorld: r`Una máquina produce piezas de longitud $y = 3x + 2$ (mm) cuando su dial marca $x$. Para garantizar un error menor que $0.6$ mm en la pieza, el dial debe controlarse con una tolerancia $\delta = \frac{0.6}{3} = 0.2$: es exactamente el mayor $\delta$ del límite.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'desde-grafica':
        return desdeGrafica(rng, level);
      case 'delta-menor':
        return deltaMenor(rng, level);
      case 'ordenar-prueba':
        return ordenarPrueba(rng, level);
      default:
        return deltaLineal(rng, level);
    }
  },
});
