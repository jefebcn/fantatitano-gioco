# DLS, partita dls-2, parte 3 (dal secondo 300 alla fine, 440 s): regole di gameplay

Video: `/home/user/video/dls-2.mp4` (2556×1180 dopo la rotazione, 60 fps). Tutti i tempi sono **secondi del video**.
Squadra di Alex: **Sander, in bianco** (segnaposto verde sopra il giocatore comandato; Son, Tiffoney, O'Neill, Cornet,
Mukiele), attacca verso la porta di **destra**. Avversario: **Alverca, in blu**. Controllato all'inizio: a 300-310 s il
segnaposto è sempre su un bianco e i tasti dicono «CALCIO ALTO / BASSO / FORTE» quando i bianchi hanno palla.
Il **pallone è giallo** (nella prima partita era bianco): si segue molto meglio.

Risultato finale 0-2 (Cornet 26', assist O'Neill; **Son 80'**, assist Tiffoney: è il gol di questo tratto, a 349,95-350,0).
Statistiche finali (429,6): tiri **1-9**, contrasti 4-5, passaggi 18-20, possesso 42-58%.

Gioco vero nel tratto: 300-333 · 336,5-349,9 (gol) · ~358-370,4 · 374,4-384,4 (fallo in area) · rigore 391,4-393,9 ·
394,4-415,2 · 418,9-423,3 (**fine partita a 423,3**). Il resto è replay, esultanza, cambi, menu.

**Come è misurato (vale per tutto il rapporto)**
- **Metro nuovo e più preciso: l'omografia dell'area di rigore.** Nel fotogramma 347,5 si vedono i 4 vertici dell'area
  (40,3 × 16,5 m); da lì si ricava la trasformazione schermo → campo. Verifiche: i pali della porta a 349,45 escono a
  **7,51 m** (veri 7,32: +2,6%); il cerchio di centrocampo a 344,0 (ellisse adattata ai pixel bianchi: 48,3 px/m e
  schiacciamento 0,277 alla riga 365) coincide con l'omografia di 347,5 alla stessa riga (49,3 px/m, 0,277); il cerchio a
  341,1 (61,6 px/m, 0,352 alla riga 563) e l'area a 412,4 (63,3 px/m, 0,336 alla riga 524) cadono sulla stessa curva.
  **Quindi la telecamera di gioco di DLS ha inclinazione e zoom fissi**: cambia solo dove guarda. Scala e schiacciamento
  dipendono solo dalla riga dello schermo: s(y) ≈ 62 + 0,073·(y − 540) px/m, k(y) ≈ 0,35 + 0,0004·(y − 540). Con questo
  le distanze in profondità non dipendono più da un'altezza del giocatore presunta (nella prima partita: 1,55, 1,65-1,70
  o 1,8 m a seconda della parte).
- **Pallone-giocatore**: distanza sul campo tra il punto a terra sotto il bacino e il punto a terra del pallone (centro +
  raggio). Il punto sotto il bacino viene dal segnaposto, che sta a un'altezza fissa sopra il giocatore (tarata nelle
  corse di lato: 2,10 «metri di schermo» per Son, 1,97 per Tiffoney); così il piede posteriore nelle corse in profondità
  non sporca la misura. Errore: ±0,05 m di lato, ±0,15-0,25 m in profondità.
- **Velocità**: spostamento del giocatore meno lo scorrimento dell'erba vicino ai suoi piedi (correlazione di fase su
  riquadri in tutta l'immagine, con una retta in y per la prospettiva), convertito con l'omografia. Finestra 0,3 s,
  errore ±15%.
