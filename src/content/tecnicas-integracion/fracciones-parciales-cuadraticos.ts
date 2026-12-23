/**
 * Fracciones parciales con factores cuadráticos irreducibles y con división previa.
 * Variantes: lineal × cuadrático, cuadrático que exige completar el cuadrado, y fracciones impropias.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { arctan, lnAbs, lnPos, overC, lead, linFactor, termsEx, termsTex, type Term } from './_tecnicas-integracion-b';

const VARIANTS = ['lineal-cuadratico', 'completar-cuadrado', 'division-previa'] as const;
type Variant = (typeof VARIANTS)[number];

const nz = (x: Frac): number => x.toNumber();

/** `n/d = resultado` (n/d es entero); sin fracción cuando d = ±1. */
function quot(n: number, d: number): string {
  const s = Math.sign(d);
  return Math.abs(d) === 1 ? `${n * s}` : r`\frac{${n * s}}{${Math.abs(d)}} = ${(n * s) / Math.abs(d)}`;
}

/** Integral de un polinomio como lista de términos (sin constante). */
function polyIntegralTerms(q: Poly): Term[] {
  const P = q.integ();
  const out: Term[] = [];
  for (let k = P.degree; k >= 1; k--) {
    const c = P.coef(k);
    if (c.isZero()) continue;
    out.push({ c, tex: k === 1 ? 'x' : `x^{${k}}`, ex: k === 1 ? 'x' : `x^${k}` });
  }
  return out;
}

/** Enunciado estándar. */
function statement(numer: Poly, denTex: string): string {
  return r`Calcula la integral indefinida (escribe también la constante de integración $C$):

$$\int \frac{${numer.toLatex('x')}}{${denTex}}\,\dd x$$`;
}

