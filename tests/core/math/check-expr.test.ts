import { describe, expect, it } from 'vitest';
import { checkAnswer } from '@/core/math';
import type { EquationAnswer, ExprAnswer, ExprForm, Verdict } from '@/core/types';

const E = (expr: string, extra: Partial<ExprAnswer> = {}): ExprAnswer => ({ kind: 'expr', expr, ...extra });
const v = (spec: ExprAnswer | EquationAnswer, a: string): Verdict => checkAnswer(spec, a).verdict;

describe('expr: correcta / incorrecta / invalid', () => {
  it('equivalentes', () => {
    const s = E('x^2-1');
    expect(v(s, 'x^2-1')).toBe('correct');
    expect(v(s, '(x-1)(x+1)')).toBe('correct');
    expect(v(s, '-1+x^2')).toBe('correct');
    expect(v(s, 'x²−1')).toBe('correct');
  });
  it('incorrecta', () => {
    const s = E('x^2-1');
    const r = checkAnswer(s, 'x^2+1');
    expect(r.verdict).toBe('incorrect');
    expect(r.message).toBeTruthy();
    expect(v(s, '(x-1)^2')).toBe('incorrect');
  });
  it('invalid', () => {
    const s = E('x^2-1');
    for (const a of ['', '  ', 'x^', '(x', 'sen x/2', 'x=1', '3,5x']) {
      const r = checkAnswer(s, a);
      expect(r.verdict).toBe('invalid');
      expect(r.message).toBeTruthy();
    }
  });
  it('variable que no corresponde → incorrect mencionándola', () => {
    const r = checkAnswer(E('2x+1'), '2y+1');
    expect(r.verdict).toBe('incorrect');
    expect(r.message).toMatch(/"y"/);
  });
  it('vars declaradas amplían las permitidas', () => {
    expect(v(E('a*x', { vars: ['a', 'x'] }), 'x*a')).toBe('correct');
    expect(v(E('5', { vars: ['x'] }), '5+0*x')).toBe('correct');
  });
  it('trigonométricas y logarítmicas', () => {
    expect(v(E('cos(2x)'), '1-2sin(x)^2')).toBe('correct');
    expect(v(E('cos(2x)'), '2sin(x)^2-1')).toBe('incorrect');
    expect(v(E('ln(x^2)', { domain: { x: [0.5, 5] } }), '2ln(x)')).toBe('correct');
    expect(v(E('log_2(x)', { domain: { x: [0.5, 5] } }), 'ln(x)/ln(2)')).toBe('correct');
  });
  it('el dominio menor da almost con pista de valor absoluto', () => {
    const r = checkAnswer(E('ln(x^2)'), '2ln(x)');
    expect(r.verdict).toBe('almost');
    expect(r.message).toMatch(/dominio/);
    expect(r.message).toMatch(/valor absoluto/);
    expect(v(E('abs(x)'), 'sqrt(x)^2')).toBe('almost');
    expect(v(E('ln(x^2)'), '2ln(|x|)')).toBe('correct');
  });
  it('el mensaje de incorrecta no revela la respuesta', () => {
    const r = checkAnswer(E('x^2-1'), 'x^2');
    expect(r.message).not.toMatch(/x\^2-1/);
  });
  it('rendimiento típico < 5 ms', () => {
    const s = E('(x^2+3x+2)/(x+1)', { form: 'single-fraction' });
    checkAnswer(s, 'x+2');
    const t0 = performance.now();
    for (let i = 0; i < 50; i++) checkAnswer(s, '(x+1)(x+2)/(x+1)');
    expect((performance.now() - t0) / 50).toBeLessThan(5);
  });
});

