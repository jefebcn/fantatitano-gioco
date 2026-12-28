/* La funzione del server «tretorri-partita» (Supabase Edge Functions, Deno), per la classifica generale.
   Si chiama dalla home con l'accesso di chi gioca (account.js):
     { azione: 'inizia', mazzo }                → { id, seme, livello, coppe, livelli } (livelli: delle carte del mazzo)
     { azione: 'chiudi', id, giocate, resa }    → { valida, esito, coppe, totale, record, arenaMax }
     { azione: 'stato' }                        → { progresso }
     { azione: 'avvia' | 'subito' | 'apri', busta } , { azione: 'premio', coppe }, { azione: 'sali', carta },
     { azione: 'mercato', cosa: 'gratis' | carta },
     { azione: 'mazzo', mazzi, attivo }        → { progresso, ... } (il progresso intero, per la copia del telefono)
   In diretta la home apre la partita con { azione: 'inizia', tipo: 'diretta', mazzo } → { id } e passa l'id alla
   stanza; a fine partita il server della diretta (server/src/index.js) manda { azione: 'diretta', risultati: [{ id,
   esito }] } con la chiave segreta nell'intestazione x-segreto: la chiave vera sta solo nei segreti di Cloudflare, nel
   database c'è la sua impronta (tretorri_srv_chiave_ok). Mai nel repository. Prima del via, con la stessa chiave, la
   stanza chiede { azione: 'livelli', ids: [id, id] } → { livelli: [{ carta: livello } o null, ...] }.
   Il negozio (PR 3a): { azione: 'negozio' } → { casse: { nome: { prodotto, probabilita } }, vendibili, oggi, rimborsi } (rimborsi:
   le casse di questo giocatore rimborsate da poco); dopo la risposta parte, ogni tanto, il giro dei rimborsi;
   { azione: 'compra', piattaforma, ricevuta } → { cassa, progresso, finisci } dopo il controllo con lo store
   (gia: true se quell'acquisto era già stato consegnato; consumato: true se il server l'ha già consumato con lo
   store, così si può ricomprare); finisci: il telefono può chiudere la transazione con lo
   store. Senza store controllabile ('piattaforma') o con una ricevuta che lo store non conferma ('ricevuta') niente.
   Chi chiama lo dice il database (tretorri_chi_sono(), col token di chi gioca: solo proprietario e tester); il resto
   lo scrive con la chiave del server (tretorri_srv_stato e tretorri_srv_scrivi, solo service_role). Le regole sono in
   regole.js. Si pubblica impacchettata: node scripts/funzione.mjs (docs/RICETTE.md). */
import { inizia, chiudi, chiudiDiretta, azione, livelliGiocati, negozio, consegna, rimborsa, cassaDi, statoDa, datiDa } from './regole.js';
import { verificaGoogle, consumaGoogle, rimborsatiGoogle } from './google.js';
import { verificaApple, rimborsatiApple } from './apple.js';
import { HOME_NUOVA as H } from '../../../src/config.js';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const risposta = (dati, stato = 200) => new Response(JSON.stringify(dati), { status: stato, headers: { ...CORS, 'Content-Type': 'application/json' } });

/* La chiave del server: quella nuova (sb_secret_…, solo nell'intestazione apikey) o quella vecchia (un JWT, anche
   come Authorization). La chiave pubblica serve per chiedere al database chi è chi chiama. */
export function chiaviDa(env) {
  let segreta = env.SUPABASE_SERVICE_ROLE_KEY || '';
  try { const s = JSON.parse(env.SUPABASE_SECRET_KEYS || '{}'); segreta = s.default || Object.values(s)[0] || segreta; } catch { /* resta quella vecchia */ }
  let pubblica = env.SUPABASE_ANON_KEY || '';
  try { const p = JSON.parse(env.SUPABASE_PUBLISHABLE_KEYS || '{}'); pubblica = p.default || Object.values(p)[0] || pubblica; } catch { /* resta quella vecchia */ }
  return { url: env.SUPABASE_URL, segreta, pubblica };
}

async function rpc(K, fetchFn, nome, corpo, token = null) {
  const chiave = token ? K.pubblica : K.segreta;
  const h = { apikey: chiave, 'Content-Type': 'application/json' };
  if (token) h.Authorization = `Bearer ${token}`;
  else if (!chiave.startsWith('sb_')) h.Authorization = `Bearer ${chiave}`;
  const r = await fetchFn(`${K.url}/rest/v1/rpc/${nome}`, { method: 'POST', headers: h, body: JSON.stringify(corpo || {}) });
  if (!r.ok) throw new Error(`${nome}: ${r.status}`);
  return r.json();
}

