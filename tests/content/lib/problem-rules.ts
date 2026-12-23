/**
 * Reglas sobre un ejercicio completo: que no se regale la respuesta, que haya calculadora si hace falta,
 * que copiar el enunciado no baste y que la respuesta que se muestra se pueda teclear.
 */
import type { AnswerSpec, Problem, SimpleAnswer, StudentAnswer } from '@/core/types';
import { toExpr, tryParse } from '@/core/math';
import type { Engine } from './engine';
import { latexToInput } from './latex';
import { excerpt } from './excerpt';
import { proseOf } from './style';
import type { Issue } from './text';

export interface Found extends Issue {
  field: string;
}

const safe = <T>(f: () => T): T | null => {
  try {
    return f();
  } catch {
    return null;
  }
};

/* -------------------------------------------------------------------------- */
/*  Pistas y preguntas que regalan la respuesta                                */
/* -------------------------------------------------------------------------- */

/** LaTeX comparable: sin espacios, `\left`, `\dfrac` ni llaves de un solo carácter. */
const norm = (latex: string): string =>
  latex
    .replace(/\\[,;:! ]|\\(?:left|right|displaystyle|quad|qquad)(?![a-zA-Z])|~/g, '')
    .replace(/\\[dt]frac/g, '\\frac')
    .replace(/\s+/g, '')
    .replace(/\{(\w)\}/g, '$1')
    .replace(/\.$/, '');

/** Lo que puede preceder o seguir a un resultado completo dentro de una fórmula. */
const BEFORE = /(?:^|=|\\approx|\\to|\\Rightarrow|\\implies|,|;|:)$/;
const AFTER = /^(?:$|=|\\approx|,|;|\.(?!\d)|\\text)/;
/** Sin letras (salvo π y los comandos): coincide por casualidad en muchas cuentas intermedias. */
const isValue = (answer: string): boolean => !/[a-zA-Z]/.test(answer.replace(/\\[a-zA-Z]+/g, ''));
/** Un entero de una o dos cifras («-1», «54») aparece solo en cualquier pista: no dice nada. */
const SMALL_NUMBER = /^-?\d{1,2}$/;
/** La fórmula no se presenta como resultado: es un factor de la cuenta. */
const OPERAND = /(?:\bpor|\bentre|\bsin el)\s*$/i;
/** Un par dicho como intervalo o como dato del dibujo no es la respuesta. */
const NOT_THE_PAIR = /(?:intervalo|cruce|vértice)s?\s*(?:abierto\s*)?$/i;

/**
 * ¿La fórmula presenta `answer` como resultado? Un valor sin letras solo cuenta si es toda la fórmula:
 * «\cos\pi = -1» o «x^{2} = 2\cdot 5 = 10» son cuentas intermedias.
 */
function containsResult(math: string, answer: string): boolean {
  const s = norm(math);
  if (isValue(answer)) return s === answer;
  for (let i = s.indexOf(answer); i >= 0; i = s.indexOf(answer, i + 1)) {
    if (BEFORE.test(s.slice(0, i)) && AFTER.test(s.slice(i + answer.length))) return true;
  }
  return false;
}

/** La primera fórmula de `text` que entrega alguno de los resultados. */
function revealing(text: string, results: string[]): string | undefined {
  for (const m of text.matchAll(/\$\$?([^$]+)\$\$?/g)) {
    const before = text.slice(0, m.index);
    if (OPERAND.test(before)) continue;
    const found = results.some((a) => containsResult(m[1], a) && !(a.startsWith('(') && NOT_THE_PAIR.test(before)));
    if (found) return m[1];
  }
  return undefined;
}

/** Resultados que se muestran, normalizados (sin unidad). Las opciones y listas de textos no cuentan. */
function shownResults(E: Engine, spec: AnswerSpec): string[] {
  if (spec.kind === 'multi') return spec.parts.flatMap((p) => shownResults(E, p.answer));
  if (spec.kind === 'choice' || spec.kind === 'multichoice' || spec.kind === 'order' || spec.kind === 'plot') return [];
  const d = safe(() => E.describeAnswer(spec));
  const math = d === null ? null : /^\$([\s\S]*)\$/.exec(d)?.[1];
  return math ? [norm(math)] : [];
}

const ASKED = /\(\s*(?:escribe|teclea)\s+([^()]*(?:\([^()]*\)[^()]*)*?)\s*\)/gi;

