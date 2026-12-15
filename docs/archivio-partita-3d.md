# Archivio: il gioco di calcio in 3D e la home vecchia

Il 12/12/2026 Alex ha deciso di lasciare il calcio in 3D e di fare Tre Torri. Il 15/12 ha chiesto di togliere il
vecchio gioco, che faceva solo rumore di fondo. Niente è perso: è tutto nella storia del repository.

## Dove ritrovarlo
- **Tutto il vecchio gioco, com'era prima della pulizia:** commit `ec370fa230d99ecf9af389800e8eb03b0897d5aa` su `main`
  (15/12, PR #271). Per guardarlo: `git checkout ec370fa`; per riprendere dei file in un ramo:
  `git checkout ec370fa -- <percorso>`.
- **Il calcio 3D all'ultima PR in cui si giocava** (#239, pressing): commit `b6df7327aea1c10eee087328a27193add384dac8`.

## Cosa è stato tolto il 15/12
1. Il calcio 3D: `src/game.js`, `src/pagina.html`, `src/regia.js`, `src/fisica/`, `src/grafica/`, `src/audio.js`,
   `src/divisa.js`, `src/testi.js` e gli altri file della partita; i file pubblicati `public/modello*.js`,
   `public/anim*.js`, `public/data.js`, `public/casa.js`, `public/textures/`, `public/audio/`.
2. La home vecchia su «/»: `src/casa/*` (tranne l'apertura dei premi), `src/dati/`, `src/carriera.js`, `src/cloud.js`,
   ritratti delle carte, stemmi, icone e immagini d'ingresso in `public/img/`.
3. Il prototipo 2D dell'arena: `src/arena/`, `public/arena/`.
4. Gli strumenti del calciatore 3D: `modelli/`, `scripts/blender/`, `scripts/video/` e gli altri script del vecchio gioco
   (compreso `scripts/animazioni-tre-torri.mjs`, che scriveva `public/tre-torri/animazioni/colpi.json` dalle animazioni
   del calciatore: il file resta, per un colpo nuovo le fonti sono nel commit qui sopra).
5. Le foto di prova del portiere nella radice e i documenti di studio (misure e video del genere, IA, calciatore,
   specifica della home vecchia).
6. Le prove automatiche del vecchio gioco in `scripts/prove/` e i loro passi nella CI.

Restano le tabelle SQL della carriera vecchia in `supabase/` (`001`, `002`), perché descrivono il database dell'app.

## Chi aveva aperto il gioco vecchio
L'indirizzo principale ora porta alla home (`nuova/`). Sui telefoni che avevano il vecchio gioco in memoria, il nuovo
`sw.js` (da `src/sw.js`) cancella quella memoria, si toglie e ricarica la pagina.

L'etichetta git d'archivio non si può creare da una sessione di Claude: se serve, Alex la crea da GitHub (Releases,
«Create a new release», tag `archivio-gioco-3d` sul commit `ec370fa`).
