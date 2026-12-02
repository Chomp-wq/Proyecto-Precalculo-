/**
 * Desigualdades cuadráticas y polinomiales: factorizar, hallar los puntos críticos (raíces) y
 * leer el signo con una tabla de signos. La solución se escribe como intervalo o unión de intervalos.
 */
import { defineTopic, r, ans, step, fmt, graph, Poly, gcd } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  ALL_RELS,
  REL_TEX,
  flipRel,
  ineq,
  productTex,
  setEx,
  setLine,
  signChart,
  signSteps,
  type Factor,
  type Rel,
} from './_desigualdades';

const VARIANTS = ['factorizada', 'estandar', 'reordenar', 'polinomial'] as const;
type Variant = (typeof VARIANTS)[number];

const F = (a: number, b: number, e = 1): Factor => ({ a, b, e });

/* -------------------------------------------------------------------------- */
/*  Variante 1: producto de factores ya factorizado                            */
/* -------------------------------------------------------------------------- */

function factorizada(rng: Rng, level: Level): Problem {
  const rel = rng.pick(ALL_RELS);
  let factors: Factor[];
  if (level === 1) {
    const [r1, r2] = rng.distinctInts(2, -6, 6, [0]);
    factors = [F(1, -r1!), F(1, -r2!)];
  } else if (level === 2) {
    const rs = rng.distinctInts(3, -5, 5);
    factors = rs.map((x) => F(1, -x));
  } else {
    const kind = rng.pick(['cuadrado', 'no-monico', 'opuesto', 'cuatro']);
    if (kind === 'cuadrado') {
      const [a, b] = rng.distinctInts(2, -5, 5);
      factors = [F(1, -a!, 2), F(1, -b!)];
    } else if (kind === 'no-monico') {
      const [x, y] = rng.distinctInts(2, -4, 4);
      const p = rng.pick([2, 3]);
      let q = rng.intNZ(-5, 5);
      while (q % p === 0) q = rng.intNZ(-5, 5);
      factors = [F(p, q), F(1, -x!), F(1, -y!)];
    } else if (kind === 'opuesto') {
      const [x, y] = rng.distinctInts(2, -4, 4);
      let k = rng.int(-4, 4);
      while (k === x || k === y) k = rng.int(-4, 4);
      factors = [F(-1, k), F(1, -x!), F(1, -y!)];
    } else {
      factors = rng.distinctInts(4, -4, 4).map((x) => F(1, -x));
    }
  }
  factors = rng.shuffle(factors);
  const ch = signChart(factors, [], rel);
  const expr = productTex(factors);

  return {
    variant: 'factorizada',
    statement: r`Resuelve la desigualdad $${ineq(expr, rel, '0')}$ y escribe la solución en notación de intervalos.`,
    answer: ans.interval(setEx(ch.solution)),
    seconds: level === 1 ? 70 : level === 2 ? 100 : 140,
    hints: [
      r`Como ya está factorizado y comparado con $0$, solo necesitas los puntos donde cada factor vale $0$ y una tabla de signos.`,
      r`No «pases» factores al otro lado ni dividas entre ellos: no sabes si son positivos o negativos. Estudia el signo del producto completo en cada intervalo.`,
    ],
    solution: [
      step(
        r`La desigualdad ya compara un producto con $0$, así que lo que importa es el **signo** del producto. Cada factor puede cambiar de signo solo donde vale cero.`,
        ineq(expr, rel, '0'),
      ),
      ...signSteps(ch, factors, [], rel, expr),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Parámetros de un cuadrático (px + q)(sx + t)                               */
/* -------------------------------------------------------------------------- */

type QKind = 'monico' | 'no-monico' | 'cuadrado' | 'comun' | 'diferencia';

interface Quad {
  kind: QKind;
  /** (p x + q)(s x + t) con p, s > 0 */
  p: number;
  q: number;
  s: number;
  t: number;
  factors: Factor[];
  A: number;
  B: number;
  C: number;
}

function makeQuad(rng: Rng, kind: QKind): Quad {
  let p = 1;
  let q = 0;
  let s = 1;
  let t = 0;
  for (let i = 0; i < 300; i++) {
    if (kind === 'monico') {
      p = 1;
      s = 1;
      q = rng.intNZ(-7, 7);
      t = rng.intNZ(-7, 7);
      if (q === t) continue;
    } else if (kind === 'no-monico') {
      p = rng.int(1, 3);
      s = rng.int(2, 3);
      q = rng.intNZ(-5, 5);
      t = rng.intNZ(-5, 5);
      if (gcd(p, Math.abs(q)) !== 1 || gcd(s, Math.abs(t)) !== 1) continue;
      if (q * s === t * p) continue;
    } else if (kind === 'cuadrado') {
      p = rng.int(1, 2);
      s = p;
      q = rng.intNZ(-5, 5);
      t = q;
      if (gcd(p, Math.abs(q)) !== 1) continue;
    } else if (kind === 'comun') {
      p = 1;
      q = 0;
      s = rng.int(1, 3);
      t = rng.intNZ(-6, 6);
      if (gcd(s, Math.abs(t)) !== 1) continue;
    } else {
      p = rng.int(1, 3);
      s = p;
      q = rng.int(1, 6);
      t = -q;
      if (gcd(p, q) !== 1) continue;
    }
    break;
  }
  const A = p * s;
  const B = p * t + q * s;
  const C = q * t;
  let factors: Factor[];
  if (kind === 'cuadrado') factors = [F(p, q, 2)];
  else if (kind === 'comun') factors = [F(1, 0), F(s, t)];
  else factors = [F(p, q), F(s, t)];
  return { kind, p, q, s, t, factors, A, B, C };
}

/** Texto del paso de factorización. */
function factorStep(Q: Quad): SolutionStep {
  const fact = productTex(Q.factors);
  const base = fmt.quadratic(Q.A, Q.B, Q.C);
  switch (Q.kind) {
    case 'monico':
      return step(
        r`Factoriza el trinomio: busca dos números cuyo producto sea $${Q.C}$ y cuya suma sea $${Q.B}$. Son $${Q.q}$ y $${Q.t}$.`,
        r`${base} = ${fact}`,
        { prompt: r`¿Qué dos números multiplicados dan $${Q.C}$ y sumados dan $${Q.B}$? (escríbelos separados por coma)`, answer: ans.set([Q.q, Q.t]) },
      );
    case 'no-monico':
      return step(
        r`Factoriza el trinomio. Con coeficiente líder distinto de $1$, busca dos números cuyo producto sea $${Q.A} \cdot ${fmt.paren(Q.C)} = ${Q.A * Q.C}$ y cuya suma sea $${Q.B}$, y agrupa; o prueba por tanteo hasta que los productos cruzados sumen $${fmt.coef(Q.B, 'x')}$.`,
        r`${base} = ${fact}`,
      );
    case 'cuadrado':
      return step(
        r`Es un trinomio cuadrado perfecto: el primer y el último término son cuadrados y el de en medio es el doble producto de sus raíces.`,
        r`${base} = ${fact}`,
      );
    case 'comun':
      return step(
        r`Saca el factor común $x$ de los dos términos.`,
        r`${base} = ${fact}`,
        { prompt: r`¿Qué factor común sacas? (una expresión)`, answer: ans.expr('x', { vars: ['x'] }) },
      );
    default:
      return step(
        r`Es una diferencia de cuadrados: $a^2 - b^2 = (a - b)(a + b)$, con $a = ${fmt.coef(Q.p, 'x')}$ y $b = ${Q.q}$.`,
        r`${base} = ${fact}`,
      );
  }
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: cuadrática en forma estándar                                   */
/* -------------------------------------------------------------------------- */

function estandar(rng: Rng, level: Level): Problem {
  const rel = rng.pick(ALL_RELS);
  let kind: QKind;
  let neg = false;
  if (level === 1) kind = 'monico';
  else if (level === 2) kind = rng.pick<QKind>(['monico', 'no-monico', 'diferencia']);
  else {
    kind = rng.pick<QKind>(['monico', 'no-monico', 'cuadrado', 'comun', 'diferencia']);
    neg = rng.bool(0.45);
  }
  const Q = makeQuad(rng, kind);
  const sg = neg ? -1 : 1;
  const stmtPoly = fmt.quadratic(sg * Q.A, sg * Q.B, sg * Q.C);
  const relEff: Rel = neg ? flipRel(rel) : rel;
  const ch = signChart(Q.factors, [], relEff);
  const expr = productTex(Q.factors);

  const steps: SolutionStep[] = [];
  if (neg) {
    steps.push(
      step(
        r`El coeficiente de $x^2$ es negativo. Multiplica ambos lados por $-1$ para que sea positivo; al multiplicar por un negativo, **el sentido se invierte**: $${REL_TEX[rel]}$ pasa a ser $${REL_TEX[relEff]}$.`,
        ineq(fmt.quadratic(Q.A, Q.B, Q.C), relEff, '0'),
      ),
    );
  }
  steps.push(factorStep(Q));
  steps.push(...signSteps(ch, Q.factors, [], relEff, expr));

  const hintFor =
    kind === 'comun'
      ? r`Los dos términos tienen a $x$ como factor común.`
      : kind === 'diferencia'
        ? r`Mira el trinomio: ¿es una diferencia de cuadrados?`
        : kind === 'cuadrado'
          ? r`¿Es un trinomio cuadrado perfecto?`
          : r`Factoriza primero: busca dos números cuyo producto sea el término independiente (o $A \cdot C$) y cuya suma sea el coeficiente de $x$.`;

  return {
    variant: 'estandar',
    statement: r`Resuelve la desigualdad $${ineq(stmtPoly, rel, '0')}$ y escribe la solución en notación de intervalos.${level === 3 ? ' Si no hay solución escribe «vacio»; si son todos los reales, escribe «R».' : ''}`,
    answer: ans.interval(setEx(ch.solution)),
    seconds: level === 1 ? 90 : level === 2 ? 120 : 160,
    hints: [
      hintFor,
      neg
        ? r`Con coeficiente líder negativo, multiplica por $-1$ e invierte el sentido antes de factorizar.`
        : r`Después de factorizar, los puntos críticos son las raíces; la tabla de signos dice en qué intervalos se cumple la desigualdad.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: pasar todo a un lado primero                                   */
/* -------------------------------------------------------------------------- */

function reordenar(rng: Rng, level: Level): Problem {
  const rel = rng.pick(ALL_RELS);
  const Q = makeQuad(rng, level === 1 ? 'monico' : rng.pick<QKind>(['monico', 'monico', 'no-monico', 'diferencia']));
  let m = 0;
  let n = rng.intNZ(-12, 12);
  if (level >= 3) {
    m = rng.intNZ(-5, 5);
    n = rng.int(-10, 10);
  }
  // lhs = P + L, rhs = L, con L = m x + n
  const lhs = fmt.quadratic(Q.A, Q.B + m, Q.C + n);
  const rhs = fmt.linear(m, n);
  const swap = level >= 3 && rng.bool(0.4);
  const P = fmt.quadratic(Q.A, Q.B, Q.C);
  const relS: Rel = swap ? flipRel(rel) : rel;
  const statement = swap ? ineq(rhs, relS, lhs) : ineq(lhs, relS, rhs);
  const ch = signChart(Q.factors, [], rel);
  const expr = productTex(Q.factors);
  const sideWord = swap ? 'derecho' : 'izquierdo';

  const steps: SolutionStep[] = [
    step(
      swap
        ? r`Para comparar con $0$, pasa todo al lado derecho (así el coeficiente de $x^2$ queda positivo): resta $${rhs}$ en ambos lados.`
        : r`Para comparar con $0$, pasa todo al lado izquierdo: resta la expresión completa $${rhs}$ en ambos lados y reduce términos semejantes.`,
      swap ? ineq('0', relS, P) : ineq(P, rel, '0'),
      { prompt: r`¿Cuál es el término independiente después de pasar todo al lado ${sideWord}?`, answer: ans.num(Q.C) },
    ),
  ];
  if (swap) {
    steps.push(step(r`Léela de derecha a izquierda: el sentido se lee al revés, pero queda el polinomio comparado con $0$.`, ineq(P, rel, '0')));
  }
  steps.push(factorStep(Q));
  steps.push(...signSteps(ch, Q.factors, [], rel, expr));

  return {
    variant: 'reordenar',
    statement: r`Resuelve la desigualdad $${statement}$ y escribe la solución en notación de intervalos.`,
    answer: ans.interval(setEx(ch.solution)),
    seconds: level === 1 ? 110 : level === 2 ? 140 : 180,
    hints: [
      r`Antes de factorizar hay que dejar $0$ en un lado: pasa todos los términos al mismo lado.`,
      r`No dividas entre $x$ ni simplifiques con $x$: perderías soluciones. Factoriza y usa la tabla de signos.`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: polinomios de grado 3 y 4                                      */
/* -------------------------------------------------------------------------- */

type PKind = 'comun' | 'diferencia' | 'agrupacion' | 'bicuadrada' | 'doble';

function polinomial(rng: Rng, level: Level): Problem {
  const rel = rng.pick(ALL_RELS);
  const kind: PKind =
    level === 1
      ? rng.pick<PKind>(['comun', 'diferencia'])
      : level === 2
        ? rng.pick<PKind>(['comun', 'diferencia', 'agrupacion'])
        : rng.pick<PKind>(['agrupacion', 'bicuadrada', 'doble']);

  let roots: number[] = [];
  let factors: Factor[] = [];
  const steps: SolutionStep[] = [];
  let hint = '';

  if (kind === 'comun') {
    const lim = level === 1 ? 4 : 6;
    const [a, b] = rng.distinctInts(2, -lim, lim, [0]);
    roots = [0, a!, b!];
    factors = [F(1, 0), F(1, -a!), F(1, -b!)];
    const sum = -(a! + b!);
    const prod = a! * b!;
    const inner = fmt.quadratic(1, sum, prod);
    steps.push(
      step(r`Todos los términos tienen a $x$: sácalo como factor común.`, r`${Poly.fromRoots(roots, 1).toLatex('x')} = x\left(${inner}\right)`),
      step(
        r`Factoriza el trinomio: busca dos números cuyo producto sea $${prod}$ y cuya suma sea $${sum}$.`,
        r`x\left(${inner}\right) = ${productTex(factors)}`,
        { prompt: r`¿Qué dos números multiplicados dan $${prod}$ y sumados dan $${sum}$? (separados por coma)`, answer: ans.set([-a!, -b!]) },
      ),
    );
    hint = r`Empieza sacando factor común $x$; lo que queda es un trinomio que sabes factorizar.`;
  } else if (kind === 'diferencia') {
    const k = rng.int(1, level === 1 ? 4 : 6);
    roots = [0, k, -k];
    factors = [F(1, 0), F(1, -k), F(1, k)];
    steps.push(
      step(r`Saca el factor común $x$.`, r`${Poly.fromRoots(roots, 1).toLatex('x')} = x\left(x^{2} - ${k * k}\right)`),
      step(
        r`Lo de adentro es una diferencia de cuadrados: $x^2 - ${k * k} = (x - ${k})(x + ${k})$.`,
        r`x\left(x^{2} - ${k * k}\right) = ${productTex(factors)}`,
        { prompt: r`¿Cuál es el número $b$ tal que $b^2 = ${k * k}$ ($b > 0$)?`, answer: ans.num(k) },
      ),
    );
    hint = r`Saca factor común $x$ y revisa si lo que queda es una diferencia de cuadrados.`;
  } else if (kind === 'agrupacion') {
    const p = rng.int(1, 4);
    let a = rng.intNZ(-5, 5);
    while (Math.abs(a) === p) a = rng.intNZ(-5, 5);
    roots = [-a, p, -p];
    factors = [F(1, a), F(1, -p), F(1, p)];
    const poly = Poly.fromRoots(roots, 1);
    steps.push(
      step(
        r`Cuatro términos: agrupa de dos en dos y saca factor común en cada grupo.`,
        r`${poly.toLatex('x')} = x^{2}(${fmt.linear(1, a)}) ${fmt.signed(-p * p)}(${fmt.linear(1, a)})`,
        { prompt: r`¿Cuál es el factor que se repite en los dos grupos? (una expresión)`, answer: ans.expr(Poly.fromRoots([-a], 1).toExpr('x')) },
      ),
      step(
        r`Saca el factor repetido $(${fmt.linear(1, a)})$ y factoriza la diferencia de cuadrados que queda.`,
        r`(${fmt.linear(1, a)})(x^{2} - ${p * p}) = ${productTex(factors)}`,
      ),
    );
    hint = r`Agrupa los dos primeros términos y los dos últimos: en cada grupo hay un factor común y aparece el mismo binomio.`;
  } else if (kind === 'bicuadrada') {
    const [m, n] = rng.distinctInts(2, 1, 4);
    roots = [m!, -m!, n!, -n!];
    factors = [F(1, -m!), F(1, m!), F(1, -n!), F(1, n!)];
    const poly = Poly.fromRoots(roots, 1);
    steps.push(
      step(
        r`Solo hay potencias de $x^4$, $x^2$ y un número: factoriza como un trinomio en $x^2$ (piensa en $u = x^2$).`,
        r`${poly.toLatex('x')} = (x^{2} - ${m! * m!})(x^{2} - ${n! * n!})`,
        { prompt: r`¿Qué dos números multiplicados dan $${m! * m! * n! * n!}$ y sumados dan $${-(m! * m! + n! * n!)}$? (separados por coma)`, answer: ans.set([-m! * m!, -n! * n!]) },
      ),
      step(
        r`Cada factor es una diferencia de cuadrados.`,
        r`(x^{2} - ${m! * m!})(x^{2} - ${n! * n!}) = ${productTex(factors)}`,
      ),
    );
    hint = r`Trata $x^2$ como una sola cantidad: factoriza el trinomio y luego cada factor como diferencia de cuadrados.`;
  } else {
    const k = rng.int(1, 5);
    roots = [0, 0, k, -k];
    factors = [F(1, 0, 2), F(1, -k), F(1, k)];
    steps.push(
      step(r`Saca el factor común $x^2$ (la menor potencia de $x$ que aparece).`, r`${Poly.fromRoots(roots, 1).toLatex('x')} = x^{2}\left(x^{2} - ${k * k}\right)`),
      step(
        r`Factoriza la diferencia de cuadrados. Fíjate en que $x^2$ es un factor repetido (exponente par).`,
        r`x^{2}\left(x^{2} - ${k * k}\right) = ${productTex(factors)}`,
        { prompt: r`¿Cuál es el número $b$ tal que $b^2 = ${k * k}$ ($b > 0$)?`, answer: ans.num(k) },
      ),
    );
    hint = r`Saca factor común la menor potencia de $x$; recuerda que un factor con exponente par no cambia el signo.`;
  }

  const poly = Poly.fromRoots(roots, 1);
  const ch = signChart(factors, [], rel);
  const expr = productTex(factors);

  return {
    variant: 'polinomial',
    statement: r`Resuelve la desigualdad $${ineq(poly.toLatex('x'), rel, '0')}$ y escribe la solución en notación de intervalos.`,
    answer: ans.interval(setEx(ch.solution)),
    seconds: level === 1 ? 120 : level === 2 ? 150 : 200,
    hints: [
      hint,
      r`Con el polinomio factorizado, los puntos críticos son las raíces de cada factor; la tabla de signos hace el resto.`,
    ],
    solution: [...steps, ...signSteps(ch, factors, [], rel, expr)],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'desigualdades/cuadraticas',

  lesson: {
    intro: r`Una desigualdad polinomial compara un polinomio con $0$, por ejemplo $x^2 - x - 6 > 0$. Un polinomio solo puede cambiar de signo en sus **raíces**, así que basta factorizar, marcar esas raíces (los **puntos críticos**) y revisar el signo en cada intervalo que dejan. Esa revisión se organiza en una **tabla de signos**.`,

    visual: {
      text: r`La gráfica de $y = x^2 - x - 6 = (x + 2)(x - 3)$ cruza el eje en los \naranja{puntos críticos} $-2$ y $3$. Donde la curva está **encima** del eje, el polinomio es positivo (\azul{zona azul}); donde está **debajo**, es negativo (\rojo{zona roja}).

$$x^2 - x - 6 > 0 \;\Longleftrightarrow\; (x + 2)(x - 3) > 0 \;\Longleftrightarrow\; \azul{x < -2 \ \text{ o } \ x > 3}$$

La tabla de signos hace lo mismo sin dibujar la parábola: en cada intervalo se multiplican los signos de los factores. La tercera figura muestra la solución, con círculos vacíos porque la desigualdad es estricta.`,
      figures: [
        {
          figure: graph({
            x: [-5, 6],
            y: [-8, 12],
            fns: [{ expr: 'x^2 - x - 6', color: 'morado' }],
            areas: [
              { expr: 'x^2 - x - 6', from: -5, to: -2, color: 'azul' },
              { expr: 'x^2 - x - 6', from: 3, to: 6, color: 'azul' },
              { expr: 'x^2 - x - 6', from: -2, to: 3, color: 'rojo' },
            ],
            points: [
              { x: -2, y: 0, open: true, color: 'naranja', label: r`-2` },
              { x: 3, y: 0, open: true, color: 'naranja', label: r`3` },
            ],
            alt: `Parábola que abre hacia arriba y cruza el eje horizontal en menos dos y en tres. Las partes de la curva a la izquierda de menos dos y a la derecha de tres están encima del eje y se sombrean en azul; la parte entre menos dos y tres está debajo del eje y se sombrea en rojo.`,
          }),
          caption: r`Encima del eje (\azul{azul}): $x < -2$ o $x > 3$. Debajo (\rojo{rojo}): $-2 < x < 3$. Los puntos críticos son los \naranja{cruces con el eje}.`,
        },
        {
          figure: signChart([F(1, 2), F(1, -3)], [], 'gt').table,
          caption: r`Tabla de signos de $(x + 2)(x - 3)$: dos signos iguales dan $+$, dos signos distintos dan $-$.`,
        },
        {
          figure: setLine(signChart([F(1, 2), F(1, -3)], [], 'gt').solution, { color: 'azul' }),
          caption: r`Solución de $(x + 2)(x - 3) > 0$: $(-\infty, -2) \cup (3, \infty)$.`,
        },
      ],
    },

    auditory: {
      script:
        'Para resolver una desigualdad con un polinomio, piensa en un semáforo que solo puede cambiar de color en ciertos puntos. Esos puntos son las raíces, donde el polinomio vale cero. ' +
        'Primero, pasa todo a un lado hasta dejar cero del otro. Después factoriza. Cada factor te da un punto crítico: el número que lo vuelve cero. ' +
        'Esos puntos dividen la recta en tramos. En cada tramo, el polinomio tiene siempre el mismo signo, así que basta probar un solo número de cada tramo. ' +
        'Para saber el signo del producto, mira el signo de cada factor: si hay un número par de negativos, el resultado es positivo; si hay un número impar, es negativo. ' +
        'Al final, escoge los tramos que piden la desigualdad. Si dice mayor que cero, los positivos. Si dice menor que cero, los negativos. Si además incluye la igualdad, agrega los puntos críticos con corchete. ' +
        'Cuidado: nunca dividas entre equis, porque podrías perder soluciones.',
      mnemonic: 'Factoriza, marca los ceros, prueba un punto por tramo y elige los signos que piden.',
      selfTalk: 'Explica en voz alta por qué basta probar un solo número en cada tramo entre dos puntos críticos.',
    },

    reading: {
      text: r`**Definición.** Una desigualdad polinomial es de la forma $P(x) < 0$, $P(x) \le 0$, $P(x) > 0$ o $P(x) \ge 0$, donde $P$ es un polinomio. Si $P$ es de grado $2$, se llama desigualdad cuadrática.

**Idea clave.** Un polinomio solo puede cambiar de signo en sus raíces reales. Entre dos raíces consecutivas (y antes de la primera o después de la última) su signo es constante.

**Procedimiento.**

1. Pasa todos los términos a un lado para dejar $0$ en el otro. Si el coeficiente de $x^2$ (o el líder) es negativo, multiplica por $-1$ e **invierte el sentido**.
2. Factoriza $P(x)$ por completo.
3. Halla los **puntos críticos**: las raíces de cada factor.
4. Dibuja la tabla de signos: con un punto de prueba por intervalo, anota el signo de cada factor y multiplícalos.
5. Elige los intervalos que cumplen el símbolo ($>$: positivos; $<$: negativos). Si el símbolo es $\le$ o $\ge$, incluye también los puntos críticos (corchetes).

**Notas.**

- Un factor con exponente **par**, como $(x - a)^2$, no cambia de signo al pasar por $a$; pero $a$ sigue siendo una raíz (el polinomio vale $0$ ahí).
- No dividas entre una expresión con $x$ para «simplificar»: no sabes su signo y pierdes la raíz que anula esa expresión.
- Si $P$ no tiene raíces reales, su signo es el mismo en toda la recta: la solución es todo $\R$ o ningún número.`,
      terms: [
        { term: 'Punto crítico', def: r`Número donde un factor vale cero; es el único lugar donde el signo puede cambiar.` },
        { term: 'Tabla de signos', def: r`Tabla con un renglón por factor y una columna por intervalo, que da el signo del producto en cada intervalo.` },
        { term: 'Punto de prueba', def: r`Número cualquiera de un intervalo que se evalúa para conocer el signo en todo el intervalo.` },
      ],
    },

    kinesthetic: {
      activity: r`Resuelve $x^2 - x - 6 > 0$ de dos formas. **A mano:** factoriza, marca $-2$ y $3$ en una recta, elige un punto de prueba por tramo (por ejemplo $-3$, $0$ y $4$) y escribe el signo de cada factor. **Con la exploración:** la parábola es $y = (x - p)(x - q)$; la solución de $(x - p)(x - q) < 0$ es la parte que queda **debajo** del eje. Mueve $p$ y $q$ y predice antes de cada movimiento: ¿entre qué números queda la parte negativa? ¿Qué pasa cuando $p = q$ (raíz doble)? ¿La parábola llega a quedar debajo del eje?`,
      explore: {
        params: [
          { name: 'p', label: 'p', min: -5, max: 5, step: 1, value: -2 },
          { name: 'q', label: 'q', min: -5, max: 5, step: 1, value: 3 },
        ],
        graph: graph({
          x: [-8, 8],
          y: [-10, 12],
          fns: [{ expr: '(x-p)*(x-q)', color: 'morado' }],
          points: [
            { x: 'p', y: 0, color: 'naranja', label: r`p` },
            { x: 'q', y: 0, color: 'naranja', label: r`q` },
          ],
          alt: `Parábola que abre hacia arriba y corta el eje horizontal en los puntos p y q, marcados en naranja. Si p y q coinciden, la parábola solo toca el eje.`,
        }),
        readouts: [
          { label: r`Valor en el punto medio de $p$ y $q$`, expr: '-((p-q)/2)^2', decimals: 2 },
          { label: r`Ancho del tramo negativo $|p - q|$`, expr: 'abs(p-q)', decimals: 0 },
        ],
        prompt: r`La parte de la parábola **debajo** del eje es donde $(x - p)(x - q) < 0$: queda entre las raíces \naranja{$p$ y $q$}. ¿Qué valor toma el polinomio en el punto medio cuando $p = q$?`,
      },
    },

    formulas: [
      r`(x - a)(x - b) > 0 \iff x < \min(a, b) \ \text{ o } \ x > \max(a, b)`,
      r`(x - a)(x - b) < 0 \iff \min(a, b) < x < \max(a, b)`,
      r`a^2 - b^2 = (a - b)(a + b)`,
    ],

    mistakes: [
      {
        wrong: r`$x^2 > 3x \;\Rightarrow\; x > 3$`,
        right: r`$x^2 - 3x > 0 \;\Rightarrow\; x(x - 3) > 0 \;\Rightarrow\; (-\infty, 0) \cup (3, \infty)$`,
        why: r`Dividir entre $x$ solo es válido si $x > 0$ (si $x < 0$ el sentido cambia, y si $x = 0$ no se puede). Pasa todo a un lado, factoriza y usa la tabla de signos.`,
      },
      {
        wrong: r`$(x - 2)(x + 3) > 0 \;\Rightarrow\; x > 2 \ \text{y} \ x > -3$, es decir $(2, \infty)$`,
        right: r`$(-\infty, -3) \cup (2, \infty)$`,
        why: r`Un producto es positivo cuando los dos factores son positivos **o** cuando los dos son negativos. Se olvidó el segundo caso. La tabla de signos considera todos los intervalos.`,
      },
      {
        wrong: r`$(x - 1)^2 (x - 4) < 0 \;\Rightarrow\; (1, 4)$`,
        right: r`$(-\infty, 1) \cup (1, 4)$`,
        why: r`El factor $(x - 1)^2$ nunca es negativo y no cambia el signo en $x = 1$. A la izquierda de $1$ el producto también es negativo. En $x = 1$ vale $0$, así que ese punto solo se excluye porque la desigualdad es estricta.`,
      },
    ],

    realWorld: r`Si una pelota sube y baja según $h(t) = -5t^2 + 20t$, saber cuándo $h(t) > 15$ es resolver una desigualdad cuadrática. También aparecen al decidir en qué rangos de producción una ganancia es positiva.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const pool: Variant[] =
      level === 1
        ? ['factorizada', 'estandar', 'estandar', 'reordenar', 'polinomial']
        : ['factorizada', 'estandar', 'estandar', 'reordenar', 'reordenar', 'polinomial', 'polinomial'];
    const v = (variant as Variant | undefined) ?? rng.pick(pool);
    switch (v) {
      case 'estandar':
        return estandar(rng, level);
      case 'reordenar':
        return reordenar(rng, level);
      case 'polinomial':
        return polinomial(rng, level);
      default:
        return factorizada(rng, level);
    }
  },
});
