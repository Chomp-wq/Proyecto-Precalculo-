import { it } from 'vitest';
import { tex, equivalent, evaluate } from '@/content/kit';
it('x', () => {
  const o = (s: string) => process.stdout.write(s + '\n');
  for (const e of ['sin(x)^2', 'sin^2(x)', 'sin(x)^2 + cos(x)^2', '(1 - cos(x)^2)/sin(x)', '2sec(x)^2', 'sec(x)^2 - 1', 'tan(x)/sec(x)', '2/cos(x)^2', 'sin(2x)', 'cos(x/2)', '2sin(x)cos(x)', 'sin(x)cos(x)', 'sqrt(6)/4 - sqrt(2)/4', '(sqrt(6) - sqrt(2))/4', 'cos(x)^2 - sin(x)^2', '1 - 2sin(x)^2','(1+cos(2x))/2','csc(x)-sin(x)', 'sin(x+pi/3)', '1/(1-sin(x)) + 1/(1+sin(x))', 'sqrt((1-cos(x))/2)', 'tan(x/2)', 'sin(x)^4', '2tan(x)/(1-tan(x)^2)', '3/5', 'cot(x)^2'])
    { let t=''; try { t = tex(e);} catch(err){ t='ERR '+err; } o(e + '   =>   ' + t); }
  o(String(equivalent('sin(x)^2+cos(x)^2','1')));
  o(String(equivalent('tan(x)/sec(x)','sin(x)')));
});
