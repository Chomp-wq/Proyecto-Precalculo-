/**
 * Regla de la cadena general: composiciones con exponenciales y trigonométricas,
 * potencias de trigonométricas y cadenas anidadas (varias capas).
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, Poly } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import {
  LAYER_VARS, derivOf, fnEx, fnTex, joinDv, layerDTex, layerTex, rawProductTex, renderChain, type Chain, type Layer, type TrigName,
} from './_reglas-derivacion';

const VARIANTS = ['exponencial', 'trigonometrica', 'potencia-trigonometrica', 'anidada'] as const;
type Variant = (typeof VARIANTS)[number];

const f = (n: number, d = 1): Frac => Frac.of(n, d);
const EXP: Layer = { kind: 'exp' };
const trig = (t: TrigName): Layer => ({ kind: 'trig', t });
const pow = (n: number): Layer => ({ kind: 'pow', n });
const SQRT: Layer = { kind: 'sqrt' };
const shift = (k: number): Layer => ({ kind: 'shift', k });

const POLES: TrigName[] = ['tan', 'cot', 'sec', 'csc'];

/* -------------------------------------------------------------------------- */
/*  Ventana de muestreo                                                        */
/* -------------------------------------------------------------------------- */

/**
 * Ventana de x donde todas las cadenas están lejos de polos y de raíces de números negativos.
 * Se limita a |x| ≤ 2.5: con argumentos enormes (p. ej. sen(x³) en x = 10) las derivadas numéricas dejan de ser fiables.
 */
function sampleWindow(chs: Chain[]): { ok: boolean; domain?: Record<string, [number, number]> } {
  const preds: ((x: number) => boolean)[] = [];
  for (const ch of chs) {
    const last = ch.layers[ch.layers.length - 1];
    if (last.kind === 'trig' && POLES.includes(last.t)) preds.push((x) => ch.g.evalNum(x) > 0.3 && ch.g.evalNum(x) < 1.2);
    if (last.kind === 'sqrt') preds.push((x) => ch.g.evalNum(x) > 0.05);
  }
  if (!preds.length) return { ok: true, domain: { x: [-2, 2] } };
  let best: [number, number] | null = null;
  let start: number | null = null;
  for (let x = -2.5; x <= 2.5001; x += 0.01) {
    const ok = preds.every((p) => p(x));
    if (ok && start === null) start = x;
    if ((!ok || x > 2.49) && start !== null) {
      const end = ok ? x : x - 0.01;
      if (end - start >= 0.2 && (best === null || end - start > best[1] - best[0])) best = [start, end];
      start = null;
    }
  }
  if (!best) return { ok: false };
  const pad = (best[1] - best[0]) * 0.08;
  return { ok: true, domain: { x: [best[0] + pad, best[1] - pad] } };
}

/* -------------------------------------------------------------------------- */
/*  Generación de cadenas                                                      */
/* -------------------------------------------------------------------------- */

const a2to5 = (rng: Rng): number => rng.pick([2, 3, 4, 5]);

function gLinear(rng: Rng, withB: boolean): Poly {
  const a = rng.pick([2, 3, 4, 5, -1, -2, -3]);
  return withB ? Poly.of(a, rng.intNZ(-5, 5)) : Poly.of(a, 0);
}

function gExp(rng: Rng, level: Level): Poly {
  if (level === 1) return rng.pick([Poly.of(a2to5(rng), 0), Poly.of(-1, 0), Poly.of(1, 0, 0), Poly.of(-rng.int(2, 4), 0), Poly.of(1, 0, 0)]);
  const k = rng.int(0, 5);
  if (k === 0) return gLinear(rng, true);
  if (k === 1) return Poly.of(rng.pick([2, 3, -1, -2]), 0, 0);
  if (k === 2) return Poly.of(1, rng.intNZ(-4, 4), 0);
  if (k === 3) return Poly.of(rng.pick([1, 2, -1]), 0, rng.intNZ(-4, 4));
  if (k === 4) return Poly.of(rng.pick([1, -1]), 0, 0, 0);
  return Poly.of(rng.pick([f(1, 2), f(-1, 2), f(1, 3), f(-1, 3), f(2, 3)]), 0);
}

