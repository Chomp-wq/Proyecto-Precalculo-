import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { ArrowLeft, ArrowRight, ChevronDown, CircleHelp, Delete, Undo2 } from 'lucide-react';
import { tapLight } from '@/platform/haptics';
import { cx } from '@/ui/cx';
import { useMathInputApi, useMathInputState } from './context';
import { InputHelp } from './InputHelp';
import type { MathMode } from './editor';
import { PAGES, initialPage, pageLayout, type KeyDef, type PageId } from './keys';
import s from './keyboard.module.css';

/** Mantener pulsado repite la acción (⌫, ← →). */
function useRepeat(fire: () => void) {
  const fireRef = useRef(fire);
  fireRef.current = fire;
  const timers = useRef<{ t?: ReturnType<typeof setTimeout>; i?: ReturnType<typeof setInterval> }>({});
  const stop = useCallback(() => {
    clearTimeout(timers.current.t);
    clearInterval(timers.current.i);
    timers.current = {};
  }, []);
  const start = useCallback(() => {
    stop();
    fireRef.current();
    timers.current.t = setTimeout(() => {
      timers.current.i = setInterval(() => fireRef.current(), 65);
    }, 380);
  }, [stop]);
  useEffect(() => stop, [stop]);
  return { start, stop };
}

const keep = (e: { preventDefault(): void }) => e.preventDefault();

interface KeyButtonProps {
  className?: string;
  label: React.ReactNode;
  aria: string;
  onPress: () => void;
  repeat?: boolean;
  disabled?: boolean;
  style?: React.CSSProperties;
  pressed?: boolean;
}

/**
 * Tecla: actúa en `pointerdown` (sin esperar al clic) y no le quita el foco al campo.
 * El `click` solo cuenta si no vino de un puntero (lector de pantalla, teclado).
 */
function KeyButton({ className, label, aria, onPress, repeat, disabled, style, pressed }: KeyButtonProps) {
  const rep = useRepeat(onPress);
  const [down, setDown] = useState(false);
  const onDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (disabled || e.button > 0) return;
    setDown(true);
    void tapLight();
    if (repeat) rep.start();
    else onPress();
  };
  const release = () => {
    setDown(false);
    if (repeat) rep.stop();
  };
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-label={aria}
      aria-pressed={pressed}
      disabled={disabled}
      className={cx(s.key, className, down && s.down, pressed && s.on)}
      style={style}
      onPointerDown={onDown}
      onPointerUp={release}
      onPointerCancel={release}
      onPointerLeave={release}
      onMouseDown={keep}
      onClick={(e) => {
        if (e.detail === 0 && !disabled) onPress();
      }}
    >
      {label}
    </button>
  );
}

export interface MathKeyboardProps {
  mode?: MathMode;
  /** Variables destacadas. */
  vars?: string[];
  page: PageId;
  onPage: (p: PageId) => void;
  /** «Siguiente» o «Listo» (o lo que corresponda). */
  actionLabel: string;
  onInsert: (text: string, caret?: number, close?: string) => void;
  /** Tecla a/b (si no se da, inserta «/»). */
  onFraction?: () => void;
  /** «¿Cómo lo escribo?» (si no se da, no se muestra el botón). */
  onHelp?: () => void;
  /** Deshacer el último cambio (si no se da, no se muestra la tecla). */
  onUndo?: () => void;
  onMove: (dir: 'left' | 'right') => void;
  onBackspace: () => void;
  onAction: () => void;
  onHide?: () => void;
  /** Teclas adicionales al frente de las variables (p. ej. ANS en la calculadora). */
  extraKeys?: KeyDef[];
}

