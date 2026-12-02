/** Decide la «tarjeta principal» de Inicio a partir del estado del motor (función pura). */
import type { EngineSnapshot } from '@/core/engine';
import { TOPIC_BY_ID } from '@/curriculum/curriculum';
import { topicHref, uiState, unitTitle } from './topicState';

export type MainAction =
  | { kind: 'placement'; title: string; why: string; cta: string; href: string }
  | { kind: 'check'; title: string; why: string; cta: string; href: string }
  | { kind: 'continue' | 'next'; topicId: string; title: string; unit: string; why: string; cta: string; href: string }
  | { kind: 'empty'; complete: boolean };

type Input = Pick<
  EngineSnapshot,
  'needsPlacement' | 'knowledgeCheck' | 'continueLearning' | 'next' | 'status' | 'available' | 'goalProgress' | 'placement'
>;

export function mainAction(snap: Input): MainAction {
  if (snap.needsPlacement) {
    const started = snap.placement.state === 'active' || snap.placement.state === 'suspended';
    return {
      kind: 'placement',
      title: started ? 'Continúa tu evaluación inicial' : 'Haz tu evaluación inicial',
      why: 'Así sabemos qué ya dominas y no repites temas. No hay calificación: solo nos ayuda a ubicarte.',
      cta: started ? 'Continuar evaluación' : 'Empezar evaluación',
      href: '/evaluacion',
    };
  }
  if (snap.knowledgeCheck.mandatory) {
    const n = snap.knowledgeCheck.learnedSince;
    const days = snap.knowledgeCheck.daysSince;
    const why =
      snap.knowledgeCheck.reason === 'days' || (n === 0 && days > 0)
        ? `Pasaron ${days} ${days === 1 ? 'día' : 'días'} desde tu última comprobación. Unas preguntas confirman que lo aprendido sigue firme antes de avanzar.`
        : `Aprendiste ${n} ${n === 1 ? 'tema' : 'temas'} desde la última comprobación. Unas preguntas confirman que lo aprendido sigue firme antes de seguir con temas nuevos.`;
    return {
      kind: 'check',
      title: snap.knowledgeCheck.inProgress ? 'Continúa tu comprobación' : 'Toca una comprobación de conocimiento',
      why,
      cta: snap.knowledgeCheck.inProgress ? 'Continuar comprobación' : 'Empezar comprobación',
      href: '/comprobacion',
    };
  }
  const cont = snap.continueLearning[0]?.id;
  if (cont && TOPIC_BY_ID.has(cont)) {
    const t = TOPIC_BY_ID.get(cont)!;
    return {
      kind: 'continue',
      topicId: cont,
      title: t.title,
      unit: unitTitle(t.unit),
      why: 'Lo dejaste a medias. Retómalo donde te quedaste.',
      cta: 'Continuar',
      href: topicHref(cont),
    };
  }
  const next = snap.next;
  if (next && TOPIC_BY_ID.has(next)) {
    const t = TOPIC_BY_ID.get(next)!;
    const st = uiState(snap, next);
    return {
      kind: 'next',
      topicId: next,
      title: t.title,
      unit: unitTitle(t.unit),
      why:
        st === 'review'
          ? 'Es momento de reaprenderlo: ya lo habías visto y conviene reforzarlo.'
          : t.prereqs.length > 0
            ? 'Ya dominas lo que necesitas para este tema y es el que más te acerca a tu meta.'
            : 'Es un buen punto de partida y te acerca a tu meta.',
      cta: st === 'review' ? 'Reaprender' : 'Empezar',
      href: topicHref(next),
    };
  }
  return { kind: 'empty', complete: snap.goalProgress.total > 0 && snap.goalProgress.pct >= 100 };
}
