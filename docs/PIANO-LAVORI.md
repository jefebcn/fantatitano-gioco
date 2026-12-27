# Tre Torri — piano dei lavori fino al rilascio (fine gennaio 2027)

Roadmap di Alex del 12/12/2026, confrontata con il codice lo stesso giorno. Questo file dice **cosa si fa e quando**;
`docs/STATO.md` dice dove siamo oggi; regole e valori della partita restano in `docs/tre-torri/progetto-fase1.md`.
Si aggiorna a ogni passo chiuso: la riga passa da «da fare» a «fatto» con la data e il numero della PR.

## Cosa deve essere il gioco al rilascio
- Sta **dentro Fantatitano** (fantasy), non è un prodotto a parte. Serve a far entrare utenti nuovi e a far tornare
  quelli che ci sono anche lontano dalle scadenze della formazione.
- Identità: le Tre Torri Cesta, Montale e Guaita; arene Il Campetto, Stadio di Borgo, Stadio del Titano; carte con
  giocatori e ruoli del calcio; Tito carta leggendaria; la risorsa si chiama Fiato.

## Regole di prodotto (valgono per ogni passo)
- Telefono in verticale prima di tutto; sul computer deve funzionare ma non decide le scelte.
- Meccaniche generiche del genere, ma nomi, grafica, carte e testi nostri. Il gioco a cui ci si ispira non si nomina mai.
- Nei testi del gioco mai «Campionato Sammarinese»: si scrive «fantacalcio del Titano» o «del Titano».
- Chi compra le casse diventa forte più in fretta, ed è voluto (Alex, 26/12); tutto si trova anche giocando.
- Ogni schermata risponde a una domanda sola: gioco, miglioro il mazzo, invito un amico, torno al fantasy.
- Una funzione non pronta al rilascio **si nasconde**: niente «in costruzione».
- Finché il giro completo non funziona: niente arene nuove, niente carte nuove, niente sistemi complessi.
- Passi piccoli, uno per PR: cosa è cambiato, come provarlo, prove fatte, cosa resta.

## Cosa c'è oggi (controllato il 12/12 sul codice e giocando una partita da telefono, 390 × 844)

| Cosa | Stato | Dove |
|---|---|---|
| Regole della partita, 12 carte, torri, fiato, supplementari | **fatto**, riproducibile dal seed | `tre-torri/sim/` |
| Bot a 3 livelli (reazione, errore di posa, risposte giuste, gestione del fiato) | **fatto**, ma il facile è troppo forte | `tre-torri/sim/bot.js`, `BOT` in `config.js` |
| Bilanciamento delle carte (1000 partite: tutte tra 47% e 53%, durata media 2:43) | **fatto** per bot contro bot | `npm run sim` |
| Arena 3D, torri e cresta, 8 animazioni (fermo, camminata, corsa, tiro, scivolata, tuffo, caduta, esultanza) | **fatto**, poco leggibile | `tre-torri/grafica/` |
| Comandi: tocca la carta e poi il campo, oppure trascina | **fatto**, non spiegato a chi gioca | `tre-torri/app/avvio.js` |
| Home: arena, coppe, livello, monete, diamanti, 4 posti delle buste, 3 mazzi, scheda della carta | **fatto** | `src/casa/nuova/` |
| Ricerca dell'avversario con Annulla e nome inventato del bot | **fatto** (entra sempre il bot) | `src/casa/nuova/avvio.js` |
| Fine partita con coppe, monete, esperienza, busta, arena nuova; statistiche aggiornate | **fatto nella home**, ma non arriva mai l'esito | `finePartita`, `registra` in `stato.js` |
| La home lascia alla partita mazzo, livello del bot, seed e nomi | **fatto** | `src/ponte-tre-torri.js` |
| La partita legge la richiesta, lascia l'esito e torna alla home | mancava (livello chiesto due volte, a fine partita si restava sul menu del prototipo): **fatto il 12/12**, passo 1.1 | `tre-torri/app/avvio.js` |
| Salvataggio di mazzo, coppe, buste, statistiche | **solo sul telefono** (localStorage); nessun account | `stato.js` |
| Replay | **solo dell'ultima partita**, alla velocità normale, senza pausa né uscita, solo dal menu del prototipo | `avviaReplay` |
| Squadra, Eventi | **segnaposto** «in costruzione» | `avvio.js` della home |
| Sfida un amico, Classifica | **segnaposto** (una finestra che spiega) | idem |
| Server delle partite | una stanza che fa da eco | `server/` |
| Tutorial, audio e impostazioni di Tre Torri, collegamenti col fantasy, notifiche, misure d'uso | **mancano** | – |

