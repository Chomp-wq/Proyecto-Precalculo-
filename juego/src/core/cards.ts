export type CardId = 'puntos' | 'recta' | 'parabola' | 'senoide' | 'vector' | 'asintota' | 'exponencial' | 'integral';
/** Qué puede golpear: 'tierra' (unidades terrestres y estructuras), 'todo' (también aire), 'estructuras' (solo estructuras). */
export type Hits = 'tierra' | 'todo' | 'estructuras';

export interface CardDef {
  id: CardId;
  nombre: string;
  cost: number;
  kind: 'unidad' | 'muro' | 'hechizo';
  count: number;       // unidades que aparecen
  hp: number;
  dmg: number;
  speed: number;       // unidades de arena por segundo
  range: number;
  interval: number;    // segundos entre ataques
  air: boolean;
  hits: Hits;
  splash: number;      // radio de daño en área (0 = ninguno)
  r: number;           // radio de dibujo/colisión
  formula: string;     // texto corto para la ficha
  idea: string;        // explicación matemática
  rol: string;
}

/** Tabla de datos: todo el equilibrio vive aquí. */
export const CARDS: Record<CardId, CardDef> = {
  puntos: { id: 'puntos', nombre: 'Puntos', cost: 1, kind: 'unidad', count: 3, hp: 38, dmg: 10, speed: 46, range: 8, interval: 0.8, air: false, hits: 'tierra', splash: 0, r: 5,
    formula: 'P(x, y)', rol: 'Enjambre cuerpo a cuerpo',
    idea: 'Un punto es un par ordenado (x, y). Tres puntos bien colocados ya determinan una parábola: la cantidad también cuenta.' },
  recta: { id: 'recta', nombre: 'Recta', cost: 2, kind: 'unidad', count: 1, hp: 110, dmg: 28, speed: 78, range: 10, interval: 1.0, air: false, hits: 'estructuras', splash: 0, r: 8,
    formula: 'y = mx + b', rol: 'Corredora: solo ataca estructuras',
    idea: 'La pendiente m = Δy/Δx es la rapidez con que sube la recta. Avanza sin curvarse, directo a la meta.' },
  parabola: { id: 'parabola', nombre: 'Parábola', cost: 3, kind: 'unidad', count: 1, hp: 80, dmg: 30, speed: 30, range: 125, interval: 1.7, air: false, hits: 'todo', splash: 26, r: 9,
    formula: 'y = ax² + bx + c', rol: 'A distancia, daño en área',
    idea: 'Un proyectil sometido a gravedad describe una parábola. Su vértice, en x = −b/(2a), es el punto más alto.' },
  senoide: { id: 'senoide', nombre: 'Senoide', cost: 3, kind: 'unidad', count: 1, hp: 85, dmg: 18, speed: 40, range: 90, interval: 0.9, air: true, hits: 'todo', splash: 0, r: 9,
    formula: 'y = A sen(ωx)', rol: 'Aérea, ondula al avanzar',
    idea: 'La onda sen(x) oscila entre −1 y 1 y se repite cada 2π. La amplitud A estira su altura y ω su rapidez.' },
  vector: { id: 'vector', nombre: 'Vector', cost: 4, kind: 'unidad', count: 1, hp: 270, dmg: 42, speed: 32, range: 10, interval: 1.0, air: false, hits: 'tierra', splash: 0, r: 10,
    formula: 'v = ⟨a, b⟩', rol: 'Embiste: acelera y el primer golpe pega doble',
    idea: 'Un vector tiene dirección y magnitud |v| = √(a² + b²). Aquí la magnitud crece mientras avanza en línea recta.' },
  asintota: { id: 'asintota', nombre: 'Asíntota', cost: 3, kind: 'muro', count: 1, hp: 240, dmg: 0, speed: 0, range: 0, interval: 1, air: false, hits: 'tierra', splash: 58, r: 12,
    formula: 'x → a', rol: 'Muro que frena a los enemigos (30 s)',
    idea: 'Una asíntota es una recta a la que la gráfica se acerca sin tocarla: los enemigos se acercan, pero avanzan lentísimo.' },
  exponencial: { id: 'exponencial', nombre: 'Exponencial', cost: 5, kind: 'unidad', count: 1, hp: 130, dmg: 30, speed: 24, range: 12, interval: 1.3, air: false, hits: 'tierra', splash: 0, r: 8,
    formula: 'y = 2^t', rol: 'Tanque: duplica vida y tamaño cada 4 s',
    idea: 'Crecimiento exponencial: cada intervalo fijo se multiplica por el mismo factor. Empieza débil, pero no se detiene.' },
  integral: { id: 'integral', nombre: 'Integral', cost: 4, kind: 'hechizo', count: 0, hp: 0, dmg: 130, speed: 0, range: 0, interval: 1, air: false, hits: 'todo', splash: 58, r: 0,
    formula: '∫ f(x) dx', rol: 'Hechizo: daña el área bajo la curva',
    idea: 'La integral definida mide el área bajo una curva. Aquí esa área se rellena y daña todo lo que haya dentro.' },
};
export const CARD_IDS = Object.keys(CARDS) as CardId[];
export const DEFAULT_DECK: CardId[] = [...CARD_IDS];
