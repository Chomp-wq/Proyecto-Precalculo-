/** Pantallas del recorrido inicial conectadas al motor. */
import { useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { CourseId } from '@/core/types';
import { MODALITIES, type StyleAnswers, type StyleResult } from '@/curriculum/styleTest';
import { useEngine, useSnapshot } from './engine';
import { markCoursesSeen } from './release/newCourses';
import { UndoCard } from './safety/UndoCard';
import { GoalScreen, type GoalMode } from './screens/GoalScreen';
import { StyleResultScreen } from './screens/StyleResultScreen';
import { StyleTestScreen } from './screens/StyleTestScreen';
import { WelcomeScreen } from './screens/WelcomeScreen';

/** Estado de navegación para distinguir «repetir desde el resultado» (recorrido inicial) de «repetir desde el perfil». */
export interface StyleNavState {
  onboarding?: boolean;
}

export function WelcomeRoute() {
  const engine = useEngine();
  const navigate = useNavigate();
  return (
    <WelcomeScreen
      onStart={() => {
        engine.acceptPledge();
        navigate('/estilo', { replace: true });
      }}
    />
  );
}

/** Cuestionario a medias, para retomarlo si Android cierra la app. */
const STYLE_DRAFT = 'styleDraft';
type StyleDraft = { answers: StyleAnswers; index: number };

export function StyleRoute() {
  const engine = useEngine();
  const snap = useSnapshot();
  const navigate = useNavigate();
  const location = useLocation();
  // Se decide al montar: al terminar, `needsStyleTest` ya habrá cambiado.
  const first = useRef({
    retake: !snap.needsStyleTest,
    onboarding: snap.needsStyleTest || snap.needsGoal || !!(location.state as StyleNavState | null)?.onboarding,
  });
  const { retake, onboarding } = first.current;
  const [draft] = useState(() => engine.getSetting<StyleDraft>(STYLE_DRAFT));
  return (
    <StyleTestScreen
      onExit={retake ? () => navigate(-1) : undefined}
      initialAnswers={draft?.answers}
      initialIndex={draft?.index}
      onProgress={(answers, index) => engine.setSetting(STYLE_DRAFT, { answers, index } satisfies StyleDraft)}
      onComplete={(result) => {
        engine.setSetting(STYLE_DRAFT, undefined);
        engine.setStyleResult(result);
        navigate(onboarding ? '/estilo/resultado' : '/perfil', { replace: true });
      }}
    />
  );
}

/** Reconstruye el resultado del cuestionario a partir del perfil guardado en el motor. */
function resultFromProfile(p: ReturnType<typeof useSnapshot>['profile']): StyleResult {
  const ranking = [...MODALITIES].sort((a, b) => p.declared[b] - p.declared[a]);
  return {
    declared: p.declared,
    approach: p.approach,
    pacing: p.pacing,
    ranking,
    counts: { visual: 0, auditory: 0, reading: 0, kinesthetic: 0 },
  };
}

export function StyleResultRoute() {
  const snap = useSnapshot();
  const navigate = useNavigate();
  return (
    <StyleResultScreen
      result={resultFromProfile(snap.profile)}
      onContinue={() => navigate(snap.needsGoal ? '/meta' : '/inicio')}
      onRetake={() => navigate('/estilo', { state: { onboarding: true } satisfies StyleNavState })}
    />
  );
}

export function GoalRoute() {
  const engine = useEngine();
  const snap = useSnapshot();
  const navigate = useNavigate();
  return (
    <GoalScreen
      notice={<UndoCard only="reset" />}
      initialCourses={snap.goal}
      onBack={() => (snap.goal.length > 0 ? navigate(-1) : navigate('/estilo/resultado'))}
      onSelect={(courses: CourseId[], mode: GoalMode) => {
        engine.setGoal(courses);
        markCoursesSeen(engine);
        const placementOpen = engine.getSnapshot().placement.state !== 'done' && engine.getSnapshot().placement.state !== 'skipped';
        if (mode === 'placement' && placementOpen) {
          navigate('/evaluacion', { replace: true });
        } else {
          if (placementOpen) engine.skipPlacement();
          navigate('/inicio', { replace: true });
        }
      }}
    />
  );
}
