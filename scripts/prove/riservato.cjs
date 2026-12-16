/* Prova del gioco dentro Fantatitano riservato al proprietario (Alex, 16/12): il sito servito sotto /gioco/, come
   fantatitano.site/gioco/, con l'account dell'app finto (account.js sostituito).
   - senza accesso all'app: «Accesso riservato» sopra tutto, col tasto per Fantatitano;
   - con l'accesso di chi non è il proprietario: lo stesso;
   - col proprietario: il velo sparisce, GIOCA porta alla partita e la partita si apre;
   - la partita aperta da sola (senza il controllo della home) torna alla home;
   - fuori da /gioco/ (il sito di prova) il gioco resta aperto come prima.
   Uso: npm run build && node scripts/prove/riservato.cjs */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..', 'public');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0].replace(/^\/gioco/, ''), f = path.join(root, decodeURIComponent(u.endsWith('/') ? u + 'index.html' : u));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
});
srv.listen(0, async () => {
  const br = await chromium.launch(), guai = [], ok = (c, cosa) => { if (!c) guai.push(cosa); };
  const base = `http://localhost:${srv.address().port}`;
  // proprietario: null vuol dire nessun accesso all'app, false o true accesso fatto con quella risposta di is_owner
  const pagina = async (proprietario) => {
    const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    await ctx.addInitScript((p) => {
      window.__nuovaServer = 'ws://127.0.0.1:9';
      if (p !== null) localStorage.setItem('sb-nskgzpbcssnpfuxmbepa-auth-token', '{"finto":true}');
      window.__proprietarioFinto = p;
    }, proprietario);
    await ctx.route('**/nuova/account.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: `window.__account = {
      avvia: async () => ({ id: 'u1', nome: 'Alex' }), carica: async () => null, salva: async () => ({ ok: true }),
      fantasy: async () => [], proprietario: async () => window.__proprietarioFinto === true };` }));
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => guai.push(`errore nella pagina: ${e.message}`));
    return pg;
  };
  const velo = (pg) => pg.evaluate(() => { const v = document.getElementById('riservatoN'); return v ? v.innerText.replace(/\s+/g, ' ') : null; });
  try {
    // 1. senza accesso
    const a = await pagina(null);
    await a.goto(`${base}/gioco/nuova/?vetrina=0`, { waitUntil: 'load' });
    await a.waitForTimeout(2000);
    const v1 = await velo(a);
    ok(v1 && /Accesso riservato/i.test(v1) && /Vai a Fantatitano/.test(v1), `senza accesso: ${v1}`);
    ok(await a.evaluate(() => document.querySelector('#riservatoN a').href) === 'https://fantatitano.site/', 'il tasto non porta a Fantatitano');
    // 2. accesso di un altro
    const b = await pagina(false);
    await b.goto(`${base}/gioco/nuova/?vetrina=0`, { waitUntil: 'load' });
    await b.waitForTimeout(2000);
    const v2 = await velo(b);
    ok(v2 && /solo il proprietario/.test(v2), `accesso non proprietario: ${v2}`);
    // 3. il proprietario: si gioca
    const c = await pagina(true);
    await c.goto(`${base}/gioco/nuova/?vetrina=0`, { waitUntil: 'load' });
    await c.waitForFunction(() => !document.getElementById('riservatoN'), null, { timeout: 15000 }).catch(() => guai.push('il proprietario non entra'));
    await c.tap('#p-gioca .gioca');
    await c.waitForURL('**/gioco/tre-torri/**', { timeout: 20000 });
    await c.waitForFunction(() => window.treTorri && window.treTorri.stato(), null, { timeout: 90000 }).catch(() => guai.push('il proprietario non arriva in partita'));
    // 4. la partita aperta da sola torna alla home
    const d = await pagina(null);
    await d.goto(`${base}/gioco/tre-torri/?prova`, { waitUntil: 'load' });
    await d.waitForURL('**/gioco/nuova/**', { timeout: 15000 }).catch(() => guai.push(`la partita senza controllo resta aperta (${d.url()})`));
    // 5. fuori da /gioco/ resta tutto aperto
    const e = await pagina(null);
    await e.goto(`${base}/nuova/?vetrina=0`, { waitUntil: 'load' });
    await e.waitForTimeout(1500);
    ok(!(await velo(e)), 'il sito di prova è chiuso');
  } catch (err) {
    guai.push('la prova si è fermata: ' + err.message);
  }
  await br.close(); srv.close();
  if (guai.length) { console.log('✗ ' + guai.join('\n✗ ')); process.exit(1); }
  console.log('gioco riservato dentro Fantatitano: a posto (senza accesso, non proprietario, proprietario, partita da sola, sito di prova)');
  process.exit(0);
});
