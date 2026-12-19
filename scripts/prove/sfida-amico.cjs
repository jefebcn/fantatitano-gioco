/* Prova della sfida a un amico col link (passo 4.1), con la home vera e il server acceso in locale (npx wrangler dev in
   server/, lo accende la prova se non gli si dà un indirizzo):
   - Anna tocca Amico e «Manda il link»: il foglio di condivisione (finto) riceve …/nuova/?sfida=<codice>&da=Anna e
     Anna entra nella partita ad aspettare il suo amico;
   - Bruno apre il link: vede «Anna ti sfida!», accetta, e giocano in diretta coi nomi veri;
   - è un'amichevole: coppe, monete, buste e statistiche non cambiano; la fine partita ha «Rivincita», che porta
     tutti e due nella stanza dopo (codice-2);
   - senza foglio di condivisione il link si copia e si vede; mentre si aspetta, Annulla torna alla home;
   - chi apre un link annullato o scaduto vede subito «Sfida scaduta» col tasto Home; il nome nel link è solo testo,
     al massimo DIRETTA.nome lettere;
   - nessuna pagina dà errori.
   Uso: npm run build && node scripts/prove/sfida-amico.cjs [ws://indirizzo del server | -] */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const root = path.join(__dirname, '..', '..', 'public');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const arg = process.argv[2] && process.argv[2] !== '-' ? process.argv[2] : null;

const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0], f = path.join(root, decodeURIComponent(u.endsWith('/') ? u + 'index.html' : u));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
});

// il server delle partite: quello dato, o uno acceso qui con wrangler dev su una porta libera
function server() {
  if (arg) return Promise.resolve({ url: arg, ferma: () => {} });
  const porta = 8700 + Math.floor(Math.random() * 200);
  const p = spawn('npx', ['wrangler', 'dev', '--port', String(porta), '--ip', '127.0.0.1'], { cwd: path.join(__dirname, '..', '..', 'server'), stdio: ['ignore', 'pipe', 'pipe'] });
  return new Promise((pronto, no) => {
    let testo = '';
    const leggi = (d) => { testo += d; if (/Ready on/.test(testo)) pronto({ url: `ws://127.0.0.1:${porta}`, ferma: () => p.kill() }); };
    p.stdout.on('data', leggi); p.stderr.on('data', leggi);
    p.on('exit', () => no(new Error('wrangler dev non parte:\n' + testo)));
    setTimeout(() => no(new Error('wrangler dev non risponde:\n' + testo)), 90000);
  });
}

