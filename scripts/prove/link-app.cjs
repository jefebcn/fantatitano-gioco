/* Prova dei link toccati fuori dall'app per iPhone (Alex, 17/12: la sfida mandata da un amico apriva l'app ma non la
   partita). Nell'app un link di fantatitano.site arriva come «appUrlOpen» di Capacitor: qui Capacitor è finto.
   - nella home: il link della sfida porta alla sfida («… ti sfida»);
   - un link di un altro sito non si segue;
   - un link arrivato durante la partita aspetta nella scheda e lo segue la home appena ci si torna.
   Uso: npm run build && node scripts/prove/link-app.cjs */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..', 'public');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0], f = path.join(root, decodeURIComponent(u.endsWith('/') ? u + 'index.html' : u));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
});
// Capacitor finto: il plugin App tiene da parte chi ascolta «appUrlOpen», la prova poi gli passa il link
const CAPACITOR = `window.Capacitor = { Plugins: { App: { addListener: (ev, fn) => { if (ev === 'appUrlOpen') window.__apriLink = fn; return Promise.resolve({ remove() {} }); } } } };`;
srv.listen(0, async () => {
  const br = await chromium.launch(), guai = [], ok = (c, cosa) => { if (!c) guai.push(cosa); };
  const base = `http://localhost:${srv.address().port}`, sfida = `${base}/nuova/?sfida=prova123456&da=Bruno`;
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await ctx.addInitScript((c) => { window.__nuovaServer = 'ws://127.0.0.1:9'; (0, eval)(c); }, CAPACITOR);
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => guai.push(`errore nella pagina: ${e.message}`));
  const sfidaVista = () => pg.evaluate(() => { const f = document.querySelector('#finestraN'); return f && !f.classList.contains('nas') ? f.innerText : ''; });
  try {
    // 1. nella home, il link della sfida arriva dall'app
    await pg.goto(`${base}/nuova/?vetrina=0`, { waitUntil: 'load' });
    await pg.waitForFunction(() => typeof window.__apriLink === 'function', null, { timeout: 15000 }).catch(() => guai.push('la home non ascolta i link dell\'app'));
    // 2. un link di un altro sito: niente
    await pg.evaluate(() => window.__apriLink({ url: 'https://altro.example/nuova/?sfida=x' }));
    await pg.waitForTimeout(500);
    ok(new URL(pg.url()).host === new URL(base).host, `segue un link di un altro sito: ${pg.url()}`);
    await Promise.all([pg.waitForNavigation({ timeout: 15000 }), pg.evaluate((u) => window.__apriLink({ url: u }), sfida)]).catch(() => guai.push('il link della sfida non porta da nessuna parte'));
    await pg.waitForFunction(() => /ti sfida/i.test((document.querySelector('#finestraN') || {}).innerText || ''), null, { timeout: 15000 }).catch(() => {});
    ok(/Bruno ti sfida/i.test(await sfidaVista()), `la sfida non si apre: «${await sfidaVista()}»`);
    // 3. il link arrivato durante la partita: la home lo segue appena ci si torna
    await pg.evaluate((u) => { sessionStorage.setItem('tretorri.linkApp', JSON.stringify(u)); }, sfida.replace('Bruno', 'Carla'));
    await pg.goto(`${base}/nuova/?vetrina=0`, { waitUntil: 'load' });
    await pg.waitForFunction(() => /Carla ti sfida/i.test((document.querySelector('#finestraN') || {}).innerText || ''), null, { timeout: 20000 }).catch(() => {});
    ok(/Carla ti sfida/i.test(await sfidaVista()), `il link arrivato in partita non si segue: «${await sfidaVista()}»`);
    ok(await pg.evaluate(() => sessionStorage.getItem('tretorri.linkApp')) === null, 'il link in attesa resta: si seguirebbe due volte');
  } catch (e) { guai.push(`la prova si è fermata: ${e.message}`); }
  await br.close(); srv.close();
  if (guai.length) { console.log(guai.map((g) => `✗ ${g}`).join('\n')); console.log(`link dell'app: ${guai.length} problemi`); process.exit(1); }
  console.log('link dell\'app: tutto a posto (la sfida dal link porta alla sfida, niente link di altri siti, il link arrivato in partita si segue dopo)');
});
