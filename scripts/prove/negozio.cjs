/* Prova del negozio (PR 3a, Alex 17/12) in un browser vero, con la funzione vera del server (supabase/funzioni/
   tretorri-partita) che gira qui in Node con un database finto e uno store finto («prova»).
   Controlla:
   - nel browser senza store: tre casse con le probabilità, nessun tasto «Compra», «si comprano nell'app»;
   - le probabilità fanno 100, senza la leggendaria finché Tito è chiuso, con la frase che dice da quando entra;
   - nell'app con lo store (window.__negozio finto): prezzi dello store, un acquisto rimasto in sospeso consegnato
     entrando e chiuso con lo store, una cassa grande comprata: carte nella collezione, premio aperto, transazione
     chiusa; la stessa ricevuta due volte non dà due casse;
   - la stessa cassa comprata più volte di fila: ogni volta arriva e il tasto resta acceso (niente tetto, Alex 18/12);
     consumata dal server, il telefono non la chiude e non tiene la ricevuta; si apre la cassa chiusa, non la busta;
   - la rete che cade dopo il pagamento: la ricevuta resta nel telefono e la cassa arriva al rientro;
   - nell'app Android (Google Play finto nella pagina) i tasti «Compra» coi prezzi di Google;
   - nell'app iOS (plugin StoreKit finto nella pagina): i prezzi dell'App Store, i messaggi in italiano per l'acquisto
     annullato, in attesa e fallito, e un acquisto vero consegnato e chiuso con finish (versione 1.3);
   - una cassa rimborsata dallo store: la home lo dice una volta sola (Alex, 28/12).
   Uso: npm run build && node scripts/prove/negozio.cjs [cartella per le foto] */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..', 'public'), out = process.argv[2];
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0], f = path.join(root, decodeURIComponent(u.endsWith('/') ? u + 'index.html' : u));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
});
const ACCOUNT = `window.__account = {
  avvia: async () => ({ id: 't1', nome: 'Alex' }), carica: async () => null, salva: async () => ({ ok: true }), fantasy: async () => [],
  classifica: async () => [], classificaGenerale: async () => [], proprietario: async () => true, ammesso: async () => true, segna: async () => true,
  // window.__rotto: la prossima consegna di una cassa non arriva al server (rete caduta dopo il pagamento)
  partita: async (corpo) => { if (window.__rotto && corpo.azione === 'compra') { window.__rotto = false; return null; } return window.__server(corpo); },
};`;
// lo store finto nella pagina: prezzi suoi, una cassa pagata e rimasta in sospeso, le transazioni chiuse
const STORE_PAGINA = `window.__negozio = {
  prezzi: async (p) => Object.fromEntries(p.map((x, i) => [x, ['1,09 $', '2,19 $', '3,29 $'][i]])),
  compra: async (prodotto) => { window.__comprate = (window.__comprate || 0) + 1; return { piattaforma: 'prova', ricevuta: 'buona:tx' + window.__comprate + ':' + prodotto }; },
  finisci: async (r) => { (window.__finite ||= []).push(r); },
  sospesi: async () => (window.__finite || []).includes('buona:sospesa:tretorri.cassa.piccola') ? [] : [{ piattaforma: 'prova', ricevuta: 'buona:sospesa:tretorri.cassa.piccola' }],
};`;
// Google Play finto nella pagina, come nell'app Android (PR 3c): la Digital Goods API e la Payment Request
const GOOGLE_PAGINA = `window.getDigitalGoodsService = async (m) => m === 'https://play.google.com/billing' ? {
  getDetails: async (ids) => ids.map((id, i) => ({ itemId: id, price: { currency: 'EUR', value: ['2.39', '5.99', '11.99'][i] } })),
  consume: async () => {}, listPurchases: async () => [],
} : null;
window.PaymentRequest = window.PaymentRequest || class {};`;
// l'App Store finto nella pagina, come nell'app iOS 1.3: il plugin AcquistiApple del guscio (StoreKit 2)
const APPLE_PAGINA = `window.Capacitor = { getPlatform: () => 'ios', isNativePlatform: () => true, Plugins: { AcquistiApple: {
  prodotti: async ({ ids }) => (window.__dollari ? { prezzi: Object.fromEntries(ids.map((id, i) => [id, ['$1.99', '$4.99', '$9.99'][i]])), paese: 'USA', valuta: 'USD', lingua: 'it_IT',
      dettagli: Object.fromEntries(ids.map((id, i) => [id, { displayPrice: ['$1.99', '$4.99', '$9.99'][i], valuta: 'USD', prezzo: ['1.99', '4.99', '9.99'][i], locale: 'en_US' }])) }
    : { prezzi: Object.fromEntries(ids.map((id, i) => [id, ['2,39 €', '5,99 €', '11,99 €'][i]])), paese: 'ITA', valuta: 'EUR', lingua: 'it_IT',
      dettagli: Object.fromEntries(ids.map((id, i) => [id, { displayPrice: ['2,39 €', '5,99 €', '11,99 €'][i], valuta: 'EUR', prezzo: ['2.39', '5.99', '11.99'][i], locale: 'it_IT' }])) }),
  compra: async ({ prodotto }) => { const e = window.__esito || 'fatto'; if (e === 'errore') throw new Error('pagamento rifiutato'); return e === 'fatto' ? { stato: 'fatto', prodotto, transazione: '2000000' + (window.__n = (window.__n || 0) + 1) } : { stato: e }; },
  finisci: async ({ transazione }) => { (window.__finite ||= []).push(transazione); return { finita: true }; },
  sospesi: async () => ({ acquisti: [] }),
  addListener: async () => ({ remove() {} }),
} } };`;

