/* Attrezzo per le foto della Fase 2 (non è una prova: non entra nella CI). Rivede nel browser la partita scritta da
   mischia.mjs (/tre-torri/?rivedi), si ferma al passo della mischia e fa una foto a misura di iPhone, alla statura
   del progetto. Con STATURE si
   fa la stessa foto a più stature delle unità (per esempio STATURE=2,2.6,3.2): la statura si cambia nel file servito,
   non nel progetto, così si confrontano le misure senza toccare i valori.
   Uso: npm run build && node scripts/prove/foto-mischia.cjs <mischia.json> <cartella foto> */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..', 'public'), dati = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), out = process.argv[3];
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary' };
// senza STATURE la foto è alla statura del progetto (0 = non si tocca il file servito)
const VARIANTI = (process.env.STATURE || '0').split(',').map(Number);
let statura = 0;
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0], f = path.join(root, decodeURIComponent(u.endsWith('/') ? u + 'index.html' : u));
  fs.readFile(f, (e, d) => {
    if (e) { r.writeHead(404); return r.end(); }
    // la statura si cambia nel file servito, non nel progetto
    if (u.endsWith('/tre-torri/app.js')) {
      let t = d.toString('utf8');
      const dove = /statura:[\d.]+,/, sopra = /sopraUnita:[\d.]+,/;
      if (!dove.test(t) || !sopra.test(t)) throw new Error('nel file non trovo statura o sopraUnita: se i nomi sono cambiati, aggiornare qui');
      if (statura) d = Buffer.from(t.replace(dove, `statura:${statura},`).replace(sopra, `sopraUnita:${(statura + 0.6).toFixed(2)},`));
    }
    r.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(d);
  });
});
srv.listen(0, async () => {
  const br = await chromium.launch(), base = `http://localhost:${srv.address().port}`;
  for (const v of VARIANTI) {
    statura = v;
    const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => console.log('errore nella pagina:', e.message));
    await pg.addInitScript((r) => localStorage.setItem('tretorri.replay', JSON.stringify(r)), dati.replay);
    await pg.goto(`${base}/tre-torri/?rivedi`, { waitUntil: 'load' });
    await pg.waitForFunction(() => window.treTorri && window.treTorri.stato() && !document.querySelector('#barra-replay').hidden, null, { timeout: 120000 });
    await pg.tap('#barra-replay [data-fa="veloce"]'); await pg.tap('#barra-replay [data-fa="veloce"]');
    // al passo della mischia si ferma dalla pagina stessa, così le tre foto sono dello stesso momento
    await pg.waitForFunction((p) => { if (window.treTorri.stato().passo >= p) { document.querySelector('#barra-replay [data-fa="pausa"]').click(); return true; } return false; }, dati.passo, { polling: 'raf', timeout: 180000 });
    await pg.waitForTimeout(1200);
    const m = await pg.evaluate(() => {
      const t = window.treTorri, s = t.stato(), vista = t.vista(), S = t.VISTA.statura;
      const alte = s.unita.map((u) => { const a = vista.proietta(u.x, u.y, 0), b = vista.proietta(u.x, u.y, S); return Math.round(a[1] - b[1]); });
      return { passo: s.passo, statura: S, unita: s.unita.length, altezze: alte };
    });
    console.log(`statura ${m.statura}: passo ${m.passo}, ${m.unita} unità, altezza sullo schermo in punti: ${m.altezze.join(', ')}`);
    await pg.screenshot({ path: `${out}/mischia-statura-${String(v || m.statura).replace('.', '_')}.png` });
    await ctx.close();
  }
  await br.close(); srv.close();
});