// il caso del server per le buste: un numero tra 0 e 1, dal generatore sicuro
function caso() {
  const n = new Uint32Array(1);
  crypto.getRandomValues(n);
  return n[0] / 2 ** 32;
}

// un seme da 1 a 2^31-2, come quelli della home
function semeNuovo() {
  const n = new Uint32Array(1);
  crypto.getRandomValues(n);
  return 1 + (n[0] % 0x7ffffffe);
}

// scrive un piano col secondo tentativo se un altro telefono ha scritto nel frattempo; torna quello che è stato scritto
async function scrivi(K, fetchFn, chi, fai) {
  for (let giro = 0; giro < 2; giro++) {
    const st = await rpc(K, fetchFn, 'tretorri_srv_stato', { p_user: chi });
    const piano = fai(st);
    if (piano.errore || piano.leggi) return piano;
    const fatto = await rpc(K, fetchFn, 'tretorri_srv_scrivi', { p_user: chi, p_versione: st.versione, p_valori: piano.valori, p_chiudi: piano.chiudi, p_apri: piano.apri, p_dati: piano.dati });
    if (fatto) return { ...piano, fatto };
  }
  return { errore: 'occupato' };
}

// i risultati delle partite in diretta, dal server della diretta: ogni giocatore la sua riga
async function risultatiDiretta(K, fetchFn, risultati) {
  let fatti = 0;
  for (const r of (Array.isArray(risultati) ? risultati : []).slice(0, 2)) {
    const p = typeof r.id === 'string' && /^[0-9a-f-]{36}$/.test(r.id) ? await rpc(K, fetchFn, 'tretorri_srv_partita', { p_id: r.id }) : null;
    if (!p || p.tipo !== 'diretta' || p.stato !== 'aperta') continue;
    const esito = await scrivi(K, fetchFn, p.user, (st) => chiudiDiretta(st, r.id, r.esito, { corone: r.corone, arreso: r.arreso === true }));
    if (!esito.errore) fatti++;
  }
  return risposta({ fatti });
}

/* I livelli delle carte di chi gioca in diretta, chiesti dalla stanza prima del via (PR 2b): per ogni numero di
   partita aperta in diretta i livelli salvati a inizia, o null (allora la stanza lo fa giocare al primo livello). */
async function livelliDiretta(K, fetchFn, ids) {
  const livelli = [];
  for (const id of (Array.isArray(ids) ? ids : []).slice(0, 2)) {
    const p = typeof id === 'string' && /^[0-9a-f-]{36}$/.test(id) ? await rpc(K, fetchFn, 'tretorri_srv_partita', { p_id: id }) : null;
    livelli.push(p && p.tipo === 'diretta' && p.stato === 'aperta' ? livelliGiocati(p) : null);
  }
  return risposta({ livelli });
}

/* Gli store che sanno dire se un acquisto è vero e pagato: per piattaforma una funzione (ricevuta, env, fetchFn) che
   torna { transazione, prodotto } o null. Google dalla 3c (google.js, la chiave solo nei segreti di Supabase:
   GOOGLE_PLAY_CHIAVE); Apple dalla versione 1.3 dell'app iOS (apple.js, segreti APPLE_IAP_ISSUER_ID,
   APPLE_IAP_KEY_ID e APPLE_IAP_CHIAVE). Le prove ne passano uno finto. */
export const VERIFICATORI = { google: verificaGoogle, apple: verificaApple };
/* Gli store dove il server consuma l'acquisto appena consegnato, così lo stesso prodotto si può ricomprare: per
   piattaforma una funzione (ricevuta, env, fetchFn) che torna true se è consumato. Dove manca, lo chiude il telefono. */
export const CONSUMATORI = { google: consumaGoogle };

/* Consegna una cassa pagata: lo store la conferma, poi progresso e acquisto si scrivono insieme. Lo stesso acquisto
   mandato due volte (rete caduta, due telefoni) si consegna una volta sola; ogni acquisto nuovo si consegna sempre,
   anche la stessa cassa più volte di fila. Consegnato (anche prima), lo si consuma con lo store: consumato: true dice
   al telefono che non deve chiuderlo lui. */
