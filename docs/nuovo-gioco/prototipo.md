# Prototipo contro il computer (passo 1, 12/12)

Si prova su https://fantatitano-gioco.vercel.app/arena/ (anche dal telefono). Gira tutto sul telefono, senza server.

## Cosa c'è
- Campo verticale 18 × 30 con la barriera viola a centrocampo e i due ponti; tre torri per parte (Cesta, Montale,
  Guaita addormentata finché non la colpiscono o cade una laterale).
- Fiato da 5 a 10, +1 ogni 2,8 s, doppio nell'ultimo minuto e nei supplementari.
- Mazzo di 8 carte uguale per i due: attaccante, ala, centrocampista, difensore, coppia di terzini, portiere, tiro da
  fuori, fuorigioco. In mano 4 più la prossima. Si trascina la carta sul campo, oppure la si tocca e si tocca il punto.
- 3 minuti, corone, supplementari, spareggio sulla torre più colpita, resa.
- **Vista 3D** (12/12, scelta di Alex: i nostri calciatori 3D): telecamera fissa dall'alto e un po' di lato come nelle
  immagini di riferimento; campo da calcio con strisce e corsie, centrocampo con due file di cartelloni viola e i due
  varchi, torri del Titano (Guaita quadrata, Cesta a otto lati, Montale a cinque) con un calciatore in cima che calcia
  i palloni, macerie quando cadono, spalti col pubblico. I calciatori sono quelli del gioco 3D (stesso modello e
  animazioni), maglia lime per i tuoi e viola per il computer, nera o bianca per il portiere; corrono, calciano e
  contrastano al momento del colpo, cadono quando escono. Sopra resta una tela 2D con tempo, corone, carte, fiato,
  vite delle torri e dei calciatori colpiti.
- Se il 3D non parte (niente WebGL o modello non caricato) torna il disegno 2D semplice; si può forzare con
  `/arena/?vista=2d`.

## Dove sta il codice
- `src/arena/valori.js`: tutti i numeri (vite, danni, velocità, fiato, tempi, computer).
- `src/arena/regole.js`: le regole, senza DOM e senza caso: stesso seme e stessi comandi, stessa partita. È il file
  che userà anche il server (passo 2).
- `src/arena/computer.js`: l'avversario. `src/arena/disegno.js` e `src/arena/arena.js`: tela e dita.
- `src/arena/vista3d.js`: la scena 3D (campo, torri, spalti, palloni, telecamera). `src/arena/figure.js`: i calciatori
  3D, presi da `public/modello.js`, `anim.js` e `anim-gf.js` (caricati dalla pagina solo quando servono).
- `public/arena/index.html`: la pagina. Il service worker del sito non tocca `/arena/`.

## Prova automatica
`npm run arena`: il computer gioca contro sé stesso 40 partite (anche in CI). Prima misura, 12/12:
vince in basso 12, in alto 23, pari 5; 0,7 corone a partita per lato; durata media 202 s (molte ai supplementari);
64 carte giocate a partita; nessuna anomalia, partite rigiocate uguali.

Il computer per ora è prudente: difende quasi tutto e attacca con il fiato alto. Gli equilibri si ritoccano dopo le
prime partite di Alex.
