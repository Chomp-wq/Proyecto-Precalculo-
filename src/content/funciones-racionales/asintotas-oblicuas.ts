/**
 * Funciones racionales: asíntotas oblicuas mediante la división de polinomios.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, Poly, gcd } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  lin, prod, coprime, fracTex, factoredFracTex, randPoly, addPolyTex, divTex,
} from './_funciones-racionales';

const VARIANTS = ['dividir', 'factorizado', 'clasificar'] as const;
type Variant = (typeof VARIANTS)[number];

/** `Q + R/D` en LaTeX, con el signo del resto bien puesto. */
function quotientPlusRemainder(Q: Poly, R: Poly, D: Poly): string {
  if (R.degree <= 0) {
    const neg = R.lead.sign() < 0;
    const a = R.lead.abs();
    const frac = a.isInt() ? r`\frac{${a.n}}{${D.toLatex()}}` : r`\frac{${a.n}}{${a.d}\left(${D.toLatex()}\right)}`;
    return r`${Q.toLatex()} ${neg ? '-' : '+'} ${frac}`;
  }
  return r`${Q.toLatex()} + \frac{${R.toLatex()}}{${D.toLatex()}}`;
}

interface Division {
  N: Poly;
  D: Poly;
  Q: Poly;
  R: Poly;
}

/** Primer término del cociente, `q₁ x`, en LaTeX y en sintaxis del motor. */
function firstTerm(N: Poly, D: Poly): { tex: string; expr: string; ratio: Frac } {
  const ratio = N.lead.div(D.lead);
  return { tex: fmt.coef(ratio, 'x'), expr: ex.coef(ratio, 'x'), ratio };
}

