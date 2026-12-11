# DLS, partita dls-1: rapporto parte 1 (video 0-150 s)

Video: `/home/user/video/dls-1.mp4` (2556×1180 dopo la rotazione, 60 fps). Tutti i tempi sono **secondi del video**.
Squadra di Alex: **blu** (SAN, attacca verso destra nel primo tempo). Avversario: **giallo** (BRE, portiere «Goos»).

Contenuto del tratto:
- 0-41 s: avvio dell'app, menu, formazioni, presentazione (niente gioco).
- 41,0-42,6: calcio d'inizio, cronometro fermo a 00:00. Si gioca da 42,6 a 150 (minuti 0'-35' del primo tempo).
- Fatti principali: lungo possesso blu (42,6-82,3), palla persa (82,3), tiro di Son fuori (~92,8), rinvio dal fondo e
  possesso giallo (97,8-107,2), tiro di Son preso dal portiere (116,3), tre cambi di possesso a centrocampo (120-131),
  fuga di Cornet sulla sinistra e calcio d'angolo (140,7), angolo battuto corto (145-150).

Strumenti (tutti in `/home/user/video/dls-1.analisi/parte1/`):
- `traccia.py`: segue il segnaposto verde, la sagoma del giocatore e il pallone a piena risoluzione (20 fps), e misura lo
  spostamento della telecamera sull'erba. Ne escono fogli annotati 4×4 (`tr*.jpg`, `vis/v*.jpg`).
- `analizza.py`: distanza pallone-giocatore, componente «avanti» lungo la corsa e velocità del giocatore.
- `minimappa.py`: linee e blocchi delle due squadre letti dalla minimappa, 2 al secondo (`minimappa.txt`).
- Scala: il cerchio di centrocampo è largo 1125 px per 18,3 m, cioè 61 px/m al centro dello schermo. In profondità il
  campo è schiacciato a 0,34 (ellisse 380/1125, inclinazione ~20°). Per ogni tratto la scala viene dall'altezza della
  sagoma (≈1,55 m in corsa); il pallone, largo 11-12 px, la conferma (0,21-0,22 m).
- Errori: sulle distanze ±0,1 m di lato e ±0,3 m in profondità. Le velocità assolute valgono ±20% e solo dove la
  telecamera si legge bene (tratti 43, 59, 89, 137); altrove si usano solo i confronti tra prima e dopo.

---

## 1. Conduzione palla al piede (priorità 1)

### 1.1 I tratti misurati

