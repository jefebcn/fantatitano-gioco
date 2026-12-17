# Fantatitano – Tre Torri · Documento di progetto (fase 1)

> Nome scelto da Alex il 17/12: **Titan Deck** (nome di lavoro «Fantatitano Tre Torri», che resta in cartelle e codice). Ricerca sul web del 17/12: nessun gioco con questo nome; prima dell'uscita va controllato il marchio (EUIPO e registro di San Marino) con la consulente.
> Gioco di strategia a card in tempo reale con i personaggi dei giocatori veri del Campionato del Titano, partite da 3 minuti, su telefono in verticale, ambientato sul Titano.
> Questo documento serve a Claude Code per costruire il **prototipo della fase 1**. Tutti i valori numerici sono una prima taratura e sono fatti per essere cambiati.

---

## 0. Vincoli che valgono sempre

**Riferimento di design.** Si riprendono solo meccaniche generiche del genere "strategia a card con torri": risorsa che si ricarica, mazzo da 8 con 4 card in mano, torri, corsie, partite a tempo.
- **Non** si copiano grafica, impaginazione dell'interfaccia, icone, suoni, nomi delle card, personaggi né testi di altri giochi.
- **Non** si decompila né si analizza il codice di altri giochi.
- Mai citare per nome i giochi a cui ci si ispira, né nei testi pubblici né in codice, commit e documenti del repo (regola di `CLAUDE.md`). Nel nome del gioco niente parole che richiamino marchi altrui.

**Fantatitano.**
- Si scrive "Campionato del Titano", mai "sammarinese".
- Colori: viola **#4B06FC** per il calcio a 11, arancio-rosso **#FF4B2B** per il Futsal. Font: Anton (titoli grandi), Bebas Neue (titoli alternativi), Montserrat (testi). Il logo Fantatitano non si modifica.
- Regole complete di immagini e marchio: `design/01-identita-visiva.md` nel repo `jefebcn/fantasyfootballrsm`.

**Giocatori veri.**
- I personaggi dei calciatori si usano solo con consenso scritto e solo dal bucket Supabase `personaggi`.
- Mai card di giocatori minorenni.
- Nessun voto o valore di forza legato alla persona: la forza dipende dal **ruolo** della card, non da chi c'è disegnato (vedi §5).

**Grafica.**
- Stemmi delle squadre: solo quelli inventati forniti da Alex. Niente loghi di club, Federazione o sponsor senza permesso.
- Le Tre Torri vanno disegnate in uno stile nostro, come panorama, **non** come lo stemma ufficiale della Repubblica.

**Economia.**
- Niente acquisti con soldi veri: monete, buste e card si guadagnano solo giocando.

**Pubblicazione.**
- Il gioco resta nascosto (noindex, nessun link pubblico) finché non decide Alex.
- Quando sarà collegato all'app iPhone, si deve aprire dentro l'app, come il gioco di calcio.

---

## 1. Fasi

| Fase | Cosa | Obiettivo |
|---|---|---|
| **1 – Prototipo** (questo documento) | Partita contro bot, 12 card, costruzione mazzo, simulatore bot contro bot | Capire se è divertente. Grafica provvisoria. |
| 2 – Online | Sfide tra amici via link, ricerca partita con ripiego sul bot, server su Cloudflare | Partite tra persone vere |
| 3 – Progressione | Account, collezione, buste, coppe, arene, card legate al campionato | Motivi per tornare a giocare |

La fase 1 gira **tutta nel browser**, senza server. Va però scritta in modo che la simulazione si possa spostare sul server nella fase 2 senza riscriverla (§6).

---

## 2. La partita

### Campo
- Griglia di **18 × 32 caselle**, telefono in verticale. Il giocatore sta sempre in basso.
- Al centro c'è una cresta rocciosa (il Titano) che divide le due metà. Si passa solo da **due varchi**, uno per corsia. Nomi di ambientazione: Porta San Francesco (sinistra) e Porta della Fratta (destra).
- Si può schierare **solo nella propria metà**. Quando cade una torre laterale avversaria, la zona di schieramento in quella corsia avanza di 4 caselle oltre la cresta.

### Torri (per lato)

