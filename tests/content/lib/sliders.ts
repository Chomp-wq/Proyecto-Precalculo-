/**
 * Actividades con deslizadores: las letras que cita la instrucción deben ser las que se ven en pantalla
 * (la etiqueta, no el nombre interno) y los valores que pide deben poder ponerse.
 */
import type { ExploreSpec } from '@/core/types';
import { evaluate } from '@/core/math';
import { latexToInput } from './latex';
import { excerpt } from './excerpt';
import type { Found } from './problem-rules';

type Param = ExploreSpec['params'][number];

const GREEK: Record<string, string> = { θ: '\\theta', α: '\\alpha', β: '\\beta', φ: '\\varphi', λ: '\\lambda' };

/** «\theta^\circ» → «\theta», «j\%» → «j», «m_{1}» → «m_1». */
const letterOf = (latex: string): string => {
  const s = latex.replace(/\\(?:azul|rojo|verde|naranja|morado|rosa|cian|gris)\{([^{}]*)\}/g, '$1').trim();
  const m = /^(\\[a-zA-Z]+|[a-zA-Z]|[θαβφλ])(_\{?\w+\}?)?/.exec(s);
  return m ? (GREEK[m[1]] ?? m[1]) + (m[2]?.replace(/[{}]/g, '') ?? '') : s;
};

/** ¿`v` cae en la rejilla del deslizador, sin pasarse de su máximo? */
function reachable(p: Param, v: number): boolean {
  const k = Math.round((v - p.min) / p.step);
  const at = p.min + k * p.step;
  // Los textos redondean (2π ≈ 6.28): se tolera media centésima.
  return k >= 0 && at <= p.max + 1e-9 && Math.abs(at - v) < 0.006;
}

const LETTER = String.raw`(?:(?:\\[a-z]+\{)?\$[^$]{1,30}\$\}?|[a-zA-Zθαβ](?![\p{L}\d]))`;
/** Aclaración entre paréntesis después de una letra: «$m$ (magnitud)». */
const ASIDE = String.raw`(?:\s*\([^()]*\))?`;
/** «el deslizador $k$», «los deslizadores a y b». Una «a» suelta seguida de «la», «el»… es la preposición. */
const CITED = new RegExp(
  String.raw`deslizador(?:es)?\s+(?:de\s+(?!\p{L}{2}))?(?![aoey] (?:\p{L}{2}|\$))(${LETTER}(?:${ASIDE}\s*(?:,|\by\b)\s*(?:de\s+)?${LETTER}(?![^\p{L}$]*\p{L}{2}\s*=))*)`,
  'gu',
);
/** «Fija $k = 6$»: pide mover un deslizador aunque no lo nombre. */
const SET_TO = /(?:[Ff]ija|[Pp]on|[Dd]eja)\s+(?:en\s+)?\$([a-zA-Z])\s*=\s*-?\d/g;
/** El valor no se pide en el deslizador: es un punto de partida, una tendencia o una cuenta aparte. */
const NOT_A_SETTING = /(?:[Dd]esde|[Hh]asta|[Pp]asado|[Hh]acia|[Ss]obre|[Ee]ntre)\s*(?:el\s+)?$/;
const BY_HAND = /calculadora|en papel|en tu cuaderno|a mano/;
const SENTENCE_END = /(?<=[.?!]) /;

export function sliderIssues(ex: ExploreSpec, activity: string): Found[] {
  const out: Found[] = [];
  const params = new Map<string, Param>();
  for (const p of ex.params) {
    // «z = c» muestra las dos letras: se puede citar cualquiera.
    for (const side of (p.label ?? p.name).split('=')) params.set(letterOf(side), p);
  }
  const labels = ex.params.map((p) => p.label ?? p.name).join(', ');
  const texts: [string, string][] = [
    ['kinesthetic.activity', activity],
    ['kinesthetic.explore.prompt', ex.prompt],
  ];
  const all = `${activity} ${ex.prompt}`;

  /** «deslizadores de $P$» con $P = ax^2 + bx$: P no es un deslizador, es lo que arman varios. */
  const builtFromSliders = (letter: string): boolean => {
    const def = new RegExp(String.raw`\$${letter.replace('\\', '\\\\')}\s*=\s*([^$]*)\$`).exec(all)?.[1];
    if (def === undefined) return false;
    const names = def.replace(/\\[a-z]+/g, ' ');
    return [...params.keys()].filter((k) => k.length === 1 && names.includes(k)).length >= 2;
  };
  const unknown = (field: string, text: string, letter: string, index: number): void => {
    if (params.has(letter) || builtFromSliders(letter)) return;
    out.push({ field, rule: `cita el deslizador «${letter}», que no es ninguna etiqueta visible (${labels})`, at: excerpt(text, index) });
  };

  for (const [field, text] of texts) {
    for (const m of text.matchAll(CITED)) {
      const list = m[1].replace(/\([^()]*\)/g, '');
      for (const raw of list.split(/\s*,\s*|\s+y\s+(?:de\s+)?/)) {
        const body = raw.trim().replace(/^\\[a-z]+\{|\}$/g, '').replace(/^\$|\$$/g, '');
        const letter = letterOf(body);
        // Solo letras sueltas: «$a = 3$» o «$z = c$» no nombran un deslizador.
        if (/^(?:\\[a-z]+|[a-zA-Z])(?:_\w+)?$/.test(letter) && !/[=<>+]/.test(body)) unknown(field, text, letter, m.index);
      }
    }
    for (const m of text.matchAll(SET_TO)) unknown(field, text, m[1], m.index);

    for (const found of text.matchAll(/\$([^$]+)\$/g)) {
      const before = text.slice(0, found.index);
      const sentence = before.split(SENTENCE_END).pop()! + text.slice(found.index).split(SENTENCE_END)[0];
      if (NOT_A_SETTING.test(before) || BY_HAND.test(sentence)) continue;
      for (const piece of found[1].split(/[,;]|\\quad|\\text\s*\{[^{}]*\}/)) {
        const m = /^\s*(\\?[a-zA-Z]+(?:_\{?\w\}?)?)\s*=\s*([^=<>]+?)\s*(?:\\approx.*)?$/.exec(piece);
        const p = m && params.get(m[1].replace(/[{}]/g, ''));
        if (!m || !p) continue;
        const typed = latexToInput(m[2].replace(/\^\s*\\circ|\\%|\^\{\\circ\}/g, ''));
        if (typed === null || !/^(?:[\d\s.+\-*/()]|pi)+$/.test(typed)) continue;
        let v: number;
        try {
          v = evaluate(typed);
        } catch {
          continue;
        }
        if (Number.isFinite(v) && !reachable(p, v)) {
          out.push({ field, rule: `pide «${piece.trim()}», que el deslizador no puede tomar (de ${p.min} a ${p.max} con paso ${+p.step.toFixed(5)})`, at: excerpt(found[1]) });
        }
      }
    }
  }
  return out;
}