async function compra(K, fetchFn, chi, d, env, verificatori, consumatori) {
  const r = await consegnaCassa(K, fetchFn, chi, d, env, verificatori);
  if (!r.risposta && !(r.errore === 'altro')) return r;
  const consuma = consumatori[d.piattaforma];
  let consumato = false;
  if (typeof consuma === 'function') { try { consumato = (await consuma(d.ricevuta, env, fetchFn)) === true; } catch { consumato = false; } }
  return r.risposta ? { risposta: { ...r.risposta, consumato } } : { ...r, consumato };
}
async function consegnaCassa(K, fetchFn, chi, d, env, verificatori) {
  const verifica = verificatori[d.piattaforma];
  if (typeof verifica !== 'function') return { errore: 'piattaforma' };
  let a = null;
  try { a = await verifica(d.ricevuta, env, fetchFn); } catch { a = null; }
  if (!a || typeof a.transazione !== 'string' || !a.transazione || !cassaDi(a.prodotto)) return { errore: 'ricevuta' };
  // con l'acquisto si scrive anche la parte per i giocatori valida oggi (HOME_NUOVA.negozio.incassi.quota)
  const acquisto = {
    piattaforma: d.piattaforma, transazione: a.transazione.slice(0, 200), prodotto: a.prodotto, prova: a.prova === true,
    prezzo: Number.isInteger(a.prezzo) ? a.prezzo : null, valuta: a.valuta || null, paese: a.paese || null,
    quota: H.negozio.incassi.quota,
  };
  const neg = await rpc(K, fetchFn, 'tretorri_srv_negozio', { p_user: chi });
  for (let giro = 0; giro < 3; giro++) {
    const st = await rpc(K, fetchFn, 'tretorri_srv_stato', { p_user: chi });
    const p = consegna(st, acquisto, neg, caso);
    if (p.errore) return p;
    // due richieste insieme con la stessa transazione: una delle due trova il numero già preso e riprova
    let fatto = null;
    try { fatto = await rpc(K, fetchFn, 'tretorri_srv_compra', { p_user: chi, p_versione: st.versione, p_dati: p.dati, p_acquisto: p.acquisto }); } catch { fatto = null; }
    if (fatto && fatto.gia) {
      // già consegnato: a questo giocatore si ridice cosa c'era; un acquisto di un altro account non si consegna
      return fatto.mio ? { risposta: { cassa: fatto.contenuto, progresso: datiDa(statoDa(st)), gia: true, finisci: true } } : { errore: 'altro', finisci: true };
    }
    if (fatto) return { risposta: { ...p.risposta, finisci: true } };
  }
  return { errore: 'occupato' };
}

/* Gli store a cui si chiede quali acquisti sono stati rimborsati (Alex, 28/12): per piattaforma una funzione
   (transazioni, env, fetchFn) che torna i numeri di quelli rimborsati, o null se non si è potuto chiedere. Google dà
   l'elenco di tutta l'app; ad Apple si chiede una transazione per volta. */
export const RIMBORSI = { google: (_, env, fetchFn) => rimborsatiGoogle(env, fetchFn), apple: rimborsatiApple };

/* Il giro dei rimborsi: al massimo uno ogni HOME_NUOVA.negozio.rimborsi.ore, il turno lo dà il database. Di ogni
   acquisto rimborsato si toglie dal progresso quello che la cassa aveva dato e l'acquisto diventa «rimborsato», insieme:
   così esce anche dagli incassi e dalla parte dei giocatori. Non ferma mai chi sta giocando: gli errori restano scritti
   nell'esito del giro (tretorri_controlli). */
export async function giroRimborsi(K, fetchFn, env, store = RIMBORSI) {
  const R = H.negozio.rimborsi;
  const turno = await rpc(K, fetchFn, 'tretorri_srv_rimborsi_turno', { p_ore: R.ore, p_dal: R.dal, p_giorni: R.giorni, p_massimo: R.massimo });
  if (!turno) return null;
  const esito = {};
  for (const [piattaforma, chiedi] of Object.entries(store)) {
    try {
      const numeri = await chiedi(turno[piattaforma] || [], env, fetchFn);
      if (!numeri) { esito[piattaforma] = 'niente risposta'; continue; }
      const righe = numeri.length ? await rpc(K, fetchFn, 'tretorri_srv_rimborsi_di', { p_piattaforma: piattaforma, p_transazioni: [...new Set(numeri)], p_dal: R.dal }) : [];
      let tolti = 0;
      for (const a of righe || []) if (await togliAcquisto(K, fetchFn, a)) tolti++;
      esito[piattaforma] = { rimborsati: (righe || []).length, tolti };
    } catch (e) { esito[piattaforma] = `errore: ${String(e && e.message || e).slice(0, 80)}`; }
  }
  await rpc(K, fetchFn, 'tretorri_srv_rimborsi_esito', { p_esito: esito });
  return esito;
}
// un acquisto rimborsato: progresso e acquisto si scrivono insieme; se intanto il telefono ha scritto, si riprova
async function togliAcquisto(K, fetchFn, a) {
  for (let giro = 0; giro < 3; giro++) {
    // il profilo non c'è più: resta solo da segnare l'acquisto
    const st = a.user ? await rpc(K, fetchFn, 'tretorri_srv_stato', { p_user: a.user }) : null;
    const fatto = await rpc(K, fetchFn, 'tretorri_srv_rimborsa', { p_id: a.id, p_versione: st ? st.versione : null, p_dati: st ? rimborsa(st, a.contenuto) : null });
    if (fatto) return !fatto.gia;
  }
  return false;
}
// su Supabase il giro va avanti dopo la risposta; altrove (le prove) lo si aspetta
const dopo = (lavoro) => (typeof EdgeRuntime !== 'undefined' && EdgeRuntime.waitUntil ? void EdgeRuntime.waitUntil(lavoro) : lavoro);

