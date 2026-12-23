/**
 * Desigualdades racionales: resolver P(x)/Q(x) ⋚ 0 (y P(x)/Q(x) ⋚ k, o entre dos fracciones) con una
 * tabla de signos, sin multiplicar nunca por el denominador.
 */
import { defineTopic, r, ans, step, fmt, graph, Frac, Poly, gcd } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  ALL_RELS,
  ineq,
  ratioTex,
  setEx,
  setLine,
  signChart,
  signSteps,
  type Factor,
  type Rel,
} from './_desigualdades';

const VARIANTS = ['cociente-lineal', 'factorizado', 'comparar', 'estandar'] as const;
type Variant = (typeof VARIANTS)[number];

const F = (a: number, b: number, e = 1): Factor => ({ a, b, e });

const rootFrac = (f: Factor): Frac => Frac.of(-f.b, f.a);

/** Resuelve y arma el problema a partir de factores ya listos (sin pasos previos). */
function build(
  variant: string,
  statementIneq: string,
  num: Factor[],
  den: Factor[],
  rel: Rel,
  pre: SolutionStep[],
  extra: { seconds: number; hints: string[] },
): Problem {
  const ch = signChart(num, den, rel);
  return {
    variant,
    statement: r`Resuelve la desigualdad $${statementIneq}$ y escribe la solución en notación de intervalos.`,
    answer: ans.interval(setEx(ch.solution)),
    seconds: extra.seconds,
    hints: extra.hints,
    solution: [...pre, ...signSteps(ch, num, den, rel, ratioTex(num, den))],
  };
}

const HINT_NO_MULT = r`No multipliques por el denominador: no sabes si es positivo o negativo, y el sentido podría cambiar. Estudia el signo del cociente con una tabla.`;

/* -------------------------------------------------------------------------- */
/*  Variante 1: un cociente de dos expresiones lineales                        */
/* -------------------------------------------------------------------------- */

