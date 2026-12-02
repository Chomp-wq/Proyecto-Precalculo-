import { it } from 'vitest';
import fs from 'fs';
import { loadTopic } from '@/content/registry';
import { createRng } from '@/core/gen';
import { checkAnswer } from '@/core/math';

const OUT = '/tmp/claude-0/-home-user-Proyecto-Precalculo-/3cf233eb-8a36-53e2-85f1-11ccd907016f/scratchpad/expa_echo.txt';

it('echo', async () => {
  fs.writeFileSync(OUT, '');
  const ids = (process.env.IDS ?? '').split(',');
  for (const id of ids) {
    const topic = await loadTopic(id);
    const stats: Record<string, Record<string, number>> = {};
    for (const level of [1, 2, 3] as const) {
      for (const variant of topic.variants) {
        for (let seed = 1; seed <= 40; seed++) {
          const p = topic.generate(createRng(seed), { level, variant });
          const orc = Array.isArray(p.oracle) ? p.oracle[0] : p.oracle;
          if (!orc || orc.kind !== 'equiv') continue;
          const v = checkAnswer(p.answer, orc.expr).verdict;
          stats[variant] ??= {};
          stats[variant][v] = (stats[variant][v] ?? 0) + 1;
          if (v === 'correct' && stats[variant]!['_shown'] === undefined) {
            stats[variant]!['_shown'] = 1;
            fs.appendFileSync(OUT, `${id} ${variant} L${level} ECHO ACCEPTED: ${orc.expr}\n`);
          }
        }
      }
    }
    fs.appendFileSync(OUT, `${id} ${JSON.stringify(stats)}\n`);
  }
});
