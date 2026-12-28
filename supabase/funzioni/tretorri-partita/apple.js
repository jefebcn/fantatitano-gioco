/* Il controllo degli acquisti dell'App Store (Alex 18/12, versione 1.3 dell'app iOS), per la funzione del server
   tretorri-partita. Il telefono compra con StoreKit 2 e manda la ricevuta { prodotto, transazione }, dove transazione
   è l'ID della transazione di Apple. Qui si chiede ad Apple (App Store Server API, Get Transaction Info) com'è quella
   transazione: solo se è dell'app Fantatitano, di quel prodotto consumabile e non rimborsata, la funzione consegna la
   cassa. Prima si chiede alla produzione; se Apple non la conosce, alla sandbox (tester e revisione di Apple).
   Si entra con la chiave «Acquisti in-app» di App Store Connect: Issuer ID, Key ID e il file .p8 stanno solo nei
   segreti di Supabase (APPLE_IAP_ISSUER_ID, APPLE_IAP_KEY_ID, APPLE_IAP_CHIAVE), mai nel repository.
   La risposta di Apple arriva firmata (JWS); la si legge senza rifare il controllo della firma perché arriva
   direttamente da Apple, in https e col nostro permesso. Il telefono chiude la transazione (finish) dopo la consegna:
   per i consumabili è così che la stessa cassa si ricompra. */
import { HOME_NUOVA as H } from '../../../src/config.js';

const A = H.negozio.apple;

// base64url di byte o di un testo, e ritorno
function b64url(dati) {
  const byte = typeof dati === 'string' ? new TextEncoder().encode(dati) : new Uint8Array(dati);
  let s = '';
  for (const b of byte) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function daB64url(s) {
  const t = s.replace(/-/g, '+').replace(/_/g, '/');
  return new TextDecoder().decode(Uint8Array.from(atob(t + '='.repeat((4 - (t.length % 4)) % 4)), (c) => c.charCodeAt(0)));
}

// la chiave .p8 (PEM PKCS#8, curva P-256) pronta per firmare
async function chiavePrivata(pem) {
  const corpo = pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const byte = Uint8Array.from(atob(corpo), (c) => c.charCodeAt(0));
  return crypto.subtle.importKey('pkcs8', byte, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
}

/* Il permesso per l'App Store Server API: un JWT ES256 firmato con la chiave, con Issuer ID, Key ID e bundle. Si tiene
   finché manca più di un minuto alla scadenza. La firma di WebCrypto (r||s) è già quella che vuole il JWT. */
let permesso = null;
export async function permessoApple(env, ora = Date.now()) {
  const iss = env.APPLE_IAP_ISSUER_ID, kid = env.APPLE_IAP_KEY_ID, pem = env.APPLE_IAP_CHIAVE;
  if (!iss || !kid || !pem) return null;
  if (permesso && permesso.kid === kid && permesso.scade - 60000 > ora) return permesso.token;
  const adesso = Math.floor(ora / 1000);
  const testa = b64url(JSON.stringify({ alg: 'ES256', kid, typ: 'JWT' }));
  const dati = b64url(JSON.stringify({ iss, iat: adesso, exp: adesso + A.durata, aud: A.aud, bid: A.bundle }));
  const firma = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, await chiavePrivata(pem), new TextEncoder().encode(`${testa}.${dati}`));
  permesso = { kid, token: `${testa}.${dati}.${b64url(firma)}`, scade: ora + A.durata * 1000 };
  return permesso.token;
}

/* La transazione come la dà Apple (Get Transaction Info), prima dalla produzione e, se lì non c'è, dalla sandbox. null
   se Apple non la conosce, non risponde o risponde con un'altra transazione. */
async function transazioneApple(id, token, fetchFn) {
  for (const base of [A.api, A.sandbox]) {
    const r = await fetchFn(`${base}/inApps/v1/transactions/${id}`, { headers: { Authorization: `Bearer ${token}` } });
    // Apple non conosce la transazione in produzione: si prova la sandbox
    if (r.status === 404) continue;
    if (!r.ok) return null;
    const j = await r.json();
    let t;
    try { t = JSON.parse(daB64url(String(j.signedTransactionInfo || '').split('.')[1] || '')); } catch { return null; }
    return t && String(t.transactionId) === id && t.bundleId === A.bundle ? t : null;
  }
  return null;
}

/** Controlla con Apple un acquisto: { transazione, prodotto, prova, prezzo, valuta, paese } se è vero, pagato e non
 *  rimborsato, se no null. prova: comprato nella sandbox, cioè TestFlight, tester o revisione. prezzo: quello pagato,
 *  in centesimi; Apple lo dà in millesimi della valuta. paese: il negozio, in tre lettere come lo scrive Apple. */
export async function verificaApple(ricevuta, env, fetchFn) {
  if (!ricevuta || typeof ricevuta.prodotto !== 'string' || typeof ricevuta.transazione !== 'string') return null;
  if (!/^[a-z0-9._]{1,100}$/.test(ricevuta.prodotto) || !/^\d{1,30}$/.test(ricevuta.transazione)) return null;
  const token = await permessoApple(env);
  if (!token) return null;
  const t = await transazioneApple(ricevuta.transazione, token, fetchFn);
  if (!t || t.productId !== ricevuta.prodotto) return null;
  // solo consumabili, e non rimborsati o revocati
  if (t.type !== 'Consumable' || t.revocationDate) return null;
  const prezzo = Number.isInteger(t.price) && t.price >= 0 ? Math.round(t.price / 10) : null;
  return {
    transazione: String(t.transactionId), prodotto: t.productId, prova: t.environment !== 'Production', prezzo,
    valuta: typeof t.currency === 'string' ? t.currency.slice(0, 3) : null,
    paese: typeof t.storefront === 'string' ? t.storefront.slice(0, 3) : null,
  };
}

/** Di queste transazioni già consegnate, quelle che Apple ha poi rimborsato o revocato (Alex, 28/12): Apple mette la data
 *  del rimborso (revocationDate) sulla transazione. null senza i segreti; una transazione a cui Apple non risponde non
 *  conta come rimborsata, si richiede a un altro giro. null anche se Apple non ha risposto a nessuna: vuol dire che c'è
 *  qualcosa che non va, per esempio la chiave. */
export async function rimborsatiApple(transazioni, env, fetchFn) {
  const token = await permessoApple(env);
  if (!token) return null;
  const fuori = [];
  let risposte = 0;
  for (const id of transazioni) {
    if (!/^\d{1,30}$/.test(String(id))) continue;
    const t = await transazioneApple(String(id), token, fetchFn).catch(() => null);
    if (t) risposte++;
    if (t && t.revocationDate) fuori.push(String(id));
  }
  return transazioni.length && !risposte ? null : fuori;
}
