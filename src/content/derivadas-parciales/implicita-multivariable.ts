/**
 * Derivación implícita con derivadas parciales: dy/dx = −F_x/F_y y ∂z/∂x = −F_x/F_z.
 */
import { defineTopic, r, ans, step, fmt, graph, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { d, mono, negRatio, toEx, toTex, value, wave, pd, type Ratio, type Term } from './_derivadas-parciales-b';

const VARIANTS = ['dydx', 'dz', 'en-un-punto', 'datos'] as const;
type Variant = (typeof VARIANTS)[number];

/** Ecuación `F = c` en LaTeX y la relación `F − c` en sintaxis del motor. */
interface Equation {
  /** F con la constante ya restada (para derivar). */
  lhs: Term[];
  c: number;
  tex: string;
  relation: string;
}

function equation(lhs: Term[], c: number): Equation {
  return { lhs, c, tex: `${toTex(lhs)} = ${c}`, relation: c === 0 ? toEx(lhs) : `${toEx(lhs)} - (${c})` };
}

/** `F(…) = lhs − c` en LaTeX. */
const bigF = (e: Equation): string => (e.c === 0 ? toTex(e.lhs) : `${toTex(e.lhs)} ${fmt.signed(-e.c)}`);

const posNZ = (rng: Rng): number => rng.int(1, 5);

/** `−num/den = resultado`, sin denominadores 1 ni repetir una fracción ya reducida. */
function minusChain(num: number, den: number, res: Frac): string {
  const raw = r`-\frac{${num}}{${den}}`;
  return den === 1 || raw === fmt.num(res) ? fmt.num(res) : `${raw} = ${fmt.num(res)}`;
}

/** ¿a = ±b? En ese caso invertir el cociente daría la misma respuesta. */
function sameUpToSign(a: Term[], b: Term[]): boolean {
  return toEx(a) === toEx(b) || toEx(a) === toEx(b.map((t) => ({ ...t, c: -t.c })));
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: dy/dx                                                          */
/* -------------------------------------------------------------------------- */

function curve(rng: Rng, level: Level): Equation {
  const p = rng.intNZ(-2, 2);
  const q = rng.intNZ(-2, 2);
  let f: Term[];
  if (level === 1) {
    f = [mono(posNZ(rng), 2, 0), mono(rng.intNZ(-3, 3), 1, 1), mono(posNZ(rng), 0, 2)];
  } else if (level === 2) {
    f = rng.pick([
      [mono(rng.intNZ(-3, 3), 2, 1), mono(posNZ(rng), 0, 3), mono(rng.intNZ(-5, 5), 1, 0)],
      [mono(posNZ(rng), 3, 0), mono(posNZ(rng), 0, 3), mono(rng.intNZ(-6, 6), 1, 1)],
      [mono(rng.intNZ(-3, 3), 1, 2), mono(posNZ(rng), 0, 3), mono(rng.intNZ(-4, 4), 2, 0)],
    ]);
  } else {
    // Con exponenciales: el exponente vale 0 en el punto usado para elegir la constante.
    const kind = rng.pick(['ey', 'exy', 'sin'] as const);
    if (kind === 'ey') {
      f = [wave(posNZ(rng), 'exp', [mono(1, 0, 1)]), mono(posNZ(rng), 2, 1), mono(rng.intNZ(-5, 5), 1, 0)];
      return equation(f, f[0]!.c + f[2]!.c * p);
    }
    if (kind === 'exy') {
      f = [wave(rng.intNZ(-3, 3), 'exp', [mono(1, 1, 1)]), mono(rng.intNZ(-5, 5), 1, 0), mono(posNZ(rng), 0, 3)];
      return equation(f, f[0]!.c + f[1]!.c * p);
    }
    f = [wave(rng.intNZ(-3, 3), 'sin', [mono(1, 1, 1)]), mono(rng.intNZ(-5, 5), 2, 0), mono(posNZ(rng), 0, 3)];
    return equation(f, f[1]!.c * p * p);
  }
  return equation(f, Math.round(value(f, { x: p, y: q })));
}

function dydx(rng: Rng, level: Level): Problem {
  let e = curve(rng, level);
  for (let i = 0; i < 60; i++) {
    const fx = d(e.lhs, 'x');
    const fy = d(e.lhs, 'y');
    // En el nivel 1 se pide una elipse (b² < 4ac) para que la curva no degenere.
    const ellipse = level !== 1 || (e.c > 0 && e.lhs.length === 3 && e.lhs[1]!.c ** 2 < 4 * e.lhs[0]!.c * e.lhs[2]!.c);
    if (fx.length && fy.length && !sameUpToSign(fx, fy) && (level === 3 || e.c !== 0) && ellipse) break;
    e = curve(rng, level);
  }
  const fx = d(e.lhs, 'x');
  const fy = d(e.lhs, 'y');
  const res = negRatio(fx, fy);
  const flipped = negRatio(fy, fx);

  return {
    variant: 'dydx',
    statement: r`La ecuación $${e.tex}$ define a $y$ como función de $x$. Halla $\dfrac{dy}{dx}$ (en términos de $x$ y $y$).`,
    answer: ans.implicit(res.ex, e.relation, { vars: ['x', 'y'] }),
    oracle: { kind: 'implicit', relation: e.relation, wrt: 'x' },
    answerLatex: r`\frac{dy}{dx} = ${res.tex}`,
    traps: [
      { answer: `-(${res.ex})`, message: r`Falta (o sobra) el signo menos: $\frac{dy}{dx} = -\frac{F_x}{F_y}$.` },
      { answer: flipped.ex, message: r`El cociente está al revés: arriba va $F_x$ y abajo $F_y$.` },
    ],
    seconds: level === 1 ? 70 : level === 2 ? 100 : 130,
    hints: [r`Pasa todo a un lado, llama $F(x, y)$ a esa expresión y usa $\frac{dy}{dx} = -\frac{F_x}{F_y}$.`],
    solution: [
      step(r`Deja la ecuación igualada a cero y nombra $F$ a la expresión.`, r`F(x, y) = ${bigF(e)} = 0`),
      step(r`Deriva $F$ respecto a $x$, con $y$ constante.`, r`F_x = ${toTex(fx)}`, {
        prompt: r`¿Cuánto vale $F_x$?`,
        answer: ans.expr(toEx(fx), { vars: ['x', 'y'] }),
      }),
      step(r`Deriva $F$ respecto a $y$, con $x$ constante.`, r`F_y = ${toTex(fy)}`),
      step(
        r`Aplica $\frac{dy}{dx} = -\frac{F_x}{F_y}$ y simplifica. Vale donde $F_y \neq 0$.`,
        r`\frac{dy}{dx} = ${res.tex}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: ∂z/∂x o ∂z/∂y                                                 */
/* -------------------------------------------------------------------------- */

function surface(rng: Rng, level: Level): Equation {
  if (level === 1) {
    const f = [mono(posNZ(rng), 2, 0, 0), mono(posNZ(rng), 0, 2, 0), mono(posNZ(rng), 0, 0, 2)];
    return equation(f, rng.int(20, 60));
  }
  if (level === 2) {
    const f = rng.pick([
      [mono(rng.intNZ(-4, 4), 2, 0, 1), mono(posNZ(rng), 0, 1, 3), mono(rng.intNZ(-5, 5), 1, 1, 0)],
      [mono(posNZ(rng), 0, 0, 3), mono(rng.intNZ(-4, 4), 1, 1, 1), mono(rng.intNZ(-5, 5), 2, 0, 0)],
      [mono(rng.intNZ(-4, 4), 1, 0, 2), mono(rng.intNZ(-4, 4), 0, 2, 1), mono(posNZ(rng), 3, 0, 0)],
    ]);
    return equation(f, rng.intNZ(-9, 9));
  }
  const kind = rng.pick(['ez', 'exz', 'sin'] as const);
  if (kind === 'ez') {
    const f = [wave(posNZ(rng), 'exp', [mono(1, 0, 0, 1)]), mono(posNZ(rng), 2, 0, 1), mono(rng.intNZ(-5, 5), 1, 1, 0)];
    return equation(f, rng.int(1, 9));
  }
  if (kind === 'exz') {
    const f = [wave(rng.intNZ(-3, 3), 'exp', [mono(1, 1, 0, 1)]), mono(posNZ(rng), 0, 0, 3), mono(rng.intNZ(-4, 4), 0, 2, 0)];
    return equation(f, rng.intNZ(-9, 9));
  }
  const f = [wave(rng.intNZ(-3, 3), 'sin', [mono(1, 0, 1, 1)]), mono(posNZ(rng), 0, 0, 3), mono(rng.intNZ(-4, 4), 2, 0, 0)];
  return equation(f, rng.intNZ(-9, 9));
}

const IMPLICIT_VARS = ['x', 'y', 'z'];

function partialSteps(e: Equation, v: 'x' | 'y', res: Ratio) {
  const fv = d(e.lhs, v);
  const fz = d(e.lhs, 'z');
  return [
    step(r`Deja la ecuación igualada a cero: $F(x, y, z) = 0$.`, r`F = ${bigF(e)}`),
    step(r`Deriva $F$ respecto a $${v}$, tratando las otras dos variables como constantes (incluida $z$).`, r`F_{${v}} = ${toTex(fv)}`, {
      prompt: r`¿Cuánto vale $F_{${v}}$?`,
      answer: ans.expr(toEx(fv), { vars: IMPLICIT_VARS }),
    }),
    step(r`Deriva $F$ respecto a $z$, con $x$ y $y$ constantes.`, r`F_z = ${toTex(fz)}`),
    step(
      r`Aplica $${pd('z', v)} = -\frac{F_{${v}}}{F_z}$ y simplifica. Vale donde $F_z \neq 0$.`,
      r`${pd('z', v)} = ${res.tex}`,
    ),
  ];
}

function dz(rng: Rng, level: Level): Problem {
  const v = rng.pick(['x', 'y'] as const);
  let e = surface(rng, level);
  for (let i = 0; i < 40 && (!d(e.lhs, v).length || sameUpToSign(d(e.lhs, v), d(e.lhs, 'z'))); i++) e = surface(rng, level);
  const fv = d(e.lhs, v);
  const fz = d(e.lhs, 'z');
  const res = negRatio(fv, fz);
  return {
    variant: 'dz',
    statement: r`La ecuación $${e.tex}$ define a $z$ como función de $x$ y $y$. Halla $${pd('z', v)}$ (en términos de $x$, $y$ y $z$).`,
    answer: ans.implicit(res.ex, e.relation, { solveFor: 'z', vars: IMPLICIT_VARS }),
    oracle: { kind: 'implicit', relation: e.relation, wrt: v, dep: 'z' },
    answerLatex: r`${pd('z', v)} = ${res.tex}`,
    traps: [
      { answer: `-(${res.ex})`, message: r`Revisa el signo: $${pd('z', v)} = -\frac{F_{${v}}}{F_z}$.` },
      { answer: negRatio(fz, fv).ex, message: r`El cociente está al revés: abajo siempre va $F_z$, la derivada respecto a la función que buscas.` },
    ],
    seconds: level === 1 ? 70 : level === 2 ? 110 : 140,
    hints: [r`Llama $F(x, y, z)$ a todo lo que queda al igualar a cero y usa $${pd('z', v)} = -\frac{F_{${v}}}{F_z}$.`],
    solution: partialSteps(e, v, res),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: valor en un punto                                              */
/* -------------------------------------------------------------------------- */

function enUnPunto(rng: Rng, level: Level): Problem {
  const v = rng.pick(['x', 'y'] as const);
  let lhs: Term[] = [mono(1, 2, 0, 0), mono(1, 0, 2, 0), mono(1, 0, 0, 2)];
  let P = { x: 1, y: 2, z: 2 };
  for (let i = 0; i < 100; i++) {
    const at = { x: rng.intNZ(-3, 3), y: rng.intNZ(-3, 3), z: rng.intNZ(-3, 3) };
    let f: Term[];
    if (level === 1) {
      f = [mono(rng.int(1, 3), 2, 0, 0), mono(rng.int(1, 3), 0, 2, 0), mono(rng.int(1, 3), 0, 0, 2)];
    } else if (level === 2) {
      f = [mono(rng.intNZ(-3, 3), 1, 0, 2), mono(rng.intNZ(-3, 3), 0, 1, 1), mono(rng.intNZ(-3, 3), 2, 1, 0), mono(1, 0, 0, 3)];
      at.z = rng.intNZ(-2, 2);
    } else {
      // z = 0: la exponencial vale 1.
      at.z = 0;
      f = [wave(rng.intNZ(-4, 4), 'exp', [mono(1, 1, 0, 1)]), mono(rng.intNZ(-4, 4), 0, 1, 1), mono(rng.intNZ(-3, 3), 2, 1, 0), mono(rng.intNZ(-3, 3), 0, 2, 0)];
    }
    const num = Math.round(value(d(f, v), at));
    const den = Math.round(value(d(f, 'z'), at));
    if (num !== 0 && den !== 0 && Math.abs(num) !== Math.abs(den)) {
      lhs = f;
      P = at;
      break;
    }
  }
  const e = equation(lhs, Math.round(value(lhs, P)));
  const fv = d(e.lhs, v);
  const fz = d(e.lhs, 'z');
  const num = Math.round(value(fv, P));
  const den = Math.round(value(fz, P));
  const res = Frac.of(-num, den);
  const point = `(${P.x}, ${P.y}, ${P.z})`;
  const traps = [
    { q: Frac.of(num, den), message: r`Revisa el signo: $${pd('z', v)} = -\frac{F_{${v}}}{F_z}$.` },
    { q: Frac.of(-den, num), message: r`El cociente está al revés: abajo va $F_z$.` },
  ].filter((t) => !t.q.equals(res));

  return {
    variant: 'en-un-punto',
    statement: r`La ecuación $${e.tex}$ define a $z$ como función de $x$ y $y$ cerca del punto $${point}$. Calcula $${pd('z', v)}$ en ese punto. Escribe tu respuesta como entero o fracción simplificada.`,
    answer: ans.frac(res.n, res.d),
    oracle: { kind: 'value', expr: `-(${toEx(fv)})/(${toEx(fz)})`, at: P },
    traps: traps.map((t) => ({ answer: t.q.toExpr(), message: t.message })),
    seconds: level === 1 ? 80 : level === 2 ? 120 : 150,
    hints: [r`Halla $F_{${v}}$ y $F_z$, sustituye el punto en ambas y divide, sin olvidar el signo menos.`],
    solution: [
      step(r`Deja la ecuación igualada a cero: $F(x, y, z) = 0$.`, r`F = ${bigF(e)}`),
      step(r`Deriva $F$ respecto a $${v}$ y respecto a $z$.`, r`F_{${v}} = ${toTex(fv)}, \qquad F_z = ${toTex(fz)}`),
      step(r`Sustituye el punto $${point}$ en las dos derivadas.`, r`F_{${v}} = ${num}, \qquad F_z = ${den}`, {
        prompt: r`¿Cuánto vale $F_z$ en el punto?`,
        answer: ans.num(den),
      }),
      step(r`Forma el cociente con el signo menos y simplifica.`, r`${pd('z', v)} = -\frac{F_{${v}}}{F_z} = ${minusChain(num, den, res)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: a partir de los valores de las parciales de F                  */
/* -------------------------------------------------------------------------- */

function datos(rng: Rng, level: Level): Problem {
  const vals = rng.distinctInts(3, -9, 9, [0]) as [number, number, number];
  const [a, b, c] = vals;
  const p = [rng.int(-5, 5), rng.int(-5, 5), rng.int(-5, 5)];
  if (level === 1) {
    const point = fmt.point(p[0]!, p[1]!);
    const res = Frac.of(-a, b);
    const traps = [
      { q: res.neg(), message: r`Falta el signo menos de la fórmula.` },
      { q: Frac.of(-b, a), message: r`El cociente está al revés: es $-\frac{F_x}{F_y}$.` },
    ].filter((t) => !t.q.equals(res));
    return {
      variant: 'datos',
      statement: r`La ecuación $F(x, y) = 0$ define a $y$ como función de $x$ cerca de $${point}$, y $F$ tiene derivadas continuas. Se sabe que $F_x${point} = ${a}$ y $F_y${point} = ${b}$. Calcula $\dfrac{dy}{dx}$ en ese punto.`,
      answer: ans.frac(res.n, res.d),
      oracle: { kind: 'value', expr: `-(${a})/(${b})` },
      traps: traps.map((t) => ({ answer: t.q.toExpr(), message: t.message })),
      seconds: 40,
      hints: [r`$\frac{dy}{dx} = -\frac{F_x}{F_y}$.`],
      solution: [
        step(r`Como $F_y \neq 0$ en el punto, se puede usar la fórmula de derivación implícita.`, r`\frac{dy}{dx} = -\frac{F_x}{F_y}`),
        step(r`Sustituye los valores y simplifica.`, r`\frac{dy}{dx} = ${minusChain(a, b, res)}`),
      ],
    };
  }
  // Nivel 2: z = z(x, y). Nivel 3: x = x(y, z).
  const solve = level === 2 ? 'z' : 'x';
  const [u, w] = level === 2 ? (['x', 'y'] as const) : (['y', 'z'] as const);
  const partial: Record<string, number> = { x: a, y: b, z: c };
  const point = `(${p.join(', ')})`;
  const r1 = Frac.of(-partial[u]!, partial[solve]!);
  const r2 = Frac.of(-partial[w]!, partial[solve]!);
  return {
    variant: 'datos',
    statement: r`La ecuación $F(x, y, z) = 0$ define a $${solve}$ como función de $${u}$ y $${w}$ cerca de $P${point}$, y $F$ tiene derivadas continuas. En $P$ se tiene $F_x = ${a}$, $F_y = ${b}$ y $F_z = ${c}$. Calcula $${pd(solve, u)}$ y $${pd(solve, w)}$ en $P$.`,
    answer: ans.multi([
      [r`$${pd(solve, u)} =$`, ans.frac(r1.n, r1.d)],
      [r`$${pd(solve, w)} =$`, ans.frac(r2.n, r2.d)],
    ]),
    oracle: [
      { kind: 'value', expr: `-(${partial[u]})/(${partial[solve]})`, part: 0 },
      { kind: 'value', expr: `-(${partial[w]})/(${partial[solve]})`, part: 1 },
    ],
    seconds: level === 2 ? 60 : 80,
    hints: [r`Abajo va la derivada de $F$ respecto a la variable que es función de las otras (aquí $${solve}$).`],
    solution: [
      step(r`La variable dependiente es $${solve}$: su parcial de $F$ va en el denominador de las dos fórmulas.`, r`${pd(solve, u)} = -\frac{F_{${u}}}{F_{${solve}}}, \qquad ${pd(solve, w)} = -\frac{F_{${w}}}{F_{${solve}}}`),
      step(r`Sustituye para la primera.`, r`${pd(solve, u)} = ${minusChain(partial[u]!, partial[solve]!, r1)}`, {
        prompt: r`¿Cuánto vale $F_{${solve}}$, el denominador?`,
        answer: ans.num(partial[solve]!),
      }),
      step(r`Sustituye para la segunda.`, r`${pd(solve, w)} = ${minusChain(partial[w]!, partial[solve]!, r2)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Lección                                                                    */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'derivadas-parciales/implicita-multivariable',

  lesson: {
    intro: r`Una ecuación como $x^{2} + y^{2} + z^{2} = 9$ define a $z$ en función de $x$ y $y$ sin despejarla. Con derivadas parciales, la derivación implícita se vuelve un cociente: pasas todo a un lado, lo llamas $F$ y obtienes $\frac{dy}{dx}$ o $\frac{\partial z}{\partial x}$ derivando $F$. Es más rápido que derivar término a término y despejar.`,

    visual: {
      text: r`En la primera figura, el círculo $F = x^{2} + y^{2} - 25 = 0$. En el \rojo{punto} $(3, 4)$, la flecha \naranja{naranja} apunta en la dirección $\langle F_x, F_y \rangle = \langle 6, 8 \rangle$ y es perpendicular a la \verde{tangente}. Por eso la pendiente de la tangente es

$$\verde{\frac{dy}{dx}} = -\frac{\naranja{F_x}}{\naranja{F_y}} = -\frac{3}{4}$$

La segunda figura corta la esfera $x^{2} + y^{2} + z^{2} = 9$ con el plano $y = 2$. La pendiente de la tangente en $(1, 2, 2)$ es $\frac{\partial z}{\partial x} = -\frac{x}{z} = -\frac{1}{2}$.`,
      figures: [
        {
          figure: graph({
            x: [-7, 8],
            y: [-6, 8],
            equalAspect: true,
            implicit: [{ expr: 'x^2 + y^2 - 25', color: 'azul' }],
            fns: [{ expr: '4 - (3/4)*(x - 3)', color: 'verde' }],
            segments: [{ from: [3, 4], to: [4.8, 6.4], color: 'naranja', arrow: true }],
            points: [{ x: 3, y: 4, color: 'rojo', label: r`(3, 4)` }],
            alt: 'Un círculo azul de radio cinco con una recta tangente verde en el punto tres, cuatro, y una flecha naranja que sale del punto hacia afuera, perpendicular a la tangente.',
          }),
          caption: r`La flecha de las parciales es perpendicular a la curva.`,
        },
        {
          figure: graph({
            x: [-3, 4],
            y: [-1, 4],
            equalAspect: true,
            fns: [
              { expr: 'sqrt(5 - x^2)', color: 'azul', domain: [-2.236, 2.236] },
              { expr: '2 - (1/2)*(x - 1)', color: 'verde' },
            ],
            points: [{ x: 1, y: 2, color: 'rojo', label: r`x = 1,\ z = 2` }],
            xLabel: 'x',
            yLabel: 'z',
            alt: 'El corte de la esfera es un semicírculo azul; en el punto de equis igual a uno y zeta igual a dos tiene una tangente verde que baja.',
          }),
          caption: r`Con $y = 2$ fija, $\frac{\partial z}{\partial x}$ es la pendiente del corte.`,
        },
      ],
    },

    auditory: {
      script:
        'A veces una ecuación mezcla las variables y despejar una de ellas es incómodo o imposible. Aun así puedes saber cómo cambia. ' +
        'Primero pasa todo a un mismo lado, de modo que quede algo igual a cero, y a ese algo llámalo efe. Si te mueves sin salirte de la ecuación, efe no cambia: se queda en cero. ' +
        'El cambio que provoca equis debe compensarse exactamente con el cambio que provoca la otra variable. De ahí sale la fórmula, con un signo menos. ' +
        'Para la derivada de ye respecto de equis: menos la parcial de efe respecto de equis, entre la parcial de efe respecto de ye. ' +
        'Para zeta: cambia el denominador por la parcial respecto de zeta. Recuerda el truco: abajo siempre va la parcial respecto de la variable que quieres ver como función. ' +
        'Y al derivar efe, trata todas las demás variables como constantes, incluida zeta.',
      mnemonic: 'Menos, y abajo la que depende.',
      selfTalk: '¿Por qué aparece un signo menos en la fórmula y por qué al calcular la parcial de efe respecto de equis no derivas zeta?',
    },

    reading: {
      text: r`**Dos variables.** Si $F(x, y) = 0$ define a $y = y(x)$, $F$ tiene parciales continuas y $F_y \neq 0$, entonces al derivar $F(x, y(x)) = 0$ con la regla de la cadena: $F_x + F_y\,\frac{dy}{dx} = 0$. Por tanto

$$\frac{dy}{dx} = -\frac{F_x}{F_y}.$$

**Tres variables.** Si $F(x, y, z) = 0$ define a $z = z(x, y)$ y $F_z \neq 0$:

$$\frac{\partial z}{\partial x} = -\frac{F_x}{F_z}, \qquad \frac{\partial z}{\partial y} = -\frac{F_y}{F_z}.$$

**Procedimiento.**

1. Escribe la ecuación como $F = 0$.
2. Calcula las parciales de $F$, tratando las demás variables como independientes.
3. Forma el cociente con el signo menos.
4. Si piden un valor, sustituye un punto que cumpla la ecuación.

**Notas.** El resultado puede depender de la función $z$ y puede escribirse de varias formas equivalentes usando la ecuación original.`,
      terms: [
        { term: 'Función implícita', def: r`Función determinada por una ecuación sin estar despejada.` },
        { term: 'Variable dependiente', def: r`La que se considera función de las otras; su parcial de $F$ va en el denominador.` },
      ],
    },

    kinesthetic: {
      activity: r`En el círculo de radio $5$, mueve $a$ para recorrer la mitad superior. **Antes** de mirar la lectura, calcula $-\frac{F_x}{F_y} = -\frac{x}{y}$ en tu punto y predice si la tangente sube o baja. Encuentra dónde la pendiente es cero. Luego acerca $a$ a $5$ o a $-5$ y explica qué le pasa a $F_y$.`,
      explore: {
        params: [{ name: 'a', label: 'a', min: -4.5, max: 4.5, step: 0.5, value: 3 }],
        graph: graph({
          x: [-8, 8],
          y: [-6, 12],
          equalAspect: true,
          implicit: [{ expr: 'x^2 + y^2 - 25', color: 'azul' }],
          fns: [{ expr: 'sqrt(25 - a^2) - a/sqrt(25 - a^2)*(x - a)', color: 'verde' }],
          points: [{ x: 'a', y: 'sqrt(25 - a^2)', color: 'rojo' }],
          alt: 'Un círculo de radio cinco con la recta tangente en un punto móvil de su mitad superior.',
        }),
        readouts: [
          { label: r`$y$ del punto`, expr: 'sqrt(25 - a^2)', decimals: 2 },
          { label: r`$\frac{dy}{dx} = -x/y$`, expr: '-a/sqrt(25 - a^2)', decimals: 2 },
        ],
        prompt: r`La recta \verde{verde} tiene pendiente $-F_x/F_y$.`,
      },
    },

    formulas: [
      r`\frac{dy}{dx} = -\frac{F_x}{F_y}`,
      r`\frac{\partial z}{\partial x} = -\frac{F_x}{F_z}, \quad \frac{\partial z}{\partial y} = -\frac{F_y}{F_z}`,
    ],

    mistakes: [
      {
        wrong: r`$\dfrac{dy}{dx} = \dfrac{F_x}{F_y}$`,
        right: r`$\dfrac{dy}{dx} = -\dfrac{F_x}{F_y}$`,
        why: r`El signo sale de despejar $F_x + F_y\,y' = 0$.`,
      },
      {
        wrong: r`Al calcular $F_x$, derivar también $z$ como función de $x$.`,
        right: r`En $F_x$, tanto $y$ como $z$ son constantes.`,
        why: r`La fórmula ya toma en cuenta que $z$ depende de $x$; si lo derivas dentro de $F_x$ lo cuentas dos veces.`,
      },
      {
        wrong: r`Usar $F = x^{2} + y^{2}$ sin pasar las variables del otro lado: para $x^{2} + y^{2} = 3xy$.`,
        right: r`$F = x^{2} + y^{2} - 3xy$`,
        why: r`Todos los términos con variables deben estar en $F$ antes de derivar.`,
      },
    ],

    realWorld: r`Las ecuaciones de estado de los gases relacionan presión, volumen y temperatura de forma implícita; con estas fórmulas se calcula cómo cambia una cuando varía otra.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'dydx':
        return dydx(rng, level);
      case 'dz':
        return dz(rng, level);
      case 'en-un-punto':
        return enUnPunto(rng, level);
      default:
        return datos(rng, level);
    }
  },
});
