/* La funzione del server «tretorri-partita» (Supabase Edge Functions, Deno), per la classifica generale.
   Si chiama dalla home con l'accesso di chi gioca (account.js):
     { azione: 'inizia', mazzo }                → { id, seme, livello, coppe, livelli } (livelli: delle carte del mazzo)
     { azione: 'chiudi', id, giocate, resa }    → { valida, esito, coppe, totale, record, arenaMax }
     { azione: 'stato' }                        → { progresso }
     { azione: 'avvia' | 'subito' | 'apri', busta } , { azione: 'premio', coppe }, { azione: 'sali', carta },
     { azione: 'mazzo', mazzi, attivo }        → { progresso, ... } (il progresso intero, per la copia del telefono)
   In diretta la home apre la partita con { azione: 'inizia', tipo: 'diretta', mazzo } → { id } e passa l'id alla
   stanza; a fine partita il server della diretta (server/src/index.js) manda { azione: 'diretta', risultati: [{ id,
   esito }] } con la chiave segreta nell'intestazione x-segreto: la chiave vera sta solo nei segreti di Cloudflare, nel
   database c'è la sua impronta (tretorri_srv_chiave_ok). Mai nel repository. Prima del via, con la stessa chiave, la
   stanza chiede { azione: 'livelli', ids: [id, id] } → { livelli: [{ carta: livello } o null, ...] }.
   Chi chiama lo dice il database (tretorri_chi_sono(), col token di chi gioca: solo proprietario e tester); il resto
   lo scrive con la chiave del server (tretorri_srv_stato e tretorri_srv_scrivi, solo service_role). Le regole sono in
   regole.js. Si pubblica impacchettata: node scripts/funzione.mjs (docs/RICETTE.md). */
import { inizia, chiudi, chiudiDiretta, azione, livelliGiocati } from './regole.js';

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
    const esito = await scrivi(K, fetchFn, p.user, (st) => chiudiDiretta(st, r.id, r.esito));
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

export async function gestisci(req, env, fetchFn = fetch) {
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
    const fatto = await scrivi(K, fetchFn, chi, (st) => {
      if (d.azione === 'inizia') return inizia(st, d.mazzo, semeNuovo(), d.tipo || 'bot');
      if (d.azione === 'chiudi') return chiudi(st, String(d.id || ''), d.giocate, d.resa);
      const arg = d.azione === 'premio' ? d.coppe : d.azione === 'sali' ? d.carta : d.azione === 'mazzo' ? { mazzi: d.mazzi, attivo: d.attivo } : d.busta;
      return azione(st, String(d.azione || ''), arg, Date.now(), caso);
    });
    if (fatto.errore) return risposta({ errore: fatto.errore }, fatto.errore === 'occupato' ? 409 : 400);
    return risposta(d.azione === 'inizia' ? { id: fatto.fatto.id, ...fatto.risposta } : fatto.risposta);
  } catch (e) {
    return risposta({ errore: 'server', dettaglio: String(e && e.message || e).slice(0, 80) }, 500);
  }
}

// su Supabase (Deno): le chiavi arrivano dall'ambiente della funzione
if (typeof Deno !== 'undefined') Deno.serve((req) => gestisci(req, Deno.env.toObject()));
