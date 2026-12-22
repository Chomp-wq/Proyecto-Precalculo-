/**
 * Integrales dobles sobre rectángulos: integrales iteradas y teorema de Fubini.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, space, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  anti, barTex, factorTex, iterate, iteratedTex, nice, other, regionOracle, sumEx, sumTex, term, type Region, type Term, type Var,
} from './_integrales-multiples-a';

const VARIANTS = ['iterada', 'integral-interior', 'producto-separable', 'orden-conveniente'] as const;
type Variant = (typeof VARIANTS)[number];

const rect = (outer: Var, a: number, b: number, c: number, d: number): Region => ({
  outer,
  a: Frac.of(a),
  b: Frac.of(b),
  lo: Poly.constant(c),
  hi: Poly.constant(d),
});

function limits(rng: Rng, level: Level): [number, number] {
  if (level === 1) return rng.pick<[number, number]>([[0, 1], [0, 2], [0, 3], [1, 2], [1, 3]]);
  if (level === 2) return rng.pick<[number, number]>([[0, 1], [0, 2], [1, 2], [1, 3], [-1, 1], [0, 3]]);
  return rng.pick<[number, number]>([[-1, 2], [-2, 1], [1, 3], [-1, 1], [-2, 0], [0, 2]]);
}

function randomPoly(rng: Rng, level: Level): Term[] {
  if (level === 1) return [term(rng.int(2, 8), rng.int(1, 2), rng.int(1, 2))];
  const pool: [number, number][] = [[1, 1], [2, 0], [0, 2], [2, 1], [1, 2], [1, 0], [0, 1], [3, 0], [0, 3], [0, 0]];
  return rng.pickN(pool, level === 2 ? 2 : 3).map(([i, j], k) =>
    term(k === 0 ? rng.int(2, 8) : rng.intNZ(-6, 6), i, j),
  );
}

/* -------------------------------------------------------------------------- */
/*  Variante 1: integral iterada de un polinomio                               */
/* -------------------------------------------------------------------------- */