function gTrig(rng: Rng, level: Level): Poly {
  if (level === 1) return rng.pick([Poly.of(a2to5(rng), 0), Poly.of(a2to5(rng), 0), Poly.of(1, 0, 0)]);
  const k = rng.int(0, 4);
  if (k === 0) return Poly.of(a2to5(rng), 0);
  if (k === 1) return gLinear(rng, true);
  if (k === 2) return Poly.of(rng.pick([1, 2, 3, -1]), 0, 0);
  if (k === 3) return Poly.of(1, 0, 0, 0);
  return Poly.of(rng.pick([2, 3]), rng.intNZ(-3, 3), 0);
}

const TRIG_L1: TrigName[] = ['sin', 'cos'];
const TRIG_ALL: TrigName[] = ['sin', 'cos', 'tan', 'cot', 'sec', 'csc'];

const cCoef = (rng: Rng, p1 = 0.5): Frac => (rng.bool(p1) ? f(rng.pick([2, 3, 4, 5, -1, -2, -3, -4])) : f(1));

function tidy(chs: Chain[]): boolean {
  return chs.every((ch) => {
    const g = ch.g;
    return g.coefs().every((c) => c.d <= 3 && Math.abs(c.n) <= 12) && Math.abs(ch.c.n) <= 12;
  });
}

function exponencial(rng: Rng, level: Level): Chain[] {
  for (let i = 0; i < 100; i++) {
    let chs: Chain[];
    if (level === 1) chs = [{ c: f(1), layers: [EXP], g: gExp(rng, 1) }];
    else if (level === 2) chs = [{ c: cCoef(rng, 0.45), layers: [EXP], g: gExp(rng, 2) }];
    else {
      const g1 = gExp(rng, 2);
      let g2 = gExp(rng, 2);
      if (g1.equals(g2)) g2 = g2.add(Poly.constant(1));
      chs = [
        { c: cCoef(rng, 0.7), layers: [EXP], g: g1 },
        { c: f(rng.pick([2, 3, 4, 5, -1, -2, -3]) * (rng.bool() ? 1 : -1)), layers: [EXP], g: g2 },
      ];
    }
    if (tidy(chs)) return chs;
  }
  return [{ c: f(1), layers: [EXP], g: Poly.of(2, 0) }];
}

function trigonometrica(rng: Rng, level: Level): Chain[] {
  for (let i = 0; i < 200; i++) {
    let chs: Chain[];
    if (level === 1) chs = [{ c: f(1), layers: [trig(rng.pick(TRIG_L1))], g: gTrig(rng, 1) }];
    else if (level === 2) chs = [{ c: cCoef(rng, 0.45), layers: [trig(rng.pick(TRIG_ALL))], g: gTrig(rng, 2) }];
    else {
      const [t1, t2] = rng.pickN(TRIG_ALL, 2);
      const g1 = gTrig(rng, 2);
      let g2 = gTrig(rng, 2);
      if (g1.equals(g2)) g2 = g2.add(Poly.constant(1));
      chs = [
        { c: cCoef(rng, 0.7), layers: [trig(t1)], g: g1 },
        { c: f(rng.pick([2, 3, 4, -1, -2, -3, 5, -5])), layers: [trig(t2)], g: g2 },
      ];
    }
    if (tidy(chs) && sampleWindow(chs).ok) return chs;
  }
  return [{ c: f(1), layers: [trig('sin')], g: Poly.of(2, 0) }];
}

