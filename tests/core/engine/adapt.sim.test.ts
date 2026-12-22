/**
 * Simulación de la adaptación: estudiantes con una realidad OCULTA (memoria, formato que les sirve, rapidez) que el
 * motor no conoce. Mide si la descubre. Con SIM_OUT_ADAPT=ruta se escribe el resumen (para docs/ADAPTACION.md).
 */
import { appendFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Modality } from '@/core/types';
import { correctAnswer, makeRig, mulberry32, runQuiz, styleResult, wrongAnswer, type Rig } from './helpers';

const DAY = 86_400_000;
const out = (s: string) => process.env.SIM_OUT_ADAPT && appendFileSync(process.env.SIM_OUT_ADAPT, s + '\n');
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);

/* --------------------------------- memoria -------------------------------- */

/** Olvido real: R = 0.9^(días / fuerza). La fuerza crece con cada repaso acertado; `k` es la memoria de la persona. */
async function memorySim(k: number, days: number, seed: number) {
  const rig: Rig = await makeRig({ seed });
  const e = rig.engine;
  e.acceptPledge();
  e.setStyleResult(styleResult('reading'));
  e.setGoal(['precalculo']);
  e.skipPlacement();
  const rnd = mulberry32(seed + 5);
  const mem = new Map<string, { at: number; stage: number }>();
  const BASE = [1, 3, 7, 16, 35, 75, 165];
  const strength = (stage: number) => BASE[Math.min(stage, BASE.length - 1)]! * k;
  const now = () => rig.clock.now();
  const recall = (id: string) => {
    const m = mem.get(id);
    return m ? 0.9 ** ((now() - m.at) / DAY / strength(m.stage)) : 0.9;
  };
  let reviews = 0;
  let ok = 0;
  let lateReviews = 0;
  let lateOk = 0;
  for (let d = 0; d < days; d++) {
    rig.clock.advance(DAY);
    e.tick();
    if (e.getSnapshot().knowledgeCheck.mandatory) await runQuiz(await e.startKnowledgeCheck(), () => true);
    for (let j = 0; j < 2 && e.getSnapshot().dueReviews.length; j++) {
      const r = await e.startReview();
      for (let v = r.getView(); v.phase !== 'done' && v.problem; v = r.getView()) {
        const id = v.topicId!;
        const good = rnd() < recall(id);
        const m = mem.get(id) ?? { at: now(), stage: 0 };
        mem.set(id, { at: now(), stage: good ? m.stage + 1 : Math.max(0, m.stage - 3) });
        reviews++;
        if (good) ok++;
        if (d >= days / 2) {
          lateReviews++;
          if (good) lateOk++;
        }
        r.submit(good ? correctAnswer(v.problem) : wrongAnswer(v.problem), { elapsedMs: 60_000 });
        r.next();
      }
    }
    for (let j = 0; j < 2; j++) {
      const next = e.getSnapshot().next;
      if (!next || e.getSnapshot().knowledgeCheck.mandatory) break;
      const s = await e.startTopic(next);
      for (let n = 0; n < 8; n++) {
        const res = s.submit(correctAnswer(s.getView().problem), { elapsedMs: 60_000 });
        if (res.learned || res.verificationRequired) break;
        s.next();
      }
      s.finish();
      mem.set(next, { at: now(), stage: 0 });
    }
  }
  // Lo que de verdad recuerda hoy de lo aprendido.
  const retained = mean([...mem.keys()].map(recall));
  return { reviews, rate: ok / Math.max(1, reviews), lateReviews, lateRate: lateOk / Math.max(1, lateReviews), topics: mem.size, retained };
}

/* --------------------------------- formato -------------------------------- */

