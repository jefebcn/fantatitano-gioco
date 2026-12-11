# DLS, partita dls-1, parte 3 (dal secondo 300 alla fine, 452 s): regole di gameplay

Squadra di Alex: Sander (blu), attacca verso la porta di **sinistra**. Avversario: Breda (giallo). Risultato 0-2 (gol di Son al
secondo 390,17 del video, minuto 82). Si gioca **10 contro 10** (espulsi Mol del Breda al 38' e McLennan del Sander al 50',
dalle statistiche finali), e la minimappa infatti mostra 10 icone per squadra.
Tratto di gioco vero: 300-346,6 · 351,5-364,3 · calcio d'angolo 364,3-~370,3 · 370,3-390,2 · replay 390,2-397,6 · 397,6-437,6
(fischio finale a 437,6, poi menu).

**Come è misurato (vale per tutto il rapporto)**
- Tempi: fotogrammi dell'originale (60 al secondo), letti a 10, 20 o 40 al secondo. Il tempo indicato è il secondo del video.
- Distanza tra pallone e giocatore: in primo piano, con il giocatore del segnaposto verde seguito in automatico. Attorno ai
  suoi piedi sono disegnati anelli a terra di 0,5, 1, 2 e 3 m. La scala orizzontale si ricava dall'altezza del giocatore
  (circa 1,8 m; dà 47-58 px/m nel video intero), quella in profondità moltiplicando per 0,36, lo schiacciamento del cerchio
  di centrocampo. Sul cerchio la scala è stata verificata: 53 px/m contro 51-55 px/m (414-416 s). La distanza è quella tra il
  centro del pallone e il punto a terra **in mezzo ai piedi**: dalla punta del piede vicino il pallone è circa 0,15-0,2 m più
  vicino. L'errore è di circa ±0,15 m, o ±25%.
- Velocità dei giocatori: spostamento rispetto alle linee del campo (cerchio di centrocampo, linee e lunetta dell'area), su
  fotogrammi presi ogni 0,4-1 s. Errore circa ±20%.
- Forma delle squadre: posizioni ricavate in automatico dalla **minimappa** (icone a maglietta blu e gialla), 5 volte al
  secondo, convertite in metri su un campo di 105 × 68 m. Sono 409 fotogrammi utili, quelli in cui le icone si contano bene.
  Il possesso è assegnato a mano, per finestre di tempo, guardando i fogli di contesto. A differenza della partita
  precedente (`dls-misure.md` §1), qui la minimappa si legge: icone pulite, 110-120 px ciascuna, e due icone sovrapposte
  fanno 170-260 px.
- File di lavoro e script: `/home/user/video/dls-1.analisi/parte3/` (`segui.py`, `anelli.py`, `minimappa.py`,
  `analisi_mm2.py`, fogli `K_*`, `E1_*`, `E3_*`, `G_*`, `I_*`, `ctx_*`).

---

## 0. CONDUZIONE PALLA AL PIEDE (la priorità)

### 0.1 I tratti misurati
| Tratto (s) | Chi | Velocità stimata | Letture | Distanza pallone-corpo: mediana | p90 | max | Tocchi (istanti) |
|---|---|---|---|---|---|---|---|
| 416,0-419,9 | Willock, campo aperto, difensore che segue | da ~1,5 (415,5-416,5) a ~3,7 (416,5-417,5) e ~5 m/s (417,5-418,5) | 39 | **0,60 m** | 1,0 | 1,0 | 416,45 · 417,05 · 417,7 · 418,15 · 418,7 · 419,4 |
| 336,2-338,1 | Son, difensore #8 alle spalle | **~6,2 m/s** (linea di metà campo che scorre) | 20 | **0,60 m** | 0,9 | 1,1 | 336,4 · 336,9 · 337,7 · 338,0 |
| 338,8-340,1 | Son, corsa lunga verso l'area | **~6-6,5 m/s** (angolo dell'area che scorre) | 14 | **1,0 m** | 1,3 | **1,8** | 339,3 · 339,8 |
| 387,6-389,4 | Son, difensore spalla a spalla, poi tiro del gol | corsa (non misurata) | 18 | **0,68 m** | 0,75 | 0,9 | distanza quasi costante, tocchi piccoli |
| 341,2-343,9 | n.13 al limite dell'area, in curva | lento (< 3 m/s, stima) | 26 | **0,43 m** | 0,7 | 0,8 | molti tocchi piccoli |
| 318,0-318,6 | O'Neill quasi fermo, poi gli rubano palla | ~0 | 6 | **0,40 m** | 0,45 | 0,6 | — |
| 359,4-360,2 | n.13 verso l'area, poi inversione | ~4-5 m/s | 9 | **0,75 m** | 1,0 | 1,0 | 359,5 · (359,9) · 360,3 |
| **Tutti** | | | **132** | **0,60 m** (p10 0,30) | **1,0** | **1,8** | intervallo **0,45-0,7 s**, mediana **~0,55-0,6 s** |

