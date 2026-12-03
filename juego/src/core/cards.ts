export type CardId =
  | 'puntos' | 'recta' | 'raiz' | 'asintota' | 'elipse' | 'parabola' | 'senoide' | 'valorabs' | 'derivada' | 'traslacion'
  | 'vector' | 'logaritmo' | 'sucesion' | 'integral' | 'exponencial' | 'pi' | 'matriz' | 'infinito';
/** Qué puede golpear: 'tierra' (unidades terrestres y estructuras), 'todo' (también aire), 'estructuras' (solo estructuras y edificios). */
export type Hits = 'tierra' | 'todo' | 'estructuras';
export type Rarity = 'comun' | 'especial' | 'epica' | 'legendaria';
export type CardKind = 'unidad' | 'muro' | 'edificio' | 'hechizo';
/** Efecto de un hechizo: daño en área, ralentizar, acelerar aliados o empujar enemigos. */
export type SpellFx = 'dano' | 'frenar' | 'acelerar' | 'empujar';

export const RARITY_NAME: Record<Rarity, string> = { comun: 'Común', especial: 'Especial', epica: 'Épica', legendaria: 'Legendaria' };
export const RARITY_COLOR: Record<Rarity, string> = { comun: '#8fb4ff', especial: '#3dffa0', epica: '#d46bff', legendaria: '#ffc23d' };
export const MAX_LEVEL = 9;
/** Nivel por carta (1 por omisión). */
export type Levels = Partial<Record<CardId, number>>;

export interface CardDef {
  id: CardId;
  nombre: string;
  cost: number;        // 1 a 7
  rarity: Rarity;
  kind: CardKind;
  count: number;       // unidades que aparecen
  hp: number;
  dmg: number;
  speed: number;       // unidades de arena por segundo
  range: number;
  interval: number;    // segundos entre ataques
  air: boolean;
  hits: Hits;
  splash: number;      // radio de daño en área (0 = ninguno); en hechizos, el radio
  r: number;           // radio de dibujo/colisión
  formula: string;     // texto corto para la ficha
  idea: string;        // explicación matemática
  rol: string;         // resumen corto
  desc: string;        // cómo se juega: qué hace, en qué es buena y qué la contrarresta
  // mecánicas opcionales
  charge?: boolean;                              // embiste: acelera y el primer golpe pega doble
  grow?: boolean;                                // duplica vida y tamaño cada 4 s
  reflect?: number;                              // fracción del daño cuerpo a cuerpo que devuelve
  dmgCap?: number;                               // daño máximo que recibe por golpe
  deathSpawn?: { card: CardId; n: number };      // al caer libera unidades
  life?: number;                                 // edificios: segundos de duración (su vida se gasta con el tiempo)
  spawns?: { card: CardId; every: number };      // edificios generadores
  spell?: { fx: SpellFx; dur: number; delay: number; sdmg: number; factor: number; push: number };
}

