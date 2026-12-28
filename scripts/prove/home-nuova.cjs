/* Prova della home di Tre Torri (/nuova/, src/casa/nuova) alle tre misure di iPhone in verticale, in un browser vero:
   - scritte di almeno 12 punti (dentro le carte possono essere più piccole), tasti di almeno 44 punti, niente che esce
     di lato dallo schermo, Gioca che sta tutta nello schermo;
   - GIOCA apre la ricerca (sala del server irraggiungibile, come senza rete); il bot arriva in 3-5 secondi, senza mai
     dire che è un bot (la parola non si legge nella ricerca né nella fine partita) e la richiesta per la partita è pronta; l'esito lasciato
     dalla partita dà la fine partita con coppe e busta, uno estraneo non vale; la busta si apre con monete;
   - la coppa apre la tendina delle modalità e da lì il cammino delle coppe, con le arene e il segno dove sei; i premi
     pronti si contano sulla coppa e si prendono dal cammino (quello delle 400 apre Fusco, Tito resta chiuso);
   - la barra porta al Mazzo (tre mazzi, scheda col tratto, la rarità e sei numeri); una carta fuori entra nel mazzo; scorrendo col dito si
     cambia sezione; il plastico 3D dell'arena arriva senza errori;
   - il caricamento mostra un consiglio e la barra, se ne va da solo e lascia subito la home (niente seconda
     schermata d'ingresso);
   - riaprendo la pagina lo stato c'è ancora; col telefono girato compare «Gira il telefono»;
   - con un account finto: la copia dell'account con più partite arriva sul telefono, e i cambi tornano sull'account.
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
    // la sala del server non si raggiunge (porta chiusa): la ricerca va col bot, come senza rete
    await ctx.addInitScript(() => { window.__nuovaServer = 'ws://127.0.0.1:9'; });
    const pg = await ctx.newPage(), M = `${w}x${h}`;
    // sul computer i personaggi 3D non si scaricano mai dal bucket: il traffico gratis di Supabase è poco (12/12)
    pg.on('request', (r) => { if (r.url().includes('/personaggi/3d/') && /supabase/.test(r.url())) guai.push(`${M} modello 3D scaricato dal bucket: ${r.url()}`); });
    pg.on('pageerror', (e) => guai.push(`${M}: errore ${e.message}`));
    /* il caricamento (nelle prove si chiede con ?carica=1): Tito, un consiglio e la barra; se ne va da solo quando il
       plastico è pronto e lascia subito la home (la seconda schermata d'ingresso è tolta, Alex 13/12) */
    await pg.goto(indirizzo + '?carica=1', { waitUntil: 'commit' });
    await pg.waitForSelector('#caricaN .cr-consiglio:not([hidden])', { timeout: 10000 }).catch(() => guai.push(`${M}: il caricamento non mostra il consiglio`));
    const cr = await pg.evaluate(() => { const b = document.querySelector('#caricaN .cr-barra'); return b ? { dentro: b.getBoundingClientRect().bottom <= innerHeight, cifra: /^\d+%$/.test(b.textContent) } : null; });
    ok(cr && cr.dentro && cr.cifra, `${M}: barra del caricamento ${JSON.stringify(cr)}`);
    await pg.waitForSelector('#caricaN', { state: 'detached', timeout: 20000 }).catch(() => guai.push(`${M}: il caricamento non se ne va`));
    ok(!(await pg.$('#ingressoN')), `${M}: dopo il caricamento compare ancora la seconda schermata d'ingresso`);
    // la home, senza la vetrina 3D (si prova a parte): misure di Gioca
    await pg.goto(indirizzo + '?vetrina=0', { waitUntil: 'load' });
    await pg.waitForSelector('#p-gioca .gioca');
    await pg.evaluate(() => { window.__nuovaResta = true; return document.fonts.ready; });
    await pg.waitForTimeout(300);
    for (const s of ['.su', '.giu', '#p-gioca']) for (const g of await pg.evaluate(misura, s)) guai.push(`${M} ${s}: ${g}`);
    const gioca = await pg.evaluate(() => { const p = document.querySelector('#p-gioca'); return { sta: p.scrollHeight <= p.clientHeight + 1, si: document.querySelector('.tab.si').dataset.va, voci: [...document.querySelectorAll('.tab')].map((t) => t.dataset.va).join() }; });
    /* i tasti in basso (Alex, 13/12: «laggano»): toccandone uno si accende subito solo quello, senza le schede in
       mezzo, e la pagina arriva entro il tetto di HOME_NUOVA.schede; poi si torna a Gioca */
    if (w === 390) for (const k of ['eventi', 'premi', 'gioca']) {
      const r = await pg.evaluate((k) => new Promise((fatto) => {
        const p = document.getElementById('pagine'), i = [...document.querySelectorAll('.tab')].findIndex((b) => b.dataset.va === k), accese = [];
        const mo = new MutationObserver(() => { const a = document.querySelector('.tab.si').dataset.va; if (accese[accese.length - 1] !== a) accese.push(a); });
        mo.observe(document.querySelector('.giu'), { subtree: true, attributes: true, attributeFilter: ['class'] });
        const t0 = performance.now();
        document.querySelector(`.tab[data-va="${k}"]`).click();
        (function guarda() {
          if (Math.abs(p.scrollLeft - i * p.clientWidth) < 2 || performance.now() - t0 > 3000) { mo.disconnect(); return fatto({ ms: Math.round(performance.now() - t0), accese }); }
          requestAnimationFrame(guarda);
        })();
      }), k);
      ok(r.ms <= 600, `${M}: per arrivare a ${k} ci vogliono ${r.ms} ms`);
      ok(r.accese.length <= 1 && (!r.accese.length || r.accese[0] === k), `${M}: andando a ${k} si accendono anche altre schede (${r.accese.join(' → ')})`);
      await pg.waitForTimeout(150);
    }
    ok(gioca.sta, `${M}: Gioca non sta nello schermo`);
    // le colonne di tondi non coprono il nome dell'arena né la scritta della prossima arena (Alex, 13/12: buste più grandi)
    const col = await pg.evaluate(() => {
      const r = (s) => document.querySelector(s).getBoundingClientRect(), giu = r('#p-gioca .arena-giu'), su = r('#p-gioca .arena-su h1');
      return [...document.querySelectorAll('#p-gioca .colonna')].map((c) => { const b = c.getBoundingClientRect(); return { sotto: Math.round(giu.top - b.bottom), fianco: Math.round(b.left < su.left ? su.left - b.right : b.left - su.right) }; });
    });
    for (const c of col) ok(c.sotto >= 0 && c.fianco >= 0, `${M}: una colonna di tondi copre le scritte dell'arena ${JSON.stringify(c)}`);
    ok(gioca.si === 'gioca', `${M}: si apre su ${gioca.si}, non su Gioca`);
    ok(gioca.voci === 'premi,mazzo,gioca,squadra,eventi', `${M}: barra in basso ${gioca.voci}`);
    if (out) await pg.screenshot({ path: `${out}/nuova-gioca-${M}.png` });

    // la striscia del fantasy: senza accesso non c'è; con le righe del database sta sotto l'arena, in due righe, e porta a fantatitano.site
    ok(await pg.evaluate(() => document.querySelector('#p-gioca .fantasy').hidden), `${M}: la striscia del fantasy c'è senza accesso`);
    await pg.evaluate(() => window.__nuova.fantasy([{ lega: '<b>Titano</b>', attiva: true, giornata: 14, scade_at: new Date(Date.now() + 5 * 3600000 + 60000).toISOString(), fatta: false }]));
    const fs1 = await pg.evaluate(() => { const e = document.querySelector('#p-gioca .fantasy'), a = document.querySelector('#p-gioca .arena').getBoundingClientRect(), b = e.getBoundingClientRect();
      return { testo: e.innerText.replace(/\s+/g, ' '), href: e.href, fuori: e.target, dentro: b.bottom <= a.bottom + 1 && b.top >= a.top, bold: !!e.querySelector('b b') }; });
    ok(fs1.testo === 'Formazione da fare scade tra 5 h' && /fantatitano\.site\/#\/rosa\/formazione$/.test(fs1.href) && fs1.fuori === '' && fs1.dentro, `${M}: striscia da fare, nella stessa finestra ${JSON.stringify(fs1)}`);
    // la casetta in alto a sinistra torna alla home di Fantatitano, nella stessa finestra, e la barra non sborda
    const casa = await pg.evaluate(() => { const c = document.querySelector('.su .casa'), su = document.querySelector('.su'), r = c && c.getBoundingClientRect();
      return c && { href: c.href, fuori: c.target, primo: su.firstElementChild === c, visibile: r.width >= 30 && r.left >= 0, larga: su.scrollWidth <= su.clientWidth + 1 }; });
    ok(casa && /^https:\/\/fantatitano\.site\/#\/$/.test(casa.href) && casa.fuori === '' && casa.primo && casa.visibile && casa.larga, `${M}: la casetta per Fantatitano ${JSON.stringify(casa)}`);
    // nome, coppe e saldi non si toccano, nemmeno con numeri grandi e un nome lungo (Alex, 28/12: le coppe finivano sotto le monete)
    const barra = await pg.evaluate(() => { const S = window.__nuova.stato(), era = [S.nome, S.monete, S.diamanti, S.coppe], fuori = [];
      for (const [nome, monete, diamanti, coppe] of [['Hamilton', 2672, 236, 160], ['Un nome molto lungo', 99999, 9999, 12345], ['Jo', 1234567, 100, 0]]) {
        Object.assign(S, { nome, monete, diamanti, coppe }); window.__nuova.avanti(0);
        const q = [...document.querySelectorAll('.su .casa, .su .liv, .su .chi, .su .saldo, .su [data-impostazioni]')].map((e) => e.getBoundingClientRect());
        q.forEach((r, i) => { if (i && r.left < q[i - 1].right - 10.5) fuori.push(`${nome}: ${i}`); });
        const c = document.querySelector('.su .chi'), n = c.querySelector('small');
        if (n.scrollWidth > c.clientWidth || c.clientWidth < 44) fuori.push(`${nome}: coppe tagliate, ${c.clientWidth}px`);
        if (nome === 'Hamilton' && c.querySelector('b').scrollWidth > c.clientWidth) fuori.push('il nome non ci sta');
      }
      [S.nome, S.monete, S.diamanti, S.coppe] = era; window.__nuova.avanti(0); return fuori; });
    ok(!barra.length, `${M}: barra in alto ${JSON.stringify(barra)}`);
    if (out) await pg.screenshot({ path: `${out}/nuova-fantasy-${M}.png` });
    await pg.evaluate(() => window.__nuova.fantasy([{ lega: '<b>Titano</b>', attiva: true, giornata: 14, scade_at: new Date(Date.now() + 5 * 3600000).toISOString(), fatta: true }]));
    const fs2 = await pg.evaluate(() => { const e = document.querySelector('#p-gioca .fantasy'); return { testo: e.innerText.replace(/\s+/g, ' '), href: e.href, html: !!e.querySelector('b b') }; });
    ok(fs2.testo === 'Lega <b>Titano</b> Formazione OK' && !fs2.html && /#\/lega$/.test(fs2.href), `${M}: striscia formazione OK ${JSON.stringify(fs2)}`);
    for (const g of await pg.evaluate(misura, '#p-gioca')) guai.push(`${M} gioca col fantasy: ${g}`);
    await pg.evaluate(() => window.__nuova.fantasy(null));

    // GIOCA: la ricerca dell'avversario; dopo 3-5 secondi entra il bot e la richiesta per la partita è pronta
    await pg.tap('#p-gioca .gioca'); await pg.waitForSelector('#schermoN .ricerca');
    for (const g of await pg.evaluate(misura, '#schermoN')) guai.push(`${M} ricerca: ${g}`);
    if (out) await pg.screenshot({ path: `${out}/nuova-ricerca-${M}.png` });
    const quando = Date.now();
    await pg.waitForSelector('#schermoN .ricerca.trovato', { timeout: 8000 }).catch(() => guai.push(`${M}: il bot non arriva`));
    const dopo = Date.now() - quando;
    ok(dopo > 2000 && dopo < 6000, `${M}: il bot arriva dopo ${dopo} millesimi, non tra 3 e 5 secondi`);
    const ric = await pg.evaluate(() => ({ r: JSON.parse(sessionStorage.getItem('tretorri.richiesta')), nome: document.querySelector('.lato.suo b').textContent, S: window.__nuova.stato() }));
    const r = ric.r || {};
    ok(r.versione === 1 && r.seed > 0 && r.seed === ric.S.ultimoSeed && r.mazzo.length === 8 && r.livelloBot === 'primo' && r.avversario.nome === ric.nome && r.ritorno === '/nuova/',
      `${M}: richiesta per la partita ${JSON.stringify(r)}`);
    if (out) await pg.screenshot({ path: `${out}/nuova-trovato-${M}.png` });
    ok(!/\bbot\b/i.test(await pg.evaluate(() => document.body.innerText)), `${M}: la parola «bot» si legge nella ricerca`);

    // tornando dalla partita con l'esito: fine partita, coppe e busta
    await pg.evaluate((seed) => sessionStorage.setItem('tretorri.esito', JSON.stringify({ versione: 1, seed, esito: 'vittoria', motivo: 'tempo', corone: [2, 1], durata: 181, cardUsate: { azzurro: 4, tordella: 1 } })), r.seed);
    await pg.goto(indirizzo + '?vetrina=0', { waitUntil: 'load' }); await pg.waitForSelector('#schermoN .fine');
    ok(!/\bbot\b/i.test(await pg.evaluate(() => document.body.innerText)), `${M}: la parola «bot» si legge nella fine partita`);
    await pg.evaluate(() => { window.__nuovaResta = true; });
    for (const g of await pg.evaluate(misura, '#schermoN')) guai.push(`${M} fine: ${g}`);
    if (out) await pg.screenshot({ path: `${out}/nuova-fine-${M}.png` });
    let S = await pg.evaluate(() => window.__nuova.stato());
    ok(S.coppe === 30 && S.buste[0] && S.partite.vittorie === 1 && S.ultimoSeed === 0, `${M}: dopo la vittoria ${JSON.stringify({ coppe: S.coppe, busta: S.buste[0] })}`);
    ok(await pg.evaluate(() => !sessionStorage.getItem('tretorri.esito') && !sessionStorage.getItem('tretorri.richiesta')), `${M}: l'esito resta nella memoria`);
    await pg.tap('#schermoN [data-fa="casa"]');
    // l'esito di un'altra partita, con un altro seed, non vale. Annulla ferma la ricerca
    await pg.evaluate(() => sessionStorage.setItem('tretorri.esito', JSON.stringify({ versione: 1, seed: 999, esito: 'vittoria', motivo: 'tempo', corone: [3, 0], durata: 60, cardUsate: {} })));
    await pg.goto(indirizzo + '?vetrina=0', { waitUntil: 'load' }); await pg.waitForSelector('#p-gioca .gioca');
    await pg.evaluate(() => { window.__nuovaResta = true; });
    ok(!(await pg.$('#schermoN .fine')) && (await pg.evaluate(() => window.__nuova.stato().coppe)) === 30, `${M}: un esito estraneo è stato contato`);
    await pg.tap('#p-gioca .gioca'); await pg.waitForSelector('#schermoN [data-annulla]');
    await pg.tap('#schermoN [data-annulla]');
    ok(await pg.evaluate(() => document.querySelector('#schermoN').classList.contains('nas')), `${M}: Annulla non chiude la ricerca`);

    // la busta: si avvia, passano le ore, si apre con monete (e diamanti)
    await pg.tap('[data-busta="0"]'); await pg.waitForSelector('#finestraN [data-fa="avvia"]');
    for (const g of await pg.evaluate(misura, '#finestraN')) guai.push(`${M} busta: ${g}`);
    await pg.tap('#finestraN [data-fa="avvia"]');
    ok(await pg.isVisible('.posto.apre'), `${M}: la busta non si sta aprendo`);
    const monete = S.monete;
    await pg.evaluate(() => window.__nuova.avanti(13 * 3600e3));
    await pg.tap('.posto.pronta'); await pg.waitForSelector('#premio:not(.nas) #prOk');
    if (out && w === 390) await pg.screenshot({ path: `${out}/nuova-premio-${M}.png` });
    await pg.tap('#prOk'); await pg.waitForTimeout(200);
    S = await pg.evaluate(() => window.__nuova.stato());
    ok(!S.buste[0] && S.monete > monete, `${M}: la busta aperta non ha dato monete`);

    /* la coppa a destra di GIOCA apre la tendina delle modalità (il cammino e la sfida a un amico, niente «In
       arrivo»); il cammino ha tutte le arene e il segno con le coppe, e OK lo chiude */
    await pg.tap('[data-fa="modalita"]'); await pg.waitForSelector('#tendinaN .modo[data-modo="cammino"]');
    ok(await pg.evaluate(() => document.querySelectorAll('#tendinaN .modo').length === 2 && !/in arrivo/i.test(document.querySelector('#tendinaN').textContent) && !!document.querySelector('#tendinaN .modo[data-modo="amico"]')), `${M}: la tendina non ha solo il cammino e la sfida a un amico`);
    await pg.tap('#tendinaN [data-modo="cammino"]'); await pg.waitForSelector('#schermoN .cammino');
    const cm = await pg.evaluate(() => { const tu = document.querySelector('.cm-tu'), l = document.querySelector('.cm-strada-tutta').getBoundingClientRect(); const t = tu && tu.getBoundingClientRect();
      return { arene: document.querySelectorAll('.cm-arena').length, tu: !!tu && t.top >= l.top && t.bottom <= l.bottom, tendina: document.querySelector('#tendinaN').classList.contains('nas') }; });
    ok(cm.arene === 3 && cm.tu && cm.tendina, `${M}: cammino ${JSON.stringify(cm)}`);
    for (const g of await pg.evaluate(misura, '#schermoN')) guai.push(`${M} cammino: ${g}`);
    await pg.tap('#schermoN [data-chiudi]');
    ok(await pg.evaluate(() => document.querySelector('#schermoN').classList.contains('nas')), `${M}: OK non chiude il cammino`);
    /* i premi del cammino: con un record di 450 coppe la coppa mostra quanti premi aspettano; quello delle 400 dà la
       busta d'oro e apre Fusco, poi si torna al cammino col premio preso */
    await pg.evaluate(() => { window.__nuova.stato().record = 450; window.__nuova.avanti(0); });
    const pronti = await pg.evaluate(() => document.querySelector('[data-fa="modalita"] .segno')?.textContent);
    ok(pronti === '6', `${M}: sulla coppa i premi pronti sono «${pronti}», non 6`);
    await pg.tap('[data-fa="modalita"]'); await pg.waitForSelector('#tendinaN .da-prendere');
    await pg.tap('#tendinaN [data-modo="cammino"]'); await pg.waitForSelector('#schermoN [data-premio="400"]');
    for (const g of await pg.evaluate(misura, '#schermoN')) guai.push(`${M} cammino coi premi: ${g}`);
    if (out && w === 390) { await pg.evaluate(() => document.querySelector('[data-premio="400"]').scrollIntoView({ block: 'center' })); await pg.screenshot({ path: `${out}/nuova-premi-cammino-${M}.png` }); }
    await pg.tap('#schermoN [data-premio="400"]'); await pg.waitForSelector('#premio:not(.nas) #prOk');
    if (out && w === 390) await pg.screenshot({ path: `${out}/nuova-premio-fusco-${M}.png` });
    await pg.tap('#prOk'); await pg.waitForSelector('#schermoN .cammino');
    S = await pg.evaluate(() => window.__nuova.stato());
    const presi = await pg.evaluate(() => ({ preso: !!document.querySelector('.cm-premio.preso img'), pronti: document.querySelectorAll('[data-premio]').length }));
    ok(!S.chiuse.includes('fusco') && S.chiuse.includes('tito') && S.premi.includes(400) && presi.preso && presi.pronti === 5, `${M}: premio delle 400 ${JSON.stringify({ chiuse: S.chiuse, premi: S.premi, ...presi })}`);
    await pg.tap('#schermoN [data-chiudi]');
    // le frecce della scheda attiva: da Gioca quella a sinistra porta a Mazzo
    await pg.tap('.tab.si .fr.sx'); await pg.waitForTimeout(700);
    ok(await pg.evaluate(() => document.querySelector('.tab.si').dataset.va) === 'mazzo', `${M}: la freccia a sinistra di Gioca non porta a Mazzo`);
    // il Mazzo dalla barra: 8 carte, tre mazzi, la scheda di una carta, una carta fuori entra nel mazzo
    await pg.tap('.tab[data-va="mazzo"]'); await pg.waitForTimeout(700);
    const mazzo = await pg.evaluate(() => ({ si: document.querySelector('.tab.si').dataset.va, carte: document.querySelectorAll('#p-mazzo [data-posto]').length, mazzi: document.querySelectorAll('#p-mazzo [data-mazzo]').length, vista: Math.round(document.querySelector('#p-mazzo').getBoundingClientRect().left) }));
    ok(mazzo.si === 'mazzo' && mazzo.carte === 8 && mazzo.mazzi === 3 && mazzo.vista === 0, `${M}: Mazzo ${JSON.stringify(mazzo)}`);
    for (const g of await pg.evaluate(misura, '#p-mazzo')) guai.push(`${M} #p-mazzo: ${g}`);
    // i nomi stanno interi nella fascia della carta (il più lungo è CONTROPIEDE), nel mazzo e nella scheda
    const tagliati = (sel) => pg.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => e.scrollWidth > e.clientWidth).map((e) => e.textContent), sel);
    ok(!(await tagliati('#p-mazzo .carta .nome')).length, `${M}: nomi tagliati sulle carte del mazzo: ${(await tagliati('#p-mazzo .carta .nome')).join(', ')}`);
    // Contropiede è fuori dal mazzo: il tocco apre «Usa» e «Info», la scheda si apre con «Info»
    await pg.tap('#p-mazzo [data-carta="contropiede"]'); await pg.tap('#p-mazzo .bolla [data-info]'); await pg.waitForSelector('#finestraN .scheda');
    ok(!(await tagliati('#finestraN .carta .nome')).length, `${M}: nome tagliato nella scheda di Contropiede`);
    await pg.tap('#finestraN [data-chiudi]');
    // Tito è ancora chiuso: grigio col lucchetto, il tocco apre la scheda che dice a quante coppe si apre, senza «Usa»
    await pg.tap('#p-mazzo .tiene.chiusa [data-carta="tito"]'); await pg.waitForSelector('#finestraN .scheda');
    ok(!(await pg.$('#finestraN [data-fa="usa"]')) && (await pg.textContent('#finestraN .tasti')).includes('800 coppe'), `${M}: la scheda di Tito chiuso non dice le 800 coppe`);
    await pg.tap('#finestraN [data-chiudi]');
    if (out) await pg.screenshot({ path: `${out}/nuova-mazzo-${M}.png` });
    await pg.tap('#p-mazzo [data-carta="azzurro"]'); await pg.waitForSelector('#finestraN .tratto');
    for (const g of await pg.evaluate(misura, '#finestraN')) guai.push(`${M} scheda: ${g}`);
    ok((await pg.textContent('#finestraN .tratto')).includes('Deltaplano'), `${M}: la scheda di Azzurro non dice Deltaplano`);
    // la scheda completa (passo 3.5): rarità e sei numeri, tra cui gittata e bersagli, niente tagliato
    const scheda = await pg.evaluate(() => ({ rarita: document.querySelector('#finestraN .rarita')?.textContent, numeri: [...document.querySelectorAll('#finestraN .numeri small')].map((e) => e.textContent), tagli: [...document.querySelectorAll('#finestraN .numeri b, #finestraN .rarita')].filter((e) => e.scrollWidth > e.clientWidth + 1).length }));
    ok(scheda.rarita === 'Epica' && scheda.numeri.length === 6 && scheda.numeri.includes('Gittata') && scheda.numeri.includes('Bersagli') && !scheda.tagli, `${M}: scheda di Azzurro ${JSON.stringify(scheda)}`);
    if (out) await pg.screenshot({ path: `${out}/nuova-scheda-${M}.png` });
    await pg.tap('#finestraN [data-chiudi]');
    const fuori = await pg.evaluate(() => document.querySelector('#p-mazzo .carta:not([data-posto])').dataset.carta);
    /* la sostituzione guidata (passo 3.6): toccando una carta fuori escono «Usa» e «Info»; «Info» apre la scheda col
       suo «Usa nel mazzo»; con «Usa» in cima c'è chi entra e una carta del mazzo è consigliata; toccandola la nuova
       entra lì e una riga dice chi è uscito */
    await pg.tap(`#p-mazzo [data-carta="${fuori}"]`); await pg.waitForSelector('#p-mazzo .bolla [data-info]');
    await pg.tap('#p-mazzo .bolla [data-info]'); await pg.waitForSelector('#finestraN [data-fa="usa"]');
    await pg.tap('#finestraN [data-chiudi]');
    await pg.tap(`#p-mazzo [data-carta="${fuori}"]`); await pg.waitForSelector('#p-mazzo .bolla [data-usa]');
    await pg.tap('#p-mazzo .bolla [data-usa]'); await pg.waitForSelector('.scegli');
    const guida = await pg.evaluate(() => ({ consigli: document.querySelectorAll('#p-mazzo .consigliata').length, posto: document.querySelector('#p-mazzo .carta.consigliato')?.dataset.posto, scritta: document.querySelector('.scegli b').textContent }));
    ok(guida.consigli === 1 && guida.posto !== undefined && guida.scritta.length > 0, `${M}: guida alla sostituzione ${JSON.stringify(guida)}`);
    for (const g of await pg.evaluate(misura, '#p-mazzo')) guai.push(`${M} sostituzione: ${g}`);
    if (out) await pg.screenshot({ path: `${out}/nuova-sostituzione-${M}.png` });
    const esce = await pg.evaluate((p) => window.__nuova.stato().mazzi[0][p], Number(guida.posto));
    // il mazzo torna su scorrendo piano: si tocca la carta quando è arrivato, non mentre passa sotto la barra
    await pg.waitForFunction(() => document.querySelector('#p-mazzo').scrollTop === 0, null, { timeout: 5000 }).catch(() => guai.push(`${M}: il mazzo non torna su per scegliere chi esce`));
    await pg.tap(`#p-mazzo [data-posto="${guida.posto}"]`, { force: true }); await pg.waitForSelector('#p-mazzo .cambiata');
    S = await pg.evaluate(() => window.__nuova.stato());
    ok(S.mazzi[0][Number(guida.posto)] === fuori && !S.mazzi[0].includes(esce), `${M}: la carta non è entrata al posto consigliato (${S.mazzi[0]})`);
    ok(await pg.evaluate(() => !document.querySelector('.scegli') && !!document.querySelector('#p-mazzo .carta.entra')), `${M}: dopo il cambio la guida resta aperta`);
    await pg.tap('#p-mazzo [data-mazzo="1"]');
    S = await pg.evaluate(() => window.__nuova.stato());
    ok(S.attivo === 1 && S.mazzi[1][0] !== fuori, `${M}: il secondo mazzo non si sceglie`);
    await pg.tap('#p-mazzo [data-mazzo="0"]');

    // scorrendo col dito si arriva a Premi; Eventi ha le missioni, Squadra senza accesso chiede di entrare
    await pg.evaluate(() => document.querySelector('#pagine').scrollTo({ left: 0, behavior: 'instant' })); await pg.waitForTimeout(300);
    ok(await pg.evaluate(() => document.querySelector('.tab.si').dataset.va) === 'premi', `${M}: scorrendo non si arriva a Premi`);
    for (const s of ['#p-premi', '#p-squadra', '#p-eventi']) for (const g of await pg.evaluate(misura, s)) guai.push(`${M} ${s}: ${g}`);
    if (out && w === 390) await pg.screenshot({ path: `${out}/nuova-premi-${M}.png` });
    // il mercato (Alex, 28/12). Il regalo si prende una volta sola, una carta si compra dopo la conferma
    const mA = await pg.evaluate(() => { const S = window.__nuova.stato(); S.monete = 1000; return { n: document.querySelectorAll('.mercato .offerta').length, carta: document.querySelectorAll('.mercato .offerta')[1].dataset.mercato }; });
    await pg.tap('.mercato .regalo'); await pg.waitForTimeout(300);
    const mB = await pg.evaluate(() => ({ monete: window.__nuova.stato().monete, spento: document.querySelector('.mercato .regalo').disabled }));
    await pg.tap(`.mercato [data-mercato="${mA.carta}"]`); await pg.waitForTimeout(300);
    const mC = await pg.evaluate(() => window.__nuova.stato().monete);
    await pg.tap('#finestraN [data-fa="prendi"]'); await pg.waitForTimeout(400);
    const mD = await pg.evaluate((k) => ({ monete: window.__nuova.stato().monete, copie: window.__nuova.stato().collezione[k].copie, spento: document.querySelector(`.mercato [data-mercato="${k}"]`).disabled, chiusa: document.querySelector('#finestraN').classList.contains('nas') }), mA.carta);
    ok(mA.n === 6 && mB.monete > 1000 && mB.spento && mC === mB.monete && mD.monete < mC && mD.copie > 0 && mD.spento && mD.chiusa, `${M}: mercato ${JSON.stringify([mA, mB, mC, mD])}`);
    // le missioni (Alex, 26/12). Sei righe più le due buste, e quella fatta si prende con «Prendi» una volta sola
    const primaMi = await pg.evaluate(() => { const S = window.__nuova.stato(); S.missioni.giorno.fatte = { partite: 9 }; return S.monete; });
    await pg.evaluate(() => window.__nuova.avanti(0));
    ok(await pg.evaluate(() => document.querySelectorAll('#p-eventi .missione').length === 8 && document.querySelectorAll('#p-eventi [data-missione]').length === 1 && document.querySelector('.tab[data-va="eventi"] .segno')?.textContent === '1'), `${M}: missioni o numerino sbagliati`);
    await pg.tap('.tab[data-va="eventi"]'); await pg.waitForTimeout(700);
    await pg.tap('#p-eventi [data-missione]'); await pg.waitForTimeout(300);
    ok(await pg.evaluate((p) => window.__nuova.stato().monete > p && !document.querySelector('#p-eventi [data-missione]') && !!document.querySelector('.mi-preso'), primaMi), `${M}: il premio della missione non si prende`);
    for (const g of await pg.evaluate(misura, '#p-eventi')) guai.push(`${M} #p-eventi: ${g}`);

    // riaprendo la pagina lo stato c'è ancora
    await pg.reload({ waitUntil: 'load' }); await pg.waitForSelector('#p-gioca .gioca');
    S = await pg.evaluate(() => window.__nuova.stato());
    ok(S.coppe === 30 && S.mazzi[0][Number(guida.posto)] === fuori, `${M}: lo stato non è rimasto dopo la riapertura`);

    // il plastico 3D dell'arena (una misura basta): lo script arriva, il plastico si monta senza errori e prende il
    // posto dell'immagine. I giocatori sopra ci sono solo se ci sono i modelli o le figurine, che in CI mancano
    if (w === 390) {
      await pg.goto(indirizzo, { waitUntil: 'load' });
      await pg.waitForFunction(() => window.__vetrina && window.__vetrina.pronto(), null, { timeout: 20000 }).catch(() => guai.push('il plastico 3D non arriva'));
      const v = await pg.evaluate(() => ({ n: window.__vetrina ? window.__vetrina.quanti() : -2, tela: !!document.querySelector('#vetrina.con3d canvas') }));
      ok(v.tela, `plastico 3D: la tela non c'è (${v.n} giocatori)`);
      if (out) await pg.screenshot({ path: `${out}/nuova-vetrina-${M}.png` });
    }
    await ctx.close();
  }
  // col telefono girato
  const pg = await br.newPage({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
  await pg.goto(indirizzo, { waitUntil: 'load' }); await pg.waitForSelector('#gira');
  ok(await pg.isVisible('#gira'), 'col telefono girato non compare «Gira il telefono»');
  /* L'iPhone con iOS 26 aperto dall'icona (registrazione e foto di Alex, 12-13/12): schermo 393×852, pagina che iOS
     apre alta 793, barra di stato 59, e sotto la pagina iOS non disegna niente. Il difetto di iOS qui non si può
     rifare: si controlla che la pagina aperta dall'icona sia alta quanto lo schermo intero (100vh, che su quel
     telefono vale 852), che dal browser resti com'era e che cinque tocchi sul
     livello mostrino le misure. */
  for (const home of [true, false]) {
    const reg = await br.newPage({ viewport: { width: 393, height: 793 } });
    await reg.addInitScript((h) => {
      Object.defineProperty(screen, 'height', { get: () => 852 }); Object.defineProperty(screen, 'width', { get: () => 393 });
      Object.defineProperty(navigator, 'standalone', { get: () => h });
      document.addEventListener('DOMContentLoaded', () => document.head.insertAdjacentHTML('beforeend', '<style>#sondaN{height:59px!important}</style>'));
    }, home);
    await reg.goto(indirizzo, { waitUntil: 'load' }); await reg.waitForTimeout(400);
    const f = await reg.evaluate(() => {
      const d = document.documentElement, alto = (e) => getComputedStyle(e).height;
      // 100vh in punti, misurato da un elemento a parte
      const v = document.createElement('div'); v.style.cssText = 'position:absolute;height:100vh'; document.body.appendChild(v);
      const vh = v.getBoundingClientRect().height + 'px'; v.remove();
      // qui 100% e 100vh misurano uguale: si cerca anche la regola nello stile
      const regola = [...document.styleSheets].some((f) => { try { return [...f.cssRules].some((r) => /html\.dalla-home/.test(r.selectorText || '') && r.style.height === '100vh'); } catch { return false; } });
      return { regola, classe: d.classList.contains('dalla-home'), html: alto(d), body: alto(document.body), vh };
    });
    if (home) ok(f.regola && f.classe && f.html === f.vh && f.body === f.vh, `iPhone dall'icona: la pagina non è alta quanto lo schermo intero (regola ${f.regola}, classe ${f.classe}, html ${f.html}, body ${f.body}, 100vh ${f.vh})`);
    else ok(!f.classe, 'iPhone dal browser: la pagina ha la classe «dalla-home»');
    // cinque tocchi sul livello mostrano le misure
    if (home) {
      // tocchi col mouse sul punto, senza le attese di Playwright, così stanno dentro i due secondi
      const c = await reg.evaluate(() => { const r = document.querySelector('.liv').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
      for (let i = 0; i < 5; i++) await reg.mouse.click(c[0], c[1]);
      const testo = await reg.evaluate(() => (document.querySelector('#misureN') || {}).textContent || '');
      ok(/manca giù 59/.test(testo) && /barra su 59/.test(testo), `cinque tocchi sul livello: le misure non compaiono o sono sbagliate («${testo.replace(/\n/g, ' · ')}»)`);
      if (out) await reg.screenshot({ path: `${out}/nuova-misure.png` });
    }
    await reg.close();
  }
  /* L'account Fantatitano (account.js), con uno finto al posto di Supabase: senza accesso nel browser lo script non si
     scarica; con l'accesso, la copia dell'account che ha giocato di più prende il posto di quella del telefono, il nome
     arriva dall'account e ogni cambio, poco dopo, va anche sull'account. */
  {
    const ctx = await br.newContext({ viewport: { width: 393, height: 852 } });
    let scaricato = 0;
    await ctx.route('**/nuova/account.js*', (r) => { scaricato++; r.fulfill({ contentType: 'text/javascript', body: `window.__account = {
      avvia: async () => ({ id: 'u1', nome: '<i>Alex</i>' }),
      carica: async () => window.__finto.dati,
      salva: async (d) => { window.__finto.salvati.push(JSON.parse(JSON.stringify(d))); return { ok: true }; } };` }); });
    const pg = await ctx.newPage();
    await pg.goto(indirizzo + '?vetrina=0', { waitUntil: 'load' }); await pg.waitForTimeout(500);
    ok(scaricato === 0, 'senza accesso nel browser lo script dell\'account si scarica lo stesso');
    // il telefono ha giocato 2 partite, l'account 7
    await pg.evaluate((sessione) => {
      localStorage.setItem(sessione, '{}');
      localStorage.setItem('ftg-nuova', JSON.stringify({ ...window.__nuova.stato(), coppe: 60, partite: { vittorie: 2, sconfitte: 0, pareggi: 0 } }));
    }, 'sb-nskgzpbcssnpfuxmbepa-auth-token');
    await pg.addInitScript(() => { window.__finto = { salvati: [], dati: { v: 2, coppe: 250, esperienza: 70, rev: 12, partite: { vittorie: 7, sconfitte: 0, pareggi: 0 } } }; });
    await pg.reload({ waitUntil: 'load' });
    const preso = await pg.waitForFunction(() => window.__nuova.stato().coppe === 250, null, { timeout: 5000 }).then(() => true, () => false);
    const a = await pg.evaluate(() => ({ S: window.__nuova.stato(), nome: document.querySelector('.su .chi b').textContent, salvati: window.__finto.salvati.length, telefono: JSON.parse(localStorage.getItem('ftg-nuova')) }));
    ok(scaricato === 1 && preso, `con l'accesso la copia dell'account (250 coppe) non ha preso il posto di quella del telefono (script ${scaricato}, coppe ${a.S.coppe})`);
    ok(a.S.conto === 'u1' && a.telefono.coppe === 250 && a.telefono.conto === 'u1', 'la copia scelta non è tornata sul telefono legata all\'account');
    ok(a.nome === 'iAlex/i', `il nome non arriva dall'account, ripulito («${a.nome}»)`);
    ok(a.salvati === 1, `dopo la scelta la copia non è stata rimessa sull'account (${a.salvati})`);
    // un cambio (il secondo mazzo) va sull'account poco dopo
    await pg.evaluate(() => document.querySelector('[data-mazzo="1"]').click());
    // HOME_NUOVA.account.ritardo (1500) e un po' di margine
    await pg.waitForTimeout(1900);
    const b = await pg.evaluate(() => window.__finto.salvati);
    ok(b.length === 2 && b[1].attivo === 1 && b[1].rev > b[0].rev, `il cambio di mazzo non è arrivato sull'account (${b.length} salvataggi)`);
    await ctx.close();
  }
  await br.close(); srv.close();
  for (const g of guai) console.log('✗ ' + g);
  console.log(guai.length ? `home nuova: ${guai.length} problemi` : 'home nuova: tutto a posto alle tre misure');
  process.exitCode = guai.length ? 1 : 0;
});
