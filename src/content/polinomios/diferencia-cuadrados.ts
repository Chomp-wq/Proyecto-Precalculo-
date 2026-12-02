/**
 * Diferencia de cuadrados y trinomio cuadrado perfecto: reconocerlos y factorizarlos.
 */
import { defineTopic, r, ans, step, fmt, ex, graph, Poly, gcd, isPerfectSquare } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { bin, factExpr, factTex, lab, pickDistractors, pickVar, rect, type Cand, type Fact } from './_polinomios-b';

const VARIANTS = ['diferencia', 'trinomio-perfecto', 'reconocer', 'valor-faltante'] as const;
type Variant = (typeof VARIANTS)[number];

/** `(ax)^{2}` o `x^{2}` cuando el coeficiente es 1. */
const sq = (A: number, v: string): string => (A === 1 ? `${v}^{2}` : `(${fmt.coef(A, v)})^{2}`);

/* -------------------------------------------------------------------------- */
/*  Variante 1: diferencia de cuadrados                                        */
/* -------------------------------------------------------------------------- */

function diferenciaSimple(rng: Rng, level: Level): Problem {
  const v = pickVar(rng, level);
  let A = 1;
  let B = 2;
  for (let i = 0; i < 100; i++) {
    A = level === 1 ? 1 : rng.int(2, level === 2 ? 9 : 12);
    B = level === 1 ? rng.int(2, 12) : rng.int(2, level === 2 ? 12 : 15);
    if (gcd(A, B) === 1) break;
  }
  const reversed = level === 3 && rng.bool(0.4);
  const aTex = fmt.coef(A, v);
  const poly = reversed ? Poly.of(-A * A, 0, B * B) : Poly.of(A * A, 0, -B * B);
  const statementPoly = reversed
    ? fmt.terms([[B * B, ''], [-A * A, `${v}^{2}`]])
    : fmt.terms([[A * A, `${v}^{2}`], [-B * B, '']]);
  // Factores: (a − b)(a + b) con a, b según el orden en que aparecen.
  const ansTex = reversed
    ? r`\left(${fmt.terms([[B, ''], [-A, v]])}\right)\left(${fmt.terms([[B, ''], [A, v]])}\right)`
    : r`\left(${fmt.terms([[A, v], [-B, '']])}\right)\left(${fmt.terms([[A, v], [B, '']])}\right)`;
  const ansExpr = reversed
    ? `(${ex.terms([[B, ''], [-A, v]])})(${ex.terms([[B, ''], [A, v]])})`
    : `(${ex.terms([[A, v], [-B, '']])})(${ex.terms([[A, v], [B, '']])})`;
  const aa = reversed ? String(B) : aTex; // «a» de la fórmula
  const bb = reversed ? aTex : String(B); // «b» de la fórmula
  const cross = reversed
    ? fmt.terms([[B * B, ''], [A * B, v], [-A * B, v], [-A * A, `${v}^{2}`]])
    : fmt.terms([[A * A, `${v}^{2}`], [A * B, v], [-A * B, v], [-B * B, '']]);
  const sqA = reversed ? `${B}^{2}` : sq(A, v);
  const sqB = reversed ? sq(A, v) : `${B}^{2}`;

  return {
    variant: 'diferencia',
    statement: r`Factoriza por completo $${statementPoly}$.`,
    answer: ans.expr(ansExpr, { form: 'factored' }),
    answerLatex: ansTex,
    oracle: { kind: 'equiv', expr: poly.toExpr(v) },
    seconds: level === 1 ? 35 : 55,
    hints: [
      r`Pregúntate si cada término es el cuadrado de algo: ¿qué número, o qué expresión, elevado al cuadrado da cada uno?`,
      r`Si $a^2 - b^2 = (a - b)(a + b)$, identifica quiénes son $a$ y $b$ y escribe un factor con resta y otro con suma.`,
    ],
    solution: [
      step(
        r`Hay dos términos que se restan y los dos son cuadrados perfectos: ${A === 1 ? r`$${v}^{2}$ es el cuadrado de $${v}$` : r`$${fmt.coef(A * A, `${v}^{2}`)} = ${sq(A, v)}$`} y $${B * B} = ${B}^{2}$.`,
        r`${statementPoly} = ${sqA} - ${sqB}`,
        { prompt: r`¿Qué número positivo elevado al cuadrado da $${B * B}$?`, answer: ans.num(B) },
      ),
      step(
        r`Aplica $a^2 - b^2 = (a - b)(a + b)$ con $a = ${aa}$ y $b = ${bb}$: un factor con resta y otro con suma.`,
        r`${sqA} - ${sqB} = ${ansTex}`,
      ),
      step(
        r`Comprueba multiplicando: los términos centrales se cancelan y recuperas el binomio original.`,
        r`${ansTex} = ${cross} = ${statementPoly}`,
      ),
    ],
  };
}

