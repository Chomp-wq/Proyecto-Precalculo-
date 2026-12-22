import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { exitApp, onBackButton } from '@/platform/lifecycle';
import { tapLight } from '@/platform/haptics';
import { BottomNav, Dialog, NAV_TABS, Screen, TopBar, type NavTab } from '@/ui';
import { runBackHandlers } from './backHandler';
import { useEngine } from './engine';
import { ErrorBoundary } from './ErrorBoundary';
import { findRoute } from './routes';
import { SafetyBanner } from './safety/SafetyBanner';
import safety from './safety/safety.module.css';

/** El contenido de cada ruta, con su red de seguridad. El error se anota en la bitácora. */
function ScreenOutlet() {
  const engine = useEngine();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  return (
    <ErrorBoundary
      resetKey={pathname}
      onHome={() => navigate('/inicio', { replace: true })}
      beforeReload={() => engine.flush()}
      onError={(e) => engine.logError(String((e as Error)?.message ?? e))}
    >
      <Outlet />
    </ErrorBoundary>
  );
}

/** Armazón: barra superior + contenido + barra inferior (solo en las 4 pestañas principales). */
export function AppShell() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const meta = findRoute(pathname);
  const [confirmExit, setConfirmExit] = useState(false);

  const state = useRef({ root: false });
  state.current.root = meta?.root ?? false;

  useEffect(
    () =>
      onBackButton(() => {
        if (runBackHandlers()) return;
        if (state.current.root) setConfirmExit(true);
        else navigate(-1);
      }),
    [navigate],
  );

  const goTab = (tab: NavTab) => {
    void tapLight();
    const t = NAV_TABS.find((x) => x.id === tab);
    if (t && t.path !== pathname) navigate(t.path, { replace: true });
  };

  const content =
    meta && meta.chrome === 'bar' ? (
      <Screen
        top={<TopBar title={meta.title} onBack={meta.root ? undefined : () => navigate(-1)} />}
        bottom={meta.nav ? <BottomNav active={meta.nav} onChange={goTab} /> : undefined}
      >
        <ScreenOutlet />
      </Screen>
    ) : (
      <ScreenOutlet />
    );

  return (
    <>
      <div className={safety.shell}>
        <SafetyBanner />
        <div className={safety.body}>{content}</div>
      </div>
      <Dialog
        open={confirmExit}
        title="¿Salir de Dominio?"
        confirmLabel="Salir"
        cancelLabel="Quedarme"
        onConfirm={() => {
          setConfirmExit(false);
          void exitApp();
        }}
        onCancel={() => setConfirmExit(false)}
      >
        Tu avance está guardado.
      </Dialog>
    </>
  );
}
