/* Lo stato della home di Tre Torri e le sue regole, senza pagina: coppe e arene, livello, buste a tempo, mazzi,
   esito della partita. Tutto quello che cambia nel tempo riceve l'ora (in millesimi) da fuori, e il caso da una
   funzione: così le prove (scripts/prova-home-nuova.mjs) lo fanno girare sempre uguale, anche senza browser.
   Lo stato sta sul telefono (localStorage) e, dentro Fantatitano, anche sull'account (account.js, regola in scegli). */
import { HOME_NUOVA as H } from '../../config.js';
import { CARTE, QUANTE, MAZZO_INIZIALE, fiatoDi, ruoloDi, carta } from './carte.js';
import { LIVELLI_CARTE, LIVELLI_TORRI } from '../../../tre-torri/sim/config.js';

const ORA = 3600e3;
/** Le carte che danno i premi del cammino: chi comincia non le ha. */
export const CHIUSE = H.cammino.premi.filter((p) => p.carta).map((p) => p.carta);
// le carte chiuse che conoscevano i salvataggi fatti prima che se ne aggiungessero altre (Prandelli, 17/12)
const CHIUSE_PRIMA = ['fusco', 'tito'];
// versione 2: Tre Torri, con coppe e carte della partita. I salvataggi della prova di prima tengono solo nome e saldi
export const VERSIONE = 2;

// cosa si conta nelle missioni, e il nome del premio di chi le fa tutte e tre
const COSE = ['partite', 'vittorie', 'corone', 'buste', 'livelli'];
export const TUTTE = 'tutte';
// le monete regalate dal mercato, tra le cose prese oggi
export const GRATIS = 'gratis';

/** Lo stato di chi apre il gioco per la prima volta. */
export function nuovo() {
  return {
    v: VERSIONE, nome: 'Giocatore', esperienza: 0,
    monete: H.inizio.monete, diamanti: H.inizio.diamanti, coppe: H.inizio.coppe, arenaMax: 0,
    buste: Array(H.posti).fill(null), giro: 0,
    mazzi: Array.from({ length: H.mazzi }, () => MAZZO_INIZIALE.slice()), attivo: 0,
    livelloBot: null, partite: { vittorie: 0, sconfitte: 0, pareggi: 0 }, ultimoSeed: 0,
    // record sono le coppe più alte mai fatte, che aprono i premi del cammino. premi sono le coppe dei premi già
    // presi. chiuse sono le carte che si aprono solo col loro premio del cammino
    record: H.inizio.coppe, premi: [], chiuse: CHIUSE.slice(), chiuseNote: CHIUSE.slice(),
    // rev: quante volte è stato salvato; conto: l'account con cui questa copia è stata allineata l'ultima volta
    rev: 0, conto: null,
    // la collezione: per ogni carta il livello e le copie trovate (Alex, 17/12)
    collezione: collezioneNuova(),
    // le missioni: a che giorno e a che settimana si è, quanto si è fatto e quali premi si sono presi
    missioni: { giorno: periodoNuovo(0), settimana: periodoNuovo(0) },
    // il mercato: di che giorno è, e cosa si è già preso (GRATIS o la carta)
    mercato: { n: 0, prese: [] },
  };
}
const periodoNuovo = (n) => ({ n, fatte: {}, prese: [] });
// le missioni salvate, messe in ordine: numeri interi da zero in su, premi presi tra quelli che esistono
function missioniDa(m) {
  const una = (x) => {
    if (!x || typeof x !== 'object' || !Number.isInteger(x.n)) return periodoNuovo(0);
    const fatte = Object.entries(x.fatte && typeof x.fatte === 'object' ? x.fatte : {}).filter(([k, n]) => COSE.includes(k) && Number.isInteger(n) && n > 0);
    return { n: x.n, fatte: Object.fromEntries(fatte), prese: [0, 1, 2, TUTTE].filter((i) => Array.isArray(x.prese) && x.prese.includes(i)) };
  };
  return { giorno: una(m && m.giorno), settimana: una(m && m.settimana) };
}
// il mercato salvato, messo in ordine: un giorno intero, prese senza doppioni tra quelle che esistono
function mercatoDa(m) {
  if (!m || typeof m !== 'object' || !Number.isInteger(m.n)) return { n: 0, prese: [] };
  return { n: m.n, prese: [GRATIS, ...CARTE].filter((k) => Array.isArray(m.prese) && m.prese.includes(k)) };
}
const collezioneNuova = () => Object.fromEntries(CARTE.map((k) => [k, { livello: 1, copie: 0 }]));
// una collezione salvata, messa in ordine: tutte le carte, livelli tra 1 e il tetto, copie da zero in su
function collezioneDa(c) {
  const n = collezioneNuova();
  if (!c || typeof c !== 'object') return n;
  for (const k of CARTE) {
    const x = c[k];
    if (!x) continue;
    const livello = Number.isInteger(x.livello) ? Math.min(LIVELLI_CARTE.massimo, Math.max(1, x.livello)) : 1;
    n[k] = { livello, copie: Number.isInteger(x.copie) && x.copie > 0 ? x.copie : 0 };
  }
  return n;
}

