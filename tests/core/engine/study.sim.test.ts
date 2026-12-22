/**
 * Simulación de 60 días de estudio con el currículo completo (todos los temas disponibles):
 * que `next`/`recommended` no se atasque, que los repasos no se acumulen sin límite y que el repaso implícito funcione.
 * Con SIM_OUT_STUDY=ruta se escribe el resumen (para docs/ENGINE_API.md).
 */
import { writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { REVIEW_DAILY_CAP } from '@/core/engine/snapshot';
import { curriculumGraph } from '@/core/engine/graph';
import { correctAnswer, makeRig, mulberry32, runQuiz, styleResult, wrongAnswer, type Rig } from './helpers';
import { GOALS, profiles } from './sim';

interface DayLog {
  due: number;
  dueTotal: number;
  reviewed: number;
  learned: number;
  next: string | null;
  remaining: number;
}

async function study(profileName: string, goal: keyof typeof GOALS, days: number, seed: number) {
  const g = curriculumGraph();
  const prof = profiles().find((p) => p.name === profileName)!;
  const rig: Rig = await makeRig({ seed });
  const e = rig.engine;
  e.acceptPledge();
  e.setStyleResult(styleResult('reading'));
  e.setGoal(GOALS[goal]);
  await runQuiz(await e.startPlacement(), (id) => prof.known.has(g.idx(id)));
  const rnd = mulberry32(seed + 77);
  const log: DayLog[] = [];
  let stalls = 0;
  for (let day = 0; day < days; day++) {
    rig.clock.advance(20 * 3_600_000 + Math.floor(rnd() * 8 * 3_600_000));
    e.tick();
    const entry: DayLog = { due: 0, dueTotal: 0, reviewed: 0, learned: 0, next: null, remaining: 0 };
    // Comprobación obligatoria: se contesta bien.
    if (e.getSnapshot().knowledgeCheck.mandatory) await runQuiz(await e.startKnowledgeCheck(), () => true);
    // Repasos: hasta dos sesiones al día.
    for (let k = 0; k < 2; k++) {
      const snap = e.getSnapshot();
      entry.due = Math.max(entry.due, snap.dueReviews.length);
      entry.dueTotal = Math.max(entry.dueTotal, snap.dueTotal);
      if (snap.dueReviews.length === 0) break;
      const r = await e.startReview();
      for (let v = r.getView(); v.phase !== 'done' && v.problem; v = r.getView()) {
        const ok = rnd() > 0.1;
        r.submit(ok ? correctAnswer(v.problem) : wrongAnswer(v.problem), { elapsedMs: 40_000 });
        entry.reviewed++;
        r.next();
      }
    }
    // Temas nuevos: hasta 3 al día.
    for (let k = 0; k < 3; k++) {
      if (e.getSnapshot().knowledgeCheck.mandatory) break;
      const next = e.getSnapshot().next;
      if (!next) break;
      const s = await e.startTopic(next);
      for (let n = 0; n < 14; n++) {
        const p = s.getView().problem;
        const res = s.submit(rnd() > 0.08 ? correctAnswer(p) : wrongAnswer(p), { elapsedMs: 40_000 });
        if (res.learned) {
          entry.learned++;
          break;
        }
        if (res.verificationRequired) break;
        s.next();
      }
      s.finish();
    }
    const snap = e.getSnapshot();
    entry.next = snap.next;
    entry.remaining = snap.goalProgress.total - snap.goalProgress.learned - snap.goalProgress.mastered;
    if (entry.remaining > 0 && snap.recommended.length === 0 && snap.status && Object.values(snap.status).every((s) => s !== 'learning')) stalls++;
    log.push(entry);
  }
  return { log, stalls, rig, snap: rig.engine.getSnapshot() };
}

describe('60 días de estudio con 371 temas', () => {
  it('«casi todo» con meta completa: los repasos tienen tope y el siguiente tema nunca se atasca', async () => {
    const r = await study('casi-todo', 'todos', 60, 11);
    expect(r.stalls).toBe(0);
    expect(Math.max(...r.log.map((d) => d.due))).toBeLessThanOrEqual(REVIEW_DAILY_CAP);
    expect(Math.max(...r.log.map((d) => d.reviewed))).toBeLessThanOrEqual(REVIEW_DAILY_CAP);
    // El atraso no crece sin control: al final hay menos de 4 días de tope pendientes.
    expect(r.log[r.log.length - 1].dueTotal).toBeLessThan(REVIEW_DAILY_CAP * 4);
    if (process.env.SIM_OUT_STUDY) {
      const L = r.log;
      writeFileSync(
        process.env.SIM_OUT_STUDY,
        `maxDue/día=${Math.max(...L.map((d) => d.due))} maxDueTotal=${Math.max(...L.map((d) => d.dueTotal))} finalDueTotal=${L[L.length - 1].dueTotal} reviews/día(prom)=${(L.reduce((a, d) => a + d.reviewed, 0) / L.length).toFixed(1)} maxReviews/día=${Math.max(...L.map((d) => d.reviewed))} aprendidos=${L.reduce((a, d) => a + d.learned, 0)} restantes=${L[L.length - 1].remaining}`,
      );
    }
  }, 120_000);

  it('novato con meta de precálculo: aprende sin atascarse y los repasos se mantienen acotados', async () => {
    const r = await study('novato', 'uno', 60, 5);
    expect(r.stalls).toBe(0);
    const learned = r.log.reduce((a, d) => a + d.learned, 0);
    expect(learned).toBeGreaterThan(60);
    expect(Math.max(...r.log.map((d) => d.due))).toBeLessThanOrEqual(REVIEW_DAILY_CAP);
    for (const d of r.log) if (d.remaining > 0) expect(d.next).not.toBeNull();
  }, 120_000);
});
