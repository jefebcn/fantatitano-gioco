/* Prova dei suoni base e delle Impostazioni (fase 5), in un browser vero a misura di telefono:
   - i dodici file in public/suoni ci sono, sono piccoli e il browser li decodifica;
   - nella home l'audio si sblocca al primo tocco, i pulsanti fanno il «tic», lo stesso effetto non riparte prima
     di SUONI.attesa e quando la pagina non si vede l'audio si sospende (al ritorno riprende);
   - l'ingranaggio in alto apre Impostazioni: l'interruttore dell'audio spegne e riaccende e la scelta resta nel
     telefono (riaprendo la pagina è ancora spenta, e da spento non parte niente);
   - Privacy si legge dentro il pannello, solo come testo (niente immagini, script o attributi della pagina letta),
     Indietro torna a Impostazioni; se la pagina non si legge resta il collegamento; la home non cambia indirizzo;
   - nella partita contro il bot (?prova) si sentono gli schieramenti e i colpi.
   Uso: npm run build && node scripts/prove/suoni.cjs */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..', 'public');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0], f = path.join(root, decodeURIComponent(u.endsWith('/') ? u + 'index.html' : u));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
});
const EFFETTI = ['schiera', 'colpo', 'freccia', 'torre', 'crollo', 'cura', 'busta', 'vittoria', 'sconfitta', 'tocco', 'fischio', 'fischio-fine'];
// una pagina privacy finta, con cose che non devono passare
const PRIVACY = `<!DOCTYPE html><html><head><script>window.__dalLegale = 1</script><style>body{color:red}</style></head><body>
  <header><img src="x" onerror="alert(1)">Fantatitano</header>
  <main class="a-body"><section class="group"><h3 onclick="alert(2)">Chi risponde dei tuoi dati</h3>
  <div class="a-card testo"><p>Titolare: <b>Fantatitano</b>.</p><p>Il gioco <a href="javascript:alert(3)">Tre Torri</a> salva i progressi.</p>
  <img src="y" onerror="alert(4)"><script>alert(5)</script></div></section></main></body></html>`;

