/**
 * Utilidades compartidas por los temas `leyes-exponentes` y `exponentes-cero-negativos`.
 * Modelo: un `Term` es un monomio c·x^a·y^b… con coeficiente racional y exponentes enteros
 * (con signo). Un `Factor` es un término elevado a una potencia n. Una expresión es un cociente
 * de productos de factores. Todo se puede mostrar en LaTeX y en sintaxis del motor.
 */
import { Frac, fmt, r, ans, step, tex } from '@/content/kit';
import type { AnswerSpec, Oracle, Rng, SolutionStep } from '@/core/types';

export type Exps = Record<string, number>;
export interface Term {
  c: Frac;
  e: Exps;
}
export interface Factor {
  t: Term;
  n: number;
}

export const term = (c: number | Frac = 1, e: Exps = {}): Term => ({ c: c instanceof Frac ? c : Frac.of(c), e: { ...e } });
export const fac = (t: Term, n = 1): Factor => ({ t, n });

/** Letras que se pueden usar como variables (sin `e` ni `i`, que el motor reserva). */
export const VAR_LETTERS = ['x', 'y', 'z', 'a', 'b', 'c', 'm', 'n', 'p', 't'] as const;

/* -------------------------------------------------------------------------- */
/*  Aritmética de términos                                                     */
/* -------------------------------------------------------------------------- */

export function powTerm(t: Term, n: number): Term {
  const e: Exps = {};
  for (const [v, k] of Object.entries(t.e)) e[v] = k * n;
  return { c: t.c.pow(n), e };
}

export function mulTerm(a: Term, b: Term): Term {
  const e: Exps = { ...a.e };
  for (const [v, k] of Object.entries(b.e)) e[v] = (e[v] ?? 0) + k;
  return { c: a.c.mul(b.c), e };
}

export function invTerm(a: Term): Term {
  const e: Exps = {};
  for (const [v, k] of Object.entries(a.e)) e[v] = -k;
  return { c: a.c.inv(), e };
}

/** Quita los exponentes cero. */
export function norm(t: Term): Term {
  const e: Exps = {};
  for (const [v, k] of Object.entries(t.e)) if (k !== 0) e[v] = k;
  return { c: t.c, e };
}

/** Valor de Π numer / Π denom (con los exponentes externos aplicados). */
export function evalRatio(numer: Factor[], denom: Factor[]): Term {
  let acc = term(1);
  for (const f of numer) acc = mulTerm(acc, powTerm(f.t, f.n));
  for (const f of denom) acc = mulTerm(acc, invTerm(powTerm(f.t, f.n)));
  return acc;
}

export const sortedVars = (...terms: Term[]): string[] => [...new Set(terms.flatMap((t) => Object.keys(t.e)))].sort();

/* -------------------------------------------------------------------------- */
/*  Sintaxis del motor                                                         */
/* -------------------------------------------------------------------------- */

const piece = (v: string, k: number): string => (k === 1 ? v : k < 0 ? `${v}^(${k})` : `${v}^${k}`);

/**
 * `raw`: tal como se escribe (con exponentes negativos o cero si los hay).
 * `pos`: forma simplificada con exponentes positivos (fracción si hace falta).
 */
export function termExpr(t: Term, mode: 'raw' | 'pos'): string {
  const vars = Object.keys(t.e).sort();
  if (mode === 'raw') {
    const parts = vars.map((v) => piece(v, t.e[v]!));
    if (t.c.isInt()) {
      const n = t.c.n;
      if (parts.length === 0) return String(n);
      const a = Math.abs(n);
      const body = (a === 1 ? parts : [String(a), ...parts]).join('*');
      return n < 0 ? `-${body}` : body;
    }
    return [`(${t.c.toExpr()})`, ...parts].join('*');
  }
  const num = vars.filter((v) => t.e[v]! > 0).map((v) => piece(v, t.e[v]!));
  const den = vars.filter((v) => t.e[v]! < 0).map((v) => piece(v, -t.e[v]!));
  const n = t.c.n;
  const a = Math.abs(n);
  const numStr = num.length === 0 ? String(n) : `${n < 0 ? '-' : ''}${(a === 1 ? num : [String(a), ...num]).join('*')}`;
  const denParts = t.c.d !== 1 ? [String(t.c.d), ...den] : den;
  if (denParts.length === 0) return numStr;
  if (denParts.length === 1) return `${numStr}/${denParts[0]}`;
  return `${numStr}/(${denParts.join('*')})`;
}

