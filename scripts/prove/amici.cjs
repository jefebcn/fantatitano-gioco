/* Prova degli amici nel gioco (Alex, 17/12; supabase/012-tretorri-amici.sql), col sito servito sotto /gioco/ come
   fantatitano.site/gioco/ e l'account dell'app finto.
   - «Sfida un amico» apre l'elenco degli amici: chi è amico ha «Sfida», chi ha chiesto «Accetta» e «No», a chi ho
     chiesto c'è scritto; i nomi arrivano come testo;
   - la ricerca per nome mostra i giocatori trovati con «Aggiungi», e la richiesta parte;
   - «Sfida» crea la stanza, la manda al database con la funzione della notifica ed entra ad aspettare;
   - una sfida che arriva si vede da sola («Bruno ti sfida!»), «Gioca» la accetta ed entra nella stanza come ospite;
     ricaricando non si rivede; si vede anche con l'elenco degli amici aperto;
   - la notifica della sfida si aspetta prima di cambiare pagina (se no la richiesta si perde);
   - due amici che si sfidano a vicenda finiscono nella stessa stanza.
   Uso: npm run build && node scripts/prove/amici.cjs */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..', 'public');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0].replace(/^\/gioco/, ''), f = path.join(root, decodeURIComponent(u.endsWith('/') ? u + 'index.html' : u));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
});
srv.listen(0, async () => {
  const br = await chromium.launch(), guai = [], ok = (c, cosa) => { if (!c) guai.push(cosa); };
  const base = `http://localhost:${srv.address().port}`;
  const pagina = async (sfide) => {
    const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    await ctx.addInitScript((s) => {
      window.__nuovaServer = 'ws://127.0.0.1:9';
      // la partita non si apre: si guarda la richiesta lasciata dalla home
      window.__nuovaResta = true;
      window.__sfide = s;
      localStorage.setItem('sb-nskgzpbcssnpfuxmbepa-auth-token', '{"finto":true}');
    }, sfide);
    await ctx.route('**/nuova/account.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: `window.__account = {
      avvia: async () => ({ id: 'alex', nome: 'Alex' }), carica: async () => null, salva: async () => ({ ok: true }), fantasy: async () => [],
      proprietario: async () => true, ammesso: async () => true, partita: async () => null,
      elencoAmici: async () => [{ id: 't2', nome: 'Tonio', stato: 'ricevuta', coppe: 120, esperienza: 0 }, { id: 't1', nome: 'Tommaso <i>x</i>', stato: 'amici', coppe: 1240, esperienza: 0, mazzo: ['fallo', 'tordella'], visto: new Date(Date.now() - 60000).toISOString() }, { id: 't3', nome: 'Tea', stato: 'mandata' }],
      cercaAmici: async (t) => { window.__cercato = t; return [{ id: 't4', nome: 'Toto', stato: null }, { id: 't1', nome: 'Tommaso', stato: 'amici' }]; },
      chiediAmico: async (id) => { window.__chiesto = id; return 'chiesta'; },
      rispondiAmico: async (id, si) => { window.__risposto = [id, si]; return true; },
      sfidaAmico: async (id, codice, funzione, aspetta) => { window.__sfidato = { id, codice, funzione, aspetta }; return 7; },
      sfidePerMe: async () => window.__sfide || [],
      rispondiSfida: async (id, si) => { window.__accettata = [id, si]; return si ? 'zz99' : null; },
    };` }));
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => guai.push(`errore nella pagina: ${e.message}`));
    await pg.goto(`${base}/gioco/nuova/?vetrina=0`, { waitUntil: 'load' });
    await pg.waitForFunction(() => !document.getElementById('riservatoN'), null, { timeout: 15000 });
    await pg.waitForTimeout(500);
    return { ctx, pg };
  };
  const finestra = (pg) => pg.evaluate(() => (document.querySelector('#finestraN') || {}).innerText || '');
  const richiesta = (pg) => pg.evaluate(() => { try { return JSON.parse(sessionStorage.getItem('tretorri.richiesta')); } catch { return null; } });
  try {
    // 1. l'elenco degli amici
    const a = await pagina([]);
    await a.pg.tap('#p-gioca [data-fa="amico"]');
    await a.pg.waitForSelector('#mieiAmici', { timeout: 5000 });
    const html = await a.pg.evaluate(() => document.getElementById('mieiAmici').innerHTML), testo = await finestra(a.pg);
    ok(!/<i>x<\/i>/.test(html) && /Tommaso/.test(testo), `il nome non è solo testo: ${html}`);
    ok(/\[data-fa="sfida"\]|data-fa="sfida"/.test(html) && /vuole essere tuo amico/.test(testo) && /richiesta mandata/.test(testo), `elenco: ${testo}`);
    // la grafica (Alex, 19/12): gruppi, figurina del primo giocatore del mazzo, coppe e livello, chi è in gioco ora
    const g = await a.pg.evaluate(() => ({ gruppi: [...document.querySelectorAll('#mieiAmici li.gruppo')].map((x) => x.textContent),
      faccia: document.querySelector('#mieiAmici li.amici .faccia-amico img')?.getAttribute('src') || '', presente: !!document.querySelector('#mieiAmici li.amici.presente'),
      conti: document.querySelector('#mieiAmici li.amici .conti')?.textContent || '', ora: document.querySelector('#mieiAmici li.amici small.ora')?.textContent || '' }));
    ok(g.gruppi.length === 3 && /Vogliono/.test(g.gruppi[0]) && /I tuoi amici · 1/.test(g.gruppi[1]) && /mandate/.test(g.gruppi[2]), `gruppi: ${JSON.stringify(g.gruppi)}`);
    ok(g.faccia.length > 0 && g.presente && /1240 · Liv\. 1/.test(g.conti) && g.ora === 'in gioco ora', `riga dell'amico: ${JSON.stringify(g)}`);
    // il numerino sul tasto Amico: una richiesta ricevuta
    ok(await a.pg.evaluate(() => document.querySelector('#p-gioca [data-fa="amico"] .segno')?.textContent) === '1', 'il numerino delle richieste sul tasto Amico');
    // tasti da toccare grandi abbastanza
    const tasti = await a.pg.evaluate(() => [...document.querySelectorAll('#mieiAmici .tasto')].map((b) => Math.round(b.getBoundingClientRect().height)));
    ok(tasti.length === 3 && tasti.every((h) => h >= 44), `tasti dell'elenco troppo piccoli: ${tasti}`);
    // 2. la ricerca e la richiesta
    await a.pg.fill('#cercaAmico', 'To');
    await a.pg.waitForSelector('#trovati [data-fa="aggiungi"]', { timeout: 5000 }).catch(() => guai.push('la ricerca non trova'));
    const trovati = await a.pg.evaluate(() => document.getElementById('trovati').innerText);
    ok(await a.pg.evaluate(() => window.__cercato) === 'To' && /Toto/.test(trovati) && /già amici/.test(trovati), `trovati: ${trovati}`);
    await a.pg.tap('#trovati [data-fa="aggiungi"]'); await a.pg.waitForTimeout(400);
    ok(await a.pg.evaluate(() => window.__chiesto) === 't4' && /Richiesta mandata/.test(await finestra(a.pg)), 'la richiesta non parte');
    // 3. una richiesta ricevuta si accetta
    await a.pg.tap('#mieiAmici [data-fa="si"]'); await a.pg.waitForTimeout(400);
    ok(JSON.stringify(await a.pg.evaluate(() => window.__risposto)) === '["t2",true]' && /Ora siete amici/.test(await finestra(a.pg)), 'la richiesta non si accetta');
    // 4. la sfida a un amico
    await a.pg.tap('#mieiAmici [data-fa="sfida"]'); await a.pg.waitForTimeout(600);
    const sf = await a.pg.evaluate(() => window.__sfidato), r1 = await richiesta(a.pg);
    ok(sf && sf.id === 't1' && sf.funzione === 'tretorri-avvisa' && sf.aspetta > 0 && /^[a-z0-9]{12}$/.test(sf.codice), `sfida mandata (la notifica va aspettata): ${JSON.stringify(sf)}`);
    ok(r1 && r1.diretta && r1.diretta.amico && r1.diretta.stanza === sf.codice && !r1.diretta.ospite && /Tommaso/.test(r1.avversario.nome), `si entra nella stanza: ${JSON.stringify(r1 && r1.diretta)}`);
    await a.ctx.close();
    // 5. una sfida che arriva
    const b = await pagina([{ id: 5, da: 'b', nome: 'Bruno', codice: 'zz99' }]);
    await b.pg.waitForFunction(() => /Bruno ti sfida/.test((document.querySelector('#finestraN h2') || {}).textContent || ''), null, { timeout: 15000 }).catch(() => guai.push('la sfida che arriva non si vede'));
    await b.pg.tap('#finestraN [data-fa="accetta"]'); await b.pg.waitForTimeout(600);
    const r2 = await richiesta(b.pg);
    ok(JSON.stringify(await b.pg.evaluate(() => window.__accettata)) === '[5,true]' && r2 && r2.diretta && r2.diretta.stanza === 'zz99' && r2.diretta.ospite, `sfida accettata: ${JSON.stringify(r2 && r2.diretta)}`);
    // ricaricando non si rivede
    await b.pg.reload({ waitUntil: 'load' });
    await b.pg.waitForTimeout(10000);
    ok(!/Bruno ti sfida/.test(await finestra(b.pg)), 'la sfida accettata si rivede');
    await b.ctx.close();
    // 6. una sfida che arriva mentre è aperto l'elenco degli amici (Alex, 18/12: lì non arrivava)
    const c = await pagina([]);
    await c.pg.tap('#p-gioca [data-fa="amico"]');
    await c.pg.waitForSelector('#mieiAmici', { timeout: 5000 });
    await c.pg.evaluate(() => { window.__sfide = [{ id: 8, da: 'b', nome: 'Bruno', codice: 'yy77' }]; });
    await c.pg.waitForFunction(() => /Bruno ti sfida/.test((document.querySelector('#finestraN h2') || {}).textContent || ''), null, { timeout: 15000 })
      .catch(() => guai.push('con l\'elenco degli amici aperto la sfida che arriva non si vede'));
    await c.ctx.close();
    // 7. ci si sfida a vicenda: chi sfida dopo entra nella stanza dell'altro invece di aprirne una sua
    const d = await pagina([]);
    await d.pg.tap('#p-gioca [data-fa="amico"]');
    await d.pg.waitForSelector('#mieiAmici', { timeout: 5000 });
    await d.pg.evaluate(() => { window.__sfide = [{ id: 9, da: 't1', nome: 'Tommaso', codice: 'xx55' }]; });
    await d.pg.tap('#mieiAmici [data-fa="sfida"]'); await d.pg.waitForTimeout(600);
    const r3 = await richiesta(d.pg);
    ok(!(await d.pg.evaluate(() => window.__sfidato)) && JSON.stringify(await d.pg.evaluate(() => window.__accettata)) === '[9,true]' && r3 && r3.diretta && r3.diretta.stanza === 'zz99' && r3.diretta.ospite,
      `sfida incrociata: ${JSON.stringify(r3 && r3.diretta)}`);
    await d.ctx.close();
  } catch (e) { guai.push(`la prova si è fermata: ${e.message}`); }
  await br.close(); srv.close();
  if (guai.length) { console.log(guai.map((g) => `✗ ${g}`).join('\n')); console.log(`amici: ${guai.length} problemi`); process.exit(1); }
  console.log('amici: tutto a posto (elenco, ricerca e richiesta, accetta, sfida a un amico, sfida che arriva, sopra l\'elenco, sfida incrociata)');
});