| Torre | Posizione | Punti vita | Danno | Colpo ogni | Raggio | Colpisce |
|---|---|---|---|---|---|---|
| **Guaita** (principale) | centro, in fondo | 4824 | 60 | 1,0 s | 7 | terra + aria |
| **Cesta** (laterale) | corsia sinistra | 3052 | 50 | 0,8 s | 7,5 | terra + aria |
| **Montale** (laterale) | corsia destra | 3052 | 50 | 0,8 s | 7,5 | terra + aria |

Punti vita come nel genere al livello dei tornei (Alex, 13/12); per tenere il ritmo delle partite il danno delle classi qui sotto è raddoppiato in `tre-torri/sim/config.js`.

La Guaita è **inattiva** (non spara) finché non viene colpita o finché non cade una torre laterale del suo lato.

### Corone e vittoria
- Ogni torre distrutta vale **1 corona** (la corona del logo Fantatitano). La Guaita vale **3 corone** e chiude subito la partita.
- **Tempo regolamentare: 3:00.** Negli ultimi 60 secondi il fiato si ricarica al doppio della velocità.
- A fine tempo vince chi ha più corone.
- In parità si giocano i **Supplementari (1:00)** con **golden gol**: la prima torre che cade decide la partita. Il fiato resta al doppio.
- Se anche dopo i supplementari è pari, vince chi ha la torre messa peggio con più punti vita in percentuale. Se è ancora perfettamente pari, finisce **in pareggio**.

### Fiato (la risorsa)
- Massimo **10**. Si parte con **5**.
- Si ricarica di **+1 ogni 2,8 s** (ogni 1,4 s negli ultimi 60 s e nei supplementari).
- Il fiato viene mostrato con decimali interni, ma ogni card costa un numero intero.

### Mazzo e mano
- Il mazzo ha **8 card diverse**. In mano se ne hanno **4**, più l'anteprima della prossima.
- Le card giocate tornano in fondo alla coda.
- All'inizio della partita l'ordine del mazzo viene mescolato con il **seed** della partita.

### Schieramento
- Si trascina la card sul campo. Se il fiato non basta o la casella non è valida, la card non parte.
- Dal momento in cui viene posata, l'unità impiega **1 s** a entrare in gioco: durante questo secondo è visibile ma non agisce.

---

## 3. Le 12 card della fase 1

Unità di misura: caselle e secondi. "Velocità" in caselle al secondo: lenta 0,8 · media 1,1 · veloce 1,5 · molto veloce 2,0.

### Unità

| # | Card | Costo | Tipo | PV | Danno | Colpo ogni | Raggio | Velocità | Bersagli | Note |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | **Portiere** | 3 | struttura | 1000 | 70 | 1,0 | 5,5 | – | terra + aria | Dura 30 s, poi sparisce. **Attira** le unità di terra nemiche entro 6 caselle. |
| 2 | **Difensore** | 4 | terra | 2000 | 100 | 1,5 | 1 (mischia) | lenta | tutto | Il "muro": regge i colpi davanti alle altre unità. |
| 3 | **Terzino** | 2 | terra | 450 | 100 | 1,0 | 1 | veloce | tutto | Economica: serve a far girare il mazzo. |
| 4 | **Mediano** | 3 | terra | 900 | 80 ad area (r 1) | 1,3 | 1,2 | media | tutto | Il contrasto colpisce tutte le unità vicine. |
| 5 | **Regista** | 4 | terra | 600 | 90 | 1,2 | 5 | media | terra + aria | Tiro a distanza ("lancio lungo"). Una delle due risposte contro le unità in volo. |
| 6 | **Ala** | 3 | terra | 750 | 140 | 1,6 | 1 | molto veloce | **solo torri** | Ignora le unità e punta dritta alla torre. |
| 7 | **Bomber** | 5 | terra | 1100 | 380 | 1,8 | 1,2 | media | tutto | Tanto danno su un bersaglio solo. Si ferma con molte unità piccole. |
| 8 | **Curva** | 3 | terra ×4 | 180 cad. | 60 | 1,0 | 1 | veloce | tutto | 4 tifosi (non giocatori veri). Fragili contro i danni ad area. |

