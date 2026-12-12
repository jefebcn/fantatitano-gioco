# Fantatitano — La Partita (gioco 3D nel browser)

## Ripartenza
- Tre Torri (il gioco di oggi): piano fino al rilascio in `docs/PIANO-LAVORI.md`. Alex, 12/12: una chat sola fa home (`src/casa/nuova/`) e partita (`tre-torri/`).
- Leggi `docs/STATO.md` e `git log --oneline -15`; i lavori ripetibili sono in `docs/RICETTE.md`. Il README spiega architettura e scelte.
- Rispondi ad Alex in italiano, semplice. Merge lo fa Claude: PR → CI «prove» verde + anteprima Vercel READY → squash merge → verifica produzione.

## Regole
- Meccaniche come Dream League sì; grafica, file, marchi e codice di First Touch Games mai. Fonti libere: GameplayFootball (Unlicense), Mixamo (non ridistribuire gli FBX), Poly Haven.
- Modalità partita: il gameplay deve somigliare il più possibile a Dream League (comandi, telecamera, ritmo, peso di passaggi e tiri, IA, portiere, flusso). Se non si sa come si comporta DLS si chiede ad Alex, non si inventa. Di Fantatitano restano grafica, interfaccia, animazioni, nomi.
- Due sessioni: la partita lavora in `src/game.js`, `src/pagina.html`, `src/regia.js`, `src/fisica/`, `src/grafica/`; la home in `src/casa/`, `src/dati/`, `src/carriera.js`. Ognuna tocca i file dell'altra solo dopo averlo detto ad Alex. Cosa si scambiano: i due `import` tra `src/game.js` e `src/casa/casa.js`, e `docs/ponte-partita.md`.
- I valori di gioco stanno solo in `src/config.js` (niente numeri nuovi sparsi nel codice); piccoli passi, ognuno spiegato ad Alex con come provarlo.
- Ogni modifica a gioco o IA si misura con `npm run partite` sugli stessi semi, prima e dopo; un'anomalia blocca la PR.
- Commenti in italiano sopra il codice, non in coda alla riga: `npm run controlla` li verifica (frasi con «(...);» vengono scambiate per codice).
- Il gioco non è pubblico finché Alex non lo dice (noindex in `vercel.json` e `robots.txt`).

## Trappole già incontrate
- Stato letto prima di una callback ritardata (calci caricati): rileggerlo dopo, se no il passatore conduce il pallone appena calciato.
- Vettori temporanei riusati come bersaglio (IK in `src/grafica/piedi.js`): un vettore per ruolo.
- Spostare giocatori di colpo alle riprese si vede: aspettare che arrivino, sistemare solo chi è a pochi centimetri.
- Il pallone in conduzione sta fino a 1,5 m davanti: un gesto che lo colpisce (calcio, stop) deve aspettarlo o portarlo dove dice la clip (`GESTI[nome].palla`), e il blocco dei piedi non deve tenere fermo il piede che calcia.
- Su iPhone, girando il telefono, al «resize» `innerWidth` è ancora quello vecchio e non arriva un secondo evento (campo schiacciato, tabellone stretto): le misure si prendono dalla tela e il ciclo le ricontrolla a ogni fotogramma (`misure`, `misureCambiate` in `src/game.js`). Vale anche per la home: le schermate non ascoltano «resize», si iscrivono a `quandoCambiaMisura` (`src/casa/schermo.js`); prova `scripts/prove/gira.cjs`.
- Il totale dei tiri nasconde i colpi di testa (pochi gol, molti fuori): una soglia di tiro troppo severa lascia solo quelli. Misurare piede e testa separati con `scripts/prove/tiri.cjs`.
- Una clip che parte in mezzo alla corsa col piede sbagliato dà scatti; il suo ultimo fotogramma fermo sotto un corpo che corre fa strisciare i piedi: entrare col piede giusto, uscire svelti.
- La posa entra nel gioco (mani del portiere, piede che ferma il pallone): tutto ciò che la decide deve dipendere solo dalla partita. Da dove partono le andature lo sceglieva un numero casuale consumato dopo le cose già pronte della partita prima, e la stessa partita rigiocata finiva diversa (prova `RIPETI=1`): ogni figura ha il suo generatore (`fase` in `makeSkinned`).
