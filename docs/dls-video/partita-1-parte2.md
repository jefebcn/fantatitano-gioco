# DLS, partita dls-1 — tratto 150-300 s (rapporto parte 2)

Video: `/home/user/video/dls-1.mp4` (2556×1180 dopo la rotazione, 60 fps). Tutti i tempi sono **secondi del video**.
Squadra di Alex: **blu** (Sander). Avversari: **gialli** (Breda). Nel primo tempo il blu attacca verso **destra**, nel
secondo verso **sinistra**.

Cosa c'è nel tratto (per orientarsi):

| Secondi | Cosa succede |
|---|---|
| 150,0-160,3 | azione blu: palla persa e ripresa al limite (150,2-150,9), lancio lungo su Nacho Pérez, passaggio di prima (152,75), giro palla, Willock riceve, si gira, accelera, calcia e viene steso da dietro (160,2) |
| 161-171 | punizione per il blu, cartellino rosso a Lars Mol (giallo n. 5) |
| 172-178 | punizione da 18 m battuta corta (Son, n. 7), poi rinvio dal fondo (178,9) |
| 183-198 | possesso blu sulla fascia in alto, scivolata gialla a vuoto (196,3), lancio lungo (197,9) |
| 199,5-208,4 | **contropiede di Cornet**: riceve, conduce in corsa ~45 m, tira dal limite (207,95), **gol** (208,4) |
| 211-251 | esultanza, intervallo, pubblicità (niente gioco) |
| 254,4-260,5 | calcio d'inizio del Breda, giro palla giallo |
| 260,55-266,5 | Cornet ruba palla in piedi, conduce fino in area, il portiere esce e la blocca mentre lui carica il tiro |
| 266,6-267,6 | McLennan (blu) in scivolata, fallo, **rosso** |
| 276,7-287,5 | rimessa del portiere giallo, Boniface lancia di prima (281,9), Son controlla (283,4), conduce piano, rientra e tira fuori (286,5) |
| 288-298 | reazione di Son, replay |

## 0. Come ho misurato

