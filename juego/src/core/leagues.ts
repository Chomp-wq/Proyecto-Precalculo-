import type { CardId } from './cards';

/** Tema visual de una arena (colores y decoración). Es solo datos: el dibujo vive en `src/app/arena.ts`. */
export interface Theme {
  id: 'aritmetica' | 'algebra' | 'geometria' | 'trigonometria' | 'calculo' | 'analisis';
  top: string; bottom: string;     // degradado del suelo
  grid: string; gridMajor: string; // color de la cuadrícula (rgb "r,g,b")
  accent: string;                  // color de acento (río, caminos)
  river: [string, string];
}
export interface League {
  nombre: string;
  from: number;          // puntos de rango necesarios
  unlocks: CardId[];     // cartas que desbloquea
  theme: Theme;
  blurb: string;
}

export const LEAGUES: League[] = [
  { nombre: 'Liga Aritmética', from: 0, blurb: 'Números, puntos y rectas: donde empieza todo.',
    unlocks: ['puntos', 'recta', 'parabola', 'senoide', 'vector', 'asintota', 'exponencial', 'integral'],
    theme: { id: 'aritmetica', top: '#0d1a45', bottom: '#071433', grid: '90,130,255', gridMajor: '120,160,255', accent: '#6f9bff', river: ['#1a4fd0', '#35c8ff'] } },
  { nombre: 'Liga Álgebra', from: 300, blurb: 'Variables, ecuaciones y valores absolutos.',
    unlocks: ['raiz', 'elipse', 'valorabs'],
    theme: { id: 'algebra', top: '#241047', bottom: '#12082e', grid: '170,110,255', gridMajor: '200,150,255', accent: '#b57bff', river: ['#6a2bd0', '#e06bff'] } },
  { nombre: 'Liga Geometría', from: 700, blurb: 'Figuras, ángulos y construcciones.',
    unlocks: ['derivada', 'sucesion'],
    theme: { id: 'geometria', top: '#06322f', bottom: '#041f24', grid: '60,220,190', gridMajor: '100,255,215', accent: '#3de0c0', river: ['#0a8f7a', '#5dffd5'] } },
  { nombre: 'Liga Trigonometría', from: 1200, blurb: 'Círculo unitario, senos y cosenos.',
    unlocks: ['logaritmo', 'traslacion'],
    theme: { id: 'trigonometria', top: '#3d2108', bottom: '#241204', grid: '255,170,80', gridMajor: '255,205,120', accent: '#ffb347', river: ['#c26a00', '#ffd37a'] } },
  { nombre: 'Liga Cálculo', from: 1800, blurb: 'Límites, derivadas e integrales.',
    unlocks: ['matriz', 'pi'],
    theme: { id: 'calculo', top: '#3d0c2c', bottom: '#220618', grid: '255,90,170', gridMajor: '255,140,205', accent: '#ff5fb0', river: ['#b3157a', '#ff8fd0'] } },
  { nombre: 'Liga Análisis', from: 2600, blurb: 'Infinitos, series y rigor: la cima.',
    unlocks: ['infinito'],
    theme: { id: 'analisis', top: '#2e2a0c', bottom: '#181505', grid: '255,225,110', gridMajor: '255,240,170', accent: '#ffe066', river: ['#a88a00', '#fff2a0'] } },
];

export const leagueIndex = (trophies: number) => { let k = 0; LEAGUES.forEach((l, i) => { if (trophies >= l.from) k = i; }); return k; };
/** Cartas desbloqueadas con `trophies` puntos de rango (se usa el récord para no perder cartas al bajar). */
export const unlockedAt = (trophies: number): CardId[] => LEAGUES.slice(0, leagueIndex(trophies) + 1).flatMap((l) => l.unlocks);
export const leagueOf = (id: CardId) => LEAGUES.findIndex((l) => l.unlocks.includes(id));
