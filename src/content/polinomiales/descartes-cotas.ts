/**
 * Regla de los signos de Descartes y cotas superior e inferior de los ceros reales.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { synthetic, syntheticArray, joinTerms } from './_polinomiales-b';

const VARIANTS = ['regla-signos', 'variaciones-menos-x', 'cota', 'interpretar-cota'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Utilidades                                                                 */
/* -------------------------------------------------------------------------- */

/** Variaciones de signo de una lista de coeficientes (se ignoran los ceros). */
function variations(coefs: number[]): number {
  const nz = coefs.filter((c) => c !== 0);
  let v = 0;
  for (let i = 1; i < nz.length; i++) if (nz[i] * nz[i - 1] < 0) v++;
  return v;
}

/** V, V − 2, V − 4, … hasta 0 o 1. */
function possible(v: number): number[] {
  const out: number[] = [];
  for (let k = v; k >= 0; k -= 2) out.push(k);
  return out;
}

/** Coeficientes (de mayor a menor potencia) de P(−x). */
function minusX(P: Poly): Poly {
  const n = P.degree;
  return Poly.of(...P.coefNums().map((c, i) => ((n - i) % 2 === 0 ? c : -c)));
}

/** Secuencia de signos con los cambios resaltados en rojo. */
function signSequence(coefs: number[]): string {
  const nz = coefs.filter((c) => c !== 0);
  return nz
    .map((c, i) => {
      const s = c > 0 ? '+' : '-';
      return i > 0 && nz[i] * nz[i - 1] < 0 ? r`\rojo{${s}}` : s;
    })
    .join(r`,\ `);
}

function randomCoefs(rng: Rng, deg: number, opts: { gaps: boolean; lead: number; span?: number }): number[] {
  const span = opts.span ?? 6;
  for (let i = 0; i < 200; i++) {
    const cs = [opts.lead];
    for (let e = deg - 1; e >= 1; e--) cs.push(opts.gaps && rng.bool(0.3) ? 0 : rng.intNZ(-span, span));
    cs.push(rng.intNZ(-span, span));
    if (!opts.gaps || cs.slice(1, -1).some((c) => c === 0) || rng.bool(0.4)) return cs;
  }
  return [opts.lead, ...Array(deg - 1).fill(1), 1];
}

/** ¿El criterio confirma que c > 0 es cota superior? (coeficiente principal positivo). */
function upperOk(P: Poly, c: number): boolean {
  return synthetic(P, Frac.of(c)).bottom.every((b) => b.toNumber() >= 0);
}

/** ¿El criterio confirma que c < 0 es cota inferior? (coeficiente principal positivo). */
function lowerOk(P: Poly, c: number): boolean {
  return synthetic(P, Frac.of(c)).bottom.every((b, i) => (i % 2 === 0 ? b.toNumber() >= 0 : b.toNumber() <= 0));
}

const rowTex = (P: Poly, c: number): string => synthetic(P, Frac.of(c)).bottom.map((b) => fmt.num(b)).join(r`,\ `);

/* -------------------------------------------------------------------------- */
/*  Variante 1: regla de los signos                                            */
/* -------------------------------------------------------------------------- */

