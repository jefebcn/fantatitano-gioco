/* Prova del tutorial della prima partita (piano, passo 3.2) in un browser vero, a misura di iPhone in verticale.
   Da una home nuova (nessuna partita giocata, bot «per iniziare»):
   - la richiesta della home chiede il tutorial e la partita mostra il primo fumetto (il Fiato);
   - finché c'è un fumetto che aspetta, la partita sta ferma (il passo non cambia);
   - un tocco chiude il Fiato; toccare una carta porta a «Schierala»; mettere la carta nella tua metà fa ripartire
     la partita; poi arrivano «Difendi» (se un avversario entra nella tua metà) e «Attacca», che spariscono da soli;
   - alla seconda partita il tutorial non c'è più;
   - nessuna pagina dà errori.
   Uso: npm run build && node scripts/prove/tutorial-tre-torri.cjs [cartella per le foto] */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..', 'public'), out = process.argv[2];
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0], f = path.join(root, decodeURIComponent(u.endsWith('/') ? u + 'index.html' : u));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
});

srv.listen(0, async () => {
  const br = await chromium.launch(), guai = [], base = `http://localhost:${srv.address().port}`;
  const ok = (cond, cosa) => { if (!cond) guai.push(cosa); };
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  // la sala del server non si raggiunge (porta chiusa): la ricerca va col bot, come senza rete
  await ctx.addInitScript(() => { window.__nuovaServer = 'ws://127.0.0.1:9'; });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => guai.push(`errore nella pagina: ${e.message}`));
  pg.on('dialog', (d) => d.accept());
  const foto = async (n) => { if (out) await pg.screenshot({ path: `${out}/tutorial-${n}.png` }); };
  const quale = () => pg.evaluate(() => window.treTorri.tutorial());
  const passo = () => pg.evaluate(() => window.treTorri.stato().passo);

  await pg.goto(`${base}/nuova/?vetrina=0`, { waitUntil: 'load' });
  await pg.waitForSelector('#p-gioca .gioca');
  await pg.tap('#p-gioca .gioca');
  await pg.waitForURL('**/tre-torri/**', { timeout: 20000 });
  await pg.waitForFunction(() => window.treTorri && window.treTorri.stato() && document.querySelector('#schermo').hidden, null, { timeout: 90000 });
  const richiesta = await pg.evaluate(() => JSON.parse(sessionStorage.getItem('tretorri.richiesta')));
  ok(richiesta && richiesta.tutorial === true && richiesta.livelloBot === 'primo' && !richiesta.diretta, 'alla prima partita la home non chiede il bot per iniziare col tutorial');

  // 1. il Fiato: la partita aspetta finché non si tocca
  ok((await quale()) === 'fiato', `il primo fumetto non è il Fiato (${await quale()})`);
  await pg.waitForTimeout(500);
  const fermoA = await passo();
  await pg.waitForTimeout(900);
  ok((await passo()) === fermoA, 'col fumetto del Fiato la partita va avanti');
  await foto('1-fiato');
  await pg.touchscreen.tap(195, 420);
  await pg.waitForTimeout(200);
  // 2. scegli una carta: la partita aspetta ancora
  ok((await quale()) === 'carta', `toccando il Fiato non si passa alla carta (${await quale()})`);
  ok((await passo()) === fermoA, 'col fumetto della carta la partita va avanti');
  await foto('2-carta');
  // la prima carta che si può pagare: dove sta sullo schermo, preso dalla pagina
  const carta = await pg.evaluate(() => {
    const s = window.treTorri.stato(), G = s.giocatori[0];
    return G.mano.findIndex((c) => c && !['rovesciata', 'fallo', 'contropiede'].includes(c));
  });
  const cx = 6.24 + carta * (74.7 + 6.24) + 37;
  await pg.touchscreen.tap(cx, 790);
  await pg.waitForTimeout(200);
  ok((await quale()) === 'meta', `toccando una carta non si passa a «Schierala» (${await quale()})`);
  await foto('3-schiera');
  // 3. la carta nella tua metà, davanti alla Cesta: la partita riparte
  const [px, py] = await pg.evaluate(() => window.treTorri.vista().proietta(3500, 21500, 0));
  await pg.touchscreen.tap(px, py);
  await pg.waitForTimeout(900);
  const giocate = await pg.evaluate(() => window.treTorri.stato().giocatori[0].giocate);
  ok(giocate === 1, `mettendo la carta nella tua metà non si gioca (${giocate} carte giocate)`);
  ok((await passo()) > fermoA, 'dopo la prima carta la partita resta ferma');
  ok((await quale()) === 'difendi-attesa', `dopo la prima carta il tutorial non aspetta il fumetto Difendi (${await quale()})`);
  // 4. Difendi (se arriva qualcuno, prima si aspetta) e Attacca, che spariscono da soli
  const visti = new Set();
  for (let i = 0; i < 200 && (await quale()) !== 'fine'; i++) {
    const q = await quale();
    if (!visti.has(q)) { visti.add(q); await foto(`4-${q}`); }
    await pg.waitForTimeout(300);
  }
  ok(visti.has('attacca'), `il fumetto Attacca non compare (visti: ${[...visti].join(', ')})`);
  ok((await quale()) === 'fine', `il tutorial non finisce da solo entro un minuto (${await quale()})`);

  // 5. si esce (vale come persa) e la partita dopo non ha più il tutorial
  await pg.tap('#pausa');
  await pg.tap('#esci-partita [data-fa="esci"]');
  await pg.waitForURL('**/nuova/**', { timeout: 20000 }).catch(() => guai.push('uscendo non si torna alla home'));
  await pg.waitForSelector('#schermoN .fine', { timeout: 10000 }).catch(() => guai.push('la home non mostra la fine partita'));
  await pg.evaluate(() => { window.__nuovaResta = true; sessionStorage.removeItem('tretorri.richiesta'); });
  await pg.tap('#schermoN [data-fa="casa"]');
  await pg.waitForSelector('#p-gioca .gioca');
  await pg.tap('#p-gioca .gioca');
  await pg.waitForFunction(() => sessionStorage.getItem('tretorri.richiesta'), null, { timeout: 15000 }).catch(() => guai.push('la seconda ricerca non scrive la richiesta'));
  const seconda = await pg.evaluate(() => JSON.parse(sessionStorage.getItem('tretorri.richiesta')));
  ok(seconda && !seconda.tutorial, 'alla seconda partita la home chiede ancora il tutorial');

  await br.close(); srv.close();
  if (guai.length) { console.error(`tutorial di Tre Torri: ${guai.length} problemi\n- ${guai.join('\n- ')}`); process.exit(1); }
  console.log(`tutorial di Tre Torri: a posto (fumetti visti dopo la prima carta: ${[...visti].join(', ')})`);
});