> Le righe 1–7 sono le **classi**: ogni giocatore vero ne eredita i numeri e ci aggiunge il suo tratto (§5).
| 9 | **Tito** (leggendaria) | 6 | **aria** | 1300 | 120 ad area (r 1,5) | 1,6 | 3,5 | lenta | terra + aria | La mascotte, un draghetto che vola. Lo colpiscono solo torri, Portiere, Regista, Tito e Rovesciata. |

### Azioni

| # | Card | Costo | Effetto |
|---|---|---|---|
| 10 | **Rovesciata** | 4 | Pallone che arriva dopo 1 s sul punto scelto. 420 danni ad area (raggio 2,5). Alle torri fa il 35%. Colpisce anche le unità in volo. |
| 11 | **Fallo tattico** | 2 | Istantaneo. 160 danni ad area (raggio 2) e stordimento di 0,5 s (le unità si fermano e il colpo che stavano caricando riparte da zero). Alle torri fa il 35%. |
| 12 | **Contropiede** | 3 | Le proprie unità entro 4 caselle si muovono e colpiscono il 35% più veloci per 6 s. |

**Controlli di equilibrio previsti:**
- Contro la Curva servono Mediano, Fallo tattico, Rovesciata o Tito.
- Contro l'Ala servono il Portiere, che la attira e la tiene ferma, o il Terzino.
- Contro il Bomber servono la Curva o il Terzino insieme a una torre.
- Contro Tito servono il Regista o il Portiere.

Nessuna card deve vincere da sola: il simulatore (§8) deve dirci se ce n'è una che domina.

---

## 4. Comportamento delle unità

- **Scelta del bersaglio.** Ogni unità cerca il bersaglio valido più vicino entro **5,5 caselle** (raggio di "visione"). Se non ne trova, cammina verso la torre nemica più vicina nella sua corsia, passando dal varco.
- **Bersaglio fisso.** Una volta agganciato, l'unità lo tiene finché il bersaglio non muore o non esce dalla sua visione. Unica eccezione: il Portiere attira le unità di terra in ogni caso.
- **Percorso.** Niente ricerca del percorso completa. Ogni corsia ha dei punti di passaggio fissi (propria metà → varco → metà avversaria → torre). Le unità in volo vanno dritte.
- **Collisioni.** Ogni unità è un cerchio (piccole 0,4 · medie 0,5 · grandi 0,7 caselle di raggio), con una semplice separazione a spinta. Le unità alleate si spingono a vicenda, le strutture non si spostano.
- **Colpo.** Il primo colpo parte dopo metà del tempo di colpo dall'aggancio, poi a intervalli regolari.
- **Unità che vanno solo alle torri** (Ala): non reagiscono quando vengono colpite.

---

## 5. Card = giocatori veri con il loro personaggio

**Ogni card è un giocatore** del Campionato del Titano (o del Futsal) con il **suo personaggio personalizzato**: oggi sono 54 (in `PERSONAGGI_ATTIVI`, `src/config.js`; file nel bucket Supabase `personaggi/giocatori/<id>.webp`), presto circa 60. Si usano solo quelli con consenso scritto, mai minorenni. Ruoli oggi: 6 P, 20 D, 19 C, 8 A.

**Come nasce la card di un giocatore (senza dare voti alle persone):**
1. **Classe dal ruolo reale** (dal listone): P → Portiere (struttura), D → Difensore (resistente, mischia), C → Mediano o Regista in base al ruolo esteso (es. «Mediano» → Mediano, «Centrocampista»/«Trequartista» → Regista), A → Bomber o Ala («Punta centrale» → Bomber, «Ala»/«Seconda punta» → Ala). La classe decide vita, danno, velocità e costo di base: tutti i giocatori della stessa classe hanno gli stessi numeri.
2. **Tratto dal tema del personaggio.** Ogni personaggio ha già un tema simpatico (deltaplano, ruspa, arco, moto, toro, mago, chef…). Il tema diventa un'abilità, non un "più forte/più debole":
   - deltaplano, jetpack, razzo → **vola** (passa sopra la cresta, lo colpiscono solo torri, tiri a distanza e unità in volo);
   - arco, fionda, lancio → **tiro a distanza** (raggio +2);
   - toro, moto, macchina, scooter → **carica** (scatto sul primo bersaglio, primo colpo doppio);
   - ruspa, armatura, pneumatico → **corazza** (−25% danni ricevuti, passo lento);
   - mago, cappello magico → **incantesimo** (al primo colpo rallenta i nemici vicini);
   - chef, pizza, frutta, torta → **rifornimento** (cura le unità alleate vicine);
   - tutti gli altri temi → un tratto scelto da una lista corta e neutra.
   Il costo in fiato si corregge di ±1 in base al tratto, così ogni card resta bilanciata.
