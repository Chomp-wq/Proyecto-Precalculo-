/* Calificación de respuestas (checkAnswer) y utilidades de presentación. */
import type {
  AnswerSpec,
  CheckResult,
  ChoiceAnswer,
  ChoiceOption,
  ComplexAnswer,
  EquationAnswer,
  ErrorKind,
  ExprAnswer,
  IntervalAnswer,
  MatrixAnswer,
  MultiAnswer,
  MultiChoiceAnswer,
  NumberAnswer,
  OrderAnswer,
  PlotAnswer,
  RichText,
  SetAnswer,
  SimpleAnswer,
  StudentAnswer,
  TupleAnswer,
  Verdict,
} from '../types';
import { type Node, walk } from './ast';
import { MathSyntaxError } from './errors';
import { type EquivOpts, closeEnough, compareExpr, makeRng, samplePoints } from './equiv';
import { compile, evalReal, evaluateComplex, variables } from './evaluate';
import { closedFormViolation, ctxFromExact, exprFormViolation, isSum, sumTerms } from './form';
import { intervalsEqual, intervalsSameEndpoints, intervalsToLatex, parseIntervals } from './intervals';
import { formatNumber } from './numeric';
import { type ParseOpts, toNode, tryParse } from './parser';
import { equalOnRelation, sameSolutionSet } from './implicit';
import { analyzeOde } from './ode';
import { toExpr, toLatex } from './print';
import { type Graded, MSG_WRONG, gradeScalar, specialWord, targetFromString } from './scalar';

/* ------------------------------------------------------------------ */
/*  Resultados                                                          */
/* ------------------------------------------------------------------ */

const OK: CheckResult = { verdict: 'correct' };
const withKind = (r: CheckResult, kind?: ErrorKind): CheckResult => (kind ? { ...r, kind } : r);
const wrong = (message: string = MSG_WRONG, kind?: ErrorKind): CheckResult => withKind({ verdict: 'incorrect', message }, kind);
const almost = (message: string, kind?: ErrorKind): CheckResult => withKind({ verdict: 'almost', message }, kind);
const invalid = (message: string): CheckResult => ({ verdict: 'invalid', message });

/** Tipo de un «casi» de forma: decimal aproximado o forma sin terminar. */
const formKind = (message: string): ErrorKind => (message.includes('aproximación') ? 'rounding' : 'form');

function fromGraded(g: Graded): CheckResult {
  if (g.verdict === 'correct') return OK;
  const m = g.message ?? '';
  const kind = g.verdict === 'almost' ? formKind(m) : g.verdict === 'incorrect' && m.includes('revisa el signo') ? 'sign' : undefined;
  return withKind({ verdict: g.verdict, message: g.message }, kind);
}

/** El tipo que comparten todos los elementos, si todos tienen uno y es el mismo. */
export const sharedKind = (kinds: (ErrorKind | undefined)[]): ErrorKind | undefined =>
  kinds.every((k) => k === kinds[0]) ? kinds[0] : undefined;

const uniq = <T,>(xs: T[]): T[] => [...new Set(xs)];
const isStr = (a: unknown): a is string => typeof a === 'string';

function asText(answer: StudentAnswer): string | null {
  return isStr(answer) ? answer : null;
}

/* ------------------------------------------------------------------ */
/*  number                                                              */
/* ------------------------------------------------------------------ */

function checkNumber(spec: NumberAnswer, answer: StudentAnswer): CheckResult {
  const text = asText(answer);
  if (text === null) return invalid('Escribe tu respuesta');
  if (!text.trim()) return invalid('Escribe tu respuesta');
  const sw = specialWord(text);
  if (spec.special) {
    if (sw === spec.special) return OK;
    if (sw) return wrong();
    const r = tryParse(text);
    if (!r.ok) return invalid(r.error.message);
    return wrong();
  }
  if (sw === 'dne') return wrong('Esa no es la respuesta pedida: el resultado es un número.');
  return fromGraded(gradeScalar(text, { value: spec.value, tol: spec.tol, exact: spec.exact, fraction: spec.fraction }));
}

/* ------------------------------------------------------------------ */
/*  expr                                                                */
/* ------------------------------------------------------------------ */

const PARSE_FAIL = 'No pude interpretar tu respuesta';

function parseStudent(text: string, opts?: ParseOpts): { node: Node } | { res: CheckResult } {
  if (!text.trim()) return { res: invalid('Escribe tu respuesta') };
  const r = tryParse(text, opts);
  if (!r.ok) return { res: invalid(r.error.message) };
  return { node: r.node };
}

const unknownVarMsg = (vs: string[]): string =>
  vs.length === 1
    ? `Usaste la variable "${vs[0]}", que no corresponde a este ejercicio.`
    : `Usaste las variables ${vs.map((v) => `"${v}"`).join(', ')}, que no corresponden a este ejercicio.`;

/** Mensaje genérico de una expresión incorrecta (checkProblem puede cambiarlo por uno más concreto). */
export const MSG_NOT_EQUIVALENT = 'Esa expresión no es equivalente a lo que se pide. Revisa tus pasos.';

const DOMAIN_MSG = 'Tu expresión no está definida en todo el dominio (¿falta un valor absoluto?)';

/** La constante de integración que escribió: C, c, K o k, con o sin subíndice (la tecla C₁). */
const integrationConstant = (used: string[], allowed: string[]): string | undefined =>
  used.find((v) => /^[CcKk](_\d+)?$/.test(v) && !allowed.includes(v));

function plusCCheck(spec: ExprAnswer, s: Node, e: Node): CheckResult {
  const eVars = variables(e);
  const allowed = uniq([...eVars, ...(spec.vars ?? [])]).sort();
  const sVars = variables(s);
  const cName = integrationConstant(sVars, allowed);
  const unknown = sVars.filter((v) => v !== cName && !allowed.includes(v));
  if (unknown.length) return wrong(unknownVarMsg(unknown));
  const xvar = allowed.includes('x') ? 'x' : (allowed[0] ?? 'x');
  const others = allowed.filter((v) => v !== xvar);
  const order = [...allowed, '__c'];
  const S = compile(s, cName ? [...allowed, cName] : order);
  const F = compile(e, allowed);
  const xi = allowed.indexOf(xvar);
  const dom = spec.domain?.[xvar];
  // Sin dominio declarado se prueban varios intervalos: arcsen(5x) solo existe cerca de 0 y ln(x - 20), lejos.
  const ranges: [number, number][] = dom ? [dom] : [[0.3, 3], [-3, -0.3], [-1, 1], [-0.2, 0.2], [3, 12], [-12, -3], [12, 60]];
  const rng = makeRng(777);

  let conclusive = false;
  let constant = true;
  let dependsOnC = false;
  const trials = others.length === 0 ? 1 : 3;
  for (let t = 0; t < trials && constant; t++) {
    const base = allowed.map((v) => (v === xvar ? 0 : rng() * 2 + 0.5));
    for (const [lo, hi] of ranges) {
      const ds: number[] = [];
      let mag = 0;
      for (let i = 0; i < 30; i++) {
        const vals = [...base];
        if (xi >= 0) vals[xi] = lo + rng() * (hi - lo);
        const f = F(...vals);
        const sv = S(...vals, 1.7);
        if (!Number.isFinite(f) || !Number.isFinite(sv) || Math.max(Math.abs(f), Math.abs(sv)) > BIG_VALUE) continue;
        ds.push(sv - f);
        mag = Math.max(mag, Math.abs(f), Math.abs(sv));
        if (cName && !dependsOnC && Math.abs(sv - S(...vals, -2.3)) > 1e-6) dependsOnC = true;
      }
      if (ds.length >= 4) {
        conclusive = true;
        if (!ds.every((d) => sameConstant(d, ds[0]!, mag))) constant = false;
        break;
      }
    }
  }
  if (!conclusive || !constant) return wrong();
  if (cName) return dependsOnC ? OK : wrong('Revisa la constante de integración: debe aparecer como + C');
  return almost('Falta la constante de integración + C', 'missing-c');
}

