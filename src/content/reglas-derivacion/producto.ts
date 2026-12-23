/**
 * Regla del producto: derivar productos de funciones, (uv)' = u'v + uv'.
 * (Sin cociente ni cadena; los factores son polinomios, potencias de x y e^x.)
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, diff, toExpr } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import {
  POS_DOMAIN, alignedRows, dList, evalList, needsPositive, parTex, powEx, pt, ptAdd, ptMul, randCoef, randTerms, sumEx, sumRadEx, sumRadTex, sumTex, type PT,
} from './_reglas-a';

const VARIANTS = ['polinomios', 'con-exponencial', 'en-un-punto', 'valores-dados'] as const;
type Variant = (typeof VARIANTS)[number];

const f = (n: number, d = 1): Frac => Frac.of(n, d);

/** Un factor entre paréntesis en el motor. */
const pe = (list: PT[], rad = false): string => `(${rad ? sumRadEx(list) : sumEx(list)})`;

/* -------------------------------------------------------------------------- */
/*  Generación de factores                                                     */
/* -------------------------------------------------------------------------- */

const EXP_SETS_U = [[2, 0], [3, 1], [2, 1, 0], [3, 0], [2, 1], [3, 2, 0]];
const EXP_SETS_V = [[1, 0], [2, 0], [2, 1], [2, 1, 0], [3, 1], [1, 0]];

/** Dos factores (u, v) según el nivel. `rad` indica que u se muestra con radicales/fracciones. */
function factors(rng: Rng, level: Level): { u: PT[]; v: PT[]; rad: boolean } {
  for (let i = 0; i < 100; i++) {
    let u: PT[];
    let v: PT[];
    let rad = false;
    if (level === 1) {
      u = randTerms(rng, [rng.pick([2, 3, 4])], 4).map((t) => ({ ...t, c: t.c.abs() }));
      v = randTerms(rng, [1, 0], 5).map((t, i) => (i === 0 ? { ...t, c: t.c.abs() } : t));
    } else if (level === 2) {
      u = randTerms(rng, rng.pick(EXP_SETS_U), 6);
      v = randTerms(rng, rng.pick(EXP_SETS_V), 6);
    } else {
      rad = true;
      u = randTerms(rng, [rng.pick([f(1, 2), f(-1), f(-2), f(3, 2), f(1, 3), f(-1, 2), f(2, 3)])], 4);
      v = randTerms(rng, rng.pick([[2, 1, 0], [2, 0], [3, 0], [1, 0], [2, 1]]), 6);
    }
    if (rng.bool() && level !== 3) [u, v] = [v, u];
    const res = ptAdd(ptMul(dList(u), v), ptMul(u, dList(v)));
    if (res.length >= 2 && !(u.length === 1 && v.length === 1)) return { u, v, rad };
  }
  return { u: randTerms(rng, [2], 3), v: randTerms(rng, [1, 0], 3), rad: false };
}

const lead = (rng: Rng, fx: string): string => {
  const k = rng.pick([0, 1, 2]);
  if (k === 0) return r`Usa la regla del producto para derivar $f(x) = ${fx}$.`;
  if (k === 1) return r`Deriva $f(x) = ${fx}$.`;
  return r`Halla $f'(x)$ si $f(x) = ${fx}$.`;
};

/* -------------------------------------------------------------------------- */
/*  Variante 1: polinomios y potencias                                         */
/* -------------------------------------------------------------------------- */