// un mazzo va bene se ha il numero giusto di carte, tutte diverse e tutte esistenti
export const mazzoValido = (m) => Array.isArray(m) && m.length === QUANTE && new Set(m).size === QUANTE && m.every((k) => CARTE.includes(k));

/** Rilegge uno stato salvato; se manca o è rovinato si riparte da capo. Le voci nuove prendono il valore iniziale. */
export function leggi(testo) {
  try {
    const s = JSON.parse(testo);
    const n = nuovo();
    if (!s || typeof s !== 'object') return n;
    // dalla prova di prima restano solo nome, monete, diamanti ed esperienza
    if (s.v !== VERSIONE) return { ...n, nome: s.nome || n.nome, monete: s.monete ?? n.monete, diamanti: s.diamanti ?? n.diamanti, esperienza: s.esperienza ?? 0 };
    const buste = Array.from({ length: H.posti }, (_, i) => (s.buste && s.buste[i] && H.buste[s.buste[i].tipo] ? s.buste[i] : null));
    // i mazzi rovinati (o con carte che non ci sono più) tornano al mazzo iniziale
    const premi = Array.isArray(s.premi) ? s.premi.filter((c) => H.cammino.premi.some((p) => p.coppe === c)) : [];
    /* chi giocava prima dei premi del cammino tiene tutte le carte che aveva (nessuna chiusa). Una carta chiusa che il
       salvataggio non conosceva ancora (chiuseNote) parte chiusa, tranne per chi ha già preso il suo premio. */
    const note = Array.isArray(s.chiuseNote) ? s.chiuseNote : CHIUSE_PRIMA;
    const preso = (k) => premi.includes(H.cammino.premi.find((p) => p.carta === k).coppe);
    const chiuse = Array.isArray(s.chiuse) ? CHIUSE.filter((k) => (note.includes(k) ? s.chiuse.includes(k) : !preso(k))) : [];
    const record = Math.max(Number(s.record) || 0, Number(s.coppe) || 0);
    // e i mazzi con una carta da trovare non ancora trovata (HOME_NUOVA.daTrovare)
    const collezione = collezioneDa(s.collezione), manca = (k) => daTrovare({ collezione }, k);
    const mazzi = n.mazzi.map((m, i) => (Array.isArray(s.mazzi) && mazzoValido(s.mazzi[i]) && !s.mazzi[i].some((k) => chiuse.includes(k) || manca(k)) ? s.mazzi[i] : m));
    const attivo = s.attivo >= 0 && s.attivo < H.mazzi ? s.attivo : 0;
    /* Dal 15/12 il livello del bot non si sceglie più dalla home (Alex: il bot non si dichiara): una scelta salvata prima
       non vale, si torna al bot gentile delle prime partite e poi a quello dell'arena. Resta solo per le prove. */
    const livelloBot = null;
    return { ...n, ...s, partite: { ...n.partite, ...s.partite }, buste, mazzi, attivo, livelloBot, chiuse, chiuseNote: CHIUSE.slice(), premi, record,
      collezione, missioni: missioniDa(s.missioni), mercato: mercatoDa(s.mercato) };
  } catch { return nuovo(); }
}

// ---------- la copia sull'account Fantatitano ----------
// quanto si è giocato: partite, poi esperienza, poi salvataggi (per le cose senza partita, come aprire una busta)
const progresso = (s) => [s.partite.vittorie + s.partite.sconfitte + s.partite.pareggi, s.esperienza, s.rev || 0];
/**
 * Tra la copia sul telefono e quella sull'account «chi», quale tenere, senza chiedere nulla a chi gioca:
 * 'locale', 'remoto' o 'nuovo' (si riparte da capo). Le copie arrivano già rilette con leggi.
 * Una copia del telefono allineata con un altro account non passa a questo: vale quella dell'account, o una nuova.
 * Altrimenti vince chi ha giocato di più; a pari, quella salvata più volte; a pari ancora, quella del telefono.
 */
