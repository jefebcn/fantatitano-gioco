# Archivio: il gioco di calcio in 3D (fino al 12/12/2026)

Il 12/12 Alex ha deciso di lasciare il calcio in 3D tipo Dream League e di fare un gioco nuovo in 2D, in verticale e in
tempo reale (`docs/nuovo-gioco/regole.md`). Il gioco in 3D è salvato così com'era all'ultima PR unita (#239, pressing come
Dream League):

- commit `b6df7327aea1c10eee087328a27193add384dac8` su `main` (resta nella storia anche quando i file verranno tolti);
- per riaverlo: `git checkout b6df732` (si guarda e si prova), oppure `git checkout b6df732 -- src scripts docs` per
  rimettere i file in un ramo.

L'etichetta git `archivio-partita-3d` non si è potuta creare da questa sessione (il collegamento con GitHub rifiuta
etichette e rami diversi da quello di lavoro): se serve, Alex la crea da GitHub, Releases, «Create a new release», tag
`archivio-partita-3d` sul commit qui sopra.

Cosa c'era, in breve: partita 11 contro 11 in Three.js con giocatori MPFB e animazioni (GameplayFootball, Mixamo),
conduzione col pallone al piede, portiere, tiri caricati, IA con pressing e linea elastica, tre stadi, telecamera e ritmo
misurati su partite vere di Dream League (`docs/dls-misure.md`, `docs/dls-video/`), prove automatiche in `scripts/prove/`.
I file Mixamo (FBX) non sono mai stati nel repository.
