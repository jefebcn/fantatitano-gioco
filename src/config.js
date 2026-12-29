/* I valori della home di Tre Torri (src/casa/nuova) e dell'apertura dei premi (src/casa/premio.js). I valori della
   partita stanno in tre-torri/sim/config.js. Per cambiare come si comporta la home si tocca solo questo file.
   (Il 15/12 se ne sono andati i valori del vecchio calcio 3D: vedi docs/archivio-partita-3d.md.) */

// L'apertura di un premio (src/casa/premio.js). Tempi in millesimi, rotazioni in gradi.
// breve (busta blu del giorno e delle sfide, busta argento del percorso premi) e lunga (busta oro di fine stagione)
// hanno gli stessi passi, con tempi diversi:
//   entra: la busta sale dal basso e rimbalza;
//   onde: le vibrazioni, una per coppia [quanto dura, fin dove ruota]; intanto la luce dorata dietro cresce fino ad
//     `alone` di opacità e la busta si ingrandisce di `cresce`; nella lunga ogni ondata è più ampia e più corta;
//   pausa: la busta si raddrizza e resta un attimo ferma prima di aprirsi;
//   strappo: il bordo in alto si stacca e vola via; lampo: quanto dura il lampo; via: in quanto sparisce la busta;
//   scintille: quante particelle partono col lampo.
// lunga.uno: i premi uno alla volta, grandi al centro: in quanto sale, quanto resta (un tocco passa al prossimo), in
//   quanto va via.
// scintilla: una particella: fin dove arriva (in parti dell'altezza dello schermo), quanto vive, quanto è grande in
//   punti, di quanto ricade alla fine (in parti dell'altezza).
// raggi: in quanto i raggi dietro la busta d'oro fanno un giro. riposo: la luce dorata che resta dietro ai premi.
// sale: in quanto sale ogni premio nell'elenco finale; tra: quanto dopo il precedente; riflesso: in quanto il riflesso
//   attraversa il premio. quanti (nella lunga): i premi mostrati uno alla volta al massimo, monete, diamanti e le carte
//   più rare. Gli altri si vedono tutti insieme nell'elenco, se no con tante carte non finiva più (27/12). guardia: nella breve un tocco qualsiasi chiude, ma solo dopo questo tempo (chi tocca due volte
//   per saltare non deve perdersi il premio). attesa: quanto si aspettano al massimo le immagini prima di partire.
// misure: altezza della busta, lato di un premio nell'elenco e lato del premio grande, in centesimi dell'altezza dello
//   schermo. Con più di `molti` premi (una busta piena di carte, Alex 17/12) l'elenco li mostra piccoli, di lato
//   `piccolo`.
// cassa (Alex 18/12): l'apertura di una cassa del negozio. Entra e si scuote come una busta (coi tempi della breve o
//   della lunga), poi il coperchio si apre: in `apre` la cassa chiusa lascia il posto a quella aperta, che si gonfia
//   di `gonfia`; poi le buste escono una dopo l'altra, a `tra` millesimi l'una dall'altra, salgono in `volo` fino a `alto` parti
//   dell'altezza dello schermo, a ventaglio largo `largo` parti della larghezza, girando fino a `gira` gradi, e
//   spariscono; la cassa va via in `via`. lato: quanto è grande la cassa, in centesimi dell'altezza dello schermo;
//   busta: quanto è alta una busta che esce, in centesimi dell'altezza.
export const PREMIO = {
  breve: { entra: 420, onde: [[70, 4], [70, -4], [70, 5], [70, -5], [60, 3], [60, 0]], alone: .75, cresce: .05, pausa: 0, strappo: 220, lampo: 320, via: 200, scintille: 16 },
  lunga: { entra: 620, onde: [[300, 3], [300, -3], [220, 0], [240, 6], [220, -6], [190, 8], [170, -9], [160, 10], [130, -11], [120, 12], [100, -13], [100, 14], [90, -14], [140, 15]], alone: 1, cresce: .12, pausa: 280, strappo: 260, lampo: 480, via: 220, scintille: 34, uno: { quanti: 8, sale: 460, resta: 950, via: 200 } },
  scintilla: { lancio: [.16, .5], dura: [520, 950], grande: [3, 8], cade: .07 },
  raggi: 16000, riposo: .34,
  sale: 420, tra: 150, riflesso: 620, guardia: 500, attesa: 1200,
  misure: { busta: 56, premio: 25, uno: 44, piccolo: 10, molti: 4 },
  cassa: { apre: 260, gonfia: .12, tra: 120, volo: 720, alto: .3, largo: .55, gira: 24, via: 280, lato: 46, busta: 16 },
};

