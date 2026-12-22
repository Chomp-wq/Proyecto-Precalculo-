import { Award, Flame } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Feel } from '@/core/engine';
import { Button } from '@/ui';
import { lessonPath } from '../lesson/status';
import { TapGuard } from '../problem';
import { TOPIC_BY_ID } from '@/curriculum/curriculum';
import s from './practice.module.css';

export interface LearnedViewProps {
  title: string;
  /** Lo resolvió con la vía rápida: ya sabía el tema. */
  fastTrack: boolean;
  /** El tema ya estaba aprendido (práctica de repaso o consulta). */
  reaffirm: boolean;
  unlocked: string[];
  nextId: string | null;
  onNext: () => void;
  onHome: () => void;
  onChallenge: () => void;
  onRate: (feel: Feel) => void;
}

const FEELS: { feel: Feel; label: string; after: string }[] = [
  { feel: 'easy', label: 'Fácil', after: 'Lo repasaremos un poco después.' },
  { feel: 'ok', label: 'Justo', after: 'El repaso queda en su fecha normal.' },
  { feel: 'hard', label: 'Difícil', after: 'Lo repasaremos mañana.' },
];

/** Pregunta opcional de un toque; se puede cambiar. */
function FeelQuestion({ onRate }: { onRate: (feel: Feel) => void }) {
  const [feel, setFeel] = useState<Feel | null>(null);
  return (
    <div className={s.feel} role="group" aria-label="¿Cómo se te hizo?">
      <strong>¿Cómo se te hizo?</strong>
      <div className={s.feelRow}>
        {FEELS.map((f) => (
          <Button
            key={f.feel}
            variant={feel === f.feel ? 'primary' : 'secondary'}
            aria-pressed={feel === f.feel}
            onClick={() => {
              setFeel(f.feel);
              onRate(f.feel);
            }}
          >
            {f.label}
          </Button>
        ))}
      </div>
      <span className={s.muted} role="status">
        {FEELS.find((f) => f.feel === feel)?.after}
      </span>
    </div>
  );
}

/** Pantalla de logro, sobria: qué se aprendió y qué sigue. */
export function LearnedView({ title, fastTrack, reaffirm, unlocked, nextId, onNext, onHome, onChallenge, onRate }: LearnedViewProps) {
  const heading = reaffirm ? 'Tema reafirmado' : fastTrack ? 'Ya lo sabías' : 'Tema aprendido';
  const text = reaffirm
    ? `Confirmaste que dominas «${title}».`
    : fastTrack
      ? `Resolviste «${title}» con seguridad desde el principio, así que lo damos por aprendido.`
      : `Aprendiste «${title}». Lo repasaremos más adelante para que no se te olvide.`;
  return (
    <TapGuard>
      <div className={s.achieve} role="status">
        <div className={s.medal}>
          <Award size={36} aria-hidden={true} />
        </div>
        <h2 className={s.achieveTitle}>{heading}</h2>
        <p className={s.achieveText}>{text}</p>
        {unlocked.length > 0 && (
          <section className={s.unlocked} aria-label="Temas desbloqueados">
            <strong>{unlocked.length === 1 ? 'Se desbloqueó un tema' : `Se desbloquearon ${unlocked.length} temas`}</strong>
            <ul>
              {unlocked.slice(0, 6).map((id) => (
                <li key={id}>
                  <Link to={lessonPath(id)}>{TOPIC_BY_ID.get(id)?.title ?? id}</Link>
                </li>
              ))}
            </ul>
            {unlocked.length > 6 && <span className={s.muted}>y {unlocked.length - 6} más</span>}
          </section>
        )}
        {!reaffirm && <FeelQuestion onRate={onRate} />}
        <div className={s.btnCol}>
          {nextId && (
            <Button size="lg" block onClick={onNext}>
              Siguiente tema
            </Button>
          )}
          <Button size="lg" block variant={nextId ? 'secondary' : 'primary'} onClick={onHome}>
            Volver al inicio
          </Button>
          <Button block variant="ghost" icon={<Flame size={18} aria-hidden={true} />} onClick={onChallenge}>
            Modo reto
          </Button>
          <span className={s.muted}>El modo reto trae ejercicios de nivel 3. Es opcional y no afecta tu dominio.</span>
        </div>
      </div>
    </TapGuard>
  );
}
