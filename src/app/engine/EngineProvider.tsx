/**
 * Proveedor del motor de aprendizaje para React.
 *
 *   <EngineProvider>…</EngineProvider>            // crea el motor con dependencias reales
 *   <EngineProvider engine={fake}>…</EngineProvider>   // pruebas: motor ya construido
 *
 * Hooks: `useEngine()`, `useSnapshot()`, `useTopicMeta(id)`, `useTopicContent(id)`, `useTrustedNow()`.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { createEngine, DamagedSaveError, recoverDamaged, type Engine, type EngineDeps, type EngineSnapshot } from '@/core/engine';
import { createRng } from '@/core/gen';
import * as math from '@/core/math';
import type { TopicContent, TopicMeta } from '@/core/types';
import { TOPIC_BY_ID } from '@/curriculum/curriculum';
import { hasTopicContent, loadTopic } from '@/content/registry';
import { onAppHidden, onAppVisible } from '@/platform/lifecycle';
import { syncReminders } from '@/platform/reminder';
import { storage } from '@/platform/storage';
import { Button, EmptyState, Spinner } from '@/ui';
import { restrictGoalToRelease } from './releaseGoal';
import { DamagedScreen } from './DamagedScreen';
import { watchDeviceSettings } from './deviceSettings';
import { exposeForE2E } from './e2eHook';
import { reminderFacts } from '../safety/reminderFacts';
import { createTrustedClock, type TrustedClock } from './trustedClock';
import s from './engine.module.css';

interface EngineCtx {
  engine: Engine;
  clock: TrustedClock | null;
}

const Ctx = createContext<EngineCtx | null>(null);

async function appDeps(): Promise<{ deps: EngineDeps; clock: TrustedClock }> {
  const clock = await createTrustedClock({ storage });
  const deps: EngineDeps = {
    storage,
    content: { loadTopic, hasTopic: hasTopicContent },
    check: math.checkAnswer,
    // `checkProblem` (diagnóstico del error) lo exporta el motor matemático; sin él se usa `check`.
    checkProblem: math.checkProblem,
    createRng,
    entropy: Math.random,
    now: clock.now,
    uptime: clock.uptime,
    clockSkew: () => clock.skew(),
    resync: clock.resync,
  };
  return { deps, clock };
}

/** Lo que se hace con todo motor recién creado. */
function prepared(engine: Engine, clock: TrustedClock): { engine: Engine; clock: TrustedClock } {
  // Una meta guardada con cursos que esta versión no incluye (p. ej. de una compilación de desarrollo) se recorta.
  restrictGoalToRelease(engine);
  return { engine, clock };
}

/** Construye el motor con las dependencias reales de la app. */
export async function createAppEngine(): Promise<{ engine: Engine; clock: TrustedClock }> {
  const { deps, clock } = await appDeps();
  return prepared(await createEngine(deps), clock);
}

type Boot =
  | { state: 'loading' }
  | { state: 'error'; message: string }
  | { state: 'damaged' }
  | { state: 'ready'; value: EngineCtx };

export interface EngineProviderProps {
  children: ReactNode;
  /** Pruebas: usa este motor en lugar de crear uno. */
  engine?: Engine;
}

