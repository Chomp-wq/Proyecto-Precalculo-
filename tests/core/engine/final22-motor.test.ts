/** Cierre de la 2.2, zona motor: avance ilegible, deshacer, prioridad de lo pendiente, restaurar y fecha adelantada. */
import { describe, expect, it } from 'vitest';
import { createEngine, DamagedSaveError, recoverDamaged, type EngineWithTick } from '@/core/engine';
import { intervalForStage } from '@/core/engine/srs';
import { correctAnswer, learnFast, learnTopo, MemoryStorage, onboarded, ROOT, runQuiz, wrongAnswer, type Rig } from './helpers';

const DAY = 86_400_000;
const MIN = 60_000;
const SLOTS = ['dominio.state.0', 'dominio.state.1'];
const MOCK = { units: ['reales'], count: 5, minutes: 10, includeNew: true } as const;

/** Motor con fecha adelantable: `set(d)` la adelanta `d` días; `fixClock` la devuelve. */
async function skewed() {
  const rig = await onboarded();
  let ahead = 0;
  rig.deps.now = () => rig.clock.wall + ahead;
  rig.deps.clockSkew = () => ahead;
  rig.deps.resync = async () => {
    ahead = 0;
  };
  rig.engine = await createEngine(rig.deps);
  return {
    rig,
    set: (days: number) => {
      ahead = days * DAY;
      rig.engine.tick();
    },
  };
}

async function reviewAll(e: EngineWithTick, ok = true) {
  const r = await e.startReview();
  while (r.getView().phase !== 'done') {
    const p = r.getView().problem!;
    r.submit(ok ? correctAnswer(p) : wrongAnswer(p), { elapsedMs: MIN });
    r.next();
  }
}

const day0 = (t: number) => Math.floor((t - new Date(t).getTimezoneOffset() * 60_000) / DAY);
const saved = (rig: Rig) =>
  SLOTS.map((k) => rig.storage.data.get(k))
    .filter(Boolean)
    .map((x) => JSON.parse(x!))
    .sort((a, b) => b.g - a.g)
    .map((e) => JSON.parse(e.d))[0];

describe('avance ilegible', () => {
  const broken: Record<string, (string | null)[]> = {
    'texto cortado': ['{"g":3,"s":"ab","d":"{\\"v\\":', '{"g":4,"s":"a'],
    'cadenas vacías': ['', ''],
    '«{}» y «null»': ['{}', 'null'],
    'una sola ranura, cortada': ['{"g":1,', null],
    'sobre sin estado adentro': ['{"g":1,"s":"x","d":"null"}', '{"g":2,"s":"x","d":"{}"}'],
  };
  for (const [name, slots] of Object.entries(broken)) {
    it(`${name}: no arranca ni escribe`, async () => {
      const { deps } = await onboarded();
      const storage = new MemoryStorage();
      slots.forEach((v, i) => v !== null && storage.data.set(SLOTS[i], v));
      const before = new Map(storage.data);
      await expect(createEngine({ ...deps, storage })).rejects.toBeInstanceOf(DamagedSaveError);
      expect(storage.writes).toBe(0);
      expect(storage.data).toEqual(before);
    });
  }

  it('con una sola ranura dañada sigue con la otra', async () => {
    const rig = await onboarded();
    await learnTopo(rig, 3);
    await rig.engine.flush();
    rig.storage.data.set(SLOTS[0], 'cortado');
    expect((await rig.reopen()).getSnapshot().formulary.length).toBeGreaterThan(0);
  });

  it('empezar de nuevo aparta los textos dañados; un código inválido no escribe nada', async () => {
    const { deps } = await onboarded();
    const storage = new MemoryStorage();
    storage.data.set(SLOTS[0], 'uno{');
    storage.data.set('dominio.state.bad.1', 'viejo');
    expect((await recoverDamaged({ ...deps, storage }, 'basura')).ok).toBe(false);
    expect(storage.writes).toBe(0);
    const r = await recoverDamaged({ ...deps, storage }, null);
    expect(r.ok).toBe(true);
    expect(storage.data.get('dominio.state.bad.0')).toBe('uno{');
    expect(storage.data.has('dominio.state.bad.1')).toBe(false);
    await expect(createEngine({ ...deps, storage })).resolves.toBeTruthy();
  });

  it('restaurar un respaldo desde un avance dañado', async () => {
    const source = await onboarded();
    await learnTopo(source, 3);
    const code = await source.engine.exportBackup();
    const storage = new MemoryStorage();
    storage.data.set(SLOTS[1], '');
    const r = await recoverDamaged({ ...source.deps, storage }, code);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.engine.getSnapshot().formulary).toHaveLength(3);
    expect(storage.data.get('dominio.state.bad.1')).toBe('');
  });
});

