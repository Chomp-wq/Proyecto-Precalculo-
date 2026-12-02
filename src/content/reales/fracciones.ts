/**
 * Operaciones con fracciones: simplificar, sumar, restar, multiplicar y dividir fracciones
 * numéricas (y combinarlas) dando el resultado simplificado.
 */
import { defineTopic, r, ans, step, fmt, graph, table, Frac, gcd, lcm } from '@/content/kit';
import type { Level, Problem, Rng, SolutionStep } from '@/core/types';
import { lit, num, add, sub, mul, div, pw, grp, fr, withOp, toTex, toEx, reduceAll, solutionSteps, planText, firstOp, factorTex } from './_reales-a';
import type { N, Op } from './_reales-a';

const VARIANTS = ['simplificar', 'sumar-restar', 'multiplicar-dividir', 'combinadas'] as const;
type Variant = (typeof VARIANTS)[number];

/** Fracción sin simplificar, con el signo al frente. */
const raw = (n: number, d: number): string => `${n < 0 ? '-' : ''}${d === 1 ? Math.abs(n) : `\\frac{${Math.abs(n)}}{${d}}`}`;

/* -------------------------------------------------------------------------- */
/*  Variante 1: simplificar                                                    */
/* -------------------------------------------------------------------------- */

/** Factorización en primos; si el número ya es primo lo dice. */
const primeLine = (n: number): string => (factorTex(n) === String(n) ? `${n}\\ \\text{(primo)}` : factorTex(n));

