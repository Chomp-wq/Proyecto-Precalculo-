import { Check } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { CourseId } from '@/core/types';
import { COURSES, topicsOfCourse } from '@/curriculum/curriculum';
import { ENABLED_COURSES, enabledGoal, isCourseEnabled } from '@/config/release';
import { Button, Card, useToast } from '@/ui';
import { courseSummary, goalCounts } from './courseInfo';
import { markCoursesSeen } from '../release/newCourses';
import { UpcomingCourses } from '../release/Upcoming';
import { useEngine, useSnapshot } from '../engine';
import s from './profile.module.css';

/** Cambiar la meta desde Ajustes: elige cursos; el avance de los temas no se pierde. */
export function GoalEditor() {
  const engine = useEngine();
  const snap = useSnapshot();
  const navigate = useNavigate();
  const toast = useToast();
  const [courses, setCourses] = useState<CourseId[]>(enabledGoal(snap.goal));
  const single = ENABLED_COURSES.length === 1;
  const ordered = COURSES.map((c) => c.id).filter((id) => isCourseEnabled(id) && courses.includes(id));
  const toggle = (id: CourseId) => setCourses((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  const same = ordered.join() === COURSES.map((c) => c.id).filter((id) => isCourseEnabled(id) && snap.goal.includes(id)).join();

  return (
    <>
      <Card tone="soft">
        <p className={s.para} style={{ color: 'var(--text)' }}>
          {single
            ? 'Esta versión de la app trae un solo curso, así que esa es tu meta. Tu avance se conserva si después hay más cursos.'
            : 'Cambiar tu meta no borra nada: lo que ya aprendiste se conserva y cuenta si vuelves a incluir ese curso. Solo cambia qué temas te recomendamos.'}
        </p>
      </Card>
      <div className={s.group} role="group" aria-labelledby="goal-ed">
        <h2 id="goal-ed" className={s.h2}>
          {single ? 'Tu curso' : '¿Qué quieres aprender?'}
        </h2>
        {COURSES.filter((c) => isCourseEnabled(c.id)).map((c) => {
          const on = courses.includes(c.id);
          return (
            <button key={c.id} type="button" role="checkbox" aria-checked={on} className={s.pick} onClick={() => !single && toggle(c.id)} aria-disabled={single || undefined}>
              <span className={s.box} data-on={on} aria-hidden="true">
                {on && <Check size={18} />}
              </span>
              <span className={s.pickBody}>
                <span className={s.pickTitle}>{c.title}</span>
                <span className={s.pickText}>{c.description}</span>
                <span className={s.pickText}>{single ? `${topicsOfCourse(c.id).length} temas` : courseSummary(c.id)}</span>
              </span>
            </button>
          );
        })}
        {!single && ordered.length > 0 && (
          <p className={s.para} role="status" aria-live="polite">
            Tu meta: <b>{goalCounts(ordered).total} temas</b>
            {goalCounts(ordered).added > 0 ? `, de los cuales ${goalCounts(ordered).added} se agregan solos por ser la base de los cursos que elegiste.` : '.'}
          </p>
        )}
        <UpcomingCourses />
      </div>
      {!single && (
      <Button
        size="lg"
        block
        disabled={ordered.length === 0 || same}
        onClick={() => {
          engine.setGoal(ordered);
          markCoursesSeen(engine);
          toast.show('Tu meta se actualizó. Tu avance sigue contigo.', 'success');
          navigate(-1);
        }}
      >
        Guardar meta
      </Button>
      )}
    </>
  );
}