describe('expr: plusC', () => {
  const s = E('x^3/3', { plusC: true });
  it('con C (C, c, K, k)', () => {
    for (const a of ['x^3/3+C', 'x^3/3 + c', 'x^3/3+K', 'x^3/3+k', 'C+x^3/3', '(1/3)x^3+C', 'x^3/3-C', 'x^3/3+C+5', 'x^3/3+2C']) {
      expect(v(s, a)).toBe('correct');
    }
  });
  it('sin C pero diferencia constante: almost', () => {
    for (const a of ['x^3/3', 'x^3/3+7', 'x^3/3-1']) {
      const r = checkAnswer(s, a);
      expect(r.verdict).toBe('almost');
      expect(r.message).toMatch(/\+ C/);
    }
  });
  it('mal', () => {
    expect(v(s, 'x^3/2+C')).toBe('incorrect');
    expect(v(s, 'x^3/3+Cx')).toBe('incorrect');
    expect(v(s, 'x^2+C')).toBe('incorrect');
    expect(v(s, 'x^3/3+0*C')).toBe('incorrect');
    expect(v(s, 'x^3/3+C+y')).toBe('incorrect');
  });
  it('invalid', () => {
    expect(v(s, 'x^3/3+')).toBe('invalid');
    expect(v(s, '')).toBe('invalid');
  });
  it('antiderivada con logaritmo y dominios que cambian de signo', () => {
    const l = E('ln(abs(x))', { plusC: true });
    expect(v(l, 'ln(|x|)+C')).toBe('correct');
    expect(v(l, 'ln(x)+C')).toBe('correct'); // en x>0 es la misma (se muestrea en un intervalo conexo)
    expect(v(E('sin(x)', { plusC: true }), 'sin(x)+C')).toBe('correct');
    expect(v(E('-cos(x)', { plusC: true }), '-cos(x)+C')).toBe('correct');
    expect(v(E('e^x', { plusC: true }), 'e^x+C')).toBe('correct');
    expect(v(E('e^x', { plusC: true }), 'e^x')).toBe('almost');
  });
  it('con parámetros además de x', () => {
    const a = E('a*x^2/2', { plusC: true, vars: ['a', 'x'] });
    expect(v(a, 'a*x^2/2+C')).toBe('correct');
    expect(v(a, 'a*x^2/2')).toBe('almost');
    expect(v(a, 'x^2/2+C')).toBe('incorrect');
  });
});