export function giveawayIssues(E: Engine, p: Problem): Found[] {
  const out: Found[] = [];
  const statement = norm(p.statement);
  const results = shownResults(E, p.answer).filter((a) => a.length > 1 && !SMALL_NUMBER.test(a) && !statement.includes(a));
  const look = (field: string, text: string, pending: string[]): void => {
    const found = revealing(text, pending);
    if (found !== undefined) out.push({ field, rule: 'revela la respuesta final', at: excerpt(found) });
  };
  (p.hints ?? []).forEach((h, i) => look(`pista ${i + 1}`, h, results));
  const steps = p.solution ?? [];
  steps.forEach((s, i) => {
    if (!s.ask) return;
    const field = `paso ${i + 1}.ask.prompt`;
    // En la práctica guiada, lo que ya se obtuvo en un paso anterior se puede volver a usar.
    const earlier = norm(steps.slice(0, i).map((x) => `${x.text} ${x.math ?? ''}`).join(' '));
    look(field, s.ask.prompt, results.filter((a) => !earlier.includes(a)));
    for (const m of s.ask.prompt.matchAll(ASKED)) {
      const typed = m[1].replace(/\$/g, '').trim();
      const specs: AnswerSpec[] = [s.ask.answer, p.answer];
      // Un «(escribe no)» o una sola letra es formato, no resultado.
      if (specs.some((a) => a.kind !== 'choice' && a.kind !== 'multi' && safe(() => E.checkAnswer(a, typed))?.verdict === 'correct')) {
        out.push({ field, rule: '«(escribe X)» donde X es la respuesta', at: excerpt(m[0]) });
      }
    }
  });
  return out;
}

/* -------------------------------------------------------------------------- */
/*  Signos en lo que se muestra como resultado                                 */
/* -------------------------------------------------------------------------- */

/**
 * «… + (−2)» en un resultado: debió escribirse como resta. No cuenta si el paréntesis es base de una potencia
 * («(−3)^2»). En los pasos no se revisa: ahí sustituir así es correcto.
 */
const PLUS_NEGATIVE = /\+\s*\\left\s*\(\s*-\s*(?:\d+(?:\.\d+)?|\\[dt]?frac\s*\{\d+\}\s*\{\d+\})\s*\\right\s*\)(?!\s*\^)/;

export function signIssues(E: Engine, p: Problem): Found[] {
  const shown: [string, string | null | undefined][] = [
    ['describeAnswer', safe(() => E.describeAnswer(p.answer))],
    ['answerLatex', p.answerLatex],
  ];
  return shown.flatMap(([field, text]) => {
    const m = text ? PLUS_NEGATIVE.exec(text) : null;
    return m ? [{ field, rule: 'signo «+ \\left(-…»: en una suma se escribe como resta (fmt.terms)', at: excerpt(text!, m.index) }] : [];
  });
}

/* -------------------------------------------------------------------------- */
/*  Calculadora                                                                */
/* -------------------------------------------------------------------------- */

const ROUNDING = /redonde|aproximad|aproxima(?![\p{L}]*\s+(?:lineal|cuadrática))|(?:un|dos|tres|cuatro|\d) (?:cifras )?decimal(?:es)?|décimas?|centésimas?|milésimas?/iu;

const hasTolerance = (a: AnswerSpec): boolean =>
  a.kind === 'multi' ? a.parts.some((p) => hasTolerance(p.answer)) : 'tol' in a && !!a.tol;

export function calcIssues(p: Problem): Found[] {
  if (p.calc || !hasTolerance(p.answer) || !ROUNDING.test(p.statement)) return [];
  return [{ field: 'calc', rule: 'pide redondear (respuesta con tolerancia) y no permite la calculadora (calc: true)' }];
}

/* -------------------------------------------------------------------------- */
/*  Copiar el enunciado                                                        */
/* -------------------------------------------------------------------------- */

/** Forma leída: «((3x)) + 1» es lo mismo que «3x + 1». */
const read = (s: string): string => {
  const r = tryParse(s);
  return r.ok ? toExpr(r.node) : s;
};

