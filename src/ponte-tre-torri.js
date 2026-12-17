/* Il passaggio tra la home di Tre Torri (/nuova/, src/casa/nuova) e la partita (/tre-torri/, tre-torri/).
   Accordo scritto in docs/ponte-partita.md, sezione «Tre Torri: home e partita». Le due pagine sono separate: la home
   lascia la richiesta nella memoria della scheda e apre la partita; la partita, finita, lascia l'esito e torna alla
   home, che lo legge una volta sola. Qui ci sono solo le chiavi e i controlli di forma, usati da tutte e due le parti
   e dalle prove: niente regole del gioco, niente pagina. */

export const VERSIONE = 1;
/* da dove si entra nel gioco: chi apre la partita senza una richiesta viene portato qui. È scritto a partire dalla
   pagina della partita (…/tre-torri/), così vale sia alla radice del sito sia dentro Fantatitano (/gioco/). */
export const INGRESSO = '../nuova/';
// la parola da mettere nell'indirizzo della partita per avere il menu del prototipo (solo per le prove)
export const PROVA = 'prova';
/* il segno che la home lascia nella scheda quando ha visto che chi gioca è il proprietario: dentro Fantatitano la
   partita si apre solo con questo (se no si torna alla home, che controlla l'accesso) */
export const CHIAVE_RISERVATO = 'tretorri.riservato';
// la parola nell'indirizzo della partita che fa rivedere l'ultima partita giocata
export const RIVEDI = 'rivedi';
/* il link della sfida a un amico (passo 4.1): …/nuova/?sfida=<codice della stanza>&da=<nome di chi sfida>. Chi lo
   apre gioca in diretta contro chi l'ha mandato, nella stanza con quel codice */
export const SFIDA = 'sfida';
export const DA = 'da';
// la rivincita di una sfida tra amici: la stanza dopo (codice-2, codice-3…), uguale per tutti e due senza parlarsi
export function rivincita(codice) {
  const m = /^(.*)-(\d+)$/.exec(codice), base = m ? m[1] : codice, n = m ? Number(m[2]) + 1 : 2;
  const c = `${base}-${n}`;
  return CODICE_STANZA.test(c) ? c : null;
}
// l'ultima partita giocata, lasciata dalla partita nella memoria del telefono (localStorage) per rivederla
export const CHIAVE_REPLAY = 'tretorri.replay';
// le chiavi nella memoria della scheda (sessionStorage): si cancellano chiudendo la scheda
export const CHIAVE_RICHIESTA = 'tretorri.richiesta';
export const CHIAVE_ESITO = 'tretorri.esito';
/* la foto dell'arena a fine partita (un JPEG piccolo), lasciata dalla partita insieme all'esito: la home la mette
   sfocata dietro il risultato */
export const CHIAVE_FOTO = 'tretorri.foto';
// il segno che la partita lascia tornando alla home dal replay: la home non rimostra la schermata d'ingresso
export const CHIAVE_RITORNO = 'tretorri.ritorno';
/* il contatore dei fotogrammi al secondo in partita (passo 2.8, per misurare sul telefono vero): «?fps» nell'indirizzo
   di una pagina del gioco lo accende e il telefono se lo ricorda, «?fps=0» lo spegne */
export const FPS = 'fps';
export const CHIAVE_FPS = 'tretorri.fps';
/** Legge «?fps» da cerca (location.search), lo ricorda in memoria (localStorage) e torna se il contatore è acceso. */
export function contaFps(cerca, memoria) {
  const p = new URLSearchParams(cerca), chiesto = p.has(FPS) && p.get(FPS) !== '0';
  try {
    if (p.has(FPS)) { if (chiesto) memoria.setItem(CHIAVE_FPS, '1'); else memoria.removeItem(CHIAVE_FPS); }
    return memoria.getItem(CHIAVE_FPS) === '1';
  } catch { return chiesto; }
}
// primo: il bot gentile delle prime partite di chi comincia (HOME_NUOVA.primo)
export const LIVELLI_BOT = ['primo', 'facile', 'medio', 'difficile'];
export const ESITI = ['vittoria', 'sconfitta', 'pareggio'];

