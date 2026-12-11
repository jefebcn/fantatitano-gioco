# DLS, partita dls-2: rapporto parte 2 (video 150-300 s)

Video: `/home/user/video/dls-2.mp4` (2556×1180 dopo la rotazione, 60 fps). Tutti i tempi sono **secondi del video**.
Squadra di Alex: **Sander (SAN), maglia BIANCA**, segnaposto verde sopra il giocatore comandato (controllato: a 152,3
sotto il segnaposto c'è «Cornet» in bianco; i tasti cambiano tra attacco e difesa col possesso dei bianchi). Avversario
IA: **Alverca (ALV), maglia BLU** (nera nella minimappa), portiere giallo; il portiere di Alex (Kelly) è giallo anche lui.
Risultato 0-1 per tutto il tratto. **Pallone GIALLO** (nella prima partita era bianco).
Lati: nel primo tempo i bianchi attaccano verso **sinistra**, nel secondo verso **destra**.

| Secondi | Cosa succede |
|---|---|
| 150-155 | possesso ALV a centrocampo, X gialla del lancio (152,3); i bianchi riconquistano |
| 155,0-157,35 | un attaccante bianco insegue un passaggio nello spazio (7-8,8 m/s), lo prende (156,15), conduce, cross caricato (157,0-157,35) |
| 157,4-158,6 | Smit riceve sul secondo palo e tira, fuori; rinvio dal fondo (158,6-160,5) |
| 163,6-164,6 | contrasto in piedi di un bianco su un blu che conduce piano, palla rubata |
| 164,6-168,4 | **conduzione in area con curva di ~75° e inversione a 180°** (166,55-167,5) |
| 168,9-169,4 | tiro caricato in area, fuori; rinvio (170,5), primo piano del tiratore e replay (171-176) |
| 176-186 | possesso alterno a centrocampo (notifiche dell'iPhone sullo schermo 181-188) |
| 185,6-191,85 | palla vinta in mezzo a due blu, **conduzione di 4 s a 5,3-6 m/s verso l'area, inversione** (190,78-191,7), passaggio |
| 189,4-196,5 | orologio fermo a 45:00 con «+2»; fine primo tempo a 196,5 |
| 197-227 | festa, intervallo, pubblicità di un altro gioco (niente DLS) |
| 227,5 | calcio d'inizio del secondo tempo |
| 236,8-237,4 | ricezione bianca sulla fascia, contrasto blu immediato, palla persa |
| 247,7-252,05 | **ricezione nella propria metà, conduzione oltre la metà campo fino a 7 m/s con la barra di carica, passaggio** |
| 252-258,5 | attacco bianco, tiro fuori, rinvio (258,5), stacco e replay (259-262) |
| 270-283 | attacco ALV; Mukiele recupera (277,2), retropassaggio al portiere Kelly comandato da Alex (278,4), Kelly si butta sul pallone (279,2-280,0), lo tiene in mano ~2 s e rinvia (282,4) |
| 285,8-288,5 | un blu (Figueiredo) conduce 2,5 s con un difensore bianco accanto, senza perderla |
| 292-297 | cambio (stacco con il cartello), poi rinvio di Kelly |

## 0. Come ho misurato

- **Metro**: altezza della sagoma del giocatore comandato = **1,70 m**. Verificata due volte: (a) area di rigore a 167,0
  s: lato lungo dell'area (16,5 m) 1170 px a y=672, area piccola 295 px a y=432, cioè ~64 px/m all'altezza dei piedi,
  e la sagoma è 108 px → 1,69 m; (b) cerchio di centrocampo a 249,0: 51 px/m al centro del cerchio, ~60 px/m sul bordo
  basso dove stanno i piedi, contro 59-61 px/m dalla sagoma (101 px). Schiacciamento in profondità **k = 0,27-0,29**
  (area 0,27; cerchio 0,29), meno dello 0,33-0,36 della prima partita.
- **Pallone-giocatore**: script che segue il segnaposto e trova il pallone giallo (`bin/traccia2.py`, 20 fps). Riferimento:
  il punto a terra sotto il segnaposto (bacino). Conto due numeri: **avanti** = componente lungo la corsa sullo schermo
  (orizzontale, errore ±0,1 m) e **distanza** totale (la profondità aggiunge ±0,3 m: 1 px verticale = 0,06 m).
- **Velocità**: dalla **minimappa** (`bin/mm_segui.py`): l'icona del giocatore col pallone seguita a 20 fps, campo
  105×68 m su 306×205 px. È nuova rispetto alla prima partita e non dipende dalla telecamera. Controllo: a 249,6-249,85
  l'icona passa x = 52,5 m mentre sullo schermo i piedi passano sopra la linea di metà campo; la velocità verso la linea
  misurata sullo schermo (2,8-3,0 m/s a 248,6-249,45; 7,0 m/s a 249,9-250,5) coincide con la componente x della
  minimappa (2,85 e 6,6 m/s). Errore stimato ±0,3 m/s su finestre di 0,2 s. Lo scorrimento dell'erba usato nella
  prima partita qui **sbaglia fino al 40%** (cerchi concentrici: lungo l'arco lo spostamento non si legge): non usato.
- **Tocchi**: contati a occhio sui fogli a 20 fps che seguono il giocatore (`tratti/B20_*`, `A20*`, `Z20_00`, `D30_01`
  a 30 fps): istante in cui il piede è sul pallone.

---

## 1. CONDUZIONE (priorità 1)

### 1.1 I tratti misurati

| Tratto (s) | Cosa fa | Velocità (minimappa) | Distanza dal bacino: mediana / p90 / max | Avanti: mediana / p90 / max | Tocchi (istanti) |
|---|---|---|---|---|---|
| Z 156,15-157,0 | prende in corsa un passaggio nello spazio, conduce dritto, poi carica il cross | senza palla 7,5-**8,8** (155,2-155,7); col pallone **6,0-6,5** | 0,75 / 0,97 / 1,00 | 0,71 / 0,92 / 0,96 | 156,15 · 156,78 |
| A1 164,8-166,55 | dopo il furto conduce in area, curva di ~75° (165,0-166,2) | 5,0-6,5, nessun calo in curva | 0,62 / 0,90 / 1,00 | **0,23** / 0,53 / 0,58 | 165,28 · 165,83 · 166,22 |
| A2 167,4-168,4 | riparte dopo l'inversione | 0,2 → 5,6 | (profondità non affidabile) | 0,46 / 0,58 / 0,72 | 167,8 |
| B 187,3-190,75 | conduzione lunga in diagonale verso l'area, difensori a 3-6 m | **5,3-6,0** costante | 0,53 / 0,73 / 0,89 | 0,40 / 0,56 / 0,72 | 187,45 · 188,05 · 188,62 · 189,22 · 189,78 |
| D 248,3-251,95 | riceve a 2 m/s nella propria metà, accelera oltre metà campo, carica il passaggio (251,3-251,95) | 2,1 → 5,0 (248,8) → **6,5-7,3** (249,8-251,9) | 0,69 / 0,99 / 1,07 | 0,50 / 0,79 / 0,90 | 248,90 · 249,55 · 250,07 · 250,75 · 251,35 |

**Numeri complessivi** (Z, A1, B, D; 156 fotogrammi a 20 fps col pallone in conduzione):
- distanza pallone-bacino: **mediana 0,61 m**, p10 0,33, p25 0,45, p75 0,78, **p90 0,95, massimo 1,07 m**; sopra 1,0 m
  il 4% dei fotogrammi;
- lungo la corsa: **mediana 0,43 m**, p10 0,11, p90 0,72, massimo 0,96;
- **pallone dietro il bacino: 1%** dei fotogrammi, e solo nelle due inversioni;
- di lato: mediana 0,3-0,4 m, ma è dentro l'errore della profondità (non lo uso come regola).
- **Intervallo tra i tocchi**: 0,63 · 0,55 · 0,60 · 0,57 · 0,60 · 0,56 · 0,65 · 0,52 · 0,68 · 0,60 s → **mediana 0,60 s**
  (0,52-0,68). Una sola volta 0,4 s (165,83-166,22, in curva con un difensore vicino).
- Sempre lo stesso piede (il destro in D e B), **un tocco ogni ciclo di passo**.

### 1.2 Il ciclo del tocco (visto)
- Al tocco il pallone è a 0,1-0,3 m davanti al bacino (piede sul pallone: 248,95; 249,55; 250,07); nei 0,25-0,35 s dopo
  sale a 0,7-0,9 m (250,35-250,45: 0,85 m lungo la corsa a ~7 m/s; B 187,85-187,95: 0,57 m a 5,5 m/s), poi il giocatore lo
  raggiunge. **Guadagno del tocco sul corpo: ~0,5 m.**
- **Campo per tocco** = velocità × 0,6 s = **3,2-3,6 m a 5,3-6 m/s, ~4,2 m a 7 m/s**.
- Tra un tocco e l'altro il pallone sta **sulla freccia bianca** del joystick o subito prima (B 187,2-190,4; Z 156,2-156,7;
  D 250,0-251,0): la freccia è ~1,0-1,3 m davanti al bacino.
- Più veloce = pallone un po' più avanti (lungo la corsa: 0,23 in curva a 5-6 m/s, 0,40 a 5,5 dritto, 0,50 a 5-7, 0,71
  subito dopo una presa in corsa a 6-6,5), ma il ritmo dei tocchi resta 0,55-0,65 s.

### 1.3 Curve
- **Curva di ~75° in ~1,2 s a 5-6 m/s** (A1, 165,0-166,2, minimappa da «verso la telecamera» a «verso la porta»):
  **nessuna frenata** (5,0-6,5 m/s), pallone vicinissimo: **0,0-0,5 m lungo la corsa, mediana 0,23**, tre tocchi in 0,95 s.
- **Curva di ~50° in 0,4 s** (D, 249,4-249,8) mentre accelera da 5 a 7 m/s: il tocco di 249,55 cade dentro la curva, il
  pallone resta a 0,2-0,35 m.
- **Curva di ~30°** (D, 250,8-251,2) a 6,6-7,2 m/s, con la barra di carica: nessun calo.
- Il giocatore non gira mai attorno al pallone; il pallone resta sulla nuova direzione, davanti.

### 1.4 Inversioni a 180° (due casi, da corsa piena)

| | A (comando a 166,55) | B (comando a 190,78) |
|---|---|---|
| Prima | 6,0-6,5 m/s verso sinistra, pallone 0,3-0,5 m avanti | 6,0-6,8 m/s, pallone appena toccato (~190,6) |
| La freccia si gira | 166,55 | 190,78-190,8 |
| Continua nella direzione vecchia **senza frenare** | 166,55-167,0 (6-6,5 m/s), pallone 0,5-0,7 m avanti | 190,8-191,0 (6,0-6,3 m/s), pallone fino a **~1,0 m** avanti |
| Arriva sul pallone | 167,0 (+0,45 s) | 191,15 (+0,37 s) |
| Frenata | 167,0-167,3: 6,5 → **0,2 m/s** | 191,0-191,5: 6,3 → **0,8 m/s** |
| Pallone sotto il corpo, trascinato | 167,05-167,15 | 191,2-191,25 |
| **Pallone dalla parte nuova** | 167,2 (+0,65 s), 0,3 m; 0,5-0,7 m a 167,25-167,35 | 191,3 (+0,52 s), 0,2-0,3 m; 0,5-0,9 m a 191,35-191,55 |
| **Corpo girato** (dopo il pallone, piedi in frenata) | 167,4-167,5 (+0,9 s) | 191,5-191,7 (+0,9 s) |
| Dopo | riaccelera: 0,2 → 2,5 (167,6) → 5,6 m/s (168,2) | calcio a 191,85 |

- **Ordine: il corpo va sul pallone, il pallone cambia verso per primo, il corpo gira dopo** (2 casi su 2), come
  Mulumba nella prima partita (67,0-68,0) e **non** come il 360,1-360,9 della parte 3 (lì il corpo ruotava prima).
- **Durata**: pallone nella direzione nuova **0,5-0,65 s** dopo il comando; corpo girato **~0,9 s**; partendo da 6 m/s.
- **Frenata**: niente per 0,25-0,45 s, poi da 6,3-6,5 a <1 m/s in 0,3-0,5 s, cioè **11-16 m/s²** (la parte 3 aveva ~10).
- Massimo del pallone durante l'inversione: ~1,0 m (B, quando il comando arriva subito dopo un tocco).

### 1.5 Velocità, scatto, accelerazione col pallone
- Ancora **tre soli tasti** (C «Calcio alto», B «Calcio basso», A «Calcio forte»; in difesa «Cambia giocatore»,
  «Pressing»): nessun tasto di scatto.
- **Col pallone 5,3-7,3 m/s**; massimo ~7,5 m/s (D, 251,6-251,7, mentre carica il passaggio). **Senza pallone fino a
  8,8 m/s** (Z, 155,5-155,6, inseguendo il passaggio); appena prende il pallone (156,15) scende a 6-6,5.
- **Accelerazione col pallone**: 2,1 → 5,0 m/s in 0,9 s (D, 247,9-248,8: ~3 m/s²), 5 → 7 m/s in ~1 s (249,0-249,8:
  ~2 m/s²); uscita dall'inversione 0,2 → 5,6 m/s in 0,9 s (A, 167,3-168,2: ~6 m/s², con una sosta a 2,5 m/s per 0,3 s).
- **Durante la carica si conduce e si accelera**: D, barra 251,3-251,95 (0,65 s) a 6,6-7,5 m/s, tocchi normali
  (251,35), calcio a 252,0. Z: barra 157,0-157,35 con una curva verso sinistra.
- A 7 m/s il pallone **non** si allontana oltre ~0,9 m lungo la corsa (D, p90 0,79): il massimo di 1,8 m della parte 3
  (338,8-340,1) qui non si ripete.

### 1.6 Prima partita → seconda partita

| Numero | Prima partita (parti 1, 2, 3) | Seconda partita (qui) | Esito |
|---|---|---|---|
| Distanza pallone-bacino, mediana | 0,55 / 0,68 in scatto, 0,36 piano / 0,60 | **0,61** (0,43 lungo la corsa) | **confermato** |
| p90 | 0,97 / ~0,9 / 1,0 | **0,95** | confermato |
| Massimo in conduzione | 1,37 (ricezione) / 1,1 / 1,8 (scatto) | **1,07**; ~1,0 nell'inversione | confermato «≤ 1,1 m»; il **1,8 non si ripete** |
| Pallone dietro il bacino | 12%, solo nei giri / mai / mai | **1%**, solo nelle inversioni | confermato |
| Intervallo tra i tocchi | 0,47-0,53 / 0,50-0,55 / 0,55-0,6 | **0,52-0,68, mediana 0,60** | confermato, **un po' più lungo** (corse più veloci?) |
| Guadagno del tocco sul corpo | 0,3-0,45 / 0,25-0,30 / 0,7-0,8 | **~0,5** (da 0,1-0,3 a 0,7-0,9) | in mezzo ai tre |
| Campo per tocco | 2,5-3 m | **3,2-4,2 m** (5,3-7 m/s) | coerente: velocità × 0,6 s |
| Velocità in conduzione | ~6 m/s (4,5-8) | **5,3-7,3** | confermato |
| Senza palla | — | **fino a 8,8 m/s** | nuovo |
| Curva | ×0,6 della distanza (parte 3); nessuna frenata sotto 45° (parte 2) | 0,23 m in curva contro 0,40-0,50 dritto; **nessuna frenata fino a ~75°** | confermato e allargato |
| Inversione: durata | 0,7-0,8 s / 0,55 s (da lento) / 0,75 s | pallone girato a **0,5-0,65 s**, corpo a **~0,9 s** (da 6 m/s) | confermato l'ordine di grandezza |
| Inversione: chi gira prima | pallone (parte 1) / corpo (parte 3) | **pallone, 2 su 2** | conferma la parte 1 |
| Inversione: minimo di velocità | 1,5-3 / <2 / ~0 | **0,2-0,8 m/s** | confermato (quasi fermo) |
| Frenata | ~10 m/s² | **11-16 m/s²**, dopo 0,25-0,45 s senza frenare | da correggere: più secca e in ritardo |
| Accelerazione col pallone | ~5-6 m/s² (parte 2) | **2-6 m/s²** | confermato «più lenta che senza palla» |
| Barra di carica mentre si conduce | sì, 0,6-0,65 s | sì, 0,65 s a 7 m/s | confermato |

### 1.7 Regole per il nostro motore (conduzione)

```
// COND, CORPO, RITMO in src/config.js; conduzione in src/game.js
avanti_bersaglio(v) = clamp(0.15 + 0.06 * v, 0.2, 0.6)   // m lungo la corsa: 0,45 a 5 m/s, 0,57 a 7
tocco: un tocco per ciclo di passo, stesso piede, ogni 0.55-0.65 s (mediana 0.60)  // COND.ritmo / pausa
       il pallone guadagna ~0.5 m sul corpo e torna a 0.1-0.3 m al tocco dopo
COND.guinzaglio: 1.5 -> 1.1                               // 2 partite: mai oltre 1,07-1,1 in conduzione
in curva (fino a ~75°): nessuna frenata, avanti_bersaglio *= 0.5, tocchi anche a 0.4 s  // COND.taglia 50 -> ~75-80
inversione (coseno < COND.inverti):
    1. per 0.25-0.45 s continua verso il pallone alla velocità che ha (niente frenata prima di arrivarci)
    2. sul pallone: frena a 11-16 m/s² fino a < 1 m/s
    3. tira il pallone sotto il corpo e lo porta dalla parte nuova (0.5-0.65 s dal comando)
    4. il corpo gira dopo (~0.9 s dal comando), poi riaccelera a ~6 m/s² col pallone a 0.3-0.7 m
velocità col pallone: max ~7-7.5 m/s (RITMO.conduzione 6 va bene come andatura, scattoPalla ~7.3); senza: ~8.8
accelerazione col pallone: 2-6 m/s² (meno di CORPO.acc senza palla)
la carica (CARICA) non rallenta la conduzione
```

---

## 2. Le ipotesi delle parti 1-3: cosa dice questa partita

| Ipotesi (dove) | Qui | Esito |
|---|---|---|
| Parte 1 n.1 / parte 3 n.1: tocchi e distanza in scatto | D a 6,5-7,3 m/s: tocchi ogni 0,52-0,68 s, pallone ≤ 0,9 m lungo la corsa, ≤ 1,07 in totale | **`COND.passoScatto` ≈ `COND.passo`**: confermato. Il 1,8 m della parte 3 non si ripete |
| Parte 1 n.2 / parte 2 n.2 / parte 3 n.2: inversione | 2 inversioni da 6 m/s (166,55; 190,78), 3 curve (30-75°) | confermata la sequenza; nuovo: **nessuna frenata prima di arrivare al pallone**; inversione senza palla non trovata nel tratto |
| Parte 1 n.3 / parte 2 n.3: raggio di pressione e contenimento | D (247,7-249,5): ricezione nella propria metà, il blu più vicino corre dietro a 3-5 m per ~2 s **senza entrare**. 236,8-237,2: ricezione sulla fascia, il blu entra **subito** (≤ 0,4 s) e la palla schizza via. B (185,6-188): due blu a 1-3 m lasciano partire la conduzione | coerente con «non entra su chi corre, entra su chi riceve fermo» (parte 2) |
| Parte 1 n.4: croce gialla | 152,3: X gialla dove scende il lancio **dell'avversario**; 282,8: X dopo il rinvio di Kelly, col pallone già in volo | **la X segna dove scende un pallone alto, chiunque l'abbia calciato** (non solo durante la carica) |
| Parte 2 n.4: carica e portiere | 168,9-169,4: tiro caricato ~0,5 s in area, portiere a terra a ~169,8-170,0, fuori | un caso solo, non decide |
| Parte 3 n.3: portiere alto con «In attacco» | minimappa, 296 fotogrammi puliti: portiere di Alex **fino a 26-28 m**; e **anche il portiere IA** sale a 28 m quando la sua linea è alta (276-292) | **confermato e allargato**: dipende dalla linea della propria squadra, non solo dalla mentalità (vedi §4) |
| Parte 3: linea elastica 0,87 × baricentro − 9,6 | linea IA = **0,83 × baricentro degli attaccanti − 10,4** (r 0,87, 185 fotogrammi) | **confermato** |

---

## 3. Tabella degli eventi chiave

| Timestamp (s) | Fase | Stato attivo | Trigger | Comportamento IA | Parametro stimato |
|---|---|---|---|---|---|
| 152,3 | possesso ALV | Lancio | lancio lungo blu | X gialla dove scende il pallone; il bianco comandato a ~8 m | X anche per i palloni avversari |
| 155,0-156,15 | attacco bianco | Inseguimento | passaggio nello spazio | il ricevente corre senza palla a 7-8,8 m/s, pallone 1,5-2 m avanti | prende il pallone in corsa a 156,15 |
| 156,15-157,0 | attacco bianco | Conduzione | primo tocco in corsa | velocità scende a 6-6,5 m/s | tocchi 0,63 s |
| 157,0-157,35 | attacco bianco | Carica passaggio | tasto tenuto | cross dopo 0,35 s; segnaposto sul ricevente (Smit) a 157,4 | cambio ≤ 0,1 s |
| 158,6 / 159,6 / 160,0 | palla ferma | Rinvio | tiro fuori | orologio 37:00 → 37:03 → 37:04 | ~2,9× (in gioco 20,7×: 157,2-158,6) |
| 164,2-164,6 | transizione | Contrasto in piedi | blu conduce piano | il bianco gli toglie il pallone di fronte, senza scivolata | furto per contatto |
| 165,0-166,2 | attacco in area | Conduzione in curva | joystick ruotato | curva di 75° senza frenare | pallone 0,0-0,5 m |
| 166,55-167,5 | attacco in area | Inversione | freccia girata | corre sul pallone, frena, pallone prima del corpo | 0,65 s / 0,9 s |
| 168,9-169,4 | attacco in area | Carica tiro | tasto tenuto | tiro a 169,4, fuori | carica ~0,5 s |
| 169,5 | dopo il tiro | Attacco → difesa | pallone partito | i tasti passano a «Cambia giocatore / Pressing» col pallone in volo | ≤ 0,1 s dal tiro |
| 185,6 | centrocampo | Riconquista | duello con due blu | il bianco esce col pallone | — |
| 187,3-190,75 | attacco | Conduzione lunga | — | blu a 3-6 m non entrano | 5,3-6 m/s, tocchi 0,56-0,60 s |
| 190,78-191,7 | attacco | Inversione | freccia girata | stessa sequenza di 166,55 | pallone girato a +0,52 s |
| 189,4-196,5 | recupero | Orologio | 45:00 | orologio fermo a 45:00 con riquadro «+2»; fine tempo dopo ~7 s veri | — |
| 236,8-237,2 | attacco bianco | Ricezione → contrasto | pallone che arriva | il blu entra subito sul ricevente | ≤ 0,4 s |
| 247,7-248,9 | uscita dalla difesa | Ricezione → conduzione | passaggio | accelera da 2 a 5 m/s; il blu dietro a 3-5 m non entra | ~3 m/s² |
| 249,4-249,8 | metà campo | Conduzione in curva | — | curva di 50° accelerando | 5 → 7 m/s |
| 251,3-252,0 | trequarti | Carica in conduzione | tasto tenuto | barra 0,65 s a 6,6-7,5 m/s, passaggio a 252,0 | nessun rallentamento |
| 254-258 | attacco bianco | Portiere alto | linea bianca a 69-75 m | portiere bianco a 21-28 m dalla porta | portiere ≈ 0,45 × linea − 5 |
| 270-292 | attacco ALV | Portiere IA alto | linea blu a 50-72 m | portiere ALV a 14-29 m | ≈ 0,35 × linea − 2 |
| 277,2-278,4 | difesa bianca | Recupero → retropassaggio | Mukiele recupera | passaggio al portiere; segnaposto su Kelly | — |
| 279,2-282,4 | portiere di Alex | Portiere con palla | blu che pressa | Kelly si butta sul pallone, lo tiene in mano ~2 s, rinvia | orologio ~2,8× (59:47 → 59:56 in 3,2 s) |
| 285,8-288,5 | possesso ALV | Conduzione IA | — | il blu conduce 2,5 s con il bianco accanto a ~1 m che non la vince | pallone 0,5-1 m avanti |

---

## 4. Le regole per livello (solo quello che è nuovo)

### Livello 1: stati e transizioni
- **Subito dopo un tiro i tasti passano alla difesa** (169,4 → 169,5), con il pallone in volo: il «possesso» finisce col
  calcio, non con l'uscita del pallone.
- **Recupero**: l'orologio resta fermo su 45:00 con il riquadro «+2» (189,4-196,5) mentre si gioca; il tempo finisce
  dopo ~7 s veri, in un'azione dell'IA.
- Orologio: **20,7-22,7×** in gioco (157,2-158,6; 249,0-250,5: 51:13 → 51:47), **~2,8-2,9×** a palla ferma o col
  portiere che ha il pallone in mano (158,6-160,0; 278,8-282,0). Conferma `RITMO` (gioco 18 → ~22, fermo 2,8 giusto).

```
// src/game.js, gestione del possesso
onCalcio(tiro): hud = DIFESA subito (il pallone non è di nessuno finché qualcuno non lo controlla)
recupero: orologio fermo a 45:00/90:00, riquadro +N; fine quando scade il tempo vero corrispondente
```

### Livello 2: senza palla
- **Linea difensiva IA = 0,83 × (baricentro degli attaccanti, m dalla porta) − 10,4** (r 0,87). Per fasce: attaccanti a
  40-53 m → linea a 28 m; a 30-40 m → 15 m; sotto 30 m → 8-10 m (non scende sotto ~8 m). Ultimo difensore 4-24 m.
- La squadra di Alex (IA dei compagni) fa uguale: **1,09 × baricentro − 19,3** (r 0,96).
- Blocco: **lungo 26-31 m** (p10 17-19, p90 38-44) per entrambe; **largo 34 m** i bianchi, **43-48 m** i blu.
- **Portiere che segue la propria linea** (nuovo, entrambe le squadre):

  | Linea della propria squadra (m dalla porta) | Portiere bianco (Alex) | Portiere blu (IA) |
  |---|---|---|
  | 0-30 | 3,3 m | 2,8 m |
  | 30-50 | 8,8 m | 7,1 m |
  | 50-65 | 20,0 m | 16,8 m |
  | 65-80 | **26,4 m** | **28,3 m** |

```
// PORTIERE.limite / posizione del portiere in src/game.js
portiere_dist = clamp(0.4 * linea_propria - 3, 2, 29)    // m dalla propria porta, per tutte e due le squadre
linea_dif = clamp(0.83 * baricentro_attaccanti - 10.4, 8, 45)
```

### Livello 3: portatore
- **Il portatore IA (285,8-288,5) conduce 2,5 s con il difensore bianco accanto a ~1 m** e non la perde, pallone 0,5-1 m
  avanti. Il portatore IA lento invece si fa togliere il pallone di fronte (164,2-164,6), come nella parte 2 (260,55).

### Livello 4: palla e gesti
- **Portiere comandato da Alex** dopo un retropassaggio (278,4): sotto pressione si butta a terra sul pallone
  (279,2-280,0), poi lo tiene in mano ~2 s e rinvia lungo (282,4).
- **Presa in corsa di un passaggio nello spazio** (156,15): il primo tocco è un tocco di conduzione, senza stop; la
  velocità scende da 7-8,8 a 6-6,5 m/s.
- Nessuna scivolata vista nel tratto; due contrasti in piedi (164,2; 237,0).

### Livello 5: anomalie e «binari»
- **Portiere IA a 28 m dalla porta** quando l'IA attacca (276-292): con un rinvio o un recupero lungo la porta resta
  vuota. Ipotesi: è un limite sfruttabile, da confermare prima di copiarlo.
- **Pallone «al guinzaglio»** ancora: stesso ritmo di 0,6 s tra 5,3 e 7,3 m/s, e il pallone si ferma sulla freccia.
- **Inversione «in ritardo»**: per 0,25-0,45 s dopo il comando il giocatore corre ancora a 6 m/s nella direzione vecchia,
  poi frena in 0,3-0,5 s: una frenata così secca (11-16 m/s²) è un'animazione, non fisica.

---

## 5. Ipotesi da verificare (3 prove per la prossima registrazione)
1. **Inversione senza pallone**, 3 volte da corsa piena, in campo aperto vicino a una linea: serve per `CORPO.perde`.
   Attesa: se senza pallone il giocatore frena subito (non dopo 0,25-0,45 s), il ritardo visto qui è «andare sul
   pallone» e va solo nella conduzione.
2. **Scatto col pallone dritto per 5 s** con l'icona della minimappa ben separata dalle altre: misurare il massimo
   (qui 7,3-7,5 m/s) e se il pallone supera mai 1,1 m. Se resta ≤ 1,1 m, `COND.guinzaglio` = 1,1 è definitivo.
3. **Portiere avversario alto**: quando l'IA attacca con la linea oltre metà campo e il portiere a 20-28 m, recuperare
   palla e tirare subito da 35-45 m. Se il portiere non rientra in tempo, la regola «portiere ≈ 0,4 × linea» va presa
   con un limite di rientro (velocità del portiere all'indietro).

---

## 6. File prodotti
Tutti in `/home/user/video/dls-2.analisi/parte2/`:
- `bin/traccia2.py` (segnaposto, sagoma bianca, pallone giallo), `bin/analizza3.py` (distanze lungo la corsa),
  `bin/mm_segui.py` (velocità dall'icona della minimappa), `bin/squadre.py` (linee, blocchi e portieri dalla minimappa),
  `bin/foglio.py` (fogli che seguono il giocatore), `bin/linea.py` e `bin/velocita.py` (controlli; il secondo sbaglia
  sui cerchi d'erba e non è usato).
- Tracce: `tr/{A,B,D,Z}.csv` (20 fps), `tr/mm_{A,B,D,Z}.txt` (minimappa); fogli `tr/v*.jpg` (5 fps annotati),
  `tratti/{B20,A20,A20a,Binv20,Z20}_*.jpg` (20 fps), `tratti/D30_01.jpg` (30 fps); `squadre1.txt`, `squadre2.txt`.
