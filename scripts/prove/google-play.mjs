/* Prova degli acquisti con Google Play (PR 3c), senza rete: Google è finto, la chiave dell'account di servizio è una
   chiave RSA fatta qui al momento (mai quella vera).
   Controlla, sul server (supabase/funzioni/tretorri-partita/google.js):
   - il permesso chiesto a Google è un JWT firmato bene, con l'account, lo scope e il destinatario giusti, e si
     riusa finché non scade;
   - la domanda a Google è per l'app app.fantatitano.site, quel prodotto e quel token;
   - un acquisto pagato dà il numero dell'ordine (o l'impronta del token se manca); annullato, in attesa, di un altro
     prodotto, senza chiave o con una ricevuta storta non dà niente.
   Nel telefono (src/casa/nuova/negozio-google.js):
   - fuori dall'app Android (niente Digital Goods API) nessun ponte, quindi niente tasto «Compra»;
   - dentro: i prezzi di Google nella valuta di chi compra, l'acquisto con la Payment Request di Google Play, la
     finestra chiusa che non compra niente, il consumo dopo la consegna, gli acquisti in sospeso.
   Uso: node scripts/prove/google-play.mjs */
import { webcrypto } from 'node:crypto';
import { verificaGoogle, consumaGoogle, rimborsatiGoogle } from '../../supabase/funzioni/tretorri-partita/google.js';
import { ponteGoogle } from '../../src/casa/nuova/negozio-google.js';
import { HOME_NUOVA as H } from '../../src/config.js';

const guai = [], ok = (c, cosa) => { if (!c) guai.push(cosa); };
const G = H.negozio.google;

// una chiave dell'account di servizio finta, come il JSON che dà Google
const coppia = await webcrypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const pkcs8 = Buffer.from(await webcrypto.subtle.exportKey('pkcs8', coppia.privateKey)).toString('base64');
const pem = `-----BEGIN PRIVATE KEY-----\n${pkcs8.match(/.{1,64}/g).join('\n')}\n-----END PRIVATE KEY-----\n`;
const env = { GOOGLE_PLAY_CHIAVE: JSON.stringify({ type: 'service_account', client_email: 'prova@progetto.iam.gserviceaccount.com', private_key: pem, token_uri: G.tokenUri }) };

// Google finto: il permesso e gli acquisti, per token
const acquisti = {
  pagato: { purchaseState: 0, orderId: 'GPA.1234-5678', productId: 'tretorri.cassa.grande', regionCode: 'IT' },
  senzaOrdine: { purchaseState: 0 },
  annullato: { purchaseState: 1, orderId: 'GPA.0000' },
  attesa: { purchaseState: 2, orderId: 'GPA.0001' },
  altro: { purchaseState: 0, orderId: 'GPA.0002', productId: 'tretorri.cassa.piccola' },
  tester: { purchaseState: 0, orderId: 'GPA.0003', purchaseType: 0, regionCode: 'IT' },
  sammarinese: { purchaseState: 0, orderId: 'GPA.0004', regionCode: 'SM' },
  promo: { purchaseState: 0, orderId: 'GPA.0005', purchaseType: 1, regionCode: 'IT' },
  lontano: { purchaseState: 0, orderId: 'GPA.0006', regionCode: 'US' },
};
const chiamate = [];
const da64 = (s) => Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
async function fetchFinto(url, o = {}) {
  chiamate.push({ url, o });
  if (url === G.tokenUri) {
    const jwt = new URLSearchParams(o.body).get('assertion').split('.');
    const giusta = await webcrypto.subtle.verify('RSASSA-PKCS1-v1_5', coppia.publicKey, da64(jwt[2]), new TextEncoder().encode(`${jwt[0]}.${jwt[1]}`));
    const d = JSON.parse(da64(jwt[1]).toString());
    ok(giusta, 'la firma del JWT non torna');
    ok(d.iss === 'prova@progetto.iam.gserviceaccount.com' && d.scope === G.scope && d.aud === G.tokenUri && d.exp - d.iat === 3600, `il JWT: ${JSON.stringify(d)}`);
    return new Response(JSON.stringify({ access_token: 'accesso-finto', expires_in: 3600 }));
  }
  const m = url.match(/\/applications\/([^/]+)\/purchases\/products\/([^/]+)\/tokens\/([^/:]+)(:consume)?$/);
  if (!m || !url.startsWith(G.api)) return new Response('no', { status: 404 });
  ok(o.headers && o.headers.Authorization === 'Bearer accesso-finto', 'la domanda a Google senza il permesso');
  ok(decodeURIComponent(m[1]) === 'app.fantatitano.site', `l'app sbagliata: ${m[1]}`);
  const a = acquisti[decodeURIComponent(m[3]).replace(/^token-/, '')];
  // il consumo: solo con POST; un acquisto già consumato Google lo rifiuta, e allora si guarda com'è
  if (m[4]) {
    ok(o.method === 'POST', 'il consumo senza POST');
    if (!a || a.consumptionState === 1 || a.purchaseState !== 0) return new Response('{}', { status: 400 });
    a.consumptionState = 1;
    return new Response(null, { status: 204 });
  }
  return a ? new Response(JSON.stringify(a)) : new Response('{}', { status: 404 });
}

