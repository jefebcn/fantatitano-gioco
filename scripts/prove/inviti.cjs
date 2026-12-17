/* Prova degli inviti alla beta col link (Alex, 17/12; supabase/011-tretorri-inviti.sql), col sito servito sotto
   /gioco/ come fantatitano.site/gioco/ e l'account dell'app finto.
   - chi apre il link senza accesso: il codice sparisce dall'indirizzo, resta nel telefono, il velo dice di accedere;
   - poi con l'accesso: il codice si usa, il velo sparisce, «Benvenuto nella beta!», il codice si butta;
   - un invito già usato: il velo lo dice;
   - il proprietario crea un invito con una nota e ha il link da mandare.
   Uso: npm run build && node scripts/prove/inviti.cjs */
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..', 'public');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg' };
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0].replace(/^\/gioco/, ''), f = path.join(root, decodeURIComponent(u.endsWith('/') ? u + 'index.html' : u));
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
});
const CODICE = 'abcdef012345';
srv.listen(0, async () => {
  const br = await chromium.launch(), guai = [], ok = (c, cosa) => { if (!c) guai.push(cosa); };
  const base = `http://localhost:${srv.address().port}`;
  // chi: null senza accesso; amico con l'invito libero; tardi con l'invito già usato da un altro; alex, il proprietario
  const pagina = async (chi, codiceGiaSalvato = false) => {
    const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, permissions: ['clipboard-read', 'clipboard-write'] });
    await ctx.addInitScript(([c, codice, salvato]) => {
      window.__nuovaServer = 'ws://127.0.0.1:9';
      window.__chi = c;
      if (c) localStorage.setItem('sb-nskgzpbcssnpfuxmbepa-auth-token', '{"finto":true}');
      if (salvato && !sessionStorage.getItem('fatto')) { localStorage.setItem('tretorri.invito', codice); sessionStorage.setItem('fatto', '1'); }
    }, [chi, CODICE, codiceGiaSalvato]);
    await ctx.route('**/nuova/account.js*', (r) => r.fulfill({ contentType: 'text/javascript', body: `window.__account = {
      avvia: async () => ({ id: window.__chi, nome: 'Prova' }), carica: async () => null, salva: async () => ({ ok: true }), fantasy: async () => [],
      proprietario: async () => window.__chi === 'alex', ammesso: async () => window.__chi === 'alex' || window.__dentro === true,
      usaInvito: async (c) => { window.__usato = c; if (window.__chi === 'tardi') return 'usato'; if (c === '${CODICE}') { window.__dentro = true; return 'ok'; } return 'no'; },
      creaInvito: async (nota) => { window.__nota = nota; return '0123456789ab'; },
      inviti: async () => [{ codice: '${CODICE}', nota: 'Marco <b>', creato: new Date().toISOString(), scade: new Date(Date.now() + 864e5).toISOString(), usato: true }],
    };` }));
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => guai.push(`errore nella pagina: ${e.message}`));
    return { ctx, pg };
  };
  const velo = (pg) => pg.evaluate(() => { const v = document.getElementById('riservatoN'); return v ? v.innerText.replace(/\s+/g, ' ') : null; });
  try {
    // 1. il link aperto senza accesso
    const a = await pagina(null);
    await a.pg.goto(`${base}/gioco/nuova/?vetrina=0&invito=${CODICE.toUpperCase()}`, { waitUntil: 'load' });
    await a.pg.waitForTimeout(1500);
    const v1 = await velo(a.pg), s1 = await a.pg.evaluate(() => ({ url: location.search, codice: localStorage.getItem('tretorri.invito') }));
    ok(v1 && /Hai un invito per la beta/.test(v1) && /riapri il link/.test(v1), `senza accesso: ${v1}`);
    ok(!/invito=/.test(s1.url) && s1.codice === CODICE, `il codice non aspetta nel telefono: ${JSON.stringify(s1)}`);
    await a.ctx.close();
    // 2. con l'accesso: il codice salvato si usa, si entra
    const b = await pagina('amico', true);
    await b.pg.goto(`${base}/gioco/nuova/?vetrina=0`, { waitUntil: 'load' });
    await b.pg.waitForFunction(() => !document.getElementById('riservatoN'), null, { timeout: 15000 }).catch(() => guai.push('con l\'invito non si entra'));
    await b.pg.waitForTimeout(500);
    const s2 = await b.pg.evaluate(() => ({ usato: window.__usato, codice: localStorage.getItem('tretorri.invito'), fin: (document.querySelector('#finestraN') || {}).innerText || '' }));
    ok(s2.usato === CODICE && s2.codice === null && /Benvenuto nella beta/i.test(s2.fin), `invito usato: ${JSON.stringify(s2)}`);
    await b.ctx.close();
    // 3. un invito già usato da un altro
    const c = await pagina('tardi', true);
    await c.pg.goto(`${base}/gioco/nuova/?vetrina=0`, { waitUntil: 'load' });
    await c.pg.waitForTimeout(2000);
    const v3 = await velo(c.pg);
    ok(v3 && /già stato usato/.test(v3) && /Chiedi un invito nuovo/.test(v3), `invito già usato: ${v3}`);
    await c.ctx.close();
    // 4. il proprietario crea un invito
    const d = await pagina('alex');
    await d.pg.goto(`${base}/gioco/nuova/?vetrina=0`, { waitUntil: 'load' });
    await d.pg.waitForFunction(() => !document.getElementById('riservatoN'), null, { timeout: 15000 });
    await d.pg.tap('[data-va="premi"]'); await d.pg.waitForTimeout(600);
    await d.pg.tap('#p-premi [data-fa="inviti"]'); await d.pg.waitForSelector('#invitoNota', { timeout: 5000 });
    const elenco = await d.pg.evaluate(() => document.querySelector('#finestraN ul.inviti').innerHTML);
    ok(!/<b>Marco <b>/.test(elenco) && /Marco/.test(elenco) && /usato/.test(elenco), `elenco degli inviti: ${elenco}`);
    await d.pg.fill('#invitoNota', 'Giulia');
    await d.pg.tap('#finestraN [data-fa="crea"]'); await d.pg.waitForTimeout(500);
    const link = await d.pg.evaluate(() => (document.querySelector('#finestraN .link-sfida') || {}).innerText || '');
    ok(link === 'https://fantatitano.site/gioco/?invito=0123456789ab' && await d.pg.evaluate(() => window.__nota) === 'Giulia', `link dell'invito: ${link}`);
    await d.pg.tap('#finestraN [data-fa="manda"]'); await d.pg.waitForTimeout(500);
    const copiato = await d.pg.evaluate(() => navigator.clipboard.readText().catch(() => ''));
    ok(copiato === link, `il link non si copia: «${copiato}»`);
    await d.ctx.close();
  } catch (e) { guai.push(`la prova si è fermata: ${e.message}`); }
  await br.close(); srv.close();
  if (guai.length) { console.log(guai.map((g) => `✗ ${g}`).join('\n')); console.log(`inviti: ${guai.length} problemi`); process.exit(1); }
  console.log('inviti: tutto a posto (link senza accesso, invito usato, invito già usato, il proprietario crea e copia il link)');
});
