// Controllo fisso sulla conduzione (Alex, 11/12: «manca una parte di software che ci permetta di tenere sempre la stessa
// delineazione per le partite, come fa DLS»). Misura dove sta il pallone rispetto a chi lo porta, in due modi:
//   A. chi gioca conduce con la levetta nei sei modi di calamita.cjs (dritto, giri, inversione, zig-zag, quasi da fermo);
//   B. partite tra computer, ripetibili (stessi semi di diagnosi.cjs), su tutti quelli che portano palla.
// Si guarda la distanza in pianta tra pallone e bacino (mediana, 9 su 10, massimo), quanto spesso è oltre 1,2 m e quanto
// spesso il pallone resta alle spalle di chi corre: in Dream League, due partite misurate l'11/12, il pallone sta a
// 0,6-0,8 m, in corsa mai oltre 1,2 m e mai alle spalle (docs/dls-misure.md, in fondo).
// Due serie di soglie: DLS sono gli obiettivi, segnati con ✗ finché non ci si arriva, senza bloccare; LIMITI sono il
// cricchetto che blocca la PR se la conduzione peggiora rispetto a oggi. Quando una PR migliora i numeri, i LIMITI si
// abbassano lì, nella stessa PR, così la conduzione non può più tornare indietro.
// Uso: npm run build, poi node scripts/prove/conduzione.cjs [partite, di norma 2] (RADICE=cartella per una copia).
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const root = process.env.RADICE || path.join(__dirname, '../../public'), N = +process.argv[2] || 2, SEME = +process.env.SEME || 7;
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json' };
const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = path.join(root, u === '/' ? 'index.html' : decodeURIComponent(u)); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); });

// obiettivi di Dream League: mediana, 9 su 10 e massimo in metri, percentuali oltre 1,2 m e alle spalle
const DLS = { mediana: .8, p90: 1.1, massimo: 1.2, oltre: 2, spalle: 1 };
// il cricchetto: i valori di oggi con un piccolo margine. Il 12/12, col guinzaglio a 1,2 m e la frenata col pallone
// alle spalle (COND.dietro), con la levetta tutti i modi insieme: mediana 0,73, 9 su 10 1,04, massimo 1,29, oltre 1,2 m
// 3%, alle spalle 6%, e in un modo solo fino al 16% alle spalle (zig-zag, nei tagli in scatto); nelle partite 0,75, 1,08,
// 1,33, 4%, 5%. L'11/12, prima: 0,75, 1,13, 1,52, 7%, 13% (un modo fino al 26%) e 0,73, 1,06, 1,62, 5%, 17%. Prima delle
// velocità nuove del 28/11: 0,71, 0,93, 1,39, 4%, 8% e 0,73, 1,01, 1,58, 3%, 7%. `modo` vale per ognuno dei sei modi
const LIMITI = {
  modo: { massimo: 1.4, spalle: 20 },
  levetta: { mediana: .8, p90: 1.1, massimo: 1.4, oltre: 5, spalle: 9 },
  partite: { mediana: .8, p90: 1.15, massimo: 1.45, oltre: 7, spalle: 9 },
};

/** Riassunto di una serie di letture: distanze in metri e quante volte il pallone era alle spalle. */
function riassumi(letture) {
  const d = letture.map((l) => l.d).sort((x, y) => x - y), n = d.length || 1, q = (f) => +(d[Math.min(d.length - 1, Math.floor(f * d.length))] || 0).toFixed(2);
  return { letture: d.length, mediana: q(.5), p90: q(.9), massimo: +(d[d.length - 1] || 0).toFixed(2), oltre: Math.round(d.filter((x) => x > 1.2).length / n * 100), spalle: Math.round(letture.filter((l) => l.dietro).length / n * 100) };
}

