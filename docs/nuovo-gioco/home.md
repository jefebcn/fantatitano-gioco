# Tre Torri: la home (fase 1, 12/12/2026)

La home di **Fantatitano Tre Torri**, in prova a `/nuova/` (codice in `src/casa/nuova/`). La fonte di verità del gioco è
`docs/tre-torri/progetto-fase1.md`; la partita sta in `tre-torri/` e si apre a `/tre-torri/`.

Divisione del lavoro (Alex, 12/12): la **chat della home** fa la home e l'entrata in partita (menu, mazzo, ricerca
dell'avversario, fine partita); la **chat della partita** fa la partita. Si scambiano la richiesta e l'esito
(§6, `src/ponte-tre-torri.js`, `docs/ponte-partita.md`).

Regole che valgono sempre:
- Dei giochi di strategia a card con le torri si prendono **solo meccaniche generiche** (risorsa che si ricarica, mazzo
  da 8, torri, corsie, buste a tempo, coppe e arene). Mai il loro nome, la grafica, l'impaginazione, le icone, i testi.
- Niente si compra con soldi veri: monete e diamanti si guadagnano solo giocando. Niente pubblicità.
- Il gioco resta nascosto (noindex) finché Alex non decide; nell'app iPhone si apre dentro l'app.
- Personaggi dei giocatori veri solo con consenso scritto, mai minorenni, immagini dal bucket `personaggi`.

Tutti i numeri della home stanno in `HOME_NUOVA` di `src/config.js`; i numeri delle carte stanno solo nel file della
partita (`tre-torri/sim/config.js`) e la home li legge da lì (`src/casa/nuova/carte.js`).

## 1. Lo schermo

- **In verticale**. Misure di prova: 375 × 667, 390 × 844, 430 × 932 (`scripts/prove/home-nuova.cjs`).
- **In alto, sempre visibili**: il livello in un quadrato, il nome, le coppe; monete e diamanti.
- **In basso, la barra delle sezioni**: 5 tasti con icona e nome. Gioca al centro, in rilievo. Si passa da una sezione
  all'altra anche scorrendo col dito.

| Posto | Sezione | Cosa c'è |
|---|---|---|
| 1 | **Premi** | il percorso delle arene, le partite giocate |
| 2 | **Mazzo** | 3 mazzi salvati, le 8 carte, il fiato medio, le altre carte, la scheda di ogni carta |
| 3 | **Gioca** (si apre qui) | l'arena con i giocatori in 3D, GIOCA, Sfida un amico, Classifica, 4 posti delle buste |
| 4 | **Squadra** | in costruzione: la squadra del cuore del Campionato del Titano, la classifica per squadra |
| 5 | **Eventi** | in costruzione: sfide a tempo, la forma della settimana |

Prima della home c'è la schermata d'ingresso (`src/casa/nuova/ingresso.js`): si entra con un tocco. Non compare quando
si torna da una partita.

## 2. Gioca