/** Con valores mayores, restar dos expresiones pierde las cifras de la constante (e^{3x} en x = 12 vale 4e15). */
const BIG_VALUE = 1e8;

/** ¿Son la misma constante dos diferencias `S - F`, admitiendo el redondeo propio de restar valores de tamaño `mag`? */
const sameConstant = (a: number, b: number, mag: number): boolean => closeEnough(a, b) || Math.abs(a - b) <= 1e-14 * mag;

/** Función potencial: difiere de la correcta en una constante GLOBAL (todas las variables a la vez). */
function upToConstantCheck(spec: ExprAnswer, s: Node, e: Node): CheckResult {
  const allowed = uniq([...variables(e), ...(spec.vars ?? [])]).sort();
  const sVars = variables(s);
  const cName = integrationConstant(sVars, allowed);
  const unknown = sVars.filter((v) => v !== cName && !allowed.includes(v));
  if (unknown.length) return wrong(unknownVarMsg(unknown));
  const S = compile(s, cName ? [...allowed, cName] : allowed);
  const F = compile(e, allowed);
  const pts = allowed.length === 0 ? [[]] : samplePoints(allowed, { domain: spec.domain }, 90);
  for (const cv of cName ? [1.7, -2.3] : [0]) {
    let first: number | null = null;
    let n = 0;
    let mag = 0;
    for (const p of pts) {
      const f = F(...p);
      const sv = cName ? S(...p, cv) : S(...p);
      if (!Number.isFinite(f) || !Number.isFinite(sv) || Math.max(Math.abs(f), Math.abs(sv)) > BIG_VALUE) continue;
      const d = sv - f;
      mag = Math.max(mag, Math.abs(f), Math.abs(sv));
      n++;
      if (first === null) first = d;
      else if (!sameConstant(d, first, mag)) return wrong();
    }
    if (n < (allowed.length === 0 ? 1 : 6)) return wrong(DOMAIN_MSG);
  }
  return OK;
}

/** Quita un `y =` o `y(x) =` inicial de la solución de una EDO. */
function stripYEquals(text: string): string {
  const m = /^\s*y\s*(\(\s*[A-Za-z]\w*\s*\))?\s*=([^=]*)$/.exec(text);
  return m ? m[2]! : text;
}

function checkOde(spec: ExprAnswer, s: Node): CheckResult {
  const o = spec.ode!;
  const rep = analyzeOde(s, { residual: o.residual, order: o.order, indep: o.indep, domain: spec.domain?.[o.indep ?? 'x'] });
  if (rep.unknown.length) return wrong(unknownVarMsg(rep.unknown));
  if (!rep.satisfies) return wrong('Esa expresión no satisface la ecuación diferencial: al sustituirla en la ecuación, los dos lados no coinciden.');
  if (rep.rank === o.order) return OK;
  if (rep.rank > o.order) return wrong();
  if (rep.constants.length > rep.rank && rep.rank > 0) {
    return almost('Tu expresión satisface la ecuación, pero tus constantes no son independientes: la solución general necesita dos constantes arbitrarias distintas.');
  }
  return almost(
    o.order === 1
      ? 'Tu expresión satisface la ecuación, pero falta la constante arbitraria: la solución general lleva una constante (por ejemplo C).'
      : rep.rank === 0
        ? 'Tu expresión satisface la ecuación, pero la solución general de una ecuación de segundo orden lleva dos constantes arbitrarias (C_1 y C_2).'
        : 'Tu expresión satisface la ecuación, pero falta una constante arbitraria: la solución general de segundo orden lleva dos (C_1 y C_2).',
    'missing-c',
  );
}

function checkExpr(spec: ExprAnswer, answer: StudentAnswer): CheckResult {
  let text = asText(answer);
  if (text === null) return invalid('Escribe tu respuesta');
  if (spec.ode) text = stripYEquals(text);
  const p = parseStudent(text);
  if ('res' in p) return p.res;
  const s = p.node;
  const e = toNode(spec.expr);
  if (spec.ode) return checkOde(spec, s);
  if (spec.upToConstant) return upToConstantCheck(spec, s, e);
  if (spec.plusC) return plusCCheck(spec, s, e);
  const opts: EquivOpts = { vars: spec.vars, domain: spec.domain };
  const d = compareExpr(s, e, opts);
  if (d.unknownVars.length) return wrong(unknownVarMsg(d.unknownVars));
  if (d.equal) {
    if (spec.form) {
      const m = exprFormViolation(spec.form, s, e);
      if (m) return almost(m, 'form');
    }
    return OK;
  }
  if (spec.on && equalOnRelation(s, e, toNode(spec.on.relation), { vars: spec.vars, solveFor: spec.on.solveFor, domain: spec.domain })) return OK;
  if (d.agreeWhereBothDefined) return almost(DOMAIN_MSG);
  return wrong(MSG_NOT_EQUIVALENT);
}

/* ------------------------------------------------------------------ */
/*  equation                                                            */
/* ------------------------------------------------------------------ */

function splitEquation(text: string): { l: string; r: string } | CheckResult {
  const parts = text.split('=');
  if (parts.length !== 2 || !parts[0]!.trim() || !parts[1]!.trim()) {
    return invalid('Escribe una ecuación con un solo signo =, por ejemplo y = 2x + 1');
  }
  return { l: parts[0]!, r: parts[1]! };
}

/** ¿La ecuación del estudiante es equivalente a la esperada? Cociente constante o, si no, mismo conjunto solución. */
function implicitEquivalent(sl: Node, sr: Node, el: Node, er: Node, vars: string[]): boolean {
  if (ratioEquivalent(sl, sr, el, er, vars)) return true;
  if (vars.length < 2) return false;
  const Ls = compile(sl, vars);
  const Rs = compile(sr, vars);
  const Lc = compile(el, vars);
  const Rc = compile(er, vars);
  return sameSolutionSet((...p) => Ls(...p) - Rs(...p), (...p) => Lc(...p) - Rc(...p), vars.length);
}

/** D_s / D_c constante no nula en muchos puntos. */
function ratioEquivalent(sl: Node, sr: Node, el: Node, er: Node, vars: string[]): boolean {
  const Ls = compile(sl, vars);
  const Rs = compile(sr, vars);
  const Lc = compile(el, vars);
  const Rc = compile(er, vars);
  const pts = vars.length === 0 ? [[]] : samplePoints(vars, {}, Math.min(240, 80 * Math.max(1, vars.length)));
  let ratio: number | null = null;
  let valid = 0;
  let undef = 0;
  for (const p of pts) {
    const lc = Lc(...p);
    const rc = Rc(...p);
    const dc = lc - rc;
    if (!Number.isFinite(dc) || Math.abs(dc) <= 1e-8 * (1 + Math.abs(lc) + Math.abs(rc))) continue;
    valid++;
    const ds = Ls(...p) - Rs(...p);
    if (!Number.isFinite(ds)) { undef++; continue; }
    const q = ds / dc;
    if (ratio === null) ratio = q;
    else if (Math.abs(q - ratio) > 1e-6 * Math.max(1, Math.abs(ratio))) return false;
  }
  const defined = valid - undef;
  if (ratio === null || Math.abs(ratio) < 1e-9) return false;
  return defined >= (vars.length === 0 ? 1 : 6) && undef / valid <= 0.3;
}