- Il pallone sta oltre 1,0 m solo nel **5%** delle letture e oltre 1,2 m nel **3%**: tutte nel tratto 338,8-340,1, il più
  veloce.
- I casi con il pallone a 2-4 m davanti **non sono conduzione**. A 402,4-404,2 Son insegue un passaggio nello spazio di
  Cornet (partito a ~401,2). A 304,0-306,4 insegue un lancio di Mukiele (barra di carica su Mukiele a 302,4-303,2). Si
  riconoscono perché il pallone è partito da un compagno, o è in aria.

### 0.2 Il ciclo di un tocco (visto)
- Il disegno che si ripete è un dente di sega. Al tocco il pallone è a 0,2-0,35 m. Nei 0,2-0,3 s dopo si allontana fino a
  0,8-1,0 m, poi il giocatore lo riprende in 0,2-0,3 s e lo tocca di nuovo. Esempi: 417,6-418,2 (0,6 → 0,4 → 0,8 → 0,9 →
  1,0 → 0,5) e 336,4-336,9 (0,3 → 1,0 → 0,8 → 0,4 → 0,45 → 0,25).
- **Intervallo tra due tocchi: 0,45-0,7 s, mediana ~0,55 s.** Cambia poco con la velocità: a ~2-5 m/s (Willock) 0,6 s, a
  ~6 m/s (Son) circa 0,5 s.
- **Lunghezza del tocco**, cioè quanto avanza il pallone tra un tocco e l'altro, pari a velocità × intervallo: ~1 m da
  lento, **2,5-3 m** a 5-6 m/s. Il pallone però non guadagna mai più di 0,7-0,8 m sul giocatore.
- Ipotesi: con le misure di `dls-misure.md` (frenata del pallone 4-6 m/s²), un tocco singolo che fa guadagnare 0,7 m in
  0,25-0,3 s e poi fa tornare indietro il pallone in altrettanto richiederebbe una frenata di circa 15-20 m/s². È molto più di
  un pallone che rotola libero. Quindi DLS probabilmente **guida il pallone in conduzione con una curva legata al passo** (un
  «binario» morbido), non con la fisica libera. Lo fa pensare anche il fatto che la distanza cambia poco tra 1,5 e 6 m/s.

### 0.3 Velocità e distanza
- La distanza cresce poco con la velocità: **~0,4 m da fermo o lento**, **~0,6 m tra 2 e 6 m/s**, **~1,0 m (max 1,8)**
  nella corsa più veloce (338,8-340,1, probabile scatto: ipotesi, non si vedono i comandi).
- Con l'avversario addosso il pallone non si allontana di più. Spalla a spalla (387,6-389,4) la distanza resta tra 0,5 e
  0,9 m, quasi costante. Con l'avversario davanti (318,0-318,6) resta a 0,3-0,45 m.
- La conduzione conferma **~6 m/s** (`dls-misure.md` §2.3): 6,2 m/s a 336-338 e 6-6,5 m/s a 338,8-340,1.

### 0.4 Curva (341,2-343,6)
- La freccia bianca di direzione a terra gira gradualmente da «sinistra» a «basso-sinistra» e torna a «sinistra»
  (341,6-342,8). Il pallone **resta sempre davanti, nella direzione della freccia**, e in curva si avvicina: **0,25-0,4 m**
  (342,0-342,8) contro 0,5-0,75 m in rettilineo (341,2-341,9 e 343,2-343,7). Il giocatore va lento (< 3 m/s, stima).
- Il pallone non resta mai fuori dalla traiettoria, né dietro o di lato oltre ~0,3 m.

