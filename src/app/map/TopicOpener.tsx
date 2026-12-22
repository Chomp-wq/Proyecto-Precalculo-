/** Abre un tema desde el mapa: lección, o una hoja que explica qué falta cuando no se puede abrir. */
import { useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { TOPIC_BY_ID } from '@/curriculum/curriculum';
import { GitBranch } from 'lucide-react';
import { Button, Sheet } from '@/ui';
import { useSnapshot } from '../engine';
import { StateIcon, TopicRow } from '../home/StateIcon';
import { STATE_LABEL, goalScope, isDone, isOpenable, missingPrereqs, topicHref, uiState, unitTitle } from '../home/topicState';
import shared from '../home/shared.module.css';
import s from './map.module.css';

export interface TopicOpener {
  open: (id: string) => void;
  /** Colócalo una vez en la pantalla. */
  sheet: ReactNode;
  /** ¿Pertenece a la meta (o es prerrequisito)? */
  inScope: (id: string) => boolean;
}

export function useTopicOpener(): TopicOpener {
  const snap = useSnapshot();
  const navigate = useNavigate();
  const [target, setTarget] = useState<string | null>(null);
  const scope = useMemo(() => goalScope(snap.goal), [snap.goal]);
  const inScope = (id: string) => scope.has(id);

  const open = (id: string) => {
    const st = uiState(snap, id);
    if (isOpenable(st) && (inScope(id) || isDone(st))) navigate(topicHref(id));
    else setTarget(id);
  };

  const topic = target ? TOPIC_BY_ID.get(target) : undefined;
  const close = () => setTarget(null);
  const routeTo = (id: string) => {
    const t = TOPIC_BY_ID.get(id);
    if (!t) return;
    close();
    navigate(`/ruta/${t.unit}/${t.slug}`);
  };
  let body: ReactNode = null;
  if (topic) {
    const st = uiState(snap, topic.id);
    if (st === 'unavailable') {
      body = (
        <>
          <p className={s.sheetText}>
            Este tema estará disponible próximamente. No bloquea tu avance: puedes seguir con los demás.
          </p>
          <Button variant="secondary" block onClick={close}>
            Entendido
          </Button>
        </>
      );
    } else if (!inScope(topic.id)) {
      body = (
        <>
          <p className={s.sheetText}>
            Este tema es de un curso que no está en tu meta, por eso aquí solo puedes verlo. Si quieres estudiarlo, agrega el curso a tu meta; tu avance no se pierde.
          </p>
          <Button
            block
            onClick={() => {
              close();
              navigate('/ajustes/meta');
            }}
          >
            Cambiar mi meta
          </Button>
        </>
      );
    } else {
      const missing = missingPrereqs(snap, topic.id);
      body = (
        <>
          <p className={s.sheetText}>
            {missing.length > 0
              ? 'Para desbloquearlo, primero necesitas aprender estos temas:'
              : 'Se desbloquea cuando termines los temas anteriores de la unidad.'}
          </p>
          {missing.length > 0 && (
            <div className={shared.list} style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius-card)' }}>
              {missing.map((id) => {
                const p = TOPIC_BY_ID.get(id)!;
                const ps = uiState(snap, id);
                return (
                  <TopicRow
                    key={id}
                    state={ps}
                    title={p.title}
                    subtitle={`${unitTitle(p.unit)} · ${isOpenable(ps) ? 'Puedes empezar ahora' : ps === 'locked' ? 'Ver qué le falta' : STATE_LABEL[ps]}`}
                    dim={!isOpenable(ps)}
                    onClick={() => {
                      if (isOpenable(ps)) {
                        close();
                        navigate(topicHref(id));
                      } else setTarget(id);
                    }}
                  />
                );
              })}
            </div>
          )}
          <Button variant="secondary" block icon={<GitBranch size={18} aria-hidden={true} />} onClick={() => routeTo(topic.id)}>
            Ver toda la ruta hasta aquí
          </Button>
        </>
      );
    }
  }

  const sheet = (
    <Sheet open={!!topic} onClose={close} title={topic ? topic.title : undefined}>
      {topic && (
        <div className={s.sheetBody}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <StateIcon state={uiState(snap, topic.id)} />
            <span className={s.muted}>
              {STATE_LABEL[uiState(snap, topic.id)]} · {unitTitle(topic.unit)}
            </span>
          </span>
          {body}
        </div>
      )}
    </Sheet>
  );
  return { open, sheet, inScope };
}
