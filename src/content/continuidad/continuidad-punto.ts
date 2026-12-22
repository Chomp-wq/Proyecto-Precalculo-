/**
 * Continuidad en un punto: verificar las tres condiciones
 * (f(a) existe, el límite existe, y son iguales).
 */
import { defineTopic, r, ans, step, fmt, graph, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { casesTex, fr, limTex, randPoly, substTex, evalChain, through, px } from './_continuidad';

const VARIANTS = ['por-partes', 'racional-hueco', 'desde-grafica'] as const;
type Variant = (typeof VARIANTS)[number];

/** Opciones de la conclusión cuando f(a) está dada. */
const conclusion = (a: number): string[] => [
  r`Sí es continua en $x = ${a}$.`,
  r`No es continua: el límite en $x = ${a}$ no existe.`,
  r`No es continua: el límite existe, pero es distinto de $f(${a})$.`,
];

/* -------------------------------------------------------------------------- */
/*  Variante 1: función por partes con valor dado en el punto                  */
/* -------------------------------------------------------------------------- */

function porPartes(rng: Rng, level: Level): Problem {
  let a = 1;
  let g = Poly.of(1, 0);
  let h = Poly.of(1, 0);
  let G = 0;
  let H = 0;
  let c = 0;
  let kind: 'continua' | 'removible' | 'salto' = 'salto';
  for (let i = 0; i < 200; i++) {
    a = level === 1 ? rng.int(1, 3) : rng.intNZ(-4, 4);
    kind = rng.pick(['continua', 'removible', 'removible', 'salto', 'salto', 'salto'] as const);
    g = level === 1 ? randPoly(rng, 1) : randPoly(rng, rng.pick([1, 2, 2] as const));
    G = g.eval(a).toNumber();
    if (Math.abs(G) > (level === 1 ? 9 : 14) || G === 0) continue;
    const delta = rng.intNZ(-5, 5);
    H = kind === 'salto' ? G + delta : G;
    h = through(level === 1 ? randPoly(rng, 1) : randPoly(rng, rng.pick([1, 1, 2] as const)), a, H);
    if (kind === 'continua') c = G;
    else if (kind === 'removible') c = G + rng.intNZ(-4, 4);
    else c = rng.pick([G, H, G + rng.intNZ(-4, 4, [H - G])]);
    if (kind === 'salto' && g.equals(h)) continue;
    break;
  }

  const f = r`f(x) = ${casesTex([
    [g.toLatex('x'), `x < ${a}`],
    [`${c}`, `x = ${a}`],
    [h.toLatex('x'), `x > ${a}`],
  ])}`;
  const correct = kind === 'continua' ? 0 : kind === 'removible' ? 2 : 1;
  const lm = limTex(a, 'f(x)', '-');
  const lp = limTex(a, 'f(x)', '+');

  const closing =
    kind === 'continua'
      ? r`**Condiciones 2 y 3.** Los dos límites laterales coinciden, así que el límite existe y vale $${G}$. Además $f(${a}) = ${c}$ es ese mismo valor: se cumplen las tres condiciones.`
      : kind === 'removible'
        ? r`**Condiciones 2 y 3.** Los límites laterales coinciden, así que el límite existe y vale $${G}$. Pero $f(${a}) = ${c} \neq ${G}$: la tercera condición falla.`
        : r`**Condición 2.** Los límites laterales son distintos ($${G} \neq ${H}$), así que el límite no existe: la segunda condición falla (da igual lo que valga $f(${a})$).`;

  return {
    variant: 'por-partes',
    statement: r`Considera la función
$$${f}$$
Calcula los límites laterales en $x = ${a}$ y decide si $f$ es continua en ese punto.`,
    answer: ans.multi([
      [r`$${lm} =$`, ans.num(G)],
      [r`$${lp} =$`, ans.num(H)],
      [r`Conclusión`, ans.choice(conclusion(a), correct)],
    ]),
    oracle: [
      { kind: 'limit', f: g.toExpr('x'), at: a, side: 'left', part: 0 },
      { kind: 'limit', f: h.toExpr('x'), at: a, side: 'right', part: 1 },
    ],
    seconds: level === 1 ? 90 : 130,
    hints: [
      r`Para el límite por la izquierda usa la fórmula de $x < ${a}$; para el de la derecha, la de $x > ${a}$. Como son polinomios, basta sustituir $x = ${a}$ en cada una.`,
      r`Revisa las tres condiciones: ¿existe $f(${a})$? ¿existe el límite (los laterales son iguales)? ¿el límite es igual a $f(${a})$?`,
    ],
    solution: [
      step(
        r`**Condición 1.** El valor de la función en el punto aparece en la fila $x = ${a}$: $f(${a}) = ${c}$. Sí existe.`,
      ),
      step(
        r`Límite por la izquierda: para $x < ${a}$ la función es $${g.toLatex('x')}$. Es un polinomio, así que el límite se obtiene sustituyendo $x = ${a}$.`,
        r`${lm} = ${evalChain(g, a)}`,
        { prompt: r`¿Cuánto vale el límite por la izquierda?`, answer: ans.num(G) },
      ),
      step(
        r`Límite por la derecha: para $x > ${a}$ la función es $${h.toLatex('x')}$. Se sustituye igual.`,
        r`${lp} = ${evalChain(h, a)}`,
        { prompt: r`¿Cuánto vale el límite por la derecha?`, answer: ans.num(H) },
      ),
      step(closing),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: cociente con hueco y valor asignado en el punto                */
/* -------------------------------------------------------------------------- */

function racionalHueco(rng: Rng, level: Level): Problem {
  let a = 2;
  let p = 1;
  let q = 1;
  let d = 1;
  let L = Frac.of(0);
  for (let i = 0; i < 200; i++) {
    a = level === 1 ? rng.int(1, 4) : rng.intNZ(-5, 5);
    p = level === 1 ? 1 : rng.pick([1, 1, 2, 3]);
    q = rng.intNZ(-5, 5);
    d = level === 3 ? rng.pick([2, 3]) : 1;
    L = Frac.of(p * a + q, d);
    if (L.isZero() || Math.abs(p * a + q) > 12) continue;
    break;
  }
  const numP = Poly.of(p, q).mul(Poly.of(1, -a)); // (px + q)(x − a)
  const denP = Poly.of(d, -d * a); // d(x − a)
  const continua = rng.bool(0.4);
  const c = continua ? L : L.add(Frac.of(rng.intNZ(-4, 4), 1));
  const cLatex = fmt.num(c);
  const Ltex = fmt.num(L);
  const cexpr = c.toExpr();

  const correct = continua ? 0 : 2;
  const lim = limTex(a, 'f(x)');
  const fx = r`f(x) = ${casesTex([
    [r`\dfrac{${numP.toLatex('x')}}{${denP.toLatex('x')}}`, `x \\neq ${a}`],
    [cLatex, `x = ${a}`],
  ])}`;
  const factorTex = d === 1 ? r`${Poly.of(p, q).toLatex('x')}` : r`\frac{${Poly.of(p, q).toLatex('x')}}{${d}}`;

  return {
    variant: 'racional-hueco',
    statement: r`Considera la función
$$${fx}$$
Calcula $${lim}$ y decide si $f$ es continua en $x = ${a}$. Escribe el límite como entero o fracción simplificada.`,
    answer: ans.multi([
      [r`$${lim} =$`, ans.frac(L)],
      [r`Conclusión`, ans.choice(conclusion(a), correct)],
    ]),
    oracle: { kind: 'limit', f: `(${numP.toExpr('x')})/(${denP.toExpr('x')})`, at: a, part: 0 },
    seconds: level === 3 ? 150 : 110,
    hints: [
      r`Al sustituir $x = ${a}$ en el cociente obtienes $\frac{0}{0}$: el límite no se calcula sustituyendo. Factoriza el numerador, que tiene el factor $(x ${fmt.signed(-a)})$.`,
      r`El límite no depende de $f(${a})$, solo de los valores de $f$ cuando $x \neq ${a}$. Luego compara el límite con $f(${a}) = ${cLatex}$.`,
    ],
    solution: [
      step(
        r`**Condición 1.** El problema define $f(${a}) = ${cLatex}$, así que sí existe.`,
      ),
      step(
        r`Para el límite importa lo que pasa cuando $x \neq ${a}$. Si sustituyes $x = ${a}$ en el cociente, el numerador vale:`,
        r`${substTex(numP, a)} = 0`,
        { prompt: r`¿Cuánto vale el numerador en $x = ${a}$?`, answer: ans.num(0) },
      ),
      step(
        r`El denominador también vale $0$ en $x = ${a}$ (es $0/0$), y eso indica un factor común $(x ${fmt.signed(-a)})$. Factoriza el numerador y cancela (se puede, porque $x \neq ${a}$ dentro del límite).`,
        r`\frac{${numP.toLatex('x')}}{${denP.toLatex('x')}} = \frac{(${Poly.of(p, q).toLatex('x')})(x ${fmt.signed(-a)})}{${d === 1 ? r`x ${fmt.signed(-a)}` : r`${d}(x ${fmt.signed(-a)})`}} = ${factorTex}`,
      ),
      step(
        r`Ahora sí se puede sustituir $x = ${a}$ en lo que quedó.`,
        r`${lim} = ${d === 1 ? substTex(Poly.of(p, q), a) : r`\frac{${substTex(Poly.of(p, q), a)}}{${d}}`} = ${Ltex}`,
        { prompt: r`¿Cuánto vale el límite?`, answer: ans.frac(L) },
      ),
      step(
        continua
          ? r`**Condición 3.** El límite existe y vale $${Ltex}$, igual que $f(${a}) = ${cLatex}$. Las tres condiciones se cumplen: $f$ es continua en $x = ${a}$.`
          : r`**Condición 3.** El límite existe y vale $${Ltex}$, pero $f(${a}) = ${cLatex}$. Son distintos, así que $f$ no es continua en $x = ${a}$ (la discontinuidad se podría «arreglar» redefiniendo $f(${a})$).`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: leer la condición que falla en una gráfica                     */
/* -------------------------------------------------------------------------- */

const graphOptions = (a: number): string[] => [
  r`Se cumplen las tres condiciones: $f$ es continua en $x = ${a}$.`,
  r`Falla la primera: $f(${a})$ no está definida.`,
  r`Falla la segunda: $${limTex(a, 'f(x)')}$ no existe.`,
  r`Falla la tercera: $f(${a})$ y el límite existen, pero son distintos.`,
];

function desdeGrafica(rng: Rng, level: Level): Problem {
  const kinds = level === 1 ? (['continua', 'hueco', 'salto'] as const) : (['continua', 'hueco', 'salto', 'distinto'] as const);
  const kind = rng.pick(kinds);
  const slopes = [fr(-1), fr(-1, 2), fr(1, 2), fr(1)];
  let a = 0;
  let L = 0;
  let G = 0;
  let H = 0;
  let C = 0;
  let shapeL: 'line' | 'parabola' = 'line';
  let shapeR: 'line' | 'parabola' = 'line';
  let mL = fr(1);
  let mR = fr(1);
  const val = (shape: 'line' | 'parabola', m: Frac, base: number, d: number): number =>
    shape === 'line' ? base + m.toNumber() * d : base + (m.toNumber() / 3) * d * d;
  for (let i = 0; i < 300; i++) {
    a = level === 1 ? rng.int(-2, 2) : rng.int(-3, 3);
    L = rng.int(-2, 2);
    mL = rng.pick(slopes);
    mR = rng.pick(slopes);
    shapeL = level >= 2 && rng.bool(0.5) ? 'parabola' : 'line';
    shapeR = level >= 2 && rng.bool(0.5) ? 'parabola' : 'line';
    G = L;
    H = L;
    if (kind === 'salto') {
      G = rng.int(-3, 3);
      H = G + rng.intNZ(-4, 4, [-1, 1]);
      if (Math.abs(H) > 4) continue;
    }
    C = kind === 'distinto' ? L + rng.intNZ(-4, 4, [-1, 1]) : kind === 'salto' ? (rng.bool() ? G : H) : L;
    if (Math.abs(C) > 5) continue;
    const ends = [val(shapeL, mL, G, -3), val(shapeR, mR, H, 3)];
    if (ends.every((v) => Math.abs(v) <= 5.5)) break;
  }
  const lineExpr = (base: number, m: Frac, shape: 'line' | 'parabola'): string =>
    shape === 'line'
      ? `${base} + (${m.toExpr()})*(x - ${px(a)})`
      : `${base} + (${m.div(3).toExpr()})*(x - ${px(a)})^2`;

  const points: { x: number; y: number; color: 'azul'; open?: boolean }[] = [];
  if (kind === 'continua') points.push({ x: a, y: L, color: 'azul' });
  if (kind === 'hueco') points.push({ x: a, y: L, color: 'azul', open: true });
  if (kind === 'salto') {
    points.push({ x: a, y: G, color: 'azul', open: C !== G });
    points.push({ x: a, y: H, color: 'azul', open: C !== H });
  }
  if (kind === 'distinto') {
    points.push({ x: a, y: L, color: 'azul', open: true });
    points.push({ x: a, y: C, color: 'azul' });
  }

  const correct = kind === 'continua' ? 0 : kind === 'hueco' ? 1 : kind === 'salto' ? 2 : 3;
  const fa = kind === 'hueco' ? null : C;
  const left = kind === 'salto' ? G : L;
  const right = kind === 'salto' ? H : L;

  const fig = graph({
    x: [-6, 6],
    y: [-6, 6],
    equalAspect: true,
    fns: [
      { expr: lineExpr(left, mL, shapeL), color: 'azul', domain: [a - 3, a] },
      { expr: lineExpr(right, mR, shapeR), color: 'azul', domain: [a, a + 3] },
    ],
    points,
    vlines: [{ at: a, color: 'gris', dashed: true, label: r`x = ${a}` }],
    alt:
      kind === 'continua'
        ? `Gráfica de una función formada por dos trozos que se unen en un punto relleno sobre la recta vertical punteada. No hay saltos ni huecos.`
        : kind === 'hueco'
          ? `Gráfica de dos trozos que se acercan al mismo punto sobre la recta vertical punteada, pero ahí hay un círculo hueco y ningún punto relleno.`
          : kind === 'salto'
            ? `Gráfica de dos trozos que terminan a alturas distintas sobre la recta vertical punteada: uno en un punto relleno y el otro en un círculo hueco.`
            : `Gráfica de dos trozos que se acercan al mismo punto hueco sobre la recta vertical punteada, y más abajo o más arriba hay un punto relleno aislado sobre esa recta.`,
  });

  const lm = limTex(a, 'f(x)', '-');
  const lp = limTex(a, 'f(x)', '+');
  const step1 =
    fa === null
      ? step(r`**Condición 1.** Busca un punto relleno sobre la recta $x = ${a}$. No hay: en $x = ${a}$ solo hay un círculo hueco, así que $f(${a})$ no está definida.`)
      : step(r`**Condición 1.** Sobre la recta $x = ${a}$ hay un punto relleno en $y = ${fa}$, así que $f(${a}) = ${fa}$ sí existe.`);
  const concl =
    kind === 'continua'
      ? r`Los límites laterales valen $${L}$, el límite existe y es igual a $f(${a}) = ${L}$: se cumplen las tres condiciones.`
      : kind === 'hueco'
        ? r`Los dos trozos se acercan a $${L}$, así que el límite existe y vale $${L}$; pero $f(${a})$ no está definida. Falla la primera condición.`
        : kind === 'salto'
          ? r`Los límites laterales son distintos ($${G} \neq ${H}$), así que el límite no existe. Falla la segunda condición.`
          : r`El límite existe y vale $${L}$, y $f(${a}) = ${C}$. Como $${L} \neq ${C}$, falla la tercera condición.`;

  return {
    variant: 'desde-grafica',
    statement: r`La gráfica muestra una función $f$ cerca de $x = ${a}$ (un punto relleno es un punto de la gráfica; un círculo hueco, uno que **no** lo es). ¿Qué ocurre con las tres condiciones de continuidad en $x = ${a}$?`,
    figure: fig,
    answer: ans.choice(graphOptions(a), correct),
    seconds: 60,
    hints: [
      r`Primero decide si existe $f(${a})$ (¿hay un punto relleno sobre la recta punteada?). Después sigue la curva con el dedo desde cada lado hacia $x = ${a}$.`,
      r`Para que sea continua hace falta que $f(${a})$ exista, que los dos lados lleguen a la misma altura y que esa altura sea justo $f(${a})$.`,
    ],
    solution: [
      step1,
      step(
        r`Sigue la curva desde la izquierda hacia $x = ${a}$ y mira a qué altura llega.`,
        r`${lm} = ${left}`,
        { prompt: r`¿A qué altura llega la curva por la izquierda?`, answer: ans.num(left) },
      ),
      step(r`Haz lo mismo desde la derecha.`, r`${lp} = ${right}`, {
        prompt: r`¿A qué altura llega la curva por la derecha?`,
        answer: ans.num(right),
      }),
      step(concl),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'continuidad/continuidad-punto',

  lesson: {
    intro: r`Una función es **continua** en un punto cuando su gráfica pasa por ahí sin saltos ni huecos: puedes dibujarla sin levantar el lápiz. Para comprobarlo con precisión se verifican tres condiciones: que $f(a)$ exista, que el límite en $a$ exista, y que ambos valores coincidan. Si una sola falla, la función es discontinua en ese punto.`,

    visual: {
      text: r`Las cuatro gráficas tienen la misma curva \azul{azul}, pero cambian en $x = 2$. Mira el punto \rojo{relleno} (es $f(2)$, un valor que sí se alcanza) y el círculo \verde{hueco} (a dónde «quiere llegar» la curva, el límite, pero sin tocarlo). Solo cuando el punto \rojo{rojo} ocupa exactamente el lugar al que llegan los dos lados, la función es continua:

$$\rojo{f(a)} = \verde{\lim_{x \to a} f(x)}$$

En las otras tres falla algo distinto: no hay punto, los dos lados llegan a alturas diferentes, o el punto está lejos de donde llega la curva.`,
      figures: [
        {
          figure: graph({
            x: [-1, 5],
            y: [-1, 5],
            equalAspect: true,
            fns: [{ expr: 'x/2 + 1', color: 'azul', domain: [-1, 5] }],
            points: [{ x: 2, y: 2, color: 'rojo', label: r`f(2) = 2` }],
            alt: `Una recta azul que sube suavemente y pasa por un punto rojo relleno en el punto dos coma dos. No hay huecos ni saltos.`,
          }),
          caption: r`Continua: \rojo{$f(2)$} existe, el límite \verde{existe} y el punto rojo está justo donde llega la curva.`,
        },
        {
          figure: graph({
            x: [-1, 5],
            y: [-1, 5],
            equalAspect: true,
            fns: [{ expr: 'x/2 + 1', color: 'azul', domain: [-1, 5] }],
            points: [{ x: 2, y: 2, color: 'verde', open: true, label: r`\text{hueco}` }],
            alt: `La misma recta azul, pero en el punto dos coma dos hay un círculo verde hueco y ningún punto relleno: la función no está definida ahí.`,
          }),
          caption: r`Falla la condición 1: el límite vale $2$ pero \rojo{$f(2)$} no está definida (solo hay un círculo \verde{hueco}).`,
        },
        {
          figure: graph({
            x: [-1, 5],
            y: [-1, 5],
            equalAspect: true,
            fns: [
              { expr: 'x/2 + 1', color: 'azul', domain: [-1, 2] },
              { expr: 'x/2 + 2', color: 'azul', domain: [2, 5] },
            ],
            points: [
              { x: 2, y: 2, color: 'rojo' },
              { x: 2, y: 3, color: 'verde', open: true },
            ],
            alt: `Dos trozos azules: el de la izquierda termina en un punto rojo relleno a altura dos y el de la derecha empieza en un círculo verde hueco a altura tres. La gráfica da un salto.`,
          }),
          caption: r`Falla la condición 2: por la izquierda la curva llega a $2$ y por la derecha a $3$, así que el \verde{límite no existe}.`,
        },
        {
          figure: graph({
            x: [-1, 5],
            y: [-1, 5],
            equalAspect: true,
            fns: [{ expr: 'x/2 + 1', color: 'azul', domain: [-1, 5] }],
            points: [
              { x: 2, y: 2, color: 'verde', open: true },
              { x: 2, y: 4, color: 'rojo' },
            ],
            alt: `La recta azul tiene un círculo verde hueco en el punto dos coma dos, y un punto rojo relleno aislado más arriba, en dos coma cuatro.`,
          }),
          caption: r`Falla la condición 3: el límite es \verde{2} pero $f(2) = \rojo{4}$; existen los dos y no coinciden.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en un camino que cruza un punto, digamos el kilómetro dos. La función es continua ahí si puedes caminar sin tropezar con un hoyo, sin saltar un escalón y sin que te cambien de calle. ' +
        'Para comprobarlo con rigor, hacemos tres preguntas, siempre en este orden. Primera: ¿existe el valor de la función en ese punto? O sea, ¿hay suelo bajo tus pies? ' +
        'Segunda: ¿los dos lados, el de la izquierda y el de la derecha, llegan a la misma altura? Si llegan a alturas distintas, hay un escalón y el límite no existe. ' +
        'Tercera: esa altura a la que llegan los dos lados, ¿es justo la altura del punto donde estás parado? Puede que te acerques a una altura y que el suelo del punto esté en otra. ' +
        'Si las tres respuestas son que sí, la función es continua. Si una sola es que no, es discontinua. ' +
        'Y recuerda: el límite habla de a dónde te acercas; el valor de la función habla de dónde estás. La continuidad pide que sean lo mismo.',
      mnemonic: 'Existe, se acerca, coincide: tres preguntas y tres síes.',
      selfTalk: 'Sin mirar, explica con tus palabras las tres condiciones de continuidad, y da un ejemplo de gráfica en la que falle cada una.',
    },

    reading: {
      text: r`**Definición.** Una función $f$ es **continua en $x = a$** si se cumplen las tres condiciones siguientes:

1. $f(a)$ está definida.
2. $\displaystyle\lim_{x \to a} f(x)$ existe (es decir, los límites laterales existen y son iguales).
3. $\displaystyle\lim_{x \to a} f(x) = f(a)$.

Si alguna falla, $f$ es **discontinua** en $a$.

**Procedimiento.**

1. Evalúa $f(a)$. Si no existe, para ahí: $f$ es discontinua.
2. Calcula los límites laterales (o el límite, con las técnicas conocidas: sustitución, factorización…). Si son distintos, el límite no existe.
3. Compara el valor del límite con $f(a)$.

**Notas.**

- Una función definida por partes puede ser continua o no en el punto donde cambia de fórmula: ahí hay que comparar los límites laterales y el valor.
- Los polinomios son continuos en todo punto, por lo que su límite se obtiene sustituyendo.
- El límite no depende de $f(a)$: solo de los valores cercanos a $a$ (con $x \neq a$).
- Las condiciones 2 y 3 se resumen en $\displaystyle\lim_{x \to a} f(x) = f(a)$, siempre que esa igualdad tenga sentido con números reales.`,
      terms: [
        { term: 'Continua en un punto', def: r`$f$ es continua en $a$ si $f(a)$ existe, el límite en $a$ existe y $\lim_{x \to a} f(x) = f(a)$.` },
        { term: 'Discontinua', def: r`$f$ es discontinua en $a$ si falla alguna de las tres condiciones de continuidad.` },
      ],
    },

    kinesthetic: {
      activity: r`Tienes una curva con un trozo a la izquierda de $x = 2$ y otro a la derecha. Con el deslizador $h$ mueves la altura a la que llega el trozo derecho y con $c$ la altura del punto relleno $f(2)$. **Antes de mover nada**, predice: ¿qué valores de $h$ y $c$ harán la función continua? Luego compruébalo. Después busca: 1) una configuración donde el límite exista pero la función sea discontinua; 2) otra donde el límite no exista. ¿Qué tuviste que cambiar en cada caso?`,
      explore: {
        params: [
          { name: 'h', label: 'h', min: 1, max: 5, step: 0.5, value: 4 },
          { name: 'c', label: 'c', min: 0, max: 6, step: 0.5, value: 1 },
        ],
        graph: graph({
          x: [-2, 6],
          y: [-2, 8],
          fns: [
            { expr: 'x + 1', color: 'azul', domain: [-2, 2] },
            { expr: 'h + (x - 2)/2', color: 'azul', domain: [2, 6] },
          ],
          points: [
            { x: 2, y: 3, color: 'azul', open: true },
            { x: 2, y: 'h', color: 'azul', open: true },
            { x: 2, y: 'c', color: 'rojo' },
          ],
          alt: `Dos trozos azules separados en la recta vertical en dos: uno llega a altura tres por la izquierda y el otro sale de la altura h por la derecha. Un punto rojo marca el valor c de la función en dos.`,
        }),
        readouts: [
          { label: r`Límite por la izquierda`, expr: '3', decimals: 1 },
          { label: r`Límite por la derecha ($h$)`, expr: 'h', decimals: 1 },
          { label: r`Valor $f(2)$ ($c$)`, expr: 'c', decimals: 1 },
        ],
        prompt: r`Los círculos huecos son los límites laterales; el punto \rojo{rojo} es $f(2)$. La función es continua solo cuando los tres coinciden.`,
      },
    },

    formulas: [
      r`f(a) \text{ está definida}`,
      r`\lim_{x \to a} f(x) \text{ existe}`,
      r`\lim_{x \to a} f(x) = f(a)`,
    ],

    mistakes: [
      {
        wrong: r`«$f(2) = 5$, así que $\lim_{x \to 2} f(x) = 5$»`,
        right: r`El límite se calcula con los valores de $f$ cerca de $2$, no con $f(2)$.`,
        why: r`El valor en el punto y el límite son cosas distintas: la función puede valer algo diferente (o no existir) justo en $x = 2$. Por eso la continuidad exige comparar los dos.`,
      },
      {
        wrong: r`«El límite existe, entonces $f$ es continua»`,
        right: r`También hace falta que $f(a)$ exista y sea igual al límite.`,
        why: r`Una función con un hueco, como $\frac{x^2 - 4}{x - 2}$ en $x = 2$, tiene límite $4$ y aun así es discontinua porque $f(2)$ no está definida.`,
      },
      {
        wrong: r`«Por la izquierda llega a $3$, así que el límite es $3$»`,
        right: r`Hay que revisar también el lado derecho: el límite existe solo si ambos laterales coinciden.`,
        why: r`Con un solo lado no puedes saber si hay un salto. Calcula siempre los dos límites laterales cuando la fórmula cambia en el punto.`,
      },
    ],

    realWorld: r`La continuidad describe procesos sin saltos: la temperatura de una taza que se enfría o la altura de una pelota en vuelo. Cuando algo salta (un precio que sube de golpe, una señal digital que cambia de nivel) hay una discontinuidad.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'racional-hueco':
        return racionalHueco(rng, level);
      case 'desde-grafica':
        return desdeGrafica(rng, level);
      default:
        return porPartes(rng, level);
    }
  },
});