### 0.5 Inversione a 180° (359,4-361,3, il caso più chiaro)
| t (s) | Cosa si vede |
|---|---|
| 359,4-360,0 | Conduce verso sinistra a ~4-5 m/s, pallone 0,4-1,0 m davanti a sinistra |
| **360,1-360,2** | La freccia di direzione si gira verso destra: comando invertito |
| 360,2 | Il pallone è ancora 0,75 m davanti, nella direzione vecchia; il corpo va ancora a sinistra |
| **360,3** | Il giocatore **arriva sul pallone e lo ferma** (0,2 m): frena andando verso il pallone, non gli gira intorno |
| 360,4-360,7 | Quasi fermo, il corpo ruota; il pallone resta dalla parte vecchia a 0,3-0,6 m |
| **360,8** | Il pallone passa **sotto il corpo** (0,1 m): viene tirato indietro con la suola |
| 360,9-361,3 | Pallone dalla parte nuova, 0,3-0,5 m davanti; riparte verso destra con la barra di carica (pressione gialla a 361,3) |

- **Durata: ~0,75 s** dal comando (360,15) al pallone che va nella direzione nuova (360,9).
- **Frenata**: da ~4-5 m/s a ~0 in circa 0,4-0,5 s, cioè ~10 m/s². Conferma la frenata di `dls-misure.md` §2.2.
- **Ordine**: prima il corpo frena e va sul pallone, poi il corpo ruota (360,4-360,8), **per ultimo il pallone** (360,8-360,9).
- Il giocatore **non supera mai il pallone e non gli gira intorno**. In nessuna delle 132 letture il pallone è alle spalle
  rispetto alla direzione di corsa. L'unica eccezione è questa inversione, voluta e breve (~0,5 s): lì il pallone resta dalla
  parte vecchia finché non viene tirato sotto il corpo.

### 0.6 Altre cose viste sulla conduzione
- Il **cambio di direzione da fermo** (318,0-318,6) tiene il pallone a 0,3-0,45 m. In quel tratto un avversario che arriva
  di fronte lo ruba (318,7-318,8).
- **Il comando di passaggio si dà anche col pallone lontano.** A 402,4-404,2 la barra di carica resta sotto Son per tutto
  l'inseguimento, con un riempimento fisso del ~10%. Il passaggio parte quando arriva sul pallone (404,2, verso Cornet). Il
  controllo passa al ricevente dopo ≤0,1 s (segnaposto su Cornet a 404,3).
