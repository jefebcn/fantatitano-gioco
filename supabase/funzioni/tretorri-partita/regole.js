/* Le regole della funzione del server, senza rete: le prova scripts/prove/coppe-server.mjs.
   Il server tiene tutto il progresso di chi gioca (supabase/007 e 008): coppe ufficiali e, in «dati», monete,
   diamanti, buste, collezione con i livelli, mazzi e premi del cammino. Le regole sono quelle della home
   (src/casa/nuova/stato.js), qui con l'ora e il caso del server: il telefono ne tiene solo una copia da mostrare.
   Ogni funzione riceve lo stato come lo dà tretorri_srv_stato() e prepara quello da scrivere con
   tretorri_srv_scrivi(): i numeri delle coppe, il progresso, le partite da chiudere, quella da aprire, la risposta.
   - inizia: le partite rimaste aperte contano come perse (chi chiude l'app per non perdere, perde lo stesso); il bot
     lo sceglie il server (botDi); il seme lo tira il server; i livelli delle carte li legge il server.
   - chiudi: la partita si rigioca (verificaBot); se la registrazione non torna, conta come persa.
   - livelli in partita (PR 2b): a inizia il server salva i livelli delle carte del mazzo ({ mio, partita: true }) e li
     manda al telefono, che gioca con quelli; il bot ha i suoi, dal seme (livelliConBot). Le partite aperte prima dei
     livelli (senza «partita») si rigiocano tutte al primo livello, com'erano state giocate.
   - livelliDiretta: i livelli di chi gioca in diretta, per la stanza del server della diretta (con la sua chiave).
   - negozio e consegna (PR 3a): le casse con le probabilità per questo giocatore, e la consegna di una cassa pagata
     (l'acquisto l'ha già controllato index.js con lo store; qui niente tetto del giorno: un pagamento fatto si
     consegna sempre, il tetto spegne il tasto prima del pagamento).
   - rimborsa (Alex, 28/12): il progresso senza quello che aveva dato una cassa rimborsata dallo store.
   - azione: buste (avvia, subito, apri), premi del cammino, salire di livello, mazzi, premi delle missioni.
   - missioni (Alex, 26/12): le conta il server con la sua ora; una partita rifiutata, abbandonata o in cui ci si è
     arresi non conta. */
import * as N from '../../../src/casa/nuova/stato.js';
import { verificaBot, mazzoValido } from '../../../tre-torri/sim/verifica.js';
import { CLASSIFICA_GENERALE as C, HOME_NUOVA as H } from '../../../src/config.js';
import { CARTE } from '../../../tre-torri/sim/config.js';

// i campi che sono solo del telefono: non si salvano sul server e non si mandano indietro
const SOLO_TELEFONO = ['rev', 'conto', 'livelloBot', 'ultimoSeed'];

/** Lo stato del giocatore come lo usa la home: il progresso salvato con sopra le coppe ufficiali. */
export function statoDa(st) {
  const base = st.dati && st.dati.v === N.VERSIONE ? st.dati : N.nuovo();
  return N.leggi(JSON.stringify({ ...base, coppe: st.coppe, record: st.record, arenaMax: st.arenaMax, partite: st.partite }));
}
/** Quello che si salva sul server e si manda al telefono: lo stato senza i campi solo del telefono. */
export function datiDa(S) {
  const d = { ...S };
  for (const k of SOLO_TELEFONO) delete d[k];
  return d;
}
const valori = (S) => ({ coppe: S.coppe, record: S.record, arenaMax: S.arenaMax, partite: { ...S.partite } });
// il piano da scrivere: numeri delle coppe, progresso, partite, e nella risposta lo stato nuovo per il telefono
const piano = (S, chiudi, apri, risposta) => ({ valori: valori(S), dati: datiDa(S), chiudi, apri, risposta: { ...risposta, progresso: datiDa(S) } });

// tutte le partite aperte chiuse come perse
function chiudiAperte(S, aperte) {
  return aperte.map((p) => ({ id: p.id, stato: 'abbandonata', esito: 'sconfitta', coppe: N.registra(S, 'sconfitta').coppe, motivo: 'abbandono' }));
}
// un mazzo che si può giocare: fatto bene, senza carte ancora chiuse dal cammino né da trovare ancora mai trovate
const giocabile = (S, mazzo) => mazzoValido(mazzo) && !mazzo.some((k) => N.bloccata(S, k));

