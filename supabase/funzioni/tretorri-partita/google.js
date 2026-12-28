/* Il controllo degli acquisti di Google Play (PR 3c, Alex 18/12), per la funzione del server tretorri-partita.
   Il telefono manda la ricevuta { prodotto, token } (il purchaseToken che Google dà dopo il pagamento); qui si chiede
   a Google (Play Developer API, purchases.products.get) se quell'acquisto esiste ed è pagato, e solo allora la
   funzione consegna la cassa. Si entra con l'account di servizio titan-deck-acquisti, autorizzato solo sull'app
   Fantatitano: la sua chiave JSON sta solo nei segreti di Supabase (GOOGLE_PLAY_CHIAVE), mai nel repository.
   Il numero dell'acquisto è l'orderId di Google; se manca (succede con alcuni acquisti di prova) l'impronta del token. */
import { HOME_NUOVA as H } from '../../../src/config.js';

const G = H.negozio.google;

// base64url di byte o di un testo
function b64url(dati) {
  const byte = typeof dati === 'string' ? new TextEncoder().encode(dati) : new Uint8Array(dati);
  let s = '';
  for (const b of byte) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// la chiave privata dell'account di servizio (PEM PKCS#8) pronta per firmare
async function chiavePrivata(pem) {
  const corpo = pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const byte = Uint8Array.from(atob(corpo), (c) => c.charCodeAt(0));
  return crypto.subtle.importKey('pkcs8', byte, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
}

/* Il permesso di leggere gli acquisti: un JWT firmato con la chiave dell'account di servizio, scambiato con Google
   per un accesso che dura un'ora. Lo si tiene finché manca più di un minuto alla scadenza. */
let accesso = null;
export async function accessoGoogle(chiave, fetchFn, ora = Date.now()) {
  if (accesso && accesso.email === chiave.client_email && accesso.scade - 60000 > ora) return accesso.token;
  const adesso = Math.floor(ora / 1000), uri = chiave.token_uri || G.tokenUri;
  const testa = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const dati = b64url(JSON.stringify({ iss: chiave.client_email, scope: G.scope, aud: uri, iat: adesso, exp: adesso + 3600 }));
  const firma = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', await chiavePrivata(chiave.private_key), new TextEncoder().encode(`${testa}.${dati}`));
  const r = await fetchFn(uri, {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=${encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer')}&assertion=${testa}.${dati}.${b64url(firma)}`,
  });
  if (!r.ok) throw new Error(`google token: ${r.status}`);
  const j = await r.json();
  accesso = { email: chiave.client_email, token: j.access_token, scade: ora + (j.expires_in || 3600) * 1000 };
  return accesso.token;
}

// l'impronta SHA-256 del token, quando Google non dà il numero dell'ordine
async function impronta(testo) {
  return b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(testo))).slice(0, 43);
}

/** Controlla con Google un acquisto: { transazione, prodotto, prova, prezzo, valuta, paese } se è pagato, se no null.
 *  prova: un acquisto dei tester delle licenze, che non paga. Google non dice il prezzo: si prende dal listino del
 *  paese (HOME_NUOVA.negozio.incassi); un codice promozionale vale zero. */
export async function verificaGoogle(ricevuta, env, fetchFn) {
  if (!ricevuta || typeof ricevuta.prodotto !== 'string' || typeof ricevuta.token !== 'string') return null;
  if (!/^[a-z0-9._]{1,100}$/.test(ricevuta.prodotto) || ricevuta.token.length < 10 || ricevuta.token.length > 2000) return null;
  let chiave;
  try { chiave = JSON.parse(env.GOOGLE_PLAY_CHIAVE || ''); } catch { return null; }
  if (!chiave || !chiave.client_email || !chiave.private_key) return null;
  const token = await accessoGoogle(chiave, fetchFn);
  const url = `${G.api}/applications/${encodeURIComponent(G.pacchetto)}/purchases/products/${encodeURIComponent(ricevuta.prodotto)}/tokens/${encodeURIComponent(ricevuta.token)}`;
  const r = await fetchFn(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!r.ok) return null;
  const a = await r.json();
  // 0 = pagato (1 annullato, 2 in attesa di pagamento: per ora niente cassa, la si consegna quando arriva)
  if (!a || a.purchaseState !== 0) return null;
  // se Google dice il prodotto, deve essere quello della ricevuta
  if (a.productId && a.productId !== ricevuta.prodotto) return null;
  const transazione = typeof a.orderId === 'string' && a.orderId ? a.orderId : `token:${await impronta(ricevuta.token)}`;
  // purchaseType: 0 prova dei tester, 1 codice promozionale, assente un acquisto normale
  const paese = typeof a.regionCode === 'string' ? a.regionCode.slice(0, 3) : null;
  const listino = (H.negozio.incassi.listino || {})[paese];
  const cassa = Object.keys(H.casse).find((k) => H.casse[k].prodotto === ricevuta.prodotto);
  const prezzo = a.purchaseType === 1 ? 0 : listino && Number.isInteger(listino[cassa]) ? listino[cassa] : null;
  return { transazione, prodotto: ricevuta.prodotto, prova: a.purchaseType === 0, prezzo, valuta: listino ? listino.valuta : null, paese };
}

/* Consuma un acquisto consegnato (Alex, 18/12: dopo la prima cassa non se ne poteva comprare un'altra). Lo fa il
   server con la Play Developer API (purchases.products.consume), non il telefono: nell'app la Digital Goods API
   rispondeva «clientAppError» e l'acquisto restava di chi l'aveva fatto, così Google non lo lasciava ricomprare.
   Consumato, lo stesso prodotto si può comprare ancora. Torna true se Google l'ha consumato (o lo era già). */
export async function consumaGoogle(ricevuta, env, fetchFn) {
  if (!ricevuta || typeof ricevuta.prodotto !== 'string' || typeof ricevuta.token !== 'string') return false;
  if (!/^[a-z0-9._]{1,100}$/.test(ricevuta.prodotto) || ricevuta.token.length < 10 || ricevuta.token.length > 2000) return false;
  let chiave;
  try { chiave = JSON.parse(env.GOOGLE_PLAY_CHIAVE || ''); } catch { return false; }
  if (!chiave || !chiave.client_email || !chiave.private_key) return false;
  const token = await accessoGoogle(chiave, fetchFn);
  const base = `${G.api}/applications/${encodeURIComponent(G.pacchetto)}/purchases/products/${encodeURIComponent(ricevuta.prodotto)}/tokens/${encodeURIComponent(ricevuta.token)}`;
  const r = await fetchFn(`${base}:consume`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
  if (r.ok) return true;
  // Google dice di no (per esempio è già consumato): si guarda com'è l'acquisto adesso
  const g = await fetchFn(base, { headers: { Authorization: `Bearer ${token}` } });
  if (!g.ok) return false;
  const a = await g.json();
  return !!a && a.consumptionState === 1;
}

/** Gli acquisti annullati negli ultimi 30 giorni, cioè rimborsati, contestati o cancellati (Alex, 28/12), dall'elenco di
 *  Google (purchases.voidedpurchases.list): i numeri con cui verificaGoogle li ha salvati, cioè l'orderId o l'impronta
 *  del token. null senza la chiave o se Google non risponde: al prossimo giro si richiede tutto. */
export async function rimborsatiGoogle(env, fetchFn) {
  let chiave;
  try { chiave = JSON.parse(env.GOOGLE_PLAY_CHIAVE || ''); } catch { return null; }
  if (!chiave || !chiave.client_email || !chiave.private_key) return null;
  const token = await accessoGoogle(chiave, fetchFn), fuori = [];
  let pagina = '';
  for (let i = 0; i < H.negozio.rimborsi.pagine; i++) {
    const url = `${G.api}/applications/${encodeURIComponent(G.pacchetto)}/purchases/voidedpurchases?maxResults=1000${pagina ? `&token=${encodeURIComponent(pagina)}` : ''}`;
    const r = await fetchFn(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!r.ok) return null;
    const j = await r.json();
    for (const v of (Array.isArray(j.voidedPurchases) ? j.voidedPurchases : [])) {
      if (typeof v.orderId === 'string' && v.orderId) fuori.push(v.orderId.slice(0, 200));
      if (typeof v.purchaseToken === 'string' && v.purchaseToken) fuori.push(`token:${await impronta(v.purchaseToken)}`);
    }
    pagina = j.tokenPagination && j.tokenPagination.nextPageToken;
    if (!pagina) break;
  }
  return fuori;
}
