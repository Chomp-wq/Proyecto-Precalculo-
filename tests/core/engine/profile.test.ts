import { describe, expect, it } from 'vitest';
import type { Modality } from '@/core/types';
import { STYLE_QUESTIONS } from '@/curriculum/styleTest';
import { TOPICS } from '@/curriculum/curriculum';
import { learnFast, makeRig, nextNormal, mulberry32, onboarded, passCheckIfDue, solveBad, solveOk, styleMix, styleResult, topoOrder } from './helpers';

const ids = topoOrder();

/** Un tema del que no se sugiere exploración (para comprobar la estructura base). */
function plainTopic(rig: Awaited<ReturnType<typeof makeRig>>): string {
  return ids.find((id) => rig.engine.planLesson(id).explore === null)!;
}

async function withStyle(approach: string, pacing: string, pref: Modality = 'reading') {
  const rig = await makeRig();
  rig.engine.acceptPledge();
  rig.engine.setStyleResult(styleResult(pref, approach, pacing));
  rig.engine.setGoal(['precalculo']);
  rig.engine.skipPlacement();
  return rig;
}

describe('perfil: cuestionario', () => {
  it('setStyleResult fija declared/approach/pacing y arranca effective = declared', async () => {
    const rig = await makeRig();
    expect(rig.engine.getSnapshot().needsStyleTest).toBe(true);
    const r = styleMix({ reading: 6, visual: 3, auditory: 2, kinesthetic: 1 }, 'theory-first', 'global');
    rig.engine.setStyleResult(r);
    const p = rig.engine.getSnapshot().profile;
    expect(rig.engine.getSnapshot().needsStyleTest).toBe(false);
    expect(p.declared).toEqual(r.declared);
    expect(p.effective).toEqual(r.declared);
    expect(p.approach).toBe('theory-first');
    expect(p.pacing).toBe('global');
    expect(p.primary).toBe('reading');
    expect(p.secondary).toBe('visual');
    expect(p.explanations).toHaveLength(4);
    expect(p.explanations[0].modality).toBe('reading');
    expect(p.explanations[0].reason.length).toBeGreaterThan(10);
    expect(STYLE_QUESTIONS.length).toBeGreaterThan(5);
  });

  it('repetir el cuestionario reinicia el perfil', async () => {
    const rig = await onboarded({ pref: 'reading' });
    rig.engine.setStyleResult(styleResult('kinesthetic'));
    const p = rig.engine.getSnapshot().profile;
    expect(p.primary).toBe('kinesthetic');
    expect(p.effective).toEqual(p.declared);
  });
});

