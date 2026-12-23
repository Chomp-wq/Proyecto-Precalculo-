/**
 * Funciones trigonométricas inversas: arcsen, arccos y arctan en valores exactos,
 * respetando los rangos de cada una.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac, trigExact } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import type { TrigFn } from '@/content/kit';

type Inv = 'asin' | 'acos' | 'atan';
const INVS: Inv[] = ['asin', 'acos', 'atan'];
const INV_TEX: Record<Inv, string> = { asin: r`\arcsen`, acos: r`\arccos`, atan: r`\arctan` };
const BASE: Record<Inv, TrigFn> = { asin: 'sin', acos: 'cos', atan: 'tan' };
const BASE_TEX: Record<Inv, string> = { asin: r`\sen`, acos: r`\cos`, atan: r`\tan` };
const RANGE_TEX: Record<Inv, string> = {
  asin: r`-\frac{\pi}{2} \leq \theta \leq \frac{\pi}{2}`,
  acos: r`0 \leq \theta \leq \pi`,
  atan: r`-\frac{\pi}{2} < \theta < \frac{\pi}{2}`,
};
const RANGE_SHORT: Record<Inv, string> = {
  asin: r`\left[-\frac{\pi}{2}, \frac{\pi}{2}\right]`,
  acos: r`[0, \pi]`,
  atan: r`\left(-\frac{\pi}{2}, \frac{\pi}{2}\right)`,
};

const f = (n: number, d = 1): Frac => Frac.of(n, d);

/** Ángulos (en unidades de π) que devuelve cada inversa con valores exactos, sin el 0. */
const POOL: Record<Inv, { easy: Frac[]; hard: Frac[] }> = {
  asin: { easy: [f(1, 6), f(1, 4), f(1, 3), f(1, 2)], hard: [f(-1, 6), f(-1, 4), f(-1, 3), f(-1, 2)] },
  acos: { easy: [f(1, 6), f(1, 4), f(1, 3), f(1, 2)], hard: [f(2, 3), f(3, 4), f(5, 6), f(1)] },
  atan: { easy: [f(1, 6), f(1, 4), f(1, 3)], hard: [f(-1, 6), f(-1, 4), f(-1, 3)] },
};

function pickAngle(rng: Rng, inv: Inv, level: Level): Frac {
  const p = POOL[inv];
  if (level === 1) return rng.pick(p.easy);
  if (level === 2) return rng.pick([...p.easy, ...p.hard]);
  return rng.pick(p.hard);
}

/** Argumento exacto a = fn(θ) de la inversa. */
function argOf(inv: Inv, theta: Frac): { latex: string; expr: string; value: number } {
  const t = trigExact(BASE[inv], theta.n, theta.d);
  return { latex: t.latex, expr: t.expr, value: t.value };
}

/** Ángulo de referencia α ∈ [0, π/2] (en unidades de π). */
function refAngle(inv: Inv, theta: Frac): Frac {
  if (inv === 'acos') return theta.cmp(f(1, 2)) <= 0 ? theta : f(1).sub(theta);
  return theta.abs();
}

