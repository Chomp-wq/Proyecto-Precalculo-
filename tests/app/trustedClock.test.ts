import { describe, expect, it } from 'vitest';
import { CLOCK_KEY, createTrustedClock, resolveTime, type ClockRef } from '@/app/engine/trustedClock';
import type { IntegrityClock } from '@/platform/native/integrity';

class Mem {
  data = new Map<string, string>();
  async get(k: string) {
    return this.data.get(k) ?? null;
  }
  async set(k: string, v: string) {
    this.data.set(k, v);
  }
}

/** Teléfono falso: reloj de pared manipulable, `elapsed` real y contador de arranques. */
class Phone {
  wall = 1_700_000_000_000;
  elapsed = 5_000_000;
  boot = 7;
  perf = 100;
  read = async (): Promise<IntegrityClock> => ({ wallClock: this.wall, elapsedRealtime: this.elapsed, bootCount: this.boot });
  perfNow = () => this.perf;
  /** Pasa el tiempo real. */
  tick(ms: number) {
    this.wall += ms;
    this.elapsed += ms;
    this.perf += ms;
  }
  reboot() {
    this.boot++;
    this.elapsed = 1000;
    this.perf = 50;
  }
}

describe('resolveTime (lógica pura)', () => {
  const cur = (o: Partial<IntegrityClock>): IntegrityClock => ({ wallClock: 1000, elapsedRealtime: 500, bootCount: 3, ...o });

  it('sin referencia acepta el reloj de pared y crea la referencia', () => {
    const r = resolveTime(null, cur({}));
    expect(r.now).toBe(1000);
    expect(r.fromRef).toBe(false);
    expect(r.ref).toEqual({ wall: 1000, elapsed: 500, boot: 3, last: 1000 });
  });

  it('mismo arranque: ignora el reloj de pared y usa el transcurrido', () => {
    const ref: ClockRef = { wall: 1000, elapsed: 500, boot: 3, last: 1000 };
    const r = resolveTime(ref, cur({ wallClock: 9_999_999, elapsedRealtime: 2500 }));
    expect(r.now).toBe(3000);
    expect(r.fromRef).toBe(true);
  });

  it('otro arranque: acepta la pared, pero nunca por debajo del último valor', () => {
    const ref: ClockRef = { wall: 1000, elapsed: 500, boot: 3, last: 50_000 };
    expect(resolveTime(ref, cur({ bootCount: 4, wallClock: 10, elapsedRealtime: 10 })).now).toBe(50_000);
    expect(resolveTime(ref, cur({ bootCount: 4, wallClock: 80_000, elapsedRealtime: 10 })).now).toBe(80_000);
  });

  it('bootCount -1 (web) siempre usa la pared con piso', () => {
    const ref: ClockRef = { wall: 1000, elapsed: 500, boot: -1, last: 7000 };
    expect(resolveTime(ref, cur({ bootCount: -1, wallClock: 3000 })).now).toBe(7000);
    expect(resolveTime(ref, cur({ bootCount: -1, wallClock: 9000 })).now).toBe(9000);
  });

  it('elapsed menor que el de la referencia con el mismo arranque es una anomalía: cae a la pared con piso', () => {
    const ref: ClockRef = { wall: 1000, elapsed: 500, boot: 3, last: 1000 };
    const r = resolveTime(ref, cur({ elapsedRealtime: 100, wallClock: 400 }));
    expect(r.fromRef).toBe(false);
    expect(r.now).toBe(1000);
  });
});

