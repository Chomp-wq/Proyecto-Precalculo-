/**
 * Área entre curvas integrando respecto a x: regiones limitadas por dos curvas
 * (que se cortan) o por dos curvas y dos rectas verticales.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  AREA_UNIT, bodyTex, bracketTex, defInt, factoredTex, fnOf, intTex, yWindow,
} from './_aplicaciones-integral-a';

const VARIANTS = ['parabola-recta', 'dos-parabolas', 'entre-verticales', 'plantear'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Generación de pares de curvas que se cortan en x = p y x = q               */
/* -------------------------------------------------------------------------- */

interface Pair {
  p: number;
  q: number;
  kk: number;
  upper: Poly;
  lower: Poly;
  /** upper − lower = −kk (x − p)(x − q) ≥ 0 en [p, q]. */
  D: Poly;
}

/**
 * Diseño de atrás hacia adelante: las curvas se cortan en x = p y x = q, y la de arriba menos la
 * de abajo es kk (x − p)(q − x). Con `quad` ambas son parábolas; si no, una es una recta.
 */
function chord(rng: Rng, level: Level, quad: boolean): Pair {
  for (let i = 0; i < 400; i++) {
    const kk = level === 1 ? 1 : level === 2 ? rng.pick([1, 1, 2]) : rng.pick([1, 2, 3]);
    const d = level === 1 ? rng.int(2, 4) : level === 2 ? rng.int(2, 5) : rng.int(3, 6);
    const p = rng.int(-d, 0);
    const q = p + d;
    const D = Poly.fromRoots([p, q], -kk);
    const m = level === 1 ? rng.pick([0, 1, -1, 2]) : rng.int(-3, 3);
    const b = rng.int(-3, 4);
    let base: Poly;
    if (quad) {
      const s = rng.pick([-3, -2, -1, 1, 2, 3].filter((v) => Math.abs(v) !== kk));
      base = Poly.of(s, m, b);
    } else {
      base = Poly.of(m, b);
      if (base.isZero()) continue;
    }
    const flip = rng.bool();
    const upper = flip ? base : base.add(D);
    const lower = flip ? base.sub(D) : base;
    const [lo, hi] = yWindow([fnOf(upper), fnOf(lower)], p - 1, q + 1);
    if (hi - lo > 40) continue;
    return { p, q, kk, upper, lower, D };
  }
  const D = Poly.fromRoots([-1, 2], -1);
  return { p: -1, q: 2, kk: 1, upper: Poly.of(-1, 2, 3), lower: Poly.of(1, 1), D };
}

/** Figura de dos curvas con la región entre ellas (sin revelar el valor del área). */
function regionFigure(c1: Poly, c2: Poly, pair: Pair, alt: string, labels = false) {
  const { p, q, upper, lower } = pair;
  const [lo, hi] = yWindow([fnOf(upper), fnOf(lower)], p - 1, q + 1);
  return graph({
    x: [p - 1, q + 1],
    y: [lo, hi],
    fns: [
      { expr: c1.toExpr(), color: 'azul', label: labels ? 'f' : undefined },
      { expr: c2.toExpr(), color: 'naranja', label: labels ? 'g' : undefined },
    ],
    areas: [{ expr: upper.toExpr(), expr2: lower.toExpr(), from: p, to: q, color: 'verde' }],
    points: [
      { x: p, y: upper.eval(p).toNumber(), color: 'rojo', label: labels ? fmt.point(p, upper.eval(p)) : undefined },
      { x: q, y: upper.eval(q).toNumber(), color: 'rojo', label: labels ? fmt.point(q, upper.eval(q)) : undefined },
    ],
    alt,
  });
}

/* -------------------------------------------------------------------------- */
/*  Variantes 1 y 2: curvas que se cortan (parábola-recta, dos parábolas)      */
/* -------------------------------------------------------------------------- */