- **Metro**: l'altezza del giocatore controllato sullo schermo (testa-piedi) presa per **1,65-1,70 m in corsa**
  (`docs/dls-misure.md` §2A.2: in corsa la sagoma scende a 1,6-1,75 m). Così: Cornet al 200-207 s → 84 px ≈
  **50 px/m**; Cornet in area 261-265 s → ~105 px ≈ **62 px/m** (la telecamera stringe vicino all'area); Son 283-286 s
  → ~60 px/m; Willock 158-160 s → ~54 px/m. Controllo col cerchio di centrocampo al 254,4 s: largo 275 px e alto 90 px
  nella copia leggera, cioè lo schiacciamento della profondità è **0,33** (telecamera inclinata di ~19°, come nel §1).
- **Pallone-piede**: uno script segue il segnaposto verde (che sta sulla verticale del bacino del giocatore controllato),
  ritaglia la zona dei piedi e cerca il pallone (macchia chiara e tonda). Misuro la **distanza orizzontale del centro del
  pallone dall'asse del corpo** (bacino), che in una corsa di lato alla telecamera è quasi tutta la distanza: il pallone
  sta sulla stessa riga dei piedi (5 px più in alto = il suo raggio), cioè dritto davanti, mai di lato. Ogni serie l'ho
  controllata a occhio sui fogli. Quando il pallone tocca la freccia bianca la macchina lo perde: i valori sopra ~0,85 m
  li ho letti a mano.
- **Velocità**: spostamento del segnaposto meno lo scorrimento dell'erba (correlazione di fase su una fascia d'erba
  all'altezza dei piedi, giocatore escluso). Funziona su erba pulita (199,5-203,2 s; 261,2-263,4 s), sbaglia nella
  folla o dove l'erba non ha strisce: lì scrivo «non misurata». Errore ±15-20%.
- File di lavoro: `/home/user/video/dls-1.analisi/parte2/` (script in `bin/`, fogli e CSV in `tratti/`; per esempio
  `D_m00.jpg`…`D_m04.jpg` è la corsa del gol con pallone cerchiato e piedi segnati, `D60_m*.jpg` la stessa a 60 fps).

## 1. CONDUZIONE PALLA AL PIEDE (priorità 1)

### 1.1 I tratti guardati

| Tratto | Secondi | Chi | Cosa fa | Velocità | Pallone dal bacino |
|---|---|---|---|---|---|
| D | 199,5-207,95 | Cornet | riceve un lancio in corsa, conduce dritto ~45 m, tira | **6,5-7,5 m/s** (199,6-203,2, misurata); dalla linea di metà campo (201,75) al limite dell'area (207,4): ≥36 m in 5,65 s, cioè ≥6,4 m/s di media | mediana **0,68 m**, p25-p75 0,62-0,76, min 0,54, max letto a mano **~0,95 m** (200,0-200,5) |
| E | 260,55-265,9 | Cornet | ruba palla, gira verso la porta, corre, curva di ~45° entrando in area | ~6 m/s (261,6-263,4); in curva non misurata bene | mediana **0,52 m** (0,23-0,65) |
| F | 283,4-286,5 | Son | controlla un lancio, si gira, conduce **piano** davanti a un difensore, rientra, tira | **1,5-3,5 m/s** (283,5-285,9) | mediana **0,36 m** (0,03-0,57) |
| B | 158,85-160,2 | Willock | riceve spalle alla porta tra due avversari, si gira di ~180°, poi allunga e accelera | 0-2 m/s nel giro (158,9-159,1); 2-3,3 (159,1-159,4); 3-4,3 (159,5-159,8); 5,4-6 (159,9-160,1) | nel giro **0-0,3 m** (sotto il corpo); il tocco d'uscita lo porta a **1,0-1,1 m** (159,6-159,8) |
| E0 | 260,55-261,2 | Cornet | dopo il furto cambia direzione di ~90-120° quasi fermo | <2 m/s | **~0-0,1 m** (pallone sotto i piedi) |
| curva E | 263,5-265,4 | Cornet | da «verso sinistra» a «verso sinistra e in profondità» (~45°) | non misurata bene (≈6-8) | resta **~0,5 m** davanti, nello stesso punto rispetto al corpo (visto da dietro) |

### 1.2 I numeri

- **Distanza pallone-bacino (centro del pallone)**: in scatto **0,55-0,90 m, mediana 0,68 m** (D, 111 misure a 10 e
  30 fps); in corsa normale ~0,5 m (E); camminando/corsetta **0,2-0,55 m, mediana 0,36 m** (F); nei giri **0-0,3 m**
  (B, E0). Dal piede più avanzato: 0 al tocco, poi **0,2-0,5 m** davanti alla punta fino al tocco dopo (stima dai fogli
  a 60 fps, 203,0-203,65).
- **Massimo visto in tutto il tratto**: **~1,0-1,1 m** dal bacino, solo nel tocco d'uscita dopo un giro, quando il
  giocatore riparte da fermo (Willock 159,5-159,9) o riceve in corsa un pallone che lo supera (Cornet 199,5-200,5).
  **Mai visto oltre 1,1 m** in conduzione.
- **Ogni quanto un tocco**: **0,50-0,55 s** in scatto (D: tocchi a 202,57 · 203,10 · 203,60 · 204,15 · 204,73 · 205,25,
  sempre il **destro**, uno per ciclo di passo, cioè ogni due appoggi); **~0,55-0,6 s** in corsa (E: 261,6 · 262,15 ·
  262,8 · 263,3); da fermo/giro il pallone non si «tocca» a colpi, resta sotto.
- **Lunghezza del tocco** (quanto il pallone guadagna sul corpo dopo il tocco): **solo 0,25-0,30 m** in scatto (da
  ~0,57 m al tocco a ~0,85-0,90 m 0,2-0,25 s dopo, poi il giocatore lo riprende in ~0,3 s). Il tocco d'uscita da un giro
  invece spinge il pallone a ~1 m.
- **Forma dell'oscillazione** (D, 30 fps, 202,4-205,4): la distanza sale e scende come un'onda regolare di periodo
  ~0,52 s tra ~0,57 e ~0,88 m. Se fosse fisica pura, con quel periodo e quell'ampiezza il pallone dovrebbe partire a
  ~2 m/s più veloce del giocatore e rallentare di ~8 m/s² rispetto a lui: più del rotolamento sull'erba (4-6 m/s², §3.3).
  *Ipotesi*: DLS non fa rotolare il pallone in conduzione, lo tiene «al guinzaglio» su un punto davanti al corpo con una
  piccola onda sincronizzata col passo.
- **Direzione**: il pallone sta **dritto sulla linea di corsa**, non sul lato del piede che calcia (stessa riga dei piedi
  sullo schermo in tutto D). La freccia bianca della direzione sta a ~1,1-1,2 m davanti al bacino; il pallone sta
  sempre **tra il corpo e la freccia**.

### 1.3 Curve, giri, inversioni

- **Giro stretto con palla (Willock, 158,85-159,45)**: la freccia del joystick punta già a destra dal 158,6; il pallone
  arriva da sinistra e lui lo prende col sinistro (158,85-158,95), lo porta **sotto il corpo** (158,98-159,12, tra i
  piedi) e **ruota sul posto** con il pallone sotto (159,15-159,42). Il **corpo gira prima**, il pallone resta al centro;
  solo quando il corpo guarda la freccia (159,45) parte il **tocco in avanti** nella nuova direzione (159,48: pallone a
  +0,5 m, 159,6: ~0,9 m, 159,7-159,8: ~1,1 m). Giro di ~150-180° in **~0,55 s** (≈300°/s) a velocità 0-2 m/s.
  Il giocatore **non gira mai intorno al pallone**, non lo supera, non fa archi: il pallone è il perno.
- **Cambio di direzione dopo un furto (Cornet, 260,55-261,2)**: stessa cosa, ~90-120° in ~0,5 s con il pallone a 0-0,1 m
  (sotto la suola), poi riparte e i tocchi si allungano (261,6: 0,23 m → 262,0: 0,6 m).
- **Curva larga in corsa (Cornet, 263,5-265,4, ~45° entrando in area)**: niente frenata visibile, il corpo si orienta
  piano piano lungo la curva e il pallone resta **nello stesso punto rispetto al corpo** (~0,5 m davanti, nella nuova
  direzione). *Ipotesi*: sotto i ~45° la conduzione è un semplice punto davanti al corpo che ruota con lui.
- **Rallentamento**: nelle inversioni (>~120°) il giocatore scende **sotto i 2 m/s** (B, E0), poi riaccelera **con la
  palla** da ~1 a ~6 m/s in ~1,0 s (Willock 159,0-160,0, ≈5 m/s²) e da ~3,5 a ~7 m/s in ~0,6 s (Cornet 199,6-200,2,
  ≈6 m/s²). Senza palla il §2.2 dà 0→6 m/s in ~0,65 s (≈9 m/s²): *ipotesi* con la palla l'accelerazione è ~2/3.

### 1.4 Scatto

Più veloce = pallone più avanti, ma di poco: 0,36 m a 2-3 m/s → 0,5 m a ~6 m/s → 0,68 m a ~7 m/s (mediane); il ritmo dei
tocchi **non cambia** (uno per ciclo di passo, ~0,5 s), cambia la lunghezza del «guinzaglio». I tocchi lunghi (~1 m) li
ho visti solo nelle **ripartenze** (uscita da un giro, ricezione in corsa), non nello scatto in rettilineo.

### 1.5 Regola replicabile (conduzione)

```
// valori proposti per COND in src/config.js (oggi: passo 1,16 / passoScatto 1,24, guinzaglio 1,5, «0,8-1 m dai piedi»)
avanti(v)   = clamp(0.25 + 0.065 * v, 0.25, 0.75)     // m dal bacino: 0,38 a 2 m/s, 0,64 a 6, 0,70 a 7
onda        = 0.15                                      // ± m attorno ad avanti(v), fase col passo
tocco       = un tocco per ciclo di passo (stesso piede), ~0,5 s in corsa   // COND.ritmo
guinzaglio  = 1.1                                       // m, oggi 1,5: mai visto oltre 1,1
spinta_ripartenza = 1.0                                 // m: solo il primo tocco dopo un giro o una ricezione in corsa

ogni fotogramma, chi conduce:
  se giro richiesto > 120° o v < 2 m/s:
     pallone -> sotto il corpo (0-0,1 m), il corpo ruota a ~300-330°/s, velocità ≤ 2 m/s
     quando |direzione corpo - freccia| < 20°: tocco d'uscita a spinta_ripartenza, poi accelera a ~5-6 m/s²
  altrimenti se giro < 45°:
     il punto del pallone ruota col corpo (niente frenata), resta avanti(v) sulla nuova direzione
  altrimenti (45-120°):
     frena verso 2-3 m/s, pallone a ≤ 0,3 m, poi come sopra
  il pallone sta sulla linea di corsa (scarto laterale ≤ 0,1 m), mai dietro il bacino, il giocatore non lo supera mai
```

Dove: `COND` (`passo`, `passoScatto`, `guinzaglio`, `vicino`, `fermo`, `girata`, `taglia`, `frena`) in
`src/config.js`, logica nella conduzione di `src/game.js`. Il nostro difetto (pallone che si stacca, giocatori che gli
girano intorno) corrisponde a due differenze nette con DLS: **(a)** noi lasciamo il pallone a 0,8-1,5 m, DLS a 0,5-0,7 m
in corsa e mai oltre ~1,1 m; **(b)** nei giri DLS porta il pallone **sotto** il corpo e gira sul posto, poi spinge; noi
lo inseguiamo.

## 2. Tabella degli eventi chiave

| Timestamp | Fase | Stato attivo | Trigger | Comportamento IA | Parametro stimato |
|---|---|---|---|---|---|
| 150,2 | attacco blu al limite | Attacco → Difesa | difensore giallo toglie palla a Cornet | i tasti passano a PRESSING/CAMBIA GIOCATORE entro un fotogramma a 5 fps | cambio interfaccia ≤ 0,2 s |
| 150,9-151,0 | respinta | Difesa → Ricezione | rinvio giallo verso Nacho Pérez | il segnaposto passa a chi riceverà **mentre il pallone è in volo**, ~1,7 s prima dell'arrivo; X gialla sul punto di arrivo | anticipo controllo ~1,7 s |
| 151,9-152,75 | ricezione | Carica in ricezione | tasto passaggio tenuto prima che arrivi il pallone | barra di carica 151,9-152,4, **passaggio di prima** al contatto (152,75) | carica ~0,5 s, tocco unico |
| 152,83 | passaggio | Attacco | calcio | segnaposto al compagno che riceve | 0,05-0,08 s dopo il calcio |
| 158,85-159,45 | ricezione sotto pressione | Conduzione-giro | pallone sul piede sinistro, freccia a destra | gira col pallone sotto il corpo, due gialli a 1,5-2,5 m non entrano | giro 180° in 0,55 s; pallone ≤ 0,3 m |
| 159,48-160,1 | uscita | Conduzione-scatto | corpo allineato alla freccia | tocco lungo, accelera | pallone 1,0-1,1 m; 1→6 m/s in ~1 s |
| 159,7-160,2 | tiro | Carica tiro | tasto tiro | barra 159,7-160,15, calcio 160,2 col pallone raggiunto | calcio 0,05 s dopo il rilascio |
| 160,2-160,3 | contrasto | Fallo | giallo n. 5 entra da dietro mentre Willock calcia | fallo + **rosso** | — |
| 172-178 | punizione 18 m | Palla inattiva | fischio | battuta corta e scambio, poi tiro alto → rinvio | — |
| 187,0-188,55 | palla alta | Carica in ricezione | tasto passaggio tenuto per 1,5 s | **colpo di testa** di passaggio quando arriva il pallone verso la X | la carica resta in attesa anche 1,5 s |
| 196,3-196,6 | duello | Conduzione | scivolata gialla | la scivolata va a vuoto, il blu tiene palla; il giallo resta a terra ~1 s | — |
| 197,1-197,9 | lancio | Carica passaggio | tasto tenuto | lancio lungo, segnaposto su Cornet a 198,0 | carica 0,75 s; cambio 0,1 s |
| 199,5-199,8 | ricezione in corsa | Ricezione → Conduzione | pallone da dietro | il pallone lo supera e si sistema davanti (−1,2 m → +0,3 m in 0,3 s), poi corre | velocità 3,5 → 7 m/s in 0,6 s |
| 199,5-203,5 | contropiede | Conduzione-scatto | — | difensore giallo corre di fianco a 2-5 m per ~2 s **senza entrare**, poi resta indietro | nessun tackle laterale |
| 203,5-207,9 | contropiede | Conduzione-scatto | — | nessun giallo davanti lo affronta fino al tiro | linea gialla arretra |
| 207,6-207,95 | tiro | Carica tiro | — | barra 207,6-207,9, calcio 207,95-208,0 | — |
| 207,85-208,4 | tiro | Portiere | tiro dal limite | portiere fuori dai pali **~5 m (linea dell'area piccola)**, tuffo che parte 208,25-208,3, gol 208,4 | reazione 0,25-0,3 s; tiro ~28-33 m/s |
| 254,4-260,5 | possesso giallo | Difesa blu | calcio d'inizio | giro palla giallo, un passaggio ogni ~1-1,5 s; il blu non sale a pressare, si muove solo il più vicino | — |
| 260,55 | furto | Difesa → Attacco | Cornet arriva sul portatore lento | **contrasto in piedi senza gesto**: il pallone passa a lui per contatto in ~0,15 s; il portatore giallo non reagisce | portatore a ~1 m non protegge |
| 266,05-266,45 | tiro in area | Carica tiro | tasto tiro tenuto | il portiere esce di ~5 m e prende il pallone **mentre la barra si carica** | carica 0,4 s = tempo regalato al portiere |
| 266,6 | palla persa | Attacco → Difesa | presa del portiere | segnaposto a McLennan, tasti in difesa | ≤ 0,15 s |
| 267,2 | scivolata | Fallo | tasto difesa | scivolata su un giallo, fallo, **rosso** | — |
| 281,5-281,9 | ricezione | Carica in ricezione | X gialla sotto i piedi di Boniface | lancio di prima al contatto | — |
| 283,4-286,0 | conduzione lenta | Conduzione | difensore n. 2 davanti | il difensore **resta a ~5-6 m** e non entra; Son conduce a 1,5-3,5 m/s col pallone a 0,2-0,5 m | raggio di contenimento ~5 m |
| 286,0-286,5 | tiro | Carica tiro | — | barra 286,0-286,45, tiro 286,5, fuori; rinvio 287,5 | — |

## 3. Le regole per livello

### Livello 1 — Stati e transizioni

```
stati del giocatore controllato: Difesa | Ricezione | CaricaInRicezione | Conduzione | ConduzioneGiro | Carica | Calcio
- possesso perso/vinto → interfaccia (tasti) cambiata in ≤ 0,15-0,2 s (150,2; 150,9; 266,45-266,6)
- passaggio partito → il segnaposto passa a chi riceve 0,05-0,1 s dopo il calcio (152,83; 198,0)
- pallone vagante o rinvio verso un compagno → il segnaposto va a lui subito, anche 1,7 s prima che arrivi (151,0)
- tasto tenuto PRIMA che arrivi il pallone → CaricaInRicezione: il gesto (passaggio, lancio, colpo di testa) parte al
  primo contatto, di prima (152,75; 188,55; 281,9). La carica può aspettare almeno 1,5 s (187,0-188,55).
- Carica → Calcio: il calcio parte 0,05-0,1 s dopo il rilascio, quando il piede raggiunge il pallone
  (160,15→160,2; 207,9→207,95; 286,45→286,5). Durata vista: passaggi 0,35-0,75 s, tiri 0,3-0,45 s.
```
Dove: `CARICA` e il passaggio di prima in `src/game.js`; il cambio di controllo nella regia dei comandi. La X gialla
(punto di arrivo) c'è già in DLS anche per i palloni in arrivo, non solo per i nostri passaggi.

### Livello 2 — Senza palla e linea difensiva

```
difesa IA (gialli) contro conduzione blu:
- portatore che corre forte in campo aperto (199,5-203,5): il difensore vicino lo accompagna di fianco a 2-5 m,
  non tenta il contrasto laterale, perde ~0,5-1 m/s e resta indietro
- portatore lento davanti alla difesa (Son 283,4-286,0): il difensore si ferma a ~5-6 m (contenimento), non entra
- in area (150,4-150,7) il blocco giallo è basso e stretto: ~8 giocatori dentro o sul limite dell'area
- secondo tempo (254-260): il blu che difende non sale; si muove solo il giocatore più vicino al pallone
```
Dove: `PRESSIONE` (`vicino` 1,6) e l'IA dei difensori in `src/game.js`. *Ipotesi*: DLS ha un raggio di «contenimento»
di ~5 m dentro il quale il difensore si ferma invece di andare addosso, e attacca solo il portatore lento o fermo.

### Livello 3 — Decisioni del portatore IA

```
- giro palla giallo dopo il calcio d'inizio (255-260): passaggio ogni ~1-1,5 s, cambi di gioco lunghi verso la fascia
  libera (256,0; 257,2)
- portatore giallo lento che vede arrivare un avversario (260,2-260,55): non protegge e non scarica → furto per contatto
```
*Ipotesi*: l'IA scarica in base al tempo di possesso (~1-1,5 s) più che alla distanza dell'avversario; sotto ~1 m chi
porta palla piano la perde per contatto. Poco materiale qui: il tratto è quasi tutto possesso blu.

### Livello 4 — Palla, contrasti, gesti

```
- tiro dal limite (207,95 → gol 208,4): ~15 m in ~0,45 s, cioè ~28-33 m/s (rientra nel §3.4)
- portiere: davanti all'attaccante al limite sta sulla linea dell'area piccola (~5 m fuori), tuffo 0,25-0,3 s dopo il
  calcio (conferma §3.4: 0,1-0,3 s); su attaccante in area esce fino a ~5 m e prende il pallone dai piedi (266,2-266,45)
- contrasto in piedi: il pallone cambia padrone per contatto, senza un gesto vistoso (260,55-260,7)
- scivolata: se manca il pallone chi la fa resta a terra ~1 s (196,3-197,3); se prende l'uomo → fallo, qui 2 volte su 2
  da dietro o di lato = rosso (160,2; 267,2)
- colpo di testa di passaggio con carica tenuta: parte quando arriva il pallone (188,55)
- ricezione in corsa di un lancio da dietro: il pallone supera il giocatore e si sistema davanti senza stop visibile
  (199,5-199,8)
```
Dove: `PORTIERE` (`linea` 0,9, `area` 16,5, `palo`, `reazione`), falli e cartellini in `src/config.js`.

### Livello 5 — Anomalie e «binari»

- **Pallone «al guinzaglio»** in conduzione: distanza dal corpo che oscilla regolare di ±0,15 m col passo, troppo
  regolare per un pallone che rotola (202,4-205,4). È un binario, ed è quello che rende la conduzione «incollata».
- **Giro sul posto col pallone sotto**: il pallone non segue una traiettoria fisica nel giro, resta al centro (159,0-159,45).
- **Carica = tempo regalato**: al 266,05-266,45 la barra del tiro ha dato al portiere il tempo di uscire e prendere il
  pallone; al 152 e al 188 la carica tenuta prima del pallone dà invece un gesto di prima.
- **Difensore che accompagna senza entrare** per 2 s di fianco al portatore (201-203).
- **Portatore IA che si fa rubare palla senza reagire** (260,2-260,55).
- **Due rossi in ~70 s di gioco effettivo** (il resto del tratto è punizioni, replay, intervallo e pubblicità) per
  entrate da dietro o in scivolata (160,2; 267,2). *Ipotesi*: in DLS l'entrata da dietro sul portatore è quasi sempre rosso.

## 4. Confronto con `docs/dls-misure.md`

- §2.3 conduzione «~6 m/s tipico, fino a 8,3»: **confermato** (6,5-7,5 m/s in scatto col pallone, 6 in corsa). In più:
  conduzione lenta 1,5-3,5 m/s davanti a un difensore (283,5-285,9).
- §2.2 accelerazione: senza palla 0→6 in 0,65 s; **con la palla più lenta**: 1→6 m/s in ~1,0 s (159-160), 3,5→7 in
  ~0,6 s (199,6-200,2). Da verificare (ipotesi 2).
- §3.4 reazione del portiere 0,1-0,3 s: **confermato** (0,25-0,3 s, 208,0→208,3). Tiro ~28-33 m/s: dentro 24-30 / 30-38.
- §1 metro: qui le strisce sono cerchi; ho usato l'altezza del giocatore e controllato l'inclinazione col cerchio di
  centrocampo (rapporto 0,33, cioè ~19°): **coerente** con il §1 (telecamera ~20°).
- `COND` (in `src/config.js`, «in corsa il pallone sta a 0,8-1 m davanti ai piedi, un tocco ogni mezzo secondo circa»):
  **il ritmo è confermato (0,50-0,55 s)**, **la distanza no**: qui 0,55-0,9 m dal **bacino** (mediana 0,68) e
  0,2-0,5 m dalla punta del piede davanti; massimo ~1,1 m, non 1,5.

## 5. Ipotesi da verificare (3 prove per la prossima registrazione)

1. **Guinzaglio**: una corsa dritta di 5 s in scatto **parallela alla linea laterale e vicina alla telecamera**
   (pallone mai coperto dal corpo), poi la stessa piano. Attesa: pallone a 0,55-0,9 m dal bacino in scatto, 0,2-0,5 m
   piano, mai oltre 1,1 m; un tocco ogni ~0,5 s, sempre lo stesso piede.
2. **Inversione a 180° con palla**, da ferma e in corsa, tre volte per lato. Attesa: velocità sotto 2 m/s, pallone
   sotto il corpo, giro in ~0,5-0,6 s, poi tocco lungo ~1 m e accelerazione ~5-6 m/s² (più lenta che senza palla).
3. **Raggio di contenimento**: portare palla piano (1-3 m/s) verso un difensore fermo e vedere a che distanza si ferma
   e quando entra; poi farlo in scatto. Attesa: si ferma a ~5 m col portatore lento, non entra di lato su chi scatta.
4. (in più) **Carica e portiere**: in area, tiro caricato 0,4 s contro tiro a tocco veloce, con il portiere a 6-10 m.
   Attesa: il portiere esce durante la carica e la carica lunga si fa prendere il pallone più spesso.
