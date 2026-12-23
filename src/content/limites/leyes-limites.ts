/**
 * Leyes de los límites y sustitución directa.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, Poly, gcd } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { f, limAns, limTex, substPoly } from './_limites-a';

const VARIANTS = ['dadas-f-g', 'polinomio', 'racional', 'con-raiz', 'sustituir-o-no'] as const;
type Variant = (typeof VARIANTS)[number];

const P = fmt.paren;

/* -------------------------------------------------------------------------- */
/*  Variante 1: límites de f y g dados                                         */
/* -------------------------------------------------------------------------- */

interface Form {
  key: string;
  min: Level;
  brackets: boolean;
  stmt: (c: number, d: number) => string;
  split: (LF: string, LG: string, c: number, d: number) => string;
  subst: (A: number, B: number, c: number, d: number) => string;
  /** Aritmética intermedia (LaTeX) o null si no hace falta. */
  mid: (A: number, B: number, c: number, d: number) => string | null;
  val: (A: number, B: number, c: number, d: number) => Frac | null;
  ex: (A: number, B: number, c: number, d: number) => string;
  law: string;
}

const SQUARES = [1, 4, 9, 16, 25];

const FORMS: Form[] = [
  {
    key: 'suma', min: 1, brackets: true, law: 'ley de la suma',
    stmt: () => r`f(x) + g(x)`,
    split: (LF, LG) => r`${LF} + ${LG}`,
    subst: (A, B) => r`${A} + ${P(B)}`,
    mid: () => null,
    val: (A, B) => f(A + B),
    ex: (A, B) => `(${A}) + (${B})`,
  },
  {
    key: 'combo', min: 1, brackets: true, law: 'ley de la suma/resta y la del múltiplo constante',
    stmt: (c, d) => r`${c}f(x) - ${d}g(x)`,
    split: (LF, LG, c, d) => r`${c} \cdot ${LF} - ${d} \cdot ${LG}`,
    subst: (A, B, c, d) => r`${c} \cdot ${P(A)} - ${d} \cdot ${P(B)}`,
    mid: (A, B, c, d) => r`${c * A} - ${P(d * B)}`,
    val: (A, B, c, d) => f(c * A - d * B),
    ex: (A, B, c, d) => `${c}*(${A}) - ${d}*(${B})`,
  },
  {
    key: 'producto', min: 2, brackets: true, law: 'ley del producto',
    stmt: () => r`f(x) \cdot g(x)`,
    split: (LF, LG) => r`${LF} \cdot ${LG}`,
    subst: (A, B) => r`${P(A)} \cdot ${P(B)}`,
    mid: () => null,
    val: (A, B) => f(A * B),
    ex: (A, B) => `(${A})*(${B})`,
  },
  {
    key: 'potencia', min: 2, brackets: true, law: 'ley de la potencia y la del múltiplo constante',
    stmt: (c) => r`[f(x)]^{2} + ${c}g(x)`,
    split: (LF, LG, c) => r`\left(${LF}\right)^{2} + ${c} \cdot ${LG}`,
    subst: (A, B, c) => r`${P(A)}^{2} + ${c} \cdot ${P(B)}`,
    mid: (A, B, c) => r`${A * A} ${fmt.signed(c * B)}`,
    val: (A, B, c) => f(A * A + c * B),
    ex: (A, B, c) => `(${A})^2 + ${c}*(${B})`,
  },
  {
    key: 'cociente', min: 2, brackets: false, law: 'ley del cociente (el límite del denominador no es cero)',
    stmt: () => r`\frac{f(x)}{g(x)}`,
    split: (LF, LG) => r`\frac{${LF}}{${LG}}`,
    subst: (A, B) => r`\frac{${A}}{${B}}`,
    mid: () => null,
    val: (A, B) => (Math.abs(B) < 2 ? null : f(A, B)),
    ex: (A, B) => `(${A})/(${B})`,
  },
  {
    key: 'cociente-compuesto', min: 3, brackets: false, law: 'leyes del cociente, la suma y el múltiplo constante',
    stmt: (c) => r`\frac{${c}f(x) + g(x)}{f(x) - g(x)}`,
    split: (LF, LG, c) => r`\frac{${c} \cdot ${LF} + ${LG}}{${LF} - ${LG}}`,
    subst: (A, B, c) => r`\frac{${c} \cdot ${P(A)} + ${P(B)}}{${P(A)} - ${P(B)}}`,
    mid: (A, B, c) => r`\frac{${c * A + B}}{${A - B}}`,
    val: (A, B, c) => (Math.abs(A - B) < 2 ? null : f(c * A + B, A - B)),
    ex: (A, B, c) => `(${c}*(${A}) + (${B}))/((${A}) - (${B}))`,
  },
  {
    key: 'raiz', min: 3, brackets: false, law: 'ley de la raíz y la de la suma',
    stmt: () => r`\sqrt{f(x) + g(x)}`,
    split: (LF, LG) => r`\sqrt{${LF} + ${LG}}`,
    subst: (A, B) => r`\sqrt{${A} + ${P(B)}}`,
    mid: (A, B) => r`\sqrt{${A + B}}`,
    val: (A, B) => (SQUARES.includes(A + B) ? f(Math.round(Math.sqrt(A + B))) : null),
    ex: (A, B) => `sqrt((${A}) + (${B}))`,
  },
  {
    key: 'cubo', min: 3, brackets: true, law: 'leyes de la potencia, el producto y la resta',
    stmt: () => r`[f(x)]^{3} - f(x)\,g(x)`,
    split: (LF, LG) => r`\left(${LF}\right)^{3} - ${LF} \cdot ${LG}`,
    subst: (A, B) => r`${P(A)}^{3} - ${P(A)} \cdot ${P(B)}`,
    mid: (A, B) => r`${A ** 3} - ${P(A * B)}`,
    val: (A, B) => f(A ** 3 - A * B),
    ex: (A, B) => `(${A})^3 - (${A})*(${B})`,
  },
];