- **Freccia di direzione** del giocatore comandato: un segno bianco a terra **1,0-1,3 m davanti ai piedi**. Il pallone in
  conduzione sta tra i piedi e la freccia (è un segno d'interfaccia: lo si nota soltanto).

### 0.7 Regole per il nostro motore (conduzione)
```
// COND (src/config.js) e la conduzione in src/game.js / src/fisica/
distanza bersaglio dal centro dei piedi al tocco: 0,25 m; massima dopo il tocco: 0,8-1,0 m
COND.guinzaglio: 1.5 -> 1.1   // DLS: 95% delle letture <= 1,0 m, massimo 1,8 m in scatto
COND.vicino 0.5               // confermato: il tocco parte quando il pallone torna a 0,25-0,5 m
COND.pausa: intervallo tra tocchi 0,45-0,7 s, mediana 0,55 s (conferma «un tocco ogni mezzo secondo»)
lento (v < 2 m/s):     pallone a 0,3-0,45 m, tocchi corti (~1 m)
corsa (2-6 m/s):       0,3 -> 0,9 m e ritorno, mediana 0,6 m, tocco = v * 0,55 s (2,5-3 m a 5-6 m/s)
scatto (> 6 m/s):      mediana 1,0 m, massimo 1,3-1,8 m (unico caso da guinzaglio lungo)
curva:                 if (angolo tra corsa e freccia > 20°) distanza massima *= 0,6   // 0,25-0,4 m in curva
avversario addosso:    la distanza massima non sale (COND.stretto 0.9: va bene, o 0,8)
inversione (coseno < COND.inverti):
    1. frena a ~10 m/s² andando VERSO il pallone (non attorno): COND.insegue
    2. ferma il pallone (suola) appena ci arriva
    3. ruota il corpo da fermo (~0,4 s)
    4. tira il pallone sotto il corpo dalla parte nuova (~0,1 s), poi riparte con il pallone a 0,3-0,5 m
    durata totale ~0,75 s; il pallone non va mai a più di 0,75 m
mai: pallone alle spalle del corpo rispetto alla corsa (se succede, frena e vai sul pallone: COND.dietro/dietroV)
```

---

## 1. Tabella degli eventi chiave

| Timestamp (s) | Fase | Stato attivo | Trigger | Comportamento IA | Parametro stimato |
|---|---|---|---|---|---|
| 300,0-302,4 | Rinvio del portiere giallo | Rinvio / palla lunga | Pallone uscito dal fondo | Rinvio lungo verso il centro; i blu lo vincono | Possesso giallo ~2,4 s |
| 302,4-303,2 | Riconquista blu | Lancio | Mukiele (blu) carica (barra visibile 0,8 s) | Lancio nello spazio per Son | Carica ~0,8 s |
| 313,2-313,4 | Contrasto 50/50 | Contesa del pallone | Pallone libero tra un blu e un giallo | Il giallo arriva da 2 m e lo vince col corpo | Scontro a ~0,5 m |
| 317,2-318,0 | Passaggio corto | Passaggio → controllo | Nacho Perez passa (barra 317,2) | Il controllo va a O'Neill in ≤0,6 s; O'Neill aspetta fermo | Pallone in viaggio ~0,7 s (317,3 → 318,0) |
| 318,7-318,8 | Perdita di palla | Conduzione → difesa | Il giallo #8 arriva di fronte e ruba in piedi | O'Neill fermo non reagisce fino a 319,5 | Contrasto in piedi da ~0,5 m |
| 318,8-320,4 | Contropressing blu | Difesa alta | Palla persa | Mukiele addosso a Leemans a 320,0; palla ripresa a ~320,4 | **Ripresa in 1,6 s**; baricentro blu non arretra |
| 335,0-335,9 | Pallone conteso in corsa | Conduzione | Il giallo #8 entra da dietro-sinistra | Son tiene il pallone (0,2-1,1 m) e continua | Difensore a ~1 m senza contrasto |
| 336,2-340,1 | Conduzione lunga | Conduzione veloce | — | Son a ~6-6,5 m/s verso l'area | Pallone mediana 0,6-1,0 m, tocco ogni ~0,5 s |
| 341,2-343,9 | Conduzione in curva al limite | Conduzione lenta | Tre difensori gialli addosso | Curva stretta col pallone a 0,25-0,4 m | Curva: distanza ×0,6 |
| 342,5 | Difesa gialla | Blocco basso | Portatore blu al limite dell'area | 3 gialli entro ~5 m dal portatore, **area vuota** salvo il portiere | Difensori sul pallone, non in linea |
| 344,15 → 345,3 | Tiro di Boniface | Tiro in area | Barra 344,95-345,25 | Il portiere si tuffa a 345,5; fuori, rinvio (345,99) | Tuffo ~0,2 s dopo il tiro |
| 359,4-361,3 | Inversione col pallone | Conduzione → inversione | Comando a 360,15 | Frena sul pallone, lo tira sotto, riparte | ~0,75 s; ~10 m/s² |
| 364,3-370,3 | Calcio d'angolo | Palla ferma | Pallone fuori dal fondo | Stacco di camera, sistemazione, cross | ~6 s dall'uscita al cross (X gialla di caduta a 370,5) |
| 378,5-381,0 | Portiere blu a centrocampo | Anomalia | Alex comanda il portiere (segnaposto su Kelly) | Kelly conduce sul cerchio di centrocampo | Portiere a ~50 m dalla sua porta |
| 386,5-388,9 | Avviso di cambio (Boniface → Kostis) | Interfaccia | Cambio di ruolo | Riquadro in alto a destra durante il gioco | 2,4 s |
| 387,6-389,45 | Conduzione col difensore a fianco | Conduzione contesa | Giallo spalla a spalla | Il difensore accompagna, non entra | Pallone 0,5-0,9 m |
| 389,0 → 389,47 | Carica del tiro | Tiro | Barra sotto Son | Tiro dal vertice lontano dell'area, ~20 m | **Carica 0,45 s** |
| 389,47 → 390,17 | Gol 0-2 | Pallone in volo | Tiro a giro sul palo lontano, alto | Portiere fermo col braccio alzato (389,85), tuffo a ~390,1-390,15 | **~27-28 m/s**; tuffo ~0,65 s dopo il tiro |
| 390,175 | Gol | Sequenza del gol | Pallone oltre la linea | L'interfaccia sparisce nello stesso fotogramma; replay fino a 397,6 | Ripresa del gioco **7,4 s** dopo il gol (replay saltabile) |
| 401,2 → 404,2 | Passaggio nello spazio | Inseguimento | Cornet passa avanti a Son | Son lo raggiunge in 3 s; il passaggio preparato parte all'arrivo (404,2) | Recupera ~3 m in 1,2 s |
| 410,0-413,5 | Portiere giallo col pallone | Parata → rinvio | Presa di Goos | Lo tiene ~3 s poi rinvio lungo; **entrambe le squadre salgono** | Baricentri +18 m in 3 s (6 m/s), dopo ~0,8 s |
| 414,4-415,5 | Stop di petto | Controllo pallone alto | Rinvio lungo che scende su Willock | Petto a 414,6, pallone ai piedi a 415,5 | ~0,9 s dal petto al piede |
| 421,6-423,2 | Uscita del portiere | Portiere fuori dai pali | Cornet entra in area palla al piede (~18-20 m) | Goos esce da 422,2-422,4 e si butta sui piedi a 423,2 | Uscita ~8-10 m in ~0,8 s; respinge il tiro |
| 424,5-427,3 | Portiere giallo col pallone | Rinvio | Pallone respinto | Lo tiene ~2,5 s e lo rinvia; i blu salgono (+17 m in 3,8 s) | Reazione ~0,7 s |
| 433,7-435,2 | Dribbling dell'IA | Conduzione IA contro difensore | Balard ruba e punta Willock | Willock aspetta a 1,5 m; Balard lo salta (434,7-435,1) | Raggio di attesa del difensore ~1,5 m |
| 433,7-437,4 | Transizione difensiva blu | Ripiegamento | Palla persa | Baricentro blu fermo 1,3 s, poi arretra a ~3 m/s | **Reazione ~1,3 s** |
| 437,6 | Fine | — | 90'+3 | Fischio finale | Orologio: 37 minuti di gioco in 130 s reali (×17) |

---

## 2. Livello 1: trigger e transizioni (macchina a stati)

**Visto**
- **Passaggio**: il segnaposto passa al ricevente subito dopo il calcio. A 404,2 → 404,3 (≤0,1 s), lo stesso a
  317,3 → ≤317,9.
- **Barra di carica**: compare sotto il segnaposto mentre il tasto è premuto. Si riempie (389,0 → 389,45; 361,0 → 361,3;
  343,7 → 344,1) e sparisce nell'istante del calcio. Col pallone lontano resta ferma finché il giocatore non lo raggiunge
  (402,4-404,2).
- **Perdita di palla → ripiegamento**: nei due casi misurati a centrocampo i blu non arretrano subito.
  - 318,8: il baricentro blu resta a 46-51 m e un blu va subito addosso al portatore (Mukiele a 320,0). Palla ripresa in 1,6 s.
  - 433,7: il baricentro blu resta fermo **~1,3 s** (433,4-434,8), poi arretra a ~3 m/s (435,0-437,4).
- **Portiere avversario col pallone → tutti salgono**: a 410,0 il baricentro blu passa da 28 a 46 m e quello giallo da 22 a
  36 m tra 410,8 e 413,6, cioè **~6 m/s per ~3 s**, con **0,8 s** di ritardo. A 424,5: blu da 21 a 38 m tra 425,2 e 428,0,
  ~4,5 m/s, ritardo **0,7 s**.
- **Gol**: l'interfaccia sparisce nello stesso fotogramma in cui il pallone entra (390,175). Il calcio d'inizio arriva a
  397,6 dopo il replay.

**Pseudocodice**
```
// src/game.js (gestione del possesso) + MENT / PRESSING in src/config.js
onPassaggio(): controllato = ricevente               // ritardo <= 0,1 s (CAMBIO.pausa resta per i cambi manuali)
onPallaPersa(squadra):
    vicino = compagno più vicino al nuovo portatore
    vicino.stato = PRESSA                            // subito: contropressing (Mukiele, 318,8 -> 320,0)
    altri.stato = TIENI_POSIZIONE per 1,0-1,3 s      // ritardo di reazione del blocco
    poi altri.stato = RIENTRA a ~3 m/s (corsetta, non scatto)
onPortiereAvversarioPrende():
    dopo 0,7-0,8 s: tutti (entrambe le squadre) salgono verso la porta di chi difende la presa a 4,5-6 m/s per ~3 s
onTiroCarico(): barra 0,3-0,8 s; il colpo parte al rilascio
onComandoPassaggioConPalloneLontano(): metti in coda; esegui al primo contatto        // 402,4-404,2
```

---

## 3. Livello 2: IA senza palla e linea difensiva (dalla minimappa)

**Visto (409 fotogrammi; gialli in difesa in 354, blu in difesa in 55)**
| Misura | p10 | **mediana** | p90 |
|---|---|---|---|
| Gialli in difesa: lunghezza della squadra (giocatori di movimento) | 14 m | **23 m** | 33 m |
| Gialli in difesa: larghezza | 26 m | **42 m** | 55 m |
| Gialli in difesa: linea (media dei 4 più arretrati), metri dalla propria porta | 14 m | **29 m** | 41 m |
| Gialli in difesa: ultimo difensore, metri dalla propria porta | 7 m | **25 m** | 37 m |
| Baricentro blu meno linea gialla | 11 m | **15 m** | 21 m |
| Attaccante blu più avanzato meno ultimo difensore giallo (>0 = in gioco) | −3,3 m | **+3 m** | +11,5 m |
| Blu in attacco: lunghezza / larghezza | 17 / 30 m | **26 / 36 m** | 40 / 43 m |
| Gialli in attacco: lunghezza / larghezza (poco campione) | 14 / 27 m | **23 / 36 m** | 26 / 48 m |
| Blu in difesa: linea, metri dalla propria porta (poco campione) | 45 m | 53 m | 68 m |
| **Tutto il blocco** (18 giocatori di movimento): lunghezza | 25 m | **30 m** | 45 m |
| Portiere blu, metri dalla sua linea di porta (blu in possesso) | 7,5 m | **19 m** | 28 m |
| Portiere giallo, metri dalla sua linea di porta | 2 m | **5 m** | 16 m |

- **Linea elastica**: linea gialla = −9,6 + **0,87** × baricentro blu (metri dalla porta gialla). La linea segue quasi uno a
  uno il baricentro di chi attacca e gli sta ~15 m dietro.
- **Niente trappola del fuorigioco visibile**: in più del 10% dei fotogrammi un blu sta oltre l'ultimo difensore di più di
  3 m. Nel tratto non si è visto nessun fuorigioco fischiato.
- **Blocco basso al limite (342,5)**: tre gialli si stringono sul portatore entro ~5 m, davanti all'area. Dentro l'area c'è
  solo il portiere. Ipotesi: i difensori seguono il pallone, non una zona fissa davanti alla porta.
- **Spalla a spalla (387,6-389,4)**: il difensore giallo corre a fianco di Son a ~1 m per 1,8 s senza entrare in contrasto e
  lascia partire il tiro.
- **Difensore comandato da Alex contro l'IA (434,0-435,1)**: Willock aspetta a ~1,5 m; il giallo lo salta di lato.

**Pseudocodice**
```
// MENT, PRESSING, DEF e la funzione della forma di squadra in src/game.js
lineaDifensiva = clamp(0.87 * baricentroAttaccanti - 9.6, 7, 52)        // metri dalla propria porta
lunghezzaSquadra in difesa: 23 m (14-33); larghezza 42 m (26-55)
lunghezzaSquadra in attacco: 26 m; larghezza 36 m
blocco totale (tutti e 18 i giocatori di movimento) <= ~30 m (p90 45): tutta la partita si gioca in 30 m
pallone al limite dell'area: 2-3 difensori convergono sul portatore (raggio ~5 m), nessuno resta sulla linea di porta
fuorigioco: la linea non sale apposta per lasciarlo; tollera attaccanti oltre la linea di 0-3 m
portiere della squadra in attacco (mentalità "In attacco", la scritta sulla minimappa): 19 m (7-28) fuori dalla porta
portiere della squadra in difesa: 5 m (2-16)
```

---

## 4. Livello 3: albero decisionale del portatore

**Visto**
- **L'IA gialla ha pochissimo pallone**: 5 finestre di possesso brevi (300-302,4; 313,4-314; 318,8-320,4; 410-413,5;
  424,5-427,3; 433,7-437,5). Le statistiche finali dicono **tiri 0-11, passaggi 14-20, contrasti 5-1, possesso 31-69%**.
