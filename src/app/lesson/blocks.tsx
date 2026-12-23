import { ChevronDown, Lightbulb, Mic, Pause, Play, RotateCcw, ThumbsDown, ThumbsUp, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { useEngine } from '@/app/engine';
import { ExploreView, FigureView } from '@/content-ui/figures';
import { RichTextView } from '@/content-ui/richtext';
import type { AuditoryBlock, KinestheticBlock, Modality, ReadingBlock, VisualBlock } from '@/core/types';
import { MODALITY_INFO } from '@/curriculum/styleTest';
import * as tts from '@/platform/tts';
import { Button, Chip, ModalityBadge, ProgressBar, cx } from '@/ui';
import { trackerFor } from './usage';
import s from './lesson.module.css';

/* ------------------------------------------------------------------ */
/*  Medición de tiempo por bloque                                       */
/* ------------------------------------------------------------------ */

/** Cuenta el tiempo del bloque mientras esté abierto y a la vista (y la app visible). */
function useBlockTracking(topicId: string, modality: Modality, open: boolean, ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const t = trackerFor(topicId);
    t.setOpen(modality, open);
    return () => t.setOpen(modality, false);
  }, [topicId, modality, open]);

  useEffect(() => {
    const t = trackerFor(topicId);
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      t.setVisible(modality, true);
      return () => t.setVisible(modality, false);
    }
    const io = new IntersectionObserver((entries) => {
      const last = entries[entries.length - 1];
      if (last) t.setVisible(modality, last.isIntersecting);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      t.setVisible(modality, false);
    };
  }, [topicId, modality, ref]);
}

/* ------------------------------------------------------------------ */
/*  Tarjeta de bloque                                                   */
/* ------------------------------------------------------------------ */

const voted = new Map<string, boolean>();

function RateRow({ topicId, modality }: { topicId: string; modality: Modality }) {
  const engine = useEngine();
  const key = `${topicId}|${modality}`;
  const [answer, setAnswer] = useState<boolean | undefined>(() => voted.get(key));
  const vote = (v: boolean) => {
    if (answer !== undefined) return;
    voted.set(key, v);
    setAnswer(v);
    engine.rateBlock(topicId, modality, v);
  };
  return (
    <div className={s.rate} role="group" aria-label="¿Te sirvió esta explicación?">
      <span className={s.rateText}>{answer === undefined ? '¿Te sirvió esta explicación?' : 'Gracias, lo tendremos en cuenta.'}</span>
      <div className={s.rateButtons}>
        <button type="button" className={cx(s.rateBtn, answer === true && s.rateOn)} aria-label="Sí me sirvió" aria-pressed={answer === true} disabled={answer !== undefined} onClick={() => vote(true)}>
          <ThumbsUp size={20} aria-hidden={true} />
        </button>
        <button type="button" className={cx(s.rateBtn, answer === false && s.rateOn)} aria-label="No me sirvió" aria-pressed={answer === false} disabled={answer !== undefined} onClick={() => vote(false)}>
          <ThumbsDown size={20} aria-hidden={true} />
        </button>
      </div>
    </div>
  );
}

export interface BlockCardProps {
  topicId: string;
  modality: Modality;
  open: boolean;
  onToggle: () => void;
  recommended?: boolean;
  /** Bloque que el plan sugiere probar por ser poco usado. */
  explore?: boolean;
  /** Dato para pruebas y para saltar al bloque. */
  sectionRef?: (el: HTMLElement | null) => void;
  children: ReactNode;
}