Difetti visti il 12/12 (oltre a quelli segnalati da Alex, tutti confermati):
1. **La scena si bloccava** (corretto il 12/12, passo 1.1): se un'unità che tira da lontano usciva nello stesso passo in
   cui tirava, la vista cercava una figura che non c'era più e l'errore si ripeteva a ogni fotogramma (`vista.js`,
   evento «colpo»). La partita andava avanti ma non si vedeva.
2. Le unità sono alte circa 30 punti su uno schermo largo 390: la telecamera inquadra sempre tutto il campo.
3. (Corretto il 12/12, passo 1.2.) In mano le carte Azione erano un riquadro quasi bianco con una lettera e la metà
   bassa di ogni carta era nera col nome; nella home CONTROPIEDE usciva dalla sua fascia.
4. Azzurro (vola a quota 1,8 caselle) attraversa la cresta, che è più alta degli archi (1,5): è la compenetrazione vista.
5. Bot facile: in una prova con giocate semplici ha preso una torre laterale dopo 51 secondi e ha vinto 1-3 in 1:34.
6. I corpi in orizzontale sono tre animazioni usate come colpo o uscita: scivolata (primo colpo di chi ha la carica),
   tuffo (portiere), caduta (chi esce). In mischia sembrano giocatori a terra.

---

## FASE 1 — Chiudere il giro completo · 12 – 31 dicembre 2026
**Obiettivo:** home → cerca partita → partita → risultato → ricompense → home aggiornata, senza salti né doppie scelte.

| # | Passo | Stato |
|---|---|---|
| 1.1 | La partita legge la richiesta della home (mazzo, livello, seed, nome dell'avversario), salta menu e ricerca, a fine partita lascia l'esito e torna alla home. Corretto il blocco della scena (difetto 1). Prova automatica del giro intero | **fatto** (12/12) |
| 1.2 | Carte in mano in partita: disegno delle azioni come nella home, niente metà nera vuota, nomi lunghi interi (CONTROPIEDE, FALLO TATTICO) alle tre misure di iPhone | **fatto** (12/12) |
| 1.3 | Una sola schermata di risultato (quella della home, con le ricompense): pulsanti **Rigioca** e **Home**; «Sfida un amico» compare quando la fase 4 è pronta | **fatto** (12/12) |
| 1.4 | Replay dell'ultima partita dal risultato e dalla home, con pausa, velocità (×1, ×2, ×4) ed esci | **fatto** (12/12) |
| 1.5 | `/nuova/` diventa l'ingresso del gioco; il menu del prototipo resta solo per le prove (`/tre-torri/?prova`) | **fatto** (12/12) |
| 1.6 | Salvataggio per l'utente Fantatitano. **Deciso da Alex il 13/12:** si entra direttamente da Fantatitano (fantatitano.site/gioco, anche dall'app), quindi si è già dentro con quell'account e tutto si salva su quell'account. Fuori da Fantatitano (deploy di prova) resta il salvataggio sul telefono | fatto (13/12): tabella applicata; `/gioco/` nella PR #114 dell'app, da unire quando Alex pubblica (nessun pulsante prima) |

**Criterio di accettazione:** dalla home nuova una partita intera contro il bot aggiorna home e statistiche; il livello
non viene chiesto due volte; non si torna mai al menu del prototipo sopra il campo.
**Come si verifica:** `scripts/prove/giro-tre-torri.cjs` (browser vero, misura di iPhone: una vittoria e una resa
giocate dalla home, poi controlla coppe, monete, busta, statistiche e che il menu del prototipo non compaia);
`npm run replay`; `npm run sim -- --partite 1000`; a mano sul telefono di Alex dal link di anteprima.

## FASE 2 — 3D, personaggi e animazioni · 28 dicembre 2026 – 15 gennaio 2027
**Obiettivo:** capire la partita a colpo d'occhio sul telefono, anche in mischia.

