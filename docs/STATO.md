# Stato — Fantatitano Tre Torri

## 29/12/2026
- **Confronto col genere, fotogramma per fotogramma (Alex, 29/12: «procedi con tutto»):** da cinque suoi video, tre PR.
  1. **Momenti forti (questa, solo grafica):** la torre che cade esplode in blocchi di pietra e polvere e lo schermo trema;
     la corona dipinta esce dalla torre e vola sul punteggio, che ora si vede solo in quel momento e nel finale. Avvisi
     grandi a metà campo con un fischio (60 secondi, fiato X2, 30 secondi, supplementari), orologio che lampeggia rosso
     negli ultimi 30. Finale di 4 secondi: triplice fischio, carte che scendono via, con la Guaita saltano anche le altre
     torri di chi ha perso, poi «Partita finita!». Tutto in `tre-torri/app/momenti.js` e `VISTA.momenti`; prova
     `scripts/prove/momenti.mjs`. Nessun server da ripubblicare.
  2. **Carte e dettagli (solo grafica):** la carta che non si può pagare è grigia e riprende colore dal basso col fiato;
     il costo della carta scelta si vede sulla barra; il fiato speso lampeggia e sul campo sale il «-4»; la carta nuova
     vola da «Poi» al suo posto (`tre-torri/app/mano.js`, `VISTA.mano`). Sopra ogni unità c'è sempre il suo livello, a
     sinistra della barra quando è ferita (`VISTA.livelloUnita`).
  3. **Velocità (simulazione):** passi come nel genere, 0,92, 1,24, 1,86 e 2,48 caselle al secondo (prima 0,8, 1,1, 1,5
     e 2,0). Media e veloce misurate sui video, lenta e velocissima in proporzione. Il Contropiede accelera del 45%
     (prima 35%), se no scendeva sotto le altre. Su 3000 partite, stessi semi: durata da 173,5 a 170,8 s, supplementari
     da 25,1% a 23,6%, nessuna anomalia. Fuori dal 45-55% restano le tre di prima: Tito 56,7%, Rovesciata 44,7%, Fallo
     43,6%. `DIRETTA.versione` 7: dopo il merge vanno ripubblicati insieme la funzione `tretorri-partita` e il server
     delle partite. I replay salvati prima non tornano più uguali.
  L'entrata in campo resta mezzo secondo, come l'ha voluta Alex.

## 28/12/2026
- **Barra in alto nella home (Alex, 28/12):** nome tagliato e coppe sotto le monete. Ora delle coppe si vede il numero, i
  saldi da 100.000 in su si accorciano (`T.corto`), sui telefoni le misure sono più strette e «Segnala» dei tester sta
  nelle Impostazioni. La prova `home-nuova.cjs` controlla che niente si tocchi, anche con nomi lunghi e numeri grandi.
- **Mercato del giorno (Alex, 28/12):** in cima a Premi, un regalo di 50 monete e cinque carte da comprare con le monete,
  ognuna una volta al giorno; cambia a mezzanotte italiana. Prezzi: 10 copie di una comune 60 monete, 4 di una rara 80,
  1 epica 80, 1 leggendaria 400 (`HOME_NUOVA.mercato`). Le offerte escono dal giorno, uguali per tutti, senza niente da
  salvare; ognuno vede solo le carte che può già avere. Il server decide (`azione: 'mercato'`), nessun SQL nuovo.
  - Le carte sono quelle vendibili delle casse: le monete stanno anche nelle casse a pagamento, quindi un giocatore
    entra nel mercato solo col consenso commerciale (p3 o p4), da solo, appena c'è. Oggi: Babboni, Liverani (se già
    trovato) e le sei carte senza persone.
  - Prezzi simulati su sei mesi (4 partite al giorno): dopo una settimana avanzavano 3.600 monete. Chi compra le copie che
    gli mancano è più avanti di quasi un livello dopo una settimana e di mezzo dopo un mese, pari dopo sei. Chi compra
    tutto resta indietro, perché dopo il terzo mese mancano le monete: per questo la conferma dice se le copie servono.
  - Dopo il merge va ripubblicata la funzione `tretorri-partita`; il server delle partite no.
- **Rimborsi delle casse (Alex, 28/12):** prima chi si faceva rimborsare da Apple o Google teneva le carte, e
  l'acquisto contava ancora negli incassi e nel 10% dei giocatori. Ora il server se ne accorge da solo, senza niente da
  impostare negli store: toglie monete, diamanti e carte di quella cassa, fa scendere le carte salite con quelle copie
  e segna l'acquisto «rimborsato». Mai sotto zero, nessun debito. La home lo dice una volta (docs/RICETTE.md,
  «Negozio»). Valgono gli acquisti dal 29/12: quelli delle prove di dicembre restano come sono.
  Dopo il merge: rilanciare la 010, poi la 016, poi ripubblicare la funzione `tretorri-partita`. Il server delle
  partite no: le regole della partita non cambiano.

## 27/12/2026
- **Tito fluido, prova (Alex, 27/12):** il volo e il calcio di Tito sono fotografati dal suo modello 3D: 16 fotogrammi e
  otto direzioni invece di 6 e tre (`FIGURINE.fluidi`, foglio `figurine/tito_fluido.webp`). Si rifà con
  `node scripts/figurine3d/tito.cjs`, che aggiunge al modello le ossa di ali e coda. Senza la voce in `fluidi` torna la
  tavola disegnata. Pesa 1 MB e 24 MB di memoria (una tavola 8): prima di farlo per tutti servono texture compresse.
- **La Curva e il Pullman (Alex, 27/12):** le prime carte coi tifosi, disegni nostri e nessuna persona vera: niente
  consenso, si usano da subito ed escono in buste e casse (`carteBase`).
  - **La Curva**, comune, 3 di fiato: 4 tifosi insieme (vita 240, danno 150 l'uno). **Il Pullman**, raro, 5 di fiato:
    una struttura che resta 30 s e fa scendere 2 tifosi ogni 6 s, 10 in tutto, col suo livello (`CLASSI.pullman.manda`,
    `scendono` in `partita.js`). Non colpisce; lo fermano aree, rovesciata e chi lo raggiunge presto.
  - Grafica: tavole `public/tre-torri/figurine/curva.webp` e `pullman.webp` (`FIGURINE.locali`), carte
    `public/img/nuova/carta-*.webp`, fatte con Higgsfield. Il pullman si vede di schiena da chi l'ha messo; la porta si
    apre a ogni discesa (`FIGURINE.porta`) e i tifosi crescono uscendo (`FIGURINE.scende`).
  - Rifiniture dopo il primo video (Alex, 27/12): la squadra avversaria ha tifosi e pullman rosso-arancio
    (`FIGURINE.divisa`, nello shader, niente seconda tavola); chi scende esce dalla porta e gira attorno al pullman
    (`FIGURINE.porta.esce`, `scende.strada`: si sposta solo il disegno); i passi sono sfalsati; foglio nuovo
    `curva_extra` con colpo di schiena, esultanza e caduta.
  - **Le strutture non si attraversano (Alex, 27/12):** il pullman occupa tutto il suo disegno (`CORPO.pullman`, prima
    metà), si parcheggia lontano da rive, bordi e torri (`spazio`), nessuna struttura va sopra un'altra, e i tifosi
    stanno fermi mentre scendono (`scesa`). Prima i personaggi stavano sul pullman il 4,4% del tempo, ora 8 passi su 2,7 milioni; lo misura
    `npm run sim` («dentro le strutture») e oltre uno su mille è un'anomalia.
    Regole cambiate: `DIRETTA.versione` 6, dopo il merge si ripubblicano funzione e sala delle partite.
  - **Le figurine guardano dove vanno (Alex, 27/12):** lo specchio era una scala negativa, che three.js ignora sulle
    immagini piatte: fino al 27/12 nessuna carta si girava a sinistra, e Bernardi, Pasolini e Liverani in diagonale non
    si giravano a destra. Ora si specchia la texture; `FIGURINE.stabile` evita lo sfarfallio in diagonale.
  - **Personaggi bloccati (Alex, 27/12):** i tifosi scendono in 0,6 s (`scesa`) e il disegno arriva al posto quando
    partono, senza fermarsi. Ulizio non cura più le strutture (Tordella accanto a lui non finiva mai) e chi non si sposta
    per un secondo gira dall'altra parte (`CAMPO.sbloccaDopo`). Momenti fermi in 300 partite: da 7271 a 1588.
    1200 partite: Pullman 47,2%, Curva 47,7%, nessuna anomalia.
  - Simulatore, 2100 partite medio contro medio: Pullman 50%, Curva 46,5%, durata media 173 s, nessuna anomalia; le
    altre carte si spostano di 1-2 punti. Il bot parcheggia il pullman (`BOT.parcheggio`) e lo usa nel mazzo difficile.
  - Busta d'oro: i premi si vedono uno alla volta solo per i primi 8 (`PREMIO.lunga.uno.quanti`: monete, diamanti e le
    carte più rare), poi l'elenco intero. Con 16 carte l'apertura superava i 30 secondi.
  - Messaggio della diretta alla versione 5: dopo il merge si ripubblicano **insieme** funzione e server delle partite.
- **Tolta «Sfida del giorno – In arrivo» dalle modalità (Alex, 27/12):** ci sono già le missioni in Eventi.
- **Equilibrio dei livelli (Alex, 27/12).** Simulati 360 giorni con le regole vere (4 partite al giorno, metà vinte,
  tutte le missioni):
  - Esperienza: con gli XP delle missioni le torri erano al 9 dopo un mese. Soglie nuove (`HOME_NUOVA.esperienza`):
    torri 4 dopo una settimana, 6 dopo un mese, 7 dopo tre, 10 in un anno, al passo delle carte del mazzo.
  - Copie per rarità (`HOME_NUOVA.livelli.carte`): per il 14 servono 1.654 copie di una comune, 659 di una rara, 253 di
    un'epica, 75 di una leggendaria (prima 1.654 per tutte). Il mazzo sale insieme: 8 dopo un mese, 11 dopo sei.
  - Il bot difficile insegue chi è più forte (`LIVELLI_CARTE.insegue`): da 1 a 3 livelli sotto la media delle sue carte
    e sotto le sue torri, mai sotto i suoi soliti. Con carte al 12 si vinceva il 98% delle partite, ora circa il 55-64%.
    Facile e medio non cambiano. 1000 partite senza anomalie, replay uguali.
  - Dopo il merge va ripubblicata la funzione `tretorri-partita`; il server delle partite no (le regole in diretta
    sono le stesse).

## 26/12/2026
- **Carte dal livello 1 al 14, torri dall'1 al 10 (Alex, 26/12).** Le carte salgono con copie e monete come prima; i
  due passi in più costano 350 e 500 copie, 12.000 e 20.000 monete (`HOME_NUOVA.livelli`). Le torri salgono con
  l'esperienza: il loro livello è quello del giocatore, fino a 10 (`N.livelloTorri`), e valgono +8% di vita e danno a
  livello (`LIVELLI_TORRI`). Si vedono sotto il mazzo (livello e barra), nella corona sopra le torri in partita (prima
  c'era sempre scritto 11) e a fine partita quando salgono. Nelle amichevoli torri e carte stanno al livello 1.
- Perché l'8% (simulatore, 500 partite, tutti e due uguali): con le torri ferme la durata media scendeva da 175 s al
  livello 1 a 105 s con le carte al 14; con le torri che crescono è 175-178 s a tutti i livelli (carte 5, 9, 14 con
  torri 4, 7, 10). Al livello 1 la partita è identica a prima. Un livello di torri in più vale il 56% di vittorie, tre
  livelli il 70%. Anche il bot ha le sue torri (facile 1-2, medio 2-4, difficile 4-6): chi è nuovo vince quanto prima.
- **Missioni del giorno e della settimana (Alex, 26/12):** nella sezione Eventi, tre al giorno (mezzanotte italiana) e
  tre alla settimana (dal lunedì), uguali per tutti e a giro (`HOME_NUOVA.missioni.giri`): finire partite, vincere,
  corone, buste aperte, carte salite di livello. Premi: 40 monete e 10 XP al giorno, 200 monete, 5 diamanti e 40 XP
  alla settimana; chi le fa tutte e tre apre subito una busta blu o d'oro. Gli XP fanno salire anche le torri. Le conta
  e le paga il server (`azione: 'missione'`), dentro il progresso di sempre: niente SQL nuovo. Non contano
  amichevoli, partite abbandonate o in cui ci si arrende, casse comprate. Un premio non preso scade con le sue missioni.
  Per le corone in diretta serve il server delle partite ripubblicato (`risultati` ora manda corone e resa).
- **Ricerca dell'avversario per zone (Alex, 26/12):** prima due giocatori simili per coppe e forza (il livello medio di
  carte e torri), poi la zona si allarga a 1,5 e a 3 secondi, da 5 secondi va bene chiunque (`DIRETTA.zone`,
  `server/src/sala.js`). Chi in coda è solo va col bot dopo 4 secondi, come prima.
- **Casse e forza (Alex, 26/12):** che chi compra diventi forte più in fretta è voluto; niente tetti al vantaggio.
- Il messaggio della diretta è alla versione 4: dopo il merge vanno ripubblicati **insieme** la funzione
  `tretorri-partita` e il server delle partite (`server/`).

## 20/12/2026
- **Liverani senza buchi (Alex, 20/12):** nelle prime tavole la maglietta bianca e il fumo erano trasparenti (lo
  script li prendeva per fondo chiuso dentro al disegno). Liverani è ora in `FIGURINE.sorgente.maglia` come Tordella;
  tavole rifatte e caricate come `figurine/liverani_v2.webp` e `figurine/liverani_diag_v2.webp`
  (`FIGURINE.versioni`). Controllo su fondo verde e conto automatico: nessun buco chiuso, nessun bianco del fondo;
  l'unica nuvoletta di fumo rimasta vuota è stata riempita di bianco. Le v1 restano nel bucket, non usate.

## 19/12/2026
- **Carta leggendaria Liverani (Alex, 19/12):** la leggenda sul bolide, centrocampista; in campo ala con la carica e coi numeri di Babboni
  (`CARTE.liverani`, modello `leggenda_liverani`, il suo player_id: consenso p4 con la casella delle casse, verificato).
  Due fogli nel bucket (`figurine/liverani_v1.webp`, `figurine/liverani_diag_v1.webp`, righe del primo riordinate con
  `FIGURINE.ordine`) e il ritratto `figurine/liverani_carta_v2.webp` (la card mandata da Alex; la v1, non usata, resta nel bucket); dai disegni è tolto lo stemma della marca d'auto
  (il cofano e il retro coperti col rosso intorno). Regola nuova `HOME_NUOVA.daTrovare`: la carta esce da casse e buste
  ma entra nel mazzo solo dopo averne trovata una copia (`N.daTrovare`, `N.bloccata`, anche sul server). Simulatore,
  1000 partite: Liverani 47,4%, nessuna anomalia; Tito passa da 53,7% a 55,3% (due ali con la carica rendono le
  partite più svelte); principianti e replay uguali.
- **Amici più chiari (Alex, 19/12):** la finestra degli amici è a gruppi: in cima le richieste ricevute in un riquadro
  dorato, poi gli amici (chi è in gioco ora in cima, col punto verde), in fondo le richieste mandate. Ogni riga ha la
  figurina del primo giocatore del suo mazzo, coppe e livello, e per gli amici quando sono passati. Sul tasto Amico un
  numerino rosso dice quante richieste aspettano. Il database dà questi dati con la nuova `tretorri_amici()`
  (`supabase/015-tretorri-amici-elenco.sql`, prova `supabase/prove/015-amici-elenco-prova.sql` dopo 006 e 012); i
  tempi sono in `HOME_NUOVA.amici` (`presente`, `segno`).
- **Tornare a Fantatitano dal gioco (Alex, 19/12):** in alto a sinistra c'è una casetta che porta alla home di
  Fantatitano (`HOME_NUOVA.fantasy.casa`). Il tocco sulla formazione da fare, sulla lega e su «Accedi» della
  classifica si apre nella stessa finestra: con `target="_blank"` l'app Android apriva Chrome invece di restare
  nell'app. Il nome nella barra resta su una riga; sotto i 380 px la barra ha meno spazio fra le cose.
- **Incassi di Titan Deck e parte per i giocatori (Alex, 19/12):** ogni acquisto ora salva se è una prova degli store
  (TestFlight, sandbox, tester delle licenze Google), il prezzo pagato, valuta, paese e la quota per i giocatori e
  l'Associazione Sammarinese Calciatori: per ora il 10% del prezzo pagato (`HOME_NUOVA.negozio.incassi`). Gli 11
  acquisti fatti fino al 19/12 erano tutti prove e sono segnati così. `tretorri_admin()` (014) dà all'admin dell'app
  giocatori, partite, squadre, acquisti, totali divisi e quante volte ogni giocatore vero è uscito nelle casse.
- **Casse: il consenso commerciale vale solo dal testo p3 (Alex, 19/12):** `tretorri_srv_negozio`
  (`supabase/010-tretorri-negozio.sql`) mette nelle casse solo i giocatori la cui ultima adesione è p3, p4 o
  successiva, registrata in `consensi_testi`, con la casella spuntata. Prima bastava `sponsor`, che c'era anche sui
  «sì» v1 di ottobre (sponsor e premi, non casse): così uscivano due giocatori senza il consenso giusto. Prova in
  `supabase/prove/010-negozio-prova.sql`.

## 18/12/2026
- **Acquisti con l'App Store per l'app iOS 1.3 (Alex, 18/12):**
  - Nel gioco: il ponte `src/casa/nuova/negozio-apple.js` usa il plugin `AcquistiApple` del guscio iOS (StoreKit 2,
    PR nel repository dell'app). Su iPhone c'è solo l'App Store e il prezzo sul tasto è il `displayPrice`, con
    2,39 / 5,99 / 11,99 € come riserva.
  - Sul server: `verificaApple` controlla la transazione con l'App Store Server API prima di consegnare (prima
    produzione, poi sandbox) e accetta solo app giusta, prodotto giusto, consumabile, non rimborsato. Lo stesso ID di
    transazione si consegna una volta sola (`tretorri_acquisti`, unico per piattaforma e transazione). Dopo la
    consegna il telefono chiama `finish()`, così la cassa si ricompra.
  - Messaggi in italiano per acquisto annullato, in attesa («Chiedi di acquistare») e fallito. Un acquisto approvato
    più tardi lo avvisa StoreKit e la home lo manda subito al server.
  - Niente «Ripristina acquisti»: per i consumabili non serve, e le transazioni non chiuse si riprendono da sole a
    ogni ingresso.
  - Segreti da mettere in Supabase (Alex): `APPLE_IAP_ISSUER_ID`, `APPLE_IAP_KEY_ID`, `APPLE_IAP_CHIAVE`. Prove:
    `scripts/prove/apple.mjs` (anche in CI) e il caso iOS in `negozio.cjs`.
