/**
 * Términos semejantes y propiedad distributiva: reducir expresiones lineales, eliminar
 * paréntesis (también con signo menos delante) y reconocer términos semejantes.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { joinTokens, monoEx, monoTex, type Mono, type Token } from './_reales-b';

const VARIANTS = ['reducir', 'distributiva', 'parentesis-menos', 'reconocer'] as const;
type Variant = (typeof VARIANTS)[number];

/* -------------------------------------------------------------------------- */
/*  Modelo                                                                     */
/* -------------------------------------------------------------------------- */

interface Term {
  c: Frac;
  /** Parte literal; vacía para un número. En esta unidad cada monomio lleva a lo más una letra (o un producto en `reconocer`). */
  vars: Mono;
}
type Piece = { kind: 'term'; t: Term } | { kind: 'group'; k: Frac; inner: Term[] };

const F = (n: number | Frac, d = 1): Frac => (n instanceof Frac ? n : Frac.of(n, d));
const T = (c: number | Frac, v?: string): Term => ({ c: F(c), vars: v ? [[v, 1]] : [] });
const plain = (t: Term): Piece => ({ kind: 'term', t });
const group = (k: number | Frac, inner: Term[]): Piece => ({ kind: 'group', k: F(k), inner });

const termTex = (t: Term): string => (t.vars.length ? fmt.coef(t.c.abs(), monoTex(t.vars)) : fmt.num(t.c.abs()));
const innerTex = (ts: Term[]): string => fmt.terms(ts.map((t) => [t.c, monoTex(t.vars)] as [Frac, string]));
const innerEx = (ts: Term[]): string => ts.map((t) => (t.vars.length ? `(${t.c.toExpr()})*${monoEx(t.vars)}` : `(${t.c.toExpr()})`)).join(' + ');

/** Texto del número de afuera (sin signo): vacío si vale 1. */
const kTex = (k: Frac): string => (k.abs().equals(1) ? '' : fmt.num(k.abs()));

function piecesTex(ps: Piece[]): string {
  const tokens: Token[] = ps.map((p) =>
    p.kind === 'term'
      ? { neg: p.t.c.sign() < 0, text: termTex(p.t) }
      : { neg: p.k.sign() < 0, text: `${kTex(p.k)}(${innerTex(p.inner)})` },
  );
  return joinTokens(tokens);
}

function piecesEx(ps: Piece[]): string {
  return ps
    .map((p) =>
      p.kind === 'term'
        ? p.t.vars.length
          ? `(${p.t.c.toExpr()})*${monoEx(p.t.vars)}`
          : `(${p.t.c.toExpr()})`
        : `(${p.k.toExpr()})*(${innerEx(p.inner)})`,
    )
    .join(' + ');
}

/** Términos después de aplicar la propiedad distributiva (sin reducir). */
function expand(ps: Piece[]): Term[] {
  return ps.flatMap((p) => (p.kind === 'term' ? [p.t] : p.inner.map((t) => ({ c: t.c.mul(p.k), vars: t.vars }))));
}

const classKey = (t: Term): string => t.vars.map(([v, e]) => `${v}${e}`).join('');

/** Agrupa los términos por parte literal conservando el orden de aparición de cada clase. */
function classes(ts: Term[], order: string[]): { key: string; vars: Mono; terms: Term[] }[] {
  const map = new Map<string, { key: string; vars: Mono; terms: Term[] }>();
  for (const t of ts) {
    const k = classKey(t);
    if (!map.has(k)) map.set(k, { key: k, vars: t.vars, terms: [] });
    map.get(k)!.terms.push(t);
  }
  const list = [...map.values()];
  // Primero las clases con letras (en el orden dado), al final los números.
  const rank = (c: { key: string }): number => {
    if (c.key === '') return 1000;
    const i = order.findIndex((v) => c.key.startsWith(v));
    return i < 0 ? 500 : i;
  };
  return list.sort((a, b) => rank(a) - rank(b));
}

const sumC = (ts: Term[]): Frac => ts.reduce((acc, t) => acc.add(t.c), Frac.ZERO);