describe('deshacer una restauración', () => {
  it('devuelve los ajustes del aparato tal como estaban, incluido «no había»', async () => {
    const other = await onboarded();
    other.engine.setSetting('a11y', { fontSize: 'xlarge' });
    other.engine.setSetting('reminder', { on: true, hour: 8, minute: 0 });
    const code = await other.engine.exportBackup();
    const rig = await onboarded();
    rig.engine.setNote(ROOT, 'mío');
    expect(await rig.engine.importBackup(code)).toEqual({ ok: true });
    expect(rig.engine.getSetting('a11y')).toBeDefined();
    expect(await rig.engine.undoReplace()).toEqual({ ok: true });
    expect(rig.engine.getSetting('a11y')).toBeUndefined();
    expect(rig.engine.getSetting('reminder')).toBeUndefined();
  });
});

describe('prioridad de lo pendiente', () => {
  /** Tres repasos vencidos y un error por corregir. */
  async function due(): Promise<Rig> {
    const rig = await onboarded();
    await learnTopo(rig, 6);
    rig.clock.days(4);
    rig.engine.tick();
    const r = await rig.engine.startReview();
    r.submit(wrongAnswer(r.getView().problem!), { elapsedMs: MIN });
    r.next();
    while (r.getView().phase !== 'done') {
      r.showSolution();
      r.next();
    }
    rig.clock.days(4);
    rig.engine.tick();
    return rig;
  }
  const rejected = { code: 'unavailable' };

  it('con comprobación a medias no se repasa ni se corrigen errores', async () => {
    const rig = await due();
    await rig.engine.startKnowledgeCheck();
    await expect(rig.engine.startReview()).rejects.toMatchObject(rejected);
    await expect(rig.engine.startFixMistakes()).rejects.toMatchObject(rejected);
    await expect(rig.engine.startKnowledgeCheck()).resolves.toBeTruthy();
  });

  it('con simulacro a medias tampoco, ni se abre una comprobación nueva', async () => {
    const rig = await due();
    await rig.engine.startMock({ ...MOCK, units: ['reales'] });
    await expect(rig.engine.startReview()).rejects.toMatchObject(rejected);
    await expect(rig.engine.startFixMistakes()).rejects.toMatchObject(rejected);
    await expect(rig.engine.startKnowledgeCheck()).rejects.toMatchObject(rejected);
  });

  it('con repaso a medias no se corrigen errores', async () => {
    const rig = await due();
    await rig.engine.startReview();
    await expect(rig.engine.startFixMistakes()).rejects.toMatchObject(rejected);
  });

  it('con la evaluación inicial abierta o en pausa no se abre nada más', async () => {
    const rig = await due();
    for (const status of ['active', 'suspended'] as const) {
      // La evaluación solo puede coexistir con lo demás por una restauración: se fuerza el estado.
      (rig.engine as unknown as { core: { state: { placement: { status: string } } } }).core.state.placement.status = status;
      await expect(rig.engine.startReview()).rejects.toMatchObject(rejected);
      await expect(rig.engine.startFixMistakes()).rejects.toMatchObject(rejected);
      await expect(rig.engine.startKnowledgeCheck()).rejects.toMatchObject(rejected);
    }
  });

  it('un simulacro sin tiempo no bloquea: se cierra y califica', async () => {
    const rig = await due();
    await rig.engine.startMock({ ...MOCK, units: ['reales'] });
    rig.clock.advance(11 * MIN);
    expect(rig.engine.getSnapshot().mockTimeUp).toBe(true);
    await expect(rig.engine.startReview()).resolves.toBeTruthy();
    expect(rig.engine.getSnapshot().mockInProgress).toBe(false);
    expect(rig.engine.getSnapshot().mocks).toHaveLength(1);
  });

  // Todas las combinaciones de cosas a medias: siempre hay una que se puede abrir y terminar.
  const combos = [0, 1].flatMap((p) => [0, 1].flatMap((c) => [0, 1].flatMap((m) => [0, 1].map((r) => ({ p, c, m, r })))));
  for (const k of combos) {
    it(`sin bloqueo mutuo: evaluación ${k.p}, comprobación ${k.c}, simulacro ${k.m}, repaso ${k.r}`, async () => {
      const rig = await due();
      type Inner = { core: { state: Record<string, any> } }; // eslint-disable-line @typescript-eslint/no-explicit-any
      const st = () => (rig.engine as unknown as Inner).core.state;
      // Cada cosa se abre sola y se aparta; luego se ponen juntas, como tras una restauración.
      const parts: [Record<string, unknown> | null, Record<string, unknown> | null, Record<string, unknown> | null] = [null, null, null];
      if (k.c) {
        await rig.engine.startKnowledgeCheck();
        parts[0] = st().check.active;
        st().check.active = null;
      }
      if (k.m) {
        await rig.engine.startMock({ ...MOCK, units: ['reales'], minutes: null });
        parts[1] = st().mock.active;
        st().mock.active = null;
      }
      if (k.r) {
        await rig.engine.startReview();
        parts[2] = st().review.active;
        st().review.active = null;
      }
      st().check.active = parts[0];
      st().mock.active = parts[1];
      st().review.active = parts[2];
      if (k.p) st().placement = { status: 'active', asked: [], results: [], cur: null, voids: 0, suspendedUntil: null };

      for (let guard = 0; guard < 8; guard++) {
        const s = st();
        if (s.placement.status === 'active') {
          await runQuiz(await rig.engine.startPlacement(), () => false);
        } else if (s.check.active) {
          await runQuiz(await rig.engine.startKnowledgeCheck(), () => true);
        } else if (s.mock.active) {
          (await rig.engine.startMock({ ...MOCK, units: ['reales'] })).finish();
        } else if (s.review.active) {
          await reviewAll(rig.engine);
        } else break;
      }
      expect([st().placement.status === 'active', st().check.active, st().mock.active, st().review.active]).toEqual([false, null, null, null]);
    });
  }

  it('sin nada que preguntar no hay comprobación ni se reinicia la cuenta de temas', async () => {
    const rig = await onboarded();
    await learnTopo(rig, 6);
    await runQuiz(await rig.engine.startKnowledgeCheck(), () => false);
    type Inner = { core: { state: { check: { learnedSince: number; forced: boolean } } } };
    const check = () => (rig.engine as unknown as Inner).core.state.check;
    check().learnedSince = 7;
    check().forced = true;
    expect(Object.values(rig.engine.getSnapshot().status)).not.toContain('ready');
    await expect(rig.engine.startKnowledgeCheck()).rejects.toMatchObject(rejected);
    expect(check()).toMatchObject({ learnedSince: 7, forced: true });
    rig.engine.tick();
    expect(rig.engine.getSnapshot().knowledgeCheck.mandatory).toBe(false);
  });
});

