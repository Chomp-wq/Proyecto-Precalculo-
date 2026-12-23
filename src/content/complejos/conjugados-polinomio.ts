/**
 * Polinomios con ceros dados: teorema de los ceros conjugados y construcción de P(x) con coeficientes reales.
 */
import { defineTopic, r, ans, step, fmt, Poly } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { Cx, plane } from './_complejos';

const VARIANTS = ['real-y-complejo', 'solo-complejo', 'ceros-faltantes', 'reconocer'] as const;
type Variant = (typeof VARIANTS)[number];

/** `bi` en LaTeX (b > 0): `i`, `3i`. */
const bi = (b: number): string => (b === 1 ? 'i' : `${b}i`);

/** Factor lineal `(x - c)` para un cero real. */
const linFactor = (c: number): string => `(${fmt.linear(1, -c)})`;

/** Factor `(x - (a + bi))` para un cero complejo. */
const cxFactor = (z: Cx): string => `(x - ${z.paren()})`;

/** Expresión del motor de x² − 2ax + a² + b² como (x − a)² + b². */
const pairExpr = (a: number, b: number): string => `((x-(${a}))^2+${b * b})`;

/** Polinomio x² − 2ax + (a² + b²), con ceros a ± bi. */
const pairPoly = (a: number, b: number): Poly => Poly.of(1, -2 * a, a * a + b * b);

/** Pasos que explican por qué el producto de los factores conjugados es real: (x − a)² + b². */
function pairSteps(a: number, b: number, lead: string, withAsk: boolean): SolutionStep[] {
  const base = a === 0 ? 'x' : `(${fmt.linear(1, -a)})`;
  const z = Cx.of(a, b);
  const zc = z.conj();
  const q = pairPoly(a, b);
  const first = step(
    lead +
      r`Multiplica los dos factores complejos. Agrupa $${base}$ como un solo término: queda una diferencia de cuadrados, y $i^2 = -1$ la vuelve una suma.`,
    r`${cxFactor(z)}${cxFactor(zc)} = ${base}^{2} - (${bi(b)})^{2} = ${base}^{2} + ${b * b}`,
  );
  const second = step(
    r`Desarrolla el cuadrado: el resultado es una cuadrática con coeficientes **reales**, como debe ser.`,
    r`= ${q.toLatex('x')}`,
  );
  if (withAsk) {
    second.ask = { prompt: r`Al desarrollar $${base}^{2} + ${b * b}$, ¿cuál es el término constante?`, answer: ans.num(a * a + b * b) };
  }
  return a === 0 ? [first] : [first, second];
}

/** Descripción del coeficiente principal. */
const leadText = (k: number): string => r`coeficiente principal $${k}$`;

/* -------------------------------------------------------------------------- */
/*  Variante 1: un cero real y un cero complejo (grado 3)                      */
/* -------------------------------------------------------------------------- */

