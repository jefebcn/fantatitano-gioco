/* Valori della partita del gioco nuovo (2D, verticale, regole in docs/nuovo-gioco/regole.md).
   Tutti i numeri stanno qui: le regole (regole.js), il computer e il disegno li leggono da questo file.
   Le misure sono in caselle (il campo è 18 × 30) e in secondi. */

// Un passo di gioco ogni 100 ms, uguale sul server e sul telefono.
export const PASSO = 0.1;

export const CAMPO = {
  largo: 18,
  lungo: 30,
  // La linea di centrocampo è una barriera alta due caselle, attraversabile solo dai due ponti.
  fiumeDa: 14,
  fiumeA: 16,
  // Centro dei due ponti e loro mezza larghezza.
  ponti: [3.5, 14.5],
  ponte: 1.1,
  // Chi gioca in basso mette i calciatori da qui in giù; chi gioca in alto, in modo speculare.
  metaDa: 16.5,
  // Quanto lontano un calciatore si accorge di un avversario da attaccare.
  vista: 5.5,
};

export const TEMPO = {
  partita: 180,
  // Nell'ultimo minuto e nei supplementari il fiato va doppio.
  doppioDa: 60,
  supplementari: 60,
};

export const FIATO = { inizio: 5, massimo: 10, ricarica: 2.8 };

// Le torri di chi gioca in basso; quelle di chi gioca in alto sono speculari.
export const TORRI = {
  cesta: { x: 3.5, y: 24.5, raggio: 1.4, vita: 1400, danno: 50, cadenza: 1 / 1.2, gittata: 7, re: false },
  montale: { x: 14.5, y: 24.5, raggio: 1.4, vita: 1400, danno: 50, cadenza: 1 / 1.2, gittata: 7, re: false },
  guaita: { x: 9, y: 27.5, raggio: 1.8, vita: 2400, danno: 60, cadenza: 1, gittata: 7, re: true },
};

// Velocità in caselle al secondo.
const LENTA = 0.75, MEDIA = 1.0, VELOCE = 1.5, MOLTO = 2.0;

/* Le carte. Per i calciatori: vita, danno a colpo, secondi tra un colpo e l'altro, gittata (dal bordo del bersaglio),
   bersaglio (tutto, torri, unita), quanti ne escono. Per le azioni: area, danni ed effetti. */
export const CARTE = {
  attaccante: { nome: 'Attaccante', ruolo: 'A', sigla: 'A', costo: 4, tipo: 'unita', vita: 900, danno: 160, cadenza: 1.5, gittata: 0.6, vel: VELOCE, raggio: 0.5, bersaglio: 'torri', quanti: 1 },
  ala: { nome: 'Ala', ruolo: 'A', sigla: 'AL', costo: 3, tipo: 'unita', vita: 550, danno: 90, cadenza: 1.1, gittata: 0.6, vel: MOLTO, raggio: 0.45, bersaglio: 'tutto', quanti: 1 },
  centrocampista: { nome: 'Centrocampista', ruolo: 'C', sigla: 'C', costo: 3, tipo: 'unita', vita: 500, danno: 110, cadenza: 1.3, gittata: 5, vel: MEDIA, raggio: 0.45, bersaglio: 'tutto', quanti: 1 },
  difensore: { nome: 'Difensore', ruolo: 'D', sigla: 'D', costo: 4, tipo: 'unita', vita: 1600, danno: 70, cadenza: 1.2, gittata: 0.6, vel: LENTA, raggio: 0.6, bersaglio: 'unita', quanti: 1 },
  terzini: { nome: 'Coppia di terzini', ruolo: 'D', sigla: 'T', costo: 3, tipo: 'unita', vita: 600, danno: 60, cadenza: 1.1, gittata: 0.6, vel: MEDIA, raggio: 0.45, bersaglio: 'unita', quanti: 2 },
  portiere: { nome: 'Portiere', ruolo: 'P', sigla: 'P', costo: 4, tipo: 'unita', vita: 1300, danno: 0, cadenza: 1, gittata: 0, vel: 0, raggio: 0.8, bersaglio: 'niente', quanti: 1, durata: 30, attira: true },
  tiro: { nome: 'Tiro da fuori', ruolo: 'C', sigla: 'TF', costo: 3, tipo: 'azione', area: 2.5, unita: 300, torri: 120, ritardo: 0.8 },
  fuorigioco: { nome: 'Fuorigioco', ruolo: 'D', sigla: 'FG', costo: 2, tipo: 'azione', area: 2.5, fermo: 2, ritardo: 0.2 },
};