/** Bloque de una modalidad: identidad visual propia, plegable, con valoración al final. */
export function BlockCard({ topicId, modality, open, onToggle, recommended, explore, sectionRef, children }: BlockCardProps) {
  const ref = useRef<HTMLElement | null>(null);
  useBlockTracking(topicId, modality, open, ref);
  return (
    <section
      ref={(el) => {
        ref.current = el;
        sectionRef?.(el);
      }}
      className={cx(s.block, s[`mod_${modality}`])}
      data-section={`block:${modality}`}
      data-open={open}
    >
      <button type="button" className={s.blockHead} aria-expanded={open} onClick={onToggle}>
        <span className={s.blockHeadMain}>
          <ModalityBadge modality={modality} />
          <span className={s.blockTags}>
            {recommended && <Chip tone="primary">Recomendado para ti</Chip>}
            {explore && <Chip>Probemos distinto</Chip>}
          </span>
        </span>
        <ChevronDown size={22} aria-hidden={true} className={cx(s.chev, open && s.chevOpen)} />
        <span className={s.srOnly}>{open ? `Cerrar bloque ${MODALITY_INFO[modality].name}` : `Abrir bloque ${MODALITY_INFO[modality].name}`}</span>
      </button>
      {open && (
        <div className={s.blockBody}>
          {explore && <p className={s.muted}>Es una prueba: así vemos si este formato también te ayuda.</p>}
          {children}
          <RateRow topicId={topicId} modality={modality} />
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Visual                                                              */
/* ------------------------------------------------------------------ */

export function VisualContent({ block }: { block: VisualBlock }) {
  return (
    <div className={s.stack}>
      <RichTextView text={block.text} />
      {block.figures.map((f, i) => (
        <figure key={i} className={s.figure}>
          <div className={s.figureBox}>
            <FigureView figure={f.figure} />
          </div>
          <figcaption className={s.caption}>
            <RichTextView text={f.caption} />
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Auditivo                                                            */
/* ------------------------------------------------------------------ */

type PlayState = 'idle' | 'playing' | 'paused' | 'done';

function ttsRateOf(v: unknown): number {
  return typeof v === 'number' && Number.isFinite(v) ? Math.min(2, Math.max(0.5, v)) : 1;
}

export function AuditoryContent({ block }: { block: AuditoryBlock }) {
  const engine = useEngine();
  const rate = ttsRateOf(engine.getSetting('ttsRate'));
  // Se lee párrafo por párrafo: así se puede resaltar el que suena aunque la voz nativa no avise el avance.
  const chunks = useMemo(() => block.script.split(/\n{2,}/).map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean), [block.script]);
  const canSpeak = tts.isAvailable() && chunks.length > 0;
  const [state, setState] = useState<PlayState>('idle');
  const [pos, setPos] = useState(0);
  const posRef = useRef(0);
  const run = useRef(0);
  const [showText, setShowText] = useState(!canSpeak);

  useEffect(
    () => () => {
      run.current++;
      tts.stop();
    },
    [],
  );

  /** La app se ocultó mientras leía: queda en pausa, en el mismo párrafo. */
  const interrupted = () => {
    run.current++;
    setState('paused');
  };
  const goTo = (k: number, id: number) => {
    if (id !== run.current) return;
    if (k >= chunks.length) {
      posRef.current = 0;
      setPos(0);
      setState('done');
      return;
    }
    posRef.current = k;
    setPos(k);
    void tts.speak(chunks[k]!, { rate, onEnd: () => goTo(k + 1, id), onInterrupted: interrupted });
  };
  const play = (from: number) => {
    const id = ++run.current;
    setState('playing');
    setShowText(true); // la transcripción muestra el párrafo que suena
    goTo(from, id);
  };
  const pause = () => {
    run.current++;
    tts.stop();
    setState('paused');
  };
  const restart = () => {
    run.current++;
    tts.stop();
    play(0);
  };

  const playing = state === 'playing';
  const paragraphs = chunks;

  return (
    <div className={s.stack}>
      {canSpeak ? (
        <div className={s.player}>
          <button
            type="button"
            className={s.playBtn}
            aria-label={playing ? 'Pausar' : state === 'paused' ? 'Continuar' : 'Reproducir'}
            onClick={() => (playing ? pause() : play(state === 'paused' ? posRef.current : 0))}
          >
            {playing ? <Pause size={30} aria-hidden={true} /> : <Play size={30} aria-hidden={true} />}
          </button>
          <div className={s.playerMid}>
            <strong>{playing ? 'Escuchando…' : state === 'paused' ? 'En pausa' : state === 'done' ? 'Terminó' : 'Escucha la explicación'}</strong>
            <ProgressBar value={state === 'done' ? 1 : chunks.length ? pos / chunks.length : 0} label="Avance de la narración" />
            <span className={s.muted}>Velocidad {String(rate).replace('.', ',')}×</span>
          </div>
          <button type="button" className={s.restartBtn} aria-label="Reiniciar" onClick={restart}>
            <RotateCcw size={22} aria-hidden={true} />
          </button>
        </div>
      ) : (
        <div className={s.notice} role="note">
          <VolumeX size={20} aria-hidden={true} />
          <span>La voz no está disponible en este dispositivo, así que aquí tienes el guion para leerlo.</span>
        </div>
      )}

      {canSpeak && (
        <Button variant="ghost" size="sm" onClick={() => setShowText((v) => !v)} aria-expanded={showText} icon={<Volume2 size={18} aria-hidden={true} />}>
          {showText ? 'Ocultar transcripción' : 'Ver transcripción'}
        </Button>
      )}
      {showText && (
        <div className={s.transcript} data-testid="transcript">
          {paragraphs.map((p, i) => (
            <p key={i} className={playing && pos === i ? s.speakingPara : undefined} aria-current={playing && pos === i ? 'true' : undefined}>
              {p}
            </p>
          ))}
        </div>
      )}

      {block.mnemonic && (
        <div className={s.mnemonic}>
          <Lightbulb size={22} aria-hidden={true} />
          <div>
            <strong>El truco para recordarlo</strong>
            <p>{block.mnemonic}</p>
          </div>
        </div>
      )}
      <div className={s.selfTalk}>
        <Mic size={22} aria-hidden={true} />
        <div>
          <strong>Dilo en voz alta</strong>
          <p>{block.selfTalk}</p>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Lectura                                                             */
/* ------------------------------------------------------------------ */

const NOTE_DELAY = 700;

/** «Mis apuntes»: se guardan solos poco después de dejar de escribir. */
export function NotesField({ topicId }: { topicId: string }) {
  const engine = useEngine();
  const [text, setText] = useState(() => engine.getNote(topicId));
  const [saved, setSaved] = useState(true);
  const pending = useRef<{ text: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flush = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (pending.current) {
      engine.setNote(topicId, pending.current.text);
      pending.current = null;
      setSaved(true);
    }
  };
  const flushRef = useRef(flush);
  flushRef.current = flush;
  useEffect(() => () => flushRef.current(), []);

  const change = (v: string) => {
    setText(v);
    setSaved(false);
    pending.current = { text: v };
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(flush, NOTE_DELAY);
  };

  return (
    <div className={s.notes} data-allow-select="">
      <label htmlFor={`notes-${topicId}`} className={s.notesLabel}>
        Mis apuntes
      </label>
      <textarea
        id={`notes-${topicId}`}
        className={s.notesArea}
        data-allow-select=""
        rows={5}
        value={text}
        placeholder="Escribe aquí con tus palabras lo que quieras recordar."
        onChange={(e) => change(e.target.value)}
        onBlur={flush}
      />
      <span className={s.muted} role="status">
        {saved ? (text ? 'Guardado' : 'Se guardan solos') : 'Guardando…'}
      </span>
    </div>
  );
}

export function ReadingContent({ block, topicId }: { block: ReadingBlock; topicId: string }) {
  const [glossary, setGlossary] = useState(false);
  const terms = block.terms ?? [];
  return (
    <div className={s.stack}>
      <RichTextView text={block.text} />
      {terms.length > 0 && (
        <div className={s.glossary}>
          <Button variant="secondary" size="sm" aria-expanded={glossary} onClick={() => setGlossary((v) => !v)}>
            {glossary ? 'Ocultar glosario' : `Glosario (${terms.length})`}
          </Button>
          {glossary && (
            <dl className={s.terms}>
              {terms.map((t, i) => (
                <div key={i} className={s.term}>
                  <dt>
                    <RichTextView text={t.term} />
                  </dt>
                  <dd>
                    <RichTextView text={t.def} />
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      )}
      <NotesField topicId={topicId} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Práctico                                                            */
/* ------------------------------------------------------------------ */

export function KinestheticContent({ block, onGuided }: { block: KinestheticBlock; onGuided?: () => void }) {
  return (
    <div className={s.stack}>
      <RichTextView text={block.activity} />
      {block.explore && (
        <div className={s.explore}>
          <ExploreView spec={block.explore} />
        </div>
      )}
      {onGuided && (
        <Button variant="secondary" block onClick={onGuided}>
          Hacer el ejemplo guiado
        </Button>
      )}
    </div>
  );
}