Dall'alto in basso:
1. **L'arena** in cui sei, con il nome («Il Campetto»), la fascia di coppe e la barra fino alla prossima arena. Sopra
   l'arena stanno **1-3 giocatori del mazzo in 3D** (§5), fermi; quando si tocca GIOCA esultano.
   In basso a destra il **livello del bot** (arancio-rosso come l'avversario): parte da quello dell'arena e si cambia
   toccandolo.
2. **GIOCA**, grande, lime. Apre la ricerca dell'avversario (§4).
3. **Sfida un amico** e **Classifica**: per ora una finestra che spiega quando arrivano (partita online e account).
4. **Le buste premi**: 4 posti, si riempiono solo vincendo.

## 3. Coppe, arene e buste

| Arena | Da | Bot |
|---|---|---|
| Il Campetto | 0 coppe | facile |
| Stadio di Borgo | 400 coppe | medio |
| Stadio del Titano | 1000 coppe | difficile |

- Vittoria +30 coppe, sconfitta −25, pareggio 0. Sotto la soglia dell'arena raggiunta non si scende.
- Monete ed esperienza a ogni partita (di più vincendo). Il livello sale con l'esperienza.
- **Vincendo** si prende una busta, se c'è un posto libero; l'ordine segue un giro fisso (blu, argento, oro).
- Si apre una busta alla volta: si avvia, passa il tempo (3, 8 o 12 ore), si apre con l'animazione di
  `src/casa/premio.js`. Il tempo si accorcia con i diamanti guadagnati giocando.
- Nella fase 1 dentro ci sono **monete e diamanti**: la collezione di carte arriva con la fase 3.

## 4. Ricerca dell'avversario e fine partita

- **Ricerca**: arena, «Cerco avversario…», orologio in coda, riquadro VS (tu a sinistra, l'avversario «In arrivo» a
  destra), un consiglio di Tito sulle carte del mazzo, Annulla. Nella fase 1 dopo 3-5 secondi entra sempre **il bot**,
  con un nome inventato dal seed (`nomeBot` in `src/ponte-tre-torri.js`: mai persone vere, mai cognomi del campionato).
  Poi «Avversario trovato» e, dopo un attimo, la partita.
- **Fine partita**: vittoria, sconfitta o pareggio; corone tue e del bot; perché è finita e quanto è durata; la carta
  più giocata; coppe, monete, esperienza, la busta vinta e in che posto, l'arena nuova. Poi «Gioca ancora» o
  «Continua».

## 5. Il Mazzo e i giocatori in 3D

- **3 mazzi** salvati, in fila in cima (1, 2, 3); quello in uso è lime. Ogni cambio si salva da solo.
- **8 carte** in due file da 4. Ogni carta: il fiato in un tondo viola in alto a sinistra, il ruolo in un tondino in
  alto a destra (P, D, C, A; «Leggenda» per Tito, «Azione» per le azioni), il disegno, il cognome sotto.
  Il bordo ha il colore del ruolo.
- Sotto: il **fiato medio**, poi le altre carte. Toccando una carta si apre la **scheda**: classe, vita, danno, passo
  e il **tratto** (per esempio Azzurro: «Deltaplano · Vola – vola sopra il fossato»). «Usa nel mazzo» e poi si tocca la
  carta da sostituire.
- Le carte sono 2D: il disegno del personaggio dal bucket `personaggi/giocatori/<id>.webp`.
- I **giocatori in 3D** sopra l'arena (`src/casa/nuova/vetrina3d.js`) usano lo stesso modulo di caricamento della partita
  (`tre-torri/grafica/personaggi.js`): stessi GLB, stesse animazioni (fermo, esultanza), nessuna copia del codice. Sono
  i primi del mazzo in uso che hanno il modello. È uno script a parte (`public/nuova/vetrina.js`), caricato dopo che la
  home si è disegnata: three.js pesa e la home deve aprirsi subito. Senza WebGL o senza modelli resta il Tito disegnato.
- I GLB dei giocatori veri non sono nel repo: in sviluppo in `public/tre-torri/personaggi/` (ignorata da git), in
  produzione dal bucket `personaggi/3d/<id>.glb` quando Alex li carica. Tito (`public/tre-torri/mascotte/tito.glb`) non è
  una persona e sta nel repo.

## 6. Lo scambio con la partita

Le due pagine sono separate (`/nuova/` e `/tre-torri/`) e si passano due oggetti nella memoria della scheda
(sessionStorage). Chiavi e controlli di forma stanno in `src/ponte-tre-torri.js`, usato da tutte e due.

- **La home lascia** `tretorri.richiesta` e apre `/tre-torri/`:
  `{ versione: 1, seed, mazzo: [8 chiavi], livelloBot: 'facile' | 'medio' | 'difficile', avversario: { nome },
  giocatore: { nome, livello, coppe }, ritorno: '/nuova/' }`.
- **La partita lascia** `tretorri.esito` e torna a `ritorno`:
  `{ versione: 1, seed (lo stesso), esito: 'vittoria' | 'sconfitta' | 'pareggio', motivo, corone: [mie, sue],
  durata (secondi), cardUsate: { chiave: volte } }`.
- La home legge l'esito una volta sola e lo conta solo se il seed è quello dell'ultima richiesta. Coppe, buste e monete
  le calcola la home (`registra` in `src/casa/nuova/stato.js`): la partita non sa niente di premi.

## 7. Cosa manca

1. (Fatto il 12/12: la partita legge la richiesta, lascia l'esito e torna alla home; prova `scripts/prove/giro-tre-torri.cjs`.)
2. I GLB dei giocatori nel bucket `personaggi/3d/`: finché non ci sono, in produzione si vede solo Tito in 3D.
3. Fase 2: sfide tra amici via link, ricerca vera con ripiego sul bot, partite segnate nel database.
4. Fase 3: account, collezione e livelli delle carte, classifica per squadra, eventi, forma della settimana.
