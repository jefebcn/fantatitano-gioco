/* Prova del giro completo di Tre Torri in un browser vero, a misura di iPhone in verticale:
   home (/nuova/) → ricerca dell'avversario → partita (/tre-torri/) → risultato e ricompense nella home.
   - il livello del bot (scelto dalla prova: nella home non c'è più il tasto) arriva alla partita, che non lo chiede una seconda volta: il menu del
     prototipo non compare mai, né all'arrivo né alla fine;
   - mazzo, seed e nome dell'avversario sono quelli della richiesta; le carte Azione e Tito hanno il loro disegno;
   - in partita non c'è il tasto Arrenditi (non c'è nel video): c'è la pausa, che non ferma la partita e da cui si
     esce; uscire torna alla home come sconfitta (coppe mai sotto zero, statistiche aggiornate); uscendo dall'app e
     rientrando la partita è andata avanti del tempo passato fuori;
   - una vittoria, dopo una carta giocata davvero col dito, dà coppe, monete, busta e la carta più giocata;
   - la fine partita è una sola, nella home, con i tasti Rigioca (riparte la ricerca), Rivedi e Home;
   - Rivedi rigioca l'ultima partita con pausa, velocità (×1, ×2, ×4) ed esci, finisce come la partita vera (anche
     la resa) e non cambia statistiche né premi; si può rivedere anche dalla pagina Premi della home;
   - tornando dalla partita non compare la schermata di caricamento, il progresso resta riaprendo la pagina e nessuna
     pagina dà errori;
   - /tre-torri/ aperta da sola porta alla home; il menu del prototipo c'è solo con /tre-torri/?prova.
   La fine della partita vinta si forza dallo stato (Guaita avversaria giù): qui si prova il passaggio; le regole le
   provano «npm run replay» e «npm run sim».
   Uso: npm run build && [CARTELLA=/gioco] node scripts/prove/giro-tre-torri.cjs [cartella per le foto] */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..', 'public'), out = process.argv[2];
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary' };
/* Con CARTELLA=/gioco il gioco si serve sotto quella cartella, come dentro Fantatitano (fantatitano.site/gioco/): ogni
   indirizzo che ne esce (scritto dalla radice del sito) è un errore. Sempre un errore: un file chiesto che non c'è
   (per esempio cercato nella cartella sbagliata prima che la pagina sapesse la sua). */
// fuori: indirizzi chiesti fuori dalla cartella del gioco; mancanti: file chiesti che non ci sono, tranne i personaggi
// sul computer. Sono le cartelle di PERSONAGGI.cartelleProva, personaggi/ e poi mascotte/, provate in ordine. La copia
// locale può mancare, in CI manca sempre, e in mascotte/ c'è solo Tito: per gli altri la figura resta vuota.
// Tito deve esserci.
// Lo stesso per le figurine (FIGURINE.cartelleProva, personaggi/figurine/): senza la copia locale resta il modello.
const atteso = (u) => u === '/favicon.ico' || /\/tre-torri\/(personaggi\/|mascotte\/(?!tito\.glb$))[\w-]+\.glb$/.test(u.split('?')[0])
  || /\/tre-torri\/personaggi\/figurine\/[\w-]+\.webp$/.test(u.split('?')[0]);
