import { Check, ChevronRight, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { RichTextView, Tex } from '@/content-ui/richtext';
import type { LessonPlan } from '@/core/engine';
import type { CommonMistake, Modality, TopicContent } from '@/core/types';
import { MODALITY_INFO } from '@/curriculum/styleTest';
import { ModalityBadge, cx } from '@/ui';
import { scrollMotion } from '@/ui/a11y';
import { AuditoryContent, BlockCard, KinestheticContent, ReadingContent, VisualContent } from './blocks';
import { ExampleSection } from './ExampleSection';
import type { LessonFlow } from './flow';
import { ITEM_TITLE, type LessonItem } from './items';
import s from './lesson.module.css';

export interface LessonBodyProps {
  topicId: string;
  content: TopicContent;
  plan: LessonPlan;
  flow: LessonFlow;
  /** Panorama general arriba (ritmo global). */
  overview?: boolean;
  /** Dentro de una hoja: los ejemplos guiados pasan a modo lectura. */
  embedded?: boolean;
  /** Fuerza todos los bloques abiertos (hoja con «otra explicación»). */
  allOpen?: boolean;
}


function FormulasCard({ formulas }: { formulas: string[] }) {
  return (
    <section className={s.card} data-section="formulas" aria-label={ITEM_TITLE.formulas}>
      <h2 className={s.h2}>{ITEM_TITLE.formulas}</h2>
      <ul className={s.formulas}>
        {formulas.map((f, i) => (
          <li key={i}>
            <Tex latex={f} display />
          </li>
        ))}
      </ul>
    </section>
  );
}

function MistakesCard({ mistakes }: { mistakes: CommonMistake[] }) {
  return (
    <section className={s.card} data-section="mistakes" aria-label={ITEM_TITLE.mistakes}>
      <h2 className={s.h2}>{ITEM_TITLE.mistakes}</h2>
      <div className={s.mistakes}>
        {mistakes.map((m, i) => (
          <article key={i} className={s.mistake}>
            <div className={s.wrong}>
              <span className={s.mTag}>
                <X size={16} aria-hidden={true} /> Incorrecto
              </span>
              <div className={s.strike}>
                <RichTextView text={m.wrong} />
              </div>
            </div>
            <div className={s.right}>
              <span className={s.mTag}>
                <Check size={16} aria-hidden={true} /> Correcto
              </span>
              <RichTextView text={m.right} />
            </div>
            <div className={s.why}>
              <strong>Por qué pasa</strong>
              <RichTextView text={m.why} />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function WhyCard({ text }: { text: string }) {
  return (
    <section className={s.card} data-section="why" aria-label={ITEM_TITLE.why}>
      <h2 className={s.h2}>{ITEM_TITLE.why}</h2>
      <RichTextView text={text} />
    </section>
  );
}

function itemTitle(it: LessonItem): string {
  if (it.kind === 'block') return MODALITY_INFO[it.modality].name;
  if (it.kind === 'example') return it.mode === 'guided' ? 'Ejemplo guiado' : 'Ejemplo resuelto';
  return ITEM_TITLE[it.kind];
}

export function LessonBody({ topicId, content, plan, flow, overview, embedded, allOpen }: LessonBodyProps) {
  const { lesson } = content;
  const refs = useRef(new Map<string, HTMLElement>());
  const setRef = useCallback((key: string) => (el: HTMLElement | null) => {
    if (el) refs.current.set(key, el);
    else refs.current.delete(key);
  }, []);
  const scrollTo = useCallback((key: string) => {
    setTimeout(() => refs.current.get(key)?.scrollIntoView?.({ behavior: scrollMotion(), block: 'start' }), 60);
  }, []);

  // Estado de apertura de los bloques: parte de lo que dice el plan.
  const [open, setOpen] = useState<Partial<Record<Modality, boolean>>>(() => {
    const o: Partial<Record<Modality, boolean>> = {};
    for (const it of flow.items) if (it.kind === 'block') o[it.modality] = allOpen || (it.open && !(it.explore && embedded));
    if (embedded) plan.theoryOnTap.forEach((m, i) => (o[m] ??= i === 0));
    return o;
  });
  const [extra, setExtra] = useState<Modality[]>([]);
  const [theory, setTheory] = useState(!!embedded);
  const [guided, setGuided] = useState(false);
  const toggleTheory = () => {
    setTheory((v) => !v);
    // La primera vez, la modalidad principal queda abierta y las demás plegadas.
    setOpen((o) => {
      const n = { ...o };
      plan.theoryOnTap.forEach((m, i) => {
        if (n[m] === undefined) n[m] = i === 0;
      });
      return n;
    });
  };
  const toggle = (m: Modality) => setOpen((o) => ({ ...o, [m]: !o[m] }));

  const stageBlocks = flow.items.filter((it): it is Extract<LessonItem, { kind: 'block' }> => it.kind === 'block');
  const lastBlockKey = stageBlocks.length ? stageBlocks[stageBlocks.length - 1]!.key : null;
  const firstExample = flow.items.find((it) => it.kind === 'example');

  const openAlternative = (m: Modality) => {
    const inStages = stageBlocks.some((b) => b.modality === m);
    if (!inStages && !extra.includes(m)) setExtra((e) => [...e, m]);
    setOpen((o) => ({ ...o, [m]: true }));
    scrollTo(`block:${m}`);
  };

  const goGuided = () => {
    if (!firstExample) return;
    setGuided(true);
    flow.revealKey(firstExample.key);
    scrollTo(firstExample.key);
  };

  // Al revelar una sección nueva con «Continuar», se lleva a la vista.
  const lastRevealed = useRef(flow.revealed);
  useEffect(() => {
    if (flow.revealed > lastRevealed.current) {
      const it = flow.items[flow.revealed - 1];
      if (it) scrollTo(it.key);
    }
    lastRevealed.current = flow.revealed;
  }, [flow.revealed, flow.items, scrollTo]);

  const renderBlock = (m: Modality, key: string, o: { recommended?: boolean; explore?: boolean }) => (
    <BlockCard
      key={key}
      topicId={topicId}
      modality={m}
      open={!!open[m]}
      onToggle={() => toggle(m)}
      recommended={o.recommended}
      explore={o.explore}
      sectionRef={setRef(key)}
    >
      {m === 'visual' && <VisualContent block={lesson.visual} />}
      {m === 'auditory' && <AuditoryContent block={lesson.auditory} />}
      {m === 'reading' && <ReadingContent block={lesson.reading} topicId={topicId} />}
      {m === 'kinesthetic' && <KinestheticContent block={lesson.kinesthetic} onGuided={embedded || !firstExample ? undefined : goGuided} />}
    </BlockCard>
  );

  const alternatives = (
    <section key="alternatives" className={s.card} data-section="alternatives" aria-label="Verlo de otra forma">
      <h2 className={s.h2}>Verlo de otra forma</h2>
      <p className={s.muted}>Si esta explicación no te convence, prueba otra.</p>
      <div className={s.altGrid}>
        {plan.alternatives.map((m) => (
          <button key={m} type="button" className={cx(s.alt, s[`mod_${m}`])} onClick={() => openAlternative(m)} aria-label={`Ver en formato ${MODALITY_INFO[m].name}`}>
            <ModalityBadge modality={m} />
            <ChevronRight size={18} aria-hidden={true} />
          </button>
        ))}
      </div>
    </section>
  );

  const renderItem = (it: LessonItem) => {
    let body: React.ReactNode = null;
    switch (it.kind) {
      case 'intro':
        body = (
          <section className={s.card} data-section="intro" aria-label={ITEM_TITLE.intro}>
            <h2 className={s.h2}>{ITEM_TITLE.intro}</h2>
            <RichTextView text={lesson.intro} />
          </section>
        );
        break;
      case 'why':
        body = <WhyCard text={lesson.realWorld ?? ''} />;
        break;
      case 'formulas':
        body = <FormulasCard formulas={lesson.formulas} />;
        break;
      case 'mistakes':
        body = <MistakesCard mistakes={lesson.mistakes} />;
        break;
      case 'example':
        body = <ExampleSection content={content} mode={embedded && it.mode === 'guided' ? 'read' : guided && it === firstExample && !embedded ? 'guided' : it.mode} index={it.index} />;
        break;
      case 'block':
        body = (
          <>
            {renderBlock(it.modality, it.key, { recommended: it.modality === plan.primary, explore: it.explore })}
            {it.key === lastBlockKey && !allOpen && (plan.alternatives.length > 0) && alternatives}
            {it.key === lastBlockKey && extra.map((m) => renderBlock(m, `block:${m}`, {}))}
          </>
        );
        break;
      case 'theory':
        body = (
          <section className={s.card} data-section="theory" aria-label={ITEM_TITLE.theory}>
            <h2 className={s.h2}>{ITEM_TITLE.theory}</h2>
            <p className={s.muted}>La explicación completa, por si quieres repasarla antes o después de practicar.</p>
            <button type="button" className={s.theoryBtn} aria-expanded={theory} onClick={toggleTheory}>
              {theory ? 'Ocultar la teoría' : 'Ver la teoría completa'}
            </button>
          </section>
        );
        break;
    }
    return (
      <div key={it.key} ref={setRef(it.key)} className={s.item}>
        {body}
      </div>
    );
  };

  const visible = flow.items.slice(0, flow.revealed);
  const showTheory = theory && flow.items.some((i) => i.kind === 'theory');

  return (
    <div className={s.body}>
      {overview && flow.items.length > 2 && (
        <nav className={s.toc} aria-label="Contenido de la lección">
          <strong>En esta lección</strong>
          <ol>
            {flow.items.map((it) => (
              <li key={it.key}>
                <button type="button" onClick={() => scrollTo(it.key)}>
                  {itemTitle(it)}
                </button>
              </li>
            ))}
          </ol>
        </nav>
      )}
      {visible.map(renderItem)}
      {showTheory && (
        <div className={s.theory} data-section="theory-content">
          {!flow.items.some((i) => i.kind === 'why') && lesson.realWorld && <WhyCard text={lesson.realWorld} />}
          {plan.theoryOnTap.map((m) => renderBlock(m, `block:${m}`, { recommended: m === plan.primary }))}
          {lesson.formulas.length > 0 && !flow.items.some((i) => i.kind === 'formulas') && <FormulasCard formulas={lesson.formulas} />}
          {lesson.mistakes.length > 0 && <MistakesCard mistakes={lesson.mistakes} />}
        </div>
      )}
    </div>
  );
}
