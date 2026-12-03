import { h, screen, top, type Nav } from './common';

export function howScreen(nav: Nav): HTMLElement {
  const s = screen('how'); s.append(top(nav, 'Cómo jugar'));
  const L = h('div', 'cards');
  const tiles: Array<[string, string, string]> = [
    ['1', 'Resuelve retos, gana energía', 'Abajo siempre hay un reto de precálculo con 4 opciones. Si aciertas ganas +2 de energía al instante (+3 con racha de 3). Si fallas, se bloquea 4 s y verás la respuesta.'],
    ['2', 'Mazos y cartas', 'Llevas un mazo de 8 cartas y una mano de 4. Toca una carta y luego un punto de TU mitad de la arena; los hechizos van en cualquier punto. Arma hasta 3 mazos en «Mazos» y mejora tus cartas en «Colección».'],
    ['3', 'Puentes', 'Un río parte la arena. Las unidades terrestres solo lo cruzan por los dos puentes (uno por carril); las aéreas vuelan sobre él. Defender un puente es defender el carril.'],
    ['4', 'Coronas', 'Cada Vértice que derribas te da 1 corona (hasta 2). Si cae el Origen rival, ganas al instante y cuenta como 3 coronas. Al final del tiempo gana quien tenga más coronas. Un Origen solo dispara cuando está activo.'],
    ['5', 'Tiempo extra', 'La partida dura 3 minutos y en el último minuto la energía se duplica. Si hay empate de coronas, hay 1 minuto de tiempo extra con energía doble: gana quien tome ventaja primero. Si nadie la toma, gana quien haya dañado más el Origen rival.'],
    ['6', 'Cofres, ligas y mejoras', 'Al ganar contra el bot recibes un cofre con copias de cartas y monedas (más con más coronas y mayor dificultad). Junta copias y monedas para subir de nivel; sube de rango para llegar a ligas nuevas y desbloquear cartas.'],
    ['7', 'Modo 2 jugadores', 'Deja el teléfono en la mesa. Cada jugador elige uno de sus mazos guardados y los niveles se igualan para ambos, así que gana quien juega mejor. El de arriba despliega en la mitad superior.'],
  ];
  tiles.forEach(([n, t, d]) => L.append(h('article', 'fcard how', `<div class="fi num">${n}</div><div class="fb"><h3>${t}</h3><p class="idea">${d}</p></div>`)));
  s.append(L); return s;
}
