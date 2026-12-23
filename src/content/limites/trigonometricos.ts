/**
 * Límites trigonométricos especiales: lím sen(x)/x = 1 y lím (1 − cos x)/x = 0 (x → 0, en radianes).
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, Poly, gcd } from '@/content/kit';
import type { Level, Problem, Rng, SimpleAnswer, SolutionStep } from '@/core/types';
import { linEx, linTex } from './_limites-b';

const VARIANTS = ['multiplo', 'con-coseno', 'cociente'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Utilidades                                                                 */
/* -------------------------------------------------------------------------- */

const LIM0 = r`\lim_{x \to 0}`;

/** Respuesta de un límite finito (fracción irreducible, entero o 0). */
function limAnswer(v: Frac): SimpleAnswer {
  return v.isZero() ? ans.num(0) : ans.frac(v.n, v.d);
}

/** `c · rest` sin multiplicadores triviales (1 se omite, −1 pasa a signo). */
function times(c: Frac, rest: string): string {
  if (c.equals(1)) return rest;
  if (c.equals(-1)) return `-${rest}`;
  return `${fmt.num(c)} \\cdot ${rest}`;
}

/** Entero de valor absoluto entre lo y hi, con signo negativo con probabilidad `pNeg`. */
function signedInt(rng: Rng, lo: number, hi: number, pNeg: number): number {
  const v = rng.int(lo, hi);
  return rng.bool(pNeg) ? -v : v;
}

const sen = (arg: string): string => r`\sen(${arg})`;
const tan = (arg: string): string => r`\tan(${arg})`;
const cos = (arg: string): string => r`\cos(${arg})`;

/* -------------------------------------------------------------------------- */
/*  Variante 1: múltiplos del argumento                                        */
/* -------------------------------------------------------------------------- */

type Kind = 'sen-x' | 'sen-sen' | 'tan-x' | 'x-sen' | 'tan-sen';