const intero = (n) => Number.isInteger(n);
// i livelli delle carte di un mazzo: { carta: livello } con livelli interi da 1 a 99 (il tetto vero lo mette la partita)
const livelliBuoni = (L) => !!L && typeof L === 'object' && !Array.isArray(L) && Object.entries(L).every(([k, n]) => testo(k) && intero(n) && n >= 1 && n <= 99);
// il codice di una stanza sul server delle partite, come lo accetta server/src/index.js
export const CODICE_STANZA = /^[a-z0-9-]{1,40}$/;
const testo = (t) => typeof t === 'string' && t.length > 0;

/**
 * Controlla una richiesta della home. Torna l'elenco degli errori (vuoto se va bene).
 * carte: le chiavi delle carte che il mazzo può contenere (CARTE della partita, senza quelle solo del bot).
 * Forma: { versione, seed, mazzo: [8 chiavi diverse], livelloBot, avversario: { nome }, giocatore: { nome, livello, coppe }, ritorno,
 *   tutorial?: true alla prima partita, per i fumetti che spiegano come si gioca,
   diretta?: { stanza, server?, amico? } per la partita in diretta contro una persona: il codice della stanza sul
   server delle partite, solo per le prove un altro indirizzo del server (ws:// o wss://), e amico: true per la sfida
   a un amico col link (si aspetta lui, mai il bot, e la partita è amichevole), ospite: true per chi ha aperto il link
   (entra solo se l'amico lo sta aspettando, se no «Sfida scaduta»), partita: il numero della partita dato dal server
   delle coppe (classifica generale), che la stanza usa per mandare lì il risultato },
 *   ufficiale?: il numero della partita col bot dato dal server delle coppe: a fine partita la home gli manda le
   giocate e il server la rigioca.
 *   livelli?: i livelli delle carte del mazzo, { carta: livello } (PR 2b): con questi anche il bot ha i suoi; senza,
   tutte le carte dei due al primo livello.
 */
// il numero di una partita del server delle coppe
export const NUMERO_PARTITA = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export function erroriRichiesta(r, carte) {
  const e = [];
  if (!r || typeof r !== 'object') return ['la richiesta non è un oggetto'];
  if (r.versione !== VERSIONE) e.push('versione');
  if (!intero(r.seed) || r.seed <= 0) e.push('seed: un intero positivo');
  if (!Array.isArray(r.mazzo) || r.mazzo.length !== 8 || new Set(r.mazzo).size !== 8) e.push('mazzo: 8 carte diverse');
  else if (carte && r.mazzo.some((c) => !carte.includes(c))) e.push('mazzo: una carta che non esiste');
  if (!LIVELLI_BOT.includes(r.livelloBot)) e.push('livelloBot: primo, facile, medio o difficile');
  if (!r.avversario || !testo(r.avversario.nome)) e.push('avversario.nome');
  if (!r.giocatore || !testo(r.giocatore.nome) || !intero(r.giocatore.livello) || !intero(r.giocatore.coppe)) e.push('giocatore: nome, livello, coppe');
  if (!testo(r.ritorno)) e.push('ritorno: l\'indirizzo della home');
  if (r.tutorial !== undefined && typeof r.tutorial !== 'boolean') e.push('tutorial: true o false');
  if (r.diretta !== undefined && (!r.diretta || typeof r.diretta !== 'object' || !CODICE_STANZA.test(r.diretta.stanza)
    || (r.diretta.server !== undefined && !/^wss?:\/\/[\w.:-]+$/.test(r.diretta.server))
    || (r.diretta.amico !== undefined && typeof r.diretta.amico !== 'boolean')
    || (r.diretta.ospite !== undefined && typeof r.diretta.ospite !== 'boolean')
    || (r.diretta.partita !== undefined && !NUMERO_PARTITA.test(r.diretta.partita)))) e.push('diretta: { stanza, server?, amico?, ospite?, partita? }');
  if (r.ufficiale !== undefined && !NUMERO_PARTITA.test(r.ufficiale)) e.push('ufficiale: il numero della partita');
  if (r.livelli !== undefined && !livelliBuoni(r.livelli)) e.push('livelli: { carta: livello }');
  return e;
}

