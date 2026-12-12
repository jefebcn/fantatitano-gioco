// Tutti i testi della home nuova, in un posto solo. Un testo è una frase o una funzione che la compone coi numeri.
const num = (n) => Math.round(n).toLocaleString('it-IT');
const BUSTE = { blu: 'Busta blu', argento: 'Busta argento', oro: 'Busta d\'oro', corone: 'Busta delle corone' };
const RARITA = { comune: 'Comune', rara: 'Rara', epica: 'Epica' };

export const T = {
  titolo: 'Fantatitano: la home nuova (prova)',
  num,
  livello: (n) => `Livello ${n}`,
  monete: 'Monete', diamanti: 'Diamanti', trofei: 'Trofei',
  sezioni: { negozio: 'Negozio', mazzo: 'Mazzo', gioca: 'Gioca', amici: 'Amici', classifiche: 'Classifiche' },
  gira: 'Gira il telefono in verticale',
  ingresso: { tocca: 'Tocca per entrare', capitano: 'Capitano', tito: 'Tito, il capitano', coppa: 'La coppa di Fantatitano' },
  // Gioca
  arenaNota: 'Nome di prova: gli stadi veri li sceglie Alex',
  prossima: (nome, da) => `${nome} a ${num(da)}`,
  ultima: 'Ultima arena',
  battaglia: 'Battaglia', battagliaSotto: 'Classificata: si vincono trofei',
  sfidaAmico: 'Sfida un amico', percorso: 'Percorso trofei',
  corone: 'Busta delle corone', coroneConto: (n, tot) => `${n} su ${tot}`, coroneApri: 'Apri',
  buste: BUSTE,
  postoLibero: 'Posto libero', postoSotto: 'vinci per una busta',
  pronta: 'Pronta', tocca: 'Tocca e apri', siApre: 'si sta aprendo', ore: (h) => (h === 1 ? '1 ora' : `${h} ore`),
  tempo: (ms) => {
    const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
    return h ? `${h} h ${m} min` : m ? `${m} min ${s % 60} s` : `${s} s`;
  },
  // finestre delle buste
  dentro: (B) => `Dentro: da ${B.carte[0]} a ${B.carte[1]} carte${B.rare ? `, ${B.rare === 1 ? 'una rara sicura' : `${B.rare} rare sicure`}` : ''}, da ${num(B.monete[0])} a ${num(B.monete[1])} monete o poco più.`,
  avvia: (h) => `Avvia: si apre in ${h === 1 ? '1 ora' : `${h} ore`}`,
  unaAllaVolta: 'Si apre una busta alla volta: aspetta che finisca quella che si sta aprendo, o aprila subito.',
  manca: (ms) => `Manca ${T.tempo(ms)}`,
  subito: (n) => `Apri subito: ${num(n)} diamanti`,
  pochiDiamanti: 'Non hai abbastanza diamanti. Si guadagnano giocando.',
  aperta: (tipo) => `${BUSTE[tipo]} aperta!`,
  premioMonete: (n) => (n === 1 ? 'moneta' : 'monete'), premioDiamanti: (n) => (n === 1 ? 'diamante' : 'diamanti'),
  copie: (nome, n) => `${n === 1 ? 'copia' : 'copie'} di ${nome}`,
  chiudi: 'Chiudi', continua: 'Continua', annulla: 'Annulla',
  // partita di prova
  provaTitolo: 'Partita di prova',
  provaTesto: 'La partita vera la sta preparando l\'altra chat. Intanto scegli come finisce, per provare trofei, buste e corone.',
  esiti: [['vinta', 3, 'Vinta 3 a 0'], ['vinta', 1, 'Vinta 1 a 0'], ['pari', 0, 'Pareggio'], ['persa', 0, 'Persa 0 a 2']],
  vinto: 'Hai vinto!', perso: 'Hai perso', pari: 'Pareggio',
  rTrofei: (n) => `${n > 0 ? '+' : ''}${num(n)} trofei`, rMonete: (n) => `+${num(n)} monete`,
  rBusta: (tipo, posto) => `${BUSTE[tipo]} nel posto ${posto}`,
  rPieni: 'I posti delle buste sono pieni: questa volta niente busta.',
  rCorone: (n) => `+${n} ${n === 1 ? 'corona' : 'corone'} per la busta delle corone`,
  rArena: (nome) => `Nuova arena: ${nome}!`,
  // percorso e amici
  percorsoTesto: 'Le arene si sbloccano con i trofei. Sotto l\'arena raggiunta non si scende più.',
  daTrofei: (n) => `da ${num(n)} trofei`, seiQui: 'Sei qui', raggiunta: 'Raggiunta',
  amicoTitolo: 'Sfida un amico',
  amicoTesto: 'Le sfide con gli amici arrivano con gli account: ognuno avrà un codice da mandare agli altri. Le amichevoli non danno e non tolgono trofei.',
  // Mazzo
  mazzoN: (n) => `Mazzo ${n}`, mazzi: 'I tuoi mazzi', ilMazzo: 'Il tuo mazzo', fiatoMedio: (f) => `Fiato medio ${String(f).replace('.', ',')}`,
  fiatoMedioCorto: 'Fiato medio', decimale: (f) => String(f).replace('.', ','),
  tutteNelMazzo: 'Tutte le carte che hai sono nel mazzo. Le altre si trovano nelle buste.',
  torri: 'Le tue torri', guaita: 'Guaita', cesta: 'Cesta', montale: 'Montale',
  torriNota: 'Le torri salgono di livello insieme a te. Tito, il capitano, difende la Guaita.',
  collezione: 'Collezione', trovate: (n, tot) => `${n} carte su ${tot} trovate`, daTrovare: 'Da trovare',
  arenaN: (n) => `Arena ${n}`, liv: (n) => `Livello ${n}`, massimo: 'Livello massimo',
  rarita: RARITA,
  fiato: (n) => `Fiato: ${n}`,
  copieDi: (n, tot) => `Copie: ${num(n)} su ${num(tot)}`,
  migliora: (m) => `Migliora: ${num(m)} monete`, nonBasta: 'Servono altre copie o monete per migliorarla',
  usa: 'Usa nel mazzo', scegliPosto: 'Tocca la carta del mazzo da sostituire', nelMazzo: 'È nel mazzo',
  trovaIn: (n) => `Si trova nelle buste dall'arena ${n}.`,
  nuova: 'Nuova',
  migliorata: (nome, n) => `${nome} è passata al livello ${n}`,
  // sezioni ancora da fare
  costruzione: 'In costruzione',
  negozio: ['Offerte del giorno: carte da comprare con le monete, cambiano ogni giorno', 'Buste e monete in cambio di diamanti', 'Nessun prezzo in euro: monete e diamanti si guadagnano solo giocando'],
  amici: ['Il tuo codice amico, da mandare con un link', 'Gli amici collegati, con il tasto «Sfida»', 'Le amichevoli non danno e non tolgono trofei', 'Arriva con gli account'],
  classifiche: ['Lega, Amici, San Marino e Mondo', 'La tua posizione sempre in vista', 'Le leghe e la stagione di ogni mese', 'Arriva con gli account'],
};
