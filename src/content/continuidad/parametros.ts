/**
 * Constantes que hacen continua una función: igualar los límites laterales
 * en el punto de unión y despejar.
 */
import { defineTopic, r, ans, step, fmt, graph, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { casesTex, evalChain, fr, kForm, limTex, randPoly, substTex, through, type KKind } from './_continuidad';

const VARIANTS = ['un-parametro', 'hueco-con-constante', 'dos-constantes'] as const;
type Variant = (typeof VARIANTS)[number];

const FORMA = r`Escribe el valor como entero o como fracción simplificada.`;

/** `lado izquierdo = rhs ⟹ coef·v = … ⟹ v = valor`, sin pasos repetidos. */
function solveLine(coef: number | Frac, constT: number | Frac, rhs: number | Frac, v: string, value: number | Frac): string {
  const c = Frac.from(coef);
  const t = Frac.from(constT);
  const R = Frac.from(rhs);
  const sep = r` \quad\Longrightarrow\quad `;
  const parts = [`${fmt.terms([[c, v], [t, '']])} = ${fmt.num(R)}`];
  if (!t.isZero()) parts.push(`${fmt.terms([[c, v]])} = ${fmt.num(R.sub(t))}`);
  if (!c.equals(1)) parts.push(`${v} = ${fmt.num(Frac.from(value))}`);
  return parts.join(sep);
}

/** Último paso de «un parámetro»: `A k = (R − B) = n ⟹ k = valor`. */
function lastLine(A: Frac, rhs: Frac, K: Frac, R?: Frac, B?: Frac): string {
  const sep = r` \quad\Longrightarrow\quad `;
  const move = fmt.terms([[A, 'k']]);
  const first =
    R !== undefined && B !== undefined && !B.isZero()
      ? `${move} = ${fmt.num(R)} ${B.sign() > 0 ? '-' : '+'} ${fmt.num(B.abs())} = ${fmt.num(rhs)}`
      : `${move} = ${fmt.num(rhs)}`;
  return A.equals(1) ? first : `${first}${sep}k = ${fmt.num(K)}`;
}

/** Une «sustitución» y «forma simplificada» sin repetir lo que ya termina igual. */
function chain(sub: string, simp: string): string {
  return sub === simp || sub.endsWith(`= ${simp}`) ? sub : `${sub} = ${simp}`;
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: una constante en uno o en los dos trozos                       */
/* -------------------------------------------------------------------------- */

function unParametro(rng: Rng, level: Level): Problem {
  let a = 2;
  let leftTex = '';
  let rightTex = '';
  let leftSub = '';
  let rightSub = '';
  let lSimp = '';
  let rSimp = '';
  let K = Frac.of(1);
  let eqLhs = ''; // para el oráculo
  let eqRhs = '';
  let askAns = 0;
  let askPrompt = '';
  let askKind: 'R' | 'coef' = 'R';
  let eqStep = '';
  let lastStep = '';
  let ok = false;

  for (let attempt = 0; attempt < 400 && !ok; attempt++) {
    askKind = 'R';
    a = level === 1 ? rng.pick([-3, -2, -1, 1, 2, 3, 4]) : rng.intNZ(-4, 4);
    if (level < 3) {
      const kind: KKind = level === 1 ? 'kx' : rng.pick(['kx', 'kx', 'kx2', 'x2kx'] as const);
      const plain = randPoly(rng, level === 1 ? 1 : rng.pick([1, 2] as const));
      const R = plain.eval(a);
      if (R.abs().toNumber() > 20) continue;
      const k = level === 1 ? rng.intNZ(-4, 4) : rng.intNZ(-6, 6);
      const form0 = kForm(kind, a, 0);
      // La constante libre c se fija para que A·k + B = R con el k elegido.
      const c = R.sub(form0.A.mul(k)).sub(form0.B).toNumber();
      if (Math.abs(c) > 15) continue;
      const form = kForm(kind, a, c);
      const kLeft = rng.bool();
      K = fr(k);
      const kPart = form.latex(false);
      const kSub = form.latex(true);
      const kSimp = fmt.terms([[form.A, 'k'], [form.B, '']]);
      const plainTex = plain.toLatex('x');
      const plainSub = evalChain(plain, a);
      if (kLeft) {
        leftTex = kPart;
        rightTex = plainTex;
        leftSub = kSub;
        lSimp = kSimp;
        rightSub = plainSub;
        rSimp = fmt.num(R);
        eqLhs = form.exprAt();
        eqRhs = R.toExpr();
      } else {
        leftTex = plainTex;
        rightTex = kPart;
        leftSub = plainSub;
        lSimp = fmt.num(R);
        rightSub = kSub;
        rSimp = kSimp;
        eqLhs = R.toExpr();
        eqRhs = form.exprAt();
      }
      askAns = R.toNumber();
      askPrompt = r`¿Cuánto vale el límite del trozo que no tiene $k$?`;
      eqStep = `${lSimp} = ${rSimp}`;
      lastStep = lastLine(form.A, R.sub(form.B), K, R, form.B);
      ok = true;
    } else {
      const kinds: KKind[] = ['kx', 'kx2', 'x2kx', 'kfac'];
      const k1 = rng.pick(kinds);
      const two = rng.bool(0.6);
      const f1 = kForm(k1, a, rng.int(-6, 6));
      let f2 = kForm('kx', a, 0);
      let leftIsK = true;
      let R = Frac.of(0);
      let plain = Poly.of(1, 0);
      let A: Frac;
      let B: Frac;
      if (two) {
        const k2 = rng.pick(kinds);
        f2 = kForm(k2, a, rng.int(-6, 6));
        A = f1.A.sub(f2.A);
        B = f2.B.sub(f1.B);
      } else {
        plain = randPoly(rng, rng.pick([1, 2] as const));
        R = plain.eval(a);
        A = f1.A;
        B = R.sub(f1.B);
        leftIsK = rng.bool();
      }
      if (A.isZero()) continue;
      const k = B.div(A);
      if (k.isZero() || ![1, 2, 3, 4].includes(k.d) || Math.abs(k.n) > 12) continue;
      if (rng.bool(0.6) && k.isInt()) continue; // preferir fracciones en el reto
      K = k;
      const p1 = f1;
      if (two) {
        leftTex = p1.latex(false);
        rightTex = f2.latex(false);
        leftSub = p1.latex(true);
        rightSub = f2.latex(true);
        lSimp = fmt.terms([[p1.A, 'k'], [p1.B, '']]);
        rSimp = fmt.terms([[f2.A, 'k'], [f2.B, '']]);
        eqLhs = p1.exprAt();
        eqRhs = f2.exprAt();
        askAns = A.toNumber();
        askKind = 'coef';
        askPrompt = r`Al pasar los términos con $k$ a un lado y los números al otro, ¿cuál es el coeficiente de $k$?`;
        lastStep = lastLine(A, B, K);
        eqStep = `${lSimp} = ${rSimp}`;
      } else {
        const kPart = p1.latex(false);
        const kSub = p1.latex(true);
        const kSimp = fmt.terms([[p1.A, 'k'], [p1.B, '']]);
        if (leftIsK) {
          leftTex = kPart;
          rightTex = plain.toLatex('x');
          leftSub = kSub;
          lSimp = kSimp;
          rightSub = evalChain(plain, a);
          rSimp = fmt.num(R);
          eqLhs = p1.exprAt();
          eqRhs = R.toExpr();
        } else {
          leftTex = plain.toLatex('x');
          rightTex = kPart;
          leftSub = evalChain(plain, a);
          lSimp = fmt.num(R);
          rightSub = kSub;
          rSimp = kSimp;
          eqLhs = R.toExpr();
          eqRhs = p1.exprAt();
        }
        askAns = R.toNumber();
        askPrompt = r`¿Cuánto vale el límite del trozo que no tiene $k$?`;
        lastStep = lastLine(A, B, K, R, f1.B);
        eqStep = `${lSimp} = ${rSimp}`;
      }
      ok = true;
    }
  }

  const f = r`f(x) = ${casesTex([
    [leftTex, `x < ${a}`],
    [rightTex, `x \\geq ${a}`],
  ])}`;
  const lm = limTex(a, 'f(x)', '-');
  const lp = limTex(a, 'f(x)', '+');
  const askOnLimits = askKind === 'R' ? { prompt: askPrompt, answer: ans.frac(askAns) } : undefined;
  const askOnEq = askKind === 'coef' ? { prompt: askPrompt, answer: ans.frac(askAns) } : undefined;

  return {
    variant: 'un-parametro',
    statement: r`Halla el valor de la constante $k$ para que la función $$${f}$$ sea continua en $x = ${a}$ (y, por tanto, en todo $\R$). ${FORMA}`,
    answer: ans.frac(K),
    oracle: { kind: 'roots', lhs: eqLhs, rhs: eqRhs, var: 'k' },
    seconds: level === 1 ? 80 : level === 2 ? 120 : 170,
    hints: [
      r`Cada trozo es continuo por sí solo; la unión en $x = ${a}$ es lo que importa. Pide que los dos límites laterales en $x = ${a}$ sean iguales.`,
      r`Sustituye $x = ${a}$ en cada trozo (en el de $x < ${a}$ para el límite por la izquierda y en el de $x \geq ${a}$ para el de la derecha), iguala y despeja $k$.`,
    ],
    solution: [
      step(
        r`Los dos trozos son polinomios en $x$, así que son continuos por separado. El único punto en que $f$ puede fallar es $x = ${a}$, y ahí hace falta que los dos límites laterales coincidan ($f(${a})$ sale del trozo de $x \geq ${a}$ y vale lo mismo que ese límite).`,
      ),
      step(
        r`Calcula los dos límites laterales sustituyendo $x = ${a}$ en el trozo correspondiente.`,
        r`${lm} = ${chain(leftSub, lSimp)}, \qquad ${lp} = ${chain(rightSub, rSimp)}`,
        askOnLimits,
      ),
      step(r`Iguala los límites laterales para que coincidan.`, eqStep, askOnEq),
      step(r`Despeja $k$: pasa los términos con $k$ a un lado y los números al otro.`, lastStep),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: hueco con valor en el punto que depende de una constante       */
/* -------------------------------------------------------------------------- */

function huecoConConstante(rng: Rng, level: Level): Problem {
  let a = 2;
  let p = 1;
  let q = 1;
  let d = 1;
  let u = 1;
  let w = 0;
  let k = 1;
  let L = 0;
  for (let i = 0; i < 300; i++) {
    a = level === 1 ? rng.int(1, 4) : rng.intNZ(-4, 4);
    p = level === 1 ? 1 : rng.pick([1, 1, 2, 3, -1]);
    d = level === 3 ? rng.pick([2, 3]) : 1;
    u = level === 1 ? rng.pick([1, 2]) : rng.pick([1, 2, 3, -1, -2]);
    k = rng.intNZ(-5, 5);
    w = rng.int(-6, 6);
    L = u * k + w;
    q = d * L - p * a;
    if (L === 0 || Math.abs(q) > 20 || Math.abs(L) > 20) continue;
    break;
  }
  const fac = Poly.of(p, q);
  const numP = fac.mul(Poly.of(1, -a));
  const denP = Poly.of(d, -d * a);
  const valueTex = fmt.terms([[u, 'k'], [w, '']]);
  const valueEx = `${u}*k + (${w})`;
  const f = r`f(x) = ${casesTex([
    [r`\dfrac{${numP.toLatex('x')}}{${denP.toLatex('x')}}`, `x \\neq ${a}`],
    [valueTex, `x = ${a}`],
  ])}`;
  const lim = limTex(a, 'f(x)');
  const facTex = d === 1 ? fac.toLatex('x') : r`\frac{${fac.toLatex('x')}}{${d}}`;

  return {
    variant: 'hueco-con-constante',
    statement: r`Halla el valor de $k$ para que la función $$${f}$$ sea continua en $x = ${a}$. ${FORMA}`,
    answer: ans.frac(k),
    oracle: { kind: 'roots', lhs: valueEx, rhs: `${L}`, var: 'k' },
    seconds: level === 3 ? 170 : 130,
    hints: [
      r`Para que sea continua, el límite en $x = ${a}$ debe ser igual a $f(${a}) = ${valueTex}$. Calcula primero el límite (el cociente da $\frac{0}{0}$: factoriza y cancela).`,
      r`Cuando tengas el valor del límite, iguálalo a $${valueTex}$ y despeja $k$.`,
    ],
    solution: [
      step(
        r`Continuidad en $x = ${a}$ pide $\lim_{x \to ${a}} f(x) = f(${a})$. Empieza por el límite: al sustituir $x = ${a}$ el numerador vale:`,
        r`${evalChain(numP, a)}`,
        { prompt: r`¿Cuánto vale el numerador en $x = ${a}$?`, answer: ans.num(0) },
      ),
      step(
        r`Sale $\frac{0}{0}$: hay un factor $(x ${fmt.signed(-a)})$ en común. Factoriza el numerador y cancela (en el límite $x \neq ${a}$).`,
        r`\frac{${numP.toLatex('x')}}{${denP.toLatex('x')}} = \frac{(${fac.toLatex('x')})(x ${fmt.signed(-a)})}{${d === 1 ? r`x ${fmt.signed(-a)}` : r`${d}(x ${fmt.signed(-a)})`}} = ${facTex}`,
      ),
      step(
        r`El límite es lo que da la expresión simplificada en $x = ${a}$.`,
        r`${lim} = ${d === 1 ? evalChain(fac, a) : r`\frac{${substTex(fac, a)}}{${d}} = ${L}`}`,
        { prompt: r`¿Cuánto vale el límite?`, answer: ans.num(L) },
      ),
      step(
        r`Iguala el límite con $f(${a}) = ${valueTex}$ y despeja $k$.`,
        solveLine(u, w, L, 'k', k),
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: dos constantes y tres trozos                                   */
/* -------------------------------------------------------------------------- */

function dosConstantes(rng: Rng, level: Level): Problem {
  let a = -1;
  let b = 2;
  let k = 1;
  let m = 1;
  let c1 = 0;
  let mid = Poly.of(1, 0);
  let right = Poly.of(1, 0);
  let c2 = 0; // solo nivel 1–2: constante del trozo de la derecha m·x + c2
  let cMid = 0; // solo nivel 3: constante del trozo central x² + m·x + cMid
  let midTex = '';
  let rightTex = '';
  for (let i = 0; i < 300; i++) {
    a = rng.pick([-3, -2, -1]);
    b = rng.pick([1, 2, 3]);
    k = rng.intNZ(-5, 5);
    m = rng.intNZ(-5, 5);
    if (level < 3) {
      mid = randPoly(rng, level === 1 ? 1 : 2);
      c1 = mid.eval(a).toNumber() - k * a;
      c2 = mid.eval(b).toNumber() - m * b;
      if (Math.abs(c1) > 15 || Math.abs(c2) > 15) continue;
      midTex = mid.toLatex('x');
      rightTex = fmt.terms([[1, 'mx'], [c2, '']]);
    } else {
      cMid = rng.int(-5, 5);
      const Rb = b * b + m * b + cMid;
      right = through(randPoly(rng, rng.pick([1, 2] as const)), b, Rb);
      c1 = a * a + m * a + cMid - k * a;
      if (Math.abs(c1) > 15 || Math.abs(Rb) > 25) continue;
      midTex = fmt.terms([[1, 'x^{2}'], [1, 'mx'], [cMid, '']]);
      rightTex = right.toLatex('x');
    }
    break;
  }
  const leftTex = fmt.terms([[1, 'kx'], [c1, '']]);
  const f = r`f(x) = ${casesTex([
    [leftTex, `x < ${a}`],
    [midTex, `${a} \\leq x \\leq ${b}`],
    [rightTex, `x > ${b}`],
  ])}`;

  const lmA = limTex(a, 'f(x)', '-');
  const lpA = limTex(a, 'f(x)', '+');
  const lmB = limTex(b, 'f(x)', '-');
  const lpB = limTex(b, 'f(x)', '+');

  let solution;
  let oracle;
  if (level < 3) {
    const pa = mid.eval(a).toNumber();
    const pb = mid.eval(b).toNumber();
    oracle = [
      { kind: 'roots' as const, lhs: `k*(${a}) + (${c1})`, rhs: `${pa}`, var: 'k', part: 0 },
      { kind: 'roots' as const, lhs: `m*(${b}) + (${c2})`, rhs: `${pb}`, var: 'm', part: 1 },
    ];
    solution = [
      step(
        r`Hay dos puntos de unión, $x = ${a}$ y $x = ${b}$, y en cada uno hay que igualar los límites laterales. Cada constante aparece en un solo punto, así que se resuelven por separado. Empieza con $x = ${a}$: el trozo central vale $f(${a})$ y también es el límite por la derecha.`,
        r`${lpA} = ${evalChain(mid, a)}`,
        { prompt: r`¿Cuánto vale el límite por la derecha en $x = ${a}$?`, answer: ans.num(pa) },
      ),
      step(
        r`Iguálalo al límite por la izquierda, que usa el trozo $${leftTex}$, y despeja $k$.`,
        r`${lmA} = ${solveLine(a, c1, pa, 'k', k)}`,
      ),
      step(
        r`Ahora $x = ${b}$: el límite por la izquierda sale del trozo central.`,
        r`${lmB} = ${evalChain(mid, b)}`,
        { prompt: r`¿Cuánto vale el límite por la izquierda en $x = ${b}$?`, answer: ans.num(pb) },
      ),
      step(
        r`Iguálalo al límite por la derecha, que usa el trozo $${rightTex}$, y despeja $m$.`,
        r`${lpB} = ${solveLine(b, c2, pb, 'm', m)}`,
      ),
    ];
  } else {
    const Rb = right.eval(b).toNumber();
    const midA = a * a + m * a + cMid;
    oracle = [
      { kind: 'roots' as const, lhs: `k*(${a}) + (${c1})`, rhs: `${midA}`, var: 'k', part: 0 },
      { kind: 'roots' as const, lhs: `(${b})^2 + m*(${b}) + (${cMid})`, rhs: `${Rb}`, var: 'm', part: 1 },
    ];
    solution = [
      step(
        r`Hay dos puntos de unión y dos constantes. El trozo central contiene a $m$, así que conviene empezar por $x = ${b}$, donde solo aparece $m$. Límite por la derecha (trozo $${rightTex}$):`,
        r`${lpB} = ${evalChain(right, b)}`,
        { prompt: r`¿Cuánto vale el límite por la derecha en $x = ${b}$?`, answer: ans.num(Rb) },
      ),
      step(
        r`Iguálalo al límite por la izquierda (trozo central evaluado en $x = ${b}$) y despeja $m$.`,
        r`${lmB} = ${fmt.terms([[1, `${b}^{2}`], [b, 'm'], [cMid, '']])} = ${solveLine(b, b * b + cMid, Rb, 'm', m)}`,
      ),
      step(
        r`Con $m = ${m}$ ya conocido, el trozo central vale algo concreto en $x = ${a}$: ese es el límite por la derecha.`,
        r`${lpA} = ${fmt.terms([[1, `(${a})^{2}`], [m, `(${a})`], [cMid, '']])} = ${midA}`,
        { prompt: r`¿Cuánto vale el límite por la derecha en $x = ${a}$?`, answer: ans.num(midA) },
      ),
      step(
        r`Iguálalo al límite por la izquierda, $${leftTex}$ evaluado en $x = ${a}$, y despeja $k$.`,
        r`${lmA} = ${solveLine(a, c1, midA, 'k', k)}`,
      ),
    ];
  }

  return {
    variant: 'dos-constantes',
    statement: r`Halla los valores de las constantes $k$ y $m$ para que la función $$${f}$$ sea continua en todo $\R$.`,
    answer: ans.multi([
      [r`$k =$`, ans.num(k)],
      [r`$m =$`, ans.num(m)],
    ]),
    oracle,
    seconds: level === 3 ? 240 : 170,
    hints: [
      level === 3
        ? r`Plantea la continuidad en cada punto de unión. Como el trozo central contiene a $m$, resuelve primero el punto donde solo hay una incógnita.`
        : r`Hay dos puntos de unión ($x = ${a}$ y $x = ${b}$). En cada uno iguala los límites laterales; cada constante aparece en uno solo.`,
      r`Los trozos son polinomios: los límites laterales se obtienen sustituyendo.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'continuidad/parametros',

  lesson: {
    intro: r`Muchas funciones por partes llevan una constante desconocida, y se pide el valor que las hace continuas. La idea es siempre la misma: en el punto donde cambia la fórmula, los dos límites laterales deben coincidir. Eso produce una ecuación en la constante, y al resolverla obtienes el valor que «cierra el hueco» entre los dos trozos.`,

    visual: {
      text: r`Observa la gráfica de $f$: el trozo \azul{azul} de la izquierda llega a $x = 2$ a la altura \azul{$3$}, y el trozo \rojo{rojo} de la derecha sale de $x = 2$ a la altura \rojo{$2k - 3$}, que depende de la constante. Hay un salto del tamaño de la diferencia entre ambos. La función será continua cuando las dos alturas sean iguales:

$$\azul{3} = \rojo{2k - 3} \quad\Longrightarrow\quad k = 3$$

En la segunda gráfica, con $k = 3$, los dos trozos se encuentran exactamente en el punto $(2, 3)$ y no hay ningún salto.`,
      figures: [
        {
          figure: graph({
            x: [-2, 5],
            y: [-3, 9],
            fns: [
              { expr: 'x + 1', color: 'azul', domain: [-2, 2] },
              { expr: '2*x - 3', color: 'rojo', domain: [2, 5] },
            ],
            points: [
              { x: 2, y: 3, color: 'azul' },
              { x: 2, y: 1, color: 'rojo', open: true },
            ],
            segments: [{ from: [2, 1], to: [2, 3], color: 'gris', dashed: true }],
            alt: `Dos trozos de recta: uno azul que llega al punto dos coma tres, y uno rojo que empieza en dos coma uno. Un segmento punteado muestra el salto entre ambos.`,
          }),
          caption: r`Con $k = 2$ el trozo rojo arranca en $2(2) - 3 = 1$: queda un salto de $2$ unidades.`,
        },
        {
          figure: graph({
            x: [-2, 5],
            y: [-3, 9],
            fns: [
              { expr: 'x + 1', color: 'azul', domain: [-2, 2] },
              { expr: '3*x - 3', color: 'rojo', domain: [2, 5] },
            ],
            points: [{ x: 2, y: 3, color: 'verde', label: r`(2, 3)` }],
            alt: `Dos trozos de recta, uno azul y uno rojo, que se encuentran exactamente en el punto verde dos coma tres: la gráfica no tiene saltos.`,
          }),
          caption: r`Con $k = 3$ el trozo rojo arranca en $3(2) - 3 = 3$: se unen en \verde{$(2, 3)$}.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que dos obreros construyen un puente desde orillas opuestas. Uno parte de la izquierda y el otro de la derecha, y deben encontrarse justo en el medio, a la misma altura. ' +
        'Una función por partes con una constante desconocida es igual: el trozo de la izquierda llega a cierta altura al punto de unión, y el de la derecha sale de otra, que depende de la constante. ' +
        'Para que no haya salto, las dos alturas tienen que ser iguales. ' +
        'Entonces hacemos tres cosas. Primero, sustituimos el valor del punto de unión en el trozo de la izquierda para obtener el límite por la izquierda. Segundo, hacemos lo mismo con el trozo de la derecha. Tercero, igualamos las dos expresiones, y como la constante aparece ahí, queda una ecuación sencilla que resolvemos. ' +
        'Al final conviene comprobar, volviendo a sustituir la constante, que de verdad los dos lados dan el mismo número.',
      mnemonic: 'Límite izquierdo igual a límite derecho: iguala, despeja y comprueba.',
      selfTalk: 'Explica con tus palabras por qué, para hallar la constante, basta igualar los dos trozos en el punto de unión, y cómo comprobarías tu resultado.',
    },

    reading: {
      text: r`**Planteamiento.** Sea $f(x) = f_1(x)$ si $x < a$ y $f(x) = f_2(x)$ si $x \geq a$, donde $f_1$ o $f_2$ contiene una constante $k$. Cada trozo es una expresión continua (por ejemplo, un polinomio en $x$), así que el único punto en que $f$ puede fallar es $x = a$.

**Condición.** $f$ es continua en $a$ si y solo si
$$\lim_{x \to a^-} f(x) = \lim_{x \to a^+} f(x) = f(a).$$
Como $f(a) = f_2(a)$, y $f_1$, $f_2$ son continuas, la condición se reduce a $f_1(a) = f_2(a)$.

**Procedimiento.**

1. Identifica el punto de unión $a$.
2. Calcula $f_1(a)$ y $f_2(a)$ (sustituyendo $x = a$); aparecerán expresiones con $k$.
3. Resuelve la ecuación $f_1(a) = f_2(a)$ para $k$.
4. Comprueba sustituyendo el valor hallado.

**Notas.**

- Con dos constantes y dos puntos de unión hay dos ecuaciones; a veces una de ellas permite hallar primero una constante y usarla en la otra.
- Si la función tiene un hueco $\frac{0}{0}$ en el punto, primero se calcula el límite (factorizando) y después se iguala con el valor asignado.
- Si la ecuación en $k$ resultara imposible (por ejemplo, $0 = 5$), ningún valor de $k$ haría continua a $f$.`,
      terms: [
        { term: 'Punto de unión', def: r`Valor de $x$ donde la función por partes cambia de fórmula.` },
        { term: 'Parámetro', def: r`Constante desconocida ($k$, $m$…) que se determina con una condición, aquí la de continuidad.` },
      ],
    },

    kinesthetic: {
      activity: r`La gráfica muestra $f(x) = x + 1$ a la izquierda de $x = 2$ y $f(x) = kx - 3$ a la derecha. Mueve el deslizador $k$ y observa el salto en $x = 2$. **Antes de empezar**, predice: ¿para qué valor de $k$ se cerrará el salto? Luego busca ese valor moviendo el deslizador, fijándote en la lectura «diferencia». Después responde: 1) ¿qué ecuación en $k$ resuelves a mano para obtener ese valor? 2) ¿Qué pasa con el salto si $k$ es menor o mayor que ese valor?`,
      explore: {
        params: [{ name: 'k', label: 'k', min: 0, max: 4, step: 0.5, value: 1 }],
        graph: graph({
          x: [-2, 5],
          y: [-4, 8],
          fns: [
            { expr: 'x + 1', color: 'azul', domain: [-2, 2] },
            { expr: 'k*x - 3', color: 'rojo', domain: [2, 4] },
          ],
          points: [
            { x: 2, y: 3, color: 'azul' },
            { x: 2, y: '2*k - 3', color: 'rojo' },
          ],
          alt: `Dos trozos de recta: uno azul que llega al punto dos coma tres, y uno rojo que sale de la altura dos k menos tres sobre el mismo valor de equis, que cambia con el deslizador k.`,
        }),
        readouts: [
          { label: r`Límite por la izquierda`, expr: '3', decimals: 1 },
          { label: r`Límite por la derecha ($2k - 3$)`, expr: '2*k - 3', decimals: 1 },
          { label: r`Diferencia (derecha − izquierda)`, expr: '2*k - 6', decimals: 1 },
        ],
        prompt: r`La función es continua cuando el punto \rojo{rojo} coincide con el \azul{azul}: la diferencia vale $0$.`,
      },
    },

    formulas: [
      r`f_1(a) = f_2(a)`,
      r`\lim_{x \to a^-} f(x) = \lim_{x \to a^+} f(x) = f(a)`,
    ],

    mistakes: [
      {
        wrong: r`Igualar las fórmulas completas: $kx + 1 = x^{2} - 3$`,
        right: r`Igualar sus valores en el punto de unión: $k(2) + 1 = 2^{2} - 3$.`,
        why: r`Las fórmulas son funciones distintas; solo deben coincidir en el punto $x = a$. Primero sustituye $x = a$ en cada trozo y luego iguala.`,
      },
      {
        wrong: r`Sustituir $x = a$ en el trozo equivocado (usar la fórmula de $x \geq a$ para el límite por la izquierda).`,
        right: r`Límite por la izquierda: trozo de $x < a$. Límite por la derecha: trozo de $x > a$ (o $x \geq a$).`,
        why: r`Cada límite lateral usa la fórmula del lado desde donde te acercas. Marca primero cuál trozo corresponde a cada lado.`,
      },
      {
        wrong: r`Despejar mal el signo: de $2k + 3 = 7$ obtener $2k = 10$.`,
        right: r`$2k = 7 - 3 = 4$, así que $k = 2$.`,
        why: r`Al pasar un término al otro lado cambia de signo. Comprueba siempre el resultado sustituyendo $k$ en los dos trozos: deben dar el mismo número.`,
      },
    ],

    realWorld: r`Al diseñar una carretera o un tobogán se unen tramos de curvas distintos; las constantes de cada tramo se ajustan para que la unión no tenga saltos. Lo mismo ocurre en una tarifa por tramos: se calibra el cobro para que no cambie de golpe al cruzar de un tramo al siguiente.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'hueco-con-constante':
        return huecoConConstante(rng, level);
      case 'dos-constantes':
        return dosConstantes(rng, level);
      default:
        return unParametro(rng, level);
    }
  },
});
