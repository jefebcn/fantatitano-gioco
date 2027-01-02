/* Rifà il foglio fluido di Tito, public/tre-torri/figurine/tito_fluido.webp, dal suo modello 3D: 16 fotogrammi per
   movimento, cinque direzioni (le altre tre si specchiano nel gioco). Di lato si fotografa a 62 gradi e non a 90,
   così il viso si vede. Le misure stanno in FIGURINE.fluidi.
   Uso: node scripts/figurine3d/tito.cjs [cartella dei singoli fotogrammi, facoltativa] */
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const { buildSync } = require('esbuild');

const casa = path.join(__dirname, '../..'), GRADI = [0, 38, 62, 132, 180], GESTI = ['volo', 'colpo'];
const foto = { largo: 2.3, su: 18, cy: 0.88 };

(async () => {
  const { FIGURINE } = await import('../../tre-torri/sim/config.js');
  const D = FIGURINE.fluidi.tito, cella = D.lato, n = D.colonne;
  const codice = buildSync({ entryPoints: [path.join(__dirname, 'pagina.js')], bundle: true, format: 'iife', write: false }).outputFiles[0].text;
  const srv = http.createServer((q, r) => {
    const u = q.url.split('?')[0];
    if (u === '/') return r.end('<body><script src="/p.js"></script>');
    if (u === '/p.js') return r.end(codice);
    fs.readFile(path.join(casa, 'public', u), (e, d) => { if (e) { r.writeHead(404); r.end(); } else r.end(d); });
  });
  await new Promise((ok) => srv.listen(0, ok));
  const br = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  const p = await br.newPage();
  p.on('pageerror', (e) => { console.log('errore', e.message); process.exitCode = 1; });
  await p.goto(`http://localhost:${srv.address().port}/`);
  await p.evaluate(() => window.avvia('/tre-torri/mascotte/tito.glb', 0, 1024));
  await p.evaluate(([w, h]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; window.FOGLIO = c; }, [cella * n, cella * GRADI.length * GESTI.length]);
  let riga = 0;
  for (const gesto of GESTI) for (const g of GRADI) {
    for (let k = 0; k < n; k++) {
      const d = await p.evaluate(async ([gesto, k, n, g, o, riga]) => {
        const u = window.scatta(gesto, k, n, g, o), i = new Image();
        i.src = u; await i.decode();
        window.FOGLIO.getContext('2d').drawImage(i, k * o.cella, riga * o.cella);
        return u;
      }, [gesto, k, n, g, { ...foto, cella }, riga]);
      if (process.argv[2]) { fs.mkdirSync(process.argv[2], { recursive: true }); fs.writeFileSync(path.join(process.argv[2], `${gesto}_${g}_${k}.png`), Buffer.from(d.split(',')[1], 'base64')); }
    }
    riga++;
  }
  const webp = await p.evaluate(() => window.FOGLIO.toDataURL('image/webp', 0.9));
  const esce = path.join(casa, 'public/tre-torri/figurine/tito_fluido.webp');
  fs.writeFileSync(esce, Buffer.from(webp.split(',')[1], 'base64'));
  console.log('fatto', esce, Math.round(fs.statSync(esce).size / 1024), 'KB');
  await br.close(); srv.close();
})();
