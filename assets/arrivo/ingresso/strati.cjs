/* Rifà i due strati della schermata d'ingresso (src/casa/ingresso.js) da composizione.html, la tavola 1398×645 punti:
   - fondo: stadio di notte, velo, righe, crocette e Tre Torri, a 1x e 2x;
   - centro: «FTG», «27», schizzi d'oro, giocatori e pallone su fondo trasparente, a 2x.
   Scrive i PNG nella cartella data; il taglio ai lati e la conversione in WebP sono in LEGGIMI.md. Uso: node assets/arrivo/ingresso/strati.cjs <cartella> */
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const br = await chromium.launch(), tavola = path.join(__dirname, 'composizione.html'), out = process.argv[2] || '.';
  for (const [nome, dpr] of [['fondo', 1], ['fondo', 2], ['centro', 2]]) {
    const pg = await br.newPage({ viewport: { width: 1398, height: 645 }, deviceScaleFactor: dpr });
    await pg.goto('file://' + tavola); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(700);
    await pg.evaluate((n) => {
      // gli strati del fondo; tutto il resto è centro, tranne le scritte che nel gioco sono testo vero
      const fondo = ['sfondo', 'velo', 'raggi', 'ombra-lati', 'croci', 'torri'], testo = ['sopra', 'lato', 'marchio', 'bozza'];
      const ha = (e, l) => l.some((c) => e.classList.contains(c));
      for (const e of document.querySelectorAll('#t>*')) e.style.display = n === 'fondo' ? (ha(e, fondo) ? '' : 'none') : (ha(e, fondo) || ha(e, testo) ? 'none' : '');
      if (n === 'centro') document.body.style.background = document.documentElement.style.background = 'transparent';
    }, nome);
    await pg.screenshot({ path: path.join(out, `${nome}-${dpr}x.png`), omitBackground: nome === 'centro' });
    await pg.close();
  }
  await br.close();
})();