// Il mazzo del prototipo: tutte le otto carte, per tutti e due.
export const MAZZO = ['attaccante', 'ala', 'centrocampista', 'difensore', 'terzini', 'portiere', 'tiro', 'fuorigioco'];

export const MANO = 4;

// Un calciatore compare un secondo dopo che l'hai messo.
export const COMPARE = 1;

// Il primo colpo arriva dopo questa parte della cadenza, così chi arriva non colpisce nello stesso istante.
export const PRIMO_COLPO = 0.5;

// Spinta tra calciatori che si toccano (quanto della sovrapposizione si toglie a ogni passo).
export const SPINTA = 0.5;

// Il computer avversario.
export const COMPUTER = {
  // Secondi minimi tra una carta e l'altra, e quanto aspetta prima di reagire a chi entra nella sua metà.
  pausa: 1.2,
  reazione: 0.8,
  // Attacca quando ha almeno questo fiato, se nessuno lo minaccia; accompagna un suo calciatore già in avanti con meno.
  attaccaCon: 7,
  rilancioCon: 4,
  // Reagisce a chi ha passato il centrocampo di almeno tante caselle.
  oltre: 1,
  // Tira da fuori se toglie almeno tanta vita in tutto ai calciatori nell'area.
  tiroSu: 500,
};

/* La vista 3D: telecamera fissa dall'alto e un po' di lato, come nelle schermate di riferimento di Alex
   (docs/nuovo-gioco/regole.md §10). Una casella è un'unità del mondo 3D. */
export const VISTA = {
  // Inclinazione della telecamera sull'orizzonte (gradi) e apertura verticale.
  angolo: 58,
  apertura: 30,
  // Quanto spazio lasciare attorno al campo quando lo si inquadra (in caselle).
  margine: 0.4,
  // Altezza dei calciatori in caselle, e di quelli in cima alle torri.
  statura: 1.9,
  staturaTorre: 1.5,
  // Velocità del corpo per le animazioni: caselle al secondo × questo = metri al secondo di un calciatore vero.
  passoAnimazione: 1.25,
  // Quanto dura il volo di un pallone calciato, in secondi per casella, e quanto sale.
  volo: 0.045,
  arco: 0.18,
  // Ombre: lato della mappa in pixel (sui telefoni lenti si dimezza).
  ombre: 2048,
  // Quanto sopra la cima di una torre e sopra un calciatore sta la sua barra della vita (caselle).
  sopraTorre: 1.7,
  sopraCalciatore: 2.5,
};

export const DIVISE = {
  // In basso la squadra lime, in alto quella viola. Il portiere ha i guanti e la maglia del colore opposto.
  0: { shirt: '#D9F51F', shorts: '#0A0A0C', socks: '#D9F51F', sleeve: '#D9F51F', c2: '#0A0A0C', ink: '#111', stile: null, colletto: 'giro' },
  1: { shirt: '#4B06FC', shorts: '#FFFFFF', socks: '#4B06FC', sleeve: '#4B06FC', c2: '#FFFFFF', ink: '#fff', stile: null, colletto: 'v' },
  portiere0: { shirt: '#0A0A0C', shorts: '#0A0A0C', socks: '#D9F51F', sleeve: '#0A0A0C', c2: '#D9F51F', ink: '#fff', stile: null, colletto: 'giro', gloves: '#D9F51F' },
  portiere1: { shirt: '#FFFFFF', shorts: '#4B06FC', socks: '#FFFFFF', sleeve: '#FFFFFF', c2: '#4B06FC', ink: '#111', stile: null, colletto: 'giro', gloves: '#4B06FC' },
};

// Il gesto di ogni carta quando colpisce: tiro (calcio al pallone) o contrasto.
export const GESTI = { attaccante: 'calcia_fermo', ala: 'contrasto_fermo', centrocampista: 'calcia_fermo', difensore: 'contrasto_fermo', terzini: 'contrasto_fermo', torre: 'calcia_fermo' };
