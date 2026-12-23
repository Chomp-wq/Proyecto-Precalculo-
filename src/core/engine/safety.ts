/**
 * Seguridad del avance: estado del guardado, respaldo y reloj (`EngineSnapshot.safety`), copia para deshacer,
 * reglas al restaurar y corrección de una fecha adelantada. Reglas en docs/PLAN_2_2.md (secciones 1 y 2).
 */
import { backupPayload, decodeBackup, packBackup, type BackupDecode } from './backup';
import type { EngineCore } from './core';
import { TRUST_DELTA } from './integrity';
import { pruneMistakes } from './mistakes';
import { DAY_MS } from './srs';
import type { EngineState, MockState, PlacementPersist, PracticePersist, QuizState } from './state';
import type { SafetyView } from './types';

export const UNDO_KEY = 'dominio.undo';
const UNDO_DAYS = 7;
const BACKUP_EVERY_DAYS = 30;
const BACKUP_MIN_LEARNED = 5;

type Result = { ok: true } | { ok: false; message: string };

/** Lo que estaba a medias (un respaldo no lo lleva, pero deshacer sí lo devuelve). */
interface OpenSessions {
  placement: PlacementPersist;
  check: QuizState | null;
  review: QuizState | null;
  mock: MockState | null;
  practice: PracticePersist | null;
}

export interface UndoRecord {
  kind: 'import' | 'reset';
  at: number;
  learned: number;
  /** El avance anterior, con el mismo formato de un respaldo. */
  code: string;
  sessions: OpenSessions;
  /** Copia de un reinicio con más temas, que esta no debe pisar: vuelve a ofrecerse al deshacer esta. */
  older?: UndoRecord;
  /** Se restauró un respaldo después de reiniciar: deshacer el reinicio ya no borra resultados posteriores. */
  restoredSince?: boolean;
}

export function parseUndo(raw: string | null): UndoRecord | null {
  if (!raw) return null;
  try {
    const u = JSON.parse(raw) as UndoRecord;
    return (u.kind === 'import' || u.kind === 'reset') && typeof u.at === 'number' && typeof u.code === 'string' && u.sessions ? u : null;
  } catch {
    return null;
  }
}

const known = (s: EngineState) => Object.values(s.topics).filter((r) => r.s === 'learned' || r.s === 'mastered');

const alive = (core: EngineCore, u: UndoRecord | null | undefined): u is UndoRecord => !!u && core.time() - u.at < UNDO_DAYS * DAY_MS;

const undoAlive = (core: EngineCore): UndoRecord | null => (alive(core, core.undo) ? core.undo : null);

export function safetyView(core: EngineCore): SafetyView {
  const st = core.state;
  const t = core.time();
  // Solo cuenta lo aprendido practicando: la evaluación inicial se puede repetir.
  const own = known(st).filter((r) => r.sessions > 0);
  const since = st.lastBackupAt ?? Math.min(...own.map((r) => r.learnedAt ?? t));
  const undo = undoAlive(core);
  return {
    storageFailing: core.storageFailing,
    clockAheadDays: Math.max(0, Math.floor(core.aheadMs() / DAY_MS)),
    lastBackupAt: st.lastBackupAt,
    backupDue: own.length >= BACKUP_MIN_LEARNED && t - since >= BACKUP_EVERY_DAYS * DAY_MS,
    undo: undo ? { kind: undo.kind, at: undo.at, learned: undo.learned } : null,
  };
}

/* --------------------------------- deshacer ------------------------------- */

const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

/**
 * Guarda la copia previa a restaurar o reiniciar. Lo que se copia se toma al momento de llamar; la promesa dice si quedó
 * escrita. Sin avance que perder no se toca la copia que hubiera, y la de un reinicio con más temas queda en `older`.
 */
