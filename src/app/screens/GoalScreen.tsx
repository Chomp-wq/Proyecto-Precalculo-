import { Check } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { CourseId } from '@/core/types';
import { COURSES, topicsOfCourse } from '@/curriculum/curriculum';
import { DISABLED_COURSES, ENABLED_COURSES, enabledGoal, isCourseEnabled } from '@/config/release';
import { Button, Screen, TopBar } from '@/ui';
import { courseSummary, goalCounts } from '../profile/courseInfo';
import { UpcomingCourses } from '../release/Upcoming';
import s from './flow.module.css';

export type GoalMode = 'placement' | 'scratch';

export interface GoalScreenProps {
  onSelect: (courses: CourseId[], mode: GoalMode) => void;
  onBack?: () => void;
  initialCourses?: CourseId[];
  /** Aviso encima de las opciones (p. ej. deshacer un reinicio). */
  notice?: ReactNode;
}

const MODES: { id: GoalMode; title: string; text: string }[] = [
  {
    id: 'placement',
    title: 'Hacer la evaluación inicial (recomendado)',
    text: 'Entre 25 y 35 preguntas, según tu meta. Detecta lo que ya dominas para que no repitas temas.',
  },
  { id: 'scratch', title: 'Empezar desde cero', text: 'Recorres los temas desde el principio, en orden.' },
];

export function GoalScreen({ onSelect, onBack, initialCourses = [], notice }: GoalScreenProps) {
  const [courses, setCourses] = useState<CourseId[]>(enabledGoal(initialCourses));
  const single = ENABLED_COURSES.length === 1;
  const [mode, setMode] = useState<GoalMode>('placement');

  const toggle = (id: CourseId) => setCourses((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  const ordered = COURSES.map((c) => c.id).filter((id) => isCourseEnabled(id) && courses.includes(id));

  return (
    <Screen
      top={<TopBar title="Tu meta" onBack={onBack} />}
      bottom={
        <div className={s.stickyActions}>
          <div className={s.stickyInner}>
            <Button size="lg" block disabled={ordered.length === 0} onClick={() => onSelect(ordered, mode)}>
              Continuar
            </Button>
          </div>
        </div>
      }
    >
      {notice}
      <div className={s.group} role={single ? undefined : 'group'} aria-labelledby="goal-courses">
        <h2 id="goal-courses" className={s.sectionTitle}>
          {single ? 'Tu curso' : '¿Qué quieres aprender?'}
        </h2>
        {!single && <p className={s.para}>Puedes elegir más de uno. Los temas previos que necesites se agregan solos: no tienes que elegirlos.</p>}
        {COURSES.filter((c) => isCourseEnabled(c.id)).map((c) => {
          const on = courses.includes(c.id);
          const n = topicsOfCourse(c.id).length;
          const body = (
            <span className={s.choiceBody}>
              <span className={s.choiceTitle}>{c.title}</span>
              <span className={s.choiceText}>{c.description}</span>
              <span className={s.choiceMeta}>{single ? `${n} temas` : courseSummary(c.id)}</span>
            </span>
          );
          return single ? (
            <div key={c.id} className={s.choice} data-fixed="">
              <span className={s.box} data-on={true} aria-hidden="true">
                <Check size={18} />
              </span>
              {body}
            </div>
          ) : (
            <button key={c.id} type="button" role="checkbox" aria-checked={on} className={s.choice} onClick={() => toggle(c.id)}>
              <span className={s.box} data-on={on} aria-hidden="true">
                {on && <Check size={18} />}
              </span>
              {body}
            </button>
          );
        })}
      </div>

      {!single && ordered.length > 0 && (
        <p className={s.para} role="status" aria-live="polite">
          Tu meta: <b>{goalCounts(ordered).total} temas</b>
          {goalCounts(ordered).added > 0 ? ` (${goalCounts(ordered).own} de los cursos que elegiste y ${goalCounts(ordered).added} que se agregan solos como base).` : '.'}
        </p>
      )}

      <div className={s.group} role="radiogroup" aria-labelledby="goal-mode">
        <h2 id="goal-mode" className={s.sectionTitle}>
          ¿Por dónde empezamos?
        </h2>
        {MODES.map((m) => (
          <button key={m.id} type="button" role="radio" aria-checked={mode === m.id} className={s.choice} onClick={() => setMode(m.id)}>
            <span className={s.radio} aria-hidden="true" />
            <span className={s.choiceBody}>
              <span className={s.choiceTitle}>{m.title}</span>
              <span className={s.choiceText}>{m.text}</span>
            </span>
          </button>
        ))}
      </div>

      {DISABLED_COURSES.length > 0 && (
        <div className={s.group}>
          <h2 className={s.sectionTitle}>Próximamente</h2>
          <UpcomingCourses />
        </div>
      )}
    </Screen>
  );
}
