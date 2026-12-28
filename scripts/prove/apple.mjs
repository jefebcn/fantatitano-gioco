/* Prova degli acquisti con l'App Store (versione 1.3 dell'app iOS), senza rete: Apple è finto, la chiave «Acquisti
   in-app» è una chiave P-256 fatta qui al momento (mai quella vera).
   Controlla, sul server (supabase/funzioni/tretorri-partita/apple.js):
   - il permesso è un JWT ES256 firmato bene, con Key ID, Issuer ID, bundle e destinatario giusti, e si riusa;
   - la domanda ad Apple è per quella transazione; se la produzione non la conosce si chiede alla sandbox;
   - un consumabile pagato dà la transazione; rimborsato, di un'altra app, di un altro prodotto, non consumabile,
     senza segreti o con una ricevuta storta non dà niente.
   Nel telefono (src/casa/nuova/negozio-apple.js):
   - fuori dall'app iOS (niente plugin, o Android) nessun ponte;
   - dentro: i prezzi di StoreKit, l'acquisto fatto, annullato, in attesa e fallito, la chiusura della transazione, i
     sospesi, l'avviso di una transazione arrivata più tardi.
   Uso: node scripts/prove/apple.mjs */
import { webcrypto } from 'node:crypto';
import { verificaApple, rimborsatiApple } from '../../supabase/funzioni/tretorri-partita/apple.js';
import { ponteApple } from '../../src/casa/nuova/negozio-apple.js';
import { HOME_NUOVA as H } from '../../src/config.js';

const guai = [], ok = (c, cosa) => { if (!c) guai.push(cosa); };
const A = H.negozio.apple;

// la chiave finta, come il file .p8 che dà App Store Connect
const coppia = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const pkcs8 = Buffer.from(await webcrypto.subtle.exportKey('pkcs8', coppia.privateKey)).toString('base64');
const p8 = `-----BEGIN PRIVATE KEY-----\n${pkcs8.match(/.{1,64}/g).join('\n')}\n-----END PRIVATE KEY-----`;
const env = { APPLE_IAP_ISSUER_ID: '57246542-96fe-1a63-e053-0824d011072a', APPLE_IAP_KEY_ID: 'ABC123DEFG', APPLE_IAP_CHIAVE: p8 };

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const jws = (t) => `${b64({ alg: 'ES256', x5c: [] })}.${b64(t)}.firma`;
const tr = (id, altro = {}) => ({ transactionId: id, originalTransactionId: id, bundleId: A.bundle, productId: 'tretorri.cassa.media', type: 'Consumable', ...altro });
// Apple finto: in produzione e in sandbox, per ID della transazione
const produzione = { 2000000001: tr('2000000001', { environment: 'Production', price: 5990, currency: 'EUR', storefront: 'ITA' }), 2000000002: tr('2000000002', { revocationDate: 1797600000000 }), 2000000003: tr('2000000003', { bundleId: 'altra.app' }),
  2000000004: tr('2000000004', { type: 'Non-Consumable' }) };
const sandbox = { 2000000009: tr('2000000009', { productId: 'tretorri.cassa.grande', environment: 'Sandbox' }) };
const chiamate = [];
async function fetchFinto(url, o = {}) {
  chiamate.push(url);
  const jwt = (o.headers.Authorization || '').replace('Bearer ', '').split('.');
  const firmaGiusta = await webcrypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, coppia.publicKey, Buffer.from(jwt[2], 'base64url'), new TextEncoder().encode(`${jwt[0]}.${jwt[1]}`));
  const testa = JSON.parse(Buffer.from(jwt[0], 'base64url')), d = JSON.parse(Buffer.from(jwt[1], 'base64url'));
  ok(firmaGiusta, 'la firma del permesso non torna');
  ok(testa.alg === 'ES256' && testa.kid === env.APPLE_IAP_KEY_ID && d.iss === env.APPLE_IAP_ISSUER_ID && d.aud === 'appstoreconnect-v1' && d.bid === A.bundle && d.exp - d.iat === A.durata && d.exp - d.iat <= 3600, `il permesso: ${JSON.stringify([testa, d])}`);
  const m = url.match(/^(.*)\/inApps\/v1\/transactions\/(\d+)$/);
  if (!m) return new Response('no', { status: 400 });
  const dove = m[1] === A.api ? produzione : m[1] === A.sandbox ? sandbox : null;
  const t = dove && dove[m[2]];
  return t ? new Response(JSON.stringify({ signedTransactionInfo: jws(t) })) : new Response(JSON.stringify({ errorCode: 4040010 }), { status: 404 });
}

