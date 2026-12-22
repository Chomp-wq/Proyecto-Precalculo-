/**
 * Respaldo del avance como código de texto (copiar y pegar), sin plugins nativos.
 *
 * Formato: `DOMINIO1.<modo>.<carga>.<firma>` con carga en base64url y firma HMAC-SHA-256 (truncada a 32 hex)
 * sobre `<modo>.<carga>`. Modo `z` = JSON comprimido con CompressionStream (si el dispositivo lo tiene), `p` = JSON plano.
 * La firma impide editar el código a mano; no es un secreto fuerte (la clave viaja en la app): al importar se vuelven
 * a validar todos los campos. Se guarda solo lo que difiere de los valores por omisión, para que el código sea corto.
 */
import { hmacHex, safeEqual, utf8 } from './hmac';
import { emptyTopic, normalizeState, SCHEMA_VERSION, type EngineState, type TopicRecord } from './state';

export const BACKUP_PREFIX = 'DOMINIO1';
const BACKUP_KEY = utf8('dominio/respaldo/v1/3d9b7e52-41c8-4a0f-8e6d-b27f10c5a9d4');

export type BackupFailure = 'format' | 'signature' | 'version' | 'corrupt' | 'unsupported';

export interface BackupSummary {
  /** Cuándo se hizo el respaldo (ms). */
  exportedAt: number;
  learned: number;
  topicsTouched: number;
  goal: string[];
  daysStudied: number;
  totalExercises: number;
  notes: number;
}

export type BackupDecode =
  | { ok: true; state: EngineState; summary: BackupSummary; ev: number | null }
  | { ok: false; reason: BackupFailure; message: string };

const MESSAGES: Record<BackupFailure, string> = {
  format: 'Ese texto no parece un código de respaldo de Dominio. Cópialo completo, desde «DOMINIO1» hasta el final.',
  signature: 'El código fue modificado o quedó incompleto, así que no se puede usar. Genera uno nuevo en el dispositivo original.',
  version: 'Este respaldo es de una versión más nueva de Dominio. Actualiza la app e inténtalo de nuevo.',
  corrupt: 'El código está dañado y no se pudo leer. Genera uno nuevo en el dispositivo original.',
  unsupported: 'Tu dispositivo no puede leer códigos comprimidos. Genera el respaldo desde un dispositivo más reciente o actualiza el sistema.',
};

const fail = (reason: BackupFailure): BackupDecode => ({ ok: false, reason, message: MESSAGES[reason] });

/* ------------------------------ base64url ----------------------------- */

function toB64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64Url(s: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]*$/.test(s)) return null;
  try {
    const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4));
    return Uint8Array.from(bin, (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

/* ----------------------------- compresión ----------------------------- */

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(stream as ReadableWritablePair<Uint8Array, Uint8Array>));
  return new Uint8Array(await out.arrayBuffer());
}

export const canCompress = (): boolean => typeof CompressionStream !== 'undefined' && typeof Response !== 'undefined' && typeof Blob !== 'undefined';
const canDecompress = (): boolean => typeof DecompressionStream !== 'undefined' && typeof Response !== 'undefined' && typeof Blob !== 'undefined';

/* ------------------------------- carga útil --------------------------- */

export interface Payload {
  v: number;
  t: number;
  /** Resultados que llevaba contados el dispositivo (`EngineState.ledger.n`); los respaldos 2.1 no lo traen. */
  e?: number;
  s: Record<string, unknown>;
}

/** Deja en cada tema solo los campos que difieren de los valores por omisión. */
function slimTopic(r: TopicRecord): Partial<TopicRecord> {
  const base = emptyTopic() as unknown as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(r)) if (JSON.stringify(v) !== JSON.stringify(base[k])) out[k] = v;
  return out as Partial<TopicRecord>;
}

