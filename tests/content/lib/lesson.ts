/**
 * Validación de la lección de un tema (criterios de docs/GUIA_CONTENIDO.md).
 */
import { TOPIC_BY_ID } from '@/curriculum/curriculum';
import type { Lesson, TopicContent } from '@/core/types';
import { realEngine, type Engine } from './engine';
import { validateExplore, validateFigure } from './figures';
import { findNonFinite } from './util';
import { sliderIssues } from './sliders';
import { controlChars } from './style';
import { Reporter } from './report';

export interface LessonOpts {
  /** Id esperado (la ruta del archivo). Si falta, solo se exige que exista en el currículo. */
  expectedId?: string;
  /** Comprueba que el id exista en el currículo (por omisión sí). */
  checkCurriculum?: boolean;
  /** Motor para compilar expresiones de figuras (por omisión, el real). */
  engine?: Partial<Engine>;
  /** Recibe avisos que no hacen fallar (p. ej. una sola variante). */
  warnings?: string[];
}

const len = (s: unknown): number => (typeof s === 'string' ? s.trim().length : 0);

function between(r: Reporter, field: string, s: unknown, min: number, max: number): void {
  const n = len(s);
  if (typeof s !== 'string') r.add(field, 'falta o no es texto');
  else if (n < min || n > max) r.add(field, `debe tener entre ${min} y ${max} caracteres (tiene ${n})`);
}

