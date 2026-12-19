# Fantatitano Tre Torri — prototipo fase 1

Regole, card e valori: `docs/tre-torri/progetto-fase1.md` (fonte di verità). Si gioca entrando dalla home `/nuova/`; `/tre-torri/?prova` apre il menu del prototipo per le prove (nascosto, noindex).

## Cartelle
- `tre-torri/sim/` — la partita vera: griglia 18×32, passi fissi da 50 ms, solo numeri interi, seed.
  - `config.js` — **tutti** i valori di card, torri, fiato, bot e vista. Si bilancia solo qui.
  - `partita.js` — stato, giocate, un passo di simulazione, esito, impronta dello stato, `rigioca`.
  - `bot.js` — il bot a tre livelli (facile, medio, difficile) e i suoi mazzi.
  - `casuale.js` — generatore col seed (usato solo per mescolare i mazzi).
- `tre-torri/grafica/` — three.js. Legge lo stato e fa la media fra due passi; non cambia mai la partita.
  - `personaggi.js` — carica i giocatori 3D e le animazioni condivise; chi ha la figurina usa sempre quella, senza modello la figura resta vuota.
  - `arena.js` — campo, al centro il fossato con i due ponti sulle corsie (i «varchi» delle regole), rocce del Titano
    e torrioni ai lati, Guaita, Cesta, Montale.
  - `vista.js` — figure, anelli viola e arancio, palloni, effetti, telecamera fissa.
- `tre-torri/app/` — schermate (menu, mazzo, ricerca, partita, risultato) e barra in basso con fiato e carte; nella
  partita in diretta il telefono del lato 1 passa alla grafica lo stato girato di `girato.js` (lati scambiati, y specchiata);
  `tutorial.js` i fumetti di Tito della prima partita (prova: `/tre-torri/?prova&tutorial`).
- `tre-torri/strumenti/` — `npm run sim` (bot contro bot; con `--principiante` in basso gioca il giocatore di prova, chi è nuovo, da `principiante.mjs`) e `npm run replay` (stesso seed + stesse giocate = stesso stato).

## Modelli 3D (pacchetto 2 di Alex, 12/12, con Tito)
- Animazioni condivise in `public/tre-torri/animazioni/`: fermo, camminata, corsa (si mescolano con la velocità),
  tiro (il colpo di chi non ha gesti suoi), scivolata (primo colpo di chi ha la carica), tuffo (portiere, primo
  colpo su chi gli arriva addosso), caduta (chi muore), esultanza (nella vetrina della home; in partita la festa ha le sue, vedi sotto).
- I colpi di ognuno stanno in un file solo, `public/tre-torri/animazioni/colpi.json`: destro, sinistro, piatto,
  lancio, testa, testa_salto, contrasto, rimessa, rinvio, ognuno col suo momento di contatto (`tocco`). Lo generava
  uno script dalla libreria del vecchio calcio 3D, tolta il 15/12: il file resta così, per un colpo nuovo le fonti
  sono nel commit d'archivio (`docs/archivio-partita-3d.md`). Chi usa quali: `VISTA.colpi` in
  `config.js` (per carta, poi per classe). Il gesto parte in anticipo, così il contatto cade sul colpo.
- Chi vola non usa clip per colpire: la posa di volo si piega verso quella dell'attacco (`posaVolo.<posa>.attacco`).
- A partita vinta sul campo (non dopo una resa) chi vince fa festa: nello stesso file ci sono quattro esultanze
  (vittoria, saltello, applauso, ginocchio), chi vola gira su sé stesso, piovono coriandoli (`VISTA.festa`).
- Torri e rocce in `public/tre-torri/arena/`. Al centro (Alex, 12/12: niente struttura da attraversare) c'è il
  fossato dipinto sul prato, con sponde di pietra e due ponti di assi sui varchi (`VISTA.fossato`); del modello
  `cresta.glb` restano i due capi fuori dal campo, chiusi da un torrione.
- Chi vola (Azzurro col deltaplano, Tito) in partita sta disteso in avanti e dondola, senza muovere le gambe; l'ala
  resta in piano sopra la schiena (`VISTA.posaVolo`). Nella vetrina della home le figure restano in piedi. Sotto ogni torre il disco del colore della squadra, in cima la bandierina.
- Oggetti dei tratti in `public/tre-torri/oggetti/` attaccati a un osso (`OGGETTI` in `config.js`): deltaplano
  (Azzurro), cappello da mago (Fusco), da cuoco (Ulizio), arco (Bernardi). Moto, ruspa e toro (cavalcature) per ora no.
- Tito in `public/tre-torri/mascotte/` (non è una persona, sta nel repo).
- Le card 2D dei giocatori (menu del mazzo e mano) si leggono dall'indirizzo pubblico del bucket «personaggi»
  dell'app (`PERSONAGGI.ritratti`); il percorso di ognuna (`ritratto` nella carta) viene da `PERSONAGGI_ATTIVI` di
  `src/config.js` del repo dell'app, mai costruito dall'id (alcuni file hanno una «b»). Non si carica niente lì.
- I GLB dei giocatori veri si leggono dal bucket «personaggi» dell'app (`personaggi/3d/<id>.glb`, indirizzo pubblico,
  solo lettura), come le card 2D.

## Bilanciamento (12/12)
Costo dei tratti, classi di Bernardi e Babboni e numeri dell'Ala: vedi `docs/ponte-partita.md`, sezione «carte di Tre
Torri cambiate dopo il simulatore». Con 1000 partite tutte le carte stanno tra il 47% e il 53%.
- I giocatori veri (`<id>.glb`) **non** vanno nel repo: si caricano dal bucket Supabase «personaggi»
  (`personaggi/3d/<id>.glb`, `PERSONAGGI.cartelle` in `config.js`), in sviluppo e in produzione. La cartella
  `public/tre-torri/personaggi/` resta ignorata da git, così un file messo lì per sbaglio non finisce nel repo.
  Senza file la figura resta vuota (solo l'anello della squadra).

## Prove
- `npm run replay` — 30 partite rigiocate dal replay danno lo stesso stato finale (e a metà partita).
- `npm run sim -- --partite 1000 [--livello facile|medio|difficile] [--seme N]` — vittorie per card (obiettivo 45–55%),
  durata media, anomalie (esce con errore se ce n'è una). Entrambe girano nella CI «prove».
- `node scripts/prove/giro-tre-torri.cjs [cartella foto]` (dopo `npm run build`) — il giro intero in un browser a misura
  di iPhone: home, ricerca, partita col livello scelto nella home, resa e vittoria, ricompense nella home. Nella CI.
- In partita, dalla console: `treTorri.stato()` è lo stato della simulazione, `treTorri.livello()` il livello del bot.
