import { it } from 'vitest';
import { ans } from '@/content/kit';
import { checkAnswer } from '@/core/math';
it('s', () => {
  const o: string[] = [];
  const t = (exp: string, form: any, stu: string) => {
    const r = checkAnswer(ans.expr(exp, { form }) as any, stu);
    o.push(`${exp} | ${stu} => ${r.verdict} ${r.message ?? ''}`);
  };
  t('(x+2)/(x+4)', 'simplified', '(x+2)(x-3)/((x-3)(x+4))');
  t('(x+2)/(x+4)', 'simplified', '(x^2-x-6)/(x^2+x-12)');
  t('(x+2)/(x+4)', 'simplified', '(x+2)/(x+4)');
  t('(x+2)/(x+4)', 'simplified', '(2x+4)/(2x+8)');
  t('(x+2)/(x+4)', 'simplified', '(x+2)(x+1)/((x+1)(x+4))');
  t('(x+2)/(x+4)', 'simplified', '(x+2)(x+1)(x-1)/((x+1)(x-1)(x+4))');
  t('(2x+3)/(x-5)', 'simplified', '(2x+3)(x-1)/((x-1)(x-5))');
  t('(2x+3)/(x-5)', 'single-fraction', '(2x+3)/(x-5)');
  t('(x^2+x+1)/(x(x-1))', 'single-fraction', '1/x + 1/(x-1)');
  process.stdout.write(o.join('\n') + '\n');
});