function checkEquation(spec: EquationAnswer, answer: StudentAnswer): CheckResult {
  const text = asText(answer);
  if (text === null) return invalid('Escribe tu respuesta');
  if (!text.trim()) return invalid('Escribe tu respuesta');
  const sp = splitEquation(text);
  if ('verdict' in sp) return sp;
  const pl = tryParse(sp.l);
  if (!pl.ok) return invalid(pl.error.message);
  const pr = tryParse(sp.r);
  if (!pr.ok) return invalid(pr.error.message);
  const el = toNode(spec.lhs);
  const er = toNode(spec.rhs);
  const allowed = uniq([...variables(el), ...variables(er), ...(spec.vars ?? [])]).sort();
  const unknown = uniq([...variables(pl.node), ...variables(pr.node)]).filter((v) => !allowed.includes(v));
  if (unknown.length) return wrong(unknownVarMsg(unknown));
  const implicitOk = implicitEquivalent(pl.node, pr.node, el, er, allowed);
  if ((spec.form ?? 'implicit') === 'implicit') {
    return implicitOk ? OK : wrong('Esa ecuación no es equivalente a la que se pide. Revisa tus pasos.');
  }
  // explícita: un lado debe ser exactamente `lhs`
  const key = toExpr(el);
  const tryOther = (own: Node, other: Node): CheckResult | null => {
    if (toExpr(own) !== key) return null;
    const d = compareExpr(other, er, { vars: spec.vars });
    if (d.unknownVars.length) return wrong(unknownVarMsg(d.unknownVars));
    if (d.equal) return OK;
    if (d.agreeWhereBothDefined) return almost(DOMAIN_MSG);
    return wrong('Esa ecuación no es equivalente a la que se pide. Revisa tus pasos.');
  };
  const direct = tryOther(pl.node, pr.node) ?? tryOther(pr.node, pl.node);
  if (direct) return direct;
  if (implicitOk) return almost(`Despeja $${toLatex(el)}$: déjala sola de un lado de la ecuación.`, 'form');
  return wrong('Esa ecuación no es equivalente a la que se pide. Revisa tus pasos.');
}

/* ------------------------------------------------------------------ */
/*  interval                                                            */
/* ------------------------------------------------------------------ */

function checkInterval(spec: IntervalAnswer, answer: StudentAnswer): CheckResult {
  const text = asText(answer);
  if (text === null || !text.trim()) return invalid('Escribe tu respuesta');
  let s;
  try {
    s = parseIntervals(text);
  } catch (e) {
    return invalid(e instanceof MathSyntaxError ? e.message : PARSE_FAIL);
  }
  const c = parseIntervals(spec.value);
  if (intervalsEqual(s, c)) return OK;
  if (intervalsSameEndpoints(s, c)) return wrong('Los extremos están bien, pero revisa cuáles se incluyen (corchete o paréntesis).');
  return wrong();
}

/* ------------------------------------------------------------------ */
/*  set / tuple / matrix                                                */
/* ------------------------------------------------------------------ */

const NONE_RE = /^(vac[ií]o|∅|ø|\{\s*\}|no\s+tiene\s+soluci[oó]n|sin\s+soluci[oó]n|ninguna?|none)$/i;

/** Expande ± / +- en todas las combinaciones. */
function expandPm(item: string): string[] {
  const s = item.replace(/\+-/g, '±');
  const idx: number[] = [];
  for (let i = 0; i < s.length; i++) if (s[i] === '±') idx.push(i);
  if (idx.length === 0) return [s];
  if (idx.length > 3) return [s];
  const out: string[] = [];
  for (let mask = 0; mask < 1 << idx.length; mask++) {
    let r = '';
    let last = 0;
    idx.forEach((pos, j) => {
      r += s.slice(last, pos) + (mask & (1 << j) ? '-' : '+');
      last = pos + 1;
    });
    r += s.slice(last);
    out.push(r);
  }
  return out;
}

function splitList(text: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (const c of text) {
    if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth--;
    if (depth === 0 && (c === ',' || c === ';')) { out.push(cur); cur = ''; } else cur += c;
  }
  out.push(cur);
  return out;
}

/** Valores escritos por el estudiante (o `none`). */
export function parseSetText(text: string): { none: true } | { items: string[] } {
  let s = text.trim();
  if (NONE_RE.test(s)) return { none: true };
  if (s.startsWith('{') && s.endsWith('}')) s = s.slice(1, -1).trim();
  if (!s) return { none: true };
  const items: string[] = [];
  for (const part of splitList(s)) {
    let p = part.trim();
    if (!p) continue;
    p = p.replace(/^[A-Za-z][A-Za-z_0-9]*\s*=\s*/, '');
    items.push(...expandPm(p));
  }
  return { items };
}

function worstOf(gs: Graded[]): Graded {
  const rank: Record<Verdict, number> = { correct: 0, almost: 1, incorrect: 2, invalid: 3 };
  let w: Graded = { verdict: 'correct' };
  for (const g of gs) if (rank[g.verdict] > rank[w.verdict]) w = g;
  return w;
}

function checkSet(spec: SetAnswer, answer: StudentAnswer): CheckResult {
  let parsed: { none: true } | { items: string[] };
  if (typeof answer === 'object' && answer !== null && !Array.isArray(answer) && 'none' in answer) parsed = { none: true };
  else if (isStr(answer)) {
    if (!answer.trim()) return invalid('Escribe tu respuesta');
    parsed = parseSetText(answer);
  } else return invalid('Escribe tu respuesta');
  const expectedNone = spec.values.length === 0;
  if ('none' in parsed) return expectedNone ? OK : wrong();
  if (expectedNone) return wrong();

  const items = parsed.items;
  if (items.length === 0) return invalid('Escribe tu respuesta');
  const useVars = !!(spec.vars && spec.vars.length > 0);
  const expectedNodes = spec.values.map((v) => toNode(v));
  const eVars = uniq([...expectedNodes.flatMap((n) => variables(n)), ...(spec.vars ?? [])]).sort();

  // Interpreta cada elemento.
  const nodes: Node[] = [];
  for (const it of items) {
    const r = tryParse(it);
    if (!r.ok) return invalid(r.error.message);
    nodes.push(r.node);
  }
  if (useVars || eVars.length > 0) {
    const unknown = uniq(nodes.flatMap((n) => variables(n))).filter((v) => !eVars.includes(v));
    if (unknown.length) return wrong(unknownVarMsg(unknown));
  }

  // matriz de veredictos elemento-estudiante vs esperado
  const grade = (i: number, j: number): Graded => {
    if (useVars || eVars.length > 0) {
      const d = compareExpr(nodes[i]!, expectedNodes[j]!, { vars: spec.vars });
      return d.equal ? { verdict: 'correct' } : { verdict: 'incorrect', message: MSG_WRONG };
    }
    return gradeScalar(items[i]!, { ...targetFromString(spec.values[j]!, spec.tol) });
  };

  let stu = items.map((_, i) => i);
  if (!spec.ordered) {
    // colapsa duplicados
    const keep: number[] = [];
    for (const i of stu) {
      const dup = keep.some((k) => {
        if (useVars || eVars.length > 0) return compareExpr(nodes[i]!, nodes[k]!, { vars: spec.vars }).equal;
        const a = evalReal(nodes[i]!, {});
        const b = evalReal(nodes[k]!, {});
        return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
      });
      if (!dup) keep.push(i);
    }
    stu = keep;
  }
  const n = spec.values.length;
  if (spec.ordered) {
    if (stu.length !== n) return wrong(stu.length < n ? 'Faltan valores en tu lista.' : 'Sobran valores en tu lista.');
    const gs: Graded[] = [];
    for (let j = 0; j < n; j++) {
      const g = grade(stu[j]!, j);
      if (g.verdict === 'invalid') return fromGraded(g);
      if (g.verdict === 'incorrect') return wrong('Alguno de los valores no es correcto, o no está en el orden que se pide.');
      gs.push(g);
    }
    return fromGraded(worstOf(gs));
  }
  // conjunto: emparejar
  const verd: Graded[][] = stu.map((i) => spec.values.map((_, j) => grade(i, j)));
  for (const row of verd) for (const g of row) if (g.verdict === 'invalid') return fromGraded(g);
  const usedS = new Set<number>();
  const usedE = new Set<number>();
  const matched: Graded[] = [];
  for (const want of ['correct', 'almost'] as const) {
    for (let j = 0; j < n; j++) {
      if (usedE.has(j)) continue;
      for (let a = 0; a < stu.length; a++) {
        if (usedS.has(a)) continue;
        if (verd[a]![j]!.verdict === want) {
          usedS.add(a);
          usedE.add(j);
          matched.push(verd[a]![j]!);
          break;
        }
      }
    }
  }
  if (usedE.size === n && stu.length === n) return fromGraded(worstOf(matched));
  if (stu.length > usedS.size) {
    // Solo es «sobran soluciones» si además están todas las correctas.
    return wrong('Alguno de los valores que escribiste no es una solución.', usedE.size === n ? 'extra-solutions' : undefined);
  }
  return stu.length < n ? wrong('Faltan soluciones.', 'missing-solutions') : wrong('Revisa tus soluciones.');
}

