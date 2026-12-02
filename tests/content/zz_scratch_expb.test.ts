import { it } from 'vitest';
import { ans } from '@/content/kit';
import { checkAnswer } from '@/core/math';
it('s', () => {
  const o: string[] = [];
  const t = (spec: any, s: string) => o.push(`${s} -> ${JSON.stringify(checkAnswer(spec, s))}`);
  const a = ans.expr('3x*sqrt(2x)', { form: 'simplified', domain: { x: [0.5, 6] } });
  for (const s of ['3x*sqrt(2x)', 'sqrt(18x^3)', 'sqrt(9x^2)*sqrt(2x)', '3*sqrt(2x^3)', 'x*sqrt(18x)', '3x sqrt(2) sqrt(x)'] ) t(a, s);
  const b = ans.exact('6sqrt(2)');
  for (const s of ['6sqrt(2)', 'sqrt(72)', '2sqrt(18)', '3sqrt(8)', '6*sqrt(2)']) t(b, s);
  const c = ans.exact('7sqrt(3)-sqrt(2)');
  for (const s of ['7sqrt(3)-sqrt(2)', '2sqrt(3)+5sqrt(3)-sqrt(2)', '-sqrt(2)+7sqrt(3)']) t(c, s);
  const d = ans.expr('(3 - sqrt(5))/2', { form: 'rationalized' });
  for (const s of ['(3 - sqrt(5))/2', '(3-sqrt(5))/(2)', '4/(3+sqrt(5))', '3/2 - sqrt(5)/2']) t(d, s);
  const e = ans.expr('x^(2/3)', { form: 'simplified', domain: { x: [0.5, 6] } });
  for (const s of ['x^(2/3)', 'root(3,x^2)', 'cbrt(x)^2', '(x^2)^(1/3)']) t(e, s);
  process.stdout.write(o.join('\n') + '\n');
});
