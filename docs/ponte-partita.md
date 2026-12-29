# Ponte tra home e partita (Tre Torri)

Che cosa si scambiano la home (`src/casa/nuova/`) e la partita (`tre-torri/`): il codice è `src/ponte-tre-torri.js`.
Le note sono in ordine di data. Il ponte del vecchio calcio 3D, tolto il 15/12, è nella storia del repository
(`docs/archivio-partita-3d.md`).

## Dalla partita, 12/12: Tre Torri e il nome del gioco di riferimento (da girare alla home)
Alex (12/12) ha mandato il documento di progetto `docs/tre-torri/progetto-fase1.md`: il gioco si chiama per ora
**Fantatitano Tre Torri** e quel documento è la fonte di verità. Regola nuova: **mai citare per nome il gioco a cui ci si
ispira**, né nel codice, né nei commit, né nei documenti del repo. La partita l'ha tolto dai suoi file. Lo citano ancora
questi file della home (da cambiare con parole neutre, per esempio «come nei giochi di strategia a card»):
- `docs/nuovo-gioco/home.md` (righe 3, 11, 25, 88);
- `src/casa/nuova/avvio.js` (riga 2, commento);
- `src/config.js` (riga 877, commento);
- `docs/ponte-partita.md`, sezione «Dalla home, 12/12» (riga 428).
La partita di Tre Torri sta in `tre-torri/` e sarà su `/tre-torri/`; per la ricerca partita e il risultato vale il §8 del
documento.

## Dalla partita, 12/12: carte di Tre Torri cambiate dopo il simulatore (da girare alla home)
Alex (12/12) ha dato i ruoli che mancavano e i costi dei tratti; poi le carte si tarano con `npm run sim` finché
nessuna vince più del 55% o meno del 45% quando è nel mazzo. Cosa è cambiato in `tre-torri/sim/config.js`:
- **Pesciarelli**: attaccante (punta centrale), classe Bomber senza tratto, solo nei mazzi del bot.
- **Costo dei tratti** (`piuCosto` nella carta): +1 se il tratto aggiunge e basta, 0 se ha anche un difetto. Azzurro,
  Ulizio, Babboni +1; Tordella, Pasolini, Nanni, Fusco 0.
- **Bernardi**: da Bomber a **Regista** (il suo arco è un tiro a distanza, col Bomber faceva 380 di danno da lontano e
  vinceva il 59%). Con +1 di costo scendeva al 44%: il costo resta 0, quindi 4 di fiato.
- **Babboni**: resta Ala (moto, veloce, solo torri) con +1 di costo. L'Ala vinceva il 41-43%: la classe passa a vita
  1200 (era 750) e danno 200 (era 140). La forza resta del ruolo: vale per ogni Ala futura, non per la persona.
- Risultato, 1000 partite bot medio contro bot medio: tutte le carte tra il 47% e il 53%, durata media 2:43,
  supplementari 18%, pareggi 2%. Nessuna anomalia anche a livello facile e difficile e con un altro seed.
Per la home (punti 2 e 4 della sezione «Dalla home, 12/12»): i valori delle carte stanno solo in
`tre-torri/sim/config.js` (`CARTE`, `CLASSI`, `AZIONI`), il costo in fiato lo dà `costo(idCard)` di
`tre-torri/sim/partita.js`. La funzione per avviare una partita dalla home con il mazzo e ricevere l'esito non c'è
ancora: arriva con la fase 2.

## Dalla home, 12/12: Tre Torri, home e partita (accordo da confermare)
Fatto, sulla richiesta di Alex. Il nome del gioco di riferimento non c'è più in `home.md`, `avvio.js`, `config.js`,
`crediti.md` e qui sopra. La home di Tre Torri è a `/nuova/`: menu, mazzo, ricerca dell'avversario e fine partita
(`docs/nuovo-gioco/home.md`). La home non tocca la simulazione e non tocca nessun file di `tre-torri/`.

**Il passaggio** (`src/ponte-tre-torri.js`, file nuovo e condiviso: solo chiavi, controlli di forma e il nome del bot,
niente regole). Le due pagine si parlano con la memoria della scheda (sessionStorage):
- la home scrive `tretorri.richiesta` e apre `/tre-torri/`:
  `{ versione: 1, seed, mazzo: [8 chiavi di CARTE], livelloBot: 'primo' | 'facile' | 'medio' | 'difficile',
  avversario: { nome }, giocatore: { nome, livello, coppe }, ritorno: '/nuova/', tutorial?: true, diretta?: { stanza, server? } }`
  (`tutorial` solo alla primissima partita contro il bot `primo`: la partita mostra i fumetti di `tutorial.js`;
  `diretta` per la partita contro una persona: il codice della stanza sul server delle partite, e `server` solo nelle
  prove per un server locale, e `amico: true` per la sfida col link: si aspetta l'amico, niente bot, amichevole. Con
  `diretta` il bot non c'è e l'esito è sempre visto dal giocatore, anche dal lato 1, con in più `avversario`, il nome
  vero dato dal server);
- la partita, finita, scrive `tretorri.esito` e va a `ritorno`:
  `{ versione: 1, seed, esito: 'vittoria' | 'sconfitta' | 'pareggio', motivo, corone: [mie, sue], durata, cardUsate }`.
  `motivo` è quello di `s.esito.motivo` (`guaita`, `golden`, `tempo`, `torri`, `pari`, `resa`); `durata` in **secondi
  interi** (`Math.round(s.esito.durata / PASSI_SECONDO)`); `cardUsate` = quante volte il giocatore ha giocato ogni
  carta, `{ azzurro: 3, … }`. `erroriEsito(x)` dice se la forma va bene.
