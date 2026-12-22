/**
 * Derivación implícita: hallar dy/dx derivando ambos lados de una ecuación en x y y.
 * (Sin tangentes ni segunda derivada: eso es «Tangentes a curvas implícitas».)
 */
import { defineTopic, r, ans, step, fmt, graph, table, equivalent } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  curveTex, exSum, implicitSteps, mono, slopeAtStep, slopeOracle, slopeValueOracle, sampleCurve, transDomain, type Sample,
} from './_derivacion-avanzada-a';

const VARIANTS = ['termino', 'polinomial', 'trascendente', 'en-un-punto'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Variante 1: ¿cuál es la derivada de este término? (reconocer)              */
/* -------------------------------------------------------------------------- */

const ypow = (k: number): string => (k === 0 ? '' : k === 1 ? 'y' : `y^{${k}}`);
/** Cuerpo seguido de y′. */
const withYp = (t: string): string => (t ? r`${t}\,y'` : `y'`);

interface Family {
  term: string;
  correct: string;
  wrongs: string[];
  steps: SolutionStep[];
  hint: string;
}

function familyL1(rng: Rng): Family {
  const n = rng.int(2, 4);
  const c = rng.pick([1, 2, 3, 4, 5, -2, -3]);
  const term = fmt.terms([[c, ypow(n)]]);
  const correct = fmt.terms([[c * n, withYp(ypow(n - 1))]]);
  return {
    term,
    correct,
    wrongs: [
      fmt.terms([[c * n, ypow(n - 1)]]),
      '0',
      fmt.terms([[c, withYp(ypow(n - 1))]]),
      fmt.terms([[c * n, withYp(ypow(n))]]),
    ],
    hint: r`$y$ depende de $x$: al derivar una potencia de $y$ hay que multiplicar por $y'$ (regla de la cadena).`,
    steps: [
      step(
        r`Aquí $y$ es una función de $x$, así que $${ypow(n)}$ es una potencia de una función: se deriva con la regla de la cadena. Primero la regla de la potencia, y después se multiplica por la derivada de lo de adentro, que es $y'$.`,
        r`\frac{d}{dx}\left[${term}\right] = ${c === 1 ? '' : `${c}\\cdot `}${n}\,${ypow(n - 1)}\cdot y'`,
      ),
      step(r`Multiplica los coeficientes.`, r`\frac{d}{dx}\left[${term}\right] = ${correct}`),
    ],
  };
}

function familyL2(rng: Rng): Family {
  const m = rng.int(1, 3);
  const n = rng.int(2, 3);
  const c = rng.pick([1, 2, 3, 4, -2, -3]);
  const term = fmt.terms([[c, mono(m, n).tex]]);
  const t1 = mono(m - 1, n).tex;
  const t2 = mono(m, n - 1).tex;
  const correct = fmt.terms([[c * m, t1], [c * n, withYp(t2)]]);
  return {
    term,
    correct,
    wrongs: [
      fmt.terms([[c * m, t1], [c * n, t2]]),
      fmt.terms([[c * m, t1]]),
      fmt.terms([[c * m * n, withYp(mono(m - 1, n - 1).tex)]]),
      fmt.terms([[c * n, withYp(t2)]]),
    ],
    hint: r`Es un producto de una potencia de $x$ y una potencia de $y$, y las dos dependen de $x$: regla del producto, y no olvides $y'$ al derivar $y$.`,
    steps: [
      step(
        r`El término es un **producto** de $${mono(m, 0).tex}$ y $${ypow(n)}$${c === 1 ? '' : ` (por $${c}$)`}, y las dos partes dependen de $x$. Regla del producto: deriva el primer factor y deja el segundo, más el primero por la derivada del segundo; esta última lleva $y'$.`,
        r`\frac{d}{dx}\left[${term}\right] = ${c === 1 ? '' : c}\left(${fmt.terms([[m, mono(m - 1, 0).tex]])}\cdot ${ypow(n)} + ${mono(m, 0).tex}\cdot ${fmt.terms([[n, withYp(ypow(n - 1))]])}\right)`,
      ),
      step(r`Multiplica y ordena los términos.`, r`\frac{d}{dx}\left[${term}\right] = ${correct}`),
    ],
  };
}

function familyL3(rng: Rng): Family {
  const pick = rng.pick(['sen', 'exp', 'senxy', 'xexp', 'ysenx', 'ln'] as const);
  const k = rng.int(2, 5);
  switch (pick) {
    case 'sen':
      return {
        term: r`\sen(${k}y)`,
        correct: r`${k}\cos(${k}y)\,y'`,
        wrongs: [r`\cos(${k}y)\,y'`, r`${k}\cos(${k}y)`, r`-${k}\cos(${k}y)\,y'`],
        hint: r`Cadena: derivada del seno por la derivada de lo de adentro, $${k}y$, que respecto a $x$ es $${k}\,y'$.`,
        steps: [
          step(r`La función de afuera es el seno y la de adentro es $${k}y$. Deriva el seno (da coseno, con lo de adentro igual) y multiplica por la derivada de lo de adentro.`, r`\frac{d}{dx}\left[\sen(${k}y)\right] = \cos(${k}y)\cdot \frac{d}{dx}\left[${k}y\right]`),
          step(r`La derivada de $${k}y$ respecto a $x$ es $${k}\,y'$.`, r`\frac{d}{dx}\left[\sen(${k}y)\right] = ${k}\cos(${k}y)\,y'`),
        ],
      };
    case 'exp':
      return {
        term: r`e^{y^{2}}`,
        correct: r`2y\,e^{y^{2}}\,y'`,
        wrongs: [r`e^{y^{2}}\,y'`, r`2y\,e^{y^{2}}`, r`y^{2}e^{y^{2}-1}\,y'`],
        hint: r`La derivada de $e^{u}$ es $e^{u}\,u'$, y aquí $u = y^{2}$ también depende de $x$.`,
        steps: [
          step(r`La exponencial se deriva como ella misma, multiplicada por la derivada de su exponente $u = y^{2}$.`, r`\frac{d}{dx}\left[e^{y^{2}}\right] = e^{y^{2}}\cdot \frac{d}{dx}\left[y^{2}\right]`),
          step(r`El exponente es una potencia de $y$: su derivada es $2y\,y'$.`, r`\frac{d}{dx}\left[e^{y^{2}}\right] = 2y\,e^{y^{2}}\,y'`),
        ],
      };
    case 'senxy':
      return {
        term: r`\sen(xy)`,
        correct: r`\left(y + x\,y'\right)\cos(xy)`,
        wrongs: [r`\cos(xy)`, r`y\cos(xy) + x\cos(xy)`, r`\left(y + x\,y'\right)\sen(xy)`],
        hint: r`Lo de adentro es el producto $xy$: su derivada es $y + x\,y'$ (regla del producto).`,
        steps: [
          step(r`Seno de algo: la derivada es coseno de lo mismo, por la derivada de lo de adentro, $xy$.`, r`\frac{d}{dx}\left[\sen(xy)\right] = \cos(xy)\cdot \frac{d}{dx}\left[xy\right]`),
          step(r`$xy$ es un producto: $\frac{d}{dx}\left[xy\right] = 1\cdot y + x\,y'$.`, r`\frac{d}{dx}\left[\sen(xy)\right] = \left(y + x\,y'\right)\cos(xy)`),
        ],
      };
    case 'xexp':
      return {
        term: r`${k}x\,e^{y}`,
        correct: r`${k}e^{y} + ${k}x\,e^{y}\,y'`,
        wrongs: [r`${k}e^{y} + ${k}x\,e^{y}`, r`${k}x\,e^{y}\,y'`, r`${k}e^{y}\,y'`],
        hint: r`Producto de $x$ y $e^{y}$: la derivada de $e^{y}$ es $e^{y}\,y'$.`,
        steps: [
          step(r`Es un producto de $x$ y $e^{y}$ (por ${k}). Aplica la regla del producto; la derivada de $e^{y}$ es $e^{y}\,y'$ por la regla de la cadena.`, r`\frac{d}{dx}\left[${k}x\,e^{y}\right] = ${k}\left(1\cdot e^{y} + x\cdot e^{y}\,y'\right)`),
          step(r`Distribuye el ${k}.`, r`\frac{d}{dx}\left[${k}x\,e^{y}\right] = ${k}e^{y} + ${k}x\,e^{y}\,y'`),
        ],
      };
    case 'ysenx':
      return {
        term: r`y^{2}\sen x`,
        correct: r`2y\,y'\sen x + y^{2}\cos x`,
        wrongs: [r`2y\sen x + y^{2}\cos x`, r`2y\,y'\cos x`, r`2y\,y'\sen x - y^{2}\cos x`],
        hint: r`Producto de $y^{2}$ y $\sen x$: $y^{2}$ se deriva con la cadena (lleva $y'$) y $\sen x$ da $\cos x$.`,
        steps: [
          step(r`Es un producto de $y^{2}$ y $\sen x$. La derivada de $y^{2}$ es $2y\,y'$ y la de $\sen x$ es $\cos x$.`, r`\frac{d}{dx}\left[y^{2}\sen x\right] = 2y\,y'\cdot \sen x + y^{2}\cdot \cos x`),
          step(r`Es la regla del producto: ya no hay nada que simplificar.`, r`\frac{d}{dx}\left[y^{2}\sen x\right] = 2y\,y'\sen x + y^{2}\cos x`),
        ],
      };
    default:
      return {
        term: r`\ln y`,
        correct: r`\frac{y'}{y}`,
        wrongs: [r`\frac{1}{y}`, r`\frac{y}{y'}`, r`\frac{1}{y\,y'}`],
        hint: r`La derivada de $\ln u$ es $\frac{u'}{u}$; aquí $u = y$ y $u' = y'$.`,
        steps: [
          step(r`La derivada de $\ln u$ es $\frac{1}{u}$ por la derivada de $u$. Aquí $u = y$, cuya derivada respecto a $x$ es $y'$.`, r`\frac{d}{dx}\left[\ln y\right] = \frac{1}{y}\cdot y'`),
          step(r`Escribe el producto como una sola fracción.`, r`\frac{d}{dx}\left[\ln y\right] = \frac{y'}{y}`),
        ],
      };
  }
}

function termino(rng: Rng, level: Level): Problem {
  const fam = level === 1 ? familyL1(rng) : level === 2 ? familyL2(rng) : familyL3(rng);
  const options = [r`$${fam.correct}$`, ...fam.wrongs.map((w) => r`$${w}$`)];
  return {
    variant: 'termino',
    statement: r`En derivación implícita $y$ es una función de $x$. ¿A qué es igual $\frac{d}{dx}\left[${fam.term}\right]$?`,
    answer: ans.choiceFrom(options[0]!, options.slice(1)),
    seconds: level === 1 ? 40 : level === 2 ? 60 : 75,
    hints: [fam.hint],
    solution: fam.steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variantes 2 y 3: dy/dx como expresión                                       */
/* -------------------------------------------------------------------------- */

const LEADS = [
  (eq: string) => r`Si $${eq}$, halla $\frac{dy}{dx}$ por derivación implícita. Escribe tu respuesta en términos de $x$ y $y$.`,
  (eq: string) => r`Halla $\frac{dy}{dx}$ si $${eq}$. Deja la respuesta en términos de $x$ y $y$.`,
  (eq: string) => r`Deriva implícitamente la ecuación $${eq}$ y escribe $\frac{dy}{dx}$ en términos de $x$ y $y$.`,
];

function expresion(rng: Rng, level: Level, variant: 'polinomial' | 'trascendente'): Problem {
  const s = sampleCurve(rng, level, variant === 'polinomial' ? 'poly' : 'trans', false);
  const { an, sl } = s;
  const eq = curveTex(s.curve);
  const dom = transDomain(s);
  const numP = sl.minus ? sl.u.map((p) => ({ ...p, c: -p.c })) : sl.u;
  const numEx = exSum(numP);
  const denEx = exSum(sl.v);
  const cands = [
    { answer: `${sl.minus ? '' : '-'}(${numEx})/(${denEx})`, message: r`Cuida el signo: al pasar los términos que no llevan $y'$ al otro lado, cambian de signo.` },
    { answer: `${sl.minus ? '-' : ''}(${denEx})/(${numEx})`, message: r`Invertiste el cociente: lo que multiplica a $y'$ va en el **denominador**.` },
  ];
  const traps = cands.filter((t) => !equivalent(t.answer, sl.ex, { vars: ['x', 'y'], domain: dom }));
  return {
    variant,
    statement: rng.pick(LEADS)(eq),
    answer: ans.implicit(sl.ex, an.Fex, { vars: ['x', 'y'], domain: dom }),
    answerLatex: sl.tex,
    oracle: slopeOracle(an),
    traps,
    seconds: level === 1 ? 90 : level === 2 ? 140 : 200,
    hints: hintsFor(s),
    solution: implicitSteps(s),
  };
}

function hintsFor(s: Sample): string[] {
  const h1 = r`Deriva ambos lados respecto a $x$. Cada vez que derives un término con $y$, la regla de la cadena deja un factor $y'$: por ejemplo $\frac{d}{dx}\left[y^{3}\right] = 3y^{2}\,y'$.`;
  const h2 = s.hasProd
    ? r`Donde $x$ y $y$ se multiplican usa la regla del producto, por ejemplo $\frac{d}{dx}\left[xy\right] = y + x\,y'$. Después junta los términos con $y'$, factoriza y divide.`
    : r`Después de derivar, deja del mismo lado los términos con $y'$, pasa los demás al otro lado (cambian de signo), factoriza $y'$ y divide.`;
  return [h1, h2];
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: dy/dx en un punto de la curva                                   */
/* -------------------------------------------------------------------------- */

function enUnPunto(rng: Rng, level: Level): Problem {
  const s = sampleCurve(rng, level, level === 1 ? 'poly' : 'mix', true);
  const { an, a, b, m } = s;
  return {
    variant: 'en-un-punto',
    statement: r`El punto $${fmt.point(a, b)}$ está sobre la curva $${curveTex(s.curve)}$. Halla $\frac{dy}{dx}$ en ese punto. Escribe tu respuesta como entero o como fracción simplificada.`,
    answer: ans.frac(m!),
    oracle: slopeValueOracle(an, a, b),
    seconds: level === 1 ? 100 : level === 2 ? 160 : 220,
    hints: [
      ...hintsFor(s).slice(0, 1),
      r`Primero obtén $\frac{dy}{dx}$ en términos de $x$ y $y$; solo al final sustituye $x = ${a}$ y $y = ${b}$.`,
    ],
    solution: [...implicitSteps(s), slopeAtStep(s)],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'derivacion-avanzada/implicita',

  lesson: {
    intro: r`A veces $y$ no está despejada: en $x^{2}+y^{2}=25$ no hay una sola fórmula $y=f(x)$ para toda la curva. La **derivación implícita** halla $\frac{dy}{dx}$ sin despejar: derivas los dos lados respecto a $x$ tratando a $y$ como una función de $x$ (por eso cada derivada de $y$ deja un factor $\frac{dy}{dx}$) y luego despejas esa derivada. Así obtienes la pendiente de la curva en cualquier punto, aunque la curva no sea la gráfica de una función.`,

    visual: {
      text: r`La circunferencia \azul{$x^{2}+y^{2}=25$} no es la gráfica de una sola función, pero en cada punto tiene una recta tangente. En el punto \rojo{$(3,4)$} la tangente \verde{verde} baja $3$ por cada $4$ que avanza, es decir, su pendiente es $-\frac{3}{4}$. La derivación implícita da esa pendiente con una sola fórmula:

$$\frac{dy}{dx} = -\frac{\rojo{x}}{\rojo{y}} \quad\Longrightarrow\quad \left.\frac{dy}{dx}\right|_{(3,\,4)} = -\frac{3}{4}$$

Fíjate en que la pendiente depende de **las dos coordenadas**: en el punto simétrico $(3,-4)$ la tangente tiene pendiente $+\frac{3}{4}$. En la tabla de la segunda figura está la única novedad: cada vez que derivas algo que contiene a $y$, aparece el factor \rojo{$y'$}.`,
      figures: [
        {
          figure: graph({
            x: [-7, 7],
            y: [-7, 7],
            equalAspect: true,
            implicit: [{ expr: 'x^2 + y^2 - 25', color: 'azul' }],
            fns: [{ expr: '-3/4*(x - 3) + 4', color: 'verde', domain: [-3, 9] }],
            points: [{ x: 3, y: 4, color: 'rojo', label: r`(3, 4)` }],
            alt: 'Una circunferencia azul de radio cinco centrada en el origen. En el punto tres coma cuatro, marcado en rojo, una recta verde la toca sin cruzarla y baja de izquierda a derecha.',
          }),
          caption: r`En $(3,4)$: $\frac{dy}{dx} = -\frac{x}{y} = -\frac{3}{4}$. La recta \verde{verde} es la tangente.`,
        },
        {
          figure: table({
            headers: [r`Término`, r`Su derivada respecto a $x$`],
            rows: [
              [r`$x^{2}$`, r`$2x$`],
              [r`$y^{2}$`, r`$2y\,\rojo{y'}$`],
              [r`$xy$`, r`$y + x\,\rojo{y'}$`],
              [r`$\sen y$`, r`$\cos y\,\rojo{y'}$`],
              [r`$e^{y}$`, r`$e^{y}\,\rojo{y'}$`],
            ],
            alt: 'Tabla con cinco términos y su derivada respecto a equis. Los términos con y llevan un factor y prima; los que solo tienen equis, no.',
          }),
          caption: r`Solo los términos con $y$ traen el factor \rojo{$y'$} (la derivada de $y$ respecto a $x$).`,
        },
      ],
    },

    auditory: {
      script:
        'A veces la y no está despejada. Por ejemplo, equis al cuadrado más y al cuadrado igual a veinticinco: es un círculo, y ninguna función lo describe completo. Aun así, tiene pendiente en cada punto, y podemos calcularla con la derivación implícita. ' +
        'Primero, derivas los dos lados respecto a equis. La clave es recordar que y depende de equis. Por eso, cada vez que derivas algo con y, aplicas la regla de la cadena y aparece un factor extra: la derivada de y respecto a equis, que llamamos y prima. ' +
        'Así, la derivada de equis al cuadrado es dos equis, pero la derivada de y al cuadrado es dos y por y prima. ' +
        'Segundo, juntas del mismo lado todos los términos que llevan y prima, sacas y prima como factor común y despejas. ' +
        'En el círculo queda: dos equis, más dos y por y prima, igual a cero. Y de ahí, y prima es menos equis entre y. ' +
        'No te sorprendas si la respuesta lleva equis y y a la vez: es lo normal.',
      mnemonic: 'Cada y que derivas trae su y prima.',
      selfTalk: '¿Por qué al derivar y al cuadrado respecto a equis aparece un factor y prima, y al derivar equis al cuadrado no?',
    },

    reading: {
      text: r`**Definición.** Una ecuación en $x$ y $y$ define a $y$ **implícitamente** como función de $x$ cuando $y$ no está despejada, como en $x^{2}+y^{2}=25$ o $x^{3}+y^{3}=6xy$. Cerca de un punto donde la curva tiene tangente no vertical, $y$ se comporta como una función derivable de $x$, y se puede calcular $\frac{dy}{dx}$ sin despejarla.

**Procedimiento.**

1. Deriva ambos lados respecto a $x$, considerando $y = y(x)$. Todo lo que dependa de $y$ lleva la regla de la cadena: $\frac{d}{dx}\left[g(y)\right] = g'(y)\,y'$.
2. Si $x$ y $y$ se multiplican, usa la regla del producto: $\frac{d}{dx}\left[xy\right] = y + x\,y'$.
3. Reúne en un lado los términos que contienen $y'$ y pasa los demás al otro lado.
4. Factoriza $y'$ y divide entre el factor que lo multiplica.

**Notas.**

- El resultado suele depender de $x$ **y** de $y$. Para obtener una pendiente numérica en un punto necesitas sus dos coordenadas.
- Debes dividir entre un factor que no sea cero. Donde ese factor se anula, la tangente es vertical o la derivada no existe.
- Reglas frecuentes: $\frac{d}{dx}\left[y^{n}\right] = n\,y^{n-1}\,y'$, $\frac{d}{dx}\left[\sen y\right] = \cos y\,y'$ y $\frac{d}{dx}\left[e^{y}\right] = e^{y}\,y'$.
- No hace falta despejar $y$: la respuesta puede quedar en términos de $x$ y $y$.`,
      terms: [
        { term: 'Función implícita', def: r`Función $y(x)$ definida por una ecuación en $x$ y $y$ en la que $y$ no está despejada.` },
        { term: 'Derivación implícita', def: r`Técnica que deriva ambos lados de la ecuación respecto a $x$, con $y$ como función de $x$, y despeja $\frac{dy}{dx}$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $a$ para recorrer la circunferencia $x^{2}+y^{2}=c^{2}$ con el punto rojo; la recta verde es su tangente. **Predice** antes de mover: con $a = 0$, ¿qué pendiente esperas? ¿Y cuando $a$ es positivo, la tangente sube o baja? Después compara con la lectura $-\frac{x}{y}$. Por último cambia el radio $c$ sin mover $a$ y observa cómo cambia la pendiente. ¿Qué pasaría si el punto estuviera en la parte de abajo de la circunferencia?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -2.5, max: 2.5, step: 0.5, value: 2 },
          { name: 'c', label: 'c', min: 3, max: 6, step: 0.5, value: 5 },
        ],
        graph: graph({
          x: [-7, 7],
          y: [-7, 7],
          equalAspect: true,
          implicit: [{ expr: 'x^2 + y^2 - c^2', color: 'azul' }],
          fns: [{ expr: '-a/sqrt(c^2 - a^2)*(x - a) + sqrt(c^2 - a^2)', color: 'verde' }],
          points: [{ x: 'a', y: 'sqrt(c^2 - a^2)', color: 'rojo' }],
          alt: 'Una circunferencia azul centrada en el origen con un punto rojo en su parte superior y la recta verde tangente a la circunferencia en ese punto.',
        }),
        readouts: [
          { label: r`Coordenada $x$ del punto`, expr: 'a', decimals: 2 },
          { label: r`Coordenada $y$ del punto`, expr: 'sqrt(c^2 - a^2)', decimals: 2 },
          { label: r`Pendiente $-\frac{x}{y}$`, expr: '-a/sqrt(c^2 - a^2)', decimals: 3 },
        ],
        prompt: r`La recta \verde{verde} es la tangente en el punto \rojo{rojo}. Mueve $a$ y comprueba que su pendiente es siempre $-\frac{x}{y}$.`,
      },
    },

    formulas: [
      r`\frac{d}{dx}\left[y^{n}\right] = n\,y^{n-1}\,\frac{dy}{dx}`,
      r`\frac{d}{dx}\left[xy\right] = y + x\,\frac{dy}{dx}`,
      r`\frac{d}{dx}\left[\sen y\right] = \cos y\,\frac{dy}{dx}`,
      r`\frac{d}{dx}\left[e^{y}\right] = e^{y}\,\frac{dy}{dx}`,
      r`x^{2}+y^{2}=r^{2} \;\Rightarrow\; \frac{dy}{dx} = -\frac{x}{y}`,
    ],

    mistakes: [
      {
        wrong: r`$\frac{d}{dx}\left[y^{2}\right] = 2y$`,
        right: r`$\frac{d}{dx}\left[y^{2}\right] = 2y\,y'$`,
        why: r`$y$ es función de $x$, así que $y^{2}$ es una potencia de una función y lleva regla de la cadena. Con $x^{2}$ no aparece nada extra porque $\frac{dx}{dx} = 1$; con $y$ la derivada de lo de adentro es $y'$.`,
      },
      {
        wrong: r`$\frac{d}{dx}\left[xy\right] = y$`,
        right: r`$\frac{d}{dx}\left[xy\right] = y + x\,y'$`,
        why: r`$x$ y $y$ dependen de $x$: es un producto y hay que derivar los dos factores. Olvidar el segundo sumando equivale a tratar a $y$ como constante.`,
      },
      {
        wrong: r`De $2x + 2y\,y' = 0$: $\;y' = \frac{2x}{2y} = \frac{x}{y}$`,
        right: r`$y' = -\frac{2x}{2y} = -\frac{x}{y}$`,
        why: r`Al pasar $2x$ al otro lado cambia de signo: $2y\,y' = -2x$. Revisa el signo cada vez que despejes.`,
      },
    ],

    realWorld: r`Cuando dos cantidades están ligadas por una ecuación, como la presión y el volumen de un gas o las coordenadas de un punto de una órbita elíptica, la derivación implícita dice cómo cambia una respecto a la otra sin despejar nada.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'termino':
        return termino(rng, level);
      case 'trascendente':
        return expresion(rng, level, 'trascendente');
      case 'en-un-punto':
        return enUnPunto(rng, level);
      default:
        return expresion(rng, level, 'polinomial');
    }
  },
});