const ric = (id, prodotto = 'tretorri.cassa.media') => ({ prodotto, transazione: id });
const v1 = await verificaApple(ric('2000000001'), env, fetchFinto);
ok(v1 && v1.transazione === '2000000001' && v1.prodotto === 'tretorri.cassa.media', `consumabile pagato: ${JSON.stringify(v1)}`);
ok(chiamate.length === 1 && chiamate[0] === `${A.api}/inApps/v1/transactions/2000000001`, `la domanda ad Apple: ${chiamate}`);
const v9 = await verificaApple(ric('2000000009', 'tretorri.cassa.grande'), env, fetchFinto);
// il prezzo, da millesimi a centesimi, la valuta, il paese; la produzione non è una prova, la sandbox sì
ok(v1.prova === false && v1.prezzo === 599 && v1.valuta === 'EUR' && v1.paese === 'ITA', `prezzo e paese: ${JSON.stringify(v1)}`);
ok(v9 && v9.prova === true && v9.prezzo === null, `la sandbox è una prova: ${JSON.stringify(v9)}`);
ok(v9 && v9.transazione === '2000000009' && chiamate.slice(-2).join() === `${A.api}/inApps/v1/transactions/2000000009,${A.sandbox}/inApps/v1/transactions/2000000009`, `dalla sandbox: ${JSON.stringify(v9)} ${chiamate.slice(-2)}`);
ok((await verificaApple(ric('2000000002'), env, fetchFinto)) === null, 'un acquisto rimborsato apre la cassa');
ok((await verificaApple(ric('2000000003'), env, fetchFinto)) === null, 'un acquisto di un\'altra app apre la cassa');
ok((await verificaApple(ric('2000000004'), env, fetchFinto)) === null, 'un acquisto non consumabile apre la cassa');
ok((await verificaApple(ric('2000000001', 'tretorri.cassa.grande'), env, fetchFinto)) === null, 'un acquisto di un altro prodotto apre la cassa grande');
ok((await verificaApple(ric('2000000077'), env, fetchFinto)) === null, 'una transazione che Apple non conosce apre la cassa');
ok((await verificaApple(ric('2000000001'), {}, fetchFinto)) === null, 'senza i segreti si consegna');
ok((await verificaApple({ prodotto: 'tretorri.cassa.media', transazione: '12/../x' }, env, fetchFinto)) === null && (await verificaApple('2000000001', env, fetchFinto)) === null, 'una ricevuta storta');

// i rimborsi (Alex, 28/12): solo le transazioni con la data del rimborso, non quelle sconosciute. Quando Apple non
// risponde a nessuna, o mancano i segreti, si riprova: non vuol dire «nessun rimborso»
ok(JSON.stringify(await rimborsatiApple(['2000000001', '2000000002', '2000000009', '2000000077'], env, fetchFinto)) === '["2000000002"]', 'i rimborsi di Apple');
ok(JSON.stringify(await rimborsatiApple([], env, fetchFinto)) === '[]', 'niente da chiedere ad Apple');
ok((await rimborsatiApple(['2000000002'], {}, fetchFinto)) === null, 'i rimborsi senza i segreti');
ok((await rimborsatiApple(['2000000002'], env, async () => new Response('', { status: 401 }))) === null, 'Apple che rifiuta la chiave passa per nessun rimborso');

