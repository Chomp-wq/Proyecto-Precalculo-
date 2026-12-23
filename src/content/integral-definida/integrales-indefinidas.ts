/**
 * Integrales indefinidas: tabla básica de antiderivadas, reescribiendo el integrando cuando haga falta
 * (potencias y raíces, desarrollar productos, dividir cocientes, identidades trigonométricas).
 * Sin sustitución (ese es el tema siguiente).
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  T, antiEx, antiPiece, antiTex, indefTex, piecesEx, piecesTex, powFormTex, fr, termsEx, termsTex, type Term,
} from './_integral-definida-b';

const VARIANTS = ['tabla', 'potencias', 'desarrollar', 'trigonometrico'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Construcción común                                                         */
/* -------------------------------------------------------------------------- */

interface Spec {
  variant: Variant;
  /** Integrando, tal como se muestra. */
  tex: string;
  /** Integrando en sintaxis del motor (oráculo). */
  ex: string;
  /** Integrando ya reescrito como suma de términos de la tabla. */
  terms: Term[];
  /** Pasos previos de reescritura (opcionales). */
  pre?: ReturnType<typeof step>[];
  domain?: [number, number];
  hints: string[];
  seconds: number;
}

const LEADS = [
  (I: string) => r`Calcula la integral indefinida $${I}$. Escribe la respuesta con $+ C$.`,
  (I: string) => r`Halla $${I}$. No olvides la constante de integración.`,
  (I: string) => r`Encuentra la antiderivada general: $${I}$.`,
];

/** Texto de cada integral parcial de la tabla, para el paso de integración término a término. */
function perTerm(terms: Term[]): string {
  return terms.map((t) => r`\int ${termsTex([t])}\,\dd x = ${antiTex([t])}`).join(r`, \qquad `);
}

