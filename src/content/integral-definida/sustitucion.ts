/**
 * Regla de sustitución para integrales indefinidas: ∫ f(g(x)) g'(x) dx = ∫ f(u) du.
 * (Sin logaritmos ni trigonométricas inversas: eso es el tema siguiente.)
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  Inn, fr, indefTex, integrand, mk, outerAnti, outerBase, piecesEx, piecesTex, substAnswer, type Inner, type Outer,
} from './_integral-definida-b';

const VARIANTS = ['lineal', 'potencia', 'funcion', 'elegir-u'] as const;
type Variant = (typeof VARIANTS)[number];

const powO = (n: number | Frac): Outer => ({ kind: 'pow', n: n instanceof Frac ? n : fr(n) });

interface Case {
  inner: Inner;
  outer: Outer;
  A: number;
}

/** Dominio de muestreo cuando g, f(g) o la respuesta no están definidas en todo ℝ. */
function domainFor(inner: Inner, o: Outer): [number, number] | undefined {
  if (inner.id === 'sqrtx' || inner.id === 'lnx') return inner.domain;
  // x³ y x⁴ dentro de seno, coseno o exponencial oscilan o crecen demasiado lejos del origen.
  if ((inner.id === 'cu' || inner.id === 'qu') && o.kind !== 'pow') return [-1.8, 1.8];
  if (o.kind === 'sec2') return [0.2, 1.0];
  if (o.kind === 'pow' && (!o.n.isInt() || o.n.sign() < 0)) {
    if (inner.id === 'lin') return inner.domain;
    if (inner.id === 'cosx') return [0.2, 1.3];
    if (inner.id === 'sinx') return [0.3, 2.8];
  }
  return undefined;
}

/** Coeficiente A del integrando: la mitad de las veces múltiplo de g' para que k sea entero. */
function pickA(rng: Rng, inner: Inner, pool: number[]): number {
  const lam = inner.lambda;
  if (lam.isInt() && Math.abs(lam.n) > 1 && rng.bool(0.5)) return Math.abs(lam.n) * rng.int(1, 3);
  return rng.pick(pool);
}

/* -------------------------------------------------------------------------- */
/*  Elección de los casos                                                      */
/* -------------------------------------------------------------------------- */

function caseLineal(rng: Rng, level: Level): Case {
  const a = rng.pick(level === 1 ? [2, 3, 4, 5] : [-5, -4, -3, -2, 2, 3, 4, 5, 6]);
  const b = level === 1 ? rng.int(1, 6) : rng.intNZ(-7, 7);
  const inner = Inn.lin(a, b);
  const pools: Outer[] =
    level === 1
      ? [powO(2), powO(3), powO(4), powO(5)]
      : level === 2
        ? [powO(2), powO(3), powO(4), powO(5), { kind: 'sin' }, { kind: 'cos' }, { kind: 'exp' }]
        : [powO(3), powO(4), powO(fr(1, 2)), powO(fr(3, 2)), powO(-2), powO(-3), { kind: 'sin' }, { kind: 'cos' }, { kind: 'exp' }];
  const outer = rng.pick(pools);
  const A = level === 1 ? (rng.bool(0.7) ? 1 : Math.abs(a)) : pickA(rng, inner, [1, 2, 3, 4, 5]);
  return { inner, outer, A: A * (level === 3 && rng.bool(0.3) ? -1 : 1) };
}

