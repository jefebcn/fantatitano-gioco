# Togliere il vecchio calcio 3D da main — proposta (in attesa dell'ok di Alex)

Prima di togliere qualcosa: tag `archivio-gioco-3d` su main. Lo crea Alex da GitHub (da qui il tag non si può creare):
Releases → Draft a new release → «Choose a tag» → scrivi `archivio-gioco-3d` → Target `main` → Publish.
Dopo, tutto il vecchio gioco resta recuperabile da quel tag (e dal commit `b6df732`).

## Il nodo: la home vecchia su «/» è attaccata al gioco
`src/casa/casa.js`, `home.js`, `barra.js`, `vista-*.js` importano da `src/game.js` (immagini, figure 3D, `startMatch`,
`toMenu`, renderer…) e finiscono nello stesso `public/app.js`. Se si toglie il gioco, la home su «/» smette di
funzionare. La home nuova su `/nuova/` invece è già staccata (`src/casa/nuova/`). Quindi due passi:
1. **Subito (solo file della partita, nessun effetto sulla home):** il passo A qui sotto.
2. **Quando la sessione della home ha spostato tutto su `/nuova/`** (richiesta in `docs/ponte-partita.md`): il passo B.

## Passo A — si possono togliere subito
- Prototipo superato da Tre Torri: `src/arena/`, `public/arena/`, `scripts/prove/arena.mjs`, `npm run arena`,
  `docs/nuovo-gioco/prototipo.md`, `docs/nuovo-gioco/regole.md`.
- Studi e misure del vecchio calcio: `docs/dls-*.md`, `docs/dls-video/`, `docs/analisi-video-dls.md`, `docs/studio-ia.md`,
  `docs/calciatore/`, `docs/guida-personaggi.md`, `docs/riferimenti/`.
- Foto di prova sparse nella radice: `gk-centrale-0..3.jpg`, `gk-tuffo-0..3.jpg`.
- Strumenti dei modelli del calciatore: `modelli/` (gfootball, quaternius, mpfb), `scripts/blender/`, `scripts/video/`,
  `scripts/calciatore*.{py,mjs}`, `scripts/maschera-*.py`, `scripts/modello-js.mjs`, `scripts/animazioni.mjs`,
  `scripts/gfootball.mjs`, `scripts/analizza.mjs`, `scripts/simula.cjs`, `npm run modello`.

## Passo B — dopo che la home vecchia non serve più
- Partita: `src/game.js`, `src/pagina.html`, `src/regia.js`, `src/fisica/`, `src/grafica/`, `src/divisa.js`,
  `src/debug-ia.js`, `src/collaudo.js`, `src/prestazioni.js`, `src/ponte.js`, `src/audio.js`.
- File pubblicati: `public/app.js`, `public/modello.js`, `public/modello-vecchio.js`, `public/anim.js`,
  `public/anim-gf.js`, `public/textures/`, `public/audio/coro-partita-*`.
- Prove della partita: `scripts/prove/` tranne quelle della home (`home-nuova.cjs`, `gira.cjs`, `musica.cjs`,
  `ingresso.cjs`), `scripts/prova-fisica.mjs`, `npm run partite`, e i passi della CI che le lanciano.
- Valori della partita in `src/config.js` (CAMERA, PASSA, PRESSING, PORTIERE…), lasciando quelli della home.
- `docs/archivio-partita-3d.md` resta: dice dove ritrovare tutto.

## Attenzione: le fonti dei colpi di Tre Torri
`scripts/animazioni-tre-torri.mjs` legge `public/anim.js`, `public/anim-gf.js` e `modelli/calciatore.glb` per
generare `public/tre-torri/animazioni/colpi.json`. Il gioco usa solo il file generato: le fonti si possono togliere,
ma per aggiungere un colpo dopo vanno riprese dal tag d'archivio. Meglio portare prima tutti i gesti che servono
(esultanze comprese, passo 2.7).

## Si tengono
- Tre Torri: `tre-torri/`, `public/tre-torri/`, `docs/tre-torri/`.
- Server: `server/`, `docs/nuovo-gioco/server.md`.
- Home: `src/casa/`, `src/dati/`, `src/carriera.js`, `src/cloud.js`, `src/testi.js`, le parti della home in
  `src/config.js`, `public/nuova/`, `public/img/`, `public/font/`, `public/audio/musica-home-*`, `assets/arrivo/`,
  `supabase/`, gli script della home (`prova-*`, `stemmi`, `volti`, `ritratti_*`, `icone`, `genera-*`, `tifoso`).
- Di tutto: `vercel.json`, `public/robots.txt`, `src/sw.js`, `scripts/pubblica.mjs`, `scripts/controlla-commenti.mjs`,
  `docs/crediti.md`, `docs/STATO.md`, `docs/RICETTE.md`, `docs/ponte-partita.md`.
