import { describe, expect, it } from 'vitest';
import { checkAnswer, checkProblem } from '@/core/math';
import { evalReal } from '@/core/math/evaluate';
import { parse, tryParse } from '@/core/math/parser';
import { toExpr } from '@/core/math/print';
import type { AnswerSpec } from '@/core/types';

const num = (exact: string): AnswerSpec => ({ kind: 'number', value: evalReal(parse(exact), {}), exact });

describe('factor común en un valor exacto con radicales', () => {
  it.each([
    ['(sqrt(6) - sqrt(2))/4', 'sqrt(2)(sqrt(3)-1)/4'],
    ['(sqrt(6) + sqrt(2))/4', '(sqrt(2)/4)(sqrt(3)+1)'],
    ['(sqrt(6) + sqrt(2))/4', 'sqrt(2)/4*(1+sqrt(3))'],
  ])('%s admite %s', (exact, student) => {
    expect(checkAnswer(num(exact), student).verdict).toBe('correct');
  });

  it.each([
    // El radical de fuera se repite dentro: aún hay cuadrados por efectuar.
    ['(sqrt(6) - 2)/4', 'sqrt(2)(sqrt(3)-sqrt(2))/4'],
    // Quedan enteros por reducir dentro del paréntesis.
    ['(sqrt(6) - sqrt(2))/4', 'sqrt(2)(2sqrt(3)-2)/8'],
    ['2sqrt(3) + 6', '2sqrt(3)*(1+sqrt(3))'],
  ])('%s no admite %s', (exact, student) => {
    expect(checkAnswer(num(exact), student).verdict).toBe('almost');
  });
});

describe('argumento sin paréntesis seguido de raíz, valor absoluto o exponencial', () => {
  it.each(['sen 2√x', 'cos 3√x', 'ln 2√x', 'ln 5e^x', 'sen 3e^x', 'cos 2e^(x)', 'sen 2abs(x)', 'sen 2π√x', 'sen -2 cbrt(x)', 'ln 2 exp(x)', 'sen 2root(3, x)'])(
    '%s pide paréntesis',
    (input) => {
      const r = tryParse(input);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error.message).toContain('Pon paréntesis');
    },
  );
  it.each([
    ['sen x sqrt(x)', 'sen(x) sqrt(x)'],
    ['sen x e^x', 'sen(x) e^x'],
    ['sen 2x sqrt(x)', 'sen(2x) sqrt(x)'],
    ['sen 2e^3', 'sen(2e^3)'],
  ])('%s se sigue leyendo como %s', (input, same) => {
    expect(toExpr(parse(input))).toBe(toExpr(parse(same)));
  });
});

describe('log con un número pegado', () => {
  const message = (s: string): string => {
    const r = tryParse(s);
    return r.ok ? '' : r.error.message;
  };
  it.each([
    ['log2 x', '¿log_2(x) o log(2x)?'],
    ['log2x', '¿log_2(x) o log(2x)?'],
    ['log2(x)', '¿log_2(x) o log(2x)?'],
    ['log2 8', '¿log_2(8) o log(2·8)?'],
    ['log10 x', '¿log_10(x) o log(10x)?'],
    ['log2 sqrt(x)', '¿log_2(sqrt(x)) o log(2sqrt(x))?'],
  ])('%s pregunta qué se quiso escribir', (input, question) => {
    expect(message(input)).toContain(question);
  });
  it.each(['log100', 'log 2x', 'log(2x)', 'log2 + 1', 'ln2', 'log_2 x'])('%s se sigue leyendo', (input) => {
    expect(tryParse(input).ok).toBe(true);
  });
  it('las lecturas no juntan dos números', () => {
    expect(message('sen x 2')).toContain('¿sen(x)·2 o sen(x·2)?');
  });
});

describe('pista con un punto: la diferencia se ve en las cifras mostradas', () => {
  const expr = (e: string): AnswerSpec => ({ kind: 'expr', expr: e });
  it.each([
    ['(x+2)/3', '0.333x+0.667'],
    ['sqrt(2)*x+1', '1.414x+1'],
  ])('%s frente a %s habla del redondeo', (expected, student) => {
    const res = checkProblem({ answer: expr(expected) }, student);
    expect(res.verdict).toBe('incorrect');
    expect(res.message).toMatch(/redondead/);
    expect(res.message).not.toMatch(/otro valor/);
  });
});

describe('raíz cúbica escrita de cualquiera de las dos formas', () => {
  it.each([
    ['2root(3, 2)', '2 cbrt(2)'],
    ['2cbrt(2)', '2root(3, 2)'],
  ])('con exacto %s vale %s', (exact, student) => {
    expect(checkAnswer(num(exact), student).verdict).toBe('correct');
  });
});

describe('lo calculado con exp se puede teclear con e^', () => {
  it.each([
    ['exp(2)/2', 'e^2/2'],
    ['(exp(2)-1)/6', '(e^2-1)/6'],
    ['exp(1/2)', 'e^(1/2)'],
    ['2exp(3)', '2e^3'],
  ])('con exacto %s vale %s', (exact, student) => {
    expect(checkAnswer(num(exact), student).verdict).toBe('correct');
  });
});

describe('factor común fuera de una fracción (checkProblem, según el enunciado)', () => {
  const answer = num('sqrt(6) - sqrt(2)');
  it('es correcto si el enunciado no pide esa multiplicación', () => {
    const problem = { answer, statement: String.raw`Calcula el lado exacto: $\sqrt{6}-\sqrt{2}$.` };
    expect(checkProblem(problem, 'sqrt(2)(sqrt(3)-1)').verdict).toBe('correct');
  });
  it.each([
    String.raw`Multiplica y simplifica: $\sqrt{2}\left(\sqrt{3}-1\right)$.`,
    String.raw`Multiplica: $(\sqrt{3}-1)\sqrt{2}$.`,
    String.raw`Multiplica: $\sqrt{2}\cdot(\sqrt{3}-1)$.`,
  ])('copiar el enunciado %s no basta', (statement) => {
    expect(checkProblem({ answer, statement }, 'sqrt(2)(sqrt(3)-1)').verdict).toBe('almost');
  });
});