function potenciaTrig(rng: Rng, level: Level): Chain[] {
  for (let i = 0; i < 200; i++) {
    let ch: Chain;
    if (level === 1) {
      ch = { c: f(1), layers: [pow(rng.int(2, 3)), trig(rng.pick<TrigName>(['sin', 'cos', 'tan']))], g: Poly.of(1, 0) };
    } else if (level === 2) {
      const k = rng.int(0, 2);
      if (k === 0) ch = { c: cCoef(rng, 0.35), layers: [pow(rng.int(2, 4)), trig(rng.pick<TrigName>(['sin', 'cos', 'tan', 'sec']))], g: Poly.of(a2to5(rng), 0) };
      else if (k === 1) ch = { c: f(1), layers: [pow(rng.int(2, 4)), shift(rng.pick([1, 2, 3])), trig(rng.pick<TrigName>(['sin', 'cos']))], g: Poly.of(1, 0) };
      else ch = { c: cCoef(rng, 0.3), layers: [pow(rng.int(2, 3)), trig(rng.pick<TrigName>(['sin', 'cos']))], g: Poly.of(a2to5(rng), rng.intNZ(-3, 3)) };
    } else {
      const k = rng.int(0, 3);
      if (k === 0) ch = { c: cCoef(rng, 0.4), layers: [pow(rng.int(2, 3)), trig(rng.pick<TrigName>(['sin', 'cos']))], g: Poly.of(rng.pick([1, 2, -1]), 0, 0) };
      else if (k === 1) ch = { c: f(1), layers: [SQRT, shift(rng.pick([2, 3])), trig(rng.pick<TrigName>(['sin', 'cos']))], g: Poly.of(a2to5(rng), 0) };
      else if (k === 2) ch = { c: f(1), layers: [pow(rng.int(3, 4)), shift(rng.pick([2, 3, -1])), trig(rng.pick<TrigName>(['sin', 'cos']))], g: Poly.of(a2to5(rng), 0) };
      else ch = { c: cCoef(rng, 0.4), layers: [pow(rng.int(2, 3)), trig(rng.pick<TrigName>(['tan', 'sec']))], g: Poly.of(a2to5(rng), rng.intNZ(-2, 2)) };
    }
    // (1 + trig)^n con shift negativo: no hay problema de dominio para potencias enteras
    if (tidy([ch]) && sampleWindow([ch]).ok) return [ch];
  }
  return [{ c: f(1), layers: [pow(2), trig('sin')], g: Poly.of(1, 0) }];
}

function anidada(rng: Rng, level: Level): Chain[] {
  const sc = (): TrigName => rng.pick<TrigName>(['sin', 'cos']);
  for (let i = 0; i < 200; i++) {
    let ch: Chain;
    if (level === 1) {
      const k = rng.int(0, 2);
      ch =
        k === 0
          ? { c: f(1), layers: [EXP, trig(sc())], g: Poly.of(1, 0) }
          : k === 1
            ? { c: f(1), layers: [trig(sc()), EXP], g: Poly.of(1, 0) }
            : { c: f(1), layers: [trig('sin'), trig('cos')], g: Poly.of(1, 0) };
    } else if (level === 2) {
      const k = rng.int(0, 4);
      if (k === 0) ch = { c: cCoef(rng, 0.3), layers: [EXP, trig(sc())], g: Poly.of(a2to5(rng), 0) };
      else if (k === 1) ch = { c: cCoef(rng, 0.3), layers: [trig(sc()), EXP], g: Poly.of(rng.pick([2, 3, -1, -2]), 0) };
      else if (k === 2) ch = { c: f(1), layers: [EXP, SQRT], g: Poly.of(1, 0) };
      else if (k === 3) ch = { c: f(1), layers: [trig(sc()), trig(sc())], g: Poly.of(a2to5(rng), 0) };
      else ch = { c: f(1), layers: [EXP, trig('tan')], g: Poly.of(a2to5(rng), 0) };
    } else {
      const k = rng.int(0, 4);
      if (k === 0) ch = { c: cCoef(rng, 0.3), layers: [EXP, pow(2), trig(sc())], g: Poly.of(1, 0) };
      else if (k === 1) ch = { c: f(1), layers: [pow(rng.int(2, 3)), trig(sc()), EXP], g: Poly.of(rng.pick([1, 2, -1]), 0) };
      else if (k === 2) ch = { c: cCoef(rng, 0.3), layers: [SQRT, shift(rng.pick([1, 2, 3])), EXP], g: Poly.of(rng.pick([1, 2, 3, -1, -2]), 0) };
      else if (k === 3) ch = { c: cCoef(rng, 0.3), layers: [trig(sc()), trig(sc())], g: Poly.of(rng.pick([2, 3]), rng.intNZ(-3, 3)) };
      else ch = { c: f(1), layers: [trig(sc()), EXP], g: Poly.of(rng.pick([1, -1]), 0, 0) };
    }
    // sqrt(1 + e^x): 1 + e^x > 0 siempre; la cadena trig/trig/exp siempre está definida
    if (tidy([ch]) && sampleWindow([ch]).ok) return [ch];
  }
  return [{ c: f(1), layers: [EXP, trig('sin')], g: Poly.of(1, 0) }];
}