const CARTELLA = process.env.CARTELLA || '', fuori = [], mancanti = [];
const srv = http.createServer((q, r) => {
  // l'icona del sito la chiede il browser da solo, alla radice: non è un indirizzo del gioco
  if (CARTELLA && !q.url.startsWith(CARTELLA + '/')) { if (q.url !== '/favicon.ico') fuori.push(q.url); r.writeHead(404); return r.end(); }
  const u = q.url.slice(CARTELLA.length).split('?')[0], f = path.join(root, decodeURIComponent(u.endsWith('/') ? u + 'index.html' : u)); fs.readFile(f, (e, d) => { if (e) { if (!atteso(q.url)) mancanti.push(q.url); r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });

srv.listen(0, async () => {
  const br = await chromium.launch(), guai = [], base = `http://localhost:${srv.address().port}${CARTELLA}`;
  const ok = (cond, cosa) => { if (!cond) guai.push(cosa); };
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  // in ogni pagina si segna se compare il menu del prototipo (i tasti del livello)
  // la sala del server non si raggiunge (porta chiusa): la ricerca va col bot, come senza rete
  await ctx.addInitScript(() => { window.__nuovaServer = 'ws://127.0.0.1:9'; });
  // sotto /gioco/ il gioco è riservato al proprietario (scripts/prove/riservato.cjs lo prova): qui si fa finta di esserlo
  if (CARTELLA) await ctx.addInitScript(() => { window.__nuovaProprietario = true; });
  await ctx.addInitScript(() => {
    window.__menuVisto = false;
    new MutationObserver(() => { if (document.querySelector('[data-livello]')) window.__menuVisto = true; }).observe(document, { childList: true, subtree: true });
  });
  const pg = await ctx.newPage();
  // sul computer i personaggi 3D non si scaricano mai dal bucket: il traffico gratis di Supabase è poco (12/12)
  pg.on('request', (r) => { if (r.url().includes('/personaggi/3d/') && /supabase/.test(r.url())) guai.push('modello 3D scaricato dal bucket: ' + r.url()); });
  pg.on('pageerror', (e) => guai.push(`errore nella pagina: ${e.message}`));
  pg.on('dialog', (d) => d.accept());
  const foto = async (n) => { if (out) await pg.screenshot({ path: `${out}/giro-${n}.png` }); };
  const home = () => pg.evaluate(() => {
    const S = window.__nuova.stato();
    return { coppe: S.coppe, monete: S.monete, partite: { ...S.partite }, buste: S.buste.map((b) => b && b.tipo) };
  });

  // dalla home alla partita col livello chiesto: torna quello che la partita ha ricevuto
  async function vaiInPartita(livello) {
    await pg.evaluate((l) => window.__nuova.livelloBot(l), livello);
    ok(!(await pg.$('#p-gioca [data-fa="bot"]')), 'nella home c\'è ancora il tasto del bot');
    await pg.tap('#p-gioca .gioca');
    await pg.waitForURL('**/tre-torri/**', { timeout: 20000 });
    await pg.waitForFunction(() => window.treTorri && window.treTorri.stato() && document.querySelector('#schermo').hidden, null, { timeout: 90000 });
    const p = await pg.evaluate(() => {
      const s = window.treTorri.stato(), G = s.giocatori[0];
      return { richiesta: JSON.parse(sessionStorage.getItem('tretorri.richiesta')), livello: window.treTorri.livello(), nome: window.treTorri.nomeBot(),
        mazzo: [...G.mano, ...G.coda].sort(), seme: s.seme, menu: window.__menuVisto };
    });
    ok(!p.menu, `col bot ${livello}: all'arrivo compare il menu del prototipo`);
    ok(p.livello === livello && p.richiesta.livelloBot === livello, `il livello scelto nella home (${livello}) non è quello della partita (${p.livello})`);
    ok(p.nome === p.richiesta.avversario.nome, `il nome dell'avversario non è quello della ricerca (${p.nome} / ${p.richiesta.avversario.nome})`);
    ok(JSON.stringify(p.mazzo) === JSON.stringify(p.richiesta.mazzo.slice().sort()), 'il mazzo in partita non è quello della home');
    ok(p.seme === p.richiesta.seed, 'il seed della partita non è quello della richiesta');
    // le carte Azione e Tito hanno il loro disegno (file del sito), non una lettera su fondo chiaro
    await pg.waitForFunction(() => window.treTorri.senzaFigura(['rovesciata', 'fallo', 'contropiede', 'tito']).length === 0, null, { timeout: 15000 })
      .catch(() => guai.push('in partita le carte Azione o Tito restano senza disegno'));
    return p;
  }
  // dalla partita finita alla fine partita della home: torna le sue scritte
  async function tornaAllaHome(esito) {
    const menu = await pg.evaluate(() => window.__menuVisto);
    ok(!menu, `prima della ${esito} compare il menu del prototipo`);
    await pg.waitForURL('**/nuova/**', { timeout: 20000 }).catch(() => guai.push(`dopo la ${esito} non si torna alla home (${pg.url()})`));
    await pg.waitForSelector(`#schermoN .fine.${esito}`, { timeout: 10000 }).catch(() => guai.push(`la home non mostra la fine partita (${esito})`));
    ok(!(await pg.$('#caricaN')), `tornando dalla partita (${esito}) compare la schermata di caricamento`);
    return pg.evaluate(() => (document.querySelector('#schermoN .fine') || { innerText: '' }).innerText.replace(/\s+/g, ' '));
  }

  await pg.goto(`${base}/nuova/?vetrina=0`, { waitUntil: 'load' });
  await pg.waitForSelector('#p-gioca .gioca');
  const prima = await home();

  // 1. una resa col bot difficile, che non è la scelta di partenza né della home né del prototipo
  const contro = await vaiInPartita('difficile');
  await foto('1-partita');
  // qualche secondo di partita prima della resa, così c'è qualcosa da rivedere
  await pg.waitForTimeout(3000);
  ok(!(await pg.$('#resa')), 'in partita c\'è ancora il tasto Arrenditi');
  // uscendo dall'app per 20 secondi e rientrando la partita è andata avanti di 20 secondi: l'orologio del telefono si finge
  const fuoriA = await pg.evaluate(() => {
    const vero = Date.now, vis = (v) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); };
    const passo = window.treTorri.stato().passo;
    vis('hidden'); Date.now = () => vero() + 20000; vis('visible'); Date.now = vero;
    return passo;
  });
  await pg.waitForTimeout(300);
  const fuoriB = await pg.evaluate(() => window.treTorri.stato().passo);
  ok(fuoriB - fuoriA >= 400, `rientrando dopo 20 secondi fuori dall'app la partita non è andata avanti (dal passo ${fuoriA} al ${fuoriB})`);
  await pg.tap('#pausa');
  ok(await pg.$eval('#esci-partita', (e) => !e.hidden), 'la pausa non apre il riquadro per uscire');
  const pausaA = await pg.evaluate(() => window.treTorri.stato().passo);
  await pg.waitForTimeout(600);
  ok((await pg.evaluate(() => window.treTorri.stato().passo)) > pausaA, 'con il riquadro della pausa aperto la partita si ferma');
  await foto('1b-pausa');
  await pg.tap('#esci-partita [data-fa="esci"]');
  const persa = await tornaAllaHome('sconfitta');
  await foto('2-sconfitta');
  let ora = await home();
  ok(ora.partite.sconfitte === prima.partite.sconfitte + 1 && ora.partite.vittorie === prima.partite.vittorie, `dopo la resa le statistiche non contano una sconfitta (${JSON.stringify(ora.partite)})`);
  ok(ora.coppe === 0, `dopo la resa le coppe sono ${ora.coppe} (sotto zero non si scende)`);
  // contro chi si è giocato: il nome, mai la parola «bot» (Alex 15/12: il bot non si dichiara)
  ok(persa.toLowerCase().includes(contro.nome.toLowerCase()) && !/\bbot\b/i.test(persa), `la fine partita non dice contro chi si è giocato, o dice «bot»: «${persa}»`);
  // una sola schermata di risultato, con tre tasti: Rigioca, Rivedi e Home
  const tasti = await pg.$$eval('#schermoN .fine .tasti button', (bb) => bb.map((b) => b.textContent.trim()));
  ok(tasti.join('|') === 'Rigioca|Rivedi|Home', `i tasti della fine partita sono «${tasti.join('», «')}», non Rigioca, Rivedi e Home`);

  // 1b. Rivedi: la partita appena persa si rivede con pausa, velocità ed esci, finisce con la stessa resa e non conta due volte
  await pg.tap('#schermoN [data-fa="rivedi"]');
  await pg.waitForURL('**/tre-torri/?rivedi', { timeout: 20000 }).catch(() => guai.push(`il tasto Rivedi non apre il replay (${pg.url()})`));
  await pg.waitForFunction(() => window.treTorri && window.treTorri.stato() && !document.querySelector('#barra-replay').hidden, null, { timeout: 90000 })
    .catch(() => guai.push('nel replay non compaiono i tasti (pausa, velocità, esci)'));
  ok(await pg.$eval('#pausa', (e) => e.hidden), 'nel replay c\'è il tasto della pausa della partita');
  await pg.tap('#barra-replay [data-fa="pausa"]');
  const fermoA = await pg.evaluate(() => window.treTorri.stato().passo);
  await pg.waitForTimeout(600);
  const fermoB = await pg.evaluate(() => window.treTorri.stato().passo);
  ok(fermoA === fermoB, `in pausa il replay va avanti (dal passo ${fermoA} al ${fermoB})`);
  ok((await pg.$eval('#barra-replay [data-fa="pausa"]', (e) => e.textContent)) === 'Riprendi', 'in pausa il tasto non dice Riprendi');
  await foto('2b-replay-fermo');
  await pg.tap('#barra-replay [data-fa="veloce"]'); await pg.tap('#barra-replay [data-fa="veloce"]');
  ok((await pg.$eval('#barra-replay [data-fa="veloce"]', (e) => e.textContent)) === '4x', 'due tocchi sulla velocità non portano a 4x');
  await pg.tap('#barra-replay [data-fa="pausa"]');
  await pg.waitForSelector('#schermo #rivedi', { timeout: 30000 }).catch(() => guai.push('il replay non arriva alla fine'));
  const rivista = await pg.evaluate(() => { const s = window.treTorri.stato(), r = JSON.parse(localStorage.getItem('tretorri.replay')); return { passo: s.passo, resa: r.resa, motivo: s.esito && s.esito.motivo, vince: s.esito && s.esito.vince, menu: window.__menuVisto, rigioca: !!document.querySelector('#schermo #ancora') }; });
  ok(rivista.motivo === 'resa' && rivista.vince === 1 && rivista.passo === rivista.resa, `il replay non finisce come la partita (${JSON.stringify(rivista)})`);
  ok(!rivista.menu && !rivista.rigioca, 'alla fine del replay compare il menu o il Rigioca del prototipo');
  await foto('2c-replay-finito');
  await pg.tap('#schermo #menu');
  await pg.waitForURL(/\/nuova\/$/, { timeout: 20000 }).catch(() => guai.push(`dal replay non si torna alla home (${pg.url()})`));
  await pg.waitForSelector('#p-gioca .gioca');
  ok(await pg.$eval('#schermoN', (e) => e.classList.contains('nas')), 'tornando dal replay compare di nuovo la fine partita');
  const dopoReplay = await home();
  ok(JSON.stringify(dopoReplay.partite) === JSON.stringify(ora.partite) && dopoReplay.coppe === ora.coppe && dopoReplay.monete === ora.monete, 'rivedere la partita cambia statistiche o premi');
  // dalla home l'ultima partita si rivede dalla pagina Premi; Esci riporta alla home
  await pg.tap('.giu .tab[data-va="premi"]');
  await pg.tap('#p-premi [data-fa="rivedi"]').catch(() => guai.push('nella pagina Premi non c\'è il tasto per rivedere l\'ultima partita'));
  await pg.waitForFunction(() => window.treTorri && window.treTorri.stato() && !document.querySelector('#barra-replay').hidden, null, { timeout: 90000 })
    .catch(() => guai.push('dalla pagina Premi il replay non parte'));
  await pg.tap('#barra-replay [data-fa="esci"]');
  await pg.waitForURL(/\/nuova\/$/, { timeout: 20000 }).catch(() => guai.push(`il tasto Esci del replay non riporta alla home (${pg.url()})`));
  await pg.waitForSelector('#p-gioca .gioca');
  await pg.tap('.giu .tab[data-va="gioca"]');
  await pg.waitForTimeout(300);

  // 2. una vittoria col bot facile: una carta giocata davvero (tocco sulla carta, tocco nel campo), poi la Guaita giù
  await vaiInPartita('facile');
  const carte = [0, 1, 2, 3].map((i) => 6.24 + i * (74.7 + 6.24) + 37);
  let giocate = 0;
  for (let i = 0; i < 16 && !giocate; i++) {
    await pg.touchscreen.tap(carte[i % 4], 790); await pg.waitForTimeout(200);
    // a metà tra il fiume e le nostre torri laterali (con l'inquadratura del 18/12 a 540 punti ci sono le torri)
    await pg.touchscreen.tap(i % 2 ? 300 : 95, 470); await pg.waitForTimeout(900);
    giocate = await pg.evaluate(() => window.treTorri.stato().giocatori[0].giocate);
  }
  ok(giocate > 0, 'toccando una carta e poi il campo non si gioca nessuna carta');
  await foto('3-carta-giocata');
  await pg.evaluate(() => { const s = window.treTorri.stato(), g = s.torri.find((t) => t.lato === 1 && t.principale); g.vita = 0; g.viva = false; s.giocatori[0].corone = 3; });
  const vinta = await tornaAllaHome('vittoria');
  await foto('4-vittoria');
  ora = await home();
  ok(ora.partite.vittorie === prima.partite.vittorie + 1, `dopo la vittoria le statistiche non la contano (${JSON.stringify(ora.partite)})`);
  ok(ora.coppe > 0, `dopo la vittoria le coppe sono ${ora.coppe}`);
  ok(ora.monete > prima.monete, `dopo la vittoria le monete non salgono (${prima.monete} → ${ora.monete})`);
  ok(ora.buste.filter(Boolean).length === 1, `dopo la vittoria le buste sono ${ora.buste.filter(Boolean).length}, non una`);
  ok(/pi[uù] giocata/i.test(vinta), `la fine partita non dice la carta più giocata: «${vinta}»`);
  // Rigioca: si riparte dalla ricerca, senza passare dalla home; poi si annulla per tornare alla home
  await pg.tap('#schermoN [data-fa="ancora"]');
  await pg.waitForSelector('#schermoN .ricerca', { timeout: 5000 }).catch(() => guai.push('col tasto Rigioca non parte la ricerca dell\'avversario'));
  await pg.evaluate(() => { window.__nuovaResta = true; });
  await pg.tap('#schermoN [data-annulla]').catch(() => guai.push('la ricerca partita da Rigioca non si può annullare'));
  await pg.waitForTimeout(300);
  await foto('5-home-aggiornata');
  ok((await pg.$$('#p-gioca .posti .posto:not(.vuoto)')).length === 1, 'la busta vinta non si vede nella home');

  // 3. riaprendo la home il progresso c'è ancora
  await pg.reload({ waitUntil: 'load' });
  await pg.waitForSelector('#p-gioca .gioca');
  const dopo = await home();
  ok(dopo.coppe === ora.coppe && dopo.partite.vittorie === ora.partite.vittorie && dopo.monete === ora.monete, 'riaprendo la home il progresso non c\'è più');

  // 4. chi apre la partita senza passare dalla home finisce nella home; il menu del prototipo c'è solo con «?prova»
  await pg.evaluate(() => { sessionStorage.removeItem('tretorri.richiesta'); sessionStorage.removeItem('tretorri.esito'); });
  await pg.goto(`${base}/tre-torri/`, { waitUntil: 'load' });
  await pg.waitForURL(/\/nuova\/$/, { timeout: 20000 }).catch(() => guai.push(`/tre-torri/ aperta da sola non porta alla home (resta su ${pg.url()})`));
  ok(!(await pg.evaluate(() => window.__menuVisto)), '/tre-torri/ aperta da sola mostra il menu del prototipo');
  await pg.goto(`${base}/tre-torri/?prova`, { waitUntil: 'load' });
  await pg.waitForSelector('[data-livello]', { timeout: 20000 }).catch(() => guai.push('/tre-torri/?prova non mostra il menu del prototipo'));

  await br.close(); srv.close();
  if (mancanti.length) guai.push(`file chiesti che non ci sono: ${[...new Set(mancanti)].join(', ')}`);
  if (fuori.length) guai.push(`indirizzi fuori dalla cartella ${CARTELLA}: ${[...new Set(fuori)].join(', ')}`);
  if (guai.length) { console.error(`giro di Tre Torri: ${guai.length} problemi\n- ${guai.join('\n- ')}`); process.exit(1); }
  console.log(`giro di Tre Torri: a posto (resa e vittoria dalla home; coppe ${ora.coppe}, monete ${prima.monete} → ${ora.monete}, busta ${ora.buste.filter(Boolean).join(', ')})`);
});