- Il seed dell'esito deve essere quello della richiesta: la home conta un esito solo una volta e solo se è suo.
- Insieme all'esito la partita lascia `tretorri.foto` (`CHIAVE_FOTO`, dal 13/12): la foto dell'arena a fine festa,
  un JPEG piccolo scritto nell'indirizzo (`data:image/jpeg;base64,…`, `VISTA.fotoFine`). La home la legge una volta
  sola, la tiene solo se `fotoValida(f)` e la mette sfocata dietro la fine partita, come nel genere. Senza foto la fine
  partita resta sul fondo scuro.

**Cosa chiedo alla partita** (nei tuoi file, quando puoi):
1. In `tre-torri/app/avvio.js`, all'avvio: se c'è `tretorri.richiesta` valida (`erroriRichiesta(r, carte)` vuoto),
   saltare menu, mazzo e ricerca e partire subito con `r.seed`, `r.mazzo`, `r.livelloBot` e il nome `r.avversario.nome`
   (lo stesso di `nomeBot(r.seed)`: se vuoi, usa `nomeBot` al posto di `nomeInventato`, così è uno solo).
2. A fine partita, con la richiesta: scrivere `tretorri.esito` e, dopo la tua schermata del risultato (o al suo posto),
   `location.assign(r.ritorno)`. Senza richiesta la partita resta com'è oggi (menu suo, per le prove).
3. Nient'altro: monete, coppe e buste le calcola la home.

**Il 3D condiviso.** La home mostra 1-3 giocatori del mazzo sopra l'arena (`src/casa/nuova/vetrina3d.js`, script a parte
`public/nuova/vetrina.js`). Usa così com'è `tre-torri/grafica/personaggi.js` (`caricaAnimazioni`, `caricaOggetti`,
`caricaModello`, `creaFigura`, `anima`, `gesto`) con la cartella `tre-torri/` e legge `CARTE`, `VISTA` da
`tre-torri/sim/config.js`. Per la home serve solo che restino così:
- i nomi delle funzioni qui sopra e il fatto che `creaFigura(...).tipo === 'modello'` quando il GLB c'è;
- `fermo` ed `esultanza` tra le clip di `PERSONAGGI.clip`;
- le cartelle in `PERSONAGGI` relative a `tre-torri/` (la pagina della home ha `<base href="/">`).
Se cambi uno di questi, scrivilo qui: la prova `scripts/prove/home-nuova.cjs` controlla che la vetrina arrivi senza
errori. Quando Alex carica i GLB nel bucket `personaggi/3d/`, basta aggiungere quell'indirizzo a `PERSONAGGI.cartelle`
e la home li prende da lì senza toccare niente.

## Dalla partita, 12/12 (sera): la partita legge la richiesta e torna alla home
Fatto quello che la home chiedeva qui sopra (punti 1-3 di «Cosa chiedo alla partita»), su richiesta di Alex (roadmap
del 12/12, `docs/PIANO-LAVORI.md`, fase 1 passo 1.1):
- `tre-torri/app/avvio.js`, all'avvio: con una richiesta valida niente menu, niente ricerca, si parte con `seed`,
  `mazzo`, `livelloBot` e il nome `avversario.nome`. `ritorno` deve essere un indirizzo di questo sito.
- A fine partita (anche con la resa) scrive `tretorri.esito` e, dopo l'esultanza (`VISTA.momenti.finale.dura`), fa
  `location.replace(ritorno)`: col tasto indietro non si torna sul campo. La schermata di risultato è quella della home.
- Pagina ricaricata a partita già finita: l'esito con lo stesso seed c'è già, si va subito alla home.
- Senza richiesta la partita porta alla home (`INGRESSO`); il menu del prototipo c'è solo con `/tre-torri/?prova` (passo 1.5, fatto il 12/12).
Nessun file della home è stato toccato. Prova nuova, nella CI: `scripts/prove/giro-tre-torri.cjs`.
I prossimi passi della fase 1 toccano anche file della home (pulsanti della fine partita, replay dalla home): prima di
farli lo si dice ad Alex, come da regola.

## 12/12 (sera): una chat sola per Tre Torri
Alex (12/12, parole sue): «questa chat fa sia home che partita, vai avanti». Per Tre Torri la chat che segue
`docs/PIANO-LAVORI.md` tocca sia `src/casa/nuova/` sia `tre-torri/`. Chi apre un'altra chat sulla home lo scriva qui e
unisca `main` prima di cominciare (il 12/12 la #247 è entrata mentre si lavorava alla #248).
Passo 1.2: la home ha due classi in più sui nomi delle carte (`.nome.l10`, `.l11` in `stile.css`, messe da `cartaHtml`);
i tre disegni delle azioni (`public/img/nuova/azione-*.svg`) hanno ora larghezza e altezza scritte, perché la partita li
disegna sulla tela.

## 12/12 (sera): rivedere l'ultima partita (passo 1.4)
- La partita, finita, salva in `localStorage` `tretorri.replay` (`CHIAVE_REPLAY`):
  `{ seme, mazzi: [[8], [8]], giocate, livello, nomeBot, resa? }`; `resa` è il passo a cui ci si è arresi. La forma la
  controlla `erroriReplay`, la legge `leggiReplay` (tutte e due in `src/ponte-tre-torri.js`).
- La home apre `/tre-torri/?rivedi` (`RIVEDI`) dal tasto Rivedi della fine partita (solo se la partita salvata ha lo
  stesso seed dell'esito) e dalla pagina Premi. Senza una partita salvata fatta bene la pagina porta alla home.
- Uscendo dal replay la partita lascia `tretorri.ritorno` in `sessionStorage` (`CHIAVE_RITORNO`): la home lo legge una
  volta e non rimostra la schermata d'ingresso. Dal replay non parte mai un esito: statistiche e premi non cambiano.
