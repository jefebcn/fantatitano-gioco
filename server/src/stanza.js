/* Le regole della stanza di una partita in diretta, senza rete: chi entra, quando si parte, le giocate, il tempo, chi
   esce e rientra, la fine. Il Durable Object (index.js) attacca i WebSocket a queste funzioni; le prove
   (scripts/prova-diretta.mjs) le fanno girare con un orologio finto e due telefoni finti.
   Il server fa girare la stessa partita dei telefoni (tre-torri/sim): è lui a dire quale giocata vale e a quale passo
   si esegue, e chi ha vinto. Ai telefoni manda solo le giocate di tutti e fin dove si può andare avanti (il «turno»):
   ognuno rifà la partita da sé e la vede uguale, perché è a numeri interi e col seed.

   Messaggi dal telefono: { t: 'entra', v, nome, mazzo, chiave?, ospite?, partita? } (partita: il numero dato dal server
   delle coppe, per la classifica generale; a fine partita risultati() dice chi ha vinto per ogni numero; chiave per rientrare; ospite: chi apre il
   link della sfida di un amico, che entra solo se l'amico è già lì ad aspettarlo), { t: 'gioca', n, carta, x, y } (n: il
   numero della giocata per quel telefono), { t: 'resa' }, { t: 'annulla' } (chi aspetta ci rinuncia prima del via:
   la stanza si chiude).
   Errori: 'scaduta' per l'ospite che arriva in una stanza vuota o chiusa (sfida scaduta o annullata).
   Messaggi al telefono: { t: 'attesa' } (dentro, si aspetta l'altro), { t: 'via', lato, chiave, seme, mazzi, livelli,
   nomi, giocate, fino, resa } (la partita: a chi rientra anche le giocate già fatte; livelli: quelli delle carte dei
   due, o null se sono tutte al primo), { t: 'turno', fino, giocate, resa? },
   { t: 'no', n, perche } (giocata rifiutata), { t: 'fine', esito, impronta }, { t: 'assente', lato } e { t:
   'rientrato', lato } (l'altro è uscito o è tornato), { t: 'errore', perche } (poi la stanza chiude quel telefono).
   Livelli delle carte (PR 2b): chi entra col numero di una partita ufficiale gioca coi livelli che il server delle
   coppe ha salvato all'inizio; il Durable Object (index.js) glieli chiede e li passa con livelliArrivati(). Finché
   non arrivano (al massimo DIRETTA.livelli millesimi) non si parte. Chi non ha il numero (la sfida a un amico, chi non
   è collegato all'account) gioca con carte e torri al livello «amichevole» di LIVELLI_CARTE e LIVELLI_TORRI. */
import { DIRETTA, CARTE, MAZZO, PASSO_MS, LIVELLI_CARTE, LIVELLI_TORRI } from '../../tre-torri/sim/config.js';
import { nuovaPartita, passo, controlla, arrenditi, improntaStato } from '../../tre-torri/sim/partita.js';

