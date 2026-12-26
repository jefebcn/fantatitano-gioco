/* La verifica sul server di una partita contro il bot (classifica generale, Alex 17/12): il telefono manda solo le
   giocate di chi gioca e, se c'è, il passo della resa; il server rigioca la partita dal seme che ha dato lui, col bot
   che gioca da sé (così la parte del bot non si può truccare), e guarda com'è finita.
   Rifà quello che fa la pagina della partita (tre-torri/app/avvio.js): a ogni passo prima le giocate del giocatore
   fatte a quel passo, poi la resa se è lì, poi il bot che pensa, poi il passo. Una giocata che non si poteva fare,
   giocate fuori ordine o una partita che non finisce: la partita non vale. */
import { CARTE, MAZZO, RITARDO_GIOCATA, PASSI_SECONDO } from './config.js';
import { nuovaPartita, passo, giocata, arrenditi, improntaStato } from './partita.js';
import { nuovoBot, pensa, mazzoBot, livelliConBot } from './bot.js';

// il tetto dei passi rigiocati: una partita vera finisce molto prima (tempo, supplementari, golden gol)
const TETTO = 60 * 60 * PASSI_SECONDO;
// il seme del bot, preso dal seme della partita come fa la pagina
export const semeBot = (seme) => seme ^ 0x5bd1e995;

// Il mazzo del giocatore va bene: le carte giuste, tutte diverse, nessuna solo del bot.
export function mazzoValido(mazzo) {
  return Array.isArray(mazzo) && mazzo.length === MAZZO.carte && new Set(mazzo).size === mazzo.length
    && mazzo.every((c) => typeof c === 'string' && CARTE[c] && !CARTE[c].soloBot);
}

/**
 * Rigioca e dice com'è finita, dal lato del giocatore (lato 0).
 * dati: { seme, livello (del bot), mazzo (del giocatore), giocate: [{ passo, idCard, x, y }], resa (passo o null),
 *   livelli: i livelli delle carte e delle torri del giocatore ({ carta: livello, torri: livello }, quelli salvati dal server all'inizio); con questi
 *   anche il bot ha i suoi (livelliConBot). Senza (le partite aperte prima dei livelli) tutte le carte sono al primo }.
 * Torna { esito: 'vittoria' | 'sconfitta' | 'pareggio', motivo, corone: [mie, sue], durata (passi), impronta }
 * oppure { errore }.
 */
export function verificaBot({ seme, livello, mazzo, giocate, resa = null, livelli = null }) {
  if (!Number.isInteger(seme) || !mazzoValido(mazzo) || !Array.isArray(giocate)) return { errore: 'dati' };
  const mie = [];
  for (const g of giocate) {
    if (!g || !Number.isInteger(g.passo) || !CARTE[g.idCard] || !Number.isFinite(g.x) || !Number.isFinite(g.y)) return { errore: 'giocata' };
    // la giocata nasce RITARDO_GIOCATA passi prima del passo in cui si esegue
    mie.push({ a: g.passo - RITARDO_GIOCATA, idCard: g.idCard, x: g.x, y: g.y });
  }
  for (let i = 1; i < mie.length; i++) if (mie[i].a < mie[i - 1].a) return { errore: 'ordine' };
  if (resa !== null && !Number.isInteger(resa)) return { errore: 'resa' };
  let s, bot;
  try {
    s = nuovaPartita(seme, [mazzo, mazzoBot(livello, seme)], livelli && typeof livelli === 'object' ? livelliConBot(livelli, livello, seme) : null);
    bot = nuovoBot(1, livello, semeBot(seme));
  } catch { return { errore: 'livello' }; }
  let i = 0;
  while (s.fase !== 'fine') {
    if (s.passo > TETTO) return { errore: 'lunga' };
    while (i < mie.length && mie[i].a === s.passo) {
      const g = mie[i++];
      if (!giocata(s, 0, g.idCard, g.x, g.y)) return { errore: 'mossa', passo: s.passo };
    }
    if (i < mie.length && mie[i].a < s.passo) return { errore: 'ordine' };
    if (resa === s.passo) { arrenditi(s, 0); break; }
    pensa(s, bot);
    passo(s);
  }
  // giocate dopo la fine o una resa dopo la fine: la registrazione non è di questa partita
  if (i < mie.length || (resa !== null && resa > s.passo)) return { errore: 'avanzi' };
  const e = s.esito;
  return {
    esito: e.vince === -1 ? 'pareggio' : e.vince === 0 ? 'vittoria' : 'sconfitta',
    motivo: e.motivo, corone: [e.corone[0], e.corone[1]], durata: e.durata, impronta: improntaStato(s),
  };
}
