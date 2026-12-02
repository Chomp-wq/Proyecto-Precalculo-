/**
 * Composición de funciones: evaluar f∘g y g∘f (con fórmulas y con tablas), obtener la fórmula
 * de la composición y hallar su dominio.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Poly, evaluate } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep, Oracle } from '@/core/types';
import {
  type Fn,
  type Piece,
  absAff,
  evInt,
  inPieces,
  lin,
  piece,
  piecesEx,
  piecesTex,
  polyFn,
  recipAff,
  sqrtAff,
  wrapEx,
} from './_transformaciones-b';

const VARIANTS = ['evaluar', 'tabla', 'formula', 'dominio'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Variante 1: evaluar (f∘g)(a) con fórmulas                                  */
/* -------------------------------------------------------------------------- */

type Kind = 'lin' | 'quad' | 'sqrt' | 'abs' | 'cubic' | 'recip';

function makeFn(rng: Rng, kind: Kind): Fn {
  switch (kind) {
    case 'lin': {
      for (;;) {
        const a = rng.intNZ(-4, 4);
        const b = rng.int(-7, 7);
        if (a === 1 && b === 0) continue;
        return lin(a, b);
      }
    }
    case 'quad': {
      const form = rng.int(0, 2);
      if (form === 0) return polyFn(Poly.of(1, 0, rng.intNZ(-6, 6)));
      if (form === 1) return polyFn(Poly.of(rng.pick([2, 3, -1, -2]), 0, rng.int(-6, 6)));
      return polyFn(Poly.of(1, rng.intNZ(-4, 4), rng.int(-5, 5)));
    }
    case 'cubic':
      return polyFn(Poly.of(rng.pick([1, 1, 2, -1]), 0, 0, rng.int(-6, 6)));
    case 'sqrt':
      return sqrtAff(rng.pick([1, 1, 2, 3]), rng.int(-6, 9));
    case 'abs':
      return absAff(rng.pick([1, 1, 2, -1, -2]), rng.int(-7, 7));
    default:
      return recipAff(rng.pick([2, 3, 4, 6, 12, -6]), 1, rng.int(-4, 4));
  }
}

const symbolTex = (outer: 'f' | 'g'): string => (outer === 'f' ? r`f \circ g` : r`g \circ f`);

