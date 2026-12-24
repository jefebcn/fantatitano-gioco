// Prepara public/ per la pubblicazione, dopo esbuild (npm run build).
// - public/nuova/index.html da src/casa/nuova/pagina.html, con la versione negli indirizzi degli script (app.js?v=…): un
//   telefono che ha la pagina nuova non può prendere uno script vecchio dalla memoria.
// - public/index.html: l'indirizzo principale porta alla home (nuova/). L'indirizzo è relativo, così vale anche sotto
//   /gioco/ dentro Fantatitano.
// - public/sw.js da src/sw.js: sui telefoni che avevano il vecchio calcio 3D cancella la sua memoria e si toglie.
// Uso: node scripts/pubblica.mjs
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const hash = (buf) => createHash('sha256').update(buf).digest('hex').slice(0, 10);
const P = 'public';

// la home di Tre Torri (src/casa/nuova): la sua pagina, con la versione negli indirizzi dei tre script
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

// il video intro dal vivo (intro/): la sua pagina, con la versione nell'indirizzo dello script
writeFileSync(join(P, 'intro', 'index.html'), readFileSync('intro/pagina.html', 'utf8').replace('src="app.js"', `src="app.js?v=${versioneDi(join(P, 'intro', 'app.js'))}"`));

// l'indirizzo principale: passa subito alla home, portandosi dietro quello che c'è dopo «?» e «#»
writeFileSync(join(P, 'index.html'), `<!DOCTYPE html>
<html lang="it"><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow">
<meta name="viewport" content="width=device-width, initial-scale=1"><title>Fantatitano Tre Torri</title>
<meta http-equiv="refresh" content="0; url=nuova/">
<script>location.replace('nuova/' + location.search + location.hash);</script>
</head><body><a href="nuova/">Fantatitano Tre Torri</a></body></html>
`);

writeFileSync(join(P, 'sw.js'), readFileSync('src/sw.js', 'utf8'));
console.log('pubblica: home in nuova/, indirizzo principale e sw.js pronti');
