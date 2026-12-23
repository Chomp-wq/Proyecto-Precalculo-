import { describe, expect, it } from 'vitest';
import { checkAnswer } from '@/core/math';
import type { NumberAnswer, Verdict } from '@/core/types';

const N = (value: number, extra: Partial<NumberAnswer> = {}): NumberAnswer => ({ kind: 'number', value, ...extra });
const v = (spec: NumberAnswer, a: string): Verdict => checkAnswer(spec, a).verdict;

describe('number: correcta / incorrecta', () => {
  it('enteros, decimales y fracciones', () => {
    expect(v(N(5), '5')).toBe('correct');
    expect(v(N(5), ' 5 ')).toBe('correct');
    expect(v(N(-5), '-5')).toBe('correct');
    expect(v(N(-5), '−5')).toBe('correct');
    expect(v(N(0.75), '0.75')).toBe('correct');
    expect(v(N(0.75), '.75')).toBe('correct');
    expect(v(N(0.75), '3/4')).toBe('correct');
    expect(v(N(-0.75), '-3/4')).toBe('correct');
    expect(v(N(-0.75), '3/-4')).toBe('correct');
    expect(v(N(-0.75), '(-3)/4')).toBe('correct');
    expect(v(N(1 / 3), '1/3')).toBe('correct');
    expect(v(N(0), '0')).toBe('correct');
    expect(v(N(7), '7.0')).toBe('correct');
  });
  it('incorrecta', () => {
    expect(v(N(5), '6')).toBe('incorrect');
    expect(v(N(0.75), '3/5')).toBe('incorrect');
    expect(v(N(0.75), '0.7')).toBe('incorrect');
    expect(v(N(1 / 3), '0.3')).toBe('incorrect');
    expect(v(N(5), '0')).toBe('incorrect');
  });
  it('incorrecta y con mensaje; el mensaje no revela la respuesta', () => {
    const r = checkAnswer(N(42), '41');
    expect(r.verdict).toBe('incorrect');
    expect(r.message).toBeTruthy();
    expect(r.message).not.toMatch(/42/);
  });
  it('el signo contrario da una pista de signo', () => {
    const r = checkAnswer(N(5), '-5');
    expect(r.verdict).toBe('incorrect');
    expect(r.message).toMatch(/signo/);
  });
});

describe('number: invalid (no se pudo interpretar)', () => {
  it.each(['', '   ', '2+', '(3', 'sin x', '3,5', 'x', '2x', 'abc', '1/0', 'sqrt(-1)', '3 # 4'])('%j', (a) => {
    const r = checkAnswer(N(5), a);
    expect(r.verdict).toBe('invalid');
    expect(r.message).toBeTruthy();
  });
  it('tipo de respuesta equivocado', () => {
    expect(checkAnswer(N(5), 5 as never).verdict).toBe('invalid');
    expect(checkAnswer(N(5), ['5'] as never).verdict).toBe('invalid');
  });
});

describe('number: tolerancia', () => {
  it('con tol acepta redondeos', () => {
    const s = N(3.14159, { tol: 0.01 });
    expect(v(s, '3.14')).toBe('correct');
    expect(v(s, '3.15')).toBe('correct');
    expect(v(s, '3.1416')).toBe('correct');
    expect(v(s, '3.2')).toBe('incorrect');
    expect(v(s, '22/7')).toBe('correct');
  });
  it('sin tol: 0.33 NO es 1/3 (es una aproximación → almost)', () => {
    const r = checkAnswer(N(1 / 3), '0.33');
    expect(r.verdict).toBe('almost');
    expect(r.message).toMatch(/aproximaci/);
    expect(v(N(1 / 3), '0.333')).toBe('almost');
    expect(v(N(2 / 3), '0.67')).toBe('almost');
    expect(v(N(2 / 3), '0.6667')).toBe('almost');
    expect(v(N(2 / 3), '0.66')).toBe('incorrect'); // mal redondeado
    expect(v(N(2 / 3), '0.7')).toBe('incorrect'); // solo un decimal
  });
  it('aproximación de un irracional con exact', () => {
    const s = N(Math.sqrt(3) / 2, { exact: 'sqrt(3)/2' });
    expect(v(s, '0.87')).toBe('almost');
    expect(v(s, '0.866')).toBe('almost');
    expect(v(s, '0.9')).toBe('incorrect');
  });
});

