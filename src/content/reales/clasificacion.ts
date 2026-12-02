/**
 * Clasificación de los números reales: natural, entero, racional o irracional,
 * y los conjuntos a los que pertenece cada número.
 * Convención del curso: ℕ = {1, 2, 3, …} (el 0 no se usa en los ejercicios).
 */
import { defineTopic, r, ans, step, fmt, numberline, table, graph, Frac, gcd, isPerfectSquare } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';

const VARIANTS = ['pertenencia', 'contar', 'cual'] as const;
type Variant = (typeof VARIANTS)[number];

/** N natural, Z entero negativo, Q racional no entero, I irracional. */
type Cls = 'N' | 'Z' | 'Q' | 'I';

interface Item {
  tex: string;
  cls: Cls;
  /** Por qué es de esa clase (texto con LaTeX). */
  why: string;
}

const NONSQ = Array.from({ length: 60 }, (_, i) => i + 2).filter((n) => !isPerfectSquare(n));

/* -------------------------------------------------------------------------- */
/*  Reservas de números por clase y nivel                                      */
/* -------------------------------------------------------------------------- */

function natural(g: Rng, level: Level): Item {
  const kind = level === 1 ? 0 : g.int(0, level === 2 ? 2 : 3);
  if (kind === 0) {
    const n = g.int(2, 40);
    return { tex: `${n}`, cls: 'N', why: r`$${n}$ es un entero positivo: sirve para contar.` };
  }
  if (kind === 1) {
    const k = g.int(2, level === 2 ? 12 : 20);
    return { tex: r`\sqrt{${k * k}}`, cls: 'N', why: r`$\sqrt{${k * k}} = ${k}$, un entero positivo.` };
  }
  if (kind === 2) {
    const b = g.int(2, 9);
    const q = g.int(2, 12);
    return { tex: r`\frac{${b * q}}{${b}}`, cls: 'N', why: r`$\frac{${b * q}}{${b}} = ${q}$, un entero positivo.` };
  }
  const b = g.int(2, 4);
  const q = g.int(2, 6);
  return {
    tex: r`\sqrt{\frac{${b * q * b * q}}{${b * b}}}`,
    cls: 'N',
    why: r`$\sqrt{\frac{${b * q * b * q}}{${b * b}}} = \frac{${b * q}}{${b}} = ${q}$, un entero positivo.`,
  };
}

function entero(g: Rng, level: Level): Item {
  const kind = level === 1 ? 0 : g.int(0, level === 2 ? 2 : 3);
  if (kind === 0) {
    const n = g.int(1, 30);
    return { tex: `-${n}`, cls: 'Z', why: r`$-${n}$ es un entero negativo.` };
  }
  if (kind === 1) {
    const k = g.int(2, level === 2 ? 12 : 15);
    return { tex: r`-\sqrt{${k * k}}`, cls: 'Z', why: r`$-\sqrt{${k * k}} = -${k}$, un entero negativo.` };
  }
  const b = g.int(2, 9);
  const q = g.int(2, 12);
  if (kind === 2) return { tex: r`\frac{-${b * q}}{${b}}`, cls: 'Z', why: r`$\frac{-${b * q}}{${b}} = -${q}$, un entero negativo.` };
  return { tex: r`\frac{${b * q}}{-${b}}`, cls: 'Z', why: r`$\frac{${b * q}}{-${b}} = -${q}$, un entero negativo.` };
}

const DECIMALS = [0.5, 0.25, 0.75, 1.5, 2.5, 0.2, 0.4, 0.6, 3.75, 1.25, 0.125, 4.5, 0.8];