describe('restaurar no borra el fallo de un repaso', () => {
  async function ready() {
    const rig = await onboarded();
    await learnTopo(rig, 6);
    rig.clock.days(4);
    rig.engine.tick();
    const code = await rig.engine.exportBackup();
    rig.clock.advance(MIN);
    return { rig, code };
  }

  it('se conserva el registro actual completo', async () => {
    const { rig, code } = await ready();
    const r = await rig.engine.startReview();
    const id = r.getView().topicId!;
    r.submit(wrongAnswer(r.getView().problem!), { elapsedMs: MIN });
    const failed = rig.engine.getTopic(id);
    await rig.engine.importBackup(code);
    expect(rig.engine.getTopic(id)).toMatchObject({ lapses: failed.lapses, due: failed.due, status: 'learned', suspect: true });
  });

  it('con un reinicio en medio, el fallo se aplica a lo que trae la copia', async () => {
    const { rig, code } = await ready();
    const r = await rig.engine.startReview();
    const id = r.getView().topicId!;
    const before = rig.engine.getTopic(id);
    r.submit(wrongAnswer(r.getView().problem!), { elapsedMs: MIN });
    rig.engine.resetProgress();
    await rig.engine.importBackup(code);
    expect(rig.engine.getTopic(id)).toMatchObject({ lapses: before.lapses + 1, suspect: true, status: 'learned' });
  });
});