describe('perfil: plan de lección', () => {
  it('theory-first: idea clave → principal (abierto) → secundario (plegado) → ejemplo → errores → práctica', async () => {
    const rig = await withStyle('theory-first', 'sequential', 'visual');
    const plan = rig.engine.planLesson(plainTopic(rig));
    const kinds = plan.stages.map((s) => s.kind);
    expect(kinds.slice(0, 6)).toEqual(['intro', 'block', 'block', 'example', 'mistakes', 'practice']);
    expect(plan.stages[1]).toMatchObject({ kind: 'block', modality: 'visual', open: true });
    expect(plan.stages[2]).toMatchObject({ kind: 'block', open: false, modality: plan.secondary });
    expect(plan.stages[3]).toMatchObject({ kind: 'example', mode: 'read' });
    expect(plan.reveal).toBe('steps');
    expect(plan.alternatives).not.toContain('visual');
    expect(plan.alternatives).not.toContain(plan.secondary);
    expect(plan.alternatives).toHaveLength(2);
  });

  it('practice-first: idea clave → ejemplo guiado → práctica, teoría a un toque', async () => {
    const rig = await withStyle('practice-first', 'sequential', 'auditory');
    const plan = rig.engine.planLesson(ids[0]);
    expect(plan.stages.filter((s) => s.kind !== 'block').map((s) => s.kind)).toEqual(['intro', 'example', 'practice']);
    expect(plan.stages[1]).toMatchObject({ kind: 'example', mode: 'guided' });
    expect(plan.theoryOnTap[0]).toBe('auditory');
    expect(plan.theoryOnTap).toHaveLength(4);
  });

  it('balanced: principal → ejemplo → práctica y, tras el primer fallo, el bloque secundario', async () => {
    const rig = await withStyle('balanced', 'sequential', 'kinesthetic');
    const plan = rig.engine.planLesson(plainTopic(rig));
    expect(plan.stages.slice(0, 4).map((s) => s.kind)).toEqual(['intro', 'block', 'example', 'practice']);
    expect(plan.stages[2]).toMatchObject({ mode: 'guided' }); // kinestésico → guiado
    expect(plan.afterFirstFailure).toEqual([{ kind: 'block', modality: plan.secondary, open: true }]);
  });

  it('el modo del ejemplo depende de la modalidad principal', async () => {
    const modes: Record<Modality, string> = { kinesthetic: 'guided', auditory: 'narrated', visual: 'read', reading: 'read' };
    for (const m of Object.keys(modes) as Modality[]) {
      const rig = await withStyle('theory-first', 'sequential', m);
      const ex = rig.engine.planLesson(ids[0]).stages.find((s) => s.kind === 'example');
      expect(ex).toMatchObject({ mode: modes[m] });
    }
  });

  it('ritmo global: antepone «para qué sirve» y las fórmulas; secuencial revela por pasos', async () => {
    const g = await withStyle('theory-first', 'global');
    const plan = g.engine.planLesson(ids[0]);
    expect(plan.stages.slice(0, 3).map((s) => s.kind)).toEqual(['intro', 'why', 'formulas']);
    expect(plan.reveal).toBe('overview');
    const s = await withStyle('theory-first', 'sequential');
    const p2 = s.engine.planLesson(ids[0]);
    expect(p2.stages.map((x) => x.kind)).not.toContain('why');
    expect(p2.reveal).toBe('steps');
  });

  it('si viene fallando en el tema añade un segundo ejemplo', async () => {
    const rig = await withStyle('theory-first', 'sequential');
    expect(rig.engine.planLesson(ids[0]).stages.filter((s) => s.kind === 'example')).toHaveLength(1);
    const s = await rig.engine.startTopic(ids[0]);
    solveBad(s);
    s.next();
    solveBad(s);
    s.finish();
    expect(rig.engine.planLesson(ids[0]).stages.filter((x) => x.kind === 'example')).toHaveLength(2);
  });

  it('un tema en «review» usa el camino corto', async () => {
    const rig = await withStyle('theory-first', 'sequential');
    await learnFast(rig, ids[0]);
    const s = await rig.engine.startTopic(ids[0]);
    solveBad(s);
    s.next();
    solveBad(s);
    nextNormal(s);
    solveBad(s);
    s.finish();
    const plan = rig.engine.planLesson(ids[0]);
    expect(plan.shortPath).toBe(true);
    expect(plan.stages.map((x) => x.kind)).toEqual(['intro', 'example', 'practice']);
  });

  it('en los primeros temas, 1 de cada 3 sugiere un bloque poco probado, estable entre consultas', async () => {
    const rig = await withStyle('balanced', 'sequential');
    const picks = TOPICS.map((t) => rig.engine.planLesson(t.id).explore);
    const frac = picks.filter(Boolean).length / picks.length;
    expect(frac).toBeGreaterThan(0.27);
    expect(frac).toBeLessThan(0.4);
    expect(rig.engine.planLesson(ids[3]).explore).toBe(rig.engine.planLesson(ids[3]).explore);
    const plan = TOPICS.map((t) => rig.engine.planLesson(t.id)).find((p) => p.explore)!;
    expect(plan.stages.some((s) => s.kind === 'block' && s.explore && s.modality === plan.explore)).toBe(true);
    expect(plan.primary).not.toBe(plan.explore);
    expect(plan.alternatives).toContain(plan.explore);
  });
});

/**
 * Estudiante sintético al que le va mejor con `best` aunque declaró otra modalidad.
 * Abre el bloque principal, a veces una alternativa por curiosidad y la sugerencia de exploración.
 */
