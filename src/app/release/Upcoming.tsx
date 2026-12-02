import { Lock } from 'lucide-react';
import { COURSES, topicsOfCourse } from '@/curriculum/curriculum';
import { COMING_SOON_LABEL, DISABLED_COURSES } from '@/config/release';
import s from './release.module.css';

/** Cursos que esta versión aún no incluye: atenuados, no seleccionables. */
export function UpcomingCourses({ showCount = false }: { showCount?: boolean }) {
  const items = COURSES.filter((c) => DISABLED_COURSES.includes(c.id));
  if (items.length === 0) return null;
  return (
    <ul className={s.list} aria-label="Cursos que llegan después">
      {items.map((c) => (
        <li key={c.id} className={s.item} aria-disabled="true" data-course={c.id}>
          <span className={s.icon}>
            <Lock size={16} aria-hidden={true} />
          </span>
          <span className={s.body}>
            <span className={s.title}>{c.title}</span>
            <span className={s.text}>{c.description}</span>
            <span className={s.soon}>
              {COMING_SOON_LABEL}
              {showCount ? ` · ${topicsOfCourse(c.id).length} temas` : ''}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}
