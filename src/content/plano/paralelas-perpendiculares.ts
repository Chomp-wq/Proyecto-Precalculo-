/**
 * Rectas paralelas y perpendiculares: clasificar un par de rectas, hallar la paralela o la
 * perpendicular por un punto y encontrar el parámetro k que hace paralelas o perpendiculares.
 */
import { defineTopic, r, ans, step, fmt, table, graph, Frac } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { addText, generalForm, lineExpr, lineTex, pointSlopeTex, randomSlope } from './_plano';

const VARIANTS = ['clasificar', 'paralela-por-punto', 'perpendicular-por-punto', 'valor-de-k'] as const;
type Variant = (typeof VARIANTS)[number];

type Form = 'slope' | 'general' | 'standard';

/** La recta y = mx + b escrita en la forma pedida (la general puede escalarse para ocultar que es la misma). */
function render(m: Frac, b: Frac, form: Form, scale = 1): string {
  if (form === 'slope') return lineTex(m, b);
  const g = generalForm(m, b);
  const [A, B, C] = [g.A * scale, g.B * scale, g.C * scale];
  return form === 'general' ? `${fmt.terms([[A, 'x'], [B, 'y'], [C, '']])} = 0` : `${fmt.terms([[A, 'x'], [B, 'y']])} = ${-C}`;
}

/** Paso «lee la pendiente de esta recta» (con pregunta guiada). */
function slopeStep(name: string, m: Frac, b: Frac, form: Form, tex: string): SolutionStep {
  const ask = { prompt: r`¿Cuál es la pendiente $${name}$ de la recta $${tex}$?`, answer: ans.frac(m) };
  return form === 'slope'
    ? step(r`En $${tex}$ la pendiente es el coeficiente de $x$.`, r`${name} = ${fmt.num(m)}`, ask)
    : step(r`Despeja $y$ en $${tex}$ para leer la pendiente.`, r`${lineTex(m, b)} \qquad\Rightarrow\qquad ${name} = ${fmt.num(m)}`, ask);
}

/** Pendiente perpendicular: el recíproco con signo contrario. */
const perpSlope = (m: Frac): Frac => Frac.of(-m.d, m.n);

/* -------------------------------------------------------------------------- */
/*  Variante 1: clasificar un par de rectas                                    */
/* -------------------------------------------------------------------------- */

type Relation = 'par' | 'perp' | 'neither' | 'coin';

const OPTION_TEXT = [r`Paralelas (distintas)`, r`Perpendiculares`, r`Ni paralelas ni perpendiculares`, r`Son la misma recta`];
const OPTION_INDEX: Record<Relation, number> = { par: 0, perp: 1, neither: 2, coin: 3 };