- Script e fogli in `/home/user/video/dls-2.analisi/parte3/`: `traccia2.py` (segnaposto, corpo, pallone giallo, erba),
  `analizza3.py` (metri veri con l'omografia, tocchi), `omografia.py`, `cerchio.py`, `pool.py`; tracce a 20 fps e fogli
  annotati in `t20/` (lettera del tratto + numero del foglio, 0,8 s per foglio), panoramiche in `pano/`, primi piani in
  `tratti/` e `fotogrammi/`.

---

## 0. CONDUZIONE PALLA AL PIEDE (la priorità)

### 0.0 Prima partita → seconda partita

| Voce | Prima partita (dls-1, parti 1-3) | Seconda partita (dls-2, 300-440 s) | Esito |
|---|---|---|---|
| Distanza pallone-bacino in corsa | mediana 0,55-0,68 m (0,3-0,6 m tipico) | **mediana 0,86 m**, p25 0,67, p75 0,99 (236 letture, 7 tratti, 4,5-8 m/s) | **da correggere verso l'alto**: 0,6-0,9 m invece di 0,3-0,6 |
| p90 / massimo in conduzione | p90 0,97-1,0; massimo 1,1 (parte 2), 1,37 alla ricezione, 1,8 in un solo scatto (parte 3) | **p90 1,10, massimo 1,24 m**; oltre 1,2 m solo l'1,3% delle letture | **confermato il tetto ~1,1-1,25 m**; l'1,8 della parte 3 non si ripete |
| Distanza e velocità | cresce poco con la velocità (0,36 → 0,68 m) | **non cresce**: mediana 0,80 (sotto 5 m/s), 0,88 (5-6), 0,88 (6-7), 0,82 (7-8,3) | **confermato** (anzi, piatta tra 5 e 8 m/s) |
| Intervallo tra i tocchi | ~0,5 s (0,45-0,7, mediana 0,55) | **0,45-0,70 s, mediana 0,55 s**, uguale a 5,7 e a 7,4 m/s | **confermato** |
| Lunghezza del tocco | il pallone guadagna 0,25-0,45 m sul corpo; 2,5-3 m di campo | guadagna **0,4-0,6 m** (da 0,55-0,7 a 1,0-1,2 m); **3-4 m di campo** (5,7-7,4 m/s × 0,55 s) | confermato, un po' più lungo |
| Pallone alle spalle | mai, salvo i giri (12% nella parte 1, tutti nei giri) | **0%** nelle corse; solo nei giri di ricezione (343,85-343,95; 318,2-318,3) | **confermato** |
| Scarto laterale | pallone sulla linea di corsa | \|lato\| mediano **0,13-0,26 m** | confermato |
| Pallone e freccia | il pallone sta tra il corpo e la freccia (1,0-1,7 m) | nelle corse veloci il pallone **arriva sulla freccia** al massimo del ciclo (410,2-411,0; 347,0-347,6) | confermato: **la freccia è il tetto del guinzaglio** (ipotesi) |
| Velocità con palla | ~6 m/s, punte 7-8 | Son **7,4 m/s** mediana (6,9-8,3) a 346-349; Tiffoney 6,6; Son 5,7 nella corsa lunga | **confermata** |
| Accelerazione con palla | ~5-6 m/s² (parte 2), 10 (parte 1) | **5,4-8 m/s²** (5 casi), mediana ~7 | via di mezzo: **~7 m/s²** |
| Frenata | ~10 m/s² | 10-15 m/s² (343,7-344,0; 408,3-408,55) | confermata (o più forte) |
| Curva | taglio 90°: velocità al 60%; curva lenta: pallone a 0,25-0,4 m | curva in corsa a 6-7 m/s: **nessuna frenata, pallone sempre a 0,5-1,05 m**; la direzione cambia **a gradini, al tocco** (15-35° per tocco); taglio a 90° a 6 m/s: velocità al **40%** | **correzione**: in corsa la curva non accorcia il guinzaglio |
| Inversione 180° | sotto 2 m/s, 0,5-0,75 s; ordine discordante (parte 1: pallone prima; parte 3: corpo prima) | sotto **1,4 m/s**, **0,4-0,5 s**; **il pallone cambia lato prima del corpo** in tutti e 3 i casi | **confermato il «pallone prima»** |
| Carica mentre si conduce | sì, velocità e tocchi normali | sì: O'Neill carica 0,6 s (309,95-310,55) a 6-8 m/s | **confermato** |

### 0.1 I tratti misurati

| Tratto (s) | Chi | Cosa fa | Velocità (mediana, p10-p90) | Pallone-bacino: mediana / p90 / max | Tocchi (istanti) |
|---|---|---|---|---|---|
| 346,3-349,45 | Son | riceve in corsa, conduce dritto verso destra (di lato alla telecamera) fino al tiro del gol, difensore #12 alle spalle | **7,4 m/s** (6,9-8,3) | **0,86 / 1,10 / 1,23** | 347,10 · 347,60 · 348,20 (· 348,6) |
| 408,6-413,4 | Son | conduzione lunga (4,8 s) da centrocampo al limite dell'area, in diagonale verso la porta, con una curva | **5,7 m/s** (4,7-7,0) | **0,85 / 1,03 / 1,23** | 409,00 · 409,55 · 410,15 · 410,60 · 411,10 · 411,60 · 412,25 · 412,90 |
| 320,05-321,9 | Tiffoney | entra in area dalla sinistra in curva larga (~45°), poi cross/tiro a 322,0 | **6,6 m/s** (6,1-7,6) | **0,87 / 1,04 / 1,11** | 320,00 · 320,60 · 321,15 · (321,85 rallenta e calcia) |
| 366,35-367,15 | Tiffoney | dopo la ricezione corre verso destra, poi passa a Son (367,2) | **5,9 m/s** (5,3-6,5) | **0,96 / 1,17 / 1,19** | 366,10 · (366,75) · 367,10 |
| 368,2-369,05 | Son | riceve in corsa, conduce al limite caricando il tiro (368,6-369,05), tira fuori (369,1) | **7,2 m/s** (6,1-7,9) | **0,93 / 1,11 / 1,11** | 368,95 |
| 344,3-345,15 | Tiffoney | riparte dopo il giro (§0.3), poi passa a Son (345,25) | **5,0 m/s** (4,5-5,7) | **0,68 / 0,88 / 0,90** | 344,50 |
| 309,25-310,55 | O'Neill | riceve in corsa e conduce in diagonale verso l'area caricando il passaggio | **5,9 m/s** (5,2-7,6) | **0,98 / 1,14 / 1,17** | 309,60 · (310,15) |
| 382,3-382,85 | bianco in area (lento) | zig-zag lento tra due blu | 3,9 m/s (1,5-5,8) | 0,55 / 0,64 / 0,72 | — |
| **Tutti (senza 382)** | | | **6,5 m/s** | **0,86 / 1,10 / 1,24** (p10 0,57) | intervallo **0,45-0,70 s, mediana 0,55** |

### 0.2 Il ciclo di un tocco (visto, fogli `t20/C_08.jpg`, `t20/E_14.jpg`)
- Al tocco il piede davanti arriva sul pallone, che sta a **0,55-0,7 m** dal bacino (347,10; 347,60; 410,20; 410,62).
  Nei 0,25-0,3 s dopo il pallone si allontana fino a **1,0-1,2 m** e si ferma **sulla freccia bianca** di direzione; poi il
  giocatore lo raggiunge in altri 0,25 s e lo tocca di nuovo. È lo stesso «dente di sega» della prima partita, solo spostato
  di ~0,25 m più avanti.
- **Il pallone guadagna 0,4-0,6 m sul corpo per tocco**; in assoluto fa **3 m** di campo per tocco a 5,7 m/s e **4 m** a
  7,4 m/s. L'intervallo non cambia con la velocità: è il tocco che si allunga, non il ritmo.
- Dal piede più avanzato al momento del tocco il pallone è a contatto; a metà ciclo sta a ~0,3-0,6 m davanti alla punta
  (stima dai fogli: il pallone è 1-2 diametri davanti alla scarpa davanti).
- Ipotesi (come nella prima partita): con un periodo così regolare (0,55 s) e il massimo sempre sulla freccia, il pallone
  in conduzione è un punto «al guinzaglio» davanti al corpo, sincronizzato col passo, non un pallone che rotola libero.

### 0.3 Inversioni e giri (tre casi, tutti col pallone)

**A. Tiffoney, giro di 180° in ricezione (343,6-344,5, foglio `t20/C_04.jpg`)**

| t (s) | Cosa si vede |
|---|---|
| 343,60-343,70 | Corre verso sinistra a 4,3 m/s incontro al pallone che arriva; **la freccia punta già a destra** (343,70) |
| 343,80-343,85 | Ferma il pallone sotto i piedi (0,2 m), frenata da 4,3 a ~1,4 m/s in 0,3 s (**~10 m/s²**) |
| **343,90-344,05** | **Il pallone passa dall'altra parte per primo**: 0,4 → 0,9 m verso destra, mentre il busto è ancora piegato verso sinistra |
| 344,05-344,25 | Il corpo gira (direzione da −74° a +98° in ~0,4 s, cioè ~170°); il pallone aspetta sulla freccia a 1,0-1,05 m |
| 344,25-344,95 | Riparte: 1,4 → 4,6 m/s in 0,45 s (**~7 m/s²**), 5,5 m/s a 344,95; pallone di nuovo a 0,6-0,9 m |

Durata dal contatto alla corsa nella nuova direzione: **~0,45 s**. Pallone mai oltre **1,08 m**.

**B. O'Neill, giro di ~150° in ricezione caricando il passaggio (317,8-318,65, foglio `t20/G_01.jpg`)**
- La freccia punta in basso a destra già da 317,80, mentre lui va a sinistra incontro al pallone.
- 318,10: compare la barra di carica (tasto premuto **prima** di toccare il pallone). 318,15: contatto col sinistro.
- 318,20-318,35: il pallone passa **sotto il corpo** da sinistra a destra (0,15-0,33 m), velocità minima **0,9 m/s**.
- 318,40-318,55: il corpo ha finito di girare, il pallone è sulla freccia a 0,5-0,7 m; la barra è piena.
- ~318,65: parte il passaggio per Tiffoney. Il giro dura **~0,35 s**; la carica (0,5 s) copre tutto il giro e il passaggio
  parte solo a giro finito.

**C. Son, taglio di ~90° in conduzione a 6 m/s (408,2-408,65, `fotogrammi/giro408.jpg`)**
- 408,20: corre verso la telecamera a 6,2 m/s; la freccia punta già a destra.
- 408,30-408,45: **va sul pallone** (che era a 0,6-0,9 m davanti) e lo raggiunge sotto i piedi (0,16-0,3 m), frenando.
- 408,50-408,55: tocco di taglio: **il pallone va a destra per primo** (0,5-0,9 m di lato), il corpo guarda ancora in
  basso; velocità minima **2,5 m/s (40% di prima)**.
- 408,60-408,65: il corpo è girato e corre a destra; 2,5 → 5,2 m/s in 0,5 s (**~5,5 m/s²**).

**Regola comune** (3 casi su 3): input (freccia) → il giocatore **va sul pallone** se è lontano → **il pallone cambia
direzione per primo** → il corpo segue in 0,15-0,25 s. Mai il giocatore che gira attorno al pallone. Nella prima partita
la parte 3 aveva visto l'ordine opposto (corpo prima, pallone per ultimo) in un'inversione a 360 s: qui non si ripete.

### 0.4 Curve in corsa
- **Tiffoney 320,4-321,8** (a 6,2-8 m/s): la direzione passa da ~105° a ~150° **a gradini**, uno per tocco: 320,6 piccolo,
  321,1-321,25 (117° → 134°), 321,6-321,8 (137° → 151°). Al tocco il pallone è sul lato interno (lato −0,3/−0,47 m), poi
  torna in linea. **Nessuna frenata**, distanza 0,5-1,05 m come in rettilineo.
- **Son 409,55-410,0** (a 5,5-7 m/s): subito dopo il tocco di 409,55 la direzione gira di ~37° in 0,4 s (~90°/s); il
  pallone resta davanti (lato ≤ 0,36 m) a 0,65-1,1 m; la velocità sale invece di scendere.
- Diverso dalla prima partita (341,2-343,6 della parte 3: curva lenta, pallone a 0,25-0,4 m): **la curva stringe il
  guinzaglio solo quando si va piano**. In corsa la curva è fatta di tocchi che girano il pallone di 15-35° ciascuno.

### 0.5 Regole per il nostro motore (conduzione)
```
// COND in src/config.js (oggi: passo 1.16, passoScatto 1.24, guinzaglio 1.5, taglia 50, pausa 0.2)
avanti al tocco        = 0.55-0.7 m dal bacino (il piede davanti sul pallone)
avanti massimo         = 1.0-1.2 m: il punto della freccia; COND.guinzaglio 1.5 -> 1.2   // max visto 1.24
ritmo                  = un tocco ogni 0.55 s (0.45-0.70), uguale da 5 a 8 m/s       // COND.ritmo/pausa: tenere
tocco                  = pallone a v + ~1.5-2 m/s per 0.25-0.3 s, poi si ferma sul punto (binario, non rotolamento)
passoScatto            ~ passo: in scatto si allunga il tocco (v più alta), non la distanza dal corpo
curva (angolo < 50°):  niente frenata; ad ogni tocco il pallone prende la nuova direzione (15-35° per tocco),
                       il corpo segue; distanza come in rettilineo
taglio (~90°, COND.taglia 50):
    se il pallone è oltre 0.5 m: prima vai sul pallone (0.15 s), frenando a ~12 m/s²
    tocco di taglio: pallone nella nuova direzione a 0.5-0.9 m; velocità minima 40% (2.5 m/s da 6)
    il corpo gira 0.1-0.15 s dopo il pallone; riparti a ~5.5-7 m/s²
inversione (> 150°) o ricezione col giro:
    pallone sotto il corpo (0.15-0.3 m) e velocità < 1.5 m/s, il pallone passa dalla parte nuova per primo,
    il corpo gira in 0.3-0.4 s, il pallone aspetta sulla freccia (<= 1.1 m), poi riparti a ~7 m/s²
mai: pallone dietro il bacino in corsa (0% su 236 letture)
```

---

## 1. Tabella degli eventi chiave

| Timestamp (s) | Fase | Stato attivo | Trigger | Comportamento IA | Parametro stimato |
|---|---|---|---|---|---|
| 302,3-303,4 | costruzione bianca vicino alla propria area | Ricezione → Conduzione lenta | passaggio a Mukiele | nessun blu va su Mukiele | nessun blu entro ~8 m (302,8) |
| 303,6-304,0 | lancio | Carica | tasto tenuto | lancio lungo verso la fascia destra per Tiffoney | volo ~1,9 s (304,0-305,9) |
| 305,95-306,35 | ricezione del lancio | Ricezione con giro | pallone da dietro | Tiffoney si gira col pallone, velocità minima ~1,6 m/s | giro ~0,4 s |
| 309,25-310,55 | conduzione | Conduzione + carica | tasto tenuto 309,95 | conduce a 6-8 m/s caricando, passaggio per Cornet a ~310,6 | carica 0,6 s |
| 314,0-317,0 | blu in possesso al limite dell'area bianca | Difesa bianca | palla persa | tasti PRESSING / CAMBIA GIOCATORE | — |
| 317,8-318,65 | ricezione | CaricaInRicezione + giro | barra da 318,10 | O'Neill gira ~150° col pallone sotto, passa a giro finito | giro 0,35 s, carica 0,5 s |
| 320,0-321,95 | entrata in area | Conduzione in curva | — | i blu non entrano; Tiffoney rallenta a 2,8 m/s e calcia (322,0) | curva a gradini |
| 326,4 · 333,3 | palla ferma | Rimessa laterale · Punizione | uscita · fallo | — | — |
| 340,4-342,3 | blu in possesso a centrocampo | Difesa bianca | — | il bianco recupera a ~342,3 | — |
| 342,4 | passaggio | Ricezione | passaggio per Tiffoney | **X gialla** a terra dove arriverà il pallone | — |
| 343,6-344,5 | ricezione di spalle | Giro 180° | freccia girata prima del contatto | pallone prima, corpo dopo | 0,45 s; 10 m/s² e 7 m/s² |
| 345,25 | passaggio | Attacco | calcio | segnaposto su Son nello stesso fotogramma (345,20-345,25) | ≤ 0,05 s |
| 346,3-349,45 | contropiede | Conduzione veloce | — | il #12 blu e un secondo difensore corrono di fianco e dietro a 1-3 m **senza contrasto** (346,9-347,65) | 7,4 m/s; pallone 0,86 m |
| 349,0-349,45 | tiro | Carica tiro | tasto tenuto | barra ~0,45 s mentre conduce | — |
| 349,47 → 349,95-350,0 | tiro e gol | Tiro → Gol | rilascio | portiere a **5,7 m** dalla porta (linea dell'area piccola), tuffo a ~349,70 | 13 m in ~0,5 s = **~26 m/s**; reazione **~0,23 s** |
| 350,0 | gol | Sequenza del gol | pallone oltre la linea | punteggio aggiornato nello stesso fotogramma; replay e cambio blu (358,0) | ripresa ~357,8-358,9 |
| 366,0-367,2 | attacco | Ricezione → Conduzione → passaggio | — | Tiffoney passa a Son | — |
| 368,6-369,1 | tiro dal limite | Carica tiro → Tiro | — | tiro fuori | carica ~0,45 s |
| 369,6 | dopo il tiro | Attacco → «Difesa» | pallone calciato | **i tasti passano a PRESSING mentre il pallone vola** (fuori a 370,4) | 0,5 s dopo il tiro |
| 379,4-379,7 | recupero bianco in area blu | Difesa → Attacco | contrasto | — | — |
| 381,9-382,2 | conduzione in area | Palla persa | tocco verso la freccia | il blu #14 si mette sulla traiettoria e prende il pallone (382,2) | il pallone toccato verso un avversario a ~1,5 m |
| 384,3-384,5 | Cornet in area | Fallo | contatto in area | Cornet a terra, cronometro rallenta | — |
| 386,2-391,4 | rigore | Palla ferma | fallo in area | stacco, inquadratura da dietro il rigorista | ~5 s |
| 391,4-391,7 | rigore | Mira | joystick | freccia bianca accanto al pallone che indica la direzione | — |
| 391,8-393,15 | rigore | Rincorsa | tasto | rincorsa ~1,35 s, tiro a 393,15-393,2 **alto sopra la traversa** | il portiere **resta al centro, non si tuffa** |
| 393,9 | rimessa | Calcio di rinvio | rigore fuori | — | — |
| 403,2-404,4 | Tunguilyadi riceve vicino al cerchio caricando, poi passa a Son (404,3-404,4) | CaricaInRicezione | passaggio in arrivo | X gialla a ~1,5 m dai suoi piedi, sul punto d'arrivo | carica visibile 403,6-404,0 |
| 406,8-407,7 | ritorno del passaggio | Ricezione | — | Son lo ferma sotto i piedi (0,06 m a 407,70) e riparte | 1,9 → 5,6 m/s in 0,45 s (**8 m/s²**) |
| 407,8 | recupero | Cronometro | 90' | il cronometro **si ferma su 90:00 con «+3»** fino alla fine | 15,5 s veri di recupero |
| 408,3-408,65 | conduzione | Taglio 90° | freccia girata | va sul pallone, taglio, il pallone prima | velocità al 40%, 0,45 s |
| 408,6-413,4 | conduzione lunga | Conduzione | — | blu a 3-6 m che seguono, **nessuno entra** fino al limite dell'area | 4,8 s, 27 m circa |
| 413,6-414,6 | limite dell'area | Carica → contrasto | tasto | tre blu convergono, pallone conteso e fuori dal fondo (415,2) | — |
| 423,3 | fine | Fine partita | 90'+3 | — | — |

## 2. Livello 1: trigger e transizioni (macchina a stati)

**Visto**
- **Cambio di controllo al passaggio**: il segnaposto salta al ricevente nello stesso fotogramma del calcio (345,20-345,25;
  367,2; 318,65 → 318,8; 310,55-310,6). Confermato «≤ 0,1 s».
- **Carica prima della ricezione**: la barra compare 0,05 s prima del contatto (318,10 → 318,15) e il passaggio parte solo a
  giro finito (318,65), cioè 0,5 s dopo. Nella prima partita la carica tenuta faceva partire il gesto **al primo
  contatto**; qui c'è un giro in mezzo e il gesto aspetta che il corpo guardi la freccia (ipotesi: il passaggio parte
  quando il corpo è allineato con la mira).
- **Dopo il tiro i tasti passano subito alla difesa** (369,1 tiro, 369,6 PRESSING) mentre il pallone vola ancora: il
  possesso finisce con il calcio, non con l'uscita del pallone.
- **Cronometro**: in gioco **21,6-22,5×** (300,0 → 310,0 = 64:11 → 67:47; 346,0 → 349,2 = 77:48 → 79:00), uguale alla prima
  partita. Al rigore ~3× (391,4 → 393,0 = 87:09 → 87:14). **Nuovo**: nel recupero il cronometro resta fermo su 90:00 con
  l'etichetta «+3» (407,8-423,3), e la partita finisce dopo **15,5 s veri** (circa 3' di gioco se il recupero corre a
  ~12×, ipotesi).