function racional(g: Rng, level: Level): Item {
  const kind = level === 1 ? g.int(0, 1) : level === 2 ? g.int(0, 2) : g.int(1, 4);
  const sg = g.bool(0.35) ? -1 : 1;
  const s = sg < 0 ? '-' : '';
  if (kind === 0) {
    let q = g.int(2, 9);
    let p = g.int(1, 19);
    for (let i = 0; i < 30 && p % q === 0; i++) {
      q = g.int(2, 9);
      p = g.int(1, 19);
    }
    if (p % q === 0) p += 1;
    return {
      tex: `${s}\\frac{${p}}{${q}}`,
      cls: 'Q',
      why: r`$${s}\frac{${p}}{${q}}$ es una fracción de enteros y no es un entero: es racional.`,
    };
  }
  if (kind === 1) {
    const x = g.pick(DECIMALS);
    return {
      tex: `${s}${fmt.num(x)}`,
      cls: 'Q',
      why: r`$${s}${fmt.num(x)} = ${s}${Frac.from(x).toLatex()}$: un decimal que termina se escribe como fracción de enteros.`,
    };
  }
  if (kind === 2) {
    if (g.bool(0.5)) {
      const d = g.int(1, 8);
      return {
        tex: `${s}0.\\overline{${d}}`,
        cls: 'Q',
        why: r`$${s}0.\overline{${d}} = ${s}${Frac.of(d, 9).toLatex()}$: un decimal que se repite siempre es una fracción de enteros.`,
      };
    }
    let ab = g.int(10, 98);
    if (ab % 11 === 0) ab += 1;
    return {
      tex: `${s}0.\\overline{${ab}}`,
      cls: 'Q',
      why: r`$${s}0.\overline{${ab}} = ${s}${Frac.of(ab, 99).toLatex()}$: un decimal que se repite siempre es una fracción de enteros.`,
    };
  }
  if (kind === 3) {
    const b = g.int(2, 6);
    let a = g.int(1, 9);
    for (let i = 0; i < 30 && (a % b === 0 || gcd(a, b) !== 1); i++) a = g.int(1, 9);
    if (a % b === 0 || gcd(a, b) !== 1) a = 1;
    return {
      tex: `${s}\\sqrt{\\frac{${a * a}}{${b * b}}}`,
      cls: 'Q',
      why: r`$${s}\sqrt{\frac{${a * a}}{${b * b}}} = ${s}\frac{${a}}{${b}}$, una fracción de enteros que no es entera.`,
    };
  }
  const mixed: [string, string][] = [
    [r`0.1\overline{6}`, r`\frac{1}{6}`],
    [r`0.2\overline{3}`, r`\frac{7}{30}`],
    [r`0.8\overline{3}`, r`\frac{5}{6}`],
    [r`0.58\overline{3}`, r`\frac{7}{12}`],
  ];
  if (g.bool(0.3)) {
    return { tex: r`\frac{22}{7}`, cls: 'Q', why: r`$\frac{22}{7}$ es una fracción de enteros: es racional (solo se parece a $\pi$).` };
  }
  const [t, f] = g.pick(mixed);
  return { tex: `${s}${t}`, cls: 'Q', why: r`$${s}${t} = ${s}${f}$: sus decimales terminan repitiéndose, así que es una fracción de enteros.` };
}

