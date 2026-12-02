/**
 * Leyes de los exponentes (exponentes enteros positivos): producto, cociente y potencia de una potencia,
 * de un producto y de un cociente. Los exponentes cero y negativos son del tema siguiente.
 */
import { defineTopic, r, ans, step, fmt, table, graph, Frac } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  fac,
  term,
  evalRatio,
  norm,
  powTerm,
  ratioExpr,
  ratioTex,
  monomialAnswer,
  termTex,
  randomRatio,
  combineSteps,
  powerStep,
  VAR_LETTERS,
  type Factor,
  type RatioCfg,
} from './_exponentes-a';

const VARIANTS = ['producto-cociente', 'potencias', 'combinadas', 'exponente-faltante'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Ayudas                                                                     */
/* -------------------------------------------------------------------------- */

function simplifyProblem(
  variant: Variant,
  numer: Factor[],
  denom: Factor[],
  statementIntro: string,
  steps: SolutionStep[],
  hints: string[],
  seconds: number,
): Problem {
  const res = norm(evalRatio(numer, denom));
  const original = ratioExpr(numer, denom, 'raw');
  const { answer, oracle } = monomialAnswer(res, original);
  return {
    variant,
    statement: r`${statementIntro} $$${ratioTex(numer, denom, 'raw')}$$ ${FORMAT}`,
    answer,
    answerLatex: termTex(res, 'pos'),
    oracle,
    solution: steps,
    hints,
    seconds,
  };
}

const FORMAT = r`Escribe el resultado como un solo término: da el coeficiente y el exponente de cada variable (una variable sin exponente tiene exponente $1$).`;
const FORMAT_FRAC = r`Escribe el resultado como una sola fracción: da el coeficiente numérico (como fracción irreducible o entero) y el exponente de cada variable, según esté arriba o abajo.`;
const ASSUME = r`Supón que las variables son distintas de cero.`;

/* -------------------------------------------------------------------------- */
/*  Variante 1: producto y cociente de monomios                                */
/* -------------------------------------------------------------------------- */

function productoCociente(rng: Rng, level: Level): Problem {
  let cfg: RatioCfg;
  if (level === 1) {
    const quotient = rng.bool(0.4);
    cfg = {
      numer: quotient ? 1 : 2,
      denom: quotient ? 1 : 0,
      nVars: 1,
      maxVarsPerTerm: 1,
      maxExp: 7,
      coefMax: 6,
      coefChance: rng.bool(0.5) ? 0 : 0.8,
      negChance: 0,
      coefMode: 'int',
      positiveNet: true,
    };
  } else if (level === 2) {
    const quotient = rng.bool(0.5);
    cfg = {
      numer: quotient ? 1 : 2,
      denom: quotient ? 1 : 0,
      nVars: 2,
      maxVarsPerTerm: 2,
      maxExp: 8,
      coefMax: 9,
      coefChance: 0.85,
      negChance: 0.25,
      coefMode: 'int',
      positiveNet: true,
    };
  } else {
    cfg = {
      numer: 2,
      denom: 1,
      nVars: rng.pick([2, 3]),
      maxVarsPerTerm: 2,
      maxExp: 6,
      coefMax: 12,
      coefChance: 0.9,
      negChance: 0.3,
      coefMode: rng.pick(['int', 'frac'] as const),
      positiveNet: true,
    };
  }
  const { numer, denom } = randomRatio(rng, cfg);
  const hasQ = denom.length > 0;
  const hasP = numer.length > 1;
  const steps = combineSteps(
    numer.map((f) => f.t),
    denom.map((f) => f.t),
    false,
  );
  const hints: string[] = [];
  if (hasP) hints.push(r`Al multiplicar potencias de la misma base, los exponentes se suman. Los coeficientes numéricos se multiplican aparte.`);
  if (hasQ) hints.push(r`Al dividir potencias de la misma base, se restan los exponentes (el de arriba menos el de abajo). Los coeficientes se dividen aparte.`);
  if (!hasQ) hints.push(r`Recuerda que una letra sin exponente tiene exponente $1$.`);
  else hints.push(r`Una letra sin exponente tiene exponente $1$; simplifica también la fracción de los coeficientes.`);
  const intro = hasQ ? r`Simplifica la expresión. ${ASSUME}` : r`Simplifica la expresión.`;
  return simplifyProblem('producto-cociente', numer, denom, intro, steps, hints, level === 3 ? 120 : level === 2 ? 75 : 40);
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: potencias de potencias, productos y cocientes                  */
/* -------------------------------------------------------------------------- */

function potencias(rng: Rng, level: Level): Problem {
  const [v1, v2] = rng.pickN(VAR_LETTERS, 2) as [string, string];
  let t = term(1, { [v1]: 2 });
  let n = 2;
  let fraction = false;
  if (level === 1) {
    n = rng.int(2, 4);
    const two = rng.bool(0.4);
    t = term(1, two ? { [v1]: rng.int(2, 5), [v2]: rng.int(1, 4) } : { [v1]: rng.int(2, 6) });
  } else if (level === 2) {
    if (rng.bool(0.4)) {
      fraction = true;
      n = rng.int(2, 4);
      t = term(1, { [v1]: rng.int(1, 5), [v2]: -rng.int(1, 5) });
    } else {
      const c = rng.pick([2, 3, 4, 5]) * rng.sign();
      n = Math.abs(c) <= 3 ? rng.int(2, 4) : rng.int(2, 3);
      t = term(c, rng.bool(0.6) ? { [v1]: rng.int(1, 4), [v2]: rng.int(1, 4) } : { [v1]: rng.int(2, 5) });
    }
  } else {
    fraction = true;
    n = rng.int(2, 3);
    let c = 2;
    let d = 3;
    for (let i = 0; i < 40; i++) {
      c = rng.int(1, 5) * rng.sign();
      d = rng.int(2, 5);
      if (Frac.of(c, d).d === d && Math.abs(c) !== d) break;
    }
    t = term(Frac.of(c, d), { [v1]: rng.int(1, 4), [v2]: -rng.int(1, 4) });
  }
  const f = fac(t, n);
  const res = norm(powTerm(t, n));
  const baseTex = termTex(t, fraction ? 'pos' : 'raw');
  const hasCoef = !t.c.equals(1);
  const vars = Object.keys(t.e).sort();
  const expsTex = vars.map((v) => `${v}^{${Math.abs(t.e[v]!)} \\cdot ${n}}`);

  const steps: SolutionStep[] = [];
  if (fraction) {
    const numPieces: string[] = [];
    const denPieces: string[] = [];
    if (Math.abs(t.c.n) !== 1) numPieces.push(`${fmt.paren(t.c.n)}^{${n}}`);
    else if (t.c.n === -1) numPieces.push(`(-1)^{${n}}`);
    if (t.c.d !== 1) denPieces.push(`${t.c.d}^{${n}}`);
    for (const v of vars) (t.e[v]! > 0 ? numPieces : denPieces).push(`${v}^{${Math.abs(t.e[v]!)} \\cdot ${n}}`);
    const numT = numPieces.length ? numPieces.join(r`\,`) : '1';
    const denT = denPieces.length ? denPieces.join(r`\,`) : '1';
    steps.push(
      step(
        r`Eleva a la $${n}$ el numerador y el denominador completos: cada factor (coeficiente y variables) queda elevado a la $${n}$, y en las variables los exponentes se **multiplican**.`,
        r`\left(${baseTex}\right)^{${n}} = \frac{${numT}}{${denT}}`,
      ),
    );
    if (hasCoef) {
      const cn = t.c.n ** n;
      const cd = t.c.d ** n;
      steps.push(
        step(
          r`Calcula las potencias de los coeficientes${t.c.n < 0 ? (n % 2 === 0 ? ' (un negativo elevado a un exponente par es positivo)' : ' (un negativo elevado a un exponente impar sigue siendo negativo)') : ''}.`,
          t.c.d !== 1 ? r`\frac{${fmt.paren(t.c.n)}^{${n}}}{${t.c.d}^{${n}}} = \frac{${cn}}{${cd}}` : r`${fmt.paren(t.c.n)}^{${n}} = ${cn}`,
          { prompt: r`¿Cuánto vale $${fmt.paren(t.c.n)}^{${n}}$?`, answer: ans.num(t.c.n ** n) },
        ),
      );
    }
    const v0 = vars[0]!;
    steps.push(
      step(
        r`Multiplica los exponentes de las variables y escribe el resultado.`,
        termTex(res, 'pos'),
        { prompt: r`¿Cuál es el exponente final de $${v0}$?`, answer: ans.num(Math.abs(res.e[v0]!)) },
      ),
    );
  } else {
    const coefPiece = hasCoef ? `${fmt.paren(t.c.n)}^{${n}}` : '';
    steps.push(
      step(
        r`Un exponente afuera del paréntesis afecta a **todo** lo que hay dentro: eleva cada factor a la $${n}$ y, en las variables, **multiplica** los exponentes (potencia de una potencia).`,
        r`\left(${baseTex}\right)^{${n}} = ${[coefPiece, ...vars.map((v) => `${v}^{${t.e[v]} \\cdot ${n}}`)].filter(Boolean).join(r`\,`)}`,
      ),
    );
    if (hasCoef) {
      const cn = t.c.n ** n;
      steps.push(
        step(
          r`Calcula la potencia del coeficiente${t.c.n < 0 ? (n % 2 === 0 ? ' (un negativo elevado a un exponente par es positivo)' : ' (un negativo elevado a un exponente impar sigue siendo negativo)') : ''}.`,
          r`${fmt.paren(t.c.n)}^{${n}} = ${cn}`,
          { prompt: r`¿Cuánto vale $${fmt.paren(t.c.n)}^{${n}}$?`, answer: ans.num(cn) },
        ),
      );
    }
    const v0 = vars[0]!;
    steps.push(
      step(
        r`Multiplica los exponentes de cada variable y junta el resultado.`,
        termTex(res, 'pos'),
        { prompt: r`¿Cuál es el exponente final de $${v0}$?`, answer: ans.num(res.e[v0]!) },
      ),
    );
  }
  void expsTex;

  const mono = monomialAnswer(res, ratioExpr([f], [], fraction ? 'pos' : 'raw'));
  const hints = [
    r`Un exponente afuera del paréntesis se aplica a cada factor de adentro, **incluido el coeficiente**.`,
    r`Para una potencia de una potencia, multiplica los exponentes: $(a^{m})^{n} = a^{mn}$.`,
  ];
  return {
    variant: 'potencias',
    statement: r`${fraction ? `Simplifica la expresión. ${ASSUME}` : 'Simplifica la expresión.'} $$${ratioTex([f], [], fraction ? 'pos' : 'raw')}$$ ${fraction ? FORMAT_FRAC : FORMAT}`,
    answer: mono.answer,
    answerLatex: termTex(res, 'pos'),
    oracle: mono.oracle,
    solution: steps,
    hints,
    seconds: level === 1 ? 35 : level === 2 ? 60 : 100,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: leyes combinadas                                               */
/* -------------------------------------------------------------------------- */

function combinadas(rng: Rng, level: Level): Problem {
  let cfg: RatioCfg;
  if (level === 1) {
    cfg = {
      numer: 2,
      denom: 0,
      nVars: 1,
      maxVarsPerTerm: 1,
      maxExp: 4,
      powers: [1, 2, 3],
      coefMax: 4,
      coefChance: 0,
      negChance: 0,
      coefMode: 'int',
      positiveNet: true,
    };
  } else if (level === 2) {
    const q = rng.bool(0.4);
    cfg = {
      numer: q ? 1 : 2,
      denom: q ? 1 : 0,
      nVars: 2,
      maxVarsPerTerm: 2,
      maxExp: 4,
      powers: [1, 2, 3],
      coefMax: 3,
      coefChance: 0.6,
      negChance: 0.2,
      coefMode: 'int',
      positiveNet: true,
    };
  } else {
    cfg = {
      numer: 2,
      denom: 1,
      nVars: 2,
      maxVarsPerTerm: 2,
      maxExp: 3,
      powers: [1, 2, 3],
      coefMax: 4,
      coefChance: 0.8,
      negChance: 0.25,
      coefMode: 'any',
      positiveNet: true,
    };
  }
  let ratio = randomRatio(rng, cfg);
  // Al menos un factor con potencia, y que no haya ningún exponente externo "1" en todos.
  for (let i = 0; i < 100 && ![...ratio.numer, ...ratio.denom].some((f) => f.n > 1); i++) ratio = randomRatio(rng, cfg);
  const { numer, denom } = ratio;
  const raised = [
    ...numer.map((f) => ({ f, side: 'num' as const })),
    ...denom.map((f) => ({ f, side: 'den' as const })),
  ];
  const powered = (list: Factor[]) => list.map((f) => powTerm(f.t, f.n));
  const nT = powered(numer);
  const dT = powered(denom);
  const steps = [powerStep(raised), ...combineSteps(nT, dT, false)];
  const hasQ = denom.length > 0;
  const intro = hasQ ? r`Simplifica la expresión. ${ASSUME}` : r`Simplifica la expresión.`;
  return simplifyProblem(
    'combinadas',
    numer,
    denom,
    intro,
    steps,
    [
      r`Empieza por las potencias: eleva cada paréntesis a su exponente (coeficiente incluido) y multiplica los exponentes de las variables.`,
      hasQ ? r`Después multiplica (suma los exponentes de cada letra) y divide (réstalos).` : r`Después multiplica: los exponentes de la misma letra se suman.`,
    ],
    level === 1 ? 50 : level === 2 ? 90 : 140,
  );
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: exponente faltante                                             */
/* -------------------------------------------------------------------------- */

function exponenteFaltante(rng: Rng, level: Level): Problem {
  const base = rng.pick(['x', 'a', 'b', 'p', 't', 'y', 'z'] as const);
  const u = rng.pick(['n', 'k'] as const);
  const kinds =
    level === 1 ? ['prod', 'quot-top', 'quot-bottom'] : level === 2 ? ['prod', 'quot-top', 'quot-bottom', 'pow-inner', 'pow-outer'] : ['prodquot', 'powprod', 'powquot'];
  const kind = rng.pick(kinds);
  const P = (e: number | string): string => (e === 1 ? base : `${base}^{${e}}`);

  let lhs = '';
  let lhsEx = '';
  let R = 0;
  let answer = 0;
  let steps: SolutionStep[] = [];
  const eq = (law: string, lawMath: string, eqMath: string, askQ: string, askA: number, solveText: string, solveMath: string): SolutionStep[] => [
    step(law, lawMath),
    step(r`Si dos potencias de la misma base son iguales, sus exponentes son iguales. Plantea la ecuación.`, eqMath, { prompt: askQ, answer: ans.num(askA) }),
    step(solveText, solveMath),
  ];

  for (let i = 0; i < 200; i++) {
    const q = rng.int(2, 6);
    switch (kind) {
      case 'prod': {
        const w = rng.int(2, 7);
        R = q + w;
        answer = w;
        lhs = r`${P(u)} \cdot ${P(q)}`;
        lhsEx = `2^n*2^${q}`;
        steps = eq(r`Las dos potencias tienen la misma base, así que al multiplicarlas se **suman** los exponentes.`, r`${P(`${u} + ${q}`)} = ${P(R)}`, r`${u} + ${q} = ${R}`, r`¿Cuánto vale $${R} - ${q}$?`, w, r`Despeja $${u}$ restando $${q}$.`, r`${u} = ${R} - ${q} = ${w}`);
        break;
      }
      case 'quot-top': {
        const w = rng.int(2, 6);
        R = w;
        answer = q + w;
        lhs = r`\frac{${P(u)}}{${P(q)}}`;
        lhsEx = `2^n/2^${q}`;
        steps = eq(r`En un cociente de la misma base se **restan** los exponentes: el de arriba menos el de abajo.`, r`${P(`${u} - ${q}`)} = ${P(R)}`, r`${u} - ${q} = ${R}`, r`¿Cuánto vale $${R} + ${q}$?`, answer, r`Despeja $${u}$ sumando $${q}$.`, r`${u} = ${R} + ${q} = ${answer}`);
        break;
      }
      case 'quot-bottom': {
        const w = rng.int(2, 6);
        R = w;
        answer = q;
        lhs = r`\frac{${P(q + w)}}{${P(u)}}`;
        lhsEx = `2^${q + w}/2^n`;
        steps = eq(r`En un cociente de la misma base se **restan** los exponentes: el de arriba menos el de abajo.`, r`${P(`${q + w} - ${u}`)} = ${P(R)}`, r`${q + w} - ${u} = ${R}`, r`¿Cuánto vale $${q + w} - ${R}$?`, q, r`Despeja $${u}$: pasa $${u}$ al lado derecho y $${R}$ al izquierdo.`, r`${u} = ${q + w} - ${R} = ${q}`);
        break;
      }
      case 'pow-inner': {
        const b = rng.int(2, 5);
        answer = rng.int(2, 6);
        R = answer * b;
        lhs = r`\left(${P(u)}\right)^{${b}}`;
        lhsEx = `(2^n)^${b}`;
        steps = eq(r`En una potencia de una potencia se **multiplican** los exponentes.`, r`${P(`${u} \\cdot ${b}`)} = ${P(R)}`, r`${b}${u} = ${R}`, r`¿Cuánto vale $${R} \div ${b}$?`, answer, r`Despeja $${u}$ dividiendo entre $${b}$.`, r`${u} = \frac{${R}}{${b}} = ${answer}`);
        break;
      }
      case 'pow-outer': {
        const a = rng.int(2, 5);
        answer = rng.int(2, 6);
        R = a * answer;
        lhs = r`\left(${P(a)}\right)^{${u}}`;
        lhsEx = `(2^${a})^n`;
        steps = eq(r`En una potencia de una potencia se **multiplican** los exponentes.`, r`${P(`${a} \\cdot ${u}`)} = ${P(R)}`, r`${a}${u} = ${R}`, r`¿Cuánto vale $${R} \div ${a}$?`, answer, r`Despeja $${u}$ dividiendo entre $${a}$.`, r`${u} = \frac{${R}}{${a}} = ${answer}`);
        break;
      }
      case 'prodquot': {
        const p = rng.int(2, 6);
        const d = rng.int(2, 6);
        answer = rng.int(2, 7);
        R = answer + p - d;
        lhs = r`\frac{${P(u)} \cdot ${P(p)}}{${P(d)}}`;
        lhsEx = `2^n*2^${p}/2^${d}`;
        steps = eq(r`Arriba, en el producto, se **suman** los exponentes; después, en el cociente, se **restan** los de abajo.`, r`${P(`${u} + ${p} - ${d}`)} = ${P(`${u} ${fmt.signed(p - d)}`)} = ${P(R)}`, r`${u} ${fmt.signed(p - d)} = ${R}`, r`¿Cuánto vale $${p} - ${d}$?`, p - d, r`Despeja $${u}$ pasando $${fmt.paren(p - d)}$ al otro lado con signo contrario.`, r`${u} = ${R} ${p - d < 0 ? '+' : '-'} ${Math.abs(p - d)} = ${answer}`);
        break;
      }
      case 'powprod': {
        const a = rng.int(2, 4);
        const b = rng.int(2, 3);
        answer = rng.int(2, 6);
        R = a * b + answer;
        lhs = r`\left(${P(a)}\right)^{${b}} \cdot ${P(u)}`;
        lhsEx = `(2^${a})^${b}*2^n`;
        steps = eq(r`Primero la potencia de una potencia (se **multiplican** los exponentes); después el producto (se **suman**).`, r`${P(`${a} \\cdot ${b}`)} \cdot ${P(u)} = ${P(`${a * b} + ${u}`)} = ${P(R)}`, r`${a * b} + ${u} = ${R}`, r`¿Cuánto vale $${R} - ${a * b}$?`, answer, r`Despeja $${u}$ restando $${a * b}$.`, r`${u} = ${R} - ${a * b} = ${answer}`);
        break;
      }
      default: {
        const b = rng.int(2, 4);
        answer = rng.int(2, 5);
        const c = rng.int(1, answer * b - 2);
        R = answer * b - c;
        lhs = r`\frac{\left(${P(u)}\right)^{${b}}}{${P(c)}}`;
        lhsEx = `(2^n)^${b}/2^${c}`;
        steps = eq(r`Arriba, potencia de una potencia: se **multiplican** los exponentes. Luego, en el cociente, se **restan** los de abajo.`, r`${P(`${b}${u} - ${c}`)} = ${P(R)}`, r`${b}${u} - ${c} = ${R}`, r`¿Cuánto vale $${R} + ${c}$?`, R + c, r`Suma $${c}$ a los dos lados y divide entre $${b}$.`, r`${u} = \frac{${R + c}}{${b}} = ${answer}`);
      }
    }
    if (answer >= 2 && answer <= 12 && R >= 2 && R <= 24) break;
  }

  return {
    variant: 'exponente-faltante',
    statement: r`Halla el valor de $${u}$ que cumple la igualdad. Supón que $${base} \neq 0$ y $${base} \neq 1$. $$${lhs} = ${P(R)}$$`,
    answer: ans.num(answer),
    oracle: { kind: 'roots', lhs: lhsEx, rhs: `2^${R}`, var: 'n' },
    solution: steps,
    hints: [
      r`Aplica la ley que corresponde (sumar, restar o multiplicar exponentes) para dejar una sola potencia de $${base}$ en el lado izquierdo.`,
      r`Cuando las bases son iguales, los exponentes también: escribe una ecuación para $${u}$ y resuélvela.`,
    ],
    seconds: level === 1 ? 45 : level === 2 ? 70 : 100,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'exponentes/leyes-exponentes',

  lesson: {
    intro: r`Un exponente cuenta cuántas veces se multiplica una base por sí misma: $x^{4} = x \cdot x \cdot x \cdot x$. De ahí salen unas pocas reglas que evitan escribir todos los factores: al **multiplicar** potencias de la misma base **sumas** los exponentes, al **dividir** los **restas**, y al elevar una potencia a otra los **multiplicas**. Con ellas simplificas en un renglón expresiones que de otro modo ocuparían una página.`,

    visual: {
      text: r`En la primera tabla cada ley se ve «por dentro», con todos los factores escritos. Fíjate en los colores: en $x^{\azul{2}} \cdot x^{\rojo{3}}$ el grupo \azul{azul} tiene 2 factores y el \rojo{rojo} tiene 3; al juntarlos hay $\azul{2} + \rojo{3} = \verde{5}$ factores, por eso el exponente es \verde{5}. En el cociente, los factores \rojo{rojos} de arriba se cancelan con los de abajo y quedan los \verde{verdes}: $\azul{5} - \rojo{2} = \verde{3}$. En la potencia de una potencia hay \rojo{3} grupos de \azul{2} factores: $\rojo{3} \cdot \azul{2} = \verde{6}$. La segunda tabla comprueba las tres leyes con números.`,
      figures: [
        {
          figure: table({
            headers: [r`Ley`, r`Con todos los factores`, r`Resultado`],
            rows: [
              [r`$x^{\azul{2}} \cdot x^{\rojo{3}}$`, r`$(\azul{x \cdot x})(\rojo{x \cdot x \cdot x})$`, r`$x^{\verde{5}}$`],
              [r`$\dfrac{x^{\azul{5}}}{x^{\rojo{2}}}$`, r`$\dfrac{\rojo{x \cdot x} \cdot \verde{x \cdot x \cdot x}}{\rojo{x \cdot x}}$`, r`$x^{\verde{3}}$`],
              [r`$(x^{\azul{2}})^{\rojo{3}}$`, r`$(\azul{x \cdot x})(\azul{x \cdot x})(\azul{x \cdot x})$`, r`$x^{\verde{6}}$`],
            ],
            alt: `Tabla con tres leyes de los exponentes. Producto: x al cuadrado por x al cubo tiene cinco factores x. Cociente: x a la quinta entre x al cuadrado deja tres factores x. Potencia de una potencia: tres grupos de dos x dan x a la sexta.`,
          }),
          caption: r`Suma en el producto, resta en el cociente, multiplica en la potencia de una potencia.`,
        },
        {
          figure: table({
            headers: [r`Expresión`, r`Con números`, r`Con la ley`],
            rows: [
              [r`$2^{\azul{3}} \cdot 2^{\rojo{2}}$`, r`$8 \cdot 4 = 32$`, r`$2^{\azul{3}+\rojo{2}} = 2^{\verde{5}} = 32$`],
              [r`$\dfrac{3^{\azul{4}}}{3^{\rojo{2}}}$`, r`$\dfrac{81}{9} = 9$`, r`$3^{\azul{4}-\rojo{2}} = 3^{\verde{2}} = 9$`],
              [r`$(2^{\azul{2}})^{\rojo{3}}$`, r`$4^{3} = 64$`, r`$2^{\azul{2}\cdot\rojo{3}} = 2^{\verde{6}} = 64$`],
            ],
            alt: `Tabla que comprueba las leyes con números: dos al cubo por dos al cuadrado es treinta y dos, que es dos a la quinta; tres a la cuarta entre tres al cuadrado es nueve, que es tres al cuadrado; dos al cuadrado, todo al cubo, es sesenta y cuatro, que es dos a la sexta.`,
          }),
          caption: r`Las dos columnas dan siempre el mismo valor: las leyes solo son un atajo.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en un exponente como un contador de factores. Equis al cuadrado son dos equis multiplicadas; equis al cubo son tres. ' +
        'Si multiplicas equis al cuadrado por equis al cubo, juntas dos equis con tres equis y tienes cinco equis multiplicadas: equis a la quinta. ' +
        'Por eso, al multiplicar la misma base, los exponentes se suman. ' +
        'Al dividir pasa lo contrario. En equis a la quinta entre equis al cuadrado, se van dos equis de arriba con las dos de abajo y quedan tres: equis al cubo. Al dividir, los exponentes se restan. ' +
        'Y si elevas una potencia a otra potencia, como equis al cuadrado, todo al cubo, repites tres veces el grupo de dos equis: son seis equis. Ahí los exponentes se multiplican. ' +
        'Cuando hay números delante, los números se multiplican o se dividen por su lado, y cada letra se trabaja por el suyo. Y si un número está dentro de un paréntesis con exponente, también se eleva. ' +
        'Un solo cuidado: solo se suman o se restan los exponentes cuando la base es la misma.',
      mnemonic: 'Producto, sumas; cociente, restas; potencia de potencia, multiplicas.',
      selfTalk: 'Explica en voz alta por qué equis al cuadrado por equis al cubo es equis a la quinta y no equis a la sexta.',
    },

    reading: {
      text: r`**Definición.** Para un entero positivo $n$, $a^{n} = \underbrace{a \cdot a \cdots a}_{n \text{ factores}}$; $a$ es la **base** y $n$ el **exponente**. Además, $a$ elevada a la uno es simplemente $a$.

**Leyes** (con $m$ y $n$ enteros positivos):

1. $a^{m} \cdot a^{n} = a^{m+n}$
2. $\dfrac{a^{m}}{a^{n}} = a^{m-n}$, con $a \neq 0$ y $m > n$
3. $(a^{m})^{n} = a^{mn}$
4. $(ab)^{n} = a^{n}b^{n}$
5. $\left(\dfrac{a}{b}\right)^{n} = \dfrac{a^{n}}{b^{n}}$, con $b \neq 0$

**Procedimiento para simplificar un monomio.**

1. Resuelve primero las potencias: eleva el coeficiente y las variables de cada paréntesis (leyes 3, 4 y 5).
2. Multiplica o divide los coeficientes numéricos, como siempre.
3. Para cada variable, suma los exponentes en los productos y réstalos en los cocientes.
4. Escribe el resultado con cada variable una sola vez.

**Notas.**

- Las leyes 1 y 2 exigen **la misma base**: $x^{2} \cdot y^{3}$ no se puede reducir, y $2^{3} \cdot 2^{4} = 2^{7}$ pero **no** $4^{7}$.
- Una variable sin exponente tiene exponente $1$.
- El exponente de afuera afecta también al coeficiente: $(2x^{3})^{2} = 4x^{6}$.
- Cuidado con el signo: $(-2)^{2} = 4$, pero $-2^{2} = -4$ (el exponente solo afecta a lo que está pegado a él).
- En este tema los exponentes de los cocientes se mantienen positivos ($m > n$); el caso $m \le n$ se estudia en el tema de exponentes cero y negativos.`,
      terms: [
        { term: 'Base', def: r`El número o la expresión que se multiplica por sí misma; en $a^{n}$ es $a$.` },
        { term: 'Exponente', def: r`El número de veces que aparece la base como factor; en $a^{n}$ es $n$.` },
        { term: 'Potencia', def: r`La expresión $a^{n}$ completa, o su valor.` },
      ],
    },

    kinesthetic: {
      activity: r`Antes de tocar nada, **escribe en una hoja** $x^{3} \cdot x^{2}$ con todos los factores y cuéntalos; luego haz lo mismo con $\dfrac{x^{5}}{x^{2}}$ tachando los factores que se cancelan. Después usa los deslizadores $m$ y $n$: la curva \azul{azul} es $x^{m} \cdot x^{n}$ y la curva \rojo{roja} punteada es $x^{m+n}$. **Predice** qué pasará antes de mover cada deslizador. Busca dos pares distintos $(m, n)$ con la misma suma y observa qué curva se ve. ¿Qué te dice eso de las dos expresiones?`,
      explore: {
        params: [
          { name: 'm', label: 'm', min: 1, max: 5, step: 1, value: 2 },
          { name: 'n', label: 'n', min: 1, max: 5, step: 1, value: 3 },
        ],
        graph: graph({
          x: [-1.5, 1.5],
          y: [-3, 3],
          fns: [
            { expr: 'x^m*x^n', color: 'azul' },
            { expr: 'x^(m+n)', color: 'rojo', dashed: true },
          ],
          alt: `Dos curvas que se encimen exactamente: la azul es x elevada a m por x elevada a n, y la roja punteada es x elevada a m más n. Siempre coinciden.`,
        }),
        readouts: [
          { label: r`Suma $m + n$`, expr: 'm+n', decimals: 0 },
          { label: r`Valor de $x^{m} \cdot x^{n}$ en $x = 1.2$`, expr: '1.2^m*1.2^n', decimals: 3 },
          { label: r`Valor de $x^{m+n}$ en $x = 1.2$`, expr: '1.2^(m+n)', decimals: 3 },
        ],
        prompt: r`La curva \azul{azul} y la \rojo{roja} punteada son la misma: $x^{m} \cdot x^{n} = x^{m+n}$. Comprueba que las dos lecturas numéricas coinciden para cualquier $m$ y $n$.`,
      },
    },

    formulas: [
      r`a^{m} \cdot a^{n} = a^{m+n}`,
      r`\dfrac{a^{m}}{a^{n}} = a^{m-n}`,
      r`(a^{m})^{n} = a^{mn}`,
      r`(ab)^{n} = a^{n}b^{n}`,
      r`\left(\dfrac{a}{b}\right)^{n} = \dfrac{a^{n}}{b^{n}}`,
    ],

    mistakes: [
      {
        wrong: r`$x^{3} \cdot x^{4} = x^{12}$`,
        right: r`$x^{3} \cdot x^{4} = x^{7}$`,
        why: r`El exponente cuenta factores: tres $x$ más cuatro $x$ son siete $x$. Multiplicar los exponentes solo corresponde a una potencia de una potencia, como $(x^{3})^{4}$.`,
      },
      {
        wrong: r`$(2x^{3})^{2} = 2x^{6}$`,
        right: r`$(2x^{3})^{2} = 4x^{6}$`,
        why: r`El exponente de afuera afecta a todo lo que está dentro del paréntesis, también al coeficiente: $2^{2} = 4$.`,
      },
      {
        wrong: r`$2^{3} \cdot 2^{4} = 4^{7}$`,
        right: r`$2^{3} \cdot 2^{4} = 2^{7}$`,
        why: r`La base no cambia: se conserva y solo se suman los exponentes. Multiplicar las bases ($2 \cdot 2$) mezcla dos ideas distintas.`,
      },
    ],

    realWorld: r`Si duplicas la arista de un cubo, su volumen se multiplica por $2^{3} = 8$; las leyes de los exponentes son la base para manejar áreas, volúmenes, crecimiento y fórmulas de física que escalan con potencias.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'potencias':
        return potencias(rng, level);
      case 'combinadas':
        return combinadas(rng, level);
      case 'exponente-faltante':
        return exponenteFaltante(rng, level);
      default:
        return productoCociente(rng, level);
    }
  },
});