- **Il portiere IA tiene il pallone ~2,5-3 s e poi rinvia lungo verso il centro** (410,0-413,0; 424,5-427,0). Tutti e due i
  rinvii vengono ripresi dai blu (414,4 e 427,5).
- **Il portatore IA punta il difensore e prova il dribbling**: Balard contro Willock fermo a 1,5 m (434,0-435,1). Il giallo
  #8 conduce finché Mukiele non gli è addosso a meno di 1 m (319,2-320,3) e perde il pallone senza scaricarlo. Ipotesi: in
  mezzo al campo l'IA non scarica il pallone con l'avversario a 1,5 m; lo scarica solo dopo aver saltato l'uomo (Balard →
  Sowah a ~436).
- **Gli uomini di Alex** (non IA, per confronto): tiro da ~20 m dal vertice lontano dell'area con il difensore a fianco
  (389,47); tiro in area dopo 0,8 s di conduzione (345,3); passaggio in profondità (401,2).

**Pseudocodice**
```
// TENUTA, PASSA, TIRO_IA in src/config.js; decisione del portatore IA in src/game.js
portiereIA con pallone in mano: tieni 2,5-3 s, poi rinvio lungo verso il centro (RINVIO.attesa sale da [.4,.7])
portatoreIA a centrocampo:
    if (avversario davanti a 1,5-3 m e fermo) -> dribbling di lato (non scarica)
    if (avversario < 1 m e già in contrasto) -> perde il pallone spesso (contrasti 5-1 vinti dai gialli, però)
    dopo aver saltato l'uomo -> passaggio al compagno più avanti entro ~1 s
raggio di pressione oltre il quale l'IA smette di avanzare: < 1,5 m (ipotesi, 2 casi)
```