/** Teclado matemático (presentación). Para usarlo con campos, ver `MathKeyboardDock`. */
export function MathKeyboard({
  mode = 'expr', vars, page, onPage, actionLabel, onInsert, onFraction, onHelp, onUndo, onMove, onBackspace, onAction, onHide, extraKeys,
}: MathKeyboardProps) {
  const [shift, setShift] = useState(false);
  const [second, setSecond] = useState(false);
  const layout = pageLayout(page, { mode, vars, shift, second, extra: extraKeys });
  const goPage = (p: PageId) => {
    setSecond(false);
    onPage(p);
  };

  const press = (def: KeyDef) => {
    if (def.shift) {
      setShift((v) => !v);
      return;
    }
    if (def.second) {
      setSecond((v) => !v);
      return;
    }
    if (def.insert === undefined || def.disabled) return;
    if (def.frac && onFraction) return onFraction();
    const text = def.letter && shift ? def.insert.toUpperCase() : def.insert;
    onInsert(text, def.caret, def.close);
    if (shift && def.letter) setShift(false);
    if (def.back) goPage('num');
  };

  return (
    <div className={s.keyboard} data-math-dock="" role="group" aria-label="Teclado matemático" onMouseDown={keep}>
      <div className={s.tabs} role="tablist">
        {PAGES.map((p) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            tabIndex={-1}
            aria-selected={page === p.id}
            aria-label={p.aria}
            className={cx(s.tab, page === p.id && s.tabOn)}
            onPointerDown={(e) => {
              e.preventDefault();
              goPage(p.id);
            }}
            onMouseDown={keep}
            onClick={(e) => e.detail === 0 && goPage(p.id)}
          >
            {p.label}
          </button>
        ))}
        {onHelp && (
          <button
            type="button"
            tabIndex={-1}
            aria-label="¿Cómo lo escribo?"
            aria-haspopup="dialog"
            className={cx(s.tab, s.help)}
            onPointerDown={(e) => {
              e.preventDefault();
              onHelp();
            }}
            onMouseDown={keep}
            onClick={(e) => e.detail === 0 && onHelp()}
          >
            <CircleHelp size={20} aria-hidden="true" />
          </button>
        )}
        {onHide && (
          <button
            type="button"
            tabIndex={-1}
            aria-label="Ocultar teclado"
            className={cx(s.tab, s.hide)}
            onPointerDown={(e) => {
              e.preventDefault();
              onHide();
            }}
            onMouseDown={keep}
            onClick={(e) => e.detail === 0 && onHide()}
          >
            <ChevronDown size={20} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className={s.grid} style={{ gridTemplateColumns: `repeat(${layout.cols}, minmax(0, 1fr))` }} data-page={page}>
        {layout.keys.map((def, i) => (
          <KeyButton
            key={`${page}-${i}`}
            className={cx(
              s[def.tone], (def.span ?? 1) > 1 && s.wide,
              page === 'fn' && def.tone === 'fn' && (typeof def.label === 'string' && def.label.length >= 6 ? s.fnTiny : s.fnSmall),
            )}
            style={def.span && def.span > 1 ? { gridColumn: `span ${def.span}` } : undefined}
            label={def.letter && shift ? String(def.label).toUpperCase() : def.label}
            aria={def.aria}
            disabled={def.disabled}
            pressed={def.shift ? shift : def.second ? second : undefined}
            onPress={() => press(def)}
          />
        ))}
      </div>

      <div className={cx(s.controls, onUndo && s.withUndo)}>
        {onUndo && (
          <KeyButton className={cx(s.util, s.move)} aria="Deshacer" label={<Undo2 size={20} aria-hidden="true" />} onPress={onUndo} />
        )}
        <KeyButton className={cx(s.util, s.move)} aria="Mover cursor a la izquierda" label={<ArrowLeft size={22} aria-hidden="true" />} repeat onPress={() => onMove('left')} />
        <KeyButton className={cx(s.util, s.move)} aria="Mover cursor a la derecha" label={<ArrowRight size={22} aria-hidden="true" />} repeat onPress={() => onMove('right')} />
        <KeyButton className={cx(s.util, s.back)} aria="Borrar" label={<Delete size={22} aria-hidden="true" />} repeat onPress={onBackspace} />
        <KeyButton className={s.action} aria={actionLabel} label={actionLabel} onPress={onAction} />
      </div>
    </div>
  );
}

export interface MathKeyboardDockProps {
  /** Texto de la tecla de acción cuando no hay más campos (por omisión «Listo»). */
  doneLabel?: string;
  extraKeys?: KeyDef[];
  /** Botón «¿Cómo lo escribo?» (por omisión sí). */
  help?: boolean;
}

/**
 * Teclado acoplado al final de una pantalla en columna flex. Aparece cuando hay un campo
 * activo y escribe en él; desaparece al quitar el foco.
 */
export function MathKeyboardDock({ doneLabel = 'Listo', extraKeys, help = true }: MathKeyboardDockProps) {
  const api = useMathInputApi();
  const { active } = useMathInputState();
  const [pageState, setPageState] = useState<{ id: string; page: PageId } | null>(null);
  // La hoja de ayuda sigue abierta aunque el campo pierda el foco (y con él se oculte el teclado).
  const [helpFor, setHelpFor] = useState<{ mode: MathMode; vars?: string[] } | null>(null);
  const sheet = help && <InputHelp open={helpFor !== null} mode={helpFor?.mode} vars={helpFor?.vars} onClose={() => setHelpFor(null)} />;
  if (!active) return <>{sheet}</>;
  const page = pageState && pageState.id === active.id ? pageState.page : initialPage(active.mode);
  const hasNext = api.hasNext();
  return (
    <>
    <div className={s.dock} data-kbd-dock="">
      <MathKeyboard
        mode={active.mode}
        vars={active.vars}
        page={page}
        onPage={(p) => setPageState({ id: active.id, page: p })}
        actionLabel={hasNext ? 'Siguiente' : doneLabel}
        onInsert={(text, caret, close) => api.dispatch({ type: 'insert', text, caret, close })}
        onFraction={() => api.dispatch({ type: 'frac' })}
        onHelp={help ? () => setHelpFor({ mode: active.mode, vars: active.vars }) : undefined}
        onUndo={() => api.dispatch({ type: 'undo' })}
        onMove={(dir) => api.dispatch({ type: dir })}
        onBackspace={() => api.dispatch({ type: 'backspace' })}
        onAction={() => api.advance()}
        onHide={() => api.hide()}
        extraKeys={extraKeys}
      />
    </div>
    {sheet}
    </>
  );
}
