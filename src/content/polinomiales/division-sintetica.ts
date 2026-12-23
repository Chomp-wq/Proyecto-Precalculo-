/**
 * División sintética entre x − c, teorema del residuo y teorema del factor.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { synthetic, syntheticArray, answerFor, oraclesFor, factoredExpr, factoredTex, joinTerms, polyTexWithK, type Zero } from './_polinomiales-b';

const VARIANTS = ['dividir', 'teorema-residuo', 'valor-k', 'factorizar'] as const;
type Variant = (typeof VARIANTS)[number];

function randomPoly(rng: Rng, deg: number, opts: { lead: number; gap?: boolean; span?: number }): Poly {
  const span = opts.span ?? 6;
  for (let i = 0; i < 100; i++) {
    const coefs: number[] = [opts.lead];
    for (let e = deg - 1; e >= 1; e--) coefs.push(rng.int(-span, span));
    coefs.push(rng.intNZ(-span, span));
    const hasGap = coefs.slice(1, -1).some((c) => c === 0);
    if (opts.gap ? hasGap : !hasGap) return Poly.of(...coefs);
  }
  return Poly.of(opts.lead, ...Array(deg - 1).fill(1), 1);
}

const divisorTex = (c: number | Frac): string => `x ${Frac.from(c).sign() < 0 ? '+' : '-'} ${fmt.num(Frac.from(c).abs())}`;

function cLabel(c: Frac): string {
  return c.sign() < 0
    ? r`Como $x + ${fmt.num(c.abs())} = x - (${fmt.num(c)})$, el número que se usa es $c = ${fmt.num(c)}$.`
    : r`El divisor es $x - ${fmt.num(c)}$, así que se usa $c = ${fmt.num(c)}$.`;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: dividir                                                        */
/* -------------------------------------------------------------------------- */

function dividir(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 300; i++) {
    const deg = level === 1 ? 3 : level === 2 ? rng.pick([3, 4]) : rng.pick([4, 5]);
    const lead = level === 1 ? 1 : rng.pick([1, 2, -1, 3, -2]);
    const P = randomPoly(rng, deg, { lead, gap: level === 3 });
    const c = Frac.of(level === 1 ? rng.int(1, 4) : rng.intNZ(-5, 5));
    const s = synthetic(P, c);
    if (Math.max(...s.bottom.map((b) => Math.abs(b.toNumber()))) > 150) continue;
    const D = Poly.of(1, c.neg());
    const { q, r: rem } = P.divmod(D);
    const gapNote = P.coefs().slice(1, -1).some((x) => x.isZero());
    return {
      variant: 'dividir',
      statement: r`Usa división sintética para dividir $${P.toLatex()}$ entre $${divisorTex(c)}$. Escribe el cociente $q(x)$ y el residuo.`,
      answer: answerFor(q, rem),
      oracle: oraclesFor(P, D, q, rem),
      seconds: level === 1 ? 70 : 110,
      hints: [
        gapNote
          ? r`Escribe todos los coeficientes del dividendo en orden, y un $0$ en el lugar de cada potencia que falta.`
          : r`Escribe los coeficientes del dividendo en orden y, a la izquierda, el número $c$ del divisor $x - c$ (con su signo correcto).`,
        r`Baja el primer coeficiente. Luego repite: multiplica por $c$, escribe el resultado debajo del siguiente coeficiente y suma.`,
      ],
      solution: [
        step(
          r`${cLabel(c)} Escribe $c$ a la izquierda y los coeficientes de $P$ en orden de mayor a menor potencia${gapNote ? ', con un cero donde falta una potencia' : ''}.`,
          syntheticArray(P, c, -1),
          { prompt: r`En la división sintética, ¿qué número $c$ va a la izquierda?`, answer: ans.frac(c) },
        ),
        step(
          r`Baja el primer coeficiente. Luego multiplícalo por $c$, escribe el producto debajo del siguiente coeficiente y suma esa columna.`,
          syntheticArray(P, c, 1),
          { prompt: r`¿Qué número queda abajo en la segunda columna?`, answer: ans.frac(s.bottom[1]) },
        ),
        step(
          r`Repite en las demás columnas: multiplica el último número de abajo por $c$, anótalo arriba de la línea y suma.`,
          syntheticArray(P, c),
        ),
        step(
          r`Interpreta la fila de abajo: los números en azul son los coeficientes del cociente (de un grado menos que $P$) y el último, en rojo, es el residuo.`,
          r`q(x) = ${q.toLatex()}, \qquad R = ${fmt.num(rem.isZero() ? 0 : rem.coef(0))}`,
        ),
      ],
    };
  }
  throw new Error('division-sintetica: no se pudo generar (dividir)');
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: teorema del residuo                                            */
/* -------------------------------------------------------------------------- */