// le carte che un telefono può mettere nel mazzo: tutte tranne quelle che usa solo il bot
const GIOCABILI = Object.keys(CARTE).filter((k) => !CARTE[k].soloBot);
const mazzoValido = (m) => Array.isArray(m) && m.length === MAZZO.carte && new Set(m).size === MAZZO.carte && m.every((k) => GIOCABILI.includes(k));
// il nome come si può mostrare: niente segni che cambierebbero una pagina, non troppo lungo
const nomePulito = (n) => String(n || '').replace(/[<>&"'`]/g, '').trim().slice(0, DIRETTA.nome) || 'Giocatore';

/** Una stanza vuota, nata all'ora «ora» (millesimi). caso: il generatore per seed e chiavi (Math.random sul server). */
export function nuovaStanza(ora, caso = Math.random) {
  return { nata: ora, caso, giocatori: [], s: null, inizio: 0, giocate: [], nuove: [], resa: null, finita: false, chiusa: false };
}

// un messaggio per un lato (0 o 1) o per tutti e due
const a = (lato, m) => ({ lato, m });
const tutti = (m) => [a(0, m), a(1, m)];

// la partita per un telefono: seed, mazzi, nomi e tutto quello che è già successo (chi rientra rifà da capo)
function via(st, lato) {
  const g = st.giocatori;
  return a(lato, { t: 'via', lato, chiave: g[lato].chiave, seme: st.s.seme, mazzi: [g[0].mazzo, g[1].mazzo], livelli: st.s.livelli || null, nomi: [g[0].nome, g[1].nome],
    giocate: st.giocate.slice(), fino: st.s.passo, resa: st.resa });
}

/** Un telefono entra (o rientra con la sua chiave). Torna i messaggi da mandare; quello di chi entra ha anche il lato. */
export function entra(st, msg, ora) {
  if (st.chiusa) return [a(null, { t: 'errore', perche: msg && msg.ospite ? 'scaduta' : 'stanza chiusa' })];
  if (!msg || msg.v !== DIRETTA.versione) return [a(null, { t: 'errore', perche: 'versione' })];
  // chi rientra: stessa chiave, stesso lato, la partita da capo fin qui
  const gia = msg.chiave ? st.giocatori.findIndex((g) => g.chiave === msg.chiave) : -1;
  if (gia >= 0) {
    st.giocatori[gia].assente = null;
    if (!st.s) return parti(st, ora) || [a(gia, { t: 'attesa', chiave: st.giocatori[gia].chiave })];
    return [via(st, gia), a(1 - gia, { t: 'rientrato', lato: gia })];
  }
  if (st.giocatori.length >= 2) return [a(null, { t: 'errore', perche: 'stanza piena' })];
  // chi apre il link di una sfida entra solo se chi l'ha mandato è lì: se no la sfida è scaduta o annullata
  if (msg.ospite && st.giocatori.length === 0) return [a(null, { t: 'errore', perche: 'scaduta' })];
  if (!mazzoValido(msg.mazzo)) return [a(null, { t: 'errore', perche: 'mazzo' })];
  const lato = st.giocatori.length;
  const partita = typeof msg.partita === 'string' && /^[0-9a-f-]{36}$/.test(msg.partita) ? msg.partita : null;
  // chi ha il numero di una partita ufficiale aspetta i suoi livelli dal server delle coppe (chiedi), gli altri no
  st.giocatori.push({ nome: nomePulito(msg.nome), mazzo: msg.mazzo.slice(), chiave: Math.floor(st.caso() * 2 ** 48).toString(36) + lato, assente: null, prossimo: 0,
    partita, livelli: null, chiedi: !!partita, entrato: ora });
  return parti(st, ora) || [a(lato, { t: 'attesa', chiave: st.giocatori[lato].chiave })];
}

/* Si parte quando ci sono tutti e due e nessuno è fuori (chi ha creato la sfida può essere andato a mandare il link
   su WhatsApp: si aspetta che torni). Torna i messaggi del via, o null se non si parte ancora. */
function parti(st, ora) {
  const g = st.giocatori;
  if (st.s || g.length < 2 || g.some((x) => x.assente !== null || x.chiedi)) return null;
  // i livelli di ognuno: quelli dal server delle coppe, o carte e torri al livello delle amichevoli
  const livelli = g.map((x) => x.livelli || ({ ...Object.fromEntries(x.mazzo.map((c) => [c, LIVELLI_CARTE.amichevole])), torri: LIVELLI_TORRI.amichevole }));
  st.s = nuovaPartita(1 + Math.floor(st.caso() * 0x7ffffffe), [g[0].mazzo, g[1].mazzo], livelli);
  st.inizio = ora;
  return [via(st, 0), via(st, 1)];
}

/** I livelli delle carte di un giocatore, arrivati dal server delle coppe ({ carta: livello }, o null se non ci sono:
    allora gioca al primo livello). Torna i messaggi del via, se adesso si parte. */
export function livelliArrivati(st, lato, livelli, ora) {
  const g = st.giocatori[lato];
  if (!g || !g.chiedi) return [];
  g.chiedi = false;
  g.livelli = livelli && typeof livelli === 'object' && !Array.isArray(livelli) ? livelli : null;
  return parti(st, ora) || [];
}
// chi deve ancora avere i livelli dal server delle coppe (per il Durable Object, che glieli chiede una volta)
export const daChiedere = (st) => st.giocatori.map((g, lato) => (g.chiedi && !g.chiesto ? lato : -1)).filter((l) => l >= 0);

/** Un messaggio di gioco da un telefono già dentro (lato): una giocata o la resa. Torna i messaggi da mandare. */
export function ricevi(st, lato, msg, ora) {
  // chi aspetta l'amico e ci rinuncia: la stanza si chiude, e chi arriva dopo col link trova la sfida scaduta
  if (msg && msg.t === 'annulla' && !st.s) {
    st.chiusa = true;
    return st.giocatori.length > 1 ? [a(1 - lato, { t: 'errore', perche: 'scaduta' })] : [];
  }
  if (!st.s || st.finita || !msg) return [];
  if (msg.t === 'resa') {
    // la resa vale al passo che il server sta per fare: i telefoni la applicano lì, prima di quel passo
    st.resa = { lato, passo: st.s.passo };
    arrenditi(st.s, lato);
    return [...tutti({ t: 'turno', fino: st.s.passo, giocate: svuota(st), resa: st.resa }), ...fine(st)];
  }
  if (msg.t !== 'gioca') return [];
  const n = msg.n | 0, x = msg.x | 0, y = msg.y | 0, carta = String(msg.carta || '');
  // le giocate di un telefono arrivano in ordine: una vecchia o ripetuta non vale
  if (n < st.giocatori[lato].prossimo) return [];
  st.giocatori[lato].prossimo = n + 1;
  const perche = CARTE[carta] ? controlla(st.s, lato, carta, x, y) : 'carta';
  if (perche) return [a(lato, { t: 'no', n, perche })];
  /* Valida adesso, si esegue fra DIRETTA.ritardo passi: intanto arriva ai due telefoni. Se quando tocca non vale più
     (il fiato speso prima da un'altra giocata), la partita la salta da sola, uguale sul server e sui telefoni. */
  const g = { passo: st.s.passo + DIRETTA.ritardo, giocatore: lato, idCard: carta, x, y };
  st.s.giocate.push({ ...g });
  st.giocate.push(g);
  st.nuove.push(g);
  return [];
}

// le giocate nuove da mandare col prossimo turno
function svuota(st) { const n = st.nuove; st.nuove = []; return n; }

// la fine: esito e impronta dello stato, per vedere che i telefoni hanno visto la stessa partita
function fine(st) {
  if (st.finita || !st.s || st.s.fase !== 'fine') return [];
  st.finita = true;
  return tutti({ t: 'fine', esito: st.s.esito, impronta: improntaStato(st.s) });
}

/** Il tempo che passa: la partita va avanti fino all'ora, e a ogni DIRETTA.turno passi parte un turno. Controlla anche
    chi è assente da troppo (ha perso) e la stanza che aspetta da troppo (si chiude). Da chiamare spesso. */
export function avanza(st, ora) {
  const out = [];
  if (!st.s) {
    // i livelli che non arrivano in tempo: si parte con quel giocatore al primo livello
    let tardi = false;
    for (const g of st.giocatori) if (g.chiedi && ora - g.entrato > DIRETTA.livelli) { g.chiedi = false; tardi = true; }
    const p = tardi ? parti(st, ora) : null;
    if (p) return p;
    if (ora - st.nata > DIRETTA.attesa) { st.chiusa = true; out.push(...st.giocatori.map((_, i) => a(i, { t: 'errore', perche: 'nessun avversario' }))); }
    return out;
  }
  if (st.finita) return out;
  // chi è fuori da troppo si arrende; se sono fuori tutti e due, la stanza si chiude senza vincitore
  const fuori = st.giocatori.map((g) => g.assente !== null && ora - g.assente > DIRETTA.assenza);
  if (fuori[0] && fuori[1]) { st.chiusa = st.finita = true; return out; }
  const perso = fuori.indexOf(true);
  if (perso >= 0) return ricevi(st, perso, { t: 'resa' }, ora);
  const meta = Math.floor((ora - st.inizio) / PASSO_MS);
  let turni = false;
  while (st.s.passo < meta && st.s.fase !== 'fine') {
    passo(st.s);
    if (st.s.passo % DIRETTA.turno === 0) turni = true;
  }
  if (turni || st.s.fase === 'fine') out.push(...tutti({ t: 'turno', fino: st.s.passo, giocate: svuota(st) }));
  out.push(...fine(st));
  return out;
}

/** Un telefono si è staccato (rete persa, pagina chiusa): ha DIRETTA.assenza millesimi per rientrare. */
export function esce(st, lato, ora) {
  const g = st.giocatori[lato];
  if (!g || g.assente !== null) return [];
  g.assente = ora;
  // prima del via si aspetta che torni, fino a DIRETTA.attesa dalla nascita della stanza
  if (!st.s) return [];
  return st.finita ? [] : [a(1 - lato, { t: 'assente', lato })];
}

/** A partita finita, il risultato da mandare al server delle coppe: una riga per ogni giocatore che ha un numero di
    partita (le amichevoli non ne hanno). Una volta sola: dopo torna una lista vuota. */
export function risultati(st) {
  if (!st.finita || st.riferito || !st.s || !st.s.esito) return [];
  st.riferito = true;
  const { vince: v, corone, motivo } = st.s.esito;
  // corone e arreso servono alle missioni: chi si arrende o se ne va non le fa avanzare
  return st.giocatori.map((g, lato) => (g.partita ? { id: g.partita, esito: v === -1 ? 'pareggio' : v === lato ? 'vittoria' : 'sconfitta',
    corone: corone[lato], arreso: motivo === 'resa' && v === 1 - lato } : null)).filter(Boolean);
}
