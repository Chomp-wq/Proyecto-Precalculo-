/* Tipo de descuido (`CheckResult.kind`) en checkAnswer y checkProblem. */
import { describe, expect, it } from 'vitest';
import { contentTopicIds, loadTopic } from '@/content/registry';
import { createRng } from '@/core/gen';
import { canonicalAnswer, checkAnswer, checkProblem } from '@/core/math';
import type { AnswerSpec, ErrorKind, Oracle, Problem, SimpleAnswer, StudentAnswer, Verdict } from '@/core/types';

const num = (value: number, extra: object = {}): SimpleAnswer => ({ kind: 'number', value, ...extra });
const ex = (expr: string, extra: object = {}): SimpleAnswer => ({ kind: 'expr', expr, ...extra });
const set = (...values: string[]): AnswerSpec => ({ kind: 'set', values });
const DERIVATIVE = { kind: 'derivative' } as Oracle;

type Case = [string, AnswerSpec, StudentAnswer, ErrorKind | undefined, Verdict?];

const CASES: Case[] = [
  ['número: signo', num(7), '-7', 'sign'],
  ['expresión: signo', ex('2x+1'), '-2x-1', 'sign'],
  ['ecuación: signo', { kind: 'equation', lhs: 'y', rhs: '2x+1', form: 'explicit' }, 'y = -2x - 1', 'sign'],
  ['conjunto: signos', set('2', '3'), '-2, -3', 'sign'],
  ['tupla: signos', { kind: 'tuple', values: ['1', '2'] }, ['-1', '-2'], 'sign'],
  ['matriz: signos', { kind: 'matrix', rows: [['1', '2'], ['3', '4']] }, [['-1', '-2'], ['-3', '-4']], 'sign'],
  ['complejo: conjugado', { kind: 'complex', re: '2', im: '3' }, '2 - 3i', 'sign'],
  ['complejo: opuesto', { kind: 'complex', re: '2', im: '3' }, '-2 - 3i', 'sign'],
  ['vector en sentido contrario', { kind: 'tuple', values: ['1', '2'], match: 'same-direction' }, ['-1', '-2'], 'sign'],
  ['número: factor entero', num(7), '14', 'factor'],
  ['número: factor π', num(5), '5pi', 'factor'],
  ['expresión: factor', ex('x^2'), '5x^2', 'factor'],
  ['integral: factor', ex('x^2', { plusC: true }), '3x^2 + C', 'factor'],
  ['expresión: constante', ex('x^2+1'), 'x^2+4', 'constant'],
  ['número: recíproco', num(7), '1/7', 'reciprocal'],
  ['número: grados', num(Math.PI / 7), String(180 / 7), 'angle-unit'],
  ['expresión: grados', ex('sin(x)'), 'sin(pi*x/180)', 'angle-unit'],
  ['tupla: coordenadas', { kind: 'tuple', values: ['1', '2'] }, ['2', '1'], 'order'],
  ['conjunto ordenado al revés', { kind: 'set', values: ['1', '2'], ordered: true }, '2, 1', 'order'],
  ['matriz transpuesta', { kind: 'matrix', rows: [['1', '2'], ['3', '4']] }, [['1', '3'], ['2', '4']], 'order'],
  ['complejo: partes', { kind: 'complex', re: '2', im: '3' }, '3 + 2i', 'order'],
  ['orden inverso', { kind: 'order', items: ['a', 'b', 'c'] }, [2, 1, 0], 'order'],
  ['orden: dos vecinos', { kind: 'order', items: ['a', 'b', 'c'] }, [1, 0, 2], 'order'],
  ['intervalo: complemento', { kind: 'interval', value: '(-inf, 2]' }, '(2, inf)', 'complement'],
  ['intervalo: al revés', { kind: 'interval', value: '(1, 3)' }, '(-3, -1)', 'complement'],
  ['faltan soluciones', set('2', '3'), '2', 'missing-solutions'],
  ['faltan soluciones con variables', { kind: 'set', values: ['a', '-a'], vars: ['a'] }, 'a', 'missing-solutions'],
  ['sobran soluciones', set('2'), '2, 5', 'extra-solutions'],
  ['derivó en vez de integrar', ex('x^3', { plusC: true }), '3x^2', 'derive-integrate'],
  ['falta + C', ex('x^3', { plusC: true }), 'x^3', 'missing-c', 'almost'],
  ['EDO sin constante', ex('C*e^x', { ode: { residual: 'y1 - y', order: 1 } }), 'e^x', 'missing-c', 'almost'],
  ['fracción sin simplificar', num(0.5, { fraction: true }), '2/4', 'form', 'almost'],
  ['expresión sin desarrollar', ex('x^2+2x+1', { form: 'expanded' }), '(x+1)^2', 'form', 'almost'],
  ['ecuación sin despejar', { kind: 'equation', lhs: 'y', rhs: '2x+1', form: 'explicit' }, 'y - 1 = 2x', 'form', 'almost'],
  ['tupla sin simplificar', { kind: 'tuple', values: ['1/2', '1'] }, ['2/4', '1'], 'form', 'almost'],
  ['decimal por valor exacto', num(Math.SQRT2, { exact: 'sqrt(2)' }), '1.4142', 'rounding', 'almost'],
  ['decimal redondeado', num(1 / 3), '0.333', 'rounding', 'almost'],
  // cualquier otro error no recibe tipo
  ['número cualquiera', num(7), '12', undefined],
  ['expresión cualquiera', ex('x^2+1'), 'x^3-2', undefined],
  ['conjunto cualquiera', set('2', '3'), '7, 8', undefined],
  ['una buena y una mala', set('2', '3'), '2, 8', undefined],
  ['intervalo cualquiera', { kind: 'interval', value: '(1, 3)' }, '(0, 7)', undefined],
  ['tupla cualquiera', { kind: 'tuple', values: ['1', '2'] }, ['5', '9'], undefined],
  ['opción', { kind: 'choice', options: ['a', 'b'], correct: 0 }, 1, undefined],
  ['sin dominio', ex('ln(abs(x))'), 'ln(x)', undefined, 'almost'],
];