| # | Passo |
|---|---|
| 2.1 | Unità più grandi o telecamera più vicina: provate tre misure su foto in mischia, sceglie Alex. **Fatto il 12/12: Alex ha scelto la C** (unità alte 3,2 caselle, 37 punti sullo schermo; prima 2 caselle e 23 punti). La vetrina della home tiene la sua misura (`HOME_NUOVA.vetrina.statura`) |
| 2.2 | Fazioni: anello pieno, contorno e barra della vita dello stesso colore; le barre non si sovrappongono (si spostano o si impilano). **Fatto il 12/12** per anello e barre (`impilaBarre`); resta il contorno del corpo, da valutare ora che la misura è scelta |
| 2.3 | Colpo che si legge: preparazione, impatto con lampo e poche particelle, chi è colpito reagisce; numero del danno solo se non fa confusione. **Fatto il 12/12 il lampo di chi è colpito** (`VISTA.lampo`: subito da vicino, all'arrivo del pallone da lontano). **Fatti il 12/12 preparazione e impatto**: chi sta per colpire comincia il gesto in anticipo del suo tempo di contatto, così il piede arriva insieme al colpo; dal punto colpito schizzano sei scintille (`VISTA.scintille`), anche sulle torri, e chi è colpito ha un piccolo sobbalzo (`lampo.gonfia`). **Un colpo per ognuno, 12/12, su richiesta di Alex** («ognuno ha la stessa gesture… sarebbe più bello se ognuno avesse il proprio colpo, o almeno più colpi in database»): nove gesti nuovi (destro, sinistro, piatto, lancio, testa, testa in salto, contrasto, rimessa con le mani, rinvio) presi dalla libreria libera che il repo ha già e portati sullo scheletro di Tre Torri (`scripts/animazioni-tre-torri.mjs` → `public/tre-torri/animazioni/colpi.json`); ogni carta ne alterna due suoi (`VISTA.colpi.diCarta`, se no quelli della classe). **Numero del danno: no** (12/12): nel video mandato da Alex sopra chi è colpito non compare nessun numero; le unità hanno solo la barra della vita col livello e il corpo che si accende, i numeri sono solo sulla vita delle torri (che scende a ogni colpo) e, a fine partita, il conto alla rovescia grande in mezzo al campo. Da noi è già così. **Colpo proprio per chi vola, 12/12** (Alex: «sì, va bene»): niente clip da terra, si muove la posa di volo (`posaVolo.<posa>.attacco`): Azzurro col deltaplano fa una picchiata e lancia in basso con le due mani, Tito si slancia in avanti con un calcio e apre le ali |
| 2.4 | Niente corpi in orizzontale mentre si attacca: scivolata e tuffo restano solo dove si capiscono; caduta breve e chiara per chi esce. **Fatto il 12/12**: la scivolata resta al primo colpo di chi ha la carica, il tuffo del portiere solo al primo colpo su ogni avversario e da vicino (prima a ogni colpo), la caduta dura 0,8 s (prima 1,1) |
| 2.5 | Compenetrazioni: unità e torri non si attraversano; percorso chiaro nelle due corsie. **Centro del campo rifatto il 12/12 su richiesta di Alex**: niente struttura in mezzo da attraversare, un fossato con due ponti che si vedono e le strutture ai lati; chi vola ha la posa di volo (disteso, ala sopra la schiena, non «cammina» in aria). **Volo rifatto il 12/12 sul video mandato da Alex** (vedi «Fonti guardate»): quota più alta, macchia d'ombra dritta sotto, niente ombra vera di fianco, braccia avanti e gambe tese girando le ossa, barra della vita più su. **Tito rifatto il 12/12 su richiesta di Alex** («troppo grande», con la foto di una creatura volante del genere): le pose di volo sono due (`posaVolo.disteso` per chi ha il deltaplano, `posaVolo.sospeso` per la mascotte), Tito sta dritto in aria a quota bassa con le gambe raccolte e le ali che battono, grande come un giocatore (`VISTA.mascotte` 1,05; prima 1,3). **Deltaplano di Azzurro rimpicciolito il 12/12** (Alex: «troppo grande per essere un personaggio»): largo circa 2,5 caselle, prima 4 (`posaVolo.alaMisura` 0,62). **Campo ridipinto il 12/12 su richiesta di Alex**, delineato come nel video: prato a scacchi e strisce, sentieri lastricati dai ponti alle torri, acqua che scorre, cornice di pietra attorno al campo con la fascia del colore di chi difende quella metà, piazza lastricata e gradoni di pietra al posto del nero (`VISTA.campo`); **Contorno fatto il 12/12 sul video** (Alex: «la folla può anche non esserci»): niente pubblico, il campo sale e sotto c'è una piazza in festa con paletti e corda, festoni, lo stemma delle tre torri su un palo, casse e barili (`VISTA.contorno`) |
| 2.6 | Ogni carta si riconosce in piccolo (sagoma e segno distintivo); Tito in mezzo secondo. **Guardato il 15/12** sulla foto della mischia (7 unità, iPhone 390 × 844, unità alte 36 punti): con le figurine ognuno ha il suo segno (deltaplano, ruspa, moto, toro, cappello da mago, maglia bianca del portiere, ali di Tito). **Chiuso il 16/12** con Alex, dai suoi video sul telefono: le carte si riconoscono nel mucchio e si capisce subito chi è suo e chi del bot (anello e barra viola o rossi) |
| 2.7 | Esultanza a fine partita; ombre che aiutano a capire dove sta l'unità. **Fatta il 12/12 la festa di chi vince** (Alex: «le esultanze solamente quando si vince la partita: si butta giù la torre centrale oppure scade il timer»; non a ogni torre e non dopo una resa): ognuno a turno una di quattro esultanze (vittoria, saltello, applauso, ginocchio), chi vola gira su sé stesso, piovono coriandoli del colore di chi vince come nel video, la festa dura 3,2 s (prima 2,2) prima del risultato (`VISTA.festa`) |
| 2.8 | Prestazioni su telefono vero in mischia: prima si tolgono effetti, mai leggibilità. **Contatore pronto il 15/12**: aprendo il gioco con `?fps` (per esempio `…/nuova/?fps`) in partita compaiono i fotogrammi al secondo, il più basso della partita e il fotogramma più lento; il telefono se lo ricorda, `?fps=0` lo spegne. **Chiuso il 16/12** coi video di Alex sul suo iPhone in mischia: quasi sempre 60 fps (a volte 58); il più basso, 45, viene dall'avvio della partita; il fotogramma più lento arriva a 50-57 ms solo per un istante |

**Criterio di accettazione:** da una foto in mischia si capisce chi è mio, chi è nemico, chi sta attaccando e quale
torre è in pericolo.
**Come si verifica:** foto automatiche della stessa mischia (stesso seed) prima e dopo; misura in punti dell'altezza
delle unità sullo schermo; fotogrammi al secondo sul telefono di Alex; la simulazione non cambia (`npm run replay`).
**Dipende da Alex:** animazioni nuove (colpo subito, attacco con preparazione) se quelle di oggi non bastano.

## FASE 3 — Prima partita, tutorial e bilanciamento · 11 – 20 gennaio 2027
**Obiettivo:** un utente nuovo capisce e si diverte nei primi 3 minuti.

| # | Passo |
|---|---|
| 3.1 | Prima partita contro un bot molto gentile: chi è nuovo vince o ci va vicino e prende la prima busta. **Fatto il 15/12**: bot `primo` (`BOT.primo`, mazzi senza azioni) finché non si vince la prima volta, al massimo 3 partite (`HOME_NUOVA.primo`); misurato col giocatore di prova (`npm run sim -- --principiante --contro primo`): chi è nuovo vince il 91%, nel 61% delle partite il bot gli butta giù almeno una torre |
| 3.2 | Tutorial di 30-60 secondi dentro la prima partita: Fiato, scegli o trascina la carta, schiera nella tua metà, difendi Cesta e Montale, attacca la Guaita. **Fatto il 15/12**: cinque fumetti di Tito (`tre-torri/app/tutorial.js`, valori in `VISTA.tutorial`), solo alla primissima partita contro il bot `primo` (la home lo chiede con `tutorial: true`). Fiato, carta e «Schierala» fermano la partita finché non si fa quello che dicono; Difendi (quando il primo avversario entra nella tua metà, entro 35 s) e Attacca spariscono da soli. Prova: `scripts/prove/tutorial-tre-torri.cjs` |
| 3.3 | Tre livelli davvero diversi per reazione, errori e scelte (mai più danno); misurati con un giocatore di prova che gioca semplice. **Giocatore di prova pronto il 15/12** (`tre-torri/strumenti/principiante.mjs`): contro facile vince il 60%, contro medio il 33%, contro difficile il 26%; medio e difficile sono ancora vicini. **Fatto il 15/12**: si distinguono per quanto fiato aspettano prima di attaccare (`accumula`: facile 8, medio 5, difficile 8) e per come spingono (il difficile rinforza subito chi ha passato il fiume, `sostiene`); mai per il danno. Chi è nuovo vince col facile il 60%, col medio il 41%, col difficile il 13% (prima 60, 31, 28); tra bot facile contro medio 38%, medio contro difficile 26% (prima 43%) |
| 3.4 | Ritmo: partite di 2-3 minuti, rimonte possibili, nessuna torre laterale che cade nei primi secondi col bot facile. **Misura del 15/12** (giocatore di prova, mediana della prima torre persa): col facile 71 s, ma col medio 27 s e col difficile 29 s. **Dopo il 3.3 (15/12)**: facile 70 s, medio 44 s, difficile 39 s; durata media con chi è nuovo 170, 161 e 142 s. **Fatto il 15/12**: il bot non attacca nei primi 20 s, difende soltanto (`apre`; non il `primo`, che già aspetta il fiato pieno); il medio sbaglia un po' di più la posa e aspetta 6 di fiato. Chi è nuovo perde una torre entro 30 s nel 2% delle partite con tutti e tre i livelli (prima facile 7%, medio 36%, difficile 21%); prima torre a 75, 58 e 51 s; vince il 59%, 40% e 16%; chi perde la prima torre vince poi il 39%, 34% e 19% (rimonte); 2 partite su 3 durano tra 2 e 3 minuti, una su quattro va ai supplementari. `npm run sim` stampa ora anche queste misure |
| 3.5 | Scheda della carta completa: ruolo, costo, vita, danno, velocità, gittata, bersagli, abilità in una frase, rarità. **Fatto il 15/12**: accanto alla carta ruolo, classe (se dice di più del ruolo) e rarità colorata; sotto sei numeri (Fiato, Vita, Danno, Velocità, Gittata in caselle o «Da vicino», Bersagli: Terra, Terra e aria, Solo torri), poi il tratto e cosa fa. Le azioni mostrano i loro numeri (danno, area, bersagli, danno alle torri, quando arriva; il contropiede: su chi, raggio, durata, +35% di velocità e di colpi). La rarità sta in `CARTE.<carta>.rarita` (`tre-torri/sim/config.js`), la partita non la usa: **decisa da Alex il 15/12** (comuni Nanni, Ulizio, Bernardi, Fallo tattico; rare Pasolini, Babboni, Tordella, Contropiede; epiche Fusco, Azzurro, Rovesciata; leggendaria Tito) |
| 3.6 | Mazzo pieno e tocco un'altra carta: avviso e sostituzione guidata (oggi c'è solo da «Usa nel mazzo»). **Fatto il 15/12**: toccando una carta fuori escono «Usa» e «Info»; con «Usa» in cima la carta che entra chiede chi esce, il mazzo trema e una carta è «Consigliata» (stesso ruolo, poi fiato più vicino); dopo il cambio la nuova entra con un salto e una riga dice chi è uscito e il fiato medio prima e dopo |