---

## 5. Livello 4: fisica del pallone, controlli e gesti

**Visto**
- **Tiro del gol**: partito a ~389,47 (la barra sparisce), in porta a 390,17. Fa ~20 m in ~0,7 s, cioè **~27-28 m/s di
  media**. A 389,85-390,15 il pallone percorre 8,2 m nella sola direzione della lunghezza in 0,3 s. Va a giro verso il palo
  lontano, alto. Conferma i 24-30 m/s di `dls-misure.md` §3.4.
- **Portiere sul gol**: alle 389,85 è fermo col braccio alzato, quindi il primo movimento arriva ≤0,4 s dopo il tiro. Il
  **tuffo parte a ~390,1-390,15, circa 0,65 s dopo il tiro**, col pallone già a ~1 m dalla porta: troppo tardi. È più lento
  dello 0,4 s misurato nella partita precedente; può dipendere dal tiro a giro sul palo lontano (ipotesi).
- **Tiro di Boniface** (345,3): il portiere si tuffa a 345,5 (~0,2 s); il pallone esce, rinvio dal fondo.
- **Uscita del portiere** (421,6-423,2): Goos lascia l'area piccola a 422,2-422,4, quando Cornet è a ~18-20 m dalla porta e
  palla al piede. Fa 8-10 m in ~0,8 s (~10-12 m/s: ipotesi, scatto) e **si butta sui piedi di Cornet** a 423,2, insieme al
  tiro (barra 422,8-423,1). Pallone respinto, Cornet a terra (423,4-424,0).
