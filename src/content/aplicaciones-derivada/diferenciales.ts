/**
 * Diferenciales: dy = f′(x) dx, comparación con Δy, errores propagados y errores relativos.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { substTex } from './_aplicaciones-derivada';

const VARIANTS = ['expresion-dy', 'dy-vs-delta', 'error-propagado', 'error-relativo'] as const;
type Variant = (typeof VARIANTS)[number];

const dec = (x: number, d: number): number => Math.round(x * 10 ** d) / 10 ** d;

/** Evalúa un polinomio en un número decimal (con coeficientes racionales). */
function evalPoly(p: Poly, x: number): number {
  let s = 0;
  for (let k = 0; k <= p.degree; k++) s += p.coef(k).toNumber() * x ** k;
  return s;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: escribir dy                                                    */
/* -------------------------------------------------------------------------- */

interface DyCase {
  fTex: string;
  fEx: string;
  dfTex: string;
  dfEx: string;
  why: string;
}

function dyCase(rng: Rng, level: Level): DyCase {
  if (level === 1) {
    const q = rng.bool(0.5)
      ? Poly.of(rng.intNZ(-4, 4), rng.int(-5, 5), rng.int(-6, 6))
      : Poly.of(rng.intNZ(-3, 3), rng.int(-4, 4), rng.int(-5, 5), rng.int(-6, 6));
    return {
      fTex: q.toLatex('x'),
      fEx: q.toExpr('x'),
      dfTex: q.deriv().toLatex('x'),
      dfEx: q.deriv().toExpr('x'),
      why: r`Deriva término a término con la regla de la potencia.`,
    };
  }
  if (level === 2) {
    const k = rng.int(2, 6);
    const kind = rng.pick(['sen', 'exp', 'raiz', 'ln'] as const);
    if (kind === 'sen')
      return { fTex: r`\sen\left(${k}x\right)`, fEx: `sin(${k}x)`, dfTex: r`${k}\cos\left(${k}x\right)`, dfEx: `${k}cos(${k}x)`, why: r`Usa la regla de la cadena: la derivada de $\sen u$ es $\cos u\cdot u'$.` };
    if (kind === 'exp')
      return { fTex: r`e^{${k}x}`, fEx: `e^(${k}x)`, dfTex: r`${k}e^{${k}x}`, dfEx: `${k}e^(${k}x)`, why: r`Usa la regla de la cadena: la derivada de $e^{u}$ es $e^{u}\cdot u'$.` };
    if (kind === 'raiz')
      return { fTex: r`\sqrt{${k}x + 1}`, fEx: `sqrt(${k}x + 1)`, dfTex: r`\frac{${k}}{2\sqrt{${k}x + 1}}`, dfEx: `${k}/(2sqrt(${k}x + 1))`, why: r`Escribe la raíz como potencia $\tfrac{1}{2}$ y usa la regla de la cadena.` };
    return { fTex: r`\ln\left(x^{2} + ${k}\right)`, fEx: `ln(x^2 + ${k})`, dfTex: r`\frac{2x}{x^{2} + ${k}}`, dfEx: `2x/(x^2 + ${k})`, why: r`Usa la regla de la cadena: la derivada de $\ln u$ es $\dfrac{u'}{u}$.` };
  }
  const k = rng.int(2, 5);
  const kind = rng.pick(['prod', 'coc', 'cad'] as const);
  if (kind === 'prod')
    return { fTex: r`x^{2}e^{${k}x}`, fEx: `x^2*e^(${k}x)`, dfTex: r`e^{${k}x}\left(${k}x^{2} + 2x\right)`, dfEx: `e^(${k}x)*(${k}x^2 + 2x)`, why: r`Usa la regla del producto: $(uv)' = u'v + uv'$.` };
  if (kind === 'coc')
    return { fTex: r`\frac{x}{x^{2} + ${k}}`, fEx: `x/(x^2 + ${k})`, dfTex: r`\frac{${k} - x^{2}}{\left(x^{2} + ${k}\right)^{2}}`, dfEx: `(${k} - x^2)/(x^2 + ${k})^2`, why: r`Usa la regla del cociente: $\left(\frac{u}{v}\right)' = \frac{u'v - uv'}{v^{2}}$.` };
  return { fTex: r`\left(x^{2} + ${k}x\right)^{3}`, fEx: `(x^2 + ${k}x)^3`, dfTex: r`3\left(x^{2} + ${k}x\right)^{2}(2x + ${k})`, dfEx: `3(x^2 + ${k}x)^2*(2x + ${k})`, why: r`Usa la regla de la cadena: potencia 3 por la derivada de lo de adentro.` };
}

function expresionDy(rng: Rng, level: Level): Problem {
  const c = dyCase(rng, level);
  return {
    variant: 'expresion-dy',
    statement: r`Si $y = ${c.fTex}$, el diferencial de $y$ es $dy = g(x)\,dx$. Halla $g(x)$, es decir, la expresión que multiplica a $dx$.`,
    answer: ans.expr(c.dfEx),
    oracle: { kind: 'derivative', f: c.fEx },
    seconds: level === 1 ? 70 : level === 2 ? 100 : 130,
    hints: [r`El diferencial se obtiene así: $dy = f'(x)\,dx$. Solo necesitas la derivada de $f$.`, c.why],
    solution: [
      step(r`El diferencial de $y = f(x)$ es la derivada multiplicada por $dx$.`, r`dy = f'(x)\,dx`),
      step(c.why, r`f'(x) = ${c.dfTex}`, { prompt: r`¿Cuál es $f'(x)$?`, answer: ans.expr(c.dfEx) }),
      step(r`Escribe el resultado multiplicando por $dx$.`, r`dy = ${level === 3 ? `\\left(${c.dfTex}\\right)` : `\\left(${c.dfTex}\\right)`}\,dx`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: dy frente a Δy                                                 */
/* -------------------------------------------------------------------------- */

function dyVsDelta(rng: Rng, level: Level): Problem {
  const deg = level === 3 ? 3 : 2;
  const co = deg === 3 ? [rng.pick([1, 2, -1]), rng.int(-3, 3), rng.int(-5, 5), rng.int(-6, 6)] : [rng.intNZ(-3, 3), rng.int(-5, 5), rng.int(-6, 6)];
  const p = Poly.of(...co);
  let x0 = rng.int(1, level === 1 ? 4 : 5);
  while (p.deriv().eval(x0).isZero()) x0++;
  const dx = rng.pick(level === 1 ? [0.1, 0.2, 0.5, -0.1] : [0.1, 0.2, -0.1, -0.2, 0.05, -0.05, 0.5]);
  const x1 = dec(x0 + dx, 3);
  const fpx0 = p.deriv().eval(x0);
  const fx0 = evalPoly(p, x0);
  const fx1 = dec(evalPoly(p, x1), 6);
  const dy = dec(fpx0.toNumber() * dx, 6);
  const dYreal = dec(fx1 - fx0, 6);
  return {
    variant: 'dy-vs-delta',
    statement: r`Sea $y = ${p.toLatex('x')}$. Calcula, para $x = ${x0}$ y $dx = \Delta x = ${fmt.num(dx)}$, el diferencial $dy$ y el cambio real $\Delta y$.`,
    answer: ans.multi([
      [r`$dy =$`, ans.num(dy)],
      [r`$\Delta y =$`, ans.num(dYreal)],
    ]),
    oracle: [
      { kind: 'value', expr: `(${fpx0.toExpr()})*(${dx})`, part: 0 },
      { kind: 'value', expr: `(${p.toExpr('x')}) - (${fx0})`, at: { x: x1 }, part: 1 },
    ],
    calc: true,
    seconds: level === 1 ? 120 : level === 2 ? 150 : 190,
    hints: [r`Para $dy$ usa $dy = f'(x)\,dx$. Para $\Delta y$ usa $\Delta y = f(x + \Delta x) - f(x)$.`, r`Evalúa $f$ en $x + \Delta x = ${fmt.num(x1)}$ y en $x = ${x0}$.`],
    solution: [
      step(r`El diferencial es $dy = f'(x)\,dx$, y el cambio real es $\Delta y = f(x + \Delta x) - f(x)$.`),
      step(r`Deriva $f$ y evalúa en $x = ${x0}$.`, r`f'(x) = ${p.deriv().toLatex('x')},\qquad f'(${x0}) = ${substTex(p.deriv(), x0)} = ${fmt.num(fpx0)}`, { prompt: r`¿Cuánto vale $f'(${x0})$?`, answer: ans.frac(fpx0) }),
      step(r`Multiplica por $dx = ${fmt.num(dx)}$.`, r`dy = ${fmt.num(fpx0)}\cdot ${fmt.paren(dx)} = ${fmt.num(dy)}`),
      step(r`Calcula $f$ en los dos valores de $x$.`, r`f(${x0}) = ${substTex(p, x0)} = ${fmt.num(fx0)},\qquad f(${fmt.num(x1)}) = ${fmt.num(fx1)}`),
      step(r`Resta para obtener el cambio real y compara: $dy$ es una buena aproximación de $\Delta y$ porque $dx$ es pequeño.`, r`\Delta y = ${fmt.num(fx1)} - ${fmt.paren(fx0)} = ${fmt.num(dYreal)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: error propagado (absoluto)                                     */
/* -------------------------------------------------------------------------- */

type Shape = 'cuadrado' | 'cubo' | 'circulo' | 'esfera-vol' | 'esfera-area';

const UNIT = ['cm', 'm', 'mm'] as const;

function errorPropagado(rng: Rng, level: Level): Problem {
  const shape: Shape = level === 1 ? rng.pick(['cuadrado', 'cubo']) : level === 2 ? rng.pick(['circulo', 'esfera-vol', 'cubo']) : rng.pick(['esfera-vol', 'esfera-area', 'circulo']);
  const u = rng.pick(UNIT);
  const side = rng.int(level === 1 ? 4 : 5, level === 1 ? 20 : 30);
  const ds = rng.pick([0.1, 0.2, 0.5, 0.05, 0.02]);
  const dsF = Frac.from(ds);
  const sTxt = `${side}\\text{ ${u}}`;
  const dsTex = `${fmt.num(ds)}\\text{ ${u}}`;
  const u2 = `\\text{${u}}^{2}`;
  const u3 = `\\text{${u}}^{3}`;
  const sq = (k: 2 | 3) => (k === 2 ? `${u}²` : `${u}³`);

  let thing: string;
  let formula: string;
  let deriv: string;
  let coefTex: string; // sustitución en la derivada
  let valueTex: string;
  let answer;
  let oracleExpr: string;
  let magnitude: Frac; // coeficiente (sin π)
  let withPi = false;
  let unitTxt: string;
  let unitTex: string;
  switch (shape) {
    case 'cuadrado':
      thing = `el lado de un cuadrado mide ${side} ${u} con un error máximo de ${fmt.num(ds)} ${u}. Estima el error máximo al calcular el área`;
      formula = 'A = x^{2}'; deriv = 'dA = 2x\\,dx'; magnitude = Frac.of(2 * side).mul(dsF); unitTxt = sq(2); unitTex = u2;
      coefTex = `2(${side})(${fmt.num(ds)})`; oracleExpr = `2*${side}*${ds}`; break;
    case 'cubo':
      thing = `la arista de un cubo mide ${side} ${u} con un error máximo de ${fmt.num(ds)} ${u}. Estima el error máximo al calcular el volumen`;
      formula = 'V = x^{3}'; deriv = 'dV = 3x^{2}\\,dx'; magnitude = Frac.of(3 * side * side).mul(dsF); unitTxt = sq(3); unitTex = u3;
      coefTex = `3(${side})^{2}(${fmt.num(ds)})`; oracleExpr = `3*${side}^2*${ds}`; break;
    case 'circulo':
      thing = `el radio de un círculo mide ${side} ${u} con un error máximo de ${fmt.num(ds)} ${u}. Estima el error máximo al calcular el área`;
      formula = 'A = \\pi r^{2}'; deriv = 'dA = 2\\pi r\\,dr'; magnitude = Frac.of(2 * side).mul(dsF); withPi = true; unitTxt = sq(2); unitTex = u2;
      coefTex = `2\\pi(${side})(${fmt.num(ds)})`; oracleExpr = `2*pi*${side}*${ds}`; break;
    case 'esfera-vol':
      thing = `el radio de una esfera mide ${side} ${u} con un error máximo de ${fmt.num(ds)} ${u}. Estima el error máximo al calcular el volumen`;
      formula = 'V = \\tfrac{4}{3}\\pi r^{3}'; deriv = 'dV = 4\\pi r^{2}\\,dr'; magnitude = Frac.of(4 * side * side).mul(dsF); withPi = true; unitTxt = sq(3); unitTex = u3;
      coefTex = `4\\pi(${side})^{2}(${fmt.num(ds)})`; oracleExpr = `4*pi*${side}^2*${ds}`; break;
    default:
      thing = `el radio de una esfera mide ${side} ${u} con un error máximo de ${fmt.num(ds)} ${u}. Estima el error máximo al calcular su área superficial`;
      formula = 'S = 4\\pi r^{2}'; deriv = 'dS = 8\\pi r\\,dr'; magnitude = Frac.of(8 * side).mul(dsF); withPi = true; unitTxt = sq(2); unitTex = u2;
      coefTex = `8\\pi(${side})(${fmt.num(ds)})`; oracleExpr = `8*pi*${side}*${ds}`; break;
  }
  void sTxt;
  void dsTex;
  const varName = shape === 'cuadrado' || shape === 'cubo' ? 'x' : 'r';
  const dvar = `d${varName}`;
  void dvar;
  if (withPi) {
    answer = ans.exact(ex.pi(magnitude.n, magnitude.d), { unit: unitTxt });
    valueTex = fmt.pi(magnitude.n, magnitude.d);
  } else {
    answer = ans.num(magnitude.toNumber(), { unit: unitTxt });
    valueTex = fmt.num(magnitude.toNumber());
  }
  const diffTex = shape === 'cuadrado' || shape === 'cubo' ? 'dx' : 'dr';
  return {
    variant: 'error-propagado',
    statement: r`En una medición, ${thing}. Usa diferenciales${withPi ? ' y deja el resultado en términos de $\\pi$' : ''}.`,
    answer,
    oracle: { kind: 'value', expr: oracleExpr },
    seconds: level === 1 ? 100 : 140,
    hints: [r`Escribe la fórmula de la cantidad que calculas ($${formula}$) y su diferencial.`, r`El error máximo en la medida es $${diffTex} = ${fmt.num(ds)}$ ${u}; sustitúyelo con el valor medido.`],
    solution: [
      step(r`Escribe la fórmula que relaciona la cantidad medida con la que calculas.`, r`${formula}`),
      step(r`Calcula el diferencial: deriva y multiplica por ${'$' + diffTex + '$'}. Ese diferencial estima el error propagado.`, r`${deriv}`),
      step(r`Sustituye el valor medido y el error máximo $${diffTex} = ${fmt.num(ds)}$.`, r`${coefTex}`),
      step(r`Calcula y escribe la unidad.`, r`${deriv.slice(0, 2)} = ${valueTex}\ ${unitTex}`, withPi ? { prompt: r`¿Cuánto vale el coeficiente que multiplica a $\pi$?`, answer: ans.frac(magnitude) } : { prompt: r`¿Cuánto vale el producto $${coefTex.replace(/\\pi/g, '')}$?`, answer: ans.num(magnitude.toNumber()) }),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: error relativo                                                 */
/* -------------------------------------------------------------------------- */

const REL = [
  { name: 'área de un cuadrado de lado', formula: 'A = x^{2}', rel: r`\frac{dA}{A} = \frac{2x\,dx}{x^{2}} = 2\,\frac{dx}{x}`, n: 2, q: 'del área', v: 'lado' },
  { name: 'área de un círculo de radio', formula: r`A = \pi r^{2}`, rel: r`\frac{dA}{A} = \frac{2\pi r\,dr}{\pi r^{2}} = 2\,\frac{dr}{r}`, n: 2, q: 'del área', v: 'radio' },
  { name: 'volumen de un cubo de arista', formula: 'V = x^{3}', rel: r`\frac{dV}{V} = \frac{3x^{2}\,dx}{x^{3}} = 3\,\frac{dx}{x}`, n: 3, q: 'del volumen', v: 'arista' },
  { name: 'volumen de una esfera de radio', formula: r`V = \tfrac{4}{3}\pi r^{3}`, rel: r`\frac{dV}{V} = \frac{4\pi r^{2}\,dr}{\tfrac{4}{3}\pi r^{3}} = 3\,\frac{dr}{r}`, n: 3, q: 'del volumen', v: 'radio' },
] as const;

function errorRelativo(rng: Rng, level: Level): Problem {
  const c = rng.pick(level === 1 ? REL.slice(0, 3) : REL);
  const x = rng.pick([10, 20, 25, 40, 50, 8, 5]);
  const inverse = level === 3 && rng.bool(0.5);
  if (inverse) {
    const tol = rng.pick([2, 3, 4, 6, 9, 10, 12].filter((t) => t % c.n === 0));
    const pct = tol / c.n;
    const art = c.v === 'arista' ? 'la' : 'el';
    const ofV = c.v === 'arista' ? `de la ${c.v}` : `del ${c.v}`;
    const symI = c.v === 'radio' ? 'r' : 'x';
    return {
      variant: 'error-relativo',
      statement: r`Se calcula el ${c.name} $${symI}$ a partir de una medición ${ofV}. El error relativo ${c.q} calculado no debe pasar de $${tol}\%$. Usa diferenciales para hallar el **máximo error relativo permitido en ${art} ${c.v}**, en porcentaje.`,
      answer: ans.num(pct, { unit: '%' }),
      oracle: { kind: 'value', expr: `${tol}/${c.n}` },
      seconds: 120,
      hints: [r`Primero encuentra la relación entre el error relativo de la cantidad calculada y el ${ofV}.`, r`Despeja el error relativo dividiendo entre ${c.n}.`],
      solution: [
        step(r`Escribe la fórmula.`, c.formula),
        step(r`Calcula el error relativo con diferenciales: divide el diferencial $dQ$ entre la cantidad $Q$.`, c.rel, { prompt: r`En el error relativo ${c.q}, ¿por cuánto se multiplica el error relativo ${ofV}?`, answer: ans.num(c.n) }),
        step(r`Impón la condición: ${c.n} veces el error relativo ${ofV} no pasa de $${tol}\%$.`, r`${c.n}\cdot \frac{d${symI}}{${symI}} \le ${tol}\%`),
        step(r`Despeja.`, r`\frac{d${symI}}{${symI}} \le \frac{${tol}\%}{${c.n}} = ${pct}\%`),
      ],
    };
  }
  const dx = rng.pick([0.1, 0.2, 0.5, 1, 0.25].filter((d) => (d / x) * 100 * 100 === Math.round((d / x) * 100 * 100)));
  const pctX = dec((dx / x) * 100, 4);
  const pct = dec(pctX * c.n, 4);
  const sym = c.v === 'radio' ? 'r' : 'x';
  return {
    variant: 'error-relativo',
    statement: r`Se calcula el ${c.name} $${sym}$. Al medir ${c.v === 'arista' ? 'la' : 'el'} ${c.v} se obtiene $${sym} = ${x}$ cm, con un error máximo de $${fmt.num(dx)}$ cm. Usa diferenciales para estimar el **error relativo** ${c.q} (en porcentaje).`,
    answer: ans.num(pct, { unit: '%' }),
    oracle: { kind: 'value', expr: `${c.n}*${dx}/${x}*100` },
    calc: true,
    seconds: level === 1 ? 110 : 140,
    hints: [r`El error relativo de una cantidad $Q$ es $\dfrac{dQ}{Q}$.`, r`Calcula $\dfrac{dQ}{Q}$ simplificando: te queda un número por $\dfrac{d${sym}}{${sym}}$.`],
    solution: [
      step(r`Escribe la fórmula de la cantidad que calculas.`, c.formula),
      step(r`Calcula el error relativo: divide el diferencial entre la cantidad.`, c.rel, { prompt: r`En el error relativo $\frac{d${c.formula[0]}}{${c.formula[0]}}$, ¿por cuánto se multiplica $\frac{d${sym}}{${sym}}$?`, answer: ans.num(c.n) }),
      step(r`Sustituye $d${sym} = ${fmt.num(dx)}$ y $${sym} = ${x}$.`, r`\frac{d${sym}}{${sym}} = \frac{${fmt.num(dx)}}{${x}} = ${fmt.num(dec(dx / x, 6))}`),
      step(r`Multiplica por ${c.n} y pasa a porcentaje (por 100).`, r`${c.n}\cdot ${fmt.num(dec(dx / x, 6))} = ${fmt.num(dec((dx / x) * c.n, 6))} \;\Rightarrow\; ${fmt.num(pct)}\%`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'aplicaciones-derivada/diferenciales',

  lesson: {
    intro: r`Cuando $x$ cambia una cantidad pequeña $dx$, el valor de $y = f(x)$ cambia en $\Delta y$, que a veces es difícil de calcular. El **diferencial** $dy = f'(x)\,dx$ es el cambio que tendría $y$ si siguiera la recta tangente: casi siempre es muy parecido a $\Delta y$ y mucho más fácil de obtener. Sirve para estimar cambios y para saber cuánto se propaga un error de medición.`,

    visual: {
      text: r`En la gráfica de $\azul{f(x) = x^{2}}$ pasamos de $x = 1$ a $x = 1.5$, así que $dx = 0.5$. La curva sube \azul{$\Delta y = 1.25$}, el cambio **real**. La recta tangente (\rojo{roja}) sube \rojo{$dy = f'(1)\,dx = 2(0.5) = 1$}. La diferencia es pequeña y se achica más cuanto menor sea $dx$. Por eso, para cambios pequeños, usamos $dy$ en lugar de $\Delta y$.`,
      figures: [
        {
          figure: graph({
            x: [0, 2.5],
            y: [0, 5],
            fns: [
              { expr: 'x^2', color: 'azul', label: r`f(x) = x^{2}` },
              { expr: '1 + 2(x - 1)', color: 'rojo', label: r`\text{tangente en } x = 1` },
            ],
            points: [
              { x: 1, y: 1, color: 'verde', label: r`(1, 1)` },
              { x: 1.5, y: 2.25, color: 'azul', label: r`\Delta y = 1.25` },
              { x: 1.5, y: 2, color: 'rojo', label: r`dy = 1` },
            ],
            alt: 'Parábola azul y su tangente roja en el punto uno coma uno. En equis igual a uno punto cinco, la curva está en dos punto veinticinco y la tangente en dos; la diferencia es el error de la aproximación.',
          }),
          caption: r`\rojo{$dy$} sube sobre la tangente; \azul{$\Delta y$} sube sobre la curva.`,
        },
        {
          figure: table({
            headers: [r`$dx$`, r`$dy$`, r`$\Delta y$`, r`$\Delta y - dy$`],
            rows: [
              ['1', '2', '3', '1'],
              ['0.5', '1', '1.25', '0.25'],
              ['0.1', '0.2', '0.21', '0.01'],
              ['0.01', '0.02', '0.0201', '0.0001'],
            ],
            alt: 'Tabla para x al cuadrado en x igual a uno: mientras dx se hace más pequeño, la diferencia entre el cambio real y el diferencial se hace mucho más pequeña.',
          }),
          caption: r`Mientras menor sea $dx$, más cerca están $dy$ y $\Delta y$.`,
        },
      ],
    },

    auditory: {
      script:
        'Cuando una cantidad cambia un poquito, hay dos formas de medir cuánto cambió la otra. La primera es el cambio real: calculas la función en el valor nuevo, le restas el valor viejo, y listo. A eso se le llama delta ye. A veces es un cálculo muy pesado. ' +
        'La segunda es el diferencial, que se escribe de ye. Es la derivada por el cambio pequeño en equis: de ye es igual a efe prima de equis, por de equis. Es el cambio que tendrías si, en lugar de seguir la curva, siguieras la recta tangente. ' +
        'Y lo bueno es que son casi iguales cuando el cambio es pequeño. Por eso el diferencial sirve para estimar errores. Si mides el lado de un cuadrado y te equivocas por un poquito, el error en el área es aproximadamente dos veces el lado, por ese poquito. ' +
        'También puedes medir el error relativo: el cambio entre el valor total. Para el área de un círculo, el error relativo es el doble del error relativo del radio.',
      mnemonic: 'La derivada por el cambio pequeño: d-y es efe prima por d-x.',
      selfTalk: 'Explica con tus palabras por qué el diferencial es casi igual al cambio real cuando el cambio es muy pequeño.',
    },

    reading: {
      text: r`**Definición.** Sea $y = f(x)$ derivable. El **diferencial** de $x$ es $dx = \Delta x$ (un incremento cualquiera) y el **diferencial** de $y$ es

$$dy = f'(x)\,dx.$$

El cambio real de $y$ es $\Delta y = f(x + \Delta x) - f(x)$. Para $dx$ pequeño, $\Delta y \approx dy$; es la misma idea que la linealización, pues $f(x + dx) \approx f(x) + dy$.

**Errores propagados.** Si una medición $x$ tiene un error $dx$ y calculas $y = f(x)$, entonces:

- **error absoluto** estimado: $dy = f'(x)\,dx$;
- **error relativo**: $\dfrac{dy}{y}$; y en porcentaje, $\dfrac{dy}{y}\cdot 100\%$.

**Ejemplos de error relativo.** Para $V = x^{3}$: $\dfrac{dV}{V} = 3\,\dfrac{dx}{x}$. Para $A = \pi r^{2}$: $\dfrac{dA}{A} = 2\,\dfrac{dr}{r}$. En general, para $y = x^{n}$: $\dfrac{dy}{y} = n\,\dfrac{dx}{x}$.

**Procedimiento.**

1. Escribe la fórmula que relaciona la cantidad medida con la calculada.
2. Calcula el diferencial $dy = f'(x)\,dx$.
3. Sustituye el valor medido y el error $dx$, y escribe unidades.

Recuerda: $dy$ es una **estimación**; usa $\Delta y$ si necesitas el valor exacto.`,
      terms: [
        { term: 'Diferencial', def: r`$dy = f'(x)\,dx$: cambio de $y$ siguiendo la recta tangente.` },
        { term: 'Error absoluto', def: r`Estimación $dy$ del error que se propaga al calcular $y$.` },
        { term: 'Error relativo', def: r`El cociente $dy/y$; en porcentaje, $\frac{dy}{y}\cdot 100\%$.` },
      ],
    },

    kinesthetic: {
      activity: r`Explora cuánto se parecen $dy$ y $\Delta y$ para $f(x) = x^{2}$ en $x = 1$. 1) **Predice**: si $dx$ se hace diez veces más pequeño, ¿el error $\Delta y - dy$ se hará diez veces más pequeño? 2) Mueve $dx$ de $1$ a $0.1$ y a $0.01$ y mira el error. ¿Qué observas? 3) Pon $dx$ negativo: ¿$dy$ sigue siendo una buena estimación?`,
      explore: {
        params: [{ name: 'h', label: 'dx', min: -1, max: 1.5, step: 0.01, value: 0.5 }],
        graph: graph({
          x: [0, 3],
          y: [-1.5, 7],
          fns: [
            { expr: 'x^2', color: 'azul' },
            { expr: '1 + 2(x - 1)', color: 'rojo' },
          ],
          points: [
            { x: 1, y: 1, color: 'verde' },
            { x: '1 + h', y: '(1 + h)^2', color: 'azul' },
            { x: '1 + h', y: '1 + 2h', color: 'rojo' },
          ],
          alt: 'Parábola azul con su tangente roja en uno coma uno; dos puntos sobre la vertical x igual a uno más dx muestran la curva y la tangente.',
        }),
        readouts: [
          { label: r`$dy = f'(1)\,dx$`, expr: '2*h', decimals: 4 },
          { label: r`$\Delta y$ (real)`, expr: '(1 + h)^2 - 1', decimals: 4 },
          { label: r`Error $\Delta y - dy$`, expr: 'h^2', decimals: 4 },
        ],
        prompt: r`El punto \azul{azul} está en la curva; el \rojo{rojo}, en la tangente. Mira cómo cambia la distancia entre ellos al variar $dx$.`,
      },
    },

    formulas: [
      r`dy = f'(x)\,dx`,
      r`\Delta y = f(x + \Delta x) - f(x) \approx dy`,
      r`\text{error relativo} = \dfrac{dy}{y}`,
      r`y = x^{n} \Rightarrow \dfrac{dy}{y} = n\,\dfrac{dx}{x}`,
    ],

    mistakes: [
      {
        wrong: r`$dy = f'(x)$`,
        right: r`$dy = f'(x)\,dx$`,
        why: r`El diferencial es la derivada **por** $dx$. Sin $dx$ solo tienes la pendiente, no un cambio en $y$ ni un error con unidades.`,
      },
      {
        wrong: r`Confundir $dy$ con $\Delta y$ y pensar que siempre son iguales.`,
        right: r`$dy \approx \Delta y$, pero solo aproximadamente y para $dx$ pequeño.`,
        why: r`$dy$ sigue la tangente y $\Delta y$ sigue la curva. Se parecen más cuanto menor sea $dx$ (ver la tabla).`,
      },
      {
        wrong: r`Error relativo del volumen de un cubo: $\dfrac{dV}{V} = \dfrac{dx}{x}$`,
        right: r`$\dfrac{dV}{V} = 3\,\dfrac{dx}{x}$`,
        why: r`Al dividir $dV = 3x^{2}\,dx$ entre $V = x^{3}$ queda el factor 3. El error relativo se multiplica por el exponente.`,
      },
    ],

    realWorld: r`Un laboratorio mide un radio con cierto error y necesita saber qué tan confiable es el volumen que calcula con él. El diferencial da esa estimación sin repetir el cálculo completo.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'dy-vs-delta':
        return dyVsDelta(rng, level);
      case 'error-propagado':
        return errorPropagado(rng, level);
      case 'error-relativo':
        return errorRelativo(rng, level);
      default:
        return expresionDy(rng, level);
    }
  },
});