describe('expr: formas', () => {
  const cases: [ExprForm, string, string[], string[]][] = [
    // [form, esperada, correctas, almost]
    ['expanded', 'x^2+5x+6', ['x^2+5x+6', '6+5x+x^2', 'x^2+6+5x'], ['(x+2)(x+3)', 'x(x+5)+6', '(x+2)*x+3x+6', 'x^2+2x+3x+6', 'x^2+5x+3+3']],
    ['expanded', 'x^2-2x+1', ['x^2-2x+1'], ['(x-1)^2', '(x-1)(x-1)', 'x^2-2x+1+0']],
    ['expanded', '2x+6', ['2x+6'], ['2(x+3)', 'x+x+6']],
    ['factored', '(x-2)(x+3)', ['(x-2)(x+3)', '(x+3)(x-2)', '(x-2)*(x+3)'], ['x^2+x-6', 'x(x+1)-6']],
    ['factored', '2x(x+1)', ['2x(x+1)', 'x*2*(x+1)'], ['2x^2+2x', '2(x^2+x)']],
    ['factored', '(x-1)^2*(x+1)', ['(x-1)^2(x+1)', '(x-1)(x-1)(x+1)'], ['(x-1)(x^2-1)', 'x^3-x^2-x+1']],
    ['factored', 'x^2(x+4)', ['x^2(x+4)', 'x*x*(x+4)'], ['x(x^2+4x)', 'x^3+4x^2']],
    ['single-fraction', '(x+1)/(x*(x+2))', ['(x+1)/(x*(x+2))', '(x+1)/(x^2+2x)'], ['1/(2x)+1/(2(x+2))', '1/x+1/(x+2)-1/(2x)-1/(2(x+2))']],
    ['single-fraction', '(2x+1)/(x(x+1))', ['(2x+1)/(x(x+1))'], ['1/x+1/(x+1)']],
    ['single-fraction', '(x^2+1)/x', ['(x^2+1)/x'], ['x+1/x']],
    ['positive-exponents', '1/x^2', ['1/x^2'], ['1/(x*x)', 'x^-2', 'x^(-2)']],
    ['positive-exponents', 'y^3/x^2', ['y^3/x^2'], ['x^-2*y^3', 'y^3*x^(-2)']],
    ['rationalized', 'sqrt(2)/2', ['sqrt(2)/2', '(1/2)sqrt(2)', '0.5*sqrt(2)'], ['1/sqrt(2)', '2/(2*sqrt(2))']],
    ['rationalized', '(3-sqrt(2))/7', ['(3-sqrt(2))/7'], ['1/(3+sqrt(2))']],
    ['simplified', '3x+2', ['3x+2', '2+3x'], ['x+2x+2', '3x+1+1', '3x+4-2', '1*3x+2']],
    ['simplified', 'x^2/2', ['x^2/2', '(1/2)x^2'], ['x^2/2+0', '(x^2/4)*2', '(x^2/2)/1']],
    ['simplified', '4x', ['4x'], ['2*2x', '2x+2x', '8x/2']],
    ['simplified', '(x+1)/(x+2)', ['(x+1)/(x+2)'], ['((x+1)/1)/(x+2)', '(1/(x+2))/(1/(x+1))']],
  ];
  const label = (f: string, e: string) => `${f}: ${e}`;
  for (const [form, expr, good, soSo] of cases) {
    it(label(form, expr), () => {
      const spec = E(expr, { form });
      for (const g of good) {
        const r = checkAnswer(spec, g);
        expect({ g, verdict: r.verdict, m: r.message }).toEqual({ g, verdict: 'correct', m: undefined });
      }
      for (const a of soSo) {
        const r = checkAnswer(spec, a);
        // Debe ser equivalente (no 'incorrect') y no cumplir la forma
        expect({ a, verdict: r.verdict }).toEqual({ a, verdict: 'almost' });
        expect(r.message).toBeTruthy();
      }
    });
  }
  it('factored: factor común pendiente en un factor suma', () => {
    const f = E('2x(x+1)', { form: 'factored' });
    expect(checkAnswer(f, '2x(x+1)').verdict).toBe('correct');
    for (const a of ['x(2x+2)', '2(x^2+x)']) expect(checkAnswer(f, a).verdict, a).toBe('almost');
    expect(checkAnswer(f, 'x(2x+2)').message).toMatch(/factor común/);
    const ok: [string, string][] = [['(x+1)(x-1)', '(x+1)(x-1)'], ['(2x+1)(x-3)', '(2x+1)(x-3)'], ['x^2(x+4)', 'x^2(x+4)'], ['-(x-2)(x+5)', '-(x-2)(x+5)'], ['3(x-1)^2', '3(x-1)^2'], ['(x+1)(x-1)', '(x-1)(x+1)']];
    for (const [e, a] of ok) expect(checkAnswer(E(e, { form: 'factored' }), a).verdict, a).toBe('correct');
    expect(checkAnswer(E('3(x^2-2)', { form: 'factored' }), '3(x^2-2)').verdict).toBe('correct');
  });
  it('forma + valor incorrecto sigue siendo incorrect', () => {
    expect(v(E('x^2+5x+6', { form: 'expanded' }), 'x^2+5x+7')).toBe('incorrect');
    expect(v(E('(x-2)(x+3)', { form: 'factored' }), '(x-2)(x+4)')).toBe('incorrect');
  });
  it('factored: el mensaje distingue suma y factorización incompleta', () => {
    expect(checkAnswer(E('(x-2)(x+3)', { form: 'factored' }), 'x^2+x-6').message).toMatch(/producto|factor/);
    expect(checkAnswer(E('x^2(x+4)', { form: 'factored' }), 'x(x^2+4x)').message).toMatch(/factorizar más/);
  });
  it('el tamaño razonable en simplified', () => {
    const r = checkAnswer(E('x', { form: 'simplified' }), '(x*x*x)/(x*x)');
    expect(r.verdict).toBe('almost');
  });
});

