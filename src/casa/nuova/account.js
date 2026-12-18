/* La copia del progresso di Tre Torri sull'account Fantatitano (tabella e funzioni in supabase/003-tretorri-progressi.sql).
   Alex, 13/12: si entra direttamente da Fantatitano (fantatitano.site/gioco), già dentro con l'account dell'app,
   e tutto si salva su quell'account. Stessa origine dell'app, quindi stessa sessione nel browser: qui non si chiede
   mai di accedere, si ritrova l'accesso che c'è già.
   È uno script a parte (public/nuova/account.js), che la home scarica solo se nel browser c'è un accesso: così chi
   gioca fuori da Fantatitano non scarica il codice di Supabase. La home lo trova in window.__account.
   La sicurezza sta nelle funzioni del database, che leggono e scrivono solo la riga di chi ha fatto l'accesso. */
import { createClient } from '@supabase/supabase-js';

// le voci di HOME_NUOVA.account (src/config.js): le passa la home, così qui non si scarica tutta la configurazione
let A = null, sb = null, chi = null, base = null;

// una promessa che si arrende dopo «attesa» millesimi: senza rete si gioca lo stesso
const entro = (p) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('tempo')), A.attesa))]);
const riga = (data) => (Array.isArray(data) ? data[0] : data) || null;

/** Ritrova l'accesso dell'app. Torna { id, nome } di chi è dentro, o null (nessun accesso, o niente rete). */
async function avvia(voci) {
  A = voci;
  try {
    sb = createClient(A.indirizzo, A.chiave, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: A.sessione } });
    const { data } = await entro(sb.auth.getSession());
    const u = data && data.session && data.session.user;
    if (!u) return null;
    chi = u.id;
    let nome = (u.user_metadata && (u.user_metadata.display_name || u.user_metadata.full_name)) || '';
    // il nome mostrato nell'app, se c'è; serve solo a mostrarlo
    try { const r = await entro(sb.from('profiles').select('display_name').eq('id', u.id).maybeSingle()); if (r.data && r.data.display_name) nome = r.data.display_name; } catch { /* resta quello dell'accesso */ }
    return { id: chi, nome };
  } catch { sb = null; chi = null; return null; }
}

/** La copia sull'account: i dati salvati, o null se non ce n'è ancora una. Se non si riesce a leggerla, errore. */
async function carica() {
  const { data, error } = await entro(sb.rpc('tretorri_carica'));
  if (error) throw error;
  const r = riga(data);
  base = r ? r.aggiornato_at : null;
  return r && r.dati;
}

/**
 * Salva sull'account. { ok: true } se è andata; { ok: false, conflitto: true } se un altro dispositivo ha salvato dopo
 * l'ultima copia letta qui (il database non sovrascrive: la home rilegge e sceglie); { ok: false } senza rete.
 */
async function salva(dati) {
  if (!sb || !chi) return { ok: false };
  try {
    const { data, error } = await entro(sb.rpc('tretorri_salva', { p_dati: dati, p_base: base }));
    if (error) throw error;
    const r = riga(data);
    if (r && r.ok) { base = r.aggiornato_at; return { ok: true }; }
    return { ok: false, conflitto: !!(r && r.aggiornato_at) };
  } catch { return { ok: false }; }
}

/** Il fantasy di chi è dentro (supabase/004-tretorri-fantasy.sql): le sue leghe, la prossima scadenza e se la
    formazione è fatta. Solo lettura. Torna [] se non c'è niente o non si riesce a leggerlo. */
async function fantasy() {
  if (!sb || !chi) return [];
  try {
    const { data, error } = await entro(sb.rpc('tretorri_mio_fantasy'));
    return error || !Array.isArray(data) ? [] : data;
  } catch { return []; }
}

/** La classifica delle leghe di chi è dentro (supabase/005-tretorri-classifica.sql): solo lettura. Torna le righe,
    o null se non si riesce a leggerle (senza rete), così la home lo distingue da «nessuna lega». */
