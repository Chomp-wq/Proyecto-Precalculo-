/**
 * Oráculos: comprobación numérica independiente de que la respuesta del generador
 * es matemáticamente correcta (derivadas, integrales, límites, raíces…).
 */
import type { AnswerSpec, ExprAnswer, NumberAnswer, Oracle, SetAnswer, SimpleAnswer } from '@/core/types';
import { CALC_KINDS, checkCalcOracle, componentOf } from './oracles-calc';
import { errMsg, type Engine } from './engine';
import type { Reporter } from './report';
import { short } from './util';

export const MIN_POINTS = 8;
export const MAX_POINTS = 14;
export const REL = 1e-5;
export const ABS = 1e-7;

export const close = (a: number, b: number, rel = REL, abs = ABS): boolean => Math.abs(a - b) <= abs + rel * Math.max(Math.abs(a), Math.abs(b));

/** Puntos candidatos (deterministas, «feos» para evitar coincidencias), de los más a los menos probables. */
export function candidates(domain?: [number, number]): number[] {
  if (domain) {
    const [lo, hi] = domain;
    return Array.from({ length: 60 }, (_, i) => lo + ((hi - lo) * (i + 0.37)) / 60);
  }
  const out: number[] = [];
  for (let i = 0; i < 55; i++) out.push(-10.13 + i * 0.3711);
  for (let i = 0; i < 24; i++) out.push(-0.97 + i * 0.0831);
  for (let i = 0; i < 20; i++) out.push(0.21 + i * 0.1517);
  for (let i = 0; i < 20; i++) out.push(10.4 + i * 1.73);
  return out;
}

/** Pone nombres a los oráculos para los mensajes. */
export const label = (o: Oracle): string => `oráculo «${o.kind}»${o.part !== undefined ? ` (parte ${o.part + 1})` : ''}`;

export function targetAnswer(r: Reporter, field: string, ans: AnswerSpec, o: Oracle): SimpleAnswer | null {
  if (ans.kind === 'multi') {
    if (o.part === undefined) {
      r.add(field, `${label(o)}: la respuesta es «multi»; indica a qué parte se refiere con \`part\``);
      return null;
    }
    const p = ans.parts[o.part];
    if (!p) {
      r.add(field, `${label(o)}: no existe la parte ${o.part + 1} (hay ${ans.parts.length})`);
      return null;
    }
    return p.answer;
  }
  if (o.part !== undefined) {
    r.add(field, `${label(o)}: tiene \`part\` pero la respuesta no es «multi»`);
    return null;
  }
  return ans;
}

/** Valor de un extremo/punto dado como número o expresión (admite «inf»). */
export function scalar(E: Engine, v: number | string): number {
  if (typeof v === 'number') return v;
  try {
    return E.evaluate(v);
  } catch {
    return NaN;
  }
}

export function tryCompile(r: Reporter, field: string, o: Oracle, expr: string, vars: string[]): ((...v: number[]) => number) | null {
  try {
    return r.E.compile(expr, vars);
  } catch (e) {
    r.add(field, `${label(o)}: «${expr}» no se puede interpretar (${errMsg(e)})`);
    return null;
  }
}

export function vars(r: Reporter, field: string, o: Oracle, expr: string): string[] | null {
  try {
    return r.E.variables(expr);
  } catch (e) {
    r.add(field, `${label(o)}: «${expr}» no se puede interpretar (${errMsg(e)})`);
    return null;
  }
}

/** Valores de las demás variables (parámetros) para muestrear: fijos y «feos». */
export const OTHER = [1.37, 0.83, 2.11, -1.29];

/**
 * Compara `answer` (expr) con una función de referencia en varios puntos.
 * `ref(x, other)` devuelve el valor esperado o NaN si no es utilizable.
 */
export function compareAt(
  r: Reporter,
  field: string,
  o: Oracle,
  ans: ExprAnswer,
  v: string,
  extraVars: string[],
  ref: (x: number, others: Record<string, number>) => number,
  what: string,
): void {
  const av = vars(r, field, o, ans.expr);
  if (!av) return;
  const names = [...new Set([v, ...av, ...extraVars])];
  const g = tryCompile(r, field, o, ans.expr, names);
  if (!g) return;
  const dom = ans.domain?.[v];
  let used = 0;
  let bad = 0;
  let firstBad = '';
  for (const x of candidates(dom)) {
    if (used >= MAX_POINTS) break;
    const others: Record<string, number> = {};
    names.filter((n) => n !== v).forEach((n, i) => (others[n] = OTHER[i % OTHER.length]));
    const want = ref(x, others);
    const got = g(...names.map((n) => (n === v ? x : others[n])));
    if (!Number.isFinite(want) || !Number.isFinite(got)) continue;
    used++;
    // Las derivadas numéricas pierden precisión con valores grandes: tolerancia relativa al tamaño.
    if (!close(want, got, REL, ABS)) {
      bad++;
      if (!firstBad) firstBad = `${v} = ${round(x)}: ${what} = ${round(want)}, la respuesta da ${round(got)}`;
    }
  }
  if (used < MIN_POINTS) {
    r.add(field, `${label(o)}: solo se pudieron muestrear ${used} puntos válidos (mínimo ${MIN_POINTS}); revisa f, la respuesta o su dominio`, short(ans.expr));
  } else if (bad > 0.25 * used) {
    r.add(field, `${label(o)}: la respuesta NO coincide (${bad} de ${used} puntos): ${firstBad}`, `respuesta ${short(ans.expr, 50)}`);
  }
}