/* -------------------------------------------------------------------------- */
/*  Solución                                                                   */
/* -------------------------------------------------------------------------- */

const LAYER_NAME: Record<string, string> = {
  exp: 'exponencial',
  sqrt: 'raíz cuadrada',
  pow: 'potencia',
  shift: 'suma con una constante',
};

function layerNameText(l: Layer): string {
  return l.kind === 'trig' ? 'trigonométrica' : LAYER_NAME[l.kind];
}

/** Pasos para una sola cadena c·L0(L1(…g(x))). */
function chainSteps(ch: Chain, nm: { fn: string; d: string }, label = ''): SolutionStep[] {
  const L = ch.layers.length;
  const vars = LAYER_VARS;
  const rows: [string, string][] = [];
  rows.push([nm.fn, `${fmt.coef(ch.c, layerTex(ch.layers[0], vars[0]))}`]);
  for (let i = 1; i < L; i++) rows.push([vars[i - 1], layerTex(ch.layers[i], vars[i])]);
  rows.push([vars[L - 1], `g(x) = ${ch.g.toLatex('x')}`]);
  const aligned = String.raw`\begin{aligned} ${rows.map(([l, rr]) => `${l} &= ${rr}`).join(String.raw` \\ `)} \end{aligned}`;
  const outerT = layerTex(ch.layers[0], vars[0]);
  const capas =
    L === 1
      ? r`${label}Reconoce las dos capas: la **exterior** es $${outerT}$ y la **interior** es $u = g(x) = ${ch.g.toLatex('x')}$.`
      : r`${label}Reconoce las capas de afuera hacia adentro: cada una es una función de la siguiente. La **exterior** es $${outerT}$, la **interior** es $g(x) = ${ch.g.toLatex('x')}$ y entre ellas ${L - 1 === 1 ? 'hay una capa intermedia' : `hay ${L - 1} capas intermedias`}.`;
  const derivRows: [string, string][] = [];
  for (let i = 0; i < L; i++) {
    const top = i === 0 ? nm.fn.startsWith('f') ? 'f' : 'y' : vars[i - 1];
    const dRaw = layerDTex(ch.layers[i], vars[i]);
    derivRows.push([String.raw`\frac{d${top}}{d${vars[i]}}`, i === 0 && !ch.c.equals(1) ? fmt.coef(ch.c, dRaw.startsWith('-') ? String.raw`\left(${dRaw}\right)` : dRaw) : dRaw]);
  }
  derivRows.push([String.raw`\frac{d${vars[L - 1]}}{dx}`, ch.g.deriv().toLatex('x')]);
  const dAligned = String.raw`\begin{aligned} ${derivRows.map(([l, rr]) => `${l} &= ${rr}`).join(String.raw` \\ `)} \end{aligned}`;
  const chainProduct = derivRows.map(([l]) => l).join(String.raw` \cdot `);
  const d = derivOf(ch);
  return [
    step(capas, aligned),
    step(r`Deriva cada capa respecto a su propia variable; el resultado se deja en términos de esa variable.`, dAligned, {
      prompt: r`¿Cuánto vale la derivada de la capa interior, $\dfrac{d${vars[L - 1]}}{dx}$?`,
      answer: ans.expr(ch.g.deriv().toExpr('x')),
    }),
    step(
      r`Multiplica las derivadas (regla de la cadena) y vuelve a escribir cada variable en términos de $x$.`,
      r`${nm.d} = ${chainProduct} = ${rawProductTex(ch)}`,
    ),
    step(r`Ordena los factores: primero el número y el polinomio, y después las funciones.`, r`${nm.d} = ${d.neg ? '-' : ''}${d.tex}`),
  ];
}

