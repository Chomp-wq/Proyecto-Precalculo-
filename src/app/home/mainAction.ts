/** Decide la «tarjeta principal» de Inicio a partir del estado del motor (función pura). */
import type { EngineSnapshot } from '@/core/engine';
import { TOPIC_BY_ID } from '@/curriculum/curriculum';
import { topicHref, uiState, unitTitle } from './topicState';

export type MainAction =
  | { kind: 'mock'; title: string; why: string; cta: string; href: string }
  | { kind: 'placement'; title: string; why: string; cta: string; href: string }
  | { kind: 'check'; title: string; why: string; cta: string; href: string }
  | { kind: 'review'; title: string; why: string; cta: string; href: string }
  | {
      kind: 'continue' | 'next';
      topicId: string;
      title: string;
      unit: string;
      why: string;
      cta: string;
      href: string;
      /** Duración estimada con el ritmo de la persona (si está en el plan). */
      minutes?: number;
      /** El motor propone un rodeo en vez de insistir en el tema atorado. */
      detour?: 'reinforce' | 'change-of-air';
      /** Tema atorado (o a medias, si el examen pide otro), para quien quiera seguir con él. */
      stuck?: { topicId: string; title: string; href: string };
    }
  | { kind: 'empty'; complete: boolean };

type Input = Pick<
  EngineSnapshot,
  'needsPlacement' | 'knowledgeCheck' | 'continueLearning' | 'next' | 'nextReason' | 'plan' | 'status' | 'available' | 'goalProgress' | 'placement' | 'mockInProgress' | 'reviewInProgress'
>;

export function mainAction(snap: Input): MainAction {
  // Lo que está a medias, en el orden del motor: evaluación inicial, comprobación, simulacro y repaso.
  const started = snap.placement.state === 'active' || snap.placement.state === 'suspended';
  // El simulacro va antes que todo lo demás: su reloj sigue corriendo y deja en pausa lecciones y formulario.
  if (snap.mockInProgress && !started && !snap.knowledgeCheck.inProgress) {
    return {
      kind: 'mock',
      title: 'Tienes un simulacro a medias',
      why: 'Si tiene reloj, sigue corriendo. Mientras no lo termines, las lecciones y el formulario quedan en pausa.',
      cta: 'Volver al simulacro',
      href: '/examen/simulacro',
    };
  }
  if (started || (snap.needsPlacement && !snap.knowledgeCheck.inProgress)) {
    return {
      kind: 'placement',
      title: started ? 'Continúa tu evaluación inicial' : 'Haz tu evaluación inicial',
      why: 'Así sabemos qué ya dominas y no repites temas. No hay calificación: solo nos ayuda a ubicarte.',
      cta: started ? 'Continuar evaluación' : 'Empezar evaluación',
      href: '/evaluacion',
    };
  }
  if (snap.knowledgeCheck.mandatory || snap.knowledgeCheck.inProgress) {
    const n = snap.knowledgeCheck.learnedSince;
    const days = snap.knowledgeCheck.daysSince;
    const why =
      snap.knowledgeCheck.reason === 'tamper' || (n === 0 && days === 0)
        ? 'Antes de seguir con temas nuevos, unas preguntas confirman que lo aprendido sigue firme.'
        : snap.knowledgeCheck.reason === 'days' || n === 0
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
  if (snap.reviewInProgress) {
    return {
      kind: 'review',
      title: 'Tienes un repaso a medias',
      why: 'Mientras no lo termines, las lecciones y el formulario quedan en pausa.',
      cta: 'Seguir el repaso',
      href: '/repaso',
    };
  }
  const first = snap.continueLearning[0]?.id;
  const cont = first ? TOPIC_BY_ID.get(first) : undefined;
  const next = snap.next ? TOPIC_BY_ID.get(snap.next) : undefined;
  const reason = next ? snap.nextReason : null;
  const detour = reason && (reason.kind === 'reinforce' || reason.kind === 'change-of-air') ? reason.kind : undefined;
  const minutes = (id: string) => snap.plan.flatMap((p) => (p.kind === 'topic' && p.topicId === id ? [p.minutes] : []))[0];

  // Con un examen a la vista, su tema va antes que el que quedó a medias (queda como segunda opción).
  const examFirst = reason?.kind === 'exam' && next?.id !== cont?.id;
  if (cont && !detour && !examFirst) {
    return {
      kind: 'continue',
      topicId: cont.id,
      title: cont.title,
      unit: unitTitle(cont.unit),
      why: reason && next?.id === cont.id ? reason.why : 'Lo dejaste a medias. Retómalo donde te quedaste.',
      cta: 'Continuar',
      href: topicHref(cont.id),
      minutes: minutes(cont.id),
    };
  }
  if (next) {
    const st = uiState(snap, next.id);
    const fallback =
      st === 'review'
        ? 'Es momento de reaprenderlo: ya lo habías visto y conviene reforzarlo.'
        : next.prereqs.length > 0
          ? 'Ya dominas lo que necesitas para este tema y es el que más te acerca a tu meta.'
          : 'Es un buen punto de partida y te acerca a tu meta.';
    const cta =
      st === 'review' ? 'Reaprender' : st === 'learning' ? 'Continuar' : detour && (st === 'learned' || st === 'mastered') ? 'Reforzar' : 'Empezar';
    return {
      kind: 'next',
      topicId: next.id,
      title: next.title,
      unit: unitTitle(next.unit),
      why: reason?.why ?? fallback,
      cta,
      href: topicHref(next.id),
      minutes: minutes(next.id),
      detour,
      stuck: (detour || examFirst) && cont && cont.id !== next.id ? { topicId: cont.id, title: cont.title, href: topicHref(cont.id) } : undefined,
    };
  }
  return { kind: 'empty', complete: snap.goalProgress.total > 0 && snap.goalProgress.pct >= 100 };
}
