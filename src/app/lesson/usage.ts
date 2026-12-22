/**
 * Medición del tiempo que cada bloque de la lección está abierto y a la vista.
 * Hay un medidor por tema (vive mientras la app esté abierta) para que la práctica pueda reportar
 * lo que quedó pendiente de la lección aunque esta ya no esté en pantalla.
 */
import type { Engine, LessonUsage } from '@/core/engine';
import type { Modality } from '@/core/types';

export class UsageTracker {
  private acc: Partial<Record<Modality, number>> = {};
  private running = new Map<Modality, number>();
  private open = new Set<Modality>();
  private seen = new Set<Modality>();
  private pageVisible = true;

  constructor(private now: () => number = () => performance.now()) {}

  private sync(m: Modality): void {
    const on = this.open.has(m) && this.seen.has(m) && this.pageVisible;
    const since = this.running.get(m);
    if (on && since === undefined) this.running.set(m, this.now());
    else if (!on && since !== undefined) {
      this.acc[m] = (this.acc[m] ?? 0) + (this.now() - since);
      this.running.delete(m);
    }
  }

  private set(set: Set<Modality>, m: Modality, on: boolean): void {
    if (on) set.add(m);
    else set.delete(m);
    this.sync(m);
  }

  setOpen(m: Modality, on: boolean): void {
    this.set(this.open, m, on);
  }

  setVisible(m: Modality, on: boolean): void {
    this.set(this.seen, m, on);
  }

  setPageVisible(on: boolean): void {
    this.pageVisible = on;
    for (const m of ['visual', 'auditory', 'reading', 'kinesthetic'] as Modality[]) this.sync(m);
  }

  /** Cierra los tramos en curso (siguen corriendo si el bloque sigue a la vista) y devuelve lo acumulado. */
  take(): LessonUsage | null {
    const t = this.now();
    for (const [m, since] of this.running) {
      this.acc[m] = (this.acc[m] ?? 0) + (t - since);
      this.running.set(m, t);
    }
    const blocks: Partial<Record<Modality, number>> = {};
    for (const [m, ms] of Object.entries(this.acc) as [Modality, number][]) {
      const v = Math.round(ms);
      if (v > 0) blocks[m] = v;
    }
    this.acc = {};
    return Object.keys(blocks).length ? { blocks } : null;
  }
}

const trackers = new Map<string, UsageTracker>();

export function trackerFor(topicId: string): UsageTracker {
  let t = trackers.get(topicId);
  if (!t) {
    t = new UsageTracker();
    trackers.set(topicId, t);
  }
  return t;
}

/** Envía al motor el tiempo de lección pendiente de este tema (si lo hay). */
export function flushUsage(engine: Engine, topicId: string): void {
  const u = trackers.get(topicId)?.take();
  if (u) engine.reportLessonUsage(topicId, u);
}

const stepsSent = new Set<string>();

/**
 * Al pasar a practicar desde una lección por pasos: cuántos se vieron, junto al tiempo pendiente.
 * Los pasos se reportan una sola vez por tema mientras la app esté abierta.
 */
export function reportSteps(engine: Engine, topicId: string, seen: number, total: number): void {
  if (stepsSent.has(topicId)) return;
  stepsSent.add(topicId);
  const u = trackers.get(topicId)?.take();
  engine.reportLessonUsage(topicId, { blocks: {}, ...u, steps: { seen, total } });
}

/** Solo pruebas: olvida los medidores. */
export function resetTrackers(): void {
  trackers.clear();
  stepsSent.clear();
}