function netTerms(ps: Piece[], order: string[]): Term[] {
  return classes(expand(ps), order).map((c) => ({ c: sumC(c.terms), vars: c.vars }));
}

/** Resultado simplificado: LaTeX y sintaxis del motor. */
function netTex(net: Term[]): string {
  return fmt.terms(net.map((t) => [t.c, monoTex(t.vars)] as [Frac, string]));
}
function netEx(net: Term[]): string {
  return ex.terms(net.map((t) => [t.c, monoEx(t.vars)] as [Frac, string]));
}

/** ¿Es una buena expresión? Cada letra sobrevive con coeficiente no nulo y el número también. */
function goodNet(net: Term[], order: string[], wantConst: boolean): boolean {
  for (const v of order) {
    const t = net.find((x) => x.vars.length === 1 && x.vars[0]![0] === v);
    if (!t || t.c.isZero()) return false;
    if (t.c.d > 12 || t.c.abs().cmp(40) > 0) return false;
  }
  const k = net.find((x) => x.vars.length === 0);
  if (wantConst && (!k || k.c.isZero())) return false;
  if (k && (k.c.d > 12 || k.c.abs().cmp(80) > 0)) return false;
  return true;
}

/* -------------------------------------------------------------------------- */
/*  Solución                                                                   */
/* -------------------------------------------------------------------------- */

function simplifySteps(ps: Piece[], order: string[]): SolutionStep[] {
  const hasGroup = ps.some((p) => p.kind === 'group');
  const expanded = expand(ps);
  const cls = classes(expanded, order);
  const net = netTerms(ps, order);
  const out: SolutionStep[] = [];

  if (hasGroup) {
    const groups = ps.filter((p): p is Extract<Piece, { kind: 'group' }> => p.kind === 'group');
    const allUnit = groups.every((g) => g.k.abs().equals(1));
    const firstNeg = groups.find((g) => g.k.sign() < 0);
    const g0 = groups.find((g) => g.k.sign() < 0) ?? groups.find((g) => !g.k.abs().equals(1)) ?? groups[0]!;
    const c0 = g0.inner[g0.inner.length - 1]!.c;
    out.push(
      step(
        allUnit
          ? r`Un signo menos delante de un paréntesis multiplica cada término de adentro por $-1$: **cambia el signo de todos** (también el de los números). Si el signo es más, el paréntesis se quita sin cambiar nada.`
          : firstNeg
            ? r`Aplica la propiedad distributiva: el número de afuera multiplica **a cada término** del paréntesis. Si ese número es negativo, cambia el signo de cada término de adentro.`
            : r`Aplica la propiedad distributiva: el número de afuera multiplica **a cada término** del paréntesis, no solo al primero.`,
        fmt.terms(expanded.map((t) => [t.c, monoTex(t.vars)] as [Frac, string])),
        {
          prompt: r`¿Cuánto vale $${fmt.paren(g0.k)} \cdot ${fmt.paren(c0)}$?`,
          answer: ans.frac(g0.k.mul(c0).n, g0.k.mul(c0).d),
        },
      ),
    );
  }

  const groupTokens: Token[] = cls.map((c) =>
    c.terms.length > 1
      ? { neg: false, text: `(${fmt.terms(c.terms.map((t) => [t.c, monoTex(t.vars)] as [Frac, string]))})` }
      : { neg: c.terms[0]!.c.sign() < 0, text: termTex(c.terms[0]!) },
  );
  out.push(
    step(
      r`Los **términos semejantes** tienen la misma parte literal (las mismas letras con los mismos exponentes); los números sueltos también son semejantes entre sí. Agrúpalos.`,
      joinTokens(groupTokens),
    ),
  );

  const sumTokens: Token[] = cls.map((c) =>
    c.terms.length > 1
      ? { neg: false, text: `(${fmt.terms(c.terms.map((t) => [t.c, ''] as [Frac, string]))})${monoTex(c.vars)}` }
      : { neg: c.terms[0]!.c.sign() < 0, text: termTex(c.terms[0]!) },
  );
  const firstVar = net.find((t) => t.vars.length > 0)!;
  const firstClass = cls.find((c) => classKey(c.terms[0]!) === classKey(firstVar))!;
  out.push(
    step(
      r`Suma los coeficientes de cada grupo; la parte literal se queda igual.`,
      joinTokens(sumTokens),
      firstClass.terms.length > 1
        ? {
            prompt: r`¿Cuál es el coeficiente total de $${monoTex(firstVar.vars)}$ (la suma de los coeficientes de ese grupo)?`,
            answer: ans.frac(firstVar.c.n, firstVar.c.d),
          }
        : undefined,
    ),
  );

  out.push(step(r`Escribe el resultado: ya no quedan paréntesis ni términos semejantes.`, netTex(net)));
  return out;
}