function gradeEntry(text: unknown, target: string, tol: number | undefined, vars: string[] | undefined): Graded {
  if (!isStr(text) || !text.trim()) return { verdict: 'invalid', message: 'Completa todos los campos' };
  const useVars = vars && vars.length > 0;
  const tn = toNode(target);
  if (useVars || variables(tn).length > 0) {
    const r = tryParse(text);
    if (!r.ok) return { verdict: 'invalid', message: r.error.message };
    const d = compareExpr(r.node, tn, { vars });
    if (d.unknownVars.length) return { verdict: 'incorrect', message: unknownVarMsg(d.unknownVars) };
    return d.equal ? { verdict: 'correct' } : { verdict: 'incorrect', message: MSG_WRONG };
  }
  return gradeScalar(text, targetFromString(target, tol));
}

function aggregateEntries(gs: Graded[], where: (i: number) => string): CheckResult {
  const inv = gs.findIndex((g) => g.verdict === 'invalid');
  if (inv >= 0) return invalid(gs[inv]!.message ?? 'Completa todos los campos');
  const bad = gs.map((g, i) => (g.verdict === 'incorrect' ? i : -1)).filter((i) => i >= 0);
  if (bad.length) return wrong(`Revisa ${bad.map(where).join(', ')}.`);
  const al = gs.findIndex((g) => g.verdict === 'almost');
  if (al >= 0) {
    const m = gs[al]!.message ?? 'revisa la forma de tu respuesta';
    return almost(`${where(al)[0]!.toUpperCase()}${where(al).slice(1)}: ${m}`, formKind(m));
  }
  return OK;
}

/** ¿a y b son paralelos (todos los menores 2×2 se anulan)? */
function parallelVec(a: number[], b: number[]): boolean {
  const na = Math.hypot(...a);
  const nb = Math.hypot(...b);
  for (let i = 0; i < a.length; i++) {
    for (let j = i + 1; j < a.length; j++) {
      if (Math.abs(a[i]! * b[j]! - a[j]! * b[i]!) > 1e-8 * na * nb + 1e-12) return false;
    }
  }
  return true;
}

function parseTupleEntries(answer: unknown[], allowedVars: string[]): { nodes: Node[] } | { res: CheckResult } {
  const nodes: Node[] = [];
  for (const a of answer) {
    if (!isStr(a) || !a.trim()) return { res: invalid('Completa todos los campos') };
    const r = tryParse(a);
    if (!r.ok) return { res: invalid(r.error.message) };
    nodes.push(r.node);
  }
  const unknown = uniq(nodes.flatMap((n) => variables(n))).filter((v) => !allowedVars.includes(v));
  if (unknown.length) return { res: wrong(unknownVarMsg(unknown)) };
  return { nodes };
}

function checkTupleVector(spec: TupleAnswer, answer: unknown[], positiveOnly: boolean): CheckResult {
  const en = spec.values.map((v) => toNode(v));
  const allowed = uniq([...en.flatMap((n) => variables(n)), ...(spec.vars ?? [])]).sort();
  const pe = parseTupleEntries(answer, allowed);
  if ('res' in pe) return pe.res;
  const F = en.map((n) => compile(n, allowed));
  const S = pe.nodes.map((n) => compile(n, allowed));
  const pts = allowed.length === 0 ? [[]] : samplePoints(allowed, {}, 8);
  let used = 0;
  let opposite = false;
  for (const p of pts) {
    const u = F.map((f) => f(...p));
    const w = S.map((f) => f(...p));
    if (!u.every(Number.isFinite) || !w.every(Number.isFinite)) continue;
    used++;
    if (Math.hypot(...w) < 1e-12) return wrong('Un vector nulo no sirve: debe tener dirección.');
    if (!parallelVec(w, u)) return wrong();
    const dot = w.reduce((t, x, i) => t + x * u[i]!, 0);
    if (dot < 0) opposite = true;
  }
  if (used === 0) return wrong();
  if (positiveOnly && opposite) return wrong('Tu vector es paralelo al pedido, pero apunta en el sentido contrario.', 'sign');
  return OK;
}

function checkTupleLine(spec: TupleAnswer, answer: unknown[]): CheckResult {
  const param = spec.vars?.[0] ?? 't';
  const pe = parseTupleEntries(answer, [param]);
  if ('res' in pe) return pe.res;
  const F = spec.values.map((v) => compile(toNode(v), [param]));
  const S = pe.nodes.map((n) => compile(n, [param]));
  const at = (fs: ((...v: number[]) => number)[], t: number): number[] => fs.map((f) => f(t));
  const q0 = at(S, 0);
  const q1 = at(S, 1);
  if (![...q0, ...q1].every(Number.isFinite)) return wrong();
  const dir = q1.map((x, i) => x - q0[i]!);
  for (const t of [2, -1.7, 0.37, 5.3]) {
    const q = at(S, t);
    if (!q.every((x, i) => Math.abs(x - (q0[i]! + t * dir[i]!)) <= 1e-8 * (1 + Math.abs(x)))) {
      return wrong(`Cada componente debe ser una expresión lineal en ${param}, como en una parametrización de una recta.`);
    }
  }
  const p0 = at(F, 0);
  const p1 = at(F, 1);
  const d = p1.map((x, i) => x - p0[i]!);
  if (Math.hypot(...dir) < 1e-12) return wrong('Esa parametrización es un solo punto: no describe una recta.');
  if (!parallelVec(dir, d)) return wrong();
  const off = q0.map((x, i) => x - p0[i]!);
  if (Math.hypot(...off) > 1e-9 * (1 + Math.hypot(...p0)) && !parallelVec(off, d)) {
    return wrong('Tu recta tiene la dirección correcta, pero no pasa por los mismos puntos.');
  }
  return OK;
}

