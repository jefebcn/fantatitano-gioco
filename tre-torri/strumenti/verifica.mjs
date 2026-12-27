/* Prova della verifica sul server (tre-torri/sim/verifica.js): un bot fa la parte di chi gioca dal telefono, con lo
   stesso ordine della pagina della partita (prima le sue giocate, poi il bot avversario che pensa, poi il passo); il
   server rigioca dal seme con le sole giocate del giocatore e deve trovare lo stesso esito e lo stesso stato finale.
   Poi le registrazioni truccate: una giocata che non si poteva fare, una giocata in più, giocate fuori ordine, un
   mazzo non valido, una resa dopo la fine. E la resa vera, a metà partita. E i livelli delle carte (PR 2b): coi livelli
   giusti la stessa partita; senza, o con un livello cambiato, un'altra.
   Uso: node tre-torri/strumenti/verifica.mjs */
import { CARTE, MAZZO } from '../sim/config.js';
import { nuovaPartita, passo, arrenditi, improntaStato } from '../sim/partita.js';
import { nuovoBot, pensa, mazzoBot, livelliConBot } from '../sim/bot.js';
import { mescola } from '../sim/casuale.js';
import { verificaBot, semeBot } from '../sim/verifica.js';

const giocabili = Object.keys(CARTE).filter((c) => !CARTE[c].soloBot);
const LIVELLI = ['primo', 'facile', 'medio', 'difficile'];
let errori = 0, provate = 0;
const male = (cosa) => { errori++; console.log(`✗ ${cosa}`); };
const esiti = {};

/* La partita come sul telefono: torna i dati da mandare al server e com'è finita davvero. livelli: quelli delle carte
   del giocatore (allora anche il bot ha i suoi), o null per tutto al primo livello. */
function giocaComeIlTelefono(seme, livello, resaA = null, livelli = null) {
  const mazzo = mescola(giocabili, seme + 11).slice(0, MAZZO.carte);
  const L = typeof livelli === 'function' ? livelli(mazzo) : livelli;
  const s = nuovaPartita(seme, [mazzo, mazzoBot(livello, seme)], L ? livelliConBot(L, livello, seme) : null);
  const io = nuovoBot(0, LIVELLI[(seme >> 3) % 4], seme + 3), lui = nuovoBot(1, livello, semeBot(seme));
  const giocate = [];
  let resa = null;
  while (s.fase !== 'fine') {
    const g = pensa(s, io);
    if (g) giocate.push({ passo: g.passo, idCard: g.idCard, x: g.x, y: g.y });
    if (resaA !== null && s.passo === resaA) { resa = s.passo; arrenditi(s, 0); break; }
    pensa(s, lui);
    passo(s);
  }
  const e = s.esito;
  return { dati: { seme, livello, mazzo, giocate, resa, ...(L ? { livelli: L } : {}) }, esito: e.vince === -1 ? 'pareggio' : e.vince === 0 ? 'vittoria' : 'sconfitta', impronta: improntaStato(s) };
}

for (let k = 0; k < 40; k++) {
  const seme = 4242 + k * 9973, livello = LIVELLI[k % 4];
  const vera = giocaComeIlTelefono(seme, livello);
  const v = verificaBot(vera.dati);
  provate++;
  esiti[v.esito] = (esiti[v.esito] || 0) + 1;
  if (v.errore) { male(`seme ${seme} (${livello}): la verifica rifiuta una partita vera (${v.errore})`); continue; }
  if (v.esito !== vera.esito || v.impronta !== vera.impronta) male(`seme ${seme} (${livello}): il server trova ${v.esito}, il telefono ${vera.esito}`);
  // la stessa registrazione col bot di un altro livello non dà la stessa partita
  if (k < 8 && vera.dati.giocate.length) {
    const altro = verificaBot({ ...vera.dati, livello: LIVELLI[(k + 1) % 4] });
    if (!altro.errore && altro.impronta === vera.impronta) male(`seme ${seme}: col bot di un altro livello viene la stessa partita`);
  }
}

// la resa a metà partita
for (let k = 0; k < 6; k++) {
  const seme = 777 + k * 313, vera = giocaComeIlTelefono(seme, 'medio', 600 + k * 100), v = verificaBot(vera.dati);
  provate++;
  if (v.errore || v.esito !== 'sconfitta' || v.motivo !== 'resa' || v.impronta !== vera.impronta) male(`resa al passo ${vera.dati.resa}: ${JSON.stringify(v)}`);
}