function sumTexOf(chs: Chain[]): string {
  return chs
    .map((ch, i) => {
      const t = fmt.coef(ch.c.abs(), renderChain(ch).outs[0].tex);
      return i === 0 ? (ch.c.sign() < 0 ? `-${t}` : t) : `${ch.c.sign() < 0 ? '-' : '+'} ${t}`;
    })
    .join(' ');
}

/** Pistas según las capas presentes. */
function hintFor(chs: Chain[]): string {
  const kinds = new Set<string>();
  for (const ch of chs) for (const l of ch.layers) kinds.add(l.kind === 'trig' ? l.t : l.kind);
  const rules: string[] = [];
  if (kinds.has('exp')) rules.push(r`$\left(e^{u}\right)' = e^{u}\,u'$`);
  if (kinds.has('sin')) rules.push(r`$\left(\sen u\right)' = \cos u\cdot u'$`);
  if (kinds.has('cos')) rules.push(r`$\left(\cos u\right)' = -\sen u\cdot u'$`);
  if (kinds.has('tan')) rules.push(r`$\left(\tan u\right)' = \sec^{2}u\cdot u'$`);
  if (kinds.has('cot')) rules.push(r`$\left(\cot u\right)' = -\csc^{2}u\cdot u'$`);
  if (kinds.has('sec')) rules.push(r`$\left(\sec u\right)' = \sec u\tan u\cdot u'$`);
  if (kinds.has('csc')) rules.push(r`$\left(\csc u\right)' = -\csc u\cot u\cdot u'$`);
  if (kinds.has('pow')) rules.push(r`$\left(u^{n}\right)' = n\,u^{n-1}\cdot u'$`);
  if (kinds.has('sqrt')) rules.push(r`$\left(\sqrt{u}\right)' = \dfrac{u'}{2\sqrt{u}}$`);
  return rules.length ? r`Recuerda, con $u$ la función de adentro: ${rules.join(', ')}.` : r`Deriva cada capa y multiplica por la derivada de la siguiente.`;
}

