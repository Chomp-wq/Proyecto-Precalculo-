/** Evaluación de la calculadora: grados/radianes y `Ans`. Sin dependencias de React. */
import { evaluate, formatNumber, tryParse, variables, type Node } from '@/core/math';

const TRIG = new Set(['sin', 'cos', 'tan', 'cot', 'sec', 'csc']);
const INV_TRIG = new Set(['asin', 'acos', 'atan', 'acot', 'asec', 'acsc']);

const num = (v: number): Node => ({ k: 'num', v });
const PI: Node = { k: 'const', name: 'pi' };
const bin = (op: '*' | '/', a: Node, b: Node): Node => ({ k: 'bin', op, a, b });

/** Reinterpreta las funciones trigonométricas en grados sexagesimales. */
export function toDegrees(n: Node): Node {
  switch (n.k) {
    case 'neg': return { k: 'neg', a: toDegrees(n.a) };
    case 'fact': return { k: 'fact', a: toDegrees(n.a) };
    case 'bin': return { k: 'bin', op: n.op, a: toDegrees(n.a), b: toDegrees(n.b) };
    case 'call': {
      const args = n.args.map(toDegrees);
      if (TRIG.has(n.fn)) return { k: 'call', fn: n.fn, args: [bin('/', bin('*', args[0]!, PI), num(180))] };
      if (INV_TRIG.has(n.fn)) return bin('/', bin('*', { k: 'call', fn: n.fn, args }, num(180)), PI);
      return { k: 'call', fn: n.fn, args };
    }
    default: return n;
  }
}

export type CalcOutcome = { ok: true; value: number; text: string } | { ok: false; message: string };

/** Variable interna que representa `Ans` (el analizador no conoce palabras sueltas). */
const ANS_VAR = 'omega';

export function calculate(text: string, opts: { degrees: boolean; ans: number | null }): CalcOutcome {
  const src = text.trim();
  if (!src) return { ok: false, message: 'Escribe una operación' };
  const replaced = src.replace(/ans/g, ANS_VAR);
  const r = tryParse(replaced);
  if (!r.ok) return { ok: false, message: r.error.message };
  const free = variables(r.node);
  if (free.some((v) => v !== ANS_VAR)) return { ok: false, message: 'La calculadora solo evalúa números, sin letras' };
  if (free.includes(ANS_VAR) && opts.ans === null) return { ok: false, message: 'Todavía no hay una respuesta anterior (Ans)' };
  const node = opts.degrees ? toDegrees(r.node) : r.node;
  const value = evaluate(node, opts.ans === null ? {} : { [ANS_VAR]: opts.ans });
  if (Number.isNaN(value)) return { ok: false, message: 'No está definido (o no es un número real)' };
  return { ok: true, value, text: formatNumber(value, 10) };
}