async function classifica() {
  if (!sb || !chi) return null;
  try {
    const { data, error } = await entro(sb.rpc('tretorri_classifica_lega'));
    return error || !Array.isArray(data) ? null : data;
  } catch { return null; }
}

/** È il proprietario dell'app? (public.is_owner() del database dell'app: guarda solo chi ha fatto l'accesso). */
/* La classifica generale (Alex 17/12): le partite che contano le apre e le chiude la funzione del server
   (supabase/funzioni/tretorri-partita), che rigioca quelle col bot e scrive le coppe. Torna la risposta, { errore }
   se il server ha detto di no, o null se non si è riusciti a chiedere (rete). */
async function partita(corpo, funzione) {
  if (!sb || !chi) return null;
  try {
    const { data, error } = await entro(sb.functions.invoke(funzione, { body: corpo }));
    if (!error) return data || null;
    // con l'errore passano anche finisci e consumato (l'acquisto di un altro account: si chiude lo stesso)
    try { const j = await error.context.json(); return j && j.errore ? { errore: String(j.errore), ...(j.finisci ? { finisci: true } : {}), ...(j.consumato ? { consumato: true } : {}) } : null; } catch { return null; }
  } catch { return null; }
}

/** La classifica generale: i primi «quanti» per coppe e la propria riga, o null se non si riesce a leggerla. */
async function classificaGenerale(quanti) {
  if (!sb || !chi) return null;
  try {
    const { data, error } = await entro(sb.rpc('tretorri_classifica_generale', { p_quanti: quanti }));
    return error ? null : data || [];
  } catch { return null; }
}

async function proprietario() {
  if (!sb || !chi) return false;
  try {
    const { data, error } = await entro(sb.rpc('is_owner'));
    return !error && data === true;
  } catch { return false; }
}

/** Può giocare? (tretorri_ammesso(), supabase/006-tretorri-beta.sql: il proprietario, o un tester con la beta aperta). */
async function ammesso() {
  if (!sb || !chi) return false;
  try {
    const { data, error } = await entro(sb.rpc('tretorri_ammesso'));
    return !error && data === true;
  } catch { return false; }
}

/** Segna un momento della beta: true se il database l'ha preso, false se non vale (non è un tester, evento fuori
    lista), null senza rete (allora resta in coda). */
async function segna(evento, dati, piattaforma) {
  if (!sb || !chi) return null;
  try {
    const { data, error } = await entro(sb.rpc('tretorri_segna', { p_evento: evento, p_dati: dati, p_piattaforma: piattaforma }));
    return error ? null : data === true;
  } catch { return null; }
}

/** Il tasto «Segnala»: una riga di testo e i dati tecnici. true se è arrivata. */
async function segnala(testo, tecnici) {
  if (!sb || !chi) return false;
  try {
    const { data, error } = await entro(sb.rpc('tretorri_segnala', { p_testo: testo, p_tecnici: tecnici }));
    return !error && data === true;
  } catch { return false; }
}

/** Il riassunto della beta, solo per il proprietario (per gli altri null). */
async function misure() {
  if (!sb || !chi) return null;
  try {
    const { data, error } = await entro(sb.rpc('tretorri_misure'));
    return error ? null : data;
  } catch { return null; }
}

/* Gli inviti alla beta (supabase/011-tretorri-inviti.sql, Alex 17/12). usaInvito: chi ha fatto l'accesso entra nella
   beta col codice del link; torna 'ok', 'gia', 'usato', 'scaduto', 'no', 'accesso', o null senza rete (il codice resta
   da provare). creaInvito e inviti: solo il proprietario (il codice nuovo, l'elenco), null se non va. */
async function usaInvito(codice) {
  if (!sb || !chi) return null;
  try {
    const { data, error } = await entro(sb.rpc('tretorri_usa_invito', { p_codice: codice }));
    return error || typeof data !== 'string' ? null : data;
  } catch { return null; }
}
async function creaInvito(nota) {
  if (!sb || !chi) return null;
  try {
    const { data, error } = await entro(sb.rpc('tretorri_crea_invito', { p_nota: nota || null }));
    return error || typeof data !== 'string' ? null : data;
  } catch { return null; }
}
async function inviti() {
  if (!sb || !chi) return null;
  try {
    const { data, error } = await entro(sb.rpc('tretorri_inviti'));
    return error || !Array.isArray(data) ? null : data;
  } catch { return null; }
}

