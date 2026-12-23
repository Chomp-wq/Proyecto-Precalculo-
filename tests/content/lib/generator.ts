/**
 * Validación del generador de ejercicios de un tema: ejecuta cientos de problemas
 * y comprueba determinismo, forma, respuestas, oráculos, higiene de texto y variedad.
 */
import { createRng } from '@/core/gen';
import type { Level, Problem, TopicContent } from '@/core/types';
import { validateAnswer, validateAskAnswer } from './answers';
import { engineMissing, errMsg, realEngine, type Engine } from './engine';
import { validateFigure } from './figures';
import { validateOracles } from './oracles';
import { calcIssues, copyIssues, giveawayIssues, signIssues, typedBackIssues } from './problem-rules';
import { controlChars } from './style';
import { Reporter } from './report';
import { findNonFinite, short, stable } from './util';

export interface GenStats {
  /** Frecuencia de cada variante en las ejecuciones sin forzar. */
  variants: Record<string, number>;
  kinds: Record<string, number>;
  problems: number;
  withOracle: number;
  withAsk: number;
  /** Enunciados distintos en el nivel 2 (sin forzar). */
  distinct: number;
  level2: number;
  ms: number;
  /** Avisos que no hacen fallar. */
  warnings: string[];
}

export interface GenOptions {
  /** Semillas por nivel (por omisión 25). */
  seeds?: number;
  /**
   * Motor matemático. `undefined` = el real; `false` = omite las comprobaciones que dependen de
   * checkAnswer, canonicalAnswer, describeAnswer y los oráculos; un objeto = motor sustituto (pruebas).
   */
  engine?: Partial<Engine> | false;
  /** Código fuente del tema (y de sus auxiliares `_*.ts`) para prohibir Math.random, fechas… */
  sources?: { name: string; code: string }[];
  /** Límite de tiempo (ms) para generar + validar. Por omisión 20 000. */
  timeLimitMs?: number;
  /** Recibe estadísticas para la salida detallada. */
  stats?: GenStats;
}

const FORCED_SEEDS = 4;
const CHOICE_LIKE = new Set(['choice', 'multichoice', 'order']);

/** Quita comentarios (aproximado, suficiente para buscar llamadas prohibidas). */
function stripComments(code: string): string {
  return code.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
}

const FORBIDDEN: [RegExp, string][] = [
  [/\bMath\s*\.\s*random\b/, 'Math.random'],
  [/\bDate\s*\.\s*now\b/, 'Date.now'],
  [/\bnew\s+Date\b/, 'new Date'],
  [/\bperformance\s*\.\s*now\b/, 'performance.now'],
  [/\bcrypto\s*\.\s*getRandomValues\b/, 'crypto.getRandomValues'],
];

export function checkSource(r: Reporter, sources: { name: string; code: string }[]): void {
  for (const { name, code } of sources) {
    const clean = stripComments(code);
    for (const [re, label] of FORBIDDEN) {
      if (re.test(clean)) r.add(`código fuente (${name})`, `usa «${label}»: el generador debe ser determinista y usar solo el rng recibido`);
    }
  }
}