function intersecciones(rng: Rng, level: Level, quad: boolean): Problem {
  const pair = chord(rng, level, quad);
  const { p, q, upper, lower, D } = pair;
  const upperIsFirst = rng.bool();
  // Curvas en el orden en que se mencionan en el enunciado.
  const c1 = upperIsFirst ? upper : lower;
  const c2 = upperIsFirst ? lower : upper;
  const parab = (c: Poly) => c.degree === 2;
  const name = (c: Poly) => (quad ? 'la parábola' : parab(c) ? 'la parábola' : 'la recta');
  const A = defInt(D, p, q);
  const t = p + 1; // valor de prueba entre los límites (q - p ≥ 2)
  const ut = upper.eval(t);
  const lt = lower.eval(t);
  const F = D.integ();
  const Fq = F.eval(q);
  const Fp = F.eval(p);
  const E = c1.sub(c2); // c1 − c2 = ± D
  const Ex = E.lead.toNumber();

  const statement = quad
    ? r`Calcula el área de la región limitada por las parábolas $y = ${c1.toLatex()}$ y $y = ${c2.toLatex()}$. Escribe la respuesta como entero o fracción simplificada.`
    : r`Calcula el área de la región limitada por la parábola $y = ${(parab(c1) ? c1 : c2).toLatex()}$ y la recta $y = ${(parab(c1) ? c2 : c1).toLatex()}$. Escribe la respuesta como entero o fracción simplificada.`;

  const altNames = quad ? ['una parábola', 'otra parábola'] : [parab(c1) ? 'una parábola' : 'una recta', parab(c2) ? 'una parábola' : 'una recta'];
  const figure = regionFigure(
    c1,
    c2,
    pair,
    `Se muestran ${altNames[0]} azul y ${altNames[1]} naranja que se cortan en dos puntos rojos. La región encerrada entre ellas está sombreada en verde.`,
  );

  return {
    variant: quad ? 'dos-parabolas' : 'parabola-recta',
    statement,
    figure,
    answer: ans.frac(A.n, A.d, { unit: AREA_UNIT }),
    oracle: { kind: 'integral', f: `(${upper.toExpr()}) - (${lower.toExpr()})`, a: p, b: q },
    seconds: level === 1 ? 120 : level === 2 ? 150 : 200,
    hints: [
      r`Los límites de integración son los valores de $x$ donde las curvas se cortan: iguala las dos funciones, pasa todo a un lado y factoriza.`,
      r`El área es $\int_a^b (\text{curva de arriba} - \text{curva de abajo})\,\dd x$. Para saber cuál queda arriba, evalúa ambas en un valor entre los límites.`,
    ],
    traps: [
      {
        answer: ex.frac(-A.n, A.d),
        message: r`El área no puede ser negativa. Restaste la curva de arriba a la de abajo (o evaluaste $F(a) - F(b)$): usa «arriba menos abajo».`,
      },
    ],
    solution: [
      step(
        r`Para saber dónde se cortan las curvas, iguala sus funciones.`,
        r`${c1.toLatex()} = ${c2.toLatex()}`,
      ),
      step(
        r`Pasa todo a un lado y factoriza. Las soluciones son los límites de integración.`,
        r`${c1.toLatex()} - \left( ${c2.toLatex()} \right) = ${E.toLatex()} = ${factoredTex(Ex, [p, q])} = 0`,
        { prompt: r`¿En qué valores de $x$ se cortan las curvas?`, answer: ans.set([p, q], { label: 'x' }) },
      ),
      step(
        r`Elige un valor entre los límites, por ejemplo $x = ${t}$, y evalúa ambas curvas para ver cuál queda arriba.`,
        quad
          ? r`y = ${c1.toLatex()}: \; ${fmt.num(c1.eval(t))} \qquad y = ${c2.toLatex()}: \; ${fmt.num(c2.eval(t))}`
          : r`\text{parábola: } ${fmt.num((parab(c1) ? c1 : c2).eval(t))} \qquad \text{recta: } ${fmt.num((parab(c1) ? c2 : c1).eval(t))}`,
      ),
      step(
        r`Queda arriba ${quad ? r`la curva $y = ${upper.toLatex()}$` : name(upper)} (${fmt.num(ut)} frente a ${fmt.num(lt)}). El área es la integral de «arriba menos abajo», de $x = ${p}$ a $x = ${q}$. Resta con cuidado: el signo menos afecta a todos los términos de la curva de abajo.`,
        r`A = ${intTex(r`\left[ \left( ${upper.toLatex()} \right) - \left( ${lower.toLatex()} \right) \right]`, p, q)} = ${intTex(bodyTex(D), p, q)}`,
        { prompt: r`Simplifica el integrando: (curva de arriba) − (curva de abajo).`, answer: ans.expr(D.toExpr(), { form: 'expanded' }) },
      ),
      step(
        r`Calcula una antiderivada del integrando, término por término.`,
        r`A = ${bracketTex(F.toLatex(), p, q)}`,
      ),
      step(
        r`Evalúa en el límite superior y resta el valor en el inferior (teorema fundamental del cálculo).`,
        r`A = ${fmt.num(Fq)} - ${fmt.paren(Fp)} = ${fmt.num(A)}`,
      ),
      step(r`El área de la región es $${fmt.num(A)}$ unidades cuadradas.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: entre dos curvas y dos rectas verticales                       */
/* -------------------------------------------------------------------------- */

function entreVerticales(rng: Rng, level: Level): Problem {
  if (level === 3 && rng.bool(0.5)) return conExponencial(rng);

  for (let i = 0; i < 300; i++) {
    let a: number;
    let b: number;
    let W: Poly;
    let D: Poly;
    let reason: string;
    if (level === 1) {
      a = rng.int(0, 1);
      b = a + rng.int(1, 3);
      const c = rng.int(1, 3);
      W = Poly.of(rng.pick([0, 1, 2]), rng.int(-1, 3));
      D = Poly.of(1, 0, c);
      reason = r`$x^{2} + ${c} \ge ${c} > 0$ para todo $x$`;
    } else if (level === 2) {
      a = rng.int(-2, 1);
      b = a + rng.int(2, 4);
      const t = rng.int(a, b);
      const k = rng.pick([1, 2]);
      const c = rng.int(1, 3);
      W = Poly.of(rng.intNZ(-2, 2), rng.int(-2, 3));
      D = Poly.of(k).mul(Poly.of(1, -t).pow(2)).add(c);
      reason = r`$${k === 1 ? '' : k}${t === 0 ? 'x^{2}' : `(x ${fmt.signed(-t)})^{2}`} + ${c} \ge ${c} > 0$ para todo $x$`;
    } else {
      a = rng.int(0, 1);
      b = rng.int(2, 3);
      const k = rng.pick([1, 2]);
      const c = rng.int(1, 3);
      const s = rng.pick([-2, -1, 1, 2]);
      W = Poly.of(s, rng.int(-2, 2), rng.int(-2, 2));
      D = Poly.of(k, 0, 0, c);
      reason = r`$${k === 1 ? '' : k}x^{3} + ${c} > 0$ cuando $x \ge 0$, y aquí $x$ va de ${a} a ${b}`;
    }
    if (W.isZero()) continue;
    const U = W.add(D);
    const [lo, hi] = yWindow([fnOf(U), fnOf(W)], a - 1, b + 1);
    if (hi - lo > 40) continue;
    const A = defInt(D, a, b);
    const F = D.integ();
    const Fa = F.eval(a);
    const Fb = F.eval(b);
    const m = Frac.of(a + b, 2);
    const swap = rng.bool();
    const c1 = swap ? W : U;
    const c2 = swap ? U : W;

    return {
      variant: 'entre-verticales',
      statement: r`Calcula el área de la región limitada por $y = ${c1.toLatex()}$, $y = ${c2.toLatex()}$, $x = ${a}$ y $x = ${b}$. Escribe la respuesta como entero o fracción simplificada.`,
      figure: graph({
        x: [a - 1, b + 1],
        y: [lo, hi],
        fns: [
          { expr: c1.toExpr(), color: 'azul' },
          { expr: c2.toExpr(), color: 'naranja' },
        ],
        areas: [{ expr: U.toExpr(), expr2: W.toExpr(), from: a, to: b, color: 'verde' }],
        vlines: [
          { at: a, color: 'gris', dashed: true },
          { at: b, color: 'gris', dashed: true },
        ],
        alt: `Dos curvas, una azul y otra naranja, limitadas a los lados por dos rectas verticales punteadas en x igual a ${a} y x igual a ${b}. La región entre las curvas está sombreada en verde.`,
      }),
      answer: ans.frac(A.n, A.d, { unit: AREA_UNIT }),
      oracle: { kind: 'integral', f: `(${U.toExpr()}) - (${W.toExpr()})`, a, b },
      seconds: level === 1 ? 100 : level === 2 ? 140 : 180,
      hints: [
        r`Aquí los límites ya vienen dados: son las rectas $x = ${a}$ y $x = ${b}$. Solo falta saber qué curva queda arriba.`,
        r`Resta «arriba menos abajo», simplifica el integrando y aplica el teorema fundamental del cálculo.`,
      ],
      traps: [
        {
          answer: ex.frac(-A.n, A.d),
          message: r`El área no puede ser negativa: restaste la curva de abajo menos la de arriba. Usa «arriba menos abajo».`,
        },
      ],
      solution: [
        step(
          r`Los límites de integración son los de las rectas verticales: $x = ${a}$ y $x = ${b}$. Para saber cuál curva queda arriba, evalúa en un valor intermedio, por ejemplo $x = ${fmt.num(m)}$.`,
          r`y = ${U.toLatex()}: \; ${fmt.num(U.eval(m))} \qquad y = ${W.toLatex()}: \; ${fmt.num(W.eval(m))}`,
        ),
        step(
          r`Para estar seguro de que no se cruzan en $[${a}, ${b}]$, mira el signo de la diferencia: ${reason}. Así que $y = ${U.toLatex()}$ queda arriba en todo el intervalo. Plantea la integral de «arriba menos abajo» y simplifica el integrando.`,
          r`A = ${intTex(r`\left[ \left( ${U.toLatex()} \right) - \left( ${W.toLatex()} \right) \right]`, a, b)} = ${intTex(bodyTex(D), a, b)}`,
          { prompt: r`Simplifica el integrando: (curva de arriba) − (curva de abajo).`, answer: ans.expr(D.toExpr(), { form: 'expanded' }) },
        ),
        step(r`Busca una antiderivada del integrando, término por término.`, r`A = ${bracketTex(F.toLatex(), a, b)}`),
        step(
          r`Evalúa en el límite superior y resta el valor en el inferior.`,
          r`A = ${fmt.num(Fb)} - ${fmt.paren(Fa)} = ${fmt.num(A)}`,
        ),
        step(r`El área de la región es $${fmt.num(A)}$ unidades cuadradas.`),
      ],
    };
  }
  throw new Error('entreVerticales: no se pudo generar');
}

/** Nivel 3: la exponencial arriba de una recta, entre x = 0 y x = b. Respuesta exacta con e. */
function conExponencial(rng: Rng): Problem {
  const m = rng.pick([1, 2]);
  const h = rng.pick([-1, 0]);
  const b = rng.int(1, 3);
  const line = Poly.of(m, h);
  const lineTex = line.toLatex();
  const integrandTex = fmt.terms([[1, 'e^{x}'], [-m, 'x'], [-h, '']]);
  const Ftex = fmt.terms([[1, 'e^{x}'], [Frac.of(-m, 2), 'x^{2}'], [-h, 'x']]);
  // F(b) − F(0) = e^b − (1 + m b²/2 + h b)
  const C = Frac.of(2 + m * b * b + 2 * h * b, 2);
  const eb = b === 1 ? 'e' : `e^{${b}}`;
  const exact = `${b === 1 ? 'e' : `e^${b}`} - ${ex.frac(C.n, C.d)}`;
  const value = Math.exp(b) - C.toNumber();
  const [lo, hi] = yWindow([(x) => Math.exp(x), fnOf(line)], -1, b + 1);

  return {
    variant: 'entre-verticales',
    statement: r`Calcula el área de la región limitada por $y = e^{x}$, $y = ${lineTex}$, $x = 0$ y $x = ${b}$. Escribe el valor exacto, en términos de $e$.`,
    figure: graph({
      x: [-1, b + 1],
      y: [lo, hi],
      fns: [
        { expr: 'e^x', color: 'azul' },
        { expr: line.toExpr(), color: 'naranja' },
      ],
      areas: [{ expr: 'e^x', expr2: line.toExpr(), from: 0, to: b, color: 'verde' }],
      vlines: [
        { at: 0, color: 'gris', dashed: true },
        { at: b, color: 'gris', dashed: true },
      ],
      alt: `La curva exponencial azul queda por encima de una recta naranja. Entre las rectas verticales punteadas en x igual a cero y x igual a ${b} la región está sombreada en verde.`,
    }),
    answer: ans.exact(exact, { unit: AREA_UNIT }),
    oracle: { kind: 'integral', f: `e^x - (${line.toExpr()})`, a: 0, b },
    seconds: 150,
    calc: true,
    hints: [
      r`Los límites son $x = 0$ y $x = ${b}$. La exponencial queda arriba de la recta en todo ese intervalo.`,
      r`Una antiderivada de $e^{x}$ es la propia $e^{x}$. Deja el resultado con $e$, sin convertirlo a decimal.`,
    ],
    solution: [
      step(
        r`Los límites son los de las rectas verticales. Compara las curvas en los extremos del intervalo: la exponencial queda arriba de la recta y no la cruza en $[0, ${b}]$.`,
        r`x = 0: \; e^{0} = 1 > ${fmt.num(h)} \qquad x = ${b}: \; ${eb} \approx ${fmt.dec(Math.exp(b), 2)} > ${fmt.num(m * b + h)}`,
      ),
      step(
        r`Plantea «arriba menos abajo» y simplifica el integrando.`,
        r`A = ${intTex(r`\left( e^{x} - \left( ${lineTex} \right) \right)`, 0, b)} = ${intTex(r`\left( ${integrandTex} \right)`, 0, b)}`,
        { prompt: r`¿Cuál es el integrando simplificado? (escribe $e^x$ como e^x)`, answer: ans.expr(ex.terms([[1, 'e^x'], [-m, 'x'], [-h, '']]), { form: 'expanded' }) },
      ),
      step(
        r`Antiderivada, término por término: $\int e^{x}\,\dd x = e^{x}$ y $\int x\,\dd x = \frac{x^{2}}{2}$.`,
        r`A = ${bracketTex(Ftex, 0, b)}`,
      ),
      step(
        r`Evalúa en los límites. Recuerda que $e^{0} = 1$.`,
        r`A = \left( ${fmt.terms([[1, eb], [Frac.of(-(m * b * b + 2 * h * b), 2), '']])} \right) - \left( e^{0} \right) = ${fmt.terms([[1, eb], [C.neg(), '']])}`,
      ),
      step(r`El área exacta es $${fmt.terms([[1, eb], [C.neg(), '']])} \approx ${fmt.dec(value, 3)}$ unidades cuadradas.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: plantear la integral (reconocer)                               */
/* -------------------------------------------------------------------------- */

function plantear(rng: Rng, level: Level): Problem {
  const pair = chord(rng, level, rng.bool(0.4));
  const { p, q, upper, lower } = pair;
  const fTop = rng.bool();
  const f = fTop ? upper : lower;
  const g = fTop ? lower : upper;
  const top = fTop ? 'f' : 'g';
  const bot = fTop ? 'g' : 'f';
  const yp = upper.eval(p).toNumber();
  const yq = upper.eval(q).toNumber();
  let wl = Math.min(yp, yq);
  let wh = Math.max(yp, yq);
  if ((wl === p && wh === q) || wl === wh) {
    wl = p - 1;
    wh = q + 1;
  }
  const opt = (body: string, a: number, b: number) => r`$\displaystyle ${intTex(body, a, b)}$`;
  const diffTex = (u: string, v: string) => r`\big( ${u}(x) - ${v}(x) \big)`;
  const correct = opt(diffTex(top, bot), p, q);
  const options = [
    correct,
    opt(diffTex(bot, top), p, q),
    opt(diffTex(top, bot), wl, wh),
    opt(`${top}(x)`, p, q),
  ];
  const t = p + 1;

  return {
    variant: 'plantear',
    statement: r`La región sombreada está limitada por $f(x) = ${f.toLatex()}$ (curva azul) y $g(x) = ${g.toLatex()}$ (curva naranja), que se cortan en los puntos marcados. ¿Cuál integral da su área?`,
    figure: regionFigure(
      f,
      g,
      pair,
      `La curva azul f y la curva naranja g se cortan en dos puntos rojos con sus coordenadas indicadas. La región entre ellas está sombreada en verde. La curva ${fTop ? 'azul f' : 'naranja g'} queda arriba.`,
      true,
    ),
    answer: ans.choice(options, 0),
    seconds: 60,
    hints: [
      r`Los límites de integración son las coordenadas $x$ de los puntos rojos, no las coordenadas $y$.`,
      r`El integrando es «curva de arriba menos curva de abajo»: mira la figura para ver cuál queda arriba.`,
    ],
    solution: [
      step(
        r`Cada rebanada vertical va desde la curva de abajo hasta la de arriba, y las rebanadas empiezan y terminan en los puntos de corte. Los límites son sus coordenadas $x$.`,
        r`x = ${p} \quad \text{y} \quad x = ${q}`,
        { prompt: r`¿Cuál es el límite superior de integración (la coordenada $x$ del punto de la derecha)?`, answer: ans.num(q) },
      ),
      step(
        r`Para ver cuál curva queda arriba, evalúa en un valor entre los límites, por ejemplo $x = ${t}$: la curva ${fTop ? 'azul' : 'naranja'} (${top}) vale $${fmt.num(upper.eval(t))}$ y la otra vale $${fmt.num(lower.eval(t))}$. Arriba está $${top}$.`,
        r`${top}(${t}) = ${fmt.num(upper.eval(t))} > ${fmt.num(lower.eval(t))} = ${bot}(${t})`,
      ),
      step(
        r`El área es la integral de «arriba menos abajo». Las otras opciones restan al revés (daría un área negativa), usan como límites las coordenadas $y$ de los puntos o integran solo una de las curvas.`,
        r`A = ${intTex(diffTex(top, bot), p, q)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'aplicaciones-integral/area-entre-curvas',

  lesson: {
    intro: r`El área de la región encerrada entre dos curvas se calcula cortándola en rebanadas verticales muy delgadas. La altura de cada rebanada es la distancia entre la curva de arriba y la de abajo, y la integral suma todas. Así, el área es $\int_a^b \big( f(x) - g(x) \big)\,\dd x$, donde $f$ es la curva superior y $g$ la inferior.`,

    visual: {
      text: r`En la primera figura, la región \verde{verde} queda entre la curva \azul{azul} $f(x) = 4 - x^2$ (arriba) y la recta \naranja{naranja} $g(x) = x + 2$ (abajo). El segmento \rojo{rojo} es una rebanada: su altura es $\azul{f(x)} - \naranja{g(x)}$. Los puntos rojos marcan dónde se cortan las curvas y fijan los límites $x = -2$ y $x = 1$.

$$A = \int_{-2}^{1} \Big( \azul{4 - x^2} - \big( \naranja{x + 2} \big) \Big)\,\dd x$$

La tabla de abajo mide la altura de la rebanada en varios valores de $x$: vale cero en los cruces y es positiva entre ellos, porque ahí $f$ queda arriba.`,
      figures: [
        {
          figure: graph({
            x: [-3, 2],
            y: [-1, 5],
            fns: [
              { expr: '4 - x^2', color: 'azul', label: r`f` },
              { expr: 'x + 2', color: 'naranja', label: r`g` },
            ],
            areas: [{ expr: '4 - x^2', expr2: 'x + 2', from: -2, to: 1, color: 'verde' }],
            segments: [{ from: [0, 2], to: [0, 4], color: 'rojo', label: r`f(x) - g(x)` }],
            points: [
              { x: -2, y: 0, color: 'rojo', label: r`(-2, 0)` },
              { x: 1, y: 3, color: 'rojo', label: r`(1, 3)` },
            ],
            alt: `Una parábola azul que abre hacia abajo y una recta naranja que sube se cortan en los puntos menos dos coma cero y uno coma tres. La región entre ellas está sombreada en verde y un segmento rojo vertical en x igual a cero mide la altura de una rebanada.`,
          }),
          caption: r`Cada rebanada mide \azul{arriba} menos \naranja{abajo}; la integral suma todas, de $x = -2$ a $x = 1$.`,
        },
        {
          figure: table({
            headers: [r`$x$`, r`$\azul{f(x)}$`, r`$\naranja{g(x)}$`, r`$f(x) - g(x)$`],
            rows: [
              [r`$-2$`, r`$0$`, r`$0$`, r`$0$`],
              [r`$-1$`, r`$3$`, r`$1$`, r`$2$`],
              [r`$0$`, r`$4$`, r`$2$`, r`$2$`],
              [r`$1$`, r`$3$`, r`$3$`, r`$0$`],
            ],
            alt: `Tabla con cuatro valores de x. La altura de la rebanada, f menos g, vale cero en x igual a menos dos, dos en menos uno, dos en cero y cero en uno.`,
          }),
          caption: r`La diferencia $f - g$ es la altura de la rebanada: cero donde las curvas se cortan y positiva entre ellas.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que quieres saber cuánto espacio hay entre dos curvas, como el hueco entre dos colinas dibujadas en una hoja. ' +
        'Córtalo en tiras verticales muy delgadas, como rebanadas de pan. Cada tira es casi un rectángulo: su ancho es diminuto y su altura es la distancia entre la curva de arriba y la curva de abajo. ' +
        'Esa altura se calcula restando: lo de arriba menos lo de abajo. La integral suma todas las tiras. ' +
        'Antes de sumar necesitas saber dónde empieza y dónde termina la región. Si las curvas se cortan, iguala las dos funciones y resuelve la ecuación: las soluciones son los extremos. ' +
        'Si el problema te da rectas verticales, esas rectas son los extremos. Y para saber cuál curva va arriba, prueba un valor entre los extremos y compara. ' +
        'Recuerda: arriba menos abajo, de izquierda a derecha, y el área nunca sale negativa.',
      mnemonic: 'Arriba menos abajo, de izquierda a derecha.',
      selfTalk: '¿Cómo averiguas dónde empieza y dónde termina la región, y cómo decides cuál curva va arriba?',
    },

    reading: {
      text: r`**Definición.** Sean $f$ y $g$ funciones continuas en $[a, b]$ con $f(x) \ge g(x)$ para todo $x$ de ese intervalo. El área de la región limitada por las curvas $y = f(x)$ y $y = g(x)$ y las rectas $x = a$ y $x = b$ es

$$A = \int_a^b \big( f(x) - g(x) \big)\,\dd x .$$

**Procedimiento.**

1. Dibuja o imagina la región e identifica la curva superior $f$ y la inferior $g$.
2. Halla los límites. Si la región está limitada solo por las curvas, resuelve $f(x) = g(x)$ (pasa todo a un lado y factoriza). Si el enunciado da rectas $x = a$ y $x = b$, esos son los límites.
3. Comprueba cuál curva queda arriba evaluando ambas en un valor de prueba entre los límites.
4. Plantea $\int_a^b (f - g)\,\dd x$, simplifica el integrando y calcula una antiderivada $F$.
5. Evalúa con el teorema fundamental del cálculo: $A = F(b) - F(a)$.

**Notas.**

- El área nunca es negativa. Si obtienes un número negativo, restaste en el orden contrario.
- La fórmula también vale si las curvas están debajo del eje $x$: lo que importa es la diferencia $f - g$, no el signo de cada función.
- Los límites son valores de $x$ (no de $y$) porque se integra respecto a $x$.
- Si las curvas se cruzan dentro del intervalo, $f - g$ cambia de signo y la integral debe dividirse en cada cruce; ese caso se trata en el siguiente tema.`,
      terms: [
        { term: 'Región entre curvas', def: r`Conjunto de puntos del plano que quedan entre la gráfica de $g$ (abajo) y la de $f$ (arriba).` },
        { term: 'Rebanada', def: r`Rectángulo vertical muy delgado de altura $f(x) - g(x)$ y ancho $\dd x$; el área es la suma de todas.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $h$ para subir y bajar la recta \naranja{$g(x) = x + h$} mientras la parábola \azul{$f(x) = 4 - x^2$} se queda quieta. Antes de mover nada, **predice**: si subes la recta, ¿el área aumenta o disminuye? Luego: 1) pon $h = 2$ y anota los puntos de corte y el área; 2) sube $h$ hasta $4$ y observa cómo se encoge la región; con el discriminante de $4 - x^2 = x + h$, ¿a partir de qué valor de $h$ las curvas dejan de cortarse en dos puntos?; 3) baja $h$ hasta $-2$ y observa cómo crecen el ancho y el área. ¿Qué pasa con la altura de la rebanada en los puntos de corte?`,
      explore: {
        params: [{ name: 'h', label: 'h', min: -2, max: 4, step: 0.5, value: 2 }],
        graph: graph({
          x: [-4, 4],
          y: [-6, 5],
          fns: [
            { expr: '4 - x^2', color: 'azul' },
            { expr: 'x + h', color: 'naranja' },
          ],
          areas: [{ expr: '4 - x^2', expr2: 'x + h', from: '(-1 - sqrt(17 - 4*h))/2', to: '(-1 + sqrt(17 - 4*h))/2', color: 'verde' }],
          points: [
            { x: '(-1 - sqrt(17 - 4*h))/2', y: '(-1 - sqrt(17 - 4*h))/2 + h', color: 'rojo' },
            { x: '(-1 + sqrt(17 - 4*h))/2', y: '(-1 + sqrt(17 - 4*h))/2 + h', color: 'rojo' },
          ],
          alt: `Una parábola azul que abre hacia abajo y una recta naranja de pendiente uno cuya altura cambia con h. La región entre ambas, de un punto de corte al otro, está sombreada en verde.`,
        }),
        readouts: [
          { label: r`Ancho de la región (de un corte al otro)`, expr: 'sqrt(17 - 4h)', decimals: 2 },
          { label: r`Área`, expr: 'sqrt(17 - 4h)^3/6', decimals: 2 },
        ],
        prompt: r`La región \verde{verde} va de un punto de corte al otro. Mueve $h$ y observa cómo cambian el ancho y el área.`,
      },
    },

    formulas: [
      r`A = \int_{a}^{b} \big( f(x) - g(x) \big)\,\dd x \quad (f(x) \ge g(x) \text{ en } [a, b])`,
      r`\text{Límites: resolver } f(x) = g(x)`,
    ],

    mistakes: [
      {
        wrong: r`$A = \int_a^b \big( g(x) - f(x) \big)\,\dd x$ con $f$ arriba, y el resultado sale $-\tfrac{9}{2}$`,
        right: r`$A = \int_a^b \big( f(x) - g(x) \big)\,\dd x = \tfrac{9}{2}$`,
        why: r`Restar la curva de arriba a la de abajo da el área con signo contrario. Un área jamás es negativa: si te sale negativa, cambia el orden de la resta.`,
      },
      {
        wrong: r`Las curvas $y = x^2$ y $y = 2x$ se cortan en $(0, 0)$ y $(2, 4)$, así que $A = \int_0^4 (2x - x^2)\,\dd x$`,
        right: r`$A = \int_0^2 (2x - x^2)\,\dd x$`,
        why: r`Se integra respecto a $x$, así que los límites son valores de $x$ ($0$ y $2$). El $4$ es una coordenada $y$ y no sirve como límite.`,
      },
      {
        wrong: r`$(4 - x^2) - (x + 2) = 4 - x^2 - x + 2$`,
        right: r`$(4 - x^2) - (x + 2) = 4 - x^2 - x - 2 = 2 - x - x^2$`,
        why: r`El signo menos afecta a todos los términos del paréntesis que se resta. Escribe la resta con paréntesis y reparte el signo término por término.`,
      },
    ],

    realWorld: r`Sirve para medir superficies irregulares: el terreno entre dos caminos curvos, la sección transversal de un canal o de un ala, o la diferencia acumulada entre dos tasas que varían con el tiempo.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const pool: Variant[] = level === 1 ? ['parabola-recta', 'entre-verticales', 'plantear'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(pool);
    switch (v) {
      case 'dos-parabolas':
        return intersecciones(rng, level, true);
      case 'entre-verticales':
        return entreVerticales(rng, level);
      case 'plantear':
        return plantear(rng, level);
      default:
        return intersecciones(rng, level, false);
    }
  },
});