async function simulateLearner(opts: { declared: Parameters<typeof styleMix>[0]; best: Modality; seed: number; topics: number }) {
  const rig = await makeRig({ seed: opts.seed });
  rig.engine.acceptPledge();
  rig.engine.setStyleResult(styleMix(opts.declared));
  rig.engine.setGoal(['precalculo']);
  rig.engine.skipPlacement();
  const rnd = mulberry32(opts.seed);
  const efficacy = (m: Modality) => (m === opts.best ? 0.92 : 0.4);
  const primaries: Modality[] = [];
  const order = topoOrder().slice(0, opts.topics);
  for (const id of order) {
    await passCheckIfDue(rig);
    const plan = rig.engine.planLesson(id);
    primaries.push(rig.engine.getSnapshot().profile.primary);
    const used: Partial<Record<Modality, number>> = { [plan.primary]: 120_000 };
    if (plan.explore && rnd() < 0.8) used[plan.explore] = 70_000;
    if (rnd() < 0.5) used[plan.secondary] = (used[plan.secondary] ?? 0) + 45_000; // el bloque plegado está a un toque
    const alt = plan.alternatives[Math.floor(rnd() * plan.alternatives.length)];
    if (rnd() < 0.2 && alt) used[alt] = (used[alt] ?? 0) + 40_000;
    const total = Object.values(used).reduce((a, b) => a + (b ?? 0), 0);
    const pSuccess = (Object.entries(used) as [Modality, number][]).reduce((a, [m, ms]) => a + (efficacy(m) * ms) / total, 0);
    const good = rnd() < pSuccess;
    const s = await rig.engine.startTopic(id);
    if (good) {
      solveOk(s);
      s.next();
      solveOk(s);
    } else {
      solveBad(s);
      for (let k = 0; k < 4; k++) {
        s.next();
        solveOk(s);
      }
      s.next();
      solveOk(s);
    }
    rig.engine.reportLessonUsage(id, { blocks: used });
    s.finish();
    for (const [m, ms] of Object.entries(used) as [Modality, number][]) {
      if (ms >= 30_000 && rnd() < 0.6) rig.engine.rateBlock(id, m, rnd() < efficacy(m));
    }
  }
  return { rig, primaries };
}

