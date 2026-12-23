/**
 * Ceros complejos y teorema fundamental del álgebra: hallar todos los ceros y factorizar por completo.
 */
import { defineTopic, r, ans, step, fmt, graph, Poly, Frac, divisors } from '@/content/kit';
import type { AnswerSpec, Level, Problem, Rng, SolutionStep } from '@/core/types';
import { Cx, plane, radComplex, solveNeg, sqrtNegTex } from './_complejos';

const VARIANTS = ['cubica', 'cuartica', 'factorizacion', 'conteo'] as const;
type Variant = (typeof VARIANTS)[number];

/** (x² + bx + c) con D < 0, c pequeño. */
function negQuad(rng: Rng, kind: 'perfecta' | 'general'): [number, number] {
  if (kind === 'perfecta') {
    const h = rng.int(-3, 3);
    const n = rng.int(1, 3);
    return [-2 * h, h * h + n * n];
  }
  const b = rng.intNZ(-6, 6);
  const c = Math.floor((b * b) / 4) + rng.int(1, 6);
  return [b, c];
}

/** Lista de candidatos racionales ±p/q (como LaTeX), ordenados por tamaño. */
function candidates(c0: number, lead: number): { tex: string; count: number } {
  const set = new Map<string, Frac>();
  for (const p of divisors(Math.abs(c0))) {
    for (const q of divisors(Math.abs(lead))) {
      const f = Frac.of(p, q);
      set.set(f.toExpr(), f);
      set.set(f.neg().toExpr(), f.neg());
    }
  }
  const list = [...set.values()].sort((u, v) => u.abs().cmp(v.abs()) || v.cmp(u));
  return { tex: list.map((f) => fmt.num(f)).join(',\\ '), count: list.length };
}

/* -------------------------------------------------------------------------- */
/*  Pasos comunes: cubo con un cero racional y un factor cuadrático            */
/* -------------------------------------------------------------------------- */

/**
 * P = (qx − p)(x² + bx + c) con D < 0. `given`: el cero racional se da en el enunciado.
 */
function cubicSteps(P: Poly, q: number, p: number, b: number, c: number, given: boolean): SolutionStep[] {
  const root = Frac.of(p, q);
  const sol = solveNeg(1, b, c);
  const lin = fmt.linear(q, -p);
  const quad = fmt.quadratic(1, b, c);
  // En «factorizacion» el coeficiente principal k de P no está en (qx − p): se queda en el cociente.
  const k = num(P.lead) / q;
  const quot = fmt.quadratic(k, k * b, k * c);
  const steps: SolutionStep[] = [];
  if (given) {
    steps.push(
      step(
        r`Como $x = ${fmt.num(root)}$ es un cero, $(${lin})$ es un factor de $P(x)$ (teorema del factor).`,
      ),
    );
  } else {
    const cand = candidates(num(P.coef(0)), num(P.lead));
    steps.push(
      step(
        r`Busca un cero racional con el teorema de los ceros racionales: $\frac{p}{q}$ con $p$ divisor de $${Math.abs(num(P.coef(0)))}$ y $q$ divisor de $${Math.abs(num(P.lead))}$. ${
          cand.count <= 14 ? `Los candidatos son $${cand.tex}$.` : ''
        } Al probar, $P(${fmt.num(root)}) = 0$.`,
        r`P\left(${fmt.num(root)}\right) = 0`,
      ),
    );
  }
  steps.push(
    step(
      r`Divide $P(x)$ entre $(${lin})$ (división sintética o larga). El cociente es un polinomio de grado $2$.`,
      r`P(x) = (${lin})(${quot})`,
      { prompt: r`Al dividir $P(x)$ entre $(${lin})$, ¿cuál es el coeficiente de $x$ en el cociente?`, answer: ans.num(k * b) },
    ),
    step(
      r`${k === 1 ? '' : `Saca el factor común $${k}$ del cociente. `}Los demás ceros salen de $${quad} = 0$. Calcula su discriminante: si es negativo, no hay más ceros reales.`,
      r`D = ${fmt.paren(b)}^{2} - 4(1)(${fmt.paren(c)}) = ${sol.D}`,
      { prompt: r`¿Cuánto vale el discriminante de $${quad}$?`, answer: ans.num(sol.D) },
    ),
    step(
      r`Usa la fórmula general con $\sqrt{${sol.D}} = ${sqrtNegTex(sol.m)}$ y divide cada término entre $2$.`,
      r`x = \frac{${-b} \pm ${sqrtNegTex(sol.m)}}{2} = ${sol.pm}`,
    ),
    step(
      r`Reúne los tres ceros (un polinomio de grado $3$ tiene exactamente $3$ ceros contando multiplicidad): uno real y dos complejos conjugados.`,
      r`x = ${fmt.num(root)}, \qquad x = ${sol.hi.tex}, \qquad x = ${sol.lo.tex}`,
    ),
  );
  return steps;
}

