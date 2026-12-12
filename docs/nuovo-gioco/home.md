# Il gioco nuovo: la home (bozza 1, 12/12/2026)

Richiesta di Alex (12/12): la home del gioco nuovo strutturata come quella di Clash Royale. Ci sono il mazzo, la schermata
centrale con il tasto per cercare la partita, 5 o 6 sezioni in basso tra cui navigare, i bauli che si aprono a tempo, le
leghe, i trofei e le classifiche con gli amici e quella globale.

Divisione del lavoro (Alex, 12/12): la **chat della home** fa la home e tutte le sezioni; la **chat della partita** fa
solo il meccanismo della partita (`docs/nuovo-gioco/regole.md`). Si scambiano la richiesta di partita e il risultato
(§9).

Da Clash Royale prendiamo **solo la struttura e le meccaniche**. Nomi, disegni, colori, suoni e personaggi sono di
Fantatitano. Niente si compra con soldi veri: monete e diamanti si guadagnano solo giocando (regola di Alex).

Tutti i numeri sono un punto di partenza. Nel codice staranno in `src/config.js`.

### Come deve venire alla fine (Alex, 12/12)

Alex ha mandato due schermate di Clash Royale come esempio di **impostazione**: la schermata d'ingresso e il Mazzo. Le
rifacciamo con disegni, nomi e colori di Fantatitano. Dalle schermate non si copia niente: niente personaggi, niente
logo, niente stemma, niente immagini.

**Schermata d'ingresso (verticale)**
- Lo schermo è diviso in due metà da un lampo: a sinistra il blu, a destra il rosso. Sono le due squadre che si sfidano.
- In alto c'è il logo del gioco, grande, con lo stemma accanto.
- Su ogni metà ci sono i personaggi del gioco: in primo piano il «capitano» di ogni parte, sotto le carte più famose.
  Da noi sono i calciatori FTG 27 e Tito, disegnati nello stile Fantatitano.
- In basso, al centro, c'è la coppa d'oro grande dove si incontrano le due metà.
- Poi si apre la home sulla sezione Gioca.

**Mazzo**
- In alto c'è la fila dei mazzi (1, 2, 3, 4, 5), con il mazzo attivo dorato e più grande. Accanto ci sono i tasti per
  scambiare una carta e per aprire la collezione.
- Le 8 carte stanno in due file da 4. Ognuna mostra:
  - il fiato in una goccia in alto a sinistra;
  - il disegno;
  - il livello scritto sotto;
  - una barra con le copie (per esempio 8 su 20) e una freccia quando si può migliorare.
- Il bordo della carta cambia con la rarità; le carte speciali hanno il bordo che brilla.
- Sotto le carte ci sono il **fiato medio** e un tasto per le statistiche.
- Più in basso si vedono **le torri** con il loro livello, e il «capitano» sopra la torre grande. Da noi sono Guaita,
  Cesta e Montale (regole.md).
- La barra delle sezioni è in basso, con la sezione attiva più larga e il suo nome scritto.

---

## 1. Lo schermo

- **In verticale**, come la partita. Le misure di prova diventano 375 × 667, 390 × 844 e 430 × 932 (gli stessi iPhone di
  prima, girati).
- **In alto, sempre visibili**: il proprio nome con il livello, i trofei, le monete e i diamanti. Toccando monete o
  diamanti si va alla parte del negozio dove si guadagnano.
- **In basso, la barra delle sezioni**: 5 tasti con icona **e nome scritto**. Quello centrale, Gioca, è più grande. Si
  passa da una sezione all'altra anche scorrendo col dito a destra e a sinistra, come in Clash Royale.

| Posto | Sezione | Cosa c'è |
|---|---|---|
| 1 | **Negozio** | offerte del giorno, buste e monete in cambio di diamanti guadagnati giocando |
| 2 | **Mazzo** | il mazzo da 8 carte, i mazzi salvati, la collezione, le carte da far salire di livello |
| 3 | **Gioca** (al centro, si apre qui) | l'arena, i trofei, il tasto «Battaglia», i 4 posti delle buste |
| 4 | **Amici** | gli amici, la sfida a un amico, il codice per farsi aggiungere |
| 5 | **Classifiche** | lega, amici, San Marino, mondo |