export function factorExpr(f: Factor, mode: 'raw' | 'pos'): string {
  const inner = termExpr(f.t, mode);
  return f.n === 1 ? `(${inner})` : `(${inner})^${f.n}`;
}

export function prodExpr(fs: Factor[], mode: 'raw' | 'pos'): string {
  return fs.map((f) => factorExpr(f, mode)).join('*');
}

/** Expresión completa Π numer / Π denom en sintaxis del motor. */
export function ratioExpr(numer: Factor[], denom: Factor[], mode: 'raw' | 'pos' = 'raw'): string {
  const n = prodExpr(numer, mode);
  return denom.length ? `(${n})/(${prodExpr(denom, mode)})` : n;
}

/* -------------------------------------------------------------------------- */
/*  LaTeX                                                                      */
/* -------------------------------------------------------------------------- */

export const termTex = (t: Term, mode: 'raw' | 'pos'): string => tex(termExpr(t, mode));

const isSimple = (f: Factor): boolean => f.n === 1 && f.t.c.equals(1) && Object.keys(f.t.e).length === 1;

function factorTex(f: Factor, mode: 'raw' | 'pos'): string {
  const inner = termTex(f.t, mode);
  if (f.n === 1) return `(${inner})`;
  return inner.includes('\\frac') ? `\\left(${inner}\\right)^{${f.n}}` : `(${inner})^{${f.n}}`;
}

/**
 * Producto de factores. Los monomios de una sola variable sin coeficiente van sin paréntesis y
 * se unen con `\cdot`; los demás factores van entre paréntesis y se pegan: `(3x^{2})(2y)`.
 */
export function prodTex(fs: Factor[], mode: 'raw' | 'pos' = 'raw'): string {
  if (fs.length === 1 && fs[0]!.n === 1) return termTex(fs[0]!.t, mode);
  let out = '';
  fs.forEach((f, i) => {
    const bare = isSimple(f);
    const piece = bare ? termTex(f.t, mode) : factorTex(f, mode);
    if (i > 0) out += bare || isSimple(fs[i - 1]!) ? ' \\cdot ' : '';
    out += piece;
  });
  return out;
}

export function ratioTex(numer: Factor[], denom: Factor[], mode: 'raw' | 'pos' = 'raw'): string {
  const n = prodTex(numer, mode);
  return denom.length ? r`\frac{${n}}{${prodTex(denom, mode)}}` : n;
}

/* -------------------------------------------------------------------------- */
/*  Generador aleatorio de expresiones                                         */
/* -------------------------------------------------------------------------- */

export interface RatioCfg {
  numer: number;
  denom: number;
  nVars: number;
  /** Valor absoluto máximo del exponente de cada variable en cada término. */
  maxExp: number;
  /** Permite exponentes negativos en los términos. */
  signed?: boolean;
  /** Exponentes externos posibles para cada factor (por omisión solo 1). */
  powers?: number[];
  coefMax: number;
  /** Probabilidad de que un término lleve coeficiente distinto de 1. */
  coefChance: number;
  /** Probabilidad de que el coeficiente sea negativo. */
  negChance: number;
  /** 'int': el coeficiente final debe ser entero; 'frac': no entero; 'any'. */
  coefMode: 'int' | 'frac' | 'any';
  /** Exige que todas las variables queden con exponente neto ≥ 1 (sin negativos ni cero). */
  positiveNet: boolean;
  /** Si no se exige positividad: permite que alguna variable quede con exponente 0. */
  allowZero?: boolean;
  /** Variables distintas por término (máximo; por omisión 2). */
  maxVarsPerTerm?: number;
  /** Exige que el enunciado tenga algún exponente negativo escrito (para que repetirlo no valga como respuesta). */
  needNeg?: boolean;
}

export interface Ratio {
  numer: Factor[];
  denom: Factor[];
  result: Term;
}