/** Tabla de datos: todo el equilibrio vive aquí. */
export const CARDS: Record<CardId, CardDef> = {
  puntos: { id: 'puntos', nombre: 'Puntos', cost: 1, rarity: 'comun', kind: 'unidad', count: 3, hp: 40, dmg: 10, speed: 46, range: 8, interval: 0.8, air: false, hits: 'tierra', splash: 0, r: 5,
    formula: 'P(x, y)', rol: 'Enjambre cuerpo a cuerpo',
    desc: 'Tres soldaditos baratos que atacan juntos. Úsalos para ganar ventaja de energía y rematar estructuras; la Parábola o un hechizo de área los barre de un golpe.',
    idea: 'Un punto es un par ordenado (x, y). Tres puntos bien colocados ya determinan una parábola: la cantidad también cuenta.' },
  recta: { id: 'recta', nombre: 'Recta', cost: 2, rarity: 'comun', kind: 'unidad', count: 1, hp: 120, dmg: 30, speed: 78, range: 10, interval: 1.0, air: false, hits: 'estructuras', splash: 0, r: 8,
    formula: 'y = mx + b', rol: 'Corredora: solo ataca estructuras',
    desc: 'Corredora veloz que ignora a las unidades y solo ataca estructuras. Úsala para presionar un carril; una torreta o un defensor bien puesto la detienen.',
    idea: 'La pendiente m = Δy/Δx es la rapidez con que sube la recta. Avanza sin curvarse, directo a la meta.' },
  raiz: { id: 'raiz', nombre: 'Raíz', cost: 2, rarity: 'comun', kind: 'unidad', count: 1, hp: 64, dmg: 15, speed: 40, range: 72, interval: 0.9, air: false, hits: 'todo', splash: 0, r: 7,
    formula: 'y = √x', rol: 'A distancia barata: golpea tierra y aire',
    desc: 'Tiradora barata que golpea tierra y aire desde lejos. Colócala detrás de un tanque; las unidades rápidas que la alcanzan la derriban con facilidad.',
    idea: 'La raíz cuadrada deshace al cuadrado y solo existe para x ≥ 0: por eso esta carta solo mira y avanza hacia delante.' },
  asintota: { id: 'asintota', nombre: 'Asíntota', cost: 2, rarity: 'comun', kind: 'hechizo', count: 0, hp: 0, dmg: 0, speed: 0, range: 0, interval: 1, air: false, hits: 'todo', splash: 58, r: 0,
    formula: 'x → a', rol: 'Hechizo: frena a los enemigos (7 s)',
    desc: 'Hechizo que ralentiza a los enemigos del área (−60 % de velocidad por 7 s) sin dañarlos. Úsalo para ganar tiempo a tus torretas; no afecta a los edificios.',
    idea: 'Una asíntota es una recta a la que la gráfica se acerca sin tocarla: los enemigos se acercan, pero avanzan lentísimo.',
    spell: { fx: 'frenar', dur: 7, delay: 0.3, sdmg: 0, factor: 0.4, push: 0 } },
  elipse: { id: 'elipse', nombre: 'Elipse', cost: 3, rarity: 'comun', kind: 'edificio', count: 1, hp: 330, dmg: 22, speed: 0, range: 100, interval: 0.8, air: false, hits: 'todo', splash: 0, r: 12, life: 32,
    formula: 'PF₁ + PF₂ = 2a', rol: 'Edificio: torreta defensiva (32 s)',
    desc: 'Torreta que dispara a tierra y aire durante 32 s. Ponla cerca de tus Vértices para defender; la Recta, la Matriz y los hechizos de daño la derriban rápido.',
    idea: 'En una elipse la suma de las distancias a sus dos focos es constante. Esta torreta vigila su zona y dispara a todo lo que entra.' },
  parabola: { id: 'parabola', nombre: 'Parábola', cost: 3, rarity: 'especial', kind: 'unidad', count: 1, hp: 84, dmg: 32, speed: 30, range: 125, interval: 1.7, air: false, hits: 'todo', splash: 26, r: 9,
    formula: 'y = ax² + bx + c', rol: 'A distancia, daño en área',
    desc: 'Tiradora de arco que daña en área desde lejos. Es excelente contra enjambres detrás de un tanque; es lenta y frágil si alguien la alcanza.',
    idea: 'Un proyectil sometido a gravedad describe una parábola. Su vértice, en x = −b/(2a), es el punto más alto.' },
  senoide: { id: 'senoide', nombre: 'Senoide', cost: 3, rarity: 'especial', kind: 'unidad', count: 1, hp: 90, dmg: 19, speed: 40, range: 90, interval: 0.9, air: true, hits: 'todo', splash: 0, r: 9,
    formula: 'y = A sen(ωx)', rol: 'Aérea a distancia, ondula al avanzar',
    desc: 'Unidad aérea que ondula al avanzar y dispara a tierra y aire. Sobrevuela el río sin usar los puentes; las torretas y otras tiradoras la contrarrestan.',
    idea: 'La onda sen(x) oscila entre −1 y 1 y se repite cada 2π. La amplitud A estira su altura y ω su rapidez.' },
  valorabs: { id: 'valorabs', nombre: 'Valor absoluto', cost: 3, rarity: 'especial', kind: 'unidad', count: 1, hp: 260, dmg: 24, speed: 36, range: 10, interval: 1.0, air: false, hits: 'tierra', splash: 0, r: 10, reflect: 0.3,
    formula: 'y = |x|', rol: 'Tanque ligero: devuelve 30 % del daño cuerpo a cuerpo',
    desc: 'Tanque ligero que devuelve el 30 % del daño de los golpes cuerpo a cuerpo. Úsalo contra Puntos, Vector o Matriz; las tiradoras a distancia no sufren el reflejo.',
    idea: 'El valor absoluto vuelve positivo lo negativo: |−3| = 3. Su gráfica es una V que refleja hacia arriba lo que cae por debajo del eje.' },
  derivada: { id: 'derivada', nombre: 'Derivada', cost: 3, rarity: 'especial', kind: 'hechizo', count: 0, hp: 0, dmg: 0, speed: 0, range: 0, interval: 1, air: false, hits: 'todo', splash: 64, r: 0,
    formula: "f′(x) = lím Δy/Δx", rol: 'Hechizo: acelera a tus unidades (6 s)',
    desc: 'Hechizo que acelera ×1.5 a tus unidades del área durante 6 s. Úsalo sobre un grupo que ya va al combate; no hace daño ni afecta a los edificios.',
    idea: 'La derivada mide la rapidez de cambio. Con una pendiente más empinada, todo cambia más rápido: tus unidades se mueven y atacan ×1.5.',
    spell: { fx: 'acelerar', dur: 6, delay: 0.2, sdmg: 0, factor: 1.5, push: 0 } },
  traslacion: { id: 'traslacion', nombre: 'Traslación', cost: 3, rarity: 'especial', kind: 'hechizo', count: 0, hp: 0, dmg: 40, speed: 0, range: 0, interval: 1, air: false, hits: 'todo', splash: 56, r: 0,
    formula: 'f(x − h)', rol: 'Hechizo: empuja a los enemigos hacia atrás',
    desc: 'Hechizo que empuja a los enemigos hacia atrás y les hace un poco de daño. Úsalo para romper un ataque o ganar tiempo; por sí solo no elimina a nadie.',
    idea: 'Restar h dentro de la función desplaza toda la gráfica h unidades a la derecha. Aquí el desplazamiento arrastra a los enemigos hacia atrás.',
    spell: { fx: 'empujar', dur: 0.9, delay: 0.5, sdmg: 0, factor: 1, push: 85 } },
  vector: { id: 'vector', nombre: 'Vector', cost: 4, rarity: 'epica', kind: 'unidad', count: 1, hp: 280, dmg: 44, speed: 32, range: 10, interval: 1.0, air: false, hits: 'tierra', splash: 0, r: 10, charge: true,
    formula: 'v = ⟨a, b⟩', rol: 'Embiste: acelera y el primer golpe pega doble',
    desc: 'Embiste: acelera mientras avanza y su primer golpe pega doble. Úsalo para derribar defensas; solo golpea tierra y las tiradoras lo castigan de lejos.',
    idea: 'Un vector tiene dirección y magnitud |v| = √(a² + b²). Aquí la magnitud crece mientras avanza en línea recta.' },
  logaritmo: { id: 'logaritmo', nombre: 'Logaritmo', cost: 4, rarity: 'epica', kind: 'unidad', count: 1, hp: 330, dmg: 26, speed: 30, range: 10, interval: 1.0, air: false, hits: 'tierra', splash: 0, r: 10, dmgCap: 24,
    formula: 'y = log₂ x', rol: 'Tanque: comprime los golpes grandes (máx. 24 por golpe)',
    desc: 'Tanque que encaja los golpes fuertes: ningún golpe le quita más de 24. Úsalo para proteger a tus tiradores; los enjambres lo derriten.',
    idea: 'El logaritmo comprime: para que y suba 1, x debe duplicarse. Los golpes enormes le hacen casi lo mismo que uno mediano.' },
  sucesion: { id: 'sucesion', nombre: 'Sucesión', cost: 4, rarity: 'especial', kind: 'edificio', count: 1, hp: 300, dmg: 0, speed: 0, range: 0, interval: 1, air: false, hits: 'tierra', splash: 0, r: 12, life: 26,
    spawns: { card: 'puntos', every: 4.2 },
    formula: 'aₙ = a₁ + (n−1)d', rol: 'Edificio: genera Puntos cada 4 s (26 s)',
    desc: 'Edificio que suelta un Punto cada 4.2 s mientras dura. Ponlo detrás de tu línea para un flujo constante de tropas; los hechizos de daño y la Recta lo derriban.',
    idea: 'Una sucesión es una lista ordenada de términos a₁, a₂, a₃… Este generador produce un término nuevo a intervalos regulares.' },
  integral: { id: 'integral', nombre: 'Integral', cost: 4, rarity: 'epica', kind: 'hechizo', count: 0, hp: 0, dmg: 140, speed: 0, range: 0, interval: 1, air: false, hits: 'todo', splash: 58, r: 0,
    formula: '∫ f(x) dx', rol: 'Hechizo: daña el área bajo la curva',
    desc: 'Hechizo de daño fuerte en área, con una breve espera antes de caer. Úsalo contra grupos y estructuras; las unidades veloces pueden escapar del área.',
    idea: 'La integral definida mide el área bajo una curva. Aquí esa área se rellena y daña todo lo que haya dentro.',
    spell: { fx: 'dano', dur: 1.1, delay: 1.1, sdmg: 85, factor: 1, push: 0 } },
  exponencial: { id: 'exponencial', nombre: 'Exponencial', cost: 5, rarity: 'epica', kind: 'unidad', count: 1, hp: 140, dmg: 32, speed: 24, range: 12, interval: 1.3, air: false, hits: 'tierra', splash: 0, r: 8, grow: true,
    formula: 'y = 2ᵗ', rol: 'Tanque: duplica vida y tamaño cada 4 s',
    desc: 'Arranca débil, pero cada 4 s duplica su vida y su tamaño. Úsalo temprano y protégelo; si lo eliminan pronto, perdiste 5 de energía.',
    idea: 'Crecimiento exponencial: cada intervalo fijo se multiplica por el mismo factor. Empieza débil, pero no se detiene.' },
  pi: { id: 'pi', nombre: 'Número π', cost: 5, rarity: 'legendaria', kind: 'unidad', count: 1, hp: 430, dmg: 40, speed: 34, range: 16, interval: 1.1, air: false, hits: 'tierra', splash: 30, r: 11,
    formula: 'C = 2πr', rol: 'Gira y golpea en círculo: daño en área cuerpo a cuerpo',
    desc: 'Gira y golpea en círculo a todos los que la rodean. Ideal contra grupos en el suelo; no alcanza el aire y las tiradoras la desgastan a distancia.',
    idea: 'π es la razón entre la circunferencia y su diámetro. Esta carta gira sobre sí misma y golpea a todos los que la rodean.' },
  matriz: { id: 'matriz', nombre: 'Matriz', cost: 6, rarity: 'epica', kind: 'unidad', count: 1, hp: 620, dmg: 56, speed: 26, range: 12, interval: 1.4, air: false, hits: 'estructuras', splash: 0, r: 13, deathSpawn: { card: 'puntos', n: 3 },
    formula: '[a b; c d]', rol: 'Tanque pesado: solo estructuras; al caer libera 3 Puntos',
    desc: 'Tanque pesado que solo ataca estructuras y al caer libera 3 Puntos. Tarda en llegar, así que cúbrelo; las tiradoras lo desgastan sin riesgo.',
    idea: 'Una matriz ordena números en filas y columnas. Al deshacerse, sus entradas quedan sueltas: tres puntos que siguen el camino.' },
  infinito: { id: 'infinito', nombre: 'Infinito', cost: 7, rarity: 'legendaria', kind: 'unidad', count: 1, hp: 880, dmg: 74, speed: 18, range: 30, interval: 1.2, air: true, hits: 'todo', splash: 24, r: 15,
    formula: 'lím x→∞', rol: 'Gigante aéreo lentísimo: golpea tierra y aire',
    desc: 'Gigante aéreo lentísimo que golpea tierra y aire con daño en área. Espera a tener ventaja de energía; las torretas y los Puntos en masa lo frenan.',
    idea: 'El infinito no es un número: es lo que pasa cuando x crece sin parar. Avanza lento, pero nada lo detiene una vez que llega.' },
};
export const CARD_IDS = Object.keys(CARDS) as CardId[];
/** Mazo inicial: las 8 cartas de la primera liga. */
export const DEFAULT_DECK: CardId[] = ['puntos', 'recta', 'parabola', 'senoide', 'vector', 'asintota', 'exponencial', 'integral'];

/** Multiplicador de vida y daño de una carta de nivel `level` (+9 % por nivel; el nivel 1 vale 1.0). */
export const levelMult = (level: number) => 1 + 0.09 * (Math.max(1, Math.min(MAX_LEVEL, level)) - 1);
/** Costo promedio de energía de un mazo. */
export const avgCost = (deck: readonly CardId[]) => (deck.length ? deck.reduce((a, c) => a + CARDS[c].cost, 0) / deck.length : 0);
