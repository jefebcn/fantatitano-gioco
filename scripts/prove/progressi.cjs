/* Prova del progresso sul server (Alex, 17/12: collezione, livelli, buste con le carte) in un browser vero. L'account
   dell'app è finto, ma il server no: le chiamate della home vanno alla funzione vera (supabase/funzioni/tretorri-partita,
   con le sue regole), che gira qui in Node con un database finto in memoria.
   Controlla:
   - entrando la home prende il progresso del server (monete, buste, collezione) al posto del suo;
   - una busta pronta la apre il server: le carte trovate finiscono nella collezione e si vedono nel premio;
   - avviare e aprire subito una busta passa dal server (i diamanti li toglie lui);
   - salire di livello dalla scheda della carta: copie e monete pagate sul server, «Liv. 2» sulla carta;
   - senza abbastanza copie il tasto è spento e dice quante ne mancano;
   - un cambio nel mazzo arriva al server; il premio delle 400 coppe del cammino lo dà il server;
   - se il server dice di no, la home lo dice e torna in pari.
   Uso: npm run build && node scripts/prove/progressi.cjs [cartella per le foto] */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..', 'public'), out = process.argv[2];
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0], f = path.join(root, decodeURIComponent(u.endsWith('/') ? u + 'index.html' : u));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
});
const ACCOUNT = `window.__account = {
  avvia: async () => ({ id: 't1', nome: 'Alex' }), carica: async () => null, salva: async () => ({ ok: true }), fantasy: async () => [],
  classifica: async () => [], classificaGenerale: async () => [], proprietario: async () => true, ammesso: async () => true, segna: async () => true,
  partita: async (corpo) => window.__server(corpo),
};`;