**Criterio di accettazione:** 5 persone che non conoscono il genere finiscono la prima partita senza spiegazioni.
**Come si verifica:** `npm run sim` con il giocatore di prova contro ogni livello (vittorie, durata, prima torre caduta);
prova con 5 persone scelte da Alex, guardando dove si fermano.

## FASE 4 — Sfida un amico e collegamento al fantasy · 15 – 26 gennaio 2027
**Obiettivo:** il gioco porta utenti dentro Fantatitano e li fa tornare.

| # | Passo |
|---|---|
| 4.0 | Partita in diretta tra due persone e ricerca dell'avversario (sala sul server, bot nascosto quando nessuno cerca). **Fatto il 15-16/12** (PR #288, #289; bot nascosti del tutto, deciso da Alex il 16/12) |
| 4.1 | Sfida un amico con un link da mandare (WhatsApp): chi lo riceve entra, gioca, può chiedere la rivincita. **Fatto il 16/12, in diretta**: Amico → «Manda il link» (foglio di condivisione del telefono, se no il link si copia) e si aspetta l'amico; chi apre `…/nuova/?sfida=<codice>&da=<nome>` vede chi lo sfida e gioca. Amichevole: coppe, monete, buste e statistiche non cambiano. «Rivincita» porta tutti e due nella stanza dopo. Se l'amico non arriva entro 5 minuti la partita lo dice (niente bot); un link scaduto o annullato dice subito «Sfida scaduta» (Alex, 16/12). Prova `scripts/prove/sfida-amico.cjs` |
| 4.2 | Dal gioco alla formazione e alla lega; dal fantasy al gioco quando non c'è una scadenza vicina. **Prima metà fatta il 16/12 (schema deciso con Alex)**: i due repository si parlano solo dal database, il gioco legge e basta con `tretorri_mio_fantasy()` (`supabase/004-tretorri-fantasy.sql`, applicata; l'utente viene solo dal token). In Gioca, solo con l'accesso dell'app, una striscia piccola accanto al cammino: «Formazione da fare · scade tra X h» (in evidenza, entro `HOME_NUOVA.fantasy.imminente`) o «Lega X · Formazione OK»; il tocco apre fantatitano.site (formazione o lega) fuori dal gioco. Resta: dal fantasy al gioco (dipende dalla PR #114 dell'app) |
| 4.3 | Classifica tra amici o della lega (prima di quella globale). **Fatto il 16/12 (schema deciso con Alex)**: il tasto Classifica della home legge `tretorri_classifica_lega()` (`supabase/005-tretorri-classifica.sql`, solo lettura, l'utente solo dal token, solo le proprie leghe; del salvataggio solo coppe e record). Una scheda per lega se sono più di una (scorrono di lato), i primi 50 (`HOME_NUOVA.classifica.righe`), la mia riga sotto un separatore se sono più giù, squadra con l'allenatore sotto, stemma o iniziali sul colore; chi non gioca ancora è una riga sola in fondo col conteggio. Senza accesso «Entra con Fantatitano». Niente scheda Globale e niente «Sfida» per ora (la sfida diretta col 4.5) |
| 4.4 | Un evento semplice che si ripete: la sfida del giorno. **Saltato il 16/12 (Alex: «salta il 4.4»)**: dalle Modalità tolta il 27/12: al suo posto ci sono le missioni |
| 4.5 | Avvisi solo utili: sfida ricevuta, rivincita, busta pronta, evento in scadenza. **Parte A fatta il 16/12 (schema deciso con Alex), dentro il gioco**: pallino rosso col numero sulla barra in basso (Gioca: buste pronte; Premi: premi del cammino), non sulla sezione che si guarda; al ritorno nella home un solo avviso breve in alto per le buste diventate pronte mentre si era via («2 buste sono pronte!»), sotto la barra in alto, lontano dalla striscia del fantasy, si chiude da solo, con la X o toccandolo (porta a Gioca), fuori dal riquadro non ferma i tocchi (`HOME_NUOVA.avvisi`). Rivincita c'era già a fine partita; evento in scadenza non c'è col 4.4 saltato; «Ti hanno sfidato» arriva con la sfida diretta dalla classifica. **Parte B (avvisi sul telefono a gioco chiuso) per quando il gioco è pubblico**: riusa le notifiche dell'app (push_subscriptions, la funzione che spedisce i promemoria), e serve per forza un interruttore «Avvisi del gioco» nelle impostazioni dell'app, separato dai promemoria del fantasy (Alex, 16/12) |

**Proposta per stare nei tempi (da confermare con Alex):** la sfida al lancio è **a distanza, non in diretta**. Chi
sfida gioca contro il mazzo e il nome dell'amico, **guidati dal bot e dichiarati come tali** («il mazzo di Marco,
guidato dal bot»); l'amico fa lo stesso dal link; i due risultati si confrontano e parte la rivincita. La partita in
diretta tra due persone resta per dopo il lancio: il server oggi fa solo da eco.
**Criterio di accettazione:** un utente invita un amico, l'amico entra dal link, gioca ed entrambi vedono risultato e rivincita.

## FASE 5 — Beta, misure e rilascio · 25 – 31 gennaio 2027
- **Dal 24 gennaio nessuna funzione nuova**: solo blocchi, errori, cose che non si capiscono, squilibri evidenti.
- Beta chiusa con utenti veri di Fantatitano su iPhone e Android. **Schema deciso con Alex il 16/12**: 10-20 tester scelti da Alex dalle leghe attive (misti iPhone e
  Android, tengono i progressi al lancio), lista in `tretorri_beta` e cancello `tretorri_ammesso()` con un interruttore
  generale nel database; misure anonime (`tretorri_eventi`, 90 giorni) con piattaforma, errori e disconnessioni; tasto
  «Segnala» con i dati tecnici (WhatsApp per i commenti lunghi); suoni base e una pagina Impostazioni con l'audio;
  riga della privacy dell'app; beta da subito a metà gennaio. **Fatti il 16/12**: tabelle, misure, «Segnala» e
  riassunto per il proprietario. **Online il 16/12** con la privacy e la cancellazione dell'account (app #426 e #427). Poi suoni base
  (solo effetti, accesi di partenza, pausa minima tra due uguali, muti in sottofondo) e Impostazioni con l'audio,
  la versione, privacy e termini letti dentro il gioco.
- **Dopo la beta, prima del 24 gennaio (Alex, 17/12)**, in quest'ordine: 1) classifica generale con le coppe scritte
  dal server (fatta il 17/12); 2) livelli dei personaggi (carte + monete; Alex 17/12: +6% vita e danno a livello,
  carte da 1 a 14 e torri da 1 a 10 con l'esperienza dal 26/12, bot per arena 1-2 / 3-5 / 5-7, amichevoli tutte al livello 1), buste con le carte (2a: progressi,
  collezione e buste sul server, fatta il 17/12; 2b: i livelli in partita, fatta il 17/12), casse a pagamento da 2,39 / 5,99 / 11,99 € (Italia, dal 18/12) con le probabilità mostrate (App Store e Google Play), tutto
  sul server; 3) clan senza chat libera (se il tempo manca, dopo il lancio). Personaggi nuovi dopo il lancio, uno alla
  volta, solo con consenso commerciale.
