/* Prova della schermata d'ingresso (src/casa/ingresso.js) alle tre misure di iPhone, in un browser vero:
   compare (con ?ingresso=1), le scritte non scendono sotto i 12 punti, l'immagine del centro resta dentro lo schermo,
   «Tocca per entrare» sta sotto l'immagine, un tocco la chiude e porta alla home; senza ?ingresso=1, in un browser
   comandato da programma, non compare (così le altre prove partono dalla home come prima).
   Uso: npm run build && node scripts/prove/ingresso.cjs [cartella per le foto] */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..', 'public'), out = process.argv[2];
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(root, u === '/' ? 'index.html' : decodeURIComponent(u)); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
srv.listen(0, async () => {
  const br = await chromium.launch(); const guai = [];
  for (const [w, h] of [[667, 375], [844, 390], [932, 430]]) {
    const pg = await br.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    pg.on('pageerror', (e) => guai.push(`${w}: errore ${e.message}`));
    await pg.goto(`http://localhost:${srv.address().port}/?ingresso=1`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await pg.waitForFunction(() => window.__g && !document.querySelector('#carica'), null, { timeout: 90000 });
    await pg.waitForFunction(() => [...document.querySelectorAll('#ingresso img')].every((i) => i.complete && i.naturalWidth), null, { timeout: 30000 });
    await pg.waitForTimeout(900);
    const m = await pg.evaluate(() => {
      const r = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { l: Math.round(b.left), t: Math.round(b.top), r: Math.round(b.right), b: Math.round(b.bottom), fs: parseFloat(getComputedStyle(e).fontSize) }; };
      return { vista: !!document.querySelector('#ingresso:not(.nas)'), centro: r('.iCentro'), sopra: r('.iSopra'), tocca: r('.iTocca'), marchio: r('.iMarchio'), marchioB: r('.iMarchio b'), latoS: r('.iLato.sx b'), latoD: r('.iLato.dx b'), w: innerWidth, h: innerHeight };
    });
    console.log(w + 'x' + h, JSON.stringify(m));
    if (!m.vista) guai.push(`${w}: la schermata non si vede`);
    for (const k of ['sopra', 'tocca', 'latoS', 'latoD', 'marchioB']) if (m[k].fs < 12) guai.push(`${w}: ${k} a ${m[k].fs}px`);
    if (m.centro.l < 0 || m.centro.r > w) guai.push(`${w}: il centro esce dallo schermo`);
    if (m.sopra.b > m.centro.t + (m.centro.b - m.centro.t) * .14) guai.push(`${w}: la scritta in alto scende sul titolo`);
    if (m.tocca.t < m.centro.b - 4) guai.push(`${w}: «Tocca per entrare» sopra l'immagine`);
    if (out) await pg.screenshot({ path: `${out}/ingresso-${w}x${h}.png` });
    await pg.touchscreen.tap(w / 2, h / 2); await pg.waitForFunction(() => !document.querySelector('#ingresso'), null, { timeout: 5000 }).catch(() => {}); await pg.waitForTimeout(300);
    const dopo = await pg.evaluate(() => ({ ingresso: !!document.querySelector('#ingresso'), home: !document.querySelector('#home').classList.contains('nas') || !document.querySelector('#casa').classList.contains('nas') || !document.querySelector('#sfida').classList.contains('nas') }));
    if (dopo.ingresso || !dopo.home) guai.push(`${w}: dopo il tocco ${JSON.stringify(dopo)}`);
    if (out) await pg.screenshot({ path: `${out}/dopo-${w}x${h}.png` });
    await pg.close();
  }
  // senza ?ingresso=1, in un browser comandato da programma, la schermata non deve comparire
  const pg = await br.newPage({ viewport: { width: 844, height: 390 } });
  await pg.goto(`http://localhost:${srv.address().port}/`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await pg.waitForFunction(() => window.__g && !document.querySelector('#carica'), null, { timeout: 90000 });
  if (await pg.evaluate(() => !!document.querySelector('#ingresso'))) guai.push('nelle prove automatiche la schermata compare');
  console.log(guai.length ? 'GUAI:\n - ' + guai.join('\n - ') : 'tutto a posto');
  await br.close(); srv.close(); process.exit(guai.length ? 1 : 0);
});
