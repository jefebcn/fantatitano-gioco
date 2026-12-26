/* Le regole della sala, senza rete: chi cerca un avversario aspetta qui, e la sala mette insieme due persone dando
   loro il codice di una stanza nuova (stanza.js). Se dopo DIRETTA.cerca millesimi in coda non c'è nessun altro la sala
   lo dice («nessuno») e il telefono gioca col bot. Il Durable Object (index.js) attacca i WebSocket a queste funzioni; le
   prove (scripts/prova-diretta.mjs) le fanno girare con un orologio finto.
   Chi con chi (Alex, 26/12): prima due giocatori simili per coppe e forza, poi la zona si allarga col tempo, poi
   chiunque (DIRETTA.zone). Vale la zona di chi dei due aspetta da più tempo; tra più avversari possibili si prende il
   più simile. Coppe e forza le dice il telefono: servono solo a scegliere l'avversario, mai per il risultato.

   Messaggio dal telefono: { t: 'cerca', v, nome, mazzo, coppe, livello, forza } (forza: il livello medio di carte del
   mazzo e torri, anche con la virgola).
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

// la zona di chi aspetta da tanti millesimi: l'ultima di DIRETTA.zone già cominciata
const zonaDopo = (attesa) => DIRETTA.zone.reduce((z, x) => (attesa >= x.da ? x : z), DIRETTA.zone[0]);
// quanto sono diversi due giocatori: coppe e forza pesate con la prima zona (1 è il suo bordo)
const diversi = (a, b) => Math.abs(a.coppe - b.coppe) / DIRETTA.zone[0].coppe + Math.abs(a.forza - b.forza) / DIRETTA.zone[0].forza;
// a e b possono giocare insieme adesso? Vale la zona di chi aspetta da più tempo
function vanno(a, b, ora) {
  const z = zonaDopo(ora - Math.min(a.da, b.da));
  return z.coppe === undefined || (Math.abs(a.coppe - b.coppe) <= z.coppe && Math.abs(a.forza - b.forza) <= z.forza);
}
// il più simile a «io» tra quelli in coda che possono giocare con lui adesso, o null
const scegli = (coda, io, ora) => coda.filter((x) => x !== io && vanno(io, x, ora)).sort((a, b) => diversi(io, a) - diversi(io, b))[0] || null;

// due che si sono trovati: escono dalla coda, e tutti e due ricevono lo stesso codice e il nome dell'altro; il lato lo
// decide la stanza, da chi entra prima
function insieme(sala, a, b) {
  sala.coda = sala.coda.filter((x) => x !== a && x !== b);
  const stanza = codice(sala), di = (x) => ({ nome: x.nome, livello: x.livello, coppe: x.coppe });
  return [{ id: a.id, m: { t: 'trovato', stanza, avversario: di(b) } }, { id: b.id, m: { t: 'trovato', stanza, avversario: di(a) } }];
}

/** Il telefono «id» cerca un avversario. Torna i messaggi da mandare, ognuno col suo telefono: [{ id, m }]. */
export function cerca(sala, id, msg, ora) {
  if (!msg || msg.v !== DIRETTA.versione) return [{ id, m: { t: 'errore', perche: 'versione' } }];
  if (!mazzoValido(msg.mazzo)) return [{ id, m: { t: 'errore', perche: 'mazzo' } }];
  if (sala.coda.some((x) => x.id === id)) return [];
  const forza = Number.isFinite(msg.forza) && msg.forza >= 1 ? msg.forza : 1;
  const io = { id, nome: nomePulito(msg.nome), coppe: numero(msg.coppe), livello: numero(msg.livello) || 1, forza, da: ora };
  const lui = scegli(sala.coda, io, ora);
  if (lui) return insieme(sala, lui, io);
  sala.coda.push(io);
  return [];
}

/** Il telefono «id» se n'è andato (ha annullato, ha chiuso): esce dalla coda. */
export function esce(sala, id) {
  sala.coda = sala.coda.filter((x) => x.id !== id);
}

/** Il tempo che passa: le zone si allargano, e chi era troppo diverso adesso può andare bene (chi aspetta da più tempo
    sceglie per primo). Chi resta solo in coda da DIRETTA.cerca millesimi riceve «nessuno» ed esce. */
export function avanza(sala, ora) {
  const out = [];
  for (const io of sala.coda.slice().sort((a, b) => a.da - b.da)) {
    if (!sala.coda.includes(io)) continue;
    const lui = scegli(sala.coda, io, ora);
    if (lui) out.push(...insieme(sala, io, lui));
  }
  const [solo] = sala.coda;
  if (sala.coda.length === 1 && ora - solo.da >= DIRETTA.cerca) { sala.coda = []; out.push({ id: solo.id, m: { t: 'nessuno' } }); }
  return out;
}