- **Negozio (Alex, 17/12):** 3a fatta il 17/12 (casse, probabilità, server, 010); 3b acquisti Apple nell'app iOS
  (plugin, controllo con Apple, recupero dei sospesi, build di Alex); 3c Google Play nella TWA (Play Billing, controllo
  con Google, pacchetto nuovo). Prima di 3b/3c la riga sugli acquisti nella privacy dell'app.
- **Torri e ricerca (Alex, 26/12):** fatti il 26/12 i livelli delle torri con l'esperienza e la ricerca che parte da
  giocatori simili e si allarga. Fatte lo stesso giorno le missioni del
  giorno e della settimana. Poi, in ordine: un nuovo resoconto su cosa
  manca, giocatori nuovi fino ad almeno 20 personaggi e 3-4 azioni per l'apertura a tutti.
- **Carte nuove (27/12):** fatti la Curva e il Pullman dei tifosi. Prossime: il Fumogeno (azione: nuvola che rallenta e
  toglie vita) e 9 giocatori col consenso p3 o p4, scelti da Alex.
- **Equilibrio (27/12):** fatti XP più lenti, copie per rarità e bot difficile che insegue. Da riguardare coi tester
  veri e ogni volta che si aggiungono carte (cambia quante copie di ognuna escono).
- Misure: quanti iniziano la prima partita, quanti la finiscono, quanti rigiocano, quanti invitano, dove lasciano,
  durata media, vittorie per livello.
