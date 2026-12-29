# Ricette (lavori ripetibili)

COSA | comando o script | trappole | la prossima volta
--- | --- | --- | ---
Controllo completo prima di una PR | `npm run build && npm run controlla && npm run prova && npm run replay && npm run sim -- --partite 1000`, poi `node scripts/prove/home-nuova.cjs` e `node scripts/prove/giro-tre-torri.cjs` (anche con `CARTELLA=/gioco`) | un solo Chromium alla volta; oltre 10 min va in background | per un cambio del bot: `npm run sim -- --livello facile --contro medio` prima e dopo
Verifica produzione dopo il merge | la partita rivista in produzione con un replay (figurine caricate, nessun errore nella pagina); per un file, sha1 di `git show HEAD:<file>` | dopo lo squash il ramo si riallinea a main (`git checkout -B <ramo> origin/main`) | —

## Tre Torri: provare il giro intero (home → partita → ricompense)
`npm run build && node scripts/prove/giro-tre-torri.cjs /cartella/foto` | browser a 390 × 844 | trappole: la home conta
un esito solo se il seed è quello dell'ultima richiesta; la partita torna con `location.replace`; nella prova la fine
si forza dallo stato (`treTorri.stato()`), le regole le provano `npm run replay` e `npm run sim` | la prossima volta:
per vedere cosa cambia a schermo, confrontare le foto `giro-*.png` prima e dopo.

## Vercel: anteprima che non parte dopo un invio
Controllo: connettore Vercel, `list_deployments` del progetto `fantatitano-gioco` col ramo | se non c'è niente (né in
coda né fallita), `create_deployment` con `gitSource` github, `ref` del ramo e `sha` del commit, senza `target`
(= anteprima) | trappole: lo stato su GitHub resta vuoto, l'anteprima va cercata su Vercel; la produzione da `main` il
12/12 è partita da sola | la prossima volta: aspettare due minuti dopo l'invio, poi chiederla a mano.

## Tre Torri: foto di una mischia (prima e dopo un cambio di grafica)
`node scripts/prove/mischia.mjs /tmp/mischia.json` (sceglie tra cinque seed fissi la mischia più fitta) |
`npm run build && node scripts/prove/foto-mischia.cjs /tmp/mischia.json <cartella>` | con `STATURE=2,2.6,3.2` la stessa
foto a più stature | trappole: la foto è al passo della mischia più uno o due (la pausa scatta al fotogramma dopo); da
dietro e dall'alto un corpo disteso in avanti sembra in piedi (inclinato di 56° come la telecamera è lungo quanto
uno in piedi): che uno vola lo dicono la distanza dalla sua macchia d'ombra, dritta sotto, e braccia e gambe; l'ombra
vera del sole cade vicino al corpo e lo fa sembrare a terra | la prossima volta: guardare sempre il ritaglio ingrandito del centro, non la foto intera.

## Tre Torri: aggiungere un colpo o cambiarlo a una carta
Cambiare chi fa cosa: solo `VISTA.colpi.diCarta` in `tre-torri/sim/config.js` (due o più nomi, si alternano) |
colpo nuovo: le clip stanno già in `public/tre-torri/animazioni/colpi.json`. Lo script che lo scriveva
(`scripts/animazioni-tre-torri.mjs`) e le sue fonti (`public/anim*.js`, `modelli/calciatore.glb`) se ne sono andati col
vecchio gioco il 15/12: per un colpo che non c'è si riprendono dal commit d'archivio (`docs/archivio-partita-3d.md`) |
trappole: un nome che non c'è nel file farebbe tornare al tiro di sempre senza errori: lo ferma `npm run replay`; chi vola
e Tito tengono la loro posa, il gesto quasi non si vede | la prossima volta: guardare il gesto ingrandito su un personaggio
prima che in partita, da tre quarti, quattro fotogrammi attorno al contatto.

