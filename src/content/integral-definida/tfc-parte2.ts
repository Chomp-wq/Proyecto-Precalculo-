/**
 * Teorema fundamental del cálculo, parte 2: evaluar ∫ₐᵇ f(x) dx = F(b) − F(a) con una antiderivada.
 * (Antiderivadas básicas: potencias, seno, coseno, sec², eˣ y 1/x; sin sustitución.)
 */
import { defineTopic, r, ans, step, graph, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  P, PI, T, antiEx, antiTex, barTex, cAdd, cAnswer, cEx, cIsRational, cNeg, cParen, cTex, cValue, definite, evalAnti,
  fr, intTex, piecesTex, powFormTex, ptEx, ptNum, ptTex, termsEx, termsTex, type Const, type Pt, type Term,
} from './_integral-definida-b';

const VARIANTS = ['polinomio', 'potencias', 'trigonometricas', 'exponencial-log'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Construcción común del ejercicio                                           */
/* -------------------------------------------------------------------------- */

interface Spec {
  variant: Variant;
  terms: Term[];
  a: Pt;
  b: Pt;
  level: Level;
  /** Reescribir como potencias antes de integrar (raíces y fracciones). */
  rewrite?: boolean;
  /** Dominio de muestreo para la antiderivada del primer término. */
  domain?: [number, number];
  hints: string[];
  seconds: number;
}

const LEADS = [
  (I: string) => r`Evalúa $${I}$.`,
  (I: string) => r`Calcula el valor de $${I}$.`,
  (I: string) => r`Usa el teorema fundamental del cálculo para evaluar $${I}$.`,
];

function build(rng: Rng, s: Spec): Problem {
  const { terms, a, b } = s;
  const aT = ptTex(a);
  const bT = ptTex(b);
  const Fa = evalAnti(terms, a);
  const Fb = evalAnti(terms, b);
  const val = definite(terms, a, b);
  const I = intTex(aT, bT, termsTex(terms), terms.length > 1);
  const Fx = antiTex(terms);
  const first = terms[0]!;
  const firstAnti = antiEx([first]);
  const askDomain = s.domain ? { domain: { x: s.domain } } : {};

  const solution = [];
  if (s.rewrite) {
    solution.push(
      step(
        r`Para aplicar la regla de la potencia, reescribe cada término como potencia de $x$: una raíz es un exponente fraccionario y $\frac{1}{x^{n}}$ es $x^{-n}$.`,
        r`f(x) = ${piecesTex(terms.map((t) => ({ tex: powFormTex(t.c, t.p!), ex: [t.c, ''] as [Frac, string] })))}`,
      ),
    );
  }
  solution.push(
    step(
      r`El teorema fundamental pide una antiderivada $F$ de $f$. No hace falta escribir $+C$: se cancelaría al restar. Intégrala término a término.`,
      r`F(x) = ${Fx}`,
      {
        prompt: r`¿Cuál es una antiderivada de $${termsTex([first])}$?`,
        answer: ans.potential(firstAnti, askDomain),
      },
    ),
    step(
      r`Evalúa $F$ en el límite superior y en el inferior.`,
      r`F(${bT}) = ${cTex(Fb)}, \qquad F(${aT}) = ${cTex(Fa)}`,
      cIsRational(Fb)
        ? { prompt: r`¿Cuánto vale $F(${bT})$?`, answer: ans.frac(Fb.rat, 1) }
        : cIsRational(Fa)
          ? { prompt: r`¿Cuánto vale $F(${aT})$?`, answer: ans.frac(Fa.rat, 1) }
          : undefined,
    ),
    step(
      r`Resta: el valor en el límite superior menos el valor en el inferior.`,
      r`${I} = ${barTex(Fx, aT, bT)} = ${cTex(Fb)} - ${cParen(Fa)} = ${cTex(val)}`,
    ),
  );

  const traps: { answer: string; message: string }[] = [];
  const addTrap = (k: Const, message: string): void => {
    if (Math.abs(cValue(k) - cValue(val)) < 1e-9) return;
    const answer = cIsRational(k) ? k.rat.toExpr() : cEx(k);
    if (traps.some((t) => t.answer === answer)) return;
    traps.push({ answer, message });
  };
  if (!(cIsRational(Fa) && Fa.rat.isZero())) {
    addTrap(Fb, r`Calculaste solo $F(${bT})$. Falta restar el valor de $F$ en el límite inferior: $F(b) - F(a)$.`);
    addTrap(cAdd(Fb, Fa), r`Sumaste los dos valores. El teorema fundamental resta: $F(b) - F(a)$.`);
  }
  addTrap(cNeg(val), r`Restaste al revés. Va el valor del límite superior menos el del inferior: $F(b) - F(a)$.`);

  return {
    variant: s.variant,
    statement: rng.pick(LEADS)(I),
    answer: cAnswer(val),
    oracle: { kind: 'integral', f: termsEx(terms), a: s.a.pi ? ptEx(a) : ptNum(a), b: s.b.pi ? ptEx(b) : ptNum(b) },
    seconds: s.seconds,
    hints: s.hints,
    solution,
    traps,
  };
}

const hintFtc = (aT: string, bT: string): string =>
  r`Cuando tengas la antiderivada $F$, la integral es $F(${bT}) - F(${aT})$: el valor en el límite superior menos el valor en el inferior.`;

/* -------------------------------------------------------------------------- */
/*  Variante 1: polinomios                                                     */
/* -------------------------------------------------------------------------- */

const FRAC_COEFS = [fr(1, 2), fr(-1, 2), fr(3, 2), fr(1, 3), fr(-2, 3), fr(-3, 2), fr(3), fr(-4), fr(2), fr(-1), fr(5, 2), fr(4, 3)];

function polinomio(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 300; i++) {
    const nTerms = level === 1 ? 2 : level === 2 ? 3 : rng.pick([3, 4]);
    const exps = rng.pickN(level <= 2 ? [0, 1, 2, 3] : [0, 1, 2, 3, 4, 5], nTerms).sort((p, q) => q - p);
    const terms = exps.map((p) => {
      if (level === 1) return T.pow(rng.int(1, 5), p);
      if (level === 2) return T.pow(rng.intNZ(-6, 6), p);
      return T.pow(rng.pick(FRAC_COEFS), p);
    });
    let a: number;
    let b: number;
    if (level === 1) {
      a = 0;
      b = rng.int(1, 3);
    } else if (level === 2) {
      a = rng.int(-3, 3);
      b = a + rng.int(1, 4);
    } else {
      a = rng.int(-3, 2);
      b = a + rng.int(2, 5);
    }
    if (b > 4 || a < -4) continue;
    const val = definite(terms, P(a), P(b));
    if (val.rat.isZero() || Math.abs(val.rat.toNumber()) > 400) continue;
    if (level === 3 && val.rat.isInt()) continue;
    return build(rng, {
      variant: 'polinomio',
      terms,
      a: P(a),
      b: P(b),
      level,
      hints: [
        r`Busca primero una antiderivada $F$ de $f$: a cada potencia súbele uno al exponente y divide entre el exponente nuevo (la constante $k$ se integra como $kx$).`,
        hintFtc(String(a), String(b)),
      ],
      seconds: level === 1 ? 55 : level === 2 ? 100 : 150,
    });
  }
  throw new Error('polinomio: sin ejercicio válido');
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: raíces y potencias negativas                                   */
/* -------------------------------------------------------------------------- */

function potencias(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 300; i++) {
    const family = level === 1 ? rng.pick(['sqrt', 'neg']) : level === 2 ? rng.pick(['sqrt', 'neg']) : rng.pick(['sqrt', 'neg', 'cbrt', 'mix']);
    let terms: Term[];
    let a: number;
    let b: number;
    const extra = (): Term => T.pow(level === 3 ? rng.pick(FRAC_COEFS) : rng.intNZ(level === 1 ? 1 : -4, 5), rng.pick([0, 1, 2]));
    if (family === 'sqrt' || family === 'mix') {
      const ps = family === 'sqrt' ? rng.pick([[fr(1, 2)], [fr(3, 2)], [fr(-1, 2)], [fr(1, 2), fr(0)], [fr(3, 2), fr(1)]]) : [fr(1, 2), fr(-2)];
      terms = ps.map((p) => (p.isZero() || p.equals(1) ? T.pow(rng.intNZ(-4, 5), p) : T.pow(level === 3 ? rng.pick([2, 3, 4, 6, -2, -3]) : rng.int(1, 6), p)));
      const sq = family === 'mix' ? [1, 4] : rng.pickN([1, 4, 9, 16], 2).sort((x, y) => x - y);
      [a, b] = sq as [number, number];
    } else if (family === 'neg') {
      const ps = rng.pick([[-2], [-3], [-2, 1], [-2, 0], [-3, 2]]);
      terms = ps.map((p) => T.pow(level === 3 ? rng.pick([2, 3, -1, -2, 4, 6]) : rng.int(1, 5), p));
      const lim = rng.pickN([1, 2, 3, 4], 2).sort((x, y) => x - y);
      [a, b] = lim as [number, number];
    } else {
      terms = rng.pick([[fr(1, 3)], [fr(2, 3)], [fr(1, 3), fr(1)]]).map((p) => T.pow(p.equals(1) ? extra().c : rng.pick([2, 3, 4, 5]), p));
      [a, b] = rng.pick([[1, 8], [0, 8], [1, 27], [8, 27]]) as [number, number];
    }
    if (family === 'mix') terms = [terms[0]!, terms[1]!];
    // Evita 0 como límite si hay exponentes negativos.
    if (terms.some((t) => t.p!.sign() < 0) && a <= 0) continue;
    let val: Const;
    try {
      val = definite(terms, P(a), P(b));
    } catch {
      continue;
    }
    if (val.rat.isZero() || Math.abs(val.rat.toNumber()) > 300) continue;
    terms.sort((p, q) => q.p!.cmp(p.p!));
    return build(rng, {
      variant: 'potencias',
      terms,
      a: P(a),
      b: P(b),
      level,
      rewrite: true,
      domain: [0.5, 6],
      hints: [
        r`Reescribe cada raíz o fracción como potencia de $x$ ($\sqrt{x} = x^{1/2}$, $\frac{1}{x^{n}} = x^{-n}$) y aplica la regla: $\int x^{n}\,\dd x = \frac{x^{n+1}}{n+1}$.`,
        family === 'neg'
          ? r`Al evaluar, recuerda que $x^{-1} = \frac{1}{x}$ y $x^{-2} = \frac{1}{x^{2}}$; cuida el signo del coeficiente de $F$.`
          : r`Al evaluar, recuerda que $x^{1/2} = \sqrt{x}$ y $x^{3/2} = x\sqrt{x}$; los límites son cuadrados (o cubos) perfectos para que todo salga exacto.`,
      ],
      seconds: level === 1 ? 80 : level === 2 ? 120 : 170,
    });
  }
  throw new Error('potencias: sin ejercicio válido');
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: seno, coseno y sec²                                            */
/* -------------------------------------------------------------------------- */

function trigonometricas(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 300; i++) {
    const sec = level >= 2 && rng.bool(0.3);
    let terms: Term[];
    let a: Pt;
    let b: Pt;
    if (sec) {
      terms = [T.of('sec2', level === 3 ? rng.pick([fr(2), fr(3), fr(-2), fr(1, 2), fr(3, 2)]) : rng.intNZ(-4, 5))];
      if (rng.bool(0.5)) terms.push(T.pow(rng.intNZ(-4, 4), 0));
      [a, b] = rng.pick([[PI(0), PI(1, 4)], [PI(-1, 4), PI(1, 4)]]) as [Pt, Pt];
    } else {
      const coef = (): Frac => (level === 3 ? rng.pick([fr(2), fr(3), fr(-2), fr(-3), fr(4), fr(-1), fr(1, 2), fr(-3, 2)]) : fr(rng.intNZ(level === 1 ? 1 : -5, 5)));
      if (level === 1) terms = [rng.bool() ? T.of('sin', coef().abs()) : T.of('cos', coef().abs())];
      else terms = rng.bool(0.5) ? [T.of('sin', coef()), T.of('cos', coef())] : [rng.bool() ? T.of('sin', coef()) : T.of('cos', coef()), T.pow(rng.intNZ(-4, 4), 0)];
      const starts = level === 3 ? [-2, -1, 0, 1, 2] : [0, 1, 2];
      const s0 = rng.pick(starts);
      const s1 = s0 + rng.int(1, level === 1 ? 2 : 3);
      if (level === 1 && s0 !== 0) continue;
      [a, b] = [PI(s0, 2), PI(s1, 2)];
    }
    const val = definite(terms, a, b);
    if (cValue(val) === 0 || Math.abs(cValue(val)) > 60) continue;
    if (level === 1 && !cIsRational(val)) continue;
    const aT = ptTex(a);
    const bT = ptTex(b);
    return build(rng, {
      variant: 'trigonometricas',
      terms,
      a,
      b,
      level,
      hints: [
        sec
          ? r`Recuerda las derivadas: $(\tan x)' = \sec^{2} x$, así que una antiderivada de $\sec^{2} x$ es $\tan x$. Una constante $k$ se integra como $kx$.`
          : r`Recuerda las derivadas: $(-\cos x)' = \sen x$ y $(\sen x)' = \cos x$. Una antiderivada de $\sen x$ es $-\cos x$ y una de $\cos x$ es $\sen x$.`,
        r`Para evaluar usa los valores exactos de seno, coseno y tangente en $${aT}$ y en $${bT}$, sin calculadora.`,
      ],
      seconds: level === 1 ? 60 : level === 2 ? 100 : 140,
    });
  }
  throw new Error('trigonometricas: sin ejercicio válido');
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: e^x y 1/x                                                      */
/* -------------------------------------------------------------------------- */

function exponencialLog(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 300; i++) {
    const family = level === 1 ? rng.pick(['exp', 'ln']) : level === 2 ? rng.pick(['exp', 'ln', 'exp']) : rng.pick(['exp', 'ln', 'both']);
    const cf = (): Frac => (level === 3 ? rng.pick([fr(2), fr(3), fr(-2), fr(-3), fr(4), fr(1, 2), fr(-3, 2), fr(5)]) : fr(level === 1 ? rng.int(1, 5) : rng.intNZ(-5, 5)));
    const poly = (n: number): Term[] => rng.pickN([0, 1, 2], n).sort((p, q) => q - p).map((p) => T.pow(rng.intNZ(-4, 5), p));
    let terms: Term[];
    let a: number;
    let b: number;
    if (family === 'exp') {
      terms = [T.of('exp', cf()), ...(level === 1 ? [] : poly(level === 2 ? 1 : rng.pick([1, 2])))];
      a = rng.pick(level === 1 ? [0] : [0, 1]);
      b = a + rng.int(1, 3 - a);
      if (b > 3) continue;
    } else if (family === 'ln') {
      terms = [T.pow(cf(), -1), ...(level === 1 ? [] : poly(level === 2 ? 1 : rng.pick([1, 2])))];
      a = 1;
      b = rng.pick(level === 1 ? [2, 3, 5] : [2, 3, 4, 5, 6]);
    } else {
      terms = [T.of('exp', cf()), T.pow(cf(), -1), ...(rng.bool() ? poly(1) : [])];
      a = 1;
      b = rng.pick([2, 3]);
    }
    const val = definite(terms, P(a), P(b));
    if (cValue(val) === 0 || Math.abs(cValue(val)) > 500) continue;
    const hasInv = terms.some((t) => t.kind === 'pow' && t.p!.equals(-1));
    return build(rng, {
      variant: 'exponencial-log',
      terms,
      a: P(a),
      b: P(b),
      level,
      domain: [0.5, 6],
      hints: [
        hasInv
          ? r`Dos antiderivadas que debes saber: $\int e^{x}\,\dd x = e^{x}$ y $\int \frac{1}{x}\,\dd x = \ln|x|$ (en este intervalo $x > 0$). Las constantes $k$ se integran como $kx$.`
          : r`Recuerda que $e^{x}$ es su propia derivada, así que $\int e^{x}\,\dd x = e^{x}$. Las constantes $k$ se integran como $kx$.`,
        hasInv
          ? r`Al evaluar recuerda que $\ln 1 = 0$. Deja el resultado exacto, con $\ln$ o $e$, sin pasarlo a decimal.`
          : r`Al evaluar recuerda que $e^{0} = 1$. Deja el resultado exacto, con $e$, sin pasarlo a decimal.`,
      ],
      seconds: level === 1 ? 60 : level === 2 ? 100 : 140,
    });
  }
  throw new Error('exponencial-log: sin ejercicio válido');
}

