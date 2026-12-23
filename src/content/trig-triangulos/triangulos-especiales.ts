/**
 * Triángulos especiales: valores exactos de las razones trigonométricas de 30°, 45° y 60°.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, lcm, simplifySqrt, isPerfectSquare } from '@/content/kit';
import type { Figure, Level, Oracle, Problem, Rng, SimpleAnswer } from '@/core/types';
import { FN6, FN_SIDES, FN_TEX, fnEngine, sideRatio, triFigure, type Fn6, type Side } from './_trig-triangulos-a';

const VARIANTS = ['valor-exacto', 'expresion', 'lado-desconocido', 'angulo-desde-valor'] as const;
type Variant = (typeof VARIANTS)[number];
type Deg = 30 | 45 | 60;

/* -------------------------------------------------------------------------- */
/*  Números de la forma a + b√2 + c√3 + d√6 (para operar con valores exactos)   */
/* -------------------------------------------------------------------------- */

const RAD_TEX = ['', r`\sqrt{2}`, r`\sqrt{3}`, r`\sqrt{6}`];
const RAD_EX = ['', 'sqrt(2)', 'sqrt(3)', 'sqrt(6)'];
const RAD_N = [1, 2, 3, 6];
/** Producto de los elementos de la base: [coeficiente, índice]. */
const MUL: [number, number][][] = [
  [[1, 0], [1, 1], [1, 2], [1, 3]],
  [[1, 1], [2, 0], [1, 3], [2, 2]],
  [[1, 2], [1, 3], [3, 0], [3, 1]],
  [[1, 3], [2, 2], [3, 1], [6, 0]],
];

class Z {
  constructor(readonly k: readonly [Frac, Frac, Frac, Frac]) {}
  static zero(): Z {
    return new Z([Frac.of(0), Frac.of(0), Frac.of(0), Frac.of(0)]);
  }
  /** √(sn/sd) con sn/sd = 1, 2, 3, 1/2, 1/3, 4/3, 3/4, 2/3, 3/2… (todas dan c·√s con s ∈ {1,2,3,6}). */
  static ratio(sn: number, sd: number): Z {
    const q = Frac.of(sn, sd);
    const { coef, radicand } = simplifySqrt(q.n * q.d);
    const idx = RAD_N.indexOf(radicand);
    if (idx < 0) throw new Error(`radicando inesperado ${radicand}`);
    const k: Frac[] = [Frac.of(0), Frac.of(0), Frac.of(0), Frac.of(0)];
    k[idx] = Frac.of(coef, q.d);
    return new Z(k as [Frac, Frac, Frac, Frac]);
  }
  add(o: Z): Z {
    return new Z(this.k.map((c, i) => c.add(o.k[i])) as [Frac, Frac, Frac, Frac]);
  }
  sub(o: Z): Z {
    return new Z(this.k.map((c, i) => c.sub(o.k[i])) as [Frac, Frac, Frac, Frac]);
  }
  scale(f: number | Frac): Z {
    return new Z(this.k.map((c) => c.mul(f)) as [Frac, Frac, Frac, Frac]);
  }
  mul(o: Z): Z {
    const out: Frac[] = [Frac.of(0), Frac.of(0), Frac.of(0), Frac.of(0)];
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        const [c, idx] = MUL[i][j];
        out[idx] = out[idx].add(this.k[i].mul(o.k[j]).mul(c));
      }
    }
    return new Z(out as [Frac, Frac, Frac, Frac]);
  }
  value(): number {
    return this.k.reduce((s, c, i) => s + c.toNumber() * Math.sqrt(RAD_N[i]), 0);
  }
  isRational(): boolean {
    return this.k[1].isZero() && this.k[2].isZero() && this.k[3].isZero();
  }
  isZero(): boolean {
    return this.k.every((c) => c.isZero());
  }
  rational(): Frac {
    return this.k[0];
  }
  /** Forma canónica: fracción única sobre el denominador común. */
  private build(radicals: readonly string[], frac: (num: string, den: string) => string, terms: (t: [number, string][]) => string): string {
    if (this.isZero()) return '0';
    const D = this.k.reduce((acc, c) => lcm(acc, c.d), 1);
    const nums = this.k.map((c) => c.mul(D).n);
    const list: [number, string][] = [];
    nums.forEach((n, i) => {
      if (n !== 0) list.push([n, radicals[i]]);
    });
    list.sort((a, b) => (b[0] > 0 ? 1 : 0) - (a[0] > 0 ? 1 : 0));
    const allNeg = list.every(([n]) => n < 0);
    const body = terms(allNeg ? list.map(([n, b]) => [-n, b] as [number, string]) : list);
    const sign = allNeg ? '-' : '';
    if (D === 1) return `${sign}${body}`;
    return `${sign}${frac(body, String(D))}`;
  }
  tex(): string {
    return this.build(RAD_TEX, (a, b) => `\\frac{${a}}{${b}}`, (t) => fmt.terms(t));
  }
  expr(): string {
    return this.build(
      RAD_EX,
      (a, b) => (/[+-]/.test(a.replace(/^-/, '')) ? `(${a})/${b}` : `${a}/${b}`),
      (t) => ex.terms(t),
    );
  }
  answer(): SimpleAnswer {
    if (this.isRational()) return ans.frac(this.rational());
    return ans.exact(this.expr());
  }
}

/** Cuadrados de los lados (op, ad, hip) de la razón de un ángulo especial. */
function roles(deg: Deg): Record<Side, number> {
  if (deg === 45) return { op: 1, ad: 1, hip: 2 };
  return deg === 30 ? { op: 1, ad: 3, hip: 4 } : { op: 3, ad: 1, hip: 4 };
}

/** Valor exacto de la razón `fn` del ángulo especial `deg`. */
function exactValue(fn: Fn6, deg: Deg): Z {
  const rs = roles(deg);
  const [n, d] = FN_SIDES[fn];
  return Z.ratio(rs[n], rs[d]);
}

