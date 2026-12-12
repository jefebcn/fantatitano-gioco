/* Prova della home nuova (/nuova/, src/casa/nuova) alle tre misure di iPhone in verticale, in un browser vero:
   - scritte di almeno 12 punti (dentro le carte possono essere più piccole), tasti di almeno 44 punti, niente che esce
     di lato dallo schermo, Gioca che sta tutta nello schermo;
   - una partita di prova vinta dà trofei e una busta; la busta si avvia, passate le ore si apre con l'animazione del
     premio e le carte entrano nella collezione;
   - la barra porta al Mazzo; una carta della collezione entra nel mazzo; scorrendo col dito si cambia sezione;
   - la schermata d'ingresso sta intera, si legge e un tocco porta alla home;
   - riaprendo la pagina lo stato c'è ancora; col telefono girato compare «Gira il telefono».
   Uso: npm run build && node scripts/prove/home-nuova.cjs [cartella per le foto] */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..', 'public'), out = process.argv[2];
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.css': 'text/css', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(root, decodeURIComponent(u.endsWith('/') ? u + 'index.html' : u)); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });

// misure di una sezione: scritte troppo piccole, tasti troppo bassi, cose che escono di lato
function misura(sel) {
  const guai = [], pag = document.querySelector(sel), box = pag.getBoundingClientRect();
  for (const e of pag.querySelectorAll('*')) {
    const st = getComputedStyle(e), b = e.getBoundingClientRect();
    if (!b.width || st.visibility === 'hidden') continue;
    const testo = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (testo && parseFloat(st.fontSize) < 12 && !e.closest('.carta')) guai.push(`scritta a ${st.fontSize}: «${e.textContent.trim().slice(0, 30)}»`);
    if (e.matches('button:not(.carta)') && b.height < 44) guai.push(`tasto alto ${Math.round(b.height)}: «${e.textContent.trim().slice(0, 30)}»`);
    if (b.left < box.left - 8 || b.right > box.right + 8) guai.push(`esce di lato: «${(e.textContent || e.className).trim().slice(0, 30)}»`);
    if (testo && e.scrollWidth > e.clientWidth + 1 && st.overflow === 'hidden') guai.push(`scritta tagliata: «${e.textContent.trim().slice(0, 30)}»`);
  }
  return guai;
}