function simplificar(rng: Rng, level: Level): Problem {
  let p = 2;
  let q = 3;
  let k = 4;
  for (let i = 0; i < 100; i++) {
    q = level === 1 ? rng.int(2, 6) : level === 2 ? rng.int(2, 12) : rng.int(3, 16);
    p = level === 1 ? rng.int(1, q - 1) : level === 2 ? rng.int(1, 15) : rng.int(1, 20);
    k = level === 1 ? rng.int(2, 5) : level === 2 ? rng.int(2, 9) : rng.int(3, 15);
    if (gcd(p, q) === 1 && p !== q && p * k <= 250 && q * k <= 250) break;
  }
  const sg = level === 3 && rng.bool() ? -1 : 1;
  const n = p * k;
  const d = q * k;
  const result = Frac.of(sg * p, q);
  const shown = raw(sg * n, d);
  const small = [2, 3, 5, 7, 11, 13].find((x) => k % x === 0) ?? k;

  return {
    variant: 'simplificar',
    statement: r`Simplifica la fracción $${shown}$. Escribe el resultado como fracción irreducible.`,
    answer: ans.frac(result),
    oracle: { kind: 'value', expr: `${sg * n}/${d}` },
    seconds: level === 1 ? 30 : 50,
    hints: [
      r`Busca un número que divida al numerador y al denominador a la vez: su máximo común divisor.`,
      r`Los dos números son múltiplos de $${small}$. Divide arriba y abajo entre $${small}$ y revisa si todavía puedes simplificar más.`,
    ],
    solution: [
      step(
        r`Factoriza el numerador y el denominador en números primos para ver qué factores comparten.`,
        r`${n} = ${primeLine(n)} \qquad ${d} = ${primeLine(d)}`,
      ),
      step(
        r`El máximo común divisor es el producto de los factores que aparecen en ambos.`,
        r`\text{mcd}(${n}, ${d}) = ${k}`,
        { prompt: r`¿Cuál es el máximo común divisor de $${n}$ y $${d}$?`, answer: ans.num(k) },
      ),
      step(
        r`Divide numerador y denominador entre $${k}$. Como $${p}$ y $${q}$ ya no tienen factores en común, la fracción queda irreducible.`,
        r`${sg < 0 ? '-' : ''}\frac{${n} \div ${k}}{${d} \div ${k}} = ${result.toLatex()}`,
      ),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: sumar y restar                                                 */
/* -------------------------------------------------------------------------- */

interface Term {
  f: Frac;
  op: 1 | -1;
}

function termsTex(ts: Term[]): string {
  return ts
    .map((t, i) => {
      if (i === 0) return t.f.toLatex();
      return `${t.op === 1 ? '+' : '-'} ${fmt.paren(t.f)}`;
    })
    .join(' ');
}

function termsEx(ts: Term[]): string {
  return ts.map((t, i) => `${i === 0 ? '' : t.op === 1 ? '+' : '-'}(${t.f.toExpr()})`).join('');
}

function sumarRestar(rng: Rng, level: Level): Problem {
  let terms: Term[] = [{ f: Frac.of(1, 2), op: 1 }, { f: Frac.of(1, 3), op: 1 }];
  let total = Frac.of(5, 6);
  for (let i = 0; i < 300; i++) {
    const t: Term[] = [];
    if (level === 1) {
      const d1 = rng.bool(0.5) ? rng.int(3, 9) : rng.int(2, 5);
      const d2 = rng.bool(0.5) ? d1 : d1 * rng.int(2, 3);
      const o = rng.bool(0.6) ? 1 : -1;
      t.push({ f: Frac.of(rng.int(1, d1 - 1), d1), op: 1 }, { f: Frac.of(rng.int(1, d2 - 1), d2), op: o });
    } else if (level === 2) {
      const [d1, d2] = rng.distinctInts(2, 2, 9);
      t.push({ f: Frac.of(rng.int(1, d1 + 3), d1), op: 1 }, { f: Frac.of(rng.int(1, d2 + 3), d2), op: rng.bool() ? 1 : -1 });
    } else {
      const dens = [2, 3, 4, 5, 6, 8, 9, 10, 12];
      const sign0 = rng.bool(0.3) ? -1 : 1;
      for (let j = 0; j < 3; j++) {
        const useInt = rng.bool(0.2);
        let f = useInt ? Frac.of(rng.int(1, 3)) : Frac.of(rng.int(1, 9), rng.pick(dens));
        if (j === 0) f = f.mul(sign0);
        else if (rng.bool(0.3)) f = f.neg();
        t.push({ f, op: j === 0 ? 1 : rng.bool() ? 1 : -1 });
      }
    }
    const contributions = t.map((x) => x.f.mul(x.op));
    const S = contributions.reduce((a, b) => a.add(b), Frac.ZERO);
    const dens = contributions.map((c) => c.d);
    const L = dens.reduce((a, b) => lcm(a, b), 1);
    const frac0 = t.filter((x) => !x.f.isInt()).length;
    const first = t[0].f;
    const okFirst = level === 3 || first.sign() > 0;
    const okLevel1 = level !== 1 || S.sign() > 0;
    if (S.isZero() || frac0 < 1 || L > 72 || Math.abs(S.n) > 200 || !okFirst || !okLevel1) continue;
    if (level === 2 && t.some((x) => x.f.isInt())) continue;
    terms = t;
    total = S;
    break;
  }

  const contributions = terms.map((x) => x.f.mul(x.op));
  const L = contributions.reduce((a, c) => lcm(a, c.d), 1);
  const dsDistinct = [...new Set(contributions.map((c) => c.d).filter((d) => d > 1))].sort((a, b) => a - b);
  const ms = contributions.map((c) => c.n * (L / c.d));
  const S = ms.reduce((a, b) => a + b, 0);
  const numExpr = fmt.terms(ms.map((m) => [m, ''] as [number, string]));
  const g = gcd(Math.abs(S), L);
  const hasNegParen = terms.some((x, i) => i > 0 && x.f.sign() < 0);
  const needConv = contributions.some((c) => c.d !== L);
  const stmt = termsTex(terms);

  const solution: SolutionStep[] = [];
  if (hasNegParen) {
    const rewritten = contributions
      .map((c, i) => (i === 0 ? c.toLatex() : `${c.sign() < 0 ? '-' : '+'} ${c.abs().toLatex()}`))
      .join(' ');
    solution.push(
      step(
        r`Primero arregla los signos: restar un número negativo equivale a sumar su opuesto, y sumar un negativo equivale a restar.`,
        `${stmt} = ${rewritten}`,
      ),
    );
  }
  if (dsDistinct.length >= 2) {
    solution.push(
      step(
        r`Para sumar o restar, las fracciones necesitan el mismo denominador. Toma el mínimo común múltiplo de los denominadores.`,
        r`\text{mcm}(${dsDistinct.join(', ')}) = ${L}`,
        { prompt: r`¿Cuál es el mínimo común múltiplo de ${fmt.list(dsDistinct.map(String))}?`, answer: ans.num(L) },
      ),
    );
  }
  if (needConv) {
    const conv = contributions
      .filter((c) => c.d !== L)
      .map((c) => `${c.toLatex()} = ${raw(c.n * (L / c.d), L)}`)
      .join(r`, \quad `);
    solution.push(
      step(
        r`Convierte cada fracción a denominador $${L}$ multiplicando su numerador y su denominador por el mismo número.`,
        conv,
      ),
    );
  } else if (dsDistinct.length === 1 && !hasNegParen) {
    solution.push(step(r`Las fracciones ya tienen el mismo denominador, $${L}$: no hay que convertir nada. Se opera solo con los numeradores y el denominador se conserva.`));
  }
  solution.push(
    step(
      r`Combina los numeradores (con su signo) sobre el denominador común.`,
      r`\frac{${numExpr}}{${L}} = ${raw(S, L)}`,
      { prompt: r`¿Cuánto vale $${numExpr}$?`, answer: ans.num(S) },
    ),
  );
  solution.push(
    g > 1
      ? step(r`Simplifica dividiendo numerador y denominador entre su máximo común divisor, $${g}$.`, `${raw(S, L)} = ${total.toLatex()}`)
      : step(r`El numerador y el denominador no tienen factores comunes, así que la fracción ya es irreducible.`, `${total.toLatex()}`),
  );

  return {
    variant: 'sumar-restar',
    statement: r`Calcula $${stmt}$. Escribe el resultado como fracción irreducible (o como entero).`,
    answer: ans.frac(total),
    oracle: { kind: 'value', expr: termsEx(terms) },
    seconds: 40 + 25 * terms.length,
    hints: [
      r`Para sumar o restar fracciones hace falta el mismo denominador: usa el mínimo común múltiplo de los denominadores.`,
      needConv
        ? r`Convierte cada fracción a denominador $${L}$ (multiplica numerador y denominador por el mismo número), opera con los numeradores y simplifica al final.`
        : r`Los denominadores ya son iguales: opera con los numeradores, conserva el denominador $${L}$ y simplifica al final.`,
    ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: multiplicar y dividir                                          */
/* -------------------------------------------------------------------------- */

interface Factor {
  f: Frac;
  op: '*' | '/';
}

function multiplicarDividir(rng: Rng, level: Level): Problem {
  let fs: Factor[] = [{ f: Frac.of(2, 3), op: '*' }, { f: Frac.of(3, 4), op: '*' }];
  for (let i = 0; i < 300; i++) {
    const t: Factor[] = [];
    const count = level === 3 && rng.bool(0.4) ? 3 : 2;
    for (let j = 0; j < count; j++) {
      let f: Frac;
      if (level === 1) {
        const d = rng.int(2, 6);
        f = Frac.of(rng.int(1, d - 1), d);
      } else if (level === 2) {
        f = rng.bool(0.3) ? Frac.of(rng.int(2, 9)) : Frac.of(rng.int(1, 12), rng.int(2, 9));
      } else {
        f = rng.bool(0.15) ? Frac.of(rng.int(2, 9)) : Frac.of(rng.int(1, 15), rng.int(2, 12));
        if (rng.bool(0.5)) f = f.neg();
      }
      t.push({ f, op: j === 0 ? '*' : level === 1 ? (rng.bool(0.3) ? '/' : '*') : rng.bool(0.5) ? '/' : '*' });
    }
    if (t.some((x) => x.f.isZero())) continue;
    if (t.filter((x) => x.f.isInt()).length > 1) continue;
    if (level === 3 && !t.some((x) => x.f.sign() < 0)) continue;
    const eff = t.map((x) => (x.op === '*' ? x.f : x.f.inv()));
    const value = eff.reduce((a, b) => a.mul(b), Frac.ONE);
    const N = eff.reduce((a, b) => a * Math.abs(b.n), 1);
    const D = eff.reduce((a, b) => a * b.d, 1);
    if (Math.abs(value.n) <= 1 && value.d === 1) continue;
    if (eff.every((x) => x.d === 1)) continue;
    if (N < 3 || N > 600 || D > 600 || (level < 3 && value.sign() < 0)) continue;
    fs = t;
    break;
  }

  const tree: N = fs.slice(1).reduce((acc, x) => withOp(x.op as Op, acc, lit(x.f)), lit(fs[0].f));
  const eff = fs.map((x) => (x.op === '*' ? x.f : x.f.inv()));
  const value = eff.reduce((a, b) => a.mul(b), Frac.ONE);
  const negCount = eff.filter((x) => x.sign() < 0).length;
  const nums = eff.map((x) => Math.abs(x.n));
  const dens = eff.map((x) => x.d).filter((x) => x > 1);
  const bigN = nums.reduce((a, b) => a * b, 1);
  const bigD = dens.reduce((a, b) => a * b, 1);
  const g = gcd(bigN, bigD);
  const hasDiv = fs.some((x) => x.op === '/');
  const numLine = nums.join(r` \cdot `);
  const denLine = dens.length === 1 ? `${dens[0]}` : dens.join(r` \cdot `);

  const solution: SolutionStep[] = [];
  if (hasDiv) {
    const recip: N = eff.slice(1).reduce((acc, x) => mul(acc, lit(x)), lit(eff[0]));
    solution.push(
      step(
        r`Dividir entre una fracción equivale a multiplicar por su recíproco: se voltea la fracción que divide y la división pasa a ser multiplicación.`,
        `${toTex(tree)} = ${toTex(recip)}`,
      ),
    );
  }
  if (negCount > 0) {
    solution.push(
      step(
        r`Cuenta los factores negativos: hay ${negCount}, un número ${negCount % 2 === 0 ? 'par' : 'impar'}, así que el resultado es **${negCount % 2 === 0 ? 'positivo' : 'negativo'}**. Calcula con los valores absolutos y pon el signo al final.`,
      ),
    );
  }
  solution.push(
    step(
      r`Multiplica los numeradores entre sí y los denominadores entre sí.`,
      r`\frac{${numLine}}{${denLine}} = \frac{${bigN}}{${bigD}}`,
      { prompt: r`¿Cuánto vale el numerador $${numLine}$?`, answer: ans.num(bigN) },
    ),
  );
  solution.push(
    g > 1
      ? step(
          r`Simplifica: divide numerador y denominador entre su máximo común divisor, $${g}$.`,
          r`${value.sign() < 0 ? '-' : ''}\frac{${bigN}}{${bigD}} = ${value.toLatex()}`,
        )
      : step(r`El numerador y el denominador no tienen factores comunes: la fracción ya está simplificada.`, `${value.toLatex()}`),
  );

  const dividers = fs.filter((x) => x.op === '/');
  return {
    variant: 'multiplicar-dividir',
    statement: r`Calcula $${toTex(tree)}$. Escribe el resultado como fracción irreducible (o como entero).`,
    answer: ans.frac(value),
    oracle: { kind: 'value', expr: toEx(tree) },
    seconds: 45 + 15 * fs.length,
    hints: hasDiv
      ? [
          r`Dividir entre $${dividers[0].f.toLatex()}$ es lo mismo que multiplicar por su recíproco, $${dividers[0].f.inv().toLatex()}$.`,
          r`Después multiplica numeradores entre sí y denominadores entre sí, y simplifica con el máximo común divisor.${negCount > 0 ? ' Decide el signo contando los factores negativos.' : ''}`,
        ]
      : [
          r`Multiplica los numeradores entre sí y los denominadores entre sí.`,
          r`Al final simplifica dividiendo numerador y denominador entre su máximo común divisor.${negCount > 0 ? ' Decide el signo contando los factores negativos.' : ''}`,
        ],
    solution,
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: operaciones combinadas                                         */
/* -------------------------------------------------------------------------- */

/** Fracción propia o impropia no entera con denominador pequeño. */
function rf(g: Rng, maxD = 6): N {
  for (let i = 0; i < 50; i++) {
    const d = g.int(2, maxD);
    const n = g.int(1, d + 2);
    const f = Frac.of(n, d);
    if (!f.isInt()) return lit(f);
  }
  return lit(Frac.of(1, 2));
}

const COMBINADAS: Record<Level, ((g: Rng) => N)[]> = {
  1: [
    (g) => add(rf(g, 4), mul(rf(g, 4), num(g.int(2, 4)))),
    (g) => sub(mul(rf(g, 4), num(g.int(2, 4))), rf(g, 4)),
    (g) => add(rf(g, 5), mul(rf(g, 5), rf(g, 5))),
  ],
  2: [
    (g) => add(div(rf(g), rf(g)), rf(g)),
    (g) => mul(grp(add(rf(g), rf(g))), rf(g)),
    (g) => sub(rf(g), mul(rf(g), rf(g))),
    (g) => sub(mul(rf(g), rf(g)), rf(g)),
    (g) => div(grp(sub(rf(g), rf(g))), rf(g)),
  ],
  3: [
    (g) => div(grp(sub(rf(g), rf(g))), grp(add(rf(g), rf(g)))),
    (g) => fr(add(rf(g, 4), rf(g, 4)), rf(g, 4)),
    (g) => sub(pw(grp(add(rf(g, 4), rf(g, 4))), 2), rf(g, 4)),
    (g) => add(div(rf(g), grp(sub(rf(g), rf(g)))), rf(g)),
    (g) => mul(grp(sub(rf(g, 4), rf(g, 4))), grp(add(rf(g, 4), rf(g, 4)))),
  ],
};

function combinadas(rng: Rng, level: Level): Problem {
  const maxRounds = level === 1 ? 3 : level === 2 ? 4 : 5;
  let tree: N = add(lit(Frac.of(1, 2)), mul(lit(Frac.of(1, 3)), num(2)));
  let solved = reduceAll(tree, { detail: true });
  for (let i = 0; i < 300; i++) {
    const t = rng.pick(COMBINADAS[level])(rng);
    try {
      const s = reduceAll(t, { detail: true });
      if (s.value.isZero() || s.rounds.length < 2 || s.rounds.length > maxRounds || s.maxMag > 120) continue;
      if (level < 3 && s.value.sign() < 0) continue;
      tree = t;
      solved = s;
      break;
    } catch {
      /* se descarta */
    }
  }
  return {
    variant: 'combinadas',
    statement: r`Calcula $${toTex(tree)}$. Escribe el resultado como fracción irreducible (o como entero).`,
    answer: ans.frac(solved.value),
    oracle: { kind: 'value', expr: toEx(tree) },
    seconds: 60 + 30 * solved.rounds.length,
    hints: [planText(tree), r`Empieza por $${firstOp(solved)}$. Cada vez que sumes o restes, lleva las fracciones a un denominador común; al multiplicar o dividir, simplifica al final.`],
    solution: solutionSteps(tree, solved, true),
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

const gridSegments = (cols: number, rows: number, cells = true) => {
  const segs: { from: [number, number]; to: [number, number]; color: 'gris' }[] = [];
  for (let c = 0; c <= cols; c++) segs.push({ from: [c, 0], to: [c, rows], color: 'gris' });
  if (cells) for (let q = 0; q <= rows; q++) segs.push({ from: [0, q], to: [cols, q], color: 'gris' });
  return segs;
};

const twelfths = (() => {
  const segs: { from: [number, number]; to: [number, number]; color: 'gris' }[] = [];
  for (let k = 0; k <= 24; k++) segs.push({ from: [k / 12, 0], to: [k / 12, 3], color: 'gris' });
  return segs;
})();

export default defineTopic({
  id: 'reales/fracciones',

  lesson: {
    intro: r`Una fracción $\frac{a}{b}$ dice cuántas partes de tamaño $\frac{1}{b}$ tomas. Para **sumar o restar** necesitas partes del mismo tamaño (un denominador común); para **multiplicar** tomas una parte de otra parte; y **dividir** es multiplicar por el recíproco. Al terminar, siempre se simplifica el resultado.`,

    visual: {
      text: r`En la primera figura cada barra se divide en $6$ partes iguales. La barra \azul{azul} es $\azul{\frac{1}{2}} = \azul{\frac{3}{6}}$ y la \naranja{naranja} es $\naranja{\frac{1}{3}} = \naranja{\frac{2}{6}}$. Como ahora las partes miden lo mismo, se pueden contar juntas:

$$\azul{\frac{1}{2}} + \naranja{\frac{1}{3}} = \azul{\frac{3}{6}} + \naranja{\frac{2}{6}} = \frac{5}{6}$$

En la segunda figura, la parte \azul{azul} cubre $\azul{\frac{3}{4}}$ del ancho y la parte \naranja{naranja} toma $\naranja{\frac{2}{3}}$ del alto: multiplicar fracciones es medir el área de un rectángulo de $\azul{3} \cdot \naranja{2} = 6$ cuadritos entre los $4 \cdot 3 = 12$ del total. La tercera figura resume las reglas.`,
      figures: [
        {
          figure: graph({
            x: [0, 8],
            y: [0, 3.2],
            axes: false,
            grid: false,
            areas: [
              { expr: '3', expr2: '2', from: 0, to: 3, color: 'azul' },
              { expr: '2', expr2: '1', from: 0, to: 2, color: 'naranja' },
              { expr: '1', expr2: '0', from: 0, to: 3, color: 'azul' },
              { expr: '1', expr2: '0', from: 3, to: 5, color: 'naranja' },
            ],
            segments: [...gridSegments(6, 3)],
            labels: [
              { x: 7.1, y: 2.5, text: r`\azul{\frac{3}{6}}` },
              { x: 7.1, y: 1.5, text: r`\naranja{\frac{2}{6}}` },
              { x: 7.1, y: 0.5, text: r`\frac{5}{6}` },
            ],
            alt: `Tres barras divididas en seis partes iguales. La de arriba tiene tres partes azules, la de en medio dos partes naranjas, y la de abajo tiene tres azules seguidas de dos naranjas, es decir, cinco sextos.`,
          }),
          caption: r`Con el mismo tamaño de parte (sextos): $\azul{3}$ sextos más $\naranja{2}$ sextos son $5$ sextos.`,
        },
        {
          figure: graph({
            x: [0, 5],
            y: [0, 3.8],
            axes: false,
            grid: false,
            areas: [
              { expr: '3', expr2: '0', from: 0, to: 3, color: 'azul' },
              { expr: '2', expr2: '0', from: 0, to: 3, color: 'naranja' },
            ],
            segments: [...gridSegments(4, 3)],
            labels: [
              { x: 1.5, y: 3.45, text: r`\azul{\frac{3}{4}\ \text{del ancho}}` },
              { x: 4.45, y: 1, text: r`\naranja{\frac{2}{3}}` },
            ],
            alt: `Un rectángulo de cuatro cuadritos de ancho y tres de alto. Tres columnas están sombreadas de azul y, sobre ellas, las dos filas de abajo en naranja: la parte naranja tiene seis de los doce cuadritos.`,
          }),
          caption: r`$\azul{\frac{3}{4}} \cdot \naranja{\frac{2}{3}} = \frac{3 \cdot 2}{4 \cdot 3} = \frac{6}{12} = \frac{1}{2}$: la parte naranja ocupa $6$ de los $12$ cuadritos.`,
        },
        {
          figure: table({
            headers: [r`Operación`, r`Regla`],
            rows: [
              [r`Simplificar`, r`$\dfrac{a \cdot k}{b \cdot k} = \dfrac{a}{b}$`],
              [r`Sumar o restar`, r`$\dfrac{a}{c} \pm \dfrac{b}{c} = \dfrac{a \pm b}{c}$ (mismo denominador)`],
              [r`Multiplicar`, r`$\dfrac{a}{b} \cdot \dfrac{c}{d} = \dfrac{a \cdot c}{b \cdot d}$`],
              [r`Dividir`, r`$\dfrac{a}{b} \div \dfrac{c}{d} = \dfrac{a}{b} \cdot \dfrac{d}{c}$`],
            ],
            alt: `Tabla con las reglas para simplificar, sumar o restar, multiplicar y dividir fracciones.`,
          }),
          caption: r`Las cuatro reglas. Para sumar o restar, primero lleva las fracciones a un denominador común.`,
        },
      ],
    },

    auditory: {
      script:
        'Una fracción es un reparto: el número de abajo dice en cuántas partes iguales partes algo, y el de arriba cuántas de esas partes tomas. ' +
        'Para sumar o restar, las partes tienen que ser del mismo tamaño, igual que solo puedes sumar manzanas con manzanas. Si tienes un medio y un tercio, conviertes los dos a sextos: un medio son tres sextos, un tercio son dos sextos, y juntos son cinco sextos. El número común de abajo es el mínimo común múltiplo de los denominadores. ' +
        'Para multiplicar es más fácil: arriba por arriba, abajo por abajo, y al final simplificas. ' +
        'Para dividir, volteas la segunda fracción y multiplicas. Por ejemplo, tres cuartos entre dos tercios es tres cuartos por tres medios, o sea, nueve octavos. ' +
        'Y antes de entregar tu resultado, revisa siempre si se puede simplificar: divide arriba y abajo entre el mismo número hasta que ya no se pueda.',
      mnemonic: 'Sumar: mismo denominador. Multiplicar: recto, arriba con arriba y abajo con abajo. Dividir: voltea la segunda y multiplica.',
      selfTalk: '¿Por qué un medio más un tercio no es dos quintos? Explícalo con un ejemplo de pizzas o de barras de chocolate.',
    },

    reading: {
      text: r`**Definición.** Una fracción $\frac{a}{b}$, con $a$ y $b$ enteros y $b \neq 0$, representa el cociente $a \div b$. Dos fracciones son equivalentes si una se obtiene de la otra multiplicando o dividiendo numerador y denominador por el mismo número distinto de cero. Una fracción está **simplificada** (es irreducible) cuando numerador y denominador no tienen factores comunes, salvo $1$.

**Procedimiento.**

1. **Simplificar:** divide numerador y denominador entre su máximo común divisor.
2. **Sumar o restar:** lleva las fracciones a un denominador común (por ejemplo, el mínimo común múltiplo de los denominadores) y opera con los numeradores: $\frac{a}{c} \pm \frac{b}{c} = \frac{a \pm b}{c}$.
3. **Multiplicar:** $\frac{a}{b} \cdot \frac{c}{d} = \frac{a \cdot c}{b \cdot d}$.
4. **Dividir:** multiplica por el recíproco de la segunda fracción: $\frac{a}{b} \div \frac{c}{d} = \frac{a}{b} \cdot \frac{d}{c}$, con $c \neq 0$.
5. Escribe el resultado simplificado.

**Notas.**

- Todo entero $n$ se puede ver como una fracción de denominador $1$; así, en $3 \cdot \frac{2}{5}$ se multiplica $3 \cdot 2$ arriba y el denominador $5$ no cambia.
- $-\frac{a}{b} = \frac{-a}{b} = \frac{a}{-b}$. Un producto o cociente es positivo si los signos coinciden y negativo si son distintos.
- En operaciones combinadas se respeta la jerarquía: paréntesis, potencias, multiplicación y división, suma y resta.
- No se puede dividir entre $0$, ni entre una fracción cuyo numerador sea $0$.`,
      terms: [
        { term: 'Máximo común divisor (mcd)', def: r`El mayor entero que divide a dos números. Sirve para simplificar: $\text{mcd}(12, 18) = 6$.` },
        { term: 'Mínimo común múltiplo (mcm)', def: r`El menor entero positivo que es múltiplo de varios números. Sirve como denominador común: $\text{mcm}(4, 6) = 12$.` },
        { term: 'Recíproco', def: r`El recíproco de $\frac{c}{d}$ (con $c \neq 0$) es $\frac{d}{c}$; el de $5$ es $\frac{1}{5}$.` },
      ],
    },

    kinesthetic: {
      activity: r`Corta tres tiras de papel del mismo largo. Dobla la primera en $4$ partes iguales y la segunda en $6$. 1) **Predice**: ¿cuánto mide $\frac{1}{4} + \frac{1}{6}$? Compruébalo doblando una tercera tira en $12$ partes y comparando cuántos doceavos ocupa cada una. 2) En la exploración, mueve $a$ y $b$ y observa que los dos sumandos se miden con las mismas rayitas de $\frac{1}{12}$. 3) Anota una regla para convertir $\frac{a}{4}$ y $\frac{b}{6}$ en doceavos y úsala para escribir la suma como una sola fracción.`,
      explore: {
        params: [
          { name: 'a', label: 'a', min: 1, max: 4, step: 1, value: 1 },
          { name: 'b', label: 'b', min: 1, max: 6, step: 1, value: 1 },
        ],
        graph: graph({
          x: [0, 2.2],
          y: [0, 3.2],
          axes: false,
          grid: false,
          areas: [
            { expr: '3', expr2: '2', from: 0, to: 'a/4', color: 'azul' },
            { expr: '2', expr2: '1', from: 0, to: 'b/6', color: 'naranja' },
            { expr: '1', expr2: '0', from: 0, to: 'a/4', color: 'azul' },
            { expr: '1', expr2: '0', from: 'a/4', to: 'a/4 + b/6', color: 'naranja' },
          ],
          segments: [...twelfths],
          alt: `Tres barras con rayitas cada un doceavo. La de arriba mide a cuartos en azul, la de en medio mide b sextos en naranja y la de abajo junta ambas.`,
        }),
        readouts: [
          { label: r`Doceavos en \azul{$\frac{a}{4}$}`, expr: '3*a', decimals: 0 },
          { label: r`Doceavos en \naranja{$\frac{b}{6}$}`, expr: '2*b', decimals: 0 },
          { label: r`Doceavos en la suma`, expr: '3*a + 2*b', decimals: 0 },
        ],
        prompt: r`Cada rayita vertical marca $\frac{1}{12}$. La barra de arriba mide \azul{$\frac{a}{4}$}, la de en medio \naranja{$\frac{b}{6}$} y la de abajo es su suma. ¿Por cuánto tienes que multiplicar $a$ y $b$ para contar doceavos?`,
      },
    },

    formulas: [
      r`\frac{a \cdot k}{b \cdot k} = \frac{a}{b}`,
      r`\frac{a}{c} \pm \frac{b}{c} = \frac{a \pm b}{c}`,
      r`\frac{a}{b} \cdot \frac{c}{d} = \frac{a \cdot c}{b \cdot d}`,
      r`\frac{a}{b} \div \frac{c}{d} = \frac{a}{b} \cdot \frac{d}{c}`,
    ],

    mistakes: [
      {
        wrong: r`$\frac{1}{2} + \frac{1}{3} = \frac{2}{5}$`,
        right: r`$\frac{1}{2} + \frac{1}{3} = \frac{3}{6} + \frac{2}{6} = \frac{5}{6}$`,
        why: r`Se sumaron numeradores con numeradores y denominadores con denominadores. Los denominadores indican el tamaño de las partes: primero hay que igualarlos y luego se suman solo los numeradores.`,
      },
      {
        wrong: r`$\frac{2}{5} \cdot \frac{3}{5} = \frac{6}{5}$`,
        right: r`$\frac{2}{5} \cdot \frac{3}{5} = \frac{6}{25}$`,
        why: r`Al multiplicar el denominador **también se multiplica**. Conservar el denominador es una regla solo para sumar y restar.`,
      },
      {
        wrong: r`$\frac{3}{4} \div \frac{2}{3} = \frac{4}{3} \cdot \frac{2}{3}$`,
        right: r`$\frac{3}{4} \div \frac{2}{3} = \frac{3}{4} \cdot \frac{3}{2} = \frac{9}{8}$`,
        why: r`Se volteó la primera fracción. Se voltea (recíproco) únicamente la fracción **por la que se divide**, la segunda.`,
      },
    ],

    realWorld: r`Ajustar una receta (por ejemplo, $\frac{3}{4}$ de taza multiplicado por $\frac{2}{3}$), medir con fracciones de pulgada o repartir una cuenta se resuelven con estas cuatro operaciones.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick(VARIANTS);
    switch (v) {
      case 'sumar-restar':
        return sumarRestar(rng, level);
      case 'multiplicar-dividir':
        return multiplicarDividir(rng, level);
      case 'combinadas':
        return combinadas(rng, level);
      default:
        return simplificar(rng, level);
    }
  },
});
