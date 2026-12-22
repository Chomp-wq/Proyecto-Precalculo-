import { Target, Volume2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { APP_VERSION, isCourseEnabled } from '@/config/release';
import { COURSE_BY_ID } from '@/curriculum/curriculum';
import { liveUpdate, NEEDS_APK_TEXT, READY_TEXT, type UpdateStatus } from '@/platform/liveUpdate';
import * as tts from '@/platform/tts';
import type { ThemeMode } from '@/platform/theme';
import { Button, Card, Dialog, SegmentedControl, useToast } from '@/ui';
import { useEngine, useSnapshot } from '../engine';
import { useThemeMode } from '../theme';
import { DailyGoalPicker } from '../home/DailyGoalPicker';
import { AccessibilityCard } from '../profile/AccessibilityCard';
import { BackupCard } from '../profile/BackupCard';
import s from '../profile/profile.module.css';

const RATES = [
  { value: '0.8', label: 'Lenta' },
  { value: '1', label: 'Normal' },
  { value: '1.25', label: 'Rápida' },
];

const LIBS = ['React y React Router (MIT)', 'KaTeX (MIT): composición de fórmulas', 'Capacitor (MIT): empaquetado en Android', 'Lucide (ISC): iconos'];

function statusText(st: UpdateStatus): string {
  switch (st.kind) {
    case 'checking':
      return 'Buscando…';
    case 'uptodate':
      return 'Estás al día';
    case 'downloading':
      return `Descargando ${st.pct} %`;
    case 'ready':
      return READY_TEXT;
    case 'needs-apk':
      return NEEDS_APK_TEXT;
    case 'offline':
      return 'Sin conexión';
    case 'error':
      return 'No se pudo actualizar. Inténtalo más tarde.';
    default:
      return '';
  }
}

/** Versión instalada, búsqueda manual e interruptor de actualizaciones automáticas. */
function UpdatesCard() {
  const [st, setSt] = useState(() => liveUpdate.getState());
  useEffect(() => liveUpdate.subscribe(setSt), []);
  const busy = st.status.kind === 'checking' || st.status.kind === 'downloading';
  return (
    <Card className={s.setting} aria-labelledby="set-upd">
      <h2 id="set-upd" className={s.h2}>
        Actualizaciones
      </h2>
      <span className={s.para}>Versión instalada: {st.installed}</span>
      {st.supported ? (
        <>
          <Button variant="secondary" loading={busy} onClick={() => void liveUpdate.checkNow()}>
            Buscar actualizaciones
          </Button>
          <span className={s.muted} role="status" aria-live="polite">
            {statusText(st.status)}
          </span>
          {st.status.kind === 'needs-apk' && (
            <a className={s.muted} href={st.status.url} target="_blank" rel="noreferrer">
              Abrir la página de descarga
            </a>
          )}
          <label style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 48, cursor: 'pointer' }}>
            <input
              type="checkbox"
              role="switch"
              checked={st.auto}
              onChange={(e) => void liveUpdate.setAuto(e.target.checked)}
              style={{ width: 26, height: 26, flex: 'none', margin: 0, accentColor: 'var(--primary)' }}
            />
            <span className={s.para}>Actualizar automáticamente</span>
          </label>
          <span className={s.muted}>Se descarga solo con internet y se aplica la próxima vez que abras la app. Tu avance no se toca.</span>
        </>
      ) : (
        <span className={s.muted}>Las actualizaciones automáticas funcionan en la app instalada.</span>
      )}
    </Card>
  );
}

/** Ajustes: tema, voz, meta, reinicio de progreso y «Acerca de». */
export function SettingsScreen() {
  const { mode, setMode } = useThemeMode();
  const engine = useEngine();
  const snap = useSnapshot();
  const navigate = useNavigate();
  const toast = useToast();
  const [rate, setRate] = useState(() => {
    const r = Number(engine.getSetting<number>('ttsRate'));
    return RATES.some((x) => Number(x.value) === r) ? String(r) : '1';
  });
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <>
      <Card className={s.setting} aria-labelledby="set-theme">
        <h2 id="set-theme" className={s.h2}>
          Tema
        </h2>
        <SegmentedControl<ThemeMode>
          label="Tema de la interfaz"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'system', label: 'Sistema' },
            { value: 'light', label: 'Claro' },
            { value: 'dark', label: 'Oscuro' },
          ]}
        />
      </Card>

      <AccessibilityCard />

      <Card className={s.setting} aria-labelledby="set-voice">
        <h2 id="set-voice" className={s.h2}>
          Voz
        </h2>
        <SegmentedControl
          label="Velocidad de la narración"
          value={rate}
          onChange={(v) => {
            setRate(v);
            engine.setSetting('ttsRate', Number(v));
          }}
          options={RATES}
        />
        <Button
          variant="secondary"
          icon={<Volume2 size={18} aria-hidden={true} />}
          disabled={!tts.isAvailable()}
          onClick={() => void tts.speak('Así suena la narración de Dominio. Escúchala a esta velocidad.', { rate: Number(rate) })}
        >
          Probar voz
        </Button>
        {!tts.isAvailable() && <span className={s.muted}>Este dispositivo no tiene voz disponible.</span>}
      </Card>

      <Card className={s.setting} aria-labelledby="set-goal">
        <h2 id="set-goal" className={s.h2}>
          Tu meta
        </h2>
        <div className={s.goalList}>
          {snap.goal.filter(isCourseEnabled).map((id) => (
            <span key={id} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
              <Target size={16} aria-hidden={true} /> {COURSE_BY_ID.get(id)?.title}
            </span>
          ))}
        </div>
        <Button variant="secondary" onClick={() => navigate('/ajustes/meta')}>
          Cambiar mi meta
        </Button>
        <span className={s.muted}>Cambiarla no borra tu avance.</span>
      </Card>

      <Card className={s.setting} aria-labelledby="set-daily">
        <h2 id="set-daily" className={s.h2}>
          Meta diaria
        </h2>
        <DailyGoalPicker goal={snap.daily.goal} onChange={(g) => engine.setDailyGoal(g)} />
        <span className={s.muted}>Se muestra en Inicio. Tu racha perdona un día sin practicar por semana.</span>
      </Card>

      <BackupCard />

      <Card className={s.setting} aria-labelledby="set-reset">
        <h2 id="set-reset" className={s.h2}>
          Reiniciar el progreso
        </h2>
        <p className={s.para}>Borra lo aprendido y tu meta para empezar de cero. Conserva tu cuestionario de estilo, tus apuntes y tus ajustes.</p>
        <Button variant="danger" onClick={() => setConfirmReset(true)}>
          Reiniciar mi progreso
        </Button>
      </Card>

      <UpdatesCard />

      <Card className={s.setting} aria-labelledby="set-about">
        <h2 id="set-about" className={s.h2}>
          Acerca de
        </h2>
        <span className={s.para}>Dominio, versión {APP_VERSION}</span>
        <p className={s.para}>Tus datos se quedan en tu dispositivo: Dominio no tiene servidor ni cuentas.</p>
        <span className={s.h3}>Bibliotecas de código abierto</span>
        <ul className={s.libs}>
          {LIBS.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      </Card>

      <Dialog
        open={confirmReset}
        destructive
        title="¿Reiniciar tu progreso?"
        confirmLabel="Sí, reiniciar"
        cancelLabel="Cancelar"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          setConfirmReset(false);
          engine.resetProgress();
          toast.show('Tu progreso se reinició.', 'info');
          navigate('/', { replace: true });
        }}
      >
        Se borrarán los temas que aprendiste y tu meta. Esto no se puede deshacer.
      </Dialog>
    </>
  );
}
