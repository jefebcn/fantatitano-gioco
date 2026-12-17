/* Prova della classifica generale nella home e nella partita, in un browser vero, con l'account dell'app finto
   (account.js sostituito: il server delle coppe risponde da qui):
   - entrando, la home si mette in pari con le coppe ufficiali;
   - GIOCA apre la partita ufficiale: seme e bot sono quelli del server, la richiesta porta il numero della partita;
   - una partita vera giocata col dito (qualche carta, un'uscita di 10 secondi dall'app, poi la resa): tornando alla
     home le giocate vanno al server, e le coppe diventano quelle che dice lui;
   - quelle giocate, rigiocate come fa il server (tre-torri/sim/verifica.js, col bot che gioca da sé), danno
     esattamente lo stesso stato della partita sul telefono: il server conta proprio la partita giocata;
   - senza rete la partita si gioca lo stesso, col seme del telefono, e la chiusura resta in coda fino a quando si
     può mandare (prima di aprire la partita dopo);
   - il pannello Classifica si apre su Generale: i primi, io sotto un separatore se sono più giù, i nomi solo come
     testo; la scheda La mia lega c'è ancora.
   Uso: npm run build && node scripts/prove/classifica-generale.cjs [cartella per le foto] */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..', 'public'), out = process.argv[2];
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0], f = path.join(root, decodeURIComponent(u.endsWith('/') ? u + 'index.html' : u));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
});
const ID = '0b0e5c4e-1111-4222-8333-000000000001';
// il finto account: le chiamate al server delle coppe restano nella memoria del telefono, che sopravvive al cambio di pagina
const ACCOUNT = `(() => {
  const segna = (c) => { const l = JSON.parse(localStorage.getItem('prova.chiamate') || '[]'); l.push(c); localStorage.setItem('prova.chiamate', JSON.stringify(l)); };
  window.__account = {
    avvia: async () => ({ id: 'u1', nome: 'Alex' }), carica: async () => null, salva: async () => ({ ok: true }), fantasy: async () => [],
    classifica: async () => [], proprietario: async () => true, ammesso: async () => true, segna: async () => true,
    partita: async (corpo, funzione) => {
      segna({ ...corpo, funzione });
      if (localStorage.getItem('prova.senzaRete')) return null;
      // le coppe del finto server: 123 all'inizio, 98 dopo la partita chiusa; come il vero, il progresso in «progresso»
      const coppe = Number(localStorage.getItem('prova.coppe') || 123);
      if (corpo.azione === 'stato') return { progresso: { coppe, record: 200, arenaMax: 0 } };
      // i livelli delle carte li dà il server (qui non tutti al primo): la home li passa alla partita così come sono
      if (corpo.azione === 'inizia') return { id: '${ID}', seme: 4242, livello: 'facile', progresso: { coppe: 123, record: 200, arenaMax: 0 }, livelli: Object.fromEntries(corpo.mazzo.map((k, i) => [k, 1 + (i % 3)])) };
      if (corpo.azione === 'chiudi') { localStorage.setItem('prova.coppe', '98'); return { valida: true, esito: 'sconfitta', coppe: -25, totale: 98, progresso: { coppe: 98, record: 200, arenaMax: 0 } }; }
      return null;
    },
    classificaGenerale: async (quanti) => {
      const nomi = ['Campione', '<img src=x onerror=alert(1)>Furbo', 'Terzo Posto'];
      const righe = Array.from({ length: quanti }, (_, i) => ({ posto: i + 1, nome: nomi[i] || 'Giocatore ' + (i + 1), coppe: 1500 - i * 10, io: false }));
      return [...righe, { posto: 157, nome: 'Alex', coppe: 98, io: true }];
    },
  };
})();`;