function diferenciaBinomio(rng: Rng, level: Level): Problem {
  const v = pickVar(rng, level);
  let h = 3;
  let k = 4;
  for (let i = 0; i < 100; i++) {
    h = rng.intNZ(-7, 7);
    k = rng.int(2, 9);
    if (Math.abs(h) !== k) break;
  }
  const a = bin(1, h).toLatex(v);
  const f1 = bin(1, h - k);
  const f2 = bin(1, h + k);
  const fact: Fact = { c: 1, m: 0, fs: [{ p: f1 }, { p: f2 }] };
  const orig = r`\left(${a}\right)^{2} - ${k * k}`;
  const origExpr = `(${bin(1, h).toExpr(v)})^2 - ${k * k}`;
  return {
    variant: 'diferencia',
    statement: r`Factoriza por completo $${orig}$. Escribe la respuesta como producto de factores simplificados.`,
    answer: ans.expr(factExpr(fact, v), { form: 'factored' }),
    answerLatex: factTex(fact, v),
    oracle: { kind: 'equiv', expr: origExpr },
    seconds: 80,
    hints: [
      r`Aquí $a$ no es solo la variable: es todo el binomio $${a}$. ¿Y $${k * k}$ de quién es el cuadrado?`,
      r`Aplica $a^2 - b^2 = (a - b)(a + b)$ y después reduce términos semejantes dentro de cada factor.`,
    ],
    solution: [
      step(
        r`Es una diferencia de cuadrados: el primer término es el cuadrado de $a = ${a}$ y $${k * k} = ${k}^{2}$, así que $b = ${k}$.`,
        r`\left(${a}\right)^{2} - ${k}^{2}`,
        { prompt: r`¿Qué número positivo elevado al cuadrado da $${k * k}$?`, answer: ans.num(k) },
      ),
      step(
        r`Aplica $a^2 - b^2 = (a - b)(a + b)$ sustituyendo $a$ por el binomio completo.`,
        r`\left[\left(${a}\right) - ${k}\right]\left[\left(${a}\right) + ${k}\right]`,
        { prompt: r`¿Cuánto vale $\left(${a}\right) - ${k}$ ya simplificado?`, answer: ans.expr(f1.toExpr(v), { form: 'simplified' }) },
      ),
      step(
        r`Reduce los términos semejantes de cada corchete. Ya no se puede factorizar más.`,
        factTex(fact, v),
      ),
    ],
  };
}