function teoremaResiduo(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 300; i++) {
    const deg = level === 1 ? 3 : level === 2 ? rng.pick([3, 4]) : rng.pick([4, 5]);
    const lead = level === 1 ? 1 : rng.pick([1, 2, -1, -2]);
    const P = randomPoly(rng, deg, { lead, gap: level === 3 && rng.bool(0.5) });
    const c =
      level === 3 && rng.bool(0.35)
        ? Frac.of(rng.pick([1, -1, 3, -3]), 2)
        : Frac.of(level === 1 ? rng.intNZ(-3, 3) : rng.intNZ(-5, 5));
    const s = synthetic(P, c);
    if (Math.max(...s.bottom.map((b) => Math.abs(b.toNumber()))) > 500) continue;
    const value = s.rem;
    if (value.isZero()) continue;
    if (value.d > 64) continue;
    const frac = c.d > 1;
    return {
      variant: 'teorema-residuo',
      statement: r`Sea $f(x) = ${P.toLatex()}$. Usa división sintética y el teorema del residuo para calcular $f(${fmt.num(c)})$.${frac ? ' Escribe tu respuesta como entero o fracción simplificada.' : ''}`,
      answer: ans.frac(value),
      oracle: { kind: 'value', expr: P.toExpr(), at: { x: c.toNumber() } },
      seconds: 90,
      hints: [
        r`El teorema del residuo dice que, al dividir $f(x)$ entre $x - c$, el residuo es exactamente $f(c)$.`,
        r`Haz la división sintética con $c = ${fmt.num(c)}$ y fíjate solo en el último número de la fila de abajo.`,
      ],
      solution: [
        step(
          r`Teorema del residuo: el residuo de dividir $f(x)$ entre $x - c$ es $f(c)$. Para hallar $f(${fmt.num(c)})$ basta dividir entre $x - ${fmt.paren(c)}$, es decir, usar $c = ${fmt.num(c)}$.`,
        ),
        step(
          r`Haz la división sintética: baja el primer coeficiente y, columna por columna, multiplica por $c$ y suma.`,
          syntheticArray(P, c),
          { prompt: r`¿Qué número queda abajo en la segunda columna?`, answer: ans.frac(s.bottom[1]) },
        ),
        step(
          r`El último número de la fila de abajo es el residuo, y por el teorema del residuo es el valor de la función.`,
          r`f(${fmt.num(c)}) = ${fmt.num(value)}`,
        ),
      ],
    };
  }
  throw new Error('division-sintetica: no se pudo generar (residuo)');
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: hallar k                                                       */
/* -------------------------------------------------------------------------- */

function substTerm(a: number, e: number, cs: string): string {
  const pw = e === 0 ? '' : e === 1 ? `(${cs})` : `(${cs})^{${e}}`;
  if (e === 0) return `${a}`;
  if (a === 1) return pw;
  if (a === -1) return `-${pw}`;
  return `${a}${pw}`;
}

