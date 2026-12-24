# Fantatitano Tre Torri

Gioco di carte e strategia in tempo reale nel browser (telefono in verticale), con i giocatori di Fantatitano come
carte. Due squadre, tre torri a testa, un campo diviso da un fossato con due ponti: si schierano le carte col fiato e
si abbattono le torri dell'avversario. Regole, carte e valori: `docs/tre-torri/progetto-fase1.md` (fonte di verità).
Piano fino al rilascio: `docs/PIANO-LAVORI.md`. Stato dei lavori: `docs/STATO.md`.

Vive in un repository e in un deploy suoi (Vercel), pensato per comparire sotto `fantatitano.site/gioco` con lo stesso
account Fantatitano. **Non è pubblico** finché Alex non lo dice: noindex in `vercel.json` e `robots.txt`, e nessun
pulsante dell'app di Fantatitano porta qui.

## Avvio

```bash
npm install
npm run build    # home in public/nuova/, partita in public/tre-torri/app.js, indirizzo principale e sw.js
npx serve public # oppure un qualsiasi server statico sulla cartella public/
```

L'indirizzo principale porta alla home (`/nuova/`); la partita è `/tre-torri/` e si apre dalla home.

## Struttura

| Percorso | Contenuto |
|---|---|
| `src/casa/nuova/` | La home: GIOCA col plastico 3D dell'arena e le figurine, mazzi, carte, buste, arene, account Fantatitano |
| `src/casa/premio.js`, `premio.css`, `testi.js`, `illustrazioni.js` | L'apertura delle buste e le illustrazioni della home (`illustrazioni.js` lo scrive `scripts/importa_immagini.py` da `assets/arrivo/`) |
| `src/config.js` | I valori della home (`HOME_NUOVA`) e dell'apertura dei premi (`PREMIO`) |
| `src/ponte-tre-torri.js` | Il passaggio tra home e partita: la richiesta (mazzo, livello, seed) e l'esito (`docs/ponte-partita.md`) |
| `tre-torri/sim/` | La partita vera, senza grafica: passi fissi, numeri interi, seed. Tutti i valori di gioco in `config.js`; il bot in `bot.js` |
| `tre-torri/grafica/` | La vista three.js: arena, torri, figurine dei giocatori, effetti. Non cambia mai la partita |
| `tre-torri/app/` | Schermata della partita, barra delle carte, replay |
| `tre-torri/strumenti/` | `npm run sim` (bot contro bot, bilanciamento; `--principiante` per chi è nuovo) e `npm run replay` (stessa partita rigiocata uguale) |
| `intro/` | Il video intro in three.js (43 secondi): scene, personaggi, montaggio. Dal vivo su `/intro/`, in file con `npm run intro`; musica in `scripts/intro/musica.py` |
| `server/` | Il server delle partite online (Cloudflare), per ora una stanza che fa da eco (`docs/nuovo-gioco/server.md`) |
| `scripts/` | `pubblica.mjs` (build), `figurine.mjs` (fogli dei personaggi), `personaggi-leggeri.mjs` e `carica-personaggi.mjs` (modelli 3D nel bucket), `controlla-commenti.mjs`, `prova-home-nuova.mjs`; prove nel browser in `scripts/prove/` |
| `public/` | Il sito: `nuova/` e `tre-torri/` (le parti generate le fa la build), `img/`, `font/` |
| `supabase/` | Le tabelle sul database dell'app: `003-tretorri-progressi.sql` è quella di Tre Torri |

I giocatori veri (figurine e modelli 3D) non stanno mai nel repository, che è pubblico: si leggono dal bucket
`personaggi` di Supabase. Dettagli su modelli, figurine e prove: `docs/tre-torri/README.md`.

## Prove

`npm run controlla`, `npm run prova`, `npm run replay`, `npm run sim -- --partite 1000`, `node scripts/prove/barre.mjs`,
e nel browser `node scripts/prove/home-nuova.cjs` e `node scripts/prove/giro-tre-torri.cjs`. Girano tutte nella CI
«prove» a ogni PR (`.github/workflows/prove.yml`). Ricette ripetibili: `docs/RICETTE.md`.

## Il vecchio calcio 3D

Fino al 12/12/2026 qui c'era una partita di calcio 3D; il suo codice è stato tolto il 15/12. Dove ritrovarlo:
`docs/archivio-partita-3d.md`. Fonti e licenze: `docs/crediti.md`.