export async function gestisci(req, env, fetchFn = fetch, verificatori = VERIFICATORI, consumatori = CONSUMATORI, rimborsi = RIMBORSI) {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return risposta({ errore: 'metodo' }, 405);
  const segreto = req.headers.get('x-segreto');
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const testo = await req.text();
  if (testo.length > 65536) return risposta({ errore: 'grande' }, 413);
  let d;
  try { d = JSON.parse(testo); } catch { return risposta({ errore: 'json' }, 400); }
  if (!d || typeof d !== 'object') return risposta({ errore: 'json' }, 400);
  const K = chiaviDa(env);
  try {
    // il server della diretta, con la sua chiave: i risultati a fine partita, i livelli prima del via
    if (d.azione === 'diretta' || d.azione === 'livelli') {
      const giusta = typeof segreto === 'string' && segreto.length >= 32 && segreto.length <= 200
        && await rpc(K, fetchFn, 'tretorri_srv_chiave_ok', { p_nome: 'diretta', p_valore: segreto });
      if (giusta !== true) return risposta({ errore: 'segreto' }, 403);
      return d.azione === 'diretta' ? await risultatiDiretta(K, fetchFn, d.risultati) : await livelliDiretta(K, fetchFn, d.ids);
    }
    if (!token) return risposta({ errore: 'accesso' }, 401);
    const chi = await rpc(K, fetchFn, 'tretorri_chi_sono', {}, token);
    if (!chi) return risposta({ errore: 'accesso' }, 403);
    if (d.azione === 'negozio') {
      const st = await rpc(K, fetchFn, 'tretorri_srv_stato', { p_user: chi });
      const r = negozio(st, await rpc(K, fetchFn, 'tretorri_srv_negozio', { p_user: chi }));
      await dopo(giroRimborsi(K, fetchFn, env, rimborsi).catch(() => null));
      return risposta(r);
    }
    if (d.azione === 'compra') {
      const c = await compra(K, fetchFn, chi, d, env, verificatori, consumatori);
      return c.errore ? risposta({ errore: c.errore, ...(c.finisci ? { finisci: true } : {}), ...(c.consumato ? { consumato: true } : {}) }, c.errore === 'occupato' ? 409 : 400) : risposta(c.risposta);
    }
    // il mercato vende le stesse carte delle casse: quali sono lo dice il database
    const neg = d.azione === 'mercato' ? await rpc(K, fetchFn, 'tretorri_srv_negozio', { p_user: chi }) : null;
    const fatto = await scrivi(K, fetchFn, chi, (st) => {
      if (d.azione === 'inizia') return inizia(st, d.mazzo, semeNuovo(), d.tipo || 'bot');
      if (d.azione === 'chiudi') return chiudi(st, String(d.id || ''), d.giocate, d.resa);
      const arg = d.azione === 'premio' ? d.coppe : d.azione === 'sali' ? d.carta : d.azione === 'mazzo' ? { mazzi: d.mazzi, attivo: d.attivo }
        : d.azione === 'missione' ? { periodo: d.periodo, quale: d.quale } : d.azione === 'mercato' ? d.cosa : d.busta;
      return azione(st, String(d.azione || ''), arg, Date.now(), caso, neg);
    });
    if (fatto.errore) return risposta({ errore: fatto.errore }, fatto.errore === 'occupato' ? 409 : 400);
    return risposta(d.azione === 'inizia' ? { id: fatto.fatto.id, ...fatto.risposta } : fatto.risposta);
  } catch (e) {
    return risposta({ errore: 'server', dettaglio: String(e && e.message || e).slice(0, 80) }, 500);
  }
}

// su Supabase (Deno): le chiavi arrivano dall'ambiente della funzione
if (typeof Deno !== 'undefined') Deno.serve((req) => gestisci(req, Deno.env.toObject()));