describe('fecha adelantada: no se gana nada', () => {
  it('repasos hechos en el futuro no dejan dominio ni intervalos de meses', async () => {
    const { rig, set } = await skewed();
    const ids = await learnTopo(rig, 6);
    for (const d of [4, 12, 32, 72, 152]) {
      set(d);
      if (rig.engine.getSnapshot().knowledgeCheck.mandatory) await runQuiz(await rig.engine.startKnowledgeCheck(), () => true);
      if (rig.engine.getSnapshot().dueReviews.length) await reviewAll(rig.engine);
    }
    expect(ids.some((id) => rig.engine.getTopic(id).status === 'mastered')).toBe(true);
    await rig.engine.fixClock();
    for (const id of ids) {
      expect(rig.engine.getTopic(id).status).toBe('learned');
      expect(rig.engine.getTopic(id).due! - rig.clock.wall).toBeLessThanOrEqual(intervalForStage(0) * DAY);
    }
  });

  it('lo repasado de verdad antes no se pierde', async () => {
    const { rig, set } = await skewed();
    await learnFast(rig, ROOT);
    for (const d of [2, 8]) {
      rig.clock.days(d);
      rig.engine.tick();
      await reviewAll(rig.engine);
    }
    rig.clock.days(30);
    set(100);
    await reviewAll(rig.engine);
    await rig.engine.fixClock();
    expect(rig.engine.getTopic(ROOT).status).toBe('mastered');
    // 40 días reales: la etapa alcanzada cabe de sobra, así que su intervalo no se toca.
    expect(rig.engine.getTopic(ROOT).due! - rig.clock.wall).toBeGreaterThan(5 * DAY);
  });

  it('adelantar la fecha no fabrica una racha', async () => {
    const { rig, set } = await skewed();
    for (let d = 0; d < 7; d++) {
      set(d);
      const s = await rig.engine.startTopic(ROOT);
      s.submit(wrongAnswer(s.getView().problem), { elapsedMs: MIN });
    }
    expect(rig.engine.getSnapshot().stats.streakDays).toBe(7);
    await rig.engine.fixClock();
    const snap = rig.engine.getSnapshot();
    expect(snap.stats.streakDays).toBe(1);
    expect(snap.stats.today.exercises).toBe(7);
  });

  it('con la fecha mal por un día no se pierde la racha', async () => {
    const { rig, set } = await skewed();
    set(1);
    for (let d = 0; d < 5; d++) {
      const s = await rig.engine.startTopic(ROOT);
      s.submit(wrongAnswer(s.getView().problem), { elapsedMs: MIN });
      if (d < 4) rig.clock.days(1);
    }
    await rig.engine.fixClock();
    await rig.engine.flush();
    expect(rig.engine.getSnapshot().stats.streakDays).toBeGreaterThanOrEqual(4);
    expect(Math.max(...Object.keys(saved(rig).stats.days).map(Number))).toBe(day0(rig.clock.wall));
  });
});

describe('repaso: por qué no sumó', () => {
  it('un acierto demasiado rápido lo dice', async () => {
    const rig = await onboarded();
    await learnFast(rig, ROOT);
    rig.clock.days(4);
    rig.engine.tick();
    const r = await rig.engine.startReview();
    expect(r.submit(correctAnswer(r.getView().problem!), { elapsedMs: 100 }).message).toMatch(/muy rápido/);
  });
});

describe('corregir la fecha no envejece lo aprendido', () => {
  it('adelantar, abrir, regresar y corregir no adelanta los repasos', async () => {
    const { rig, set } = await skewed();
    await learnFast(rig, ROOT);
    const due = rig.engine.getTopic(ROOT).due;
    for (let i = 0; i < 3; i++) {
      set(200);
      await rig.engine.fixClock();
      expect(rig.engine.getTopic(ROOT).due).toBe(due);
      expect(rig.engine.getDueReviews()).not.toContain(ROOT);
    }
  });
});
