/**
 * Factor común y agrupación de términos.
 */
import { defineTopic, r, ans, step, fmt, graph, table, gcd, isPerfectSquare, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { box, joinSigned, mono, monoTex, par } from './_polinomios-a';

const VARIANTS = ['monomio', 'binomio-comun', 'agrupacion', 'identificar-mfc'] as const;
type Variant = (typeof VARIANTS)[number];

const gcdList = (xs: number[]): number => xs.reduce((a, b) => gcd(Math.abs(a), Math.abs(b)), 0);

/** ¿Es x^k·c + d (c, d ≠ 0) factorizable como diferencia de cuadrados racional? */
const isDiffSquares = (c: number, d: number): boolean => d < 0 && isPerfectSquare(c * -d);

/** Prefijo de un factor monomio ya con signo: `3x`, `-2x^{2}`, `x`; vacío cuando es 1. */
const lead = (g: Poly): string => (g.equals(1) ? '' : g.toLatex());

/* -------------------------------------------------------------------------- */
/*  Factor común monomio                                                       */
/* -------------------------------------------------------------------------- */

interface GcfCase {
  g: Poly; // factor común con signo
  q: Poly; // lo que queda (coeficiente principal positivo, primitivo, término constante ≠ 0)
  P: Poly;
}

function genGcf(rng: Rng, level: Level): GcfCase {
  for (let i = 0; i < 300; i++) {
    let k: number;
    let c: number;
    let s: 1 | -1 = 1;
    let dq: number;
    let lo = 1;
    let hi = 6;
    if (level === 1) {
      k = rng.pick([0, 0, 1]);
      c = k === 0 ? rng.int(2, 6) : rng.pick([1, 2, 3, 4]);
      dq = 1;
    } else if (level === 2) {
      k = rng.int(0, 2);
      c = rng.int(1, 9);
      dq = rng.int(1, 2);
      lo = -7;
      hi = 7;
    } else {
      k = rng.int(1, 3);
      c = rng.int(2, 12);
      s = rng.bool(0.6) ? -1 : 1;
      dq = rng.int(2, 3);
      lo = -8;
      hi = 8;
    }
    if (c === 1 && k === 0) continue;
    const desc: number[] = [rng.int(1, hi)];
    for (let j = dq - 1; j >= 0; j--) desc.push(rng.intNZ(level === 1 ? 1 : lo, hi));
    if (gcdList(desc) !== 1) continue;
    const q = Poly.of(...desc);
    const g = mono(s * c, k);
    return { g, q, P: g.mul(q) };
  }
  throw new Error('genGcf: sin caso válido');
}

function monomio(rng: Rng, level: Level): Problem {
  const { g, q, P } = genGcf(rng, level);
  const c = Math.abs(g.lead.toNumber());
  const k = g.degree;
  const neg = g.lead.toNumber() < 0;
  const terms: [number, number][] = [];
  for (let e = P.degree; e >= 0; e--) {
    const co = P.coef(e).toNumber();
    if (co !== 0) terms.push([co, e]);
  }
  const coefs = terms.map((t) => Math.abs(t[0]));
  const exps = terms.map((t) => t[1]);
  const quotients = terms.map(([co, e]) => {
    const quo = mono(co / g.lead.toNumber(), e - k);
    return r`\frac{${monoTex(co, e)}}{${g.toLatex()}} = ${quo.toLatex()}`;
  });
  const first = terms[0]!;
  const firstQuo = mono(first[0] / g.lead.toNumber(), first[1] - k);
  const answerExpr = `${g.toExpr()}(${q.toExpr()})`;

  const sol = [
    step(
      r`Busca el mayor número que divide a todos los coeficientes (sin considerar el signo): su máximo común divisor.`,
      r`\text{MCD}(${coefs.join(',\\ ')}) = ${c}`,
      { prompt: r`¿Cuál es el máximo común divisor de ${coefs.join(', ')}?`, answer: ans.num(c) },
    ),
    k > 0
      ? step(
          r`Para la parte con $x$, toma la **menor** potencia que aparece, porque es la única que está en todos los términos.`,
          r`${exps.map((e) => (e === 1 ? 'x' : `x^{${e}}`)).join(',\\ ')} \;\Rightarrow\; ${k === 1 ? 'x' : `x^{${k}}`}`,
          { prompt: r`¿Cuál es el menor exponente de $x$ entre los términos?`, answer: ans.num(k) },
        )
      : step(r`Hay un término sin $x$, así que $x$ no es factor común: el factor común es solo numérico.`),
    step(
      neg
        ? r`El máximo factor común es $${g.toLatex()}$ (se extrae el signo porque el primer término es negativo). Divide **cada** término entre él.`
        : r`El máximo factor común es $${g.toLatex()}$. Divide **cada** término entre él; lo que obtienes se queda dentro del paréntesis.`,
      quotients.join(r`, \quad `),
      { prompt: r`¿Cuánto es $\dfrac{${monoTex(first[0], first[1])}}{${g.toLatex()}}$?`, answer: ans.expr(firstQuo.toExpr()) },
    ),
    step(
      r`Escribe el factor común multiplicado por el paréntesis. Comprueba distribuyendo: debes recuperar el polinomio original.`,
      r`${P.toLatex()} = ${lead(g)}${par(q)}`,
    ),
  ];
  return {
    variant: 'monomio',
    statement: r`Factoriza extrayendo el máximo factor común${neg ? ' (si el primer término es negativo, incluye el signo en el factor común)' : ''}:

$$${P.toLatex()}$$`,
    answer: ans.expr(answerExpr, { form: 'factored' }),
    answerLatex: `${lead(g)}${par(q)}`,
    oracle: { kind: 'equiv', expr: P.toExpr() },
    seconds: level === 1 ? 45 : level === 2 ? 70 : 100,
    hints: [
      r`Busca primero el máximo común divisor de los coeficientes y después la menor potencia de $x$ que aparece en **todos** los términos.`,
      r`Al terminar, dentro del paréntesis ya no debe quedar un factor que divida a todos los términos. Si distribuyes, debes recuperar el original.`,
    ],
    solution: sol,
  };
}

/* -------------------------------------------------------------------------- */
/*  Máximo factor común (identificar)                                          */
/* -------------------------------------------------------------------------- */

function identificarMfc(rng: Rng, level: Level): Problem {
  const { g, P } = genGcf(rng, level === 3 ? 2 : level);
  const gPos = mono(Math.abs(g.lead.toNumber()), g.degree);
  const k = g.degree;
  const terms: [number, number][] = [];
  for (let e = P.degree; e >= 0; e--) {
    const co = P.coef(e).toNumber();
    if (co !== 0) terms.push([co, e]);
  }
  const coefs = terms.map((t) => Math.abs(t[0]));
  const c = Math.abs(g.lead.toNumber());
  return {
    variant: 'identificar-mfc',
    statement: r`Halla el máximo factor común (con coeficiente positivo) de los términos del polinomio:

$$${P.toLatex()}$$`,
    answer: ans.expr(gPos.toExpr()),
    answerLatex: gPos.toLatex(),
    seconds: 40,
    hints: [
      r`El factor común tiene dos partes: el máximo común divisor de los coeficientes y la menor potencia de $x$ que está en todos los términos.`,
      r`Si algún término no tiene $x$, entonces $x$ no forma parte del factor común.`,
    ],
    solution: [
      step(
        r`Calcula el máximo común divisor de los coeficientes, ignorando los signos.`,
        r`\text{MCD}(${coefs.join(',\\ ')}) = ${c}`,
        { prompt: r`¿Cuál es el máximo común divisor de ${coefs.join(', ')}?`, answer: ans.num(c) },
      ),
      step(
        k > 0
          ? r`Todos los términos tienen $x$; la menor potencia que aparece es $${k === 1 ? 'x' : `x^{${k}}`}$.`
          : r`Hay un término sin $x$, así que $x$ no se puede extraer: la parte con variable es $1$.`,
      ),
      step(r`Une las dos partes: el máximo factor común es el producto.`, gPos.toLatex()),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Binomio común                                                              */
/* -------------------------------------------------------------------------- */

/** Coeficiente que antecede a un paréntesis: `''` si es 1, `'-'` si es -1. */
const pre = (p: Poly): string => (p.equals(1) ? '' : p.equals(-1) ? '-' : p.toLatex());

function binomioComun(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 300; i++) {
    const a = level === 3 ? rng.int(1, 3) : level === 2 ? rng.int(1, 2) : 1;
    const b = level === 1 ? rng.int(1, 7) : rng.intNZ(-7, 7);
    if (gcd(a, Math.abs(b)) !== 1) continue;
    const L = Poly.of(a, b);
    // Segundo factor: other = c·x^k + e, con c y e primos entre sí.
    const c = level === 1 ? 1 : rng.intNZ(-4, 4);
    const k = level === 3 ? rng.int(1, 2) : 1;
    const e = level === 1 ? rng.int(1, 7) : rng.intNZ(-7, 7);
    if (gcd(Math.abs(c), Math.abs(e)) !== 1) continue;
    if (k === 2 && (isDiffSquares(c, e) || isDiffSquares(-c, -e))) continue;
    const u = mono(c, k);
    const ePoly = Poly.constant(e);
    const other = u.add(ePoly);
    if (other.equals(L) || other.equals(L.neg())) continue; // evita (L)(L)
    const swapped = level === 3 && Math.abs(e) >= 2 && rng.bool(0.5);
    const uFirst = rng.bool(0.7);
    // Término de e: e·(L), o bien (-e)·(-L) cuando los binomios son opuestos.
    const f2 = swapped ? ePoly.neg() : ePoly;
    const L2 = swapped ? L.neg() : L;
    const fa = uFirst ? u : f2;
    const La = uFirst ? L : L2;
    const fb = uFirst ? f2 : u;
    const Lb = uFirst ? L2 : L;
    const statementTex = joinSigned([`${pre(fa)}${par(La)}`, `${pre(fb)}${par(Lb)}`]);
    const value = `(${fa.toExpr()})*(${La.toExpr()}) + (${fb.toExpr()})*(${Lb.toExpr()})`;

    const steps = [
      step(
        swapped
          ? r`Fíjate en los paréntesis: $${par(L)}$ y $${par(L.neg())}$ son **opuestos** (cambian de signo todos sus términos).`
          : r`Fíjate en que el binomio $${par(L)}$ se repite en los dos términos: ese será el factor común.`,
        swapped ? r`${par(L)} \quad\text{y}\quad ${par(L.neg())}` : r`${par(L)}`,
      ),
    ];
    let ua = fa;
    let ub = fb;
    if (swapped) {
      // Se cambia el signo del término cuyo binomio es -L.
      const fixed = uFirst ? [fa, fb.neg()] : [fa.neg(), fb];
      ua = fixed[0]!;
      ub = fixed[1]!;
      steps.push(
        step(
          r`Saca un signo menos del paréntesis opuesto, $${par(L.neg())} = -${par(L)}$, y pásalo al coeficiente de ese término. Así los dos binomios quedan iguales.`,
          joinSigned([`${pre(ua)}${par(L)}`, `${pre(ub)}${par(L)}`]),
        ),
      );
    }
    steps.push(
      step(
        r`Saca el binomio común. En el otro paréntesis va la suma de lo que lo multiplicaba en cada término.`,
        r`${par(L)}\left(${joinSigned([ua.toLatex(), ub.toLatex()])}\right)`,
        { prompt: r`¿Qué expresión queda en el segundo factor, ya reducida?`, answer: ans.expr(other.toExpr()) },
      ),
      step(r`Reduce el segundo factor. Ya no admite más factores comunes.`, r`${par(L)}${par(other)}`),
    );
    return {
      variant: 'binomio-comun',
      statement: r`Factoriza, tomando el binomio común como factor:

$$${statementTex}$$`,
      answer: ans.expr(`(${L.toExpr()})(${other.toExpr()})`, { form: 'factored' }),
      answerLatex: `${par(L)}${par(other)}`,
      oracle: { kind: 'equiv', expr: value },
      seconds: level === 1 ? 40 : level === 2 ? 60 : 90,
      hints: [
        r`Busca la expresión entre paréntesis que se repite: esa es el factor común.`,
        swapped
          ? r`Un paréntesis es el opuesto del otro: usa $-(a - b) = b - a$ para igualarlos antes de factorizar.`
          : r`Al sacar el binomio, lo que queda es la suma de los factores que lo multiplicaban.`,
      ],
      solution: steps,
    };
  }
  throw new Error('binomioComun: sin caso válido');
}

/* -------------------------------------------------------------------------- */
/*  Agrupación                                                                 */
/* -------------------------------------------------------------------------- */

function agrupacion(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 400; i++) {
    const a = level === 1 ? 1 : rng.int(1, level === 2 ? 3 : 4);
    const c = level === 1 ? 1 : rng.int(1, level === 2 ? 3 : 4);
    const b = level === 1 ? rng.int(1, 5) : rng.intNZ(-6, 6);
    const d = level === 3 ? rng.intNZ(-6, 6) : rng.int(1, level === 1 ? 5 : 6);
    if (gcd(a, Math.abs(b)) !== 1 || gcd(c, Math.abs(d)) !== 1) continue;
    if (isDiffSquares(c, d)) continue;
    const L = Poly.of(a, b); // ax + b
    const Q = Poly.of(c, 0, d); // cx² + d
    const P = L.mul(Q); // ac x³ + bc x² + ad x + bd
    const scrambled = level === 3 && rng.bool(0.5);
    const tAc: [number, number] = [a * c, 3];
    const tBc: [number, number] = [b * c, 2];
    const tAd: [number, number] = [a * d, 1];
    const tBd: [number, number] = [b * d, 0];
    const order = scrambled ? [tAc, tAd, tBc, tBd] : [tAc, tBc, tAd, tBd];
    const tex = (t: [number, number]): string => monoTex(t[0], t[1]);
    const shown = joinSigned(order.map(tex));
    // Primer grupo: factor común positivo; segundo grupo: número (con el signo que iguala los paréntesis).
    const g1 = scrambled ? mono(a, 1) : mono(c, 2);
    const g2 = Poly.constant(scrambled ? b : d);
    const common = scrambled ? Q : L;
    const grp1 = scrambled ? [tAc, tAd] : [tAc, tBc];
    const grp2 = scrambled ? [tBc, tBd] : [tAd, tBd];
    const grouped = r`\left(${joinSigned(grp1.map(tex))}\right) + \left(${joinSigned(grp2.map(tex))}\right)`;
    const factored2 = joinSigned([`${pre(g1)}${par(common)}`, `${pre(g2)}${par(common)}`]);
    const g2neg = g2.lead.toNumber() < 0;
    return {
      variant: 'agrupacion',
      statement: r`Factoriza por agrupación:

$$${shown}$$`,
      answer: ans.expr(`(${L.toExpr()})(${Q.toExpr()})`, { form: 'factored' }),
      answerLatex: `${par(L)}${par(Q)}`,
      oracle: { kind: 'equiv', expr: P.toExpr() },
      seconds: level === 1 ? 70 : level === 2 ? 100 : 140,
      hints: [
        r`Agrupa los términos de dos en dos de modo que, en cada grupo, puedas sacar un factor común.`,
        r`Si al sacar el factor común de cada grupo queda el **mismo** paréntesis, ya casi terminas; si no, revisa el signo del factor que sacaste.`,
      ],
      solution: [
        step(
          scrambled
            ? r`Agrupa los términos en pares. Aquí los dos primeros comparten $x$ y los dos últimos comparten un número.`
            : r`Agrupa los términos en pares: los dos primeros y los dos últimos.`,
          grouped,
        ),
        step(
          r`Extrae el máximo factor común de **cada grupo**. En el segundo grupo ${g2neg ? 'se extrae un número negativo, y por eso cambian los signos de sus términos, para que el paréntesis quede igual al del primero' : 'se extrae el número que deja el mismo paréntesis que en el primer grupo'}.`,
          factored2,
          { prompt: r`¿Qué factor común se extrae del primer grupo?`, answer: ans.expr(g1.toExpr()) },
        ),
        step(
          r`El paréntesis $${par(common)}$ se repite en los dos términos: sácalo como factor común.`,
          r`${par(common)}\left(${joinSigned([g1.toLatex(), g2.toLatex()])}\right)`,
        ),
        step(r`Escribe la factorización completa.`, r`${par(L)}${par(Q)}`),
      ],
    };
  }
  throw new Error('agrupacion: sin caso válido');
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'polinomios/factor-comun',

  lesson: {
    intro: r`**Factorizar** es escribir una suma como un producto. La forma más básica es sacar el **máximo factor común** (MFC): lo que se repite en todos los términos. Cuando no hay un factor común a todos pero sí a ciertos grupos, se **agrupan** los términos. Es la propiedad distributiva leída al revés: $ab + ac = a(b + c)$.`,

    visual: {
      text: r`Piensa en el área de un rectángulo: $6x + 15$ es la suma de dos rectángulos de la misma altura. El lado que comparten, de longitud \azul{3}, es el factor común. Los anchos que quedan, \naranja{$2x$} y \verde{$5$}, forman el otro factor:

$$6x + 15 = \azul{3}\,(\naranja{2x} + \verde{5})$$

La tabla de abajo muestra cómo se halla el factor común de $12x^3 - 18x^2 + 30x$: el MCD de los números (\azul{6}) y la menor potencia de $x$ (\naranja{$x$}). La última figura resume la agrupación: cada grupo deja el mismo paréntesis, \morado{$(x + 2)$}, y ese paréntesis se saca como factor.`,
      figures: [
        {
          figure: graph({
            x: [-2, 14],
            y: [-1, 5],
            axes: false,
            grid: false,
            equalAspect: true,
            segments: [...box(0, 0, 6, 3, 'naranja'), ...box(6, 0, 5, 3, 'verde')],
            labels: [
              { x: 3, y: 1.5, text: r`6x`, color: 'naranja' },
              { x: 8.5, y: 1.5, text: r`15`, color: 'verde' },
              { x: -0.9, y: 1.5, text: r`3`, color: 'azul' },
              { x: 3, y: 3.6, text: r`2x`, color: 'naranja' },
              { x: 8.5, y: 3.6, text: r`5`, color: 'verde' },
            ],
            alt: 'Dos rectángulos pegados con la misma altura de tres unidades. El izquierdo es naranja con área seis equis y base dos equis; el derecho es verde con área quince y base cinco. La altura tres es el factor común.',
          }),
          caption: r`Área total $6x + 15$; altura \azul{3}; base $\naranja{2x} + \verde{5}$. Por eso $6x + 15 = 3(2x + 5)$.`,
        },
        {
          figure: table({
            headers: [r`Término`, r`Coeficiente`, r`Potencia de $x$`],
            rows: [
              [r`$12x^3$`, r`$12$`, r`$x^3$`],
              [r`$-18x^2$`, r`$18$`, r`$x^2$`],
              [r`$30x$`, r`$30$`, r`$x$`],
              [r`**Factor común**`, r`\azul{$6$} (MCD)`, r`\naranja{$x$} (menor exponente)`],
            ],
            alt: 'Tabla con los tres términos del polinomio, sus coeficientes doce, dieciocho y treinta, y sus potencias de equis. La última fila indica el factor común: seis, que es el máximo común divisor, y equis, la menor potencia.',
          }),
          caption: r`$12x^3 - 18x^2 + 30x = \azul{6}\naranja{x}\,(2x^2 - 3x + 5)$.`,
        },
        {
          figure: table({
            headers: [r`Grupo`, r`Factor común`, r`Resultado`],
            rows: [
              [r`$x^3 + 2x^2$`, r`$x^2$`, r`$x^2\,\morado{(x + 2)}$`],
              [r`$3x + 6$`, r`$3$`, r`$3\,\morado{(x + 2)}$`],
              [r`Juntos`, r``, r`$\morado{(x + 2)}\,(x^2 + 3)$`],
            ],
            alt: 'Tabla de agrupación: el grupo equis cubo más dos equis cuadrado deja equis cuadrada por equis más dos; el grupo tres equis más seis deja tres por equis más dos. El paréntesis equis más dos, en morado, se saca como factor común y queda por equis cuadrada más tres.',
          }),
          caption: r`Los dos grupos dejan el mismo paréntesis $\morado{(x + 2)}$, y eso permite sacarlo como factor común.`,
        },
      ],
    },

    auditory: {
      script:
        'Factorizar es lo contrario de repartir. Cuando repartes, un factor se multiplica por cada término de un paréntesis. Cuando factorizas, buscas qué factor se repite en todos los términos y lo sacas hacia afuera. ' +
        'Para encontrar el máximo factor común hay dos partes. Primero, el mayor número que divide a todos los coeficientes. Segundo, la menor potencia de equis que aparece en todos los términos. Si un término no tiene equis, la equis no se puede sacar. ' +
        'Luego divides cada término entre ese factor, y lo que sale se queda dentro del paréntesis. Un detalle importante: si un término es igual al factor, al dividirlo queda un uno. No lo olvides. ' +
        'Para comprobar, reparte el factor otra vez y debes recuperar el polinomio original. ' +
        'Cuando son cuatro términos y no hay factor común para todos, agrúpalos de dos en dos. Saca el factor común de cada pareja y, si de verdad hiciste todo bien, queda el mismo paréntesis en las dos. Entonces ese paréntesis es el nuevo factor común.',
      mnemonic: 'Saca lo que se repite: el mayor número, la menor potencia, y no olvides el uno.',
      selfTalk: 'Explica en voz alta cómo se encuentra el máximo factor común de un polinomio y cómo compruebas que tu factorización está bien.',
    },

    reading: {
      text: r`**Definición.** Un *factor común* de los términos de un polinomio es una expresión que divide a todos ellos. El **máximo factor común** (MFC) es el producto del máximo común divisor de los coeficientes por cada variable elevada a su **menor** exponente entre los términos. Factorizarlo significa escribir $ab + ac = a(b + c)$.

**Procedimiento (factor común).**

1. Calcula el MCD de los valores absolutos de los coeficientes.
2. Para $x$, toma la menor potencia que aparece en **todos** los términos (si falta en alguno, no se extrae).
3. Divide cada término entre el MFC; los cocientes forman el paréntesis.
4. Comprueba distribuyendo.

**Procedimiento (agrupación).** Con cuatro términos:

1. Agrupa en pares de modo que cada par tenga un factor común.
2. Extrae el MFC de cada par, cuidando que quede el mismo binomio en ambos (a veces hay que extraer un número negativo).
3. Extrae ese binomio como factor común: $ac + ad + bc + bd = (a + b)(c + d)$.

**Notas.**

- Si un término coincide con el MFC, su cociente es $1$ y debe escribirse: $x^2 + x = x(x + 1)$.
- Si el primer término es negativo, suele extraerse también el signo: $-3x^2 + 6x = -3x(x - 2)$.
- Si un paréntesis es el opuesto del otro, usa $-(a - b) = b - a$ para igualarlos.
- La factorización queda completa cuando ningún factor admite otro factor común.`,
      terms: [
        { term: 'Factorizar', def: r`Escribir una expresión como un producto de factores.` },
        { term: 'Máximo factor común', def: r`El producto del MCD de los coeficientes y de cada variable con su menor exponente.` },
        { term: 'Agrupación', def: r`Método para polinomios de cuatro términos: se saca el factor común de cada par y luego el binomio repetido.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $k$ y $m$ para construir $P = kx^2 + kmx$, que se factoriza como $kx(x + m)$. **Predice** antes de mover: ¿en qué puntos cortará la gráfica al eje horizontal? Luego: 1) pon $k = 3$ y $m = 4$ y escribe el polinomio desarrollado con los valores de abajo; 2) comprueba que los cortes con el eje están en $x = 0$ y $x = -m$; 3) cambia $k$ y observa qué cambia (la forma) y qué no (los cortes). ¿Qué parte del polinomio es el factor común y qué parte ve la gráfica en los cortes?`,
      explore: {
        params: [
          { name: 'k', label: r`k`, min: 1, max: 4, step: 1, value: 2 },
          { name: 'm', label: r`m`, min: -4, max: 4, step: 1, value: 3 },
        ],
        graph: graph({
          x: [-8, 8],
          y: [-10, 30],
          fns: [{ expr: 'k*x^2 + k*m*x', color: 'azul' }],
          points: [
            { x: 0, y: 0, color: 'rojo' },
            { x: '-m', y: 0, color: 'rojo' },
          ],
          alt: 'Parábola azul que abre hacia arriba y pasa por el origen y por el punto menos m cero, marcados con puntos rojos.',
        }),
        readouts: [
          { label: r`Coeficiente de $x^2$ ($k$)`, expr: 'k', decimals: 0 },
          { label: r`Coeficiente de $x$ ($k\,m$)`, expr: 'k*m', decimals: 0 },
          { label: r`Corte con el eje: $x = -m$`, expr: '-m', decimals: 0 },
        ],
        prompt: r`\azul{$P = kx^2 + kmx = kx(x + m)$}. Los puntos rojos son donde cada factor de $x(x + m)$ vale cero.`,
      },
    },

    formulas: [
      r`ab + ac = a(b + c)`,
      r`ac + ad + bc + bd = (a + b)(c + d)`,
      r`-(a - b) = b - a`,
    ],

    mistakes: [
      {
        wrong: r`$x^2 + x = x(x)$`,
        right: r`$x^2 + x = x(x + 1)$`,
        why: r`Cuando un término es igual al factor común, al dividirlo queda $1$, no desaparece. Comprueba distribuyendo: $x(x) = x^2$, que no es el polinomio original.`,
      },
      {
        wrong: r`$6x^2 + 9x = 3(2x^2 + 3x)$`,
        right: r`$6x^2 + 9x = 3x(2x + 3)$`,
        why: r`Se extrajo solo el factor numérico y se dejó $x$ adentro. El factor común debe ser **máximo**: incluye también la menor potencia de $x$. Si el paréntesis aún tiene un factor común, falta sacarlo.`,
      },
      {
        wrong: r`$x^3 + 2x^2 - 3x - 6 = x^2(x + 2) - 3(x - 2)$`,
        right: r`$x^3 + 2x^2 - 3x - 6 = x^2(x + 2) - 3(x + 2) = (x + 2)(x^2 - 3)$`,
        why: r`Al extraer $-3$ del segundo grupo se debe cambiar el signo de **cada** término: $-3x - 6 = -3(x + 2)$. Comprueba siempre que los dos paréntesis queden idénticos.`,
      },
    ],

    realWorld: r`Factorizar simplifica fórmulas: la altura de un proyectil, $h = 20t - 5t^2$, se factoriza como $5t(4 - t)$ y muestra de inmediato cuándo vale cero (en $t = 0$ y $t = 4$). En cálculo y álgebra, factorizar es el primer paso para resolver ecuaciones y simplificar fracciones.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['monomio', 'binomio-comun', 'identificar-mfc'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'binomio-comun':
        return binomioComun(rng, level);
      case 'agrupacion':
        return agrupacion(rng, level);
      case 'identificar-mfc':
        return identificarMfc(rng, level);
      default:
        return monomio(rng, level);
    }
  },
});