const DEGS: readonly Deg[] = [30, 45, 60];
const piOf = (deg: Deg): string => (deg === 30 ? r`\frac{\pi}{6}` : deg === 45 ? r`\frac{\pi}{4}` : r`\frac{\pi}{3}`);
const piEx = (deg: Deg): string => (deg === 30 ? 'pi/6' : deg === 45 ? 'pi/4' : 'pi/3');
const degExpr = (deg: Deg): string => `${deg}*pi/180`;

/** Triángulo especial con ambos ángulos marcados; `target` resalta el ángulo del ejercicio. */
function specialFigure(deg: Deg, target: Deg | null, labelled = true): Figure {
  if (deg === 45) {
    return triFigure({
      w: 1,
      h: 1,
      sides: labelled ? { a: r`1`, b: r`1`, c: r`\sqrt{2}` } : undefined,
      colors: { a: 'verde', b: 'naranja', c: 'azul' },
      marks: [
        { at: 'A', label: r`45^\circ`, color: target === 45 ? 'rojo' : 'gris' },
        { at: 'B', label: r`45^\circ`, color: 'gris' },
      ],
      alt: `Triángulo rectángulo isósceles con dos ángulos de cuarenta y cinco grados; los catetos miden uno y la hipotenusa mide raíz de dos.`,
    });
  }
  return triFigure({
    w: Math.sqrt(3),
    h: 1,
    sides: labelled ? { a: r`1`, b: r`\sqrt{3}`, c: r`2` } : undefined,
    colors: { a: 'verde', b: 'naranja', c: 'azul' },
    marks: [
      { at: 'A', label: r`30^\circ`, color: target === 30 ? 'rojo' : 'gris' },
      { at: 'B', label: r`60^\circ`, color: target === 60 ? 'rojo' : 'gris' },
    ],
    alt: `Triángulo rectángulo con ángulos de treinta y sesenta grados; el cateto corto mide uno, el largo raíz de tres y la hipotenusa dos.`,
  });
}

const sideLen = (s2: number): string => fmt.sqrt(s2);
const sideAns = (s2: number): SimpleAnswer => (isPerfectSquare(s2) ? ans.num(Math.round(Math.sqrt(s2))) : ans.exact(ex.sqrt(s2)));
const WORD: Record<Side, string> = { op: 'el cateto opuesto', ad: 'el cateto adyacente', hip: 'la hipotenusa' };
const ABBR: Record<Side, string> = { op: r`\text{op}`, ad: r`\text{ad}`, hip: r`\text{hip}` };
const FN_NAME: Record<Fn6, string> = { sen: 'seno', cos: 'coseno', tan: 'tangente', csc: 'cosecante', sec: 'secante', cot: 'cotangente' };

/* -------------------------------------------------------------------------- */
/*  Variante 1: valor exacto de una razón                                      */
/* -------------------------------------------------------------------------- */

