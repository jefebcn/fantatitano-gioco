# Server delle partite (Cloudflare)

Dal 12/12 il server del gioco nuovo sta su Cloudflare Workers, piano gratuito, con un Durable Object
(«stanza») per ogni partita. Codice in `server/`, separato dal sito su Vercel.

- Indirizzo: https://partite.fantatitano-gioco.workers.dev (la pagina principale risponde «acceso»).
- Stanza: `wss://partite.fantatitano-gioco.workers.dev/stanza/<nome>`; per ora fa solo da eco e conta i
  messaggi nel suo SQLite. Prova del 12/12 dal server di Claude: risposta in circa 38 ms.
- Piano gratuito: solo stanze di tipo SQLite (`new_sqlite_classes`), 100.000 richieste al giorno,
  5 GB in tutto. Oltre il limite Cloudflare blocca, non addebita. Nessun metodo di pagamento salvato.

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
- Modulo delle regole condiviso tra server, gioco e computer avversario (oggi `tre-torri/sim/`, che non usa niente del browser).
