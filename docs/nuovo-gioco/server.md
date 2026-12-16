# Server delle partite (Cloudflare)

Dal 12/12 il server del gioco nuovo sta su Cloudflare Workers, piano gratuito, con un Durable Object
(«stanza») per ogni partita. Codice in `server/`, separato dal sito su Vercel.

- Indirizzo: https://partite.fantatitano-gioco.workers.dev (la pagina principale risponde «acceso»).
- Sala: `wss://partite.fantatitano-gioco.workers.dev/cerca`, una sola per tutto il gioco (dal 15/12).
- Stanza: `wss://partite.fantatitano-gioco.workers.dev/stanza/<codice>`, una per sfida. Dal 15/12 fa girare la
  partita in diretta (prima faceva solo da eco).

## La partita in diretta (dal 15/12)

- Le regole della stanza stanno in `server/src/stanza.js`, senza rete: chi entra, il via, le giocate, il tempo, chi
  esce e rientra, la fine. `server/src/index.js` ci attacca i WebSocket e l'orologio (un battito ogni 50 ms).
- Il server fa girare la stessa partita del gioco (`tre-torri/sim`, importata da qui: wrangler la impacchetta). Ogni
  giocata la controlla lui e le dà il passo in cui si esegue, `DIRETTA.ritardo` passi dopo (300 ms); ogni
  `DIRETTA.turno` passi manda ai due telefoni le giocate nuove e fin dove si può andare avanti.
- I telefoni rifanno la partita da soli con `tre-torri/sim/segui.js` e non vanno mai oltre il turno: la vedono
  uguale perché è a numeri interi e col seed. A fine partita il server manda l'impronta dello stato per controllarlo.
- Chi esce (rete persa, app chiusa) ha `DIRETTA.assenza` millesimi per rientrare con la sua chiave, poi ha perso.
  Prima del via la stanza aspetta il secondo telefono (e chi ha creato la sfida, se è andato a mandare il link) per
  `DIRETTA.attesa` millesimi, poi si chiude.
- Messaggi: elencati in cima a `server/src/stanza.js`.
- Prove: `npm run diretta` (stanza e due telefoni finti, orologio finto, rete con ritardi: entra nella CI) e
  `node scripts/prove/diretta-rete.mjs <indirizzo> [secondi della resa]` (due telefoni finti in tempo reale su un
  server vero, `npx wrangler dev` in `server/` oppure quello su Cloudflare).
- Nella pagina (dal 15/12, `tre-torri/app/avvio.js`): con `diretta: { stanza }` nella richiesta della home la partita
  si collega alla stanza invece di usare il bot. Le giocate partono dal telefono (controllate prima in locale) e
  tornano dal server; pausa ed «esci» mandano la resa; se cade la rete si ricollega ogni `DIRETTA.riprova` con la
  chiave. Chi gioca dal lato 1 vede il campo girato (`tre-torri/app/girato.js`: lati scambiati e solo la y
  specchiata, perché i nomi delle corsie vanno con la x). A fine partita confronta l'impronta col server: se è
  diversa è un errore nella console. Il replay della diretta ricorda il lato e chi si è arreso.
  Prova: `node scripts/prove/diretta-pagine.cjs` (due browser, accende da sé `npx wrangler dev`; con `intera` la
  partita va fino in fondo; nella CI).
- Piano gratuito: solo stanze di tipo SQLite (`new_sqlite_classes`), 100.000 richieste al giorno,
  5 GB in tutto. Oltre il limite Cloudflare blocca, non addebita. Nessun metodo di pagamento salvato.

## La ricerca dell'avversario (dal 15/12)

Alex, 15/12: «una sorta di matchmaking: inizialmente un mix fra chi incontra bot (non ci sarà scritto che sono bot) e
altri giocatori reali che cercano partita».
- La sala (`server/src/sala.js`, Durable Object `Sala` in `index.js`) tiene chi cerca. Il telefono manda
  `{ t: 'cerca', v, nome, mazzo, coppe, livello }`; la sala accoppia due persone (per ora in ordine di arrivo), crea
  un codice di stanza a caso (`DIRETTA.cifre` lettere) e manda a tutti e due `{ t: 'trovato', stanza, avversario:
  { nome, livello, coppe } }`. Chi resta solo per `DIRETTA.cerca` millesimi riceve `{ t: 'nessuno' }`.
- La home (`ricerca()` in `src/casa/nuova/avvio.js`): con `trovato` scrive la richiesta con `diretta: { stanza }` e il
  nome vero; con `nessuno`, senza rete o se la sala non risponde entro `HOME_NUOVA.ricerca.massimo` gioca col bot di
  sempre (mai prima di `HOME_NUOVA.ricerca.attesa`). Le prime partite di chi comincia (bot gentile e tutorial) sono
  sempre col bot. Il bot non si dichiara: nome inventato, livello e coppe vicini ai propri
  (`HOME_NUOVA.ricerca.scarto`); il tasto per scegliere il livello del bot non c'è più. Deciso da Alex il 16/12:
  i bot restano nascosti del tutto, senza nessuna riga nelle regole.
- Se l'avversario trovato non entra nella stanza entro `DIRETTA.partenza`, la pagina della partita gioca col bot
  contro lo stesso nome.
- Prove: `npm run diretta` (regole della sala) e `node scripts/prove/ricerca-diretta.cjs` (due home e il server in
  locale), tutte e due nella CI.

## Dove stanno le stanze

Ogni stanza nasce con `locationHint: 'weur'` (Europa occidentale), così sta vicino ai giocatori anche
se la prima richiesta arriva da lontano. Funziona col piano gratuito: prova del 12/12 dagli Stati Uniti
(Chicago), le stanze sono nate a Londra e Marsiglia. Francoforte di preciso non si può scegliere,
Cloudflare sceglie il centro dati in quella zona. `/stanza/<nome>/dove` dice dove gira una stanza.

## Caricare una versione nuova

Il token Cloudflare (nome «fantatitano-gioco-server», scade il 12/12/2027) è salvato come segreto
dell'ambiente cloud di Claude: il proxy lo aggiunge da solo alle richieste a `api.cloudflare.com`.
Wrangler vuole comunque la variabile, quindi le si dà un valore finto:

```
cd server && npm install
CLOUDFLARE_API_TOKEN=proxy-injected NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt npx wrangler deploy
```

L'account non è scritto nel repository (che è pubblico): wrangler lo ricava dal token, che vede un solo account.

## Da fare

- Alex: attivare i due fattori sull'account Cloudflare.
- Sfida col link (fatta il 16/12): la stanza aspetta l'amico `DIRETTA.attesa` (5 minuti); chi apre il link dopo, o
  dopo un Annulla, vede «Sfida scaduta» (entra come `ospite`, che non apre mai una stanza vuota).
- Accoppiare per coppe vicine quando i giocatori saranno tanti (`scegli` in `server/src/sala.js`).