```
// src/game.js (passaggi, carica) e RITMO in src/config.js
onCalcio(passaggio): controllato = ricevente                       // stesso fotogramma
onTastoTenutoPrimaDelContatto(): carica; al contatto se serve un giro: gira (0.35 s), poi calcia verso la mira
onTiro(): squadra.stato = DIFESA (tasti di difesa) entro 0.5 s, anche col pallone in volo
recupero: orologio fermo a 90:00, mostra "+N"; fine dopo N minuti a ritmo ridotto (ipotesi: ~15 s veri per +3)
```

## 3. Livello 2: IA senza palla

**Visto**
- **Difensori che accompagnano senza entrare** (confermato, 3 casi): Son 346,9-347,65 con il #12 alle spalle a ~2-3 m e
  un secondo blu che arriva spalla a spalla (~1 m, 347,3-347,65): nessun contrasto, Son segna. Son 408,6-413,4: blu a 3-6
  m per 27 m di corsa, nessuno entra finché non arriva al limite dell'area, dove ne convergono tre (413,6-414,6).
  Tiffoney 320,0-321,9: entra in area in curva senza essere attaccato.
- **Blocco blu davanti all'area**: il pallone si perde solo dove i blu sono in tanti (382,2 al limite dell'area piccola;
  414,3-414,6 sulla lunetta).
