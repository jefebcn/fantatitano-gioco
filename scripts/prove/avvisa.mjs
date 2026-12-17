/* Prova della funzione tretorri-avvisa (la notifica della sfida a un amico) in Node, con risposte finte del database,
   di web-push e di Apple: senza accesso no, una richiesta sbagliata no, il database riceve chi sfida col token, la
   notifica ha il testo e il link della sfida (il nome codificato). Uso: node scripts/prove/avvisa.mjs */
const { gestisci, avvisoDi } = await import('../../supabase/funzioni/tretorri-avvisa/index.js');
const env = { SUPABASE_URL: 'https://db', SUPABASE_SERVICE_ROLE_KEY: 'segreta', SUPABASE_ANON_KEY: 'pubblica' };
const visti = [];
const fetchFinto = async (url, o) => {
  visti.push([url, o.headers.Authorization || o.headers.authorization || '', o.body]);
  if (url.endsWith('/tretorri_chi_sono')) return { ok: true, json: async () => (o.headers.Authorization === 'Bearer buono' ? 'alex' : null) };
  if (url.endsWith('/tretorri_srv_avvisa_sfida')) return { ok: true, json: async () => [{ endpoint: 'https://push/x', p256dh: 'k', auth: 'a', nome: 'Alex & co', codice: 'a1b2' }, { endpoint: 'apns:dev', p256dh: 'apns', auth: 'apns', nome: 'Alex & co', codice: 'a1b2' }] };
  return { ok: true, json: async () => ({}) };
};
const web = []; const wp = { sendNotification: async (s, p) => web.push([s.endpoint, JSON.parse(p)]) };
const req = (auth, corpo) => new Request('https://f', { method: 'POST', headers: { authorization: auth, 'content-type': 'application/json' }, body: JSON.stringify(corpo) });
const r0 = await gestisci(req('Bearer cattivo', { sfida: 3 }), env, fetchFinto, wp);
const r1 = await gestisci(req('Bearer buono', { sfida: 3 }), env, fetchFinto, wp);
const r2 = await gestisci(req('Bearer buono', { sfida: 'x' }), env, fetchFinto, wp);
const j1 = await r1.json();
const chiamata = visti.find((v) => v[0].endsWith('/tretorri_srv_avvisa_sfida'));
const a = avvisoDi({ nome: 'Alex & co', codice: 'a1b2' }, 3);
const tutto = r0.status === 401 && r2.status === 400 && j1.mandate === 1 && web.length === 1 && web[0][1].url === a.url
  && a.url === 'https://fantatitano.site/gioco/?sfida=a1b2&da=Alex%20%26%20co' && a.corpo === 'Alex & co ti sfida! Tocca per giocare'
  && JSON.parse(chiamata[2]).p_da === 'alex' && chiamata[1] === 'Bearer segreta';
if (!tutto) { console.log('avvisa: PROBLEMA', JSON.stringify({ s0: r0.status, s2: r2.status, j1, web, a })); process.exit(1); }
console.log('avvisa: tutto a posto (accesso, richiesta, chi sfida, testo e link della notifica)');