- **Stop di petto** di un rinvio lungo (414,6): pallone sul petto a 414,6-414,7, rimbalzi vicino al corpo 414,8-415,4,
  pallone ai piedi a 0,3-0,5 m a 415,5. Il controllo dura ~0,9 s.
- **Contrasto in piedi frontale** (318,7): il giallo arriva di fronte su O'Neill fermo e prende il pallone senza scivolata.
  Nel tratto **non si vede nessuna scivolata**.
- **50/50** (313,2): vince chi arriva con il corpo tra avversario e pallone.
- **Carica**: tiro 0,45 s (389,0-389,45), tiro 0,3 s (345,0-345,25; 422,8-423,1), lancio ~0,8 s (302,4-303,2).

**Pseudocodice**
```
// PORTIERE, PARATA, CONTRASTO, AIR in src/config.js
tiro forte: 27-28 m/s medi su 20 m (TIRO_IA.velocita 27: confermato)
PORTIERE.reazione: [.05,.18] va bene sui tiri centrali; sul tiro a giro al palo lontano DLS si tuffa a ~0,65 s (ipotesi)
uscita del portiere: if (attaccante con palla a < 20 m dalla porta, centrale, nessun difensore in mezzo) esci a scatto
    e buttati sui piedi quando parte la carica del tiro (PORTIERE.area 16.5 -> ~20)
stop di petto: pallone ai piedi dopo ~0,9 s (AIR.stop)
contrasto in piedi: parte da ~0,5 m frontale contro un portatore fermo o lento (CONTRASTO.portata .45: confermato)
priorità: contrasto in piedi > scivolata (0 scivolate in 137 s di gioco)
```

