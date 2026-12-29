/* I tempi dei momenti forti (tre-torri/app/momenti.js), senza browser: gli avvisi arrivano una volta sola e mai in ritardo,
   la corona conta nel punteggio solo quando arriva, il punteggio si nasconde da sé, nel finale saltano le torri giuste. */
import { TEMPO, PASSI_SECONDO, VISTA, FIATO } from '../../tre-torri/sim/config.js';
import { nuoviMomenti, segui, torreCaduta, punteggioVisto, coroneArrivate, finisce, saltano, carteVia, orologioRosso } from '../../tre-torri/app/momenti.js';
import { nuovaMano, guardaMano, quantoFiato, postoCarta, lampoSpesa } from '../../tre-torri/app/mano.js';
import { costo } from '../../tre-torri/sim/partita.js';

let prove = 0;
const vero = (cosa, si) => { prove++; if (!si) { console.error(`NO: ${cosa}`); process.exitCode = 1; } };
const M = VISTA.momenti, volo = M.corona.sale + M.corona.resta + M.corona.vola;
const stato = (passo, fase = 'gioco') => ({ passo, fase });

// una partita intera, un passo alla volta
let m = nuoviMomenti(), fischi = 0;
const testi = new Set();
for (let p = 0; p <= TEMPO.partita + 40; p++) {
  fischi += segui(m, stato(p, p >= TEMPO.partita ? 'supplementari' : 'gioco'), p / PASSI_SECONDO).length;
  for (const a of m.avvisi) testi.add(a.testo);
}
vero('tre fischi: un minuto, trenta secondi, supplementari', fischi === 3);
for (const t of ['60 SECONDI', 'FIATO X2', '30 SECONDI', 'SUPPLEMENTARI', 'GOLDEN GOL']) vero(`avviso ${t}`, testi.has(t));
const [primo, secondo] = m.avvisi;
vero('il secondo avviso non copre il primo', secondo.da >= primo.da + primo.dura - M.avviso.via - 1e-9);

// chi rientra a partita inoltrata non vede gli avvisi già passati
m = nuoviMomenti();
segui(m, stato(10), 0);
vero('nessun fischio in ritardo', segui(m, stato(TEMPO.doppioDa + 10 * PASSI_SECONDO), 1).length === 0 && m.avvisi.length === 0);

// una torre dell'avversario cade: la corona è mia quando arriva, poi il punteggio va via
m = nuoviMomenti();
vero('punteggio nascosto', punteggioVisto(m, 5) === 0);
torreCaduta(m, 3000, 6000, 1, 10);
vero('punteggio in vista', punteggioVisto(m, 11) === 1);
vero('corona in volo non contata', coroneArrivate(m, [1, 0], 10 + volo - 0.1).join() === '0,0');
vero('corona arrivata', coroneArrivate(m, [1, 0], 10 + volo + 0.01).join() === '1,0');
vero('punteggio di nuovo nascosto', punteggioVisto(m, 10 + volo + M.punteggio.resta + 0.1) === 0);

// il finale con la Guaita: saltano le due rimaste, una volta sola, e alla fine il punteggio è pieno
torreCaduta(m, 9000, 3000, 1, 30);
const scritta = finisce(m, 30, 'PARTITA FINITA!', [{ id: 7, x: 15000, y: 6000, lato: 1 }, { id: 8, x: 3000, y: 6000, lato: 1 }]);
vero('scritta dopo le torri', scritta === M.finale.scritta);
const saltate = [];
for (let t = 30; t < 30 + M.finale.dura; t += 0.05) saltate.push(...saltano(m, t));
vero('saltano tutte e due, una volta sola', saltate.join() === '7,8');
vero('corone piene prima del risultato', coroneArrivate(m, [3, 0], 30 + M.finale.dura).join() === '3,0');
vero('carte via', carteVia(m, 30) === 0 && carteVia(m, 32) === 1);
vero('punteggio fermo nel finale', punteggioVisto(m, 33) === 1);
// senza torri cadute (tempo o resa) la scritta arriva subito
vero('scritta subito', finisce(nuoviMomenti(), 5, 'X') === M.finale.subito);
vero('orologio rosso un secondo sì e uno no', orologioRosso(30) && !orologioRosso(29) && !orologioRosso(32) && !orologioRosso(0));

// la mano: la carta nuova parte da «Poi», il fiato speso lampeggia, il grigio segue il fiato
const G = { gocce: 5 * FIATO.goccePerPunto, mano: ['pasolini', 'babboni', 'nanni', 'bernardi'], coda: ['azzurro', 'tito'] };
const mano = nuovaMano(), box = { x: 0, y: 100, w: 70, h: 90 }, poi = { x: 300, y: 140, w: 50, h: 60 };
guardaMano(mano, G, 1);
vero('all\'inizio niente vola', postoCarta(mano, 0, box, poi, 1) === box && lampoSpesa(mano, 1) === 0);
const paga = costo('pasolini');
G.gocce -= paga * FIATO.goccePerPunto; G.mano[0] = 'azzurro'; G.coda.shift();
guardaMano(mano, G, 2);
vero('la carta nuova parte da Poi', postoCarta(mano, 0, box, poi, 2).x === poi.x && postoCarta(mano, 1, box, poi, 2) === box);
vero('e arriva al suo posto', postoCarta(mano, 0, box, poi, 2 + VISTA.mano.vola) === box);
vero('lampo del fiato speso', lampoSpesa(mano, 2) === 1 && mano.spesa.al - mano.spesa.dal === paga && lampoSpesa(mano, 3) === 0);
vero('colore a metà con metà fiato', quantoFiato({ gocce: costo('azzurro') * FIATO.goccePerPunto / 2 }, 'azzurro') === 0.5);
console.log(process.exitCode ? 'momenti: ci sono errori' : `momenti: ${prove} prove a posto`);