describe('number: anti-eco sin exact', () => {
  const s = N(11 / 12);
  it('3/4+1/6 no vale: almost "Simplifica"', () => {
    const r = checkAnswer(s, '3/4+1/6');
    expect(r.verdict).toBe('almost');
    expect(r.message).toMatch(/Simplifica tu respuesta a un solo número/);
  });
  it('11/12 sí', () => {
    expect(v(s, '11/12')).toBe('correct');
  });
  it('otras operaciones sin evaluar', () => {
    expect(v(N(8), '2^3')).toBe('almost');
    expect(v(N(8), '2*4')).toBe('almost');
    expect(v(N(8), '4+4')).toBe('almost');
    expect(v(N(8), '10-2')).toBe('almost');
    expect(v(N(8), '(8)')).toBe('correct');
    expect(v(N(8), '((4+4))')).toBe('almost');
    expect(v(N(5), '10/2')).toBe('almost');
    expect(v(N(2), '4/2')).toBe('almost');
    expect(v(N(0.5), '2/4')).toBe('almost');
    expect(v(N(1.5), '3/2')).toBe('correct');
    expect(v(N(0.5), '1/2')).toBe('correct');
    expect(v(N(0.5), '0.5/1')).toBe('almost');
  });
  it('funciones y constantes sin evaluar', () => {
    expect(v(N(0.5), 'sin(pi/6)')).toBe('almost');
    expect(v(N(0.5), 'cos(pi/3)')).toBe('almost');
    expect(v(N(3), 'sqrt(9)')).toBe('almost');
    expect(v(N(Math.PI), 'pi')).toBe('almost');
  });
  it('la factorial se evalúa', () => {
    expect(v(N(120), '5!')).toBe('almost');
    expect(v(N(120), '120')).toBe('correct');
  });
});

