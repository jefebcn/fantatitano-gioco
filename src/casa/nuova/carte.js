/* Le carte di Tre Torri come le mostra la home. Nomi, classi, tratti, numeri e mazzo iniziale non si copiano: si
   leggono dal file della partita (tre-torri/sim/config.js), e vita, danno e costo dalla sua funzione `statistiche`,
   che somma classe e tratto. Qui c'è solo come mostrarle: figura, ruolo, velocità, scritte della scheda.
   Le carte-giocatore mostrano il personaggio del giocatore vero dall'archivio dell'app (bucket «personaggi»), che
   sta fuori da questo progetto: se uno ritira il consenso basta togliere il suo file da lì. */
import { CARTE as TUTTE, AZIONI, VELOCITA, MAZZO, MAZZO_INIZIALE as INIZIALE, CASELLA, PASSI_SECONDO } from '../../../tre-torri/sim/config.js';
import { statistiche, costo, perLivello } from '../../../tre-torri/sim/partita.js';
import { T } from './testi.js';
import { HOME_NUOVA } from '../../config.js';

const ARCHIVIO = 'https://nskgzpbcssnpfuxmbepa.supabase.co/storage/v1/object/public/personaggi/';

// le carte che si possono mettere nel mazzo: tutte tranne quelle che usa solo il bot
export const CARTE = Object.keys(TUTTE).filter((k) => !TUTTE[k].soloBot);
export const QUANTE = MAZZO.carte;
export const MAZZO_INIZIALE = INIZIALE.slice();
export const carta = (k) => TUTTE[k];
export const fiatoDi = (k) => costo(k);

/** Il ruolo da mostrare sulla carta: P, D, C, A per i giocatori, T per i tifosi, L per la leggendaria, AZ per le azioni. */
export const ruoloDi = (k) => (TUTTE[k].azione ? 'AZ' : TUTTE[k].leggendaria ? 'L' : TUTTE[k].ruolo);

/** La figura 2D della carta: il personaggio del giocatore, Tito, o il disegno dell'azione. */
export function figuraDi(k) {
  const c = TUTTE[k];
  if (c.azione) return `img/nuova/azione-${c.azione}.webp`;
  if (c.figura) return `img/nuova/${c.figura}.webp`;
  if (c.leggendaria) return 'img/saluta.webp';
  // la figura della carta è il ritratto della partita (di solito giocatori/<modello>.webp, l'archivio dell'app)
  return c.ritratto ? `${ARCHIVIO}${c.ritratto}` : '';
}

// il passo: la velocità della carta riportata a una parola: lenta, media, veloce, molto veloce, ferma per il portiere
function passoDi(v) {
  const nome = Object.keys(VELOCITA).find((n) => VELOCITA[n] === v);
  return T.passo[nome || 'fermo'];
}

/** La scheda di una carta (piano, passo 3.5): ruolo e classe, rarità, sei numeri (fiato, vita, danno, velocità,
    gittata, bersagli; per le azioni quelli dell'azione), il tratto e cosa fa in una frase. Vita e danno sono quelli
    del livello della carta, come in partita. */
export function schedaDi(k, livello = 1) {
  const c = TUTTE[k], fiato = [T.fiato, costo(k)], rarita = T.rarita[c.rarita];
  if (c.azione) {
    const a = AZIONI[c.azione];
    // il contropiede non colpisce: dice su chi, quanto lontano, per quanto e di quanto vanno e colpiscono più veloci
    const numeri = a.danno
      ? [fiato, [T.danno, Math.trunc(a.danno * perLivello(livello) / 100)], [T.area, T.caselle(a.area / CASELLA)], [T.bersagli, a.aria ? T.mira.terraAria : T.mira.tutto], [T.allaTorre, T.percento(a.torri)], [T.arriva, a.ritardo ? T.dopo(a.ritardo / PASSI_SECONDO) : T.adesso]]
      : [fiato, [T.su, T.tueUnita], [T.raggio, T.caselle(a.raggio / CASELLA)], [T.dura, T.secondi(a.durata / PASSI_SECONDO)], [T.passoNome, T.piuPercento(a.piu)], [T.colpi, T.piuPercento(a.piu)]];
    return { ruolo: T.azione, classe: null, rarita, numeri, tratto: null, fa: T.fa[c.azione] };
  }
  const st = statistiche(k, livello);
  // il pullman non colpisce: dice quanto resta e chi fa scendere
  if (st.manda) {
    const m = st.manda, volte = Math.floor((st.durata - m.prima - 1) / m.ogni) + 1;
    return {
      ruolo: T.ruoli[c.ruolo], classe: T.classi[c.classe], rarita, tratto: null, fa: T.faClasse[c.classe],
      numeri: [fiato, [T.vita, st.vita], [T.dura, T.secondi(st.durata / PASSI_SECONDO)], [T.scendono, T.tifosi(m.quanti)], [T.ogni, T.secondi(m.ogni / PASSI_SECONDO)], [T.inTutto, T.tifosi(m.quanti * volte)]],
    };
  }
  const gittata = st.gittata <= HOME_NUOVA.carta.vicino ? T.vicino : T.caselle(st.gittata / CASELLA);
  return {
    ruolo: c.leggendaria ? T.mascotte : T.ruoli[c.ruolo],
    // la classe solo se dice qualcosa in più del ruolo (il portiere è Portiere tutte e due le volte)
    classe: c.leggendaria || T.classi[c.classe] === T.ruoli[c.ruolo] ? null : T.classi[c.classe],
    rarita,
    numeri: [fiato, [T.vita, st.quanti > 1 ? `${st.vita} × ${st.quanti}` : st.vita], [T.danno, st.danno], [T.passoNome, passoDi(st.velocita)], [T.gittata, gittata], [T.bersagli, T.mira[st.bersagli]]],
    tratto: c.tratto ? { nome: T.temi[k] ? `${T.temi[k]} · ${T.tratti[c.tratto].nome}` : T.tratti[c.tratto].nome, fa: T.tratti[c.tratto].fa } : null,
    fa: c.leggendaria ? T.fa.tito : T.faClasse[c.classe],
  };
}
