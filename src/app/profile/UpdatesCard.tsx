/** Versión instalada, búsqueda manual, qué trae la versión encontrada e interruptores de actualización. */
import { useEffect, useState } from 'react';
import { liveUpdate, NEEDS_APK_TEXT, READY_TEXT, WAITING_WIFI_TEXT, type LiveUpdateState, type UpdateStatus } from '@/platform/liveUpdate';
import { Button, Card } from '@/ui';
import s from './profile.module.css';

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
    case 'waiting-wifi':
      return WAITING_WIFI_TEXT;
    case 'offline':
      return 'Sin conexión';
    case 'error':
      return 'No se pudo actualizar. Inténtalo más tarde.';
    default:
      return '';
  }
}

const megas = (bytes: number) => `${Math.max(0.1, bytes / 1048576).toFixed(1)} MB`;

function Switch({ checked, label, onChange }: { checked: boolean; label: string; onChange: (on: boolean) => void }) {
  return (
    <label className={s.switchRow}>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className={s.switchBox} />
      <span className={s.para}>{label}</span>
    </label>
  );
}

export function UpdatesCard() {
  const [st, setSt] = useState<LiveUpdateState>(() => liveUpdate.getState());
  useEffect(() => liveUpdate.subscribe(setSt), []);
  const busy = st.status.kind === 'checking' || st.status.kind === 'downloading';
  const info = st.status.kind === 'uptodate' ? null : st.info;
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
          {info && (
            <div>
              <span className={s.h3}>
                Versión {info.version} · {megas(info.size)}
              </span>
              {info.notes && <p className={s.notes}>{info.notes}</p>}
            </div>
          )}
          {st.status.kind === 'needs-apk' && (
            <a className={s.muted} href={st.status.url} target="_blank" rel="noreferrer">
              Abrir la página de descarga
            </a>
          )}
          <Switch checked={st.auto} label="Actualizar automáticamente" onChange={(on) => void liveUpdate.setAuto(on).catch(() => {})} />
          <Switch checked={st.wifiOnly} label="Descargar solo con Wi-Fi" onChange={(on) => void liveUpdate.setWifiOnly(on).catch(() => {})} />
          <span className={s.muted}>Se descarga solo con internet y se aplica la próxima vez que abras la app. Tu avance no se toca.</span>
        </>
      ) : (
        <span className={s.muted}>Las actualizaciones automáticas funcionan en la app instalada.</span>
      )}
    </Card>
  );
}