/**
 * Controlla un esito della partita. Torna l'elenco degli errori (vuoto se va bene).
 * Forma: { versione, seed (quello della richiesta), esito, motivo, corone: [mie, sue], durata (secondi), cardUsate: { chiave: volte },
 *   avversario?: il nome vero dell'avversario in diretta, come l'ha dato il server }
 */
export function erroriEsito(x) {
  const e = [];
  if (!x || typeof x !== 'object') return ['l\'esito non è un oggetto'];
  if (x.versione !== VERSIONE) e.push('versione');
  if (!intero(x.seed)) e.push('seed');
  if (!ESITI.includes(x.esito)) e.push('esito: vittoria, sconfitta o pareggio');
  if (!Array.isArray(x.corone) || x.corone.length !== 2 || x.corone.some((n) => !intero(n) || n < 0 || n > 3)) e.push('corone: [mie, sue] da 0 a 3');
  if (!intero(x.durata) || x.durata < 0) e.push('durata: secondi interi');
  if (!x.cardUsate || typeof x.cardUsate !== 'object' || Object.values(x.cardUsate).some((n) => !intero(n) || n < 0)) e.push('cardUsate: { carta: volte }');
  return e;
}

/**
 * Controlla la partita salvata per rivederla. Torna l'elenco degli errori (vuoto se va bene).
 * carte: tutte le chiavi delle carte della partita, comprese quelle solo del bot; senza, i mazzi non si controllano.
 * Forma: { seme, mazzi: [[8 chiavi], [8 chiavi]], giocate: [{ passo, ... }], livello, nomeBot, resa?: passo,
 *   lato?: 1 per una partita in diretta giocata dal lato 1 (si rivede col campo girato), resaLato?: chi si è arreso,
 *   livelli?: [{ carta: livello }, { ... }] i livelli delle carte dei due, se non erano tutte al primo }
 */
export function erroriReplay(r, carte = null) {
  if (!r || typeof r !== 'object') return ['manca'];
  const e = [];
  if (!intero(r.seme) || r.seme <= 0) e.push('seme');
  if (!Array.isArray(r.mazzi) || r.mazzi.length !== 2 || !r.mazzi.every((m) => Array.isArray(m) && m.length === 8 && m.every((k) => testo(k) && (!carte || carte.includes(k))))) e.push('mazzi');
  if (!Array.isArray(r.giocate) || !r.giocate.every((g) => g && intero(g.passo))) e.push('giocate');
  if (!LIVELLI_BOT.includes(r.livello)) e.push('livello');
  if (!testo(r.nomeBot)) e.push('nomeBot');
  if (r.resa !== undefined && r.resa !== null && !intero(r.resa)) e.push('resa');
  if (r.lato !== undefined && r.lato !== 0 && r.lato !== 1) e.push('lato');
  if (r.resaLato !== undefined && r.resaLato !== 0 && r.resaLato !== 1) e.push('resaLato');
  if (r.livelli !== undefined && r.livelli !== null && !(Array.isArray(r.livelli) && r.livelli.length === 2 && r.livelli.every(livelliBuoni))) e.push('livelli');
  return e;
}
// La partita salvata, se c'è ed è fatta bene; se no niente.
export function leggiReplay(carte = null) {
  let r = null;
  try { r = JSON.parse(localStorage.getItem(CHIAVE_REPLAY)); } catch { r = null; }
  return r && !erroriReplay(r, carte).length ? r : null;
}

/* Il nome inventato del bot, dal seed della partita: sempre lo stesso per lo stesso seed, così home e partita mostrano
   lo stesso nome. Pezzi di ambientazione, mai nomi o cognomi di persone vere né del campionato. */