Una sesta sezione, **Eventi** (sfide a tempo con regole speciali, per esempio «solo carte da 3 di fiato»), si aggiunge
quando la partita funziona bene.

## 2. Gioca (la schermata centrale)

Dall'alto in basso:
1. **L'arena in cui sei** (nome e disegno dello stadio) con i trofei e la barra fino all'arena successiva. Toccandola si
   apre il **percorso dei trofei** (§5).
2. **Il tasto «Battaglia»**, grande, al centro. Apre la ricerca dell'avversario: si vede il proprio mazzo e un conto alla
   rovescia. Dopo 15 secondi senza nessuno si gioca contro il computer, e lo si dice chiaramente (regole.md §9).
3. **Sotto**, un tasto più piccolo: «Sfida un amico».
4. **I 4 posti delle buste** (§3) e, sopra, la **busta delle corone** con il conto (per esempio 6 su 10).

## 3. Le buste a tempo (i «bauli»)

Al posto dei bauli usiamo le **buste**, che nel gioco ci sono già (`src/casa/premio.js`): stessa animazione di
apertura, stessi colori.

- **Vincendo** una partita si prende una busta, se c'è un posto libero. I posti sono **4**; con i posti pieni la
  vittoria dà solo trofei e monete, e il gioco lo dice prima.
- Si apre **una busta alla volta**: si tocca, parte il tempo, alla fine si apre. Intanto le altre aspettano.
- Il tempo si può accorciare con i **diamanti**, che si guadagnano solo giocando.

| Busta | Quanto capita | Tempo per aprirla | Cosa c'è (di massima) |
|---|---|---|---|
| **Blu** | spesso | 3 ore | poche carte comuni, monete |
| **Argento** | a volte | 8 ore | più carte, una rara sicura |
| **Oro** | di rado | 12 ore | molte carte, monete, a volte una epica |
| **Busta delle corone** | ogni 10 corone in 24 ore | si apre subito | carte e monete |

- L'ordine delle buste segue un giro fisso, non un tiro di dadi a ogni vittoria: chi gioca molto sa cosa gli arriva, e
  nessuno resta senza buste buone per sfortuna.
- Il contenuto di ogni busta si vede prima di aprirla («da 12 a 15 carte, 1 rara sicura»).

## 4. Il Mazzo

- **8 carte** in due file da 4. Sopra c'è il **fiato medio** del mazzo (per esempio 3,4).
- **5 mazzi** salvabili, in fila in cima, che si cambiano con un tocco (da 1 a 5, come nell'esempio di Alex).
- Toccando una carta si vedono: **Usa**, **Informazioni** (vita, danno, velocità, bersaglio) e **Migliora** se ci sono
  abbastanza copie e monete.
- Sotto c'è la **collezione**: tutte le carte trovate, e in grigio quelle ancora da trovare con l'arena in cui si
  sbloccano.
- Le carte-calciatore hanno il **nome di un giocatore vero** del campionato del Titano e il disegno della carta che il
  gioco ha già (`src/casa/carte.js`, ritratti in `public/img/ritratti-carte`). Il colore del bordo è quello del ruolo:
  P oro, D verde, C azzurro, A rosso.
- **Livelli** da 1 a 11; per salire servono copie della carta e monete. La rarità (comune, rara, epica, leggendaria)
  decide quante copie servono.

## 5. Trofei, arene e leghe

- Vincere dà **+30 trofei**, perdere ne toglie **25** (regole.md §8).
- Il **percorso dei trofei** è una strada verticale: le arene una sopra l'altra, con i premi lungo la strada (monete,
  buste, carte nuove). Ogni arena è uno **stadio del campionato del Titano** (quali, da decidere con Alex).
- Si scende di trofei ma **non si perde un'arena** già raggiunta, come in Clash Royale.
- Dopo l'ultima arena iniziano le **leghe**: una stagione al mese, con un piazzamento e un premio a fine stagione, poi si
  riparte un po' più in basso. I nomi delle leghe sono da decidere (proposta: i nove Castelli di San Marino, dal più
  basso al più alto).

