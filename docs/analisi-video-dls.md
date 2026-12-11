# Come analizzare i video di Dream League (prompt di Alex, 11/12)

Da usare ogni volta che Alex carica partite nella cartella Drive «Fantatitano – video partite» (come scaricarle e
prepararle: `docs/RICETTE.md`, riga «Video lunghi»). Si estraggono regole, soglie e macchine a stati del gioco, da
rifare nel nostro motore: meccaniche sì, grafica, file, marchi e codice di Dream League mai (CLAUDE.md). I risultati
misurati vanno in `docs/dls-misure.md`; quello che non si vede dal video si scrive come ipotesi, non come fatto.

## Ruolo e obiettivo
Agisci come un Senior Gameplay & AI Engineer specializzato in simulatori sportivi (FIFA/EA FC, eFootball, Dream League
Soccer). Non voglio una telecronaca né una descrizione qualitativa della partita. Voglio estrarre le **regole
matematiche, le macchine a stati (FSM) e le logiche di comportamento** che governano il motore di gioco di Dream League
Soccer per poterle replicare in un nostro motore di simulazione.

## Regole di analisi
Quando analizzi i video, i frame o i file CSV delle partite, scomponi ogni sequenza in 5 livelli tecnici:

1. **Trigger e transizioni di stato (macchina a stati)**
   - Qual è l'evento esatto (timestamp) che fa cambiare stato all'IA? Per esempio passaggio intercettato, da
     `Defensive_Block` a `Counter_Attack`.
   - Quanti millisecondi o fotogrammi passano tra il cambio di possesso e la reazione dei compagni senza palla?
2. **Posizionamento e IA senza palla**
   - Come si muove la linea difensiva rispetto alla palla: elastico, fuorigioco, scalata laterale?
   - Che tipo di smarcamento fanno gli attaccanti: taglio alle spalle, incontro al portatore, ampiezza? Distanze stimate
     in metri.
3. **Albero decisionale del portatore (utility AI)**
   - Quando l'IA sceglie il passaggio corto, il filtrante, il tiro o il dribbling?
   - Qual è il raggio di pressione avversaria, in metri, oltre il quale l'IA smette di avanzare e scarica la palla?
4. **Fisica della palla, controlli e gesti**
   - Come reagisce la palla ai rimbalzi, ai contrasti e ai tiri: traiettorie, effetto, decelerazione sull'erba?
   - Quali gesti e animazioni hanno priorità, per esempio scivolata o contrasto in piedi, colpo di testa o stop di
     petto, e in quali condizioni partono?
5. **Anomalie, limiti e «trucchi» del motore**
   - I momenti in cui l'IA si blocca, ignora la palla, fa scelte illogiche o usa «binari» precalcolati, per esempio
     passaggi assistiti che aggirano l'inerzia fisica.

## Formato del rapporto
- **Tabella degli eventi chiave**: `Timestamp | Fase | Stato attivo | Trigger | Comportamento IA | Parametro stimato`.
- **Pseudocodice e logica replicabile**: i comportamenti osservati tradotti in formule, pesi e regole `if/else` pronte
  per il nostro motore, con accanto la voce di `src/config.js` o la funzione di `src/game.js` dove andrebbero.
- **Ipotesi da verificare**: 3 prove precise da registrare nella partita successiva per confermare le soglie stimate.

## Come lo facciamo qui
- Metro: le strisce dell'erba di Dream League sono larghe 5,25 m; il cerchio di centrocampo ha 18,3 m di diametro
  (`docs/dls-misure.md`, §1). Tempi dai fotogrammi (circa 58-60 al secondo nelle registrazioni dell'iPhone).
- Strumenti: `scripts/video/prepara.sh` per i fogli ogni 10 s, `scripts/video/tratto.sh` per i primi piani.
- Ogni regola che entra nel gioco passa dalla solita strada: valori in `src/config.js`, `npm run partite` prima e dopo,
  una PR per passo.
