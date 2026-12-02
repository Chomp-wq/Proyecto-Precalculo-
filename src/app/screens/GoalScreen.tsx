import { Check } from 'lucide-react';
import { useState } from 'react';
import type { CourseId } from '@/core/types';
import { COURSES, topicsOfCourse } from '@/curriculum/curriculum';
import { Button, Screen, TopBar } from '@/ui';
import s from './flow.module.css';

export type GoalMode = 'placement' | 'scratch';

export interface GoalScreenProps {
  onSelect: (courses: CourseId[], mode: GoalMode) => void;
  onBack?: () => void;
  initialCourses?: CourseId[];
}

const MODES: { id: GoalMode; title: string; text: string }[] = [
  {
    id: 'placement',
    title: 'Hacer la evaluación inicial (recomendado, ~25 preguntas)',
    text: 'Detecta lo que ya dominas para que no repitas temas.',
  },
  { id: 'scratch', title: 'Empezar desde cero', text: 'Recorres los temas desde el principio, en orden.' },
];

export function GoalScreen({ onSelect, onBack, initialCourses = [] }: GoalScreenProps) {
  const [courses, setCourses] = useState<CourseId[]>(initialCourses);
  const [mode, setMode] = useState<GoalMode>('placement');

  const toggle = (id: CourseId) => setCourses((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  const ordered = COURSES.map((c) => c.id).filter((id) => courses.includes(id));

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
      <div className={s.group} role="group" aria-labelledby="goal-courses">
        <h2 id="goal-courses" className={s.sectionTitle}>
          ¿Qué quieres aprender?
        </h2>
        <p className={s.para}>Puedes elegir más de uno.</p>
        {COURSES.map((c) => {
          const on = courses.includes(c.id);
          const n = topicsOfCourse(c.id).length;
          return (
            <button key={c.id} type="button" role="checkbox" aria-checked={on} className={s.choice} onClick={() => toggle(c.id)}>
              <span className={s.box} data-on={on} aria-hidden="true">
                {on && <Check size={18} />}
              </span>
              <span className={s.choiceBody}>
                <span className={s.choiceTitle}>{c.title}</span>
                <span className={s.choiceText}>{c.description}</span>
                <span className={s.choiceMeta}>{n} temas</span>
              </span>
            </button>
          );
        })}
      </div>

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
    </Screen>
  );
}