export function EngineProvider({ children, engine: given }: EngineProviderProps) {
  const [attempt, setAttempt] = useState(0);
  const [boot, setBoot] = useState<Boot>(() =>
    given ? { state: 'ready', value: { engine: given, clock: null } } : { state: 'loading' },
  );

  useEffect(() => {
    if (given) return;
    let alive = true;
    setBoot({ state: 'loading' });
    createAppEngine().then(
      (v) => {
        if (!alive) return;
        exposeForE2E(v.engine);
        setBoot({ state: 'ready', value: v });
      },
      (e: unknown) => {
        if (!alive) return;
        setBoot(e instanceof DamagedSaveError ? { state: 'damaged' } : { state: 'error', message: e instanceof Error ? e.message : String(e) });
      },
    );
    return () => {
      alive = false;
    };
  }, [given, attempt]);

  const ready = boot.state === 'ready' ? boot.value : null;

  // Accesibilidad y recordatorio: el ajuste guardado en el motor manda (p. ej. tras importar un respaldo o deshacerlo).
  useEffect(() => {
    if (!ready) return;
    const { engine, clock } = ready;
    if (typeof engine.getSetting !== 'function') return;
    return watchDeviceSettings(engine, (settings) => {
      void syncReminders(settings, reminderFacts(engine, clock ? clock.now() : Date.now()), Date.now()).catch(() => {});
    });
  }, [ready]);

  // Ciclo de vida: al volver a primer plano se revisa el paso del tiempo; al ocultarse se guarda todo.
  useEffect(() => {
    if (!ready) return;
    const { engine, clock } = ready;
    const offVisible = onAppVisible(() => {
      void (clock ? clock.refresh() : Promise.resolve()).then(() => engine.tick());
    });
    const offHidden = onAppHidden(() => {
      engine.reportAppHidden();
      void engine.flush();
      void clock?.persist();
    });
    return () => {
      offVisible();
      offHidden();
    };
  }, [ready]);

  if (boot.state === 'loading') {
    return (
      <div className={s.boot} role="status" aria-live="polite">
        <Spinner size={36} label="Preparando Dominio" />
        <p className={s.bootText}>Preparando tu espacio de estudio…</p>
      </div>
    );
  }
  if (boot.state === 'damaged') {
    return (
      <DamagedScreen
        onRetry={() => setAttempt((n) => n + 1)}
        onRecover={async (code) => {
          const { deps, clock } = await appDeps();
          const r = await recoverDamaged(deps, code);
          if (!r.ok) return r.message;
          const value = prepared(r.engine, clock);
          exposeForE2E(value.engine);
          setBoot({ state: 'ready', value });
          return null;
        }}
      />
    );
  }
  if (boot.state === 'error') {
    return (
      <div className={s.boot}>
        <EmptyState
          title="No pudimos abrir Dominio"
          text="Tu avance no se perdió. Revisa que haya espacio en el teléfono e inténtalo otra vez."
          action={<Button onClick={() => setAttempt((n) => n + 1)}>Reintentar</Button>}
        />
        <p className={s.bootDetail}>{boot.message}</p>
      </div>
    );
  }
  return <Ctx.Provider value={boot.value}>{children}</Ctx.Provider>;
}

function useCtx(): EngineCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error('useEngine debe usarse dentro de <EngineProvider>.');
  return c;
}

/** El motor de aprendizaje (estable durante toda la vida de la app). */
export function useEngine(): Engine {
  return useCtx().engine;
}

/** Estado observable del motor; el componente se vuelve a dibujar cuando algo cambia. */
export function useSnapshot(): EngineSnapshot {
  const engine = useEngine();
  // `subscribe`/`getSnapshot` del motor son métodos de clase que usan `this`: hay que enlazarlos.
  const subscribe = useCallback((l: () => void) => engine.subscribe(l), [engine]);
  const get = useCallback(() => engine.getSnapshot(), [engine]);
  return useSyncExternalStore(subscribe, get);
}

/** Hora de confianza (ms) del motor: úsala para comparar contra `resumeAfter`, `due`, etc. */
export function useTrustedNow(): () => number {
  const { clock } = useCtx();
  return useMemo(() => (clock ? () => clock.now() : () => Date.now()), [clock]);
}

/** Datos del currículo (título, meta, prerrequisitos) de un tema; `undefined` si el id no existe. */
export function useTopicMeta(id: string | undefined): TopicMeta | undefined {
  return id ? TOPIC_BY_ID.get(id) : undefined;
}

export type TopicContentState =
  | { status: 'loading' }
  | { status: 'ready'; content: TopicContent }
  | { status: 'error'; error: Error; retry: () => void };

/** Carga perezosa del contenido de un tema (lección y generador). */
export function useTopicContent(id: string | undefined): TopicContentState {
  const [tick, setTick] = useState(0);
  const [st, setSt] = useState<{ key: string; value: TopicContentState } | null>(null);
  const retryRef = useRef<() => void>(() => undefined);
  retryRef.current = () => setTick((n) => n + 1);
  const retry = useCallback(() => retryRef.current(), []);
  const key = `${id ?? ''}#${tick}`;

  useEffect(() => {
    if (!id) return;
    let alive = true;
    loadTopic(id).then(
      (content) => alive && setSt({ key, value: { status: 'ready', content } }),
      (e: unknown) =>
        alive && setSt({ key, value: { status: 'error', error: e instanceof Error ? e : new Error(String(e)), retry } }),
    );
    return () => {
      alive = false;
    };
  }, [id, key, retry]);

  if (!id) return { status: 'error', error: new Error('Tema no indicado'), retry };
  return st && st.key === key ? st.value : { status: 'loading' };
}