srv.listen(0, async () => {
  const br = await chromium.launch(), pg = await br.newPage({ viewport: { width: 844, height: 390 } }), errori = [];
  pg.on('pageerror', (e) => errori.push(String(e)));
  await pg.goto(`http://localhost:${srv.address().port}/`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await pg.waitForFunction(() => window.__g && !document.querySelector('#carica'), null, { timeout: 90000 });
  await pg.evaluate(() => { window.requestAnimationFrame = () => 0; });

  // A. la levetta: stessi sei modi e stessa partenza di calamita.cjs
  const levetta = await pg.evaluate(() => {
    const g = window.__g, G = g.G; g.renderer.render = () => {};
    const modi = {
      dritto: (t) => [0, 1],
      'giro veloce (360° in 1,5 s)': (t) => [t < .6 ? 0 : (t - .6) / 1.5 * 360, 1],
      'giro lento (360° in 4 s)': (t) => [t < .6 ? 0 : (t - .6) / 4 * 360, 1],
      inversione: (t) => [t < 1.2 ? 0 : 180, 1],
      'zig-zag': (t) => [Math.floor(t / .6) % 2 ? 50 : -50, 1],
      'giro quasi da fermo': (t) => [t < .6 ? 0 : (t - .6) / 2.5 * 360, .35],
    };
    const res = {};
    for (const [nome, leva] of Object.entries(modi)) {
      g.prova(11); G.t = 0; g.newMatch(window.CLUBS[2], window.CLUBS[5]); G.auto = false; G.paused = false; G.presenta = null;
      for (let i = 0; i < 200 && G.state !== 'play'; i++) { g.step(1 / 60); g.draw(1 / 60); }
      G.state = 'play'; G.attesa = null; G.fk = null; G.rimessa = null;
      const t = G.teams[0], s = t.side, p = t.players[7], b = G.ball;
      const via = () => { for (const tt of G.teams) for (const q of tt.players) if (q !== p) { q.x = -s * 40 + (q.i % 3) * 2; q.z = (tt.idx ? 25 : -25) + q.i; q.vx = q.vz = 0; q.tx = q.x; q.tz = q.z; } };
      via(); p.x = 0; p.z = 0; p.vx = p.vz = 0; p.dir = Math.atan2(s, 0);
      for (let i = 0; i < 5; i++) { g.step(1 / 60); g.draw(1 / 60); }
      b.x = p.x + s * .5; b.z = p.z; b.y = .11; b.vx = b.vz = b.vy = 0; b.owner = p; G.ctrl = p; G.poss = t; G.lastTouch = p;
      const letture = []; let persa = false;
      for (let i = 0; i < 60 * 5; i++) {
        const tt = i / 60, [ang, forza] = leva(tt), a = ang * Math.PI / 180;
        G.in.jx = Math.cos(a) * s * forza; G.in.jy = Math.sin(a) * forza;
        via(); g.step(1 / 60); g.draw(1 / 60);
        if (b.owner !== p) { persa = true; break; }
        if (tt < .6) continue;
        const v = Math.hypot(p.vx, p.vz), dx = b.x - p.x, dz = b.z - p.z;
        // alle spalle: il pallone è dietro il bacino rispetto a dove si corre (solo se si corre davvero)
        letture.push({ d: Math.hypot(dx, dz), dietro: v > 1.5 && (dx * p.vx + dz * p.vz) / v < -.05 });
      }
      res[nome] = { letture, persa };
    }
    return res;
  });

  // B. partite tra computer: chi porta palla in gioco, a terra, fuori dai gesti di calcio e dal primo mezzo secondo
  // dopo averla presa (quello è la ricezione, non la conduzione)
  const partite = [];
  for (let k = 0; k < N; k++) {
    partite.push(...await pg.evaluate(([seme, casa, ospiti]) => {
      const g = window.__g, G = g.G, caso = (x) => () => (x = (x * 16807) % 2147483647) / 2147483647, gioco = caso(seme), grafica = caso(seme + 7919);
      Math.random = caso(seme + 104729); G.paused = true; G.shown = true; G.t = 0; G.diff = g.DIFF.normale;
      g.newMatch(window.CLUBS[casa], window.CLUBS[ospiti]); G.auto = true; Math.random = gioco; g.renderer.render = () => {};
      const letture = []; let chi = null, da = 0, n = 0;
      while (G.state !== 'full' && n++ < 60000) {
        g.step(1 / 60); Math.random = grafica; g.draw(1 / 60); Math.random = gioco;
        const b = G.ball, p = b.owner;
        if (p !== chi) { chi = p; da = G.t; }
        if (G.state !== 'play' || !p || p.i === 0 || p.carica || b.y > .3 || G.t - da < .5) continue;
        const v = Math.hypot(p.vx, p.vz), dx = b.x - p.x, dz = b.z - p.z;
        letture.push({ d: Math.hypot(dx, dz), dietro: v > 1.5 && (dx * p.vx + dz * p.vz) / v < -.05 });
      }
      return letture;
    }, [SEME + k, (k * 3) % 16, (k * 5 + 7) % 16]));
  }
  await br.close(); srv.close();

  // le righe: ✓/✗ per gli obiettivi di Dream League, BLOCCA quando si supera il cricchetto
  let blocca = 0;
  const riga = (nome, r, lim) => {
    const fuori = Object.keys(lim).filter((k) => r[k] > lim[k]), dls = Object.keys(DLS).filter((k) => r[k] > DLS[k]);
    blocca += fuori.length;
    console.log(`${fuori.length ? 'BLOCCA' : dls.length ? '  ✗   ' : '  ✓   '} ${nome.padEnd(28)} mediana ${r.mediana} m · 9 su 10 ${r.p90} · massimo ${r.massimo} · oltre 1,2 m ${r.oltre}% · alle spalle ${r.spalle}%${fuori.length ? `   (peggio del limite: ${fuori.join(', ')})` : ''}`);
  };
  console.log(`Conduzione: pallone dal bacino. Obiettivo Dream League: mediana ≤ ${DLS.mediana} m, 9 su 10 ≤ ${DLS.p90}, massimo ≤ ${DLS.massimo}, oltre 1,2 m ≤ ${DLS.oltre}%, alle spalle ≤ ${DLS.spalle}%\n\nA. Con la levetta`);
  const tutte = [];
  for (const [nome, r] of Object.entries(levetta)) {
    if (r.persa) { blocca++; console.log(`BLOCCA ${nome.padEnd(28)} pallone perso`); continue; }
    tutte.push(...r.letture); riga(nome, riassumi(r.letture), LIMITI.modo);
  }
  riga('tutti i modi insieme', riassumi(tutte), LIMITI.levetta);
  console.log(`\nB. Partite tra computer (${N}, semi ${SEME}–${SEME + N - 1})`);
  riga('chi porta palla', riassumi(partite), LIMITI.partite);
  if (errori.length) { blocca++; console.log('\nErrori nella pagina:\n  ' + [...new Set(errori)].slice(0, 5).join('\n  ')); }
  if (blocca) { console.log(`\nLa conduzione è peggiorata (${blocca}): il pallone si allontana dal piede più di oggi.`); process.exit(1); }
});
