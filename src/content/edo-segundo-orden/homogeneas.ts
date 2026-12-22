/**
 * Ecuaciones lineales homogéneas de segundo orden con coeficientes constantes:
 * a·y'' + b·y' + c·y = 0, ecuación característica y solución general en los tres casos
 * (raíces reales distintas, repetida y complejas).
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  type Homog, type Kind, charLhs, charSteps, cplxTex, eTex, formExplanation, generalForm, odeEq, pickHomog,
  rateOf, rates, residual, rootsEx, rootsTex, trigArg, f,
} from './_edo-segundo-orden';

const VARIANTS = ['raices-caracteristica', 'solucion-general', 'forma-solucion'] as const;
type Variant = (typeof VARIANTS)[number];

const KINDS: Kind[] = ['reales', 'repetida', 'complejas'];

const pickKind = (rng: Rng): Kind => rng.pick(KINDS);

/** Polinomio característico en sintaxis del motor, con variable r. */
const charEx = (h: Homog): string => ex.terms([[h.a, 'r^2'], [h.b, 'r'], [h.c, '']]);

/* -------------------------------------------------------------------------- */
/*  Variante 1: raíces de la ecuación característica                           */
/* -------------------------------------------------------------------------- */

function raicesCaracteristica(rng: Rng, level: Level): Problem {
  const h = pickHomog(rng, level, pickKind(rng), { irrational: true });
  const seconds = level === 1 ? 60 : level === 2 ? 90 : 120;
  const hints = [
    r`Cambia $y''$ por $r^{2}$, $y'$ por $r$ y $y$ por $1$ para obtener la ecuación característica.`,
    h.kind === 'complejas'
      ? r`El discriminante $b^{2} - 4ac$ es negativo: las raíces son complejas, $\alpha \pm \beta i$.`
      : r`Resuelve $ar^{2} + br + c = 0$ factorizando o con la fórmula general.`,
  ];

  if (h.kind === 'complejas') {
    return {
      variant: 'raices-caracteristica',
      statement: r`La ecuación característica de $${odeEq(h)}$ tiene raíces complejas conjugadas. Escribe la que tiene parte imaginaria positiva, en la forma $a + bi$.`,
      answer: ans.complex(h.alpha, h.beta),
      seconds,
      hints,
      solution: [
        ...charSteps(h),
        step(r`De las dos raíces conjugadas, la que tiene parte imaginaria positiva es:`, r`r = ${cplxTex(h.alpha, h.beta, '+')}`),
      ],
    };
  }

  const roots = rootsEx(h);
  const negated = roots.length === 1 ? [h.r1.neg().toExpr()] : h.irr ? null : [h.r1.neg().toExpr(), h.r2.neg().toExpr()];
  const sameAsNegated = h.kind === 'reales' && !h.irr && h.r1.equals(h.r2.neg());
  const traps =
    negated && !sameAsNegated
      ? [{ answer: negated.join(', '), message: r`Cuidado con los signos: si $(r - 2)(r + 3) = 0$, las raíces son $2$ y $-3$, no $-2$ y $3$. Despeja $r$ con cuidado.` }]
      : undefined;
  return {
    variant: 'raices-caracteristica',
    statement: r`Halla las raíces de la ecuación característica de $${odeEq(h)}$.${h.kind === 'repetida' ? ' Si solo hay una raíz (repetida), escríbela una vez.' : ''}`,
    answer: ans.set(roots, { label: 'r' }),
    oracle: { kind: 'roots', lhs: charEx(h), rhs: '0', var: 'r' },
    seconds,
    hints,
    solution: charSteps(h),
    traps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: solución general                                               */
/* -------------------------------------------------------------------------- */

function solucionGeneral(rng: Rng, level: Level): Problem {
  const h = pickHomog(rng, level, pickKind(rng), { irrational: true });
  const gen = generalForm(h);
  const steps = charSteps(h);
  const tail = (() => {
    if (h.kind === 'reales') {
      const [t1, t2] = rootsTex(h);
      return step(
        r`Con las dos raíces reales distintas $r_{1} = ${t1}$ y $r_{2} = ${t2}$, las soluciones independientes son $e^{r_{1}x}$ y $e^{r_{2}x}$. La solución general es su combinación lineal.`,
        r`y = ${gen.ltx}`,
      );
    }
    if (h.kind === 'repetida') {
      return step(
        r`Con la raíz repetida $r = ${fmt.num(h.r1)}$, una solución es $e^{rx}$ y la segunda, independiente, es $xe^{rx}$ (se multiplica por $x$).`,
        r`y = ${gen.ltx}`,
      );
    }
    return step(
      r`Con raíces $\alpha \pm \beta i$, donde $\alpha = ${fmt.num(h.alpha)}$ y $\beta = ${fmt.num(h.beta)}$, la solución general es $e^{\alpha x}\left(C_{1}\cos \beta x + C_{2}\sen \beta x\right)$${h.alpha.isZero() ? r` (como $\alpha = 0$, el factor exponencial vale $1$ y desaparece)` : ''}.`,
      r`y = ${gen.ltx}`,
    );
  })();

  const traps: Problem['traps'] = [];
  if (h.kind === 'reales' && !h.irr && !h.r1.equals(h.r2.neg())) {
    traps.push({
      answer: `C_1*e^(${ex.coef(h.r1.neg(), 'x')}) + C_2*e^(${ex.coef(h.r2.neg(), 'x')})`,
      message: r`Cambiaste el signo de las raíces. Si $r$ es raíz de la ecuación característica, la solución es $e^{rx}$ (con el mismo signo de $r$).`,
    });
  }
  if (h.kind === 'complejas' && !h.alpha.isZero()) {
    traps.push({
      answer: `C_1*cos(${ex.coef(h.beta, 'x')}) + C_2*sin(${ex.coef(h.beta, 'x')})`,
      message: r`Te falta el factor $e^{\alpha x}$ de la parte real de la raíz: no basta con el coseno y el seno.`,
    });
  }
  if (h.kind === 'repetida') {
    traps.push({
      answer: `(C_1 + C_2*x)*e^(${ex.coef(h.r1.neg(), 'x')})`,
      message: r`Cambiaste el signo de la raíz: con $r = ${fmt.num(h.r1)}$ la exponencial es $e^{${rateOf(h.r1).ltx}}$.`,
    });
  }

  return {
    variant: 'solucion-general',
    statement: r`Halla la solución general de la ecuación diferencial $${odeEq(h)}$.`,
    answer: ans.odeGeneral(gen.ex, residual(h.a, h.b, h.c), 2),
    oracle: { kind: 'ode', residual: residual(h.a, h.b, h.c), order: 2 },
    seconds: level === 1 ? 90 : level === 2 ? 120 : 160,
    hints: [
      r`Primero escribe la ecuación característica y resuélvela; el tipo de raíces decide la forma de la solución.`,
      h.kind === 'reales'
        ? r`Con dos raíces reales distintas $r_{1}$ y $r_{2}$, la solución general es $C_{1}e^{r_{1}x} + C_{2}e^{r_{2}x}$.`
        : h.kind === 'repetida'
          ? r`Con una raíz repetida $r$, la solución general es $\left(C_{1} + C_{2}x\right)e^{rx}$.`
          : r`Con raíces $\alpha \pm \beta i$, la solución general es $e^{\alpha x}\left(C_{1}\cos \beta x + C_{2}\sen \beta x\right)$.`,
    ],
    solution: [...steps, tail],
    traps: traps.length ? traps : undefined,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: reconocer la forma de la solución                              */
/* -------------------------------------------------------------------------- */

function formaSolucion(rng: Rng, level: Level): Problem {
  const kind = pickKind(rng);
  const h = pickHomog(rng, level, kind, { irrational: true });
  const correct = generalForm(h).ltx;
  const cands: string[] = [];
  const wrap = (s: string): string => r`$y = ${s}$`;

  if (h.kind === 'reales') {
    const [k1, k2] = rates(h);
    // Raíces con el signo cambiado (si el conjunto de raíces es el mismo, no es un distractor válido).
    if (h.irr) {
      const { p, d } = h.irr;
      if (p !== 0) cands.push(generalForm({ ...h, irr: { p: -p, d } }).ltx);
      const osc = r`C_{1}\cos \sqrt{${d}}\,x + C_{2}\sen \sqrt{${d}}\,x`;
      cands.push(p === 0 ? osc : r`${eTex(rateOf(f(p)))}\left(${osc}\right)`);
    } else {
      // Raíces con el signo cambiado (si el conjunto de raíces es el mismo, no es un distractor válido).
      if (!h.r1.equals(h.r2.neg())) cands.push(`C_{1}${eTex(rateOf(h.r2.neg()))} + C_{2}${eTex(rateOf(h.r1.neg()))}`);
      cands.push(`C_{1}${eTex(k1)} + C_{2}${eTex(rateOf(h.r2.neg()))}`);
    }
    cands.push(r`\left(C_{1} + C_{2}x\right)${eTex(k1)}`);
    cands.push(`C_{1}${eTex(k1)} + C_{2}x${eTex(k2)}`);
  } else if (h.kind === 'repetida') {
    const [k] = rates(h);
    cands.push(`C_{1}${eTex(k)} + C_{2}${eTex(k)}`);
    cands.push(r`\left(C_{1} + C_{2}x\right)${eTex(rateOf(h.r1.neg()))}`);
    cands.push(`C_{1}${eTex(k)} + C_{2}${eTex(rateOf(h.r1.neg()))}`);
    cands.push(`C_{1}${eTex(k)} + C_{2}x^{2}${eTex(k)}`);
  } else {
    const arg = trigArg(h.beta);
    const eb = (s: 1 | -1): string => `e^{${fmt.coef(h.beta.mul(s), 'x')}}`;
    if (!h.alpha.isZero()) {
      cands.push(r`C_{1}\cos ${arg} + C_{2}\sen ${arg}`);
      cands.push(r`${eTex(rateOf(h.alpha.neg()))}\left(C_{1}\cos ${arg} + C_{2}\sen ${arg}\right)`);
      cands.push(r`${eTex(rateOf(h.alpha))}\left(C_{1}${eb(1)} + C_{2}${eb(-1)}\right)`);
      cands.push(`C_{1}${eTex(rateOf(h.alpha))} + C_{2}${eb(1)}`);
    } else {
      cands.push(`C_{1}${eb(1)} + C_{2}${eb(-1)}`);
      cands.push(r`\left(C_{1} + C_{2}x\right)\cos ${arg}`);
      cands.push(r`C_{1}\cos ${arg} + C_{2}x\sen ${arg}`);
      cands.push(r`C_{1}\cos ${arg} + C_{2}${eb(1)}`);
    }
  }

  const options = [wrap(correct)];
  for (const c of cands) {
    const w = wrap(c);
    if (options.length < 4 && !options.includes(w)) options.push(w);
  }
  const given = level === 1;
  const steps = given ? [] : charSteps(h);
  const rootsText =
    h.kind === 'complejas'
      ? r`$r = ${cplxTex(h.alpha, h.beta, '\\pm')}$`
      : h.kind === 'repetida'
        ? r`$r = ${fmt.num(h.r1)}$`
        : r`$r_{1} = ${rootsTex(h)[0]}$ y $r_{2} = ${rootsTex(h)[1]}$`;

  return {
    variant: 'forma-solucion',
    statement: given
      ? r`La ecuación característica de una ecuación diferencial $${odeEq(h)}$ tiene ${h.kind === 'reales' ? 'las raíces reales distintas' : h.kind === 'repetida' ? 'una raíz repetida' : 'las raíces complejas'} ${rootsText}. ¿Cuál es su solución general?`
      : r`¿Cuál es la solución general de $${odeEq(h)}$?`,
    answer: ans.choice(options, 0),
    seconds: given ? 40 : 100,
    hints: [
      given
        ? r`Fíjate en el tipo de raíces: ${h.kind === 'reales' ? 'dos reales distintas' : h.kind === 'repetida' ? 'una repetida' : 'complejas'}. Cada tipo tiene su propia forma de solución.`
        : r`Resuelve la ecuación característica $${charLhs(h.a, h.b, h.c)} = 0$ y mira el tipo de raíces.`,
    ],
    solution: [
      ...steps,
      step(r`${formExplanation(h)} Con ${given ? '' : 'las raíces de este ejercicio, '}${rootsText}, la solución general es:`, r`y = ${correct}`),
      ...(steps.length === 0 ? [step(r`Las otras opciones cambian el signo de una raíz, repiten una exponencial o mezclan formas de distintos casos: no son soluciones generales de esta ecuación.`)] : []),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'edo-segundo-orden/homogeneas',

  lesson: {
    intro: r`Una ecuación como $y'' - 3y' + 2y = 0$ relaciona una función con sus dos primeras derivadas. Cuando los coeficientes son constantes, la función que la resuelve es una exponencial $e^{rx}$, y el valor de $r$ sale de una simple ecuación cuadrática: la **ecuación característica**. Según el tipo de raíces que tenga, la solución general toma una de tres formas.`,

    visual: {
      text: r`Mira la tabla: cada fila es un tipo de raíces de la ecuación característica $ar^{2} + br + c = 0$ y trae su fórmula con el mismo color que su curva en la gráfica. El discriminante $\Delta = b^{2} - 4ac$ decide en qué fila estás.

Ahora observa la gráfica. La curva \azul{azul} es una combinación de exponenciales con raíces reales: sube una vez y decae sin oscilar. La curva \naranja{naranja} (raíz repetida) tiene el factor $x$ extra: sube un poco antes de caer. La curva \verde{verde} (raíces complejas $\alpha \pm \beta i$) oscila, y la envolvente $e^{\alpha x}$ marca cuánto se aplasta: con $\alpha < 0$, las ondas se hacen cada vez más pequeñas.`,
      figures: [
        {
          figure: table({
            headers: [r`Discriminante`, r`Raíces de $ar^{2} + br + c = 0$`, r`Solución general`],
            rows: [
              [r`$\Delta > 0$`, r`$r_{1} \neq r_{2}$ reales`, r`$\azul{C_{1}e^{r_{1}x} + C_{2}e^{r_{2}x}}$`],
              [r`$\Delta = 0$`, r`$r$ real repetida`, r`$\naranja{\left(C_{1} + C_{2}x\right)e^{rx}}$`],
              [r`$\Delta < 0$`, r`$\alpha \pm \beta i$`, r`$\verde{e^{\alpha x}\left(C_{1}\cos \beta x + C_{2}\sen \beta x\right)}$`],
            ],
            alt: `Tabla de tres filas: con discriminante positivo hay dos raíces reales y la solución es una suma de dos exponenciales; con discriminante cero hay una raíz repetida y la solución lleva un factor x; con discriminante negativo las raíces son complejas y la solución es una exponencial por coseno y seno.`,
          }),
          caption: r`Un color por caso: \azul{reales distintas}, \naranja{repetida} y \verde{complejas}.`,
        },
        {
          figure: graph({
            x: [0, 6],
            y: [-0.6, 1.6],
            fns: [
              { expr: 'e^(-x) - e^(-3x)', color: 'azul', label: r`\text{reales}` },
              { expr: '(1 + 3x)*e^(-x)', color: 'naranja', label: r`\text{repetida}` },
              { expr: 'e^(-x/2)*cos(4x)', color: 'verde', label: r`\text{complejas}` },
              { expr: 'e^(-x/2)', color: 'verde', dashed: true },
              { expr: '-e^(-x/2)', color: 'verde', dashed: true },
            ],
            alt: `Tres curvas que tienden a cero hacia la derecha: una azul suave que sube y baja una vez, una naranja que arranca en uno, sube un poco y decae, y una verde que oscila entre dos curvas punteadas que se acercan al eje.`,
          }),
          caption: r`Las curvas punteadas son la envolvente $\pm e^{\alpha x}$ de la oscilación \verde{verde}.`,
        },
      ],
    },

    auditory: {
      script:
        'Una ecuación diferencial lineal homogénea de segundo orden con coeficientes constantes tiene un truco muy limpio: probar con una exponencial. ' +
        'Si pruebas con e elevado a erre por equis, la primera derivada es erre veces la función, y la segunda es erre al cuadrado veces la función. ' +
        'Al sustituir, la exponencial aparece en todos los términos y se puede quitar, porque nunca vale cero. Lo que queda es una ecuación cuadrática en erre: la ecuación característica. ' +
        'Resuelves esa cuadrática y miras qué raíces salieron. ' +
        'Si son dos números reales distintos, la solución general es una constante por la primera exponencial, más otra constante por la segunda. ' +
        'Si hay una sola raíz repetida, esa exponencial no alcanza, y la segunda solución se consigue multiplicándola por equis. ' +
        'Y si las raíces son complejas, con parte real alfa y parte imaginaria beta, la solución es la exponencial de alfa equis, multiplicada por una combinación de coseno y seno de beta equis. ' +
        'En los tres casos aparecen dos constantes arbitrarias, porque la ecuación es de segundo orden.',
      mnemonic: 'Prueba con exponencial, resuelve la cuadrática y elige según las raíces: distintas, repetida o complejas.',
      selfTalk: 'Explica en voz alta qué pasa con la solución en cada caso: ¿por qué la raíz repetida necesita un factor extra de equis y qué significa que las raíces sean complejas?',
    },

    reading: {
      text: r`**Definición.** Una ecuación diferencial lineal homogénea de segundo orden con coeficientes constantes es una ecuación de la forma
$$ay'' + by' + cy = 0, \qquad a \neq 0,$$
con $a$, $b$, $c$ constantes. Si $y_{1}$ y $y_{2}$ son soluciones, también lo es toda combinación $C_{1}y_{1} + C_{2}y_{2}$ (principio de superposición). La **solución general** es la que incluye todas las soluciones: basta con dos soluciones linealmente independientes.

Al sustituir $y = e^{rx}$ se obtiene $e^{rx}\left(ar^{2} + br + c\right) = 0$, y como $e^{rx} \neq 0$, $r$ debe cumplir la **ecuación característica** $ar^{2} + br + c = 0$.

**Procedimiento.**

1. Escribe la ecuación característica $ar^{2} + br + c = 0$.
2. Resuélvela y calcula $\Delta = b^{2} - 4ac$.
3. Si $\Delta > 0$ (raíces reales $r_{1} \neq r_{2}$): $y = C_{1}e^{r_{1}x} + C_{2}e^{r_{2}x}$.
4. Si $\Delta = 0$ (raíz real $r$ repetida): $y = \left(C_{1} + C_{2}x\right)e^{rx}$.
5. Si $\Delta < 0$ (raíces $\alpha \pm \beta i$, con $\beta > 0$): $y = e^{\alpha x}\left(C_{1}\cos \beta x + C_{2}\sen \beta x\right)$.

**Notas.**

- El caso complejo sale de la fórmula de Euler, $e^{(\alpha + \beta i)x} = e^{\alpha x}\left(\cos \beta x + i\sen \beta x\right)$: la parte real y la parte imaginaria son soluciones reales independientes.
- Si $\alpha = 0$ la solución es una oscilación pura, $C_{1}\cos \beta x + C_{2}\sen \beta x$.
- Si todas las raíces (o sus partes reales) son negativas, las soluciones tienden a $0$ cuando $x \to \infty$.`,
      terms: [
        { term: 'Ecuación característica', def: r`Ecuación $ar^{2} + br + c = 0$ que resulta de probar $y = e^{rx}$ en $ay'' + by' + cy = 0$.` },
        { term: 'Solución general', def: r`Familia de todas las soluciones; en segundo orden lleva dos constantes arbitrarias $C_{1}$ y $C_{2}$.` },
        { term: 'Soluciones independientes', def: r`Dos soluciones donde ninguna es un múltiplo constante de la otra; juntas generan la solución general.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve los deslizadores $\alpha$ y $\beta$: son la parte real y la parte imaginaria de las raíces $\alpha \pm \beta i$. **Predice** antes de cada cambio qué le pasará a la curva. Luego consigue: 1) una oscilación que se apague rápido; 2) una oscilación que se mantenga con la misma amplitud (¿qué valor de $\alpha$ lo logra?); 3) una oscilación que crezca. Anota cómo cambian los coeficientes de la ecuación $y'' + By' + Cy = 0$ que muestran las lecturas. ¿Qué signo tiene $B$ cuando las oscilaciones se apagan?`,
      explore: {
        params: [
          { name: 'a', label: r`\alpha`, min: -1.5, max: 0.3, step: 0.1, value: -0.5 },
          { name: 'b', label: r`\beta`, min: 0.5, max: 5, step: 0.5, value: 3 },
        ],
        graph: graph({
          x: [0, 6],
          y: [-3, 3],
          fns: [
            { expr: 'e^(a*x)*cos(b*x)', color: 'verde' },
            { expr: 'e^(a*x)', color: 'naranja', dashed: true },
            { expr: '-e^(a*x)', color: 'naranja', dashed: true },
          ],
          alt: `Curva verde que oscila entre dos curvas naranjas punteadas, la envolvente; la envolvente crece o decae según el valor de alfa y la oscilación es más rápida con beta mayor.`,
        }),
        readouts: [
          { label: r`Coeficiente $B = -2\alpha$ de $y'$`, expr: '-2a', decimals: 1 },
          { label: r`Coeficiente $C = \alpha^{2} + \beta^{2}$ de $y$`, expr: 'a^2 + b^2', decimals: 2 },
          { label: r`Envolvente en $x = 4$: $e^{4\alpha}$`, expr: 'e^(4a)', decimals: 3 },
        ],
        prompt: r`La curva \verde{verde} es $e^{\alpha x}\cos \beta x$; las \naranja{punteadas} son $\pm e^{\alpha x}$. Cambia $\alpha$ y observa la envolvente; cambia $\beta$ y observa la rapidez de la oscilación.`,
      },
    },

    formulas: [
      r`ar^{2} + br + c = 0`,
      r`\Delta > 0:\; y = C_{1}e^{r_{1}x} + C_{2}e^{r_{2}x}`,
      r`\Delta = 0:\; y = \left(C_{1} + C_{2}x\right)e^{rx}`,
      r`\Delta < 0:\; y = e^{\alpha x}\left(C_{1}\cos \beta x + C_{2}\sen \beta x\right)`,
    ],

    mistakes: [
      {
        wrong: r`$y'' - 3y' + 2y = 0 \;\Rightarrow\; y = C_{1}e^{-x} + C_{2}e^{-2x}$`,
        right: r`$y = C_{1}e^{x} + C_{2}e^{2x}$`,
        why: r`La ecuación característica $r^{2} - 3r + 2 = (r - 1)(r - 2) = 0$ tiene raíces $1$ y $2$, no $-1$ y $-2$. La exponencial lleva el mismo signo que la raíz.`,
      },
      {
        wrong: r`$y'' - 4y' + 4y = 0 \;\Rightarrow\; y = C_{1}e^{2x} + C_{2}e^{2x}$`,
        right: r`$y = \left(C_{1} + C_{2}x\right)e^{2x}$`,
        why: r`Con una raíz repetida solo hay una exponencial, y $C_{1}e^{2x} + C_{2}e^{2x}$ equivale a una sola constante. Falta la segunda solución independiente $xe^{2x}$.`,
      },
      {
        wrong: r`$y'' + 2y' + 5y = 0 \;\Rightarrow\; y = C_{1}\cos 2x + C_{2}\sen 2x$`,
        right: r`$y = e^{-x}\left(C_{1}\cos 2x + C_{2}\sen 2x\right)$`,
        why: r`Las raíces son $-1 \pm 2i$: la parte imaginaria va en el coseno y el seno, pero la parte real $-1$ da el factor $e^{-x}$. Si lo olvidas, la función no cumple la ecuación.`,
      },
    ],

    realWorld: r`Estas ecuaciones describen resortes, péndulos pequeños y circuitos eléctricos: las raíces complejas corresponden a vibraciones que se apagan o se mantienen, y las reales a movimientos que regresan al reposo sin oscilar.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'solucion-general':
        return solucionGeneral(rng, level);
      case 'forma-solucion':
        return formaSolucion(rng, level);
      default:
        return raicesCaracteristica(rng, level);
    }
  },
});