function clasificar(rng: Rng, level: Level): Problem {
  let m1 = Frac.of(2), m2 = Frac.of(2);
  let b1 = Frac.of(1), b2 = Frac.of(-3);
  let rel: Relation = 'par';
  for (let i = 0; i < 500; i++) {
    rel = rng.pick<Relation>(level === 3 ? ['par', 'perp', 'neither', 'neither', 'coin'] : ['par', 'perp', 'neither', 'par', 'perp']);
    m1 = level === 1 ? Frac.of(rng.intNZ(-4, 4)) : randomSlope(rng, level === 2 ? 4 : 5, level === 2 ? 3 : 4);
    b1 = Frac.of(rng.intNZ(-6, 6));
    b2 = Frac.of(rng.intNZ(-6, 6));
    if (rel === 'par') m2 = m1;
    else if (rel === 'coin') {
      m2 = m1;
      b2 = b1;
    } else if (rel === 'perp') m2 = perpSlope(m1);
    else m2 = rng.pick([m1.neg(), Frac.of(m1.d, m1.n), m1.add(rng.pick([1, -1, 2]))]);
    if (rel !== 'coin' && b1.equals(b2) && m1.equals(m2)) continue;
    if (rel === 'neither' && (m2.equals(m1) || m2.mul(m1).equals(-1) || m2.isZero())) continue;
    if (m1.mul(m2).equals(-1) !== (rel === 'perp')) continue;
    break;
  }
  const forms: [Form, Form] = level === 1 ? ['slope', 'slope'] : level === 2 ? (rng.bool() ? ['slope', 'general'] : ['general', 'slope']) : ['standard', 'standard'];
  const scale = rel === 'coin' ? rng.pick([2, -2, 3]) : 1;
  const tex1 = render(m1, b1, forms[0]);
  const tex2 = render(m2, b2, forms[1], scale);
  const product = m1.mul(m2);

  const compare: SolutionStep =
    rel === 'par'
      ? step(
          r`Las pendientes son iguales y las intersecciones con el eje $y$ son distintas ($b_1 = ${fmt.num(b1)}$ y $b_2 = ${fmt.num(b2)}$): son dos rectas distintas con la misma inclinación, es decir, paralelas.`,
          r`m_1 = m_2 = ${fmt.num(m1)}`,
        )
      : rel === 'coin'
        ? step(
            r`Las pendientes son iguales y las intersecciones con el eje $y$ también ($b_1 = b_2 = ${fmt.num(b1)}$): las dos ecuaciones describen la **misma** recta. No se les llama paralelas distintas.`,
            r`m_1 = m_2 = ${fmt.num(m1)}, \qquad b_1 = b_2 = ${fmt.num(b1)}`,
          )
        : rel === 'perp'
          ? step(
              r`Multiplica las pendientes: si el producto es $-1$, las rectas son perpendiculares (cada pendiente es el recíproco de la otra con signo contrario).`,
              r`m_1 \cdot m_2 = ${fmt.paren(m1)}\cdot ${fmt.paren(m2)} = -1`,
              { prompt: r`¿Cuánto vale $m_1 \cdot m_2$?`, answer: ans.frac(product) },
            )
          : step(
              r`Las pendientes son distintas, así que no son paralelas; y su producto no es $-1$, así que tampoco son perpendiculares.`,
              r`m_1 \cdot m_2 = ${fmt.paren(m1)}\cdot ${fmt.paren(m2)} = ${fmt.num(product)} \neq -1`,
              { prompt: r`¿Cuánto vale $m_1 \cdot m_2$?`, answer: ans.frac(product) },
            );

  return {
    variant: 'clasificar',
    statement: r`Decide cómo son entre sí las rectas $${tex1}$ y $${tex2}$.`,
    answer: ans.choice(OPTION_TEXT, OPTION_INDEX[rel]),
    seconds: 80,
    hints: [
      r`Calcula la pendiente de cada recta (si hace falta, despeja $y$).`,
      r`Paralelas: misma pendiente (e intersecciones distintas). Perpendiculares: el producto de las pendientes es $-1$.`,
    ],
    solution: [slopeStep('m_1', m1, b1, forms[0], tex1), slopeStep('m_2', m2, b2, forms[1], tex2), compare],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variantes 2 y 3: paralela / perpendicular por un punto                     */
/* -------------------------------------------------------------------------- */

function porPunto(rng: Rng, level: Level, kind: 'paralela' | 'perpendicular'): Problem {
  let m1 = Frac.of(2), b1 = Frac.of(1), m = Frac.of(2), b = Frac.of(0);
  let x0 = 0, y0 = 0;
  for (let i = 0; i < 1000; i++) {
    m1 = level === 1 ? Frac.of(rng.intNZ(-4, 4)) : randomSlope(rng, 4, 3);
    if (level === 2 && m1.isInt()) continue;
    b1 = Frac.of(rng.intNZ(-6, 6));
    x0 = rng.int(-6, 6);
    y0 = rng.int(-6, 6);
    if (x0 === 0 || y0 === 0) continue;
    m = kind === 'paralela' ? m1 : perpSlope(m1);
    b = m.mul(-x0).add(y0);
    if (m1.mul(x0).add(b1).equals(y0)) continue; // el punto no debe estar en la recta dada
    if (level < 3 ? !b.isInt() : b.d > 5) continue;
    if (kind === 'perpendicular' && level === 1 && m1.equals(m.neg())) continue; // (m = ±1 sería trivial)
    break;
  }
  const form: Form = level < 3 ? 'slope' : 'standard';
  const given = render(m1, b1, form);
  const mid = fmt.terms([[m, 'x'], [m.mul(-x0), ''], [y0, '']]);
  const fin = fmt.terms([[m, 'x'], [b, '']]);
  const noun = kind === 'paralela' ? 'paralela' : 'perpendicular';

  return {
    variant: kind === 'paralela' ? 'paralela-por-punto' : 'perpendicular-por-punto',
    statement: r`Halla la ecuación de la recta ${noun} a $${given}$ que pasa por el punto $${fmt.point(x0, y0)}$. Escríbela en la forma $y = mx + b$.`,
    answer: ans.eq('y', lineExpr(m, b), 'explicit'),
    answerLatex: lineTex(m, b),
    seconds: level === 3 ? 160 : 120,
    hints: [
      kind === 'paralela'
        ? r`Una recta paralela tiene la misma pendiente que la dada. Calcula esa pendiente.`
        : r`Una recta perpendicular tiene como pendiente el recíproco de la dada con el signo contrario.`,
      r`Con la nueva pendiente y el punto, usa $y - y_1 = m(x - x_1)$ y despeja $y$.`,
    ],
    solution: [
      slopeStep('m_1', m1, b1, form, given),
      kind === 'paralela'
        ? step(r`Las rectas paralelas tienen la misma pendiente, así que la recta buscada tiene pendiente $m = m_1$.`, r`m = ${fmt.num(m1)}`)
        : step(
            r`Las rectas perpendiculares tienen pendientes recíprocas y de signo contrario: invierte la fracción y cambia el signo. Así $m_1 \cdot m = -1$.`,
            r`m = -\frac{1}{m_1} = ${fmt.num(m)}`,
            { prompt: r`¿Cuál es la pendiente de la recta perpendicular?`, answer: ans.frac(m) },
          ),
      step(r`Sustituye la pendiente nueva y el punto dado en la forma punto-pendiente.`, r`${pointSlopeTex(m, x0, y0)}`),
      step(
        r`Distribuye, ${addText(y0, true)} a ambos lados y reduce para despejar $y$.`,
        mid === fin ? r`y = ${fin}` : r`y = ${mid} = ${fin}`,
        { prompt: r`¿Cuánto vale $b$?`, answer: ans.frac(b) },
      ),
      step(r`La recta buscada es $${lineTex(m, b)}$. Comprueba: al sustituir $x = ${x0}$ se obtiene $y = ${y0}$.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: valor de k                                                     */
/* -------------------------------------------------------------------------- */

function valorK(rng: Rng, level: Level): Problem {
  const perp = level === 1 ? false : level === 2 ? true : rng.bool();
  let m1 = Frac.of(2), b1 = Frac.of(1);
  let c = 4, d = 8, k = 0;
  for (let i = 0; i < 500; i++) {
    m1 = level === 1 ? Frac.of(rng.intNZ(-4, 4)) : level === 2 ? Frac.of(rng.intNZ(-4, 4)) : randomSlope(rng, 4, 3);
    b1 = Frac.of(rng.intNZ(-6, 6));
    if (!perp) {
      // m2 = -k/c = m1  →  k = -c·m1 (entero si c es múltiplo del denominador)
      c = m1.d * rng.intNZ(-3, 3);
      k = -c * m1.n / m1.d;
    } else {
      // m1·m2 = -1 con m2 = -k/c  →  k = c/m1 (entero si c es múltiplo del numerador)
      c = Math.abs(m1.n) * rng.intNZ(-3, 3);
      k = (c * m1.d) / m1.n;
    }
    d = rng.intNZ(-9, 9);
    if (k === 0 || k === 1 || Math.abs(c) > 9 || Math.abs(k) > 12) continue;
    if (!perp && Frac.of(d, c).equals(b1)) continue; // evita que coincidan
    break;
  }
  const line2 = `${fmt.terms([[1, 'kx'], [c, 'y']])} = ${d}`;
  const m2k = fmt.terms([[Frac.of(-1, c), 'k']]); // -k/c como coeficiente de k
  const m1tex = fmt.num(m1);
  const word = perp ? 'perpendiculares' : 'paralelas';

  return {
    variant: 'valor-de-k',
    statement: r`Halla el valor de $k$ para que las rectas $${lineTex(m1, b1)}$ y $${line2}$ sean ${word}.`,
    answer: ans.num(k),
    oracle: perp
      ? { kind: 'roots', lhs: `(${m1.toExpr()})*(-k/(${c}))`, rhs: '-1', var: 'k' }
      : { kind: 'roots', lhs: `-k/(${c})`, rhs: m1.toExpr(), var: 'k' },
    seconds: 120,
    hints: [
      r`Despeja $y$ en la segunda ecuación: la pendiente quedará en términos de $k$.`,
      perp ? r`Perpendiculares: el producto de las pendientes es $-1$.` : r`Paralelas: las pendientes son iguales.`,
    ],
    solution: [
      step(r`La primera recta ya está en la forma $y = mx + b$: su pendiente es $m_1 = ${m1tex}$.`),
      step(
        r`Despeja $y$ en la segunda ecuación para leer su pendiente en términos de $k$.`,
        r`${fmt.coef(c, 'y')} = ${fmt.terms([[-1, 'kx'], [d, '']])} \quad\Rightarrow\quad m_2 = ${m2k}`,
      ),
      step(
        perp ? r`Rectas perpendiculares: el producto de las pendientes es $-1$.` : r`Rectas paralelas: las pendientes son iguales.`,
        perp ? r`${fmt.paren(m1)}\left(${m2k}\right) = -1` : r`${m2k} = ${m1tex}`,
      ),
      step(
        perp ? r`Despeja $k$: divide entre el coeficiente de $k$ en el lado izquierdo.` : r`Despeja $k$ multiplicando ambos lados por $${-c}$.`,
        r`k = ${k}`,
        { prompt: r`¿Cuánto vale $k$?`, answer: ans.num(k) },
      ),
      step(r`Comprueba: con $k = ${k}$ la segunda recta tiene pendiente $m_2 = ${fmt.num(Frac.of(-k, c))}$${perp ? r`, y $m_1 m_2 = -1$` : r`, igual que $m_1$`}.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'plano/paralelas-perpendiculares',

  lesson: {
    intro: r`La pendiente dice la inclinación de una recta, así que compararlas permite saber cómo se relacionan dos rectas sin dibujarlas. Dos rectas son **paralelas** si tienen la misma pendiente (y no son la misma recta), y son **perpendiculares** si sus pendientes son recíprocas con signo contrario, es decir, su producto es $-1$. Con eso puedes escribir la ecuación de la paralela o la perpendicular a una recta por un punto dado.`,

    visual: {
      text: r`En la primera figura, las rectas \azul{azul} y \morado{morada} suben \verde{2} por cada \naranja{1} que avanzan: tienen la misma pendiente y por eso nunca se cruzan; solo cambia dónde cortan al eje $y$.

En la segunda figura las rectas se cortan en ángulo recto. La azul sube \verde{2} por cada \naranja{1} que avanza ($m_1 = 2$); la morada avanza \naranja{2} y **baja** \verde{1} ($m_2 = -\frac{1}{2}$). Fíjate cómo los pasos se «voltean»: el cambio vertical de una es el horizontal de la otra, y uno de los dos es negativo. Por eso

$$m_1 \cdot m_2 = 2 \cdot \left(-\tfrac{1}{2}\right) = -1.$$`,
      figures: [
        {
          figure: graph({
            x: [-3, 4],
            y: [-6, 7],
            equalAspect: true,
            fns: [
              { expr: '2x + 1', color: 'azul' },
              { expr: '2x - 3', color: 'morado' },
            ],
            segments: [
              { from: [0, 1], to: [1, 1], color: 'naranja', label: r`1` },
              { from: [1, 1], to: [1, 3], color: 'verde', label: r`2` },
              { from: [0, -3], to: [1, -3], color: 'naranja', label: r`1` },
              { from: [1, -3], to: [1, -1], color: 'verde', label: r`2` },
            ],
            alt: `Dos rectas paralelas, una azul y otra morada, que suben dos unidades por cada unidad que avanzan. La azul cruza el eje y en uno y la morada en menos tres.`,
          }),
          caption: r`Rectas paralelas: $m_1 = m_2 = 2$.`,
        },
        {
          figure: graph({
            x: [-1, 7],
            y: [-1, 7],
            equalAspect: true,
            fns: [
              { expr: '2x - 1', color: 'azul' },
              { expr: '-x/2 + 4', color: 'morado' },
            ],
            segments: [
              { from: [2, 3], to: [3, 3], color: 'naranja', label: r`1` },
              { from: [3, 3], to: [3, 5], color: 'verde', label: r`2` },
              { from: [2, 3], to: [4, 3], color: 'naranja', label: r`2` },
              { from: [4, 3], to: [4, 2], color: 'verde', label: r`-1` },
            ],
            points: [{ x: 2, y: 3, color: 'rojo', label: r`(2, 3)` }],
            alt: `Dos rectas que se cortan en ángulo recto en el punto dos coma tres. La azul sube dos por cada uno que avanza; la morada baja uno por cada dos que avanza.`,
          }),
          caption: r`Rectas perpendiculares: $m_1 = 2$ y $m_2 = -\frac{1}{2}$; el producto es $-1$.`,
        },
        {
          figure: table({
            headers: [r`Relación`, r`Condición`, r`Ejemplo`],
            rows: [
              [r`Paralelas`, r`$m_1 = m_2$ y $b_1 \neq b_2$`, r`$y = 3x + 1$ y $y = 3x - 4$`],
              [r`Perpendiculares`, r`$m_1 \cdot m_2 = -1$`, r`$y = 3x + 1$ y $y = -\frac{1}{3}x + 2$`],
            ],
            alt: `Tabla con las condiciones de pendientes para rectas paralelas, igualdad de pendientes, y perpendiculares, producto igual a menos uno, con un ejemplo de cada una.`,
          }),
          caption: r`Resumen de las dos condiciones.`,
        },
      ],
    },

    auditory: {
      script:
        'Compara dos rectas mirando solo sus pendientes. Si dos rectas tienen exactamente la misma pendiente, suben o bajan igual, y por eso nunca se cruzan: son paralelas. Eso sí, deben cruzar el eje vertical en lugares distintos; si cruzan en el mismo lugar, son la misma recta. ' +
        'Para que dos rectas sean perpendiculares, es decir, que se crucen formando una esquina perfecta, sus pendientes son una especie de espejo. Una es el inverso de la otra, y además con signo contrario. Si una pendiente es dos, la otra es menos un medio. Si una es tres cuartos, la otra es menos cuatro tercios. ' +
        'Una forma de comprobarlo: multiplica las dos pendientes. Si el resultado es menos uno, son perpendiculares. ' +
        'Para escribir la paralela por un punto, copias la pendiente. Para la perpendicular, volteas la fracción y cambias el signo. Después usas el punto para encontrar la ecuación completa.',
      mnemonic: 'Paralelas: misma pendiente. Perpendiculares: voltea la fracción y cambia el signo.',
      selfTalk: 'Si una recta tiene pendiente menos tres quintos, ¿qué pendiente tiene una perpendicular a ella? Explica en voz alta cómo lo obtienes y cómo comprobarías que el resultado es correcto.',
    },

    reading: {
      text: r`**Definiciones.** Sean $\ell_1$ y $\ell_2$ dos rectas no verticales con pendientes $m_1$ y $m_2$.

- $\ell_1 \parallel \ell_2$ (**paralelas**) si $m_1 = m_2$ y no son la misma recta (sus intersecciones con el eje $y$ son distintas).
- $\ell_1 \perp \ell_2$ (**perpendiculares**) si $m_1 \cdot m_2 = -1$, es decir, $m_2 = -\dfrac{1}{m_1}$.

**Procedimiento (recta por un punto).**

1. Calcula la pendiente $m_1$ de la recta dada (si está en forma general, despeja $y$).
2. Obtén la pendiente buscada: $m = m_1$ para una paralela, $m = -\frac{1}{m_1}$ para una perpendicular.
3. Usa la forma punto-pendiente $y - y_0 = m(x - x_0)$ con el punto dado.
4. Despeja $y$ si se pide la forma $y = mx + b$.

**Notas.**

- Para la forma general $Ax + By + C = 0$: dos rectas con $B \neq 0$ son paralelas si $-\frac{A_1}{B_1} = -\frac{A_2}{B_2}$.
- Una recta horizontal ($m = 0$) es perpendicular a cualquier recta vertical; la fórmula del producto no aplica porque la vertical no tiene pendiente.
- Dos rectas verticales son paralelas entre sí.
- Para decidir si dos ecuaciones describen la misma recta, compara también las intersecciones.`,
      terms: [
        { term: 'Rectas paralelas', def: r`Rectas del plano que no se cruzan; tienen la misma pendiente y son distintas.` },
        { term: 'Rectas perpendiculares', def: r`Rectas que se cruzan formando un ángulo recto; el producto de sus pendientes es $-1$.` },
        { term: 'Recíproco negativo', def: r`El número que resulta de invertir una fracción y cambiarle el signo: el de $\frac{a}{b}$ es $-\frac{b}{a}$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $a$: la recta \azul{azul} tiene pendiente $a$, la \morado{morada} es la perpendicular por el origen y la \naranja{naranja} punteada es una paralela a la azul. **Predice** antes de cada movimiento qué pendiente tendrá la morada y comprueba con la lectura. Luego, en papel cuadriculado, dibuja una recta, marca un punto fuera de ella y traza con la escuadra la paralela y la perpendicular por ese punto; mide cuánto sube y avanza cada una y comprueba el producto.`,
      explore: {
        params: [{ name: 'a', label: r`a`, min: 0.5, max: 3, step: 0.5, value: 2 }],
        graph: graph({
          x: [-6, 6],
          y: [-6, 6],
          equalAspect: true,
          fns: [
            { expr: 'a*x', color: 'azul' },
            { expr: '-x/a', color: 'morado' },
            { expr: 'a*x + 3', color: 'naranja', dashed: true },
          ],
          points: [{ x: 0, y: 0, color: 'rojo' }],
          alt: `Una recta azul con pendiente a que pasa por el origen, una recta morada perpendicular a ella por el origen y una recta naranja punteada paralela a la azul que cruza el eje y en tres.`,
        }),
        readouts: [
          { label: r`Pendiente de la recta azul`, expr: 'a', decimals: 2 },
          { label: r`Pendiente de la recta morada`, expr: '-1/a', decimals: 2 },
          { label: r`Producto de las pendientes azul y morada`, expr: 'a*(-1/a)', decimals: 2 },
        ],
        prompt: r`La recta \naranja{punteada} siempre es paralela a la \azul{azul} (misma pendiente) y la \morado{morada} siempre es perpendicular a ella. ¿Cuánto vale siempre el producto de las pendientes de la azul y la morada?`,
      },
    },

    formulas: [
      r`\ell_1 \parallel \ell_2 \iff m_1 = m_2 \ (\text{y } b_1 \neq b_2)`,
      r`\ell_1 \perp \ell_2 \iff m_1 \cdot m_2 = -1 \iff m_2 = -\frac{1}{m_1}`,
    ],

    mistakes: [
      {
        wrong: r`La perpendicular a $y = 2x + 1$ tiene pendiente $-2$.`,
        right: r`La perpendicular tiene pendiente $-\frac{1}{2}$.`,
        why: r`Cambiar solo el signo no basta: también hay que invertir la fracción. Comprueba con el producto: $2 \cdot (-2) = -4$, no $-1$.`,
      },
      {
        wrong: r`La perpendicular a una recta de pendiente $\frac{3}{4}$ tiene pendiente $\frac{4}{3}$.`,
        right: r`Tiene pendiente $-\frac{4}{3}$.`,
        why: r`Invertir la fracción sin cambiar el signo da una pendiente cuyo producto con la original es $+1$, no $-1$.`,
      },
      {
        wrong: r`$y = 2x + 3$ y $2y = 4x + 6$ son paralelas porque tienen la misma pendiente.`,
        right: r`Son la misma recta: $2y = 4x + 6$ equivale a $y = 2x + 3$.`,
        why: r`Para que sean paralelas distintas, además de la pendiente, las intersecciones con el eje $y$ deben ser diferentes. Despeja $y$ antes de comparar.`,
      },
    ],

    realWorld: r`Los diseñadores usan líneas paralelas (vías del tren, rayas de una carretera) y perpendiculares (esquinas de edificios, cuadrículas de calles); verificarlas con pendientes permite que un programa de dibujo o un mapa lo haga automáticamente.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'paralela-por-punto':
        return porPunto(rng, level, 'paralela');
      case 'perpendicular-por-punto':
        return porPunto(rng, level, 'perpendicular');
      case 'valor-de-k':
        return valorK(rng, level);
      default:
        return clasificar(rng, level);
    }
  },
});
