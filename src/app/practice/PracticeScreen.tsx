import { SearchX } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, EmptyState } from '@/ui';
import { useTopicMeta } from '../engine';
import { StateScreen } from './FullScreen';
import { PracticeRunner } from './PracticeRunner';

/** Práctica de un tema: `/practica/:unitId/:slug`. */
export function PracticeRoute() {
  const { unitId, slug } = useParams();
  const navigate = useNavigate();
  const id = `${unitId}/${slug}`;
  const meta = useTopicMeta(id);
  if (!meta) {
    return (
      <StateScreen title="Práctica">
        <EmptyState
          icon={<SearchX size={28} aria-hidden={true} />}
          title="No encontramos este tema"
          text="Vuelve al mapa para elegir otro."
          action={<Button onClick={() => navigate('/mapa')}>Ir al mapa</Button>}
        />
      </StateScreen>
    );
  }
  return <PracticeRunner key={id} topicId={id} />;
}
