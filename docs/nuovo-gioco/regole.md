# Il gioco nuovo: regole della partita (bozza 1, 12/12/2026)

> **Superata (12/12):** la fonte di verità ora è il documento di Alex `docs/tre-torri/progetto-fase1.md`
> (Fantatitano Tre Torri). Questa bozza resta solo come storia del prototipo su `/arena/`.

Richiesta di Alex (12/12): un gioco in **tempo reale contro un'altra persona**, in **verticale**, in **2D**, con partite
brevi, con le meccaniche generiche dei giochi di strategia a card con torri, ma con lo stile e i giocatori di Fantatitano.

Dal genere prendiamo **solo le meccaniche generiche**: arena divisa in due, carte da giocare con un'energia che si ricarica,
torri da abbattere, partite di 3 minuti. Il nome, i personaggi, la grafica, i suoni e le schermate sono nostri: non
copiamo niente di riconoscibile, né lo citiamo nel gioco.

Tutti i numeri qui sotto sono un **punto di partenza**: si ritoccano provando, e nel codice staranno tutti in un unico
file di configurazione.

---

## 1. Il nome (da decidere)

Niente parole che richiamino marchi altrui. Proposte:
- **Tre Torri**: le tre torri del Titano sono proprio quello che si difende in partita (vedi §3);
- **Arena del Titano**;
- **Titani in Campo**.

## 2. La partita in una riga

Due giocatori, uno contro l'altro. Ognuno ha un mazzo di 8 carte-calciatore e azioni. Le gioca nel campo per abbattere
le torri dell'altro e difendere le proprie. Dura 3 minuti. Vince chi abbatte più torri.

## 3. Il campo

- Schermo in **verticale**. La tua metà è sempre in basso, quella dell'avversario in alto.
- Il campo è una **griglia di 18 × 30 caselle**, divisa a metà dalla linea di centrocampo. Le unità si muovono lungo due
  **corsie**, sinistra e destra. Si passa dall'altra parte su due **ponti**: sono i due varchi nella linea di
  centrocampo.
- Ogni giocatore ha **tre torri**, come le tre torri del Monte Titano:
  - la **Guaita**, al centro e in fondo. È la principale: se cade, la partita finisce subito;
  - la **Cesta** e il **Montale**, a sinistra e a destra, davanti alla Guaita, una per corsia.
- Le torri tirano da sole sulle unità avversarie vicine. La Guaita si sveglia solo quando la colpiscono o cade una
  delle due torri laterali.

| Torre | Vita | Danno a colpo | Colpi al secondo | Gittata |
|---|---|---|---|---|
| Cesta, Montale | 1.400 | 50 | 1,2 | 7 caselle |
| Guaita | 2.400 | 60 | 1 | 7 caselle |

## 4. L'energia: il «fiato»

- Si parte con **5** di fiato, il massimo è **10**.
- Si ricarica di **1 ogni 2,8 secondi**. Nell'ultimo minuto e nei supplementari va il **doppio più veloce**.
- Ogni carta costa da **1 a 8** di fiato. Se non ne hai abbastanza, la carta resta grigia.
- Con il fiato pieno la ricarica si ferma: tenerlo al massimo è uno spreco. Il gioco mostra la barra lampeggiante.

## 5. Le carte e il mazzo

- Il mazzo ha **8 carte**. In mano ne hai **4**, più la prossima in vista.
- Quando giochi una carta, al suo posto entra la prossima. La carta giocata va in fondo al mazzo e torna dopo le altre.
- Un calciatore si mette **solo nella tua metà**; un'azione si mette dove vuoi.
- Una carta compare **un secondo dopo** che l'hai messa (si vede un'ombra), così l'avversario può reagire.

### I calciatori (unità)

Il ruolo dà il tipo di unità. I colori sono quelli dei ruoli nell'app: **P** oro, **D** verde, **C** azzurro, **A** rosso.

