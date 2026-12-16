/* Prova della classifica della lega (passo 4.3) nella home, con l'account dell'app finto (account.js sostituito):
   - senza accesso: «Entra con Fantatitano» e nessuna richiesta al database;
   - con l'accesso ma senza leghe: «Entra in una lega»;
   - senza rete: «Classifica non disponibile ora» e «Riprova», che poi la mostra;
   - da solo nella lega: la mia riga e «Per ora la classifica sei tu», più quanti non giocano;
   - due leghe, una grande: i primi 50, il separatore e la mia riga, la scheda scelta resta dopo aver riaperto; i
     nomi strani restano testo;
   - sei leghe: le schede restano su una riga sola e scorrono di lato.
   Uso: npm run build && node scripts/prove/classifica.cjs [cartella foto] */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..', 'public'), foto = process.argv[2];
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0], f = path.join(root, decodeURIComponent(u.endsWith('/') ? u + 'index.html' : u));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
});
// le righe che darebbe tretorri_classifica_lega(): la lega «Titano» con 60 che giocano su 266 e io in fondo, «Borgo» con io solo
const riga = (lega, i, extra = {}) => ({ lega_id: lega, lega: lega === 'a' ? 'Titano' : 'Amici del Borgo', iscritti: lega === 'a' ? 266 : 12, io: false,
  squadra: `Squadra ${i}`, allenatore: `Allenatore ${i}`, colore: '#FF4D4D', iniziali: `S${i}`, stemma: null, coppe: 2000 - i * 10, record: 2000, ...extra });
const DUE = [...Array.from({ length: 60 }, (_, i) => riga('a', i + 1, i === 0 ? { squadra: '<img src=x onerror=alert(1)>' } : {})),
  riga('a', 99, { io: true, squadra: 'I Lupi', allenatore: 'Alex', coppe: 0 }), riga('b', 1, { io: true, squadra: 'Lupi del Borgo', allenatore: 'Alex' })];
