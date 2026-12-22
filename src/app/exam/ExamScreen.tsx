import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { TOPIC_BY_ID } from '@/curriculum/curriculum';
import type { ExamView, MockRecord } from '@/core/engine';
import { Badge, Button, Card, Dialog, ProgressBar, ProgressRing } from '@/ui';
import { useBackHandler } from '../backHandler';
import { useEngine, useSnapshot } from '../engine';
import { topicHref, unitTitle } from '../home/topicState';
import { ExamForm } from './ExamForm';
import { daysLeftText, examDate, minutesText, paceText, plural, shortDate, STATUS_LABEL, STATUS_TONE } from './examText';
import { MockSetup } from './MockSetup';
import s from './exam.module.css';

type Mode = 'main' | 'edit' | 'mock';

/** Preparar un examen (`/examen`): fecha, unidades, ritmo diario y simulacros. */
export function ExamScreen() {
  const engine = useEngine();
  const snap = useSnapshot();
  const [mode, setMode] = useState<Mode>('main');
  const exam = snap.exam;
  const back = () => setMode('main');

  useBackHandler(() => {
    back();
    return true;
  }, mode !== 'main');

  if (mode === 'mock') return <MockSetup initialUnits={exam?.units ?? []} onCancel={back} />;
  if (mode === 'edit') return <ExamForm initial={exam} onDone={back} onCancel={back} />;

  if (exam?.status === 'past') {
    return (
      <>
        <MockEntry onSetup={() => setMode('mock')} primary={false} />
        <Card className={s.stack}>
          <h2 className={s.h2}>¿Cómo te fue en «{exam.name}»?</h2>
          <p className={s.muted}>Sea como haya sido, lo que aprendiste sigue contigo. No guardamos tu respuesta ni tu calificación.</p>
          <Button block onClick={() => engine.setExam(null)}>
            Quitar este examen
          </Button>
        </Card>
        <Results mocks={snap.mocks} />
      </>
    );
  }

  return (
    <>
      {exam ? (
        <Plan exam={exam} onEdit={() => setMode('edit')} onMock={() => setMode('mock')} />
      ) : (
        <>
          <MockEntry onSetup={() => setMode('mock')} primary={false} />
          <p className={s.muted}>Dinos cuándo es tu examen y qué entra, y te decimos cuánto conviene avanzar cada día.</p>
          <ExamForm initial={null} onDone={back} />
        </>
      )}
      <Results mocks={snap.mocks} />
    </>
  );
}

/** Acceso al simulacro: armar uno nuevo o volver al que quedó a medias. */
function MockEntry({ onSetup, primary }: { onSetup: () => void; primary: boolean }) {
  const snap = useSnapshot();
  const navigate = useNavigate();
  if (snap.mockInProgress) {
    return (
      <Card tone="soft" className={s.stack}>
        <h2 className={s.h2}>Tienes un simulacro a medias</h2>
        <p className={s.muted}>Si tiene reloj, sigue corriendo.</p>
        <Button block onClick={() => navigate('/examen/simulacro')}>
          Volver al simulacro
        </Button>
      </Card>
    );
  }
  return (
    <Button variant={primary ? 'primary' : 'secondary'} block onClick={onSetup}>
      Hacer un simulacro
    </Button>
  );
}