function valorK(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 300; i++) {
    const c = rng.pick([1, -1, 2, -2, 3, -3]);
    const deg = level === 3 ? rng.pick([3, 4]) : 3;
    const Qc: number[] = [level === 1 ? 1 : rng.intNZ(-3, 3)];
    for (let e = deg - 2; e >= 0; e--) Qc.push(rng.intNZ(-4, 4));
    const Q = Poly.of(...Qc);
    const target = level === 3 ? rng.intNZ(-9, 9) : 0; // residuo pedido
    const P = Poly.of(1, -c).mul(Q).add(target);
    if (P.degree !== deg) continue;
    const hidden = rng.pick([1, 2]);
    const kv = P.coef(hidden);
    if (kv.isZero() || Math.abs(kv.toNumber()) > 20) continue;
    if (Math.max(...P.coefNums().map(Math.abs)) > 40) continue;
    const k = kv.toNumber();
    const cPow = c ** hidden;
    // P con k = 0: valor numérico del resto de la expresión en x = c.
    const v0 = P.sub(Poly.monomial(kv, hidden)).eval(c).toNumber();
    const tex = polyTexWithK(P, hidden);
    const cs = fmt.num(c);
    const subst = joinTerms(
      P.coefNums()
        .map((a, idx) => ({ a, e: deg - idx }))
        .map(({ a, e }) => (e === hidden ? (e === 1 ? `k(${cs})` : `k(${cs})^{${e}}`) : a === 0 ? '' : substTerm(a, e, cs)))
        .filter((t) => t !== ''),
    );
    const factorMode = target === 0;
    return {
      variant: 'valor-k',
      statement: factorMode
        ? r`¿Para qué valor de $k$ es $${divisorTex(c)}$ un factor de $f(x) = ${tex}$?`
        : r`Al dividir $f(x) = ${tex}$ entre $${divisorTex(c)}$ el residuo es $${target}$. Halla el valor de $k$.`,
      answer: ans.num(k),
      oracle: { kind: 'roots', lhs: `${v0} + (${cPow})*k`, rhs: `${target}`, var: 'k' },
      seconds: 100,
      hints: factorMode
        ? [
            r`Teorema del factor: $x - c$ es factor de $f$ exactamente cuando $f(c) = 0$.`,
            r`Sustituye $x = ${cs}$ en $f(x)$: queda una ecuación lineal en $k$.`,
          ]
        : [
            r`Teorema del residuo: el residuo de dividir entre $x - c$ es $f(c)$. Así que $f(${cs}) = ${target}$.`,
            r`Sustituye $x = ${cs}$ en $f(x)$: queda una ecuación lineal en $k$.`,
          ],
      solution: [
        step(
          factorMode
            ? r`Por el teorema del factor, $${divisorTex(c)}$ es factor de $f$ si y solo si $f(${cs}) = 0$. Sustituye $x = ${cs}$.`
            : r`Por el teorema del residuo, el residuo de dividir entre $${divisorTex(c)}$ es $f(${cs})$, así que $f(${cs}) = ${target}$. Sustituye $x = ${cs}$.`,
          r`f(${cs}) = ${subst}`,
        ),
        step(
          r`Calcula las potencias y reúne: los términos sin $k$ suman $${v0}$ y $k$ queda multiplicado por $${cPow}$.`,
          r`${fmt.coef(cPow, 'k')} ${v0 === 0 ? '' : fmt.signed(v0)} = ${target}`,
          { prompt: r`¿Cuánto suman los términos que no tienen $k$?`, answer: ans.num(v0) },
        ),
        step(
          r`Despeja $k$: pasa el término sin $k$ al otro lado${Math.abs(cPow) === 1 ? '' : ' y divide entre el número que multiplica a $k$'}.`,
          Math.abs(cPow) === 1
            ? r`${fmt.coef(cPow, 'k')} = ${v0 === 0 ? `${target}` : `${target} ${fmt.signed(-v0)}`}${v0 === 0 ? '' : ` = ${target - v0}`} \quad\Rightarrow\quad k = ${k}`
            : r`${fmt.coef(cPow, 'k')} = ${v0 === 0 ? `${target}` : `${target} ${fmt.signed(-v0)}`}${v0 === 0 ? '' : ` = ${target - v0}`} \quad\Rightarrow\quad k = \frac{${target - v0}}{${cPow}} = ${k}`,
        ),
      ],
    };
  }
  throw new Error('division-sintetica: no se pudo generar (k)');
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: factorizar con un cero dado                                    */
/* -------------------------------------------------------------------------- */

