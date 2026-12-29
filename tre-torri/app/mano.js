/* La mano che si muove (Alex, 29/12, dal confronto col genere): la carta nuova vola dal posto di «Poi», quella che non si
   può ancora pagare è grigia e riprende colore dal basso man mano che arriva il fiato, il fiato speso lampeggia sulla
   barra. Solo grafica: guarda mano e fiato a ogni fotogramma e si ricorda quando cambiano. I numeri sono in VISTA.mano. */
import { FIATO, VISTA } from '../sim/config.js';
import { costo } from '../sim/partita.js';

const V = VISTA.mano;
const dentro = (k) => Math.max(0, Math.min(1, k));
const morbido = (k) => 1 - (1 - k) ** 3;

export const nuovaMano = () => ({ carte: null, arrivo: [], pronte: [], prontaDa: [], poi: null, poiDa: -9, gocce: 0, spesa: null });

/** Guarda la mano di chi gioca (G) e segna che cosa è cambiato dal fotogramma prima. La prima volta impara e basta. */
export function guardaMano(m, G, ora) {
  const inizio = !m.carte;
  if (inizio) { m.carte = []; m.gocce = G.gocce; }
  G.mano.forEach((id, i) => {
    const paga = quantoFiato(G, id) >= 1;
    if (m.carte[i] !== id) { m.arrivo[i] = inizio ? -9 : ora; m.prontaDa[i] = -9; } else if (paga && !m.pronte[i]) m.prontaDa[i] = ora;
    m.carte[i] = id; m.pronte[i] = paga;
  });
  if (m.poi !== G.coda[0]) { m.poi = G.coda[0]; m.poiDa = inizio ? -9 : ora; }
  if (m.gocce - G.gocce >= FIATO.goccePerPunto) m.spesa = { da: ora, dal: G.gocce / FIATO.goccePerPunto, al: m.gocce / FIATO.goccePerPunto };
  m.gocce = G.gocce;
}
/** Quanta parte del costo di una carta è già nel fiato, da 0 a 1. */
export const quantoFiato = (G, id) => dentro(G.gocce / (costo(id) * FIATO.goccePerPunto));
/** Dove si disegna la carta i: in volo dal posto di «Poi» (poi) al suo (box). */
export function postoCarta(m, i, box, poi, ora) {
  const k = morbido(dentro((ora - m.arrivo[i]) / V.vola));
  if (k >= 1) return box;
  const fra = (a, b) => a + (b - a) * k;
  return { ...box, x: fra(poi.x, box.x), y: fra(poi.y, box.y) - Math.sin(k * Math.PI) * box.h * V.arco, w: fra(poi.w, box.w), h: fra(poi.h, box.h) };
}
/** La carta di «Poi» che compare crescendo dal centro. */
export function postoPoi(m, box, ora) {
  const k = 0.4 + 0.6 * morbido(dentro((ora - m.poiDa - V.vola * 0.5) / V.compare));
  return k >= 1 ? box : { ...box, x: box.x + box.w * (1 - k) / 2, y: box.y + box.h * (1 - k) / 2, w: box.w * k, h: box.h * k };
}
/** Il lampo della carta diventata pagabile, e quello del fiato appena speso: da 1 a 0. */
export const lampoPronta = (m, i, ora) => dentro(1 - (ora - m.prontaDa[i]) / V.pronta);
export const lampoSpesa = (m, ora) => (m.spesa ? dentro(1 - (ora - m.spesa.da) / V.spesa) : 0);