const ric = (t, prodotto = 'tretorri.cassa.grande') => ({ prodotto, token: `token-${t}` });
const v1 = await verificaGoogle(ric('pagato'), env, fetchFinto);
ok(v1 && v1.transazione === 'GPA.1234-5678' && v1.prodotto === 'tretorri.cassa.grande', `acquisto pagato: ${JSON.stringify(v1)}`);
// il prezzo dal listino del paese; i tester delle licenze sono prove; un codice promozionale vale zero
const L = H.negozio.incassi.listino;
ok(v1.prova === false && v1.prezzo === L.IT.grande && v1.valuta === 'EUR' && v1.paese === 'IT', `prezzo italiano: ${JSON.stringify(v1)}`);
const vt = await verificaGoogle(ric('tester'), env, fetchFinto);
ok(vt && vt.prova === true && vt.prezzo === L.IT.grande, `il tester: ${JSON.stringify(vt)}`);
const vs = await verificaGoogle(ric('sammarinese', 'tretorri.cassa.piccola'), env, fetchFinto);
ok(vs && vs.prova === false && vs.prezzo === L.SM.piccola && vs.paese === 'SM', `San Marino: ${JSON.stringify(vs)}`);
const vp = await verificaGoogle(ric('promo'), env, fetchFinto);
ok(vp && vp.prezzo === 0 && vp.prova === false, `codice promozionale: ${JSON.stringify(vp)}`);
const vl = await verificaGoogle(ric('lontano'), env, fetchFinto);
ok(vl && vl.prezzo === null && vl.valuta === null && vl.paese === 'US', `paese senza listino: ${JSON.stringify(vl)}`);
const v2 = await verificaGoogle(ric('senzaOrdine'), env, fetchFinto);
ok(v2 && /^token:[A-Za-z0-9_-]{43}$/.test(v2.transazione), `senza numero d'ordine: ${JSON.stringify(v2)}`);
ok(chiamate.filter((c) => c.url === G.tokenUri).length === 1, 'il permesso di Google chiesto a ogni acquisto invece di riusarlo');
ok((await verificaGoogle(ric('annullato'), env, fetchFinto)) === null, 'un acquisto annullato apre la cassa');
ok((await verificaGoogle(ric('attesa'), env, fetchFinto)) === null, 'un pagamento in attesa apre la cassa');
ok((await verificaGoogle(ric('altro'), env, fetchFinto)) === null, 'un acquisto di un altro prodotto apre la cassa grande');
ok((await verificaGoogle(ric('nessuno'), env, fetchFinto)) === null, 'un token che Google non conosce apre la cassa');
ok((await verificaGoogle(ric('pagato'), {}, fetchFinto)) === null, 'senza la chiave nei segreti si consegna');
ok((await verificaGoogle('buona:tx1:tretorri.cassa.grande', env, fetchFinto)) === null, 'una ricevuta di testo');
ok((await verificaGoogle({ prodotto: '../../altro', token: 'token-pagato' }, env, fetchFinto)) === null, 'un prodotto con caratteri strani');

// il consumo dal server (Alex 18/12: senza, la stessa cassa non si ricomprava)
ok((await consumaGoogle(ric('pagato'), env, fetchFinto)) === true && acquisti.pagato.consumptionState === 1, 'un acquisto pagato non consumato');
ok(chiamate.some((c) => c.url.endsWith(':consume') && c.url.includes('/products/tretorri.cassa.grande/tokens/token-pagato')), 'il consumo chiesto per il prodotto o il token sbagliato');
ok((await consumaGoogle(ric('pagato'), env, fetchFinto)) === true, 'un acquisto già consumato non risulta consumato');
ok((await consumaGoogle(ric('nessuno'), env, fetchFinto)) === false, 'un token che Google non conosce risulta consumato');
ok((await consumaGoogle(ric('pagato'), {}, fetchFinto)) === false && (await consumaGoogle({ prodotto: '../x', token: 'token-pagato' }, env, fetchFinto)) === false, 'consumo senza chiave o con un prodotto strano');