srv.listen(0, async () => {
  const br = await chromium.launch(), guai = [], ok = (c, cosa) => { if (!c) guai.push(cosa); };
  const base = `http://localhost:${srv.address().port}`;
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: out ? 2 : 1, hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => {
    window.__nuovaServer = 'ws://127.0.0.1:9';
    localStorage.setItem('sb-nskgzpbcssnpfuxmbepa-auth-token', '{"finto":true}');
  });
  await ctx.route('**/nuova/account.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: ACCOUNT }));
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => guai.push(`errore nella pagina: ${e.message}`));
  pg.on('dialog', (d) => { guai.push('un nome della classifica è diventato codice'); d.dismiss(); });
  const foto = async (n) => { if (out) await pg.screenshot({ path: path.join(out, `generale-${n}.png`) }); };
  const chiamate = () => pg.evaluate(() => JSON.parse(localStorage.getItem('prova.chiamate') || '[]'));
  try {
    await pg.goto(`${base}/nuova/?vetrina=0`, { waitUntil: 'load' });
    await pg.waitForFunction(() => window.__nuova && window.__nuova.stato() && window.__nuova.stato().coppe === 123, null, { timeout: 30000 })
      .catch(() => guai.push('entrando la home non prende le coppe ufficiali'));
    // il tutorial della prima partita non serve qui: si fa finta di aver già giocato
    await pg.evaluate(() => { const S = window.__nuova.stato(); S.partite.vittorie = 3; S.partite.sconfitte = 2; });

    // 1. GIOCA: la partita ufficiale col seme e il bot del server
    await pg.tap('#p-gioca .gioca');
    await pg.waitForURL('**/tre-torri/**', { timeout: 30000 });
    await pg.waitForFunction(() => window.treTorri && window.treTorri.stato() && document.querySelector('#schermo').hidden, null, { timeout: 90000 });
    const ric = await pg.evaluate(() => JSON.parse(sessionStorage.getItem('tretorri.richiesta')));
    ok(ric.seed === 4242 && ric.livelloBot === 'facile' && ric.ufficiale === ID, `la richiesta non è quella del server: ${JSON.stringify({ seed: ric.seed, bot: ric.livelloBot, uff: ric.ufficiale })}`);
    ok((await chiamate()).some((c) => c.azione === 'inizia' && c.tipo === 'bot' && Array.isArray(c.mazzo) && c.funzione === 'tretorri-partita'), 'la home non apre la partita sul server');

    // 2. una partita vera: carte giocate col dito, 10 secondi fuori dall'app, poi la resa
    const carte = [0, 1, 2, 3].map((i) => 6.24 + i * (74.7 + 6.24) + 37);
    for (let i = 0; i < 10; i++) {
      await pg.touchscreen.tap(carte[i % 4], 790); await pg.waitForTimeout(150);
      await pg.touchscreen.tap(i % 2 ? 300 : 95, 540 + (i % 3) * 20); await pg.waitForTimeout(700);
      if (i === 5) {
        await pg.evaluate(() => {
          const vero = Date.now, vis = (v) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); };
          vis('hidden'); Date.now = () => vero() + 10000; vis('visible'); Date.now = vero;
        });
      }
    }
    const giocate = await pg.evaluate(() => window.treTorri.stato().giocatori[0].giocate);
    ok(giocate >= 2, `col dito si sono giocate solo ${giocate} carte`);
    await pg.tap('#pausa'); await pg.waitForTimeout(200);
    await pg.tap('#esci-partita [data-fa="esci"]');
    await pg.waitForURL('**/nuova/**', { timeout: 20000 });
    await pg.waitForFunction(() => JSON.parse(localStorage.getItem('prova.chiamate') || '[]').some((c) => c.azione === 'chiudi'), null, { timeout: 15000 })
      .catch(() => guai.push('tornando alla home le giocate non vanno al server'));
    await pg.waitForFunction(() => window.__nuova.stato().coppe === 98, null, { timeout: 10000 }).catch(() => guai.push('dopo la partita le coppe non sono quelle del server'));
    ok(await pg.evaluate(() => (JSON.parse(localStorage.getItem('tretorri.daChiudere') || '[]')).length === 0), 'la chiusura mandata resta in coda');

    // 3. il server rigioca le giocate mandate: stesso stato della partita sul telefono
    const chiusa = (await chiamate()).find((c) => c.azione === 'chiudi');
    const replay = await pg.evaluate(() => JSON.parse(localStorage.getItem('tretorri.replay')));
    const { verificaBot } = await import('../../tre-torri/sim/verifica.js');
    const { rigioca, arrenditi, improntaStato } = await import('../../tre-torri/sim/partita.js');
    ok(chiusa && chiusa.id === ID && Number.isInteger(chiusa.resa) && chiusa.giocate.length === giocate, `la chiusura non porta le giocate giuste: ${JSON.stringify(chiusa).slice(0, 160)}`);
    if (chiusa && replay) {
      ok(ric.livelli && ric.mazzo.every((k, i) => ric.livelli[k] === 1 + (i % 3)), `la partita non ha i livelli del server: ${JSON.stringify(ric.livelli)}`);
      ok(replay.livelli && replay.livelli[0][ric.mazzo[1]] === 2, `il replay non ha i livelli: ${JSON.stringify(replay.livelli)}`);
      const v = verificaBot({ seme: 4242, livello: 'facile', mazzo: ric.mazzo, giocate: chiusa.giocate, resa: chiusa.resa, livelli: ric.livelli });
      const s = rigioca(4242, replay.mazzi, replay.giocate, chiusa.resa, replay.livelli);
      arrenditi(s, 0);
      ok(!v.errore && v.esito === 'sconfitta' && v.motivo === 'resa', `il server non riconosce la partita: ${JSON.stringify(v)}`);
      ok(v.impronta === improntaStato(s), 'il server rigioca un\'altra partita da quella del telefono');
      ok(replay.giocate.some((g) => g.giocatore === 1), 'nella partita il bot non ha giocato niente');
    }

    // 4. il pannello Classifica: Generale per prima, io sotto il separatore, nomi solo testo
    await pg.click('#schermoN [data-fa="casa"]').catch(() => {});
    await pg.waitForTimeout(400);
    await pg.tap('#p-gioca [data-fa="classifica"]');
    await pg.waitForSelector('.fin .classifica.generale li', { timeout: 10000 }).catch(() => guai.push('la classifica generale non si apre'));
    const cl = await pg.evaluate(() => ({
      vista: (document.querySelector('.fin .cl-vista.scelta') || {}).textContent,
      righe: [...document.querySelectorAll('.fin .classifica.generale li')].map((li) => li.textContent.replace(/\s+/g, ' ').trim()),
      img: document.querySelectorAll('.fin .classifica.generale li img[src="x"]').length,
      io: (document.querySelector('.fin .classifica.generale li.io') || {}).textContent || '',
    }));
    ok(cl.vista === 'Generale', `la classifica non si apre su Generale (${cl.vista})`);
    ok(cl.righe.length === 102 && cl.righe[100] === '⋯' && /157/.test(cl.io) && /Alex/.test(cl.io) && /^1C?Campione/.test(cl.righe[0]), `righe della classifica: ${cl.righe.length}, ${JSON.stringify(cl.righe.slice(0, 2))} … ${JSON.stringify(cl.righe.slice(-2))}`);
    // il nome «furbo» resta testo, ripulito dei segni e accorciato come nel resto della home
    ok(cl.img === 0 && /img src=x/.test(cl.righe[1]), 'un nome della classifica è diventato HTML');
    await foto('1-classifica');
    await pg.tap('.fin .cl-vista[data-vista="lega"]'); await pg.waitForTimeout(500);
    ok(await pg.evaluate(() => (document.querySelector('.fin .cl-vista.scelta') || {}).dataset.vista === 'lega' && !document.querySelector('.fin .classifica.generale')), 'la scheda La mia lega non si apre');
    await pg.tap('.fin [data-chiudi]');

    // 5. senza rete: si gioca col seme del telefono e la chiusura resta in coda; con la rete parte prima della partita dopo
    await pg.evaluate(() => { localStorage.setItem('prova.senzaRete', '1'); localStorage.setItem('prova.chiamate', '[]'); });
    await pg.tap('#p-gioca .gioca');
    await pg.waitForURL('**/tre-torri/**', { timeout: 30000 });
    await pg.waitForFunction(() => window.treTorri && window.treTorri.stato() && document.querySelector('#schermo').hidden, null, { timeout: 90000 });
    const ric2 = await pg.evaluate(() => JSON.parse(sessionStorage.getItem('tretorri.richiesta')));
    ok(ric2.ufficiale === undefined && ric2.seed !== 4242, 'senza rete la partita si dice ufficiale');
    await pg.goBack().catch(() => {});
    // una chiusura rimasta in coda da una partita di prima: con la rete torna e parte prima di aprire la nuova
    await pg.goto(`${base}/nuova/?vetrina=0`, { waitUntil: 'load' });
    await pg.evaluate((id) => { localStorage.setItem('tretorri.daChiudere', JSON.stringify([{ id, giocate: [], resa: 5 }])); localStorage.removeItem('prova.senzaRete'); localStorage.setItem('prova.chiamate', '[]'); }, ID);
    await pg.reload({ waitUntil: 'load' });
    await pg.waitForFunction(() => JSON.parse(localStorage.getItem('prova.chiamate') || '[]').some((c) => c.azione === 'stato'), null, { timeout: 20000 }).catch(() => {});
    const ordine = (await chiamate()).map((c) => c.azione);
    ok(ordine.indexOf('chiudi') >= 0 && ordine.indexOf('chiudi') < ordine.indexOf('stato'), `la chiusura in coda non parte per prima: ${JSON.stringify(ordine)}`);
    ok(await pg.evaluate(() => JSON.parse(localStorage.getItem('tretorri.daChiudere') || '[]').length === 0), 'la chiusura in coda non si toglie');
  } catch (e) { guai.push(`la prova si è fermata: ${e.message}`); }
  await br.close(); srv.close();
  if (guai.length) { console.log(guai.map((g) => `✗ ${g}`).join('\n')); console.log(`classifica generale: ${guai.length} problemi`); process.exit(1); }
  console.log('classifica generale: tutto a posto (coppe ufficiali, partita del server, giocate rigiocate uguali, coda senza rete, pannello Generale)');
});