srv.listen(0, async () => {
  const { gestisci } = await import('../../supabase/funzioni/tretorri-partita/index.js');
  const { HOME_NUOVA: H } = await import('../../src/config.js');
  const N = await import('../../src/casa/nuova/stato.js');
  const progresso = { ...N.nuovo(), monete: 500, diamanti: 60 };
  delete progresso.rev; delete progresso.conto;
  const riga = { coppe: 120, record: 120, arenaMax: 0, partite: { vittorie: 4, sconfitte: 2, pareggi: 0 }, versione: 0, dati: progresso };
  const acquisti = [], rimborsi = [];
  const RPC = {
    tretorri_chi_sono: () => 't1',
    tretorri_srv_stato: () => ({ ...structuredClone(riga), aperte: [], oggi: 0 }),
    tretorri_srv_scrivi: ({ p_versione, p_valori, p_dati }) => {
      if (p_versione !== riga.versione) return null;
      Object.assign(riga, structuredClone(p_valori), { versione: riga.versione + 1 });
      if (p_dati) riga.dati = structuredClone(p_dati);
      return { versione: riga.versione, id: null };
    },
    tretorri_srv_negozio: () => ({ vendibili: [], oggi: acquisti.length, rimborsi }),
    tretorri_srv_rimborsi_turno: () => null,
    tretorri_srv_compra: ({ p_versione, p_dati, p_acquisto }) => {
      const gia = acquisti.find((a) => a.transazione === p_acquisto.transazione);
      if (gia) return { gia: true, mio: true, contenuto: gia.contenuto };
      if (p_versione !== riga.versione) return null;
      riga.dati = structuredClone(p_dati); riga.versione++; acquisti.push(structuredClone(p_acquisto));
      return { versione: riga.versione };
    },
  };
  const finto = async (url, o) => new Response(JSON.stringify(RPC[url.split('/rpc/')[1]](JSON.parse(o.body))), { status: 200 });
  const ENV = { SUPABASE_URL: 'https://finto', SUPABASE_SECRET_KEYS: '{"default":"sb_secret_finto"}', SUPABASE_PUBLISHABLE_KEYS: '{"default":"sb_publishable_finto"}' };
  const STORE = { prova: async (r) => { const m = /^buona:([\w-]+):([\w.]+)$/.exec(String(r || '')); return m ? { transazione: m[1], prodotto: m[2] } : null; },
    // Apple finto: ogni transazione con un numero è pagata
    apple: async (r) => (r && /^\d+$/.test(r.transazione) ? { transazione: r.transazione, prodotto: r.prodotto } : null) };
  // il consumo dal server: tutto tranne la prima cassa (tx1) e il sospeso, che chiude il telefono come prima
  const CONSUMA = { prova: async (r) => !/:(tx1|sospesa):/.test(String(r)) };

  const br = await chromium.launch(), guai = [], ok = (c, cosa) => { if (!c) guai.push(cosa); };
  // conStore: true lo store finto «prova», o il testo di uno script da mettere nella pagina
  const nuova = async (conStore) => {
    const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: out ? 2 : 1, hasTouch: true, isMobile: true, locale: 'it-IT' });
    await ctx.addInitScript((s) => { window.__nuovaServer = 'ws://127.0.0.1:9'; localStorage.setItem('sb-nskgzpbcssnpfuxmbepa-auth-token', '{"finto":true}'); if (s) (0, eval)(s); }, conStore === true ? STORE_PAGINA : conStore || null);
    await ctx.route('**/nuova/account.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: ACCOUNT }));
    await ctx.exposeFunction('__server', async (corpo) => {
      const r = await gestisci(new Request('https://f/', { method: 'POST', headers: { Authorization: 'Bearer t1' }, body: JSON.stringify(corpo) }), ENV, finto, STORE, CONSUMA);
      const j = await r.json();
      return r.ok ? j : { errore: j.errore, ...(j.finisci ? { finisci: true } : {}), ...(j.consumato ? { consumato: true } : {}) };
    });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => guai.push(`errore nella pagina: ${e.message}`));
    await pg.goto(`http://localhost:${srv.address().port}/nuova/?vetrina=0`, { waitUntil: 'load' });
    await pg.waitForFunction(() => window.__nuova && window.__nuova.stato() && window.__nuova.stato().monete >= 500 && document.querySelector('#p-premi .negozio'), null, { timeout: 30000 });
    return { ctx, pg };
  };
  const foto = async (pg, n) => { if (out) await pg.screenshot({ path: path.join(out, `negozio-${n}.png`) }); };
  const chiudiPremi = async (pg) => { for (let i = 0; i < 40 && await pg.isVisible('#premio:not(.nas)'); i++) { await pg.tap('#premio').catch(() => {}); if (await pg.isVisible('#prOk')) await pg.tap('#prOk').catch(() => {}); await pg.waitForTimeout(250); } };
  const copie = (d) => Object.values(d.collezione).reduce((n, c) => n + c.copie, 0);
  try {
    // 1. nel browser, senza store
    const a = await nuova(false);
    await a.pg.tap('[data-va="premi"]'); await a.pg.waitForTimeout(800); await foto(a.pg, '1-browser');
    const vista = await a.pg.evaluate(() => ({ casse: document.querySelectorAll('#p-premi .cassa').length, compra: document.querySelectorAll('#p-premi [data-fa="compra"]').length, nota: document.querySelector('#p-premi .negozio-nota').innerText }));
    ok(vista.casse === 3 && vista.compra === 0 && /nell'app Fantatitano/.test(vista.nota), `nel browser: ${JSON.stringify(vista)}`);
    await a.pg.tap('#p-premi [data-fa="probabilita"][data-cassa="piccola"]'); await a.pg.waitForTimeout(400); await foto(a.pg, '2-probabilita');
    const pr = await a.pg.evaluate(() => ({ righe: [...document.querySelectorAll('.fin table.probabilita tr')].map((r) => r.innerText), testo: document.querySelector('.fin').innerText }));
    const somma = pr.righe.reduce((n, r) => n + Number((/([\d,]+)%/.exec(r) || [0, '0'])[1].replace(',', '.')), 0);
    ok(Math.abs(somma - 100) < 0.2 && !pr.righe.some((r) => /Leggendaria/.test(r)) && /Tito entra nelle casse dopo le 800 coppe/.test(pr.testo), `probabilità: ${somma} ${JSON.stringify(pr)}`);
    await a.ctx.close();

    // 2. nell'app con lo store: il sospeso arriva entrando, poi una cassa grande
    const b = await nuova(true);
    await b.pg.waitForFunction(() => (window.__finite || []).includes('buona:sospesa:tretorri.cassa.piccola'), null, { timeout: 20000 }).catch(() => guai.push('l\'acquisto in sospeso non è stato consegnato entrando'));
    ok(acquisti.length === 1 && acquisti[0].prodotto === 'tretorri.cassa.piccola', `acquisti dopo l'ingresso: ${JSON.stringify(acquisti.map((x) => x.transazione))}`);
    await chiudiPremi(b.pg);
    await b.pg.tap('[data-va="premi"]'); await b.pg.waitForTimeout(800); await foto(b.pg, '3-app');
    const tasti = await b.pg.evaluate(() => [...document.querySelectorAll('#p-premi [data-fa="compra"]')].map((t) => ({ t: t.innerText, spento: t.disabled })));
    ok(tasti.length === 3 && /3,29 \$/i.test(tasti[2].t) && tasti.every((t) => !t.spento), `tasti Compra: ${JSON.stringify(tasti)}`);
    const prima = copie(riga.dati);
    await b.pg.tap('#p-premi [data-fa="compra"][data-cassa="grande"]');
    await b.pg.waitForSelector('#premio:not(.nas)', { timeout: 15000 }); await b.pg.waitForTimeout(1500); await foto(b.pg, '4-cassa');
    await chiudiPremi(b.pg);
    const dopo = await b.pg.evaluate(() => ({ finite: window.__finite, stato: window.__nuova.stato() }));
    ok(acquisti.length === 2 && copie(riga.dati) - prima === 5 * H.buste.oro.carte && copie(dopo.stato) === copie(riga.dati) && dopo.finite.includes('buona:tx1:tretorri.cassa.grande'),
      `cassa grande: acquisti ${acquisti.length}, copie ${copie(riga.dati) - prima}, finite ${JSON.stringify(dopo.finite)}`);
    // la stessa ricevuta di nuovo (come un sospeso rimandato): niente di nuovo
    const r2 = await b.pg.evaluate(() => window.__server({ azione: 'compra', piattaforma: 'prova', ricevuta: 'buona:tx1:tretorri.cassa.grande' }));
    ok(r2.gia && acquisti.length === 2 && copie(riga.dati) - prima === 5 * H.buste.oro.carte, 'la stessa ricevuta dà due casse');

    // 3. la stessa cassa più volte di fila (Alex 18/12): niente tetto, ogni acquisto arriva e si consuma sul server
    ok(await b.pg.evaluate(() => [...document.querySelectorAll('#p-premi .cassa > img')].every((i) => /-chiusa@/.test(i.src))), 'nel negozio non si vede la cassa chiusa');
    for (let k = 0; k < 3; k++) {
      await b.pg.tap('#p-premi [data-fa="compra"][data-cassa="piccola"]');
      await b.pg.waitForSelector('#premio:not(.nas)', { timeout: 15000 });
      if (k === 0) {
        const vista = await b.pg.evaluate(() => ({ chiusa: (document.querySelector('#premio .pChiusa') || {}).src || '', aperta: (document.querySelector('#premio .pAperta') || {}).src || '', busta: !!document.querySelector('#premio .pCorpo') }));
        ok(/cassa-piccola-chiusa@/.test(vista.chiusa) && /cassa-piccola@/.test(vista.aperta) && !vista.busta, `l'apertura non è una cassa: ${JSON.stringify(vista)}`);
        // con la cartella delle foto, alcuni momenti dell'apertura: si scuote chiusa, si apre, escono le buste
        if (out) for (const [ms, n] of [[1600, 'a-chiusa'], [2000, 'b-aperta'], [400, 'c-buste'], [300, 'd-buste']]) { await b.pg.waitForTimeout(ms); await foto(b.pg, `5-cassa-${n}`); }
      }
      await chiudiPremi(b.pg);
    }
    const ripetute = await b.pg.evaluate(() => ({ comprate: window.__comprate, finite: window.__finite, ricevute: localStorage.getItem('tretorri.ricevute'), accesi: [...document.querySelectorAll('#p-premi [data-fa="compra"]')].every((t) => !t.disabled) }));
    ok(acquisti.length === 5 && ripetute.comprate === 4 && ripetute.accesi && !ripetute.finite.some((f) => /tx[234]/.test(f)) && ripetute.ricevute === '[]', `la stessa cassa più volte: ${acquisti.length} ${JSON.stringify(ripetute)}`);
    // 4. la rete cade dopo il pagamento: la ricevuta resta nel telefono e la cassa arriva al rientro
    await b.pg.evaluate(() => { window.__rotto = true; });
    await b.pg.tap('#p-premi [data-fa="compra"][data-cassa="media"]'); await b.pg.waitForTimeout(800);
    const tenuta = await b.pg.evaluate(() => JSON.parse(localStorage.getItem('tretorri.ricevute') || '[]'));
    ok(acquisti.length === 5 && tenuta.length === 1 && tenuta[0].ricevuta === 'buona:tx5:tretorri.cassa.media', `la ricevuta non è tenuta: ${JSON.stringify(tenuta)}`);
    await chiudiPremi(b.pg);
    await b.pg.evaluate(() => window.__nuova.rientro());
    await b.pg.waitForFunction(() => localStorage.getItem('tretorri.ricevute') === '[]', null, { timeout: 15000 }).catch(() => guai.push('la ricevuta tenuta non arriva al rientro'));
    ok(acquisti.length === 6 && acquisti[5].transazione === 'tx5', `dopo il rientro: ${JSON.stringify(acquisti.map((x) => x.transazione))}`);
    await chiudiPremi(b.pg);
    await b.ctx.close();

    // 4. nell'app Android: il ponte con Google Play mette i tasti coi prezzi di Google (PR 3c)
    const c = await nuova(GOOGLE_PAGINA);
    await c.pg.tap('[data-va="premi"]'); await c.pg.waitForTimeout(1200); await foto(c.pg, '6-google');
    const tg = await c.pg.evaluate(() => [...document.querySelectorAll('#p-premi [data-fa="compra"]')].map((t) => t.innerText));
    ok(tg.length === 3 && /2,39\s?€/.test(tg[0]) && /5,99\s?€/.test(tg[1]) && /11,99\s?€/.test(tg[2]), `tasti con Google Play: ${JSON.stringify(tg)}`);
    await c.ctx.close();

    // 6. nell'app iOS: prezzi dell'App Store, messaggi per annullato, in attesa e fallito, un acquisto vero chiuso
    const d = await nuova(APPLE_PAGINA);
    await d.pg.tap('[data-va="premi"]'); await d.pg.waitForTimeout(1200);
    const ta = await d.pg.evaluate(() => [...document.querySelectorAll('#p-premi [data-fa="compra"]')].map((t) => t.innerText));
    ok(ta.length === 3 && /11,99 €/.test(ta[2]), `tasti con l'App Store: ${JSON.stringify(ta)}`);
    ok(/negozio ITA · EUR/.test(await d.pg.evaluate(() => (document.querySelector('#p-premi .negozio-fonte') || {}).innerText || '')), 'il proprietario non vede da dove vengono i prezzi');
    const controllo = await d.pg.evaluate(() => (document.querySelector('#p-premi .negozio-controllo') || {}).innerText || '');
    ok(/negozio ITA · lingua it_IT/.test(controllo) && /Cassa grande: «11,99 €» · EUR · 11\.99 · it_IT/.test(controllo), `il controllo dei prezzi di StoreKit: ${controllo}`);
    // il negozio dell'App Store cambia (Alex 19/12: $1.99 sul tasto, 2,39 € da Apple): i prezzi si richiedono e cambiano
    await d.pg.evaluate(() => { window.__dollari = true; window.dispatchEvent(new Event('negozio:prezzi')); }); await d.pg.waitForTimeout(500);
    const tu = await d.pg.evaluate(() => [...document.querySelectorAll('#p-premi [data-fa="compra"]')].map((t) => t.innerText).join(' ') + ' | ' + document.querySelector('#p-premi .negozio-fonte').innerText);
    ok(/\$9\.99/.test(tu) && /USA · USD/.test(tu) && /«\$9\.99» · USD · 9\.99 · en_US/.test(await d.pg.evaluate(() => document.querySelector('#p-premi .negozio-controllo').innerText)), `prezzi dopo il cambio di negozio: ${tu}`);
    await d.pg.evaluate(() => { window.__dollari = false; window.dispatchEvent(new Event('negozio:prezzi')); }); await d.pg.waitForTimeout(500);
    const prova = async (esito) => {
      await d.pg.evaluate((e) => { window.__esito = e; }, esito);
      await d.pg.tap('#p-premi [data-fa="compra"][data-cassa="media"]'); await d.pg.waitForTimeout(600);
      const t = await d.pg.evaluate(() => (document.querySelector('#finestraN:not(.nas)') || {}).innerText || '');
      await d.pg.evaluate(() => { const c = document.querySelector('#finestraN [data-chiudi]'); if (c) c.click(); });
      return t;
    };
    ok(/Acquisto annullato/i.test(await prova('annullato')), 'nessun messaggio per l\'acquisto annullato');
    ok(/Acquisto in attesa/i.test(await prova('attesa')), 'nessun messaggio per l\'acquisto in attesa');
    ok(/Acquisto non riuscito/i.test(await prova('errore')), 'nessun messaggio per l\'acquisto fallito');
    const primaApple = acquisti.length;
    await d.pg.evaluate(() => { window.__esito = 'fatto'; });
    await d.pg.tap('#p-premi [data-fa="compra"][data-cassa="media"]');
    await d.pg.waitForSelector('#premio:not(.nas)', { timeout: 15000 }).catch(() => guai.push('la cassa comprata con l\'App Store non si apre'));
    await chiudiPremi(d.pg);
    const fa = await d.pg.evaluate(() => ({ finite: window.__finite || [], ricevute: localStorage.getItem('tretorri.ricevute') }));
    ok(acquisti.length === primaApple + 1 && acquisti.at(-1).piattaforma === 'apple' && fa.finite.includes('20000001') && fa.ricevute === '[]', `acquisto con l'App Store: ${JSON.stringify(fa)} ${JSON.stringify(acquisti.at(-1))}`);
    // 7. una cassa rimborsata (Alex, 28/12): la home lo dice una volta sola
    rimborsi.push({ id: 'r1', cassa: 'grande' });
    const avviso = () => d.pg.evaluate(() => (document.querySelector('#finestraN:not(.nas)') || {}).innerText || '');
    await d.pg.evaluate(() => window.__nuova.rientro());
    await d.pg.waitForFunction(() => /rimborsato/i.test((document.querySelector('#finestraN') || {}).innerText || ''), null, { timeout: 10000 }).catch(() => guai.push('la home non dice del rimborso'));
    await foto(d.pg, '7-rimborso');
    ok(/Cassa grande/i.test(await avviso()), `l'avviso del rimborso: ${await avviso()}`);
    await d.pg.evaluate(() => document.querySelector('#finestraN [data-chiudi]').click());
    await d.pg.evaluate(() => window.__nuova.rientro()); await d.pg.waitForTimeout(1200);
    ok(!/rimborsato/i.test(await avviso()), 'il rimborso si ripete a ogni ingresso');
    await d.ctx.close();
  } catch (e) { guai.push(`la prova si è fermata: ${e.message}`); }
  await br.close(); srv.close();
  if (guai.length) { console.log(guai.map((g) => `✗ ${g}`).join('\n')); console.log(`negozio: ${guai.length} problemi`); process.exit(1); }
  console.log('negozio: tutto a posto (browser senza Compra, probabilità al 100% senza Tito chiuso, prezzi dello store, sospeso consegnato, cassa grande, niente doppioni, la stessa cassa più volte, cassa che si apre, ricevuta tenuta, prezzi di Google Play, App Store con annullato, attesa, fallito e acquisto chiuso, rimborso detto una volta)');
});
