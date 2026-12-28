/* Rifà le guide di public/fogli/guide, le pose da allegare a Gemini (pagina public/fogli). Un colpo nuovo è una voce in
   più in A dentro pagina.js.
   Uso: node scripts/guide-fogli/guide.cjs [nomi delle guide, se no tutte] */
const fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const { buildSync } = require('esbuild');
const sharp = require('sharp');

const TUTTE = ['camminata', 'colpo-braccio', 'colpo-arco', 'colpo-calcio', 'colpo-pistole', 'mezzo-movimento', 'mezzo-colpo', 'volo-movimento', 'volo-colpo', 'nuvola-movimento', 'nuvola-colpo', 'esulta-cade'];
const nomi = process.argv.length > 2 ? process.argv.slice(2) : TUTTE, esce = path.join(__dirname, '../../public/fogli/guide');

(async () => {
  const codice = buildSync({ entryPoints: [path.join(__dirname, 'pagina.js')], bundle: true, format: 'iife', write: false }).outputFiles[0].text;
  const br = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] }), p = await br.newPage();
  await p.addScriptTag({ content: codice });
  for (const n of nomi) {
    const d = await p.evaluate((g) => window.fai(g, 512), n);
    await sharp(Buffer.from(d.split(',')[1], 'base64')).resize({ width: 1536 }).png({ palette: true, colours: 32 }).toFile(path.join(esce, `${n}.png`));
    console.log('fatta', n);
  }
  await br.close();
})().catch((e) => { console.error(e); process.exit(1); });
