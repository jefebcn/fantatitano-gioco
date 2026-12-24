# Crediti

Cosa abbiamo ripreso da lavori di altri, con che licenza, e cosa abbiamo solo studiato. Regola del progetto: le
meccaniche di altri giochi si possono riprendere, grafica, file, marchi e codice no, se la licenza non lo permette.
Le fonti dei modelli e delle animazioni sono in `docs/tre-torri/README.md`. Le voci sul vecchio calcio 3D restano qui
per memoria: quel codice è stato tolto il 15/12 (`docs/archivio-partita-3d.md`).

## Ripreso, con licenza che lo permette

### react-native-football-formation (MIT)
- Di chi: Arbab Rafiq, https://github.com/arbab-io/react-native-football-formation
- Cosa: l'elenco dei moduli e la loro disposizione di partenza, dalla tabella `FORMATION_COORDINATES_BY_PLACE`
  (`src/utils/formationCoordinates.ts`). Da lì vengono i sette moduli aggiunti il 23/11 in `FORMS` (`src/config.js`):
  4-5-1, 4-4-1-1, 3-4-1-2, 5-4-1, 4-3-2-1, 4-2-2-2, 3-4-2-1.
- Come: le posizioni non sono copiate. La tabella è in percentuali di un campo in verticale; le abbiamo riscritte in metri
  sulle linee dei nostri moduli (difesa, mediana, trequarti e punte agli stessi metri degli altri) e ricontrollate una per
  una. Nessun file, immagine o componente della libreria è nel gioco.
- Licenza MIT: «Copyright (c) 2025. Permission is hereby granted, free of charge, to any person obtaining a copy of this
  software and associated documentation files (the "Software"), to deal in the Software without restriction […]. The
  above copyright notice and this permission notice shall be included in all copies or substantial portions of the
  Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND […]». Testo intero nel repository citato.

### GameplayFootball (Unlicense): tre regole dell'IA della partita
- Di chi: Bastiaan Konings Schuiling, https://github.com/BazkieBumpercar/GameplayFootball (lo stesso motore di Google
  Research Football). Licenza Unlicense: pubblico dominio, si può copiare e adattare senza condizioni.
- Cosa, dal 23/11, riscritto nel nostro JavaScript (nessun file copiato):
  - **inserimento a condizione** (`teamAIcontroller.cpp`, righe 189-222): parte il compagno più vicino al punto 26 m
    davanti al portatore, se lì c'è spazio; formula del voto e numeri di partenza sono i suoi (`INSERIMENTO` in
    `src/config.js`, `runs` in `src/game.js`). Nostro: l'arrivo a 9 m dal fondo e il rispetto del fuorigioco;
  - **mira del tiro a tre bersagli** (`elizacontroller.cpp`, righe 796-960): palo, centro, palo, e vince quello dove gli
    avversari arrivano più tardi sulla traiettoria (`valoreTiro`, `TIRO_IA.bersagli`). Quando tirare resta deciso dalle
    nostre regole: la sua soglia, da noi, lasciava quasi solo colpi di testa;
  - **passaggio e smarcamento con lo stesso voto** (`elizacontroller.cpp`, righe 796-926 e 1008-1060): l'idea che chi è
    senza palla si muova per alzare il voto che gli dà chi passa (`votoPassaggio`, `puntoVoto`, `SMARCA`). Il voto è il
    nostro, di suo c'è l'idea e la distanza di 10,5 m tra compagni.
