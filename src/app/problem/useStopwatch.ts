import { useEffect, useMemo, useRef } from 'react';
import { onAppHidden, onAppVisible } from '@/platform/lifecycle';

/** Cronómetro puro: acumula tiempo mientras está corriendo. */
export class Stopwatch {
  private acc = 0;
  private since: number | null;
  constructor(
    private now: () => number,
    running = true,
  ) {
    this.since = running ? now() : null;
  }
  elapsedMs(): number {
    return this.acc + (this.since === null ? 0 : this.now() - this.since);
  }
  pause(): void {
    if (this.since !== null) {
      this.acc += this.now() - this.since;
      this.since = null;
    }
  }
  resume(): void {
    if (this.since === null) this.since = this.now();
  }
  reset(running = true): void {
    this.acc = 0;
    this.since = running ? this.now() : null;
  }
}

export interface StopwatchApi {
  /** Milisegundos en pantalla desde el último `reset()` (o desde que cambió `key`). */
  elapsedMs(): number;
  reset(): void;
}

const visible = () => typeof document === 'undefined' || document.visibilityState !== 'hidden';

/**
 * Tiempo en pantalla de un ejercicio, pausado mientras la app está oculta. Se reinicia cuando cambia `key`
 * (normalmente un identificador del ejercicio actual).
 */
export function useStopwatch(key: unknown): StopwatchApi {
  const sw = useRef<Stopwatch | null>(null);
  if (!sw.current) sw.current = new Stopwatch(() => performance.now(), visible());

  useEffect(() => {
    const w = sw.current!;
    w.reset(visible());
    const offHidden = onAppHidden(() => w.pause());
    const offVisible = onAppVisible(() => w.resume());
    return () => {
      offHidden();
      offVisible();
    };
  }, [key]);

  return useMemo<StopwatchApi>(
    () => ({
      elapsedMs: () => sw.current!.elapsedMs(),
      reset: () => sw.current!.reset(visible()),
    }),
    [],
  );
}
