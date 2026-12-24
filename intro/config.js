/* I valori del video intro: tempi del montaggio (gli stessi del trailer approvato da Alex il 17/12), misure, colori. */
export const INTRO = {
  fps: 24, largo: 1920, alto: 888,
  // I pezzi in ordine: nome della scena, fotogrammi. In tutto 1032 (43 secondi).
  pezzi: [
    ['scalinata', 136], ['terrazza', 36], ['scritta1', 31], ['titano', 94], ['scritta2', 31], ['torre', 109],
    ['scritta3', 31], ['volo', 40], ['arrivo', 118], ['azione', 168], ['festa', 72], ['carte', 110], ['fermo', 12], ['finale', 44],
  ],
  testi: { scritta1: 'DAL MONTE TITANO', scritta2: 'UNA SOLA LEGGENDA', scritta3: 'FINO ALLO STADIO', logo: 'TITAN DECK', sotto: 'BY FANTATITANO', finale: 'WINTER 2027' },
  file: 'intro/',
  colori: { oro: 0xe8b23a, oroScuro: 0x8a5a14, blu: 0x1b2f6b, bluNotte: 0x0a1230, azzurro: 0x6fc3ea, bianco: 0xf4f1ea },
};
// Dove comincia ogni pezzo.
let conto = 0;
export const TAGLI = INTRO.pezzi.map(([nome, n]) => { const p = { nome, da: conto, n }; conto += n; return p; });
export const TOTALE = conto;