describe('number: exact (forma cerrada con funciones permitidas)', () => {
  const r3 = N(Math.sqrt(3) / 2, { exact: 'sqrt(3)/2' });
  it('acepta la forma exacta y equivalentes simples', () => {
    expect(v(r3, 'sqrt(3)/2')).toBe('correct');
    expect(v(r3, '√3/2')).toBe('correct');
    expect(v(r3, 'raiz(3)/2')).toBe('correct');
    expect(v(r3, '(1/2)sqrt(3)')).toBe('correct');
    expect(v(r3, '0.5sqrt(3)')).toBe('correct');
    expect(v(r3, 'sqrt(3)*1/2')).toBe('almost');
  });
  it('radicales sin simplificar', () => {
    const s12 = N(2 * Math.sqrt(3), { exact: '2sqrt(3)' });
    expect(v(s12, '2sqrt(3)')).toBe('correct');
    expect(v(s12, 'sqrt(12)')).toBe('almost');
    expect(v(s12, 'sqrt(4)*sqrt(3)')).toBe('almost');
    expect(v(s12, 'sqrt(3)+sqrt(3)')).toBe('almost');
    const s4 = N(4, { exact: '4' });
    expect(v(s4, 'sqrt(16)')).toBe('almost');
    expect(v(s4, '4')).toBe('correct');
    const sh = N(Math.SQRT1_2, { exact: 'sqrt(2)/2' });
    expect(v(sh, 'sqrt(1/2)')).toBe('almost');
    expect(v(sh, 'sqrt(0.5)')).toBe('almost');
    expect(v(sh, '1/sqrt(2)')).toBe('correct'); // equivale y es una sola fracción con un radical
    expect(v(sh, 'sqrt(2)/2')).toBe('correct');
    expect(v(N(3, { exact: '3' }), 'sqrt(9)')).toBe('almost');
    expect(v(N(Math.cbrt(2), { exact: 'cbrt(2)' }), 'cbrt(2)')).toBe('correct');
    expect(v(N(2 * Math.cbrt(2), { exact: '2cbrt(2)' }), 'cbrt(16)')).toBe('almost');
    expect(v(N(Math.sqrt(2) * Math.sqrt(3), { exact: 'sqrt(6)' }), 'sqrt(2)*sqrt(3)')).toBe('almost');
  });
  it('aritmética entre literales con exact', () => {
    const s = N(1 + Math.sqrt(2), { exact: '1+sqrt(2)' });
    expect(v(s, '1+sqrt(2)')).toBe('correct');
    expect(v(s, 'sqrt(2)+1')).toBe('correct');
    expect(v(s, '2-1+sqrt(2)')).toBe('almost');
    expect(v(s, '0.5+0.5+sqrt(2)')).toBe('almost');
    expect(v(s, '1+sqrt(2)+0')).toBe('almost');
    const half = N(0.5 + Math.sqrt(3) / 2, { exact: '1/2+sqrt(3)/2' });
    expect(v(half, '1/2+sqrt(3)/2')).toBe('correct');
    expect(v(half, '(1+sqrt(3))/2')).toBe('correct');
    expect(v(half, '2/4+sqrt(3)/2')).toBe('almost');
    expect(v(N(6, { exact: '6' }), '2*3')).toBe('almost');
    expect(v(N(Math.sqrt(2) * 6, { exact: '6sqrt(2)' }), '2*3*sqrt(2)')).toBe('almost');
    expect(v(N(Math.sqrt(2) * 6, { exact: '6sqrt(2)' }), '3*2sqrt(2)')).toBe('almost');
  });
  it('términos semejantes con exact', () => {
    const s = N(3 * Math.sqrt(2), { exact: '3sqrt(2)' });
    expect(v(s, '3sqrt(2)')).toBe('correct');
    expect(v(s, 'sqrt(2)+2sqrt(2)')).toBe('almost');
  });
  it('múltiplos de pi, logaritmos, e y funciones en exact', () => {
    const p = N((5 * Math.PI) / 6, { exact: '5pi/6' });
    expect(v(p, '5pi/6')).toBe('correct');
    expect(v(p, '5π/6')).toBe('correct');
    expect(v(p, '(5/6)pi')).toBe('correct');
    expect(v(p, '5/6*pi')).toBe('correct');
    expect(v(p, '2.61799387799')).toBe('almost');
    expect(v(p, 'pi-pi/6')).toBe('almost');
    expect(v(p, '5pi/6+0')).toBe('almost');
    expect(v(p, '10pi/12')).toBe('almost');
    const l = N(Math.log(2) / 3, { exact: 'ln(2)/3' });
    expect(v(l, 'ln(2)/3')).toBe('correct');
    expect(v(l, 'ln(2)/3+0')).toBe('almost');
    const s1 = N(Math.sin(1), { exact: 'sin(1)' });
    expect(v(s1, 'sin(1)')).toBe('correct');
    expect(v(s1, 'sen(1)')).toBe('correct');
    expect(v(s1, 'sin(2/2)')).toBe('almost');
    expect(v(s1, '0.8414709848')).toBe('almost');
    const e2 = N(Math.exp(2), { exact: 'e^2' });
    expect(v(e2, 'e^2')).toBe('correct');
    expect(v(e2, 'e*e')).toBe('correct'); // equivale; no hay dos literales racionales
    expect(v(e2, 'exp(2)')).toBe('correct'); // exp(2) es otra forma de escribir e^2
    expect(v(e2, '7.389056099')).toBe('almost');
  });
  it('funciones o constantes que exact no contiene', () => {
    const half = N(0.5, { exact: '1/2' });
    expect(v(half, '1/2')).toBe('correct');
    expect(v(half, 'sin(pi/6)')).toBe('almost');
    expect(v(half, 'cos(pi/3)')).toBe('almost');
    expect(v(half, 'sqrt(1/4)')).toBe('almost');
    expect(v(half, '0.5')).toBe('correct');
  });
  it('entero^entero y fracciones sin reducir', () => {
    const s = N(8, { exact: '8' });
    expect(v(s, '2^3')).toBe('almost');
    expect(v(s, '8')).toBe('correct');
    expect(v(s, '16/2')).toBe('almost');
    const f = N(0.75, { exact: '3/4' });
    expect(v(f, '3/4')).toBe('correct');
    expect(v(f, '6/8')).toBe('almost');
    expect(v(f, '0.75')).toBe('correct');
    expect(v(f, '1/2+1/4')).toBe('almost');
  });
  it('potencias racionales: solo si exact las contiene', () => {
    const c = N(Math.pow(2, 1 / 3), { exact: '2^(1/3)' });
    expect(v(c, '2^(1/3)')).toBe('correct');
    expect(v(N(2, { exact: '2' }), '4^(1/2)')).toBe('almost');
  });
  it('el propio exact siempre pasa', () => {
    for (const [val, ex] of [
      [Math.sqrt(2) / 2, 'sqrt(2)/2'],
      [Math.PI / 6, 'pi/6'],
      [2 * Math.sqrt(3) - 1, '2sqrt(3)-1'],
      [(1 + Math.sqrt(5)) / 2, '(1+sqrt(5))/2'],
      [Math.exp(1), 'e'],
      [-Math.sqrt(3) / 3, '-sqrt(3)/3'],
      [Math.log(5), 'ln(5)'],
      [Math.pow(2, 10), '2^10'],
      [Math.sqrt(2) + Math.sqrt(3), 'sqrt(2)+sqrt(3)'],
    ] as [number, string][]) {
      expect(v(N(val, { exact: ex }), ex)).toBe('correct');
    }
  });
});