function checkTuple(spec: TupleAnswer, answer: StudentAnswer): CheckResult {
  if (!Array.isArray(answer) || answer.length !== spec.values.length) return invalid('Completa todos los campos');
  const match = spec.match ?? 'exact';
  if (match === 'parallel' || match === 'same-direction') return checkTupleVector(spec, answer, match === 'same-direction');
  if (match === 'line') return checkTupleLine(spec, answer);
  const gs = spec.values.map((v, i) => gradeEntry((answer as unknown[])[i], v, spec.tol, spec.vars));
  return aggregateEntries(gs, (i) => `la entrada ${i + 1}`);
}

function checkMatrix(spec: MatrixAnswer, answer: StudentAnswer): CheckResult {
  const R = spec.rows.length;
  const C = spec.rows[0]?.length ?? 0;
  if (!Array.isArray(answer) || answer.length !== R) return invalid('Completa todos los campos de la matriz');
  const rows = answer as unknown[];
  for (const row of rows) if (!Array.isArray(row) || row.length !== C) return invalid('Completa todos los campos de la matriz');
  const gs: Graded[] = [];
  for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) gs.push(gradeEntry((rows[i] as unknown[])[j], spec.rows[i]![j]!, spec.tol, undefined));
  return aggregateEntries(gs, (k) => `la fila ${Math.floor(k / C) + 1}, columna ${(k % C) + 1}`);
}

/* ------------------------------------------------------------------ */
/*  complex                                                             */
/* ------------------------------------------------------------------ */

function hasI(n: Node): boolean {
  let r = false;
  walk(n, (x) => { if (x.k === 'const' && x.name === 'i') r = true; });
  return r;
}

/** Coeficiente de un término imaginario: `null` = no válido; `undefined` = coeficiente 1. */
function imagCoef(n: Node): Node | null | undefined {
  if (n.k === 'const' && n.name === 'i') return undefined;
  if (n.k === 'neg') {
    const c = imagCoef(n.a);
    if (c === null) return null;
    return { k: 'neg', a: c ?? { k: 'num', v: 1 } };
  }
  if (n.k === 'bin' && n.op === '*') {
    const ai = hasI(n.a);
    const bi = hasI(n.b);
    if (ai && bi) return null;
    if (ai) {
      const c = imagCoef(n.a);
      if (c === null) return null;
      return c === undefined ? n.b : { k: 'bin', op: '*', a: c, b: n.b };
    }
    if (bi) {
      const c = imagCoef(n.b);
      if (c === null) return null;
      return c === undefined ? n.a : { k: 'bin', op: '*', a: n.a, b: c };
    }
  }
  if (n.k === 'bin' && n.op === '/' && hasI(n.a) && !hasI(n.b)) {
    const c = imagCoef(n.a);
    if (c === null) return null;
    return { k: 'bin', op: '/', a: c ?? { k: 'num', v: 1 }, b: n.b };
  }
  return null;
}

const COMPLEX_FORM_MSG = 'Escribe el número complejo en la forma a + bi, con a y b simplificados';

function complexFormViolation(node: Node, spec: ComplexAnswer): string | null {
  const terms = isSum(node) || node.k === 'neg' ? sumTerms(node) : [node];
  const real = terms.filter((t) => !hasI(t));
  const imag = terms.filter((t) => hasI(t));
  if (real.length > 1 || imag.length > 1) return COMPLEX_FORM_MSG;
  const mk = (str: string): ReturnType<typeof ctxFromExact> => {
    const n = toNode(str);
    let special = false;
    walk(n, (x) => { if (x.k === 'call' || x.k === 'const') special = true; });
    return ctxFromExact(special ? n : null);
  };
  if (real[0]) {
    const m = closedFormViolation(real[0], mk(spec.re));
    if (m) return m;
  }
  if (imag[0]) {
    const c = imagCoef(imag[0]);
    if (c === null) return COMPLEX_FORM_MSG;
    if (c !== undefined) {
      const m = closedFormViolation(c, mk(spec.im));
      if (m) return m;
    }
  }
  return null;
}

function checkComplex(spec: ComplexAnswer, answer: StudentAnswer): CheckResult {
  const text = asText(answer);
  if (text === null) return invalid('Escribe tu respuesta');
  const p = parseStudent(text, { complex: true });
  if ('res' in p) return p.res;
  if (variables(p.node).length > 0) return invalid('Aquí solo van números y la unidad imaginaria i');
  const z = evaluateComplex(p.node);
  if (Number.isNaN(z.re) || Number.isNaN(z.im)) return invalid('Esa expresión no está definida');
  const re = evalReal(toNode(spec.re), {});
  const im = evalReal(toNode(spec.im), {});
  const near = (a: number, b: number): boolean =>
    spec.tol !== undefined ? Math.abs(a - b) <= spec.tol + 1e-12 : Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b));
  if (!near(z.re, re) || !near(z.im, im)) return wrong();
  const m = complexFormViolation(p.node, spec);
  if (m) return almost(m, formKind(m));
  return OK;
}

/* ------------------------------------------------------------------ */
/*  choice / multichoice / order / plot                                 */
/* ------------------------------------------------------------------ */

function checkChoice(spec: ChoiceAnswer, answer: StudentAnswer): CheckResult {
  if (typeof answer !== 'number' || !Number.isInteger(answer) || answer < 0 || answer >= spec.options.length) {
    return invalid('Elige una opción');
  }
  return answer === spec.correct ? OK : wrong('Esa no es la opción correcta. Vuelve a leer con calma.');
}

function checkMultiChoice(spec: MultiChoiceAnswer, answer: StudentAnswer): CheckResult {
  if (!Array.isArray(answer) || answer.length === 0 || !answer.every((a) => typeof a === 'number' && Number.isInteger(a))) {
    return invalid('Elige al menos una opción');
  }
  const sel = new Set(answer as number[]);
  const cor = new Set(spec.correct);
  const missing = [...cor].some((c) => !sel.has(c));
  const extra = [...sel].some((s) => !cor.has(s));
  if (!missing && !extra) return OK;
  if (extra && missing) return wrong('Alguna de las opciones marcadas no es correcta y aún falta alguna.');
  if (extra) return wrong('Alguna de las opciones que marcaste no es correcta.');
  return wrong('Vas bien, pero aún falta alguna opción por marcar.');
}

function checkOrder(spec: OrderAnswer, answer: StudentAnswer): CheckResult {
  const n = spec.items.length;
  if (!Array.isArray(answer) || answer.length !== n || !answer.every((a) => typeof a === 'number' && Number.isInteger(a))) {
    return invalid('Ordena todos los elementos');
  }
  const a = answer as number[];
  if (new Set(a).size !== n || a.some((x) => x < 0 || x >= n)) return invalid('Ordena todos los elementos');
  return a.every((x, i) => x === i) ? OK : wrong('El orden aún no es el correcto. Piensa qué va primero y qué sigue.');
}

const r9 = (x: number): number => Math.round(x * 1e9) / 1e9;

function asPoints(answer: StudentAnswer): [number, number][] | null {
  if (!Array.isArray(answer)) return null;
  const out: [number, number][] = [];
  for (const p of answer) {
    if (!Array.isArray(p) || p.length !== 2 || typeof p[0] !== 'number' || typeof p[1] !== 'number') return null;
    out.push([p[0], p[1]]);
  }
  return out;
}

