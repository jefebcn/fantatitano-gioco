/* Prova della scheda Squadra (Alex, 18/12; supabase/013-tretorri-squadre.sql), col sito servito sotto /gioco/ come
   fantatitano.site/gioco/ e l'account dell'app finto.
   - senza accesso la scheda chiede di entrare con Fantatitano;
   - senza squadra: «Crea squadra», le richieste mandate (si annullano), le consigliate, la ricerca per nome; i nomi
     arrivano dagli altri e si vedono solo come testo;
   - toccando una squadra si vede da fuori e si entra;
   - il modulo: nome troppo corto non parte, poi forma, colore, chi entra e coppe arrivano al database;
   - con la squadra (capitano): stemma, nome e frase, le richieste da accettare, i compagni con «tu» e «online»;
     toccando un compagno: sfida (si entra nella stanza), vice, allontana con la domanda prima;
   - «Esci dalla squadra» chiede prima e poi esce.
   Uso: npm run build && node scripts/prove/squadra.cjs (FOTO=cartella per le foto) */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..', 'public');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0].replace(/^\/gioco/, ''), f = path.join(root, decodeURIComponent(u.endsWith('/') ? u + 'index.html' : u));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
});
const ora = new Date().toISOString(), ieri = new Date(Date.now() - 5 * 3600000).toISOString();
const SENZA = { squadra: null, chieste: [{ id: 9, nome: 'Lupi <b>x</b>' }] };
const MIA = {
  squadra: { id: 4, nome: 'I Titani', frase: 'Forza <i>ragazzi</i>', forma: 0, colore: 1, tipo: 'richiesta', coppe_min: 100, membri: 3, coppe: 1700, chiesta: false },
  ruolo: 'capitano',
  compagni: [
    { id: 'alex', nome: 'Alex', ruolo: 'capitano', coppe: 500, io: true, visto: ora },
    { id: 'c2', nome: 'Carlo', ruolo: 'giocatore', coppe: 900, io: false, visto: ora },
    { id: 'c3', nome: 'Chiara', ruolo: 'vice', coppe: 300, io: false, visto: ieri },
  ],
  richieste: [{ id: 'r1', nome: 'Rita', coppe: 150 }],
};
srv.listen(0, async () => {
  const br = await chromium.launch(), guai = [], ok = (c, cosa) => { if (!c) guai.push(cosa); };
  const base = `http://localhost:${srv.address().port}`, foto = process.env.FOTO;
  const pagina = async (mia, conAccount = true) => {
    const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    await ctx.addInitScript(([m, conA]) => {
      window.__nuovaServer = 'ws://127.0.0.1:9';
      window.__nuovaResta = true;
      window.__mia = m;
      window.__fatte = [];
      if (conA) localStorage.setItem('sb-nskgzpbcssnpfuxmbepa-auth-token', '{"finto":true}');
      // senza accesso il velo del gioco riservato non si toglierebbe: la prova lo salta
      else window.__nuovaProprietario = true;
    }, [mia, conAccount]);
    await ctx.route('**/nuova/account.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: `window.__account = {
      avvia: async () => ({ id: 'alex', nome: 'Alex' }), carica: async () => null, salva: async () => ({ ok: true }), fantasy: async () => [],
      proprietario: async () => true, ammesso: async () => true, partita: async () => null,
      sfidePerMe: async () => [], rispondiSfida: async () => null,
      sfidaAmico: async (id, codice, funzione, aspetta) => { window.__sfidato = { id, codice, funzione }; return 7; },
      miaSquadra: async () => JSON.parse(JSON.stringify(window.__mia)),
      cercaSquadre: async (t) => { window.__cercato = t; return [
        { id: 4, nome: 'I Titani', frase: '', forma: 4, colore: 3, tipo: 'aperta', coppe_min: 0, membri: 12, coppe: 4200, chiesta: false },
        { id: 5, nome: 'Bomber <img src=x onerror=window.__buco=1>', frase: '', forma: 5, colore: 7, tipo: 'richiesta', coppe_min: 0, membri: 30, coppe: 900, chiesta: true }]; },
      vediSquadra: async (id) => ({ id, nome: 'I Titani', frase: 'Si gioca', forma: 4, colore: 3, tipo: 'aperta', coppe_min: 0, membri: 12, coppe: 4200, chiesta: false,
        compagni: [{ nome: 'Ugo', ruolo: 'capitano', coppe: 800 }] }),
      entraSquadra: async (id) => { window.__fatte.push(['entra', id]); window.__mia = ${JSON.stringify(MIA)}; return 'entrato'; },
      annullaRichiesta: async (id) => { window.__fatte.push(['annulla', id]); return true; },
      creaSquadra: async (q) => { window.__fatte.push(['crea', q]); return q.nome === 'Usato' ? 'usato' : 'fatta'; },
      rispondiRichiesta: async (chi, si) => { window.__fatte.push(['risposta', chi, si]); return si ? 'entrato' : 'rifiutata'; },
      ruoloSquadra: async (chi, azione) => { window.__fatte.push(['ruolo', chi, azione]); return true; },
      modificaSquadra: async (q) => { window.__fatte.push(['modifica', q]); return true; },
      esciSquadra: async () => { window.__fatte.push(['esci']); window.__mia = { squadra: null, chieste: [] }; return true; },
    };` }));
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => guai.push(`errore nella pagina: ${e.message}`));
    await pg.goto(`${base}/gioco/nuova/?vetrina=0`, { waitUntil: 'load' });
    await pg.waitForFunction(() => !document.getElementById('riservatoN'), null, { timeout: 15000 });
    await pg.waitForTimeout(400);
    await pg.tap('.tab[data-va="squadra"]');
    await pg.waitForTimeout(700);
    return { ctx, pg };
  };
  const scheda = (pg) => pg.evaluate(() => document.getElementById('p-squadra').textContent.replace(/\s+/g, ' '));
  const finestra = (pg) => pg.evaluate(() => ((document.querySelector('#finestraN') || {}).textContent || '').replace(/\s+/g, ' '));
  const fatte = (pg) => pg.evaluate(() => window.__fatte);
  const scatta = async (pg, nome) => { if (foto) await pg.screenshot({ path: path.join(foto, `${nome}.png`) }); };
  try {
    // 1. senza accesso
    const z = await pagina(SENZA, false);
    ok(/Entra con il tuo account/.test(await scheda(z.pg)), `senza accesso: ${await scheda(z.pg)}`);
    await z.ctx.close();

    // 2. senza squadra: crea, richieste, consigliate (solo testo)
    const a = await pagina(SENZA);
    await a.pg.waitForSelector('#sqTrovate .sq-riga', { timeout: 5000 }).catch(() => guai.push('le consigliate non arrivano'));
    const t = await scheda(a.pg), html = await a.pg.evaluate(() => document.getElementById('p-squadra').innerHTML);
    ok(/Crea squadra/.test(t) && /Lupi <b>x<\/b>/.test(t) && /Squadre consigliate/.test(t) && /I Titani/.test(t) && /12\/30/.test(t) && /Hai già chiesto/.test(t), `senza squadra: ${t}`);
    ok(!/<img src=x/.test(html) && !(await a.pg.evaluate(() => window.__buco)), 'un nome entra come codice');
    ok(await a.pg.evaluate(() => document.querySelectorAll('#sqTrovate .sq-stemma').length) === 2, 'gli stemmi delle squadre non ci sono');
    await scatta(a.pg, 'squadra-senza');
    // la ricerca
    await a.pg.fill('#sqCerca', 'tit'); await a.pg.waitForTimeout(700);
    ok(await a.pg.evaluate(() => window.__cercato) === 'tit' && /Squadre trovate/.test(await scheda(a.pg)), 'la ricerca non parte');
    // annullare una richiesta
    await a.pg.tap('[data-fa="sq-annulla"]'); await a.pg.waitForTimeout(400);
    ok(JSON.stringify((await fatte(a.pg))[0]) === '["annulla",9]', `annulla: ${JSON.stringify(await fatte(a.pg))}`);
    // il modulo: nome corto, poi la creazione con le scelte
    await a.pg.tap('[data-fa="sq-crea"]'); await a.pg.waitForSelector('#sqNome');
    await a.pg.fill('#sqNome', 'ab'); await a.pg.tap('#finestraN [data-fa="salva"]'); await a.pg.waitForTimeout(200);
    ok(/almeno 3 lettere/.test(await finestra(a.pg)) && (await fatte(a.pg)).length === 1, 'il nome corto parte');
    await a.pg.fill('#sqNome', 'Titani Nuovi'); await a.pg.fill('#sqFrase', 'Si vince');
    await a.pg.tap('#finestraN [data-fa="forma"][data-i="2"]'); await a.pg.tap('#finestraN [data-fa="colore"][data-i="3"]');
    await a.pg.tap('#finestraN [data-fa="tipo"][data-v="richiesta"]'); await a.pg.selectOption('#sqCoppe', '300');
    ok(/TN/.test(await a.pg.evaluate(() => document.getElementById('sqAnteprima').textContent)), 'l\'anteprima dello stemma non ha le iniziali');
    await scatta(a.pg, 'squadra-crea');
    await a.pg.tap('#finestraN [data-fa="salva"]'); await a.pg.waitForTimeout(400);
    const crea = (await fatte(a.pg)).find((f) => f[0] === 'crea');
    ok(crea && JSON.stringify(crea[1]) === JSON.stringify({ nome: 'Titani Nuovi', frase: 'Si vince', forma: 2, colore: 3, tipo: 'richiesta', coppe: 300 }), `creazione: ${JSON.stringify(crea)}`);
    // si vede una squadra da fuori e si entra
    await a.pg.tap('#sqTrovate [data-fa="sq-vedi"][data-id="4"]'); await a.pg.waitForSelector('#finestraN [data-fa="entra"]', { timeout: 5000 }).catch(() => guai.push('niente «Entra»'));
    ok(/Si gioca/.test(await finestra(a.pg)) && /Ugo/.test(await finestra(a.pg)), `la squadra da fuori: ${await finestra(a.pg)}`);
    await a.pg.tap('#finestraN [data-fa="entra"]'); await a.pg.waitForTimeout(700);
    ok(/Sei dentro/.test(await scheda(a.pg)) && /Compagni/.test(await scheda(a.pg)), `dopo essere entrato: ${await scheda(a.pg)}`);
    await a.ctx.close();

    // 3. con la squadra, da capitano
    const b = await pagina(MIA);
    await b.pg.waitForSelector('.sq-compagni', { timeout: 5000 }).catch(() => guai.push('i compagni non si vedono'));
    const t2 = await scheda(b.pg);
    ok(/I Titani/.test(t2) && /Forza <i>ragazzi<\/i>/.test(t2) && /1\.?700/.test(t2) && /3\/30/.test(t2) && /Su richiesta · da 100 coppe/.test(t2), `la testa: ${t2}`);
    ok(/Chi vuole entrare/.test(t2) && /Rita/.test(t2) && /Modifica/.test(t2), `richieste e modifica: ${t2}`);
    // i compagni in ordine di coppe, io segnato, online e visto
    const righe = await b.pg.evaluate(() => [...document.querySelectorAll('.sq-compagni li')].map((l) => l.textContent.replace(/\s+/g, ' ')));
    ok(righe.length === 3 && /Carlo/.test(righe[0]) && /online/.test(righe[0]) && /Alex/.test(righe[1]) && /tu/i.test(righe[1]) && /visto 5 h fa/.test(righe[2]), `compagni: ${JSON.stringify(righe)}`);
    const alti = await b.pg.evaluate(() => [...document.querySelectorAll('#p-squadra .sq-lista .tasto, .sq-riga')].map((x) => Math.round(x.getBoundingClientRect().height)));
    ok(alti.every((h) => h >= 44), `tasti troppo piccoli: ${alti}`);
    await scatta(b.pg, 'squadra-mia');
    // accettare una richiesta
    await b.pg.tap('[data-fa="sq-accetta"]'); await b.pg.waitForTimeout(400);
    ok(JSON.stringify((await fatte(b.pg))[0]) === '["risposta","r1",true]' && /È entrato in squadra/.test(await scheda(b.pg)), 'la richiesta non si accetta');
    // un compagno: i tasti del capitano, allontana con la domanda
    await b.pg.tap('[data-fa="sq-compagno"][data-id="c2"]'); await b.pg.waitForTimeout(200);
    const f1 = await finestra(b.pg);
    ok(/Carlo/.test(f1) && /Sfida/.test(f1) && /Nomina vice/.test(f1) && /Passa la fascia/.test(f1) && /Allontana/.test(f1), `tasti del capitano: ${f1}`);
    await b.pg.tap('#finestraN [data-fa="fuori"]'); await b.pg.waitForTimeout(200);
    ok(/allontanare Carlo/.test(await finestra(b.pg)), 'allontana non chiede prima');
    await b.pg.tap('#finestraN [data-fa="si"]'); await b.pg.waitForTimeout(400);
    ok(JSON.stringify((await fatte(b.pg)).at(-1)) === '["ruolo","c2","fuori"]', `allontana: ${JSON.stringify(await fatte(b.pg))}`);
    // la sfida a un compagno
    await b.pg.tap('[data-fa="sq-compagno"][data-id="c3"]'); await b.pg.waitForTimeout(200);
    ok(/Togli vice/.test(await finestra(b.pg)), 'il vice non ha «Togli vice»');
    await b.pg.tap('#finestraN [data-fa="sfida"]'); await b.pg.waitForTimeout(600);
    const sf = await b.pg.evaluate(() => window.__sfidato), rq = await b.pg.evaluate(() => { try { return JSON.parse(sessionStorage.getItem('tretorri.richiesta')); } catch { return null; } });
    ok(sf && sf.id === 'c3' && rq && rq.diretta && rq.diretta.stanza === sf.codice && /Chiara/.test(rq.avversario.nome), `sfida al compagno: ${JSON.stringify(sf)} ${JSON.stringify(rq && rq.diretta)}`);
    await b.ctx.close();

    // 4. esci dalla squadra
    const c = await pagina(MIA);
    await c.pg.waitForSelector('[data-fa="sq-esci"]', { timeout: 5000 });
    await c.pg.tap('[data-fa="sq-esci"]'); await c.pg.waitForTimeout(200);
    ok(/uscire dalla squadra/.test(await finestra(c.pg)) && /la fascia passa/.test(await finestra(c.pg)), `esci non chiede: ${await finestra(c.pg)}`);
    await c.pg.tap('#finestraN [data-fa="si"]'); await c.pg.waitForTimeout(600);
    ok(JSON.stringify((await fatte(c.pg)).at(-1)) === '["esci"]' && /Crea squadra/.test(await scheda(c.pg)), 'non esce');
    await c.ctx.close();
  } catch (e) { guai.push(`la prova si è fermata: ${e.message}`); }
  await br.close(); srv.close();
  if (guai.length) { console.error(`Squadra: ${guai.length} da sistemare\n- ${guai.join('\n- ')}`); process.exit(1); }
  console.log('Squadra: tutto a posto');
});