| Tratto (s) | Chi | Cosa fa | Velocità | Pallone-giocatore | Tocchi |
|---|---|---|---|---|---|
| 43,4-45,05 | Willock (#8) | riceve il passaggio del calcio d'inizio, gira di 180° sul posto, conduce verso la telecamera caricando il lancio | **0,2-1,3 m/s** nel giro (43,95-44,40), poi da 1 a 5,5 m/s in 0,45 s (44,40-44,85) | 0,15-1,26 m, **mediana 0,61** (n=29). Mentre carica: 0,45-0,70 m davanti | pallone alla suola nel giro |
| 49,0-52,1 | Nacho Pérez (#5) | conduzione lenta sulla fascia sinistra con 4 cambi di direzione (49,2 / 50,1 / 50,6 / 51,9) | corsetta, senza pressione | **0,3-0,9 m** (a occhio, il tracciamento qui non regge) | un tocco a ogni cambio |
| 59,4-61,0 | Willock | spalla a spalla col #5 giallo (59,4-59,7) e tiene palla, corre via, poi gira di 180° (60,45-60,95) | ~6 m/s prima, **1,3-2,2 m/s** nel giro | **0,33-0,60 m**, mediana 0,38 (n=21) | pallone incollato nel giro |
| 65,0-69,7 | Mulumba (#20) | zig-zag: corsetta verso la telecamera, taglio a destra di 90°, inversione a sinistra, giro verso l'alto | taglio a 90°: velocità a **~60%** (65,9-66,4); inversione: **1,5-3 m/s** (67,7-68,0) contro i ~6 di prima | 0,1-0,3 m in corsetta (65,0-65,8); **1,0-1,2 m** dopo il tocco del taglio (66,2-66,5) | taglio = un tocco solo |
| 73,4-79,6 | McLennan (#9) | riceve, duello lungo 1 s (73,5-74,5), corsa sulla fascia, rientro verso il centro (76,5-77,3), poi verso l'area | corsa | 0,6-1,0 m sulla fascia; nel rientro il pallone arriva a **~1,0-1,2 m** di lato | vedi 1.3 |
| 89,7-91,9 | Son (#7) | corsa in diagonale verso l'area, quasi dritta | 4,5-6 m/s, poi **7-8 m/s** (91,3-91,6) | avanti **0,38-0,86 m** (mediana avanti 0,52, p10 0,33, p90 0,76); distanza mediana 0,65 | 90,08 · 90,55 · (91,0) · 91,28: **uno ogni ~0,5 s** |
| 137,5-140,3 | Cornet | prende il filtrante in corsa senza fermarlo (137,5), poi conduce verso l'area | 4-7,4 m/s | **mediana 0,49**, p90 0,74, va e viene tra 0,2 e 0,7 m | 138,85 · 139,38 · 139,92: **uno ogni 0,53 s** |

**Numeri complessivi** (tratti 43, 59, 89, 137; 124 fotogrammi a 20 fps, pallone controllato a terra):
- distanza pallone-giocatore (dal centro del pallone al punto a terra sotto il petto): **mediana 0,55 m**, p25 0,41,
  p75 0,68, **p90 0,97, massima 1,37 m** (la massima è al controllo di un passaggio);
- componente lungo la corsa: **mediana 0,31 m davanti**, p90 0,69. Solo il 12% dei fotogrammi ha il pallone dietro il
  bacino, e tutti cadono nei giri;
- tocco: **ogni 0,47-0,53 s** in corsa. Il pallone oscilla tra ~0,2-0,4 m (tocco) e ~0,7-0,85 m (prima del tocco
  dopo). Il tocco spinge il pallone di **0,3-0,45 m** rispetto al giocatore, cioè a ~1 m/s più di lui. In assoluto fa
  **2,5-3 m** di campo per tocco (5-6 m/s × 0,5 s);
- in corsetta o quasi fermo il pallone sta **0,1-0,3 m** davanti alla scarpa (65,0-65,8; 44,15-44,25).

### 1.2 Curve e inversioni
- **Taglio a ~90°** (65,9-66,4; 49,2-49,4; 50,6): un tocco solo, di interno o di esterno, porta il pallone nella nuova
  direzione. La velocità scende a ~60% per ~0,3 s, poi si riparte. Dopo il tocco il pallone è **più lontano del solito:
  0,9-1,2 m** (66,2-66,5).
- **Inversione a 180° con la corsa lanciata** (67,0-68,0, Mulumba):
  1. ~67,0: la freccia bianca a terra (la direzione del joystick, vedi 1.4) gira dall'altra parte;
  2. 67,0-67,3: il giocatore **va prima sul pallone**, che era 0,8-1 m avanti, e lo raggiunge a 67,2-67,3 (≈0,25 s);
  3. 67,4-67,5: tocco di taglio. **Il pallone cambia verso per primo**, mentre il corpo guarda ancora nella vecchia
     direzione, con i piedi in frenata;
  4. 67,6-68,0: il corpo gira (~0,4-0,5 s) mentre la velocità tocca il minimo (1,5-3 m/s); da 68,05 si riaccelera.
  In tutto dall'input alla corsa nella nuova direzione passano **~0,7-0,8 s**, e il pallone non va oltre **~1 m**.
- **Rientro verso il centro** (76,5-77,3, McLennan): il pallone passa sotto il corpo da destra a sinistra in 0,2 s
  (76,5-76,7) e resta 1,0-1,2 m a sinistra, vicino alla freccia (76,8-77,0). Il corpo si gira dopo, **0,4-0,6 s più
  tardi** (77,1-77,3). Al nuovo contatto (77,3) la corsa riprende.
- **Giro sul posto col pallone alla suola** (43,6-44,4 e 60,45-60,95): quasi fermo (0,2-2 m/s) per ~0,5 s, pallone a
  0,15-0,6 m. Qui pallone e corpo girano **insieme**: il piede trascina il pallone attorno al giocatore, che resta dove
  sta.
- **Non si vede mai** il giocatore superare il pallone o girargli attorno: nelle curve è il pallone a essere portato
  nella nuova direzione (col tocco), non il giocatore a girargli intorno.

### 1.3 Scatto, duelli, ricezione
- **Nessun tasto di scatto**: l'interfaccia ha solo tre tasti (in attacco C «Calcio alto», B «Calcio basso», A «Calcio
  forte»; in difesa C «Cambia giocatore», B «Pressing», A resta «Calcio forte»). Quindi lo scatto non lo comanda un tasto
  (ipotesi: lo decide quanto è inclinato il joystick, oppure il gioco).
- Andando più forte i tocchi **non si allungano**: Son a 7-8 m/s (91,3-91,6) tiene il pallone a 0,43-0,65 m, Cornet a 7 m/s
  (139,5-139,7) a 0,45-0,5 m. Cambia poco anche l'intervallo (0,5 s).
- L'unico pallone lontano (4-5 m) è a **74,6**: esce dal duello di McLennan a ~10 m/s e lui lo rincorre e lo riprende a
  75,9 (dopo 1,3 s). Ipotesi: è una deviazione del contrasto, non un tocco lungo voluto.
- **Duelli spalla a spalla** (59,4-59,7; 73,5-74,5): il portatore resta in piedi e tiene il pallone. Nessun fallo, nessuna
  caduta.
- **Ricezione in corsa**: Cornet (137,1-137,5) corre sul pallone che arriva e lo prende senza fermarsi, col pallone che
  arriva alla freccia proprio quando arriva lui. Willock (43,4-43,6) lo riceve di lato e intanto comincia il giro.

### 1.4 Indicatori a terra (servono per leggere l'input)
- **Freccia bianca a V** sotto il giocatore comandato, **~1-1,7 m davanti ai piedi** nella direzione del joystick (44,0:
  1,7 m; 89,8: 1,4 m). Gira subito quando gira l'input, prima del corpo (67,0; 49,1; 50,2). Il pallone condotto sta
  spesso proprio sulla freccia (76,9-78,3; 137,5-139,9).
- **Barra di carica** bianca e rossa sopra la testa, mentre si tiene premuto un tasto di calcio: 44,40-45,05 (lancio,
  0,65 s), 60,95-61,4, 82,0-82,2, 91,9-92,4, 115,7-116,3 (tiro, 0,6 s). **Durante la carica si continua a correre e a
  condurre**: Willock passa da 1 a 5,5 m/s col pallone a 0,45-0,7 m. Il calcio parte appena la barra sparisce, entro
  ≤0,05-0,1 s (45,05).
- **Croce gialla** sul campo (104,0; 107,8; 109,4-110,2; 115,8-116,2): compare mentre si carica, verso dove andrà il
  pallone. Ipotesi: segna il punto d'arrivo del passaggio o la mira del tiro (a 115,8-116,2 è sull'area piccola mentre Son
  carica il tiro).

### 1.5 Regole di conduzione (pseudocodice)

```
// COND in src/config.js; il tocco in game.js (prevediTocco / mira)
ogni fotogramma con il pallone al piede:
  avanti = distanza del pallone davanti al bacino, lungo la corsa
  se v < 2 m/s:                      // giro sul posto, corsetta
      tieni il pallone a 0.15-0.3 m dalla scarpa (COND.sotto / suola), pallone e corpo girano insieme
  altrimenti se avanti <= 0.35 m e il piede che scende è quello giusto:
      tocco: pallone a v + ~1 m/s nella direzione voluta       // COND.passo ≈ 1.15-1.2
      // ne viene: tocco ogni ~0.5 s (COND.pausa ≥ 0.4), avanti tra 0.2 e 0.85 m
  se l'angolo tra corsa e input > ~50° (COND.taglia):
      se avanti > 0.5 m: prima corri sul pallone (≈0.25 s), niente tocco nel vuoto
      tocco di taglio: il pallone va subito nella nuova direzione, a 0.9-1.2 m (non oltre COND.guinzaglio)
      corpo: frena a ~60% (taglio a 90°) o a 1.5-3 m/s (inversione), gira in 0.4-0.5 s DOPO il pallone
  lo scatto non allunga il tocco (COND.passoScatto ≈ COND.passo)
  il pallone non sta mai dietro il bacino se non nei giri; il giocatore non gli gira mai intorno
```

Confronto con i valori di oggi in `src/config.js`:
- **COND (commento: «in corsa il pallone sta a 0,8-1 m davanti ai piedi»)**: qui la mediana è **0,55 m** dal bacino e
  0,31 m lungo la corsa. Il pallone passa sopra 0,85 m solo dopo un taglio. Andrebbe avvicinato di 0,3-0,4 m.
- **COND.guinzaglio 1,5 m**: va bene come tetto (massima vista: 1,37 m alla ricezione, 1,2 m dopo un taglio), ma in corsa
  normale non ci si arriva mai.
- **COND.passoScatto 1,24 contro passo 1,16**: DLS non mostra tocchi più lunghi a 7-8 m/s. Si possono avvicinare.
- **CORPO.perde** (curve al 93%, inversioni all'81%, nota di Alex del 26/11): **col pallone** l'inversione qui scende a
  1,5-3 m/s, cioè 25-50%, e il taglio a 90° a ~60%. Senza palla non ho misurato. **Da chiedere ad Alex** se la sua nota
  valeva anche per chi conduce.

---

## 2. Tabella degli eventi chiave

| Timestamp (s) | Fase | Stato attivo | Trigger | Comportamento IA | Parametro stimato |
|---|---|---|---|---|---|
| 41,0-42,6 | calcio d'inizio | Kickoff | inizio partita | cronometro fermo a 00:00 finché non si tocca il pallone | parte al primo tocco (~42,6) |
| 43,0-43,4 | possesso blu | Build_up | passaggio indietro dal calcio d'inizio | il segnaposto è già sul ricevente prima che arrivi il pallone | cambio di controllo al calcio (≤0,1 s) |
| 43,5-44,4 | possesso blu | Dribble_turn | ricezione di spalle | giro di 180° sul posto col pallone alla suola | v 0,2-1,3 m/s, durata ~0,5 s |
| 44,40-45,05 | possesso blu | Charge_pass | tasto di calcio tenuto | conduce e accelera mentre carica, poi lancio lungo a sinistra | carica 0,65 s, 1→5,5 m/s in 0,45 s |
| 42,6-56 | possesso blu nella propria metà | Defensive_block (giallo) | palla ai difensori blu | 4-4-2 giallo compatto e fermo, nessuno va sul difensore | linea gialla 38-42 m dalla propria porta, blocco largo ~30 m e lungo 20-26 m |
| 49,0-54,8 | possesso blu | Dribble | nessuna pressione | il terzino conduce ~6 s con 4 cambi di direzione; il giallo più vicino resta a ~5-10 m | raggio d'attacco giallo > 5 m qui |
| 59,4-59,7 | possesso blu a centrocampo | Press (giallo) | il portatore entra nel blocco giallo | il #5 giallo attacca di fianco, spalla a spalla, il portatore tiene | contatto ~0,3 s, nessun fallo |
| 60,45-60,95 | possesso blu | Dribble_turn | inversione sotto pressione | giro di 180° col pallone incollato | v 1,3-2,2 m/s, pallone 0,33-0,6 m |
| 65,0-69,7 | possesso blu | Dribble | spazio libero a metà campo | zig-zag, nessun giallo si avvicina | taglio a 90°: v ~60%; inversione: v 1,5-3 m/s |
| ~73,0-73,4 | possesso blu | Long_ball | lancio di Nacho Pérez | il ricevente (McLennan) è attaccato subito | duello appena arriva il pallone |
| 73,5-74,5 | possesso blu | Duel | contrasto in corsa | il portatore tiene; il pallone schizza 4-5 m avanti | ~10 m/s, ripreso dopo 1,3 s |
| 75-81 | possesso blu sulla trequarti | Deep_block (giallo) | palla vicino all'area | la linea gialla scende a 10-19 m dalla porta; il blocco si stringe | larghezza 20-26 m |
| 82,2-82,3 | transizione | Possession_lost | passaggio filtrante intercettato | tasti in difesa entro ~0,1 s; il controllo resta al blu più vicino | cambio di stato ≤0,1 s |
| 82,3-86,2 | possesso giallo | Counter (giallo) | recupero al limite dell'area | il giallo riparte dal basso; il blu riconquista | recupero dopo ~3,9 s |
| 89,7-91,9 | possesso blu | Dribble | spazio in diagonale | conduzione veloce, un tocco ogni ~0,5 s | 4,5-8 m/s, pallone 0,4-0,86 m |
| ~92,8-93,0 | tiro | Shot → Dead_ball | tiro di Son fuori | i tasti spariscono, cronometro rallentato, «Calcio di rinvio» a 93,4 | cronometro ~5× |
| 93,5-97,8 | palla ferma | Cutscene | tiro fuori | primo piano del tiratore («Tiri (in porta) 1 (0)»), replay saltabile | ~4 s |
| 97,8-107,2 | possesso giallo | Build_up (giallo) / High_press (blu) | rinvio dal fondo | i gialli si passano il pallone dietro; il blu pressa alto | possesso giallo ~9,4 s |
| 115,7-116,3 | possesso blu in area | Charge_shot | tiro caricato | il portiere esce verso il limite dell'area piccola mentre Son carica | carica 0,6 s |
| 116,3-120,6 | palla al portiere | Keeper_hold | parata in presa | cronometro lento; i blu rientrano camminando | cronometro 3,6×, ~4,2 s |
| 120,6-131,4 | centrocampo | Turnovers | contrasti e intercetti | il possesso cambia 4 volte in 11 s (120,6 / 123,5 / 126,9 / 128,8) | 2-3 s per possesso |
| 133,4-137,5 | possesso blu | Through_ball | filtrante per Cornet | Cornet scatta senza palla e lo prende in corsa senza fermarsi | la linea gialla arretra ~5 m/s (37,5→20,6 m) |
| 137,5-140,3 | possesso blu | Dribble | corsa in fascia verso l'area | un tocco ogni 0,53 s | 4-7,4 m/s, pallone 0,2-0,7 m |
| 140,7-148,6 | palla ferma | Corner | deviazione in angolo | inquadratura dietro la porta, cronometro lento, angolo battuto corto | cronometro ~3× |

---

## 3. Le regole per livello

### Livello 1: transizioni di stato e tempi di reazione
Visto:
- Il cambio di stato attacco/difesa (i tasti che cambiano nome) arriva **entro ~0,1 s** dal recupero (82,2→82,3;
  116,3→116,4).
- Al passaggio il segnaposto passa al compagno **nel momento del calcio**, mentre il pallone viaggia ancora (43,0;
  45,1; 82,2).
- **Cronometro**: in gioco corre **22,5 volte** il tempo vero (49,0→56,6 = 02:22→05:13; 89,0→91,4 = 17:24→18:18). A palla
  ferma o col pallone in mano al portiere scende a **3-5×**: tiro fuori 92,9→93,65 = 18:48→18:52; portiere
  116,4→120,6 = 25:15→25:30, cioè 3,6×; angolo 145,0→148,6 = 33:11→33:22, cioè 3,1×. Al calcio d'inizio è fermo finché
  non si tocca il pallone.
- A centrocampo il possesso dura poco: 4 cambi in 11 s (120,6-131,4). In costruzione invece il blu ha tenuto 40 s di
  fila (42,6-82,3) senza perdere palla.

```
// RITMO in src/config.js (oggi gioco 18, fermo 2.8: DLS misurato 22.5 e 3-3.6) – stessa regola, valori già vicini
cronometro += dt * (palla_viva && !portiere_con_palla_in_mano ? 22.5 : 3.5)
al_recupero: stato_squadra = DIFESA/ATTACCO subito (≤ 0.1 s); hud = tasti difesa
al_calcio_del_passaggio: controllo_utente = ricevente_previsto     // non all'arrivo
```

### Livello 2: posizionamento e IA senza palla
Visto (minimappa, `minimappa.txt`; i valori con larghezza > 50 m per i gialli sono sporchi):
- Il **giallo che difende** sta in **4-4-2 compatto**: largo **~30 m** (25-35), lungo **~20-26 m**, a due linee
  distanti ~12 m (44,0).
- La **linea difensiva gialla segue il pallone come un elastico**:

  | Pallone (m dalla porta gialla) | Linea gialla (m dalla propria porta) | Quando (s) |
  |---|---|---|
  | ~70-75 (costruzione blu dietro) | 38-42 | 49-54 |
  | ~55 (metà campo) | 26-29 | 66-70 |
  | ~25 | ~20 | 137,5 |
  | ~14-20 (limite dell'area) | 10-15 | 78-80; 139,5 |

  Viene fuori una linea a **~0,55 × la distanza del pallone dalla porta**, tra 10 e 42 m. Arretra fino a ~5 m/s
  (134,5→137,5: da 37,5 a 20,6 m mentre Cornet scappa).
- Il **blu che attacca** si allarga **su tutta la larghezza** (65-72 m, 76-83 s) e la sua difesa sale fino a **67-70 m
  dalla propria porta** (15-18 m oltre la metà campo) quando il pallone è vicino all'area gialla.
- Smarcamenti: Cornet parte **alle spalle** della linea sulla fascia sinistra (133,4-137,5) e prende il filtrante in
  corsa. Shipston taglia verso il limite dell'area (82,0). Nelle costruzioni i compagni restano larghi (terzini sulla
  linea laterale).

```
// FORMS / MENT in src/config.js; posizioni di squadra in game.js
linea_dif_difensori = clamp(0.55 * dist_palla_dalla_propria_porta, 10, 42)    // m dalla propria porta
blocco_difesa = { larghezza: 30, lunghezza: 22 }; scivola verso il lato del pallone
attacco: larghezza = tutta la larghezza (~70 m), la difesa sale fino a ~68 m dalla propria porta
velocità di rientro della linea ≤ ~5 m/s (corsa, non scatto)
```

### Livello 3: decisioni del portatore e raggio di pressione
Visto:
- Il **giallo non va sui difensori blu** nella metà campo blu: a 42,6-56 e a 65-71 il portatore blu conduce per 5-6 s
  col giallo più vicino a **5-10 m**.
- **Il pressing parte quando il portatore entra nel blocco giallo**: a 59,4 (centro, ~45-50 m dalla porta blu) il #5
  giallo va addosso. A 73,4 il difensore attacca McLennan **appena riceve** sulla trequarti.
- In area il portiere **esce** verso il limite dell'area piccola mentre l'attaccante carica il tiro (115,9-116,3).
- Il passaggio dell'utente (blu) non c'entra con l'IA. L'IA gialla, quando ha palla (98-107), **gira il pallone
  dietro** con passaggi corti sotto il pressing alto blu, e non si vede conduzione lunga.

```
// PRESSING in src/config.js (oggi da 10 m oltre metà campo, utente 60 = da tutto il campo)
se portatore_avversario nella propria metà difensiva e dentro il blocco (≤ ~10 m dalla linea di centrocampo del blocco):
    primo_uomo attacca (contrasto di fianco ammesso)
altrimenti:
    tieni la posizione nel blocco, distanza dal portatore ≥ ~5 m      // 49-56 e 65-71: nessuno lo attacca
alla ricezione sulla trequarti: il difensore più vicino attacca subito (73,4)
```
Nota: questo **non torna** con `PRESSING.utente: 60` («il computer va sul portatore da tutto il campo, come in Dream
League», Alex 25/11). Qui contro il blu il giallo non pressa i difensori. Da chiedere ad Alex: forse dipende dalla
mentalità o dal livello dell'avversario.

### Livello 4: fisica del pallone, controlli e gesti
Visto:
- Duello di spalla: nessuno cade, il portatore tiene (59,4-59,7; 73,5-74,5). Dopo un duello lungo il pallone può
  schizzare 4-5 m a ~10 m/s (74,6).
- Controllo in corsa: il pallone arriva alla freccia proprio mentre arriva il giocatore e lui non si ferma (137,5).
  Controllo di spalle: subito il giro col pallone alla suola (43,5-44,4).
- Carica: la barra dura fino a **0,6-0,65 s** (44,40-45,05; 115,7-116,3) e intanto si corre. Il calcio parte entro
  ~0,05-0,1 s dal rilascio, col pallone già a ≤0,7 m.
- Non ho visto scivolate né falli. Tiri e parate da vicino non si leggono a questa risoluzione: il tiro di 116,3 finisce
  in presa del portiere, quello di ~92,8 fuori.

```
// CARICA in src/config.js (piena 0.8, max 0.95: DLS arriva almeno a 0.65 s), DUELLO
mentre carichi: continua a condurre (velocità e tocchi normali)
al rilascio: calcia entro 0.1 s; se il pallone è oltre la portata, prima un tocco per avvicinarlo
duello spalla a spalla in corsa: chi ha palla resta in piedi e la tiene, salvo pallone che schizza via (raro)
```

### Livello 5: anomalie, limiti e «binari»
- **Possesso blu lunghissimo senza pressione** (42,6-82,3, 40 s): il blocco giallo aspetta. È coerente ma «passivo», e da
  noi va replicato solo se Alex conferma che DLS fa così sempre.
- Il **cronometro** corre a due velocità molto diverse (22,5× e 3-5×). È una scelta di gioco, non un errore.
- **Telecamera**: vicino all'area gira e guarda la porta in diagonale (75-81, 89-93, 113-120, 137-148). Su rinvio e angolo
  taglia a un'inquadratura fissa da dietro la porta (143-148). Il segnaposto e la freccia restano attaccati al
  giocatore, mai al pallone.
- Il ricevente di un filtrante arriva sul pallone proprio nel punto e nel momento giusti, senza correzioni visibili
  (137,1-137,5). Ipotesi: è un piccolo «binario», cioè la corsa del ricevente viene diretta al punto d'arrivo calcolato.
- Nessun blocco dell'IA visto in questo tratto.

---

## 4. Confronto con `docs/dls-misure.md` (partita del 28/11)
- Conduzione a ~6 m/s: **confermata** (4,5-6 m/s tipici, punte 7-8 m/s: 91,3-91,6; 139,5-139,7).
- Accelerazione: 1→5,5 m/s in 0,45 s (44,40-44,85), cioè ~10 m/s². **Confermata** (~9 m/s²).
- Cronometro: «90' in ~6 minuti veri»: in gioco 22,5× (90' = 4 min di gioco), a palla ferma 3-5×. **Confermato**, e
  combacia con il commento di `RITMO`.
- Barra di carica «visibile 0,1-0,4 s prima del calcio»: **da correggere**. Può durare **0,6-0,65 s** (lancio e tiro) e
  intanto si conduce.
- Telecamera: il cerchio occupa il 44% della larghezza, cioè ~42 m di campo inquadrati alla sua profondità. Combacia
  con i ~46 m.
- Nuovo: la distanza del pallone in conduzione (mediana 0,55 m, tocco ogni 0,5 s), la freccia a terra a 1-1,7 m, la
  croce gialla, i tre soli tasti (niente scatto).

---

## 5. Ipotesi da verificare (prove da registrare)
1. **Tocco e scatto**: chiedere ad Alex come si scatta in DLS (non c'è il tasto). Registrare 10 s di conduzione dritta
   piano e 10 s col joystick tutto inclinato in campo aperto. Se i tocchi restano ogni ~0,5 s col pallone a ≤0,7 m in
   tutti e due i casi, `COND.passoScatto` va portato vicino a `COND.passo`.
2. **Inversione col pallone e senza**: 5 inversioni di 180° col pallone e 5 senza, partendo in corsa piena, con
   l'erba e le linee in vista. Confermare che col pallone si scende a 1,5-3 m/s per ~0,4 s (pallone prima, corpo dopo,
   0,7-0,8 s in tutto) e misurare quanto si perde senza pallone, per decidere se `CORPO.perde` debba essere diverso per
   chi conduce.
3. **Raggio di pressione dell'IA**: tenere palla con un difensore fermo nella propria metà per 10 s, poi avanzare piano
   fino a centrocampo, con la minimappa in vista. Segnare a che distanza (o a quale linea del campo) il primo giallo
   parte verso il portatore. Qui non è partito a 5-10 m nella metà blu ed è partito a ~45-50 m dalla porta blu (59,4):
   così si sceglie fra `PRESSING.da` e `PRESSING.utente`.
4. (In più) **Croce gialla**: caricare un passaggio lungo e un tiro piano piano e vedere se la croce si sposta con la
   carica. Se sì, è il punto d'arrivo.

---

## 6. File prodotti
- `/home/user/video/dls-1.analisi/rapporto-parte1.md` (questo rapporto)
- `/home/user/video/dls-1.analisi/parte1/traccia.py`, `analizza.py`, `minimappa.py` (strumenti, ripetibili)
- `/home/user/video/dls-1.analisi/parte1/tr*.csv` (tracce a 20 fps), `tr*_NN.jpg` e `vis/v*_NN.jpg` (fogli annotati:
  segnaposto, linea rossa sul giocatore, cerchio viola sul pallone), `panor/p*.jpg` (panoramiche a 2,5 fps),
  `minimappa.txt`
- Primi piani in `/home/user/video/dls-1.analisi/tratti/` (00081.80, 00082.40, 00091.60, 00092.90, 00101.00, 00104.20,
  00115.40)
