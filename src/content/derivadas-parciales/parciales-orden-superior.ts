/**
 * Derivadas parciales de orden superior: segundas parciales y teorema de Clairaut.
 */
import { defineTopic, r, ans, step, fmt, graph, table } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { asInt, d, mono, toEx, toTex, value, wave, at2, type Term } from './_derivadas-parciales-b';

const VARIANTS = ['una-segunda', 'en-un-punto', 'tres-segundas', 'clairaut'] as const;
type Variant = (typeof VARIANTS)[number];

type Order = 'xx' | 'yy' | 'xy' | 'yx';
type Family = 'poly' | 'exp' | 'trig' | 'exy' | 'txy' | 'sep';

const VARS = ['x', 'y'];

/** Función f(x, y) según el nivel. */
function makeF(rng: Rng, level: Level, family: Family): Term[] {
  if (level === 1) {
    return [
      mono(rng.intNZ(-4, 4), rng.int(2, 3), rng.int(1, 3)),
      mono(rng.intNZ(-5, 5), rng.int(2, 3), 0),
      mono(rng.intNZ(-5, 5), 0, rng.int(2, 4)),
    ];
  }
  const linear = () => [mono(rng.pick([1, 2, 3, -1, -2]), 1, 0), mono(rng.pick([1, 2, 3, -1, -2]), 0, 1)];
  switch (family) {
    case 'poly':
      return [
        mono(rng.intNZ(-5, 5), rng.int(2, 4), rng.int(2, 3)),
        mono(rng.intNZ(-5, 5), 1, rng.int(3, 4)),
        mono(rng.intNZ(-6, 6), rng.int(3, 4), 0),
      ];
    case 'exp':
      return [mono(rng.intNZ(-4, 4), 2, rng.int(2, 3)), wave(rng.intNZ(-3, 3), 'exp', linear())];
    case 'trig':
      {
      // En seno y coseno el primer coeficiente del argumento es positivo.
      const [kx, ly] = linear();
      return [mono(rng.intNZ(-4, 4), rng.int(2, 3), rng.int(1, 2)), wave(rng.intNZ(-3, 3), rng.pick(['sin', 'cos']), [{ ...kx!, c: Math.abs(kx!.c) }, ly!])];
    }
    case 'exy':
      return [wave(rng.intNZ(-3, 3), 'exp', [mono(rng.pick([1, 2, 3, -1, -2]), 1, 1)]), mono(rng.intNZ(-4, 4), rng.int(2, 3), 0)];
    case 'txy':
      return [wave(rng.intNZ(-3, 3), rng.pick(['sin', 'cos']), [mono(rng.pick([1, 2, 3]), 1, 1)]), mono(rng.intNZ(-4, 4), 0, rng.int(2, 3))];
    default:
      return [
        wave(rng.intNZ(-3, 3), rng.pick(['sin', 'cos']), [mono(rng.int(2, 3), 0, 1)], rng.int(2, 3), 0),
        wave(rng.intNZ(-3, 3), 'exp', [mono(rng.pick([2, 3, -1, -2]), 1, 0)], 0, rng.int(2, 3)),
      ];
  }
}

const familiesFor = (level: Level): Family[] => (level === 2 ? ['poly', 'exp', 'trig'] : ['exy', 'txy', 'sep']);

const second = (f: Term[], o: Order): Term[] => d(d(f, o[0]!), o[1]!);

const sub = (o: string): string => `f_{${o}}`;

const orderWords = (o: Order): string =>
  o[0] === o[1] ? `dos veces respecto a $${o[0]}$` : `primero respecto a $${o[0]}$ y después respecto a $${o[1]}$`;

const other = (v: string): string => (v === 'x' ? 'y' : 'x');

/** Recordatorios de las reglas que de verdad usa esta función. */
function ruleNote(f: Term[]): string {
  const t = f.find((term) => term.g);
  if (!t) return '';
  const inside = t.u!.some((m) => (m.m.x ?? 0) > 0 && (m.m.y ?? 0) > 0);
  const chain = ' Con exponenciales y funciones trigonométricas usa la regla de la cadena.';
  return inside ? chain + ' Si el factor de afuera también depende de esa variable, usa además la regla del producto.' : chain;
}

