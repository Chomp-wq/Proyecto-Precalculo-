/**
 * Derivadas de las seis funciones trigonométricas, combinadas con producto y cociente.
 * (El argumento es siempre x: nada de sen 2x, que es regla de la cadena.)
 */
import { defineTopic, r, ans, step, fmt, ex, graph, table, Frac, diff, toExpr } from '@/content/kit';
import type { Level, Problem, Rng } from '@/core/types';
import { alignedRows, dList, parTex, powEx, powTex, pt, randCoef, sumEx, sumTex, wrapTex, type PT } from './_reglas-a';

const VARIANTS = ['basicas', 'producto', 'cociente', 'en-un-punto'] as const;
type Variant = (typeof VARIANTS)[number];
type Kind = 'sin' | 'cos' | 'tan' | 'cot' | 'sec' | 'csc';

const f = (n: number, d = 1): Frac => Frac.of(n, d);

/** Dominio de muestreo para respuestas con tan, sec, cot, csc (evita los polos). */
const TRIG_DOMAIN: Record<string, [number, number]> = { x: [0.3, 1.2] };

interface Trig {
  tex: string;
  ex: string;
  /** Signo de la derivada. */
  sign: 1 | -1;
  /** Cuerpo de la derivada (sin signo). */
  dTex: string;
  dEx: string;
}

const TRIG: Record<Kind, Trig> = {
  sin: { tex: String.raw`\sen x`, ex: 'sin(x)', sign: 1, dTex: String.raw`\cos x`, dEx: 'cos(x)' },
  cos: { tex: String.raw`\cos x`, ex: 'cos(x)', sign: -1, dTex: String.raw`\sen x`, dEx: 'sin(x)' },
  tan: { tex: String.raw`\tan x`, ex: 'tan(x)', sign: 1, dTex: String.raw`\sec^{2}x`, dEx: 'sec(x)^2' },
  cot: { tex: String.raw`\cot x`, ex: 'cot(x)', sign: -1, dTex: String.raw`\csc^{2}x`, dEx: 'csc(x)^2' },
  sec: { tex: String.raw`\sec x`, ex: 'sec(x)', sign: 1, dTex: String.raw`\sec x\tan x`, dEx: 'sec(x)*tan(x)' },
  csc: { tex: String.raw`\csc x`, ex: 'csc(x)', sign: -1, dTex: String.raw`\csc x\cot x`, dEx: 'csc(x)*cot(x)' },
};

/** Derivada con signo, en LaTeX: `-\sen x`. */
const dSigned = (k: Kind): string => `${TRIG[k].sign < 0 ? '-' : ''}${TRIG[k].dTex}`;
const dSignedEx = (k: Kind): string => `${TRIG[k].sign < 0 ? '-' : ''}${TRIG[k].dEx}`;
const NAME: Record<Kind, string> = { sin: 'del seno', cos: 'del coseno', tan: 'de la tangente', cot: 'de la cotangente', sec: 'de la secante', csc: 'de la cosecante' };

/** Fila «(T)' = …» para una tabla de derivadas usadas. */
const rowOf = (k: Kind): [string, string] => [String.raw`\frac{d}{dx}\,${TRIG[k].tex}`, dSigned(k)];

/* -------------------------------------------------------------------------- */
/*  Variante 1: funciones básicas, sumas y múltiplos                           */
/* -------------------------------------------------------------------------- */

interface Item {
  c: Frac;
  tex: string;
  ex: string;
  kind?: Kind;
}

const itemsTex = (items: Item[]): string => fmt.terms(items.map((i): [Frac, string] => [i.c, i.tex]));
const itemsEx = (items: Item[]): string => ex.terms(items.map((i): [Frac, string] => [i.c, i.ex]));

function derivItem(i: Item): Item | null {
  if (i.kind) {
    const t = TRIG[i.kind];
    return { c: i.c.mul(t.sign), tex: t.dTex, ex: t.dEx };
  }
  if (i.tex === 'e^{x}') return { ...i };
  return null;
}