export function randomRatio(rng: Rng, cfg: RatioCfg): Ratio {
  const pool = rng.pickN(VAR_LETTERS, cfg.nVars);
  const maxV = cfg.maxVarsPerTerm ?? 2;
  for (let attempt = 0; attempt < 3000; attempt++) {
    const makeFactor = (): Factor => {
      const k = Math.min(pool.length, rng.int(1, maxV));
      const vs = rng.pickN(pool, k);
      const e: Exps = {};
      for (const v of vs) {
        const mag = rng.int(1, cfg.maxExp);
        e[v] = cfg.signed ? mag * rng.sign() : mag;
      }
      const n = cfg.powers ? rng.pick(cfg.powers) : 1;
      let c = 1;
      if (rng.bool(cfg.coefChance)) c = rng.int(2, cfg.coefMax);
      if (rng.bool(cfg.negChance)) c = -c;
      if (n < 0) c = 1; // un coeficiente con exponente negativo daría fracciones: se evita
      return fac(term(c, e), n);
    };
    const numer = Array.from({ length: cfg.numer }, makeFactor);
    const denom = Array.from({ length: cfg.denom }, makeFactor);
    if ([...numer, ...denom].some((f) => f.n !== 1 && f.t.c.equals(1) && Object.keys(f.t.e).length === 1 && Math.abs(Object.values(f.t.e)[0]!) === 1)) continue;
    // Un factor externo >1 solo tiene sentido si lo es de verdad en alguno.
    if (cfg.powers && cfg.powers.some((p) => p !== 1) && ![...numer, ...denom].some((f) => f.n !== 1)) continue;
    if (cfg.needNeg && ![...numer, ...denom].some((f) => f.n < 0 || Object.values(f.t.e).some((k) => k < 0))) continue;
    // Un coeficiente en el denominador de una potencia complica sin aportar: se evita elevar coeficientes grandes.
    const res = norm(evalRatio(numer, denom));
    const vars = sortedVars(evalRatio(numer, denom));
    if (vars.length === 0) continue;
    if (Object.keys(res.e).length === 0) continue;
    if (cfg.positiveNet && !vars.every((v) => (evalRatio(numer, denom).e[v] ?? 0) >= 1)) continue;
    if (!cfg.positiveNet && !cfg.allowZero && vars.some((v) => evalRatio(numer, denom).e[v] === 0)) continue;
    if (!cfg.positiveNet && cfg.allowZero && vars.filter((v) => evalRatio(numer, denom).e[v] === 0).length > 1) continue;
    if (vars.some((v) => Math.abs(evalRatio(numer, denom).e[v] ?? 0) > 14)) continue;
    if (Math.abs(res.c.n) > 400 || res.c.d > 400) continue;
    // Coeficientes que se cancelan por completo (6 entre 6) no enseñan nada: se evitan.
    if (denom.length > 0 && res.c.abs().equals(1) && [...numer, ...denom].some((f) => Math.abs(f.t.c.n) > 1)) continue;
    if (cfg.coefMode === 'int' && !res.c.isInt()) continue;
    if (cfg.coefMode === 'frac' && res.c.isInt()) continue;
    // Evita coeficientes que se cancelan por completo (1 entre 1…) cuando se pidió coeficiente.
    return { numer, denom, result: res };
  }
  throw new Error('randomRatio: no se encontró una expresión válida');
}

/* -------------------------------------------------------------------------- */
/*  Solución paso a paso                                                       */
/* -------------------------------------------------------------------------- */

/** Suma/resta de exponentes: `3 + 2 - 1`, `-2 + 5 - (-1)`. */
function expSum(items: { v: number; sub: boolean }[]): string {
  let s = '';
  items.forEach((it, i) => {
    if (i === 0) s = it.sub ? `-${fmt.paren(it.v)}` : `${it.v}`;
    else s += it.sub ? ` - ${fmt.paren(it.v)}` : it.v < 0 ? ` - ${-it.v}` : ` + ${it.v}`;
  });
  return s;
}

const coefProduct = (cs: number[]): string => {
  const f = cs.filter((c) => c !== 1);
  if (f.length === 0) return '1';
  return f.length === 1 ? String(f[0]) : f.map((c) => fmt.paren(c)).join(' \\cdot ');
};

