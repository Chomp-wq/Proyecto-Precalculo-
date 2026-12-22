/**
 * Derivadas de arcsen, arccos y arctan con la regla de la cadena.
 * (No incluye arcsec, arccsc ni arccot.)
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';

const VARIANTS = ['arcsen-arccos', 'arctan', 'compuestas', 'en-un-punto'] as const;
type Variant = (typeof VARIANTS)[number];

type Dom = [number, number];
const sign = (neg: boolean): string => (neg ? '-' : '');

/* -------------------------------------------------------------------------- */
/*  Variante 1: arcsen y arccos de una función interior g(x)                   */
/* -------------------------------------------------------------------------- */

interface SinG {
  gTex: string;
  gEx: string;
  dgTex: string;
  dgEx: string;
  /** Resultado simplificado de arcsen: (± num)/den. */
  numTex: string;
  numEx: string;
  denTex: string;
  denEx: string;
  /** Verdadero si g'/√(1−g²) es negativo para arcsen. */
  neg: boolean;
  /** Paso de simplificación (texto y fórmula), si el resultado cambia al simplificar. */
  simpText: string;
  dom: Dom;
}

function sinEntry(rng: Rng, level: Level): SinG {
  const kind = level === 1 ? rng.pick(['ax', 'ax', 'x/a']) : level === 2 ? rng.pick(['ax', 'x/a', 'xk', 'xk']) : rng.pick(['xk', 'sqrt', 'exp', 'lin', 'lin']);
  if (kind === 'ax') {
    const a = rng.int(2, 5);
    return {
      gTex: `${a}x`, gEx: `${a}x`, dgTex: `${a}`, dgEx: `${a}`,
      numTex: `${a}`, numEx: `${a}`, denTex: r`\sqrt{1 - ${a * a}x^{2}}`, denEx: `sqrt(1 - ${a * a}x^2)`,
      neg: false,
      simpText: r`Desarrolla el cuadrado: $\left(${a}x\right)^{2} = ${a * a}x^{2}$.`,
      dom: [-0.8 / a, 0.8 / a],
    };
  }
  if (kind === 'x/a') {
    const a = rng.int(2, 5);
    return {
      gTex: r`\frac{x}{${a}}`, gEx: `x/${a}`, dgTex: r`\frac{1}{${a}}`, dgEx: `1/${a}`,
      numTex: '1', numEx: '1', denTex: r`\sqrt{${a * a} - x^{2}}`, denEx: `sqrt(${a * a} - x^2)`,
      neg: false,
      simpText: r`Escribe $1 - \frac{x^{2}}{${a * a}} = \frac{${a * a} - x^{2}}{${a * a}}$, saca la raíz del denominador ($\sqrt{${a * a}} = ${a}$) y cancela el $${a}$ con el $\frac{1}{${a}}$ del numerador.`,
      dom: [-0.8 * a, 0.8 * a],
    };
  }
  if (kind === 'xk') {
    const k = rng.int(2, 4);
    const dg = k === 2 ? '2x' : `${k}x^{${k - 1}}`;
    const dgE = k === 2 ? '2x' : `${k}x^${k - 1}`;
    return {
      gTex: `x^{${k}}`, gEx: `x^${k}`, dgTex: dg, dgEx: dgE,
      numTex: dg, numEx: dgE, denTex: r`\sqrt{1 - x^{${2 * k}}}`, denEx: `sqrt(1 - x^${2 * k})`,
      neg: false,
      simpText: r`Usa $\left(x^{${k}}\right)^{2} = x^{${2 * k}}$.`,
      dom: [-0.9, 0.9],
    };
  }
  if (kind === 'sqrt') {
    return {
      gTex: r`\sqrt{x}`, gEx: 'sqrt(x)', dgTex: r`\frac{1}{2\sqrt{x}}`, dgEx: '1/(2sqrt(x))',
      numTex: '1', numEx: '1', denTex: r`2\sqrt{x}\,\sqrt{1 - x}`, denEx: '2sqrt(x)*sqrt(1 - x)',
      neg: false,
      simpText: r`Como $\left(\sqrt{x}\right)^{2} = x$, el radical queda $\sqrt{1 - x}$, y el $2\sqrt{x}$ del numerador pasa multiplicando abajo.`,
      dom: [0.1, 0.9],
    };
  }
  if (kind === 'exp') {
    return {
      gTex: r`e^{x}`, gEx: 'e^x', dgTex: r`e^{x}`, dgEx: 'e^x',
      numTex: r`e^{x}`, numEx: 'e^x', denTex: r`\sqrt{1 - e^{2x}}`, denEx: 'sqrt(1 - e^(2x))',
      neg: false,
      simpText: r`Usa $\left(e^{x}\right)^{2} = e^{2x}$.`,
      dom: [-3, -0.1],
    };
  }
  // g lineal con 1 - g² = 4(x - x²): g = 2x - 1 o g = 1 - 2x.
  const up = rng.bool();
  return {
    gTex: up ? fmt.linear(2, -1, 'x') : fmt.linear(-2, 1, 'x'),
    gEx: up ? '2x - 1' : '1 - 2x',
    dgTex: up ? '2' : '-2',
    dgEx: up ? '2' : '-2',
    numTex: '1', numEx: '1', denTex: r`\sqrt{x - x^{2}}`, denEx: 'sqrt(x - x^2)',
    neg: !up,
    simpText: r`Desarrolla: $1 - \left(${up ? '2x - 1' : '1 - 2x'}\right)^{2} = 4x - 4x^{2} = 4\left(x - x^{2}\right)$, así que la raíz vale $2\sqrt{x - x^{2}}$ y el $2$ se cancela con el del numerador.`,
    dom: [0.05, 0.95],
  };
}