export const round = (n: number): number => Math.round(n * 1e6) / 1e6;

export function asNumber(r: Reporter, field: string, o: Oracle, a: SimpleAnswer): NumberAnswer | null {
  if (a.kind !== 'number') {
    r.add(field, `${label(o)} solo aplica a respuestas de tipo «number» (la respuesta es «${a.kind}»)`);
    return null;
  }
  return a;
}

export function asExpr(r: Reporter, field: string, o: Oracle, a: SimpleAnswer): ExprAnswer | null {
  if (a.kind !== 'expr') {
    r.add(field, `${label(o)} solo aplica a respuestas de tipo «expr» (la respuesta es «${a.kind}»)`);
    return null;
  }
  return a;
}

/** Tolerancia de comparación de un número esperado. */
export function numTol(a: NumberAnswer): { rel: number; abs: number } {
  return a.tol !== undefined ? { rel: 0, abs: a.tol + 1e-9 } : { rel: REL, abs: ABS };
}

function checkOne(r: Reporter, field: string, ansSpec: AnswerSpec, o: Oracle): void {
  const E = r.E;
  const target = (o.kind === 'critical' && ansSpec.kind === 'multi' && o.part === undefined) ? ansSpec : targetAnswer(r, field, ansSpec, o);
  if (!target) return;
  let a = target as SimpleAnswer;
  const v = ('var' in o && o.var) || 'x';
  if (o.component !== undefined) {
    const c = componentOf(r, field, o, a);
    if (!c) return;
    a = c;
  }
  if (CALC_KINDS.has(o.kind)) return void checkCalcOracle(r, field, ansSpec, a, o);
  switch (o.kind) {
    case 'derivative': {
      const order = (o.order ?? 1) as 1 | 2 | 3;
      if (![1, 2, 3].includes(order)) return void r.add(field, `${label(o)}: order debe ser 1, 2 o 3 (es ${String(o.order)})`);
      if (o.at !== undefined) {
        // Derivada evaluada en un punto: la respuesta es el NÚMERO f⁽ⁿ⁾(at).
        const nm = asNumber(r, field, o, a);
        if (!nm) return;
        const x0 = scalar(E, o.at);
        if (!Number.isFinite(x0)) return void r.add(field, `${label(o)}: «at» no es un número finito (${String(o.at)})`);
        const f1 = tryCompile(r, field, o, o.f, [v]);
        if (!f1) return;
        const got = E.nDeriv((t) => f1(t), x0, order);
        const tl = numTol(nm);
        if (!Number.isFinite(got)) return void r.add(field, `${label(o)}: no se pudo derivar numéricamente «${short(o.f, 40)}» en ${round(x0)}`);
        if (!close(got, nm.value, Math.max(tl.rel, 1e-4), Math.max(tl.abs, 1e-6))) {
          r.add(field, `${label(o)}: la derivada numérica en ${round(x0)} es ${round(got)} y la respuesta es ${round(nm.value)}`, short(o.f, 40));
        }
        return;
      }
      const ex = asExpr(r, field, o, a);
      if (!ex) return;
      const fv = vars(r, field, o, o.f);
      if (!fv) return;
      const others = fv.filter((n) => n !== v);
      const names = [v, ...others];
      const f = tryCompile(r, field, o, o.f, names);
      if (!f) return;
      compareAt(r, field, o, ex, v, others, (x, ot) => E.nDeriv((t) => f(...names.map((n) => (n === v ? t : ot[n] ?? OTHER[0]))), x, order), `f${"′".repeat(order)}(x) numérica`);
      return;
    }
    case 'antiderivative': {
      const ex = asExpr(r, field, o, a);
      if (!ex) return;
      const av = vars(r, field, o, ex.expr);
      const fv = vars(r, field, o, o.f);
      if (!av || !fv) return;
      const others = [...new Set([...av, ...fv])].filter((n) => n !== v);
      const names = [v, ...others];
      const f = tryCompile(r, field, o, o.f, names);
      const g = tryCompile(r, field, o, ex.expr, names);
      if (!f || !g) return;
      if (!ex.plusC) r.add(field, `${label(o)}: la respuesta debería llevar plusC: true (ans.antiderivative)`);
      // Se compara f(x) con la derivada numérica de la respuesta.
      const dom = ex.domain?.[v];
      let used = 0;
      let bad = 0;
      let firstBad = '';
      for (const x of candidates(dom)) {
        if (used >= MAX_POINTS) break;
        const ot: Record<string, number> = {};
        others.forEach((n, i) => (ot[n] = OTHER[i % OTHER.length]));
        const at = (t: number): number => g(...names.map((n) => (n === v ? t : ot[n])));
        const want = f(...names.map((n) => (n === v ? x : ot[n])));
        const got = E.nDeriv(at, x, 1);
        if (!Number.isFinite(want) || !Number.isFinite(got)) continue;
        used++;
        if (!close(want, got)) {
          bad++;
          if (!firstBad) firstBad = `${v} = ${round(x)}: f = ${round(want)}, la derivada de la respuesta da ${round(got)}`;
        }
      }
      if (used < MIN_POINTS) r.add(field, `${label(o)}: solo se pudieron muestrear ${used} puntos válidos (mínimo ${MIN_POINTS})`, short(ex.expr));
      else if (bad > 0.25 * used) r.add(field, `${label(o)}: la derivada de la respuesta NO es f (${bad} de ${used} puntos): ${firstBad}`, `respuesta ${short(ex.expr, 50)}`);
      return;
    }
    case 'integral': {
      const nm = asNumber(r, field, o, a);
      if (!nm) return;
      const fv = vars(r, field, o, o.f);
      if (!fv) return;
      const f = tryCompile(r, field, o, o.f, [v]);
      if (!f) return;
      const lo = scalar(E, o.a);
      const hi = scalar(E, o.b);
      if (Number.isNaN(lo) || Number.isNaN(hi)) return void r.add(field, `${label(o)}: los límites a=${String(o.a)}, b=${String(o.b)} no son valores válidos`);
      const got = E.nIntegrate((t) => f(t), lo, hi);
      if (nm.special) {
        const diverges = !Number.isFinite(got) || Math.abs(got) > 1e8;
        if (!diverges) r.add(field, `${label(o)}: la respuesta es «${nm.special}» pero la integral numérica da ${round(got)}`);
        return;
      }
      const t = numTol(nm);
      if (!Number.isFinite(got)) return void r.add(field, `${label(o)}: la integral numérica de ${o.f} en [${lo}, ${hi}] no converge (${got})`);
      if (!close(got, nm.value, t.rel, t.abs)) r.add(field, `${label(o)}: la integral numérica da ${round(got)} y la respuesta es ${round(nm.value)}`, `∫ ${short(o.f, 30)} de ${o.a} a ${o.b}`);
      return;
    }
    case 'limit': {
      const nm = asNumber(r, field, o, a);
      if (!nm) return;
      const f = tryCompile(r, field, o, o.f, [v]);
      if (!f) return;
      const at = scalar(E, o.at);
      if (Number.isNaN(at)) return void r.add(field, `${label(o)}: el punto «${String(o.at)}» no es válido`);
      const got = E.nLimit((t) => f(t), at, o.side ?? 'both');
      if (nm.special === 'inf') {
        if (got !== Infinity) r.add(field, `${label(o)}: la respuesta es «inf» pero el límite numérico da ${round(got)}`);
      } else if (nm.special === '-inf') {
        if (got !== -Infinity) r.add(field, `${label(o)}: la respuesta es «-inf» pero el límite numérico da ${round(got)}`);
      } else if (nm.special === 'dne') {
        if (!Number.isNaN(got)) r.add(field, `${label(o)}: la respuesta es «dne» pero el límite numérico da ${round(got)}`);
      } else {
        const t = numTol(nm);
        if (!Number.isFinite(got)) r.add(field, `${label(o)}: el límite numérico da ${got} y la respuesta es ${round(nm.value)}`, `lím ${short(o.f, 30)} cuando ${v}→${o.at}`);
        else if (!close(got, nm.value, Math.max(t.rel, 1e-4), Math.max(t.abs, 1e-6))) r.add(field, `${label(o)}: el límite numérico da ${round(got)} y la respuesta es ${round(nm.value)}`, `lím ${short(o.f, 30)} cuando ${v}→${o.at}`);
      }
      return;
    }
    case 'roots': {
      const rhs = o.rhs ?? '0';
      let values: string[] = [];
      let tol = 0;
      if (a.kind === 'set') {
        const s = a as SetAnswer;
        values = s.values;
        tol = s.tol ?? 0;
        if (values.length === 0) return; // «sin solución»: no hay nada que sustituir
      } else if (a.kind === 'number') {
        const n = a as NumberAnswer;
        if (n.special) return void r.add(field, `${label(o)}: no aplica a una respuesta «special»`);
        values = [String(n.value)];
        tol = n.tol ?? 0;
      } else {
        return void r.add(field, `${label(o)} solo aplica a respuestas «set» o «number» (la respuesta es «${a.kind}»)`);
      }
      const lv = vars(r, field, o, o.lhs);
      const rv = vars(r, field, o, rhs);
      if (!lv || !rv) return;
      const stray = [...new Set([...lv, ...rv])].filter((n) => n !== v);
      if (stray.length) return void r.add(field, `${label(o)}: lhs/rhs usan «${stray.join('», «')}» además de «${v}» (indica la incógnita con \`var\`)`);
      const L = tryCompile(r, field, o, o.lhs, [v]);
      const R = tryCompile(r, field, o, rhs, [v]);
      if (!L || !R) return;
      for (const raw of values) {
        const x = scalar(E, raw);
        if (!Number.isFinite(x)) {
          r.add(field, `${label(o)}: el valor «${raw}» de la respuesta no es un número real`);
          continue;
        }
        const l = L(x);
        const rr = R(x);
        if (!Number.isFinite(l) || !Number.isFinite(rr)) {
          r.add(field, `${label(o)}: con ${v} = ${raw} la ecuación no está definida (lhs=${l}, rhs=${rr})`);
          continue;
        }
        // Escala: tamaño de los términos alrededor de la raíz.
        const scale = Math.max(1, Math.abs(l), Math.abs(rr), Math.abs(L(x + 1)), Math.abs(L(x - 1)), Math.abs(R(x + 1)), Math.abs(R(x - 1)));
        let allowed = ABS + REL * scale;
        if (tol > 0) {
          const slope = Math.abs(E.nDeriv((t) => L(t) - R(t), x, 1));
          allowed += (Number.isFinite(slope) ? slope : scale) * tol;
        }
        const res = Math.abs(l - rr);
        if (res > allowed) r.add(field, `${label(o)}: ${v} = ${raw} NO satisface la ecuación: lhs = ${round(l)}, rhs = ${round(rr)} (diferencia ${round(res)})`, `${short(o.lhs, 30)} = ${short(rhs, 20)}`);
      }
      return;
    }
    case 'value': {
      const nm = asNumber(r, field, o, a);
      if (!nm) return;
      let got: number;
      try {
        got = E.evaluate(o.expr, o.at ?? {});
      } catch (e) {
        return void r.add(field, `${label(o)}: «${o.expr}» no se puede evaluar (${errMsg(e)})`);
      }
      const t = numTol(nm);
      if (!Number.isFinite(got)) return void r.add(field, `${label(o)}: «${o.expr}» no está definida con ${JSON.stringify(o.at ?? {})}`);
      if (!close(got, nm.value, t.rel, t.abs)) r.add(field, `${label(o)}: el valor de la expresión es ${round(got)} y la respuesta es ${round(nm.value)}`, `${short(o.expr, 40)} con ${JSON.stringify(o.at ?? {})}`);
      return;
    }
    case 'equiv': {
      const ex = asExpr(r, field, o, a);
      if (!ex) return;
      const ov = vars(r, field, o, o.expr);
      const av = vars(r, field, o, ex.expr);
      if (!ov || !av) return;
      const vs = o.vars ?? [...new Set([...ov, ...av])];
      let same: boolean;
      try {
        same = E.equivalent(ex.expr, o.expr, { vars: vs, domain: ex.domain });
      } catch (e) {
        return void r.add(field, `${label(o)}: equivalent lanzó una excepción (${errMsg(e)})`);
      }
      if (!same) r.add(field, `${label(o)}: la respuesta NO es equivalente a la expresión original`, `${short(ex.expr, 40)} ≢ ${short(o.expr, 40)}`);
      return;
    }
    default:
      r.add(field, `oráculo desconocido «${String((o as { kind?: unknown }).kind)}»`);
  }
}

/** Valida todos los oráculos de un problema. Devuelve las partes que tienen oráculo. */
export function validateOracles(r: Reporter, field: string, ans: AnswerSpec, oracle: Oracle | Oracle[] | undefined): Set<number> {
  const parts = new Set<number>();
  if (oracle === undefined) return parts;
  const list = Array.isArray(oracle) ? oracle : [oracle];
  for (const o of list) {
    if (!o || typeof o !== 'object') {
      r.add(field, 'oráculo inválido');
      continue;
    }
    if (o.part !== undefined) parts.add(o.part);
    else if (ans.kind !== 'multi') parts.add(0);
    if (!r.engineOn) continue;
    checkOne(r, field, ans, o);
  }
  return parts;
}
