/**
 * Funciones racionales: dominio, intersecciones con los ejes y huecos.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, Poly, gcd } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  fr, lin, prod, coprime, rfExpr, fracTex, factoredTex, factoredFracTex, domainFromExcluded, sortFr, divTex,
} from './_funciones-racionales';

const VARIANTS = ['dominio', 'interceptos', 'hueco'] as const;
type Variant = (typeof VARIANTS)[number];

/** Factor `u·x − s` con raíz fraccionaria s/u (u ∈ {2, 3}, s coprimo con u). */
function fracFactor(rng: Rng): { factor: Poly; root: Frac } {
  const u = rng.pick([2, 3]);
  let s = rng.intNZ(-5, 5);
  for (let i = 0; i < 50 && gcd(Math.abs(s), u) !== 1; i++) s = rng.intNZ(-5, 5);
  if (gcd(Math.abs(s), u) !== 1) s = 1;
  const root = Frac.of(s, u);
  return { factor: lin(root, u), root };
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: dominio                                                        */
/* -------------------------------------------------------------------------- */

function dominio(rng: Rng, level: Level): Problem {
  let num = Poly.of(1, 1);
  let den = Poly.of(1, -1);
  let denFactors: Poly[] = [];
  let denLead = fr(1);
  let excluded: Frac[] = [];
  let kind: 'lineal' | 'dos-raices' | 'cubico' | 'cuadratico-irreducible' | 'sin-raices' = 'lineal';
  let k = 0; // x^2 + k irreducible

  for (let i = 0; i < 200; i++) {
    if (level === 1) {
      kind = 'lineal';
      const a = rng.intNZ(-7, 7);
      denFactors = [lin(a)];
      denLead = fr(1);
      excluded = [fr(a)];
      num = Poly.of(rng.intNZ(-4, 4), rng.int(-6, 6));
    } else if (level === 2) {
      kind = 'dos-raices';
      let [a, b] = rng.distinctInts(2, -6, 6);
      if (rng.bool(0.25)) {
        a = rng.intNZ(1, 6);
        b = -a;
      }
      denFactors = [lin(a), lin(b)];
      denLead = fr(1);
      excluded = [fr(a), fr(b)];
      const t = rng.next();
      num = t < 0.15 ? Poly.constant(rng.pick([2, 3, 5, -1, -2, -4])) : t < 0.65 ? Poly.of(rng.intNZ(-3, 3), rng.int(-6, 6)) : Poly.of(rng.intNZ(-2, 2), rng.int(-4, 4), rng.int(-6, 6));
    } else {
      const t = rng.next();
      if (t < 0.35) {
        kind = 'dos-raices';
        const { factor, root } = fracFactor(rng);
        let b = rng.intNZ(-6, 6);
        if (fr(b).equals(root)) b += 1;
        denFactors = [factor, lin(b)];
        denLead = fr(1);
        excluded = [root, fr(b)];
      } else if (t < 0.6) {
        kind = 'cubico';
        const a = rng.intNZ(2, 5);
        denFactors = [Poly.x(), lin(a), lin(-a)];
        denLead = fr(1);
        excluded = [fr(0), fr(a), fr(-a)];
      } else if (t < 0.85) {
        kind = 'cuadratico-irreducible';
        k = rng.int(1, 9);
        const a = rng.intNZ(-5, 5);
        denFactors = [Poly.of(1, 0, k), lin(a)];
        denLead = fr(1);
        excluded = [fr(a)];
      } else {
        kind = 'sin-raices';
        k = rng.pick([1, 4, 9, 2, 3, 5, 6, 10]);
        denFactors = [Poly.of(1, 0, k)];
        denLead = fr(1);
        excluded = [];
      }
      num = rng.bool(0.6) ? Poly.of(rng.intNZ(-3, 3), rng.int(-6, 6)) : Poly.of(rng.intNZ(-2, 2), rng.int(-4, 4), rng.int(-6, 6));
    }
    den = prod(denFactors, denLead);
    if (num.degree < 0) continue;
    if (!coprime(num, den)) continue;
    if (level >= 2 && num.degree === 0 && rng.bool(0.5)) continue;
    break;
  }

  const dom = domainFromExcluded(excluded);
  const fTex = fracTex(num, den);
  const exclTex = excluded.map((e) => fmt.num(e));

  const factorStep =
    kind === 'sin-raices'
      ? step(
          r`Para ver si el denominador puede valer $0$, despeja $x^{2}$. Un cuadrado nunca es negativo, así que esa ecuación no tiene solución real: el denominador nunca se anula.`,
          r`x^{2} + ${k} = 0 \;\Rightarrow\; x^{2} = ${-k}\;\text{(imposible en }\R\text{)}`,
          { prompt: r`¿Qué valores reales de $x$ anulan el denominador?`, answer: ans.noSolution({ label: 'x' }) },
        )
      : kind === 'lineal'
        ? step(
            r`Despeja $x$ en el denominador: ese es el único valor que se prohíbe.`,
            r`${den.toLatex()} = 0 \;\Rightarrow\; x = ${exclTex[0]}`,
            { prompt: r`¿Qué valor de $x$ anula el denominador?`, answer: ans.set(excluded, { label: 'x' }) },
          )
        : step(
            kind === 'cuadratico-irreducible'
              ? r`Factoriza el denominador: el factor $x^{2} + ${k}$ no tiene ceros reales (un cuadrado más un positivo nunca vale $0$), así que solo importa el otro factor.`
              : kind === 'cubico'
                ? r`Saca factor común $x$ y factoriza la diferencia de cuadrados; luego iguala a cero cada factor.`
                : r`Factoriza el denominador e iguala a cero cada factor.`,
            r`${den.toLatex()} = ${factoredTex(denFactors, denLead)} = 0 \;\Rightarrow\; x = ${exclTex.join(r`,\ `)}`,
            { prompt: r`¿Qué valores de $x$ anulan el denominador?`, answer: ans.set(excluded, { label: 'x' }) },
          );

  return {
    variant: 'dominio',
    statement: r`Halla el dominio de $f(x) = ${fTex}$. Escribe la respuesta en notación de intervalos.`,
    answer: ans.interval(dom.expr),
    seconds: level === 1 ? 45 : 90,
    hints:
      level === 1
        ? [
            r`Una fracción no está definida cuando su denominador vale $0$. Iguala el denominador a $0$ y resuelve.`,
            r`El dominio es todo $\R$ excepto ese valor: dos intervalos que se separan en él.`,
          ]
        : kind === 'sin-raices'
          ? [r`Busca los valores de $x$ que hacen $0$ el denominador. ¿Puede $x^{2}$ ser igual a un número negativo?`]
          : [
              r`Solo importan los ceros del denominador; el numerador no restringe el dominio. Factoriza el denominador.`,
              r`Quita del conjunto de los reales cada valor que lo anula y escribe lo que queda como unión de intervalos.`,
            ],
    solution: [
      step(
        r`Una fracción no existe cuando el denominador vale $0$. Por eso el dominio es $\R$ sin los valores que anulan el denominador: iguálalo a $0$.`,
        r`${den.toLatex()} = 0`,
      ),
      factorStep,
      step(
        excluded.length === 0
          ? r`Como ningún número real anula el denominador, no se excluye nada: el dominio es todo $\R$.`
          : r`El dominio son todos los reales excepto ${excluded.length === 1 ? 'ese valor' : 'esos valores'}. En intervalos, queda separado en los puntos excluidos.`,
        excluded.length === 0 ? r`\text{Dom}(f) = \R` : r`\text{Dom}(f) = ${dom.tex}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: intersecciones con los ejes                                    */
/* -------------------------------------------------------------------------- */

function interceptos(rng: Rng, level: Level): Problem {
  let c = fr(1);
  let nf: Poly[] = [];
  let df: Poly[] = [];
  let zeros: Frac[] = []; // intersecciones con el eje x (en el dominio)
  let numZeros: Frac[] = []; // todos los ceros del numerador
  let hole: Frac | null = null;

  for (let i = 0; i < 200; i++) {
    hole = null;
    if (level === 1) {
      const z = rng.intNZ(-6, 6);
      const p = rng.intNZ(-6, 6, [z]);
      c = fr(rng.pick([1, 1, 2, 3, -1, -2]));
      nf = [lin(z)];
      df = [lin(p)];
      numZeros = [fr(z)];
    } else if (level === 2) {
      const [z1, z2] = rng.distinctInts(2, -6, 6, [0]);
      const [p1, p2] = rng.distinctInts(2, -6, 6, [0, z1, z2]);
      c = fr(rng.pick([1, 1, 1, 2, -1]));
      nf = [lin(z1), lin(z2)];
      df = [lin(p1), lin(p2)];
      numZeros = [fr(z1), fr(z2)];
    } else {
      const h = rng.intNZ(-5, 5);
      const p = rng.intNZ(-5, 5, [h]);
      c = fr(rng.pick([1, 2, 3, -1, -2]));
      let zf: Poly;
      let zr: Frac;
      if (rng.bool(0.5)) {
        const z = rng.intNZ(-5, 5, [h, p]);
        zf = lin(z);
        zr = fr(z);
      } else {
        const ff = fracFactor(rng);
        zf = ff.factor;
        zr = ff.root;
        if (zr.equals(h) || zr.equals(p)) continue;
      }
      hole = fr(h);
      nf = rng.bool() ? [zf, lin(h)] : [lin(h), zf];
      df = rng.bool() ? [lin(h), lin(p)] : [lin(p), lin(h)];
      numZeros = [zr, fr(h)];
    }
    break;
  }

  const N = prod(nf, c);
  const D = prod(df);
  zeros = numZeros.filter((z) => !hole || !z.equals(hole));
  const n0 = N.eval(0);
  const d0 = D.eval(0);
  const y0 = n0.div(d0);
  const fTex = fracTex(N, D);
  const factored = factoredFracTex(c, nf, df);
  const sortedZeros = sortFr(zeros);

  const sol = [
    step(
      level === 1
        ? c.equals(1)
          ? r`El numerador y el denominador ya son lineales: no hay nada que factorizar.`
          : r`Saca el factor común del numerador para ver su cero; el denominador ya es lineal.`
        : r`Factoriza el numerador y el denominador. Los ceros del numerador darán el eje $x$ y los del denominador son valores prohibidos.`,
      r`f(x) = ${factored}`,
    ),
    step(
      r`**Eje $x$.** Iguala el numerador a $0$: son los candidatos.`,
      r`${factoredTex(nf, c)} = 0 \;\Rightarrow\; x = ${numZeros.map((z) => fmt.num(z)).join(r`,\ `)}`,
      { prompt: r`¿Qué valores de $x$ anulan el numerador?`, answer: ans.set(numZeros, { label: 'x' }) },
    ),
  ];
  if (hole) {
    sol.push(
      step(
        r`Revisa que cada candidato esté en el dominio. En $x = ${fmt.num(hole)}$ el denominador también vale $0$ (el factor $${lin(hole).toLatex()}$ se cancela): ahí hay un hueco, no una intersección. Queda solo ${zeros.length === 1 ? 'un valor' : 'estos valores'}.`,
        r`\text{Eje } x:\ x = ${sortedZeros.map((z) => fmt.num(z)).join(r`,\ `)}`,
      ),
    );
  } else {
    sol.push(
      step(
        r`Ninguno de esos valores anula el denominador, así que todos están en el dominio y son intersecciones.`,
        r`\text{Eje } x:\ x = ${sortedZeros.map((z) => fmt.num(z)).join(r`,\ `)}`,
      ),
    );
  }
  sol.push(
    step(
      r`**Eje $y$.** Sustituye $x = 0$ (el denominador no se anula en $0$) y simplifica.`,
      r`f(0) = ${divTex(n0, d0)}`,
      { prompt: r`¿Cuánto vale $f(0)$?`, answer: ans.frac(y0) },
    ),
  );

  return {
    variant: 'interceptos',
    statement: r`Para $f(x) = ${fTex}$, halla los valores de $x$ de las intersecciones con el eje $x$ y el valor de $y$ de la intersección con el eje $y$. Escribe el valor de $y$ como entero o fracción simplificada.`,
    answer: ans.multi([
      [r`Intersecciones con el eje $x$`, ans.set(zeros, { label: 'x' })],
      [r`Intersección con el eje $y$: $y =$`, ans.frac(y0)],
    ]),
    oracle: [
      { kind: 'roots', lhs: rfExpr(N, D), rhs: '0', part: 0 },
      { kind: 'value', expr: rfExpr(N, D), at: { x: 0 }, part: 1 },
    ],
    seconds: level === 1 ? 70 : 130,
    hints: [
      r`Corta el eje $x$ donde $f(x) = 0$: una fracción vale $0$ cuando su numerador vale $0$ (y el denominador no).`,
      hole
        ? r`Comprueba cada cero del numerador en el denominador: si también lo anula, ese valor no está en el dominio.`
        : r`Corta el eje $y$ donde $x = 0$: calcula $f(0)$.`,
    ],
    solution: sol,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: huecos                                                         */
/* -------------------------------------------------------------------------- */

function hueco(rng: Rng, level: Level): Problem {
  let h = 1;
  let z = 2;
  let p = 3;
  let c = fr(1);
  let d = fr(1);
  for (let i = 0; i < 200; i++) {
    h = rng.intNZ(-6, 6);
    z = rng.intNZ(-6, 6, [h]);
    p = rng.intNZ(-6, 6, [h, z]);
    c = fr(level === 3 ? rng.pick([1, 2, 3, -1, -2]) : 1);
    d = fr(level === 3 ? rng.pick([1, 1, 2, 3]) : 1);
    if (level === 3 && c.equals(d)) continue;
    break;
  }
  const nf = [lin(h), lin(z)];
  const df = level === 1 ? [lin(h)] : [lin(h), lin(p)];
  const N = prod(nf, c);
  const D = prod(df, d);
  // función simplificada: c(x − z) / (d(x − p)) o c(x − z) / d
  const redNum = prod([lin(z)], c);
  const redDen = level === 1 ? Poly.constant(d) : prod([lin(p)], d);
  const y0 = redNum.eval(h).div(redDen.eval(h));
  const redTex = level === 1 && d.equals(1) ? redNum.toLatex() : r`\frac{${factoredTex([lin(z)], c)}}{${factoredTex(level === 1 ? [] : [lin(p)], d)}}`;
  const hTex = fmt.num(h);

  return {
    variant: 'hueco',
    statement: r`La gráfica de $f(x) = ${fracTex(N, D)}$ tiene un hueco. Escribe sus coordenadas. Si la altura es fraccionaria, escríbela como fracción simplificada.`,
    answer: ans.tuple([h, y0]),
    seconds: level === 1 ? 70 : 110,
    hints: [
      r`Factoriza el numerador y el denominador. Un hueco aparece donde un factor se repite arriba y abajo.`,
      r`El hueco está en el valor de $x$ que anula el factor cancelado; su altura es el valor de la función ya simplificada en ese $x$.`,
    ],
    solution: [
      step(
        r`Factoriza el numerador y el denominador para encontrar factores comunes.`,
        r`f(x) = \frac{${factoredTex(nf, c)}}{${factoredTex(df, d)}}`,
      ),
      step(
        r`El factor $${lin(h).toLatex()}$ está arriba y abajo. Se cancela, pero el valor que lo anula, $x = ${hTex}$, sigue sin pertenecer al dominio: ahí está el hueco.`,
        r`f(x) = ${redTex}\quad (x \neq ${hTex})`,
        { prompt: r`¿En qué valor de $x$ está el hueco?`, answer: ans.num(h) },
      ),
      step(
        r`Para hallar la altura, evalúa la función simplificada en $x = ${hTex}$.`,
        level === 1 && d.equals(1)
          ? r`y = ${redNum.toLatex('x').replace(/x/g, fmt.paren(h))} = ${fmt.num(y0)}`
          : r`y = ${divTex(redNum.eval(h), redDen.eval(h))}`,
        { prompt: r`¿Cuánto vale la función simplificada en $x = ${hTex}$?`, answer: ans.frac(y0) },
      ),
      step(r`El hueco está en el punto $${fmt.point(h, y0)}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'funciones-racionales/dominio-interceptos',

  lesson: {
    intro: r`Una **función racional** es un cociente de dos polinomios, $f(x) = \dfrac{P(x)}{Q(x)}$. Como no se puede dividir entre cero, su dominio es todo $\R$ excepto los ceros del denominador. Factorizar arriba y abajo te dice casi todo de un vistazo: dónde corta a los ejes, qué valores de $x$ se prohíben y si hay un hueco, que aparece cuando un factor se cancela.`,

    visual: {
      text: r`Observa la gráfica de $f(x) = \dfrac{(x + 2)\naranja{(x - 1)}}{\naranja{(x - 1)}\rojo{(x - 3)}}$. Hay tres detalles:

- La recta \rojo{roja punteada} está en $x = \rojo{3}$: el factor \rojo{$(x-3)$} del denominador vale $0$ ahí y la función no existe.
- Los puntos \verde{verdes} son las intersecciones: el cero del numerador, $x = -2$, corta el eje $x$, y $f(0) = -\frac{2}{3}$ corta el eje $y$.
- El círculo \naranja{naranja} vacío está en $x = \naranja{1}$: el factor \naranja{$(x-1)$} aparece arriba y abajo, se cancela y deja un **hueco** en lugar de una asíntota.`,
      figures: [
        {
          figure: graph({
            x: [-6, 8],
            y: [-6, 6],
            fns: [{ expr: '(x+2)/(x-3)', color: 'azul' }],
            vlines: [{ at: 3, color: 'rojo', dashed: true }],
            points: [
              { x: -2, y: 0, color: 'verde', label: r`(-2, 0)` },
              { x: 0, y: -2 / 3, color: 'verde', label: r`\left(0, -\frac{2}{3}\right)` },
              { x: 1, y: -1.5, color: 'naranja', open: true, label: r`\left(1, -\frac{3}{2}\right)` },
            ],
            alt: `Curva azul de una función racional con una recta vertical punteada roja en x igual a tres. Dos puntos verdes marcan las intersecciones con los ejes y un círculo naranja vacío marca un hueco en x igual a uno.`,
          }),
          caption: r`\rojo{Denominador $= 0$}: recta prohibida. \verde{Numerador $= 0$ y $x = 0$}: cortes con los ejes. \naranja{Factor repetido arriba y abajo}: hueco.`,
        },
        {
          figure: table({
            headers: ['Qué buscas', 'Qué haces', 'En el ejemplo'],
            rows: [
              ['Dominio', r`Igualas a $0$ el denominador original y excluyes esos valores`, r`$x \neq 1$ y $x \neq 3$`],
              ['Hueco', r`Cancelas el factor común; el valor que lo anula es la posición del hueco`, r`$x = 1$, altura $-\frac{3}{2}$`],
              ['Corte con el eje $x$', r`Igualas a $0$ el numerador simplificado`, r`$x = -2$`],
              ['Corte con el eje $y$', r`Calculas $f(0)$`, r`$y = -\frac{2}{3}$`],
            ],
            alt: 'Tabla con cuatro filas: dominio, hueco, corte con el eje equis y corte con el eje ye, con lo que se hace en cada caso y el resultado del ejemplo.',
          }),
          caption: r`Un resumen de qué buscar y cómo, aplicado a la función de la gráfica.`,
        },
      ],
    },

    auditory: {
      script:
        'Una función racional es una fracción donde arriba y abajo hay polinomios. Y con las fracciones hay una regla que nunca se rompe: no se puede dividir entre cero. ' +
        'Por eso, para hallar el dominio, buscas los valores de equis que vuelven cero al denominador, y esos los sacas. Todo lo demás sí se vale. ' +
        'Conviene factorizar. Si arriba y abajo aparece el mismo factor, se cancela, pero ese valor de equis sigue prohibido, y en la gráfica queda un hueco, como un agujerito en la curva. ' +
        'Para las intersecciones, piensa en dos preguntas. Para el eje horizontal, igualas a cero el numerador, porque una fracción vale cero cuando su numerador vale cero; pero solo cuentan los valores que sí estén en el dominio. ' +
        'Para el eje vertical, sustituyes equis por cero y calculas. Si cero no está en el dominio, la gráfica simplemente no toca el eje vertical.',
      mnemonic: 'Abajo prohíbe, arriba corta: el denominador en cero prohíbe, el numerador en cero corta el eje.',
      selfTalk: 'Explica con tus palabras por qué un valor que se cancela entre el numerador y el denominador sigue sin estar en el dominio.',
    },

    reading: {
      text: r`**Definición.** Una función racional es una función de la forma
$$f(x) = \frac{P(x)}{Q(x)},$$
donde $P$ y $Q$ son polinomios y $Q$ no es el polinomio cero. Su **dominio** es $\{x \in \R : Q(x) \neq 0\}$.

**Procedimiento.**

1. Factoriza por completo $P(x)$ y $Q(x)$.
2. **Dominio:** resuelve $Q(x) = 0$ con la expresión original. El dominio es $\R$ sin esas soluciones; escríbelo como unión de intervalos.
3. **Huecos:** si $(x - h)$ es factor de $P$ y de $Q$, la gráfica tiene un hueco en $x = h$. Su altura es $\tilde f(h)$, donde $\tilde f$ es la función ya simplificada.
4. **Intersecciones con el eje $x$:** son las soluciones de $P(x) = 0$ que pertenecen al dominio (es decir, los ceros del numerador una vez cancelados los factores comunes).
5. **Intersección con el eje $y$:** es el punto $(0, f(0))$, siempre que $0$ esté en el dominio.

**Notas.**

- Para ser función, la gráfica corta el eje $y$ a lo más una vez; puede cortar el eje $x$ varias veces o ninguna.
- Un factor como $x^{2} + k$ con $k > 0$ no tiene ceros reales y no restringe el dominio.
- Un cero común de $P$ y $Q$ nunca es una intersección: en ese valor la función no está definida.`,
      terms: [
        { term: 'Función racional', def: r`Cociente $\frac{P(x)}{Q(x)}$ de dos polinomios.` },
        { term: 'Dominio', def: r`Conjunto de valores de $x$ para los que la función está definida; aquí, los que no anulan el denominador.` },
        { term: 'Hueco', def: r`Punto de la gráfica que falta porque un factor se cancela entre numerador y denominador (discontinuidad removible).` },
        { term: 'Intersección', def: r`Punto donde la gráfica corta un eje: con el eje $x$ cuando $f(x) = 0$, y con el eje $y$ en $(0, f(0))$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve los deslizadores de $a$ y $h$ en la función $f(x) = \frac{(x - a)(x - h)}{(x - h)(x - 3)}$ y observa. 1) Predice y comprueba: ¿dónde corta el eje $x$ la curva? 2) Mueve $h$: ¿qué le pasa al hueco y qué NO cambia en la curva? 3) Haz que $a$ y $h$ valgan lo mismo: ¿qué pasa con la intersección con el eje $x$? 4) El deslizador no llega a $h = 3$: razona en papel qué pasaría ahí. ¿Quedaría un hueco sobre la asíntota o algo distinto?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -4, max: 4, step: 1, value: -2 },
          { name: 'h', label: 'h', min: -3, max: 1, step: 2, value: 1 }, // salta h = 0, donde no habría f(0)
        ],
        graph: graph({
          x: [-7, 7],
          y: [-8, 8],
          fns: [{ expr: '(x - a)/(x - 3)', color: 'azul' }],
          vlines: [{ at: 3, color: 'rojo', dashed: true }],
          points: [
            { x: 'a', y: 0, color: 'verde' },
            { x: 0, y: 'a/3', color: 'verde' },
            { x: 'h', y: '(h - a)/(h - 3)', color: 'naranja', open: true },
          ],
          alt: `Curva azul con una recta vertical punteada roja en x igual a tres, puntos verdes en las intersecciones con los ejes y un círculo naranja vacío que marca el hueco.`,
        }),
        readouts: [
          { label: r`Cero del numerador simplificado ($x$)`, expr: 'a', decimals: 0 },
          { label: r`Altura del hueco`, expr: '(h - a)/(h - 3)', decimals: 2 },
          { label: r`$f(0)$`, expr: 'a/3', decimals: 2 },
        ],
        prompt: r`El \naranja{círculo vacío} es el hueco (en $x = h$) y los \verde{puntos verdes} son las intersecciones. La recta \rojo{roja} es el valor $x = 3$ que anula el denominador.`,
      },
    },

    formulas: [
      r`f(x) = \frac{P(x)}{Q(x)}, \qquad \text{Dom}(f) = \{x \in \R : Q(x) \neq 0\}`,
      r`\text{Eje } x:\ P(x) = 0 \text{ (en el dominio)}`,
      r`\text{Eje } y:\ (0, f(0))`,
    ],

    mistakes: [
      {
        wrong: r`Para $f(x) = \dfrac{x + 2}{x - 3}$, el dominio es $x \neq -2$.`,
        right: r`El dominio es $x \neq 3$, es decir, $(-\infty, 3) \cup (3, \infty)$.`,
        why: r`Se confunde el numerador con el denominador. Solo el denominador puede prohibir valores; el cero del numerador es, en cambio, una intersección con el eje $x$.`,
      },
      {
        wrong: r`En $\dfrac{(x - 1)(x + 2)}{(x - 1)(x - 3)}$ cancelo $(x - 1)$ y el dominio queda $x \neq 3$.`,
        right: r`El dominio es $x \neq 1$ y $x \neq 3$.`,
        why: r`El dominio se determina con la expresión original, antes de cancelar. Al cancelar pierdes la restricción $x \neq 1$, que sigue ahí y se ve en la gráfica como un hueco.`,
      },
      {
        wrong: r`Los ceros del numerador de $\dfrac{(x - 1)(x + 2)}{(x - 1)(x - 3)}$ son $1$ y $-2$, así que corta el eje $x$ en ambos.`,
        right: r`Solo corta el eje $x$ en $x = -2$; en $x = 1$ hay un hueco.`,
        why: r`Un cero del numerador solo cuenta si pertenece al dominio. Si también anula el denominador, la función no está definida ahí.`,
      },
    ],

    realWorld: r`Las funciones racionales modelan cantidades «por unidad», como el costo promedio de fabricar $x$ piezas o la concentración de una mezcla. Su dominio dice para qué valores el modelo tiene sentido: por ejemplo, no puedes calcular un costo promedio con cero piezas.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'interceptos':
        return interceptos(rng, level);
      case 'hueco':
        return hueco(rng, level);
      default:
        return dominio(rng, level);
    }
  },
});
