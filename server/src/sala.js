/* Le regole della sala, senza rete: chi cerca un avversario aspetta qui, e la sala mette insieme due persone dando
   loro il codice di una stanza nuova (stanza.js). Se nessuno arriva entro DIRETTA.cerca millesimi la sala lo dice
   («nessuno») e il telefono gioca col bot. Il Durable Object (index.js) attacca i WebSocket a queste funzioni; le
   prove (scripts/prova-diretta.mjs) le fanno girare con un orologio finto.
   Per ora si accoppia in ordine di arrivo: con pochi giocatori conta trovare qualcuno. Quando saranno tanti si
   sceglierà chi ha coppe vicine (la funzione «scegli»).

   Messaggio dal telefono: { t: 'cerca', v, nome, mazzo, coppe, livello }.
   Messaggi al telefono: { t: 'trovato', stanza, avversario: { nome, livello, coppe } }, { t: 'nessuno' },
   { t: 'errore', perche }. Dopo uno di questi la sala ha finito con quel telefono. */
import { DIRETTA, CARTE, MAZZO } from '../../tre-torri/sim/config.js';

// le carte che un telefono può mettere nel mazzo: tutte tranne quelle che usa solo il bot
const GIOCABILI = Object.keys(CARTE).filter((k) => !CARTE[k].soloBot);
const mazzoValido = (m) => Array.isArray(m) && m.length === MAZZO.carte && new Set(m).size === MAZZO.carte && m.every((k) => GIOCABILI.includes(k));
// il nome come si può mostrare, come nella stanza
const nomePulito = (n) => String(n || '').replace(/[<>&"'`]/g, '').trim().slice(0, DIRETTA.nome) || 'Giocatore';
const numero = (n) => (Number.isInteger(n) && n >= 0 ? n : 0);

/** Una sala vuota. caso: il generatore per i codici delle stanze (Math.random sul server). */
export function nuovaSala(caso = Math.random) {
  return { caso, coda: [] };
}

// un codice di stanza a caso, di DIRETTA.cifre lettere e cifre (come lo accetta index.js)
function codice(sala) {
  let c = '';
  for (let i = 0; i < DIRETTA.cifre; i++) c += Math.floor(sala.caso() * 36).toString(36);
  return c;
}

// chi, tra quelli in coda, gioca con chi è appena arrivato: per ora il primo arrivato
const scegli = (coda) => (coda.length ? 0 : -1);

/** Il telefono «id» cerca un avversario. Torna i messaggi da mandare, ognuno col suo telefono: [{ id, m }]. */
export function cerca(sala, id, msg, ora) {
  if (!msg || msg.v !== DIRETTA.versione) return [{ id, m: { t: 'errore', perche: 'versione' } }];
  if (!mazzoValido(msg.mazzo)) return [{ id, m: { t: 'errore', perche: 'mazzo' } }];
  if (sala.coda.some((x) => x.id === id)) return [];
  const io = { id, nome: nomePulito(msg.nome), coppe: numero(msg.coppe), livello: numero(msg.livello) || 1, da: ora };
  const i = scegli(sala.coda);
  if (i < 0) { sala.coda.push(io); return []; }
  const lui = sala.coda.splice(i, 1)[0], stanza = codice(sala);
  const di = (x) => ({ nome: x.nome, livello: x.livello, coppe: x.coppe });
  // tutti e due ricevono lo stesso codice e il nome dell'altro; il lato lo decide la stanza, da chi entra prima
  return [{ id: lui.id, m: { t: 'trovato', stanza, avversario: di(io) } }, { id, m: { t: 'trovato', stanza, avversario: di(lui) } }];
}

/** Il telefono «id» se n'è andato (ha annullato, ha chiuso): esce dalla coda. */
export function esce(sala, id) {
  sala.coda = sala.coda.filter((x) => x.id !== id);
}

/** Il tempo che passa: chi aspetta da più di DIRETTA.cerca riceve «nessuno» ed esce dalla coda. */
export function avanza(sala, ora) {
  const scaduti = sala.coda.filter((x) => ora - x.da >= DIRETTA.cerca);
  sala.coda = sala.coda.filter((x) => ora - x.da < DIRETTA.cerca);
  return scaduti.map((x) => ({ id: x.id, m: { t: 'nessuno' } }));
}
