/** Temas visuales de la arena (uno por liga). Solo datos: el dibujo vive en `ground.ts`. */

export type ThemeId = 'plano' | 'conicas' | 'ondas' | 'logaritmos' | 'infinito';
/** Textura del suelo. */
export type Texture = 'cuadricula' | 'nivel' | 'ondas' | 'logaritmica' | 'espiral';
/** Decoración de los bordes laterales. */
export type Deco = 'regla' | 'focos' | 'pulsos' | 'decadas' | 'lemniscatas';

export interface Theme {
  nombre: string;
  idea: string;                 // frase matemática para la pantalla de ligas
  top: string; mid: string; bottom: string;   // degradado del suelo (arriba, centro, abajo)
  line: string;                 // color de la textura, "r,g,b"
  accent: string;               // color de neón de decoraciones, ejes y puentes
  accent2: string;              // segundo acento
  river: [string, string];      // colores del agua (orilla, centro)
  texture: Texture;
  deco: Deco;
}

export const THEMES: Record<ThemeId, Theme> = {
  plano: {
    nombre: 'Plano cartesiano', idea: 'Cada punto es un par ordenado (x, y).',
    top: '#150a30', mid: '#070b1e', bottom: '#06162c', line: '80,120,255', accent: '#9db4ff', accent2: '#38e8ff',
    river: ['#1b3ad0', '#38e8ff'], texture: 'cuadricula', deco: 'regla',
  },
  conicas: {
    nombre: 'Cónicas', idea: 'Elipses, parábolas e hipérbolas: cortes de un cono.',
    top: '#1c0a38', mid: '#0d0722', bottom: '#12082e', line: '170,110,255', accent: '#c28bff', accent2: '#ff8fd0',
    river: ['#5a1fc9', '#c28bff'], texture: 'nivel', deco: 'focos',
  },
  ondas: {
    nombre: 'Ondas', idea: 'sen(x) se repite cada 2π: todo oscila.',
    top: '#04202a', mid: '#041219', bottom: '#052a2a', line: '60,230,190', accent: '#3dffa0', accent2: '#38e8ff',
    river: ['#0b7a78', '#3dffa0'], texture: 'ondas', deco: 'pulsos',
  },
  logaritmos: {
    nombre: 'Logaritmos', idea: 'Cada marca vale diez veces la anterior.',
    top: '#2a1406', mid: '#150b06', bottom: '#22100a', line: '255,165,52', accent: '#ffb347', accent2: '#ffe08a',
    river: ['#b4541a', '#ffb347'], texture: 'logaritmica', deco: 'decadas',
  },
  infinito: {
    nombre: 'Infinito', idea: 'Lo que pasa cuando x crece sin parar.',
    top: '#0e0b2a', mid: '#05050f', bottom: '#150a2c', line: '210,170,255', accent: '#ffc23d', accent2: '#d46bff',
    river: ['#6a2fd0', '#ffc23d'], texture: 'espiral', deco: 'lemniscatas',
  },
};

export const THEME_IDS = Object.keys(THEMES) as ThemeId[];