function diferencia(rng: Rng, level: Level): Problem {
  return level === 3 && rng.bool(0.35) ? diferenciaBinomio(rng, level) : diferenciaSimple(rng, level);
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: trinomio cuadrado perfecto                                     */
/* -------------------------------------------------------------------------- */

function pickPQ(rng: Rng, level: Level): { p: number; q: number } {
  for (let i = 0; i < 200; i++) {
    const p = level === 1 ? 1 : rng.int(2, level === 2 ? 5 : 7);
    const q = rng.int(level === 1 ? 2 : 1, level === 1 ? 9 : level === 2 ? 8 : 9);
    if (gcd(p, q) === 1 && !(p === 1 && q === 1)) return { p, q };
  }
  return { p: 2, q: 3 };
}

function trinomioPerfecto(rng: Rng, level: Level): Problem {
  const v = pickVar(rng, level);
  const { p, q } = pickPQ(rng, level);
  const sg = rng.sign();
  const base = bin(p, sg * q);
  const poly = base.pow(2);
  const fact: Fact = { c: 1, m: 0, fs: [{ p: base, e: 2 }] };
  const asc = level === 3 && rng.bool(0.4);
  const statementPoly = poly.toLatex(v, { ascending: asc });
  const aTex = fmt.coef(p, v);
  const mid = 2 * p * q;
  const signWord = sg > 0 ? 'positivo' : 'negativo';

  return {
    variant: 'trinomio-perfecto',
    statement: r`Factoriza por completo $${statementPoly}$.`,
    answer: ans.expr(factExpr(fact, v), { form: 'factored' }),
    answerLatex: factTex(fact, v),
    oracle: { kind: 'equiv', expr: poly.toExpr(v) },
    seconds: level === 1 ? 45 : 70,
    hints: [
      r`Mira el primer y el último término: ¿son cuadrados perfectos? Sus raíces serán los dos términos del binomio.`,
      r`Comprueba que el término de en medio sea el doble del producto de esas raíces; su signo te dice si el binomio lleva suma o resta.`,
    ],
    solution: [
      step(
        p === 1
          ? r`El primer término es $${v}^{2}$ y el último, $${q * q} = ${q}^{2}$: ambos son cuadrados perfectos, con raíces $a = ${v}$ y $b = ${q}$.`
          : r`El primer término es $${p * p}${v}^{2} = (${aTex})^{2}$ y el último, $${q * q} = ${q}^{2}$: ambos son cuadrados perfectos, con raíces $a = ${aTex}$ y $b = ${q}$.`,
        p === 1 ? r`${q * q} = ${q}^{2}` : r`${p * p}${v}^{2} = (${aTex})^{2}, \qquad ${q * q} = ${q}^{2}`,
        { prompt: r`¿Qué número positivo elevado al cuadrado da $${q * q}$?`, answer: ans.num(q) },
      ),
      step(
        r`Comprueba el término de en medio: debe ser $\pm 2ab$. Aquí $2ab = 2 \cdot ${p === 1 ? v : aTex} \cdot ${q} = ${fmt.coef(mid, v)}$, y en el trinomio el término central es $${fmt.coef(sg * mid, v)}$, que es ${signWord}.`,
        r`2ab = 2 \cdot ${p === 1 ? v : aTex} \cdot ${q} = ${fmt.coef(mid, v)}`,
        { prompt: r`¿Cuánto vale el número que multiplica a $${v}$ en $2ab$?`, answer: ans.num(mid) },
      ),
      step(
        r`Como se cumple, es un trinomio cuadrado perfecto: se factoriza como el cuadrado de un binomio con el mismo signo que el término central.`,
        r`${statementPoly} = ${factTex(fact, v)}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: reconocer el patrón                                            */
/* -------------------------------------------------------------------------- */

function reconocerDiferencia(rng: Rng, level: Level): Problem {
  const v = pickVar(rng, level);
  let A = 1;
  let B = 2;
  for (let i = 0; i < 100; i++) {
    A = level === 1 ? rng.int(1, 3) : rng.int(1, 9);
    B = rng.int(2, level === 1 ? 9 : 12);
    if (gcd(A, B) === 1) break;
  }
  const v2 = `${v}^{2}`;
  const nonSqN = rng.pick([2, 3, 5, 6, 7, 8, 10, 11].filter((n) => !isPerfectSquare(n * 1)));
  const correct = fmt.terms([[A * A, v2], [-B * B, '']]);
  const cands: { tex: string; why: string }[] = [
    { tex: fmt.terms([[A * A, v2], [B * B, '']]), why: r`es una **suma** de cuadrados, no una diferencia (y no se puede factorizar con números reales)` },
    { tex: fmt.terms([[A * A, v2], [-(B * B + 1), '']]), why: r`$${B * B + 1}$ no es un cuadrado perfecto` },
    { tex: fmt.terms([[A * A + 1, v2], [-B * B, '']]), why: r`$${A * A + 1}$ no es un cuadrado perfecto` },
    { tex: fmt.terms([[nonSqN, v2], [-B * B, '']]), why: r`$${nonSqN}$ no es un cuadrado perfecto` },
    { tex: fmt.terms([[A * A, v2], [-B * B, v]]), why: r`el segundo término no es un cuadrado perfecto: tiene $${v}$ solo a la primera potencia` },
  ];
  const picked: { tex: string; why: string }[] = [];
  for (const c of rng.shuffle(cands)) {
    if (c.tex === correct || picked.some((x) => x.tex === c.tex)) continue;
    picked.push(c);
    if (picked.length === 3) break;
  }
  const options = [r`$${correct}$`, ...picked.map((c) => r`$${c.tex}$`)];
  return {
    variant: 'reconocer',
    statement: r`¿Cuál de las siguientes expresiones es una diferencia de cuadrados perfectos?`,
    answer: ans.choice(options, 0),
    seconds: 40,
    hints: [
      r`Una diferencia de cuadrados tiene exactamente dos términos, se **restan**, y cada uno es el cuadrado de un número o de una expresión (como $25$ o $9${v}^2$).`,
    ],
    solution: [
      step(
        r`Para ser diferencia de cuadrados la expresión debe tener dos términos, con un signo menos entre ellos, y los dos deben ser cuadrados perfectos.`,
      ),
      step(
        r`La opción correcta cumple todo: ${A === 1 ? r`$${v}^{2}$ es el cuadrado de $${v}$` : r`$${fmt.coef(A * A, v2)} = ${sq(A, v)}$`} y $${B * B} = ${B}^{2}$, y se restan.`,
        r`${correct} = ${sq(A, v)} - ${B}^{2} = \left(${fmt.terms([[A, v], [-B, '']])}\right)\left(${fmt.terms([[A, v], [B, '']])}\right)`,
      ),
      step(`Las demás fallan por esta razón:\n\n${picked.map((c) => `- $${c.tex}$: ${c.why}.`).join('\n')}`),
    ],
  };
}

function reconocerTrinomio(rng: Rng, level: Level): Problem {
  const v = pickVar(rng, level);
  const { p, q } = pickPQ(rng, level);
  const sg = rng.sign();
  const mid = 2 * p * q;
  const poly = Poly.of(p * p, sg * mid, q * q);
  const mk = (a: number, b: number, c: number) => Poly.of(a, b, c);
  const raw: Cand[] = [
    { poly: mk(p * p, sg * p * q, q * q), tex: '', why: r`el término de en medio debería ser $${mid}${v}$ (el doble del producto de las raíces), no $${p * q}${v}$` },
    { poly: mk(p * p, sg * (p * p + q * q), q * q), tex: '', why: r`el término de en medio debería ser $${mid}${v}$, no la suma de los cuadrados` },
    { poly: mk(p * p, sg * mid, q * q + 1), tex: '', why: r`el último término, $${q * q + 1}$, no es un cuadrado perfecto` },
    { poly: mk(p * p, sg * mid, -q * q), tex: '', why: r`el último término es negativo, y un cuadrado perfecto nunca es negativo` },
    { poly: mk(p * p, sg * (mid + 2), q * q), tex: '', why: r`el término de en medio debería ser $${mid}${v}$, no $${mid + 2}${v}$` },
    { poly: mk(p * p, sg * (mid > 2 ? mid - 2 : mid + 4), q * q), tex: '', why: r`el término de en medio no es el doble del producto de las raíces` },
  ]
    .filter((c) => {
      const [a, b, cc] = c.poly.coefNums();
      return b * b - 4 * a * cc !== 0; // ninguno es cuadrado perfecto
    })
    .map((c) => ({ ...c, tex: c.poly.toLatex(v) }));
  const correct = poly.toLatex(v);
  const ds = pickDistractors(rng, poly, correct, raw);
  const options = [r`$${correct}$`, ...ds.map((d) => r`$${d.tex}$`)];
  const base = bin(p, sg * q);
  return {
    variant: 'reconocer',
    statement: r`¿Cuál de los siguientes trinomios es un trinomio cuadrado perfecto?`,
    answer: ans.choice(options, 0),
    seconds: 60,
    hints: [
      r`Revisa dos cosas: que el primer y el último término sean cuadrados perfectos y que el término de en medio sea el doble del producto de sus raíces.`,
    ],
    solution: [
      step(
        r`Un trinomio es cuadrado perfecto si el primer y el último término son cuadrados perfectos, $a^2$ y $b^2$, y el de en medio es $\pm 2ab$.`,
      ),
      step(
        r`La opción correcta cumple todo: las raíces son ${p === 1 ? r`$a = ${v}$` : r`$a = ${fmt.coef(p, v)}$`} y $b = ${q}$, y $2ab = ${fmt.coef(mid, v)}$ coincide con el término central.`,
        r`${correct} = ${factTex({ c: 1, m: 0, fs: [{ p: base, e: 2 }] }, v)}`,
      ),
      step(`Las demás fallan:\n\n${ds.map((d) => `- $${d.tex}$: ${d.why}.`).join('\n')}`),
    ],
  };
}

function reconocer(rng: Rng, level: Level): Problem {
  return rng.bool() ? reconocerDiferencia(rng, level) : reconocerTrinomio(rng, level);
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: valor que falta                                                */
/* -------------------------------------------------------------------------- */

function valorFaltante(rng: Rng, level: Level): Problem {
  const v = pickVar(rng, level);
  const { p, q } = pickPQ(rng, level);
  const mid = 2 * p * q;
  const v2 = `${v}^{2}`;

  if (rng.bool()) {
    // Halla k: p²x² + kx + q²
    return {
      variant: 'valor-faltante',
      statement: r`Halla todos los valores de $k$ para los que $${fmt.terms([[p * p, v2], [1, `k${v}`], [q * q, '']])}$ es un trinomio cuadrado perfecto.`,
      answer: ans.set([mid, -mid], { label: 'k' }),
      oracle: { kind: 'roots', lhs: `k^2 - 4*(${p * p})*(${q * q})`, rhs: '0', var: 'k' },
      seconds: 70,
      hints: [
        r`Las raíces de los extremos son ${p === 1 ? r`$a = ${v}$` : r`$a = ${fmt.coef(p, v)}$`} y $b = ${q}$. El término de en medio debe ser $2ab$ o $-2ab$.`,
      ],
      solution: [
        step(
          r`Los extremos ya son cuadrados perfectos: $${fmt.coef(p * p, v2)} = ${sq(p, v)}$ y $${q * q} = ${q}^{2}$. Sus raíces son $a = ${fmt.coef(p, v)}$ y $b = ${q}$.`,
        ),
        step(
          r`Para que sea cuadrado perfecto, el término central debe ser $2ab$ o $-2ab$.`,
          r`2ab = 2 \cdot ${p === 1 ? v : fmt.coef(p, v)} \cdot ${q} = ${fmt.coef(mid, v)}`,
          { prompt: r`¿Cuánto vale el número que multiplica a $${v}$ en $2ab$?`, answer: ans.num(mid) },
        ),
        step(
          r`Hay dos valores, uno para cada signo: con $k = ${mid}$ queda $(${fmt.terms([[p, v], [q, '']])})^{2}$ y con $k = ${-mid}$ queda $(${fmt.terms([[p, v], [-q, '']])})^{2}$.`,
          r`k = ${mid} \quad \text{o} \quad k = ${-mid}`,
        ),
      ],
    };
  }

  // Halla c: p²x² ± 2pq x + c
  const sg = rng.sign();
  const b = sg * mid;
  return {
    variant: 'valor-faltante',
    statement: r`Halla el valor de $c$ para que $${fmt.terms([[p * p, v2], [b, v], [1, 'c']])}$ sea un trinomio cuadrado perfecto.`,
    answer: ans.num(q * q),
    oracle: { kind: 'roots', lhs: `(${b})^2 - 4*(${p * p})*c`, rhs: '0', var: 'c' },
    seconds: 70,
    hints: [
      r`El término de en medio debe ser $\pm 2ab$, donde $a$ es la raíz del primer término y $b$ la del último. Con eso puedes despejar $b$ y luego calcular $c = b^2$.`,
    ],
    solution: [
      step(
        r`El primer término es el cuadrado de $a = ${fmt.coef(p, v)}$. Si $b$ es la raíz del último término, el término central debe valer $2ab$ en valor absoluto.`,
        p === 1 ? r`${Math.abs(b)} = 2b` : r`${Math.abs(b)} = 2 \cdot ${p} \cdot b`,
      ),
      step(
        r`Despeja $b$: divide $${Math.abs(b)}$ entre $${2 * p}$.`,
        r`b = \frac{${Math.abs(b)}}{${2 * p}} = ${q}`,
        { prompt: r`¿Cuánto vale $b$?`, answer: ans.num(q) },
      ),
      step(
        r`El último término es $c = b^2$. Comprueba: así el trinomio es el cuadrado del binomio $${fmt.terms([[p, v], [sg * q, '']])}$.`,
        r`c = ${q}^{2} = ${q * q}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'polinomios/diferencia-cuadrados',

  lesson: {
    intro: r`Dos patrones aparecen una y otra vez al factorizar: la **diferencia de cuadrados**, $a^2 - b^2 = (a - b)(a + b)$, y el **trinomio cuadrado perfecto**, $a^2 \pm 2ab + b^2 = (a \pm b)^2$. Son los productos notables leídos al revés: si reconoces la forma, la factorización es inmediata, sin buscar números a tanteo.`,

    visual: {
      text: r`En la primera figura, al cuadrado grande de lado \azul{a} le quitamos la esquina \rojo{roja} de lado \rojo{b}: lo que queda es una «L» de área $\azul{a^2} - \rojo{b^2}$. En la segunda figura cortamos la L en dos piezas y las acomodamos en un rectángulo: mide $\azul{a} - \rojo{b}$ de alto y $\azul{a} + \rojo{b}$ de ancho. Por eso

$$\azul{a^2} - \rojo{b^2} = (a - b)(a + b).$$

La tercera figura muestra el trinomio cuadrado perfecto: un cuadrado de lado $a + b$ se parte en el cuadrado \azul{azul} $a^2$, el cuadrado \rojo{rojo} $b^2$ y dos rectángulos \verde{verdes} $ab$. Su área es $\azul{a^2} + \verde{2ab} + \rojo{b^2} = (a + b)^2$.`,
      figures: [
        {
          figure: graph({
            x: [-1.5, 6.5],
            y: [-1.5, 6],
            axes: false,
            grid: false,
            equalAspect: true,
            segments: [...rect(0, 0, 5, 5, 'azul'), ...rect(3, 3, 5, 5, 'rojo', true)],
            labels: [
              lab(1.5, 1.5, r`a^{2} - b^{2}`, 'azul'),
              lab(4, 4, r`b^{2}`, 'rojo'),
              lab(2.5, -0.7, r`a`, 'azul'),
              lab(5.7, 4, r`b`, 'rojo'),
            ],
            alt: 'Un cuadrado grande azul de lado a al que le falta, en la esquina superior derecha, un cuadrado pequeño rojo de lado b, dibujado con líneas punteadas. La región azul que queda tiene forma de L.',
          }),
          caption: r`Un cuadrado de lado \azul{a} sin la esquina de lado \rojo{b}: área $\azul{a^2} - \rojo{b^2}$.`,
        },
        {
          figure: graph({
            x: [-2, 9],
            y: [-1.5, 4.5],
            axes: false,
            grid: false,
            equalAspect: true,
            segments: [...rect(0, 0, 5, 3, 'azul'), ...rect(5, 0, 7, 3, 'verde')],
            labels: [
              lab(2.5, 1.5, r`a^{2} - b^{2}`, 'azul'),
              lab(3.5, -0.8, r`a + b`),
              lab(-1.2, 1.5, r`a - b`),
            ],
            alt: 'Un rectángulo formado por dos piezas: una azul grande a la izquierda y una verde más angosta a la derecha. Su alto es a menos b y su ancho es a más b.',
          }),
          caption: r`Las piezas de la L, reacomodadas: un rectángulo de $(a - b)$ por $(a + b)$.`,
        },
        {
          figure: graph({
            x: [-1.5, 8.5],
            y: [-1.5, 8.5],
            axes: false,
            grid: false,
            equalAspect: true,
            segments: [
              ...rect(0, 0, 5, 5, 'azul'),
              ...rect(5, 0, 7, 5, 'verde'),
              ...rect(0, 5, 5, 7, 'verde'),
              ...rect(5, 5, 7, 7, 'rojo'),
            ],
            labels: [
              lab(2.5, 2.5, r`a^{2}`, 'azul'),
              lab(6, 2.5, r`ab`, 'verde'),
              lab(2.5, 6, r`ab`, 'verde'),
              lab(6, 6, r`b^{2}`, 'rojo'),
              lab(3.5, -0.8, r`a + b`),
              lab(-1.2, 3.5, r`a + b`),
            ],
            alt: 'Un cuadrado de lado a más b dividido en cuatro piezas: un cuadrado azul grande a cuadrada, dos rectángulos verdes ab y un cuadrado rojo pequeño b cuadrada.',
          }),
          caption: r`Área: $\azul{a^2} + \verde{ab} + \verde{ab} + \rojo{b^2} = (a + b)^2$.`,
        },
      ],
    },

    auditory: {
      script:
        'Hoy vemos dos atajos de factorización. El primero se llama diferencia de cuadrados. Si tienes dos términos que se restan, y cada uno es el cuadrado de algo, por ejemplo equis cuadrada menos nueve, entonces se factoriza en dos paréntesis casi iguales: uno con la resta y otro con la suma. Equis menos tres, por equis más tres. ' +
        'Al multiplicarlos, los términos de en medio se cancelan, y por eso funciona. Ojo: si en lugar de restar, sumas, equis cuadrada más nueve, no hay atajo. ' +
        'El segundo atajo es el trinomio cuadrado perfecto. Tiene tres términos: el primero y el último son cuadrados, y el de en medio es el doble del producto de sus raíces. Por ejemplo, equis cuadrada más seis equis más nueve. Las raíces son equis y tres, y el doble de su producto es seis equis. Entonces es equis más tres, todo al cuadrado. ' +
        'El signo del binomio es el mismo que el del término de en medio.',
      mnemonic: 'Resta de cuadrados: uno con menos, otro con más. Trinomio perfecto: el doble del medio es el término del centro.',
      selfTalk:
        'Explícalo en voz alta: ¿por qué equis cuadrada menos nueve se factoriza pero equis cuadrada más nueve no? ¿Qué le pasa al término de en medio cuando multiplicas los dos paréntesis?',
    },

    reading: {
      text: r`**Definición.** Para cualesquiera expresiones $a$ y $b$:

$$a^2 - b^2 = (a - b)(a + b), \qquad a^2 + 2ab + b^2 = (a + b)^2, \qquad a^2 - 2ab + b^2 = (a - b)^2.$$

Se llaman *diferencia de cuadrados* y *trinomio cuadrado perfecto*.

**Procedimiento.**

1. Extrae primero cualquier factor común.
2. Si hay **dos términos** que se restan y ambos son cuadrados perfectos, identifica $a$ y $b$ (las raíces) y escribe $(a - b)(a + b)$.
3. Si hay **tres términos**, comprueba que el primero y el último sean cuadrados perfectos, $a^2$ y $b^2$, y que el de en medio sea $\pm 2ab$. Entonces es $(a \pm b)^2$, con el signo del término central.
4. Comprueba multiplicando.

**Notas.**

- La **suma** de cuadrados, $a^2 + b^2$, no se factoriza con números reales.
- Si el término central no es exactamente $\pm 2ab$, el trinomio no es un cuadrado perfecto; hay que probar otro método.
- $a$ puede ser una expresión completa: $(x + 3)^2 - 16 = (x + 3 - 4)(x + 3 + 4) = (x - 1)(x + 7)$.
- Un cuadrado perfecto nunca tiene el último término negativo.`,
      terms: [
        { term: 'Cuadrado perfecto', def: r`Expresión que es el cuadrado de otra: $25$, $9x^2$, $x^4$.` },
        { term: 'Diferencia de cuadrados', def: r`Expresión de la forma $a^2 - b^2$, que factoriza como $(a - b)(a + b)$.` },
        { term: 'Trinomio cuadrado perfecto', def: r`Trinomio de la forma $a^2 \pm 2ab + b^2$, que es el cuadrado $(a \pm b)^2$.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve $b$ y $c$ para que la parábola $y = x^2 + bx + c$ **toque el eje horizontal en un solo punto**, sin cruzarlo. 1) Pon $b = 6$ y recorre $c$: ¿con qué valor de $c$ la parábola solo toca el eje? 2) Antes de mover nada, **predice** el valor de $c$ para $b = 4$, para $b = -2$ y para $b = -6$; luego compruébalo. 3) ¿Qué relación hay entre $c$ y $b$ cuando eso pasa, y qué dice el discriminante? Después, en papel, multiplica $(x - 5)(x + 5)$, $(x - 3)(x + 3)$ y $(x - 8)(x + 8)$ y fíjate en qué pasa con el término de en medio.`,
      explore: {
        params: [
          { name: 'b', label: 'b', min: -6, max: 6, step: 1, value: 6 },
          { name: 'c', label: 'c', min: 0, max: 9, step: 1, value: 5 },
        ],
        graph: graph({
          x: [-6, 6],
          y: [-10, 12],
          fns: [{ expr: 'x^2 + b*x + c', color: 'azul' }],
          points: [{ x: '-b/2', y: 'c - b^2/4', color: 'rojo' }],
          alt: 'Parábola azul que abre hacia arriba con su vértice marcado en rojo; al mover los deslizadores sube, baja y se desplaza.',
        }),
        readouts: [
          { label: r`Discriminante $b^2 - 4c$`, expr: 'b^2 - 4*c', decimals: 0 },
          { label: r`$\left(\frac{b}{2}\right)^2$`, expr: '(b/2)^2', decimals: 2 },
          { label: r`Altura del vértice`, expr: 'c - b^2/4', decimals: 2 },
        ],
        prompt: r`Cuando el vértice \rojo{rojo} está exactamente sobre el eje, el trinomio es un cuadrado perfecto: $c = \left(\frac{b}{2}\right)^2$.`,
      },
    },

    formulas: [
      r`a^{2} - b^{2} = (a - b)(a + b)`,
      r`a^{2} + 2ab + b^{2} = (a + b)^{2}`,
      r`a^{2} - 2ab + b^{2} = (a - b)^{2}`,
    ],

    mistakes: [
      {
        wrong: r`$x^2 + 9 = (x + 3)(x - 3)$`,
        right: r`$x^2 + 9$ no se factoriza con números reales; $x^2 - 9 = (x + 3)(x - 3)$.`,
        why: r`$(x + 3)(x - 3) = x^2 - 9$, no $x^2 + 9$. El patrón solo funciona con una **resta**: la suma de cuadrados no tiene factorización real.`,
      },
      {
        wrong: r`$x^2 - 16 = (x - 4)^2$`,
        right: r`$x^2 - 16 = (x - 4)(x + 4)$`,
        why: r`$(x - 4)^2 = x^2 - 8x + 16$ tiene término central. En la diferencia de cuadrados los dos factores son distintos: uno con resta y otro con suma.`,
      },
      {
        wrong: r`$4x^2 + 6x + 9 = (2x + 3)^2$`,
        right: r`$(2x + 3)^2 = 4x^2 + 12x + 9$; el trinomio $4x^2 + 6x + 9$ no es cuadrado perfecto.`,
        why: r`El término central debe ser $2 \cdot 2x \cdot 3 = 12x$, no $6x$. Que el primer y el último término sean cuadrados no basta: comprueba siempre el doble producto.`,
      },
    ],

    realWorld: r`Sirve para hacer cálculos mentales (por ejemplo, $101^2 - 99^2 = (101 - 99)(101 + 99) = 2 \cdot 200 = 400$) y para simplificar fracciones algebraicas y resolver ecuaciones cuadráticas sin fórmula general.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'trinomio-perfecto':
        return trinomioPerfecto(rng, level);
      case 'reconocer':
        return reconocer(rng, level);
      case 'valor-faltante':
        return valorFaltante(rng, level);
      default:
        return diferencia(rng, level);
    }
  },
});
