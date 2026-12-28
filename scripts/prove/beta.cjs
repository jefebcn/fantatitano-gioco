/* Prova della beta (fase 5) nella home, con l'account dell'app finto (account.js sostituito):
   - un tester: il tasto «Segnala» in alto, la segnalazione parte con telefono, schermo, versione e sezione; i momenti
     in coda (home e quelli lasciati prima) vanno al database con la piattaforma, e la coda si svuota; quelli rifiutati
     per la rete restano;
   - chi non è ammesso: niente tasto «Segnala», niente misure mandate;
   - il proprietario: in Premi il tasto delle misure, coi numeri e le segnalazioni messe solo come testo.
   Uso: npm run build && node scripts/prove/beta.cjs [cartella foto] */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..', 'public'), foto = process.argv[2];
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary' };
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0], f = path.join(root, decodeURIComponent(u.endsWith('/') ? u + 'index.html' : u));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
});
const MISURE = { tester: 12, aperta: true, attivi: 9, attivi7: 7, iniziano: 9, finiscono: 8, rigiocano: 6, tornano: 5, invitano: 3, partite: 41, durata_media: 166,
  per_livello: { primo: { partite: 10, vinte: 9 } }, per_tipo: { bot: 35, amico: 6 }, piattaforme: { android: 4, app_ios: 5 }, errori: {}, disconnessioni: { android: 2 }, lasciano: { home: 1 },
  segnalazioni: [{ quando: '2026-12-16T20:00:00Z', testo: '<img src=x onerror=alert(1)> il ponte sparisce', tecnici: { telefono: 'Pixel 7', schermo: '412x915@2.6', sezione: 'gioca', versione: '0.5-beta' }, squadra: 'Falchi' }] };
srv.listen(0, async () => {
  const br = await chromium.launch(), guai = [], ok = (c, cosa) => { if (!c) guai.push(cosa); };
  const base = `http://localhost:${srv.address().port}`;
  // chi: 'tester', 'fuori' o 'proprietario'
  const pagina = async (chi) => {
    const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: foto ? 2 : 1, hasTouch: true, isMobile: true,
      userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36' });
    await ctx.addInitScript(([c, m]) => {
      window.__nuovaServer = 'ws://127.0.0.1:9';
      localStorage.setItem('sb-nskgzpbcssnpfuxmbepa-auth-token', '{"finto":true}');
      // due momenti lasciati prima: uno passerà, l'altro torna indietro per la rete
      localStorage.setItem('tretorri.coda', JSON.stringify([{ e: 'partita_fine', d: { esito: 'vinta' } }, { e: 'busta_aperta', d: { tipo: 'blu', rete: 'no' } }]));
      window.__chi = c; window.__misure = m; window.__mandati = []; window.__segnalazioni = [];
    }, [chi, MISURE]);
    await ctx.route('**/nuova/account.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: `window.__account = {
      avvia: async () => ({ id: 'u1', nome: 'Alex' }), carica: async () => null, salva: async () => ({ ok: true }), fantasy: async () => [],
      proprietario: async () => window.__chi === 'proprietario', ammesso: async () => window.__chi !== 'fuori',
      segna: async (e, d, p) => { if (d && d.rete === 'no') return null; window.__mandati.push({ e, d, p }); return window.__chi === 'tester'; },
      segnala: async (t, tec) => { window.__segnalazioni.push({ t, tec }); return true; }, misure: async () => (window.__chi === 'proprietario' ? window.__misure : null) };` }));
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => guai.push(`errore nella pagina: ${e.message}`));
    pg.on('dialog', (d) => { guai.push('un testo è diventato codice'); d.dismiss(); });
    await pg.goto(`${base}/nuova/?vetrina=0`, { waitUntil: 'load' });
    await pg.waitForFunction(() => window.__nuova && window.__nuova.stato(), null, { timeout: 30000 });
    await pg.waitForTimeout(1500);
    return pg;
  };
  try {
    // 1. il tester
    const t = await pagina('tester');
    const m = await t.evaluate(() => ({ mandati: window.__mandati, coda: JSON.parse(localStorage.getItem('tretorri.coda') || '[]') }));
    ok(m.mandati.some((x) => x.e === 'home' && x.p === 'android') && m.mandati.some((x) => x.e === 'partita_fine'), `momenti non mandati: ${JSON.stringify(m.mandati)}`);
    ok(m.coda.length === 1 && m.coda[0].e === 'busta_aperta', `la coda non tiene solo quello rimasto per la rete: ${JSON.stringify(m.coda)}`);
    // «Segnala» sta nelle Impostazioni (Alex, 28/12)
    await t.tap('.su [data-impostazioni]'); await t.waitForTimeout(300);
    ok(!!(await t.$('.fin [data-fa="segnala"]')), 'il tester non ha il tasto Segnala');
    if (foto) await t.screenshot({ path: path.join(foto, 'beta-impostazioni.png') });
    await t.tap('.fin [data-fa="segnala"]'); await t.waitForTimeout(400);
    await t.fill('.fin .segnala-testo', 'Il ponte sparisce');
    if (foto) await t.screenshot({ path: path.join(foto, 'beta-segnala.png') });
    await t.tap('.fin [data-fa="manda"]'); await t.waitForTimeout(500);
    const s = await t.evaluate(() => window.__segnalazioni[0]);
    ok(s && s.t === 'Il ponte sparisce' && s.tec.telefono === 'Pixel 7' && s.tec.sezione === 'gioca' && /^\d+x\d+@/.test(s.tec.schermo) && s.tec.versione && s.tec.piattaforma === 'android', `segnalazione: ${JSON.stringify(s)}`);
    ok(/Grazie/.test(await t.evaluate(() => document.querySelector('.fin').innerText)), 'dopo l\'invio non dice grazie');
    ok(!(await t.$('#p-premi [data-fa="misure"]')), 'il tester vede le misure');
    // 2. chi non è ammesso
    const f = await pagina('fuori');
    await f.tap('.su [data-impostazioni]'); await f.waitForTimeout(300);
    ok(!(await f.$('.fin [data-fa="segnala"]')) && (await f.evaluate(() => window.__mandati.length)) === 0, 'chi non è ammesso segnala o manda misure');
    // 3. il proprietario
    const p = await pagina('proprietario');
    await p.tap('nav .tab[data-va="premi"]'); await p.waitForTimeout(700);
    await p.tap('#p-premi [data-fa="misure"]'); await p.waitForTimeout(600);
    const tx = await p.evaluate(() => ({ testo: document.querySelector('.fin').innerText.replace(/\s+/g, ' '), img: document.querySelectorAll('.fin .segnalazioni img').length }));
    ok(/Tester 12/.test(tx.testo) && /Rigiocano 6/.test(tx.testo) && /il ponte sparisce/.test(tx.testo) && /Falchi/.test(tx.testo) && tx.img === 0, `misure: ${tx.testo.slice(0, 200)}`);
    if (foto) await p.screenshot({ path: path.join(foto, 'beta-misure.png') });
  } catch (e) { guai.push(`errore: ${e.message}`); }
  await br.close(); srv.close();
  if (guai.length) { console.log('beta:\n- ' + guai.join('\n- ')); process.exit(1); }
  console.log('beta: tutto a posto (tester con Segnala e misure in coda, chi non è ammesso, misure del proprietario)');
});
