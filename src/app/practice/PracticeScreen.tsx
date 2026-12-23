import { SearchX } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, EmptyState } from '@/ui';
import { useSnapshot, useTopicMeta } from '../engine';
import { StudyBlocked } from '../StudyBlocked';
import { studyBlock } from '../studyBlock';
import { StateScreen } from './FullScreen';
import { PracticeRunner } from './PracticeRunner';

/** Práctica de un tema: `/practica/:unitId/:slug`. */
export function PracticeRoute() {
  const { unitId, slug } = useParams();
  const navigate = useNavigate();
  const id = `${unitId}/${slug}`;
  const meta = useTopicMeta(id);
  const block = studyBlock(useSnapshot(), 'la práctica');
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
  // La práctica trae la hoja de la lección: en pausa mientras haya una evaluación a medias.
  if (block) {
    return (
      <StateScreen title="Práctica">
        <StudyBlocked block={block} />
      </StateScreen>
    );
  }
  return <PracticeRunner key={id} topicId={id} />;
}
