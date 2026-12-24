// Prende dall'archivio del vecchio calcio 3D (docs/archivio-partita-3d.md) solo i movimenti che servono al video intro e li
// scrive in public/intro/clip.json.
// Uso: node scripts/intro/clip.mjs <cartella con anim.js e anim-gf.js>
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const SERVONO = ['idle', 'run', 'jog', 'tiro', 'vittoria', 'pugno', 'tifo', 'applauso', 'aereo', 'tuffoS', 'gkIdle', 'calcia', 'lancia', 'esulta_corsa', 'delusione', 'rialza_schiena'];
const cartella = process.argv[2];
const finestra = {};
for (const f of ['anim.js', 'anim-gf.js']) new Function('window', readFileSync(join(cartella, f), 'utf8'))(finestra);
const fuori = { fps: 30, ossa: finestra.ANIMS.ossa, clip: {} };
for (const nome of SERVONO) {
  const c = finestra.ANIMS.clip[nome] || finestra.ANIMS_GF.clip[nome];
  if (!c) throw new Error('manca il movimento ' + nome);
  fuori.clip[nome] = c;
}
writeFileSync('public/intro/clip.json', JSON.stringify(fuori));
console.log('scritti', Object.keys(fuori.clip).length, 'movimenti');
