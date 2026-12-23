/**
 * Criterio de la segunda derivada: clasificar números críticos como máximos o mínimos locales
 * con el signo de f″ (y reconocer cuándo el criterio no decide).
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { atX, eTex, eqList, factoredTex, fr, linFactor, signedFrac } from './_analisis-funciones-b';

const VARIANTS = ['polinomio', 'en-un-punto', 'no-polinomial', 'tabla-de-valores'] as const;
type Variant = (typeof VARIANTS)[number];

const aligned = (rows: string[]): string => r`\begin{aligned}${rows.join(r` \\ `)}\end{aligned}`;

/** Coeficiente que antecede a un factor: 1 → nada, −1 → «-». */
const lead = (k: Frac): string => (k.equals(1) ? '' : k.equals(-1) ? '-' : fmt.num(k));

/* -------------------------------------------------------------------------- */
/*  Polinomios con números críticos enteros                                    */
/* -------------------------------------------------------------------------- */

interface PolyShape {
  f: Poly;
  fp: Poly;
  fpp: Poly;
  k: Frac;
  roots: number[];
}

/** f cuya derivada es k(x − r₁)…(x − rₙ); coeficientes enteros salvo en el nivel 3. */
function polyShape(rng: Rng, level: Level, nRoots: number): PolyShape {
  for (let i = 0; i < 500; i++) {
    const roots = rng.distinctInts(nRoots, -3, 3).sort((a, b) => a - b);
    const ks = nRoots === 2 ? [3, 6, -3, -6] : level === 3 ? [1, 2, -1, -2] : [12, -12, 6, -6, 4, -4];
    const k = fr(rng.pick(ks));
    const fp = Poly.fromRoots(roots, k);
    const f = fp.integ().add(Poly.constant(rng.int(-3, 3)));
    const cs = f.coefs();
    if (level !== 3 && !cs.every((c) => c.isInt())) continue;
    if (cs.some((c) => Math.abs(c.toNumber()) > 60)) continue;
    if (roots.length >= 2 && roots.every((c) => c === 0)) continue;
    return { f, fp, fpp: fp.deriv(), k, roots };
  }
  return { f: Poly.of(1, -3, 0, 0).sub(Poly.constant(0)), fp: Poly.of(3, 0, -3), fpp: Poly.of(6, 0), k: fr(3), roots: [-1, 1] };
}

const kindWord = (v: number): string => (v > 0 ? 'mínimo local' : 'máximo local');

/* -------------------------------------------------------------------------- */
/*  Variante 1: clasificar todos los números críticos de un polinomio          */
/* -------------------------------------------------------------------------- */

