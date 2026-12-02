import { useMemo } from 'react';
import type { LessonPlan, Stage } from '@/core/engine';
import type { TopicContent } from '@/core/types';
import { Sheet } from '@/ui';
import { useLessonFlow } from './flow';
import { buildItems } from './items';
import { LessonBody } from './LessonBody';

export interface LessonSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  topicId: string;
  content: TopicContent;
  plan: LessonPlan;
  /** Solo estas etapas (por ejemplo, el bloque secundario tras el primer fallo). */
  stages?: Stage[];
}

function SheetBody({ topicId, content, plan, stages }: Omit<LessonSheetProps, 'open' | 'onClose' | 'title'>) {
  const items = useMemo(() => buildItems(plan, content.lesson, stages ?? plan.stages, !stages), [plan, content, stages]);
  const flow = useLessonFlow(items, false);
  return <LessonBody topicId={topicId} content={content} plan={plan} flow={flow} embedded allOpen={!!stages} />;
}

/** La lección en una hoja inferior: se consulta sin perder el ejercicio. */
export function LessonSheet({ open, onClose, title, ...rest }: LessonSheetProps) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      {open && <SheetBody {...rest} />}
    </Sheet>
  );
}