3. **Volto = il personaggio**, nome = cognome (come nelle card dell'app).

**Forma della settimana:** il giocatore MVP di giornata (dai referti, già nel database) ha per 7 giorni una versione speciale della card (cornice dorata, +5% di danno). È l'aggancio con il campionato vero.

### Consenso del calciatore e carte ritirate (Alex, 17/12)

Il gioco **legge soltanto** `adesioni_giocatori` (database dell'app). Non scrive e non cambia mai le adesioni. Per ogni calciatore conta solo la sua adesione **più recente**.

**Quando la carta si può usare:**
- **Nelle parti gratuite** (partite, buste guadagnate giocando, vetrina): basta un consenso del personaggio valido, cioè `stato = 'verificato'` e `ritirato_at` vuoto. Va bene qualsiasi versione `p1`, `p2` o `p3` (Alex, 17/12).
- **Nei contenuti a pagamento** (casse da 0,99 / 1,99 / 2,99 €, offerte): devono valere insieme `sponsor = true`, `versione` che inizia con `p3` o una versione più nuova, `stato = 'verificato'` e `ritirato_at` vuoto.
  - Le adesioni `v1 · 17/10/2026` con `sponsor = true` riguardano solo il nome in iniziative con sponsor o premi, non il disegno nelle casse: non contano.
  - Le `p1` e le `p2` non hanno la casella: non contano nemmeno loro.
  - Al 17/12 nessuno ha ancora firmato la p3: le casse partono con **zero carte di calciatori** finché non arrivano le prime p3.

**Se il calciatore ritira il consenso.** Il ritiro può essere di tutto (`ritirato_at`) o solo dei contenuti a pagamento. Il testo p3 promette che entro 7 giorni il personaggio non compare più nei contenuti a pagamento. Quindi:
1. **La carta esce subito dalle casse e dalle offerte**: nessuna copia nuova.
2. **Le copie già possedute diventano «Carta ritirata»**:
   - disegno generico (una sagoma, niente personaggio) e nome della classe al posto del cognome;
   - restano uguali classe, rarità, livello, tratto e valori, così chi l'ha trovata non perde niente in partita.
   - Vale per tutte le copie, comprate o guadagnate: una regola sola, senza dover sapere da dove arriva ogni copia.
3. **Risarcimento una tantum in monete** a chi possedeva la carta, con un avviso dentro il gioco: «Una tua carta è stata ritirata: ricevi N monete». L'importo per rarità sta in `src/config.js` (niente numeri sparsi nel codice).
4. **Ritiro di tutto il consenso**: il personaggio sparisce anche dalle parti gratuite (bot, vetrina, buste). Ritiro del solo pagamento: nelle parti gratuite il personaggio può restare, ma le copie nelle collezioni seguono comunque il punto 2.
5. **Chi controlla**: il server, non il telefono, almeno una volta al giorno (funzione Supabase o all'avvio della funzione partita). Così il ritiro si applica sempre entro i 7 giorni.
6. **Il bucket `personaggi` non si tocca**: il gioco smette solo di caricare quell'immagine. Cancellare un file resta una decisione di Alex.

**Prima del primo acquisto** (condizioni di vendita e schermata delle casse), insieme alle probabilità che chiedono App Store e Google Play, una riga chiara:
> Le carte dei calciatori reali possono essere ritirate se il calciatore lo chiede. In quel caso la carta resta nella tua collezione con un disegno generico e gli stessi valori.

**Perché si può fare.** Le vendite fatte prima del ritiro restano valide: ritirare il consenso non rende illecito quello che è stato fatto prima (GDPR art. 7.3). Da quel momento, però, il personaggio non deve più comparire nei contenuti a pagamento.

**Da decidere nell'app, non qui:** come lo staff registra il ritiro del solo consenso per il pagamento. Il gioco segue comunque l'adesione più recente.

**Fase 1:** si parte con **12 card**: 8 giocatori scelti per coprire tutte le classi e i tratti principali, più Tito e 3 azioni. Le statistiche del §3 diventano quelle delle classi; i nomi dei giocatori si scelgono con Alex.

---

## 6. Architettura tecnica

**Simulazione separata dalla grafica (punto chiave).**
- Un modulo `sim/` di solo calcolo: niente DOM, niente grafica, niente `Date.now()`, niente `Math.random()`.
- Funziona a **passi fissi di 50 ms (20 al secondo)**.
- Posizioni e punti vita sono **numeri interi**: posizioni in millesimi di casella, tempi in passi. Niente seno/coseno: per le distanze si confrontano i quadrati.
- Il caso passa solo da un generatore pseudocasuale con seed (es. mulberry32), usato soltanto per mescolare il mazzo.
- Ingresso: `{ passo, giocatore, idCard, x, y }`. Uscita: lo stato della partita.
- **Stesso seed + stesse giocate = stessa partita, sempre e su ogni dispositivo.** Questo permette tre cose:
  - nella fase 2 il server (un Durable Object per partita su Cloudflare) passa solo le giocate e può rifare la partita per controllare i barbari;
  - **i replay sono quasi gratis**: seed più lista di giocate, pochi KB. Utile anche per i video TikTok;
  - i test sono automatici.
- **Ritardo delle giocate (fase 2):** ogni giocata viene eseguita al passo attuale +6 (300 ms). Il secondo di entrata in campo nasconde il ritardo della rete.

**Grafica.**
- 2D con **Phaser 3**, oppure PixiJS se Claude Code lo ritiene più leggero.
- Vista dall'alto leggermente inclinata, telefono in verticale.
- La grafica legge lo stato della simulazione e fa la **media fra due passi**, così l'animazione è fluida a 60 fps.

**Dove vive.**
- Proposta: una cartella `tre-torri/` nel repo del gioco (`jefebcn/fantatitano-gioco`), che ha già il deploy e l'account Cloudflare dedicato. In alternativa un repo nuovo: decide Alex.
- Come il gioco di calcio: stesso indirizzo di Fantatitano, deploy separato, nascosto.

**Dati.**
- **Fase 1:** solo nel telefono (mazzo salvato in `localStorage`, con try/catch).
- **Dalla fase 2:** Supabase, con queste tabelle:
  - `profili`
  - `collezione`
  - `mazzi`
  - `partite` (seed, giocate, risultato, `contro_bot` sì/no)
  - `forma_settimana`

---

## 7. Il bot

Il bot usa **le stesse regole e lo stesso fiato** del giocatore. Non bara e non vede le card in mano all'avversario.

| Parametro | Facile | Medio | Difficile |
|---|---|---|---|
| Tempo di reazione | 2,0–3,0 s | 1,2–1,8 s | 0,6–1,0 s |
| Errore di posizione | ±2 caselle | ±1 casella | ±0,3 caselle |
| Gestione del fiato | gioca appena può | aspetta di avere almeno 6 | accumula fino a 8–9 per gli attacchi grossi |
| Risposte giuste (tabella sotto) | 40% | 70% | 90% |

**Logica, in ordine di priorità:**
1. **Difesa.** Quando unità nemiche entrano nella sua metà, sceglie una risposta dalla tabella e la posa tra la minaccia e la torre, spostata di 2–3 caselle di lato perché venga attirata dalla torre.
2. **Contrattacco.** Dopo una difesa riuscita, se gli restano unità vive, ci aggiunge dietro una card d'attacco nella stessa corsia.
3. **Attacco.** Se ha abbastanza fiato e nessuna minaccia, parte con una spinta: Difensore davanti e Regista o Bomber dietro, nella corsia della torre più debole.
4. **Azioni.**
   - Rovesciata se ci sono almeno 3 unità nemiche entro 2,5 caselle con almeno 600 punti vita in tutto, oppure per finire una torre.
   - Fallo tattico contro la Curva.

**Tabella delle risposte (prima versione):**

| Minaccia | Risposte preferite |
|---|---|
| Curva | Fallo tattico, Mediano, Rovesciata, Tito |
| Bomber | Curva, Terzino, Portiere |
| Ala | Portiere, Terzino, Curva |
| Difensore | Bomber, Curva |
| Tito | Regista, Portiere |
| Regista | Ala, Terzino, Fallo tattico |

**Mazzi del bot:** 3 mazzi preimpostati per livello, scelti a caso a ogni partita.

---

## 8. Ricerca partita (fase 2, ma la schermata si prepara già)

1. "Cerco avversario…" per **10–15 secondi**: si cerca un giocatore vero in coda, con coppe simili alle proprie.
2. Se non c'è nessuno, entra **un bot** con livello vicino a quello del giocatore.
3. **Nomi dei bot sempre inventati**, mai di persone reali, mai cognomi del campionato. Si usa un generatore (es. `Ultras_Borgo92`, `TitanoKid`, `PennaRossa_7`).
4. Le partite contro i bot vengono **segnate nel database** (`contro_bot = true`). Valgono per coppe e buste di gioco, ma sono escluse da qualsiasi classifica che un giorno avesse premi veri.
5. Le **sfide tra amici via link** sono sempre solo tra persone vere.

In fase 1 la schermata c'è già, ma finisce sempre col bot.

---

## 9. Cosa deve esserci nel prototipo (fase 1)

**Schermate:**
1. **Menu:** Gioca (scelta del livello del bot), Mazzo.
2. **Mazzo:** scegliere 8 card tra le 12, con il costo medio mostrato. Un mazzo di partenza è già pronto.
3. **Ricerca avversario** finta (3–5 s), poi schermata "VS".
4. **Partita:** campo, torri con barre della vita, mano di 4 card con anteprima, barra del fiato, timer, corone.
5. **Risultato:** vittoria, sconfitta o pareggio, corone, durata, card più giocata.

**Strumento di bilanciamento (importante):**
- Script `npm run sim -- --partite 1000` che fa giocare bot contro bot senza grafica e stampa:
  - percentuale di vittorie per card presente nel mazzo;
  - durata media delle partite;
  - percentuale di partite finite ai supplementari e in pareggio.
- Obiettivo: nessuna card sopra il 55% di vittorie quando è nel mazzo, nessuna sotto il 45%.

**Criteri per dire "fatto":**
- [ ] Una partita intera contro il bot gira a 60 fps su un iPhone di fascia media e nel browser di Android.
- [ ] Test automatico: stesso seed + stesse giocate → stesso stato finale, confrontando l'impronta (hash) dello stato a fine partita.
- [ ] Il simulatore gira 1000 partite senza errori e stampa i numeri.
- [ ] Tutti i valori delle card e delle torri stanno in **un solo file di configurazione** (`sim/config.ts` o `.json`), così si tarano senza toccare il codice.
- [ ] Un replay salvato (seed + giocate) si può riguardare.
- [ ] Nessun asset o testo preso da altri giochi. Personaggi veri solo dal bucket `personaggi`, con consenso.

**Fuori dalla fase 1:** online, account, collezione, buste, coppe, arene, audio definitivo, grafica Fantatitano definitiva.

---

## 10. Fase 3 in breve (solo come direzione)

- **Coppe e 3 arene:**
  - "Il Campetto";
  - "Stadio di Borgo";
  - "Stadio del Titano" (nomi inventati, nessuno stadio reale).
- **Buste** guadagnate solo vincendo, con un massimo al giorno. Dentro: varianti con i volti e monete.
- **Livelli delle card** con un tetto basso (massimo +10% di statistiche), così vince chi gioca meglio e non chi gioca di più.
- **Classifica settimanale per squadra del cuore** (squadre del Campionato del Titano, con gli stemmi inventati).

---

## 11. Domande aperte per Alex

1. Nome definitivo (va verificato col marchio FANTATITANO).
2. Cartella nel repo del gioco o repo nuovo.
3. Solo calcio a 11 o anche card del Futsal fin da subito (es. un'arena Futsal arancione).
4. Quali 8 giocatori nelle prime 12 card.
5. Il gioco 3D: archiviato con il tag `archivio-gioco-3d` e tolto da main (deciso il 12/12).