function dadasFG(rng: Rng, level: Level): Problem {
  const pool = FORMS.filter((fm) =>
    level === 1 ? fm.min === 1 : level === 2 ? fm.min === 2 || fm.key === 'combo' : fm.min === 3 || fm.key === 'potencia' || fm.key === 'cociente',
  );
  for (let i = 0; i < 300; i++) {
    const form = rng.pick(pool);
    const a = rng.int(-3, 4);
    const range = level === 1 ? 6 : level === 2 ? 5 : 6;
    const A = rng.intNZ(-range, range);
    const B = rng.intNZ(-range, range);
    const c = rng.int(2, 5);
    const d = rng.int(2, 5);
    const val = form.val(A, B, c, d);
    if (!val || val.isZero() || Math.abs(val.toNumber()) > 90) continue;
    if (level === 1 && A === B) continue;
    const LF = limTex('x', a, 'f(x)');
    const LG = limTex('x', a, 'g(x)');
    const expr = form.brackets ? r`\left[ ${form.stmt(c, d)} \right]` : form.stmt(c, d);
    const mid = form.mid(A, B, c, d);
    const Ltex = fmt.num(val);
    return {
      variant: 'dadas-f-g',
      statement: r`Se sabe que $${LF} = ${A}$ y $${LG} = ${B}$. Calcula $\lim_{x \to ${a}} ${expr}$. Escribe el resultado como entero o fracción simplificada.`,
      answer: limAns(val),
      oracle: { kind: 'value', expr: form.ex(A, B, c, d) },
      seconds: level === 1 ? 45 : 70,
      hints: [
        r`Como los límites de $f$ y de $g$ existen, el límite de la expresión se calcula reemplazando cada límite por su valor, siguiendo la estructura de la expresión.`,
        form.key === 'cociente' || form.key === 'cociente-compuesto'
          ? r`Antes de dividir, verifica que el límite del denominador no sea $0$.`
          : r`Cuida los signos al sustituir los números negativos: escríbelos entre paréntesis.`,
      ],
      solution: [
        step(
          r`Los dos límites existen, así que puedes aplicar la ${form.law}: el límite de la expresión se obtiene operando con los límites de $f$ y de $g$.`,
          r`\lim_{x \to ${a}} ${expr} = ${form.split(LF, LG, c, d)}`,
        ),
        step(
          r`Sustituye los valores conocidos de los límites.`,
          mid ? r`= ${form.subst(A, B, c, d)} = ${mid}` : r`= ${form.subst(A, B, c, d)}`,
        ),
        step(
          r`Calcula${val.isInt() ? '' : ' y simplifica la fracción'}.`,
          r`= ${Ltex}`,
          { prompt: r`¿Cuánto vale el límite?`, answer: limAns(val) },
        ),
      ],
    };
  }
  throw new Error('leyes-limites: no se pudo generar dadas-f-g');
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: polinomios                                                     */
/* -------------------------------------------------------------------------- */

function polinomio(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 200; i++) {
    const a = level === 1 ? rng.int(1, 4) : rng.intNZ(-4, 4);
    const deg = level === 1 ? 2 : 3;
    const coefs: number[] = [];
    for (let k = deg; k >= 0; k--) coefs.push(k === deg ? rng.intNZ(-3, 4) : rng.int(-5, 5));
    const p = Poly.of(...coefs);
    const val = p.eval(a);
    if (val.isZero() || Math.abs(val.toNumber()) > 150 || p.degree !== deg) continue;
    if (p.coefs().filter((c) => !c.isZero()).length < 3) continue;
    // Forma de presentación: expandida o producto de binomios (nivel 2+).
    let shown = p.toLatex();
    let exprStr = p.toExpr();
    let valueStr = substPoly(p, a);
    let finalPoly = p;
    if (level >= 2 && rng.bool(0.5)) {
      const m = rng.intNZ(-3, 3);
      const n = rng.intNZ(-5, 5);
      const q = rng.intNZ(-3, 3);
      const s = rng.intNZ(-5, 5);
      const prod = Poly.of(m, n).mul(Poly.of(q, s));
      const v = prod.eval(a);
      if (v.isZero() || Math.abs(v.toNumber()) > 150) continue;
      shown = r`(${fmt.linear(m, n)})(${fmt.linear(q, s)})`;
      exprStr = `(${Poly.of(m, n).toExpr()})*(${Poly.of(q, s).toExpr()})`;
      valueStr = r`(${substPoly(Poly.of(m, n), a)})(${substPoly(Poly.of(q, s), a)})`;
      finalPoly = prod;
    }
    const L = finalPoly.eval(a);
    const lead = finalPoly.degree;
    const leadTerm = finalPoly.coef(lead).mul(Frac.of(a).pow(lead));
    return {
      variant: 'polinomio',
      statement: r`Calcula $\lim_{x \to ${a}} \left( ${shown} \right)$.`,
      answer: limAns(L),
      oracle: { kind: 'limit', f: exprStr, at: a },
      seconds: level === 1 ? 35 : 60,
      hints: [
        r`Un polinomio (o un producto de polinomios) se puede evaluar directamente: aplica las leyes de la suma, el producto y las potencias, y sustituye $x = ${a}$.`,
        r`Escribe los valores negativos entre paréntesis al sustituir, sobre todo antes de elevarlos a una potencia.`,
      ],
      solution: [
        step(
          r`Las leyes de la suma, del múltiplo constante, del producto y de la potencia (junto con $\lim_{x \to ${a}} x = ${a}$) permiten calcular el límite de un polinomio sustituyendo.`,
          r`\lim_{x \to ${a}} P(x) = P(${a})`,
        ),
        step(r`Sustituye $x = ${a}$.`, r`= ${valueStr}`),
        ...(shown === finalPoly.toLatex()
          ? [
              step(
                r`Evalúa primero la potencia de mayor grado y su coeficiente.`,
                r`${fmt.num(finalPoly.coef(lead))} \cdot ${P(a)}^{${lead}} = ${fmt.num(leadTerm)}`,
                { prompt: r`¿Cuánto vale el término de mayor grado, $${fmt.num(finalPoly.coef(lead))}\cdot ${P(a)}^{${lead}}$?`, answer: limAns(leadTerm) },
              ),
            ]
          : []),
        step(r`Termina la aritmética.`, r`= ${fmt.num(L)}`, shown === finalPoly.toLatex() ? undefined : { prompt: r`¿Cuánto vale el límite?`, answer: limAns(L) }),
      ],
    };
  }
  throw new Error('leyes-limites: no se pudo generar polinomio');
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: funciones racionales                                           */
/* -------------------------------------------------------------------------- */

function racional(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 300; i++) {
    const a = rng.intNZ(-4, 4);
    const nd = level === 1 ? 1 : level === 2 ? rng.pick([1, 2]) : 2;
    const dd = level === 1 ? 1 : level === 2 ? (nd === 2 ? 1 : 2) : 2;
    const mk = (deg: number): Poly => Poly.of(...Array.from({ length: deg + 1 }, (_, k) => (k === 0 ? rng.intNZ(-3, 3) : rng.int(-5, 5))));
    const N = mk(nd);
    const D = mk(dd);
    if (N.degree !== nd || D.degree !== dd) continue;
    const nv = N.eval(a);
    const dv = D.eval(a);
    if (dv.isZero() || nv.isZero() || Math.abs(dv.toNumber()) < 2) continue;
    const L = nv.div(dv);
    if (Math.abs(nv.toNumber()) > 80 || Math.abs(dv.toNumber()) > 80) continue;
    if (L.isInt() && rng.bool(0.5)) continue;
    const NL = N.toLatex();
    const DL = D.toLatex();
    return {
      variant: 'racional',
      statement: r`Calcula $\lim_{x \to ${a}} \frac{${NL}}{${DL}}$. Escribe el resultado como entero o fracción simplificada.`,
      answer: limAns(L),
      oracle: { kind: 'limit', f: `(${N.toExpr()})/(${D.toExpr()})`, at: a },
      seconds: level === 1 ? 50 : 80,
      hints: [
        r`Primero sustituye $x = ${a}$ en el denominador: si no da $0$, la ley del cociente permite sustituir en toda la fracción.`,
        r`Calcula el numerador y el denominador por separado y al final simplifica la fracción.`,
      ],
      solution: [
        step(
          r`Revisa el denominador en $x = ${a}$. Si no es $0$, el límite del cociente es el cociente de los límites.`,
          r`\text{denominador: } ${substPoly(D, a)} = ${fmt.num(dv)}`,
          { prompt: r`¿Cuánto vale el denominador en $x = ${a}$?`, answer: limAns(dv) },
        ),
        step(r`Como es distinto de $0$, se puede sustituir. Calcula el numerador.`, r`\text{numerador: } ${substPoly(N, a)} = ${fmt.num(nv)}`, {
          prompt: r`¿Cuánto vale el numerador en $x = ${a}$?`,
          answer: limAns(nv),
        }),
        step(
          r`Divide y simplifica.`,
          nv.div(dv).isInt() || gcd(Math.abs(nv.toNumber()), Math.abs(dv.toNumber())) === 1
            ? r`\lim_{x \to ${a}} \frac{${NL}}{${DL}} = \frac{${fmt.num(nv)}}{${fmt.num(dv)}} = ${fmt.num(L)}`
            : r`\frac{${fmt.num(nv)}}{${fmt.num(dv)}} = ${fmt.num(L)}`,
        ),
      ],
    };
  }
  throw new Error('leyes-limites: no se pudo generar racional');
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: radicales                                                      */
/* -------------------------------------------------------------------------- */

function conRaiz(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 300; i++) {
    const kind = rng.pick(level === 1 ? ['sqrt', 'sqrt-mult'] : level === 2 ? ['sqrt', 'sqrt-mult', 'cociente'] : ['sqrt-mult', 'cociente', 'cubica', 'sqrt-cuad']);
    const s = rng.int(2, 6);
    const a = rng.intNZ(-5, 6);
    if (kind === 'sqrt') {
      // sqrt(p x + q) con p a + q = s²
      const p = rng.intNZ(-3, 4);
      const q = s * s - p * a;
      if (Math.abs(q) > 30) continue;
      const rad = fmt.linear(p, q);
      return mkRoot(a, r`\sqrt{${rad}}`, `sqrt(${Poly.of(p, q).toExpr()})`, f(s), [
        step(r`Sustituye $x = ${a}$ dentro de la raíz.`, r`\lim_{x \to ${a}} \sqrt{${rad}} = \sqrt{${substPoly(Poly.of(p, q), a)}} = \sqrt{${s * s}}`, {
          prompt: r`¿Cuánto vale el radicando en $x = ${a}$?`,
          answer: ans.num(s * s),
        }),
      ], r`La ley de la raíz permite pasar el límite dentro de la raíz, siempre que el radicando tenga límite positivo.`);
    }
    if (kind === 'sqrt-mult') {
      // (u x + v) sqrt(x + c), a + c = s²
      const c = s * s - a;
      if (Math.abs(c) > 30) continue;
      const u = rng.intNZ(-3, 3);
      const v = rng.intNZ(-5, 5);
      const lin = u * a + v;
      if (Math.abs(lin) < 2) continue;
      const val = f(lin * s);
      if (Math.abs(val.toNumber()) > 80) continue;
      return mkRoot(a, r`(${fmt.linear(u, v)})\sqrt{${fmt.linear(1, c)}}`, `(${Poly.of(u, v).toExpr()})*sqrt(${Poly.of(1, c).toExpr()})`, val, [
        step(r`Sustituye $x = ${a}$ en cada factor (ley del producto).`, r`(${substPoly(Poly.of(u, v), a)})\sqrt{${substPoly(Poly.of(1, c), a)}} = ${P(lin)}\sqrt{${s * s}}`, {
          prompt: r`¿Cuánto vale el primer factor en $x = ${a}$?`,
          answer: ans.num(lin),
        }),
        step(r`Calcula la raíz y multiplica.`, r`${P(lin)} \cdot ${s} = ${lin * s}`),
      ], r`Usa la ley del producto: el límite del producto es el producto de los límites, y la ley de la raíz para el factor con radical.`);
    }
    if (kind === 'sqrt-cuad') {
      // sqrt(x² + k) con a² + k = s²
      const k = s * s - a * a;
      if (k === 0 || Math.abs(k) > 30 || a === 0) continue;
      return mkRoot(a, r`\sqrt{${fmt.quadratic(1, 0, k)}}`, `sqrt(${Poly.of(1, 0, k).toExpr()})`, f(s), [
        step(r`Sustituye $x = ${a}$ dentro de la raíz.`, r`\sqrt{${P(a)}^{2} ${fmt.signed(k)}} = \sqrt{${a * a} ${fmt.signed(k)}} = \sqrt{${s * s}}`, {
          prompt: r`¿Cuánto vale el radicando en $x = ${a}$?`,
          answer: ans.num(s * s),
        }),
      ], r`La ley de la raíz permite sustituir dentro del radical, porque el radicando tiene límite positivo.`);
    }
    if (kind === 'cociente') {
      // (sqrt(x + c) + d)/(x + e)
      const c = s * s - a;
      const d = rng.intNZ(-4, 4);
      const e = rng.intNZ(-6, 6);
      const den = a + e;
      if (Math.abs(c) > 30 || den === 0) continue;
      const val = f(s + d, den);
      if (val.isZero() || Math.abs(val.toNumber()) > 20) continue;
      const num = r`\sqrt{${fmt.linear(1, c)}} ${fmt.signed(d)}`;
      return mkRoot(a, r`\frac{${num}}{${fmt.linear(1, e)}}`, `(sqrt(${Poly.of(1, c).toExpr()}) + (${d}))/(${Poly.of(1, e).toExpr()})`, val, [
        step(r`Verifica que el denominador no se anule en $x = ${a}$.`, r`${a} ${fmt.signed(e)} = ${den}`, {
          prompt: r`¿Cuánto vale el denominador en $x = ${a}$?`,
          answer: ans.num(den),
        }),
        step(r`Sustituye en el numerador: la raíz se calcula con $x = ${a}$.`, r`\frac{\sqrt{${a} ${fmt.signed(c)}} ${fmt.signed(d)}}{${den}} = \frac{\sqrt{${s * s}} ${fmt.signed(d)}}{${den}} = \frac{${s + d}}{${den}}`),
      ], r`Como el denominador no se anula, la ley del cociente permite sustituir; en el numerador se aplica la ley de la raíz.`);
    }
    // raíz cúbica de p x + q, con p a + q = t³
    const t = rng.pick([-3, -2, -1, 1, 2, 3]);
    const p = rng.intNZ(-3, 4);
    const q = t ** 3 - p * a;
    if (Math.abs(q) > 40) continue;
    const rad = fmt.linear(p, q);
    return mkRoot(a, r`\sqrt[3]{${rad}}`, `root(3, ${Poly.of(p, q).toExpr()})`, f(t), [
      step(r`Sustituye $x = ${a}$ dentro de la raíz cúbica.`, r`\sqrt[3]{${substPoly(Poly.of(p, q), a)}} = \sqrt[3]{${t ** 3}}`, {
        prompt: r`¿Cuánto vale el radicando en $x = ${a}$?`,
        answer: ans.num(t ** 3),
      }),
    ], r`La ley de la raíz $n$-ésima permite sustituir dentro del radical; con índice impar el radicando puede ser negativo.`);
  }
  throw new Error('leyes-limites: no se pudo generar con-raiz');
}

