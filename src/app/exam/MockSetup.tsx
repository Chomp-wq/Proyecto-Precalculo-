import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Card, SegmentedControl } from '@/ui';
import { useEngine, useSnapshot } from '../engine';
import { MOCK_LIMIT_SETTING } from './mockLimit';
import { examCourses, onlyListed, UnitPicker } from './UnitPicker';
import s from './exam.module.css';

const COUNTS = ['5', '10', '15', '20'].map((v) => ({ value: v, label: v }));
const TIMES = [
  { value: '0', label: 'Sin reloj' },
  { value: '2', label: '2 min' },
  { value: '3', label: '3 min' },
  { value: '4', label: '4 min' },
];

/** Armar un simulacro: unidades, preguntas y tiempo. */
export function MockSetup({ initialUnits, onCancel }: { initialUnits: string[]; onCancel: () => void }) {
  const engine = useEngine();
  const snap = useSnapshot();
  const navigate = useNavigate();
  const courses = examCourses(snap, initialUnits);
  const [units, setUnits] = useState(() => onlyListed(courses, initialUnits));
  const [count, setCount] = useState('10');
  const [perQuestion, setPerQuestion] = useState('3');
  const [includeNew, setIncludeNew] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const minutes = perQuestion === '0' ? null : Number(perQuestion) * Number(count);

  const start = async () => {
    setBusy(true);
    setError('');
    try {
      await engine.startMock({ units, count: Number(count), minutes, includeNew });
      engine.setSetting(MOCK_LIMIT_SETTING, minutes);
      navigate('/examen/simulacro');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  };

  return (
    <div className={s.stack}>
      <Card className={s.stack}>
        <h2 className={s.h2}>Simulacro</h2>
        <p className={s.muted}>Preguntas mezcladas, sin pistas. Sabrás cómo te fue hasta el final.</p>
        <p className={s.muted}>Si sales de la app, lo que ya contestaste se cierra y lo que viste sin contestar cambia de números.</p>
        <div className={s.field}>
          <span className={s.h3}>Preguntas</span>
          <SegmentedControl label="Número de preguntas" options={COUNTS} value={count} onChange={setCount} />
        </div>
        <div className={s.field}>
          <span className={s.h3}>Tiempo por pregunta</span>
          <SegmentedControl label="Tiempo por pregunta" options={TIMES} value={perQuestion} onChange={setPerQuestion} />
          <span className={s.muted}>{minutes === null ? 'Sin límite de tiempo.' : `${minutes} minutos en total. El reloj sigue corriendo aunque cierres la app.`}</span>
        </div>
      </Card>
      <Card className={s.stack}>
        <UnitPicker courses={courses} value={units} onChange={setUnits} />
        <label className={s.check}>
          <input type="checkbox" checked={includeNew} onChange={(e) => setIncludeNew(e.target.checked)} />
          <span>Incluir temas que todavía no aprendo en la app</span>
        </label>
      </Card>
      {error && (
        <p className={s.error} role="alert">
          {error}
        </p>
      )}
      <Button size="lg" block disabled={units.length === 0} loading={busy} onClick={() => void start()}>
        Empezar simulacro
      </Button>
      <Button variant="ghost" block onClick={onCancel}>
        Cancelar
      </Button>
    </div>
  );
}