// i rimborsi (Alex, 28/12): tutte le pagine dell'elenco di Google, col numero d'ordine e con l'impronta del token
const fetchAnnullati = async (url, o = {}) => {
  if (url === G.tokenUri) return fetchFinto(url, o);
  ok(url.startsWith(`${G.api}/applications/app.fantatitano.site/purchases/voidedpurchases?`) && o.headers.Authorization === 'Bearer accesso-finto', `l'elenco dei rimborsi: ${url}`);
  return new Response(JSON.stringify(/[?&]token=due/.test(url) ? { voidedPurchases: [{ purchaseToken: 'token-senzaOrdine' }] }
    : { voidedPurchases: [{ orderId: 'GPA.1234-5678', purchaseToken: 'token-pagato' }], tokenPagination: { nextPageToken: 'due' } }));
};
const rg = await rimborsatiGoogle(env, fetchAnnullati);
ok(rg && rg.includes('GPA.1234-5678') && rg.includes(v2.transazione), `i rimborsi di Google: ${JSON.stringify(rg)}`);
ok(JSON.stringify(await rimborsatiGoogle(env, async () => new Response('{}'))) === '[]', 'nessun rimborso da Google');
ok((await rimborsatiGoogle({}, fetchAnnullati)) === null && (await rimborsatiGoogle(env, async () => new Response('', { status: 403 }))) === null, 'Google che non risponde passa per nessun rimborso');

// ---------- il ponte nel telefono ----------
ok((await ponteGoogle({})) === false, 'un ponte senza la Digital Goods API (browser, iPhone)');
ok((await ponteGoogle({ getDigitalGoodsService: async () => { throw new Error('no'); }, PaymentRequest: class {} })) === false, 'un ponte con Google Play che non risponde');
const consumati = [];
let chiude = false, metodoChiesto = null, chiestiPrezzi = 0, prezziRotti = 1;
const servizio = {
  // la prima volta Google non risponde (come nella build 3: «clientAppError»), poi sì
  getDetails: async (ids) => {
    chiestiPrezzi++;
    if (prezziRotti-- > 0) { const e = new Error('clientAppError'); e.name = 'OperationError'; throw e; }
    return ids.map((id, i) => ({ itemId: id, price: { currency: 'EUR', value: ['2.39', '5.99', '11.99'][i] } }));
  },
  consume: async (t) => { consumati.push(t); },
  listPurchases: async () => [{ itemId: 'tretorri.cassa.piccola', purchaseToken: 'tok-sospeso' }, { itemId: '', purchaseToken: 'x' }],
};
const win = {
  navigator: { language: 'it-IT' },
  getDigitalGoodsService: async (m) => { metodoChiesto = m; return servizio; },
  PaymentRequest: class {
    constructor(metodi) { this.metodi = metodi; }
    async show() {
      if (chiude) { const e = new Error('chiusa'); e.name = 'AbortError'; throw e; }
      return { details: { purchaseToken: `tok-${this.metodi[0].data.sku}` }, complete: async () => {} };
    }
  },
};
ok((await ponteGoogle(win)) === true && win.__negozio && metodoChiesto === 'https://play.google.com/billing', 'il ponte nell\'app Android');
const prezzi = await win.__negozio.prezzi(['tretorri.cassa.piccola', 'tretorri.cassa.media', 'tretorri.cassa.grande']);
ok(chiestiPrezzi === 2 && /2,39\s?€/.test(prezzi['tretorri.cassa.piccola']) && /11,99\s?€/.test(prezzi['tretorri.cassa.grande']), `i prezzi di Google, chiesti di nuovo: ${chiestiPrezzi} ${JSON.stringify(prezzi)}`);
// Google che non risponde mai: dopo i tentativi l'errore arriva alla home (che mostra i prezzi di riserva)
prezziRotti = 99;
let errorePrezzi = null;
try { await win.__negozio.prezzi(['tretorri.cassa.piccola']); } catch (e) { errorePrezzi = e; }
ok(errorePrezzi && errorePrezzi.message === 'clientAppError' && chiestiPrezzi === 2 + H.negozio.prezzi.tentativi, `i tentativi dei prezzi: ${chiestiPrezzi}`);
const a = await win.__negozio.compra('tretorri.cassa.media');
ok(a && a.piattaforma === 'google' && a.ricevuta.prodotto === 'tretorri.cassa.media' && a.ricevuta.token === 'tok-tretorri.cassa.media', `l'acquisto: ${JSON.stringify(a)}`);
chiude = true;
ok((await win.__negozio.compra('tretorri.cassa.media')) === null, 'la finestra di Google chiusa compra lo stesso');
await win.__negozio.finisci(a.ricevuta);
ok(consumati.length === 1 && consumati[0] === 'tok-tretorri.cassa.media', 'l\'acquisto non consumato dopo la consegna');
const sosp = await win.__negozio.sospesi();
ok(sosp.length === 1 && sosp[0].piattaforma === 'google' && sosp[0].ricevuta.token === 'tok-sospeso', `i sospesi: ${JSON.stringify(sosp)}`);
ok((await ponteGoogle(win)) === false, 'un secondo ponte sopra il primo');

if (guai.length) { console.log(guai.map((g) => `✗ ${g}`).join('\n')); console.log(`google play: ${guai.length} problemi`); process.exit(1); }
console.log('google play: tutto a posto (permesso firmato, acquisto pagato, annullato, in attesa, altro prodotto, senza chiave, consumo dal server; ponte, prezzi riprovati, acquisto, consumo, sospesi)');