describe('equation', () => {
  const explicit: EquationAnswer = { kind: 'equation', lhs: 'y', rhs: '2x+1', form: 'explicit' };
  const implicit: EquationAnswer = { kind: 'equation', lhs: 'y', rhs: '2x+1' };
  it('explícita correcta', () => {
    for (const a of ['y=2x+1', 'y = 2x + 1', 'y=1+2x', '2x+1=y', 'y=2(x+0.5)', 'y = x+x+1']) expect(v(explicit, a)).toBe('correct');
  });
  it('explícita equivalente pero no despejada: almost "Despeja"', () => {
    for (const a of ['2y=4x+2', 'y-2x=1', 'y-2x-1=0', '2x-y+1=0', 'y/2=x+0.5']) {
      const r = checkAnswer(explicit, a);
      expect(r.verdict).toBe('almost');
      expect(r.message).toMatch(/Despeja/);
    }
  });
  it('explícita incorrecta', () => {
    for (const a of ['y=2x-1', 'y=x+1', 'y=2x', 'y^2=(2x+1)^2', 'y=2x+1+y']) expect(v(explicit, a)).toBe('incorrect');
  });
  it('invalid', () => {
    for (const a of ['', 'y', 'y=', '=2x', 'y=2x=1', 'y==2x+1', 'y=2x+', 'y=(2x']) expect(v(explicit, a)).toBe('invalid');
  });
  it('variables que no corresponden', () => {
    expect(v(explicit, 'z=2x+1')).toBe('incorrect');
  });
  it('implícita (por omisión): cualquier ecuación equivalente', () => {
    for (const a of ['y=2x+1', '2y=4x+2', 'y-2x-1=0', '2x+1=y', '-y=-2x-1', '0.5y=x+0.5', 'y-2x=1']) expect(v(implicit, a)).toBe('correct');
    for (const a of ['y=2x', 'y^2=(2x+1)^2', '2y=4x+3', '0=0', 'y=y']) expect(v(implicit, a)).toBe('incorrect');
  });
  it('circunferencia implícita', () => {
    const c: EquationAnswer = { kind: 'equation', lhs: '(x-1)^2+(y+2)^2', rhs: '9' };
    expect(v(c, '(x-1)^2+(y+2)^2=9')).toBe('correct');
    expect(v(c, 'x^2-2x+y^2+4y-4=0')).toBe('correct');
    expect(v(c, '(x-1)^2+(y+2)^2=3^2')).toBe('correct');
    expect(v(c, '(x-1)^2+(y+2)^2=8')).toBe('incorrect');
    expect(v(c, '(x+1)^2+(y+2)^2=9')).toBe('incorrect');
    expect(v(c, '2(x-1)^2+2(y+2)^2=18')).toBe('correct');
  });
  it('explícita con expresión a la izquierda distinta de una variable', () => {
    const f: EquationAnswer = { kind: 'equation', lhs: 'f(x)', rhs: 'x^2', form: 'explicit' };
    expect(['correct', 'almost', 'incorrect', 'invalid']).toContain(checkAnswer(f, 'f(x)=x^2').verdict);
  });
});