function evaluarProblem(rng: Rng, level: Level): Problem {
  const kinds1: Kind[] = ['lin'];
  const kinds2: Kind[] = ['lin', 'quad', 'sqrt', 'abs', 'cubic'];
  const kinds3: Kind[] = ['lin', 'quad', 'sqrt', 'abs', 'cubic', 'recip'];
  let f: Fn = lin(2, 1);
  let g: Fn = lin(1, 3);
  let a = 1;
  let ok = false;
  const outerPick: 'f' | 'g' = rng.bool() ? 'f' : 'g';
  for (let i = 0; i < 4000 && !ok; i++) {
    const pool = level === 1 ? kinds1 : level === 2 ? kinds2 : kinds3;
    const kf = rng.pick(pool);
    const kg = rng.pick(pool);
    if (level >= 2 && kf === 'lin' && kg === 'lin') continue;
    f = makeFn(rng, kf);
    g = makeFn(rng, kg);
    a = level === 1 ? rng.int(-3, 5) : rng.int(-5, 6);
    if (a === 0) continue;
    const Oc = level === 3 || outerPick === 'f' ? f : g;
    const Ic = level === 3 || outerPick === 'f' ? g : f;
    const gv = evInt(Ic, a);
    if (gv === null || gv === 0) continue;
    const fv = evInt(Oc, gv);
    if (fv === null || Math.abs(fv) > 90 || Math.abs(gv) > 40) continue;
    if (level === 3) {
      const fa = evInt(f, a);
      if (fa === null || fa === 0) continue;
      const ga = evInt(g, fa);
      if (ga === null || Math.abs(ga) > 90 || Math.abs(fa) > 40 || ga === fv) continue;
    }
    if (level >= 2 && (fv === 0 || fv === 1)) continue;
    ok = true;
  }
  if (!ok) {
    f = lin(3, -2);
    g = lin(2, 1);
    a = 2;
  }
  const fTex = f.tex('x');
  const gTex = g.tex('x');
  const aS = String(a);

  /** Pasos para (outer∘inner)(a). */
  const stepsFor = (outer: 'f' | 'g', av: number): { steps: SolutionStep[]; value: number } => {
    const O = outer === 'f' ? f : g;
    const I = outer === 'f' ? g : f;
    const oN = outer;
    const iN = outer === 'f' ? 'g' : 'f';
    const iv = evInt(I, av)!;
    const ov = evInt(O, iv)!;
    const aStr = String(av);
    return {
      value: ov,
      steps: [
        step(
          r`La composición se evalúa de adentro hacia afuera: $(${symbolTex(outer)})(${av}) = ${oN}(${iN}(${av}))$. Primero calcula la función interna, $${iN}$, en $${av}$.`,
          r`${iN}(${av}) = ${I.tex(aStr)} = ${iv}`,
          { prompt: r`¿Cuánto vale $${iN}(${av})$?`, answer: ans.num(iv) },
        ),
        step(
          r`Usa ese resultado como entrada de la función externa, $${oN}$.`,
          r`${oN}(${iv}) = ${O.tex(String(iv))} = ${ov}`,
        ),
        step(r`Por lo tanto $(${symbolTex(outer)})(${av}) = ${ov}$.`),
      ],
    };
  };

  const hints = [
    r`$(f \circ g)(a)$ significa $f(g(a))$: la función de adentro es la primera que se evalúa.`,
    r`Sustituye el valor en la función interna, anota el resultado y úsalo como entrada de la otra función.`,
  ];

  if (level < 3) {
    const outer = outerPick;
    const { steps, value } = stepsFor(outer, a);
    const O = outer === 'f' ? f : g;
    const I = outer === 'f' ? g : f;
    return {
      variant: 'evaluar',
      statement: r`Sean $f(x) = ${fTex}$ y $g(x) = ${gTex}$. Calcula $(${symbolTex(outer)})(${a})$.`,
      answer: ans.num(value),
      oracle: { kind: 'value', expr: O.ex(wrapEx(I.ex(ex.paren(a)))) },
      seconds: level === 1 ? 45 : 75,
      hints,
      solution: steps,
    };
  }

  const fa = evInt(f, a)!;
  const first = stepsFor('f', a);
  const second = stepsFor('g', a);
  void fa;
  void aS;
  const oracles: Oracle[] = [
    { kind: 'value', expr: f.ex(wrapEx(g.ex(ex.paren(a)))), part: 0 },
    { kind: 'value', expr: g.ex(wrapEx(f.ex(ex.paren(a)))), part: 1 },
  ];
  return {
    variant: 'evaluar',
    statement: r`Sean $f(x) = ${fTex}$ y $g(x) = ${gTex}$. Calcula $(f \circ g)(${a})$ y $(g \circ f)(${a})$. ¿Salen iguales?`,
    answer: ans.multi([
      [r`$(f \circ g)(${a}) =$`, ans.num(first.value)],
      [r`$(g \circ f)(${a}) =$`, ans.num(second.value)],
    ]),
    oracle: oracles,
    seconds: 150,
    calc: false,
    hints: [
      ...hints,
      r`Son dos cálculos distintos: en $f \circ g$ la interna es $g$, y en $g \circ f$ la interna es $f$.`,
    ],
    solution: [
      ...first.steps,
      ...second.steps,
      step(
        r`Los resultados son $${first.value}$ y $${second.value}$: son distintos. La composición **no es conmutativa**: el orden importa.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: evaluar con tablas                                             */
/* -------------------------------------------------------------------------- */

function tablaProblem(rng: Rng, level: Level): Problem {
  const X = level === 1 ? [1, 2, 3, 4] : [-2, -1, 0, 1, 2];
  let fv: number[] = [];
  let gv: number[] = [];
  let a = X[0];
  let b = X[0];
  let outer: 'f' | 'g' = 'f';
  for (let i = 0; i < 400; i++) {
    const outside = level === 1 ? [5, 6, 7, 8] : [3, 4, -3, -4, 5];
    const make = (): number[] => X.map(() => (rng.bool(0.7) ? rng.pick(X) : rng.pick(outside)));
    fv = make();
    gv = make();
    outer = level === 1 ? 'f' : rng.bool() ? 'f' : 'g';
    // Filas distintas y sin valores constantes.
    if (new Set(fv).size < 3 || new Set(gv).size < 3) continue;
    const pickable = (inner: number[]): number[] => X.filter((_, k) => X.includes(inner[k]));
    const pa = pickable(gv); // x tales que g(x) está en la tabla de f
    const pb = pickable(fv); // x tales que f(x) está en la tabla de g
    if (pa.length === 0 || pb.length === 0) continue;
    a = rng.pick(pa);
    b = rng.pick(pb);
    // En el nivel 3 los dos resultados deben ser distintos.
    if (level === 3) {
      const r1 = fv[X.indexOf(gv[X.indexOf(a)])];
      const r2 = gv[X.indexOf(fv[X.indexOf(b)])];
      if (r1 === r2) continue;
    }
    break;
  }
  const cell = (n: number): string => r`$${n}$`;
  const fig = table({
    headers: [r`$x$`, ...X.map(cell)],
    rows: [
      [r`$f(x)$`, ...fv.map(cell)],
      [r`$g(x)$`, ...gv.map(cell)],
    ],
    alt: `Tabla con los valores de equis y los valores correspondientes de efe y de ge.`,
  });
  const lookup = (name: 'f' | 'g', x: number): number => (name === 'f' ? fv : gv)[X.indexOf(x)];
  const chain = (outerName: 'f' | 'g', x: number): { steps: SolutionStep[]; value: number } => {
    const innerName = outerName === 'f' ? 'g' : 'f';
    const iv = lookup(innerName, x);
    const ov = lookup(outerName, iv);
    const sym = symbolTex(outerName);
    return {
      value: ov,
      steps: [
        step(
          r`$(${sym})(${x}) = ${outerName}(${innerName}(${x}))$. Empieza por la función interna: busca en la fila de $${innerName}$ el valor que corresponde a $x = ${x}$.`,
          r`${innerName}(${x}) = ${iv}`,
          { prompt: r`¿Cuánto vale $${innerName}(${x})$?`, answer: ans.num(iv) },
        ),
        step(
          r`Ahora busca en la fila de $${outerName}$ el valor que corresponde a $x = ${iv}$.`,
          r`${outerName}(${iv}) = ${ov}`,
        ),
        step(r`Entonces $(${sym})(${x}) = ${ov}$.`),
      ],
    };
  };
  const hints = [
    r`Lee la tabla de adentro hacia afuera: el resultado de la función interna es el valor de $x$ que debes buscar en la otra fila.`,
  ];
  if (level < 3) {
    const { steps, value } = chain(outer, outer === 'f' ? a : b);
    const x0 = outer === 'f' ? a : b;
    return {
      variant: 'tabla',
      statement: r`La tabla muestra los valores de dos funciones $f$ y $g$. Calcula $(${symbolTex(outer)})(${x0})$.`,
      figure: fig,
      answer: ans.num(value),
      seconds: 40,
      hints,
      solution: steps,
    };
  }
  const one = chain('f', a);
  const two = chain('g', b);
  return {
    variant: 'tabla',
    statement: r`La tabla muestra los valores de dos funciones $f$ y $g$. Calcula $(f \circ g)(${a})$ y $(g \circ f)(${b})$.`,
    figure: fig,
    answer: ans.multi([
      [r`$(f \circ g)(${a}) =$`, ans.num(one.value)],
      [r`$(g \circ f)(${b}) =$`, ans.num(two.value)],
    ]),
    seconds: 80,
    hints,
    solution: [...one.steps, ...two.steps],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: fórmula de la composición                                      */
/* -------------------------------------------------------------------------- */

function randLinPoly(rng: Rng, small = false): Poly {
  for (;;) {
    const a = rng.intNZ(small ? -3 : -4, small ? 3 : 4);
    const b = rng.int(-6, 6);
    if (a === 1 && b === 0) continue;
    return Poly.of(a, b);
  }
}

function randQuadPoly(rng: Rng, level: Level): Poly {
  if (level === 2) {
    return rng.bool() ? Poly.of(1, 0, rng.intNZ(-5, 5)) : Poly.of(rng.pick([2, 3, -1, -2]), 0, rng.int(-5, 5));
  }
  return Poly.of(rng.pick([1, 1, 2, -1]), rng.pick([-4, -2, 0, 2, 3]), rng.int(-4, 4));
}

function formulaProblem(rng: Rng, level: Level): Problem {
  let f = Poly.of(1, 0);
  let g = Poly.of(1, 0);
  if (level === 1) {
    for (;;) {
      f = randLinPoly(rng);
      g = randLinPoly(rng);
      const fg = f.compose(g);
      const gf = g.compose(f);
      if (fg.degree === 1 && gf.degree === 1 && !fg.coef(0).isZero() && !gf.coef(0).isZero() && Math.abs(fg.lead.n) <= 12 && Math.abs(gf.lead.n) <= 12) break;
    }
  } else {
    // Una cuadrática y una lineal (en cualquier orden).
    for (;;) {
      const q = randQuadPoly(rng, level);
      const l = randLinPoly(rng, true);
      if (rng.bool()) {
        f = q;
        g = l;
      } else {
        f = l;
        g = q;
      }
      const d1 = f.compose(g);
      const d2 = g.compose(f);
      if (level === 3 && d1.equals(d2)) continue;
      if (d1.coefNums().some((c) => Math.abs(c) > 60) || d2.coefNums().some((c) => Math.abs(c) > 60)) continue;
      if (d1.coef(1).isZero() && d1.coef(0).isZero()) continue;
      break;
    }
  }
  const F = polyFn(f);
  const G = polyFn(g);
  const fTex = f.toLatex();
  const gTex = g.toLatex();
  const hintsFor = (o: 'f' | 'g'): string[] => {
    const i = o === 'f' ? 'g' : 'f';
    return [
      r`Escribe $${o}(${i}(x))$ reemplazando cada $x$ de $${o}$ por la expresión completa de $${i}(x)$, entre paréntesis.`,
      r`Después desarrolla los productos y reduce términos semejantes. El resultado debe quedar como suma de términos.`,
    ];
  };

  /** Pasos para outer∘inner. */
  const stepsFor = (
    outerName: 'f' | 'g',
  ): { steps: SolutionStep[]; poly: Poly; oracleExpr: string } => {
    const O = outerName === 'f' ? F : G;
    const I = outerName === 'f' ? G : F;
    const oP = outerName === 'f' ? f : g;
    const iP = outerName === 'f' ? g : f;
    const comp = oP.compose(iP);
    const iN = outerName === 'f' ? 'g' : 'f';
    const sym = symbolTex(outerName);
    const steps: SolutionStep[] = [
      step(
        r`Sustituye la función interna, $${iN}(x)$, en cada $x$ de $${outerName}$. Escríbela entre paréntesis.`,
        r`(${sym})(x) = ${outerName}(${iN}(x)) = ${O.tex(I.tex('x'))}`,
      ),
    ];
    if (oP.degree === 2) {
      const sq = iP.pow(2);
      steps.push(
        step(
          r`Desarrolla la potencia: $(${iP.toLatex()})^{2}$.`,
          r`(${iP.toLatex()})^{2} = ${sq.toLatex()}`,
          { prompt: r`¿Cuál es el coeficiente de $x^{${sq.degree}}$ en el desarrollo de $(${iP.toLatex()})^{2}$?`, answer: ans.num(sq.lead.toNumber()) },
        ),
      );
    }
    steps.push(
      step(
        r`Efectúa las operaciones, reduce términos semejantes y ordena de mayor a menor grado.`,
        r`(${sym})(x) = ${comp.toLatex()}`,
        steps.length > 1
          ? undefined
          : { prompt: r`¿Cuál es el coeficiente de $${comp.degree === 1 ? 'x' : `x^{${comp.degree}}`}$ en el resultado?`, answer: ans.num(comp.lead.toNumber()) },
      ),
    );
    return { steps, poly: comp, oracleExpr: O.ex(wrapEx(I.ex('x'))) };
  };

  if (level < 3) {
    const outer: 'f' | 'g' = rng.bool() ? 'f' : 'g';
    const res = stepsFor(outer);
    return {
      variant: 'formula',
      statement: r`Sean $f(x) = ${fTex}$ y $g(x) = ${gTex}$. Halla $(${symbolTex(outer)})(x)$ y escribe el resultado desarrollado, sin paréntesis por resolver.`,
      answer: ans.expr(res.poly.toExpr(), { form: 'expanded' }),
      answerLatex: res.poly.toLatex(),
      oracle: { kind: 'equiv', expr: res.oracleExpr },
      seconds: level === 1 ? 70 : 120,
      hints: hintsFor(outer),
      solution: res.steps,
    };
  }
  const one = stepsFor('f');
  const two = stepsFor('g');
  return {
    variant: 'formula',
    statement: r`Sean $f(x) = ${fTex}$ y $g(x) = ${gTex}$. Halla $(f \circ g)(x)$ y $(g \circ f)(x)$. Escribe cada resultado desarrollado.`,
    answer: ans.multi([
      [r`$(f \circ g)(x) =$`, ans.expr(one.poly.toExpr(), { form: 'expanded' })],
      [r`$(g \circ f)(x) =$`, ans.expr(two.poly.toExpr(), { form: 'expanded' })],
    ]),
    oracle: [
      { kind: 'equiv', expr: one.oracleExpr, part: 0 },
      { kind: 'equiv', expr: two.oracleExpr, part: 1 },
    ],
    seconds: 200,
    hints: hintsFor('f'),
    solution: [
      ...one.steps,
      ...two.steps,
      step(r`Las dos composiciones son distintas: $f \circ g \neq g \circ f$. El orden importa.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: dominio de la composición                                      */
/* -------------------------------------------------------------------------- */

interface DomCase {
  outer: Fn;
  inner: Fn;
  /** Descripción de la condición que impone la función externa (texto + fórmula). */
  conditions: { text: string; math?: string }[];
  /** Paso de resolución. */
  solve: { text: string; math?: string; ask?: { prompt: string; answer: ReturnType<typeof ans.num> | ReturnType<typeof ans.set> } };
  pieces: Piece[];
  hint: string;
  seconds: number;
}

function solveLinearIneq(m: number, t: number, strict = false): { pieces: Piece[]; word: string } {
  void strict;
  return m > 0 ? { pieces: [piece(t, Infinity, true, false)], word: '\\geq' } : { pieces: [piece(-Infinity, t, false, true)], word: '\\leq' };
}

function domCase(rng: Rng, level: Level): DomCase {
  const kinds: string[] =
    level === 1 ? ['raiz-lineal'] : level === 2 ? ['recip-lineal', 'raiz-lineal-q', 'interna-raiz'] : ['recip-cuad', 'raiz-cuad', 'recip-raiz', 'raiz-raiz'];
  const kind = rng.pick(kinds);
  switch (kind) {
    case 'raiz-lineal': {
      const m = rng.pick([1, 2, 3, -1, -2]);
      const t = rng.intNZ(-5, 5);
      const n = -m * t;
      const inner = lin(m, n);
      const { pieces } = solveLinearIneq(m, t);
      return {
        outer: sqrtAff(1, 0),
        inner,
        conditions: [
          {
            text: r`La raíz cuadrada solo acepta números mayores o iguales que cero: el radicando debe cumplir $${inner.tex('x')} \geq 0$.`,
            math: r`${inner.tex('x')} \geq 0`,
          },
        ],
        solve: {
          text:
            m > 0
              ? r`Despeja $x$${Math.abs(m) === 1 ? '' : r` (divide entre $${m}$, positivo, así que la desigualdad no cambia)`}.`
              : r`Despeja $x$. Al dividir entre $${m}$, que es negativo, la desigualdad **cambia de sentido**.`,
          math: r`x ${m > 0 ? '\\geq' : '\\leq'} ${t}`,
          ask: { prompt: r`¿Qué valor de $x$ es la frontera?`, answer: ans.num(t) },
        },
        pieces,
        hint: r`El radicando de una raíz cuadrada debe ser mayor o igual que cero.`,
        seconds: 70,
      };
    }
    case 'recip-lineal': {
      const m = rng.pick([1, 2, 3, -1, -2, -3]);
      const t = rng.intNZ(-5, 5);
      const p = rng.int(-4, 4);
      const n = p - m * t;
      const c = rng.pick([1, 2, 3, 5]);
      const inner = lin(m, n);
      const outer = recipAff(c, 1, -p);
      const den = fmt.linear(m, n - p);
      return {
        outer,
        inner,
        conditions: [
          {
            text: r`Una fracción no está definida cuando su denominador vale cero. Sustituye $${inner.tex('x')}$ en el denominador de la función externa y reduce: el denominador de la composición es $${den}$ y no puede ser cero.`,
            math: r`${den} \neq 0`,
          },
        ],
        solve: {
          text: r`Resuelve la ecuación $${den} = 0$ para encontrar el valor que hay que excluir.`,
          math: r`x = ${t}`,
          ask: { prompt: r`¿Qué valor de $x$ hace cero el denominador?`, answer: ans.num(t) },
        },
        pieces: [piece(-Infinity, t), piece(t, Infinity)],
        hint: r`Iguala a cero el denominador de la composición: ese valor de $x$ no puede estar en el dominio.`,
        seconds: 80,
      };
    }
    case 'raiz-lineal-q': {
      const m = rng.pick([1, 2, 3, -1, -2, -3]);
      const t = rng.intNZ(-5, 5);
      const n = rng.int(-6, 6);
      const q = -n - m * t;
      if (q === 0) return domCase(rng, level);
      const inner = lin(m, n);
      const outer = sqrtAff(1, q);
      const { pieces } = solveLinearIneq(m, t);
      const total = fmt.linear(m, n + q);
      return {
        outer,
        inner,
        conditions: [
          {
            text: r`El radicando de la composición debe ser mayor o igual que cero: sustituye $${inner.tex('x')}$ en la función externa y reduce.`,
            math: r`${total} \geq 0`,
          },
        ],
        solve: {
          text:
            m > 0
              ? r`Despeja $x$.`
              : r`Despeja $x$. Al dividir entre $${m}$, que es negativo, la desigualdad **cambia de sentido**.`,
          math: r`x ${m > 0 ? '\\geq' : '\\leq'} ${t}`,
          ask: { prompt: r`¿Qué valor de $x$ es la frontera?`, answer: ans.num(t) },
        },
        pieces,
        hint: r`Reduce el radicando de la composición y exige que sea mayor o igual que cero.`,
        seconds: 90,
      };
    }
    case 'interna-raiz': {
      const a = rng.int(-4, 5);
      const outer = rng.bool() ? lin(rng.pick([2, 3, -2, 4]), rng.int(-5, 5)) : polyFn(Poly.of(rng.pick([1, 2]), 0, rng.intNZ(-4, 4)));
      return {
        outer,
        inner: sqrtAff(1, -a),
        conditions: [
          {
            text: r`La función externa acepta cualquier número real, así que no pone ninguna condición. La única restricción viene de la función interna, que es una raíz cuadrada: su radicando debe ser mayor o igual que cero.`,
            math: r`x ${fmt.signed(-a)} \geq 0`,
          },
        ],
        solve: {
          text: r`Despeja $x$.`,
          math: r`x \geq ${a}`,
          ask: { prompt: r`¿Qué valor de $x$ es la frontera?`, answer: ans.num(a) },
        },
        pieces: [piece(a, Infinity, true, false)],
        hint: r`Aunque la función externa no restrinja nada, la composición solo existe donde existe la función interna.`,
        seconds: 70,
      };
    }
    case 'recip-cuad': {
      const s = rng.int(1, 4);
      const k = rng.int(-3, 3);
      const p = s * s + k;
      const c = rng.pick([1, 2, 3, 4]);
      const inner = polyFn(Poly.of(1, 0, k));
      const outer = recipAff(c, 1, -p);
      const reduced = Poly.of(1, 0, -s * s).toLatex();
      return {
        outer,
        inner,
        conditions: [
          {
            text: r`El denominador de la composición no puede valer cero. Sustituye $${inner.tex('x')}$ en la función externa y reduce el denominador.`,
            math: r`${reduced} \neq 0`,
          },
        ],
        solve: {
          text: r`Resuelve $${reduced} = 0$: es una diferencia de cuadrados. Esos dos valores se excluyen del dominio.`,
          math: r`x^{2} = ${s * s} \;\Rightarrow\; x = \pm ${s}`,
          ask: { prompt: r`¿Cuáles valores de $x$ hacen cero el denominador?`, answer: ans.set([-s, s], { label: 'x' }) },
        },
        pieces: [piece(-Infinity, -s), piece(-s, s), piece(s, Infinity)],
        hint: r`Ahora hay dos valores prohibidos, no uno: $x^2$ toma el mismo valor en $x$ y en $-x$.`,
        seconds: 120,
      };
    }
    case 'raiz-cuad': {
      let r1 = 0;
      let r2 = 0;
      do {
        r1 = rng.int(-5, 3);
        r2 = rng.int(-3, 5);
      } while (r1 >= r2 || (r1 === 0 && r2 === 0));
      const lead = rng.pick([1, 1, -1]);
      const inner = polyFn(Poly.fromRoots([r1, r2], lead));
      const P = Poly.fromRoots([r1, r2], lead);
      const fact = r`${lead === -1 ? '-' : ''}(x ${fmt.signed(-r1)})(x ${fmt.signed(-r2)})`;
      return {
        outer: sqrtAff(1, 0),
        inner,
        conditions: [
          {
            text: r`El radicando debe ser mayor o igual que cero. Factoriza el radicando para estudiar su signo.`,
            math: r`${P.toLatex()} = ${fact} \geq 0`,
          },
        ],
        solve: {
          text:
            lead === 1
              ? r`El producto es cero en $x = ${r1}$ y $x = ${r2}$. Es positivo fuera de las raíces (la parábola abre hacia arriba) y negativo entre ellas, así que se cumple en los dos extremos.`
              : r`El producto es cero en $x = ${r1}$ y $x = ${r2}$. Con el signo menos la parábola abre hacia abajo: es positiva entre las raíces y negativa fuera de ellas.`,
          math: lead === 1 ? r`x \leq ${r1} \quad \text{o} \quad x \geq ${r2}` : r`${r1} \leq x \leq ${r2}`,
          ask: { prompt: r`¿Cuáles son los valores de $x$ donde el radicando vale cero?`, answer: ans.set([r1, r2], { label: 'x' }) },
        },
        pieces: lead === 1 ? [piece(-Infinity, r1, false, true), piece(r2, Infinity, true, false)] : [piece(r1, r2, true, true)],
        hint: r`Factoriza el radicando y analiza el signo en cada tramo; las raíces del radicando sí pertenecen al dominio.`,
        seconds: 140,
      };
    }
    case 'recip-raiz': {
      const a = rng.int(-3, 4);
      const p = rng.int(1, 3);
      const c = rng.pick([1, 2, 3, 4]);
      const x0 = a + p * p;
      return {
        outer: recipAff(c, 1, -p),
        inner: sqrtAff(1, -a),
        conditions: [
          {
            text: r`Hay dos condiciones. La función interna es una raíz: necesita $x ${fmt.signed(-a)} \geq 0$. Y el denominador de la composición no puede ser cero: $\sqrt{x ${fmt.signed(-a)}} - ${p} \neq 0$.`,
            math: r`x \geq ${a} \quad \text{y} \quad \sqrt{x ${fmt.signed(-a)}} \neq ${p}`,
          },
        ],
        solve: {
          text: r`Resuelve la ecuación $\sqrt{x ${fmt.signed(-a)}} = ${p}$ elevando al cuadrado: el valor que obtengas es el que hay que excluir.`,
          math: r`x ${fmt.signed(-a)} = ${p * p} \;\Rightarrow\; x = ${x0}`,
          ask: { prompt: r`¿Qué valor de $x$ hace cero el denominador?`, answer: ans.num(x0) },
        },
        pieces: [piece(a, x0, true, false), piece(x0, Infinity)],
        hint: r`Primero escribe lo que exige la raíz y después lo que exige el denominador; el dominio cumple las dos a la vez.`,
        seconds: 130,
      };
    }
    default: {
      const p = rng.int(1, 3);
      return {
        outer: sqrtAff(1, -p),
        inner: sqrtAff(1, 0),
        conditions: [
          {
            text: r`Hay dos condiciones. La raíz interna necesita $x \geq 0$. Y el radicando de la raíz externa debe ser no negativo: $\sqrt{x} - ${p} \geq 0$.`,
            math: r`x \geq 0 \quad \text{y} \quad \sqrt{x} \geq ${p}`,
          },
        ],
        solve: {
          text: r`Como los dos lados de $\sqrt{x} \geq ${p}$ son no negativos, puedes elevar al cuadrado sin cambiar el sentido. Esta condición ya incluye $x \geq 0$.`,
          math: r`x \geq ${p * p}`,
          ask: { prompt: r`¿Qué valor de $x$ es la frontera?`, answer: ans.num(p * p) },
        },
        pieces: [piece(p * p, Infinity, true, false)],
        hint: r`Primero qué exige la raíz de adentro, luego qué exige la de afuera; el dominio cumple las dos.`,
        seconds: 120,
      };
    }
  }
}

/** Comprueba numéricamente que `pieces` es el dominio de la expresión (autoverificación del generador). */
function assertDomain(exprEngine: string, pieces: Piece[]): void {
  for (let x = -14; x <= 14; x += 0.25) {
    let defined: boolean;
    try {
      defined = Number.isFinite(evaluate(exprEngine, { x }));
    } catch {
      defined = false;
    }
    if (defined !== inPieces(pieces, x)) {
      throw new Error(`Dominio incorrecto para ${exprEngine} en x = ${x}: ${piecesEx(pieces)}`);
    }
  }
}

function dominioProblem(rng: Rng, level: Level): Problem {
  const c = domCase(rng, level);
  const outerName: 'f' | 'g' = rng.bool() ? 'f' : 'g';
  const innerName = outerName === 'f' ? 'g' : 'f';
  const fn = outerName === 'f' ? c.outer : c.inner;
  const gn = outerName === 'f' ? c.inner : c.outer;
  const sym = symbolTex(outerName);
  const composite = c.outer.tex(c.inner.tex('x'));
  assertDomain(c.outer.ex(c.inner.ex('x')), c.pieces);
  return {
    variant: 'dominio',
    statement: r`Sean $f(x) = ${fn.tex('x')}$ y $g(x) = ${gn.tex('x')}$. Halla el dominio de $${sym}$. Escríbelo en notación de intervalos.`,
    answer: ans.interval(piecesEx(c.pieces)),
    answerLatex: piecesTex(c.pieces),
    seconds: c.seconds,
    hints: [
      r`El dominio de $${sym}$ está formado por los $x$ del dominio de la función interna, $${innerName}$, cuyo valor $${innerName}(x)$ sí pertenece al dominio de $${outerName}$.`,
      c.hint,
    ],
    solution: [
      step(
        r`Escribe la composición: sustituye $${innerName}(x)$ en $${outerName}$.`,
        r`(${sym})(x) = ${outerName}(${innerName}(x)) = ${composite}`,
      ),
      step(c.conditions[0].text, c.conditions[0].math),
      step(c.solve.text, c.solve.math, c.solve.ask),
      step(r`Escribe el conjunto de valores permitidos en notación de intervalos.`, r`\text{Dom}(${sym}) = ${piecesTex(c.pieces)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'transformaciones/composicion',

  lesson: {
    intro: r`**Componer** dos funciones es encadenarlas: el resultado de una se usa como entrada de la otra. Se escribe $(f \circ g)(x) = f(g(x))$ y se lee «$f$ de $g$ de $x$»: primero actúa $g$ (la de adentro) y después $f$. Sirve para describir procesos en etapas, y el orden cambia el resultado.`,

    visual: {
      text: r`La tabla de arriba sigue a $x$ a lo largo de la cadena. La primera fila es la entrada. La función interna $g(x) = \azul{x + 1}$ produce la fila \azul{azul}. Esa fila es la entrada de la función externa $f(x) = \verde{x^{2}}$, que produce la fila \verde{verde}. Todo junto:

$$(f \circ g)(x) = f(g(x)) = \verde{\left(\azul{x + 1}\right)^{2}}$$

En la segunda figura se comparan las dos órdenes con las mismas funciones. La curva \azul{azul} es $f(g(x)) = (x+1)^2$: la parábola de $x^2$ movida una unidad a la izquierda. La curva \rojo{roja} es $g(f(x)) = x^2 + 1$: la misma parábola subida una unidad. Son gráficas distintas, así que $f \circ g \neq g \circ f$.`,
      figures: [
        {
          figure: table({
            headers: [r`$x$`, r`$1$`, r`$2$`, r`$3$`, r`$4$`],
            rows: [
              [r`$g(x) = x + 1$`, r`$\azul{2}$`, r`$\azul{3}$`, r`$\azul{4}$`, r`$\azul{5}$`],
              [r`$f(g(x)) = (x+1)^2$`, r`$\verde{4}$`, r`$\verde{9}$`, r`$\verde{16}$`, r`$\verde{25}$`],
            ],
            alt: `Tabla con cuatro valores de equis, uno a cuatro. La fila de ge de equis vale dos, tres, cuatro y cinco. La fila de efe de ge de equis vale cuatro, nueve, dieciséis y veinticinco.`,
          }),
          caption: r`Cada valor de la fila \azul{azul} entra a $f$ y se eleva al cuadrado: $2 \to 4$, $3 \to 9$, $4 \to 16$, $5 \to 25$.`,
        },
        {
          figure: graph({
            x: [-5, 4],
            y: [-1, 12],
            fns: [
              { expr: '(x+1)^2', color: 'azul', label: r`f(g(x))` },
              { expr: 'x^2+1', color: 'rojo', label: r`g(f(x))` },
            ],
            alt: `Dos parábolas. La azul, con vértice en menos uno coma cero, es equis más uno al cuadrado. La roja, con vértice en cero coma uno, es equis al cuadrado más uno.`,
          }),
          caption: r`\azul{$f(g(x)) = (x+1)^2$} y \rojo{$g(f(x)) = x^2 + 1$}: el orden de la composición cambia la gráfica.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina una línea de producción con dos máquinas. Lo que sale de la primera entra directo a la segunda. Eso es componer funciones. ' +
        'Cuando decimos efe compuesta con ge, de equis, queremos decir: primero aplica ge a equis, y al resultado aplícale efe. Siempre se trabaja de adentro hacia afuera. ' +
        'Por ejemplo, si ge suma uno y efe eleva al cuadrado, entonces efe de ge de tres es: tres más uno, cuatro; y cuatro al cuadrado, dieciséis. ' +
        'Si cambias el orden, primero elevas tres al cuadrado, nueve, y luego sumas uno: diez. No es lo mismo. El orden importa. ' +
        'Y hay una condición más. Para que la composición exista, lo que sale de la primera máquina tiene que ser algo que la segunda acepte. ' +
        'Por eso, el dominio de la composición son los valores que la función de adentro acepta y cuyo resultado la función de afuera también acepta.',
      mnemonic: 'De adentro hacia afuera: la función que está pegada a la equis actúa primero.',
      selfTalk: '¿Cómo le explicarías a alguien, con una cadena de dos máquinas, por qué efe de ge de equis no es lo mismo que ge de efe de equis?',
    },

    reading: {
      text: r`**Definición.** Dadas dos funciones $f$ y $g$, la **composición** $f \circ g$ es la función
$$(f \circ g)(x) = f\big(g(x)\big).$$
Su dominio es el conjunto de los $x$ que están en el dominio de $g$ y para los cuales $g(x)$ está en el dominio de $f$:
$$\text{Dom}(f \circ g) = \{\, x \in \text{Dom}(g) \;:\; g(x) \in \text{Dom}(f) \,\}.$$

**Procedimiento para hallar la fórmula.**

1. Identifica la función interna (la que queda junto a $x$ en la notación $f \circ g$ es $g$).
2. Escribe $f$ reemplazando cada $x$ por la expresión completa de $g(x)$, entre paréntesis.
3. Desarrolla y reduce términos semejantes.

**Procedimiento para hallar el dominio.**

1. Escribe las condiciones del dominio de la función interna.
2. Escribe las condiciones que impone la función externa sobre $g(x)$ (radicando $\geq 0$, denominador $\neq 0$).
3. Resuelve y toma los $x$ que cumplen **todas** las condiciones.

**Notas.**

- En general $f \circ g \neq g \circ f$: la composición no es conmutativa.
- Calcula el dominio **antes** de simplificar. Por ejemplo, si $f(x) = x^2$ y $g(x) = \sqrt{x}$, entonces $(f \circ g)(x) = x$, pero su dominio es $[0, \infty)$ (el de $g$), no $\mathbb{R}$.
- La composición es asociativa: $(f \circ g) \circ h = f \circ (g \circ h)$.`,
      terms: [
        { term: 'Composición', def: r`Función $f \circ g$ que aplica primero $g$ y luego $f$: $(f \circ g)(x) = f(g(x))$.` },
        { term: 'Función interna', def: r`La que se evalúa primero: en $f(g(x))$ es $g$.` },
        { term: 'Función externa', def: r`La que se evalúa al final, sobre el resultado de la interna: en $f(g(x))$ es $f$.` },
      ],
    },

    kinesthetic: {
      activity: r`Las funciones son $f(x) = x^2$ y $g(x) = x + a$. Mueve el deslizador $a$ y observa las dos composiciones. Antes de mover, **predice**: cuando $a$ aumenta, ¿hacia dónde se mueve la curva azul $f(g(x))$? ¿Y la roja $g(f(x))$? Luego: 1) pon $a = 2$ y calcula a mano $f(g(1))$ y $g(f(1))$; compáralos con las lecturas. 2) Busca un valor de $a$ para el que las dos curvas coincidan. ¿Qué pasa en ese caso y por qué?`,
      explore: {
        params: [{ name: 'a', label: 'a', min: -3, max: 3, step: 1, value: 1 }],
        graph: graph({
          x: [-5, 5],
          y: [-2, 14],
          fns: [
            { expr: '(x+a)^2', color: 'azul', label: r`f(g(x))` },
            { expr: 'x^2+a', color: 'rojo', label: r`g(f(x))` },
          ],
          alt: `Dos parábolas que dependen de a: la azul es equis más a, al cuadrado; la roja es equis al cuadrado más a.`,
        }),
        readouts: [
          { label: r`$f(g(1)) = (1 + a)^2$`, expr: '(1+a)^2', decimals: 0 },
          { label: r`$g(f(1)) = 1 + a$`, expr: '1+a', decimals: 0 },
        ],
        prompt: r`La curva \azul{azul} se desplaza **horizontalmente**; la \rojo{roja} se desplaza **verticalmente**. Con $a = 0$ coinciden.`,
      },
    },

    formulas: [
      r`(f \circ g)(x) = f\big(g(x)\big)`,
      r`\text{Dom}(f \circ g) = \{\, x \in \text{Dom}(g) : g(x) \in \text{Dom}(f) \,\}`,
      r`f \circ g \neq g \circ f \quad \text{(en general)}`,
    ],

    mistakes: [
      {
        wrong: r`$(f \circ g)(2) = g(f(2))$`,
        right: r`$(f \circ g)(2) = f(g(2))$`,
        why: r`Se invierte el orden. En $f \circ g$ la función de adentro es $g$, la que está junto a la $x$. Lee la notación como «$f$ de $g$ de $x$».`,
      },
      {
        wrong: r`$(f \circ g)(x) = f(x) \cdot g(x)$`,
        right: r`$(f \circ g)(x) = f\big(g(x)\big)$`,
        why: r`Componer no es multiplicar: no se multiplican los valores de $f$ y $g$, sino que la salida de $g$ se usa como entrada de $f$.`,
      },
      {
        wrong: r`Con $f(x) = x^2$ y $g(x) = \sqrt{x}$: $(f \circ g)(x) = x$, dominio $\mathbb{R}$.`,
        right: r`$(f \circ g)(x) = x$, pero el dominio es $[0, \infty)$.`,
        why: r`El dominio se determina antes de simplificar: $x$ debe estar en el dominio de $g(x) = \sqrt{x}$, o sea $x \geq 0$.`,
      },
    ],

    realWorld: r`Los procesos en cadena son composiciones: el precio con descuento y luego con impuesto, la conversión de grados Celsius a Fahrenheit y después a Kelvin, o una función de costo que depende de otra función de producción.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'tabla':
        return tablaProblem(rng, level);
      case 'formula':
        return formulaProblem(rng, level);
      case 'dominio':
        return dominioProblem(rng, level);
      default:
        return evaluarProblem(rng, level);
    }
  },
});