// ---------- La home di Fantatitano Tre Torri (src/casa/nuova, docs/nuovo-gioco/home.md, Alex 12/12) ----------
// Le carte, i loro numeri e il mazzo iniziale non stanno qui: la home li legge dal file della partita
// (tre-torri/sim/config.js). Qui solo quello che decide la home. Tutti numeri di partenza, da ritoccare provando.
// inizio: con cosa parte chi apre il gioco la prima volta (monete, diamanti, coppe).
// coppe: quante se ne prendono vincendo e se ne perdono perdendo; il pareggio non ne muove. Sotto la soglia dell'arena
//   raggiunta non si scende. monete: quante ne dà la partita, per esito.
// arene: nome, coppe da cui comincia, livello del bot che si incontra, figura dello sfondo dietro il plastico,
//   banner l'illustrazione dell'arena per Premi, cammino e modalità (fatta con Higgsfield il 16/12). I nomi sono quelli del
//   documento di progetto, paragrafo 10. Le soglie sono una prima prova.
// esperienza: i punti di ogni partita per esito e quanti punti servono per ogni livello del giocatore. Il livello delle
//   torri in partita è quello del giocatore, fino a LIVELLI_TORRI.massimo (Alex, 26/12: le torri salgono con gli XP).
//   Le soglie contano anche gli XP delle missioni e tengono le torri al passo delle carte del mazzo (27/12).
// posti: quante buste si tengono in attesa. giro: l'ordine fisso delle buste vinte, che poi ricomincia.
// buste: le ore per aprirla, le monete e i diamanti dal minimo al massimo (le monete crescono con l'arena di perArena,
//   0,15 vuol dire il 15% in più a ogni arena). figura: l'illustrazione; apertura: quella del premio di
//   src/casa/premio.js (giorno per la blu, percorso per l'argento, stagione per l'oro con l'apertura lunga).
// diamantiOra: ogni quanti minuti che mancano si spende un diamante per aprire subito una busta.
// mazzi: quanti mazzi si possono tenere pronti.
// ricerca: la ricerca dell'avversario, dal 15/12 con la sala sul server (DIRETTA in tre-torri/sim/config.js) e se nessuno
//   arriva col bot. attesa: quanti millesimi dura almeno prima del bot, dal minimo al massimo; vs: quanti millesimi
//   resta la schermata col nome dell'avversario prima della partita; massimo: dopo quanti millesimi senza risposta
//   dalla sala si va col bot lo stesso; scarto: di quante coppe al massimo quelle mostrate del bot si allontanano
//   dalle proprie (il bot non si dichiara, Alex 15/12).
// plastico: l'arena 3D al centro di Gioca, con sopra i giocatori del mazzo (vedi sotto).
// primo: le prime partite di chi comincia si giocano contro il bot «primo», molto gentile (tre-torri/sim/config.js),
//   finché non vince la prima volta e al massimo per `partite` partite; poi arriva il bot dell'arena.
// partita: l'indirizzo della partita e quello a cui torna, a partire dalla cartella del gioco (la radice del sito, o
//   /gioco/ dentro Fantatitano).
export const HOME_NUOVA = {
  inizio: { monete: 500, diamanti: 60, coppe: 0 },
  coppe: { vittoria: 30, sconfitta: 25 },
  monete: { vittoria: 20, pareggio: 8, sconfitta: 3 },
  arene: [
    { nome: 'Il Campetto', da: 0, bot: 'facile', figura: 'stadio-alto', banner: 'arena-campetto' },
    { nome: 'Stadio di Borgo', da: 400, bot: 'medio', figura: 'sfondo-sfida', banner: 'arena-borgo' },
    { nome: 'Stadio del Titano', da: 1000, bot: 'difficile', figura: 'stadio-alto', banner: 'arena-titano' },
  ],
  esperienza: { vittoria: 10, pareggio: 6, sconfitta: 4, livelli: [0, 20, 150, 500, 1200, 2200, 4500, 8000, 14000, 22000, 32000, 45000, 60000] },
  primo: { partite: 3 },
  /* Le missioni (Alex, 26/12), nella sezione Eventi: tre al giorno e tre alla settimana, uguali per tutti. Il giorno
     cambia a mezzanotte e la settimana il lunedì, nell'ora di «fuso». giri: le terne, una per giorno (o settimana), in
     fila e poi da capo. cosa: partite (finite, senza arrendersi), vittorie, corone, buste (aperte dai posti, non quelle
     comprate), livelli (carte salite di livello); quante: quanto serve. premio: quello di ogni missione; tutte: la
     busta, aperta subito, per chi le fa tutte e tre. Le amichevoli non contano. Un premio non preso scade con le
     sue missioni. ogni: ogni quanti millesimi la pagina aggiorna quanto manca. */
  missioni: {
    fuso: 'Europe/Rome', ogni: 30000,
    giorno: {
      premio: { monete: 40, diamanti: 0, xp: 10 }, tutte: 'blu',
      giri: [
        [{ cosa: 'partite', quante: 3 }, { cosa: 'vittorie', quante: 1 }, { cosa: 'corone', quante: 3 }],
        [{ cosa: 'partite', quante: 3 }, { cosa: 'corone', quante: 4 }, { cosa: 'buste', quante: 1 }],
        [{ cosa: 'partite', quante: 4 }, { cosa: 'vittorie', quante: 2 }, { cosa: 'buste', quante: 1 }],
        [{ cosa: 'partite', quante: 3 }, { cosa: 'vittorie', quante: 2 }, { cosa: 'corone', quante: 5 }],
      ],
    },
    settimana: {
      premio: { monete: 200, diamanti: 5, xp: 40 }, tutte: 'oro',
      giri: [
        [{ cosa: 'partite', quante: 20 }, { cosa: 'vittorie', quante: 8 }, { cosa: 'corone', quante: 25 }],
        [{ cosa: 'partite', quante: 20 }, { cosa: 'buste', quante: 8 }, { cosa: 'livelli', quante: 3 }],
        [{ cosa: 'vittorie', quante: 10 }, { cosa: 'corone', quante: 30 }, { cosa: 'livelli', quante: 3 }],
      ],
    },
  },
  posti: 4,
  giro: ['blu', 'blu', 'argento', 'blu', 'blu', 'argento', 'blu', 'oro', 'blu', 'argento', 'blu', 'blu', 'argento', 'blu', 'oro'],
  buste: {
    blu: { ore: 3, monete: [30, 50], diamanti: [0, 1], carte: 5, figura: 'busta-giorno', apertura: 'giorno' },
    argento: { ore: 8, monete: [90, 130], diamanti: [1, 3], carte: 15, figura: 'busta-percorso', apertura: 'percorso' },
    oro: { ore: 12, monete: [250, 350], diamanti: [3, 6], carte: 40, figura: 'busta-stagione', apertura: 'stagione' },
  },
  /* La collezione (Alex, 17/12): ogni carta ha un livello e le copie trovate nelle buste. Per salire al livello n+1
     servono carte[rarità][n-1] copie e monete[n-1] monete (il primo valore porta dal livello 1 al 2). Più una carta è
     rara, meno copie servono (27/12): così anche epiche e leggendarie arrivano al 14, in un tempo simile alle altre.
     Il tetto è LIVELLI_CARTE.massimo (tre-torri/sim/config.js): 13 passi, dal livello 1 al 14 (Alex, 26/12).
     rarita: quanto spesso esce ogni rarità in una busta (pesi). */
  livelli: {
    carte: {
      comune: [2, 4, 8, 15, 25, 40, 60, 90, 130, 180, 250, 350, 500],
      rara: [1, 2, 4, 6, 10, 16, 24, 36, 50, 70, 100, 140, 200],
      epica: [1, 1, 2, 3, 4, 6, 9, 14, 20, 28, 38, 52, 75],
      leggendaria: [1, 1, 1, 1, 2, 2, 3, 4, 6, 8, 11, 15, 20],
    },
    monete: [10, 25, 50, 100, 200, 400, 800, 1500, 3000, 5000, 8000, 12000, 20000],
  },
  rarita: { comune: 70, rara: 22, epica: 7, leggendaria: 1 },
  /* Il mercato (Alex, 28/12), in cima a Premi: ogni giorno un regalo di monete e «offerte» carte da comprare con le
     monete, ognuna una volta sola. Cambia a mezzanotte, come le missioni del giorno, ed è lo stesso per tutti: ognuno
     ne vede solo le carte che può già avere, tra quelle vendibili delle casse. gratis: le monete regalate; pesi: quanto
     spesso arriva ogni rarità; per rarità quante copie si comprano insieme e quante monete costano. Prezzi simulati su
     sei mesi di gioco: chi compra le copie che gli mancano sale prima nei primi mesi, chi compra tutto resta indietro,
     perché più avanti sono le monete a mancare. */
  mercato: {
    offerte: 5, gratis: 50,
    pesi: { comune: 6, rara: 5, epica: 3, leggendaria: 1 },
    quante: { comune: 10, rara: 4, epica: 1, leggendaria: 1 },
    prezzo: { comune: 60, rara: 80, epica: 80, leggendaria: 400 },
  },
  /* Le casse del negozio (Alex, 17/12), a pagamento con Apple e Google: ognuna è un gruppo di buste aperte subito.
     prodotto: l'ID del prodotto consumabile, uguale su App Store e Google Play; prezzo: quello italiano, mostrato solo
     se lo store non risponde (il prezzo vero, nella valuta e con le tasse di chi compra, lo dice lo store; Alex 18/12:
     2,39 / 5,99 / 11,99 € in Italia, 1,99 / 4,99 / 9,99 € a San Marino); epica: almeno un'epica (o meglio) sicura.
     figura: la cassa aperta (nel negozio); chiusa: la stessa cassa chiusa, che nell'apertura si scuote e si apre. Dentro ci sono solo le carte vendibili: carteBase (le carte senza persone) più i giocatori veri
     col consenso commerciale, letti dal server (supabase/010); mai le carte ancora chiuse dal cammino.
     Le casse a pagamento non hanno un tetto al giorno (Alex 18/12): si comprano quante si vuole, anche la stessa di fila.
     google (PR 3c, Alex 18/12): l'app Android (TWA fatta con PWABuilder, Google Play Billing attivo dalla versione
     2): pacchetto; metodo: quello della Digital Goods API e della Payment Request nell'app; api, tokenUri e scope:
     dove il server chiede a Google se l'acquisto è pagato (Play Developer API, con l'account di servizio). */
  casse: {
    piccola: { prodotto: 'tretorri.cassa.piccola', prezzo: '2,39 €', buste: ['argento', 'argento', 'argento'], figura: 'cassa-piccola', chiusa: 'cassa-piccola-chiusa' },
    media: { prodotto: 'tretorri.cassa.media', prezzo: '5,99 €', buste: ['oro', 'oro', 'argento', 'argento'], figura: 'cassa-media', chiusa: 'cassa-media-chiusa' },
    grande: { prodotto: 'tretorri.cassa.grande', prezzo: '11,99 €', buste: ['oro', 'oro', 'oro', 'oro', 'oro'], epica: true, figura: 'cassa-grande', chiusa: 'cassa-grande-chiusa' },
  },
  negozio: {
    carteBase: ['tito', 'rovesciata', 'contropiede', 'fallo', 'curva', 'pullman'],
    /* prezzi: quante volte si chiedono i prezzi allo store se non risponde, e quanti millesimi tra una volta e l'altra.
       ricevute: per quanti millesimi il telefono tiene la ricevuta di un acquisto non ancora consumato, per rimandarla
       al server a ogni ingresso, e quante al massimo (Alex 18/12: dopo una cassa non se ne poteva comprare un'altra). */
    prezzi: { tentativi: 3, attesa: 1500 },
    ricevute: { tieni: 7 * 86400000, massimo: 10 },
    google: {
      pacchetto: 'app.fantatitano.site', metodo: 'https://play.google.com/billing',
      api: 'https://androidpublisher.googleapis.com/androidpublisher/v3', tokenUri: 'https://oauth2.googleapis.com/token',
      scope: 'https://www.googleapis.com/auth/androidpublisher',
    },
    /* apple (Alex 18/12, versione 1.3 dell'app iOS): acquisti con StoreKit 2 dal guscio nativo (plugin AcquistiApple
       nel repository dell'app). Il server controlla ogni transazione con l'App Store Server API prima di consegnare:
       bundle dell'app, api e sandbox (prima si chiede alla produzione, se Apple non conosce la transazione alla
       sandbox, dove comprano i tester e la revisione), aud e durata (secondi, Apple vuole al massimo un'ora) del permesso firmato. Le chiavi (Issuer ID, Key ID e il
       file .p8 della chiave «Acquisti in-app») stanno solo nei segreti di Supabase: APPLE_IAP_ISSUER_ID,
       APPLE_IAP_KEY_ID e APPLE_IAP_CHIAVE. */
    apple: {
      bundle: 'site.fantatitano.app', api: 'https://api.storekit.itunes.apple.com', sandbox: 'https://api.storekit-sandbox.itunes.apple.com',
      aud: 'appstoreconnect-v1', durata: 1200,
    },
    /* incassi (Alex, 19/12): quota è la parte di ogni acquisto vero che va ai giocatori e all'Associazione
       Sammarinese Calciatori, in percentuale del prezzo pagato da chi compra. Il server la scrive su ogni acquisto
       al momento della consegna, così cambiarla non tocca gli acquisti già fatti. listino: il prezzo in centesimi
       per paese, solo per Google, che non dice quanto è stato pagato; Apple lo dice e si usa quello. */
    incassi: {
      quota: 10,
      listino: {
        IT: { valuta: 'EUR', piccola: 239, media: 599, grande: 1199 },
        SM: { valuta: 'EUR', piccola: 199, media: 499, grande: 999 },
      },
    },
    /* rimborsi (Alex, 28/12): il server chiede agli store quali acquisti sono stati rimborsati e toglie dal progresso
       quello che la cassa aveva dato (togliCassa in stato.js). ore: ogni quante ore al massimo si fa il giro, quando
       qualcuno apre la home; dal: contano solo gli acquisti fatti da qui in poi, quelli delle prove di dicembre restano
       come sono; giorni: per quanto si continua a chiedere di un acquisto dell'App Store; massimo: quanti acquisti
       dell'App Store si chiedono a ogni giro, prima quelli controllati da più tempo; pagine: quante pagine al massimo
       dell'elenco di Google, che da solo copre gli ultimi 30 giorni. A chi ha avuto il rimborso la home lo dice una
       volta sola per telefono. */
    rimborsi: { ore: 3, dal: '2026-12-29T00:00:00Z', giorni: 120, massimo: 30, pagine: 5 },
  },
  perArena: .15,
  diamantiOra: 10,
  mazzi: 3,
  /* daTrovare (Alex, 19/12): le carte che si usano solo dopo averne trovata almeno una copia in una cassa o in una
     busta; finché non c'è si vedono col lucchetto. Non sono nel cammino delle coppe. Liverani, la leggenda sul bolide. */
  daTrovare: ['liverani'],
  ricerca: { attesa: [3000, 5000], vs: 1800, massimo: 8000, scarto: 40 },
  /* Il plastico 3D al centro di Gioca (src/casa/nuova/vetrina3d.js): l'arena della partita in piccolo, su uno
     zoccolo, vista dall'alto come nelle schermate che Alex ha mandato il 13/12.
     angolo: inclinazione della telecamera sull'orizzonte (gradi); apertura: apertura verticale (gradi); margine:
     quanto spazio resta attorno al plastico (in parti di mezzo riquadro); fianchi: quanti punti in più restano liberi
     a destra e a sinistra, dove stanno le colonne di tondi; sopra: fin dove arrivano le torri (caselle),
     da tenere dentro il riquadro; ombre: lato della mappa delle ombre (punti); fps: quante volte al secondo si
     disegna (30 basta per i giocatori fermi che respirano e lascia il telefono libero di rispondere ai tocchi).
     zoccolo: quanto sporge oltre il campo ai lati, dietro e davanti (davanti c'è la piazza in festa), quanto è alto,
     lo spessore del filo d'oro sopra, i colori dei lati e del filo (caselle).
     posti: dove stanno i giocatori del mazzo, al massimo tanti quanti i posti, [x dal centro, z dal centro del campo
     verso chi guarda] in caselle; titoSu: a che quota vola Tito; esulta: per quanti millesimi esultano dopo GIOCA.
     grandezza: quanto i giocatori sono più grandi che in partita (lì dal 18/12 la statura è 2,6, qui restano a 3,2).
     vita: come vivono le figurine sul plastico. passo: velocità in caselle al secondo; raggio: quanto si allontanano
     dal posto (caselle, da-a); schiaccia: quanto si accorcia il giro verso e via da chi guarda; pausa: secondi fermi
     tra un movimento e l'altro (da-a); colpo: probabilità di fare il colpo a ogni fermata; respiro e gonfia: velocità
     e ampiezza del respiro da fermi. */
  plastico: {
    angolo: 52, apertura: 28, margine: 0.04, fianchi: 52, sopra: 4, ombre: 2048, fps: 30,
    zoccolo: { lati: 1.7, dietro: 1.4, davanti: 6.4, alto: 1.6, filo: 0.18, lato: '#232A5C', oro: '#FFD84D' },
    posti: [[0, 6.2], [-3.4, 7.4], [3.4, 7.4]], titoSu: 1.2, esulta: 1600, grandezza: 3.2 / 2.6,
    vita: { passo: 1.1, raggio: [0.8, 1.6], schiaccia: 0.6, pausa: [1.5, 4], colpo: 0.35, respiro: 2.2, gonfia: 0.015 },
  },
  partita: { indirizzo: 'tre-torri/', ritorno: 'nuova/' },
  /* La scheda della carta (piano, passo 3.5). vicino: fino a quale gittata (in millesimi di casella) la scheda scrive
     «Da vicino» invece delle caselle: chi colpisce a contatto ha 1000 o 1200. */
  carta: { vicino: 1500 },
  /* mazzo: dopo un cambio la riga «X entra al posto di Y · fiato medio prima → dopo» resta avviso millesimi (passo 3.6);
     manda: i mazzi vanno al server tanti millesimi dopo l'ultimo cambio */
  mazzo: { avviso: 4000, manda: 800 },
  /* schede: i tasti in basso (Alex, 13/12: «laggano»). Toccandone uno la pagina scorre fin lì in corsa millesimi
     (più passo per ogni sezione in più da attraversare, al massimo tetto), senza accendere le schede in mezzo. */
  schede: { corsa: 200, passo: 40, tetto: 320 },
  // caricamento: la schermata con Tito e la barra (src/casa/nuova/caricamento.js).
  //   passi: dove può arrivare la barra, su 100, quando sono pronti lo script, lo sfondo e il codice del plastico 3D.
  //   corsa: quanto è svelta la barra ad avvicinarsi alla meta; con 3 in un secondo fa il 95% della strada che manca.
  //   chiude: in quanti millesimi va a 100 quando tutto è pronto.
  //   sosta: quanti millesimi resta ancora ferma a 100% prima di sfumare (Alex, 17/12: «dura troppo poco», mezzo secondo in più).
  //   massimo: dopo quanti millesimi si entra anche se il plastico non è pronto. esce: millesimi della dissolvenza.
  caricamento: { passi: { app: 35, sfondo: 55, vetrina: 75 }, corsa: 3, chiude: 350, sosta: 500, massimo: 9000, esce: 400 },
  // cammino: la strada delle coppe aperta dalla tendina delle modalità. passo: una riga ogni tante coppe; oltre: fin
  // dove arriva sopra l'ultima arena; tendina: millesimi della tendina che risale chiudendosi.
  //   premi: i regali lungo la strada, decisi con Alex il 15/12. Ognuno vale una volta sola e si prende dal cammino
  //   quando le coppe più alte mai fatte arrivano a «coppe». Può dare monete, diamanti, una busta (si apre subito) e
  //   una carta. Le carte dei premi sono chiuse per chi comincia: oggi Fusco e Tito, e così entreranno i personaggi
  //   nuovi. Nella prima arena un premio ogni 50 coppe; dopo ogni 100, con circa un terzo in più per arena.
  cammino: {
    passo: 100, oltre: 400, tendina: 220,
    premi: [
      { coppe: 50, monete: 100 },
      { coppe: 100, busta: 'blu' },
      { coppe: 150, monete: 200 },
      { coppe: 200, busta: 'argento' },
      { coppe: 300, monete: 300, diamanti: 10 },
      { coppe: 400, busta: 'oro', carta: 'fusco' },
      { coppe: 500, monete: 350 },
      { coppe: 600, busta: 'argento' },
      { coppe: 700, monete: 400, diamanti: 15, carta: 'prandelli' },
      { coppe: 800, carta: 'tito' },
      { coppe: 900, monete: 500 },
      { coppe: 1000, busta: 'oro', diamanti: 20 },
      { coppe: 1100, monete: 550 },
      { coppe: 1200, busta: 'argento' },
      { coppe: 1300, monete: 700, diamanti: 25 },
      { coppe: 1400, busta: 'oro' },
    ],
  },
  // account: la copia del progresso sull'account Fantatitano (src/casa/nuova/account.js, supabase/003-tretorri-progressi.sql).
  //   indirizzo e chiave: quelli pubblici del progetto Supabase dell'app, gli stessi di src/cloud.js.
  //   sessione: dove l'app tiene l'accesso nel browser; se non c'è, lo script dell'account non si scarica nemmeno.
  //   ritardo: millesimi dopo l'ultimo cambio prima di salvare sull'account (più cambi di fila, un salvataggio solo).
  //   attesa: millesimi oltre i quali si lascia perdere l'account e si gioca con la copia del telefono.
  //   nome: quante lettere del nome dell'account si mostrano al massimo.
  /* fantasy: la striscia del fantasy in Gioca (passo 4.2, supabase/004-tretorri-fantasy.sql), solo con l'accesso
     dell'app. formazione e lega: dove porta il tocco su fantatitano.site, nella stessa finestra (Alex, 19/12: con una
     finestra nuova l'app Android apriva Chrome invece di restare in Fantatitano); casa: dove porta il tasto con la
     casetta in alto a sinistra, la home di Fantatitano;
     imminente: millesimi prima della scadenza da cui la formazione da fare si mostra in evidenza (prima resta la
     versione discreta col nome della lega); nome: lettere massime del nome della lega. */
  /* riservato: dentro Fantatitano (indirizzi sotto «percorso», cioè fantatitano.site/gioco/) il gioco lo apre solo il
     proprietario dell'app, con l'accesso fatto nell'app (Alex, 16/12: «chiuso da email e password, che in questo caso
     sarei io»). Gli altri vedono «Accesso riservato» e il tasto per «accesso», l'app. Il sito di prova su Vercel resta
     aperto per le prove. */
  riservato: { percorso: '/gioco/', accesso: 'https://fantatitano.site/' },
  /* inviti: il link che il proprietario manda agli amici per la beta (Alex, 17/12, supabase/011): indirizzo del gioco
     dentro Fantatitano, nome del parametro col codice, chiave del telefono dove il codice aspetta l'accesso, quanti
     inviti si vedono nell'elenco. Un invito vale una volta sola e 30 giorni (lo decide il database). */
  inviti: { indirizzo: 'https://fantatitano.site/gioco/', parametro: 'invito', chiave: 'tretorri.invito', elenco: 8 },
  /* amici: sfidare un amico dal gioco, senza link (Alex, 17/12, supabase/012). La home chiede ogni `ogni` millesimi
     se c'è una sfida per me (solo con la pagina in vista); la ricerca parte da `minimo` lettere, `attesa` millesimi
     dopo l'ultima battuta. funzione: quella che manda la notifica all'amico (supabase/funzioni/tretorri-avvisa), col
     testo `avviso` ({nome} è chi sfida) e il link della sfida, lo stesso del link mandato a mano; avvisoAttesa: per
     quanti millesimi al massimo si aspetta che la notifica parta prima di entrare nella stanza (indirizzo di
     `inviti`). presente: entro quanti millesimi dall'ultimo passaggio un amico è «in gioco ora»; segno: ogni quanti
     millesimi la home riguarda le richieste ricevute, per il numerino sul tasto Amico (Alex, 19/12). */
  amici: { presente: 5 * 60000, segno: 60000, ogni: 8000, minimo: 2, attesa: 350, funzione: 'tretorri-avvisa', avvisoAttesa: 3000, avviso: { titolo: 'Titan Deck', corpo: '{nome} ti sfida! Tocca per giocare' } },
  /* squadra: i gruppi di giocatori del genere, col nome Squadra (Alex 18/12, supabase/013). massimo giocatori per
     squadra; nome (lettere minime e massime) e frase (massime) di chi la crea; coppe: le scelte per le coppe minime
     per entrare; forme e colori dello stemma (disegnati da noi, niente stemmi veri). Questi numeri valgono anche nel
     database (013): se cambiano qui vanno cambiati anche lì, e scripts/prove/squadra-numeri.mjs lo controlla.
     online: per quanti millesimi dall'ultima volta un compagno si dice «online»; la ricerca parte da `minimo`
     lettere, `attesa` millesimi dopo l'ultima battuta. */
  squadra: {
    massimo: 30, nome: [3, 20], frase: 80, coppe: [0, 100, 300, 600, 1000, 2000, 4000],
    forme: ['scudo', 'tondo', 'rombo', 'esagono', 'stella', 'torre'],
    colori: ['#E53935', '#1E88E5', '#43A047', '#FDD835', '#8E24AA', '#FB8C00', '#00ACC1', '#ECEFF1'],
    online: 10 * 60000, minimo: 2, attesa: 350,
  },
  fantasy: { formazione: 'https://fantatitano.site/#/rosa/formazione', lega: 'https://fantatitano.site/#/lega', casa: 'https://fantatitano.site/#/', imminente: 72 * 3600000, nome: 16 },
  // versione: il nome della versione del gioco, che parte con le segnalazioni dei tester (fase 5)
  versione: '0.5-beta',
  /* avvisi: gli avvisi dentro il gioco (passo 4.5, parte A). dura: quanti millesimi resta l'avviso breve in alto
     («La busta blu è pronta», uno solo anche se le buste sono più di una); ogni: ogni quanti millesimi il telefono
     segna l'ora in cui lo si guardava, per sapere al ritorno cosa è successo mentre si era via. */
  avvisi: { dura: 5000, ogni: 30000 },
  /* classifica: la classifica della lega nel tasto Classifica (passo 4.3, supabase/005-tretorri-classifica.sql), solo
     con l'accesso dell'app. righe: quanti se ne mostrano per lega (Alex, 16/12: i primi 50, poi la mia riga sotto un
     separatore se sono più giù); nome e testo: lettere massime del nome della lega e di squadra e allenatore;
     accedi: dove si fa l'accesso, che il gioco non chiede mai lui; leghe: dove si entra in una lega. */
  classifica: { righe: 50, nome: 16, testo: 24, accedi: 'https://fantatitano.site/', leghe: 'https://fantatitano.site/#/lega' },
  account: {
    indirizzo: 'https://nskgzpbcssnpfuxmbepa.supabase.co', chiave: 'sb_publishable_3ji0uoP5OW9LBzGhQ9QDSg_JoSJigHa',
    sessione: 'sb-nskgzpbcssnpfuxmbepa-auth-token', ritardo: 1500, attesa: 8000, nome: 18,
  },
};