function arcSenCos(rng: Rng, level: Level): Problem {
  const cos = rng.bool();
  const g = sinEntry(rng, level);
  const fn = cos ? r`\arccos` : r`\arcsen`;
  const fnEx = cos ? 'acos' : 'asin';
  const negFinal = g.neg !== cos;
  const finalTex = `${sign(negFinal)}\\frac{${g.numTex}}{${g.denTex}}`;
  const finalEx = `${sign(negFinal)}(${g.numEx})/(${g.denEx})`;
  const subTex = `${cos ? '-' : ''}\\frac{${g.dgTex}}{\\sqrt{1 - \\left(${g.gTex}\\right)^{2}}}`;
  const formula = cos
    ? r`\left(\arccos u\right)' = -\frac{u'}{\sqrt{1 - u^{2}}}`
    : r`\left(\arcsen u\right)' = \frac{u'}{\sqrt{1 - u^{2}}}`;
  const dom = { x: g.dom };
  return {
    variant: 'arcsen-arccos',
    statement: r`Halla $f'(x)$ si $f(x) = ${fn}\left(${g.gTex}\right)$.`,
    answer: ans.expr(finalEx, { domain: dom }),
    oracle: { kind: 'derivative', f: `${fnEx}(${g.gEx})` },
    traps: [
      {
        answer: `${cos ? '-' : ''}1/sqrt(1 - (${g.gEx})^2)`,
        message: r`Falta la regla de la cadena: hay que multiplicar por la derivada de lo de adentro, $u' = ${g.dgTex}$.`,
      },
      ...(cos
        ? [{ answer: `${sign(g.neg)}(${g.numEx})/(${g.denEx})`, message: r`El signo: la derivada de $\arccos u$ es la de $\arcsen u$ **con signo contrario**.` }]
        : []),
    ],
    seconds: level === 1 ? 50 : level === 2 ? 70 : 100,
    hints: [
      r`Es una composición: la función exterior es ${cos ? r`$\arccos$` : r`$\arcsen$`} y la interior es $u = ${g.gTex}$. Usa $${formula}$.`,
      r`Calcula $u'$ y sustituye $u$ en $1 - u^{2}$; al final simplifica lo que se pueda.`,
    ],
    solution: [
      step(
        `Identifica la función exterior (${cos ? 'arcocoseno' : 'arcoseno'}) y la interior $u$.`,
        r`f(x) = ${fn}(u), \qquad u = ${g.gTex}`,
      ),
      step(
        (cos ? r`Escribe la regla de la cadena para $\arccos$ y calcula $u'$.` : r`Escribe la regla de la cadena para $\arcsen$ y calcula $u'$.`),
        r`${formula}, \qquad u' = ${g.dgTex}`,
        { prompt: r`¿Cuánto vale $u'$ si $u = ${g.gTex}$?`, answer: ans.expr(g.dgEx, { domain: dom }) },
      ),
      step(r`Sustituye $u$ y $u'$ en la fórmula.`, r`f'(x) = ${subTex}`),
      step(`${g.simpText} Queda:`, r`f'(x) = ${finalTex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: arctan de una función interior                                 */
/* -------------------------------------------------------------------------- */

interface TanG {
  gTex: string;
  gEx: string;
  dgTex: string;
  dgEx: string;
  finalTex: string;
  finalEx: string;
  /** Resultado de sustituir, antes de simplificar. */
  subTex: string;
  simpText: string;
  dom: Dom;
}

function tanEntry(rng: Rng, level: Level): TanG {
  const kind = level === 1 ? rng.pick(['ax', 'x/a']) : level === 2 ? rng.pick(['ax+b', 'ax+b', 'xk', 'exp', 'ax']) : rng.pick(['sqrt', 'inv', 'ln', 'xk', 'ax+b']);
  if (kind === 'ax') {
    const a = rng.int(2, 6);
    return {
      gTex: `${a}x`, gEx: `${a}x`, dgTex: `${a}`, dgEx: `${a}`,
      subTex: r`\frac{${a}}{1 + \left(${a}x\right)^{2}}`,
      finalTex: r`\frac{${a}}{1 + ${a * a}x^{2}}`, finalEx: `${a}/(1 + ${a * a}x^2)`,
      simpText: r`Desarrolla $\left(${a}x\right)^{2} = ${a * a}x^{2}$.`,
      dom: [-3, 3],
    };
  }
  if (kind === 'x/a') {
    const a = rng.int(2, 5);
    return {
      gTex: r`\frac{x}{${a}}`, gEx: `x/${a}`, dgTex: r`\frac{1}{${a}}`, dgEx: `1/${a}`,
      subTex: r`\frac{\frac{1}{${a}}}{1 + \left(\frac{x}{${a}}\right)^{2}}`,
      finalTex: r`\frac{${a}}{${a * a} + x^{2}}`, finalEx: `${a}/(${a * a} + x^2)`,
      simpText: r`Multiplica numerador y denominador por $${a * a}$: el numerador queda $${a}$ y el denominador $${a * a} + x^{2}$.`,
      dom: [-4, 4],
    };
  }
  if (kind === 'ax+b') {
    const a = rng.pick([2, 3, 4]);
    const b = rng.intNZ(-4, 4);
    const lin = fmt.linear(a, b, 'x');
    return {
      gTex: lin, gEx: ex.linear(a, b, 'x'), dgTex: `${a}`, dgEx: `${a}`,
      subTex: r`\frac{${a}}{1 + \left(${lin}\right)^{2}}`,
      finalTex: r`\frac{${a}}{1 + \left(${lin}\right)^{2}}`, finalEx: `${a}/(1 + (${ex.linear(a, b, 'x')})^2)`,
      simpText: '',
      dom: [-3, 3],
    };
  }
  if (kind === 'xk') {
    const k = rng.int(2, 3);
    const dg = k === 2 ? '2x' : `${k}x^{${k - 1}}`;
    const dgE = k === 2 ? '2x' : `${k}x^${k - 1}`;
    return {
      gTex: `x^{${k}}`, gEx: `x^${k}`, dgTex: dg, dgEx: dgE,
      subTex: r`\frac{${dg}}{1 + \left(x^{${k}}\right)^{2}}`,
      finalTex: r`\frac{${dg}}{1 + x^{${2 * k}}}`, finalEx: `${dgE}/(1 + x^${2 * k})`,
      simpText: r`Usa $\left(x^{${k}}\right)^{2} = x^{${2 * k}}$.`,
      dom: [-3, 3],
    };
  }
  if (kind === 'exp') {
    return {
      gTex: r`e^{x}`, gEx: 'e^x', dgTex: r`e^{x}`, dgEx: 'e^x',
      subTex: r`\frac{e^{x}}{1 + \left(e^{x}\right)^{2}}`,
      finalTex: r`\frac{e^{x}}{1 + e^{2x}}`, finalEx: 'e^x/(1 + e^(2x))',
      simpText: r`Usa $\left(e^{x}\right)^{2} = e^{2x}$.`,
      dom: [-3, 3],
    };
  }
  if (kind === 'sqrt') {
    return {
      gTex: r`\sqrt{x}`, gEx: 'sqrt(x)', dgTex: r`\frac{1}{2\sqrt{x}}`, dgEx: '1/(2sqrt(x))',
      subTex: r`\frac{\frac{1}{2\sqrt{x}}}{1 + \left(\sqrt{x}\right)^{2}}`,
      finalTex: r`\frac{1}{2\sqrt{x}\left(1 + x\right)}`, finalEx: '1/(2sqrt(x)*(1 + x))',
      simpText: r`Como $\left(\sqrt{x}\right)^{2} = x$, el denominador es $1 + x$, y el $2\sqrt{x}$ pasa multiplicando abajo.`,
      dom: [0.1, 5],
    };
  }
  if (kind === 'inv') {
    return {
      gTex: r`\frac{1}{x}`, gEx: '1/x', dgTex: r`-\frac{1}{x^{2}}`, dgEx: '-1/x^2',
      subTex: r`\frac{-\frac{1}{x^{2}}}{1 + \left(\frac{1}{x}\right)^{2}}`,
      finalTex: r`-\frac{1}{x^{2} + 1}`, finalEx: '-1/(x^2 + 1)',
      simpText: r`Multiplica numerador y denominador por $x^{2}$: el numerador queda $-1$ y el denominador $x^{2} + 1$.`,
      dom: [0.3, 5],
    };
  }
  return {
    gTex: r`\ln x`, gEx: 'ln(x)', dgTex: r`\frac{1}{x}`, dgEx: '1/x',
    subTex: r`\frac{\frac{1}{x}}{1 + \left(\ln x\right)^{2}}`,
    finalTex: r`\frac{1}{x\left(1 + \ln^{2} x\right)}`, finalEx: '1/(x*(1 + ln(x)^2))',
    simpText: r`Pasa la $x$ del numerador multiplicando al denominador.`,
    dom: [0.3, 5],
  };
}

function arcTan(rng: Rng, level: Level): Problem {
  const g = tanEntry(rng, level);
  const dom = { x: g.dom };
  const solution = [
    step(r`Identifica la función exterior ($\arctan$) y la interior $u$.`, r`f(x) = \arctan(u), \qquad u = ${g.gTex}`),
    step(
      r`Escribe la regla de la cadena para $\arctan$ y calcula $u'$.`,
      r`\left(\arctan u\right)' = \frac{u'}{1 + u^{2}}, \qquad u' = ${g.dgTex}`,
      { prompt: r`¿Cuánto vale $u'$ si $u = ${g.gTex}$?`, answer: ans.expr(g.dgEx, { domain: dom }) },
    ),
    step(r`Sustituye $u$ y $u'$ en la fórmula.`, r`f'(x) = ${g.subTex}`),
  ];
  if (g.simpText) solution.push(step(`${g.simpText} Queda:`, r`f'(x) = ${g.finalTex}`));
  else solution[2] = step(r`Sustituye $u$ y $u'$ en la fórmula. Ya no hay nada que simplificar.`, r`f'(x) = ${g.finalTex}`);
  return {
    variant: 'arctan',
    statement: r`Halla $f'(x)$ si $f(x) = \arctan\left(${g.gTex}\right)$.`,
    answer: ans.expr(g.finalEx, { domain: dom }),
    oracle: { kind: 'derivative', f: `atan(${g.gEx})` },
    traps: [
      {
        answer: `1/(1 + (${g.gEx})^2)`,
        message: r`Falta la regla de la cadena: hay que multiplicar por la derivada de lo de adentro, $u' = ${g.dgTex}$.`,
      },
      {
        answer: `(${g.dgEx})/(1 - (${g.gEx})^2)`,
        message: r`En el denominador de la derivada de $\arctan u$ va $1 + u^{2}$ (con suma), no $1 - u^{2}$.`,
      },
    ],
    seconds: level === 1 ? 45 : level === 2 ? 65 : 90,
    hints: [
      r`Función exterior: $\arctan$; interior: $u = ${g.gTex}$. Recuerda $\left(\arctan u\right)' = \frac{u'}{1 + u^{2}}$.`,
      r`Calcula $u'$ por separado y luego sustituye en la fórmula.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: composiciones con productos, cocientes y potencias             */
/* -------------------------------------------------------------------------- */

const INV = {
  arcsen: { tex: r`\arcsen`, ex: 'asin', d: r`\frac{1}{\sqrt{1 - x^{2}}}`, dEx: '1/sqrt(1 - x^2)', den: 'sqrt(1 - x^2)', neg: false, dom: [-0.9, 0.9] as Dom },
  arccos: { tex: r`\arccos`, ex: 'acos', d: r`-\frac{1}{\sqrt{1 - x^{2}}}`, dEx: '-1/sqrt(1 - x^2)', den: 'sqrt(1 - x^2)', neg: true, dom: [-0.9, 0.9] as Dom },
  arctan: { tex: r`\arctan`, ex: 'atan', d: r`\frac{1}{1 + x^{2}}`, dEx: '1/(1 + x^2)', den: '(1 + x^2)', neg: false, dom: [-3, 3] as Dom },
};
type InvName = keyof typeof INV;

function compuestas(rng: Rng, level: Level): Problem {
  const name = rng.pick(['arcsen', 'arccos', 'arctan'] as InvName[]);
  const inv = INV[name];
  const T = `${inv.tex} x`;
  const TE = `${inv.ex}(x)`;
  if (level === 1) {
    const n = rng.int(2, 3);
    const pw = n === 2 ? '' : `^{${n - 1}}`;
    const coef = n === 2 ? '2' : '3';
    const fEx = `(${TE})^${n}`;
    const ansEx = `${sign(inv.neg)}${coef}*${n === 2 ? TE : `(${TE})^${n - 1}`}/${inv.den}`;
    return {
      variant: 'compuestas',
      statement: r`Halla $f'(x)$ si $f(x) = \left(${T}\right)^{${n}}$.`,
      answer: ans.expr(ansEx, { domain: { x: inv.dom } }),
      oracle: { kind: 'derivative', f: fEx },
      seconds: 60,
      hints: [r`Es una potencia de una función: la regla de la cadena da $n\,u^{n-1}\,u'$ con $u = ${T}$.`, r`La derivada de $${T}$ es ${r`$${inv.d}$`}.`],
      solution: [
        step(r`Reconoce una potencia: $f = u^{${n}}$ con $u = ${T}$.`, r`f(x) = u^{${n}}, \qquad u = ${T}`),
        step(
          r`Deriva $u$ con la fórmula de la función inversa.`,
          r`u' = ${inv.d}`,
          { prompt: r`¿Cuánto vale $u'$?`, answer: ans.expr(inv.dEx, { domain: { x: inv.dom } }) },
        ),
        step(r`Aplica la regla de la cadena para la potencia: $n\,u^{n-1}\,u'$.`, r`f'(x) = ${coef}\left(${T}\right)${pw}\cdot ${name === 'arccos' ? r`\left(${inv.d}\right)` : inv.d}`),
      ],
    };
  }
  if (level === 2) {
    const k = rng.int(1, 3);
    const xk = k === 1 ? 'x' : `x^{${k}}`;
    const xkE = k === 1 ? 'x' : `x^${k}`;
    const dxk = k === 1 ? '1' : k === 2 ? '2x' : `${k}x^{${k - 1}}`;
    const dxkE = k === 1 ? '1' : k === 2 ? '2x' : `${k}x^${k - 1}`;
    const items = [
      { f: r`${xk}\,${T}`, fEx: `${xkE}*${TE}`, u: xk, du: dxk, uEx: xkE, duEx: dxkE, kind: 'prod' },
      { f: r`e^{x}\,${T}`, fEx: `e^x*${TE}`, u: r`e^{x}`, du: r`e^{x}`, uEx: 'e^x', duEx: 'e^x', kind: 'prod' },
      { f: r`\frac{${T}}{x}`, fEx: `${TE}/x`, u: T, du: inv.d, uEx: TE, duEx: inv.dEx, kind: 'quot' },
    ];
    const it = rng.pick(items);
    if (it.kind === 'quot') {
      const finalEx = `(${sign(inv.neg)}x/${inv.den} - ${TE})/x^2`;
      return {
        variant: 'compuestas',
        statement: r`Halla $f'(x)$ si $f(x) = ${it.f}$, con $x > 0$.`,
        answer: ans.expr(finalEx, { domain: { x: [0.1, 0.9] } }),
        oracle: { kind: 'derivative', f: it.fEx },
        seconds: 90,
        hints: [r`Es un cociente: $\left(\frac{u}{v}\right)' = \frac{u'v - uv'}{v^{2}}$ con $u = ${T}$ y $v = x$.`, r`La derivada de $${T}$ es $${inv.d}$.`],
        solution: [
          step(r`Es un cociente de $u = ${T}$ entre $v = x$. Recuerda $\left(\frac{u}{v}\right)' = \frac{u'v - uv'}{v^{2}}$.`, r`u = ${T}, \quad v = x`),
          step(r`Deriva cada uno: $u'$ es la derivada de la función inversa y $v' = 1$.`, r`u' = ${inv.d}, \qquad v' = 1`, {
            prompt: r`¿Cuánto vale $u'$?`,
            answer: ans.expr(inv.dEx, { domain: { x: [0.1, 0.9] } }),
          }),
          step(r`Sustituye en la regla del cociente.`, r`f'(x) = \frac{\left(${inv.d}\right)\cdot x - ${T}\cdot 1}{x^{2}}`),
          step(r`Ordena el numerador (sin más simplificaciones).`, r`f'(x) = \frac{x\left(${inv.d}\right) - ${T}}{x^{2}}`),
        ],
      };
    }
    const answerEx = `(${it.duEx})*${TE} ${inv.neg ? '-' : '+'} (${it.uEx})/${inv.den}`;
    return {
      variant: 'compuestas',
      statement: r`Halla $f'(x)$ si $f(x) = ${it.f}$.`,
      answer: ans.expr(answerEx, { domain: { x: inv.dom } }),
      oracle: { kind: 'derivative', f: it.fEx },
      seconds: 80,
      hints: [r`Es un producto: $\left(u\,v\right)' = u'v + uv'$, con $u = ${it.u}$ y $v = ${T}$.`, r`La derivada de $${T}$ es $${inv.d}$.`],
      solution: [
        step(r`Es un producto de $u = ${it.u}$ y $v = ${T}$.`, r`f = u\,v`),
        step(r`Deriva cada factor; $v'$ viene de la fórmula de la función inversa.`, r`u' = ${it.du}, \qquad v' = ${inv.d}`, {
          prompt: r`¿Cuánto vale $v'$?`,
          answer: ans.expr(inv.dEx, { domain: { x: inv.dom } }),
        }),
        step(r`Aplica la regla del producto.`, r`f'(x) = u'v + uv' = ${it.du}\,${T} + ${it.u}\left(${inv.d}\right)`),
      ],
    };
  }
  // Nivel 3: expresiones que se simplifican de manera sorprendente.
  const a = rng.int(1, 3);
  const aTex = a === 1 ? '' : `${a}`;
  const ax = `${aTex}x`;
  const axE = a === 1 ? 'x' : `${a}x`;
  const a2x2 = a === 1 ? 'x^{2}' : `${a * a}x^{2}`;
  const a2x2e = a === 1 ? 'x^2' : `${a * a}x^2`;
  const coefTex = a === 1 ? '' : r`\frac{1}{${a}}`;
  const coefEx = a === 1 ? '' : `(1/${a})*`;
  const which = rng.pick(['arctan', 'arcsen', 'arccos'] as const);
  if (which === 'arctan') {
    const half = a === 1 ? r`\frac{1}{2}` : r`\frac{1}{${2 * a}}`;
    const halfEx = a === 1 ? '(1/2)' : `(1/${2 * a})`;
    return {
      variant: 'compuestas',
      statement: r`Halla $f'(x)$ si $f(x) = x\arctan\left(${ax}\right) - ${half}\ln\left(1 + ${a2x2}\right)$ y simplifica todo lo posible.`,
      answer: ans.expr(`atan(${axE})`),
      oracle: { kind: 'derivative', f: `x*atan(${axE}) - ${halfEx}*ln(1 + ${a2x2e})` },
      seconds: 130,
      hints: [r`Deriva cada término por separado: el primero es un producto y el segundo una cadena con $\ln$.`, r`Los dos términos con fracción tienen el mismo denominador: obsérvalos antes de operar.`],
      solution: [
        step(r`Primer término, con la regla del producto y $\left(\arctan u\right)' = \frac{u'}{1 + u^{2}}$.`, r`\frac{d}{dx}\left[x\arctan\left(${ax}\right)\right] = \arctan\left(${ax}\right) + \frac{${ax}}{1 + ${a2x2}}`, {
          prompt: r`¿Cuánto vale la derivada de $\arctan\left(${ax}\right)$?`,
          answer: ans.expr(`${a}/(1 + ${a2x2e})`, { domain: { x: [-3, 3] } }),
        }),
        step(r`Segundo término: $\left(\ln u\right)' = \frac{u'}{u}$ con $u = 1 + ${a2x2}$ y $u' = ${2 * a * a}x$.`, r`\frac{d}{dx}\left[${half}\ln\left(1 + ${a2x2}\right)\right] = ${half}\cdot\frac{${2 * a * a}x}{1 + ${a2x2}} = \frac{${ax}}{1 + ${a2x2}}`),
        step(r`Resta: las dos fracciones son iguales y se cancelan.`, r`f'(x) = \arctan\left(${ax}\right) + \frac{${ax}}{1 + ${a2x2}} - \frac{${ax}}{1 + ${a2x2}} = \arctan\left(${ax}\right)`),
      ],
    };
  }
  const isSin = which === 'arcsen';
  const fn = isSin ? r`\arcsen` : r`\arccos`;
  const fnEx = isSin ? 'asin' : 'acos';
  const op = isSin ? '+' : '-';
  const root = r`\sqrt{1 - ${a2x2}}`;
  const rootEx = `sqrt(1 - ${a2x2e})`;
  const p1 = isSin ? r`+` : r`-`;
  return {
    variant: 'compuestas',
    statement: r`Halla $f'(x)$ si $f(x) = x${fn}\left(${ax}\right) ${op} ${coefTex}${root}$ y simplifica todo lo posible.`,
    answer: ans.expr(`${fnEx}(${axE})`, { domain: { x: [-0.8 / a, 0.8 / a] } }),
    oracle: { kind: 'derivative', f: `x*${fnEx}(${axE}) ${op} ${coefEx}${rootEx}` },
    seconds: 130,
    hints: [r`Deriva cada término por separado: el primero es un producto y el segundo una cadena con raíz.`, r`Las dos fracciones con raíz en el denominador terminan siendo opuestas: compáralas.`],
    solution: [
      step(r`Primer término, con la regla del producto y la derivada de ${isSin ? r`$\arcsen$` : r`$\arccos$`}.`, r`\frac{d}{dx}\left[x${fn}\left(${ax}\right)\right] = ${fn}\left(${ax}\right) ${p1} \frac{${ax}}{${root}}`, {
        prompt: r`¿Cuánto vale la derivada de $${fn}\left(${ax}\right)$ (con su signo)?`,
        answer: ans.expr(`${isSin ? '' : '-'}${a}/${rootEx}`, { domain: { x: [-0.8 / a, 0.8 / a] } }),
      }),
      step(r`Segundo término: la derivada de $\sqrt{u}$ es $\frac{u'}{2\sqrt{u}}$ con $u = 1 - ${a2x2}$ y $u' = -${2 * a * a}x$.`, r`\frac{d}{dx}\left[${op === '+' ? '' : '-'}${coefTex}${root}\right] = ${isSin ? '-' : ''}\frac{${ax}}{${root}}`),
      step(r`Suma: las dos fracciones tienen el mismo valor con signos opuestos y se cancelan.`, r`f'(x) = ${fn}\left(${ax}\right)`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: valor de la derivada en un punto                               */
/* -------------------------------------------------------------------------- */

const TRIPLES: [number, number, number][] = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29]];

function enUnPunto(rng: Rng, level: Level): Problem {
  const useTan = level >= 2 && rng.bool(0.45);
  if (useTan) {
    // arctan de un polinomio, evaluado en un entero.
    const x0 = rng.intNZ(-2, 2);
    const kind = rng.pick(level === 2 ? ['lin', 'sq'] : ['sq', 'cu', 'lin']);
    let gTex: string, gEx: string, dg: number, g0: number, dgTex: string;
    if (kind === 'lin') {
      const a = rng.intNZ(-4, 4, [1, -1]);
      const b = rng.intNZ(-3, 3);
      gTex = fmt.linear(a, b, 'x'); gEx = ex.linear(a, b, 'x'); dg = a; g0 = a * x0 + b; dgTex = `${a}`;
    } else if (kind === 'sq') {
      gTex = 'x^{2}'; gEx = 'x^2'; dg = 2 * x0; g0 = x0 * x0; dgTex = '2x';
    } else {
      gTex = 'x^{3}'; gEx = 'x^3'; dg = 3 * x0 * x0; g0 = x0 ** 3; dgTex = '3x^{2}';
    }
    const val = Frac.of(dg, 1 + g0 * g0);
    return {
      variant: 'en-un-punto',
      statement: r`Si $f(x) = \arctan\left(${gTex}\right)$, calcula $f'(${x0})$. Escribe tu respuesta como entero o como fracción simplificada.`,
      answer: ans.frac(val),
      oracle: { kind: 'derivative', f: `atan(${gEx})`, at: x0 },
      seconds: 70,
      hints: [r`Primero deriva con la regla de la cadena, $f'(x) = \frac{u'}{1 + u^{2}}$, y después sustituye $x = ${x0}$.`, r`Con $u = ${gTex}$: calcula $u(${x0})$ y $u'(${x0})$ por separado.`],
      solution: [
        step(r`Deriva con la regla de la cadena para $\arctan$, con $u = ${gTex}$.`, r`f'(x) = \frac{u'}{1 + u^{2}} = \frac{${dgTex}}{1 + \left(${gTex}\right)^{2}}`),
        step(r`Calcula $u(${x0})$ y $u'(${x0})$.`, r`u(${x0}) = ${g0}, \qquad u'(${x0}) = ${dg}`, { prompt: r`¿Cuánto vale $u(${x0})$?`, answer: ans.num(g0) }),
        step(r`Sustituye y simplifica la fracción.`, r`f'(${x0}) = \frac{${dg}}{1 + ${fmt.paren(g0)}^{2}} = \frac{${dg}}{${1 + g0 * g0}}${val.n === dg && val.d === 1 + g0 * g0 ? '' : ` = ${fmt.num(val)}`}`),
      ],
    };
  }
  // arcsen / arccos de (m x + b) / c con terna pitagórica.
  const cos = rng.bool();
  for (let t = 0; t < 100; t++) {
    const tr = rng.pick(TRIPLES);
    const [p, q] = rng.bool() ? [tr[0], tr[1]] : [tr[1], tr[0]];
    const c = tr[2];
    const m = level === 1 ? 1 : rng.pick([1, 2, 3, 4]);
    const b = level === 3 ? rng.intNZ(-3, 3) : 0;
    if ((p - b) % m !== 0) continue;
    const x0 = (p - b) / m;
    if (x0 === 0) continue;
    const num = m;
    const val = Frac.of(cos ? -num : num, q);
    const gTex = b === 0 ? (m === 1 ? r`\frac{x}{${c}}` : r`\frac{${m}x}{${c}}`) : r`\frac{${fmt.linear(m, b, 'x')}}{${c}}`;
    const gEx = b === 0 ? (m === 1 ? `x/${c}` : `${m}x/${c}`) : `(${ex.linear(m, b, 'x')})/${c}`;
    const fn = cos ? r`\arccos` : r`\arcsen`;
    const fnEx = cos ? 'acos' : 'asin';
    const uTex = b === 0 ? `${m === 1 ? '' : m}x` : fmt.linear(m, b, 'x');
    return {
      variant: 'en-un-punto',
      statement: r`Si $f(x) = ${fn}\left(${gTex}\right)$, calcula $f'(${x0})$. Escribe tu respuesta como entero o como fracción simplificada.`,
      answer: ans.frac(val),
      oracle: { kind: 'derivative', f: `${fnEx}(${gEx})`, at: x0 },
      seconds: 90,
      hints: [r`Deriva con la regla de la cadena: la derivada de ${cos ? r`$\arccos u$` : r`$\arcsen u$`} es ${cos ? '$-' : '$'}\frac{u'}{\sqrt{1 - u^{2}}}$. Después sustituye $x = ${x0}$.`, r`Al evaluar, $u(${x0})$ es una fracción con denominador $${c}$; el radical sale exacto porque $${p}^{2} + ${q}^{2} = ${c}^{2}$.`],
      solution: [
        step(r`Deriva con la regla de la cadena, con $u = ${gTex}$.`, r`f'(x) = ${cos ? '-' : ''}\frac{u'}{\sqrt{1 - u^{2}}}, \qquad u' = \frac{${m}}{${c}}`),
        step(r`Evalúa $u(${x0})$ y $1 - u^{2}$.`, r`u(${x0}) = \frac{${p}}{${c}}, \qquad 1 - u^{2} = 1 - \frac{${p * p}}{${c * c}} = \frac{${q * q}}{${c * c}}`, {
          prompt: r`¿Cuánto vale $\sqrt{1 - u^{2}}$ en $x = ${x0}$?`,
          answer: ans.frac(q, c),
        }),
        step(r`Sustituye y divide las fracciones.`, r`f'(${x0}) = ${cos ? '-' : ''}\frac{\frac{${m}}{${c}}}{\frac{${q}}{${c}}} = ${fmt.num(val)}`),
      ],
    };
  }
  return arcTan(rng, level);
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'derivacion-avanzada/trig-inversas',

  lesson: {
    intro: r`Las derivadas de las funciones trigonométricas inversas son **algebraicas**, no trigonométricas: $\left(\arcsen x\right)' = \frac{1}{\sqrt{1 - x^{2}}}$, $\left(\arccos x\right)' = -\frac{1}{\sqrt{1 - x^{2}}}$ y $\left(\arctan x\right)' = \frac{1}{1 + x^{2}}$. Se obtienen con derivación implícita y, cuando adentro hay otra función $u$, la regla de la cadena agrega el factor $u'$.`,

    visual: {
      text: r`En cada gráfica la curva \azul{azul} es la función inversa y la \rojo{roja} es su derivada. Observa $\azul{\arcsen x}$: sube cada vez más empinada hacia $x = \pm 1$, donde su recta tangente se vuelve vertical, y por eso \rojo{$\frac{1}{\sqrt{1 - x^{2}}}$} crece sin límite cerca de las rectas punteadas. Observa $\azul{\arctan x}$: se aplana hacia $\pm\frac{\pi}{2}$, y su derivada \rojo{$\frac{1}{1 + x^{2}}$} vale $1$ en el origen y se acerca a $0$ a los lados.

$$\left(\arcsen u\right)' = \rojo{\frac{1}{\sqrt{1 - u^{2}}}}\,\verde{u'}, \qquad \left(\arctan u\right)' = \rojo{\frac{1}{1 + u^{2}}}\,\verde{u'}$$

El factor \verde{$u'$} es el que agrega la regla de la cadena.`,
      figures: [
        {
          figure: graph({
            x: [-1.4, 1.4],
            y: [-2, 4],
            fns: [
              { expr: 'asin(x)', color: 'azul', domain: [-1, 1], label: r`\arcsen x` },
              { expr: '1/sqrt(1 - x^2)', color: 'rojo', domain: [-0.97, 0.97], label: r`y'` },
            ],
            vlines: [{ at: -1, dashed: true, color: 'gris' }, { at: 1, dashed: true, color: 'gris' }],
            alt: 'Gráfica de arcoseno de equis en azul, entre menos uno y uno, y de su derivada en rojo, una curva en forma de U que vale uno en el origen y crece sin límite al acercarse a menos uno y a uno, donde hay rectas verticales punteadas.',
          }),
          caption: r`Cerca de $x = \pm 1$ la curva \azul{azul} casi es vertical: su pendiente (la curva \rojo{roja}) se dispara.`,
        },
        {
          figure: graph({
            x: [-5, 5],
            y: [-2, 2],
            fns: [
              { expr: 'atan(x)', color: 'azul', label: r`\arctan x` },
              { expr: '1/(1 + x^2)', color: 'rojo', label: r`y'` },
            ],
            hlines: [{ at: 1.5708, dashed: true, color: 'gris' }, { at: -1.5708, dashed: true, color: 'gris' }],
            alt: 'Gráfica de arcotangente de equis en azul, que sube y se aplana hacia más y menos pi medios, y de su derivada en rojo, una campana con máximo uno en el origen que tiende a cero a los lados.',
          }),
          caption: r`La pendiente de $\azul{\arctan x}$ es máxima en el origen ($1$) y tiende a $0$ cuando la curva se aplana.`,
        },
      ],
    },

    auditory: {
      script:
        'Las funciones inversas del seno, del coseno y de la tangente tienen derivadas muy curiosas: no llevan ninguna función trigonométrica. ' +
        'La derivada del arcoseno de equis es uno entre la raíz de uno menos equis al cuadrado. La del arcocoseno es lo mismo, pero con signo negativo. Y la del arcotangente de equis es uno entre uno más equis al cuadrado. ' +
        'Fíjate en el parecido: arcoseno y arcocoseno llevan una raíz con un menos; el arcotangente lleva un uno más equis al cuadrado, sin raíz. ' +
        'Si adentro no hay equis sola sino otra función, llamémosla u, escribes la misma fórmula con u en lugar de equis y la multiplicas por la derivada de u. Esa es la regla de la cadena. ' +
        'Por ejemplo, el arcotangente de tres equis: uno entre uno más nueve equis al cuadrado, por tres. ' +
        'Y recuerda: el arcocoseno siempre es el opuesto del arcoseno.',
      mnemonic: 'Arcoseno: uno sobre raíz de uno menos u al cuadrado; arcocoseno, lo mismo con menos; arcotangente: uno sobre uno más u al cuadrado. Siempre por u prima.',
      selfTalk: '¿En qué se parecen y en qué se diferencian las derivadas del arcoseno, del arcocoseno y del arcotangente, y qué hay que multiplicar si adentro hay una función de equis?',
    },

    reading: {
      text: r`**Fórmulas.** Para $|x| < 1$ en las dos primeras,

$$\left(\arcsen x\right)' = \frac{1}{\sqrt{1 - x^{2}}}, \qquad \left(\arccos x\right)' = -\frac{1}{\sqrt{1 - x^{2}}}, \qquad \left(\arctan x\right)' = \frac{1}{1 + x^{2}}\ (x\in\R).$$

**Deducción (arcsen).** Si $y = \arcsen x$, entonces $\sen y = x$ con $-\frac{\pi}{2} \le y \le \frac{\pi}{2}$. Derivando implícitamente, $\cos y\cdot y' = 1$. En ese intervalo $\cos y \ge 0$, así que $\cos y = \sqrt{1 - \sen^{2} y} = \sqrt{1 - x^{2}}$ y $y' = \frac{1}{\sqrt{1 - x^{2}}}$. Con $y = \arctan x$: $\tan y = x$, $\sec^{2} y\cdot y' = 1$ y $\sec^{2} y = 1 + x^{2}$.

**Regla de la cadena.** Si $u = u(x)$ es derivable,
$$\left(\arcsen u\right)' = \frac{u'}{\sqrt{1 - u^{2}}}, \qquad \left(\arccos u\right)' = -\frac{u'}{\sqrt{1 - u^{2}}}, \qquad \left(\arctan u\right)' = \frac{u'}{1 + u^{2}}.$$

**Procedimiento.**

1. Identifica la función inversa exterior y la interior $u$.
2. Calcula $u'$.
3. Sustituye en la fórmula y simplifica.

**Notas.**

- $\arccos x = \frac{\pi}{2} - \arcsen x$, por eso sus derivadas son opuestas.
- Las derivadas de $\arcsen u$ y $\arccos u$ existen solo donde $|u| < 1$.
- La notación $\arcsen x$ (o $\sen^{-1}x$) es la función **inversa**, no $\frac{1}{\sen x}$.`,
      terms: [
        { term: 'Función trigonométrica inversa', def: r`Función que deshace a la trigonométrica en un intervalo donde es biyectiva: $\arcsen$, $\arccos$, $\arctan$.` },
        { term: 'Regla de la cadena', def: r`Si $f$ es la función exterior y $u$ la interior, $\left(f(u)\right)' = f'(u)\,u'$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $k$ en $f(x) = \arctan(kx)$ y observa su derivada. **Predice** antes: si $k$ aumenta, ¿la campana roja se hace más alta o más baja, y más ancha o más angosta? Después comprueba con las lecturas. Haz esto: (1) consigue que la derivada valga $3$ en el origen; (2) con $k = 2$, busca el valor de $x$ donde la derivada baja a la mitad de su máximo (pista: es $\frac{1}{k}$); (3) compara con $\frac{1}{1 + x^{2}}$: ¿qué papel hace el factor $k$ de la regla de la cadena?`,
      explore: {
        params: [{ name: 'k', label: 'k', min: 0.5, max: 4, step: 0.5, value: 1 }],
        graph: graph({
          x: [-4, 4],
          y: [-2, 4.2],
          fns: [
            { expr: 'atan(k*x)', color: 'azul' },
            { expr: 'k/(1 + k^2*x^2)', color: 'rojo' },
          ],
          alt: 'Curva azul de arcotangente de k por equis y curva roja con su derivada, una campana cuyo máximo en el origen vale k.',
        }),
        readouts: [
          { label: r`Derivada en $x = 0$: $k$`, expr: 'k', decimals: 2 },
          { label: r`Derivada en $x = 1$: $\frac{k}{1 + k^{2}}$`, expr: 'k/(1 + k^2)', decimals: 3 },
          { label: r`Posición donde la derivada baja a la mitad: $\frac{1}{k}$`, expr: '1/k', decimals: 2 },
        ],
        prompt: r`La curva \azul{azul} es $\arctan(kx)$ y la \rojo{roja} es su derivada $\frac{k}{1 + k^{2}x^{2}}$. Aumenta $k$ y observa cómo cambia la altura y el ancho de la campana.`,
      },
    },

    formulas: [
      r`\left(\arcsen u\right)' = \frac{u'}{\sqrt{1 - u^{2}}}`,
      r`\left(\arccos u\right)' = -\frac{u'}{\sqrt{1 - u^{2}}}`,
      r`\left(\arctan u\right)' = \frac{u'}{1 + u^{2}}`,
    ],

    mistakes: [
      {
        wrong: r`$\left(\arcsen 3x\right)' = \frac{1}{\sqrt{1 - 9x^{2}}}$`,
        right: r`$\left(\arcsen 3x\right)' = \frac{3}{\sqrt{1 - 9x^{2}}}$`,
        why: r`Se olvidó el factor $u'$ de la regla de la cadena. Antes de cerrar, pregúntate: ¿multipliqué por la derivada de lo de adentro?`,
      },
      {
        wrong: r`$\left(\arctan x\right)' = \frac{1}{1 - x^{2}}$`,
        right: r`$\left(\arctan x\right)' = \frac{1}{1 + x^{2}}$`,
        why: r`El signo del denominador. Con $\arctan$ no hay raíz y va $1 + u^{2}$; el «menos» es de $\arcsen$ y $\arccos$, y vive dentro de la raíz.`,
      },
      {
        wrong: r`$\arcsen x = \frac{1}{\sen x}$, así que $\left(\arcsen x\right)' = -\frac{\cos x}{\sen^{2} x}$`,
        right: r`$\left(\arcsen x\right)' = \frac{1}{\sqrt{1 - x^{2}}}$`,
        why: r`$\arcsen x$ es la función **inversa** del seno, no su recíproco $\frac{1}{\sen x} = \csc x$. Se deriva con la fórmula propia.`,
      },
    ],

    realWorld: r`Los ángulos de elevación, de tiro o de visión se calculan con funciones trigonométricas inversas, y su derivada dice qué tan rápido cambia el ángulo cuando algo se mueve: por ejemplo, la rapidez con que cambia el ángulo con que ves pasar un avión.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'arctan':
        return arcTan(rng, level);
      case 'compuestas':
        return compuestas(rng, level);
      case 'en-un-punto':
        return enUnPunto(rng, level);
      default:
        return arcSenCos(rng, level);
    }
  },
});
