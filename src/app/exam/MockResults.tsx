import { useNavigate } from 'react-router-dom';
import { TOPIC_BY_ID } from '@/curriculum/curriculum';
import type { MockView } from '@/core/engine';
import { Button, Card, ProgressBar, Screen, TopBar } from '@/ui';
import { useBackHandler } from '../backHandler';
import { useSnapshot } from '../engine';
import { topicHref, unitTitle } from '../home/topicState';
import { QuestionReviewList } from '../problem';
import { minutesText, plural } from './examText';
import s from './exam.module.css';

/** Resultados del simulacro: cómo fue, qué hacer ahora y las soluciones. */
export function MockResults({ view, onClose }: { view: MockView; onClose: () => void }) {
  const navigate = useNavigate();
  const snap = useSnapshot();
  const r = view.summary;
  useBackHandler(() => {
    onClose();
    return true;
  });
  const questions = r?.questions ?? [];
  const wrong = questions.filter((q) => q.result === 'wrong').length;
  const topics = [...new Set(questions.filter((q) => q.result !== 'correct').map((q) => q.topicId))].filter((id) => TOPIC_BY_ID.has(id));

  return (
    <Screen
      top={<TopBar title="Resultados" onBack={onClose} />}
      bottom={
        <div className={s.bottom}>
          <Button size="lg" block onClick={onClose}>
            Listo
          </Button>
        </div>
      }
    >
      <Card tone="soft" className={s.stack}>
        <h2 className={s.h2}>{view.timeUp ? 'Se acabó el tiempo' : 'Simulacro terminado'}</h2>
        {r && (
          <>
            <p className={s.countdown}>
              {r.correct} de {r.total}
            </p>
            <p className={s.muted}>
              {r.correct === 1 ? 'respuesta correcta' : 'respuestas correctas'} · tiempo: {minutesText(r.minutes)}
              {r.limit === null ? '' : ` de ${r.limit}`}
              {view.voided > 0 && ` · ${plural(view.voided, 'pregunta cambiada', 'preguntas cambiadas')}`}
            </p>
          </>
        )}
      </Card>

      {r && (
        <Card className={s.stack}>
          <h3 className={s.h3}>Por unidad</h3>
          {r.byUnit.map((u) => (
            <div key={u.unit} className={s.unitRow}>
              <span className={s.unitName}>{unitTitle(u.unit)}</span>
              <ProgressBar value={u.total > 0 ? u.correct / u.total : 0} label={`${unitTitle(u.unit)}: ${u.correct} de ${u.total}`} tone="success" />
              <span className={s.small}>
                {u.correct} de {u.total}
              </span>
            </div>
          ))}
        </Card>
      )}

      <Card className={s.stack}>
        <h3 className={s.h3}>Qué hacer ahora</h3>
        {topics.length === 0 && <p>Todo correcto. Vuelve a intentarlo en unos días para ver que sigue firme.</p>}
        {wrong > 0 && snap.mistakes.count > 0 && (
          <Button block onClick={() => navigate('/repaso?modo=errores')}>
            Corrige tus errores
          </Button>
        )}
        {topics.length > 0 && (
          <>
            <p className={s.muted}>Repasa estos temas:</p>
            {topics.map((id) => (
              <Button key={id} variant="secondary" block className={s.topicBtn} onClick={() => navigate(topicHref(id))}>
                {TOPIC_BY_ID.get(id)!.title}
              </Button>
            ))}
          </>
        )}
      </Card>

      {questions.length > 0 && <QuestionReviewList questions={questions} />}
    </Screen>
  );
}