function iterada(rng: Rng, level: Level): Problem {
  let f: Term[] = [term(4, 1, 1)];
  let g = rect('x', 0, 2, 0, 1);
  for (let k = 0; k < 80; k++) {
    f = randomPoly(rng, level);
    const outer: Var = level === 1 || rng.bool() ? 'x' : 'y';
    const [a, b] = limits(rng, level);
    const [c, d] = limits(rng, level);
    g = rect(outer, a, b, c, d);
    const res = iterate(f, g);
    if (nice(res.value, 36, 1500) && !res.inner.sub(Poly.constant(0)).coefs().every((q) => q.isZero())) break;
  }
  const { F, inner, G, value } = iterate(f, g);
  const u = g.outer;
  const v = other(u);
  const c = g.lo.eval(0);
  const d = g.hi.eval(0);
  const whole = iteratedTex(factorTex(f), u, fmt.num(g.a), fmt.num(g.b), fmt.num(c), fmt.num(d));
  const onlyUpper = iterate(f, { ...g, lo: Poly.constant(0) }).value;
  const traps =
    onlyUpper.equals(value) || onlyUpper.isZero()
      ? []
      : [{ answer: ex.frac(onlyUpper.n, onlyUpper.d), message: r`En la integral interior evaluaste solo el límite superior. Hay que restar el valor en el límite inferior: $F(${fmt.num(d)}) - F(${fmt.num(c)})$.` }];
  return {
    variant: 'iterada',
    statement: r`Calcula la integral iterada $$${whole}$$ Escribe tu respuesta como entero o fracción simplificada.`,
    answer: ans.frac(value.n, value.d),
    oracle: regionOracle(sumEx(f), g),
    traps,
    seconds: level === 1 ? 80 : level === 2 ? 140 : 210,
    hints: [
      r`Trabaja de adentro hacia afuera: el diferencial de adentro es $d${v}$, así que en la primera integral $${u}$ es una constante.`,
      r`Al evaluar la integral interior debe desaparecer la $${v}$ por completo; lo que queda solo depende de $${u}$.`,
    ],
    solution: [
      step(r`Empieza por la integral de adentro. Como es respecto a $${v}$, trata a $${u}$ como si fuera un número e integra cada término.`, r`\int_{${fmt.num(c)}}^{${fmt.num(d)}} ${factorTex(f)}\,d${v} = ${barTex(sumTex(F), v, fmt.num(c), fmt.num(d))}`),
      step(r`Evalúa en los límites: sustituye $${v} = ${fmt.num(d)}$, sustituye $${v} = ${fmt.num(c)}$ y resta. El resultado solo depende de $${u}$.`, r`${inner.toLatex(u)}`, {
        prompt: r`¿Cuánto vale la integral interior (en función de $${u}$)?`,
        answer: ans.expr(inner.toExpr(u), { vars: [u] }),
      }),
      step(r`Ahora integra ese resultado respecto a $${u}$, entre los límites de afuera.`, r`\int_{${fmt.num(g.a)}}^{${fmt.num(g.b)}} \left(${inner.toLatex(u)}\right) d${u} = ${barTex(G.toLatex(u), u, fmt.num(g.a), fmt.num(g.b))}`),
      step(r`Evalúa en los límites exteriores y resta.`, r`${fmt.num(G.eval(g.b))} - ${fmt.paren(G.eval(g.a))} = ${fmt.num(value)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: solo la integral interior                                      */
/* -------------------------------------------------------------------------- */

function integralInterior(rng: Rng, level: Level): Problem {
  let f: Term[] = [term(6, 1, 2)];
  let u: Var = 'x';
  let c = 0;
  let d = 2;
  for (let k = 0; k < 80; k++) {
    f = randomPoly(rng, level);
    u = level === 1 ? 'x' : rng.bool() ? 'x' : 'y';
    [c, d] = limits(rng, level);
    const res = iterate(f, rect(u, 0, 1, c, d));
    if (res.inner.degree >= 1 && res.inner.coefs().every((q) => q.d <= 12)) break;
  }
  const v = other(u);
  const g = rect(u, 0, 1, c, d);
  const { F, inner } = iterate(f, g);
  const unevaluated = F.map((t) => {
    const q = u === 'x' ? t.j : t.i;
    const p = u === 'x' ? t.i : t.j;
    return `(${t.c.toExpr()})*${u}^${p}*((${d})^${q} - (${c})^${q})`;
  }).join(' + ');
  const onlyUpper = iterate(f, { ...g, lo: Poly.constant(0) }).inner;
  const traps =
    onlyUpper.sub(inner).coefs().every((q) => q.isZero()) || onlyUpper.coefs().every((q) => q.isZero())
      ? []
      : [{ answer: onlyUpper.toExpr(u), message: r`Solo evaluaste el límite superior. Resta también el valor de la antiderivada en el límite inferior.` }];
  return {
    variant: 'integral-interior',
    statement: r`Calcula la integral interior. El resultado queda en función de $${u}$: $$\int_{${c}}^{${d}} ${factorTex(f)}\,d${v}$$`,
    answer: ans.expr(inner.toExpr(u), { vars: [u] }),
    oracle: { kind: 'equiv', expr: unevaluated, vars: [u] },
    traps,
    seconds: level === 1 ? 60 : level === 2 ? 90 : 130,
    hints: [
      r`El diferencial es $d${v}$: la única variable de integración es $${v}$. Todo lo que tenga solo $${u}$ es un coeficiente constante.`,
      r`Integra término por término respecto a $${v}$, evalúa en $${v} = ${d}$ y en $${v} = ${c}$, y resta.`,
    ],
    solution: [
      step(r`Como se integra respecto a $${v}$, la letra $${u}$ se comporta como una constante.`, r`\text{variable: } ${v}, \qquad \text{constante: } ${u}`),
      step(r`Halla una antiderivada respecto a $${v}$ con la regla de la potencia; los factores con $${u}$ solo acompañan.`, barTex(sumTex(F), v, fmt.num(c), fmt.num(d)), {
        prompt: r`¿Cuál es una antiderivada del integrando respecto a $${v}$?`,
        answer: ans.potential(sumEx(anti(f, v)), { vars: ['x', 'y'] }),
      }),
      step(r`Evalúa en $${v} = ${d}$, resta el valor en $${v} = ${c}$ y junta términos semejantes.`, inner.toLatex(u)),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: integrando que es producto g(x)·h(y)                           */
/* -------------------------------------------------------------------------- */

/** Un factor de una sola variable con su integral definida ya calculada: coef · sym. */
interface Factor {
  tex: string;
  expr: string;
  antiTex: string;
  lo: { tex: string; expr: string };
  hi: { tex: string; expr: string };
  coef: Frac;
  sym?: { tex: string; expr: string };
}

const k = (n: number): { tex: string; expr: string } => ({ tex: `${n}`, expr: `${n}` });

function powerFactor(rng: Rng, v: Var, level: Level): Factor {
  const n = rng.int(1, level === 1 ? 2 : 3);
  const [a, b] = rng.pick<[number, number]>([[0, 1], [0, 2], [1, 2], [0, 3], [1, 3]]);
  const c = rng.int(1, 4) * (n + (rng.bool(0.6) ? 1 : 0));
  const tex = fmt.coef(c, n === 1 ? v : `${v}^{${n}}`);
  return {
    tex,
    expr: ex.coef(c, n === 1 ? v : `${v}^${n}`),
    antiTex: fmt.coef(Frac.of(c, n + 1), `${v}^{${n + 1}}`),
    lo: k(a),
    hi: k(b),
    coef: Frac.of(c * (b ** (n + 1) - a ** (n + 1)), n + 1),
  };
}

function specialFactor(rng: Rng, v: Var): Factor {
  const kind = rng.pick(['exp', 'exp2', 'cos', 'sen', 'rec', 'raiz']);
  if (kind === 'exp') {
    const m = rng.int(2, 6);
    if (rng.bool(0.3)) {
      return { tex: `e^{${v}}`, expr: `e^${v}`, antiTex: `e^{${v}}`, lo: k(0), hi: k(1), coef: Frac.of(1), sym: { tex: r`(e - 1)`, expr: '(e - 1)' } };
    }
    return { tex: `e^{${v}}`, expr: `e^${v}`, antiTex: `e^{${v}}`, lo: k(0), hi: { tex: r`\ln ${m}`, expr: `ln(${m})` }, coef: Frac.of(m - 1) };
  }
  if (kind === 'exp2') {
    const m = rng.int(2, 5);
    return { tex: `e^{2${v}}`, expr: `e^(2${v})`, antiTex: r`\frac{1}{2}e^{2${v}}`, lo: k(0), hi: { tex: r`\ln ${m}`, expr: `ln(${m})` }, coef: Frac.of(m * m - 1, 2) };
  }
  if (kind === 'cos') {
    const [tx, e, val] = rng.pick<[string, string, Frac]>([[r`\frac{\pi}{2}`, 'pi/2', Frac.of(1)], [r`\frac{\pi}{6}`, 'pi/6', Frac.of(1, 2)]]);
    return { tex: r`\cos ${v}`, expr: `cos(${v})`, antiTex: r`\sen ${v}`, lo: k(0), hi: { tex: tx, expr: e }, coef: val };
  }
  if (kind === 'sen') {
    const [tx, e, val] = rng.pick<[string, string, Frac]>([[r`\pi`, 'pi', Frac.of(2)], [r`\frac{\pi}{2}`, 'pi/2', Frac.of(1)], [r`\frac{\pi}{3}`, 'pi/3', Frac.of(1, 2)]]);
    return { tex: r`\sen ${v}`, expr: `sin(${v})`, antiTex: r`-\cos ${v}`, lo: k(0), hi: { tex: tx, expr: e }, coef: val };
  }
  if (kind === 'rec') {
    const m = rng.int(2, 7);
    return { tex: r`\frac{1}{${v}}`, expr: `(1/${v})`, antiTex: r`\ln|${v}|`, lo: k(1), hi: k(m), coef: Frac.of(1), sym: { tex: r`\ln ${m}`, expr: `ln(${m})` } };
  }
  const s = rng.pick([1, 2, 3]);
  return { tex: r`\sqrt{${v}}`, expr: `sqrt(${v})`, antiTex: r`\frac{2}{3}${v}^{3/2}`, lo: k(0), hi: k(s * s), coef: Frac.of(2 * s ** 3, 3) };
}

/** coef · (factores simbólicos), en LaTeX y en sintaxis del motor. */
function symValue(coef: Frac, syms: { tex: string; expr: string }[]): { tex: string; expr: string } {
  if (syms.length === 0) return { tex: fmt.num(coef), expr: coef.toExpr() };
  const texS = syms.map((s) => s.tex).join(r`\,`);
  const exS = syms.map((s) => s.expr).join('*');
  const num = Math.abs(coef.n);
  const top = num === 1 ? texS : r`${num}\,${texS}`;
  const sign = coef.n < 0 ? '-' : '';
  return {
    tex: coef.d === 1 ? `${sign}${top}` : r`${sign}\frac{${top}}{${coef.d}}`,
    expr: coef.equals(1) ? exS : `(${coef.toExpr()})*${exS}`,
  };
}

function productoSeparable(rng: Rng, level: Level): Problem {
  let gx = powerFactor(rng, 'x', level);
  let hy = powerFactor(rng, 'y', level);
  if (level === 2) {
    if (rng.bool()) hy = specialFactor(rng, 'y');
    else gx = specialFactor(rng, 'x');
  } else if (level === 3) {
    gx = specialFactor(rng, 'x');
    hy = specialFactor(rng, 'y');
  }
  const coef = gx.coef.mul(hy.coef);
  const syms = [gx.sym, hy.sym].filter((s): s is { tex: string; expr: string } => s !== undefined);
  const value = symValue(coef, syms);
  const gv = symValue(gx.coef, gx.sym ? [gx.sym] : []);
  const hv = symValue(hy.coef, hy.sym ? [hy.sym] : []);
  const integrand = r`${gx.tex} \cdot ${hy.tex}`;
  const R = r`[${gx.lo.tex},\ ${gx.hi.tex}] \times [${hy.lo.tex},\ ${hy.hi.tex}]`;
  return {
    variant: 'producto-separable',
    statement: r`Calcula $\displaystyle\iint_R ${integrand}\,dA$, donde $R = ${R}$ (el primer intervalo es de $x$ y el segundo de $y$). Da el valor exacto.`,
    answer: syms.length === 0 ? ans.frac(coef.n, coef.d) : ans.exact(value.expr),
    oracle: {
      kind: 'multi-integral',
      f: `(${gx.expr})*(${hy.expr})`,
      vars: ['y', 'x'],
      limits: [[hy.lo.expr, hy.hi.expr], [gx.lo.expr, gx.hi.expr]],
    },
    seconds: level === 1 ? 80 : level === 2 ? 110 : 140,
    hints: [
      r`Por el teorema de Fubini puedes escribirla como integral iterada en el orden que quieras.`,
      r`El integrando es una función de $x$ por una función de $y$ y los límites son constantes: la integral doble es el producto de dos integrales sencillas.`,
    ],
    solution: [
      step(r`El integrando se separa en un factor con $x$ y otro con $y$, y la región es un rectángulo. Por eso la integral doble es el producto de dos integrales de una variable.`, r`\iint_R ${integrand}\,dA = \left(\int_{${gx.lo.tex}}^{${gx.hi.tex}} ${gx.tex}\,dx\right)\left(\int_{${hy.lo.tex}}^{${hy.hi.tex}} ${hy.tex}\,dy\right)`),
      step(r`Calcula la integral en $x$ con la antiderivada de su factor.`, r`${barTex(gx.antiTex, 'x', gx.lo.tex, gx.hi.tex)} = ${gv.tex}`, {
        prompt: r`¿Cuánto vale la integral en $x$?`,
        answer: gx.sym ? ans.exact(gv.expr) : ans.frac(gx.coef.n, gx.coef.d),
      }),
      step(r`Calcula la integral en $y$ del mismo modo.`, r`${barTex(hy.antiTex, 'y', hy.lo.tex, hy.hi.tex)} = ${hv.tex}`, {
        prompt: r`¿Cuánto vale la integral en $y$?`,
        answer: hy.sym ? ans.exact(hv.expr) : ans.frac(hy.coef.n, hy.coef.d),
      }),
      step(r`Multiplica los dos resultados.`, r`\iint_R ${integrand}\,dA = ${value.tex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: elegir el orden que hace fácil la integral                     */
/* -------------------------------------------------------------------------- */

function ordenConveniente(rng: Rng, level: Level): Problem {
  // Integrando s·cos(xy) o s·e^{xy}, donde s es la variable que NO se integra primero.
  const s: Var = rng.bool() ? 'x' : 'y'; // factor suelto
  const t = other(s); // se integra primero
  const useExp = level === 3;
  const q = level === 1 ? 1 : rng.int(1, useExp ? 3 : 4);
  const c = rng.int(1, level === 1 ? 3 : 5);
  let sHi: { tex: string; expr: string };
  let value: { tex: string; expr: string };
  let frac: Frac | null = null;
  let innerTex: string;
  let innerExpr: string;
  let outerTex: string;
  let prod: string;
  if (!useExp) {
    const [n, d, cosT, cosTex] = rng.pick<[number, number, Frac, string]>([
      [1, 1, Frac.of(-1), r`\cos\pi`],
      [1, 2, Frac.of(0), r`\cos\frac{\pi}{2}`],
      [1, 3, Frac.of(1, 2), r`\cos\frac{\pi}{3}`],
      [2, 3, Frac.of(-1, 2), r`\cos\frac{2\pi}{3}`],
    ]);
    const top = Frac.of(n, d * q);
    sHi = { tex: fmt.pi(top.n, top.d), expr: ex.pi(top.n, top.d) };
    frac = Frac.of(1).sub(cosT).mul(Frac.of(c, q));
    value = { tex: fmt.num(frac), expr: frac.toExpr() };
    const qs = q === 1 ? s : `${q}${s}`;
    innerTex = fmt.coef(c, r`\sen ${qs}`);
    innerExpr = `${c}*sin(${q === 1 ? s : `${q}${s}`})`;
    outerTex = r`${barTex(fmt.coef(Frac.of(-c, q), r`\cos ${qs}`), s, '0', sHi.tex)} = ${c === q ? r`1 - ${cosTex}` : fmt.coef(Frac.of(c, q), r`\left(1 - ${cosTex}\right)`)}`;
    prod = r`\cos(xy)`;
  } else {
    const m = rng.int(2, 9);
    sHi = { tex: q === 1 ? r`\ln ${m}` : r`\frac{\ln ${m}}{${q}}`, expr: q === 1 ? `ln(${m})` : `ln(${m})/${q}` };
    const a = Frac.of(c * (m - 1), q);
    const lnCoef = Frac.of(c, q);
    const lnTex = lnCoef.d === 1 ? fmt.coef(lnCoef, r`\ln ${m}`) : r`\frac{${lnCoef.n === 1 ? '' : lnCoef.n}\ln ${m}}{${lnCoef.d}}`;
    value = { tex: r`${fmt.num(a)} - ${lnTex}`, expr: `${a.toExpr()} - ${lnCoef.equals(1) ? '' : `(${lnCoef.toExpr()})*`}ln(${m})` };
    const qs = q === 1 ? s : `${q}${s}`;
    innerTex = fmt.coef(c, r`\left(e^{${qs}} - 1\right)`);
    innerExpr = `${c}*(e^(${q === 1 ? s : `${q}${s}`}) - 1)`;
    outerTex = r`${barTex(fmt.coef(c, r`\left(${q === 1 ? `e^{${s}}` : r`\frac{1}{${q}}e^{${qs}}`} - ${s}\right)`), s, '0', sHi.tex)} = ${value.tex}`;
    prod = 'e^{xy}';
  }
  const fTex = `${fmt.coef(c, s)}${useExp ? '' : r`\,`}${prod}`;
  const fExpr = useExp ? `${c}*${s}*e^(x*y)` : `${c}*${s}*cos(x*y)`;
  const tHi = { tex: `${q}`, expr: `${q}` };
  const xHi = s === 'x' ? sHi : tHi;
  const yHi = s === 'y' ? sHi : tHi;
  const R = r`[0,\ ${xHi.tex}] \times [0,\ ${yHi.tex}]`;
  const innerAnti = useExp ? fmt.coef(c, 'e^{xy}') : fmt.coef(c, r`\sen(xy)`);
  return {
    variant: 'orden-conveniente',
    statement: r`Calcula $\displaystyle\iint_R ${fTex}\,dA$, donde $R = ${R}$ (primero el intervalo de $x$, después el de $y$). Elige el orden de integración que más te convenga y da el valor exacto.`,
    answer: frac ? ans.frac(frac.n, frac.d) : ans.exact(value.expr),
    oracle: {
      kind: 'multi-integral',
      f: fExpr,
      vars: ['y', 'x'],
      limits: [['0', yHi.expr], ['0', xHi.expr]],
    },
    seconds: level === 1 ? 110 : level === 2 ? 140 : 180,
    hints: [
      r`Prueba integrar primero respecto a $${t}$: al derivar $xy$ respecto a $${t}$ sale $${s}$, justo el factor que está suelto.`,
      r`Con $u = xy$ y $${s}$ constante, $du = ${s}\,d${t}$: la integral interior queda inmediata.`,
    ],
    solution: [
      step(r`Conviene integrar primero respecto a $${t}$: la derivada de $xy$ respecto a $${t}$ es $${s}$, que ya está multiplicando. En el otro orden habría que integrar por partes.`, r`\int_{0}^{${sHi.tex}}\int_{0}^{${tHi.tex}} ${fTex}\,d${t}\,d${s}`),
      step(r`Integral interior: con $${s}$ constante, sustituye $u = xy$, $du = ${s}\,d${t}$, y evalúa de $${t} = 0$ a $${t} = ${q}$.`, r`${barTex(innerAnti, t, '0', `${q}`)} = ${innerTex}`, {
        prompt: r`¿Qué queda al hacer la integral interior?`,
        answer: ans.expr(c === 1 ? innerExpr.slice(2) : innerExpr, { vars: [s] }),
      }),
      step(r`Ahora integra respecto a $${s}$ y evalúa.`, outerTex),
      step(r`Ese es el valor de la integral doble.`, value.tex),
    ],
  };
}

export default defineTopic({
  id: 'integrales-multiples/dobles-rectangulos',
  lesson: {
    intro: r`Una integral doble $\iint_R f(x,y)\,dA$ acumula los valores de una función de dos variables sobre una región del plano. Si $f \ge 0$, es el volumen que hay entre el rectángulo $R$ y la superficie $z = f(x,y)$. Se calcula haciendo dos integrales ordinarias, una dentro de la otra.`,
    visual: {
      text: r`Imagina que rebanas el sólido como un pan. Fija un valor de $x$: en el plano es la **franja naranja** del rectángulo. La integral interior $\naranja{A(x)} = \int_c^d f(x,y)\,dy$ mide el área de esa rebanada. Después la integral exterior $\int_a^b \naranja{A(x)}\,dx$ suma todas las rebanadas sobre el **rectángulo azul** y arma el volumen. También puedes cortar en la otra dirección: el volumen es el mismo.`,
      figures: [
        {
          figure: graph({
            x: [-0.5, 3.5],
            y: [-0.5, 2.8],
            areas: [
              { expr: '2', from: 0, to: 3, color: 'azul' },
              { expr: '2', from: 1.4, to: 1.65, color: 'naranja' },
            ],
            segments: [
              { from: [0, 2], to: [3, 2], color: 'azul' },
              { from: [3, 0], to: [3, 2], color: 'azul' },
              { from: [1.52, 0], to: [1.52, 2], color: 'naranja', arrow: true },
            ],
            labels: [{ x: 2.4, y: 1, text: 'R', color: 'azul' }, { x: 1.52, y: 2.4, text: 'A(x)', color: 'naranja' }],
            alt: 'Rectángulo azul de 3 de ancho y 2 de alto, con una franja vertical naranja que lo recorre de abajo hacia arriba.',
          }),
          caption: r`La franja naranja recorre $y$ de abajo hacia arriba; luego la franja barre todas las $x$.`,
        },
        {
          figure: space({
            x: [0, 3],
            y: [0, 2],
            z: [0, 6],
            surfaces: [{ expr: 'x + y', color: 'azul' }],
            curves: [{ x: '1.5', y: 't', z: '1.5 + t', t: [0, 2], color: 'naranja' }],
            alt: 'Plano inclinado z igual a x más y sobre un rectángulo, con una línea naranja que marca el borde superior de una rebanada.',
          }),
          caption: r`El sólido está bajo la superficie $\azul{z = x + y}$; la curva naranja es el techo de una rebanada.`,
        },
      ],
    },
    auditory: {
      script: 'Piensa en un pan de caja. Quieres saber cuánto pan hay y decides medirlo por rebanadas. Primero eliges una rebanada y calculas su área. Eso es la integral de adentro. Mientras la calculas, la otra variable está quieta, la tratas como un número cualquiera. Después juntas todas las rebanadas, de un extremo al otro del pan. Eso es la integral de afuera. El teorema de Fubini te dice algo muy cómodo: si la función es continua y la región es un rectángulo, puedes rebanar a lo largo o a lo ancho, y el resultado es el mismo. A veces un camino es mucho más fácil que el otro, así que piénsalo antes de empezar. Repite conmigo la idea central: de adentro hacia afuera, una variable a la vez, y la que no se integra se queda quieta.',
      mnemonic: 'De adentro hacia afuera: una se mueve, la otra se queda quieta.',
      selfTalk: '¿Por qué al hacer la integral de adentro puedes tratar la otra variable como si fuera un número?',
    },
    reading: {
      text: r`**Definición.** La integral doble de $f$ sobre el rectángulo $R = [a,b]\times[c,d]$ es el límite de las sumas de Riemann $\sum f(x_i, y_j)\,\Delta A$ cuando los subrectángulos se hacen cada vez más pequeños.

**Teorema de Fubini.** Si $f$ es continua en $R$, entonces
$$\iint_R f\,dA = \int_a^b\int_c^d f(x,y)\,dy\,dx = \int_c^d\int_a^b f(x,y)\,dx\,dy$$

**Procedimiento.**
1. Lee los diferenciales: el primero (el de adentro) indica la variable de la integral interior.
2. Integra respecto a esa variable tratando la otra como constante y evalúa en sus límites.
3. Integra el resultado, que solo depende de una variable, y evalúa en los límites exteriores.

**Notas.** Cada par de límites va con su variable: al cambiar el orden, los límites se mueven junto con su diferencial. Si $f(x,y) = g(x)\,h(y)$ y la región es un rectángulo, entonces $\iint_R f\,dA = \left(\int_a^b g(x)\,dx\right)\left(\int_c^d h(y)\,dy\right)$. Donde $f < 0$, el volumen cuenta con signo negativo.`,
      terms: [
        { term: 'Integral iterada', def: r`Integrales de una variable anidadas, que se calculan de adentro hacia afuera.` },
        { term: 'Teorema de Fubini', def: r`Para $f$ continua en un rectángulo, los dos órdenes de integración dan el mismo valor.` },
      ],
    },
    kinesthetic: {
      activity: r`Toma $f(x,y) = x + y$ en $[0,3]\times[0,2]$. Antes de mover nada, calcula en papel el área de la rebanada $A(a) = \int_0^2 (a + y)\,dy$. Luego mueve el deslizador, compara con tu fórmula en tres posiciones y predice qué rebanada es la más grande. Por último integra $A(x)$ de 0 a 3 y comprueba que el otro orden da el mismo número.`,
      explore: {
        params: [{ name: 'a', min: 0.25, max: 3, step: 0.25, value: 1 }],
        graph: graph({
          x: [-0.5, 3.5],
          y: [-0.5, 2.8],
          areas: [{ expr: '2', from: 0, to: 'a', color: 'azul' }],
          segments: [
            { from: [0, 2], to: [3, 2], color: 'gris' },
            { from: [3, 0], to: [3, 2], color: 'gris' },
            { from: ['a', 0], to: ['a', 2], color: 'naranja', arrow: true },
          ],
          alt: 'Rectángulo con una franja vertical naranja que se puede mover; la parte ya barrida se sombrea de azul.',
        }),
        readouts: [
          { label: r`Área de la rebanada $A(a) = 2a + 2$`, expr: '2a + 2', decimals: 2 },
          { label: r`Volumen acumulado hasta $x = a$`, expr: 'a^2 + 2a', decimals: 2 },
        ],
        prompt: r`Mueve la franja hasta el final. ¿Qué volumen total se acumula?`,
      },
    },
    formulas: [
      r`\iint_R f\,dA = \int_a^b\int_c^d f(x,y)\,dy\,dx = \int_c^d\int_a^b f(x,y)\,dx\,dy`,
      r`\iint_R g(x)\,h(y)\,dA = \left(\int_a^b g(x)\,dx\right)\left(\int_c^d h(y)\,dy\right)`,
    ],
    mistakes: [
      {
        wrong: r`$\int_0^2 xy\,dy = \frac{x^2}{2}\cdot\frac{y^2}{2}$`,
        right: r`$\int_0^2 xy\,dy = x\left[\frac{y^2}{2}\right]_0^2 = 2x$`,
        why: r`Respecto a $y$, la $x$ es una constante: se queda como factor y no se integra.`,
      },
      {
        wrong: r`$\int_0^1\int_0^3 f\,dx\,dy$ con $x$ de 0 a 1`,
        right: r`En $\int_0^1\int_0^3 f\,dx\,dy$, $x$ va de 0 a 3 y $y$ de 0 a 1`,
        why: r`El signo de integral de adentro va con el primer diferencial. Léelos como paréntesis anidados.`,
      },
    ],
    realWorld: r`La lluvia total sobre un terreno, la población de una zona con densidad variable o el calor que recibe una placa se calculan acumulando una cantidad sobre una superficie.`,
  },
  variants: [...VARIANTS],
  generate(rng, { level, variant }) {
    const v = (variant ?? rng.pick(VARIANTS)) as Variant;
    if (v === 'integral-interior') return integralInterior(rng, level);
    if (v === 'producto-separable') return productoSeparable(rng, level);
    if (v === 'orden-conveniente') return ordenConveniente(rng, level);
    return iterada(rng, level);
  },
});