function irracional(g: Rng, level: Level): Item {
  const kind = level === 1 ? g.int(0, 1) : level === 2 ? g.int(0, 5) : g.int(2, 10);
  const n = g.pick(level === 1 ? NONSQ.filter((x) => x <= 15) : NONSQ);
  const sqWhy = (t: string, m: number): string =>
    r`$${m}$ no es un cuadrado perfecto, así que $${t}$ tiene un decimal que no termina ni se repite: es irracional.`;
  switch (kind) {
    case 0:
      return { tex: r`\sqrt{${n}}`, cls: 'I', why: sqWhy(r`\sqrt{${n}}`, n) };
    case 1:
      return { tex: r`\pi`, cls: 'I', why: r`$\pi = 3.14159\ldots$ tiene un decimal que no termina ni se repite: es irracional.` };
    case 2:
      return { tex: r`-\sqrt{${n}}`, cls: 'I', why: sqWhy(r`\sqrt{${n}}`, n) };
    case 3: {
      const k = g.int(2, 5);
      return { tex: r`${k}\pi`, cls: 'I', why: r`$\pi$ es irracional y al multiplicarlo por $${k}$ sigue siéndolo.` };
    }
    case 4:
      return { tex: r`\frac{\pi}{2}`, cls: 'I', why: r`$\pi$ es irracional y al dividirlo entre $2$ sigue siéndolo.` };
    case 5: {
      const k = g.int(2, 5);
      const m = g.pick([2, 3, 5, 6, 7]);
      return { tex: r`${k}\sqrt{${m}}`, cls: 'I', why: r`$\sqrt{${m}}$ es irracional y al multiplicarlo por $${k}$ sigue siéndolo.` };
    }
    case 6: {
      const k = g.int(1, 5);
      const m = g.pick([2, 3, 5, 7]);
      return { tex: r`\sqrt{${m}} + ${k}`, cls: 'I', why: r`$\sqrt{${m}}$ es irracional; al sumarle el racional $${k}$ sigue siendo irracional.` };
    }
    case 7: {
      const k = g.int(1, 5);
      const m = g.pick([2, 3, 5, 7]);
      return { tex: r`\sqrt{${m}} - ${k}`, cls: 'I', why: r`$\sqrt{${m}}$ es irracional; al restarle el racional $${k}$ sigue siendo irracional.` };
    }
    case 8:
      return { tex: r`\pi - 3`, cls: 'I', why: r`$\pi$ es irracional; al restarle $3$ sigue siéndolo.` };
    case 9: {
      const m = g.pick([2, 3, 5]);
      return {
        tex: r`\frac{1}{\sqrt{${m}}}`,
        cls: 'I',
        why: r`$\frac{1}{\sqrt{${m}}} = \frac{\sqrt{${m}}}{${m}}$, que es un irracional dividido entre un entero: sigue siendo irracional.`,
      };
    }
    default: {
      const b = g.pick([2, 3, 4]);
      const a = g.pick([2, 3, 5]);
      return {
        tex: r`\sqrt{\frac{${a}}{${b * b}}}`,
        cls: 'I',
        why: r`$\sqrt{\frac{${a}}{${b * b}}} = \frac{\sqrt{${a}}}{${b}}$, que es irracional.`,
      };
    }
  }
}

const MAKE: Record<Cls, (g: Rng, level: Level) => Item> = { N: natural, Z: entero, Q: racional, I: irracional };

