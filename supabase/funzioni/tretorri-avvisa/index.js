/* La funzione del server «tretorri-avvisa» (Supabase Edge Functions, Deno): la notifica della sfida a un amico (Alex,
   17/12, supabase/012-tretorri-amici.sql). La home, dopo aver creato la sfida (tretorri_sfida_amico), la chiama con
   l'accesso di chi sfida: { sfida: id } → { mandate }. Il database dice chi chiama (tretorri_chi_sono, col token) e,
   una volta sola per sfida e solo se la sfida è sua, i telefoni dell'amico iscritti alle notifiche
   (tretorri_srv_avvisa_sfida, con la chiave del server). La notifica apre il link della sfida, lo stesso che si
   manderebbe a mano: fantatitano.site/gioco/?sfida=<codice>&da=<nome>.
   I telefoni sono quelli dell'app Fantatitano (push_subscriptions): le iscrizioni web si mandano con web-push e le
   chiavi VAPID, gli iPhone dell'app ("apns:<codice>") passando da Apple con la chiave .p8. Le chiavi sono gli stessi
   segreti del progetto che usa la funzione «promemoria» dell'app (VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT,
   APNS_KEY, APNS_KEY_ID, APNS_TEAM_ID, APNS_TOPIC, APNS_SANDBOX): mai nel repository. Senza le chiavi di Apple gli
   iPhone si saltano; la sfida arriva lo stesso nel gioco.
   Si pubblica come tretorri-partita (docs/RICETTE.md): verify_jwt false, un file che importa questo da GitHub. */
import { HOME_NUOVA as H } from '../../../src/config.js';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const risposta = (dati, stato = 200) => new Response(JSON.stringify(dati), { status: stato, headers: { ...CORS, 'Content-Type': 'application/json' } });

// la chiave del server e quella pubblica, nuove (sb_…) o vecchie (JWT), come in tretorri-partita
function chiaviDa(env) {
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

// il testo e il link della notifica: il nome arriva dal database, nel link va codificato
export function avvisoDi(riga, id) {
  const nome = String(riga.nome || '').slice(0, 40);
  const url = `${H.inviti.indirizzo}?sfida=${encodeURIComponent(riga.codice)}&da=${encodeURIComponent(nome)}`;
  return { titolo: H.amici.avviso.titolo, corpo: H.amici.avviso.corpo.replace('{nome}', nome || '?'), tag: `sfida-${id}`, url };
}

// ---------- iPhone dell'app: Apple (APNs), come nella funzione promemoria dell'app ----------
let jwtApns = null;
const b64u = (b) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function gettoneApns(a) {
  const ora = Math.floor(Date.now() / 1000);
  if (jwtApns && ora - jwtApns.creato < 3000) return jwtApns.token;
  const testa = b64u(new TextEncoder().encode(JSON.stringify({ alg: 'ES256', kid: a.keyId })));
  const corpo = b64u(new TextEncoder().encode(JSON.stringify({ iss: a.teamId, iat: ora })));
  const der = Uint8Array.from(atob(a.chiave.replace(/-----[A-Z ]+-----/g, '').replace(/\s+/g, '')), (c) => c.charCodeAt(0));
  const k = await crypto.subtle.importKey('pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const firma = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, new TextEncoder().encode(`${testa}.${corpo}`)));
  jwtApns = { token: `${testa}.${corpo}.${b64u(firma)}`, creato: ora };
  return jwtApns.token;
}
async function spedisciApns(a, dispositivo, n, fetchFn) {
  const r = await fetchFn(`https://${a.host}/3/device/${dispositivo}`, {
    method: 'POST',
    headers: { authorization: `bearer ${await gettoneApns(a)}`, 'apns-topic': a.topic, 'apns-push-type': 'alert', 'apns-priority': '10', 'apns-collapse-id': n.tag },
    body: JSON.stringify({ aps: { alert: { title: n.titolo, body: n.corpo }, sound: 'default' }, url: n.url }),
  });
  return r.ok;
}

export async function gestisci(req, env, fetchFn = fetch, webpush = null) {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return risposta({ errore: 'solo POST' }, 405);
  const K = chiaviDa(env);
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  let corpo = null;
  try { corpo = await req.json(); } catch { /* resta null */ }
  const id = corpo && Number.isInteger(corpo.sfida) && corpo.sfida > 0 ? corpo.sfida : null;
  if (!token || !id) return risposta({ errore: 'richiesta sbagliata' }, 400);
  const io = await rpc(K, fetchFn, 'tretorri_chi_sono', {}, token).catch(() => null);
  if (!io) return risposta({ errore: 'accesso' }, 401);
  const righe = await rpc(K, fetchFn, 'tretorri_srv_avvisa_sfida', { p_id: id, p_da: io });
  if (!Array.isArray(righe) || !righe.length) return risposta({ mandate: 0 });
  const avviso = avvisoDi(righe[0], id);
  const apns = env.APNS_KEY && env.APNS_KEY_ID && env.APNS_TEAM_ID ? {
    chiave: env.APNS_KEY.trim(), keyId: env.APNS_KEY_ID.trim(), teamId: env.APNS_TEAM_ID.trim(),
    topic: (env.APNS_TOPIC || '').trim() || 'site.fantatitano.app',
    host: (env.APNS_SANDBOX || '').trim() === '1' ? 'api.sandbox.push.apple.com' : 'api.push.apple.com',
  } : null;
  let mandate = 0;
  for (const r of righe) {
    try {
      if (r.endpoint.startsWith('apns:')) { if (apns && await spedisciApns(apns, r.endpoint.slice(5), avviso, fetchFn)) mandate++; continue; }
      if (!webpush) continue;
      await webpush.sendNotification({ endpoint: r.endpoint, keys: { p256dh: r.p256dh, auth: r.auth } }, JSON.stringify(avviso));
      mandate++;
    } catch { /* un telefono che non risponde non ferma gli altri */ }
  }
  return risposta({ mandate });
}

if (typeof Deno !== 'undefined') {
  // web-push solo sul server di Supabase: nelle prove in Node la funzione si chiama senza
  const { default: webpush } = await import('npm:web-push@3.6.7');
  const env = Deno.env.toObject();
  let wp = null;
  if (env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY) {
    const s = (env.VAPID_SUBJECT || '').trim();
    try { webpush.setVapidDetails(!s ? 'mailto:nessuno@example.invalid' : /^(mailto:|https?:\/\/)/.test(s) ? s : `mailto:${s}`, env.VAPID_PUBLIC_KEY.trim(), env.VAPID_PRIVATE_KEY.trim()); wp = webpush; } catch { /* senza chiavi buone solo gli iPhone */ }
  }
  Deno.serve((req) => gestisci(req, Deno.env.toObject(), fetch, wp));
}
