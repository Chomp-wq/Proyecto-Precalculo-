import { useNavigate } from 'react-router-dom';
import { Badge, Card } from '@/ui';
import { useSnapshot } from '../engine';
import { daysLeftText, STATUS_LABEL, STATUS_TONE } from './examText';
import s from './exam.module.css';

/** Tarjeta del examen que se prepara, para Inicio (no dibuja nada si no hay examen). */
export function ExamCard() {
  const exam = useSnapshot().exam;
  const navigate = useNavigate();
  if (!exam) return null;
  const { done, target } = exam.today;
  return (
    <Card onClick={() => navigate('/examen')} className={s.card}>
      <span className={s.row}>
        <span className={s.h3}>{exam.name}</span>
        <Badge tone={STATUS_TONE[exam.status]}>{STATUS_LABEL[exam.status]}</Badge>
      </span>
      <span className={s.row}>
        <span>{daysLeftText(exam.daysLeft)}</span>
        {exam.status !== 'past' && exam.status !== 'ready' && target > 0 && (
          <span className={s.muted}>
            Hoy: {done} de {target} {target === 1 ? 'tema' : 'temas'}
          </span>
        )}
      </span>
    </Card>
  );
}
