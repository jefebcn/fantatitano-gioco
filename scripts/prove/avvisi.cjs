/* Prova degli avvisi dentro il gioco (passo 4.5, parte A), nella home servita in locale:
   - la prima volta nessun avviso;
   - due buste diventate pronte mentre si era via: un avviso solo, «2 buste sono pronte!», sotto la barra in alto e
     sopra la striscia del fantasy senza coprirla; la X lo chiude; i tocchi fuori dal riquadro passano alla home;
   - una sola busta: «La busta blu è pronta!», toccandolo si va in Gioca;
   - il pallino rosso su Gioca con le buste pronte quando si guarda un'altra sezione, e non su Gioca stessa.
   Uso: npm run build && node scripts/prove/avvisi.cjs [cartella foto] */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..', 'public'), foto = process.argv[2];
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0], f = path.join(root, decodeURIComponent(u.endsWith('/') ? u + 'index.html' : u));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
});
srv.listen(0, async () => {
  const br = await chromium.launch(), guai = [], ok = (c, cosa) => { if (!c) guai.push(cosa); };
  const base = `http://localhost:${srv.address().port}`;
  try {
    const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: foto ? 2 : 1, hasTouch: true, isMobile: true });
    await ctx.addInitScript(() => { window.__nuovaServer = 'ws://127.0.0.1:9'; });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => guai.push(`errore nella pagina: ${e.message}`));
    await pg.goto(`${base}/nuova/?vetrina=0`, { waitUntil: 'load' });
    await pg.waitForFunction(() => window.__nuova && window.__nuova.stato(), null, { timeout: 30000 });
    await pg.waitForTimeout(600);
    ok(!(await pg.$('#avvisoN')), 'la prima volta c\'è un avviso');
    // due buste aperte mentre si era via, poi si torna
    const torna = (quante) => pg.evaluate((q) => {
      const S = window.__nuova.stato(), ora = Date.now();
      localStorage.setItem('tretorri.visto', String(ora - 3600000));
      S.buste = S.buste.map((b, i) => (i < q ? { tipo: 'blu', apre: ora - 60000 * (i + 1) } : null));
      window.__nuova.fantasy([{ lega: 'Titano', attiva: true, giornata: 14, scade_at: new Date(ora + 5 * 3600000).toISOString(), fatta: false }]);
      window.__nuova.rientro();
    }, quante);
    await torna(2); await pg.waitForTimeout(500);
    const m = await pg.evaluate(() => {
      const a = document.querySelector('#avvisoN'), r = a && a.querySelector('.avviso').getBoundingClientRect(), su = document.querySelector('.su').getBoundingClientRect(), f = document.querySelector('#p-gioca .fantasy');
      const rf = f && !f.hidden ? f.getBoundingClientRect() : null;
      return { quanti: document.querySelectorAll('#avvisoN').length, testo: a && a.innerText.replace(/\s+/g, ' '), sotto: r && r.top >= su.bottom, copre: !!(r && rf && r.bottom > rf.top && r.top < rf.bottom),
        passa: a && getComputedStyle(a).pointerEvents === 'none' };
    });
    ok(m.quanti === 1 && /2 buste sono pronte/i.test(m.testo), `due buste: ${JSON.stringify(m)}`);
    ok(m.sotto && !m.copre && m.passa, `posto dell'avviso: ${JSON.stringify(m)}`);
    if (foto) await pg.screenshot({ path: path.join(foto, 'avviso-due.png') });
    // un tocco accanto al riquadro arriva alla home (il tasto Classifica sta lì sotto o no, ma non lo ferma il contenitore)
    const libero = await pg.evaluate(() => { const a = document.querySelector('#avvisoN'), r = a.getBoundingClientRect(); const e = document.elementFromPoint(r.left + 2, r.bottom + 30); return !!e && !a.contains(e); });
    ok(libero, 'l\'avviso ferma i tocchi fuori dal suo riquadro');
    await pg.tap('#avvisoN .avviso-x'); await pg.waitForTimeout(400);
    ok(!(await pg.$('#avvisoN')), 'la X non chiude l\'avviso');
    // una busta sola, da un'altra sezione: il pallino su Gioca, l'avviso porta a Gioca
    await pg.tap('nav .tab[data-va="mazzo"]'); await pg.waitForTimeout(700);
    await torna(1); await pg.waitForTimeout(500);
    const t1 = await pg.evaluate(() => document.querySelector('#avvisoN').innerText.replace(/\s+/g, ' '));
    ok(/La busta blu è pronta/i.test(t1), `una busta: ${t1}`);
    ok(await pg.evaluate(() => document.querySelector('.tab[data-va="gioca"] .segno')?.textContent) === '1', 'su Gioca non c\'è il pallino con 1');
    if (foto) await pg.screenshot({ path: path.join(foto, 'avviso-una.png') });
    await pg.tap('#avvisoN .avviso-vai'); await pg.waitForTimeout(900);
    ok(await pg.evaluate(() => document.querySelector('.tab.si')?.dataset.va) === 'gioca', 'l\'avviso non porta a Gioca');
    ok(!(await pg.$('.tab[data-va="gioca"] .segno')), 'su Gioca, guardandola, resta il pallino');
  } catch (e) { guai.push(`errore: ${e.message}`); }
  await br.close(); srv.close();
  if (guai.length) { console.log('avvisi:\n- ' + guai.join('\n- ')); process.exit(1); }
  console.log('avvisi: tutto a posto (prima volta, due buste in un avviso, una busta, pallino su Gioca, X, tocchi che passano)');
});
