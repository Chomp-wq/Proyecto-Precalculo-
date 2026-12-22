/**
 * Regla de la cadena con potencias: derivar [g(x)]ⁿ = n [g(x)]ⁿ⁻¹ · g′(x), con g un polinomio
 * y n entero, negativo o fraccionario (raíces y fracciones se reescriben como potencias).
 * (Sin exponenciales ni trigonométricas: eso es la regla de la cadena general.)
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { chainEx, chainRuleTex, chainTex, derivAt, derivEx, derivTex, fr, posWindow, ratPow, type PowChain } from './_reglas-derivacion';

const VARIANTS = ['base-lineal', 'base-polinomio', 'radical-fraccion', 'en-un-punto'] as const;
type Variant = (typeof VARIANTS)[number];
type Form = 'lineal' | 'polinomio' | 'radical';

/** Lo bastante limpia para mostrarse: coeficientes pequeños y sin fracciones raras. */
function tidy(ch: PowChain): boolean {
  const K = ch.c.mul(ch.p).mul(ch.g.deriv().content());
  const h = ch.g.deriv();
  return K.d <= 8 && Math.abs(K.n) <= 90 && h.coefNums().every((c) => Math.abs(c) <= 60);
}

/* -------------------------------------------------------------------------- */
/*  Generación de c · g^p                                                      */
/* -------------------------------------------------------------------------- */

function lineal(rng: Rng, level: Level): PowChain {
  for (let i = 0; i < 100; i++) {
    let a: Frac;
    let b: number;
    let n: number;
    let c: Frac = fr(1);
    if (level === 1) {
      a = fr(rng.pick([2, 3, 4, 5, -1, -2, -3]));
      b = rng.intNZ(-9, 9);
      n = rng.int(3, 5);
    } else if (level === 2) {
      a = fr(rng.pick([2, 3, 4, 5, 6, 7, -2, -3, -4, -5]));
      b = rng.intNZ(-9, 9);
      n = rng.int(4, 8);
      if (rng.bool(0.5)) c = fr(rng.pick([2, 3, 4, -1, -2, -3]));
    } else {
      a = rng.pick([fr(1, 2), fr(-1, 2), fr(1, 3), fr(-1, 3), fr(2, 3), fr(3, 2), fr(-3, 2), fr(3, 4)]);
      b = rng.intNZ(-6, 6);
      n = rng.pick([4, 5, 6, 8, 9, 10]);
      if (rng.bool(0.4)) c = fr(rng.pick([2, 3, -1, -2, 4]));
    }
    const ch: PowChain = { c, g: Poly.of(a, b), p: fr(n) };
    if (tidy(ch)) return ch;
  }
  return { c: fr(1), g: Poly.of(2, 1), p: fr(4) };
}

function polinomio(rng: Rng, level: Level): PowChain {
  for (let i = 0; i < 100; i++) {
    let g: Poly;
    let n: number;
    let c: Frac = fr(1);
    if (level === 1) {
      g = rng.bool() ? Poly.of(1, 0, rng.intNZ(-9, 9)) : Poly.of(1, rng.intNZ(-6, 6), 0);
      n = rng.int(2, 4);
    } else if (level === 2) {
      g = rng.bool(0.75) ? Poly.of(rng.pick([1, 2, 3]), rng.int(-6, 6), rng.intNZ(-7, 7)) : Poly.of(1, 0, rng.intNZ(-4, 4), rng.intNZ(-6, 6));
      n = rng.int(3, 5);
      if (rng.bool(0.4)) c = fr(rng.pick([2, 3, -1, -2]));
    } else {
      g = Poly.of(rng.pick([1, 2]), rng.int(-3, 3), rng.int(-5, 5), rng.intNZ(-6, 6));
      n = rng.int(3, 5);
      if (rng.bool(0.4)) c = fr(rng.pick([2, 3, -1, -2, 4]));
    }
    const ch: PowChain = { c, g, p: fr(n) };
    if (tidy(ch)) return ch;
  }
  return { c: fr(1), g: Poly.of(1, 0, 1), p: fr(3) };
}

