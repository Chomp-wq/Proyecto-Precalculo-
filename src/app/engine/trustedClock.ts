/**
 * RELOJ DE CONFIANZA
 * ---------------------------------------------------------------------------
 * El reloj de pared del teléfono lo puede cambiar el estudiante (para adelantar repasos o alargar
 * rachas). `getClock()` de la plataforma entrega además `elapsedRealtime` (milisegundos desde el
 * arranque, que NO se puede manipular) y `bootCount`.
 *
 * Mientras `bootCount` sea el mismo (y ≠ −1) el tiempo es `wall_ref + (elapsed − elapsed_ref)`:
 * cambiar la fecha del teléfono no tiene efecto. Tras un reinicio del teléfono (o en web, donde no hay
 * `bootCount`) se acepta el reloj de pared, pero nunca se devuelve un valor menor que el último guardado.
 */
import type { IntegrityClock } from '@/platform/native/integrity';
import { getClock } from '@/platform/native/integrity';
import type { KeyValueStorage } from '@/platform/storage';

/** Referencia guardada en almacenamiento. */
export interface ClockRef {
  /** Hora de confianza (ms) en el instante de la referencia. */
  wall: number;
  /** `elapsedRealtime` en ese instante. */
  elapsed: number;
  /** `bootCount` en ese instante (−1 = desconocido). */
  boot: number;
  /** Mayor valor devuelto hasta ahora (piso para que el tiempo nunca retroceda). */
  last: number;
}

export interface Resolution {
  /** Hora de confianza en el instante de la lectura. */
  now: number;
  ref: ClockRef;
  /** true si se usó la referencia (el reloj de pared se ignoró). */
  fromRef: boolean;
}

/** Lógica pura: calcula la hora de confianza a partir de la referencia guardada y una lectura nueva. */
export function resolveTime(ref: ClockRef | null, cur: IntegrityClock, floor = 0): Resolution {
  const last = Math.max(floor, ref?.last ?? 0);
  const sameBoot =
    !!ref && cur.bootCount !== -1 && ref.boot === cur.bootCount && cur.elapsedRealtime >= ref.elapsed;
  if (ref && sameBoot) {
    const now = Math.max(ref.wall + (cur.elapsedRealtime - ref.elapsed), last);
    return { now, ref: { ...ref, last: now }, fromRef: true };
  }
  // Primera vez, reinicio o web: se acepta el reloj de pared, sin retroceder del último valor conocido.
  const now = Math.max(cur.wallClock, last);
  return {
    now,
    ref: { wall: now, elapsed: cur.elapsedRealtime, boot: cur.bootCount, last: now },
    fromRef: false,
  };
}

export interface TrustedClock {
  /** Hora de confianza (ms, época Unix). Síncrona y nunca decreciente. */
  now(): number;
  /** Reloj monótono (ms), para medir duraciones. */
  uptime(): number;
  /** Vuelve a leer el reloj nativo (llamar al volver a primer plano). */
  refresh(): Promise<void>;
  /** Guarda la referencia (llamar al pasar a segundo plano). */
  persist(): Promise<void>;
  /** Cuánto va adelantada (ms) la hora de confianza respecto a la fecha del teléfono, según la última lectura. */
  skew(): number;
  /** Olvida el piso y vuelve a tomar la fecha del teléfono (solo desde «corregir la fecha»). */
  resync(): Promise<void>;
}

export interface TrustedClockOptions {
  storage: Pick<KeyValueStorage, 'get' | 'set'>;
  /** Lectura del reloj nativo (por omisión `getClock`). */
  read?: () => Promise<IntegrityClock>;
  /** Reloj monótono local (por omisión `performance.now`). */
  perf?: () => number;
  key?: string;
}

export const CLOCK_KEY = 'dominio.clock.v1';
/** Cada cuánto (ms de tiempo de confianza) se persiste `last` sin que nadie lo pida. */
const SAVE_EVERY_MS = 60_000;

function parseRef(raw: string | null): ClockRef | null {
  if (!raw) return null;
  try {
    const o = JSON.parse(raw) as Partial<ClockRef>;
    const ok = [o.wall, o.elapsed, o.boot, o.last].every((n) => typeof n === 'number' && Number.isFinite(n));
    return ok ? (o as ClockRef) : null;
  } catch {
    return null;
  }
}

export async function createTrustedClock(opts: TrustedClockOptions): Promise<TrustedClock> {
  const read = opts.read ?? getClock;
  const perf = opts.perf ?? (() => performance.now());
  const key = opts.key ?? CLOCK_KEY;

  let ref = null as ClockRef | null;
  // Si no se pudo leer la referencia guardada, no se escribe encima hasta lograrlo.
  let unread = false;
  const load = async (): Promise<void> => {
    try {
      const stored = parseRef(await opts.storage.get(key));
      unread = false;
      if (stored) ref = ref ? { ...ref, last: Math.max(ref.last, stored.last) } : stored;
    } catch {
      unread = true;
    }
  };
  await load();

  let base = 0; // hora de confianza en `basePerf`
  let basePerf = perf();
  let lastReturned = ref?.last ?? 0;
  let lastSaved = 0;
  /** Última lectura de la fecha del teléfono y cuándo se hizo. */
  let phone = 0;
  let phonePerf = basePerf;
  let saving: Promise<void> = Promise.resolve();

  const save = (): Promise<void> => {
    if (!ref || unread) return saving;
    const snapshot = JSON.stringify({ ...ref, last: Math.max(ref.last, lastReturned) });
    lastSaved = lastReturned;
    saving = saving.then(() => opts.storage.set(key, snapshot)).catch(() => undefined);
    return saving;
  };

  const apply = async (): Promise<void> => {
    if (unread) await load();
    const cur = await read();
    phone = cur.wallClock;
    phonePerf = perf();
    const r = resolveTime(ref, cur, lastReturned);
    ref = r.ref;
    base = r.now;
    basePerf = perf();
    lastReturned = Math.max(lastReturned, r.now);
    await save();
  };
  await apply();

  const now = (): number => {
    const t = Math.max(lastReturned, base + (perf() - basePerf));
    lastReturned = t;
    if (t - lastSaved > SAVE_EVERY_MS) void save();
    return t;
  };

  return {
    now,
    uptime: perf,
    refresh: apply,
    persist: save,
    skew() {
      return now() - (phone + (perf() - phonePerf));
    },
    async resync() {
      const cur = await read();
      phone = cur.wallClock;
      phonePerf = basePerf = perf();
      base = lastReturned = cur.wallClock;
      ref = { wall: cur.wallClock, elapsed: cur.elapsedRealtime, boot: cur.bootCount, last: cur.wallClock };
      unread = false;
      await save();
    },
  };
}
