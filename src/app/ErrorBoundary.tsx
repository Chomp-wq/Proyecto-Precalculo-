/**
 * Red de seguridad: si una pantalla truena (al dibujarse o al cargar su fragmento), la app no se queda en blanco.
 * No depende del motor, así que también sirve en la raíz.
 */
import { Component, useRef, useState, type ReactNode } from 'react';
import { APP_VERSION } from '@/config/release';
import { copyText } from '@/platform/deviceFiles';
import { Button, EmptyState } from '@/ui';
import { findRoute } from './routes';
import s from './errorBoundary.module.css';

/** ¿Falló la descarga de un fragmento? React recuerda ese fallo: solo se arregla volviendo a cargar. */
export function isChunkError(error: unknown): boolean {
  const e = error as { name?: string; message?: string } | null;
  return e?.name === 'ChunkLoadError' || /dynamically imported module|module script failed|Loading chunk|preload CSS/i.test(e?.message ?? '');
}

/** Texto para pedir ayuda: versión, pantalla y error. Nada de la persona (ni respuestas ni apuntes). */
export function errorDetail(error: unknown, hash = window.location.hash): string {
  const e = error instanceof Error ? error : new Error(String(error));
  const route = findRoute(hash.replace(/^#/, '').split('?')[0])?.path ?? 'desconocida';
  const where = (e.stack ?? '')
    .split('\n')
    .filter((l) => /^\s*at /.test(l))
    .slice(0, 6)
    .map((l) => l.trim().replace(/(https?|file|capacitor):\/\/[^/\s)]+\//g, ''));
  return [`Dominio ${APP_VERSION}`, `Pantalla: ${route}`, `Error: ${e.name}: ${e.message.slice(0, 200)}`, ...where].join('\n');
}

function Fallback({ error, onRetry, onHome }: { error: unknown; onRetry: () => void; onHome: () => void }) {
  const [copied, setCopied] = useState<boolean | null>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const detail = errorDetail(error);
  return (
    <div className={s.box} role="alert">
      <EmptyState
        title="Algo salió mal en esta pantalla"
        text="No fue por nada que hicieras. Inténtalo otra vez o vuelve a Inicio."
        action={
          <div className={s.actions}>
            <Button onClick={onRetry}>Reintentar</Button>
            <Button variant="secondary" onClick={onHome}>
              Volver a Inicio
            </Button>
            <Button variant="ghost" onClick={() => void copyText(detail).then(setCopied, () => setCopied(false))}>
              Copiar detalle
            </Button>
          </div>
        }
      />
      {copied === true && <p role="status">Detalle copiado.</p>}
      {copied === false && (
        <>
          <p role="status">No se pudo copiar. Selecciona el texto y cópialo a mano.</p>
          <textarea ref={area} className={s.detail} data-allow-select="" readOnly rows={8} aria-label="Detalle del error" value={detail} onFocus={(e) => e.currentTarget.select()} />
        </>
      )}
    </div>
  );
}

export interface ErrorBoundaryProps {
  children: ReactNode;
  /** Al cambiar (p. ej. la ruta) se olvida el error. */
  resetKey?: string;
  onError?: (error: unknown) => void;
  /** Antes de volver a cargar la app (p. ej. guardar). */
  beforeReload?: () => Promise<unknown>;
  /** Sin él, «Volver a Inicio» vuelve a cargar la app en Inicio. */
  onHome?: () => void;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, { error: unknown; key?: string }> {
  state: { error: unknown; key?: string } = { error: null, key: this.props.resetKey };

  static getDerivedStateFromError(error: unknown) {
    return { error: error ?? new Error('Error desconocido') };
  }

  static getDerivedStateFromProps(props: ErrorBoundaryProps, state: { error: unknown; key?: string }) {
    return props.resetKey === state.key ? null : { error: null, key: props.resetKey };
  }

  componentDidCatch(error: unknown) {
    try {
      this.props.onError?.(error);
    } catch {
      /* anotar el error nunca debe causar otro */
    }
  }

  private reload(): void {
    const go = () => window.location.reload();
    void Promise.resolve(this.props.beforeReload?.()).then(go, go);
  }

  render() {
    const { error } = this.state;
    if (error === null) return this.props.children;
    const { onHome } = this.props;
    return (
      <Fallback
        error={error}
        // En la raíz no hay nada más que volver a dibujar: se carga de nuevo.
        onRetry={() => (!onHome || isChunkError(error) ? this.reload() : this.setState({ error: null }))}
        onHome={() => {
          if (!onHome) {
            window.location.hash = '#/inicio';
            this.reload();
            return;
          }
          this.setState({ error: null });
          onHome();
        }}
      />
    );
  }
}