const OPERATION = /[-+*/^]|sqrt|cbrt|abs|[0-9a-z]\s*\(/;

/** Lo que teclearía quien solo copia la expresión principal del enunciado. */
export function copiesOf(statement: string): string[] {
  const out: string[] = [];
  const division = /[Dd]ivide \$([^$]+)\$ (?:entre|por) \$([^$]+)\$/.exec(statement);
  if (division) {
    const [a, b] = [latexToInput(division[1]), latexToInput(division[2])];
    if (a && b) out.push(`(${a})/(${b})`);
  }
  // La expresión principal es la fórmula más larga; de «f(x) = …» se copia lo de la derecha.
  const main = proseOf(statement).math.sort((a, b) => b.length - a.length)[0];
  if (main !== undefined) {
    const whole = latexToInput(main.replace(/[.,]\s*$/, ''));
    if (whole !== null) {
      const sides = whole.split('=');
      const copy = sides.length === 2 && /^\s*[a-z](?:\([a-z]\))?\s*$/i.test(sides[0]) ? sides[1].trim() : whole;
      if (OPERATION.test(copy)) out.push(copy);
    }
  }
  return out;
}

export function copyIssues(E: Engine, p: Problem): Found[] {
  const copies = copiesOf(p.statement);
  if (!copies.length) return [];
  const specs: SimpleAnswer[] = p.answer.kind === 'multi' ? p.answer.parts.map((x) => x.answer) : [p.answer];
  for (const spec of specs) {
    if (spec.kind !== 'number' && spec.kind !== 'expr' && spec.kind !== 'equation') continue;
    const canon = safe(() => E.canonicalAnswer(spec));
    if (typeof canon !== 'string') continue;
    for (const copy of copies) {
      // Si lo copiado ya es la respuesta, no hay nada que detectar.
      if (read(copy) !== read(canon) && safe(() => E.checkAnswer(spec, copy))?.verdict === 'correct') {
        return [{ field: 'enunciado', rule: 'copiar el enunciado sin resolverlo se califica «correct»', at: excerpt(`${copy} (es ${canon})`, 0, 90) }];
      }
    }
  }
  return [];
}

/* -------------------------------------------------------------------------- */
/*  Teclear lo que se muestra                                                  */
/* -------------------------------------------------------------------------- */

/** Parte una lista de LaTeX por comas que no estén dentro de llaves o paréntesis. */
function splitTop(s: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let cur = '';
  for (const c of s) {
    if (c === '{' || c === '(' || c === '[') depth++;
    else if (c === '}' || c === ')' || c === ']') depth--;
    if (c === ',' && depth === 0) {
      out.push(cur.replace(/\\[;: ]?\s*$/, ''));
      cur = '';
    } else cur += c;
  }
  return [...out, cur];
}

/** La respuesta mostrada convertida en lo que se teclearía, o `null` si no es tecleable. */
export function typedFrom(spec: SimpleAnswer, shown: string): StudentAnswer | null {
  if (spec.kind === 'set' && spec.values.length === 0) return { none: true };
  if (spec.kind === 'number' && spec.special === 'dne') return 'dne';
  const m = /^\$([\s\S]*)\$/.exec(shown);
  if (!m) return null;
  let body = m[1];
  const all = (xs: (string | null)[]): string[] | null => (xs.every((x) => x !== null) ? (xs as string[]) : null);
  switch (spec.kind) {
    case 'number':
    case 'equation':
    case 'complex':
      return latexToInput(body);
    case 'expr':
      return latexToInput(spec.ode ? body.replace(/^y = /, '') : body);
    case 'interval':
      return latexToInput(body.replace(/\\mathbb\{R\}/g, 'R'));
    case 'set': {
      if (spec.label) body = body.slice(body.indexOf('=') + 1);
      const items = all(splitTop(body).map(latexToInput));
      return items && items.join(', ');
    }
    case 'tuple':
      return all(splitTop(body.replace(/^\\left(?:\(|\\langle)\s*/, '').replace(/\s*\\(?:right\)|right\\rangle)$/, '')).map(latexToInput));
    case 'matrix': {
      const rows = body.replace(/\\(?:begin|end)\{pmatrix\}/g, '').split('\\\\');
      const cells = rows.map((r) => all(r.split('&').map(latexToInput)));
      return cells.every((c) => c !== null) ? (cells as string[][]) : null;
    }
    default:
      return null;
  }
}

export function typedBackIssues(E: Engine, p: Problem): Found[] {
  const specs: SimpleAnswer[] = p.answer.kind === 'multi' ? p.answer.parts.map((x) => x.answer) : [p.answer];
  const out: Found[] = [];
  specs.forEach((spec, i) => {
    const shown = safe(() => E.describeAnswer(spec));
    if (shown === null) return;
    const typed = typedFrom(spec, shown);
    if (typed === null) return;
    const res = safe(() => E.checkAnswer(spec, typed));
    if (res && res.verdict !== 'correct') {
      out.push({
        field: specs.length > 1 ? `describeAnswer (parte ${i + 1})` : 'describeAnswer',
        rule: `la respuesta que se muestra, tecleada tal cual, se califica «${res.verdict}»`,
        at: excerpt(`${shown} → ${JSON.stringify(typed)}`, 0, 100),
      });
    }
  });
  return out;
}
