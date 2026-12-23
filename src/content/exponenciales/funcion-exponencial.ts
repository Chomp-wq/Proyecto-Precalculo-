/**
 * Funciones exponenciales f(x) = a·b^x: evaluar, distinguir crecimiento de decaimiento,
 * reconocer la gráfica y analizar sus transformaciones.
 */
import { defineTopic, r, ans, step, fmt, graph, Frac, gcd } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { baseEx, baseTex, powTex } from './_exponenciales-a';

const VARIANTS = ['evaluar', 'clasificar', 'desde-grafica', 'transformacion'] as const;
type Variant = (typeof VARIANTS)[number];

/** Coeficiente delante de la potencia, en LaTeX: `3 \cdot `, nada (a = 1) o `-` (a = −1). */
function coefTex(a: Frac): string {
  if (a.equals(1)) return '';
  if (a.equals(-1)) return '-';
  return r`${fmt.num(a)} \cdot `;
}

/** Coeficiente delante de la potencia, en sintaxis del motor. */
function coefEx(a: Frac): string {
  if (a.equals(1)) return '';
  if (a.equals(-1)) return '-';
  return `${a.isInt() ? a.toNumber() : `(${a.toExpr()})`}*`;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: evaluar f(x) = a·b^x                                           */
/* -------------------------------------------------------------------------- */

function evaluar(rng: Rng, level: Level): Problem {
  let a = 2;
  let c = Frac.of(2); // raíz q-ésima de la base: b = c^q
  let q = 1;
  let p = 2;
  for (let i = 0; i < 200; i++) {
    if (level === 1) {
      a = rng.pick([2, 3, 4, 5, 6]);
      c = Frac.of(rng.pick([2, 3, 4, 5]));
      q = 1;
      p = rng.int(2, c.toNumber() >= 5 ? 3 : 4);
    } else if (level === 2) {
      a = rng.pick([1, 2, 3, 4, 5, 6]);
      c = rng.pick([Frac.of(2), Frac.of(3), Frac.of(4), Frac.of(1, 2), Frac.of(1, 3), Frac.of(2, 3), Frac.of(3, 2)]);
      q = 1;
      p = rng.pick([-3, -2, -1, 2, 3, 4]);
    } else {
      a = rng.pick([2, 3, 4, 5, 6]);
      c = rng.pick([Frac.of(2), Frac.of(3), Frac.of(1, 2), Frac.of(1, 3), Frac.of(2, 3), Frac.of(3, 2)]);
      q = rng.pick([2, 3]);
      p = rng.pick([-4, -3, -2, -1, 1, 2, 3, 4]);
      if (p % q === 0) continue;
    }
    const value = Frac.of(a).mul(c.pow(p));
    if (value.n > 3000 || value.d > 3000) continue;
    if (level === 2 && c.isInt() && p > 0 && a === 1 && c.toNumber() < 3) continue;
    break;
  }

  const b = c.pow(q); // base de la función
  const e = Frac.of(p, q); // exponente (reducido; q > 1 solo en el nivel 3)
  const A = Frac.of(a);
  const X = fmt.num(e);
  const arg = e.isInt() ? X : r`\left(${X}\right)`;
  const fArg = e.isInt() ? `f(${X})` : r`f\left(${X}\right)`;
  const result = A.mul(c.pow(p));

  const negative = p < 0;
  const curBase = negative ? b.inv() : b; // base después de invertir (exponente ya positivo)
  const rootVal = negative ? c.inv() : c; // raíz q-ésima de curBase
  const absE = e.abs();
  const powVal = rootVal.pow(Math.abs(p));

  const steps = [
    step(
      r`Sustituye $x = ${X}$ en la fórmula, escribiendo la base entre paréntesis si es una fracción.`,
      r`${fArg} = ${coefTex(A)}${powTex(b, X)}`,
    ),
  ];
  if (negative) {
    steps.push(
      step(
        r`Un exponente negativo invierte la base: $b^{-n} = \left(\frac{1}{b}\right)^{n}$. Así el exponente queda positivo.`,
        r`${fArg} = ${coefTex(A)}${powTex(curBase, fmt.num(absE))}`,
      ),
    );
  }
  if (q > 1) {
    const rootSym = q === 2 ? r`\sqrt{${fmt.num(curBase)}}` : r`\sqrt[${q}]{${fmt.num(curBase)}}`;
    steps.push(
      step(
        r`En un exponente fraccionario, el denominador $${q}$ indica la raíz y el numerador $${Math.abs(p)}$ la potencia: $b^{m/n} = \left(\sqrt[n]{b}\right)^{m}$. Calcula primero la raíz.`,
        r`${coefTex(A)}${powTex(curBase, fmt.num(absE))} = ${coefTex(A)}\left(${rootSym}\right)${Math.abs(p) === 1 ? '' : `^{${Math.abs(p)}}`} = ${coefTex(A)}${powTex(rootVal, Math.abs(p))}`,
        { prompt: r`¿Cuánto vale la raíz ${q === 2 ? 'cuadrada' : 'cúbica'} de $${fmt.num(curBase)}$?`, answer: ans.frac(rootVal) },
      ),
    );
  }
  const powAsk = { prompt: r`¿Cuánto vale $${powTex(rootVal, Math.abs(p))}$?`, answer: ans.frac(powVal) };
  if (Math.abs(p) > 1) {
    steps.push(step(r`Calcula la potencia.`, r`${powTex(rootVal, Math.abs(p))} = ${fmt.num(powVal)}`, powAsk));
  } else if (negative && q === 1) {
    // Con exponente −1 el paso de invertir ya dio la potencia: pregunta por el recíproco.
    const inv = steps[1]!;
    inv.ask = { prompt: r`¿Cuál es el recíproco de $${fmt.num(b)}$?`, answer: ans.frac(curBase) };
  }
  steps.push(
    step(
      r`Multiplica por el coeficiente $${fmt.num(A)}$.`,
      r`${fArg} = ${fmt.num(A)} \cdot ${fmt.paren(powVal)} = ${fmt.num(result)}`,
    ),
  );

  const hints: string[] = [r`Sustituye $x$ por $${arg}$ y recuerda que el exponente solo afecta a la base, no al coeficiente $${fmt.num(A)}$.`];
  if (negative && q > 1) hints.push(r`Un exponente negativo invierte la base; después, el denominador del exponente es el índice de la raíz.`);
  else if (negative) hints.push(r`Un exponente negativo invierte la base: $b^{-n} = \frac{1}{b^{n}}$.`);
  else if (q > 1) hints.push(r`El denominador del exponente es el índice de la raíz y el numerador, la potencia.`);

  return {
    variant: 'evaluar',
    statement: r`Sea $f(x) = ${coefTex(A)}${powTex(b, 'x')}$. Calcula $${fArg}$. Escribe tu respuesta como entero o como fracción simplificada.`,
    answer: ans.frac(result),
    oracle: { kind: 'value', expr: `${a}*${baseEx(b)}^(${p}/${q})` },
    seconds: level === 1 ? 40 : level === 2 ? 70 : 100,
    hints,
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: crecimiento o decaimiento                                      */
/* -------------------------------------------------------------------------- */

interface Opt {
  tex: string;
  decays: boolean;
  /** Base efectiva (factor por el que se multiplica al avanzar 1 en x), en LaTeX. */
  eff: string;
}

function makeOption(rng: Rng, level: Level): Opt {
  const a = rng.pick([1, 2, 3, 4, 5, 6]);
  const co = a === 1 ? '' : r`${a} \cdot `;
  const kinds = level === 1 ? ['crece', 'decae'] : level === 2 ? ['crece', 'decae', 'neg-decae', 'neg-crece'] : ['crece', 'decae', 'neg-decae', 'neg-crece', 'decimal', 'decimal', 'mixto'];
  const kind = rng.pick(kinds);
  const n = rng.pick([2, 3, 4, 5]);
  switch (kind) {
    case 'crece':
      return { tex: r`${co}${n}^{x}`, decays: false, eff: `${n}` };
    case 'decae': {
      const d = Frac.of(1, n);
      return { tex: r`${co}${baseTex(d)}^{x}`, decays: true, eff: fmt.num(d) };
    }
    case 'neg-decae':
      return { tex: r`${co}${n}^{-x}`, decays: true, eff: fmt.num(Frac.of(1, n)) };
    case 'neg-crece':
      return { tex: r`${co}${baseTex(Frac.of(1, n))}^{-x}`, decays: false, eff: `${n}` };
    case 'decimal': {
      const pick = rng.pick([
        { s: '0.9', d: true, eff: '0.9' },
        { s: '0.75', d: true, eff: '0.75' },
        { s: '1.05', d: false, eff: '1.05' },
        { s: '1.2', d: false, eff: '1.2' },
        { s: '0.5', d: true, eff: '0.5' },
      ]);
      return { tex: r`${co}(${pick.s})^{x}`, decays: pick.d, eff: pick.eff };
    }
    default: {
      const pick = rng.pick([
        { s: r`\left(\frac{3}{2}\right)^{x}`, d: false, eff: r`\frac{3}{2}` },
        { s: r`\left(\frac{2}{3}\right)^{x}`, d: true, eff: r`\frac{2}{3}` },
        { s: r`\left(\frac{5}{4}\right)^{-x}`, d: true, eff: r`\frac{4}{5}` },
        { s: r`\left(\frac{3}{4}\right)^{-x}`, d: false, eff: r`\frac{4}{3}` },
        { s: r`1.5^{-x}`, d: true, eff: r`\frac{1}{1.5} \approx 0.67` },
        { s: r`0.8^{-x}`, d: false, eff: r`\frac{1}{0.8} = 1.25` },
      ]);
      return { tex: r`${co}${pick.s}`, decays: pick.d, eff: pick.eff };
    }
  }
}

function clasificar(rng: Rng, level: Level): Problem {
  let opts: Opt[] = [];
  for (let i = 0; i < 100; i++) {
    opts = [];
    const seen = new Set<string>();
    while (opts.length < 4) {
      const o = makeOption(rng, level);
      if (seen.has(o.tex)) continue;
      seen.add(o.tex);
      opts.push(o);
    }
    const nDec = opts.filter((o) => o.decays).length;
    if (nDec >= 1 && nDec <= 3) break;
  }
  const wantDecay = rng.bool();
  const decaying = opts.map((o, i) => (o.decays === wantDecay ? i : -1)).filter((i) => i >= 0);
  const rows = opts
    .map((o, i) => r`f_{${i + 1}}: \quad b_{\text{ef}} = ${o.eff} \;${o.decays ? r`<\; 1 \Rightarrow \text{decae}` : r`>\; 1 \Rightarrow \text{crece}`}`)
    .join(r` \\ `);
  const names = decaying.map((i) => r`$f_{${i + 1}}$`);

  return {
    variant: 'clasificar',
    statement:
      r`Considera las funciones:

` +
      opts.map((o, i) => r`- $f_{${i + 1}}(x) = ${o.tex}$`).join('\n') +
      r`

` +
      (wantDecay
        ? r`Selecciona **todas** las que representan un **decaimiento** exponencial, es decir, las que disminuyen cuando $x$ aumenta.`
        : r`Selecciona **todas** las que representan un **crecimiento** exponencial, es decir, las que aumentan cuando $x$ aumenta.`),
    answer: ans.multichoice(opts.map((_, i) => r`$f_{${i + 1}}$`), decaying),
    seconds: 50,
    hints: [
      r`Toda función de la forma $a \cdot b^{x}$ con $a > 0$ crece si $b > 1$ y decae si $0 < b < 1$.`,
      r`Si la $x$ tiene signo negativo en el exponente, primero reescribe la función con $x$ positiva: $b^{-x} = \left(\frac{1}{b}\right)^{x}$.`,
    ],
    solution: [
      step(
        r`Todas las funciones tienen coeficiente $a > 0$, así que lo que decide es la **base efectiva**: el número $b_{\text{ef}}$ por el que se multiplica cada vez que $x$ aumenta en 1. Si $b_{\text{ef}} < 1$ la función decae; si $b_{\text{ef}} > 1$ crece.`,
      ),
      step(
        r`Escribe cada función con la forma $a \cdot b^{x}$ (con $x$ sin signo negativo; $b^{-x} = (1/b)^{x}$) y compara su base con $1$.`,
        r`\begin{array}{l} ${rows} \end{array}`,
        { prompt: wantDecay ? r`¿Cuántas de las cuatro funciones decaen?` : r`¿Cuántas de las cuatro funciones crecen?`, answer: ans.num(decaying.length) },
      ),
      step(r`Las que ${wantDecay ? 'decaen' : 'crecen'} son ${names.length === 1 ? names[0] : names.slice(0, -1).join(', ') + ' y ' + names[names.length - 1]}.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: hallar la fórmula a partir de la gráfica                       */
/* -------------------------------------------------------------------------- */

interface Combo {
  a: number;
  b: Frac;
}

function combos(level: Level): Combo[] {
  const bases = level === 1 ? [Frac.of(2), Frac.of(3), Frac.of(1, 2)] : [Frac.of(2), Frac.of(3), Frac.of(4), Frac.of(1, 2), Frac.of(1, 3), Frac.of(2, 3), Frac.of(3, 2)];
  const out: Combo[] = [];
  for (const b of bases) {
    for (let a = 1; a <= (level === 1 ? 4 : 12); a++) {
      if (level === 1 && b.d > 1 && a < 2) continue;
      const y1 = Frac.of(a).mul(b);
      const y2 = y1.mul(b);
      if (level < 3) {
        if (!y1.isInt() || y1.toNumber() > 14) continue;
      } else if (!y1.isInt() || !y2.isInt() || y2.toNumber() > 18 || y1.toNumber() > 18) continue;
      out.push({ a, b });
    }
  }
  return out;
}

function desdeGrafica(rng: Rng, level: Level): Problem {
  const { a, b } = rng.pick(combos(level));
  const A = Frac.of(a);
  const x1 = level === 3 ? 1 : 0;
  const x2 = level === 3 ? 2 : 1;
  const yAt = (x: number): number => A.mul(b.pow(x)).toNumber();
  const y1 = yAt(x1);
  const y2 = yAt(x2);
  const top = Math.max(a, y1, y2) + 2;
  const curve = `${coefEx(A)}${baseEx(b)}^x`;
  const answerExpr = curve;

  const steps =
    level < 3
      ? [
          step(
            r`Lee los dos puntos marcados: $${fmt.point(x1, y1)}$ y $${fmt.point(x2, y2)}$.`,
          ),
          step(
            r`En $f(x) = a \cdot b^{x}$, el valor en $x = 0$ es $f(0) = a \cdot b^{0} = a$. El punto con $x = 0$ es $(0, ${y1})$, así que $a$ es su ordenada.`,
            r`a = ${y1}`,
            { prompt: r`¿Cuánto vale $a$?`, answer: ans.num(a) },
          ),
          step(
            r`En $x = 1$ la función vale $f(1) = a \cdot b$. Divide ese valor entre $a$ para obtener $b$.`,
            y1 === 1 ? r`b = \frac{f(1)}{a} = f(1) = ${y2}` : r`b = \frac{f(1)}{a} = \frac{${y2}}{${y1}}${gcd(y2, y1) === 1 ? '' : r` = ${fmt.num(b)}`}`,
            { prompt: r`¿Cuánto vale $b$?`, answer: ans.frac(b) },
          ),
          step(
            r`Escribe la función: ${b.toNumber() > 1 ? 'como $b > 1$, es un crecimiento' : 'como $0 < b < 1$, es un decaimiento'}, y la gráfica lo confirma.`,
            r`f(x) = ${coefTex(A)}${powTex(b, 'x')}`,
          ),
        ]
      : [
          step(r`Lee los dos puntos marcados: $${fmt.point(x1, y1)}$ y $${fmt.point(x2, y2)}$.`),
          step(
            r`Los puntos están en $x = 1$ y $x = 2$. Al pasar de uno a otro, la función se multiplica por $b$: $f(2) = f(1) \cdot b$. Despeja $b$.`,
            r`b = \frac{f(2)}{f(1)} = \frac{${y2}}{${y1}} = ${fmt.num(b)}`,
            { prompt: r`¿Cuánto vale $b$?`, answer: ans.frac(b) },
          ),
          step(
            r`Como $f(1) = a \cdot b$, despeja $a$ dividiendo entre $b$.`,
            r`a = \frac{f(1)}{b} = \frac{${y1}}{${fmt.paren(b)}} = ${a}`,
            { prompt: r`¿Cuánto vale $a$?`, answer: ans.num(a) },
          ),
          step(r`Escribe la función.`, r`f(x) = ${coefTex(A)}${powTex(b, 'x')}`),
        ];

  return {
    variant: 'desde-grafica',
    statement: r`La gráfica es la de una función exponencial $f(x) = a \cdot b^{x}$. Los dos puntos marcados están sobre cruces de la cuadrícula. Escribe la fórmula de $f(x)$.`,
    figure: graph({
      x: [-3, 4],
      y: [-1, top],
      fns: [{ expr: curve, color: 'azul' }],
      points: [
        { x: x1, y: y1, color: 'rojo', label: fmt.point(x1, y1) },
        { x: x2, y: y2, color: 'rojo', label: fmt.point(x2, y2) },
      ],
      alt: `Curva exponencial azul que ${b.toNumber() > 1 ? 'crece' : 'decrece'} de izquierda a derecha y se acerca al eje horizontal sin tocarlo, con dos puntos rojos marcados sobre ella en cruces de la cuadrícula.`,
    }),
    answer: ans.expr(answerExpr, { vars: ['x'] }),
    seconds: level === 3 ? 120 : 80,
    hints:
      level < 3
        ? [r`El punto que está sobre el eje vertical tiene $x = 0$, y ahí $b^{0} = 1$, así que su ordenada es $a$.`, r`Pasar de $x = 0$ a $x = 1$ multiplica el valor por $b$.`]
        : [r`Pasar de $x = 1$ a $x = 2$ multiplica el valor por $b$: divide las ordenadas.`, r`Con $b$ ya conocido, usa uno de los puntos para hallar $a$.`],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: transformaciones                                               */
/* -------------------------------------------------------------------------- */

function transformacion(rng: Rng, level: Level): Problem {
  let b = Frac.of(2);
  let s = Frac.of(1);
  let h = 0;
  let k = 1;
  for (let i = 0; i < 200; i++) {
    b = rng.pick([Frac.of(2), Frac.of(3), Frac.of(1, 2)]);
    k = rng.intNZ(-4, 4);
    if (level === 1) {
      h = 0;
      s = Frac.of(1);
    } else if (level === 2) {
      h = rng.intNZ(-2, 3);
      s = Frac.of(1);
    } else {
      h = rng.intNZ(-2, 3);
      s = rng.pick([Frac.of(-1), Frac.of(2), Frac.of(-2), Frac.of(3), Frac.of(-3)]);
    }
    const f0 = s.mul(b.pow(-h)).add(k);
    if (f0.isZero() || f0.d > 16 || Math.abs(f0.toNumber()) > 12) continue;
    break;
  }
  const f0 = s.mul(b.pow(-h)).add(k);
  const expo = h === 0 ? 'x' : fmt.linear(1, -h, 'x');
  const fTex = r`${coefTex(s)}${powTex(b, expo)} ${fmt.signed(k)}`;
  const fEx = `(${s.toExpr()})*${baseEx(b)}^(x-(${h}))+(${k})`;
  const parentTex = powTex(b, 'x');

  const moves: string[] = [];
  if (h !== 0) moves.push(`se desplaza ${Math.abs(h)} ${Math.abs(h) === 1 ? 'unidad' : 'unidades'} hacia la ${h > 0 ? 'derecha' : 'izquierda'}`);
  if (!s.abs().equals(1)) moves.push(`se estira verticalmente por un factor de $${fmt.num(s.abs())}$`);
  if (s.sign() < 0) moves.push('se refleja respecto al eje $x$');
  moves.push(`se desplaza ${Math.abs(k)} ${Math.abs(k) === 1 ? 'unidad' : 'unidades'} hacia ${k > 0 ? 'arriba' : 'abajo'}`);
  const moveText = moves.length > 1 ? moves.slice(0, -1).join(', ') + ' y ' + moves[moves.length - 1] : moves[0];

  const f0n = f0.toNumber();
  const win = s.sign() > 0 ? [Math.min(k - 3, f0n - 2), Math.max(k + 9, f0n + 2)] : [Math.min(k - 9, f0n - 2), Math.max(k + 3, f0n + 2)];
  const fig = graph({
    x: [-5, 5],
    y: [win[0]!, win[1]!],
    fns: [{ expr: fEx, color: 'azul' }],
    hlines: [{ at: k, color: 'naranja', dashed: true, label: r`y = ${k}` }],
    points: [{ x: 0, y: f0.toNumber(), color: 'rojo', label: r`(0, ${fmt.num(f0)})` }],
    alt: `Gráfica de la función con su asíntota horizontal punteada en y igual a ${k} y el punto donde corta al eje vertical.`,
  });

  const powed = s.mul(b.pow(-h)); // coeficiente · potencia
  const rawPow = h === 0 ? r`${baseTex(b)}^{0}` : r`${baseTex(b)}^{0 ${fmt.signed(-h)}}`;
  const chain: string[] = [
    r`${coefTex(s)}${rawPow} ${fmt.signed(k)}`,
    r`${coefTex(s)}${powTex(b, fmt.num(-h))} ${fmt.signed(k)}`,
    r`${fmt.num(powed)} ${fmt.signed(k)}`,
    fmt.num(f0),
  ].filter((t, i, arr) => i === 0 || t !== arr[i - 1]);
  const substitution = r`f(0) = ${chain.join(' = ')}`;

  return {
    variant: 'transformacion',
    statement: r`La función $f(x) = ${fTex}$ se obtiene transformando la gráfica de $y = ${parentTex}$. Halla su asíntota horizontal y el valor de $f(0)$, que es la ordenada del punto donde la gráfica corta al eje $y$.`,
    answer: ans.multi([
      [r`Asíntota horizontal: $y =$`, ans.num(k)],
      [r`Ordenada al origen, $f(0) =$`, ans.frac(f0)],
    ]),
    oracle: { kind: 'value', expr: fEx, at: { x: 0 }, part: 1 },
    seconds: level === 1 ? 50 : 90,
    hints: [
      r`La asíntota de $y = b^{x}$ es el eje $x$ ($y = 0$). Un desplazamiento vertical la mueve igual que a toda la curva; uno horizontal no la cambia.`,
      r`El punto donde la gráfica corta al eje $y$ es $x = 0$: sustituye $x = 0$ en $f$.`,
    ],
    solution: [
      step(
        r`Compara con la gráfica de $y = ${parentTex}$: la curva ${moveText}.`,
      ),
      step(
        r`La asíntota de $y = ${parentTex}$ es $y = 0$. Solo el desplazamiento vertical la mueve: se sube o baja $${Math.abs(k)}$ junto con la curva. Los cambios horizontales y los estiramientos no la afectan.`,
        r`y = ${k}`,
        { prompt: r`La asíntota horizontal tiene la forma $y = k$. ¿Cuánto vale $k$?`, answer: ans.num(k) },
      ),
      step(
        r`Para cortar con el eje $y$ sustituye $x = 0$.`,
        substitution,
        { prompt: r`¿Cuánto vale $${rawPow}$?`, answer: ans.frac(b.pow(-h)) },
        fig,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'exponenciales/funcion-exponencial',

  lesson: {
    intro: r`Una **función exponencial** tiene la variable en el exponente: $f(x) = a \cdot b^{x}$, con $b > 0$ y $b \neq 1$. Describe cantidades que se multiplican por el mismo factor en cada paso: el dinero con interés, una población o una sustancia que se desintegra. Si $b > 1$ crece cada vez más rápido; si $0 < b < 1$ decae acercándose a cero.`,

    visual: {
      text: r`En la primera figura, la curva \azul{azul} es $f(x) = \azul{2}^{x}$: sube cada vez más rápido. La curva \rojo{roja} es $g(x) = \rojo{\left(\frac{1}{2}\right)}^{x}$: baja y se acerca al eje $x$ sin tocarlo nunca. Las dos pasan por el punto \morado{$(0, 1)$}, porque $b^{0} = 1$ para cualquier base. Con un coeficiente, $f(x) = a \cdot b^{x}$, esa cruz con el eje $y$ se vuelve $(0, a)$.

En la segunda figura, la curva \verde{verde} es $y = 2^{x - 2} + 1$: la curva azul movida \verde{2 unidades a la derecha} y \naranja{1 unidad hacia arriba}. Fíjate que la recta punteada a la que se acerca, la asíntota, sube con ella y pasa a ser \naranja{$y = 1$}.

$$f(x) = a \cdot b^{\,x - h} + \naranja{k} \qquad \text{asíntota: } y = \naranja{k}$$`,
      figures: [
        {
          figure: graph({
            x: [-4, 4],
            y: [-1, 8],
            fns: [
              { expr: '2^x', color: 'azul', label: r`2^{x}` },
              { expr: '(1/2)^x', color: 'rojo', label: r`\left(\frac{1}{2}\right)^{x}` },
            ],
            points: [{ x: 0, y: 1, color: 'morado', label: r`(0, 1)` }],
            alt: `Dos curvas exponenciales. La azul, de base dos, sube de izquierda a derecha. La roja, de base un medio, baja. Ambas pasan por el punto cero coma uno y se acercan al eje horizontal sin tocarlo.`,
          }),
          caption: r`\azul{Base mayor que 1}: crece. \rojo{Base entre 0 y 1}: decae. Las dos cruzan el eje $y$ en \morado{$(0, 1)$}.`,
        },
        {
          figure: graph({
            x: [-3, 5],
            y: [-2, 9],
            fns: [
              { expr: '2^x', color: 'azul', label: r`2^{x}` },
              { expr: '2^(x-2)+1', color: 'verde', label: r`2^{x-2}+1` },
            ],
            hlines: [{ at: 1, color: 'naranja', dashed: true, label: r`y = 1` }],
            alt: `Curva azul de base dos y su copia verde, desplazada dos unidades a la derecha y una hacia arriba. Una recta punteada naranja en y igual a uno es la asíntota de la curva verde.`,
          }),
          caption: r`Moverla \verde{2 a la derecha} y \naranja{1 arriba} sube la asíntota de $y = 0$ a $y = 1$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina un cultivo de bacterias que se duplica cada hora. Empiezas con tres: una hora después hay seis, luego doce, luego veinticuatro. Cada hora multiplicas por el mismo número, el dos. Eso es una función exponencial: un valor inicial, que llamamos a, multiplicado una y otra vez por una base, que llamamos b. La variable equis cuenta cuántas veces multiplicas. ' +
        'Si la base es mayor que uno, la cantidad crece, y cada vez más rápido. Si la base está entre cero y uno, por ejemplo un medio, cada paso te deja con la mitad: la cantidad decae, acercándose a cero sin llegar nunca. ' +
        'Con equis igual a cero, cualquier base da uno, así que la gráfica corta al eje vertical justo en a. ' +
        'Si le sumas un número a toda la función, la curva sube o baja, y la recta a la que se acerca sube o baja con ella. Ojo: la base nunca puede ser cero, negativa ni igual a uno.',
      mnemonic: 'Base mayor que uno, sube; base entre cero y uno, baja.',
      selfTalk: '¿Cómo le explicarías a alguien por qué la gráfica de una función exponencial nunca toca el eje horizontal?',
    },

    reading: {
      text: r`**Definición.** Una función exponencial es una función de la forma
$$f(x) = a \cdot b^{x}, \qquad a \neq 0,\ b > 0,\ b \neq 1,$$
con dominio $\R$. La constante $a$ es el valor inicial, $f(0) = a$, y $b$ es la base: el factor por el que se multiplica $f$ cada vez que $x$ aumenta en $1$.

**Crecimiento y decaimiento.** Si $a > 0$: con $b > 1$ la función es creciente (**crecimiento exponencial**) y con $0 < b < 1$ es decreciente (**decaimiento exponencial**). Como $b^{-x} = \left(\frac{1}{b}\right)^{x}$, escribir $x$ con signo negativo invierte la base.

**Cómo evaluar.**

1. Sustituye $x$ y escribe la base entre paréntesis si es negativa o fracción.
2. Un exponente negativo invierte la base: $b^{-n} = \frac{1}{b^{n}}$.
3. Un exponente $\frac{m}{n}$ significa $\left(\sqrt[n]{b}\right)^{m}$.
4. Al final multiplica por $a$: el coeficiente no se eleva al exponente.

**Transformaciones.** La gráfica de $f(x) = a \cdot b^{x - h} + k$ se obtiene desplazando la de $y = b^{x}$ ($h$ unidades horizontalmente, $k$ verticalmente), con estiramiento vertical de factor $|a|$ y reflexión respecto al eje $x$ si $a < 0$. Su **asíntota horizontal** es $y = k$.

**Notas.**

- Si $a > 0$, el rango de $a \cdot b^{x}$ es $(0, \infty)$; la gráfica nunca toca el eje $x$.
- Si $a < 0$ la función es negativa y su monotonía se invierte.
- La función cruza el eje $y$ en $(0, f(0))$.`,
      terms: [
        { term: 'Función exponencial', def: r`Función $f(x) = a \cdot b^{x}$ con $b > 0$, $b \neq 1$ y $a \neq 0$.` },
        { term: 'Asíntota horizontal', def: r`Recta horizontal a la que se acerca la gráfica sin tocarla; para $a \cdot b^{x - h} + k$ es $y = k$.` },
        { term: 'Factor de crecimiento', def: r`La base $b$: lo que se multiplica la función cada vez que $x$ aumenta en $1$.` },
      ],
    },

    kinesthetic: {
      activity: r`Usa los deslizadores para armar $f(x) = a \cdot b^{x - h} + k$. 1) Con $a = 1$, $h = 0$ y $k = 0$, **predice** qué hará la curva cuando $b$ pase de $2$ a $0.5$ y luego compruébalo; busca el valor de $b$ en que la curva deja de crecer y empieza a decaer. 2) Mueve $k$: ¿qué recta punteada acompaña a la curva? 3) Mueve $h$: ¿se mueve la asíntota? 4) Pon $a$ negativo y describe qué ocurre. Termina fijando $b = 2$, $h = 1$, $k = -2$ y calculando a mano $f(0)$ antes de leerlo en pantalla.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -3, max: 3, step: 0.5, value: 1 },
          { name: 'b', label: 'b', min: 0.25, max: 4, step: 0.25, value: 2 },
          { name: 'h', label: 'h', min: -3, max: 3, step: 1, value: 0 },
          { name: 'k', label: 'k', min: -4, max: 4, step: 1, value: 0 },
        ],
        graph: graph({
          x: [-5, 5],
          y: [-8, 8],
          fns: [{ expr: 'a*b^(x-h)+k', color: 'azul' }],
          hlines: [{ at: 'k', color: 'naranja', dashed: true }],
          alt: `Gráfica de a por b elevado a x menos h, más k, con su asíntota horizontal punteada en y igual a k.`,
        }),
        readouts: [
          { label: r`Asíntota $y = k$`, expr: 'k', decimals: 0 },
          { label: r`$f(0)$`, expr: 'a*b^(-h)+k', decimals: 2 },
          { label: r`$f(1)$`, expr: 'a*b^(1-h)+k', decimals: 2 },
        ],
        prompt: r`Cambia $b$ de menor a mayor que $1$ y observa. Luego mueve \naranja{$k$}: la asíntota se mueve con él, pero $h$ no la afecta.`,
      },
    },

    formulas: [
      r`f(x) = a \cdot b^{x}, \qquad b > 0,\ b \neq 1`,
      r`b^{0} = 1, \qquad b^{-n} = \frac{1}{b^{n}}, \qquad b^{m/n} = \left(\sqrt[n]{b}\right)^{m}`,
      r`f(x) = a \cdot b^{x - h} + k \quad\Rightarrow\quad \text{asíntota } y = k`,
    ],

    mistakes: [
      {
        wrong: r`$f(x) = 3 \cdot 2^{x}$, entonces $f(2) = (3 \cdot 2)^{2} = 36$`,
        right: r`$f(2) = 3 \cdot 2^{2} = 3 \cdot 4 = 12$`,
        why: r`El exponente solo afecta a la base. Primero se calcula la potencia y después se multiplica por el coeficiente.`,
      },
      {
        wrong: r`$2^{-3} = -8$`,
        right: r`$2^{-3} = \frac{1}{2^{3}} = \frac{1}{8}$`,
        why: r`El signo negativo del exponente no vuelve negativo el resultado: invierte la base. Una potencia con base positiva nunca es negativa.`,
      },
      {
        wrong: r`$y = 2^{x - 3}$ mueve la gráfica 3 unidades a la izquierda`,
        right: r`$y = 2^{x - 3}$ la mueve 3 unidades a la **derecha**`,
        why: r`El valor que antes se alcanzaba en $x = 0$ ahora se alcanza cuando $x - 3 = 0$, es decir, en $x = 3$. Lo que se resta dentro desplaza hacia la derecha.`,
      },
    ],

    realWorld: r`Las poblaciones, el dinero con interés compuesto, la desintegración de sustancias radiactivas y el enfriamiento de un café se modelan con funciones exponenciales.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'clasificar':
        return clasificar(rng, level);
      case 'desde-grafica':
        return desdeGrafica(rng, level);
      case 'transformacion':
        return transformacion(rng, level);
      default:
        return evaluar(rng, level);
    }
  },
});
