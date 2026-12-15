/* Prova della partita in diretta nella pagina vera, con due browser (due telefoni) e il server delle partite acceso
   in locale (npx wrangler dev in server/, lo accende la prova se non gli si dà un indirizzo).
   - le due pagine entrano nella stessa stanza con la richiesta della home (campo «diretta») e partono insieme;
   - il lato 1 vede il campo girato: le sue torri in basso, gli avversari in alto, e i suoi tocchi tornano nelle
     coordinate vere (la sua unità messa in basso sullo schermo, per l'altro telefono è in alto);
   - tutti e due giocano carte col dito finto della prova; a metà il lato 1 perde la rete e rientra con la chiave;
   - poi il lato 1 esce dalla pausa (resa): le due pagine finiscono con la stessa impronta del server, esiti opposti, e
     la home riceve l'esito;
   - nessuna pagina dà errori.
   Con «intera» non c'è la resa: la partita va fino in fondo (dura più di tre minuti).
   Uso: npm run build && [FOTO=cartella] node scripts/prove/diretta-pagine.cjs [ws://indirizzo del server | -] [intera] */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const root = path.join(__dirname, '..', '..', 'public');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const arg = process.argv[2] && process.argv[2] !== '-' ? process.argv[2] : null, intera = process.argv.includes('intera');
// la pagina a cui la partita torna finita: qui è vuota, così l'esito resta da leggere nella memoria della scheda
const RITORNO = '/fine-prova/';

const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0];
  if (u === RITORNO) { r.writeHead(200, { 'Content-Type': 'text/html' }); return r.end('<!doctype html><title>fine</title>'); }
  const f = path.join(root, decodeURIComponent(u.endsWith('/') ? u + 'index.html' : u));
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

const MAZZO_A = ['ulizio', 'nanni', 'bernardi', 'pasolini', 'babboni', 'tordella', 'azzurro', 'contropiede'];
const MAZZO_B = ['fusco', 'ulizio', 'nanni', 'pasolini', 'azzurro', 'bernardi', 'contropiede', 'rovesciata'];

