/* Prova della ricerca dell'avversario dalla home con la sala vera (server acceso in locale con npx wrangler dev in
   server/, lo accende la prova se non gli si dà un indirizzo):
   - due giocatori (non più alle prime partite) toccano GIOCA quasi insieme: la sala li mette insieme, ognuno vede il
     nome vero dell'altro e la richiesta per la partita ha il codice della stessa stanza;
   - la partita è in diretta (niente bot): uno esce dalla pausa, tutti e due tornano alla home con la fine partita,
     uno ha vinto e l'altro ha perso, e da nessuna parte si legge la parola «bot»;
   - chi cerca da solo, dopo DIRETTA.cerca, gioca col bot: nome inventato, niente stanza, senza la parola «bot»;
   - se l'avversario trovato non entra mai nella stanza, dopo DIRETTA.partenza la pagina gioca col bot;
   - nessuna pagina dà errori.
   Uso: npm run build && node scripts/prove/ricerca-diretta.cjs [ws://indirizzo del server | -] */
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
    // una home con un giocatore che ha già vinto una partita (niente bot gentile delle prime partite)
    const pagina = async (nome) => {
      const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
      await ctx.addInitScript((u) => { window.__nuovaServer = u; }, sv.url);
      const pg = await ctx.newPage();
      pg.on('pageerror', (e) => guai.push(`${nome}: errore nella pagina: ${e.message}`));
      pg.on('dialog', (d) => d.accept());
      await pg.goto(`${base}/nuova/?vetrina=0`, { waitUntil: 'load' });
      await pg.waitForSelector('#p-gioca .gioca');
      await pg.evaluate((n) => { const S = window.__nuova.stato(); S.nome = n; S.partite.vittorie = 1; }, nome);
      return pg;
    };
    const senzaBot = async (pg, dove) => ok(!/\bbot\b/i.test(await pg.evaluate(() => document.body.innerText)), `la parola «bot» si legge ${dove}`);

    // 1. due giocatori si trovano
    const a = await pagina('Anna'), b = await pagina('Bruno');
    await a.tap('#p-gioca .gioca');
    await a.waitForTimeout(800);
    await b.tap('#p-gioca .gioca');
    const trovato = (pg) => pg.waitForSelector('#schermoN .ricerca.trovato', { timeout: 15000 }).then(() => pg.evaluate(() => ({
      nome: document.querySelector('.lato.suo b').textContent, r: JSON.parse(sessionStorage.getItem('tretorri.richiesta')) })));
    const [ta, tb] = await Promise.all([trovato(a), trovato(b)]);
    ok(ta.nome === 'Bruno' && tb.nome === 'Anna', `i nomi veri: ${ta.nome} / ${tb.nome}`);
    ok(ta.r.diretta && tb.r.diretta && ta.r.diretta.stanza === tb.r.diretta.stanza, `la stessa stanza: ${JSON.stringify([ta.r.diretta, tb.r.diretta])}`);
    ok(ta.r.avversario.nome === 'Bruno' && !ta.r.tutorial, 'la richiesta ha il nome vero e niente tutorial');
    await senzaBot(a, 'nella ricerca');
    // la partita in diretta
    const inPartita = (pg) => pg.waitForFunction(() => window.treTorri && window.treTorri.diretta() && window.treTorri.stato() && document.querySelector('#schermo').hidden, null, { timeout: 90000 });
    await Promise.all([inPartita(a), inPartita(b)]);
    const lati = await Promise.all([a, b].map((pg) => pg.evaluate(() => [window.treTorri.lato(), window.treTorri.nomeBot()])));
    ok(lati[0][0] !== lati[1][0] && lati[0][1] === 'Bruno' && lati[1][1] === 'Anna', `lati e nomi in partita: ${JSON.stringify(lati)}`);
    await a.waitForTimeout(4000);
    // Bruno esce dalla pausa: perde, Anna vince; tutti e due tornano alla home
    await b.click('#pausa');
    await b.click('#esci-partita [data-fa="esci"]');
    const fine = (pg) => pg.waitForSelector('#schermoN .fine', { timeout: 60000 }).then(() => pg.evaluate(() => ({ classi: document.querySelector('#schermoN .fine').className, testo: document.querySelector('#schermoN .fine').innerText.replace(/\s+/g, ' '), partite: window.__nuova.stato().partite })));
    const [fa, fb] = await Promise.all([fine(a), fine(b)]);
    ok(/vittoria/.test(fa.classi) && /sconfitta/.test(fb.classi), `fine partita: ${fa.classi} / ${fb.classi}`);
    ok(fa.testo.includes('BRUNO') || fa.testo.includes('Bruno'), `la fine partita di Anna non dice contro chi: «${fa.testo}»`);
    ok(fa.partite.vittorie === 2 && fb.partite.sconfitte === 1, `statistiche: ${JSON.stringify([fa.partite, fb.partite])}`);
    await senzaBot(a, 'nella fine partita');

    // 2. chi cerca da solo gioca col bot, che non si dichiara
    const c = await pagina('Carla');
    const quando = Date.now();
    await c.tap('#p-gioca .gioca');
    const tc = await trovato(c);
    const dopo = Date.now() - quando;
    ok(!tc.r.diretta && tc.r.livelloBot !== 'primo' && tc.nome === tc.r.avversario.nome, `da sola: ${JSON.stringify(tc)}`);
    ok(dopo > 3000 && dopo < 9000, `da sola il bot arriva dopo ${dopo} millesimi`);
    await senzaBot(c, 'nella ricerca col bot');
    // 3. l'avversario trovato non arriva mai nella stanza: dopo DIRETTA.partenza si gioca col bot, contro lo stesso nome
    const d = await pagina('Dario');
    await d.evaluate((u) => sessionStorage.setItem('tretorri.richiesta', JSON.stringify({ versione: 1, seed: 4242, mazzo: window.__nuova.stato().mazzi[0],
      livelloBot: 'medio', avversario: { nome: 'Fantasma' }, giocatore: { nome: 'Dario', livello: 1, coppe: 50 }, ritorno: '/nuova/', diretta: { stanza: 'nessuno-' + Date.now(), server: u } })), sv.url);
    await d.goto(`${base}/tre-torri/`);
    await d.waitForFunction(() => window.treTorri && window.treTorri.stato() && !window.treTorri.diretta() && document.querySelector('#schermo').hidden, null, { timeout: 60000 });
    ok(await d.evaluate(() => window.treTorri.nomeBot()) === 'Fantasma', 'senza avversario il bot gioca col nome trovato');
    console.log(JSON.stringify({ stanza: ta.r.diretta.stanza, fine: [fa.testo.slice(0, 40), fb.testo.slice(0, 40)], soloDopo: dopo, bot: tc.nome }));
  } catch (e) {
    guai.push('la prova si è fermata: ' + e.message);
  } finally {
    if (br) await br.close();
    if (sv) sv.ferma();
    srv.close();
  }
  if (guai.length) { console.log('✗ ' + guai.join('\n✗ ')); process.exit(1); }
  console.log('ricerca dalla home: a posto (due giocatori si trovano e giocano in diretta, chi è solo gioca col bot)');
  process.exit(0);
});
