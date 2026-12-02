import { BookMarked, Home, Map as MapIcon, User } from 'lucide-react';
import type { ReactNode } from 'react';
import s from './layout.module.css';

export type NavTab = 'inicio' | 'mapa' | 'repaso' | 'perfil';

export const NAV_TABS: { id: NavTab; label: string; icon: ReactNode; path: string }[] = [
  { id: 'inicio', label: 'Inicio', icon: <Home size={22} aria-hidden={true} />, path: '/inicio' },
  { id: 'mapa', label: 'Mapa', icon: <MapIcon size={22} aria-hidden={true} />, path: '/mapa' },
  { id: 'repaso', label: 'Repaso', icon: <BookMarked size={22} aria-hidden={true} />, path: '/repaso' },
  { id: 'perfil', label: 'Perfil', icon: <User size={22} aria-hidden={true} />, path: '/perfil' },
];

export interface BottomNavProps {
  active: NavTab | null;
  onChange: (tab: NavTab) => void;
  /** Contador sobre una pestaña (p. ej. repasos pendientes). */
  badges?: Partial<Record<NavTab, number>>;
}

export function BottomNav({ active, onChange, badges }: BottomNavProps) {
  return (
    <nav className={s.nav} aria-label="Navegación principal">
      <div className={s.navInner}>
        {NAV_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={s.navItem}
            aria-current={active === t.id ? 'page' : undefined}
            onClick={() => onChange(t.id)}
          >
            {t.icon}
            <span>{t.label}</span>
            {!!badges?.[t.id] && <span className={s.navBadge} aria-label={`${badges[t.id]} pendientes`}>{badges[t.id]}</span>}
          </button>
        ))}
      </div>
    </nav>
  );
}
