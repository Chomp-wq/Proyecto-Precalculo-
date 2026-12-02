import { createContext, useContext, useId, useMemo, useRef, useState, useCallback, type ReactNode } from 'react';
import type { EditAction, MathMode } from './editor';

/** Lo que un campo expone al teclado. */
export interface FieldHandle {
  id: string;
  /** Campos del mismo grupo (un AnswerInput) se recorren con «Siguiente». */
  group: string;
  getEl(): HTMLElement | null;
  mode: MathMode;
  vars: string[];
  disabled: boolean;
  apply(action: EditAction): void;
  enter(): void;
}

export interface ActiveField {
  id: string;
  mode: MathMode;
  vars: string[];
}

interface Api {
  /** Identifica a este proveedor: un campo solo cede el teclado a campos del mismo. */
  scope: string;
  register(get: () => FieldHandle): () => void;
  activate(id: string): void;
  deactivate(id: string): void;
  /** Vuelve a leer modo y variables del campo activo. */
  refresh(id: string): void;
  dispatch(action: EditAction): void;
  /** «Siguiente»: enfoca el siguiente campo del grupo; si no hay, llama a `onEnter` del activo. */
  advance(): void;
  hasNext(): boolean;
  /** Oculta el teclado quitando el foco al campo activo. */
  hide(): void;
}

const NOOP_API: Api = {
  scope: '',
  register: () => () => {},
  activate: () => {},
  deactivate: () => {},
  refresh: () => {},
  dispatch: () => {},
  advance: () => {},
  hasNext: () => false,
  hide: () => {},
};

const ApiCtx = createContext<Api>(NOOP_API);
const StateCtx = createContext<{ active: ActiveField | null; version: number }>({ active: null, version: 0 });
const GroupCtx = createContext<string>('root');

/** Agrupa los campos de una misma respuesta para que «Siguiente» no salte a otra. */
export function MathInputGroup({ children }: { children: ReactNode }) {
  const id = useId();
  return <GroupCtx.Provider value={id}>{children}</GroupCtx.Provider>;
}

export const useMathInputApi = (): Api => useContext(ApiCtx);
export const useMathInputState = () => useContext(StateCtx);
export const useMathInputGroup = (): string => useContext(GroupCtx);

/** Coordina qué campo matemático está activo y a quién le escribe el teclado en pantalla. */
export function MathInputProvider({ children }: { children: ReactNode }) {
  const scope = useId();
  const registry = useRef(new Map<string, () => FieldHandle>());
  const activeRef = useRef<ActiveField | null>(null);
  const [active, setActiveState] = useState<ActiveField | null>(null);
  const [version, setVersion] = useState(0);

  const setActive = useCallback((a: ActiveField | null) => {
    const prev = activeRef.current;
    if (prev === a) return;
    if (prev && a && prev.id === a.id && prev.mode === a.mode && prev.vars.join() === a.vars.join()) return;
    activeRef.current = a;
    setActiveState(a);
  }, []);

  const api = useMemo<Api>(() => {
    const ordered = (): FieldHandle[] =>
      [...registry.current.values()]
        .map((get) => get())
        .filter((h) => h.getEl())
        .sort((a, b) => {
          const r = a.getEl()!.compareDocumentPosition(b.getEl()!);
          if (r & Node.DOCUMENT_POSITION_FOLLOWING) return -1;
          if (r & Node.DOCUMENT_POSITION_PRECEDING) return 1;
          return 0;
        });
    const nextOf = (id: string): FieldHandle | null => {
      const list = ordered();
      const i = list.findIndex((h) => h.id === id);
      if (i < 0) return null;
      const group = list[i]!.group;
      for (let k = i + 1; k < list.length; k++) {
        const h = list[k]!;
        if (h.group === group && !h.disabled) return h;
      }
      return null;
    };
    const infoOf = (id: string): ActiveField | null => {
      const get = registry.current.get(id);
      if (!get) return null;
      const h = get();
      return { id, mode: h.mode, vars: h.vars };
    };
    return {
      scope,
      register(get) {
        const id = get().id;
        registry.current.set(id, get);
        setVersion((v) => v + 1);
        return () => {
          registry.current.delete(id);
          if (activeRef.current?.id === id) setActive(null);
          setVersion((v) => v + 1);
        };
      },
      activate(id) {
        const info = infoOf(id);
        if (info && !registry.current.get(id)!().disabled) setActive(info);
      },
      deactivate(id) {
        if (activeRef.current?.id === id) setActive(null);
      },
      refresh(id) {
        if (activeRef.current?.id === id) {
          const info = infoOf(id);
          if (info) setActive(info);
        }
      },
      dispatch(action) {
        const cur = activeRef.current;
        if (!cur) return;
        registry.current.get(cur.id)?.().apply(action);
      },
      advance() {
        const cur = activeRef.current;
        if (!cur) return;
        const nxt = nextOf(cur.id);
        if (nxt) {
          nxt.getEl()?.focus();
          setActive({ id: nxt.id, mode: nxt.mode, vars: nxt.vars });
        } else registry.current.get(cur.id)?.().enter();
      },
      hasNext() {
        const cur = activeRef.current;
        return !!cur && !!nextOf(cur.id);
      },
      hide() {
        const cur = activeRef.current;
        if (!cur) return;
        registry.current.get(cur.id)?.().getEl()?.blur();
        setActive(null);
      },
    };
  }, [setActive, scope]);

  const state = useMemo(() => ({ active, version }), [active, version]);
  return (
    <ApiCtx.Provider value={api}>
      <StateCtx.Provider value={state}>{children}</StateCtx.Provider>
    </ApiCtx.Provider>
  );
}