function polinomio(rng: Rng, level: Level): Problem {
  const s = polyShape(rng, level, level === 1 ? 2 : 3);
  const { f, fp, fpp, k, roots } = s;
  const vals = roots.map((c) => fpp.eval(c));
  const maxs = roots.filter((_, i) => vals[i].sign() < 0);
  const mins = roots.filter((_, i) => vals[i].sign() > 0);
  const rows = roots.map((c, i) => r`f''(${c}) &= ${fmt.num(vals[i])} ${vals[i].sign() > 0 ? '>' : '<'} 0 \;\Rightarrow\; \text{${kindWord(vals[i].sign())}}`);

  return {
    variant: 'polinomio',
    statement: r`Sea $f(x) = ${f.toLatex('x')}$. Halla los números críticos de $f$ y clasifícalos con el criterio de la segunda derivada. Escribe los valores de $x$ de cada tipo (si hay varios, sepáralos con comas).`,
    answer: ans.multi([
      [r`Máximo local`, ans.set(maxs, { label: 'x' })],
      [r`Mínimo local`, ans.set(mins, { label: 'x' })],
    ]),
    oracle: [
      { kind: 'roots', lhs: fp.toExpr('x'), rhs: '0', part: 0 },
      { kind: 'roots', lhs: fp.toExpr('x'), rhs: '0', part: 1 },
    ],
    seconds: level === 1 ? 120 : 170,
    hints: [
      r`Un número crítico cumple $f'(x) = 0$. Deriva $f$ y factoriza $f'$ para encontrarlos.`,
      r`Deriva otra vez para obtener $f''$ y evalúala en cada número crítico: si sale positiva hay un mínimo local; si sale negativa, un máximo local.`,
    ],
    solution: [
      step(
        r`Los extremos locales de un polinomio ocurren donde $f'(x) = 0$. Deriva e iguala a cero (factorizando).`,
        r`f'(x) = ${fp.toLatex('x')} = ${factoredTex(k, roots)} = 0 \;\Rightarrow\; ${eqList(roots)}`,
        { prompt: r`¿Cuáles son los números críticos de $f$?`, answer: ans.set(roots, { label: 'x' }) },
      ),
      step(
        r`Para usar el criterio necesitas la segunda derivada: deriva $f'$ una vez más.`,
        r`f''(x) = ${fpp.toLatex('x')}`,
        { prompt: r`¿Cuánto vale $f''(x)$? (Escribe la expresión.)`, answer: ans.expr(fpp.toExpr('x')) },
      ),
      step(
        r`Evalúa $f''$ en cada número crítico. Solo importa el signo: $f''(c) > 0$ indica que la curva se abre hacia arriba (valle) y $f''(c) < 0$ que se abre hacia abajo (cima).`,
        aligned(rows),
        { prompt: r`¿Cuánto vale $f''(${roots[0]})$?`, answer: ans.num(vals[0].toNumber()) },
      ),
      step(
        r`Concluye${maxs.length ? r`: hay máximo local en ${atX(maxs)}` : ''}${maxs.length && mins.length ? ' y' : ''}${mins.length ? r`${maxs.length ? '' : ':'} mínimo local en ${atX(mins)}` : ''}.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: f″(c) en un número crítico dado                                */
/* -------------------------------------------------------------------------- */

const decide = (c: number, which: 'max' | 'min' | 'none') =>
  ans.choice(
    [r`$f$ tiene un máximo local en $x = ${c}$`, r`$f$ tiene un mínimo local en $x = ${c}$`, r`El criterio no decide: hace falta otro método`],
    which === 'max' ? 0 : which === 'min' ? 1 : 2,
  );

function enUnPunto(rng: Rng, level: Level): Problem {
  // Nivel 3: con frecuencia f″(c) = 0 (el criterio no decide).
  if (level === 3 && rng.bool(0.4)) {
    const c = rng.intNZ(-3, 3);
    const a = fr(rng.intNZ(-3, 3));
    const m = rng.pick([3, 4]);
    const d = rng.intNZ(-5, 5);
    const form = r`${lead(a)}${linFactor(c)}^{${m}} ${fmt.signed(d)}`;
    const fx = `${a.toExpr()}*(x - (${c}))^${m} + (${d})`;
    const coef1 = a.mul(m);
    const coef2 = a.mul(m * (m - 1));
    const powTex = (e: number): string => (e === 1 ? linFactor(c) : `${linFactor(c)}^{${e}}`);
    return {
      variant: 'en-un-punto',
      statement: r`Para $f(x) = ${form}$, el número $x = ${c}$ es un número crítico. Calcula $f''(${c})$ y decide qué concluye el criterio de la segunda derivada.`,
      answer: ans.multi([
        [r`$f''(${c})$`, ans.num(0)],
        [r`Conclusión`, decide(c, 'none')],
      ]),
      oracle: { kind: 'derivative', f: fx, order: 2, at: c, part: 0 },
      seconds: 110,
      hints: [
        r`Deriva dos veces con la regla de la potencia (y la cadena): $\frac{\dd}{\dd x}${linFactor(c)}^{n} = n${linFactor(c)}^{n-1}$.`,
        r`Si $f''(${c}) = 0$ el criterio no puede decidir si hay máximo, mínimo o ninguno de los dos.`,
      ],
      solution: [
        step(
          r`Deriva una vez. Como $x = ${c}$ es el centro del factor, $f'(${c}) = 0$: confirma que es un número crítico.`,
          r`f'(x) = ${lead(coef1)}${powTex(m - 1)}, \qquad f'(${c}) = 0`,
        ),
        step(
          r`Deriva otra vez para obtener la segunda derivada.`,
          r`f''(x) = ${lead(coef2)}${powTex(m - 2)}`,
          { prompt: r`¿Cuánto vale $f''(x)$ cuando $x = ${c}$?`, answer: ans.num(0) },
        ),
        step(
          r`Sustituye $x = ${c}$: el factor $${linFactor(c)}$ vale $0$, así que $f''(${c}) = 0$.`,
          r`f''(${c}) = 0`,
        ),
        step(
          r`Con $f''(${c}) = 0$ el criterio de la segunda derivada **no decide**: ${m === 4 ? 'aquí en realidad hay un extremo local, pero se tendría que averiguar con el criterio de la primera derivada' : 'aquí en realidad no hay extremo, pero se tendría que averiguar con el criterio de la primera derivada'}.`,
        ),
      ],
    };
  }

  const nRoots = level === 1 ? 2 : 3;
  const s = polyShape(rng, level, nRoots);
  const { f, fp, fpp, k, roots } = s;
  const c = rng.pick(roots);
  const v = fpp.eval(c);
  const which = v.sign() > 0 ? 'min' : 'max';
  return {
    variant: 'en-un-punto',
    statement: r`Para $f(x) = ${f.toLatex('x')}$, el número $x = ${c}$ es un número crítico. Calcula $f''(${c})$ y decide qué concluye el criterio de la segunda derivada.`,
    answer: ans.multi([
      [r`$f''(${c})$`, ans.num(v.toNumber())],
      [r`Conclusión`, decide(c, which)],
    ]),
    oracle: { kind: 'derivative', f: f.toExpr('x'), order: 2, at: c, part: 0 },
    seconds: 100,
    hints: [
      r`Deriva dos veces: $f''$ es la derivada de $f'$. Después sustituye $x = ${c}$.`,
      r`Si $f''(${c}) > 0$ hay un mínimo local; si $f''(${c}) < 0$, un máximo local; si vale $0$, el criterio no decide.`,
    ],
    solution: [
      step(
        r`Deriva $f$ para obtener $f'$ (y comprueba que $f'(${c}) = 0$: es un número crítico).`,
        r`f'(x) = ${fp.toLatex('x')} = ${factoredTex(k, roots)}, \qquad f'(${c}) = 0`,
      ),
      step(
        r`Deriva $f'$ para obtener la segunda derivada.`,
        r`f''(x) = ${fpp.toLatex('x')}`,
        { prompt: r`¿Cuánto vale $f''(x)$? (Escribe la expresión.)`, answer: ans.expr(fpp.toExpr('x')) },
      ),
      step(
        r`Evalúa $f''$ en $x = ${c}$.`,
        r`f''(${c}) = ${fmt.num(v)}`,
        { prompt: r`¿Cuánto vale $f''(${c})$?`, answer: ans.num(v.toNumber()) },
      ),
      step(
        r`Como $f''(${c}) ${v.sign() > 0 ? '>' : '<'} 0$, la curva se abre hacia ${v.sign() > 0 ? 'arriba' : 'abajo'} en ese punto: $f$ tiene un **${kindWord(v.sign())}** en $x = ${c}$.`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: funciones con 1/x o e^x                                        */
/* -------------------------------------------------------------------------- */

function racional(rng: Rng, level: Level): Problem {
  const a = level === 1 ? rng.sign() : rng.intNZ(-2, 2);
  const kk = rng.int(1, 3);
  const b = a * kk * kk;
  const fx = r`${fmt.coef(a, 'x')} ${b > 0 ? '+' : '-'} \frac{${Math.abs(b)}}{x}`;
  const fpTex = r`${a} ${b > 0 ? '-' : '+'} \frac{${Math.abs(b)}}{x^{2}}`;
  const fppTex = signedFrac(2 * b, 'x^{3}');
  const vK = fr(2 * b, kk ** 3);
  const vM = vK.neg();
  const maxAt = a > 0 ? -kk : kk;
  const minAt = a > 0 ? kk : -kk;
  return {
    variant: 'no-polinomial',
    statement: r`Sea $f(x) = ${fx}$, definida para $x \neq 0$. Halla sus números críticos y clasifícalos con el criterio de la segunda derivada. Escribe los valores de $x$ de cada tipo.`,
    answer: ans.multi([
      [r`Máximo local`, ans.set([maxAt], { label: 'x' })],
      [r`Mínimo local`, ans.set([minAt], { label: 'x' })],
    ]),
    oracle: [
      { kind: 'roots', lhs: `(${a}) - (${b})/x^2`, rhs: '0', part: 0 },
      { kind: 'roots', lhs: `(${a}) - (${b})/x^2`, rhs: '0', part: 1 },
    ],
    seconds: 150,
    hints: [
      r`Escribe $${signedFrac(b, 'x')}$ como $${fmt.coef(b, 'x^{-1}')}$ para derivar con la regla de la potencia, e iguala $f'(x)$ a cero.`,
      r`Al resolver $f'(x) = 0$ obtienes dos números críticos; evalúa $f''$ en cada uno y fíjate solo en el signo.`,
    ],
    solution: [
      step(
        r`Deriva (con $${signedFrac(b, 'x')} = ${fmt.coef(b, 'x^{-1}')}$) e iguala $f'(x)$ a cero.`,
        r`f'(x) = ${fpTex} = 0 \;\Rightarrow\; x^{2} = ${kk * kk}`,
        { prompt: r`¿Cuántos números críticos tiene $f$?`, answer: ans.num(2) },
      ),
      step(r`Resuelve: hay dos números críticos, ambos en el dominio ($x \neq 0$).`, r`x = ${-kk} \quad \text{o} \quad x = ${kk}`),
      step(
        r`Deriva de nuevo para obtener la segunda derivada.`,
        r`f''(x) = ${fppTex}`,
        { prompt: r`¿Cuánto vale $f''(${kk})$?`, answer: ans.frac(vK) },
      ),
      step(
        r`Evalúa $f''$ en cada número crítico y mira el signo.`,
        aligned([
          r`f''(${-kk}) &= ${fmt.num(vM)} ${vM.sign() > 0 ? '>' : '<'} 0 \;\Rightarrow\; \text{${kindWord(vM.sign())}}`,
          r`f''(${kk}) &= ${fmt.num(vK)} ${vK.sign() > 0 ? '>' : '<'} 0 \;\Rightarrow\; \text{${kindWord(vK.sign())}}`,
        ]),
      ),
      step(r`Máximo local en $x = ${maxAt}$ y mínimo local en $x = ${minAt}$.`),
    ],
  };
}

function exponencial(rng: Rng, level: Level): Problem {
  const sgn = level === 3 ? rng.sign() : 1;
  let r1 = -1;
  let r2 = 1;
  for (let i = 0; i < 100; i++) {
    const lim = level === 2 ? 2 : 3;
    [r1, r2] = rng.distinctInts(2, -lim, lim, [0]).sort((x, y) => x - y);
    if (r1 !== 0 && r2 !== 0) break;
  }
  const b = -(r1 + r2) - 2;
  const c = r1 * r2 + r1 + r2 + 2;
  const p = Poly.of(1, b, c).scale(sgn);
  const g = Poly.fromRoots([r1, r2], sgn);
  const h = g.add(g.deriv());
  const roots = [r1, r2];
  const vals = roots.map((q) => h.eval(q));
  const maxs = roots.filter((_, i) => vals[i].sign() < 0);
  const mins = roots.filter((_, i) => vals[i].sign() > 0);
  const fpTex = r`${sgn < 0 ? '-' : ''}e^{x}${linFactor(r1)}${linFactor(r2)}`;
  return {
    variant: 'no-polinomial',
    statement: r`Sea $f(x) = \left(${p.toLatex('x')}\right)e^{x}$. Halla sus números críticos y clasifícalos con el criterio de la segunda derivada. Escribe los valores de $x$ de cada tipo.`,
    answer: ans.multi([
      [r`Máximo local`, ans.set(maxs, { label: 'x' })],
      [r`Mínimo local`, ans.set(mins, { label: 'x' })],
    ]),
    oracle: [
      { kind: 'roots', lhs: `(${g.toExpr('x')})*e^x`, rhs: '0', part: 0 },
      { kind: 'roots', lhs: `(${g.toExpr('x')})*e^x`, rhs: '0', part: 1 },
    ],
    seconds: 200,
    hints: [
      r`Usa la regla del producto: $f'(x) = (\text{primer factor})' e^{x} + (\text{primer factor}) e^{x}$. Saca $e^{x}$ como factor común.`,
      r`$e^{x}$ nunca vale cero, así que los números críticos salen de igualar a cero el otro factor. Para $f''$ vuelve a usar la regla del producto.`,
    ],
    solution: [
      step(
        r`Deriva con la regla del producto y saca $e^{x}$ como factor común; como $e^{x} > 0$, solo importa cuándo se anula el otro factor.`,
        r`f'(x) = e^{x}\left(${g.toLatex('x')}\right) = ${fpTex} = 0 \;\Rightarrow\; ${eqList(roots)}`,
        { prompt: r`¿Cuáles son los números críticos de $f$?`, answer: ans.set(roots, { label: 'x' }) },
      ),
      step(
        r`Deriva $f'$ otra vez con la regla del producto: $f''(x) = e^{x}\left(g(x) + g'(x)\right)$, donde $g$ es el factor que acompaña a $e^{x}$ en $f'$.`,
        r`f''(x) = e^{x}\left(${h.toLatex('x')}\right)`,
        { prompt: r`Si $f''(x) = e^{x}\left(g(x) + g'(x)\right)$ con $g(x) = ${g.toLatex('x')}$, ¿cuánto vale el paréntesis de $f''(${r1})$, es decir, $g(${r1}) + g'(${r1})$?`, answer: ans.num(vals[0].toNumber()) },
      ),
      step(
        r`Evalúa $f''$ en cada número crítico. Como $e^{x} > 0$, el signo de $f''$ es el del paréntesis.`,
        aligned(
          roots.map(
            (q, i) => r`f''(${q}) &= ${eTex(q)}\cdot ${fmt.paren(vals[i])} ${vals[i].sign() > 0 ? '>' : '<'} 0 \;\Rightarrow\; \text{${kindWord(vals[i].sign())}}`,
          ),
        ),
      ),
      step(r`Máximo local en ${atX(maxs)} y mínimo local en ${atX(mins)}.`),
    ],
  };
}

function noPolinomial(rng: Rng, level: Level): Problem {
  const useExp = level === 1 ? false : level === 2 ? rng.bool(0.5) : rng.bool(0.75);
  return useExp ? exponencial(rng, level) : racional(rng, level);
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: tabla de valores                                               */
/* -------------------------------------------------------------------------- */

function tabla(rng: Rng, level: Level): Problem {
  const n = level === 1 ? 2 : 3;
  const total = level === 3 ? n + 1 : n; // nivel 3: una fila con f′ ≠ 0 (no es crítica)
  let xs: number[] = [];
  let fpv: number[] = [];
  let fppv: number[] = [];
  for (let i = 0; i < 100; i++) {
    xs = rng.distinctInts(total, -6, 6).sort((a, b) => a - b);
    fpv = xs.map(() => 0);
    fppv = xs.map(() => rng.intNZ(-9, 9));
    if (level === 3) fpv[rng.int(0, total - 1)] = rng.intNZ(-5, 5);
    const crit = xs.map((_, j) => j).filter((j) => fpv[j] === 0);
    if (crit.some((j) => fppv[j] > 0) && crit.some((j) => fppv[j] < 0)) break;
  }
  const crit = xs.map((_, j) => j).filter((j) => fpv[j] === 0);
  const maxs = crit.filter((j) => fppv[j] < 0).map((j) => xs[j]);
  const mins = crit.filter((j) => fppv[j] > 0).map((j) => xs[j]);
  const cx = crit.map((j) => xs[j]);
  const decoy = xs.map((_, j) => j).filter((j) => fpv[j] !== 0);
  const tbl = table({
    headers: [r`$x$`, r`$f'(x)$`, r`$f''(x)$`],
    rows: xs.map((x, j) => [r`$${x}$`, r`$${fpv[j]}$`, r`$${fppv[j]}$`]),
    alt: `Tabla con los valores de x, de la primera derivada y de la segunda derivada de una función en ${total} puntos.`,
  });
  return {
    variant: 'tabla-de-valores',
    statement: r`La tabla muestra los valores de $f'$ y $f''$ de una función $f$ en algunos puntos. Usa el criterio de la segunda derivada para decir dónde hay máximos locales y dónde mínimos locales (si hay varios valores de $x$, sepáralos con comas).`,
    figure: tbl,
    answer: ans.multi([
      [r`Máximo local`, ans.set(maxs, { label: 'x' })],
      [r`Mínimo local`, ans.set(mins, { label: 'x' })],
    ]),
    seconds: level === 1 ? 50 : 80,
    hints: [
      r`El criterio solo se aplica en los números críticos: los valores de $x$ donde $f'(x) = 0$.`,
      r`En cada número crítico mira el signo de $f''$: positivo, mínimo local; negativo, máximo local.`,
    ],
    solution: [
      step(
        r`Busca los números críticos: las filas donde $f'(x) = 0$.${decoy.length ? r` La fila $x = ${xs[decoy[0]]}$ tiene $f'(${xs[decoy[0]]}) = ${fpv[decoy[0]]} \neq 0$, así que **no** es un número crítico y no se clasifica.` : ''}`,
        eqList(cx),
        { prompt: r`¿En qué valores de $x$ se cumple $f'(x) = 0$?`, answer: ans.set(cx, { label: 'x' }) },
      ),
      step(
        r`Mira el signo de $f''$ en cada número crítico.`,
        aligned(crit.map((j) => r`f''(${xs[j]}) &= ${fppv[j]} ${fppv[j] > 0 ? '>' : '<'} 0 \;\Rightarrow\; \text{${kindWord(fppv[j])}}`)),
        { prompt: r`¿Cuántos de los números críticos son mínimos locales?`, answer: ans.num(mins.length) },
      ),
      step(r`Máximo local en ${atX(maxs)} y mínimo local en ${atX(mins)}.`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'analisis-funciones/segunda-derivada',

  lesson: {
    intro: r`Cuando una función tiene tangente horizontal en $x = c$, puede haber una cima, un valle o ninguna de las dos cosas. El **criterio de la segunda derivada** lo resuelve con un solo número: el signo de $f''(c)$ dice si la curva se abre hacia arriba (mínimo local) o hacia abajo (máximo local). Es más rápido que estudiar el signo de $f'$ a ambos lados, aunque a veces no logra decidir.`,

    visual: {
      text: r`Observa la curva azul $f(x) = x^{3} - 3x$. En los puntos donde la tangente naranja es horizontal, la curva se abre hacia arriba en el \verde{valle} y hacia abajo en la \rojo{cima}. La segunda derivada es $f''(x) = 6x$:

$$f''(\rojo{-1}) = \rojo{-6} < 0 \;\Rightarrow\; \rojo{\text{máximo local}}, \qquad f''(\verde{1}) = \verde{6} > 0 \;\Rightarrow\; \verde{\text{mínimo local}}$$

En la segunda figura, la parábola que se abre hacia arriba tiene $f'' > 0$ y la que se abre hacia abajo tiene $f'' < 0$. La tercera figura muestra el caso en que el criterio no decide: con $f''(0) = 0$ pueden ocurrir las tres cosas.`,
      figures: [
        {
          figure: graph({
            x: [-2.5, 2.5],
            y: [-3.5, 3.5],
            fns: [{ expr: 'x^3 - 3x', color: 'azul' }],
            segments: [
              { from: [-1.8, 2], to: [-0.2, 2], color: 'naranja' },
              { from: [0.2, -2], to: [1.8, -2], color: 'naranja' },
            ],
            points: [
              { x: -1, y: 2, color: 'rojo', label: r`\text{máx.}` },
              { x: 1, y: -2, color: 'verde', label: r`\text{mín.}` },
            ],
            alt: `Curva azul con forma de S que sube hasta una cima en x igual a menos uno, baja hasta un valle en x igual a uno y vuelve a subir. En la cima, punto rojo con tangente naranja horizontal; en el valle, punto verde con tangente naranja horizontal.`,
          }),
          caption: r`Con $f''(x) = 6x$: en $x = -1$ vale $\rojo{-6}$ (cima) y en $x = 1$ vale $\verde{6}$ (valle).`,
        },
        {
          figure: graph({
            x: [-3, 3],
            y: [-4, 4],
            fns: [
              { expr: 'x^2 - 3', color: 'verde', label: r`f'' > 0` },
              { expr: '3 - x^2', color: 'rojo', label: r`f'' < 0` },
            ],
            points: [
              { x: 0, y: -3, color: 'verde' },
              { x: 0, y: 3, color: 'rojo' },
            ],
            alt: `Dos parábolas: una verde que se abre hacia arriba con su vértice abajo, y una roja que se abre hacia abajo con su vértice arriba.`,
          }),
          caption: r`\verde{Se abre hacia arriba}: $f'' > 0$ y mínimo. \rojo{Se abre hacia abajo}: $f'' < 0$ y máximo.`,
        },
        {
          figure: graph({
            x: [-1.2, 1.2],
            y: [-1.5, 1.5],
            fns: [
              { expr: 'x^4', color: 'verde', label: r`x^{4}` },
              { expr: '-x^4', color: 'rojo', label: r`-x^{4}` },
              { expr: 'x^3', color: 'morado', label: r`x^{3}` },
            ],
            points: [{ x: 0, y: 0, color: 'naranja' }],
            alt: `Tres curvas que pasan por el origen: x a la cuarta en verde (valle), menos x a la cuarta en rojo (cima) y x al cubo en morado (sube sin cima ni valle). Las tres tienen segunda derivada cero en el origen.`,
          }),
          caption: r`En $x = 0$ las tres tienen $f'' = 0$: \verde{mínimo}, \rojo{máximo} y \morado{ninguno}. El criterio no distingue.`,
        },
      ],
    },

    auditory: {
      script:
        'Imagina que caminas por un sendero de montaña y llegas a un punto donde el terreno está plano. Puede ser la cima de una loma o el fondo de un valle. ¿Cómo saber cuál? Mirando cómo se curva el sendero justo ahí. ' +
        'La segunda derivada mide esa curvatura. Si es positiva, el sendero se curva hacia arriba, como una sonrisa: estás en el fondo de un valle, es decir, un mínimo local. ' +
        'Si es negativa, se curva hacia abajo, como una cara triste: estás en una cima, un máximo local. ' +
        'El procedimiento es corto. Primero, busca los números críticos: los valores donde la primera derivada vale cero. Después, calcula la segunda derivada y evalúala en cada uno de ellos. Positiva, mínimo. Negativa, máximo. ' +
        'Pero ojo: si la segunda derivada vale cero, el criterio no puede decidir. Entonces vuelve a estudiar el signo de la primera derivada a los lados del punto.',
      mnemonic: 'Positiva, sonrisa, valle, mínimo. Negativa, cara triste, cima, máximo.',
      selfTalk: 'Explica con tus palabras por qué una segunda derivada negativa, en un punto de tangente horizontal, indica un máximo. ¿Y qué haces si vale cero?',
    },

    reading: {
      text: r`**Criterio de la segunda derivada.** Sea $f$ una función tal que $f'(c) = 0$ y que $f''$ existe y es continua en un intervalo abierto que contiene a $c$. Entonces:

- Si $f''(c) > 0$, $f$ tiene un **mínimo local** en $c$.
- Si $f''(c) < 0$, $f$ tiene un **máximo local** en $c$.
- Si $f''(c) = 0$, el criterio **no decide**: puede haber un máximo, un mínimo o ninguno.

**Procedimiento.**

1. Calcula $f'$ y halla los números críticos donde $f'(x) = 0$ (dentro del dominio de $f$).
2. Calcula $f''$.
3. Evalúa $f''$ en cada número crítico y observa el signo.
4. Concluye según el criterio. Si $f''(c) = 0$, estudia el signo de $f'$ a ambos lados de $c$ (criterio de la primera derivada).

**Notas.**

- El criterio solo se aplica en puntos con $f'(c) = 0$. No dice nada de los números críticos donde $f'$ no existe.
- Cuando $f''(c) = 0$ hay ejemplos de los tres tipos: $x^{4}$ tiene un mínimo en $0$, $-x^{4}$ un máximo y $x^{3}$ ninguno.`,
      terms: [
        { term: 'Segunda derivada', def: r`Derivada de la derivada, $f'' = (f')'$. Mide cómo cambia la pendiente de $f$.` },
        { term: 'Criterio de la segunda derivada', def: r`Regla que clasifica un número crítico $c$ según el signo de $f''(c)$.` },
        { term: 'Criterio no concluyente', def: r`Caso $f''(c) = 0$: la segunda derivada no permite saber si hay máximo, mínimo o ninguno.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $a$ y $h$ para modelar $f(x) = a(x - h)^{2}$ y observa el punto rojo, que siempre queda en el número crítico $x = h$. Antes de mover cada deslizador, **predice** si habrá mínimo o máximo. Pon $a$ positivo, luego negativo, y anota qué signo tiene $f''$ en cada caso. Por último lleva $a$ a $0$: ¿qué pasa con la curva y con $f''$? ¿Podría el criterio decidir algo ahí?`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: -1.5, max: 1.5, step: 0.5, value: 1 },
          { name: 'h', label: 'h', min: -2, max: 2, step: 1, value: 0 },
        ],
        graph: graph({
          x: [-5, 5],
          y: [-6, 6],
          fns: [{ expr: 'a*(x - h)^2', color: 'azul' }],
          segments: [{ from: ['h - 1', 0], to: ['h + 1', 0], color: 'naranja' }],
          points: [{ x: 'h', y: 0, color: 'rojo' }],
          alt: `Parábola azul a por equis menos h al cuadrado con su vértice en el punto rojo del eje horizontal, y una tangente naranja horizontal en ese punto.`,
        }),
        readouts: [
          { label: r`Segunda derivada $f''$`, expr: '2a', decimals: 1 },
          { label: r`Número crítico $x = h$`, expr: 'h', decimals: 0 },
        ],
        prompt: r`Si $f'' > 0$ la curva se abre hacia arriba (mínimo en el punto rojo); si $f'' < 0$, hacia abajo (máximo). Con $a = 0$, $f'' = 0$.`,
      },
    },

    formulas: [
      r`f'(c) = 0 \ \text{y}\ f''(c) > 0 \;\Rightarrow\; \text{mínimo local en } c`,
      r`f'(c) = 0 \ \text{y}\ f''(c) < 0 \;\Rightarrow\; \text{máximo local en } c`,
      r`f'(c) = 0 \ \text{y}\ f''(c) = 0 \;\Rightarrow\; \text{el criterio no decide}`,
    ],

    mistakes: [
      {
        wrong: r`$f''(c) > 0 \Rightarrow$ máximo local`,
        right: r`$f''(c) > 0 \Rightarrow$ mínimo local`,
        why: r`Se confunde el signo con la «altura». $f'' > 0$ significa que la curva se abre hacia arriba, como un valle: ahí está el mínimo. Piensa en la parábola $x^{2}$, con $f'' = 2 > 0$ y mínimo en $0$.`,
      },
      {
        wrong: r`Como $f''(0) = 0$ para $f(x) = x^{4}$, no hay extremo en $x = 0$.`,
        right: r`Si $f''(c) = 0$, el criterio no decide; hay que revisar el signo de $f'$.`,
        why: r`$f''(c) = 0$ no descarta nada: $x^{4}$ sí tiene un mínimo en $0$ y $x^{3}$ no tiene extremo. Cuando el criterio falla, usa el de la primera derivada.`,
      },
      {
        wrong: r`Para $f(x) = x^{3} - 3x$, $f''(2) = 12 > 0$, luego hay un mínimo en $x = 2$.`,
        right: r`Solo se evalúa $f''$ en números críticos: $f'(2) = 9 \neq 0$, así que $x = 2$ no es crítico.`,
        why: r`El criterio exige $f'(c) = 0$. Primero resuelve $f'(x) = 0$ y solo después evalúa $f''$ en esas soluciones.`,
      },
    ],

    realWorld: r`Al diseñar una lata o una ruta, se busca el valor que minimiza el costo o maximiza la ganancia; la segunda derivada confirma si el punto crítico encontrado es de verdad el mínimo o el máximo que se buscaba.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'en-un-punto':
        return enUnPunto(rng, level);
      case 'no-polinomial':
        return noPolinomial(rng, level);
      case 'tabla-de-valores':
        return tabla(rng, level);
      default:
        return polinomio(rng, level);
    }
  },
});