const NOMI_A = ['Ultras', 'Titano', 'Penna', 'Rocca', 'Borgo', 'Guaita', 'Lupo', 'Falco', 'Cresta', 'Varco'];
const NOMI_B = ['Kid', 'Rossa', 'Boy', 'Matto', 'Veloce', 'Bomber', 'Fantasma', 'Re'];
export function nomeBot(seed) {
  // un piccolo rimescolamento dei bit del seed (come mulberry32), tre numeri in fila
  let t = seed >>> 0;
  const prossimo = () => { t = (t + 0x6D2B79F5) >>> 0; let x = Math.imul(t ^ (t >>> 15), t | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  const a = NOMI_A[Math.floor(prossimo() * NOMI_A.length)], b = NOMI_B[Math.floor(prossimo() * NOMI_B.length)];
  const n = Math.floor(prossimo() * 99) + 1;
  return n % 3 === 0 ? `${a}${b}` : `${a}_${b}${n}`;
}

// lettura e scrittura nella memoria della scheda, che può mancare (navigazione privata): senza, si gioca lo stesso
export function scrivi(chiave, valore) { try { sessionStorage.setItem(chiave, JSON.stringify(valore)); return true; } catch { return false; } }
export function leggi(chiave) { try { return JSON.parse(sessionStorage.getItem(chiave)); } catch { return null; } }
export function togli(chiave) { try { sessionStorage.removeItem(chiave); } catch { /* niente da togliere */ } }
// La foto va bene solo se è un'immagine JPEG scritta per intero nell'indirizzo, e non troppo grande.
export const fotoValida = (f) => typeof f === 'string' && f.length < 400000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(f);

/* Le misure della beta (fase 5): i momenti da segnare si mettono in coda nella memoria del telefono, da qui e dalla
   partita; la home li manda al database quando chi gioca è un tester (tretorri_segna(), che dice lui se valgono).
   Una coda corta: oltre CODA_MAX si buttano i più vecchi. Senza memoria non si segna niente. */
export const CHIAVE_CODA = 'tretorri.coda';
export const CODA_MAX = 100;
export function evento(nome, dati = {}) {
  try {
    const coda = JSON.parse(localStorage.getItem(CHIAVE_CODA) || '[]');
    coda.push({ e: nome, d: dati });
    localStorage.setItem(CHIAVE_CODA, JSON.stringify(coda.slice(-CODA_MAX)));
  } catch { /* senza memoria niente misure */ }
}
// gli errori della pagina, al massimo pochi per pagina, col messaggio corto (sono messaggi del codice, non di chi gioca)
export function segnaErrori(dove, massimo = 5) {
  let fatti = 0;
  const segna = (m) => { if (fatti++ < massimo) evento('errore', { dove, msg: String(m || '').slice(0, 100) }); };
  window.addEventListener('error', (e) => segna(e.message));
  window.addEventListener('unhandledrejection', (e) => segna(e.reason && e.reason.message ? e.reason.message : e.reason));
}
/* I link di fantatitano.site dentro l'app per iPhone (Alex, 17/12). Un link toccato fuori dall'app (una sfida su
   WhatsApp, un invito) riapre l'app e arriva come «appUrlOpen» di Capacitor: l'app lo segue solo nelle sue pagine,
   e chi era nel gioco restava dov'era. Qui lo seguono anche le pagine del gioco. puo(): se adesso si può lasciare la
   pagina (in partita no); se no il link aspetta nella scheda e lo segue la home appena ci si torna. */
export const CHIAVE_LINK_APP = 'tretorri.linkApp';
const linkDelSito = (url) => { try { const u = new URL(url); return u.host === location.host ? u.href : null; } catch { return null; } };
export function ascoltaLinkApp(puo = () => true) {
  const App = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
  if (!App || typeof App.addListener !== 'function') return false;
  const segui = (dati) => {
    const url = linkDelSito(dati && dati.url);
    if (!url || url === location.href) return;
    if (puo()) location.href = url; else scrivi(CHIAVE_LINK_APP, url);
  };
  try { Promise.resolve(App.addListener('appUrlOpen', segui)).catch(() => {}); } catch { return false; }
  return true;
}
/** Il link arrivato durante la partita, da seguire adesso (una volta sola), o null. */
export function linkInAttesa() {
  const url = leggi(CHIAVE_LINK_APP);
  togli(CHIAVE_LINK_APP);
  return typeof url === 'string' ? linkDelSito(url) : null;
}

/** La piattaforma, senza niente di personale: l'app iPhone (il guscio dell'App Store), Safari su iPhone, Android. */
export function piattaforma() {
  const ua = navigator.userAgent || '';
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (ios && ((window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) || !/Safari\//.test(ua))) return 'app_ios';
  if (ios) return 'web_ios';
  if (/Android/.test(ua)) return 'android';
  return 'altro';
}