function reglaSignos(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 300; i++) {
    const deg = level === 1 ? rng.pick([3, 4]) : level === 2 ? rng.pick([4, 5]) : rng.pick([5, 6]);
    const coefs = randomCoefs(rng, deg, { gaps: level >= 2, lead: level === 3 ? rng.pick([1, 2, -1, -3]) : rng.pick([1, 2, 1, -1]) });
    const P = Poly.of(...coefs);
    const Pm = minusX(P);
    const vp = variations(coefs);
    const vn = variations(Pm.coefNums());
    // Evita el caso trivial en que ambas respuestas son únicas y cero a la vez.
    if (vp + vn === 0) continue;
    if (level === 1 && (vp > 3 || vn > 3)) continue;
    if (level >= 2 && vp + vn < 2) continue;
    const posList = possible(vp);
    const negList = possible(vn);
    return {
      variant: 'regla-signos',
      statement: r`Aplica la regla de los signos de Descartes a $P(x) = ${P.toLatex()}$. Escribe todos los números posibles de ceros reales **positivos** y de ceros reales **negativos**, separados con comas.`,
      answer: ans.multi([
        [r`Posibles ceros positivos`, ans.set(posList)],
        [r`Posibles ceros negativos`, ans.set(negList)],
      ]),
      seconds: level === 1 ? 70 : 110,
      hints: [
        r`Los ceros positivos se acotan con las variaciones de signo de $P(x)$: lee los coeficientes de izquierda a derecha, ignora los que valen cero y cuenta cuántas veces cambia el signo.`,
        r`Para los negativos haz lo mismo con $P(-x)$. El número de ceros posibles es esa cuenta, o esa cuenta menos $2$, menos $4$, y así hasta llegar a $0$ o $1$.`,
      ],
      solution: [
        step(
          r`Cuenta las variaciones de signo de $P(x)$: recorre los coeficientes (ignorando los ceros) y marca cada cambio de signo.`,
          r`P(x):\quad ${signSequence(coefs)} \;\Rightarrow\; ${vp} \text{ ${vp === 1 ? 'variación' : 'variaciones'}}`,
          { prompt: r`¿Cuántas variaciones de signo tiene $P(x)$?`, answer: ans.num(vp) },
        ),
        step(
          r`Para los ceros negativos, calcula $P(-x)$: los términos de potencia par no cambian y los de potencia impar cambian de signo. Luego cuenta sus variaciones.`,
          r`P(-x) = ${Pm.toLatex()}, \qquad ${signSequence(Pm.coefNums())} \;\Rightarrow\; ${vn} \text{ ${vn === 1 ? 'variación' : 'variaciones'}}`,
          { prompt: r`¿Cuántas variaciones de signo tiene $P(-x)$?`, answer: ans.num(vn) },
        ),
        step(
          r`El número de ceros positivos es igual al de variaciones de $P(x)$ o menor en una cantidad par. Lo mismo para los negativos con $P(-x)$.`,
          r`\text{positivos: } ${posList.join(', ')} \qquad \text{negativos: } ${negList.join(', ')}`,
        ),
      ],
    };
  }
  throw new Error('descartes-cotas: no se pudo generar (regla)');
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: P(−x) y sus variaciones                                        */
/* -------------------------------------------------------------------------- */

function variacionesMenosX(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 300; i++) {
    const deg = level === 1 ? 3 : level === 2 ? 4 : rng.pick([5, 6]);
    const coefs = randomCoefs(rng, deg, { gaps: level >= 2, lead: rng.pick([1, 2, -1, -2]) });
    const P = Poly.of(...coefs);
    if (P.degree !== deg) continue;
    const Pm = minusX(P);
    const vn = variations(Pm.coefNums());
    if (vn === 0) continue;
    // Expresión independiente de P(−x), término a término (sintaxis del motor).
    const orac = P.coefNums()
      .map((c, idx) => (c === 0 ? '' : `(${c})*(-x)^${deg - idx}`))
      .filter((t) => t !== '')
      .join(' + ');
    const subst = joinTerms(
      P.coefNums()
        .map((c, idx) => {
          const e = deg - idx;
          if (c === 0) return '';
          if (e === 0) return `${c}`;
          const pw = e === 1 ? '(-x)' : `(-x)^{${e}}`;
          return c === 1 ? pw : c === -1 ? `-${pw}` : `${c}${pw}`;
        })
        .filter((t) => t !== ''),
    );
    const oddTerm = P.coefNums().findIndex((c, idx) => c !== 0 && (deg - idx) % 2 === 1);
    const oddExp = oddTerm >= 0 ? deg - oddTerm : 1;
    const oddPow = oddExp === 1 ? 'x' : `x^{${oddExp}}`;
    return {
      variant: 'variaciones-menos-x',
      statement: r`Sea $P(x) = ${P.toLatex()}$. Escribe $P(-x)$ simplificado (con los términos ordenados de mayor a menor potencia) y el número de variaciones de signo de $P(-x)$.`,
      answer: ans.multi([
        [r`$P(-x)$`, ans.expr(Pm.toExpr(), { form: 'expanded' })],
        [r`Variaciones de signo de $P(-x)$`, ans.num(vn)],
      ]),
      oracle: { kind: 'equiv', expr: orac, part: 0 },
      seconds: level === 1 ? 70 : 100,
      hints: [
        r`Sustituye $x$ por $-x$: una potencia par de $-x$ da lo mismo que de $x$, y una potencia impar cambia el signo. Solo cambian de signo los términos con exponente impar.`,
        r`Una vez que tengas $P(-x)$, ignora los coeficientes cero y cuenta cuántas veces cambia el signo al leer de izquierda a derecha.`,
      ],
      solution: [
        step(
          r`Sustituye $x$ por $(-x)$ en cada término. Recuerda que $(-x)^{n} = x^{n}$ si $n$ es par y $(-x)^{n} = -x^{n}$ si $n$ es impar.`,
          r`P(-x) = ${subst}`,
        ),
        step(
          r`Simplifica: los términos de exponente impar (como $${oddPow}$) cambian de signo y los de exponente par se quedan igual.`,
          r`P(-x) = ${Pm.toLatex()}`,
          { prompt: r`¿Cuál es el coeficiente de $${oddPow}$ en $P(-x)$?`, answer: ans.num(Pm.coef(oddExp).toNumber()) },
        ),
        step(
          r`Cuenta los cambios de signo entre coeficientes consecutivos (ignorando los ceros).`,
          r`${signSequence(Pm.coefNums())} \;\Rightarrow\; ${vn} \text{ ${vn === 1 ? 'variación' : 'variaciones'}}`,
        ),
      ],
    };
  }
  throw new Error('descartes-cotas: no se pudo generar (P(-x))');
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: hallar la cota                                                 */
/* -------------------------------------------------------------------------- */

