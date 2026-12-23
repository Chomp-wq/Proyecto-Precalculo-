/**
 * Almacenamiento firmado con dos generaciones.
 *
 * Cada guardado escribe un sobre `{ g, s, d }` (generación, firma HMAC-SHA-256 y estado
 * serializado) alternando entre dos ranuras. La clave se deriva de una constante de la
 * aplicación y de una sal por instalación guardada aparte.
 */
import { hmacHex, safeEqual, utf8, hmacSha256 } from './hmac';
import type { StorageAdapter } from './types';

export const KEY_SALT = 'dominio.salt';
export const KEY_SLOT = ['dominio.state.0', 'dominio.state.1'] as const;
/** Copia de los textos que no se pudieron leer, por si se pueden rescatar (solo la última vez). */
export const KEY_BAD = ['dominio.state.bad.0', 'dominio.state.bad.1'] as const;
/** Constante de la aplicación; junto con la sal produce la clave de firma. */
const APP_CONSTANT = 'dominio/estado/v1/7c1e5b0a-9f43-4d28-b6a1-0d2e8f5a3c97';

const RETRY_MS = [1000, 5000, 30_000];

export interface Envelope {
  g: number;
  s: string;
  d: string;
}

export type LoadStatus =
  /** Había algo escrito y nada se puede usar: no se escribe encima sin que la persona lo decida. */
  | 'damaged'
  /** Las ranuras no existen. */
  | 'fresh'
  /** La generación más reciente es válida. */
  | 'ok'
  /** La más reciente estaba alterada: se restauró la anterior válida. */
  | 'restored'
  /** Ninguna firma cuadra: se conserva el progreso pero sin garantías. */
  | 'unsigned';

export interface LoadResult {
  status: LoadStatus;
  data: unknown;
  /** Mayor generación vista (válida o no). */
  gen: number;
}

/** El sobre y el estado que trae, o null si no se puede usar. */
function usable(raw: string | null): { e: Envelope; data: object } | null {
  const e = parseEnvelope(raw);
  if (!e) return null;
  try {
    const data: unknown = JSON.parse(e.d);
    return data && typeof data === 'object' && !Array.isArray(data) && Object.keys(data).length > 0 ? { e, data } : null;
  } catch {
    return null;
  }
}

/** Hay algo escrito en alguna ranura y ninguna trae un estado que se pueda usar. */
export async function isDamaged(storage: StorageAdapter): Promise<boolean> {
  const raws = await Promise.all(KEY_SLOT.map((k) => storage.get(k)));
  return raws.some((r) => r !== null) && !raws.some(usable);
}

/** Aparta los textos de las ranuras antes de escribir encima. Lanza si no se pueden guardar. */
export async function keepDamaged(storage: StorageAdapter): Promise<void> {
  const raws = await Promise.all(KEY_SLOT.map((k) => storage.get(k)));
  for (let i = 0; i < KEY_BAD.length; i++) {
    const raw = raws[i];
    if (raw === null) await storage.remove(KEY_BAD[i]);
    else await storage.set(KEY_BAD[i], raw);
  }
}

export function deriveKey(salt: string): Uint8Array {
  return hmacSha256(utf8(APP_CONSTANT), utf8(salt));
}

export function sign(key: Uint8Array, data: string): string {
  return hmacHex(key, data);
}

function parseEnvelope(raw: string | null): Envelope | null {
  if (!raw) return null;
  try {
    const e = JSON.parse(raw) as Envelope;
    if (typeof e?.g === 'number' && typeof e.s === 'string' && typeof e.d === 'string') return e;
  } catch {
    /* sobre ilegible */
  }
  return null;
}

export class SignedStore {
  private key: Uint8Array;
  private writing = false;
  private dirty = false;
  private waiters: (() => void)[] = [];
  private pending: (() => { gen: number; data: string }) | null = null;
  /** Se invoca al empezar a fallar la escritura (el estado en memoria sigue siendo válido). */
  onError: ((e: unknown) => void) | null = null;
  /** Se invoca con la primera escritura correcta después de un fallo. */
  onRecover: (() => void) | null = null;
  /** La última escritura falló. */
  failing = false;
  private retries = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private storage: StorageAdapter,
    private salt: string,
  ) {
    this.key = deriveKey(salt);
  }

  /** Lee la sal (o crea una con `makeSalt` si no existe). */
  static async loadSalt(storage: StorageAdapter, makeSalt: () => string): Promise<{ salt: string; created: boolean }> {
    const existing = await storage.get(KEY_SALT);
    if (existing) return { salt: existing, created: false };
    // Antes de escribir nada, que las ranuras también se puedan leer: un fallo de lectura no debe crear una sal nueva.
    await Promise.all(KEY_SLOT.map((k) => storage.get(k)));
    const salt = makeSalt();
    await storage.set(KEY_SALT, salt);
    return { salt, created: true };
  }

  async load(): Promise<LoadResult> {
    const raws = await Promise.all(KEY_SLOT.map((k) => this.storage.get(k)));
    const envs = raws.map(parseEnvelope).filter((e): e is Envelope => e !== null);
    const gen = envs.reduce((m, e) => Math.max(m, e.g), 0);
    const found = raws.map(usable).filter((x) => x !== null);
    if (!found.length) return { status: raws.some((r) => r !== null) ? 'damaged' : 'fresh', data: null, gen };
    found.sort((a, b) => b.e.g - a.e.g);
    const valid = found.find((x) => safeEqual(sign(this.key, x.e.d), x.e.s));
    if (valid) return { status: valid.e.g === gen ? 'ok' : 'restored', data: valid.data, gen };
    return { status: 'unsigned', data: found[0].data, gen };
  }

  /**
   * Programa un guardado. Las escrituras se serializan (cola) y se fusionan: si llegan
   * varios cambios mientras se escribe, solo se escribe una vez más con el último estado.
   */
  save(snapshot: () => { gen: number; data: string }): void {
    this.pending = snapshot;
    this.dirty = true;
    if (!this.writing) void this.run();
  }

  private async run(): Promise<void> {
    this.writing = true;
    try {
      while (this.dirty && this.pending) {
        this.dirty = false;
        const { gen, data } = this.pending();
        const env: Envelope = { g: gen, s: sign(this.key, data), d: data };
        try {
          await this.storage.set(KEY_SLOT[gen % 2], JSON.stringify(env));
          this.retries = 0;
          if (this.timer !== null) clearTimeout(this.timer);
          this.timer = null;
          if (this.failing) {
            this.failing = false;
            this.onRecover?.();
          }
        } catch (e) {
          const first = !this.failing;
          this.failing = true;
          if (first) this.onError?.(e);
        }
      }
    } finally {
      this.writing = false;
      // Reintentos a 1 s, 5 s y 30 s; además, cada cambio nuevo vuelve a intentar.
      if (this.failing && this.timer === null && this.retries < RETRY_MS.length) {
        this.timer = setTimeout(() => {
          this.timer = null;
          this.dirty = true;
          if (!this.writing) void this.run();
        }, RETRY_MS[this.retries++]);
      }
      const w = this.waiters;
      this.waiters = [];
      w.forEach((f) => f());
    }
  }

  /** Espera a que no queden escrituras pendientes. */
  flush(): Promise<void> {
    if (!this.writing && !this.dirty) return Promise.resolve();
    return new Promise((res) => this.waiters.push(res));
  }

  async wipe(): Promise<void> {
    await this.flush();
    await Promise.all(KEY_SLOT.map((k) => this.storage.remove(k)));
  }
}