| Ruolo | Cosa fa | Fiato | Vita | Danno | Velocità | Bersaglio |
|---|---|---|---|---|---|---|
| **Attaccante** (A) | va dritto sulle torri, ignora le unità | 4 | 900 | 160 | veloce | solo torri |
| **Ala** (A) | veloce, colpisce tutto quello che incontra | 3 | 550 | 90 | molto veloce | tutto |
| **Centrocampista** (C) | colpisce anche da lontano (tiro da 5 caselle) | 3 | 500 | 110 | media | tutto |
| **Difensore** (D) | lento e resistente, contrasta chi passa | 4 | 1.600 | 70 | lenta | solo unità |
| **Coppia di terzini** (D) | due difensori leggeri insieme | 3 | 2 × 600 | 60 | media | solo unità |
| **Portiere** (P) | resta fermo dove lo metti per 30 s e para i tiri: attira gli attaccanti | 4 | 1.300 | 0 | ferma | — |

### Le azioni (carte senza unità)

| Azione | Cosa fa | Fiato |
|---|---|---|
| **Tiro da fuori** | colpisce un'area di 2,5 caselle: 300 alle unità, 120 alle torri | 3 |
| **Fuorigioco** | blocca le unità avversarie in un'area per 2 secondi | 2 |
| **Contropiede** | per 6 secondi le tue unità in un'area corrono il doppio | 3 |
| **Barriera** | un muro di 3 caselle per 8 secondi: blocca la strada | 2 |
| **Cartellino rosso** | toglie dal campo una sola unità avversaria con meno di 600 di vita | 5 |

All'inizio bastano **12-15 carte in tutto**; se ne aggiungono altre quando il gioco funziona.

### I calciatori veri e il Voto Titano

- Ogni carta-calciatore ha il **nome di un giocatore vero** del campionato del Titano, con il suo ruolo. I dati vengono
  dall'app, mai inventati. Niente foto: un disegno inventato nello stile di Fantatitano.
- **La forma della settimana**: il Voto Titano dell'ultima giornata cambia la carta **al massimo del 10%**, in più o in
  meno (vita e danno). Chi ha giocato bene domenica è più forte fino alla giornata dopo. Il limite basso serve a non
  rovinare l'equilibrio: vince ancora chi gioca meglio, non chi ha le carte giuste.
- Due carte dello stesso ruolo si comportano uguali; a cambiare sono solo la forma e il livello (§8).

## 6. Come si muovono e si colpiscono

- Ogni unità va verso il **bersaglio più vicino** che può colpire, nella sua corsia. Se non c'è niente, va verso la
  torre avversaria della corsia, attraversando il ponte.
- Le unità si spingono un po' tra loro e non si sovrappongono.
- La partita va a **10 passi al secondo** (un passo ogni 100 ms), uguale sul server e sui telefoni (§9).

## 7. Durata e come si vince

- **3 minuti**. Nell'ultimo minuto il fiato va doppio.
- Ogni torre abbattuta vale una **corona**. Chi abbatte la Guaita vince subito, con 3 corone.
- A fine tempo vince chi ha più corone.
- In parità: **1 minuto di supplementari** a fiato doppio, e vince chi abbatte la prima torre.
- Ancora in parità: vince chi ha la torre più danneggiata dell'altro (meno vita in percentuale); se sono uguali, pareggio.
- Ci si può **arrendere**: vale come una sconfitta per 3 corone.

## 8. Dopo la partita: trofei e progressi

- Vincere dà **+30 trofei**, perdere ne toglie **25**. I trofei decidono gli avversari: si gioca contro chi ne ha più o
  meno quanti te.
- Le **arene** sono i campi del campionato, una ogni tot trofei (da decidere: quali campi e quanti trofei).
- Le carte salgono di **livello** con le copie e le monete: più vita e danno, ma di poco, e contro avversari dello stesso
  livello.
- Niente si compra con soldi veri: monete e diamanti si guadagnano solo giocando (regola di Alex). Niente forzieri a
  sorpresa a pagamento.

## 9. Il tempo reale sul server