function checkPlot(spec: PlotAnswer, answer: StudentAnswer): CheckResult {
  const pts = asPoints(answer);
  if (!pts || pts.length === 0) return invalid('Coloca tus puntos en la gráfica');
  const key = (p: [number, number]): string => `${Math.round(p[0] * 1e6)},${Math.round(p[1] * 1e6)}`;
  const distinct = new Map<string, [number, number]>();
  for (const p of pts) distinct.set(key(p), p);
  if (spec.mode === 'points') {
    const want = new Map<string, [number, number]>();
    for (const p of spec.points ?? []) want.set(key(p), p);
    const have = [...distinct.keys()];
    const ok = have.length === want.size && have.every((k) => want.has(k));
    if (ok) return OK;
    const allOn = have.every((k) => want.has(k));
    if (allOn && have.length < want.size) return wrong('Vas bien, pero faltan puntos por marcar.');
    return wrong('Alguno de los puntos no está en el lugar correcto.');
  }
  const count = spec.count ?? 2;
  if (distinct.size !== count || pts.length !== distinct.size) return invalid(`Coloca exactamente ${count} puntos distintos`);
  const f = compile(spec.expr ?? '0', ['x']);
  for (const p of distinct.values()) {
    const y = f(p[0]);
    if (!Number.isFinite(y) || Math.abs(y - p[1]) > 1e-6) return wrong('Alguno de los puntos no está sobre la gráfica.');
  }
  return OK;
}

/* ------------------------------------------------------------------ */
/*  multi                                                               */
/* ------------------------------------------------------------------ */

function checkMulti(spec: MultiAnswer, answer: StudentAnswer): CheckResult {
  if (!Array.isArray(answer) || answer.length !== spec.parts.length) return invalid('Completa todas las partes');
  const results = spec.parts.map((p, i) => checkAnswer(p.answer, (answer as StudentAnswer[])[i] as StudentAnswer));
  const verdicts = results.map((r) => r.verdict);
  const kind = sharedKind(results.filter((r) => r.verdict !== 'correct').map((r) => r.kind));
  const list = (idx: number[]): string => {
    const nums = idx.map((i) => i + 1);
    return nums.length === 1 ? `la parte ${nums[0]}` : `las partes ${nums.slice(0, -1).join(', ')} y ${nums[nums.length - 1]}`;
  };
  const inv = verdicts.map((v, i) => (v === 'invalid' ? i : -1)).filter((i) => i >= 0);
  if (inv.length) {
    const first = inv[0]!;
    return { verdict: 'invalid', message: `Revisa ${list(inv)}: ${results[first]!.message ?? 'no se pudo interpretar'}`, parts: verdicts };
  }
  if (verdicts.every((v) => v === 'correct')) return { verdict: 'correct', parts: verdicts };
  if (verdicts.every((v) => v === 'correct' || v === 'almost')) {
    const al = verdicts.map((v, i) => (v === 'almost' ? i : -1)).filter((i) => i >= 0);
    return withKind({ verdict: 'almost', message: `Casi: revisa ${list(al)}. ${results[al[0]!]!.message ?? ''}`.trim(), parts: verdicts }, kind);
  }
  const bad = verdicts.map((v, i) => (v === 'incorrect' ? i : -1)).filter((i) => i >= 0);
  return withKind({ verdict: 'incorrect', message: `Revisa ${list(bad)}.`, parts: verdicts }, kind);
}

/* ------------------------------------------------------------------ */
/*  checkAnswer                                                         */
/* ------------------------------------------------------------------ */

/** Califica la respuesta del estudiante. Nunca lanza: lo que no se pueda interpretar es 'invalid'. */
function checkAnswerBase(spec: AnswerSpec, answer: StudentAnswer): CheckResult {
  try {
    if (answer === undefined || answer === null) return invalid('Escribe tu respuesta');
    switch (spec.kind) {
      case 'number': return checkNumber(spec, answer);
      case 'expr': return checkExpr(spec, answer);
      case 'equation': return checkEquation(spec, answer);
      case 'interval': return checkInterval(spec, answer);
      case 'set': return checkSet(spec, answer);
      case 'tuple': return checkTuple(spec, answer);
      case 'matrix': return checkMatrix(spec, answer);
      case 'complex': return checkComplex(spec, answer);
      case 'choice': return checkChoice(spec, answer);
      case 'multichoice': return checkMultiChoice(spec, answer);
      case 'order': return checkOrder(spec, answer);
      case 'plot': return checkPlot(spec, answer);
      case 'multi': return checkMulti(spec, answer);
    }
  } catch (e) {
    if (e instanceof MathSyntaxError) return invalid(e.message);
    return invalid(PARSE_FAIL);
  }
}

/* ------------------------------------------------------------------ */
/*  Lecturas ambiguas: faltan paréntesis                                */
/* ------------------------------------------------------------------ */

const NUM = String.raw`\d+(?:\.\d+)?`;
const ATOM = String.raw`(?:${NUM}|[A-Za-z])`;
const CALL = String.raw`(?:[A-Za-z]+\([^()]*\))`;
const TERM = String.raw`(?:${CALL}|[A-Za-z0-9.]+)`;

/** Relecturas típicas de lo escrito con los paréntesis que el estudiante quería (no incluye el texto original). */
const REREADS: [RegExp, string][] = [
  [new RegExp(String.raw`\^\s*(${ATOM})\s*/\s*(${ATOM})(?![A-Za-z0-9(.])`, 'g'), '^($1/$2)'],
  [new RegExp(String.raw`\^\s*(-?${NUM})\s*([A-Za-z])(?![A-Za-z(])`, 'g'), '^($1$2)'],
  [new RegExp(String.raw`\^\s*(${ATOM})\s*([+\-])\s*(${ATOM})(?![A-Za-z0-9(.^])`, 'g'), '^($1$2$3)'],
  [new RegExp(String.raw`/\s*(${NUM}\s*[A-Za-z](?:\^\s*${NUM})?)(?![A-Za-z0-9(.^])`, 'g'), '/($1)'],
  [new RegExp(String.raw`/\s*(${NUM}\s*${CALL})(?![A-Za-z0-9(.^])`, 'g'), '/($1)'],
  [new RegExp(String.raw`/\s*(${TERM})\s*([+\-])\s*(${TERM})(?![A-Za-z0-9(.^*/])`, 'g'), '/($1$2$3)'],
];

/**
 * «x+1/x-2» escrito por (x+1)/(x-2): con UNA sola diagonal fuera de paréntesis, prueba a agrupar todo lo que
 * está a su izquierda, a su derecha o ambos. En una ecuación solo se toca el lado derecho.
 */
function groupedFractions(text: string): string[] {
  const eq = text.lastIndexOf('=');
  const head = text.slice(0, eq + 1);
  const body = text.slice(eq + 1).trim();
  let depth = 0;
  let slash = -1;
  for (let i = 0; i < body.length; i++) {
    const c = body[i]!;
    if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) depth--;
    else if (depth !== 0) continue;
    else if (c === ',' || c === ';') return [];
    else if (c === '/') {
      if (slash >= 0) return [];
      slash = i;
    }
  }
  if (slash <= 0) return [];
  const a = body.slice(0, slash).trim();
  const b = body.slice(slash + 1).trim();
  if (a === '' || b === '') return [];
  return [`(${a})/(${b})`, `(${a})/${b}`, `${a}/(${b})`].map((t) => head + t);
}