function cocienteLineal(rng: Rng, level: Level): Problem {
  const rel = rng.pick(ALL_RELS);
  let num: Factor;
  let den: Factor;
  for (let i = 0; ; i++) {
    if (level === 1) {
      const [r1, r2] = rng.distinctInts(2, -6, 6);
      num = F(1, -r1!);
      den = F(1, -r2!);
      break;
    }
    const lead = level === 2 ? [1, 2, 3] : [-4, -3, -2, -1, 1, 2, 3, 4];
    const a = rng.pick(lead);
    const c = rng.pick(lead);
    const b = rng.intNZ(-7, 7);
    const d = rng.intNZ(-7, 7);
    if (gcd(Math.abs(a), Math.abs(b)) !== 1 || gcd(Math.abs(c), Math.abs(d)) !== 1) continue;
    if (a === 1 && c === 1 && i < 40) continue; // en el nivel 2 se busca al menos un coeficiente distinto de 1
    if (b * c === d * a) continue;
    num = F(a, b);
    den = F(c, d);
    break;
  }
  return build(
    'cociente-lineal',
    ineq(ratioTex([num], [den]), rel, '0'),
    [num],
    [den],
    rel,
    [
      step(
        r`La desigualdad ya compara un cociente con $0$. Un cociente cambia de signo solo donde el numerador vale cero o donde el denominador vale cero (ahí no está definido).`,
        ineq(ratioTex([num], [den]), rel, '0'),
      ),
    ],
    {
      seconds: level === 1 ? 70 : level === 2 ? 100 : 130,
      hints: [
        r`Los puntos críticos son el número que anula el numerador y el que anula el denominador.`,
        r`El número que anula el denominador nunca puede ser solución, aunque la desigualdad incluya la igualdad.`,
      ],
    },
  );
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: numerador y denominador factorizados                           */
/* -------------------------------------------------------------------------- */

function factorizado(rng: Rng, level: Level): Problem {
  const rel = rng.pick(ALL_RELS);
  let num: Factor[];
  let den: Factor[];
  if (level === 1) {
    const [a, b, c] = rng.distinctInts(3, -5, 5);
    if (rng.bool()) {
      num = [F(1, -a!), F(1, -b!)];
      den = [F(1, -c!)];
    } else {
      num = [F(1, -a!)];
      den = [F(1, -b!), F(1, -c!)];
    }
  } else if (level === 2) {
    const [a, b, c, d] = rng.distinctInts(4, -4, 4);
    num = [F(1, -a!), F(1, -b!)];
    den = [F(1, -c!), F(1, -d!)];
    if (rng.bool(0.4)) {
      num = [F(1, -a!), F(1, -b!), F(1, -c!)];
      den = [F(1, -d!)];
    }
  } else {
    const kind = rng.pick(['num-cuadrado', 'den-cuadrado', 'no-monico']);
    const [a, b, c] = rng.distinctInts(3, -4, 4);
    if (kind === 'num-cuadrado') {
      num = [F(1, -a!, 2)];
      den = rng.bool() ? [F(1, -b!)] : [F(1, -b!), F(1, -c!)];
    } else if (kind === 'den-cuadrado') {
      num = rng.bool() ? [F(1, -a!)] : [F(1, -a!), F(1, -c!)];
      den = [F(1, -b!, 2)];
    } else {
      const p = rng.pick([2, 3]);
      let q = rng.intNZ(-5, 5);
      while (q % p === 0) q = rng.intNZ(-5, 5);
      num = [F(p, q), F(1, -a!)];
      den = [F(1, -b!), F(1, -c!)];
    }
  }
  const expr = ratioTex(num, den);
  return build(
    'factorizado',
    ineq(expr, rel, '0'),
    num,
    den,
    rel,
    [
      step(
        r`Ya está factorizado y comparado con $0$. Los puntos críticos son los ceros de **cada** factor, tanto del numerador como del denominador.`,
        ineq(expr, rel, '0'),
      ),
    ],
    {
      seconds: level === 1 ? 90 : level === 2 ? 120 : 160,
      hints: [
        r`Haz una lista con los números que anulan cada factor de arriba y de abajo: esos son los puntos críticos.`,
        r`Los ceros del denominador nunca se incluyen. Los del numerador solo se incluyen si el símbolo es $\le$ o $\ge$.`,
      ],
    },
  );
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: comparar con un número o con otra fracción                     */
/* -------------------------------------------------------------------------- */

/** `- k(den)` o `+ k(den)` bien escrito. */
function minus(k: number, den: string): string {
  if (k === 1) return `- (${den})`;
  if (k === -1) return `+ (${den})`;
  return `${k > 0 ? '-' : '+'} ${Math.abs(k)}(${den})`;
}

function comparar(rng: Rng, level: Level): Problem {
  const rel = rng.pick(ALL_RELS);
  const twoFractions = level === 3 && rng.bool(0.5);

  if (!twoFractions) {
    // (a x + b)/(c x + d) ⋚ k
    let a = 1, b = 1, c = 1, d = 2, k = 1;
    for (let i = 0; i < 400; i++) {
      a = level === 1 ? 1 : rng.int(1, 3);
      c = level <= 2 ? 1 : rng.pick([1, 2]);
      b = rng.intNZ(-6, 6);
      d = rng.intNZ(-6, 6);
      k = level === 1 ? rng.pick([1, 2, 3, -1, -2]) : rng.intNZ(-3, 3);
      if (gcd(Math.abs(c), Math.abs(d)) !== 1) continue;
      const A = a - k * c;
      const B = b - k * d;
      if (A === 0) continue;
      const root = Frac.of(-B, A);
      if (root.d > 3 || root.equals(Frac.of(-d, c))) continue;
      break;
    }
    const A = a - k * c;
    const B = b - k * d;
    const num = [F(A, B)];
    const den = [F(c, d)];
    const frac = ratioTex([F(a, b)], [F(c, d)]);
    const denTex = fmt.linear(c, d);
    return build(
      'comparar',
      ineq(frac, rel, String(k)),
      num,
      den,
      rel,
      [
        step(
          r`**No** multipliques por el denominador: no sabes si es positivo o negativo. En cambio, pasa todo a un lado para comparar con $0$.`,
          r`${frac} ${fmt.signed(-k)} ${ineqSuffix(rel)}`,
        ),
        step(
          r`Escribe todo como una sola fracción: usa el denominador $${denTex}$ para el número $${k}$.`,
          r`\frac{${fmt.linear(a, b)} ${minus(k, denTex)}}{${denTex}} ${ineqSuffix(rel)}`,
          { prompt: r`Al escribir el lado izquierdo como una sola fracción con denominador $${denTex}$, el numerador se reduce a $Ax + B$. ¿Cuánto vale $A$?`, answer: ans.num(A) },
        ),
        step(
          r`Reduce el numerador: reúne los términos con $x$ y los números por separado.`,
          r`${ratioTex(num, den)} ${ineqSuffix(rel)}`,
        ),
      ],
      {
        seconds: level === 1 ? 110 : level === 2 ? 140 : 170,
        hints: [
          r`Pasa el número al lado izquierdo y combina todo en una sola fracción antes de pensar en signos.`,
          HINT_NO_MULT,
        ],
      },
    );
  }

  // (x + a)/(x + b) ⋚ (x + c)/(x + d)
  let a = 1, b = 2, c = 3, d = 4;
  for (let i = 0; i < 600; i++) {
    [a, b, c, d] = [rng.intNZ(-5, 5), rng.intNZ(-5, 5), rng.intNZ(-5, 5), rng.intNZ(-5, 5)];
    if (b === d || a === b || c === d || a === d || c === b) continue;
    const A = a + d - c - b;
    const B = a * d - c * b;
    if (A === 0) continue;
    const root = Frac.of(-B, A);
    if (root.d > 3 || root.equals(Frac.of(-b)) || root.equals(Frac.of(-d))) continue;
    break;
  }
  const A = a + d - c - b;
  const B = a * d - c * b;
  const num = [F(A, B)];
  const den = [F(1, b), F(1, d)];
  const f1 = ratioTex([F(1, a)], [F(1, b)]);
  const f2 = ratioTex([F(1, c)], [F(1, d)]);
  return build(
    'comparar',
    ineq(f1, rel, f2),
    num,
    den,
    rel,
    [
      step(
        r`**No** multipliques por los denominadores: no sabes su signo. Pasa todo a un lado para comparar con $0$.`,
        r`${f1} - ${f2} ${ineqSuffix(rel)}`,
      ),
      step(
        r`Usa el denominador común $(${fmt.linear(1, b)})(${fmt.linear(1, d)})$ y combina en una sola fracción.`,
        r`\frac{(${fmt.linear(1, a)})(${fmt.linear(1, d)}) - (${fmt.linear(1, c)})(${fmt.linear(1, b)})}{(${fmt.linear(1, b)})(${fmt.linear(1, d)})} ${ineqSuffix(rel)}`,
        { prompt: r`Al escribir el lado izquierdo como una sola fracción con denominador $(${fmt.linear(1, b)})(${fmt.linear(1, d)})$, el numerador se desarrolla y se reduce a $Ax + B$. ¿Cuánto vale $A$?`, answer: ans.num(A) },
      ),
      step(
        r`Desarrolla y reduce el numerador: los términos en $x^2$ se cancelan.`,
        r`${ratioTex(num, den)} ${ineqSuffix(rel)}`,
      ),
    ],
    {
      seconds: 200,
      hints: [
        r`Resta la fracción de la derecha para tener $0$ en ese lado y combina con el denominador común.`,
        HINT_NO_MULT,
      ],
    },
  );
}

const ineqSuffix = (rel: Rel): string => ineq('', rel, '0').trim();

/* -------------------------------------------------------------------------- */
/*  Variante 4: polinomios en forma estándar arriba y/o abajo                  */
/* -------------------------------------------------------------------------- */

function factorStep(roots: [number, number], which: 'numerador' | 'denominador'): SolutionStep {
  const [a, b] = roots;
  const poly = Poly.fromRoots([a, b], 1);
  const fact = `(${fmt.linear(1, -a)})(${fmt.linear(1, -b)})`;
  const sum = -(a + b);
  const prod = a * b;
  const diff = a === -b;
  if (diff) {
    return step(
      r`Factoriza el ${which}: es una diferencia de cuadrados, $x^2 - ${a * a} = (x - ${Math.abs(a)})(x + ${Math.abs(a)})$.`,
      r`${poly.toLatex('x')} = ${fact}`,
    );
  }
  return step(
    r`Factoriza el ${which}: busca dos números cuyo producto sea $${prod}$ y cuya suma sea $${sum}$.`,
    r`${poly.toLatex('x')} = ${fact}`,
    { prompt: r`¿Qué dos números multiplicados dan $${prod}$ y sumados dan $${sum}$? (separados por coma)`, answer: ans.set([-a, -b]) },
  );
}

function estandar(rng: Rng, level: Level): Problem {
  const rel = rng.pick(ALL_RELS);
  const shape = level === 1 ? rng.pick(['N2/D1', 'N1/D2']) : level === 2 ? rng.pick(['N2/D1', 'N1/D2', 'N2/D1']) : rng.pick(['N2/D2', 'N2/D2', 'N2/D1', 'N1/D2']);
  const nq = shape.startsWith('N2');
  const dq = shape.endsWith('D2');
  const need = (nq ? 2 : 1) + (dq ? 2 : 1);
  const rs = rng.distinctInts(need, -5, 5, [0]);
  let nRoots: number[] = [];
  let dRoots: number[] = [];
  let idx = 0;
  nRoots = nq ? [rs[idx++]!, rs[idx++]!] : [rs[idx++]!];
  dRoots = dq ? [rs[idx++]!, rs[idx++]!] : [rs[idx++]!];
  // a veces el polinomio cuadrático es una diferencia de cuadrados
  if (level >= 2 && rng.bool(0.35)) {
    const k = rng.int(1, 5);
    const used = new Set<number>([...nRoots, ...dRoots]);
    if (dq && !used.has(k) && !used.has(-k) && !nRoots.includes(k) && !nRoots.includes(-k)) {
      dRoots = [k, -k];
    } else if (nq && !dRoots.includes(k) && !dRoots.includes(-k)) {
      nRoots = [k, -k];
    }
  }
  const sortedUnique = [...nRoots, ...dRoots];
  if (new Set(sortedUnique).size !== sortedUnique.length) return estandar(rng, level);

  const num = nRoots.map((x) => F(1, -x));
  const den = dRoots.map((x) => F(1, -x));
  const nPoly = Poly.fromRoots(nRoots, 1).toLatex('x');
  const dPoly = Poly.fromRoots(dRoots, 1).toLatex('x');
  const stmt = r`\frac{${nPoly}}{${dPoly}}`;

  const pre: SolutionStep[] = [];
  if (nq) pre.push(factorStep([nRoots[0]!, nRoots[1]!], 'numerador'));
  if (dq) pre.push(factorStep([dRoots[0]!, dRoots[1]!], 'denominador'));
  pre.push(
    step(
      r`Reescribe el cociente con todo factorizado. No hay factores iguales arriba y abajo, así que no hay nada que simplificar.`,
      ineq(ratioTex(num, den), rel, '0'),
    ),
  );

  return build('estandar', ineq(stmt, rel, '0'), num, den, rel, pre, {
    seconds: level === 1 ? 120 : level === 2 ? 150 : 200,
    hints: [
      r`Factoriza el polinomio de arriba y el de abajo: los puntos críticos salen de los factores de los dos.`,
      r`Los ceros del denominador nunca se incluyen; los del numerador solo si el símbolo es $\le$ o $\ge$.`,
    ],
  });
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

const F1 = [F(1, -1)];
const F2 = [F(1, 2)];

export default defineTopic({
  id: 'desigualdades/racionales',

  lesson: {
    intro: r`Una desigualdad racional compara un cociente de polinomios con $0$, por ejemplo $\frac{x - 1}{x + 2} \ge 0$. Un cociente solo puede cambiar de signo donde el **numerador** vale cero (ahí el cociente vale $0$) o donde el **denominador** vale cero (ahí el cociente no existe). Con esos puntos se arma una tabla de signos, igual que con un producto.`,

    visual: {
      text: r`La curva de $y = \frac{x - 1}{x + 2}$ cruza el eje en $x = 1$ (el cero del \verde{numerador}) y tiene una recta vertical punteada en $x = -2$, donde el \rojo{denominador} vale cero y la función no existe. Esos dos puntos son los **puntos críticos**: la curva solo puede pasar de un lado del eje al otro ahí.

$$\frac{x - 1}{x + 2} \ge 0 \;\Longleftrightarrow\; x < \rojo{-2} \ \text{ o } \ x \ge \verde{1}$$

En la tabla se ve el signo del cociente en cada intervalo. En la recta numérica, el \verde{$1$} lleva círculo lleno (el cociente vale $0$ y la desigualdad permite $0$) y el \rojo{$-2$} lleva círculo vacío: ese número **nunca** es solución.`,
      figures: [
        {
          figure: graph({
            x: [-7, 7],
            y: [-6, 6],
            fns: [{ expr: '(x-1)/(x+2)', color: 'azul' }],
            vlines: [{ at: -2, color: 'rojo', dashed: true, label: r`x = -2` }],
            points: [{ x: 1, y: 0, color: 'verde', label: r`1` }],
            alt: `Gráfica de una curva con dos ramas separadas por una recta vertical punteada roja en menos dos. La rama izquierda queda encima del eje horizontal y la derecha cruza el eje en uno, marcado con un punto verde, y queda encima del eje a su derecha.`,
          }),
          caption: r`La curva está encima del eje (cociente positivo) para $x < -2$ y para $x > 1$. En \verde{$x = 1$} vale $0$; en \rojo{$x = -2$} no está definida.`,
        },
        {
          figure: signChart(F1, F2, 'ge').table,
          caption: r`Tabla de signos de $\frac{x - 1}{x + 2}$: el cociente es positivo cuando los dos signos son iguales.`,
        },
        {
          figure: setLine(signChart(F1, F2, 'ge').solution, { color: 'azul' }),
          caption: r`Solución de $\frac{x - 1}{x + 2} \ge 0$: $(-\infty, -2) \cup [1, \infty)$.`,
        },
      ],
    },

    auditory: {
      script:
        'Una desigualdad racional es una desigualdad con una fracción de polinomios. Y la fracción tiene dos lugares peligrosos. ' +
        'El primero es donde el numerador vale cero: ahí la fracción vale cero. El segundo es donde el denominador vale cero: ahí la fracción no existe, así que ese número jamás puede ser solución. ' +
        'Con esos dos tipos de números armas una tabla de signos. Los números dividen la recta en tramos, pruebas un valor en cada tramo, y el signo de la fracción es positivo si hay un número par de signos negativos, y negativo si hay un número impar. ' +
        'Antes de todo, deja cero de un lado, y escribe todo como una sola fracción. Y aquí va la advertencia más importante: nunca multipliques por el denominador, porque no sabes si es positivo o negativo, y podrías voltear la desigualdad sin darte cuenta. ' +
        'Al final, los ceros del numerador se incluyen solo si la desigualdad permite la igualdad. Los ceros del denominador, nunca.',
      mnemonic: 'Arriba cero puede entrar; abajo cero nunca entra.',
      selfTalk: 'Explica con tus palabras por qué, en una desigualdad con fracciones, no se debe multiplicar ambos lados por el denominador.',
    },

    reading: {
      text: r`**Definición.** Una desigualdad racional es de la forma $\dfrac{P(x)}{Q(x)} < 0$ (o con $\le$, $>$, $\ge$), donde $P$ y $Q$ son polinomios y $Q(x) \neq 0$. También lo son las desigualdades que se reducen a esa forma, como $\dfrac{P(x)}{Q(x)} \ge k$.

**Idea clave.** El cociente $\dfrac{P}{Q}$ puede cambiar de signo solo donde $P(x) = 0$ o donde $Q(x) = 0$. Entre dos de esos números consecutivos su signo es constante.

**Procedimiento.**

1. Pasa todos los términos a un lado para dejar $0$ en el otro. **No multipliques por el denominador.**
2. Combina todo en una sola fracción (denominador común) y reduce el numerador.
3. Factoriza el numerador y el denominador.
4. Halla los **puntos críticos**: los ceros del numerador y los del denominador.
5. Haz la tabla de signos con un punto de prueba por intervalo; el signo del cociente es el producto de los signos de los factores.
6. Elige los intervalos que cumplen el símbolo. Los ceros del numerador se incluyen solo con $\le$ o $\ge$ (corchete); los ceros del denominador **nunca** se incluyen (paréntesis).

**Notas.**

- Un factor con exponente par, como $(x - a)^2$, no cambia de signo en $a$. Si está en el numerador, $a$ sigue siendo un cero del cociente; si está en el denominador, $a$ sigue excluido.
- Si un factor aparece arriba y abajo se puede simplificar, pero el número que lo anula sigue prohibido, porque anula el denominador original.
- Si al combinar queda una constante sobre una expresión lineal, el único punto crítico viene del denominador.`,
      terms: [
        { term: 'Desigualdad racional', def: r`Desigualdad en la que aparece un cociente de polinomios; exige $Q(x) \neq 0$.` },
        { term: 'Punto crítico', def: r`Cero del numerador o del denominador: único lugar donde el signo del cociente puede cambiar.` },
        { term: 'Tabla de signos', def: r`Tabla que da el signo de cada factor y del cociente en cada intervalo entre puntos críticos.` },
      ],
    },

    kinesthetic: {
      activity: r`Resuelve $\frac{x - 1}{x + 2} \ge 0$ primero a mano. Marca en una recta los números que anulan el numerador y el denominador, escribe los tres intervalos y prueba un número en cada uno (por ejemplo $-3$, $0$ y $2$): ¿qué signo da? Luego usa la exploración: la curva es $y = \frac{x - p}{x - q}$. Mueve $p$ (el cero del numerador) y $q$ (el cero del denominador). Predice antes de mover: ¿por dónde cruza la curva el eje? ¿dónde queda la recta punteada? Después busca en qué intervalos la curva queda **encima** del eje: esas son las soluciones de $\frac{x - p}{x - q} > 0$. ¿Qué cambia cuando $p$ y $q$ intercambian lugares?`,
      explore: {
        params: [
          { name: 'p', label: 'p', min: -5, max: 4, step: 1, value: 1 },
          { name: 'q', label: 'q', min: -4, max: 5, step: 1, value: -2 },
        ],
        graph: graph({
          x: [-8, 8],
          y: [-8, 8],
          fns: [{ expr: '(x-p)/(x-q)', color: 'azul' }],
          vlines: [{ at: 'q', color: 'rojo', dashed: true }],
          points: [{ x: 'p', y: 0, color: 'verde', label: r`p` }],
          alt: `Curva con dos ramas separadas por una recta vertical punteada roja en q. La curva cruza el eje horizontal en p, marcado con un punto verde.`,
        }),
        readouts: [
          { label: r`Cero del numerador $p$`, expr: 'p', decimals: 0 },
          { label: r`Cero del denominador $q$ (excluido)`, expr: 'q', decimals: 0 },
        ],
        prompt: r`El punto \verde{verde} es el cero del numerador y la recta \rojo{punteada} es el cero del denominador. Observa en qué intervalos la curva queda encima del eje.`,
      },
    },

    formulas: [
      r`\frac{P(x)}{Q(x)} \ \text{puede cambiar de signo solo si } P(x) = 0 \ \text{ o } \ Q(x) = 0`,
      r`\frac{P(x)}{Q(x)} \ge k \iff \frac{P(x) - k\,Q(x)}{Q(x)} \ge 0`,
      r`Q(x) \neq 0 \ \text{siempre}`,
    ],

    mistakes: [
      {
        wrong: r`$\frac{x + 1}{x - 2} \ge 3 \;\Rightarrow\; x + 1 \ge 3(x - 2) \;\Rightarrow\; x \le \tfrac{7}{2}$`,
        right: r`$\frac{-2x + 7}{x - 2} \ge 0 \;\Rightarrow\; \left(2, \tfrac{7}{2}\right]$`,
        why: r`Multiplicar por $x - 2$ solo conserva el sentido si $x - 2 > 0$; si es negativo, se invierte. Como no se sabe, hay que pasar el $3$ restando, combinar en una sola fracción y usar una tabla de signos. (Por ejemplo, $x = 0$ no es solución: da $-\tfrac{1}{2}$.)`,
      },
      {
        wrong: r`$\frac{x - 1}{x + 2} \ge 0 \;\Rightarrow\; (-\infty, -2] \cup [1, \infty)$`,
        right: r`$(-\infty, -2) \cup [1, \infty)$`,
        why: r`El $-2$ anula el denominador: ahí el cociente no existe, así que nunca se incluye, ni siquiera con $\ge$. Solo los ceros del numerador pueden llevar corchete.`,
      },
      {
        wrong: r`$\frac{(x - 2)^2}{x + 1} < 0 \;\Rightarrow\; (-1, 2)$`,
        right: r`$(-\infty, -1)$`,
        why: r`El factor $(x - 2)^2$ nunca es negativo y no cambia de signo en $2$. El cociente es negativo solo cuando el denominador es negativo, es decir, cuando $x < -1$.`,
      },
    ],

    realWorld: r`En química y física aparecen cocientes como la concentración o la rapidez de una reacción; saber cuándo un cociente es mayor que un valor mínimo exige resolver una desigualdad racional. En economía, el costo promedio es un cociente, y preguntar cuándo baja de cierta cantidad lleva a una desigualdad racional.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const pool: Variant[] =
      level === 1
        ? ['cociente-lineal', 'cociente-lineal', 'factorizado', 'comparar', 'estandar']
        : ['cociente-lineal', 'factorizado', 'factorizado', 'comparar', 'comparar', 'estandar', 'estandar'];
    const v = (variant as Variant | undefined) ?? rng.pick(pool);
    switch (v) {
      case 'factorizado':
        return factorizado(rng, level);
      case 'comparar':
        return comparar(rng, level);
      case 'estandar':
        return estandar(rng, level);
      default:
        return cocienteLineal(rng, level);
    }
  },
});
