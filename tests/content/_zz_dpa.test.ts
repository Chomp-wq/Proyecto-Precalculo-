import { test } from 'vitest';
import { checkAnswer } from '@/core/math';
test("tmp", () => {
  const out: string[] = [];
  const eq = (lhs: string, rhs: string) => ({ kind: 'equation' as const, lhs, rhs, form: 'implicit' as const, vars: ['x', 'y'] });
  out.push(JSON.stringify(checkAnswer(eq('(y - 9)/x', '2'), 'y = 2x + 9')));
  out.push(JSON.stringify(checkAnswer(eq('sqrt(y - x^2 + 6)', '3'), 'y - x^2 + 6 = 9')));
  out.push(JSON.stringify(checkAnswer(eq('sqrt(y - x^2 + 6)', '3'), 'y = x^2 + 3')));
  out.push(JSON.stringify(checkAnswer(eq('x*y - 3', '-7'), 'y = -4/x')));
  throw new Error(out.join("\n"));
});
