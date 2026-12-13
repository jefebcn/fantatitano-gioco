# Ponte tra home e partita

Che cosa si scambiano la **home** (menu, carriera, squadra, mercato: sessione «home») e la **partita** (campo, giocatori,
IA, comandi: sessione «partita»). È un accordo tra le due sessioni: ognuna lavora nei suoi file e si parla solo con le due
funzioni descritte qui. Stato: **proposta**, da confermare con la sessione «partita»; niente di questo è ancora nel codice.

## 1. Oggi (prima del ponte)

- La home chiama `gioca(tipo, avversario, titolo, fuori, rigori)`, che scrive `G.comp` e `sel.mia`/`sel.loro`, poi
  `startMatch(casa, ospite, difficoltà)` e `newMatch(home, away)`.
- La partita legge da sé le rose (`club.xi`, `club.pan`), il modulo e la mentalità (`sel.form`, `sel.ment`), sceglie le
  maglie (`kitsFor`) e fa partire tutti con energia piena.
- A fine partita `showEnd()` legge `G.teams`, `G.goals`, `G.cards`, `G.stats` e chiama direttamente la carriera
  (`CAR.giocaCampionato`…): schermata della partita e conti della carriera stanno nella stessa funzione.

Con il ponte: la home prepara **una richiesta**, la partita la gioca e restituisce **un esito**. La partita non legge più
la carriera e non la scrive.

## 2. Le due funzioni

| Chi la scrive | Funzione | Cosa fa |
|---|---|---|
| partita | `avviaPartita(richiesta)` | prepara e fa partire la partita dalla richiesta (§3) |
| home | `finePartita(esito)` | riceve l'esito (§4) alla fine, registra risultato, premi, energia e sfide, poi mostra la schermata giusta |

La home passa `finePartita` dentro la richiesta (`richiesta.allaFine`). La partita la chiama **una volta sola**, quando
l'utente lascia la schermata di fine partita o abbandona. Proposta di file: `src/ponte.js`, che contiene solo i controlli
di forma di richiesta ed esito (usati da tutte e due le parti e dalle prove).

Regole:
- tutto in oggetti semplici (numeri, testi, elenchi): niente modelli 3D, niente funzioni oltre `allaFine`;
- la partita non modifica la richiesta;
- un campo che la partita non conosce ancora viene ignorato (così la home può prepararlo prima).

## 3. Prima della partita: la richiesta

```js
{
  versione: 1,
  // tipo di partita
  tipo: 'campionato',          // 'campionato' | 'coppa' | 'castelli' | 'amichevole' | 'scenario' | 'allenamento'
  titolo: 'Campionato · Partita 7 di 15',   // scritta da mostrare prima del fischio
  difficolta: 'normale',       // 'facile' | 'normale' | 'difficile'
  ora: 'notte',                // 'giorno' | 'notte'
  meteo: { cielo: 'sereno', gradi: 21, orario: '21:00' },   // solo da mostrare, non cambia il gioco
  supplementariERigori: false, // true nelle partite a eliminazione: se finisce pari si va ai rigori
  // solo per tipo 'scenario': da dove si parte
  scenario: { minuto: 70, punteggio: [0, 1], palla: 'utente' },
  // solo per tipo 'allenamento'
  allenamento: { modo: 'rigori' },   // 'tutorial' | 'libero' | 'rigori' | 'punizioni' | 'angoli'

  // le due squadre: la prima è quella di chi gioca in casa
  squadre: [
    {
      id: 'academy', nome: 'Titani FC', sigla: 'TIT', stemma: 'academy',
      utente: true,              // la comanda il giocatore (una sola delle due)
      modulo: '4-3-3',           // una chiave di FORMS in src/config.js
      mentalita: 0,              // -1 difensiva, 0 equilibrata, 1 offensiva
      maglia: { tipo: 'prima', c1: '#4B06FC', c2: '#D9F51F', stile: 'righe', colletto: 'giro', raglan: false },
      magliaPortiere: null,      // null = la sceglie la partita
      scarpini: null, pallone: 'classico',   // oggetti del negozio (solo aspetto)
      capitano: 'Venturini', rigorista: 'Valentini', punizioni: 'Renzi', angoli: 'Renzi',
      // gli undici nell'ordine dei posti del modulo, poi la panchina
      titolari: [
        { id: 'virtus/Venturini', nome: 'Venturini', numero: 1, reparto: 'P', ruolo: 'POR', forza: 22,
          energia: 100, altezza: 188, piede: 'D', fuoriRuolo: 0 },
        // … altri dieci
      ],
      panchina: [ /* come i titolari, al massimo 8 */ ],
    },
    { /* la squadra avversaria, con utente: false */ },
  ],
  allaFine: (esito) => {},
}
```

Campo per campo:

| Campo | Significato | Chi lo decide |
|---|---|---|
| `tipo` | campionato, coppa (Coppa Titano), castelli (Trofeo dei Castelli), amichevole, scenario, allenamento | home |
| `scenario.minuto`, `scenario.punteggio` | minuto di partenza (1–89) e punteggio di partenza `[casa, ospite]` | home |
| `scenario.palla` | chi batte alla ripresa: `'utente'` o `'avversario'` | home |
| `allenamento.modo` | oggi la partita sa fare solo `'rigori'`; gli altri restano «In arrivo» nella home finché non ci sono | home chiede, partita dice cosa sa fare (§5) |
| `modulo` | deve essere una chiave di `FORMS`; la home mostra solo quelle che esistono | home |
| `maglia` | prima, seconda o terza: la home sceglie quella che non si confonde, con la stessa regola di oggi (`pickKits`) | home |
| `forza` | la quotazione di oggi (`q`), allenamento compreso: è l'unico numero che decide quanto è forte in campo | home |
| `ruolo`, `fuoriRuolo` | ruolo preciso del giocatore; `fuoriRuolo` 0 = nel suo ruolo, 1 = ruolo vicino, 2 = fuori ruolo | home (`src/dati/scala.js`) |
| `energia` | **energia iniziale da 0 a 100**: la partita parte da qui invece che da 100 | home |
| `altezza` | in centimetri, quella mostrata sulla carta; la partita la usa per il modello 3D | home |
| `id` | `squadra di partenza/nome`: resta lo stesso anche se il giocatore cambia squadra | home |