function build(rng: Rng, s: Spec): Problem {
  const { terms } = s;
  const expr = antiEx(terms);
  const dom = s.domain ? { domain: { x: s.domain } } : {};
  const first = terms[0]!;
  const solution = [...(s.pre ?? [])];
  solution.push(
    step(
      r`Ahora el integrando es una suma de términos de la tabla. La integral de una suma es la suma de las integrales y los coeficientes constantes salen de la integral: integra cada término por separado.`,
      perTerm(terms),
      { prompt: r`¿Cuál es una antiderivada de $${termsTex([first])}$?`, answer: ans.potential(antiEx([first]), dom) },
    ),
    step(r`Junta los resultados y añade una sola constante de integración $C$ (las constantes de cada término se fusionan en una).`, r`${indefTex(termsTex(terms), terms.length > 1)} = ${antiTex(terms)} + C`),
  );

  // Trampas: el signo de las antiderivadas de sen, csc² y csc·cot; olvidar dividir en una potencia.
  const traps: { answer: string; message: string }[] = [];
  const flip = terms.findIndex((t) => t.kind === 'sin' || t.kind === 'csc2' || t.kind === 'cscCot');
  if (flip >= 0) {
    const bad = terms.map((u, i) => {
      const p = antiPiece(u);
      return i === flip ? { ...p, ex: [p.ex[0].neg(), p.ex[1]] as [Frac, string] } : p;
    });
    const t = terms[flip]!;
    traps.push({
      answer: `${piecesEx(bad)} + C`,
      message:
        t.kind === 'sin'
          ? r`Cuidado con el signo: $(\cos x)' = -\sen x$, así que una antiderivada de $\sen x$ es $-\cos x$.`
          : t.kind === 'csc2'
            ? r`Cuidado con el signo: $(\cot x)' = -\csc^{2} x$, así que una antiderivada de $\csc^{2} x$ es $-\cot x$.`
            : r`Cuidado con el signo: $(\csc x)' = -\csc x \cot x$, así que una antiderivada de $\csc x \cot x$ es $-\csc x$.`,
    });
  }
  const pw = terms.findIndex((t) => t.kind === 'pow' && t.p!.add(1).sign() > 0 && !t.p!.add(1).equals(1));
  if (pw >= 0) {
    const bad = terms.map((u, i) => (i === pw ? { tex: antiPiece(u).tex, ex: [u.c, antiPiece(u).ex[1]] as [Frac, string] } : antiPiece(u)));
    traps.push({
      answer: `${piecesEx(bad)} + C`,
      message: r`Subiste el exponente pero no dividiste entre el exponente nuevo: $\int x^{n}\,\dd x = \frac{x^{n+1}}{n+1}$.`,
    });
  }

  return {
    variant: s.variant,
    statement: rng.pick(LEADS)(s.tex),
    answer: ans.antiderivative(expr, dom),
    oracle: { kind: 'antiderivative', f: s.ex },
    seconds: s.seconds,
    hints: s.hints,
    solution,
    traps: traps.filter((t) => t.answer !== `${expr} + C`),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: tabla básica                                                   */
/* -------------------------------------------------------------------------- */

const FRAC_COEFS = [fr(1, 2), fr(-1, 2), fr(3, 2), fr(1, 3), fr(-2, 3), fr(-3, 2), fr(2), fr(3), fr(-4), fr(5, 2)];

function tabla(rng: Rng, level: Level): Problem {
  const cf = (): Frac => (level === 3 ? rng.pick(FRAC_COEFS) : fr(level === 1 ? rng.int(1, 6) : rng.intNZ(-6, 6)));
  const pows = rng.pickN([0, 1, 2, 3, 4, 5], level === 1 ? 1 : rng.pick([1, 2])).sort((a, b) => b - a);
  const kindsL1 = ['sin', 'cos', 'exp', 'sec2'] as const;
  const kindsL2 = ['sin', 'cos', 'exp', 'sec2', 'csc2', 'inv', 'secTan', 'cscCot'] as const;
  const kindsL3 = [...kindsL2, 'arctan', 'arcsin'] as const;
  const others = rng.pickN([...(level === 1 ? kindsL1 : level === 2 ? kindsL2 : kindsL3)], level === 1 ? 1 : level === 2 ? rng.pick([1, 2]) : 2);
  const terms: Term[] = [...pows.map((p) => T.pow(cf(), p)), ...others.map((k) => (k === 'inv' ? T.pow(cf(), -1) : T.of(k, cf())))];
  const hasArc = terms.some((t) => t.kind === 'arcsin');
  return build(rng, {
    variant: 'tabla',
    tex: indefTex(termsTex(terms), terms.length > 1),
    ex: termsEx(terms),
    terms,
    domain: hasArc ? [-0.9, 0.9] : undefined,
    hints: [
      r`La integral de una suma es la suma de las integrales, y los coeficientes salen de la integral. Integra término a término con la tabla.`,
      r`Comprueba cada resultado derivándolo: debe darte el término original. Y no olvides una única $+ C$ al final.`,
    ],
    seconds: level === 1 ? 50 : level === 2 ? 90 : 120,
  });
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: potencias, raíces y fracciones                                 */
/* -------------------------------------------------------------------------- */

function potencias(rng: Rng, level: Level): Problem {
  const exps = level === 1 ? [fr(1, 2), fr(-2), fr(-3), fr(3, 2), fr(-1, 2)] : [fr(1, 2), fr(3, 2), fr(-1, 2), fr(-2), fr(-3), fr(1, 3), fr(2, 3), fr(-3, 2), fr(5, 2)];
  const n = level === 1 ? 2 : rng.pick([2, 3]);
  const ps = rng.pickN(exps, n).sort((a, b) => b.cmp(a));
  // Coeficientes: múltiplos que dan antiderivadas con coeficiente entero (niveles 1 y 2).
  const terms = ps.map((p) => {
    const q = p.add(1);
    if (level === 3) return T.pow(rng.pick([fr(2), fr(3), fr(-4), fr(1, 2), fr(-3, 2), fr(5), fr(6), fr(-1)]), p);
    const k = rng.int(1, 3);
    return T.pow(Frac.of(Math.abs(q.n) * k * (level === 2 && rng.bool(0.3) ? -1 : 1)), p);
  });
  const rewrite = step(
    r`Reescribe cada raíz y cada fracción como una potencia de $x$ ($\sqrt{x} = x^{1/2}$, $\frac{1}{x^{n}} = x^{-n}$): solo así se puede aplicar la regla de la potencia.`,
    r`f(x) = ${piecesTex(terms.map((t) => ({ tex: powFormTex(t.c, t.p!), ex: [t.c, ''] as [Frac, string] })))}`,
  );
  return build(rng, {
    variant: 'potencias',
    tex: indefTex(termsTex(terms), terms.length > 1),
    ex: termsEx(terms),
    terms,
    pre: [rewrite],
    domain: [0.4, 6],
    hints: [
      r`Reescribe como potencias: $\sqrt{x} = x^{1/2}$, $\sqrt[3]{x} = x^{1/3}$ y $\frac{1}{x^{n}} = x^{-n}$.`,
      r`Regla de la potencia: $\int x^{n}\,\dd x = \frac{x^{n+1}}{n+1}$. Al dividir entre una fracción, multiplicas por su inverso.`,
    ],
    seconds: level === 1 ? 70 : level === 2 ? 110 : 150,
  });
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: desarrollar productos y dividir cocientes                      */
/* -------------------------------------------------------------------------- */

interface PT {
  c: Frac;
  p: Frac;
}
function mulPT(A: PT[], B: PT[]): PT[] {
  const m = new Map<string, PT>();
  for (const a of A)
    for (const b of B) {
      const p = a.p.add(b.p);
      const key = p.toExpr();
      const prev = m.get(key);
      m.set(key, { c: (prev?.c ?? Frac.ZERO).add(a.c.mul(b.c)), p });
    }
  return [...m.values()].filter((t) => !t.c.isZero()).sort((x, y) => y.p.cmp(x.p));
}
const toTerms = (l: PT[]): Term[] => l.map((t) => T.pow(t.c, t.p));
const facTex = (l: PT[]): string => (l.length > 1 ? r`\left(${termsTex(toTerms(l))}\right)` : termsTex(toTerms(l)));
const facEx = (l: PT[]): string => `(${termsEx(toTerms(l))})`;
const pt = (c: number | Frac, p: number | Frac): PT => ({ c: c instanceof Frac ? c : fr(c), p: p instanceof Frac ? p : fr(p) });

function desarrollar(rng: Rng, level: Level): Problem {
  for (let attempt = 0; attempt < 100; attempt++) {
    const kind = level === 1 ? rng.pick(['binomios', 'cociente']) : level === 2 ? rng.pick(['binomios', 'cuadrado', 'cociente', 'cociente-ln']) : rng.pick(['raices', 'raices', 'cociente-ln', 'cuadrado']);
    let tex: string;
    let exS: string;
    let expanded: PT[];
    let ruleText: string;
    let domain: [number, number] | undefined;
    if (kind === 'binomios') {
      const a = rng.intNZ(-5, 5);
      const b = rng.intNZ(-5, 5);
      const form = level === 1 ? rng.pick([0, 1]) : rng.pick([0, 1, 2]);
      let F1: PT[];
      let F2: PT[];
      if (form === 0) [F1, F2] = [[pt(1, 1), pt(a, 0)], [pt(1, 1), pt(b, 0)]];
      else if (form === 1) [F1, F2] = [[pt(1, rng.pick([2, 3]))], [pt(rng.int(1, 4), 1), pt(b, 0)]];
      else [F1, F2] = [[pt(1, 1), pt(a, 0)], [pt(rng.int(1, 3), 2), pt(b, 0)]];
      expanded = mulPT(F1, F2);
      tex = `${facTex(F1)}${facTex(F2)}`;
      exS = `${facEx(F1)}*${facEx(F2)}`;
      ruleText = r`Desarrolla el producto: no existe una regla para integrar un producto de factores, así que primero hay que multiplicar.`;
    } else if (kind === 'cuadrado') {
      const a = rng.int(1, 3);
      const b = rng.intNZ(-4, 4);
      const F1 = [pt(a, 1), pt(b, 0)];
      expanded = mulPT(F1, F1);
      tex = `${facTex(F1)}^{2}`;
      exS = `${facEx(F1)}^2`;
      ruleText = r`Desarrolla el cuadrado del binomio: $(u + v)^{2} = u^{2} + 2uv + v^{2}$. No se puede integrar «elevando» la integral al cuadrado.`;
    } else if (kind === 'raices') {
      domain = [0.4, 6];
      const form = rng.pick([0, 1, 2]);
      const a = rng.intNZ(-4, 4);
      if (form === 0) {
        const F1 = [pt(1, fr(1, 2))];
        const F2 = [pt(rng.int(1, 3), 1), pt(a, 0)];
        expanded = mulPT(F1, F2);
        tex = `${termsTex(toTerms(F1))}${facTex(F2)}`;
        exS = `${facEx(F1)}*${facEx(F2)}`;
        ruleText = r`Desarrolla el producto reescribiendo $\sqrt{x} = x^{1/2}$ y suma los exponentes.`;
      } else if (form === 1) {
        const F1 = [pt(1, fr(1, 2)), pt(a, 0)];
        expanded = mulPT(F1, F1);
        tex = `${facTex(F1)}^{2}`;
        exS = `${facEx(F1)}^2`;
        ruleText = r`Desarrolla el cuadrado con $\sqrt{x} = x^{1/2}$: $(\sqrt{x})^{2} = x$ y $2a\sqrt{x}$ es el término de en medio.`;
      } else {
        expanded = mulPT([pt(1, 1), pt(a, 0)], [pt(1, fr(-1, 2))]);
        tex = r`\frac{${termsTex(toTerms([pt(1, 1), pt(a, 0)]))}}{\sqrt{x}}`;
        exS = `(x + (${a}))/sqrt(x)`;
        ruleText = r`Divide cada término del numerador entre $\sqrt{x} = x^{1/2}$: restas los exponentes.`;
      }
    } else {
      // cocientes: (suma de potencias) / x^q
      const q = level === 1 ? rng.pick([1, 2]) : rng.pick([1, 2, 3]);
      const lnForm = kind === 'cociente-ln';
      const nTerms = rng.pick([2, 3]);
      const lo = lnForm ? q - 1 : q;
      const hi = q + (level === 1 ? 3 : 4);
      const ms = rng.pickN(Array.from({ length: hi - lo + 1 }, (_, i) => lo + i), nTerms).sort((x, y) => y - x);
      if (lnForm && !ms.includes(q - 1)) ms[ms.length - 1] = q - 1;
      const numer = ms.map((m) => pt(rng.intNZ(level === 1 ? 1 : -6, 6), m));
      if (new Set(ms).size !== ms.length) continue;
      expanded = numer.map((t) => pt(t.c, t.p.sub(q)));
      tex = r`\frac{${termsTex(toTerms(numer))}}{${q === 1 ? 'x' : `x^{${q}}`}}`;
      exS = `(${termsEx(toTerms(numer))})/x^${q}`;
      ruleText = r`Divide cada término del numerador entre $${q === 1 ? 'x' : `x^{${q}}`}$ (restas exponentes): no hay regla para integrar un cociente, pero una suma dividida entre un solo término se separa en fracciones.`;
    }
    if (expanded.length < 2 || expanded.length > 5) continue;
    const terms = toTerms(expanded);
    const target = terms[Math.min(1, terms.length - 1)]!;
    const pre = step(ruleText, r`f(x) = ${termsTex(terms)}`, {
      prompt: r`Después de reescribir, ¿cuál es el coeficiente del término con exponente $${target.p!.toLatex()}$?`,
      answer: ans.frac(target.c, 1),
    });
    return build(rng, {
      variant: 'desarrollar',
      tex: indefTex(tex),
      ex: exS,
      terms,
      pre: [pre],
      domain,
      hints: [
        kind.startsWith('cociente') ? r`Separa la fracción en una suma: $\frac{a + b}{x^{q}} = \frac{a}{x^{q}} + \frac{b}{x^{q}}$ y simplifica cada término antes de integrar.` : r`Primero multiplica o desarrolla para obtener una suma de potencias de $x$, y luego integra término a término.`,
        r`Recuerda la excepción de la regla de la potencia: $\int x^{-1}\,\dd x = \int \frac{1}{x}\,\dd x = \ln|x|$.`,
      ],
      seconds: level === 1 ? 80 : level === 2 ? 120 : 160,
    });
  }
  throw new Error('desarrollar: sin ejercicio válido');
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: reescribir con identidades trigonométricas                     */
/* -------------------------------------------------------------------------- */

interface TrigCase {
  /** Numerador en LaTeX (vacío: sin fracción). */
  num: string;
  den: string;
  /** Si `num` es una suma y debe ir entre paréntesis al multiplicar por un coeficiente. */
  paren?: boolean;
  /** Cuerpo sin fracción. */
  body?: string;
  ex: string;
  terms: Term[];
  why: string;
  /** Nivel mínimo. */
  min: Level;
}

const TRIG: TrigCase[] = [
  { num: '', den: '', body: r`\tan^{2} x`, ex: 'tan(x)^2', terms: [T.of('sec2'), T.pow(-1, 0)], why: r`Identidad pitagórica: $\tan^{2} x = \sec^{2} x - 1$.`, min: 2 },
  { num: '', den: '', body: r`\cot^{2} x`, ex: 'cot(x)^2', terms: [T.of('csc2'), T.pow(-1, 0)], why: r`Identidad pitagórica: $\cot^{2} x = \csc^{2} x - 1$.`, min: 2 },
  { num: r`\sen x`, den: r`\cos^{2} x`, ex: 'sin(x)/cos(x)^2', terms: [T.of('secTan')], why: r`Separa el cociente: $\frac{\sen x}{\cos^{2} x} = \frac{1}{\cos x}\cdot\frac{\sen x}{\cos x} = \sec x \tan x$.`, min: 1 },
  { num: r`\cos x`, den: r`\sen^{2} x`, ex: 'cos(x)/sin(x)^2', terms: [T.of('cscCot')], why: r`Separa el cociente: $\frac{\cos x}{\sen^{2} x} = \frac{1}{\sen x}\cdot\frac{\cos x}{\sen x} = \csc x \cot x$.`, min: 1 },
  { num: '1', den: r`\cos^{2} x`, ex: '1/cos(x)^2', terms: [T.of('sec2')], why: r`Por definición, $\frac{1}{\cos^{2} x} = \sec^{2} x$.`, min: 1 },
  { num: '1', den: r`\sen^{2} x`, ex: '1/sin(x)^2', terms: [T.of('csc2')], why: r`Por definición, $\frac{1}{\sen^{2} x} = \csc^{2} x$.`, min: 1 },
  { num: r`1 + \sen^{2} x`, den: r`\cos^{2} x`, paren: true, ex: '(1 + sin(x)^2)/cos(x)^2', terms: [T.of('sec2', 2), T.pow(-1, 0)], why: r`Separa en dos fracciones: $\frac{1}{\cos^{2} x} + \frac{\sen^{2} x}{\cos^{2} x} = \sec^{2} x + \tan^{2} x$, y usa $\tan^{2} x = \sec^{2} x - 1$.`, min: 3 },
  { num: r`1 + \cos^{2} x`, den: r`\sen^{2} x`, paren: true, ex: '(1 + cos(x)^2)/sin(x)^2', terms: [T.of('csc2', 2), T.pow(-1, 0)], why: r`Separa en dos fracciones: $\frac{1}{\sen^{2} x} + \frac{\cos^{2} x}{\sen^{2} x} = \csc^{2} x + \cot^{2} x$, y usa $\cot^{2} x = \csc^{2} x - 1$.`, min: 3 },
  { num: '', den: '', body: r`\sec x\left(\sec x + \tan x\right)`, ex: 'sec(x)*(sec(x) + tan(x))', terms: [T.of('sec2'), T.of('secTan')], why: r`Distribuye: $\sec x\left(\sec x + \tan x\right) = \sec^{2} x + \sec x \tan x$.`, min: 2 },
  { num: '', den: '', body: r`\csc x\left(\csc x - \cot x\right)`, ex: 'csc(x)*(csc(x) - cot(x))', terms: [T.of('csc2'), T.of('cscCot', -1)], why: r`Distribuye: $\csc x\left(\csc x - \cot x\right) = \csc^{2} x - \csc x \cot x$.`, min: 2 },
];

function trigonometrico(rng: Rng, level: Level): Problem {
  const pool = TRIG.filter((c) => (level === 1 ? c.min === 1 : level === 2 ? c.min <= 2 : true));
  const useTan2 = level === 3 && rng.bool(0.35);
  let A = level === 1 ? rng.int(1, 3) : rng.pick([1, 2, 3, 4, -1, -2, -3]);
  let tex: string;
  let exS: string;
  let terms: Term[];
  let why: string;
  if (useTan2) {
    const B = rng.intNZ(-4, 4);
    A = rng.pick([2, 3, 4, -2, -3]);
    tex = r`${fmt.coef(A, r`\tan^{2} x`)} ${fmt.signed(B)}`;
    exS = `${A}*tan(x)^2 + (${B})`;
    terms = [T.of('sec2', A), T.pow(B - A, 0)];
    why = r`Identidad pitagórica: $\tan^{2} x = \sec^{2} x - 1$, así que $${fmt.coef(A, r`\tan^{2} x`)} ${fmt.signed(B)} = ${termsTex(terms)}$.`;
  } else {
    const c = rng.pick(pool);
    const a = Math.abs(A);
    const sign = A < 0 ? '-' : '';
    if (c.den) {
      const numTex = c.num === '1' ? `${a}` : c.paren ? (a === 1 ? c.num : r`${a}\left(${c.num}\right)`) : fmt.coef(a, c.num);
      tex = r`${sign}\frac{${numTex}}{${c.den}}`;
    } else {
      tex = `${sign}${a === 1 ? '' : a}${c.body}`;
    }
    exS = `${A}*(${c.ex})`;
    terms = c.terms.map((t) => ({ ...t, c: t.c.mul(A) }));
    why = c.why;
  }
  const dom: [number, number] = [0.3, 1.3];
  const pre = step(r`No hay una regla directa para esta integral, pero se puede reescribir con una identidad trigonométrica hasta obtener términos de la tabla. ${why}`, r`f(x) = ${termsTex(terms)}`);
  return build(rng, {
    variant: 'trigonometrico',
    tex: indefTex(tex, false),
    ex: exS,
    terms,
    pre: [pre],
    domain: dom,
    hints: [
      r`Reescribe el integrando con identidades: $\tan^{2} x = \sec^{2} x - 1$, $\cot^{2} x = \csc^{2} x - 1$, $\sec x = \frac{1}{\cos x}$ y $\csc x = \frac{1}{\sen x}$.`,
      r`Las antiderivadas de la tabla que necesitas: $\int \sec^{2} x\,\dd x = \tan x$, $\int \sec x \tan x\,\dd x = \sec x$, $\int \csc^{2} x\,\dd x = -\cot x$ y $\int \csc x \cot x\,\dd x = -\csc x$.`,
    ],
    seconds: level === 1 ? 60 : level === 2 ? 100 : 140,
  });
}

/* -------------------------------------------------------------------------- */
/*  Lección y tema                                                             */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'integral-definida/integrales-indefinidas',

  lesson: {
    intro: r`La **integral indefinida** $\int f(x)\,\dd x$ es la familia de **todas** las antiderivadas de $f$: las funciones cuya derivada es $f$. Se calcula «derivando al revés» con una tabla de antiderivadas y, si el integrando no aparece en la tabla, reescribiéndolo (desarrollar, dividir, usar una identidad) hasta que sí aparezca. Siempre termina con $+ C$.`,

    visual: {
      text: r`En la primera figura están las curvas $F(x) = x^{2} - 2$, $x^{2}$ y $x^{2} + 2$. Las tres son antiderivadas de $f(x) = 2x$: son la misma curva \azul{subida} o \verde{bajada}, y en $x = 1$ los segmentos tangentes son **paralelos** (todos tienen pendiente $2$). Por eso hay una constante: sumar $C$ mueve la gráfica hacia arriba o hacia abajo sin cambiar sus pendientes.

$$\int \rojo{2x}\,\dd x = \azul{x^{2}} + \naranja{C}$$

En la segunda figura está la tabla básica: cada fila es una derivada leída de derecha a izquierda.`,
      figures: [
        {
          figure: graph({
            x: [-3, 3],
            y: [-4, 9],
            fns: [
              { expr: 'x^2 - 2', color: 'verde', label: r`x^{2}-2` },
              { expr: 'x^2', color: 'azul', label: r`x^{2}` },
              { expr: 'x^2 + 2', color: 'naranja', label: r`x^{2}+2` },
            ],
            segments: [
              { from: [0, -3], to: [2, 1], color: 'verde' },
              { from: [0, -1], to: [2, 3], color: 'azul' },
              { from: [0, 1], to: [2, 5], color: 'naranja' },
            ],
            points: [
              { x: 1, y: -1, color: 'rojo' },
              { x: 1, y: 1, color: 'rojo' },
              { x: 1, y: 3, color: 'rojo' },
            ],
            alt: `Tres parábolas iguales, una arriba de otra: x al cuadrado menos dos en verde, x al cuadrado en azul y x al cuadrado más dos en naranja. En x igual a uno, cada una tiene un punto rojo y un segmento tangente, y los tres segmentos son paralelos.`,
          }),
          caption: r`Las antiderivadas de $2x$ difieren en una constante: mismas pendientes, distinta altura.`,
        },
        {
          figure: table({
            headers: [r`$f(x)$`, r`$\int f(x)\,\dd x$`],
            rows: [
              [r`$x^{n}$ $(n \neq -1)$`, r`$\frac{x^{n+1}}{n+1} + C$`],
              [r`$\frac{1}{x}$`, r`$\ln|x| + C$`],
              [r`$e^{x}$`, r`$e^{x} + C$`],
              [r`$\sen x$`, r`$-\cos x + C$`],
              [r`$\cos x$`, r`$\sen x + C$`],
              [r`$\sec^{2} x$`, r`$\tan x + C$`],
              [r`$\csc^{2} x$`, r`$-\cot x + C$`],
              [r`$\sec x \tan x$`, r`$\sec x + C$`],
              [r`$\csc x \cot x$`, r`$-\csc x + C$`],
              [r`$\frac{1}{1 + x^{2}}$`, r`$\arctan x + C$`],
              [r`$\frac{1}{\sqrt{1 - x^{2}}}$`, r`$\arcsen x + C$`],
            ],
            alt: `Tabla de once filas con funciones a la izquierda y sus antiderivadas generales a la derecha.`,
          }),
          caption: r`Cada fila se comprueba derivando el resultado.`,
        },
      ],
    },

    auditory: {
      script:
        'Una integral indefinida responde a la pregunta: ¿qué función tiene esta derivada? Es derivar al revés. ' +
        'Por ejemplo, si la derivada es dos equis, la función pudo ser equis al cuadrado, pero también equis al cuadrado más cinco, o equis al cuadrado menos tres, porque la derivada de una constante es cero. Por eso siempre se escribe más ce, la constante de integración, al final. ' +
        'Para integrar una potencia, haces dos cosas: le subes uno al exponente y divides entre el exponente nuevo. Equis al cubo se vuelve equis a la cuarta entre cuatro. ' +
        'La única excepción es uno entre equis, que da logaritmo natural del valor absoluto de equis. ' +
        'Seno integra a menos coseno; ojo con ese signo negativo. Coseno integra a seno. Y la exponencial, equis, no cambia. ' +
        'Cuando el integrando no está en la tabla, no te rindas: desarrolla el producto, divide el cociente o usa una identidad, hasta que cada término sí esté en la tabla.',
      mnemonic: 'Sube uno, divide entre el nuevo, y no olvides el más ce.',
      selfTalk: 'Explica con tus palabras por qué la integral indefinida de dos equis no es solo equis al cuadrado, y qué haces cuando el integrando es un producto.',
    },

    reading: {
      text: r`**Definición.** $F$ es una antiderivada de $f$ en un intervalo si $F'(x) = f(x)$ en él. La **integral indefinida** es el conjunto de todas sus antiderivadas:

$$\int f(x)\,\dd x = F(x) + C,$$

donde $C$ es una constante arbitraria (dos antiderivadas de $f$ en un intervalo siempre difieren en una constante).

**Propiedades.** $\int \left[f(x) + g(x)\right]\dd x = \int f(x)\,\dd x + \int g(x)\,\dd x$ y $\int k\,f(x)\,\dd x = k\int f(x)\,\dd x$ para una constante $k$.

**Procedimiento.**

1. Si el integrando no es una suma de términos de la tabla, reescríbelo: desarrolla productos, divide cada término del numerador entre el denominador, escribe raíces y fracciones como potencias ($\sqrt{x} = x^{1/2}$, $\frac{1}{x^{n}} = x^{-n}$) o aplica una identidad trigonométrica.
2. Integra cada término con la tabla.
3. Escribe una sola constante $+ C$.
4. Comprueba derivando el resultado.

**Notas.**

- Regla de la potencia: $\int x^{n}\,\dd x = \frac{x^{n+1}}{n+1} + C$ para $n \neq -1$; si $n = -1$, $\int \frac{1}{x}\,\dd x = \ln|x| + C$.
- **No existe** una regla para la integral de un producto ni de un cociente: $\int f\,g \neq \int f \cdot \int g$.
- Derivar el resultado siempre sirve para verificar.`,
      terms: [
        { term: 'Antiderivada', def: r`Función $F$ con $F' = f$.` },
        { term: 'Constante de integración', def: r`El $C$ de $F(x) + C$: representa todas las antiderivadas, que difieren en una constante.` },
        { term: 'Integrando', def: r`La función $f(x)$ que se integra, la que está entre el signo $\int$ y $\dd x$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $C$ y mira cómo se desplaza la curva $F(x) = x^{2} + C$, mientras la pendiente en $x = 1$ (segmento tangente) **no cambia**. Antes de mover, predice: ¿cuánto vale $F(0)$ cuando $C = 3$? Luego haz tres pruebas: 1) encuentra la antiderivada de $f(x) = 2x$ que pasa por $(1, 4)$; 2) escribe en papel la antiderivada de $f(x) = 3x^{2}$ y compruébala derivándola; 3) escribe una antiderivada de $\cos x$ y otra de $-\sen x$, y derívalas: ¿qué pasa con los signos?`,
      explore: {
        params: [{ name: 'c', label: 'C', min: -4, max: 4, step: 1, value: 0 }],
        graph: graph({
          x: [-3, 3],
          y: [-6, 10],
          fns: [
            { expr: '2x', color: 'azul', label: r`f(x) = 2x` },
            { expr: 'x^2 + c', color: 'naranja', label: r`F(x) = x^{2} + C` },
          ],
          segments: [{ from: [0, 'c - 1'], to: [2, 'c + 3'], color: 'verde' }],
          points: [{ x: 1, y: '1 + c', color: 'rojo' }],
          alt: `Recta azul y = 2x y parábola naranja y = x al cuadrado más C, que sube o baja al mover el deslizador C. Un punto rojo en x igual a uno y un segmento verde tangente con pendiente dos, que siempre es paralelo al anterior.`,
        }),
        readouts: [
          { label: r`$F(0)$`, expr: 'c', decimals: 0 },
          { label: r`$F(1)$`, expr: '1 + c', decimals: 0 },
          { label: r`Pendiente de $F$ en $x = 1$`, expr: '2', decimals: 0 },
        ],
        prompt: r`Cambia $C$ y observa: la parábola \naranja{sube o baja}, pero la pendiente del segmento \verde{verde} siempre es $f(1) = 2$.`,
      },
    },

    formulas: [
      r`\int x^{n}\,\dd x = \frac{x^{n+1}}{n+1} + C \quad (n \neq -1)`,
      r`\int \frac{1}{x}\,\dd x = \ln|x| + C, \qquad \int e^{x}\,\dd x = e^{x} + C`,
      r`\int \sen x\,\dd x = -\cos x + C, \qquad \int \cos x\,\dd x = \sen x + C`,
      r`\int \sec^{2} x\,\dd x = \tan x + C, \qquad \int \sec x \tan x\,\dd x = \sec x + C`,
      r`\int k\,f(x)\,\dd x = k\int f(x)\,\dd x`,
    ],

    mistakes: [
      {
        wrong: r`$\int x^{3}\,\dd x = x^{4} + C$`,
        right: r`$\int x^{3}\,\dd x = \frac{x^{4}}{4} + C$`,
        why: r`Se subió el exponente pero no se dividió entre el exponente nuevo. Compruébalo derivando: $(x^{4})' = 4x^{3}$, no $x^{3}$.`,
      },
      {
        wrong: r`$\int \sen x\,\dd x = \cos x + C$`,
        right: r`$\int \sen x\,\dd x = -\cos x + C$`,
        why: r`La derivada de $\cos x$ es $-\sen x$, así que hace falta el signo menos. Siempre deriva tu resultado para revisar el signo.`,
      },
      {
        wrong: r`$\int x\left(x + 2\right)\dd x = \int x\,\dd x \cdot \int \left(x + 2\right)\dd x$`,
        right: r`$\int x\left(x + 2\right)\dd x = \int \left(x^{2} + 2x\right)\dd x = \frac{x^{3}}{3} + x^{2} + C$`,
        why: r`La integral de un producto no es el producto de las integrales (no hay una regla así). Desarrolla primero y luego integra término a término.`,
      },
    ],

    realWorld: r`Si sabes la rapidez de un auto, su posición es una antiderivada de la rapidez; si sabes cuánto cambia el costo por cada unidad producida, el costo total es una antiderivada de ese costo marginal.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'potencias':
        return potencias(rng, level);
      case 'desarrollar':
        return desarrollar(rng, level);
      case 'trigonometrico':
        return trigonometrico(rng, level);
      default:
        return tabla(rng, level);
    }
  },
});
