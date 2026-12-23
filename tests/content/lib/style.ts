/**
 * Reglas de redacción y presentación que nacieron de errores encontrados en pantalla (hallazgos de la 2.2):
 * LaTeX fuera de `$…$`, caracteres de control, concordancias, decimales dictados con «coma» y signos sueltos.
 * Son puras: reciben un texto y devuelven hallazgos.
 */
import { parseRichText, type Inline } from '@/content-ui/richtext/parse';
import type { Issue } from './text';
import { excerpt } from './excerpt';

/** Marca el lugar de una fórmula dentro de la prosa. */
const MATH = '§';

/** La prosa como se ve: sin marcas, con `§` por cada fórmula (una fórmula que es solo «1» se deja como 1). */
export function proseOf(text: string): { lines: string[]; math: string[] } {
  const lines: string[] = [];
  const math: string[] = [];
  const inline = (list: Inline[]): string =>
    list
      .map((n) => {
        if (n.t === 'text') return n.text;
        if (n.t !== 'math') return inline(n.children);
        math.push(n.latex);
        return n.latex.trim() === '1' ? '1' : MATH;
      })
      .join('');
  for (const b of parseRichText(text)) {
    if (b.t === 'math') math.push(b.latex);
    else if (b.t === 'p') lines.push(inline(b.inline));
    else for (const it of b.items) lines.push(inline(it));
  }
  return { lines, math };
}

