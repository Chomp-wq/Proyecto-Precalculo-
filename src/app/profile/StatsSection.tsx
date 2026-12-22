import type { StatsView, CourseSummary } from '@/core/engine';
import { COURSE_BY_ID } from '@/curriculum/curriculum';
import { isCourseEnabled } from '@/config/release';
import { Card, ProgressBar } from '@/ui';
import s from './profile.module.css';

export function StatsSection({ stats }: { stats: StatsView }) {
  const active = stats.days.filter((d) => d.exercises > 0).length;
  const max = Math.max(1, ...stats.days.map((d) => d.exercises));
  const acc = stats.totalExercises > 0 ? `${Math.round(stats.accuracy * 100)}%` : '—';
  const tiles: [string, string][] = [
    [String(stats.streakDays), stats.streakDays === 1 ? 'día seguido' : 'días seguidos'],
    [String(active), active === 1 ? 'día activo (últimos 14)' : 'días activos (últimos 14)'],
    [String(stats.totalExercises), stats.totalExercises === 1 ? 'ejercicio resuelto' : 'ejercicios resueltos'],
    [acc, 'precisión'],
    [String(Math.round(stats.totalMinutes)), Math.round(stats.totalMinutes) === 1 ? 'minuto de estudio' : 'minutos de estudio'],
    [String(stats.totalCorrect), stats.totalCorrect === 1 ? 'acierto' : 'aciertos'],
  ];
  return (
    <Card className={s.section} aria-labelledby="prof-stats">
      <h2 id="prof-stats" className={s.h2}>
        Tu constancia
      </h2>
      <div className={s.tiles}>
        {tiles.map(([v, l]) => (
          <div key={l} className={s.tile}>
            <span className={s.tileValue}>{v}</span>
            <span className={s.tileLabel}>{l}</span>
          </div>
        ))}
      </div>
      <div role="img" aria-label={`Ejercicios de los últimos 14 días: ${stats.days.map((d) => d.exercises).join(', ')}`}>
        <div className={s.spark} aria-hidden="true">
          {stats.days.map((d) => (
            <span key={d.day} className={s.sparkBar} data-zero={d.exercises === 0} style={{ height: `${Math.max(6, (d.exercises / max) * 100)}%` }} />
          ))}
        </div>
      </div>
      <span className={s.muted}>Ejercicios por día, últimos 14 días.</span>
    </Card>
  );
}

export function CourseProgress({ courses, goal }: { courses: CourseSummary[]; goal: string[] }) {
  const shown = courses.filter((c) => isCourseEnabled(c.course) && (goal.includes(c.course) || c.counts.pct > 0));
  if (shown.length === 0) return null;
  return (
    <Card className={s.section} aria-labelledby="prof-courses">
      <h2 id="prof-courses" className={s.h2}>
        Avance por curso
      </h2>
      {shown.map((c) => (
        <div key={c.course} className={s.courseRow}>
          <div className={s.courseHead}>
            <span>{COURSE_BY_ID.get(c.course)?.title}</span>
            <span>
              {c.counts.learned + c.counts.mastered} de {c.counts.total} · {Math.round(c.counts.pct)}%
            </span>
          </div>
          <ProgressBar value={c.counts.pct / 100} label={`Avance de ${COURSE_BY_ID.get(c.course)?.title}`} tone={c.counts.pct >= 100 ? 'success' : 'primary'} />
        </div>
      ))}
    </Card>
  );
}