function factorizar(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 300; i++) {
    const n = level === 3 ? 4 : 3;
    const roots = rng.distinctInts(n, -4, 4, [0]).sort((a, b) => a - b);
    const zeros: Zero[] = roots.map((v) => ({ root: Frac.of(v), mult: 1 }));
    const P = Poly.fromRoots(roots);
    if (Math.max(...P.coefNums().map(Math.abs)) > 60) continue;
    const given = rng.shuffle(roots).slice(0, level === 3 ? 2 : 1);
    const stepsOut = [];
    let cur = P;
    const remaining = [...roots];
    given.forEach((g, idx) => {
      const s = synthetic(cur, Frac.of(g));
      stepsOut.push(
        step(
          idx === 0
            ? r`Divide $${cur.toLatex()}$ entre $${divisorTex(g)}$ con división sintética, usando $c = ${g}$. Si el residuo es $0$, el teorema del factor confirma que $${divisorTex(g)}$ es un factor.`
            : r`Ahora divide el cociente $${cur.toLatex()}$ entre $${divisorTex(g)}$ (usa $c = ${g}$) para sacar el segundo factor.`,
          syntheticArray(cur, Frac.of(g)),
          { prompt: r`¿Cuánto vale el residuo?`, answer: ans.num(0) },
        ),
      );
      cur = s.q;
      remaining.splice(remaining.indexOf(g), 1);
    });
    const lastLinear = given.map((g) => `(${divisorTex(g)})`).join('');
    stepsOut.push(
      step(
        r`El residuo es $0$, así que $P(x) = ${lastLinear}\,(${cur.toLatex()})$. Falta factorizar el cociente.`,
        r`P(x) = ${lastLinear}\,(${cur.toLatex()})`,
        { prompt: r`¿Cuál es el cociente $q(x)$ de la última división?`, answer: ans.expr(cur.toExpr(), { form: 'expanded' }) },
      ),
    );
    const remZeros: Zero[] = remaining.map((v) => ({ root: Frac.of(v), mult: 1 }));
    stepsOut.push(
      step(
        r`Factoriza el cociente ${cur.degree === 2 ? 'buscando dos números que multiplicados den $' + fmt.num(cur.coef(0)) + '$ y sumados den $' + fmt.num(cur.coef(1)) + '$' : 'por factorización'}.`,
        r`${cur.toLatex()} = ${factoredTex(1, remZeros)}`,
      ),
      step(
        r`Reúne todos los factores lineales.`,
        r`P(x) = ${factoredTex(1, zeros)}`,
      ),
    );
    const givenTxt = given.map((g) => `$x = ${g}$`).join(' y ');
    return {
      variant: 'factorizar',
      statement: r`Sabiendo que ${givenTxt} ${given.length > 1 ? 'son ceros' : 'es un cero'} de $P(x) = ${P.toLatex()}$, factoriza $P(x)$ por completo en factores lineales.`,
      answer: ans.expr(factoredExpr(1, zeros), { form: 'factored' }),
      oracle: { kind: 'equiv', expr: P.toExpr() },
      seconds: level === 3 ? 150 : 100,
      hints: [
        r`Si $x = c$ es un cero, entonces $x - c$ es un factor. Divide con división sintética usando $c$: el cociente tiene un grado menos.`,
        r`Con el cociente, factoriza el trinomio que queda (o repite el proceso con el otro cero que te dieron).`,
      ],
      solution: stepsOut,
    };
  }
  throw new Error('division-sintetica: no se pudo generar (factorizar)');
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'polinomiales/division-sintetica',

  lesson: {
    intro: r`La **división sintética** es un atajo para dividir un polinomio entre $x - c$: solo usa los coeficientes y se reduce a multiplicar y sumar. Además revela algo importante: el residuo de dividir $P(x)$ entre $x - c$ es justo $P(c)$ (teorema del residuo), y si ese residuo es $0$, entonces $x - c$ es un factor de $P(x)$ (teorema del factor).`,

    visual: {
      text: r`En la tabla, \verde{$3$} es el número $c$ del divisor $x - 3$. La fila de arriba tiene los coeficientes de $P(x) = x^{3} - 2x^{2} - 5x + 6$. Se baja el primer coeficiente; luego, en cada columna, se multiplica por \verde{$3$} (fila del medio) y se suma. La fila de abajo da los coeficientes del \azul{cociente} $x^{2} + x - 2$ y, al final, el \rojo{residuo $0$}.

En la gráfica, el residuo se ve como una altura: al dividir entre $x - c$, el residuo es el valor de la función en $c$. Entre $x - 2$, el residuo es $P(2) = -4$ (punto rojo, debajo del eje). Entre $x - 3$, el residuo es $P(3) = 0$: ahí la gráfica cruza el eje $x$ (punto verde), y por eso $x - 3$ es un factor.`,
      figures: [
        {
          figure: table({
            headers: [r`\verde{$3$}`, r`$1$`, r`$-2$`, r`$-5$`, r`$6$`],
            rows: [
              [r``, r``, r`$3$`, r`$3$`, r`$-6$`],
              [r``, r`\azul{$1$}`, r`\azul{$1$}`, r`\azul{$-2$}`, r`\rojo{$0$}`],
            ],
            alt: `Tabla de división sintética entre x menos tres. Arriba los coeficientes uno, menos dos, menos cinco y seis. En medio los productos tres, tres y menos seis. Abajo los resultados uno, uno, menos dos y cero.`,
          }),
          caption: r`Cociente \azul{$x^{2} + x - 2$} y residuo \rojo{$0$}: $x^{3} - 2x^{2} - 5x + 6 = (x-3)(x^{2} + x - 2)$.`,
        },
        {
          figure: graph({
            x: [-3, 4],
            y: [-12, 14],
            fns: [{ expr: 'x^3 - 2x^2 - 5x + 6', color: 'azul' }],
            points: [
              { x: 2, y: -4, color: 'rojo', label: r`(2, -4)` },
              { x: 3, y: 0, color: 'verde', label: r`(3, 0)` },
            ],
            vlines: [],
            alt: `Gráfica de x al cubo menos dos x al cuadrado menos cinco x más seis. Un punto rojo en dos coma menos cuatro, por debajo del eje x, y un punto verde en tres coma cero, sobre el eje x.`,
          }),
          caption: r`Residuo entre $x - 2$: \rojo{$P(2) = -4$}. Residuo entre $x - 3$: \verde{$P(3) = 0$}, así que $x - 3$ es factor.`,
        },
      ],
    },

    auditory: {
      script:
        'La división sintética es una forma rápida de dividir un polinomio entre equis menos un número, que llamaremos ce. ' +
        'Olvídate de las equis: solo escribes los coeficientes en una fila, sin olvidar poner un cero donde falte una potencia. A la izquierda va el número ce. Cuidado: si el divisor es equis más tres, ce es menos tres. ' +
        'Primero bajas el primer coeficiente sin tocarlo. Después repites un ritmo de dos compases: multiplicas por ce, y sumas con el siguiente coeficiente. Multiplicar y sumar, multiplicar y sumar, hasta llegar al final. ' +
        'Los números que quedan abajo son los coeficientes del cociente, y el último número es el residuo. ' +
        'Y aquí viene lo bonito: ese residuo es exactamente el valor del polinomio cuando equis vale ce. Si el residuo es cero, equis menos ce es un factor, y ce es un cero del polinomio.',
      mnemonic: 'Baja, multiplica, suma. El residuo es el valor en ce.',
      selfTalk: 'Explica en voz alta por qué, si el residuo de dividir entre equis menos ce es cero, entonces ce es un cero del polinomio.',
    },

    reading: {
      text: r`**Definición.** La división sintética calcula el cociente y el residuo de dividir $P(x)$ entre un divisor de la forma $x - c$ usando solo los coeficientes de $P$.

**Procedimiento.**

1. Escribe $c$ a la izquierda (si el divisor es $x + 3$, entonces $c = -3$) y, a la derecha, los coeficientes de $P$ en orden decreciente de potencia, con un $0$ en cada potencia que falte.
2. Baja el primer coeficiente.
3. Multiplica el número de abajo por $c$, escribe el producto debajo del siguiente coeficiente y suma la columna. Repite hasta terminar.
4. El último número es el residuo $R$; los anteriores son los coeficientes del cociente $q(x)$, que tiene un grado menos que $P$.

**Teorema del residuo.** Al dividir $P(x)$ entre $x - c$, el residuo es $P(c)$. Es decir, $P(x) = (x - c)\,q(x) + P(c)$.

**Teorema del factor.** $x - c$ es un factor de $P(x)$ si y solo si $P(c) = 0$. En ese caso $c$ es un cero de $P$.

**Notas.**

- La división sintética solo sirve para divisores de la forma $x - c$; para otros divisores usa división larga.
- Calcular $P(c)$ con división sintética suele ser más corto que sustituir en un polinomio de grado alto.
- Con $R = 0$ el cociente es el polinomio que queda al quitar el factor $x - c$: puedes seguir factorizándolo.`,
      terms: [
        { term: 'Teorema del residuo', def: r`El residuo de dividir $P(x)$ entre $x - c$ es $P(c)$.` },
        { term: 'Teorema del factor', def: r`$x - c$ es factor de $P(x)$ exactamente cuando $P(c) = 0$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $c$ y observa el punto rojo: su altura es $P(c)$, es decir, el residuo de dividir $P(x) = x^{3} - 2x^{2} - 5x + 6$ entre $x - c$. Primero predice el signo del residuo y luego mueve. Busca todos los valores de $c$ que dan residuo $0$ (hay tres). Después, en papel, haz la división sintética con uno de esos valores y escribe $P(x)$ como producto de $x - c$ por el cociente. ¿Qué relación hay entre los ceros de la gráfica y los factores de $P$?`,
      explore: {
        params: [{ name: 'c', label: 'c', min: -3, max: 4, step: 0.5, value: 2 }],
        graph: graph({
          x: [-3.5, 4.5],
          y: [-30, 30],
          fns: [{ expr: 'x^3 - 2x^2 - 5x + 6', color: 'azul' }],
          segments: [{ from: ['c', 0], to: ['c', 'c^3 - 2c^2 - 5c + 6'], color: 'rojo', dashed: true }],
          points: [
            { x: 'c', y: 'c^3 - 2c^2 - 5c + 6', color: 'rojo' },
            { x: 'c', y: 0, color: 'verde' },
          ],
          alt: `Gráfica de x al cubo menos dos x al cuadrado menos cinco x más seis, con un punto rojo sobre la curva en la posición ce y un segmento vertical hasta el eje x. La altura del segmento es el residuo.`,
        }),
        readouts: [
          { label: r`Residuo al dividir entre $x - c$ (es $P(c)$)`, expr: 'c^3 - 2c^2 - 5c + 6', decimals: 2 },
        ],
        prompt: r`La altura del segmento rojo es el \rojo{residuo}. Cuando es cero, $x - c$ es un factor de $P$.`,
      },
    },

    formulas: [
      r`P(x) = (x - c)\,q(x) + R`,
      r`R = P(c) \quad \text{(teorema del residuo)}`,
      r`x - c \text{ es factor de } P(x) \iff P(c) = 0`,
    ],

    mistakes: [
      {
        wrong: r`Dividir entre $x + 3$ usando $c = 3$.`,
        right: r`$x + 3 = x - (-3)$, así que $c = -3$.`,
        why: r`El divisor siempre debe ser de la forma $x - c$. Si ves $x + 3$, el número que se coloca a la izquierda es $-3$. Comprueba: $x - c$ vale cero cuando $x = c$.`,
      },
      {
        wrong: r`Para $x^{3} - 7x + 6$ escribir solo los coeficientes $1,\ -7,\ 6$.`,
        right: r`Escribir $1,\ 0,\ -7,\ 6$.`,
        why: r`Falta la potencia $x^{2}$, y su coeficiente es $0$. Si no lo escribes, los coeficientes se corren de columna y el cociente sale mal.`,
      },
      {
        wrong: r`«Al dividir entre $x - 2$, el residuo es $P(-2)$».`,
        right: r`El residuo es $P(2)$.`,
        why: r`El residuo es $P(c)$ con el mismo $c$ del divisor $x - c$, no con su opuesto. Para $x - 2$, $c = 2$.`,
      },
    ],

    realWorld: r`Los programas de cálculo evalúan polinomios con un esquema equivalente a la división sintética (el método de Horner) porque usa muy pocas multiplicaciones: así se calculan rápido funciones como las que aparecen en gráficos por computadora.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'teorema-residuo':
        return teoremaResiduo(rng, level);
      case 'valor-k':
        return valorK(rng, level);
      case 'factorizar':
        return factorizar(rng, level);
      default:
        return dividir(rng, level);
    }
  },
});