describe('createTrustedClock', () => {
  it('adelantar la fecha del teléfono no tiene efecto mientras no se reinicie', async () => {
    const phone = new Phone();
    const store = new Mem();
    const clock = await createTrustedClock({ storage: store, read: phone.read, perf: phone.perfNow });
    const t0 = clock.now();
    phone.tick(60_000);
    await clock.refresh();
    expect(clock.now() - t0).toBe(60_000);

    phone.wall += 30 * 86_400_000; // el estudiante adelanta 30 días la fecha
    phone.tick(1000);
    await clock.refresh();
    expect(clock.now() - t0).toBe(61_000);

    phone.wall -= 90 * 86_400_000; // y ahora la atrasa 60 días respecto del inicio
    phone.tick(1000);
    await clock.refresh();
    expect(clock.now() - t0).toBe(62_000);
  });

  it('entre lecturas avanza con el reloj monótono local', async () => {
    const phone = new Phone();
    const clock = await createTrustedClock({ storage: new Mem(), read: phone.read, perf: phone.perfNow });
    const t0 = clock.now();
    phone.perf += 2500; // pasa tiempo sin que nadie lea el reloj nativo
    expect(clock.now() - t0).toBe(2500);
  });

  it('persiste la referencia y la recupera en la siguiente apertura (mismo arranque)', async () => {
    const phone = new Phone();
    const store = new Mem();
    const a = await createTrustedClock({ storage: store, read: phone.read, perf: phone.perfNow });
    const t0 = a.now();
    await a.persist();
    expect(store.data.has(CLOCK_KEY)).toBe(true);

    phone.tick(10 * 60_000);
    phone.wall += 5 * 86_400_000; // cambio de fecha mientras la app estaba cerrada
    const b = await createTrustedClock({ storage: store, read: phone.read, perf: phone.perfNow });
    expect(b.now() - t0).toBeGreaterThanOrEqual(10 * 60_000);
    expect(b.now() - t0).toBeLessThan(10 * 60_000 + 5000);
  });

  it('tras un reinicio acepta la pared pero no retrocede', async () => {
    const phone = new Phone();
    const store = new Mem();
    const a = await createTrustedClock({ storage: store, read: phone.read, perf: phone.perfNow });
    phone.tick(1000);
    await a.refresh();
    const last = a.now();
    await a.persist();

    phone.reboot();
    phone.wall = last - 10 * 86_400_000; // la fecha quedó 10 días atrás
    const b = await createTrustedClock({ storage: store, read: phone.read, perf: phone.perfNow });
    expect(b.now()).toBeGreaterThanOrEqual(last);

    // Dentro del nuevo arranque la referencia manda: corregir la fecha después no cambia nada.
    phone.tick(1000);
    phone.wall = last + 3 * 86_400_000;
    await b.refresh();
    expect(b.now()).toBe(last + 1000);
  });

  it('web (bootCount −1): usa la pared, nunca decrece', async () => {
    const phone = new Phone();
    phone.boot = -1;
    const clock = await createTrustedClock({ storage: new Mem(), read: phone.read, perf: phone.perfNow });
    const t0 = clock.now();
    phone.wall -= 86_400_000;
    await clock.refresh();
    expect(clock.now()).toBeGreaterThanOrEqual(t0);
  });

  it('un almacenamiento corrupto se ignora', async () => {
    const phone = new Phone();
    const store = new Mem();
    store.data.set(CLOCK_KEY, '{no es json');
    const clock = await createTrustedClock({ storage: store, read: phone.read, perf: phone.perfNow });
    expect(clock.now()).toBeGreaterThanOrEqual(phone.wall);
  });

  it('skew dice cuánto va adelantada y resync vuelve a la fecha del teléfono', async () => {
    const phone = new Phone();
    const store = new Mem();
    const real = phone.wall;
    phone.wall = real + 365 * 86_400_000;
    await createTrustedClock({ storage: store, read: phone.read, perf: phone.perfNow });
    phone.reboot();
    phone.wall = real; // fecha corregida
    const clock = await createTrustedClock({ storage: store, read: phone.read, perf: phone.perfNow });
    expect(clock.skew()).toBe(365 * 86_400_000);
    await clock.resync();
    expect(clock.now()).toBe(real);
    expect(clock.skew()).toBe(0);
    expect(JSON.parse(store.data.get(CLOCK_KEY)!).last).toBe(real);
  });

  it('si la referencia no se pudo leer, no se escribe encima', async () => {
    const phone = new Phone();
    const store = new Mem();
    const saved = JSON.stringify({ wall: phone.wall + 1000, elapsed: 0, boot: 1, last: phone.wall + 1000 });
    store.data.set(CLOCK_KEY, saved);
    let broken = true;
    const get = store.get.bind(store);
    store.get = async (k) => {
      if (broken) throw new Error('no se pudo leer');
      return get(k);
    };
    const clock = await createTrustedClock({ storage: store, read: phone.read, perf: phone.perfNow });
    await clock.persist();
    expect(store.data.get(CLOCK_KEY)).toBe(saved);
    broken = false;
    await clock.refresh();
    expect(clock.now()).toBe(phone.wall + 1000);
  });
});