srv.listen(0, async () => {
  const { gestisci } = await import('../../supabase/funzioni/tretorri-partita/index.js');
  const { HOME_NUOVA: H } = await import('../../src/config.js');
  const N = await import('../../src/casa/nuova/stato.js');
  // il database finto: la riga di t1, con un progresso di partenza diverso da quello del telefono
  const progresso = { ...N.nuovo(), monete: 777, diamanti: 200, buste: [{ tipo: 'argento', apre: 0 }, { tipo: 'blu', apre: null }, null, null] };
  delete progresso.rev; delete progresso.conto;
  const riga = { coppe: 120, record: 450, arenaMax: 0, partite: { vittorie: 4, sconfitte: 2, pareggi: 0 }, versione: 0, dati: progresso };
  const chiamate = [];
  let diNo = false;
  const RPC = {
    tretorri_chi_sono: () => 't1',
    tretorri_srv_stato: () => ({ ...structuredClone(riga), aperte: [], oggi: 0 }),
    tretorri_srv_scrivi: ({ p_versione, p_valori, p_dati }) => {
      if (p_versione !== riga.versione) return null;
      Object.assign(riga, structuredClone(p_valori), { versione: riga.versione + 1 });
      if (p_dati) riga.dati = structuredClone(p_dati);
      return { versione: riga.versione, id: null };
    },
  };
  const finto = async (url, o) => new Response(JSON.stringify(RPC[url.split('/rpc/')[1]](JSON.parse(o.body))), { status: 200 });
  const ENV = { SUPABASE_URL: 'https://finto', SUPABASE_SECRET_KEYS: '{"default":"sb_secret_finto"}', SUPABASE_PUBLISHABLE_KEYS: '{"default":"sb_publishable_finto"}' };

  const br = await chromium.launch(), guai = [], ok = (c, cosa) => { if (!c) guai.push(cosa); };
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: out ? 2 : 1, hasTouch: true, isMobile: true });
  await ctx.addInitScript(() => { window.__nuovaServer = 'ws://127.0.0.1:9'; localStorage.setItem('sb-nskgzpbcssnpfuxmbepa-auth-token', '{"finto":true}'); });
  await ctx.route('**/nuova/account.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: ACCOUNT }));
  // il server vero, chiamato dalla pagina: risponde come Supabase (errore = { errore })
  await ctx.exposeFunction('__server', async (corpo) => {
    chiamate.push(corpo.azione);
    if (diNo) return null;
    const r = await gestisci(new Request('https://f/', { method: 'POST', headers: { Authorization: 'Bearer t1' }, body: JSON.stringify(corpo) }), ENV, finto);
    const j = await r.json();
    return r.ok ? j : { errore: j.errore };
  });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => guai.push(`errore nella pagina: ${e.message}`));
  const foto = async (n) => { if (out) await pg.screenshot({ path: path.join(out, `progressi-${n}.png`) }); };
  const S = () => pg.evaluate(() => window.__nuova.stato());
  try {
    await pg.goto(`http://localhost:${srv.address().port}/nuova/?vetrina=0`, { waitUntil: 'load' });
    await pg.waitForFunction(() => window.__nuova && window.__nuova.stato() && window.__nuova.stato().monete === 777, null, { timeout: 30000 })
      .catch(() => guai.push('entrando la home non prende il progresso del server'));
    let s = await S();
    ok(s.coppe === 120 && s.diamanti === 200 && s.buste[0] && s.buste[0].tipo === 'argento', `progresso adottato: ${JSON.stringify({ coppe: s.coppe, diamanti: s.diamanti, buste: s.buste })}`);

    // 1. la busta pronta la apre il server: carte nella collezione
    await pg.tap('#p-gioca .posto.pronta'); await pg.waitForSelector('#premio:not(.nas) #prOk', { timeout: 15000 });
    await pg.waitForTimeout(4000);
    await foto('1-busta');
    // monete e diamanti più almeno due carte, in formato fitto (tante figure piccole, non una sopra l'altra)
    const lista = await pg.evaluate(() => ({ n: document.querySelectorAll('#prL .pPremio').length, fitto: document.querySelector('#prL').classList.contains('pMolti'), testo: document.querySelector('#prL').innerText.replace(/\s+/g, ' ') }));
    await pg.tap('#prOk'); await pg.waitForTimeout(600);
    s = await S();
    const copie = Object.values(s.collezione).reduce((a, c) => a + c.copie, 0);
    ok(chiamate.includes('apri') && s.buste[0] === null && copie === H.buste.argento.carte && copie === Object.values(riga.dati.collezione).reduce((a, c) => a + c.copie, 0), `busta d'argento: ${copie} carte (server ${JSON.stringify(riga.dati.buste[0])})`);
    ok(lista.n >= 4 && lista.fitto, `nel premio non si vedono le carte: ${lista.n} premi «${lista.testo.slice(0, 120)}»`);

    // 2. avviare e aprire subito la busta blu: i diamanti li toglie il server
    await pg.tap('#p-gioca [data-busta="1"]'); await pg.waitForSelector('.fin [data-fa="avvia"]');
    await pg.tap('.fin [data-fa="avvia"]'); await pg.waitForTimeout(800);
    ok(riga.dati.buste[1].apre > Date.now(), 'la busta non parte sul server');
    await pg.tap('#p-gioca [data-busta="1"]'); await pg.waitForSelector('.fin [data-fa="subito"]');
    await pg.tap('.fin [data-fa="subito"]'); await pg.waitForSelector('#premio:not(.nas) #prOk', { timeout: 15000 });
    await pg.waitForTimeout(2200); await pg.tap('#prOk'); await pg.waitForTimeout(600);
    s = await S();
    ok(riga.dati.diamanti < 200 && s.diamanti === riga.dati.diamanti && s.buste[1] === null, `aprire subito: diamanti ${s.diamanti} (server ${riga.dati.diamanti})`);

    // 3. salire di livello dalla scheda: Nanni con le copie che servono
    riga.dati.collezione.nanni = { livello: 1, copie: 3 }; riga.dati.monete = 1000; riga.versione++;
    riga.dati.collezione.pasolini = { livello: 1, copie: 1 };
    await pg.evaluate(() => window.__nuova.rientro());
    await pg.waitForFunction(() => window.__nuova.stato().collezione.nanni.copie === 3, null, { timeout: 10000 }).catch(() => guai.push('la home non riprende il progresso nuovo'));
    await pg.tap('.giu .tab[data-va="mazzo"]'); await pg.waitForTimeout(700);
    ok(await pg.evaluate(() => !!document.querySelector('#p-mazzo .carta[data-carta="nanni"] .livello.sale')), 'sulla carta di Nanni non si vede che può salire');
    await pg.tap('#p-mazzo .carta[data-carta="nanni"]'); await pg.waitForSelector('.fin [data-fa="sali"]');
    await foto('2-scheda');
    await pg.tap('.fin [data-fa="sali"]'); await pg.waitForTimeout(900);
    s = await S();
    ok(s.collezione.nanni.livello === 2 && riga.dati.collezione.nanni.livello === 2 && riga.dati.monete === 1000 - H.livelli.monete[0] && s.monete === riga.dati.monete, `salire di livello: ${JSON.stringify(s.collezione.nanni)} monete ${s.monete}`);
    ok(/Liv\. 2/.test(await pg.evaluate(() => document.querySelector('#p-mazzo .carta[data-carta="nanni"] .livello').textContent)), 'sulla carta non c\'è «Liv. 2»');
    await pg.tap('.fin [data-chiudi]').catch(() => {});
    // senza copie il tasto è spento
    await pg.tap('#p-mazzo .carta[data-carta="pasolini"]'); await pg.waitForSelector('.fin [data-fa="sali"]');
    ok(await pg.evaluate(() => document.querySelector('.fin [data-fa="sali"]').disabled && /Manca|Mancano/.test(document.querySelector('.fin .livello-scheda').innerText)), 'senza copie si può salire');
    await pg.tap('.fin [data-chiudi]').catch(() => {});

    // 4. un cambio nel mazzo arriva al server
    await pg.evaluate(() => { const S = window.__nuova.stato(); S.attivo = 0; });
    const prima = chiamate.filter((c) => c === 'mazzo').length;
    await pg.tap('#p-mazzo .tiene .carta[data-carta="ulizio"]'); await pg.waitForTimeout(300);
    await pg.tap('#p-mazzo [data-usa="ulizio"]'); await pg.waitForTimeout(300);
    await pg.tap('#p-mazzo .carta[data-posto="0"]'); await pg.waitForTimeout(H.mazzo.manda + 900);
    ok(chiamate.filter((c) => c === 'mazzo').length === prima + 1 && riga.dati.mazzi[0].includes('ulizio'), `il mazzo non arriva al server: ${JSON.stringify(riga.dati.mazzi[0])}`);

    // 5. il premio delle 400 coppe del cammino lo dà il server
    await pg.tap('.giu .tab[data-va="gioca"]'); await pg.waitForTimeout(500);
    await pg.tap('[data-fa="modalita"]'); await pg.waitForSelector('#tendinaN [data-modo="cammino"]');
    await pg.tap('#tendinaN [data-modo="cammino"]'); await pg.waitForSelector('#schermoN [data-premio="400"]');
    await pg.tap('#schermoN [data-premio="400"]');
    // la busta d'oro mostra i premi uno alla volta: un tocco passa al prossimo, fino a «Continua»
    for (let i = 0; i < 40 && !(await pg.$('#premio:not(.nas) #prOk:visible')); i++) { await pg.waitForTimeout(500); await pg.mouse.click(195, 420); }
    await foto('3-cammino');
    await pg.waitForSelector('#premio:not(.nas) #prOk', { timeout: 15000 });
    await pg.tap('#prOk'); await pg.waitForTimeout(600);
    s = await S();
    ok(chiamate.includes('premio') && riga.dati.premi.includes(400) && !riga.dati.chiuse.includes('fusco') && !s.chiuse.includes('fusco'), 'il premio delle 400 coppe non passa dal server');
    await pg.tap('#schermoN [data-chiudi]').catch(() => {});

    // 6. il server dice di no: la home lo dice
    diNo = true;
    riga.dati.buste[2] = { tipo: 'blu', apre: 0 }; riga.versione++;
    await pg.evaluate(() => { window.__nuova.stato().buste[2] = { tipo: 'blu', apre: 0 }; window.__nuova.avanti(0); });
    await pg.tap('#p-gioca [data-busta="2"]'); await pg.waitForTimeout(900); await foto('4-di-no');
    ok(/non è andata/i.test(await pg.evaluate(() => (document.querySelector('.fin') || {}).innerText || '')), 'quando il server dice di no la home non lo dice');
  } catch (e) { guai.push(`la prova si è fermata: ${e.message}`); }
  await br.close(); srv.close();
  if (guai.length) { console.log(guai.map((g) => `✗ ${g}`).join('\n')); console.log(`progresso sul server: ${guai.length} problemi`); process.exit(1); }
  console.log('progresso sul server: tutto a posto (progresso adottato, buste con carte, aprire subito, livelli, mazzo, cammino, server che dice di no)');
});