/* -------------------------------------------------------------------------- */
/*  Lección y tema                                                             */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'integral-definida/tfc-parte2',

  lesson: {
    intro: r`El **teorema fundamental del cálculo** convierte el problema del área en un problema de antiderivadas: para calcular $\int_{a}^{b} f(x)\,\dd x$ basta encontrar una función $F$ cuya derivada sea $f$ y restar su valor en los dos extremos, $F(b) - F(a)$. Se acabaron los límites de sumas: una antiderivada y una resta.`,

    visual: {
      text: r`En la primera figura, el área \azul{azul} está bajo $f(x) = x^{2}$ entre $x = 1$ y $x = 3$. En la segunda aparece una antiderivada, $F(x) = \frac{x^{3}}{3}$. Fíjate en los dos puntos \rojo{rojos}: son las alturas de $F$ en $x = 1$ y en $x = 3$. La \verde{diferencia entre esas dos alturas} (el segmento verde) es justo el valor del área azul.

$$\azul{\int_{1}^{3} x^{2}\,\dd x} = \rojo{F(3)} - \rojo{F(1)} = \rojo{9} - \rojo{\tfrac{1}{3}} = \verde{\tfrac{26}{3}}$$

La idea: $F$ acumula el área, así que lo que $F$ crece entre dos puntos es el área que hay entre ellos.`,
      figures: [
        {
          figure: graph({
            x: [-0.5, 4],
            y: [-1, 10],
            fns: [{ expr: 'x^2', color: 'azul', label: r`f(x) = x^{2}` }],
            areas: [{ expr: 'x^2', from: 1, to: 3, color: 'azul' }],
            points: [
              { x: 1, y: 0, color: 'rojo', label: r`1` },
              { x: 3, y: 0, color: 'rojo', label: r`3` },
            ],
            alt: `Parábola azul y = x al cuadrado con la región bajo la curva sombreada entre x igual a uno y x igual a tres.`,
          }),
          caption: r`El área \azul{azul} bajo $f(x) = x^{2}$ entre $1$ y $3$.`,
        },
        {
          figure: graph({
            x: [-0.5, 4],
            y: [-1, 10],
            fns: [{ expr: 'x^3/3', color: 'naranja', label: r`F(x) = \frac{x^{3}}{3}` }],
            points: [
              { x: 1, y: 1 / 3, color: 'rojo', label: r`F(1)` },
              { x: 3, y: 9, color: 'rojo', label: r`F(3)` },
            ],
            segments: [{ from: [3, 1 / 3], to: [3, 9], color: 'verde', label: r`\frac{26}{3}` }],
            alt: `Curva naranja y = x al cubo entre tres con dos puntos rojos, en x igual a uno de altura un tercio y en x igual a tres de altura nueve, y un segmento vertical verde que mide la diferencia de alturas, veintiséis tercios.`,
          }),
          caption: r`Las alturas \rojo{$F(1) = \frac{1}{3}$ y $F(3) = 9$}; su diferencia \verde{$\frac{26}{3}$} es el área.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que quieres saber cuánto subió el nivel de un tanque entre las dos de la tarde y las cinco. No necesitas seguir todo lo que pasó en medio: te basta con medir el nivel a las cinco, medir el nivel a las dos, y restar. ' +
        'El teorema fundamental del cálculo dice lo mismo para las integrales. Para calcular la integral de efe, desde a hasta b, primero buscas una antiderivada: una función, mayúscula efe, cuya derivada sea efe. ' +
        'Luego la evalúas en el límite de arriba, la evalúas en el límite de abajo, y restas: arriba menos abajo. ' +
        'Por ejemplo, para equis al cuadrado entre uno y tres, la antiderivada es equis al cubo entre tres. En tres vale nueve; en uno vale un tercio. Nueve menos un tercio son veintiséis tercios. ' +
        'Y no necesitas la constante de integración, porque aparece en los dos valores y se cancela al restar. Siempre en este orden: arriba menos abajo.',
      mnemonic: 'Arriba menos abajo: efe mayúscula de b, menos efe mayúscula de a.',
      selfTalk: 'Explica con tus palabras por qué, al evaluar una integral definida, no hace falta escribir la constante de integración.',
    },

    reading: {
      text: r`**Teorema (parte 2).** Si $f$ es continua en $[a, b]$ y $F$ es una antiderivada de $f$ en ese intervalo ($F' = f$), entonces

$$\int_{a}^{b} f(x)\,\dd x = F(b) - F(a) = \Big[F(x)\Big]_{a}^{b}.$$

**Procedimiento.**

1. Comprueba que $f$ es continua en todo $[a, b]$ (por ejemplo, que el intervalo no contenga un punto donde un denominador se anula).
2. Encuentra una antiderivada $F$ de $f$, término a término. Reescribe raíces y fracciones como potencias: $\sqrt{x} = x^{1/2}$, $\frac{1}{x^{2}} = x^{-2}$.
3. Evalúa $F(b)$ y $F(a)$.
4. Resta: $F(b) - F(a)$ (superior menos inferior).

**Notas.**

- No se escribe $+C$: si usas $F + C$, la constante aparece en $F(b)$ y en $F(a)$ y se cancela.
- Se usan las antiderivadas básicas: $\int x^{n}\,\dd x = \frac{x^{n+1}}{n+1}$ ($n \neq -1$), $\int \sen x\,\dd x = -\cos x$, $\int \cos x\,\dd x = \sen x$, $\int \sec^{2} x\,\dd x = \tan x$, $\int e^{x}\,\dd x = e^{x}$ y $\int \frac{1}{x}\,\dd x = \ln|x|$.
- El resultado es un área *con signo*: puede ser negativo o cero si $f$ queda debajo del eje $x$.
- Invertir los límites cambia el signo: $\int_{b}^{a} f = -\int_{a}^{b} f$.`,
      terms: [
        { term: 'Antiderivada', def: r`Función $F$ tal que $F'(x) = f(x)$. Dos antiderivadas de la misma $f$ difieren en una constante.` },
        { term: 'Evaluación entre límites', def: r`Notación $\Big[F(x)\Big]_{a}^{b} = F(b) - F(a)$.` },
        { term: 'Continuidad en [a, b]', def: r`Condición del teorema: $f$ no puede tener saltos ni «agujeros» infinitos en el intervalo.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve los deslizadores $a$ y $b$ para elegir el intervalo bajo $f(x) = x^{2}$ y mira el área azul. **Antes de mover**, predice qué pasará. Luego: 1) pon $a = 0$ y $b = 3$ y comprueba que el área es $F(3) - F(0) = 9$ con $F(x) = \frac{x^{3}}{3}$; 2) sube $a$ sin mover $b$: ¿el área crece o decrece, y cuánto cambia $F(a)$?; 3) busca una pareja $(a, b)$ cuya área sea exactamente $\frac{19}{3}$ usando solo la resta $F(b) - F(a)$ (pista: piensa en $b = 3$). Comprueba tu predicción con la lectura en vivo.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 0, max: 2, step: 0.5, value: 1 },
          { name: 'b', label: 'b', min: 2.5, max: 4, step: 0.5, value: 3 },
        ],
        graph: graph({
          x: [-0.5, 4.5],
          y: [-1, 18],
          fns: [{ expr: 'x^2', color: 'azul' }],
          areas: [{ expr: 'x^2', from: 'a', to: 'b', color: 'azul' }],
          points: [
            { x: 'a', y: 0, color: 'rojo' },
            { x: 'b', y: 0, color: 'rojo' },
          ],
          alt: `Parábola azul y = x al cuadrado con la región bajo la curva sombreada entre los valores a y b que elige el estudiante.`,
        }),
        readouts: [
          { label: r`$F(b)$`, expr: 'b^3/3', decimals: 2 },
          { label: r`$F(a)$`, expr: 'a^3/3', decimals: 2 },
          { label: r`Área $= F(b) - F(a)$`, expr: 'b^3/3 - a^3/3', decimals: 2 },
        ],
        prompt: r`El área sombreada siempre es $F(b) - F(a)$, con $F(x) = \frac{x^{3}}{3}$. Observa qué pasa con el área al acercar $a$ a $b$.`,
      },
    },

    formulas: [
      r`\int_{a}^{b} f(x)\,\dd x = F(b) - F(a), \quad F' = f`,
      r`\Big[F(x)\Big]_{a}^{b} = F(b) - F(a)`,
      r`\int_{a}^{b} x^{n}\,\dd x = \frac{b^{n+1} - a^{n+1}}{n+1} \quad (n \neq -1)`,
      r`\int_{b}^{a} f(x)\,\dd x = -\int_{a}^{b} f(x)\,\dd x`,
    ],

    mistakes: [
      {
        wrong: r`$\int_{1}^{3} x^{2}\,\dd x = \frac{3^{3}}{3} = 9$`,
        right: r`$\int_{1}^{3} x^{2}\,\dd x = \frac{3^{3}}{3} - \frac{1^{3}}{3} = \frac{26}{3}$`,
        why: r`Se evaluó solo en el límite superior. El teorema siempre pide dos evaluaciones y una resta: $F(b) - F(a)$, aunque $F(a)$ parezca pequeño.`,
      },
      {
        wrong: r`$\int_{1}^{3} x^{2}\,\dd x = F(1) - F(3) = -\frac{26}{3}$`,
        right: r`$\int_{1}^{3} x^{2}\,\dd x = F(3) - F(1) = \frac{26}{3}$`,
        why: r`Se restó al revés. Aquí $f(x) = x^{2} \geq 0$, así que el área no puede salir negativa: es una buena señal para revisar. Recuerda «arriba menos abajo».`,
      },
      {
        wrong: r`$\int_{-1}^{1} \frac{1}{x^{2}}\,\dd x = \Big[-\frac{1}{x}\Big]_{-1}^{1} = -1 - 1 = -2$`,
        right: r`El teorema no aplica: $\frac{1}{x^{2}}$ no es continua en $x = 0$, que está dentro de $[-1, 1]$.`,
        why: r`Un integrando positivo nunca puede dar $-2$. Antes de usar el teorema comprueba que $f$ sea continua en todo el intervalo. (Estas integrales se tratan más adelante como «impropias».)`,
      },
    ],

    realWorld: r`Si conoces la razón a la que cambia algo (litros por minuto, kilómetros por hora, pesos por unidad), la integral definida te da cuánto cambió en total, sin sumar pedazo por pedazo.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'potencias':
        return potencias(rng, level);
      case 'trigonometricas':
        return trigonometricas(rng, level);
      case 'exponencial-log':
        return exponencialLog(rng, level);
      default:
        return polinomio(rng, level);
    }
  },
});