/** Valida un ejercicio generado. */
function checkProblem(r: Reporter, p: Problem, topic: TopicContent, stats: GenStats | null): void {
  if (!p || typeof p !== 'object') {
    r.add('problema', `generate no devolvió un objeto (${typeof p})`);
    return;
  }
  const bad = findNonFinite(p, 'problema');
  for (const b of bad) r.add(b.path, `valor no válido (${b.what})`);
  for (const c of controlChars(p, 'problema')) r.add(c.path, 'carácter de control: ¿cadena sin String.raw?', c.at);

  if (typeof p.variant !== 'string' || !topic.variants.includes(p.variant)) {
    r.add('variant', `«${String(p.variant)}» no está en variants (${topic.variants.join(', ')})`);
  }

  /* enunciado, figura, tiempo, pistas */
  if (typeof p.statement !== 'string' || p.statement.trim() === '') r.add('statement', 'el enunciado está vacío');
  else r.text('enunciado', p.statement);
  if (p.figure) validateFigure(p.figure, r, 'figura');

  if (p.seconds === undefined) r.add('seconds', 'falta `seconds` (tiempo razonable de resolución, 15–900)');
  else if (typeof p.seconds !== 'number' || !Number.isFinite(p.seconds) || p.seconds < 15 || p.seconds > 900) {
    r.add('seconds', `debe estar entre 15 y 900 (es ${String(p.seconds)})`);
  }
  if (!Array.isArray(p.hints) || p.hints.length < 1) r.add('hints', 'se necesita al menos una pista');
  (p.hints ?? []).forEach((h, i) => {
    if (typeof h !== 'string' || h.trim() === '') r.add(`pista ${i + 1}`, 'está vacía');
    else r.text(`pista ${i + 1}`, h);
  });

  /* solución */
  const sol = p.solution;
  let anyAsk = false;
  if (!Array.isArray(sol) || sol.length < 2 || sol.length > 8) {
    r.add('solution', `debe tener de 2 a 8 pasos (tiene ${Array.isArray(sol) ? sol.length : 0})`);
  }
  (Array.isArray(sol) ? sol : []).forEach((s, i) => {
    const f = `paso ${i + 1}`;
    if (!s || typeof s.text !== 'string' || s.text.trim() === '') r.add(`${f}.text`, 'el texto del paso está vacío');
    else r.text(`${f}.text`, s.text);
    if (s?.math !== undefined) {
      if (typeof s.math !== 'string' || s.math.trim() === '') r.add(`${f}.math`, 'si existe, no puede estar vacío');
      else r.text(`${f}.math`, s.math, 'latex');
    }
    if (s?.figure) validateFigure(s.figure, r, `${f}.figure`);
    if (s?.ask) {
      anyAsk = true;
      if (typeof s.ask.prompt !== 'string' || s.ask.prompt.trim() === '') r.add(`${f}.ask.prompt`, 'la pregunta guiada no tiene enunciado');
      else r.text(`${f}.ask.prompt`, s.ask.prompt);
      validateAskAnswer(r, `${f}.ask.answer`, s.ask.answer);
    }
  });

  /* respuesta y oráculo */
  const oracleList = p.oracle === undefined ? [] : Array.isArray(p.oracle) ? p.oracle : [p.oracle];
  const parts = validateOracles(r, 'oráculo', p.answer, p.oracle);
  validateAnswer(r, 'respuesta', p.answer, { top: true, hasOracle: oracleList.length > 0 }, parts);

  if (p.answerLatex !== undefined) {
    if (typeof p.answerLatex !== 'string' || p.answerLatex.trim() === '') r.add('answerLatex', 'si existe, no puede estar vacío');
    else r.text('answerLatex', p.answerLatex, 'latex');
  }
  if (r.engineOn && p.answer) {
    try {
      r.text('describeAnswer', r.E.describeAnswer(p.answer));
    } catch (e) {
      r.add('describeAnswer', `lanzó una excepción: ${errMsg(e)}`);
    }
  }

  /* trampas del autor (errores previstos) */
  if (p.traps !== undefined) {
    if (!Array.isArray(p.traps)) r.add('traps', 'debe ser una lista de { answer, message }');
    else {
      if (p.traps.length > 8) r.add('traps', `hay ${p.traps.length} trampas: deja las más frecuentes (máximo 8)`);
      p.traps.forEach((t, i) => {
        const f = `trampa ${i + 1}`;
        if (!t || typeof t !== 'object' || t.answer === undefined) return void r.add(f, 'debe ser { answer, message } con una respuesta de estudiante');
        if (typeof t.message !== 'string' || t.message.trim() === '') r.add(`${f}.message`, 'el mensaje está vacío');
        else r.text(`${f}.message`, t.message);
        if (!r.engineOn || !p.answer) return;
        let res;
        try {
          res = r.E.checkAnswer(p.answer, t.answer);
        } catch (e) {
          return void r.add(f, `checkAnswer lanzó una excepción con la respuesta de la trampa: ${errMsg(e)}`);
        }
        if (res.verdict === 'correct') r.add(f, 'la respuesta de la trampa es CORRECTA para esta semilla: el autor debe filtrar las trampas que coinciden con la respuesta (no incluirlas en ese caso)');
        else if (res.verdict === 'almost') r.add(f, 'la respuesta de la trampa se califica «almost» (casi correcta), no «incorrect»: una trampa debe ser un error real');
        else if (res.verdict === 'invalid') r.add(f, `la respuesta de la trampa no es interpretable por el motor (${short(res.message ?? '', 50)}): escríbela como la teclearía un estudiante`);
      });
    }
  }

  /* reglas sobre el ejercicio completo */
  if (typeof p.statement === 'string' && p.answer) {
    const found = calcIssues(p);
    if (r.engineOn) {
      try {
        found.push(...giveawayIssues(r.E, p), ...copyIssues(r.E, p), ...typedBackIssues(r.E, p), ...signIssues(r.E, p));
      } catch (e) {
        r.add('reglas', `no se pudieron aplicar: ${errMsg(e)}`);
      }
    }
    for (const i of found) r.add(i.field, i.rule, i.at);
  }

  if (stats) {
    stats.problems++;
    if (oracleList.length) stats.withOracle++;
    if (anyAsk) stats.withAsk++;
    const k = p.answer?.kind ?? '?';
    stats.kinds[k] = (stats.kinds[k] ?? 0) + 1;
  }
}