- **Prima di aprire la classifica globale (Alex, 16/12):** le coppe le scrive il telefono nel suo salvataggio e il
  database non le controlla; chi smanetta può gonfiarle. Le coppe vanno controllate o scritte dal server (per
  esempio dal server della diretta, a fine partita) prima di una classifica tra sconosciuti.
- Lista del rilascio: account e progresso, mazzo salvato, ricompense, link della sfida, tutorial, prestazioni sul
  telefono, audio acceso/spento, impostazioni, privacy e termini se servono, come si torna indietro se va male.
- Annuncio Instagram/Stories con sondaggio: la modalità Tre Torri dentro Fantatitano, la prima sfida, la carta Tito.

**Criterio di accettazione:** rilascio a fine gennaio col giro completo stabile, anche se Squadra ed Eventi avanzati
restano per dopo.

---

## Fine gennaio è a rischio? Sì, su quattro punti
1. **Account e progresso dentro Fantatitano.** Oggi tutto sta sul telefono. Il fantasy vive in un altro repository
   (`jefebcn/fantasyfootballrsm`), che da qui non si vede: serve sapere come il gioco riconosce l'utente.
2. **Partita in diretta tra due persone.** Server, attese, disconnessioni e imbrogli in cinque settimane, con le feste
   in mezzo, non ci stanno insieme al resto.