- Mukiele riceve vicino alla propria area (302,3-303,4) e nessun blu lo va a prendere (come nella prima partita: niente
  pressing sui difensori).

```
// PRESSING / PRESSIONE in src/config.js; IA dei difensori in src/game.js
difensore vicino al portatore che corre (> 5 m/s): accompagna a 1-3 m, non contrasta
contrasto solo quando: portatore al limite dell'area e 2-3 difensori entro ~3 m, oppure pallone toccato verso di lui
portatore nella sua metà campo: nessun pressing
```

## 4. Livello 3: decisioni del portatore

Poco materiale sull'IA: in tutto il tratto i blu tengono palla pochissimo (statistiche finali: **1 tiro**, 18 passaggi).
Due cose nuove:
- **L'IA intercetta i tocchi che vanno verso di lei**: a 381,9-382,2 il bianco tocca il pallone nella direzione della
  freccia, dove c'è il blu #14 a ~1,5 m, e il blu lo prende. Ipotesi: l'IA non va sul portatore ma sulla traiettoria del
  pallone dopo il tocco.
- **Il fallo in area dà rigore** (384,4 → rigore 386,2-393,2).

```
// decisione dei difensori IA in src/game.js
if (tocco del portatore passa entro ~1.5 m da un difensore) -> il difensore va sul pallone e lo prende
```

