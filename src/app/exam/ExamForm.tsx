import { useState, type FormEvent } from 'react';
import type { ExamConfig, ExamView } from '@/core/engine';
import { Button, Card, Chip } from '@/ui';
import { useEngine, useSnapshot, useTrustedNow } from '../engine';
import { dayToIso, isoToDay, localDay } from './examText';
import { examCourses, onlyListed, UnitPicker } from './UnitPicker';
import s from './exam.module.css';

const NAMES = ['Parcial 1', 'Parcial 2', 'Examen final'];
const SHORTCUTS = [
  { label: 'En 1 semana', days: 7 },
  { label: 'En 2 semanas', days: 14 },
];

export interface ExamFormProps {
  /** Examen que se está cambiando (null: uno nuevo). */
  initial: ExamView | null;
  onDone: () => void;
  onCancel?: () => void;
}

export function ExamForm({ initial, onDone, onCancel }: ExamFormProps) {
  const engine = useEngine();
  const snap = useSnapshot();
  const now = useTrustedNow();
  const today = localDay(now());
  const courses = examCourses(snap, initial?.units);

  const [name, setName] = useState(initial?.name ?? '');
  const [date, setDate] = useState(initial && initial.day >= today ? dayToIso(initial.day) : '');
  const [units, setUnits] = useState<string[]>(() => onlyListed(courses, initial?.units ?? []));
  const [error, setError] = useState('');

  const day = isoToDay(date);
  const dayOk = day !== null && day >= today && day <= today + 365;
  const missing = !dayOk ? 'Elige la fecha del examen (de hoy a un año).' : units.length === 0 ? 'Elige al menos una unidad.' : '';

  const save = (e: FormEvent) => {
    e.preventDefault();
    if (missing) return;
    const config: ExamConfig = { name: name.trim(), day: day!, units };
    try {
      engine.setExam(config);
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <form className={s.stack} onSubmit={save}>
      <Card className={s.stack}>
        <label className={s.field}>
          <span className={s.h3}>Nombre</span>
          <input className={s.input} value={name} maxLength={40} placeholder="Mi examen" onChange={(e) => setName(e.target.value)} />
        </label>
        <div className={s.chips}>
          {NAMES.map((n) => (
            <Chip key={n} onClick={() => setName(n)} pressed={name === n}>
              {n}
            </Chip>
          ))}
        </div>
        <label className={s.field}>
          <span className={s.h3}>Fecha del examen</span>
          <input className={s.input} type="date" value={date} min={dayToIso(today)} max={dayToIso(today + 365)} onChange={(e) => setDate(e.target.value)} />
        </label>
        <div className={s.chips}>
          {SHORTCUTS.map((q) => (
            <Chip key={q.days} onClick={() => setDate(dayToIso(today + q.days))} pressed={date === dayToIso(today + q.days)}>
              {q.label}
            </Chip>
          ))}
        </div>
      </Card>
      <Card>
        <UnitPicker courses={courses} value={units} onChange={setUnits} />
      </Card>
      {error && (
        <p className={s.error} role="alert">
          {error}
        </p>
      )}
      {missing && <p className={s.muted}>{missing}</p>}
      <Button type="submit" size="lg" block disabled={!!missing}>
        {initial ? 'Guardar cambios' : 'Preparar examen'}
      </Button>
      {onCancel && (
        <Button variant="ghost" block onClick={onCancel}>
          Cancelar
        </Button>
      )}
    </form>
  );
}