function cota(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 500; i++) {
    const upper = level === 1 ? true : rng.bool();
    const deg = level === 1 ? 3 : level === 2 ? rng.pick([3, 4]) : rng.pick([4, 5]);
    const coefs = randomCoefs(rng, deg, { gaps: level === 3, lead: rng.pick([1, 1, 2]), span: 7 });
    const P = Poly.of(...coefs);
    let found = 0;
    for (let k = 1; k <= 12; k++) {
      const c = upper ? k : -k;
      if (upper ? upperOk(P, c) : lowerOk(P, c)) {
        found = c;
        break;
      }
    }
    if (found === 0 || Math.abs(found) < 2 || Math.abs(found) > 5) continue;
    const tried = Array.from({ length: Math.abs(found) - 1 }, (_, k) => (upper ? k + 1 : -(k + 1)));
    const lines = tried.map((c) => `${c}:\\ ${rowTex(P, c)}`);
    const word = upper ? 'superior' : 'inferior';
    return {
      variant: 'cota',
      statement: upper
        ? r`Sea $P(x) = ${P.toLatex()}$. Usa división sintética y el teorema de las cotas para hallar el **menor entero positivo** que se puede confirmar como cota superior de los ceros reales de $P$.`
        : r`Sea $P(x) = ${P.toLatex()}$. Usa división sintética y el teorema de las cotas para hallar el **entero negativo más cercano a cero** que se puede confirmar como cota inferior de los ceros reales de $P$.`,
      answer: ans.num(found),
      seconds: 150,
      hints: [
        upper
          ? r`Divide entre $x - c$ con $c = 1, 2, 3, \dots$ Si todos los números de la fila de abajo son $0$ o positivos, $c$ es cota superior.`
          : r`Divide entre $x - c$ con $c = -1, -2, -3, \dots$ Si los números de la fila de abajo alternan de signo (el $0$ vale como positivo o como negativo), $c$ es cota inferior.`,
        r`Cuando una división no cumple el criterio, pasa a la siguiente. Con un coeficiente principal positivo, el primer número de abajo siempre es positivo.`,
      ],
      solution: [
        step(
          upper
            ? r`Teorema de las cotas (con coeficiente principal positivo): si $c > 0$ y todos los números de la fila de abajo de la división sintética entre $x - c$ son $\ge 0$, entonces $c$ es cota superior. Prueba $c = 1, 2, 3, \dots$ en orden.`
            : r`Teorema de las cotas (con coeficiente principal positivo): si $c < 0$ y los números de la fila de abajo de la división sintética entre $x - c$ alternan de signo (el $0$ cuenta como positivo o negativo según convenga), entonces $c$ es cota inferior. Prueba $c = -1, -2, -3, \dots$ en orden.`,
        ),
        step(
          upper
            ? r`Las primeras divisiones tienen algún número negativo en la fila de abajo, así que no confirman cota. Estas son sus filas de abajo:`
            : r`Las primeras divisiones no alternan de signo en la fila de abajo, así que no confirman cota. Estas son sus filas de abajo:`,
          r`\begin{aligned} ${lines.join(' \\\\ ')} \end{aligned}`,
          { prompt: r`¿Cuál es el residuo al dividir entre $x - (${upper ? 1 : -1})$?`, answer: ans.num(synthetic(P, Frac.of(upper ? 1 : -1)).rem.toNumber()) },
        ),
        step(
          upper
            ? r`Con $c = ${found}$ la fila de abajo no tiene números negativos: se cumple el criterio.`
            : r`Con $c = ${found}$ la fila de abajo alterna de signo (positivo, negativo, positivo…): se cumple el criterio.`,
          syntheticArray(P, Frac.of(found)),
        ),
        step(
          upper
            ? r`Por tanto $${found}$ es cota superior: ningún cero real de $P$ es mayor que $${found}$, y es el menor entero positivo que lo confirma.`
            : r`Por tanto $${found}$ es cota inferior: ningún cero real de $P$ es menor que $${found}$, y es el entero negativo más cercano a cero que lo confirma.`,
          upper ? r`\text{cota superior: } ${found}` : r`\text{cota ${word}: } ${found}`,
        ),
      ],
    };
  }
  throw new Error('descartes-cotas: no se pudo generar (cota)');
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: interpretar el criterio                                        */
/* -------------------------------------------------------------------------- */

