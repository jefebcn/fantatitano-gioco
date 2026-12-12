# Stato dei lavori — prompt «modalità partita + home» (aggiornato il 21/11/2026)

In breve: le fasi 1–5 sono fatte e in produzione; la fase 6 (home) è fatta nella parte che non dipende dal database e
dalle risposte di Alex. Le scelte prese senza la sua risposta sono segnate **provvisorio**.

## Fatto

| Fase | Cosa | Dove |
|---|---|---|
| 1 | Telecamera col cerchio al 43%, tabellone e cronometro, tre tasti con le scritte giuste (bug del calcio d'inizio corretto), minimappa, linee del campo nello shader, ombre lunghe, mai posa a T | PR #60, #61 |
| 2 | Campo (strisce, anelli, scacchi), stadio a conca con due anelli e tetto, pubblico fitto, steward, cameraman, panchine con riserve e staff, cartelloni che scorrono | PR #60, #62 |
| 3 | Giocatori nuovi MakeHuman/MPFB: tre livelli di dettaglio, tre corporature, sette capigliature, barba, un materiale, modello compresso (Meshopt). Corpo di prima come ripiego con `?corpo=vecchio` | PR #63, `modelli/mpfb/LEGGIMI.md` |
| 4 | Verifica delle sezioni 2–6: c'era tutto tranne la vista di controllo dell'IA (`?ia` o tasto O) e lo stacco col logo a fascia diagonale, aggiunti | PR #64, `docs/dls-gameplay.md` |
| 5 | Specifica della home | PR #65, `docs/home-spec.md` |
| 6 | Home in blu notte e oro; percorso premi; «monete e diamanti» con lo storico; notifiche; allenatore e finanze; avatar del manager; classifica completa col calendario; impostazioni (passaggio assistito, qualità grafica, lingua) | PR #66 e seguenti |

Le 12 funzioni della home (§8.4 del prompt): tutte aprono una schermata che funziona con dati salvati. In dettaglio:
1 profilo e personalizzazione (avatar, nome, colori, stemma a pezzi); 2 obiettivi della settimana e percorso premi; 3 «+»
→ come guadagnare e storico; 4 home, impostazioni, info, notifiche; 5 campionato → pre-partita → partita → premi e
classifica; 6 classifica completa con calendario; 7 Trofeo dei Castelli e Coppa Titano; 8 rosa; 9 mercato; 10 sfide;
11 club (stadio, allenatore, stemma, allenamento, finanze, amichevole); 12 badge «!» su premi, pillole, sfide, club, campanella.

## Dopo le risposte di Alex del 21/11
Le risposte sono nella tabella in fondo a `docs/home-spec.md` (§8). Fatto subito:
- **Colori** (7B): menu iniziale, scelta squadre, pausa, sostituzioni e fine partita sono in blu notte e oro come la home.
  Il lime resta accanto alla corona, che è gialla. Tabellone e tasti in partita non sono cambiati.
- **Negozio** (3A, 6A): quattro schede (stemma, divisa, manager, squadra), acquisto in due tocchi. Stemma a pezzi (forme,
  simboli, bordi) con una base gratis ricca; disegni speciali e terza maglia; avatar e cornici; scarpini della squadra,
  pallone di casa, rinnovo del giocatore consigliato. Elenco e prezzi in `docs/home-spec.md` §5.5.
- **Database** (9, 10, 11): il file SQL ora lavora nello schema separato `lapartita`, non tocca niente di esistente, non
  importa i saldi vecchi (si riparte da zero) e conosce anche il negozio. Provato su un database locale. **Non applicato.**

## Prova di Alex su iPhone (21/11): i nove punti
Tutti in produzione. Dopo un aggiornamento, per vedere barra di stato e bordi sicuri bisogna **togliere l'app dalla
schermata Home e rimetterla** (Safari → Condividi → Aggiungi alla schermata Home).

| Punto | Cosa è stato fatto | Come provarlo |
|---|---|---|
| 1 Rotazione e tastiera | la pagina non si gira più da sola: in verticale compare «Gira il telefono» e la partita va in pausa; con la tastiera aperta la schermata si accorcia e il campo in cui scrivi resta visibile | girare il telefono in partita; in «Il mio club» scrivere il nome |
| 2 Levetta | torna al centro a ogni tocco nuovo, quando il dito esce, quando l'app va in secondo piano | muovere la levetta, uscire col dito dallo schermo, rientrare |
| 3 Velocità | corsa 5, scatto 7, conduzione 4,5, scatto con palla 6 m/s; da fermo alla corsa in circa un secondo; girando si perde velocità in proporzione all'angolo (metà nell'inversione) | `?debug` in fondo all'indirizzo: nel riquadro c'è «giocatore … m/s» |
| 4 Animazioni | il passo della corsa segue la velocità vera, anche sopra i 6 m/s | guardare i piedi in scatto: non scivolano |
| 5 Pallone al piede | un tocco ogni passo, pallone tra 0,6 e 1 m, mai oltre 1,5 m; disegno senza scatti tra un passo di calcolo e l'altro | condurre a zig-zag e invertire: il pallone resta lì |
| 6 Telecamera | il pallone resta tra il 30% e il 70% dell'altezza dello schermo (prima sul lato lontano saliva al 19%); altezza, inclinazione e apertura non sono cambiate | portare il pallone sulla fascia lontana |
| 7 Erba e pubblico | erba più scura e meno gialla, strisce più leggibili; pubblico con metà colori delle squadre e metà vestiti di tutti i giorni | guardare il calcio d'inizio |
| 8 Riquadro del gol | **provvisorio: tolto, come in DLS** (Alex non ha scelto tra tenerlo, toglierlo o ridurlo a due secondi). È un numero solo: `GOLSEQ.riquadro` in `src/config.js` (0 = mai, 2 = due secondi, 9 = tutta l'esultanza) | segnare un gol |
| 9 Giocatori MPFB | già fatti (PR #63) | — |

**Registrazione di 10 secondi di conduzione con `?debug`** (giocatore comandato, avversari tenuti lontani). Velocità
lette nel riquadro: conduzione **4,5 m/s** (4,1 dopo mezzo secondo), scatto con palla **6,0 m/s**, curva di 90° scende a
4,0 e torna a 4,4, inversione scende a **2,5 m/s** (il 55%) e torna a 4,3 in un secondo, fermo in meno di mezzo secondo.
Pallone tra 0,3 e 1,06 m dal giocatore, mai perso. Senza palla (misura a parte): da 0 a 6,6 m/s in 0,8 s, scatto 7,2 m/s.
**Gli fps non si possono misurare qui**: il server non ha una scheda grafica e disegna a 2–5 fps, per questo il video è
fatto un fotogramma alla volta (il «60 fps» che si legge nel riquadro del video è il passo imposto, non una misura). Gli
fps veri li dà solo l'iPhone: aprire con `?debug` e leggere la prima riga del riquadro.

Con le velocità nuove la partita tra computer fa meno gol e meno tiri di prima (1,75 gol e 5,9 tiri a partita su 32
partite, senza anomalie): è il prossimo lavoro sulla partita, in `docs/dls-gameplay.md`, «Gol e tiri».

Con la sessione della home (`docs/ponte-partita.md`): fatti il ponte (`ponte.avviaPartita`), l'energia iniziale, i
quattro moduli nuovi (4-3-1-2, 5-3-2, 4-1-4-1, 3-4-3) e lo scenario con minuto e punteggio di partenza. Restano le
modalità Tutorial, Allenamento libero, Calci di punizione e Calci d'angolo.

## Resta da fare

| Cosa | Perché non è fatto | Cosa serve |
|---|---|---|
| Saldo e storico sul server | deciso da Alex (21/11): **per ora niente sul database**. Il gioco è privato, saldo e storico restano sul telefono. `supabase/002-lapartita-economia.sql` resta pronto | vedi «Prima del lancio» qui sotto |
| Logo | **Deciso il 21/11**: corona gialla su fondo nero, senza scritte. Il file con la scritta è stato tolto | niente |
| Testi in un unico file | fatto per la partita: `src/testi.js` (93 chiavi). La home ha i suoi in `src/casa/testi.js`, con la stessa forma | unire i due file quando la home ha finito di rifare le schermate (è uno spostamento) |
| Esultanza del capitano (negozio) | nel gioco ci sono solo due esultanze | altre animazioni da Mixamo |
| Immagine di sfondo della home | la manda Alex | 3840 × 1800 pixel, indicazioni in `docs/home-spec.md` §6; ora c'è un gradiente |
| Clip «mani in testa» e «indica» | le manda Alex | FBX, Without Skin, 30 fps |
| fps veri su iPhone | qui non c'è un iPhone | aprire il gioco con `?debug` e dirmi i numeri |
| Più gol e più tiri | Alex: pochi, puntare a 2–3 gol e 10–12 tiri per squadra | vedi `docs/dls-gameplay.md`, «Gol e tiri» |
| Texture KTX2 | le texture dei giocatori le disegna il gioco coi colori della squadra | niente, salvo cambiare sistema |

## Prima del lancio: saldo sul server
Deciso da Alex il 21/11: sul progetto Supabase «fantasyfootball» (l'app pubblicata, circa 250 iscritti) **non si applica
niente** finché il gioco è privato. Prima di passare al saldo sul server servono, nell'ordine:

1. **Backup completo** del database dell'app (il piano gratuito non ne fa: va scaricato a mano).
2. **Controllo di sicurezza delle sette funzioni in `public`** (`lapartita_stato`, `lapartita_partita_inizia`,
   `lapartita_partita_chiudi`, `lapartita_riscuoti`, `lapartita_compra`, `lapartita_scambia`, `lapartita_movimenti`):
   - sono `SECURITY DEFINER` con `search_path` vuoto e leggono l'utente solo da `public.current_user_id()`: nessun
     parametro dice «per conto di chi»;
   - nessuna permette di cambiare il saldo di un altro o di darsi monete: gli importi vengono dal listino, non dal telefono;
   - chi non ha fatto l'accesso non può chiamarle; le tabelle e le funzioni interne dello schema `lapartita` non si
     raggiungono da fuori;
   - passare il controllo automatico di Supabase (advisor di sicurezza) dopo l'applicazione sul progetto di prova.
   La prova `supabase/prove/002-economia-prova.sql` controlla già i primi tre punti su un database locale.
3. **Prova su un progetto Supabase di test** (non quello dell'app): applicare il file, giocare qualche partita vera,
   comprare al negozio, guardare lo storico.
4. Solo dopo: applicarlo al progetto vero e cambiare l'interruttore del gioco da «telefono» a «server».

**L'interruttore non c'è ancora nel codice.** Monete, diamanti e storico sono gestiti da `src/carriera.js` e dalle
schermate in `src/casa/`, che sono della sessione della home (il suo passo 12). La proposta, scritta per lei in
`docs/ponte-partita.md` §9: un valore solo in `src/config.js` (`ECONOMIA.saldo: 'telefono'`) e un solo punto del codice
che lo legge, così passare al server è cambiare quella parola.

## Da sapere
- Resta su GitHub il ramo `claude/dls-risposte-tastiera-gol`, creato per errore: si può cancellare dalla pagina dei rami.
- Come provare ogni cosa: `docs/dls-gameplay.md` (partita), `docs/home-spec.md` §7 (home), `modelli/mpfb/LEGGIMI.md` (giocatori).

## Sessione «Home, menu e sezioni» (prompt del 21/11, 14 passi)
Un'altra sessione lavora sulla partita: questa non tocca i suoi file senza averlo detto prima ad Alex.

| Passo | Cosa | Stato |
|---|---|---|
| 1 | `docs/navigazione.md`: albero, da dove si entra, dove porta Indietro | fatto |
| 2 | `docs/immagini-da-generare.md` (26 illustrazioni coi prompt), `scripts/importa_immagini.py`, icone SVG (`scripts/icone.mjs`, `public/img/icone/`), logo senza scritta (`public/img/logo-fantatitano.png`) | fatto |
| 3 | Scala delle valutazioni e file di dati: `SCALA` e `CARTE` in `src/config.js`, `src/dati/scala.js` (una sola conversione), `src/dati/giocatori.js` (ruolo, piede, altezza), `scripts/genera-giocatori.mjs`, `scripts/prova-dati.mjs`; `docs/ponte-partita.md` | pronto e provato, **non ancora collegato alle schermate** (si collega col trasloco) |
| trasloco | Il codice della home è in `src/casa/` (`casa.js`, `casa.html`, `casa.css`): righe spostate così com'erano da `src/game.js` e `src/pagina.html`. Verifica: 153 foto delle schermate identiche a prima, tre partite simulate identiche | fatto |
| 4 | Barra fissa (`barra.js`), carte di navigazione (`carte.js`), navigazione a livelli con Indietro (`nav.js`), icone nella pagina (`icone.js`), testi delle schermate nuove in un file (`testi.js`), stili nuovi (`stile.css`). Scala 55–82, ruoli precisi e prezzi nuovi accesi sulle schermate. «Ingaggia il tuo capitano» coi nove candidati nuovi e il pulsante fuori dalle carte | fatto |
| 5 | Home a otto carte (`home.js`): righe al 38, 27 e 35%; nessun testo abbreviato o tagliato (nomi delle squadre in tre misure, `src/dati/squadre.js`); Carriera con le tre competizioni e la prossima partita; Percorso premi coi livelli da 1 e i prossimi quattro premi; Squadra con la fascia «C»; Mercato con la carta del giocatore, lo stemma e il prezzo; Scenario col premio; sfondo blu notte con vignettatura | fatta, coi dati veri; restano le illustrazioni (segnaposto) e il premio ridotto dell'amichevole |
| 6 | Carriera (`vista-carriera.js`): prossima partita con «Gioca adesso», classifica a cinque righe con le medaglie, Trofeo dei Castelli, Coppa Titano, quattro scorciatoie. Stagione nuova con finestra di conferma (`finestra.js`). Classifica a pari punti: differenza reti, gol fatti, nome. Tolta la schermata di prima e 200 regole di stile rimaste senza uso | fatto |
| 7 | Sfida (`vista-sfida.js`): due campi in prospettiva con le carte a scudo dei giocatori secondo il modulo (`giocatore.js`: valutazione, ritratto, ruolo, energia, nome, fascia «C», avviso di fuori ruolo), competizione, fase, ora e tempo al centro, sotto ogni campo stemma, nome, stelle, modulo e maglia della partita; in basso Squadra, Riscaldamento e Gioca. La partita parte dal ponte e alla fine la home registra il risultato, salva l'energia e mostra il premio in una finestra. Energia tra le partite, riscaldamento e orario in `src/carriera.js`, coi numeri in `ECONOMIA.energia` e `METEO` | fatto |
| carte | Carta del giocatore rifatta il 22/11 sulle misure della foto di riferimento di Alex (`docs/carte-giocatori.md`): cornice a scudo con lato alto ad arco e punta, cerchio della valutazione colorato in alto a sinistra, ritratto a destra, fascia chiara col nome, riga con stemma, energia e ruolo colorato per reparto, stellina nella punta. Tre misure in `giocatore.js`: grande (tutto dentro), piccola (per i campi stretti, nome sotto) e mini (Home). Usata in Home, Sfida, Squadra, scheda del giocatore e scelta del capitano | fatto; dentro la carta grande le scritte seguono le proporzioni della carta (sola eccezione ai 12 px) |
| 8 | Squadra (`vista-squadra.js`), rifatta il 23/11 con la struttura e le misure date da Alex (`SQUADRA` in `src/config.js`, percentuali nello stile): niente titolo; a sinistra cinque pulsanti bassi (modulo, Riserve, Incarichi, Fisioterapista, Allenatori); campo in prospettiva da sotto la barra al bordo in basso, con le frecce verso l'attacco (`campo.js`); carte larghe il 5,5% dello schermo; a destra la tessera «Squadra migliore» (`rosa.js`) e il riquadro azzurro «Sost (8/8)». Due carte si scambiano con due tocchi o trascinandone una sull'altra; la carta scelta ha il pulsante «Scheda», e la scheda si apre anche con la pressione lunga (`scheda-giocatore.js`: statistiche, altezza, piede, valore, capitano, allena, vendi); la «C» del capitano si passa trascinandola su un altro titolare; capitano, rigori, punizioni e angoli si danno dal pannello «Incarichi». I pulsanti di sinistra si vedono bassi ma si toccano su 44 px. Dietro tutto lo stadio di notte dipinto (`sfondo-squadra`, dal 24/11) con un velo scuro; le luci e le Tre Torri disegnate restano solo se l'immagine manca. Chi è fuori ruolo ha il ruolo bordato di rosso. Barra in alto nuova (`barra.js`). In `src/carriera.js`: `schiera`, `spostaGiocatori`, incarichi, fisioterapista | fatto |
| economia | Carriera a cinque divisioni, economia, diamanti e strutture approvate da Alex (`docs/home-spec.md` §5): sessanta squadre inventate (`src/dati/divisioni.js`), obiettivi, promozione e retrocessione, valore dei giocatori, vendita e svincolo, allenatori in inventario, lista trasferimenti, osservatore, agente, offerte a tempo, sette strutture, fisioterapista a tre interventi, riscaldamento, serie di sette giorni (`src/carriera.js`, numeri in `DIVISIONI`, `STAGIONE`, `ECONOMIA` di `src/config.js`). Collegata a Home, Carriera, Sfida, Squadra e scheda del giocatore; pannelli semplici per Mercato, Il mio club e «Come guadagnare» (`vista-economia.js`). Simulazione: `node scripts/simula-carriera.mjs` | fatto; l'aspetto di Mercato e Club arriva coi passi 9 e 10 |
| 9–11 | Mercato, Il mio club, Sfide | da ridisegnare: funzionano già con le regole nuove, ma con l'aspetto di prima sotto la barra nuova |
| 12 | Database dell'economia | fermo per decisione di Alex (21/11): saldo e storico restano sul telefono. Il file SQL è da riscrivere coi numeri nuovi; la proposta della «cassa» è in `docs/ponte-partita.md` §9 |

Immagini: tutte le 26 illustrazioni sono **segnaposto** (nessuna consegnata); icone e cornici **definitive**; ritratti:
**definitivi**, resi con Blender (sezione «Ritratti»).

Controllo delle schermate: `node scripts/prove/schermate.cjs cartella` fotografa tutto alle tre misure di iPhone e, nelle
parti rifatte (barra, Home, Carriera, Sfida, Squadra, scheda del giocatore, finestre), controlla le regole di qualità: testo mai sotto 12 px, niente tagli, niente fuori schermo,
pulsanti da 44 px, anche con nomi lunghi e saldi grandi; sui campi della Sfida nessun giocatore ne copre un altro.
Sfida: le carte sono grandi quanto il campo consente. Un modulo a cinque linee (3-5-2, 4-2-3-1) le vuole più piccole di
uno a quattro: sull'iPhone più piccolo lo scudo è largo 26 px invece di 31. Giorno o notte in campo vengono dall'orario
della partita, non si scelgono più. Una partita di carriera abbandonata non viene registrata (da decidere con Alex).
La schermata vecchia `#pre` non si raggiunge più: il suo codice in `casa.js` e in `src/game.js` si toglie insieme
all'altra sessione.
Squadra: le carte grandi (col nome dentro) vogliono almeno 58 px di larghezza. Con un modulo a cinque linee, sugli iPhone
da 667 e 844 punti, non ci stanno e il campo passa alle carte piccole col nome sotto; a 932 restano grandi. In porta va
solo un portiere. La panchina ha otto posti: si parte con sette riserve, più quella che lascia il posto al capitano;
«Riserve» conta chi sta oltre l'ottavo posto.
Sfondo della Home: l'importatore e la vignettatura sono pronti, manca il file (`docs/riferimenti/LEGGIMI.md`).

Decisioni di Alex del 21/11: `docs/navigazione.md` §5. Da girare alla sessione «partita»: `docs/ponte-partita.md`.
I nomi dei giocatori stanno ancora in `public/data.js` (lo usa la partita); `src/dati/giocatori.js` li ripete con ruolo,
piede e altezza e una prova controlla che coincidano. Unirli in un file solo vuol dire toccare il file della partita.

## Carriera a divisioni ed economia nuova (21/11)
Regole e numeri: `docs/home-spec.md` §5. Qui cosa c'è da sapere per riprendere.

- **Simulazione** (`node scripts/simula-carriera.mjs 1000`): un giocatore che vince il 50%, pareggia il 30% e perde il 20%
  arriva dalla Lega Esordienti al Campionato Sammarinese in **6,9 stagioni** in media (la metà entro 6, nove su dieci
  entro 10; circa 150 partite). Coi primi numeri erano 5,0: corretto con obiettivi più difficili salendo di divisione e
  con le monete delle sfide dimezzate. Giocatore forte (65/20/15): 4,7 stagioni; debole (40/30/30): 15. Dal 23/11 c'è
  anche il premio di fine campionato per piazzamento (dal secondo all'ottavo posto, `ECONOMIA.premi.piazzamento`): circa
  due vittorie a stagione in più, senza cambiare questi tempi.
- **Moduli** (23/11): da 8 a 15, i sette nuovi in coda a `FORMS` partendo dalla tabella MIT citata in `docs/crediti.md`.
  Il Centro allenamento ne apre 4, 6, 8, 10, 12, 15 secondo le stelle. La finestra di scelta li mostra su cinque colonne.
- **Schermata d'ingresso «FTG 27»** (08/12, `src/casa/ingresso.js`, valori in `INGRESSO` di `src/config.js`): la prima
  cosa che si vede aprendo il gioco, sopra la home già pronta. In alto «Fantatitano Game 2027», al centro «FTG» bianco
  e «27» oro, ai lati i due ragazzi delle foto di Alex vestiti da calciatori, il pallone in basso, dietro le Tre Torri.
  Un tocco dovunque la chiude (e fa partire la musica). Due immagini (fondo a tutto schermo, centro alto l'88%), le
  scritte piccole sono testo vero. Nelle prove automatiche non compare (`?ingresso=1` per vederla). Prova:
  `node scripts/prove/ingresso.cjs` (anche nel controllo automatico). Sorgenti e come rifarla con maglie nuove:
  `assets/arrivo/ingresso/LEGGIMI.md`; fonti in `docs/crediti.md`. Da decidere con Alex: le maglie dei due ragazzi.
- **Home del gioco nuovo, scheletro** (12/12, `src/casa/nuova/`, valori in `HOME_NUOVA` di `src/config.js`, schema in
  `docs/nuovo-gioco/home.md`): pagina a parte, `/nuova/`, in verticale, mentre il gioco di oggi resta com'è. Cinque
  sezioni in basso (Negozio, Mazzo, Gioca al centro, Amici, Classifiche) che si cambiano toccando o scorrendo col dito.
  Gioca: arena con trofei e barra, «Battaglia» (per ora una partita di prova in cui si sceglie come finisce), percorso
  dei trofei, busta delle corone, quattro posti per le buste a tempo (una alla volta, si aprono subito coi diamanti, si
  aprono con l'animazione di `src/casa/premio.js`). Mazzo: tre mazzi, otto carte coi giocatori veri, fiato medio, scheda
  della carta, migliora, usa nel mazzo, collezione e carte da trovare. Negozio, Amici e Classifiche dicono cosa ci
  sarà. Stato salvato sul telefono. Icone di prova disegnate da noi (`public/img/nuova`). Prove:
  `node scripts/prova-home-nuova.mjs` (in `npm run prova`) e `node scripts/prove/home-nuova.cjs` (anche nel controllo
  automatico). Da decidere con Alex: nomi delle arene e delle leghe, tempi delle buste, nome del gioco.
- **Mazzo della home nuova come l'esempio di Alex** (12/12): cinque mazzi in fila in cima (quello in uso d'oro), carte
  con cornice del colore della rarità (le epiche brillano), goccia del fiato, nome e livello, barra delle copie con la
  freccia che diventa verde quando si può migliorare; sotto, fiato medio e «Collezione»; poi le tre torri (Cesta,
  Guaita con Tito capitano, Montale) col livello del giocatore. I salvataggi con tre mazzi ne ritrovano cinque. Prova
  dell'ingresso verticale (blu contro rosso, Tito capitano, dieci personaggini dell'app senza nome, coppa) in
  `assets/arrivo/ingresso-verticale/`. Su richiesta di Alex è la prima schermata di `/nuova/`
  (`src/casa/nuova/ingresso.js`, valori in `HOME_NUOVA.ingresso`): la tavola si rimpicciolisce per stare intera,
  i fondi coprono i bordi, un tocco porta alla home. Le prove la chiedono con `?ingresso=1`.
- **Musica della home** (23/11, `src/audio.js`, valori in `AUDIO` di `src/config.js`): «Rise Up (Fantatitano)» al posto
  della musica sintetizzata di prima. Parte al primo tocco, gira in tutte le schermate fuori dalla partita, a fine brano
  ricomincia da capo (un lettore solo che si ripete da sé, più un controllo ogni secondo che lo rimette in moto se si
  ferma; la dissolvenza tra fine e inizio è quella del file: 3 secondi in uscita, 0,4 in entrata), sfuma in 1,2 secondi quando parte la partita e riprende da
  dov'era, in 1,5 secondi, tornando alla home. OGG dove il browser lo legge, MP3 altrimenti. Nelle Impostazioni: tasto
  Muto e due cursori (Musica, Effetti), salvati sul telefono. Muta, a volume zero o col gioco in secondo piano la musica
  si ferma e non scarica niente. Non è nel precarico e non passa dal service worker: senza rete il gioco va, senza
  musica. Prova: `node scripts/prove/musica.cjs` (anche nel controllo automatico). Fonte in `docs/crediti.md`.
  **Dal 27/11 i brani sono due** (richiesta di Alex): all'apertura parte «Desde la Calle», finita quella «Rise Up», poi
  di nuovo la prima, e così via; il brano successivo si scarica quando finisce quello che suona. Cambia solo l'elenco
  `AUDIO.musica.brani`: `src/audio.js` sapeva già passare da un brano all'altro.
- **Apertura dei premi** (23/11, `src/casa/premio.js`, tempi e misure in `PREMIO` di `src/config.js`): con le
  illustrazioni di Alex (`assets/arrivo/premi/`). Busta blu per premio del giorno e sfide, argento per il percorso premi,
  oro per la fine della stagione. La busta entra dal basso con un rimbalzo, vibra mentre dietro cresce la luce dorata, il
  bordo in alto si strappa con un lampo e le scintille, il premio sale con un riflesso che lo attraversa. Con la busta
  d'oro l'apertura è lunga: dietro girano i raggi e i premi si vedono uno alla volta, grandi, prima dell'elenco (un tocco
  passa al prossimo). Riscuotendo una sfida si vedono anche i punti del percorso premi che dà. Scritta da noi con le
  animazioni del browser, senza librerie; anima solo posizione, rotazione, grandezza e trasparenza. Da fare: un suono
  all'apertura. L'icona del fisioterapista è pronta ma oggi nessun premio lo dà.
- **Illustrazioni nelle schermate** (23/11, `src/casa/immagini.js` e lo stile in fondo a `src/casa/stile.css`): tutte e
  38 le immagini dell'elenco sono definitive. Dove stanno: `sfondo-home` dietro Home e Carriera e, molto scurito, dietro
  tutti i pannelli; `carta-carriera`, `carta-percorso`, `carta-amichevole`, `carta-scenario` come fondo delle carte della
  Home (la prima anche della carta «Gioca adesso»); i tre trofei nelle righe della carta Carriera, accanto alla prossima
  partita, nel titolo della classifica, nelle carte delle coppe, nel titolo dei pannelli Classifica, Coppa Titano e
  Trofeo dei Castelli e al centro della Sfida; `sfondo-sfida` dietro la Sfida; `sfondo-squadra` dietro la Squadra; `tre-torri` nel benvenuto, nella carta
  «Nuova stagione» e nella finestra di fine stagione; `stadio-alto` in cima a Strutture (è la carta dello Stadio) e le
  sei `struttura-…` sulle carte delle strutture; `evento-occasioni` e `evento-scelte` come striscioni di «Offerte a
  tempo» e «Lista trasferimenti» nel Mercato; le cinque `allenamento-…` nella schermata Allenamento. Regola per il
  testo: sta a sinistra, sopra un velo scuro che sfuma verso destra; quello che sta a destra ha un suo riquadro scuro.
- **Allenamento** (23/11, da Il mio club): schermata nuova con le cinque carte. Sono tutte «In arrivo»: la partita non
  ha ancora un modo per far partire un allenamento (`SA_FARE` in `docs/ponte-partita.md` §5), nemmeno i rigori.
- **Revisione di Alex, sei punti, una PR per punto** (23/11). **A, difetti generali, fatto**: monete e diamanti con
  la loro icona al posto di «●» e «◆» (`MO` e `DI` in `src/casa/icone.js`); tolto il saldo ripetuto sotto i titoli (è
  già nella barra); «Indietro» è ovunque lo stesso pulsante quadrato con la freccia, in alto a sinistra (nella barra la
  casetta resta solo in Home); in alto a destra, se il nome breve del club è uguale al nome dell'allenatore si scrive
  la sigla; il banner del percorso ha solo livello, barra e punti; «−0» diventa «0» (`conSegno`); i pulsanti che non si
  possono usare sono grigi pieni con la scritta chiara (in fondo a `src/casa/stile.css`); «Monete e diamanti» sta
  tutta nello schermo. **B, Home, fatto**: nella carta Carriera il pulsante grande oro «GIOCA» con l'avversario porta
  dritto alla prossima partita di campionato (Indietro e fine partita riportano alla Home); lo Scenario, finché è
  chiuso, sta nella riga bassa al posto dell'Amichevole, che sale; la carta Mercato mostra il più forte che ci si può
  permettere adesso tra lista trasferimenti e offerte a tempo («Per te»), o il meno caro se non ci si può permettere
  nessuno (`consigliato` in `src/casa/vista-economia.js`). **C, Gioca adesso, fatto**: tolte dalla Carriera le quattro
  scorciatoie in basso (le carte hanno più posto; Sfide, Squadra, Mercato e Il mio club si aprono dalla Home); pronti i
  sessanta riquadri per gli stemmi delle squadre inventate (**stemmi arrivati e importati il 23/11, 60 su 60**;
  `docs/immagini-da-generare.md` §2b, `assets/immagini.json`,
  `scripts/stemmi.mjs`): quando arriva il file, il gioco lo usa al posto dello stemma disegnato (`stemmaPronto` in
  `src/casa/immagini.js`). **D, Il mio club, fatto**: le strutture sono carte (disegno, nome, stelle vere, «Adesso» e
  «Con una stella in più», pulsante «Migliora · prezzo»), tre per riga sotto lo Stadio; le tre strutture rifatte da Alex
  (PR #119) sono importate; le Finanze hanno un'icona per riquadro (icone nuove `finanze`, `entrate`, `uscite`, `agente`
  in `scripts/icone.mjs`); Negozio e Personalizza sono una sezione sola, «Personalizza», con cinque schede (Nome e
  colori, Stemma, Divisa, Manager, Squadra: `schedePersonalizza` in `src/casa/casa.js`, `sostituisci` in
  `src/casa/nav.js`); l'anteprima mostra la maglia vera, il busto del modello 3D con la divisa scelta (`magliaVera`,
  numeri in `MAGLIA_VERA` di `src/config.js`). **E, Percorso premi e Sfide, fatto**: i premi si leggono dalle icone
  illustrate (sacchetto di monete, diamanti, carta dell'allenatore con la rarità) al posto delle parole (`premioIcone` in
  `src/casa/casa.js`); nel Percorso il livello in corso ha bordo oro, alone e la scritta «In corso», i livelli da
  ritirare sono pieni d'oro con «Ritira», quelli ritirati spenti con la spunta e «Preso»; nelle Sfide l'ordine è: da
  riscuotere, da fare, già riscosse in fondo (spente, con «Riscossa»), e il pulsante «Riscuoti» è alto 44 punti.
  **F, Mercato, fatto**: i giocatori in vendita sono carte (`cartaMercato` in `src/casa/vista-economia.js`): la carta
  mini col ritratto, la cornice della rarità e la valutazione, poi nome, ruolo colorato, piede, altezza e prezzo con le
  icone; due per riga (tre dove lo schermo è più largo). Chi costa troppo resta leggibile come gli altri: cambia
  solo il colore del prezzo e sotto c'è scritto quanto manca («Ti mancano …») o «Rosa piena»; chi è già stato comprato
  ha «Preso» con la spunta. Osservatore e Agente hanno un riquadro a testa con l'icona in un tondo (lente blu, tessera
  oro), il nome e che cosa fanno; l'Agente mostra quanti contatti si hanno. La revisione dal video è finita.
- **Icone nuove (23/11, PR #127)**: importate le venti icone. Gli allenatori rifatti (stesso nome) si vedono nel Percorso
  premi e nei premi di fine stagione; la scheda Allenatori ha una carta per categoria con l'icona, che cosa allena e
  quanti se ne hanno per rarità (col medaglione); la finestra «Scegli l'allenatore» ha l'icona della categoria accanto
  a ogni scelta (`figura` nelle scelte di `src/casa/finestra.js`); in Personalizza › Squadra scarpini e palloni sono
  disegnati. Se un file manca resta il disegno di prima.
- **Carriere di prima**: non si possono continuare, si riparte da zero (la versione del salvataggio è la 2).
- **Come arriva alla partita**: la partita conosce un numero solo per giocatore, la `forza`. Crescita con gli allenatori,
  riscaldamento e Curva dei tifosi ci stanno dentro. Le squadre inventate arrivano per intero nella richiesta; lo stemma
  lo disegna la home coi pezzi dello stemma. Dettagli in `docs/ponte-partita.md`.
- **Scelte mie da confermare con Alex** (segnate «scelta mia» nella specifica): monete d'inizio 150; obiettivi per
  divisione; «+1, +2, +3» degli allenatori letti come punti sulle statistiche della categoria; prezzi in vittorie di
  osservatore, agente, riscaldamento e fisioterapista; costo delle stelle delle strutture; bonus della Curva 1% per
  stella; incasso dello Stadio; rosa mai sotto 16; chi arriva tra le ultime due scende anche con gli obiettivi fatti.
- **Ritocchi dalla foto di Alex (23/11 sera)**: nella carta Carriera della Home divisione e stagione sono salite nella
  fascia dorata (la `nota` di `carta`), così nome, righe e pulsante «Gioca» non toccano più la fascia; nella barra
  diamanti e monete hanno le icone dipinte (`icona-diamanti`, `icona-monete`) su capsule scure col bordo del loro
  colore. Nel testo, davanti ai numeri piccoli, restano la moneta e il diamante a tratto (`MO`, `DI`).
- **Deciso da Alex (23/11)**: in alto a destra il nome del club resta intero quando ci sta; se la barra è stretta va
  bene il nome breve o la sigla. È un'eccezione voluta alla regola «niente sigle»: non va «corretta».
- **Carta del giocatore, proposta «A» (23/11 sera)**: oro da 70, argento da 55 a 69, bronzo sotto; valutazione e ruolo
  in alto a sinistra, giocatore davanti con la testa che esce dal bordo, fascia col cognome, tre statistiche del
  reparto. Una carta sola per Squadra, scheda, Mercato, Home, scelta del capitano; sotto i 64 punti di larghezza non
  ha le statistiche. Tutte le misure in `CARTA` (`src/config.js`). Dettagli e scelte in `docs/carte-giocatori.md`,
  riferimento in `docs/riferimenti/carta-proposta-A.jpg`. Tolte le cornici disegnate (`carta-*` nel foglio delle icone)
  e i ritagli dei ritratti. Nella prova delle schermate i tre giocatori tenuti stanchi sono della squadra 0, che in
  partita è sempre la mia anche fuori casa.
- **Carta, ritocchi sulla guida (23/11 notte)**: ritratto alle misure esatte della guida (1,05 W, anche nella carta
  stretta); «C» e incarichi dentro l'angolo; cognomi lunghi mai tagliati (niente puntini); scheda più grande (fino a
  200 punti), Mercato a 100; nei riquadri della Home «ruolo · valutazione» e «ruolo · prezzo» come testo semplice.
- **Carta, risposte di Alex (23/11 notte)**: sotto i 100 punti niente statistiche, quindi la carta dei riquadri della
  Home non le ha più e ha il volto più grande; «C» e incarichi in colonna a sinistra sotto il ruolo; sulle carte del
  campo solo la «C» (si trascina ancora), rigori, punizioni e angoli si vedono e si danno dalla scheda col pulsante
  «Incarichi».
- **Pannello «Incarichi» (23/11 notte, chiesto da Alex)**: nella colonna di sinistra della Squadra c'è il pulsante
  «Incarichi», tra Riserve e Fisioterapista. Apre un pannello con Capitano, Rigori, Punizioni e Angoli, ognuno con la
  carta piccola di chi ce l'ha; toccando una voce si sceglie un altro titolare dall'elenco degli undici (quello di adesso
  è dorato) e si torna al pannello. Il trascinamento della «C» in campo resta.
- **Sfondo della Squadra (24/11, scelto da Alex)**: lo stadio di notte con tribune, fari e le tre torri sulla collina
  (`sfondo-squadra`, PR #144), messo come per la Sfida: classe «illustrata», tre misure, al centro e a tutto schermo, con
  un velo scuro sopra (30% in alto, 50% in basso). Con l'immagine non si disegnano più i due fasci di luce né la sagoma
  delle torri; i pulsanti scuri di sinistra hanno il fondo blu scuro semitrasparente. Nell'immagine le torri sono al
  centro in alto, quindi restano coperte dal campo.
- **Telefono che si gira (24/11, screenshot di Alex)**: nella Home le carte del capitano e del mercato uscivano dal
  riquadro, enormi, e la barra restava stretta. Su iPhone l'evento «resize» arriva con le misure vecchie e non ne segue
  un altro: la Home prendeva le misure in quel momento e restava così. Ora le schermate della home (Home, barra,
  Carriera, Sfida, Squadra, scheda) non ascoltano più «resize»: `src/casa/schermo.js` osserva la grandezza vera della
  pagina e le avvisa quando cambia. Prova: `node scripts/prove/gira.cjs` (anche nel controllo automatico), coi margini
  della tacca dell'iPhone.
- **Ritratti vecchi tolti (24/11, deciso da Alex)**: cancellata `public/img/ritratti/` (908 file, 12,5 MB). Le carte
  usano solo `public/img/ritratti-carte/`. `scripts/volti.mjs` legge quella cartella e `src/dati/volti.json` non ha più
  la voce «sopra» (265 veri e 150 condivisi, uguali a prima). Tolto il ritratto di ripiego del modello 3D: se un file
  manca la carta mostra la sagoma neutra. `npm run prova` controlla che ogni volto abbia i suoi due file.
- **Resta da fare**: aspetto nuovo di Mercato (passo 9), Il mio club (10) e Sfide (11); «sotto il 60% di energia cala
  prima la velocità» (sessione della partita); il limite dei moduli nella pausa della partita; l'esultanza del capitano
  (servono animazioni); il listino del database.
- **Prove**: `npm run prova` copre squadre inventate, rosa iniziale, premi, valore, vendita e svincolo, lista, osservatore,
  agente, offerte, allenatori e potenziale, strutture, energia, serie di sette giorni, sfide e percorso, obiettivi,
  promozione e retrocessione fino al Campionato Sammarinese. `scripts/lib/mondo.mjs` prepara fuori dal browser quello che
  la home prepara all'avvio.

## Ritratti (21/11)
Come sono fatti, chi ha quale volto e come si rifanno: `docs/ritratti.md`. Strumenti: `scripts/aspetti.mjs`,
`scripts/blender/render_ritratti.py`, `scripts/blender/tutti.sh`, `scripts/ritratti_webp.py`, `scripts/volti.mjs`.

- **Dal 24/11 questa sezione è storia**: i ritratti di Blender e la cartella `public/img/ritratti/` non ci sono più,
  le carte usano quelli di Gemini (`docs/ritratti.md`).
- **Stato (22/11)**: Alex ha approvato il terzo foglio di prova e ha chiesto tutti i ritratti. **Tutti generati**: 415
  volti (265 giocatori veri + 150 condivisi), in `public/img/ritratti/`; l'elenco per il gioco è `src/dati/volti.json`
  (da rifare con `node scripts/volti.mjs` se cambiano i volti). I fogli completi sono stati mandati ad Alex.
- **Nel gioco, fatto**: la home compone i ritratti nuovi (`src/casa/ritratti.js`, numeri in `RITRATTI` di
  `src/config.js`): testa, maglia coi colori e i disegni della squadra in cui il giocatore gioca adesso, capelli
  davanti. Carte piccole col viso, carta grande col busto. Se un ritratto manca o non si carica resta quello vecchio, disegnato
  dal modello 3D.
- **Regola dei volti, fatta**: un volto per ogni giocatore vero; 150 condivisi per inventati e mercato, mai due facce
  uguali nella stessa rosa né tra un'altra squadra e la mia (nella mia rosa i volti restano scritti nella carriera).
- **Decisioni di Alex**: maglia neutra colorata dal gioco; di base girocollo o scollo a V, colletto piccolo solo come
  variante di alcune squadre; colore degli occhi legato alla pelle.
- **Ancora da fare**: il colletto piccolo (per ora chi ha la polo in partita ha il girocollo nel ritratto); gli avatar
  del manager sono ancora quelli vecchi del modello 3D. `docs/riferimenti/modello-carte.png` non è nel repository: il
  confronto affiancato con il modello non è stato fatto. Giro completo delle foto alle tre misure di iPhone con tutti i
  volti: fatto il 22/11, nessun errore.
- **Tempi** (computer cloud, 4 processori, senza scheda grafica, 800 punti di lato, 256 campioni con soglia di rumore):
  in media 67 secondi di render a volto (chi ha i capelli lunghi arriva a 160, perché ha anche lo strato «sopra»), circa
  80 contando preparazione e passaggio a WebP; ogni maglia 26 secondi, una volta sola. 415 volti: poco più di 9 ore.
- **Peso**: testa a 512 e 256 punti insieme circa 27 KB a volto (415 volti, coi 35 strati «sopra» e le maglie: 12,5 MB in tutto); le due maglie 345 KB.
  I ritratti non si precaricano: ogni telefono prende solo quelli che guarda.

## Schermate a pannelli (24/11)
Tre schermate rifatte sulle bozze di Alex: **Monete e diamanti** (`src/casa/vista-monete.js`), **Profilo**
(`src/casa/vista-profilo.js`) e **Stagione** (`src/casa/vista-stagione.js`). I pezzi comuni sono in `src/casa/quadri.js`;
misure e colori in `PANNELLI` di `src/config.js`, che arrivano allo stile come variabili `--q-*`.

- **Regole comuni**: sfondo della home sfocato con un velo scuro; tutto il contenuto dentro pannelli, mai scritto sulla
  foto; premi sempre a icone (`premi` in `quadri.js`); la schermata non scorre, scorre solo la parte che non ci sta
  dentro il suo pannello. Testo: minimo 11 px per tutto ciò che si deve leggere, 10 solo per le note secondarie
  (classe `kNota`, per ora nessuna); nelle altre schermate il minimo resta 12.
- **Monete e diamanti**: i due saldi, «Il premio più vicino» (`premioVicino`: prima ciò che è da ritirare, poi tra
  percorso premi, sfide e sette giorni di fila quello con la parte fatta più grande) e quattro schede di tessere con
  gli importi della divisione in cui si gioca. L'ultima scheda scelta resta salvata sul dispositivo (`sel.monete`).
  Gli «Ultimi movimenti» sono passati in Il mio club → Finanze.
- **Profilo**: «chi sei» con l'avatar e la scelta degli avatar, tre tessere che aprono Personalizza e il Negozio,
  l'account Fantatitano. Senza carriera resta solo il pannello dell'account. «Mister del / dell' / dello» segue la
  regola di Alex (`profilo.mister` in `testi.js`, provata in `scripts/prova-dati.mjs`). Statistiche, capocannoniere
  e trofei sono nella Bacheca; i movimenti di mercato restano in Il mio club → Finanze.
- **Bacheca** (`src/casa/vista-bacheca.js`, da Il mio club): a sinistra i tre trofei (vinti a colori col numero di
  volte, gli altri grigi e trasparenti); a destra i sei numeri della carriera e il capocannoniere con la carta del
  campo, grande quanto lascia il pannello, più il secondo e il terzo dove ci stanno (`marcatori` in `src/carriera.js`).
- **Stagione**: fascia con lega, partita e «Prossima»; quattro obiettivi con l'anello della percentuale (verde con la
  spunta quando l'obiettivo è sicuro, grigio con «mancato» quando non si può più raggiungere: `sicuro` e `mancato` in
  `obiettivi` di `src/carriera.js`; il conto «n di 4» conta quelli sicuri, anche nella carta della Carriera); classifica con
  la nostra riga in oro, la striscia verde sui posti dell'obiettivo e la forma (ultimi cinque risultati, `forma` in
  `src/carriera.js`: si ricava dai risultati salvati, niente di nuovo nel salvataggio). Sotto la classifica, scorrendo,
  risultati dell'ultima giornata e calendario.
- **Prove**: `scripts/prove/schermate.cjs` controlla anche `#pan.quadri` (le quattro schede di Monete, le tessere e
  l'avatar del Profilo, la scheda ricordata, la Bacheca vuota e piena, la Stagione a campionato finito);
  `scripts/prova-carriera.mjs` prova `forma`, `marcatori` e gli obiettivi sicuri o mancati.