function rereads(text: string): string[] {
  const out = new Set<string>(groupedFractions(text));
  let all = text;
  for (const [re, to] of REREADS) {
    const t = text.replace(re, to);
    if (t !== text) out.add(t);
    all = all.replace(re, to);
  }
  if (all !== text) out.add(all);
  return [...out];
}

function readAs(text: string): string | null {
  try {
    const eq = text.split('=');
    if (eq.length === 2) return `${toLatex(eq[0]!)} = ${toLatex(eq[1]!)}`;
    if (eq.length > 2) return null;
    return toLatex(text);
  } catch {
    return null;
  }
}

const REREAD_KINDS = new Set(['number', 'expr', 'equation', 'set', 'tuple']);

/**
 * Si lo escrito es incorrecto pero una relectura típica (paréntesis que faltan) SÍ es correcta, es «casi»:
 * se explica cómo la app leyó lo escrito, sin revelar la lectura buena.
 */
function rereadAlmost(spec: AnswerSpec, answer: StudentAnswer): CheckResult | null {
  if (!REREAD_KINDS.has(spec.kind)) return null;
  const tryText = (build: (t: string) => StudentAnswer, text: string): CheckResult | null => {
    for (const alt of rereads(text)) {
      if (checkAnswerBase(spec, build(alt)).verdict === 'correct') {
        const read = readAs(text);
        return almost(
          `Tu respuesta está casi: faltan paréntesis. La app la leyó como ${read !== null ? `$${read}$` : 'está escrita'}, y el orden de las operaciones cambia el valor. Agrega los paréntesis necesarios y vuelve a intentarlo.`,
        );
      }
    }
    return null;
  };
  if (typeof answer === 'string') return tryText((t) => t, answer);
  if (Array.isArray(answer) && answer.every((x) => typeof x === 'string')) {
    const arr = answer as string[];
    for (let i = 0; i < arr.length; i++) {
      const r = tryText((t) => arr.map((x, j) => (j === i ? t : x)), arr[i]!);
      if (r) return r;
    }
    const alts = arr.map((x) => {
      const rs = rereads(x);
      return rs[rs.length - 1] ?? x;
    });
    if (alts.some((x, i) => x !== arr[i]) && checkAnswerBase(spec, alts).verdict === 'correct') {
      return almost('Tu respuesta está casi: faltan paréntesis en algunas entradas, y el orden de las operaciones cambia el valor. Revísalas y vuelve a intentarlo.');
    }
  }
  return null;
}

/** «asen(x)» pegado también puede ser a·sen(x). */
const GLUED_A_SINE = /a(sen|sin)/g;

function asProduct(answer: StudentAnswer): StudentAnswer {
  if (typeof answer === 'string') return answer.replace(GLUED_A_SINE, 'a*$1');
  return Array.isArray(answer) ? (answer.map((x) => asProduct(x as StudentAnswer)) as StudentAnswer) : answer;
}

/**
 * Entre la función inversa y a·sen(x) gana la lectura que hace correcta la respuesta (cuando `a` es variable); si
 * ninguna lo es, la que queda «casi» (forma, falta + C) antes que la que queda mal.
 */
function checkBothReadings(spec: AnswerSpec, answer: StudentAnswer): CheckResult {
  const r = checkAnswerBase(spec, answer);
  if (r.verdict === 'correct' || spec.kind === 'multi') return r;
  const alt = asProduct(answer);
  if (JSON.stringify(alt) === JSON.stringify(answer)) return r;
  const other = checkAnswerBase(spec, alt);
  return other.verdict === 'correct' || (other.verdict === 'almost' && r.verdict !== 'almost') ? other : r;
}

/** Califica una respuesta. Nunca lanza. */
export function checkAnswer(spec: AnswerSpec, answer: StudentAnswer): CheckResult {
  const r = checkBothReadings(spec, answer);
  if (r.verdict !== 'incorrect') return r;
  try {
    return rereadAlmost(spec, answer) ?? r;
  } catch {
    return r;
  }
}

/* ------------------------------------------------------------------ */
/*  canonicalAnswer                                                     */
/* ------------------------------------------------------------------ */

/** Cuando se pide fracción, hay denominadores como 2949120 (cotas de Taylor). */
const FRACTION_MAX_DEN = 1e9;

/** Fracción p/q por fracciones continuas (q ≤ 1e6). */
export function toFraction(value: number, maxDen = 1e6): { p: number; q: number } | null {
  if (!Number.isFinite(value)) return null;
  const sign = value < 0 ? -1 : 1;
  const x0 = Math.abs(value);
  let h1 = 1, h0 = 0, k1 = 0, k0 = 1;
  let x = x0;
  for (let i = 0; i < 40; i++) {
    const a = Math.floor(x);
    const h2 = a * h1 + h0;
    const k2 = a * k1 + k0;
    if (k2 > maxDen) break;
    h0 = h1; h1 = h2; k0 = k1; k1 = k2;
    // Con denominadores grandes la cercanía se mide en relativo, para no quedarse con otra fracción.
    if (Math.abs(h1 / k1 - x0) <= 1e-12 * (maxDen > 1e6 ? x0 : Math.max(1, x0))) return { p: sign * h1, q: k1 };
    const frac = x - a;
    if (frac < 1e-13) break;
    x = 1 / frac;
  }
  return Math.abs(h1 / k1 - x0) <= 1e-9 * Math.max(1, x0) ? { p: sign * h1, q: k1 } : null;
}

function complexString(re: string, im: string): string {
  const reV = evalReal(toNode(re), {});
  const imV = evalReal(toNode(im), {});
  const imNode = toNode(im);
  const imText = (neg: boolean): string => {
    // coeficiente en valor absoluto
    let body: string;
    if (neg) body = imNode.k === 'neg' ? toExpr(imNode.a) : `(${im.replace(/^\s*-\s*/, '')})`;
    else body = im;
    if (body === '1') return 'i';
    return /^[\w.]+$/.test(body) || /^[a-z]+\(.*\)$/i.test(body) ? `${body}i` : `(${body})i`;
  };
  const imIsZero = imV === 0;
  const reIsZero = reV === 0;
  if (imIsZero) return re;
  const negIm = imV < 0;
  const ipart = imText(negIm);
  const imPart = ipart === 'i' ? 'i' : ipart;
  if (reIsZero) return negIm ? `-${imPart}` : imPart;
  return `${re} ${negIm ? '-' : '+'} ${imPart}`;
}

function curveNodes(spec: PlotAnswer): [number, number][] {
  const snap = spec.snap ?? 1;
  const f = compile(spec.expr ?? '0', ['x']);
  const [x0, x1] = spec.x;
  const [y0, y1] = spec.y;
  const nodes: [number, number][] = [];
  const i0 = Math.ceil(x0 / snap - 1e-9);
  const i1 = Math.floor(x1 / snap + 1e-9);
  for (let i = i0; i <= i1 && i - i0 < 20000; i++) {
    const x = r9(i * snap);
    const y = f(x);
    if (!Number.isFinite(y)) continue;
    const ry = y / snap;
    if (Math.abs(ry - Math.round(ry)) > 1e-9) continue;
    const yy = r9(Math.round(ry) * snap);
    if (yy < y0 - 1e-9 || yy > y1 + 1e-9) continue;
    nodes.push([x, yy]);
  }
  return nodes;
}