const num = (f: Frac): number => f.toNumber();

/* -------------------------------------------------------------------------- */
/*  Variante 1: cúbica                                                         */
/* -------------------------------------------------------------------------- */

function cubica(rng: Rng, level: Level): Problem {
  const q = level === 3 ? rng.pick([2, 3]) : 1;
  let p = rng.intNZ(-5, 5);
  for (let i = 0; i < 50 && q > 1 && p % q === 0; i++) p = rng.intNZ(-5, 5);
  if (q > 1 && p % q === 0) p = 1;
  const [b, c] = negQuad(rng, level === 1 ? 'perfecta' : 'general');
  const P = Poly.of(q, -p).mul(Poly.of(1, b, c));
  const root = Frac.of(p, q);
  const sol = solveNeg(1, b, c);

  return {
    variant: 'cubica',
    statement: r`Halla todos los ceros de $P(x) = ${P.toLatex('x')}$.${
      level === 1 ? r` Se sabe que $x = ${fmt.num(root)}$ es un cero.` : ''
    } Escribe el cero real y el cero no real con parte imaginaria positiva (el otro es su conjugado).`,
    answer: ans.multi([
      [r`Cero real, $x =$`, ans.frac(root)],
      [r`Cero no real con parte imaginaria positiva, $x =$`, sol.hi.answer],
    ]),
    answerLatex: r`x = ${fmt.num(root)}, \quad x = ${sol.hi.tex}, \quad x = ${sol.lo.tex}`,
    oracle: { kind: 'roots', lhs: P.toExpr(), rhs: '0', part: 0 },
    seconds: level === 1 ? 120 : level === 2 ? 180 : 240,
    hints: [
      level === 1
        ? r`Si $x = ${fmt.num(root)}$ es un cero, $(${fmt.linear(q, -p)})$ es un factor: divide $P(x)$ entre él.`
        : r`Busca un cero racional con el teorema de los ceros racionales y divide $P(x)$ entre el factor lineal que encuentres.`,
      r`El cociente es una cuadrática; si su discriminante es negativo, sus dos ceros son complejos conjugados.`,
    ],
    solution: cubicSteps(P, q, p, b, c, level === 1),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: cuártica                                                       */
/* -------------------------------------------------------------------------- */

function cuartica(rng: Rng, level: Level): Problem {
  if (level < 3) {
    // (x² − m²)(x² + n): cuadrática en x²
    const m = rng.int(1, 4);
    const n = rng.pick([1, 2, 3, 4, 5, 6, 7, 8, 9, 12]);
    const P = Poly.of(1, 0, -m * m).mul(Poly.of(1, 0, n));
    const im = radComplex(Frac.of(0), Frac.of(simplifyCoef(n).k), simplifyCoef(n).s);
    const mid = n - m * m;
    return {
      variant: 'cuartica',
      statement: r`Halla todos los ceros de $P(x) = ${P.toLatex('x')}$. Da los ceros reales y el cero no real con parte imaginaria positiva (hay otro, su opuesto).`,
      answer: ans.multi([
        [r`Ceros reales`, ans.set([m, -m], { label: 'x' })],
        [r`Cero no real con parte imaginaria positiva, $x =$`, im.answer],
      ]),
      answerLatex: r`x = \pm ${m}, \quad x = \pm ${im.tex}`,
      oracle: { kind: 'roots', lhs: P.toExpr(), rhs: '0', part: 0 },
      seconds: 150,
      hints: [
        r`Solo aparecen $x^4$ y $x^2$: llama $u = x^2$ y resuelve la cuadrática en $u$.`,
        r`Después regresa a $x$: cada valor de $u$ da dos valores de $x$ (con $\pm$); si $u$ es negativo, salen números imaginarios.`,
      ],
      solution: [
        step(
          r`El polinomio solo tiene potencias pares. Con $u = x^2$ queda una cuadrática en $u$; factorízala.`,
          r`${fmt.terms([[1, 'u^{2}'], [mid, 'u'], [-m * m * n, '']])} = (u - ${m * m})(u + ${n})`,
          { prompt: r`Con $u = x^2$, ¿cuánto vale $u$ en el primer factor, $u - ${m * m} = 0$?`, answer: ans.num(m * m) },
        ),
        step(
          r`Regresa a $x$: $x^2 = ${m * m}$ da dos ceros reales.`,
          r`x^{2} = ${m * m} \;\Rightarrow\; x = \pm ${m}`,
        ),
        step(
          r`Y $x^2 = -${n}$ da dos ceros imaginarios, porque $\sqrt{-${n}} = i\sqrt{${n}}$.`,
          r`x^{2} = -${n} \;\Rightarrow\; x = \pm ${sqrtNegTex(n)}`,
        ),
        step(
          r`Son $4$ ceros en total, como el grado de $P$: dos reales y dos complejos conjugados.`,
          r`x = ${m},\ -${m},\ ${im.tex},\ -${im.tex}`,
        ),
      ],
    };
  }

  // (x − r)(x − s)(x² + bx + c)
  const [r1, r2] = rng.distinctInts(2, -4, 4, [0]);
  const [b, c] = negQuad(rng, 'general');
  const Q1 = Poly.fromRoots([r1]).mul(Poly.fromRoots([r2]));
  const P = Q1.mul(Poly.of(1, b, c));
  const sol = solveNeg(1, b, c);
  const first = P.divmod(Poly.of(1, -r1)).q;
  const lo = Math.min(r1, r2);
  const hi = Math.max(r1, r2);
  return {
    variant: 'cuartica',
    statement: r`Halla todos los ceros de $P(x) = ${P.toLatex('x')}$. Da los dos ceros reales y el cero no real con parte imaginaria positiva (el otro es su conjugado).`,
    answer: ans.multi([
      [r`Ceros reales`, ans.set([lo, hi], { label: 'x' })],
      [r`Cero no real con parte imaginaria positiva, $x =$`, sol.hi.answer],
    ]),
    answerLatex: r`x = ${lo}, \quad x = ${hi}, \quad x = ${sol.hi.tex}, \quad x = ${sol.lo.tex}`,
    oracle: { kind: 'roots', lhs: P.toExpr(), rhs: '0', part: 0 },
    seconds: 300,
    hints: [
      r`Busca ceros racionales: como el coeficiente principal es $1$, los candidatos son los divisores del término constante, con ambos signos.`,
      r`Cada vez que encuentres un cero, divide: el grado baja. Cuando llegues a una cuadrática sin ceros reales, usa la fórmula general.`,
    ],
    solution: [
      step(
        r`Busca ceros racionales: los candidatos son los divisores de $${Math.abs(num(P.coef(0)))}$, con ambos signos. Al probar, $P(${r1}) = 0$ y $P(${r2}) = 0$.`,
        r`P(${r1}) = 0, \qquad P(${r2}) = 0`,
      ),
      step(
        r`Divide entre $(${fmt.linear(1, -r1)})$; el cociente es de grado $3$.`,
        r`P(x) = (${fmt.linear(1, -r1)})(${first.toLatex('x')})`,
        { prompt: r`¿Cuál es el término constante del cociente?`, answer: ans.num(num(first.coef(0))) },
      ),
      step(
        r`Divide ahora entre $(${fmt.linear(1, -r2)})$; queda una cuadrática.`,
        r`P(x) = (${fmt.linear(1, -r1)})(${fmt.linear(1, -r2)})(${fmt.quadratic(1, b, c)})`,
      ),
      step(
        r`En la cuadrática, $D = ${fmt.paren(b)}^2 - 4(${c}) = ${sol.D}$ es negativo: sus ceros son complejos. Con la fórmula general:`,
        r`x = \frac{${-b} \pm ${sqrtNegTex(sol.m)}}{2} = ${sol.pm}`,
        { prompt: r`¿Cuánto vale el discriminante de $${fmt.quadratic(1, b, c)}$?`, answer: ans.num(sol.D) },
      ),
      step(
        r`Los cuatro ceros (grado $4$) son:`,
        r`x = ${r1}, \quad x = ${r2}, \quad x = ${sol.hi.tex}, \quad x = ${sol.lo.tex}`,
      ),
    ],
  };
}

/** √n = k√s, con s sin cuadrados. */
function simplifyCoef(n: number): { k: number; s: number } {
  let k = 1;
  let s = n;
  for (let f = Math.floor(Math.sqrt(n)); f > 1; f--) {
    if (s % (f * f) === 0) {
      k = f;
      s = s / (f * f);
      break;
    }
  }
  return { k, s };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: factorización completa (opción múltiple)                       */
/* -------------------------------------------------------------------------- */

function factorizacion(rng: Rng, level: Level): Problem {
  const k = level === 3 ? rng.pick([2, 3]) : 1;
  const rr = rng.intNZ(-5, 5);
  const h = rng.intNZ(-3, 3);
  const n = rng.int(1, 3);
  const b = -2 * h;
  const c = h * h + n * n;
  const P = Poly.of(k, -k * rr).mul(Poly.of(1, b, c));
  const z = Cx.of(h, n);
  const zc = z.conj();
  const lead = k === 1 ? '' : `${k}`;
  const lin = (v: number): string => `(${fmt.linear(1, -v)})`;
  const cf = (w: Cx): string => `(x - ${w.paren()})`;
  const correct = r`$${lead}${lin(rr)}${cf(z)}${cf(zc)}$`;
  const sign1 = r`$${lead}${lin(-rr)}${cf(z)}${cf(zc)}$`;
  const sign2 = r`$${lead}${lin(rr)}${cf(Cx.of(-h, n))}${cf(Cx.of(-h, -n))}$`;
  const fourth = k === 1 ? r`$${lin(rr)}(${fmt.quadratic(1, b, c)})$` : r`$${lin(rr)}${cf(z)}${cf(zc)}$`;
  const opts = [correct, sign1, sign2, fourth];
  const given = level === 1;

  return {
    variant: 'factorizacion',
    statement: r`Factoriza $P(x) = ${P.toLatex('x')}$ por completo en factores lineales (con coeficientes complejos).${
      given ? r` Se sabe que $x = ${rr}$ es un cero.` : ''
    } ¿Cuál es la factorización?`,
    answer: ans.choice(opts, 0),
    seconds: level === 1 ? 150 : 210,
    hints: [
      given
        ? r`Divide $P(x)$ entre $(${fmt.linear(1, -rr)})$ y resuelve la cuadrática que queda.`
        : r`Busca un cero racional, divide y resuelve la cuadrática restante con la fórmula general.`,
      r`Si $a$ es un cero, el factor es $(x - a)$. Si el coeficiente principal no es $1$, hay que conservarlo como factor.`,
    ],
    solution: [
      ...cubicSteps(P, 1, rr, b, c, given),
      step(
        k === 1
          ? r`Cada cero $a$ aporta un factor $(x - a)$. Escribe los tres factores lineales.`
          : r`Cada cero $a$ aporta un factor $(x - a)$, y el coeficiente principal $${k}$ se conserva multiplicando todo.`,
        r`P(x) = ${lead}${lin(rr)}${cf(z)}${cf(zc)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: conteo de ceros                                                */
/* -------------------------------------------------------------------------- */

function conteo(rng: Rng, level: Level): Problem {
  interface F {
    tex: string;
    kind: 'lin' | 'quad';
    mult: number;
    disc?: string;
  }
  const factors: F[] = [];
  const power = (base: string, m: number): string => (m === 1 ? base : `${base}^{${m}}`);

  const [a1, a2] = rng.distinctInts(2, -5, 5, [0]);
  const m1 = level === 1 ? 1 : level === 2 ? rng.int(1, 3) : rng.int(2, 3);
  const m2 = level === 3 ? rng.int(1, 2) : 1;
  factors.push({ tex: power(`(${fmt.linear(1, -a1)})`, m1), kind: 'lin', mult: m1 });
  factors.push({ tex: power(`(${fmt.linear(1, -a2)})`, m2), kind: 'lin', mult: m2 });

  const c1 = rng.int(1, 9);
  const t1 = level === 3 ? rng.int(1, 2) : 1;
  factors.push({ tex: power(`(${fmt.quadratic(1, 0, c1)})`, t1), kind: 'quad', mult: t1, disc: r`D = 0^{2} - 4(${c1}) = ${-4 * c1}` });
  if (level >= 2) {
    const [d, e] = negQuad(rng, 'general');
    factors.push({ tex: `(${fmt.quadratic(1, d, e)})`, kind: 'quad', mult: 1, disc: r`D = ${fmt.paren(d)}^{2} - 4(${e}) = ${d * d - 4 * e}` });
  }
  const shuffled = rng.shuffle(factors);
  const expr = shuffled.map((f) => f.tex).join('');
  const reals = factors.filter((f) => f.kind === 'lin').reduce((s, f) => s + f.mult, 0);
  const non = factors.filter((f) => f.kind === 'quad').reduce((s, f) => s + 2 * f.mult, 0);
  const n = reals + non;
  const linDesc = factors
    .filter((f) => f.kind === 'lin')
    .map((f) => f.mult)
    .join(' + ');
  const quadDesc = factors
    .filter((f) => f.kind === 'quad')
    .map((f) => `2\\cdot ${f.mult}`)
    .join(' + ');

  return {
    variant: 'conteo',
    statement: r`El polinomio $P(x) = ${expr}$ tiene coeficientes reales. Contando multiplicidades, ¿cuántos ceros reales y cuántos ceros no reales tiene?`,
    answer: ans.multi([
      [r`Ceros reales`, ans.num(reals)],
      [r`Ceros no reales`, ans.num(non)],
    ]),
    answerLatex: r`${reals}\ \text{reales}, \quad ${non}\ \text{no reales}`,
    seconds: level === 1 ? 70 : 110,
    hints: [
      r`Un factor lineal $(x - a)^m$ aporta $m$ ceros reales. Un factor cuadrático sin ceros reales aporta $2$ ceros no reales por cada vez que aparece.`,
      r`Comprueba el discriminante de cada factor cuadrático para saber si tiene ceros reales.`,
    ],
    solution: [
      step(
        r`Los factores lineales $(x - a)^m$ dan ceros reales, y cada uno cuenta $m$ veces (su multiplicidad).`,
        r`\text{ceros reales} = ${linDesc} = ${reals}`,
        { prompt: r`¿Cuántos ceros reales hay, contando multiplicidad?`, answer: ans.num(reals) },
      ),
      step(
        r`En cada factor cuadrático, mira el discriminante: ${factors
          .filter((f) => f.kind === 'quad')
          .map((f) => `$${f.disc}$`)
          .join(' y ')}. ${factors.filter((f) => f.kind === 'quad').length === 1 ? 'Como es negativo, no tiene' : 'Como son negativos, no tienen'} ceros reales: cada uno aporta dos ceros complejos conjugados por cada vez que aparece.`,
        r`\text{ceros no reales} = ${quadDesc} = ${non}`,
      ),
      step(
        r`Comprueba con el teorema fundamental del álgebra: el número total de ceros es el grado de $P$.`,
        r`${reals} + ${non} = ${n}`,
        { prompt: r`¿Cuál es el grado de $P$?`, answer: ans.num(n) },
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'complejos/ceros-complejos',

  lesson: {
    intro: r`El **teorema fundamental del álgebra** dice que todo polinomio de grado $n \ge 1$ tiene exactamente $n$ ceros complejos, contando multiplicidades; por eso se puede factorizar por completo en $n$ factores lineales. Los ceros pueden ser reales o no reales, y en un polinomio con coeficientes reales los no reales vienen en parejas conjugadas. Se hallan con los ceros racionales, la división y la fórmula general.`,

    visual: {
      text: r`La curva \azul{azul} es $P(x) = (x - 1)(x^2 + 4)$, de grado $3$. Cruza el eje horizontal **una sola vez**, en el \verde{cero real $x = 1$}: la gráfica solo muestra los ceros reales. Pero el teorema dice que hay tres ceros; los otros dos no se ven en esta gráfica porque no son reales: son \rojo{$2i$ y $-2i$}, las soluciones de $x^2 + 4 = 0$.

$$P(x) = (x - \verde{1})(x - \rojo{2i})(x + \rojo{2i})$$

En el plano complejo (segunda figura) los tres ceros sí aparecen: el \verde{real} sobre el eje horizontal y los \rojo{imaginarios} como pareja simétrica respecto a él.`,
      figures: [
        {
          figure: graph({
            x: [-3, 3],
            y: [-20, 20],
            fns: [{ expr: '(x - 1)*(x^2 + 4)', color: 'azul' }],
            points: [{ x: 1, y: 0, color: 'verde', label: r`(1, 0)` }],
            alt: `Curva azul de una función cúbica que cruza el eje horizontal solo en el punto uno coma cero, marcado en verde.`,
          }),
          caption: r`Un polinomio de grado $3$ con un solo cruce: los otros dos ceros no son reales.`,
        },
        {
          figure: plane({
            x: [-3, 3],
            y: [-3, 3],
            points: [
              { x: 1, y: 0, color: 'verde', label: r`1` },
              { x: 0, y: 2, color: 'rojo', label: r`2i` },
              { x: 0, y: -2, color: 'rojo', label: r`-2i` },
            ],
            alt: `Plano complejo con un punto verde en uno sobre el eje real y dos puntos rojos en dos i y menos dos i sobre el eje imaginario.`,
          }),
          caption: r`Los tres ceros de $P$ en el plano complejo.`,
        },
      ],
    },

    auditory: {
      script:
        'Hay un resultado muy elegante en álgebra: el teorema fundamental. Dice que un polinomio de grado tres tiene exactamente tres ceros, uno de grado cuatro tiene cuatro, y así sucesivamente. Eso sí, hay que contar los ceros complejos y contar cada cero repetido tantas veces como se repita. ' +
        'Entonces, ¿por qué la gráfica de un polinomio a veces cruza el eje menos veces de lo esperado? Porque la gráfica solo muestra los ceros reales. Los ceros complejos están ahí, pero no se dibujan en el plano normal. ' +
        'Para encontrarlos, el camino es siempre el mismo. Primero buscas un cero racional con los candidatos. Después divides el polinomio entre ese factor, y el grado baja. Repites hasta quedarte con una cuadrática. Si su discriminante es negativo, usas la fórmula general y obtienes dos ceros complejos conjugados. ' +
        'Al final, escribes cada cero como un factor lineal: equis menos el cero. Y no olvides el coeficiente principal.',
      mnemonic: 'Grado n, n ceros; si los coeficientes son reales, los no reales vienen en parejas.',
      selfTalk: '¿Por qué la gráfica de un polinomio de grado cinco puede cruzar el eje solo una vez y aun así el polinomio tiene cinco ceros?',
    },

    reading: {
      text: r`**Teorema fundamental del álgebra.** Todo polinomio $P(x)$ de grado $n \ge 1$ con coeficientes complejos tiene al menos un cero complejo. En consecuencia, se factoriza como
$$P(x) = a(x - c_1)(x - c_2)\cdots(x - c_n),$$
donde $a$ es el coeficiente principal y $c_1, \dots, c_n$ son los ceros (complejos, no necesariamente distintos). Así, $P$ tiene exactamente $n$ ceros **contando multiplicidades**.

**Coeficientes reales.** Si los coeficientes de $P$ son reales, los ceros no reales aparecen en parejas conjugadas $a + bi$ y $a - bi$. Por eso, un polinomio de grado impar tiene al menos un cero real.

**Procedimiento para hallar todos los ceros.**

1. Busca ceros racionales con el teorema de los ceros racionales ($\frac{p}{q}$, con $p$ divisor del término constante y $q$ del coeficiente principal).
2. Divide entre el factor $(x - c)$ encontrado y repite con el cociente.
3. Cuando quede una cuadrática, usa la fórmula general; si $D < 0$, los dos ceros son complejos conjugados.
4. Escribe $P(x) = a(x - c_1)\cdots(x - c_n)$, sin olvidar el coeficiente principal $a$.

**Notas.**

- Una ecuación en $x^2$ (como $x^4 + \dots$) se resuelve con $u = x^2$ y luego se regresa a $x$.
- La gráfica solo muestra ceros reales: los ceros no reales no aparecen como cruces con el eje $x$.
- Un factor $x^2 + k$ con $k > 0$ no tiene ceros reales: sus ceros son $\pm i\sqrt{k}$.`,
      terms: [
        { term: 'Multiplicidad', def: r`Cuántas veces aparece un cero como factor $(x - c)$ en la factorización.` },
        { term: 'Cero no real', def: r`Cero de la forma $a + bi$ con $b \neq 0$.` },
        { term: 'Factorización completa', def: r`Escritura de $P$ como producto del coeficiente principal por $n$ factores lineales.` },
      ],
    },

    kinesthetic: {
      activity: r`La gráfica es $P(x) = (x - r)(x^2 + c)$. Mueve $r$ y observa cómo se desplaza el cruce con el eje $x$. Ahora mueve $c$: ¿cambia el número de cruces? **Predice** antes de mover. Luego escribe, para $r = 2$ y $c = 9$, los tres ceros de $P$ y su factorización completa. Compara con la lectura: ¿qué tiene que ver la parte imaginaria de los ceros complejos con $c$?`,
      explore: {
        params: [
          { name: 'r', label: 'r', min: -3, max: 3, step: 1, value: 1 },
          { name: 'c', label: 'c', min: 1, max: 9, step: 1, value: 4 },
        ],
        graph: graph({
          x: [-5, 5],
          y: [-30, 30],
          fns: [{ expr: '(x - r)*(x^2 + c)', color: 'azul' }],
          points: [{ x: 'r', y: 0, color: 'verde' }],
          alt: `Curva azul de una cúbica con un único cruce en el eje horizontal, marcado con un punto verde, que se mueve con el deslizador r.`,
        }),
        readouts: [
          { label: r`Cero real $r$`, expr: 'r', decimals: 0 },
          { label: r`Parte imaginaria de los otros dos ceros ($\pm\sqrt{c}\,i$)`, expr: 'sqrt(c)', decimals: 2 },
        ],
        prompt: r`El punto \verde{verde} es el único cero real. Los otros dos ceros, $\pm\sqrt{c}\,i$, no se dibujan en esta gráfica. ¿Cuántos cruces ves siempre?`,
      },
    },

    formulas: [
      r`P(x) = a(x - c_1)(x - c_2)\cdots(x - c_n)`,
      r`\text{grado } n \;\Rightarrow\; n \text{ ceros (con multiplicidad)}`,
      r`x^2 + k = 0 \;\Rightarrow\; x = \pm i\sqrt{k} \quad (k > 0)`,
    ],

    mistakes: [
      {
        wrong: r`«La gráfica de $P(x) = (x-1)(x^2+4)$ cruza el eje una vez, así que $P$ solo tiene un cero.»`,
        right: r`$P$ tiene tres ceros: $1$, $2i$ y $-2i$.`,
        why: r`La gráfica solo muestra los ceros reales. Los ceros complejos no son cruces con el eje $x$, pero igual cuentan: un polinomio de grado $3$ siempre tiene $3$ ceros.`,
      },
      {
        wrong: r`$x^2 + 4 = 0 \;\Rightarrow\; x = \pm 2$`,
        right: r`$x^2 + 4 = 0 \;\Rightarrow\; x = \pm 2i$`,
        why: r`$(\pm 2)^2 = 4$, no $-4$. Para $x^2 = -4$ la raíz es imaginaria: $\sqrt{-4} = 2i$.`,
      },
      {
        wrong: r`$P(x) = 2x^3 - \dots$ con ceros $1$, $2i$, $-2i$: $P(x) = (x - 1)(x - 2i)(x + 2i)$`,
        right: r`$P(x) = 2(x - 1)(x - 2i)(x + 2i)$`,
        why: r`Al factorizar por completo hay que conservar el coeficiente principal como factor. Sin él, el polinomio tendría coeficiente principal $1$.`,
      },
    ],

    realWorld: r`Los ceros complejos de un polinomio describen la estabilidad de sistemas físicos: en un puente, un circuito o un controlador automático, la parte imaginaria de un cero indica oscilaciones y la parte real, si estas crecen o se apagan.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const options: Variant[] = level === 1 ? ['cubica', 'factorizacion', 'conteo'] : [...VARIANTS];
    const v = (variant as Variant | undefined) ?? rng.pick(options);
    switch (v) {
      case 'cuartica':
        return cuartica(rng, level);
      case 'factorizacion':
        return factorizacion(rng, level);
      case 'conteo':
        return conteo(rng, level);
      default:
        return cubica(rng, level);
    }
  },
});
