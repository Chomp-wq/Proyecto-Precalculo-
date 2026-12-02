import { Construction } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { EmptyState } from '@/ui';

/** Marcador de posición para pantallas que completará otro agente. */
export function Placeholder({ name }: { name: string }) {
  const params = useParams();
  const extra = Object.entries(params)
    .map(([k, v]) => `${k}: ${v}`)
    .join(' · ');
  return (
    <EmptyState
      icon={<Construction size={28} aria-hidden={true} />}
      title={name}
      text={extra ? `Pantalla en construcción (${extra}).` : 'Pantalla en construcción.'}
    />
  );
}