- **Casse: si ricomprano, si aprono come casse, prezzi nuovi (Alex, 18/12, dopo il primo acquisto vero dell'amico
  con la build 3):**
  - Perché non si ricompravano: nell'app le chiamate della Digital Goods API (prezzi, consumo, acquisti aperti)
    rispondono «clientAppError» (evento `prezzi_errore`), il pagamento invece va. L'acquisto non veniva mai
    consumato e Google non lasciava ricomprare lo stesso prodotto.
  - Ora consuma il server, con la Play Developer API (`consumaGoogle` in `supabase/funzioni/tretorri-partita/google.js`,
    l'account di servizio ha già «Gestione di ordini e abbonamenti»), subito dopo la consegna e anche quando lo
    stesso acquisto torna (`consumato: true` nella risposta).
  - Il telefono tiene la ricevuta (`tretorri.ricevute`) dal pagamento finché l'acquisto non è consumato e la rimanda a
    ogni ingresso: una cassa pagata arriva anche se la rete cade. Se il server non riesce a consumare, ci prova il
    telefono.
  - Tolto il tetto di 10 casse al giorno (`limiteGiorno`): le casse a pagamento si comprano quante si vuole. Lo stesso
    acquisto due volte si consegna una volta sola, come prima.
  - Le tre casse del negozio adesso si vedono chiuse (`cassa-*-chiusa`, fatte con Higgsfield dalle aperte). Comprata,
    la cassa entra, si scuote, si apre col lampo (diventa quella aperta) ed escono le buste che c'erano dentro, a
    ventaglio; poi i premi (`PREMIO.cassa`, `cassa()` in `src/casa/premio.js`).
  - Prezzi di riserva 2,39 / 5,99 / 11,99 € (quelli italiani). Il prezzo vero resta quello di Google: i prezzi si
    richiedono fino a 3 volte (`H.negozio.prezzi`).
  - Le prime tre casse comprate dall'amico, una per tipo, sono rimaste non consumate e il loro token non è salvato da
    nessuna parte. Google le rimborsa da solo dopo 3 giorni, oppure Alex le rimborsa subito dalla Play Console.
  - Prove: `scripts/prove/coppe-server.mjs`, `google-play.mjs` e `negozio.cjs` aggiornate. Dopo l'unione va
    ripubblicata la funzione `tretorri-partita`.
- **Squadra, passo 1 (Alex, 18/12: «una cosa tipo i gruppi del genere ma col nome Squadra»):** la scheda Squadra
  non è più «in costruzione».
  - Senza squadra: «Crea squadra», le richieste mandate (si annullano), la ricerca per nome e le squadre consigliate
    (non chiuse, con posto, prima le più forti).
  - Creare: nome unico (3–20 lettere), frase, stemma fatto di forma e colore disegnati da noi, chi può entrare
    (aperta, su richiesta, chiusa) e le coppe minime. Al massimo 30 giocatori.
  - Con la squadra: stemma, nome, frase, coppe di tutti, regole; le richieste da accettare (capitano e vice); i
    compagni per coppe con ruolo, arena e «online» o «visto … fa». Toccando un compagno: «Sfida» (come per gli amici:
    i compagni si sfidano anche senza essere amici), e secondo il ruolo nomina o togli vice, passa la fascia,
    allontana. Capitano e vice cambiano frase, stemma e regole. «Esci dalla squadra»: il capitano lascia la fascia al
    vice entrato prima, l'ultimo chiude la squadra.
  - File: `supabase/013-tretorri-squadre.sql` (da applicare al database), `src/casa/nuova/squadra.js`,
    `HOME_NUOVA.squadra`. I numeri sono sia nella config sia nel database: `scripts/prove/squadra-numeri.mjs` controlla
    che siano gli stessi. Prove: `supabase/prove/013-squadre-prova.sql`, `scripts/prove/squadra.cjs` (anche in CI).
  - Prossimi passi: la chat libera della squadra (con segnala, blocca e filtro), poi chiedere e regalare carte.
- **Schieramento come nel genere (Alex, 18/12):** toccando o lasciando il dito oltre la linea del limite, il
  giocatore va sulla linea nella stessa colonna (sul fiume fuori dai ponti sulla riva, sopra una torre appena
  fuori): `puntoValido` in `tre-torri/sim/partita.js`, usato solo dal telefono (la regola resta `zonaValida`, la
  simulazione non cambia). Mentre si trascina una carta si vede l'ombra del personaggio, trasparente, nel punto dove
  cadrà (`VISTA.anteprima`); lasciando il dito entra. Prova: `scripts/prove/schieramento.mjs` (anche in CI).
- **Area delle carte azione (Alex, 18/12: «che si veda l'area che colpiscono»):** al posto dell'anello sottile che si
  allargava oltre l'area vera, un disco pieno e leggero col bordo acceso, grande esattamente quanto l'area della
  carta: bianco la Rovesciata, giallo il Fallo tattico, del colore di chi lo gioca il Contropiede. Si allarga in
  0,12 s, resta mezzo secondo e sparisce. La Rovesciata mostra già il punto dove cadrà mentre il pallone scende, col
  bordo che pulsa (`VISTA.aree`, `area()` in `tre-torri/grafica/vista.js`). Solo grafica: replay e simulazione uguali.
- **Nanni nuovo, sulla nuvola (Alex, 18/12):** due fogli nuovi (6 × 5 nell'ordine di Prandelli, più un 5 × 4 col
  raggio verso l'alto di schiena e la festa) nel bucket come `figurine/nanni_v2.webp` e `nanni_extra_v2.webp`, e la
  figura della carta `figurine/nanni_carta_v2.webp` (il ritratto della partita e della home: `figuraDi` ora usa il
  ritratto). Resta Difensore con la carica, le regole non cambiano (Alex: «deve rispecchiare il suo ruolo vero»).
  Lo strumento delle figurine ha la regola `sorgente.nuvola`: sulla nuvola quasi bianca un buco è solo il bianco
  puro, tolto già da piccolo (sotto le ascelle), tranne il cuore dell'energia (attorno c'è azzurro). I file vecchi
  (`nanni_v1.webp`, il toro) restano nel bucket finché Alex non dice di toglierli; `giocatori/domagnano_9.webp` è
  dell'app e non si tocca.
- **La sfida a un amico non arrivava (Alex, 18/12):** nei registri di Supabase la funzione della notifica
  (`tretorri-avvisa`) non era mai stata chiamata e nessun telefono aveva chiesto le sfide. Tre cause: la home chiedeva
  la notifica senza aspettarla e cambiava subito pagina, così la richiesta si perdeva (ora `sfidaAmico` la aspetta,
  al massimo `HOME_NUOVA.amici.avvisoAttesa`); le sfide in arrivo si guardavano solo senza finestre aperte, e chi
  sfida sta di solito nell'elenco degli amici (ora si mostrano anche lì); due amici che si sfidavano a vicenda
  aspettavano ognuno nella sua stanza (ora chi sfida dopo entra in quella dell'altro). Prova: `amici.cjs`.
- **Acquisti con Google Play nell'app Android (PR 3c, Alex 18/12):** dentro l'app (TWA, versione 2 con Google Play
  Billing) la home prende i prezzi da Google (Digital Goods API) e compra con la Payment Request di Google Play; il
  purchaseToken va al server, che lo controlla con la Play Developer API (`google.js`, account di servizio con la
  chiave nel segreto `GOOGLE_PLAY_CHIAVE`) e solo allora apre la cassa; poi il telefono consuma l'acquisto, così la
  cassa si ricompra. Pagamenti rimasti a metà: consegnati al prossimo ingresso. Fuori dall'app Android niente tasto
  «Compra». Manca: la chiave JSON nei segreti di Supabase (Alex) e una prova vera da un tester di licenza.
- **Personaggi alla misura del genere (Alex, 18/12, con un video di una partita del genere):** misurati in caselle,
  i personaggi di taglia umana (arcieri) sono alti sullo schermo 1,65 caselle, i grandi corazzati 3,5; la barra della
  vita è larga circa una casella più il bollino. I nostri con la statura 3,2 erano alti 2 caselle: ora
  `VISTA.statura` è 2,6 (1,65 caselle, 34 punti su un iPhone da 390) e `sopraUnita` 3,2. Nel plastico della home i
  giocatori restano grandi come prima (`HOME_NUOVA.plastico.grandezza`). Solo grafica: la simulazione non cambia.
- **Mappa della partita con le misure della foto del genere (Alex, 18/12: «prendi le proporzioni in modo
  millimetrico», «lati decorati ma tutto molto pulito»):** misurata la sua foto (iPhone 1179 × 2556). La griglia era
  già la stessa (18 × 32 caselle, corsie a 3,5 caselle dal bordo, fiume a metà); cambiavano l'inquadratura e
  l'inclinazione. Ora il campo prende il 95% della larghezza e va dal 14% al 74,5% dell'altezza (`VISTA.inquadratura`,
  in `inquadra()` di `tre-torri/grafica/vista.js`), e la telecamera è a 51° invece di 56° (lì una casella in
  profondità è il 77,5% della larghezza, da noi era l'84%). Sugli schermi dove il campo così non ci sta (iPhone
  piccolo, tablet) resta l'inquadratura di prima. Personaggi sullo schermo da 36 a 42 punti. Decorazioni in ordine
  e non a caso (`VISTA.paesaggio.decori`): sei pezzi dipinti con Higgsfield e fatti 3D (`staccionata`, `siepe`,
  `pilastro`, `fioriera`, `alberello`, `sassi`, 3000 triangoli, 506 KB in tutto): la staccionata sul fondo avversario,
  fioriere e alberelli sul nostro; nella partita via casse e barili della piazza (restano nel plastico della home).
  Solo grafica: la simulazione non cambia.
- **Disegni nuovi delle carte azione (Alex, 18/12):** Rovesciata (pallone infuocato), Fallo tattico (guanto
  dell'arbitro col cartellino giallo e il fischietto) e Contropiede (pallone con le frecce verdi), fatti con Higgsfield
  e scelti da Alex tra due proposte per carta, senza persone né marchi. Sfondo tolto, quadrati da 512 px in
  `public/img/nuova/azione-<nome>.webp`, nella home (`figuraDi`) e in partita (`urlFigura`); via le tre icone SVG.
- **Supabase nell'organizzazione Pro (Alex, 17-18/12):** il progetto `nskgzpbcssnpfuxmbepa` (fantasyfootball, app e
  gioco) non è passato al Pro come piano: è stato spostato nell'organizzazione «Mistery Box San Marino», che è già Pro
  (+10 $ al mese per il compute del secondo progetto; i limiti del Pro sono divisi con l'altro progetto). Prima del
  trasferimento è stato tolto il collegamento GitHub di Supabase, che non serviva: le migrazioni si applicano a mano.
  Il 18/12 alle 8:13 è passato da Nano a Micro, con 2 minuti di stop. Stesso indirizzo e stesse chiavi. Il connettore
  Supabase di Claude ora è collegato a quell'organizzazione.
- **Google Play pronto per gli acquisti (Alex, 18/12):** account di servizio, permessi e tester di licenza fatti (in
  `docs/RICETTE.md`, «Negozio»); mancano il profilo pagamenti di Google Play e il contratto «Paid Apps» di Apple, che
  fa Alex, poi le tre casse negli store e le PR 3b e 3c.

## 17/12/2026
- **Amici nel gioco (Alex, 17/12: «un tasto amici, invitarlo proprio dal gioco», scelte: aggiunti per nome, nel gioco
  più la notifica):** «Sfida un amico» ora è l'elenco degli amici, con «Sfida», le richieste ricevute da accettare e
  la ricerca per nome dei giocatori della beta («Aggiungi»); il link resta per chi non è nella beta. La sfida crea la
  stanza come il link, la scrive nel database (migrazione 012: `tretorri_amici`, `tretorri_sfide`, valide 5 minuti) e
  la funzione `tretorri-avvisa` manda la notifica dell'app all'amico, che apre lo stesso link. Chi ha la home aperta la
  vede da sola ogni 8 s («Bruno ti sfida!», `guardaSfide`). Prove: `amici.cjs`, `avvisa.mjs`, `012-amici-prova.sql`.
- **Bernardi in diagonale (Alex, 17/12):** terzo foglio `bernardi_diag` (5 × 6, nel bucket
  `figurine/bernardi_diag_v1.webp`, mai nel repo) dai due disegni di Alex: cammina e tira di sbieco di fronte (due tiri
  a turno) e di schiena, fermo di schiena. Quando guarda di sbieco (`FIGURINE.obliquo`) usa quello, specchiato se va a
  destra (`FIGURINE.diagonali`, `verso` in `tre-torri/grafica/figurine.js`); `scripts/figurine.mjs` pulisce anche
  `<id>_diag`. Anche Pasolini sulla ruspa (`pasolini_diag`, 5 × 4: avanza e colpisce con la chiave, di fronte e di
  schiena; `figurine/pasolini_diag_v1.webp`). Solo grafica: partita e replay uguali.
- **Carte in campo più svelte (Alex, 17/12: «c'è un po' di attesa»):** una carta posata entra in gioco in mezzo
  secondo invece di uno (`ENTRATA` 20 → 10 passi); la caduta dall'alto dura quanto l'entrata. Simulazione sugli
  stessi semi (1000 partite, seme 1): medio contro medio 479-504 → 493-474, medio contro difficile 34,3 → 28,4%, chi
  è nuovo contro primo 92,4 → 92,8%, facile 64,7 → 62,6%, medio 40,9 → 41,2%, difficile 16,8 → 15,4%; carte tra
  44,5% (Pasolini, Fallo tattico) e 53,7% (Tito); nessuna anomalia. Cambia le regole: `DIRETTA.versione` 3, funzione
  `tretorri-partita` e server della diretta da ripubblicare insieme alla pagina; i replay salvati prima divergono.
- **Figurine davanti alle torri (Alex, 17/12, foto del toro di Nanni):** la figurina è un'immagine piatta rivolta alla
  telecamera, che sta in alto: la parte alta pendeva all'indietro e finiva dentro la torre, che la copriva (la testa
  del cavaliere spariva). Ora la profondità di ogni punto è quella del punto alla stessa altezza sopra i piedi, come
  una figura dritta (`colonna` in `tre-torri/grafica/figurine.js`): davanti alla torre si vede tutta, dietro resta
  coperta. Solo grafica: partita e replay uguali.
- **Caricamento mezzo secondo più lungo (Alex, 17/12: «dura troppo poco»):** a 100% la schermata resta ferma
  `HOME_NUOVA.caricamento.sosta` (500 millesimi) prima di sfumare.
- **Il gioco si chiama Titan Deck (Alex, 17/12):** logo fatto con Higgsfield (scritta oro e viola su una carta d'oro col
  pallone e le tre torri, scelto da Alex tra tre proposte) nella schermata di caricamento (`public/img/nuova/logo-titan-deck@1x/2x/3x.webp`);
  titoli delle pagine e testi visibili cambiati. Cartelle e nomi interni restano `tre-torri`. Icona dell'app: da fare.
- **Barra in basso (17/12):** sull'iPhone le schede arrivano fino al bordo dello schermo, niente striscia vuota sotto.
- **Link della sfida nell'app per iPhone (Alex, 17/12):** il link della sfida di un amico apriva l'app ma non la
  sfida: l'app segue i link che riceve («appUrlOpen» di Capacitor) solo nelle sue pagine, e chi era nel gioco restava
  dov'era. Ora li seguono anche le pagine del gioco (`P.ascoltaLinkApp` in `src/ponte-tre-torri.js`); durante una
  partita il link aspetta e lo segue la home appena ci si torna. Prova `scripts/prove/link-app.cjs`.
- **Inviti alla beta col link (Alex, 17/12):** in Premi, solo per il proprietario, «Invita un amico»: una nota (per chi
  è) e il link `fantatitano.site/gioco/?invito=<codice>` da mandare o copiare, più gli ultimi inviti con com'è andata.
  Ogni invito vale una volta sola e 30 giorni. Chi apre il link senza accesso vede «Hai un invito: accedi a
  Fantatitano e riapri il link» (il codice aspetta nel telefono); con l'accesso entra nella beta e vede «Benvenuto
  nella beta!». Migrazione 011 (`tretorri_inviti`, solo funzioni: crea e elenco per il proprietario, usa per chi ha
  fatto l'accesso; un profilo cancellato lascia l'invito usato e senza nome). Prove: `inviti.cjs` e
  `supabase/prove/011-inviti-prova.sql`.
- **Negozio, PR 3a (Alex, 17/12):** in Premi le tre casse (piccola 3 buste d'argento, media 2 d'oro e 2 d'argento,
  grande 5 d'oro con un'epica sicura), immagini nuove fatte con Higgsfield (la grande rossa col castello, scelta di
  Alex). Le probabilità si vedono sempre prima di comprare: solo le rarità che possono uscire (Tito non c'è finché è
  chiuso, con la frase «entra nelle casse dopo le 800 coppe»), che fanno 100. Dentro ci sono solo le carte vendibili:
  Tito, Rovesciata, Contropiede, Fallo tattico, più i giocatori con l'ultima adesione col consenso commerciale (oggi
  nessuno). «Compra» c'è solo dove l'app mette il ponte con lo store (`window.__negozio`, PR 3b iOS e 3c Android);
  nel browser «Le casse si comprano nell'app Fantatitano». Il server (`negozio`, `compra`) apre la cassa solo dopo
  il controllo con lo store e una volta sola per transazione; il tetto di 10 casse al giorno spegne il tasto prima
  del pagamento, un pagamento fatto si consegna sempre; gli acquisti in sospeso si mandano a ogni ingresso.
  Migrazione 010: `tretorri_acquisti` (un profilo cancellato lascia i suoi acquisti senza nome), carte vendibili,
  scrittura insieme di progresso e acquisto. Rimborsi: solo registrati, al lancio. Belgio e Paesi Bassi: Alex li
  toglie dagli store. **Prima di attivare 3b/3c: la riga sugli acquisti nella privacy dell'app.**
- **Livelli delle carte in partita (PR 2b, Alex 17/12):** vita e danno crescono del 6% a ogni livello sopra il primo
  (anche il danno di Rovesciata e Fallo tattico); le torri no. Il server salva i livelli del mazzo aprendo la partita
  e li dà alla home, che li passa alla partita; il bot ha un livello per tutto il mazzo, dal seme, tra quelli del suo
  bot (`LIVELLI_CARTE.bot`: primo 1, facile 1-2 al Campetto, medio 3-5, difficile 5-7; Alex 17/12 ha ammorbidito il
  Campetto da 1-3 a 1-2), così il server lo ritrova rigiocando. In
  diretta la stanza chiede i livelli di ognuno al server delle coppe con la sua chiave (migrazione 009) e parte quando
  arrivano (al massimo 5 s, poi primo livello); le sfide con un amico tutte al livello 1. Il «via» della diretta porta
  i livelli: versione dei messaggi 2. Le partite aperte prima del cambio si rigiocano al primo livello. In partita le
  carte in mano mostrano «Liv. N»; la scheda della carta nella home mostra vita e danno del suo livello. Tutto al
  primo livello la partita è identica a prima (simulatore uguale sugli stessi semi, replay uguali).
  Misure (simulatore, giocatore di prova contro il bot coi suoi livelli): chi è nuovo, al livello 1, vince col
  facile il 57% (prima dei livelli 60%; col facile a 1-3 era il 47%), col medio il 5% (prima 40%), col difficile lo
  0%; col facile al livello 2 il 72%, al 3 l'87%; col medio al livello 3 il 34%, al 5 il 60%; col difficile al
  livello 3 il 3%, al 5 il 12%. Tra bot uguali un livello in più vince il 65%, due l'84%, tre il 94%.
  Al merge: migrazione 009, funzione ripubblicata, server della diretta ripubblicato.
- **Progressi sul server (PR 2a, Alex 17/12):** monete, diamanti, buste, cammino, collezione e mazzi li tiene il
  server (`tretorri_coppe.dati`, `supabase/008-tretorri-progressi-server.sql`); la home ne tiene una copia e la
  sostituisce con quella del server entrando, dopo ogni partita e dopo ogni azione (`adotta` in `avvio.js`). Avviare,
  aprire subito e aprire una busta, prendere un premio del cammino, salire di livello e salvare i mazzi passano dalla
  funzione `tretorri-partita` con le stesse regole della home (`src/casa/nuova/stato.js`, il caso lo tira il server).
  Senza rete queste azioni non si fanno («Non è andata»); la partita si gioca lo stesso. Le buste danno anche carte
  (5 / 15 / 40 per blu, argento, oro; rarità 70 / 22 / 7 / 1%; mai le carte ancora chiuse). Ogni carta ha un livello
  (1-9 per il lancio, `LIVELLI_CARTE` in `tre-torri/sim/config.js`): si sale con copie e monete (`HOME_NUOVA.livelli`),
  dalla scheda della carta; sulla carta c'è «Liv. N». In partita i livelli non contano ancora (PR 2b): il server li
  salva già con la partita. Busta con tanti premi: figure piccole e fitte (`PREMIO.misure.molti`). Corretto anche
  un errore vecchio: dal 15/12 mancava `--vh` e i premi avevano misure a caso. Prove: `scripts/prove/progressi.cjs`
  (nella CI), coppe-server, `supabase/prove/008-progressi-prova.sql`. Al merge: applicare la 008 al database e
  ripubblicare la funzione sul commit nuovo.
- **Prandelli, carta epica (Alex, 17/12):** «il Pistolero», regista col tratto nuovo `raffica` (solo numeri: colpi
  ogni 75%, vita 140%, gittata −2000, quindi colpo ogni 18 passi, vita 840, gittata 3000; costo 4, terra e aria).
  Simulatore (1000 partite, semi 1 e 7): Prandelli 50,4% e 50,1%, nessuna anomalia; principiante e livelli del bot
  uguali a prima; replay 30 su 30. Si apre al premio delle 700 coppe del cammino: chi l'aveva già preso lo trova
  aperto, gli altri chiuso (`chiuseNote` nel salvataggio). Fogli ripuliti da `scripts/figurine.mjs` con due regole
  nuove: `FIGURINE.ordine` (righe disegnate in un altro ordine) e `sbavature` (pezzetti del fotogramma vicino);
  tavole nel bucket. Al merge: ripubblicare la funzione delle coppe sul commit nuovo e il server della diretta.
- **Classifica generale (Alex, 17/12):** le coppe che contano le scrive il server. GIOCA chiede la partita alla
  funzione `tretorri-partita` (Supabase), che dà seme e bot; a fine partita la home manda le giocate del giocatore e il
  server rigioca la partita col bot che gioca da sé (`tre-torri/sim/verifica.js`): stesso stato del telefono, i
  trucchi contano persa. Una partita lasciata aperta conta persa alla successiva. In diretta la home apre la partita
  e passa il numero alla stanza, che a fine partita manda il risultato con la sua chiave (impronta nel database). Le
  amichevoli non contano. Senza rete si gioca ma non conta; una chiusura senza rete resta in coda. La home si mette in
  pari con le coppe ufficiali entrando e dopo ogni partita. Il tasto Classifica si apre su «Generale» (i primi 100, la
  propria riga sotto i puntini se più giù, nome del profilo Fantatitano) con accanto «La mia lega». Tabelle in
  `supabase/007-tretorri-coppe.sql`; nell'app la cancellazione dell'account e la privacy (PR app #431, da rileggere).
  Prove: verifica, coppe-server, classifica-generale e 007 su Postgres locale.

## 16/12/2026
- **Suoni base e Impostazioni (fase 5, schema confermato da Alex il 16/12):** dieci effetti in `public/suoni`, niente
  musica: schieramento, colpo da vicino, da lontano, sulla torre, torre che crolla, cura, busta, vittoria, sconfitta e
  il «tic» dei pulsanti. Le melodie le compone `scripts/suoni.mjs`; gli urti sono generati con Higgsfield e ripuliti
  dallo stesso script. `src/suoni.js` li suona per home e partita: si sblocca al primo tocco, su iPhone segue il tasto
  silenzioso (`audioSession` «ambient»), tace subito quando la pagina non si vede, lo stesso effetto non riparte prima
  di `SUONI.attesa` (100 ms) e insieme ne suonano al massimo `SUONI.insieme`; le giocate dell'avversario suonano più
  piano. La partita non ne sa niente: suona la pagina da quello che mostra. In alto nella home l'ingranaggio apre
  Impostazioni: «Effetti sonori» acceso o spento (una scelta per telefono), Privacy e Termini letti e mostrati dentro
  il pannello come solo testo (le pagine di Fantatitano non si lasciano incorniciare; se non si leggono resta il
  collegamento) e la versione. Prova `scripts/prove/suoni.cjs`, nella CI.
- **Beta online (16/12):** PR #301 qui, #426 e #427 nell'app; la funzione di cancellazione dell'account (migrazione
  109 dell'app) è applicata sul database e toglie anche progressi, posto nella beta, momenti e segnalazioni del gioco.
  `tretorri_beta` è vuota: i tester li manda Alex.
- **Gioco riservato dentro Fantatitano (Alex, 16/12):** sotto `fantatitano.site/gioco/` (`HOME_NUOVA.riservato`) la
  home mette un velo «Accesso riservato» che si toglie solo se chi ha fatto l'accesso all'app è il proprietario
  (`public.is_owner()` del database dell'app, già esistente); la partita sotto `/gioco/` si apre solo dopo quel
  controllo (`P.CHIAVE_RISERVATO`), se no torna alla home. Controllo della pagina: i dati li protegge il database, i
  file sono pubblici. Il sito di prova su Vercel resta aperto. Nell'app: tasto «THE GAME» tra Calcio e Futsal, solo
  per il proprietario, e `/gioco/` (la vecchia PR #114). Prova `scripts/prove/riservato.cjs`, nella CI.
- **Fantasy nella home (passo 4.2, schema confermato da Alex):** `supabase/004-tretorri-fantasy.sql` (applicata sul
  progetto dell'app) aggiunge `tretorri_mio_fantasy()`, di sola lettura, senza parametri: l'utente viene dal token
  (`current_user_id()`, il «sub» del JWT, come in tutta l'app). Per ogni lega di chi gioca: nome, se è partita, la
  prossima scadenza (`matchday_locks`) e se la formazione è consegnata (`lineups`; le bozze no). Il gioco non scrive
  mai nel fantasy. In Gioca, solo con un accesso valido, la striscia accanto al cammino delle coppe (dove c'era il tasto
  del bot): «Formazione da fare / scade tra 5 h» in rosso se manca e scade entro 72 ore (la lega con la scadenza più
  vicina), se no «Lega X / Formazione OK»; il tocco apre `HOME_NUOVA.fantasy.formazione` o `.lega` in una scheda
  nuova. Prove: `npm run prova` (`statoFantasy`), `scripts/prove/home-nuova.cjs` (striscia nascosta senza accesso, i
  due stati, il nome della lega solo come testo) e `supabase/prove/004-fantasy-prova.sql` (Postgres locale: ognuno vede
  solo le sue leghe, nessuna scrittura). Sul sito di prova su Vercel l'accesso dell'app non c'è (altro indirizzo).
- **Sfida un amico (passo 4.1):** il tasto Amico in Gioca crea una stanza e manda il link (foglio di condivisione del
  telefono, WhatsApp; dove non c'è il link si copia), poi si entra ad aspettare l'amico. Chi apre
  `…/nuova/?sfida=<codice>&da=<nome>` vede «<nome> ti sfida!» e gioca in diretta. È un'amichevole: coppe, monete,
  buste e statistiche non cambiano; a fine partita «Rivincita» porta tutti e due nella stanza dopo (`P.rivincita`). Se
  l'amico non arriva, dopo `DIRETTA.attesa` la partita lo dice e si torna alla home (mai il bot). La fine partita delle
  partite in diretta mostra il nome vero e si può rivedere. Prova `scripts/prove/sfida-amico.cjs`, nella CI.
- **Sfida: conferme e correzioni (Alex, 16/12):** confermate diretta, amichevole e nome nel link. La stanza aspetta 5
  minuti (`DIRETTA.attesa`, prima 2). Chi apre un link scaduto o annullato vede subito «Sfida scaduta» col tasto Home:
  entra come ospite (`ospite` in `entra`, `server/src/stanza.js`) e la stanza vuota o chiusa lo rifiuta; Annulla manda
  `annulla` e chiude la stanza. Il nome nel link si mostra come testo puro, al massimo `DIRETTA.nome` lettere.

## 15/12/2026
- **Ricerca dell'avversario (Alex, 15/12):** GIOCA cerca un avversario nella sala del server (`/cerca`): due persone
  che cercano insieme giocano in diretta tra loro, chi resta solo dopo 4 s gioca col bot di sempre. Il bot non si
  dichiara: nome inventato, livello e coppe vicini ai propri; tolte le scritte «bot» dalla home (ricerca, tasto
  dell'avversario in Gioca, cammino delle coppe, fine partita, testi di Amico e Classifica). Le prime partite di chi
  comincia restano col bot gentile e il tutorial. Alex, 16/12: i bot restano nascosti del tutto, niente riga nelle regole. Dettagli in `docs/nuovo-gioco/server.md`. Prove
  `scripts/prove/ricerca-diretta.cjs` e `npm run diretta`, nella CI. La partita non cambia: `npm run replay` uguale.
- **Partita in diretta nella pagina (fase 4, primo pezzo):** con `diretta: { stanza }` nella richiesta della home la
  partita gioca contro una persona sul server delle partite invece che contro il bot: giocate mandate al server,
  pausa ed «esci» come resa, rientro con la chiave se cade la rete, impronta controllata a fine partita. Chi gioca dal
  lato 1 vede il campo girato (`tre-torri/app/girato.js`), anche nel replay. La home non la usa ancora: arriva con la
  ricerca dell'avversario (sala sul server, prossima PR). Prova `scripts/prove/diretta-pagine.cjs` nella CI. La
  simulazione non cambia: `npm run replay` uguale.
- **Figurine:** tutte e nove le carte coi giocatori veri hanno la figurina (Tordella l'ultima, `tordella_v2` nel
  bucket: la prima tavola era sbagliata ed è stata cancellata con l'ok di Alex).
- **Bot:** i livelli erano al contrario (il facile batteva il difficile 2 volte su 3). Ora facile contro medio vince il
  32%, medio contro difficile il 43% (`npm run sim -- --livello facile --contro medio`). Valori e misure in `BOT`.
- **Home:** sul plastico le figurine respirano, fanno due passi e il loro colpo, a GIOCA saltellano
  (`HOME_NUOVA.plastico.vita`).
- **Pulizia:** tolto il vecchio calcio 3D, la home vecchia, il prototipo 2D, gli strumenti del calciatore e le loro
  prove (elenco e dove ritrovarli: `docs/archivio-partita-3d.md`). «/» porta alla home `nuova/`; il nuovo `sw.js`
  toglie la memoria del gioco vecchio dai telefoni. La CI ora prova solo Tre Torri e la home.
- **Movimento delle figurine (solo grafica, `FIGURINE` in `tre-torri/sim/config.js`):** ovale d'ombra sotto chi sta
  a terra; moto, toro e ruspa più grandi del 15%; chi cammina sale e scende e ondeggia, chi è su un mezzo sobbalza;
  sbuffi d'erba o di polvere dietro piedi e ruote; schiaccia e allunga quando tocca terra, quando colpisce e a GIOCA;
  camminata da 7 a 11 fotogrammi al secondo secondo la velocità, colpo a 13 con un fermo di 60 ms sul tocco.
  Nella home le colonne di tondi stanno a 6 punti dal bordo e il plastico è un filo più stretto.
- **Prima partita (passo 3.1):** chi comincia incontra il bot `primo` finché non vince la prima volta (al massimo 3
  partite, `HOME_NUOVA.primo`); nella home si legge «Bot per iniziare». Il bot risponde solo a metà degli attacchi
  (`difende`, solo suo: gli altri livelli giocano le stesse partite di prima, controllato sugli stessi semi). Nuovo
  `npm run sim -- --principiante --contro <livello>`: in basso gioca il giocatore di prova (chi è nuovo, mazzo
  iniziale); la simulazione stampa anche corone medie e quando cade la prima torre. Chi è nuovo vince: primo 91%,
  facile 60%, medio 33%, difficile 26%. Da guardare nel 3.4: col medio la prima torre di chi è nuovo cade a 27 s.
- **Correzioni dalla prova su telefono (Alex, 15/12):**
  - *Tordella* non mostra più il vecchio modello 3D (maglia verde, maniche rosse): compariva quando la tavola non era
    ancora arrivata al momento in cui nasceva la figura. Ora chi ha la figurina usa sempre quella (si mostra appena
    arriva) e i segnaposti (capsula col nome, draghetto) non ci sono più. Da struttura si posa subito su un piccolo
    piedistallo (niente caduta dal cielo, che sembrava un secondo di camminata), sta di fronte e respira, tira con
    la riga del lancio. Trascinando la sua carta si vede il cerchio tratteggiato della gittata vera.
  - *Barre della vita* delle figurine sopra la testa (prima tagliavano il busto); quelle delle torri si disegnano
    dopo quelle delle unità; la corona del livello delle laterali sta più a sinistra.
  - *Torri colpite*: lampo bianco e tremito di un attimo, crepe sulla facciata sotto metà vita.
  - *Colpi da vicino*: se tra i due corpi c'è spazio (`VISTA.passaggio`) si vede il pallone partire e arrivare. La
    gittata era già misurata dai bordi dei corpi, nella partita non cambia.
  - *Ponti (regola della partita)*: chi passa il ponte punta al centro (`CAMPO.varcoTieni`), non torna indietro verso
    la riva, ricorda da che parte gira attorno a un ostacolo e, se il ponte è chiuso da chi combatte, spinge invece di
    tremare sulla riva. Unità bloccate vicino al fossato in 300 partite: da 588 a 170 (passi da fermi da 32301 a 2914).
    `npm run sim`: carte tutte tra 45% e 55%, livelli come prima (facile contro medio 29%, medio contro difficile 44%,
    chi è nuovo contro primo 92%). I replay salvati prima del cambio non finiscono più uguali.
- **Tutorial della prima partita (passo 3.2):** alla primissima partita contro il bot «per iniziare» Tito spiega in
  cinque fumetti: il Fiato (si tocca per andare avanti), scegli una carta, mettila nella tua metà (un cerchio davanti
  alla Cesta), poi Difendi sulla torre minacciata quando entra il primo avversario e Attacca sulla Guaita. I primi tre
  tengono ferma la partita (tempo e bot aspettano); gli altri due spariscono da soli (`VISTA.tutorial`). La home lo
  chiede con `tutorial: true` nella richiesta (`conTutorial` in `src/casa/nuova/stato.js`); dalla seconda partita
  non c'è più. Si prova a mano con `/tre-torri/?prova&tutorial`, in automatico con
  `scripts/prove/tutorial-tre-torri.cjs` (anche nella CI). La partita non cambia: `npm run replay` uguale.
- **Livelli del bot (passo 3.3):** il medio aspetta 5 di fiato prima di attaccare (prima 4), il difficile 8 (prima
  attaccava appena poteva) e rinforza subito chi ha passato il fiume con almeno metà vita (`sostiene`, in `bot.js`):
  le sue spinte arrivano in due o tre. Mai più danno. Chi è nuovo vince: facile 60%, medio 41%, difficile 13% (prima
  60, 31, 28) e la sua prima torre cade a 70, 44 e 39 s (prima 70, 28, 29). Tra bot: facile contro medio 38%, medio
  contro difficile 26% (prima 43%). Il bot `primo` e il facile giocano le stesse partite di prima. Medio contro medio:
  carte tra 45,0% (Fallo tattico, sul bordo) e 52,9%.
- **Ritmo della partita (passo 3.4):** il bot facile, medio e difficile nei primi 20 s non attacca, difende soltanto
  (`apre` in `BOT`); il medio sbaglia un po' di più la posa (errore 1100) e aspetta 6 di fiato. Chi è nuovo perde una
  torre entro 30 s nel 2% delle partite (prima medio 36%, difficile 21%, facile 7%) e vince 59%, 40%, 16%. Tra bot:
  facile contro medio 37%, medio contro difficile 36%. Il `primo` non cambia. `npm run sim` stampa anche torri cadute
  entro 30 e 60 s, rimonte e durate. Le regole non cambiano: `npm run replay` uguale, nessun replay da rifare.
- **Scheda della carta (passo 3.5):** nel Mazzo, toccando una carta: ruolo, classe e rarità (pillola grigia, azzurra,
  viola o oro), sei numeri (Fiato, Vita, Danno, Velocità, Gittata, Bersagli; per le azioni i loro), il tratto e cosa
  fa. Rarità in `CARTE.<carta>.rarita`, solo per la collezione, decisa da Alex il 15/12 (comuni Nanni, Ulizio,
  Bernardi; rare Pasolini, Babboni, Tordella; epiche Fusco, Azzurro; leggendaria Tito). Gittata «Da
  vicino» fino a `HOME_NUOVA.carta.vicino`. Provata dalle due prove della home; la partita non cambia.
- **Sostituzione guidata (passo 3.6):** nel Mazzo, toccando una carta fuori escono «Usa» e «Info». Con «Usa» le carte
  del mazzo tremano, in cima la carta che entra chiede chi esce e una del mazzo è «Consigliata» (`N.daTogliere`: stesso
  ruolo, poi fiato più vicino). Dopo il cambio la nuova entra con un salto e una riga dice chi è uscito e come cambia il
  fiato medio, per `HOME_NUOVA.mazzo.avviso` millesimi. «Usa nel mazzo» della scheda porta alla stessa guida.
- **Bot senza Pesciarelli (15/12):** in campo il bot mostrava ancora la caricatura vecchia di Pesciarelli (modello 3D,
  non ha il foglio di figurine). Tolto dai mazzi del bot (`BOT.mazzi`), al suo posto Azzurro, Bernardi o Tordella.
  Misure su 1000 partite, giocatore di prova: contro il primo vince 91,5 → 92,7%, facile 59,1 → 62,3%, medio
  39,6 → 40,2%, difficile 15,5 → 15,3%; nessuna anomalia, replay uguali. La carta resta (`soloBot`) per quando arriva il foglio.
- **Secondo foglio di Bernardi (15/12):** `bernardi_extra` (6 × 5, nel bucket `figurine/bernardi_extra_v1.webp`, mai nel
  repo): tiro verso l'alto di schiena, fermo di fronte e di schiena, esultanza, colpito a terra. `FIGURINE.extra` dice
  chi ce l'ha, `gestiExtra` le righe; in partita lo usa `grafica/figurine.js` (tiro verso l'alto, attesa da fermo,
  festa, KO quando esce dal campo), nella home lo stesso codice da fermo e a GIOCA. Solo grafica: replay uguali.
  `scripts/figurine.mjs` pulisce anche `<id>_extra.jpg`.
- **Beta, prima parte (16/12, fase 5, schema deciso con Alex):** `supabase/006-tretorri-beta.sql`, applicata.
  `tretorri_beta` (i tester, li mette Alex), `tretorri_interruttore` (chiude la beta ai tester all'istante),
  `tretorri_ammesso()` (proprietario o tester con la beta aperta: lo usa il cancello sotto `/gioco/`), le misure
  (`tretorri_eventi` e `tretorri_segna()`, solo dai tester, eventi di una lista fissa, niente dati personali, 90
  giorni, con la piattaforma `app_ios`/`web_ios`/`android`, errori e disconnessioni), il tasto «Segnala» in alto per
  tester e proprietario (`tretorri_segnala()`, con telefono, schermo, versione e sezione) e il riassunto in Premi
  solo per il proprietario (`tretorri_misure()`). I momenti si mettono in coda sul telefono (`P.evento`, anche dalla
  partita) e la home li manda. Prova: `scripts/prove/beta.cjs`, in CI. Restano: il pulsante THE GAME dell'app con
  `tretorri_ammesso()` (PR a parte nell'app), la riga della privacy nell'app, suoni e impostazioni.
- **Avvisi dentro il gioco (16/12, passo 4.5 parte A):** `disegnaSegni`, `controllaRientro` e l'avviso breve
  `#avvisoN` in `avvio.js`, `bustePronte` e `prontePoi` in `stato.js`, l'ora in cui si guardava la home in
  `localStorage` (`tretorri.visto`). Prova: `scripts/prove/avvisi.cjs`, in CI. Il 4.4 è saltato.
- **Giro estetico (16/12, chiesto da Alex):** Modalità con «Sfida un amico» aperta (era ancora «In arrivo»), pausa
  della partita viola come i pannelli. Immagini nuove fatte con Higgsfield (`public/img/illustrazioni/`, @1x @2x @3x
  in WebP): le tre arene (`arena-campetto`, `arena-borgo`, `arena-titano`, `HOME_NUOVA.arene[].banner`) per Premi,
  cammino e modalità, che in Premi diventano card grandi; `modo-amico` e `modo-giorno` per le modalità (la prima anche
  in testa a Sfida un amico); `icona-accesso`, `icona-rete`, `icona-lega` per i pannelli vuoti della classifica. Lo
  sfondo dietro il plastico della home (`figura`) non cambia.
- **Classifica della lega (16/12, passo 4.3):** `supabase/005-tretorri-classifica.sql` (prova in
  `supabase/prove/005-classifica-prova.sql`), applicata sul database; `account.js` → `classifica()`,
  `stato.js` → `classificaLega()` (ordine, posti a pari merito, taglio ai primi `HOME_NUOVA.classifica.righe`, la mia
  riga con le coppe del telefono, colori e stemmi strani buttati), la finestra in `avvio.js` (nomi solo come testo).
  Prova nel browser: `scripts/prove/classifica.cjs`, in CI. Oggi su Tre Torri gioca solo Alex: nella sua lega vede
  «Per ora la classifica sei tu». Le coppe non sono controllate dal server (nel piano, prima della globale).
- **Le torri come ostacolo vero (16/12):** chi sta a terra entrava nel basamento di pietra (il corpo della torre era
  un cerchio di 1,1 caselle, la Guaita 1,5, ma la pietra è un quadrato di 3 × 3 e 4 × 4): nel 12,6% dei passi in
  cui una carta da vicino attaccava una torre stava sulla pietra, fino a 68 cm dentro (schiacciata da chi spinge
  dietro o arrivata di traverso). Ora l'ostacolo è il quadrato (`TORRI.base`, la grafica disegna il basamento da
  lì) con 30 cm di stacco (`CAMPO.staccoTorri`) e 30 in più dal lato del centro (`CAMPO.fronteTorri`), applicato in
  `separa` dopo la spinta tra unità; chi è appoggiato al basamento colpisce anche negli angoli (`controBase`).
  Misura su 60 partite: sulla pietra 0%, passi vicino alla torre senza colpire 1227 → 352. Simulazione sugli stessi
  semi (1000 partite): medio contro medio 497-482 → 491-488, medio contro difficile 36,1 → 35,6%, chi è nuovo
  contro primo 92,7 → 92,4%, facile 62,3 → 64,7%, medio 40,2 → 40,9%, difficile 15,3 → 16,8%; Nanni 51,6 → 51,9%,
  Babboni 48,0 → 47,9%, Pasolini 46,9 → 47,2%, Ulizio 47,9 → 46,5%; nessuna anomalia. Cambia le regole: i replay
  salvati prima divergono e il server della diretta va pubblicato insieme alla pagina.
- **Passi 2.6 e 2.8 chiusi (16/12)** coi video di Alex sul telefono: carte riconoscibili in mischia, mio e suo si
  distinguono, 60 fps quasi sempre.
- **Secondo foglio di Tordella (16/12):** `tordella_extra` (5 × 3, nel bucket `figurine/tordella_extra_v1.webp`, mai
  nel repo): fermo di schiena, lancio verso l'alto di schiena, KO. Il secondo foglio di una carta ha ora la sua
  griglia (`FIGURINE.extra.<carta>`: colonne, righe, gesti). Tordella messo da chi guarda gli dà le spalle; quello
  del bot resta di fronte. Il KO si gioca una volta e poi la figurina svanisce, non si rimpicciolisce (vale anche
  per Bernardi). Solo grafica.
- **Rocce ai lati del fossato tolte dalla partita (16/12):** il modello della cresta, allungato, sul bordo dello
  schermo del telefono si vedeva come una macchia sfocata viola e gialla. Nella partita resta il torrione di pietra
  (`VISTA.fossato.rocce.partita: false`) e la cresta non si scarica più; il plastico della home non cambia.
- **Premi del cammino e carte da aprire (15/12, decisi con Alex):** `HOME_NUOVA.cammino.premi` in `src/config.js`, un
  premio ogni 50 coppe nella prima arena e ogni 100 dopo (monete, diamanti, buste che si aprono subito, carte). Si
  prendono dal cammino con «Prendi» quando le coppe più alte mai fatte (`S.record`) ci arrivano; la coppa accanto a
  GIOCA conta quelli pronti. Chi comincia ha chiuse Fusco (premio delle 400 coppe, con la busta d'oro) e Tito (800):
  nel Mazzo sono grigie col lucchetto e la scheda dice a quante coppe si aprono. I personaggi nuovi entreranno così.
  Chi giocava prima tiene tutte le carte (`leggi`, `chiuse` assente). Solo home: la partita non cambia.
- **Contatore dei fotogrammi (15/12, passo 2.8):** `?fps` in un indirizzo del gioco (`P.contaFps` in
  `src/ponte-tre-torri.js`, ricordato in `tretorri.fps`) mostra in partita, in alto sotto il nome dell'avversario,
  «fotogrammi al secondo · min della partita · fotogramma più lento in ms», ogni `VISTA.fps.ogni` secondi. `?fps=0`
  lo spegne. Solo grafica: replay uguali.
- **Sfida in diretta, parte del server (15/12, Alex: «Sfida in diretta»):** la stanza fa girare la partita
  (`server/src/stanza.js`, valori in `DIRETTA` di `tre-torri/sim/config.js`), i telefoni la rifanno con
  `tre-torri/sim/segui.js`. Prove: `npm run diretta` (nella CI) e una partita intera in tempo reale con
  `scripts/prove/diretta-rete.mjs` su `wrangler dev`, uguale su server e telefoni. **Non ancora caricata su
  Cloudflare**: in questo ambiente manca il token (è salvato nell'altro). Manca anche la pagina: partita in
  diretta nel gioco e sfida dalla home col link. Dettagli in `docs/nuovo-gioco/server.md`.
- **Le note qui sotto** parlano a volte di file che non ci sono più (`src/game.js`, la home vecchia): valgono come storia.

## Gioco nuovo (dal 12/12/2026)
- **Piano fino al rilascio (fine gennaio 2027): `docs/PIANO-LAVORI.md`**, roadmap di Alex del 12/12 in 5 fasi con date,
  criteri di accettazione, tagli possibili e decisioni che servono da lui.
- **Fase 1, passo 1.1 fatto (12/12):** la partita legge la richiesta della home (mazzo, livello, seed, nome), non mostra
  più il suo menu, a fine partita lascia l'esito e torna a `/nuova/` (risultato e ricompense della home). Corretto il
  blocco della scena su un colpo a distanza di chi esce nello stesso passo. Prova: `scripts/prove/giro-tre-torri.cjs`.
- **Passo 1.2 fatto (12/12):** in partita le carte in mano sono disegnate come quelle della home (`carta` in
  `tre-torri/app/hud.js`: personaggio a tutta carta, disegno delle azioni, nome che si rimpicciolisce per stare intero,
  il fiato che serve resta in chiaro anche sulla carta velata); nella home i nomi lunghi hanno il corpo più piccolo
  (`.nome.l10`, `.l11`). 
- **Passi 1.3 e 1.5 fatti (12/12):** la fine partita è una sola, nella home, coi tasti Rigioca (riparte la ricerca) e
  Home. `/tre-torri/` aperta da sola porta a `/nuova/` prima di caricare il 3D; il menu del prototipo (livello, mazzo,
  Rivedi) c'è solo con `/tre-torri/?prova` (`INGRESSO` e `PROVA` in `src/ponte-tre-torri.js`). 
- **Passo 1.4 fatto (12/12):** l'ultima partita si rivede dal tasto Rivedi della fine partita e dalla pagina Premi
  della home (`/tre-torri/?rivedi`): barra con Pausa/Riprendi, velocità 1x, 2x, 4x (`VISTA.replayVelocita`) ed Esci;
  alla fine Rivedi o Home. La resa è salvata nel replay col suo passo (`resa`), così il replay finisce come la partita.
  Rivedere non tocca statistiche né premi. Della Fase 1 resta solo 1.6 (salvataggio per utente: aspetta Alex).
  Prossimo: Fase 2 (misura e leggibilità delle unità, barre vita, movenze), partendo da 2.1.
- **Fase 2 cominciata (12/12):** 2.1 misura delle unità: **Alex ha scelto la C** (`VISTA.statura` 3,2 e `sopraUnita`
  3,8; nel plastico della home i giocatori hanno la stessa misura). 2.2 barre della vita che non si coprono e anello pieno.
  Su richiesta di Alex (con una foto di esempio del genere): **centro del campo** = fossato con due ponti, strutture
  solo ai lati (`fossato` in `tre-torri/grafica/arena.js`; le regole non cambiano, la fascia e i varchi sono gli
  stessi); **chi vola** ha la posa di volo (`posaVolo`). Solo grafica: `npm run replay` e `npm run sim` uguali a prima.
  Come rifare le foto: `docs/RICETTE.md`, «foto di una mischia».
- **Volo rifatto sul video di Alex (12/12):** Alex ha mandato il video di una partita intera del genere; misure e
  confronto in `docs/PIANO-LAVORI.md`, «Fonti guardate». Chi vola ora sta più in alto (`posaVolo.disteso.quota` 3,2), ha a
  terra una macchia d'ombra dritta sotto (`ombraVolo`) e non fa ombra vera, tiene braccia avanti e gambe tese
  (`distendi` in `tre-torri/grafica/personaggi.js` gira le ossa dopo la clip: vale per ogni scheletro), barra della
  vita più su. Chi prende un colpo si accende (`VISTA.lampo`, `colpito`): attenzione, Tito è dipinto solo con la
  luce propria, gli altri no, e il lampo tratta i due casi a parte. Solo grafica, la simulazione non cambia.
  Alex, 12/12: per altri modelli 3D ci si può aiutare con Higgsfield (solo mascotte e oggetti, mai i giocatori veri).
- **Tito in partita (12/12), Alex: «mi sembra troppo grande», con la foto di una creatura volante del genere** (tozza,
  dritta in aria, ali piccole, ombra subito sotto). Le pose di volo sono due e stanno in `VISTA.posaVolo`: `disteso`
  (Azzurro col deltaplano) e `sospeso` (la mascotte); quale tocca a chi lo dice `diClasse`, e `posaDi` in
  `tre-torri/grafica/personaggi.js` la restituisce. Tito ora è grande come un giocatore (`VISTA.mascotte` 1,05, prima
  1,3), sta dritto a quota 1,8 con le gambe raccolte e batte le ali (`batte`: le ali sono pesate sulle spalle, si
  girano quelle). La quota non è più `VISTA.volo`: è `quota` di ogni posa. Solo grafica.
- **Campo ridipinto (12/12), Alex: «sistemare il campo per renderlo più bello», prendendo spunto dal video per
  delinearlo, anche con generatori di immagini.** Quattro immagini dipinte generate con Higgsfield (prato, lastre,
  acqua, muro: `public/tre-torri/arena/*.webp`, 512 punti, ripetibili) riempiono la tela del terreno (`prato` in
  `tre-torri/grafica/arena.js`) e i pezzi 3D (`dipinto`); se un'immagine manca resta il colore pieno. L'acqua è un
  piano a parte che scorre (`montaArena` restituisce `anima`, la vista la chiama a ogni fotogramma). Attorno al campo
  una cornice di pietra con la fascia del colore di chi difende quella metà (`cornice`), al posto dei cartelloni
  viola. Valori in `VISTA.campo`. Deltaplano di Azzurro più piccolo (`posaVolo.alaMisura` 0,62). Solo grafica.
- **Un colpo per ognuno (12/12), Alex: «ognuno al momento ha la stessa gesture… sarebbe più bello se ognuno avesse
  il proprio colpo, o almeno più colpi non solo uno in database».** I gesti non si sono cercati fuori: il repo ha già
  la libreria del calcio 3D (`public/anim.js`, `public/anim-gf.js`, fonti libere). `scripts/animazioni-tre-torri.mjs`
  ne porta nove sullo scheletro di Tre Torri e scrive `public/tre-torri/animazioni/colpi.json` (88 KB), ognuno col
  suo momento di contatto. Chi fa cosa sta in `VISTA.colpi` (`diCarta`, poi `diClasse`, se no il tiro di sempre): due
  gesti per carta, alternati. `sceltaGesto` in `tre-torri/grafica/vista.js` decide, `anticipo` in `personaggi.js`
  dice quanto prima deve partire il gesto perché il contatto cada sul colpo (la vista guarda `u.carica`). Dopo il
  contatto si vedono ancora 0,4 s di clip (`colpi.coda`), poi si torna a camminare. Insieme: scintille all'impatto
  (`VISTA.scintille`), sobbalzo di chi è colpito, tuffo del portiere solo al primo colpo su ogni avversario, caduta
  più breve. Trappole: i file delle clip di Tre Torri non hanno ossa vere, solo nodi coi nomi delle ossa; la posa
  dentro quei file è un fotogramma, non la posa di legame (per questo il porting corregge la direzione di braccia e
  gambe e lascia bacino, schiena e testa com'erano nel mondo); niente dissolvenza in entrata sui colpi (coi cicli a
  peso zero three.js mescolerebbe con la posa di riposo). Solo grafica, la simulazione non cambia.
- **Numero del danno, colpo di chi vola, festa (12/12).** Alex ha chiesto di guardare nel video se sopra chi è colpito
  compare il danno: no, nessun numero sulle unità (solo barra della vita col livello e lampo del corpo); i numeri sono
  la vita delle torri e il conto alla rovescia finale. Quindi niente numeri. Chi vola ha il suo colpo
  (`posaVolo.<posa>.attacco`, `inAttacco` e `distendi` in `tre-torri/grafica/personaggi.js`): la posa si piega verso
  braccia e gambe dell'attacco e torna, il gesto si chiama «volo» e parte in anticipo del suo `tocco` come gli altri.
  La festa (`VISTA.festa`) scatta solo con i motivi di fine scritti lì (Guaita, tempo, golden gol, torri ai
  supplementari), non con la resa: `festeggia` fa ripetere a ognuno una delle quattro esultanze (portate da
  `scripts/animazioni-tre-torri.mjs` nello stesso file dei colpi, 15 fotogrammi al secondo), chi vola gira, Tito batte
  le ali più forte, e la vista fa piovere i coriandoli. Trappola: l'inclinazione di chi vola durante il colpo va
  messa diretta, con l'inseguimento morbido di prima arrivava a metà quando il colpo era già finito. `npm run replay`
  controlla anche che i nomi delle esultanze ci siano nel file.
  Da fare: contorno più ricco (festoni, oggetti, pubblico), poi sentire Alex su colori e sentieri.
- **Contorno del campo come nel video (12/12).** Alex: «la folla può anche non esserci, guarda come usano il contorno».
  Nel video il contorno è fermo: in alto solo il bordo del campo, ai lati quasi niente, in basso una piazza lastricata
  con due paletti uniti da una corda, festoni che passano davanti, un palo decorato al centro, casse a sinistra e
  barili a destra; nessun pubblico. Da noi: tolte le gradinate con le figurine; la telecamera mette sotto il campo
  tutto lo spazio che avanza tra la barra in alto e le carte (`VISTA.contorno.sotto`, in `inquadra` di
  `tre-torri/grafica/vista.js`); in `tre-torri/grafica/arena.js` `piazza` fa paletti, corda, palo con lo scudo delle
  tre torri dipinto su tela e i nastri che ondeggiano, casse e barili, e `festoni` tende i fili di bandierine (una sola
  geometria per tutte) tra punti scritti in `VISTA.contorno.festoni.fili`, anche fuori dallo schermo.
- **Home come nelle schermate del genere (13/12), Alex ha mandato tre registrazioni.** La pedana con tre giocatori
  grandi (PR #257, prima versione) non gli piaceva. Passo 1: Gioca rifatta. Al centro c'è l'arena della partita in 3D
  come un plastico su uno zoccolo (`src/casa/nuova/vetrina3d.js`, valori in `HOME_NUOVA.plastico`), con 1-3 giocatori
  del mazzo piccoli sul prato che esultano a GIOCA. A sinistra c'è la colonna delle buste (tondi col tempo sotto), a
  destra Amico e Classifica. Sotto ci sono la prossima arena e il bot, poi la fascia con GIOCA, il mazzo (il primo
  giocatore) e il percorso delle arene. Poi, su richiesta di Alex: buste più grandi che escono dal tondo, colori più
  accesi e uno sfondo dipinto con Higgsfield (`public/img/nuova/sfondo-home.webp`, la piazza del borgo di sera col
  Titano: Alex ha scelto la seconda di tre prove; gli originali non sono nel repo). Poi (13/12, «procedi con questi
  punti»): il posto libero delle buste è una busta grigia in trasparenza con «Libero»; la barra in basso ha riquadri
  piatti, quella attiva più larga e chiara (oro per Gioca) con l'icona grande, il nome e due frecce che portano alla
  sezione vicina; il caricamento (`src/casa/nuova/caricamento.js`, disegno in `pagina.html` per vedersi subito, valori
  in `HOME_NUOVA.caricamento`) mostra Tito davanti alle tre torri (`public/img/nuova/caricamento.webp`, Higgsfield,
  seconda di tre prove), un consiglio e la barra in percentuale finché il plastico è pronto (al massimo 9 secondi),
  poi subito la home: la seconda schermata d'ingresso (fulmine, «FTG 27», «Tocca per entrare») è tolta (Alex,
  13/12). I tasti in basso (Alex, 13/12: «laggano»): la pagina scorre da sola in 200-320 millesimi
  (`HOME_NUOVA.schede`, aggancio delle pagine spento mentre corre) e si accende solo la scheda toccata (prima lo
  scorrimento liscio del browser accendeva una dopo l'altra le schede in mezzo); il plastico 3D sta fermo durante il
  cambio e fuori da Gioca e disegna al massimo 30 volte al secondo (`HOME_NUOVA.plastico.fps`); `home-nuova.cjs`
  controlla tempo e scheda accesa. La coppa a destra di GIOCA apre la tendina delle modalità (dall'alto, come nel genere): il cammino
  delle coppe, e chiuse con «In arrivo» la sfida del giorno (4.4) e la sfida a un amico (4.1). Il cammino è la strada
  delle coppe dal basso in alto, una riga ogni 100 (`HOME_NUOVA.cammino`), con le arene e il segno dove sei; nessun
  premio nuovo lungo la strada (servirebbero i numeri di Alex). Da fare: Mazzo con i giocatori 3D in fondo.
- **Meno traffico (13/12).** Con l'ok di Alex i 10 personaggi del bucket sono stati caricati leggeri come
  `3d/<id>_v2.glb` (6,4 → 1,7 MB, cache di un anno, originali intatti; `PERSONAGGI.versione`). Torri e cresta
  dell'arena (`public/tre-torri/arena/`) compresse allo stesso modo con l'immagine a 1024: 1,9 → 0,64 MB, per home e
  partita. Ricetta in `docs/RICETTE.md`.
- **Account Fantatitano (passo 1.6, 13/12, deciso da Alex: si entra da Fantatitano e tutto si salva su quell'account).**
  Il gioco funziona anche dentro una cartella (`fantatitano.site/gioco/nuova/`): `<base href="../">` fisso in
  `pagina.html` (calcolato da uno script arrivava tardi e il browser cercava i file in nuova/nuova/), indirizzi
  relativi in `HOME_NUOVA.partita` e in `src/ponte-tre-torri.js`; la CI rifà il giro di Tre Torri anche sotto
  `/gioco/` e segnala ogni indirizzo fuori dalla cartella e ogni file che manca. Se nel browser c'è l'accesso
  dell'app (`HOME_NUOVA.account.sessione`, la chiave predefinita di Supabase, verificata in `src/backend.js` dell'app),
  la home scarica `nuova/account.js` (Supabase, script a parte), legge la copia sull'account e tiene quella giusta
  senza domande (`scegli` in `stato.js`: la copia di un altro account non passa; altrimenti più partite, poi più
  salvataggi `rev`); ogni cambio va sull'account 1,5 s dopo, e se un altro telefono ha salvato nel frattempo si
  rilegge e si sceglie di nuovo. Il nome arriva da `profiles`. Senza accesso tutto sul telefono.
  Tabella `tretorri_progressi` applicata in produzione il 13/12 con l'ok di Alex (copia nell'app:
  `supabase/migrations/103-tretorri-progressi.sql`). `/gioco/*` verso questo deploy: PR #114 dell'app, aggiornata il
  13/12, **da non unire finché Alex non pubblica**; nessun pulsante o link dell'app verso il gioco (Alex, 13/12: non è
  ancora annunciato), e una prova dell'app lo controlla.
- **Arena della partita più bella (13/12, foto di Alex di una partita del genere).** Telecamera più dall'alto
  (`VISTA.angolo` 56 → 66): sul telefono il campo è più grande e la piazza in festa sotto più corta. Attorno al campo,
  solo nella partita (la home tiene il suo plastico), il paesaggio del Monte Titano: prato, cipressi e alberi tondi,
  cespugli, massi e un tratto di mura con torrette oltre la Guaita lontana (`VISTA.paesaggio`, `paesaggio()` in
  `tre-torri/grafica/arena.js`, tutto procedurale e sempre uguale grazie al seme). La simulazione non cambia
  (`npm run sim` identico prima e dopo). Il tema giungla e tempio con l'acqua delle foto è un'idea per un'arena futura,
  da fare solo quando Alex lo chiede.
  Poi, dal confronto con la sua foto (Alex: «tutte, procedi»): telecamera come nel genere (provata a 76°, ma Alex
  vuole le torri viste un po' di fronte e non dalla cima: angolo 56° con apertura stretta a 12°, telecamera lontana,
  quasi senza prospettiva, così il campo resta un rettangolo; lo spazio che avanza va sopra il campo,
  `VISTA.contorno.sotto` -0.6, e il campo sta in basso vicino alle carte con il paesaggio sopra), torri il 15% più grandi (`VISTA.torri`); scegliendo un
  giocatore la parte dove non si può schierare si copre di rosso con un bordo (`VISTA.vietata`, al posto del velo viola
  sulla propria metà), e la carta messa in campo mostra un momento nome e ruolo (`VISTA.nomeCarta`). La fine partita
  della home è rifatta come nel genere: dietro la foto sfocata dell'arena lasciata dalla partita (`tretorri.foto`),
  esito, avversario e tu con le tre corone ognuno, VS, i premi in riquadri. Barra delle carte invariata (energia
  sopra, prossima a destra): la decide Alex.
- **Vita delle torri come nel genere (13/12, Alex: «il più simile»).** Guaita 4824, Cesta e Montale 3052 (livello
  dei tornei). Con la vita più alta e il danno di prima le partite andavano quasi tutte ai supplementari: il danno di
  ogni classe è raddoppiato (azioni e torri invariate). `npm run sim` su 1000 partite: Guaita abbattuta 518 (prima
  582), supplementari 18,4% (uguale), pareggi 1,6% (2,1%), nessuna carta fuori dal 45-55%, nessuna anomalia.
- **Torri nuove in stile cartone (13/12, Alex: «più belle e stilose», poi «troppo grandi»).** Disegni fatti con
  Higgsfield (pietra chiara e oro, Guaita con quattro riflettori e il pallone in cima, laterale con tetto di legno,
  porta a rete e pallone) e trasformati in 3D (`meshy_v7_image_to_3d`, 10.000 triangoli), alleggeriti con
  `scripts/personaggi-leggeri.mjs` a 1024: `public/tre-torri/arena/guaita.glb` e `cesta.glb` (Cesta e Montale usano
  lo stesso modello, `montale.glb` tolto). Ogni torre guarda l'avversario, così delle torri nemiche si vede la porta;
  gli stendardi bianchi prendono il colore della squadra (`VISTA.stendardi`, ritocco del materiale in
  `tinti()` di `tre-torri/grafica/arena.js`). Misura come nella foto del genere: larghe al massimo 2,9 caselle le
  laterali e 3,9 la Guaita su 18 (`VISTA.torri.larghe`). Solo grafica: la simulazione non cambia.
  Poi la vita delle torri copiata al punto dalla foto del genere (Alex, 13/12): corona d'oro a tre punte col
  livello (11, quello della vita dei tornei), barra con la metà alta più chiara e il bordo scuro della squadra, cifre
  in Lilita One (tonda e pesante; con Anton e Montserrat stavano attaccate) bianche tinte del colore della squadra,
  sopra la barra per l'avversario e a cavallo sotto per le proprie; la Guaita intatta mostra solo la corona. Misure
  in `VISTA.vitaTorri` (in caselle, prese dalla foto: corona 0,64, barra 2,18 × 0,31, cifre alte 0,41), disegno in
  `vitaTorre()` di `tre-torri/app/hud.js`.
- **Arena come la foto del genere (13/12, Alex: «graficamente il più simile possibile», la grafica e non la mappa).**
  Misure prese dalla foto: pavimento di lastre di una casella quasi dello stesso tono (±4%), giunti appena visibili,
  bordo alto più chiaro e basso più scuro; sentieri larghi una casella di lastre chiare (241,219,199) una per casella;
  basamento di pietra sotto ogni torre (3 × 3 le laterali, 4 × 4 la Guaita) che resta anche a torre caduta; ponti di
  pietra; acqua verde acqua spento con le ninfee; ombre in basso a sinistra, morbide e lilla. Da noi resta il prato da
  calcio con le linee e qualche pallone inciso (`VISTA.campo`, `VISTA.luci`, `VISTA.fossato.ninfee`; `prato()`,
  `basamenti()`, `ninfee()` in `tre-torri/grafica/arena.js`). Tolti il disco colorato sotto le torri e le strisce
  colorate sui lati lunghi della cornice. Il paesaggio usa quattro pezzi dipinti con Higgsfield e fatti 3D (albero,
  cespuglio coi fiori viola, massi col muschio, porta del Titano col pallone: `public/tre-torri/arena/*.glb`, 3000
  triangoli i primi tre e 10.000 la porta, alleggeriti a 512 e 1024). Li carica solo la partita
  (`caricaArena(base, true)`); alberi 70, cespugli 45, massi 22 e solo gli alberi fanno ombra, perché il telefono non
  fatichi. Anche il plastico della home prende pavimento, sentieri e basamenti. Solo grafica: la simulazione non cambia.
  Alex, dopo la prima prova: «sembra troppo una scacchiera e con colori troppo spenti». Prato di nuovo verde vivo
  (`VISTA.campo.erba`), giunti quasi invisibili, luce e ombra delle lastre del prato al 30% di quelle di pietra
  (`tessera.prato`), strisce di taglio di due caselle (`strisce`), sole più forte e lilla più leggero (`VISTA.luci`),
  acqua più chiara.
- **Fascia vuota in basso su iPhone aperto dall'icona (12-13/12, confermato a posto dalle foto di Alex).** Con iOS 26,
  pagina aperta dall'icona e barra di stato trasparente, iOS apre la pagina più corta dello schermo di 59 punti (la
  barra di stato) e sotto non disegna niente: allungare le schermate fisse (#247, #255) non serviva. Ora, come fa chi
  ha lo stesso difetto, la pagina aperta dall'icona è alta `100vh` (classe `dalla-home` da `src/casa/nuova/altezza.js`,
  regola in `stile.css`; stessa regola in `public/tre-torri/index.html`), così iOS rimisura. Cinque tocchi sul numero
  del livello mostrano le misure dello schermo, se la fascia restasse.
- **Barra in alto come nel genere (12/12).** Alex: «guarda la parte alta nel video e modifica tempo, corone e posizione
  del nome avversario». Il video è tagliato in alto: si vedono solo un cartellino col nome in alto a sinistra, sopra il
  campo, e il bollino «×2» in alto a destra. Da noi (`barraAlta` in `tre-torri/app/hud.js`): niente fascia nera, un
  velo che sfuma sul campo; nome a sinistra, tempo a destra, bollino viola «×2» sotto il tempo col fiato doppio,
  corone in due riquadri sul bordo destro all'altezza del fossato (le sue sopra, le tue sotto). Da far confermare ad
  Alex con una foto del gioco vero, se ce l'ha.
  Tolto anche il tasto «Arrenditi» (Alex: nel video non esiste). Al suo posto, idea di Alex, il tasto della pausa
  (`#pausa`), che però non ferma la partita: apre il riquadro «La partita non si ferma» con Continua ed Esci, e uscire
  vale come una sconfitta (le coppe di `HOME_NUOVA.coppe.sconfitta`, mai sotto zero), con la resa di sempre.
  Chiudere la pagina o ricaricarla non costa niente (Alex: dentro l'app di Fantatitano ricaricare non si potrà).
  Uscire dall'app e rientrare poco dopo riporta alla partita col tempo andato avanti: quando la pagina non si vede il
  ciclo sta fermo, e al ritorno `recupera` gioca in una volta i passi persi (misurati con `Date.now`), bot compreso,
  tenendo solo le torri cadute tra gli eventi. Non coperto: l'app chiusa del tutto dal telefono (la partita sta nella
  memoria della scheda, che si perde).
- **Alex, 12/12: «questa chat fa sia home che partita».** Per Tre Torri una chat sola tocca `src/casa/nuova/` e
  `tre-torri/`. Attenzione: il 12/12 un'altra chat ha unito la #247 sulla home; prima di cominciare `git fetch` e
  unire `main`.
- Vercel, 12/12: dopo le 13:17 UTC le anteprime dei rami non partivano da sole (nessun errore, nessuna in coda);
  l'anteprima si chiede a mano (`docs/RICETTE.md`, «anteprima che non parte»). La produzione da `main` è partita.
- Si lascia il calcio 3D (salvato al commit `b6df732`, `docs/archivio-partita-3d.md`) per **Fantatitano Tre Torri**:
  strategia a card con torri, in verticale, in tempo reale. Fonte di verità: `docs/tre-torri/progetto-fase1.md`
  (documento di Alex, 12/12). La bozza `docs/nuovo-gioco/regole.md` è superata.
- Nome da decidere, in inglese: «Titan Rush» è già preso su App Store e Google Play.
- Server su Cloudflare (piano gratuito), codice in `server/`, acceso su https://partite.fantatitano-gioco.workers.dev:
  per ora una stanza che fa da eco (`docs/nuovo-gioco/server.md`).
- **Prototipo giocabile fase 1 su `/tre-torri/`** (codice in `tre-torri/`, guida `docs/tre-torri/README.md`):
  partita intera contro il bot a 3 livelli, mazzo 8 su 12, replay. Prove: `npm run replay`, `npm run sim -- --partite 1000`.
  In produzione dal 12/12 (PR #242). Bilanciate il 12/12: tutte le carte tra il 47% e il 53%. Card 2D e GLB dei giocatori dal bucket
  pubblico dell'app (personaggi/3d/<id>.glb). Pulizia del vecchio gioco 3D: passo A quando Alex
  dice che il tag `archivio-gioco-3d` c'è, passo B quando la home è tutta su `/nuova/`, poi CLAUDE.md riscritto.
- **Home di Tre Torri su `/nuova/`** (chat della home, `docs/nuovo-gioco/home.md`): menu, mazzo, ricerca e fine partita;
  passa alla partita con `src/ponte-tre-torri.js` (`docs/ponte-partita.md`). Aperta da sola, `/tre-torri/` porta
  alla home; il menu del prototipo c'è solo con `/tre-torri/?prova`.
- Prototipo 2D contro il computer su `/arena/` (`docs/nuovo-gioco/prototipo.md`), prova `npm run arena`.
- Stanze del server in Europa occidentale (`locationHint: 'weur'`).
- I file del gioco 3D restano finché la sessione della home non risponde (`docs/ponte-partita.md`, 12/12).

23/11/2026 · tema: verso un gioco fluido "tipo Dream League" (meccaniche sì, grafica/file/codice DLS no)

## Dove siamo
- Produzione: https://fantatitano-gioco.vercel.app (non pubblico, noindex).
- Rete di sicurezza: `npm run partite` (partite riproducibili + obiettivi), `scripts/prove/rigori.cjs`, `riprese.cjs`,
  `scripts/prove/fluidita.cjs`, CI `.github/workflows/prove.yml` a ogni PR.
- IA: TENUTA (regola GameplayFootball), PRESSING a due, CALCI (angoli dal gioco, fuorigioco), PASSA.
- Animazioni GameplayFootball: esultanze, rimessa con le mani, testa, scivolata/caduta + rialzarsi, cartellino,
  e ora i movimenti senza palla (partenze col perno, inversioni, frenata dallo scatto: `movimento`/`MOVI`).
- Piedi piantati (src/grafica/piedi.js, IK a due ossa), si spegne a qualità ≥2.

## Misure di Dream League (Alex, 28/11: partita intera registrata e misurata, `docs/dls-misure.md`)
- `scripts/prove/misure.cjs` prende le stesse misure sul nostro gioco. Prima misura (2 partite, semi 7-8), tra
  parentesi DLS:
  - velocità p50 4,4 (3,3) · p90 5,1 (6,8) · p99 6,6 (9,0) m/s; tra 4 e 6 m/s il 54% del tempo (24%), sopra 7 lo 0,2% (8%):
    **corrono sempre alla stessa andatura, non scattano mai e camminano poco**;
  - da fermo a 6 m/s 1,57 s (0,65), da 6 a fermo 1,43 s (0,62): **accelerano e frenano a metà di DLS**;
  - conduzione 4,5 (6,0), punte 5,5 (8,3) m/s;
  - passaggi rasoterra: partenze e tempi d'arrivo come DLS (5-10 m 0,77 s, 12-15 m 1,32 s, 22-29 m 1,45 s);
  - tiri: partenza mediana 31 m/s (24-30), poco più forti;
  - pallone che rotola: frena 2,8 m/s² sotto 8 m/s (4-6), 4,1 tra 8 e 14, 6,9 sopra;
  - portiere: primo gesto 0,45 s dopo il tiro (0,1-0,3), tuffo 0,42 (0,4);
  - telecamera: alta 12,5 m (14), a 39 m dal pallone (45), 21,8° (20°), fov verticale 29° (27°), campo visibile 46 m (46):
    **inquadra già lo stesso campo** (poi rifatta col passo 5);
  - durata 5,0 minuti veri (6, intervallo compreso); statura 1,80 m (1,80-1,85).
  - I «calci ogni 0,85 s» di DLS contano anche i tocchi di conduzione: da noi `G.calcioT` no (2,6 s), non confrontabili.
- Ordine dei ritocchi, uno per PR, misurati con `misure.cjs` e diagnosi: 1. velocità e accelerazioni dei giocatori;
  2. reazione del portiere; 3. frenata del pallone lento; 4. durata della partita; 5. telecamera (alta 14, più lontana).
- **Passo 1, velocità (FATTO):** scatto 8,8 m/s (8,2 col pallone), conduzione 6, corsa 6; spinta piena fino alla
  velocità massima solo in rettilineo (`CORPO.accMin`, in curva `accMinCurva`); chi va verso il suo posto senza fretta
  corricchia a 3,5 m/s (`CORSETTA`) ma tiene il passo del posto che si sposta; chi ha il pallone alle spalle frena a
  3 m/s e torna a prenderlo (`COND.dietro`). Misure (2 partite) prima → dopo, tra parentesi DLS: p50 4,4 → 4,2 (3,3),
  p90 5,1 → 6,1 (6,8), p99 6,6 → 8,5 (9,0); tra 4 e 6 m/s 54% → 42% (24%); da fermo a 6 m/s 1,57 → 1,07 s (0,65), da 6
  a fermo 1,43 → 1,48 (0,62); conduzione 4,5 → 5,7 (6,0), punte 5,5 → 7,4 (8,3). Diagnosi 32 partite, semi 7 e 39:
  tiri 6,9 → 6,8 e 7,8 → 7,0, gol 2,1 → 2,2 e 2,4 → 2,3, passaggi 44 → 48 (fuori obiettivo, oltre 45), contrasti ora
  dentro, energia a fine partita 59 → 73; 0 anomalie. Restano lente le frenate: da rivedere insieme ai passaggi.
- **Passo 1b, frenate (FATTO):** l'arrivo sul punto frena con tutta la frenata e chiude l'ultimo tratto più svelto
  (`ARRIVO` in `src/config.js`); il portiere che va incontro a un retropassaggio arriva ancora piano (`ARRIVO.ricevi`),
  se no lo stop gli lasciava il pallone 1,5 m avanti. Da 6 m/s a fermo 1,48 → 1,03 s (DLS 0,62), da fermo a 6 m/s 1,07 →
  1,02. Diagnosi, semi 7 e 39: tiri 6,8 → 7,5 e 7,0 → 7,9, gol 2,2 → 2,7 e 2,3 → 2,7, passaggi 48 e 49, 0 anomalie.
  I passaggi per squadra (48, il nostro obiettivo è 30-45) non li tocco: il video di DLS non li conta, chiedere ad Alex.
- **Passo 2, reazione del portiere (FATTO):** `PORTIERE.reazione` da 0,18-0,3 a 0,05-0,18 s. `misure.cjs` conta ora
  anche il primo movimento come nel video (un gesto o i passi verso il pallone): 6 partite, 0,38 → 0,25 s (DLS 0,1-0,3),
  tuffo 0,42 → 0,43 (0,4). Diagnosi, semi 7 e 39: gol 2,7 → 2,5 e 2,7 → 2,8, tiri 7,5 → 7,7 e 7,9 → 8,1, 0 anomalie.
- **Passo 3, pallone che rotola (FATTO):** `FIS.rotola` 1,2 → 3,2, `FIS.viscoso` 0,22 → 0,1. Frenata a 3-8 m/s 2,9 → 4,1
  m/s², a 8-14 m/s 4,2 → 5,1 (DLS 4-6); i passaggi partono più forti (5-10 m 11 → 12 m/s, 12-15 m 12 → 16, DLS 12-16) e
  arrivano come prima (0,78 s, 1,07, 1,32). Il tocco di conduzione è un po' più lungo (`COND.passo` 1,16, `passoScatto`
  1,24): stessi tocchi di prima. Il portiere aspetta fermo il retropassaggio quando il punto d'incontro è a meno di
  `PORTIERE.piedi.aspetta` metri. Diagnosi, semi 7 e 39: gol 2,5 → 2,7 e 2,8 → 2,4, tiri 7,7 → 7,7 e 8,1 → 7,4, 0 anomalie.
- **Passo 4, durata (FATTO):** `RITMO.gioco` 22,5 → 18, `RITMO.fermo` 3,5 → 2,8 (stesso rapporto): una partita dura 5,7
  minuti veri invece di 4,8 (DLS circa 6). Diagnosi, semi 7 e 39: tiri 7,7 → 9,3 e 7,4 → 8,9, gol 2,7 → 2,6 e 2,4 → 2,9,
  passaggi per squadra 49 → 60, falli 5,0 → 6,2 e 5,6 → 6,5, 0 anomalie. Gli obiettivi per partita di `diagnosi.cjs`
  (passaggi 30-45, falli fino a 6) erano pensati per 4 minuti: chiedere ad Alex se rifarli in proporzione.
  Alex, 29/11: i passaggi in proporzione (×6/4: obiettivo 45-67 in `diagnosi.cjs` e `partita.cjs`; in DLS un calcio ogni
  0,85 s, il nostro ritmo è più tranquillo), i falli no: al massimo 6 circa, ogni fallo ferma il gioco. `FOUL.stand` e
  `FOUL.rate` un quarto in meno (i falli sono tutti in piedi): 6,2-6,5 → 5,7 e 5,5. Gol 3,0 e 3,7, 0 anomalie.
- **Passo 5, telecamera (FATTO):** `CAMERA` alta 14 m (12,5), dietro 42 (36,8), inclinata 20,8° (21,75), fovOriz 52,4°
  (58,7): al calcio d'inizio lo schermo è lo stesso (inquadratura.cjs tutta verde), la prospettiva più piatta. In gioco
  (misure.cjs): alta 14 (DLS 14), dal pallone 46 m (45), 20,8° (20), fov verticale 25,6° (27), campo visibile 47 m (46).
  La diagnosi è identica a prima (la telecamera non tocca il gioco).

## Conduzione rovinata dalle velocità nuove (video di Alex dell'11/12) e controllo fisso
- Alex: «i giocatori girano intorno al pallone, il pallone non viene seguito a contatto con il piede». Misurato su
  cinque versioni (prima del 28/11, dopo velocità, frenate, pallone, oggi): il guasto viene dalle velocità del 28/11
  (#226) e dalle frenate (#227). Nelle curve il pallone oltre 0,95 m dal corpo dal 18% al 38%, spinte senza piede da 1,2
  a 2,0 a passaggio; il pallone, la durata e la telecamera non c'entrano.
- Dream League, due partite registrate l'11/12 (`docs/dls-video/`, riassunto in fondo a `docs/dls-misure.md`): pallone a
  0,6-0,8 m dal bacino, in corsa mai oltre 1,2 m e mai alle spalle, un tocco ogni 0,55 s, più vicino in curva;
  nell'inversione il pallone gira per primo e il corpo dopo.
- **FATTO: `scripts/prove/conduzione.cjs`** nelle prove automatiche. Obiettivi DLS segnati con ✗ (non bloccano) e un
  cricchetto `LIMITI` sui valori di oggi che blocca la PR se la conduzione peggiora; si abbassa a ogni passo che migliora.
  Oggi, levetta: mediana 0,75 m, massimo 1,52, alle spalle 13%; partite: 0,73, 1,62, 17%. Prima del 28/11: 8% e 7%.
- **FATTO (passo 1, 11/12): niente più giri attorno al pallone.** Col pallone oltre 90 gradi rispetto alla corsa (e a
  più di 0,3 m) chi conduce frena a 1,2 m/s, ci va sopra e riparte (`COND.dietro`, `dietroV`, `dietroDa`); prima frenava
  solo a 3 m/s e col pallone già dietro, così correndo gli girava attorno anche per un secondo prima di toccarlo (zig-zag:
  primo tocco a 1,38 s, ora a 0,63). Guinzaglio da 1,5 a 1,2 m (DLS: mai oltre 1,2). Levetta: massimo 1,52 → 1,29 m,
  alle spalle 13% → 6%; partite: massimo 1,62 → 1,35, alle spalle 17% → 6%, mediana uguale (0,73). Cricchetto abbassato.
  Provato e scartato: frenare già oltre 70 gradi (alle spalle 1% ma pallone più lontano, mediana 0,81), toccare
  `insegue` o il recupero con la suola (nessun guadagno).
- Prossimo: il pallone resta ancora dietro per un attimo nei tagli in scatto (zig-zag 16%: il pallone parte nella
  direzione nuova e il corpo a 8 m/s ci mette 0,2 s a girare); tocco in scatto (`passoScatto` come `passo`, DLS);
  accelerazione più lenta col pallone. Poi il pressing come Dream League (Alex, 11/12: «portalo come Dream League»).

## Pressing come Dream League (Alex, 11/12: «Pressing portalo come Dream League»)
- Prima (25/11, Alex: «gli avversari non attaccano mai il pallone») il computer andava sul portatore di chi gioca da
  tutto il campo (`PRESSING.utente: 60`). Nelle due partite di DLS dell'11/12 invece: nella sua metà chi conduce non viene
  attaccato, il più vicino lo accompagna a 3-5 m; il pressing parte quando entra nel blocco, verso metà campo; su chi
  riceve vicino a un avversario si entra subito (anche sul portiere dopo un retropassaggio).
- **FATTO**: quando la palla ce l'ha chi gioca: `utente` 60 → 5; il primo uomo lo accompagna a 4,5 m invece di 6,5
  (`accompagna[0]`); nuovo `ricevi`: per mezzo secondo dopo la ricezione, se il primo uomo ci arriva in poco più di mezzo
  secondo, entra e continua finché quello tiene il pallone (così pressa anche il portiere dopo un retropassaggio, come
  in DLS). Tra computer non cambia nulla: con «entra su chi riceve» anche lì il possesso si accorciava troppo (tenuta
  0,96 → 0,85 s, falli 5,2 → 6,7, provate quattro tarature). `pressing.cjs` riscritto: nella propria metà nessun
  intervento in 10 s ma accompagnato entro 8 m (oggi 4,7-6,1 m); appena oltre metà campo contrasto entro 8 s (1,7-3,3 s).
- Da chiedere ad Alex: i compagni di chi gioca pressano il computer da 10 m dentro la sua metà (`PRESSING.da`, scelta di
  Alex del 25/11); in DLS forse anche loro solo dal blocco (5 m).

## Gol e tiri ritarati (Alex, 10/12: «parti dal punto 1, ritara gol e tiri»)
- Obiettivi (computer contro computer, `diagnosi.cjs`): 4-6 gol e 10-14 tiri a partita. Partenza, semi 7, 39 e 71:
  gol 3,00 · 3,72 · 3,31, tiri 9,06 · 8,63 · 8,94; tiri in gol 33-43 su 100, quindi il problema era tirare poco.
- Dove si perdeva: chi ha palla arriva entro 25 m dalla porta 3-4 volte a partita e lì tira sempre; tra 25 e 36 m ci
  arriva una dozzina di volte, quasi sempre pressato (avversario a meno di 0,6 s), e passava perché il tiro valeva zero
  oltre 32 m. Annotato con una copia di prova di `ownerThink` (decisione, distanza, valore del tiro).
- Provati e **scartati**: tirare più volentieri (`buona` 0,09: tiri 8,6 e 8,2, scendono), tirare sempre entro 24 m
  (partite identiche), contrasti un quinto meno facili (`steal`: gol 2,7 e 3,0), solo portieri più deboli (quasi niente:
  la parata con `save` decide pochi tiri).
- **Tenuto:** `TIRO_IA.portata` (nuova, prima 32 e 20 scritti nel codice) a 40 e 24, `daFuori` a 38 m; `save` 0,36 a
  normale e 0,38 per il portiere di chi gioca (prima 0,42 e 0,44). Semi 7, 39, 71: gol 3,91 · 3,41 · 3,59 (media da
  3,34 a 3,64), tiri 11,13 · 10,63 · 11,91 (da 8,88 a 11,22), tiri in gol 30-35 su 100, 0 anomalie.
- Piede e testa separati (`tiri.cjs`, semi 7-38): tiri di piede da 5,7 a 7,7 a partita, in gol da 30 a 34 su 100;
  colpi di testa 3,4 come prima. Prove del controllo automatico tutte a posto.
- I gol restano sotto 4. Il prossimo passo è creare occasioni da vicino (oggi i tiri oltre 18 m sono più della metà).

## Ricostruire i personaggi (Alex, 28/11: «PER DOPO COME TASK»; cominciato il 28/11 su sua richiesta)
- **Confronto con la guida:** gran parte c'era già dal 23/11 (corpo MPFB, tre livelli di dettaglio 12.000/1.500/600
  triangoli, una texture, divisa a maschera con numeri disegnati, 11 capigliature, 5 corporature, scheletro con le
  animazioni di sempre, ombre del sole + ombra di contatto). Mancavano statura e corporatura per ruolo e l'ottava
  carnagione.
- **FATTO:** `ALTEZZA.ruoli` (portiere 1,86-1,92, difensore 1,80-1,90, centrocampista 1,74-1,84, attaccante 1,76-1,88) e
  `CORPORATURA` (portieri e difensori da normale a robusto, centrocampisti da snello a poco robusto) in `src/config.js`;
  `TONI` in `src/divisa.js` ora sono otto. Le figure della home non cambiano (nota in `docs/ponte-partita.md`).
  Diagnosi, semi 7 e 39: gol 2,6 → 2,9 e 2,9 → 3,2, tiri 9,3 → 9,4 e 8,9 → 9,8 (portieri e difensori più alti: colpi di
  testa), 0 anomalie.
- **FATTO (29/11):** chi gioca sulla fascia (terzini, esterni, ali: posto nel modulo a più di `ALTEZZA.fascia` metri dal
  centro) è `E`, alto 1,70-1,78 e da snello a normale; difensori centrali 1,84-1,90, centrocampisti 1,76-1,84, punte
  1,78-1,88. Alex: le altezze per ruolo sono una sua proposta di stile, non una misura di DLS (lì sembravano tutte simili).
- La guida di Alex è in `docs/guida-personaggi.md`: corpo base 1,80 m (Blender + MPFB), varianti per ruolo, divisa con
  maschera RGBA, numeri disegnati, 8 carnagioni, rig Mixamo senza dita, LOD, glb compresso, ombre a macchia su iPhone.
- Prima di cominciare: confrontarla col corpo di oggi (`FORME_CORPO`, statura, `public/anim.js`); le animazioni Mixamo
  le scarica Alex dal suo account (mai le sue credenziali); qualsiasi programma da installare sul suo PC va detto prima
  e aspetta il suo OK. Volti solo inventati, niente loghi, sponsor, stemmi o maglie reali, nome e logo mai sulle divise.

## Schermata di pausa (Alex, 28/11: «migliorare graficamente la schermata quando si stoppa il gioco, i pulsanti e il resto»)
- **FATTO.** In alto il risultato con stemmi e minuto (o «Rigori»); a sinistra i pulsanti grandi con l'icona (Riprendi in
  oro, Sostituzioni, Esci, e col collaudo i due pulsanti piccoli sotto); a destra un pannello con due schede: Tattica
  (moduli 5 per riga, mentalità) e Comandi (le istruzioni a righe, prima erano un muro di testo). Il campo resta dietro,
  sfocato. HTML e stile in `src/pagina.html` (sezione «pausa»), `riempiPausa` e `schedaPausa` in `src/game.js`, testi
  `pausa.*` in `src/testi.js`. Entra senza scorrere in un telefono girato (667×375, 844×390) e su monitor.

## Collaudo con un amico (Alex, 27/11: «un link per un mio amico che lo testa, e ci vengono scritte le problematiche»)
- **FATTO.** Link: https://fantatitano-gioco.vercel.app/?collaudo, ma finché il gioco è privato è acceso per tutti
  (`COLLAUDO.perTutti`, 28/11: Alex entrava dall'icona sul telefono e i pulsanti non c'erano, perché su iPhone l'icona ha
  una memoria sua e non vede cosa ricorda Safari). Si spegne aprendo una volta `?collaudo=0`. **Prima del lancio
  pubblico: `perTutti: false`.** Codice in `src/collaudo.js`, valori in `COLLAUDO` (`src/config.js`), prova
  `scripts/prove/collaudo.cjs` (in CI). Le segnalazioni arrivano su WhatsApp (scelta di Alex): niente server.
- Il gioco controlla da solo, durante la partita, le stesse cose di `diagnosi.cjs` (pallone impossibile, sotto terra,
  lontanissimo, fermo senza nessuno; giocatori teletrasportati, a terra, gesto bloccato, corpo sollevato) più il pallone
  che entra o esce dalla porta attraverso la rete, le riprese del computer che non partono, gli scatti, il gioco lento e
  gli errori nella pagina. In pausa «Segnala un problema» (argomento, due righe, foto del campo) e «Manda il rapporto»
  (anche a fine partita): Condividi del telefono con `rapporto.txt` e le foto. Ogni voce ha la scena: pallone, chi ce
  l'ha, i tre giocatori più vicini e cosa fanno, il pallone negli ultimi 3 secondi.
- Su 8 partite intere col collaudo acceso nessun problema finto. Il rapporto resta sul telefono finché non si manda
  (le foto solo finché la pagina è aperta). Nessun dato personale: telefono, browser, schermo, fotogrammi.

## Portiere: la presa con le mani (amici di Alex col collaudo, 27/11: «problemi col portiere, soprattutto la presa»)
- Misura `scripts/prove/presa.cjs` (a ogni pallone che va in mano al portiere, quanto erano lontane le mani). Prima, 4
  partite: 19 prese, mani dal pallone mediana 0,84 m, oltre 35 cm 17 (89%); il pallone volava da solo tra le mani.
- **Passo 1 FATTO: rimessa dal fondo e palloni che rotolano.** Alex: in Dream League la rimessa dal fondo il portiere la
  raccoglie con le mani. Ora chi prende in mano un pallone basso con le mani lontane prima lo raccoglie (`raccogli` in
  `src/game.js`): va dove le mani della presa a terra lo prendono, si abbassa, e il pallone è in mano quando le mani ci
  arrivano (al più dopo `PARATA.raccoltaMax`). Sul pallone che rotola verso di lui la presa a terra parte in tempo
  (`prevediRaccolta`), sul pallone vagante in area corre fin dove le mani lo raccolgono, e il pallone diventa suo solo
  con le mani a meno di `PARATA.raccogli` (contacts). Si raccoglie solo un pallone lento (`PARATA.lento`): un tiro preso
  in raccolta continuava la corsa dentro la porta e usciva dalla rete (l'ha trovato il collaudo, `collaudo.cjs`). Dopo,
  4 partite: 22 prese, mediana 0,27 m, oltre 35 cm 7 (32%); rimesse dal fondo 10 su 10 con le mani a 25 cm (prima 88).
  Restano i cross (mediana 0,31 m, 3 oltre) e i tiri alti (2, a 0,9 m): passo 2.
  32 partite, semi 7 e 39: nessuna anomalia, tiri 6,72→6,81 e 7,75→8,19, gol 2,34→1,97 e 2,19→2,50, angoli 0,38→0,25
  (sotto l'obiettivo di 0,3) e 0,47→0,50.
- **Passo 2 FATTO: cross, rimbalzi e tiri alti.** Misura su 8 partite: prima 45 prese, oltre 35 cm 12 (27%), tiri
  mediana 0,89 m (2 presi da fermo con le mani a 1,2 e 2 m), cross 4 su 12 oltre. Tre cause:
  1. il gesto si sceglieva con soglie d'altezza spostate di una categoria (a 1 m la parata al busto, con le mani a 1,6 m;
     a 1,3 m la presa alta, con le mani a 2 m). Ora si sceglie la clip con le mani più vicine all'altezza del pallone
     (`clipAllAltezza`; tolti `PARATA.tuffo` e le soglie della presa);
  2. sul cross la presa partita in anticipo non cambiava più, anche se il pallone scendeva o rimbalzava: ora, prima del
     tocco, passa all'altra clip se ha le mani più vicine di `PARATA.cambia` (`prevediPresa`);
  3. il pallone in aria e il tiro preso da fermo diventavano del portiere con le mani dove capitava: ora parte la presa
     all'altezza del pallone, si decide al passo dopo con le mani alzate, e con le mani oltre `PARATA.manca` il pallone
     prosegue (`G.stats.lontane` li conta: 0 in 8 partite).
  Dopo, 8 partite: 40 prese, oltre 35 cm 5 (13%), mediana 0,25 m, cross mediana 0,27 m. 32 partite, semi 7 e 39: nessuna
  anomalia, tiri 6,81→6,94 e 8,19→7,78, gol 1,97→2,13 e 2,50→2,41, angoli 0,25→0,50 e 0,38→0,28.

## Pallone al piede (richiesta di Alex del 25/11): conduzione, calci, contrasti
Alex: «calibrare bene il pallone quando è attaccato al piede; guarda come si muove anche quando viene calciato o c'è un
intervento». Misurato su una partita registrata (seme 7, 200 s) con `scripts/prove/registra.cjs` e un'analisi apposta
(piede più vicino al pallone nell'istante in cui il pallone accelera in avanti; il «piede» è la caviglia, quindi
circa 20 cm è il contatto giusto: è quello dei calci, che il pallone al piede lo portano già).
- **Conduzione: il pallone si muove solo col piede (Alex, 27/11: «anche se fai un 360 la palla non deve seguirti in
  ogni modo, si deve vedere che il calciatore appoggia il piede sulla palla»).** Misurato con
  `scripts/prove/calamita.cjs` (chi gioca conduce in sei modi; si conta la spinta del pallone col piede a più di 30 cm):
  prima fino al 99% della spinta arrivava senza piede (giro veloce), 93% nel giro lento, 89% nello zig-zag, perché
  mentre il piede «arrivava» `guidaTocco` dava al pallone la velocità del giocatore. Ora `guidaTocco`, `avviaTocco` e
  la molla «riprende» non ci sono più: tra un tocco e l'altro il pallone rotola da solo; `prevediTocco` fa partire il
  gesto (tocco in corsa, o taglio oltre `COND.taglia` gradi) quando il pallone arriverà al punto del piede della clip;
  la spinta c'è solo se il piede vero è a meno di `COND.piede` dal pallone, e nell'ultimo decimo la caviglia si allunga
  fino al pallone (`piedeAlPallone`, `raggiungi` in `src/grafica/piedi.js`); `mira` manda il pallone dove il giocatore
  sarà, seguendo la sua curva; nei tagli da 90° in su si frena al passo del gesto (`COND.frena`). Dopo: 0-13% senza
  piede in tutti e sei i modi. Nei giri la corsa segue la levetta un po' meno di prima (giro lento da 2° a 37° di
  scarto medio, inversione da 13° a 18°): il pallone va raggiunto. Gioco, 32 partite su due serie di semi (7 e 39):
  nessuna anomalia, tiri e gol nel rumore (7,41→7,66 e 7,97→7,53; 2,25→2,50 e 2,22→2,16), ma il pallone libero si ruba
  di più: possessi da 30,7 a 36,5 e da 31,6 a 35,3, falli da 1,7 a 2,8 e da 2,3 a 3,4. Dopo un passaggio ricevuto le
  spinte senza piede nel secondo dopo da 11,2 a 2,0 (`scripts/prove/ricezione.cjs`).
- **Stop: FATTO, il pallone cambia strada solo col piede (Alex, 27/11: «vai avanti con lo stop»).** Prima chi riceveva
  prendeva il pallone appena smetteva di avvicinarsi, anche col piede a un metro, e `FIS.controlla` gli cambiava subito
  strada: era la «calamita» dello stop. Ora (`contacts`, `avviaStop`, `smorza` in `moveBall`, in `src/game.js`) chi
  prende il pallone resta lo stesso, ma se il piede è oltre `COND.piede` parte il gesto di stop dalla parte del
  pallone, la caviglia si allunga (`piedeAlPallone`) e il pallone rotola finché il piede non ci arriva: lì si smorza.
  Se in `COND.smorza` secondi non ci arriva non si smorza affatto e lo riprende il tocco di conduzione. Provato prima e
  scartato: non dare il pallone a chi ha il piede lontano (32 partite: tiri da 7,7 a 6,6, passaggi da 44 a 40, palla
  vagante da 5,5 a 8,6 s, anche solo per chi riceve il passaggio). `ricezione.cjs`, 3 partite: piede oltre 30 cm alla
  presa da 36% a 26%, spinte senza piede nel secondo dopo da 1,8 a 1,3 a passaggio (1617 → 997 m/s), dei palloni presi
  lontano 12 smorzati col piede e 19 ripresi col tocco. 32 partite, semi 7 e 39: nessuna anomalia, passaggi 43,9→43,8
  e 44,3→43,9, palla vagante 5,5→5,8 e 6,1→5,3 s, tiri 7,66→6,72 e 7,53→7,75, gol 2,50→2,34 e 2,16→2,19, possessi
  36,5→35,8 e 35,3→38,5, falli 2,8→3,7 e 3,4→3,5. Con lo stop che parte alla presa è venuto fuori un errore raro
  (partita 23 del seme 7): un gesto chiesto e tolto nello stesso passo (calcio caricato, tuffo) lasciava `fxNew` acceso e
  il disegno faceva partire un'animazione inesistente, con la partita ferma. Ora chi toglie `p.fx` spegne anche `fxNew`,
  e `poseSkinned` fa partire solo gesti che esistono. Chi vuole restare fermo col pallone oltre la suola ci va sopra
  (`corri`): serve al portiere sul retropassaggio lento (`retropassaggio.cjs`).
- **Conduzione: FATTO il tocco col piede.** Prima la fisica spingeva il pallone quando decideva lei e il gesto provava a
  indovinare l'istante: piede a 41 cm in mediana, metà dei tocchi oltre 40 cm, 13 spinte senza nessun gesto e 9 nei
  cambi di direzione col piede a un metro. Ora la spinta parte quando il piede della clip arriva sul pallone
  (`o.tocca`, `avviaTocco`, `guidaTocco` in `src/game.js`; `modo` di `FIS.conduci` in `src/fisica/pallone.js`) e
  nell'ultimo decimo di secondo il pallone va dove lo colpisce la clip (`GESTI[nome].palla`), senza scivolare più
  svelto di `COND.guida`. Dopo: 28 cm in mediana, 10 tocchi su 63 oltre 40 cm, nessuno nei cambi di direzione. Di
  riflesso anche i calci: col piede oltre 55 cm da 14 a 4 (due sono rimesse con le mani), senza gesto da 9 a 1.
  Effetto sul gioco, 16 partite (semi 7 e 15): tiri da 7,0 a 9,25, gol da 2,4 a 2,6, **contrasti vinti da 2,2 a 1,1**
  (il pallone più vicino al piede si ruba meno), nessuna anomalia. Da ritarare nel passo dei contrasti.
- **Distanza del pallone in conduzione: tarata sul video di Dream League di Alex (25/11).** Misurato nel video (scala:
  le strisce dell'erba, circa 5,2 m, verificate col cerchio di centrocampo e col pallone): in corsa il pallone sta a
  0,8-1 m davanti ai piedi, a 25-35 cm quando viene toccato, un tocco ogni 0,4-0,6 s; chi conduce va a circa 5 m/s in
  campo aperto, 3 m/s col difensore addosso; chi lo insegue a 4-6 m/s. Da noi il pallone arrivava a 1,5-1,6 m con un
  tocco ogni 0,9-1,1 s: `COND.passo` da 1,22 a 1,12 e `passoScatto` da 1,3 a 1,2. Dopo, in corsa: 0,77 m in mediana,
  9 su 10 sotto 1,17 m, un tocco ogni 0,55 s. Le velocità (`VELOCITA`, `RITMO.conduzione`) sono già in linea col video
  entro il margine della misura (circa 20%): non cambiate. Gioco, 32 partite: nessuna anomalia, contrasti vinti da
  1,13 a 1,38, passaggi in avanti riusciti da 9,9 a 11,0, tiri da 8,0 a 7,7, gol da 2,34 a 1,97 (al limite del
  rumore: da tenere d'occhio, l'obiettivo è 4-6). La prova 8 di `scripts/prova-fisica.mjs` voleva il pallone oltre
  0,9 m a 7 m/s: soglia portata a 0,7 m (incollato vorrebbe dire sotto la suola, 0,55 m).
- **Contrasti in piedi: FATTO col gesto.** Prima il pallone passava al difensore entro 1,15 m senza nessun gesto. Ora
  quattro clip di GameplayFootball (`interfere`: da fermo davanti e di lato, in corsa allungando la gamba, in scatto,
  col destro e col sinistro, `contrasto*` in `public/anim-gf.js`, aggiunte con `scripts/gfootball.mjs` senza rigenerare
  le altre); l'intervento parte solo se, all'arrivo del piede, il pallone sarà a portata della gamba, e l'esito si
  decide nel fotogramma del contatto (`avviaContrasto`, `piedeContrasto`, `gambaContrasto` in `src/game.js`, valori in
  `CONTRASTO`). Frequenza scelta su 32 partite per variante: con `ritmo` 2 i contrasti vinti scendevano da 1,03 a
  0,59 e i gol da 2,6 a 2,1; con 4 contrasti 0,88, gol 2,59 (uguali), tiri 7,8 invece di 8,8, interventi a segno 58%;
  con 6 contrasti 1,16 ma un intervento su due a vuoto.
- **Difensori un po' più sul portatore: FATTO** (Alex il 25/11: «poco, non eccessivamente»). Contati fotogramma per
  fotogramma su 16 partite: chi ha la palla la tiene 1500 s, un difensore è a portata d'intervento solo per 23 s
  (1,5%); lì l'intervento parte spesso e va a segno tre volte su quattro. Il limite è arrivare a portata, e più
  pressione non lo allunga: il portatore passa prima. Provate su 32 partite (o 16) e scartate: attesa del primo uomo un
  quarto più corta (`wait`), distanza a cui si temporeggia 2,0 e 1,8 m (`DEF.hold`), accompagnare a 4,5 m invece di 6,5:
  nessuna più contrasti, alcune meno. Scelto `PRESSING.da` 10: il primo uomo va sul portatore anche nei primi 10 m
  della metà avversaria, non solo dalla metà campo. 32 partite: nessuna anomalia, portatore libero dal 43% al 40%,
  contrasti vinti da 1,38 a 1,47, falli da 0,56 a 0,81, tiri da 7,7 a 6,8, gol da 1,97 a 2,16.
- **Avversari che vanno sul pallone: CORRETTO** (video di Alex del 25/11 sera: «gli avversari non attaccano mai il
  pallone», «deve funzionare come Dream League»). Due cause. Col pallone nella metà di chi attacca il primo uomo lo
  accompagnava a 6,5 m e basta: ora, se il portatore è il giocatore comandato da chi gioca, il computer va sul pallone
  in tutto il campo (`PRESSING.utente`). E chi andava sul pallone non puntava il portatore ma un punto spostato verso la
  propria porta del 5% della distanza dalla porta, tre metri a metà campo: il difensore restava lì e non arrivava mai
  (`chase` in `src/game.js`). Ora lo spostamento è fisso, `DEF.porta` 0,8 m. Era questa la causa dei pochi contrasti
  (il difensore a portata solo l'1,5% del tempo). Prova del video, portatore di lato vicino a metà campo: prima nessun
  intervento in 8 s, avversario fermo a 6-7 m; dopo un intervento in tutte le prove (`scripts/prove/pressing.cjs`, ora
  anche nella CI). 32 partite computer contro computer: contrasti vinti da 1,47 a 3,97, falli da 0,81 a 1,84, tiri da
  6,8 a 8,3, possessi da 25 a 29, gol 2,2 uguali, nessuna anomalia.
- **Altri problemi del video di Alex del 25/11 sera**, uno per PR:
  - Segnalino: FATTO. Ora la sua punta è l'ancoraggio e sta `SEGNI.sopra` (0,45 m) sopra la testa a ogni distanza;
    prima 0,6 m da lontano e 0,47 da vicino. Differenza piccola: in Dream League è circa mezzo metro; nel video sembrava
    staccato soprattutto perché dietro la testa c'erano subito i cartelloni.
  - Comando dopo un passaggio: FATTO. Il passaggio dava il comando al destinatario, ma il cambio automatico a palla
    libera lo riportava subito a chi aveva passato (il pallone gli era ancora vicino). Ora non interviene mentre il
    nostro passaggio va al giocatore comandato (`scripts/prove/comando.cjs`, anche nella CI).
  - Punizione: FATTO. Come angoli e rimesse: dissolvenza, tutti al loro posto, comandi dopo 1,9 s; prima 2,7-5,2 s
    camminando. Vale anche per il fuorigioco. 29 partite: nessuna anomalia, numeri come prima. Il rigore aspetta
    ancora 7-12 s che tutti escano dall'area camminando: da chiedere ad Alex.
  - Inquadratura vicino alla linea lontana: NON cambiata. Nel video di Dream League di Alex, col gioco vicino alla
    linea lontana il pallone sta al 15% dell'altezza dello schermo; da noi al massimo al 30% (`CAMERA.fascia`).
- **Calci: FATTO.** Due casi rimasti. I piazzati del computer (angoli, punizioni dirette, rigori) chiamavano il calcio
  direttamente: il pallone partiva subito e il gesto arrivava dopo, col piede ancora lontano; ora passano da `prepara`
  come gli altri calci (chi batte sta già a mezzo metro, dove le clip da fermo colpiscono). Il tiro su un pallone alzato
  da un rimbalzo faceva saltare il pallone giù al piede: ora il calcio aspetta che scenda a `CARICO.aria`. Partita
  registrata col seme 15: nessun calcio col piede oltre 55 cm (prima uno a partita) e nessuno senza gesto; restano
  segnalate solo le rimesse laterali, che si battono con le mani.
- **Partita ferma per sempre: CORRETTO** (difetto vecchio, emerso misurando). Sulle punizioni e sui rigori chi batte
  veniva scelto prima delle sostituzioni automatiche di `restart`: se usciva proprio lui il pallone andava a un giocatore
  non più in campo, nessuno lo muoveva e, col cronometro fermo durante la palla ferma, la partita non finiva più. Ora,
  se chi doveva battere è uscito, batte il compagno più vicino.

## Piano "fluido come DLS" (deciso con Alex il 20/11, una PR per punto)
1. Animazioni di passaggio senza palla — FATTO (PR #53).
2. Portiere completo — FATTO: pallone al petto, rialzarsi col pallone, prese per altezza (tuffi in 6 zone c'erano già).
   Manca un rinvio di piede al volo dedicato: nessuna clip libera, resta il tiro di Mixamo.
3. Impostazioni grafiche Bassa/Media/Alta/Molto alta, 30/60 fps, preset iniziale dal telefono.
4. Difficoltà continua: parametri da 0 a 1 per difficoltà e valore del giocatore.
5. Ruoli in campo: rigori, punizioni, angoli (oltre al capitano).
6. Hub: nuova dashboard dal disegno di Alex — FATTO (colori Fantatitano, ritratti 3D). Restano avvisi prima di GIOCA e un solo popup.
7. Stadio come requisito di promozione.
Fuori: pubblicità, acquisti in-app, online P2P (gioco non pubblico).

## Modalità partita «come DLS» (richiesta di Alex del 20/11 sera)
- Obiettivo: gameplay il più possibile uguale a Dream League nelle meccaniche; aspetto tutto Fantatitano.
- Fonti: quello che descrive Alex e i suoi video; l'analisi che ha fatto lui resta fuori dal repository e vale solo
  come elenco di categorie. Mai codice, valori, asset, interfaccia, testi o nomi loro. Se un comportamento non è noto: chiedere.
- Passo 1 FATTO: valori di gioco in `src/config.js` (partite identiche prima e dopo).
- Passo 2 FATTO: misure vere (campo, porta, pallone, stature) e telecamera di gioco dalle misure di Alex; controllo
  `scripts/prove/inquadratura.cjs` (sette misure dentro ±2). Effetto: gol ~1,4 e tiri ~6,4 a partita (prima 3 e 9).
- Passo 3 FATTO (20/11, notte): i dati di Alex da 4 video in `docs/dls-gameplay.md`, applicati: comandi (levetta fissa, scatto
  automatico, tre tasti col possesso, pressing), segni in campo, telecamera fissa, interfaccia (tabellone a sinistra,
  minimappa e mentalità a frecce, replay), ritmo (cronometro lento a gioco fermo, conduzione 4,5 m/s), IA in area, portiere,
  palle ferme e sequenza del gol. Domande aperte in fondo a `docs/dls-gameplay.md`.
- Prossimo: risposte di Alex alle domande aperte; tarare la conduzione (4,5 m/s è una stima) e il portiere.
- Prestazioni: 60 fps su iPhone nella webview dell'app, minimo 30.

## Giocatori 3D: corpo MPFB (chat «3D», aggiornato il 23/11/2026)
- Corpo MakeHuman/MPFB (CC0, viso generico) sullo scheletro di sempre: animazioni invariate. Tre livelli di dettaglio
  (11.848 / 1.500 / 600 triangoli: il primo solo entro 22 m, cioè primi piani e replay), un materiale, texture 1024,
  `public/modello.js` compresso con Meshopt (648 KB), capelli a 1.500 triangoli.
  Come si rifà: `modelli/mpfb/LEGGIMI.md` e la ricetta in `docs/RICETTE.md`. Ripiego: `?corpo=vecchio`.
- FATTO (#131): proporzioni da atleta, divisa con volume (maglia, maniche, pantaloncini, risvolto, scarpini con suola),
  viso più scolpito, capelli con ciocche, dal riferimento generico di Alex del 23/11 (niente volti veri né grafica di altri giochi).
- FATTO (#132): varietà, 11 capigliature + rasata, 5 corporature (`FORME_CORPO`), 26 stature (`ALTEZZA.passi`).
  Partite: 0 anomalie, gol 1,88 → 1,50 su 16 partite (la statura conta nel colpo di testa: rimescolamento, media uguale).
- FATTO (#135): pieghe di maglia e pantaloncini nella normal map calcolata dal gioco (`pieghe()` e `PIEGHE` in
  `src/divisa.js`: vita, ascelle, maniche, inguine, orlo; coordinate della maschera lisciate perché a 8 bit fanno gradini),
  risvolto dei calzettoni da 4 a 8 cm (`MISURE.risvolto` 0,355 e `risvolto` in `scripts/blender/calciatore.py`).
  Stessi triangoli, nessun file nuovo. Partite: 16 su 16 identiche prima e dopo (semi 7 e 15), 0 anomalie.
  Foto: `docs/calciatore/16-18`. Da vedere su iPhone: fps con `?debug`. Non fatto: texture KTX2 (non servono).
- FATTO (#171): più dettaglio come la foto di riferimento di Alex. Il livello vicino passa a 11.848 triangoli (si vede solo entro
  22 m: in partita in media 2,15 giocatori per fotogramma, al massimo 18 nelle inquadrature strette), capelli a 1.500,
  parastinchi sotto il calzettone (`VOLUME.parastinchi`), due nastri sui calzettoni (`MISURE.nastri`). Texture sempre 1024.
  Partite (semi 7 e 15, 8+8): 0 anomalie, gol e tiri uguali come media; non più identiche perché il modello nuovo ha il punto
  più basso diverso e il gioco lo riscala dello 0,1%. Rifatte sopra main dopo il merge (seme 7, 8): gol 2,75 → 2,38, tiri
  8,12 → 8,50, 0 anomalie prima e dopo. Foto: `docs/calciatore/19-21`. Ancora da fare: capelli ricci
  sfaccettati da vicino, parastinchi poco visibili di fronte, fps su iPhone con `?debug`.

## Fase 4 (verifica delle sezioni 2-6 del prompt del 21/11) — FATTO
- C'era già tutto tranne due cose, aggiunte ora: la vista di controllo dell'IA (`?ia` o tasto O, `src/debug-ia.js`) e lo
  stacco col logo come fascia diagonale.
- Diverso da DLS per scelta o in attesa di Alex: scritta «GOL!» (non «GOAL!») sui cartelloni; icone dei calci piazzati e
  pulsante replay in alto a destra come segnaposto; clip Mixamo «mani in testa» e «indica» da ricevere.
- Logo (deciso da Alex il 21/11): solo la corona gialla su fondo nero, senza scritte. Un file solo,
  `public/img/logo-fantatitano.png` (corona su trasparente: il nero lo mette chi la mostra), più le due icone dell'app.
- Da tarare giocando: gol tra computer (0,7-1 a partita), fuorigioco rari, conduzione a 4,5 m/s.
- Prossimo: Fase 5, `docs/home-spec.md` da far approvare ad Alex prima di scrivere codice della home.

## Fase 6 (home nuova) — IN CORSO
- Specifica: `docs/home-spec.md`. Alex (21/11) ha chiesto di non fermarsi ad aspettare: si va avanti con le scelte proposte,
  provvisorie. Fermo solo il database (serve il suo sì esplicito).
- Fatto: home blu notte e oro (gradiente segnaposto al posto della foto di San Marino), barra nuova, carte del disegno, font
  Bebas Neue e Montserrat (OFL), percorso premi, «come guadagnare» e storico, notifiche, allenatore, finanze, avatar,
  qualità grafica e passaggio assistito nelle impostazioni. Economia nuova in `ECONOMIA` (`src/config.js`); ogni entrata e
  uscita passa da `muovi` in `src/carriera.js`. Prove in `scripts/prova-carriera.mjs`.
- Risposte di Alex alle domande (21/11, tabella in `docs/home-spec.md` §8). Fatto: tutte le schermate in blu notte e oro
  (variabili su `.scr` in `src/pagina.html`); negozio a quattro schede con stemma a pezzi, disegni speciali, terza maglia,
  avatar, cornici, scarpini, pallone di casa, rinnovo del consigliato (`NEGOZIO` in `src/carriera.js`, prezzi in
  `ECONOMIA.negozio`, `panNegozio` in `src/game.js`); SQL nello schema separato `lapartita`, senza importazione dei saldi.
- Resta: applicare l'SQL (progetto dell'app pubblicata: Alex vuole prima un backup, vedi `docs/home-spec.md` §8.1), esultanza del capitano (servono animazioni), immagine di sfondo.
- Testi della partita in un file solo — FATTO: `src/testi.js` (93 chiavi; in testa al file come si aggiunge l'inglese). Nel
  codice `tr('chiave')`, nella pagina `data-t`. La home ha i suoi in `src/casa/testi.js`, stessa forma: unirli è uno
  spostamento. Controllo: `node scripts/prove/testi.cjs chiavi` (in `npm run prova`), `salva` e `confronta` per le scritte.

## Taratura dei tiri del computer (21/11)
- Soglie in `TIRO_IA` (`src/config.js`). Su 16 partite, semi 7-22, difficoltà normale: prima 0,88 gol e 5,44 tiri a partita,
  dopo 1,31 e 7,31 (obiettivi 1-6 e 7-30); 0 anomalie, altre misure invariate. Rapporti: prima e dopo sugli stessi semi.
- Fuorigioco: era 0 su 32 partite perché in possesso le punte restavano una decina di metri dietro l'ultima linea
  avversaria. Ora aspettano sulla linea dell'ultimo difensore (`ATTACCO` in `src/config.js`, `homeOf` in `src/game.js`):
  stesse 16 partite, fuorigioco 0,44, gol 1,00, tiri 7,00, 0 anomalie, tutte le 11 misure dentro gli obiettivi.

## Gol, tiri e difetti della partita (stato al 23/11)
- Obiettivi di Alex (23/11, dalle sue statistiche di Dream League, abbassati per computer contro computer): 10–14 tiri,
  4–6 gol (35–45 tiri in gol su 100), 30–45 passaggi per squadra. Sono in `scripts/prove/partita.cjs` e `diagnosi.cjs`.
- Oggi, su 64 partite (semi 7–70): 7,5 tiri (5 da vicino), 2,45 gol, 32 tiri in gol su 100, 36 passaggi per squadra,
  11–12 possessi su 27 oltre la trequarti. Prima del 23/11: 6,4 tiri e 1,75 gol.
- FATTO il 23/11 (giro sull'IA, tabella e lezioni in `docs/studio-ia.md`, crediti in `docs/crediti.md`): smarcamento col
  voto di chi passa (`votoPassaggio`, `puntoVoto`, `SMARCA`), inserimento a condizione (`INSERIMENTO`), mira a tre
  bersagli (`TIRO_IA.bersagli`), portiere un po' più debole (`save` 0,42 e 0,44), rete che non lascia più uscire il
  pallone di lato, schermo giusto dopo la rotazione su iPhone (#109).
- Scartati dopo la misura: tre bersagli come soglia del tiro (restavano solo colpi di testa), campo di forze in
  conduzione, premio «avanti a campo libero», portiere molto più debole. Le venti varianti di prima: `docs/dls-gameplay.md`.
- Regola imparata: guardare i tiri di piede e di testa separati (`scripts/prove/tiri.cjs`), non solo il totale.
- Da dove ripartire: i tiri in più sono tutti colpi di testa (da 1,4 a 4,6 a partita), quelli di piede sono rimasti 4,3:
  servono palloni rasoterra a chi si inserisce e meno tiri da 20 metri ribattuti; poi difesa meno perfetta (ritardo 0,2–0,3 s sui
  passaggi, linea meno compatta, anticipi sul corto tra 9 e 12 su 100).
- Difetti della lista, nell'ordine deciso (aggiornato il 25/11, misure sulla partita registrata col seme 7):
  1) giravolta di scatto: FATTO (#194, #195). Il corpo non resta più girato al contrario dopo un'inversione ripensata
  e oltre i 150 gradi gira svelto ma non di colpo (`MOVI.corpo`); chi passa si gira mentre carica il calcio. Girate di
  colpo da 32 a 22, oltre 90 gradi da 12 a 0. 2) parate a distanza: FATTO (#196), il pallone rimbalza quando arriva
  alle mani (`PARATA.mani`, `PARATA.manca`); gol da 2,13 a 2,41. Prese sui cross FATTE: la presa parte in anticipo (`prevediPresa`, `PARATA.portata`) e il pallone
  si ferma quando arriva alle mani; su 20 cross di prova da 1,14 a 0,48 m dalle mani. Pugni FATTI: partono
  dalle mani della presa preparata (0,4 m), con la clip della presa invece del colpo di testa. 3) chi riceve si lascia sfilare il pallone: lo stop scattava a 1,05 m dal corpo, a circa un metro dal
  piede; ora aspetta che il pallone arrivi al piede (`PASSAGGIO.piede`) e il gesto parte in tempo per quel punto.
  Distanza piede-pallone alla presa da 0,96 a 0,51 m (0,40 col gesto di stop); su 32 partite gol da 2,19 a 2,53, tiri
  da 7,28 a 7,94. Le andature di ogni figura partono da un punto che dipende solo da chi è (`fase` in `makeSkinned`):
  prima la posa cambiava con la partita giocata prima e la partita rigiocata non finiva uguale.
  4) piedi che strisciano nel passo laterale e nei cambi di direzione: il passo laterale FATTO, chi temporeggia guarda
  il pallone solo sotto i 2,4-2,9 m/s, più svelto si gira e corre (`DEF.laterale`): appoggio di lato da 27,7 a 6,3 s,
  metri strisciati da 59 a 14 (seme 7). Cambi di direzione FATTI: l'inversione col perno parte solo fino a 1,4 volte
  la velocità della sua clip (`MOVI.invertiV`), più svelto il giocatore resta nella corsa; metri strisciati nelle
  inversioni da 52 a 13 (seme 7). Alex (26/11): in DLS chi inverte o curva perde poca velocità; `CORPO.perde` da 1 a
  0,3 (curve 93%, inversioni 81%). Costo: in corsa i piedi strisciavano di più (0,46 -> 0,60 m/s): FATTO, chi corre ha
  il corpo disegnato verso dove va la corsa (`MOVI.segui`), corsetta 0,60 -> 0,31 m/s, corsa 0,60 -> 0,49 (seme 7).
  Rimesse laterali scese da 1,6 a 0,9 a partita con le curve svelte: Alex (26/11) dice che in DLS il pallone che esce si
  rincorre sempre; gioco invariato, obiettivo delle prove da 1,5 a 0,6. Portieri che arretrano di corsa: FATTO
  (#193, `PORTIERE.gira`), da 9 corse all'indietro a 1.
- Risposte di Alex del 26/11: riprese rapide sì (`FERMI.comandi`, `FERMI.cpu`, `FERMI.inizio`, `RINVIO.attesa`); tiro e
  passaggio seguono sempre la levetta, il cross solo col passaggio alto; il calcio d'inizio aspetta chi gioca (lo fa già).
  Cambio del giocatore in difesa: solo col tasto, come già fa il gioco.
- Grafica e flusso del 26/11: segno sopra il portiere col pallone in mano; pallone nuovo (icosaedro troncato, 1,3×);
  esultanze: i 3 compagni più vicini vanno dal marcatore, primo piano verso il pubblico (`GOLSEQ.lato`, `compagni`,
  `posti`), esultanze Mixamo facoltative in `GOLSEQ.esultanze` (file da scaricare: elenco in docs/dls-gameplay.md).
  27/11: dentro vittoria, pugno, ginocchio, applauso, tifo (manca braccia larghe); `scripts/animazioni.mjs` ora prende
  la presa più lunga di ogni FBX (in vittoria.fbx la prima, «Take 001», è vuota). 32 partite identiche a prima.
- Strumenti: `scripts/prove/diagnosi.cjs`, `tiri.cjs`, `registra.cjs`, `rivedi.cjs`, `analisi-partita.py` (righe in
  `docs/RICETTE.md`).

## Video di Alex del 23/11 sera: quindici punti, una PR per punto
- Elenco completo nel messaggio di Alex (priorità 1 riprese, 2 palla e passaggi, 3 luci e campo, 4 telecamera,
  interfaccia, animazioni). Alla fine: video di 30 s con calcio d'inizio, punizione e rimessa.
- 1, 2, 3 FATTI insieme (stessa regola, stesso meccanismo): nessuna ripresa parte da sola. `G.attesa`, `aspetta`,
  `attesaPasso`, `postoFermo` in `src/game.js`; valori in `FERMI`; prova `scripts/prove/riprese.cjs` (anche in CI).
  32 partite, semi 7–38: 0 anomalie, tiri e gol dentro il rumore. Dettagli in `docs/dls-gameplay.md` §7.
- Da chiedere ad Alex: se sulla rimessa dal fondo il pallone va a terra.
- 4 FATTO: pallone disegnato fino a 1,7 volte più grande quando la telecamera è lontana (vero nei primi piani), più
  chiaro, ombra a disco scuro dal bordo netto (`PALLA_VISTA`, `mettiPalla` in `src/game.js`, usata anche dal replay).
  Solo grafica: partite identiche.
- 5 FATTO: la causa era la levetta. Chi riceve va da solo sul pallone, ma con la levetta tenuta mirava a un punto
  spostato di 1,4 m, oltre la distanza di presa (1,05 m): gli correva accanto senza toccarlo. Ora 0,5 m
  (`PASSAGGIO.incontro`). In più, a palla libera il comando passa a chi la può prendere prima (`CAMBIO`). Prova:
  `scripts/prove/vagante.cjs` (prima 4 direzioni su 8 fallivano). Partite tra computer identiche.
- 6 MISURATO, da decidere con Alex: `scripts/prove/passaggi.cjs` dice che a campo libero nessun passaggio è corto o lungo
  (10 m: parte a 11,7 m/s, arriva a 8,9 in 0,67 s; 30 m: parte a 23,2, arriva a 13,5 in 1,30 s). I valori di Dream
  League non li sappiamo: chiesto ad Alex se li vuole più forti o più lenti. Non si tocca finché non risponde.
- 9 FATTO: il prato ha solo strisce dritte, uguali su tutto il campo; tolti gli anelli attorno al centrocampo e gli
  scacchi nel cerchio (`src/grafica/campo.js`, `PRATO` in `src/config.js`).
- 7 FATTO: l'alone biancastro e i cunei chiari erano i fasci di luce dei fari, disegnati fino a terra: la telecamera ci
  guardava attraverso. Ora si spengono in aria vicino al tetto e sono più leggeri; un po' più di luce diffusa sui
  giocatori. Le chiazze biancastre erano i riflessi dei quattro faretti d'angolo sull'erba: ora sono deboli e la luce
  viene dall'alto, uguale su tutto il campo (`NOTTURNA` in `src/config.js`, `src/grafica/luce.js`).
- 8 FATTO: in notturna ogni giocatore ha l'ombra corta e morbida sotto i piedi più quattro ombre leggere a croce, una
  per faro (`NOTTURNA.croce`, `dettagliFigure` in `src/game.js`: una sola chiamata di disegno). I cunei erano i fasci
  di luce del punto 7, non ombre dello stadio.
- 10 FATTO: i cartelloni si disegnano su una tela doppia (`LED.tela`), filtrata al massimo, e di notte sono un po' meno
  accesi (`NOTTURNA.cartelloni`): senza l'alone luminoso le scritte piccole che scorrono non sfarfallano più.
  Da confermare sull'iPhone di Alex: qui si vede solo la foto ferma.
- 11 FATTO: la telecamera non scende (resta a 12,5 m): sulla linea laterale vicina sale sopra la tribuna e le prime file
  spuntavano in basso. Ora quella tribuna non si disegna quando la telecamera le è sopra (`CAMERA.spalle`,
  `spalle` in `src/grafica/spalti.js`); il cambio avviene quando è ancora fuori dallo schermo.
- 12 FATTO: un solo segnalino, sul giocatore comandato (quello grigio sul compagno è spento: `SEGNI.grigio`); il nome
  dell'avversario col pallone si nasconde quando finirebbe sopra nome o segnalino del comandato (`SEGNI.largo`,
  `sopraIlNome` in `src/regia.js`); lettere col bordo scuro, leggibili anche davanti ai cartelloni.
- 14 FATTO: il controllo delle divise c'era già (gli ospiti cambiano maglia se è vicina a quella di casa), ma guardava
  solo maglia contro maglia: ospiti blu con le maniche gialle contro una squadra gialla passavano. Ora nemmeno disegno,
  maniche e calzettoni degli ospiti possono avere il colore della maglia di casa (`DIVISE`, `pickKits`). Prova:
  `scripts/prove/divise.cjs`, nelle prove automatiche (prima 29 coppie su 342 sbagliate, ora 0).
- Riprese, difetto trovato nel video finale: un avversario col posto appena oltre i 9,15 m si fermava un palmo dentro la
  distanza e la punizione aspettava a vuoto 8 secondi (`FERMI.arrivo`) prima di dare i comandi. Ora gli avversari stanno
  mezzo metro oltre la distanza (`postoFermo`). Caso aggiunto a `scripts/prove/riprese.cjs` (limite 5 s).
  Resta lento il calcio d'angolo (si può battere dopo circa 10 s: si aspettano i saltatori): da decidere con Alex.
- 13 FATTO (risposta di Alex del 24/11): in difesa A = «Scivolata», come in Dream League; B = pressing col contrasto
  in piedi (c'era già); C = cambia giocatore.
- 15 MANDATO: video rallentato (3 volte più lento) di corsa, cambio di direzione, passaggio, stop e tiro, più il video
  finale di 30 s (calcio d'inizio, punizione, rimessa: nessuna parte da sola). Si aspetta il giudizio di Alex. Visto al
  rallentatore: nel tiro il pallone sembra partire un attimo prima della gamba. FATTO il 26/11: il gesto del tiro ha solo 4 fotogrammi
  per partire e un tocco di conduzione, uno stop o un taglio non ancora arrivati al pallone lo bloccavano: al colpo partiva
  la clip dall'inizio, 3 fotogrammi indietro. Ora il calcio li interrompe (`calciCaricati`), e il pallone del tiro sta dove
  passa il collo del piede nella clip (`CARICO.tiro`). Dita del piede dal pallone nel tiro: da 22 a 9 cm; nessun passaggio
  usa più la clip di riserva. 32 partite: gol 1,97 -> 2,00, tiri 7,75 uguali, 0 anomalie. Prova: `scripts/prove/contatto.cjs`.
  Resta il passaggio corto da palla ferma: chi batte sta dietro il pallone verso la porta avversaria e si gira verso il
  compagno, il pallone gli resta 55 cm di lato e il piede lo manca di 25 cm. Alex (26/11): in Dream League calcia da
  fermo, già sistemato. FATTO: sul calcio d'inizio, sulla punizione indiretta e sul fuorigioco chi batte gira attorno al
  pallone, coi passi laterali, fino al posto del passaggio da fermo verso dove mira (la levetta per chi gioca, il compagno
  scelto per il computer: `sistemaBattitore`, `FERMI.giro`, `vicino`, `scivola`, `posto`, `sistema`); calcia col destro.
  Tocco e punto del passaggio da fermo misurati sul nostro scheletro (`CARICO.passaFermo`: GameplayFootball diceva 0,35 s,
  il piede arriva a 0,42). Pallone di lato da 55 a 12 cm, piede sul pallone 1 fotogramma dopo la partenza (erano 9).
  Il computer batte dopo 0,55-0,65 s, 0,9 s sul calcio d'inizio e con un avversario vicino (prima 0,52-0,57).
  Lezione: il computer all'inizio passava al compagno scelto quando l'attesa cominciava, quasi un secondo prima del
  calcio, coi compagni non ancora al loro posto: su 96 partite (semi 7-102) un tiro in meno a partita, soprattutto da
  fuori. Ora quel compagno serve solo a dove sistemarsi; al calcio sceglie di nuovo.
- Retropassaggio (Alex, 27/11: in Dream League il portiere lo stoppa coi piedi e lo comandi tu): quando il pallone arriva
  al portiere da un calcio di un compagno (non di testa, non da una rimessa, non deviato) il portiere gli va incontro, lo
  stoppa al piede e non lo prende con le mani (`retropassaggio`, `alPiede`, `p.piedi` in `src/game.js`). Quello di chi
  gioca passa al comando: si muove con la levetta, passa, lancia, e gli avversari possono rubarglielo; quando il pallone non
  è più suo il comando torna al compagno più vicino. Quello del computer lo passa dopo 0,5-0,9 s, o lo rinvia lungo da
  terra se è pressato (`gkPiedi`, `PORTIERE.piedi`). Il computer non passa mai indietro al portiere (`bestPass` lo
  esclude): cambia solo per i palloni dei compagni che gli arrivano. Prova: `scripts/prove/retropassaggio.cjs`.

## Risposte di Alex del 24/11 e nuovo video (riprese-30s)
- Tasti in difesa: A «Scivolata», B pressing e contrasto in piedi, C cambia giocatore. FATTO (vedi punto 13 qui sopra).
- Passaggi: restano così, se ne riparla dopo averci giocato.
- Cronometro: FATTO per il calcio d'inizio dei due tempi (fermo a 00:00 e a 45:00 finché non si batte:
  `G.inizioTempo` in `src/game.js`, controllato da `scripts/prove/riprese.cjs`). Sulle altre riprese va ancora, più
  piano (`RITMO.fermo`: 3,5 volte il tempo vero contro 22,5 in gioco). Alex il 25/11: «anche le altre, ma non
  totalmente fermo»: è già così, resta com'è. Punto chiuso.
- Calcio d'angolo e rimessa laterale: FATTO. Dissolvenza scura e stacco sul punto di battuta; a metà, a schermo nero,
  ognuno viene messo al suo posto (`piazzaFermi` in `src/game.js`), poi si batte: comandi dopo 2 s (prima 10,5 s
  sull'angolo e 5,2 s sulla rimessa), il computer dopo 3. La dissolvenza ora segue il tempo di gioco (`buio`), così il
  nero coincide con lo spostamento anche se il telefono rallenta. `scripts/prove/riprese.cjs` controlla i 3 s e che
  dopo lo stacco nessuno salti da un punto all'altro.
  La telecamera dell'angolo va bene così (Alex, 25/11).
- Lanci lunghi: FATTO. La telecamera sale col pallone in volo, che resta sotto `CAMERA.cielo` (altezza dello schermo).
- Alone bianco sul bordo sinistro: FATTO. Erano ancora i riflessi dei quattro faretti d'angolo sull'erba: ora sono
  spenti (`NOTTURNA.faretti` a 0); la luce dall'alto resta uguale.
- Icone in alto a destra: FATTO. Resta solo la maglia, a ogni palla ferma: mette in pausa e apre le sostituzioni; «Fatto»
  porta alla pausa, dove si cambia il modulo. Mano e mirino tolti finché Alex non dice cosa devono fare.

## Seconda risposta di Alex del 24/11 (dopo il video «angolo-rimessa-30s»)
- Rimessa laterale coi piedi in campo: FATTO. Chi batte sta 40 cm fuori (`RIMESSA.linea`), col pallone in mano dietro la
  riga; rientra in campo quando lo lancia. `scripts/prove/riprese.cjs` lo controlla.
- «Fanno gol e danno il rinvio dal fondo»: in 10 partite simulate nessun gol vero non assegnato; trovati invece molti
  tiri a 10-60 cm dal palo o appena sopra la traversa. Il pallone spariva sulla linea, la rete si muoveva lo stesso e
  partiva il replay della grande occasione: sembrava gol. FATTO: il pallone uscito si vede andare fuori per
  `FERMI.uscita` secondi (`G.fantasma`, solo disegno), la rete da fuori si muove solo se toccata (`Porta.urtaFuori`), il
  replay parte dopo e lo mostra uscire. Da chiedere ad Alex se era questo, o se il tabellone aveva segnato il gol.
- Calcio d'angolo: FATTO. Telecamera bassa dietro chi batte (`ANGOLO_CAM`), si vedono lui, bandierina, area e porta; la
  levetta segue lo schermo (in su è verso l'area), anche dall'angolo sul lato lontano.
- Levetta su rigore e punizione: FATTO (Alex il 25/11: in Dream League è come sull'angolo). Anche lì segue lo schermo
  (`gira` in `inquadratura`, `src/game.js`): in su è verso la porta, a destra e a sinistra si sceglie il palo. Vale per
  il rigore, per i calci di rigore finali e per la punizione con la barriera; le altre punizioni restano con la
  telecamera di gioco. `scripts/prove/rigori.cjs` lo controlla nei due tempi.
- Divise troppo simili: FATTO. Oltre alla distanza di colore, le due maglie devono differire in chiarezza di almeno
  `DIVISE.chiaro` (una chiara e una scura): gli ospiti passano alla seconda maglia, poi bianca o nera. Prima 147 coppie
  su 240 avevano maglie chiare quasi uguale (rosso contro blu, verde contro blu). `scripts/prove/divise.cjs` lo controlla.

## Stadi per divisione (richiesta di Alex del 24/11): fatti tutti e tre, con la presentazione prima del calcio d'inizio

Tre stadi secondo la divisione di chi gioca in casa: **paese** (Esordienti, Borghi), **medio** (Contrade, Cadetta),
**grande** (Sammarinese). Numeri in `STADI` (`src/config.js`); `src/grafica/spalti.js` costruisce i tre dagli stessi
pezzi (quattro lati, anelli di gradoni, tetto), `src/grafica/dintorni.js` quello che c'è fuori, e `alzaStadio` in
`src/game.js` cambia stadio sotto la schermata delle due squadre. Prova: `?stadio=paese|medio|grande` nell'indirizzo,
con `&alto` per la vista dall'alto e `&fps` per il contatore dei fotogrammi al secondo.

- **La divisione arriva dalla home** (`docs/ponte-partita.md` §11.1, campo `stadio` nella richiesta): le squadre vere
  giocano nel grande, le altre nello stadio della loro divisione. Senza il campo si gioca nel medio.
- **Telecamera**: il muretto sta alla stessa distanza dalle linee in tutti e tre (`STADI.dist`) e il primo anello non è
  mai più ripido di prima, quindi le regole di `CAMERA.spalle` e `zMax` valgono uguali. Le tribune non sono state
  avvicinate: per farlo vanno spostati cartelloni e panchine e rifatta la misura dell'inquadratura.
- **Dalla telecamera di gioco gli stadi si somigliano**: guarda in giù, e della tribuna di fronte entrano solo le
  prime file (2-5 m). Alex ha chiesto, dopo i tre stadi e in una PR a parte, una presentazione dello stadio prima del
  calcio d'inizio (giro di 5-6 s, saltabile con un tocco) e lo stadio visibile nei replay dei gol.
- **Grande, dettagli fatti** (risposte di Alex del 24/11): conca con gli angoli curvi (`chiuso.raggio`, `spicchi`);
  tetto ad anello che copre tutte le tribune fino al bordo del primo anello, con costole sopra e lame sulla parete;
  fascia LED continua che scorre piano con FANTATITANO, CALCIO SAMMARINESE e i nomi delle due squadre nei loro
  colori; palchi con le vetrate accese; fuori piazzale, strada ad anello, parcheggi, lampioni e palazzi con le
  finestre accese di notte. 58.852 tifosi disegnati su 75 mila dichiarati; in vista di gioco 166 chiamate di disegno
  e 421 mila triangoli, contro 140 e 348 mila del medio.
- **Fotogrammi al secondo sul telefono di Alex** (video del 24/11, stadio grande, risoluzione 2.00x, qualità 0, con
  la vista `?ia` accesa): 56-61 in gioco. Un solo calo a 22 per un secondo subito dopo il gol: tre fermi in fila
  (0,32 + 0,10 + 0,23 s) mentre la scheda grafica preparava per la prima volta una cinquantina di immagini e due
  materiali (tribune, striscioni, gente a bordo campo, numeri e stemmi dei primi piani). Ora `scalda` in `src/game.js`
  disegna tutto una volta prima del calcio d'inizio, sotto la schermata delle due squadre: al gol restano solo i
  cartelloni e il tabellone che cambiano scritta.
- **Riprova di Alex (24/11, dopo `scalda` e la presentazione)**: grande, minimo 31 dopo il gol (prima 22); medio,
  minimo 39. Cala ancora e non si sa dove: il minimo degli ultimi dieci secondi non dice se è uno scatto o una ripresa
  pesante. Sospetti, non provati: il replay da dietro la porta, allargato nella PR #177, disegna nel grande 252
  chiamate e 599 mila triangoli contro 169 e 345 mila del gioco; il giro da fuori 282 e 514 mila. Per saperlo il
  contatore di `?fps` ora scrive, per giro, gioco, gol e replay, il secondo peggiore e il fotogramma più lungo
  dall'inizio della partita (`fasePerf` in `src/game.js`, `contatore` in `src/prestazioni.js`). Serve una foto di Alex
  dopo un gol col replay finito; solo dopo si decide cosa alleggerire.
- **Foto di Alex col contatore nuovo (25/11, grande, risoluzione 2.00x, qualità 0)**, scattata durante il primo piano
  del gol: 60 fps, minimo 60; giro 59 (22 ms), gioco 56 (86 ms), gol 60 (20 ms). Nessun calo nel giro né al gol: lo
  scatto dopo il gol è sparito. In gioco un solo fotogramma da 86 ms. I 31 e 39 di prima non si sono ripetuti:
  probabile che il vecchio minimo contasse anche la costruzione dello stadio a inizio partita, che ora è esclusa.
  Mancava il numero del replay (la foto è prima che partisse): Alex l'ha poi guardato e ha risposto «il numero va
  bene, è tutto ok» (25/11), senza dire la cifra. Punto chiuso: non c'è niente da alleggerire.
- **Medio, dettagli fatti**: tetti che salgono verso il campo (`tetto.sale`) con la fronte nei colori di casa, il sotto
  illuminato di notte e una fila di luci sotto il bordo; tabellone col risultato vero (`SPALTI.punteggio`, vale anche
  per i maxischermi del grande); torri faro a traliccio con la griglia dei proiettori; da fuori una fascia coi colori di
  casa in cima ai muri e i portoni (`esterno`).
- **Tribune fuori inquadratura non disegnate** (`SPALTI.inquadra`, chiamata prima di ogni disegno): la tribuna alle
  spalle della telecamera di gioco è lunga quanto il campo e il controllo a sfere di three.js la disegnava sempre, con
  tutta la sua gente. Ora si prova la sua scatola contro l'inquadratura. In vista di gioco, di giorno: medio 147
  chiamate e 265 mila triangoli, grande 169 e 345 mila, paese 139 e 157 mila; lo stadio unico di prima ne faceva 148
  e 432 mila.
- **Notte**: in paese e medio la luce è stata alzata (`STADI.tipi.*.luce`) finché l'erba resta verde.
- **Paese, dettagli fatti**: cartelloni dipinti e fermi (`cartelloni` in `STADI.tipi.paese`: tavole da otto metri con
  fondo e scritta a pennello; non scorrono, al gol non cambiano, di notte restano in penombra), i LED solo da medio in
  su; panchine semplici (panca sotto una tettoia); casetta degli spogliatoi col tetto di tegole; tetto della tribuna che
  sale verso il campo coi colori di casa; tribune meno buie di notte. In vista di gioco 141 chiamate e 157 mila
  triangoli.
- **Presentazione dello stadio, fatta** (richiesta di Alex): prima del calcio d'inizio la telecamera fa un giro di 6
  secondi, da fuori (2 s), dentro lungo la tribuna (2,4 s), poi scende al suo posto di gioco (1,6 s); solo allora
  arrivano «Calcio d'inizio» e il fischio. Si salta toccando lo schermo o con un tasto, dopo mezzo secondo. Valori in
  `PRESENTA` e in `STADI.tipi.*.giro` (`src/config.js`), codice in `iniziaPresenta`, `cameraPresenta`, `finePresenta`
  (`src/game.js`). Parte solo dalla partita avviata dall'interfaccia: con un seme fisso (`prova`) e con `&alto` non
  c'è, così le prove restano uguali. Scelte provvisorie, da confermare con Alex: a ogni partita, senza scritte, non
  alla ripresa del secondo tempo (Alex il 24/11: «scegli tu»). Nel grande il primo sguardo è dall'alto, dentro la
  conca, come ha chiesto Alex: da più lontano la foschia lo sbiadisce (la nebbia di giorno parte a 130 m).
- **Stadio nei replay dei gol**: il replay basso di lato lo mostrava già; quello da dietro la porta è stato abbassato e
  allargato (`RIVEDI.porta`), così sopra la porta resta la tribuna di fronte invece della sola erba.
- Monte Titano sullo sfondo del grande: resta com'è, Alex non lo vuole più in vista (25/11).
- I riflessi dell'ambiente di notte (`src/grafica/resa.js`) usano ancora i fari dello stadio costruito all'avvio.

## Prova di Alex su iPhone (21/11): punti in ordine
- 1 e 2 FATTI (PR #82): niente gioco girato a forza, schermata «Ruota il telefono», tastiera e aree sicure, barra di stato
  nascosta (l'app va tolta e rimessa nella Home), levetta che non resta incastrata.
- 3 e 4 FATTI: velocità di partenza di Alex (`VELOCITA`, `CORPO` in `src/config.js`), girare costa velocità in proporzione
  all'angolo (`spingi` in `src/fisica/corpo.js`), stime del computer adattate (`svolta` in `src/game.js`), velocità nel
  riquadro `?debug`. 32 partite: gol da 2,22 a 1,66, tiri da 9,34 a 6,84, 0 anomalie: da ritarare, vedi `docs/dls-gameplay.md`.
- 5 FATTO: tocchi più lunghi col passo (palla tra 0,6 e 0,8 m), guinzaglio a 1,5 m (`COND`), disegno con l'avanzo di tempo
  (`avanzo` in `src/game.js`). 32 partite: gol 1,75, tiri 5,88, 0 anomalie.
- 6, 7, 8 FATTI: `CAMERA.fascia` (pallone tra 30% e 70% dell'altezza), `PRATO` (verde più pieno, strisce più
  contrastate, anelli a metà), pubblico smorzato e vario con tribune più scure (`src/grafica/spalti.js`),
  `GOLSEQ.riquadro` = 0 (provvisorio: Alex non ha scelto). Partite simulate identiche.
- Il punto 9 (giocatori MPFB2) era già fatto con la PR #63.
- Moduli nuovi FATTI: 4-3-1-2, 5-3-2, 4-1-4-1, 3-4-3 in `FORMS`; si provano con `MODULO=… node scripts/prove/partita.cjs`.
- Da fare: scenario del ponte (minuto e punteggio di partenza), poi tutorial e allenamenti; ritarare gol e tiri.

## Due sessioni insieme (dal 21/11)
- Questa sessione lavora sulla **partita** (campo, giocatori, IA, comandi). Un'altra lavora su **home, menu e sezioni**:
  il suo stato è in fondo a `docs/stato-lavori.md`, l'accordo tra le due in `docs/ponte-partita.md`.
- Ponte, passo 1 FATTO: `ponte.avviaPartita(richiesta)` in `src/ponte.js` e `src/game.js`, esito a fine partita con
  `allaFine(esito)`. Prova: `scripts/prove/ponte.cjs` (anche in CI). `gioca()` e `showEnd()` restano finché la home non passa di lì.
- Ponte, passi 3, 4 e 5 FATTI: energia iniziale, otto moduli in `FORMS` (i quattro nuovi li usa solo chi li chiede), scenario
  (`tipo: 'scenario'` con minuto, punteggio e chi batte; nell'esito `partenza`): `docs/ponte-partita.md` §8.2 e §8.3.
  Restano il passo 6 (tutorial, allenamento libero, punizioni, angoli) e i campi ignorati (`altezza`, `fuoriRuolo`,
  `rigorista`, `punizioni`, `angoli`, gol di tipo «angolo»).
- Le schermate della home ora sono in `src/casa/` (dell'altra sessione): non toccarle senza dirlo ad Alex.

## Decisioni recenti di Alex ancora valide
- "Merge fallo sempre tu": PR → controlli verdi + anteprima Vercel → squash merge → verifica produzione.
- Il gioco non è pubblico finché non lo dice lui (PR #114 dell'app non va unita).
- Somiglianza a Dream League solo nelle meccaniche. Alex ha fatto da sé un'analisi del pacchetto DLS e ha passato due
  documenti: si usano solo come lista di idee generiche; niente nomi, valori, file o altro reverse engineering da parte nostra.
  Non metterli nel repository.

## Attenzione
- `public/anim-gf.js` è a 747 KB (precaricato dal service worker): crescere con giudizio.
- Le modifiche solo grafiche cambiano comunque le partite a parità di seme (la posa delle mani entra nel gioco):
  confrontare medie su 16+ partite. Contrasti vinti oscillano tra 3 e 5 a gruppo di 8.
