/**
 * Buscador de la app (mapa, unidad, formulario y glosario), en funciones puras.
 * Ignora acentos, busca por palabras, reconoce plurales y terminaciones frecuentes, conoce sinónimos
 * de salón y perdona un error de dedo en palabras de 5 letras o más.
 */
import { norm } from '../home/topicState';

/** Palabras que no dicen qué se busca. */
const STOP = new Set(
  'a al como con cual de del el en es hace hacer hago la las le lo los me mi o para por que se sobre su tema temas un una unas unos y sacar saco calcular calculo_ hallar encontrar resolver resuelvo'.split(' '),
);

/** Cómo se dice en el salón → cómo se llama en la app (cualquiera de las opciones sirve). */
const SYNONYMS: [string, string[]][] = [
  ['regla de tres', ['proporcion', 'variacion directa']],
  ['regla de 3', ['proporcion', 'variacion directa']],
  ['primeros exteriores interiores ultimos', ['productos notables', 'multiplicacion polinomios']],
  ['foil', ['productos notables', 'multiplicacion polinomios']],
  ['chicharronera', ['formula general']],
  ['chicharron', ['formula general']],
  ['formula cuadratica', ['formula general']],
  ['bhaskara', ['formula general']],
  ['binomio de newton', ['teorema binomio']],
  ['ecuacion de segundo grado', ['ecuaciones cuadraticas']],
  ['ecuaciones de segundo grado', ['ecuaciones cuadraticas']],
  ['segundo grado', ['cuadraticas']],
  ['primer grado', ['lineales']],
  ['sin', ['seno', 'sen']],
  ['sen', ['seno', 'sin']],
  ['cos', ['coseno']],
  ['tan', ['tangente']],
  ['tg', ['tangente']],
  ['soh cah toa', ['razones trigonometricas']],
  ['sohcahtoa', ['razones trigonometricas']],
  ['trigo', ['trigonometria', 'trigonometricas']],
  ['ruffini', ['division sintetica']],
  ['quebrados', ['fracciones']],
  ['mcm', ['minimo comun', 'fracciones']],
  ['mcd', ['factor comun', 'fracciones']],
  ['factoreo', ['factorizacion']],
  ['lhopital', ['hopital']],
  ['l hopital', ['hopital']],
  ['lopital', ['hopital']],
  ['antiderivada', ['integrales indefinidas']],
  ['primitiva', ['antiderivadas', 'integrales indefinidas']],
  ['tasa de cambio', ['razon de cambio', 'derivada']],
  ['razon de cambio', ['tasa de cambio']],
  ['maximos y minimos', ['extremos', 'optimizacion']],
  ['max y min', ['extremos', 'maximos minimos']],
  ['pitagoras', ['triangulos rectangulos', 'distancia']],
  ['notacion exponencial', ['notacion cientifica']],
  ['potencias', ['exponentes']],
  ['logaritmo natural', ['numero e', 'logaritmos']],
  ['ln', ['logaritmos']],
  ['log', ['logaritmos']],
  ['gauss', ['gauss jordan', 'divergencia gauss']],
  ['pendiente de la recta', ['pendiente']],
  ['abs', ['valor absoluto']],
  ['modulo', ['valor absoluto', 'conjugado modulo']],
  ['conicas', ['parabolas', 'elipses', 'hiperbolas']],
  ['ecuacion diferencial', ['ecuaciones diferenciales']],
  ['edo', ['ecuaciones diferenciales', 'ecuacion diferencial']],
];

/* Terminaciones que se quitan para comparar («derivadas implícitas» → «deriv implicit»). */
const ENDINGS = [
  'aciones', 'iciones', 'amiento', 'imiento', 'acion', 'icion', 'mente', 'ando', 'iendo', 'adas', 'ados', 'idas', 'idos',
  'ada', 'ado', 'ida', 'ido', 'ar', 'er', 'ir', 'as', 'os', 'es', 'a', 'o', 'e', 's',
];

export function stem(word: string): string {
  let w = word;
  if (w.length > 3 && w.endsWith('ces')) w = `${w.slice(0, -3)}z`;
  // Primero el plural, para que «sumas» y «suma» queden igual.
  else if (w.length > 4 && w.endsWith('s')) w = w.slice(0, -1);
  for (const e of ENDINGS) {
    if (w.endsWith(e) && w.length - e.length >= (e.length > 2 ? 4 : 3)) return w.slice(0, -e.length);
  }
  return w;
}

export const words = (text: string): string[] => norm(text).split(/[^a-z0-9]+/).filter(Boolean);

export interface SearchDoc {
  fields: { weight: number; words: string[]; stems: string[] }[];
  /** Texto del primer campo, para premiar la frase completa. */
  head: string;
  /** Todo el texto sin espacios, para buscar expresiones como «x^2». */
  raw: string;
}