## 5. Livello 4: fisica del pallone, controlli e gesti

**Visto**
- **Tiro del gol** (349,47 → 349,95-350,0): **13,0 m** (omografia: pallone → centro della porta) in ~0,5 s, cioè
  **~26 m/s** di media, a giro verso il palo lontano. Confermati i 24-30 m/s.
- **Portiere sul gol**: a **5,7 m** dalla porta (sulla linea dell'area piccola) quando parte il tiro; braccio fuori a
  ~349,70 (**~0,23 s** dopo il tiro); a terra a 350,05. Confermati la posizione (~5 m) e la reazione (0,2-0,3 s) della
  prima partita.
- **Rigore**: freccia di mira accanto al pallone (391,4-391,7), rincorsa 1,35 s (391,8-393,15), tiro alto sopra la traversa
  (393,2-393,3); **il portiere resta in piedi al centro**.
- **Stop sotto la suola in ricezione**: Son 407,55-407,70 (pallone a 0,06-0,28 m) e Tiffoney 343,80-343,85 (0,2 m), poi
  primo tocco lungo fino a **1,0-1,25 m** mentre accelera (407,75-408,0; 344,05-344,25).
- **Carica**: tiri ~0,45 s (349,0-349,45; 368,6-369,05); passaggi 0,5-0,6 s (318,10-318,6; 309,95-310,55); lancio ≥ 0,4 s
  (303,6-304,0). Durante la carica si conduce normalmente.
- **X gialla** a terra: compare vicino ai piedi del giocatore di Alex che sta per ricevere, dove arriverà il pallone
  (342,4 Tiffoney; 403,2-404,0 Tunguilyadi, che intanto carica il passaggio di prima per Son). Conferma in parte
  l'ipotesi 4 della prima partita (punto d'arrivo); non ho potuto vedere se si sposta con la carica.