const problem = (answer: AnswerSpec, extra: Partial<Problem> = {}): Pick<Problem, 'answer' | 'traps' | 'oracle'> => ({ answer, ...extra });

describe('kind por clase de respuesta', () => {
  it.each(CASES)('%s', (_, spec, answer, kind, verdict = 'incorrect') => {
    const r = checkProblem(problem(spec), answer);
    expect(r.verdict).toBe(verdict);
    expect(r.kind).toBe(kind);
  });

  it('integró en vez de derivar', () => {
    const r = checkProblem(problem(ex('2x'), { oracle: DERIVATIVE }), 'x^2');
    expect(r.kind).toBe('derive-integrate');
  });

  it('correcta e inválida nunca llevan kind', () => {
    for (const [, spec] of CASES) {
      if (spec.kind === 'expr' && spec.ode) continue;
      const ok = checkProblem(problem(spec), canonicalAnswer(spec));
      expect(ok.verdict).toBe('correct');
      expect(ok).not.toHaveProperty('kind');
      expect(checkProblem(problem(spec), '')).not.toHaveProperty('kind');
    }
  });

  it('checkAnswer ya trae el tipo de los «casi»', () => {
    expect(checkAnswer(ex('x^3', { plusC: true }), 'x^3').kind).toBe('missing-c');
  });

  it('las trampas conservan su mensaje y toman el tipo genérico', () => {
    const traps = [{ answer: '-7', message: 'Mensaje del autor' }, { answer: '12', message: 'Otro' }];
    expect(checkProblem(problem(num(7), { traps }), '-7')).toEqual({ verdict: 'incorrect', message: 'Mensaje del autor', kind: 'sign' });
    expect(checkProblem(problem(num(7), { traps }), '12')).toEqual({ verdict: 'incorrect', message: 'Otro' });
  });

  it('multi: solo si las partes falladas comparten el tipo', () => {
    const spec: AnswerSpec = { kind: 'multi', parts: [{ label: 'a', answer: num(3) }, { label: 'b', answer: num(5) }, { label: 'c', answer: num(8) }] };
    const kind = (a: string[]) => checkProblem(problem(spec), a).kind;
    expect(kind(['-3', '5', '8'])).toBe('sign');
    expect(kind(['-3', '-5', '8'])).toBe('sign');
    expect(kind(['-3', '10', '8'])).toBeUndefined();
    expect(kind(['-3', '17', '8'])).toBeUndefined();
    const almost: AnswerSpec = { kind: 'multi', parts: [{ label: 'a', answer: ex('x', { plusC: true }) }, { label: 'b', answer: num(5) }] };
    expect(checkProblem(problem(almost), ['x', '5'])).toMatchObject({ verdict: 'almost', kind: 'missing-c' });
  });
});

describe('temas reales', () => {
  it('canónica × −1 es «signo»; la correcta no lleva kind', async () => {
    const all = contentTopicIds();
    const step = Math.max(1, Math.floor(all.length / 120));
    let topics = 0;
    for (let i = 0; i < all.length && topics < 40; i += step) {
      const topic = await loadTopic(all[i]!);
      let used = false;
      for (let seed = 1; seed <= 12; seed++) {
        const p = topic.generate(createRng(seed), { level: 2 });
        const canon = canonicalAnswer(p.answer);
        const ok = checkProblem(p, canon);
        expect(ok.verdict, topic.id).toBe('correct');
        expect(ok, topic.id).not.toHaveProperty('kind');
        const a = p.answer;
        if (a.kind !== 'number' || a.special || Math.abs(a.value) <= Math.max(1e-9, a.tol ?? 0)) continue;
        const r = checkProblem(p, `-(${canon as string})`);
        expect([r.verdict, r.kind], `${topic.id} semilla ${seed}`).toEqual(['incorrect', 'sign']);
        used = true;
      }
      if (used) topics++;
    }
    expect(topics).toBeGreaterThanOrEqual(40);
  }, 60_000);
});
