/* Le carte del gioco nuovo, come le vede la home: nome, tipo, fiato, rarità, arena in cui si trovano, figura.
   I tipi e il fiato vengono dalle regole della partita (docs/nuovo-gioco/regole.md §5): vita, danno e velocità le
   decide la partita, qui c'è solo quello che serve per mostrarle e per il mazzo. Le carte-calciatore hanno il nome di
   un giocatore vero del campionato del Titano (src/dati/giocatori.js) e il suo ritratto (public/img/ritratti-carte).
   Prima bozza: 14 carte (9 calciatori e 5 azioni), rarità e arene di prova. */

// I tipi di carta, con il ruolo (che dà il colore: P oro, D verde, C azzurro, A rosso; le azioni viola), il fiato e cosa fa
export const TIPI = {
  attaccante: { ruolo: 'A', fiato: 4, nome: 'Attaccante', fa: 'Va dritto sulle torri e non si ferma per le unità.' },
  ala: { ruolo: 'A', fiato: 3, nome: 'Ala', fa: 'Molto veloce, colpisce tutto quello che incontra.' },
  centrocampista: { ruolo: 'C', fiato: 3, nome: 'Centrocampista', fa: 'Colpisce anche da lontano, con il tiro da 5 caselle.' },
  difensore: { ruolo: 'D', fiato: 4, nome: 'Difensore', fa: 'Lento e resistente, ferma chi passa.' },
  terzini: { ruolo: 'D', fiato: 3, nome: 'Coppia di terzini', fa: 'Due difensori leggeri che entrano insieme.' },
  portiere: { ruolo: 'P', fiato: 4, nome: 'Portiere', fa: 'Resta fermo dove lo metti per 30 secondi e attira gli attaccanti.' },
  tiro: { ruolo: 'M', fiato: 3, nome: 'Azione', fa: 'Colpisce un\'area: fa male alle unità, un po\' anche alle torri.' },
  fuorigioco: { ruolo: 'M', fiato: 2, nome: 'Azione', fa: 'Blocca per 2 secondi le unità avversarie in un\'area.' },
  contropiede: { ruolo: 'M', fiato: 3, nome: 'Azione', fa: 'Per 6 secondi le tue unità in un\'area corrono il doppio.' },
  barriera: { ruolo: 'M', fiato: 2, nome: 'Azione', fa: 'Un muro di 3 caselle che blocca la strada per 8 secondi.' },
  rosso: { ruolo: 'M', fiato: 5, nome: 'Azione', fa: 'Toglie dal campo una sola unità avversaria che ha poca vita.' },
};

// Le carte: chiave, nome mostrato, tipo, rarità, arena da cui si trova (1 = dall'inizio), squadra e cognome per il
// ritratto (solo i calciatori)
export const CARTE = [
  { id: 'bernardi', nome: 'Bernardi', tipo: 'ala', rarita: 'comune', arena: 1, squadra: 'trefiori' },
  { id: 'sancisi', nome: 'Sancisi', tipo: 'difensore', rarita: 'comune', arena: 1, squadra: 'trefiori' },
  { id: 'mengucci', nome: 'Mengucci', tipo: 'terzini', rarita: 'comune', arena: 1, squadra: 'trefiori' },
  { id: 'dolcini', nome: 'Dolcini', tipo: 'centrocampista', rarita: 'comune', arena: 1, squadra: 'trefiori' },
  { id: 'prandelli', nome: 'Prandelli', tipo: 'attaccante', rarita: 'rara', arena: 1, squadra: 'trefiori' },
  { id: 'nardi', nome: 'Nardi', tipo: 'portiere', rarita: 'rara', arena: 1, squadra: 'trefiori' },
  { id: 'tiro', nome: 'Tiro da fuori', tipo: 'tiro', rarita: 'comune', arena: 1 },
  { id: 'fuorigioco', nome: 'Fuorigioco', tipo: 'fuorigioco', rarita: 'rara', arena: 1 },
  { id: 'badalassi', nome: 'Badalassi', tipo: 'ala', rarita: 'comune', arena: 2, squadra: 'virtus' },
  { id: 'barriera', nome: 'Barriera', tipo: 'barriera', rarita: 'comune', arena: 2 },
  { id: 'mularoni', nome: 'Mularoni', tipo: 'centrocampista', rarita: 'rara', arena: 2, squadra: 'lafiorita' },
  { id: 'contropiede', nome: 'Contropiede', tipo: 'contropiede', rarita: 'rara', arena: 3 },
  { id: 'nappello', nome: 'Nappello', tipo: 'attaccante', rarita: 'epica', arena: 3, squadra: 'lafiorita' },
  { id: 'rosso', nome: 'Cartellino rosso', tipo: 'rosso', rarita: 'epica', arena: 4 },
];

// Il primo mazzo di chi comincia: le 8 carte dell'arena 1
export const MAZZO_INIZIALE = ['bernardi', 'sancisi', 'mengucci', 'dolcini', 'prandelli', 'nardi', 'tiro', 'fuorigioco'];

export const carta = (id) => CARTE.find((c) => c.id === id);
export const fiatoDi = (id) => TIPI[carta(id).tipo].fiato;

// la figura di una carta: il ritratto del giocatore, o il disegno dell'azione. radice: dove sta la cartella img
export const figuraDi = (c, radice = '') => (c.squadra
  ? `${radice}img/ritratti-carte/${c.squadra}-${c.id}-256.webp`
  : `${radice}img/nuova/azione-${c.tipo}.svg`);