3. **3D e animazioni.** Ingrandire e chiarire si fa col codice; animazioni nuove dipendono dai file che prepara Alex.
4. **Ricompense legate al campionato vero e avvisi sul telefono.** Servono dati e permessi dell'app.

## Cosa si taglia per proteggere il rilascio (in quest'ordine)
1. Partita in diretta → sfida a distanza dichiarata (fase 4, proposta sopra).
2. Squadra ed Eventi: nascoste al lancio; resta solo la sfida del giorno se è pronta.
3. Classifica globale: solo amici o lega.
4. Carta della settimana sulla forma reale e torneo del weekend: dopo il lancio.
5. Avvisi sul telefono: al lancio solo il segno dentro il gioco e il link della sfida.
6. Numeri del danno, collezione e livelli delle carte, replay oltre l'ultima partita.

Non si taglia: giro completo, leggibilità in mischia, tutorial, prima partita gentile, link della sfida.

**Alex, 12/12 (sera), sui punti 1–5:** «per queste cose poi dobbiamo valutarle meglio in secondo momento quando gioco
è più pronto per capire come aggiungerle, per ora andiamo avanti». Quindi su partita in diretta o sfida a distanza,
Squadra ed Eventi, classifica globale, carta della settimana e torneo, avvisi sul telefono **non si decide e non si
costruisce niente adesso**: se ne riparla con Alex quando il giro e la partita sono a posto (fine fase 2). Fino ad
allora si va avanti con le fasi 1, 2 e 3, che non dipendono da queste scelte.

