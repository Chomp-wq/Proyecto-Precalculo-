/*
 * Con el contenido real: (a) la respuesta canónica se califica correcta y la vista previa la entiende;
 * (b) una muestra de ejercicios donde copiar el enunciado sin resolverlo NO cuenta como correcto.
 */
import { describe, expect, it } from 'vitest';
import { previewOf } from '@/content-ui/input/preview';
import { contentTopicIds, loadTopic } from '@/content/registry';
import { createRng } from '@/core/gen';
import { canonicalAnswer, checkAnswer, toExpr, tryParse } from '@/core/math';
import type { AnswerSpec, Level, Problem, SimpleAnswer, StudentAnswer } from '@/core/types';

const LEVELS: Level[] = [1, 2, 3];
const MODE = { number: 'expr', expr: 'expr', equation: 'equation', interval: 'interval', set: 'set', complex: 'complex' } as const;

/** Entradas escritas de una respuesta que la vista previa no entiende. */
function unreadable(spec: AnswerSpec, a: StudentAnswer): string[] {
  if (spec.kind === 'multi') return spec.parts.flatMap((p, i) => unreadable(p.answer, (a as StudentAnswer[])[i]!));
  if (typeof a !== 'string' || !(spec.kind in MODE)) return [];
  return previewOf(a, MODE[spec.kind as keyof typeof MODE]).kind === 'error' ? [a] : [];
}

describe('contenido real', () => {
  it('(a) la respuesta canónica se acepta y se puede previsualizar', async () => {
    const bad: string[] = [];
    for (const id of contentTopicIds()) {
      const topic = await loadTopic(id);
      for (const level of LEVELS) {
        for (let seed = 0; seed < 3; seed++) {
          const p = topic.generate(createRng(seed), { level });
          const canon = canonicalAnswer(p.answer);
          const r = checkAnswer(p.answer, canon);
          if (r.verdict !== 'correct') bad.push(`${id} L${level} s${seed}: ${JSON.stringify(canon)} → ${r.verdict}`);
          for (const t of unreadable(p.answer, canon)) bad.push(`${id} L${level} s${seed}: sin vista previa «${t}»`);
        }
      }
    }
    expect(bad).toEqual([]);
  }, 20000);

  const oracleExpr = (p: Problem): string | null => {
    const o = Array.isArray(p.oracle) ? p.oracle[0] : p.oracle;
    return o && (o.kind === 'equiv' || o.kind === 'value') ? o.expr : null;
  };
  /** «Divide $P$ entre $d$» → P/d, como lo teclearía quien solo copia. */
  const division = (p: Problem): string | null => {
    const m = /Divide \$([^$]+)\$ entre \$([^$]+)\$/.exec(p.statement);
    return m ? `(${m[1]})/(${m[2]})`.replace(/\{/g, '(').replace(/\}/g, ')') : null;
  };

  /** Forma leída (sin paréntesis de más): «((3x)) + 1» es la misma respuesta que «3x + 1». */
  const read = (s: string): string => {
    const r = tryParse(s);
    return r.ok ? toExpr(r.node) : s;
  };

  it.each([
    ['exponentes/operaciones-radicales', 'distributiva', oracleExpr],
    ['exponentes/operaciones-radicales', 'binomios', oracleExpr],
    ['reales/terminos-semejantes', 'distributiva', oracleExpr],
    ['reales/terminos-semejantes', 'parentesis-menos', oracleExpr],
    ['funciones/evaluar', 'expresion', oracleExpr],
    ['polinomiales/descartes-cotas', 'variaciones-menos-x', oracleExpr],
    ['transformaciones/composicion', 'formula', oracleExpr],
    ['polinomiales/division-larga', 'divisor-lineal', division],
  ] as const)('(b) %s (%s): copiar no basta', async (id, variant, copyOf) => {
    const topic = await loadTopic(id);
    const accepted: string[] = [];
    let tried = 0;
    for (const level of LEVELS) {
      for (let seed = 0; seed < 20; seed++) {
        const p = topic.generate(createRng(seed), { level, variant });
        const spec: SimpleAnswer = p.answer.kind === 'multi' ? p.answer.parts[0]!.answer : p.answer;
        const copy = copyOf(p);
        const canon = canonicalAnswer(spec) as string;
        // Si lo copiado ya es la respuesta, no hay nada que detectar.
        if (p.variant !== variant || copy === null || read(copy) === read(canon)) continue;
        tried++;
        if (checkAnswer(spec, copy).verdict === 'correct') accepted.push(`L${level} s${seed}: ${copy} (es ${canon})`);
      }
    }
    expect(tried).toBeGreaterThan(5);
    expect(accepted).toEqual([]);
  });
});