srv.listen(0, async () => {
  const guai = [], ok = (c, cosa) => { if (!c) guai.push(cosa); };
  const base = `http://localhost:${srv.address().port}`;
  let sv = null, br = null;
  try {
    sv = await server();
    br = await chromium.launch();
    // una home; con «condividi» il foglio di condivisione del telefono è finto e si tiene il link mandato
    const pagina = async (nome, condividi) => {
      const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
      await ctx.addInitScript(([u, c]) => {
        window.__nuovaServer = u;
        if (c) navigator.share = (d) => { localStorage.setItem('prova.link', d.url); return Promise.resolve(); };
        else { try { delete Navigator.prototype.share; } catch { /* non c'era */ } navigator.share = undefined; }
      }, [sv.url, condividi]);
      const pg = await ctx.newPage();
      pg.on('pageerror', (e) => guai.push(`${nome}: errore nella pagina: ${e.message}`));
      await pg.goto(`${base}/nuova/?vetrina=0`, { waitUntil: 'load' });
      await pg.waitForSelector('#p-gioca .gioca');
      await pg.evaluate((n) => { const S = window.__nuova.stato(); S.nome = n; S.partite.vittorie = 1; S.coppe = 120; }, nome);
      return pg;
    };
    const conti = (pg) => pg.evaluate(() => { const S = window.__nuova.stato(); return { coppe: S.coppe, monete: S.monete, partite: { ...S.partite }, buste: S.buste.filter(Boolean).length }; });
    const inPartita = (pg) => pg.waitForFunction(() => window.treTorri && window.treTorri.diretta() && window.treTorri.stato() && document.querySelector('#schermo').hidden, null, { timeout: 90000 });
    const fine = (pg) => pg.waitForSelector('#schermoN .fine', { timeout: 60000 }).then(() => pg.evaluate(() => document.querySelector('#schermoN .fine').innerText.replace(/\s+/g, ' ')));
    const esce = async (pg) => { await pg.click('#pausa'); await pg.click('#esci-partita [data-fa="esci"]'); };

    // 1. Anna manda il link (foglio di condivisione) ed entra ad aspettare
    const a = await pagina('Anna', true);
    const primaA = await conti(a);
    await a.tap('#p-gioca [data-fa="amico"]');
    await a.tap('#finestraN [data-fa="manda"]');
    await a.waitForURL('**/tre-torri/**', { timeout: 20000 });
    await a.waitForFunction(() => /Aspetto il tuo amico/.test(document.getElementById('schermo').textContent), null, { timeout: 60000 });
    const link = await a.evaluate(() => localStorage.getItem('prova.link'));
    ok(/\/nuova\/\?sfida=a[a-z0-9]+&da=Anna$/.test(new URL(link).pathname + new URL(link).search), `il link della sfida: ${link}`);
    // 2. Bruno apre il link: vede chi lo sfida, accetta e giocano
    const b = await pagina('Bruno', true);
    await b.goto(link.replace(/^https?:\/\/[^/]+/, base), { waitUntil: 'load' });
    await b.waitForSelector('#finestraN [data-fa="accetta"]', { timeout: 20000 });
    // la pagina è stata ricaricata dal link: nome e coppe di Bruno si rimettono prima di accettare
    await b.evaluate(() => { const S = window.__nuova.stato(); S.nome = 'Bruno'; S.partite.vittorie = 1; S.coppe = 120; });
    const primaB = await conti(b);
    ok(/Anna ti sfida/.test(await b.textContent('#finestraN')), 'chi apre il link vede chi lo sfida');
    ok(!/sfida=/.test(await b.evaluate(() => location.search)), 'il codice resta nell\'indirizzo');
    await b.tap('#finestraN [data-fa="accetta"]');
    await Promise.all([inPartita(a), inPartita(b)]);
    const nomi = await Promise.all([a, b].map((pg) => pg.evaluate(() => window.treTorri.nomeBot())));
    ok(nomi[0] === 'Bruno' && nomi[1] === 'Anna', `nomi in partita: ${nomi}`);
    await a.waitForTimeout(3000);
    await esce(b);
    const [fa, fb] = await Promise.all([fine(a), fine(b)]);
    ok(/HAI VINTO/i.test(fa) && /BRUNO/i.test(fa) && /HAI PERSO/i.test(fb) && /ANNA/i.test(fb), `fine partita: «${fa}» / «${fb}»`);
    ok(/Amichevole/.test(fa) && /Rivincita/i.test(fa), `fine partita amichevole con Rivincita: «${fa}»`);
    const [dopoA, dopoB] = await Promise.all([conti(a), conti(b)]);
    ok(JSON.stringify(dopoA) === JSON.stringify(primaA) && JSON.stringify(dopoB) === JSON.stringify(primaB), `l'amichevole ha cambiato coppe o premi: ${JSON.stringify([primaA, dopoA, primaB, dopoB])}`);
    // 3. la rivincita: tutti e due la toccano e si ritrovano nella stanza dopo
    await a.tap('#schermoN [data-fa="rivincita"]');
    await b.tap('#schermoN [data-fa="rivincita"]');
    await Promise.all([inPartita(a), inPartita(b)]);
    const stanze = await Promise.all([a, b].map((pg) => pg.evaluate(() => JSON.parse(sessionStorage.getItem('tretorri.richiesta')).diretta.stanza)));
    ok(stanze[0] === stanze[1] && /-2$/.test(stanze[0]), `la rivincita nella stessa stanza: ${stanze}`);
    await a.waitForTimeout(2000);
    await esce(a);
    const [ra, rb] = await Promise.all([fine(a), fine(b)]);
    ok(/HAI PERSO/i.test(ra) && /HAI VINTO/i.test(rb), `rivincita: «${ra}» / «${rb}»`);
    // 4. senza foglio di condivisione il link si copia e si vede; Annulla mentre si aspetta torna alla home
    const c = await pagina('Carla', false);
    await c.tap('#p-gioca [data-fa="amico"]');
    await c.tap('#finestraN [data-fa="manda"]');
    await c.waitForSelector('#finestraN .link-sfida', { timeout: 10000 });
    ok(/sfida=a[a-z0-9]+&da=Carla/.test(await c.textContent('#finestraN .link-sfida')), 'senza condivisione il link non si vede');
    await c.tap('#finestraN [data-fa="entra"]');
    await c.waitForURL('**/tre-torri/**', { timeout: 20000 });
    await c.waitForSelector('#a-casa', { timeout: 60000 });
    await c.click('#a-casa');
    await c.waitForURL('**/nuova/**', { timeout: 20000 });
    // 5. il link di Carla, che ha annullato: chi lo apre vede subito «Sfida scaduta», senza aspettare
    const linkC = (await c.evaluate(() => JSON.parse(sessionStorage.getItem('tretorri.richiesta')))).diretta.stanza;
    const d = await pagina('Dario', true);
    await d.goto(`${base}/nuova/?vetrina=0&sfida=${linkC}&da=Carla`, { waitUntil: 'load' });
    await d.tap('#finestraN [data-fa="accetta"]');
    await d.waitForURL('**/tre-torri/**', { timeout: 20000 });
    await d.waitForFunction(() => /Sfida scaduta/.test(document.getElementById('schermo').textContent), null, { timeout: 15000 })
      .catch(() => guai.push('il link annullato non dice «Sfida scaduta»'));
    await d.click('#a-casa');
    await d.waitForURL('**/nuova/**', { timeout: 20000 });
    // 6. un link mai creato (o di una stanza già chiusa e sparita): lo stesso, subito
    await d.goto(`${base}/nuova/?vetrina=0&sfida=amaiesistito&da=X`, { waitUntil: 'load' });
    await d.tap('#finestraN [data-fa="accetta"]');
    await d.waitForFunction(() => document.getElementById('schermo') && /Sfida scaduta/.test(document.getElementById('schermo').textContent), null, { timeout: 30000 })
      .catch(() => guai.push('un link scaduto non dice «Sfida scaduta»'));
    // 7. il nome nel link è solo testo, e non troppo lungo
    await d.goto(`${base}/nuova/?vetrina=0&sfida=abcdefghijkl&da=${encodeURIComponent('<img src=x onerror=alert(1)>Mario Rossi Bianchi Verdi')}`, { waitUntil: 'load' });
    await d.waitForSelector('#finestraN h2');
    const titolo = await d.evaluate(() => ({ testo: document.querySelector('#finestraN h2').textContent, img: !!document.querySelector('#finestraN img') }));
    ok(!titolo.img && !/[<>]/.test(titolo.testo) && titolo.testo.length <= 18 + ' ti sfida!'.length, `il nome nel link: «${titolo.testo}»`);
    console.log(JSON.stringify({ link, rivincita: stanze[0], titolo: titolo.testo }));
  } catch (e) {
    guai.push('la prova si è fermata: ' + e.message);
  } finally {
    if (br) await br.close();
    if (sv) sv.ferma();
    srv.close();
  }
  if (guai.length) { console.log('✗ ' + guai.join('\n✗ ')); process.exit(1); }
  console.log('sfida a un amico: a posto (link, chi è sfidato vede chi lo sfida, partita in diretta amichevole, rivincita, link copiato)');
  process.exit(0);
});
