# Prototipo 2D contro il computer (passo 1, 12/12)

Si prova su https://fantatitano-gioco.vercel.app/arena/ (anche dal telefono). Gira tutto sul telefono, senza server.

## Cosa c'è
- Campo verticale 18 × 30 con la barriera viola a centrocampo e i due ponti; tre torri per parte (Cesta, Montale,
  Guaita addormentata finché non la colpiscono o cade una laterale).
- Fiato da 5 a 10, +1 ogni 2,8 s, doppio nell'ultimo minuto e nei supplementari.
- Mazzo di 8 carte uguale per i due: attaccante, ala, centrocampista, difensore, coppia di terzini, portiere, tiro da
  fuori, fuorigioco. In mano 4 più la prossima. Si trascina la carta sul campo, oppure la si tocca e si tocca il punto.
- 3 minuti, corone, supplementari, spareggio sulla torre più colpita, resa.
- Disegno semplice: cerchi col colore del ruolo (P oro, D verde, C azzurro, A rosso), bordo lime per i tuoi e viola
  per quelli del computer. I calciatori disegnati arrivano al passo 5.

## Dove sta il codice
- `src/arena/valori.js`: tutti i numeri (vite, danni, velocità, fiato, tempi, computer).
- `src/arena/regole.js`: le regole, senza DOM e senza caso: stesso seme e stessi comandi, stessa partita. È il file
  che userà anche il server (passo 2).
- `src/arena/computer.js`: l'avversario. `src/arena/disegno.js` e `src/arena/arena.js`: tela e dita.
- `public/arena/index.html`: la pagina. Il service worker del sito non tocca `/arena/`.

## Prova automatica
`npm run arena`: il computer gioca contro sé stesso 40 partite (anche in CI). Prima misura, 12/12:
vince in basso 12, in alto 23, pari 5; 0,7 corone a partita per lato; durata media 202 s (molte ai supplementari);
64 carte giocate a partita; nessuna anomalia, partite rigiocate uguali.

Il computer per ora è prudente: difende quasi tutto e attacca con il fiato alto. Gli equilibri si ritoccano dopo le
prime partite di Alex.