export function scegli(locale, remoto, chi) {
  const altro = !!locale.conto && locale.conto !== chi;
  if (!remoto) return altro ? 'nuovo' : 'locale';
  if (altro) return 'remoto';
  const a = progresso(locale), b = progresso(remoto);
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return b[i] > a[i] ? 'remoto' : 'locale';
  return 'locale';
}
/** Il nome dell'account, come lo si può mostrare: senza segni che cambierebbero la pagina, e non troppo lungo. */
export const nomeMostrato = (n) => String(n || '').replace(/[<>&"'`]/g, '').trim().slice(0, H.account.nome);

// ---------- coppe, arene, livello ----------
/** L'arena (da 0) che spetta a queste coppe. */
export const arenaDi = (coppe) => H.arene.reduce((k, a, i) => (coppe >= a.da ? i : k), 0);
/** Il livello del giocatore dai punti esperienza (da 1). */
export const livelloGiocatore = (xp) => H.esperienza.livelli.reduce((k, soglia, i) => (xp >= soglia ? i + 1 : k), 1);
/** Il livello delle torri (Alex, 26/12): quello del giocatore, quindi sale con l'esperienza, fino a LIVELLI_TORRI.massimo. */
export const livelloTorri = (S) => Math.min(livelloGiocatore(S.esperienza), LIVELLI_TORRI.massimo);
/** L'esperienza verso il prossimo livello delle torri: { livello, fatti, servono }, o null se sono al massimo. */
export function versoTorri(S) {
  const n = livelloTorri(S);
  return n >= LIVELLI_TORRI.massimo ? null : { livello: n + 1, fatti: S.esperienza, servono: H.esperienza.livelli[n] };
}
/** Le prime partite di chi comincia, finché non vince la prima volta: contro il bot gentile (H.primo). */
export const primePartite = (S) => S.partite.vittorie === 0 && S.partite.sconfitte + S.partite.pareggi < H.primo.partite;
/** Il tutorial dentro la partita (passo 3.2): solo alla primissima partita, se si gioca col bot gentile. */
export const conTutorial = (S, livelloBot) => livelloBot === 'primo' && S.partite.vittorie + S.partite.sconfitte + S.partite.pareggi === 0;
/** Il livello del bot che si incontra: quello scelto, o se non c'è scelta il bot gentile delle prime partite, poi
    quello dell'arena raggiunta. */
export const botDi = (S) => S.livelloBot || (primePartite(S) ? 'primo' : H.arene[S.arenaMax].bot);
/** I livelli del bot in fila (facile, medio, difficile): il tasto della home passa al successivo. */
export const LIVELLI = [...new Set(H.arene.map((a) => a.bot))];
export function cambiaBot(S) { S.livelloBot = LIVELLI[(LIVELLI.indexOf(botDi(S)) + 1) % LIVELLI.length]; return S.livelloBot; }

/**
 * Registra l'esito di una partita (vittoria, sconfitta o pareggio). Torna cosa è cambiato, per mostrarlo:
 * coppe (col segno), monete, esperienza, busta vinta (o null) e il suo posto (da 0, -1 se nessuno), posti pieni,
 * nuova arena (o null), nuovo livello delle torri (o null).
 * partita (facoltativo) { ora, corone }: la partita conta per le missioni; senza (abbandonata, o ci si è arresi) no.
 */
export function registra(S, esito, partita = null) {
  const prima = S.arenaMax, torri = livelloTorri(S);
  let busta = null, pieni = false, posto = -1;
  if (esito === 'vittoria') {
    const libero = S.buste.indexOf(null);
    if (libero < 0) pieni = true;
    else { busta = H.giro[S.giro % H.giro.length]; S.giro++; S.buste[libero] = { tipo: busta, apre: null }; posto = libero; }
  }
  const coppe = contaCoppe(S, esito);
  const monete = H.monete[esito] || 0, xp = H.esperienza[esito] || 0;
  S.monete += monete; S.esperienza += xp;
  if (partita) {
    const corone = Number.isInteger(partita.corone) ? Math.min(3, Math.max(0, partita.corone)) : 0;
    conta(S, partita.ora, { partite: 1, vittorie: esito === 'vittoria' ? 1 : 0, corone });
  }
  return { coppe, monete, xp, busta, posto, pieni, arena: S.arenaMax > prima ? S.arenaMax : null, torri: livelloTorri(S) > torri ? livelloTorri(S) : null };
}

// ---------- le missioni del giorno e della settimana (Alex, 26/12) ----------
export const PERIODI = ['giorno', 'settimana'];
const orologioRoma = new Intl.DateTimeFormat('en-GB', { timeZone: H.missioni.fuso, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
/* Che giorno e che settimana sono a quest'ora (numeri che crescono di uno) e quanti millesimi mancano alla fine, con
   l'orologio di H.missioni.fuso. Il giorno zero, 1/1/1970, era un giovedì: con +3 la settimana comincia il lunedì. */
function quando(ora) {
  const p = Object.fromEntries(orologioRoma.formatToParts(new Date(ora)).map((x) => [x.type, Number(x.value)]));
  const giorno = Math.round(Date.UTC(p.year, p.month - 1, p.day) / (24 * ORA)), settimana = Math.floor((giorno + 3) / 7);
  const resta = 24 * ORA - (p.hour * 3600 + p.minute * 60 + p.second) * 1000;
  return { giorno: { n: giorno, resta }, settimana: { n: settimana, resta: resta + (6 - (giorno + 3) % 7) * 24 * ORA } };
}
// le missioni di adesso: se il giorno o la settimana sono cambiati si riparte da zero
function aggiorna(S, ora) {
  const q = quando(ora);
  for (const p of PERIODI) if (S.missioni[p].n !== q[p].n) S.missioni[p] = periodoNuovo(q[p].n);
  return q;
}
// aggiunge quanto si è fatto ({ cosa: quante }) alle missioni di adesso
function conta(S, ora, cose) {
  aggiorna(S, ora);
  for (const p of PERIODI) for (const [k, n] of Object.entries(cose)) if (n) S.missioni[p].fatte[k] = (S.missioni[p].fatte[k] || 0) + n;
}
/** Le missioni di adesso, da mostrare: per ogni periodo { resta (millesimi), premio, busta, lista: [{ cosa, quante,
    fatte, stato }], tutte: stato }. Gli stati: 'presa', 'pronta' (il premio si può prendere) o 'aperta'. */
export function missioni(S, ora) {
  const q = aggiorna(S, ora);
  return Object.fromEntries(PERIODI.map((p) => {
    const C = H.missioni[p], io = S.missioni[p];
    const lista = C.giri[q[p].n % C.giri.length].map((m, i) => {
      const fatte = Math.min(m.quante, io.fatte[m.cosa] || 0);
      return { ...m, fatte, stato: io.prese.includes(i) ? 'presa' : fatte >= m.quante ? 'pronta' : 'aperta' };
    });
    const tutte = io.prese.includes(TUTTE) ? 'presa' : lista.every((m) => m.fatte >= m.quante) ? 'pronta' : 'aperta';
    return [p, { resta: q[p].resta, premio: C.premio, busta: C.tutte, lista, tutte }];
  }));
}
/** Quanti premi delle missioni aspettano di essere presi (il numero sulla sezione Eventi). */
export const missioniPronte = (S, ora) => Object.values(missioni(S, ora)).reduce((n, m) => n + m.lista.filter((x) => x.stato === 'pronta').length + (m.tutte === 'pronta' ? 1 : 0), 0);
/** Prende il premio di una missione (quale: 0, 1, 2) o quello di tutte e tre (TUTTE: una busta aperta subito). Torna
    { monete, diamanti, xp, busta (il contenuto, o null), torri (il livello nuovo, o null) }, o null se non si può. */
export function prendiMissione(S, periodo, quale, ora, caso = Math.random) {
  if (!PERIODI.includes(periodo)) return null;
  const m = missioni(S, ora)[periodo];
  if ((quale === TUTTE ? m.tutte : (m.lista[quale] || {}).stato) !== 'pronta') return null;
  S.missioni[periodo].prese.push(quale);
  if (quale === TUTTE) {
    const busta = contenuto(m.busta, S.arenaMax, caso, aperte(S));
    incassa(S, busta);
    return { monete: 0, diamanti: 0, xp: 0, busta, torri: null };
  }
  const { monete, diamanti, xp } = m.premio, torri = livelloTorri(S);
  S.monete += monete; S.diamanti += diamanti; S.esperienza += xp;
  return { monete, diamanti, xp, busta: null, torri: livelloTorri(S) > torri ? livelloTorri(S) : null };
}

// ---------- il mercato del giorno (Alex, 28/12) ----------
// un numero tra 0 e 1 sempre uguale per quel giorno e quella carta: il telefono e il server trovano le stesse offerte
function sorte(giorno, k) {
  let h = 2166136261;
  for (const c of `${giorno}:${k}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917);
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
}
/** Il mercato di oggi: { resta (millesimi al prossimo), gratis: { monete, presa }, offerte: [{ carta, rarita, quante,
    prezzo, presa }] }. vendibili: le carte che possono uscire dalle casse, dal server. Restano fuori quelle che questo
    giocatore non può ancora usare e quelle già al livello massimo. Più una rarità pesa, più spesso esce. */
export function mercato(S, ora, vendibili) {
  const q = quando(ora).giorno, M = H.mercato;
  if (S.mercato.n !== q.n) S.mercato = { n: q.n, prese: [] };
  const presa = (k) => S.mercato.prese.includes(k);
  const posto = (k) => Math.log(1 - sorte(q.n, k)) / M.pesi[carta(k).rarita];
  // una carta comprata oggi resta al suo posto anche se con quelle copie è arrivata al massimo
  const carte = daCassa(S, vendibili).filter((k) => !daTrovare(S, k) && (prossimo(S, k) || presa(k)));
  const offerte = carte.sort((a, b) => posto(b) - posto(a)).slice(0, M.offerte)
    .sort((a, b) => H.rarita[carta(b).rarita] - H.rarita[carta(a).rarita] || (a < b ? -1 : 1))
    .map((k) => { const r = carta(k).rarita; return { carta: k, rarita: r, quante: M.quante[r], prezzo: M.prezzo[r], presa: presa(k) }; });
  return { resta: q.resta, gratis: { monete: M.gratis, presa: presa(GRATIS) }, offerte };
}
/** Prende dal mercato di oggi le monete regalate (GRATIS) o compra una carta: una volta sola al giorno. Torna
    { monete } o { carta, quante, prezzo }, o null se non c'è, è già presa o le monete non bastano. */
export function prendiMercato(S, cosa, ora, vendibili) {
  const m = mercato(S, ora, vendibili);
  if (cosa === GRATIS) {
    if (m.gratis.presa) return null;
    S.mercato.prese.push(GRATIS); S.monete += m.gratis.monete;
    return { monete: m.gratis.monete };
  }
  const o = m.offerte.find((x) => x.carta === cosa);
  if (!o || o.presa || S.monete < o.prezzo) return null;
  S.mercato.prese.push(o.carta); S.monete -= o.prezzo; S.collezione[o.carta].copie += o.quante;
  return { carta: o.carta, quante: o.quante, prezzo: o.prezzo };
}

/**
 * Le coppe di una partita: le conta la home e, per la classifica generale, il server (supabase/funzioni), con la
 * stessa regola. R ha coppe, arenaMax, record e partite { vittorie, sconfitte, pareggi }: li aggiorna e torna le coppe
 * guadagnate (col segno). Perdendo non si scende sotto l'inizio dell'arena raggiunta.
 */
export function contaCoppe(R, esito) {
  let coppe = 0;
  if (esito === 'vittoria') { coppe = H.coppe.vittoria; R.partite.vittorie++; }
  else if (esito === 'sconfitta') { coppe = -Math.min(H.coppe.sconfitta, Math.max(0, R.coppe - H.arene[R.arenaMax].da)); R.partite.sconfitte++; }
  else R.partite.pareggi++;
  R.coppe += coppe;
  R.arenaMax = Math.max(R.arenaMax, arenaDi(R.coppe));
  R.record = Math.max(R.record, R.coppe);
  return coppe;
}

/**
 * La classifica generale dalle righe di tretorri_classifica_generale() (posto, nome, coppe, io): i primi «primi» e,
 * se sono più giù, la mia riga a parte. Nome come lo mostra la home (nomeMostrato, «Giocatore» se vuoto), iniziali
 * per il tondo, arena dalle coppe. Righe strane (numeri che non sono numeri) si saltano.
 */
export function classificaGenerale(righe, primi) {
  const buone = (Array.isArray(righe) ? righe : []).filter((r) => r && Number.isInteger(Number(r.posto)) && Number.isInteger(r.coppe) && r.coppe >= 0)
    .map((r) => {
      const nome = nomeMostrato(r.nome) || 'Giocatore';
      const iniziali = nome.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => [...p][0].toUpperCase()).join('') || '?';
      return { posto: Number(r.posto), nome, iniziali, coppe: r.coppe, arena: arenaDi(r.coppe), io: r.io === true };
    });
  // il database manda i primi e, solo se sono più giù, la mia riga in fondo
  const ultima = buone[buone.length - 1], fuori = buone.length > primi && ultima.io;
  return { righe: fuori ? buone.slice(0, -1).slice(0, primi) : buone.slice(0, primi), mia: fuori ? ultima : null };
}

// ---------- fantasy (passo 4.2) ----------
/** La striscia del fantasy in Gioca, dalle righe di tretorri_mio_fantasy(): null (niente da mostrare), oppure
    { tipo: 'fare', lega, resta } se in una lega attiva la formazione della prossima giornata è da fare e scade entro
    F.imminente (la scadenza più vicina prima), se no { tipo: 'ok', lega } con la prima lega attiva (o la prima). */
export function statoFantasy(righe, ora, F) {
  const tutte = (Array.isArray(righe) ? righe : []).filter((r) => r && typeof r.lega === 'string' && r.lega);
  if (!tutte.length) return null;
  const nome = (r) => r.lega.slice(0, F.nome);
  const scade = (r) => (r.scade_at ? Date.parse(r.scade_at) : NaN);
  const daFare = tutte.filter((r) => r.attiva && !r.fatta && scade(r) > ora && scade(r) - ora <= F.imminente)
    .sort((a, b) => scade(a) - scade(b));
  if (daFare.length) return { tipo: 'fare', lega: nome(daFare[0]), resta: scade(daFare[0]) - ora };
  return { tipo: 'ok', lega: nome(tutte.find((r) => r.attiva) || tutte[0]) };
}

/**
 * La classifica delle leghe (passo 4.3) dalle righe di tretorri_classifica_lega(): per ogni lega, nell'ordine in cui
 * arrivano, { id, nome, righe, mia, giocano, iscritti, altri }. righe: i primi C.righe per coppe (poi record, poi squadra), con posto
 * (a pari coppe e record lo stesso), io, squadra, allenatore, colore, iniziali, stemma, coppe; mia: la mia riga se
 * sono oltre i primi C.righe, se no null; altri: i compagni che non giocano ancora. Le mie coppe sono quelle del
 * telefono (S), che sono le più nuove. Colori e stemmi strani si buttano: arrivano da chi ha scritto la sua squadra.
 */
export function classificaLega(righe, S, C) {
  const leghe = new Map();
  const colore = (c) => (typeof c === 'string' && /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(c) ? c : null);
  const stemma = (u) => (typeof u === 'string' && /^https:\/\/[^\s"'<>]+$/.test(u) ? u : null);
  const testo = (t, n) => (typeof t === 'string' ? t.trim().slice(0, n) : '');
  for (const r of Array.isArray(righe) ? righe : []) {
    if (!r || typeof r.lega_id !== 'string' || typeof r.lega !== 'string') continue;
    if (!leghe.has(r.lega_id)) leghe.set(r.lega_id, { id: r.lega_id, nome: testo(r.lega, C.nome), iscritti: Number(r.iscritti) || 0, tutte: [] });
    const io = r.io === true;
    leghe.get(r.lega_id).tutte.push({
      io, squadra: testo(r.squadra, C.testo) || '—', allenatore: testo(r.allenatore, C.testo), colore: colore(r.colore),
      iniziali: testo(r.iniziali, 3).toUpperCase(), stemma: stemma(r.stemma),
      coppe: io ? S.coppe : Number(r.coppe) || 0, record: io ? Math.max(S.record || 0, S.coppe) : Number(r.record) || 0,
    });
  }
  return [...leghe.values()].map((l) => {
    const tutte = l.tutte.sort((a, b) => b.coppe - a.coppe || b.record - a.record || a.squadra.localeCompare(b.squadra));
    tutte.forEach((r, i) => { r.posto = i && tutte[i - 1].coppe === r.coppe && tutte[i - 1].record === r.record ? tutte[i - 1].posto : i + 1; });
    const righe = tutte.slice(0, C.righe), mia = tutte.slice(C.righe).find((r) => r.io) || null;
    return { id: l.id, nome: l.nome, righe, mia, giocano: tutte.length, iscritti: Math.max(l.iscritti, tutte.length), altri: Math.max(0, l.iscritti - tutte.length) };
  });
}

// ---------- buste ----------
/** A che punto è una busta: 'vuoto', 'chiusa' (da avviare), 'apre' (con i millesimi che mancano) o 'pronta'. */
export function comeSta(b, ora) {
  if (!b) return { stato: 'vuoto' };
  if (b.apre === null) return { stato: 'chiusa' };
  return b.apre > ora ? { stato: 'apre', resta: b.apre - ora } : { stato: 'pronta' };
}
/** Le buste pronte adesso (aperte e ancora da prendere). */
export const bustePronte = (S, ora) => S.buste.filter((b) => comeSta(b, ora).stato === 'pronta');
/** Le buste che sono diventate pronte dopo «da» (per esempio mentre si era via): quelle con l'apertura tra da e ora. */
export const prontePoi = (S, da, ora) => bustePronte(S, ora).filter((b) => b.apre > da);
/** C'è già una busta che si sta aprendo? (se ne apre una alla volta) */
export const unaInCorso = (S, ora) => S.buste.some((b) => comeSta(b, ora).stato === 'apre');
/** Fa partire il tempo di una busta chiusa. Torna false se un'altra si sta già aprendo. */
export function avvia(S, i, ora) {
  const b = S.buste[i];
  if (!b || comeSta(b, ora).stato !== 'chiusa' || unaInCorso(S, ora)) return false;
  b.apre = ora + H.buste[b.tipo].ore * ORA;
  return true;
}
/** Quanti diamanti servono per aprire subito una busta (chiusa o che si sta aprendo). */
export function costoSubito(b, ora) {
  const c = comeSta(b, ora);
  const resta = c.stato === 'apre' ? c.resta : c.stato === 'chiusa' ? H.buste[b.tipo].ore * ORA : 0;
  return resta > 0 ? Math.max(1, Math.ceil(resta / 60e3 / H.diamantiOra)) : 0;
}
/** Paga i diamanti e rende la busta pronta. Torna false se non bastano. */
export function subito(S, i, ora) {
  const costo = costoSubito(S.buste[i], ora);
  if (!costo || S.diamanti < costo) return false;
  S.diamanti -= costo; S.buste[i].apre = ora;
  return true;
}
// un numero intero tra da e a, compresi
const tra = (caso, [da, a]) => da + Math.floor(caso() * (a - da + 1));
/**
 * Pesca n carte tra quelle che si possono trovare (aperte, cioè non chiuse dal cammino): prima la rarità coi pesi di
 * H.rarita (tra quelle che hanno almeno una carta), poi una carta di quella rarità. Torna { carta: quante }.
 */
export function pesca(aperte, n, caso = Math.random) {
  const per = {};
  for (const k of aperte) (per[carta(k).rarita] ||= []).push(k);
  const rarita = Object.keys(H.rarita).filter((r) => per[r] && per[r].length);
  const tot = rarita.reduce((s, r) => s + H.rarita[r], 0), fuori = {};
  for (let i = 0; i < n && tot > 0; i++) {
    let x = caso() * tot, r = rarita[rarita.length - 1];
    for (const q of rarita) { if (x < H.rarita[q]) { r = q; break; } x -= H.rarita[q]; }
    const k = per[r][Math.floor(caso() * per[r].length)];
    fuori[k] = (fuori[k] || 0) + 1;
  }
  return fuori;
}
/** Le carte che si possono trovare nelle buste: tutte quelle non chiuse dal cammino. */
export const aperte = (S) => CARTE.filter((k) => !S.chiuse.includes(k));
/** Cosa c'è in una busta: monete (che crescono con l'arena), diamanti e, se si sa quali, le carte da trovare. */
export function contenuto(tipo, arenaMax, caso = Math.random, trovabili = null) {
  const B = H.buste[tipo];
  const d = { tipo, monete: Math.round(tra(caso, B.monete) * (1 + H.perArena * arenaMax)), diamanti: tra(caso, B.diamanti) };
  if (trovabili) d.carte = pesca(trovabili, B.carte, caso);
  return d;
}
// mette nello stato quello che c'era in una busta: monete, diamanti e copie nella collezione
function incassa(S, d) {
  S.monete += d.monete; S.diamanti += d.diamanti;
  for (const [k, n] of Object.entries(d.carte || {})) if (S.collezione[k]) S.collezione[k].copie += n;
}
/** Apre una busta pronta: la toglie dal suo posto, mette nello stato quello che c'era e lo torna. null se non è pronta. */
export function apri(S, i, ora, caso = Math.random) {
  const b = S.buste[i];
  if (comeSta(b, ora).stato !== 'pronta') return null;
  S.buste[i] = null;
  const d = contenuto(b.tipo, S.arenaMax, caso, aperte(S));
  incassa(S, d);
  conta(S, ora, { buste: 1 });
  return d;
}

// ---------- casse del negozio (PR 3a) ----------
/** Le carte che possono uscire da una cassa: quelle vendibili (dal server: carte senza persone e giocatori col
    consenso commerciale) che non sono ancora chiuse dal cammino. */
export const daCassa = (S, vendibili) => (Array.isArray(vendibili) ? vendibili : []).filter((k, i, a) => CARTE.includes(k) && !S.chiuse.includes(k) && a.indexOf(k) === i);
const ALTE = ['epica', 'leggendaria'];
/**
 * Le probabilità di una cassa, da mostrare prima di comprarla: per ogni rarità che può uscire la percentuale di una
 * carta (insieme fanno 100: le rarità che non possono uscire non ci sono) e le carte di quella rarità; quante carte ci
 * sono; la probabilità di almeno un'epica o leggendaria (100 se è sicura).
 */
export function probabilita(S, nome, vendibili) {
  const C = H.casse[nome], per = {};
  for (const k of daCassa(S, vendibili)) (per[carta(k).rarita] ||= []).push(k);
  const rar = Object.keys(H.rarita).filter((r) => per[r]);
  const tot = rar.reduce((n, r) => n + H.rarita[r], 0);
  const carte = C.buste.reduce((n, t) => n + H.buste[t].carte, 0);
  const alta = rar.filter((r) => ALTE.includes(r)).reduce((n, r) => n + H.rarita[r], 0) / (tot || 1);
  return {
    carte,
    rarita: rar.map((r) => ({ rarita: r, percento: Math.round(H.rarita[r] * 1000 / tot) / 10, carte: per[r] })),
    // per difetto e mai 100 se non è sicura: «100%» lo si scrive solo quando lo è davvero
    almenoEpica: !alta ? 0 : C.epica ? 100 : Math.min(99.9, Math.floor((1 - (1 - alta) ** carte) * 1000) / 10),
  };
}
/** Apre una cassa comprata: tutte le sue buste subito, con le sole carte che possono uscire; nella cassa con l'epica
    sicura, se non ne è uscita nessuna, una comune diventa epica. Mette tutto nello stato e torna le buste. */
export function apriCassa(S, nome, caso = Math.random, vendibili = []) {
  const C = H.casse[nome];
  if (!C) return null;
  const pool = daCassa(S, vendibili);
  const buste = C.buste.map((t) => contenuto(t, S.arenaMax, caso, pool));
  const epiche = pool.filter((k) => carta(k).rarita === 'epica');
  const alte = (d) => Object.keys(d.carte || {}).some((k) => ALTE.includes(carta(k).rarita));
  if (C.epica && epiche.length && !buste.some(alte)) {
    // la carta più comune della prima busta lascia il posto a un'epica
    const d = buste[0], via = Object.keys(d.carte).sort((a, b) => H.rarita[carta(b).rarita] - H.rarita[carta(a).rarita])[0];
    if (via) {
      if (--d.carte[via] === 0) delete d.carte[via];
      const e = epiche[Math.floor(caso() * epiche.length)];
      d.carte[e] = (d.carte[e] || 0) + 1;
    }
  }
  for (const d of buste) incassa(S, d);
  return { cassa: nome, buste };
}

/** Toglie quello che una cassa rimborsata aveva dato (Alex, 28/12), come se non fosse mai stata comprata. Le copie si
    tolgono da quelle che ci sono; se sono già servite a salire di livello la carta scende di un livello alla volta, e
    tornano le copie e le monete spese per quel livello. Monete e diamanti si tolgono fino a zero, mai sotto: nessun
    debito. cassa: quello che apriCassa aveva dato ({ buste: [{ monete, diamanti, carte }] }). */
export function togliCassa(S, cassa) {
  for (const d of (cassa && Array.isArray(cassa.buste) ? cassa.buste : [])) {
    for (const [k, n] of Object.entries(d.carte || {})) {
      const c = S.collezione[k];
      if (!c) continue;
      c.copie -= n;
      while (c.copie < 0 && c.livello > 1) {
        c.livello--;
        c.copie += H.livelli.carte[carta(k).rarita][c.livello - 1];
        S.monete += H.livelli.monete[c.livello - 1];
      }
      c.copie = Math.max(0, c.copie);
    }
  }
  const tot = (v) => (cassa && Array.isArray(cassa.buste) ? cassa.buste : []).reduce((n, d) => n + (d[v] || 0), 0);
  S.monete = Math.max(0, S.monete - tot('monete'));
  S.diamanti = Math.max(0, S.diamanti - tot('diamanti'));
}

// ---------- livelli delle carte ----------
/** Il prossimo livello di una carta: quante copie e monete servono, se si può salire adesso. null al tetto. */
export function prossimo(S, k) {
  const c = S.collezione[k];
  if (!c || c.livello >= LIVELLI_CARTE.massimo) return null;
  const carte = H.livelli.carte[carta(k).rarita][c.livello - 1], monete = H.livelli.monete[c.livello - 1];
  return { livello: c.livello + 1, carte, monete, puo: c.copie >= carte && S.monete >= monete && !S.chiuse.includes(k) };
}
/** Sale di un livello: paga copie e monete, e all'ora data conta per le missioni. Torna il nuovo livello, o 0 se non si
    può. */
export function sali(S, k, ora) {
  const p = prossimo(S, k);
  if (!p || !p.puo) return 0;
  S.collezione[k].copie -= p.carte; S.monete -= p.monete; S.collezione[k].livello = p.livello;
  conta(S, ora, { livelli: 1 });
  return p.livello;
}
/** I livelli delle carte di un mazzo e delle torri, per la partita: { carta: livello, torri: livello }. */
export const livelliDi = (S, m) => ({ ...Object.fromEntries(m.map((k) => [k, (S.collezione[k] || { livello: 1 }).livello])), torri: livelloTorri(S) });
/** La forza con cui si cerca l'avversario: il livello medio di carte del mazzo e torri, con un decimale. */
export function forza(S, m) {
  const L = Object.values(livelliDi(S, m));
  return Math.round(L.reduce((a, b) => a + b, 0) / L.length * 10) / 10;
}

// ---------- i premi del cammino ----------
/** Un premio del cammino: 'preso', 'pronto' (le coppe più alte mai fatte ci arrivano) o 'lontano'. */
export const statoPremio = (S, p) => (S.premi.includes(p.coppe) ? 'preso' : S.record >= p.coppe ? 'pronto' : 'lontano');
/** Quanti premi del cammino aspettano di essere presi (il numero sul tondo delle modalità). */
export const premiPronti = (S) => H.cammino.premi.filter((p) => statoPremio(S, p) === 'pronto').length;
/** Prende il premio del cammino di queste coppe: monete e diamanti nei saldi, la busta aperta subito, la carta aperta.
    Torna cosa ha dato (busta: il suo contenuto; carta: quella aperta, o null), o null se non si può prendere. */
export function prendiPremio(S, coppe, caso = Math.random) {
  const p = H.cammino.premi.find((x) => x.coppe === coppe);
  if (!p || statoPremio(S, p) !== 'pronto') return null;
  S.premi.push(coppe);
  // la carta del premio si apre prima della busta, così la busta la può già trovare
  const aperta = p.carta && S.chiuse.includes(p.carta) ? p.carta : null;
  if (aperta) S.chiuse = S.chiuse.filter((k) => k !== aperta);
  const busta = p.busta ? contenuto(p.busta, S.arenaMax, caso, aperte(S)) : null;
  const monete = p.monete || 0, diamanti = p.diamanti || 0;
  S.monete += monete; S.diamanti += diamanti;
  if (busta) incassa(S, busta);
  return { coppe, monete, diamanti, busta, carta: aperta };
}
/** La carta è ancora chiusa? */
export const chiusa = (S, k) => S.chiuse.includes(k);
/** Una carta da trovare (HOME_NUOVA.daTrovare) ancora mai trovata: nessuna copia e mai salita di livello. Esce dalle
    casse e dalle buste come le altre, ma nel mazzo entra solo dopo. */
export function daTrovare(S, k) {
  const c = S.collezione && S.collezione[k];
  return H.daTrovare.includes(k) && !(c && (c.copie > 0 || c.livello > 1));
}
/** La carta non si può mettere nel mazzo: chiusa dal cammino o ancora da trovare. */
export const bloccata = (S, k) => chiusa(S, k) || daTrovare(S, k);
/** A quante coppe si apre una carta chiusa (il suo premio del cammino). */
export const coppeDi = (k) => (H.cammino.premi.find((p) => p.carta === k) || {}).coppe;

// ---------- mazzi ----------
/** Il mazzo in uso. */
export const mazzo = (S) => S.mazzi[S.attivo];
/** Mette una carta al posto di un'altra nel mazzo in uso. Se c'è già, le due si scambiano di posto. */
export function cambia(S, posto, k) {
  const m = mazzo(S);
  if (!CARTE.includes(k) || chiusa(S, k) || posto < 0 || posto >= m.length) return false;
  const gia = m.indexOf(k);
  if (gia >= 0) [m[gia], m[posto]] = [m[posto], m[gia]];
  else m[posto] = k;
  return true;
}
/** Il posto del mazzo che conviene liberare per far entrare k (la guida del passo 3.6): prima le carte dello stesso
    ruolo (le azioni con le azioni), tra queste quella col fiato più vicino; a pari merito la prima da sinistra.
    Torna anche il perché: «ruolo» se ha lo stesso ruolo, altrimenti «fiato». */
export function daTogliere(m, k) {
  const r = ruoloDi(k), f = fiatoDi(k);
  const voto = (j) => [ruoloDi(j) === r ? 0 : 1, Math.abs(fiatoDi(j) - f)];
  let meglio = 0;
  m.forEach((j, i) => {
    const a = voto(j), b = voto(m[meglio]);
    if (a[0] < b[0] || (a[0] === b[0] && a[1] < b[1])) meglio = i;
  });
  return { posto: meglio, perche: ruoloDi(m[meglio]) === r ? 'ruolo' : 'fiato' };
}
/** Il fiato medio di un mazzo, con un decimale. */
export const fiatoMedio = (m) => Math.round(m.reduce((s, k) => s + fiatoDi(k), 0) / m.length * 10) / 10;
/** Le carte fuori dal mazzo in uso, che si possono scambiare. */
export const fuori = (S) => CARTE.filter((k) => !mazzo(S).includes(k));