function valorExacto(rng: Rng, level: Level): Problem {
  const fn = rng.pick<Fn6>(level === 1 ? ['sen', 'cos', 'tan'] : [...FN6]);
  const deg = rng.pick<Deg>([...DEGS]);
  const inRad = level === 3 && rng.bool(0.6);
  const rs = roles(deg);
  const [nR, dR] = FN_SIDES[fn];
  const z = exactValue(fn, deg);
  const ratio = sideRatio(rs[nR], rs[dR]);
  const angTex = inRad ? piOf(deg) : fmt.deg(deg);
  const needsRationalize = !ratio.rational && rs[dR] !== 1 && rs[dR] !== 4 && !isPerfectSquare(rs[dR]);
  const raw = rs[dR] === 1 ? sideLen(rs[nR]) : r`\frac{${sideLen(rs[nR])}}{${sideLen(rs[dR])}}`;
  const tri = deg === 45 ? r`$45^\circ$-$45^\circ$-$90^\circ$` : r`$30^\circ$-$60^\circ$-$90^\circ$`;

  return {
    variant: 'valor-exacto',
    statement: r`Calcula el valor exacto de $${FN_TEX[fn]}\, ${angTex}$.${z.isRational() ? '' : ' Racionaliza el denominador si hace falta.'}${inRad ? ' (El ángulo está en radianes.)' : ''}`,
    answer: z.answer(),
    answerLatex: z.tex(),
    oracle: { kind: 'value', expr: fnEngine(fn, inRad ? piEx(deg) : degExpr(deg)) },
    seconds: level === 1 ? 30 : 50,
    hints: [
      deg === 45
        ? r`Usa el triángulo de $45^\circ$: sus catetos son iguales (por ejemplo $1$ y $1$) y la hipotenusa sale con Pitágoras.`
        : r`Usa el triángulo de $30^\circ$-$60^\circ$-$90^\circ$, la mitad de un equilátero de lado $2$: el cateto menor está frente al ángulo menor y el otro cateto sale con Pitágoras.`,
      r`${FN_NAME[fn][0].toUpperCase()}${FN_NAME[fn].slice(1)} = ${WORD[nR]} entre ${WORD[dR]}.`,
    ],
    solution: [
      step(
        deg === 45
          ? r`Dibuja el triángulo ${tri} (la mitad de un cuadrado de lado $1$): sus catetos miden $1$ y, por Pitágoras, la hipotenusa mide $\sqrt{1^2 + 1^2} = \sqrt{2}$.`
          : r`Dibuja el triángulo ${tri} (la mitad de un triángulo equilátero de lado $2$): el cateto menor mide $1$, la hipotenusa mide $2$ y, por Pitágoras, el cateto mayor mide $\sqrt{3}$.`,
        undefined,
        undefined,
        specialFigure(deg, deg),
      ),
      step(
        r`Desde el ángulo de $${fmt.deg(deg)}$ (marcado en rojo), identifica los lados: ${WORD[nR]} y ${WORD[dR]}.`,
        r`\text{op} = ${sideLen(rs.op)}, \qquad \text{ad} = ${sideLen(rs.ad)}, \qquad \text{hip} = ${sideLen(rs.hip)}`,
        { prompt: r`¿Cuánto mide ${WORD[nR]} desde el ángulo de $${fmt.deg(deg)}$?`, answer: sideAns(rs[nR]) },
      ),
      step(
        needsRationalize
          ? r`Escribe la razón como cociente y racionaliza el denominador (multiplica arriba y abajo por el radical).`
          : r`Escribe la razón como cociente y simplifica.`,
        raw === z.tex() ? r`${FN_TEX[fn]}\, ${fmt.deg(deg)} = ${z.tex()}` : r`${FN_TEX[fn]}\, ${fmt.deg(deg)} = \frac{${ABBR[nR]}}{${ABBR[dR]}} = ${raw} = ${z.tex()}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: expresiones con varios valores especiales                      */
/* -------------------------------------------------------------------------- */

interface Factor {
  fn: Fn6;
  deg: Deg;
  pow: 1 | 2;
}
interface Term {
  coef: number;
  factors: Factor[];
}

const factorTex = (f: Factor): string => `${FN_TEX[f.fn]}${f.pow === 2 ? '^2' : ''}\\, ${fmt.deg(f.deg)}`;
const factorZ = (f: Factor): Z => {
  const v = exactValue(f.fn, f.deg);
  return f.pow === 2 ? v.mul(v) : v;
};
const factorEngine = (f: Factor): string => `(${fnEngine(f.fn, degExpr(f.deg))})${f.pow === 2 ? '^2' : ''}`;
const termZ = (t: Term): Z => t.factors.reduce((acc, f) => acc.mul(factorZ(f)), Z.ratio(1, 1)).scale(t.coef);
const termEngine = (t: Term): string => `${t.coef}*${t.factors.map(factorEngine).join('*')}`;

function randomFactor(rng: Rng, allowTan = true, pow: 1 | 2 = 1): Factor {
  return { fn: rng.pick<Fn6>(allowTan ? ['sen', 'cos', 'tan'] : ['sen', 'cos']), deg: rng.pick<Deg>([...DEGS]), pow };
}

function expresion(rng: Rng, level: Level): Problem {
  for (let tries = 0; tries < 300; tries++) {
    // terms: lista de [signo, término]
    let terms: { sign: 1 | -1; term: Term }[];
    if (level === 1) {
      terms = [
        { sign: 1, term: { coef: 1, factors: [randomFactor(rng)] } },
        { sign: rng.pick([1, -1] as const), term: { coef: 1, factors: [randomFactor(rng)] } },
      ];
    } else if (level === 2) {
      const kind = rng.pick(['prod', 'sum', 'dif', 'doble'] as const);
      const f1 = randomFactor(rng);
      const f2 = randomFactor(rng);
      if (kind === 'prod') terms = [{ sign: 1, term: { coef: 1, factors: [f1, f2] } }];
      else if (kind === 'doble') terms = [{ sign: 1, term: { coef: 2, factors: [randomFactor(rng, false), randomFactor(rng, false)] } }];
      else terms = [{ sign: 1, term: { coef: 1, factors: [f1] } }, { sign: kind === 'sum' ? 1 : -1, term: { coef: 1, factors: [f2] } }];
    } else {
      const kind = rng.pick(['sq+sq', 'sq-sq', 'prod+prod', 'prod-prod'] as const);
      if (kind.startsWith('sq')) {
        terms = [
          { sign: 1, term: { coef: 1, factors: [randomFactor(rng, true, 2)] } },
          { sign: kind === 'sq+sq' ? 1 : -1, term: { coef: 1, factors: [randomFactor(rng, true, 2)] } },
        ];
      } else {
        terms = [
          { sign: 1, term: { coef: 1, factors: [randomFactor(rng), randomFactor(rng)] } },
          { sign: kind === 'prod+prod' ? 1 : -1, term: { coef: 1, factors: [randomFactor(rng), randomFactor(rng)] } },
        ];
      }
    }
    // Valor total.
    let total = Z.zero();
    for (const { sign, term } of terms) total = total.add(termZ(term).scale(sign));
    if (total.isZero()) continue;
    // Evita resultados negativos: si el primer sumando resta, intercambia el orden.
    if (total.value() < 0) {
      if (terms.length === 2 && terms[1].sign === -1) {
        terms = [{ sign: 1, term: terms[1].term }, { sign: -1, term: terms[0].term }];
        total = total.scale(-1);
      } else continue;
    }
    if (total.isRational() && (total.rational().equals(1) || total.rational().equals(0))) continue;
    if (terms.length === 2 && terms[0].term.factors.length === 1 && terms[1].term.factors.length === 1) {
      const a = terms[0].term.factors[0];
      const b = terms[1].term.factors[0];
      if (a.fn === b.fn && a.deg === b.deg && a.pow === b.pow) continue;
    }

    // Enunciado.
    const exprTex = terms
      .map(({ sign, term }, i) => `${i === 0 ? '' : sign === 1 ? ' + ' : ' - '}${termTexFull(term)}`)
      .join('');
    const exprEng = terms.map(({ sign, term }, i) => `${i === 0 ? '' : sign === 1 ? ' + ' : ' - '}${termEngine(term)}`).join('');

    // Pasos: sustituir, operar términos, combinar.
    const subst = terms
      .map(({ sign, term }, i) => `${i === 0 ? '' : sign === 1 ? ' + ' : ' - '}${termSubst(term)}`)
      .join('');
    const partials = terms.map(({ term }) => termZ(term));
    const partialTex = terms
      .map(({ sign }, i) => `${i === 0 ? '' : sign === 1 ? ' + ' : ' - '}${partials[i].isRational() || partials[i].k.filter((c) => !c.isZero()).length === 1 ? partials[i].tex() : `\\left(${partials[i].tex()}\\right)`}`)
      .join('');
    const first = terms[0].term.factors[0];
    const firstZ = factorZ(first);

    const steps = [
      step(
        r`Sustituye cada razón por su valor exacto (triángulos de $30^\circ$-$60^\circ$-$90^\circ$ y de $45^\circ$-$45^\circ$-$90^\circ$).`,
        subst,
        { prompt: r`¿Cuánto vale $${factorTex(first)}$?`, answer: firstZ.answer() },
      ),
    ];
    const needMult = terms.some(({ term }) => term.factors.length > 1 || term.factors[0].pow === 2 || term.coef === 2);
    if (needMult) {
      steps.push(
        step(
          terms.length === 2
            ? r`Efectúa las multiplicaciones y potencias de cada término (recuerda que $\sqrt{a}\cdot\sqrt{a} = a$ y $\sqrt{2}\cdot\sqrt{3} = \sqrt{6}$).`
            : r`Efectúa las multiplicaciones y simplifica; el resultado queda con el denominador racionalizado.`,
          terms.length === 2 ? r`${partialTex}` : r`${total.tex()}`,
        ),
      );
    }
    if (terms.length === 2) {
      steps.push(step(r`Suma o resta los términos (con común denominador) y deja el resultado simplificado.`, r`${total.tex()}`));
    }

    return {
      variant: 'expresion',
      statement: r`Calcula el valor exacto de $${exprTex}$. ${total.isRational() ? 'Escribe la respuesta como fracción simplificada.' : 'Deja el resultado simplificado y con el denominador racionalizado.'}`,
      answer: total.answer(),
      answerLatex: total.tex(),
      oracle: { kind: 'value', expr: exprEng } as Oracle,
      seconds: level === 1 ? 60 : level === 2 ? 80 : 120,
      hints: [
        r`Primero escribe el valor exacto de cada razón: por ejemplo, $\sen 30^\circ = \frac{1}{2}$, $\cos 45^\circ = \frac{\sqrt{2}}{2}$ y $\tan 60^\circ = \sqrt{3}$.`,
        r`Recuerda que $\sqrt{2}\cdot\sqrt{3} = \sqrt{6}$, $\sqrt{a}\cdot\sqrt{a} = a$ y que solo se pueden sumar radicales iguales.`,
      ],
      solution: steps,
    };
  }
  throw new Error('expresion: no se pudo generar');
}

function termTexFull(t: Term): string {
  return `${t.coef === 2 ? '2' : ''}${t.factors.map(factorTex).join(r`\cdot `)}`;
}
function termSubst(t: Term): string {
  const parts = t.factors.map((f) => {
    const v = exactValue(f.fn, f.deg);
    const base = v.tex();
    const simple = v.isRational() && v.rational().isInt();
    const alone = t.factors.length === 1 && t.coef === 1 && f.pow === 1;
    const shown = simple || alone ? base : `\\left(${base}\\right)`;
    return f.pow === 2 ? (simple ? `${base}^2` : `${shown}^2`) : shown;
  });
  return `${t.coef === 2 ? '2' : ''}${parts.join(r`\cdot `)}`;
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: lados de un triángulo especial                                 */
/* -------------------------------------------------------------------------- */

type Kind = 't45' | 't30';
/** Papel de cada lado: cuadrado de su longitud respecto al lado unidad s. */
const ROLE_SQ: Record<string, number> = { leg: 1, hyp45: 2, short: 1, long: 3, hyp30: 4 };

function ladoDesconocido(rng: Rng, level: Level): Problem {
  let kind: Kind;
  let given: 'leg' | 'hyp45' | 'short' | 'long' | 'hyp30';
  let unknown: 'leg' | 'hyp45' | 'short' | 'long' | 'hyp30';
  let g = 0;
  if (level === 1) {
    kind = rng.pick<Kind>(['t45', 't30']);
    if (kind === 't45') [given, unknown] = ['leg', 'hyp45'];
    else [given, unknown] = rng.pick([['short', 'long'], ['short', 'hyp30']] as const);
    g = rng.int(2, 9);
  } else if (level === 2) {
    kind = rng.pick<Kind>(['t45', 't30']);
    if (kind === 't45') [given, unknown] = ['hyp45', 'leg'];
    else [given, unknown] = rng.pick([['hyp30', 'short'], ['hyp30', 'long']] as const);
    g = 2 * rng.int(2, 9);
  } else {
    kind = rng.pick<Kind>(['t45', 't30', 't30']);
    if (kind === 't45') {
      [given, unknown] = ['hyp45', 'leg'];
      g = 2 * rng.int(1, 6) + 1;
    } else if (rng.bool()) {
      [given, unknown] = rng.pick([['long', 'short'], ['long', 'hyp30']] as const);
      g = rng.int(2, 9);
    } else {
      [given, unknown] = rng.pick([['hyp30', 'short'], ['hyp30', 'long']] as const);
      g = 2 * rng.int(1, 6) + 1;
    }
  }
  const bg = ROLE_SQ[given];
  const bu = ROLE_SQ[unknown];
  const mirror = rng.bool();

  // s = lado «unidad» (cateto de 45° o cateto menor de 30°-60°): s² = g² / bg.
  const s = sideRatio(g * g, bg);
  const x = sideRatio(g * g * bu, bg);
  const sTex = s.tex;

  // Etiquetas de la figura.
  const known = String(g);
  let fig: Figure;
  if (kind === 't45') {
    const labels = {
      b: given === 'leg' ? known : undefined,
      c: given === 'hyp45' ? known : 'x',
      a: unknown === 'leg' ? 'x' : undefined,
    };
    fig = triFigure({
      w: 1,
      h: 1,
      mirror,
      sides: labels,
      marks: [
        { at: 'A', label: r`45^\circ`, color: 'rojo' },
        { at: 'B', label: r`45^\circ`, color: 'rojo' },
      ],
      alt: `Triángulo rectángulo isósceles con dos ángulos de cuarenta y cinco grados. Un lado tiene su medida y otro está marcado con equis.`,
    });
  } else {
    const pos = { short: 'a', long: 'b', hyp30: 'c' } as const;
    const labels: { a?: string; b?: string; c?: string } = {};
    labels[pos[given as 'short' | 'long' | 'hyp30']] = known;
    labels[pos[unknown as 'short' | 'long' | 'hyp30']] = 'x';
    fig = triFigure({
      w: Math.sqrt(3),
      h: 1,
      mirror,
      sides: labels,
      marks: [
        { at: 'A', label: r`30^\circ`, color: 'rojo' },
        { at: 'B', label: r`60^\circ`, color: 'rojo' },
      ],
      alt: `Triángulo rectángulo con ángulos de treinta y sesenta grados. Un lado tiene su medida y otro está marcado con equis.`,
    });
  }

  // Relación del lado dado con s.
  const relation: Record<string, string> = {
    leg: r`s = ${g}`,
    hyp45: r`s\sqrt{2} = ${g}`,
    short: r`s = ${g}`,
    long: r`s\sqrt{3} = ${g}`,
    hyp30: r`2s = ${g}`,
  };
  const solveS: Record<string, string> = {
    leg: '',
    short: '',
    hyp45: r`s = \frac{${g}}{\sqrt{2}}`,
    long: r`s = \frac{${g}}{\sqrt{3}}`,
    hyp30: r`s = \frac{${g}}{2}`,
  };
  const unkForm: Record<string, string> = { leg: r`s`, hyp45: r`s\sqrt{2}`, short: r`s`, long: r`s\sqrt{3}`, hyp30: r`2s` };
  const sName = kind === 't45' ? 'el cateto' : 'el cateto menor';
  const sLine = solveS[given] === '' ? r`s = ${sTex}` : `${solveS[given]} = ${sTex}`;
  const sLineClean = solveS[given] !== '' && solveS[given].replace('s = ', '') === sTex ? r`s = ${sTex}` : sLine;

  // Oráculo independiente con razones trigonométricas.
  const oracleExpr: Record<string, string> = {
    'leg>hyp45': `${g}/cos(pi/4)`,
    'hyp45>leg': `${g}*cos(pi/4)`,
    'short>long': `${g}*tan(pi/3)`,
    'short>hyp30': `${g}/sin(pi/6)`,
    'long>short': `${g}*tan(pi/6)`,
    'long>hyp30': `${g}/cos(pi/6)`,
    'hyp30>short': `${g}*sin(pi/6)`,
    'hyp30>long': `${g}*cos(pi/6)`,
  };

  const triName = kind === 't45' ? r`$45^\circ$-$45^\circ$-$90^\circ$` : r`$30^\circ$-$60^\circ$-$90^\circ$`;
  const proportion = kind === 't45' ? r`s : s : s\sqrt{2}` : r`s : s\sqrt{3} : 2s`;
  const radicalAnswer = !x.rational;

  return {
    variant: 'lado-desconocido',
    statement: r`En el triángulo de la figura, un lado mide $${g}$ y otro lado mide $x$. Halla $x$ sin usar calculadora. ${radicalAnswer ? 'Deja la respuesta con radicales y sin radicales en el denominador.' : ''}`.trim(),
    figure: fig,
    answer: x.answer,
    answerLatex: x.tex,
    oracle: { kind: 'value', expr: oracleExpr[`${given}>${unknown}`] },
    seconds: level === 1 ? 50 : level === 2 ? 70 : 100,
    hints: [
      kind === 't45'
        ? r`En un triángulo ${triName} los catetos son iguales y la hipotenusa mide $\sqrt{2}$ veces un cateto.`
        : r`En un triángulo ${triName} los lados guardan la proporción $1 : \sqrt{3} : 2$ (cateto menor : cateto mayor : hipotenusa).`,
      r`Llama $s$ ${kind === 't45' ? 'al cateto' : 'al cateto menor'} y escribe cada lado en términos de $s$.`,
    ],
    solution: [
      step(
        kind === 't45'
          ? r`En un triángulo ${triName} los dos catetos son iguales. Si cada uno mide $s$, por Pitágoras la hipotenusa mide $\sqrt{s^2 + s^2} = s\sqrt{2}$. Proporción:`
          : r`Un triángulo ${triName} es la mitad de un triángulo equilátero. Si el cateto menor mide $s$, la hipotenusa mide $2s$ y, por Pitágoras, el cateto mayor mide $s\sqrt{3}$. Proporción (menor : mayor : hipotenusa):`,
        proportion,
      ),
      step(
        solveS[given] === ''
          ? r`El lado dado es justamente ${sName}: $s = ${g}$.`
          : r`El lado dado es ${given === 'hyp45' || given === 'hyp30' ? 'la hipotenusa' : 'el cateto mayor'}. Iguálalo a su expresión en $s$ y despeja $s$${s.rational ? '' : ' (racionaliza si hace falta)'}.`,
        solveS[given] === '' ? r`s = ${g}` : r`${relation[given]} \;\Rightarrow\; ${sLineClean}`,
        { prompt: r`¿Cuánto vale $s$ (${sName})?`, answer: s.answer },
      ),
      step(
        r`El lado $x$ es ${unknown === 'hyp45' ? 'la hipotenusa' : unknown === 'hyp30' ? 'la hipotenusa' : unknown === 'long' ? 'el cateto mayor' : unknown === 'short' ? 'el cateto menor' : 'un cateto'}: vale $${unkForm[unknown]}$. Sustituye $s$.`,
        unknown === 'leg' || unknown === 'short' ? r`x = s = ${x.tex}` : r`x = ${unkForm[unknown]} = ${x.tex}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: ángulo a partir de un valor exacto                             */
/* -------------------------------------------------------------------------- */

const FORMS: Record<Fn6, Record<Deg, string[]>> = {
  sen: { 30: [r`\frac{1}{2}`], 45: [r`\frac{\sqrt{2}}{2}`, r`\frac{1}{\sqrt{2}}`], 60: [r`\frac{\sqrt{3}}{2}`] },
  cos: { 30: [r`\frac{\sqrt{3}}{2}`], 45: [r`\frac{\sqrt{2}}{2}`, r`\frac{1}{\sqrt{2}}`], 60: [r`\frac{1}{2}`] },
  tan: { 30: [r`\frac{\sqrt{3}}{3}`, r`\frac{1}{\sqrt{3}}`], 45: [r`1`], 60: [r`\sqrt{3}`] },
  csc: { 30: [r`2`], 45: [r`\sqrt{2}`], 60: [r`\frac{2\sqrt{3}}{3}`, r`\frac{2}{\sqrt{3}}`] },
  sec: { 30: [r`\frac{2\sqrt{3}}{3}`, r`\frac{2}{\sqrt{3}}`], 45: [r`\sqrt{2}`], 60: [r`2`] },
  cot: { 30: [r`\sqrt{3}`], 45: [r`1`], 60: [r`\frac{\sqrt{3}}{3}`, r`\frac{1}{\sqrt{3}}`] },
};

function anguloDesdeValor(rng: Rng, level: Level): Problem {
  for (let tries = 0; tries < 100; tries++) {
    const fn = rng.pick<Fn6>(level === 1 ? ['sen', 'cos', 'tan'] : [...FN6]);
    const deg = rng.pick<Deg>([...DEGS]);
    if (deg === 45 && (fn === 'tan' || fn === 'cot') && !rng.bool(0.15)) continue;
    const forms = FORMS[fn][deg];
    const shown = level === 3 && forms.length > 1 ? forms[1] : forms[0];
    const z = exactValue(fn, deg);
    const nonRationalized = shown !== forms[0];
    const values = DEGS.map((d) => exactValue(fn, d));
    const mid = exactValue(fn, 45);

    return {
      variant: 'angulo-desde-valor',
      statement: r`Sea $\theta$ un ángulo agudo con $${FN_TEX[fn]}\,\theta = ${shown}$. ¿Cuánto mide $\theta$, en grados?`,
      answer: ans.num(deg, { unit: '°' }),
      oracle: { kind: 'roots', lhs: fnEngine(fn, 'x*pi/180'), rhs: z.expr(), var: 'x' },
      seconds: level === 1 ? 40 : 60,
      hints: [
        r`Los únicos ángulos agudos con valores exactos «de memoria» son $30^\circ$, $45^\circ$ y $60^\circ$: busca cuál de los tres da este valor.`,
        r`Si el valor tiene un radical en el denominador, racionalízalo para compararlo con la tabla.`,
      ],
      solution: [
        step(
          nonRationalized
            ? r`Racionaliza el denominador para poder comparar con los valores conocidos.`
            : r`El valor ya tiene el denominador racionalizado, así que se puede comparar directamente.`,
          nonRationalized ? r`${shown} = ${z.tex()}` : r`${FN_TEX[fn]}\,\theta = ${z.tex()}`,
        ),
        step(
          r`Escribe los valores ${fn === 'sen' || fn === 'cos' ? 'del' : 'de la'} ${FN_NAME[fn]} en $30^\circ$, $45^\circ$ y $60^\circ$ (triángulos especiales).`,
          r`${FN_TEX[fn]}\, 30^\circ = ${values[0].tex()}, \quad ${FN_TEX[fn]}\, 45^\circ = ${values[1].tex()}, \quad ${FN_TEX[fn]}\, 60^\circ = ${values[2].tex()}`,
          { prompt: r`¿Cuánto vale $${FN_TEX[fn]}\, 45^\circ$?`, answer: mid.answer() },
        ),
        step(r`El valor coincide con el de $${fmt.deg(deg)}$.`, r`\theta = ${fmt.deg(deg)}`),
      ],
    };
  }
  throw new Error('angulo-desde-valor: no se pudo generar');
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'trig-triangulos/triangulos-especiales',

  lesson: {
    intro: r`Dos triángulos rectángulos tienen lados que se escriben con raíces exactas: el de $45^\circ$-$45^\circ$-$90^\circ$ (la mitad de un cuadrado) y el de $30^\circ$-$60^\circ$-$90^\circ$ (la mitad de un triángulo equilátero). Con ellos se obtienen los valores exactos de las razones trigonométricas de $30^\circ$, $45^\circ$ y $60^\circ$ sin calculadora. Estos valores aparecen todo el tiempo en trigonometría y cálculo, y conviene saber deducirlos en lugar de memorizarlos a ciegas.`,

    visual: {
      text: r`En el primer triángulo, los dos catetos \naranja{miden $1$} y la hipotenusa \azul{mide $\sqrt{2}$} (Pitágoras). En el segundo, se corta un triángulo equilátero de lado $2$ por su altura: queda un triángulo con cateto menor \verde{$1$}, hipotenusa \azul{$2$} y cateto mayor \naranja{$\sqrt{3}$}, y sus ángulos son $30^\circ$ (frente al lado más corto) y $60^\circ$ (frente al más largo).

Lee las razones directamente de los triángulos. Por ejemplo, en el de $30^\circ$: $\sen 30^\circ = \frac{\verde{1}}{\azul{2}}$ y $\cos 30^\circ = \frac{\naranja{\sqrt{3}}}{\azul{2}}$. La tabla reúne los resultados.`,
      figures: [
        {
          figure: specialFigure(45, 45),
          caption: r`Triángulo de $45^\circ$: catetos \naranja{$1$} y \verde{$1$}, hipotenusa \azul{$\sqrt{2}$}.`,
        },
        {
          figure: graph({
            x: [-1, 3],
            y: [-1, 2.8],
            axes: false,
            equalAspect: true,
            segments: [
              { from: [0, 0], to: [1, 0], color: 'verde', label: r`1` },
              { from: [1, 0], to: [2, 0], color: 'verde', label: r`1` },
              { from: [0, 0], to: [1, Math.sqrt(3)], color: 'azul', label: r`2` },
              { from: [1, Math.sqrt(3)], to: [2, 0], color: 'azul', label: r`2` },
              { from: [1, Math.sqrt(3)], to: [1, 0], color: 'naranja', dashed: true, label: r`\sqrt{3}` },
            ],
            arcs: [
              { cx: 0, cy: 0, r: 0.5, from: 0, to: Math.PI / 3, color: 'rojo', label: r`60^\circ` },
              { cx: 1, cy: Math.sqrt(3), r: 0.5, from: (-2 * Math.PI) / 3, to: -Math.PI / 2, color: 'rojo', label: r`30^\circ` },
            ],
            alt: `Triángulo equilátero de lado dos dividido por una altura punteada de longitud raíz de tres. Cada mitad es un triángulo con ángulos de treinta, sesenta y noventa grados.`,
          }),
          caption: r`Triángulo equilátero de lado $2$ cortado por su altura: la base se parte en dos tramos de \verde{$1$} y la altura mide \naranja{$\sqrt{3}$}.`,
        },
        {
          figure: specialFigure(30, 30),
          caption: r`Triángulo de $30^\circ$-$60^\circ$-$90^\circ$: lados \verde{$1$}, \naranja{$\sqrt{3}$} y \azul{$2$}.`,
        },
        {
          figure: table({
            headers: [r`$\theta$`, r`$\sen\theta$`, r`$\cos\theta$`, r`$\tan\theta$`],
            rows: [
              [r`$30^\circ$`, r`$\frac{1}{2}$`, r`$\frac{\sqrt{3}}{2}$`, r`$\frac{\sqrt{3}}{3}$`],
              [r`$45^\circ$`, r`$\frac{\sqrt{2}}{2}$`, r`$\frac{\sqrt{2}}{2}$`, r`$1$`],
              [r`$60^\circ$`, r`$\frac{\sqrt{3}}{2}$`, r`$\frac{1}{2}$`, r`$\sqrt{3}$`],
            ],
            alt: `Tabla con el seno, el coseno y la tangente de treinta, cuarenta y cinco y sesenta grados con sus valores exactos.`,
          }),
          caption: r`Valores exactos. Las recíprocas se obtienen invirtiendo: $\csc 60^\circ = \frac{2}{\sqrt{3}} = \frac{2\sqrt{3}}{3}$.`,
        },
      ],
    },

    auditory: {
      script:
        'Para encontrar estos valores no hace falta memorizar nada: basta con dos dibujos. El primero es un cuadrado de lado uno. Si lo cortas por la diagonal, obtienes un triángulo con dos ángulos de cuarenta y cinco grados, dos catetos que miden uno, y una hipotenusa que mide raíz de dos. ' +
        'El segundo dibujo es un triángulo equilátero de lado dos. Si lo cortas por la mitad con una altura, obtienes un triángulo con ángulos de treinta y sesenta grados. Su base mide uno, su hipotenusa mide dos, y su altura mide raíz de tres. ' +
        'Con esos lados calculas lo que quieras. Por ejemplo, el seno de treinta grados es opuesto entre hipotenusa: uno entre dos. El seno de sesenta grados es raíz de tres entre dos. Y la tangente de cuarenta y cinco grados es uno entre uno, o sea, uno. ' +
        'Un truco: el seno de treinta, cuarenta y cinco y sesenta es raíz de uno, raíz de dos y raíz de tres, todo entre dos.',
      mnemonic: 'Seno de 30, 45 y 60: raíz de 1, raíz de 2 y raíz de 3, todo entre 2. El coseno va en orden inverso.',
      selfTalk: 'Explica en voz alta cómo obtienes el seno y el coseno de sesenta grados a partir de un triángulo equilátero de lado dos, sin mirar la tabla.',
    },

    reading: {
      text: r`**Triángulo de $45^\circ$-$45^\circ$-$90^\circ$.** Al cortar un cuadrado de lado $1$ por una diagonal se obtiene un triángulo rectángulo isósceles con catetos $1$ y $1$. Por el teorema de Pitágoras la hipotenusa es $\sqrt{1^2 + 1^2} = \sqrt{2}$. Sus lados guardan la proporción $1 : 1 : \sqrt{2}$.

**Triángulo de $30^\circ$-$60^\circ$-$90^\circ$.** Al cortar un triángulo equilátero de lado $2$ por una altura se obtiene un triángulo rectángulo con hipotenusa $2$, cateto menor $1$ (la mitad de la base) y cateto mayor $\sqrt{2^2 - 1^2} = \sqrt{3}$. El cateto menor está frente a $30^\circ$ y el mayor frente a $60^\circ$. Proporción: $1 : \sqrt{3} : 2$.

**Valores exactos.** Aplicando $\sen = \frac{\text{op}}{\text{hip}}$, $\cos = \frac{\text{ad}}{\text{hip}}$ y $\tan = \frac{\text{op}}{\text{ad}}$:

$$\sen 30^\circ = \tfrac{1}{2},\quad \sen 45^\circ = \tfrac{\sqrt{2}}{2},\quad \sen 60^\circ = \tfrac{\sqrt{3}}{2}$$

$$\tan 30^\circ = \tfrac{\sqrt{3}}{3},\quad \tan 45^\circ = 1,\quad \tan 60^\circ = \sqrt{3}$$

y $\cos\theta = \sen(90^\circ - \theta)$. Las recíprocas se obtienen invirtiendo y racionalizando.

**Procedimiento.** (1) Dibuja el triángulo especial. (2) Marca el ángulo y nombra op, ad e hip. (3) Escribe el cociente, simplifica y racionaliza.

**Notas.**

- Con un triángulo de otro tamaño ($k$ veces mayor) las razones no cambian.
- Se racionaliza porque $\frac{1}{\sqrt{3}} = \frac{\sqrt{3}}{3}$ es la forma estándar de escribir el resultado.`,
      terms: [
        { term: 'Triángulo 45°-45°-90°', def: r`Triángulo rectángulo isósceles; sus lados guardan la proporción $1 : 1 : \sqrt{2}$.` },
        { term: 'Triángulo 30°-60°-90°', def: r`Mitad de un triángulo equilátero; sus lados guardan la proporción $1 : \sqrt{3} : 2$.` },
        { term: 'Racionalizar', def: r`Reescribir una fracción para que no tenga radicales en el denominador, multiplicando arriba y abajo por el radical.` },
      ],
    },

    kinesthetic: {
      activity: r`Toma una hoja cuadrada de papel, dóblala por la diagonal y mide: la diagonal debe valer $\sqrt{2} \approx 1.41$ veces el lado. Luego dibuja un triángulo equilátero con regla y compás, trázale una altura y mide: ¿cuánto valen la base partida y la altura frente al lado? Después usa el deslizador $a$ de abajo para elegir $30^\circ$, $45^\circ$ o $60^\circ$ y **predice** la lectura de $\sen\theta$ antes de ver el valor. Compara cada lectura con $\frac{\sqrt{1}}{2}$, $\frac{\sqrt{2}}{2}$ y $\frac{\sqrt{3}}{2}$.`,
      explore: {
        params: [
          { name: 'a', label: r`a \text{ (grados)}`, min: 30, max: 60, step: 15, value: 30 },
          { name: 'c', label: r`c \text{ (hipotenusa)}`, min: 2, max: 6, step: 1, value: 4 },
        ],
        graph: graph({
          x: [-1.2, 7],
          y: [-1.2, 7],
          axes: false,
          equalAspect: true,
          segments: [
            { from: [0, 0], to: ['c*cos(a*pi/180)', 0], color: 'naranja', label: r`\text{ad}` },
            { from: ['c*cos(a*pi/180)', 0], to: ['c*cos(a*pi/180)', 'c*sin(a*pi/180)'], color: 'verde', label: r`\text{op}` },
            { from: [0, 0], to: ['c*cos(a*pi/180)', 'c*sin(a*pi/180)'], color: 'azul', label: r`\text{hip}` },
          ],
          arcs: [{ cx: 0, cy: 0, r: 0.9, from: 0, to: 'a*pi/180', color: 'rojo', label: r`\theta` }],
          alt: `Triángulo rectángulo con ángulo theta de treinta, cuarenta y cinco o sesenta grados según el deslizador; el tamaño cambia con la hipotenusa.`,
        }),
        readouts: [
          { label: r`$\sen\theta$`, expr: 'sin(a*pi/180)', decimals: 4 },
          { label: r`$\cos\theta$`, expr: 'cos(a*pi/180)', decimals: 4 },
          { label: r`$\tan\theta$`, expr: 'tan(a*pi/180)', decimals: 4 },
          { label: r`$\frac{\sqrt{2}}{2}$ (para comparar)`, expr: 'sqrt(2)/2', decimals: 4 },
          { label: r`$\frac{\sqrt{3}}{2}$ (para comparar)`, expr: 'sqrt(3)/2', decimals: 4 },
        ],
        prompt: r`Elige $a = 30$, $45$ y $60$. Anota qué lecturas coinciden con $\frac{1}{2}$, con $\frac{\sqrt{2}}{2}$ y con $\frac{\sqrt{3}}{2}$. Cambia $c$: ¿se modifican las lecturas?`,
      },
    },

    formulas: [
      r`1 : 1 : \sqrt{2} \quad (45^\circ\text{-}45^\circ\text{-}90^\circ), \qquad 1 : \sqrt{3} : 2 \quad (30^\circ\text{-}60^\circ\text{-}90^\circ)`,
      r`\sen 30^\circ = \tfrac{1}{2}, \quad \sen 45^\circ = \tfrac{\sqrt{2}}{2}, \quad \sen 60^\circ = \tfrac{\sqrt{3}}{2}`,
      r`\cos 30^\circ = \tfrac{\sqrt{3}}{2}, \quad \cos 45^\circ = \tfrac{\sqrt{2}}{2}, \quad \cos 60^\circ = \tfrac{1}{2}`,
      r`\tan 30^\circ = \tfrac{\sqrt{3}}{3}, \quad \tan 45^\circ = 1, \quad \tan 60^\circ = \sqrt{3}`,
    ],

    mistakes: [
      {
        wrong: r`$\sen 30^\circ = \frac{\sqrt{3}}{2}$ y $\sen 60^\circ = \frac{1}{2}$`,
        right: r`$\sen 30^\circ = \frac{1}{2}$ y $\sen 60^\circ = \frac{\sqrt{3}}{2}$`,
        why: r`Se intercambian los valores. Fíjate en el triángulo: el ángulo menor ($30^\circ$) está frente al cateto menor ($1$), así que su seno es el menor ($\frac{1}{2}$).`,
      },
      {
        wrong: r`$\sen 45^\circ = \frac{1}{2}$`,
        right: r`$\sen 45^\circ = \frac{1}{\sqrt{2}} = \frac{\sqrt{2}}{2}$`,
        why: r`En el triángulo de $45^\circ$ la hipotenusa es $\sqrt{2}$, no $2$. El cateto $1$ dividido entre $\sqrt{2}$ da $\frac{1}{\sqrt{2}}$, que al racionalizar es $\frac{\sqrt{2}}{2}$.`,
      },
      {
        wrong: r`$\cot 60^\circ = \frac{1}{\sqrt{3}}$ (se deja así)`,
        right: r`$\cot 60^\circ = \frac{1}{\sqrt{3}} = \frac{\sqrt{3}}{3}$`,
        why: r`Hay que racionalizar: multiplica arriba y abajo por $\sqrt{3}$. Los dos valores son iguales, pero la forma estándar no deja radicales en el denominador.`,
      },
    ],

    realWorld: r`Las escuadras de dibujo técnico son exactamente estos dos triángulos. Con sus medidas se calculan, sin calculadora, la inclinación de un techo, la longitud de una escalera apoyada o las componentes de una fuerza a $30^\circ$, $45^\circ$ o $60^\circ$.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'expresion':
        return expresion(rng, level);
      case 'lado-desconocido':
        return ladoDesconocido(rng, level);
      case 'angulo-desde-valor':
        return anguloDesdeValor(rng, level);
      default:
        return valorExacto(rng, level);
    }
  },
});
