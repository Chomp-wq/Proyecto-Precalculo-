import type { ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { TapGuard } from '../problem';
import { BottomNav, NAV_TABS, Screen, TopBar, type NavTab } from '@/ui';
import s from './practice.module.css';

/** Pantalla de ejercicio: ocupa todo el alto; trae su propia barra superior, acciones y teclado. */
export function FullScreen({ children }: { children: ReactNode }) {
  return <div className={s.full}>{children}</div>;
}

/** «Atrás»: vuelve a la pantalla anterior o, si se entró directo, al inicio. */
export function useGoBack(): () => void {
  const navigate = useNavigate();
  const { key } = useLocation();
  return () => (key === 'default' ? navigate('/inicio', { replace: true }) : navigate(-1));
}

/** Marco para los estados que no son un ejercicio (carga, error, bloqueado, resúmenes). */
export function StateScreen({ title, nav, guardNav, children }: { title: string; nav?: NavTab; /** La barra aparece donde estaba un botón: se protege del doble toque. */ guardNav?: boolean; children: ReactNode }) {
  const back = useGoBack();
  const navigate = useNavigate();
  const bar = nav ? (
    <BottomNav
      active={nav}
      onChange={(tab) => {
        const t = NAV_TABS.find((x) => x.id === tab);
        if (t) navigate(t.path, { replace: true });
      }}
    />
  ) : undefined;
  return (
    <Screen
      top={<TopBar title={title} onBack={nav ? undefined : back} />}
      bottom={bar && guardNav ? <TapGuard>{bar}</TapGuard> : bar}
    >
      {children}
    </Screen>
  );
}