describe('perfil: adaptación continua', () => {
  it('a quien le va mejor con «visual» (declaró «lectura») termina con visual como principal, sin oscilar', async () => {
    for (const seed of [1, 2, 3]) {
      const { rig, primaries } = await simulateLearner({
        declared: { reading: 7, visual: 2, auditory: 2, kinesthetic: 1 },
        best: 'visual',
        seed,
        topics: 26,
      });
      expect(primaries[0]).toBe('reading');
      const final = rig.engine.getSnapshot().profile;
      if (process.env.DBG) console.log(seed, JSON.stringify(final.effective), final.explanations.map((e) => `${e.modality}:${e.observations.toFixed(1)}/${e.efficacy?.toFixed(2)}`).join(" "), primaries.join(","));
      expect(final.primary, `semilla ${seed}`).toBe("visual");
      expect(rig.engine.planLesson(topoOrder()[27]).primary).toBe('visual');
      // sin oscilación: a lo más un cambio y estable al final
      let switches = 0;
      for (let k = 1; k < primaries.length; k++) if (primaries[k] !== primaries[k - 1]) switches++;
      expect(switches, `cambios de principal (semilla ${seed}): ${primaries.join(',')}`).toBeLessThanOrEqual(1);
      expect(final.effective.visual).toBeGreaterThan(final.effective.reading);
      if (process.env.DBG) console.log(seed, JSON.stringify(final.effective), final.explanations.map((e) => `${e.modality}:${e.observations.toFixed(1)}/${e.efficacy?.toFixed(2)}`).join(' '), primaries.join(','));
      // la explicación refleja la evidencia propia
      const ex = final.explanations.find((e) => e.modality === 'visual')!;
      expect(ex.observations).toBeGreaterThan(2);
      expect(ex.efficacy!).toBeGreaterThan(0.6);
    }
  });

  it('si la declarada ya es la mejor, la principal no cambia nunca (ruido incluido)', async () => {
    const { primaries } = await simulateLearner({ declared: { visual: 7, reading: 3, auditory: 1, kinesthetic: 1 }, best: 'visual', seed: 5, topics: 26 });
    expect(new Set(primaries).size).toBe(1);
  });

  it('cambia despacio: unos pocos temas no alcanzan para cambiar la principal', async () => {
    const { rig } = await simulateLearner({ declared: { reading: 7, visual: 2, auditory: 2, kinesthetic: 1 }, best: 'visual', seed: 4, topics: 4 });
    expect(rig.engine.getSnapshot().profile.primary).toBe('reading');
  });

  it('votos «me sirvió / no me sirvió» mueven el perfil con histéresis', async () => {
    const rig = await onboarded({ pref: 'reading' });
    const start = rig.engine.getSnapshot().profile.effective;
    for (let k = 0; k < 6; k++) rig.engine.rateBlock(ids[k], 'reading', false);
    expect(rig.engine.getSnapshot().profile.effective.reading).toBeLessThan(start.reading);
    for (let k = 0; k < 8; k++) rig.engine.rateBlock(ids[k], 'kinesthetic', true);
    expect(rig.engine.getSnapshot().profile.effective.kinesthetic).toBeGreaterThan(start.kinesthetic);
  });

  it('enfoque: dominar rápido sin abrir teoría lleva a practice-first', async () => {
    const rig = await withStyle('balanced', 'sequential');
    for (let k = 0; k < 4; k++) {
      await passCheckIfDue(rig);
      const s = await rig.engine.startTopic(ids[k]);
      solveOk(s);
      s.next();
      solveOk(s);
      s.finish(); // sin reportLessonUsage: no abrió teoría
    }
    expect(rig.engine.getSnapshot().profile.approach).toBe('practice-first');
    expect(rig.engine.planLesson(ids[5]).stages.map((x) => x.kind)).toContain('example');
  });

  it('enfoque: fallar sin teoría lleva a theory-first', async () => {
    const rig = await withStyle('balanced', 'sequential');
    for (let k = 0; k < 4; k++) {
      const s = await rig.engine.startTopic(ids[0]);
      solveBad(s);
      s.next();
      solveBad(s);
      s.finish();
    }
    expect(rig.engine.getSnapshot().profile.approach).toBe('theory-first');
  });

  it('fijar la preferencia manualmente bloquea la adaptación hasta soltarla', async () => {
    const rig = await withStyle('balanced', 'sequential');
    rig.engine.setPreference({ approach: 'theory-first', modality: 'auditory' });
    let p = rig.engine.getSnapshot().profile;
    expect(p.locked).toEqual({ modality: true, approach: true, pacing: false });
    expect(p.primary).toBe('auditory');
    expect(p.explanations[0].reason).toMatch(/elegiste/);
    for (let k = 0; k < 5; k++) {
      const s = await rig.engine.startTopic(ids[k]);
      solveOk(s);
      s.next();
      solveOk(s);
      s.finish();
      for (let j = 0; j < 3; j++) rig.engine.rateBlock(ids[k], 'visual', true);
    }
    p = rig.engine.getSnapshot().profile;
    expect(p.approach).toBe('theory-first');
    expect(p.primary).toBe('auditory');
    rig.engine.releasePreference('approach');
    rig.engine.releasePreference('modality');
    for (let k = 5; k < 9; k++) {
      await passCheckIfDue(rig);
      const s = await rig.engine.startTopic(ids[k]);
      solveOk(s);
      s.next();
      solveOk(s);
      s.finish();
    }
    expect(rig.engine.getSnapshot().profile.locked).toEqual({ modality: false, approach: false, pacing: false });
    expect(rig.engine.getSnapshot().profile.approach).not.toBe('theory-first');
  });

  it('el perfil sobrevive a cerrar la app', async () => {
    const rig = await withStyle('balanced', 'sequential');
    rig.engine.rateBlock(ids[0], 'visual', true);
    rig.engine.setPreference({ pacing: 'global' });
    const before = rig.engine.getSnapshot().profile;
    const e2 = await rig.reopen();
    expect(e2.getSnapshot().profile).toEqual(before);
  });
});