export function saveUndo(core: EngineCore, kind: UndoRecord['kind']): Promise<boolean> {
  const st = core.state;
  if (!Object.keys(st.topics).length && !st.stats.totalExercises && !Object.keys(st.notes).length) return Promise.resolve(true);
  const at = core.time();
  const payload = clone(backupPayload(st, at));
  const record: UndoRecord = {
    kind,
    at,
    learned: known(st).length,
    code: '',
    sessions: clone({ placement: st.placement, check: st.check.active, review: st.review.active, mock: st.mock.active, practice: st.practice }),
  };
  const previous = core.undo;
  const kept = [previous?.kind === 'reset' ? previous : undefined, previous?.older]
    .filter((u): u is UndoRecord => alive(core, u) && u.learned > record.learned)
    .sort((a, b) => b.learned - a.learned)[0];
  if (kept) record.older = { ...kept, older: undefined };
  core.undo = record;
  const done = packBackup(payload)
    .then((code) => {
      record.code = code;
      return core.deps.storage.set(UNDO_KEY, JSON.stringify(record));
    })
    .then(
      () => true,
      () => {
        // Al restaurar no se sigue sin copia; al reiniciar (ya ocurrió) al menos queda en memoria.
        if (kind === 'import') core.undo = previous;
        return false;
      },
    );
  core.undoWrite = done;
  return done;
}

/** La fecha de la copia cambió con la corrección del reloj: se vuelve a escribir. */
function rewriteUndo(core: EngineCore): void {
  const u = core.undo;
  // Si no se puede borrar, caduca sola.
  core.undoWrite = core.undoWrite
    .then(() => (u ? core.deps.storage.set(UNDO_KEY, JSON.stringify(u)) : core.deps.storage.remove(UNDO_KEY)))
    .catch(() => undefined);
}

/* -------------------------------- restaurar ------------------------------- */

type Decoded = Extract<BackupDecode, { ok: true }>;

/** Resultados posteriores a la copia (mismo dispositivo): no se borran al restaurarla. */
function keepLaterResults(core: EngineCore, next: EngineState, from: Decoded): boolean {
  const cur = core.state;
  const t = from.summary.exportedAt;
  const ev = from.ev ?? 0;
  const failed = new Set(Object.entries(cur.ledger.failed).filter(([, n]) => n > ev).map(([id]) => id));
  // Lo mandado a reaprender cuenta aunque un reinicio haya borrado su registro.
  const sent = (id: string) => cur.ledger.review[id] && (next.topics[id]?.s === 'learned' || next.topics[id]?.s === 'mastered');
  for (const id of Object.keys(cur.ledger.review)) if (sent(id)) failed.add(id);
  // Además, por fechas: cubre los respaldos 2.1 (sin cuenta) y los simulacros.
  for (const m of cur.mistakes) if (m.at > t) failed.add(m.topic);
  const later = cur.ledger.n > ev || failed.size > 0 || (cur.check.lastAt ?? 0) > t || (cur.mock.history[0]?.at ?? 0) > t;
  if (!later) return false;
  const mine = new Set(cur.mistakes.map((m) => `${m.topic}|${m.variant}`));
  next.mistakes = pruneMistakes([...clone(cur.mistakes), ...next.mistakes.filter((m) => !mine.has(`${m.topic}|${m.variant}`))], core.time());
  for (const id of failed) {
    const now = cur.topics[id];
    // Lo que se mandó a reaprender sigue así; el resto queda por confirmar.
    if (now?.s === 'review') next.topics[id] = clone(now);
    else if (sent(id)) {
      const r = next.topics[id];
      next.topics[id] = { ...r, s: 'review', streak: 0, consecLapses: 0, p: Math.min(r.p, 0.4), due: null };
    } else if (next.topics[id]) next.topics[id].suspect = true;
  }
  next.check.forced = true;
  next.check.lastAt = Math.max(next.check.lastAt ?? 0, cur.check.lastAt ?? 0) || null;
  return true;
}

const placementRank = (p: PlacementPersist) => (p.status === 'done' || p.status === 'skipped' ? 2 : p.status === 'none' ? 0 : 1);

