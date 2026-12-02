import { it } from 'vitest';
import { loadTopic } from '@/content/registry';
import { createRng } from '@/core/gen';
import { checkAnswer } from '@/core/math';
it('eco', async () => {
  const id = process.env.T!;
  const topic = await loadTopic(id);
  const seen = new Map<string, number>();
  let tot = 0, bad = 0;
  for (const level of [1, 2, 3] as const) for (const variant of topic.variants) for (let s = 1; s <= 60; s++) {
    const p = topic.generate(createRng(s * 7 + level), { level, variant });
    const os = Array.isArray(p.oracle) ? p.oracle : p.oracle ? [p.oracle] : [];
    for (const o of os) if (o.kind === 'equiv' && p.answer.kind === 'expr') {
      tot++;
      const res = checkAnswer(p.answer, o.expr);
      if (res.verdict === 'correct') { bad++; const k = `${variant} L${level}: ${o.expr}  => ${p.answer.expr}`; seen.set(k, (seen.get(k) ?? 0) + 1); }
    }
  }
  process.stdout.write(`echo accepted ${bad}/${tot}\n`);
  for (const [k, n] of [...seen].slice(0, 25)) process.stdout.write(`  ${n}x ${k}\n`);
});