/* I suoni base della beta (fase 5, Alex 16/12: solo effetti, niente musica; accesi di partenza, il tasto silenzioso
   dell'iPhone li spegne). Servono a home e partita (src/suoni.js); i file sono in public/suoni, fatti da
   scripts/suoni.mjs.
   cartella: dove stanno i file, dalla cartella principale del gioco (la home ci arriva con <base>, la partita da
   tre-torri/ aggiunge «../»);
   acceso: com'è l'audio la prima volta, finché chi gioca non lo cambia in Impostazioni;
   insieme: quanti suoni possono suonare nello stesso momento, gli altri si saltano;
   attesa: millesimi minimi tra due volte lo stesso effetto (nella mischia lo stesso colpo non fa la mitragliatrice);
   volume: il volume generale; effetti: il volume di ognuno (da 0 a 1); avversario: quanto più piano suonano le
   giocate dell'altro lato. */
export const SUONI = {
  cartella: 'suoni/',
  acceso: true,
  insieme: 6,
  attesa: 100,
  volume: 0.8,
  avversario: 0.6,
  effetti: {
    schiera: 0.7, colpo: 0.45, freccia: 0.4, torre: 0.6, crollo: 0.9, cura: 0.5,
    busta: 0.8, vittoria: 0.85, sconfitta: 0.75, tocco: 0.35, fischio: 0.4, 'fischio-fine': 0.5,
  },
};

/* Impostazioni (fase 5): la pagina col pulsante a ingranaggio in alto nella home. privacy e termini: le pagine di
   Fantatitano, che il gioco legge e mostra dentro un pannello (senza lasciare la pagina, la sessione resta); se non
   si riesce a leggerle si apre il collegamento. */
export const IMPOSTAZIONI = {
  privacy: 'https://fantatitano.site/privacy.html',
  termini: 'https://fantatitano.site/termini.html',
};

/* La classifica generale (Alex 17/12, supabase/007-tretorri-coppe.sql e supabase/funzioni/tretorri-partita): le coppe
   le scrive il server, che rigioca ogni partita contro il bot.
   primi: quanti se ne mostrano (più la tua riga se sei più giù); partiteGiorno: quante partite può aprire una persona
   in 24 ore (oltre, il server non ne dà altre: le partite si giocano ma non contano); funzione: il nome della
   funzione del server; attesa: millesimi massimi per la sua risposta. */
export const CLASSIFICA_GENERALE = {
  primi: 100,
  partiteGiorno: 300,
  funzione: 'tretorri-partita',
  attesa: 10000,
};