function polinomios(rng: Rng, level: Level): Problem {
  const { u, v, rad } = factors(rng, level);
  const du = dList(u);
  const dv = dList(v);
  const res = ptAdd(ptMul(du, v), ptMul(u, dv));
  const showU = rad ? sumRadTex(u) : sumTex(u);
  const fx = `${parTex(u, rad)}${parTex(v)}`;
  const posDomain = needsPositive([...u, ...v, ...res]);
  return {
    variant: 'polinomios',
    statement: lead(rng, fx),
    answer: ans.expr(sumEx(res), { domain: posDomain ? POS_DOMAIN : undefined }),
    oracle: { kind: 'derivative', f: `${pe(u, rad)}*${pe(v)}` },
    seconds: level === 1 ? 70 : level === 2 ? 110 : 150,
    hints: [
      r`Regla del producto: $\left(u\,v\right)' = u'\,v + u\,v'$. Deriva cada factor por separado, sin multiplicarlos todavía.`,
      rad ? r`Para derivar el factor con radical o fracción, reescríbelo como potencia: $\sqrt{x} = x^{1/2}$ y $\frac{1}{x} = x^{-1}$. Al final desarrolla y junta términos semejantes.` : r`Después de aplicar la regla, desarrolla los productos y junta los términos semejantes.`,
    ],
    solution: [
      step(r`Es un producto de dos funciones. Llama $u$ al primer factor y $v$ al segundo.`, r`u = ${showU}, \qquad v = ${sumTex(v)}`),
      step(r`Deriva cada factor por separado${rad ? ' (el radical o la fracción se reescribe como potencia)' : ''}.`, r`u' = ${sumTex(du)}, \qquad v' = ${sumTex(dv)}`, {
        prompt: r`¿Cuánto vale $u'$?`,
        answer: ans.expr(sumEx(du), { domain: needsPositive([...u, ...du]) ? POS_DOMAIN : undefined }),
      }),
      step(
        r`Aplica la regla del producto: la derivada del primero por el segundo sin derivar, más el primero sin derivar por la derivada del segundo.`,
        r`f'(x) = u'\cdot v + u\cdot v' = ${parTex(du)} \cdot ${parTex(v)} + ${parTex(u)} \cdot ${parTex(dv)}`,
      ),
      step(r`Desarrolla y junta los términos semejantes.`, r`f'(x) = ${sumTex(res)}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: producto con e^x                                               */
/* -------------------------------------------------------------------------- */

function conExponencial(rng: Rng, level: Level): Problem {
  let u: PT[];
  let rad = false;
  if (level === 1) u = randTerms(rng, [rng.pick([1, 2, 3, 4])], 4);
  else if (level === 2) u = randTerms(rng, rng.pick([[1, 0], [2, 0], [2, 1], [2, 1, 0], [3, 1], [3, 0]]), 6);
  else {
    rad = true;
    u = randTerms(rng, [rng.pick([f(1, 2), f(-1), f(3, 2), f(-2), f(1, 3), f(-1, 2)])], 4);
    if (rng.bool(0.4)) u = ptAdd(u, randTerms(rng, [rng.pick([1, 2])], 4));
  }
  const du = dList(u);
  const sum = ptAdd(du, u);
  const eFirst = u.length > 1 && rng.bool(0.3);
  const fx = eFirst ? r`e^{x}${parTex(u, rad)}` : r`${parTex(u, rad)}\,e^{x}`;
  const posDomain = needsPositive([...u, ...sum]);
  const oracleU = rad ? sumRadEx(u) : sumEx(u);
  return {
    variant: 'con-exponencial',
    statement: lead(rng, fx),
    answer: ans.expr(`e^x*(${sumEx(sum)})`, { domain: posDomain ? POS_DOMAIN : undefined }),
    oracle: { kind: 'derivative', f: `(${oracleU})*e^x` },
    seconds: level === 1 ? 60 : level === 2 ? 90 : 120,
    hints: [
      r`Es un producto: $u$ es la parte con $x$ y $v = e^{x}$. Recuerda que la derivada de $e^{x}$ es $e^{x}$.`,
      r`Al aplicar $u'v + uv'$ aparece $e^{x}$ en los dos términos: puedes sacarlo como factor común.`,
    ],
    solution: [
      step(r`Es un producto de dos funciones: ${rad ? 'la parte con $x$' : 'el polinomio'} y la exponencial.`, r`u = ${rad ? sumRadTex(u) : sumTex(u)}, \qquad v = e^{x}`),
      step(r`Deriva cada factor: $u$ con la regla de la potencia y $v = e^{x}$ es su propia derivada.`, r`u' = ${sumTex(du)}, \qquad v' = e^{x}`, {
        prompt: r`¿Cuánto vale $u'$?`,
        answer: ans.expr(sumEx(du), { domain: needsPositive([...u, ...du]) ? POS_DOMAIN : undefined }),
      }),
      step(r`Aplica la regla del producto.`, r`f'(x) = u'\cdot v + u\cdot v' = ${parTex(du)}\,e^{x} + ${parTex(u)}\,e^{x}`),
      step(r`Saca $e^{x}$ como factor común y junta lo que queda dentro.`, r`f'(x) = e^{x}\left(${sumTex(sum)}\right)`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: valor de la derivada en un punto                               */
/* -------------------------------------------------------------------------- */

function enUnPunto(rng: Rng, level: Level): Problem {
  const withE = level === 3;
  let u: PT[];
  let v: PT[];
  let a: number;
  if (withE) {
    u = randTerms(rng, rng.pick([[2], [1], [2, 0], [2, 1], [3], [1, 0]]), 5);
    v = [pt(1, 0)];
    a = rng.pick([0, 1]);
  } else {
    const fs = factors(rng, level);
    u = fs.u;
    v = fs.v;
    a = level === 1 ? rng.pick([1, 2, 3, -1, -2]) : rng.intNZ(-3, 3);
  }
  const A = f(a);
  const du = dList(u);
  const dv = withE ? [] : dList(v);
  const uA = evalList(u, A);
  const duA = evalList(du, A);
  const vA = withE ? null : evalList(v, A);
  const dvA = withE ? null : evalList(dv, A);
  const eStr = a === 0 ? '1' : 'e';
  const fxTex = withE ? r`${parTex(u)}\,e^{x}` : `${parTex(u)}${parTex(v)}`;
  const fxEx = withE ? `(${sumEx(u)})*e^x` : `${pe(u)}*${pe(v)}`;
  const dExpr = toExpr(diff(fxEx, 'x'));
  const k = uA.add(duA); // en el caso e^x: f'(a) = (u(a) + u'(a))·e^a
  const value = withE ? k : duA.mul(vA!).add(uA.mul(dvA!));
  const statementTail = withE && a === 1 ? 'Da el valor exacto (usa e, no una aproximación decimal).' : 'Escribe tu respuesta como entero o como fracción simplificada.';
  const answer = withE && a === 1 ? ans.exact(ex.terms([[k, eStr]])) : ans.frac(value);
  const valueTex = withE && a === 1 ? fmt.terms([[k, 'e']]) : fmt.num(value);
  const rows: [string, string][] = withE
    ? [
        [`u(${a})`, fmt.num(uA)],
        [`u'(${a})`, fmt.num(duA)],
        [`v(${a}) = v'(${a})`, a === 0 ? '1' : 'e'],
      ]
    : [
        [`u(${a})`, fmt.num(uA)],
        [`u'(${a})`, fmt.num(duA)],
        [`v(${a})`, fmt.num(vA!)],
        [`v'(${a})`, fmt.num(dvA!)],
      ];
  const sub = withE
    ? r`f'(${a}) = ${fmt.paren(duA)}\cdot ${a === 0 ? '1' : 'e'} + ${fmt.paren(uA)}\cdot ${a === 0 ? '1' : 'e'} = ${valueTex}`
    : r`f'(${a}) = ${fmt.paren(duA)}\cdot ${fmt.paren(vA!)} + ${fmt.paren(uA)}\cdot ${fmt.paren(dvA!)} = ${valueTex}`;
  return {
    variant: 'en-un-punto',
    statement: r`Si $f(x) = ${fxTex}$, calcula $f'(${a})$. ${statementTail}`,
    answer,
    oracle: { kind: 'value', expr: dExpr, at: { x: a } },
    seconds: level === 1 ? 80 : level === 2 ? 110 : 120,
    hints: [
      r`No hace falta desarrollar el producto: usa $f'(a) = u'(a)\,v(a) + u(a)\,v'(a)$ con los valores de cada factor en $x = ${a}$.`,
      r`Calcula primero $u(${a})$, $u'(${a})$, $v(${a})$ y $v'(${a})$, cuidando los signos al sustituir números negativos.`,
    ],
    solution: [
      step(r`Identifica los factores y la regla del producto, evaluada en $x = ${a}$.`, r`u = ${sumTex(u)}, \quad v = ${withE ? 'e^{x}' : sumTex(v)}, \qquad f'(${a}) = u'(${a})\,v(${a}) + u(${a})\,v'(${a})`),
      step(r`Calcula los valores que necesitas (para $u'$ deriva primero).`, alignedRows(rows), {
        prompt: r`¿Cuánto vale $u'(${a})$?`,
        answer: ans.frac(duA),
      }),
      step(r`Sustituye en la regla del producto y calcula.`, sub),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: valores dados de f, f', g, g'                                  */
/* -------------------------------------------------------------------------- */

function valoresDados(rng: Rng, level: Level): Problem {
  const vals = (): number => rng.intNZ(-5, 6);
  if (level === 1) {
    const a = rng.int(1, 4);
    const [fa, fpa, ga, gpa] = [vals(), vals(), vals(), vals()];
    const value = fpa * ga + fa * gpa;
    return {
      variant: 'valores-dados',
      statement: r`Sea $h(x) = f(x)\,g(x)$. Si $f(${a}) = ${fa}$, $f'(${a}) = ${fpa}$, $g(${a}) = ${ga}$ y $g'(${a}) = ${gpa}$, calcula $h'(${a})$.`,
      answer: ans.num(value),
      oracle: { kind: 'value', expr: `(${fpa})*(${ga}) + (${fa})*(${gpa})` },
      seconds: 45,
      hints: [r`Regla del producto: $h' = f'g + fg'$. Evalúa todo en $x = ${a}$.`],
      solution: [
        step(r`Aplica la regla del producto a $h = f\,g$ y evalúa en $x = ${a}$.`, r`h'(${a}) = f'(${a})\,g(${a}) + f(${a})\,g'(${a})`),
        step(r`Sustituye los valores dados.`, r`h'(${a}) = ${fmt.paren(fpa)}\cdot ${fmt.paren(ga)} + ${fmt.paren(fa)}\cdot ${fmt.paren(gpa)}`, {
          prompt: r`¿Cuánto vale $f'(${a})\,g(${a})$?`,
          answer: ans.num(fpa * ga),
        }),
        step(r`Calcula.`, r`h'(${a}) = ${fpa * ga} ${fmt.signed(fa * gpa)} = ${value}`),
      ],
    };
  }
  const xs = rng.pickN([-2, -1, 0, 1, 2, 3], 3).sort((p, q) => p - q);
  const rowsData = xs.map((x) => ({ x, fv: vals(), fd: vals(), gv: vals(), gd: vals() }));
  const row = rng.pick(rowsData);
  const tbl = table({
    headers: [r`$x$`, r`$f(x)$`, r`$f'(x)$`, r`$g(x)$`, r`$g'(x)$`],
    rows: rowsData.map((q) => [`$${q.x}$`, `$${q.fv}$`, `$${q.fd}$`, `$${q.gv}$`, `$${q.gd}$`]),
    alt: 'Tabla con los valores de las funciones f y g y de sus derivadas en tres valores de equis.',
  });
  const a = row.x;
  if (level === 2 || rng.bool(0.4) || a === 0) {
    const k = level === 2 ? 1 : rng.intNZ(-3, 4, [1]);
    const inner = row.fd * row.gv + row.fv * row.gd;
    const value = k * inner;
    const hTex = k === 1 ? r`f(x)\,g(x)` : r`${fmt.coef(k, r`f(x)\,g(x)`)}`;
    return {
      variant: 'valores-dados',
      statement: r`La tabla da valores de $f$, $g$ y de sus derivadas. Si $h(x) = ${hTex}$, calcula $h'(${a})$.`,
      figure: tbl,
      answer: ans.num(value),
      oracle: { kind: 'value', expr: `(${k})*((${row.fd})*(${row.gv}) + (${row.fv})*(${row.gd}))` },
      seconds: level === 2 ? 70 : 90,
      hints: [r`Busca en la tabla la fila de $x = ${a}$. ${k === 1 ? '' : 'El número que multiplica sale como factor. '}Regla del producto: $\left(f\,g\right)' = f'g + fg'$.`],
      solution: [
        step(
          r`Aplica la regla del producto${k === 1 ? '' : ' (el factor constante se queda multiplicando)'} y evalúa en $x = ${a}$.`,
          k === 1 ? r`h'(${a}) = f'(${a})\,g(${a}) + f(${a})\,g'(${a})` : r`h'(${a}) = ${k}\left[f'(${a})\,g(${a}) + f(${a})\,g'(${a})\right]`,
        ),
        step(r`Lee la fila $x = ${a}$ de la tabla y sustituye.`, k === 1 ? r`h'(${a}) = ${fmt.paren(row.fd)}\cdot ${fmt.paren(row.gv)} + ${fmt.paren(row.fv)}\cdot ${fmt.paren(row.gd)}` : r`h'(${a}) = ${k}\left[${fmt.paren(row.fd)}\cdot ${fmt.paren(row.gv)} + ${fmt.paren(row.fv)}\cdot ${fmt.paren(row.gd)}\right]`, {
          prompt: r`¿Cuánto vale $f'(${a})\,g(${a}) + f(${a})\,g'(${a})$?`,
          answer: ans.num(inner),
        }),
        step(r`Calcula.`, k === 1 ? r`h'(${a}) = ${row.fd * row.gv} ${fmt.signed(row.fv * row.gd)} = ${value}` : r`h'(${a}) = ${k}\cdot ${fmt.paren(inner)} = ${value}`),
      ],
    };
  }
  // h(x) = x^m f(x): se evita x = 0, donde casi todo se anula
  const m = rng.pick([2, 3]);
  const value = m * a ** (m - 1) * row.fv + a ** m * row.fd;
  return {
    variant: 'valores-dados',
    statement: r`La tabla da valores de $f$ y de su derivada. Si $h(x) = x^{${m}}\,f(x)$, calcula $h'(${a})$.`,
    figure: table({
      headers: [r`$x$`, r`$f(x)$`, r`$f'(x)$`],
      rows: rowsData.map((q) => [`$${q.x}$`, `$${q.fv}$`, `$${q.fd}$`]),
      alt: 'Tabla con los valores de la función f y de su derivada en tres valores de equis.',
    }),
    answer: ans.num(value),
    oracle: { kind: 'value', expr: `${m}*(${a})^${m - 1}*(${row.fv}) + (${a})^${m}*(${row.fd})` },
    seconds: 100,
    hints: [r`Es un producto de $x^{${m}}$ y $f(x)$. Deriva $x^{${m}}$ con la regla de la potencia y deja $f'$ indicada.`],
    solution: [
      step(r`Aplica la regla del producto con $u = x^{${m}}$ y $v = f(x)$, donde $u' = ${m === 2 ? '2x' : '3x^{2}'}$.`, r`h'(x) = ${m === 2 ? '2x' : '3x^{2}'}\,f(x) + x^{${m}}\,f'(x)`),
      step(r`Evalúa en $x = ${a}$ con los valores de la tabla.`, r`h'(${a}) = ${m}\cdot ${m === 2 ? fmt.paren(a) : `${fmt.paren(a)}^{${m - 1}}`}\cdot ${fmt.paren(row.fv)} + ${fmt.paren(a)}^{${m}}\cdot ${fmt.paren(row.fd)}`, {
        prompt: r`¿Cuánto vale $${fmt.paren(a)}^{${m}}\cdot ${fmt.paren(row.fd)}$?`,
        answer: ans.num(a ** m * row.fd),
      }),
      step(r`Calcula.`, r`h'(${a}) = ${m * a ** (m - 1) * row.fv} ${fmt.signed(a ** m * row.fd)} = ${value}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'reglas-derivacion/producto',

  lesson: {
    intro: r`La derivada de un producto **no** es el producto de las derivadas. La **regla del producto** dice que $\left(u\,v\right)' = u'\,v + u\,v'$: derivas el primer factor y dejas el segundo, y luego dejas el primero y derivas el segundo. Se usa cuando dos funciones de $x$ se multiplican y no conviene (o no se puede) desarrollar el producto, como en $x^{2}e^{x}$ o $\sqrt{x}\left(x^{2}+1\right)$.`,

    visual: {
      text: r`Piensa en $u\,v$ como el área de un rectángulo de base $u$ y altura $v$. Si $u$ crece $\Delta u$ y $v$ crece $\Delta v$, el área nueva tiene tres piezas añadidas: la franja \naranja{$v\,\Delta u$} a la derecha, la franja \verde{$u\,\Delta v$} arriba y una esquina diminuta \morado{$\Delta u\,\Delta v$}. Al dividir entre el cambio de $x$ y hacerlo tender a cero, la esquina desaparece y quedan las dos franjas: $u'v + uv'$.

La tabla comprueba la regla con $x^{2}\cdot x^{3} = x^{5}$, cuya derivada ya conoces: la regla correcta coincide y «derivar cada uno y multiplicar» no.`,
      figures: [
        {
          figure: graph({
            x: [-0.5, 5.8],
            y: [-0.5, 4.6],
            axes: false,
            grid: false,
            equalAspect: true,
            areas: [
              { expr: '3', from: 0, to: 4, color: 'azul' },
              { expr: '3', from: 4, to: 5, color: 'naranja' },
              { expr: '3.8', expr2: '3', from: 0, to: 4, color: 'verde' },
              { expr: '3.8', expr2: '3', from: 4, to: 5, color: 'morado' },
            ],
            labels: [
              { x: 2, y: 1.5, text: r`u\,v`, color: 'azul' },
              { x: 4.5, y: 1.5, text: r`v\,\Delta u`, color: 'naranja' },
              { x: 2, y: 3.4, text: r`u\,\Delta v`, color: 'verde' },
              { x: 4.5, y: 3.4, text: r`\Delta u\,\Delta v`, color: 'morado' },
            ],
            alt: 'Un rectángulo azul grande que representa el producto de u por v, con una franja naranja a su derecha, una franja verde encima y una pequeña esquina morada en la unión de las dos franjas.',
          }),
          caption: r`El área nueva es $u\,v + v\,\Delta u + u\,\Delta v + \Delta u\,\Delta v$: las dos franjas dan $u'v + uv'$ y la esquina se vuelve despreciable.`,
        },
        {
          figure: table({
            headers: [r`Método`, r`Cálculo`, r`Resultado`],
            rows: [
              [r`Directo: $x^{2}\cdot x^{3} = x^{5}$`, r`$\left(x^{5}\right)'$`, r`$5x^{4}$`],
              [r`Regla del producto`, r`$2x\cdot x^{3} + x^{2}\cdot 3x^{2}$`, r`$5x^{4}$ ✓`],
              [r`Error común: $u'\cdot v'$`, r`$2x\cdot 3x^{2}$`, r`$6x^{3}$ ✗`],
            ],
            alt: 'Tabla que compara tres formas de derivar equis al cuadrado por equis al cubo: derivar equis a la quinta da cinco equis a la cuarta, la regla del producto da lo mismo, y multiplicar las derivadas da seis equis al cubo, que es incorrecto.',
          }),
          caption: r`La regla del producto reproduce $5x^{4}$; multiplicar las derivadas no.`,
        },
      ],
    },

    auditory: {
      script:
        'La regla del producto se usa cuando dos funciones se multiplican. Y lo primero que hay que saber es lo que no se hace: la derivada de un producto no es el producto de las derivadas. ' +
        'La regla dice así. Primero, deriva el primer factor y deja el segundo igual. Después, deja el primer factor igual y deriva el segundo. Y suma las dos cosas. ' +
        'Dicho en voz alta: derivada del primero por el segundo, más el primero por la derivada del segundo. ' +
        'Un ejemplo. Equis al cuadrado por e a la equis. Derivada del primero es dos equis, por e a la equis. Más equis al cuadrado, por la derivada de e a la equis, que es e a la equis. ' +
        'Como e a la equis aparece en los dos sumandos, lo sacas de factor común: e a la equis por abre paréntesis equis al cuadrado más dos equis cierra paréntesis. ' +
        'Si te cuesta recordarlo, piensa en un rectángulo: crece por la base y crece por la altura.',
      mnemonic: 'Derivada del primero por el segundo, más el primero por la derivada del segundo.',
      selfTalk: '¿Cómo le explicarías en voz alta a alguien por qué la derivada de un producto tiene dos sumandos y no es simplemente multiplicar las dos derivadas?',
    },

    reading: {
      text: r`**Regla del producto.** Si $u$ y $v$ son funciones derivables, entonces $u\,v$ es derivable y

$$\frac{d}{dx}\left[u(x)\,v(x)\right] = u'(x)\,v(x) + u(x)\,v'(x).$$

**Procedimiento.**

1. Identifica los dos factores: llama $u$ al primero y $v$ al segundo.
2. Calcula $u'$ y $v'$ por separado (con las reglas que ya conoces).
3. Sustituye en $u'v + uv'$ sin simplificar todavía.
4. Desarrolla, junta términos semejantes o saca factor común.

**Notas.**

- En general $\left(u\,v\right)' \neq u'\,v'$. Por ejemplo, $\left(x\cdot x\right)' = 2x$, pero $x'\cdot x' = 1$.
- Si $u$ es una constante $c$, la regla da $\left(c\,v\right)' = c\,v'$ (porque $c' = 0$): el múltiplo constante es un caso particular.
- Con tres factores: $\left(u\,v\,w\right)' = u'vw + uv'w + uvw'$.
- A veces conviene desarrollar el producto antes de derivar (por ejemplo $x^{2}\left(x+1\right) = x^{3}+x^{2}$); ambos caminos dan el mismo resultado. Cuando hay $e^{x}$ o raíces, la regla del producto es lo más cómodo.`,
      terms: [
        { term: 'Regla del producto', def: r`Fórmula $\left(u\,v\right)' = u'v + uv'$ para derivar el producto de dos funciones.` },
        { term: 'Factor común', def: r`Expresión que aparece en todos los sumandos y se saca fuera de un paréntesis, como $e^{x}$ en $2x\,e^{x} + x^{2}e^{x}$.` },
      ],
    },

    kinesthetic: {
      activity: r`En el rectángulo, mueve $u$ y $v$ (los lados) y $u'$ y $v'$ (qué tan rápido crece cada lado). Las franjas \naranja{naranja} y \verde{verde} y la esquina \morado{morada} muestran el aumento de área al avanzar medio paso. **Predice** antes de mover: si $u'$ aumenta, ¿qué franja crece? Después divide la lectura «área nueva menos área vieja» entre $0.5$ y compárala con las otras dos: se parece a $u'v + uv'$ y no a $u'v'$. En papel, repite con un paso de $0.1$: ¿qué pasa con la esquina?`,
      explore: {
        params: [
          { name: 'u', label: 'u', min: 1, max: 4, step: 0.5, value: 3 },
          { name: 'v', label: 'v', min: 1, max: 4, step: 0.5, value: 2 },
          { name: 'a', label: String.raw`u'`, min: 0.5, max: 2, step: 0.5, value: 1 },
          { name: 'b', label: String.raw`v'`, min: 0.5, max: 2, step: 0.5, value: 1 },
        ],
        graph: graph({
          x: [-0.5, 7],
          y: [-0.5, 6],
          axes: false,
          grid: false,
          equalAspect: true,
          areas: [
            { expr: 'v', from: 0, to: 'u', color: 'azul' },
            { expr: 'v', from: 'u', to: 'u + 0.5*a', color: 'naranja' },
            { expr: 'v + 0.5*b', expr2: 'v', from: 0, to: 'u', color: 'verde' },
            { expr: 'v + 0.5*b', expr2: 'v', from: 'u', to: 'u + 0.5*a', color: 'morado' },
          ],
          alt: 'Rectángulo azul de base u y altura v con una franja naranja a la derecha, una verde arriba y una esquina morada, que muestran cuánto aumenta el área cuando cada lado crece.',
        }),
        readouts: [
          { label: r`Cambio de área por unidad de $x$: $u'v + uv'$`, expr: 'a*v + u*b', decimals: 2 },
          { label: r`Error común: $u'v'$`, expr: 'a*b', decimals: 2 },
          { label: r`Área nueva menos área vieja (paso 0.5)`, expr: '(u + 0.5*a)*(v + 0.5*b) - u*v', decimals: 3 },
        ],
        prompt: r`Mueve $u'$ y $v'$: la franja \naranja{naranja} depende de $v\,u'$ y la \verde{verde} de $u\,v'$. La esquina \morado{morada} es la parte que la regla del producto desprecia.`,
      },
    },

    formulas: [r`\left(u\,v\right)' = u'\,v + u\,v'`, r`\left(c\,v\right)' = c\,v'`, r`\left(u\,v\,w\right)' = u'vw + uv'w + uvw'`],

    mistakes: [
      {
        wrong: r`$\left(x^{2}\cdot x^{3}\right)' = 2x\cdot 3x^{2} = 6x^{3}$`,
        right: r`$\left(x^{2}\cdot x^{3}\right)' = 2x\cdot x^{3} + x^{2}\cdot 3x^{2} = 5x^{4}$`,
        why: r`La derivada de un producto no es el producto de las derivadas. Comprueba con $x^{2}x^{3} = x^{5}$, cuya derivada es $5x^{4}$.`,
      },
      {
        wrong: r`$\left(x^{2}e^{x}\right)' = 2x\,e^{x}$`,
        right: r`$\left(x^{2}e^{x}\right)' = 2x\,e^{x} + x^{2}e^{x}$`,
        why: r`Falta el segundo sumando: aunque $e^{x}$ «no cambie», hay que dejar el primer factor y derivar el segundo, $x^{2}\cdot\left(e^{x}\right)'$.`,
      },
      {
        wrong: r`Para $f(x) = x^{2}\left(3x-1\right)$, $f'(2)$: $f(2) = 20$, y entonces $f'(2) = 0$.`,
        right: r`$f'(x) = 2x\left(3x-1\right) + x^{2}\cdot 3$, y $f'(2) = 4\cdot 5 + 12 = 32$`,
        why: r`Primero se deriva y después se sustituye: la derivada de un número es $0$, pero $f(2)$ no es la función $f$. Evalúa $f'$ en $x = 2$.`,
      },
    ],

    realWorld: r`Un ingreso es precio por cantidad, $R = p\,q$, y ambos cambian con el tiempo: $R' = p'q + pq'$ separa el ingreso extra por subir el precio del ingreso extra por vender más.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'con-exponencial':
        return conExponencial(rng, level);
      case 'en-un-punto':
        return enUnPunto(rng, level);
      case 'valores-dados':
        return valoresDados(rng, level);
      default:
        return polinomios(rng, level);
    }
  },
});