function interpretarCota(rng: Rng, level: Level): Problem {
  const OPTIONS = (c: number): string[] => [
    r`El teorema confirma que $${c}$ es una cota **superior** de los ceros reales`,
    r`El teorema confirma que $${c}$ es una cota **inferior** de los ceros reales`,
    r`El teorema **no** confirma que $${c}$ sea cota (ni superior ni inferior)`,
  ];
  const targets: ('upper' | 'lower' | 'none')[] = level === 1 ? ['upper', 'none'] : ['upper', 'lower', 'none'];
  const target = rng.pick(targets);
  for (let i = 0; i < 600; i++) {
    const deg = level === 1 ? 3 : rng.pick([3, 4]);
    const coefs = randomCoefs(rng, deg, { gaps: level === 3, lead: rng.pick([1, 2]), span: 7 });
    const P = Poly.of(...coefs);
    const c = target === 'upper' ? rng.int(1, 5) : target === 'lower' ? -rng.int(1, 5) : rng.pick([-1, 1]) * rng.int(1, 4);
    const outcome: 'upper' | 'lower' | 'none' = c > 0 ? (upperOk(P, c) ? 'upper' : 'none') : lowerOk(P, c) ? 'lower' : 'none';
    if (outcome !== target) continue;
    const s = synthetic(P, Frac.of(c));
    const opts = OPTIONS(c);
    const idx = target === 'upper' ? 0 : target === 'lower' ? 1 : 2;
    const neg = s.bottom.findIndex((b) => b.toNumber() < 0);
    return {
      variant: 'interpretar-cota',
      statement: r`Sea $P(x) = ${P.toLatex()}$. Divide $P(x)$ entre $x ${c < 0 ? '+' : '-'} ${Math.abs(c)}$ con división sintética. Según el teorema de las cotas, ¿qué se puede concluir?`,
      answer: ans.choice(opts, idx),
      seconds: 90,
      hints: [
        r`Fíjate en el signo de $c$: con $c > 0$ solo se puede confirmar una cota superior; con $c < 0$, solo una inferior.`,
        c > 0
          ? r`Para $c > 0$ el criterio pide que todos los números de la fila de abajo sean $0$ o positivos.`
          : r`Para $c < 0$ el criterio pide que los números de la fila de abajo alternen de signo (positivo, negativo, positivo…; el $0$ vale como cualquiera).`,
      ],
      solution: [
        step(
          r`El divisor es $x ${c < 0 ? '+' : '-'} ${Math.abs(c)}$, así que $c = ${c}$. Haz la división sintética.`,
          syntheticArray(P, Frac.of(c)),
          { prompt: r`¿Cuál es el residuo?`, answer: ans.num(s.rem.toNumber()) },
        ),
        step(
          c > 0
            ? r`Como $c > 0$, revisa si los números de la fila de abajo son todos $\ge 0$. ${target === 'upper' ? 'Lo son' : `No lo son: el número en la posición ${neg + 1} es negativo`}.`
            : r`Como $c < 0$, revisa si la fila de abajo alterna de signo empezando en positivo. ${target === 'lower' ? 'Sí alterna' : 'No alterna'}.`,
          rowTex(P, c),
        ),
        step(
          target === 'upper'
            ? r`Se cumple el criterio: $${c}$ es una cota superior, es decir, ningún cero real de $P$ es mayor que $${c}$.`
            : target === 'lower'
              ? r`Se cumple el criterio: $${c}$ es una cota inferior, es decir, ningún cero real de $P$ es menor que $${c}$.`
              : r`No se cumple el criterio, así que el teorema no confirma que $${c}$ sea cota. (Eso no significa que no lo sea: solo que esta prueba no lo asegura; podrías intentar con un valor más alejado de cero.)`,
        ),
      ],
    };
  }
  throw new Error('descartes-cotas: no se pudo generar (interpretar)');
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'polinomiales/descartes-cotas',

  lesson: {
    intro: r`Antes de buscar los ceros de un polinomio conviene saber cuántos puede haber y dónde. La **regla de los signos de Descartes** acota cuántos ceros positivos y negativos tiene, solo contando cuántas veces cambia el signo de los coeficientes. El **teorema de las cotas** te da un intervalo $[a, b]$ fuera del cual no hay ceros reales, así que no pierdes tiempo buscando donde no hay.`,

    visual: {
      text: r`Para $P(x) = x^{3} - 2x^{2} - 5x + 6$, los signos de los coeficientes son $+,\ -,\ -,\ +$: hay \rojo{dos cambios}, así que $P$ tiene $2$ o $0$ ceros positivos (en realidad son dos: $1$ y $3$). Al cambiar $x$ por $-x$ queda $P(-x) = -x^{3} - 2x^{2} + 5x + 6$, con signos $-,\ -,\ +,\ +$: \rojo{un solo cambio}, así que hay exactamente $1$ cero negativo (es $-2$).

La segunda tabla muestra dos divisiones sintéticas. Entre $x - 4$ la fila de abajo no tiene negativos: \verde{$4$ es cota superior}. Entre $x + 3$ la fila de abajo alterna $+,\ -,\ +,\ -$: \naranja{$-3$ es cota inferior}. En la gráfica, todos los ceros quedan entre las dos rectas punteadas.`,
      figures: [
        {
          figure: table({
            headers: [r`Polinomio`, r`$x^{3}$`, r`$x^{2}$`, r`$x$`, r`$1$`, r`Variaciones`],
            rows: [
              [r`$P(x)$`, r`$1$`, r`$-2$`, r`$-5$`, r`$6$`, r`\rojo{2} (entre $1$ y $-2$, y entre $-5$ y $6$)`],
              [r`Signos`, r`$+$`, r`$-$`, r`$-$`, r`$+$`, r``],
              [r`$P(-x)$`, r`$-1$`, r`$-2$`, r`$5$`, r`$6$`, r`\rojo{1} (entre $-2$ y $5$)`],
              [r`Signos`, r`$-$`, r`$-$`, r`$+$`, r`$+$`, r``],
            ],
            alt: `Tabla con los coeficientes de P de x y de P de menos x, sus signos y su número de variaciones de signo: dos para P de x y una para P de menos x.`,
          }),
          caption: r`$2$ variaciones en $P(x)$: $2$ o $0$ ceros positivos. $1$ variación en $P(-x)$: exactamente $1$ cero negativo.`,
        },
        {
          figure: table({
            headers: [r`$c$`, r`Fila de abajo`, r`Conclusión`],
            rows: [
              [r`\verde{$4$}`, r`$1,\ 2,\ 3,\ 18$ (ningún negativo)`, r`\verde{cota superior}`],
              [r`\naranja{$-3$}`, r`$1,\ -5,\ 10,\ -24$ (alternan)`, r`\naranja{cota inferior}`],
            ],
            alt: `Tabla con dos divisiones sintéticas: entre x menos cuatro la fila de abajo es uno, dos, tres, dieciocho, así que cuatro es cota superior; entre x más tres es uno, menos cinco, diez, menos veinticuatro, que alterna, así que menos tres es cota inferior.`,
          }),
          caption: r`Todos los ceros reales de $P$ están en el intervalo $[-3,\ 4]$.`,
        },
        {
          figure: graph({
            x: [-4, 5],
            y: [-14, 20],
            fns: [{ expr: 'x^3 - 2x^2 - 5x + 6', color: 'azul' }],
            vlines: [
              { at: -3, color: 'naranja', dashed: true, label: r`-3` },
              { at: 4, color: 'verde', dashed: true, label: r`4` },
            ],
            points: [
              { x: -2, y: 0, color: 'rojo' },
              { x: 1, y: 0, color: 'rojo' },
              { x: 3, y: 0, color: 'rojo' },
            ],
            alt: `Gráfica de x al cubo menos dos x al cuadrado menos cinco x más seis con rectas punteadas verticales en menos tres y en cuatro. Los tres ceros, menos dos, uno y tres, quedan entre las dos rectas.`,
          }),
          caption: r`Los tres ceros ($-2$, $1$ y $3$) quedan entre la cota inferior \naranja{$-3$} y la cota superior \verde{$4$}.`,
        },
      ],
    },

    auditory: {
      script:
        'Antes de buscar los ceros de un polinomio, vale la pena preguntar cuántos puede haber. La regla de Descartes responde con un truco muy simple: cuenta cuántas veces cambia el signo de los coeficientes, leyendo de izquierda a derecha. Los coeficientes que valen cero se ignoran. ' +
        'Ese número de cambios es el máximo de ceros positivos. Y el número real de ceros positivos puede ser ese, o dos menos, o cuatro menos, siempre bajando de dos en dos, hasta llegar a cero o a uno. ' +
        'Para los ceros negativos haces lo mismo, pero con el polinomio evaluado en menos equis. Ahí cambian de signo solo los términos de exponente impar. ' +
        'Luego están las cotas. Con el coeficiente principal positivo, divides sintéticamente entre equis menos un número positivo. Si abajo no sale ningún número negativo, ese número es una cota superior: no hay ceros más grandes. ' +
        'Con un número negativo, si abajo los signos se van alternando, es una cota inferior. Así sabes en qué tramo buscar.',
      mnemonic: 'Cuenta los cambios, baja de dos en dos.',
      selfTalk: 'Explica en voz alta por qué, para contar ceros negativos, se cambia equis por menos equis y por qué el resultado baja de dos en dos.',
    },

    reading: {
      text: r`**Regla de los signos de Descartes.** Sea $P(x)$ un polinomio con coeficientes reales y término independiente distinto de cero. Sea $V$ el número de variaciones de signo en la sucesión de coeficientes de $P(x)$ (se ignoran los ceros). Entonces el número de ceros reales **positivos** (contando multiplicidad) es $V$ o $V - 2$ o $V - 4, \dots$, sin bajar de $0$. Los ceros **negativos** se obtienen igual, contando las variaciones de $P(-x)$.

**Procedimiento.**

1. Escribe los signos de los coeficientes de $P(x)$ y cuenta los cambios: $V_{+}$.
2. Calcula $P(-x)$ (solo cambian de signo los términos de grado impar) y cuenta sus cambios: $V_{-}$.
3. Los posibles ceros positivos son $V_{+},\ V_{+} - 2,\ \dots \ge 0$; los negativos, $V_{-},\ V_{-} - 2,\ \dots \ge 0$.

**Teorema de las cotas.** Sea $P$ con coeficiente principal positivo y divídelo sintéticamente entre $x - c$.

- Si $c > 0$ y todos los números de la fila de abajo son $\ge 0$, entonces $c$ es **cota superior**: no hay ceros mayores que $c$.
- Si $c < 0$ y los números de la fila de abajo alternan de signo (el $0$ vale como positivo o negativo), entonces $c$ es **cota inferior**: no hay ceros menores que $c$.

**Notas.** Si el coeficiente principal es negativo, multiplica $P$ por $-1$ (los ceros no cambian). Si el criterio falla, no se concluye nada: la cota podría existir de todos modos. Si el término independiente es $0$, saca factor común $x$ antes de aplicar la regla.`,
      terms: [
        { term: 'Variación de signo', def: r`Cambio de signo entre dos coeficientes no nulos consecutivos de un polinomio.` },
        { term: 'Cota superior / inferior', def: r`Número $b$ (o $a$) tal que ningún cero real de $P$ es mayor que $b$ (o menor que $a$).` },
      ],
    },

    kinesthetic: {
      activity: r`Con el deslizador $c$ divide en tu mente $P(x) = x^{3} - 2x^{2} - 5x + 6$ entre $x - c$: los cuatro números de la fila de abajo se muestran a la derecha. 1) Con $c$ positivo, busca el menor entero para el que los cuatro números sean $0$ o positivos y observa dónde queda la recta punteada respecto a los ceros. 2) Con $c$ negativo, busca el entero más cercano a cero para el que los signos alternen. 3) Después, en papel, haz el mismo experimento con $x^{3} + 2x^{2} - 4x - 8$: primero predice con Descartes cuántos ceros positivos y negativos puede tener, y compruébalo hallando los ceros (agrupa términos).`,
      explore: {
        params: [{ name: 'c', label: 'c', min: -5, max: 5, step: 1, value: 1 }],
        graph: graph({
          x: [-6, 6],
          y: [-30, 30],
          fns: [{ expr: 'x^3 - 2x^2 - 5x + 6', color: 'azul' }],
          vlines: [{ at: 'c', color: 'naranja', dashed: true }],
          points: [
            { x: -2, y: 0, color: 'rojo' },
            { x: 1, y: 0, color: 'rojo' },
            { x: 3, y: 0, color: 'rojo' },
          ],
          alt: `Gráfica de x al cubo menos dos x al cuadrado menos cinco x más seis con los tres ceros en rojo y una recta vertical punteada naranja en la posición ce.`,
        }),
        readouts: [
          { label: r`1.º número de abajo`, expr: '1', decimals: 0 },
          { label: r`2.º número de abajo`, expr: 'c - 2', decimals: 0 },
          { label: r`3.º número de abajo`, expr: 'c^2 - 2c - 5', decimals: 0 },
          { label: r`Residuo (último número)`, expr: 'c^3 - 2c^2 - 5c + 6', decimals: 0 },
        ],
        prompt: r`Mueve $c$ y mira la fila de abajo. ¿Para qué valores positivos de $c$ no hay negativos? ¿Para qué valores negativos de $c$ los signos alternan?`,
      },
    },

    formulas: [
      r`\#\{\text{ceros positivos}\} \in \{V,\ V-2,\ V-4,\ \dots\} \text{ con } V = \text{variaciones de } P(x)`,
      r`\#\{\text{ceros negativos}\} \in \{W,\ W-2,\ \dots\} \text{ con } W = \text{variaciones de } P(-x)`,
      r`c > 0,\ \text{fila de abajo} \ge 0 \;\Rightarrow\; c \text{ es cota superior}`,
    ],

    mistakes: [
      {
        wrong: r`«$x^{3} - 2x^{2} - 5x + 6$ tiene $2$ variaciones, así que tiene exactamente $2$ ceros positivos».`,
        right: r`«Tiene $2$ o $0$ ceros positivos».`,
        why: r`La regla da un máximo y el número real baja de dos en dos. Para saber cuál de los casos ocurre hay que buscar los ceros (por ejemplo con el teorema de los ceros racionales).`,
      },
      {
        wrong: r`Para $P(x) = x^{3} - 2x^{2} - 5x + 6$ escribir $P(-x) = -x^{3} + 2x^{2} + 5x - 6$.`,
        right: r`$P(-x) = -x^{3} - 2x^{2} + 5x + 6$`,
        why: r`Solo cambian de signo los términos de exponente impar ($x^{3}$ y $x$); los de exponente par ($x^{2}$) y el término constante no cambian. Cambiar todos los signos equivale a calcular $-P(x)$, que no es lo mismo.`,
      },
      {
        wrong: r`«$4$ es cota superior, así que el cero más grande es $4$».`,
        right: r`«Ningún cero es mayor que $4$»; el cero más grande aquí es $3$.`,
        why: r`Una cota superior solo dice que no hay ceros más grandes, no que el cero esté justo ahí.`,
      },
    ],

    realWorld: r`Los programas que resuelven ecuaciones polinómicas numéricamente usan estas ideas para saber en qué intervalo buscar las raíces y cuántas esperar, y así no probar valores donde no puede haber ninguna.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'variaciones-menos-x':
        return variacionesMenosX(rng, level);
      case 'cota':
        return cota(rng, level);
      case 'interpretar-cota':
        return interpretarCota(rng, level);
      default:
        return reglaSignos(rng, level);
    }
  },
});
