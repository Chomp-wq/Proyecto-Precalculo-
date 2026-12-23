/**
 * Funciones racionales: asíntotas verticales y comportamiento a cada lado.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, Poly, gcd } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  fr, lin, prod, coprime, polyGcdDegree, rfExpr, fracTex, factoredTex, factoredFracTex, sortFr,
  specExpr, specEval, type RFSpec,
} from './_funciones-racionales';

const VARIANTS = ['hallar', 'comportamiento', 'desde-grafica'] as const;
type Variant = (typeof VARIANTS)[number];

interface F {
  p: Poly;
  root: Frac;
}
const mkF = (root: number | Frac, lead = 1): F => ({ p: lin(root, lead), root: fr(root) });

/** Quita del arreglo el primer factor con esa raíz. */
function without(list: F[], root: Frac): F[] {
  const i = list.findIndex((f) => f.root.equals(root));
  return list.filter((_, k) => k !== i);
}

/** Raíces distintas, ordenadas. */
function distinctRoots(list: F[]): Frac[] {
  const out: Frac[] = [];
  for (const f of list) if (!out.some((o) => o.equals(f.root))) out.push(f.root);
  return sortFr(out);
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: hallar las asíntotas verticales                                */
/* -------------------------------------------------------------------------- */

function hallar(rng: Rng, level: Level): Problem {
  let c = fr(1);
  let nf: F[] = [];
  let df: F[] = [];
  let hole: Frac | null = null;

  for (let i = 0; i < 300; i++) {
    hole = null;
    nf = [];
    df = [];
    if (level === 1) {
      const [a, b] = rng.distinctInts(2, -6, 6, [0]);
      df = rng.bool() ? [mkF(a)] : [mkF(a), mkF(b)];
      if (rng.bool()) {
        c = fr(rng.pick([1, 2, 3, 5, -1, -2, -4]));
      } else {
        const z = rng.intNZ(-6, 6, [a, b]);
        nf = [mkF(z)];
        c = fr(rng.pick([1, 1, 2, -1]));
      }
    } else if (level === 2) {
      const [a, b] = rng.distinctInts(2, -6, 6);
      df = [mkF(a), mkF(b)];
      c = fr(rng.pick([1, 1, 2, -1, 3]));
      if (rng.bool(0.45)) {
        hole = fr(rng.pick([a, b]));
        nf = [mkF(hole)];
        if (rng.bool(0.7)) nf.push(mkF(rng.intNZ(-6, 6, [a, b])));
      } else {
        const t = rng.next();
        if (t < 0.55) nf = [mkF(rng.intNZ(-6, 6, [a, b]))];
        else if (t < 0.85) nf = [mkF(rng.intNZ(-6, 6, [a, b])), mkF(rng.intNZ(-6, 6, [a, b]))];
      }
    } else {
      const [r1, r2] = rng.distinctInts(2, -5, 5, [0]);
      const useFrac = rng.bool(0.4);
      let third: F;
      if (useFrac) {
        const u = rng.pick([2, 3]);
        const s = rng.intNZ(-5, 5);
        if (gcd(Math.abs(s), u) !== 1 || Frac.of(s, u).equals(r1) || Frac.of(s, u).equals(r2)) continue;
        third = mkF(Frac.of(s, u), u);
      } else {
        const r3 = rng.intNZ(-5, 5, [r1, r2]);
        third = mkF(r3);
      }
      const double = rng.bool(0.3);
      df = double ? [mkF(r1), mkF(r1), mkF(r2)] : [mkF(r1), mkF(r2), third];
      c = fr(rng.pick([1, 2, -1, -2, 3]));
      const simple = double ? [r2] : [fr(r1), fr(r2), third.root];
      if (rng.bool(0.6)) {
        hole = rng.pick(simple.map((s) => fr(s)));
        nf = [mkF(hole, df.find((f) => f.root.equals(hole!))!.p.lead.toNumber())];
        if (rng.bool(0.5)) nf.push(mkF(rng.intNZ(-5, 5, [r1, r2])));
      } else {
        const z = rng.intNZ(-5, 5, [r1, r2]);
        if (useFrac && third.root.equals(z)) continue;
        nf = rng.bool() ? [mkF(z)] : [];
      }
    }
    const N = prod(nf.map((f) => f.p), c);
    const D = prod(df.map((f) => f.p));
    const nfR = hole ? without(nf, hole) : nf;
    const dfR = hole ? without(df, hole) : df;
    if (dfR.length === 0) continue;
    const NR = prod(nfR.map((f) => f.p), c);
    const DR = prod(dfR.map((f) => f.p));
    if (!coprime(NR, DR)) continue;
    if (hole && polyGcdDegree(N, D) !== 1) continue;
    break;
  }

  const N = prod(nf.map((f) => f.p), c);
  const D = prod(df.map((f) => f.p));
  const nfR = hole ? without(nf, hole) : nf;
  const dfR = hole ? without(df, hole) : df;
  const DR = prod(dfR.map((f) => f.p));
  const vas = distinctRoots(dfR);
  const shown = level === 1 ? factoredFracTex(c, nf.map((f) => f.p), df.map((f) => f.p)) : fracTex(N, D);
  const factoredFull = factoredFracTex(c, nf.map((f) => f.p), df.map((f) => f.p));
  const factoredRed = factoredFracTex(c, nfR.map((f) => f.p), dfR.map((f) => f.p));
  const vaTex = vas.map((v) => fmt.num(v)).join(r`,\ `);
  const dfRTex = factoredTex(dfR.map((f) => f.p));

  const steps = [
    step(
      level === 1
        ? r`Las asíntotas verticales salen del denominador. Aquí el numerador y el denominador ya están factorizados.`
        : r`Factoriza el numerador y el denominador: así se ven los factores que podrían cancelarse.`,
      r`f(x) = ${factoredFull}`,
    ),
  ];
  if (hole) {
    steps.push(
      step(
        r`El factor $${lin(hole).toLatex()}$ aparece arriba y abajo. Se cancela: en $x = ${fmt.num(hole)}$ no hay asíntota, sino un hueco.`,
        r`f(x) = ${factoredRed}\quad (x \neq ${fmt.num(hole)})`,
        { prompt: r`¿En qué valor de $x$ hay un hueco (factor que se cancela)?`, answer: ans.frac(hole) },
      ),
    );
  } else {
    steps.push(
      step(
        r`Revisa si algún factor se repite arriba y abajo. Ninguno se cancela, así que cada cero del denominador es una asíntota.`,
        undefined,
        { prompt: r`¿Se cancela algún factor del denominador con el numerador?`, answer: ans.trueFalse(false) },
      ),
    );
  }
  steps.push(
    step(
      hole
        ? r`Iguala a $0$ el denominador simplificado y resuelve: cada solución es una asíntota vertical.`
        : r`Iguala a $0$ el denominador y resuelve: cada solución es una asíntota vertical.`,
      r`${dfRTex} = 0 \;\Rightarrow\; x = ${vaTex}`,
    ),
  );
  const vaList = fmt.list(vas.map((v) => `$x = ${fmt.num(v)}$`));
  steps.push(
    step(
      hole
        ? r`Las asíntotas verticales son ${vas.length === 1 ? 'la recta' : 'las rectas'} ${vaList}; en $x = ${fmt.num(hole)}$ solo hay un hueco.`
        : r`Las asíntotas verticales son ${vas.length === 1 ? 'la recta' : 'las rectas'} ${vaList}.`,
    ),
  );

  return {
    variant: 'hallar',
    statement: r`Halla las asíntotas verticales de $f(x) = ${shown}$. Escribe los valores de $x$ de cada una.`,
    answer: ans.set(vas, { label: 'x' }),
    oracle: { kind: 'roots', lhs: DR.toExpr(), rhs: '0' },
    seconds: level === 1 ? 50 : 100,
    hints: [
      level === 1
        ? r`Una asíntota vertical aparece donde el denominador vale $0$ y el numerador no. Iguala a $0$ cada factor del denominador.`
        : r`Factoriza el numerador y el denominador. Una asíntota vertical aparece donde el denominador vale $0$ y el factor no se cancela con el numerador.`,
      r`Si un factor aparece arriba y abajo, se cancela: ese valor de $x$ da un hueco, no una asíntota.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: comportamiento a cada lado                                     */
/* -------------------------------------------------------------------------- */

interface Grp {
  root: number;
  mult: number;
  where: 'num' | 'den';
}

const pm = (s: number): string => (s > 0 ? '$+$' : '$-$');
const powSign = (s: number, m: number): number => (m % 2 === 0 ? 1 : s);
const infName = (s: number): 'inf' | '-inf' => (s > 0 ? 'inf' : '-inf');
const infTex = (s: number): string => (s > 0 ? r`+\infty` : r`-\infty`);

function comportamiento(rng: Rng, level: Level): Problem {
  let c = 1;
  let groups: Grp[] = [];
  let a = 0;
  for (let i = 0; i < 200; i++) {
    const [p1, p2] = rng.distinctInts(2, -6, 6);
    const z = rng.intNZ(-6, 6, [p1, p2]);
    groups = [];
    if (level === 1) {
      c = rng.pick([1, 2, 3, 4, -1, -2, -3]);
      groups = [{ root: p1, mult: 1, where: 'den' }];
      a = p1;
    } else if (level === 2) {
      c = rng.pick([1, 1, 2, -1, -2]);
      groups = [
        { root: z, mult: 1, where: 'num' },
        { root: p1, mult: 1, where: 'den' },
        { root: p2, mult: 1, where: 'den' },
      ];
      a = rng.pick([p1, p2]);
    } else {
      c = rng.pick([1, 2, -1, -2, 3]);
      const dbl = rng.bool();
      groups = [
        { root: p1, mult: dbl ? 2 : 1, where: 'den' },
        { root: p2, mult: dbl ? 1 : 2, where: 'den' },
      ];
      if (rng.bool(0.7)) groups.unshift({ root: z, mult: 1, where: 'num' });
      a = rng.pick([p1, p2]);
    }
    break;
  }

  const numF = groups.filter((g) => g.where === 'num');
  const denF = groups.filter((g) => g.where === 'den');
  const expand = (gs: Grp[]): Poly[] => gs.flatMap((g) => Array.from({ length: g.mult }, () => lin(g.root)));
  const nfP = expand(numF);
  const dfP = expand(denF);
  const N = prod(nfP, c);
  const D = prod(dfP);
  const shown = factoredFracTex(c, nfP, dfP);

  // Signo de cada factor justo a la izquierda y a la derecha de a.
  const rows: { label: string; left: number; right: number }[] = [];
  if (c !== 1) rows.push({ label: r`Constante $${c}$`, left: Math.sign(c), right: Math.sign(c) });
  for (const g of groups) {
    const base = lin(g.root).toLatex();
    const label = r`$(${base})${g.mult > 1 ? `^{${g.mult}}` : ''}$ (${g.where === 'num' ? 'numerador' : 'denominador'})`;
    if (g.root === a) rows.push({ label, left: powSign(-1, g.mult), right: 1 });
    else {
      const s = Math.sign(a - g.root);
      rows.push({ label, left: powSign(s, g.mult), right: powSign(s, g.mult) });
    }
  }
  const sLeft = rows.reduce((acc, row) => acc * row.left, 1);
  const sRight = rows.reduce((acc, row) => acc * row.right, 1);

  const aTex = fmt.num(a);
  const lt = r`\lim_{x \to ${aTex}^{-}} f(x)`;
  const rt = r`\lim_{x \to ${aTex}^{+}} f(x)`;
  const mAt = groups.find((g) => g.root === a)!.mult;

  return {
    variant: 'comportamiento',
    statement: r`La recta $x = ${aTex}$ es una asíntota vertical de $f(x) = ${shown}$. Describe cómo se comporta $f$ al acercarse a $${aTex}$ por cada lado. Escribe $\infty$ o $-\infty$ (en el teclado, «inf» o «-inf»).`,
    answer: ans.multi([
      [r`$${lt} =$`, ans.special(infName(sLeft))],
      [r`$${rt} =$`, ans.special(infName(sRight))],
    ]),
    answerLatex: r`${lt} = ${infTex(sLeft)};\quad ${rt} = ${infTex(sRight)}`,
    oracle: [
      { kind: 'limit', f: rfExpr(N, D), at: a, side: 'left', part: 0 },
      { kind: 'limit', f: rfExpr(N, D), at: a, side: 'right', part: 1 },
    ],
    seconds: level === 1 ? 60 : 110,
    hints: [
      r`Cerca de $x = ${aTex}$, el factor que se anula es muy pequeño; los demás se comportan casi como números fijos. Lo que importa es el signo de cada factor.`,
      mAt === 2
        ? r`El factor que se anula está elevado al cuadrado: ¿puede ser negativo? Compara con lo que pasaría si estuviera a la primera potencia.`
        : r`Prueba un valor un poco menor que $${aTex}$ y otro un poco mayor, y decide el signo de $f$ en cada uno.`,
    ],
    solution: [
      step(
        r`Cerca de $x = ${aTex}$ el denominador se acerca a $0$, así que $|f(x)|$ crece sin límite. Falta saber el signo, y para eso analiza el signo de cada factor un poco a la izquierda y un poco a la derecha de $${aTex}$.`,
        undefined,
        undefined,
        table({
          headers: ['Factor', r`$x$ apenas menor que $${aTex}$`, r`$x$ apenas mayor que $${aTex}$`],
          rows: [
            ...rows.map((row) => [row.label, pm(row.left), pm(row.right)]),
            [r`Signo de $f(x)$`, pm(sLeft), pm(sRight)],
          ],
          alt: 'Tabla con el signo de cada factor de la función y el signo de la función justo a la izquierda y justo a la derecha de la asíntota.',
        }),
      ),
      step(
        r`Por la izquierda, $f$ es ${sLeft > 0 ? 'positiva' : 'negativa'} y su valor absoluto crece sin límite: va hacia ${sLeft > 0 ? 'arriba' : 'abajo'}.`,
        r`${lt} = ${infTex(sLeft)}`,
        { prompt: r`¿A qué tiende $f(x)$ cuando $x \to ${aTex}^{-}$?`, answer: ans.special(infName(sLeft)) },
      ),
      step(
        mAt % 2 === 0
          ? r`Por la derecha, el factor que se anula está al cuadrado y sigue siendo positivo, así que el signo no cambia respecto a la izquierda.`
          : r`Por la derecha, el factor que se anula cambia de signo, y con él cambia el signo de $f$.`,
        r`${rt} = ${infTex(sRight)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: leer las asíntotas en una gráfica                              */
/* -------------------------------------------------------------------------- */

function desdeGrafica(rng: Rng, level: Level): Problem {
  let spec: RFSpec = { c: 1, zeros: [], poles: [1] };
  let hole: { h: number; y: Frac } | null = null;
  for (let i = 0; i < 300; i++) {
    hole = null;
    if (level === 1) {
      const p = rng.intNZ(-5, 5);
      spec = { c: rng.pick([1, 2, 3, -1, -2, -3]), zeros: rng.bool(0.5) ? [rng.intNZ(-5, 5, [p])] : [], poles: [p] };
    } else {
      const [p, q] = rng.distinctInts(2, -5, 5);
      const nz = rng.pick([0, 1, 1, 2]);
      const zs = rng.distinctInts(nz, -5, 5, [p, q]);
      spec = { c: rng.pick([1, 2, -1, -2]), zeros: zs, poles: [p, q] };
      if (level === 3) {
        const h = rng.intNZ(-5, 5, [p, q, ...zs]);
        const y = specEval(spec, h);
        if (!y || Math.abs(y.toNumber()) > 6 || y.d > 2) continue;
        hole = { h, y };
      }
    }
    break;
  }
  const poles = sortFr(spec.poles.map((p) => fr(p)));
  const fig = graph({
    x: [-8, 8],
    y: [-8, 8],
    fns: [{ expr: specExpr(spec), color: 'azul' }],
    points: hole ? [{ x: hole.h, y: hole.y.toNumber(), color: 'naranja', open: true }] : [],
    alt:
      `Gráfica azul de una función racional en un plano de menos ocho a ocho. ` +
      (spec.poles.length === 1 ? 'La curva se dispara hacia arriba o hacia abajo cerca de un valor de equis y tiene dos ramas.' : 'La curva se dispara hacia arriba o hacia abajo cerca de dos valores de equis y tiene tres ramas.') +
      (hole ? ' Un círculo naranja vacío marca un punto que falta en la curva.' : ''),
  });
  const vaText = fmt.list(poles.map((v) => `$x = ${fmt.num(v)}$`));

  return {
    variant: 'desde-grafica',
    statement: r`La gráfica muestra una función racional. Escribe los valores de $x$ donde tiene asíntotas verticales.${hole ? r` El círculo vacío marca un punto que no pertenece a la gráfica.` : ''}`,
    figure: fig,
    answer: ans.set(poles, { label: 'x' }),
    seconds: 50,
    hints: [
      r`Busca las rectas verticales a las que la curva se pega, subiendo o bajando sin límite, sin llegar a tocarlas.`,
      hole ? r`Un círculo vacío es un hueco: la curva sigue de largo y no se dispara, así que no es una asíntota.` : r`Lee en el eje $x$ el valor donde ocurre cada «salto» de la curva.`,
    ],
    solution: [
      step(r`Una asíntota vertical es una recta $x = a$ junto a la cual la curva sube o baja sin límite sin tocarla. Localiza esos lugares en la gráfica.`),
      step(
        r`Lee su posición en el eje $x$.`,
        r`x = ${poles.map((v) => fmt.num(v)).join(r`,\ `)}`,
        { prompt: r`¿En qué valores de $x$ se dispara la curva?`, answer: ans.set(poles, { label: 'x' }) },
      ),
      step(
        hole
          ? r`El círculo vacío en $x = ${hole.h}$ es un hueco: ahí falta un punto, pero la curva no se dispara. No cuenta. Las asíntotas son ${vaText}.`
          : r`Las asíntotas verticales son ${vaText}.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'funciones-racionales/asintotas-verticales',

  lesson: {
    intro: r`Una **asíntota vertical** es una recta $x = a$ a la que la gráfica de una función racional se pega sin tocarla: cuando $x$ se acerca a $a$, los valores de $f$ crecen sin límite hacia arriba o hacia abajo. Aparece en los ceros del denominador que no se cancelan con el numerador (si se cancelan, solo queda un hueco). Para saber hacia dónde se dispara la curva a cada lado basta mirar el signo de $f$ un poco antes y un poco después de $a$.`,

    visual: {
      text: r`En la gráfica de $f(x) = \dfrac{2(x + 1)}{\rojo{(x - 1)}\rojo{(x - 3)}}$ las rectas \rojo{punteadas rojas} son las asíntotas $x = \rojo{1}$ y $x = \rojo{3}$: son los valores que anulan el denominador. Las etiquetas \naranja{naranjas} dicen hacia dónde se dispara la curva a cada lado. Fíjate en que a la izquierda de $1$ sube y a la derecha baja: el factor $(x - 1)$ cambia de signo al pasar por $1$, y por eso cambia el signo de $f$.

La tabla de abajo muestra cómo se decide: se mira el signo de cada factor un poco antes y un poco después de $x = 1$.`,
      figures: [
        {
          figure: graph({
            x: [-3, 6],
            y: [-8, 8],
            fns: [{ expr: '2(x+1)/((x-1)(x-3))', color: 'azul' }],
            vlines: [
              { at: 1, color: 'rojo', dashed: true },
              { at: 3, color: 'rojo', dashed: true },
            ],
            points: [{ x: -1, y: 0, color: 'verde' }],
            labels: [
              { x: 0.2, y: 6.5, text: r`+\infty`, color: 'naranja' },
              { x: 1.48, y: -3.5, text: r`-\infty`, color: 'naranja' },
              { x: 2.52, y: -3.5, text: r`-\infty`, color: 'naranja' },
              { x: 4.3, y: 6.5, text: r`+\infty`, color: 'naranja' },
            ],
            alt: `Curva azul con dos rectas verticales punteadas rojas en x igual a uno y x igual a tres. A la izquierda de uno la curva sube; entre uno y tres hay una rama que baja hacia menos infinito por los dos extremos; a la derecha de tres sube.`,
          }),
          caption: r`Las \rojo{rectas punteadas} son las asíntotas. Las flechas \naranja{$\pm\infty$} indican si la curva sube o baja junto a cada una.`,
        },
        {
          figure: table({
            headers: ['Factor', r`$x$ apenas menor que $1$`, r`$x$ apenas mayor que $1$`],
            rows: [
              [r`$2(x + 1)$ (numerador)`, '$+$', '$+$'],
              [r`$(x - 1)$ (denominador)`, '$-$', '$+$'],
              [r`$(x - 3)$ (denominador)`, '$-$', '$-$'],
              [r`Signo de $f(x)$`, '$+$', '$-$'],
              ['Tendencia', r`$+\infty$`, r`$-\infty$`],
            ],
            alt: 'Tabla con el signo de cada factor de la función cerca de equis igual a uno: a la izquierda la función es positiva y tiende a más infinito; a la derecha es negativa y tiende a menos infinito.',
          }),
          caption: r`Un solo factor (el que se anula) cambia de signo; los demás conservan el suyo.`,
        },
      ],
    },

    auditory: {
      script:
        'Una asíntota vertical es como una pared invisible. La curva se acerca a esa pared cada vez más, pero nunca la toca, y mientras se acerca se dispara hacia arriba o hacia abajo sin parar. ' +
        '¿Dónde están las paredes? En los valores de equis que vuelven cero al denominador. Pero ojo: antes de decidir, factoriza y cancela. Si un factor aparece arriba y abajo, ahí no hay pared, solo un hueco. ' +
        'Ahora, ¿hacia dónde se dispara? Hay que mirar el signo. Acércate a la pared por la izquierda, con un valor apenas menor, y pregúntate si la fracción es positiva o negativa. Si es positiva, la curva sube; si es negativa, baja. ' +
        'Después haces lo mismo por la derecha. Y si el factor que se vuelve cero está elevado al cuadrado, el signo no cambia de un lado al otro: la curva se va hacia el mismo infinito por los dos lados.',
      mnemonic: 'Denominador en cero, factor que no se cancela: pared. Luego mira el signo a cada lado.',
      selfTalk: 'Explica cómo decides si la curva sube o baja a la derecha de una asíntota, y por qué un factor al cuadrado hace que sea igual por los dos lados.',
    },

    reading: {
      text: r`**Definición.** La recta $x = a$ es una **asíntota vertical** de $f$ si, al acercarse $x$ a $a$ por la izquierda o por la derecha (o por ambos lados), $f(x)$ tiende a $+\infty$ o a $-\infty$:
$$\lim_{x \to a^{-}} f(x) = \pm\infty \quad \text{o} \quad \lim_{x \to a^{+}} f(x) = \pm\infty.$$

Si $f = \dfrac{P}{Q}$ está **simplificada** (sin factores comunes), $x = a$ es asíntota vertical exactamente cuando $Q(a) = 0$.

**Procedimiento.**

1. Factoriza el numerador y el denominador.
2. Cancela los factores comunes: cada valor cancelado es un hueco, no una asíntota.
3. Iguala a $0$ el denominador simplificado y resuelve: cada solución real $a$ da una asíntota $x = a$.
4. Para el comportamiento a cada lado, analiza el signo de $f$ en un valor apenas menor y en uno apenas mayor que $a$. Positiva: $+\infty$. Negativa: $-\infty$.

**Notas.**

- Si el factor $(x - a)$ aparece con multiplicidad **impar**, $f$ cambia de signo en $a$ y la curva se va a infinitos opuestos a cada lado; con multiplicidad **par**, no cambia de signo y se va al mismo infinito por ambos lados.
- La gráfica nunca corta una asíntota vertical, porque $f$ no está definida en $a$.
- Un factor sin ceros reales, como $x^{2} + 1$, no produce asíntotas.`,
      terms: [
        { term: 'Asíntota vertical', def: r`Recta $x = a$ junto a la cual $f(x)$ crece sin límite en valor absoluto cuando $x \to a$.` },
        { term: 'Límite lateral', def: r`Comportamiento de $f$ cuando $x$ se acerca a $a$ solo por la izquierda ($a^{-}$) o solo por la derecha ($a^{+}$).` },
        { term: 'Multiplicidad', def: r`Número de veces que aparece un factor $(x - a)$; si es par, la función no cambia de signo en $a$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $a$ y $b$ en $f(x) = \frac{x - b}{x - a}$. 1) Fija $a = 2$ y $b = -1$. Antes de mirar la curva, predice si a la derecha de la asíntota sube o baja, y verifícalo con los lectores de $f(a + 0.1)$ y $f(a - 0.1)$. 2) Cambia $b$ a otros valores y observa si el comportamiento a cada lado cambia. 3) Pon $b$ igual a $a$: ¿qué pasa con los lectores y con la curva? ¿Sigue habiendo una asíntota?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -4, max: 4, step: 1, value: 2 },
          { name: 'b', label: 'b', min: -4, max: 4, step: 1, value: -1 },
        ],
        graph: graph({
          x: [-7, 7],
          y: [-7, 7],
          fns: [{ expr: '(x - b)/(x - a)', color: 'azul' }],
          alt: `Curva azul de una función racional con una asíntota vertical que se mueve con el deslizador a y un ajuste con el deslizador b.`,
        }),
        readouts: [
          { label: r`$f(a - 0.1)$ (apenas a la izquierda)`, expr: '(a - 0.1 - b)/(-0.1)', decimals: 1 },
          { label: r`$f(a + 0.1)$ (apenas a la derecha)`, expr: '(a + 0.1 - b)/(0.1)', decimals: 1 },
        ],
        prompt: r`Los lectores muestran $f$ muy cerca de $x = a$. Si son enormes y de signos opuestos, hay una asíntota; si no, algo se canceló.`,
      },
    },

    formulas: [
      r`x = a \text{ es asíntota vertical si } Q(a) = 0 \text{ y } P(a) \neq 0`,
      r`\lim_{x \to a^{\pm}} f(x) = +\infty \text{ o } -\infty`,
    ],

    mistakes: [
      {
        wrong: r`En $f(x) = \dfrac{(x - 1)(x + 2)}{(x - 1)(x - 3)}$ hay asíntotas en $x = 1$ y $x = 3$.`,
        right: r`Solo hay asíntota en $x = 3$; en $x = 1$ hay un hueco.`,
        why: r`El factor $(x - 1)$ se cancela. Antes de dar asíntotas, simplifica y usa solo los ceros del denominador que quedan.`,
      },
      {
        wrong: r`Para $f(x) = \dfrac{1}{x + 4}$ la asíntota vertical es $x = 4$.`,
        right: r`La asíntota vertical es $x = -4$.`,
        why: r`Hay que igualar el denominador a cero: $x + 4 = 0$ da $x = -4$. Un error de signo al despejar cambia la posición de la recta.`,
      },
      {
        wrong: r`Para $f(x) = \dfrac{1}{(x - 2)^{2}}$, $f \to -\infty$ por la izquierda y $f \to +\infty$ por la derecha.`,
        right: r`$f \to +\infty$ por ambos lados.`,
        why: r`Un cuadrado nunca es negativo, así que el signo no cambia al cruzar $x = 2$. Solo los factores de multiplicidad impar cambian el signo.`,
      },
    ],

    realWorld: r`Una asíntota vertical aparece cuando algo se divide entre una cantidad que se acerca a cero. Por ejemplo, el tiempo de un viaje $d/v$ crece sin límite cuando la rapidez $v$ se acerca a $0$, y la intensidad de un sonido o de una luz crece muy rápido al acercarte a la fuente.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'comportamiento':
        return comportamiento(rng, level);
      case 'desde-grafica':
        return desdeGrafica(rng, level);
      default:
        return hallar(rng, level);
    }
  },
});