function build(rng: Rng, level: Level, chs: Chain[], variant: string): Problem {
  const useY = rng.bool(0.3);
  const nm = useY ? { fn: 'y', d: "y'" } : { fn: 'f(x)', d: "f'(x)" };
  const fx = sumTexOf(chs);
  const fxEx = chs.map((ch) => fnEx(ch)).join(' + ');
  const dvs = chs.map((ch) => derivOf(ch));
  const win = sampleWindow(chs);
  const statement = useY
    ? rng.bool()
      ? r`Si $y = ${fx}$, halla $\dfrac{dy}{dx}$.`
      : r`Deriva $y = ${fx}$ respecto a $x$.`
    : rng.bool()
      ? r`Deriva $f(x) = ${fx}$.`
      : r`Halla $f'(x)$ si $f(x) = ${fx}$.`;
  let solution: SolutionStep[];
  if (chs.length === 1) solution = chainSteps(chs[0], nm);
  else {
    solution = [step(r`La derivada de una suma es la suma de las derivadas: se deriva cada término con la regla de la cadena.`)];
    chs.forEach((ch, i) => {
      const sub = chainSteps(ch, nm);
      const d = dvs[i];
      const outer = renderChain(ch).outs[0].tex;
      solution.push(
        step(
          r`**Término ${i + 1}**, $${fmt.coef(ch.c, outer)}$: la capa exterior es ${layerNameText(ch.layers[0])} y la interior es $g(x) = ${ch.g.toLatex('x')}$, con $g'(x) = ${ch.g.deriv().toLatex('x')}$. Multiplica la derivada de la exterior (con la interior intacta) por la de la interior.`,
          r`\left(${fmt.coef(ch.c, outer)}\right)' = ${rawProductTex(ch)} = ${d.neg ? '-' : ''}${d.tex}`,
          i === 0 ? { prompt: r`¿Cuál es la derivada del primer término?`, answer: ans.expr(`${d.neg ? '-' : ''}${d.ex}`, { domain: win.domain }) } : undefined,
        ),
      );
      void sub;
    });
    solution.push(step(r`Suma las derivadas de los términos.`, r`${nm.d} = ${joinDv(dvs, 'tex')}`));
  }
  return {
    variant,
    statement,
    answer: ans.expr(joinDv(dvs, 'ex'), { domain: win.domain }),
    oracle: { kind: 'derivative', f: fxEx },
    seconds: level === 1 ? 75 : level === 2 ? 110 : 160,
    hints: [
      r`Identifica las capas de afuera hacia adentro. Deriva la exterior dejando su interior intacta y multiplica por la derivada de la interior.`,
      hintFor(chs),
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'reglas-derivacion/cadena-general',

  lesson: {
    intro: r`Si una función está formada por otras, como $e^{3x}$, $\sen\left(x^{2}\right)$ o $e^{\sen 2x}$, se deriva con la **regla de la cadena**: $\left[F\left(g(x)\right)\right]' = F'\left(g(x)\right)\cdot g'(x)$. Derivas la capa exterior dejando la interior intacta y multiplicas por la derivada de la interior. Si hay más de dos capas, repites el proceso capa por capa de afuera hacia adentro.`,

    visual: {
      text: r`La curva \azul{azul} es $f(x) = \sen 2x$. Sube con pendiente $2$ en el origen, más empinada que $\sen x$, y completa su ciclo en la mitad de espacio. Su derivada es la curva \naranja{naranja}, $f'(x) = 2\cos 2x$: arranca en $2$, justo la pendiente de la azul en $x = 0$. La curva \rojo{roja} punteada es $\cos 2x$, lo que sale si **olvidas** multiplicar por la derivada de lo de adentro, $\left(2x\right)' = 2$: arranca en $1$ y se queda corta.

La tabla separa las tres capas de $e^{\sen 2x}$: la derivada total es el producto de las derivadas de cada capa, con cada una evaluada en lo que tiene adentro.`,
      figures: [
        {
          figure: graph({
            x: [-3.3, 3.3],
            y: [-2.6, 2.6],
            piTicks: true,
            fns: [
              { expr: 'sin(2x)', color: 'azul' },
              { expr: '2cos(2x)', color: 'naranja' },
              { expr: 'cos(2x)', color: 'rojo', dashed: true },
            ],
            points: [{ x: 0, y: 2, color: 'naranja' }],
            alt: 'La curva seno de dos equis en azul, su derivada dos coseno de dos equis en naranja, que empieza en dos, y la curva coseno de dos equis en rojo punteada, que empieza en uno y es demasiado pequeña.',
          }),
          caption: r`La derivada de \azul{$\sen 2x$} es \naranja{$2\cos 2x$}; la \rojo{roja} ($\cos 2x$) no multiplica por $2$.`,
        },
        {
          figure: table({
            headers: [r`Capa`, r`Función`, r`Su derivada`],
            rows: [
              [r`\naranja{Exterior}`, r`\naranja{$e^{u}$}`, r`\naranja{$e^{u}$}`],
              [r`\morado{Intermedia}`, r`\morado{$u = \sen v$}`, r`\morado{$\cos v$}`],
              [r`\verde{Interior}`, r`\verde{$v = 2x$}`, r`\verde{$2$}`],
              [r`Cadena`, r`$e^{\sen 2x}$`, r`$\naranja{e^{\sen 2x}}\cdot\morado{\cos 2x}\cdot\verde{2} = 2\cos(2x)\,e^{\sen 2x}$`],
            ],
            alt: 'Tabla con las tres capas de e elevada a seno de dos equis: la exterior es e a la u, la intermedia es seno de v y la interior es dos equis; la derivada total es el producto de las tres derivadas, que da dos coseno de dos equis por e a la seno de dos equis.',
          }),
          caption: r`Cada derivada se evalúa en lo que está adentro de su capa; después se multiplican.`,
        },
      ],
    },

    auditory: {
      script:
        'Cuando una función está hecha de otras funciones, la derivas por capas, como una cebolla. De afuera hacia adentro. ' +
        'Estas son las reglas básicas. La derivada de e elevado a algo es e elevado a ese mismo algo, multiplicado por la derivada de ese algo. ' +
        'La derivada del seno de algo es el coseno del mismo algo, multiplicado por la derivada de ese algo. ' +
        'La derivada del coseno de algo es menos el seno del mismo algo, otra vez por la derivada de lo de adentro. ' +
        'Por ejemplo: seno de dos equis. La capa de afuera es el seno, y su derivada es el coseno de dos equis. Lo de adentro es dos equis, y su derivada es dos. Multiplicas: dos por coseno de dos equis. ' +
        'Si hay tres capas, haces lo mismo: derivada de la primera, por derivada de la segunda, por derivada de la tercera. ' +
        'El error más común es olvidar el último factor, la derivada de lo de adentro.',
      mnemonic: 'De afuera hacia adentro: deriva cada capa, deja su interior igual y multiplica todo.',
      selfTalk: 'Explica en voz alta cuáles son las tres capas de e elevado al seno de dos equis y cuál es la derivada de cada una.',
    },

    reading: {
      text: r`**Regla de la cadena.** Si $g$ es derivable en $x$ y $F$ es derivable en $g(x)$, entonces $F\circ g$ es derivable en $x$ y

$$\frac{d}{dx}\,F\!\left(g(x)\right) = F'\!\left(g(x)\right)\cdot g'(x).$$

En notación de Leibniz, con $y = F(u)$ y $u = g(x)$: $\dfrac{dy}{dx} = \dfrac{dy}{du}\cdot\dfrac{du}{dx}$. Con tres capas, $y = F(u)$, $u = G(v)$, $v = h(x)$: $\dfrac{dy}{dx} = \dfrac{dy}{du}\cdot\dfrac{du}{dv}\cdot\dfrac{dv}{dx}$.

**Reglas con $u = g(x)$ derivable.**

$$\left(e^{u}\right)' = e^{u}\,u', \quad \left(\sen u\right)' = \cos u\cdot u', \quad \left(\cos u\right)' = -\sen u\cdot u', \quad \left(\tan u\right)' = \sec^{2}u\cdot u'$$

$$\left(\cot u\right)' = -\csc^{2}u\cdot u', \quad \left(\sec u\right)' = \sec u\tan u\cdot u', \quad \left(\csc u\right)' = -\csc u\cot u\cdot u'$$

**Procedimiento.**

1. Identifica las capas de afuera hacia adentro.
2. Deriva cada capa respecto a su variable, dejando su argumento intacto.
3. Multiplica todas las derivadas y reescribe en términos de $x$.
4. Ordena: número, polinomio, y después las funciones.

**Notas.**

- $\sen^{2}x$ significa $\left(\sen x\right)^{2}$ (dos capas: potencia y seno); no es lo mismo que $\sen\left(x^{2}\right)$.
- Los ángulos van en radianes. En $\tan$, $\sec$, $\cot$ y $\csc$ la derivada solo existe donde la función está definida.`,
      terms: [
        { term: 'Capa', def: r`Cada función que se aplica sobre la anterior en una composición; en $e^{\sen 2x}$ hay tres: $e^{u}$, $\sen v$ y $2x$.` },
        { term: 'Cadena anidada', def: r`Composición de tres o más funciones; su derivada es el producto de las derivadas de todas las capas.` },
      ],
    },

    kinesthetic: {
      activity: r`En la gráfica, \azul{azul} es $f(x) = \sen(ax)$, \naranja{naranja} es la derivada correcta, $a\cos(ax)$, y \rojo{roja} punteada es $\cos(ax)$, la que sale al olvidar la derivada de lo de adentro. **Predice** antes de mover: si $a = 3$, ¿hasta qué altura sube la naranja? Comprueba con $a = 3$. Luego mueve $h$ y compara las dos lecturas de pendiente: ¿cuántas veces es mayor la correcta que la errónea? Con otro valor de $a$, repite y escribe la regla que descubras.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 1, max: 3, step: 0.5, value: 2 },
          { name: 'h', label: 'h', min: -3, max: 3, step: 0.5, value: 0.5 },
        ],
        graph: graph({
          x: [-3.2, 3.2],
          y: [-3.4, 3.4],
          fns: [
            { expr: 'sin(a*x)', color: 'azul' },
            { expr: 'a*cos(a*x)', color: 'naranja' },
            { expr: 'cos(a*x)', color: 'rojo', dashed: true },
          ],
          points: [
            { x: 'h', y: 'sin(a*h)', color: 'azul' },
            { x: 'h', y: 'a*cos(a*h)', color: 'naranja' },
          ],
          alt: 'La curva seno de a por equis en azul, su derivada correcta a coseno de a equis en naranja, y coseno de a equis en rojo punteada, con un punto azul sobre la primera y un punto naranja sobre la segunda en la misma posición horizontal.',
        }),
        readouts: [
          { label: r`Pendiente correcta, $a\cos(ah)$`, expr: 'a*cos(a*h)', decimals: 2 },
          { label: r`Sin la derivada de adentro, $\cos(ah)$`, expr: 'cos(a*h)', decimals: 2 },
        ],
        prompt: r`La pendiente correcta siempre es la errónea multiplicada por $a$, la derivada de $ax$. Cambia $a$ y comprueba que la altura máxima de la \naranja{naranja} es $a$.`,
      },
    },

    formulas: [
      r`\frac{d}{dx}\,F\!\left(g(x)\right) = F'\!\left(g(x)\right)\cdot g'(x)`,
      r`\left(e^{u}\right)' = e^{u}\,u'`,
      r`\left(\sen u\right)' = \cos u\cdot u', \qquad \left(\cos u\right)' = -\sen u\cdot u'`,
      r`\left(\tan u\right)' = \sec^{2}u\cdot u', \qquad \left(\sec u\right)' = \sec u\tan u\cdot u'`,
      r`\frac{dy}{dx} = \frac{dy}{du}\cdot\frac{du}{dv}\cdot\frac{dv}{dx}`,
    ],

    mistakes: [
      {
        wrong: r`$\left(\cos 3x\right)' = -\sen 3x$`,
        right: r`$\left(\cos 3x\right)' = -\sen(3x)\cdot 3 = -3\sen 3x$`,
        why: r`Falta multiplicar por la derivada de lo de adentro, $\left(3x\right)' = 3$. Después de derivar la capa exterior, pregúntate siempre qué hay dentro.`,
      },
      {
        wrong: r`$\left(e^{x^{2}}\right)' = x^{2}\,e^{x^{2}-1}$`,
        right: r`$\left(e^{x^{2}}\right)' = e^{x^{2}}\cdot 2x = 2x\,e^{x^{2}}$`,
        why: r`$e^{u}$ **no** es una potencia de $u$: la base es el número $e$. Su derivada deja el exponente igual y multiplica por $u'$.`,
      },
      {
        wrong: r`$\left(\sen^{2}x\right)' = 2\sen x$`,
        right: r`$\left(\sen^{2}x\right)' = 2\sen x\cdot\cos x$`,
        why: r`$\sen^{2}x$ tiene dos capas: la potencia y el seno. Falta multiplicar por la derivada de la capa de adentro, $\left(\sen x\right)' = \cos x$.`,
      },
    ],

    realWorld: r`Una onda de sonido o de corriente alterna, $\sen\left(\omega t\right)$, cambia con rapidez $\omega\cos\left(\omega t\right)$: la frecuencia $\omega$ sale por la regla de la cadena. El decaimiento de la carga de un capacitor, $e^{-kt}$, tiene rapidez $-k\,e^{-kt}$.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'trigonometrica':
        return build(rng, level, trigonometrica(rng, level), v);
      case 'potencia-trigonometrica':
        return build(rng, level, potenciaTrig(rng, level), v);
      case 'anidada':
        return build(rng, level, anidada(rng, level), v);
      default:
        return build(rng, level, exponencial(rng, level), 'exponencial');
    }
  },
});