/** `\arcsen\left(a\right)`. */
function invTex(inv: Inv, argLatex: string): string {
  return `${INV_TEX[inv]}\\left(${argLatex}\\right)`;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: evaluar                                                        */
/* -------------------------------------------------------------------------- */

function evaluar(rng: Rng, level: Level): Problem {
  const inv = rng.pick(INVS);
  const theta = pickAngle(rng, inv, level);
  const a = argOf(inv, theta);
  const alpha = refAngle(inv, theta);
  const absArg = trigExact(BASE[inv], alpha.n, alpha.d).latex;
  const neg = inv === 'acos' ? theta.cmp(f(1, 2)) > 0 : theta.n < 0;
  const argText = invTex(inv, a.latex);
  const lead = rng.pick([r`Evalúa`, r`Halla el valor exacto de`]);

  const placeStep = neg
    ? inv === 'acos'
      ? step(
          r`Como $a < 0$, el ángulo debe tener coseno negativo. En $[0, \pi]$ eso solo ocurre en el segundo cuadrante, así que el ángulo es $\pi - \alpha$.`,
          r`\theta = \pi - ${fmt.pi(alpha)} = ${fmt.pi(theta)}`,
        )
      : step(
          r`Como $a < 0$, el ángulo está en el cuarto cuadrante, que sí pertenece al rango de $${INV_TEX[inv]}$: es $-\alpha$.`,
          r`\theta = -${fmt.pi(alpha)} = ${fmt.pi(theta)}`,
        )
    : step(
        r`Como $a \geq 0$, el ángulo $\alpha$ ya está dentro del rango de $${INV_TEX[inv]}$, así que $\theta = \alpha$.`,
        r`\theta = ${fmt.pi(theta)}`,
      );

  return {
    variant: 'evaluar',
    statement: r`${lead} $${argText}$. Escribe el resultado en radianes, en forma exacta (con $\pi$).`,
    answer: ans.exact(ex.pi(theta)),
    oracle: { kind: 'value', expr: `${inv}(${a.expr})` },
    seconds: level === 1 ? 45 : 70,
    hints: [
      r`$${INV_TEX[inv]}(a)$ es el ángulo $\theta$ con $${BASE_TEX[inv]}\,\theta = a$ que está en el rango $${RANGE_SHORT[inv]}$.`,
      r`Busca primero el ángulo agudo $\alpha$ cuyo ${inv === 'asin' ? 'seno' : inv === 'acos' ? 'coseno' : 'tangente'} vale $${absArg}$ y después ubícalo dentro del rango según el signo de $a$.`,
    ],
    solution: [
      step(
        r`$${INV_TEX[inv]}(a)$ no pide cualquier ángulo con $${BASE_TEX[inv]}\,\theta = a$, sino **el único que está en su rango**. Plantea qué ángulo buscas.`,
        r`\theta = ${argText} \iff ${BASE_TEX[inv]}\,\theta = ${a.latex}, \quad ${RANGE_TEX[inv]}`,
      ),
      step(
        r`Busca el ángulo agudo $\alpha$ (entre $0$ y $\frac{\pi}{2}$) cuyo ${inv === 'asin' ? 'seno' : inv === 'acos' ? 'coseno' : 'tangente'} es el valor absoluto $|a|$, que viene de la tabla de valores exactos.`,
        r`${BASE_TEX[inv]}\,\alpha = ${absArg} \;\Rightarrow\; \alpha = ${fmt.pi(alpha)}`,
        { prompt: r`¿Qué ángulo $\alpha$, de $0^\circ$ a $90^\circ$, cumple $${BASE_TEX[inv]}\,\alpha = ${absArg}$? Escríbelo en radianes.`, answer: ans.exact(ex.pi(alpha)) },
      ),
      placeStep,
      step(
        r`Comprueba: el ángulo está en el rango $${RANGE_SHORT[inv]}$ y $${BASE_TEX[inv]}\,\theta$ vale $a$.`,
        r`${BASE_TEX[inv]}\left(${fmt.pi(theta)}\right) = ${a.latex}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: punto correspondiente en la gráfica de la inversa              */
/* -------------------------------------------------------------------------- */

/** Otro ángulo (fuera del rango) con la misma razón trigonométrica. */
function outsideAngle(inv: Inv, theta: Frac): Frac {
  if (inv === 'asin') return f(1).sub(theta);
  if (inv === 'acos') return f(2).sub(theta);
  return theta.add(1);
}

function puntoInversa(rng: Rng, level: Level): Problem {
  const inv = rng.pick(INVS);
  let theta = pickAngle(rng, inv, level);
  // En el nivel 3 el otro ángulo (fuera del rango) debe ser distinto; con arccos(-1) = π coinciden.
  if (level === 3 && outsideAngle(inv, theta).equals(theta)) theta = POOL[inv].hard[0];
  const a = argOf(inv, theta);
  const baseName = inv === 'asin' ? r`\sen` : inv === 'acos' ? r`\cos` : r`\tan`;
  const restr =
    inv === 'asin'
      ? r`restringida a $\left[-\frac{\pi}{2}, \frac{\pi}{2}\right]$`
      : inv === 'acos'
        ? r`restringida a $[0, \pi]$`
        : r`restringida a $\left(-\frac{\pi}{2}, \frac{\pi}{2}\right)$`;
  const pt = (x: string, y: string): string => `(${x}, ${y})`;
  const thetaTex = fmt.pi(theta);
  const mode: 'directo' | 'inverso' | 'trampa' = level === 1 ? 'directo' : level === 2 ? rng.pick(['directo', 'inverso']) : 'trampa';

  if (mode === 'trampa') {
    const phi = outsideAngle(inv, theta);
    return {
      variant: 'punto-inversa',
      statement: r`El punto $${pt(fmt.pi(phi), a.latex)}$ está en la gráfica de $y = ${baseName}\,x$ (la función completa, sin restringir). ¿Qué punto de la gráfica de $y = ${INV_TEX[inv]}\,x$ tiene abscisa $${a.latex}$?`,
      answer: ans.tuple([a.expr, ex.pi(theta)]),
      seconds: 90,
      hints: [
        r`En la gráfica de $${INV_TEX[inv]}$, la ordenada es el ángulo que $${INV_TEX[inv]}$ devuelve: debe estar en $${RANGE_SHORT[inv]}$. Intercambiar las coordenadas del punto dado no basta si ese ángulo queda fuera del rango.`,
      ],
      solution: [
        step(
          r`Intercambiar las coordenadas daría $${pt(a.latex, fmt.pi(phi))}$, pero $${INV_TEX[inv]}$ solo devuelve ángulos del rango $${RANGE_SHORT[inv]}$, y $${fmt.pi(phi)}$ no está ahí. Hay que buscar el ángulo **del rango** con el mismo valor de $${BASE_TEX[inv]}$.`,
        ),
        step(
          r`Calcula $${INV_TEX[inv]}\left(${a.latex}\right)$: el ángulo de $${RANGE_SHORT[inv]}$ cuyo ${inv === 'asin' ? 'seno' : inv === 'acos' ? 'coseno' : 'tangente'} es $${a.latex}$.`,
          r`${INV_TEX[inv]}\left(${a.latex}\right) = ${thetaTex}`,
          { prompt: r`¿Cuánto vale $${INV_TEX[inv]}\left(${a.latex}\right)$?`, answer: ans.exact(ex.pi(theta)) },
        ),
        step(r`El punto de la gráfica de $${INV_TEX[inv]}$ con abscisa $${a.latex}$ es $${pt(a.latex, thetaTex)}$.`),
      ],
    };
  }

  const direct = mode === 'directo';
  const given = direct ? pt(thetaTex, a.latex) : pt(a.latex, thetaTex);
  const asked = direct ? pt(a.latex, thetaTex) : pt(thetaTex, a.latex);
  return {
    variant: 'punto-inversa',
    statement: direct
      ? r`El punto $${given}$ está en la gráfica de $y = ${baseName}\,x$ ${restr}. ¿Qué punto de la gráfica de $y = ${INV_TEX[inv]}\,x$ le corresponde?`
      : r`El punto $${given}$ está en la gráfica de $y = ${INV_TEX[inv]}\,x$. ¿Qué punto de la gráfica de $y = ${baseName}\,x$ ${restr} le corresponde?`,
    answer: ans.tuple(direct ? [a.expr, ex.pi(theta)] : [ex.pi(theta), a.expr]),
    seconds: 50,
    hints: [r`Una función y su inversa se reflejan en la recta $y = x$: a cada punto $(p, q)$ de una le corresponde el punto $(q, p)$ de la otra.`],
    solution: [
      step(
        r`$${INV_TEX[inv]}$ es la inversa de $${BASE_TEX[inv]}$ (restringida), así que sus gráficas son reflejos una de la otra en la recta $y = x$: se **intercambian** las coordenadas.`,
        r`(p, q) \;\longleftrightarrow\; (q, p)`,
      ),
      step(
        r`Intercambia las coordenadas del punto dado, $${given}$.`,
        r`${given} \;\longrightarrow\; ${asked}`,
        { prompt: r`¿Cuál es la **primera** coordenada del punto buscado?`, answer: direct ? ans.exact(a.expr) : ans.exact(ex.pi(theta)) },
      ),
      step(
        r`Comprueba que el ángulo $${thetaTex}$ está en $${RANGE_SHORT[inv]}$, el rango de $${INV_TEX[inv]}$ (y el dominio restringido de $${BASE_TEX[inv]}$). El punto buscado es $${asked}$.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: ¿cuál no está definida?                                        */
/* -------------------------------------------------------------------------- */

interface Arg {
  tex: string;
  val: number;
}
const A = (tex: string, val: number): Arg => ({ tex, val });

function noDefinida(rng: Rng, level: Level): Problem {
  const bad: Arg[] =
    level === 1
      ? [A('2', 2), A('-2', -2), A('3', 3), A('-3', -3), A(r`\frac{3}{2}`, 1.5), A(r`-\frac{5}{2}`, -2.5)]
      : level === 2
        ? [A(r`\frac{5}{4}`, 1.25), A(r`-\frac{4}{3}`, -4 / 3), A(r`\sqrt{2}`, Math.SQRT2), A(r`-\sqrt{3}`, -Math.sqrt(3)), A('1.5', 1.5)]
        : [A(r`\frac{\pi}{2}`, Math.PI / 2), A(r`-\frac{\pi}{3}`, -Math.PI / 3), A(r`\frac{\sqrt{5}}{2}`, Math.sqrt(5) / 2), A(r`-\frac{7}{6}`, -7 / 6), A(r`\sqrt{2}`, Math.SQRT2)];
  const good: Arg[] =
    level === 1
      ? [A(r`\frac{1}{2}`, 0.5), A(r`-\frac{1}{2}`, -0.5), A(r`\frac{3}{4}`, 0.75), A(r`-\frac{2}{3}`, -2 / 3)]
      : level === 2
        ? [A('1', 1), A('-1', -1), A(r`\frac{\sqrt{2}}{2}`, Math.SQRT2 / 2), A(r`-\frac{4}{5}`, -0.8), A(r`\frac{\sqrt{3}}{2}`, Math.sqrt(3) / 2)]
        : [A(r`\frac{\pi}{4}`, Math.PI / 4), A(r`-\frac{\pi}{6}`, -Math.PI / 6), A(r`\frac{2}{\pi}`, 2 / Math.PI), A('-1', -1), A(r`\frac{\sqrt{5}}{3}`, Math.sqrt(5) / 3)];
  const tanArgs: Arg[] =
    level === 1
      ? [A('3', 3), A('-5', -5), A('10', 10)]
      : level === 2
        ? [A('100', 100), A(r`-\sqrt{7}`, -Math.sqrt(7)), A('25', 25)]
        : [A(r`\frac{\pi}{2}`, Math.PI / 2), A(r`-\frac{7}{6}`, -7 / 6), A(r`\sqrt{10}`, Math.sqrt(10)), A('-50', -50)];

  const mode: 'no' | 'si' = rng.pick(['no', 'si']);
  const phrase = rng.pick([
    (m: 'no' | 'si') => (m === 'no' ? r`¿Cuál de las siguientes expresiones **no** está definida como número real?` : r`¿Cuál de las siguientes expresiones **sí** está definida como número real?`),
    (m: 'no' | 'si') => (m === 'no' ? r`Solo una de estas expresiones carece de valor real. ¿Cuál es?` : r`Solo una de estas expresiones tiene un valor real. ¿Cuál es?`),
    (m: 'no' | 'si') => (m === 'no' ? r`Una de estas expresiones no existe en los números reales. ¿Cuál?` : r`Solo una de estas expresiones existe en los números reales. ¿Cuál?`),
  ]);
  const randFn = (): Inv => rng.pick<Inv>(['asin', 'acos']);
  let items: { inv: Inv; arg: Arg; defined: boolean }[];
  if (mode === 'no') {
    const [g1, g2] = rng.pickN(good, 2);
    items = [
      { inv: randFn(), arg: rng.pick(bad), defined: false },
      { inv: randFn(), arg: g1, defined: true },
      { inv: 'atan', arg: rng.pick(tanArgs), defined: true },
      { inv: randFn(), arg: g2, defined: true },
    ];
  } else {
    const [b1, b2, b3] = rng.pickN(bad, 3);
    const goodItem = rng.bool(0.5)
      ? { inv: randFn(), arg: rng.pick(good), defined: true }
      : { inv: 'atan' as Inv, arg: rng.pick(tanArgs), defined: true };
    items = [goodItem, { inv: randFn(), arg: b1, defined: false }, { inv: randFn(), arg: b2, defined: false }, { inv: randFn(), arg: b3, defined: false }];
  }
  const target = items[0];
  const opts = items.map((it) => `$${invTex(it.inv, it.arg.tex)}$`);
  const approx = (a: Arg): string => (/\\pi|\\sqrt/.test(a.tex) ? r` ($\approx ${(Math.round(a.val * 100) / 100).toString()}$)` : '');
  const nameOf = (i: Inv): string => (i === 'asin' ? 'arcsen' : i === 'acos' ? 'arccos' : 'arctan');

  return {
    variant: 'no-definida',
    statement: phrase(mode),
    answer: ans.choice(opts, 0),
    seconds: 40,
    hints: [r`Piensa en qué valores puede tomar el seno o el coseno de un ángulo: ${nameOf('asin')} y ${nameOf('acos')} solo pueden devolver un ángulo si el número que reciben es un valor posible del seno o del coseno.`],
    solution: [
      step(
        r`Como $\sen\theta$ y $\cos\theta$ solo toman valores entre $-1$ y $1$, ${nameOf('asin')} y ${nameOf('acos')} solo están definidas para $-1 \leq a \leq 1$. En cambio la tangente toma **todos** los valores reales, así que ${nameOf('atan')} acepta cualquier número.`,
        r`\arcsen\,a,\ \arccos\,a:\ \ -1 \leq a \leq 1 \qquad \arctan\,a:\ \ a \in \R`,
        { prompt: r`¿Cuál es el mayor valor que puede tomar el seno de un ángulo?`, answer: ans.num(1) },
      ),
      step(
        r`Revisa cada opción:

${items
  .map((it) => {
    const verdict = it.inv === 'atan' ? 'definida (la tangente acepta cualquier número)' : it.defined ? 'definida (el argumento está entre $-1$ y $1$)' : 'no definida (el argumento sale de $[-1, 1]$)';
    return `- $${invTex(it.inv, it.arg.tex)}$${approx(it.arg)}: ${verdict}.`;
  })
  .join('\n')}`,
      ),
      step(mode === 'no' ? r`La única que no está definida es $${invTex(target.inv, target.arg.tex)}$.` : r`La única que sí está definida es $${invTex(target.inv, target.arg.tex)}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: combinar dos inversas                                          */
/* -------------------------------------------------------------------------- */

function combinar(rng: Rng, level: Level): Problem {
  let inv1: Inv = 'asin';
  let inv2: Inv = 'acos';
  let t1 = f(1, 6);
  let t2 = f(1, 3);
  let plus = true;
  let total = f(1, 2);
  for (let i = 0; i < 100; i++) {
    inv1 = rng.pick(INVS);
    inv2 = rng.pick(INVS);
    t1 = pickAngle(rng, inv1, level);
    t2 = pickAngle(rng, inv2, level);
    plus = rng.bool();
    total = plus ? t1.add(t2) : t1.sub(t2);
    const same = inv1 === inv2 && t1.equals(t2);
    if (!total.isZero() && !same) break;
  }
  const a1 = argOf(inv1, t1);
  const a2 = argOf(inv2, t2);
  const e1 = invTex(inv1, a1.latex);
  const e2 = invTex(inv2, a2.latex);
  const op = plus ? '+' : '-';

  return {
    variant: 'combinar',
    statement: r`Evalúa $${e1} ${op} ${e2}$. Escribe el resultado en radianes, en forma exacta (con $\pi$).`,
    answer: ans.exact(ex.pi(total)),
    oracle: { kind: 'value', expr: `${inv1}(${a1.expr}) ${op} ${inv2}(${a2.expr})` },
    seconds: 100,
    hints: [
      r`Evalúa cada inversa por separado, cuidando que cada resultado esté en el rango de su función: $${RANGE_SHORT[inv1]}$ para $${INV_TEX[inv1]}$ y $${RANGE_SHORT[inv2]}$ para $${INV_TEX[inv2]}$.`,
      r`Después ${plus ? 'suma' : 'resta'} los dos ángulos como fracciones de $\pi$.`,
    ],
    solution: [
      step(
        r`Evalúa $${e1}$: es el ángulo de $${RANGE_SHORT[inv1]}$ cuyo ${inv1 === 'asin' ? 'seno' : inv1 === 'acos' ? 'coseno' : 'tangente'} vale $${a1.latex}$.`,
        r`${e1} = ${fmt.pi(t1)}`,
        { prompt: r`¿Cuánto vale $${e1}$?`, answer: ans.exact(ex.pi(t1)) },
      ),
      step(
        r`Evalúa $${e2}$: es el ángulo de $${RANGE_SHORT[inv2]}$ cuyo ${inv2 === 'asin' ? 'seno' : inv2 === 'acos' ? 'coseno' : 'tangente'} vale $${a2.latex}$.`,
        r`${e2} = ${fmt.pi(t2)}`,
        { prompt: r`¿Cuánto vale $${e2}$?`, answer: ans.exact(ex.pi(t2)) },
      ),
      step(
        r`${plus ? 'Suma' : 'Resta'} los dos ángulos (usa un denominador común).`,
        r`${fmt.pi(t1)} ${op} ${t2.n < 0 ? r`\left(${fmt.pi(t2)}\right)` : fmt.pi(t2)} = ${fmt.pi(total)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

const VARIANTS = ['evaluar', 'punto-inversa', 'no-definida', 'combinar'] as const;
type Variant = (typeof VARIANTS)[number];

export default defineTopic({
  id: 'trig-funciones/inversas',

  lesson: {
    intro: r`El seno, el coseno y la tangente repiten sus valores, así que no se pueden invertir sin más. Para lograrlo se **restringe** cada una a un tramo donde sí es inyectiva; sus inversas son $\arcsen$, $\arccos$ y $\arctan$. $\arcsen\,a$ es **el ángulo del tramo elegido** cuyo seno vale $a$: por eso su resultado siempre cae en un rango fijo, no en cualquier ángulo con ese seno.`,

    visual: {
      text: r`En cada figura la curva \azul{azul} es la función trigonométrica restringida a su tramo y la curva \verde{verde} es su inversa. Son reflejos una de la otra en la recta punteada $y = x$: el punto \rojo{rojo} $(p, q)$ de la \azul{azul} se convierte en el punto \rojo{rojo} $(q, p)$ de la \verde{verde}.

$$\azul{(\theta,\ \sen\theta)} \;\longleftrightarrow\; \verde{(a,\ \arcsen a)}, \qquad a = \sen\theta$$

Lo que antes era el dominio ahora es el rango, y al revés. Por eso $\arcsen$ solo devuelve ángulos de $\left[-\frac{\pi}{2}, \frac{\pi}{2}\right]$ (su gráfica no sale de esa franja de alturas), $\arccos$ devuelve ángulos de $[0, \pi]$ y $\arctan$ devuelve ángulos entre $-\frac{\pi}{2}$ y $\frac{\pi}{2}$ sin tocarlos: la \verde{verde} se acerca a esas alturas sin llegar.`,
      figures: [
        {
          figure: graph({
            x: [-2.4, 2.4],
            y: [-2.4, 2.4],
            equalAspect: true,
            fns: [
              { expr: 'sin(x)', color: 'azul', domain: [-1.5708, 1.5708], label: r`\sen x` },
              { expr: 'asin(x)', color: 'verde', label: r`\arcsen x` },
              { expr: 'x', color: 'gris', dashed: true },
            ],
            points: [
              { x: 'pi/6', y: 0.5, color: 'rojo', label: r`\left(\frac{\pi}{6}, \frac{1}{2}\right)` },
              { x: 0.5, y: 'pi/6', color: 'rojo', label: r`\left(\frac{1}{2}, \frac{\pi}{6}\right)` },
            ],
            alt: 'Plano con la curva azul del seno entre menos pi medios y pi medios, y la curva verde del arcoseno, que es su reflejo en la recta punteada gris y igual x. Dos puntos rojos, pi sextos coma un medio y un medio coma pi sextos, están intercambiados.',
          }),
          caption: r`$\arcsen$ (\verde{verde}) refleja al seno restringido (\azul{azul}). Sus alturas van de $-\frac{\pi}{2}$ a $\frac{\pi}{2}$: $\arcsen\frac{1}{2} = \frac{\pi}{6}$.`,
        },
        {
          figure: graph({
            x: [-1.6, 3.6],
            y: [-1.6, 3.6],
            equalAspect: true,
            fns: [
              { expr: 'cos(x)', color: 'azul', domain: [0, 3.14159], label: r`\cos x` },
              { expr: 'acos(x)', color: 'verde', label: r`\arccos x` },
              { expr: 'x', color: 'gris', dashed: true },
            ],
            points: [
              { x: 'pi/3', y: 0.5, color: 'rojo', label: r`\left(\frac{\pi}{3}, \frac{1}{2}\right)` },
              { x: 0.5, y: 'pi/3', color: 'rojo', label: r`\left(\frac{1}{2}, \frac{\pi}{3}\right)` },
            ],
            alt: 'Plano con la curva azul del coseno entre cero y pi, y la curva verde del arcocoseno, su reflejo en la recta punteada gris y igual x. Dos puntos rojos, pi tercios coma un medio y un medio coma pi tercios, están intercambiados.',
          }),
          caption: r`$\arccos$ (\verde{verde}) refleja al coseno restringido a $[0, \pi]$ (\azul{azul}). Sus alturas van de $0$ a $\pi$: $\arccos\frac{1}{2} = \frac{\pi}{3}$.`,
        },
        {
          figure: graph({
            x: [-3.4, 3.4],
            y: [-3.4, 3.4],
            equalAspect: true,
            fns: [
              { expr: 'tan(x)', color: 'azul', domain: [-1.4, 1.4], label: r`\tan x` },
              { expr: 'atan(x)', color: 'verde', label: r`\arctan x` },
              { expr: 'x', color: 'gris', dashed: true },
            ],
            hlines: [
              { at: 'pi/2', color: 'rojo', dashed: true },
              { at: '-pi/2', color: 'rojo', dashed: true },
            ],
            points: [
              { x: 'pi/4', y: 1, color: 'rojo' },
              { x: 1, y: 'pi/4', color: 'rojo' },
            ],
            alt: 'Plano con la curva azul de la tangente entre menos pi medios y pi medios, y la curva verde del arcotangente, su reflejo en la recta punteada gris y igual x. La curva verde se acerca a dos rectas horizontales punteadas rojas, en pi medios y menos pi medios, sin tocarlas.',
          }),
          caption: r`$\arctan$ (\verde{verde}) se acerca a las alturas \rojo{$\pm\frac{\pi}{2}$} sin tocarlas y acepta cualquier $a$: $\arctan 1 = \frac{\pi}{4}$.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en el seno como una máquina: le das un ángulo y te devuelve un número. El arco seno hace el camino de regreso: le das un número y te dice qué ángulo lo produjo. ' +
        'Pero hay un problema: muchos ángulos distintos tienen el mismo seno. Para que la respuesta sea una sola, se pone una regla: el arco seno solo contesta con ángulos entre menos pi medios y pi medios. El arco coseno contesta entre cero y pi. El arco tangente contesta entre menos pi medios y pi medios, sin incluir los extremos. ' +
        'Por eso el arco seno de menos un medio no es siete pi sextos, aunque ese ángulo tenga seno menos un medio. Es menos pi sextos, porque es el que cae dentro del rango permitido. ' +
        'Y como el seno y el coseno nunca pasan de uno, el arco seno y el arco coseno solo aceptan números entre menos uno y uno. La tangente, en cambio, toma cualquier valor, así que el arco tangente acepta cualquier número.',
      mnemonic: 'El arco siempre contesta dentro de su rango: seno y tangente, de menos pi medios a pi medios; coseno, de cero a pi.',
      selfTalk: 'Explica con tus palabras por qué el arco seno de menos un medio es menos pi sextos y no siete pi sextos, si los dos ángulos tienen seno menos un medio.',
    },

    reading: {
      text: r`**Definición.** Se restringe cada función a un tramo donde es inyectiva y se invierte:

- $\theta = \arcsen a \iff \sen\theta = a$ y $-\frac{\pi}{2} \leq \theta \leq \frac{\pi}{2}$. Dominio $[-1, 1]$; rango $\left[-\frac{\pi}{2}, \frac{\pi}{2}\right]$.
- $\theta = \arccos a \iff \cos\theta = a$ y $0 \leq \theta \leq \pi$. Dominio $[-1, 1]$; rango $[0, \pi]$.
- $\theta = \arctan a \iff \tan\theta = a$ y $-\frac{\pi}{2} < \theta < \frac{\pi}{2}$. Dominio $\R$; rango $\left(-\frac{\pi}{2}, \frac{\pi}{2}\right)$.

**Procedimiento** para evaluar $\arcsen a$, $\arccos a$ o $\arctan a$ en un valor exacto:

1. Comprueba el dominio: $\arcsen$ y $\arccos$ exigen $|a| \leq 1$.
2. Halla el ángulo agudo $\alpha$ (entre $0$ y $\frac{\pi}{2}$) cuya función trigonométrica vale $|a|$.
3. Ubícalo en el rango según el signo de $a$: para $\arcsen$ y $\arctan$, $\theta = \alpha$ si $a \geq 0$ y $\theta = -\alpha$ si $a < 0$; para $\arccos$, $\theta = \alpha$ si $a \geq 0$ y $\theta = \pi - \alpha$ si $a < 0$.
4. Verifica que $\theta$ está en el rango y que la función trigonométrica de $\theta$ vale $a$.

**Notas.**

- $\arcsen(-a) = -\arcsen a$ y $\arctan(-a) = -\arctan a$; en cambio $\arccos(-a) = \pi - \arccos a$.
- $\arcsen a + \arccos a = \frac{\pi}{2}$ para $-1 \leq a \leq 1$.
- La notación $\sen^{-1}$ significa la función inversa, **no** el recíproco $\frac{1}{\sen}$.`,
      terms: [
        { term: 'Dominio restringido', def: r`Tramo en el que se limita una función trigonométrica para que tenga inversa: $\left[-\frac{\pi}{2}, \frac{\pi}{2}\right]$ para el seno, $[0, \pi]$ para el coseno y $\left(-\frac{\pi}{2}, \frac{\pi}{2}\right)$ para la tangente.` },
        { term: 'Arcoseno', def: r`$\arcsen a$ es el único ángulo de $\left[-\frac{\pi}{2}, \frac{\pi}{2}\right]$ cuyo seno vale $a$ (definido para $-1 \leq a \leq 1$).` },
        { term: 'Ángulo de referencia', def: r`Ángulo agudo $\alpha$ cuya función trigonométrica coincide, en valor absoluto, con la dada; sirve para ubicar el resultado dentro del rango.` },
      ],
    },

    kinesthetic: {
      activity: r`Abre la exploración: el punto \azul{azul} está en el seno restringido y el punto \verde{verde} es su reflejo en $\arcsen$. 1) Pon $a = 0.5$ y anota el ángulo en radianes y en grados: ¿qué fracción de $\pi$ es? 2) Antes de mover el deslizador a $a = -0.5$, predice el nuevo ángulo y luego comprueba. 3) ¿Para qué valor de $a$ el ángulo mide $45^\circ$? Calcúlalo y escríbelo con radical; en el deslizador solo puedes acercarte. 4) Lleva $a$ a $1$ y a $-1$: ¿qué ángulos aparecen? ¿Se podría ir más allá de esos valores? Explica por qué no.`,
      explore: {
        params: [{ name: 'a', label: 'a', min: -1, max: 1, step: 0.1, value: 0.5 }],
        graph: graph({
          x: [-2.4, 2.4],
          y: [-2.4, 2.4],
          equalAspect: true,
          fns: [
            { expr: 'sin(x)', color: 'azul', domain: [-1.5708, 1.5708] },
            { expr: 'asin(x)', color: 'verde' },
            { expr: 'x', color: 'gris', dashed: true },
          ],
          segments: [
            { from: ['asin(a)', 'a'], to: ['a', 'asin(a)'], color: 'gris', dashed: true },
          ],
          points: [
            { x: 'asin(a)', y: 'a', color: 'azul' },
            { x: 'a', y: 'asin(a)', color: 'verde' },
          ],
          alt: 'Curva azul del seno restringido y curva verde del arcoseno, reflejos en la recta punteada y igual x. Un punto azul en el seno y un punto verde en el arcoseno tienen las coordenadas intercambiadas y se mueven con el deslizador a.',
        }),
        readouts: [
          { label: r`$\arcsen a$ en radianes`, expr: 'asin(a)', decimals: 3 },
          { label: r`$\arcsen a$ en grados`, expr: 'asin(a)*180/pi', decimals: 1 },
        ],
        prompt: r`Mueve $a$ entre $-1$ y $1$. El punto \verde{verde} siempre tiene altura entre $-\frac{\pi}{2}$ y $\frac{\pi}{2}$: nunca devuelve un ángulo fuera de ese rango.`,
      },
    },

    formulas: [
      r`\theta = \arcsen a \iff \sen\theta = a \ \text{ y }\ -\frac{\pi}{2} \leq \theta \leq \frac{\pi}{2}`,
      r`\theta = \arccos a \iff \cos\theta = a \ \text{ y }\ 0 \leq \theta \leq \pi`,
      r`\theta = \arctan a \iff \tan\theta = a \ \text{ y }\ -\frac{\pi}{2} < \theta < \frac{\pi}{2}`,
      r`\arcsen(-a) = -\arcsen a, \quad \arctan(-a) = -\arctan a, \quad \arccos(-a) = \pi - \arccos a`,
    ],

    mistakes: [
      {
        wrong: r`$\arcsen\left(-\frac{1}{2}\right) = \frac{7\pi}{6}$`,
        right: r`$\arcsen\left(-\frac{1}{2}\right) = -\frac{\pi}{6}$`,
        why: r`Es cierto que $\sen\frac{7\pi}{6} = -\frac{1}{2}$, pero $\arcsen$ solo devuelve ángulos de $\left[-\frac{\pi}{2}, \frac{\pi}{2}\right]$. Pregúntate siempre: ¿mi ángulo cae en el rango?`,
      },
      {
        wrong: r`$\arccos\left(-\frac{\sqrt{2}}{2}\right) = -\frac{\pi}{4}$`,
        right: r`$\arccos\left(-\frac{\sqrt{2}}{2}\right) = \frac{3\pi}{4}$`,
        why: r`Se copió el truco del signo de $\arcsen$. El rango de $\arccos$ es $[0, \pi]$ y nunca tiene ángulos negativos: un coseno negativo lleva al segundo cuadrante, $\pi - \alpha$.`,
      },
      {
        wrong: r`$\arcsen x = \dfrac{1}{\sen x}$`,
        right: r`$\arcsen x$ es la función inversa; $\dfrac{1}{\sen x} = \csc x$`,
        why: r`La notación $\sen^{-1}x$ se parece a un exponente $-1$, pero aquí significa «función inversa», no «recíproco». Si no hay riesgo de confusión, usa $\arcsen$.`,
      },
    ],

    realWorld: r`Cuando conoces una razón y quieres el ángulo, usas la inversa: una rampa que sube $1$ m por cada $5$ m horizontales tiene una inclinación de $\arctan\frac{1}{5} \approx 11.3^\circ$. Las calculadoras, los GPS y los videojuegos la usan todo el tiempo para pasar de coordenadas a ángulos.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const pool: Variant[] = level === 1 ? ['evaluar', 'punto-inversa', 'no-definida'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(pool);
    switch (v) {
      case 'punto-inversa':
        return puntoInversa(rng, level);
      case 'no-definida':
        return noDefinida(rng, level);
      case 'combinar':
        return combinar(rng, level);
      default:
        return evaluar(rng, level);
    }
  },
});