function multiplo(rng: Rng, level: Level): Problem {
  const kinds: Kind[] =
    level === 1 ? ['sen-x', 'sen-sen'] : level === 2 ? ['sen-x', 'sen-sen', 'tan-x', 'x-sen', 'tan-sen'] : ['tan-sen', 'tan-x', 'x-sen', 'sen-sen'];
  const kind = rng.pick(kinds);
  const max = level === 1 ? 6 : level === 2 ? 7 : 9;
  const pNeg = level === 1 ? 0 : level === 2 ? 0.3 : 0.5;
  let a = 2;
  let b = 3;
  for (let i = 0; i < 200; i++) {
    a = signedInt(rng, 1, max, pNeg);
    b = signedInt(rng, 1, max, pNeg);
    if (Math.abs(a) === Math.abs(b)) continue;
    if (level === 1 && kind === 'sen-x' && b > 3) continue; // números amables
    break;
  }
  const A = fmt.coef(a, 'x');
  const B = fmt.coef(b, 'x');
  const R = Frac.of(a, b);
  const Rinv = Frac.of(b, a);

  let fnTex: string;
  let fnEx: string;
  let value: Frac;
  let rewrite: string;
  let ratioAsk: Frac;
  let lim: string;
  let why: string;
  const ea = ex.coef(a, 'x');
  const eb = ex.coef(b, 'x');

  switch (kind) {
    case 'sen-x':
      fnTex = r`\frac{${sen(A)}}{${B}}`;
      fnEx = `sin(${ea})/(${eb})`;
      value = R;
      ratioAsk = R;
      rewrite = times(R, r`\frac{${sen(A)}}{${A}}`);
      lim = `${times(R, '1')}`;
      why = r`Para usar $\lim \frac{\sen u}{u} = 1$, lo que está dentro del seno, $${A}$, debe aparecer también abajo. Multiplica y divide por $${a}$ para lograrlo: $\frac{1}{${B}} = ${fmt.num(R)} \cdot \frac{1}{${A}}$.`;
      break;
    case 'sen-sen':
      fnTex = r`\frac{${sen(A)}}{${sen(B)}}`;
      fnEx = `sin(${ea})/sin(${eb})`;
      value = R;
      ratioAsk = R;
      rewrite = times(R, r`\frac{${sen(A)}}{${A}} \cdot \frac{${B}}{${sen(B)}}`);
      lim = `${times(R, r`1 \cdot 1`)}`;
      why = r`Escribe cada seno sobre su propio argumento: multiplica y divide por $${A}$ y por $${B}$. Los $x$ se cancelan y queda el cociente $\frac{${A}}{${B}} = ${fmt.num(R)}$ fuera.`;
      break;
    case 'tan-x':
      fnTex = r`\frac{${tan(A)}}{${B}}`;
      fnEx = `tan(${ea})/(${eb})`;
      value = R;
      ratioAsk = R;
      rewrite = times(R, r`\frac{${sen(A)}}{${A}} \cdot \frac{1}{${cos(A)}}`);
      lim = `${times(R, r`1 \cdot 1`)}`;
      why = r`Escribe $\tan u = \frac{\sen u}{\cos u}$ y multiplica y divide por $${a}$ para que abajo aparezca $${A}$, igual que dentro del seno.`;
      break;
    case 'x-sen':
      fnTex = r`\frac{${B}}{${sen(A)}}`;
      fnEx = `(${eb})/sin(${ea})`;
      value = Rinv;
      ratioAsk = Rinv;
      rewrite = times(Rinv, r`\frac{${A}}{${sen(A)}}`);
      lim = `${times(Rinv, '1')}`;
      why = r`Aquí el seno está abajo. Multiplica y divide por $${a}$ para que arriba aparezca $${A}$, el mismo argumento del seno: queda $\frac{${A}}{\sen(${A})}$, el recíproco del límite fundamental.`;
      break;
    default:
      fnTex = r`\frac{${tan(A)}}{${sen(B)}}`;
      fnEx = `tan(${ea})/sin(${eb})`;
      value = R;
      ratioAsk = R;
      rewrite = times(R, r`\frac{${sen(A)}}{${A}} \cdot \frac{${B}}{${sen(B)}} \cdot \frac{1}{${cos(A)}}`);
      lim = `${times(R, r`1 \cdot 1 \cdot 1`)}`;
      why = r`Escribe $\tan u = \frac{\sen u}{\cos u}$ y pon cada seno sobre su propio argumento multiplicando y dividiendo por $${A}$ y por $${B}$. Fuera queda $\frac{${A}}{${B}} = ${fmt.num(R)}$.`;
      break;
  }

  const finalVal = fmt.num(value);
  const askText =
    kind === 'x-sen' ? r`¿Qué número queda multiplicando a $\frac{${A}}{\sen(${A})}$?` : r`¿Qué número queda multiplicando afuera (el cociente de los coeficientes)?`;
  const limFacts =
    kind === 'x-sen'
      ? r`Cuando $x \to 0$, $${A} \to 0$ y $\frac{${A}}{\sen(${A})} \to 1$.`
      : kind === 'sen-sen' || kind === 'tan-sen'
        ? r`Cuando $x \to 0$, $${A} \to 0$ y $${B} \to 0$, así que $\frac{\sen(${A})}{${A}} \to 1$ y $\frac{${B}}{\sen(${B})} \to 1$${kind === 'tan-sen' ? r`; además $\cos(${A}) \to \cos 0 = 1$` : ''}.`
        : r`Cuando $x \to 0$, $${A} \to 0$, así que $\frac{\sen(${A})}{${A}} \to 1$${kind === 'tan-x' ? r`; además $\cos(${A}) \to \cos 0 = 1$` : ''}.`;

  return {
    variant: 'multiplo',
    statement: r`Calcula $${LIM0} ${fnTex}$. Escribe la respuesta como entero o fracción simplificada.`,
    answer: limAnswer(value),
    oracle: { kind: 'limit', f: fnEx, at: 0 },
    seconds: level === 1 ? 60 : level === 2 ? 90 : 110,
    hints: [
      r`Sustituir da $\frac{0}{0}$. Busca llevar la expresión a la forma $\frac{\sen u}{u}$ (o su recíproca) con $u \to 0$: lo de dentro del seno debe ser idéntico a lo de abajo.`,
      r`Multiplica y divide por el coeficiente que haga falta, y recuerda que $\lim_{u \to 0} \frac{\sen u}{u} = 1$.`,
    ],
    solution: [
      step(r`Al sustituir $x = 0$ el numerador y el denominador valen $0$: es una forma $\frac{0}{0}$. No se puede cancelar, pero sí relacionarla con $\lim_{u \to 0} \frac{\sen u}{u} = 1$.`),
      step(why, r`f(x) = ${rewrite}`, { prompt: askText, answer: limAnswer(ratioAsk) }),
      step(
        r`${limFacts} Por las leyes de los límites, el límite del producto es el producto de los límites.`,
        r`${LIM0} f(x) = ${lim === finalVal ? lim : `${lim} = ${finalVal}`}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: con 1 − cos                                                    */
/* -------------------------------------------------------------------------- */

function conCoseno(rng: Rng, level: Level): Problem {
  if (level === 1) {
    const a = rng.int(2, 6);
    const b = rng.pick([1, 2, 3, 4].filter((v) => v !== a));
    const A = fmt.coef(a, 'x');
    const B = fmt.coef(b, 'x');
    const R = Frac.of(a, b);
    return {
      variant: 'con-coseno',
      statement: r`Calcula $${LIM0} \dfrac{1 - ${cos(A)}}{${B}}$.`,
      answer: ans.num(0),
      oracle: { kind: 'limit', f: `(1 - cos(${ex.coef(a, 'x')}))/(${ex.coef(b, 'x')})`, at: 0 },
      seconds: 60,
      hints: [
        r`Sustituir da $\frac{0}{0}$. Usa $\lim_{u \to 0} \frac{1 - \cos u}{u} = 0$: abajo debe aparecer lo mismo que dentro del coseno.`,
        r`Multiplica y divide por $${a}$ para que abajo quede $${A}$.`,
      ],
      solution: [
        step(r`Al sustituir $x = 0$ resulta $\frac{1 - 1}{0} = \frac{0}{0}$: forma indeterminada. Hay que relacionarla con $\lim_{u \to 0} \frac{1 - \cos u}{u} = 0$.`),
        step(
          r`Abajo hace falta $${A}$, el mismo argumento del coseno. Multiplica y divide por $${a}$.`,
          r`\frac{1 - ${cos(A)}}{${B}} = ${times(R, r`\frac{1 - ${cos(A)}}{${A}}`)}`,
          { prompt: r`¿Qué número queda multiplicando afuera?`, answer: limAnswer(R) },
        ),
        step(
          r`Cuando $x \to 0$, $${A} \to 0$ y $\frac{1 - \cos(${A})}{${A}} \to 0$. Un número fijo por algo que tiende a $0$ tiende a $0$.`,
          r`${LIM0} \frac{1 - ${cos(A)}}{${B}} = ${times(R, '0')} = 0`,
        ),
      ],
    };
  }

  // Nivel 2 y 3: (T + 1 − cos(bx)) / (c x), con T = px, sen(ax) o tan(ax).
  const tKind = rng.pick(level === 2 ? ['px', 'sen', 'sen'] : ['sen', 'tan', 'tan']) as 'px' | 'sen' | 'tan';
  const max = level === 2 ? 6 : 8;
  let t = 2;
  let b = 3;
  let c = 4;
  for (let i = 0; i < 200; i++) {
    t = signedInt(rng, 1, max, level === 2 ? 0.25 : 0.5);
    b = signedInt(rng, 1, max, 0.3);
    c = signedInt(rng, 1, max, level === 2 ? 0.25 : 0.5);
    if (Math.abs(t) === Math.abs(c)) continue;
    break;
  }
  const T = tKind === 'px' ? fmt.coef(t, 'x') : tKind === 'sen' ? sen(fmt.coef(t, 'x')) : tan(fmt.coef(t, 'x'));
  const TEx = tKind === 'px' ? ex.coef(t, 'x') : `${tKind === 'sen' ? 'sin' : 'tan'}(${ex.coef(t, 'x')})`;
  const Bx = fmt.coef(b, 'x');
  const Cx = fmt.coef(c, 'x');
  const A = fmt.coef(t, 'x');
  const Tv = Frac.of(t, c); // valor de la primera parte
  const Bv = Frac.of(b, c);
  const numTex = `${T} + 1 - ${cos(Bx)}`;

  const firstRewrite =
    tKind === 'px'
      ? r`\frac{${T}}{${Cx}} = ${fmt.num(Tv)}`
      : tKind === 'sen'
        ? r`\frac{${T}}{${Cx}} = ${times(Tv, r`\frac{${T}}{${A}}`)}`
        : r`\frac{${T}}{${Cx}} = ${times(Tv, r`\frac{${sen(A)}}{${A}} \cdot \frac{1}{${cos(A)}}`)}`;

  return {
    variant: 'con-coseno',
    statement: r`Calcula $${LIM0} \dfrac{${numTex}}{${Cx}}$. Escribe la respuesta como entero o fracción simplificada.`,
    answer: limAnswer(Tv),
    oracle: { kind: 'limit', f: `(${TEx} + 1 - cos(${ex.coef(b, 'x')}))/(${ex.coef(c, 'x')})`, at: 0 },
    seconds: level === 2 ? 100 : 130,
    hints: [
      r`Separa la fracción en dos: una con $${T}$ y otra con $1 - ${cos(Bx)}$. Cada una se resuelve con su límite fundamental.`,
      r`Con $\lim_{u \to 0} \frac{1 - \cos u}{u} = 0$, la parte del coseno aporta $0$ al resultado.`,
    ],
    solution: [
      step(r`Al sustituir $x = 0$ el numerador vale $0 + 1 - 1 = 0$ y el denominador $0$: es una forma $\frac{0}{0}$.`),
      step(
        r`Separa la fracción en dos sumandos; cada uno tiene límite si lo llevas a una forma fundamental.`,
        r`f(x) = \frac{${T}}{${Cx}} + \frac{1 - ${cos(Bx)}}{${Cx}}`,
      ),
      step(
        tKind === 'px'
          ? r`En el primer sumando se cancela $x$ (con $x \neq 0$).`
          : tKind === 'sen'
            ? r`Primer sumando: multiplica y divide por $${t}$ para que abajo quede $${A}$, igual que dentro del seno, y usa $\frac{\sen u}{u} \to 1$.`
            : r`Primer sumando: escribe $\tan u = \frac{\sen u}{\cos u}$, multiplica y divide por $${t}$ y usa $\frac{\sen u}{u} \to 1$ y $\cos(${A}) \to 1$.`,
        tKind === 'px' ? firstRewrite : r`${firstRewrite} \;\longrightarrow\; ${fmt.num(Tv)}`,
        { prompt: r`¿A qué valor tiende el primer sumando cuando $x \to 0$?`, answer: limAnswer(Tv) },
      ),
      Bv.equals(1)
        ? step(
            r`Segundo sumando: abajo ya está $${Bx}$, el mismo argumento del coseno. Es el límite fundamental $\frac{1 - \cos u}{u} \to 0$.`,
            r`\frac{1 - ${cos(Bx)}}{${Cx}} \;\longrightarrow\; 0`,
          )
        : step(
            r`Segundo sumando: multiplica y divide por $${b}$ para que abajo quede $${Bx}$, el argumento del coseno. Como $\frac{1 - \cos u}{u} \to 0$, este sumando tiende a $0$.`,
            r`\frac{1 - ${cos(Bx)}}{${Cx}} = ${times(Bv, r`\frac{1 - ${cos(Bx)}}{${Bx}}`)} \;\longrightarrow\; ${fmt.paren(Bv)} \cdot 0 = 0`,
          ),
      step(r`El límite de la suma es la suma de los límites.`, r`${LIM0} f(x) = ${fmt.num(Tv)} + 0 = ${fmt.num(Tv)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: cociente con un polinomio                                      */
/* -------------------------------------------------------------------------- */

function cociente(rng: Rng, level: Level): Problem {
  if (level < 3) {
    const useTan = level === 2 && rng.bool(0.35);
    const a = level === 1 ? rng.int(1, 5) : signedInt(rng, 1, 6, 0.3);
    let c = 1;
    for (let i = 0; i < 100; i++) {
      c = signedInt(rng, 2, level === 1 ? 5 : 6, level === 1 ? 0.3 : 0.4);
      if (Math.abs(c) !== Math.abs(a)) break;
    }
    const A = fmt.coef(a, 'x');
    const fnName = useTan ? tan(A) : sen(A);
    const fnEx = `${useTan ? 'tan' : 'sin'}(${ex.coef(a, 'x')})`;
    const factored = r`x(${linTex(-c)})`;
    const expanded = Poly.of(1, c, 0).toLatex();
    const den = level === 1 ? factored : expanded;
    const R = Frac.of(a, c); // a / c
    const steps: SolutionStep[] = [
      step(r`Al sustituir $x = 0$ se obtiene $\frac{0}{0}$, porque $${fnName}$ y el denominador valen $0$.`),
    ];
    if (level === 2) {
      steps.push(
        step(r`Factoriza el denominador sacando factor común $x$; ese $x$ es el que se parecerá al argumento del ${useTan ? 'tangente' : 'seno'}.`, r`${expanded} = ${factored}`),
      );
    }
    steps.push(
      step(
        r`Separa el factor $\frac{1}{x}$ y el factor $\frac{1}{${linTex(-c)}}$. En el primero, multiplica y divide por $${a}$ para que abajo aparezca $${A}$.`,
        r`f(x) = ${times(Frac.of(a), useTan ? r`\frac{${sen(A)}}{${A}} \cdot \frac{1}{${cos(A)}}` : r`\frac{${fnName}}{${A}}`)} \cdot \frac{1}{${linTex(-c)}}`,
        { prompt: r`¿Qué número queda multiplicando afuera de $\frac{${sen(A)}}{${A}}$?`, answer: ans.num(a) },
      ),
    );
    steps.push(
      step(
        r`Cuando $x \to 0$: $\frac{\sen(${A})}{${A}} \to 1$${useTan ? r`, $\cos(${A}) \to 1$` : ''} y $\frac{1}{${linTex(-c)}} \to ${fmt.frac(1, c)}$ (el denominador no se anula en $x = 0$).`,
        r`${LIM0} f(x) = ${times(Frac.of(a), r`1 \cdot ${fmt.paren(Frac.of(1, c))}`)} = ${fmt.num(R)}`,
      ),
    );
    return {
      variant: 'cociente',
      statement: r`Calcula $${LIM0} \dfrac{${fnName}}{${den}}$. Escribe la respuesta como entero o fracción simplificada.`,
      answer: limAnswer(R),
      oracle: { kind: 'limit', f: `${fnEx}/(${Poly.of(1, c, 0).toExpr()})`, at: 0 },
      seconds: level === 1 ? 70 : 100,
      hints: [
        r`Sustituir da $\frac{0}{0}$. Aísla la parte $\frac{\sen(${A})}{x}$ y deja el resto del denominador como otro factor.`,
        r`El otro factor, $\frac{1}{${linTex(-c)}}$, ya se puede evaluar en $x = 0$.`,
      ],
      solution: steps,
    };
  }

  // Nivel 3: x → a (a ≠ 0), sen(x − a) / ((x − a)(x − s))
  let a = 2;
  let s = -1;
  let n = 1;
  for (let i = 0; i < 200; i++) {
    a = rng.intNZ(-5, 5);
    s = rng.intNZ(-5, 5);
    n = rng.pick([1, 1, 2, 3, -1, -2]);
    if (a !== s && Math.abs(a - s) !== 1 && a - s !== n && a - s !== -n) break;
  }
  const pol = Poly.fromRoots([a, s]); // (x − a)(x − s) desarrollado
  const sub = linTex(a);
  const V = Frac.of(n, a - s);
  const numTex = fmt.coef(n, sen(sub));
  const numEx = n === 1 ? `sin(${linEx(a)})` : `${n}*sin(${linEx(a)})`;
  const aTex = fmt.num(a);
  const limA = r`\lim_{x \to ${aTex}}`;
  return {
    variant: 'cociente',
    statement: r`Calcula $${limA} \dfrac{${numTex}}{${pol.toLatex()}}$. Escribe la respuesta como entero o fracción simplificada.`,
    answer: limAnswer(V),
    oracle: { kind: 'limit', f: `(${numEx})/(${pol.toExpr()})`, at: a },
    seconds: 130,
    hints: [
      r`El límite es en $x = ${aTex}$, no en $0$: el argumento del seno, $${sub}$, es lo que tiende a $0$. Factoriza el denominador buscando el factor $${sub}$.`,
      r`Con $u = ${sub}$, $u \to 0$ cuando $x \to ${aTex}$, y $\frac{\sen u}{u} \to 1$.`,
    ],
    solution: [
      step(r`Al sustituir $x = ${aTex}$, el seno vale $\sen 0 = 0$ y el denominador también: es una forma $\frac{0}{0}$. El argumento $${sub}$ tiende a $0$.`),
      step(
        r`Factoriza el denominador: debe aparecer el factor $${sub}$, el mismo argumento del seno.`,
        r`${pol.toLatex()} = ${r`(${sub})(${linTex(s)})`}`,
        { prompt: r`¿Cuál es el otro factor del denominador (además de $${sub}$)? Escríbelo como expresión en $x$.`, answer: ans.expr(linEx(s)) },
      ),
      step(
        r`Separa el cociente en $\frac{\sen(${sub})}{${sub}}$ y el resto.`,
        r`f(x) = \frac{\sen(${sub})}{${sub}} \cdot \frac{${n}}{${linTex(s)}}`,
      ),
      step(
        r`Con $u = ${sub} \to 0$, el primer factor tiende a $1$. El segundo ya se puede evaluar en $x = ${aTex}$, donde $${linTex(s)}$ vale $${a - s}$ (no es $0$).`,
        r`${limA} f(x) = 1 \cdot \frac{${n}}{${aTex} - ${fmt.paren(s)}} = ${fmt.num(V)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'limites/trigonometricos',

  lesson: {
    intro: r`Hay dos límites trigonométricos que conviene conocer de memoria: $\lim_{x \to 0} \frac{\sen x}{x} = 1$ y $\lim_{x \to 0} \frac{1 - \cos x}{x} = 0$ (con $x$ en radianes). Casi todos los demás límites con senos, cosenos y tangentes de forma $\frac{0}{0}$ se resuelven llevándolos a estos: lo que está dentro de la función trigonométrica debe ser idéntico a lo que está abajo, y debe tender a $0$.`,

    visual: {
      text: r`La primera gráfica es $f(x) = \dfrac{\sen x}{x}$: no está definida en $x = 0$ (el \rojo{hueco}), pero la curva \azul{azul} sube hacia el punto $(0, 1)$ desde los dos lados, y la recta \verde{verde} $y = 1$ marca ese valor. La segunda gráfica, $\dfrac{1 - \cos x}{x}$, se acerca al \rojo{hueco} en $(0, 0)$. La tabla confirma los dos límites con números.

Para usar el límite, \azul{lo de dentro del seno} debe coincidir con \naranja{lo de abajo}. Si no coincide, se multiplica y divide por lo que falta:

$$\frac{\sen(\azul{3x})}{5x} = \frac{3}{5} \cdot \frac{\sen(\azul{3x})}{\naranja{3x}} \;\longrightarrow\; \frac{3}{5} \cdot 1 = \frac{3}{5}$$`,
      figures: [
        {
          figure: graph({
            x: [-10, 10],
            y: [-0.5, 1.3],
            fns: [{ expr: 'sin(x)/x', color: 'azul' }],
            hlines: [{ at: 1, color: 'verde', dashed: true, label: r`y = 1` }],
            points: [{ x: 0, y: 1, color: 'rojo', open: true }],
            alt: `Gráfica de seno de equis entre equis: una campana central con máximo cerca del punto cero coma uno, con un hueco en ese punto, y ondulaciones que se amortiguan hacia los lados. Una recta verde punteada marca y igual a uno.`,
          }),
          caption: r`$\dfrac{\sen x}{x}$ se acerca a \verde{$1$} cuando $x \to 0$, aunque en $0$ hay un \rojo{hueco}.`,
        },
        {
          figure: graph({
            x: [-10, 10],
            y: [-1, 1],
            fns: [{ expr: '(1-cos(x))/x', color: 'azul' }],
            points: [{ x: 0, y: 0, color: 'rojo', open: true }],
            alt: `Gráfica de uno menos coseno de equis, entre equis. Pasa por el origen con un hueco, sube con pendiente positiva a la derecha y baja a la izquierda, con ondulaciones que se amortiguan.`,
          }),
          caption: r`$\dfrac{1 - \cos x}{x}$ se acerca a $0$ cuando $x \to 0$.`,
        },
        {
          figure: table({
            headers: [r`$x$`, '0.5', '0.1', '0.01', '0.001'],
            rows: [
              [r`$\dfrac{\sen x}{x}$`, '0.95885', '0.99833', '0.99998', '1.00000'],
              [r`$\dfrac{1 - \cos x}{x}$`, '0.24483', '0.04996', '0.00500', '0.00050'],
            ],
            alt: 'Tabla de valores. Para equis igual a cero punto cinco, cero punto uno, cero punto cero uno y cero punto cero cero uno, seno de equis entre equis da cero punto noventa y cinco, cero punto noventa y nueve, casi uno y uno. Uno menos coseno de equis entre equis da cero punto veinticuatro, cero punto cero cinco, cero punto cero cero cinco y cero punto cero cero cero cinco.',
          }),
          caption: r`La primera fila tiende a $1$; la segunda, a $0$.`,
        },
      ],
    },

    auditory: {
      script:
        'Hay un límite famoso: cuando equis se acerca a cero, el seno de equis entre equis se acerca a uno. Si lo piensas, tiene sentido. Para ángulos muy pequeños, medidos en radianes, el seno de un ángulo y el ángulo mismo casi son iguales, así que al dividirlos sale casi uno. ' +
        'La regla de oro es esta: lo que está dentro del seno tiene que ser exactamente lo mismo que lo que está abajo, y ambos deben acercarse a cero. ' +
        'Si arriba tienes el seno de tres equis y abajo cinco equis, falta que abajo haya tres equis. Entonces multiplicas y divides por tres: queda tres quintos por el seno de tres equis entre tres equis, y ese último pedazo tiende a uno. La respuesta es tres quintos. ' +
        'El otro límite es uno menos coseno de equis, entre equis, y este tiende a cero. No lo confundas con el del seno. ' +
        'Y recuerda siempre trabajar en radianes.',
      mnemonic: 'Lo de dentro del seno es lo de abajo: arreglo el coeficiente y el seno sobre su argumento vale uno.',
      selfTalk: '¿Cómo calcularías el límite del seno de siete equis entre dos equis cuando equis tiende a cero? Explica en voz alta qué multiplicas y divides, y por qué.',
    },

    reading: {
      text: r`**Límites fundamentales.** Con $x$ en radianes,
$$\lim_{x \to 0} \frac{\sen x}{x} = 1, \qquad \lim_{x \to 0} \frac{1 - \cos x}{x} = 0.$$
**Consecuencia (cambio de variable).** Si $u = g(x) \to 0$ cuando $x \to a$ (con $g(x) \neq 0$ cerca de $a$), entonces $\lim_{x \to a} \dfrac{\sen u}{u} = 1$ y $\lim_{x \to a} \dfrac{1 - \cos u}{u} = 0$. En particular, para $a, b \neq 0$:
$$\lim_{x \to 0} \frac{\sen(ax)}{bx} = \frac{a}{b}, \qquad \lim_{x \to 0} \frac{\tan(ax)}{bx} = \frac{a}{b}, \qquad \lim_{x \to 0} \frac{\sen(ax)}{\sen(bx)} = \frac{a}{b}.$$

**Procedimiento.**

1. Comprueba que al sustituir resulta $\frac{0}{0}$ (si no, basta sustituir).
2. Reescribe con $\tan u = \frac{\sen u}{\cos u}$ y factoriza lo que haga falta.
3. Multiplica y divide por los coeficientes necesarios para que cada $\sen u$ (o $1 - \cos u$) quede dividido entre **su propio argumento** $u$.
4. Aplica las leyes de los límites: el límite de un producto (o suma) es el producto (o suma) de los límites, y $\cos 0 = 1$.

**Notas.**

- Solo valen en radianes. Con grados el límite de $\frac{\sen x°}{x}$ es $\frac{\pi}{180}$.
- Lo que está dentro de la función trigonométrica debe tender a $0$: $\lim_{x \to \infty} \frac{\sen x}{x}$ es otro problema (se resuelve por compresión).
- $\sen$ es una función, no un factor: $\frac{\sen(3x)}{x}$ no se simplifica cancelando $x$.`,
      terms: [
        { term: 'Límite fundamental', def: r`Cualquiera de los límites $\lim_{x \to 0} \frac{\sen x}{x} = 1$ y $\lim_{x \to 0} \frac{1 - \cos x}{x} = 0$.` },
        { term: 'Radián', def: r`Unidad de ángulo en la que los límites fundamentales son válidos; $\pi$ radianes equivalen a $180°$.` },
      ],
    },

    kinesthetic: {
      activity: r`Explora $f(x) = \dfrac{\sen(ax)}{bx}$. Para cada pareja de valores, **predice** el límite en $x = 0$ antes de mirar la lectura. 1) Pon $a = 1$, $b = 1$ y comprueba el límite fundamental. 2) Con $b = 1$, sube $a$ de uno en uno: ¿qué pasa con la altura del hueco? 3) Consigue un límite igual a $2$ y otro igual a $\frac{1}{2}$ con parejas distintas. 4) Con $a$ y $b$ iguales, ¿cuánto vale el límite? Compara siempre con $\frac{a}{b}$.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 1, max: 6, step: 1, value: 3 },
          { name: 'b', label: 'b', min: 1, max: 4, step: 1, value: 1 },
        ],
        graph: graph({
          x: [-8, 8],
          y: [-2, 7],
          fns: [{ expr: 'sin(a*x)/(b*x)', color: 'azul' }],
          hlines: [{ at: 'a/b', color: 'verde', dashed: true }],
          points: [{ x: 0, y: 'a/b', color: 'rojo', open: true }],
          alt: `Gráfica de seno de a por equis, entre b por equis: una campana central con un hueco en el punto cero coma a entre b, y ondulaciones que se amortiguan. Una recta verde punteada marca la altura a entre b.`,
        }),
        readouts: [
          { label: r`Límite en $x = 0$ (es $\frac{a}{b}$)`, expr: 'a/b', decimals: 3 },
          { label: r`$f(0.001)$`, expr: 'sin(a*0.001)/(b*0.001)', decimals: 4 },
        ],
        prompt: r`El \rojo{hueco} está a la altura $\frac{a}{b}$, marcada por la recta \verde{punteada}; $f(0.001)$ ya casi coincide con ella.`,
      },
    },

    formulas: [
      r`\lim_{x \to 0} \frac{\sen x}{x} = 1`,
      r`\lim_{x \to 0} \frac{1 - \cos x}{x} = 0`,
      r`\lim_{x \to 0} \frac{\sen(ax)}{bx} = \frac{a}{b} \quad (a, b \neq 0)`,
      r`\lim_{x \to 0} \frac{\tan x}{x} = 1`,
    ],

    mistakes: [
      {
        wrong: r`$\lim_{x \to 0} \dfrac{\sen(3x)}{x} = 1$`,
        right: r`$\lim_{x \to 0} \dfrac{\sen(3x)}{x} = 3 \cdot \lim_{x \to 0} \dfrac{\sen(3x)}{3x} = 3$`,
        why: r`El límite fundamental exige que abajo esté lo mismo que dentro del seno. Aquí dentro está $3x$ y abajo $x$: multiplica y divide por $3$.`,
      },
      {
        wrong: r`$\dfrac{\sen(3x)}{x} = \sen(3)$`,
        right: r`$\dfrac{\sen(3x)}{x} = 3\,\dfrac{\sen(3x)}{3x}$`,
        why: r`$\sen$ es una función, no un factor que se pueda sacar: $\sen(3x) \neq 3x \cdot \sen$. No se puede «cancelar» la $x$ de dentro con la de abajo.`,
      },
      {
        wrong: r`$\lim_{x \to 0} \dfrac{1 - \cos x}{x} = 1$`,
        right: r`$\lim_{x \to 0} \dfrac{1 - \cos x}{x} = 0$`,
        why: r`Se confunde con el límite del seno. El numerador $1 - \cos x$ se acerca a $0$ mucho más rápido que $x$ (mira la tabla: $0.00050$ para $x = 0.001$).`,
      },
    ],

    realWorld: r`Este límite justifica la aproximación $\sen\theta \approx \theta$ (con $\theta$ en radianes) para ángulos pequeños, que se usa para simplificar el movimiento de un péndulo y la óptica de rayos cercanos al eje.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'con-coseno':
        return conCoseno(rng, level);
      case 'cociente':
        return cociente(rng, level);
      default:
        return multiplo(rng, level);
    }
  },
});
