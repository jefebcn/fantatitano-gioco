// Prepara public/ per la pubblicazione, dopo esbuild (npm run build).
// - public/index.html da src/pagina.html, con la versione negli indirizzi degli script (app.js?v=…): un telefono che ha
//   la pagina nuova non può prendere uno script vecchio dalla memoria.
// - public/sw.js da src/sw.js, con la versione di tutti i file e la lista di quelli da precaricare.
// Uso: node scripts/pubblica.mjs
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const hash = (buf) => createHash('sha256').update(buf).digest('hex').slice(0, 10);
const P = 'public';
const tutti = (dir) => readdirSync(join(P, dir)).flatMap((f) => (statSync(join(P, dir, f)).isDirectory() ? tutti(join(dir, f)) : [join(dir, f)]));

let html = readFileSync('src/pagina.html', 'utf8');
const script = [];
// in sviluppo app.js può non esserci ancora: versione 'dev'
html = html.replace(/<script src="([\w.-]+\.js)"><\/script>/g, (_, f) => { const v = `${f}?v=${existsSync(join(P, f)) ? hash(readFileSync(join(P, f))) : 'dev'}`; script.push(v); return `<script src="${v}"></script>`; });
writeFileSync(join(P, 'index.html'), html);

// la home del gioco nuovo, in prova a /nuova/ (src/casa/nuova): la sua pagina, con la versione nell'indirizzo dello script.
// Non passa dal service worker (src/sw.js), che tiene in memoria solo la pagina del gioco di oggi
const NUOVA = join(P, 'nuova', 'app.js');
mkdirSync(join(P, 'nuova'), { recursive: true });
// la vetrina 3D (src/casa/nuova/vetrina3d.js) è uno script a parte che la home carica dopo: l'indirizzo sta in un meta
const VETRINA = join(P, 'nuova', 'vetrina.js');
// lo stesso per lo script dell'account Fantatitano (src/casa/nuova/account.js)
const ACCOUNT = join(P, 'nuova', 'account.js');
const versioneDi = (f) => (existsSync(f) ? hash(readFileSync(f)) : 'dev');
writeFileSync(join(P, 'nuova', 'index.html'), readFileSync('src/casa/nuova/pagina.html', 'utf8')
  .replace('src="nuova/app.js"', `src="nuova/app.js?v=${versioneDi(NUOVA)}"`)
  .replace('content="nuova/vetrina.js"', `content="nuova/vetrina.js?v=${versioneDi(VETRINA)}"`)
  .replace('content="nuova/account.js"', `content="nuova/account.js?v=${versioneDi(ACCOUNT)}"`));

// da precaricare: la pagina, gli script, i font, le texture e le immagini che servono già alla prima schermata e alla
// prima partita (gli stemmi piccoli, maschera della divisa, pelle e occhi). Gli stemmi grandi si salvano al primo uso.
const IMG = /^img\/(.*-mini\.webp|logo-fantatitano\.png|divisa-maschera\.png|occhi\.webp|pelle\.webp|saluta\.webp|braccia\.webp|indica\.webp)$/;
const file = [...tutti('font'), ...tutti('textures').filter((f) => !f.endsWith('.md')), ...tutti('img').filter((f) => IMG.test(f)), 'manifest.webmanifest', 'icona-192.png', 'icona-512.png'];
const precarica = ['./', ...script, ...file];
const versione = hash([html, ...file.map((f) => hash(readFileSync(join(P, f))))].join('|'));
writeFileSync(join(P, 'sw.js'), readFileSync('src/sw.js', 'utf8').replace("'__VERSIONE__'", `'${versione}'`).replace('= __PRECARICA__', `= ${JSON.stringify(precarica)}`));
console.log(`pubblica: versione ${versione}, ${precarica.length} file da precaricare`);