function radical(rng: Rng, level: Level): PowChain {
  for (let i = 0; i < 200; i++) {
    let ch: PowChain;
    const lin = (): Poly => {
      const a = rng.pick([2, 3, 4, 5, 6, -1, -2, -3, -4]);
      return Poly.of(a, a < 0 ? rng.int(1, 9) : rng.intNZ(-9, 9));
    };
    const quadPlus = (): Poly => Poly.of(1, 0, rng.int(1, 9));
    const quadGen = (): Poly => Poly.of(rng.pick([1, 2, 3]), rng.int(-6, 6), rng.intNZ(-7, 7));
    if (level === 1) {
      ch = rng.bool() ? { c: fr(1), g: lin(), p: fr(1, 2) } : { c: fr(1), g: quadPlus(), p: fr(1, 2) };
    } else if (level === 2) {
      const k = rng.int(0, 3);
      ch =
        k === 0
          ? { c: fr(1), g: rng.bool() ? lin() : quadPlus(), p: fr(1, 3) }
          : k === 1
            ? { c: fr(rng.pick([1, 1, 2, 3, -1, 4, 5])), g: lin(), p: fr(-rng.int(2, 3)) }
            : k === 2
              ? { c: fr(1), g: quadGen(), p: fr(1, 2) }
              : { c: fr(1), g: lin(), p: fr(-1) };
    } else {
      const k = rng.int(0, 4);
      const c = fr(rng.pick([1, 2, 3, 4, 5, -1, -2, -3]));
      ch =
        k === 0
          ? { c, g: rng.bool() ? quadPlus() : quadGen(), p: fr(-1, 2) }
          : k === 1
            ? { c: fr(rng.pick([1, 2, -1])), g: rng.bool() ? lin() : quadPlus(), p: fr(3, 2) }
            : k === 2
              ? { c, g: lin(), p: fr(-1, 3) }
              : k === 3
                ? { c: fr(rng.pick([1, 3, -3])), g: rng.bool() ? lin() : quadPlus(), p: fr(2, 3) }
                : { c: fr(rng.pick([1, 2, 3, -1, -2, 4])), g: quadPlus(), p: fr(-rng.int(1, 3)) };
    }
    if (!tidy(ch)) continue;
    if (!ch.p.isInt() && posWindow(ch.g) === null) continue;
    return ch;
  }
  return { c: fr(1), g: Poly.of(2, 1), p: fr(1, 2) };
}

function pickChain(rng: Rng, level: Level, form: Form): PowChain {
  return form === 'lineal' ? lineal(rng, level) : form === 'polinomio' ? polinomio(rng, level) : radical(rng, level);
}

/** Opciones del campo de respuesta: ventana donde g > 0 si hay exponente fraccionario. */
function domainFor(ch: PowChain): Record<string, [number, number]> | undefined {
  if (ch.p.isInt()) return undefined;
  const w = posWindow(ch.g);
  return w ? { x: w } : undefined;
}

/* -------------------------------------------------------------------------- */
/*  Solución común                                                             */
/* -------------------------------------------------------------------------- */

interface Naming {
  fn: string;
  d: string;
}
const NM_F: Naming = { fn: 'f(x)', d: "f'(x)" };
const NM_Y: Naming = { fn: 'y', d: "y'" };

/** f(x) como c·u^p, con u = g(x). */
const outerTex = (ch: PowChain): string => fmt.coef(ch.c, ch.p.equals(1) ? 'u' : `u^{${ch.p.toLatex()}}`);

/** ¿La función se muestra distinta de su forma de potencia (raíz, fracción)? */
const needsRewrite = (ch: PowChain): boolean => !ch.p.isInt() || ch.p.sign() < 0;

function baseSteps(ch: PowChain, nm: Naming): SolutionStep[] {
  const gT = ch.g.toLatex('x');
  const dgT = ch.g.deriv().toLatex('x');
  const out: SolutionStep[] = [];
  if (needsRewrite(ch)) {
    out.push(
      step(
        r`Reescribe ${ch.p.sign() < 0 ? 'la fracción' : 'la raíz'} como una potencia con exponente ${ch.p.isInt() ? 'negativo' : 'fraccionario'}: $\sqrt[n]{u^{m}} = u^{m/n}$ y $\dfrac{1}{u^{k}} = u^{-k}$.`,
        r`${nm.fn} = ${fmt.coef(ch.c, String.raw`\left(${gT}\right)^{${ch.p.toLatex()}}`)}`,
      ),
    );
  }
  out.push(
    step(
      r`Reconoce las dos capas: la función **exterior** es la potencia $u^{${ch.p.toLatex()}}$ y la **interior** es $u = g(x) = ${gT}$.`,
      r`${nm.fn} = ${outerTex(ch)}, \qquad u = ${gT}`,
    ),
    step(r`Deriva la función interior.`, r`g'(x) = ${dgT}`, { prompt: r`¿Cuánto vale $g'(x)$?`, answer: ans.expr(ch.g.deriv().toExpr('x')) }),
    step(
      r`Aplica la regla de la cadena: deriva la capa exterior (el exponente baja multiplicando y se resta uno) dejando $g(x)$ intacta, y multiplica por la derivada de la capa interior.`,
      r`${nm.d} = ${chainRuleTex(ch)}`,
    ),
  );
  return out;
}