srv.listen(0, async () => {
  const br = await chromium.launch(), guai = [], ok = (c, cosa) => { if (!c) guai.push(cosa); };
  const base = `http://localhost:${srv.address().port}`;
  try {
    // 1. i file
    for (const n of EFFETTI) {
      const f = path.join(root, 'suoni', `${n}.mp3`);
      ok(fs.existsSync(f), `manca suoni/${n}.mp3`);
      if (fs.existsSync(f)) ok(fs.statSync(f).size < 30 * 1024, `suoni/${n}.mp3 pesa più di 30 KB`);
    }
    const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    await ctx.route('https://fantatitano.site/privacy.html', (r) => r.fulfill({ contentType: 'text/html', body: PRIVACY, headers: { 'Access-Control-Allow-Origin': '*' } }));
    await ctx.route('https://fantatitano.site/termini.html', (r) => r.abort());
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => guai.push(`errore nella pagina: ${e.message}`));
    pg.on('dialog', (d) => { guai.push('un testo della pagina letta è diventato codice'); d.dismiss(); });
    await pg.goto(`${base}/nuova/?vetrina=0`, { waitUntil: 'load' });
    await pg.waitForFunction(() => window.__nuova && window.__nuova.stato() && window.__suoni, null, { timeout: 30000 });
    await pg.waitForTimeout(1200);
    const indirizzo = pg.url();

    // 2. l'audio si sblocca al primo tocco e i file si decodificano
    ok(await pg.evaluate(() => window.__suoni.stato()) === 'nessuno', 'l\'audio parte prima di un tocco');
    await pg.tap('.su [data-impostazioni]');
    await pg.waitForFunction(() => window.__suoni.stato() === 'running' && window.__suoni.pronti() === 12, null, { timeout: 15000 }).catch(() => {});
    ok(await pg.evaluate(() => window.__suoni.stato()) === 'running', `dopo il tocco l'audio è «${await pg.evaluate(() => window.__suoni.stato())}»`);
    ok(await pg.evaluate(() => window.__suoni.pronti()) === 12, `suoni decodificati: ${await pg.evaluate(() => window.__suoni.pronti())} su 12`);

    // 3. lo stesso effetto non riparte subito, un altro sì; dopo l'attesa riparte
    const due = await pg.evaluate(async () => {
      const S = window.__suoni, a = S.suona('colpo'), b = S.suona('colpo'), c = S.suona('freccia');
      await new Promise((f) => setTimeout(f, 160));
      return [a, b, c, S.suona('colpo')];
    });
    ok(JSON.stringify(due) === '[true,false,true,true]', `attesa tra due colpi: ${JSON.stringify(due)}`);

    // 4. la pagina che non si vede tace subito
    await pg.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
    await pg.waitForTimeout(200);
    ok(await pg.evaluate(() => window.__suoni.stato()) === 'suspended', 'in sottofondo l\'audio non si sospende');
    ok(await pg.evaluate(() => window.__suoni.suona('busta')) === false, 'in sottofondo parte un suono');
    await pg.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
    await pg.waitForTimeout(300);
    ok(await pg.evaluate(() => window.__suoni.stato()) === 'running', 'al ritorno l\'audio non riprende');

    // 5. Impostazioni: l'interruttore
    ok(/Impostazioni/i.test(await pg.innerText('#finestraN')), `l'ingranaggio non apre Impostazioni: «${(await pg.innerText('#finestraN')).slice(0, 80)}»`);
    ok(await pg.getAttribute('.fin [data-fa="audio"]', 'aria-checked') === 'true', 'l\'audio non è acceso di partenza');
    await pg.tap('.fin [data-fa="audio"]'); await pg.waitForTimeout(200);
    ok(await pg.getAttribute('.fin [data-fa="audio"]', 'aria-checked') === 'false', 'l\'interruttore non si spegne');
    ok(await pg.evaluate(() => localStorage.getItem('tretorri.audio')) === '0', 'la scelta non resta nel telefono');
    ok(await pg.evaluate(() => window.__suoni.suona('vittoria')) === false, 'da spento parte un suono');
    await pg.tap('.fin [data-fa="audio"]'); await pg.waitForTimeout(300);
    ok(await pg.evaluate(() => localStorage.getItem('tretorri.audio')) === '1', 'riaccendere non resta nel telefono');
    ok(await pg.evaluate(() => window.__suoni.suona('vittoria')) === true, 'riacceso non suona');

    // 6. Privacy dentro il pannello, solo testo
    await pg.tap('.fin [data-fa="privacy"]');
    await pg.waitForFunction(() => /Chi risponde/.test((document.querySelector('.fin .legale') || {}).textContent || ''), null, { timeout: 8000 }).catch(() => {});
    const leg = await pg.evaluate(() => {
      const l = document.querySelector('.fin .legale');
      return l && { testo: l.textContent, brutte: l.querySelectorAll('img,script,style,a,[onclick],[onerror],[href]').length, dal: window.__dalLegale || 0 };
    });
    ok(leg && /Chi risponde dei tuoi dati/.test(leg.testo) && /Tre Torri salva/.test(leg.testo), `la privacy non si legge nel pannello: ${JSON.stringify(leg)}`);
    ok(leg && leg.brutte === 0 && leg.dal === 0 && !/Fantatitano<\/header>|color:red/.test(leg.testo), `dalla pagina letta passa altro oltre al testo: ${JSON.stringify(leg)}`);
    await pg.tap('.fin [data-fa="indietro"]'); await pg.waitForTimeout(200);
    ok(/Effetti sonori/.test(await pg.innerText('.fin')), 'Indietro non torna a Impostazioni');
    // termini non si legge (rete giù): resta il collegamento
    await pg.tap('.fin [data-fa="termini"]'); await pg.waitForTimeout(1200);
    ok(await pg.getAttribute('.fin .legale a', 'href') === 'https://fantatitano.site/termini.html', 'senza rete non resta il collegamento ai termini');
    ok(pg.url() === indirizzo, `la home ha cambiato indirizzo: ${pg.url()}`);
    await pg.tap('.fin [data-chiudi]');

    // 7. la scelta spenta resta riaprendo la pagina
    await pg.evaluate(() => localStorage.setItem('tretorri.audio', '0'));
    await pg.reload({ waitUntil: 'load' });
    await pg.waitForFunction(() => window.__suoni, null, { timeout: 30000 });
    await pg.tap('.su [data-impostazioni]'); await pg.waitForTimeout(300);
    ok(await pg.getAttribute('.fin [data-fa="audio"]', 'aria-checked') === 'false', 'riaprendo la pagina l\'audio si è riacceso');
    ok(await pg.evaluate(() => window.__suoni.stato()) === 'nessuno', 'da spento l\'audio parte lo stesso al tocco');
    await pg.close();

    // 8. la partita contro il bot: schieramenti e colpi
    const p2 = await ctx.newPage();
    p2.on('pageerror', (e) => guai.push(`errore nella partita: ${e.message}`));
    await p2.goto(`${base}/tre-torri/?prova`, { waitUntil: 'load' });
    await p2.evaluate(() => localStorage.setItem('tretorri.audio', '1'));
    await p2.tap('#gioca');
    /* La partita va avanti coi fotogrammi: su una macchina lenta (la CI) in un minuto vero passa molto meno partita.
       Si aspetta quindi la partita, non l'orologio: fino ai suoni o al passo 1800 (90 secondi di gioco), con un
       tetto largo di tempo vero. */
    await p2.waitForFunction(() => {
      const su = window.__suoni, s = window.treTorri && window.treTorri.stato();
      const sentiti = su && su.suonati.some((n) => n === 'schiera') && su.suonati.some((n) => n === 'colpo' || n === 'freccia' || n === 'torre');
      return sentiti || (s && (s.passo >= 1800 || s.fase === 'fine'));
    }, null, { timeout: 300000, polling: 500 }).catch(() => {});
    const sentiti = await p2.evaluate(() => (window.__suoni ? [...new Set(window.__suoni.suonati)] : []));
    const passo = await p2.evaluate(() => (window.treTorri && window.treTorri.stato() ? window.treTorri.stato().passo : -1));
    ok(sentiti.includes('schiera') && sentiti.some((n) => ['colpo', 'freccia', 'torre'].includes(n)), `in partita, fino al passo ${passo}, si è sentito solo: ${JSON.stringify(sentiti)}`);
  } catch (e) { guai.push(`la prova si è fermata: ${e.message}`); }
  await br.close(); srv.close();
  if (guai.length) { console.log(guai.map((g) => `✗ ${g}`).join('\n')); console.log(`suoni: ${guai.length} problemi`); process.exit(1); }
  console.log('suoni: tutto a posto (file, sblocco, attesa, sottofondo, Impostazioni, privacy nel pannello, partita)');
});
