import { useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { Button, EmptyState } from '@/ui';
import type { StudyBlock } from './studyBlock';

/** Aviso de que algo está en pausa mientras hay una evaluación a medias (ver `studyBlock`). */
export function StudyBlocked({ block }: { block: StudyBlock }) {
  const navigate = useNavigate();
  return (
    <EmptyState
      icon={<Lock size={28} aria-hidden={true} />}
      title={block.title}
      text={block.text}
      action={<Button onClick={() => navigate(block.href)}>{block.cta}</Button>}
    />
  );
}
