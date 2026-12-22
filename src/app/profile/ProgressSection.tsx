import type { CourseSummary, PaceView, StatsView, UnitStat } from '@/core/engine';
import { isCourseEnabled } from '@/config/release';
import { COURSE_BY_ID, UNIT_BY_ID } from '@/curriculum/curriculum';
import { Card, ProgressBar } from '@/ui';
import s from './profile.module.css';

const unitTitle = (id: string) => UNIT_BY_ID.get(id)?.title ?? id;

/** «≈ 6 semanas», «≈ 3 meses»… a partir de días. */
export function etaText(days: number): string {
  if (days <= 0) return 'Ya la completaste';
  if (days <= 10) return days <= 1 ? 'Mañana' : `≈ ${days} días`;
  if (days < 60) return `≈ ${Math.round(days / 7)} semanas`;
  if (days < 700) return `≈ ${Math.round(days / 30)} meses`;
  return 'Más de 2 años a este ritmo';
}

/** La misma estimación dentro de una frase: «unos» con días y meses, «unas» con semanas. */
export function etaSentence(days: number): string {
  if (days <= 0) return 'Ya la completaste.';
  const eta = etaText(days);
  if (days >= 700) return 'A este ritmo te faltarían más de 2 años para terminar tu meta.';
  const when = eta === 'Mañana' ? 'un día' : eta.replace('≈ ', days > 10 && days < 60 ? 'unas ' : 'unos ');
  return `A este ritmo terminarías tu meta en ${when}.`;
}

export function PaceCard({ pace }: { pace: PaceView }) {
  return (
    <Card className={s.section} aria-labelledby="prof-pace">
      <h2 id="prof-pace" className={s.h2}>
        Tu ritmo
      </h2>
      <div className={s.tiles}>
        <div className={s.tile}>
          <span className={s.tileValue}>{pace.learnedPerWeek}</span>
          <span className={s.tileLabel}>{pace.learnedPerWeek === 1 ? 'tema nuevo por semana' : 'temas nuevos por semana'}</span>
        </div>
        <div className={s.tile}>
          <span className={s.tileValue}>{pace.remaining}</span>
          <span className={s.tileLabel}>{pace.remaining === 1 ? 'tema para terminar tu meta' : 'temas para terminar tu meta'}</span>
        </div>
      </div>
      <p className={s.para}>
        {pace.remaining === 0
          ? 'Completaste tu meta.'
          : pace.etaDays === null
            ? 'Aprende algunos temas y calcularemos cuánto te falta según tu ritmo real.'
            : etaSentence(pace.etaDays)}
      </p>
      <span className={s.muted}>Se calcula con tus últimos {pace.windowDays} días.</span>
    </Card>
  );
}

export function WeeklySection({ stats }: { stats: StatsView }) {
  const weeks = stats.weeks;
  const max = Math.max(1, ...weeks.map((w) => w.exercises));
  const last = weeks[weeks.length - 1];
  const prev = weeks[weeks.length - 2];
  const trend =
    !prev || (prev.exercises === 0 && last.exercises === 0)
      ? null
      : last.exercises >= prev.exercises
        ? 'Esta semana llevas igual o más que la anterior.'
        : 'Esta semana llevas menos que la anterior.';
  return (
    <Card className={s.section} aria-labelledby="prof-weeks">
      <h2 id="prof-weeks" className={s.h2}>
        Evolución semanal
      </h2>
      <div role="img" aria-label={`Ejercicios por semana, de la más antigua a la más reciente: ${weeks.map((w) => w.exercises).join(', ')}`}>
        <div className={s.spark} aria-hidden="true">
          {weeks.map((w) => (
            <span key={w.endDay} className={s.sparkBar} data-zero={w.exercises === 0} style={{ height: `${Math.max(6, (w.exercises / max) * 100)}%` }} />
          ))}
        </div>
      </div>
      <span className={s.muted}>Ejercicios por semana, últimas 8 semanas.</span>
      <div className={s.tiles}>
        <div className={s.tile}>
          <span className={s.tileValue}>{last.exercises}</span>
          <span className={s.tileLabel}>{last.exercises === 1 ? 'ejercicio esta semana' : 'ejercicios esta semana'}</span>
        </div>
        <div className={s.tile}>
          <span className={s.tileValue}>{last.exercises > 0 ? `${Math.round(last.accuracy * 100)}%` : '—'}</span>
          <span className={s.tileLabel}>precisión esta semana</span>
        </div>
      </div>
      {trend && <span className={s.muted}>{trend}</span>}
    </Card>
  );
}

function UnitList({ title, empty, items }: { title: string; empty: string; items: UnitStat[] }) {
  return (
    <div className={s.courseRow}>
      <span className={s.h3}>{title}</span>
      {items.length === 0 ? (
        <span className={s.muted}>{empty}</span>
      ) : (
        <ul className={s.unitList}>
          {items.map((u) => (
            <li key={u.unit}>
              <span>{unitTitle(u.unit)}</span>
              <span className={s.muted}>{Math.round(u.accuracy * 100)}% de {u.n}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function StrengthsSection({ stats }: { stats: StatsView }) {
  return (
    <Card className={s.section} aria-labelledby="prof-strengths">
      <h2 id="prof-strengths" className={s.h2}>
        Puntos fuertes y por reforzar
      </h2>
      <UnitList title="Puntos fuertes" empty="Aparecerán cuando hayas resuelto unos ejercicios en una unidad." items={stats.strongUnits} />
      <UnitList title="Por reforzar" empty="Por ahora ninguna unidad te cuesta de más." items={stats.weakUnits} />
    </Card>
  );
}

/** Avance por curso, con las unidades de cada uno. */
export function CourseUnits({ courses, goal }: { courses: CourseSummary[]; goal: string[] }) {
  const shown = courses.filter((c) => isCourseEnabled(c.course) && (goal.includes(c.course) || c.counts.pct > 0));
  if (shown.length === 0) return null;
  return (
    <Card className={s.section} aria-labelledby="prof-courses">
      <h2 id="prof-courses" className={s.h2}>
        Avance por curso
      </h2>
      {shown.map((c) => {
        const title = COURSE_BY_ID.get(c.course)?.title ?? c.course;
        return (
          <details key={c.course} className={s.courseDetails}>
            <summary className={s.courseSummary}>
              <span className={s.courseHead}>
                <span>{title}</span>
                <span>
                  {c.counts.learned + c.counts.mastered} de {c.counts.total} · {Math.round(c.counts.pct)}%
                </span>
              </span>
              <ProgressBar value={c.counts.pct / 100} label={`Avance de ${title}`} tone={c.counts.pct >= 100 ? 'success' : 'primary'} />
            </summary>
            <ul className={s.unitList}>
              {c.units
                .filter((u) => u.counts.total > 0)
                .map((u) => (
                  <li key={u.unit}>
                    <span>{unitTitle(u.unit)}</span>
                    <span className={s.muted}>
                      {u.counts.learned + u.counts.mastered} de {u.counts.total}
                    </span>
                  </li>
                ))}
            </ul>
          </details>
        );
      })}
    </Card>
  );
}