```
// TIRO_IA, PORTIERE, CARICA in src/config.js
tiro: ~26 m/s su 13 m (TIRO_IA.velocita 27: va bene)
PORTIERE: posizione sulla linea dell'area piccola (~5,5 m) con l'attaccante in area; reazione 0.2-0.25 s
rigore: rincorsa ~1.35 s; il portiere può restare al centro (ipotesi: sceglie un lato o il centro a caso)
ricezione: stop sotto la suola (<= 0.3 m) poi primo tocco lungo (1.0-1.25 m) mentre si accelera
```

## 6. Livello 5: anomalie, limiti e «binari»

- **Telecamera a inclinazione e zoom fissi** (§ Come è misurato): una sola omografia vale per tutto il gioco. Per noi vuol
  dire che la telecamera di DLS **non zooma** sull'azione: segue e ruota soltanto.
- **Pallone «sulla freccia»**: nelle corse veloci il pallone si ferma ogni 0,55 s proprio sul segno della freccia (410,2-411,0;
  347,0-347,6). È il «binario» della prima partita, con il punto d'arrivo legato all'indicatore di direzione.
- **Difensori che accompagnano senza contrasto** per 27 m (408,6-413,4).
- **Cronometro fermo su 90:00 nel recupero** (407,8-423,3).
- **I tasti passano alla difesa col pallone ancora in volo** dopo un tiro (369,6).
- **Portiere che non si tuffa sul rigore alto** (393,2-393,6).
- **Squadra IA innocua**: 1 tiro in tutta la partita (come nella prima: 0 tiri).