/** Cierra el problema con la respuesta, el oráculo y las trampas comunes. */
function build(
  variant: Variant,
  numer: Poly,
  denTex: string,
  denEx: string,
  terms: Term[],
  rest: Pick<Problem, 'hints' | 'solution' | 'seconds'>,
  traps: Problem['traps'] = [],
): Problem {
  const exprAns = termsEx(terms);
  return {
    variant,
    statement: statement(numer, denTex),
    answer: ans.antiderivative(exprAns),
    answerLatex: `${termsTex(terms)} + C`,
    oracle: { kind: 'antiderivative', f: `(${numer.toExpr('x')})/(${denEx})` },
    traps,
    ...rest,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: factor lineal por factor cuadrático (x² + c²)                  */
/* -------------------------------------------------------------------------- */

function linealCuadratico(rng: Rng, level: Level): Problem {
  const R = level === 1 ? 2 : level === 2 ? 3 : 4;
  const c = rng.pick(level === 1 ? [1, 2] : [1, 2, 3]);
  const k = c * c;
  const a = rng.intNZ(-R, R);
  const A = rng.intNZ(-R, R);
  const B = rng.intNZ(-R, R);
  const Dn = level === 1 ? c * rng.intNZ(-2, 2) : rng.intNZ(-R, R);

  const Q = Poly.of(1, 0, k);
  const lin = Poly.of(1, -a);
  const N = Q.scale(A).add(Poly.of(B, Dn).mul(lin));
  const Dpoly = lin.mul(Q);
  const factored = r`${linFactor(a)}\left(x^{2} + ${k}\right)`;
  const denTex = level === 3 ? Dpoly.toLatex('x') : factored;
  const n2 = nz(N.coef(2));
  const n1 = nz(N.coef(1));
  const Na = nz(N.eval(a));

  const arg = overC(c);
  const coefB = Frac.of(B, 2);
  const coefD = Frac.of(Dn, c);
  const terms: Term[] = [lnAbs(A, a), lnPos(coefB, `x^{2} + ${k}`, `x^2 + ${k}`), arctan(coefD, arg.tex, arg.ex)];

  const intLin = r`\int \frac{\dd x}{x ${fmt.signed(-a)}}`;
  const intX = r`\int \frac{x\,\dd x}{x^{2} + ${k}}`;
  const intC = r`\int \frac{\dd x}{x^{2} + ${k}}`;

  const solution = [
    ...(level === 3
      ? [
          step(
            r`Factoriza el denominador agrupando términos: saca factor común en las dos primeras y en las dos últimas.`,
            r`${Dpoly.toLatex('x')} = x^{2}${linFactor(a)} ${fmt.signed(k)}${linFactor(a)} = ${factored}`,
            { prompt: r`El factor cuadrático irreducible tiene la forma $x^{2} + k$. ¿Cuánto vale $k$?`, answer: ans.num(k) },
          ),
        ]
      : []),
    step(
      r`El factor $x^{2} + ${k}$ no tiene raíces reales (siempre es positivo), así que es irreducible y su fracción parcial lleva un numerador **lineal** $Bx + D$. El factor $x ${fmt.signed(-a)}$ lleva una constante $A$.`,
      r`\frac{${N.toLatex('x')}}{${factored}} = \frac{A}{x ${fmt.signed(-a)}} + \frac{Bx + D}{x^{2} + ${k}}`,
    ),
    step(
      r`Multiplica ambos lados por el denominador para eliminar las fracciones.`,
      r`${N.toLatex('x')} = A\left(x^{2} + ${k}\right) + \left(Bx + D\right)${linFactor(a)}`,
    ),
    step(
      r`Para hallar $A$, sustituye $x = ${a}$: el segundo sumando se anula porque $x ${fmt.signed(-a)} = 0$.`,
      r`${fmt.num(Na)} = A\left(${a * a + k}\right) \;\Rightarrow\; A = ${A}`,
      { prompt: r`¿Cuánto vale $A$?`, answer: ans.num(A) },
    ),
    step(
      r`Compara los coeficientes de $x^{2}$ y de $x$ a ambos lados. El de $x^{2}$ es $A + B$; el de $x$ es $${fmt.terms([[1, 'D'], [-a, 'B']])}$.`,
      r`A + B = ${n2} \Rightarrow B = ${B}, \qquad D - ${fmt.paren(a)}\cdot ${fmt.paren(B)} = ${n1} \Rightarrow D = ${Dn}`,
      { prompt: r`¿Cuánto vale $D$?`, answer: ans.num(Dn) },
    ),
    step(
      r`Sustituye y separa en tres integrales sencillas.`,
      fmt.terms([[A, intLin], [B, intX], [Dn, intC]]),
    ),
    step(
      r`Intégralas una por una. La primera es un logaritmo. En la segunda usa $u = x^{2} + ${k}$, $\dd u = 2x\,\dd x$, por eso aparece $\frac{1}{2}$. La tercera es del tipo $\int \frac{\dd x}{x^{2} + c^{2}} = \frac{1}{c}\arctan\frac{x}{c}$ con $c = ${c}$.`,
      r`${termsTex(terms)} + C`,
    ),
  ];

  const traps: Problem['traps'] = [];
  if (!coefB.equals(1)) {
    const wrong = [terms[0], lnPos(B, `x^{2} + ${k}`, `x^2 + ${k}`), terms[2]];
    traps.push({
      answer: `${termsEx(wrong)} + C`,
      message: r`Al integrar $\frac{x}{x^{2} + ${k}}$ con $u = x^{2} + ${k}$ tienes $\dd u = 2x\,\dd x$, así que $x\,\dd x = \frac{\dd u}{2}$: falta el factor $\frac{1}{2}$.`,
    });
  }
  if (c > 1) {
    const wrong = [terms[0], terms[1], arctan(Dn, arg.tex, arg.ex)];
    traps.push({
      answer: `${termsEx(wrong)} + C`,
      message: r`La integral $\int \frac{\dd x}{x^{2} + c^{2}}$ vale $\frac{1}{c}\arctan\frac{x}{c}$: falta dividir entre $c = ${c}$.`,
    });
  }

  return build(
    'lineal-cuadratico',
    N,
    denTex,
    `(${ex_lin(a)})*(x^2 + ${k})`,
    terms,
    {
      seconds: level === 3 ? 240 : 180,
      hints: [
        r`Como $x^{2} + ${k}$ no se factoriza en los reales, su fracción parcial es $\frac{Bx + D}{x^{2} + ${k}}$, con numerador lineal.`,
        r`Multiplica por el denominador y sustituye $x = ${a}$ para obtener $A$ de inmediato; el resto sale comparando coeficientes.`,
      ],
      solution,
    },
    traps,
  );
}

const ex_lin = (a: number): string => (a === 0 ? 'x' : `x ${a < 0 ? '+' : '-'} ${Math.abs(a)}`);

/* -------------------------------------------------------------------------- */
/*  Variante 2: cuadrático irreducible general (completar el cuadrado)         */
/* -------------------------------------------------------------------------- */

function completarCuadrado(rng: Rng, level: Level): Problem {
  let p = 1, h = 1, B = 2, Dn = 1, a = 1, A = 1;
  for (let i = 0; i < 200; i++) {
    p = rng.intNZ(-3, 3);
    if (level === 1) {
      h = rng.pick([1, 2]);
      B = 2 * rng.intNZ(-2, 2);
      Dn = B * p + h * rng.intNZ(-2, 2);
    } else {
      h = rng.pick([1, 2, 3]);
      B = rng.intNZ(-5, 5);
      Dn = rng.intNZ(-5, 5);
    }
    const m = Dn - B * p;
    if (m === 0) continue;
    a = rng.intNZ(-3, 3);
    A = rng.intNZ(-3, 3);
    break;
  }
  const q = p * p + h * h;
  const Qp = Poly.of(1, 2 * p, q);
  const Qtex = Qp.toLatex('x');
  const Qex = Qp.toExpr('x');
  const m = Dn - B * p;
  const composite = level === 3;
  const lin = Poly.of(1, -a);
  const N = composite ? Qp.scale(A).add(Poly.of(B, Dn).mul(lin)) : Poly.of(B, Dn);
  const denTex = composite ? r`${linFactor(a)}\left(${Qtex}\right)` : Qtex;
  const denEx = composite ? `(${ex_lin(a)})*(${Qex})` : Qex;

  const shiftTex = h === 1 ? fmt.linear(1, p) : r`\frac{${fmt.linear(1, p)}}{${h}}`;
  const shiftEx = h === 1 ? `x ${p < 0 ? '-' : '+'} ${Math.abs(p)}` : `(x ${p < 0 ? '-' : '+'} ${Math.abs(p)})/${h}`;
  const lnT = lnPos(Frac.of(B, 2), Qtex, Qex);
  const atT = arctan(Frac.of(m, h), shiftTex, shiftEx);
  const terms: Term[] = composite ? [lnAbs(A, a), lnT, atT] : [lnT, atT];

  const quadSteps = [
    step(
      r`Comprueba que $${Qtex}$ es irreducible: su discriminante es negativo, así que no hay raíces reales. Complétalo a un cuadrado perfecto para ver la forma $(x + p)^{2} + h^{2}$.`,
      r`${Qtex} = \left(x ${fmt.signed(p)}\right)^{2} + ${h * h}`,
      { prompt: r`¿Cuánto vale el discriminante $b^{2} - 4ac$ de $${Qtex}$?`, answer: ans.num(4 * p * p - 4 * q) },
    ),
    step(
      r`Escribe el numerador como un múltiplo de la derivada del denominador, que es $${fmt.linear(2, 2 * p)}$, más una constante: $${fmt.linear(B, Dn)} = ${fmt.coef(Frac.of(B, 2), String.raw`\left(${fmt.linear(2, 2 * p)}\right)`)} + \left(${Dn} - ${fmt.paren(B)}\cdot ${fmt.paren(p)}\right)$.`,
      r`\frac{${fmt.linear(B, Dn)}}{${Qtex}} = \frac{${fmt.coef(Frac.of(B, 2), String.raw`\left(${fmt.linear(2, 2 * p)}\right)`)}}{${Qtex}} + \frac{${m}}{${Qtex}}`,
      { prompt: r`¿Cuánto vale la constante $${Dn} - ${fmt.paren(B)}\cdot ${fmt.paren(p)}$?`, answer: ans.num(m) },
    ),
    step(
      r`Integra cada parte. La primera es del tipo $\int \frac{u'}{u}\,\dd x = \ln|u|$ con $u = ${Qtex}$ (siempre positivo, no hace falta valor absoluto). En la segunda usa $v = x ${fmt.signed(p)}$ y $\int \frac{\dd v}{v^{2} + h^{2}} = \frac{1}{h}\arctan\frac{v}{h}$ con $h = ${h}$.`,
      r`${termsTex([lnT, atT])} + C`,
    ),
  ];

  let solution;
  const traps: Problem['traps'] = [];
  if (!composite) {
    solution = quadSteps;
  } else {
    const Na = nz(N.eval(a));
    const Qa = a * a + 2 * p * a + q;
    const Bc = nz(N.coef(2)) - A;
    const n1 = nz(N.coef(1));
    solution = [
      step(
        r`El factor cuadrático $${Qtex}$ es irreducible (discriminante negativo), así que su fracción parcial lleva numerador lineal.`,
        r`\frac{${N.toLatex('x')}}{${denTex}} = \frac{A}{x ${fmt.signed(-a)}} + \frac{Bx + D}{${Qtex}}`,
      ),
      step(
        r`Multiplica por el denominador y sustituye $x = ${a}$, que anula el término con $Bx + D$.`,
        r`${fmt.num(Na)} = A\left(${Qa}\right) \;\Rightarrow\; A = ${A}`,
        { prompt: r`¿Cuánto vale $A$?`, answer: ans.num(A) },
      ),
      step(
        r`Compara coeficientes: el de $x^{2}$ es $A + B$ y el de $x$ es $${fmt.terms([[2 * p, 'A'], [1, 'D'], [-a, 'B']])}$.`,
        r`A + B = ${nz(N.coef(2))} \Rightarrow B = ${Bc}, \qquad ${2 * p}\cdot ${fmt.paren(A)} + D - ${fmt.paren(a)}\cdot ${fmt.paren(Bc)} = ${n1} \Rightarrow D = ${Dn}`,
      ),
      step(
        r`Separa la integral en la del factor lineal (un logaritmo) y la del cociente cuadrático.`,
        r`${lead(A)}\int \frac{\dd x}{x ${fmt.signed(-a)}} + \int \frac{${fmt.linear(B, Dn)}}{${Qtex}}\,\dd x`,
      ),
      ...quadSteps,
    ];
  }

  if (!Frac.of(B, 2).equals(1)) {
    const wrongTerms = composite ? [terms[0], lnPos(B, Qtex, Qex), atT] : [lnPos(B, Qtex, Qex), atT];
    traps.push({
      answer: `${termsEx(wrongTerms)} + C`,
      message: r`La derivada del denominador es $${fmt.linear(2, 2 * p)}$, que es el doble de lo que hay arriba en la parte con $x$: al integrar aparece $\frac{B}{2}$, no $B$.`,
    });
  }
  if (h > 1 || p !== 0) {
    const wrongAt = arctan(m, shiftTex, shiftEx);
    if (h > 1) {
      traps.push({
        answer: `${termsEx(composite ? [terms[0], lnT, wrongAt] : [lnT, wrongAt])} + C`,
        message: r`Falta dividir entre $h = ${h}$: $\int \frac{\dd v}{v^{2} + h^{2}} = \frac{1}{h}\arctan\frac{v}{h}$.`,
      });
    }
  }

  return build(
    'completar-cuadrado',
    N,
    denTex,
    denEx,
    terms,
    {
      seconds: composite ? 270 : 200,
      hints: [
        r`El denominador cuadrático no se factoriza. Complétalo a un cuadrado: $x^{2} + bx + c = \left(x + \frac{b}{2}\right)^{2} + \left(c - \frac{b^{2}}{4}\right)$.`,
        r`Separa el numerador en un múltiplo de la derivada del denominador (da un logaritmo) más una constante (da un arco tangente).`,
      ],
      solution,
    },
    traps,
  );
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: división previa                                                */
/* -------------------------------------------------------------------------- */

function divisionPrevia(rng: Rng, level: Level): Problem {
  const irreducible = rng.bool(level === 1 ? 0.5 : 0.45);
  const qdeg = level === 1 ? 0 : level === 2 ? 1 : 2;
  const qc: number[] = [];
  for (let d = qdeg; d >= 0; d--) qc.push(d === qdeg ? rng.intNZ(-3, 3) : rng.int(-3, 3));
  const q = Poly.of(...qc);
  const quotientTex = q.toLatex('x');

  if (!irreducible) {
    // D = (x − a)(x − b); N = q·D + A(x − b) + B(x − a)
    let a = 1, b = 2;
    for (let i = 0; i < 100; i++) {
      [a, b] = rng.distinctInts(2, -4, 4, [0]);
      if (a !== 0 || b !== 0) break;
    }
    const A = rng.intNZ(-4, 4);
    const B = rng.intNZ(-4, 4);
    const D = Poly.fromRoots([a, b]);
    const Rm = Poly.of(1, -b).scale(A).add(Poly.of(1, -a).scale(B));
    const N = q.mul(D).add(Rm);
    const dm = N.divmod(D);
    if (!dm.q.equals(q) || !dm.r.equals(Rm)) throw new Error('división previa inconsistente');
    const denFactored = r`${linFactor(a)}${linFactor(b)}`;
    const denTex = level === 1 ? denFactored : D.toLatex('x');
    const Ra = nz(Rm.eval(a));
    const Rb = nz(Rm.eval(b));
    const terms: Term[] = [...polyIntegralTerms(q), lnAbs(A, a), lnAbs(B, b)];
    const solution = [
      step(
        r`El grado del numerador (${N.degree}) es mayor o igual que el del denominador (2), así que primero se **divide**: $\frac{N}{D} = q + \frac{R}{D}$ con el grado de $R$ menor que 2.`,
        r`\frac{${N.toLatex('x')}}{${D.toLatex('x')}} = ${quotientTex} + \frac{${Rm.toLatex('x')}}{${D.toLatex('x')}}`,
        { prompt: r`¿Cuál es el cociente $q(x)$ de la división?`, answer: ans.expr(q.toExpr('x')) },
      ),
      step(
        level === 1 ? r`El denominador ya está factorizado.` : r`Factoriza el denominador buscando dos números que multiplicados den $${D.coef(0).toLatex()}$ y sumados den $${D.coef(1).toLatex()}$.`,
        r`${D.toLatex('x')} = ${denFactored}`,
      ),
      step(
        r`Descompón la fracción propia en fracciones parciales y multiplica por el denominador. Sustituye $x = ${a}$ para hallar $A$ y $x = ${b}$ para hallar $B$.`,
        r`\frac{${Rm.toLatex('x')}}{${denFactored}} = \frac{A}{x ${fmt.signed(-a)}} + \frac{B}{x ${fmt.signed(-b)}}, \qquad A = ${quot(Ra, a - b)},\quad B = ${quot(Rb, b - a)}`,
        { prompt: r`Si $\frac{${Rm.toLatex('x')}}{${denFactored}} = \frac{A}{x ${fmt.signed(-a)}} + \frac{B}{x ${fmt.signed(-b)}}$, ¿cuánto vale $A$?`, answer: ans.num(A) },
      ),
      step(
        r`Integra el polinomio término a término y cada fracción como logaritmo.`,
        r`${termsTex(terms)} + C`,
      ),
    ];
    return build('division-previa', N, denTex, `(${ex_lin(a)})*(${ex_lin(b)})`, terms, {
      seconds: level === 1 ? 150 : 220,
      hints: [
        r`Compara los grados: si el del numerador no es menor que el del denominador, divide antes de descomponer.`,
        r`Después de dividir, la parte que sobra tiene grado menor que el denominador: ahora sí se descompone en fracciones parciales.`,
      ],
      solution,
    });
  }

  // D = x² + c²;  N = q·D + (Bx + Dn)
  const c = rng.pick(level === 1 ? [1, 2] : [1, 2, 3]);
  const k = c * c;
  const B = level === 1 ? 2 * rng.intNZ(-2, 2) : rng.intNZ(-5, 5);
  const Dn = level === 1 ? c * rng.intNZ(-2, 2) : rng.intNZ(-5, 5);
  const D = Poly.of(1, 0, k);
  const Rm = Poly.of(B, Dn);
  const N = q.mul(D).add(Rm);
  const dm = N.divmod(D);
  if (!dm.q.equals(q) || !dm.r.equals(Rm)) throw new Error('división previa inconsistente');
  const arg = overC(c);
  const terms: Term[] = [
    ...polyIntegralTerms(q),
    lnPos(Frac.of(B, 2), `x^{2} + ${k}`, `x^2 + ${k}`),
    arctan(Frac.of(Dn, c), arg.tex, arg.ex),
  ];
  const solution = [
    step(
      r`El grado del numerador (${N.degree}) es mayor o igual que el del denominador (2): primero se **divide**. El cociente es $${quotientTex}$ y el residuo es $${Rm.toLatex('x')}$, porque $${N.toLatex('x')} = \left(${quotientTex}\right)\left(x^{2} + ${k}\right) + \left(${Rm.toLatex('x')}\right)$.`,
      r`\frac{${N.toLatex('x')}}{x^{2} + ${k}} = ${quotientTex} + \frac{${Rm.toLatex('x')}}{x^{2} + ${k}}`,
      { prompt: r`¿Cuál es el cociente de la división?`, answer: ans.expr(q.toExpr('x')) },
    ),
    step(
      r`El factor $x^{2} + ${k}$ es irreducible y la fracción que sobró ya tiene numerador de grado menor: solo falta separar el numerador en sus dos términos.`,
      r`\frac{${Rm.toLatex('x')}}{x^{2} + ${k}} = \frac{${fmt.coef(B, 'x')}}{x^{2} + ${k}} + \frac{${Dn}}{x^{2} + ${k}}`,
    ),
    step(
      r`Integra: el polinomio término a término; la parte con $x$ con $u = x^{2} + ${k}$ (aparece $\frac{1}{2}$); la constante con $\int \frac{\dd x}{x^{2} + c^{2}} = \frac{1}{c}\arctan\frac{x}{c}$, con $c = ${c}$.`,
      r`${termsTex(terms)} + C`,
    ),
  ];
  return build('division-previa', N, r`x^{2} + ${k}`, `x^2 + ${k}`, terms, {
    seconds: level === 1 ? 140 : 200,
    hints: [
      r`El numerador tiene grado mayor o igual que el denominador: haz primero la división de polinomios.`,
      r`Lo que sobra tras dividir tiene grado menor que $x^{2} + ${k}$; sepáralo en una parte con $x$ y otra constante.`,
    ],
    solution,
  });
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'tecnicas-integracion/fracciones-parciales-cuadraticos',

  lesson: {
    intro: r`Cuando el denominador de una función racional tiene un factor cuadrático que no se puede factorizar con números reales, como $x^{2} + 4$, su fracción parcial lleva un numerador **lineal**: $\frac{Bx + D}{x^{2} + 4}$. Ese término se integra en dos pedazos: la parte que es la derivada del denominador da un logaritmo y la parte constante da un arco tangente. Si el grado del numerador no es menor que el del denominador, primero se divide.`,

    visual: {
      text: r`En la primera figura, la curva \morado{morada} es la función completa y es la suma de dos piezas: la \azul{azul}, que nace del factor lineal $x - 1$ y se dispara en su asíntota vertical, y la \rojo{roja}, que nace del factor cuadrático $x^{2} + 1$ y es suave en todo $\R$. Observa que la morada conserva la asíntota vertical de la azul, y que lejos del origen las tres curvas se acercan a 0.

$$\morado{\frac{1}{(x-1)(x^{2}+1)}} = \azul{\frac{1}{2(x-1)}} \rojo{- \frac{x + 1}{2\left(x^{2}+1\right)}}$$

La tabla resume qué fracción parcial corresponde a cada factor y cómo se integra: el factor lineal da un \azul{logaritmo}; el cuadrático irreducible da un \rojo{logaritmo} (de la parte con $x$) y un \verde{arco tangente} (de la parte constante).`,
      figures: [
        {
          figure: graph({
            x: [-3, 3],
            y: [-3, 3],
            fns: [
              { expr: '1/((x-1)*(x^2+1))', color: 'morado', label: r`f` },
              { expr: '1/(2*(x-1))', color: 'azul', dashed: true },
              { expr: '-(x+1)/(2*(x^2+1))', color: 'rojo', dashed: true },
            ],
            vlines: [{ at: 1, color: 'gris', dashed: true }],
            alt: `Tres curvas. La morada es la función completa y tiene una asíntota vertical en x igual a uno. La azul punteada es una hipérbola con la misma asíntota. La roja punteada es una curva suave que baja de forma gradual y no tiene asíntotas.`,
          }),
          caption: r`La función \morado{completa} es la suma de la pieza \azul{lineal} y la pieza \rojo{cuadrática}.`,
        },
        {
          figure: table({
            headers: [r`Factor del denominador`, r`Fracción parcial`, r`Al integrar`],
            rows: [
              [r`$\azul{x - a}$`, r`$\azul{\frac{A}{x - a}}$`, r`$\azul{A\ln\left|x - a\right|}$`],
              [
                r`$\rojo{x^{2} + c^{2}}$ (irreducible)`,
                r`$\rojo{\frac{Bx + D}{x^{2} + c^{2}}}$`,
                r`$\rojo{\frac{B}{2}\ln\left(x^{2} + c^{2}\right)} + \verde{\frac{D}{c}\arctan\frac{x}{c}}$`,
              ],
              [r`Numerador de grado $\geq$ el del denominador`, r`$\naranja{\text{polinomio}} + \dfrac{\text{residuo}}{\text{denominador}}$`, r`Se integra el polinomio y después cada fracción`],
            ],
            alt: `Tabla con tres filas: factor lineal, factor cuadrático irreducible y numerador de grado mayor o igual, con su fracción parcial y su integral.`,
          }),
          caption: r`Cada tipo de factor tiene su plantilla; la última fila se resuelve dividiendo antes.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en el denominador como una caja de piezas. Cada pieza lineal, como equis menos dos, aporta una fracción con un número arriba, y al integrarla sale un logaritmo. ' +
        'Pero hay piezas que ya no se pueden romper: equis al cuadrado más cuatro nunca vale cero con números reales. Esa pieza necesita más espacio arriba: un término con equis y un número. ' +
        'Y ese pedazo se integra en dos partes. La parte con equis es casi la derivada de la pieza de abajo, así que da un logaritmo, con la mitad del coeficiente. ' +
        'La parte que es solo un número da un arco tangente, dividido entre la raíz del número de abajo. ' +
        'Antes de todo, revisa el tamaño. Si arriba hay un polinomio de grado igual o mayor que el de abajo, primero divide, igual que cuando conviertes una fracción impropia en número mixto. ' +
        'Después descompón lo que sobra, integra cada pedazo y no olvides la constante.',
      mnemonic: 'Pieza lineal, un número arriba. Pieza irreducible, equis más número arriba.',
      selfTalk: '¿Por qué el factor equis al cuadrado más cuatro necesita un numerador con equis, y qué dos funciones aparecen al integrarlo?',
    },

    reading: {
      text: r`**Definición.** Un polinomio cuadrático $x^{2} + bx + c$ es *irreducible* sobre $\R$ si su discriminante $b^{2} - 4c$ es negativo. Toda función racional propia (grado del numerador menor que el del denominador) se descompone en fracciones parciales; a cada factor cuadrático irreducible le corresponde un término $\frac{Bx + D}{x^{2} + bx + c}$.

**Procedimiento.**

1. Si el grado del numerador es mayor o igual que el del denominador, divide: $\frac{N}{D} = q + \frac{R}{D}$, con el grado de $R$ menor que el de $D$.
2. Factoriza el denominador y plantea una fracción parcial por factor: $\frac{A}{x - a}$ para uno lineal, $\frac{Bx + D}{x^{2} + bx + c}$ para uno cuadrático irreducible.
3. Multiplica por el denominador y halla las constantes sustituyendo raíces y comparando coeficientes.
4. Integra cada término. Para el cuadrático, completa el cuadrado $x^{2} + bx + c = (x + p)^{2} + h^{2}$ y separa el numerador en un múltiplo de la derivada del denominador más una constante:
$$\int \frac{2x + b}{x^{2} + bx + c}\,\dd x = \ln\left(x^{2} + bx + c\right) + C, \qquad \int \frac{\dd v}{v^{2} + h^{2}} = \frac{1}{h}\arctan\frac{v}{h} + C.$$

**Notas.**

- Si el factor cuadrático es reducible (discriminante positivo), se factoriza y se trata como dos factores lineales.
- El argumento $x^{2} + bx + c$ del logaritmo es siempre positivo; el valor absoluto es innecesario.
- Para $\frac{Bx + D}{x^{2} + bx + c}$ la constante que acompaña al arco tangente es $D - \frac{Bb}{2}$ dividida entre $h$.`,
      terms: [
        { term: 'Factor cuadrático irreducible', def: r`Polinomio de grado 2 sin raíces reales (discriminante negativo), como $x^{2} + 1$.` },
        { term: 'Fracción propia', def: r`Fracción racional cuyo numerador tiene grado menor que el denominador.` },
        { term: 'Completar el cuadrado', def: r`Reescribir $x^{2} + bx + c$ como $(x + p)^{2} + h^{2}$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve los deslizadores $B$ y $D$: la curva \azul{azul} es $f(x) = \frac{Bx + D}{x^{2} + 1}$ y la \rojo{roja} es una antiderivada suya. **Predice** antes de mover. 1) Deja $D = 0$ y cambia $B$: ¿la roja es simétrica respecto al eje $y$? ¿por qué sube cuando $B > 0$? 2) Deja $B = 0$ y cambia $D$: ¿hacia qué alturas se aplana la roja a la izquierda y a la derecha? Compara con $\pm\frac{D\pi}{2}$. 3) Con ambos distintos de cero, ¿qué parte de la roja es el logaritmo y qué parte el arco tangente? Lee los coeficientes y comprueba.`,
      explore: {
        params: [
          { name: 'm', label: 'B', min: -4, max: 4, step: 1, value: 2 },
          { name: 'n', label: 'D', min: -4, max: 4, step: 1, value: 1 },
        ],
        graph: graph({
          x: [-5, 5],
          y: [-10, 10],
          fns: [
            { expr: '(m*x + n)/(x^2 + 1)', color: 'azul' },
            { expr: '(m/2)*ln(x^2 + 1) + n*atan(x)', color: 'rojo' },
          ],
          alt: `Dos curvas: la azul es la función con numerador lineal Bx más D sobre x al cuadrado más uno, y la roja es su antiderivada, que combina un logaritmo y un arco tangente.`,
        }),
        readouts: [
          { label: r`Coeficiente de $\ln\left(x^{2}+1\right)$ ($B/2$)`, expr: 'm/2', decimals: 1 },
          { label: r`Coeficiente de $\arctan x$ ($D$)`, expr: 'n', decimals: 0 },
        ],
        prompt: r`La curva \azul{azul} es $f$ y la \rojo{roja} es una antiderivada. Donde la azul es positiva, la roja sube.`,
      },
    },

    formulas: [
      r`\frac{N}{D} = q + \frac{R}{D} \quad (\text{grado } R < \text{grado } D)`,
      r`\frac{Bx + D}{x^{2} + bx + c} \quad (b^{2} - 4c < 0)`,
      r`\int \frac{2x + b}{x^{2} + bx + c}\,\dd x = \ln\left(x^{2} + bx + c\right) + C`,
      r`\int \frac{\dd x}{x^{2} + c^{2}} = \frac{1}{c}\arctan\frac{x}{c} + C`,
    ],

    mistakes: [
      {
        wrong: r`$\frac{1}{(x-1)(x^{2}+1)} = \frac{A}{x-1} + \frac{B}{x^{2}+1}$`,
        right: r`$\frac{1}{(x-1)(x^{2}+1)} = \frac{A}{x-1} + \frac{Bx + D}{x^{2}+1}$`,
        why: r`Al factor cuadrático irreducible le corresponde un numerador lineal. Con una constante no alcanzan las incógnitas para igualar todos los coeficientes.`,
      },
      {
        wrong: r`$\int \frac{x}{x^{2}+1}\,\dd x = \arctan x + C$`,
        right: r`$\int \frac{x}{x^{2}+1}\,\dd x = \frac{1}{2}\ln\left(x^{2}+1\right) + C$`,
        why: r`El arco tangente aparece solo cuando el numerador es una constante. Con $x$ arriba, la sustitución $u = x^{2} + 1$ ($\dd u = 2x\,\dd x$) da el logaritmo, con el factor $\frac{1}{2}$.`,
      },
      {
        wrong: r`$\frac{x^{2}}{x^{2}+1} = \frac{A}{x^{2}+1}$`,
        right: r`$\frac{x^{2}}{x^{2}+1} = 1 - \frac{1}{x^{2}+1}$`,
        why: r`Cuando el numerador tiene el mismo grado que el denominador, la fracción es impropia: hay que dividir antes. Si no, la descomposición no puede igualar la función.`,
      },
    ],

    realWorld: r`Las fracciones parciales con cuadráticos aparecen al resolver circuitos eléctricos y sistemas con vibraciones en ingeniería (transformada de Laplace), donde el arco tangente describe las oscilaciones.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'completar-cuadrado':
        return completarCuadrado(rng, level);
      case 'division-previa':
        return divisionPrevia(rng, level);
      default:
        return linealCuadratico(rng, level);
    }
  },
});