const intProduct = (cs: number[]): number => cs.reduce((a, c) => a * c, 1);

/**
 * Pasos para combinar términos ya sin exponentes externos: Π numer / Π denom.
 * `rewrite`: tras sumar/restar exponentes hay que reescribir (exponentes cero o negativos).
 */
export function combineSteps(numer: Term[], denom: Term[], rewrite: boolean): SolutionStep[] {
  const steps: SolutionStep[] = [];
  const all = [...numer, ...denom];
  const vars = sortedVars(...all);
  const cNum = numer.map((t) => t.c.n);
  const cDen = denom.map((t) => t.c.n);
  const nonOne = [...cNum, ...cDen].filter((c) => c !== 1).length;
  const result = evalRatio(
    numer.map((t) => fac(t)),
    denom.map((t) => fac(t)),
  );

  const numC = coefProduct(cNum);
  const denC = coefProduct(cDen);
  const coefHead = denom.length && denC !== '1' ? r`\frac{${numC}}{${denC}}` : numC;

  const expTexOf = (v: string): string => {
    const items: { v: number; sub: boolean }[] = [];
    for (const t of numer) if (t.e[v] !== undefined) items.push({ v: t.e[v]!, sub: false });
    for (const t of denom) if (t.e[v] !== undefined) items.push({ v: t.e[v]!, sub: true });
    return expSum(items);
  };
  const varParts = vars.map((v) => (expTexOf(v) === '1' ? v : `${v}^{${expTexOf(v)}}`)).join(r`\,`);
  const hasProduct = numer.length > 1;
  const hasQuotient = denom.length > 0;
  const law =
    hasProduct && hasQuotient
      ? r`En el producto, las bases iguales **suman** sus exponentes; en el cociente, **restan** los del denominador a los del numerador.`
      : hasQuotient
        ? r`En el cociente, las bases iguales **restan** sus exponentes (numerador menos denominador).`
        : r`En el producto, las bases iguales **suman** sus exponentes.`;

  steps.push(
    step(
      `${nonOne > 0 ? r`Agrupa los coeficientes por un lado y cada variable por otro. ` : r`Agrupa cada variable. `}${law}`,
      nonOne > 0 ? r`${coefHead}\;\cdot\; ${varParts}` : varParts,
    ),
  );

  // Coeficiente (solo si hay una operación que hacer).
  const coefPieces = [...cNum, ...cDen].filter((c) => c !== 1).length;
  if (coefPieces >= 2) {
    const P = intProduct(cNum);
    const Q = intProduct(cDen);
    const chain: string[] = [coefHead];
    const mid = denom.length && Q !== 1 ? r`\frac{${P}}{${Q}}` : `${P}`;
    if (mid !== chain[0]) chain.push(mid);
    const fin = fmt.num(result.c);
    if (fin !== chain[chain.length - 1]) chain.push(fin);
    steps.push(
      step(
        denom.length && Q !== 1
          ? r`Calcula el coeficiente: multiplica los de arriba, multiplica los de abajo y simplifica la fracción.`
          : r`Calcula el coeficiente: multiplica los números (con cuidado con los signos).`,
        chain.join(' = '),
        { prompt: r`¿Cuál es el coeficiente?`, answer: ans.frac(result.c) },
      ),
    );
  }

  // Exponentes.
  const net = evalRatio(numer.map((t) => fac(t)), denom.map((t) => fac(t)));
  const firstVar = vars[0]!;
  const rawNet = termTex(net, 'raw');
  steps.push(
    step(
      rewrite
        ? r`Efectúa las sumas y restas de los exponentes.`
        : coefPieces >= 2
          ? r`Efectúa las operaciones de los exponentes y escribe el resultado junto con el coeficiente.`
          : r`Efectúa las operaciones de los exponentes y escribe el resultado.`,
      rewrite ? rawNet : termTex(net, 'pos'),
      {
        prompt: r`¿Cuál es el exponente de $${firstVar}$ al final?`,
        answer: ans.num(net.e[firstVar] ?? 0),
      },
    ),
  );

  if (rewrite) {
    const zero = vars.filter((v) => net.e[v] === 0);
    const negs = vars.filter((v) => (net.e[v] ?? 0) < 0);
    const parts: string[] = [];
    if (zero.length) parts.push(r`Todo número distinto de cero elevado a la $0$ vale $1$, así que ${zero.map((v) => `$${v}^{0}$`).join(' y ')} ${zero.length > 1 ? 'desaparecen' : 'desaparece'} (valen $1$).`);
    if (negs.length) parts.push(r`Un exponente negativo se vuelve positivo al pasar el factor al otro lado de la barra de fracción: $a^{-k} = \frac{1}{a^{k}}$.`);
    steps.push(step(parts.join(' '), termTex(norm(net), 'pos')));
  }
  return steps;
}

