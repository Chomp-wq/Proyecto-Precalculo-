/** Multiplicadores de Lagrange. */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { ptex, surd } from './_gradiente-extremos';

const VARIANTS = ['lineal', 'producto', 'distancia', 'sistema'] as const;
type Variant = (typeof VARIANTS)[number];

const HINT_SYSTEM = r`Plantea $\nabla f = \lambda \nabla g$ junto con la restricción $g = c$.`;

const sq = (v: string): string => `${v}^{2}`;

/* -------------------------------------------------------------------------- */
/*  f lineal sobre circunferencia o esfera                                     */
/* -------------------------------------------------------------------------- */

const PYTH: [number, number][] = [[3, 4], [4, 3], [6, 8], [8, 6], [5, 12], [12, 5]];

function lineal(rng: Rng, level: Level): Problem {
  const three = level === 3;
  let coefs: number[];
  if (level === 1) {
    const [a, b] = rng.pick(PYTH);
    coefs = [rng.sign() * a, rng.sign() * b];
  } else if (three) {
    coefs = rng.bool(0.5)
      ? rng.shuffle(rng.pick([[1, 2, 2], [2, 3, 6], [4, 4, 7]])).map((c) => rng.sign() * c)
      : [rng.intNZ(-4, 4), rng.intNZ(-4, 4), rng.intNZ(-4, 4)];
  } else coefs = [rng.intNZ(-6, 6), rng.intNZ(-6, 6)];
  const R = rng.int(1, level === 1 ? 5 : 4);
  const vars = ['x', 'y', 'z'].slice(0, coefs.length);
  const n = coefs.reduce((s, c) => s + c * c, 0);
  const max = surd(R, n);
  const min = surd(-R, n);
  const fTex = fmt.terms(coefs.map((c, i): [number, string] => [c, vars[i]]));
  const fEx = ex.terms(coefs.map((c, i): [number, string] => [c, vars[i]]));
  const gTex = vars.map(sq).join(' + ');
  const value = (s: { rational: boolean; value: number; expr: string }) => (s.rational ? ans.num(s.value) : ans.exact(s.expr));
  // Punto donde se alcanza el máximo: (R/√n)·coeficientes.
  const atMax: Record<string, number> = {};
  const atMin: Record<string, number> = {};
  vars.forEach((v, i) => {
    atMax[v] = (R * coefs[i]) / Math.sqrt(n);
    atMin[v] = -atMax[v];
  });
  const point = vars.map((_, i) => r`\frac{${coefs[i]}}{2\lambda}`).join(', ');
  return {
    variant: 'lineal',
    statement: r`Usa multiplicadores de Lagrange para hallar los valores máximo y mínimo de $f(${vars.join(', ')}) = ${fTex}$ sujeta a $${gTex} = ${R * R}$. Escribe valores exactos.`,
    answer: ans.multi([
      ['Valor máximo', value(max)],
      ['Valor mínimo', value(min)],
    ]),
    oracle: [
      { kind: 'value', expr: fEx, at: atMax, part: 0 },
      { kind: 'value', expr: fEx, at: atMin, part: 1 },
    ],
    seconds: level === 1 ? 140 : 200,
    hints: [HINT_SYSTEM, r`Despeja cada variable en términos de $\lambda$ y sustituye en la restricción.`],
    solution: [
      step(
        r`Con $g = ${gTex}$, iguala los gradientes componente por componente.`,
        coefs.map((c, i) => r`${c} = 2\lambda ${vars[i]}`).join(r`, \quad `),
      ),
      step(
        r`Ningún coeficiente es cero, así que $\lambda \neq 0$. Despeja las variables.`,
        r`(${vars.join(', ')}) = \left( ${point} \right)`,
      ),
      step(
        r`Sustituye en la restricción para hallar $\lambda$.`,
        r`\frac{${n}}{4\lambda^{2}} = ${R * R} \;\Longrightarrow\; \lambda = \pm ${surd(Frac.of(1, 2 * R), n).latex}`,
        { prompt: r`¿Cuánto vale la suma de los cuadrados de los coeficientes de $f$?`, answer: ans.num(n) },
      ),
      step(
        r`Evalúa $f$ en los dos puntos. Como la restricción es un conjunto cerrado y acotado, el valor mayor es el máximo y el menor el mínimo.`,
        r`f_{\max} = ${max.latex}, \qquad f_{\min} = ${min.latex}`,
      ),
    ],
    traps: [
      { answer: [min.expr, max.expr], message: r`Intercambiaste el máximo y el mínimo.` },
      // Si R = √n, la suma de cuadrados coincide con el máximo y no hay error que señalar.
      ...(n === R * R
        ? []
        : [{ answer: [String(n), String(-n)], message: r`Esa es la suma de los cuadrados de los coeficientes. Falta sustituir los puntos en $f$.` }]),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Productos                                                                  */
/* -------------------------------------------------------------------------- */

function productoRecta(rng: Rng, cubic: boolean): Problem {
  const a = rng.int(1, 5);
  const b = rng.int(1, 5);
  const m = rng.int(1, cubic ? 3 : 4);
  // xy: máximo en (bm, am); x²y: máximo en (2bm, am).
  const c = (cubic ? 3 : 2) * a * b * m;
  const x0 = (cubic ? 2 : 1) * b * m;
  const y0 = a * m;
  const max = cubic ? x0 * x0 * y0 : x0 * y0;
  const lineT = fmt.terms([[a, 'x'], [b, 'y']]);
  const fTex = cubic ? 'x^{2}y' : 'xy';
  const gradTex = cubic ? r`2xy = ${a === 1 ? '' : a}\lambda, \qquad x^{2} = ${b === 1 ? '' : b}\lambda` : r`y = ${a === 1 ? '' : a}\lambda, \qquad x = ${b === 1 ? '' : b}\lambda`;
  const rel = cubic ? r`${fmt.coef(2 * b, 'y')} = ${fmt.coef(a, 'x')}` : r`${fmt.coef(a, 'x')} = ${fmt.coef(b, 'y')}`;
  return {
    variant: 'producto',
    statement: r`Halla el valor máximo de $f(x, y) = ${fTex}$ sujeta a $${lineT} = ${c}$, con $x > 0$ y $y > 0$.`,
    answer: ans.num(max),
    oracle: { kind: 'value', expr: cubic ? 'x^2*y' : 'x*y', at: { x: x0, y: y0 } },
    seconds: cubic ? 180 : 120,
    hints: [HINT_SYSTEM, r`Elimina $\lambda$ entre las dos primeras ecuaciones para obtener una relación entre $x$ y $y$.`],
    solution: [
      step(r`Iguala $\nabla f = \lambda \nabla g$ con $g = ${lineT}$.`, gradTex),
      step(
        cubic ? r`Elimina $\lambda$. Como $x > 0$, puedes dividir entre $x$.` : r`Elimina $\lambda$ entre las dos ecuaciones.`,
        rel,
      ),
      step(r`Sustituye en la restricción $${lineT} = ${c}$.`, `(x, y) = ${ptex([x0, y0])}`, {
        prompt: r`¿Cuál es el valor de $x$ en el punto óptimo?`,
        answer: ans.num(x0),
      }),
      step(
        r`Evalúa $f$. En los extremos del segmento (con $x$ o $y$ cerca de $0$) la función se acerca a $0$, así que este punto da el máximo.`,
        r`f${ptex([x0, y0])} = ${max}`,
      ),
    ],
    traps: [{ answer: String(x0), message: r`Ese es el valor de $x$. Se pide el valor máximo de $f$.` }].filter(() => x0 !== max),
  };
}

function productoElipse(rng: Rng): Problem {
  const [a, b] = rng.pick([[1, 2], [2, 1], [1, 3], [3, 1], [2, 3], [3, 2], [1, 4], [4, 1], [3, 4], [4, 3], [2, 5], [5, 2], [1, 1], [2, 2], [3, 3]] as [number, number][]);
  const k = rng.int(1, 4) * rng.sign();
  // x²/a² + y²/b² = 1 escrita como b²x² + a²y² = a²b².
  const A = b * b;
  const B = a * a;
  const C = a * a * b * b;
  const max = Frac.of(Math.abs(k) * a * b, 2);
  const gTex = fmt.terms([[A, 'x^{2}'], [B, 'y^{2}']]);
  const fTex = fmt.coef(k, 'xy');
  const xo = a / Math.SQRT2;
  const yo = (b / Math.SQRT2) * Math.sign(k);
  const fEx = ex.coef(k, 'x*y');
  return {
    variant: 'producto',
    statement: r`Halla los valores máximo y mínimo de $f(x, y) = ${fTex}$ sujeta a $${gTex} = ${C}$.`,
    answer: ans.multi([
      ['Valor máximo', ans.frac(max.n, max.d)],
      ['Valor mínimo', ans.frac(-max.n, max.d)],
    ]),
    oracle: [
      { kind: 'value', expr: fEx, at: { x: xo, y: yo }, part: 0 },
      { kind: 'value', expr: fEx, at: { x: xo, y: -yo }, part: 1 },
    ],
    seconds: 200,
    hints: [HINT_SYSTEM, r`Multiplica la primera ecuación por $x$ y la segunda por $y$: los lados izquierdos quedan iguales.`],
    solution: [
      step(
        r`Iguala los gradientes.`,
        r`${fmt.coef(k, 'y')} = ${fmt.coef(2 * A, r`\lambda x`)}, \qquad ${fmt.coef(k, 'x')} = ${fmt.coef(2 * B, r`\lambda y`)}`,
      ),
      step(
        r`Multiplica la primera por $x$ y la segunda por $y$. Como los lados izquierdos coinciden (y $\lambda = 0$ obligaría a $x = y = 0$, que no cumple la restricción), los dos términos de la restricción son iguales.`,
        r`${fmt.coef(A, 'x^{2}')} = ${fmt.coef(B, 'y^{2}')}`,
      ),
      step(
        r`Sustituye en la restricción: cada término vale la mitad de $${C}$.`,
        r`x^{2} = ${Frac.of(B, 2).toLatex()}, \qquad y^{2} = ${Frac.of(A, 2).toLatex()}`,
        { prompt: r`¿Cuánto vale $x^{2}$ en los puntos críticos?`, answer: ans.frac(Frac.of(B, 2).n, Frac.of(B, 2).d) },
      ),
      step(
        r`El producto $xy$ puede ser positivo o negativo según los signos: eso da el máximo y el mínimo.`,
        r`f_{\max} = ${max.toLatex()}, \qquad f_{\min} = ${max.neg().toLatex()}`,
      ),
    ],
    traps: [{ answer: [max.neg().toExpr(), max.toExpr()], message: r`Intercambiaste el máximo y el mínimo.` }],
  };
}

const producto = (rng: Rng, level: Level): Problem =>
  level === 2 && rng.bool(0.6) ? productoElipse(rng) : productoRecta(rng, level === 3);

/* -------------------------------------------------------------------------- */
/*  Mínimo de una suma de cuadrados sobre una recta o un plano                 */
/* -------------------------------------------------------------------------- */

function distancia(rng: Rng, level: Level): Problem {
  const three = level === 3;
  const n = three ? 3 : 2;
  const vars = ['x', 'y', 'z'].slice(0, n);
  // Pesos p_i de f = Σ p_i x_i².
  const w = level === 2 ? rng.pick([[1, 2], [2, 1], [1, 3], [3, 1], [2, 3], [3, 2], [1, 4], [4, 1]]) : vars.map(() => 1);
  const coefs = vars.map(() => (level === 1 ? rng.int(1, 4) : rng.intNZ(-4, 4)));
  const L = w.reduce((a, b) => a * b, 1);
  const m = rng.int(1, level === 2 ? 2 : 3) * (level === 1 ? 1 : rng.sign());
  // Punto óptimo x_i = a_i·m·L/p_i, así λ/2 = m·L es entero.
  const pt = coefs.map((a, i) => (a * m * L) / w[i]);
  const c = coefs.reduce((s, a, i) => s + a * pt[i], 0);
  const min = pt.reduce((s, x, i) => s + w[i] * x * x, 0);
  const fTex = fmt.terms(vars.map((v, i): [number, string] => [w[i], sq(v)]));
  const fEx = ex.terms(vars.map((v, i): [number, string] => [w[i], `${v}^2`]));
  const gTex = fmt.terms(coefs.map((a, i): [number, string] => [a, vars[i]]));
  const at: Record<string, number> = {};
  vars.forEach((v, i) => (at[v] = pt[i]));
  const mult = m * L;
  return {
    variant: 'distancia',
    statement: r`Halla el punto que minimiza $f(${vars.join(', ')}) = ${fTex}$ sujeta a $${gTex} = ${c}$ y el valor mínimo de $f$.`,
    answer: ans.multi([
      ['Punto', ans.tuple(pt)],
      ['Valor mínimo', ans.num(min)],
    ]),
    oracle: { kind: 'value', expr: fEx, at, part: 1 },
    seconds: level === 1 ? 130 : 180,
    hints: [HINT_SYSTEM, r`Despeja cada variable en términos de $\lambda$ y sustituye en la restricción.`],
    solution: [
      step(
        r`Iguala $\nabla f = \lambda \nabla g$, con $g = ${gTex}$.`,
        vars.map((v, i) => r`${2 * w[i]}${v} = ${fmt.coef(coefs[i], r`\lambda`)}`).join(r`, \quad `),
      ),
      step(
        r`Despeja cada variable en términos de $\lambda$.`,
        vars.map((v, i) => r`${v} = ${fmt.coef(Frac.of(coefs[i], 2 * w[i]), r`\lambda`)}`).join(r`, \quad `),
      ),
      step(r`Sustituye en la restricción y resuelve para $\lambda$.`, r`\lambda = ${2 * mult}`, {
        prompt: r`¿Cuánto vale $\lambda$?`,
        answer: ans.num(2 * mult),
      }),
      step(
        r`Calcula el punto y evalúa $f$. Lejos de este punto $f$ crece sin límite, así que es el mínimo.`,
        r`(${vars.join(', ')}) = ${ptex(pt)}, \qquad f = ${min}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Reconocer el sistema correcto                                              */
/* -------------------------------------------------------------------------- */

function sistema(rng: Rng, level: Level): Problem {
  const k = rng.int(2, 7);
  const a = rng.int(1, level === 1 ? 1 : 4);
  let b = rng.int(1, level === 1 ? 1 : 5);
  if (level > 1 && a === b) b = a + 1;
  const c = rng.int(4, 40);
  const prod = level > 1 && rng.bool(0.5);
  const cubic = level === 3;
  // f, g y sus parciales.
  const f = cubic ? fmt.terms([[1, 'x^{2}y'], [k, 'y']]) : prod ? fmt.coef(k, 'xy') : fmt.terms([[k, 'x'], [1, 'y^{2}']]);
  const fx = cubic ? '2xy' : prod ? fmt.coef(k, 'y') : `${k}`;
  const fy = cubic ? fmt.terms([[1, 'x^{2}'], [k, '']]) : prod ? fmt.coef(k, 'x') : '2y';
  const g = fmt.terms([[a, 'x^{2}'], [b, 'y^{2}']]);
  const gx = fmt.coef(2 * a, 'x');
  const gy = fmt.coef(2 * b, 'y');
  const sys = (e1: string, e2: string, e3?: string): string => `$${e1}, \\quad ${e2}${e3 ? `, \\quad ${e3}` : ''}$`;
  const lam = (s: string): string => r`\lambda \cdot ${s}`;
  const correct = sys(`${fx} = ${lam(gx)}`, `${fy} = ${lam(gy)}`, `${g} = ${c}`);
  return {
    variant: 'sistema',
    statement: r`Se quiere optimizar $f(x, y) = ${f}$ sujeta a $${g} = ${c}$. ¿Qué sistema hay que resolver?`,
    answer: ans.choice(
      [
        correct,
        sys(`${fx} = ${lam(gx)}`, `${fy} = ${lam(gy)}`),
        sys(`${fx} = ${lam(gy)}`, `${fy} = ${lam(gx)}`, `${g} = ${c}`),
        sys(`${fx} = 0`, `${fy} = 0`, `${g} = ${c}`),
      ],
      0,
    ),
    seconds: 60,
    hints: [r`Los gradientes deben ser paralelos, componente por componente, y el punto debe cumplir la restricción.`],
    solution: [
      step(r`Calcula el gradiente de la función objetivo.`, r`\nabla f = \left\langle ${fx}, ${fy} \right\rangle`),
      step(r`Escribe la restricción como $g(x, y) = ${c}$ y calcula su gradiente.`, r`\nabla g = \left\langle ${gx}, ${gy} \right\rangle`),
      step(
        r`Se necesita $\nabla f = \lambda \nabla g$ y además la restricción: tres ecuaciones para $x$, $y$ y $\lambda$.`,
        r`${fx} = ${lam(gx)}, \; ${fy} = ${lam(gy)}, \; ${g} = ${c}`,
        { prompt: r`Si $g(x, y) = ${g}$, ¿cuál es la parcial de $g$ respecto a $x$?`, answer: ans.expr(ex.coef(2 * a, 'x'), { vars: ['x'] }) },
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'gradiente-extremos/lagrange',

  lesson: {
    intro: r`Muchas veces no se busca el mejor valor en cualquier parte, sino **bajo una condición**: sobre un círculo, una recta o una superficie. El método de los **multiplicadores de Lagrange** aprovecha que, en el punto óptimo, el gradiente de la función y el de la condición quedan **paralelos**.`,

    visual: {
      text: r`Quieres la mayor y la menor $f(x, y) = x + y$ sobre la circunferencia \azul{azul} $\azul{g = x^{2} + y^{2} = 8}$. Las rectas \verde{verdes} son curvas de nivel de $f$.

Una recta de nivel que **cruza** la circunferencia no es óptima: moviéndote sobre el círculo puedes pasar a un nivel más alto. En el máximo la recta solo **toca** al círculo, en el punto \rojo{rojo} $(2, 2)$. Ahí las dos curvas son tangentes y sus gradientes son paralelos:

$$\rojo{\nabla f} = \lambda \, \azul{\nabla g}$$`,
      figures: [
        {
          figure: graph({
            x: [-5, 5],
            y: [-4.5, 4.5],
            equalAspect: true,
            implicit: [{ expr: 'x^2 + y^2 - 8', color: 'azul' }],
            contours: { expr: 'x + y', levels: [-4, -2, 0, 2, 4], color: 'verde' },
            segments: [{ from: [2, 2], to: [3, 3], color: 'rojo', arrow: true, label: r`\nabla f` }],
            points: [
              { x: 2, y: 2, color: 'rojo', label: r`4` },
              { x: -2, y: -2, color: 'rojo', label: r`-4` },
            ],
            alt: 'Circunferencia azul y rectas verdes paralelas de nivel. Las rectas extremas tocan la circunferencia en dos puntos rojos con valores cuatro y menos cuatro.',
          }),
          caption: r`En los óptimos, la recta de nivel es **tangente** a la restricción.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que caminas por un sendero marcado en una montaña y quieres saber cuál es el punto más alto por el que pasa. No puedes salirte del sendero. ' +
        'Mientras el sendero cruce las curvas de nivel, todavía estás subiendo o bajando. En el punto más alto, el sendero apenas toca una curva de nivel y va en su misma dirección. ' +
        'Eso significa que los dos gradientes, el de la altura y el de la condición, apuntan sobre la misma línea: uno es un múltiplo del otro. Ese múltiplo se llama lambda. ' +
        'El método es así. Escribe que el gradiente de la función es igual a lambda por el gradiente de la restricción. Agrega la restricción misma. ' +
        'Resuelve el sistema y, al final, evalúa la función en cada solución. El valor más grande y el más pequeño son los que buscas.',
      mnemonic: 'Gradientes paralelos y sin salirte del camino.',
      selfTalk: '¿Por qué en el punto óptimo la curva de nivel tiene que ser tangente a la restricción?',
    },

    reading: {
      text: r`**Método.** Para hallar los extremos de $f(x, y)$ sujeta a $g(x, y) = k$, suponiendo que existen y que $\nabla g \neq \mathbf 0$ sobre la restricción:

**Procedimiento.**

1. Plantea el sistema $\nabla f = \lambda \nabla g$, $g = k$. Es decir, $f_x = \lambda g_x$, $f_y = \lambda g_y$ y $g(x, y) = k$.
2. Resuélvelo. Suele convenir despejar o eliminar $\lambda$.
3. Evalúa $f$ en todas las soluciones y compara.

**Notas.**

- Con tres variables se agrega la ecuación $f_z = \lambda g_z$.
- Si la restricción es cerrada y acotada (círculo, elipse, esfera) y $f$ es continua, el máximo y el mínimo existen.
- En una restricción no acotada (recta, plano) puede haber solo mínimo, solo máximo o ninguno: hay que justificarlo.
- Al dividir entre una variable, revisa aparte el caso en que vale cero.
- $\lambda$ es un auxiliar: la respuesta son los puntos y los valores de $f$.`,
      terms: [
        { term: 'Restricción', def: r`Condición $g = k$ que deben cumplir los puntos permitidos.` },
        { term: 'Multiplicador de Lagrange', def: r`Número $\lambda$ tal que $\nabla f = \lambda \nabla g$ en el punto óptimo.` },
      ],
    },

    kinesthetic: {
      activity: r`Sube y baja la recta de nivel $x + y = k$ con el deslizador y busca el valor **más grande** de $k$ para el que todavía toca la circunferencia $x^{2} + y^{2} = 8$. **Predice** antes en qué punto ocurrirá. Luego encuentra el valor más pequeño. Al terminar, resuelve $\langle 1, 1 \rangle = \lambda \langle 2x, 2y \rangle$ y comprueba que obtienes los mismos puntos.`,
      explore: {
        params: [{ name: 'k', min: -5, max: 5, step: 0.5, value: 1 }],
        graph: graph({
          x: [-5.5, 5.5],
          y: [-5.5, 5.5],
          equalAspect: true,
          implicit: [{ expr: 'x^2 + y^2 - 8', color: 'azul' }],
          fns: [{ expr: 'k - x', color: 'verde' }],
          alt: 'Circunferencia azul y una recta verde de pendiente menos uno que sube o baja según el valor de k.',
        }),
        readouts: [{ label: r`Distancia del origen a la recta`, expr: 'abs(k)/sqrt(2)', decimals: 3 }],
        prompt: r`La recta \verde{verde} toca el círculo mientras esa distancia no pase de $\sqrt{8} \approx 2.828$.`,
      },
    },

    formulas: [r`\nabla f = \lambda \nabla g, \qquad g = k`],

    mistakes: [
      {
        wrong: r`Resolver solo $\nabla f = \lambda \nabla g$`,
        right: r`Agregar la ecuación $g = k$`,
        why: r`Sin la restricción sobran incógnitas y los puntos no tienen por qué estar sobre la curva permitida.`,
      },
      {
        wrong: r`De $y = 2\lambda x y$ concluir $1 = 2\lambda x$`,
        right: r`$y = 0$ o $1 = 2\lambda x$`,
        why: r`Al dividir entre $y$ se pierde el caso $y = 0$, que puede dar un extremo.`,
      },
      {
        wrong: r`El máximo es $\lambda$`,
        right: r`El máximo es el valor de $f$ en el punto óptimo`,
        why: r`$\lambda$ solo sirve para plantear el sistema; la respuesta se obtiene al evaluar $f$.`,
      },
    ],

    realWorld: r`Sirve para sacar el mayor provecho de un presupuesto fijo o para diseñar el envase de menor material con un volumen dado.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'lineal':
        return lineal(rng, level);
      case 'producto':
        return producto(rng, level);
      case 'distancia':
        return distancia(rng, level);
      default:
        return sistema(rng, level);
    }
  },
});