/**
 * Clave de variedad: enunciado + figura + opciones (en opción múltiple y ordenar, lo que varía
 * suele estar en las opciones, no en el enunciado).
 */
const varietyKey = (p: Problem): string => {
  const a = p.answer;
  const opts = a.kind === 'choice' || a.kind === 'multichoice' ? a.options : a.kind === 'order' ? a.items : null;
  return `${p.statement}\u0000${stable(p.figure ?? null)}\u0000${stable(opts)}`;
};

const tagOf = (level: Level, seed: number, forced?: string): string =>
  `nivel ${level}, semilla ${seed}${forced ? `, variante forzada «${forced}»` : ''}`;

export function validateGenerator(topic: TopicContent, opts: GenOptions = {}): string[] {
  const t0 = Date.now();
  const seeds = Math.max(1, opts.seeds ?? 40);
  const base: Engine = { ...realEngine(), ...(opts.engine || {}) } as Engine;
  const engineWanted = opts.engine !== false;
  const missing = engineWanted ? engineMissing(base) : [];
  const engineOn = engineWanted && missing.length === 0;
  const root = new Reporter(base, engineOn);
  const stats: GenStats = opts.stats ?? { variants: {}, kinds: {}, problems: 0, withOracle: 0, withAsk: 0, distinct: 0, level2: 0, ms: 0, warnings: [] };

  if (engineWanted && missing.length) {
    root.add(
      'motor matemático',
      `incompleto: faltan ${missing.join(', ')} en @/core/math; no se pueden comprobar respuestas ni oráculos (el resto sí se valida)`,
    );
  }
  if (opts.sources) checkSource(root, opts.sources);

  const variants = Array.isArray(topic.variants) ? topic.variants : [];
  if (typeof topic.generate !== 'function' || variants.length === 0) {
    root.add('generate', 'no hay generador o variantes que probar');
    return root.list();
  }

  const levels: Level[] = [1, 2, 3];
  const unforcedVariants = new Set<string>();
  const honored = new Set<string>(); // variante que se generó al forzarla (en algún nivel)
  const substitutes = new Map<string, Set<string>>(); // `${nivel}|${variante}` → variantes devueltas en su lugar
  const level2Keys: string[] = [];
  const guided = { total: 0, withAsk: 0 };

  const run = (level: Level, seed: number, forced?: string): Problem | null => {
    const tag = tagOf(level, seed, forced);
    const r = root.withTag(tag);
    const call = (): Problem => topic.generate(createRng(seed), forced ? { level, variant: forced } : { level });
    let p: Problem;
    try {
      p = call();
    } catch (e) {
      r.add('generate', `lanzó una excepción: ${errMsg(e)}`, (e instanceof Error ? e.stack?.split('\n')[1]?.trim() : undefined) ?? undefined);
      return null;
    }
    // Determinismo: misma semilla ⇒ mismo problema.
    try {
      const again = call();
      if (stable(again) !== stable(p)) r.add('determinismo', 'dos llamadas con la misma semilla dieron problemas distintos (¿Math.random, estado global o mutación?)');
    } catch (e) {
      r.add('determinismo', `la segunda llamada con la misma semilla lanzó: ${errMsg(e)}`);
    }
    const rr = r.withTag(`${tag}, variante «${p?.variant}»`);
    checkProblem(rr, p, topic, forced ? null : stats);
    return p;
  };

  /* --- sin forzar variante --- */
  for (const level of levels) {
    for (let i = 1; i <= seeds; i++) {
      // Semillas distintas en cada nivel: así se sortean 3 × SEEDS ejercicios realmente diferentes.
      const seed = level * 1000 + i;
      const p = run(level, seed);
      if (!p) continue;
      stats.variants[p.variant] = (stats.variants[p.variant] ?? 0) + 1;
      unforcedVariants.add(p.variant);
      if (level === 2) {
        level2Keys.push(varietyKey(p));
      }
      const set = Array.isArray(p.solution) ? p.solution : [];
      if (set.length >= 3 && p.answer && !CHOICE_LIKE.has(p.answer.kind)) {
        guided.total++;
        if (set.some((s) => s?.ask)) guided.withAsk++;
      }
    }
  }

  /* --- variantes forzadas --- */
  for (const level of levels) {
    for (const v of variants) {
      const returned = new Set<string>();
      const statements = new Set<string>();
      for (let k = 1; k <= FORCED_SEEDS; k++) {
        const seed = level * 1000 + 500 + k;
        const p = run(level, seed, v);
        if (!p) continue;
        returned.add(String(p.variant));
        if (p.variant === v) honored.add(v);
        if (level === 2) statements.add(varietyKey(p));
        const set = Array.isArray(p.solution) ? p.solution : [];
        if (set.length >= 3 && p.answer && !CHOICE_LIKE.has(p.answer.kind)) {
          guided.total++;
          if (set.some((s) => s?.ask)) guided.withAsk++;
        }
      }
      if (level === 2 && statements.size === 1 && returned.size === 1 && returned.has(v)) {
        root.add(`variante «${v}»`, `en el nivel 2 con ${FORCED_SEEDS} semillas distintas generó siempre el mismo enunciado (falta variedad)`);
      }
      if (returned.size > 0 && !(returned.size === 1 && returned.has(v))) {
        const others = [...returned].filter((x) => x !== v);
        if (returned.has(v) && others.length) {
          root.add(`variante «${v}»`, `en el nivel ${level} al forzarla devuelve a veces «${v}» y a veces ${others.map((o) => `«${o}»`).join(', ')}: debe respetarse siempre o sustituirse siempre por la misma`);
        } else {
          const key = `${level}|${v}`;
          substitutes.set(key, new Set(returned));
          if (returned.size > 1) {
            root.add(`variante «${v}»`, `en el nivel ${level} no existe y se sustituye por variantes distintas (${[...returned].map((o) => `«${o}»`).join(', ')}): debe sustituirse siempre por la misma`);
          }
        }
      }
    }
  }
  for (const v of variants) {
    if (!honored.has(v)) root.add(`variante «${v}»`, 'nunca se genera al forzarla (en ningún nivel): el generador no la respeta o no la implementa');
    else if (seeds * levels.length >= 30 && !unforcedVariants.has(v)) {
      root.add(`variante «${v}»`, `nunca sale cuando no se fuerza (${seeds * levels.length} ejercicios): ¿falta en el rng.pick?`);
    }
  }

  /* --- variedad en el nivel 2 --- */
  stats.level2 = level2Keys.length;
  stats.distinct = new Set(level2Keys).size;
  const needDistinct = Math.max(Math.min(8, seeds), Math.ceil(0.4 * seeds));
  if (level2Keys.length > 0 && stats.distinct < needDistinct) {
    root.add('variedad', `en el nivel 2 solo hay ${stats.distinct} enunciados distintos en ${level2Keys.length} semillas (mínimo ${needDistinct}: 40 % y al menos ${Math.min(8, seeds)})`);
  }

  /* --- práctica guiada --- */
  if (guided.total > 0 && guided.withAsk < guided.total / 2) {
    root.add('práctica guiada', `solo ${guided.withAsk} de ${guided.total} ejercicios con 3 o más pasos tienen algún paso con \`ask\` (se exige al menos la mitad)`);
  }

  /* --- tiempo --- */
  stats.ms = Date.now() - t0;
  const limit = opts.timeLimitMs ?? 20000;
  if (stats.ms > limit) root.add('rendimiento', `generar y validar tardó ${(stats.ms / 1000).toFixed(1)} s (límite ${(limit / 1000).toFixed(0)} s): el generador es demasiado lento (¿bucles sin acotar o cálculos pesados?)`);
  return root.list();
}