/** Texto y pasos de los exponentes externos (potencias) de una lista de factores. */
export function powerStep(factors: { f: Factor; side: 'num' | 'den' }[]): SolutionStep {
  const raised = factors.filter((x) => x.f.n !== 1);
  const rows = raised.map(({ f }) => {
    const base = termTex(f.t, 'raw');
    const pieces: string[] = [];
    const c = f.t.c;
    if (!c.equals(1)) pieces.push(`${fmt.paren(c.n)}^{${f.n}}`);
    for (const v of Object.keys(f.t.e).sort()) pieces.push(`${v}^{${fmt.paren(f.t.e[v]!)} \\cdot ${fmt.paren(f.n)}}`);
    const out = termTex(powTerm(f.t, f.n), 'raw');
    return r`(${base})^{${f.n}} = ${pieces.join(r`\,`)} = ${out}`;
  });
  const first = raised[0]!;
  const v0 = Object.keys(first.f.t.e).sort()[0]!;
  return step(
    raised.some((x) => !x.f.t.c.equals(1))
      ? r`Primero resuelve cada potencia: eleva el coeficiente a ese exponente y **multiplica** el exponente de cada variable por él (potencia de una potencia).`
      : r`Primero resuelve cada potencia: **multiplica** el exponente de cada variable por el exponente de afuera (potencia de una potencia).`,
    rows.join(r`, \qquad `),
    { prompt: r`En $(${termTex(first.f.t, 'raw')})^{${first.f.n}}$, ¿cuál es el nuevo exponente de $${v0}$?`, answer: ans.num(first.f.t.e[v0]! * first.f.n) },
  );
}

/* -------------------------------------------------------------------------- */
/*  Respuesta por partes (coeficiente y exponentes)                            */
/* -------------------------------------------------------------------------- */

/**
 * Respuesta de un monomio simplificado como coeficiente + un exponente por variable.
 * Se usa en lugar de `ans.expr` porque con una expresión el estudiante podría escribir de nuevo
 * el enunciado (o un producto sin reducir) y recibir «correcto». Las variables con exponente neto
 * negativo quedan «en el denominador»; su exponente se pide en positivo.
 * `orig` es la expresión original (sintaxis del motor): sirve para los oráculos.
 */
export function monomialAnswer(res: Term, orig: string): { answer: AnswerSpec; oracle: Oracle[] } {
  const vars = Object.keys(res.e).sort();
  const hasDen = vars.some((v) => res.e[v]! < 0);
  const parts: [string, ReturnType<typeof ans.num>][] = [];
  const oracle: Oracle[] = [];
  const unit = Object.fromEntries(vars.map((v) => [v, 1]));
  parts.push([r`Coeficiente (número)`, ans.frac(res.c)]);
  oracle.push({ kind: 'value', expr: orig, at: unit, part: 0 });
  vars.forEach((v, i) => {
    const k = res.e[v]!;
    const where = hasDen ? (k > 0 ? ' (arriba)' : ' (abajo)') : '';
    parts.push([r`Exponente de $${v}$${where}`, ans.num(Math.abs(k))]);
    const sign = k < 0 ? '-' : '';
    oracle.push({ kind: 'value', expr: `${sign}log_2((${orig})/(${res.c.toExpr()}))`, at: { ...unit, [v]: 2 }, part: i + 1 });
  });
  return { answer: ans.multi(parts), oracle };
}
