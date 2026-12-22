/**
 * MOTOR MATEMÁTICO de Dominio (fachada pública). Todo lo demás en esta carpeta es interno.
 *
 * Mini-CAS numérico sin dependencias: interpreta lo que teclea el estudiante, lo muestra en LaTeX,
 * lo evalúa, decide equivalencias por muestreo determinista y califica todos los tipos de `AnswerSpec`.
 *
 * Archivos: `parser.ts` (lexer + parser), `print.ts` (toExpr / toLatex), `evaluate.ts` (real y complejo,
 * compile), `simplify.ts` (simplify / diff), `numeric.ts` (nDeriv / nIntegrate / nLimit / formatNumber),
 * `equiv.ts` (compareExpr), `intervals.ts`, `form.ts` (formas de respuesta), `scalar.ts` (números),
 * `check.ts` (checkAnswer, canonicalAnswer, describeAnswer, isAnswerComplete).
 *
 * AST (`Node`, ver `ast.ts`): `{k:'num',v}` · `{k:'var',name}` · `{k:'const',name:'pi'|'e'|'inf'|'i'}` ·
 * `{k:'neg',a}` · `{k:'bin',op:'+'|'-'|'*'|'/'|'^',a,b}` · `{k:'fact',a}` · `{k:'call',fn,args}`.
 * Los números del AST nunca son negativos (el signo es un `neg`); la multiplicación implícita es un `*`.
 */
export { MathSyntaxError } from './errors';
export type { Node } from './ast';
export type { ParseOpts } from './parser';
export { parse, tryParse } from './parser';
export { toLatex, tex, toExpr } from './print';
export { variables, evaluate, compile, evaluateComplex } from './evaluate';
export type { EquivOpts, EquivDetail } from './equiv';
export { equivalent, compareExpr } from './equiv';
export { simplify, diff } from './simplify';
export { nDeriv, nIntegrate, nLimit, formatNumber } from './numeric';
export type { IntervalPiece, IntervalSet } from './intervals';
export { parseIntervals, intervalsToLatex, normalizeIntervals, intervalsEqual } from './intervals';
export { checkAnswer, canonicalAnswer, describeAnswer, isAnswerComplete, parseSetText } from './check';
export { checkProblem, diagnoseWrong } from './diagnose';
export { nIntegrateInfo } from './numeric';
export type { IntegralInfo } from './numeric';
export { nPartial, nMultiIntegral, nSum } from './multinum';
export type { Bound } from './multinum';
export { analyzeOde, odeResidualNode, ODE_CONSTANTS } from './ode';
export type { OdeReport, OdeSpec } from './ode';
export { pointsOnRelation, scanRoots } from './implicit';