## 6. Classifiche

Quattro schede in alto: **Lega** (chi è nella tua lega questa stagione), **Amici**, **San Marino** e **Mondo**.

Ogni riga ha la posizione, il nome, il livello, i trofei, e la tua riga è sempre in vista, anche se sei in fondo.

## 7. Amici

- Si aggiunge un amico con il suo **codice** o con un **link** da mandargli.
- Ogni amico ha il pallino verde se è collegato e il tasto «Sfida»: la partita amichevole non dà né toglie trofei.
- **Niente chat libera**, almeno all'inizio: solo messaggi già pronti ed esultanze, come durante la partita. Una chat
  libera vuol dire controllare quello che si scrivono persone che possono essere ragazzi.

## 8. Negozio

- **Offerte del giorno**: 3 carte a scelta, da comprare con le monete; cambiano ogni giorno.
- **Buste** e **monete** in cambio di diamanti.
- **Nessun prezzo in euro**, nessun pacchetto a pagamento, nessuna pubblicità (regola di Alex).

## 9. Lo scambio con la partita

La home chiede la partita e la partita restituisce il risultato. Proposta per la chat della partita:

- **La home dà**: il mazzo (8 carte, ognuna con livello e forma della settimana), l'arena, il tipo di partita
  (classificata, amichevole, contro il computer) e l'avversario quando c'è.
- **La partita restituisce**: chi ha vinto, le corone dei due, la durata, se qualcuno si è arreso o ha perso la rete.
- Trofei, buste e monete li calcola **la home**, così la partita non sa niente di premi.

## 10. Cosa si tiene della home di oggi

- Si tiene: la schermata d'ingresso «FTG 27» (da rifare in verticale), la musica, lo stile, il profilo, le monete e i
  diamanti, l'apertura delle buste, la bacheca degli obiettivi, le carte dei giocatori e i loro ritratti, i dati di
  squadre e giocatori, gli stemmi.
- Non serve più: la carriera, il calendario, le classifiche del campionato, la rosa da 11 con modulo e tattiche, il
  negozio di scarpini e palloni 3D, la squadra in 3D.
- La home di oggi usa pezzi della partita 3D (figure, stemmi in 3D, i due `import` con `src/game.js`). Si staccano prima
  che l'altra chat tolga i file della partita.

## 11. In che ordine si costruisce

1. **Prova visiva** delle sezioni in verticale, da guardare sul telefono (questa bozza).
2. **Lo scheletro della home nuova** in verticale: barra in alto, barra delle 5 sezioni, Gioca con buste a tempo e
   trofei, Mazzo. Tutto salvato sul telefono, senza server. **Fatto il 12/12**: si prova a `/nuova/` (codice in
   `src/casa/nuova/`); «Battaglia» apre una partita di prova in cui si sceglie come finisce.
   Il 12/12 il Mazzo è stato rifatto come l'esempio di Alex (5 mazzi, carte con fiato, livello e copie, torri) ed è
   pronta una prima prova dell'ingresso verticale (`assets/arrivo/ingresso-verticale/`).
   Su richiesta di Alex l'ingresso verticale è diventato la prima schermata di `/nuova/` (`src/casa/nuova/ingresso.js`):
   si entra nella home con un tocco.
3. **Collegamento alla partita 2D** contro il computer, appena la chat della partita ha il prototipo.
4. **Account** su un progetto Supabase di prova: amici e classifiche vere (prima non si possono fare davvero).
5. Negozio, leghe, eventi, rifiniture.

## Domande per Alex

1. Le 5 sezioni (Negozio, Mazzo, Gioca, Amici, Classifiche) vanno bene, con Eventi più avanti?
2. Le buste (blu, argento, oro) al posto dei bauli, con i tempi di 3, 8 e 12 ore?
3. I nomi delle leghe: i nove Castelli o un'altra idea?
4. Le arene: quali stadi, e in che ordine? (È la stessa domanda della chat della partita.)