/** `fields`: [texto, peso]; el primero es el título. */
export function makeDoc(fields: [string, number][]): SearchDoc {
  return {
    fields: fields.map(([text, weight]) => {
      const w = words(text);
      return { weight, words: w, stems: w.map(stem) };
    }),
    head: words(fields[0]?.[0] ?? '').join(' '),
    raw: norm(fields.map((f) => f[0]).join(' ')).replace(/\s+/g, ''),
  };
}

/** ¿Difieren en a lo más una letra cambiada, de más, de menos o dos vecinas al revés? */
export function oneTypo(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) {
    return (
      a.slice(i + 1) === b.slice(i + 1) ||
      (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
    );
  }
  const [long, short] = a.length > b.length ? [a, b] : [b, a];
  return long.slice(i + 1) === short.slice(i);
}

interface Word {
  w: string;
  s: string;
}

/** Qué tan bien coincide una palabra buscada con un campo (0 = nada). */
function wordScore(q: Word, field: SearchDoc['fields'][number], fuzzy: boolean): number {
  let best = 0;
  for (let i = 0; i < field.words.length; i++) {
    const w = field.words[i]!;
    const s = field.stems[i]!;
    let v = 0;
    if (w === q.w) v = 6;
    else if (s === q.s) v = 5;
    else if (q.w.length >= 3 && w.startsWith(q.w)) v = 3;
    // «integr(ar)» también encuentra «integral».
    else if (q.s.length >= 5 && w.startsWith(q.s)) v = 2.5;
    else if (fuzzy && q.w.length >= 5 && (oneTypo(q.w, w) || oneTypo(q.s, s) || (w.length > q.w.length && oneTypo(q.w, w.slice(0, q.w.length))))) v = 1.5;
    if (v > best) best = v;
  }
  return best;
}

/** Una palabra o frase de la búsqueda, con sus formas equivalentes (cada una es una lista de palabras). */
type Term = Word[][];

const toWords = (list: string[]): Word[] => list.map((w) => ({ w, s: stem(w) }));

function parseQuery(query: string): Term[] {
  let rest = words(query);
  const terms: Term[] = [];
  // Primero las frases con sinónimo (las más largas antes), después las palabras sueltas.
  const phrases = [...SYNONYMS].sort((a, b) => b[0].split(' ').length - a[0].split(' ').length);
  for (const [from, to] of phrases) {
    const f = from.split(' ');
    for (let i = 0; i + f.length <= rest.length; i++) {
      if (f.every((w, k) => rest[i + k] === w)) {
        terms.push([f, ...to.map((t) => t.split(' '))].map((alt) => toWords(alt.filter((w) => !STOP.has(w)))));
        rest = [...rest.slice(0, i), ...rest.slice(i + f.length)];
        i--;
      }
    }
  }
  const useful = rest.filter((w) => !STOP.has(w));
  // Si solo se escribieron palabras comunes, se buscan tal cual.
  for (const w of useful.length || terms.length ? useful : rest) terms.push([toWords([w])]);
  return terms;
}

function termScore(term: Term, doc: SearchDoc, fuzzy: boolean): number {
  let best = 0;
  term.forEach((alt, a) => {
    let sum = 0;
    for (const q of alt) {
      let v = 0;
      for (const f of doc.fields) v = Math.max(v, wordScore(q, f, fuzzy) * f.weight);
      if (v === 0) return;
      sum += v;
    }
    // Lo escrito tal cual pesa un poco más que su sinónimo.
    best = Math.max(best, (sum / Math.max(1, alt.length)) * (a === 0 ? 1 : 0.9));
  });
  return best;
}

/** Los elementos que cumplen TODA la búsqueda, del más al menos relevante. Sin búsqueda, todos. */
export function searchDocs<T>(items: readonly T[], docOf: (item: T) => SearchDoc, query: string): T[] {
  const q = norm(query);
  if (!q) return [...items];
  const docs = items.map(docOf);
  // Una expresión («x^2», «a+b») se busca tal cual.
  if (/[\^+=()*/\\√]/.test(q)) {
    const needle = q.replace(/\s+/g, '');
    return items.filter((_, i) => docs[i]!.raw.includes(needle));
  }
  const terms = parseQuery(query);
  if (!terms.length) return [];
  // El error de dedo solo se perdona en las palabras que así no aparecen en ningún lado.
  const fuzzy = terms.map((t) => !docs.some((d) => termScore(t, d, false) > 0));
  const phrase = words(query).join(' ');
  const out: { i: number; score: number }[] = [];
  docs.forEach((d, i) => {
    let score = 0;
    for (let k = 0; k < terms.length; k++) {
      const v = termScore(terms[k]!, d, fuzzy[k]!);
      if (v === 0) return;
      score += v;
    }
    if (` ${d.head} `.includes(` ${phrase} `)) score += 4;
    // A igualdad, gana el título más corto (el más específico).
    out.push({ i, score: score - d.head.length / 1000 });
  });
  out.sort((a, b) => b.score - a.score || a.i - b.i);
  return out.map((o) => items[o.i]!);
}
