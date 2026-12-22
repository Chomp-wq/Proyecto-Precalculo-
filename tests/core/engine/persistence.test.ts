import { describe, expect, it } from 'vitest';
import { hmacHex, sha256, toHex, utf8 } from '@/core/engine';
import { KEY_SALT, KEY_SLOT, deriveKey, sign } from '@/core/engine/persistence';
import { SCHEMA_VERSION, normalizeState } from '@/core/engine/state';
import { MemoryStorage, ManualClock, makeRig, onboarded, learnTopo, topoOrder } from './helpers';

describe('HMAC-SHA-256', () => {
  it('SHA-256 de "abc"', () => {
    expect(toHex(sha256(utf8('abc')))).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(toHex(sha256(utf8('')))).toBe('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  });
  it('vectores de RFC 4231', () => {
    expect(hmacHex(Uint8Array.from(new Array(20).fill(0x0b)), 'Hi There')).toBe(
      'b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7',
    );
    expect(hmacHex('Jefe', 'what do ya want for nothing?')).toBe(
      '5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843',
    );
    // clave más larga que el bloque
    expect(hmacHex(Uint8Array.from(new Array(131).fill(0xaa)), 'Test Using Larger Than Block-Size Key - Hash Key First')).toBe(
      '60e431591ee0b67f0d8a26aacbf5b77f8e0bc6213728c5140546040f0ee37f54',
    );
  });
  it('mensajes largos y con acentos', () => {
    const long = 'á'.repeat(1000);
    expect(hmacHex('k', long)).toHaveLength(64);
    expect(hmacHex('k', long)).not.toBe(hmacHex('k', long + 'x'));
  });
});

describe('persistencia', () => {
  it('guarda y recupera el estado (ida y vuelta)', async () => {
    const rig = await onboarded();
    rig.engine.setNote('reales/fracciones', 'apunte');
    rig.engine.setSetting('tema', { oscuro: true });
    await learnTopo(rig, 3);
    await rig.engine.flush();
    const before = rig.engine.getSnapshot();
    const e2 = await rig.reopen();
    const after = e2.getSnapshot();
    expect(after.status).toEqual(before.status);
    expect(after.goal).toEqual(['precalculo']);
    expect(after.pledgeAccepted).toBe(true);
    expect(e2.getNote('reales/fracciones')).toBe('apunte');
    expect(e2.getSetting('tema')).toEqual({ oscuro: true });
    expect(after.profile.declared).toEqual(before.profile.declared);
    expect(after.formulary).toEqual(before.formulary);
    expect(after.integrity.trust).toBe(before.integrity.trust);
  });

  it('conserva dos generaciones firmadas', async () => {
    const rig = await onboarded();
    await rig.engine.flush();
    expect(rig.storage.data.has(KEY_SLOT[0])).toBe(true);
    expect(rig.storage.data.has(KEY_SLOT[1])).toBe(true);
    const g0 = JSON.parse(rig.storage.data.get(KEY_SLOT[0])!).g;
    const g1 = JSON.parse(rig.storage.data.get(KEY_SLOT[1])!).g;
    expect(Math.abs(g0 - g1)).toBe(1);
  });

  it('serializa las escrituras: nunca dos a la vez', async () => {
    const storage = new MemoryStorage();
    let inFlight = 0;
    let maxInFlight = 0;
    const origSet = storage.set.bind(storage);
    storage.set = async (k, v) => {
      inFlight++;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise((r) => setTimeout(r, 2));
      await origSet(k, v);
      inFlight--;
    };
    const rig = await makeRig({ storage });
    for (let i = 0; i < 25; i++) rig.engine.setSetting('k', i);
    await rig.engine.flush();
    expect(maxInFlight).toBe(1);
    // fusiona: bastante menos escrituras que cambios
    expect(storage.writes).toBeLessThan(15);
    const e2 = await rig.reopen();
    expect(e2.getSetting('k')).toBe(24);
  });

  it('un fallo de escritura no rompe el motor', async () => {
    const rig = await makeRig();
    rig.storage.failWrites = true;
    rig.engine.acceptPledge();
    await rig.engine.flush();
    expect(rig.engine.getSnapshot().pledgeAccepted).toBe(true);
  });

  it('firma alterada: restaura la generación anterior válida', async () => {
    const rig = await onboarded();
    rig.engine.setSetting('a', 1);
    await rig.engine.flush();
    rig.engine.setSetting('a', 2);
    await rig.engine.flush();
    // altera la más reciente
    const slots = KEY_SLOT.map((k) => ({ k, env: JSON.parse(rig.storage.data.get(k)!) }));
    slots.sort((a, b) => b.env.g - a.env.g);
    slots[0].env.d = slots[0].env.d.replace('"a":2', '"a":99');
    rig.storage.data.set(slots[0].k, JSON.stringify(slots[0].env));
    const e2 = await rig.reopen();
    expect(e2.getSetting('a')).toBe(1);
    expect(e2.getSnapshot().integrity.trust).toBeLessThan(100);
    expect(e2.getLog().some((l) => l.type === 'tamper-restored')).toBe(true);
  });

  it('sin generación válida: conserva el progreso y exige una comprobación inmediata', async () => {
    const rig = await onboarded();
    await learnTopo(rig, 4);
    await rig.engine.flush();
    for (const k of KEY_SLOT) {
      const env = JSON.parse(rig.storage.data.get(k)!);
      env.s = '0'.repeat(64);
      rig.storage.data.set(k, JSON.stringify(env));
    }
    const e2 = await rig.reopen();
    const snap = e2.getSnapshot();
    expect(snap.status[topoOrder()[0]]).toBe('learned'); // progreso conservado
    expect(snap.knowledgeCheck.due).toBe(true);
    expect(snap.knowledgeCheck.reason).toBe('tamper');
    expect(snap.integrity.trust).toBeLessThan(100);
    expect(e2.getTopic(topoOrder()[0]).suspect).toBe(true);
    // la comprobación inmediata es obligatoria
    await expect(e2.startTopic(topoOrder()[4])).rejects.toMatchObject({ code: 'check-required' });
  });

  it('si falta la sal por instalación, la firma ya no cuadra', async () => {
    const rig = await onboarded();
    await learnTopo(rig, 2);
    await rig.engine.flush();
    rig.storage.data.delete(KEY_SALT);
    const e2 = await rig.reopen();
    expect(e2.getSnapshot().knowledgeCheck.reason).toBe('tamper');
  });

  it('migra un estado de versión anterior y completa los campos que falten', async () => {
    const storage = new MemoryStorage();
    storage.data.set(KEY_SALT, 'sal-de-prueba');
    const data = JSON.stringify({ v: 0, goal: ['precalculo'], pledgeAt: 5, topics: { 'reales/fracciones': { s: 'mastered' } } });
    const env = { g: 7, s: sign(deriveKey('sal-de-prueba'), data), d: data };
    storage.data.set(KEY_SLOT[1], JSON.stringify(env));
    const rig = await makeRig({ storage });
    const snap = rig.engine.getSnapshot();
    expect(snap.goal).toEqual(['precalculo']);
    expect(snap.status['reales/fracciones']).toBe('mastered');
    expect(rig.engine.getTopic('reales/fracciones').stability).toBe(0);
    expect(rig.engine.getLog().some((l) => l.type.startsWith('tamper'))).toBe(false);
  });

  it('normalizeState tolera basura', () => {
    const s = normalizeState({ v: 0, topics: 5, log: 'x', profile: { effective: 3 } }, 1000);
    expect(s.v).toBe(SCHEMA_VERSION);
    expect(s.log).toEqual([]);
    expect(Object.keys(s.topics)).toEqual([]);
    expect(normalizeState(null, 1000).integrity.trust).toBe(100);
  });

  it('la bitácora queda acotada a ~500 entradas', async () => {
    const rig = await onboarded();
    for (let i = 0; i < 700; i++) rig.engine.rateBlock('reales/fracciones', 'visual', i % 2 === 0);
    expect(rig.engine.getLog().length).toBeLessThanOrEqual(500);
    expect(rig.engine.getLog().length).toBeGreaterThan(400);
  });
});

void ManualClock;

describe('migración desde la app 1.0', () => {
  it('un estado de la versión 1 se abre, conserva el avance y completa los campos nuevos', () => {
    const v1 = {
      v: 1,
      seq: 12,
      installedAt: 1,
      pledgeAt: 5,
      goal: ['precalculo'],
      placement: { status: 'done', asked: [1, 2], results: ['correct', 'wrong'], cur: null, voids: 0, suspendedUntil: null },
      topics: { 'reales/clasificacion': { s: 'mastered', p: 0.9, streak: 0, attempts: 4, correct: 4, learnedAt: 9, due: 99, stage: 2, stability: 7 } },
      review: { active: null },
      stats: { days: { '20000': { minutes: 3, exercises: 5, correct: 4 } }, totalExercises: 5, totalCorrect: 4, totalMs: 1000 },
      notes: { 'reales/clasificacion': 'mi apunte' },
      settings: { tema: 'oscuro' },
      learnedOrder: ['reales/clasificacion'],
    };
    const s = normalizeState(v1, 100);
    expect(s.v).toBe(SCHEMA_VERSION);
    expect(s.topics['reales/clasificacion'].s).toBe('mastered');
    expect(s.topics['reales/clasificacion'].variants).toEqual({});
    expect(s.notes['reales/clasificacion']).toBe('mi apunte');
    expect(s.settings.tema).toBe('oscuro');
    expect(s.mistakes).toEqual([]);
    expect(s.review).toEqual({ active: null, day: 0, count: 0 });
    expect(s.stats.units).toEqual({});
    expect(s.stats.days['20000'].exercises).toBe(5);
    expect(s.goal).toEqual(['precalculo']);
  });

  it('el motor abre un estado guardado por la 1.0 (firmado) y sigue funcionando', async () => {
    const rig = await onboarded();
    await learnTopo(rig, 3);
    const learned = rig.engine.getSnapshot().formulary.length;
    // Reescribe lo guardado como si fuera de la 1.0: quita los campos nuevos y vuelve a firmar con la misma clave.
    const salt = (await rig.storage.get(KEY_SALT))!;
    const key = deriveKey(salt);
    const slots = KEY_SLOT.map((k) => ({ k, env: JSON.parse(rig.storage.data.get(k) ?? 'null') }));
    for (const { k, env } of slots) {
      if (!env) continue;
      const st = JSON.parse(env.d);
      st.v = 1;
      delete st.mistakes;
      st.review = { active: null };
      delete st.stats.units;
      for (const t of Object.values(st.topics) as Record<string, unknown>[]) delete t.variants;
      const d = JSON.stringify(st);
      rig.storage.data.set(k, JSON.stringify({ g: env.g, s: sign(key, d), d }));
    }
    const e2 = await rig.reopen();
    expect(e2.getSnapshot().formulary.length).toBe(learned);
    const next = e2.getSnapshot().next!;
    const s = await e2.startTopic(next);
    expect(s.getView().problem).toBeTruthy();
  });
});