describe('number: fraction', () => {
  const s = N(0.75, { fraction: true });
  it('acepta entero o fracción irreducible', () => {
    expect(v(s, '3/4')).toBe('correct');
    expect(v(N(-0.75, { fraction: true }), '-3/4')).toBe('correct');
    expect(v(N(-0.75, { fraction: true }), '3/-4')).toBe('correct');
    expect(v(N(2, { fraction: true }), '2')).toBe('correct');
    expect(v(N(-7 / 3, { fraction: true }), '-7/3')).toBe('correct');
  });
  it('decimal equivalente: almost "Escribe la respuesta como fracción"', () => {
    const r = checkAnswer(s, '0.75');
    expect(r.verdict).toBe('almost');
    expect(r.message).toMatch(/como fracción/);
  });
  it('sin reducir: almost "Simplifica la fracción"', () => {
    const r = checkAnswer(s, '6/8');
    expect(r.verdict).toBe('almost');
    expect(r.message).toMatch(/Simplifica la fracción/);
    expect(v(N(2, { fraction: true }), '4/2')).toBe('almost');
    expect(v(N(2, { fraction: true }), '2/1')).toBe('almost');
  });
  it('otras formas y valor equivocado', () => {
    expect(v(s, '1/2+1/4')).toBe('almost');
    expect(v(s, '3/5')).toBe('incorrect');
    expect(v(s, '0.7')).toBe('incorrect');
    expect(v(s, '(3/4)')).toBe('correct');
    expect(v(s, '3/')).toBe('invalid');
  });
});

describe('number: special', () => {
  it("'inf'", () => {
    const s = N(0, { special: 'inf' });
    for (const a of ['inf', '∞', '+inf', '+∞', 'INF', 'Inf', ' ∞ ', 'infinito'])
      expect(v(s, a)).toBe('correct');
    expect(v(s, '-inf')).toBe('incorrect');
    expect(v(s, '-∞')).toBe('incorrect');
    expect(v(s, 'dne')).toBe('incorrect');
    expect(v(s, '0')).toBe('incorrect');
    expect(v(s, '3')).toBe('incorrect');
    expect(v(s, '2+')).toBe('invalid');
  });
  it("'-inf'", () => {
    const s = N(0, { special: '-inf' });
    for (const a of ['-inf', '-∞', '−∞', '- inf', '-Inf']) expect(v(s, a)).toBe('correct');
    expect(v(s, 'inf')).toBe('incorrect');
    expect(v(s, '∞')).toBe('incorrect');
  });
  it("'dne'", () => {
    const s = N(0, { special: 'dne' });
    for (const a of ['dne', 'DNE', 'Dne', 'no existe', 'No existe', 'NO EXISTE', 'ne', 'NE', ' no  existe '])
      expect(v(s, a)).toBe('correct');
    expect(v(s, 'inf')).toBe('incorrect');
    expect(v(s, '0')).toBe('incorrect');
  });
  it('special ignora value', () => {
    expect(v(N(5, { special: 'dne' }), '5')).toBe('incorrect');
  });
  it('sin special, dne es incorrecta y inf no es el valor', () => {
    expect(v(N(5), 'dne')).toBe('incorrect');
    expect(v(N(5), 'inf')).toBe('incorrect');
  });
});

describe('number: mensajes', () => {
  it('todo veredicto distinto de correct trae mensaje en español', () => {
    const cases: [NumberAnswer, string][] = [
      [N(5), '6'], [N(5), ''], [N(5), '2+3'], [N(0.75, { fraction: true }), '0.75'], [N(1 / 3), '0.33'],
      [N(0, { special: 'inf' }), '3'], [N(Math.sqrt(3), { exact: 'sqrt(3)' }), 'sqrt(12)/2'],
    ];
    for (const [spec, a] of cases) {
      const r = checkAnswer(spec, a);
      expect(r.verdict).not.toBe('correct');
      expect(typeof r.message).toBe('string');
      expect(r.message!.length).toBeGreaterThan(5);
    }
  });
});
