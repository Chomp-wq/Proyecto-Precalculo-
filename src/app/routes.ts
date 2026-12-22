import { matchPath } from 'react-router-dom';
import type { NavTab } from '@/ui';

export interface RouteMeta {
  path: string;
  /** Título de la barra superior (si `chrome` es 'bar'). */
  title: string;
  /**
   * 'bar': el armazón dibuja `TopBar` y el contenido va dentro de un `Screen`.
   * 'none': la pantalla se dibuja completa por su cuenta (con su propio `Screen`/`TopBar`).
   */
  chrome: 'bar' | 'none';
  /** Pestaña de la barra inferior; `null` = sin barra inferior. */
  nav: NavTab | null;
  /** Pantalla raíz: no tiene botón atrás y el botón atrás de Android pide confirmar la salida. */
  root: boolean;
}

export const ROUTES: RouteMeta[] = [
  { path: '/bienvenida', title: 'Bienvenida', chrome: 'none', nav: null, root: true },
  { path: '/estilo', title: 'Tu forma de aprender', chrome: 'none', nav: null, root: false },
  { path: '/estilo/resultado', title: 'Tu perfil', chrome: 'none', nav: null, root: false },
  { path: '/meta', title: 'Tu meta', chrome: 'none', nav: null, root: false },
  { path: '/evaluacion', title: 'Evaluación inicial', chrome: 'none', nav: null, root: false },
  { path: '/inicio', title: 'Inicio', chrome: 'bar', nav: 'inicio', root: true },
  { path: '/mapa', title: 'Mapa', chrome: 'bar', nav: 'mapa', root: true },
  { path: '/mapa/:unitId', title: 'Unidad', chrome: 'bar', nav: null, root: false },
  { path: '/ruta/:unitId/:slug', title: 'Ruta', chrome: 'bar', nav: 'mapa', root: false },
  { path: '/tema/:unitId/:slug', title: 'Tema', chrome: 'none', nav: null, root: false },
  { path: '/practica/:unitId/:slug', title: 'Práctica', chrome: 'none', nav: null, root: false },
  { path: '/repaso', title: 'Repaso', chrome: 'none', nav: 'repaso', root: true },
  { path: '/comprobacion', title: 'Comprobación', chrome: 'none', nav: null, root: false },
  { path: '/perfil', title: 'Perfil', chrome: 'bar', nav: 'perfil', root: true },
  { path: '/perfil/adaptacion', title: 'Cómo me adapto a ti', chrome: 'bar', nav: null, root: false },
  { path: '/ajustes', title: 'Ajustes', chrome: 'bar', nav: null, root: false },
  { path: '/formulario', title: 'Formulario', chrome: 'bar', nav: null, root: false },
  { path: '/laboratorio', title: 'Laboratorio', chrome: 'none', nav: null, root: false },
  { path: '/ajustes/meta', title: 'Tu meta', chrome: 'bar', nav: null, root: false },
  { path: '/examen', title: 'Preparar un examen', chrome: 'bar', nav: null, root: false },
  { path: '/examen/simulacro', title: 'Simulacro', chrome: 'none', nav: null, root: false },
  { path: '/integridad', title: 'Honestidad', chrome: 'bar', nav: null, root: false },
  { path: '/dev/ui', title: 'Catálogo de UI', chrome: 'none', nav: null, root: false },
];

export function findRoute(pathname: string): RouteMeta | undefined {
  return ROUTES.find((r) => matchPath({ path: r.path, end: true }, pathname));
}