/** La evaluación inicial no se repite ni se libra de su pausa restaurando una copia anterior. */
function placementAhead(cur: PlacementPersist, next: PlacementPersist): boolean {
  if (cur.status === 'suspended') return true;
  const d = placementRank(cur) - placementRank(next);
  return d > 0 || (d === 0 && cur.asked.length > next.asked.length);
}

/** Pone el avance de `from`. `undo`: la copia que se está deshaciendo. */
function restore(core: EngineCore, from: Decoded, undo?: UndoRecord): void {
  const cur = core.state;
  const next = from.state;
  if (undo) {
    const s = clone(undo.sessions);
    next.placement = s.placement;
    next.check.active = s.check;
    next.review.active = s.review;
    next.mock.active = s.mock;
    next.practice = s.practice;
  }
  // Una copia hecha con la fecha adelantada se trae a la fecha actual (no regala días de repaso).
  const now = core.time();
  const ahead = from.summary.exportedAt - now;
  if (ahead > DAY_MS) shiftDates(next, -ahead, core.dayKey(now) - core.dayKey(from.summary.exportedAt));
  // Deshacer un reinicio devuelve todo tal cual (salvo que después se haya restaurado un respaldo); lo demás, en el mismo
  // dispositivo, no borra resultados.
  if (next.installedAt === cur.installedAt && (undo?.kind !== 'reset' || undo.restoredSince)) {
    const later = keepLaterResults(core, next, from);
    if ((!undo || later) && placementAhead(cur.placement, next.placement)) next.placement = cur.placement;
    // Lo que está a medias sigue a medias. Son copias: las sesiones abiertas de antes ya no lo alcanzan.
    next.check.active = clone(cur.check.active) ?? next.check.active;
    next.review.active = clone(cur.review.active) ?? next.review.active;
    next.mock.active = clone(cur.mock.active) ?? next.mock.active;
  }
  if (next.check.active) next.check.active.reseed = true;
  if (next.review.active) next.review.active.reseed = true;
  if (next.placement.cur) next.placement.reseed = true;
  core.replaceProgress(next);
  core.refreshAvailability();
}

export async function importBackup(core: EngineCore, code: string): Promise<Result> {
  const r = await decodeBackup(code, core.deps.now());
  if (!r.ok) return { ok: false, message: r.message };
  await core.undoWrite;
  if (!(await saveUndo(core, 'import'))) {
    return { ok: false, message: 'No pudimos guardar una copia de lo que tienes, así que no se restauró nada. Libera espacio e inténtalo otra vez.' };
  }
  for (const u of [core.undo, core.undo?.older]) if (u?.kind === 'reset') u.restoredSince = true;
  rewriteUndo(core);
  restore(core, r);
  await core.flush();
  return { ok: true };
}

export async function undoReplace(core: EngineCore): Promise<Result> {
  await core.undoWrite;
  const undo = undoAlive(core);
  if (!undo) return { ok: false, message: 'No hay nada que deshacer.' };
  const r = await decodeBackup(undo.code, core.deps.now());
  if (!r.ok) return { ok: false, message: r.message };
  core.undo = undo.older ?? null;
  restore(core, r, undo);
  rewriteUndo(core);
  await core.flush();
  return { ok: true };
}

/* ---------------------------------- reloj --------------------------------- */