function itemOf(g: Rng, cls: Cls, level: Level, used: Set<string>): Item {
  let it = MAKE[cls](g, level);
  for (let i = 0; i < 60 && used.has(it.tex); i++) it = MAKE[cls](g, level);
  used.add(it.tex);
  return it;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: ¿a qué conjuntos pertenece?                                    */
/* -------------------------------------------------------------------------- */

const SETS = [r`Naturales ($\N$)`, r`Enteros ($\Z$)`, r`Racionales ($\Q$)`, r`Irracionales`, r`Reales ($\R$)`];
const MEMBERS: Record<Cls, number[]> = { N: [0, 1, 2, 4], Z: [1, 2, 4], Q: [2, 4], I: [3, 4] };

const CLASS_NAME: Record<Cls, string> = {
  N: 'natural (y también entero, racional y real)',
  Z: 'entero negativo (y también racional y real)',
  Q: 'racional que no es entero (y también real)',
  I: 'irracional (y también real)',
};

function pertenencia(rng: Rng, level: Level): Problem {
  const cls = rng.pick<Cls>(level === 1 ? ['N', 'Z', 'Q', 'I'] : ['N', 'Z', 'Q', 'I', 'Q', 'I']);
  const it = itemOf(rng, cls, level, new Set());
  const conclusion: Record<Cls, string> = {
    N: r`Es un entero positivo, o sea, **natural**. Como los naturales están dentro de los enteros, de los racionales y de los reales, pertenece a $\N$, $\Z$, $\Q$ y $\R$. No es irracional.`,
    Z: r`Es un entero negativo: **no es natural**, pero sí es entero. Como todo entero se puede escribir como fracción con denominador $1$, también es racional y real. No es irracional.`,
    Q: r`Se escribe como fracción de enteros, así que es **racional**, y por tanto real. Pero no es un entero (ni natural), y no es irracional: ningún número es racional e irracional a la vez.`,
    I: r`No se puede escribir como fracción de enteros: es **irracional**. Los irracionales y los racionales juntos forman los reales, así que pertenece a los irracionales y a $\R$, y a ningún otro de la lista.`,
  };
  return {
    variant: 'pertenencia',
    statement: r`¿A cuáles de estos conjuntos pertenece el número $${it.tex}$? Selecciona todos los que apliquen.`,
    answer: ans.multichoice(SETS, MEMBERS[cls]),
    seconds: 40,
    hints: [
      r`Primero simplifica el número (raíz, fracción o decimal) para ver cuál es en realidad.`,
      r`Pregúntate: ¿es un entero? ¿se puede escribir como fracción de dos enteros? Recuerda que $\N \subset \Z \subset \Q \subset \R$.`,
    ],
    solution: [
      step(r`Averigua qué número es: ${it.why}`),
      step(
        conclusion[cls],
        r`\N \subset \Z \subset \Q \subset \R`,
        { prompt: r`¿Se puede escribir $${it.tex}$ como una fracción de dos enteros?`, answer: ans.trueFalse(cls !== 'I') },
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: contar                                                         */
/* -------------------------------------------------------------------------- */

interface Count {
  label: string;
  yes: Cls[];
  no: Cls[];
}
const COUNTS: Count[] = [
  { label: 'números naturales', yes: ['N'], no: ['Z', 'Q', 'I'] },
  { label: 'números enteros', yes: ['N', 'Z'], no: ['Q', 'I'] },
  { label: 'números racionales', yes: ['N', 'Z', 'Q'], no: ['I'] },
  { label: 'números irracionales', yes: ['I'], no: ['N', 'Z', 'Q'] },
];

function contar(rng: Rng, level: Level): Problem {
  const q = level === 1 ? rng.pick([COUNTS[0], COUNTS[1]]) : rng.pick(COUNTS.slice(1));
  const c = rng.int(1, 4);
  const used = new Set<string>();
  const items: Item[] = [];
  for (let i = 0; i < c; i++) items.push(itemOf(rng, rng.pick(q.yes), level, used));
  for (let i = c; i < 6; i++) items.push(itemOf(rng, rng.pick(q.no), level, used));
  const list = rng.shuffle(items);
  const matches = list.filter((x) => q.yes.includes(x.cls));
  const classLabel: Record<Cls, string> = { N: 'natural', Z: 'entero negativo', Q: 'racional (no entero)', I: 'irracional' };

  return {
    variant: 'contar',
    statement: r`De estos seis números, ¿cuántos son ${q.label}?

$$\left\{ ${list.map((x) => x.tex).join(r`,\ `)} \right\}$$`,
    answer: ans.num(c),
    seconds: 70,
    hints: [
      r`Clasifica los seis números uno por uno; simplifica primero las raíces, las fracciones y los decimales.`,
      q.yes[0] === 'I'
        ? r`Un número irracional no se puede escribir como fracción de enteros: su decimal no termina ni se repite.`
        : r`Recuerda qué incluye cada familia: los naturales están dentro de los enteros, y estos dentro de los racionales.`,
    ],
    solution: [
      step(
        r`Clasifica cada número (simplifica antes las raíces, fracciones y decimales).`,
        undefined,
        undefined,
        table({
          headers: [r`Número`, r`Clase`, r`Por qué`],
          rows: list.map((x) => [`$${x.tex}$`, classLabel[x.cls], x.why]),
          alt: `Tabla con los seis números, su clase (natural, entero negativo, racional o irracional) y la razón.`,
        }),
      ),
      step(
        r`Cuenta los que **no** son ${q.label}; así compruebas tu conteo contra el total de seis.`,
        r`6 - ${c} = ${6 - c}`,
        { prompt: r`¿Cuántos de los seis números **no** son ${q.label}?`, answer: ans.num(6 - c) },
      ),
      step(r`Son ${q.label}: ${matches.map((x) => `$${x.tex}$`).join(', ')}. En total hay **${c}**.`, `${c}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: ¿cuál es…?                                                     */
/* -------------------------------------------------------------------------- */

interface Target {
  cls: Cls;
  phrase: string;
  def: string;
  hint: string;
}
const TARGETS: Target[] = [
  {
    cls: 'I',
    phrase: 'irracional',
    def: r`Un número es **irracional** si no se puede escribir como fracción de dos enteros: su decimal no termina ni se repite.`,
    hint: r`Un irracional no es una fracción de enteros. Simplifica cada opción antes de decidir.`,
  },
  {
    cls: 'N',
    phrase: 'natural',
    def: r`Los **naturales** son $1, 2, 3, \dots$: enteros positivos.`,
    hint: r`Un natural es un entero positivo. Simplifica cada opción: puede haber raíces o fracciones que resulten enteros.`,
  },
  {
    cls: 'Z',
    phrase: 'entero pero no natural',
    def: r`Un número **entero que no es natural** es un entero negativo (en este curso el $0$ no se usa en los ejercicios).`,
    hint: r`Busca la opción que, ya simplificada, sea un número entero menor que cero.`,
  },
  {
    cls: 'Q',
    phrase: 'racional pero no entero',
    def: r`Un número **racional que no es entero** se escribe como fracción de enteros, pero su valor queda «entre» dos enteros consecutivos.`,
    hint: r`Busca la que se puede escribir como fracción de enteros pero no es un número entero. Simplifica antes de decidir.`,
  },
];

function cual(rng: Rng, level: Level): Problem {
  const t = level === 1 ? rng.pick([TARGETS[0], TARGETS[1]]) : rng.pick(TARGETS);
  const others = (['N', 'Z', 'Q', 'I'] as Cls[]).filter((c) => c !== t.cls);
  const used = new Set<string>();
  const correct = itemOf(rng, t.cls, level, used);
  // Un distractor de cada una de las otras tres familias.
  const wrong = others.map((c) => itemOf(rng, c, level, used));
  const all = [correct, ...wrong];
  const options = all.map((x) => `$${x.tex}$`);
  const hasRoot = all.some((x) => x.tex.includes('sqrt'));

  return {
    variant: 'cual',
    statement: r`¿Cuál de estos números es ${t.phrase}?`,
    answer: ans.choice(options, 0),
    seconds: 45,
    hints: [t.hint, hasRoot ? r`Ojo con las raíces: si $n$ es un entero positivo, $\sqrt{n}$ es un entero cuando $n$ es cuadrado perfecto y es irracional cuando no lo es.` : r`Revisa cada opción por separado y descarta las que claramente pertenecen a otra familia.`],
    solution: [
      step(t.def),
      step(
        r`Clasifica cada opción:

${all.map((x) => `- $${x.tex}$: ${x.why}`).join('\n')}`,
      ),
      step(r`La única opción que cumple es $${correct.tex}$.`, correct.tex),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'reales/clasificacion',

  lesson: {
    intro: r`Los números reales se agrupan en familias que van de lo más sencillo a lo más amplio: los naturales sirven para contar, los enteros añaden el cero y los negativos, los racionales añaden las fracciones, y los irracionales, como $\sqrt{2}$ y $\pi$, completan la recta. Saber a qué familia pertenece un número te dice cómo puedes escribirlo y qué esperar de él.`,

    visual: {
      text: r`Cada familia tiene su color y cada una cabe dentro de la siguiente:

$$\azul{\N} \subset \verde{\Z} \subset \naranja{\Q} \subset \R$$

En la recta de la primera figura, el \azul{azul} $\azul{4}$ es un natural, el \verde{verde} $\verde{-3}$ es un entero que no es natural y el \naranja{naranja} $\naranja{-\frac{1}{2}}$ es racional pero no entero. Los dos puntos \morado{morados}, $\morado{\sqrt{2}}$ y $\morado{\pi}$, son irracionales: no caben en ninguna fracción de enteros, pero ocupan su lugar en la recta. Todos juntos forman $\R$. La tabla resume cada familia.`,
      figures: [
        {
          figure: numberline({
            range: [-4, 5],
            points: [
              { x: -3, label: r`-3`, color: 'verde' },
              { x: -0.5, label: r`-\frac{1}{2}`, color: 'naranja' },
              { x: Math.SQRT2, label: r`\sqrt{2}`, color: 'morado' },
              { x: Math.PI, label: r`\pi`, color: 'morado' },
              { x: 4, label: r`4`, color: 'azul' },
            ],
            alt: `Recta numérica de menos cuatro a cinco con cinco puntos: menos tres en verde, menos un medio en naranja, raíz de dos y pi en morado, y cuatro en azul.`,
          }),
          caption: r`Azul: natural. Verde: entero negativo. Naranja: racional no entero. Morado: irracional. Todos están sobre la misma recta real.`,
        },
        {
          figure: table({
            headers: [r`Familia`, r`Qué contiene`, r`Ejemplos`],
            rows: [
              [r`$\azul{\N}$ naturales`, r`Los números para contar: $1, 2, 3, \dots$`, r`$\azul{4},\ \azul{25}$`],
              [r`$\verde{\Z}$ enteros`, r`Los naturales, sus opuestos y el $0$`, r`$\verde{-3},\ 0,\ 7$`],
              [r`$\naranja{\Q}$ racionales`, r`Los que se escriben como fracción de enteros; su decimal termina o se repite`, r`$\naranja{-\frac{1}{2}},\ \naranja{0.75},\ \naranja{0.\overline{3}}$`],
              [r`\morado{irracionales}`, r`Los que no se escriben como fracción de enteros; su decimal no termina ni se repite`, r`$\morado{\sqrt{2}},\ \morado{\pi}$`],
              [r`$\R$ reales`, r`Racionales e irracionales juntos: toda la recta`, r`todos los anteriores`],
            ],
            alt: `Tabla de cinco familias de números: naturales, enteros, racionales, irracionales y reales, con lo que contiene cada una y ejemplos.`,
          }),
          caption: r`Cada fila describe una familia. Los racionales ya incluyen a los enteros y a los naturales.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en los números como en una familia que se va haciendo más grande. Primero están los naturales: uno, dos, tres, los números con los que cuentas. Si agregas el cero y los negativos, tienes los enteros. Si además permites fracciones, como un medio o menos tres cuartos, tienes los racionales. ' +
        'Un número es racional si puedes escribirlo como una fracción de dos enteros. Por eso los decimales que terminan, como cero punto setenta y cinco, y los que se repiten, como cero punto tres tres tres, también son racionales. ' +
        'Pero hay números que no caben ahí: la raíz cuadrada de dos y pi tienen decimales que nunca terminan ni se repiten. Esos son los irracionales. ' +
        'Racionales e irracionales juntos forman los números reales, toda la recta numérica. ' +
        'Y ojo con los disfraces: la raíz cuadrada de cuarenta y nueve parece rara, pero es siete, un número natural.',
      mnemonic: 'Naturales cuentan, enteros restan, racionales reparten, irracionales no se repiten.',
      selfTalk: '¿Cómo le explicarías a alguien por qué cero punto tres tres tres repetido es racional, pero la raíz de dos no lo es?',
    },

    reading: {
      text: r`**Definición.** Los conjuntos de números que se usan en este curso son:

- **Naturales:** $\N = \{1, 2, 3, \dots\}$ (algunos libros incluyen el $0$; aquí no).
- **Enteros:** $\Z = \{\dots, -2, -1, 0, 1, 2, \dots\}$.
- **Racionales:** $\Q$, los números que se pueden escribir como $\frac{a}{b}$ con $a, b \in \Z$ y $b \neq 0$. Su expresión decimal termina o se repite.
- **Irracionales:** los números reales que no son racionales; su expresión decimal no termina ni se repite, por ejemplo $\sqrt{2}$ y $\pi$.
- **Reales:** $\R$, la unión de los racionales y los irracionales.

Se cumple $\N \subset \Z \subset \Q \subset \R$, y ningún número es racional e irracional a la vez.

**Procedimiento.** Para clasificar un número:

1. Simplifícalo: calcula la raíz si es exacta, reduce la fracción o convierte el decimal en fracción.
2. Si resulta un entero positivo, es natural; si es entero negativo (o $0$), es entero.
3. Si no es entero pero se escribe como fracción de enteros, es racional.
4. Si no se puede escribir así, es irracional.

**Notas.**

- Si $n$ es un entero positivo, $\sqrt{n}$ es natural cuando $n$ es cuadrado perfecto y es irracional cuando no lo es.
- Un racional más un irracional da un irracional, pero dos irracionales pueden dar un racional: $\sqrt{2} \cdot \sqrt{2} = 2$.
- $\frac{22}{7}$ es racional y solo aproxima a $\pi$, que es irracional.`,
      terms: [
        { term: 'Número racional', def: r`Número que se puede escribir como $\frac{a}{b}$ con $a$ y $b$ enteros y $b \neq 0$.` },
        { term: 'Número irracional', def: r`Número real que no es racional; su decimal no termina ni se repite.` },
        { term: 'Cuadrado perfecto', def: r`Entero positivo que es el cuadrado de otro entero: $1, 4, 9, 16, 25, \dots$` },
      ],
    },

    kinesthetic: {
      activity: r`Haz una tabla con tres columnas: «número», «¿es fracción de enteros?» y «familia más pequeña». Antes de clasificar, **predice** cuáles de estos ocho números serán irracionales: $-5$, $\frac{7}{3}$, $\sqrt{16}$, $\sqrt{10}$, $0.25$, $0.\overline{6}$, $\pi$ y $\frac{-12}{4}$. Luego clasifícalos y compara. Después usa la exploración: mueve $n$ y anota los valores de $n$ para los que $\sqrt{n}$ cae justo sobre una línea punteada (un número natural). ¿Qué tienen en común esos $n$?`,
      explore: {
        params: [{ name: 'n', label: 'n', min: 1, max: 25, step: 1, value: 2 }],
        graph: graph({
          x: [0, 26],
          y: [0, 6],
          fns: [{ expr: 'sqrt(x)', color: 'azul' }],
          points: [{ x: 'n', y: 'sqrt(n)', color: 'rojo' }],
          hlines: [1, 2, 3, 4, 5].map((v) => ({ at: v, dashed: true, color: 'gris' as const })),
          alt: `Gráfica de la raíz cuadrada de equis, con un punto rojo que se mueve y líneas punteadas horizontales a las alturas uno, dos, tres, cuatro y cinco.`,
        }),
        readouts: [{ label: r`$\sqrt{n}$`, expr: 'sqrt(n)', decimals: 5 }],
        prompt: r`El punto rojo está en $(n, \sqrt{n})$. Cuando toca una línea punteada, $\sqrt{n}$ es un número natural. Si no, su decimal es infinito y no se repite: $\sqrt{n}$ es irracional.`,
      },
    },

    formulas: [
      r`\N \subset \Z \subset \Q \subset \R`,
      r`\Q = \left\{ \frac{a}{b} : a, b \in \Z,\ b \neq 0 \right\}`,
      r`n \in \N:\ \sqrt{n} \in \Q \iff n \text{ es cuadrado perfecto}`,
    ],

    mistakes: [
      {
        wrong: r`«$\sqrt{25}$ es irracional porque tiene raíz»`,
        right: r`$\sqrt{25} = 5$, un número natural`,
        why: r`Una raíz solo es irracional cuando el número de adentro no es cuadrado perfecto. Calcula la raíz antes de clasificar.`,
      },
      {
        wrong: r`«$0.\overline{3}$ es irracional porque nunca termina»`,
        right: r`$0.\overline{3} = \frac{1}{3}$, un número racional`,
        why: r`Para ser irracional, el decimal no debe terminar **ni repetirse**. Si se repite, es una fracción de enteros.`,
      },
      {
        wrong: r`«$\frac{22}{7}$ es irracional porque se parece a $\pi$»`,
        right: r`$\frac{22}{7}$ es racional`,
        why: r`Es una fracción de dos enteros, y eso basta para ser racional. Solo es una aproximación de $\pi$.`,
      },
    ],

    realWorld: r`Contar personas usa naturales, las deudas y las temperaturas bajo cero usan enteros, los precios y las recetas usan racionales, y la diagonal de un cuadrado de lado $1$ mide $\sqrt{2}$, un irracional que solo puedes aproximar con decimales.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'contar':
        return contar(rng, level);
      case 'cual':
        return cual(rng, level);
      default:
        return pertenencia(rng, level);
    }
  },
});