## Fonti guardate
- 12/12, indicato da Alex: un archivio pubblico (2016–2018, fermo) che elenca carte, arene, buste, leghe e livelli di
  un gioco del genere. **Non si prende niente**: non ha codice di partita né valori di combattimento, i dati veri
  stanno in un archivio a parte che non c'è, e le sue immagini sono quelle originali del gioco (vietate dalle nostre
  regole). Idee di struttura che abbiamo già o che si possono valutare dopo il lancio: carte che si sbloccano arena
  per arena, buste con numero di carte e monete che crescono con l'arena, livelli del giocatore che rinforzano le
  torri, tasto «mazzo a caso».

- 12/12, mandato da Alex: il video di una partita intera di un gioco del genere (3 minuti scarsi, telefono in
  verticale). **Si prendono misure e comportamenti, non immagini.** Il flusso è già il nostro: tempo regolamentare,
  fiato doppio nell'ultimo minuto con avviso a 60 e 30 secondi, conto alla rovescia degli ultimi 10, supplementare
  dove la prima corona decide, torre principale che si sveglia quando cade una laterale, zona di schieramento che
  avanza, un secondo per entrare in gioco. Sulla truppa che vola, misurato sui fotogrammi (una casella = 19 punti):
  | Cosa | Nel video | Da noi dopo il 12/12 |
  |---|---|---|
  | Distanza sullo schermo tra corpo e ombra | 2,5–2,8 caselle | Azzurro circa 2,3 (`posaVolo.disteso.quota` 3,2); Tito più basso, ombra subito sotto (`posaVolo.sospeso.quota` 1,8) |
  | Ombra | macchia scura e morbida dritta sotto, larga circa 2 caselle | `VISTA.ombraVolo`, niente ombra vera di fianco |
  | Percorso | dritto sul bersaglio, sopra il fossato, senza passare dai ponti | già così (`tappa` in `partita.js`) |
  | Velocità | circa 1,5 caselle al secondo | Azzurro «veloce» 1,5; Tito «lenta» 0,8 |
  | Con chi è a terra | gli passa sopra, non si urtano | già così |
  | Quando arriva a tiro | si ferma in aria a distanza e tira, sempre in movimento sul posto | già così, con dondolo e rollio |
  | Quando è colpita | tutto il corpo si accende per un attimo | `VISTA.lampo`, per tutte le unità |
  | Barra della vita | sopra il corpo, del colore della squadra | `barra` di ognuna delle due pose di volo |
  Sul campo, dallo stesso video (struttura, non immagini): il terreno riempie lo schermo e ha una cornice spessa che
  lo delinea, ogni metà ha il colore di chi la difende, le caselle si leggono a scacchi poco contrastati, i sentieri
  vanno dai ponti alle torri di lato e da lì alla torre principale, fuori dal campo non c'è nero ma terreno decorato.
  Da noi resta un campo da calcio (prato, linee, aree) dentro una rocca del Titano. Le quattro immagini dipinte
  (`public/tre-torri/arena/erba|lastre|acqua|muro.webp`) sono state generate il 12/12 con Higgsfield da descrizioni
  nostre, senza immagini di altri giochi come riferimento.
  Da valutare dopo: il nome della carta e l'orologio dell'entrata disegnati sul campo nel punto dove si schiera,
  il velo rosso sulla metà dove non si può schierare mentre si trascina una carta, le corone che compaiono al
  centro quando cade una torre.

## Decisioni che servono da Alex

| Entro | Domanda |
|---|---|
| ~~20/12~~ deciso 13/12 | Come entra l'utente Fantatitano: direttamente da Fantatitano, con lo stesso account, e tutto salvato lì (passo 1.6) |
| deciso 16/12 | Bot nella ricerca dell'avversario: nascosti del tutto, nessuna riga nelle regole che dica che l'avversario può essere il computer (Alex) |
| rimandata da Alex il 12/12 | Sfida un amico al lancio (a distanza dichiarata o in diretta): se ne riparla a gioco più pronto, insieme ai punti 1–5 dei tagli |
| 10/1 | Animazioni nuove: quali può preparare Alex e per quando |
| 15/1 | Le 5 persone per la prova della prima partita; chi entra nella beta |
| 20/1 | Testo dell'annuncio, privacy e termini |
