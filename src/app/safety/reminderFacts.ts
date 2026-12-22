/** Los hechos con los que se redactan los recordatorios. Se calculan al momento de programarlos, no al dibujar. */
import type { Engine } from '@/core/engine';
import type { ReminderFacts } from '@/platform/reminder';

const DAYS = 7;

export function reminderFacts(engine: Engine, now: number): ReminderFacts {
  const snap = engine.getSnapshot();
  // Fin de cada uno de los próximos días, en hora local.
  const ends = Array.from({ length: DAYS }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() + i);
    return d.setHours(23, 59, 59, 999);
  });
  const dueByDay = ends.map(() => 0);
  for (const [id, status] of Object.entries(snap.status)) {
    if (status !== 'learned' && status !== 'mastered' && status !== 'review') continue;
    const due = engine.getTopic(id).due;
    if (due === null) continue;
    ends.forEach((end, i) => {
      if (due <= end) dueByDay[i]++;
    });
  }
  const exam = snap.exam && snap.exam.daysLeft >= 0 ? { name: snap.exam.name, daysLeft: snap.exam.daysLeft } : null;
  return { doneToday: snap.daily.reached, streakDays: snap.stats.streakDays, dueByDay, exam };
}