- Lo studio completo, con cosa è stato provato e scartato, era in `docs/studio-ia.md` (nel commit d'archivio).

### Video intro (`intro/`, `public/intro/`)
- Il calciatore, i capelli e la pelle sono quelli del vecchio calcio 3D (MakeHuman, CC0); la trama del prato è
  «Grass 005» di ambientCG (CC0). I movimenti (`clip.json`) sono i nostri già adattati allo scheletro: non sono i file di partenza.
- Lettere: contorni del carattere Anton (SIL Open Font License), lo stesso del gioco.
- Pietra, cielo, nuvole, stadio, folla, carte e bandiere sono disegnati dal codice. Musica e rumori calcolati da
  `scripts/intro/musica.py`, nessun campione di altri. Giocatori inventati, nessuna persona vera.

## Musica

### «Desde la Calle», la prima musica della home
- Cosa: `public/audio/musica-home-desde-la-calle.ogg` e `.mp3` (gli originali in `assets/arrivo/audio/`), 2 minuti e
  29. È il brano che parte quando si apre la home (Alex, 27 novembre 2026); finito, parte «Rise Up», poi di nuovo
  questo, e così via (`AUDIO.musica` di `src/config.js`).
- Da dove: generata con **Suno** (https://suno.com) dall'account di Alex, piano Pro come «Rise Up» (uso commerciale
  consentito); nel file arrivato c'è la nota «made with suno». Mandata da Alex il 27 novembre 2026.
- Preparazione nostra: dissolvenza in entrata di 0,4 secondi e in uscita di 3, volume alzato di 1,3 dB per pareggiare
  quello di «Rise Up», salvata in OGG e in MP3 a 128 kbps.

### «Rise Up (Fantatitano)», la seconda musica della home
- Cosa: `public/audio/musica-home-rise-up.ogg` e `.mp3` (gli originali in `assets/arrivo/audio/`): pop-rock da stadio
  cantato in inglese, 3 minuti e 31. Gira in tutte le schermate della home, dopo «Desde la Calle» (`src/audio.js`,
  elenco dei brani in `AUDIO.musica` di `src/config.js`).
- Da dove: generata con **Suno** (https://suno.com) dall'account di Alex, **piano Pro**: i brani generati con questo
  piano si possono usare a scopo commerciale (termini di Suno al momento della generazione). Scelta da Alex il 23
  novembre 2026.
- Testo: **originale, scritto per Fantatitano**. Nessun testo, melodia o registrazione di altri.
- Preparazione nostra: dissolvenza in entrata di 0,4 secondi e in uscita di 3, volume portato a −16 LUFS, salvata in OGG
  e in MP3 a 128 kbps.

### «Alé Fantatitano», il coro della partita
- Cosa: `public/audio/coro-partita-ale-fantatitano.ogg` e `.mp3` (gli originali in `assets/arrivo/audio/`): coro da
  stadio cantato in italiano dal pubblico, 1 minuto e 54. Suona mentre si gioca, sotto i suoni della partita
  (`AUDIO.partita` di `src/config.js`, `A.coro` in `src/audio.js`); si ferma in pausa e a fine partita.
- Da dove: generata con **Suno** (https://suno.com) dall'account di Alex, piano Pro come «Rise Up» (uso commerciale
  consentito dai termini di Suno al momento della generazione). Consegnata da Alex il 26 novembre 2026.
- Testo: **originale, scritto per Fantatitano** («Alé, alé, Fantatitano! Tutti in piedi, in alto le mani…»). Nessun
  nome di squadre vere, nessun coro o melodia di altri.
- Preparazione nostra: dissolvenza in entrata di 0,4 secondi e in uscita di 3, volume portato a −16 LUFS, salvata in OGG
  (q4) e in MP3 a 128 kbps a 44,1 kHz.

Tutti gli altri suoni del gioco (calci, pali, rete, fischietto, pubblico) non vengono da file: li genera `src/audio.js`
al momento.

## Immagini

### La schermata d'ingresso «FTG 27»
- Cosa: `public/img/ingresso/` (fondo e centro, a 1x e 2x), usata da `src/casa/ingresso.js`; le sorgenti e come
  rifarla sono in `assets/arrivo/ingresso/LEGGIMI.md`.
- I due calciatori: foto dei due ragazzi mandate da Alex l'8 dicembre 2026, vestiti da calciatori con il generatore di
  immagini di **Canva** (account di Alex); il ragazzo in bianco rigenerato in piedi a braccia incrociate. Ritagliati da
  noi in locale (rembg, modelli BiRefNet), senza mandare le foto ad altri servizi. Il generatore aveva disegnato segni
  simili a marchi veri (un baffo e tre strisce su scarpini, spalle e pantaloncini): cancellati da noi.
- Il pallone: da una foto mandata da Alex; tolti i tre loghi che aveva e fatte diventare oro le strisce verdi.
- Il resto è grafica nostra: lo stadio di notte (`sfondo-sfida`), le Tre Torri, il logo di Fantatitano, i caratteri
  Montserrat e Anton (licenza SIL Open Font) già nel gioco, le scritte, gli schizzi d'oro e le crocette.
- Lo schema (scritta in alto, sigla bianca, anno oro, due giocatori ai lati, pallone in basso) richiama le copertine
  dei giochi di calcio; nessun file, carattere o marchio di First Touch Games.

### La home del gioco nuovo e la prova d'ingresso verticale (12/12)
- Icone di prova in `public/img/nuova/` (sezioni, fiato, freccia, torri, azioni): disegnate da noi in SVG.
- Tito (`public/img/braccia.webp`, già nel gioco) è il capitano: nell'ingresso e sulla Guaita del Mazzo.
- La coppa d'oro di `assets/arrivo/ingresso-verticale/coppa.png`: generata con **Figma** (generatore di immagini, account
  di Alex, file «Fantatitano - prova ingresso») su fondo verde, scontornata da noi; senza scritte né marchi.
- I dieci personaggini dell'ingresso (Forcellini, Bonetti, Ciacci, Ruiz, Azzurro, Nanni, Colella, Perazzini, Osmani,
  Pierri) sono quelli dell'app Fantatitano: ognuno di loro ha dato il consenso a comparire «nel gioco e nei social»
  (`PERSONAGGI_ATTIVI` nel repository dell'app). Non stanno in questo repository: la tavola li prende dal bucket
  pubblico «personaggi» dell'app, così se uno ritira il consenso basta togliere il file lì (e il suo nome qui).
- L'impostazione (due metà divise da un lampo, capitano al centro, coppa in basso) viene dalle schermate di esempio
  mandate da Alex; nessun file, personaggio o marchio di altri giochi.

### Prandelli, la carta epica «il Pistolero» (17/12)
- Disegni mandati da Alex (due fogli: 6 × 5 e 5 × 3), ripuliti con `scripts/figurine.mjs` e messi solo nel bucket
  «personaggi» (`figurine/prandelli_v1.webp`, `figurine/prandelli_extra_v1.webp`), mai nel repository. Ritratto della
  carta: `giocatori/trefiori_24.webp`, lo stesso dell'app. Adesione verificata (FT-5ZY4) per il gioco; **senza** il
  consenso commerciale, quindi la carta non entra nelle casse a pagamento finché non lo dà. Alex mostra a Prandelli
  l'aspetto da pistolero prima della pubblicazione.

## Solo studiato: idee, nessun codice e nessun file

- **openfootmanager** (GPL v3), https://github.com/openfootmanager/openfootmanager — come un gestionale modella
  divisioni, promozioni e finanze. Ne viene l'idea del premio di fine campionato a scala per posizione
  (`ECONOMIA.premi.piazzamento`, numeri nostri). Essendo GPL, non ne abbiamo copiato né adattato codice.
- **card-pack-animations** (MIT), Brian Kim, https://github.com/briamkin/card-pack-animations — il ritmo di
  un'apertura breve (strappo, meno di un secondo) e di una lunga (oscillazioni sempre più strette e ampie, circa tre
  secondi). Il pacchetto non è usato: richiede altre librerie ed è pesante per un telefono.
- **EliFUT/android** (Apache 2.0) — guardato e scartato: niente ripreso. Dati e grafiche delle carte vengono da un
  gioco commerciale e la licenza del codice non li copre.

### Cifre della vita delle torri (13/12)
- Carattere Lilita One di Juan Montoreano, licenza SIL Open Font 1.1 (`public/font/lilitaone-400-latin.woff2`, dal
  pacchetto npm `@fontsource/lilita-one`).
