/**
 * Problemas de valor inicial: hallar una función a partir de su derivada (o segunda derivada) y condiciones,
 * y movimiento rectilíneo (de la aceleración y la velocidad a la posición).
 * (Las antiderivadas básicas son el tema anterior.)
 */
import { defineTopic, r, ans, step, fmt, graph, table, tex, evaluate, Frac, Poly } from '@/content/kit';
import type { Level, Oracle, Problem, Rng, SolutionStep } from '@/core/types';
import { fr, integrate, pieceOf, polyTerms, sumStr, type Piece, type Term } from './_primitivas';
import { num } from './_optimizacion';

const VARIANTS = ['curva', 'segunda-derivada', 'movimiento', 'caida-libre'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Utilidades                                                                 */
/* -------------------------------------------------------------------------- */

const DOM_POS: Record<string, [number, number]> = { x: [0.5, 5] };
const DOM_TRIG: Record<string, [number, number]> = { x: [0.3, 1.2] };

/** Suma una constante entera a una expresión ya escrita como lista de términos. */
function withConst(terms: Term[], c: number): string {
  const ps = terms.map(pieceOf);
  if (c !== 0) ps.push({ neg: c < 0, mag: String(Math.abs(c)) });
  return sumStr(ps);
}

/** Sustituye la variable `x` por `(a)` para mostrar F(a). */
const subst = (F: string, a: number, v = 'x'): string => F.replace(new RegExp(v, 'g'), `(${a})`);

/** Con coeficiente de antiderivada entero: c = m·(p+1).n */
function friendly(rng: Rng, p: Frac): Term {
  const q = p.add(1);
  return { c: fr(q.n * rng.intNZ(-3, 3)), p };
}

/** Antiderivada de un polinomio sin constante. */
function antiPoly(P: Poly): Poly {
  const d = P.degree;
  const cs: Frac[] = [];
  for (let j = d + 1; j >= 1; j--) cs.push(P.coef(j - 1).div(j));
  cs.push(fr(0));
  return Poly.of(...cs);
}

const isInt = (v: number): boolean => Math.abs(v - Math.round(v)) < 1e-9;

/** Familias de funciones con valor entero en 0 (para condiciones iniciales en x = 0). */
interface Basis {
  g: string;
  G1: string;
  G1neg: boolean;
  G2: string;
  /** Signo total de la segunda antiderivada respecto a c·g. */
  G2neg: boolean;
}

const TRIG: Record<string, Basis> = {
  sin: { g: 'sin(x)', G1: 'cos(x)', G1neg: true, G2: 'sin(x)', G2neg: true },
  cos: { g: 'cos(x)', G1: 'sin(x)', G1neg: false, G2: 'cos(x)', G2neg: true },
  exp: { g: 'e^x', G1: 'e^x', G1neg: false, G2: 'e^x', G2neg: false },
};

/* -------------------------------------------------------------------------- */
/*  Variante: curva con pendiente conocida y un punto                          */
/* -------------------------------------------------------------------------- */

function curva(rng: Rng, level: Level): Problem {
  let slope: Term[] = [];
  let slopeStr = '';
  let FStr = '';
  let a = 0;
  let Fa = 0;
  let dom = DOM_POS;
  let extra: { g: string; G: string; neg: boolean; c: number }[] = [];
  for (let t = 0; t < 400; t++) {
    extra = [];
    dom = DOM_POS;
    if (level === 1) {
      const exps = rng.shuffle([0, 1, 2, 3]).slice(0, rng.int(2, 3)).sort((x, y) => y - x);
      slope = exps.map((e) => friendly(rng, fr(e)));
      a = rng.int(-2, 3);
    } else if (level === 2) {
      const special = rng.pick([fr(1, 2), fr(-2), fr(-3)]);
      const plain = rng.shuffle([fr(0), fr(1), fr(2)]).slice(0, 2);
      slope = [special, ...plain].sort((x, y) => y.cmp(x)).map((p) => friendly(rng, p));
      a = rng.pick([1, 4, 9]);
    } else if (rng.bool(0.6)) {
      // trigonométricas / exponencial, condición en x = 0
      const keys = rng.shuffle(['sin', 'cos', 'exp']).slice(0, 2);
      extra = keys.map((k) => ({ g: TRIG[k].g, G: TRIG[k].G1, neg: TRIG[k].G1neg, c: rng.intNZ(-5, 5) }));
      slope = rng.bool() ? [friendly(rng, fr(rng.pick([1, 2])))] : [];
      a = 0;
      dom = DOM_TRIG;
    } else {
      // 1/x con condición en x = 1
      slope = [friendly(rng, fr(rng.pick([0, 1, 2])))];
      extra = [{ g: '1/x', G: 'ln(abs(x))', neg: false, c: rng.intNZ(-5, 5) }];
      a = 1;
    }
    const fp = [
      ...extra.map((e) => ({ neg: e.c < 0, mag: e.g === '1/x' ? (Math.abs(e.c) === 1 ? '1/x' : `${Math.abs(e.c)}/x`) : Math.abs(e.c) === 1 ? e.g : `${Math.abs(e.c)}${e.g}` })),
      ...slope.map(pieceOf),
    ];
    const Fp = [
      ...extra.map((e) => ({ neg: (e.c < 0) !== e.neg, mag: Math.abs(e.c) === 1 ? e.G : `${Math.abs(e.c)}${e.G}` })),
      ...integrate(slope).map(pieceOf),
    ];
    slopeStr = sumStr(fp);
    FStr = sumStr(Fp);
    Fa = evaluate(FStr, { x: a });
    if (isInt(Fa) && Math.abs(Fa) <= 60 && fp.length >= 2) {
      Fa = Math.round(Fa);
      break;
    }
  }
  const C = rng.intNZ(-8, 8);
  const b = Fa + C;
  const Y = `${FStr} ${C < 0 ? '-' : '+'} ${Math.abs(C)}`;
  const oracle: Oracle[] = [{ kind: 'ode', residual: `y1 - (${slopeStr})`, order: 1, initial: [{ x: a, order: 0, value: b }] }];
  const useNotation = level === 3 && rng.bool();
  const cond = useNotation ? r`$y(${a}) = ${b}$` : r`la curva pasa por el punto $${fmt.point(a, b)}$`;
  const stmt = useNotation
    ? r`Resuelve el problema de valor inicial $\dfrac{dy}{dx} = ${tex(slopeStr)}$, con ${cond}.`
    : r`En cada punto $(x, y)$ de una curva, la pendiente de la recta tangente es $\dfrac{dy}{dx} = ${tex(slopeStr)}$, y ${cond}. Halla la ecuación $y = f(x)$ de la curva.`;
  return {
    variant: 'curva',
    statement: stmt,
    answer: ans.expr(Y, { domain: dom }),
    oracle,
    traps: b !== C && b !== 0 ? [{ answer: `${FStr} ${b < 0 ? '-' : '+'} ${Math.abs(b)}`, message: r`Esa constante no es la correcta: $C$ no es el valor de $y$ del punto, sino lo que falta para que $F(${a}) + C = ${b}$. Sustituye el punto en la familia de curvas y despeja $C$.` }] : undefined,
    seconds: level === 1 ? 120 : level === 2 ? 160 : 200,
    hints: [
      r`Integra la pendiente: obtendrás una familia de curvas $y = F(x) + C$ (una para cada valor de $C$).`,
      r`Sustituye el punto en la familia de curvas ($x = ${a}$, $y = ${b}$) y despeja $C$.`,
    ],
    solution: [
      step(r`La pendiente es la derivada, así que $y$ es una antiderivada de ella. Integra y no olvides la constante: es una familia de curvas.`, r`y = \int \left(${tex(slopeStr)}\right) dx = ${tex(FStr)} + C`, {
        prompt: r`¿Cuál es la antiderivada, sin la constante?`,
        answer: ans.expr(FStr, { domain: dom }),
      }),
      step(
        r`Para elegir la curva de la familia que pasa por el punto, sustituye $x = ${a}$ y $y = ${b}$ y despeja $C$.`,
        r`${b} = ${substTex(FStr, a, 'F')} + C = ${Fa} + C \;\Rightarrow\; C = ${b} - ${Fa < 0 ? `(${Fa})` : Fa} = ${C}`,
        { prompt: r`¿Cuánto vale $C$?`, answer: ans.num(C) },
      ),
      step(r`Sustituye $C$ en la familia. Comprueba que la derivada da la pendiente original y que la curva pasa por el punto $${fmt.point(a, b)}$.`, r`y = ${tex(Y)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante: segunda derivada con dos condiciones                             */
/* -------------------------------------------------------------------------- */

const num0 = (c: number, body: string): { neg: boolean; mag: string } => ({ neg: c < 0, mag: Math.abs(c) === 1 ? body : `${Math.abs(c)}${body}` });

/** F(a) en LaTeX: simbólico si a es 0 o 1 (evita «-0» y «\frac{…}{1}»); con la sustitución si no. */
function substTex(F: string, a: number, name: string): string {
  return a === 0 || a === 1 ? `${name}\\left(${a}\\right)` : tex(subst(F, a));
}

function segundaDerivada(rng: Rng, level: Level): Problem {
  let a = 0;
  let b = 0;
  let f2 = '';
  let F1p: Piece[] = [];
  let F2p: Piece[] = [];
  let C1 = 0;
  let C2 = 0;
  let dom = DOM_POS;
  let m = 0;
  let k = 0;
  if (level < 3) {
    const len = level === 1 ? 4 : 5;
    let P = Poly.of(1, 0, 0, 0);
    for (let t = 0; t < 200; t++) {
      const cs: number[] = [rng.intNZ(-3, 3)];
      for (let i = 1; i < len; i++) cs.push(rng.int(-6, 6));
      P = Poly.of(...cs);
      if (P.degree >= 3) break;
    }
    const P1 = P.deriv();
    const P2 = P1.deriv();
    if (level === 1) {
      a = 0;
      b = 0;
    } else {
      a = rng.pick([-1, 1, 2]);
      b = rng.pick([-1, 0, 1, 2].filter((v) => v !== a));
    }
    f2 = P2.toExpr('x');
    const T1 = integrate(polyTerms(P2));
    F1p = T1.map(pieceOf);
    F2p = integrate(T1).map(pieceOf);
    C1 = P.coef(1).n;
    C2 = P.coef(0).n;
    m = P1.evalNum(a);
    k = P.evalNum(b);
  } else {
    const keys = rng.shuffle(['sin', 'cos', 'exp']).slice(0, 2);
    const items = keys.map((kk) => ({ ...TRIG[kk], c: rng.intNZ(-4, 4) }));
    const pw: Term[] = rng.bool() ? [{ c: fr(2 * rng.intNZ(-3, 3)), p: fr(1) }] : [];
    f2 = sumStr([...items.map((i) => num0(i.c, i.g)), ...pw.map(pieceOf)]);
    const T1 = integrate(pw);
    F1p = [...items.map((i) => num0(i.G1neg ? -i.c : i.c, i.G1)), ...T1.map(pieceOf)];
    F2p = [...items.map((i) => num0(i.G2neg ? -i.c : i.c, i.G2)), ...integrate(T1).map(pieceOf)];
    C1 = rng.intNZ(-6, 6);
    C2 = rng.intNZ(-6, 6);
    m = Math.round(evaluate(sumStr(F1p), { x: 0 })) + C1;
    k = Math.round(evaluate(sumStr(F2p), { x: 0 })) + C2;
    dom = DOM_TRIG;
  }
  const lin: Piece[] = C1 === 0 ? [] : [num0(C1, 'x')];
  const cst: Piece[] = C2 === 0 ? [] : [{ neg: C2 < 0, mag: String(Math.abs(C2)) }];
  const c1p: Piece[] = C1 === 0 ? [] : [{ neg: C1 < 0, mag: String(Math.abs(C1)) }];
  const F1 = sumStr(F1p);
  const F2 = sumStr(F2p);
  const F1full = sumStr([...F1p, ...c1p]);
  const F2lin = sumStr([...F2p, ...lin]);
  const Y = sumStr([...F2p, ...lin, ...cst]);
  const F1a = Math.round(evaluate(F1, { x: a }));
  const F2b = Math.round(evaluate(F2lin, { x: b }));
  const oracle: Oracle[] = [{ kind: 'ode', residual: `y2 - (${f2})`, order: 2, initial: [{ x: a, order: 1, value: m }, { x: b, order: 0, value: k }] }];
  return {
    variant: 'segunda-derivada',
    statement: r`Se sabe que $f''(x) = ${tex(f2)}$, $f'(${a}) = ${m}$ y $f(${b}) = ${k}$. Halla $f(x)$.`,
    answer: ans.expr(Y, { domain: dom }),
    oracle,
    seconds: level === 1 ? 150 : level === 2 ? 210 : 260,
    hints: [
      r`Integra dos veces. Cada integral trae su propia constante: $C_1$ al obtener $f'$ y $C_2$ al obtener $f$.`,
      r`Usa primero la condición de $f'$ para hallar $C_1$ y después la de $f$ para hallar $C_2$.`,
    ],
    solution: [
      step(r`Integra $f''$ para obtener $f'$, con una constante $C_1$.`, r`f'(x) = \int \left(${tex(f2)}\right) dx = ${tex(F1)} + C_1`, {
        prompt: r`¿Cuál es la antiderivada de $f''$, sin la constante?`,
        answer: ans.expr(F1, { domain: dom }),
      }),
      step(
        r`Usa la condición $f'(${a}) = ${m}$ para hallar $C_1$: sustituye $x = ${a}$ en $f'$ y despeja.`,
        r`${m} = ${substTex(F1, a, "F_1")} + C_1 = ${F1a} + C_1 \;\Rightarrow\; C_1 = ${m - F1a}`,
        { prompt: r`¿Cuánto vale $C_1$?`, answer: ans.num(C1) },
      ),
      step(
        r`Integra $f'(x)$ (ya con su $C_1$) para obtener $f$, con una nueva constante $C_2$. La constante $C_1$ se convierte en el término $C_1 x$.`,
        r`f(x) = \int \left(${tex(F1full)}\right) dx = ${tex(F2lin)} + C_2`,
      ),
      step(
        r`Usa la condición $f(${b}) = ${k}$ para hallar $C_2$: sustituye $x = ${b}$ en $f$ y despeja.`,
        r`${k} = ${substTex(F2lin, b, "F_2")} + C_2 = ${F2b} + C_2 \;\Rightarrow\; C_2 = ${C2}`,
        { prompt: r`¿Cuánto vale $C_2$?`, answer: ans.num(C2) },
      ),
      step(r`Escribe la función con las dos constantes ya conocidas. Comprueba derivando dos veces que obtienes $f''$.`, r`f(x) = ${tex(Y)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante: movimiento rectilíneo con polinomios                             */
/* -------------------------------------------------------------------------- */

function movimiento(rng: Rng, level: Level): Problem {
  const deg = level === 1 ? rng.int(2, 3) : 3;
  const T = rng.int(2, 4);
  let P = Poly.of(1, 0, 0);
  for (let t = 0; t < 200; t++) {
    P = Poly.of(...Array.from({ length: deg + 1 }, (_, i) => (i === 0 ? rng.intNZ(-2, 3) : rng.int(-6, 6))));
    if (P.degree === deg && (level < 3 || (P.evalNum(T) !== 0 && P.deriv().evalNum(T) !== 0))) break;
  }
  const V = P.deriv();
  const A = V.deriv();
  const s0 = P.coef(0).n;
  const v0 = V.coef(0).n;
  const who = rng.pick(['una partícula', 'un carrito de juguete', 'un ciclista', 'un robot']);
  const domT = { t: [0, 5] as [number, number] };
  const asks = level === 3 ? rng.pick(['pos', 'vel']) : 'expr';
  const dispS = (Q: Poly) => Q.toLatex('t');
  const info = (txt: string) => r`${who[0].toUpperCase()}${who.slice(1)} se mueve sobre una recta (s en metros, t en segundos) ${txt}`;
  let statement = '';
  let answer: Problem['answer'];
  let oracle: Oracle[];
  const solution: SolutionStep[] = [];
  const V1 = antiPoly(A); // v sin constante (solo en L2/L3)
  const S1 = antiPoly(V); // s sin constante a partir de v
  if (level === 1) {
    statement = info(r`con velocidad $v(t) = ${dispS(V)}$. Si en $t = 0$ está en $s(0) = ${s0}$, halla su posición $s(t)$.`);
    answer = ans.expr(P.toExpr('t'), { vars: ['t'], domain: domT });
    oracle = [{ kind: 'ode', residual: `y1 - (${V.toExpr('t')})`, order: 1, indep: 't', initial: [{ x: 0, order: 0, value: s0 }] }];
    solution.push(
      step(r`La velocidad es la derivada de la posición, $s'(t) = v(t)$: integra para obtener $s$, con su constante.`, r`s(t) = \int \left(${dispS(V)}\right) dt = ${dispS(S1)} + C`, {
        prompt: r`¿Cuál es la antiderivada de $v$, sin la constante?`,
        answer: ans.expr(S1.toExpr('t'), { vars: ['t'], domain: domT }),
      }),
      step(r`Usa la condición inicial $s(0) = ${s0}$: sustituye $t = 0$ y despeja $C$.`, r`${s0} = ${S1.eval(Frac.of(0)).n} + C \;\Rightarrow\; C = ${s0}`, { prompt: r`¿Cuánto vale $C$?`, answer: ans.num(s0) }),
      step(r`Escribe la posición completa. Comprueba que $s(0) = ${s0}$ y que $s'(t) = v(t)$.`, r`s(t) = ${dispS(P)}`),
    );
  } else {
    const cond = r`Si en $t = 0$ su velocidad es $v(0) = ${v0}$ y su posición es $s(0) = ${s0}$`;
    const tail = asks === 'expr' ? r`halla su posición $s(t)$.` : asks === 'pos' ? r`halla su posición en $t = ${T}$ s.` : r`halla su velocidad en $t = ${T}$ s.`;
    statement = info(r`con aceleración $a(t) = ${dispS(A)}$. ${cond}, ${tail}`);
    solution.push(
      step(r`La aceleración es la derivada de la velocidad, $v'(t) = a(t)$: integra para obtener $v$, con una constante $C_1$.`, r`v(t) = \int \left(${dispS(A)}\right) dt = ${dispS(V1)} + C_1`, {
        prompt: r`¿Cuál es la antiderivada de $a$, sin la constante?`,
        answer: ans.expr(V1.toExpr('t'), { vars: ['t'], domain: domT }),
      }),
      step(r`Con $v(0) = ${v0}$, sustituye $t = 0$ y despeja $C_1$.`, r`${v0} = 0 + C_1 \;\Rightarrow\; C_1 = ${v0}, \qquad v(t) = ${dispS(V)}`, { prompt: r`¿Cuánto vale $C_1$?`, answer: ans.num(v0) }),
      step(r`La velocidad es la derivada de la posición: integra $v$ para obtener $s$, con una constante $C_2$.`, r`s(t) = \int \left(${dispS(V)}\right) dt = ${dispS(S1)} + C_2`),
      step(r`Con $s(0) = ${s0}$, sustituye $t = 0$ y despeja $C_2$.`, r`${s0} = 0 + C_2 \;\Rightarrow\; C_2 = ${s0}, \qquad s(t) = ${dispS(P)}`, { prompt: r`¿Cuánto vale $C_2$?`, answer: ans.num(s0) }),
    );
    if (asks === 'expr') {
      answer = ans.expr(P.toExpr('t'), { vars: ['t'], domain: domT });
      oracle = [{ kind: 'ode', residual: `y2 - (${A.toExpr('t')})`, order: 2, indep: 't', initial: [{ x: 0, order: 0, value: s0 }, { x: 0, order: 1, value: v0 }] }];
      solution.push(step(r`Esta es la posición pedida. Comprueba que $s(0) = ${s0}$, $s'(0) = ${v0}$ y que $s''(t) = a(t)$.`, r`s(t) = ${dispS(P)}`));
    } else if (asks === 'pos') {
      const val = P.evalNum(T);
      answer = ans.num(val, { unit: 'm' });
      oracle = [{ kind: 'value', expr: P.toExpr('t'), at: { t: T } }];
      solution.push(step(r`Evalúa la posición en $t = ${T}$.`, r`s(${T}) = ${P.eval(Frac.of(T)).n}\ \text{m}`));
    } else {
      const val = V.evalNum(T);
      answer = ans.num(val, { unit: 'm/s' });
      oracle = [{ kind: 'value', expr: V.toExpr('t'), at: { t: T } }];
      solution.length = 2;
      solution.push(step(r`Para la velocidad en $t = ${T}$ basta $v(t)$: evalúa (no hace falta hallar $s$).`, r`v(${T}) = ${V.eval(Frac.of(T)).n}\ \text{m/s}`));
    }
  }
  return {
    variant: 'movimiento',
    statement,
    answer: answer!,
    oracle: oracle!,
    seconds: level === 1 ? 120 : level === 2 ? 180 : 210,
    hints:
      level === 1
        ? [r`Como $s'(t) = v(t)$, la posición es una antiderivada de la velocidad.`, r`Usa $s(0) = ${s0}$ para hallar la constante.`]
        : [r`Integra la aceleración para obtener la velocidad y usa $v(0)$ para la constante; después integra la velocidad y usa $s(0)$.`, r`Cada integración necesita su propia condición inicial.`],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante: caída libre / lanzamiento vertical (g = 10 m/s²)                 */
/* -------------------------------------------------------------------------- */

function caidaLibre(rng: Rng, level: Level): Problem {
  // s(t) = −5(t − q)(t + p) = −5t² + 5(q − p)t + 5pq
  let p = 0;
  let q = 1;
  for (let i = 0; i < 100; i++) {
    if (level === 1) {
      p = rng.pick([0, 0, 1, 2, 3]);
      q = rng.int(p + 1, 7);
    } else if (level === 2) {
      p = rng.int(0, 5);
      q = rng.int(p + 1, 8);
      if ((p + q) % 2 !== 0) continue;
    } else {
      p = rng.int(0, 6);
      q = rng.int(1, 8);
    }
    if (p * 5 * q <= 400) break;
  }
  const s0 = 5 * p * q;
  const v0 = 5 * (q - p);
  const S = Poly.of(-5, v0, s0);
  const Vp = Poly.of(-10, v0);
  const from = s0 === 0 ? 'desde el suelo' : `desde una altura de ${s0} m`;
  const dir = v0 >= 0 ? `hacia arriba con una velocidad inicial de ${v0} m/s` : `hacia abajo con una velocidad inicial de ${-v0} m/s`;
  const obj = rng.pick(['una pelota', 'una piedra', 'un balón']);
  const launch = v0 === 0 ? `Se suelta ${obj} sin velocidad inicial, ${from}.` : `Se lanza ${obj} ${dir}, ${from}.`;
  const intro = `${launch} Usa $g = 10\\ \\text{m/s}^2$ (la aceleración es $a(t) = -10$ m/s²) y toma $s$ como la altura sobre el suelo, en metros.`;
  const dom = { t: [0, 10] as [number, number] };
  const velStep = step(
    r`La única aceleración es la gravedad, hacia abajo: $a(t) = -10$. Integra para obtener $v$ y usa la velocidad inicial $v(0) = ${v0}$ para la constante.`,
    r`v(t) = \int (-10)\,dt = -10t + C_1, \quad v(0) = ${v0} \;\Rightarrow\; v(t) = ${Vp.toLatex('t')}`,
    { prompt: r`¿Cuál es $v(t)$?`, answer: ans.expr(Vp.toExpr('t'), { vars: ['t'], domain: dom }) },
  );
  const posStep = step(
    r`Integra la velocidad para obtener la posición y usa la altura inicial $s(0) = ${s0}$ para la constante.`,
    r`s(t) = \int \left(${Vp.toLatex('t')}\right) dt = ${Poly.of(-5, v0, 0).toLatex('t')} + C_2, \quad s(0) = ${s0} \;\Rightarrow\; s(t) = ${S.toLatex('t')}`,
    { prompt: r`¿Cuál es $s(t)$?`, answer: ans.expr(S.toExpr('t'), { vars: ['t'], domain: dom }) },
  );
  if (level === 1) {
    return {
      variant: 'caida-libre',
      statement: r`${intro} Halla la altura $s(t)$ en función del tiempo $t$ (en segundos).`,
      answer: ans.expr(S.toExpr('t'), { vars: ['t'], domain: dom }),
      oracle: [{ kind: 'ode', residual: 'y2 + 10', order: 2, indep: 't', initial: [{ x: 0, order: 0, value: s0 }, { x: 0, order: 1, value: v0 }] }],
      seconds: 150,
      hints: [r`La aceleración constante es $-10$. Integra una vez para $v(t)$ y otra para $s(t)$.`, r`Las constantes son la velocidad inicial y la altura inicial.`],
      solution: [
        velStep,
        posStep,
        step(r`Comprueba: $s(0) = ${s0}$, $s'(0) = ${v0}$ y $s''(t) = -10$.`),
      ],
    };
  }
  if (level === 2) {
    const tStar = v0 / 10;
    const hMax = (5 * (p + q) * (p + q)) / 4;
    return {
      variant: 'caida-libre',
      statement: r`${intro} ¿Qué altura máxima alcanza (en metros)?`,
      answer: ans.num(hMax, { unit: 'm' }),
      oracle: [{ kind: 'value', expr: `5*(${p} + ${q})^2/4` }],
      seconds: 200,
      hints: [r`Halla $s(t)$ integrando dos veces. La altura máxima ocurre cuando la velocidad es cero.`, r`Resuelve $v(t) = 0$ y evalúa $s$ en ese instante.`],
      solution: [
        velStep,
        posStep,
        step(r`En el punto más alto el objeto deja de subir: la velocidad es cero. Resuelve $v(t) = 0$.`, r`-10t + ${v0} = 0 \;\Rightarrow\; t = ${num(Frac.of(v0, 10))}\ \text{s}`, { prompt: r`¿En qué instante $t$ (en segundos) la velocidad vale $0$?`, answer: ans.num(tStar, { unit: 's' }) }),
        step(r`Evalúa $s$ en ese instante: es la altura máxima.`, r`s\left(${num(Frac.of(v0, 10))}\right) = ${num(S.eval(Frac.of(v0, 10)))}\ \text{m}`),
      ],
    };
  }
  const speed = 5 * (p + q);
  const pr = p === 0 ? r`t(t - ${q})` : r`(t - ${q})(t + ${p})`;
  return {
    variant: 'caida-libre',
    statement: r`${intro} ¿En cuántos segundos llega al suelo y con qué rapidez (valor absoluto de la velocidad) lo golpea?`,
    answer: ans.multi([
      [r`Tiempo hasta el suelo`, ans.num(q, { unit: 's' }) as never],
      [r`Rapidez al llegar`, ans.num(speed, { unit: 'm/s' }) as never],
    ]),
    oracle: [
      { kind: 'roots', lhs: `-5*w^2 + (${v0})*w + ${s0}`, rhs: '0', var: 'w', part: 0 },
      { kind: 'value', expr: `abs(-10*(${q}) + (${v0}))`, part: 1 },
    ],
    seconds: 260,
    hints: [r`Halla $s(t)$ y $v(t)$ integrando. Llega al suelo cuando $s(t) = 0$ (toma la solución con $t > 0$).`, r`La rapidez es $|v(t)|$ evaluada en ese instante.`],
    solution: [
      velStep,
      posStep,
      step(
        r`Llega al suelo cuando $s(t) = 0$. Saca factor común $-5$ y factoriza; solo vale la solución con $t > 0$.`,
        r`${S.toLatex('t')} = -5\left(${Poly.of(1, p - q, -p * q).toLatex('t')}\right) = -5${pr} = 0 \;\Rightarrow\; t = ${q}\ \text{s}`,
        { prompt: r`¿En cuántos segundos llega al suelo?`, answer: ans.num(q, { unit: 's' }) },
      ),
      step(r`Evalúa la velocidad en ese instante; la rapidez es su valor absoluto (el signo negativo indica que va hacia abajo).`, r`v(${q}) = -10(${q}) + ${v0 < 0 ? `(${v0})` : v0} = ${-10 * q + v0} \;\Rightarrow\; \text{rapidez} = ${speed}\ \text{m/s}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'optimizacion/valor-inicial',

  lesson: {
    intro: r`Una antiderivada trae una constante $C$ sin determinar: hay infinitas curvas con la misma pendiente. Si además conoces un dato, como un punto por el que pasa la curva o la posición inicial de un objeto, la constante queda fija y la función es única. A eso se le llama problema de valor inicial. Con él pasas de la velocidad o la aceleración de un objeto a su posición.`,

    visual: {
      text: r`En la figura 1, las curvas \gris{grises} son $y = x^{2} + C$ para distintos $C$: todas tienen pendiente $2x$. Solo la curva \rojo{roja}, con $C = 1$, pasa por el punto \rojo{$(1, 2)$}. El dato inicial elige una curva de la familia.

En la figura 2 se lanza una pelota: la posición \azul{$s(t) = -5t^{2} + 10t + 15$} y la velocidad \naranja{$v(t) = -10t + 10$}. Cuando la \naranja{velocidad} cruza el cero (en $t = 1$), la \azul{posición} está en su máximo; y la pelota llega al suelo cuando $s = 0$, en \verde{$t = 3$}. La figura 3 resume cómo se encadenan aceleración, velocidad y posición.`,
      figures: [
        {
          figure: graph({
            x: [-3, 3],
            y: [-4, 8],
            fns: [
              { expr: 'x^2 - 2', color: 'gris' },
              { expr: 'x^2 - 1', color: 'gris' },
              { expr: 'x^2', color: 'gris' },
              { expr: 'x^2 + 2', color: 'gris' },
              { expr: 'x^2 + 1', color: 'rojo' },
            ],
            points: [{ x: 1, y: 2, color: 'rojo', label: r`(1, 2)` }],
            alt: 'Una familia de parábolas iguales desplazadas verticalmente, en gris. Una de ellas, en rojo, pasa por el punto uno coma dos, marcado en rojo.',
          }),
          caption: r`Familia $y = x^{2} + C$: el punto $(1, 2)$ elige $C = 1$.`,
        },
        {
          figure: graph({
            x: [-0.3, 3.5],
            y: [-12, 24],
            fns: [
              { expr: '-5*x^2 + 10*x + 15', color: 'azul', label: r`s(t)` },
              { expr: '-10*x + 10', color: 'naranja', label: r`v(t)` },
            ],
            segments: [{ from: [1, 0], to: [1, 20], color: 'gris', dashed: true }],
            points: [
              { x: 1, y: 20, color: 'rojo', label: r`(1, 20)` },
              { x: 1, y: 0, color: 'naranja' },
              { x: 3, y: 0, color: 'verde', label: r`t = 3` },
            ],
            xLabel: 't',
            alt: 'Parábola azul de la posición, que sube hasta un máximo de veinte metros en t igual a uno y baja hasta cero en t igual a tres. Una recta naranja decreciente, la velocidad, cruza el eje horizontal justo en t igual a uno.',
          }),
          caption: r`Con $v = 0$ la altura es máxima; con $s = 0$ la pelota cae al suelo.`,
        },
        {
          figure: table({
            headers: [r`Se conoce`, r`Se integra`, r`Se usa el dato para $C$`],
            rows: [
              [r`$v(t)$`, r`$s(t) = \int v\,dt$`, r`$s(0) = s_0$`],
              [r`$a(t)$`, r`$v(t) = \int a\,dt$`, r`$v(0) = v_0$`],
              [r`$v(t)$ ya obtenida`, r`$s(t) = \int v\,dt$`, r`$s(0) = s_0$`],
              [r`$f''(x)$`, r`$f'(x)$, y después $f(x)$`, r`$f'(a)$ y después $f(b)$`],
            ],
            alt: 'Tabla que muestra qué función se conoce, qué se integra y qué dato inicial determina la constante en cada paso.',
          }),
          caption: r`Cada integración aporta una constante y necesita su propio dato.`,
        },
      ],
    },

    auditory: {
      script:
        'Cuando antiderivas aparece una constante que no conoces. Eso significa que hay infinitas funciones con la misma derivada, todas iguales salvo por una subida o bajada. Para quedarte con una sola necesitas un dato inicial, por ejemplo un punto por el que pasa la curva. El procedimiento tiene cuatro pasos. Primero, integras y escribes la constante. Segundo, sustituyes el dato en la función que obtuviste. Tercero, despejas la constante. Cuarto, escribes la función final. En movimiento sobre una recta, la velocidad es la derivada de la posición y la aceleración es la derivada de la velocidad. Entonces, si conoces la aceleración, integras una vez y usas la velocidad inicial para la primera constante. Después integras otra vez y usas la posición inicial para la segunda constante. Cada integración necesita su propio dato. En caída libre, la aceleración es constante y negativa, porque la gravedad empuja hacia abajo.',
      mnemonic: 'Integro, sustituyo el dato, despejo la constante. Una integral, una constante, un dato.',
      selfTalk: '¿Ya sustituí el dato en la función integrada y no en la derivada? ¿Tengo tantas constantes como veces integré? ¿Mi función cumple todos los datos del problema?',
    },

    reading: {
      text: r`**Definición.** Un *problema de valor inicial* pide una función $y(x)$ que cumpla una ecuación con su derivada, por ejemplo $y' = f(x)$, junto con condiciones como $y(a) = b$. Si $F$ es una antiderivada de $f$, la solución general es $y = F(x) + C$ y la condición fija $C = b - F(a)$.

**Procedimiento.**

1. Integra y escribe la constante: $y = F(x) + C$.
2. Sustituye $x = a$ y $y = b$ en la función obtenida.
3. Despeja $C$.
4. Escribe la solución y comprueba que $y' = f$ y que $y(a) = b$.

Si el dato es de una derivada de orden mayor ($f''$ dada), integra dos veces: $f'(x) = F_1(x) + C_1$, usa $f'(a) = m$ para $C_1$; luego $f(x) = F_2(x) + C_1 x + C_2$ y usa $f(b) = k$ para $C_2$.

**Movimiento rectilíneo.** Con posición $s$, velocidad $v = s'$ y aceleración $a = v' = s''$: $v(t) = \int a\,dt$ con $v(0) = v_0$, y $s(t) = \int v\,dt$ con $s(0) = s_0$. En caída libre, con $g = 10\ \text{m/s}^2$: $a = -10$ y $s(t) = -5t^{2} + v_0 t + s_0$.

**Notas.** La constante se halla en la función integrada, no en la derivada. Si $v(t_1) = 0$ la posición puede ser un máximo o un mínimo; la rapidez es $|v|$.`,
      terms: [
        { term: 'Problema de valor inicial', def: r`Ecuación con derivadas más condiciones que fijan las constantes de integración.` },
        { term: 'Condición inicial', def: r`Dato como $y(a) = b$, $s(0) = s_0$ o $v(0) = v_0$.` },
        { term: 'Rapidez', def: r`El valor absoluto de la velocidad, $|v(t)|$.` },
      ],
    },

    kinesthetic: {
      activity: r`La pendiente de una curva es $\dfrac{dy}{dx} = 2x$, así que $y = x^{2} + C$. **Predice** antes de mover: si quieres que la curva pase por el punto $(1, 4)$, ¿$C$ debe ser mayor o menor que $0$? Después mueve $C$ hasta que la curva pase por el punto rojo y comprueba tu cálculo: sustituye $x = 1$ y $y = 4$ en $y = x^{2} + C$ y despeja $C$. Por último, mueve $C$ y observa qué cambia (la altura de la curva) y qué no (la pendiente en cada $x$).`,
      explore: {
        params: [{ name: 'C', label: 'C', min: -4, max: 6, step: 0.5, value: 0 }],
        graph: graph({
          x: [-3, 3],
          y: [-5, 12],
          fns: [{ expr: 'x^2 + C', color: 'azul' }],
          points: [{ x: 1, y: 4, color: 'rojo', label: r`(1, 4)` }],
          alt: 'Parábola azul cuya altura depende del deslizador C y un punto rojo fijo en uno coma cuatro.',
        }),
        readouts: [
          { label: r`$y(1) = 1 + C$`, expr: '1 + C', decimals: 1 },
          { label: r`Lo que falta para llegar a $(1, 4)$: $4 - y(1)$`, expr: '4 - (1 + C)', decimals: 1 },
        ],
        prompt: r`La curva pasa por el punto cuando la distancia vertical vale $0$.`,
      },
    },

    formulas: [
      r`y' = f(x),\ y(a) = b \;\Rightarrow\; y = F(x) + C, \quad C = b - F(a)`,
      r`v(t) = \int a\,dt,\ v(0) = v_0; \qquad s(t) = \int v\,dt,\ s(0) = s_0`,
      r`a = -10 \;\Rightarrow\; v(t) = -10t + v_0, \quad s(t) = -5t^{2} + v_0 t + s_0`,
    ],

    mistakes: [
      {
        wrong: r`Sustituir el punto en la derivada: «$y' = 2x$ con $x = 1$ da $2$, así que $C = 2$»`,
        right: r`Sustituir el punto en la función integrada: $y = x^{2} + C$, $4 = 1 + C$, $C = 3$`,
        why: r`El dato $y(1) = 4$ habla de la función $y$, no de su derivada. La constante se halla en $y = F(x) + C$.`,
      },
      {
        wrong: r`$f(x) = F_2(x) + C$, con una sola constante, después de integrar dos veces`,
        right: r`$f(x) = F_2(x) + C_1 x + C_2$`,
        why: r`Al integrar $f'(x) = F_1(x) + C_1$ la constante $C_1$ también se integra y produce $C_1 x$. Dos integraciones, dos constantes.`,
      },
      {
        wrong: r`En caída libre, $a = +10$ cuando $s$ mide la altura hacia arriba`,
        right: r`$a = -10$`,
        why: r`La gravedad apunta hacia el suelo, el sentido contrario al que crece la altura, así que la aceleración es negativa.`,
      },
    ],

    realWorld: r`Así se calcula dónde estará un objeto: desde un frenado de emergencia hasta la trayectoria de un cohete, partiendo de la aceleración y de la posición y velocidad iniciales.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'segunda-derivada':
        return segundaDerivada(rng, level);
      case 'movimiento':
        return movimiento(rng, level);
      case 'caida-libre':
        return caidaLibre(rng, level);
      default:
        return curva(rng, level);
    }
  },
});