srv.listen(0, async () => {
  const guai = [], ok = (c, cosa) => { if (!c) guai.push(cosa); };
  const base = `http://localhost:${srv.address().port}`;
  let sv = null, br = null;
  try {
    sv = await server();
    br = await chromium.launch();
    const stanza = 'prova-' + Math.random().toString(36).slice(2, 10);
    const pagina = async (nome, mazzo) => {
      const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
      const richiesta = { versione: 1, seed: 1 + Math.floor(Math.random() * 1e9), mazzo, livelloBot: 'medio', avversario: { nome: 'Avversario' },
        giocatore: { nome, livello: 1, coppe: 100 }, ritorno: RITORNO, diretta: { stanza, server: sv.url } };
      await ctx.addInitScript((r) => { if (location.pathname.startsWith('/tre-torri/') && !sessionStorage.getItem('tretorri.esito')) sessionStorage.setItem('tretorri.richiesta', JSON.stringify(r)); }, richiesta);
      const pg = await ctx.newPage();
      pg.on('pageerror', (e) => guai.push(`${nome}: errore nella pagina: ${e.message}`));
      pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) guai.push(`${nome}: ${m.text()}`); });
      await pg.goto(`${base}/tre-torri/`);
      return pg;
    };
    const a = await pagina('Anna', MAZZO_A);
    await a.waitForFunction(() => /Aspetto/.test(document.getElementById('schermo').textContent), null, { timeout: 60000 });
    const b = await pagina('Bruno', MAZZO_B);
    const via = (pg) => pg.waitForFunction(() => window.treTorri.diretta() && window.treTorri.stato() && document.getElementById('schermo').hidden, null, { timeout: 60000 });
    await Promise.all([via(a), via(b)]);
    const lati = await Promise.all([a, b].map((pg) => pg.evaluate(() => window.treTorri.lato())));
    ok(lati[0] === 0 && lati[1] === 1, `lati ${lati}: chi entra prima è il lato 0`);
    const [p0, p1] = lati[0] === 0 ? [a, b] : [b, a];
    // i nomi: ognuno vede quello dell'altro
    ok(await p1.evaluate(() => window.treTorri.nomeBot()) === 'Anna', 'il lato 1 vede il nome del lato 0');
    // il lato 1 vede le sue torri in basso
    const torri = await p1.evaluate(() => window.treTorri.visto().torri.map((t) => [t.lato, t.y]));
    ok(torri.every(([l, y]) => (l === 0) === (y > 16000)), 'campo girato: le torri del lato 1 in basso');

    // il dito finto: una carta unità della mano messa nella propria metà, in coordinate dello schermo (girate)
    const gioca = (pg, x, y) => pg.evaluate(([x, y]) => window.treTorri.provaDito(x, y), [x, y]);
    const fatte = [0, 0];
    const tempo = async (ms) => {
      const fine = Date.now() + ms;
      while (Date.now() < fine) {
        if (await gioca(p0, 4000 + Math.floor(Math.random() * 10000), 22000)) fatte[0]++;
        if (await gioca(p1, 4000 + Math.floor(Math.random() * 10000), 22000)) fatte[1]++;
        await p0.waitForTimeout(1500);
      }
    };
    await tempo(8000);
    // con FOTO=cartella si fotografano i due schermi: il lato 1 deve vedere le sue torri e le sue unità in basso
    if (process.env.FOTO) for (const [i, pg] of [p0, p1].entries()) await pg.screenshot({ path: path.join(process.env.FOTO, `diretta-lato${i}.png`) });
    const quante1 = await p0.evaluate(() => window.treTorri.stato().unita.filter((u) => u.lato === 1).length);
    ok(quante1 > 0, 'le unità del lato 1 arrivano al lato 0');
    // la rete del lato 1 cade: si ricollega con la chiave e continua
    await p1.evaluate(() => window.treTorri.chiudiRete());
    await p1.waitForFunction(() => !window.treTorri.diretta().collegato, null, { timeout: 5000 }).catch(() => {});
    await p1.waitForFunction(() => window.treTorri.diretta().collegato, null, { timeout: 20000 });
    await tempo(6000);
    if (!intera) {
      // il lato 1 esce dalla pausa: vale come resa, decisa dal server per tutti e due
      await p1.click('#pausa');
      await p1.click('#esci-partita [data-fa="esci"]');
    }
    const finita = (pg) => pg.waitForFunction((r) => location.pathname === r, RITORNO, { timeout: intera ? 400000 : 60000 });
    // prima di tornare alla home ogni telefono confronta la sua partita con l'impronta del server
    const uguali = await Promise.all([p0, p1].map((pg) => pg.waitForFunction(() => { const d = window.treTorri && window.treTorri.diretta && window.treTorri.diretta(); return d && d.uguale !== null && d.uguale; }, null, { timeout: intera ? 400000 : 60000 })
      .then((h) => h.jsonValue()).catch(() => 'mancante')));
    ok(uguali[0] === true && uguali[1] === true, `le due partite uguali a quella del server: ${uguali}`);
    await Promise.all([finita(p0), finita(p1)]);
    const esiti = await Promise.all([p0, p1].map((pg) => pg.evaluate(() => JSON.parse(sessionStorage.getItem('tretorri.esito')))));
    const rep = await Promise.all([p0, p1].map((pg) => pg.evaluate(() => JSON.parse(localStorage.getItem('tretorri.replay')))));
    console.log(JSON.stringify({ stanza, giocate: fatte, esiti: esiti.map((e) => e && [e.esito, e.motivo, e.corone]) }));
    ok(esiti[0] && esiti[1], 'tutti e due gli esiti per la home');
    if (esiti[0] && esiti[1]) {
      const opposto = { vittoria: 'sconfitta', sconfitta: 'vittoria', pareggio: 'pareggio' };
      ok(opposto[esiti[0].esito] === esiti[1].esito, `esiti opposti: ${esiti[0].esito} / ${esiti[1].esito}`);
      ok(esiti[0].corone[0] === esiti[1].corone[1] && esiti[0].corone[1] === esiti[1].corone[0], 'corone girate per il lato 1');
      if (!intera) ok(esiti[1].esito === 'sconfitta' && esiti[1].motivo === 'resa', 'chi esce dalla pausa perde per resa');
    }
    ok(fatte[0] > 0 && fatte[1] > 0, `giocate col dito: ${fatte}`);
    ok(rep[1] && rep[1].lato === 1 && rep[0] && !rep[0].lato, 'il replay sa da che lato si è giocato');
    if (!intera) ok(rep[1] && rep[1].resaLato === 1, 'il replay sa chi si è arreso');
    ok(rep[0] && rep[1] && rep[0].giocate.length === rep[1].giocate.length, 'le stesse giocate nei due replay');
    // tutti e due hanno toccato y 22000 sul loro schermo: per il lato 1 è y 10000 nella partita vera (in alto)
    ok(rep[0] && rep[0].giocate.every((g) => g.y === (g.giocatore === 0 ? 22000 : 32000 - 22000)), 'i tocchi del lato 1 tornano nelle coordinate vere');
    // il replay del lato 1 si rivede col campo girato
    await p1.goto(`${base}/tre-torri/?rivedi`);
    await p1.waitForFunction(() => window.treTorri && window.treTorri.stato() && document.getElementById('schermo').hidden, null, { timeout: 60000 });
    const giro = await p1.evaluate(() => [window.treTorri.lato(), window.treTorri.visto().torri.every((t) => (t.lato === 0) === (t.y > 16000))]);
    ok(giro[0] === 1 && giro[1], `il replay del lato 1 è girato: ${giro}`);
  } catch (e) {
    guai.push('la prova si è fermata: ' + e.message);
  } finally {
    if (br) await br.close();
    if (sv) sv.ferma();
    srv.close();
  }
  if (guai.length) { console.log('✗ ' + guai.join('\n✗ ')); process.exit(1); }
  console.log('diretta nelle pagine: a posto');
  process.exit(0);
});
