import { it } from 'vitest';
import { checkAnswer, canonicalAnswer } from '@/core/math';
it('x', () => {
  const a: any = { kind: 'interval', value: '(-inf, 2] U (3, inf)' };
  const out = [canonicalAnswer(a), checkAnswer(a, '(3, inf)'), checkAnswer(a, '(-inf, 2) U (3, inf)'), checkAnswer(a, '(-inf, 2] U (3, inf)'), canonicalAnswer({ ...a, value: '(3, inf)' })];
  process.stdout.write(JSON.stringify(out) + '\n');
});