/** Recorre todas las fechas guardadas (menos el día del examen). */
export function shiftDates(s: EngineState, ms: number, days: number): void {
  const at = <T extends number | null | undefined>(x: T): T => (typeof x === 'number' ? ((x + ms) as T) : x);
  for (const r of Object.values(s.topics)) {
    r.learnedAt = at(r.learnedAt);
    r.lastPracticed = at(r.lastPracticed);
    r.lastReview = at(r.lastReview);
    r.due = at(r.due);
    r.stuckAt = at(r.stuckAt);
  }
  s.pledgeAt = at(s.pledgeAt);
  s.check.sinceAt = at(s.check.sinceAt);
  s.check.lastAt = at(s.check.lastAt);
  for (const q of [s.check.active, s.review.active]) {
    if (!q) continue;
    q.startedAt = at(q.startedAt);
    q.suspendedUntil = at(q.suspendedUntil);
  }
  s.placement.suspendedUntil = at(s.placement.suspendedUntil);
  if (s.review.day) s.review.day += days;
  for (const m of s.mistakes) m.at = at(m.at);
  const moved: EngineState['stats']['days'] = {};
  for (const [k, d] of Object.entries(s.stats.days)) {
    const to = String(Number(k) + days);
    const m = moved[to];
    moved[to] = m
      ? { minutes: m.minutes + d.minutes, exercises: m.exercises + d.exercises, correct: m.correct + d.correct, learned: (m.learned ?? 0) + (d.learned ?? 0) }
      : d;
  }
  s.stats.days = moved;
  if (s.exam) s.exam.createdAt = at(s.exam.createdAt);
  for (const m of s.mock.history) m.at = at(m.at);
  if (s.mock.active) {
    s.mock.active.startedAt = at(s.mock.active.startedAt);
    s.mock.active.endsAt = at(s.mock.active.endsAt);
  }
  if (s.practice) s.practice.at = at(s.practice.at);
  s.lastBackupAt = at(s.lastBackupAt);
  for (const n of s.adapt.notices) n.at = at(n.at);
  for (const k of Object.keys(s.adapt.lastNotice) as (keyof typeof s.adapt.lastNotice)[]) s.adapt.lastNotice[k] = at(s.adapt.lastNotice[k]);
  s.adapt.goalHintAt = at(s.adapt.goalHintAt);
}

/** Vuelve a tomar la fecha del teléfono. Devuelve cuánto se movió la hora de la app (ms, negativo = hacia atrás). */
async function syncClock(core: EngineCore, apply: (moved: number, before: number, after: number) => void): Promise<void> {
  const before = core.time();
  core.fixingClock = true;
  try {
    await core.deps.resync?.();
    const after = core.deps.now();
    core.state.clock = { lastNow: after, anomalyLogged: false };
    core.clockFixes += 1;
    core.clockAnomaly = false;
    apply(after - before, before, after);
  } finally {
    core.fixingClock = false;
  }
}

/** La app iba adelantada: se recorre todo por la misma diferencia, así que no se gana nada. */
export async function fixClock(core: EngineCore): Promise<void> {
  if (core.fixingClock || core.aheadMs() < DAY_MS) return;
  await syncClock(core, (moved, before, after) => {
    const days = core.dayKey(after) - core.dayKey(before);
    shiftDates(core.state, moved, days);
    for (const u of [core.undo, core.undo?.older]) if (u) u.at += moved;
    rewriteUndo(core);
    core.addTrust(TRUST_DELTA.clockFix, 'clock-fix');
    core.log('clock-fix', undefined, { days: -days });
    if (known(core.state).length >= BACKUP_MIN_LEARNED) core.state.check.forced = true;
  });
  core.commit();
}

/** Reiniciar también corrige el reloj (no queda avance que recorrer). */
export async function resetClock(core: EngineCore): Promise<void> {
  if (core.aheadMs() < 60_000) return;
  await syncClock(core, (_moved, _before, after) => {
    for (const u of [core.undo, core.undo?.older]) if (u) u.at = Math.min(u.at, after);
    rewriteUndo(core);
    if (core.state.lastBackupAt !== null) core.state.lastBackupAt = Math.min(core.state.lastBackupAt, after);
  });
  core.commit();
}

/* ------------------------------ salir de la app ---------------------------- */

/** La app se ocultó: lo pendiente en la evaluación, la comprobación o el repaso saldrá con otros números. */
export function markAppHidden(core: EngineCore): void {
  const st = core.state;
  if (!st.placement.cur && !st.check.active && !st.review.active) return;
  if (st.placement.cur) st.placement.reseed = true;
  if (st.check.active) st.check.active.reseed = true;
  if (st.review.active) st.review.active.reseed = true;
  core.commit();
}