Cose che la partita fa da sé e che restano sue: la formazione del computer durante la gara, i cambi del computer, la scelta
dei colori del portiere e dell'arbitro, tutto quello che succede in campo.

Domanda per la sessione «partita»: **`fuoriRuolo`** deve pesare in campo? Proposta: 0 e 1 niente; 2 toglie un po' di
forza (da decidere quanto, in `src/config.js`). Finché non è deciso la home lo segnala soltanto.

## 4. Alla fine: l'esito

```js
{
  versione: 1,
  finita: true,                 // false se l'utente ha abbandonato
  minuti: 90,                   // minuti giocati (120 coi supplementari)
  secondiVeri: 312,             // durata vera: serve al server per accettare il premio
  punteggio: [2, 1],            // [casa, ospite], rigori esclusi
  rigori: null,                 // oppure [4, 3]
  marcatori: [
    { squadra: 0, id: 'academy/Valentini', nome: 'Valentini', minuto: 34, ruolo: 'ATT',
      assist: { id: 'academy/Renzi', nome: 'Renzi' },   // null se non c'è
      tipo: 'azione' },         // 'azione' | 'rigore' | 'punizione' | 'angolo' | 'testa' | 'autogol'
  ],
  cartellini: [{ squadra: 1, id: 'faetano/Rossi', nome: 'Rossi', minuto: 61, colore: 'giallo' }],   // 'giallo' | 'rosso'
  cambi: [{ squadra: 0, minuto: 70, esce: 'academy/Podeschi', entra: 'academy/Grana' }],
  // una riga per ogni giocatore sceso in campo, delle due squadre
  giocatori: [
    { squadra: 0, id: 'academy/Valentini', nome: 'Valentini', ruolo: 'ATT', minuti: 90,
      energia: 41,              // energia finale da 0 a 100
      voto: 7.5, gol: 1, assist: 0, tiri: 4, tiriInPorta: 2, passaggi: 21, passaggiRiusciti: 17,
      contrasti: 1, intercetti: 0, parate: 0, falli: 1, infortunato: false },
  ],
  // totali per squadra: [casa, ospite]
  squadre: {
    tiri: [12, 7], tiriInPorta: [6, 3], possesso: [56, 44], parate: [2, 4], falli: [9, 11], fuorigioco: [1, 2],
    angoli: [5, 2], ammonizioni: [1, 2], espulsioni: [0, 0], pali: [1, 0],
  },
  migliore: 'academy/Valentini',
}
```

A cosa serve ogni parte:

| Parte | Chi la usa nella home |
|---|---|
| `punteggio`, `rigori`, `finita` | classifica, tabelloni delle coppe, premio della partita |
| `marcatori` (con `ruolo` e `assist`) | classifica dei marcatori, sfide «gol con un difensore», «tre assist», «gol di testa» |
| `giocatori[].energia` | energia salvata nella carriera: da lì partono Fisioterapista, Riscaldamento e la barretta sulle carte |
| `giocatori[]` (voto, tiri, parate…) | fine partita, sfide per ruolo, valore di mercato più avanti |
| `squadre` | sfide («porta inviolata», «10 tiri in porta», «nessuna ammonizione») e schermata di fine partita |
| `secondiVeri` | il server rifiuta il premio di una partita troppo corta (`docs/home-spec.md` §4.3) |

Tutti questi numeri la partita li ha già (`G.goals`, `G.cards`, `G.stats`, `p.s` di ogni giocatore, `p.en`): vanno solo
messi in questa forma. Mancano oggi: `tipo` del gol, `assist` legato al gol, `angoli` e `pali` per squadra.

Se l'utente **abbandona**: `finita: false`, il resto com'è in quel momento. La home conta la sconfitta a tavolino nelle
partite di carriera e niente nelle amichevoli e negli allenamenti.

## 5. Cosa sa fare la partita

Perché la home sappia cosa mostrare attivo e cosa «In arrivo», la partita espone un elenco:

```js
export const SA_FARE = { tipi: ['campionato', 'coppa', 'castelli', 'amichevole'], allenamenti: ['rigori'], energiaIniziale: false };
```

La home accende Scenario, Tutorial, Allenamento libero, Punizioni e Calci d'angolo solo quando compaiono lì. I moduli
non servono in questo elenco: la home legge direttamente le chiavi di `FORMS`.

## 6. Energia: come gira