function basicas(rng: Rng, level: Level): Problem {
  const pool: Kind[] = level === 1 ? ['sin', 'cos'] : level === 2 ? ['sin', 'cos', 'tan', 'sec'] : ['sin', 'cos', 'tan', 'cot', 'sec', 'csc'];
  for (let attempt = 0; attempt < 100; attempt++) {
    const nTrig = level === 1 ? 2 : level === 2 ? rng.int(2, 3) : rng.int(2, 3);
    let kinds = rng.pickN(pool, nTrig);
    if (level === 2 && !kinds.some((k) => k === 'tan' || k === 'sec')) kinds[0] = rng.pick<Kind>(['tan', 'sec']);
    if (level === 3 && !kinds.some((k) => k === 'cot' || k === 'csc')) kinds[0] = rng.pick<Kind>(['cot', 'csc']);
    kinds = [...new Set(kinds)];
    if (kinds.length < 2) continue;
    const items: Item[] = kinds.map((k) => ({
      c: level === 3 && rng.bool(0.3) ? rng.pick([f(1, 2), f(-1, 3), f(2, 3), f(3, 4)]) : f(randCoef(rng, level === 1 ? 6 : 5)),
      tex: TRIG[k].tex,
      ex: TRIG[k].ex,
      kind: k,
    }));
    // un término adicional: potencia de x, constante o e^x
    const extra = level === 1 ? rng.pick(['pow', 'none', 'none', 'const']) : rng.pick(['pow', 'pow', 'exp', 'const', 'none']);
    if (extra === 'pow') {
      const n = rng.int(1, level === 1 ? 3 : 4);
      items.push({ c: f(randCoef(rng, 6)), tex: powTex(f(n)), ex: powEx(f(n)) });
    } else if (extra === 'const') items.push({ c: f(randCoef(rng, 7)), tex: '', ex: '' });
    else if (extra === 'exp') items.push({ c: f(randCoef(rng, 4)), tex: 'e^{x}', ex: 'e^x' });
    const shuffled = rng.shuffle(items);
    // derivada
    const dItems: Item[] = [];
    for (const it of shuffled) {
      if (it.kind || it.tex === 'e^{x}') dItems.push(derivItem(it)!);
      else if (it.tex === '') continue;
      else {
        const n = Number(/\^\{(\d+)\}/.exec(it.tex)?.[1] ?? 1);
        dItems.push({ c: it.c.mul(n), tex: powTex(f(n - 1)), ex: powEx(f(n - 1)) });
      }
    }
    const fx = itemsTex(shuffled);
    const used = [...new Set(shuffled.filter((i) => i.kind).map((i) => i.kind!))];
    const tricky = used.find((k) => k === 'cot' || k === 'csc') ?? used.find((k) => k === 'tan' || k === 'sec') ?? used[0];
    const rows = shuffled.map((it): [string, string] => {
      const di = derivItem(it);
      const lhs = String.raw`\left(${fmt.terms([[it.c, it.tex]])}\right)'`;
      if (di) return [lhs, fmt.terms([[di.c, di.tex]])];
      if (it.tex === '') return [lhs, '0'];
      const n = Number(/\^\{(\d+)\}/.exec(it.tex)?.[1] ?? 1);
      return [lhs, fmt.terms([[it.c.mul(n), powTex(f(n - 1))]])];
    });
    return {
      variant: 'basicas',
      statement: rng.pick([r`Deriva $f(x) = ${fx}$.`, r`Calcula la derivada de $f(x) = ${fx}$.`, r`Halla $f'(x)$ si $f(x) = ${fx}$.`]),
      answer: ans.expr(itemsEx(dItems), { domain: TRIG_DOMAIN }),
      oracle: { kind: 'derivative', f: itemsEx(shuffled) },
      seconds: level === 1 ? 45 : level === 2 ? 70 : 100,
      hints: [
        r`Memoriza las derivadas: $\left(\sen x\right)' = \cos x$ y $\left(\cos x\right)' = -\sen x$. Las que empiezan con «co» llevan signo menos.`,
        r`Deriva término a término: el coeficiente se queda, la trigonométrica se cambia por su derivada y las potencias de $x$ se derivan con la regla de la potencia.`,
      ],
      solution: [
        step(r`Estas son las derivadas trigonométricas que se necesitan. Observa que las funciones «co» (coseno, cotangente, cosecante) llevan signo menos.`, alignedRows(used.map(rowOf)), {
          prompt: r`¿Cuál es la derivada de $${TRIG[tricky].tex}$?`,
          answer: ans.expr(dSignedEx(tricky), { domain: TRIG_DOMAIN }),
        }),
        step(r`Deriva término a término: el coeficiente se queda multiplicando.`, alignedRows(rows)),
        step(r`Junta los resultados (sin los términos que valen cero).`, r`f'(x) = ${itemsTex(dItems)}`),
      ],
    };
  }
  throw new Error('basicas: no se pudo generar');
}

/* -------------------------------------------------------------------------- */
/*  Variante 2: productos                                                      */
/* -------------------------------------------------------------------------- */

interface Factor {
  tex: string;
  ex: string;
  /** Derivada en LaTeX y en el motor; `unit` indica que vale 1 (se omite al multiplicar). */
  dTex: string;
  dEx: string;
  dUnit: boolean;
  /** Factor común e^x (para agrupar). */
  isExp?: boolean;
}

function otherFactor(rng: Rng, level: Level): Factor {
  const pick = level === 1 ? 'pow' : level === 2 ? rng.pick(['pow', 'poly', 'exp', 'pow']) : rng.pick(['pow', 'poly', 'exp', 'rad', 'rad']);
  if (pick === 'exp') return { tex: 'e^{x}', ex: 'e^x', dTex: 'e^{x}', dEx: 'e^x', dUnit: false, isExp: true };
  if (pick === 'rad') return { tex: String.raw`\sqrt{x}`, ex: 'sqrt(x)', dTex: String.raw`\frac{1}{2\sqrt{x}}`, dEx: '1/(2*sqrt(x))', dUnit: false };
  let list: PT[];
  if (pick === 'poly') {
    list = rng.bool() ? [pt(1, 2), pt(rng.intNZ(-5, 5), 0)] : [pt(rng.int(1, 4), 1), pt(rng.intNZ(-5, 5), 0)];
  } else {
    const n = rng.int(1, level === 1 ? 3 : 4);
    list = [pt(rng.int(1, 4), n)];
  }
  const d = dList(list);
  const unit = d.length === 1 && d[0].p.isZero() && d[0].c.equals(1);
  return { tex: parTex(list), ex: `(${sumEx(list)})`, dTex: unit ? '1' : parTex(d), dEx: `(${sumEx(d)})`, dUnit: unit };
}

/** Producto de dos piezas LaTeX, omitiendo un factor 1. */
const joinTex = (a: string, b: string): string => (a === '1' ? b : `${a}${b}`);