// ---------- il ponte nel telefono ----------
ok((await ponteApple({})) === false, 'un ponte senza il plugin (browser)');
ok((await ponteApple({ Capacitor: { getPlatform: () => 'android', Plugins: { AcquistiApple: {} } } })) === false, 'un ponte dell\'App Store su Android');
let esito = 'fatto', avvisa = null, cambiaNegozio = null;
const finite = [];
const plugin = {
  prodotti: async ({ ids }) => ({ prezzi: Object.fromEntries(ids.map((id, i) => [id, ['2,39 €', '5,99 €', '11,99 €'][i]])), paese: 'ITA', valuta: 'EUR' }),
  compra: async ({ prodotto }) => {
    if (esito === 'errore') throw new Error('Il pagamento non è andato');
    return esito === 'fatto' ? { stato: 'fatto', prodotto, transazione: '2000000123' } : { stato: esito };
  },
  finisci: async ({ transazione }) => { finite.push(transazione); return { finita: transazione === '2000000123' }; },
  sospesi: async () => ({ acquisti: [{ prodotto: 'tretorri.cassa.piccola', transazione: '2000000456' }, { prodotto: '', transazione: '1' }] }),
  addListener: async (nome, f) => { if (nome === 'transazione') avvisa = f; if (nome === 'negozio') cambiaNegozio = f; return { remove() {} }; },
};
const eventi = [];
const win = { Capacitor: { getPlatform: () => 'ios', Plugins: { AcquistiApple: plugin } }, Event: class { constructor(t) { this.type = t; } }, dispatchEvent: (e) => eventi.push(e.type) };
ok((await ponteApple(win)) === true && win.__negozio, 'il ponte nell\'app iOS');
const prezzi = await win.__negozio.prezzi(['tretorri.cassa.piccola', 'tretorri.cassa.media', 'tretorri.cassa.grande']);
ok(prezzi['tretorri.cassa.piccola'] === '2,39 €' && prezzi['tretorri.cassa.grande'] === '11,99 €' && win.__negozio.ultimo.paese === 'ITA' && win.__negozio.ultimo.valuta === 'EUR', `i prezzi di StoreKit: ${JSON.stringify(prezzi)} ${JSON.stringify(win.__negozio.ultimo)}`);
const a = await win.__negozio.compra('tretorri.cassa.media');
ok(a && a.piattaforma === 'apple' && a.ricevuta.prodotto === 'tretorri.cassa.media' && a.ricevuta.transazione === '2000000123', `l'acquisto: ${JSON.stringify(a)}`);
esito = 'annullato';
ok((await win.__negozio.compra('tretorri.cassa.media')) === null, 'un acquisto annullato compra lo stesso');
esito = 'attesa';
ok(JSON.stringify(await win.__negozio.compra('tretorri.cassa.media')) === '{"stato":"attesa"}', 'un acquisto in attesa');
esito = 'errore';
let errore = null;
try { await win.__negozio.compra('tretorri.cassa.media'); } catch (e) { errore = e; }
ok(errore && /non è andato/.test(errore.message), 'un acquisto fallito non arriva alla home come errore');
await win.__negozio.finisci(a.ricevuta);
ok(finite[0] === '2000000123', 'la transazione non chiusa dopo la consegna');
let nonTrovata = false;
try { await win.__negozio.finisci({ transazione: '999' }); } catch { nonTrovata = true; }
ok(nonTrovata, 'una transazione che StoreKit non ha risulta chiusa');
const sosp = await win.__negozio.sospesi();
ok(sosp.length === 1 && sosp[0].piattaforma === 'apple' && sosp[0].ricevuta.transazione === '2000000456', `i sospesi: ${JSON.stringify(sosp)}`);
avvisa && avvisa({ prodotto: 'tretorri.cassa.piccola', transazione: '2000000789' });
ok(eventi.includes('negozio:sospesi'), 'una transazione arrivata più tardi non avvisa la home');
cambiaNegozio && cambiaNegozio({ paese: 'USA' });
ok(eventi.includes('negozio:prezzi'), 'il negozio dell\'App Store cambiato non fa richiedere i prezzi');
ok((await ponteApple(win)) === false, 'un secondo ponte sopra il primo');

if (guai.length) { console.log(guai.map((g) => `✗ ${g}`).join('\n')); console.log(`app store: ${guai.length} problemi`); process.exit(1); }
console.log('app store: tutto a posto (permesso ES256, consumabile pagato, sandbox, rimborsato, altra app, altro prodotto, non consumabile, senza segreti; ponte, prezzi, acquisto fatto, annullato, in attesa, fallito, chiusura, sospesi, avviso, negozio cambiato)');