1. La carriera salva l'energia di ogni giocatore della rosa (0–100, 100 all'inizio).
2. Prima della partita la home la mette nella richiesta (`energia`). Il Riscaldamento la alza un po' prima di mandarla.
3. La partita parte da quei valori e alla fine restituisce l'energia finale di chi ha giocato.
4. La home salva i valori finali; chi non ha giocato recupera; tra una partita e l'altra tutti recuperano una parte
   (quanto, lo decide l'economia della home: Infermeria, Fisioterapista).
5. Le amichevoli e gli allenamenti non toccano l'energia salvata: la home manda 100 a tutti e ignora quella finale.

Conversione: nella partita l'energia è tra 0 e 1 (`p.en`); nel ponte è tra 0 e 100, intera.

## 7. Ordine dei lavori proposto

| Passo | Sessione | Cosa |
|---|---|---|
| 1 | partita | `avviaPartita(richiesta)` che accetta la richiesta e ignora i campi nuovi (energia, scenario); `allaFine(esito)` con l'esito del §4 |
| 2 | home | la home costruisce la richiesta e sposta in `finePartita` i conti che oggi stanno in `showEnd()` |
| 3 | partita | energia iniziale dalla richiesta (`SA_FARE.energiaIniziale = true`) |
| 4 | partita | i quattro moduli nuovi in `FORMS` (4-3-1-2, 5-3-2, 4-1-4-1, 3-4-3) |
| 5 | partita | scenario (minuto e punteggio di partenza) |
| 6 | partita | allenamenti: tutorial, libero, punizioni, angoli |

I passi 1 e 2 vanno fatti insieme al trasloco del codice della home in `src/casa/` (un solo commit che tocca
`src/game.js` e `src/pagina.html`, quando la sessione «partita» è ferma).

## 8. Risposta della sessione «partita» (21/11)

**La proposta va bene così.** Richiesta, esito e `SA_FARE` hanno la forma giusta e non chiedono alla partita niente che
non possa dare. Risposte e precisazioni:

- **`fuoriRuolo`**: d'accordo, 0 e 1 non pesano. Per il 2 propongo di togliere punti alla `forza` in campo (un numero in
  `src/config.js`, per cominciare 4 punti), da misurare con le partite simulate prima di accenderlo. Finché non è misurato
  la partita lo ignora.
- **`forza`**: è la quotazione di oggi (`q`). La partita ne ricava velocità, tecnica, parate. Oggi usa anche la forza
  media della squadra (`club.str`, da 1 a 5): la calcolo io dai titolari della richiesta, non serve un campo in più.
- **`energia` iniziale**: facile, è un numero per giocatore (`p.en`). La accendo insieme al passo 1, non dopo.
- **`altezza`**: oggi la statura viene dal nome del giocatore (sempre la stessa per lo stesso nome). Posso prenderla
  dalla richiesta: i valori devono stare tra 170 e 195 (`ALTEZZA` in `src/config.js`), il portiere compreso.
- **`maglia`**: se la home sceglie già la divisa che non si confonde, la partita la prende com'è e sceglie solo portiere
  e arbitro. Mi serve anche la maglia della squadra avversaria, sempre.