- Le partite girano su **Cloudflare** (Durable Objects): un piccolo processo per partita, che si accende quando due
  giocatori entrano e si spegne alla fine. Con pochi giocatori costa da 0 a circa 5 $ al mese. Account a nome di Alex.
- **Decide il server**: il telefono manda solo «carta X nella casella (x, y)», il server controlla che sia possibile
  (fiato, metà campo, carta in mano), fa il passo di gioco e manda a tutti e due lo stato. Così non si bara.
- **Le stesse regole, un solo codice**: la partita è scritta una volta, in un file che gira uguale sul server, sul
  telefono (per disegnare senza scatti tra un passo e l'altro) e per l'avversario computer.
- **Ricerca dell'avversario**: si cercano due giocatori con trofei simili. Se dopo **15 secondi** non c'è nessuno, si
  gioca contro il computer, e lo si dice chiaramente. Con pochi utenti all'inizio capiterà spesso.
- **Rete persa**: la partita continua per 20 secondi, le torri si difendono da sole. Chi rientra riprende da dove è;
  chi non rientra perde.
- **Account, mazzi, trofei e risultati** stanno su Supabase, prima su un progetto di prova. Mai sul progetto dell'app
  pubblicata prima dei controlli di sicurezza.
- Il sito resta su **Vercel**, come oggi.

## 10. Lo stile (dall'app Fantatitano)

**Obiettivo finale (Alex, 12/12)**: una resa di qualità (vista, personaggi 3D, animazioni, schermo ordinato) nello
stile di Fantatitano. Alex ha mandato due schermate di riferimento di un altro gioco: non vanno nel repository e
non si cita il gioco.
Cosa si vede:
- arena vista dall'alto e un po' di lato, con telecamera fissa;
- torri e personaggi in 3D con ombre;
- corsie che collegano ponti e torri;
- in alto il nome dell'avversario e il tempo in un riquadro;
- sul bordo destro le corone;
- in basso le 4 carte con il costo, la prossima carta a sinistra e la barra dell'energia sotto.

Si prende l'idea di resa, mai disegni, impaginazione, icone, nomi o personaggi di altri giochi.

**Come ci si arriva (scelta di Alex, 12/12)**:
- le regole restano in 2D;
- il disegno è in 3D con telecamera fissa;
- si riusano i calciatori 3D del progetto, con le divise e le animazioni;
- le torri del Monte Titano sono modellate apposta;
- il campo è da calcio.

- **Colori**: nero inchiostro `#0A0A0C`, lime `#D9F51F`, viola `#4B06FC`, bianco; i colori dei ruoli dell'app (P oro,
  D verde, C azzurro, A rosso). La tua metà ha il lime, quella dell'avversario il viola.
- **Caratteri**: Anton per i titoli grandi e i numeri del tempo, Montserrat per i testi.
- **Logo**: solo il file originale (corona viola e scritta), mai modificato e mai sulle divise.
- **Tito**, il draghetto viola, presenta le partite e le ricompense.
- Calciatori disegnati in 2D, visti dall'alto e un po' di lato, con volti inventati; niente marchi o maglie vere.

## 11. In che ordine si costruisce

1. **Prototipo contro il computer**, sul telefono, senza server: campo, torri, fiato, 6 carte. Serve a capire se è
   divertente.
2. **Server su Cloudflare**: partita tra due telefoni, con l'avversario computer se non c'è nessuno.
3. **Account e mazzo** su Supabase di prova, trofei, prime arene.
4. **Carte coi giocatori veri** e la forma dal Voto Titano.
5. Grafica rifinita, suoni, Tito, poi la prova con un gruppo di amici prima del lancio.

## Domande per Alex

1. Il nome (§1).
2. Le torri come le tre torri del Titano (Guaita, Cesta, Montale): ti piace?
3. I giocatori veri sono quelli del campionato del Titano (anche futsal, Malta, Gibilterra) o di più campionati?
4. Le arene: quali campi del campionato?