// i livelli delle carte e, una volta sì e una no, anche delle torri, come le partite di prima. Coi livelli giusti la stessa partita; senza livelli o con un livello in più, un'altra
for (let k = 0; k < 12; k++) {
  const seme = 31337 + k * 7919, livello = LIVELLI[1 + (k % 3)];
  const vera = giocaComeIlTelefono(seme, livello, null, (m) => ({ ...Object.fromEntries(m.map((c, i) => [c, 1 + ((k + i) % 9)])), ...(k % 2 ? { torri: 2 + k % 8 } : {}) }));
  const v = verificaBot(vera.dati);
  provate++;
  if (v.errore || v.esito !== vera.esito || v.impronta !== vera.impronta) { male(`livelli, seme ${seme}: il server trova ${JSON.stringify(v).slice(0, 80)}, il telefono ${vera.esito}`); continue; }
  const senza = verificaBot({ ...vera.dati, livelli: null });
  if (!senza.errore && senza.impronta === vera.impronta) male(`livelli, seme ${seme}: senza livelli viene la stessa partita`);
  const c0 = vera.dati.mazzo.find((c) => !CARTE[c].azione), piu = verificaBot({ ...vera.dati, livelli: { ...vera.dati.livelli, [c0]: vera.dati.livelli[c0] % 9 + 1 } });
  if (!piu.errore && piu.impronta === vera.impronta) male(`livelli, seme ${seme}: con un livello cambiato viene la stessa partita`);
}
// il bot difficile insegue chi è più forte e quello facile no (27/12). Il server ritrova uguale anche una partita così
{
  const alti = (m) => ({ ...Object.fromEntries(m.map((c) => [c, 12])), torri: 9 });
  const vera = giocaComeIlTelefono(424242, 'difficile', null, alti), v = verificaBot(vera.dati);
  if (v.errore || v.impronta !== vera.impronta) male(`bot che insegue: ${JSON.stringify(v).slice(0, 80)}`);
  for (let k = 1; k < 40; k++) {
    const dif = livelliConBot(alti(vera.dati.mazzo), 'difficile', k)[1], fac = livelliConBot(alti(vera.dati.mazzo), 'facile', k)[1];
    if (Object.entries(dif).some(([c, n]) => (c === 'torri' ? n < 6 || n > 8 : n < 9 || n > 11)) || Object.values(fac).some((n) => n > 2)) { male(`bot che insegue, seme ${k}: ${JSON.stringify([dif, fac])}`); break; }
  }
}
// al primo livello i livelli non cambiano niente: la partita è quella di sempre, uguale bit per bit
{
  const a = giocaComeIlTelefono(5555, 'primo'), b = giocaComeIlTelefono(5555, 'primo', null, (m) => Object.fromEntries(m.map((c) => [c, 1])));
  if (a.impronta !== b.impronta) male('al primo livello la partita cambia');
}

// le registrazioni truccate
const base = giocaComeIlTelefono(99991, 'difficile').dati;
const prova = (cosa, dati, attesa) => {
  const v = verificaBot(dati);
  // «altra»: o la rifiuta o viene un'altra partita, mai la stessa
  if (attesa === 'errore' ? !v.errore : !v.errore && v.impronta === verificaBot(base).impronta) male(`${cosa}: ${JSON.stringify(v).slice(0, 120)}`);
};
// tutte le carte giocate subito al primo passo: il fiato non basta
prova('giocate senza fiato', { ...base, giocate: base.mazzo.slice(0, 4).map((c) => ({ passo: 0, idCard: c, x: 9000, y: 8000 })) }, 'errore');
prova('carta fuori dal mazzo', { ...base, giocate: [{ passo: 300, idCard: 'tito', x: 9000, y: 8000 }, ...base.giocate] }, 'errore');
prova('giocate fuori ordine', { ...base, giocate: base.giocate.slice().reverse() }, base.giocate.length > 1 ? 'errore' : 'altra');
prova('mazzo con una carta doppia', { ...base, mazzo: [base.mazzo[0], ...base.mazzo.slice(0, MAZZO.carte - 1)] }, 'errore');
prova('mazzo con una carta del bot', { ...base, mazzo: [...base.mazzo.slice(0, MAZZO.carte - 1), Object.keys(CARTE).find((c) => CARTE[c].soloBot) || 'nessuna'] }, 'errore');
prova('resa dopo la fine', { ...base, resa: 999999 }, 'errore');
prova('livello del bot che non c\'è', { ...base, livello: 'inventato' }, 'errore');
prova('una giocata in meno', { ...base, giocate: base.giocate.slice(1) }, 'altra');

console.log(`verifica: ${provate} partite rigiocate dal server (${Object.entries(esiti).map(([e, n]) => `${e} ${n}`).join(', ')}), 8 registrazioni truccate: ${errori ? errori + ' errori' : 'tutto come sul telefono, i trucchi non passano'}`);
process.exit(errori ? 1 : 0);