/* --- LaTeX crudo --- */
const RAW_LATEX = /\\[a-zA-Z]+|\^\{|_\{/;

/* --- concordancia --- */
/** «de él» y «de El Salvador» son correctos: solo el artículo «el» en minúscula y sin acento. */
const CONTRACTION = /(?<![\p{L}\d])([Dd]e|[Aa]) el(?![\p{L}])/u;

const PLURALS = (
  'unidades|términos|metros|centímetros|milímetros|kilómetros|pulgadas|pies|millas|puntos|segundos|minutos|horas|días|semanas|meses|años|' +
  'grados|radianes|veces|litros|mililitros|kilogramos|gramos|toneladas|soluciones|raíces|personas|alumnos|boletos|boletas|pesos|dólares|' +
  'intervalos|rectángulos|trapecios|factores|vueltas|partes|lados|filas|columnas|máximos|mínimos|cortes|ceros|asíntotas|decimales|cifras|' +
  'elementos|maneras|formas|monedas|billetes|cartas|bolas|fichas|libros|manzanas|naranjas|galones|hectáreas|watts|newtons|joules|bacterias|habitantes|artículos|piezas|cajas'
);
/** «1 metros». No cuenta «de 0 a 1 segundos» ni «0 y 1 unidades» (son rangos), ni 0.1, −1 o x₁. */
const ONE_PLURAL = new RegExp(`(?<![\\d.,\\p{L}^_/])(?<!(?:\\d|§) (?:y|a|o) )1 (?:${PLURALS})(?![\\p{L}])`, 'u');
const ONE_PLURAL_TEX = new RegExp(`(?<![\\d.,^_])1\\s*(?:\\\\[,;: ]|~)?\\s*\\\\(?:text|mathrm)\\s*\\{\\s*(?:${PLURALS})(?![\\p{L}])`, 'u');

/** «sin(x)» es inglés: en pantalla el seno es «sen». «sin» suelto es la preposición. */
const SIN_PROSE = /(?<![\p{L}])(?:arc)?sin(?:\(|\^)/u;
const SIN_TEX = /\\(?:operatorname\*?|text|mathrm)\s*\{\s*(?:arc)?sin\s*\}/;

/** «recta.Para»: falta el espacio. Se exigen dos letras antes para no marcar «p.ej» ni iniciales. */
const GLUED_PERIOD = /(?:[a-záéíóúñü]{2}|[§)\]”»])\.(?=[A-ZÁÉÍÓÚÑ¿¡§])/;

/* --- decimales dictados --- */
const DIGIT = '(?:cero|uno|un|dos|tres|cuatro|cinco|seis|siete|ocho|nueve)';
const NUMBER = `(?:${DIGIT}|diez|once|doce|trece|catorce|quince|veinte|treinta|cuarenta|cincuenta|\\d+)`;
/**
 * «tres coma tres dos» (cifra por cifra) o «igual a dos coma cinco»; «el punto dos coma tres» es un par.
 * Con cifras («3 coma 4») no se marca: así dictan los pares ordenados los textos alternativos generados.
 */
const SPOKEN_DECIMALS = [
  new RegExp(`(?<![\\p{L}])${NUMBER} coma ${DIGIT} ${DIGIT}(?![\\p{L}])`, 'iu'),
  new RegExp(`(?<![\\p{L}])${NUMBER} coma ${DIGIT}(?:, ${DIGIT}){2,}(?![\\p{L}])`, 'iu'),
  new RegExp(`(?<![\\p{L}])(?:igual a|vale[n]?|unas?|aproximadamente|cerca de|radio|altura|pendientes?(?: \\p{L}+ y)?) (?:menos )?${NUMBER} coma ${NUMBER}(?![\\p{L}])`, 'iu'),
];

/* --- signos --- */
/** Signos dobles escritos en la prosa (dentro de `$…$` ya los revisa la higiene). */
const PROSE_SIGNS = /\d\s*(?:\+ -|- -|\+ −|− −)\s*\d/;

const hit = (re: RegExp, s: string, rule: string, out: Issue[]): void => {
  const m = re.exec(s);
  if (m) out.push({ rule, at: excerpt(s, m.index) });
};

/** Reglas sobre una frase en español sin fórmulas (prosa, texto alternativo, guion de audio). */
export function proseIssues(line: string): Issue[] {
  const out: Issue[] = [];
  hit(CONTRACTION, line, 'concordancia: «de el» / «a el» se escribe «del» / «al»', out);
  hit(ONE_PLURAL, line, 'concordancia: «1» seguido de un plural (usa plural())', out);
  hit(SIN_PROSE, line, '«sin(» en prosa: en pantalla el seno se escribe «sen»', out);
  hit(GLUED_PERIOD, line, 'falta un espacio después del punto', out);
  hit(PROSE_SIGNS, line, 'signo doble en la prosa', out);
  for (const re of SPOKEN_DECIMALS) {
    const m = re.exec(line);
    // «el punto tres coma dos» es un par ordenado, no un decimal.
    if (m && !/(?:puntos?|vértices?|centro|foco|coordenadas)\s*$/iu.test(line.slice(0, m.index))) {
      out.push({ rule: 'decimal dictado con «coma»: la app usa punto decimal («tres punto dos»)', at: excerpt(line, m.index) });
      break;
    }
  }
  return out;
}

/** Reglas sobre una fórmula (LaTeX sin `$`). */
export function mathStyleIssues(latex: string): Issue[] {
  const out: Issue[] = [];
  hit(ONE_PLURAL_TEX, latex, 'concordancia: «1» seguido de un plural (usa plural())', out);
  hit(SIN_TEX, latex, '«sin» en una fórmula: en pantalla el seno se escribe «sen» (usa \\sen)', out);
  return out;
}

/** Todas las reglas de redacción sobre un RichText. */
export function styleIssues(text: string): Issue[] {
  const { lines, math } = proseOf(text);
  const out: Issue[] = [];
  for (const line of lines) {
    hit(RAW_LATEX, line, 'LaTeX crudo fuera de $…$: se ve tal cual en pantalla y se lee en la voz', out);
    out.push(...proseIssues(line));
  }
  for (const m of math) out.push(...mathStyleIssues(m));
  return out;
}

/** Caracteres de control en cualquier cadena de un objeto (cadenas sin String.raw). */
export function controlChars(value: unknown, path: string, out: { path: string; at: string }[] = []): { path: string; at: string }[] {
  if (typeof value === 'string') {
    const m = /[\x00-\x08\x09\x0b-\x1f\x7f]/.exec(value.replace(/\r\n/g, '\n'));
    if (m) out.push({ path, at: excerpt(value.replace(/[\x00-\x09\x0b-\x1f\x7f]/g, '␀'), m.index) });
  } else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) controlChars(v, path ? `${path}.${k}` : k, out);
  }
  return out;
}
