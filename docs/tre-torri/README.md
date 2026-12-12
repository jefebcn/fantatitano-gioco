# Fantatitano Tre Torri — prototipo fase 1

Regole, card e valori: `docs/tre-torri/progetto-fase1.md` (fonte di verità). Si gioca su `/tre-torri/` (nascosto, noindex).

## Cartelle
- `tre-torri/sim/` — la partita vera: griglia 18×32, passi fissi da 50 ms, solo numeri interi, seed.
  - `config.js` — **tutti** i valori di card, torri, fiato, bot e vista. Si bilancia solo qui.
  - `partita.js` — stato, giocate, un passo di simulazione, esito, impronta dello stato, `rigioca`.
  - `bot.js` — il bot a tre livelli (facile, medio, difficile) e i suoi mazzi.
  - `casuale.js` — generatore col seed (usato solo per mescolare i mazzi).
- `tre-torri/grafica/` — three.js. Legge lo stato e fa la media fra due passi; non cambia mai la partita.
  - `personaggi.js` — carica i giocatori 3D e le animazioni condivise; capsula col nome se il modello manca.
  - `arena.js` — campo, cresta del Titano con Porta San Francesco e Porta della Fratta, Guaita, Cesta, Montale.
  - `vista.js` — figure, anelli viola e arancio, palloni, effetti, telecamera fissa.
- `tre-torri/app/` — schermate (menu, mazzo, ricerca, partita, risultato) e barra in basso con fiato e carte.
- `tre-torri/strumenti/` — `npm run sim` (bot contro bot) e `npm run replay` (stesso seed + stesse giocate = stesso stato).

## Personaggi 3D
- Animazioni condivise in `public/tre-torri/animazioni/` (corsa, tiro, esultanza): non sono persone vere.
- I giocatori veri (`<id>.glb`) **non** vanno nel repo: in sviluppo in `public/tre-torri/personaggi/` (ignorata da git),
  in produzione dal bucket Supabase «personaggi» (`personaggi/3d/<id>.glb`) appena Alex ne dà l'indirizzo
  (`PERSONAGGI.cartelle` in `config.js`). Senza file compare la capsula col nome.

## Prove
- `npm run replay` — 30 partite rigiocate dal replay danno lo stesso stato finale (e a metà partita).
- `npm run sim -- --partite 1000 [--livello facile|medio|difficile] [--seme N]` — vittorie per card (obiettivo 45–55%),
  durata media, anomalie (esce con errore se ce n'è una). Entrambe girano nella CI «prove».
- In partita, dalla console: `treTorri.stato` è lo stato della simulazione.
