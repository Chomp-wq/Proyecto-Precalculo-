/**
 * Teorema fundamental del cálculo, parte 1: derivar funciones definidas mediante integrales,
 * g(x) = ∫_a^{u(x)} f(t) dt, con límite variable simple, límite inferior variable y regla de la cadena.
 *
 * Los oráculos usan una antiderivada elemental del integrando (el estudiante NO la necesita:
 * solo sirve para comprobar numéricamente su respuesta). Cuando el integrando no tiene
 * antiderivada elemental no hay oráculo.
 */
import { defineTopic, r, ans, step, graph } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';

const VARIANTS = ['limite-superior', 'cadena', 'dos-limites', 'en-punto', 'sin-antiderivada'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Catálogo de integrandos y de límites                                       */
/* -------------------------------------------------------------------------- */

/** Integrando dentro de una integral: `(t^2 + 3)` si es suma, tal cual si no. */
const integrandTex = (f: { tex: (a: string) => string; sum?: boolean }): string => (f.sum ? String.raw`\left(${f.tex('t')}\right)` : f.tex('t'));

/** Argumento entre paréntesis para potencias en LaTeX (sin paréntesis si es solo x). */
const par = (a: string): string => (a === 'x' || a === 't' || /^\d+$/.test(a) ? a : String.raw`\left(${a}\right)`);

interface Integrand {
  /** `f(arg)` en LaTeX. */
  tex: (a: string) => string;
  /** `f(arg)` para el motor (arg ya es una expresión del motor). */
  ex: (a: string) => string;
  /** El integrando es una suma o resta: va entre paréntesis dentro de la integral. */
  sum?: boolean;
  /** Antiderivada elemental para el oráculo; ausente si no existe. */
  F?: (a: string) => string;
  /** Oscila o crece muy rápido: evita límites de grado 3 (la derivada numérica del oráculo se vuelve inexacta). */
  steep?: boolean;
  /** Solo definida para t > 0: el enunciado debe pedir x > 0. */
  positive?: boolean;
}

/** `allowInv`: 1/t solo es válido con límites positivos (solo en el límite simple x > 0). */
function elementary(rng: Rng, allowInv = false): Integrand {
  const c = rng.int(1, 5);
  const inv: Integrand = { tex: (a) => String.raw`\frac{1}{${a}}`, ex: (a) => `1/(${a})`, F: (a) => `ln(abs(${a}))`, positive: true };
  const pool: Integrand[] = [
    { tex: (a) => String.raw`${par(a)}^{2} + ${c}`, sum: true, ex: (a) => `(${a})^2 + ${c}`, F: (a) => `(${a})^3/3 + ${c}*(${a})` },
    { tex: (a) => String.raw`${par(a)}^{3} - ${c}`, sum: true, ex: (a) => `(${a})^3 - ${c}`, F: (a) => `(${a})^4/4 - ${c}*(${a})` },
    { tex: (a) => String.raw`\sen(${a})`, ex: (a) => `sin(${a})`, F: (a) => `-cos(${a})`, steep: true },
    { tex: (a) => String.raw`\cos(${a})`, ex: (a) => `cos(${a})`, F: (a) => `sin(${a})`, steep: true },
    { tex: (a) => String.raw`e^{${a}}`, ex: (a) => `e^(${a})`, F: (a) => `e^(${a})`, steep: true },
  ];
  return rng.pick(allowInv ? [...pool, inv] : pool);
}

function nonElementary(rng: Rng): Integrand {
  return rng.pick<Integrand>([
    { tex: (a) => String.raw`\sen\left(${par(a)}^{2}\right)`, ex: (a) => `sin((${a})^2)` },
    { tex: (a) => String.raw`e^{${par(a)}^{2}}`, ex: (a) => `e^((${a})^2)` },
    { tex: (a) => String.raw`\sqrt{1 + ${par(a)}^{4}}`, ex: (a) => `sqrt(1 + (${a})^4)` },
    { tex: (a) => String.raw`\frac{1}{1 + ${par(a)}^{4}}`, ex: (a) => `1/(1 + (${a})^4)` },
    { tex: (a) => String.raw`\cos\left(${par(a)}^{3}\right)`, ex: (a) => `cos((${a})^3)` },
  ]);
}

interface Limit {
  tex: string;
  ex: string;
  /** Derivada. */
  dTex: string;
  dEx: string;
}

const X: Limit = { tex: 'x', ex: 'x', dTex: '1', dEx: '1' };
const pickLimit = (rng: Rng, f: Integrand, pool: Limit[] = LIMITS): Limit => rng.pick(f.steep ? pool.filter((l) => !l.tex.includes('^{3}')) : pool);

const LIMITS: Limit[] = [
  { tex: 'x^{2}', ex: 'x^2', dTex: '2x', dEx: '2x' },
  { tex: '3x', ex: '3x', dTex: '3', dEx: '3' },
  { tex: 'x^{3}', ex: 'x^3', dTex: '3x^{2}', dEx: '3x^2' },
  { tex: '2x + 1', ex: '2x + 1', dTex: '2', dEx: '2' },
  { tex: 'x^{2} + 1', ex: 'x^2 + 1', dTex: '2x', dEx: '2x' },
];

/** Evalúa un integrando elemental con un límite en el motor: f(u)·u'. */
const chainEx = (f: Integrand, u: Limit): string => (u.dEx === '1' ? f.ex(u.ex) : `(${u.dEx})*(${f.ex(u.ex)})`);
const chainTex = (f: Integrand, u: Limit): string => (u.dTex === '1' ? f.tex(u.tex) : String.raw`\left(${f.tex(u.tex)}\right) \cdot ${u.dTex}`);

/** `-f(u(x))·u'(x)` con paréntesis suficientes. */
const signedTex = (f: Integrand, u: Limit): string => (u.dTex === '1' ? String.raw`-\left(${f.tex(u.tex)}\right)` : `-${chainTex(f, u)}`);

/** Constante inferior: positiva para que `1/t` esté definida. */
const lowerConst = (rng: Rng): number => rng.int(2, 5);

/* -------------------------------------------------------------------------- */
/*  Variante 1: límite superior variable (y límite inferior variable)         */
/* -------------------------------------------------------------------------- */

function limiteSuperior(rng: Rng, level: Level): Problem {
  const f = elementary(rng, true);
  const a = lowerConst(rng);
  const lowerVar = level >= 2 && rng.bool();
  const g = lowerVar
    ? String.raw`g(x) = \int_{x}^{${a}} ${integrandTex(f)}\,dt`
    : String.raw`g(x) = \int_{${a}}^{x} ${integrandTex(f)}\,dt`;
  const correct = lowerVar ? `-(${f.ex('x')})` : f.ex('x');
  const oracleF = f.F!;
  const Gexpr = lowerVar ? `(${oracleF(String(a))}) - (${oracleF('x')})` : `(${oracleF('x')}) - (${oracleF(String(a))})`;

  return {
    variant: 'limite-superior',
    statement: r`Sea $${g}$${f.positive ? r` (con $x > 0$)` : ''}. Calcula $g'(x)$.`,
    answer: ans.expr(correct),
    oracle: { kind: 'derivative', f: Gexpr },
    seconds: level === 1 ? 40 : 60,
    hints: [
      r`No integres: el teorema fundamental dice que $\dfrac{d}{dx}\int_a^x f(t)\,dt = f(x)$.`,
      lowerVar
        ? r`Aquí la variable está abajo: intercambia los límites, lo que cambia el signo, y luego aplica el teorema.`
        : r`El integrando es una función de $t$; la respuesta es esa misma función con $x$ en lugar de $t$.`,
    ],
    solution: [
      step(r`Identifica el integrando $f(t)$ y el límite que depende de $x$.`, r`f(t) = ${f.tex('t')}`, {
        prompt: lowerVar ? r`¿Qué signo aparece al pasar la $x$ al límite superior?` : String.raw`Si $g(x) = \int_{${a}}^{x} f(t)\,dt$, ¿cuál es $f(x)$?`,
        answer: lowerVar ? ans.choice(['Positivo', 'Negativo', 'Ninguno: no cambia nada'], 1, { fixedOrder: true }) : ans.expr(f.ex('x')),
      }),
      ...(lowerVar
        ? [step(r`La variable está en el límite inferior: al invertir los límites la integral cambia de signo.`, String.raw`g(x) = -\int_{${a}}^{x} ${integrandTex(f)}\,dt`)]
        : []),
      step(
        r`Aplica la parte 1 del teorema fundamental: derivar una integral con límite superior $x$ devuelve el integrando evaluado en $x$.`,
        lowerVar ? String.raw`g'(x) = ${signedTex(f, X)}` : String.raw`g'(x) = ${f.tex('x')}`,
      ),
    ],
  };
}

/** Envuelve en paréntesis un integrando con signo menos delante. */
const par0 = (t: string): string => String.raw`\left(${t}\right)`;

/* -------------------------------------------------------------------------- */
/*  Variante 2: regla de la cadena                                             */
/* -------------------------------------------------------------------------- */

function cadena(rng: Rng, level: Level): Problem {
  const f = elementary(rng);
  const a = lowerConst(rng);
  const u = pickLimit(rng, f, level === 2 ? LIMITS.slice(0, 2) : LIMITS);
  const lowerVar = level === 3 && rng.bool();
  const g = lowerVar
    ? String.raw`g(x) = \int_{${u.tex}}^{${a}} ${integrandTex(f)}\,dt`
    : String.raw`g(x) = \int_{${a}}^{${u.tex}} ${integrandTex(f)}\,dt`;
  const sign = lowerVar ? '-' : '';
  const correct = lowerVar ? `-(${chainEx(f, u)})` : chainEx(f, u);
  const F = f.F!;
  const Gexpr = lowerVar ? `(${F(String(a))}) - (${F(u.ex)})` : `(${F(u.ex)}) - (${F(String(a))})`;

  return {
    variant: 'cadena',
    statement: r`Sea $${g}$. Calcula $g'(x)$.`,
    answer: ans.expr(correct),
    oracle: { kind: 'derivative', f: Gexpr },
    seconds: level === 2 ? 75 : 100,
    hints: [
      r`Es la regla de la cadena: $\dfrac{d}{dx}\int_a^{u(x)} f(t)\,dt = f(u(x))\cdot u'(x)$.`,
      r`Sustituye $t$ por $${u.tex}$ en el integrando y multiplica por la derivada de $${u.tex}$.${lowerVar ? ' Cuida el signo: la variable está en el límite inferior.' : ''}`,
    ],
    solution: [
      step(r`Identifica el integrando $f(t)$ y el límite variable $u(x)$.`, r`f(t) = ${f.tex('t')}, \qquad u(x) = ${u.tex}`),
      ...(lowerVar ? [step(r`El límite variable está abajo: al invertir los límites la integral cambia de signo.`, String.raw`g(x) = -\int_{${a}}^{${u.tex}} ${integrandTex(f)}\,dt`)] : []),
      step(
        r`Evalúa el integrando en $u(x)$: sustituye $t$ por $${u.tex}$.`,
        r`f(u(x)) = ${f.tex(u.tex)}`,
        { prompt: r`¿Cuánto vale $u'(x)$?`, answer: ans.expr(u.dEx) },
      ),
      step(
        r`Deriva el límite $u(x)$: es el factor de la regla de la cadena.`,
        r`u'(x) = ${u.dTex}`,
      ),
      step(
        r`Aplica $g'(x) = ${sign}f(u(x))\,u'(x)$.`,
        r`g'(x) = ${sign ? signedTex(f, u) : chainTex(f, u)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: dos límites variables                                          */
/* -------------------------------------------------------------------------- */

function dosLimites(rng: Rng, level: Level): Problem {
  const f = elementary(rng);
  const u = pickLimit(rng, f, level === 1 ? [LIMITS[0]!, LIMITS[1]!] : LIMITS);
  let v = X;
  if (level >= 2) {
    do {
      v = pickLimit(rng, f);
    } while (v.tex === u.tex);
  }
  const F = f.F!;
  const correct = `${chainEx(f, u)} - (${chainEx(f, v)})`;
  const Gexpr = `(${F(u.ex)}) - (${F(v.ex)})`;
  const c = lowerConst(rng);

  return {
    variant: 'dos-limites',
    statement: r`Sea $g(x) = \int_{${v.tex}}^{${u.tex}} ${integrandTex(f)}\,dt$. Calcula $g'(x)$.`,
    answer: ans.expr(correct),
    oracle: { kind: 'derivative', f: Gexpr },
    seconds: level === 3 ? 120 : 90,
    hints: [
      r`Parte la integral en una constante $c$: $\int_{v}^{u} = \int_{c}^{u} - \int_{c}^{v}$, y deriva cada una con la regla de la cadena.`,
      r`El resultado tiene la forma $f(u)\,u' - f(v)\,v'$, con $u = ${u.tex}$ y $v = ${v.tex}$.`,
    ],
    solution: [
      step(
        r`Divide la integral en una constante $c = ${c}$ (cualquiera sirve): así cada límite variable queda en una integral aparte.`,
        String.raw`g(x) = \int_{${c}}^{${u.tex}} ${integrandTex(f)}\,dt - \int_{${c}}^{${v.tex}} ${integrandTex(f)}\,dt`,
      ),
      step(
        r`Deriva cada integral con la regla de la cadena: integrando evaluado en el límite, por la derivada del límite. El segundo término lleva signo menos porque $v(x)$ era el límite inferior.`,
        String.raw`g'(x) = ${chainTex(f, u)} ${signedTex(f, v)}`,
        { prompt: r`Si $v(x) = ${v.tex}$ es el límite inferior, ¿cuánto vale $v'(x)$?`, answer: ans.expr(v.dEx) },
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: valor numérico de g'(c)                                        */
/* -------------------------------------------------------------------------- */

interface NumF {
  sum: boolean;
  tex: (a: string) => string;
  ex: (a: string) => string;
  F: (a: string) => string;
  val: (u: number) => number;
}

function enPunto(rng: Rng, level: Level): Problem {
  const k = rng.int(1, 6);
  const f: NumF = rng.bool()
    ? { sum: true, tex: (a) => String.raw`${par(a)}^{2} + ${k}`, ex: (a) => `(${a})^2 + ${k}`, F: (a) => `(${a})^3/3 + ${k}*(${a})`, val: (u) => u * u + k }
    : { sum: true, tex: (a) => String.raw`${par(a)}^{3} - ${k}`, ex: (a) => `(${a})^3 - ${k}`, F: (a) => `(${a})^4/4 - ${k}*(${a})`, val: (u) => u ** 3 - k };
  const polys: { l: Limit; v: (x: number) => number; d: (x: number) => number }[] = [
    { l: X, v: (x) => x, d: () => 1 },
    { l: LIMITS[0]!, v: (x) => x * x, d: (x) => 2 * x },
    { l: LIMITS[1]!, v: (x) => 3 * x, d: () => 3 },
    { l: LIMITS[3]!, v: (x) => 2 * x + 1, d: () => 2 },
    { l: LIMITS[4]!, v: (x) => x * x + 1, d: (x) => 2 * x },
  ];
  const u = level === 1 ? polys[0]! : rng.pick(polys.slice(1));
  const a = rng.pick([0, 2, 3]);
  const c = level === 3 ? rng.pick([-2, -1, 2]) : rng.pick([1, 2, 3]);
  const uc = u.v(c);
  const dc = u.d(c);
  const total = f.val(uc) * dc;
  const lowerVar = level === 3;
  const answerValue = lowerVar ? -total : total;
  const g = lowerVar
    ? String.raw`g(x) = \int_{${u.l.tex}}^{${a}} ${integrandTex(f)}\,dt`
    : String.raw`g(x) = \int_{${a}}^{${u.l.tex}} ${integrandTex(f)}\,dt`;
  const Gexpr = lowerVar ? `(${f.F(String(a))}) - (${f.F(u.l.ex)})` : `(${f.F(u.l.ex)}) - (${f.F(String(a))})`;
  const sign = lowerVar ? '-' : '';
  const body = dc === 1 ? f.tex(String(uc)) : String.raw`\left(${f.tex(String(uc))}\right) \cdot ${dc < 0 ? String.raw`\left(${dc}\right)` : dc}`;
  const evalTex = String.raw`g'(${c}) = ${sign ? String.raw`-\left(${body}\right)` : body}`;

  return {
    variant: 'en-punto',
    statement: r`Sea $${g}$. Calcula $g'(${c})$.`,
    answer: ans.num(answerValue),
    oracle: { kind: 'derivative', f: Gexpr, at: c },
    seconds: level === 1 ? 45 : 90,
    hints: [
      r`Primero halla $g'(x)$ con el teorema fundamental (no hace falta integrar) y luego sustituye $x = ${c}$.`,
      lowerVar
        ? r`La variable está en el límite inferior: la derivada lleva un signo menos.`
        : r`Para un límite $u(x)$ la derivada es $f(u(x))\,u'(x)$.`,
    ],
    solution: [
      step(
        lowerVar
          ? r`Con la variable en el límite inferior, el teorema fundamental da $g'(x) = -f(u(x))\,u'(x)$.`
          : u.l.dTex === '1'
            ? r`Con límite superior $x$, el teorema fundamental da directamente $g'(x) = f(x)$.`
            : r`Con límite superior $u(x)$, el teorema fundamental y la regla de la cadena dan $g'(x) = f(u(x))\,u'(x)$.`,
        String.raw`g'(x) = ${sign ? signedTex(elemOf(f), u.l) : chainTex(elemOf(f), u.l)}`,
      ),
      step(
        r`Sustituye $x = ${c}$: el límite vale $u(${c}) = ${uc}$ y $u'(${c}) = ${dc}$.`,
        evalTex,
        { prompt: r`¿Cuánto vale el límite variable, $u(x) = ${u.l.tex}$, cuando $x = ${c}$?`, answer: ans.num(uc) },
      ),
      step(r`Calcula.`, String.raw`g'(${c}) = ${answerValue}`),
    ],
  };
}

/** Reutiliza el integrando numérico con la misma interfaz que el catálogo. */
const elemOf = (f: NumF): Integrand => ({ tex: f.tex, ex: f.ex });

/* -------------------------------------------------------------------------- */
/*  Variante 5: integrando sin antiderivada elemental                          */
/* -------------------------------------------------------------------------- */

function sinAntiderivada(rng: Rng, level: Level): Problem {
  const f = nonElementary(rng);
  const a = rng.pick([0, 2, 3]);
  const u = level === 1 ? X : rng.pick(LIMITS.slice(0, 3));
  const lowerVar = level === 3;
  const g = lowerVar
    ? String.raw`g(x) = \int_{${u.tex}}^{${a}} ${integrandTex(f)}\,dt`
    : String.raw`g(x) = \int_{${a}}^{${u.tex}} ${integrandTex(f)}\,dt`;
  const correct = lowerVar ? `-(${chainEx(f, u)})` : chainEx(f, u);
  const sign = lowerVar ? '-' : '';

  return {
    variant: 'sin-antiderivada',
    statement: r`La función $f(t) = ${f.tex('t')}$ no tiene antiderivada que puedas escribir con las funciones usuales, pero aun así puedes derivar $${g}$. Calcula $g'(x)$.`,
    answer: ans.expr(correct),
    seconds: level === 1 ? 50 : 90,
    hints: [
      r`No intentes integrar: el teorema fundamental permite derivar una integral sin calcularla. Evalúa el integrando en el límite variable.`,
      u.dTex === '1' ? r`Como el límite es simplemente $x$, no hay factor extra.` : r`Multiplica por la derivada del límite, $u'(x) = ${u.dTex}$.`,
    ],
    solution: [
      step(r`Identifica el integrando y el límite variable.`, r`f(t) = ${f.tex('t')}, \qquad u(x) = ${u.tex}`),
      ...(lowerVar ? [step(r`El límite variable está abajo: invertirlo cambia el signo.`, String.raw`g(x) = -\int_{${a}}^{${u.tex}} ${integrandTex(f)}\,dt`)] : []),
      step(
        r`Aplica la parte 1 del teorema fundamental con la regla de la cadena: integrando evaluado en el límite, por la derivada del límite.`,
        String.raw`g'(x) = ${sign ? signedTex(f, u) : chainTex(f, u)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'integral-definida/tfc-parte1',

  lesson: {
    intro: r`Cuando el límite superior de una integral es la variable $x$, la integral es una función de $x$: $g(x) = \int_a^x f(t)\,dt$ acumula el área de $f$ desde $a$ hasta $x$. El teorema fundamental del cálculo dice cómo cambia esa acumulación: su derivada es el propio integrando evaluado en $x$. Así puedes derivar $g$ sin calcular la integral.`,

    visual: {
      text: r`En la primera figura, el área \azul{azul} es $g(x)$: lo acumulado desde $a$ hasta $x$. Al avanzar un poco $h$, se agrega la franja \naranja{naranja}, casi un rectángulo de altura $f(x)$ y ancho $h$. Entonces $g(x+h) - g(x) \approx f(x)\,h$, y al dividir entre $h$: $g'(x) = f(x)$. En la segunda figura el límite superior es $u(x)$ y no $x$: la franja se agrega con rapidez $u'(x)$, por eso aparece el factor \verde{$u'(x)$}.

$$\frac{d}{dx}\int_a^{\naranja{x}} f(t)\,dt = f(\naranja{x}) \qquad \frac{d}{dx}\int_a^{\naranja{u(x)}} f(t)\,dt = f(\naranja{u(x)})\cdot \verde{u'(x)}$$`,
      figures: [
        {
          figure: graph({
            x: [-0.5, 6],
            y: [-0.5, 5],
            fns: [{ expr: 'x/2 + 1', color: 'gris' }],
            areas: [
              { expr: 'x/2 + 1', from: 0, to: 3, color: 'azul' },
              { expr: 'x/2 + 1', from: 3, to: 3.6, color: 'naranja' },
            ],
            alt: 'Recta creciente. El área bajo ella desde cero hasta tres está en azul y una franja angosta de tres a tres punto seis está en naranja.',
          }),
          caption: r`\azul{Área acumulada $g(x)$} y \naranja{franja nueva $\approx f(x)\,h$}.`,
        },
        {
          figure: graph({
            x: [-0.5, 6],
            y: [-0.5, 5],
            fns: [{ expr: 'x/2 + 1', color: 'gris' }],
            areas: [{ expr: 'x/2 + 1', from: 0, to: 4, color: 'azul' }],
            vlines: [{ at: 4, color: 'naranja', dashed: true }],
            alt: 'Recta creciente. El área bajo ella desde cero hasta cuatro está en azul y una recta vertical punteada naranja marca el límite superior u de x.',
          }),
          caption: r`El límite superior $u(x)$ se mueve con rapidez $u'(x)$: el área crece $f(u(x))\,u'(x)$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que vas llenando una alberca con una manguera. La altura del agua es lo que se ha acumulado, y la manguera marca qué tan rápido sube. ' +
        'Eso dice la primera parte del teorema fundamental del cálculo. Si defines una función como la integral de una función dada, desde un punto fijo hasta equis, entonces su derivada es la función de adentro evaluada en equis. ' +
        'Es decir, derivar deshace el acumular, y no necesitas calcular la integral. ' +
        'Si el límite de arriba no es equis sino otra expresión, primero evalúas la función de adentro en esa expresión y luego multiplicas por la derivada de esa expresión, igual que en la regla de la cadena. ' +
        'Y si la variable está en el límite de abajo, intercambias los límites, y por eso aparece un signo menos al principio.',
      mnemonic: 'Evalúa arriba, multiplica por la derivada del límite, y si está abajo, signo menos.',
      selfTalk: '¿Dónde está la variable, arriba o abajo? ¿Qué le pasa al integrando cuando reemplazo la letra de adentro por el límite?',
    },

    reading: {
      text: r`**Teorema fundamental del cálculo, parte 1.** Si $f$ es continua en un intervalo $I$ y $a \in I$, la función
$$g(x) = \int_a^x f(t)\,dt$$
es derivable en $I$ y $g'(x) = f(x)$. En palabras: la derivada de la integral con límite superior variable es el integrando evaluado en ese límite.

**Con regla de la cadena.** Si $u$ es derivable, entonces
$$\frac{d}{dx}\int_a^{u(x)} f(t)\,dt = f\bigl(u(x)\bigr)\,u'(x).$$

**Límite inferior variable.** Como $\int_{u(x)}^{a} f = -\int_a^{u(x)} f$, se tiene $\frac{d}{dx}\int_{u(x)}^{a} f(t)\,dt = -f(u(x))\,u'(x)$.

**Dos límites variables.** Para $g(x) = \int_{v(x)}^{u(x)} f(t)\,dt$, separa en una constante $c$: $g'(x) = f(u(x))\,u'(x) - f(v(x))\,v'(x)$.

**Observaciones.** La variable $t$ de la integral es muda: no aparece en la respuesta. El resultado vale aunque el integrando no tenga una antiderivada elemental, como $\sen(t^{2})$.`,
      terms: [
        { term: 'Función acumulada', def: r`Función $g(x)$ que da el área con signo bajo $f$ desde $a$ hasta $x$.` },
        { term: 'Variable muda', def: r`La letra de integración ($t$ aquí): desaparece al integrar y se puede renombrar sin cambiar nada.` },
      ],
    },

    kinesthetic: {
      activity: r`Aquí $f(t) = \frac{t}{2} + 1$ y $g(x) = \int_0^x f(t)\,dt$ es el área \azul{azul}. Mueve $x$ y observa los valores. **Predice** antes de cada cambio. 1) Anota $g(x)$ y $g'(x)$ para $x = 1, 2, 4$: ¿qué relación hay entre $g'(x)$ y la altura de la gráfica en $x$? 2) Cuando $f$ es pequeña, ¿el área acumulada crece rápido o lento? 3) Predice $g'(5)$ usando solo la gráfica y verifica con la lectura. 4) ¿Por qué $g'(x)$ coincide con $f(x)$ en todos los casos?`,
      explore: {
        params: [{ name: 'p', label: 'x', min: 0.5, max: 5.5, step: 0.5, value: 2 }],
        graph: graph({
          x: [-0.5, 6.5],
          y: [-0.5, 5],
          fns: [{ expr: 'x/2 + 1', color: 'gris' }],
          areas: [{ expr: 'x/2 + 1', from: 0, to: 'p', color: 'azul' }],
          alt: 'Recta creciente; el área bajo ella desde cero hasta x, que se mueve con el deslizador, está en azul.',
        }),
        readouts: [
          { label: r`Altura $f(x)$`, expr: 'p/2 + 1', decimals: 2 },
          { label: r`Área acumulada $g(x)$`, expr: 'p^2/4 + p', decimals: 2 },
          { label: r`Rapidez de cambio $g'(x)$`, expr: 'p/2 + 1', decimals: 2 },
        ],
        prompt: r`$g'(x)$ siempre coincide con la altura $f(x)$.`,
      },
    },

    formulas: [
      r`\dfrac{d}{dx}\int_a^x f(t)\,dt = f(x)`,
      r`\dfrac{d}{dx}\int_a^{u(x)} f(t)\,dt = f\bigl(u(x)\bigr)\,u'(x)`,
      r`\dfrac{d}{dx}\int_{u(x)}^{a} f(t)\,dt = -f\bigl(u(x)\bigr)\,u'(x)`,
      r`\dfrac{d}{dx}\int_{v(x)}^{u(x)} f(t)\,dt = f(u)\,u' - f(v)\,v'`,
    ],

    mistakes: [
      {
        wrong: r`$\dfrac{d}{dx}\int_1^{x^{2}} \cos t\,dt = \cos\left(x^{2}\right)$`,
        right: r`$\dfrac{d}{dx}\int_1^{x^{2}} \cos t\,dt = \cos\left(x^{2}\right)\cdot 2x$`,
        why: r`Falta la regla de la cadena: el límite $x^{2}$ no es $x$, y su derivada $2x$ multiplica al resultado.`,
      },
      {
        wrong: r`$\dfrac{d}{dx}\int_x^{3} e^{t}\,dt = e^{x}$`,
        right: r`$\dfrac{d}{dx}\int_x^{3} e^{t}\,dt = -e^{x}$`,
        why: r`La variable está en el límite inferior: al invertir los límites la integral cambia de signo.`,
      },
      {
        wrong: r`$\dfrac{d}{dx}\int_2^{x} \bigl(t^{2} + 1\bigr)\,dt = x^{3}/3 + x$`,
        right: r`$\dfrac{d}{dx}\int_2^{x} \bigl(t^{2} + 1\bigr)\,dt = x^{2} + 1$`,
        why: r`El teorema da directamente el integrando evaluado en $x$; no hay que integrar (si integras, además debes derivar de nuevo).`,
      },
    ],

    realWorld: r`Si $f(t)$ es el flujo de agua que entra a un tanque en el instante $t$, el volumen acumulado es $g(x) = \int_0^x f(t)\,dt$ y la rapidez con que sube el volumen en el instante $x$ es exactamente $f(x)$.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'cadena':
        return cadena(rng, level === 1 ? 2 : level);
      case 'dos-limites':
        return dosLimites(rng, level);
      case 'en-punto':
        return enPunto(rng, level);
      case 'sin-antiderivada':
        return sinAntiderivada(rng, level);
      default:
        return limiteSuperior(rng, level);
    }
  },
});
