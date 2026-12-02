import { it } from 'vitest';
import { curriculumGraph } from '@/core/engine/graph';
import { initPlacement, nextQuestion, applyResult, finalizePlacement, PLACEMENT_PARAMS } from '@/core/engine/placement';
import type { CourseId } from '@/core/types';

function mulberry(a: number) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const run = (over: any, N = 40) => {
  const prm = { ...PLACEMENT_PARAMS, ...over };
  const g = curriculumGraph();
  const goals: CourseId[][] = [['precalculo'], ['diferencial'], ['integral'], ['multivariable'], ['precalculo','diferencial']];
  let tot = 0, cnt = 0; const accs: number[] = []; let qs = 0;
  for (let s = 0; s < N; s++) {
    const rnd = mulberry(Number(process.env.SEED ?? 1000) + s);
    const goal = goals[s % goals.length];
    const scope = g.scopeOf(goal);
    const frac = 0.03 + 0.94 * (s / (N - 1));
    const k = Math.round(frac * scope.size);
    const known = new Set<number>();
    while (known.size < k) {
      const avail = [...scope].filter(i => !known.has(i) && g.prereqs[i].every(p => known.has(p)));
      known.add(avail[Math.floor(rnd() * avail.length)]);
    }
    const st = initPlacement(g, scope, prm);
    for (;;) {
      const q = nextQuestion(g, st, prm); if (q === null) break;
      let res: 'correct' | 'wrong' | 'skip';
      if (known.has(q)) res = rnd() < 0.92 ? 'correct' : 'wrong';
      else res = rnd() < 0.05 ? 'correct' : rnd() < 0.5 ? 'wrong' : 'skip';
      applyResult(g, st, q, res, prm);
    }
    const m = finalizePlacement(g, st, prm);
    let ok = 0; for (const i of scope) if (m.has(i) === known.has(i)) ok++;
    accs.push(ok / scope.size); qs += st.asked.length;
  }
  const mean = accs.reduce((a, b) => a + b, 0) / accs.length;
  return { mean, min: Math.min(...accs), q: qs / N };
};
it('sim', () => {
  const grid = JSON.parse(process.env.GRID ?? '[{}]');
  for (const o of grid) { const r = run(o); console.log('ACC', JSON.stringify(o), r.mean.toFixed(4), r.min.toFixed(3), r.q.toFixed(1)); }
});