/* Gli amici e le sfide dal gioco (supabase/012-tretorri-amici.sql, Alex 17/12). Una chiamata sola per tutte le
   funzioni del database: torna quello che il database risponde, o null se non va (rete, accesso). */
async function amici(nome, argomenti = {}) {
  if (!sb || !chi) return null;
  try {
    const { data, error } = await entro(sb.rpc(nome, argomenti));
    return error ? null : data;
  } catch { return null; }
}
const cercaAmici = (testo) => amici('tretorri_cerca_amici', { p_testo: testo });
const chiediAmico = (id) => amici('tretorri_chiedi_amico', { p_id: id });
const rispondiAmico = (id, si) => amici('tretorri_rispondi_amico', { p_id: id, p_si: !!si });
const togliAmico = (id) => amici('tretorri_togli_amico', { p_id: id });
const elencoAmici = () => amici('tretorri_amici');
const sfidePerMe = () => amici('tretorri_sfide_per_me');
const rispondiSfida = (id, si) => amici('tretorri_rispondi_sfida', { p_id: id, p_si: !!si });
/* La sfida a un amico nella stanza «codice»: la scrive il database, poi la funzione manda la notifica. La notifica si
   aspetta (al massimo «aspetta» millesimi): subito dopo la home cambia pagina e una richiesta lasciata a metà si
   perde (Alex, 18/12: la sfida non arrivava, la funzione non veniva mai chiamata). */
async function sfidaAmico(id, codice, funzione, aspetta = 0) {
  const n = await amici('tretorri_sfida_amico', { p_id: id, p_codice: codice });
  if (Number.isInteger(n) && funzione) await Promise.race([partita({ sfida: n }, funzione), new Promise((r) => setTimeout(r, aspetta))]);
  return Number.isInteger(n) ? n : null;
}

/* Le squadre (supabase/013-tretorri-squadre.sql, Alex 18/12): stesse chiamate degli amici, torna quello che risponde
   il database o null se non va. */
const miaSquadra = () => amici('tretorri_mia_squadra');
const cercaSquadre = (testo) => amici('tretorri_cerca_squadre', { p_testo: testo });
const vediSquadra = (id) => amici('tretorri_vedi_squadra', { p_id: id });
const creaSquadra = (q) => amici('tretorri_crea_squadra', { p_nome: q.nome, p_frase: q.frase, p_forma: q.forma, p_colore: q.colore, p_tipo: q.tipo, p_coppe_min: q.coppe });
const entraSquadra = (id) => amici('tretorri_entra_squadra', { p_id: id });
const annullaRichiesta = (id) => amici('tretorri_annulla_richiesta', { p_id: id });
const rispondiRichiesta = (chi, si) => amici('tretorri_rispondi_richiesta', { p_chi: chi, p_si: !!si });
const ruoloSquadra = (chi, azione) => amici('tretorri_ruolo_squadra', { p_chi: chi, p_azione: azione });
const modificaSquadra = (q) => amici('tretorri_modifica_squadra', { p_frase: q.frase, p_forma: q.forma, p_colore: q.colore, p_tipo: q.tipo, p_coppe_min: q.coppe });
const esciSquadra = () => amici('tretorri_esci_squadra');

window.__account = { avvia, carica, salva, fantasy, classifica, proprietario, ammesso, segna, segnala, misure, partita, classificaGenerale, usaInvito, creaInvito, inviti,
  cercaAmici, chiediAmico, rispondiAmico, togliAmico, elencoAmici, sfidaAmico, sfidePerMe, rispondiSfida,
  miaSquadra, cercaSquadre, vediSquadra, creaSquadra, entraSquadra, annullaRichiesta, rispondiRichiesta, ruoloSquadra, modificaSquadra, esciSquadra };
