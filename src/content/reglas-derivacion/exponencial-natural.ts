/**
 * Derivada de la función exponencial natural: d/dx e^x = e^x, con múltiplos y sumas.
 * (Sin producto ni cadena: x·e^x y e^{2x} son temas posteriores.)
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, diff, toExpr } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { POS_DOMAIN, alignedRows, dList, dTerm, evalList, joinSigned, needsPositive, powEx, powTex, randCoef, randTerms, sumEx, termRadEx, termRadTex, termTex, type PT } from './_reglas-a';

const VARIANTS = ['suma', 'en-un-punto', 'trampas', 'desplazada'] as const;
type Variant = (typeof VARIANTS)[number];

const f = (n: number, d = 1): Frac => Frac.of(n, d);

/* -------------------------------------------------------------------------- */
/*  Expresiones con c·e^x y términos de potencia                               */
/* -------------------------------------------------------------------------- */

const E_TEX = 'e^{x}';

/** c·e^x + términos, en LaTeX; `rad` escribe radicales y fracciones. */
function mixTex(c: Frac, pts: PT[], eFirst: boolean, rad = false): string {
  const eItem = { neg: c.sign() < 0, s: fmt.coef(c.abs(), E_TEX) };
  const rest = pts
    .filter((t) => !t.c.isZero())
    .map((t) => ({ neg: t.c.sign() < 0, s: rad ? termRadTex(t.c.abs(), t.p) : fmt.coef(t.c.abs(), powTex(t.p)) }));
  return joinSigned(eFirst ? [eItem, ...rest] : [...rest, eItem]);
}

/** Lo mismo en sintaxis del motor. */
function mixEx(c: Frac, pts: PT[], eFirst: boolean, rad = false): string {
  const eItem = { neg: c.sign() < 0, s: ex.coef(c.abs(), 'e^x') };
  const rest = pts
    .filter((t) => !t.c.isZero())
    .map((t) => ({ neg: t.c.sign() < 0, s: rad ? termRadEx(t.c.abs(), t.p) : ex.coef(t.c.abs(), powEx(t.p)) }));
  return joinSigned(eFirst ? [eItem, ...rest] : [...rest, eItem]);
}