const dTail = (ch: PowChain): string =>
  needsRewrite(ch) ? ' Escribe el resultado sin exponentes negativos: lo que tiene exponente negativo pasa al denominador.' : ' Junta las constantes que multiplican.';

function wrapUp(ch: PowChain, nm: Naming): SolutionStep {
  return step(r`Simplifica.${dTail(ch)}`, r`${nm.d} = ${derivTex(ch)}`);
}

/* -------------------------------------------------------------------------- */
/*  Variantes 1-3: función derivada                                            */
/* -------------------------------------------------------------------------- */

function derivar(rng: Rng, level: Level, form: Form, variant: string): Problem {
  const ch = pickChain(rng, level, form);
  const useY = rng.bool(0.3);
  const nm = useY ? NM_Y : NM_F;
  const fx = chainTex(ch);
  const statement = useY
    ? rng.bool()
      ? r`Si $y = ${fx}$, halla $\dfrac{dy}{dx}$.`
      : r`Deriva $y = ${fx}$ respecto a $x$.`
    : rng.bool()
      ? r`Deriva $f(x) = ${fx}$.`
      : r`Halla $f'(x)$ si $f(x) = ${fx}$.`;
  const rw = needsRewrite(ch);
  return {
    variant,
    statement,
    answer: ans.expr(derivEx(ch), { domain: domainFor(ch) }),
    oracle: { kind: 'derivative', f: chainEx(ch) },
    seconds: level === 1 ? 75 : level === 2 ? 110 : 150,
    hints: [
      r`Hay una función «dentro» de la potencia: llámala $g(x)$. La derivada de $\left[g(x)\right]^{n}$ es $n\left[g(x)\right]^{n-1}\cdot g'(x)$.`,
      rw
        ? r`Reescribe la ${ch.p.sign() < 0 ? 'fracción' : 'raíz'} como potencia (con exponente ${ch.p.isInt() ? 'negativo' : 'fraccionario'}), deriva y no olvides multiplicar por la derivada de lo de adentro.`
        : r`No olvides multiplicar por $g'(x)$, la derivada de lo que está dentro del paréntesis.`,
    ],
    solution: [...baseSteps(ch, nm), wrapUp(ch, nm)],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: valor de la derivada en un punto                               */
/* -------------------------------------------------------------------------- */

function enPuntoFuncion(rng: Rng, level: Level): Problem | null {
  for (let i = 0; i < 150; i++) {
    const form: Form = level === 1 ? 'lineal' : level === 2 ? rng.pick<Form>(['lineal', 'polinomio', 'radical']) : rng.pick<Form>(['polinomio', 'radical', 'radical']);
    const ch = pickChain(rng, level === 3 && form === 'polinomio' ? 2 : level, form);
    const a = rng.int(-4, 5);
    if (!ch.g.eval(a).sign() || (!ch.p.isInt() && ch.g.eval(a).sign() < 0)) continue;
    const value = derivAt(ch, a);
    if (value === null || value.isZero() || value.d > 36 || Math.abs(value.n) > 4000) continue;
    const v = ch.g.eval(a);
    const dgv = ch.g.deriv().eval(a);
    const q = ch.p.sub(1);
    const pw = ratPow(v, q);
    if (pw === null) continue;
    const nm = NM_F;
    const cp = ch.c.mul(ch.p);
    const evalLine = r`${nm.d.replace('(x)', `(${a})`)} = ${fmt.coef(cp, '')}\cdot ${fmt.paren(v)}^{${q.toLatex()}}\cdot ${fmt.paren(dgv)} = ${fmt.coef(cp, '')}\cdot ${fmt.paren(pw)}\cdot ${fmt.paren(dgv)} = ${fmt.num(value)}`;
    return {
      variant: 'en-un-punto',
      statement: r`Si $f(x) = ${chainTex(ch)}$, calcula $f'(${a})$. Escribe tu respuesta como entero o como fracción simplificada.`,
      answer: ans.frac(value),
      oracle: { kind: 'derivative', f: chainEx(ch), at: a },
      seconds: level === 1 ? 80 : level === 2 ? 110 : 150,
      hints: [
        r`Primero deriva con la regla de la cadena, $n\left[g(x)\right]^{n-1}\cdot g'(x)$, y solo después sustituye $x = ${a}$.`,
        r`Al sustituir calcula por separado $g(${a})$ y $g'(${a})$; ${ch.p.isInt() ? 'cuida los signos si alguno es negativo' : `la base $g(${a}) = ${fmt.num(v)}$ tiene raíz exacta`}.`,
      ],
      solution: [
        ...baseSteps(ch, nm),
        step(r`Sustituye $x = ${a}$: primero calcula $g(${a})$ y $g'(${a})$.`, r`g(${a}) = ${fmt.num(v)}, \qquad g'(${a}) = ${fmt.num(dgv)}`, {
          prompt: r`¿Cuánto vale $g(${a})$?`,
          answer: ans.frac(v),
        }),
        step(r`Sustituye en la regla de la cadena y calcula.`, evalLine),
      ],
    };
  }
  return null;
}

function enPuntoValores(rng: Rng, level: Level): Problem {
  const nonZero = (): number => rng.intNZ(-5, 6);
  if (level === 1) {
    const n = rng.int(3, 4);
    const a = rng.int(1, 4);
    const u = rng.intNZ(-3, 4);
    const w = nonZero();
    const value = n * u ** (n - 1) * w;
    return {
      variant: 'en-un-punto',
      statement: r`Sea $h(x) = \left[g(x)\right]^{${n}}$. Si $g(${a}) = ${u}$ y $g'(${a}) = ${w}$, calcula $h'(${a})$.`,
      answer: ans.num(value),
      oracle: { kind: 'value', expr: `${n}*(${u})^${n - 1}*(${w})` },
      seconds: 60,
      hints: [r`Capa exterior: $u^{${n}}$; capa interior: $g(x)$. La derivada es $${n}\left[g(x)\right]^{${n - 1}}\cdot g'(x)$.`],
      solution: [
        step(r`La función exterior es $u^{${n}}$ y la interior es $g(x)$. Aplica la regla de la cadena.`, r`h'(x) = ${n}\left[g(x)\right]^{${n - 1}}\cdot g'(x)`),
        step(r`Evalúa en $x = ${a}$ con los valores dados.`, r`h'(${a}) = ${n}\left[g(${a})\right]^{${n - 1}}\cdot g'(${a}) = ${n}\cdot ${fmt.paren(u)}^{${n - 1}}\cdot ${fmt.paren(w)}`, {
          prompt: r`¿Cuánto vale $\left[g(${a})\right]^{${n - 1}}$?`,
          answer: ans.num(u ** (n - 1)),
        }),
        step(r`Calcula.`, r`h'(${a}) = ${n}\cdot ${u ** (n - 1)}\cdot ${fmt.paren(w)} = ${value}`),
      ],
    };
  }
  if (level === 2) {
    const n = rng.int(3, 4);
    const xs = rng.pickN([-2, -1, 0, 1, 2, 3], 3).sort((p, q) => p - q);
    const rows = xs.map((x) => ({ x, fv: rng.intNZ(-3, 4), fd: nonZero() }));
    const row = rng.pick(rows);
    const c = rng.pick([1, 1, 2, 3, -1]);
    const value = c * n * row.fv ** (n - 1) * row.fd;
    const hTex = fmt.coef(c, String.raw`\left[f(x)\right]^{${n}}`);
    return {
      variant: 'en-un-punto',
      statement: r`La tabla da valores de $f$ y de su derivada. Si $h(x) = ${hTex}$, calcula $h'(${row.x})$.`,
      figure: table({
        headers: [r`$x$`, r`$f(x)$`, r`$f'(x)$`],
        rows: rows.map((q) => [`$${q.x}$`, `$${q.fv}$`, `$${q.fd}$`]),
        alt: 'Tabla con los valores de la función f y de su derivada en tres valores de equis.',
      }),
      answer: ans.num(value),
      oracle: { kind: 'value', expr: `${c}*${n}*(${row.fv})^${n - 1}*(${row.fd})` },
      seconds: 80,
      hints: [r`Capa exterior: $u^{${n}}$; capa interior: $f(x)$. Lee en la fila $x = ${row.x}$ los valores $f(${row.x})$ y $f'(${row.x})$.`],
      solution: [
        step(r`La función exterior es la potencia $u^{${n}}$ y la interior es $f(x)$. Aplica la regla de la cadena${c === 1 ? '' : ' (la constante se queda multiplicando)'}.`, r`h'(x) = ${fmt.coef(c * n, String.raw`\left[f(x)\right]^{${n - 1}}`)}\cdot f'(x)`),
        step(r`Lee la fila $x = ${row.x}$ de la tabla y sustituye.`, r`h'(${row.x}) = ${c * n}\cdot ${fmt.paren(row.fv)}^{${n - 1}}\cdot ${fmt.paren(row.fd)}`, {
          prompt: r`¿Cuánto vale $\left[f(${row.x})\right]^{${n - 1}}$?`,
          answer: ans.num(row.fv ** (n - 1)),
        }),
        step(r`Calcula.`, r`h'(${row.x}) = ${c * n}\cdot ${row.fv ** (n - 1)}\cdot ${fmt.paren(row.fd)} = ${value}`),
      ],
    };
  }
  // Nivel 3: raíz cuadrada o potencia negativa de f.
  const kind = rng.pick(['raiz', 'inversa'] as const);
  const a = rng.int(0, 3);
  const s = rng.int(1, 4);
  const fa = kind === 'raiz' ? s * s : rng.pick([1, 2, -1, -2, 4]);
  const w = rng.intNZ(-6, 6);
  const rowOther = { x: a + 1, fv: kind === 'raiz' ? rng.int(1, 9) : rng.intNZ(-4, 5), fd: nonZero() };
  const rows = [{ x: a, fv: fa, fd: w }, rowOther].sort((p, q) => p.x - q.x);
  const k = rng.pick([2, 3]);
  const value = kind === 'raiz' ? Frac.of(w, 2 * s) : Frac.of(-k * w, fa ** (k + 1));
  const hTex = kind === 'raiz' ? String.raw`\sqrt{f(x)}` : String.raw`\frac{1}{\left[f(x)\right]^{${k}}}`;
  return {
    variant: 'en-un-punto',
    statement: r`La tabla da valores de $f$ y de su derivada. Si $h(x) = ${hTex}$, calcula $h'(${a})$. Escribe tu respuesta como entero o como fracción simplificada.`,
    figure: table({
      headers: [r`$x$`, r`$f(x)$`, r`$f'(x)$`],
      rows: rows.map((q) => [`$${q.x}$`, `$${q.fv}$`, `$${q.fd}$`]),
      alt: 'Tabla con los valores de la función f y de su derivada en dos valores de equis.',
    }),
    answer: ans.frac(value),
    oracle: { kind: 'value', expr: kind === 'raiz' ? `(${w})/(2*sqrt(${fa}))` : `-${k}*(${w})*(${fa})^(-${k + 1})` },
    seconds: 110,
    hints: [
      kind === 'raiz'
        ? r`Escribe $\sqrt{f(x)} = \left[f(x)\right]^{1/2}$ y aplica la regla de la cadena: el exponente nuevo es $-\frac{1}{2}$.`
        : r`Escribe $\dfrac{1}{\left[f(x)\right]^{${k}}} = \left[f(x)\right]^{-${k}}$ y aplica la regla de la cadena: el exponente nuevo es $-${k + 1}$.`,
    ],
    solution: [
      step(
        kind === 'raiz' ? r`Escribe la raíz como potencia y reconoce las capas: exterior $u^{1/2}$, interior $f(x)$.` : r`Escribe la fracción como potencia negativa y reconoce las capas: exterior $u^{-${k}}$, interior $f(x)$.`,
        kind === 'raiz' ? r`h(x) = \left[f(x)\right]^{1/2}` : r`h(x) = \left[f(x)\right]^{-${k}}`,
      ),
      step(
        r`Aplica la regla de la cadena.`,
        kind === 'raiz' ? r`h'(x) = \frac{1}{2}\left[f(x)\right]^{-1/2}\cdot f'(x) = \frac{f'(x)}{2\sqrt{f(x)}}` : r`h'(x) = -${k}\left[f(x)\right]^{-${k + 1}}\cdot f'(x) = -\frac{${k}\,f'(x)}{\left[f(x)\right]^{${k + 1}}}`,
        { prompt: r`¿Cuánto vale $f(${a})$ según la tabla?`, answer: ans.num(fa) },
      ),
      step(
        r`Sustituye los valores de la fila $x = ${a}$ y calcula.`,
        kind === 'raiz' ? r`h'(${a}) = \frac{${w}}{2\sqrt{${fa}}} = \frac{${w}}{${2 * s}}${Frac.of(w, 2 * s).d === 2 * s ? '' : String.raw` = ${fmt.num(value)}`}` : r`h'(${a}) = -\frac{${k}\cdot ${fmt.paren(w)}}{${fmt.paren(fa)}^{${k + 1}}} = ${fmt.num(value)}`,
      ),
    ],
  };
}

function enUnPunto(rng: Rng, level: Level): Problem {
  const useValues = rng.bool(0.4);
  if (!useValues) {
    const p = enPuntoFuncion(rng, level);
    if (p) return p;
  }
  return enPuntoValores(rng, level);
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'reglas-derivacion/cadena-potencias',

  lesson: {
    intro: r`Una potencia de una función, como $\left(3x+1\right)^{4}$, no se deriva como $x^{n}$: hay una función **dentro** del paréntesis. La **regla de la cadena para potencias** dice que $\dfrac{d}{dx}\left[g(x)\right]^{n} = n\left[g(x)\right]^{n-1}\cdot g'(x)$: derivas la potencia por fuera, dejas lo de adentro igual y multiplicas por la derivada de lo de adentro. Sirve también para raíces y fracciones, que son potencias con exponente fraccionario o negativo.`,

    visual: {
      text: r`La parábola \azul{azul} es $f(x) = (2x-1)^{2}$. En el punto $(1, 1)$ su pendiente es $f'(1) = 2(2x-1)\cdot 2 = 4$: la recta \verde{verde}, $y = 4x - 3$, es la tangente y se pega a la curva. La recta \rojo{roja}, $y = 2x - 1$, tiene pendiente $2$: es lo que sale si derivas solo la potencia, $2(2x-1)$, y **olvidas** multiplicar por la derivada de lo de adentro, que vale $2$. Queda demasiado plana.

La tabla muestra las capas de $(3x+1)^{4}$: la capa \naranja{exterior} es $u^{4}$, la capa \morado{interior} es $3x+1$, y la derivada es el producto de las derivadas de las dos capas.`,
      figures: [
        {
          figure: graph({
            x: [-0.5, 2],
            y: [-1, 5],
            fns: [
              { expr: '(2x - 1)^2', color: 'azul' },
              { expr: '4x - 3', color: 'verde' },
              { expr: '2x - 1', color: 'rojo', dashed: true },
            ],
            points: [{ x: 1, y: 1, color: 'azul' }],
            alt: 'Una parábola azul con su recta tangente verde de pendiente cuatro en el punto de coordenadas uno, uno, y una recta roja punteada por el mismo punto con pendiente dos, que es demasiado plana.',
          }),
          caption: r`Tangente correcta (\verde{pendiente $4$}) frente al error de omitir la derivada interior (\rojo{pendiente $2$}).`,
        },
        {
          figure: table({
            headers: [r`Capa`, r`Función`, r`Su derivada`],
            rows: [
              [r`\naranja{Exterior}`, r`\naranja{$u^{4}$}`, r`\naranja{$4u^{3}$}`],
              [r`\morado{Interior}`, r`\morado{$u = 3x+1$}`, r`\morado{$3$}`],
              [r`Cadena`, r`$\left(3x+1\right)^{4}$`, r`$\naranja{4\left(3x+1\right)^{3}}\cdot\morado{3} = 12\left(3x+1\right)^{3}$`],
            ],
            alt: 'Tabla con las capas de la función tres equis más uno, elevada a la cuarta: la exterior es u a la cuarta, con derivada cuatro u al cubo; la interior es tres equis más uno, con derivada tres; la derivada total es doce veces tres equis más uno al cubo.',
          }),
          caption: r`La derivada de la función completa es el producto de la derivada de la capa exterior (evaluada en la interior) por la derivada de la interior.`,
        },
      ],
    },

    auditory: {
      script:
        'Piensa en una cebolla: tiene capas. Una potencia de una función también. La capa de afuera es la potencia. La capa de adentro es la función que está dentro del paréntesis. ' +
        'Para derivarla trabajas de afuera hacia adentro. Primero derivas la capa de afuera como si lo de adentro fuera una sola letra: el exponente baja multiplicando y el exponente nuevo es uno menos. Lo de adentro lo dejas intacto. ' +
        'Y después, multiplicas por la derivada de lo de adentro. ' +
        'Ejemplo: tres equis más uno, todo a la cuarta. Baja el cuatro, queda tres equis más uno al cubo, y multiplicas por la derivada de tres equis más uno, que es tres. El resultado es doce por tres equis más uno al cubo. ' +
        'Las raíces y las fracciones también valen: una raíz cuadrada es una potencia de un medio, y uno entre algo es esa cosa elevada a menos uno. ' +
        'El error más común es olvidar el último paso: la derivada de lo de adentro.',
      mnemonic: 'Derivo la capa de afuera, dejo la de adentro igual y multiplico por la derivada de adentro.',
      selfTalk: 'Con tus propias palabras: ¿cuáles son la capa exterior y la capa interior de tres equis más uno elevado a la cuarta, y por qué hay que multiplicar por la derivada de la interior?',
    },

    reading: {
      text: r`**Regla de la cadena para potencias.** Si $g$ es derivable y $n$ es un número real, entonces, en los puntos donde $\left[g(x)\right]^{n}$ está definida y es derivable,

$$\frac{d}{dx}\left[g(x)\right]^{n} = n\left[g(x)\right]^{n-1}\cdot g'(x).$$

En notación de Leibniz: si $y = u^{n}$ con $u = g(x)$, entonces $\dfrac{dy}{dx} = \dfrac{dy}{du}\cdot\dfrac{du}{dx} = n\,u^{n-1}\cdot g'(x)$.

**Procedimiento.**

1. Reescribe raíces y fracciones como potencias: $\sqrt[m]{u} = u^{1/m}$, $\dfrac{1}{u^{k}} = u^{-k}$.
2. Identifica la función **interior** $g(x)$ (lo que está dentro de la potencia) y la **exterior** $u^{n}$.
3. Calcula $g'(x)$.
4. Escribe $n\,[g(x)]^{n-1}\cdot g'(x)$ y simplifica las constantes.

**Notas.**

- Si hay una constante multiplicando, se queda: $\left(c\,[g]^{n}\right)' = c\,n\,[g]^{n-1}g'$.
- Para $g(x) = x$ se recupera la regla de la potencia, porque $g' = 1$.
- Con exponente fraccionario o negativo, la derivada solo existe donde $g(x)$ está en el dominio de la potencia: por ejemplo, $\sqrt{g(x)}$ exige $g(x) > 0$ para derivarla.
- Casos útiles: $\dfrac{d}{dx}\sqrt{g(x)} = \dfrac{g'(x)}{2\sqrt{g(x)}}$ y $\dfrac{d}{dx}\dfrac{1}{g(x)} = -\dfrac{g'(x)}{\left[g(x)\right]^{2}}$.`,
      terms: [
        { term: 'Regla de la cadena', def: r`Regla para derivar una función compuesta: $\left(f\circ g\right)'(x) = f'\!\left(g(x)\right)\cdot g'(x)$.` },
        { term: 'Función interior', def: r`La que está «adentro» de la potencia, $g(x)$; su derivada multiplica al resultado.` },
        { term: 'Función exterior', def: r`La potencia $u^{n}$ que se aplica a la interior; se deriva dejando $u = g(x)$ sin tocar.` },
      ],
    },

    kinesthetic: {
      activity: r`En la gráfica, la curva \azul{azul} es $f(x) = (ax - 1)^{2}$. El deslizador $h$ coloca el punto y su tangente \verde{verde}; la recta \rojo{roja} es la que sale al **olvidar** la derivada de lo de adentro. **Predice** antes de mover: con $a = 1$, ¿coincidirán la verde y la roja? Pon $a = 1$ y compruébalo en las lecturas. Después sube $a$ a $2$ con el mismo $h$ y calcula el cociente entre la pendiente correcta y la errónea. ¿Qué número obtienes y de dónde sale? Repite con otro valor de $a$.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 0.5, max: 2, step: 0.5, value: 2 },
          { name: 'h', label: 'h', min: 0, max: 2, step: 0.5, value: 1 },
        ],
        graph: graph({
          x: [-1, 3],
          y: [-2, 10],
          fns: [
            { expr: '(a*x - 1)^2', color: 'azul' },
            { expr: '2*a*(a*h - 1)*(x - h) + (a*h - 1)^2', color: 'verde' },
            { expr: '2*(a*h - 1)*(x - h) + (a*h - 1)^2', color: 'rojo', dashed: true },
          ],
          points: [{ x: 'h', y: '(a*h - 1)^2', color: 'azul' }],
          alt: 'Una parábola azul, su recta tangente verde en el punto de abscisa h y una recta roja punteada por el mismo punto con la pendiente que resulta de olvidar la derivada de la función interior.',
        }),
        readouts: [
          { label: r`Pendiente correcta: $2a(ah-1)$`, expr: '2*a*(a*h - 1)', decimals: 2 },
          { label: r`Pendiente sin la derivada interior: $2(ah-1)$`, expr: '2*(a*h - 1)', decimals: 2 },
        ],
        prompt: r`Mueve $a$ y $h$. La pendiente correcta siempre es la errónea multiplicada por $a$, la derivada de lo de adentro ($ax - 1$).`,
      },
    },

    formulas: [
      r`\frac{d}{dx}\left[g(x)\right]^{n} = n\left[g(x)\right]^{n-1}\cdot g'(x)`,
      r`\frac{d}{dx}\sqrt{g(x)} = \frac{g'(x)}{2\sqrt{g(x)}}`,
      r`\frac{d}{dx}\,\frac{1}{g(x)} = -\frac{g'(x)}{\left[g(x)\right]^{2}}`,
    ],

    mistakes: [
      {
        wrong: r`$\left[\left(3x+1\right)^{4}\right]' = 4\left(3x+1\right)^{3}$`,
        right: r`$\left[\left(3x+1\right)^{4}\right]' = 4\left(3x+1\right)^{3}\cdot 3 = 12\left(3x+1\right)^{3}$`,
        why: r`Falta multiplicar por la derivada de lo de adentro, $\left(3x+1\right)' = 3$. Después de derivar la potencia, pregúntate siempre: ¿qué hay dentro y cuánto vale su derivada?`,
      },
      {
        wrong: r`$\left[\left(x^{2}+1\right)^{3}\right]' = 3\left(2x\right)^{2}$`,
        right: r`$\left[\left(x^{2}+1\right)^{3}\right]' = 3\left(x^{2}+1\right)^{2}\cdot 2x = 6x\left(x^{2}+1\right)^{2}$`,
        why: r`Lo de adentro se deja **intacto** al derivar la potencia: $x^{2}+1$ se queda igual y su derivada, $2x$, aparece como un factor aparte.`,
      },
      {
        wrong: r`$\left[\sqrt{5x+1}\right]' = \dfrac{5}{2}\left(5x+1\right)^{1/2}$`,
        right: r`$\left[\sqrt{5x+1}\right]' = \dfrac{1}{2}\left(5x+1\right)^{-1/2}\cdot 5 = \dfrac{5}{2\sqrt{5x+1}}$`,
        why: r`El exponente nuevo es $n - 1 = \frac{1}{2} - 1 = -\frac{1}{2}$, no $\frac{1}{2}$: la raíz queda en el denominador. Escribe siempre el exponente $n-1$ antes de simplificar.`,
      },
    ],

    realWorld: r`Cuando una cantidad depende de otra que a su vez cambia con el tiempo, la regla de la cadena conecta sus rapideces: el área de una mancha circular es $A = \pi r^{2}$, y si el radio crece, $\dfrac{dA}{dt} = 2\pi r\,\dfrac{dr}{dt}$.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'base-polinomio':
        return derivar(rng, level, 'polinomio', v);
      case 'radical-fraccion':
        return derivar(rng, level, 'radical', v);
      case 'en-un-punto':
        return enUnPunto(rng, level);
      default:
        return derivar(rng, level, 'lineal', 'base-lineal');
    }
  },
});
