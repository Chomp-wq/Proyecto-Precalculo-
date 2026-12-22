/** Botón para instalar la voz en español cuando el teléfono no la trae. */
import { useEffect, useState } from 'react';
import * as tts from '@/platform/tts';
import { Button } from '@/ui';
import s from './profile.module.css';

// Funciones nuevas de la voz: se usan solo si la plataforma las tiene.
const voice = () => tts as unknown as { hasSpanishVoice?: () => Promise<boolean>; openVoiceInstall?: () => Promise<unknown> };

export function VoiceInstall() {
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    let alive = true;
    const check = () => {
      void voice()
        .hasSpanishVoice?.()
        .then(
          (has) => alive && setMissing(!has),
          () => {},
        );
    };
    check();
    // Al volver de instalarla se vuelve a preguntar.
    document.addEventListener('visibilitychange', check);
    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', check);
    };
  }, []);
  if (!missing || !voice().openVoiceInstall) return null;
  return (
    <>
      <span className={s.muted}>Tu teléfono no tiene una voz en español instalada.</span>
      <Button variant="secondary" onClick={() => void voice().openVoiceInstall?.()}>
        Instalar voz en español
      </Button>
    </>
  );
}