/** Pasos comunes: dividir, reescribir y concluir. */
function divisionSteps(d: Division) {
  const { N, D, Q, R } = d;
  const n = N.degree;
  const m = D.degree;
  const ft = firstTerm(N, D);
  const lead = (p: Poly): string => fmt.coef(p.lead, p.degree === 1 ? 'x' : `x^{${p.degree}}`);
  return [
    step(
      r`El grado del numerador ($${n}$) es exactamente uno más que el del denominador ($${m}$): por eso hay asíntota oblicua, y se obtiene dividiendo $N$ entre $D$. Empieza con los términos principales.`,
      r`\frac{${lead(N)}}{${lead(D)}} = ${ft.tex}`,
      { prompt: r`¿Cuál es el primer término del cociente?`, answer: ans.expr(ft.expr) },
    ),
    step(
      r`Continúa la división larga (multiplica, resta y repite) hasta que el resto tenga grado menor que el divisor. Así escribes el numerador como divisor por cociente más resto.`,
      r`${N.toLatex()} = \left(${D.toLatex()}\right)\left(${Q.toLatex()}\right) ${addPolyTex(R)}`,
      { prompt: r`¿Cuál es el cociente de la división?`, answer: ans.expr(Q.toExpr()) },
    ),
    step(
      r`Divide toda la igualdad entre $D(x)$ para separar la función en cociente más una fracción.`,
      r`f(x) = ${quotientPlusRemainder(Q, R, D)}`,
    ),
    step(
      r`Cuando $|x|$ es muy grande, la fracción del resto tiene mayor grado abajo que arriba y se acerca a $0$. Entonces $f(x)$ se parece cada vez más al cociente: esa recta es la asíntota oblicua.`,
      r`y = ${Q.toLatex()}`,
    ),
  ];
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: dividir                                                        */
/* -------------------------------------------------------------------------- */

function buildDivision(rng: Rng, level: Level): Division {
  for (let i = 0; i < 300; i++) {
    let D: Poly;
    let Q: Poly;
    let R: Poly;
    let N: Poly;
    if (level === 1) {
      const c = rng.intNZ(-5, 5);
      D = lin(c);
      Q = Poly.of(1, rng.intNZ(-6, 6));
      R = Poly.constant(rng.intNZ(-9, 9));
      N = Q.mul(D).add(R);
    } else if (level === 2) {
      const c = rng.intNZ(-5, 5);
      D = lin(c);
      Q = Poly.of(rng.intNZ(-4, 4, [1, -1]), rng.intNZ(-6, 6));
      R = Poly.constant(rng.intNZ(-9, 9));
      N = Q.mul(D).add(R);
    } else if (rng.bool()) {
      D = Poly.of(1, rng.int(-4, 4), rng.intNZ(-6, 6));
      Q = Poly.of(rng.intNZ(-3, 3), rng.intNZ(-5, 5));
      R = Poly.of(rng.int(-3, 3), rng.int(-5, 5));
      N = Q.mul(D).add(R);
    } else {
      const u = rng.pick([2, 3]);
      const v = rng.intNZ(-5, 5);
      D = Poly.of(u, v);
      N = Poly.of(rng.intNZ(-5, 5), rng.int(-6, 6), rng.intNZ(-6, 6));
      if (N.lead.n % u === 0 && rng.bool(0.8)) continue;
      const dm = N.divmod(D);
      Q = dm.q;
      R = dm.r;
    }
    if (R.isZero() || Q.degree !== 1 || Q.coef(0).isZero()) continue;
    if (N.degree !== D.degree + 1) continue;
    if (!coprime(N, D)) continue;
    return { N, D, Q, R };
  }
  const D = lin(2);
  const Q = Poly.of(1, 1);
  const R = Poly.constant(3);
  return { N: Q.mul(D).add(R), D, Q, R };
}

function dividir(rng: Rng, level: Level): Problem {
  const d = buildDivision(rng, level);
  const { N, D, Q } = d;
  return {
    variant: 'dividir',
    statement: r`Halla la asíntota oblicua de $f(x) = ${fracTex(N, D)}$. Escribe su ecuación en la forma $y = mx + b$.`,
    answer: ans.eq('y', Q.toExpr(), 'explicit'),
    seconds: level === 1 ? 90 : 150,
    hints: [
      r`El grado del numerador es uno más que el del denominador. Divide el numerador entre el denominador con división larga.`,
      r`La asíntota oblicua es $y = $ el cociente de la división; el resto no forma parte de la recta.`,
    ],
    solution: divisionSteps(d),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: numerador factorizado                                          */
/* -------------------------------------------------------------------------- */

function factorizado(rng: Rng, level: Level): Problem {
  let nf: Poly[] = [];
  let k = 1;
  let D = lin(1);
  let N = Poly.of(1);
  let Q = Poly.of(1);
  let R = Poly.of(1);
  for (let i = 0; i < 300; i++) {
    const [a, b, c] = rng.distinctInts(3, -5, 5);
    k = level === 1 ? 1 : rng.pick([2, 3, -1, -2]);
    nf = [lin(a), lin(b)];
    if (level === 3) {
      const u = rng.pick([2, 3]);
      const s = rng.intNZ(-5, 5);
      if (gcd(Math.abs(s), u) !== 1) continue;
      D = lin(Frac.of(s, u), u);
    } else {
      D = lin(c);
    }
    N = prod(nf, k);
    const dm = N.divmod(D);
    Q = dm.q;
    R = dm.r;
    if (R.isZero() || Q.degree !== 1 || Q.coef(0).isZero()) continue;
    break;
  }
  const expanded = N;
  const d: Division = { N, D, Q, R };
  const rest = divisionSteps(d);
  const factoredNum = nf.map((f) => `(${f.toLatex()})`).join('');
  const kTex = k === 1 ? '' : k === -1 ? '-' : String(k);

  return {
    variant: 'factorizado',
    statement: r`Halla la asíntota oblicua de $f(x) = ${factoredFracTex(k, nf, [D])}$. Escribe su ecuación en la forma $y = mx + b$.`,
    answer: ans.eq('y', Q.toExpr(), 'explicit'),
    seconds: level === 1 ? 110 : 160,
    hints: [
      r`Para dividir necesitas el numerador desarrollado: multiplica los factores primero.`,
      r`Luego divide el numerador entre el denominador; la asíntota oblicua es el cociente.`,
    ],
    solution: [
      step(
        r`Para poder dividir, desarrolla el numerador (multiplica los factores).`,
        r`${kTex}${factoredNum} = ${expanded.toLatex()}`,
        { prompt: r`¿Cuál es el numerador desarrollado?`, answer: ans.expr(expanded.toExpr(), { form: 'expanded' }) },
      ),
      ...rest,
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: reconocer qué asíntota tiene según los grados                  */
/* -------------------------------------------------------------------------- */

const factoredTexOf = (fs: Poly[], c: number): string => {
  const wrapAll = fs.length > 1 || c !== 1;
  const body = fs.length ? fs.map((f) => (f.toLatex() === 'x' || !wrapAll ? f.toLatex() : `(${f.toLatex()})`)).join('') : '1';
  return c === 1 ? body : c === -1 ? `-${body}` : `${c}${body}`;
};

function clasificar(rng: Rng, level: Level): Problem {
  const kind = rng.pick(['menor', 'igual', 'oblicua', 'ninguna'] as const);
  const m = level === 1 ? 1 : rng.int(1, level === 2 ? 2 : 3);
  const n = kind === 'menor' ? m - 1 : kind === 'igual' ? m : kind === 'oblicua' ? m + 1 : m + 2;
  const factored = level === 3 && n >= 1 && rng.bool(0.6);

  let N = Poly.of(1);
  let D = Poly.of(1, 1);
  let shown = '';
  for (let i = 0; i < 200; i++) {
    if (factored) {
      const roots = rng.distinctInts(n + m, -5, 5);
      const nf = roots.slice(0, n).map((z) => lin(z));
      const df = roots.slice(n).map((p) => lin(p));
      const c = rng.pick([1, 1, 2, -1, 3]);
      N = prod(nf, c);
      D = prod(df);
      shown = r`\dfrac{${factoredTexOf(nf, c)}}{${factoredTexOf(df, 1)}}`;
    } else {
      N = randPoly(rng, n, 5, 6);
      D = randPoly(rng, m, 5, 6);
      shown = fracTex(N, D);
    }
    // Los coeficientes principales no deben coincidir en valor absoluto (para que las opciones sean distintas).
    if (coprime(N, D) && !N.lead.abs().equals(D.lead.abs())) break;
  }
  const ratio = N.lead.div(D.lead);
  const optZero = r`Asíntota horizontal $y = 0$`;
  const optRatio = r`Asíntota horizontal $y = ${fmt.num(ratio)}$`;
  const optObl = r`Asíntota oblicua`;
  const optNone = r`Ninguna de las dos (ni horizontal ni oblicua)`;
  const correct = kind === 'menor' ? 0 : kind === 'igual' ? 1 : kind === 'oblicua' ? 2 : 3;
  const diff = n - m;

  return {
    variant: 'clasificar',
    statement: r`¿Qué asíntota no vertical tiene la gráfica de $f(x) = ${shown}$ en los extremos (cuando $|x|$ es muy grande)?`,
    answer: ans.choice([optZero, optRatio, optObl, optNone], correct, { fixedOrder: true }),
    seconds: 60,
    hints: [
      r`Compara el grado del numerador ($n$) con el del denominador ($m$)${factored ? ': cuenta los factores de cada uno' : ''}.`,
      r`$n < m$: horizontal $y = 0$. $n = m$: horizontal con el cociente de coeficientes principales. $n = m + 1$: oblicua. $n \geq m + 2$: ninguna recta.`,
    ],
    solution: [
      step(
        r`Calcula el grado del numerador, $n = ${n}$, y el del denominador, $m = ${m}$, y compáralos.`,
        r`n - m = ${n} - ${m} = ${diff}`,
        { prompt: r`¿Cuánto vale $n - m$ (grado del numerador menos grado del denominador)?`, answer: ans.num(diff) },
      ),
      step(
        kind === 'menor'
          ? r`Como $n < m$, el denominador manda: la fracción se acerca a $0$.`
          : kind === 'igual'
            ? r`Como $n = m$, hay empate: la fracción se acerca al cociente de los coeficientes principales, $${divTex(N.lead, D.lead)}$.`
            : kind === 'oblicua'
              ? r`Como $n = m + 1$, el numerador crece exactamente una potencia más rápido: la curva se acerca a una recta inclinada, que se halla dividiendo.`
              : r`Como $n \geq m + 2$, el cociente de la división tiene grado $2$ o más: la curva crece como una parábola (o una curva de mayor grado), no como una recta.`,
        kind === 'menor' ? r`y = 0` : kind === 'igual' ? r`y = ${fmt.num(ratio)}` : undefined,
      ),
      step(
        kind === 'menor'
          ? r`La respuesta es: asíntota horizontal $y = 0$.`
          : kind === 'igual'
            ? r`La respuesta es: asíntota horizontal $y = ${fmt.num(ratio)}$.`
            : kind === 'oblicua'
              ? r`La respuesta es: asíntota oblicua (no hay horizontal).`
              : r`La respuesta es: no tiene asíntota horizontal ni oblicua.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'funciones-racionales/asintotas-oblicuas',

  lesson: {
    intro: r`Cuando el grado del numerador es exactamente uno más que el del denominador, la gráfica no se acerca a una recta horizontal sino a una recta inclinada: la **asíntota oblicua** $y = mx + b$. Se encuentra dividiendo los polinomios: el cociente es la ecuación de la recta, y el resto, dividido entre el denominador, se hace cada vez más pequeño.`,

    visual: {
      text: r`Divide $x^{2} - 3$ entre $x - 1$ y obtienes cociente $x + 1$ y resto $-2$. Por eso
$$f(x) = \frac{x^{2} - 3}{x - 1} = \verde{x + 1} + \naranja{\frac{-2}{x - 1}}.$$
La recta \verde{verde punteada} $y = \verde{x + 1}$ es la asíntota oblicua. El sumando \naranja{naranja} se vuelve diminuto cuando $|x|$ es grande, así que la curva \azul{azul} se pega a la recta verde en los dos extremos. La recta \rojo{roja} es la asíntota vertical $x = 1$, que viene del denominador.

La tabla confirma que la diferencia entre $f(x)$ y la recta se achica a medida que $|x|$ crece.`,
      figures: [
        {
          figure: graph({
            x: [-6, 8],
            y: [-8, 10],
            fns: [
              { expr: '(x^2-3)/(x-1)', color: 'azul' },
              { expr: 'x+1', color: 'verde', dashed: true },
            ],
            vlines: [{ at: 1, color: 'rojo', dashed: true }],
            alt: `Curva azul con dos ramas separadas por una recta vertical punteada roja en x igual a uno. Una recta inclinada punteada verde, y igual a x más uno, a la que las dos ramas se acercan en los extremos.`,
          }),
          caption: r`Las ramas se acercan a la recta \verde{$y = x + 1$} cuando $x \to \infty$ y cuando $x \to -\infty$.`,
        },
        {
          figure: table({
            headers: [r`$x$`, r`$f(x)$`, r`$x + 1$`, 'Diferencia'],
            rows: [
              ['$10$', '$10.78$', '$11$', '$-0.22$'],
              ['$100$', '$100.98$', '$101$', '$-0.02$'],
              ['$1000$', '$1000.998$', '$1001$', '$-0.002$'],
              ['$-100$', '$-98.98$', '$-99$', '$0.02$'],
            ],
            alt: 'Tabla que compara la función con la recta y igual a x más uno en equis igual a diez, cien, mil y menos cien: la diferencia es cada vez más cercana a cero.',
          }),
          caption: r`La diferencia $f(x) - (x + 1) = \frac{-2}{x - 1}$ tiende a $0$.`,
        },
      ],
    },

    auditory: {
      script:
        'Cuando el numerador tiene un grado más que el denominador, la función no se acerca a una recta plana, sino a una recta inclinada. A esa recta se le llama asíntota oblicua. ' +
        'Para encontrarla se hace una división larga de polinomios: el numerador entre el denominador. El resultado tiene dos partes, un cociente y un resto. ' +
        'El cociente es una expresión de grado uno, es decir, una recta. Esa recta es la asíntota. ' +
        'Y el resto, ¿qué pasa con él? Va sobre el denominador, que tiene mayor grado, así que cuando equis se hace enorme, esa fracción se vuelve diminuta y casi desaparece. Por eso la curva se pega a la recta del cociente. ' +
        'Recuerda dos cosas. Primero, solo hay asíntota oblicua si el grado de arriba es exactamente uno más que el de abajo. Segundo, la asíntota es el cociente solo, sin el resto.',
      mnemonic: 'Una potencia de más arriba: divide. El cociente es la recta; el resto se desvanece.',
      selfTalk: 'Explica por qué, al dividir, la parte del resto no forma parte de la asíntota oblicua.',
    },

    reading: {
      text: r`**Definición.** La recta $y = mx + b$ con $m \neq 0$ es una **asíntota oblicua** de $f$ si
$$\lim_{x \to \infty} \big[f(x) - (mx + b)\big] = 0 \quad \text{o} \quad \lim_{x \to -\infty} \big[f(x) - (mx + b)\big] = 0.$$

**Condición.** Si $f = \dfrac{P}{Q}$ está simplificada, hay asíntota oblicua exactamente cuando $\operatorname{gr} P = \operatorname{gr} Q + 1$.

**Procedimiento.**

1. Verifica que el grado del numerador sea uno más que el del denominador.
2. Divide $P$ entre $Q$ (división larga): $P(x) = Q(x)\,S(x) + R(x)$, con $\operatorname{gr} R < \operatorname{gr} Q$.
3. Escribe $f(x) = S(x) + \dfrac{R(x)}{Q(x)}$.
4. Como $\dfrac{R(x)}{Q(x)} \to 0$ cuando $|x| \to \infty$, la asíntota oblicua es $y = S(x)$ (el cociente, sin el resto).

**Notas.**

- El cociente $S$ tiene grado $1$; su coeficiente principal es la pendiente $m$ y puede ser una fracción.
- Si el numerador está factorizado, desarróllalo antes de dividir.
- Una función racional no tiene a la vez asíntota horizontal y oblicua en el mismo extremo.
- Si $\operatorname{gr} P \geq \operatorname{gr} Q + 2$, el cociente tiene grado $2$ o más: la curva no se acerca a una recta.
- La gráfica puede cruzar su asíntota oblicua en valores intermedios de $x$.`,
      terms: [
        { term: 'Asíntota oblicua', def: r`Recta inclinada $y = mx + b$ ($m \neq 0$) a la que se acerca la gráfica cuando $|x|$ es muy grande.` },
        { term: 'Cociente y resto', def: r`Resultado de dividir $P$ entre $Q$: $P = Q \cdot S + R$ con el grado de $R$ menor que el de $Q$.` },
        { term: 'División larga', def: r`Algoritmo para dividir polinomios término a término, de mayor a menor grado.` },
      ],
    },

    kinesthetic: {
      activity: r`En $f(x) = m x + b + \dfrac{r}{x - 1}$ mueve $m$, $b$ y $r$. 1) Fija $m = 1$, $b = 1$ y $r = -2$ (la función de la lección) y comprueba que la curva se pega a la recta punteada. 2) Cambia $m$ y $b$: ¿qué le pasa a la recta punteada? ¿Y a la curva? 3) Cambia $r$: ¿qué cambia y qué NO cambia? 4) Pon $m = 0$: ¿qué tipo de asíntota queda? ¿Cuál es el grado del numerador en ese caso?`,
      explore: {
        params: [
          { name: 'm', label: 'm', min: -3, max: 3, step: 1, value: 1 },
          { name: 'b', label: 'b', min: -4, max: 4, step: 1, value: 1 },
          { name: 'r', label: 'r', min: -4, max: 4, step: 1, value: -2 },
        ],
        graph: graph({
          x: [-8, 8],
          y: [-12, 12],
          fns: [
            { expr: 'm*x + b + r/(x - 1)', color: 'azul' },
            { expr: 'm*x + b', color: 'verde', dashed: true },
          ],
          vlines: [{ at: 1, color: 'rojo', dashed: true }],
          alt: `Curva azul con una recta vertical punteada roja en x igual a uno y una recta punteada verde cuya pendiente y altura dependen de los deslizadores m y b.`,
        }),
        readouts: [
          { label: r`Pendiente de la asíntota ($m$)`, expr: 'm', decimals: 0 },
          { label: r`Ordenada de la asíntota ($b$)`, expr: 'b', decimals: 0 },
          { label: r`Resto sobre denominador en $x = 11$: $\frac{r}{10}$`, expr: 'r/10', decimals: 2 },
        ],
        prompt: r`La recta \verde{punteada} es el cociente $y = mx + b$; la curva \azul{azul} añade el término $\frac{r}{x - 1}$, que se vuelve pequeño cuando $|x|$ es grande.`,
      },
    },

    formulas: [
      r`P(x) = Q(x)\,S(x) + R(x), \qquad \operatorname{gr} R < \operatorname{gr} Q`,
      r`f(x) = S(x) + \dfrac{R(x)}{Q(x)}`,
      r`\text{asíntota oblicua: } y = S(x) \quad (\operatorname{gr} P = \operatorname{gr} Q + 1)`,
    ],

    mistakes: [
      {
        wrong: r`Para $f(x) = \dfrac{x^{2} + 1}{x - 1}$, la asíntota oblicua es $y = x$ (dividí $x^{2}$ entre $x$).`,
        right: r`$x^{2} + 1 = (x - 1)(x + 1) + 2$, así que la asíntota es $y = x + 1$.`,
        why: r`Dividir solo los primeros términos da la pendiente pero no la ordenada. Hay que completar la división larga para obtener todo el cociente.`,
      },
      {
        wrong: r`La asíntota oblicua de $\dfrac{x^{2} - 3}{x - 1}$ es $y = x + 1 - \dfrac{2}{x - 1}$.`,
        right: r`La asíntota oblicua es $y = x + 1$.`,
        why: r`Una asíntota oblicua es una recta. El término $\frac{-2}{x - 1}$ del resto desaparece cuando $|x|$ es grande y no forma parte de ella.`,
      },
      {
        wrong: r`$\dfrac{x^{3} + 1}{x - 1}$ tiene asíntota oblicua porque el numerador tiene mayor grado.`,
        right: r`No tiene asíntota oblicua: el cociente es de grado $2$.`,
        why: r`Hace falta que el grado del numerador sea **exactamente** uno más que el del denominador. Con dos o más de diferencia, la curva se parece a una parábola o a una curva de mayor grado, no a una recta.`,
      },
    ],

    realWorld: r`En economía, si el costo total es $C(x) = ax^{2} + bx + c$, el costo promedio $\frac{C(x)}{x} = ax + b + \frac{c}{x}$ tiene asíntota oblicua $y = ax + b$: para producciones grandes los costos fijos se diluyen y el costo promedio crece casi en línea recta.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'factorizado':
        return factorizado(rng, level);
      case 'clasificar':
        return clasificar(rng, level);
      default:
        return dividir(rng, level);
    }
  },
});