/** Una partita nuova. Contro il bot (tipo 'bot') il seme è un intero da 1 a 2^31-2 tirato dal server e il bot lo
    sceglie il server; in diretta (tipo 'diretta') seme e avversario li dà la stanza, e il risultato lo manda lei. */
export function inizia(st, mazzo, seme, tipo = 'bot') {
  if (tipo !== 'bot' && tipo !== 'diretta') return { errore: 'tipo' };
  const S = statoDa(st);
  if (!giocabile(S, mazzo)) return { errore: 'mazzo' };
  if (st.oggi >= C.partiteGiorno) return { errore: 'troppe' };
  const chiudi = chiudiAperte(S, st.aperte);
  const livelli = N.livelliDi(S, mazzo), salvati = { mio: livelli, partita: true };
  if (tipo === 'diretta') return piano(S, chiudi, { tipo, seme: 0, livello: null, mazzo, livelli: salvati }, { coppe: S.coppe, livelli });
  const livello = N.botDi(S);
  return piano(S, chiudi, { tipo, seme, livello, mazzo, livelli: salvati }, { seme, livello, coppe: S.coppe, livelli });
}

/** Il risultato di una partita in diretta, mandato dal server della diretta, dal lato di questo giocatore: esito e, per
    le missioni, corone prese e se si è arreso. */
export function chiudiDiretta(st, id, esito, { corone = 0, arreso = false } = {}, ora = Date.now()) {
  const p = st.aperte.find((a) => a.id === id && a.tipo === 'diretta');
  if (!p || !['vittoria', 'sconfitta', 'pareggio'].includes(esito)) return { errore: 'partita' };
  const S = statoDa(st);
  const dato = N.registra(S, esito, arreso ? null : { ora, corone });
  return piano(S, [{ id, stato: 'chiusa', esito, coppe: dato.coppe, motivo: 'diretta' }], null, { esito, coppe: dato.coppe, dato });
}

// i livelli con cui si è giocata una partita: quelli salvati a inizia, o null per le partite di prima dei livelli
export const livelliGiocati = (p) => (p && p.livelli && p.livelli.partita && p.livelli.mio && typeof p.livelli.mio === 'object' ? p.livelli.mio : null);

/** La fine di una partita col bot: id della partita, giocate del giocatore, passo della resa (o null). */
export function chiudi(st, id, giocate, resa, ora = Date.now()) {
  const p = st.aperte.find((a) => a.id === id && a.tipo === 'bot');
  if (!p) return { errore: 'partita' };
  const S = statoDa(st);
  const v = verificaBot({ seme: p.seme, livello: p.livello, mazzo: p.mazzo, giocate, resa: resa ?? null, livelli: livelliGiocati(p) });
  const esito = v.errore ? 'sconfitta' : v.esito;
  const arreso = v.motivo === 'resa' && esito === 'sconfitta';
  const dato = N.registra(S, esito, v.errore || arreso ? null : { ora, corone: v.corone[0] });
  const riga = { id, stato: v.errore ? 'rifiutata' : 'chiusa', esito, coppe: dato.coppe, motivo: v.errore ? `errore:${v.errore}` : v.motivo };
  return piano(S, [riga], null, { valida: !v.errore, esito, coppe: dato.coppe, totale: S.coppe, record: S.record, arenaMax: S.arenaMax, dato });
}

// ---------- negozio (PR 3a) ----------
/** Le carte vendibili: quelle senza persone (HOME_NUOVA.negozio.carteBase) più le carte dei giocatori col consenso
    commerciale, che il database dà per player_id (lo stesso nome del modello della carta). */
export function vendibili(playerIds) {
  const si = new Set(Array.isArray(playerIds) ? playerIds : []);
  return [...H.negozio.carteBase, ...Object.keys(CARTE).filter((k) => CARTE[k].modello && si.has(CARTE[k].modello) && !CARTE[k].soloBot)];
}
/** La cassa di un prodotto dello store, o null. */
export const cassaDi = (prodotto) => Object.keys(H.casse).find((n) => H.casse[n].prodotto === prodotto) || null;
/** Il negozio per questo giocatore: per ogni cassa prodotto e probabilità, e quante ne ha prese oggi (solo per
    saperlo: le casse a pagamento non hanno un tetto, Alex 18/12). */