## Tre Torri: personaggi 3D senza consumare il traffico di Supabase (12/12)
Il bucket «personaggi» sta sul piano gratis di Supabase (circa 5,5 GB al mese, condivisi con fantatitano.site).
- Sul computer (localhost, prove automatiche) il gioco non scarica mai i personaggi dal bucket (`PERSONAGGI.locali`
  in `tre-torri/sim/config.js`): prende `public/tre-torri/personaggi/<id>.glb`, che è in `.gitignore`, e se manca
  Tito o la figura vuota (solo l'anello). `home-nuova.cjs` e `giro-tre-torri.cjs` falliscono se un modello arriva dal bucket.
- Un modello nuovo o cambiato: `node scripts/personaggi-leggeri.mjs <cartella originali> <cartella leggeri>`
  (Meshopt e WebP a 512, circa 3,7 volte meno: 703 → 191 KB), poi, solo con l'ok di Alex («ok carica»),
  `SUPABASE_CHIAVE=… node scripts/carica-personaggi.mjs <cartella leggeri> _v3` e infine `versione: '_v3'` in
  `PERSONAGGI`. Il nome nuovo permette la cache di un anno; i file vecchi non si cancellano senza l'ok di Alex.
- Fatto il 13/12 coi 10 modelli del bucket (`_v2`, 6,4 → 1,7 MB in tutto). La chiave è la segreta di Supabase
  (Project Settings → API Keys), salvata come segreto di rete dell'ambiente cloud: lì si lancia con
  `NODE_USE_ENV_PROXY=1 SUPABASE_CHIAVE=proxy-injected`, perché il fetch di Node passa dal proxy che la mette
  nell'intestazione «apikey». Gli originali si scaricano dall'indirizzo pubblico del bucket.
- I file dei personaggi non vanno mai nel repo (è pubblico): restano sul computer di chi li prepara e nel bucket.
- Una tavola di figurine nuova (anche un secondo foglio `<id>_extra.jpg`): `node scripts/figurine.mjs <cartella dei
  disegni> <cartella di uscita>` fuori dal repo, controllo a occhio di `<id>-prova.png`, misura `alto` dal
  figurine.json in `FIGURINE.alto`; per provarla sul computer la copia va in `public/tre-torri/personaggi/figurine/<id>.webp`
  (ignorata da git; col nome senza versione, `<id>.webp`). Se il foglio ha le righe in un altro ordine:
  `FIGURINE.ordine`; se i fotogrammi si toccano e restano pezzetti dei vicini: `sorgente.sbavature`. Poi, con l'ok di Alex, POST nel bucket a `figurine/<id><versione>.webp` con `x-upsert: false`
  (come in `carica-personaggi.mjs`, tipo `image/webp`). Fatto così il 15/12 per `bernardi_extra_v1.webp` e il 16/12 per
  `tordella_extra_v1.webp`. Un secondo foglio con un'altra griglia (Tordella 5 × 3) va prima scritto in `FIGURINE.extra`, che
  dice colonne, righe e gesti: lo script taglia con quella griglia, qualunque sia la misura del disegno.

## Home: un'immagine nuova (Higgsfield)
Alex, 16/12: per immagini, icone e sfondi si usa Higgsfield. Prompt in inglese con «stylized 3D mobile game art,
vibrant, glossy, painterly, no text, no logos», mai il nome del genere né giocatori veri; le icone su fondo grigio
chiaro e poi «remove_background». Si scaricano, si guardano, e si salvano in `public/img/illustrazioni/<nome>@1x/@2x/@3x.webp`
(banner 640/1280/1920 di larghezza, icone 160/320/480, qualità 82-86): la home usa la @2x (`IL()` in `avvio.js`).
Prima di una PR: foto della schermata vera e `home-nuova.cjs` (scritte almeno 12px).

## Beta: aggiungere un tester, chiudere la beta
Il modo semplice (dal 17/12): in Premi, col proprietario, «Invita un amico» crea un link che vale una volta
(`supabase/011-tretorri-inviti.sql`). A mano resta possibile come qui sotto.
Tabelle e funzioni in `supabase/006-tretorri-beta.sql` (prova: `supabase/prove/006-beta-prova.sql` su un Postgres
locale). Un tester: dal pannello SQL di Supabase `insert into tretorri_beta (user_id, nota) values ('<id dell'account>',
'<chi è>')` (l'id è quello di `profiles`/`league_members.user_id`), solo con l'ok di Alex. Chiudere la beta a tutti i
tester all'istante, senza pubblicare niente: `update tretorri_interruttore set aperta = false` (il proprietario entra
sempre); riaprirla con `true`. Le misure e le segnalazioni: in Premi, tasto «Misure della beta», solo per il proprietario.

## Una carta senza persone vere (tifosi, strutture)
Disegni su Higgsfield (`nano_banana_3`, 2 crediti l'uno a 4k): foglio 6 × 5 col foglio di Tito come riferimento di griglia
e stile, mai quello di un giocatore; fondo bianco, niente ombre a terra né scritte. `scripts/figurine.mjs` lo pulisce; la
tavola va in `public/tre-torri/figurine/<id>.webp`, il nome in `FIGURINE.locali` e la misura in `FIGURINE.alto`. La carta è
un quadrato trasparente da 512 in `public/img/nuova/carta-<id>.webp` (`figura` in `CARTE`). Bandiere mai azzurre e gialle a
righe: sembrano quella di uno Stato.

## Suoni: rifare o aggiungere un effetto
I file sono in `public/suoni/*.mp3` (mono, 64 kbps, picco a -3 dB, sotto i 30 KB), fatti da `node scripts/suoni.mjs
<cartella dei grezzi>`. Le melodie (vittoria, sconfitta, busta, tocco, schiera) le compone lo script con note e rumore
a seme fisso: si cambiano lì. Gli urti si generano con Higgsfield, modello `mirelo_text_to_audio` (0,25 crediti
l'uno, effetti nuovi e nostri; il catalogo di effetti già pronti ha una licenza per video, non va bene per il gioco).
Il generatore fa bene gli urti e male i suoni musicali e i clic: per quelli si compone. Descrizioni usate il 16/12,
durata 1 s salvo il crollo (2,5 s): colpo «single short punchy melee hit, sword striking a shield, cartoon fantasy
mobile game sound effect, dry, no reverb»; freccia «single short arrow whoosh ending in a soft wooden thunk, fantasy
mobile game sound effect, dry»; torre «single heavy hit on a stone wall, short crunchy thud with a few small pebbles,
mobile game sound effect, dry»; crollo «medium stone tower collapsing, punchy crash, rumble and falling debris, short
and satisfying, mobile game sound effect»; cura «short soft magical healing shimmer, gentle rising chime, fantasy
mobile game sound effect»; il 29/12 fischio (avvisi del tempo) e fischio-fine: il fischietto dell'arbitro, uno breve e
uno di fine partita. Si scaricano col nome dell'effetto nella cartella dei grezzi, si guardano forma d'onda e
spettro (`ffmpeg` con `showwavespic` e `showspectrumpic`) e nello script si sceglie da dove tagliarli (`GENERATI`).
Volumi, pausa minima tra due volte lo stesso effetto e quanti insieme: `SUONI` in `src/config.js`. Un effetto nuovo va
in `SUONI.effetti` e nella pagina che lo fa partire (`A.suona('nome')`, `src/suoni.js`). Prova:
`scripts/prove/suoni.cjs`. Prima della PR, Alex li ascolta sul telefono.

## Classifica generale: funzione del server, chiave della diretta
Le coppe ufficiali le scrive solo il server: tabelle e funzioni in `supabase/007-tretorri-coppe.sql` (prova:
`supabase/prove/007-coppe-prova.sql` su un Postgres locale), regole in `supabase/funzioni/tretorri-partita/regole.js`
(prova: `node scripts/prove/coppe-server.mjs`), la partita rigiocata in `tre-torri/sim/verifica.js` (prova:
`node tre-torri/strumenti/verifica.mjs`). **Ogni cambio delle regole della partita, del bot o delle carte (anche una carta nuova) va ripubblicato anche qui**,
se no il server rigioca con le regole vecchie e conta perse le partite vere.
Pubblicare la funzione: il codice va prima su GitHub (il repository è pubblico); poi `deploy_edge_function` del
connettore Supabase, nome `tretorri-partita`, `verify_jwt: false` (l'accesso lo controlla il database), un solo file
`index.ts` che importa i sorgenti da GitHub bloccati sul commit (jsDelivr rifiuta il repository, è oltre 50 MB):
`import 'https://raw.githubusercontent.com/jefebcn/fantatitano-gioco/<sha completo>/supabase/funzioni/tretorri-partita/index.js';`.
I progressi della home (monete, buste, collezione, mazzi) stanno nella stessa funzione: tabella in
`supabase/008-tretorri-progressi-server.sql` (prova `supabase/prove/008-progressi-prova.sql`, dopo la 007 nello
stesso database), azioni in `azione()` di `regole.js`, che usa le regole di `src/casa/nuova/stato.js`: **un cambio di
quelle regole (buste, cammino, livelli, prezzi) va ripubblicato anche qui**. Prova nel browser con la funzione vera e
un database finto: `node scripts/prove/progressi.cjs`.
I livelli delle carte in partita: `statistiche(carta, livello)` e `nuovaPartita(seme, mazzi, livelli)` in
`tre-torri/sim/partita.js`, i livelli del bot in `livelliBot` (`tre-torri/sim/bot.js`), i numeri in `LIVELLI_CARTE`.
Quello delle torri viaggia insieme, alla voce `torri` (`LIVELLI_TORRI`, nel simulatore `--torri` e `--torriContro`).
Si misurano col simulatore: `npm run sim -- --principiante --contro medio --liv 3 --livBot` (chi è nuovo al livello 3
contro il bot medio coi suoi livelli) o `--liv 2 --livContro 1` (bot contro bot). In diretta i livelli li chiede la
stanza alla funzione (`{ azione: 'livelli', ids }` con la chiave): un cambio va ripubblicato su funzione **e** server
della diretta (`supabase/009-tretorri-livelli-partita.sql` serve alla funzione per leggerli).
`node scripts/funzione.mjs` fa invece un file solo (per provarlo in Node).
La chiave del server della diretta: la vera sta solo nei segreti di Cloudflare (`COPPE_SEGRETO`, `wrangler secret put`
in `server/`), nel database solo la sua impronta sha256 (`tretorri_chiavi`, riga `diretta`). Per cambiarla: una nuova
con `openssl rand -hex 32`, l'impronta con `printf '%s' <chiave> | sha256sum`, `update tretorri_chiavi set impronta =
'<impronta>' where nome = 'diretta'`, poi `wrangler secret put COPPE_SEGRETO` con la chiave. Mai nel repository né in chat.


## Negozio: casse e acquisti
Le casse in `HOME_NUOVA.casse` e `HOME_NUOVA.negozio` (`src/config.js`), le regole in `src/casa/nuova/stato.js`
(`probabilita`, `apriCassa`, `daCassa`), il server in `regole.js` (`negozio`, `consegna`) e `index.js` (`compra`, coi
controlli dello store in `VERIFICATORI`: Apple con 3b, Google con 3c, le chiavi solo nei segreti di Supabase). Tabella
in `supabase/010-tretorri-negozio.sql` (prova `supabase/prove/010-negozio-prova.sql` dopo 007, 008 e 009). Il ponte
con lo store che l'app deve mettere nella pagina è descritto in `avvio.js` sopra `ponte()`. Prove: `coppe-server.mjs` e
`scripts/prove/negozio.cjs`. Un giocatore entra nelle casse da solo quando la sua ultima adesione ha il consenso
commerciale, con il testo p3 o successivo: niente da cambiare nel codice.
Incassi (Alex, 19/12): ogni acquisto salva se è una prova degli store, il prezzo pagato in centesimi (Apple lo dice,
per Google si prende `HOME_NUOVA.negozio.incassi.listino` del paese), valuta, paese e la parte per i giocatori e
l'Associazione Sammarinese Calciatori (`incassi.quota`, 10% del prezzo pagato). Per cambiare la percentuale basta
quel numero: vale dagli acquisti seguenti, quelli fatti restano col loro. Il riassunto per l'admin dell'app è
`tretorri_admin()` in `supabase/014-tretorri-admin.sql` (prova `supabase/prove/014-admin-prova.sql` dopo la catena
della 010), letto dalla linguetta «Titan Deck» dell'admin nel repository dell'app.
Gli store (stato al 18/12): **Google Play**: app `app.fantatitano.site` (in produzione). Il controllo degli acquisti
dal server userà l'account di servizio `titan-deck-acquisti@fantatitano-play.iam.gserviceaccount.com` (progetto Google
Cloud «fantatitano-play», Google Play Android Developer API accesa, nessun ruolo nel progetto), invitato nella Play
Console solo per Fantatitano con «Visualizzazione di informazioni sull'app (sola lettura)» (obbligatoria per Google, con
le informazioni sulla qualità che aggiunge da sola), «Visualizzazione di dati finanziari» e «Gestione di ordini e
abbonamenti». La sua chiave JSON la crea Alex e sta solo nei segreti di Supabase, mai nel repository. I tester di
licenza sono nella lista «Titan Deck - tester acquisti», con RESPOND_NORMALLY: l'impostazione vale per tutte le app
dell'account (anche SANDER). Profilo pagamenti «Alex Conti, Italia» collegato. La build 2 (1.0.0.1) era senza Google
Play Billing (il pagamento dava «NotSupportedError»); la build 3 (1.0.0.2, PWABuilder, test interno dal 18/12) ce l'ha:
in PWABuilder l'opzione «Google Play billing» è spenta di base e va accesa a ogni build. Prezzi dal 18/12: 2,39 / 5,99 /
11,99 € in Italia (1,99 / 4,99 / 9,99 € a San Marino).
Acquisti nell'app (PR 3c): il ponte è `src/casa/nuova/negozio-google.js` (Digital Goods API e Payment Request con
`https://play.google.com/billing`, solo dentro l'app Android), il controllo sul server `supabase/funzioni/
tretorri-partita/google.js` (purchases.products.get; dopo la consegna il server consuma l'acquisto con
purchases.products.consume, così la stessa cassa si ricompra: nella build 3 le chiamate della Digital Goods API dal
telefono, prezzi e consumo, rispondono «clientAppError», il pagamento invece va). Il telefono tiene la ricevuta finché
l'acquisto non è consumato e la rimanda a ogni ingresso; i prezzi mostrati sono quelli di Google, se no quelli di
`HOME_NUOVA.casse`. Il segreto in
Supabase (Edge Functions → Secrets) si chiama **`GOOGLE_PLAY_CHIAVE`** e contiene tutto il JSON della chiave,
incollato così com'è. Senza il segreto nessuna cassa si consegna (il pagamento resta nei sospesi e arriva quando il
segreto c'è). Prova: `scripts/prove/google-play.mjs`. **App Store** (versione 1.3 dell'app iOS, 18/12): stessi ID di Google Play
(`tretorri.cassa.piccola` / `media` / `grande`, consumabili, 2,39 / 5,99 / 11,99 €). Il telefono compra con StoreKit 2
dal plugin `AcquistiApple` del guscio (repository dell'app, `ios/App/App/AcquistiApple.swift`); il ponte del gioco è
`src/casa/nuova/negozio-apple.js`. Su iPhone c'è solo l'App Store. Il server controlla ogni transazione con l'App Store
Server API (`supabase/funzioni/tretorri-partita/apple.js`, Get Transaction Info: prima produzione, poi sandbox), poi il
telefono chiude la transazione con `finish()`. I segreti in Supabase (Edge Functions → Secrets), messi da Alex:
**`APPLE_IAP_ISSUER_ID`** (l'Issuer ID in App Store Connect → Utenti e accessi → Integrazioni → Acquisti in-app),
**`APPLE_IAP_KEY_ID`** (il Key ID della chiave) e **`APPLE_IAP_CHIAVE`** (tutto il testo del file .p8, con le righe
BEGIN ed END). Senza i segreti nessuna cassa Apple si consegna (la transazione resta aperta e arriva quando ci sono).
Prova: `scripts/prove/apple.mjs`. La revisione di Apple compra in sandbox: all'account demo per il revisore serve
l'accesso alla beta del gioco.

Rimborsi (Alex, 28/12): quando qualcuno apre la home, al massimo ogni 3 ore (`HOME_NUOVA.negozio.rimborsi`), la funzione
del server chiede a Google l'elenco degli acquisti annullati e ad Apple, uno per volta, gli acquisti già consegnati
(`giroRimborsi` in `index.js`, `rimborsatiGoogle`, `rimborsatiApple`). Di quelli rimborsati toglie monete, diamanti e
carte (`togliCassa` in `stato.js`: se le copie sono già servite la carta scende di livello), segna l'acquisto
«rimborsato», che esce da incassi e quota, e la home lo dice una volta. SQL in `supabase/016-tretorri-rimborsi.sql`, da
lanciare dopo aver rilanciato la 010 (prova `supabase/prove/016-rimborsi-prova.sql`). Com'è finito l'ultimo giro:
`select * from tretorri_controlli`; per farne partire uno subito si cancella quella riga e si apre la home.

## Amici e notifica della sfida
Gli amici e le sfide dal gioco stanno nel database (`supabase/012-tretorri-amici.sql`, prova
`supabase/prove/012-amici-prova.sql` dopo la 006 nello stesso Postgres locale). La notifica all'amico la manda la
funzione `tretorri-avvisa` (`supabase/funzioni/tretorri-avvisa/index.js`, prova `node scripts/prove/avvisa.mjs`): si
pubblica come `tretorri-partita` (`deploy_edge_function`, nome `tretorri-avvisa`, `verify_jwt: false`, un `index.ts` che
importa `https://raw.githubusercontent.com/jefebcn/fantatitano-gioco/<sha completo>/supabase/funzioni/tretorri-avvisa/index.js`).
Usa gli stessi segreti delle notifiche dell'app (VAPID e APNS, già nel progetto): mai nel repository. La notifica
apre il link della sfida; sull'iPhone il tocco lo segue l'app (`src/notifiche.js` dell'app, che va alla pagina del
link). Nella home la finestra «Sfida un amico» (`apriAmico` in `src/casa/nuova/avvio.js`), le sfide in arrivo con
`guardaSfide`; prova nel browser `node scripts/prove/amici.cjs`. Valori in `HOME_NUOVA.amici`.