## 7. Ipotesi della prima partita: cosa dice questo tratto

| Ipotesi (dove) | Cosa si vede qui | Esito |
|---|---|---|
| Tocco e scatto: i tocchi restano ogni ~0,5 s col pallone a ≤ 0,7 m anche in scatto (parte 1, n. 1) | ritmo 0,55 s da 5 a 8 m/s; distanza piatta (0,80-0,88) ma **più lunga**: 0,86 mediana, 1,1 p90 | ritmo **confermato**; distanza ≤ 0,7 **no**: ≤ 1,2 m. `passoScatto ≈ passo` confermato. Come si scatta resta da chiedere ad Alex |
| Inversione col pallone: 1,5-3 m/s, pallone prima, 0,7-0,8 s (parte 1, n. 2) | 0,9-1,4 m/s nei giri di ricezione, 2,5 m/s nel taglio a 90°; pallone prima 3 volte su 3; **0,35-0,5 s** | ordine **confermato**, più rapido; senza pallone non misurato |
| Raggio di pressione dell'IA (parte 1, n. 3; parte 2, n. 3) | nessun pressing sul difensore che riceve vicino alla propria area (302-304); difensori che accompagnano a 1-3 m senza entrare | **confermato «niente pressing dietro» e «accompagna senza entrare»**; il raggio preciso no |
| Croce gialla = punto d'arrivo (parte 1, n. 4) | la X appare sul punto di ricezione dei passaggi in arrivo, vicino al ricevente (342,4; 403,2-404,0) | **confermato in parte** |
| Guinzaglio: mai oltre 1,1 m (parte 2, n. 1) | massimo 1,24 m; oltre 1,2 m l'1,3% delle letture | **quasi confermato**: tetto 1,2-1,25 m |
| Inversione: < 2 m/s, pallone sotto il corpo, 0,5-0,6 s, poi tocco ~1 m e 5-6 m/s² (parte 2, n. 2) | < 1,5 m/s, pallone sotto il corpo (O'Neill), 0,35-0,5 s, tocco d'uscita a 1,0-1,08 m, poi **~7 m/s²** | **confermato**, ripartenza un po' più forte |
| Carica e portiere (parte 2, n. 4) | tiro con carica 0,45 s da 13 m: il portiere resta sulla linea dell'area piccola e si tuffa a 0,23 s; gol | dato in più, non decisivo |
| Scatto lungo e dritto: oltre 1,2 m solo in scatto? (parte 3, n. 1) | corsa di 4,8 s (Son, 408,6-413,4) e corsa a 7,4 m/s (346-349): **mai oltre 1,24 m**, intervallo 0,55 s | **l'1,8 m della parte 3 non si ripete**; ritmo legato al passo confermato |
| Inversioni e curve a velocità diverse; in curva il pallone stringe a 0,25-0,4 m? (parte 3, n. 2) | in corsa (6-8 m/s) la curva **non** stringe (0,5-1,05 m) e procede a gradini al tocco | **correzione**: la stretta in curva vale solo da lenti |
| Portiere sui tiri da 18-22 m (parte 3, n. 3) | solo un tiro in porta da 13 m (gol) e un rigore | non verificabile qui |

## 8. Ipotesi da verificare (3 prove per la prossima partita)
1. **Distanza del pallone: 0,6 o 0,9 m?** Le due partite danno mediane diverse (0,55-0,68 contro 0,86 m). Registrare 5 s di
   corsa dritta **di lato alla telecamera** con lo stesso giocatore (Son) piano e in pieno, con l'area di rigore in vista.
   Con l'omografia dell'area (`parte3/omografia.py`) la misura non dipende più dall'altezza presunta del giocatore. Se torna
   0,85-0,9 m, il bersaglio di `COND` è 0,6-1,2 m (tocco-freccia); se torna 0,6 m, dipende dal giocatore o dalla partita.
2. **La freccia come tetto**: in campo aperto, inclinare il joystick poco e tanto (se la freccia si allontana di più col
   joystick tutto inclinato, il pallone dovrebbe seguirla). Misurare freccia e pallone negli stessi fotogrammi: se il
   massimo del pallone coincide sempre con la freccia, il «guinzaglio» di DLS è il punto della freccia.
3. **Giro con carica**: tenere premuto il passaggio prima di ricevere un pallone che arriva di spalle, tre volte, e una
   volta senza carica. Misurare quanto passa tra contatto e passaggio (qui 0,5 s con giro di 150°) per capire se il gesto
   aspetta che il corpo sia girato verso la mira.

## 9. File prodotti
- `/home/user/video/dls-2.analisi/rapporto-parte3.md` (questo rapporto)
- `/home/user/video/dls-2.analisi/parte3/traccia2.py`, `analizza3.py`, `omografia.py`, `cerchio.py`, `pool.py`,
  `pano.sh` (`analizza2.py` è la versione con la scala dall'altezza, superata)
- `parte3/t20/` tracce a 20 fps (`A`, `C`, `D`, `E`, `G`, `G2`, `H`) con fogli annotati; `parte3/scan/` passata a 10 fps
  su tutto il gioco; `parte3/pano/` panoramiche; `parte3/tratti/gol_01.jpg` (tiro del gol a 20 fps);
  `parte3/fotogrammi/` (fotogrammi di taratura e `giro408.jpg`)
