import { GraduationCap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { COURSES, topicsOfCourse } from '@/curriculum/curriculum';
import { Button, Card } from '@/ui';
import { useEngine, useSnapshot } from '../engine';
import { markCoursesSeen, newCourses } from './newCourses';
import s from './release.module.css';

/** «A, B y C». */
const list = (names: string[]): string => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`);

/** Aviso único en Inicio para quien ya usaba la app: una actualización trajo cursos nuevos. */
export function NewCoursesCard() {
  const engine = useEngine();
  useSnapshot(); // vuelve a dibujar al cambiar la meta o el ajuste
  const navigate = useNavigate();
  const fresh = newCourses(engine);
  if (fresh.length === 0) return null;
  const courses = COURSES.filter((c) => fresh.includes(c.id));
  const topics = courses.reduce((n, c) => n + topicsOfCourse(c.id).length, 0);
  return (
    <Card className={s.news} aria-labelledby="new-courses" data-testid="new-courses">
      <div className={s.newsHead}>
        <span className={s.newsIcon}>
          <GraduationCap size={22} aria-hidden={true} />
        </span>
        <h2 id="new-courses" className={s.newsTitle}>
          {courses.length === 1 ? 'Hay un curso nuevo' : 'Hay cursos nuevos'}
        </h2>
      </div>
      <p className={s.newsText}>
        Llegaron {topics} temas: {list(courses.map((c) => c.title))}. Agrégalos a tu meta cuando quieras; tu avance no cambia.
      </p>
      <div className={s.newsActions}>
        <Button onClick={() => navigate('/ajustes/meta')}>Elegir cursos</Button>
        <Button variant="ghost" onClick={() => markCoursesSeen(engine)}>
          Ahora no
        </Button>
      </div>
    </Card>
  );
}