srv.listen(0, async () => {
  const br = await chromium.launch(), guai = [], indirizzo = `http://localhost:${srv.address().port}/nuova/`;
  const ok = (cond, cosa) => { if (!cond) guai.push(cosa); };
  for (const [w, h] of [[375, 667], [390, 844], [430, 932]]) {
    const ctx = await br.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    const pg = await ctx.newPage(), M = `${w}x${h}`;
    pg.on('pageerror', (e) => guai.push(`${M}: errore ${e.message}`));
    // la schermata d'ingresso (nelle prove si chiede con ?ingresso=1): la tavola sta intera nello schermo, le scritte
    // si leggono (almeno 12 punti come si vedono, cioè per quanto è rimpicciolita la tavola), un tocco porta alla home
    await pg.goto(indirizzo + '?ingresso=1', { waitUntil: 'load' });
    await pg.waitForSelector('#ingressoN .iN-tocca');
    await pg.evaluate(() => document.fonts.ready);
    await pg.waitForTimeout(700);
    const iN = await pg.evaluate(() => {
      const t = document.querySelector('.iN-tavola').getBoundingClientRect(), s = t.width / 430;
      const scritta = (sel, dentro) => { const e = document.querySelector(sel); return parseFloat(getComputedStyle(e).fontSize) * (dentro ? s : 1); };
      const tocca = document.querySelector('.iN-tocca').getBoundingClientRect();
      return { dentro: t.left >= -1 && t.top >= -1 && t.right <= innerWidth + 1 && t.bottom <= innerHeight + 1, piena: Math.abs(t.width - innerWidth) < 2 || Math.abs(t.height - innerHeight) < 2,
        capitano: scritta('.iN-fascia', true), tocca: scritta('.iN-tocca'), toccaSi: tocca.bottom <= innerHeight && tocca.top > innerHeight / 2, largo: document.documentElement.scrollWidth <= innerWidth };
    });
    ok(iN.dentro && iN.piena, `${M}: la tavola dell'ingresso non sta nello schermo`);
    ok(iN.capitano >= 12 && iN.tocca >= 12, `${M}: scritte dell'ingresso piccole (Capitano ${iN.capitano.toFixed(1)}, Tocca ${iN.tocca})`);
    ok(iN.toccaSi, `${M}: «Tocca per entrare» non si vede in basso`);
    ok(iN.largo, `${M}: l'ingresso fa scorrere la pagina di lato`);
    if (out) await pg.screenshot({ path: `${out}/nuova-ingresso-${M}.png` });
    await pg.tap('#ingressoN');
    await pg.waitForSelector('#ingressoN', { state: 'detached', timeout: 3000 }).catch(() => guai.push(`${M}: l'ingresso non se ne va al tocco`));
    await pg.goto(indirizzo, { waitUntil: 'load' });
    await pg.waitForSelector('#p-gioca .battaglia');
    ok(!(await pg.$('#ingressoN')), `${M}: nelle prove senza ?ingresso=1 l'ingresso compare lo stesso`);
    await pg.evaluate(() => { window.__fermo = true; return document.fonts.ready; });
    await pg.waitForTimeout(300);
    for (const s of ['.su', '.giu', '#p-gioca']) for (const g of await pg.evaluate(misura, s)) guai.push(`${M} ${s}: ${g}`);
    const gioca = await pg.evaluate(() => { const p = document.querySelector('#p-gioca'); return { sta: p.scrollHeight <= p.clientHeight + 1, si: document.querySelector('.tab.si').dataset.va }; });
    ok(gioca.sta, `${M}: Gioca non sta nello schermo`);
    ok(gioca.si === 'gioca', `${M}: si apre su ${gioca.si}, non su Gioca`);
    if (out) await pg.screenshot({ path: `${out}/nuova-gioca-${M}.png` });

    // una partita di prova vinta
    await pg.tap('.battaglia'); await pg.waitForSelector('#finestraN:not(.nas) [data-fa="0"]');
    if (out && w === 390) await pg.screenshot({ path: `${out}/nuova-prova-${M}.png` });
    await pg.tap('#finestraN [data-fa="0"]'); await pg.waitForSelector('#finestraN .esito');
    for (const g of await pg.evaluate(misura, '#finestraN')) guai.push(`${M} esito: ${g}`);
    if (out && w === 390) await pg.screenshot({ path: `${out}/nuova-vinta-${M}.png` });
    let S = await pg.evaluate(() => window.__nuova.stato());
    ok(S.trofei === 30 && S.buste[0] && S.corone.n === 3, `${M}: dopo la vittoria ${JSON.stringify({ trofei: S.trofei, busta: S.buste[0], corone: S.corone })}`);
    await pg.tap('#finestraN [data-chiudi]');

    // la busta: si avvia, passano le ore, si apre
    await pg.tap('[data-busta="0"]'); await pg.waitForSelector('#finestraN [data-fa="avvia"]');
    for (const g of await pg.evaluate(misura, '#finestraN')) guai.push(`${M} busta: ${g}`);
    await pg.tap('#finestraN [data-fa="avvia"]');
    ok(await pg.isVisible('.posto.apre'), `${M}: la busta non si sta aprendo`);
    if (out && w === 390) await pg.screenshot({ path: `${out}/nuova-apre-${M}.png` });
    const prima = Object.values(S.carte).reduce((s, c) => s + c.copie, 0);
    await pg.evaluate(() => window.__nuova.avanti(13 * 3600e3));
    await pg.tap('.posto.pronta'); await pg.waitForSelector('#premio:not(.nas) #prOk');
    if (out && w === 390) await pg.screenshot({ path: `${out}/nuova-premio-${M}.png` });
    await pg.tap('#prOk'); await pg.waitForTimeout(200);
    S = await pg.evaluate(() => window.__nuova.stato());
    ok(!S.buste[0] && Object.values(S.carte).reduce((s, c) => s + c.copie, 0) > prima, `${M}: la busta aperta non ha dato carte`);

    // il Mazzo dalla barra
    await pg.tap('.tab[data-va="mazzo"]'); await pg.waitForTimeout(700);
    const mazzo = await pg.evaluate(() => ({ si: document.querySelector('.tab.si').dataset.va, carte: document.querySelectorAll('#p-mazzo [data-posto]').length, vista: Math.round(document.querySelector('#p-mazzo').getBoundingClientRect().left) }));
    ok(mazzo.si === 'mazzo' && mazzo.carte === 8 && mazzo.vista === 0, `${M}: Mazzo ${JSON.stringify(mazzo)}`);
    for (const g of await pg.evaluate(misura, '#p-mazzo')) guai.push(`${M} #p-mazzo: ${g}`);
    if (out) await pg.screenshot({ path: `${out}/nuova-mazzo-${M}.png` });
    // una carta della collezione al primo posto del mazzo
    await pg.evaluate(() => { window.__nuova.stato().carte.barriera = { livello: 1, copie: 3 }; window.__nuova.avanti(0); });
    await pg.tap('#p-mazzo [data-carta="barriera"]'); await pg.waitForSelector('#finestraN [data-fa="usa"]');
    for (const g of await pg.evaluate(misura, '#finestraN')) guai.push(`${M} carta: ${g}`);
    if (out && w === 390) await pg.screenshot({ path: `${out}/nuova-carta-${M}.png` });
    await pg.tap('#finestraN [data-fa="usa"]'); await pg.waitForSelector('.scegli');
    await pg.tap('#p-mazzo [data-posto="0"]', { force: true });
    S = await pg.evaluate(() => window.__nuova.stato());
    ok(S.mazzi[0][0] === 'barriera', `${M}: la carta non è entrata nel mazzo (${S.mazzi[0][0]})`);

    // scorrendo col dito si arriva al Negozio
    await pg.evaluate(() => document.querySelector('#pagine').scrollTo({ left: 0, behavior: 'instant' })); await pg.waitForTimeout(300);
    ok(await pg.evaluate(() => document.querySelector('.tab.si').dataset.va) === 'negozio', `${M}: scorrendo non si arriva al Negozio`);
    for (const g of await pg.evaluate(misura, '#p-negozio')) guai.push(`${M} #p-negozio: ${g}`);
    if (out && w === 390) await pg.screenshot({ path: `${out}/nuova-negozio-${M}.png` });

    // riaprendo la pagina lo stato c'è ancora
    await pg.reload({ waitUntil: 'load' }); await pg.waitForSelector('#p-gioca .battaglia');
    S = await pg.evaluate(() => window.__nuova.stato());
    ok(S.trofei === 30 && S.mazzi[0][0] === 'barriera', `${M}: lo stato non è rimasto dopo la riapertura`);
    await ctx.close();
  }
  // col telefono girato
  const pg = await br.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
  await pg.goto(indirizzo, { waitUntil: 'load' }); await pg.waitForSelector('#gira');
  ok(await pg.isVisible('#gira'), 'col telefono girato non compare «Gira il telefono»');
  await br.close(); srv.close();
  for (const g of guai) console.log('✗ ' + g);
  console.log(guai.length ? `home nuova: ${guai.length} problemi` : 'home nuova: tutto a posto alle tre misure');
  process.exitCode = guai.length ? 1 : 0;
});