const SOLO = [riga('b', 1, { io: true, squadra: 'Lupi del Borgo', allenatore: 'Alex' })];
srv.listen(0, async () => {
  const br = await chromium.launch(), guai = [], ok = (c, cosa) => { if (!c) guai.push(cosa); };
  const base = `http://localhost:${srv.address().port}`;
  // risposte vale null senza accesso, se no è l'elenco di quello che risponde la classifica, una volta dopo l'altra, con null per «senza rete»
  const pagina = async (risposte) => {
    const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: foto ? 2 : 1, hasTouch: true, isMobile: true });
    await ctx.addInitScript((r) => {
      window.__nuovaServer = 'ws://127.0.0.1:9';
      if (r !== null) localStorage.setItem('sb-nskgzpbcssnpfuxmbepa-auth-token', '{"finto":true}');
      window.__risposte = r; window.__chieste = 0;
    }, risposte);
    await ctx.route('**/nuova/account.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: `window.__account = {
      avvia: async () => ({ id: 'u1', nome: 'Alex' }), carica: async () => null, salva: async () => ({ ok: true }),
      fantasy: async () => [], proprietario: async () => false,
      classifica: async () => { const r = window.__risposte[Math.min(window.__chieste, window.__risposte.length - 1)]; window.__chieste++; return r; } };` }));
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => guai.push(`errore nella pagina: ${e.message}`));
    pg.on('dialog', (d) => { guai.push('un nome è diventato codice'); d.dismiss(); });
    await pg.goto(`${base}/nuova/?vetrina=0`, { waitUntil: 'load' });
    await pg.waitForFunction(() => window.__nuova && window.__nuova.stato(), null, { timeout: 30000 });
    await pg.waitForTimeout(800);
    return pg;
  };
  const apri = async (pg) => { await pg.tap('#p-gioca [data-fa="classifica"]'); await pg.waitForTimeout(800); };
  const testo = (pg) => pg.evaluate(() => document.querySelector('.fin').innerText.replace(/\s+/g, ' '));
  try {
    // 1. senza accesso
    const a = await pagina(null);
    await apri(a);
    ok(/Entra con Fantatitano/i.test(await testo(a)), `senza accesso: ${await testo(a)}`);
    ok(await a.evaluate(() => window.__chieste) === 0, 'senza accesso si chiede la classifica');
    if (foto) await a.screenshot({ path: path.join(foto, 'classifica-accedi.png') });
    // 2. accesso senza leghe
    const b = await pagina([[]]);
    await apri(b);
    ok(/Entra in una lega/i.test(await testo(b)), `senza leghe: ${await testo(b)}`);
    // 3. senza rete, poi Riprova
    const c = await pagina([null, SOLO]);
    await apri(c);
    ok(/non disponibile/i.test(await testo(c)), `senza rete: ${await testo(c)}`);
    if (foto) await c.screenshot({ path: path.join(foto, 'classifica-rete.png') });
    await c.tap('.fin [data-fa="riprova"]'); await c.waitForTimeout(400);
    const tc = await testo(c);
    ok(/Lupi del Borgo/.test(tc) && /Per ora la classifica sei tu/.test(tc) && /Altri 11 compagni/.test(tc), `da solo: ${tc}`);
    ok(await c.evaluate(() => document.querySelector('.fin .schede').hidden), 'con una lega sola si vedono le schede');
    if (foto) await c.screenshot({ path: path.join(foto, 'classifica-solo.png') });
    // 4. due leghe, una grande
    const d = await pagina([DUE]);
    await apri(d);
    const m = await d.evaluate(() => {
      const s = document.querySelector('.fin .schede'), b = [...s.querySelectorAll('.cl-lega')];
      return { schede: b.length, unaRiga: new Set(b.map((x) => Math.round(x.getBoundingClientRect().top))).size === 1, righe: document.querySelectorAll('.fin .classifica li:not(.salto)').length,
        salto: !!document.querySelector('.fin .classifica .salto'), io: document.querySelector('.fin .classifica li.io:last-child')?.innerText.replace(/\s+/g, ' '),
        primo: document.querySelector('.fin .classifica li .nomi b').textContent, immagini: document.querySelectorAll('.fin .classifica .nomi img').length,
        largo: document.documentElement.scrollWidth <= innerWidth };
    });
    ok(m.schede === 2 && m.unaRiga, `schede: ${JSON.stringify(m)}`);
    ok(m.righe === 51 && m.salto && /I Lupi/.test(m.io) && /61/.test(m.io), `i primi 50 e la mia riga: ${JSON.stringify(m)}`);
    ok(m.primo.startsWith('<img src=x onerror') && m.immagini === 0, 'un nome strano non resta testo');
    ok(m.largo, 'la pagina scorre di lato');
    ok(/Altri 205 compagni/.test(await testo(d)), `chi non gioca: ${(await testo(d)).slice(-80)}`);
    if (foto) await d.screenshot({ path: path.join(foto, 'classifica-lega.png') });
    if (foto) { await d.evaluate(() => { const l = document.querySelector('.fin .classifica'); l.scrollTop = l.scrollHeight; }); await d.waitForTimeout(200); await d.screenshot({ path: path.join(foto, 'classifica-fondo.png') }); }
    // la seconda scheda, poi chiusa e riaperta: resta lei
    await d.tap('.fin .cl-lega:nth-child(2)'); await d.waitForTimeout(300);
    ok(/Per ora la classifica sei tu/.test(await testo(d)), 'la seconda scheda non mostra la sua lega');
    await d.tap('.fin [data-chiudi]'); await d.waitForTimeout(300);
    await apri(d);
    ok(await d.evaluate(() => document.querySelector('.fin .cl-lega.scelta').textContent) === 'Amici del Borgo', 'la scheda scelta non resta');
    // 5. sei leghe con nomi lunghi: le schede restano su una riga e scorrono di lato, senza allargare la pagina
    const nomi = ['Lega del Titano', 'Amici del Borgo', 'Serravalle', 'Fiorentino Club', 'Domagnano', 'Acquaviva'];
    const e = await pagina([nomi.map((n, i) => ({ ...riga(`l${i}`, 1, { io: true, squadra: 'I Lupi' }), lega: n }))]);
    await apri(e);
    const s6 = await e.evaluate(() => { const s = document.querySelector('.fin .schede'), b = [...s.querySelectorAll('.cl-lega')];
      return { n: b.length, unaRiga: new Set(b.map((x) => Math.round(x.getBoundingClientRect().top))).size === 1, scorre: s.scrollWidth > s.clientWidth, largo: document.documentElement.scrollWidth <= innerWidth }; });
    ok(s6.n === 6 && s6.unaRiga && s6.scorre && s6.largo, `sei leghe: ${JSON.stringify(s6)}`);
    if (foto) await e.screenshot({ path: path.join(foto, 'classifica-sei.png') });
  } catch (e) { guai.push(`errore: ${e.message}`); }
  await br.close(); srv.close();
  if (guai.length) { console.log('classifica:\n- ' + guai.join('\n- ')); process.exit(1); }
  console.log('classifica: tutto a posto (senza accesso, senza leghe, senza rete, da solo, due leghe con la grande, sei leghe)');
});