function casePotencia(rng: Rng, level: Level): Case {
  let inner: Inner;
  let outer: Outer;
  if (level === 1) {
    inner = rng.bool() ? Inn.sq(rng.intNZ(-5, 5)) : Inn.cu(rng.intNZ(-5, 5));
    outer = powO(rng.pick([2, 3, 4]));
  } else if (level === 2) {
    const kind = rng.pick(['sq', 'sq-sqrt', 'cu', 'negsq', 'expx', 'sinx', 'cosx']);
    switch (kind) {
      case 'sq':
        inner = Inn.sq(rng.intNZ(-5, 5));
        outer = powO(rng.pick([2, 3, 4, 5]));
        break;
      case 'sq-sqrt':
        inner = Inn.sq(rng.int(1, 6));
        outer = powO(fr(1, 2));
        break;
      case 'cu':
        inner = Inn.cu(rng.intNZ(-4, 4));
        outer = powO(rng.pick([2, 3, 4]));
        break;
      case 'negsq':
        inner = Inn.negsq(rng.int(1, 6));
        outer = powO(rng.pick([2, 3, 4]));
        break;
      case 'expx':
        inner = Inn.expx(rng.intNZ(-3, 3));
        outer = powO(rng.pick([2, 3, 4]));
        break;
      case 'sinx':
        inner = Inn.sinx();
        outer = powO(rng.pick([2, 3, 4, 5]));
        break;
      default:
        inner = Inn.cosx();
        outer = powO(rng.pick([2, 3, 4, 5]));
    }
  } else {
    const kind = rng.pick(['sqrt', 'neg', 'qu', 'lnx', 'cos-neg', 'sin-neg', 'exp-frac', 'negsq', 'cu-neg']);
    switch (kind) {
      case 'sqrt':
        inner = Inn.sq(rng.int(1, 8));
        outer = powO(rng.pick([fr(1, 2), fr(3, 2)]));
        break;
      case 'neg':
        inner = Inn.sq(rng.int(1, 6));
        outer = powO(rng.pick([-2, -3]));
        break;
      case 'qu':
        inner = Inn.qu(rng.intNZ(-4, 4));
        outer = powO(rng.pick([2, 3, 4]));
        break;
      case 'lnx':
        inner = Inn.lnx();
        outer = powO(rng.pick([2, 3, 4]));
        break;
      case 'cos-neg':
        inner = Inn.cosx();
        outer = powO(-2);
        break;
      case 'sin-neg':
        inner = Inn.sinx();
        outer = powO(-2);
        break;
      case 'exp-frac':
        inner = Inn.expx(rng.int(1, 4));
        outer = powO(rng.pick([fr(1, 2), -2]));
        break;
      case 'negsq':
        inner = Inn.negsq(rng.int(1, 5));
        outer = powO(rng.pick([3, 4, 5]));
        break;
      default:
        inner = Inn.cu(rng.int(1, 5));
        outer = powO(rng.pick([fr(1, 2), -2]));
        // x³ + c es positiva solo para x > 0: se muestrea en x > 0 abajo.
        inner = { ...inner, domain: [0.3, 4], positive: true };
    }
  }
  return { inner, outer, A: pickA(rng, inner, level === 1 ? [1, 2, 3] : [1, 2, 3, 4, 5]) * (level === 3 && rng.bool(0.3) ? -1 : 1) };
}

function caseFuncion(rng: Rng, level: Level): Case {
  let inner: Inner;
  let outer: Outer;
  const trigExp: Outer[] = [{ kind: 'sin' }, { kind: 'cos' }, { kind: 'exp' }];
  if (level === 1) {
    inner = rng.bool() ? Inn.sq(0) : Inn.cu(0);
    outer = rng.pick(trigExp);
  } else if (level === 2) {
    inner = rng.pick([Inn.sq(0), Inn.cu(0), Inn.negsq(rng.int(1, 4)), Inn.qu(0), Inn.sq(rng.intNZ(-3, 3))]);
    outer = rng.pick(trigExp);
  } else {
    const kind = rng.pick(['sqrtx', 'sec2', 'exp-trig', 'exp-exp', 'sq-shift']);
    switch (kind) {
      case 'sqrtx':
        inner = Inn.sqrtx();
        outer = rng.pick(trigExp);
        break;
      case 'sec2':
        inner = rng.bool() ? Inn.sq(0) : Inn.cu(0);
        outer = { kind: 'sec2' };
        break;
      case 'exp-trig':
        inner = rng.bool() ? Inn.sinx() : Inn.cosx();
        outer = { kind: 'exp' };
        break;
      case 'exp-exp':
        inner = Inn.expx(0);
        outer = rng.pick<Outer>([{ kind: 'exp' }, { kind: 'sin' }, { kind: 'cos' }]);
        break;
      default:
        inner = rng.pick([Inn.sq(rng.intNZ(-4, 4)), Inn.cu(rng.intNZ(-4, 4))]);
        outer = rng.pick(trigExp);
    }
  }
  return { inner, outer, A: pickA(rng, inner, level === 1 ? [1, 2, 3] : [1, 2, 3, 4, 5]) * (level === 3 && rng.bool(0.3) ? -1 : 1) };
}