/** Temas hasta que la modalidad principal es la que de verdad le sirve (null: nunca) y si se queda ahí. */
async function modalitySim(declared: Modality, real: Modality, topics: number, seed: number, gain = 0.3) {
  const rig = await makeRig({ seed });
  const e = rig.engine;
  e.acceptPledge();
  e.setStyleResult(styleResult(declared));
  e.setGoal(['precalculo']);
  e.skipPlacement();
  const rnd = mulberry32(seed + 9);
  let first: number | null = null;
  let hits = 0;
  let last = 0;
  for (let n = 0; n < topics; n++) {
    rig.clock.advance(DAY / 2);
    if (e.getSnapshot().knowledgeCheck.mandatory) await runQuiz(await e.startKnowledgeCheck(), () => true);
    const id = e.getSnapshot().next;
    if (!id) break;
    const plan = e.planLesson(id);
    if (plan.primary === real) {
      first ??= n;
      if (n >= topics - 20) last++;
    }
    // Lee lo que la lección le muestra abierto, y la sugerencia nueva la mitad de las veces.
    const seen = plan.stages.flatMap((s) => (s.kind === 'block' && (s.open || (s.explore && rnd() < 0.5)) ? [s.modality] : []));
    const read = seen.length ? seen : [plan.primary];
    const blocks: Partial<Record<Modality, number>> = {};
    for (const m of read) blocks[m] = 60_000;
    e.reportLessonUsage(id, { blocks });
    const hard = rnd() < 0.35 ? 0.2 : 0; // unos temas son difíciles para cualquiera
    const p = 0.55 - hard + (read.includes(real) ? gain : 0);
    const s = await e.startTopic(id);
    for (let j = 0; j < 14; j++) {
      const good = rnd() < p;
      if (j === 0 && good) hits++;
      const pr = s.getView().problem;
      const res = s.submit(good ? correctAnswer(pr) : wrongAnswer(pr), { elapsedMs: 60_000 });
      if (res.learned || res.verificationRequired) break;
      s.next();
    }
    s.finish();
  }
  return { first, last: last / 20, hits: hits / topics };
}

describe('simulación de la adaptación', () => {
  it('memoria: quien olvida pronto repasa antes y quien recuerda bien repasa menos', async () => {
    const res: Record<string, Awaited<ReturnType<typeof memorySim>>[]> = {};
    for (const k of [0.5, 1, 2]) res[k] = await Promise.all([1, 2, 3].map((sd) => memorySim(k, 90, sd * 31)));
    for (const [k, rs] of Object.entries(res)) {
      out(`memoria x${k}: repasos=${mean(rs.map((r) => r.reviews)).toFixed(0)} acierto 2.ª mitad=${(100 * mean(rs.map((r) => r.lateRate))).toFixed(1)}% retenido al final=${(100 * mean(rs.map((r) => r.retained))).toFixed(1)}% temas=${mean(rs.map((r) => r.topics)).toFixed(0)}`);
    }
    expect(res[1]!.every((r) => r.rate > 0.7)).toBe(true);
    // En la 2.0 (mismo calendario para todos): 80 % de acierto con mala memoria y 715 repasos con buena.
    expect(mean(res[0.5]!.map((r) => r.lateRate))).toBeGreaterThan(0.83);
    expect(mean(res[2]!.map((r) => r.reviews))).toBeLessThan(700);
  }, 120_000);

  it('formato: descubre el que de verdad sirve aunque el cuestionario diga otra cosa', async () => {
    const pairs: [Modality, Modality][] = [
      ['reading', 'visual'],
      ['visual', 'kinesthetic'],
      ['auditory', 'reading'],
      ['kinesthetic', 'auditory'],
    ];
    const all: Awaited<ReturnType<typeof modalitySim>>[] = [];
    for (const [d, r] of pairs) all.push(...(await Promise.all([1, 2, 3, 4, 5].map((sd) => modalitySim(d, r, 80, sd * 17)))));
    const found = all.filter((x) => x.first !== null);
    out(`formato distinto al declarado: lo descubre ${found.length}/${all.length}, en ${mean(found.map((x) => x.first!)).toFixed(1)} temas; usado en los últimos 20: ${(100 * mean(all.map((x) => x.last))).toFixed(0)}%; acierto a la primera ${(100 * mean(all.map((x) => x.hits))).toFixed(1)}%`);
    const same = await Promise.all([1, 2, 3, 4, 5].flatMap((sd) => (['visual', 'reading'] as Modality[]).map((m) => modalitySim(m, m, 80, sd * 23))));
    out(`formato igual al declarado: usado en los últimos 20: ${(100 * mean(same.map((x) => x.last))).toFixed(0)}%`);
    expect(found.length).toBeGreaterThanOrEqual(15);
    expect(mean(same.map((x) => x.last))).toBeGreaterThan(0.9);
  }, 120_000);
});
