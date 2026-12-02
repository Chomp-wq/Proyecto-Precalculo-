/** Módulo virtual generado por `build/contentPlugin.ts`. */
declare module 'virtual:dominio-content' {
  import type { TopicContent } from '@/core/types';
  /** `<unidad>/<tema>` → importación dinámica del archivo de contenido. */
  export const loaders: Record<string, () => Promise<{ default: TopicContent }>>;
}