function Plan({ exam, onEdit, onMock }: { exam: ExamView; onEdit: () => void; onMock: () => void }) {
  const engine = useEngine();
  const snap = useSnapshot();
  const navigate = useNavigate();
  const [remove, setRemove] = useState(false);
  const pending = new Set(exam.pending);
  const nextId = snap.recommended.find((id) => pending.has(id) && TOPIC_BY_ID.has(id));
  const pct = Math.round(exam.readiness * 100);
  const { done, target } = exam.today;

  return (
    <>
      <Card tone="soft" className={s.stack}>
        <div className={s.row}>
          <h2 className={s.h2}>{exam.name}</h2>
          <Badge tone={STATUS_TONE[exam.status]}>{STATUS_LABEL[exam.status]}</Badge>
        </div>
        <p className={s.countdown}>{daysLeftText(exam.daysLeft)}</p>
        <p className={s.muted}>{examDate(exam.day)}</p>
      </Card>

      <Card className={s.stack}>
        <div className={s.ready}>
          <ProgressRing value={exam.readiness} label={`Preparación: ${pct} por ciento`} size={88} tone={exam.status === 'ready' ? 'success' : 'primary'} />
          <div className={s.readyText}>
            <h3 className={s.h3}>Tu preparación</h3>
            <p>
              {exam.ready} de {plural(exam.topics.length, 'tema aprendido', 'temas aprendidos')}
            </p>
          </div>
        </div>
        <p className={s.muted}>Cuenta lo que ya aprendiste de este examen y cuánto se calcula que recuerdas. No predice tu calificación.</p>
      </Card>

      <Card className={s.stack}>
        {exam.status !== 'ready' && target > 0 && (
          <>
            <h3 className={s.h3}>Hoy: {plural(target, 'tema', 'temas')}</h3>
            <ProgressBar value={done / target} label="Avance de hoy para el examen" tone={done >= target ? 'success' : 'primary'} />
            <p className={s.muted}>
              {done >= target ? 'Lo de hoy ya está.' : `${done} de ${target}`}
            </p>
          </>
        )}
        <p>{paceText(exam)}</p>
        {exam.extra > 0 && (
          <p className={s.muted}>Incluye {plural(exam.extra, 'tema de base que necesitas', 'temas de base que necesitas')} antes y que no están en esas unidades.</p>
        )}
        {nextId ? (
          <Button size="lg" block className={s.topicBtn} onClick={() => navigate(topicHref(nextId))}>
            Estudiar: {TOPIC_BY_ID.get(nextId)!.title}
          </Button>
        ) : (
          exam.pending.length > 0 && (
            <Button variant="secondary" block onClick={() => navigate('/inicio')}>
              Ver en Inicio lo que toca antes
            </Button>
          )
        )}
        {(exam.status === 'late' || exam.status === 'tight') && (
          <Button variant="ghost" block onClick={onEdit}>
            Ajustar unidades
          </Button>
        )}
      </Card>

      <Card className={s.stack}>
        <h3 className={s.h3}>Por unidad</h3>
        {exam.byUnit.map((u) => (
          <div key={u.unit} className={s.unitRow}>
            <span className={s.unitName}>{unitTitle(u.unit)}</span>
            <ProgressBar value={u.total > 0 ? u.ready / u.total : 0} label={`${unitTitle(u.unit)}: ${u.ready} de ${u.total} temas`} tone="success" />
            <span className={s.small}>
              {u.ready} de {plural(u.total, 'tema', 'temas')}
              {u.ready > 0 && ` · recuerdas cerca de ${Math.round(u.recall * 100)} %`}
            </span>
          </div>
        ))}
      </Card>

      <MockEntry onSetup={onMock} primary={exam.status === 'ready'} />
      <div className={s.pair}>
        <Button variant="ghost" onClick={onEdit}>
          Cambiar
        </Button>
        <Button variant="ghost" onClick={() => setRemove(true)}>
          Quitar
        </Button>
      </div>
      <Dialog
        open={remove}
        title={`¿Quitar «${exam.name}»?`}
        confirmLabel="Quitar"
        destructive
        onConfirm={() => {
          setRemove(false);
          engine.setExam(null);
        }}
        onCancel={() => setRemove(false)}
      >
        Solo se quita el plan para este examen. Tu avance en los temas no cambia.
      </Dialog>
    </>
  );
}

function Results({ mocks }: { mocks: MockRecord[] }) {
  if (mocks.length === 0) return null;
  return (
    <Card className={s.stack}>
      <h3 className={s.h3}>Últimos simulacros</h3>
      <ul className={s.list}>
        {mocks.slice(0, 3).map((m) => (
          <li key={m.at} className={s.row}>
            <span>{shortDate(m.at)}</span>
            <span>
              <b>
                {m.correct} de {m.total}
              </b>{' '}
              · {minutesText(m.minutes)}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
