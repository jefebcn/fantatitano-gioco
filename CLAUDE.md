# Fantatitano Titan Deck (gioco di carte e strategia nel browser)

Il nome del gioco è **Titan Deck** (Alex, 17/12): così nei testi e nei titoli. Nel codice cartelle e nomi interni restano `tre-torri`.

## Ripartenza
- Piano fino al rilascio in `docs/PIANO-LAVORI.md`. Alex, 12/12: una chat sola fa home (`src/casa/nuova/`) e partita (`tre-torri/`).
- Leggi `docs/STATO.md` e `git log --oneline -15`; i lavori ripetibili sono in `docs/RICETTE.md`. Il README spiega le cartelle, `docs/tre-torri/README.md` la partita.
- Rispondi ad Alex in italiano, semplice. Merge lo fa Claude: PR → CI «prove» verde + anteprima Vercel READY → squash merge → verifica produzione.

## Regole
- Meccaniche del genere sì; grafica, file, marchi e codice di altri giochi mai. Il gioco a cui ci si ispira non si nomina nel codice, nei commit, nei documenti del repo e nei prompt esterni: si scrive «il genere».
- I giocatori veri (figurine, modelli 3D) solo col loro consenso, solo dal bucket Supabase `personaggi`, mai nel repository (è pubblico), mai minorenni. Nel bucket niente si cancella o si sposta senza l'ok di Alex.
- I valori di gioco stanno solo in `tre-torri/sim/config.js` (partita) e `src/config.js` (home): niente numeri nuovi sparsi nel codice. Piccoli passi, ognuno spiegato ad Alex con come provarlo.
- Ogni modifica alla partita o al bot si misura con `npm run sim` sugli stessi semi, prima e dopo (per i livelli del bot anche `--livello` e `--contro`); `npm run replay` deve restare uguale. Un'anomalia blocca la PR. Le modifiche solo grafiche non toccano la simulazione.
- Commenti in italiano sopra il codice, non in coda alla riga: `npm run controlla` li verifica (frasi con «(...);» vengono scambiate per codice).
- Il gioco non è pubblico finché Alex non lo dice (noindex in `vercel.json` e `robots.txt`). Nell'app l'unico pulsante che porta qui è «THE GAME», solo per il proprietario (Alex, 16/12), e sotto `fantatitano.site/gioco/` il gioco si apre solo a lui (`HOME_NUOVA.riservato`).

## Trappole già incontrate
- La partita (`tre-torri/sim/`) è a numeri interi e con seed: la stessa partita rigiocata deve finire uguale. Niente `Math.random`, tempo del browser o grafica dentro la simulazione; la grafica legge lo stato e non lo cambia.
- Su iPhone, girando il telefono, al «resize» le misure sono ancora quelle vecchie e non arriva un secondo evento: le misure si prendono dalla tela o dal riquadro a ogni fotogramma (`misure` in `src/casa/nuova/vetrina3d.js`).
- I fogli delle figurine (`scripts/figurine.mjs`): il bianco chiuso dentro al disegno può essere fondo (archi, deltaplano) o maglia (Tordella): le eccezioni stanno in `FIGURINE.sorgente`. Nel bucket un file non si sovrascrive: una tavola rifatta prende una versione nuova (`FIGURINE.versioni`).
- I personaggi non attraversano mai le strutture (Alex, 27/12): una struttura nuova prende un corpo largo quanto il suo disegno (`CORPO`), e `npm run sim` lo controlla.
- Un cambio delle regole fa divergere i replay salvati prima: per le prove in produzione rifare il replay (`node scripts/prove/mischia.mjs`).