function producto(rng: Rng, level: Level): Problem {
  const kinds: Kind[] = level === 1 ? ['sin', 'cos'] : level === 2 ? ['sin', 'cos', 'tan', 'sec'] : ['sin', 'cos', 'tan', 'cot', 'sec', 'csc'];
  const k = rng.pick(kinds);
  const T = TRIG[k];
  const A = otherFactor(rng, level);
  const fx = joinTex(A.tex, T.tex);
  const fxEx = `${A.ex}*${T.ex}`;
  // u' v + u v'  con u = A, v = T
  const part1 = joinTex(A.dUnit ? '1' : A.dTex, T.tex);
  const part2 = joinTex(A.tex, T.dTex);
  const res = `${part1} ${T.sign < 0 ? '-' : '+'} ${part2}`;
  const resEx = `${A.dUnit ? '' : `${A.dEx}*`}${T.ex} ${T.sign < 0 ? '-' : '+'} ${A.ex}*${T.dEx}`;
  // forma agrupada para e^x
  const grouped = A.isExp ? r`e^{x}\left(${fmt.terms([[1, T.tex], [T.sign, T.dTex]])}\right)` : null;
  return {
    variant: 'producto',
    statement: rng.pick([r`Usa la regla del producto para derivar $f(x) = ${fx}$.`, r`Deriva $f(x) = ${fx}$.`, r`Halla $f'(x)$ si $f(x) = ${fx}$.`]),
    answer: ans.expr(resEx, { domain: TRIG_DOMAIN }),
    oracle: { kind: 'derivative', f: fxEx },
    seconds: level === 1 ? 70 : level === 2 ? 95 : 130,
    hints: [
      r`Es un producto $u\,v$: $\left(u\,v\right)' = u'\,v + u\,v'$. Recuerda que $\left(${T.tex}\right)' = ${dSigned(k)}$.`,
      r`Deriva cada factor por separado, sustituye en la regla del producto y, si puedes, agrupa o simplifica.`,
    ],
    solution: [
      step(r`Es un producto de dos funciones: $u$ es el primer factor (sin la trigonométrica) y $v = ${T.tex}$.`, r`u = ${A.tex}, \qquad v = ${T.tex}`),
      step(r`Deriva cada factor. La derivada ${NAME[k]} es $${dSigned(k)}$.`, r`u' = ${A.dTex}, \qquad v' = ${dSigned(k)}`, {
        prompt: r`¿Cuál es la derivada de $${T.tex}$?`,
        answer: ans.expr(dSignedEx(k), { domain: TRIG_DOMAIN }),
      }),
      step(r`Aplica la regla del producto: $u'v + uv'$.`, r`f'(x) = ${joinTex(A.dUnit ? '1' : A.dTex, T.tex)} ${T.sign < 0 ? '-' : '+'} ${joinTex(A.tex, T.dTex)}`),
      ...(grouped ? [step(r`Como $e^{x}$ aparece en los dos sumandos, sácalo como factor común.`, r`f'(x) = ${grouped}`)] : [step(r`Ese es el resultado; no hay términos semejantes que juntar.`, r`f'(x) = ${res}`)]),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 3: cocientes                                                      */
/* -------------------------------------------------------------------------- */

interface Fam {
  fTex: string;
  fEx: string;
  uTex: string;
  vTex: string;
  duTex: string;
  dvTex: string;
  duAns: string;
  setup: string;
  mid?: { text: string; math: string };
  resTex: string;
  resEx: string;
}

function quotientFamily(rng: Rng, level: Level): Fam {
  const kind = level === 1 ? 'Q1' : level === 2 ? rng.pick(['Q1', 'Q2', 'Q3', 'Q4', 'Q1']) : rng.pick(['Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q7']);
  const kPool: Kind[] = level === 1 ? ['sin', 'cos'] : level === 2 ? ['sin', 'cos', 'tan'] : ['sin', 'cos', 'tan', 'cot', 'sec'];
  const k = rng.pick(kPool);
  const T = TRIG[k];
  const dS = dSigned(k);
  const dSEx = dSignedEx(k);
  if (kind === 'Q1') {
    // T / x^n
    const n = rng.int(1, level === 1 ? 2 : 3);
    const xn = powTex(f(n));
    const xm1 = n === 1 ? '' : powTex(f(n - 1));
    const dv = fmt.coef(n, xm1);
    const num = fmt.terms([[T.sign, `x${T.dTex}`], [-n, T.tex]]);
    return {
      fTex: r`\frac{${T.tex}}{${xn}}`,
      fEx: `${T.ex}/${n === 1 ? 'x' : `x^${n}`}`,
      uTex: T.tex,
      vTex: xn,
      duTex: dS,
      dvTex: dv,
      duAns: dSEx,
      setup: n === 1 ? r`\frac{${wrapTex(dS)}\cdot x - ${T.tex}\cdot 1}{x^{2}}` : r`\frac{${wrapTex(dS)}\cdot ${xn} - ${T.tex}\cdot ${dv}}{\left(${xn}\right)^{2}}`,
      mid:
        n === 1
          ? undefined
          : {
              text: r`Saca el factor común $${xm1}$ del numerador y simplifica con el denominador $\left(${xn}\right)^{2} = x^{${2 * n}}$.`,
              math: r`\frac{${xm1}\left(${num}\right)}{x^{${2 * n}}} = \frac{${num}}{x^{${n + 1}}}`,
            },
      resTex: r`\frac{${num}}{x^{${n + 1}}}`,
      resEx: `(${ex.terms([[T.sign, `x*${T.dEx}`], [-n, T.ex]])})/x^${n + 1}`,
    };
  }
  if (kind === 'Q2') {
    // x^n / T  (T = sin, cos o tan)
    const kk: Kind = rng.pick<Kind>(level === 2 ? ['sin', 'cos'] : ['sin', 'cos', 'tan']);
    const TT = TRIG[kk];
    const n = rng.int(1, 3);
    const xn = powTex(f(n));
    const xm1 = n === 1 ? '' : powTex(f(n - 1));
    const dxn = fmt.coef(n, xm1);
    const den = `${TT.tex.replace(/ x$/, '')}^{2}x`;
    const num = fmt.terms([[n, `${xm1}${TT.tex}`], [-TT.sign, `x^{${n}}${TT.dTex}`]].map(([c, b]) => [c as number, (b as string).replace('x^{1}', 'x')] as [number, string]));
    return {
      fTex: r`\frac{${xn}}{${TT.tex}}`,
      fEx: `${n === 1 ? 'x' : `x^${n}`}/${TT.ex}`,
      uTex: xn,
      vTex: TT.tex,
      duTex: dxn,
      dvTex: dSigned(kk),
      duAns: ex.coef(n, n === 1 ? '' : powEx(f(n - 1))),
      setup: r`\frac{${dxn}\cdot ${TT.tex} - ${xn}\cdot ${wrapTex(dSigned(kk))}}{\left(${TT.tex}\right)^{2}}`,
      resTex: r`\frac{${num}}{${den}}`,
      resEx: `(${ex.terms([[n, `${n === 1 ? '' : `${powEx(f(n - 1))}*`}${TT.ex}`], [-TT.sign, `${n === 1 ? 'x' : `x^${n}`}*${TT.dEx}`]])})/${TT.ex}^2`,
    };
  }
  if (kind === 'Q3') {
    // e^x / T
    const kk: Kind = rng.pick<Kind>(['sin', 'cos', 'tan']);
    const TT = TRIG[kk];
    const inner = fmt.terms([[1, TT.tex], [-TT.sign, TT.dTex]]);
    const den = `${TT.tex.replace(/ x$/, '')}^{2}x`;
    return {
      fTex: r`\frac{e^{x}}{${TT.tex}}`,
      fEx: `e^x/${TT.ex}`,
      uTex: 'e^{x}',
      vTex: TT.tex,
      duTex: 'e^{x}',
      dvTex: dSigned(kk),
      duAns: 'e^x',
      setup: r`\frac{e^{x}\cdot ${TT.tex} - e^{x}\cdot ${wrapTex(dSigned(kk))}}{\left(${TT.tex}\right)^{2}}`,
      mid: {
        text: r`Saca $e^{x}$ como factor común en el numerador y reduce los signos.`,
        math: r`\frac{e^{x}\left[${TT.tex} - ${wrapTex(dSigned(kk))}\right]}{\left(${TT.tex}\right)^{2}} = \frac{e^{x}\left(${inner}\right)}{${den}}`,
      },
      resTex: r`\frac{e^{x}\left(${inner}\right)}{${den}}`,
      resEx: `e^x*(${ex.terms([[1, TT.ex], [-TT.sign, TT.dEx]])})/${TT.ex}^2`,
    };
  }
  if (kind === 'Q4') {
    // T / e^x
    const kk: Kind = rng.pick<Kind>(['sin', 'cos', 'tan', 'sec']);
    const TT = TRIG[kk];
    const num = fmt.terms([[TT.sign, TT.dTex], [-1, TT.tex]]);
    return {
      fTex: r`\frac{${TT.tex}}{e^{x}}`,
      fEx: `${TT.ex}/e^x`,
      uTex: TT.tex,
      vTex: 'e^{x}',
      duTex: dSigned(kk),
      dvTex: 'e^{x}',
      duAns: dSignedEx(kk),
      setup: r`\frac{${wrapTex(dSigned(kk))}\cdot e^{x} - ${TT.tex}\cdot e^{x}}{\left(e^{x}\right)^{2}}`,
      mid: {
        text: r`Saca $e^{x}$ como factor común en el numerador y simplifica $\frac{e^{x}}{\left(e^{x}\right)^{2}} = \frac{1}{e^{x}}$.`,
        math: r`\frac{e^{x}\left[${wrapTex(dSigned(kk))} - ${TT.tex}\right]}{\left(e^{x}\right)^{2}} = \frac{${num}}{e^{x}}`,
      },
      resTex: r`\frac{${num}}{e^{x}}`,
      resEx: `(${ex.terms([[TT.sign, TT.dEx], [-1, TT.ex]])})/e^x`,
    };
  }
  if (kind === 'Q5') {
    // sen x / (1 + cos x)
    return {
      fTex: r`\frac{\sen x}{1 + \cos x}`,
      fEx: 'sin(x)/(1 + cos(x))',
      uTex: String.raw`\sen x`,
      vTex: String.raw`1 + \cos x`,
      duTex: String.raw`\cos x`,
      dvTex: String.raw`-\sen x`,
      duAns: 'cos(x)',
      setup: r`\frac{\cos x\left(1 + \cos x\right) - \sen x\left(-\sen x\right)}{\left(1 + \cos x\right)^{2}}`,
      mid: {
        text: r`Desarrolla el numerador y usa la identidad $\sen^{2}x + \cos^{2}x = 1$; después cancela un factor $1 + \cos x$ con el denominador.`,
        math: r`\frac{\cos x + \cos^{2}x + \sen^{2}x}{\left(1 + \cos x\right)^{2}} = \frac{\cos x + 1}{\left(1 + \cos x\right)^{2}} = \frac{1}{1 + \cos x}`,
      },
      resTex: r`\frac{1}{1 + \cos x}`,
      resEx: '1/(1 + cos(x))',
    };
  }
  // Q7: cos x / (1 - sen x)
  return {
    fTex: r`\frac{\cos x}{1 - \sen x}`,
    fEx: 'cos(x)/(1 - sin(x))',
    uTex: String.raw`\cos x`,
    vTex: String.raw`1 - \sen x`,
    duTex: String.raw`-\sen x`,
    dvTex: String.raw`-\cos x`,
    duAns: '-sin(x)',
    setup: r`\frac{\left(-\sen x\right)\left(1 - \sen x\right) - \cos x\left(-\cos x\right)}{\left(1 - \sen x\right)^{2}}`,
    mid: {
      text: r`Desarrolla el numerador y usa la identidad $\sen^{2}x + \cos^{2}x = 1$; después cancela un factor $1 - \sen x$ con el denominador.`,
      math: r`\frac{-\sen x + \sen^{2}x + \cos^{2}x}{\left(1 - \sen x\right)^{2}} = \frac{1 - \sen x}{\left(1 - \sen x\right)^{2}} = \frac{1}{1 - \sen x}`,
    },
    resTex: r`\frac{1}{1 - \sen x}`,
    resEx: '1/(1 - sin(x))',
  };
}

function cociente(rng: Rng, level: Level): Problem {
  const fam = quotientFamily(rng, level);
  return {
    variant: 'cociente',
    statement: rng.pick([r`Usa la regla del cociente para derivar $f(x) = ${fam.fTex}$.`, r`Deriva $f(x) = ${fam.fTex}$.`, r`Halla $f'(x)$ si $f(x) = ${fam.fTex}$.`]),
    answer: ans.expr(fam.resEx, { domain: TRIG_DOMAIN }),
    oracle: { kind: 'derivative', f: fam.fEx },
    seconds: level === 1 ? 90 : level === 2 ? 120 : 160,
    hints: [
      r`Regla del cociente: $\left(\dfrac{u}{v}\right)' = \dfrac{u'\,v - u\,v'}{v^{2}}$. Recuerda las derivadas trigonométricas: $\left(\sen x\right)' = \cos x$, $\left(\cos x\right)' = -\sen x$, $\left(\tan x\right)' = \sec^{2}x$.`,
      r`Después de sustituir, busca un factor común en el numerador o una identidad ($\sen^{2}x + \cos^{2}x = 1$) para simplificar.`,
    ],
    solution: [
      step(r`Es un cociente. Llama $u$ al numerador y $v$ al denominador.`, r`u = ${fam.uTex}, \qquad v = ${fam.vTex}`),
      step(r`Deriva cada uno por separado.`, r`u' = ${fam.duTex}, \qquad v' = ${fam.dvTex}`, {
        prompt: r`¿Cuál es $u'$?`,
        answer: ans.expr(fam.duAns, { domain: TRIG_DOMAIN }),
      }),
      step(r`Aplica la regla del cociente: $\dfrac{u'v - uv'}{v^{2}}$.`, r`f'(x) = ${fam.setup}`),
      ...(fam.mid ? [step(fam.mid.text, fam.mid.math)] : []),
      step(r`Escribe el resultado simplificado.`, r`f'(x) = ${fam.resTex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Variante 4: valor de la derivada en un punto (valores exactos)             */
/* -------------------------------------------------------------------------- */

/** Número r + s·√k. */
interface Q {
  r: Frac;
  s: Frac;
}
const qmul = (a: Q, b: Q, k: number): Q => ({ r: a.r.mul(b.r).add(a.s.mul(b.s).mul(k)), s: a.r.mul(b.s).add(a.s.mul(b.r)) });
const q = (rr: Num2, ss: Num2): Q => ({ r: toF(rr), s: toF(ss) });
type Num2 = number | [number, number];
const toF = (x: Num2): Frac => (Array.isArray(x) ? f(x[0], x[1]) : f(x));

/** Valores de las seis funciones en π/6, π/4, π/3 como r + s√k. */
const VALUES: Record<number, { k: number; v: Record<Kind, Q> }> = {
  6: {
    k: 3,
    v: {
      sin: q([1, 2], 0),
      cos: q(0, [1, 2]),
      tan: q(0, [1, 3]),
      cot: q(0, 1),
      sec: q(0, [2, 3]),
      csc: q(2, 0),
    },
  },
  4: {
    k: 2,
    v: {
      sin: q(0, [1, 2]),
      cos: q(0, [1, 2]),
      tan: q(1, 0),
      cot: q(1, 0),
      sec: q(0, 1),
      csc: q(0, 1),
    },
  },
  3: {
    k: 3,
    v: {
      sin: q(0, [1, 2]),
      cos: q([1, 2], 0),
      tan: q(0, 1),
      cot: q(0, [1, 3]),
      sec: q(2, 0),
      csc: q(0, [2, 3]),
    },
  },
};

/** Valor de T'(θ) como r + s√k. */
function dValue(kind: Kind, den: number): Q {
  const { k, v } = VALUES[den];
  const m = (a: Kind, b: Kind): Q => qmul(v[a], v[b], k);
  switch (kind) {
    case 'sin':
      return v.cos;
    case 'cos':
      return { r: v.sin.r.neg(), s: v.sin.s.neg() };
    case 'tan':
      return m('sec', 'sec');
    case 'cot': {
      const t = m('csc', 'csc');
      return { r: t.r.neg(), s: t.s.neg() };
    }
    case 'sec':
      return m('sec', 'tan');
    default: {
      const t = m('csc', 'cot');
      return { r: t.r.neg(), s: t.s.neg() };
    }
  }
}

/** r + s√k con la raíz sobre la fracción: \frac{3\sqrt{2}}{2}. */
function qTex(v: Q, k: number): string {
  const a = v.s.abs();
  const piece = a.isInt() ? fmt.coef(a.n, String.raw`\sqrt{${k}}`) : String.raw`\frac{${a.n === 1 ? '' : a.n}\sqrt{${k}}}{${a.d}}`;
  if (v.s.isZero()) return fmt.num(v.r);
  if (v.r.isZero()) return `${v.s.sign() < 0 ? '-' : ''}${piece}`;
  return `${fmt.num(v.r)} ${v.s.sign() < 0 ? '-' : '+'} ${piece}`;
}
const qEx = (v: Q, k: number): string => ex.terms([[v.r, ''], [v.s, `sqrt(${k})`]]);
const qAns = (v: Q, k: number) => (v.s.isZero() ? ans.frac(v.r) : ans.exact(qEx(v, k)));

function enUnPunto(rng: Rng, level: Level): Problem {
  if (level === 3 && rng.bool(0.5)) return enUnPuntoPi(rng);
  const pool: Kind[] = level === 1 ? ['sin', 'cos'] : level === 2 ? ['sin', 'cos', 'tan', 'sec'] : ['sin', 'cos', 'tan', 'cot', 'sec', 'csc'];
  for (let i = 0; i < 100; i++) {
    const kind = rng.pick(pool);
    const den = rng.pick([6, 4, 3]);
    const { k } = VALUES[den];
    const c = level === 3 && rng.bool(0.3) ? rng.pick([f(1, 2), f(-3, 2), f(2, 3)]) : f(randCoef(rng, level === 1 ? 5 : 4));
    const d = f(randCoef(rng, 5));
    const dv = dValue(kind, den);
    const value: Q = { r: c.mul(dv.r).add(d), s: c.mul(dv.s) };
    if (value.r.isZero() && value.s.isZero()) continue;
    const T = TRIG[kind];
    const thetaTex = fmt.pi(1, den);
    const fx = fmt.terms([[c, T.tex], [d, 'x']]);
    const ordered = rng.bool(0.5) ? fx : fmt.terms([[d, 'x'], [c, T.tex]]);
    const fxEx = ex.terms([[c, T.ex], [d, 'x']]);
    const theta = Math.PI / den;
    const dExpr = toExpr(diff(fxEx, 'x'));
    // los valores trigonométricos que aparecen en f'(θ)
    const needed: Kind[] = kind === 'sin' ? ['cos'] : kind === 'cos' ? ['sin'] : kind === 'tan' ? ['sec'] : kind === 'cot' ? ['csc'] : kind === 'sec' ? ['sec', 'tan'] : ['csc', 'cot'];
    const rows = needed.map((nk): [string, string] => [String.raw`${TRIG[nk].tex.replace(' x', '')}\frac{\pi}{${den}}`, qTex(VALUES[den].v[nk], k)]);
    const val = (nk: Kind): string => {
      const v = VALUES[den].v[nk];
      const s = qTex(v, k);
      return v.r.isInt() && v.s.isZero() ? s : String.raw`\left(${s}\right)`;
    };
    const dBody =
      kind === 'sin'
        ? val('cos')
        : kind === 'cos'
          ? val('sin')
          : kind === 'tan'
            ? `${val('sec')}^{2}`
            : kind === 'cot'
              ? `${val('csc')}^{2}`
              : kind === 'sec'
                ? String.raw`${val('sec')}\cdot ${val('tan')}`
                : String.raw`${val('csc')}\cdot ${val('cot')}`;
    const substituted = fmt.terms([[c.mul(T.sign), dBody], [d, '']]);
    return {
      variant: 'en-un-punto',
      statement: r`Si $f(x) = ${ordered}$, calcula $f'\left(${thetaTex}\right)$. Da el valor exacto (con radicales si hace falta, sin decimales).`,
      answer: qAns(value, k),
      oracle: { kind: 'value', expr: dExpr, at: { x: theta } },
      seconds: level === 1 ? 90 : 120,
      hints: [
        r`Primero encuentra $f'(x)$: la derivada de $${T.tex}$ es $${dSigned(kind)}$ y la de $${fmt.coef(d, 'x')}$ es $${fmt.num(d)}$.`,
        r`Sustituye $x = ${thetaTex}$ con los valores exactos que ya conoces del círculo unitario y simplifica los radicales.`,
      ],
      solution: [
        step(r`Deriva término a término.`, r`f'(x) = ${fmt.terms([[c.mul(T.sign), T.dTex], [d, '']])}`),
        step(r`Sustituye $x = ${thetaTex}$ y busca los valores exactos que necesitas.`, alignedRows(rows), {
          prompt: r`¿Cuánto vale $${rows[0][0]}$? (valor exacto)`,
          answer: qAns(VALUES[den].v[needed[0]], k),
        }),
        step(r`Sustituye en $f'(x)$, calcula y simplifica los radicales.`, r`f'\left(${thetaTex}\right) = ${substituted} = ${qTex(value, k)}`),
      ],
    };
  }
  throw new Error('trigonometricas/en-un-punto: no se pudo generar');
}

/** f(x) = x·sen x o x·cos x en múltiplos de π/2. */
function enUnPuntoPi(rng: Rng): Problem {
  const kind = rng.pick<Kind>(['sin', 'cos']);
  const T = TRIG[kind];
  const m = rng.pick([1, 2, 4]); // θ = mπ/2
  const tv = kind === 'sin' ? [1, 0, 0][[1, 2, 4].indexOf(m)] : [0, -1, 1][[1, 2, 4].indexOf(m)]; // T(θ)
  const dtv = kind === 'sin' ? [0, -1, 1][[1, 2, 4].indexOf(m)] : -[1, 0, 0][[1, 2, 4].indexOf(m)]; // T'(θ)
  const rr = f(tv);
  const p = f(m, 2).mul(dtv);
  const thetaTex = fmt.pi(m, 2);
  const fxEx = `x*${T.ex}`;
  const valueTex = fmt.terms([[rr, ''], [p, String.raw`\pi`]]);
  const theta = (m * Math.PI) / 2;
  return {
    variant: 'en-un-punto',
    statement: r`Si $f(x) = x\,${T.tex}$, calcula $f'\left(${thetaTex}\right)$. Da el valor exacto (usa pi en la respuesta, sin decimales).`,
    answer: p.isZero() ? ans.frac(rr) : ans.exact(ex.terms([[rr, ''], [p, 'pi']])),
    oracle: { kind: 'value', expr: toExpr(diff(fxEx, 'x')), at: { x: theta } },
    seconds: 110,
    hints: [
      r`Es un producto $u\,v$ con $u = x$ y $v = ${T.tex}$: $f'(x) = u'v + uv'$.`,
      r`Sustituye $x = ${thetaTex}$ y usa los valores del círculo unitario: $\sen\frac{\pi}{2} = 1$, $\cos\frac{\pi}{2} = 0$, $\sen\pi = 0$, $\cos\pi = -1$, $\sen 2\pi = 0$, $\cos 2\pi = 1$.`,
    ],
    solution: [
      step(r`Aplica la regla del producto con $u = x$ y $v = ${T.tex}$.`, r`f'(x) = 1\cdot ${T.tex} + x\left(${dSigned(kind)}\right) = ${T.tex} ${T.sign < 0 ? '-' : '+'} x${T.dTex}`),
      step(
        r`Evalúa $${T.tex.replace(' x', '')}$ y su derivada en $x = ${thetaTex}$.`,
        alignedRows([
          [String.raw`${T.tex.replace(' x', '')}\left(${thetaTex}\right)`, fmt.num(tv)],
          [String.raw`${T.dTex.replace(' x', '')}\left(${thetaTex}\right)`, fmt.num(T.sign < 0 ? -dtv : dtv)],
        ]),
        { prompt: r`¿Cuánto vale $${T.tex.replace(' x', '')}\left(${thetaTex}\right)$?`, answer: ans.frac(f(tv)) },
      ),
      step(r`Sustituye y simplifica.`, r`f'\left(${thetaTex}\right) = ${valueTex}`),
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  Tema                                                                       */
/* -------------------------------------------------------------------------- */

export default defineTopic({
  id: 'reglas-derivacion/trigonometricas',

  lesson: {
    intro: r`Las derivadas de las seis funciones trigonométricas nacen de dos: $\left(\sen x\right)' = \cos x$ y $\left(\cos x\right)' = -\sen x$. Las otras cuatro se obtienen con la regla del cociente. Un patrón ayuda a recordarlas: las funciones «co» (coseno, cotangente, cosecante) tienen derivada con signo menos. Aquí $x$ está en **radianes** y el argumento es simplemente $x$; con ellas, el producto y el cociente puedes derivar combinaciones como $x^{2}\sen x$ o $\frac{\cos x}{x}$.`,

    visual: {
      text: r`En la gráfica, la curva \azul{azul} es $\sen x$ y la \rojo{roja} es su derivada $\cos x$. En $x = 0$ la tangente del seno sube con pendiente $1$, que es justo la altura de la roja; en $x = \frac{\pi}{2}$ el seno llega a su máximo, la tangente es horizontal y la roja vale $0$.

En la tabla están las seis derivadas. Las tres funciones «co» tienen el signo menos, resaltado en \rojo{rojo}.`,
      figures: [
        {
          figure: graph({
            x: [-6.5, 6.5],
            y: [-1.6, 1.6],
            piTicks: true,
            fns: [
              { expr: 'sin(x)', color: 'azul', label: r`\sen x` },
              { expr: 'cos(x)', color: 'rojo', label: r`\cos x` },
            ],
            points: [
              { x: 0, y: 0, color: 'azul' },
              { x: 0, y: 1, color: 'rojo' },
              { x: 'pi/2', y: 1, color: 'azul' },
              { x: 'pi/2', y: 0, color: 'rojo' },
            ],
            alt: 'Curva azul del seno y curva roja del coseno, que es su derivada. En equis igual a cero el seno vale cero y el coseno vale uno; en equis igual a pi medios el seno llega a su máximo y el coseno vale cero.',
          }),
          caption: r`La altura de $\cos x$ (roja) es la pendiente de $\sen x$ (azul): $1$ en $x = 0$ y $0$ en $x = \frac{\pi}{2}$.`,
        },
        {
          figure: table({
            headers: [r`$f(x)$`, r`$f'(x)$`],
            rows: [
              [r`$\sen x$`, r`$\cos x$`],
              [r`$\cos x$`, r`$\rojo{-}\sen x$`],
              [r`$\tan x$`, r`$\sec^{2}x$`],
              [r`$\cot x$`, r`$\rojo{-}\csc^{2}x$`],
              [r`$\sec x$`, r`$\sec x\tan x$`],
              [r`$\csc x$`, r`$\rojo{-}\csc x\cot x$`],
            ],
            alt: 'Tabla con las seis funciones trigonométricas y sus derivadas. Las derivadas de coseno, cotangente y cosecante llevan signo menos.',
          }),
          caption: r`Las funciones «co» (coseno, cotangente, cosecante) tienen derivada con signo \rojo{menos}.`,
        },
      ],
    },

    auditory: {
      script:
        'Hay seis funciones trigonométricas y seis derivadas. Empieza por las dos principales. La derivada del seno es el coseno. Y la derivada del coseno es menos el seno: ojo con el signo menos. ' +
        'Las otras cuatro salen de ahí. La derivada de la tangente es secante al cuadrado. La derivada de la cotangente es menos cosecante al cuadrado. ' +
        'La derivada de la secante es secante por tangente. Y la derivada de la cosecante es menos cosecante por cotangente. ' +
        'Para no confundirte, fíjate en un patrón: las funciones cuyo nombre empieza con co, es decir, coseno, cotangente y cosecante, tienen derivada con signo menos. ' +
        'Y cuando las combines con un producto o un cociente, deriva la parte trigonométrica con esta lista y aplica la regla de siempre. ' +
        'Una última advertencia: todo esto vale cuando el ángulo se mide en radianes.',
      mnemonic: 'Si empieza con «co», la derivada lleva signo menos: coseno, cotangente, cosecante.',
      selfTalk: '¿Cómo le explicarías en voz alta a un compañero la regla para saber cuándo la derivada de una trigonométrica lleva signo menos?',
    },

    reading: {
      text: r`**Derivadas trigonométricas.** Para $x$ en radianes y en los puntos donde cada función está definida,

$$\frac{d}{dx}\sen x = \cos x, \qquad \frac{d}{dx}\cos x = -\sen x,$$

$$\frac{d}{dx}\tan x = \sec^{2}x, \qquad \frac{d}{dx}\cot x = -\csc^{2}x,$$

$$\frac{d}{dx}\sec x = \sec x\tan x, \qquad \frac{d}{dx}\csc x = -\csc x\cot x.$$

Las cuatro últimas se deducen de las dos primeras con la regla del cociente; por ejemplo, $\left(\tan x\right)' = \frac{\cos x\cos x + \sen x\sen x}{\cos^{2}x} = \sec^{2}x$.

**Procedimiento.**

1. Identifica los términos y, en cada producto o cociente, qué factor es trigonométrico.
2. Deriva cada función trigonométrica con la lista anterior (los coeficientes se conservan).
3. Si hay un producto o un cociente, aplica $u'v + uv'$ o $\frac{u'v - uv'}{v^{2}}$.
4. Simplifica: saca factor común o usa $\sen^{2}x + \cos^{2}x = 1$.

**Notas.**

- Las fórmulas son válidas **en radianes**; en grados cambian por un factor constante.
- Las derivadas con $\tan x$, $\sec x$, $\cot x$ y $\csc x$ existen solo donde estas funciones están definidas.
- Aquí el argumento es $x$; con argumentos como $2x$ o $x^{2}$ hace falta la regla de la cadena.`,
      terms: [
        { term: 'Radianes', def: r`Unidad de ángulo con la que valen las fórmulas de derivación: $180^\circ = \pi$ radianes.` },
        { term: 'Funciones «co»', def: r`Coseno, cotangente y cosecante: sus derivadas llevan signo menos.` },
      ],
    },

    kinesthetic: {
      activity: r`Mueve el deslizador $a$ para elegir un punto sobre la curva azul $\sen x$ y observa la tangente verde. **Predice** antes de mover: en $a = 0$, ¿la pendiente será positiva, negativa o cero? Compara siempre la pendiente de la tangente con la altura de la curva roja $\cos a$. Después busca valores de $a$ donde la tangente sea horizontal y valores donde la pendiente sea $-1$. ¿Qué valor de $\cos a$ ves en cada caso?`,
      explore: {
        params: [{ name: 'a', label: 'a', min: -2 * Math.PI, max: 2 * Math.PI, step: Math.PI / 6, value: 0 }],
        graph: graph({
          x: [-6.5, 6.5],
          y: [-1.6, 1.6],
          piTicks: true,
          fns: [
            { expr: 'sin(x)', color: 'azul', label: r`\sen x` },
            { expr: 'cos(x)', color: 'rojo', label: r`\cos x` },
            { expr: 'cos(a)*(x - a) + sin(a)', color: 'verde', dashed: true },
          ],
          points: [
            { x: 'a', y: 'sin(a)', color: 'azul' },
            { x: 'a', y: 'cos(a)', color: 'rojo' },
          ],
          alt: 'Curva azul del seno, curva roja del coseno y una recta tangente verde punteada al seno en el punto de abscisa a. Un punto rojo marca la altura del coseno en ese mismo valor.',
        }),
        readouts: [
          { label: r`Altura del seno, $\sen a$`, expr: 'sin(a)', decimals: 3 },
          { label: r`Pendiente de la tangente (altura de $\cos a$)`, expr: 'cos(a)', decimals: 3 },
        ],
        prompt: r`Mueve $a$: la pendiente de la tangente \verde{verde} al seno siempre es la altura del punto \rojo{rojo} sobre el coseno.`,
      },
    },

    formulas: [
      r`\frac{d}{dx}\sen x = \cos x \qquad \frac{d}{dx}\cos x = -\sen x`,
      r`\frac{d}{dx}\tan x = \sec^{2}x`,
      r`\frac{d}{dx}\sec x = \sec x\tan x`,
      r`\frac{d}{dx}\cot x = -\csc^{2}x`,
      r`\frac{d}{dx}\csc x = -\csc x\cot x`,
    ],

    mistakes: [
      {
        wrong: r`$\left(\cos x\right)' = \sen x$`,
        right: r`$\left(\cos x\right)' = -\sen x$`,
        why: r`Se olvida el signo menos. Revisa en la gráfica: cerca de $x = 0$ el coseno baja, así que su derivada es negativa donde $\sen x > 0$.`,
      },
      {
        wrong: r`$\left(\sec x\right)' = \sec^{2}x$`,
        right: r`$\left(\sec x\right)' = \sec x\tan x$`,
        why: r`Se confunde con la derivada de la tangente. $\sec^{2}x$ es la derivada de $\tan x$; la de $\sec x$ lleva el producto $\sec x\tan x$.`,
      },
      {
        wrong: r`$\left(\sen x\cos x\right)' = \cos x\cdot\left(-\sen x\right)$`,
        right: r`$\left(\sen x\cos x\right)' = \cos x\cos x + \sen x\left(-\sen x\right) = \cos^{2}x - \sen^{2}x$`,
        why: r`La derivada de un producto no es el producto de las derivadas: hay que usar $u'v + uv'$.`,
      },
    ],

    realWorld: r`Las ondas (sonido, luz, corriente alterna) se modelan con senos y cosenos. Si la posición de una masa en un resorte es $\sen t$, su velocidad es $\cos t$, y su aceleración $-\sen t$: es la misma onda desfasada.`,
  },

  variants: [...VARIANTS],

  generate(rng, { level, variant }) {
    const v = (variant as Variant | undefined) ?? rng.pick([...VARIANTS]);
    switch (v) {
      case 'producto':
        return producto(rng, level);
      case 'cociente':
        return cociente(rng, level);
      case 'en-un-punto':
        return enUnPunto(rng, level);
      default:
        return basicas(rng, level);
    }
  },
});
