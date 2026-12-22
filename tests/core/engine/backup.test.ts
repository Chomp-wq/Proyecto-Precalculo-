import { afterEach, describe, expect, it, vi } from 'vitest';
import { backupPayload, decodeBackup, packBackup } from '@/core/engine/backup';
import { SCHEMA_VERSION, initialState } from '@/core/engine/state';
import { learnTopo, makeRig, onboarded, styleResult, type Rig } from './helpers';

afterEach(() => vi.unstubAllGlobals());

async function usedRig(): Promise<Rig> {
  const rig = await onboarded();
  await learnTopo(rig, 8);
  rig.engine.setNote('reales/clasificacion', 'mi apunte importante');
  rig.engine.setSetting('tema', 'oscuro');
  rig.engine.setDailyGoal({ kind: 'exercises', n: 20 });
  return rig;
}

describe('respaldo del avance', () => {
  it('exporta e importa en otro dispositivo: avance, apuntes y ajustes', async () => {
    const a = await usedRig();
    const code = await a.engine.exportBackup();
    expect(code.startsWith('DOMINIO1.z.')).toBe(true);
    expect(code).not.toMatch(/\s/);

    const b = await makeRig({ seed: 99 });
    b.engine.acceptPledge();
    const pv = await b.engine.previewBackup(code);
    expect(pv.ok).toBe(true);
    if (pv.ok) {
      expect(pv.backup.learned).toBe(8);
      expect(pv.current.learned).toBe(0);
      expect(pv.backup.notes).toBe(1);
    }
    expect(await b.engine.importBackup(code)).toEqual({ ok: true });
    const sa = a.engine.getSnapshot();
    const sb = b.engine.getSnapshot();
    expect(sb.formulary).toEqual(sa.formulary);
    expect(sb.goal).toEqual(sa.goal);
    expect(sb.profile.primary).toBe(sa.profile.primary);
    expect(sb.daily.goal).toEqual({ kind: 'exercises', n: 20 });
    expect(b.engine.getNote('reales/clasificacion')).toBe('mi apunte importante');
    expect(b.engine.getSetting('tema')).toBe('oscuro');
    expect(sb.needsPledge).toBe(false);
    // Sobrevive a reabrir la app.
    const e2 = await b.reopen();
    expect(e2.getSnapshot().formulary).toEqual(sa.formulary);
    // Y se puede seguir estudiando.
    expect(await e2.startTopic(e2.getSnapshot().next!)).toBeTruthy();
  });

  it('sin CompressionStream usa el modo plano y se lee igual', async () => {
    const a = await usedRig();
    vi.stubGlobal('CompressionStream', undefined);
    const code = await a.engine.exportBackup();
    expect(code.startsWith('DOMINIO1.p.')).toBe(true);
    const b = await makeRig();
    expect(await b.engine.importBackup(code)).toEqual({ ok: true });
    expect(b.engine.getSnapshot().formulary).toEqual(a.engine.getSnapshot().formulary);
  });

  it('es compacto: 100 temas aprendidos caben en pocos miles de caracteres', async () => {
    const rig = await makeRig();
    rig.engine.acceptPledge();
    rig.engine.setStyleResult(styleResult('reading'));
    rig.engine.setGoal(['precalculo']);
    const { runQuiz } = await import('./helpers');
    await runQuiz(await rig.engine.startPlacement(), () => true);
    const code = await rig.engine.exportBackup();
    expect(rig.engine.getSnapshot().formulary.length).toBeGreaterThan(100);
    expect(code.length).toBeLessThan(25_000);
  });

  it('un código alterado se rechaza con un mensaje claro', async () => {
    const a = await usedRig();
    const code = await a.engine.exportBackup();
    const b = await makeRig();
    const parts = code.split('.');
    // 1) un carácter cambiado en la carga
    const i = Math.floor(parts[2].length / 2);
    const flipped = parts[2].slice(0, i) + (parts[2][i] === 'A' ? 'B' : 'A') + parts[2].slice(i + 1);
    const tampered = [parts[0], parts[1], flipped, parts[3]].join('.');
    // 2) firma cambiada
    const badSig = [parts[0], parts[1], parts[2], '0'.repeat(32)].join('.');
    // 3) recortado
    const cut = code.slice(0, code.length - 10);
    for (const bad of [tampered, badSig, cut]) {
      const pv = await b.engine.previewBackup(bad);
      expect(pv.ok).toBe(false);
      expect(pv.ok ? '' : pv.message).toMatch(/modificado|incompleto|no parece|dañado/);
      expect(await b.engine.importBackup(bad)).toMatchObject({ ok: false });
    }
    expect(b.engine.getSnapshot().formulary).toEqual([]);
  });

  it('rechaza basura, vacío y códigos de una versión más nueva', async () => {
    for (const bad of ['', 'hola', 'DOMINIO1', 'DOMINIO1.z.abc.def', 'DOMINIO1.x.AAAA.' + '0'.repeat(32)]) {
      const r = await decodeBackup(bad);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.message.length).toBeGreaterThan(20);
    }
    const future = await packBackup({ ...backupPayload(initialState(1), 1), v: SCHEMA_VERSION + 1 });
    const r = await decodeBackup(future);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.reason).toBe('version');
      expect(r.message).toMatch(/Actualiza/);
    }
    // Una carga válida firmada pero con contenido absurdo se rechaza como dañada.
    const junk = await packBackup({ v: 1, t: 1, s: 5 as never });
    expect((await decodeBackup(junk)).ok).toBe(false);
  });

  it('tolera espacios y saltos de línea al pegar', async () => {
    const a = await usedRig();
    const code = await a.engine.exportBackup();
    const pasted = '  ' + code.replace(/(.{60})/g, '$1\n') + ' \n';
    const r = await decodeBackup(pasted);
    expect(r.ok).toBe(true);
  });
});