/* -------------------------------------------------------------------------- */
/*  Ejercicio de cálculo                                                       */
/* -------------------------------------------------------------------------- */

const U = { tex: 'u', ex: 'u' };

/** f(u) completo como integrando (con fracción si lleva denominador). */
function fOfU(o: Outer): string {
  const b = outerBase(o, { ...U }, 'u', 'u');
  return b.den !== undefined ? r`\frac{1}{${b.den}}` : b.tex;
}

const LEADS = [
  (I: string) => r`Calcula $${I}$ con el cambio de variable adecuado. Escribe la respuesta con $+ C$.`,
  (I: string) => r`Halla $${I}$. No olvides la constante de integración.`,
  (I: string) => r`Resuelve por sustitución: $${I}$.`,
];

function solveCase(rng: Rng, c: Case, variant: Variant, level: Level): Problem {
  const { inner, outer, A } = c;
  const f = integrand(inner, outer, A);
  const I = indefTex(f.tex);
  const { k, piece } = substAnswer(inner, outer, A);
  const expr = piecesEx([piece]);
  const dom = domainFor(inner, outer);
  const domOpt = dom ? { domain: { x: dom } } : {};
  const gTex = inner.tex;
  const lam = inner.lambda;
  const invLam = Frac.ONE.div(lam);
  const dxLhs = inner.hNum || inner.hDen ? (inner.hDen ? r`\frac{\dd x}{${inner.hDen}}` : r`${inner.hNum}\,\dd x`) : r`\dd x`;
  const duRhs = fmt.coef(invLam, r`\dd u`);
  const fu = fOfU(outer);
  const aU = outerAnti(outer, { ...U }, 'u', 'u');
  const inU = mk(k.mul(aU.c), aU.base);
  const reasonPow = outer.kind === 'pow' ? r`lo que está dentro de la potencia` : r`el argumento de la función`;

  const solution = [
    step(
      r`Elige $u$ como la función «de adentro» (${reasonPow}), de modo que su derivada aparezca en el integrando, salvo una constante.`,
      r`u = ${gTex}`,
    ),
    step(
      r`Deriva $u$ respecto de $x$ y escribe el diferencial.`,
      r`\dd u = ${inner.dTex}\,\dd x`,
      { prompt: r`¿Cuánto vale $\dfrac{\dd u}{\dd x}$?`, answer: inner.id === 'lin' ? ans.num(lam.toNumber()) : ans.expr(inner.dEx, { domain: dom ? { x: dom } : undefined }) },
    ),
    step(
      r`Despeja lo que acompaña a $\dd x$ para que quede en términos de $u$, y reescribe la integral completa solo con $u$ (ya no debe quedar ninguna $x$).`,
      r`${dxLhs} = ${duRhs} \quad\Longrightarrow\quad ${I} = ${fmt.coef(k, r`\int ${fu}\,\dd u`)}`,
      { prompt: r`¿Qué número multiplica a la integral en $u$?`, answer: ans.frac(k, 1) },
    ),
    step(r`Integra respecto de $u$ con la tabla.`, r`${piecesTex([inU])} + C`),
    step(r`Regresa a $x$ sustituyendo $u = ${gTex}$. La respuesta debe quedar en la variable original.`, r`${piecesTex([piece])} + C`),
  ];

  const traps: { answer: string; message: string }[] = [];
  const aNum = fr(A);
  if (!aNum.equals(k)) {
    const bad = mk(aNum.mul(aU.c), outerAnti(outer, inner).base);
    traps.push({
      answer: `${piecesEx([bad])} + C`,
      message: r`Te falta ajustar por la derivada de $u$: al sustituir, $\dd u = ${inner.dTex}\,\dd x$, y eso cambia el coeficiente de la respuesta. Comprueba derivando tu resultado: debe dar exactamente el integrando.`,
    });
  }

  return {
    variant,
    statement: rng.pick(LEADS)(I),
    answer: ans.antiderivative(expr, domOpt),
    oracle: { kind: 'antiderivative', f: f.ex },
    seconds: level === 1 ? 80 : level === 2 ? 120 : 170,
    hints: [
      inner.id === 'lin'
        ? r`Prueba con $u = ${gTex}$: es la parte «de adentro». Como $\dd u = ${inner.dTex}\,\dd x$, tendrás que dividir entre $${inner.dTex}$.`
        : r`Busca una función cuya derivada (salvo una constante) también aparezca multiplicando: prueba $u = ${gTex}$, cuyo diferencial es $\dd u = ${inner.dTex}\,\dd x$.`,
      r`Después de sustituir no debe quedar ninguna $x$. Integra en $u$, regresa a $x$ y comprueba derivando la respuesta con la regla de la cadena.`,
    ],
    solution,
    traps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: elegir u                                                       */
/* -------------------------------------------------------------------------- */

function elegirU(rng: Rng, level: Level): Problem {
  const lins = Inn.lin(rng.pick([2, 3, 4, -2, -3, 5]), rng.intNZ(-6, 6));
  const pool: Case[] = [
    { inner: lins, outer: powO(rng.pick([3, 4, 5])), A: 1 },
    { inner: Inn.sq(rng.int(1, 5)), outer: powO(rng.pick([2, 3, 4])), A: rng.pick([1, 2, 4]) },
    { inner: Inn.cu(rng.int(1, 5)), outer: powO(rng.pick([2, 3])), A: rng.pick([1, 3, 6]) },
    { inner: Inn.sq(0), outer: rng.pick<Outer>([{ kind: 'cos' }, { kind: 'sin' }, { kind: 'exp' }]), A: rng.pick([1, 2, 4]) },
    { inner: Inn.cu(0), outer: rng.pick<Outer>([{ kind: 'cos' }, { kind: 'sin' }, { kind: 'exp' }]), A: rng.pick([1, 3, 6]) },
    { inner: Inn.sinx(), outer: powO(rng.pick([2, 3, 4])), A: rng.pick([1, 2, 3]) },
    { inner: Inn.cosx(), outer: powO(rng.pick([2, 3, 4])), A: rng.pick([1, 2, 3]) },
    { inner: Inn.lnx(), outer: powO(rng.pick([2, 3])), A: rng.pick([1, 2, 3]) },
    { inner: Inn.negsq(rng.int(1, 5)), outer: powO(rng.pick([2, 3, 4])), A: rng.pick([1, 2, 4]) },
  ];
  const sel = level === 1 ? pool.slice(0, 5) : pool;
  const c = rng.pick(sel);
  const { inner, outer, A } = c;
  const f = integrand(inner, outer, A);
  const fg = outerBase(outer, inner);
  // Con exponencial, u = e^{g(x)} también resolvería la integral (du = g' e^{g} dx), así que no sirve de distractor.
  const fgTex = outer.kind === 'exp' ? r`e^{x}` : fg.den !== undefined ? r`\frac{1}{${fg.den}}` : fg.tex;
  // En lineales, u = ax también funcionaría; se usa la derivada (constante) para que el distractor sea claramente erróneo.
  const wrongDeriv = inner.id === 'lin' ? `${inner.lambda.n}` : inner.dTex;
  const options = [r`$u = ${inner.tex}$`, r`$u = x$`, r`$u = ${fgTex}$`, r`$u = ${wrongDeriv}$`];
  const explain = r`Con $u = ${inner.tex}$ se tiene $\dd u = ${inner.dTex}\,\dd x$ ${inner.id === 'lin' ? 'y solo hay que dividir entre una constante' : 'y esa derivada (salvo una constante) ya está multiplicando en el integrando'}, así que todo el integrando queda en términos de $u$.`;
  return {
    variant: 'elegir-u',
    statement: r`Quieres calcular $${indefTex(f.tex)}$ con la regla de sustitución. ¿Qué elección de $u$ es la adecuada?`,
    answer: ans.choice(options, 0),
    seconds: 45,
    hints: [r`Busca una función «de adentro» cuya derivada, salvo una constante, también aparezca en el integrando.`],
    solution: [
      step(r`La mejor elección de $u$ es la función de adentro cuya derivada aparece multiplicando (salvo constantes).`, r`u = ${inner.tex}`),
      step(explain, r`\dd u = ${inner.dTex}\,\dd x`),
      step(r`Las otras elecciones no sirven: $u = x$ no simplifica nada, $u = ${fgTex}$ deja un factor que no se puede expresar con $u$ y $u = ${wrongDeriv}$ confunde $u$ con su derivada.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Lección y tema                                                             */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'integral-definida/sustitucion',

  lesson: {
    intro: r`La **regla de sustitución** es la regla de la cadena al revés. Cuando el integrando es una función compuesta multiplicada (salvo una constante) por la derivada de su parte interior, el cambio de variable $u = g(x)$ la convierte en una integral sencilla: $\int f(g(x))\,g'(x)\,\dd x = \int f(u)\,\dd u$. Se integra en $u$ y se regresa a $x$.`,

    visual: {
      text: r`La curva \azul{azul} es $f(x) = 2x\cos\left(x^{2}\right)$, lo que integras; la curva \naranja{naranja} es $F(x) = \sen\left(x^{2}\right)$. Donde la naranja sube más rápido, la azul vale más: la pendiente de $F$ es $f$. Derivar $\sen(x^{2})$ con la regla de la cadena da exactamente $\cos(x^{2}) \cdot 2x$, y la sustitución recorre ese camino al revés.

En la tabla de abajo se ve el método con ese ejemplo: \rojo{$u = x^{2}$} es lo de adentro y su diferencial \rojo{$\dd u = 2x\,\dd x$} es justo el factor que acompaña al coseno.

$$\int 2x\cos\left(\rojo{x^{2}}\right)\dd x = \int \cos \rojo{u}\,\dd \rojo{u} = \sen \rojo{u} + C = \sen\left(\rojo{x^{2}}\right) + C$$`,
      figures: [
        {
          figure: graph({
            x: [-2, 2],
            y: [-4, 4],
            fns: [
              { expr: '2x*cos(x^2)', color: 'azul', label: r`f(x)` },
              { expr: 'sin(x^2)', color: 'naranja', label: r`F(x)` },
            ],
            alt: `Dos curvas: la azul, 2x por coseno de x al cuadrado, y la naranja, seno de x al cuadrado. La naranja sube donde la azul es positiva y baja donde es negativa.`,
          }),
          caption: r`La curva \naranja{$F(x) = \sen(x^{2})$} tiene como pendiente la curva \azul{$f(x) = 2x\cos(x^{2})$}.`,
        },
        {
          figure: table({
            headers: [r`Paso`, r`Qué haces`, r`En $\int 2x\cos(x^{2})\,\dd x$`],
            rows: [
              ['1', r`Elige $u$ (lo de adentro)`, r`$u = x^{2}$`],
              ['2', r`Calcula $\dd u$`, r`$\dd u = 2x\,\dd x$`],
              ['3', r`Reescribe solo con $u$`, r`$\int \cos u\,\dd u$`],
              ['4', r`Integra en $u$`, r`$\sen u + C$`],
              ['5', r`Regresa a $x$`, r`$\sen\left(x^{2}\right) + C$`],
            ],
            alt: `Tabla de cinco pasos de la sustitución aplicada a la integral de dos equis por coseno de equis al cuadrado.`,
          }),
          caption: r`Los cinco pasos, siempre en este orden.`,
        },
      ],
    },

    auditory: {
      script:
        'La regla de sustitución es la regla de la cadena, pero al revés. Cuando derivas una función compuesta, multiplicas por la derivada de lo de adentro. Al integrar, tienes que deshacer ese paso. ' +
        'Primero buscas lo de adentro y lo llamas u. Por ejemplo, en la integral de dos equis por coseno de equis al cuadrado, u es equis al cuadrado. ' +
        'Segundo, calculas la derivada de u y la escribes como diferencial: du es dos equis por de equis. ' +
        'Tercero, reescribes toda la integral usando solamente u: queda la integral de coseno de u, du. Ya no debe sobrar ninguna equis. ' +
        'Cuarto, integras: el resultado es seno de u, más ce. ' +
        'Quinto, y no lo olvides, regresas a equis: seno de equis al cuadrado, más ce. ' +
        'Si te falta solo un número, como un dos o un tres, lo puedes compensar dividiendo. Pero si te falta una equis, esa sustitución no funciona. ' +
        'Siempre puedes comprobar derivando tu respuesta.',
      mnemonic: 'Elige u, deriva du, cambia todo a u, integra y regresa a equis.',
      selfTalk: 'Explica con tus palabras por qué la sustitución es la regla de la cadena al revés y cómo reconoces qué parte del integrando debe ser u.',
    },

    reading: {
      text: r`**Teorema (regla de sustitución).** Si $u = g(x)$ es derivable y su imagen es un intervalo donde $f$ es continua, entonces

$$\int f\big(g(x)\big)\,g'(x)\,\dd x = \int f(u)\,\dd u, \qquad u = g(x).$$

**Procedimiento.**

1. Elige $u = g(x)$: normalmente la función «de adentro» (la base de una potencia, el argumento de una función trigonométrica o exponencial, el radicando).
2. Calcula $\dd u = g'(x)\,\dd x$.
3. Reescribe la integral **solo** en términos de $u$. Si falta un factor **constante**, compénsalo: $\dd x = \frac{\dd u}{g'(x)}$ o multiplica y divide por esa constante.
4. Integra respecto de $u$.
5. Regresa a $x$ sustituyendo $u = g(x)$.

**Casos frecuentes.**

- Interior lineal: $\int f(ax + b)\,\dd x = \frac{1}{a}F(ax + b) + C$, donde $F' = f$ y $a \neq 0$.
- Potencias: $\int g'(x)\,\big[g(x)\big]^{n}\,\dd x = \frac{\big[g(x)\big]^{n+1}}{n+1} + C$ para $n \neq -1$.

**Notas.** Solo se pueden compensar **constantes**: un factor con $x$ no se puede sacar de la integral. Si después de sustituir queda alguna $x$, la elección de $u$ no sirve. Verifica siempre derivando el resultado.`,
      terms: [
        { term: 'Sustitución', def: r`Cambio de variable $u = g(x)$ que transforma la integral en otra más sencilla.` },
        { term: 'Diferencial', def: r`$\dd u = g'(x)\,\dd x$: relaciona el cambio de $u$ con el cambio de $x$.` },
        { term: 'Función interior', def: r`La parte $g(x)$ de una composición $f(g(x))$ que se elige como $u$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $a$ para ver $f(x) = \cos(ax)$ (azul) y su antiderivada $F(x) = \frac{\sen(ax)}{a}$ (naranja). **Antes de mover,** predice: si $a = 2$, ¿qué tan alta será la curva naranja? Luego: 1) pon $a = 2$ y mide la altura máxima de $F$; 2) repite con $a = 0.5$ y con $a = 3$; 3) escribe una regla para la altura en función de $a$ y compárala con el factor $\frac{1}{a}$ que aparece al sustituir $u = ax$ (porque $\dd u = a\,\dd x$). ¿Qué pasaría sin ese factor?`,
      explore: {
        params: [{ name: 'a', label: 'a', min: 0.5, max: 3, step: 0.5, value: 2 }],
        graph: graph({
          x: [-4, 4],
          y: [-2.5, 2.5],
          fns: [
            { expr: 'cos(a*x)', color: 'azul', label: r`f(x)=\cos(ax)` },
            { expr: 'sin(a*x)/a', color: 'naranja', label: r`F(x)=\frac{\sen(ax)}{a}` },
          ],
          alt: `Una curva azul, coseno de a por x, y una curva naranja, seno de a por x entre a. La amplitud de la naranja es uno entre a.`,
        }),
        readouts: [
          { label: r`Altura máxima de $F$ ($= \frac{1}{a}$)`, expr: '1/a', decimals: 2 },
          { label: r`Pendiente de $F$ en $x = 0$ ($= f(0)$)`, expr: 'cos(0)', decimals: 0 },
        ],
        prompt: r`La curva \naranja{naranja} es la antiderivada de la \azul{azul}: su altura máxima es $\frac{1}{a}$, el factor que aparece al sustituir.`,
      },
    },

    formulas: [
      r`\int f\big(g(x)\big)\,g'(x)\,\dd x = \int f(u)\,\dd u, \quad u = g(x)`,
      r`\int f(ax + b)\,\dd x = \frac{1}{a}F(ax + b) + C`,
      r`\int u^{n}\,\dd u = \frac{u^{n+1}}{n+1} + C \quad (n \neq -1)`,
    ],

    mistakes: [
      {
        wrong: r`$\int (3x + 1)^{5}\,\dd x = \frac{(3x + 1)^{6}}{6} + C$`,
        right: r`$\int (3x + 1)^{5}\,\dd x = \frac{(3x + 1)^{6}}{18} + C$`,
        why: r`Falta el factor de $\dd u = 3\,\dd x$: $\dd x = \frac{1}{3}\dd u$. Deriva tu respuesta: la regla de la cadena multiplica por $3$, así que hay que compensarlo dividiendo entre $3$.`,
      },
      {
        wrong: r`$\int 2x\,e^{x^{2}}\,\dd x = e^{u} + C$`,
        right: r`$\int 2x\,e^{x^{2}}\,\dd x = e^{x^{2}} + C$`,
        why: r`La respuesta debe estar en la variable original del ejercicio. Después de integrar en $u$, sustituye de nuevo $u = x^{2}$.`,
      },
      {
        wrong: r`$\int \cos\left(x^{2}\right)\dd x = \frac{\sen\left(x^{2}\right)}{2x} + C$`,
        right: r`Con $u = x^{2}$ no se puede: falta el factor $x$ en el integrando. En cambio, $\int x\cos\left(x^{2}\right)\dd x = \frac{1}{2}\sen\left(x^{2}\right) + C$.`,
        why: r`Solo se pueden compensar factores **constantes**. Si dejas una $x$ fuera de la integral, la respuesta es incorrecta: derívala y verás que no regresa al integrando.`,
      },
    ],

    realWorld: r`Cada vez que un modelo usa una función dentro de otra, como $e^{-0.3t}$ en la concentración de un medicamento o $\sen(\omega t)$ en una señal de audio, la sustitución es lo que permite integrarla.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'potencia':
        return solveCase(rng, casePotencia(rng, level), v, level);
      case 'funcion':
        return solveCase(rng, caseFuncion(rng, level), v, level);
      case 'elegir-u':
        return elegirU(rng, level);
      default:
        return solveCase(rng, caseLineal(rng, level), 'lineal', level);
    }
  },
});