describe('expr: anti-eco en simplified / positive-exponents', () => {
  const S = (e: string) => E(e, { form: 'simplified' });
  it('factores comunes sin cancelar', () => {
    for (const a of ['(x+2)(x-3)/((x+4)(x-3))', '(x^2-x-6)/(x^2+x-12)']) {
      const r = checkAnswer(S('(x+2)/(x+4)'), a);
      expect({ a, v: r.verdict }).toEqual({ a, v: 'almost' });
      expect(r.message).toBe('Aún hay factores comunes que se pueden cancelar');
    }
    expect(checkAnswer(S('(x+2)/(x+4)'), '(x+2)/(x+4)').verdict).toBe('correct');
    expect(checkAnswer(E('(x+2)/(x+4)', { form: 'single-fraction' }), '(x^2-x-6)/(x^2+x-12)').verdict).toBe('almost');
  });
  it('bases repetidas', () => {
    const r = checkAnswer(E('x^2*y', { form: 'positive-exponents' }), 'x^5*y^3/(x^3*y^2)');
    expect(r.verdict).toBe('almost');
    expect(r.message).toBe('Combina las potencias de la misma base');
    expect(checkAnswer(E('x^2*y', { form: 'positive-exponents' }), 'x^2*y').verdict).toBe('correct');
    expect(checkAnswer(S('x^2'), 'x*x').verdict).toBe('almost');
    expect(checkAnswer(S('x'), 'sqrt(x)*sqrt(x)').verdict).toBe('almost');
    expect(checkAnswer(S('1/sqrt(x)'), 'sqrt(x)/x').verdict).toBe('almost');
  });
  it('sin falsos positivos', () => {
    const ok: [string, string][] = [
      ['(x+1)/(x-1)', '(x+1)/(x-1)'], ['3/(x^2+1)', '3/(x^2+1)'], ['(2x-1)/(x+3)^2', '(2x-1)/(x+3)^2'],
      ['x^2*y^3', 'x^2*y^3'], ['a^3/b^2', 'a^3/b^2'], ['1/(x^2*y)', '1/(x^2*y)'], ['(x+1)^2/(x-2)', '(x+1)^2/(x-2)'],
      ['sin(x)/cos(x)', 'sin(x)/cos(x)'], ['x*sin(x)', 'x*sin(x)'], ['(x+1)/(x^2+2x)', '(x+1)/(x*(x+2))'],
      ['(x-y)/(x+y)', '(x-y)/(x+y)'], ['(x^2+1)/(x+1)', '(x^2+1)/(x+1)'],
    ];
    for (const [e, a] of ok) for (const f of ['simplified', 'positive-exponents', 'single-fraction'] as ExprForm[]) {
      expect(checkAnswer(E(e, { form: f }), a).verdict, `${f}: ${a}`).toBe('correct');
    }
  });
  it('sqrt(x)/x pide simplificar, pero no con rationalized', () => {
    expect(checkAnswer(S('1/sqrt(x)'), 'sqrt(x)/x').verdict).toBe('almost');
    expect(checkAnswer(E('sqrt(x)/x', { form: 'rationalized' }), 'sqrt(x)/x').verdict).toBe('correct');
  });
});

describe('simplified: sin fracciones con variables cuando el resultado no las tiene', () => {
  const spec = (expr: string) => ({ kind: 'expr', expr, form: 'simplified' }) as const;
  it('rechaza la copia de enunciados trigonométricos', () => {
    expect(checkAnswer(spec('2*tan(3x)'), '2(1-cos(6x))/sin(6x)').verdict).toBe('almost');
    expect(checkAnswer(spec('3*cos(2x)'), '3sin(4x)/(2sin(2x))').verdict).toBe('almost');
    expect(checkAnswer(spec('5(cos(3x)+sin(3x))'), '5cos(6x)/(cos(3x)-sin(3x))').verdict).toBe('almost');
    expect(checkAnswer(spec('tan(x)'), 'sin(x)/cos(x)').verdict).toBe('almost');
  });
  it('no penaliza respuestas correctas', () => {
    expect(checkAnswer(spec('2*tan(3x)'), '2tan(3x)').verdict).toBe('correct');
    expect(checkAnswer(spec('1/(x+1)'), '1/(x+1)').verdict).toBe('correct');
    expect(checkAnswer(spec('(x+2)/(x+4)'), '(x+2)/(x+4)').verdict).toBe('correct');
    expect(checkAnswer(spec('sec(x)'), '1/cos(x)').verdict).toBe('almost');
    expect(checkAnswer(spec('x/2'), 'x/2').verdict).toBe('correct');
  });
});