---

## 6. Livello 5: anomalie, limiti e «binari»

- **Portiere blu altissimo**: con i blu in possesso sta a 19 m dalla porta in mediana, 28 m al p90 (minimappa). A 378,5-381,0
  Kelly (portiere, segnaposto verde: lo comanda Alex) conduce sul cerchio di centrocampo, a ~50 m dalla sua porta. Ipotesi:
  la mentalità «In attacco» alza anche il portiere, oppure DLS lascia comandare il portiere come un giocatore di movimento.
- **Area vuota in difesa** (342,5): i gialli vanno tutti sul portatore e lasciano libera l'area.
- **Ritardo di ripiegamento di ~1,3 s** dopo la palla persa (433,7-435,0); poi si rientra a ~3 m/s, non di scatto.
- **Conduzione «su binario»** (ipotesi, §0.2): il dente di sega 0,25 → 0,9 m con periodo ~0,55 s è quasi uguale tra 1,5 e
  6 m/s. Il pallone torna verso il piede più in fretta di quanto farebbe rotolando libero.
- **Il difensore a fianco non contrasta** (387,6-389,45): corre accanto all'attaccante e lascia partire il tiro del gol.
- **Avviso di cambio** (386,5-388,9): il riquadro dell'interfaccia copre un pezzo di campo durante l'azione del gol.
- **Squadra IA quasi innocua**: 0 tiri in tutta la partita e 14 passaggi.

---

## 7. Conferme e correzioni a `docs/dls-misure.md`
| Voce | Partita precedente | Qui (parte 3) | Esito |
|---|---|---|---|
| Conduzione | ~6 m/s | 6,2 e 6-6,5 m/s; da ~1,5 a ~5 m/s in accelerazione | **confermata** |
| Frenata | ~10 m/s² | ~10 m/s² nell'inversione (4-5 m/s → 0 in 0,4-0,5 s) | **confermata** |
| Tiro | 24-30 m/s | ~27-28 m/s sul gol | **confermato** |
| Reazione del portiere | primo movimento 0,1-0,3 s, tuffo 0,4 | primo movimento ≤0,4 s, tuffo **0,65 s** (tiro a giro al palo lontano); 0,2 s sul tiro di Boniface | **da distinguere per tipo di tiro** |
| Barra di carica | 0,1-0,4 s | tiro 0,3-0,45 s, lancio 0,8 s | confermata (il lancio dura di più) |
| Durata della partita | 90' in ~6 min | 37 minuti di gioco in 130 s (×17; ~5,2 min per 90' senza recupero) | **confermata** |
| Minimappa | «dati troppo sporchi» | leggibile con icone di 110-120 px e un filtro per area | **correzione**: si può usare |
| Pallone in conduzione (`COND`, video del 25/11) | 0,8-1 m davanti ai piedi, un tocco ogni ~0,5 s | mediana 0,6 m dal centro dei piedi (~0,45 m dalla punta), p90 1,0; tocco ogni 0,55 s | intervallo **confermato**, distanza **un po' minore** |

---

## 8. Ipotesi da verificare (3 prove da registrare nella prossima partita)
1. **Conduzione in scatto, lunga e dritta** (almeno 4 s a campo aperto, tenendo lo scatto, filmata vicino a una linea
   trasversale). Serve a dire se il pallone va oltre 1,2 m solo in scatto (qui un solo tratto, 338,8-340,1, max 1,8 m) e se
   l'intervallo tra i tocchi resta ~0,55 s o si allunga. Se resta 0,55 s con la distanza che cresce, il «binario» del §0.2 è
   legato al passo.
2. **Tre inversioni a 180° e tre curve a 90°**, a velocità diverse (da corsetta a scatto). Servono a misurare se i 0,75 s
   dell'inversione e il pallone tirato sotto il corpo valgono sempre, o se in scatto DLS fa un giro largo col pallone. In
   curva va controllato il pallone a 0,25-0,4 m (stringe sempre?).
3. **Il portiere sui tiri da 18-22 m**: tre tiri centrali e tre a giro sul palo lontano, con la carica piena. Serve a vedere
   se il tuffo tardivo (0,65 s) dipende dal tiro a giro o dalla distanza. Nella stessa partita va contato quante volte il
   portiere della squadra di Alex con mentalità «In attacco» supera i 20 m dalla porta (qui mediana 19 m), per capire se la
   posizione alta dipende dalla mentalità.