/** Una respuesta que `checkAnswer` califica 'correct'. */
export function canonicalAnswer(spec: AnswerSpec): StudentAnswer {
  switch (spec.kind) {
    case 'number': {
      if (spec.special) return spec.special;
      if (spec.exact) return spec.exact;
      if (spec.fraction) {
        const f = toFraction(spec.value, FRACTION_MAX_DEN);
        if (f) return f.q === 1 ? String(f.p) : `${f.p}/${f.q}`;
      }
      return formatNumber(spec.value, 12);
    }
    case 'expr': return spec.plusC || spec.upToConstant ? `${spec.expr} + C` : spec.expr;
    case 'equation': return `${spec.lhs} = ${spec.rhs}`;
    case 'interval': return spec.value;
    case 'set': return spec.values.length === 0 ? { none: true } : spec.values.join(', ');
    case 'tuple': return [...spec.values];
    case 'matrix': return spec.rows.map((r) => [...r]);
    case 'complex': return complexString(spec.re, spec.im);
    case 'choice': return spec.correct;
    case 'multichoice': return [...spec.correct];
    case 'order': return spec.items.map((_, i) => i);
    case 'plot': {
      if (spec.mode === 'points') return (spec.points ?? []).map((p) => [p[0], p[1]] as [number, number]);
      const count = spec.count ?? 2;
      const nodes = curveNodes(spec);
      if (nodes.length < count) {
        throw new Error(
          `La curva y = ${spec.expr} no pasa por ${count} nodos de la cuadrícula (paso ${spec.snap ?? 1}) dentro de la ventana; solo encontré ${nodes.length}.`,
        );
      }
      const idx = new Set<number>();
      for (let k = 0; k < count; k++) idx.add(count === 1 ? Math.floor((nodes.length - 1) / 2) : Math.round((k * (nodes.length - 1)) / (count - 1)));
      let extra = 0;
      while (idx.size < count) idx.add(extra++);
      return [...idx].sort((a, b) => a - b).map((i) => nodes[i]!);
    }
    case 'multi': return spec.parts.map((p) => canonicalAnswer(p.answer));
  }
}

/* ------------------------------------------------------------------ */
/*  describeAnswer                                                      */
/* ------------------------------------------------------------------ */

const r = String.raw;

function optionText(o: string | ChoiceOption, i: number): string {
  if (typeof o === 'string') return o;
  return o.text ?? `Opción ${i + 1} (la figura)`;
}

function safeLatex(s: string, opts?: ParseOpts): string {
  try {
    return toLatex(s, opts);
  } catch {
    return s;
  }
}

function describeSimple(spec: SimpleAnswer): RichText {
  switch (spec.kind) {
    case 'number': {
      let body: string;
      if (spec.special === 'inf') body = r`\infty`;
      else if (spec.special === '-inf') body = r`-\infty`;
      else if (spec.special === 'dne') return 'No existe';
      else if (spec.exact) body = safeLatex(spec.exact);
      else if (spec.fraction) {
        const f = toFraction(spec.value, FRACTION_MAX_DEN);
        body = f && f.q !== 1 ? `${f.p < 0 ? '-' : ''}${r`\frac`}{${Math.abs(f.p)}}{${f.q}}` : formatNumber(spec.value, 10);
      } else body = formatNumber(spec.value, 10);
      return `$${body}$${spec.unit ? ' ' + spec.unit : ''}`;
    }
    case 'expr': return `$${spec.ode ? 'y = ' : ''}${safeLatex(spec.expr)}${spec.plusC || spec.upToConstant ? ' + C' : ''}$`;
    case 'equation': return `$${safeLatex(spec.lhs)} = ${safeLatex(spec.rhs)}$`;
    case 'interval': {
      try {
        return `$${intervalsToLatex(parseIntervals(spec.value))}$`;
      } catch {
        return `$${spec.value}$`;
      }
    }
    case 'set': {
      if (spec.values.length === 0) return 'No tiene solución';
      const body = spec.values.map((v) => safeLatex(v)).join(r`,\; `);
      return spec.label ? `$${spec.label} = ${body}$` : `$${body}$`;
    }
    case 'tuple': {
      const body = spec.values.map((v) => safeLatex(v)).join(r`,\ `);
      return spec.brackets === 'angle' ? `$${r`\left\langle `}${body}${r` \right\rangle`}$` : `$${r`\left(`}${body}${r`\right)`}$`;
    }
    case 'matrix': {
      const rows = spec.rows.map((row) => row.map((v) => safeLatex(v)).join(' & ')).join(r` \\ `);
      return `$${r`\begin{pmatrix} `}${rows}${r` \end{pmatrix}`}$`;
    }
    case 'complex': return `$${safeLatex(complexString(spec.re, spec.im), { complex: true })}$`;
    case 'choice': return optionText(spec.options[spec.correct]!, spec.correct);
    case 'multichoice': return spec.correct.map((i) => `- ${optionText(spec.options[i]!, i)}`).join('\n');
    case 'order': return spec.items.map((t, i) => `${i + 1}. ${t}`).join('\n');
    case 'plot': {
      if (spec.mode === 'points') {
        return `$${(spec.points ?? []).map((p) => `(${formatNumber(p[0], 6)}, ${formatNumber(p[1], 6)})`).join(r`,\; `)}$`;
      }
      return `Puntos sobre la gráfica de $y = ${safeLatex(spec.expr ?? '0')}$`;
    }
  }
}

/** La respuesta correcta lista para mostrarse (RichText con `$...$`). */
export function describeAnswer(spec: AnswerSpec): RichText {
  if (spec.kind === 'multi') {
    return spec.parts.map((p) => `- ${p.label}: ${describeSimple(p.answer).replace(/\n/g, ' ')}`).join('\n');
  }
  return describeSimple(spec);
}

/* ------------------------------------------------------------------ */
/*  isAnswerComplete                                                    */
/* ------------------------------------------------------------------ */

const nonEmpty = (a: unknown): boolean => isStr(a) && a.trim().length > 0;

/** ¿Ya hay algo que calificar en todos los campos? (habilita el botón "Comprobar"). */
export function isAnswerComplete(spec: AnswerSpec, answer: StudentAnswer | undefined): boolean {
  if (answer === undefined || answer === null) return false;
  switch (spec.kind) {
    case 'number': case 'expr': case 'equation': case 'interval': case 'complex':
      return nonEmpty(answer);
    case 'set':
      if (isStr(answer)) return nonEmpty(answer);
      return typeof answer === 'object' && !Array.isArray(answer) && 'none' in answer && answer.none === true;
    case 'tuple':
      return Array.isArray(answer) && answer.length === spec.values.length && (answer as unknown[]).every(nonEmpty);
    case 'matrix': {
      const R = spec.rows.length;
      const C = spec.rows[0]?.length ?? 0;
      return (
        Array.isArray(answer) &&
        answer.length === R &&
        (answer as unknown[]).every((row) => Array.isArray(row) && row.length === C && (row as unknown[]).every(nonEmpty))
      );
    }
    case 'choice':
      return typeof answer === 'number' && Number.isInteger(answer) && answer >= 0 && answer < spec.options.length;
    case 'multichoice':
      return Array.isArray(answer) && answer.length >= 1;
    case 'order':
      return Array.isArray(answer) && answer.length === spec.items.length;
    case 'plot':
      if (!Array.isArray(answer)) return false;
      return spec.mode === 'curve' ? answer.length === (spec.count ?? 2) : answer.length >= 1;
    case 'multi':
      return (
        Array.isArray(answer) &&
        answer.length === spec.parts.length &&
        spec.parts.every((p, i) => isAnswerComplete(p.answer, (answer as StudentAnswer[])[i]))
      );
  }
}