function simplifyProblem(variant: Variant, statement: string, ps: Piece[], order: string[], seconds: number, hints: string[]): Problem {
  const net = netTerms(ps, order);
  return {
    variant,
    statement,
    answer: ans.expr(netEx(net), { form: 'simplified' }),
    answerLatex: netTex(net),
    oracle: { kind: 'equiv', expr: piecesEx(ps) },
    seconds,
    hints,
    solution: simplifySteps(ps, order),
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: reducir términos semejantes                                    */
/* -------------------------------------------------------------------------- */

const VAR_PAIRS = [
  ['x', 'y'],
  ['a', 'b'],
  ['m', 'n'],
  ['p', 'q'],
];

function reducir(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 300; i++) {
    const order = level === 1 ? [rng.pick(['x', 'x', 't', 'n', 'm'])] : rng.pick(VAR_PAIRS);
    const terms: Term[] = [];
    if (level === 1) {
      terms.push(T(rng.intNZ(-8, 8), order[0]), T(rng.intNZ(-8, 8), order[0]), T(rng.intNZ(-9, 9)), T(rng.intNZ(-9, 9)));
    } else if (level === 2) {
      for (const v of order) terms.push(T(rng.intNZ(-8, 8), v), T(rng.intNZ(-8, 8), v));
      terms.push(T(rng.intNZ(-9, 9)));
      if (rng.bool(0.5)) terms.push(T(rng.intNZ(-9, 9)));
    } else {
      const dens = order.map(() => rng.pick([2, 3, 4]));
      order.forEach((v, k) => {
        terms.push(T(Frac.of(rng.intNZ(-9, 9), dens[k]!), v), T(Frac.of(rng.intNZ(-9, 9), dens[k]!), v));
      });
      terms.push(T(Frac.of(rng.intNZ(-9, 9), rng.pick([2, 3, 4]))), T(rng.intNZ(-9, 9)));
      if (rng.bool(0.4)) terms.push(T(Frac.of(rng.intNZ(-9, 9), dens[0]!), order[0]));
    }
    const ps = rng.shuffle(terms).map(plain);
    // Evita que el primer término quede constante en niveles bajos y que todo sea negativo.
    if (terms.every((t) => t.c.sign() < 0)) continue;
    const net = netTerms(ps, order);
    if (!goodNet(net, order, true)) continue;
    // Debe haber algo que reducir en cada clase de letra.
    if (level >= 2 && net.length < order.length + 1) continue;
    // Evita expresiones en las que ya hay un único término de alguna clase.
    return simplifyProblem(
      'reducir',
      r`Simplifica la expresión reduciendo los términos semejantes: $${piecesTex(ps)}$.`,
      ps,
      order,
      level === 1 ? 45 : level === 2 ? 75 : 110,
      [
        r`Marca con el mismo color los términos que tienen la misma letra; los números sueltos forman otro grupo.`,
        r`Suma los coeficientes de cada grupo y deja la letra igual: $5x - 2x = (5 - 2)x$.`,
      ],
    );
  }
  throw new Error('reducir: no se pudo generar');
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: propiedad distributiva                                         */
/* -------------------------------------------------------------------------- */

function distributiva(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 400; i++) {
    let ps: Piece[];
    let order: string[];
    if (level === 1) {
      const v = rng.pick(['x', 'x', 't', 'n']);
      order = [v];
      const g = group(rng.int(2, 6), [T(rng.intNZ(-5, 5), v), T(rng.intNZ(-9, 9))]);
      const extra = rng.bool(0.5) ? plain(T(rng.intNZ(-9, 9))) : plain(T(rng.intNZ(-5, 5), v));
      ps = rng.bool(0.7) ? [g, extra] : [extra, g];
    } else if (level === 2) {
      const twoVars = rng.bool(0.4);
      if (twoVars) {
        order = rng.pick(VAR_PAIRS);
        const [u, w] = order as [string, string];
        ps = [
          group(rng.intNZ(-5, 5, [1, -1]), [T(rng.intNZ(-5, 5), u), T(rng.intNZ(-5, 5), w)]),
          group(rng.intNZ(-5, 5, [1, -1]), [T(rng.intNZ(-5, 5), u), T(rng.intNZ(-5, 5), w)]),
        ];
      } else {
        const v = rng.pick(['x', 'x', 't', 'n']);
        order = [v];
        ps = [
          group(rng.intNZ(-6, 6, [1, -1]), [T(rng.intNZ(-5, 5), v), T(rng.intNZ(-9, 9))]),
          group(rng.intNZ(-6, 6, [1, -1]), [T(rng.intNZ(-5, 5), v), T(rng.intNZ(-9, 9))]),
          plain(T(rng.intNZ(-9, 9))),
        ];
      }
    } else {
      const v = rng.pick(['x', 'x', 'y', 'n']);
      order = [v];
      const q = rng.pick([2, 3, 4]);
      const p = rng.intNZ(-3, 3);
      const q2 = rng.pick([2, 3]);
      const p2 = rng.intNZ(-3, 3);
      ps = [
        group(Frac.of(p, q), [T(q * rng.intNZ(-4, 4), v), T(q * rng.intNZ(-4, 4))]),
        group(Frac.of(p2, q2), [T(q2 * rng.intNZ(-4, 4), v), T(q2 * rng.intNZ(-4, 4))]),
      ];
      if (rng.bool(0.6)) ps.push(plain(T(rng.intNZ(-9, 9))));
      if (rng.bool(0.5)) ps = rng.shuffle(ps);
    }
    const net = netTerms(ps, order);
    if (!goodNet(net, order, level !== 2 || order.length === 1)) continue;
    if (level === 2 && order.length === 2 && net.length !== 2) continue;
    if (ps.some((p) => p.kind === 'group' && p.k.abs().cmp(1) === 0)) continue;
    return simplifyProblem(
      'distributiva',
      r`Elimina los paréntesis y simplifica: $${piecesTex(ps)}$.`,
      ps,
      order,
      level === 1 ? 60 : level === 2 ? 100 : 140,
      [
        r`Multiplica el número de afuera por cada término del paréntesis: $a(b + c) = ab + ac$. Si el número es negativo, ten cuidado con los signos.`,
        r`Cuando ya no haya paréntesis, reúne los términos semejantes y súmalos.`,
      ],
    );
  }
  throw new Error('distributiva: no se pudo generar');
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: signo menos delante del paréntesis                             */
/* -------------------------------------------------------------------------- */

function parentesisMenos(rng: Rng, level: Level): Problem {
  for (let i = 0; i < 400; i++) {
    let ps: Piece[];
    let order: string[];
    if (level === 1) {
      const v = rng.pick(['x', 'x', 't', 'n']);
      order = [v];
      const lead: Piece[] = rng.bool(0.6) ? [plain(T(rng.intNZ(-9, 9), v))] : [plain(T(rng.intNZ(-9, 9), v)), plain(T(rng.intNZ(-9, 9)))];
      ps = [...lead, group(-1, [T(rng.intNZ(-6, 6), v), T(rng.intNZ(-9, 9))])];
    } else if (level === 2) {
      const v = rng.pick(['x', 'x', 'y', 'a']);
      order = [v];
      ps = [group(1, [T(rng.intNZ(-6, 6), v), T(rng.intNZ(-9, 9))]), group(-1, [T(rng.intNZ(-6, 6), v), T(rng.intNZ(-9, 9))])];
      if (rng.bool(0.5)) ps.push(plain(T(rng.intNZ(-9, 9), v)));
      if (rng.bool(0.4)) ps = rng.shuffle(ps);
    } else {
      const twoVars = rng.bool(0.5);
      if (twoVars) {
        order = rng.pick(VAR_PAIRS);
        const [u, w] = order as [string, string];
        ps = [
          group(-1, [T(rng.intNZ(-6, 6), u), T(rng.intNZ(-6, 6), w)]),
          group(rng.int(2, 5), [T(rng.intNZ(-5, 5), u), T(rng.intNZ(-5, 5), w)]),
        ];
        if (rng.bool(0.4)) ps = rng.shuffle(ps);
      } else {
        const v = rng.pick(['x', 'y', 'n']);
        order = [v];
        ps = [plain(T(rng.intNZ(-9, 9))), group(-rng.int(1, 3), [T(rng.intNZ(-5, 5), v), T(rng.intNZ(-9, 9))]), group(-1, [T(rng.intNZ(-5, 5), v), T(rng.intNZ(-9, 9))])];
        if (rng.bool(0.4)) ps.push(plain(T(rng.intNZ(-5, 5), v)));
      }
    }
    const net = netTerms(ps, order);
    if (!goodNet(net, order, order.length === 1)) continue;
    if (order.length === 2 && net.length !== 2) continue;
    return simplifyProblem(
      'parentesis-menos',
      r`Quita los paréntesis y simplifica: $${piecesTex(ps)}$.`,
      ps,
      order,
      level === 1 ? 55 : level === 2 ? 85 : 120,
      [
        r`Un signo menos delante de un paréntesis cambia el signo de **cada** término de adentro: $-(a - b) = -a + b$.`,
        r`Después de quitar los paréntesis, reúne y suma los términos semejantes.`,
      ],
    );
  }
  throw new Error('parentesis-menos: no se pudo generar');
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: reconocer términos semejantes                                  */
/* -------------------------------------------------------------------------- */

interface Opt {
  c: Frac;
  vars: Mono;
}

const optTex = (o: Opt): string => (o.vars.length ? fmt.coef(o.c, monoTex(o.vars)) : fmt.num(o.c));
const optKey = (o: Opt): string => [...o.vars].sort((a, b) => a[0].localeCompare(b[0])).map(([v, e]) => `${v}${e}`).join('');
const optLiteral = (o: Opt): string => (o.vars.length ? monoTex(o.vars) : '');

function reconocer(rng: Rng, level: Level): Problem {
  for (let attempt = 0; attempt < 200; attempt++) {
    const [u, w] = rng.pick(VAR_PAIRS) as [string, string];
    const coef = (): Frac => (level === 3 && rng.bool(0.3) ? Frac.of(rng.intNZ(-5, 5), 2) : Frac.of(rng.intNZ(-9, 9)));
    let target: Opt;
    let similar: Opt[];
    let different: Opt[];
    if (level < 3) {
      const tv = rng.bool() ? u : w;
      const ov = tv === u ? w : u;
      target = { c: Frac.of(rng.intNZ(-9, 9)), vars: [[tv, 1]] };
      similar = [
        { c: coef(), vars: [[tv, 1]] },
        { c: Frac.of(rng.pick([1, -1])), vars: [[tv, 1]] },
        { c: coef(), vars: [[tv, 1]] },
      ];
      different = [
        { c: coef(), vars: [[ov, 1]] },
        { c: coef(), vars: [] },
        ...(level === 2 ? [{ c: coef(), vars: [[tv, 2]] as Mono }, { c: coef(), vars: [[tv, 1], [ov, 1]] as Mono }] : []),
      ];
    } else {
      target = { c: Frac.of(rng.intNZ(-9, 9)), vars: [[u, 1], [w, 1]] };
      similar = [
        { c: coef(), vars: [[u, 1], [w, 1]] },
        { c: coef(), vars: [[w, 1], [u, 1]] },
        { c: Frac.of(rng.pick([1, -1])), vars: [[u, 1], [w, 1]] },
      ];
      different = [
        { c: coef(), vars: [[u, 1]] },
        { c: coef(), vars: [[u, 2], [w, 1]] },
        { c: coef(), vars: [[u, 2]] },
        { c: coef(), vars: [] },
        { c: coef(), vars: [[u, 1], [w, 2]] },
      ];
    }
    const nSim = level === 1 ? 2 : rng.int(2, 3);
    const total = level === 1 ? 4 : 5;
    const chosenSim = rng.shuffle(similar).slice(0, nSim);
    const chosenDiff = rng.shuffle(different).slice(0, total - nSim);
    const options = rng.shuffle([...chosenSim, ...chosenDiff]);
    const texts = options.map(optTex);
    if (new Set(texts).size !== options.length) continue;
    if (texts.includes(optTex(target))) continue;
    if (options.some((o) => o.c.isZero())) continue;
    const correct = options.map((o, i) => (optKey(o) === optKey(target) ? i : -1)).filter((i) => i >= 0);
    if (correct.length < 2 || correct.length > 3 || options.length - correct.length < 2) continue;

    const bullets = options
      .map((o, i) => {
        const lit = optLiteral(o);
        const is = correct.includes(i);
        return `- $${optTex(o)}$: ${lit ? `parte literal $${lit}$` : 'es un número, no tiene letras'} → ${is ? '**sí** es semejante' : 'no es semejante'}`;
      })
      .join('\n');
    const tl = optLiteral(target);
    return {
      variant: 'reconocer',
      statement: r`Selecciona **todos** los términos semejantes a $${optTex(target)}$.`,
      answer: ans.multichoice(options.map((o) => `$${optTex(o)}$`), correct),
      seconds: 45,
      hints: [
        r`Dos términos son semejantes si tienen exactamente las mismas letras con los mismos exponentes; el coeficiente puede ser cualquiera.`,
        level === 3
          ? r`El orden de las letras en un producto no importa: $xy = yx$. Pero un exponente distinto o una letra de más ya los hace no semejantes.`
          : r`Compara la parte con letras: tiene que ser la misma letra y el mismo exponente. Un número suelto nunca es semejante a un término con letra.`,
      ],
      solution: [
        step(`La parte literal de $${optTex(target)}$ es $${tl}$. Compárala con la parte literal de cada opción:\n\n${bullets}`),
        step(
          r`Los términos semejantes son los que tienen la misma parte literal que $${optTex(target)}$: ${fmt.list(correct.map((i) => `$${optTex(options[i]!)}$`))}.`,
        ),
      ],
    };
  }
  throw new Error('reconocer: no se pudo generar');
}

/* -------------------------------------------------------------------------- */
/*  Lección                                                                    */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'reales/terminos-semejantes',

  lesson: {
    intro: r`Los **términos semejantes** son los que tienen la misma parte literal, como $3x$ y $-5x$: solo cambia el coeficiente, y por eso se pueden sumar en uno solo. La **propiedad distributiva**, $a(b + c) = ab + ac$, permite quitar paréntesis. Juntas sirven para simplificar una expresión: quitar paréntesis y reducir lo que se pueda.`,

    visual: {
      text: r`En la tabla se simplifica $3(2x - 4) - 5(x + 2) + 7$. Los términos con letra están en \azul{azul} y los números sueltos en \naranja{naranja}: solo se pueden sumar los del mismo color. Primero se reparte cada número de afuera entre los términos del paréntesis (con cuidado en el signo de $-5$); después se agrupan los colores y se suman: $\azul{6x - 5x = x}$ y $\naranja{-12 - 10 + 7 = -15}$.

En la gráfica, la expresión original (\rojo{roja punteada}) y la simplificada (\azul{azul}) dibujan **la misma recta**: simplificar no cambia el valor de la expresión para ningún $x$, solo la escribe mejor.`,
      figures: [
        {
          figure: table({
            headers: ['Paso', 'Expresión'],
            rows: [
              ['Original', r`$3(2x - 4) - 5(x + 2) + 7$`],
              ['Distribuir', r`$\azul{6x} \naranja{- 12} \azul{- 5x} \naranja{- 10 + 7}$`],
              ['Agrupar', r`$(\azul{6x - 5x}) + (\naranja{-12 - 10 + 7})$`],
              ['Reducir', r`$\azul{x} \naranja{- 15}$`],
            ],
            alt: 'Tabla con cuatro pasos para simplificar tres por dos equis menos cuatro, menos cinco por equis más dos, más siete: distribuir, agrupar términos semejantes y reducir hasta obtener equis menos quince.',
          }),
          caption: r`Los términos con $x$ (\azul{azul}) se suman entre sí y los números (\naranja{naranja}) entre sí.`,
        },
        {
          figure: graph({
            x: [-4, 14],
            y: [-20, 0],
            fns: [
              { expr: 'x - 15', color: 'azul', label: r`x - 15` },
              { expr: '3(2x - 4) - 5(x + 2) + 7', color: 'rojo', dashed: true },
            ],
            alt: 'Una recta azul y una recta roja punteada que coinciden exactamente: la expresión original y la simplificada tienen la misma gráfica.',
          }),
          caption: r`La expresión original (\rojo{roja}) y $x - 15$ (\azul{azul}) coinciden: son equivalentes.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en una frutería. Tres manzanas más dos manzanas son cinco manzanas. Pero tres manzanas más dos naranjas no se pueden juntar en una sola cantidad: siguen siendo manzanas y naranjas. ' +
        'Con las letras pasa igual. Tres equis más dos equis son cinco equis, porque son de la misma clase. Tres equis más dos, en cambio, no se juntan: una cosa lleva letra y la otra es un número. ' +
        'A eso le llamamos términos semejantes: los que tienen la misma letra con el mismo exponente. Para reducirlos, sumas sus coeficientes y la letra se queda igual. ' +
        'Cuando hay paréntesis, primero los quitas. El número que está afuera se reparte entre todos los términos de adentro, no solo el primero. Si ese número es negativo, cambia el signo de cada uno. ' +
        'Y si solo hay un signo menos delante del paréntesis, es como multiplicar por menos uno: todos los signos de adentro se invierten. Después reúnes y sumas lo semejante.',
      mnemonic: 'Reparte a todos, cuida los signos y junta solo lo que es de la misma clase.',
      selfTalk: '¿Por qué tres equis más cuatro no se puede reducir a siete equis, y qué le pasa a los signos de adentro cuando hay un menos delante del paréntesis?',
    },

    reading: {
      text: r`**Definición.** Dos términos son **semejantes** si tienen la misma parte literal, es decir, las mismas variables con los mismos exponentes; pueden diferir en el coeficiente. Los números sin letra son semejantes entre sí. Por ejemplo, $4x$ y $-7x$ son semejantes, igual que $xy$ y $3yx$; en cambio $x$, $x^{2}$ y $5$ no lo son.

**Propiedad distributiva.** $a(b + c) = ab + ac$ y $a(b - c) = ab - ac$. En particular, $-(b + c) = -b - c$: un signo menos delante de un paréntesis cambia el signo de todos los términos de adentro.

**Procedimiento para simplificar.**

1. Elimina los paréntesis con la propiedad distributiva (el número de afuera multiplica a cada término de adentro, con su signo).
2. Agrupa los términos semejantes.
3. Suma los coeficientes de cada grupo: $ax + bx = (a + b)x$.
4. Escribe el resultado sin paréntesis y sin términos semejantes (primero los términos con letra y al final el número).

**Notas.**

- Si el coeficiente es $1$ o $-1$, no se escribe el número: $x$ significa «uno por $x$» y $-x$ significa «menos uno por $x$».
- Una expresión **simplificada** es equivalente a la original: da el mismo valor para cualquier valor de las variables.
- Si los coeficientes de un grupo suman $0$, ese término desaparece.`,
      terms: [
        { term: 'Términos semejantes', def: r`Términos con la misma parte literal; solo pueden diferir en el coeficiente.` },
        { term: 'Coeficiente', def: r`Número que multiplica a la parte literal: en $-5x$, el coeficiente es $-5$.` },
        { term: 'Propiedad distributiva', def: r`$a(b + c) = ab + ac$: un número multiplica a cada término de una suma o resta.` },
      ],
    },

    kinesthetic: {
      activity: r`Aquí la expresión \rojo{$k(x + p) - (x - 2)$} y su forma simplificada \azul{$(k - 1)x + kp + 2$} están dibujadas como rectas. Mueve los deslizadores $k$ y $p$. Antes de cada movimiento, **predice** el coeficiente de $x$ y el número suelto de la forma simplificada, y confirma con las lecturas. Después: 1) comprueba que las dos rectas siempre coinciden; 2) con $k = 3$ y $p = 2$, simplifica a mano y compara; 3) pon $k = 1$: ¿qué pasa con el término de $x$ y cómo se ve la recta?; 4) inventa una expresión con paréntesis, simplifícala y verifica con un valor de $x$ que ambas den lo mismo.`,
      explore: {
        params: [
          { name: 'k', label: 'k', min: -2, max: 3, step: 1, value: 2 },
          { name: 'p', label: 'p', min: -3, max: 3, step: 1, value: 1 },
        ],
        graph: graph({
          x: [-5, 5],
          y: [-30, 30],
          fns: [
            { expr: '(k - 1)*x + k*p + 2', color: 'azul' },
            { expr: 'k*(x + p) - (x - 2)', color: 'rojo', dashed: true },
          ],
          alt: 'Dos rectas, una azul continua y una roja punteada, que se superponen para cualquier valor de k y de p: la expresión con paréntesis y su forma simplificada.',
        }),
        readouts: [
          { label: r`Coeficiente de $x$: $k - 1$`, expr: 'k - 1', decimals: 0 },
          { label: r`Número suelto: $kp + 2$`, expr: 'k*p + 2', decimals: 0 },
        ],
        prompt: r`La recta \rojo{roja punteada} es $k(x + p) - (x - 2)$ y la \azul{azul} es su forma simplificada. Mira cómo siempre coinciden.`,
      },
    },

    formulas: [r`a(b + c) = ab + ac`, r`-(a + b) = -a - b`, r`ax + bx = (a + b)x`],

    mistakes: [
      {
        wrong: r`$3(x + 4) = 3x + 4$`,
        right: r`$3(x + 4) = 3x + 12$`,
        why: r`El $3$ multiplica a **todos** los términos del paréntesis, no solo al primero.`,
      },
      {
        wrong: r`$5x - (2x - 3) = 3x - 3$`,
        right: r`$5x - (2x - 3) = 5x - 2x + 3 = 3x + 3$`,
        why: r`El signo menos cambia el signo de cada término de adentro, también el del número: $-(-3) = +3$.`,
      },
      {
        wrong: r`$4x + 3 = 7x$`,
        right: r`$4x + 3$ no se puede reducir`,
        why: r`$4x$ lleva letra y $3$ no: no son semejantes. Solo se suman términos con la misma parte literal.`,
      },
    ],

    realWorld: r`Reducir términos semejantes es lo que haces al juntar gastos de la misma clase: si compras $3$ boletos de $x$ pesos y luego $2$ boletos más del mismo precio, pagas $5x$. También se usa para ordenar una fórmula antes de resolver una ecuación.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick<Variant>([...VARIANTS]);
    switch (v) {
      case 'distributiva':
        return distributiva(rng, level);
      case 'parentesis-menos':
        return parentesisMenos(rng, level);
      case 'reconocer':
        return reconocer(rng, level);
      default:
        return reducir(rng, level);
    }
  },
});