export function negozio(st, neg) {
  const S = statoDa(st), V = vendibili(neg && neg.vendibili);
  const casse = Object.fromEntries(Object.keys(H.casse).map((n) => [n, { prodotto: H.casse[n].prodotto, probabilita: N.probabilita(S, n, V) }]));
  return { casse, vendibili: V, oggi: (neg && neg.oggi) | 0, rimborsi: neg && Array.isArray(neg.rimborsi) ? neg.rimborsi : [] };
}
/** La consegna di una cassa pagata: la apre nel progresso. Torna il piano (con l'acquisto da registrare) o un errore. */
export function consegna(st, acquisto, neg, caso) {
  const nome = cassaDi(acquisto && acquisto.prodotto);
  if (!nome) return { errore: 'prodotto' };
  const S = statoDa(st);
  const d = N.apriCassa(S, nome, caso, vendibili(neg && neg.vendibili));
  return { ...piano(S, [], null, { cassa: d }), acquisto: { ...acquisto, contenuto: d } };
}

/** Un acquisto rimborsato dallo store: il progresso senza quello che la cassa aveva dato. Passa da N.leggi, così un mazzo
    con una carta da trovare che non c'è più torna al mazzo iniziale. */
export function rimborsa(st, contenuto) {
  const S = statoDa(st);
  N.togliCassa(S, contenuto);
  return datiDa(statoDa({ ...st, dati: datiDa(S) }));
}

/**
 * Un'azione sul progresso, con l'ora (millesimi) e il caso del server:
 * avvia, subito, apri (indice della busta), premio (coppe del premio), sali (carta), mazzo ({ mazzi, attivo }),
 * missione ({ periodo, quale }), mercato (cosa: 'gratis' o la carta), stato. neg: il negozio del database, solo per il
 * mercato, che vende le stesse carte delle casse.
 */
export function azione(st, nome, arg, ora, caso, neg = null) {
  const S = statoDa(st);
  // solo lettura: niente da scrivere
  if (nome === 'stato') return { ...piano(S, [], null, {}), leggi: true };
  if (nome === 'avvia') return N.avvia(S, arg, ora) ? piano(S, [], null, {}) : { errore: 'busta' };
  if (nome === 'subito') return N.subito(S, arg, ora) ? piano(S, [], null, {}) : { errore: 'busta' };
  if (nome === 'apri') {
    const d = Number.isInteger(arg) ? N.apri(S, arg, ora, caso) : null;
    return d ? piano(S, [], null, { contenuto: d }) : { errore: 'busta' };
  }
  if (nome === 'premio') {
    const d = Number.isInteger(arg) ? N.prendiPremio(S, arg, caso) : null;
    return d ? piano(S, [], null, { premio: d }) : { errore: 'premio' };
  }
  if (nome === 'missione') {
    const d = arg ? N.prendiMissione(S, arg.periodo, arg.quale, ora, caso) : null;
    return d ? piano(S, [], null, { missione: d }) : { errore: 'missione' };
  }
  if (nome === 'mercato') {
    const d = typeof arg === 'string' ? N.prendiMercato(S, arg, ora, vendibili(neg && neg.vendibili)) : null;
    return d ? piano(S, [], null, { mercato: d }) : { errore: 'mercato' };
  }
  if (nome === 'sali') {
    const livello = typeof arg === 'string' ? N.sali(S, arg, ora) : 0;
    return livello ? piano(S, [], null, { carta: arg, livello }) : { errore: 'livello' };
  }
  if (nome === 'mazzo') {
    const m = arg && Array.isArray(arg.mazzi) ? arg.mazzi : null;
    if (!m || m.length !== S.mazzi.length || !m.every((x) => giocabile(S, x)) || !Number.isInteger(arg.attivo) || arg.attivo < 0 || arg.attivo >= m.length) return { errore: 'mazzo' };
    S.mazzi = m.map((x) => x.slice()); S.attivo = arg.attivo;
    return piano(S, [], null, {});
  }
  return { errore: 'azione' };
}
