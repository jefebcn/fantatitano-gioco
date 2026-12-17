/* Le regole della funzione del server per la classifica generale, senza rete: le prova scripts/prove/coppe-server.mjs.
   Ricevono lo stato del giocatore come lo dà tretorri_srv_stato() e preparano quello da scrivere con
   tretorri_srv_scrivi(): i nuovi numeri, le partite da chiudere, quella da aprire.
   - inizia: le partite rimaste aperte contano come perse (chi chiude l'app per non perdere, perde lo stesso); il bot
     lo sceglie il server dalle coppe ufficiali, come la home (botDi); il seme lo tira il server.
   - chiudi: la partita si rigioca (verificaBot). Se la registrazione non torna, la partita conta come persa. */
import { contaCoppe, botDi } from '../../../src/casa/nuova/stato.js';
import { verificaBot, mazzoValido } from '../../../tre-torri/sim/verifica.js';
import { CLASSIFICA_GENERALE as C } from '../../../src/config.js';

// i numeri del giocatore come li vuole contaCoppe
const numeri = (st) => ({ coppe: st.coppe, record: st.record, arenaMax: st.arenaMax, partite: { ...st.partite } });

// tutte le partite aperte chiuse come perse
function chiudiAperte(R, aperte, tranne = null) {
  const chiudi = [];
  for (const p of aperte) {
    if (p.id === tranne) continue;
    chiudi.push({ id: p.id, stato: 'abbandonata', esito: 'sconfitta', coppe: contaCoppe(R, 'sconfitta'), motivo: 'abbandono' });
  }
  return chiudi;
}

/** Una partita nuova. Contro il bot (tipo 'bot') il seme è un intero da 1 a 2^31-2 tirato dal server e il bot lo
    sceglie il server; in diretta (tipo 'diretta') seme e avversario li dà la stanza, e il risultato lo manda lei. */
export function inizia(st, mazzo, seme, tipo = 'bot') {
  if (tipo !== 'bot' && tipo !== 'diretta') return { errore: 'tipo' };
  if (!mazzoValido(mazzo)) return { errore: 'mazzo' };
  if (st.oggi >= C.partiteGiorno) return { errore: 'troppe' };
  const R = numeri(st);
  const chiudi = chiudiAperte(R, st.aperte);
  if (tipo === 'diretta') return { valori: R, chiudi, apri: { tipo, seme: 0, livello: null, mazzo }, risposta: { coppe: R.coppe } };
  const livello = botDi(R);
  return { valori: R, chiudi, apri: { tipo, seme, livello, mazzo }, risposta: { seme, livello, coppe: R.coppe } };
}

/** Il risultato di una partita in diretta, mandato dal server della diretta: esito dal lato di questo giocatore. */
export function chiudiDiretta(st, id, esito) {
  const p = st.aperte.find((a) => a.id === id && a.tipo === 'diretta');
  if (!p || !['vittoria', 'sconfitta', 'pareggio'].includes(esito)) return { errore: 'partita' };
  const R = numeri(st);
  const coppe = contaCoppe(R, esito);
  return { valori: R, chiudi: [{ id, stato: 'chiusa', esito, coppe, motivo: 'diretta' }], apri: null, risposta: { esito, coppe } };
}

/** La fine di una partita: id della partita, giocate del giocatore, passo della resa (o null). */
export function chiudi(st, id, giocate, resa) {
  const p = st.aperte.find((a) => a.id === id && a.tipo === 'bot');
  if (!p) return { errore: 'partita' };
  const R = numeri(st);
  const v = verificaBot({ seme: p.seme, livello: p.livello, mazzo: p.mazzo, giocate, resa: resa ?? null });
  const esito = v.errore ? 'sconfitta' : v.esito;
  const coppe = contaCoppe(R, esito);
  const riga = { id, stato: v.errore ? 'rifiutata' : 'chiusa', esito, coppe, motivo: v.errore ? `errore:${v.errore}` : v.motivo };
  return { valori: R, chiudi: [riga], apri: null, risposta: { valida: !v.errore, esito, coppe, totale: R.coppe, record: R.record, arenaMax: R.arenaMax } };
}
