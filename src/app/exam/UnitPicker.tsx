import { COURSES, unitsOfCourse } from '@/curriculum/curriculum';
import type { EngineSnapshot } from '@/core/engine';
import { Button } from '@/ui';
import s from './exam.module.css';

/**
 * Cursos de la meta con sus unidades que ya tienen algún tema disponible. Las unidades de `keep` (las que el
 * examen ya tiene) se listan aunque su curso haya salido de la meta, para no quitarlas sin avisar.
 */
export function examCourses(snap: Pick<EngineSnapshot, 'goal' | 'available'>, keep: string[] = []) {
  return COURSES.map((c) => ({
    ...c,
    units: unitsOfCourse(c.id).filter(
      (u) => keep.includes(u.id) || (snap.goal.includes(c.id) && u.topics.some((t) => snap.available[t.id] !== false)),
    ),
  })).filter((c) => c.units.length > 0);
}

/** Quita las unidades que no se pueden mostrar (p. ej. las que ya no existen). */
export function onlyListed(courses: ReturnType<typeof examCourses>, units: string[]): string[] {
  const listed = new Set(courses.flatMap((c) => c.units.map((u) => u.id)));
  return units.filter((id) => listed.has(id));
}

export interface UnitPickerProps {
  courses: ReturnType<typeof examCourses>;
  value: string[];
  onChange: (units: string[]) => void;
}

export function UnitPicker({ courses, value, onChange }: UnitPickerProps) {
  const all = courses.flatMap((c) => c.units.map((u) => u.id));
  const every = all.length > 0 && all.every((id) => value.includes(id));
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((x) => x !== id) : all.filter((x) => x === id || value.includes(x)));
  return (
    <div className={s.units}>
      <div className={s.unitsHead}>
        <span className={s.h3}>Unidades que entran</span>
        <Button variant="ghost" size="sm" onClick={() => onChange(every ? [] : all)}>
          {every ? 'Quitar todas' : 'Elegir todas'}
        </Button>
      </div>
      {courses.map((c) => (
        <fieldset key={c.id} className={s.group}>
          <legend className={s.legend}>{c.title}</legend>
          {c.units.map((u) => (
            <label key={u.id} className={s.check}>
              <input type="checkbox" checked={value.includes(u.id)} onChange={() => toggle(u.id)} />
              <span>{u.title}</span>
            </label>
          ))}
        </fieldset>
      ))}
    </div>
  );
}
