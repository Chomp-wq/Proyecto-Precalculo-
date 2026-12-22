/**
 * Continuidad en intervalos: dónde es continua una función (racionales, radicales,
 * logaritmos, por partes y a partir de la gráfica).
 */
import { defineTopic, r, ans, step, fmt, graph, numberline, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  casesTex, evalChain, exclUnion, exclUnionTex, factorTex, limTex, px, randPoly, through,
} from './_continuidad';

const VARIANTS = ['racional', 'radical-log', 'por-partes', 'desde-grafica'] as const;
type Variant = (typeof VARIANTS)[number];

const INSTR = r`Escribe la respuesta en notación de intervalos.`;

/* -------------------------------------------------------------------------- */
/*  Variante 1: funciones racionales                                           */
/* -------------------------------------------------------------------------- */

function racional(rng: Rng, level: Level): Problem {
  let numP = Poly.of(1, 0);
  let denP = Poly.of(1, 0);
  let roots: Frac[] = [];
  let denFactored = '';
  let noReal = false;
  for (let i = 0; i < 200; i++) {
    noReal = false;
    if (level === 1) {
      const a = rng.intNZ(-6, 6);
      roots = [Frac.of(a)];
      denP = Poly.of(1, -a);
      denFactored = '';
      numP = Poly.of(rng.pick([1, 2, 3, -1]), rng.intNZ(-6, 6));
    } else if (level === 2) {
      const [a, b] = rng.distinctInts(2, -6, 6);
      roots = [Frac.of(a), Frac.of(b)];
      denP = Poly.fromRoots([a, b]);
      denFactored = `${factorTex(a)}${factorTex(b)}`;
      numP = rng.bool(0.3) ? Poly.constant(rng.intNZ(-5, 5)) : Poly.of(rng.pick([1, 2, -1]), rng.int(-6, 6));
    } else {
      const kind = rng.pick(['racional', 'racional', 'diferencia', 'sin-raices'] as const);
      if (kind === 'sin-raices') {
        noReal = true;
        roots = [];
        denP = Poly.of(1, 0, rng.int(2, 9));
        denFactored = '';
      } else if (kind === 'diferencia') {
        const c = rng.int(2, 7);
        roots = [Frac.of(-c), Frac.of(c)];
        const lead = rng.pick([1, 2, 3]);
        denP = Poly.of(lead, 0, -lead * c * c);
        denFactored = '';
      } else {
        // (x − a)(d x − n): una raíz racional no entera.
        const a = rng.intNZ(-5, 5);
        const d = rng.pick([2, 3]);
        const n = rng.pick([1, -1, 3, -3, 5, -5].filter((v) => v % d !== 0));
        roots = [Frac.of(a), Frac.of(n, d)];
        denP = Poly.of(1, -a).mul(Poly.of(d, -n));
        denFactored = `${factorTex(a)}(${fmt.linear(d, -n, 'x')})`;
      }
      numP = rng.bool(0.5) ? Poly.of(rng.pick([1, 2, -1]), rng.int(-6, 6)) : Poly.of(rng.pick([1, -1]), rng.int(-3, 3), rng.int(-6, 6));
    }
    // El numerador no debe anularse en una raíz del denominador (evita huecos que confundan).
    if (roots.some((x) => numP.eval(x).isZero())) continue;
    if (numP.isZero()) continue;
    break;
  }
  const points = roots;
  const answer = exclUnion(points);
  const answerTex = exclUnionTex(points);
  const equation = denFactored
    ? r`${denP.toLatex('x')} = 0 \quad\Longrightarrow\quad ${denFactored} = 0`
    : r`${denP.toLatex('x')} = 0`;
  const rootsMath = roots.map((x) => fmt.num(x)).join(r`,\;`);

  const solution = noReal
    ? [
        step(r`Una función racional es continua en todos los puntos donde está definida, o sea, donde el denominador no vale $0$. Busca cuándo se anula el denominador.`, r`${denP.toLatex('x')} = 0`),
        step(
          r`Como $x^{2} \geq 0$, el denominador cumple $x^{2} + ${denP.coef(0).toNumber()} \geq ${denP.coef(0).toNumber()} > 0$ para todo $x$: nunca se anula, así que no hay puntos que excluir.`,
          r`\text{no hay soluciones reales}`,
          { prompt: r`¿Cuántos valores de $x$ anulan el denominador?`, answer: ans.num(0) },
        ),
        step(r`La función está definida y es continua en todos los números reales.`, answerTex),
      ]
    : [
        step(r`Una función racional es continua en todos los puntos donde está definida, o sea, donde el denominador no vale $0$. Hay que excluir los $x$ que lo anulan.`),
        step(
          level === 1 ? r`Resuelve $${denP.toLatex('x')} = 0$.` : r`Iguala el denominador a cero y resuelve${denFactored ? ' (factoriza)' : ''}.`,
          roots.length === 1 ? r`${denP.toLatex('x')} = 0 \quad\Longrightarrow\quad x = ${rootsMath}` : r`${equation} \quad\Longrightarrow\quad x = ${rootsMath}`,
          { prompt: r`¿Qué valor${roots.length > 1 ? 'es' : ''} de $x$ anula${roots.length > 1 ? 'n' : ''} el denominador?`, answer: ans.set(roots.map((x) => x.toExpr()), { label: 'x' }) },
        ),
        step(
          r`La función es continua en todos los reales menos en ${roots.length > 1 ? 'esos valores' : 'ese valor'}. Escribe los intervalos que quedan.`,
          answerTex,
        ),
      ];

  return {
    variant: 'racional',
    statement: r`¿En qué intervalos es continua la función $f(x) = \dfrac{${numP.toLatex('x')}}{${denP.toLatex('x')}}$? ${INSTR}`,
    answer: ans.interval(answer),
    seconds: level === 1 ? 50 : level === 2 ? 80 : 110,
    hints: [
      r`Un cociente de polinomios es continuo donde está definido. ¿En qué valores de $x$ se anula el denominador?`,
      noReal
        ? r`Piensa en el signo de $x^{2}$: ¿puede el denominador valer $0$ para algún número real?`
        : r`Excluye esos valores y escribe lo que queda como unión de intervalos abiertos.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: radicales, logaritmos y combinaciones                          */
/* -------------------------------------------------------------------------- */

type RadKind = 'sqrt-lineal' | 'log-lineal' | 'sqrt-cuad' | 'log-cuad' | 'cociente-raiz' | 'inversa-raiz';

function radicalLog(rng: Rng, level: Level): Problem {
  const kinds: RadKind[] =
    level === 1
      ? ['sqrt-lineal', 'log-lineal']
      : level === 2
        ? ['sqrt-lineal', 'log-lineal', 'sqrt-cuad']
        : ['sqrt-cuad', 'log-cuad', 'cociente-raiz', 'inversa-raiz', 'log-lineal'];
  const kind = rng.pick(kinds);
  const NOTE = r`En un extremo cerrado basta la continuidad por un solo lado. ${INSTR}`;

  if (kind === 'sqrt-lineal' || kind === 'log-lineal') {
    const root = rng.intNZ(-6, 6);
    const m = level === 1 ? rng.pick([1, -1]) : rng.pick([1, -1, 2, -2, 3]);
    const inner = Poly.of(m, -m * root);
    const sqrt = kind === 'sqrt-lineal';
    const body = sqrt ? r`\sqrt{${inner.toLatex('x')}}` : r`\ln(${inner.toLatex('x')})`;
    const closed = sqrt;
    const dom = m > 0 ? ('right' as const) : ('left' as const);
    const answerStr = dom === 'right' ? (closed ? `[${root}, inf)` : `(${root}, inf)`) : closed ? `(-inf, ${root}]` : `(-inf, ${root})`;
    const answerTex = dom === 'right' ? fmt.interval(root, 'inf', closed, false) : fmt.interval('-inf', root, false, closed);
    const rel = m > 0 ? (closed ? r`\geq` : r`>`) : closed ? r`\leq` : r`<`;
    return {
      variant: 'radical-log',
      statement: r`¿En qué intervalos es continua $f(x) = ${body}$? ${NOTE}`,
      answer: ans.interval(answerStr),
      seconds: 60,
      hints: [
        sqrt
          ? r`La raíz cuadrada solo está definida (y es continua) cuando el radicando es mayor o igual que $0$.`
          : r`El logaritmo solo está definido (y es continuo) cuando su argumento es estrictamente positivo.`,
        r`Resuelve la desigualdad ${sqrt ? `$${inner.toLatex('x')} \\geq 0$` : `$${inner.toLatex('x')} > 0$`}.${m < 0 ? ' Al dividir entre un número negativo la desigualdad se invierte.' : ''}`,
      ],
      solution: [
        step(
          sqrt
            ? r`$\sqrt{\ \ }$ es continua en $[0, \infty)$ y el radicando es un polinomio (continuo en todo $\R$): $f$ es continua donde el radicando es $\geq 0$.`
            : r`$\ln$ es continua en $(0, \infty)$ y el argumento es un polinomio (continuo en todo $\R$): $f$ es continua donde el argumento es $> 0$.`,
          r`${inner.toLatex('x')} ${sqrt ? r`\geq` : '>'} 0`,
        ),
        step(
          r`Despeja $x$${m < 0 ? ' (al dividir entre un número negativo, la desigualdad cambia de sentido)' : ''}. Primero, ¿en qué valor se anula la expresión?`,
          r`x ${rel} ${root}`,
          { prompt: r`¿En qué valor de $x$ se anula ${sqrt ? 'el radicando' : 'el argumento'}?`, answer: ans.num(root) },
        ),
        step(
          closed
            ? r`En $x = ${root}$ el radicando vale $0$ y la raíz sí está definida, así que ese extremo se incluye (continuidad por un lado).`
            : r`En $x = ${root}$ el argumento vale $0$ y el logaritmo no está definido, así que ese extremo no se incluye.`,
          answerTex,
        ),
      ],
    };
  }

  if (kind === 'sqrt-cuad' || kind === 'log-cuad') {
    const c = rng.int(2, 7);
    const sqrt = kind === 'sqrt-cuad';
    const outside = rng.bool(); // x² − c² (fuera de las raíces) o c² − x² (entre ellas)
    const inner = outside ? Poly.of(1, 0, -c * c) : Poly.of(-1, 0, c * c);
    const body = sqrt ? r`\sqrt{${inner.toLatex('x')}}` : r`\ln(${inner.toLatex('x')})`;
    const answerStr = outside
      ? sqrt
        ? `(-inf, ${-c}] U [${c}, inf)`
        : `(-inf, ${-c}) U (${c}, inf)`
      : sqrt
        ? `[${-c}, ${c}]`
        : `(${-c}, ${c})`;
    const answerTex = outside
      ? sqrt
        ? fmt.union(fmt.interval('-inf', -c, false, true), fmt.interval(c, 'inf', true, false))
        : fmt.union(fmt.interval('-inf', -c), fmt.interval(c, 'inf'))
      : fmt.interval(-c, c, sqrt, sqrt);
    const rel = sqrt ? r`\geq` : '>';
    return {
      variant: 'radical-log',
      statement: r`¿En qué intervalos es continua $f(x) = ${body}$? ${NOTE}`,
      answer: ans.interval(answerStr),
      seconds: 90,
      hints: [
        sqrt ? r`El radicando debe ser mayor o igual que $0$.` : r`El argumento del logaritmo debe ser estrictamente positivo.`,
        r`Halla primero dónde se anula la expresión de adentro y estudia su signo a cada lado (o recuerda la forma de la parábola).`,
      ],
      solution: [
        step(
          sqrt
            ? r`$f$ es continua donde el radicando es $\geq 0$.`
            : r`$f$ es continua donde el argumento del logaritmo es $> 0$.`,
          r`${inner.toLatex('x')} ${rel} 0`,
        ),
        step(
          r`Halla dónde se anula la expresión de adentro.`,
          r`${inner.toLatex('x')} = 0 \quad\Longrightarrow\quad x = \pm ${c}`,
          { prompt: r`¿Para qué valores de $x$ se anula la expresión de adentro?`, answer: ans.set([-c, c], { label: 'x' }) },
        ),
        step(
          outside
            ? r`La parábola abre hacia arriba, así que es positiva fuera de las raíces. ${sqrt ? 'Se incluyen los extremos (el radicando puede valer $0$).' : 'Los extremos no se incluyen (el logaritmo de $0$ no existe).'}`
            : r`La parábola abre hacia abajo, así que es positiva entre las raíces. ${sqrt ? 'Se incluyen los extremos (el radicando puede valer $0$).' : 'Los extremos no se incluyen (el logaritmo de $0$ no existe).'}`,
          answerTex,
        ),
      ],
    };
  }

  if (kind === 'cociente-raiz') {
    const k = rng.int(-4, 4);
    const lo = -k; // x + k ≥ 0 ⇔ x ≥ −k
    const m = lo + rng.int(1, 4);
    const body = r`\dfrac{\sqrt{${Poly.of(1, k).toLatex('x')}}}{${Poly.of(1, -m).toLatex('x')}}`;
    return {
      variant: 'radical-log',
      statement: r`¿En qué intervalos es continua $f(x) = ${body}$? ${NOTE}`,
      answer: ans.interval(`[${lo}, ${m}) U (${m}, inf)`),
      seconds: 120,
      hints: [
        r`Hay dos condiciones: el radicando no puede ser negativo y el denominador no puede ser $0$.`,
        r`Combina ambas: toma el intervalo que da la raíz y quítale el valor que anula el denominador.`,
      ],
      solution: [
        step(
          r`Hay dos restricciones. Raíz: el radicando debe ser $\geq 0$. Cociente: el denominador debe ser distinto de $0$.`,
          r`${Poly.of(1, k).toLatex('x')} \geq 0 \qquad\text{y}\qquad ${Poly.of(1, -m).toLatex('x')} \neq 0`,
        ),
        step(
          r`La primera da $x \geq ${lo}$. La segunda excluye un valor.`,
          r`x \geq ${lo} \qquad\text{y}\qquad x \neq ${m}`,
          { prompt: r`¿Qué valor de $x$ anula el denominador?`, answer: ans.num(m) },
        ),
        step(
          r`Como $${m} > ${lo}$, el valor excluido está dentro del intervalo $[${lo}, \infty)$ y lo parte en dos.`,
          fmt.union(fmt.interval(lo, m, true, false), fmt.interval(m, 'inf')),
        ),
      ],
    };
  }

  // inversa-raiz: 1 / √(m x + n)
  const root = rng.intNZ(-6, 6);
  const m = rng.pick([1, -1, 2, -2]);
  const inner = Poly.of(m, -m * root);
  const answerStr = m > 0 ? `(${root}, inf)` : `(-inf, ${root})`;
  const answerTex = m > 0 ? fmt.interval(root, 'inf') : fmt.interval('-inf', root);
  return {
    variant: 'radical-log',
    statement: r`¿En qué intervalos es continua $f(x) = \dfrac{1}{\sqrt{${inner.toLatex('x')}}}$? ${NOTE}`,
    answer: ans.interval(answerStr),
    seconds: 90,
    hints: [
      r`Dos condiciones: el radicando debe ser $\geq 0$ y la raíz no puede estar en el denominador valiendo $0$.`,
      r`Juntas, el radicando debe ser estrictamente positivo.`,
    ],
    solution: [
      step(
        r`La raíz exige radicando $\geq 0$, y como la raíz está en el denominador, no puede valer $0$. Juntas: el radicando debe ser **estrictamente** positivo.`,
        r`${inner.toLatex('x')} > 0`,
      ),
      step(
        r`Resuelve la desigualdad${m < 0 ? ' (al dividir entre un número negativo, cambia de sentido)' : ''}.`,
        r`x ${m > 0 ? '>' : '<'} ${root}`,
        { prompt: r`¿En qué valor de $x$ se anula el radicando?`, answer: ans.num(root) },
      ),
      step(r`El extremo no se incluye: ahí el denominador valdría $0$.`, answerTex),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: funciones por partes                                           */
/* -------------------------------------------------------------------------- */

type JKind = 'continuo' | 'indefinido' | 'aislado';

function porPartes(rng: Rng, level: Level): Problem {
  const nJ = level === 3 ? 2 : 1;
  const pts: number[] = nJ === 1 ? [rng.int(level === 1 ? 1 : -4, 4)] : [];
  if (nJ === 2) {
    const a = rng.int(-4, 1);
    pts.push(a, a + rng.int(2, 4));
  }
  const degs: (1 | 2)[] = level === 1 ? [1, 1] : [1, 2];
  let kinds: JKind[] = [];
  let polys: Poly[] = [];
  for (let attempt = 0; attempt < 200; attempt++) {
    kinds = pts.map(() => rng.pick(level === 1 ? (['continuo', 'indefinido', 'aislado'] as const) : (['continuo', 'continuo', 'indefinido', 'aislado'] as const)));
    if (nJ === 2 && kinds.every((k) => k === 'continuo') && rng.bool(0.7)) continue;
    polys = [randPoly(rng, rng.pick(degs))];
    let ok = true;
    for (let j = 0; j < pts.length; j++) {
      const t = pts[j];
      const V = polys[j].eval(t).toNumber();
      if (Math.abs(V) > 15) {
        ok = false;
        break;
      }
      let target = V;
      if (kinds[j] === 'indefinido') target = rng.bool(0.3) ? V : V + rng.intNZ(-5, 5);
      if (kinds[j] === 'aislado') target = rng.bool(0.4) ? V : V + rng.intNZ(-5, 5);
      polys.push(through(randPoly(rng, rng.pick(degs)), t, target));
    }
    if (ok) break;
  }
  // Valores aislados distintos de ambos límites laterales.
  const isolated: Record<number, number> = {};
  pts.forEach((t, j) => {
    if (kinds[j] !== 'aislado') return;
    const G = polys[j].eval(t).toNumber();
    const H = polys[j + 1].eval(t).toNumber();
    let c = G + rng.intNZ(-4, 4);
    for (let i = 0; i < 20 && (c === G || c === H); i++) c = G + rng.intNZ(-5, 5);
    if (c === G || c === H) c = Math.max(G, H) + 1;
    isolated[t] = c;
  });

  // Filas de la función por partes.
  const rows: [string, string][] = [];
  polys.forEach((p, i) => {
    const lo = i === 0 ? null : pts[i - 1];
    const hi = i === pts.length ? null : pts[i];
    const hiClosed = i < pts.length && kinds[i] === 'continuo';
    let cond: string;
    if (lo === null) cond = `x ${hiClosed ? '\\leq' : '<'} ${hi}`;
    else if (hi === null) cond = `x > ${lo}`;
    else cond = `${lo} < x ${hiClosed ? '\\leq' : '<'} ${hi}`;
    rows.push([p.toLatex('x'), cond]);
    if (hi !== null && kinds[i] === 'aislado') rows.push([`${isolated[hi]}`, `x = ${hi}`]);
  });
  // Condición de `x = t` bien presentada.
  const f = r`f(x) = ${casesTex(rows)}`;
  const bad = pts.filter((_, j) => kinds[j] !== 'continuo');
  const answerStr = exclUnion(bad);
  const answerTex = exclUnionTex(bad);

  const steps = [
    step(
      r`Cada trozo es un polinomio, y los polinomios son continuos en todo $\R$. Por eso $f$ es continua en el interior de cada trozo; el único lugar donde puede fallar es donde cambia la fórmula: ${pts.length > 1 ? 'en $x = ' + pts.join('$ y en $x = ') + '$' : `en $x = ${pts[0]}$`}.`,
    ),
    ...pts.map((t, j) => {
      const G = polys[j].eval(t);
      const H = polys[j + 1].eval(t);
      const Gs = G.toNumber();
      const Hs = H.toNumber();
      const math = r`${limTex(t, 'f(x)', '-')} = ${evalChain(polys[j], t)}, \qquad ${limTex(t, 'f(x)', '+')} = ${evalChain(polys[j + 1], t)}`;
      let text: string;
      if (kinds[j] === 'continuo') {
        text = r`**En $x = ${t}$.** Los dos límites laterales son iguales a $${Gs}$ y la fila $x \leq ${t}$ da $f(${t}) = ${Gs}$: se cumplen las tres condiciones, $f$ es continua ahí.`;
      } else if (kinds[j] === 'indefinido') {
        text = r`**En $x = ${t}$.** Ninguna fila incluye $x = ${t}$, así que $f(${t})$ no está definida: $f$ no es continua en $x = ${t}$ (${Gs === Hs ? 'los límites laterales coinciden, pero eso no basta' : 'y además los límites laterales son distintos'}).`;
      } else {
        text = r`**En $x = ${t}$.** $f(${t}) = ${isolated[t]}$, pero ${Gs === Hs ? `el límite vale $${Gs}$` : `los límites laterales son $${Gs}$ y $${Hs}$ (distintos)`}; no hay un límite igual a $f(${t})$: $f$ no es continua en $x = ${t}$.`;
      }
      return step(text, math, { prompt: r`¿Cuánto vale el límite por la izquierda en $x = ${t}$?`, answer: ans.num(Gs) });
    }),
    step(
      bad.length === 0
        ? r`En ningún punto de unión falla la continuidad: $f$ es continua en todos los reales.`
        : r`$f$ es continua en todos los reales excepto en ${bad.length > 1 ? 'los puntos' : 'el punto'} donde falla: ${bad.map((b) => `$x = ${b}$`).join(' y ')}.`,
      answerTex,
    ),
  ];

  return {
    variant: 'por-partes',
    statement: r`Sea $$${f}$$ ¿En qué intervalos es continua $f$? ${INSTR}`,
    answer: ans.interval(answerStr),
    seconds: level === 3 ? 210 : level === 2 ? 130 : 100,
    hints: [
      r`Cada trozo, por ser polinomio, es continuo en su intervalo. Solo hay que revisar los puntos donde cambia la fórmula (${pts.join(', ')}).`,
      r`En cada punto de unión comprueba las tres condiciones: ¿existe $f(t)$?, ¿coinciden los límites laterales?, ¿coincide el límite con $f(t)$?`,
    ],
    solution: steps,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: leer los intervalos en una gráfica                             */
/* -------------------------------------------------------------------------- */

function desdeGrafica(rng: Rng, level: Level): Problem {
  const asint = level >= 2 && rng.bool(0.25);
  if (asint) {
    const a = rng.int(-3, 3);
    const k = rng.pick([1, -1, 2, -2]);
    const base = rng.int(-2, 2);
    const squared = rng.bool(0.4);
    const expr = squared ? `${base} + (${k})/(x - ${px(a)})^2` : `${base} + (${k})/(x - ${px(a)})`;
    return {
      variant: 'desde-grafica',
      statement: r`La gráfica muestra una función $f$, que continúa de la misma forma fuera de la figura. ¿En qué intervalos es continua? ${INSTR}`,
      figure: graph({
        x: [-6, 6],
        y: [-6, 6],
        equalAspect: true,
        fns: [{ expr, color: 'azul' }],
        vlines: [{ at: a, color: 'rojo', dashed: true }],
        alt: `Gráfica con dos ramas de una curva azul pegadas a una recta vertical punteada roja: la función no está definida en esa recta, pero es una curva sin saltos a cada lado.`,
      }),
      answer: ans.interval(exclUnion([a])),
      seconds: 50,
      hints: [r`Busca los valores de $x$ donde la gráfica se interrumpe: huecos, saltos o asíntotas.`],
      solution: [
        step(
          r`La curva se rompe en un solo lugar: la recta punteada, una asíntota vertical en $x = ${a}$, donde $f$ no está definida.`,
          r`x = ${a}`,
          { prompt: r`¿En qué valor de $x$ se interrumpe la gráfica?`, answer: ans.num(a) },
        ),
        step(r`A la izquierda y a la derecha de ese valor la curva se puede recorrer sin levantar el lápiz: $f$ es continua en esos dos intervalos.`, exclUnionTex([a])),
      ],
    };
  }

  const nB = level === 1 ? 1 : level === 2 ? rng.pick([1, 2]) : 2;
  const bs: number[] = [];
  if (nB === 1) bs.push(rng.int(-3, 3));
  else {
    const b1 = rng.int(-4, -1);
    bs.push(b1, rng.int(b1 + 3, 4));
  }
  const kinds = bs.map(() => rng.pick(level === 1 ? (['hueco', 'salto'] as const) : (['hueco', 'salto', 'salto'] as const)));
  const left: number[] = [];
  const right: number[] = [];
  const extra: (number | null)[] = [];
  bs.forEach((_, j) => {
    const L = rng.int(-3, 3);
    left.push(L);
    if (kinds[j] === 'hueco') {
      right.push(L);
      const c = L + rng.pick([-3, -2, 2, 3]);
      extra.push(level >= 2 && rng.bool(0.4) && Math.abs(c) <= 4 ? c : null);
    } else {
      let H = L;
      for (let i = 0; i < 20 && Math.abs(H - L) < 2; i++) H = rng.int(-3, 3);
      if (Math.abs(H - L) < 2) H = L > 0 ? L - 2 : L + 2;
      right.push(H);
      extra.push(null);
    }
  });
  const fns = [];
  for (let i = 0; i <= bs.length; i++) {
    const lo = i === 0 ? -6 : bs[i - 1];
    const hi = i === bs.length ? 6 : bs[i];
    const yLo = i === 0 ? rng.int(-3, 3) : right[i - 1];
    const yHi = i === bs.length ? rng.int(-3, 3) : left[i];
    const curv = level === 1 ? 0 : rng.pick([0, 0.1, -0.1]);
    const slope = (yHi - yLo) / (hi - lo);
    const expr = `${yLo} + (${Number(slope.toFixed(6))})*(x - ${px(lo)})${curv === 0 ? '' : ` + (${curv})*(x - ${px(lo)})*(x - ${px(hi)})`}`;
    fns.push({ expr, color: 'azul' as const, domain: [lo, hi] as [number, number] });
  }
  const points: { x: number; y: number; color: 'azul'; open?: boolean }[] = [];
  bs.forEach((b, j) => {
    points.push({ x: b, y: left[j], color: 'azul', open: true });
    if (kinds[j] === 'salto') points.push({ x: b, y: right[j], color: 'azul', open: true });
    const e = extra[j];
    if (e !== null) points.push({ x: b, y: e, color: 'azul' });
  });
  return {
    variant: 'desde-grafica',
    statement: r`La gráfica muestra una función $f$, que continúa de la misma forma fuera de la figura (un círculo hueco indica un punto que **no** pertenece a la gráfica). ¿En qué intervalos es continua? ${INSTR}`,
    figure: graph({
      x: [-6, 6],
      y: [-6, 6],
      equalAspect: true,
      fns,
      points,
      alt: `Gráfica en trozos azules con ${bs.length === 1 ? 'una interrupción' : 'dos interrupciones'}, marcadas con círculos huecos: en esos valores de equis la curva tiene un hueco o un salto.`,
    }),
    answer: ans.interval(exclUnion(bs)),
    seconds: 60,
    hints: [r`Busca los valores de $x$ donde la gráfica se interrumpe (huecos y saltos). Entre dos interrupciones consecutivas puedes recorrer la curva sin levantar el lápiz.`],
    solution: [
      step(
        r`La gráfica se interrumpe en ${bs.length > 1 ? 'dos valores' : 'un valor'} de $x$: ${bs.map((b, j) => `$x = ${b}$ (${kinds[j] === 'hueco' ? 'hueco' : 'salto'})`).join(' y ')}.`,
        `x = ${bs.join(r`,\;`)}`,
        { prompt: r`¿En qué valor${bs.length > 1 ? 'es' : ''} de $x$ se interrumpe la gráfica?`, answer: ans.set(bs, { label: 'x' }) },
      ),
      step(
        r`Fuera de esos ${bs.length > 1 ? 'puntos' : 'punto'} la gráfica es continua. Escribe los intervalos que quedan, sin incluir ${bs.length > 1 ? 'los puntos' : 'el punto'} de interrupción.`,
        exclUnionTex(bs),
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'continuidad/continuidad-intervalos',

  lesson: {
    intro: r`Una función es **continua en un intervalo** si es continua en cada punto de él: puedes recorrer su gráfica por ese intervalo sin levantar el lápiz. Casi todas las funciones que conoces (polinomios, racionales, raíces, exponenciales, logaritmos, senos y cosenos) son continuas en todo su dominio, así que para saber dónde son continuas basta hallar su dominio.`,

    visual: {
      text: r`Mira cómo la gráfica determina los intervalos. En la primera, la curva \azul{azul} de $\frac{1}{x - 2}$ se rompe en la asíntota \rojo{roja} $x = 2$: es continua en dos intervalos separados, \verde{$(-\infty, 2)$} y \verde{$(2, \infty)$}. En la segunda, la raíz cuadrada solo existe a la derecha de $x = -2$: el punto \verde{relleno} indica que el extremo sí se incluye, y la función es continua en $[-2, \infty)$. La recta numérica de abajo resume el primer caso:

$$\verde{(-\infty, 2) \cup (2, \infty)}$$`,
      figures: [
        {
          figure: graph({
            x: [-3, 7],
            y: [-6, 6],
            fns: [{ expr: '1/(x - 2)', color: 'azul' }],
            vlines: [{ at: 2, color: 'rojo', dashed: true, label: r`x = 2` }],
            alt: `Gráfica de uno entre equis menos dos: dos ramas azules a cada lado de una recta vertical punteada roja en equis igual a dos.`,
          }),
          caption: r`$f(x) = \frac{1}{x - 2}$ no está definida en $x = 2$ (\rojo{asíntota}); es continua en cada lado.`,
        },
        {
          figure: numberline({
            range: [-4, 6],
            intervals: [
              { from: '-inf', to: 2, color: 'verde' },
              { from: 2, to: 'inf', color: 'verde' },
            ],
            points: [{ x: 2, open: true, color: 'rojo', label: r`2` }],
            alt: `Recta numérica con dos tramos verdes que cubren todo salvo el dos, marcado con un círculo hueco rojo.`,
          }),
          caption: r`Se excluye solo el \rojo{$2$}: la función es continua en \verde{$(-\infty, 2) \cup (2, \infty)$}.`,
        },
        {
          figure: graph({
            x: [-4, 8],
            y: [-1, 5],
            equalAspect: true,
            fns: [{ expr: 'sqrt(x + 2)', color: 'azul' }],
            points: [{ x: -2, y: 0, color: 'verde', label: r`(-2, 0)` }],
            alt: `Gráfica de la raíz cuadrada de equis más dos: una curva azul que empieza en un punto verde relleno en menos dos coma cero y sube hacia la derecha.`,
          }),
          caption: r`$f(x) = \sqrt{x + 2}$ es continua en \verde{$[-2, \infty)$}: en el extremo $-2$ basta la continuidad por la derecha.`,
        },
      ],
    },

    auditory: {
      script:
        'Una función es continua en un intervalo si puedes recorrer su gráfica por ahí sin levantar el lápiz. Para saber dónde pasa eso, la clave es el dominio. ' +
        'Los polinomios son continuos en todos los números reales. Las funciones racionales, que son un cociente de polinomios, son continuas en todos lados menos donde el denominador vale cero: ahí hay que cortar la recta numérica. ' +
        'La raíz cuadrada pide que lo de adentro sea mayor o igual que cero, y el logaritmo pide que lo de adentro sea estrictamente mayor que cero. ' +
        'Con eso, el procedimiento es siempre el mismo: encuentras los valores prohibidos, los quitas de los números reales y escribes lo que queda como uno o varios intervalos. ' +
        'En una función por partes, cada trozo es continuo por su cuenta; solo hay que revisar los puntos donde cambia la fórmula. ' +
        'En un extremo cerrado, como el cero de la raíz cuadrada, basta con que la función sea continua por un solo lado.',
      mnemonic: 'Dominio primero: quita los valores prohibidos y escribe lo que queda.',
      selfTalk: 'Explica en voz alta cómo hallarías los intervalos de continuidad de una función con una raíz y una fracción, y por qué un extremo puede ser cerrado.',
    },

    reading: {
      text: r`**Definición.** $f$ es continua en un intervalo abierto $(a, b)$ si es continua en cada punto de $(a, b)$. Es continua en $[a, b]$ si además $\displaystyle\lim_{x \to a^+} f(x) = f(a)$ y $\displaystyle\lim_{x \to b^-} f(x) = f(b)$ (continuidad lateral en los extremos).

**Resultados básicos.** Son continuas en todo su dominio:

- los polinomios (dominio $\R$);
- las funciones racionales (dominio: donde el denominador no se anula);
- $\sqrt[n]{x}$, $e^x$, $\ln x$, $\sen x$, $\cos x$ y sus sumas, productos, cocientes y composiciones.

**Procedimiento.**

1. Halla el dominio: excluye los $x$ que anulan un denominador; exige radicando $\geq 0$ en raíces de índice par; exige argumento $> 0$ en logaritmos.
2. Si la función es por partes, revisa además los puntos de unión con las tres condiciones de continuidad.
3. Escribe el conjunto resultante como unión de intervalos.

**Notas.**

- Un extremo cerrado se incluye cuando la función está definida ahí y es continua por ese lado (por ejemplo, $\sqrt{x}$ en $[0, \infty)$).
- Un cero del denominador se excluye aunque el numerador también se anule: ahí la función no está definida.`,
      terms: [
        { term: 'Continua en un intervalo', def: r`Continua en cada punto del intervalo (y lateralmente en los extremos cerrados).` },
        { term: 'Continuidad lateral', def: r`$f$ es continua por la derecha en $a$ si $\lim_{x \to a^+} f(x) = f(a)$; por la izquierda, con $x \to a^-$.` },
      ],
    },

    kinesthetic: {
      activity: r`Tienes la gráfica de $f(x) = \dfrac{1}{(x - a)(x - b)}$ con dos deslizadores, $a$ y $b$. **Antes de mover nada**, predice dónde se cortará la gráfica y en cuántos intervalos será continua. Mueve $a$ y $b$ para comprobar. Luego: 1) acerca $b$ a $a$ hasta que casi se junten: ¿qué pasa con el intervalo de en medio? 2) Escribe a mano los tres intervalos de continuidad para tres posiciones distintas. 3) ¿Qué ecuación tienes que resolver para saber dónde se corta la gráfica, sin mirarla?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -4, max: 0, step: 0.5, value: -2 },
          { name: 'b', label: 'b', min: 1, max: 5, step: 0.5, value: 3 },
        ],
        graph: graph({
          x: [-6, 7],
          y: [-6, 6],
          fns: [{ expr: '1/((x - a)*(x - b))', color: 'azul' }],
          vlines: [
            { at: 'a', color: 'rojo', dashed: true },
            { at: 'b', color: 'rojo', dashed: true },
          ],
          alt: `Gráfica azul de uno entre el producto de equis menos a y equis menos b, con dos rectas verticales punteadas rojas en equis igual a y equis igual a b que se mueven con los deslizadores.`,
        }),
        readouts: [
          { label: r`Primer corte $x = a$`, expr: 'a', decimals: 1 },
          { label: r`Segundo corte $x = b$`, expr: 'b', decimals: 1 },
          { label: r`Longitud del intervalo de en medio`, expr: 'b - a', decimals: 1 },
        ],
        prompt: r`Las rectas \rojo{rojas} marcan los valores donde la función no está definida. Entre y fuera de ellas, la gráfica se recorre sin levantar el lápiz.`,
      },
    },

    formulas: [
      r`\text{Racional: continua donde } \text{denominador} \neq 0`,
      r`\sqrt{g(x)} \text{ continua donde } g(x) \geq 0`,
      r`\ln g(x) \text{ continua donde } g(x) > 0`,
    ],

    mistakes: [
      {
        wrong: r`«$f(x) = \frac{1}{x - 2}$ es continua en todo $\R$ porque es un cociente de polinomios»`,
        right: r`$f$ es continua en $(-\infty, 2) \cup (2, \infty)$.`,
        why: r`Un cociente de polinomios es continuo solo donde el denominador no se anula. En $x = 2$ la función ni siquiera está definida.`,
      },
      {
        wrong: r`«$\sqrt{x - 3}$ es continua en $(3, \infty)$»`,
        right: r`$\sqrt{x - 3}$ es continua en $[3, \infty)$.`,
        why: r`El radicando puede valer $0$: en $x = 3$ la raíz sí está definida, y es continua por la derecha. En un logaritmo, en cambio, el argumento no puede valer $0$ y el extremo no se incluye.`,
      },
      {
        wrong: r`«Una función por partes siempre es discontinua donde cambia la fórmula»`,
        right: r`Solo lo es si falla alguna de las tres condiciones en ese punto.`,
        why: r`Si las fórmulas dan el mismo valor en el punto de unión y ese punto pertenece a alguno de los trozos, la función es continua ahí. Hay que comprobarlo con los límites laterales, no suponerlo.`,
      },
    ],

    realWorld: r`Antes de aplicar un modelo (una fórmula de ingeniería, una curva de costos) hay que saber en qué rango de valores la función es continua: fuera de ese rango las predicciones pueden dar saltos o dejar de existir.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'radical-log':
        return radicalLog(rng, level);
      case 'por-partes':
        return porPartes(rng, level);
      case 'desde-grafica':
        return desdeGrafica(rng, level);
      default:
        return racional(rng, level);
    }
  },
});
