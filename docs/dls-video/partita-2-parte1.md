# DLS, partita dls-2: rapporto parte 1 (video 0-150 s)

Video: `/home/user/video/dls-2.mp4` (2556×1180 dopo la rotazione, 60 fps). Tutti i tempi sono **secondi del video**.

**Squadre (controllato all'inizio).** Squadra di Alex: **Sander, in BIANCO** (SAN, a destra nel tabellone: Son, Cornet,
Willock, O'Neill, Smit, Nacho Pérez…). Avversario: **Alverca, in BLU** (ALV). Nella minimappa il bianco è bianco e il blu è
**nero**. Nel primo tempo il bianco attacca verso **sinistra**. Novità grafica che conta per le misure: **il pallone è
giallo**, non bianco (gli scarpini arancioni non si confondono: hanno molto meno verde).

**Cosa c'è nel tratto**

| Secondi | Cosa succede |
|---|---|
| 0-28,5 | menu, formazioni, presentazione (niente gioco) |
| 28,5 | calcio d'inizio del bianco (cronometro 00:00) |
| 28,5-53,3 | possessi alterni a centrocampo; bianco 38,8-43,0 e 46,5-53,3 |
| 53,0-53,45 | tiro di Son (barra 53,00-53,40), fuori; rinvio dal fondo; replay 55,5-64 |
| 64,5-87,8 | **possesso blu lungo (~23 s)**; a ~78,9-79,1 scivolata del bianco controllato su un blu → «VANTAGGIO» |
| 88,0-109,2 | possesso bianco (Son 89-92 nella propria metà, giro palla, O'Neill 104,8-106, Cornet) |
| 108,30-108,75 | barra del tiro di Cornet; tiro ~108,8; **gol 0-1 a ~109,2** (tabellone aggiornato a 109,4) |
| 109,4-121,5 | esultanza, replay, **cartellino giallo a Nacho Pérez (116,5)** per il fallo di 79, infortunio di Chissumba (blu, 118-121) |
| 121,5 | calcio d'inizio del blu |
| 121,5-132,3 | possesso blu (~11 s) |
| 132,5-142,8 | possesso bianco: conduzione a centrocampo con duello spalla a spalla (135-139,7) |
| 143-150 | palla ferma vicino all'area sinistra, poi possesso blu |

**Come ho misurato** (strumenti in `/home/user/video/dls-2.analisi/parte1/`)
- `traccia2.py` (adattato da `scripts/video/traccia.py`): segue il segnaposto verde a 20 fps a piena risoluzione, trova
  testa e piedi del giocatore (toglie barra di carica, freccia a terra e linee del campo, queste con una trasformata di
  Hough) e il pallone giallo. Fogli annotati `seg/s*_NN.jpg`: linea rossa = asse del bacino e piedi, cerchio viola = pallone.
  Ho controllato a occhio ogni tratto usato.
- **Scala**: al calcio d'inizio (28,6) il cerchio di centrocampo è largo 1096 px (18,3 m → **60 px/m**) e alto 371 px
  (schiacciamento della profondità **k = 0,34**, come nella partita 1). I giocatori fermi vicino al cerchio misurano
  103-107 px, cioè **1,79 m**. In corsa la sagoma (testa-piede più basso) l'ho presa per **1,70 m**. Controllo col pallone:
  10-12 px = 0,19-0,22 m (giusto).
- **Distanza pallone-giocatore** = dal centro del pallone all'**asse del bacino** (mediana dei pixel di anche e cosce). Nei
  tratti di corsa **di lato alla telecamera** (A, B, C) uso solo la componente orizzontale, che sbaglia al massimo di
  ±0,1 m; in profondità l'errore sale a ±0,3 m (il piede più basso sullo schermo non è sotto il bacino), quindi i tratti
  D ed E sono meno precisi.
- **Velocità**: spostamento del segnaposto meno lo scorrimento dell'erba (correlazione di fase), ±20%. Controllo a mano in
  B: la linea di metà campo si allontana di ~2,6 m in 0,6 s (135,3-135,9) → 4,3 m/s, come lo script.
- Tocchi = minimi della distanza (il pallone torna sul piede), con risalita di almeno 0,15 m prima e dopo; controllati sui
  fogli (per esempio il sinistro sul pallone a 90,80-90,85).
- Riassunto ripetibile: `python3 riassunto.py`. Possesso letto dal tasto B (CALCIO BASSO / PRESSING) e squadre dalla
  minimappa: `minimappa2.py` → `minimappa.csv`. Barra di carica: `barra.py` → `barra.csv`.

---

## 1. CONDUZIONE PALLA AL PIEDE (priorità 1)

### 1.1 I tratti misurati (20 fps)

| Tratto (s) | Chi | Cosa fa | Velocità | Pallone-bacino: mediana / p10 / p90 / max | Tocchi (istanti) | Intervallo |
|---|---|---|---|---|---|---|
| **A** 89,25-92,35 | Son | corsa di lato verso sinistra nella **propria metà**, nessun blu entro ~4 m per 3 s | 3,7-4,6 m/s (finestre di 0,5 s) | **0,75** / 0,53 / 0,94 / **1,05** (n=59) | 89,70 · 90,15 · 90,85 · 91,45 · 91,90 | 0,45-0,70, **mediana 0,53** |
| **B** 135,30-137,55 | bianco (n. non leggibile) | corsa di lato verso sinistra sulla metà campo, due blu che rincorrono a 2-5 m | 3,6-5,3 m/s | **0,87** / 0,63 / 1,01 / **1,18** (n=42) | 135,90 · 136,55 · 137,15 | 0,60-0,65 |
| **B'** 137,6-139,65 | lo stesso | **duello spalla a spalla**: il blu n. 3 gli corre accanto per 2 s e non entra | 4,9-5,7 m/s | **0,83** / 0,66 / 0,99 / **1,01** (n=39; asse dal segnaposto) | 137,8 · 138,4 · 139,0 · 139,6 | 0,60 |
| **C** 48,95-51,70 | Cornet | corsa verso sinistra (un po' in profondità) verso l'area | 2,9-4,5 m/s | **0,81** / 0,55 / 1,03 / **1,14** (n=55; solo componente orizzontale, quindi per difetto) | 49,00 · 49,50 · 50,20 · 50,85 | 0,50-0,70, mediana 0,65 |
| **D** 46,55-47,95 | Son | ruba palla (46,55), conduce verso la telecamera, **taglio laterale di ~90°** (47,0-47,45), poi carica e passa (barra 47,60-47,95) | 5,0 → 2,8 → 4,4-4,7 m/s | 0,61 / 0,37 / 0,76 / 1,26 (n=25; 1,26 alla ricezione) | ~46,65 · ~47,15 · ~47,45 | — (tocchi corti) |
| **E** 104,50-106,05 | O'Neill | **controllo orientato** di spalle (104,80-104,85), giro di ~180° quasi fermo, conduzione lenta con curva di ~45-60° (105,4-105,65) | 1,2-3,8 m/s | **0,48** / 0,20 / 0,70 / 0,88 (n=20) | piccoli tocchi ogni ~0,2-0,3 s | — |
| **Tutti A-E** | | | | **0,74** / p25 0,61 / p75 0,91 / p90 **0,99** / max **1,26** (n=201); oltre 1,0 m l'8%, oltre 1,2 m lo 0% | | **0,45-0,70, mediana ~0,6 s** |

Nel tratto **non c'è uno scatto vero col pallone**: la conduzione più veloce misurata è ~5-6 m/s (B', 137,7-138,2).

### 1.2 Il ciclo del tocco (visto)
- Lo stesso **dente di sega** della partita 1: al tocco il pallone è a **0,4-0,6 m** dal bacino, nei 0,3-0,4 s dopo si
  allontana fino a **0,8-1,05 m** (A), **1,0-1,18 m** (B), **0,94-1,14 m** (C), poi il giocatore lo riprende. Quindi il
  tocco fa guadagnare al pallone **~0,4-0,5 m** sul corpo; in campo il pallone fa ~2,5 m per tocco (4,3 m/s × 0,57 s).
- Esempio A, 89,25-92,35 (componente avanti, m): 0,88 → 1,05 (89,45) → **0,55 (89,70, tocco)** → 0,83 (89,95) → **0,39
  (90,15)** → 0,77 (90,45) → **0,40 (90,85)** → 0,94 (91,20) → **0,58 (91,45)** → 0,84 (91,65) → **0,54 (91,90)** → 0,95 (92,35).
- **La freccia bianca a terra sta a ~1,0-1,1 m davanti al bacino**, e il pallone nel punto più lontano **ci arriva sopra**
  (A 90,40-90,55 e 91,10-91,20; C 49,80-50,05; B' tutto il duello). Il pallone sta sempre **tra i piedi e la freccia**,
  come nella partita 1 (parte 2 §1.2).
- **Mai pallone alle spalle**: in A, B, B' e C il pallone è davanti al bacino in tutte le 195 letture. L'unico passaggio
  dietro/sotto il corpo è nel taglio D (47,30-47,40), voluto e breve.
- **Di lato**: nelle corse di lato il pallone sta sulla stessa riga dei piedi sullo schermo, cioè alla stessa profondità:
  sta sulla linea di corsa (scarto ≤ 0,3 m, dentro l'errore in profondità).

### 1.3 Curve, tagli, giri (visto)
- **Taglio di ~90° con la corsa (D, Son, 47,0-47,45)**: Son corre verso la telecamera col pallone a destra del corpo.
  1. ~47,0-47,05: la freccia si gira a sinistra (l'input);
  2. 47,05-47,25: il pallone resta ancora dalla parte vecchia, 0,3-0,6 m a destra;
  3. 47,30-47,40: il pallone **passa davanti/sotto il corpo** dall'altra parte; 47,45: è a sinistra, 0,25-0,4 m;
  4. il corpo **non ruota quasi**: continua a guardare la telecamera e corre ancora in quella direzione (−60° → −80° →
     −104°): è il pallone che cambia lato, la corsa gira dopo e poco.
  Velocità: **5,0 m/s (46,55-46,75) → 2,8 m/s (46,75-47,00) → 4,4-4,7 m/s (47,0-47,45)**, cioè scende al **~55-60%** per
  ~0,25 s. **Conferma** la partita 1 (taglio a 90°: ~60% per ~0,3 s).
- **Giro di ~180° alla ricezione (E, O'Neill, 104,5-105,3)**: la freccia punta già a sinistra **prima che arrivi il
  pallone** (104,5); il pallone arriva da destra-alto, lui lo ferma col destro (104,80-104,85), lo tiene **sotto il corpo**
  (104,90-104,95, 0,07-0,2 m), poi **il pallone parte per primo** verso la freccia (105,00-105,10, 0,24-0,57 m) e **il
  corpo gira dopo** (105,05-105,25). Velocità 1,3-1,4 m/s. È un controllo orientato: la direzione la decide l'input dato
  prima del contatto. Conferma «pallone prima, corpo dopo» (partita 1, parte 1 §1.2) e «pallone sotto il corpo nel giro»
  (parte 2 §1.3).
- **Curva lenta (E, 105,40-105,65)**: la freccia gira di ~45-60° (da sinistra verso l'alto); il pallone resta **a 0,3-0,45
  m** ai piedi e segue la freccia. Conferma la partita 1 (parte 3: in curva 0,25-0,4 m).
- **Inversione di 180° in piena corsa**: **non c'è** in questo tratto (da cercare nelle parti 2 e 3).

### 1.4 Velocità e accelerazione col pallone
- Corsa col pallone **3,6-5,7 m/s** in tutti i tratti (mediane 4,2-5,0). Nessun tratto a 6,5-8 m/s come i contropiedi
  della partita 1.
- Ripartenza dopo il furto (D): da ~0 (Son fermo all'intercetto, 46,50) a **5,0 m/s** già nella finestra 46,55-46,75: il
  furto avviene in corsa, quindi non è un'accelerazione da fermo misurabile. Dopo il taglio: da 2,8 a 4,4 m/s in ~0,2-0,3 s
  (~6 m/s², ±50%: finestre troppo corte). *Ipotesi*: compatibile con i 5-6 m/s² della partita 1 (parte 2 §1.3).
- **Mentre carica si continua a condurre**: Son (47,60-47,95) carica il passaggio correndo verso la telecamera col pallone a
  0,2-0,5 m sulla freccia; il passaggio parte a ~48,0-48,05 e il segnaposto passa a Cornet a 48,10. Lo stesso a
  101,25-101,95 (carica di 0,75 s, pallone a 0,3-0,5 m davanti).

### 1.5 Duello spalla a spalla in conduzione (B', 137,6-139,65)
- Il blu n. 3 arriva da dietro (135-137, a 2-5 m) e dal 137,6 corre **accanto** al portatore, più vicino alla telecamera,
  per **~2 s**, senza contrasto. Il portatore va a ~5-6 m/s, il pallone resta **0,66-1,0 m davanti** e continua l'onda
  regolare (minimi ogni 0,6 s). Il duello finisce con la barra di carica (139,85-140,45) e la giocata.
- **Conferma** la partita 1 (parte 2 e parte 3: il difensore accompagna e non entra).

### 1.6 Prima partita → seconda partita

| Voce | Partita 1 (dls-1) | Partita 2 (questo tratto) | Esito |
|---|---|---|---|
| Distanza pallone-corpo in corsa | 0,55 m (p1, scala 1,55 m) · 0,52 corsa / 0,68 scatto (p2) · 0,60 (p3) | **0,74** (A-E), 0,75-0,87 nelle corse di lato a 4-5 m/s | **un po' più lontano: +0,1-0,2 m.** Una parte è il metodo: con la scala 1,55 m della parte 1 la mediana sarebbe 0,67. Regola: **0,6-0,9 m dal bacino in corsa** |
| p90 | 0,97 (p1), 1,0 (p3) | **0,99** | **confermato** |
| Massimo | 1,37 (ricezione), 1,1 (p2), 1,8 (scatto, p3) | **1,18** in corsa, 1,26 alla ricezione | confermato: in corsa **mai oltre ~1,2 m** |
| Al tocco / prima del tocco | 0,2-0,4 → 0,7-0,85 (p1); 0,57 → 0,88 (p2); 0,25 → 0,9 (p3) | **0,4-0,6 → 0,8-1,15** | stesso dente di sega, spostato di ~0,15 m in là |
| Intervallo tra i tocchi | 0,47-0,53 (p1), 0,50-0,55 (p2), 0,45-0,7, mediana 0,55 (p3) | **0,45-0,70, mediana ~0,6** (A 0,53; B 0,62; B' 0,60; C 0,65) | **confermato** (a 4-5 m/s forse un po' più lungo che a 6-7) |
| Lunghezza del tocco | +0,3-0,45 m sul giocatore, 2,5-3 m in campo | **+0,4-0,5 m** sul giocatore, ~2,5 m in campo | confermato |
| Pallone alle spalle | mai, salvo nei giri | mai in 195 letture di corsa; solo sotto il corpo nel taglio D | **confermato** |
| Freccia a terra | 1-1,7 m (p1), 1,1-1,2 m (p2), 1,0-1,3 m (p3) | **~1,0-1,1 m**; il pallone nel punto più lontano ci arriva sopra | confermato |
| Taglio a 90° | velocità al ~60% per ~0,3 s | **~55-60% per ~0,25 s** (5,0 → 2,8 → 4,5 m/s) | **confermato** |
| Chi gira prima nel cambio di direzione | pallone prima, corpo dopo 0,4-0,6 s (p1); nel giro da fermo corpo prima e pallone sotto (p2) | taglio in corsa e controllo orientato: **pallone prima, corpo dopo (~0,15-0,25 s)**; nel giro lento pallone **sotto** il corpo | confermato; la differenza di p2 vale per il giro da fermo |
| Curva | pallone ruota col corpo, 0,25-0,4 m in curva lenta | 0,3-0,45 m in curva lenta (E) | confermato |
| Conduzione mentre si carica | sì (p1) | sì (47,60-47,95; 101,25-101,95) | confermato |
| Durata della barra di carica | 0,6-0,65 (p1); 0,35-0,75 passaggi, 0,3-0,45 tiri (p2); tiri 0,3-0,45, lancio 0,8 (p3) | **0,30-0,75 s**, mediana ~0,5 (14 barre); tiri 0,40-0,45 (53,00; 108,30) | confermato |
| Duello spalla a spalla | il difensore accompagna senza entrare (p2: 2 s; p3: 1,8 s) | **2 s senza contrasto** (137,6-139,65), pallone fermo a 0,66-1,0 m | confermato |
| Velocità col pallone | 6-7,5 m/s nei contropiedi | 3,6-5,7 m/s (nessuno scatto nel tratto) | non confrontabile (manca lo scatto) |

### 1.7 Regola replicabile (aggiornata)
```
// COND in src/config.js; la conduzione in src/game.js
avanti_al_tocco  = 0.4-0.6 m dal bacino          // COND.vicino 0.5: confermato
avanti_massimo   = 0.8-1.15 m (sulla freccia)     // il punto più lontano dell'onda ≈ dove sta la freccia, ~1,05 m
guinzaglio       = 1.2 m                          // COND.guinzaglio 1.5 -> 1.2: mai oltre 1,18 in corsa (due partite)
ritmo            = un tocco ogni 0.5-0.65 s (mediana 0.55-0.6) a 4-7 m/s   // COND.ritmo / pausa
tocco            = pallone a v + ~0.8-1.0 m/s, guadagna 0.4-0.5 m e torna  // COND.passo ≈ 1.16-1.2 va bene
taglio ~90° in corsa:
    il pallone passa dall'altra parte (davanti/sotto al corpo) in ~0.3-0.4 s dopo l'input,
    la velocità scende al 55-60% per ~0.25 s, il corpo gira dopo e poco       // COND.taglia, CORPO.perde
ricezione con input già dato (controllo orientato):
    primo contatto -> pallone sotto (0.1-0.2 m) per ~0.1 s -> parte verso la freccia, il corpo gira 0.05-0.15 s dopo
curva lenta: pallone a 0.3-0.45 m, segue la freccia                          // COND.stretto
mentre carichi: continua l'onda normale; il calcio parte quando il pallone è al tocco (0.2-0.5 m)
duello di fianco: niente cambia nella conduzione (stessa onda, stessa distanza)
```
Rispetto alla partita 1 cambia solo una cosa: **la distanza tipica è un po' più lunga** (0,75 invece di 0,55-0,6 m
dal bacino, con onda tra 0,4 e 1,1 m). Il commento di `COND` («0,8-1 m davanti ai piedi») qui è **più vicino al vero**
di quanto dicevano i rapporti della partita 1, se lo si legge come **punto più lontano** dell'onda.

---

## 2. Tabella degli eventi chiave

| Timestamp (s) | Fase | Stato attivo | Trigger | Comportamento IA | Parametro stimato |
|---|---|---|---|---|---|
| 28,5 | calcio d'inizio | Kickoff | tocco | cronometro 00:00 fino al primo tocco | — |
| 32,25-32,50 | possesso perso | Attacco → Difesa | passaggio intercettato | tasti in difesa entro un fotogramma a 4 fps | ≤ 0,25 s |
| 46,30 | intercetto | Difesa → Ricezione | pallone che il blu perde verso Son | **il segnaposto passa a Son 0,25 s prima che tocchi il pallone** (46,55); sul giocatore di prima resta un **segnaposto grigio sbiadito** (46,30-46,45) | cambio di controllo anticipato |
| 46,55-47,45 | conduzione | Dribble_cut | freccia girata a 47,0 | pallone che passa sotto il corpo, velocità al 55-60% | taglio 0,4 s |
| 47,60-48,05 | passaggio | Charge_pass | tasto tenuto | barra 0,4 s mentre conduce; segnaposto a Cornet a 48,10 | ≤ 0,1 s dopo il calcio |
| 53,00-53,45 | tiro | Charge_shot → Dead_ball | tiro di Son fuori | rinvio dal fondo; replay 55,5-64 con cronometro fermo (09:10) | barra 0,4 s |
| 64,5-87,8 | possesso blu | Build_up (IA) | rinvio | il blu tiene palla ~23 s di fila | possesso IA lungo |
| ~78,9-79,1 | difesa bianca | Tackle (Alex) | scivolata del bianco controllato | il blu cade e resta a terra; il gioco continua | — |
| ~79,9-81 | difesa bianca | **Advantage** | fallo con il blu ancora in possesso | scritta **«VANTAGGIO»** sotto il tabellone dopo ~0,8-1 s, per almeno 1 s | vantaggio |
| 89,25-92,35 | possesso bianco nella propria metà | Dribble (nessun pressing) | — | nessun blu entro ~4 m per 3 s mentre Son conduce vicino alla propria area | raggio di pressing > 4-5 m qui |
| 101,25-101,95 | possesso bianco | Charge_pass | tasto tenuto | barra 0,75 s (la più lunga, rosso al ~90%) mentre conduce; croce gialla sul punto d'arrivo del pallone in volo (102,5) | carica fino a 0,75 s |
| 104,5-104,85 | ricezione | Controllo orientato | input dato prima del pallone | primo tocco verso la freccia, corpo che gira dopo | 0,15-0,25 s |
| 106,8-108,3 | attacco | Dribble in area | Cornet riceve alla lunetta | conduce ~1,5 s fra 2-3 blu che non entrano | — |
| 108,30-108,8 | tiro | Charge_shot | tasto tenuto | barra 0,45 s; il portiere resta tra porta e area piccola, braccio alzato, **niente tuffo** | — |
| ~109,2 | gol 0-1 | Goal | pallone alto sopra il portiere | tabellone 0-1 a 109,4; cronometro fermo a 25:42 fino a 121,5 | — |
| 116,5 | palla ferma | **Cartellino differito** | fallo di 79 | giallo a Nacho Pérez (bianco) **alla prima interruzione dopo il vantaggio** (dopo gol e replay), ~37 s di video dopo il fallo | — |
| 118-121 | palla ferma | Injury | fallo di 79 | «INFORTUNATO: Chissumba» (blu), poi calcio d'inizio | — |
| 121,5-132,3 | possesso blu | Build_up (IA) | calcio d'inizio | ~11 s di possesso | — |
| 135,3-137,55 | possesso bianco | Dribble + inseguimento | — | due blu rincorrono a 2-5 m senza contrasto | — |
| 137,6-139,65 | possesso bianco | Shoulder_duel | il blu n. 3 affianca | 2 s fianco a fianco, nessun contrasto | — |
| 139,85-140,45 | possesso bianco | Charge | tasto tenuto | barra 0,6 s | — |

---

## 3. Le regole per livello (solo cose nuove o confermate qui)

### Livello 1: transizioni e tempi
Visto:
- **Cronometro**: 106,4 → 109,2 = 24:27 → 25:30, cioè **22,5×** (come la partita 1). Fermo durante i replay (09:10 da 54
  a 64) e durante gol, cartellino e infortunio (25:42 da 109,4 a 121,5).
- **Segnaposto anticipato**: passa a chi prenderà il pallone **prima del contatto** (46,30 → 46,55; partita 1: fino a 1,7 s
  prima) e al ricevente ≤ 0,1 s dopo un passaggio (48,05 → 48,10).
- **Segnaposto grigio sbiadito** (nuovo): a 46,30-46,45 sul giocatore che aveva il controllo un attimo prima, a 85,0 su un
  altro bianco. *Ipotesi*: indica il giocatore precedente o il prossimo di «Cambia giocatore». Da chiedere ad Alex.
- **Vantaggio e cartellino differito** (nuovo): fallo da scivolata del bianco (~78,9-79,1) → scritta «VANTAGGIO» dopo
  ~0,8-1 s (79,9) per ≥ 1 s, il gioco continua; il giallo arriva alla prima interruzione (116,5, dopo gol e replay),
  seguito dall'avviso d'infortunio del blu (118-121).
- **Possessi** (dal tasto B, `minimappa.csv`): bianco 28,5-32,3 · 38,8-43,0 · 46,5-53,3 (6,8 s) · 88,0-95,5 (7,5 s) ·
  100,3-109,0 (8,8 s, gol) · 132,5-142,8 (~10 s); blu 32,5-38,5 · **64,5-87,8 (~23 s)** · 96,3-99,8 · 121,5-132,3 (~11 s).
```
// src/game.js, gestione falli: VANTAGGIO
al_fallo: se la squadra che lo subisce tiene il pallone -> mostra "VANTAGGIO" dopo ~0.8 s, non fischiare
          e metti il cartellino in coda; mostralo alla prossima palla ferma (anche dopo un gol)
// RITMO in src/config.js: gioco 22.5× confermato; cronometro fermo durante replay e avvisi
```

### Livello 2: senza palla e linea difensiva (minimappa, 4 al secondo, 357 fotogrammi)

| Misura (mediana, p10-p90) | Blu (IA) in difesa | Bianco in difesa (compagni IA di Alex) |
|---|---|---|
| linea dei 4 più arretrati, m dalla propria porta | 29,5 (13-50) | 44,0 (28-53) |
| lunghezza della squadra | 23,8 m (17-35) | 25,1 m (20-38) |
| larghezza | 39,3 m (30-50) | 34,0 m (29-46) |
| linea = a × baricentro attaccanti (m dalla porta) + b | **0,81 x − 7,9** (r = 0,93) | **0,83 x − 8,6** (r = 0,91) |
| baricentro attaccanti − linea | **16 m** (11-22) | — |
| portiere bianco dalla sua porta | 14,7 m (5-23) col bianco in possesso | 11,3 m (5-26) |

- **Conferma** la linea elastica della partita 1 (parte 3: 0,87 x − 9,6, 15 m dietro al baricentro) e **vale anche per la
  squadra di Alex** quando difende (nuovo).
- Portiere di Alex alto (mentalità «IN ATTACCO» scritta sotto la minimappa per tutto il tratto): 15 m in mediana, p90 23 m
  (partita 1: 19 m). Confermato a metà: alto, un po' meno.
```
// MENT / forma di squadra in src/game.js
lineaDifensiva = clamp(0.82 * baricentroAttaccanti - 8, 7, 52)   // stessa regola per IA avversaria e compagni
lunghezza squadra ~24-25 m, larghezza 34-39 m
```

### Livello 3: decisioni e raggio di pressione
- **L'IA non pressa chi conduce nella propria metà**: Son conduce 3 s vicino alla propria area (89,25-92,35) senza blu
  entro ~4 m. Conferma la partita 1 (parte 1: 5-10 m).
- **A centrocampo l'IA rincorre ma non entra**: 135,3-137,5 due blu a 2-5 m dietro; dal 137,6 uno affianca per 2 s
  senza contrasto. Alla lunetta (106,8-108,3) 2-3 blu attorno a Cornet non entrano e lo lasciano caricare il tiro.
- L'IA tiene palla a lungo (23 s e 11 s di fila): il dettaglio dei passaggi IA va guardato nelle parti 2 e 3.
```
// PRESSING / PRESSIONE in src/config.js
portatore nella sua metà difensiva: nessun pressing (distanza ≥ 4-5 m)
portatore in corsa a centrocampo: inseguire, affiancare, non contrastare di lato (≥ 2 s)
```

### Livello 4: palla, gesti, portiere
- **Tiro del gol** (108,30-~109,2): barra 0,45 s, pallone **alto**, sopra il braccio alzato del portiere che resta tra
  la porta e la linea dell'area piccola **senza tuffarsi**. Volo ~0,4 s; distanza dalla porta non misurabile con
  precisione (*stima* 11-15 m, dentro l'area).
- **Scivolata** del giocatore di Alex da dietro/di lato (~78,9-79,1): fallo, giallo (non rosso come nella partita 1), con
  infortunio del blu.
- **Croce gialla**: a 102,5 sta nel campo vuoto davanti al pallone in volo, sul punto d'arrivo (conferma partita 1, parte 2).
- **Controllo orientato** (104,80-105,10), vedi §1.3.

### Livello 5: anomalie e «binari»
- **Pallone al guinzaglio**: l'onda regolare (0,4-0,6 → 0,8-1,1 m ogni ~0,6 s) e il pallone fermo sulla freccia anche nel
  duello di 2 s confermano il «binario» morbido della partita 1.
- **Il portatore controllato non perde mai il pallone in conduzione** in questo tratto, nemmeno con un difensore accanto
  per 2 s.
- **Cartellino differito**: arriva ~37 s di video dopo il fallo, dopo un gol: da noi va messo in coda.
- **Segnaposto grigio** (46,30; 85,0): da capire con Alex.

---

## 4. Ipotesi della partita 1: cosa dice questo tratto

| Ipotesi (rapporto) | Qui | Esito |
|---|---|---|
| Tocco e scatto: in scatto i tocchi restano ogni ~0,5 s col pallone ≤ 0,7 m? (p1 n.1, p3 n.1) | nessuno scatto col pallone; a 4-6 m/s tocco ogni 0,45-0,70 s, pallone 0,4-1,15 m | **non verificabile qui**; la parte a 4-6 m/s è confermata |
| Inversione col pallone: 1,5-3 m/s, pallone prima, 0,7-0,8 s (p1 n.2, p2 n.2, p3 n.2) | nessuna inversione in corsa; taglio a 90° al 55-60% (47,0-47,45); giro da quasi fermo alla ricezione con pallone sotto e poi avanti (104,8-105,25) | **confermato per taglio e giro lento**, inversione in corsa da cercare |
| Raggio di pressione dell'IA (p1 n.3) | nessun pressing sul portatore nella sua metà (89-92), inseguimento senza contrasto a centrocampo (135-139,7) | **confermato** (≥ 4-5 m nella propria metà) |
| Croce gialla = punto d'arrivo (p1 n.4) | a 102,5 sul punto d'arrivo del pallone in volo | **confermato** |
| Guinzaglio in scatto ≤ 1,1 m (p2 n.1) | in corsa massimo 1,18 m | confermato per la corsa |
| Raggio di contenimento ~5 m (p2 n.3) | qui l'IA affianca a ~1 m (B') e non entra | in parte: non si ferma a 5 m, ma non entra |
| Carica e portiere (p2 n.4) | gol con carica 0,45 s, portiere fermo senza uscire | il portiere non è uscito: un caso solo |
| Portiere alto con «In attacco» (p3 n.3) | 15 m in mediana, p90 23 m | confermato a metà |

---

## 5. Ipotesi da verificare (prove da registrare)
1. **Scatto col pallone**: 5 s di conduzione dritta di lato alla telecamera, una volta con il joystick a metà e una tutto
   inclinato. Attesa: a 4-5 m/s pallone 0,4 → 1,1 m e tocco ogni ~0,6 s (qui); se in scatto il massimo resta ≤ 1,2 m e il
   tocco ogni ~0,5 s, `COND.guinzaglio` scende a 1,2 e `passoScatto` va vicino a `passo`.
2. **Inversione di 180° in corsa piena**, tre per lato, e tre tagli a 90° con il pallone dalla parte esterna. Attesa: taglio
   al 55-60% per ~0,25 s col pallone che passa sotto il corpo in 0,3-0,4 s (qui, 47,0-47,45); inversione 0,7-0,8 s
   (partita 1).
3. **Segnaposto grigio e vantaggio**: chiedere ad Alex che cos'è il segnaposto sbiadito (46,30; 85,0) e fare un fallo con
   l'avversario che tiene palla: vedere dopo quanto compare «VANTAGGIO» (qui ~0,8-1 s) e quando arriva il cartellino.

---

## 6. File prodotti
- `/home/user/video/dls-2.analisi/rapporto-parte1.md` (questo rapporto)
- `/home/user/video/dls-2.analisi/parte1/traccia2.py`, `analizza2.py`, `riassunto.py`, `minimappa2.py`, `barra.py`
- `/home/user/video/dls-2.analisi/parte1/seg/s*.csv`, `s*.txt`, `s*_NN.jpg` (tracce e fogli annotati a 20 fps: s46, s48,
  s89, s104, s135 sono i tratti usati; s38, s84, s100 scartati: contatto, giocatore lontano 33 px)
- `/home/user/video/dls-2.analisi/parte1/minimappa.csv` (possesso e forme di squadra, 4 al secondo), `barra.csv`
- `/home/user/video/dls-2.analisi/parte1/pan/`, `p5/`, `tr/` (panoramiche e primi piani: gol `tr/gol20.jpg`, fallo
  `tr/fallo.jpg`), `scan/all10.csv` (ricerca dei tratti a 10 fps)