function realYComplejo(rng: Rng, level: Level): Problem {
  const k = level === 3 ? rng.pick([2, 3, -1, -2]) : 1;
  const rr = rng.intNZ(level === 1 ? -3 : -5, level === 1 ? 3 : 5);
  const a = level === 1 ? rng.pick([-2, -1, 1, 2]) : rng.intNZ(-4, 4);
  const b = rng.int(1, level === 1 ? 3 : 4);
  const z = Cx.of(a, b);
  const zc = z.conj();
  const Q = pairPoly(a, b);
  const P = Poly.of(k).mul(Poly.of(1, -rr)).mul(Q);

  const steps: SolutionStep[] = [
    step(
      r`Los coeficientes de $P$ son reales, así que los ceros no reales vienen en parejas conjugadas: si $${z.latex()}$ es un cero, también lo es su conjugado $${zc.latex()}$. Ya tienes los tres ceros que corresponden al grado $3$.`,
      r`x = ${rr}, \quad x = ${z.latex()}, \quad x = ${zc.latex()}`,
      { prompt: r`¿Cuál es la parte imaginaria del cero que falta?`, answer: ans.num(-b) },
    ),
    step(
      r`Cada cero $c$ aporta un factor $(x - c)$; el coeficiente principal multiplica a todos.`,
      r`P(x) = ${k === 1 ? '' : k === -1 ? '-' : k}${linFactor(rr)}${cxFactor(z)}${cxFactor(zc)}`,
    ),
    ...pairSteps(a, b, '', true),
    step(
      r`Multiplica el factor real por la cuadrática.`,
      r`${linFactor(rr)}(${Q.toLatex('x')}) = ${Poly.of(1, -rr).mul(Q).toLatex('x')}`,
    ),
  ];
  if (k !== 1) {
    steps.push(step(r`Multiplica todo por el coeficiente principal $${k}$ y obtienes $P(x)$.`, r`P(x) = ${P.toLatex('x')}`));
  }

  return {
    variant: 'real-y-complejo',
    statement: r`Halla el polinomio $P(x)$ de grado $3$ con coeficientes reales y ${leadText(k)} que tiene como ceros $${rr}$ y $${z.latex()}$. Escríbelo desarrollado.`,
    answer: ans.expr(P.toExpr('x'), { form: 'expanded' }),
    answerLatex: r`P(x) = ${P.toLatex('x')}`,
    oracle: { kind: 'equiv', expr: `${k}*(x-(${rr}))*${pairExpr(a, b)}` },
    seconds: level === 1 ? 120 : 180,
    hints: [
      r`Como $P$ tiene coeficientes reales, $${zc.latex()}$ también es un cero. Con él ya tienes los tres ceros.`,
      r`Multiplica primero los dos factores complejos: $(x - ${z.paren()})(x - ${zc.paren()})$ da una cuadrática con coeficientes reales. Después multiplica por $${linFactor(rr)}$${k === 1 ? '' : r` y por $${k}$`}.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: solo ceros complejos                                           */
/* -------------------------------------------------------------------------- */

function soloComplejo(rng: Rng, level: Level): Problem {
  if (level < 3) {
    const a = level === 1 ? rng.pick([0, 0, -2, -1, 1, 2]) : rng.intNZ(-5, 5);
    const b = rng.int(1, level === 1 ? 4 : 5);
    const z = Cx.of(a, b);
    const zc = z.conj();
    const P = pairPoly(a, b);
    return {
      variant: 'solo-complejo',
      statement: r`Halla el polinomio $P(x)$ de grado $2$ con coeficientes reales y coeficiente principal $1$ que tiene como cero $${z.latex()}$. Escríbelo desarrollado.`,
      answer: ans.expr(P.toExpr('x'), { form: 'expanded' }),
      answerLatex: r`P(x) = ${P.toLatex('x')}`,
      oracle: { kind: 'equiv', expr: pairExpr(a, b) },
      seconds: 90,
      hints: [
        r`El conjugado $${zc.latex()}$ también es un cero, porque los coeficientes son reales. Un polinomio de grado $2$ ya no necesita más.`,
        r`Multiplica $(x - ${z.paren()})(x - ${zc.paren()})$: agrupa $x${a === 0 ? '' : r` - ${fmt.paren(a)}`}$ y usa $i^2 = -1$.`,
      ],
      solution: [
        step(
          r`Los coeficientes son reales, así que el conjugado de $${z.latex()}$ también es cero. Como el grado es $2$, esos son todos los ceros.`,
          r`x = ${z.latex()}, \quad x = ${zc.latex()}`,
          { prompt: r`¿Cuál es la parte imaginaria del segundo cero?`, answer: ans.num(-b) },
        ),
        step(r`Cada cero $c$ aporta un factor $(x - c)$.`, r`P(x) = ${cxFactor(z)}${cxFactor(zc)}`),
        ...pairSteps(a, b, '', true),
      ],
    };
  }

  // Nivel 3: dos parejas conjugadas, grado 4.
  const [a, c] = rng.distinctInts(2, -3, 3);
  const b = rng.int(1, 3);
  const d = rng.int(1, 3);
  const z1 = Cx.of(a!, b);
  const z2 = Cx.of(c!, d);
  const Q1 = pairPoly(a!, b);
  const Q2 = pairPoly(c!, d);
  const P = Q1.mul(Q2);
  return {
    variant: 'solo-complejo',
    statement: r`Halla el polinomio $P(x)$ de grado $4$ con coeficientes reales y coeficiente principal $1$ que tiene como ceros $${z1.latex()}$ y $${z2.latex()}$. Escríbelo desarrollado.`,
    answer: ans.expr(P.toExpr('x'), { form: 'expanded' }),
    answerLatex: r`P(x) = ${P.toLatex('x')}`,
    oracle: { kind: 'equiv', expr: `${pairExpr(a!, b)}*${pairExpr(c!, d)}` },
    seconds: 240,
    hints: [
      r`Los coeficientes son reales: $${z1.conj().latex()}$ y $${z2.conj().latex()}$ también son ceros. Son cuatro ceros, como indica el grado.`,
      r`Agrupa los factores por parejas conjugadas: cada pareja da una cuadrática con coeficientes reales. Luego multiplica las dos cuadráticas.`,
    ],
    solution: [
      step(
        r`Los coeficientes son reales, así que cada cero no real trae a su conjugado: los cuatro ceros son $${z1.latex()}$, $${z1.conj().latex()}$, $${z2.latex()}$ y $${z2.conj().latex()}$.`,
        r`P(x) = ${cxFactor(z1)}${cxFactor(z1.conj())}${cxFactor(z2)}${cxFactor(z2.conj())}`,
      ),
      step(
        r`Multiplica cada pareja conjugada: $(x - a)^2 + b^2$ para el cero $a + bi$.`,
        r`(${Q1.toLatex('x')})(${Q2.toLatex('x')})`,
        { prompt: r`¿Cuál es el término constante de la cuadrática cuyos ceros son $${z1.latex()}$ y $${z1.conj().latex()}$?`, answer: ans.num(a! * a! + b * b) },
      ),
      step(
        r`Multiplica las dos cuadráticas y reduce términos semejantes.`,
        r`P(x) = ${P.toLatex('x')}`,
        { prompt: r`¿Cuál es el coeficiente de $x^{3}$?`, answer: ans.num(P.coef(3).toNumber()) },
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: ceros que faltan                                               */
/* -------------------------------------------------------------------------- */

function cerosFaltantes(rng: Rng, level: Level): Problem {
  const sgn = (): number => (rng.bool() ? 1 : -1);
  const nonReal = (): Cx => Cx.of(rng.int(-5, 5), sgn() * rng.int(1, 5));

  if (level === 1) {
    const rr = rng.intNZ(-5, 5);
    const z = nonReal();
    const zc = z.conj();
    return {
      variant: 'ceros-faltantes',
      statement: r`Un polinomio de grado $3$ con coeficientes reales tiene como ceros $${rr}$ y $${z.latex()}$. ¿Cuál es el tercer cero?`,
      answer: zc.answer(),
      answerLatex: r`x = ${zc.latex()}`,
      seconds: 45,
      hints: [r`Si los coeficientes son reales, los ceros no reales vienen en parejas conjugadas.`, r`El conjugado de $a + bi$ es $a - bi$: solo cambia el signo de la parte imaginaria.`],
      solution: [
        step(
          r`Como los coeficientes son reales, el cero no real $${z.latex()}$ trae a su conjugado: el que falta no puede ser real.`,
        ),
        step(
          r`El conjugado se obtiene cambiando el signo de la parte imaginaria.`,
          r`\overline{${z.latex()}} = ${zc.latex()}`,
          { prompt: r`¿Cuál es la parte imaginaria del conjugado?`, answer: ans.num(zc.im.toNumber()) },
        ),
        step(r`Ahora hay tres ceros, los que corresponden al grado $3$: $${rr}$, $${z.latex()}$ y $${zc.latex()}$.`),
      ],
    };
  }

  if (level === 2) {
    const z1 = nonReal();
    let z2 = nonReal();
    for (let i = 0; i < 50 && (z2.re.equals(z1.re) && z2.im.abs().equals(z1.im.abs())); i++) z2 = nonReal();
    return {
      variant: 'ceros-faltantes',
      statement: r`Un polinomio de grado $4$ con coeficientes reales tiene como ceros $${z1.latex()}$ y $${z2.latex()}$. Halla los otros dos ceros.`,
      answer: ans.multi([
        [r`Cero que acompaña a $${z1.latex()}$, $x =$`, z1.conj().answer()],
        [r`Cero que acompaña a $${z2.latex()}$, $x =$`, z2.conj().answer()],
      ]),
      answerLatex: r`x = ${z1.conj().latex()}, \quad x = ${z2.conj().latex()}`,
      seconds: 75,
      hints: [r`Cada cero no real necesita a su conjugado.`, r`Cambia el signo de la parte imaginaria de cada uno; la parte real queda igual.`],
      solution: [
        step(r`Con coeficientes reales, cada cero no real tiene a su conjugado también como cero. Hay dos ceros no reales dados, así que faltan sus dos conjugados: justo los dos que completan el grado $4$.`),
        step(
          r`Conjuga cambiando el signo de la parte imaginaria de $${z1.latex()}$.`,
          r`\overline{${z1.latex()}} = ${z1.conj().latex()}`,
          { prompt: r`¿Cuál es la parte imaginaria del conjugado de $${z1.latex()}$?`, answer: ans.num(z1.conj().im.toNumber()) },
        ),
        step(r`Y haz lo mismo con $${z2.latex()}$.`, r`\overline{${z2.latex()}} = ${z2.conj().latex()}`),
      ],
    };
  }

  // Nivel 3: grado 5, un cero real y dos ceros no reales dados.
  const rr = rng.intNZ(-5, 5);
  const z1 = nonReal();
  let z2 = nonReal();
  for (let i = 0; i < 50 && (z2.re.equals(z1.re) && z2.im.abs().equals(z1.im.abs())); i++) z2 = nonReal();
  return {
    variant: 'ceros-faltantes',
    statement: r`Un polinomio de grado $5$ con coeficientes reales tiene como ceros $${rr}$, $${z1.latex()}$ y $${z2.latex()}$. Halla los otros dos ceros.`,
    answer: ans.multi([
      [r`Cero que acompaña a $${z1.latex()}$, $x =$`, z1.conj().answer()],
      [r`Cero que acompaña a $${z2.latex()}$, $x =$`, z2.conj().answer()],
    ]),
    answerLatex: r`x = ${z1.conj().latex()}, \quad x = ${z2.conj().latex()}`,
    seconds: 90,
    hints: [r`El cero real $${rr}$ no necesita pareja: los que necesitan conjugado son los no reales.`, r`Cuenta: grado $5$ son cinco ceros; ya tienes tres y faltan dos.`],
    solution: [
      step(
        r`El cero real $${rr}$ no necesita pareja. Los dos no reales sí: con coeficientes reales, cada uno trae a su conjugado. Así se completan los cinco ceros del grado $5$.`,
      ),
      step(
        r`Conjuga $${z1.latex()}$ cambiando el signo de su parte imaginaria.`,
        r`\overline{${z1.latex()}} = ${z1.conj().latex()}`,
        { prompt: r`¿Cuál es la parte imaginaria del conjugado de $${z1.latex()}$?`, answer: ans.num(z1.conj().im.toNumber()) },
      ),
      step(r`Y haz lo mismo con $${z2.latex()}$.`, r`\overline{${z2.latex()}} = ${z2.conj().latex()}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: reconocer listas de ceros posibles (opción múltiple)           */
/* -------------------------------------------------------------------------- */

function reconocer(rng: Rng, level: Level): Problem {
  const deg = level === 3 ? 4 : 3;
  const [rr, r2, r3] = rng.distinctInts(3, -5, 5, [0]);
  const a = rng.intNZ(-4, 4);
  const b = rng.int(1, 4);
  const z = Cx.of(a, b);
  const zc = z.conj();
  const extra = deg === 4 ? [Cx.of(r3!)] : [];
  const mk = (...zs: Cx[]): string => {
    const list = rng.shuffle([Cx.of(rr!), ...extra, ...zs]);
    return r`$${list.map((w) => w.latex()).join(',\\ ')}$`;
  };
  const correct = mk(z, zc);
  const wrongNeg = mk(z, z.neg());
  const wrongRe = mk(z, Cx.of(-a, b));
  // Dos ceros reales y solo un cero no real: falta el conjugado.
  const listAlone = rng.shuffle([Cx.of(rr!), ...extra, Cx.of(r2!), z]);
  const wrongAlone = r`$${listAlone.map((w) => w.latex()).join(',\\ ')}$`;
  const options = [correct, wrongNeg, wrongRe, wrongAlone];

  return {
    variant: 'reconocer',
    statement: r`Un polinomio de grado $${deg}$ tiene coeficientes reales y uno de sus ceros es $${z.latex()}$. ¿Cuál de estas listas puede ser la lista completa de sus ceros?`,
    answer: ans.choice(options, 0),
    seconds: 70,
    hints: [
      r`Con coeficientes reales, cada cero no real debe venir acompañado de su conjugado.`,
      r`El conjugado de $a + bi$ es $a - bi$: solo cambia el signo de la parte imaginaria (no el de la parte real).`,
    ],
    solution: [
      step(
        r`Si los coeficientes son reales, todo cero no real debe aparecer junto con su conjugado. Revisa cada lista con esa regla.`,
      ),
      step(
        r`El conjugado de $${z.latex()}$ es el que cambia solo el signo de la parte imaginaria.`,
        r`\overline{${z.latex()}} = ${zc.latex()}`,
        { prompt: r`¿Cuál es la parte real del conjugado de $${z.latex()}$?`, answer: ans.num(a) },
      ),
      step(
        r`La lista con $${z.latex()}$ y $${zc.latex()}$ cumple la regla. En las otras, algún cero no real queda sin su conjugado (el opuesto $${z.neg().latex()}$ y el reflejado $${Cx.of(-a, b).latex()}$ no lo son), o hay un solo cero no real.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'complejos/conjugados-polinomio',

  lesson: {
    intro: r`Si un polinomio tiene **coeficientes reales** y $a + bi$ es uno de sus ceros, entonces su conjugado $a - bi$ también lo es: los ceros no reales vienen siempre en parejas. Esto permite construir el polinomio a partir de sus ceros. Cada cero $c$ aporta un factor $(x - c)$, y el producto de dos factores conjugados es una cuadrática con coeficientes reales.`,

    visual: {
      text: r`En el plano complejo, el cero \rojo{$a + bi$} y su conjugado \rojo{$a - bi$} son **reflejos** uno del otro respecto al eje horizontal: están a la misma altura sobre y bajo el eje. El cero real \verde{$r$} se queda sobre el eje. Para el polinomio de la figura, con ceros \verde{$2$}, \rojo{$1 + 2i$} y \rojo{$1 - 2i$}:

$$P(x) = (x - \verde{2})\,\bigl(x - \rojo{(1 + 2i)}\bigr)\bigl(x - \rojo{(1 - 2i)}\bigr)$$

El producto de la pareja roja es $(x - 1)^2 + 2^2 = x^2 - 2x + 5$: la parte imaginaria desaparece y quedan coeficientes reales.`,
      figures: [
        {
          figure: plane({
            x: [-1, 4],
            y: [-3, 3],
            points: [
              { x: 2, y: 0, color: 'verde', label: r`2` },
              { x: 1, y: 2, color: 'rojo', label: r`1 + 2i` },
              { x: 1, y: -2, color: 'rojo', label: r`1 - 2i` },
            ],
            segments: [{ from: [1, 2], to: [1, -2], color: 'gris', dashed: true }],
            alt: `Plano complejo con un punto verde en dos sobre el eje real y dos puntos rojos en uno más dos i y uno menos dos i, simétricos respecto al eje horizontal y unidos por un segmento punteado.`,
          }),
          caption: r`Los ceros no reales son simétricos respecto al eje real; el cero real queda sobre el eje.`,
        },
        {
          figure: plane({
            x: [-4, 4],
            y: [-3, 3],
            points: [
              { x: 1, y: 1, color: 'rojo', label: r`1 + i` },
              { x: 1, y: -1, color: 'rojo', label: r`1 - i` },
              { x: -2, y: 2, color: 'morado', label: r`-2 + 2i` },
              { x: -2, y: -2, color: 'morado', label: r`-2 - 2i` },
            ],
            alt: `Plano complejo con dos parejas de puntos simétricos respecto al eje horizontal: dos rojos en uno más i y uno menos i, y dos morados en menos dos más dos i y menos dos menos dos i.`,
          }),
          caption: r`Un polinomio de grado $4$ con dos parejas conjugadas: cada color es una cuadrática real.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina un polinomio cuyos números son todos reales, sin ninguna i. Aquí hay una regla muy útil: si un cero tiene parte imaginaria, su conjugado también es cero. ' +
        'El conjugado es el reflejo: cambias el signo de la parte imaginaria y dejas la parte real igual. Si tres más dos i es cero, entonces tres menos dos i también lo es. Siempre viajan en pareja. ' +
        'Esto sirve para construir polinomios. Supón que te dan el cero dos y el cero uno más dos i. Primero añades el conjugado, uno menos dos i. Luego cada cero te da un factor: equis menos el cero. ' +
        'Y aquí viene el truco: los dos factores conjugados se multiplican y la i desaparece. Queda equis menos la parte real, al cuadrado, más la parte imaginaria al cuadrado. Sin símbolos raros. ' +
        'Al final multiplicas esa cuadrática por el factor del cero real, y listo: un polinomio con puros números reales.',
      mnemonic: 'Con coeficientes reales, los ceros con i van en pareja.',
      selfTalk: 'Explica en voz alta por qué, al multiplicar dos factores conjugados, la parte imaginaria desaparece y el resultado tiene coeficientes reales.',
    },

    reading: {
      text: r`**Teorema de los ceros conjugados.** Sea $P$ un polinomio con coeficientes **reales**. Si $a + bi$ (con $a, b$ reales) es un cero de $P$, entonces $a - bi$ también es un cero de $P$, con la misma multiplicidad.

**Factor cuadrático real.** Para $b \neq 0$,
$$\bigl(x - (a + bi)\bigr)\bigl(x - (a - bi)\bigr) = (x - a)^2 + b^2 = x^2 - 2ax + (a^2 + b^2).$$

**Procedimiento para construir $P$ con ceros dados y coeficientes reales.**

1. Agrega el conjugado de cada cero no real que aún no esté en la lista.
2. Verifica que el número de ceros coincida con el grado pedido.
3. Escribe un factor $(x - c)$ por cada cero $c$ (o la cuadrática anterior por cada pareja), multiplicado por el coeficiente principal.
4. Desarrolla el producto.

**Notas.**

- Un polinomio de grado impar con coeficientes reales siempre tiene al menos un cero real.
- La condición de coeficientes reales es indispensable: $x - i$ tiene el cero $i$ pero no el cero $-i$.
- Si no se indica el coeficiente principal, hay una infinidad de polinomios (los múltiplos); por eso se fija.`,
      terms: [
        { term: 'Conjugado', def: r`El conjugado de $a + bi$ es $a - bi$: misma parte real, parte imaginaria de signo opuesto.` },
        { term: 'Pareja conjugada', def: r`Dos ceros no reales $a \pm bi$ que aparecen juntos en un polinomio de coeficientes reales.` },
      ],
    },

    kinesthetic: {
      activity: r`En la exploración, mueve $a$ y $b$ y observa cómo los dos puntos rojos se reflejan respecto al eje horizontal. Luego fija $r = 2$, $a = 1$, $b = 2$ y construye a mano $P(x) = (x - 2)(x - 1 - 2i)(x - 1 + 2i)$: primero multiplica la pareja roja y comprueba que obtienes $x^2 - 2x + 5$ (los valores que muestra la exploración), y después multiplica por $x - 2$. **Predice** antes de calcular: ¿el término constante de la cuadrática será positivo o negativo? ¿Por qué?`,
      explore: {
        params: [
          { name: 'r', label: 'r', min: -4, max: 4, step: 1, value: 2 },
          { name: 'a', label: 'a', min: -3, max: 3, step: 1, value: 1 },
          { name: 'b', label: 'b', min: 1, max: 4, step: 1, value: 2 },
        ],
        graph: plane({
          x: [-6, 6],
          y: [-5, 5],
          points: [
            { x: 'r', y: 0, color: 'verde' },
            { x: 'a', y: 'b', color: 'rojo' },
            { x: 'a', y: '-b', color: 'rojo' },
          ],
          segments: [{ from: ['a', 'b'], to: ['a', '-b'], color: 'gris', dashed: true }],
          alt: `Plano complejo con un punto verde sobre el eje real y dos puntos rojos simétricos respecto al eje horizontal, que se mueven con los deslizadores.`,
        }),
        readouts: [
          { label: r`Coeficiente de $x$ en la cuadrática, $-2a$`, expr: '-2*a', decimals: 0 },
          { label: r`Término constante, $a^2 + b^2$`, expr: 'a^2 + b^2', decimals: 0 },
        ],
        prompt: r`El punto \verde{verde} es el cero real $r$; los puntos \rojo{rojos} son $a + bi$ y $a - bi$. La cuadrática que forman es $x^2 - 2ax + (a^2 + b^2)$. ¿Cuándo es cero el coeficiente de $x$?`,
      },
    },

    formulas: [
      r`P \text{ real},\ P(a + bi) = 0 \;\Rightarrow\; P(a - bi) = 0`,
      r`\bigl(x - (a + bi)\bigr)\bigl(x - (a - bi)\bigr) = x^2 - 2ax + (a^2 + b^2)`,
    ],

    mistakes: [
      {
        wrong: r`Ceros $2$ y $3 + i$: $P(x) = (x - 2)(x - 3 - i)$`,
        right: r`$P(x) = (x - 2)(x - 3 - i)(x - 3 + i)$`,
        why: r`Con coeficientes reales, el conjugado $3 - i$ también es cero. Sin él, el polinomio tiene coeficientes complejos.`,
      },
      {
        wrong: r`El conjugado de $3 + 2i$ es $-3 - 2i$`,
        right: r`El conjugado de $3 + 2i$ es $3 - 2i$`,
        why: r`El conjugado solo cambia el signo de la parte imaginaria; la parte real queda igual. Cambiar los dos signos da el opuesto, que es otro número.`,
      },
      {
        wrong: r`$(x - 3 - 2i)(x - 3 + 2i) = (x - 3)^2 - 4$`,
        right: r`$(x - 3 - 2i)(x - 3 + 2i) = (x - 3)^2 + 4$`,
        why: r`Es una diferencia de cuadrados, $(x-3)^2 - (2i)^2$, y como $(2i)^2 = -4$, el signo de menos se vuelve más.`,
      },
    ],

    realWorld: r`En ingeniería de control y circuitos, los ceros y polos complejos de un sistema siempre vienen en pares conjugados porque los coeficientes de su modelo son reales; así se diseñan filtros y amortiguadores.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'solo-complejo':
        return soloComplejo(rng, level);
      case 'ceros-faltantes':
        return cerosFaltantes(rng, level);
      case 'reconocer':
        return reconocer(rng, level);
      default:
        return realYComplejo(rng, level);
    }
  },
});
