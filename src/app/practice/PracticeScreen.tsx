import { useParams } from 'react-router-dom';
import { EmptyState } from '@/ui';
import { useTopicMeta } from '../engine';
import { PracticeRunner } from './PracticeRunner';

/** Práctica de un tema: `/practica/:unitId/:slug`. */
export function PracticeRoute() {
  const { unitId, slug } = useParams();
  const id = `${unitId}/${slug}`;
  const meta = useTopicMeta(id);
  if (!meta) return <EmptyState title="No encontramos este tema" text="Vuelve al mapa para elegir otro." />;
  return <PracticeRunner key={id} topicId={id} />;
}