function mkRoot(a: number, body: string, exprStr: string, val: Frac, mid: ReturnType<typeof step>[], first: string): Problem {
  return {
    variant: 'con-raiz',
    statement: r`Calcula $\lim_{x \to ${a}} ${body}$. Escribe el resultado como entero o fracción simplificada.`,
    answer: limAns(val),
    oracle: { kind: 'limit', f: exprStr, at: a },
    seconds: 75,
    hints: [
      r`Comprueba que, al sustituir $x = ${a}$, el denominador (si lo hay) no es $0$ y el radicando es un número para el que la raíz está definida.`,
      r`Calcula primero lo que queda dentro de la raíz: debe dar un cuadrado perfecto (o un cubo perfecto si la raíz es cúbica).`,
    ],
    solution: [
      step(first),
      ...mid,
      step(r`El límite vale:`, r`\lim_{x \to ${a}} ${body} = ${fmt.num(val)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 5: ¿se puede sustituir?                                           */
/* -------------------------------------------------------------------------- */

function sustituirONo(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 300; i++) {
    const a = rng.intNZ(-4, 4);
    const indet = rng.bool();
    let N: Poly;
    let D: Poly;
    let L: Frac;
    if (indet) {
      const m = rng.intNZ(-3, 3);
      const n = rng.intNZ(-5, 5);
      const pp = rng.intNZ(-3, 3);
      const q = rng.intNZ(-5, 5);
      const u = Poly.of(1, -a);
      N = level === 1 ? u.mul(Poly.of(1, n)) : u.mul(Poly.of(m, n));
      D = level === 1 ? u.mul(Poly.of(1, q)) : u.mul(Poly.of(pp, q));
      const nn = N.eval(a);
      void nn;
      const nl = level === 1 ? a + n : m * a + n;
      const dl = level === 1 ? a + q : pp * a + q;
      if (nl === 0 || dl === 0) continue;
      L = f(nl, dl);
      if (L.equals(1) || L.isZero()) continue;
    } else {
      const mk = (deg: number): Poly => Poly.of(...Array.from({ length: deg + 1 }, (_, k) => (k === 0 ? rng.intNZ(-3, 3) : rng.int(-5, 5))));
      N = mk(level === 1 ? 1 : rng.pick([1, 2]));
      D = mk(level === 1 ? 1 : rng.pick([1, 2]));
      const nv = N.eval(a);
      const dv = D.eval(a);
      if (dv.isZero() || nv.isZero() || Math.abs(dv.toNumber()) < 2 || Math.abs(nv.toNumber()) > 60 || Math.abs(dv.toNumber()) > 60) continue;
      L = nv.div(dv);
    }
    if (N.degree < 1 || D.degree < 1) continue;
    const nv = N.eval(a);
    const dv = D.eval(a);
    const Ltex = fmt.num(L);
    const zero = r`Al sustituir se obtiene $\frac{0}{0}$: todavía no se puede concluir y hay que transformar la expresión`;
    const options = indet
      ? [
          zero,
          r`El límite es $0$, porque el numerador vale $0$`,
          r`El límite no existe, porque el denominador vale $0$`,
          r`El límite es $1$, porque $\frac{0}{0} = 1$`,
        ]
      : [
          r`Se puede sustituir directamente y el límite es $${Ltex}$`,
          zero,
          r`El límite no existe`,
          r`El límite es $${fmt.num(L.neg())}$`,
        ];
    return {
      variant: 'sustituir-o-no',
      statement: r`Considera $\lim_{x \to ${a}} \frac{${N.toLatex()}}{${D.toLatex()}}$. ¿Qué afirmación es correcta?`,
      answer: ans.choice(options, 0),
      seconds: 60,
      hints: [
        r`Sustituye $x = ${a}$ en el numerador y en el denominador por separado.`,
        r`Si el denominador no se anula, el límite se obtiene por sustitución. Si se anulan los dos, la expresión es indeterminada.`,
      ],
      solution: [
        step(r`Sustituye $x = ${a}$ en el denominador.`, r`${substPoly(D, a)} = ${fmt.num(dv)}`, {
          prompt: r`¿Cuánto vale el denominador en $x = ${a}$?`,
          answer: limAns(dv),
        }),
        step(r`Sustituye $x = ${a}$ en el numerador.`, r`${substPoly(N, a)} = ${fmt.num(nv)}`, {
          prompt: r`¿Cuánto vale el numerador en $x = ${a}$?`,
          answer: limAns(nv),
        }),
        step(
          indet
            ? r`Salió $\frac{0}{0}$: es una **forma indeterminada**. No significa que el límite valga $0$, ni $1$, ni que no exista; hay que simplificar la expresión (por ejemplo, factorizando) y volver a calcular. Aquí el límite sí existe y vale $${Ltex}$, pero se necesita ese paso extra.`
            : r`El denominador no es $0$, así que la ley del cociente permite sustituir: el límite es el cociente de los valores.`,
          indet ? r`\frac{0}{0}\ \text{(indeterminado)}` : r`\frac{${fmt.num(nv)}}{${fmt.num(dv)}} = ${Ltex}`,
        ),
      ],
    };
  }
  throw new Error('leyes-limites: no se pudo generar sustituir-o-no');
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'limites/leyes-limites',

  lesson: {
    intro: r`Las **leyes de los límites** permiten calcular el límite de una suma, un producto, un cociente, una potencia o una raíz a partir de los límites de sus partes. Gracias a ellas, en polinomios, funciones racionales (con denominador distinto de cero) y raíces el límite se obtiene simplemente **sustituyendo**: $\lim_{x \to a} f(x) = f(a)$. Cuando la sustitución da $\frac{0}{0}$ no se puede concluir, y hay que transformar la expresión primero.`,

    visual: {
      text: r`En la primera gráfica, la recta \naranja{naranja} es $f$ y se acerca a \naranja{3} cuando $x \to 2$; la recta \verde{verde} es $g$ y se acerca a \verde{1}. Su suma, la recta \azul{azul}, se acerca a \azul{4}: justo $3 + 1$. Eso es la ley de la suma: el límite de la suma es la suma de los límites.

La tabla resume las leyes con el mismo código de colores: cada \azul{resultado} se arma con los \naranja{límites} de las partes. La última gráfica muestra por qué sustituir funciona: la curva \azul{azul} no tiene huecos ni saltos en $x = 2$, así que al acercarte llegas exactamente a la altura \rojo{$f(2)$}.`,
      figures: [
        {
          figure: graph({
            x: [-1, 5],
            y: [-1, 7],
            equalAspect: true,
            grid: true,
            fns: [
              { expr: 'x + 1', color: 'naranja', label: r`f` },
              { expr: '2 - x/2', color: 'verde', label: r`g` },
              { expr: 'x/2 + 3', color: 'azul', label: r`f + g` },
            ],
            points: [
              { x: 2, y: 3, color: 'naranja' },
              { x: 2, y: 1, color: 'verde' },
              { x: 2, y: 4, color: 'azul' },
            ],
            vlines: [{ at: 2, dashed: true, color: 'gris' }],
            alt: `Tres rectas: f naranja que pasa por el punto dos coma tres, g verde que pasa por dos coma uno y la suma azul que pasa por dos coma cuatro, todas sobre la recta vertical punteada x igual a dos.`,
          }),
          caption: r`Cuando $x \to 2$: \naranja{$f \to 3$}, \verde{$g \to 1$} y \azul{$f + g \to 4 = 3 + 1$}.`,
        },
        {
          figure: table({
            headers: [r`Ley`, r`Fórmula (si los límites de $f$ y $g$ existen)`],
            rows: [
              [r`Suma / resta`, r`$\lim (f \pm g) = \naranja{\lim f} \pm \verde{\lim g}$`],
              [r`Múltiplo`, r`$\lim (c\,f) = c \cdot \naranja{\lim f}$`],
              [r`Producto`, r`$\lim (f \cdot g) = \naranja{\lim f} \cdot \verde{\lim g}$`],
              [r`Cociente`, r`$\lim \frac{f}{g} = \frac{\naranja{\lim f}}{\verde{\lim g}}$ si $\lim g \neq 0$`],
              [r`Potencia y raíz`, r`$\lim [f]^n = (\naranja{\lim f})^n$ ; $\lim \sqrt[n]{f} = \sqrt[n]{\naranja{\lim f}}$`],
            ],
            alt: `Tabla con las leyes de los límites: suma y resta, múltiplo constante, producto, cociente, potencia y raíz.`,
          }),
          caption: r`Cada ley dice que el límite «entra» en la operación; en el cociente se exige que el límite del denominador no sea $0$.`,
        },
        {
          figure: graph({
            x: [-1, 5],
            y: [-1, 7],
            equalAspect: true,
            grid: true,
            fns: [{ expr: '(x - 1)^2 + 2', color: 'azul' }],
            points: [{ x: 2, y: 3, color: 'rojo' }],
            vlines: [{ at: 2, dashed: true, color: 'gris' }],
            alt: `Parábola azul continua, sin huecos ni saltos, que pasa por el punto rojo dos coma tres.`,
          }),
          caption: r`Para $f(x) = (x - 1)^2 + 2$ la curva no se interrumpe en $x = 2$: $\lim_{x \to 2} f(x) = f(2) = \rojo{3}$.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que conoces a dónde se dirigen dos funciones, f y g, cuando equis se acerca a un número. Las leyes de los límites dicen que puedes combinar esas respuestas de la misma manera que combinas las funciones. ' +
        'Si f se acerca a tres y g se acerca a uno, entonces f más g se acerca a cuatro. Si multiplicas, el producto se acerca a tres por uno. Si elevas al cuadrado, se acerca a tres al cuadrado. ' +
        'Con una sola advertencia: al dividir, el límite del denominador no puede ser cero. ' +
        'De aquí sale un atajo muy útil. En un polinomio, o en una fracción cuyo denominador no se anula, basta sustituir el valor de equis y calcular. ' +
        'Pero ojo: si al sustituir salen cero entre cero, eso no es una respuesta. Es una señal de que tienes que transformar la expresión antes de decidir. ' +
        'Primero sustituye. Si el denominador se anula junto con el numerador, cambia de método.',
      mnemonic: 'Primero sustituye; si sale cero entre cero, todavía no terminaste.',
      selfTalk: 'Explica por qué sustituir funciona en un polinomio y qué significa que al sustituir salga cero entre cero.',
    },

    reading: {
      text: r`**Leyes de los límites.** Sean $c$ una constante, $n$ un entero positivo y $f$, $g$ funciones tales que $\lim_{x \to a} f(x) = L$ y $\lim_{x \to a} g(x) = M$ existen. Entonces:

1. $\lim_{x \to a} [f(x) \pm g(x)] = L \pm M$.
2. $\lim_{x \to a} [c\, f(x)] = c\,L$.
3. $\lim_{x \to a} [f(x)\, g(x)] = L\,M$.
4. $\lim_{x \to a} \frac{f(x)}{g(x)} = \frac{L}{M}$, siempre que $M \neq 0$.
5. $\lim_{x \to a} [f(x)]^n = L^n$.
6. $\lim_{x \to a} \sqrt[n]{f(x)} = \sqrt[n]{L}$, si $L > 0$ cuando $n$ es par (con $n$ impar basta que exista).
7. $\lim_{x \to a} c = c$ y $\lim_{x \to a} x = a$.

**Sustitución directa.** De las leyes se sigue que, si $f$ es un polinomio o una función racional, y $a$ pertenece a su dominio, entonces $\lim_{x \to a} f(x) = f(a)$. Con raíces también vale; si la raíz es de índice par, pide además que lo de adentro sea positivo en $a$.

**Procedimiento.**

1. Sustituye $x = a$ en la expresión.
2. Si el resultado es un número (denominador distinto de $0$ y raíces definidas), ese número es el límite.
3. Si el resultado es $\frac{0}{0}$, la sustitución no decide: hay que transformar la expresión (temas siguientes).

**Notas.**

- $\frac{0}{0}$ es una **forma indeterminada**: no vale $0$, ni $1$, ni significa que el límite no exista.
- Escribe los valores negativos entre paréntesis al sustituir: $(-2)^2 = 4$, pero $-2^2 = -4$.`,
      terms: [
        { term: 'Sustitución directa', def: r`Calcular $\lim_{x \to a} f(x)$ evaluando $f(a)$; es válida en los polinomios y en las funciones racionales y raíces definidas en $a$ (si la raíz es de índice par, con lo de adentro positivo en $a$).` },
        { term: 'Forma indeterminada', def: r`Expresión como $\frac{0}{0}$ que aparece al sustituir y que no determina por sí sola el valor del límite.` },
      ],
    },

    kinesthetic: {
      activity: r`Juega con las dos funciones de la exploración: $f$ (\naranja{naranja}) y $g$ (\verde{verde}) cumplen $\lim_{x \to 2} f(x) = p$ y $\lim_{x \to 2} g(x) = q$. **1)** Antes de mover los deslizadores, **predice** el valor de $\lim (f + g)$ para $p = 1$, $q = 3$, y comprueba tu predicción en la lectura. **2)** Elige $p = -2$ y $q = 3$: predice y verifica $\lim (f - g)$ y $\lim (f \cdot g)$. **3)** Busca valores de $p$ y $q$ para los que $\lim (f \cdot g) = 0$ sin que $p$ ni $q$ valgan $0$. ¿Es posible? **4)** Escribe con tus palabras qué ley estás usando cada vez.`,
      explore: {
        params: [
          { name: 'p', label: 'p', min: -3, max: 3, step: 1, value: 1 },
          { name: 'q', label: 'q', min: -3, max: 3, step: 1, value: 2 },
        ],
        graph: graph({
          x: [-1, 5],
          y: [-8, 8],
          grid: true,
          fns: [
            { expr: 'p + (x - 2)/2', color: 'naranja', label: r`f` },
            { expr: 'q - (x - 2)/2', color: 'verde', label: r`g` },
            { expr: 'p + q', color: 'azul', label: r`f + g` },
          ],
          points: [
            { x: 2, y: 'p', color: 'naranja' },
            { x: 2, y: 'q', color: 'verde' },
            { x: 2, y: 'p + q', color: 'azul' },
          ],
          vlines: [{ at: 2, dashed: true, color: 'gris' }],
          alt: `Dos rectas, f naranja y g verde, cuyas alturas en x igual a dos son p y q, y una recta horizontal azul, la suma, a la altura p más q.`,
        }),
        readouts: [
          { label: r`$\lim f = p$`, expr: 'p', decimals: 0 },
          { label: r`$\lim g = q$`, expr: 'q', decimals: 0 },
          { label: r`$\lim (f + g)$`, expr: 'p + q', decimals: 0 },
          { label: r`$\lim (f - g)$`, expr: 'p - q', decimals: 0 },
          { label: r`$\lim (f \cdot g)$`, expr: 'p*q', decimals: 0 },
        ],
        prompt: r`Mueve $p$ y $q$ y verifica cada lectura contra las leyes: la \azul{suma} siempre está a la altura $p + q$.`,
      },
    },

    formulas: [
      r`\lim_{x \to a} [f \pm g] = \lim f \pm \lim g`,
      r`\lim_{x \to a} [f \cdot g] = \lim f \cdot \lim g`,
      r`\lim_{x \to a} \frac{f}{g} = \frac{\lim f}{\lim g}\ \ (\lim g \neq 0)`,
      r`\lim_{x \to a} f(x) = f(a)\ \text{ para polinomios y funciones racionales con } a \text{ en su dominio}`,
    ],

    mistakes: [
      {
        wrong: r`$\lim_{x \to 2} \frac{x^2 - 4}{x - 2} = \frac{0}{0} = 0$`,
        right: r`$\frac{0}{0}$ no es un valor: hay que transformar la expresión antes de decidir.`,
        why: r`Cuando numerador y denominador se anulan, la ley del cociente no se puede aplicar (exige que el límite del denominador sea distinto de $0$). En el siguiente tema aprenderás a resolverlo.`,
      },
      {
        wrong: r`$\lim_{x \to -2} (x^2 + 1) = -2^2 + 1 = -3$`,
        right: r`$\lim_{x \to -2} (x^2 + 1) = (-2)^2 + 1 = 5$`,
        why: r`Al sustituir un número negativo hay que ponerlo entre paréntesis: la potencia afecta al número completo, signo incluido.`,
      },
      {
        wrong: r`$\lim [f(x) \cdot g(x)] = \lim f(x) + \lim g(x)$`,
        right: r`$\lim [f(x) \cdot g(x)] = \lim f(x) \cdot \lim g(x)$`,
        why: r`El límite «entra» en la operación respetándola: la suma de funciones da suma de límites y el producto de funciones da producto de límites.`,
      },
    ],

    realWorld: r`Cuando un modelo está dado por un polinomio o una fracción (costo promedio, densidad), saber que el límite se obtiene sustituyendo permite predecir el valor «en el límite» sin hacer una tabla cada vez.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'polinomio':
        return polinomio(rng, level);
      case 'racional':
        return racional(rng, level);
      case 'con-raiz':
        return conRaiz(rng, level);
      case 'sustituir-o-no':
        return sustituirONo(rng, level);
      default:
        return dadasFG(rng, level);
    }
  },
});