/** ¿Dos expresiones toman valores distintos? (para que una trampa nunca coincida). */
function differs(a: Term[], b: Term[]): boolean {
  return [[0.7, 1.3], [1.9, -0.6], [-1.2, 0.4]].some(([x, y]) => Math.abs(value(a, { x: x!, y: y! }) - value(b, { x: x!, y: y! })) > 1e-6);
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: una segunda derivada                                           */
/* -------------------------------------------------------------------------- */

function unaSegunda(rng: Rng, level: Level): Problem {
  let f = makeF(rng, 1, 'poly');
  let o: Order = 'xy';
  for (let i = 0; i < 60; i++) {
    const family = level === 1 ? 'poly' : rng.pick(familiesFor(level));
    f = makeF(rng, level, family);
    o = rng.pick(['xx', 'yy', 'xy', 'yx'] as const);
    if (second(f, o).length > 0 && d(f, 'x').length > 0 && d(f, 'y').length > 0) break;
  }
  const first = d(f, o[0]!);
  const res = second(f, o);
  const traps = [
    { answer: toEx(first), message: r`Esa es la primera derivada $f_{${o[0]}}$. Falta derivar una vez más, ahora respecto a $${o[1]}$.`, terms: first },
    {
      answer: toEx(second(f, `${o[0]}${other(o[1]!)}` as Order)),
      message: r`Revisa con respecto a qué variable derivaste la segunda vez: en $${sub(o)}$ la segunda derivada es respecto a $${o[1]}$.`,
      terms: second(f, `${o[0]}${other(o[1]!)}` as Order),
    },
  ].filter((t) => differs(t.terms, res));

  return {
    variant: 'una-segunda',
    statement: r`Sea $f(x, y) = ${toTex(f)}$. Halla $${sub(o)}(x, y)$.`,
    answer: ans.expr(toEx(res), { vars: VARS }),
    oracle: { kind: 'partial', f: toEx(f), wrt: [o[0]!, o[1]!] },
    traps: traps.map(({ answer, message }) => ({ answer, message })),
    seconds: level === 1 ? 60 : level === 2 ? 90 : 120,
    hints: [
      r`La notación $${sub(o)}$ indica que derivas ${orderWords(o)}.`,
      r`Al derivar respecto a $${o[0]}$, trata a $${other(o[0]!)}$ como una constante. Luego deriva ese resultado respecto a $${o[1]}$.`,
    ],
    solution: [
      step(r`$${sub(o)}$ significa que derivas ${orderWords(o)}. Empieza por la primera derivada.`),
      step(
        r`Deriva respecto a $${o[0]}$ tratando a $${other(o[0]!)}$ como constante.${ruleNote(f)}`,
        r`f_{${o[0]}} = ${toTex(first)}`,
        { prompt: r`¿Cuánto vale $f_{${o[0]}}$?`, answer: ans.expr(toEx(first), { vars: VARS }) },
      ),
      step(
        r`Ahora deriva ese resultado respecto a $${o[1]}$, con $${other(o[1]!)}$ constante. Los términos que no contienen $${o[1]}$ desaparecen.`,
        r`${sub(o)} = ${toTex(res)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: valor de una segunda derivada en un punto                      */
/* -------------------------------------------------------------------------- */

function enUnPunto(rng: Rng, level: Level): Problem {
  let f = makeF(rng, 1, 'poly');
  let o: Order = 'xy';
  let x0 = 1;
  let y0 = 1;
  let result = 2;
  let found = false;
  for (let i = 0; i < 200 && !found; i++) {
    const family: Family = level === 1 ? 'poly' : level === 2 ? rng.pick(['poly', 'exp', 'trig']) : rng.pick(['exy', 'txy']);
    f = makeF(rng, level, family);
    o = rng.pick(['xx', 'yy', 'xy', 'yx'] as const);
    if (family === 'exy' || family === 'txy') {
      // El producto xy se anula: la exponencial vale 1 y el seno 0.
      if (rng.bool()) [x0, y0] = [rng.intNZ(-3, 3), 0];
      else [x0, y0] = [0, rng.intNZ(-3, 3)];
    } else if (family === 'exp' || family === 'trig') {
      // Punto en el que el argumento kx + ly vale 0.
      const [kx, ly] = f[1]!.u!;
      const s = rng.sign();
      [x0, y0] = [s * ly!.c, -s * kx!.c];
    } else {
      [x0, y0] = [rng.intNZ(-2, 2), rng.intNZ(-2, 2)];
    }
    const v = asInt(value(second(f, o), { x: x0, y: y0 }));
    if (v !== null && v !== 0 && Math.abs(v) <= 200) {
      result = v;
      found = true;
    }
  }
  if (!found) {
    f = [mono(1, 2, 3)];
    o = 'xy';
    [x0, y0] = [1, 2];
    result = 24;
  }
  const first = d(f, o[0]!);
  const res = second(f, o);
  const firstVal = asInt(value(first, { x: x0, y: y0 }));

  return {
    variant: 'en-un-punto',
    statement: r`Sea $f(x, y) = ${toTex(f)}$. Calcula $${sub(o)}${at2(x0, y0)}$.`,
    answer: ans.num(result),
    oracle: { kind: 'partial', f: toEx(f), wrt: [o[0]!, o[1]!], at: { x: x0, y: y0 } },
    traps:
      firstVal !== null && firstVal !== result
        ? [{ answer: String(firstVal), message: r`Ese es el valor de la primera derivada $f_{${o[0]}}$. Falta derivar otra vez antes de sustituir.` }]
        : undefined,
    seconds: level === 1 ? 70 : level === 2 ? 100 : 130,
    hints: [
      r`Primero halla la fórmula de $${sub(o)}$ (derivas ${orderWords(o)}) y sustituye el punto hasta el final.`,
    ],
    solution: [
      step(
        r`Deriva respecto a $${o[0]}$ con $${other(o[0]!)}$ constante. No sustituyas el punto todavía: perderías la variable que falta derivar.`,
        r`f_{${o[0]}} = ${toTex(first)}`,
      ),
      step(r`Deriva ese resultado respecto a $${o[1]}$.`, r`${sub(o)} = ${toTex(res)}`, {
        prompt: r`Halla la fórmula de $${sub(o)}(x, y)$.`,
        answer: ans.expr(toEx(res), { vars: VARS }),
      }),
      step(r`Ahora sí, sustituye $x = ${x0}$ y $y = ${y0}$.`, r`${sub(o)}${at2(x0, y0)} = ${result}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: las tres segundas derivadas                                    */
/* -------------------------------------------------------------------------- */

function tresSegundas(rng: Rng, level: Level): Problem {
  let f = makeF(rng, 1, 'poly');
  for (let i = 0; i < 60; i++) {
    f = makeF(rng, level, level === 1 ? 'poly' : rng.pick(familiesFor(level)));
    if (second(f, 'xx').length && second(f, 'xy').length && second(f, 'yy').length) break;
  }
  const fx = d(f, 'x');
  const fy = d(f, 'y');
  const fxx = d(fx, 'x');
  const fxy = d(fx, 'y');
  const fyy = d(fy, 'y');
  const field = (t: Term[]) => ans.expr(toEx(t), { vars: VARS });

  return {
    variant: 'tres-segundas',
    statement: r`Sea $f(x, y) = ${toTex(f)}$. Halla las segundas derivadas parciales $f_{xx}$, $f_{xy}$ y $f_{yy}$.`,
    answer: ans.multi([
      [r`$f_{xx} =$`, field(fxx)],
      [r`$f_{xy} =$`, field(fxy)],
      [r`$f_{yy} =$`, field(fyy)],
    ]),
    oracle: [
      { kind: 'partial', f: toEx(f), wrt: ['x', 'x'], part: 0 },
      { kind: 'partial', f: toEx(f), wrt: ['x', 'y'], part: 1 },
      { kind: 'partial', f: toEx(f), wrt: ['y', 'y'], part: 2 },
    ],
    seconds: level === 1 ? 110 : level === 2 ? 160 : 210,
    hints: [
      r`Halla primero $f_x$ y $f_y$. De $f_x$ salen $f_{xx}$ y $f_{xy}$; de $f_y$ sale $f_{yy}$.`,
      r`Comprueba tu parcial mixta: calcular $f_{yx}$ desde $f_y$ debe dar lo mismo que $f_{xy}$.`,
    ],
    solution: [
      step(r`Deriva respecto a $x$ (con $y$ constante).${ruleNote(f)}`, r`f_x = ${toTex(fx)}`, {
        prompt: r`¿Cuánto vale $f_x$?`,
        answer: field(fx),
      }),
      step(r`Deriva respecto a $y$ (con $x$ constante).`, r`f_y = ${toTex(fy)}`, {
        prompt: r`¿Cuánto vale $f_y$?`,
        answer: field(fy),
      }),
      step(r`Vuelve a derivar $f_x$ respecto a $x$.`, r`f_{xx} = ${toTex(fxx)}`),
      step(r`Deriva $f_x$ respecto a $y$: es la parcial mixta.`, r`f_{xy} = ${toTex(fxy)}`),
      step(
        r`Deriva $f_y$ respecto a $y$. Como control, derivar $f_y$ respecto a $x$ devuelve otra vez $f_{xy}$ (teorema de Clairaut).`,
        r`f_{yy} = ${toTex(fyy)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: teorema de Clairaut                                            */
/* -------------------------------------------------------------------------- */

function mixtaDesdeFx(rng: Rng): Problem {
  const phi = [
    mono(rng.intNZ(-4, 4), rng.int(2, 4), rng.int(2, 3)),
    mono(rng.intNZ(-4, 4), 1, rng.int(1, 4)),
    mono(rng.intNZ(-5, 5), rng.int(2, 3), 0),
  ];
  const fx = d(phi, 'x');
  const res = d(fx, 'y');
  const fxx = d(fx, 'x');
  return {
    variant: 'clairaut',
    statement: r`Una función $f(x, y)$ tiene segundas derivadas parciales continuas y $f_x(x, y) = ${toTex(fx)}$. Halla $f_{yx}(x, y)$.`,
    answer: ans.expr(toEx(res), { vars: VARS }),
    oracle: { kind: 'partial', f: toEx(fx), wrt: ['y'] },
    traps: differs(fxx, res)
      ? [{ answer: toEx(fxx), message: r`Derivaste $f_x$ respecto a $x$: eso es $f_{xx}$. La mixta se obtiene derivando $f_x$ respecto a $y$.` }]
      : undefined,
    seconds: 60,
    hints: [r`No necesitas conocer $f$: el teorema de Clairaut dice que $f_{yx} = f_{xy}$, y $f_{xy}$ sale de $f_x$.`],
    solution: [
      step(
        r`Las segundas parciales son continuas, así que por el teorema de Clairaut el orden de derivación no importa.`,
        r`f_{yx} = f_{xy} = \frac{\partial}{\partial y}\left(f_x\right)`,
      ),
      step(r`Deriva $f_x$ respecto a $y$, tratando a $x$ como constante.`, r`f_{yx} = ${toTex(res)}`),
    ],
  };
}

function constante(rng: Rng, level: 2 | 3): Problem {
  let phiMix: Term = mono(2, 2, 2);
  let rest: Term[] = [];
  let k = 4;
  let unit: Term[] = [mono(1, 2, 1)];
  let alpha = 2;
  for (let i = 0; i < 100; i++) {
    alpha = rng.intNZ(-4, 4);
    const m = rng.int(2, 4);
    rest = [mono(rng.intNZ(-4, 4), rng.int(2, 3), 0), mono(rng.intNZ(-4, 4), 0, rng.int(2, 3))];
    if (level === 2) {
      const n = rng.int(2, 4);
      phiMix = mono(alpha, m, n);
      k = alpha * n;
      unit = [mono(1, m, n - 1)];
    } else {
      const g = rng.pick(['exp', 'sin'] as const);
      const b = rng.pick((g === 'exp' ? [2, 3, -2, -3, 4] : [2, 3, 4, 5]).filter((v) => v !== m));
      const u = [mono(b, 0, 1)];
      phiMix = wave(alpha, g, u, m, 0);
      k = alpha * b;
      unit = [wave(1, g === 'exp' ? 'exp' : 'cos', u, m, 0)];
    }
    if (k !== alpha && Math.abs(k) > 1) break;
  }
  const phi = [phiMix, ...rest];
  const P = d(phi, 'x');
  const Qrest = d(rest, 'y');
  const Py = d(P, 'y');
  const unitX = d(unit, 'x');
  const restTex = toTex(Qrest);
  const Qtex = `k${toTex(unit)} ${restTex.startsWith('-') ? `- ${restTex.slice(1)}` : `+ ${restTex}`}`;
  const coefTex = toTex([{ ...unitX[0]!, c: 1 }]);
  const n1 = unitX[0]!.c;
  const pt = { x: 1.1, y: 0.4 };

  return {
    variant: 'clairaut',
    statement: r`Existe una función $f(x, y)$, con segundas derivadas parciales continuas, tal que

$$f_x = ${toTex(P)}, \qquad f_y = ${Qtex}.$$

¿Cuánto vale la constante $k$?`,
    answer: ans.num(k),
    oracle: { kind: 'roots', lhs: `k*(${value(unitX, pt)})`, rhs: `${value(Py, pt)}`, var: 'k' },
    seconds: level === 2 ? 100 : 130,
    hints: [r`Si $f$ existe, sus parciales mixtas son iguales: $\frac{\partial}{\partial y}(f_x) = \frac{\partial}{\partial x}(f_y)$.`],
    solution: [
      step(
        r`Las segundas parciales son continuas, así que por el teorema de Clairaut $f_{xy} = f_{yx}$. Es decir, derivar $f_x$ respecto a $y$ debe dar lo mismo que derivar $f_y$ respecto a $x$.`,
      ),
      step(r`Deriva $f_x$ respecto a $y$.`, r`f_{xy} = ${toTex(Py)}`, {
        prompt: r`¿Cuánto vale $f_{xy}$?`,
        answer: ans.expr(toEx(Py), { vars: VARS }),
      }),
      step(
        r`Deriva $f_y$ respecto a $x$. Los términos que solo dependen de $y$ desaparecen, y $k$ sale como constante.`,
        r`f_{yx} = ${fmt.coef(n1, 'k')}\,${coefTex}`,
      ),
      step(
        r`La igualdad debe cumplirse para todos los valores de $x$ y $y$, así que los coeficientes coinciden.`,
        r`${fmt.coef(n1, 'k')} = ${Py[0]!.c} \quad\Rightarrow\quad k = ${k}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Lección                                                                    */
/* -------------------------------------------------------------------------- */


export default defineTopic({
  id: 'derivadas-parciales/parciales-orden-superior',

  lesson: {
    intro: r`Una derivada parcial es otra función de $x$ y $y$, así que se puede volver a derivar. Así salen cuatro **segundas derivadas parciales**: dos puras, $f_{xx}$ y $f_{yy}$, y dos mixtas, $f_{xy}$ y $f_{yx}$. Sirven para saber cómo se curva una superficie, y el **teorema de Clairaut** dice que, si son continuas, las dos mixtas son iguales.`,

    visual: {
      text: r`Sigue la tabla de arriba abajo: de $f$ salen dos primeras derivadas, y de cada una salen otras dos. Las dos mixtas, en \morado{morado}, llegan al mismo resultado por caminos distintos.

En la gráfica están dos cortes de $f(x, y) = x^{2}y$: el \azul{azul} con $y = 1$ y el \verde{verde} con $y = 2$. La concavidad de cada corte la mide $f_{xx} = 2y$. Las rectas punteadas son tangentes en $x = 1$: sus pendientes son \azul{$2$} y \verde{$4$}. Al aumentar $y$ en una unidad, la pendiente en $x$ creció $2$: eso mide $f_{xy} = 2x$.`,
      figures: [
        {
          figure: table({
            headers: ['Primera derivada', r`Luego respecto a $x$`, r`Luego respecto a $y$`],
            rows: [
              [r`$f_x = 2xy^{3}$`, r`$f_{xx} = 2y^{3}$`, r`$\morado{f_{xy} = 6xy^{2}}$`],
              [r`$f_y = 3x^{2}y^{2}$`, r`$\morado{f_{yx} = 6xy^{2}}$`, r`$f_{yy} = 6x^{2}y$`],
            ],
            alt: 'Tabla de las cuatro segundas derivadas de equis al cuadrado por ye al cubo. Las dos derivadas mixtas son iguales.',
          }),
          caption: r`Para $f = x^{2}y^{3}$: las parciales mixtas coinciden.`,
        },
        {
          figure: graph({
            x: [-3, 3],
            y: [-2, 9],
            fns: [
              { expr: 'x^2', color: 'azul', label: r`y = 1` },
              { expr: '2x^2', color: 'verde', label: r`y = 2` },
              { expr: '2x - 1', color: 'azul', dashed: true },
              { expr: '4x - 2', color: 'verde', dashed: true },
            ],
            points: [
              { x: 1, y: 1, color: 'azul' },
              { x: 1, y: 2, color: 'verde' },
            ],
            alt: 'Dos parábolas que abren hacia arriba: la azul es equis al cuadrado y la verde, más cerrada, es dos equis al cuadrado. En equis igual a uno cada una tiene su recta tangente punteada; la verde es más inclinada.',
          }),
          caption: r`Más $y$: parábola más curva y tangente más inclinada en $x = 1$.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en una derivada parcial como una función nueva. Y si es una función, la puedes volver a derivar. ' +
        'Para una función de equis y ye hay dos primeras derivadas, una respecto a equis y otra respecto a ye. Cada una se deriva otra vez respecto a cualquiera de las dos, y salen cuatro segundas derivadas. ' +
        'Dos se llaman puras: se deriva dos veces respecto a la misma variable, y dicen cómo se curva la superficie en esa dirección. ' +
        'Las otras dos son mixtas: primero respecto a una variable y después respecto a la otra. Cuentan cómo cambia la pendiente en una dirección cuando te mueves en la otra. ' +
        'La gran noticia es el teorema de Clairaut: si las segundas derivadas son continuas, las dos mixtas dan exactamente lo mismo. Así puedes elegir el orden que te resulte más fácil. ' +
        'Y en cada paso, repite la regla de siempre: la variable que no estás derivando se queda quieta, como un número.',
      mnemonic: 'Con continuidad, el orden de las mixtas da igual.',
      selfTalk: '¿Cómo le explicarías a alguien qué significa derivar primero respecto a equis y luego respecto a ye, y por qué conviene comprobar la otra mixta?',
    },

    reading: {
      text: r`**Definición.** Las segundas derivadas parciales de $f(x, y)$ son las parciales de $f_x$ y de $f_y$:

- $f_{xx} = \dfrac{\partial^{2} f}{\partial x^{2}}$ y $f_{yy} = \dfrac{\partial^{2} f}{\partial y^{2}}$ (puras).
- $f_{xy} = (f_x)_y = \dfrac{\partial^{2} f}{\partial y\,\partial x}$: primero $x$, después $y$.
- $f_{yx} = (f_y)_x = \dfrac{\partial^{2} f}{\partial x\,\partial y}$: primero $y$, después $x$.

**Teorema de Clairaut.** Si $f_{xy}$ y $f_{yx}$ son continuas en una región abierta, entonces $f_{xy} = f_{yx}$ en ella.

**Procedimiento.**

1. Calcula la primera derivada respecto a la variable que indica la notación.
2. Simplifica ese resultado.
3. Derívalo respecto a la segunda variable, tratando la otra como constante.
4. Si piden el valor en un punto, sustituye hasta el final.

**Notas.**

- En $f_{xy}$ los índices se leen de izquierda a derecha; en $\frac{\partial^{2} f}{\partial y\,\partial x}$, de derecha a izquierda.
- El teorema sirve para elegir el orden más cómodo y también para comprobar: si tus mixtas no coinciden, hay un error.`,
      terms: [
        { term: 'Parcial pura', def: r`Segunda derivada respecto a la misma variable las dos veces: $f_{xx}$ o $f_{yy}$.` },
        { term: 'Parcial mixta', def: r`Segunda derivada respecto a dos variables distintas: $f_{xy}$ o $f_{yx}$.` },
        { term: 'Teorema de Clairaut', def: r`Si las parciales mixtas son continuas, son iguales.` },
      ],
    },

    kinesthetic: {
      activity: r`Los dos cortes de $f(x, y) = x^{2}y$ corresponden a $y = b$ y $y = b + 1$. Primero pon $a = 1$ y **predice** cuánto difieren las pendientes de las dos tangentes; compruébalo en las lecturas. Después mueve $b$ sin cambiar $a$: ¿cambia la diferencia? Por último mueve $a$ y encuentra la fórmula de esa diferencia. Acabas de medir $f_{xy}$.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -2, max: 2, step: 0.25, value: 1 },
          { name: 'b', label: 'b', min: -2, max: 1, step: 0.5, value: 0.5 },
        ],
        graph: graph({
          x: [-3, 3],
          y: [-9, 9],
          fns: [
            { expr: 'b*x^2', color: 'azul' },
            { expr: '(b+1)*x^2', color: 'verde' },
            { expr: '2*a*b*(x - a) + b*a^2', color: 'azul', dashed: true },
            { expr: '2*a*(b+1)*(x - a) + (b+1)*a^2', color: 'verde', dashed: true },
          ],
          points: [
            { x: 'a', y: 'b*a^2', color: 'azul' },
            { x: 'a', y: '(b+1)*a^2', color: 'verde' },
          ],
          alt: 'Dos parábolas, azul y verde, que son cortes de la superficie para dos valores de ye, con sus rectas tangentes en el mismo valor de equis.',
        }),
        readouts: [
          { label: r`Pendiente azul`, expr: '2*a*b' },
          { label: r`Pendiente verde`, expr: '2*a*(b+1)' },
          { label: r`Diferencia (verde menos azul)`, expr: '2*a' },
        ],
        prompt: r`Compara las tangentes en $x = a$. ¿De qué depende la diferencia de pendientes?`,
      },
    },

    formulas: [
      r`f_{xy} = \frac{\partial}{\partial y}\left(\frac{\partial f}{\partial x}\right) = \frac{\partial^{2} f}{\partial y\,\partial x}`,
      r`f_{xy} = f_{yx} \quad \text{(si son continuas)}`,
    ],

    mistakes: [
      {
        wrong: r`$f_{xx} = (f_x)^{2}$`,
        right: r`$f_{xx} = \dfrac{\partial}{\partial x}(f_x)$`,
        why: r`La segunda derivada es derivar otra vez, no elevar al cuadrado la primera.`,
      },
      {
        wrong: r`Para $f = x^{2}y^{3}$: $f_{xy} = 2y^{3}$`,
        right: r`$f_{xy} = 6xy^{2}$`,
        why: r`Se derivó dos veces respecto a $x$. El segundo índice indica que la segunda derivada es respecto a $y$.`,
      },
      {
        wrong: r`Sustituir el punto en $f_x$ y luego derivar ese número.`,
        right: r`Derivar dos veces y sustituir al final.`,
        why: r`Un número tiene derivada cero: si sustituyes antes, pierdes la dependencia en la variable.`,
      },
    ],

    realWorld: r`Las segundas parciales aparecen en las ecuaciones del calor y de las ondas, y en optimización deciden si un punto crítico es máximo, mínimo o punto silla.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'una-segunda':
        return unaSegunda(rng, level);
      case 'en-un-punto':
        return enUnPunto(rng, level);
      case 'tres-segundas':
        return tresSegundas(rng, level);
      default:
        return level === 1 ? mixtaDesdeFx(rng) : constante(rng, level);
    }
  },
});