export function validateLesson(topic: TopicContent, opts: LessonOpts = {}): string[] {
  const E = { ...realEngine(), ...(opts.engine ?? {}) } as Engine;
  const r = new Reporter(E, false);
  const L: Lesson | undefined = topic.lesson;

  /* --- identidad --- */
  if (typeof topic.id !== 'string' || !/^[a-z0-9-]+\/[a-z0-9-]+$/.test(topic.id)) {
    r.add('id', `debe tener la forma «unidad/tema» en minúsculas y con guiones (es ${JSON.stringify(topic.id)})`);
  } else {
    if (opts.expectedId !== undefined && topic.id !== opts.expectedId) {
      r.add('id', `«${topic.id}» no coincide con la ruta del archivo («${opts.expectedId}»)`);
    }
    if (opts.checkCurriculum !== false && !TOPIC_BY_ID.has(topic.id)) {
      r.add('id', `«${topic.id}» no existe en el currículo (src/curriculum/curriculum.ts)`);
    }
  }

  /* --- variantes --- */
  if (!Array.isArray(topic.variants) || topic.variants.some((v) => typeof v !== 'string' || v.trim() === '')) {
    r.add('variants', 'debe ser una lista de nombres (texto no vacío)');
  } else {
    if (new Set(topic.variants).size !== topic.variants.length) r.add('variants', `hay variantes repetidas: ${topic.variants.join(', ')}`);
    if (topic.variants.length === 0) r.add('variants', 'no hay variantes');
    else if (topic.variants.length === 1) {
      opts.warnings?.push(`variants: solo una variante («${topic.variants[0]}»); se espera 2 o más salvo que el tema lo justifique`);
    }
    for (const v of topic.variants) if (!/^[a-z0-9-]+$/.test(v)) r.add('variants', `nombre de variante «${v}»: usa minúsculas, dígitos y guiones`);
  }
  if (typeof topic.generate !== 'function') r.add('generate', 'falta la función generate');

  if (!L || typeof L !== 'object') {
    r.add('lesson', 'falta la lección');
    return r.list();
  }
  const bad = findNonFinite(L, 'lesson');
  for (const b of bad) r.add(b.path, `valor no válido (${b.what})`);
  // Cualquier cadena sin String.raw, incluidas las que no pasan por `r.text`.
  for (const c of controlChars(L, 'lesson')) r.add(c.path, 'carácter de control: ¿cadena sin String.raw?', c.at);

  /* --- intro --- */
  between(r, 'intro', L.intro, 150, 700);
  r.text('intro', L.intro);

  /* --- visual --- */
  const V = L.visual;
  if (!V) r.add('visual', 'falta el bloque visual');
  else {
    if (len(V.text) < 120) r.add('visual.text', `debe tener al menos 120 caracteres (tiene ${len(V.text)})`);
    r.text('visual.text', V.text);
    if (!Array.isArray(V.figures) || V.figures.length < 1) r.add('visual.figures', 'necesita al menos una figura');
    (V.figures ?? []).forEach((f, i) => {
      if (!f || !f.figure) {
        r.add(`visual.figures[${i}]`, 'falta la figura');
        return;
      }
      validateFigure(f.figure, r, `visual.figures[${i}].figure`);
      if (len(f.caption) === 0) r.add(`visual.figures[${i}].caption`, 'falta el pie de figura (caption): dice qué observar');
      else r.text(`visual.figures[${i}].caption`, f.caption);
    });
  }

  /* --- auditivo --- */
  const A = L.auditory;
  if (!A) r.add('auditory', 'falta el bloque auditivo');
  else {
    if (typeof A.script !== 'string') r.add('auditory.script', 'falta el guion');
    else {
      const words = A.script.trim().split(/\s+/).filter(Boolean).length;
      if (words < 90 || words > 180) r.add('auditory.script', `debe tener entre 90 y 180 palabras (tiene ${words})`);
      const m = /[$\\^_{}=<>]/.exec(A.script);
      if (m) {
        const at = A.script.slice(Math.max(0, m.index - 20), m.index + 20).replace(/\n/g, ' ');
        r.add('auditory.script', `el guion se lee en voz alta: no puede llevar «${m[0]}» ni LaTeX o símbolos (escribe «equis al cuadrado», «menor que»…)`, at);
      }
      r.text('auditory.script', A.script, 'rich', 'core');
    }
    if (A.mnemonic !== undefined) {
      if (len(A.mnemonic) === 0) r.add('auditory.mnemonic', 'si existe, no puede estar vacío');
      else r.text('auditory.mnemonic', A.mnemonic);
    }
    if (len(A.selfTalk) === 0) r.add('auditory.selfTalk', 'falta la pregunta para explicar en voz alta');
    else r.text('auditory.selfTalk', A.selfTalk);
  }

  /* --- lectura --- */
  const R = L.reading;
  if (!R) r.add('reading', 'falta el bloque de lectura');
  else {
    between(r, 'reading.text', R.text, 400, 2000);
    r.text('reading.text', R.text);
    (R.terms ?? []).forEach((t, i) => {
      if (len(t.term) === 0) r.add(`reading.terms[${i}].term`, 'está vacío');
      if (len(t.def) === 0) r.add(`reading.terms[${i}].def`, 'está vacía');
      else r.text(`reading.terms[${i}].def`, t.def);
      if (len(t.term) > 0) r.text(`reading.terms[${i}].term`, t.term);
    });
  }

  /* --- kinestésico --- */
  const K = L.kinesthetic;
  if (!K) r.add('kinesthetic', 'falta el bloque kinestésico');
  else {
    if (len(K.activity) < 120) r.add('kinesthetic.activity', `debe tener al menos 120 caracteres (tiene ${len(K.activity)})`);
    r.text('kinesthetic.activity', K.activity);
    if (K.explore) {
      validateExplore(K.explore, r, 'kinesthetic.explore');
      if (Array.isArray(K.explore.params) && typeof K.activity === 'string' && typeof K.explore.prompt === 'string') {
        for (const i of sliderIssues(K.explore, K.activity)) r.add(i.field, i.rule, i.at);
      }
    }
  }

  /* --- fórmulas, errores, mundo real --- */
  if (!Array.isArray(L.formulas) || L.formulas.length < 1 || L.formulas.length > 6) {
    r.add('formulas', `debe haber entre 1 y 6 fórmulas (hay ${Array.isArray(L.formulas) ? L.formulas.length : 0})`);
  }
  (L.formulas ?? []).forEach((f, i) => r.text(`formulas[${i}]`, f, 'latex', 'core'));

  if (!Array.isArray(L.mistakes) || L.mistakes.length < 1 || L.mistakes.length > 3) {
    r.add('mistakes', `debe haber entre 1 y 3 errores comunes (hay ${Array.isArray(L.mistakes) ? L.mistakes.length : 0})`);
  }
  (L.mistakes ?? []).forEach((m, i) => {
    for (const k of ['wrong', 'right', 'why'] as const) {
      if (len(m?.[k]) === 0) r.add(`mistakes[${i}].${k}`, 'está vacío');
      else r.text(`mistakes[${i}].${k}`, m[k], 'rich', 'core');
    }
  });
  if (L.realWorld !== undefined) {
    if (len(L.realWorld) === 0) r.add('realWorld', 'si existe, no puede estar vacío');
    else r.text('realWorld', L.realWorld);
  }
  return r.list();
}