/** Lo que viaja en el respaldo: avance, perfil, apuntes y ajustes. No viajan el registro, el reloj ni las sesiones a medias. */
export function backupPayload(state: EngineState, now: number): Payload {
  const topics: Record<string, unknown> = {};
  for (const [id, r] of Object.entries(state.topics)) {
    if (r.s !== 'none' || r.attempts > 0 || r.sessions > 0) topics[id] = slimTopic(r);
  }
  const p = { ...state.placement, cur: null, suspendedUntil: null, voids: 0, status: state.placement.status === 'suspended' ? 'active' : state.placement.status };
  return {
    v: SCHEMA_VERSION,
    t: now,
    e: state.ledger.n,
    s: {
      pledgeAt: state.pledgeAt,
      installedAt: state.installedAt,
      goal: state.goal,
      placement: p,
      topics,
      profile: state.profile,
      adapt: state.adapt,
      integrity: state.integrity,
      check: { learnedSince: state.check.learnedSince, sinceAt: state.check.sinceAt, lastAt: state.check.lastAt, forced: state.check.forced },
      review: { day: state.review.day, count: state.review.count },
      mistakes: state.mistakes,
      stats: state.stats,
      notes: state.notes,
      settings: state.settings,
      lastTopic: state.lastTopic,
      learnedOrder: state.learnedOrder,
      exam: state.exam,
      mock: { history: state.mock.history },
    },
  };
}

function summarize(state: EngineState, exportedAt: number): BackupSummary {
  const topics = Object.values(state.topics);
  return {
    exportedAt,
    learned: topics.filter((r) => r.s === 'learned' || r.s === 'mastered').length,
    topicsTouched: topics.length,
    goal: state.goal ? [...state.goal] : [],
    daysStudied: Object.values(state.stats.days).filter((d) => d.exercises > 0).length,
    totalExercises: state.stats.totalExercises,
    notes: Object.keys(state.notes).length,
  };
}

/** Resumen del estado actual del dispositivo (para comparar antes de importar). */
export function summarizeState(state: EngineState): BackupSummary {
  return summarize(state, 0);
}

const sign = (body: string) => hmacHex(BACKUP_KEY, body).slice(0, 32);

/** Genera el código de respaldo. */
export async function encodeBackup(state: EngineState, now: number): Promise<string> {
  return packBackup(backupPayload(state, now));
}

/** Serializa, comprime (si se puede) y firma una carga. */
export async function packBackup(payload: Payload): Promise<string> {
  const json = utf8(JSON.stringify(payload));
  let mode = 'p';
  let bytes = json;
  if (canCompress()) {
    try {
      bytes = await pipe(json, new CompressionStream('deflate-raw'));
      mode = 'z';
    } catch {
      mode = 'p';
      bytes = json;
    }
  }
  const body = `${mode}.${toB64Url(bytes)}`;
  return `${BACKUP_PREFIX}.${body}.${sign(body)}`;
}

/** Lee y valida un código. Nunca lanza: devuelve el motivo del rechazo con un mensaje claro. */
export async function decodeBackup(code: string, now = 0): Promise<BackupDecode> {
  const clean = String(code ?? '').replace(/\s+/g, '');
  const parts = clean.split('.');
  if (parts.length !== 4 || parts[0] !== BACKUP_PREFIX || !/^[zp]$/.test(parts[1]) || !/^[0-9a-f]{32}$/.test(parts[3])) return fail('format');
  const body = `${parts[1]}.${parts[2]}`;
  if (!safeEqual(sign(body), parts[3])) return fail('signature');
  let bytes = fromB64Url(parts[2]);
  if (!bytes) return fail('corrupt');
  if (parts[1] === 'z') {
    if (!canDecompress()) return fail('unsupported');
    let stream: DecompressionStream;
    try {
      // 'deflate-raw' llegó después que DecompressionStream (Chrome 103).
      stream = new DecompressionStream('deflate-raw');
    } catch {
      return fail('unsupported');
    }
    try {
      bytes = await pipe(bytes, stream);
    } catch {
      return fail('corrupt');
    }
  }
  let payload: Payload;
  try {
    payload = JSON.parse(new TextDecoder().decode(bytes)) as Payload;
  } catch {
    return fail('corrupt');
  }
  if (!payload || typeof payload.v !== 'number' || typeof payload.t !== 'number' || !payload.s || typeof payload.s !== 'object') return fail('corrupt');
  if (payload.v > SCHEMA_VERSION) return fail('version');
  const state = normalizeState({ ...payload.s, v: payload.v }, now || payload.t);
  // Un respaldo no trae sesiones a medias ni reloj propio.
  state.review.active = null;
  state.check.active = null;
  state.mock.active = null;
  state.practice = null;
  state.lastBackupAt = null;
  return { ok: true, state, summary: summarize(state, payload.t), ev: typeof payload.e === 'number' ? payload.e : null };
}