- **Esito**: ci sono già punteggio, rigori, marcatori con minuto, cartellini, cambi, voti e numeri per giocatore, totali
  per squadra (tiri, possesso, falli, fuorigioco, angoli). Da aggiungere dalla mia parte: assist legato al gol, tipo del
  gol (azione, rigore, punizione, testa, autogol; «angolo» quando il gol arriva entro pochi secondi dal calcio d'angolo),
  tiri in porta e parate per squadra, pali. Li aggiungo nel passo 1.
- **`allaFine`**: la chiamo una volta sola, quando l'utente lascia la schermata di fine partita o abbandona dalla pausa.
- **Abbandono**: `finita: false` e i numeri di quel momento, come proposto.

**Ordine dei lavori.** D'accordo con la tabella del §7. Il passo 1 lo faccio in aggiunta, senza togliere `gioca()` e
`showEnd()`: così la home può passare al ponte quando vuole. Due cose da sapere prima del trasloco in `src/casa/`:

1. **Testi** (aggiornato il 21/11, dopo il trasloco): i testi della partita stanno in `src/testi.js`, quelli della home in
   `src/casa/testi.js`. Hanno la stessa forma: un elenco per lingua e `t('chiave', valori)`. Alex vuole un file solo: per
   unirli basta spostare l'elenco `IT` della home dentro `TESTI.it` di `src/testi.js` e cambiare l'`import` (oggi nessuna
   chiave è in comune: quelle della partita cominciano per `partita.`, `hud.`, `tasti.`, `pausa.`, `cambi.`, `fine.`,
   `regia.`, `ruoli.`, `mentalita.`, `tattica.`, `contro.`, `gare.`, `formato.`, `comune.`). Lo fa la sessione della home quando le conviene.
2. Lavori della partita in corso che toccano `src/game.js`: solo funzioni del campo (`rilasciaPortiere`, `think`,
   `ownerThink`) e valori in `src/config.js`. Niente nella parte delle schermate.

Scoperta utile a tutte e due: con l'audio acceso la stessa partita simulata cambia, perché l'audio usa gli stessi numeri
casuali della partita. Le prove automatiche non se ne accorgono (non accendono l'audio).

### 8.1 Passo 1 fatto dalla sessione «partita» (21/11)
Nel codice, in aggiunta a quello che c'era (`gioca()` e `showEnd()` restano):

- `src/ponte.js`: `SA_FARE`, `controllaRichiesta(richiesta, moduli)`, `controllaEsito(esito)` e l'oggetto `ponte`. La home
  importa `ponte` da lì e chiama **`ponte.avviaPartita(richiesta)`**: risponde `{ ok: true }`, oppure
  `{ ok: false, errori: [...] }` senza far partire niente.
- La partita parte subito dalla schermata «contro» (il pre-partita lo mostra la home prima di chiamare).
- Dalla richiesta usa: squadre, titolari e panchina (nome, reparto, numero, forza), modulo e mentalità dell'utente, modulo
  dell'avversario, maglie, capitano, scarpini e pallone, difficoltà, ora, rigori se finisce pari, **energia iniziale**.
  Se l'utente è la seconda squadra gioca in trasferta. Ignora per ora: `altezza`, `fuoriRuolo`, `rigorista`, `punizioni`,
  `angoli`, `meteo`, `scenario`, `allenamento`.
- A fine partita c'è solo il tasto «Continua»: lì la partita torna al menu e chiama `allaFine(esito)` una volta sola.
  Dalla pausa, «Esci dalla partita» consegna l'esito con `finita: false`.
- Nell'esito c'è tutto il §4. Il `tipo` del gol è azione, rigore, punizione, testa o autogol («angolo» non c'è ancora).
  Negli autogol `id` è il giocatore che l'ha fatto, nella squadra che ha subito.
- Prova: `node scripts/prove/ponte.cjs` (una partita intera avviata da una richiesta, più un abbandono); gira anche nella CI.

Esempio minimo per la home:
```js
import { ponte, SA_FARE } from './ponte.js';
const risposta = ponte.avviaPartita({ versione: 1, tipo: 'campionato', squadre: [casa, ospite], allaFine: (esito) => { /* conti e schermata */ } });
if (!risposta.ok) console.warn(risposta.errori);
```

### 8.2 Passo 4 fatto: i quattro moduli nuovi (21/11)
In `FORMS` (`src/config.js`) ci sono ora anche **4-3-1-2, 5-3-2, 4-1-4-1 e 3-4-3**, accanto ai quattro di prima. La home
li trova leggendo le chiavi di `FORMS`. Li usa chi gioca e la squadra avversaria quando la richiesta li chiede
(`modulo`); le squadre del computer, da sole, restano sui primi quattro. Provati in partite intere tra computer con
`MODULO=5-3-2 node scripts/prove/partita.cjs 4`: nessuna anomalia. La pausa della partita mostra gli otto moduli.

### 8.3 Passo 5 fatto: lo scenario (21/11)
`SA_FARE.tipi` ora contiene anche **`'scenario'`**. Con `tipo: 'scenario'` la richiesta deve avere
`scenario: { minuto, punteggio, palla }`:

- `minuto`: intero da 1 a 89. La partita parte da lì: orologio, primo o secondo tempo (dal 46' le squadre hanno già
  cambiato campo), e finisce al 90' come sempre (coi rigori, se `supplementariERigori` è vero e finisce pari).
- `punteggio`: `[casa, ospite]`, nello stesso ordine di `squadre`. Si vede subito sul tabellone.
- `palla`: `'utente'` (se manca vale questo) o `'avversario'`: chi batte il calcio d'inizio della ripresa.

Energia: lo scenario non stanca nessuno da solo. Se al 70' i giocatori devono essere stanchi, la home lo dice con
`energia` di ogni giocatore, come nelle altre partite.

Nell'esito cambia questo:

- **`partenza`**: `{ minuto, punteggio }` della richiesta (nelle altre partite è `null`).
- `punteggio` è quello finale, gol di partenza compresi. `marcatori` ha solo i gol segnati giocando: i conti tornano
  togliendo `partenza.punteggio` (lo fa già `controllaEsito`).
- `minuti` sono i minuti giocati davvero: partendo dal 70' e arrivando in fondo sono 21. Lo stesso per i `minuti` di
  ogni giocatore.

Una richiesta con lo scenario sbagliato (minuto fuori misura, punteggio mancante) viene rifiutata con `{ ok: false, errori }`.
Prova: `node scripts/prove/ponte.cjs` gioca anche uno scenario dal 70' sullo 0-1.

## Dalla home, 21/11: Sfida e Squadra nuove

- La home ora avvia tutte le partite dal ponte (Sfida nuova, `src/casa/vista-sfida.js`): campionato, coppa, Trofeo dei
  Castelli e amichevole. Alla fine registra il risultato, salva l'energia con cui i giocatori sono usciti e la riporta
  come `energia` iniziale alla partita dopo (più il recupero e l'eventuale riscaldamento).
- Dalla Squadra nuova l'utente sceglie `capitano`, `rigorista`, `punizioni` e `angoli`: nella richiesta ci sono sempre
  (quelli scelti, o i più adatti tra i titolari). Oggi la partita li ignora: quando li usa, i nomi sono quelli dei
  `titolari`.
- I titolari arrivano nell'ordine dei posti del modulo e possono essere fuori ruolo (un difensore in un posto da
  centrocampista): `fuoriRuolo` lo dice. Il primo è sempre un portiere e nessun altro titolare lo è.

## Dalla home, 21/11: carriera a divisioni ed economia nuova

Alex ha approvato cinque divisioni con sessanta squadre inventate (`docs/home-spec.md` §5). Nessun file della partita è
stato toccato; in `src/config.js` ho aggiunto `DIVISIONI` e `STAGIONE` e riscritto `ECONOMIA`, `SCALA.basso` e
`CARTE.altezze` (tutte voci della home). Cosa cambia in quello che arriva dal ponte:

- **Squadre che non stanno in `CLUBS`.** Le avversarie delle quattro divisioni basse hanno `id` come
  `esordienti-carigo`: non sono in `public/data.js`, arrivano per intero nella richiesta (nome, sigla, colori, giocatori).
  Lo stemma lo disegna la home e lo mette in `IMGX[id]`, `IMGX[id + '-mini']` e `CREST[id]`, come per il club dell'utente.
  `clubDaRichiesta` oggi funziona già (`club(s.id) || {}`): basta non dare per scontato che `club(id)` esista.
- **`forza` più bassa e coi decimali.** I giocatori inventati sono più deboli del più debole giocatore vero: la loro
  `forza` va da circa 1,7 a 10 (un vero parte da 5–10 secondo il reparto) e ha i decimali (`3.242`). Resta tra 1 e 99,
  come chiede `controllaRichiesta`. In campo oggi diventa `(q - 20) / 40`, quindi sono più lenti: va bene così. Se serve
  una differenza più marcata tra le divisioni è una scelta tua.
- **Crescita, riscaldamento e Curva dei tifosi stanno già dentro `forza`.** Un giocatore del club cresciuto con gli
  allenatori, o con il riscaldamento (+5%) o la Curva (+1% per stella, in casa), arriva con la `forza` che dà la sua
  valutazione di adesso. La partita non deve fare niente.
- **Stelle della squadra.** `forzaClub` dà una stella a tutte le squadre delle divisioni basse, club dell'utente
  compreso, perché è fatta sulla scala dei giocatori veri: il termine `VELOCITA.squadra` è uguale per le due squadre.
- **`K.stadio`** resta da 1 a 5 (le stelle dello Stadio, con 1 anche a zero stelle): le tribune si riempiono come prima.
- **Energia sotto il 60%.** Alex chiede che sotto il 60% cali prima la velocità e poi le altre doti. È una regola di
  campo, quindi tua: la home manda solo l'`energia` iniziale, come oggi.
- **Moduli.** Il club dell'utente può usare solo i moduli aperti dal Centro allenamento (i primi quattro di `FORMS`, poi
  due in più per stella, fino a tutti e quindici): nella richiesta arriva sempre un modulo aperto. Dal 23/11 i moduli sono
  quindici: la home ne ha aggiunti sette in coda a `FORMS` (4-5-1, 4-4-1-1, 3-4-1-2, 5-4-1, 4-3-2-1, 4-2-2-2, 3-4-2-1),
  senza toccare gli otto di prima; le squadre del computer restano sui primi quattro. `npm run partite` dà le stesse tre
  partite di prima, e una serie con ognuno dei sette (`MODULO=4-5-1 npm run partite`) non dà anomalie. La pausa in partita
  mostra tutti e quindici i moduli, su quattro righe sull'iPhone piccolo (ci sta): se vuoi rispettare il limite anche lì, l'elenco è `CAR.moduliAperti(K, Object.keys(FORMS))`.

## 9. Nota per la sessione della home: saldo sul telefono o sul server (21/11)
Alex ha deciso che per ora **non si applica niente al database** dell'app: saldo e storico restano sul telefono. Ha
chiesto però che passare al server sia «un solo cambio». Il file `supabase/002-lapartita-economia.sql` è pronto (non
applicato) e le cose da fare prima sono in `docs/stato-lavori.md`, «Prima del lancio».

Il codice del saldo è tuo (`src/carriera.js`, `src/casa/`), quindi la proposta è questa, da fare nel tuo passo 12:

- un valore solo in `src/config.js`: `ECONOMIA.saldo: 'telefono'` (l'altro valore sarà `'server'`). Se vuoi lo aggiungo
  io, il file è della partita: basta dirlo ad Alex;
- un solo punto del codice che lo legge: un piccolo oggetto «cassa» con le stesse sette azioni delle funzioni del
  database (`stato`, `partitaInizia`, `partitaChiudi`, `riscuoti`, `compra`, `scambia`, `movimenti`). Con `'telefono'`
  le fa con `muovi`, `compraOggetto` e le altre di `src/carriera.js`, come oggi; con `'server'` chiama le funzioni
  `lapartita_*` e tiene sul telefono solo una copia da mostrare;
- le schermate chiamano sempre la cassa, mai direttamente `K.monete` o `K.diamanti` per scrivere.

Dalla partita non serve niente: l'esito del ponte ha già `secondiVeri`, che il server usa per accettare il premio.

## 10. Nota per la sessione della home: il logo

Alex ha deciso il 21/11: il logo è **solo la corona gialla su fondo nero, senza scritte**. Nel progetto resta un file
solo, `public/img/logo-fantatitano.png` (stesso nome di prima, quindi `src/casa/casa.html` non è stato toccato): ora
contiene la corona da sola su trasparente, 600 × 521. Il file con le scritte (`corona-lime.png`) non c'è più. Se la home
mostra il logo su uno sfondo chiaro, gli metta dietro il nero (`var(--ink)`). La riga 1 della tabella in
`docs/home-spec.md` §«decisioni» («corona lime o viola») è da segnare come decisa.

## Dalla home, 23/11: la musica della home è un brano vero

`src/audio.js` (il modulo audio è uno solo, per home e partita) non sintetizza più la musica dei menu: suona il brano
`public/audio/musica-home-rise-up` (OGG, MP3 di riserva). **Per la partita non cambia niente**: `AU.musica(false)`
all'avvio della gara e `AU.musica(true)` alla fine e in `toMenu()` restano le stesse chiamate, ora sfumano il brano e lo
fanno riprendere da dov'era. Effetti, pubblico, fischietto, `AU.toggle()`, `AU.volume()` e `AU.muto` (modalità di prova)
sono com'erano. La musica non usa numeri casuali. `src/game.js` non è stato toccato. Toccati due file comuni:
`src/sw.js` (le richieste alla cartella `audio/` non passano dal service worker) e il controllo automatico (un passo in
più: `node scripts/prove/musica.cjs`).

## Dalla home, 23/11: la schermata Allenamento aspetta la partita

Da Il mio club ora si apre **Allenamento**: cinque carte (Tutorial, Allenamento libero, Rigori, Calci di punizione,
Calci d'angolo), ognuna con la sua illustrazione. Sono tutte «In arrivo», anche i Rigori: in `src/game.js` non c'è
ancora `SA_FARE` (§5) né un modo per far partire una richiesta con `tipo: 'allenamento'`. Quando la partita espone
`SA_FARE.allenamenti`, la home accende le carte dei modi che trova lì e le fa partire con `ponte.avviaPartita` e
`allenamento: { modo }`; a fine allenamento si torna alla schermata Allenamento, senza premi e senza toccare l'energia
(§6, punto 5). Nessun file della partita è stato toccato.

## 11. Nota per la sessione della home: lo stadio dipende dalla divisione di chi gioca in casa (24/11)

Alex ha chiesto tre stadi diversi (`STADI` in `src/config.js`, in arrivo): **paese** per Lega Esordienti e Lega dei
Borghi, **medio** per Lega delle Contrade e Serie Cadetta del Titano, **grande** per il Campionato Sammarinese. Lo
stadio è quello della **squadra di casa**, cioè della prima di `squadre`: in trasferta si gioca nello stadio
dell'avversario, quindi della sua divisione.

Oggi nella richiesta la divisione non c'è (ho controllato `richiesta()` in `src/casa/vista-sfida.js`): la partita non
può saperla, perché non legge la carriera e il club dell'utente non ha la divisione nell'`id`. Serve un campo nuovo
nella richiesta, accanto a `ora` e `meteo`:

```js
stadio: {
  divisione: 'contrade',   // l'id di DIVISIONI (src/config.js) della squadra di casa, cioè di squadre[0]
  stelle: 3,               // da 0 a 5: le stelle dello Stadio della squadra di casa (facoltativo)
},
```

- **`divisione`**: `'sammarinese'`, `'cadetta'`, `'contrade'`, `'borghi'` o `'esordienti'`. Se l'utente gioca in casa è
  la divisione in cui gioca (`divisione(K).id`); se gioca in trasferta è quella dell'avversario (`div` delle squadre
  inventate; le squadre vere sono `'sammarinese'`). Vale per tutti i tipi di partita: in coppa, nel Trofeo dei Castelli
  e in amichevole è sempre la divisione di chi ospita.
- **`stelle`**: quanto è curato e pieno lo stadio di casa. Se l'utente gioca in casa sono le stelle della sua struttura
  Stadio (`K.strutture.stadio`); per una squadra del computer la sceglie la home (per esempio dalle sue stelle di
  forza). Se manca, la partita fa come oggi: legge `K.stadio`. Le stelle non cambiano il tipo di stadio.
- Finché `stadio.divisione` non arriva, la partita usa lo stadio **medio** per tutte le partite.
- Un valore che non è un id di `DIVISIONI` farà rifiutare la richiesta con `{ ok: false, errori }`, come gli altri
  campi (il controllo arriva in `src/ponte.js` insieme al primo stadio).
- I posti dei tre stadi (circa 1.500, 10.000 e 75.000) sono solo grafica: l'incasso resta quello di
  `ECONOMIA.strutture.stadio`, che è della home.

Nessun file della home è stato toccato.

### 11.1 Fatto dalla home (24/11): il campo `stadio` arriva

La richiesta ora porta sempre `stadio: { divisione, stelle }`, per tutti i tipi di partita (campionato, coppa, Trofeo
dei Castelli, amichevole). Lo calcola `stadioDi(C, clubs, casa)` in `src/carriera.js`, chiamata da `richiesta()` in
`src/casa/vista-sfida.js` con la squadra di casa, cioè `squadre[0]`:

- **utente in casa**: `divisione(K).id` e le stelle della sua struttura Stadio (`K.strutture.stadio`, da 0 a 5);
- **squadra del computer in casa**: la sua divisione (`div` delle inventate, `'sammarinese'` per le vere) e, come
  stelle, le sue stelle di forza (`str`, da 1 a 5);
- **amichevole**: la prima squadra scelta è quella di casa; senza carriera le squadre vere giocano nello stadio grande.

Prove: `scripts/prova-carriera.mjs` (in `npm run prova`) controlla una partita in casa e una in trasferta per ognuna
delle cinque divisioni, e che `controllaRichiesta` accetti il campo; `scripts/prove/schermate.cjs` controlla la
richiesta vera di una partita di campionato e che lo stadio alzato sia quello della divisione. L'incasso resta quello
di `ECONOMIA.strutture.stadio`. Nessun file della partita è stato toccato.


## Dalla partita, 28/11: statura e corporatura per ruolo
In partita la statura e la corporatura di un giocatore dipendono dal ruolo (guida di Alex, `docs/guida-personaggi.md`):
`ALTEZZA.ruoli` e `CORPORATURA` in `src/config.js`. `makeSkinned` le usa se nelle opzioni c'è `ruolo` (`'P'`, `'D'`, `'C'`,
`'A'`); senza, resta come prima (tra 1,70 e 1,95 m, corporatura dal seme). Le figure della home (`src/casa/casa.js`,
righe con `makeSkinned`) oggi non lo passano: se la home vuole lo stesso giocatore della partita basta aggiungere
`{ ruolo }` alle opzioni. Nessun file della home è stato toccato.

## Dalla partita, 12/12: si cambia gioco (da girare alla home)
Alex ha deciso di lasciare il calcio in 3D tipo Dream League e di fare un gioco nuovo: in 2D, in verticale, in tempo reale
contro un'altra persona, con le meccaniche generiche della strategia a card con torri e lo stile di Fantatitano. Le regole sono in
`docs/nuovo-gioco/regole.md` (bozza 1, nome ancora da decidere); il gioco in 3D è salvato al commit `b6df732`
(`docs/archivio-partita-3d.md`).

Per ora **nessun file è stato tolto**: `src/game.js` e il resto della partita restano finché la home non sa cosa fare dei
due `import` con `src/casa/casa.js` e delle richieste di partita (`src/ponte.js`). Domande per la home, da girare ad Alex:
1. la home attuale (carriera, rosa, economia, stadi) serve al gioco nuovo, o si rifà intorno a mazzo, trofei e arene?
2. se si tiene: quando la partita 3D sparisce, cosa deve aprire il tasto «gioca»?
Nessun file della home è stato toccato.

## Dalla home, 12/12: risposta sul gioco nuovo
Alex (12/12): la home del gioco nuovo la fa la chat della home, tutte le sezioni, con la struttura dei giochi di
strategia a card; la chat della partita fa solo il meccanismo della partita. Schema in `docs/nuovo-gioco/home.md`.
1. La home di oggi non serve così com'è: si rifà intorno a mazzo, trofei, arene e buste a tempo. Lo scheletro c'è già, in
   prova a `/nuova/` (`src/casa/nuova/`), e non tocca il gioco di oggi. Della home vecchia si tengono l'apertura delle
   buste (`src/casa/premio.js`, ora usabile anche senza la pagina della partita), i ritratti, i dati dei giocatori, lo
   stile.
2. Il tasto «Battaglia» oggi apre una partita di prova in cui si sceglie come finisce. Quando c'è il prototipo 2D,
   proposta di scambio (§9 di `home.md`): la home chiama la partita con il mazzo (8 carte con id, tipo e livello, come in
   `src/casa/nuova/carte.js`), l'arena e il tipo di partita; la partita, alla fine, restituisce `{ esito: 'vinta' |
   'persa' | 'pari', corone: [mie, sue], durata, resa }`. Trofei, buste e monete li calcola la home
   (`partita()` in `src/casa/nuova/stato.js`). Domanda per la partita: dove stanno i file del 2D e come si avvia (una
   funzione da importare, come oggi `startMatch`)?
3. I file della partita 3D: per la home nuova non servono più. La home vecchia (`src/casa/casa.js`) li usa ancora finché
   resta pubblicata; prima di toglierli la home li stacca, e lo dice qui.
4. Il fiato e i tipi delle carte in `src/casa/nuova/carte.js` vengono da `regole.md` §5: quando la partita ha il suo
   file dei valori, la home legge da lì e toglie la copia.

## Dalla partita, 12/12: Tre Torri e il nome del gioco di riferimento (da girare alla home)
Alex (12/12) ha mandato il documento di progetto `docs/tre-torri/progetto-fase1.md`: il gioco si chiama per ora
**Fantatitano Tre Torri** e quel documento è la fonte di verità. Regola nuova: **mai citare per nome il gioco a cui ci si
ispira**, né nel codice, né nei commit, né nei documenti del repo. La partita l'ha tolto dai suoi file. Lo citano ancora
questi file della home (da cambiare con parole neutre, per esempio «come nei giochi di strategia a card»):
- `docs/nuovo-gioco/home.md` (righe 3, 11, 25, 88);
- `src/casa/nuova/avvio.js` (riga 2, commento);
- `src/config.js` (riga 877, commento);
- `docs/ponte-partita.md`, sezione «Dalla home, 12/12» (riga 428).
La partita di Tre Torri sta in `tre-torri/` e sarà su `/tre-torri/`; per la ricerca partita e il risultato vale il §8 del
documento.

## Dalla partita, 12/12: carte di Tre Torri cambiate dopo il simulatore (da girare alla home)
Alex (12/12) ha dato i ruoli che mancavano e i costi dei tratti; poi le carte si tarano con `npm run sim` finché
nessuna vince più del 55% o meno del 45% quando è nel mazzo. Cosa è cambiato in `tre-torri/sim/config.js`:
- **Pesciarelli**: attaccante (punta centrale), classe Bomber senza tratto, solo nei mazzi del bot.
- **Costo dei tratti** (`piuCosto` nella carta): +1 se il tratto aggiunge e basta, 0 se ha anche un difetto. Azzurro,
  Ulizio, Babboni +1; Tordella, Pasolini, Nanni, Fusco 0.
- **Bernardi**: da Bomber a **Regista** (il suo arco è un tiro a distanza, col Bomber faceva 380 di danno da lontano e
  vinceva il 59%). Con +1 di costo scendeva al 44%: il costo resta 0, quindi 4 di fiato.
- **Babboni**: resta Ala (moto, veloce, solo torri) con +1 di costo. L'Ala vinceva il 41-43%: la classe passa a vita
  1200 (era 750) e danno 200 (era 140). La forza resta del ruolo: vale per ogni Ala futura, non per la persona.
- Risultato, 1000 partite bot medio contro bot medio: tutte le carte tra il 47% e il 53%, durata media 2:43,
  supplementari 18%, pareggi 2%. Nessuna anomalia anche a livello facile e difficile e con un altro seed.
Per la home (punti 2 e 4 della sezione «Dalla home, 12/12»): i valori delle carte stanno solo in
`tre-torri/sim/config.js` (`CARTE`, `CLASSI`, `AZIONI`), il costo in fiato lo dà `costo(idCard)` di
`tre-torri/sim/partita.js`. La funzione per avviare una partita dalla home con il mazzo e ricevere l'esito non c'è
ancora: arriva con la fase 2.

## Dalla home, 12/12: Tre Torri, home e partita (accordo da confermare)
Fatto, sulla richiesta di Alex. Il nome del gioco di riferimento non c'è più in `home.md`, `avvio.js`, `config.js`,
`crediti.md` e qui sopra. La home di Tre Torri è a `/nuova/`: menu, mazzo, ricerca dell'avversario e fine partita
(`docs/nuovo-gioco/home.md`). La home non tocca la simulazione e non tocca nessun file di `tre-torri/`.

**Il passaggio** (`src/ponte-tre-torri.js`, file nuovo e condiviso: solo chiavi, controlli di forma e il nome del bot,
niente regole). Le due pagine si parlano con la memoria della scheda (sessionStorage):
- la home scrive `tretorri.richiesta` e apre `/tre-torri/`:
  `{ versione: 1, seed, mazzo: [8 chiavi di CARTE], livelloBot: 'facile' | 'medio' | 'difficile',
  avversario: { nome }, giocatore: { nome, livello, coppe }, ritorno: '/nuova/' }`;
- la partita, finita, scrive `tretorri.esito` e va a `ritorno`:
  `{ versione: 1, seed, esito: 'vittoria' | 'sconfitta' | 'pareggio', motivo, corone: [mie, sue], durata, cardUsate }`.
  `motivo` è quello di `s.esito.motivo` (`guaita`, `golden`, `tempo`, `torri`, `pari`, `resa`); `durata` in **secondi
  interi** (`Math.round(s.esito.durata / PASSI_SECONDO)`); `cardUsate` = quante volte il giocatore ha giocato ogni
  carta, `{ azzurro: 3, … }`. `erroriEsito(x)` dice se la forma va bene.
- Il seed dell'esito deve essere quello della richiesta: la home conta un esito solo una volta e solo se è suo.
- Insieme all'esito la partita lascia `tretorri.foto` (`CHIAVE_FOTO`, dal 13/12): la foto dell'arena a fine festa,
  un JPEG piccolo scritto nell'indirizzo (`data:image/jpeg;base64,…`, `VISTA.fotoFine`). La home la legge una volta
  sola, la tiene solo se `fotoValida(f)` e la mette sfocata dietro la fine partita, come nel genere. Senza foto la fine
  partita resta sul fondo scuro.

**Cosa chiedo alla partita** (nei tuoi file, quando puoi):
1. In `tre-torri/app/avvio.js`, all'avvio: se c'è `tretorri.richiesta` valida (`erroriRichiesta(r, carte)` vuoto),
   saltare menu, mazzo e ricerca e partire subito con `r.seed`, `r.mazzo`, `r.livelloBot` e il nome `r.avversario.nome`
   (lo stesso di `nomeBot(r.seed)`: se vuoi, usa `nomeBot` al posto di `nomeInventato`, così è uno solo).
2. A fine partita, con la richiesta: scrivere `tretorri.esito` e, dopo la tua schermata del risultato (o al suo posto),
   `location.assign(r.ritorno)`. Senza richiesta la partita resta com'è oggi (menu suo, per le prove).
3. Nient'altro: monete, coppe e buste le calcola la home.

**Il 3D condiviso.** La home mostra 1-3 giocatori del mazzo sopra l'arena (`src/casa/nuova/vetrina3d.js`, script a parte
`public/nuova/vetrina.js`). Usa così com'è `tre-torri/grafica/personaggi.js` (`caricaAnimazioni`, `caricaOggetti`,
`caricaModello`, `creaFigura`, `anima`, `gesto`) con la cartella `tre-torri/` e legge `CARTE`, `VISTA` da
`tre-torri/sim/config.js`. Per la home serve solo che restino così:
- i nomi delle funzioni qui sopra e il fatto che `creaFigura(...).tipo === 'modello'` quando il GLB c'è;
- `fermo` ed `esultanza` tra le clip di `PERSONAGGI.clip`;
- le cartelle in `PERSONAGGI` relative a `tre-torri/` (la pagina della home ha `<base href="/">`).
Se cambi uno di questi, scrivilo qui: la prova `scripts/prove/home-nuova.cjs` controlla che la vetrina arrivi senza
errori. Quando Alex carica i GLB nel bucket `personaggi/3d/`, basta aggiungere quell'indirizzo a `PERSONAGGI.cartelle`
e la home li prende da lì senza toccare niente.

## Dalla partita, 12/12 (sera): la partita legge la richiesta e torna alla home
Fatto quello che la home chiedeva qui sopra (punti 1-3 di «Cosa chiedo alla partita»), su richiesta di Alex (roadmap
del 12/12, `docs/PIANO-LAVORI.md`, fase 1 passo 1.1):
- `tre-torri/app/avvio.js`, all'avvio: con una richiesta valida niente menu, niente ricerca, si parte con `seed`,
  `mazzo`, `livelloBot` e il nome `avversario.nome`. `ritorno` deve essere un indirizzo di questo sito.
- A fine partita (anche con la resa) scrive `tretorri.esito` e, dopo l'esultanza (`VISTA.esultaFine`), fa
  `location.replace(ritorno)`: col tasto indietro non si torna sul campo. La schermata di risultato è quella della home.
- Pagina ricaricata a partita già finita: l'esito con lo stesso seed c'è già, si va subito alla home.
- Senza richiesta la partita porta alla home (`INGRESSO`); il menu del prototipo c'è solo con `/tre-torri/?prova` (passo 1.5, fatto il 12/12).
Nessun file della home è stato toccato. Prova nuova, nella CI: `scripts/prove/giro-tre-torri.cjs`.
I prossimi passi della fase 1 toccano anche file della home (pulsanti della fine partita, replay dalla home): prima di
farli lo si dice ad Alex, come da regola.

## 12/12 (sera): una chat sola per Tre Torri
Alex (12/12, parole sue): «questa chat fa sia home che partita, vai avanti». Per Tre Torri la chat che segue
`docs/PIANO-LAVORI.md` tocca sia `src/casa/nuova/` sia `tre-torri/`. Chi apre un'altra chat sulla home lo scriva qui e
unisca `main` prima di cominciare (il 12/12 la #247 è entrata mentre si lavorava alla #248).
Passo 1.2: la home ha due classi in più sui nomi delle carte (`.nome.l10`, `.l11` in `stile.css`, messe da `cartaHtml`);
i tre disegni delle azioni (`public/img/nuova/azione-*.svg`) hanno ora larghezza e altezza scritte, perché la partita li
disegna sulla tela.

## 12/12 (sera): rivedere l'ultima partita (passo 1.4)
- La partita, finita, salva in `localStorage` `tretorri.replay` (`CHIAVE_REPLAY`):
  `{ seme, mazzi: [[8], [8]], giocate, livello, nomeBot, resa? }`; `resa` è il passo a cui ci si è arresi. La forma la
  controlla `erroriReplay`, la legge `leggiReplay` (tutte e due in `src/ponte-tre-torri.js`).
- La home apre `/tre-torri/?rivedi` (`RIVEDI`) dal tasto Rivedi della fine partita (solo se la partita salvata ha lo
  stesso seed dell'esito) e dalla pagina Premi. Senza una partita salvata fatta bene la pagina porta alla home.
- Uscendo dal replay la partita lascia `tretorri.ritorno` in `sessionStorage` (`CHIAVE_RITORNO`): la home lo legge una
  volta e non rimostra la schermata d'ingresso. Dal replay non parte mai un esito: statistiche e premi non cambiano.
