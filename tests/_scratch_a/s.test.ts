import { it } from 'vitest';
import { tex, equivalent } from '@/content/kit';
it('x', () => {
  const o = (s: string) => process.stdout.write(s + '\n');
  for (const e of ['sin(theta)/cos(theta)+cos(theta)/sin(theta)', '(sin(theta)^2+cos(theta)^2)/(cos(theta)*sin(theta))', '2*sec(theta)^2', 'sin(theta)*(1+cos(theta))/((1-cos(theta))*(1+cos(theta)))', '1-2*(1-cos(x)^2)', '1 - 2 + 2cos(x)^2', '(sin(x)^2-cos(x)^2)*1', 'cos(x)*(sin(x)/cos(x)+cos(x)/sin(x))', '(1/cos(x))/(1/sin(x))', '(1/cos(x))*(sin(x)/1)', 'sin(x)/(1/sin(x))+cos(x)/(1/cos(x))', '(sin(x)^2 - cos(x)^2)(sin(x)^2 + cos(x)^2)', '2(1+sin(x))/(cos(x)(1+sin(x)))', '(cos(x)^2+(1+sin(x))^2)/(cos(x)*(1+sin(x)))', '(sin(x)^2-cos(x)^2)*1']) { o(e + '  =>  ' + tex(e)); }
  o(String(equivalent('tan(x)+cot(x)','sec(x)*csc(x)')));
});
