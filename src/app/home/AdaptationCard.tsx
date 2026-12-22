import { useNavigate } from 'react-router-dom';
import { Button, Card, useToast } from '@/ui';
import { useEngine, useSnapshot } from '../engine';
import { UNDONE_TEXT } from '../profile/adaptText';
import s from './home.module.css';

/** Aviso en Inicio del cambio más reciente sin ver: se entiende, se deshace o se consulta. */
export function AdaptationCard() {
  const engine = useEngine();
  const { adapt } = useSnapshot();
  const navigate = useNavigate();
  const toast = useToast();
  const n = adapt.unseen;
  if (!n) return null;
  return (
    <Card className={s.notice} aria-labelledby="home-adapt">
      <h2 id="home-adapt" className={s.h2}>
        {n.kind === 'habit-solved' ? 'Un logro tuyo' : n.kind === 'habit' ? 'Algo que noté' : 'Hice un cambio para ti'}
      </h2>
      <p>{n.text}</p>
      <div className={s.actions}>
        <Button variant="secondary" onClick={() => engine.seeAdaptation(n.id)}>
          Entendido
        </Button>
        {n.undoable && (
          <Button
            variant="ghost"
            onClick={() => {
              engine.undoAdaptation(n.id);
              toast.show(UNDONE_TEXT, 'success');
            }}
          >
            Prefiero como antes
          </Button>
        )}
        <Button
          variant="ghost"
          onClick={() => {
            engine.seeAdaptation(n.id);
            navigate('/perfil/adaptacion');
          }}
        >
          Ver más
        </Button>
      </div>
    </Card>
  );
}
