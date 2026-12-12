/* Le carte di Tre Torri come le mostra la home. Nomi, classi, tratti, numeri e mazzo iniziale non si copiano: si
   leggono dal file della partita (tre-torri/sim/config.js), e vita, danno e costo dalla sua funzione `statistiche`,
   che somma classe e tratto. Qui c'è solo come mostrarle: figura, ruolo, passo, scritte della scheda.
   Le carte-giocatore mostrano il personaggio del giocatore vero dall'archivio dell'app (bucket «personaggi»), che
   sta fuori da questo progetto: se uno ritira il consenso basta togliere il suo file da lì. */
import { CARTE as TUTTE, AZIONI, VELOCITA, MAZZO, MAZZO_INIZIALE as INIZIALE, CASELLA, PASSI_SECONDO } from '../../../tre-torri/sim/config.js';
import { statistiche, costo } from '../../../tre-torri/sim/partita.js';
import { T } from './testi.js';

const ARCHIVIO = 'https://nskgzpbcssnpfuxmbepa.supabase.co/storage/v1/object/public/personaggi/giocatori/';

// le carte che si possono mettere nel mazzo: tutte tranne quelle che usa solo il bot
export const CARTE = Object.keys(TUTTE).filter((k) => !TUTTE[k].soloBot);
export const QUANTE = MAZZO.carte;
export const MAZZO_INIZIALE = INIZIALE.slice();
export const carta = (k) => TUTTE[k];
export const fiatoDi = (k) => costo(k);

/** Il ruolo da mostrare sulla carta: P, D, C, A per i giocatori, L per la leggendaria, AZ per le azioni. */
export const ruoloDi = (k) => (TUTTE[k].azione ? 'AZ' : TUTTE[k].leggendaria ? 'L' : TUTTE[k].ruolo);

/** La figura 2D della carta: il personaggio del giocatore, Tito, o il disegno dell'azione. */
export function figuraDi(k) {
  const c = TUTTE[k];
  if (c.azione) return `img/nuova/azione-${c.azione}.svg`;
  if (c.leggendaria) return 'img/saluta.webp';
  return c.modello ? `${ARCHIVIO}${c.modello}.webp` : '';
}

// il passo: la velocità della carta riportata a una parola (lenta, media, veloce, molto veloce; ferma per il portiere)
function passoDi(v) {
  const nome = Object.keys(VELOCITA).find((n) => VELOCITA[n] === v);
  return T.passo[nome || 'fermo'];
}

/** Le righe della scheda di una carta: classe, numeri, tratto. Per le azioni: costo ed effetto. */
export function schedaDi(k) {
  const c = TUTTE[k];
  if (c.azione) {
    const a = AZIONI[c.azione];
    return { classe: T.azione, numeri: a.danno ? [[T.danno, a.danno], [T.area, T.caselle(a.area / CASELLA)]] : [[T.raggio, T.caselle(a.raggio / CASELLA)], [T.dura, T.secondi(a.durata / PASSI_SECONDO)]], tratto: null, fa: T.fa[c.azione] };
  }
  const st = statistiche(k);
  return {
    classe: c.leggendaria ? T.leggendaria : T.classi[c.classe],
    numeri: [[T.vita, st.quanti > 1 ? `${st.vita} × ${st.quanti}` : st.vita], [T.danno, st.danno], [T.passoNome, passoDi(st.velocita)]],
    tratto: c.tratto ? { nome: T.temi[k] ? `${T.temi[k]} · ${T.tratti[c.tratto].nome}` : T.tratti[c.tratto].nome, fa: T.tratti[c.tratto].fa } : null,
    fa: c.leggendaria ? T.fa.tito : T.faClasse[c.classe],
  };
}