/** Derivada término a término (e^x y potencias), alineada. */
function termRows(c: Frac, pts: PT[], eFirst: boolean): string {
  const eRow: [string, string] = [r`\left(${fmt.coef(c, E_TEX)}\right)'`, fmt.coef(c, E_TEX)];
  const rows = pts.map((t): [string, string] => [r`\left(${termTex(t)}\right)'`, dTerm(t).c.isZero() ? '0' : termTex(dTerm(t))]);
  return alignedRows(eFirst ? [eRow, ...rows] : [...rows, eRow]);
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: sumas con e^x                                                  */
/* -------------------------------------------------------------------------- */

function suma(rng: Rng, level: Level): Problem {
  let c = f(randCoef(rng, 6));
  let pts: PT[] = [];
  let rad = false;
  if (level === 1) {
    pts = randTerms(rng, rng.pickN([4, 3, 2, 1], rng.int(1, 2)), 7);
  } else if (level === 2) {
    pts = randTerms(rng, [...rng.pickN([5, 4, 3, 2], rng.int(1, 2)), ...rng.pickN([1, 0], 1)], 8);
  } else {
    rad = true;
    c = rng.bool(0.5) ? f(randCoef(rng, 5)) : rng.pick([f(1, 2), f(-1, 3), f(2, 3), f(-3, 4), f(1, 4)]);
    pts = randTerms(rng, [rng.pick([f(1, 2), f(-1), f(-2), f(1, 3), f(3, 2), f(-1, 2)]), f(rng.pick([3, 2, 1, 0]))], 7);
  }
  const eFirst = rng.bool(0.4);
  const d = dList(pts);
  const shown = mixTex(c, pts, eFirst, rad);
  const lead = rng.pick([0, 1, 2]);
  const statement = lead === 0 ? r`Deriva $f(x) = ${shown}$.` : lead === 1 ? r`Calcula la derivada de $f(x) = ${shown}$.` : r`Halla $f'(x)$ si $f(x) = ${shown}$.`;
  const target = pts.find((t) => !t.p.isZero()) ?? pts[0];
  const targetOne: PT = { c: f(1), p: target.p };
  const hasConst = pts.some((t) => t.p.isZero());
  return {
    variant: 'suma',
    statement,
    answer: ans.expr(mixEx(c, d, eFirst), { domain: needsPositive(pts) ? POS_DOMAIN : undefined }),
    oracle: { kind: 'derivative', f: mixEx(c, pts, eFirst, rad) },
    seconds: level === 1 ? 40 : level === 2 ? 65 : 100,
    hints: [
      r`La derivada de $e^{x}$ es $e^{x}$: la exponencial natural no cambia al derivarla. El coeficiente se queda.`,
      r`Los términos con $x$ elevada a un número se derivan con la regla de la potencia. ${rad ? 'Reescribe antes los radicales y las fracciones como potencias. ' : ''}Escribe e^x en tu respuesta.`,
    ],
    solution: [
      step(
        r`La función $e^{x}$ es su propia derivada, y el coeficiente que la multiplica se queda. Los demás términos se derivan con la regla de la potencia${rad ? ' (reescribiendo antes los radicales y las fracciones como potencias)' : ''}${hasConst ? '; una constante vale 0' : ''}.`,
        r`\frac{d}{dx}\left(c\,e^{x}\right) = c\,e^{x}`,
      ),
      step(r`Deriva cada término.`, termRows(c, pts, eFirst), {
        prompt: r`¿Cuál es la derivada de $${termTex(targetOne)}$?`,
        answer: ans.expr(sumEx([dTerm(targetOne)])),
      }),
      step(r`Junta los resultados.`, r`f'(x) = ${mixTex(c, d, eFirst)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: valor de la derivada en un punto                               */
/* -------------------------------------------------------------------------- */

function enUnPunto(rng: Rng, level: Level): Problem {
  const c = f(randCoef(rng, level === 1 ? 5 : 6));
  let pts: PT[];
  let a0: number;
  if (level === 1) {
    pts = randTerms(rng, [rng.pick([1, 2, 3])], 6);
    a0 = rng.pick([0, 1]);
  } else if (level === 2) {
    pts = randTerms(rng, [rng.pick([3, 2]), 1, ...(rng.bool(0.5) ? [0] : [])], 6);
    a0 = rng.pick([0, 1, 2]);
  } else {
    pts = randTerms(rng, [rng.pick([f(1, 2), f(3, 2), f(-1, 2)]), f(rng.pick([3, 2, 1]))], 6, 0.2);
    a0 = rng.pick([1, 4]);
  }
  const rad = level === 3;
  const eFirst = rng.bool(0.5);
  const A = f(a0);
  const dPts = dList(pts);
  const k = evalList(dPts, A); // parte racional de f'(a0)
  const eStr = a0 === 0 ? '1' : a0 === 1 ? 'e' : `e^${a0}`;
  const eTex = a0 === 1 ? 'e' : `e^{${a0}}`;
  const dExpr = toExpr(diff(mixEx(c, pts, eFirst, false), 'x'));
  const answer = a0 === 0 ? ans.frac(c.add(k)) : ans.exact(ex.terms([[c, eStr], [k, '']]));
  const valueTex = a0 === 0 ? fmt.num(c.add(k)) : fmt.terms([[c, eTex], [k, '']]);
  // f'(a0) con la sustitución hecha pero sin calcular
  const eSub = { neg: c.sign() < 0, s: fmt.coef(c.abs(), eTex) };
  const restSub = dPts.map((t) => ({
    neg: t.c.sign() < 0,
    s: t.p.isZero() ? fmt.num(t.c.abs()) : fmt.coef(t.c.abs(), powTex(t.p, fmt.paren(a0))),
  }));
  const substituted = joinSigned(eFirst ? [eSub, ...restSub] : [...restSub, eSub]);
  return {
    variant: 'en-un-punto',
    statement: r`Si $f(x) = ${mixTex(c, pts, eFirst, rad)}$, calcula $f'(${a0})$. ${
      a0 === 0 ? 'Escribe tu respuesta como entero o como fracción simplificada.' : 'Da el valor exacto (usa e, no una aproximación decimal).'
    }`,
    answer,
    oracle: { kind: 'value', expr: dExpr, at: { x: a0 } },
    seconds: level === 1 ? 50 : level === 2 ? 80 : 120,
    hints: [
      r`Primero encuentra $f'(x)$: la derivada de $e^{x}$ es $e^{x}$ y los demás términos se derivan con la regla de la potencia.`,
      a0 === 0 ? r`Recuerda que $e^{0} = 1$.` : r`Al sustituir, $${eTex}$ es un número exacto; déjalo escrito así en la respuesta, sin aproximarlo.`,
    ],
    solution: [
      step(
        r`Deriva término a término: $e^{x}$ se queda igual y los demás términos se derivan con la regla de la potencia${rad ? ' (reescribiendo antes los radicales y las fracciones como potencias)' : ''}.`,
        r`f'(x) = ${mixTex(c, dPts, eFirst)}`,
      ),
      step(r`Sustituye $x = ${a0}$ en $f'(x)$.`, r`f'(${a0}) = ${substituted}`),
      a0 === 0
        ? step(r`Calcula cada término, recordando que $e^{0} = 1$, y suma.`, r`f'(0) = ${fmt.terms([[c, ''], [k, '']])} = ${valueTex}`, {
            prompt: r`¿Cuánto vale $e^{0}$?`,
            answer: ans.num(1),
          })
        : step(r`Calcula los términos que no llevan $e$ y deja $${eTex}$ sin aproximar.`, r`f'(${a0}) = ${valueTex}`, {
            prompt: r`¿Cuánto vale la suma de los términos de $f'(${a0})$ que no llevan $e$?`,
            answer: ans.frac(k),
          }),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: trampas (e^x, x^e, e^k)                                        */
/* -------------------------------------------------------------------------- */

function trampas(rng: Rng, level: Level): Problem {
  const kinds = level === 1 ? (['exp', 'const'] as const) : level === 2 ? (['exp', 'base', 'const'] as const) : (['mixta'] as const);
  const kind = rng.pick([...kinds]);
  const c = f(rng.intNZ(-5, 5, [1, -1]));
  const k = rng.pick([2, 3, 4]);
  if (kind === 'exp') {
    const options = [fmt.coef(c, 'e^{x}'), fmt.coef(c, r`x\,e^{x-1}`), r`\frac{${fmt.coef(c, 'e^{x+1}')}}{x+1}`, r`e^{x}`].map((s) => `$${s}$`);
    return {
      variant: 'trampas',
      statement: r`¿Cuál es la derivada de $f(x) = ${fmt.coef(c, 'e^{x}')}$?`,
      answer: ans.choice(options, 0),
      seconds: 30,
      hints: [r`En $e^{x}$ la variable está en el exponente: no se usa la regla de la potencia. ¿Qué función no cambia al derivarla?`],
      solution: [
        step(r`La variable está en el **exponente**, así que no es una potencia de $x$: la regla de la potencia no aplica. Lo que sí se sabe es que $e^{x}$ es su propia derivada.`, r`\frac{d}{dx}e^{x} = e^{x}`),
        step(r`El coeficiente se queda multiplicando.`, r`f'(x) = ${fmt.coef(c, 'e^{x}')}`),
      ],
    };
  }
  if (kind === 'base') {
    const options = [fmt.coef(c, r`e\,x^{e-1}`), fmt.coef(c, 'x^{e}'), fmt.coef(c, 'e^{x}'), fmt.coef(c, 'x^{e-1}')].map((s) => `$${s}$`);
    return {
      variant: 'trampas',
      statement: r`¿Cuál es la derivada de $f(x) = ${fmt.coef(c, 'x^{e}')}$? (Aquí $e \approx 2.718$ es un número fijo.)`,
      answer: ans.choice(options, 0),
      seconds: 40,
      hints: [r`Ahora la variable es la **base** y el exponente $e$ es un número constante: sí se usa la regla de la potencia.`],
      solution: [
        step(r`La variable $x$ está en la **base** y el exponente $e$ es una constante: es una potencia de $x$, y se usa la regla de la potencia con $n = e$.`, r`\frac{d}{dx}x^{n} = n\,x^{n-1}`),
        step(r`Baja el exponente $e$ y réstale 1. El coeficiente se queda.`, r`f'(x) = ${fmt.coef(c, r`e\,x^{e-1}`)}`),
      ],
    };
  }
  if (kind === 'const') {
    const base = fmt.coef(c, `e^{${k}}`);
    const bad = k === 2 ? '2e' : `${k}e^{${k - 1}}`;
    const options = [`0`, base, fmt.coef(c, bad), `e^{${k}}`].map((s) => `$${s}$`);
    return {
      variant: 'trampas',
      statement: r`¿Cuál es la derivada de $f(x) = ${base}$?`,
      answer: ans.choice(options, 0),
      seconds: 35,
      hints: [r`Fíjate en el exponente: ¿aparece la variable $x$? ¿Qué clase de número es $e^{${k}}$?`],
      solution: [
        step(r`En $${base}$ no aparece $x$: $e^{${k}}$ es un número fijo (aproximadamente $${(Math.E ** k).toFixed(2)}$), o sea una constante.`),
        step(r`La derivada de una constante es $0$, sin importar cuánto valga.`, r`f'(x) = 0`),
      ],
    };
  }
  // mixta
  const a = f(rng.intNZ(-5, 5));
  const b = f(rng.intNZ(-5, 5));
  const cc = f(rng.intNZ(-5, 5));
  const shown = fmt.terms([[a, 'e^{x}'], [b, 'x^{e}'], [cc, `e^{${k}}`]]);
  const correct = fmt.terms([[a, 'e^{x}'], [b, r`e\,x^{e-1}`]]);
  const options = [
    correct,
    fmt.terms([[a, 'e^{x}'], [b, r`e\,x^{e-1}`], [cc, `e^{${k}}`]]),
    fmt.terms([[a, 'e^{x}'], [b, 'x^{e-1}']]),
    fmt.terms([[a, r`x\,e^{x-1}`], [b, r`e\,x^{e-1}`]]),
  ].map((s) => `$${s}$`);
  return {
    variant: 'trampas',
    statement: r`¿Cuál es la derivada de $f(x) = ${shown}$? (Aquí $e \approx 2.718$ es un número fijo.)`,
    answer: ans.choice(options, 0),
    seconds: 70,
    hints: [r`Deriva cada término por separado y pregúntate de qué tipo es: ¿la variable está en el exponente, en la base, o no aparece?`],
    solution: [
      step(r`Clasifica cada término. En $${fmt.coef(a, 'e^{x}')}$ la variable está en el exponente: su derivada es el mismo término. En $${fmt.coef(b, 'x^{e}')}$ está en la base: regla de la potencia. En $${fmt.coef(cc, `e^{${k}}`)}$ no aparece $x$: es constante.`),
      step(
        r`Deriva cada término y quita el que vale cero.`,
        alignedRows([
          [r`\left(${fmt.coef(a, 'e^{x}')}\right)'`, fmt.coef(a, 'e^{x}')],
          [r`\left(${fmt.coef(b, 'x^{e}')}\right)'`, fmt.coef(b, r`e\,x^{e-1}`)],
          [r`\left(${fmt.coef(cc, `e^{${k}}`)}\right)'`, '0'],
        ]),
      ),
      step(r`Junta los resultados.`, r`f'(x) = ${correct}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: exponentes desplazados e^{x+a}                                 */
/* -------------------------------------------------------------------------- */

/** e elevado a n, sin escribir el exponente 1. */
const ePow = (n: number): string => (n === 1 ? 'e' : `e^{${n}}`);

type Style = 'mas' | 'menos' | 'cociente';

function desplazada(rng: Rng, level: Level): Problem {
  const style: Style = level === 1 ? rng.pick<Style>(['mas', 'mas', 'menos']) : rng.pick<Style>(['mas', 'menos', 'cociente']);
  const a = rng.int(1, level === 3 ? 4 : 3);
  const c = f(level === 1 ? rng.int(1, 4) : randCoef(rng, 5));
  const pts =
    level === 1
      ? rng.bool(0.5)
        ? randTerms(rng, [rng.pick([1, 2])], 5)
        : []
      : randTerms(rng, level === 2 ? [rng.pick([3, 2, 1])] : [rng.pick([3, 2]), 1], 6);
  const eFirst = rng.bool(0.5);
  const d = dList(pts);
  const sh = style === 'mas' ? a : -a;
  const shiftTex = style === 'mas' ? `e^{x+${a}}` : `e^{x-${a}}`;
  const shiftEx = style === 'mas' ? `e^(x+${a})` : `e^(x-${a})`;
  /** Término c·e^{x±a} (c positivo) en LaTeX y en el motor. */
  const bodyTex = (abs: Frac): string => (style === 'cociente' ? r`\frac{${fmt.coef(abs, 'e^{x}')}}{${ePow(a)}}` : fmt.coef(abs, shiftTex));
  const bodyEx = (abs: Frac): string => (style === 'cociente' ? `${ex.coef(abs, 'e^x')}/${a === 1 ? 'e' : `e^${a}`}` : `${abs.equals(1) ? '' : `${abs.n}*`}${shiftEx}`);
  const eTex = { neg: c.sign() < 0, s: bodyTex(c.abs()) };
  const eEx = { neg: c.sign() < 0, s: bodyEx(c.abs()) };
  const place = <T,>(e: T, rest: T[]): T[] => (eFirst ? [e, ...rest] : [...rest, e]);
  const restTex = (list: PT[]) => list.map((t) => ({ neg: t.c.sign() < 0, s: fmt.coef(t.c.abs(), powTex(t.p)) }));
  const restEx = (list: PT[]) => list.map((t) => ({ neg: t.c.sign() < 0, s: ex.coef(t.c.abs(), powEx(t.p)) }));
  const fx = joinSigned(place(eTex, restTex(pts)));
  const fxEx = joinSigned(place(eEx, restEx(pts)));
  const dfx = joinSigned(place(eTex, restTex(d)));
  const dfxEx = joinSigned(place(eEx, restEx(d)));
  const mine = `${c.sign() < 0 ? '-' : ''}${bodyTex(c.abs())}`;
  const rewrite =
    style === 'mas'
      ? r`e^{x+${a}} = ${ePow(a)}\,e^{x}`
      : style === 'menos'
        ? r`e^{x-${a}} = e^{-${a}}\,e^{x}`
        : r`\frac{e^{x}}{${ePow(a)}} = e^{-${a}}\,e^{x}`;
  const coefExpr = ex.coef(c, sh === 1 ? 'e' : `e^(${sh})`);
  return {
    variant: 'desplazada',
    statement: r`Deriva $f(x) = ${fx}$.`,
    answer: ans.expr(dfxEx),
    oracle: { kind: 'derivative', f: fxEx },
    seconds: level === 1 ? 50 : level === 2 ? 75 : 100,
    hints: [
      r`No necesitas reglas nuevas: por las leyes de los exponentes, $${rewrite}$, y $${ePow(sh)}$ es un número fijo.`,
      r`Ese número fijo es un coeficiente más: se queda al derivar, y $e^{x}$ sigue siendo $e^{x}$.`,
    ],
    solution: [
      step(
        r`Separa el exponente con las leyes de los exponentes: lo que no depende de $x$ queda como un número fijo que multiplica a $e^{x}$.`,
        r`${mine} = ${fmt.coef(c, `${ePow(sh)}`)}\,e^{x}`,
        { prompt: r`Escrito como (número)$\cdot e^{x}$, ¿cuánto vale el número que multiplica a $e^{x}$? (escribe e como e)`, answer: ans.exact(coefExpr) },
      ),
      step(
        r`Como $${ePow(sh)}$ es un número, el término es un múltiplo constante de $e^{x}$ y su derivada es el mismo término.`,
        r`\left(${mine}\right)' = ${mine}`,
      ),
      ...(pts.length
        ? [step(r`Deriva el resto con la regla de la potencia.`, alignedRows(pts.map((t): [string, string] => [r`\left(${termTex(t)}\right)'`, termTex(dTerm(t))])))]
        : []),
      step(r`Junta los resultados.`, r`f'(x) = ${dfx}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'reglas-derivacion/exponencial-natural',

  lesson: {
    intro: r`La función exponencial natural $e^{x}$ es especial: su derivada es ella misma, $\frac{d}{dx}e^{x} = e^{x}$. Dicho con la gráfica, en cada punto la pendiente de la tangente es igual a la altura de la curva. Con esta regla y las de suma y múltiplo ya puedes derivar expresiones como $3e^{x} - 2x^{4}$. Cuidado con no confundir $e^{x}$ (la variable en el exponente) con $x^{e}$ (la variable en la base): se derivan de maneras muy distintas.`,

    visual: {
      text: r`En la primera gráfica, la curva \azul{azul} es $e^{x}$. En $x = 0$ la altura es $1$ y la tangente \verde{verde} tiene pendiente $1$; en $x = 1$ la altura es $e \approx 2.72$ y la tangente \naranja{naranja} tiene pendiente $e$. Altura y pendiente siempre coinciden: por eso la derivada de $e^{x}$ es $e^{x}$.

La tabla compara los casos que más se confunden: con la variable en el \azul{exponente}, en la \rojo{base}, o sin variable (una constante).`,
      figures: [
        {
          figure: graph({
            x: [-2.5, 2.5],
            y: [-1, 8],
            fns: [
              { expr: 'e^x', color: 'azul', label: r`e^{x}` },
              { expr: 'x + 1', color: 'verde', dashed: true },
              { expr: 'e*x', color: 'naranja', dashed: true },
            ],
            points: [
              { x: 0, y: 1, color: 'rojo', label: r`(0, 1)` },
              { x: 1, y: 'e', color: 'rojo', label: r`(1, e)` },
            ],
            alt: 'Curva azul de la exponencial natural con dos rectas tangentes punteadas: una verde en el punto cero coma uno con pendiente uno y una naranja en el punto uno coma e con pendiente e.',
          }),
          caption: r`En cada punto, la pendiente de la tangente es igual a la altura de la curva: $1$ en $x = 0$ y $e$ en $x = 1$.`,
        },
        {
          figure: table({
            headers: [r`$f(x)$`, r`$f'(x)$`, r`Por qué`],
            rows: [
              [r`$\azul{e^{x}}$`, r`$\azul{e^{x}}$`, r`Variable en el exponente`],
              [r`$\rojo{x^{3}}$`, r`$\rojo{3x^{2}}$`, r`Variable en la base: regla de la potencia`],
              [r`$\rojo{x^{e}}$`, r`$\rojo{e\,x^{e-1}}$`, r`Variable en la base: $e$ es solo un número`],
              [r`$e^{3}$`, r`$0$`, r`Constante: no hay variable`],
            ],
            alt: 'Tabla con cuatro funciones y sus derivadas. La exponencial natural se deriva a sí misma, las potencias de equis usan la regla de la potencia y e al cubo, que es una constante, se deriva a cero.',
          }),
          caption: r`Mira dónde está la variable: en el exponente, en la base, o en ningún lado.`,
        },
      ],
    },

    auditory: {
      script:
        'La función exponencial natural, e elevada a equis, tiene una propiedad única: su derivada es ella misma. Si la derivas, no cambia. ' +
        'Piensa en la gráfica. En cada punto, qué tan inclinada está la curva es exactamente igual a qué tan alta está. Donde la curva vale uno, la pendiente es uno. Donde vale tres, la pendiente es tres. ' +
        'Así que la derivada de tres por e a la equis es tres por e a la equis. El número que multiplica se queda y la exponencial queda igual. ' +
        'Ahora, cuidado con dos trampas. Primera: e a la equis no se deriva con la regla de la potencia, porque la equis está arriba, en el exponente. Segunda: equis elevada a e sí es una potencia, porque la equis está abajo, en la base, y e es solo un número. Se deriva como e por equis a la e menos uno. ' +
        'Y e al cubo, sin equis, es un número fijo: su derivada es cero.',
      mnemonic: 'La exponencial natural es su propia derivada: no cambia al derivarla.',
      selfTalk: '¿Cómo le explicarías a un amigo la diferencia entre derivar e a la equis y derivar equis a la e, y por qué una cambia y la otra no?',
    },

    reading: {
      text: r`**Teorema.** La función $f(x) = e^{x}$ es derivable en todo $\R$ y

$$\frac{d}{dx}\,e^{x} = e^{x}.$$

Junto con las reglas de la suma y del múltiplo constante, $\frac{d}{dx}\left(c\,e^{x}\right) = c\,e^{x}$.

**Procedimiento.**

1. Clasifica cada término: ¿la variable está en el exponente (como $e^{x}$), en la base (como $x^{n}$) o no aparece (constante)?
2. Deriva $e^{x}$ dejándolo igual y conservando su coeficiente.
3. Deriva las potencias de $x$ con la regla de la potencia; las constantes dan $0$.
4. Junta los resultados.

**Notas.**

- $x^{e}$ es una potencia con exponente constante $e \approx 2.718$: su derivada es $e\,x^{e-1}$ (para $x > 0$). No es $e^{x}$.
- $e^{3}$, $e^{-1}$ o $\pi^{e}$ son números: su derivada es $0$.
- Por las leyes de los exponentes, $e^{x+a} = e^{a}\,e^{x}$, así que $\frac{d}{dx}e^{x+a} = e^{x+a}$ (aquí $e^{a}$ es un coeficiente).
- La función $e^{x}$ nunca vale cero ni es negativa, y todas sus derivadas son iguales a $e^{x}$.`,
      terms: [
        { term: 'Número e', def: r`Constante irracional $e \approx 2.71828$, la base de la exponencial natural.` },
        { term: 'Exponencial natural', def: r`La función $f(x) = e^{x}$, que coincide con su derivada.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $a$ para elegir un punto sobre la curva $y = e^{x}$ y mira la tangente verde. **Predice** antes de mover: si el punto sube, ¿la pendiente de la tangente aumentará o disminuirá? Compara las dos lecturas (altura y pendiente) en al menos cinco valores de $a$. ¿Qué observas? ¿Qué pendiente tiene la tangente cuando $a = 0$? ¿Existe algún valor de $a$ para el que la tangente sea horizontal?`,
      explore: {
        params: [{ name: 'a', label: 'a', min: -2, max: 2, step: 0.5, value: 0 }],
        graph: graph({
          x: [-3, 2.5],
          y: [-2, 8],
          fns: [
            { expr: 'e^x', color: 'azul', label: r`e^{x}` },
            { expr: 'e^a*(x - a) + e^a', color: 'verde', dashed: true },
          ],
          points: [{ x: 'a', y: 'e^a', color: 'rojo' }],
          alt: 'Curva azul de la exponencial natural con un punto rojo que se desplaza sobre ella y la recta tangente verde punteada en ese punto.',
        }),
        readouts: [
          { label: r`Altura de la curva, $e^{a}$`, expr: 'e^a', decimals: 3 },
          { label: r`Pendiente de la tangente`, expr: 'e^a', decimals: 3 },
        ],
        prompt: r`Mueve $a$: la altura del punto \rojo{rojo} y la pendiente de la tangente \verde{verde} son siempre el mismo número.`,
      },
    },

    formulas: [r`\frac{d}{dx}\,e^{x} = e^{x}`, r`\frac{d}{dx}\left(c\,e^{x}\right) = c\,e^{x}`, r`\frac{d}{dx}\,e^{k} = 0`, r`e^{x+a} = e^{a}\,e^{x}`],

    mistakes: [
      {
        wrong: r`$\left(e^{x}\right)' = x\,e^{x-1}$`,
        right: r`$\left(e^{x}\right)' = e^{x}$`,
        why: r`La regla de la potencia es para $x^{n}$, con la variable en la base. En $e^{x}$ la variable está en el exponente y la derivada es la misma función.`,
      },
      {
        wrong: r`$\left(x^{e}\right)' = x^{e}$`,
        right: r`$\left(x^{e}\right)' = e\,x^{e-1}$`,
        why: r`Aquí la variable está en la base y $e$ es solo un exponente constante, así que se usa la regla de la potencia. La función que no cambia es $e^{x}$, no $x^{e}$.`,
      },
      {
        wrong: r`$\left(e^{3}\right)' = e^{3}$`,
        right: r`$\left(e^{3}\right)' = 0$`,
        why: r`$e^{3}$ es un número (aprox. $20.09$), no una función de $x$. La derivada de cualquier constante es $0$.`,
      },
    ],

    realWorld: r`Cuando una cantidad crece a un ritmo proporcional a su tamaño, como una población de bacterias en condiciones ideales o el dinero con interés compuesto continuo, se modela con exponenciales; esta regla es el primer paso para estudiarlas.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'en-un-punto':
        return enUnPunto(rng, level);
      case 'trampas':
        return trampas(rng, level);
      case 'desplazada':
        return desplazada(rng, level);
      default:
        return suma(rng, level);
    }
  },
});
